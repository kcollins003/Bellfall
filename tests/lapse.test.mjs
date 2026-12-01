// A fight that neither side can finish must end on its own instead of trapping the player in combat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld, addPartyActor, addEnemyActor, startCombat, tickWorld, orderAttack, LAPSE_ROUNDS } from '../src/rules/world.js';
import { newChar } from '../src/rules/rules.js';
import { ROUND_TICKS, CELL } from '../src/rules/consts.js';
import { makeRng } from '../src/engine/rng.js';

function walled() {
  // two rooms with a solid wall between them: nobody can cross, nobody can see across
  const w = 30, h = 12, walk = new Uint8Array(w * h).fill(1), opaque = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) { walk[y * w + 15] = 0; opaque[y * w + 15] = 1; }
  return { w, h, walk, opaque };
}

test('a fight nobody can finish lapses: enemies heal and stand down, the party is freed', () => {
  const grid = walled();
  const w = createWorld(grid, makeRng(7));
  const hero = addPartyActor(w, newChar({ id: 'hero', name: 'T', classId: 'vanguard' }), 5 * CELL, 6 * CELL);
  const e = addEnemyActor(w, 'hushling', 25 * CELL, 6 * CELL, 'enc', {});
  e.hp = Math.max(1, e.maxHp - 3);
  startCombat(w, 'enc');
  assert.equal(w.inCombat, true);
  const events = [];
  for (let i = 0; i < (LAPSE_ROUNDS + 2) * ROUND_TICKS && w.inCombat; i++) { tickWorld(w); events.push(...w.events.splice(0)); }
  assert.equal(w.inCombat, false, 'combat ended by itself');
  assert.equal(w.lapsed, true);
  assert.ok(events.some(ev => ev.type === 'combat_lapse'));
  assert.ok(!events.some(ev => ev.type === 'combat_end'), 'a lapse is not a win: no loot, no xp');
  assert.equal(e.active, false); assert.equal(e.hp, e.maxHp, 'enemy recovered');
  assert.equal(e.alive, true);
  // and it does not immediately restart: the wall still blocks sight
  for (let i = 0; i < 200; i++) tickWorld(w);
  assert.equal(w.inCombat, false);
  // attacking it again restarts the fight
  orderAttack(w, hero, e.id, true);
  assert.equal(w.inCombat, true); assert.equal(e.active, true);
});

test('a calmed enemy that can still see the party waits for them to leave before it will pick a fight again', () => {
  const g = walled(); for (let y = 0; y < g.h; y++) g.opaque[y * g.w + 15] = 0; // a fence: see across, cannot cross
  const w = createWorld(g, makeRng(9));
  const hero = addPartyActor(w, newChar({ id: 'hero', name: 'T', classId: 'vanguard' }), 13 * CELL, 6 * CELL);
  const e = addEnemyActor(w, 'hushling', 17 * CELL, 6 * CELL, 'enc', {});
  for (let i = 0; i < 20 && !w.inCombat; i++) tickWorld(w);
  assert.equal(w.inCombat, true, 'it noticed the party over the fence');
  for (let i = 0; i < (LAPSE_ROUNDS + 2) * ROUND_TICKS && w.inCombat; i++) tickWorld(w);
  assert.equal(w.inCombat, false, 'and gave up when it could not get there');
  for (let i = 0; i < 300; i++) tickWorld(w);
  assert.equal(w.inCombat, false, 'no combat loop while the party stays put');
  hero.x = 2 * CELL; hero.px = hero.x; // walk well away
  for (let i = 0; i < 60; i++) tickWorld(w);
  assert.equal(e.calm, false);
  hero.x = 13 * CELL;
  for (let i = 0; i < 20 && !w.inCombat; i++) tickWorld(w);
  assert.equal(w.inCombat, true, 'coming back picks the fight up again');
});

test('nobody stays inside a wall: actors are put back on the floor, and simulated fights never start in one', async () => {
  const grid = walled();
  const w = createWorld(grid, makeRng(3));
  const hero = addPartyActor(w, newChar({ id: 'hero', name: 'T', classId: 'vanguard' }), 15 * CELL + 16, 6 * CELL + 16); // in the wall
  tickWorld(w);
  assert.equal(grid.walk[Math.floor(hero.y / CELL) * grid.w + Math.floor(hero.x / CELL)], 1, 'moved onto floor');
  const { AREAS } = await import('../src/data/areas/index.js');
  const { simWorld } = await import('../src/rules/simulate.js');
  for (const area of Object.values(AREAS)) for (const enc of area.encounters || []) {
    if (!enc.sim) continue;
    const sw = simWorld(area, enc, {});
    for (const a of sw.actors) assert.equal(sw.grid.walk[Math.floor(a.y / CELL) * sw.grid.w + Math.floor(a.x / CELL)], 1, `${enc.id}: ${a.name} starts on floor`);
  }
});
