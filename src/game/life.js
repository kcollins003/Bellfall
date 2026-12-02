// Ambient life: everything in a place that moves with no rules behind it. Named people pace and turn to face you,
// extras walk their rounds and remark on the day, a dog comes over, hens scatter, birds lift when the party walks up,
// frogs plop into the water, rats bolt for the wall; water glints, mist and motes drift, feet leave rings in the shallows.
// It reads the sim and never writes to it, is rebuilt on entering an area and never saved, so it cannot break a quest,
// a fight or a save. What lives where is data: src/data/life.js.
import { CELL } from '../rules/consts.js';
import { findPath, walkable } from '../rules/path.js';
import { makeRng, hashSeed } from '../engine/rng.js';
import { TERRAIN, TERRAIN_IDS } from './areabuild.js';
import { AIR, PLACES, BARKS } from '../data/life.js';
import { POSE, AMBLE, PATTER, poseKind, talkPose } from '../data/poses.js';
import { entityVisible, isVisible } from './area.js';

const TAU = Math.PI * 2;
const mod = (a, n) => ((a % n) + n) % n;
const hash = i => { let x = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
const px = c => c * CELL + CELL / 2;
const BIRD = { town: ['#e9e8e2', '#8d9299'], shore: ['#d9dbe0', '#7d828c'], fen: ['#4a3f33', '#2a241c'], stilts: ['#4a3f33', '#2a241c'], orchard: ['#1c1c22', '#0e0e12'] };
const MOTE = { dust: '255,246,216', firefly: '216,255,138', ember: '255,150,60', petal: '250,222,226', ash: '170,172,180', spark: '150,180,255' };

/** Pure set-up of who and what lives in an area. Exported for the tests: no canvas, no clock. */
export function buildScene(rt) {
  const def = rt.def, place = PLACES[def.id] || {}, air = AIR[def.sound] || {}, rng = makeRng(hashSeed('life:' + def.id));
  const ter = rt.built.terrain, gw = rt.grid.w, gh = rt.grid.h, T = i => TERRAIN[TERRAIN_IDS[ter[i]]] || {}, name = i => TERRAIN_IDS[ter[i]];
  const wet = (x, y) => x >= 0 && y >= 0 && x < gw && y < gh && (name(y * gw + x) === 'water' || name(y * gw + x) === 'shallows');
  const taken = [...def.npcs, ...def.interactables, ...def.containers, ...Object.values(def.entries).map(e => ({ x: e[0], y: e[1] })), ...def.exits.map(e => ({ x: e.x + e.w / 2, y: e.y + e.h / 2 })),
    ...def.encounters.flatMap(e => e.enemies)];
  const clear = (x, y, r) => taken.every(o => Math.hypot(o.x - x, o.y - y) >= r);
  const water = new Uint8Array(gw * gh), open = [], bank = [], skirt = [];
  for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
    const i = y * gw + x;
    if (wet(x, y)) { if (wet(x - 1, y) && wet(x + 1, y) && wet(x, y - 1) && wet(x, y + 1)) water[i] = name(i) === 'water' ? 2 : 1; continue; }
    if (!walkable(rt.grid, x, y)) continue;
    const n4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const w = n4.find(([dx, dy]) => name((y + dy) * gw + x + dx) === 'water');
    const wall = n4.find(([dx, dy]) => !walkable(rt.grid, x + dx, y + dy) && !wet(x + dx, y + dy));
    if (w && clear(x, y, 2)) bank.push([x, y, w[0], w[1]]);
    else if (wall && clear(x, y, 2)) skirt.push([x, y, wall[0], wall[1]]);
    else if (!wall && !w && clear(x, y, 4) && n4.every(([dx, dy]) => walkable(rt.grid, x + dx * 2, y + dy * 2))) open.push([x, y]);
  }
  const take = (list, n) => { const out = []; for (let k = 0; k < n && list.length; k++) out.push(list.splice(rng.int(0, list.length - 1), 1)[0]); return out; };
  const S = { air, rng, water, open, bank, skirt, rings: [], puffs: [], t0: 0 };
  // people with names keep their post or pace near it
  for (const e of rt.npcs) Object.assign(e, { home: { x: e.x, y: e.y }, roam: (place.roam || {})[e.id] || 0, busy: (place.busy || []).includes(e.id), speed: 3.6, wait: 20 + rng.int(0, 90), face: 1, pose: 0, walk: 0, folk: poseKind(e.sprite) === 'folk', path: null, moving: false });
  rt.extras = (place.extras || []).map(x => {
    const at = x.at || x.route[0];
    return { kind: 'extra', ...x, x: px(at[0]), y: px(at[1]), home: { x: px(at[0]), y: px(at[1]) }, roam: x.roam || 0, speed: x.speed || (x.as ? 3.4 : 4.2), wait: rng.int(0, 70), face: rng.chance(0.5) ? 1 : -1, pose: 0, walk: 0, leg: 0, folk: !x.as, path: null, moving: false, mood: 0 };
  });
  S.smoke = (place.smoke || []).map(([x, y]) => ({ x, y, ph: rng.next() * 9 })); S.lamps = (place.lamps || []).map(([x, y, r]) => ({ x, y, r: r || 18, ph: rng.next() * 9 }));
  S.glows = rt.interactables.filter(e => place.glow && place.glow[e.id]).map(e => ({ e, rgb: place.glow[e.id], ph: rng.next() * 9 }));
  S.flocks = air.perch ? take(open, air.perch).map(c => ({ x: px(c[0]), y: px(c[1]), state: 'ground', t: 0, dx: 0, dy: 0, birds: Array.from({ length: 2 + rng.int(0, 2) }, () => ({ ox: (rng.next() - 0.5) * 34, oy: (rng.next() - 0.5) * 22, ph: rng.next() * 9 })) })) : [];
  S.frogs = air.frogs ? take(bank, air.frogs).map(c => ({ x: px(c[0]) + c[2] * 8, y: px(c[1]) + c[3] * 8, wx: px(c[0] + c[2]), wy: px(c[1] + c[3]), state: 'sit', t: 0, ph: rng.next() * 9 })) : [];
  S.rats = air.rats ? take(skirt, air.rats).map(c => ({ x: px(c[0]) + c[2] * 6, y: px(c[1]) + c[3] * 6, hx: px(c[0] + c[2]), hy: px(c[1] + c[3]), state: 'sit', t: 0, ph: rng.next() * 9 })) : [];
  S.drips = air.drips ? take(skirt.length > 12 ? skirt : open, air.drips).map(c => ({ x: px(c[0]), y: px(c[1]), every: 3.4 + rng.next() * 4, ph: rng.next() * 9 })) : [];
  S.mist = Array.from({ length: air.mist ? 7 : 0 }, () => ({ bx: rng.next(), by: rng.next(), r: 190 + rng.next() * 150, ph: rng.next() * 9, sp: 4 + rng.next() * 7 }));
  S.motes = Array.from({ length: air.motes ? 34 : 0 }, () => ({ bx: rng.next(), by: rng.next(), ph: rng.next() * TAU, sp: 0.6 + rng.next() * 0.8, r: 0.8 + rng.next() * 1.1 }));
  S.rain = Array.from({ length: air.drizzle ? 46 : 0 }, () => ({ bx: rng.next(), by: rng.next(), sp: 0.8 + rng.next() * 0.5 }));
  S.sky = { next: 6 + rng.next() * 14, t: 0, on: false };
  return S;
}

