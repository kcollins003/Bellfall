// The game controller: owns the running state, steps the sim, turns input events into orders,
// and turns sim events into log lines, floating numbers and UI updates.
import { TICK_MS, ROUND_TICKS, CELL } from '../rules/consts.js';
import { tickWorld, orderMove, orderAttack, orderAbility, startCombat, addPartyActor, refreshPartyActor, abilityOf, dist, heal as healActor, dealDamage, eff, attackBonus, hasFlag } from '../rules/world.js';
import { derive, gearVariant, hitChance, bestSkill, pendingChoices } from '../rules/rules.js';
import { soundsFor, abilitySound } from './soundmap.js';
import { createLife } from './life.js';
import { isBlow } from '../engine/render.js';
import { TERRAIN, TERRAIN_IDS } from './areabuild.js';
import { rollDice, avgDice } from '../engine/rng.js';
import { think } from '../rules/ai.js';
import { ABILITIES, STATUSES } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { AREAS } from '../data/areas/index.js';
import { QUESTS } from '../data/quests.js';
import { BANTER } from '../data/banter.js';
import { DIALOGUES } from '../data/dialogue/index.js';
import { createArea, syncArea, removeEncounter, savePositions, updateFog, pick, formation, entityVisible, isVisible } from './area.js';
import { run, test } from './script.js';
import { partyChars, addItem, removeItem, countItem } from './state.js';
import { Assets } from '../engine/assets.js';
import { writeSave } from '../engine/save.js';
import { cellOf, walkablePx, nearestWalkable } from '../rules/path.js';

const VS = { guard: 'Guard', body: 'Body', will: 'Will' };

