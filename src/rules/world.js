// The world simulation: actors on a grid, advanced in fixed ticks. Deterministic given a seeded RNG.
// Combat is resolved in rounds under the hood: every actor may start exactly one action per ROUND_TICKS.
// The same code runs in the browser and in the headless simulator (tools/sim.mjs).
import { ROUND_TICKS, CELL, BASIC_WINDUP } from './consts.js';
import { ABILITIES, STATUSES } from '../data/abilities.js';
import { ENEMIES } from '../data/enemies.js';
import { attackRoll, enemyStats, CRIT_MULT, derive } from './rules.js';
import { rollDice } from '../engine/rng.js';
import { findPath, walkablePx, los, nearestWalkable, cellOf } from './path.js';
import { think } from './ai.js';

export const LAPSE_ROUNDS = 12;
export const BASIC = { id: 'basic', name: 'Attack', kind: 'active', target: 'enemy', range: 'weapon', cast: BASIC_WINDUP, cd: 0, attack: { vs: 'guard' }, fx: [{ dmg: 'weapon', mult: 1 }] };
export const abilityOf = id => (id === 'basic' ? BASIC : ABILITIES[id]);

export function createWorld(grid, rng, opts = {}) {
  return { grid, rng, tick: 0, lastHostile: 0, lapsed: false, actors: [], byId: {}, events: [], inCombat: false, difficulty: opts.difficulty || 'normal', collect: opts.collect !== false, nextId: 1, over: null, gates: [] };
}
const emit = (w, e) => { if (w.collect) w.events.push(e); };

function baseActor(w, o) {
  const a = {
    id: o.id ?? ('a' + w.nextId++), team: 'enemy', name: '?', x: 0, y: 0, px: 0, py: 0, r: 12,
    hp: 1, maxHp: 1, st: null, flags: {}, abilities: [], cds: {}, statuses: [],
    intent: null, manual: false, cast: null, readyAt: 0, path: null, pathGoal: null, repathAt: 0, targetId: null,
    ai: { preset: 'striker', auto: true, dodge: false }, alive: true, downed: false, facing: 1, moving: false,
    active: false, encId: null, aggroR: 0, crescendo: 0, usedUndying: false, phasesDone: {}, ccResist: 1, lastHitBy: null, dodge: null,
    ...o,
  };
  a.px = a.x; a.py = a.y; a.phase = w.actors.length % 4;
  w.actors.push(a); w.byId[a.id] = a;
  return a;
}
export function addPartyActor(w, char, x, y) {
  const d = derive(char);
  return baseActor(w, {
    id: char.id, team: 'party', name: char.name, charId: char.id, classId: char.classId, x, y, r: 12,
    hp: d.maxHp, maxHp: d.maxHp, st: d, flags: d.flags, abilities: d.abilities, ai: { ...char.ai }, isHero: !!char.isHero, active: true,
  });
}
/** Re-derive a party actor's stats after gear / level changes, keeping its health fraction. */
export function refreshPartyActor(a, char) {
  const d = derive(char), f = a.maxHp ? a.hp / a.maxHp : 1;
  a.st = d; a.flags = d.flags; a.abilities = d.abilities; a.maxHp = d.maxHp; a.hp = Math.max(a.downed ? 0 : 1, Math.round(d.maxHp * f)); a.ai = { ...char.ai }; a.name = char.name;
}
export function addEnemyActor(w, defId, x, y, encId, extra = {}) {
  const d = ENEMIES[defId], st = enemyStats(defId, w.difficulty);
  return baseActor(w, {
    team: 'enemy', name: d.name, defId, x, y, r: d.r || 12, hp: st.maxHp, maxHp: st.maxHp, st, abilities: d.abilities || [],
    encId, home: { x, y }, aggroR: (extra.aggro ?? 6) * CELL, ccResist: d.ccResist ?? 1, boss: !!d.boss, ai: { preset: d.range ? 'ranged' : 'melee', auto: true, dodge: false }, ...extra,
  });
}

