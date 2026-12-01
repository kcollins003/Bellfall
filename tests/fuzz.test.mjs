// Fuzzes every dialogue from thousands of random game states to catch runtime errors and dead ends
// that the static content checks cannot see.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DIALOGUES } from '../src/data/dialogue/index.js';
import { QUESTS } from '../src/data/quests.js';
import { ITEMS } from '../src/data/items.js';
import { AREAS } from '../src/data/areas/index.js';
import { COMPANIONS } from '../src/data/companions.js';
import { CLASSES, BACKGROUNDS } from '../src/data/classes.js';
import { makeRng } from '../src/engine/rng.js';
import { newGame, serialize, deserialize } from '../src/game/state.js';
import { run, test as cond, tokens } from '../src/game/script.js';
import { startNode, resolveNode, enterNode, choose } from '../src/game/dialogue.js';
import { derive, pendingChoices, autoLevel } from '../src/rules/rules.js';
import { interlude, finale } from '../src/data/endings.js';

// every flag any script mentions
const FLAGS = new Set();
const scan = str => { for (const tok of tokens(str)) for (const a of tok.replace(/^!/, '').split('|')) { const p = a.split(':'); if (p[0] === 'flag' || p[0] === 'unflag') FLAGS.add(p[1].split('=')[0]); } };
for (const d of Object.values(DIALOGUES)) { for (const [c] of d.start) scan(c); for (const n of Object.values(d.nodes)) { scan(n.fx); scan(n.if); for (const c of n.c || []) { scan(c.fx); scan(c.if); scan(c.check); } } }
for (const a of Object.values(AREAS)) { for (const t of a.triggers) { scan(t.fx); scan(t.when); } for (const e of a.encounters) { scan(e.onWin); scan(e.when); } for (const c of a.containers) { scan(c.onOpen); scan(c.lockedIf); } for (const g of a.gates) scan(g.openIf); for (const x of a.exits) scan(x.fx); }

function randomState(r) {
  const s = newGame({ name: 'Fuzz', classId: r.pick(Object.keys(CLASSES)), background: r.pick(Object.keys(BACKGROUNDS)), seed: r.int(1, 1e9) });
  for (const id of Object.keys(COMPANIONS)) if (r.chance(0.6)) run(s, 'join:' + id);
  if (r.chance(0.3) && s.party.length > 2) s.party.splice(1 + r.int(0, s.party.length - 2), 1); // someone waits in reserve
  for (const f of FLAGS) if (r.chance(0.3)) s.flags[f] = true;
  for (const [id, q] of Object.entries(QUESTS)) { const k = r.next(); if (k < 0.35) continue; const stages = Object.keys(q.stages).map(Number); s.quests[id] = { stage: r.pick(stages), done: k > 0.75, outcome: null }; if (s.quests[id].done) s.quests[id].outcome = r.pick(Object.keys(q.outcomes)); }
  for (const id of Object.keys(ITEMS)) if (r.chance(0.2)) s.inv[id] = 1;
  s.gold = r.pick([0, 4, 60, 130, 400, 2000]);
  run(s, 'xp:' + r.pick([0, 120, 800, 2000, 5000]));
  for (const c of Object.values(s.chars)) autoLevel(c);
  for (const a of Object.values(AREAS)) for (const e of a.encounters) if (r.chance(0.3)) s.dead[e.id] = 1;
  s.ending = r.pick([null, 'ring', 'break', 'take']); s.finale = r.pick([null, 'compact', 'rite', 'seat']);
  return s;
}

test('dialogue fuzz: no dialogue throws or loops forever from any plausible state', () => {
  const r = makeRng(20261201); let walks = 0;
  for (let i = 0; i < 400; i++) {
    const s0 = randomState(r);
    for (const id of Object.keys(DIALOGUES)) {
      const s = structuredClone(s0); const calls = [];
      const host = { startDialogue: d => calls.push(d), startCombat: () => {}, resolveEncounter: () => {}, toast: () => {} };
      let node = resolveNode(s, id, startNode(s, id)), steps = 0;
      while (node) {
        assert.ok(++steps < 60, `${id}: more than 60 steps (loop?) at ${node}`);
        let v;
        try { v = enterNode(s, id, node, host); } catch (e) { assert.fail(`${id}.${node}: ${e.message}`); }
        if (v.choices.length) {
          const open = v.choices.filter(c => !c.disabled);
          assert.ok(open.length, `${id}.${node}: every choice is disabled (dead end)`);
          const c = steps > 25 ? open[open.length - 1] : r.pick(open);
          try { node = choose(s, id, node, c.i, host); } catch (e) { assert.fail(`${id}.${node} choice ${c.i}: ${e.message}`); }
        } else node = v.next ? resolveNode(s, id, v.next) : null;
      }
      for (const d of calls) assert.ok(DIALOGUES[d], `${id} chains to missing dialogue ${d}`);
      for (const c of Object.values(s.chars)) { derive(c); assert.ok(Number.isFinite(c.approval)); }
      assert.ok(s.gold >= 0);
      deserialize(serialize(s)); // must stay saveable
      interlude(s, 2); interlude(s, 3); if (s.finale) finale(s);
      walks++;
    }
  }
  assert.ok(walks > 10000);
});

test('scripts fuzz: triggers, loot, exits and win effects run from any plausible state', () => {
  const r = makeRng(77);
  for (let i = 0; i < 300; i++) {
    const s = randomState(r); const host = { toast: () => {} };
    for (const a of Object.values(AREAS)) {
      for (const t of a.triggers) { cond(s, t.when); if (t.fx) run(s, t.fx, host); }
      for (const e of a.encounters) { cond(s, e.when); if (e.onWin) run(s, e.onWin, host); }
      for (const c of a.containers) { cond(s, c.lockedIf); if (c.onOpen) run(s, c.onOpen, host); }
      for (const x of a.exits) if (x.fx) run(s, x.fx, host);
      for (const g of a.gates) cond(s, g.openIf);
    }
    for (const c of Object.values(s.chars)) { derive(c); pendingChoices(c); }
  }
});

test('the story can always move forward: no ending or chapter choice can be made twice', () => {
  const s = newGame({ name: 'T', classId: 'vanguard', background: 'tollhand' });
  run(s, 'flag:cantor_done quest:bell:8');
  const host = { toast: () => {}, chapter: () => {} };
  let n = resolveNode(s, 'final_choice', startNode(s, 'final_choice')), guard = 0;
  while (n && guard++ < 30) { const v = enterNode(s, 'final_choice', n, host); if (v.choices.length) { const c = v.choices.find(c => c.text.startsWith('Break')); n = choose(s, 'final_choice', n, c.i, host); } else n = v.next ? resolveNode(s, 'final_choice', v.next) : null; }
  assert.equal(s.quests.bell.outcome, 'break'); assert.equal(s.pendingChapter, 2);
  const again = enterNode(s, 'final_choice', resolveNode(s, 'final_choice', startNode(s, 'final_choice')), host);
  assert.equal(again.choices.length, 0, 'the bell cannot be decided twice');
  run(s, 'quest:still:4 quest:still:done:rite finale:rite');
  let replays = 0; host.finale = f => { replays++; assert.equal(f, 'rite'); };
  const at = resolveNode(s, 'final2', startNode(s, 'final2')), seat = enterNode(s, 'final2', at, host);
  for (const c of seat.choices) choose(s, 'final2', at, c.i, host);
  assert.equal(s.quests.still.outcome, 'rite', 'the seat cannot be decided twice'); assert.equal(s.finale, 'rite');
  assert.equal(replays, 1, 'but the ending can be read again');
});
