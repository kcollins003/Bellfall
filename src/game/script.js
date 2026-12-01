// Tiny condition / effect language used by dialogue, triggers and encounters.
//   conditions:  "flag:met_reeve !flag:gate_open party:odo|party:sable skill:persuade:3"
//   effects:     "flag:gate_open give:writ quest:bell:3 approve:odo:+1 xp:30"
import { derive, bestSkill, attrTotal } from '../rules/rules.js';
import { SKILLS, ATTR_INFO, CLASSES } from '../data/classes.js';
import { ITEMS } from '../data/items.js';
import { QUESTS } from '../data/quests.js';
import { COMPANIONS } from '../data/companions.js';
import { partyChars, hasItem, addItem, removeItem, addXp, joinParty, setQuestStage, finishQuest } from './state.js';

function atom(s, a) {
  const p = a.split(':');
  switch (p[0]) {
    case 'flag': { const [k, v] = p[1].split('='); return v === undefined ? !!s.flags[k] : String(s.flags[k]) === v; }
    case 'quest': { const q = s.quests[p[1]]; if (!q) return false; return p[2] ? (q.done || q.stage >= +p[2]) : !q.done; }
    case 'stage': { const q = s.quests[p[1]]; return !!q && !q.done && q.stage === +p[2]; }
    case 'started': return !!s.quests[p[1]];
    case 'done': { const q = s.quests[p[1]]; return !!q && q.done && (!p[2] || q.outcome === p[2]); }
    case 'has': return hasItem(s, p[1]);
    case 'party': return s.party.includes(p[1]);
    case 'class': return s.chars.hero.classId === p[1];
    case 'bg': return s.chars.hero.background === p[1];
    case 'attr': return attrTotal(s.chars.hero, p[1]) >= +p[2];
    case 'skill': return bestSkill(partyChars(s), p[1]).value >= +p[2];
    case 'gold': return s.gold >= +p[1];
    case 'dead': return !!s.dead[p[1]];
    case 'approve': return !!s.chars[p[1]] && s.chars[p[1]].approval >= +p[2];
    case 'level': return s.chars.hero.level >= +p[1];
    case 'full': return s.party.length >= 4;
    case 'known': return !!s.chars[p[1]];
    default: throw new Error('unknown condition: ' + a);
  }
}
export function test(s, cond) {
  if (!cond) return true;
  for (const tok of cond.trim().split(/\s+/)) {
    const neg = tok[0] === '!', body = neg ? tok.slice(1) : tok;
    const v = body.split('|').some(a => atom(s, a));
    if (v === neg) return false;
  }
  return true;
}
/** Human-readable tag for a dialogue check, with whether it passes and who is doing it. */
const FLAG_LABELS = { ledger_kept: "The Master's Ledger", veyra_joined: 'Veyra', pip_told: "Pip's name" };
export function describeCheck(s, check) {
  if (check.includes('|')) {
    const parts = check.split('|').map(c => describeCheck(s, c)), win = parts.find(x => x.ok);
    return { ...(win || parts[0]), label: win ? win.label : parts.map(x => x.label).join(' or '), ok: !!win };
  }
  const p = check.split(':'), ok = test(s, check);
  if (p[0] === 'flag') return { label: FLAG_LABELS[p[1]] || p[1], ok, kind: 'has' };
  if (p[0] === 'skill') { const b = bestSkill(partyChars(s), p[1]); return { label: `${SKILLS[p[1]].name} ${p[2]}`, ok, who: b.char.isHero ? null : b.char.name.split(' ')[0], have: b.value, kind: 'skill' }; }
  if (p[0] === 'attr') return { label: `${ATTR_INFO[p[1]].name} ${p[2]}`, ok, have: attrTotal(s.chars.hero, p[1]), kind: 'attr' };
  if (p[0] === 'class') return { label: CLASSES[p[1]].name, ok, kind: 'class' };
  if (p[0] === 'party') return { label: COMPANIONS[p[1]].name.split(' ')[0], ok, kind: 'party' };
  if (p[0] === 'has') return { label: ITEMS[p[1]].name, ok, kind: 'has' };
  if (p[0] === 'gold') return { label: `${p[1]} marks`, ok, have: s.gold, kind: 'gold' };
  if (p[0] === 'bg') return { label: 'Background', ok, kind: 'class' };
  return { label: check, ok, kind: 'other' };
}

