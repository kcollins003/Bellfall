// Area runtime: turns an area definition + the saved state into a live world (actors, gates, fog, things to tap).
import { AREAS } from '../data/areas/index.js';
import { ENEMIES } from '../data/enemies.js';
import { ENCOUNTER_SCALE } from '../data/tuning.js';
import { buildArea, setGate, cellCenter, solidCells } from './areabuild.js';
import { createWorld, addPartyActor, addEnemyActor } from '../rules/world.js';
import { makeRng } from '../engine/rng.js';
import { CELL } from '../rules/consts.js';
import { walkable, nearestWalkable, los, cellOf } from '../rules/path.js';
import { test } from './script.js';

const b64 = { enc(u8) { let s = ''; for (let i = 0; i < u8.length; i += 8) { let b = 0; for (let k = 0; k < 8; k++) if (u8[i + k]) b |= 1 << k; s += String.fromCharCode(b); } return btoa(s); },
  dec(str, n) { const out = new Uint8Array(n); if (!str) return out; const s = atob(str); for (let i = 0; i < n; i++) if (s.charCodeAt(i >> 3) & (1 << (i & 7))) out[i] = 1; return out; } };

export function createArea(state, areaId, entryKey, usePos) {
  const def = AREAS[areaId], built = buildArea(def);
  const grid = { w: built.grid.w, h: built.grid.h, walk: built.grid.walk.slice(), opaque: built.grid.opaque.slice() };
  for (const [x, y] of solidCells(def)) grid.walk[y * grid.w + x] = 0;   // a chest is a thing you walk up to, not over
  const world = createWorld(grid, makeRng((state.rng ^ (state.ticks * 2654435761)) >>> 0), { difficulty: state.settings.difficulty });
  const n = grid.w * grid.h;
  const rt = {
    def, built, grid, world, pxW: grid.w * CELL, pxH: grid.h * CELL,
    gates: def.gates.map(g => ({ ...g, open: null, ...cellCenter(g.x + ((g.w || 1) - 1) / 2, g.y + ((g.h || 1) - 1)) })),
    npcs: def.npcs.map(o => ({ kind: 'npc', ...o, ...cellCenter(o.x, o.y), cx: o.x, cy: o.y })),
    interactables: def.interactables.map(o => ({ kind: 'interactable', ...o, ...cellCenter(o.x, o.y), cx: o.x, cy: o.y })),
    containers: def.containers.map(o => ({ kind: 'container', ...o, ...cellCenter(o.x, o.y), cx: o.x, cy: o.y })),
    explored: b64.dec(state.explored[areaId], n), visible: new Uint8Array(n), spawned: {}, fogDirty: true,
  };
  // party
  const entry = def.entries[entryKey] || Object.values(def.entries)[0];
  state.party.forEach((id, i) => {
    let p;
    if (usePos && state.pos && state.pos[id]) p = { x: state.pos[id][0], y: state.pos[id][1] };
    else { // beside the entry, never on a way out
      const onExit = (x, y) => def.exits.some(e => x >= e.x && y >= e.y && x < e.x + e.w && y < e.y + e.h);
      let c = nearestWalkable(grid, entry[0] + [0, -1, 1, 0][i], entry[1] + [0, 1, 1, 2][i]) || entry;
      if (onExit(c[0], c[1])) c = [[-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0]].map(d => [entry[0] + d[0], entry[1] + d[1]]).find(q => !onExit(q[0], q[1]) && (nearestWalkable(grid, q[0], q[1]) || [])[0] === q[0] && nearestWalkable(grid, q[0], q[1])[1] === q[1]) || entry;
      p = cellCenter(c[0], c[1]);
    }
    addPartyActor(world, state.chars[id], p.x, p.y);
  });
  syncArea(rt, state);
  updateFog(rt);
  return rt;
}

export const entityVisible = (state, e) => !(e.hideIf && test(state, e.hideIf)) && !(e.showIf && !test(state, e.showIf));

/** Re-apply everything that depends on flags: gates, encounters that should now exist. */
export function syncArea(rt, state) {
  for (const g of rt.gates) {
    const open = test(state, g.openIf);
    if (open !== g.open) { g.open = open; setGate(rt.grid, g, open); rt.fogDirty = true; }
  }
  for (const enc of rt.def.encounters) {
    if (rt.spawned[enc.id] || state.dead[enc.id]) continue;
    if (enc.when && !test(state, enc.when)) continue;
    rt.spawned[enc.id] = true;
    const scale = ENCOUNTER_SCALE[enc.id] ?? 1;
    enc.enemies.forEach((e, i) => {
      const p = cellCenter(e.x, e.y);
      const a = addEnemyActor(rt.world, e.def, p.x, p.y, enc.id, { aggro: enc.aggro });
      if (scale !== 1) { a.maxHp = a.hp = Math.max(1, Math.round(a.maxHp * scale)); a.st.dmgMult *= scale; }
      a.xp = ENEMIES[e.def].xp; a.sprite = ENEMIES[e.def].sprite; a.lore = ENEMIES[e.def].lore;
      if (enc.talk && i === 0) a.talk = enc.talk;
    });
  }
}
export function removeEncounter(rt, encId) {
  for (const a of rt.world.actors) if (a.encId === encId && a.team === 'enemy') { a.alive = false; a.removed = true; a.active = false; }
}