// ---- queries ----
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const foesOf = (w, a) => w.actors.filter(o => o.team !== a.team && o.alive && !o.downed && (o.team === 'party' || o.active));
export const alliesOf = (w, a) => w.actors.filter(o => o.team === a.team && o.alive && (o.team === 'party' || o.active));
export function hasFlag(a, f) { for (const s of a.statuses) if (STATUSES[s.id][f]) return true; return false; }
export function getStatus(a, id) { return a.statuses.find(s => s.id === id); }
export function eff(a, key) {
  let v = a.st[key] || 0;
  for (const s of a.statuses) { const m = STATUSES[s.id].mods; if (m && m[key]) v += m[key]; }
  return v;
}
export function powerOf(a) { return (a.st.power || 0) + (a.flags.crescendo ? Math.min(5, a.crescendo) : 0); }
export function rangeOf(a, ab) { return ab.range === 'weapon' || ab.range == null ? a.st.range : ab.range * CELL; }
export function cdTicks(a, ab) { return ab.cd ? Math.max(1, ab.cd - (a.flags.cdr || 0)) * ROUND_TICKS : 0; }
export function isFlanked(t, a) { return (t.targetId != null && t.targetId !== a.id) || hasFlag(t, 'noAct'); }
export function attackBonus(a, t) { return eff(a, 'acc') + (a.flags.flankAcc && t.targetId != null && t.targetId !== a.id ? a.flags.flankAcc : 0); }
export function validTarget(w, a, ab, t) {
  if (!t || !t.alive) return false;
  if (ab.target === 'downed') return t.downed && t.team === a.team;
  if (t.downed) return false;
  if (ab.target === 'enemy') return t.team !== a.team && !(a.team === 'enemy' && hasFlag(t, 'untargetable'));
  if (ab.target === 'ally') return t.team === a.team;
  return true;
}

// ---- orders (used by both the player and the AI) ----
function cancelCast(w, a) { if (a.cast) { a.cast = null; a.readyAt = Math.min(a.readyAt, w.tick); } }
export function orderMove(w, a, x, y, manual = true) {
  if (a.downed || !a.alive) return;
  cancelCast(w, a);
  a.intent = { type: 'move', x, y }; a.manual = manual; a.targetId = null; a.dodge = null;
  a.path = findPath(w.grid, a.x, a.y, x, y); a.pathGoal = { x, y };
  if (!a.path) { a.intent = null; a.manual = false; }
}
export function orderAttack(w, a, targetId, manual = true) {
  if (a.downed || !a.alive) return;
  if (a.cast && a.cast.targetId === targetId && a.cast.ability === 'basic') return;
  cancelCast(w, a);
  a.intent = { type: 'attack', targetId }; a.manual = manual; a.targetId = targetId; a.path = null;
  const t = w.byId[targetId];
  if (t && t.team === 'enemy' && !t.active) startCombat(w, t.encId);
}
export function orderAbility(w, a, abilityId, targetId, manual = true) {
  if (a.downed || !a.alive) return false;
  const ab = ABILITIES[abilityId];
  if (!ab || (a.cds[abilityId] || 0) > 0 || hasFlag(a, 'noAbility')) return false;
  cancelCast(w, a);
  a.intent = { type: 'ability', ability: abilityId, targetId: ab.target === 'self' ? a.id : targetId }; a.manual = manual; a.path = null;
  const t = w.byId[targetId];
  if (ab.target === 'enemy') { a.targetId = targetId; if (t && t.team === 'enemy' && !t.active) startCombat(w, t.encId); }
  return true;
}