export function createLife(g) {
  let rt = null, S = null, air = {}, lastBark = -999, clock = 0, tex = {}, lite = false, ema = 0, slowFor = 0, mistCv = null;
  const L = { scene: () => S };
  const party = () => rt.world.actors.filter(a => a.team === 'party' && !a.downed);
  const nearest = (x, y) => { let best = null, bd = 1e9; for (const a of party()) { const d = Math.hypot(a.x - x, a.y - y); if (d < bd) { bd = d; best = a; } } return { a: best, d: bd }; };
  const danger = e => rt.world.inCombat && rt.world.actors.some(a => a.team === 'enemy' && a.alive && a.active && Math.hypot(a.x - e.x, a.y - e.y) < 340);
  const onScreen = (x, y, v, m = 40) => x > v.vx - m && x < v.vx + v.vw + m && y > v.vy - m && y < v.vy + v.vh + m;
  const sfx = (name, at, o) => g.sfx && g.sfx(name, at, o);

  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;   // the phone asks for less motion: keep people and water, drop drifting specks, rain and passing birds
  L.calm = calm;
  L.enter = () => { rt = g.rt; S = buildScene(rt); if (!(g.isPainted && g.isPainted(rt.def))) { S.smoke = []; S.lamps = []; }   // chimneys and windows exist only in the finished painting
    air = calm ? { ...S.air, motes: null, drizzle: 0, flocks: 0 } : lite ? { ...S.air, mist: 0, motes: null, drizzle: 0 } : S.air; clock = 0; lastBark = -999; };
  L.lite = () => lite;
  /** The extra under a point, if any, and what happens when the player presses on one. */
  L.at = (x, y) => (rt && rt.extras || []).find(e => entityVisible(g.state, e) && isVisible(rt, e.x, e.y) && Math.hypot(e.x - x, e.y - 26 - y) < 32) || null;
  L.poke = e => { const tick = rt.world.tick; if (e.as) { e.poked = tick; if (e.as !== 'heron') sfx('flutter', e, { vol: 0.3, pitch: e.as === 'hen' ? 1.3 : 0.9 }); else e.startAt = tick; } else { e.barkAt = -9999; lastBark = -999; bark(e, tick); } };

  // ---------- people and animals: stepped with the sim, so a paused game is a still world ----------
  function stop(e) { e.path = null; e.moving = false; }
  function goTo(e, x, y) { const p = findPath(rt.grid, e.x, e.y, x, y, 2500); e.path = p && p.length ? p : null; return !!e.path; }
  function walkAlong(e, speed = e.speed) {
    let budget = speed, moved = 0;
    while (budget > 0 && e.path && e.path.length) {
      const p = e.path[0], dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
      if (d <= budget) { e.x = p.x; e.y = p.y; e.path.shift(); budget -= d; moved += d; }
      else { e.x += dx / d * budget; e.y += dy / d * budget; moved += budget; if (Math.abs(dx) > 1.5) e.face = dx > 0 ? 1 : -1; budget = 0; }
    }
    if (e.path && !e.path.length) e.path = null;
    e.walk += moved / (e.as ? PATTER : AMBLE); e.moving = moved > 0.01;
    e.pose = e.moving ? POSE.walk + (Math.floor(e.walk) & 3) : POSE.idle;
  }
  function wanderSpot(e) {
    for (let k = 0; k < 8; k++) {
      const x = e.home.x + (S.rng.next() * 2 - 1) * e.roam * CELL, y = e.home.y + (S.rng.next() * 2 - 1) * e.roam * CELL;
      if (walkable(rt.grid, Math.floor(x / CELL), Math.floor(y / CELL)) && goTo(e, x, y) && e.path.length < 14) return true;
    }
    e.path = null; return false;
  }
  function bark(e, tick) {
    const lines = BARKS[e.bark]; if (!lines || g.dialogueOpen || rt.world.inCombat || g.bubble) return;
    if (tick - lastBark < 110 || tick - (e.barkAt ?? -9999) < 520) return;
    lastBark = tick; e.barkAt = tick; e.barkN = ((e.barkN ?? -1) + 1) % lines.length;
    e.say = { text: lines[e.barkN], until: performance.now() + 2600 + lines[e.barkN].length * 30 };
    sfx('voice', e, { pitch: 0.8 + hash(hashSeed(e.id)) * 0.7, vol: 0.7 });
  }
  function nextErrand(e, tick) {
    if (e.route) { e.leg = (e.leg + 1) % e.route.length; const c = e.route[e.leg]; goTo(e, px(c[0]), px(c[1])); e.wait = (e.pause || 50) + S.rng.int(0, 30); e.busyUntil = S.rng.chance(0.6) ? -1 : 0; }
    else if (e.roam > 0 && wanderSpot(e)) { e.wait = 40 + S.rng.int(0, 130); e.busyUntil = S.rng.chance(0.35) ? -1 : 0; }
    else { e.wait = 50 + S.rng.int(0, 110); e.busyUntil = e.busy || S.rng.chance(0.3) ? tick + 30 + S.rng.int(0, 60) : 0; }
  }
  function tickPerson(e, tick) {
    const np = nearest(e.x, e.y);
    if (danger(e)) { stop(e); e.pose = e.folk ? POSE.startled : POSE.idle; return; }
    if ((g.pending && g.pending.target === e) || np.d < 88) {              // someone is coming over, or standing close: stop and attend
      stop(e); if (np.a && Math.abs(np.a.x - e.x) > 6) e.face = np.a.x >= e.x ? 1 : -1;
      if (e.folk && np.d < 88 && tick - (e.greetAt ?? -9999) > 900) { e.greetAt = tick; e.bowUntil = tick + 13; }
      e.pose = e.folk && tick < (e.bowUntil || 0) ? POSE.bow : POSE.idle;
      if (np.d < 88) bark(e, tick);
      return;
    }
    if (e.path) { walkAlong(e); if (!e.path && e.busyUntil === -1) e.busyUntil = tick + Math.min(e.wait, 26 + S.rng.int(0, 30)); return; }
    e.moving = false;
    if (e.wait > 0) { e.wait--; e.pose = e.folk && tick < (e.busyUntil || 0) ? POSE.busy : POSE.idle; return; }
    nextErrand(e, tick);
  }
  function tickAnimal(e, tick) {
    const np = nearest(e.x, e.y), away = (d, sp) => { if (!np.a) return; const k = Math.hypot(e.x - np.a.x, e.y - np.a.y) || 1; for (const turn of [0, 0.9, -0.9]) { const c = Math.cos(turn), s = Math.sin(turn), ux = (e.x - np.a.x) / k, uy = (e.y - np.a.y) / k; if (goTo(e, e.x + (ux * c - uy * s) * d, e.y + (ux * s + uy * c) * d)) break; } e.fast = sp; };
    const scared = danger(e);
    if (e.as === 'heron') {                                                // stands in the water; ruffles when crowded
      if (np.d < 120 && tick - (e.startAt ?? -999) > 220) { e.startAt = tick; sfx('flutter', e, { vol: 0.5, pitch: 0.7 }); }
      e.pose = tick - (e.startAt ?? -999) < 12 ? POSE.jump : np.d < 220 ? POSE.idle : (Math.floor(tick / 90 + e.x) % 4 === 0 ? POSE.eat : POSE.idle);
      if (np.a && np.d < 220) e.face = np.a.x >= e.x ? -1 : 1;             // keeps one eye on you, turned away
      return;
    }
    if (e.path) { walkAlong(e, e.fast || e.speed); if (!e.path) { e.fast = 0; e.wait = 20 + S.rng.int(0, 60); } return; }
    e.moving = false;
    const poked = tick - (e.poked ?? -999) < 3;
    if (e.as === 'hen') {
      if (scared || poked || np.d < 54) { e.pose = POSE.jump; away(90 + S.rng.int(0, 50), 6.5); if (tick - (e.cluck ?? -99) > 40) { e.cluck = tick; sfx('flutter', e, { vol: 0.35, pitch: 1.3 }); } return; }
      if (e.wait-- > 0) { e.pose = Math.floor(tick / 7 + e.x) % 5 < 2 ? POSE.eat : POSE.idle; return; }
      if (!wanderSpot(e)) e.wait = 40;
      return;
    }
    if (e.as === 'cat') {
      if (scared || poked || np.d < 40) { e.pose = POSE.jump; away(130, 7.5); e.mood = tick + 260; return; }
      if (np.d < 120 || tick < e.mood) { e.pose = POSE.sit; if (np.a) e.face = np.a.x >= e.x ? 1 : -1; return; }   // awake, watching
      if (Math.hypot(e.x - e.home.x, e.y - e.home.y) > 40) { goTo(e, e.home.x, e.home.y); return; }
      e.pose = POSE.sleep; return;
    }
    if (e.as === 'dog') {
      if (scared || tick - (e.poked ?? -999) < 9) { e.pose = POSE.jump; return; }
      const home = Math.hypot(e.x - e.home.x, e.y - e.home.y);
      if (np.a && np.d < 230 && home < 420) {                              // comes over, sits, looks up at you
        if (np.d > 62) { goTo(e, np.a.x + (e.x > np.a.x ? 40 : -40), np.a.y + 14); e.fast = np.d > 130 ? 5.6 : 3.4; return; }
        e.pose = POSE.sit; e.face = np.a.x >= e.x ? 1 : -1; return;
      }
      if (home > 300) { goTo(e, e.home.x, e.home.y); e.fast = 4; return; }
      if (e.wait-- > 0) { e.pose = e.wait % 160 > 110 ? POSE.sit : Math.floor(tick / 9) % 6 === 0 ? POSE.eat : POSE.idle; return; }
      if (!wanderSpot(e)) e.wait = 60;
    }
  }
  L.tick = () => {
    if (!S) return;
    const tick = rt.world.tick;
    for (const e of rt.npcs) { e.px = e.x; e.py = e.y; if (entityVisible(g.state, e)) tickPerson(e, tick); }
    for (const e of rt.extras) { e.px = e.x; e.py = e.y; if (entityVisible(g.state, e)) (e.as ? tickAnimal : tickPerson)(e, tick); }
    if (g.marker && g.marker.ref) { const e = rt.npcs.find(o => o.id === g.marker.ref); if (e) { g.marker.x = e.x; g.marker.y = e.y; } }
  };
  /** Whoever the player is talking to turns to them and talks with their hands. Runs on the frame clock: the sim stands still during dialogue. */
  L.talk = now => {
    const e = g.talkRef; if (!e || !rt) return;
    if (e.kind !== 'npc' && e.kind !== 'extra') { const an = e.sprite && g.anims[e.id]; if (an && talkPose(e.sprite) === POSE.skill) an.skillT = Math.floor(now / 480) % 3 === 2 ? 0 : now; return; }   // a leader you parley with before a fight gestures too
    const h = rt.world.byId.hero; if (h && Math.abs(h.x - e.x) > 6) e.face = h.x >= e.x ? 1 : -1;
    e.moving = false; e.pose = Math.floor(now / 480) % 3 === 2 ? POSE.idle : talkPose(e.sprite);
  };

  // ---------- small reactions the game layer reports ----------
  /** A footfall: rings in the shallows, a squelch in mud, a puff on dry ground. */
  L.step = (a, kind) => {
    if (!S) return; const now = performance.now();
    if (kind === 'splash') S.rings.push({ x: a.x, y: a.y + 3, t: now, life: 620, r: 20, c: '220,240,250', a: 0.5 });
    else if (kind === 'mud') S.rings.push({ x: a.x, y: a.y + 3, t: now, life: 420, r: 11, c: '40,30,20', a: 0.28 });
    else if (kind === 'dirt') S.puffs.push({ x: a.x - a.facing * 4, y: a.y + 2, t: now, life: 420, r: 5, c: '190,170,130', a: 0.22, vx: -a.facing * 8, vy: -6 });
    if (S.rings.length > 60) S.rings.splice(0, 20); if (S.puffs.length > 60) S.puffs.splice(0, 20);
  };
  /** A burst of dust or sparks at a spot (a gate grinding open, a chest lid). */
  L.puff = (x, y, c = '200,190,170', n = 8) => { if (!S) return; const now = performance.now(); for (let i = 0; i < n; i++) S.puffs.push({ x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 12, t: now, life: 500 + Math.random() * 400, r: 6 + Math.random() * 6, c, a: 0.3, vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 18 }); };

  // ---------- drawing ----------
  function soft(rgb) { // a soft round blob of one colour, drawn once and stretched: far cheaper than a gradient per frame
    if (tex[rgb]) return tex[rgb];
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.45, `rgba(${rgb},0.42)`); gr.addColorStop(1, `rgba(${rgb},0)`); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    return (tex[rgb] = c);
  }
  const blob = (ctx, rgb, x, y, r, a) => { ctx.globalAlpha = a; ctx.drawImage(soft(rgb), x - r, y - r, r * 2, r * 2); };

  /** Under everything that stands: light pools, glints on the water, rings and puffs. */
  L.ground = (ctx, v, now) => {
    if (!S) return; const t = now / 1000, gw = rt.grid.w;
    ctx.save();
    if (air.glint) {
      const x0 = Math.max(0, Math.floor(v.vx / CELL)), x1 = Math.min(gw - 1, Math.floor((v.vx + v.vw) / CELL)), y0 = Math.max(0, Math.floor(v.vy / CELL)), y1 = Math.min(rt.grid.h - 1, Math.floor((v.vy + v.vh) / CELL));
      ctx.lineCap = 'round'; ctx.strokeStyle = '#dff1f6'; ctx.lineWidth = 1.2; ctx.globalAlpha = 0.09; ctx.beginPath();   // every ripple line in one stroke
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const i = cy * gw + cx; if (i % 3 || !S.water[i] || !rt.explored[i]) continue;
        const h1 = hash(i), h2 = hash(i + 7919), x = cx * CELL + h1 * CELL, y = cy * CELL + h2 * CELL, k = Math.sin(t * 0.7 + h1 * 40), len = (7 + h2 * 9) * (0.6 + 0.4 * (k * 0.5 + 0.5));
        ctx.moveTo(x - len + k * 5, y); ctx.quadraticCurveTo(x + k * 5, y - 2.2, x + len + k * 5, y);
      }
      ctx.stroke();
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
        const i = cy * gw + cx, w = S.water[i]; if (!w || !rt.explored[i]) continue;
        const h1 = hash(i), h2 = hash(i + 7919), x = cx * CELL + h1 * CELL, y = cy * CELL + h2 * CELL;
        const tw = Math.sin(t * (1 + h2) + h1 * 60);
        if (tw > 0.94) { const s = (tw - 0.94) / 0.06, r = 0.8 + s * (w === 2 ? 1.8 : 1.2); blob(ctx, '255,255,255', x, y + 6, 3 + s * 3, 0.5 * s); ctx.globalAlpha = 0.8 * s; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x - r, y + 6); ctx.lineTo(x + r, y + 6); ctx.moveTo(x, y + 6 - r); ctx.lineTo(x, y + 6 + r); ctx.stroke(); }
      }
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const gl of S.glows) {
      if (!entityVisible(g.state, gl.e) || !onScreen(gl.e.x, gl.e.y, v, 120)) continue;
      const f = 0.72 + 0.16 * Math.sin(t * 9 + gl.ph) + 0.12 * Math.sin(t * 23.7 + gl.ph * 3);
      ctx.save(); ctx.translate(gl.e.x, gl.e.y + 6); ctx.scale(1, 0.6); blob(ctx, gl.rgb, 0, 0, 96 + f * 10, 0.30 * f); ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const r of S.rings) { const k = (now - r.t) / r.life; if (k < 0 || k > 1) continue; ctx.globalAlpha = r.a * (1 - k); ctx.strokeStyle = `rgb(${r.c})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(r.x, r.y, 4 + r.r * k, (4 + r.r * k) * 0.45, 0, 0, TAU); ctx.stroke(); }
    for (const d of S.drips) {
      if (!onScreen(d.x, d.y, v) || !isVisible(rt, d.x, d.y)) continue;
      const k = mod(t + d.ph, d.every);
      if (k < 0.22) { ctx.globalAlpha = 0.5; ctx.strokeStyle = '#cfe6ef'; ctx.lineWidth = 1.2; const y = d.y - 70 * (1 - k / 0.22); ctx.beginPath(); ctx.moveTo(d.x, y - 7); ctx.lineTo(d.x, y); ctx.stroke(); }
      else if (k < 0.9) { const q = (k - 0.22) / 0.68; ctx.globalAlpha = 0.4 * (1 - q); ctx.strokeStyle = '#cfe6ef'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(d.x, d.y, 3 + 10 * q, (3 + 10 * q) * 0.45, 0, 0, TAU); ctx.stroke(); if (!d.hit || d.hit < t - 1) { d.hit = t; if (hash(Math.floor(t * 7) + d.x) < 0.4) sfx('drip', d, { vol: 0.5 }); } }
    }
    ctx.restore();
  };

  /** Small creatures on the ground, sorted in with everything else by how far down the screen they stand. */
  L.sorted = (D, ctx, v, now) => {
    if (!S) return; const t = now / 1000, dt = Math.min(0.1, (now - (S.t0 || now)) / 1000); S.t0 = now; clock += dt;
    // A phone that cannot keep up gets a plainer sky: if frames run slower than about 30 a second for four seconds, the
    // drifting mist, specks and rain are dropped for the rest of the session. People, animals and water stay.
    if (!lite && dt > 0) { ema = ema ? ema * 0.94 + dt * 0.06 : dt; slowFor = ema > 0.034 ? slowFor + dt : 0; if (slowFor > 4) { lite = true; air = { ...air, mist: 0, motes: null, drizzle: 0 }; } }
    const col = BIRD[rt.def.sound] || BIRD.fen, inFight = rt.world.inCombat;
    for (const f of S.flocks) {
      if (f.state === 'ground') {
        const np = nearest(f.x, f.y);
        if (np.a && (np.d < 84 || (inFight && np.d < 420))) { f.state = 'up'; f.t = now; const k = Math.hypot(f.x - np.a.x, f.y - np.a.y) || 1; f.dx = (f.x - np.a.x) / k; f.dy = (f.y - np.a.y) / k; if (onScreen(f.x, f.y, v)) sfx('flutter', f, {}); }
      } else if (f.state === 'up' && now - f.t > 1700) { f.state = 'away'; f.t = now; f.back = 16000 + S.rng.next() * 22000; }
      else if (f.state === 'away' && now - f.t > f.back && !inFight) { const c = S.open.length ? S.rng.pick(S.open) : null; if (c && nearest(px(c[0]), px(c[1])).d > 300) { f.x = px(c[0]); f.y = px(c[1]); f.state = 'down'; f.t = now; } else f.t = now - f.back + 4000; }
      else if (f.state === 'down' && now - f.t > 1300) f.state = 'ground';
      if (f.state === 'away' || !onScreen(f.x, f.y, v, 260) || !isVisible(rt, f.x, f.y)) continue;
      D.push({ y: f.y + (f.state === 'ground' ? 0 : 400), f: () => {
        for (const b of f.birds) {
          let x = f.x + b.ox, y = f.y + b.oy, up = 0, a = 1;
          if (f.state === 'up') { const k = (now - f.t) / 1700, e = k * (2 - k); x += (f.dx * 150 + b.ox * 1.6) * e; y += f.dy * 70 * e; up = 150 * e + b.ph * 6 * e; a = 1 - k * k; }
          if (f.state === 'down') { const k = 1 - (now - f.t) / 1300, e = k * k; x += (b.ox * 2 - 120) * e; up = 140 * e; a = 1 - e; }
          ctx.save(); ctx.globalAlpha = a;
          if (up > 2) { ctx.globalAlpha = a * 0.18; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y + 2, 4, 1.6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = a; const w = Math.sin(t * 26 + b.ph) * 4; ctx.strokeStyle = col[0]; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 6, y - up - w); ctx.quadraticCurveTo(x, y - up + 1.5, x + 6, y - up - w); ctx.stroke(); ctx.fillStyle = col[1]; ctx.beginPath(); ctx.arc(x, y - up + 0.5, 1.5, 0, TAU); ctx.fill(); }
          else { const peck = Math.sin(t * 3.1 + b.ph) > 0.55 ? 1 : 0, hop = Math.max(0, Math.sin(t * 1.3 + b.ph * 2) - 0.92) * 30, dir = Math.sin(b.ph * 5) > 0 ? 1 : -1;
            ctx.globalAlpha = 0.2; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y + 1.5, 4, 1.5, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
            ctx.fillStyle = col[0]; ctx.beginPath(); ctx.ellipse(x, y - 2.4 - hop, 3.8, 2.6, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = col[1]; ctx.beginPath(); ctx.ellipse(x - dir * 1.4, y - 2.8 - hop, 2.4, 1.5, 0, 0, TAU); ctx.fill();
            ctx.fillStyle = col[0]; ctx.beginPath(); ctx.arc(x + dir * 3.2, y - 4.6 - hop + peck * 3.2, 1.7, 0, TAU); ctx.fill();
            ctx.fillStyle = '#d9a23a'; ctx.fillRect(x + dir * 4.4 - 0.4, y - 4.9 - hop + peck * 3.4, dir * 1.8, 1); }
          ctx.restore();
        }
      } });
    }
    for (const fr of S.frogs) {
      if (fr.state === 'sit') { if (nearest(fr.x, fr.y).d < 62) { fr.state = 'hop'; fr.t = now; } }
      else if (fr.state === 'hop' && now - fr.t > 380) { fr.state = 'gone'; fr.t = now; fr.back = 20000 + S.rng.next() * 30000; S.rings.push({ x: fr.wx, y: fr.wy, t: now, life: 800, r: 24, c: '220,240,250', a: 0.55 }); if (onScreen(fr.wx, fr.wy, v)) sfx('plop', { x: fr.wx, y: fr.wy }, {}); }
      else if (fr.state === 'gone' && now - fr.t > fr.back && nearest(fr.x, fr.y).d > 260) fr.state = 'sit';
      if (fr.state === 'gone' || !onScreen(fr.x, fr.y, v) || !isVisible(rt, fr.x, fr.y)) continue;
      D.push({ y: fr.y, f: () => {
        let x = fr.x, y = fr.y, up = 0; if (fr.state === 'hop') { const k = (now - fr.t) / 380; x += (fr.wx - fr.x) * k; y += (fr.wy - fr.y) * k; up = Math.sin(k * Math.PI) * 15; }
        const th = 1 + Math.max(0, Math.sin(t * 2.4 + fr.ph)) * 0.18;
        ctx.save(); ctx.globalAlpha = 0.2; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y + 1, 4, 1.4, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#5b6b2e'; ctx.beginPath(); ctx.ellipse(x, y - 2 - up, 4.2 * (fr.state === 'hop' ? 1.25 : 1), 2.8 * th, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#8f9c46'; ctx.beginPath(); ctx.ellipse(x, y - 1.4 - up, 2.6, 1.3, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#16180c'; ctx.fillRect(x - 2.6, y - 4.6 - up, 1.4, 1.4); ctx.fillRect(x + 1.3, y - 4.6 - up, 1.4, 1.4); ctx.restore();
      } });
    }
    for (const r of S.rats) {
      if (r.state === 'sit') { if (nearest(r.x, r.y).d < 92) { r.state = 'run'; r.t = now; if (onScreen(r.x, r.y, v) && isVisible(rt, r.x, r.y)) sfx('squeak', r, { vol: 0.5 }); } }
      else if (r.state === 'run' && now - r.t > 320) { r.state = 'gone'; r.t = now; r.back = 25000 + S.rng.next() * 30000; }
      else if (r.state === 'gone' && now - r.t > r.back && nearest(r.x, r.y).d > 300) r.state = 'sit';
      if (r.state === 'gone' || !onScreen(r.x, r.y, v) || !isVisible(rt, r.x, r.y)) continue;
      D.push({ y: r.y, f: () => {
        const k = r.state === 'run' ? (now - r.t) / 320 : 0, x = r.x + (r.hx - r.x) * k, y = r.y + (r.hy - r.y) * k, dir = r.hx >= r.x ? 1 : -1, tw = Math.sin(t * 9 + r.ph) > 0.8 ? 0.6 : 0;
        ctx.save(); ctx.globalAlpha = (1 - k * k) * 0.95; ctx.strokeStyle = '#3a2f2a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - dir * 4, y - 1.5); ctx.quadraticCurveTo(x - dir * 9, y - 4 + tw * 3, x - dir * 12, y - 1); ctx.stroke();
        ctx.fillStyle = '#2b2422'; ctx.beginPath(); ctx.ellipse(x, y - 2.2, 5, 2.6, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(x + dir * 4.6, y - 2.6 + tw, 2.2, 1.7, 0, 0, TAU); ctx.fill(); ctx.restore();
      } });
    }
  };

  /** Above everything that stands, under the fog of war: light, motes, mist, rain, and birds crossing high overhead. */
  L.air = (ctx, v, now) => {
    if (!S) return; const t = now / 1000;
    ctx.save();
    for (const p of S.puffs) { const k = (now - p.t) / p.life; if (k < 0 || k > 1) continue; blob(ctx, p.c, p.x + p.vx * k, p.y + p.vy * k, p.r * (1 + k * 1.6), p.a * (1 - k)); }
    ctx.globalCompositeOperation = 'lighter';
    for (const gl of S.glows) {                                            // sparks rising off a fire
      if (!entityVisible(g.state, gl.e) || !onScreen(gl.e.x, gl.e.y, v, 120)) continue;
      for (let i = 0; i < 6; i++) { const k = mod(t * (0.35 + hash(i) * 0.3) + hash(i + 31), 1); blob(ctx, gl.rgb, gl.e.x + Math.sin(k * 9 + i) * 9 + (hash(i + 5) - 0.5) * 14, gl.e.y - 18 - k * 62, 2.2, (1 - k) * 0.8); }
    }
    for (const l of S.lamps) {                                             // lit windows breathe a little
      if (!onScreen(l.x, l.y, v, 40)) continue;
      const f = 0.75 + 0.14 * Math.sin(t * 6.3 + l.ph) + 0.11 * Math.sin(t * 17.1 + l.ph * 2.3);
      blob(ctx, '255,190,110', l.x, l.y, l.r * (0.95 + f * 0.1), 0.26 * f);
    }
    for (const c of rt.containers) {                                       // something unopened catches the light now and then
      if (g.state.opened[c.id] || !entityVisible(g.state, c) || !onScreen(c.x, c.y, v) || !isVisible(rt, c.x, c.y)) continue;
      const k = mod(t * 0.42 + hash(hashSeed(c.id)), 1); if (k > 0.16) continue;
      const q = Math.sin(k / 0.16 * Math.PI), x = c.x + 7, y = c.y - 20, r = 2 + q * 6;
      blob(ctx, '255,244,200', x, y, 4 + q * 5, 0.6 * q); ctx.globalAlpha = 0.9 * q; ctx.strokeStyle = '#fff8e0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const c of S.smoke) {                                             // chimney smoke, leaning with the wind
      if (!onScreen(c.x, c.y, v, 120)) continue;
      for (let i = 0; i < 6; i++) { const k = mod(t * 0.16 + i / 6 + c.ph, 1), sway = Math.sin(t * 0.7 + i * 1.9 + c.ph) * 4 * k; blob(ctx, '214,214,208', c.x + k * k * 46 + sway, c.y - 6 - k * 74, 5 + k * 17, 0.34 * Math.sin(Math.min(1, k * 4) * Math.PI / 2) * (1 - k) ** 1.4); }
    }
    ctx.globalCompositeOperation = 'lighter';
    const kind = air.motes, rgb = MOTE[kind];
    if (kind) {
      const glow = kind === 'firefly' || kind === 'ember' || kind === 'spark'; if (!glow) ctx.globalCompositeOperation = 'source-over';
      const TW = v.vw + 60, TH = v.vh + 60;
      for (const m of S.motes) {
        let x = m.bx * TW, y = m.by * TH, a = 0.5, r = m.r;
        if (kind === 'dust') { x += Math.sin(t * 0.3 * m.sp + m.ph) * 26 - t * 4 * m.sp; y += Math.cos(t * 0.23 * m.sp + m.ph) * 18 - t * 3; a = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.3 + m.ph)); }
        else if (kind === 'firefly') { x += Math.sin(t * 0.5 * m.sp + m.ph) * 60 + Math.sin(t * 1.7 + m.ph * 2) * 9; y += Math.cos(t * 0.4 * m.sp + m.ph * 1.3) * 40; a = Math.max(0, Math.sin(t * 1.1 * m.sp + m.ph * 3)) ** 3 * 0.95; r = 4.5; }
        else if (kind === 'ember') { const k = mod(t * 0.11 * m.sp + m.ph, 1); x += Math.sin(t * 1.3 + m.ph) * 12; y += TH * (0.5 - k); a = Math.sin(k * Math.PI) * 0.8; r = 3.2; }
        else if (kind === 'petal') { x += Math.sin(t * 0.9 * m.sp + m.ph) * 22 + t * 9; y += t * 17 * m.sp; a = 0.7; r = 1.9; }
        else if (kind === 'ash') { x += Math.sin(t * 0.5 + m.ph) * 14 - t * 5; y += t * 9 * m.sp; a = 0.4; r = 1.2; }
        else if (kind === 'spark') { x += Math.sin(t * 0.25 * m.sp + m.ph) * 30; y += Math.cos(t * 0.2 + m.ph) * 26 - t * 5 * m.sp; a = 0.25 + 0.5 * Math.max(0, Math.sin(t * 0.8 + m.ph * 2)); r = 3.4; }
        x = v.vx - 30 + mod(x - v.vx, TW); y = v.vy - 30 + mod(y - v.vy, TH);
        if (a <= 0.01) continue;
        if (glow) blob(ctx, rgb, x, y, r, a);
        else if (kind === 'petal') { ctx.globalAlpha = a; ctx.fillStyle = `rgb(${rgb})`; ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 0.8, t * 2 * m.sp + m.ph, 0, TAU); ctx.fill(); }
        else { ctx.globalAlpha = a; ctx.fillStyle = `rgb(${rgb})`; ctx.fillRect(x, y, r, r); }
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    if (air.mist) {
      // Mist is big and soft, so it is painted on a canvas an eighth the size and stretched over the view once: seven
      // screen-sized blends a frame were the most expensive thing in the game.
      const q = 8, mw = Math.ceil(v.vw / q) + 2, mh = Math.ceil(v.vh / q) + 2;
      if (!mistCv) mistCv = document.createElement('canvas');
      if (mistCv.width !== mw || mistCv.height !== mh) { mistCv.width = mw; mistCv.height = mh; }
      const mx = mistCv.getContext('2d'); mx.clearRect(0, 0, mw, mh);
      for (const m of S.mist) {
        const TW = v.vw + m.r * 2, TH = v.vh + m.r * 2;
        const x = -m.r + mod(m.bx * TW + t * m.sp - v.vx, TW), y = -m.r + mod(m.by * TH + Math.sin(t * 0.05 + m.ph) * 30 - v.vy, TH);
        mx.save(); mx.translate(x / q, y / q); mx.scale(1.5, 0.75); blob(mx, air.mistColor, 0, 0, m.r / q, air.mist * (0.55 + 0.45 * Math.sin(t * 0.13 + m.ph))); mx.restore();
      }
      ctx.globalAlpha = 1; ctx.imageSmoothingEnabled = true; ctx.drawImage(mistCv, v.vx, v.vy, mw * q, mh * q);
    }
    if (air.drizzle) {
      const wet = Math.max(0, Math.sin(t / 37 + 1.3)) * air.drizzle;        // showers come and go
      if (wet > 0.03) {
        ctx.globalAlpha = 0.34 * wet; ctx.strokeStyle = '#cfe0e6'; ctx.lineWidth = 1; ctx.beginPath();
        const TW = v.vw + 40, TH = v.vh + 40;
        for (const d of S.rain) { const x = v.vx - 20 + mod(d.bx * TW - t * 90 * d.sp - v.vx, TW), y = v.vy - 20 + mod(d.by * TH + t * 560 * d.sp - v.vy, TH); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + 15); }
        ctx.stroke();
        if (hash(Math.floor(t * 14)) < wet * 0.9 && S.rings.length < 50) S.rings.push({ x: v.vx + hash(Math.floor(t * 14) + 3) * v.vw, y: v.vy + hash(Math.floor(t * 14) + 9) * v.vh, t: now, life: 500, r: 9, c: '220,240,250', a: 0.3 });
      }
    }
    // a skein of birds high overhead, now and then, outdoors
    if (air.flocks) {
      const sk = S.sky;
      if (!sk.on && clock > sk.next) { sk.on = true; sk.t = now; sk.dir = S.rng.chance(0.5) ? 1 : -1; sk.y = v.vy + v.vh * (0.15 + S.rng.next() * 0.5); sk.x = sk.dir > 0 ? v.vx - 80 : v.vx + v.vw + 80; sk.n = 3 + S.rng.int(0, 4); sk.span = v.vw + 260; }
      if (sk.on) {
        const k = (now - sk.t) / 9000; if (k > 1) { sk.on = false; sk.next = clock + 22 + S.rng.next() * 40; }
        else { ctx.lineCap = 'round'; ctx.lineWidth = 1.8;
          for (let i = 0; i < sk.n; i++) { const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, x = sk.x + sk.dir * (k * sk.span - row * 20), y = sk.y + side * row * 13 + Math.sin(t * 0.8 + i) * 4 - k * 40, w = Math.sin(t * 9 + i * 1.7) * 4.5;
            ctx.globalAlpha = 0.16; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.moveTo(x - 6 + 26, y + 150); ctx.lineTo(x + 6 + 26, y + 150); ctx.stroke();
            ctx.globalAlpha = 0.6; ctx.strokeStyle = '#1e2226'; ctx.beginPath(); ctx.moveTo(x - 8, y - w); ctx.quadraticCurveTo(x, y + 2, x + 8, y - w); ctx.stroke(); } }
      }
    }
    ctx.restore();
  };
  return L;
}