/** Run an effect string. `host` supplies the side effects that need the running game (may be a stub in tests). */
export function run(s, fx, host = {}) {
  if (!fx) return;
  const say = t => host.toast && host.toast(t);
  for (const tok of fx.trim().split(/\s+/)) {
    const p = tok.split(':');
    switch (p[0]) {
      case 'flag': { const [k, v] = p[1].split('='); s.flags[k] = v === undefined ? true : (isNaN(+v) ? v : +v); break; }
      case 'unflag': delete s.flags[p[1]]; break;
      case 'quest': {
        const id = p[1], q = QUESTS[id]; if (!q) throw new Error('unknown quest ' + id);
        if (p[2] === 'done') { if (finishQuest(s, id, p[3])) { say(`Quest complete: ${q.name}`); if (q.xp) run(s, 'xp:' + q.xp, host); host.onQuest && host.onQuest(id); } }
        else {
          const n = p[2] === 'start' || p[2] === undefined ? 1 : +p[2], isNew = !s.quests[id];
          if (setQuestStage(s, id, n)) { say(isNew ? `New quest: ${q.name}` : `Journal updated: ${q.name}`); host.onQuest && host.onQuest(id); }
        }
        break;
      }
      case 'give': { addItem(s, p[1], p[2] ? +p[2] : 1); say(`Received: ${ITEMS[p[1]].name}`); host.onLoot && host.onLoot(p[1]); break; }
      case 'take': { if (!removeItem(s, p[1])) for (const c of Object.values(s.chars)) for (const k of Object.keys(c.equip)) if (c.equip[k] === p[1]) c.equip[k] = null; break; }
      case 'gold': { const n = +p[1]; s.gold = Math.max(0, s.gold + n); say(n >= 0 ? `+${n} marks` : `${n} marks`); break; }
      case 'xp': { const up = addXp(s, +p[1]); say(`+${p[1]} XP`); if (up.length && host.onLevel) host.onLevel(up); break; }
      case 'join': { const r = joinParty(s, p[1]); if (r === 'reserve') say(`${COMPANIONS[p[1]].name} will wait at the hearth. Swap companions there.`); else if (r) { say(`${COMPANIONS[p[1]].name} joins you.`); host.onJoin && host.onJoin(p[1]); } break; }
      case 'approve': { const c = s.chars[p[1]]; if (c && s.party.includes(p[1])) { c.approval += +p[2]; say(`${c.name.split(' ')[0]} ${+p[2] > 0 ? 'approves' : 'disapproves'} (${+p[2] > 0 ? '+' : ''}${+p[2]})`); } break; }
      case 'combat': host.startCombat && host.startCombat(p[1]); break;
      case 'resolve': s.dead[p[1]] = 'peace'; host.resolveEncounter && host.resolveEncounter(p[1]); break;
      case 'goto': host.gotoArea && host.gotoArea(p[1], p[2]); break;
      case 'shop': host.openShop && host.openShop(p[1]); break;
      case 'dialogue': host.startDialogue && host.startDialogue(p[1]); break;
      case 'banter': host.banter && host.banter(p[1]); break;
      case 'ending': s.ending = p[1]; break;
      case 'finale': if (p[1]) s.finale = p[1]; host.finale && host.finale(s.finale); break; // bare `finale` replays the ending already chosen
      case 'chapter': s.pendingChapter = +p[1]; host.chapter && host.chapter(+p[1]); break;
      case 'party': host.partySwap && host.partySwap(); break;
      case 'heal': host.healParty && host.healParty(); break;
      case 'respec': host.respec && host.respec(); break;
      default: throw new Error('unknown effect: ' + tok);
    }
  }
  host.refresh && host.refresh();
}

/** Static validation used by tests: every token parses. */
export function tokens(str) { return str ? str.trim().split(/\s+/) : []; }
export const COND_KEYS = ['flag', 'quest', 'stage', 'started', 'done', 'has', 'party', 'class', 'bg', 'attr', 'skill', 'gold', 'dead', 'approve', 'level', 'full', 'known'];
export const FX_KEYS = ['flag', 'unflag', 'quest', 'give', 'take', 'gold', 'xp', 'join', 'approve', 'combat', 'resolve', 'goto', 'shop', 'dialogue', 'banter', 'ending', 'finale', 'chapter', 'party', 'heal', 'respec'];
