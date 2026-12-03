// Game state: one plain JSON-serializable object. No DOM, no classes.
import { newChar, levelForXp, autoLevel, canEquip, slotFor, pendingChoices } from '../rules/rules.js';
import { ITEMS, SHOPS } from '../data/items.js';
import { COMPANIONS } from '../data/companions.js';
import { PARTY_MAX } from '../rules/consts.js';

export const SAVE_VERSION = 1;
export const DEFAULT_SETTINGS = {
  difficulty: 'normal', speed: 1,
  autopause: { combat: true, down: true, telegraph: true, low: false, spotted: false },
  heroAuto: false, textScale: 1, turnBased: false,
};

export function newGame({ name, classId, spend, background, look = 'hero_a', difficulty = 'normal', seed = Date.now() >>> 0 }) {
  const hero = newChar({ id: 'hero', name, classId, spend, background, look, isHero: true });
  hero.ai.auto = false; hero.ai.dodge = false;
  return {
    v: SAVE_VERSION, seed, rng: seed, ticks: 0,
    chars: { hero }, party: ['hero'], xp: 0, gold: 25,
    inv: { tonic: 2 }, flags: {}, quests: {}, dead: {}, opened: {}, fired: {}, explored: {}, visited: [],
    areaId: 'brinemoor', entry: 'start', pos: null, banterSeen: {}, shopStock: {},
    settings: { ...structuredClone(DEFAULT_SETTINGS), difficulty },
    ending: null,
  };
}

export const partyChars = s => s.party.map(id => s.chars[id]);
export const hero = s => s.chars.hero;
export const countItem = (s, id) => s.inv[id] || 0;
export const hasItem = (s, id) => countItem(s, id) > 0 || Object.values(s.chars).some(c => Object.values(c.equip).includes(id));
export function addItem(s, id, n = 1) { if (!ITEMS[id]) throw new Error('unknown item ' + id); s.inv[id] = (s.inv[id] || 0) + n; }
export function removeItem(s, id, n = 1) { if (!s.inv[id]) return false; s.inv[id] -= n; if (s.inv[id] <= 0) delete s.inv[id]; return true; }

/** Add XP to the party. Returns the ids of characters who gained a level. */
export function addXp(s, n) {
  s.xp += n;
  const lvl = levelForXp(s.xp), up = [];
  for (const c of Object.values(s.chars)) if (c.level < lvl) { c.level = lvl; if (s.party.includes(c.id)) up.push(c.id); }
  return up;
}
export function joinParty(s, id) {
  if (s.party.includes(id)) return false;
  if (!s.chars[id]) {
    const c = COMPANIONS[id];
    const ch = newChar({ id, name: c.name, classId: c.classId, spend: c.spend, background: c.background, look: c.look });
    ch.level = levelForXp(s.xp); autoLevel(ch);
    if (c.gear) Object.assign(ch.equip, c.gear);
    s.chars[id] = ch;
  }
  if (s.party.length >= PARTY_MAX) return 'reserve';
  s.party.push(id);
  return true;
}
export function equip(s, charId, itemId) {
  const c = s.chars[charId], it = ITEMS[itemId];
  if (!it || !countItem(s, itemId) || !canEquip(c, it)) return false;
  const slot = slotFor(it);
  if (c.equip[slot]) addItem(s, c.equip[slot]);
  removeItem(s, itemId); c.equip[slot] = itemId;
  // a non-blade weapon cannot be used with a shield
  if (slot === 'weapon' && it.wtype !== 'blade' && c.equip.offhand) { addItem(s, c.equip.offhand); c.equip.offhand = null; }
  return true;
}
export function unequip(s, charId, slot) {
  const c = s.chars[charId];
  if (!c.equip[slot] || slot === 'weapon') return false;
  addItem(s, c.equip[slot]); c.equip[slot] = null; return true;
}
export function anyPending(s) { return partyChars(s).some(c => pendingChoices(c).length); }
export function shopStock(s, id) { if (!s.shopStock[id]) s.shopStock[id] = [...SHOPS[id].stock]; return s.shopStock[id]; }

// ---- quests ----
export const questState = (s, id) => s.quests[id] || null;
export function setQuestStage(s, id, n) {
  const q = s.quests[id] || (s.quests[id] = { stage: 0, done: false, outcome: null });
  if (q.done || n <= q.stage) return false;
  q.stage = n; return true;
}
export function finishQuest(s, id, outcome) {
  const q = s.quests[id] || (s.quests[id] = { stage: 1, done: false, outcome: null });
  if (q.done) return false;
  q.done = true; q.outcome = outcome || null; return true;
}

// ---- save / load ----
export function serialize(s) { return JSON.stringify(s); }
export function deserialize(text) {
  const s = JSON.parse(text);
  if (!s || s.v !== SAVE_VERSION || !s.chars || !s.chars.hero) throw new Error('This is not a Bellfall save, or it is from an incompatible version.');
  // saves from before Chapters Two and Three existed: carry the bell's fate forward and offer the next chapter
  const bell = s.quests && s.quests.bell;
  if (bell && bell.done && !s.flags.ch2 && !s.pendingChapter) { s.flags['bell_' + bell.outcome] = true; s.pendingChapter = 2; }
  if (s.quests && s.quests.listeners && s.quests.listeners.done && !s.flags.ch3 && !s.pendingChapter) s.pendingChapter = 3;
  s.settings = { ...structuredClone(DEFAULT_SETTINGS), ...s.settings, autopause: { ...DEFAULT_SETTINGS.autopause, ...(s.settings || {}).autopause } };
  return s;
}