// ---- combat start / end ----
export function startCombat(w, encId) {
  let any = false;
  for (const a of w.actors) if (a.team === 'enemy' && a.alive && !a.active && (encId == null || a.encId === encId)) { a.active = true; a.calm = false; a.intent = null; a.path = null; any = true; }
  if (!any) return;
  if (!w.inCombat) {
    w.inCombat = true; w.combatStart = w.tick; w.lastHostile = w.tick;
    for (const a of w.actors) {
      if (!a.alive) continue;
      const init = w.rng.d(20) + (a.st.init || 0);
      a.readyAt = w.tick + Math.max(0, Math.round((22 - Math.min(22, init)) * 0.8));
      a.usedUndying = false; a.crescendo = 0;
      if (a.team === 'party') { a.manual = false; a.intent = null; a.path = null; }
    }
    emit(w, { type: 'combat_start', encId });
  } else {
    for (const a of w.actors) if (a.team === 'enemy' && a.encId === encId) a.readyAt = w.tick + w.rng.int(3, 15);
    emit(w, { type: 'reinforce', encId });
  }
}
function checkCombatEnd(w) {
  if (!w.inCombat) return;
  const party = w.actors.filter(a => a.team === 'party');
  if (party.every(a => a.downed)) { w.inCombat = false; w.over = 'wipe'; emit(w, { type: 'wipe' }); return; }
  if (w.actors.some(a => a.team === 'enemy' && a.active && a.alive)) {
    // Nobody has landed a blow for a long time (the sides cannot reach each other, or the party withdrew): break off.
    if (w.tick - w.lastHostile > LAPSE_ROUNDS * ROUND_TICKS) {
      w.inCombat = false; w.lapsed = true;
      for (const a of w.actors) {
        if (a.team === 'enemy' && a.active) {
          if (a.summoned) { a.alive = false; a.removed = true; a.active = false; continue; }
          if (!a.alive) continue;
          a.active = false; a.hp = a.maxHp; a.statuses = []; a.cast = null; a.cds = {}; a.targetId = null; a.phasesDone = {}; a.calm = true; a.calmUntil = w.tick + 40;
          a.intent = null; if (a.home) orderMove(w, a, a.home.x, a.home.y, false);
        } else if (a.team === 'party') {
          if (a.downed) { a.downed = false; a.hp = Math.max(1, Math.round(a.maxHp * 0.25)); emit(w, { type: 'revive', id: a.id }); }
          a.statuses = []; a.cds = {}; a.cast = null; a.dodge = null; a.crescendo = 0; a.targetId = null; a.manual = false;
          if (a.intent && a.intent.type !== 'move') a.intent = null;
        }
      }
      emit(w, { type: 'combat_lapse' });
    }
    return;
  }
  w.inCombat = false;
  const encs = [...new Set(w.actors.filter(a => a.team === 'enemy' && a.active && a.encId).map(a => a.encId))]
    .filter(id => !w.actors.some(a => a.encId === id && a.alive));
  for (const a of party) {
    if (a.downed) { a.downed = false; a.hp = Math.max(1, Math.round(a.maxHp * 0.25)); emit(w, { type: 'revive', id: a.id }); }
    a.statuses = []; a.cds = {}; a.cast = null; a.dodge = null; a.crescendo = 0; a.targetId = null;
    if (a.intent && a.intent.type !== 'move') { a.intent = null; a.manual = false; }
  }
  emit(w, { type: 'combat_end', encIds: encs, ticks: w.tick - w.combatStart });
}

