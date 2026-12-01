// Shared AI for enemies and for party members running a behavior preset.
// Abilities carry an `ai` hint in data; this file turns hints into decisions.
import { CELL } from './consts.js';
import { ABILITIES, STATUSES } from '../data/abilities.js';
import { ENEMIES } from '../data/enemies.js';
import { foesOf, alliesOf, dist, hasFlag, getStatus, rangeOf } from './world.js';
import { walkablePx, walkLine } from './path.js';

const frac = a => a.hp / a.maxHp;

export function pickTarget(w, a, foes) {
  if (a.team === 'enemy') {
    const taunt = getStatus(a, 'taunt');
    if (taunt) { const t = w.byId[taunt.src]; if (t && t.alive && !t.downed) return t; }
  }
  const hero = a.team === 'party' ? w.actors.find(o => o.isHero) : null;
  const heroTarget = hero && hero !== a && hero.targetId != null ? hero.targetId : null;
  let best = null, bs = Infinity;
  for (const f of foes) {
    if (a.team === 'enemy' && hasFlag(f, 'untargetable')) continue;
    const d = dist(a, f);
    let s;
    if (a.team === 'enemy') {
      s = a.st.ranged ? f.st.guard * 22 + d * 0.25 : d;
      if (f.id === a.targetId) s -= 70;
      if (f.id === a.lastHitBy) s -= 40;
    } else {
      const p = a.ai.preset;
      if (p === 'hold' && d > a.st.range + 8) continue;
      if (p === 'defender') { s = d; if (f.targetId != null && f.targetId !== a.id) s -= 160; if (f.id === a.targetId) s -= 40; }
      else { s = frac(f) * 90 + d * 0.3; if (f.id === heroTarget) s -= 200; if (f.id === a.targetId) s -= 30; if (!a.st.ranged) s += d * 0.5; }
      if (getStatus(f, 'sleep')) s += 2000;
    }
    if (s < bs) { bs = s; best = f; }
  }
  return best;
}

function countNear(list, x, y, r) { let n = 0; for (const o of list) if (Math.hypot(o.x - x, o.y - y) <= r) n++; return n; }

function planAbility(w, a, ab, foes, allies) {
  const h = ab.ai; if (!h) return null;
  const cur = pickTarget(w, a, foes);
  switch (h.use) {
    case 'nuke': {
      if (!cur || getStatus(cur, 'sleep')) return null;
      if (h.hpGt && frac(cur) <= h.hpGt && !cur.boss) return null;
      if (a.team === 'party' && ab.range === 'weapon' && dist(a, cur) > a.st.range + 60 && !a.st.ranged) return null;
      return cur.id;
    }
    case 'cc': {
      const cands = foes.filter(f => !hasFlag(f, 'noAct') && dist(a, f) <= rangeOf(a, ab) + 3 * CELL);
      const casting = cands.find(f => f.cast && ABILITIES[f.cast.ability] && ABILITIES[f.cast.ability].telegraph && f.cast.left > (ab.cast || 1) + 1);
      if (casting) return casting.id;
      if (a.team === 'party' && foes.some(f => (ENEMIES[f.defId] || {}).abilities?.some(id => ABILITIES[id].telegraph === 'area')) && a.ai.preset !== 'striker') return null; // save it for the big cast
      if (cur && cands.includes(cur) && frac(cur) > 0.3) return cur.id;
      return null;
    }
    case 'lull': {
      if (foes.length < 2) return null;
      const c = foes.filter(f => !f.boss && f.ccResist >= 1 && !hasFlag(f, 'noAct') && frac(f) > 0.6 && !allies.some(o => o.targetId === f.id));
      c.sort((x, y) => y.maxHp - x.maxHp);
      return c[0] ? c[0].id : null;
    }
    case 'taunt': {
      const r = ab.area.r * CELL;
      const n = foes.filter(f => dist(a, f) <= r && f.targetId != null && f.targetId !== a.id && !getStatus(f, 'taunt')).length;
      return n >= 1 ? a.id : null;
    }
    case 'aoe': {
      const r = ab.area.r * CELL, min = h.min || 2;
      if (ab.area.at === 'self') return countNear(foes, a.x, a.y, r) >= Math.min(min, foes.length) ? a.id : null;
      let best = null, bn = 0;
      for (const f of foes) { if (getStatus(f, 'sleep')) continue; const n = countNear(foes, f.x, f.y, r); if (n > bn) { bn = n; best = f; } }
      return best && bn >= Math.min(min, a.team === 'enemy' ? 1 : min) ? best.id : null;
    }
    case 'heal': {
      let best = null;
      for (const o of allies) if (!o.downed && frac(o) < h.lt && (!best || frac(o) < frac(best))) best = o;
      return best ? best.id : null;
    }
    case 'groupheal': {
      const r = ab.area.r * CELL;
      return allies.filter(o => !o.downed && frac(o) < h.lt && dist(a, o) <= r).length >= h.min ? a.id : null;
    }
    case 'selfheal': return frac(a) < h.lt ? a.id : null;
    case 'revive': { const d = allies.find(o => o.downed); return d ? d.id : null; }
    case 'shield': {
      let best = null;
      for (const o of allies) {
        if (o.downed || getStatus(o, 'shield') || frac(o) > 0.85) continue;
        if (!foes.some(f => f.targetId === o.id)) continue;
        if (!best || frac(o) < frac(best)) best = o;
      }
      return best ? best.id : null;
    }
    case 'buff': {
      if (getStatus(a, h.status)) return null;
      return foes.some(f => dist(a, f) <= 9 * CELL) ? a.id : null;
    }
    case 'debuff': {
      const c = foes.filter(f => !getStatus(f, h.status) && frac(f) > 0.4);
      c.sort((x, y) => y.hp - x.hp);
      if (a.team === 'enemy') return cur && !getStatus(cur, h.status) ? cur.id : null;
      return c[0] ? c[0].id : null;
    }
    case 'escape': {
      if (frac(a) >= h.lt) return null;
      return foes.some(f => f.targetId === a.id && dist(a, f) <= 3 * CELL) ? a.id : null;
    }
    case 'phase': {
      const ph = (ENEMIES[a.defId] || {}).phases || [];
      for (let i = 0; i < ph.length; i++) if (ph[i].ability === ab.id && !a.phasesDone[i] && frac(a) < ph[i].below) return a.id;
      return null;
    }
  }
  return null;
}

