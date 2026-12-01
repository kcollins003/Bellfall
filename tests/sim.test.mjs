import test from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, allEncounters } from '../src/data/areas/index.js';
import { simulateEncounter, winRate } from '../src/rules/simulate.js';
import { ENEMIES } from '../src/data/enemies.js';
import { ENCOUNTER_SCALE } from '../src/data/tuning.js';

test('simulation is deterministic for a seed', () => {
  const { area, enc } = allEncounters().find(e => e.enc.id === 'fen_bridge');
  const a = simulateEncounter(area, enc, { seed: 123, heroClass: 'shade' });
  const b = simulateEncounter(area, enc, { seed: 123, heroClass: 'shade' });
  assert.deepEqual(a, b);
});
test('every encounter is defined, tuned, and lands inside its target win-rate band', () => {
  for (const { area, enc } of allEncounters()) {
    for (const e of enc.enemies) assert.ok(ENEMIES[e.def], e.def);
    assert.ok(ENCOUNTER_SCALE[enc.id] != null, 'untuned: ' + enc.id);
    let mean = 0;
    for (const heroClass of ['vanguard', 'shade', 'chanter', 'mender']) mean += winRate(area, enc, { heroClass }, 40).rate / 4;
    assert.ok(mean >= enc.target[0] - 0.1 && mean <= enc.target[1] + 0.1, `${enc.id}: ${mean.toFixed(2)} vs ${enc.target}`);
  }
});
test('difficulty ramps: Story is never harder than Hard', () => {
  const { area, enc } = allEncounters().find(e => e.enc.id === 'fd_casting');
  const s = winRate(area, enc, { difficulty: 'story' }, 40).rate, h = winRate(area, enc, { difficulty: 'hard' }, 40).rate;
  assert.ok(s >= h);
});