// ---- statuses, damage, healing ----
export function addStatus(w, t, id, rounds, o = {}) {
  const def = STATUSES[id];
  let ticks = Math.round(rounds * ROUND_TICKS * (def.bad && (def.noAct || def.forced) ? t.ccResist : 1));
  if (ticks <= 0) return;
  let s = getStatus(t, id);
  if (s) { s.ticks = Math.max(s.ticks, ticks); s.power = Math.max(s.power || 0, o.power || 0); if (o.src) s.src = o.src; if (o.dot) s.dot = o.dot; }
  else { s = { id, ticks, age: 0, power: o.power || 0, src: o.src || null, dot: o.dot || null }; t.statuses.push(s); }
  emit(w, { type: 'status', id: t.id, status: id, src: o.src });
  if (def.noAct && t.cast) { emit(w, { type: 'interrupt', id: t.id, ability: t.cast.ability }); t.cast = null; }
  if (def.forced && t.team === 'enemy') { t.targetId = o.src; t.intent = { type: 'attack', targetId: o.src }; }
}
function tickStatuses(w, a) {
  for (let i = a.statuses.length - 1; i >= 0; i--) {
    const s = a.statuses[i];
    if (!s) continue;
    s.ticks--; s.age++;
    if (s.dot && s.age % ROUND_TICKS === 0 && a.alive && !a.downed) {
      dealDamage(w, w.byId[s.src] || a, a, rollDice(w.rng, s.dot) + (s.power || 0), { dot: s.id });
      if (!a.alive || a.downed) return;
    }
    if (s.ticks <= 0) { a.statuses.splice(a.statuses.indexOf(s), 1); emit(w, { type: 'status_end', id: a.id, status: s.id }); }
  }
}
export function dealDamage(w, src, t, amount, info = {}) {
  if (!t.alive || t.downed) return 0;
  let amt = amount * (src.st && src.st.dmgMult && src !== t ? src.st.dmgMult : 1);
  for (const s of t.statuses) if (STATUSES[s.id].dmgTaken) amt *= STATUSES[s.id].dmgTaken;
  if (src.flags && src.flags.execute && t.hp / t.maxHp < 0.3) amt *= 1.5;
  amt = Math.max(1, Math.round(amt));
  let absorbed = 0;
  const sh = getStatus(t, 'shield');
  if (sh) { absorbed = Math.min(sh.power, amt); sh.power -= absorbed; amt -= absorbed; if (sh.power <= 0) t.statuses.splice(t.statuses.indexOf(sh), 1); }
  t.hp -= amt;
  if (src !== t) t.lastHitBy = src.id;
  if (src.team !== t.team) w.lastHostile = w.tick;
  for (let i = t.statuses.length - 1; i >= 0; i--) if (STATUSES[t.statuses[i].id].breakOnDamage && amt > 0) t.statuses.splice(i, 1);
  emit(w, { type: 'damage', src: src.id, id: t.id, amount: amt, absorbed, crit: !!info.crit, dot: info.dot, ability: info.ability });
  if (t.team === 'enemy' && !t.active) startCombat(w, t.encId);
  if (t.hp <= 0) {
    if (t.flags.undying && !t.usedUndying) { t.usedUndying = true; t.hp = 1; emit(w, { type: 'log', text: `${t.name} is Unbroken and stays standing!` }); return amt; }
    t.hp = 0; t.cast = null; t.intent = null; t.statuses = []; t.path = null; t.dodge = null;
    if (t.team === 'party') { t.downed = true; emit(w, { type: 'down', id: t.id, src: src.id }); }
    else { t.alive = false; emit(w, { type: 'death', id: t.id, src: src.id }); }
  }
  return amt;
}
export function heal(w, src, t, amount) {
  if (!t.alive || t.downed) return 0;
  const amt = Math.min(t.maxHp - t.hp, Math.max(0, Math.round(amount)));
  t.hp += amt;
  emit(w, { type: 'heal', src: src.id, id: t.id, amount: amt });
  if (src.flags.radiance && amt > 0 && src !== t) {
    let best = null, bd = 6 * CELL;
    for (const f of foesOf(w, src)) { const d = dist(f, t); if (d < bd) { bd = d; best = f; } }
    if (best) dealDamage(w, src, best, amt / 2, { ability: 'm_radiance' });
  }
  return amt;
}

