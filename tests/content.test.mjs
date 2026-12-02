import test from 'node:test';
import assert from 'node:assert/strict';
import { AREAS } from '../src/data/areas/index.js';
import { DIALOGUES, SPEAKERS } from '../src/data/dialogue/index.js';
import { QUESTS, WORLD_MAP } from '../src/data/quests.js';
import { BANTER } from '../src/data/banter.js';
import { ITEMS } from '../src/data/items.js';
import { COMPANIONS } from '../src/data/companions.js';
import { epilogue, interlude, finale } from '../src/data/endings.js';
import { buildArea, setGate, gateCells } from '../src/game/areabuild.js';
import { flood, walkable } from '../src/rules/path.js';
import { test as cond, run, tokens, COND_KEYS, FX_KEYS, describeCheck } from '../src/game/script.js';
import { newGame, joinParty, addItem, equip, serialize, deserialize, addXp, countItem } from '../src/game/state.js';
import fs from 'node:fs';

const allFx = [], allCond = [];
for (const [id, d] of Object.entries(DIALOGUES)) {
  for (const [c] of d.start) allCond.push([`${id}.start`, c]);
  for (const [nid, n] of Object.entries(d.nodes)) {
    if (n.fx) allFx.push([`${id}.${nid}`, n.fx]); if (n.if) allCond.push([`${id}.${nid}`, n.if]);
    for (const c of n.c || []) { if (c.fx) allFx.push([`${id}.${nid}`, c.fx]); if (c.if) allCond.push([`${id}.${nid}`, c.if]); if (c.check) allCond.push([`${id}.${nid}`, c.check]); }
  }
}
for (const a of Object.values(AREAS)) {
  for (const t of a.triggers) { if (t.fx) allFx.push([t.id, t.fx]); if (t.when) allCond.push([t.id, t.when]); }
  for (const e of a.encounters) { if (e.onWin) allFx.push([e.id, e.onWin]); if (e.when) allCond.push([e.id, e.when]); }
  for (const c of a.containers) { if (c.onOpen) allFx.push([c.id, c.onOpen]); if (c.lockedIf) allCond.push([c.id, c.lockedIf]); }
  for (const x of a.exits) if (x.fx) allFx.push([x.id, x.fx]);
  for (const g of a.gates) allCond.push([g.id, g.openIf]);
  for (const n of [...a.npcs, ...a.interactables]) for (const k of ['hideIf', 'showIf']) if (n[k]) allCond.push([n.id, n[k]]);
}
for (const b of Object.values(BANTER)) if (b.when) allCond.push([b.id, b.when]);

