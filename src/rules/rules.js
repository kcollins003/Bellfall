// Core rules: the "Tollbook" system. d20 + bonus vs ascending defenses. Pure functions, no DOM.
import { CLASSES, SKILLS, ATTRS, BACKGROUNDS, ATTR_START_POINTS, ATTR_CAP } from '../data/classes.js';
import { ABILITIES } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { ENEMIES, DIFFICULTY } from '../data/enemies.js';
import { CELL, MELEE_RANGE, BASE_SPEED, XP_LEVELS, MAX_LEVEL } from './consts.js';
import { avgDice } from '../engine/rng.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const profBonus = level => 1 + Math.floor(level / 2);

// ---- characters ----
export function newChar({ id, name, classId, spend = null, background = 'tollhand', look = 'a', isHero = false }) {
  const cls = CLASSES[classId];
  const attrs = Object.fromEntries(ATTRS.map(a => [a, cls.base[a] || 0]));
  const pts = spend || cls.rec.attrs;
  let used = 0;
  for (const [a, n] of Object.entries(pts)) { attrs[a] = Math.min(ATTR_CAP, attrs[a] + n); used += n; }
  if (used > ATTR_START_POINTS) throw new Error('too many attribute points');
  return {
    id, name, classId, level: 1, attrs, talents: {}, bumps: [], background, look, isHero,
    equip: { weapon: null, offhand: null, armor: null, trinket: null, ...cls.start },
    ai: { preset: cls.ai, auto: true, dodge: true },
    approval: 0,
  };
}

export function attrTotal(char, a) {
  return char.attrs[a] + char.bumps.filter(b => b === a).length;
}

export function levelForXp(xp) {
  let l = 1;
  for (let n = 2; n <= MAX_LEVEL; n++) if (xp >= XP_LEVELS[n]) l = n;
  return l;
}

/** What level-up choices this character still owes. */
export function pendingChoices(char) {
  const cls = CLASSES[char.classId];
  const out = [];
  for (let t = 2; t <= char.level; t++) if (!char.talents[t]) out.push({ type: 'talent', tier: t, options: cls.tiers[t] });
  const bumpsOwed = (char.level >= 3 ? 1 : 0) + (char.level >= 5 ? 1 : 0) + (char.level >= 7 ? 1 : 0);
  for (let i = char.bumps.length; i < bumpsOwed; i++) out.push({ type: 'bump' });
  return out;
}

/** Fill any pending choices with the class's recommended picks (used for companions and the simulator). */
export function autoLevel(char) {
  const cls = CLASSES[char.classId];
  for (const p of pendingChoices(char)) {
    if (p.type === 'talent') char.talents[p.tier] = cls.rec.talents[p.tier];
    else char.bumps.push(cls.rec.bumps[char.bumps.length % cls.rec.bumps.length]);
  }
  return char;
}

export function respec(char) { char.talents = {}; char.bumps = []; return char; }

export function canEquip(char, item) {
  const cls = CLASSES[char.classId];
  if (!item) return false;
  if (item.type === 'weapon') return cls.weapons.includes(item.wtype);
  if (item.type === 'armor') return cls.armors.includes(item.weight);
  if (item.type === 'shield') {
    const w = ITEMS[char.equip.weapon];
    return cls.shield && (!w || w.wtype === 'blade');
  }
  return item.type === 'trinket';
}
export function slotFor(item) {
  return { weapon: 'weapon', armor: 'armor', shield: 'offhand', trinket: 'trinket' }[item.type] || null;
}

/** Which sprite variant a character should use: armor weight x weapon type. */
export function gearVariant(char) {
  const w = ITEMS[char.equip.weapon], a = ITEMS[char.equip.armor];
  return { weight: a ? a.weight : 'light', wtype: w ? w.wtype : 'blade' };
}

