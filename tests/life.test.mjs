// The living world: who walks where, and that none of it can go wrong. Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AREAS } from '../src/data/areas/index.js';
import { AIR, PLACES, BARKS } from '../src/data/life.js';
import { createLife, buildScene } from '../src/game/life.js';
import { createArea } from '../src/game/area.js';
import { newGame, joinParty } from '../src/game/state.js';
import { walkable, flood, cellOf } from '../src/rules/path.js';
import { tickWorld, orderMove } from '../src/rules/world.js';
import { POSE, poseKind } from '../src/data/poses.js';

const manifest = JSON.parse(fs.readFileSync(new URL('../assets/manifest.json', import.meta.url)));
const ids = new Set(manifest.assets.map(a => a.id));
const fresh = area => { const s = newGame({ name: 'T', classId: 'vanguard', background: 'tollhand', seed: 7 }); s.flags.gate_open = true; const rt = createArea(s, area, Object.keys(AREAS[area].entries)[0], false); return { s, rt }; };

test('every area has air, and every place names only what exists', () => {
  for (const def of Object.values(AREAS)) {
    assert.ok(AIR[def.sound], `${def.id}: no AIR entry for mood "${def.sound}"`);
    const P = PLACES[def.id]; if (!P) continue;
    for (const id of [...Object.keys(P.roam || {}), ...(P.busy || [])]) assert.ok(def.npcs.some(n => n.id === id), `${def.id}: roam/busy names "${id}", who is not here`);
    for (const id of Object.keys(P.glow || {})) assert.ok(def.interactables.some(n => n.id === id), `${def.id}: glow names "${id}", which is not here`);
    for (const [x, y] of [...(P.smoke || []), ...(P.lamps || [])]) assert.ok(x >= 0 && y >= 0 && x <= def.w * 32 && y <= def.h * 32, `${def.id}: smoke or lamp at ${x},${y} is off the map`);
    const seen = new Set();
    for (const x of P.extras || []) {
      assert.ok(!seen.has(x.id) && !def.npcs.some(n => n.id === x.id), `${def.id}: extra id "${x.id}" is taken`); seen.add(x.id);
      assert.ok(ids.has(x.sprite), `${def.id}: extra ${x.id} uses unknown sprite ${x.sprite}`);
      assert.equal(poseKind(x.sprite), 'amb', `${x.id}: extras use amb.* sprites`);
      if (x.bark) assert.ok(BARKS[x.bark] && BARKS[x.bark].length, `${x.id}: no barks under "${x.bark}"`);
      assert.ok(x.at || (x.route && x.route.length > 1), `${x.id}: needs "at" or a route`);
    }
  }
  for (const id of Object.keys(PLACES)) assert.ok(AREAS[id], `PLACES names an unknown area ${id}`);
  for (const lines of Object.values(BARKS)) for (const l of lines) assert.ok(l.length <= 64, `bark too long for a bubble: "${l}"`);
});

test('everyone with a round to walk can walk it: every stop is open ground the party could also reach', () => {
  for (const [area, P] of Object.entries(PLACES)) {
    const { rt } = fresh(area), def = rt.def, e0 = Object.values(def.entries)[0], reach = flood(rt.grid, e0[0], e0[1]);
    for (const x of P.extras || []) {
      const stops = x.route || [x.at];
      for (const [cx, cy] of stops) {
        if (x.as === 'heron') { assert.ok(cx >= 0 && cy >= 0 && cx < def.w && cy < def.h, `${x.id}: off the map`); continue; }   // herons stand in the water
        assert.ok(walkable(rt.grid, cx, cy), `${area} ${x.id}: stop ${cx},${cy} is not walkable`);
        assert.ok(reach[cy * rt.grid.w + cx], `${area} ${x.id}: stop ${cx},${cy} is cut off from the entrance`);
      }
    }
  }
});

