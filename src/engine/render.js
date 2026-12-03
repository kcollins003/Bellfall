// World renderer: one painted background per area chunk, y-sorted sprites, occluders re-drawn from the background,
// fog of war and telegraphs. A sprite is either one picture, animated wholly in code (bob, lunge, flash, squash, fade),
// or a painted sheet of nine poses (POSE below), where code picks the pose and adds the same small motion on top.
import { Assets } from './assets.js';
import { CELL } from '../rules/consts.js';
import { ABILITIES, STATUSES } from '../data/abilities.js';
import { entityVisible, isVisible, isExplored } from '../game/area.js';
import { POSE, STRIDE, FULL } from '../data/poses.js';

const lerp = (a, b, t) => a + (b - a) * t;
/** A weapon blow (wind-up, then strike) as against a shout, chant or prayer (the skill pose). */
/** Figures are drawn at this fraction of their painted size (see ART_REVISIONS.md, phase A). 1 = as painted. */
export const ACTOR_SCALE = 0.82;
export const isBlow = id => id === 'basic' || (ABILITIES[id] && ABILITIES[id].range === 'weapon');

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let dpr = 1, W = 0, H = 0, fogCanvas = null, fogFor = null;
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }
  const size = () => ({ W, H });

  // A tree or a pillar hides what walks behind it, but only where there is tree: the slice of painting is cut to the
  // shape of the thing by how unlike the ground around it each pixel is, so the party shows between the branches.
  const cutouts = new Map();
  function cutout(rt, oc, k) {
    const key = rt.def.id + ':' + k; if (cutouts.has(key)) return cutouts.get(key);
    const w = Math.round(oc.w), h = Math.round(oc.h), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); let img;
    try { x.translate(-oc.x, -oc.y); drawChunkSlice(rt, oc.x, oc.y, w, h, x); x.setTransform(1, 0, 0, 1, 0, 0); img = x.getImageData(0, 0, w, h); } catch (e) { cutouts.set(key, null); return null; }
    const d = img.data, n = w * h, lum = new Float32Array(n), edge = [];
    for (let i = 0; i < n; i++) lum[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
    for (let y = 0; y < h; y++) for (const xx of [0, 1, 2, w - 3, w - 2, w - 1]) edge.push(y * w + xx);     // the ground, as seen down both sides
    const med = ch => { const v = edge.map(i => d[i * 4 + ch]).sort((a, b) => a - b); return v[v.length >> 1]; }, g0 = [med(0), med(1), med(2)];
    // local brightness: a wide box blur (two passes of running sums)
    const R = 9, tmp = new Float32Array(n), blur = new Float32Array(n);
    for (let y = 0; y < h; y++) { let a = 0, cnt = 0; for (let xx = -R; xx < w; xx++) { const add = xx + R; if (add < w) { a += lum[y * w + add]; cnt++; } const sub = xx - R - 1; if (sub >= 0) { a -= lum[y * w + sub]; cnt--; } if (xx >= 0) tmp[y * w + xx] = a / cnt; } }
    for (let xx = 0; xx < w; xx++) { let a = 0, cnt = 0; for (let y = -R; y < h; y++) { const add = y + R; if (add < h) { a += tmp[add * w + xx]; cnt++; } const sub = y - R - 1; if (sub >= 0) { a -= tmp[sub * w + xx]; cnt--; } if (y >= 0) blur[y * w + xx] = a / cnt; } }
    const sm = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a))), al = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
      const i = y * w + xx, o = i * 4, dist = Math.hypot(d[o] - g0[0], d[o + 1] - g0[1], d[o + 2] - g0[2]);
      let a = Math.max(sm(dist, 38, 78), sm(blur[i] - lum[i], 7, 20));                                          // unlike the ground, or darker than what is round it (a branch)
      if (oc.leafy) { const ex = (xx - w / 2) / (w * 0.4), ey = (y - h * 0.36) / (h * 0.34); a = Math.max(a, 0.5 * sm(1 - (ex * ex + ey * ey), 0, 0.5)); }   // a crown of leaves is never quite clear
      al[i] = a * sm(Math.min(xx, w - 1 - xx, y, h - 1 - y), 0, 7);                                             // nothing at the very edge of the slice: no box
    }
    for (let y = 1; y < h - 1; y++) for (let xx = 1; xx < w - 1; xx++) { const i = y * w + xx; d[i * 4 + 3] = Math.round(255 * (al[i] * 2 + al[i - 1] + al[i + 1] + al[i - w] + al[i + w]) / 6); }
    for (let xx = 0; xx < w; xx++) { d[xx * 4 + 3] = 0; d[((h - 1) * w + xx) * 4 + 3] = 0; } for (let y = 0; y < h; y++) { d[(y * w) * 4 + 3] = 0; d[(y * w + w - 1) * 4 + 3] = 0; }
    x.putImageData(img, 0, 0); cutouts.set(key, c); return c;
  }
  function drawChunkSlice(rt, sx, sy, sw, sh, to = ctx) {
    for (const c of rt.def.chunks) {
      const im = Assets.image(c.asset); if (!im || !im.naturalWidth) continue;
      const cx = c.x * CELL, cy = c.y * CELL, cw = 1536, ch = 1024, k = im.naturalWidth / cw;
      const x0 = Math.max(sx, cx), y0 = Math.max(sy, cy), x1 = Math.min(sx + sw, cx + cw), y1 = Math.min(sy + sh, cy + ch);
      if (x1 <= x0 || y1 <= y0) continue;
      to.drawImage(im, (x0 - cx) * k, (y0 - cy) * k, (x1 - x0) * k, (y1 - y0) * k, x0, y0, x1 - x0, y1 - y0);
    }
  }
  // Where the view runs past the end of the painting (the camera keeps a margin so the corner of the world is not under
  // the portraits), the picture does not stop at a ruled line and the margin is never a void: the last of the painting
  // dims, and beyond it the ghost of the painting carries on, mirrored, sinking into the area's fog a little way out.
  function edgeFade(rt, vx, vy, vw, vh) {
    const pw = rt.pxW, ph = rt.pxH;
    if (vx >= 0 && vy >= 0 && vx + vw <= pw && vy + vh <= ph) return;
    const D = 72, R = 420, fog = rt.def.mood.fog;
    const grad = (x0, y0, x1, y1, a0, a1) => { const gr = ctx.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, a0); gr.addColorStop(1, a1); return gr; };
    ctx.save();
    ctx.beginPath(); ctx.rect(vx - 2, vy - 2, vw + 4, vh + 4); ctx.rect(0, 0, pw, ph); ctx.clip('evenodd');     // only outside the map
    ctx.fillStyle = fog; ctx.fillRect(vx - 2, vy - 2, vw + 4, vh + 4);
    if (ghost && veilFor === rt) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      if ((!i && !j) || i * pw + pw < vx || i * pw > vx + vw || j * ph + ph < vy || j * ph > vy + vh) continue;
      ctx.save(); ctx.translate(i * pw + (i ? pw : 0), j * ph + (j ? ph : 0)); ctx.scale(i ? -1 : 1, j ? -1 : 1); ctx.drawImage(ghost, 0, 0, pw, ph); ctx.restore();
    }
    ctx.globalAlpha = 0.92;
    if (vx < 0) { ctx.fillStyle = grad(0, 0, -R, 0, 'rgba(0,0,0,0)', fog); ctx.fillRect(-R, vy - 2, R, vh + 4); ctx.fillStyle = fog; ctx.fillRect(vx - 2, vy - 2, -R - vx + 2, vh + 4); }
    if (vx + vw > pw) { ctx.fillStyle = grad(pw, 0, pw + R, 0, 'rgba(0,0,0,0)', fog); ctx.fillRect(pw, vy - 2, R, vh + 4); ctx.fillStyle = fog; ctx.fillRect(pw + R, vy - 2, vx + vw - pw - R + 2, vh + 4); }
    if (vy < 0) { ctx.fillStyle = grad(0, 0, 0, -R, 'rgba(0,0,0,0)', fog); ctx.fillRect(vx - 2, -R, vw + 4, R); ctx.fillStyle = fog; ctx.fillRect(vx - 2, vy - 2, vw + 4, -R - vy + 2); }
    if (vy + vh > ph) { ctx.fillStyle = grad(0, ph, 0, ph + R, 'rgba(0,0,0,0)', fog); ctx.fillRect(vx - 2, ph, vw + 4, R); ctx.fillStyle = fog; ctx.fillRect(vx - 2, ph + R, vw + 4, vy + vh - ph - R + 2); }
    ctx.restore();
    // inside the map, the last strip of the painting dims toward the ghost's own darkness so the two meet without a line
    ctx.save(); ctx.globalAlpha = 0.74;
    if (vx < 0) { ctx.fillStyle = grad(0, 0, D, 0, fog, 'rgba(0,0,0,0)'); ctx.fillRect(0, Math.max(0, vy), D, Math.min(ph, vy + vh) - Math.max(0, vy)); }
    if (vx + vw > pw) { ctx.fillStyle = grad(pw, 0, pw - D, 0, fog, 'rgba(0,0,0,0)'); ctx.fillRect(pw - D, Math.max(0, vy), D, Math.min(ph, vy + vh) - Math.max(0, vy)); }
    if (vy < 0) { ctx.fillStyle = grad(0, 0, 0, D, fog, 'rgba(0,0,0,0)'); ctx.fillRect(Math.max(0, vx), 0, Math.min(pw, vx + vw) - Math.max(0, vx), D); }
    if (vy + vh > ph) { ctx.fillStyle = grad(0, ph, 0, ph - D, fog, 'rgba(0,0,0,0)'); ctx.fillRect(Math.max(0, vx), ph - D, Math.min(pw, vx + vw) - Math.max(0, vx), D); }
    ctx.restore();
  }
  // ---- figures: everyone who stands and walks (party, people, enemies, the crowd) ----
  // They are drawn a little smaller than they were painted so a person fits a cottage door, they are lit from the upper
  // left like the paintings they stand in, their feet take a little of the ground's colour, and their shadow is their own
  // shape laid on the ground toward the lower right.
  const isFigure = id => /^(pc|npc|en|amb)\./.test(id);
  const lookOf = def => { const m = def.mood || {}; return { light: m.light || 'rgba(255,238,200,0.10)', shade: m.shade || 'rgba(6,12,22,0.26)', ground: m.ground || '60,58,40', sun: m.sun == null ? 1 : m.sun }; };
  let scratch = null, look = lookOf({});
  function lit(im, fr, flip) {
    const w = Math.ceil(fr[2]), h = Math.ceil(fr[3]);
    if (!scratch) scratch = document.createElement('canvas');
    if (scratch.width < w || scratch.height < h) { scratch.width = Math.max(scratch.width, w); scratch.height = Math.max(scratch.height, h); }
    const x = scratch.getContext('2d');
    x.globalCompositeOperation = 'copy'; x.drawImage(im, fr[0], fr[1], fr[2], fr[3], 0, 0, w, h);
    x.globalCompositeOperation = 'source-atop';
    // light comes from the upper left of the screen; a mirrored sprite is lit from its own right
    const g1 = x.createLinearGradient(flip ? w * 0.72 : w * 0.28, h * 0.1, flip ? w * 0.3 : w * 0.7, h * 0.95);
    g1.addColorStop(0, look.light); g1.addColorStop(0.45, 'rgba(0,0,0,0)'); g1.addColorStop(1, look.shade);
    x.fillStyle = g1; x.fillRect(0, 0, w, h);
    const g2 = x.createLinearGradient(0, h * 0.8, 0, h);
    g2.addColorStop(0, `rgba(${look.ground},0)`); g2.addColorStop(1, `rgba(${look.ground},0.34)`);
    x.fillStyle = g2; x.fillRect(0, h * 0.8, w, h * 0.2);
    x.globalCompositeOperation = 'source-over';
    return [scratch, w, h];
  }
  const shades = new Map();
  /** The figure's own outline as a small soft black shape, cached per pose. */
  function shadeOf(id, frame, im, fr) {
    const key = id + ':' + frame; let c = shades.get(key);
    if (c) return c;
    if (shades.size > 600) shades.clear();
    c = document.createElement('canvas'); c.width = Math.max(8, Math.round(fr[2] / 5)); c.height = Math.max(8, Math.round(fr[3] / 5));   // a fifth of the size: drawn back up, it comes out soft
    const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.drawImage(im, fr[0], fr[1], fr[2], fr[3], 0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    shades.set(key, c); return c;
  }
  function sprite(id, x, y, o = {}) {
    const a = Assets.get(id), im = Assets.image(id);
    if (!a || !im || !im.naturalWidth) { ctx.fillStyle = '#f0f'; ctx.fillRect(x - 8, y - 24, 16, 24); return; }
    const fig = isFigure(id);
    const s = (a.scale || 0.3) * (o.scale || 1) * (fig ? ACTOR_SCALE : 1), w = a.w * s, h = a.h * s, ax = a.anchor ? a.anchor[0] : 0.5, ay = a.anchor ? a.anchor[1] : 1;
    const fr = (a.frames || 1) > 1 ? Assets.frameRect(id, o.frame || 0) : null;
    const posed = fig && fr && (a.frames || 1) >= 9;
    if (posed && o.cast !== false && look.sun > 0) {   // the shadow first, on the ground: the figure's own shape, lying away from the light
      const sh = shadeOf(id, o.frame || 0, im, fr), f = o.flip ? -1 : 1;
      ctx.save(); ctx.translate(x, o.groundY ?? y); ctx.globalAlpha = 0.3 * look.sun * (o.alpha ?? 1);
      ctx.transform(f, 0, -0.62, -0.3, 0, 0);
      ctx.drawImage(sh, -w * ax, -h * ay, w, h); ctx.restore();
    }
    ctx.save();
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    if (posed) { const [c, cw, ch] = lit(im, fr, !!o.flip); ctx.drawImage(c, 0, 0, cw, ch, -w * ax, -h * ay, w, h); }
    else if (fr) ctx.drawImage(im, fr[0], fr[1], fr[2], fr[3], -w * ax, -h * ay, w, h); else ctx.drawImage(im, -w * ax, -h * ay, w, h);
    if (o.flash > 0) { const f = Assets.flashOf(id, o.frame || 0); if (f) { ctx.globalAlpha = (o.alpha ?? 1) * Math.min(1, o.flash); ctx.drawImage(f, -w * ax, -h * ay, w, h); } }
    ctx.restore();
    return { w, h: (a.tall || a.h) * s };
  }
  /** Soft contact shadow under anything that stands on the ground: where feet meet it, the dark is deepest. */
  function shadow(x, y, rx, alpha = 0.26) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.42);
    const g = ctx.createRadialGradient(0, 0, rx * 0.2, 0, 0, rx);
    g.addColorStop(0, `rgba(0,0,0,${alpha})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  function ring(x, y, rx, color, lw = 2, dash = null) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.5, 0, 0, Math.PI * 2);
    if (dash) ctx.setLineDash(dash);
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = lw + 1.6; ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.stroke(); ctx.setLineDash([]);
  }
  /** A name in the world: small capitals on a soft dark plate, so it reads over any painting without an outline. */
  function label(text, x, y, color = '#fff', size = 11, bold = true) {
    ctx.font = `600 ${size + 1}px "Cormorant SC", "Crimson Pro", Georgia, serif`; ctx.textAlign = 'center';
    const w = ctx.measureText(text).width + 10, h = size + 5;
    ctx.fillStyle = 'rgba(14,10,6,0.62)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - h + 3, w, h, 3) : ctx.rect(x - w / 2, y - h + 3, w, h); ctx.fill();
    ctx.fillStyle = color; ctx.fillText(text, x, y);
  }

  // ---- what the party cannot see ----
  // Three states, never plain black. Seen: the painting. Remembered (explored, out of sight): the painting dimmed. Unknown:
  // a ghost of the painting, an eighth of its sharpness and a quarter of its light, with mist moving over it, so the
  // screen always shows a place and never tells what is in it.
  const VEIL = 4;   // veil pixels per cell
  let veilFor = null, ghost = null, veil = null, unknown = null, mistTex = null;
  function buildGhost(rt) {
    const w = rt.grid.w * VEIL, h = rt.grid.h * VEIL, k = VEIL / CELL;
    const small = document.createElement('canvas'); small.width = Math.ceil(w / 2); small.height = Math.ceil(h / 2);
    const sx = small.getContext('2d'); sx.imageSmoothingEnabled = true; sx.fillStyle = rt.def.mood.fog; sx.fillRect(0, 0, small.width, small.height);
    let any = false;
    for (const c of rt.def.chunks) { const im = Assets.image(c.asset); if (!im || !im.naturalWidth) continue; any = true; sx.drawImage(im, c.x * CELL * k / 2, c.y * CELL * k / 2, 1536 * k / 2, 1024 * k / 2); }
    ghost = document.createElement('canvas'); ghost.width = w; ghost.height = h;
    const gx = ghost.getContext('2d'); gx.imageSmoothingEnabled = true; gx.drawImage(small, 0, 0, w, h);
    gx.globalCompositeOperation = 'saturation'; gx.fillStyle = 'hsl(0,0%,50%)'; gx.globalAlpha = 0.7; gx.fillRect(0, 0, w, h);   // most of the colour goes
    gx.globalCompositeOperation = 'source-over'; gx.globalAlpha = 0.74; gx.fillStyle = rt.def.mood.fog; gx.fillRect(0, 0, w, h); gx.globalAlpha = 1;
    veil = document.createElement('canvas'); veil.width = w; veil.height = h;
    unknown = document.createElement('canvas'); unknown.width = rt.grid.w; unknown.height = rt.grid.h;
    if (!mistTex) {   // one soft cloud texture, made once, that tiles
      mistTex = document.createElement('canvas'); mistTex.width = mistTex.height = 128; const mx = mistTex.getContext('2d');
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 26; i++) { const x = rnd() * 128, y = rnd() * 128, r = 14 + rnd() * 26; for (const [ox, oy] of [[0, 0], [128, 0], [-128, 0], [0, 128], [0, -128]]) { const g = mx.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, 'rgba(200,215,225,0.16)'); g.addColorStop(1, 'rgba(200,215,225,0)'); mx.fillStyle = g; mx.fillRect(x + ox - r, y + oy - r, r * 2, r * 2); } }
    }
    return any;
  }
  // What is seen changes a cell at a time as the party walks; drawn as it changes, the dark retreats in steps. So each
  // cell's dimming and veil ease toward where they should be over about half a second, and the edge rolls back.
  let fogNow = null, veilNow = null, fogT = 0;
  const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function updateFog(rt) {
    const { w, h } = rt.grid, n = w * h;
    let snap = false;
    if (!fogCanvas || fogFor !== rt) { fogCanvas = document.createElement('canvas'); fogCanvas.width = w; fogCanvas.height = h; fogFor = rt; rt.fogDirty = true; veilFor = null; fogNow = new Float32Array(n); veilNow = new Float32Array(n); snap = true; }
    if (veilFor !== rt) { if (buildGhost(rt)) veilFor = rt; rt.fogDirty = true; }
    const t = performance.now(), dt = Math.min(100, t - fogT); fogT = t;
    if (!rt.fogDirty && !rt.fogMoving) return;
    rt.fogDirty = false;
    const step = snap || reduceMotion ? 1e9 : dt / 480 * 255;
    const fx = fogCanvas.getContext('2d'), img = fx.createImageData(w, h), d = img.data;
    const ux = unknown.getContext('2d'), uimg = ux.createImageData(w, h), u = uimg.data;
    const col = rt.def.mood.fog, r = parseInt(col.slice(1, 3), 16), g = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
    let moving = false;
    for (let i = 0; i < n; i++) {
      const fogTo = rt.visible[i] ? 0 : rt.explored[i] ? 118 : 0, veilTo = rt.visible[i] || rt.explored[i] ? 0 : 255;   // remembered ground: dimmed; unknown ground: where the veil goes
      let f = fogNow[i], v = veilNow[i];
      if (f !== fogTo) { f = f < fogTo ? Math.min(fogTo, f + step * 0.6) : Math.max(fogTo, f - step); fogNow[i] = f; moving = true; }
      if (v !== veilTo) { v = v < veilTo ? Math.min(veilTo, v + step) : Math.max(veilTo, v - step); veilNow[i] = v; moving = true; }
      d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; d[i * 4 + 3] = f;
      u[i * 4] = u[i * 4 + 1] = u[i * 4 + 2] = 255; u[i * 4 + 3] = v;
    }
    rt.fogMoving = moving;
    fx.putImageData(img, 0, 0); ux.putImageData(uimg, 0, 0);
  }
  /** Lay the dimming and the veil over the map. `to` and the rectangle let the small map use the same picture. */
  function drawFog(rt, now, to = ctx, x = 0, y = 0, w = rt.pxW, h = rt.pxH) {
    to.imageSmoothingEnabled = true;
    to.drawImage(fogCanvas, 0, 0, rt.grid.w, rt.grid.h, x, y, w, h);
    const vx = veil.getContext('2d'); vx.imageSmoothingEnabled = true;
    vx.globalCompositeOperation = 'copy'; vx.drawImage(ghost, 0, 0);
    vx.globalCompositeOperation = 'lighter';
    const t = now / 1000, a = (t * 5) % 128, b = (t * 3) % 128;
    for (let yy = -128; yy < veil.height + 128; yy += 128) for (let xx = -128; xx < veil.width + 128; xx += 128) { vx.globalAlpha = 0.55; vx.drawImage(mistTex, xx + a, yy + b * 0.5); vx.globalAlpha = 0.4; vx.drawImage(mistTex, xx + 64 - b, yy + 40 + a * 0.3 - 64); }
    vx.globalAlpha = 1; vx.globalCompositeOperation = 'destination-in'; vx.drawImage(unknown, 0, 0, rt.grid.w, rt.grid.h, 0, 0, veil.width, veil.height);
    vx.globalCompositeOperation = 'source-over';
    to.drawImage(veil, 0, 0, veil.width, veil.height, x, y, w, h);
  }

  function draw(g, alpha, now) {
    // The screen can change shape without telling us (a phone turned while the app slept, a toolbar sliding away): if the
    // canvas no longer matches its box the picture stretches and taps land elsewhere, so check every frame. It costs nothing.
    if (canvas.clientWidth !== W || canvas.clientHeight !== H || Math.min(window.devicePixelRatio || 1, 2.5) !== dpr) { resize(); if (g.rt && g.zoomBy) g.zoomBy(1, 0, 0); }
    const rt = g.rt; if (!rt) return;
    const cam = g.cam, z = cam.zoom, world = rt.world, state = g.state;
    look = lookOf(rt.def);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = rt.def.mood.fog; ctx.fillRect(0, 0, W, H);
    const jolt = g.shake ? Math.max(0, 1 - (now - g.shake.t) / 260) * g.shake.amp : 0;   // a heavy blow jolts the view for a quarter of a second
    ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (W / 2 - cam.x * z + Math.sin(now / 17) * jolt), dpr * (H / 2 - cam.y * z + Math.cos(now / 13) * jolt));
    ctx.imageSmoothingEnabled = true;
    const vx = cam.x - W / 2 / z, vy = cam.y - H / 2 / z, vw = W / z, vh = H / z;
    drawChunkSlice(rt, vx, vy, vw, vh);
    const t = now / 1000, view = { vx, vy, vw, vh };
    if (g.life) g.life.ground(ctx, view, now);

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
    if (g.moveMark && now - g.moveMark.t < 700) { const k = (now - g.moveMark.t) / 700; ring(g.moveMark.x, g.moveMark.y, 6 + 14 * k, `rgba(230,195,106,${1 - k})`, 2); }
    const focus = world.byId[g.sel[0]];
    for (const a of world.actors) {
      if (!a.alive || a.removed) continue;
      const x = lerp(a.px, a.x, alpha), y = lerp(a.py, a.y, alpha);
      if (a.team === 'party') ring(x, y, a.r + 5, a.downed ? '#888' : g.sel.includes(a.id) ? '#e6c36a' : 'rgba(232,220,192,0.5)', g.sel.includes(a.id) ? 2.5 : 1.2);
      else if (isVisible(rt, a.x, a.y)) {
        const targeted = focus && focus.targetId === a.id;
        if (a.active || targeted) ring(x, y, a.r + 5, targeted ? '#ffd24a' : '#c8402f', targeted ? 3 : 1.8);
        else if (g.highlight) ring(x, y, a.r + 5, a.talk ? '#ffe9a0' : '#ff9a7a', 1.5, [4, 4]);
      }
    }
    if (g.targeting) {
      const ab = ABILITIES[g.targeting.ability], src = world.byId[g.targeting.actor];
      if (src && ab.range && ab.range !== 'weapon') { ctx.beginPath(); ctx.arc(src.x, src.y, ab.range * CELL, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 1.5; ctx.stroke(); ctx.setLineDash([]); }
    }

    // --- y-sorted things ---
    const D = [];
    rt.built.occluders.forEach((oc, k) => {
      if (oc.x > vx + vw || oc.x + oc.w < vx || oc.y > vy + vh || oc.y + oc.h < vy) return;
      D.push({ y: oc.baseY, f: () => { const c = oc.soft && g.isPainted && g.isPainted(rt.def) ? cutout(rt, oc, k) : null; if (c) ctx.drawImage(c, oc.x, oc.y); else if (!oc.soft || !g.isPainted || !g.isPainted(rt.def)) drawChunkSlice(rt, oc.x, oc.y, oc.w, oc.h); } });
    });
    for (const gt of rt.gates) { const going = gt.open && gt.openT ? (now - gt.openT) / 600 : gt.open ? 1 : 0; if (going < 1 && isExplored(rt, gt.x, gt.y)) D.push({ y: gt.y + 16, f: () => { const cells = (gt.w || 1) * (gt.h || 1); const sc = Math.max(1, Math.sqrt(cells) * 0.75); sprite(gt.sprite, gt.x + Math.sin(going * 40) * going * 2, gt.y + 14 + going * 10, { scale: sc, alpha: 1 - going * going, sy: 1 - going * 0.25 }); if (g.highlight && !gt.open) label(gt.label, gt.x, gt.y - 50 * sc, '#f9c'); } }); }
    for (const e of [...rt.npcs, ...rt.interactables, ...rt.containers, ...(rt.extras || [])]) {
      if (!entityVisible(state, e) || !isExplored(rt, e.x, e.y)) continue;
      if (e.kind === 'extra' && !isVisible(rt, e.x, e.y)) continue;
      const opened = e.kind === 'container' && state.opened[e.id];
      const ex = e.px == null ? e.x : lerp(e.px, e.x, alpha), ey = e.py == null ? e.y : lerp(e.py, e.y, alpha);   // walkers move once a tick; draw them in between
      D.push({ y: ey, f: () => {
        const person = e.kind === 'npc' || e.kind === 'extra', posed = Assets.frames(e.sprite) >= 9;
        const walking = person && e.moving, ph = t * 2 + (e.cx || 0) * 1.7 + (e.id ? e.id.length : 0);
        const bob = !person ? 0 : walking ? Math.abs(Math.sin((e.walk || 0) * Math.PI / 2)) * (posed ? 1.2 : 2.4) : Math.sin(ph) * (posed ? 0.5 : 1.2);
        const shake = e.shakeT && now - e.shakeT < 320 ? Math.sin((now - e.shakeT) / 22) * (1 - (now - e.shakeT) / 320) : 0;   // a chest rattles as it opens, a rope swings
        if (g.highlight && !opened && e.kind !== 'extra') ring(ex, ey, 20, '#ffe9a0', 2, [5, 4]);
        if (posed) { const A = Assets.get(e.sprite); shadow(ex, ey + 4, (A.tall || A.h) * (A.scale || 0.3) * 0.15 * (e.scale || 1), 0.32); }
        let frame = posed ? e.pose || 0 : 0;
        if (walking && frame >= POSE.walk && frame < POSE.walk + 4 && e.py != null && Assets.frames(e.sprite) >= FULL && e.y - e.py < -Math.abs(e.x - e.px) * 0.7) frame += POSE.backWalk - POSE.walk;   // someone painted from behind too walks away from us showing their back
        sprite(e.sprite, ex + shake * 2.5, ey + 6 - bob, { alpha: opened ? 0.45 : 1, flip: e.face < 0, frame, rot: shake * 0.05, scale: e.scale || 1, groundY: ey + 6,
          sy: 1 + (person && !walking ? Math.sin(ph) * 0.012 : 0) });
        if (e.kind !== 'extra' && (g.highlight || e.kind === 'npc')) label(e.name, ex, ey - (e.kind === 'npc' ? 82 : 50), e.kind === 'npc' ? '#ffe9a0' : '#fff', 11);
        if (g.marker && g.marker.ref === e.id) questPin(ex, ey - (e.kind === 'npc' ? 98 : 66), t);
      } });
    }
    if (g.life) g.life.sorted(D, ctx, view, now);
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
    // things in flight: arrows, thrown light, sung notes
    for (const sh of g.shots || []) {
      const k = (now - sh.t) / sh.life; if (k < 0 || k > 1) continue;
      const e = k * k * (3 - 2 * k), hx = lerp(sh.x0, sh.x1, e), hy = lerp(sh.y0, sh.y1, e) - Math.sin(k * Math.PI) * (sh.arc || 0);
      const k2 = Math.max(0, k - 0.12), e2 = k2 * k2 * (3 - 2 * k2), tx = lerp(sh.x0, sh.x1, e2), ty = lerp(sh.y0, sh.y1, e2) - Math.sin(k2 * Math.PI) * (sh.arc || 0);
      ctx.save(); ctx.lineCap = 'round';
      if (sh.kind === 'arrow') { ctx.strokeStyle = 'rgba(40,30,20,0.9)'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke(); ctx.strokeStyle = 'rgba(235,235,225,0.9)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(lerp(tx, hx, 0.7), lerp(ty, hy, 0.7)); ctx.lineTo(hx, hy); ctx.stroke(); }
      else {
        const gr = ctx.createRadialGradient(hx, hy, 0, hx, hy, sh.r || 9); gr.addColorStop(0, sh.color); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = sh.color; ctx.globalAlpha = 0.5; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
        ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(hx, hy, sh.r || 9, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
    // quick strokes of light where a blow lands
    for (const sl of g.slashes || []) {
      const k = (now - sl.t) / sl.life; if (k < 0 || k > 1) continue;
      ctx.save(); ctx.translate(sl.x, sl.y); ctx.rotate(sl.rot); ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = sl.color; ctx.lineCap = 'round'; ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(0, 0, sl.r, -0.9 + k * 0.5, 0.2 + k * 1.3); ctx.stroke(); ctx.restore();
    }
    if (g.life) g.life.air(ctx, view, now);
    // fog
    updateFog(rt);
    drawFog(rt, now);
    if (rt.def.mood.tint) { ctx.fillStyle = rt.def.mood.tint; ctx.fillRect(vx, vy, vw, vh); }
    edgeFade(rt, vx, vy, vw, vh);
    // speech bubbles sit above the fog
    if (g.bubble) {
      const a = world.byId[g.bubble.who];
      if (a) bubble(g.bubble.text, lerp(a.px, a.x, alpha), lerp(a.py, a.y, alpha) - 90, z, cam);
    }
    if (g.fadeT && now - g.fadeT < 480) { const k = (now - g.fadeT) / 480; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1 - k * k; ctx.fillStyle = rt.def.mood.fog; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; return; }   // a new place fades up out of its own dark
    for (const e of rt.extras || []) if (e.say && now < e.say.until && isVisible(rt, e.x, e.y) && entityVisible(state, e)) bubble(e.say.text, e.x, e.y - 86 * (e.scale ? 0.8 : 1), z, cam);
  }

  /** The tracked quest's mark: a small bronze bell, swinging a little. */
  function questPin(x, y, t, c = ctx, size = 1) {
    const sw = Math.sin(t * 2.6) * 0.12;
    c.save(); c.translate(x, y - 12); c.rotate(sw); c.scale(size, size);
    c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 4;
    c.beginPath(); c.moveTo(-9, 16); c.quadraticCurveTo(-8, 3, -4.5, 0.5); c.quadraticCurveTo(0, -3, 4.5, 0.5); c.quadraticCurveTo(8, 3, 9, 16); c.closePath();
    const gr = c.createLinearGradient(-9, 0, 9, 0); gr.addColorStop(0, '#f3d27a'); gr.addColorStop(0.5, '#d2a84e'); gr.addColorStop(1, '#8a6a2a');
    c.fillStyle = gr; c.fill(); c.shadowBlur = 0; c.strokeStyle = '#3a2a08'; c.lineWidth = 1.4; c.stroke();
    c.fillStyle = '#3a2a08'; c.fillRect(-10.5, 15, 21, 2.4); c.beginPath(); c.arc(0, 19.5, 2.4, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(0, -3.5, 2.2, 0, Math.PI * 2); c.strokeStyle = '#d2a84e'; c.lineWidth = 1.6; c.stroke();
    c.restore();
  }
  function bubble(text, x, y, z, cam) {
    const s = Math.max(1, 1 / z) * 12;
    ctx.font = `${s * 1.12}px "Crimson Pro", Georgia, serif`; ctx.textAlign = "left";
    const maxW = 190 * (s / 12), words = text.split(' '), lines = []; let cur = '';
    for (const w of words) { const tw = cur ? cur + ' ' + w : w; if (ctx.measureText(tw).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tw; }
    lines.push(cur);
    const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 16, h = lines.length * (s + 3) + 12;
    // keep the whole bubble on the screen and clear of the log and the buttons along the top
    const top = cam.y + (100 - H / 2) / z, left = cam.x + (70 - W / 2) / z, right = cam.x + (W / 2 - 8) / z;
    const bx = Math.max(left, Math.min(right - w, x - w / 2)), by = Math.max(top, y - h), tail = by === y - h;
    ctx.fillStyle = 'rgba(250,244,225,0.96)'; ctx.strokeStyle = '#2a2418'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, w, h, 8) : ctx.rect(bx, by, w, h); ctx.fill(); ctx.stroke();
    if (tail) { ctx.beginPath(); ctx.moveTo(x - 6, by + h - 1); ctx.lineTo(x, by + h + 8); ctx.lineTo(x + 6, by + h - 1); ctx.fill(); }
    ctx.fillStyle = '#1d1a12';
    lines.forEach((l, i) => ctx.fillText(l, bx + 8, by + 8 + s + i * (s + 3) - 2));
  }

  /** A status that means "on guard": it helps, and it raises Guard or soaks damage. */
  const braced = st => { const d = STATUSES[st.id]; return !!d && !d.bad && (!!d.absorb || !!(d.mods && d.mods.guard > 0)); };
  function drawActor(g, a, an, x, y, now, t) {
    const dead = !a.alive, k = dead ? Math.min(1, (now - an.dieT) / 700) : 0;
    const posed = Assets.frames(a.sprite) >= 9;
    const lunge = Math.max(0, 1 - (now - an.lungeT) / 180), lx = an.lx * lunge * 10, ly = an.ly * lunge * 10;
    // the walk cycle advances with ground covered, so feet keep pace at any game speed and stop when the walker does
    const px0 = an.wx ?? x, py0 = an.wy ?? y, step = Math.hypot(x - px0, y - py0); an.wx = x; an.wy = y; if (step < 40) an.walk = (an.walk || 0) + step / (ACTOR_SCALE * STRIDE);
    const walk = a.moving ? Math.sin(posed ? an.walk * Math.PI / 2 : t * 14 + an.seed) : 0;
    const bob = a.moving ? Math.abs(walk) * (posed ? 1.4 : 3) : Math.sin(t * 2.2 + an.seed) * 0.8;
    const hit = Math.max(0, 1 - (now - an.flash) / 220);
    const casting = a.cast && a.cast.ability !== 'basic' ? 1 : 0;
    // With a second sheet a walker heading up the screen shows their back, and keeps it turned until they next act.
    const full = Assets.frames(a.sprite) >= FULL;
    if (full && a.moving) { const mx = a.x - a.px, my = a.y - a.py; if (Math.abs(mx) + Math.abs(my) > 0.5) an.back = my < -Math.abs(mx) * (an.back ? 0.4 : 0.7); }   // read from the sim's own step, so the first frame is already right; the two slopes stop a walker on the borderline from turning round and round
    let frame = POSE.idle;
    if (posed) {
      const acting = now - (an.strikeT || 0) < 260 || !!a.cast || now - (an.skillT || 0) < 420;
      if (acting || dead || a.downed) an.back = false;
      if (dead || a.downed) frame = POSE.down;
      else if (full && a.statuses.some(st => STATUSES[st.id] && STATUSES[st.id].noAct)) { frame = POSE.kneel; an.back = false; }   // stunned or lulled: down on one knee (a creature's sixteenth pose is its stagger)
      else if (now - (an.strikeT || 0) < 260) frame = POSE.strike;
      else if (a.cast) frame = isBlow(a.cast.ability) ? POSE.windup : full && a.team === 'enemy' && ABILITIES[a.cast.ability] && ABILITIES[a.cast.ability].telegraph ? POSE.threat : POSE.skill;   // a creature's fifteenth pose is its threat, shown while it gathers a telegraphed attack
      else if (now - (an.skillT || 0) < 420) frame = POSE.skill;
      else if (full && now - (an.drinkT || 0) < 750) { frame = POSE.drink; an.back = false; }
      else if (full && now - (an.kneelT || 0) < 650) { frame = POSE.kneel; an.back = false; }
      else if (full && now - an.flash < 320) { frame = POSE.flinch; an.back = false; }   // held a little longer than the white flash, long enough to read
      else if (a.moving) frame = (an.back ? POSE.backWalk : POSE.walk) + (Math.floor(an.walk) & 3);
      else if (full && an.back) frame = POSE.back;
      else if (full && g.rt.world.inCombat && a.statuses.some(braced)) frame = POSE.guard;
    }
    const lying = !posed && a.downed;
    const o = { frame, flip: a.facing < 0, rot: lying ? Math.PI / 2 : dead && !posed ? k * 1.2 : walk * (posed ? 0.02 : 0.05), alpha: dead ? 1 - k : a.downed ? (posed ? 0.85 : 0.6) : 1, flash: hit,
      sx: 1 + hit * 0.12 - casting * 0.03 * Math.sin(t * 20), sy: 1 - hit * 0.12 + (a.moving ? 0 : Math.sin(t * 2.2 + an.seed) * 0.012) + casting * 0.04 * Math.sin(t * 20) };
    for (const s of a.statuses) if (STATUSES[s.id].untargetable) o.alpha = 0.4;
    if (posed && !dead) shadow(x, y + 3, a.r * (a.downed ? 2.1 : 1.15), o.alpha * 0.34);
    o.groundY = y + 4; o.cast = !dead && !a.downed;
    const dim = sprite(a.sprite, x + lx, (lying ? y - 8 : y - bob) + ly + (lying ? 0 : 4), o) || { h: 90 };
    if (dead || a.downed) { if (a.downed) label('down', x, y - 30, '#bbb', 10); return; }
    const top = y - dim.h * 0.92;
    const showBar = a.team === 'party' ? g.rt.world.inCombat || a.hp < a.maxHp : a.active || a.hp < a.maxHp;
    let by = top - 4;
    if (showBar) {
      const w = Math.max(34, a.r * 3), f = Math.max(0, a.hp / a.maxHp);
      ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillRect(x - w / 2 - 1, by - 1, w + 2, 6);
      ctx.fillStyle = a.team === 'party' ? '#9dbb6a' : '#c8402f'; ctx.fillRect(x - w / 2, by, w * f, 4);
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
    c.fillStyle = '#17120d'; c.fillRect(0, 0, cv.width, cv.height);   // the bars beside a map that is not the panel's shape are board, not a void
    for (const ch of rt.def.chunks) { const im = Assets.image(ch.asset); if (im && im.naturalWidth) c.drawImage(im, ox + ch.x * CELL * k, oy + ch.y * CELL * k, 1536 * k, 1024 * k); }
    updateFog(rt); rt.fogDirty = false;
    updateFog(rt); drawFog(rt, performance.now(), c, ox, oy, rt.pxW * k, rt.pxH * k);
    const dot = (x, y, col, r = 4) => { c.beginPath(); c.arc(ox + x * k, oy + y * k, r, 0, Math.PI * 2); c.fillStyle = col; c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1; c.stroke(); };
    for (const ex of rt.def.exits) if (isExplored(rt, Math.min(rt.pxW - 1, (ex.x + ex.w / 2) * CELL), (ex.y + ex.h / 2) * CELL)) { c.fillStyle = 'rgba(140,230,160,0.8)'; c.fillRect(ox + ex.x * CELL * k - 2, oy + ex.y * CELL * k - 2, ex.w * CELL * k + 4, ex.h * CELL * k + 4); }
    for (const e of rt.npcs) if (entityVisible(g.state, e) && isExplored(rt, e.x, e.y)) dot(e.x, e.y, '#ffe9a0', 3);
    for (const e of rt.containers) if (!g.state.opened[e.id] && isExplored(rt, e.x, e.y)) dot(e.x, e.y, '#c9a04a', 2.5);
    for (const a of rt.world.actors) if (a.alive && !a.removed) { if (a.team === 'party') dot(a.x, a.y, '#7dff8a', 4.5); else if (isVisible(rt, a.x, a.y)) dot(a.x, a.y, '#ff5a3c', 3.5); }
    if (g.marker) questPin(ox + g.marker.x * k, oy + g.marker.y * k + 4, 0, c, 0.8);   // the same bell as in the world, hung still
  }
  return { resize, draw, drawMini, size };
}