export function createGame(ui) {
  const g = {
    state: null, rt: null, cam: { x: 0, y: 0, zoom: 1, follow: true }, paused: false, blocked: 0, sel: [], targeting: null, pending: null,
    highlight: false, anims: {}, floats: [], particles: [], rings: [], shots: [], slashes: [], shake: null, talkRef: null, bubble: null, bubbleQ: [], moveMark: null, marker: null, log: [],
    acc: 0, lastSave: 0, banterAt: 600, afterDialogue: [], dialogueOpen: false, exitCooldown: 0, over: false, speedMul: 1,
  };
  const now = () => performance.now();
  const W = () => g.rt.world;
  const focus = () => W().byId[g.sel[0]];
  const partyActors = () => W().actors.filter(a => a.team === 'party');
  g.focus = focus; g.partyActors = partyActors;

  g.addLog = (text, cls = '') => { g.log.push({ text, cls }); if (g.log.length > 250) g.log.shift(); ui.onLog && ui.onLog(); };
  g.toast = (text, cls) => ui.toast(text, cls);
  const float = (a, text, color, size) => g.floats.push({ x: a.x + (Math.random() - 0.5) * 16, y: a.y, text, color, size, t: now(), life: 1100 });
  const burst = (x, y, color, n = 8) => { for (let i = 0; i < n; i++) { const ang = Math.random() * 6.28, sp = 20 + Math.random() * 30; g.particles.push({ x, y: y - 30, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: 3 + Math.random() * 3, color, t: now(), life: 500 }); } };

  const FLIGHT = { bell: '255,217,138', light: '255,246,200', heal: '150,255,170', hush: '176,156,255' };   // what a thrown note, prayer or curse looks like in the air
  const shoot = (src, t, kind, color) => g.shots.push({ kind, color: color ? `rgba(${color},0.95)` : null, x0: src.x + src.facing * 10, y0: src.y - 34, x1: t.x, y1: t.y - 30, arc: kind === 'arrow' ? Math.min(26, Math.hypot(t.x - src.x, t.y - src.y) * 0.08) : 6, t: now(), life: kind === 'arrow' ? 150 : 230, r: 10 });
  const slash = (t, color = '#fff') => g.slashes.push({ x: t.x, y: t.y - 30, r: 16 + t.r * 0.5, rot: Math.random() * 6.28, color, t: now(), life: 190 });
  g.life = createLife(g);

  // ---------- host interface for scripts ----------
  const host = {
    toast: t => g.toast(t),
    refresh: () => g.sync(),
    onQuest: () => { g.updateMarker(); g.sfx('quest'); },
    onLevel: ids => { g.sfx('levelup'); g.refreshParty(true); g.toast(`Level up! The party is now level ${g.state.chars.hero.level}.`, 'good'); g.addLog(`The party reaches level ${g.state.chars.hero.level}.`, 'good'); ui.hudDirty(); },
    onJoin: id => { const h = W().byId.hero; const c = nearestWalkable(g.rt.grid, cellOf(h.x) + 1, cellOf(h.y) + 1) || [cellOf(h.x), cellOf(h.y)]; const a = addPartyActor(W(), g.state.chars[id], c[0] * CELL + 16, c[1] * CELL + 16); g.refreshParty(); g.sel = g.state.party.slice(); ui.hudDirty(); },
    startCombat: enc => defer(() => { g.sync(); startCombat(W(), enc); }),
    resolveEncounter: enc => removeEncounter(g.rt, enc),
    gotoArea: (area, entry) => defer(() => g.enterArea(area, entry)),
    openShop: id => defer(() => ui.openShop(id)),
    startDialogue: id => defer(() => g.talk(id)),
    banter: id => g.banter(id),
    chapter: n => defer(() => { g.autosave(); ui.showSlides(n, () => { delete g.state.pendingChapter; if (n === 2) { g.runFx('flag:ch2'); g.enterArea('reedmere', 'start'); } else { g.runFx('flag:ch3 quest:still:1'); g.enterArea('shore', 'start'); } g.autosave(); }); }),
    finale: () => defer(() => { g.over = true; g.autosave(); ui.showSlides('final'); }),
    partySwap: () => defer(() => ui.openParty()),
    healParty: () => { for (const a of partyActors()) { a.hp = a.maxHp; a.downed = false; } },
  };
  g.host = host;
  function defer(fn) { if (g.dialogueOpen) g.afterDialogue.push(fn); else fn(); }
  g.dialogueClosed = () => { g.dialogueOpen = false; g.talkRef = null; const q = g.afterDialogue.splice(0); for (const fn of q) fn(); g.sync(); if (g.rt && !W().inCombat && ui.teach) ui.teach('explore'); };
  g.talk = id => { if (!DIALOGUES[id]) return; g.dialogueOpen = true; ui.openDialogue(id); };
  g.runFx = fx => run(g.state, fx, host);

  // ---------- lifecycle ----------
  g.start = (state, usePos = false) => {
    g.state = state; g.over = false; g.log = []; g.paused = false; g.speedMul = state.settings.speed || 1;
    g.enterArea(state.areaId, state.entry || 'start', usePos);
    if (!usePos) g.autosave();
    if (state.pendingChapter) host.chapter(state.pendingChapter); // the app was closed between chapters
  };
  g.enterArea = (areaId, entry, usePos = false) => {
    if (g.rt) savePositions(g.rt, g.state);
    const first = !g.state.visited.includes(areaId);
    g.state.areaId = areaId; g.state.entry = entry;
    if (first) g.state.visited.push(areaId);
    g.rt = createArea(g.state, areaId, entry, usePos); g.life.enter();
    g.anims = {}; g.floats = []; g.particles = []; g.rings = []; g.shots = []; g.slashes = []; g.pending = null; g.targeting = null; g.bubble = null; g.bubbleQ = []; g.talkRef = null;
    g.sel = g.state.party.slice();
    g.refreshParty();
    const h = W().byId.hero; g.cam.x = h.x; g.cam.y = h.y; g.cam.follow = true; clampCam();
    g.updateMarker(); g.exitCooldown = 20; g.wasInExit = true; g.inExit = null; g.fadeT = now();
    if (g.audio) { g.audio.setMood(g.rt.def.sound || 'town'); g.audio.setCombat(false); }
    g.addLog(`— ${g.rt.def.name} —`, 'head');
    if (first) g.toast(g.rt.def.name, 'area');
    savePositions(g.rt, g.state);
    ui.hudDirty();
  };
  g.sync = () => {
    if (!g.rt) return;
    const shut = g.rt.gates.filter(gt => gt.open === false);
    syncArea(g.rt, g.state);
    for (const gt of shut) if (gt.open) { gt.openT = now(); g.sfx('gate', gt); g.life.puff(gt.x, gt.y + 10, '170,160,140', 10); }   // a gate that was shut a moment ago grinds aside
    g.updateMarker(); ui.hudDirty();
  };
  g.refreshParty = (healFull = false) => {
    for (const a of partyActors()) {
      const c = g.state.chars[a.id]; refreshPartyActor(a, c);
      const v = gearVariant(c); a.sprite = Assets.pcSprite(c.look, v.weight, v.wtype);
      if (healFull && !W().inCombat) { a.hp = a.maxHp; }
    }
    ui.hudDirty();
  };
  /** Change who is walking with the hero (others wait in reserve). */
  g.setParty = ids => {
    const h = W().byId.hero; savePositions(g.rt, g.state);
    g.state.party = ['hero', ...ids.filter(id => id !== 'hero' && g.state.chars[id])].slice(0, 4);
    for (const id of g.state.party) if (!g.state.pos[id]) g.state.pos[id] = [Math.round(h.x), Math.round(h.y)];
    g.rt = createArea(g.state, g.state.areaId, g.state.entry, true); g.life.enter();
    g.anims = {}; g.sel = g.state.party.slice(); g.refreshParty(true); g.updateMarker(); ui.hudDirty();
  };
  /** Rebuild the current area in place (same positions): used when a setting that is baked into the world changes. */
  g.reloadArea = () => {
    if (!g.rt || W().inCombat) return false;
    savePositions(g.rt, g.state);
    g.rt = createArea(g.state, g.state.areaId, g.state.entry, true); g.life.enter();
    g.anims = {}; g.pending = null; g.targeting = null; g.sel = g.state.party.slice(); g.refreshParty(); g.updateMarker(); g.wasInExit = true; g.inExit = null; ui.hudDirty();
    return true;
  };
  g.autosave = (force = false) => { if (!g.rt || (W().inCombat && !force)) return; savePositions(g.rt, g.state); writeSave('auto', g.state); g.lastSave = g.state.ticks; };
  g.saveTo = slot => { savePositions(g.rt, g.state); return writeSave(slot, g.state); };

  g.updateMarker = () => {
    g.marker = null;
    const s = g.state; if (!s || !g.rt) return;
    const order = Object.keys(QUESTS).filter(id => s.quests[id] && !s.quests[id].done);
    const mains = order.filter(id => QUESTS[id].kind === 'main');
    const tracked = s.flags.tracked && order.includes(s.flags.tracked) ? s.flags.tracked : (mains[mains.length - 1] || order[0]);
    g.tracked = tracked || null;
    if (!tracked) return;
    const st = QUESTS[tracked].stages[s.quests[tracked].stage]; if (!st || !st.marker) return;
    const m = st.marker;
    if (m.area !== g.rt.def.id) { // point at the way out: a door that leads there, the door back out of a room, or the road
      const here = g.rt.def, door = here.exits.find(e => e.to === m.area) || (here.within && here.exits.find(e => e.to === here.within));
      if (door) { g.marker = { x: (door.x + door.w / 2) * CELL, y: (door.y + door.h / 2) * CELL, away: true }; return; }
      const ex = g.rt.def.exits.find(e => e.to === 'worldmap' && (g.rt.def.id !== 'fenward' || (m.area === 'foundry') === (e.id === 'east'))) || g.rt.def.exits.find(e => e.to === 'worldmap');
      if (ex) g.marker = { x: (ex.x + ex.w / 2) * CELL, y: (ex.y + ex.h / 2) * CELL, away: true };
      return;
    }
    if (m.ref) {
      const e = [...g.rt.npcs, ...g.rt.interactables].find(o => o.id === m.ref && entityVisible(s, o)) || (m.alt && g.rt.def.exits.find(o => o.id === m.alt));
      if (e) g.marker = e.kind ? { x: e.x, y: e.y, ref: e.id } : { x: (e.x + e.w / 2) * CELL, y: (e.y + e.h / 2) * CELL };
    } else g.marker = { x: m.x * CELL + 16, y: m.y * CELL + 16 };
  };

  // ---------- camera ----------
  function clampCam() {
    const { W: sw, H: sh } = ui.viewSize(), z = g.cam.zoom, hw = sw / 2 / z, hh = sh / 2 / z, rt = g.rt;
    const v = rt.def.view;   // a room names the part of its picture worth looking at (cells: x, y, w, h); the view stays on it, and centres on it when it all fits
    if (v) {
      const x0 = v[0] * CELL, y0 = v[1] * CELL, x1 = x0 + v[2] * CELL, y1 = y0 + v[3] * CELL;
      g.cam.x = x1 - x0 <= hw * 2 ? (x0 + x1) / 2 : Math.max(x0 + hw, Math.min(x1 - hw, g.cam.x));
      g.cam.y = y1 - y0 <= hh * 2 ? (y0 + y1) / 2 : Math.max(y0 + hh, Math.min(y1 - hh, g.cam.y));
      return;
    }
    g.cam.x = rt.pxW <= hw * 2 ? rt.pxW / 2 : Math.max(hw - 150 / z, Math.min(rt.pxW - hw + 150 / z, g.cam.x));
    g.cam.y = rt.pxH <= hh * 2 ? rt.pxH / 2 : Math.max(hh - 80 / z, Math.min(rt.pxH - hh + 80 / z, g.cam.y));
  }
  g.screenToWorld = (sx, sy) => { const { W: sw, H: sh } = ui.viewSize(); return { x: g.cam.x + (sx - sw / 2) / g.cam.zoom, y: g.cam.y + (sy - sh / 2) / g.cam.zoom }; };
  /** Play a sound, placed left or right by where its actor is on screen. Quiet if the audio engine is not there. */
  g.audio = null;
  g.sfx = (name, a = null, o = {}) => {
    if (!g.audio || !name) return;
    let pan = 0;
    if (a && g.rt) { const { W: sw } = ui.viewSize(), k = (g.worldToScreen(a.x, a.y).x / sw) * 2 - 1; if (Math.abs(k) > 1.6) return; pan = Math.max(-1, Math.min(1, k)) * 0.7; }
    g.audio.play(name, { ...o, pan });
  };
  function footsteps(t) {
    const w = W(), ter = g.rt.built.terrain, gw = g.rt.grid.w;
    for (const a of w.actors) {
      if (!a.alive || a.downed || !a.moving || (a.team === 'enemy' && !isVisible(g.rt, a.x, a.y))) continue;
      const an = g.anims[a.id]; if (!an || t - (an.stepT || 0) < 300 / Math.min(2, g.speedMul)) continue;
      an.stepT = t + (an.seed || 0) * 8;
      const step = (TERRAIN[TERRAIN_IDS[ter[Math.floor(a.y / CELL) * gw + Math.floor(a.x / CELL)]]] || {}).step || 'dirt';
      g.sfx(step === 'splash' ? 'splash' : 'step_' + step, a, { vol: a.team === 'party' ? 0.5 : 0.35, vary: 0.2 });
      g.life.step(a, step);
    }
  }
  g.worldToScreen = (x, y) => { const { W: sw, H: sh } = ui.viewSize(); return { x: (x - g.cam.x) * g.cam.zoom + sw / 2, y: (y - g.cam.y) * g.cam.zoom + sh / 2 }; };
  g.centerOn = a => { if (a) { g.cam.x = a.x; g.cam.y = a.y; g.cam.follow = true; clampCam(); } };
  g.zoomBy = (f, sx, sy) => {
    const before = g.screenToWorld(sx, sy);
    g.cam.zoom = Math.max(0.45, Math.min(2.2, g.cam.zoom * f));
    const after = g.screenToWorld(sx, sy);
    g.cam.x += before.x - after.x; g.cam.y += before.y - after.y; clampCam();
  };

  // ---------- input ----------
  g.onInput = (type, e) => {
    if (type === 'command' && e.name === 'cancel' && g.blocked && !g.dialogueOpen) { ui.dismiss(); return; }
    if (!g.rt || g.blocked || g.dialogueOpen) return;
    if (type === 'pan') { g.cam.x -= e.dx / g.cam.zoom; g.cam.y -= e.dy / g.cam.zoom; g.cam.follow = false; clampCam(); }
    else if (type === 'zoom') g.zoomBy(e.factor, e.x, e.y);
    else if (type === 'tap') onTap(e);
    else if (type === 'inspect') { const w = g.screenToWorld(e.x, e.y); const p = pick(g.rt, g.state, w.x, w.y, 30); const x = !p && g.life.at(w.x, w.y); if (x) g.life.poke(x); else ui.inspect(p, w); }   // a long press on a passer-by gets a word out of them
    else if (type === 'command') g.command(e.name);
  };
  g.command = name => {
    const m = /^select(\d)$/.exec(name), ab = /^ability(\d)$/.exec(name);
    if (name === 'pause' || name === 'confirm') g.togglePause();
    else if (m) g.select(g.state.party[+m[1] - 1]);
    else if (name === 'selectAll') g.selectAll();
    else if (name === 'selectNext' || name === 'selectPrev') { const p = g.state.party, i = p.indexOf(g.sel[0]); g.select(p[(i + (name === 'selectNext' ? 1 : p.length - 1)) % p.length]); }
    else if (name === 'highlight') { g.highlight = !g.highlight; ui.hudDirty(); }
    else if (ab) { const f = focus(); if (f) { const id = f.abilities[+ab[1] - 1]; if (id) g.useAbility(f.id, id); } }
    else if (name === 'speed') g.cycleSpeed();
    else if (name === 'centre') g.centerOn(focus() || W().byId.hero);
    else if (name === 'cancel') { if (g.targeting) { g.targeting = null; ui.hudDirty(); } else ui.openPanel('system'); }
    else if (name === 'zoomIn' || name === 'zoomOut') { const { W: sw, H: sh } = ui.viewSize(); g.zoomBy(name === 'zoomIn' ? 1.15 : 1 / 1.15, sw / 2, sh / 2); }
    else if (['journal', 'inventory', 'character', 'map'].includes(name)) ui.openPanel(name);
    else if (name === 'quicksave') { g.saveTo('slot1'); g.toast('Saved to Slot 1'); }
  };
  g.togglePause = (v) => {
    const to = v === undefined ? !g.paused : v;
    if (!to && g.paused && g.turn) turnPass();   // resuming without an order is choosing to wait
    g.paused = to; ui.hudDirty();
  };
  // ---------- turn-based fights (Menu > System). The rules do not change: everyone still gets one action a round. What
  // changes is who decides and when: the clock stops each time one of the party is ready, that one is selected, and it
  // runs again when they have an order (or are told to wait, or to choose for themselves). Enemies act in between.
  const turnActor = () => (g.turn && g.rt ? W().byId[g.turn] : null);
  function turnPass() { const a = turnActor(); g.turn = null; if (a && !a.intent && !a.cast) a.readyAt = W().tick + ROUND_TICKS; }
  g.turnWait = () => { if (g.turn) g.togglePause(false); };
  g.turnAuto = () => { const a = turnActor(); if (!a) return; const w = W(); w.turnMode = false; try { think(w, a); } finally { w.turnMode = true; } if (!a.intent && !a.cast) g.toast(`${a.name.split(' ')[0]} sees nothing to do.`); };
  function turnStep() {
    const w = W(); w.turnMode = !!g.state.settings.turnBased;
    if (!w.turnMode || !w.inCombat) { g.turn = null; g.turnSeen = null; return; }
    const seen = g.turnSeen || (g.turnSeen = {}), spent = g.turnSpent || (g.turnSpent = {});
    for (const a of partyActors()) {
      if (seen[a.id] != null && a.readyAt > seen[a.id]) spent[a.id] = true;            // they have acted: that order is used up
      seen[a.id] = a.readyAt;
      if (spent[a.id] && !a.cast) { spent[a.id] = false; if (a.intent && a.intent.type !== 'move') { a.intent = null; a.manual = false; a.path = null; } }
    }
    const up = partyActors().find(a => a.alive && !a.downed && !a.cast && !a.intent && w.tick >= a.readyAt && !hasFlag(a, 'noAct'));
    if (!up) return;
    g.turn = up.id; g.sel = [up.id]; g.targeting = null; g.paused = true;
    const s = g.worldToScreen(up.x, up.y), v = ui.viewSize(); if (s.x < 90 || s.y < 70 || s.x > v.W - 170 || s.y > v.H - 90) { g.cam.x = up.x; g.cam.y = up.y; clampCam(); }
    ui.hudDirty();
  }
  g.cycleSpeed = () => { const o = [1, 2, 0.5]; g.speedMul = o[(o.indexOf(g.speedMul) + 1) % o.length]; g.state.settings.speed = g.speedMul; ui.hudDirty(); };
  g.select = id => { if (!id || !W().byId[id]) return; if (g.targeting && tryTarget(W().byId[id])) return; if (g.sel.length === 1 && g.sel[0] === id) g.centerOn(W().byId[id]); g.sel = [id]; ui.hudDirty(); };
  g.selectAll = () => { g.sel = g.state.party.slice(); ui.hudDirty(); };

  function tryTarget(t) {
    const tg = g.targeting; if (!tg) return false;
    const ab = ABILITIES[tg.ability], src = W().byId[tg.actor];
    const ok = ab.target === 'enemy' ? t.team === 'enemy' && t.alive : ab.target === 'ally' ? t.team === 'party' && !t.downed : ab.target === 'downed' ? t.team === 'party' && t.downed : false;
    if (!ok) { g.toast(ab.target === 'enemy' ? 'Choose an enemy.' : ab.target === 'downed' ? 'Choose a fallen ally.' : 'Choose an ally.'); return true; }
    orderAbility(W(), src, ab.id, t.id); g.targeting = null; ui.hudDirty(); return true;
  }
  g.useAbility = (actorId, abilityId) => {
    const a = W().byId[actorId], ab = ABILITIES[abilityId];
    if (!a || a.downed) return;
    if ((a.cds[abilityId] || 0) > 0) return g.toast(`${ab.name} is recovering (${Math.ceil(a.cds[abilityId] / ROUND_TICKS)} rounds).`);
    if (hasFlag(a, 'noAbility')) return g.toast(`${a.name} is Unvoiced.`);
    if (ab.target === 'self') { orderAbility(W(), a, abilityId, a.id); ui.hudDirty(); return; }
    if (ab.target === 'enemy') {
      const cur = W().byId[a.targetId];
      if (cur && cur.alive && cur.team === 'enemy' && cur.active) { orderAbility(W(), a, abilityId, cur.id); ui.hudDirty(); return; }
    }
    if (ab.target === 'downed') { const d = partyActors().filter(o => o.downed); if (d.length === 1) { orderAbility(W(), a, abilityId, d[0].id); return; } if (!d.length) return g.toast('Nobody is down.'); }
    g.targeting = { actor: actorId, ability: abilityId }; ui.hudDirty();
  };
  /** The smallest tonic that would top this actor up, or the biggest one in the pack. */
  g.pickTonic = a => {
    const have = Object.values(ITEMS).filter(it => it.type === 'consumable' && countItem(g.state, it.id)).sort((x, y) => avgDice(x.heal) - avgDice(y.heal));
    if (!have.length) return null;
    const missing = a ? a.maxHp - a.hp : 0;
    return (have.find(it => avgDice(it.heal) >= missing) || have[have.length - 1]).id;
  };
  g.tonicCount = () => Object.values(ITEMS).reduce((n, it) => n + (it.type === 'consumable' ? countItem(g.state, it.id) : 0), 0);
  g.useItem = (itemId, charId) => {
    const it = ITEMS[itemId], a = W().byId[charId];
    if (!it || it.type !== 'consumable' || !countItem(g.state, itemId) || !a) return false;
    if (a.downed) { g.toast('Tonics cannot rouse the fallen.'); return false; }
    if (a.hp >= a.maxHp) { g.toast(`${a.name} is not hurt.`); return false; }
    removeItem(g.state, itemId);
    if (g.anims[a.id]) g.anims[a.id].drinkT = now();
    const n = healActor(W(), a, a, rollDice(W().rng, it.heal));
    g.addLog(`${a.name} drinks ${it.name}: +${n} health.`, 'good');
    if (W().inCombat) a.readyAt = Math.max(a.readyAt, W().tick + Math.round(ROUND_TICKS * 0.6));
    ui.hudDirty(); return true;
  };

  function selectedActors() { return g.sel.map(id => W().byId[id]).filter(a => a && !a.downed); }
  function onTap(e) {
    const w = g.screenToWorld(e.x, e.y), aim = g.targeting && ABILITIES[g.targeting.ability];
    const p = pick(g.rt, g.state, w.x, w.y, aim ? 34 : 26, aim ? (aim.target === 'enemy' ? 'enemy' : 'party') : null);
    ui.inspect(null);
    if (g.targeting) { if (p && p.kind === 'actor') tryTarget(p.ref); else { g.targeting = null; ui.hudDirty(); } return; }
    const sel = selectedActors(); if (!sel.length) return;
    g.pending = null;
    if (p && p.kind === 'actor') {
      const t = p.ref;
      if (t.team === 'party') { g.select(t.id); return; }
      if (t.talk && !t.active) { approach(sel, t, { kind: 'talk', dialogue: t.talk }); return; }
      for (const a of sel) orderAttack(W(), a, t.id);
      g.rings.push({ x: t.x, y: t.y, r: 30, color: '#ffd24a', t: now(), life: 400 });
      return;
    }
    if (p && (p.kind === 'npc' || p.kind === 'interactable' || p.kind === 'container')) { if (W().inCombat) return g.toast('Not during a fight.'); approach(sel, p.ref, { kind: p.kind, ref: p.ref }); return; }
    // ground: move
    let tx = w.x, ty = w.y;
    if (!walkablePx(g.rt.grid, tx, ty)) { const c = nearestWalkable(g.rt.grid, cellOf(tx), cellOf(ty), 4); if (!c) return; tx = c[0] * CELL + 16; ty = c[1] * CELL + 16; }
    const lead = sel[0], spots = formation(g.rt, sel.length, lead.x, lead.y, tx, ty);
    sel.forEach((a, i) => orderMove(W(), a, spots[i].x, spots[i].y));
    g.moveMark = { x: tx, y: ty, t: now() };
    if (!W().inCombat) g.cam.follow = true;
  }
  /** Where to stand to use a thing: just below it if that is open ground, else the open cell beside it nearest the walker. */
  function standBy(lead, target) {
    const grid = g.rt.grid, below = { x: target.x, y: target.y + 20 };
    if (walkablePx(grid, target.x, target.y)) return below;                       // flat things and people: step up to them as before
    const cx = cellOf(target.x), cy = cellOf(target.y); let best = null, bd = 1e9;
    for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const x = (cx + dx) * CELL + CELL / 2, y = (cy + dy) * CELL + CELL / 2;
      if (!walkablePx(grid, x, y)) continue;
      const d = Math.hypot(lead.x - x, lead.y - y) + (dy === 1 && dx === 0 ? -24 : 0);   // in front of it for preference
      if (d < bd) { bd = d; best = { x: x - dx * 6, y: y - dy * 6 }; }
    }
    return best || below;
  }
  function approach(sel, target, action) {
    const lead = sel[0];
    const d = Math.hypot(lead.x - target.x, lead.y - target.y);
    if (d > 62) { const spots = formation(g.rt, sel.length, lead.x, lead.y, target.x, target.y + 24); const near = standBy(lead, target); sel.forEach((a, i) => orderMove(W(), a, i === 0 ? near.x : spots[i].x, i === 0 ? near.y : spots[i].y)); }
    g.pending = { ...action, target, lead: lead.id, t: W().tick };
    g.cam.follow = true;
  }
  function checkPending() {
    const p = g.pending; if (!p) return;
    const lead = W().byId[p.lead]; if (!lead || lead.downed) { g.pending = null; return; }
    const d = Math.hypot(lead.x - p.target.x, lead.y - p.target.y);
    if (d > 70 && lead.intent && W().tick - p.t < 600) return;
    g.pending = null;
    if (d > 110) return;
    for (const a of partyActors()) if (a.intent && a.intent.type === 'move') { a.intent = null; a.path = null; a.manual = false; }
    if (p.kind === 'container' && g.anims[lead.id]) { g.anims[lead.id].kneelT = now(); lead.facing = p.target.x >= lead.x ? 1 : -1; }   // down on one knee to it
    if (p.kind === 'talk' || p.kind === 'npc' || p.kind === 'interactable') { g.talkRef = p.target; if (p.kind === 'interactable') p.target.shakeT = now(); g.talk(p.dialogue || p.ref.dialogue); }
    else if (p.kind === 'container') g.openContainer(p.ref);
  }
  g.openContainer = c => {
    const s = g.state;
    if (s.opened[c.id]) return g.toast('Empty.');
    if (c.lockedIf && test(s, c.lockedIf)) return g.toast(c.lockedMsg || 'You cannot open this yet.');
    if (c.lock) {
      const b = bestSkill(partyChars(s), 'tinker');
      if (b.value < c.lock.tinker) return g.toast(`Locked. Needs Tinker ${c.lock.tinker} (your best is ${b.char.name.split(' ')[0]} with ${b.value}).`);
      g.addLog(`${b.char.name} opens the lock (Tinker ${b.value} vs ${c.lock.tinker}).`, 'good');
    }
    c.shakeT = now();
    ui.openLoot(c, () => {
      s.opened[c.id] = true;
      if (c.gold) s.gold += c.gold;
      for (const id of c.loot || []) addItem(s, id);
      g.addLog(`Looted ${c.name}: ${[c.gold ? c.gold + ' marks' : null, ...(c.loot || []).map(id => ITEMS[id].name)].filter(Boolean).join(', ')}.`, 'loot');
      if (c.onOpen) g.runFx(c.onOpen);
      ui.hudDirty();
    });
  };

  // ---------- banter ----------
  g.banter = id => {
    const b = BANTER[id]; if (!b || g.state.banterSeen[id]) return;
    g.state.banterSeen[id] = 1;
    for (const [who, text] of b.lines) if (g.state.party.includes(who)) g.bubbleQ.push({ who, text });
  };
  function stepBanter() {
    if (g.bubble && W().tick >= g.bubble.until) g.bubble = null;
    if (!g.bubble && g.bubbleQ.length && !W().inCombat) {
      const b = g.bubbleQ.shift(); g.bubble = { ...b, until: W().tick + 26 + Math.round(b.text.length * 0.55) };
      g.addLog(`${g.state.chars[b.who].name.split(' ')[0]}: "${b.text}"`, 'talk');
    }
    if (W().tick >= g.banterAt && !W().inCombat && !g.bubble && !g.bubbleQ.length) {
      g.banterAt = W().tick + 700 + Math.floor(Math.random() * 400);
      const pool = Object.values(BANTER).filter(b => b.auto && !g.state.banterSeen[b.id] && test(g.state, b.when) && g.rt.def.kind !== 'town' && g.rt.def.kind !== 'interior');
      if (pool.length) g.banter(pool[Math.floor(Math.random() * pool.length)].id);
    }
  }

  // ---------- triggers and exits ----------
  function checkTriggers() {
    const s = g.state, rt = g.rt;
    if (W().inCombat) return;
    for (const a of partyActors()) {
      if (a.downed) continue;
      const cx = cellOf(a.x), cy = cellOf(a.y);
      for (const t of rt.def.triggers) {
        if (s.fired[t.id] || cx < t.x || cy < t.y || cx >= t.x + t.w || cy >= t.y + t.h) continue;
        if (t.when && !test(s, t.when)) continue;
        if (t.once) s.fired[t.id] = 1;
        if (t.trap) springTrap(t);
        if (t.fx) g.runFx(t.fx);
        return;
      }
    }
    if (g.exitCooldown > 0) { g.exitCooldown--; return; }
    // an exit is taken by walking onto it: someone already standing there (set down on arrival, or left behind) does not count
    let hit = null, fresh = false; const inside = new Set();
    for (const a of partyActors()) {
      if (a.downed) continue;
      const cx = cellOf(a.x), cy = cellOf(a.y);
      for (const ex of rt.def.exits) if (cx >= ex.x && cy >= ex.y && cx < ex.x + ex.w && cy < ex.y + ex.h) {
        inside.add(a.id);
        if (g.sel.includes(a.id)) { hit = ex; if (!g.inExit || !g.inExit.has(a.id)) fresh = true; }
      }
    }
    const was = g.inExit; g.inExit = inside;
    if (hit && fresh && was) {
      for (const p of partyActors()) { p.intent = null; p.path = null; p.manual = false; }
      if (hit.to === 'none') g.toast(hit.msg);
      else if (AREAS[hit.to]) { if (hit.fx) g.runFx(hit.fx); if (g.audio) g.audio.play('gate'); g.enterArea(hit.to, hit.entry || 'start'); g.autosave(); }   // a door: straight through, no map
      else { if (hit.fx) g.runFx(hit.fx); ui.openWorldMap(); }
    }
    g.wasInExit = !!hit;
  }
  function springTrap(t) {
    const b = bestSkill(partyChars(g.state), 'tinker');
    if (b.value >= t.trap.tinker) { g.toast(`${b.char.name.split(' ')[0]} spots a ${t.trap.name} and disarms it.`, 'good'); g.addLog(`${b.char.name} disarms a ${t.trap.name} (Tinker ${b.value} vs ${t.trap.tinker}).`, 'good'); g.runFx('xp:20'); return; }
    g.toast(`A ${t.trap.name}! (Tinker ${t.trap.tinker} would have caught it.)`, 'bad');
    for (const a of partyActors()) { const d = Math.min(a.hp - 1, rollDice(W().rng, t.trap.dice)); if (d > 0) { a.hp -= d; float(a, '-' + d, '#ff7a5c'); g.anims[a.id] && (g.anims[a.id].flash = now()); } }
    g.addLog(`A ${t.trap.name} goes off: the party is hurt.`, 'bad');
  }

  // ---------- sim events -> feedback ----------
  function nameOf(id) { const a = W().byId[id]; return a ? a.name : '?'; }
  function processEvents() {
    const w = W(), ap = g.state.settings.autopause;
    const events = w.events.splice(0); // taken out first: if one event throws it is reported once, not replayed every frame
    for (const e of events) {
      for (const [name, who, o] of soundsFor(e, w)) g.sfx(name, who != null ? w.byId[who] : null, o);
      const a = w.byId[e.id], src = w.byId[e.src];
      switch (e.type) {
        case 'combat_start': g.audio && g.audio.setCombat(true); g.autosave(true); g.addLog('Combat begins.', 'head'); g.targeting = null; g.pending = null; if (ap.combat) g.togglePause(true); g.sel = ['hero']; ui.hudDirty(); g.toast('Combat!', 'bad'); g.cam.follow = false; if (ui.teach && ui.teach('combat')) g.togglePause(true); break;
        case 'cast': { const ab = abilityOf(e.ability); if (a.team === 'enemy' && ab.telegraph) { g.addLog(`${a.name} begins ${ab.name}!`, 'warn'); if (ap.telegraph && ab.telegraph === 'area') { g.togglePause(true); g.toast(`${a.name}: ${ab.name}. Move out of the ring!`, 'bad'); } } break; }
        case 'attack': {
          const ab = abilityOf(e.ability); const an = g.anims[e.src], blow = isBlow(e.ability);
          if (an && src && a) {
            const d = Math.hypot(a.x - src.x, a.y - src.y) || 1, far = d > 80;
            if (blow) { an.strikeT = now(); if (!far) { an.lungeT = now(); an.lx = (a.x - src.x) / d; an.ly = (a.y - src.y) / d; } } else an.skillT = now();
            if (!e.out && isVisible(g.rt, src.x, src.y)) { if (far) shoot(src, a, blow ? 'arrow' : 'bolt', blow ? null : FLIGHT[abilitySound(e.ability)] || FLIGHT.hush); else if (e.hit !== false) slash(a, src.team === 'party' ? '#fff6d8' : '#ffb0a0'); }
          }
          if (e.out) { g.addLog(`${src.name}'s ${ab.name} cannot reach ${a.name}.`, 'dim'); break; }
          g.addLog(`${src.name} · ${ab.name} → ${a.name}: d20 ${e.roll} + ${e.acc} = ${e.total} vs ${VS[e.vs]} ${e.def} — ${e.crit ? 'CRITICAL' : e.hit ? 'hit' : 'miss'}`, e.hit ? (src.team === 'party' ? 'hit' : 'bad') : 'dim');
          if (!e.hit) float(a, 'miss', '#cfd4dc', 12);
          break;
        }
        case 'damage': { const an = g.anims[e.id]; if (an) an.flash = now(); if (!g.life.calm && (e.crit || (a.team === 'party' && e.amount >= a.maxHp * 0.3))) g.shake = { t: now(), amp: e.crit ? 5 : 3.5 }; float(a, (e.crit ? '✦' : '') + e.amount, a.team === 'party' ? '#ff7a5c' : '#fff', e.crit ? 20 : 15); if (e.absorbed) float(a, `(${e.absorbed} warded)`, '#9fd8ff', 11); burst(a.x, a.y, a.team === 'party' ? '#c33' : '#eee', e.crit ? 10 : 4);
          g.addLog(`  ${a.name} takes ${e.amount}${e.dot ? ' from ' + STATUSES[e.dot].name : ''}${e.absorbed ? ` (${e.absorbed} warded)` : ''}. [${Math.max(0, a.hp)}/${a.maxHp}]`, a.team === 'party' ? 'bad' : '');
          if (ap.low && a.isHero && a.hp > 0 && a.hp / a.maxHp < 0.3 && !a._lowWarned) { a._lowWarned = true; g.togglePause(true); g.toast('You are badly hurt.', 'bad'); }
          break; }
        case 'heal': if (e.amount > 0) { float(a, '+' + e.amount, '#7dff8a'); burst(a.x, a.y, '#7dff8a', 5); g.addLog(`${src.name} heals ${a.name} for ${e.amount}.`, 'good'); } break;
        case 'status': g.addLog(`  ${a.name} is ${STATUSES[e.status].name}.`, STATUSES[e.status].bad === (a.team === 'party') ? 'bad' : 'good'); float(a, STATUSES[e.status].name, STATUSES[e.status].bad ? '#ffb38a' : '#a8e6ff', 11); break;
        case 'interrupt': g.addLog(`${a.name}'s ${abilityOf(e.ability).name} is broken!`, 'good'); float(a, 'Interrupted!', '#ffe14d', 14); break;
        case 'ability': { const an = g.anims[e.src]; if (an) an[isBlow(e.ability) ? 'strikeT' : 'skillT'] = now();
          if (src && isVisible(g.rt, src.x, src.y)) {                       // each kind of skill leaves its own mark where it was used
            const kind = abilitySound(e.ability), t0 = now();
            if (kind === 'bell') for (let i = 0; i < 2; i++) g.rings.push({ x: src.x, y: src.y - 34, r: 46 + i * 22, color: '#ffd98a', t: t0 + i * 130, life: 520 });
            else if (kind === 'light' || kind === 'heal') for (let i = 0; i < 9; i++) g.particles.push({ x: src.x + (Math.random() - 0.5) * 26, y: src.y + 14, vx: (Math.random() - 0.5) * 10, vy: -50 - Math.random() * 40, r: 2 + Math.random() * 2, color: '#fff3c4', t: t0 + i * 25, life: 620 });
            else if (kind === 'heavy') g.life.puff(src.x, src.y + 4, '190,170,130', 7);
            else if (kind === 'hush') g.rings.push({ x: src.x, y: src.y - 30, r: 54, color: '#b09cff', t: t0, life: 480 });
          } g.addLog(`${src.name} uses ${abilityOf(e.ability).name}.`, src.team === 'party' ? 'hit' : 'warn'); break; }
        case 'area': g.rings.push({ x: e.x, y: e.y, r: e.r, color: e.side === 'allies' ? '#7dff8a' : src.team === 'enemy' ? '#ff5a3c' : '#9fd0ff', t: now(), life: 450 }); break;
        case 'death': g.addLog(`${a.name} is destroyed.`, 'good'); burst(a.x, a.y, '#888', 12); break;
        case 'down': g.addLog(`${a.name} is down!`, 'bad'); g.toast(`${a.name} is down!`, 'bad'); if (ap.down) g.togglePause(true); if (g.sel.includes(a.id)) { g.sel = g.sel.filter(id => id !== a.id); if (!g.sel.length) g.sel = g.state.party.filter(id => !w.byId[id].downed).slice(0, 1); } ui.hudDirty(); break;
        case 'revive': g.addLog(`${a.name} is back up.`, 'good'); float(a, 'Up!', '#7dff8a'); break;
        case 'summon': { a.sprite = a.sprite || (a.defId && `en.${a.defId}`); g.rings.push({ x: a.x, y: a.y, r: 40, color: '#bfe9f5', t: now(), life: 500 }); g.addLog(`${a.name} rises.`, 'warn'); break; }
        case 'log': g.addLog(e.text, 'good'); break;
        case 'combat_end': onCombatEnd(e); break;
        case 'combat_lapse': g.audio && g.audio.setCombat(false); g.addLog('The fight breaks off. The enemy pulls back and recovers.', 'head'); g.toast('The fight breaks off.'); g.paused = false; g.targeting = null; g.sel = g.state.party.slice(); for (const p of partyActors()) p._lowWarned = false; g.autosave(); ui.hudDirty(); break;
        case 'wipe': g.audio && g.audio.setCombat(false); g.addLog('The party has fallen.', 'bad'); ui.showDefeat(); break;
      }
    }
  }
  function onCombatEnd(e) {
    g.audio && g.audio.setCombat(false);
    const w = W(), s = g.state;
    let xp = 0, gold = 0;
    const won = [];                                    // a fight can sweep up an encounter already won: its ending must not play twice
    for (const id of e.encIds) {
      if (s.dead[id]) continue;
      s.dead[id] = 1; won.push(id);
      for (const a of w.actors) if (a.encId === id && a.team === 'enemy' && !a.summoned) { xp += a.xp || 0; gold += Math.round((a.xp || 0) / 4); }
    }
    for (const a of partyActors()) { a._lowWarned = false; if (!a.downed && g.anims[a.id]) g.anims[a.id].skillT = now() + 150 + Math.random() * 350; }   // an arm goes up, each in their own moment
    g.addLog(`Victory in ${Math.ceil(e.ticks / ROUND_TICKS)} rounds.`, 'head');
    g.paused = false; g.targeting = null; g.sel = s.party.slice();
    if (gold) { s.gold += gold; g.addLog(`Found ${gold} marks.`, 'loot'); }
    if (xp) g.runFx('xp:' + xp);
    for (const id of won) { const enc = g.rt.def.encounters.find(x => x.id === id); if (enc && enc.onWin) g.runFx(enc.onWin); }
    g.sync(); g.autosave(); ui.hudDirty();
  }

  // ---------- inspect data for the UI ----------
  g.describeActor = t => {
    const f = focus(), lines = [];
    const st = t.st;
    lines.push(`Health ${Math.max(0, Math.ceil(t.hp))} / ${t.maxHp}`);
    lines.push(`Guard ${eff(t, 'guard')} · Body ${eff(t, 'body')} · Will ${eff(t, 'will')}`);
    lines.push(`Attack +${eff(t, 'acc')} · ${st.dice}${st.dmg ? '+' + st.dmg : ''}${st.dmgMult && st.dmgMult !== 1 ? ' ×' + st.dmgMult.toFixed(2) : ''} damage`);
    if (t.statuses.length) lines.push(t.statuses.map(s => `${STATUSES[s.id].name} (${Math.ceil(s.ticks / ROUND_TICKS)}r)`).join(', '));
    if (t.team === 'enemy' && f && !f.downed) {
      const acc = attackBonus(f, t), def = eff(t, 'guard');
      lines.push(`${f.name}'s chance to hit: ${Math.round(hitChance(acc, def) * 100)}%  (d20 + ${acc} vs Guard ${def}; needs ${Math.max(2, def - acc)}+)`);
      const back = hitChance(eff(t, 'acc'), eff(f, 'guard'));
      lines.push(`Its chance to hit ${f.name}: ${Math.round(back * 100)}%`);
    }
    return lines;
  };

  // ---------- main step ----------
  g.tick = () => {
    const w = W();
    tickWorld(w); g.state.ticks++;
    processEvents();
    if (w.over) return;
    turnStep();
    checkPending(); checkTriggers(); stepBanter(); g.life.tick();
    if (w.tick % 3 === 0) updateFog(g.rt);
    if (!w.inCombat && g.state.ticks - g.lastSave > 600 && !g.dialogueOpen) g.autosave();
  };
  g.frame = dt => {
    if (!g.rt) return 0;
    const running = !g.paused && !g.blocked && !g.dialogueOpen && !W().over;
    if (running) {
      g.acc += Math.min(250, dt) * g.speedMul;
      let n = 0;
      while (g.acc >= TICK_MS && n++ < 8) { g.acc -= TICK_MS; g.tick(); if (g.paused || g.dialogueOpen || g.blocked) { g.acc = 0; break; } }
    }
    if (g.cam.follow && !W().inCombat) { const f = focus() || W().byId.hero; if (f) { g.cam.x += (f.x - g.cam.x) * 0.08; g.cam.y += (f.y - g.cam.y) * 0.08; clampCam(); } }
    if (g.turn && g.paused && !g.blocked && !g.dialogueOpen) { const a = turnActor(); if (!a || a.downed || !W().inCombat) { g.turn = null; } else if (a.intent || a.cast) { g.turn = null; g.paused = false; ui.hudDirty(); } }   // an order was given: the clock runs again
    const t = now();
    if (running) footsteps(t);
    if (g.dialogueOpen && g.talkRef) g.life.talk(t);
    if (g.shots.length > 40) g.shots = g.shots.filter(f => t - f.t < f.life);
    if (g.slashes.length > 40) g.slashes = g.slashes.filter(f => t - f.t < f.life);
    if (g.floats.length > 60) g.floats = g.floats.filter(f => t - f.t < f.life);
    if (g.particles.length > 200) g.particles = g.particles.filter(f => t - f.t < f.life);
    if (g.rings.length > 30) g.rings = g.rings.filter(f => t - f.t < f.life);
    return running ? g.acc / TICK_MS : 1;
  };
  return g;
}
