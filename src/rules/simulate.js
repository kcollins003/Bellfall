// Headless encounter simulation. Builds the party the slice expects at that point and lets the shared AI fight it out.
import { makeRng } from '../engine/rng.js';
import { buildArea, setGate, cellCenter } from '../game/areabuild.js';
import { createWorld, addPartyActor, addEnemyActor, startCombat, tickWorld } from './world.js';
import { newChar, autoLevel, canEquip } from './rules.js';
import { ROUND_TICKS } from './consts.js';
import { walkablePx, nearestWalkable, cellOf } from './path.js';
import { COMPANIONS } from '../data/companions.js';
import { ITEMS } from '../data/items.js';
import { TIER_GEAR, UNIQUE } from '../data/simprofiles.js';
import { ENCOUNTER_SCALE } from '../data/tuning.js';

const builtCache = new Map();
function built(area) { if (!builtCache.has(area.id)) builtCache.set(area.id, buildArea(area)); return builtCache.get(area.id); }

export function simParty(heroClass, sim) {
  const chars = [newChar({ id: 'hero', name: 'Hero', classId: heroClass, isHero: true })];
  if (!sim.solo) for (const c of ['odo', 'sable', 'ilse'].map(id => COMPANIONS[id])) chars.push(newChar({ id: c.id, name: c.name, classId: c.classId, spend: c.spend, background: c.background }));
  const taken = new Set();
  for (const ch of chars) {
    ch.level = sim.level; autoLevel(ch);
    const gear = (TIER_GEAR[sim.tier] || {})[ch.classId] || {};
    for (const [slot, id] of Object.entries(gear)) {
      if (UNIQUE.includes(id)) { if (taken.has(id)) continue; taken.add(id); }
      if (canEquip(ch, ITEMS[id])) ch.equip[slot] = id;
    }
    ch.ai = { ...ch.ai, auto: true, dodge: true };
  }
  return chars;
}

export function spawnEncounter(w, enc, scale = 1) {
  const out = [];
  for (const e of enc.enemies) {
    const p = cellCenter(e.x, e.y);
    const a = addEnemyActor(w, e.def, p.x, p.y, enc.id, { aggro: enc.aggro });
    if (scale !== 1) { a.maxHp = a.hp = Math.max(1, Math.round(a.maxHp * scale)); a.st.dmgMult *= scale; }
    out.push(a);
  }
  return out;
}

/** The world a simulated fight starts from: the area's grid, the party at the encounter's start point, the enemies in place. */
export function simWorld(area, enc, { heroClass = 'vanguard', seed = 1, difficulty = 'normal', scale = null, party = null } = {}) {
  const b = built(area);
  const grid = { w: b.grid.w, h: b.grid.h, walk: b.grid.walk.slice(), opaque: b.grid.opaque.slice() };
  for (const g of area.gates || []) setGate(grid, g, false);
  const w = createWorld(grid, makeRng(seed), { difficulty, collect: false });
  const chars = party || simParty(heroClass, enc.sim);
  const [sx, sy] = enc.partyStart;
  chars.forEach((c, i) => {
    let p = cellCenter(sx + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.9, sy + (i > 1 ? 0.9 : 0));
    if (!walkablePx(grid, p.x, p.y)) { const n = nearestWalkable(grid, cellOf(p.x), cellOf(p.y)); if (n) p = cellCenter(n[0], n[1]); } // never start anyone inside a wall
    addPartyActor(w, c, p.x, p.y);
  });
  spawnEncounter(w, enc, scale ?? ENCOUNTER_SCALE[enc.id] ?? 1);
  startCombat(w, enc.id);
  return w;
}

export function simulateEncounter(area, enc, opts = {}) {
  const { maxRounds = 60 } = opts, w = simWorld(area, enc, opts);
  const max = maxRounds * ROUND_TICKS;
  let downs = 0;
  while (w.inCombat && w.tick < max) tickWorld(w);
  const partyActors = w.actors.filter(a => a.team === 'party');
  const win = !w.inCombat && w.over !== 'wipe' && !w.lapsed;
  return { win, timeout: w.inCombat, lapsed: w.lapsed, rounds: w.tick / ROUND_TICKS, hpLeft: partyActors.reduce((s, a) => s + a.hp, 0) / partyActors.reduce((s, a) => s + a.maxHp, 0), downs };
}

export function winRate(area, enc, opts = {}, n = 100) {
  let wins = 0, rounds = 0, timeouts = 0, hpLeft = 0;
  for (let i = 0; i < n; i++) { const r = simulateEncounter(area, enc, { ...opts, seed: (opts.seed || 1000) + i * 7919 }); if (r.win) wins++; if (r.timeout) timeouts++; rounds += r.rounds; hpLeft += r.hpLeft; }
  return { rate: wins / n, rounds: rounds / n, timeouts, hpLeft: hpLeft / n };
}
