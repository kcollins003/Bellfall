// The music writer and the event-to-sound map are pure, so they are tested here; the Web Audio layer is exercised in a
// real browser by the playthrough.
import test from 'node:test';
import assert from 'node:assert/strict';
import { composeBar, chord, degree, hz } from '../src/engine/compose.js';
import { MOODS, COMBAT, CLASS_SOUND } from '../src/data/music.js';
import { soundsFor, abilitySound } from '../src/game/soundmap.js';
import { ABILITIES } from '../src/data/abilities.js';
import { AREAS } from '../src/data/areas/index.js';
import { TERRAIN } from '../src/game/areabuild.js';

const VOICES = new Set(['pad', 'bass', 'pipe', 'bell', 'chime', 'choir', 'drum', 'tick', 'pluck']);
test('music: every mood writes bars that stay in its scale, fit the bar and are the same every time', () => {
  for (const [name, mood] of Object.entries(MOODS)) {
    const inScale = n => mood.scale.includes((((n - mood.root) % 12) + 12) % 12);
    let leads = 0;
    for (let bar = 0; bar < 32; bar++) for (const combat of [null, COMBAT]) {
      const ev = composeBar(name, mood, bar, combat);
      assert.deepEqual(ev, composeBar(name, mood, bar, combat), `${name} bar ${bar} is deterministic`);
      for (const e of ev) {
        assert.ok(VOICES.has(e.v), `${name}: unknown voice ${e.v}`);
        assert.ok(e.t >= 0 && e.t < 4, `${name}: event starts inside the bar`);
        for (const n of e.notes || (e.n != null ? [e.n] : [])) { assert.ok(inScale(n), `${name} bar ${bar}: note ${n} is in the scale`); assert.ok(n >= 24 && n <= 96, `${name}: note ${n} is in a sane register`); }
        if (e.v === mood.lead) leads++;
      }
      assert.equal(ev.some(e => e.v === 'drum'), !!combat, 'drums only in a fight');
      assert.ok(ev.length <= 28, 'a bar is never crowded');
    }
    if (mood.lead !== 'none') assert.ok(leads > 0 && leads < 64 * 5, `${name}: the melody plays, and leaves room`);
  }
  assert.equal(Math.round(hz(69)), 440);
  assert.deepEqual(chord(MOODS.town, 0), [50, 53, 57]);
  assert.equal(degree(MOODS.town, 7), 62);
});

test('sound map: every ability and every area resolves to a sound that exists', async () => {
  const src = (await import('node:fs')).readFileSync(new URL('../src/engine/audio.js', import.meta.url), 'utf8');
  const has = name => new RegExp(`\\n    ${name}: \\(`).test(src);
  for (const id of Object.keys(ABILITIES)) assert.ok(has(abilitySound(id)), `${id} -> ${abilitySound(id)}`);
  for (const c of Object.values(CLASS_SOUND)) assert.ok(has(c));
  for (const a of Object.values(AREAS)) assert.ok(MOODS[a.sound], `${a.id} names a mood`);
  for (const [k, t] of Object.entries(TERRAIN)) if (t.walk) assert.ok(t.step === 'splash' ? has('splash') : has('step_' + t.step), `terrain ${k} has a footstep`);
  const w = { byId: { a: { team: 'party', st: { range: 40 } }, b: { team: 'enemy', st: { range: 300 }, boss: true } } };
  const names = e => soundsFor(e, w).map(s => s[0]);
  assert.deepEqual(names({ type: 'attack', src: 'a', id: 'b', ability: 'basic', hit: true }), ['swing']);
  assert.deepEqual(names({ type: 'attack', src: 'b', id: 'a', ability: 'basic', hit: false }), ['arrow', 'miss']);
  assert.deepEqual(names({ type: 'attack', src: 'a', id: 'b', ability: 'basic', out: true }), []);
  assert.deepEqual(names({ type: 'damage', src: 'b', id: 'a', amount: 9 }), ['hurt']);
  assert.deepEqual(names({ type: 'damage', src: 'a', id: 'b', amount: 30, crit: true }), ['crit']);
  assert.deepEqual(names({ type: 'damage', src: 'a', id: 'b', amount: 3, dot: true }), ['tick']);
  assert.deepEqual(names({ type: 'status', id: 'b', status: 'stun' }), ['stun']);
  assert.deepEqual(names({ type: 'combat_end' }), ['victory']);
  for (const type of ['cast', 'ability', 'heal', 'interrupt', 'down', 'death', 'revive', 'summon', 'combat_start', 'wipe']) for (const s of soundsFor({ type, src: 'a', id: 'b', ability: 'c_knell', amount: 5 }, w)) assert.ok(has(s[0]), `${type} -> ${s[0]}`);
});