test('a thousand rounds of town life: nobody leaves the ground, strays from home or throws', () => {
  for (const area of Object.keys(AREAS)) {
    const { s, rt } = fresh(area);
    const g = { rt, state: s, pending: null, dialogueOpen: false, bubble: null, marker: null, sfx() {} };
    const life = createLife(g); life.enter();
    const S = life.scene(); assert.ok(S, area);
    const hero = rt.world.byId.hero, spots = [...(rt.extras || []), ...rt.npcs].map(e => [e.x, e.y]);
    for (let t = 0; t < 2500; t++) {
      if (t % 250 === 0 && spots.length) { const p = spots[(t / 250) % spots.length | 0]; orderMove(rt.world, hero, p[0] + 20, p[1] + 30); }   // the hero drops in on people, which makes them stop, bow, bark, flee
      tickWorld(rt.world); rt.world.events.length = 0; life.tick();
      for (const e of [...rt.npcs, ...rt.extras]) {
        assert.ok(Number.isFinite(e.x) && Number.isFinite(e.y), `${area} ${e.id}: lost its position`);
        // a walker may clip the corner of a stall as it rounds it; nobody may be more than a step inside closed ground
        if (e.as !== 'heron') assert.ok([[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]].some(([dx, dy]) => walkable(rt.grid, cellOf(e.x + dx), cellOf(e.y + dy))), `${area} ${e.id}: standing on closed ground at ${cellOf(e.x)},${cellOf(e.y)} (tick ${t})`);
        assert.ok(e.pose >= 0 && e.pose <= 8, `${area} ${e.id}: pose ${e.pose}`);
        if (e.kind === 'npc') assert.ok(Math.hypot(e.x - e.home.x, e.y - e.home.y) <= (e.roam + 1.5) * 32, `${area} ${e.id}: wandered ${Math.round(Math.hypot(e.x - e.home.x, e.y - e.home.y))} px from home`);
      }
    }
    if (rt.extras.some(e => e.route)) assert.ok(rt.extras.filter(e => e.route).every(e => e.walk > 3), `${area}: someone with a round never set out`);
  }
});

test('the scene is the same every visit (seeded), and critters only sit on sensible ground', () => {
  for (const area of Object.keys(AREAS)) {
    const a = buildScene(fresh(area).rt), b = buildScene(fresh(area).rt);
    assert.deepEqual(a.frogs.map(f => [f.x, f.y]), b.frogs.map(f => [f.x, f.y]), area);
    assert.deepEqual(a.flocks.map(f => [f.x, f.y]), b.flocks.map(f => [f.x, f.y]), area);
    const { rt } = fresh(area);
    for (const f of a.flocks) assert.ok(walkable(rt.grid, cellOf(f.x), cellOf(f.y)), `${area}: birds perched on closed ground`);
    for (const r of a.rats) assert.ok(walkable(rt.grid, cellOf(r.x - (r.hx - r.x)), cellOf(r.y - (r.hy - r.y))) || walkable(rt.grid, cellOf(r.x), cellOf(r.y)), `${area}: a rat inside a wall`);
  }
  assert.equal(POSE.walk + 3, 4); assert.equal(POSE.down, 8);
});

test('nobody is set down on a way out when the party arrives', () => {
  for (const def of Object.values(AREAS)) for (const key of Object.keys(def.entries)) {
    const state = newGame({ name: 'T', classId: 'vanguard', background: 'tollhand', seed: 7 }); state.flags.gate_open = true;
    for (const id of ['odo', 'sable', 'ilse']) joinParty(state, id);
    assert.equal(state.party.length, 4);
    const rt = createArea(state, def.id, key, false);
    for (const a of rt.world.actors.filter(a => a.team === 'party')) {
      const cx = cellOf(a.x), cy = cellOf(a.y);
      assert.ok(!def.exits.some(e => cx >= e.x && cy >= e.y && cx < e.x + e.w && cy < e.y + e.h), `${def.id}/${key}: ${a.id} stands on an exit at ${cx},${cy}`);
    }
  }
});
