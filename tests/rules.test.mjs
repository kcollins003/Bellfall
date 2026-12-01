import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, rollDice, avgDice, diceRange, parseDice } from '../src/engine/rng.js';
import { hitChance, critChance, attackRoll, newChar, derive, pendingChoices, autoLevel, respec, canEquip, levelForXp, profBonus } from '../src/rules/rules.js';
import { CLASSES, ATTRS, ATTR_START_POINTS, ATTR_CAP } from '../src/data/classes.js';
import { ABILITIES, STATUSES } from '../src/data/abilities.js';
import { ITEMS, SHOPS } from '../src/data/items.js';
import { ENEMIES } from '../src/data/enemies.js';
import { XP_LEVELS, MAX_LEVEL, ROUND_TICKS } from '../src/rules/consts.js';
import { createWorld, addPartyActor, addEnemyActor, tickWorld, startCombat, addStatus, orderAbility, orderAttack, dealDamage, eff } from '../src/rules/world.js';

const openGrid = (w = 20, h = 20) => ({ w, h, walk: new Uint8Array(w * h).fill(1), opaque: new Uint8Array(w * h) });

test('rng is deterministic and restorable', () => {
  const a = makeRng(42), b = makeRng(42);
  const xs = Array.from({ length: 50 }, () => a.next());
  assert.deepEqual(xs, Array.from({ length: 50 }, () => b.next()));
  const saved = a.state; const n1 = a.next(); a.state = saved; assert.equal(a.next(), n1);
  assert.notEqual(makeRng(1).next(), makeRng(2).next());
});
test('dice parse, range and average', () => {
  assert.deepEqual(parseDice('2d6+3'), { n: 2, d: 6, b: 3 });
  assert.equal(avgDice('2d6+3'), 10);
  assert.deepEqual(diceRange('1d8'), [1, 8]);
  const r = makeRng(7);
  for (let i = 0; i < 500; i++) { const v = rollDice(r, '2d4+1'); assert.ok(v >= 3 && v <= 9); }
  assert.throws(() => parseDice('banana'));
});
test('hit chance: ascending defense, 5% floor and 95% ceiling', () => {
  assert.equal(hitChance(5, 15), 0.55);
  assert.equal(hitChance(0, 40), 0.05);
  assert.equal(hitChance(30, 10), 0.95);
  assert.ok(hitChance(6, 15) > hitChance(5, 15));
  assert.ok(critChance(5, 15) <= hitChance(5, 15));
});
test('attack roll matches hit chance empirically; natural 1 and 20', () => {
  const r = makeRng(99); let hits = 0, n = 20000;
  for (let i = 0; i < n; i++) { const a = attackRoll(r, 6, 15); if (a.hit) hits++; if (a.roll === 1) assert.equal(a.hit, false); if (a.roll === 20) assert.ok(a.hit && a.crit); }
  assert.ok(Math.abs(hits / n - hitChance(6, 15)) < 0.015);
});
test('derived stats: breakdowns add up to the totals shown', () => {
  for (const classId of Object.keys(CLASSES)) {
    const c = newChar({ id: 'x', name: 'X', classId }); c.level = MAX_LEVEL; autoLevel(c);
    const d = derive(c);
    for (const k of ['acc', 'guard', 'body', 'will', 'maxHp']) {
      const sum = d.breakdown[k].reduce((s, [, v]) => s + v, 0);
      assert.equal(sum, d[k], `${classId} ${k}`);
    }
    assert.ok(d.maxHp > 0 && d.acc > 0);
  }
});
test('no dead levels: every level 2-5 offers at least two real options, plus attribute points at 3 and 5', () => {
  for (const [id, cls] of Object.entries(CLASSES)) {
    for (let t = 2; t <= MAX_LEVEL; t++) {
      assert.ok(cls.tiers[t].length >= 2, `${id} tier ${t}`);
      for (const a of cls.tiers[t]) { assert.ok(ABILITIES[a], a); assert.ok(ABILITIES[a].desc.length > 10); }
      assert.ok(cls.tiers[t].includes(cls.rec.talents[t]));
    }
    const c = newChar({ id: 'x', name: 'X', classId: id }); c.level = MAX_LEVEL;
    const p = pendingChoices(c);
    assert.equal(p.filter(x => x.type === 'talent').length, MAX_LEVEL - 1);
    assert.equal(p.filter(x => x.type === 'bump').length, 3);
    autoLevel(c); assert.equal(pendingChoices(c).length, 0);
    respec(c); assert.equal(pendingChoices(c).length, MAX_LEVEL + 2);
  }
});
test('no trap builds: the worst legal attribute spread is at most 2 to-hit behind the best', () => {
  for (const [id, cls] of Object.entries(CLASSES)) {
    const others = ATTRS.filter(a => a !== cls.primary);
    const worst = newChar({ id: 'w', name: 'W', classId: id, spend: { [others[0]]: Math.min(ATTR_START_POINTS, ATTR_CAP - (cls.base[others[0]] || 0)) } });
    const best = newChar({ id: 'b', name: 'B', classId: id, spend: { [cls.primary]: ATTR_CAP - cls.base[cls.primary] } });
    assert.ok(derive(best).acc - derive(worst).acc <= 2, id);
  }
});
test('equipment restrictions and starting kits are legal', () => {
  for (const [id, cls] of Object.entries(CLASSES)) {
    const c = newChar({ id: 'x', name: 'X', classId: id });
    for (const [slot, item] of Object.entries(cls.start)) assert.ok(ITEMS[item], item);
    assert.ok(canEquip(c, ITEMS[c.equip.weapon]));
  }
  const ch = newChar({ id: 'c', name: 'C', classId: 'chanter' });
  assert.equal(canEquip(ch, ITEMS.toll_mail), false);
  assert.equal(canEquip(ch, ITEMS.plank_shield), false);
  for (const s of Object.values(SHOPS)) for (const i of s.stock) assert.ok(ITEMS[i], i);
});
test('every named item has a line of lore; every ability effect references real statuses/enemies', () => {
  for (const it of Object.values(ITEMS)) assert.ok(it.lore && it.lore.length > 15, it.id);
  for (const ab of Object.values(ABILITIES)) for (const fx of ab.fx || []) { if (fx.status) assert.ok(STATUSES[fx.status], ab.id); if (fx.summon) assert.ok(ENEMIES[fx.summon], ab.id); }
  for (const e of Object.values(ENEMIES)) for (const a of e.abilities || []) assert.ok(ABILITIES[a], `${e.id}:${a}`);
});
test('xp table and proficiency', () => {
  assert.equal(levelForXp(0), 1); assert.equal(levelForXp(XP_LEVELS[2]), 2); assert.equal(levelForXp(99999), MAX_LEVEL);
  assert.equal(profBonus(1), 1); assert.equal(profBonus(5), 3);
});
test('combat: one action per round, stun interrupts a cast, statuses modify defenses', () => {
  const w = createWorld(openGrid(), makeRng(5));
  const hero = addPartyActor(w, newChar({ id: 'hero', name: 'H', classId: 'vanguard', isHero: true }), 100, 100);
  hero.ai.preset = 'manual';
  const foe = addEnemyActor(w, 'hushling', 130, 100, 'e1'); foe.hp = foe.maxHp = 9999;
  startCombat(w, 'e1');
  hero.readyAt = 0; foe.readyAt = 0;
  orderAttack(w, hero, foe.id);
  let attacks = 0;
  for (let i = 0; i < ROUND_TICKS * 4; i++) { tickWorld(w); attacks += w.events.filter(e => e.type === 'attack' && e.src === 'hero').length; w.events.length = 0; }
  assert.ok(attacks >= 3 && attacks <= 4, 'attacks in 4 rounds: ' + attacks);
  // interrupt
  foe.cast = { ability: 'e_slam', targetId: foe.id, x: foe.x, y: foe.y, left: 10, total: 16 };
  addStatus(w, foe, 'stun', 1, { src: 'hero' });
  assert.equal(foe.cast, null);
  const g0 = eff(hero, 'guard'); addStatus(w, hero, 'guardUp', 2); assert.equal(eff(hero, 'guard'), g0 + 2);
});
test('combat: downed party members get back up after a win; undying triggers once', () => {
  const w = createWorld(openGrid(), makeRng(5));
  const c = newChar({ id: 'hero', name: 'H', classId: 'vanguard', isHero: true }); c.level = 4; c.talents = { 2: 'v_bulwark', 3: 'v_punish', 4: 'v_undying' };
  const hero = addPartyActor(w, c, 100, 100);
  const foe = addEnemyActor(w, 'hushling', 400, 400, 'e1');
  startCombat(w, 'e1');
  dealDamage(w, foe, hero, 9999); assert.equal(hero.hp, 1); assert.equal(hero.downed, false);
  dealDamage(w, foe, hero, 9999); assert.equal(hero.downed, true);
  const w2 = createWorld(openGrid(), makeRng(5));
  const a = addPartyActor(w2, newChar({ id: 'hero', name: 'H', classId: 'vanguard', isHero: true }), 100, 100);
  const b = addPartyActor(w2, newChar({ id: 'b', name: 'B', classId: 'mender' }), 120, 100);
  const f2 = addEnemyActor(w2, 'hushling', 140, 100, 'e1');
  startCombat(w2, 'e1'); dealDamage(w2, f2, b, 9999); assert.ok(b.downed);
  for (let i = 0; i < 800 && w2.inCombat; i++) tickWorld(w2);
  assert.equal(w2.inCombat, false); assert.equal(b.downed, false); assert.ok(b.hp > 0);
});