export function savePositions(rt, state) {
  state.pos = {};
  for (const a of rt.world.actors) if (a.team === 'party') state.pos[a.id] = [Math.round(a.x), Math.round(a.y)];
  state.explored[rt.def.id] = b64.enc(rt.explored);
  state.rng = rt.world.rng.state;
}

export function updateFog(rt) {
  const { grid, visible, explored } = rt;
  if (rt.def.kind === 'town' || rt.def.kind === 'interior') { if (!visible[0]) { visible.fill(1); explored.fill(1); rt.fogDirty = true; } return; }
  visible.fill(0);
  for (const a of rt.world.actors) {
    if (a.team !== 'party') continue;
    const R = a.st.sight, cx = cellOf(a.x), cy = cellOf(a.y);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = cx + dx, y = cy + dy;
      if (x < 0 || y < 0 || x >= grid.w || y >= grid.h || dx * dx + dy * dy > R * R) continue;
      const i = y * grid.w + x;
      if (visible[i]) continue;
      if (los(grid, a.x, a.y, x * CELL + 16, y * CELL + 16)) { visible[i] = 1; explored[i] = 1; }
    }
  }
  // The walls of a place you can see are seen too: without this a lit floor floats in the dark, because nobody has a line
  // of sight to the middle of a wall. Two cells deep, so a painted wall face and its top both show. Nothing stands in
  // closed cells, so this shows scenery and never an enemy.
  for (let pass = 0; pass < 2; pass++) {
    const add = [];
    for (let y = 0; y < grid.h; y++) for (let x = 0; x < grid.w; x++) {
      const i = y * grid.w + x; if (visible[i] || grid.walk[i] === 1) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < grid.w && ny < grid.h && visible[ny * grid.w + nx] && (pass === 0 ? grid.walk[ny * grid.w + nx] === 1 : true)) { near = true; break; } }
      if (near) add.push(i);
    }
    for (const i of add) { visible[i] = 1; explored[i] = 1; }
  }
  rt.fogDirty = true;
}
export const isVisible = (rt, x, y) => { const cx = cellOf(x), cy = cellOf(y); return cx >= 0 && cy >= 0 && cx < rt.grid.w && cy < rt.grid.h && rt.visible[cy * rt.grid.w + cx] === 1; };
export const isExplored = (rt, x, y) => { const cx = cellOf(x), cy = cellOf(y); return cx >= 0 && cy >= 0 && cx < rt.grid.w && cy < rt.grid.h && rt.explored[cy * rt.grid.w + cx] === 1; };

/** What is under a world point? Returns { kind, ref } or null. */
/** What is under a tap. `want` narrows it while aiming an ability: 'party' picks only companions, 'enemy' only enemies. */
export function pick(rt, state, wx, wy, slop = 26, want = null) {
  let best = null, bd = Infinity, party = null;
  const consider = (kind, ref, x, y, r) => { const d = Math.hypot(wx - x, wy - y) - r; if (d < slop && d < bd) { bd = d; best = { kind, ref }; } };
  for (const a of rt.world.actors) {
    if (!a.alive || a.removed) continue;
    if (a.team === 'enemy' && !isVisible(rt, a.x, a.y)) continue;
    if (want && a.team !== want) continue;
    if (a.team === 'party' && !want) { const d = Math.hypot(wx - a.x, wy - (a.y - 26)) - a.r; if (d < 6) party = party && party.d <= d ? party : { d, ref: a }; continue; }
    consider('actor', a, a.x, a.y - 26, a.r + 10);
  }
  if (want) return best;
  for (const e of [...rt.npcs, ...rt.interactables, ...rt.containers]) {
    if (!entityVisible(state, e) || !isExplored(rt, e.x, e.y)) continue;
    consider(e.kind, e, e.x, e.y - 18, 20);
  }
  if (best) return best;            // enemies, people and objects win over a companion standing in front of them
  if (party) return { kind: 'actor', ref: party.ref };
  for (const ex of rt.def.exits) if (wx >= ex.x * CELL - 8 && wy >= ex.y * CELL - 8 && wx < (ex.x + ex.w) * CELL + 8 && wy < (ex.y + ex.h) * CELL + 8) return { kind: 'exit', ref: ex };
  return null;
}

/** Formation destinations for a group walking to (x,y) from (fx,fy). */
export function formation(rt, n, fx, fy, x, y) {
  const d = Math.hypot(x - fx, y - fy) || 1, ux = (x - fx) / d, uy = (y - fy) / d;
  const slots = [[0, 0], [-40, -38], [-40, 38], [-82, 0]];   // a loose diamond: each of four can be seen whole from any side
  return Array.from({ length: n }, (_, i) => {
    const [b, s] = slots[i % 4];
    const px = x + ux * b - uy * s, py = y + uy * b + ux * s;
    return walkable(rt.grid, cellOf(px), cellOf(py)) ? { x: px, y: py } : { x, y };
  });
}
