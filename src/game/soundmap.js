// Which sounds a combat event makes. Pure, so it can be tested without a browser: the game layer only adds where on
// screen the sound comes from. Abilities sound like the class that owns them (src/data/music.js) unless they name their
// own `snd`; enemy abilities share one cold voice.
import { ABILITIES, STATUSES } from '../data/abilities.js';
import { CLASS_SOUND, ENEMY_SOUND } from '../data/music.js';

export const abilitySound = id => { const ab = ABILITIES[id]; return ab ? ab.snd || CLASS_SOUND[ab.cls] || ENEMY_SOUND : null; };
const ranged = a => !!a && a.st && a.st.range > 80;

/** [[sound name, id of the actor it comes from, options]] for one world event. */
export function soundsFor(e, w) {
  const src = e.src != null ? w.byId[e.src] : null, a = e.id != null ? w.byId[e.id] : null, out = [];
  switch (e.type) {
    case 'cast': if (e.ability !== 'basic') out.push(['cast', e.id, { pitch: a && a.team === 'enemy' ? 0.7 : 1 }]); break;
    case 'attack':
      if (e.out) break;
      if (e.ability === 'basic') out.push([ranged(src) ? 'arrow' : 'swing', e.src, {}]);
      else out.push([abilitySound(e.ability), e.src, {}]);
      if (e.hit === false) out.push(['miss', e.id, {}]);
      break;
    case 'ability': out.push([abilitySound(e.ability), e.src, { vol: 1.1 }]); break;
    case 'damage':
      if (e.dot) out.push(['tick', e.id, {}]);
      else if (e.amount <= 0 && e.absorbed) out.push(['clang', e.id, {}]);
      else out.push([e.crit ? 'crit' : a && a.team === 'party' ? 'hurt' : 'hit', e.id, { vol: Math.min(1.3, 0.7 + e.amount / 40) }]);
      break;
    case 'heal': if (e.amount > 0) out.push(['heal', e.id, {}]); break;
    case 'status': { const s = STATUSES[e.status]; if (s) out.push([e.status === 'stun' ? 'stun' : s.bad ? 'debuff' : 'buff', e.id, {}]); break; }
    case 'interrupt': out.push(['interrupt', e.id, {}]); break;
    case 'down': out.push(['down', e.id, {}]); break;
    case 'death': out.push(['death', e.id, { pitch: a && a.boss ? 0.6 : 1 }]); break;
    case 'revive': out.push(['revive', e.id, {}]); break;
    case 'summon': out.push(['summon', e.id, {}]); break;
    case 'combat_start': out.push(['combat', null, {}]); break;
    case 'combat_end': out.push(['victory', null, {}]); break;
    case 'wipe': out.push(['defeat', null, {}]); break;
  }
  return out.filter(s => s[0]);
}