// ---- casting ----
function startCast(w, a, ab, t) {
  a.cast = { ability: ab.id, targetId: t ? t.id : a.id, x: t ? t.x : a.x, y: t ? t.y : a.y, left: Math.max(1, ab.cast || 1), total: Math.max(1, ab.cast || 1) };
  a.readyAt = w.tick + ROUND_TICKS;
  a.path = null;
  if (t && t !== a) a.facing = t.x >= a.x ? 1 : -1;
  if (ab.ai && ab.ai.use === 'phase' && ENEMIES[a.defId]) {
    const ph = ENEMIES[a.defId].phases || [];
    for (let i = 0; i < ph.length; i++) if (ph[i].ability === ab.id && !a.phasesDone[i] && a.hp / a.maxHp < ph[i].below) { a.phasesDone[i] = true; break; }
  }
  emit(w, { type: 'cast', id: a.id, ability: ab.id, targetId: a.cast.targetId, ticks: a.cast.total });
}
function resolveCast(w, a, c) {
  const ab = abilityOf(c.ability);
  const isBasic = ab === BASIC;
  if (!isBasic) {
    if (!(ab.ai && ab.ai.use === 'phase')) a.cds[ab.id] = cdTicks(a, ab);
    a.crescendo++;
  }
  // gather targets
  let targets;
  if (ab.area) {
    const cx = ab.area.at === 'self' ? a.x : c.x, cy = ab.area.at === 'self' ? a.y : c.y;
    const side = ab.affects === 'allies' ? alliesOf(w, a).filter(o => !o.downed) : foesOf(w, a);
    targets = side.filter(o => Math.hypot(o.x - cx, o.y - cy) <= ab.area.r * CELL + o.r * 0.5);
    emit(w, { type: 'area', src: a.id, ability: ab.id, x: cx, y: cy, r: ab.area.r * CELL, side: ab.affects || 'enemies' });
  } else if (ab.target === 'self') targets = [a];
  else {
    const t = w.byId[c.targetId];
    if (!validTarget(w, a, ab, t)) targets = [];
    else if (ab.target === 'enemy' && dist(a, t) > rangeOf(a, ab) * 1.35 + 20) { emit(w, { type: 'attack', src: a.id, id: t.id, ability: ab.id, out: true }); targets = []; }
    else targets = [t];
  }
  if (!isBasic) emit(w, { type: 'ability', src: a.id, ability: ab.id, n: targets.length });
  const hidden = getStatus(a, 'hidden');
  const autoCrit = !!(hidden && ab.attack);
  if (autoCrit) a.statuses.splice(a.statuses.indexOf(hidden), 1);
  for (const t of targets) {
    for (let h = 0; h < (ab.hits || 1); h++) {
      if (!t.alive || (t.downed && ab.target !== 'downed')) break;
      let res = { hit: true, crit: false };
      if (ab.attack) {
        const acc = attackBonus(a, t) + (ab.attack.acc || 0), def = eff(t, ab.attack.vs);
        res = attackRoll(w.rng, acc, def, { autoCrit });
        emit(w, { type: 'attack', src: a.id, id: t.id, ability: ab.id, vs: ab.attack.vs, ...res });
      }
      for (const fx of ab.fx) { if (fx.to !== 'self') applyFx(w, a, t, ab, fx, res); }
    }
  }
  for (const fx of ab.fx) if (fx.to === 'self') applyFx(w, a, a, ab, fx, { hit: true, crit: false });
  // follow-through: after an ability, go back to attacking (or let the AI pick again)
  if (a.intent && a.intent.type === 'ability' && a.intent.ability === ab.id) {
    const t = w.byId[c.targetId];
    a.intent = ab.target === 'enemy' && t && t.alive ? { type: 'attack', targetId: t.id } : null;
    a.manual = false;
  }
}
function applyFx(w, a, t, ab, fx, res) {
  if (fx.dmg) {
    if (!res.hit && !ab.half) return;
    let amt = fx.dmg === 'weapon' ? rollDice(w.rng, a.st.dice) + a.st.dmg : rollDice(w.rng, fx.dmg) + (fx.power ? powerOf(a) : 0);
    let mult = fx.mult || 1;
    if (fx.flanked && isFlanked(t, a)) mult = fx.flanked;
    amt *= mult;
    if (res.crit) amt *= CRIT_MULT;
    if (!res.hit) amt *= 0.5;
    dealDamage(w, a, t, amt, { crit: res.crit, ability: ab.id });
  } else if (fx.status) {
    if (!res.hit && fx.to !== 'self') return;
    if (!t.alive || t.downed) return;
    const o = { src: a.id };
    if (fx.dot) { o.dot = fx.dot; o.power = fx.dotPower ? Math.floor(powerOf(a) / 2) : 0; }
    if (fx.shield) o.power = fx.shield + (fx.shieldPower || 0) * powerOf(a);
    addStatus(w, t, fx.status, fx.rounds, o);
  } else if (fx.heal) heal(w, a, t, rollDice(w.rng, fx.heal) + (fx.power ? powerOf(a) : 0));
  else if (fx.healPct) heal(w, a, t, t.maxHp * fx.healPct);
  else if (fx.cleanse) t.statuses = t.statuses.filter(s => !STATUSES[s.id].bad);
  else if (fx.revivePct) { if (t.downed) { t.downed = false; t.hp = Math.max(1, Math.round(t.maxHp * fx.revivePct)); t.readyAt = w.tick + 10; emit(w, { type: 'revive', id: t.id, src: a.id }); } }
  else if (fx.summon) {
    for (let i = 0; i < fx.n; i++) {
      const ang = (i / fx.n) * Math.PI * 2 + w.rng.next() * 6, rr = 60;
      let x = a.x + Math.cos(ang) * rr, y = a.y + Math.sin(ang) * rr;
      if (!walkablePx(w.grid, x, y)) { x = a.x; y = a.y; }
      const s = addEnemyActor(w, fx.summon, x, y, a.encId, { active: true, summoned: true });
      s.readyAt = w.tick + 12;
      emit(w, { type: 'summon', id: s.id, src: a.id });
    }
  }
}