/** Is this actor standing in a hostile telegraphed area? Returns the danger circle or null. */
export function dangerAt(w, a) {
  for (const f of w.actors) {
    if (f.team === a.team || !f.alive || !f.cast) continue;
    const ab = ABILITIES[f.cast.ability];
    if (!ab || !ab.area || ab.affects === 'allies' || f.cast.left < 2) continue;
    const cx = ab.area.at === 'self' ? f.x : f.cast.x, cy = ab.area.at === 'self' ? f.y : f.cast.y, r = ab.area.r * CELL;
    if (Math.hypot(a.x - cx, a.y - cy) <= r + a.r * 0.5 + 2) return { x: cx, y: cy, r, left: f.cast.left };
  }
  return null;
}
function escapePoint(w, a, d) {
  let base = Math.atan2(a.y - d.y, a.x - d.x);
  if (Math.hypot(a.x - d.x, a.y - d.y) < 1) base = (a.phase || 0) * 1.7;
  const R = d.r + a.r + 18;
  for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.4, -2.4, Math.PI]) {
    const x = d.x + Math.cos(base + off) * R, y = d.y + Math.sin(base + off) * R;
    if (walkablePx(w.grid, x, y) && walkLine(w.grid, a.x, a.y, x, y)) return { x, y, until: w.tick + d.left + 1 };
  }
  return null;
}

export function think(w, a) {
  const foes = foesOf(w, a);
  if (!foes.length) { if (a.team === 'enemy') a.intent = null; return; }
  if (a.ai.dodge && !a.dodge) {
    const d = dangerAt(w, a);
    if (d) { const p = escapePoint(w, a, d); if (p) { a.dodge = p; return; } }
  }
  if (a.intent && a.intent.type === 'ability') return; // already committed, moving into range
  if (a.ai.auto && w.tick >= a.readyAt && !hasFlag(a, 'noAbility')) {
    const allies = alliesOf(w, a);
    for (const id of a.abilities) {
      if ((a.cds[id] || 0) > 0) continue;
      const ab = ABILITIES[id];
      const tid = planAbility(w, a, ab, foes, allies);
      if (tid != null) { a.intent = { type: 'ability', ability: id, targetId: ab.target === 'self' ? a.id : tid }; if (ab.target === 'enemy') a.targetId = tid; return; }
    }
  }
  const t = pickTarget(w, a, foes);
  if (t) { if (!a.intent || a.intent.targetId !== t.id) a.intent = { type: 'attack', targetId: t.id }; a.targetId = t.id; }
  else if (a.intent && a.intent.type === 'attack') a.intent = null;
}
export { planAbility, STATUSES };