test('dialogue graphs: every link, speaker, start node resolves', () => {
  for (const [id, d] of Object.entries(DIALOGUES)) {
    assert.ok(d.start.length && d.start[d.start.length - 1][0] === '' || d.start.length, id);
    for (const [, n] of d.start) assert.ok(d.nodes[n], `${id}: start -> ${n}`);
    for (const [nid, n] of Object.entries(d.nodes)) {
      assert.ok(SPEAKERS[n.s], `${id}.${nid}: speaker ${n.s}`);
      assert.ok(n.t && n.t.length <= 640, `${id}.${nid}: text length ${n.t && n.t.length}`);
      for (const k of ['to', 'else']) if (n[k]) assert.ok(d.nodes[n[k]], `${id}.${nid}: ${k} -> ${n[k]}`);
      for (const c of n.c || []) if (c.to) assert.ok(d.nodes[c.to], `${id}.${nid}: choice -> ${c.to}`);
      if (n.c) assert.ok(n.c.some(c => !c.check && !c.if), `${id}.${nid}: needs one always-available choice`);
    }
  }
});
test('scripts: every condition and effect token is valid and references real things', () => {
  const s = newGame({ name: 'T', classId: 'shade', background: 'fenwalker' });
  for (const [where, c] of allCond) for (const tok of tokens(c)) for (const a of tok.replace(/^!/, '').split('|')) {
    const p = a.split(':'); assert.ok(COND_KEYS.includes(p[0]), `${where}: ${a}`);
    if (p[0] === 'has') assert.ok(ITEMS[p[1]], `${where}: ${a}`);
    if (['quest', 'stage', 'done', 'started'].includes(p[0])) assert.ok(QUESTS[p[1]], `${where}: ${a}`);
    if (p[0] === 'done' && p[2]) assert.ok(QUESTS[p[1]].outcomes[p[2]], `${where}: ${a}`);
    if (p[0] === 'party') assert.ok(COMPANIONS[p[1]], `${where}: ${a}`);
    cond(s, a);
  }
  const encs = new Set(Object.values(AREAS).flatMap(a => a.encounters.map(e => e.id)));
  for (const [where, fx] of allFx) for (const tok of tokens(fx)) {
    const p = tok.split(':'); assert.ok(FX_KEYS.includes(p[0]), `${where}: ${tok}`);
    if (p[0] === 'give' || p[0] === 'take') assert.ok(ITEMS[p[1]], `${where}: ${tok}`);
    if (p[0] === 'quest') { assert.ok(QUESTS[p[1]], `${where}: ${tok}`); if (p[2] === 'done') assert.ok(QUESTS[p[1]].outcomes[p[3]], `${where}: ${tok}`); else if (p[2] && p[2] !== 'start') assert.ok(QUESTS[p[1]].stages[p[2]], `${where}: ${tok}`); }
    if (p[0] === 'combat' || p[0] === 'resolve') assert.ok(encs.has(p[1]), `${where}: ${tok}`);
    if (p[0] === 'dialogue') assert.ok(DIALOGUES[p[1]], `${where}: ${tok}`);
    if (p[0] === 'banter') assert.ok(BANTER[p[1]], `${where}: ${tok}`);
    if (p[0] === 'join' || p[0] === 'approve') assert.ok(COMPANIONS[p[1]], `${where}: ${tok}`);
    if (p[0] === 'goto') assert.ok(AREAS[p[1]].entries[p[2]], `${where}: ${tok}`);
  }
});
test('areas: everything the player must reach is reachable; gates really block', () => {
  for (const area of Object.values(AREAS)) {
    const b = buildArea(area), g = b.grid;
    for (const gate of area.gates) setGate(g, gate, true);
    const [ex, ey] = Object.values(area.entries)[0];
    const seen = flood(g, ex, ey);
    const reach = (x, y, what) => { let ok = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (seen[(y + dy) * g.w + x + dx]) ok = true; assert.ok(ok, `${area.id}: ${what} at ${x},${y} unreachable`); };
    for (const [k, [x, y]] of Object.entries(area.entries)) { assert.ok(walkable(g, x, y), `${area.id}: entry ${k} blocked`); reach(x, y, 'entry ' + k); }
    for (const n of [...area.npcs, ...area.interactables, ...area.containers]) reach(n.x, n.y, n.id);
    for (const e of area.exits) reach(e.x + (e.w >> 1), e.y + (e.h >> 1), 'exit ' + e.id);
    for (const t of area.triggers) reach(t.x, t.y, 'trigger ' + t.id);
    for (const e of area.encounters) { for (const en of e.enemies) assert.ok(seen[en.y * g.w + en.x], `${area.id}: enemy ${en.def} of ${e.id} at ${en.x},${en.y} not on reachable floor`); assert.ok(seen[e.partyStart[1] * g.w + e.partyStart[0]], e.id + ' partyStart'); }
    for (const q of Object.values(QUESTS)) for (const st of Object.values(q.stages)) if (st.marker && st.marker.area === area.id) {
      if (st.marker.ref) assert.ok([...area.npcs, ...area.interactables, ...area.exits].some(n => n.id === st.marker.ref || n.id === st.marker.alt), `${q.id} marker ref ${st.marker.ref}`);
    }
  }
  // closed gates must separate: Brinemoor exit, Fenward east bank, the reliquary and the vault
  const sep = (areaId, from, to) => { const area = AREAS[areaId], b = buildArea(area); for (const gate of area.gates) setGate(b.grid, gate, false); const s = flood(b.grid, from[0], from[1]); assert.ok(!s[to[1] * b.grid.w + to[0]], `${areaId}: gates do not block ${from} -> ${to}`); };
  sep('brinemoor', [3, 15], [46, 15]); sep('fenward', [2, 16], [60, 16]); sep('foundry', [24, 61], [4, 35]); sep('foundry', [24, 61], [24, 5]); sep('reedmere', [13, 26], [46, 15]); sep('undercroft', [24, 30], [24, 3]);
});
test('world map nodes point at real areas and entries', () => {
  for (const [id, n] of Object.entries(WORLD_MAP.nodes)) { assert.ok(AREAS[id]); assert.ok(AREAS[id].entries[n.entry]); }
  // With every place unlocked, no two labels may overlap or leave the map, even on a 568x320 phone
  // (map box about 492x205 CSS px; a label is about 20 + 7.6 px per character wide, at least 92, and 50 tall).
  const bw = 492, bh = bw * WORLD_MAP.h / WORLD_MAP.w, boxes = Object.entries(WORLD_MAP.nodes).map(([id, n]) => { const w = Math.max(92, 20 + 7.6 * n.name.length), cx = n.x / WORLD_MAP.w * bw, cy = n.y / WORLD_MAP.h * bh; return { id, l: cx - w / 2, r: cx + w / 2, t: cy - 25, b: cy + 25 }; });
  for (const a of boxes) {
    assert.ok(a.l >= 0 && a.r <= bw && a.t >= 0 && a.b <= bh, `world map label for ${a.id} leaves the map`);
    for (const b of boxes) if (a.id < b.id) assert.ok(a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t, `world map labels for ${a.id} and ${b.id} overlap on a small phone`);
  }
});
test('asset manifest covers every sprite and icon the data refers to', () => {
  const m = JSON.parse(fs.readFileSync(new URL('../assets/manifest.json', import.meta.url)));
  const ids = new Set(m.assets.map(a => a.id));
  for (const a of m.assets) { assert.ok(a.w > 0 && a.h > 0 && a.file && a.desc, a.id); assert.ok(fs.existsSync(new URL('../' + a.file, import.meta.url)), a.file); }
  for (const area of Object.values(AREAS)) {
    for (const c of area.chunks) assert.ok(ids.has(c.asset), c.asset);
    for (const n of [...area.npcs, ...area.interactables, ...area.containers, ...area.gates]) assert.ok(ids.has(n.sprite), `${n.id}: ${n.sprite}`);
  }
  for (const it of Object.keys(ITEMS)) assert.ok(ids.has('ic.it.' + it));
  for (const sp of Object.values(SPEAKERS)) if (sp.port) assert.ok(ids.has(sp.port), sp.port);
});
test('state: join, equip swap, xp levels, save round-trip', () => {
  const s = newGame({ name: 'Tess', classId: 'vanguard', background: 'tollhand', seed: 5 });
  run(s, 'join:odo join:sable join:ilse gold:+100 quest:bell:1 flag:x');
  assert.equal(s.party.length, 4); run(s, 'join:veyra'); assert.equal(s.party.length, 4); assert.ok(s.chars.veyra); assert.equal(s.gold, 125);
  addItem(s, 'reckoner'); assert.ok(equip(s, 'hero', 'reckoner')); assert.equal(s.chars.hero.equip.weapon, 'reckoner'); assert.equal(countItem(s, 'militia_blade'), 1);
  addItem(s, 'fork'); assert.equal(equip(s, 'hero', 'fork'), false);
  const up = addXp(s, 100); assert.ok(up.includes('hero')); assert.equal(s.chars.odo.level, 2);
  const s2 = deserialize(serialize(s)); assert.deepEqual(s2, s);
  assert.throws(() => deserialize('{"v":99}'));
  assert.ok(describeCheck(s, 'skill:persuade:3').label.includes('Persuade'));
});
test('every ending combination produces an epilogue', () => {
  for (const end of ['ring', 'break', 'take']) {
    const s = newGame({ name: 'T', classId: 'mender', background: 'ringer' });
    run(s, 'join:odo join:sable join:ilse'); s.ending = end;
    const e = epilogue(s); assert.ok(e.length >= 5); for (const sl of e) assert.ok(sl.text.length > 40);
    assert.ok(interlude(s, 2).length >= 5); assert.ok(interlude(s, 3).length === 1);
    for (const fin of ['compact', 'rite', 'seat']) { s.finale = fin; run(s, 'join:veyra'); const f = finale(s); assert.ok(f.length >= 6, fin); for (const sl of f) assert.ok(sl.text.trim().length > 40, fin + ':' + sl.title); }
  }
});

test('every picture a story slide names exists', () => {
  const src = fs.readFileSync(new URL('../src/data/endings.js', import.meta.url), 'utf8'), ids = new Set(JSON.parse(fs.readFileSync(new URL('../assets/manifest.json', import.meta.url))).assets.map(a => a.id));
  const named = [...src.matchAll(/art: '([^']+)'/g)].map(m => m[1]);
  assert.ok(named.length >= 12, 'slides should name their pictures');
  for (const id of named) assert.ok(ids.has(id), `a slide names the picture "${id}", which is not in the manifest`);
});
