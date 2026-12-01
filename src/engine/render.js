// World renderer: one painted background per area chunk, y-sorted sprites, occluders re-drawn from the background,
// fog of war, telegraphs, and all animation done in code (bob, lunge, flash, squash, fade) so art can be static.
import { Assets } from './assets.js';
import { CELL } from '../rules/consts.js';
import { ABILITIES, STATUSES } from '../data/abilities.js';
import { entityVisible, isVisible, isExplored } from '../game/area.js';

const lerp = (a, b, t) => a + (b - a) * t;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = 1, W = 0, H = 0, fogCanvas = null, fogFor = null;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }
  const size = () => ({ W, H });

  function drawChunkSlice(rt, sx, sy, sw, sh) {
    for (const c of rt.def.chunks) {
      const im = Assets.image(c.asset); if (!im || !im.naturalWidth) continue;
      const cx = c.x * CELL, cy = c.y * CELL, cw = 1536, ch = 1024, k = im.naturalWidth / cw;
      const x0 = Math.max(sx, cx), y0 = Math.max(sy, cy), x1 = Math.min(sx + sw, cx + cw), y1 = Math.min(sy + sh, cy + ch);
      if (x1 <= x0 || y1 <= y0) continue;
      ctx.drawImage(im, (x0 - cx) * k, (y0 - cy) * k, (x1 - x0) * k, (y1 - y0) * k, x0, y0, x1 - x0, y1 - y0);
    }
  }
  function sprite(id, x, y, o = {}) {
    const a = Assets.get(id), im = Assets.image(id);
    if (!a || !im || !im.naturalWidth) { ctx.fillStyle = '#f0f'; ctx.fillRect(x - 8, y - 24, 16, 24); return; }
    const s = (a.scale || 0.3) * (o.scale || 1), w = a.w * s, h = a.h * s, ax = a.anchor ? a.anchor[0] : 0.5, ay = a.anchor ? a.anchor[1] : 1;
    ctx.save();
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.drawImage(im, -w * ax, -h * ay, w, h);
    if (o.flash > 0) { const f = Assets.flashOf(id); if (f) { ctx.globalAlpha = (o.alpha ?? 1) * Math.min(1, o.flash); ctx.drawImage(f, -w * ax, -h * ay, w, h); } }
    ctx.restore();
    return { w, h };
  }
  function ring(x, y, rx, color, lw = 2, dash = null) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.5, 0, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]);
  }
  function label(text, x, y, color = '#fff', size = 11, bold = true) {
    ctx.font = `${bold ? '600 ' : ''}${size}px system-ui, -apple-system, sans-serif`; ctx.textAlign = 'center';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
  }

  function updateFog(rt) {
    const { w, h } = rt.grid;
    if (!fogCanvas || fogFor !== rt) { fogCanvas = document.createElement('canvas'); fogCanvas.width = w; fogCanvas.height = h; fogFor = rt; rt.fogDirty = true; }
    if (!rt.fogDirty) return;
    rt.fogDirty = false;
    const fx = fogCanvas.getContext('2d'), img = fx.createImageData(w, h), d = img.data;
    const col = rt.def.mood.fog, r = parseInt(col.slice(1, 3), 16), g = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
    for (let i = 0; i < w * h; i++) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = rt.visible[i] ? 0 : rt.explored[i] ? 125 : 255; }
    fx.putImageData(img, 0, 0);
  }

  function draw(g, alpha, now) {
    const rt = g.rt; if (!rt) return;
    const cam = g.cam, z = cam.zoom, world = rt.world, state = g.state;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = rt.def.mood.fog; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z), dpr * (H / 2 - cam.y * z));
    ctx.imageSmoothingEnabled = true;
    const vx = cam.x - W / 2 / z, vy = cam.y - H / 2 / z, vw = W / z, vh = H / z;
    drawChunkSlice(rt, vx, vy, vw, vh);
    const t = now / 1000;

    // --- ground decals ---
    for (const ex of rt.def.exits) {
      const cx = (ex.x + ex.w / 2) * CELL, cy = (ex.y + ex.h / 2) * CELL;
      if (!isExplored(rt, Math.min(rt.pxW - 1, Math.max(0, cx)), cy)) continue;
      ctx.fillStyle = `rgba(140,230,160,${0.12 + 0.08 * Math.sin(t * 3)})`; ctx.fillRect(ex.x * CELL, ex.y * CELL, ex.w * CELL, ex.h * CELL);
      if (g.highlight) label(ex.label, Math.min(rt.pxW - 90, Math.max(90, cx)), Math.max(14, Math.min(rt.pxH - 6, cy - 8)), '#9f9');
    }
    for (const a of world.actors) {
      if (!a.alive || !a.cast) continue;
      const ab = ABILITIES[a.cast.ability]; if (!ab) continue;
      const p = 1 - a.cast.left / a.cast.total, hostile = a.team === 'enemy';
      if (ab.area && ab.affects !== 'allies') {
        const cx = ab.area.at === 'self' ? a.x : a.cast.x, cy = ab.area.at === 'self' ? a.y : a.cast.y, r = ab.area.r * CELL;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle = hostile ? `rgba(230,50,40,${0.14 + 0.2 * p})` : 'rgba(90,170,255,0.10)'; ctx.fill();
        ctx.lineWidth = hostile ? 3 : 1.5; ctx.strokeStyle = hostile ? '#ff5a3c' : 'rgba(120,190,255,0.7)'; ctx.setLineDash(hostile ? [10, 6] : [4, 6]); ctx.lineDashOffset = -t * 30; ctx.stroke(); ctx.setLineDash([]);
        if (hostile) { ctx.beginPath(); ctx.arc(cx, cy, r * p, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,90,60,0.22)'; ctx.fill(); }
      } else if (hostile && ab.telegraph === 'target') {
        const tg = world.byId[a.cast.targetId];
        if (tg) { ring(tg.x, tg.y, 26 - 8 * p, '#ff5a3c', 3, [6, 4]); ctx.beginPath(); ctx.moveTo(a.x, a.y - 20); ctx.lineTo(tg.x, tg.y - 20); ctx.strokeStyle = `rgba(255,90,60,${0.25 + 0.4 * p})`; ctx.lineWidth = 2; ctx.setLineDash([4, 6]); ctx.stroke(); ctx.setLineDash([]); }
      }
    }
    if (g.moveMark && now - g.moveMark.t < 700) { const k = (now - g.moveMark.t) / 700; ring(g.moveMark.x, g.moveMark.y, 6 + 14 * k, `rgba(160,255,170,${1 - k})`, 2); }
    const focus = world.byId[g.sel[0]];
    for (const a of world.actors) {
      if (!a.alive || a.removed) continue;
      const x = lerp(a.px, a.x, alpha), y = lerp(a.py, a.y, alpha);
      if (a.team === 'party') ring(x, y, a.r + 5, a.downed ? '#888' : g.sel.includes(a.id) ? '#7dff8a' : 'rgba(255,255,255,0.45)', g.sel.includes(a.id) ? 2.5 : 1.2);
      else if (isVisible(rt, a.x, a.y)) {
        const targeted = focus && focus.targetId === a.id;
        if (a.active || targeted) ring(x, y, a.r + 5, targeted ? '#ffd24a' : '#ff5a3c', targeted ? 3 : 1.6);
        else if (g.highlight) ring(x, y, a.r + 5, a.talk ? '#ffe9a0' : '#ff9a7a', 1.5, [4, 4]);
      }
    }
    if (g.targeting) {
      const ab = ABILITIES[g.targeting.ability], src = world.byId[g.targeting.actor];
      if (src && ab.range && ab.range !== 'weapon') { ctx.beginPath(); ctx.arc(src.x, src.y, ab.range * CELL, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]); }
    }

    // --- y-sorted things ---
    const D = [];
    for (const oc of rt.built.occluders) {
      if (oc.x > vx + vw || oc.x + oc.w < vx || oc.y > vy + vh || oc.y + oc.h < vy) continue;
      D.push({ y: oc.baseY, f: () => drawChunkSlice(rt, oc.x, oc.y, oc.w, oc.h) });
    }
    for (const gt of rt.gates) if (!gt.open && isExplored(rt, gt.x, gt.y)) D.push({ y: gt.y + 16, f: () => { const cells = (gt.w || 1) * (gt.h || 1); const sc = Math.max(1, Math.sqrt(cells) * 0.75); sprite(gt.sprite, gt.x, gt.y + 14, { scale: sc }); if (g.highlight) label(gt.label, gt.x, gt.y - 50 * sc, '#f9c'); } });
    for (const e of [...rt.npcs, ...rt.interactables, ...rt.containers]) {
      if (!entityVisible(state, e) || !isExplored(rt, e.x, e.y)) continue;
      const opened = e.kind === 'container' && state.opened[e.id];
      D.push({ y: e.y, f: () => {
        const bob = e.kind === 'npc' ? Math.sin(t * 2 + e.x) * 1.2 : 0;
        if (g.highlight && !opened) ring(e.x, e.y, 20, '#ffe9a0', 2, [5, 4]);
        sprite(e.sprite, e.x, e.y + 6 - bob, { alpha: opened ? 0.45 : 1, sy: 1 + (e.kind === 'npc' ? Math.sin(t * 2 + e.x) * 0.012 : 0) });
        if (g.highlight || e.kind === 'npc') label(e.name, e.x, e.y - (e.kind === 'npc' ? 96 : 50), e.kind === 'npc' ? '#ffe9a0' : '#fff', 11);
        if (g.marker && g.marker.ref === e.id) questPin(e.x, e.y - (e.kind === 'npc' ? 112 : 66), t);
      } });
    }
    for (const a of world.actors) {
      if (a.removed) continue;
      const an = g.anims[a.id] || (g.anims[a.id] = { flash: 0, lungeT: 0, lx: 0, ly: 0, dieT: 0, seed: (a.x * 7 + a.y * 13) % 6.28, squash: 0 });
      if (!a.alive) { if (!an.dieT) an.dieT = now; if (now - an.dieT > 700) continue; }
      if (a.team === 'enemy' && a.alive && !isVisible(rt, a.x, a.y)) continue;
      const x = lerp(a.px, a.x, alpha), y = lerp(a.py, a.y, alpha);
      D.push({ y, f: () => drawActor(g, a, an, x, y, now, t) });
    }
    D.sort((p, q) => p.y - q.y);
    for (const d of D) d.f();

    // --- overlays ---
    if (g.marker && g.marker.x != null && !g.marker.ref) questPin(g.marker.x, g.marker.y - 30, t);
    for (const fl of g.floats) {
      const k = (now - fl.t) / fl.life; if (k < 0 || k > 1) continue;
      ctx.globalAlpha = 1 - k * k; label(fl.text, fl.x, fl.y - 46 - k * 34, fl.color, fl.size || 15); ctx.globalAlpha = 1;
    }
    for (const p of g.particles) {
      const k = (now - p.t) / p.life; if (k < 0 || k > 1) continue;
      ctx.globalAlpha = 1 - k; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x + p.vx * k, p.y + p.vy * k - 20 * k, p.r * (1 - k * 0.5), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    }
    for (const rg of g.rings) {
      const k = (now - rg.t) / rg.life; if (k < 0 || k > 1) continue;
      ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r * (0.3 + 0.7 * k), 0, Math.PI * 2); ctx.strokeStyle = rg.color; ctx.globalAlpha = 1 - k; ctx.lineWidth = 5 * (1 - k) + 1; ctx.stroke(); ctx.globalAlpha = 1;
    }
    // fog
    updateFog(rt);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(fogCanvas, 0, 0, rt.grid.w, rt.grid.h, 0, 0, rt.pxW, rt.pxH);
    if (rt.def.mood.tint) { ctx.fillStyle = rt.def.mood.tint; ctx.fillRect(vx, vy, vw, vh); }
    // speech bubbles sit above the fog
    if (g.bubble) {
      const a = world.byId[g.bubble.who];
      if (a) bubble(g.bubble.text, lerp(a.px, a.x, alpha), lerp(a.py, a.y, alpha) - 104, z);
    }
  }

  function questPin(x, y, t) {
    const b = Math.sin(t * 4) * 4;
    ctx.save(); ctx.translate(x, y + b); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#ffd24a'; ctx.strokeStyle = '#3a2a00'; ctx.lineWidth = 2; ctx.fillRect(-7, -7, 14, 14); ctx.strokeRect(-7, -7, 14, 14); ctx.restore();
  }
  function bubble(text, x, y, z) {
    const s = Math.max(1, 1 / z) * 12;
    ctx.font = `${s}px system-ui, -apple-system, sans-serif`; ctx.textAlign = 'left';
    const maxW = 190 * (s / 12), words = text.split(' '), lines = []; let cur = '';
    for (const w of words) { const tw = cur ? cur + ' ' + w : w; if (ctx.measureText(tw).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tw; }
    lines.push(cur);
    const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 16, h = lines.length * (s + 3) + 12;
    const bx = x - w / 2, by = y - h;
    ctx.fillStyle = 'rgba(250,244,225,0.96)'; ctx.strokeStyle = '#2a2418'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, w, h, 8) : ctx.rect(bx, by, w, h); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, by + h - 1); ctx.lineTo(x, by + h + 8); ctx.lineTo(x + 6, by + h - 1); ctx.fill();
    ctx.fillStyle = '#1d1a12';
    lines.forEach((l, i) => ctx.fillText(l, bx + 8, by + 8 + s + i * (s + 3) - 2));
  }

  function drawActor(g, a, an, x, y, now, t) {
    const dead = !a.alive, k = dead ? Math.min(1, (now - an.dieT) / 700) : 0;
    const lunge = Math.max(0, 1 - (now - an.lungeT) / 180), lx = an.lx * lunge * 10, ly = an.ly * lunge * 10;
    const walk = a.moving ? Math.sin(t * 14 + an.seed) : 0;
    const bob = a.moving ? Math.abs(walk) * 3 : Math.sin(t * 2.2 + an.seed) * 0.8;
    const hit = Math.max(0, 1 - (now - an.flash) / 220);
    const casting = a.cast && a.cast.ability !== 'basic' ? 1 : 0;
    const o = { flip: a.facing < 0, rot: a.downed ? Math.PI / 2 : dead ? k * 1.2 : walk * 0.05, alpha: dead ? 1 - k : a.downed ? 0.6 : 1, flash: hit, sx: 1 + hit * 0.12 - casting * 0.03 * Math.sin(t * 20), sy: 1 - hit * 0.12 + (a.moving ? 0 : Math.sin(t * 2.2 + an.seed) * 0.012) + casting * 0.04 * Math.sin(t * 20) };
    for (const s of a.statuses) if (STATUSES[s.id].untargetable) o.alpha = 0.4;
    const dim = sprite(a.sprite, x + lx, (a.downed ? y - 8 : y - bob) + ly + (a.downed ? 0 : 4), o) || { h: 90 };
    if (dead || a.downed) { if (a.downed) label('down', x, y - 30, '#bbb', 10); return; }
    const top = y - dim.h * 0.92;
    const showBar = a.team === 'party' ? g.rt.world.inCombat || a.hp < a.maxHp : a.active || a.hp < a.maxHp;
    let by = top - 4;
    if (showBar) {
      const w = Math.max(34, a.r * 3), f = Math.max(0, a.hp / a.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x - w / 2 - 1, by - 1, w + 2, 6);
      ctx.fillStyle = a.team === 'party' ? '#5fd46a' : '#e0503c'; ctx.fillRect(x - w / 2, by, w * f, 4);
      const sh = a.statuses.find(s => s.id === 'shield'); if (sh) { ctx.fillStyle = '#9fd8ff'; ctx.fillRect(x - w / 2, by - 3, Math.min(w, w * sh.power / a.maxHp * 2), 2); }
      by -= 8;
    }
    if (a.statuses.length) {
      let sx = x - a.statuses.length * 7;
      for (const s of a.statuses) { const im = Assets.image('ic.st.' + s.id); if (im && im.naturalWidth) ctx.drawImage(im, sx, by - 12, 13, 13); sx += 14; }
      by -= 15;
    }
    if (a.cast && a.cast.ability !== 'basic') {
      const ab = ABILITIES[a.cast.ability], p = 1 - a.cast.left / a.cast.total, w = 58, hostile = a.team === 'enemy';
      ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(x - w / 2 - 1, by - 5, w + 2, 7);
      ctx.fillStyle = hostile ? '#ff8a3c' : '#7cc4ff'; ctx.fillRect(x - w / 2, by - 4, w * p, 5);
      label(ab.name, x, by - 8, hostile ? '#ffd0a8' : '#d6ecff', hostile && ab.telegraph ? 12 : 10);
    } else if (a.team === 'enemy' && (g.highlight || a.boss)) label(a.name, x, by - 2, a.boss ? '#ffb38a' : '#ffd8cc', 10);
  }

  /** Small overview map for the Map panel. */
  function drawMini(cv, g) {
    const rt = g.rt, c = cv.getContext('2d'), k = Math.min(cv.width / rt.pxW, cv.height / rt.pxH);
    const ox = (cv.width - rt.pxW * k) / 2, oy = (cv.height - rt.pxH * k) / 2;
    c.fillStyle = '#0b0c11'; c.fillRect(0, 0, cv.width, cv.height);
    for (const ch of rt.def.chunks) { const im = Assets.image(ch.asset); if (im && im.naturalWidth) c.drawImage(im, ox + ch.x * CELL * k, oy + ch.y * CELL * k, 1536 * k, 1024 * k); }
    updateFog(rt); rt.fogDirty = false;
    c.imageSmoothingEnabled = true; c.drawImage(fogCanvas, ox, oy, rt.pxW * k, rt.pxH * k);
    const dot = (x, y, col, r = 4) => { c.beginPath(); c.arc(ox + x * k, oy + y * k, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1; c.stroke(); };
    for (const ex of rt.def.exits) if (isExplored(rt, Math.min(rt.pxW - 1, (ex.x + ex.w / 2) * CELL), (ex.y + ex.h / 2) * CELL)) { c.fillStyle = 'rgba(140,230,160,0.8)'; c.fillRect(ox + ex.x * CELL * k - 2, oy + ex.y * CELL * k - 2, ex.w * CELL * k + 4, ex.h * CELL * k + 4); }
    for (const e of rt.npcs) if (entityVisible(g.state, e) && isExplored(rt, e.x, e.y)) dot(e.x, e.y, '#ffe9a0', 3);
    for (const e of rt.containers) if (!g.state.opened[e.id] && isExplored(rt, e.x, e.y)) dot(e.x, e.y, '#c9a04a', 2.5);
    for (const a of rt.world.actors) if (a.alive && !a.removed) { if (a.team === 'party') dot(a.x, a.y, '#7dff8a', 4.5); else if (isVisible(rt, a.x, a.y)) dot(a.x, a.y, '#ff5a3c', 3.5); }
    if (g.marker) { const m = g.marker; c.save(); c.translate(ox + m.x * k, oy + m.y * k); c.rotate(Math.PI / 4); c.fillStyle = '#ffd24a'; c.strokeStyle = '#000'; c.fillRect(-5, -5, 10, 10); c.strokeRect(-5, -5, 10, 10); c.restore(); }
  }
  return { resize, draw, drawMini, size };
}