// ---- movement ----
function stepToward(w, a, x, y, speed) {
  const dx = x - a.x, dy = y - a.y, d = Math.hypot(dx, dy);
  if (d < 0.01) return true;
  const s = Math.min(speed, d);
  const nx = a.x + dx / d * s, ny = a.y + dy / d * s;
  if (walkablePx(w.grid, nx, ny)) { a.x = nx; a.y = ny; }
  else if (walkablePx(w.grid, nx, a.y)) a.x = nx;
  else if (walkablePx(w.grid, a.x, ny)) a.y = ny;
  else return true;
  if (Math.abs(dx) > 2) a.facing = dx > 0 ? 1 : -1;
  a.moving = true;
  return d <= speed;
}
function speedOf(a) {
  let s = a.st.speed;
  for (const st of a.statuses) { const d = STATUSES[st.id]; if (d.speedMult) s *= d.speedMult; }
  return s;
}
function followPath(w, a) {
  if (!a.path || !a.path.length) return true;
  let budget = speedOf(a);
  while (budget > 0.01 && a.path.length) {
    const p = a.path[0], d = Math.hypot(p.x - a.x, p.y - a.y);
    if (d <= budget) { a.x = p.x; a.y = p.y; a.path.shift(); budget -= d; a.moving = true; if (Math.abs(p.x - a.px) > 2) a.facing = p.x > a.px ? 1 : -1; }
    else { stepToward(w, a, p.x, p.y, budget); budget = 0; }
  }
  return a.path.length === 0;
}
function chase(w, a, t) {
  const g = a.pathGoal;
  if (!a.path || !a.path.length || w.tick >= a.repathAt || !g || Math.hypot(g.x - t.x, g.y - t.y) > 40) {
    a.path = findPath(w.grid, a.x, a.y, t.x, t.y); a.pathGoal = { x: t.x, y: t.y }; a.repathAt = w.tick + 8;
  }
  if (a.path) followPath(w, a);
}

// ---- per-actor step ----
function stepActor(w, a) {
  a.px = a.x; a.py = a.y; a.moving = false;
  if (!a.alive || a.downed) return;
  for (const k in a.cds) if (a.cds[k] > 0) a.cds[k]--;
  const stunned = hasFlag(a, 'noAct');
  if (a.cast) {
    if (stunned) { a.cast = null; }
    else { if (--a.cast.left <= 0) { const c = a.cast; a.cast = null; resolveCast(w, a, c); } return; }
  }
  if (stunned) return;
  const aiOn = w.inCombat && (a.team === 'enemy' ? a.active : (!w.turnMode && a.ai.preset !== 'manual' && !a.manual))   // in turn-based fights the player gives every order (w.turnMode is set by the game, never by the simulator);
  if (aiOn && (!a.intent || (w.tick + a.phase) % 4 === 0 || w.tick >= a.readyAt)) think(w, a);
  if (a.dodge) {
    if (w.tick > a.dodge.until || stepToward(w, a, a.dodge.x, a.dodge.y, speedOf(a))) a.dodge = null;
    return;
  }
  const it = a.intent;
  if (!it) return;
  if (hasFlag(a, 'noMove')) return;
  if (it.type === 'move') { if (followPath(w, a)) { a.intent = null; a.manual = false; } return; }
  const ab = it.type === 'attack' ? BASIC : ABILITIES[it.ability];
  const t = ab.target === 'self' ? a : w.byId[it.targetId];
  if (!validTarget(w, a, ab, t) || (ab !== BASIC && ((a.cds[ab.id] || 0) > 0 || hasFlag(a, 'noAbility')))) { a.intent = null; a.manual = false; if (ab.target === 'enemy') a.targetId = null; return; }
  if (ab.target === 'enemy') a.targetId = t.id;
  if (t !== a) {
    const d = dist(a, t), rng = rangeOf(a, ab) + (rangeOf(a, ab) < 80 ? t.r - 12 : 0);
    if (d > rng || (rng > 80 && !los(w.grid, a.x, a.y, t.x, t.y))) {
      if (a.ai.preset === 'hold' && !a.manual && a.team === 'party') return;
      chase(w, a, t); return;
    }
    a.facing = t.x >= a.x ? 1 : -1;
  }
  a.path = null;
  if (w.tick < a.readyAt) return;
  startCast(w, a, ab, t);
}