/** All derived numbers for a character, with a breakdown for tooltips. */
export function derive(char) {
  const cls = CLASSES[char.classId];
  const A = Object.fromEntries(ATTRS.map(a => [a, attrTotal(char, a)]));
  const prof = profBonus(char.level);
  const weapon = ITEMS[char.equip.weapon] || { dice: '1d4', wtype: 'blade', name: 'Fists' };
  const armor = ITEMS[char.equip.armor];
  const shield = ITEMS[char.equip.offhand];
  const trinket = ITEMS[char.equip.trinket];
  const mods = {}, flags = {}, bd = { acc: [], guard: [], body: [], will: [], maxHp: [], dmg: [], power: [] };
  const addMods = (m, src) => { if (!m) return; for (const [k, v] of Object.entries(m)) { mods[k] = (mods[k] || 0) + v; if (bd[k]) bd[k].push([src, v]); } };
  for (const it of [weapon, armor, shield, trinket]) if (it && it.mods) addMods(it.mods, it.name);
  const talentIds = Object.values(char.talents);
  const abilities = [...cls.kit];
  for (const id of talentIds) {
    const ab = ABILITIES[id];
    if (!ab) continue;
    if (ab.kind === 'passive') { addMods(Object.fromEntries(Object.entries(ab.mods || {}).filter(([k]) => k !== 'maxHpPct')), ab.name); Object.assign(flags, ab.flags || {}); }
    else abilities.push(id);
  }
  const prim = A[cls.primary];
  const wdmg = cls.martial ? prim : Math.floor(prim / 2);
  const st = {};
  st.acc = prof + prim + 2 + (weapon.acc || 0) + (mods.acc || 0);
  bd.acc.unshift(['Level', prof], [ATTRS.includes(cls.primary) ? cap(cls.primary) : '', prim], ['Training', 2], ...(weapon.acc ? [[weapon.name, weapon.acc]] : []));
  st.dice = weapon.dice;
  st.dmg = wdmg + (weapon.dmg || 0) + (mods.dmg || 0);
  bd.dmg.unshift([cap(cls.primary) + (cls.martial ? '' : ' (half)'), wdmg], ...(weapon.dmg ? [[weapon.name, weapon.dmg]] : []));
  st.ranged = !!weapon.range;
  st.range = weapon.range ? weapon.range * CELL : MELEE_RANGE;
  st.power = prim + prof + (mods.power || 0);
  bd.power.unshift([cap(cls.primary), prim], ['Level', prof]);
  const graceToGuard = armor ? Math.min(A.grace, armor.cap) : A.grace;
  st.guard = 10 + (armor ? armor.guard : 0) + (shield ? shield.guard : 0) + graceToGuard + (mods.guard || 0);
  bd.guard.unshift(['Base', 10], ...(armor ? [[armor.name, armor.guard]] : []), ...(shield ? [[shield.name, shield.guard]] : []), ['Grace' + (armor && A.grace > armor.cap ? ' (armor limit)' : ''), graceToGuard]);
  st.body = 10 + prof + A.vigor + Math.floor(A.might / 2) + (mods.body || 0);
  bd.body.unshift(['Base', 10], ['Level', prof], ['Vigor', A.vigor], ['Might (half)', Math.floor(A.might / 2)]);
  st.will = 10 + prof + A.presence + Math.floor(A.wits / 2) + (mods.will || 0);
  bd.will.unshift(['Base', 10], ['Level', prof], ['Presence', A.presence], ['Wits (half)', Math.floor(A.wits / 2)]);
  let hp = cls.hpBase + cls.hpPer * (char.level - 1) + A.vigor * (3 + char.level) + (mods.maxHp || 0);
  bd.maxHp.unshift([cls.name, cls.hpBase + cls.hpPer * (char.level - 1)], ['Vigor', A.vigor * (3 + char.level)]);
  for (const id of talentIds) { const ab = ABILITIES[id]; if (ab && ab.mods && ab.mods.maxHpPct) { const add = Math.round(hp * ab.mods.maxHpPct); hp += add; bd.maxHp.push([ab.name, add]); } }
  st.maxHp = hp;
  st.speed = BASE_SPEED;
  st.sight = 12 + (mods.sight || 0);
  st.init = A.grace + Math.floor(A.wits / 2);
  const skills = {};
  const bg = BACKGROUNDS[char.background] || { skills: {} };
  for (const [k, s] of Object.entries(SKILLS)) {
    const a = s.alt ? Math.max(A[s.attr], A[s.alt]) : A[s.attr];
    skills[k] = a + (cls.skills[k] || 0) + (bg.skills[k] || 0) + (mods['skill_' + k] || 0);
  }
  return { ...st, attrs: A, skills, abilities, flags, breakdown: bd, prof, weaponName: weapon.name };
}
const cap = s => s[0].toUpperCase() + s.slice(1);

// ---- enemies ----
export function enemyStats(defId, difficulty = 'normal') {
  const d = ENEMIES[defId], k = DIFFICULTY[difficulty];
  return {
    maxHp: Math.max(1, Math.round(d.hp * k.hp)), acc: d.acc + k.acc, dice: d.dice, dmg: d.dmg, dmgMult: k.dmg,
    ranged: !!d.range, range: d.range ? d.range * CELL : MELEE_RANGE + (d.r > 14 ? d.r - 12 : 0),
    power: d.power || 0, guard: d.guard, body: d.body, will: d.will, speed: d.speed, sight: 9, init: 0,
  };
}

// ---- the d20 ----
/** Chance (0..1) that d20 + acc >= def, with natural 1 always missing and natural 20 always hitting. */
export function hitChance(acc, def) {
  return clamp(21 - (def - acc), 1, 19) / 20;
}
/** Chance of a critical hit: natural 20, or beating the defense by 10 or more. */
export function critChance(acc, def) {
  return clamp(21 - (def + 10 - acc), 1, 19) / 20;
}
export function attackRoll(rng, acc, def, opts = {}) {
  const roll = rng.d(20);
  const total = roll + acc;
  const hit = roll === 20 || (roll !== 1 && total >= def);
  const crit = hit && (opts.autoCrit || roll === 20 || total >= def + 10);
  return { roll, total, acc, def, hit, crit };
}
export const CRIT_MULT = 1.5;

/** Expected damage of one basic attack against a defense (for tooltips and the simulator report). */
export function expectedBasic(st, def) {
  const hc = hitChance(st.acc, def), cc = Math.min(hc, critChance(st.acc, def));
  const avg = avgDice(st.dice) + st.dmg;
  return (hc - cc) * avg + cc * avg * CRIT_MULT;
}

// ---- party-level checks used by dialogue ----
export function bestSkill(chars, skill) {
  let best = null;
  for (const c of chars) { const v = derive(c).skills[skill]; if (!best || v > best.value) best = { value: v, char: c }; }
  return best;
}