function separate(w) {
  const L = w.actors;
  for (let i = 0; i < L.length; i++) {
    const a = L[i]; if (!a.alive || a.downed || a.moving || a.cast) continue;
    for (let j = 0; j < L.length; j++) {
      if (i === j) continue;
      const b = L[j]; if (!b.alive || b.downed) continue;
      const dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy), min = (a.r + b.r) * (a.team === b.team ? 1.3 : 0.8);
      if (d < min) {
        const ux = d > 0.01 ? dx / d : Math.cos(i * 2.4), uy = d > 0.01 ? dy / d : Math.sin(i * 2.4);
        const nx = a.x + ux * 2, ny = a.y + uy * 2;
        if (walkablePx(w.grid, nx, ny)) { a.x = nx; a.y = ny; }
      }
    }
  }
}

function checkAggro(w) {
  const party = w.actors.filter(a => a.team === 'party' && !a.downed);
  for (const e of w.actors) {
    if (e.team !== 'enemy' || !e.alive || e.active || !e.aggroR) continue;
    const sees = p => dist(e, p) <= e.aggroR && los(w.grid, e.x, e.y, p.x, p.y);
    if (e.calm) { // broke off a fight nobody could finish: stays quiet until the party has gone out of sight (or attacks)
      if (w.tick >= e.calmUntil && !party.some(sees)) e.calm = false;
      continue;
    }
    for (const p of party) if (sees(p)) { startCombat(w, e.encId); break; }
  }
}

/** Nobody stays inside a wall: a gate that shut on them, a save from an older map, a bad spawn. Put them on the nearest floor. */
function unstick(w) {
  for (const a of w.actors) {
    if (!a.alive || walkablePx(w.grid, a.x, a.y)) continue;
    const c = nearestWalkable(w.grid, cellOf(a.x), cellOf(a.y), 24);
    if (c) { a.x = c[0] * CELL + CELL / 2; a.y = c[1] * CELL + CELL / 2; a.px = a.x; a.py = a.y; a.path = null; }
  }
}

/** Advance the world by one tick. */
export function tickWorld(w) {
  w.tick++;
  if (w.tick % 10 === 1) unstick(w);
  if (w.tick % 3 === 0) checkAggro(w);
  for (const a of w.actors) if (a.alive && !a.downed && a.statuses.length) tickStatuses(w, a);
  for (let i = 0; i < w.actors.length; i++) stepActor(w, w.actors[i]);
  separate(w);
  if (!w.inCombat && w.tick % 4 === 0) for (const a of w.actors) if (a.team === 'party' && !a.downed && a.hp < a.maxHp) a.hp = Math.min(a.maxHp, a.hp + Math.ceil(a.maxHp * 0.02));
  checkCombatEnd(w);
}

/** Preview numbers for the UI: chance to hit and damage range of `ab` from a against t. */
export function preview(a, t, ab) {
  ab = ab || BASIC;
  const out = { name: ab.name };
  if (ab.attack) { const acc = attackBonus(a, t) + (ab.attack.acc || 0), def = eff(t, ab.attack.vs); out.acc = acc; out.def = def; out.vs = ab.attack.vs; out.need = Math.max(2, def - acc); }
  return out;
}
