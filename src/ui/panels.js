// Full-screen panels: Inventory, Character, Journal, Map, System. One shell with tabs.
import { h, clear, icon, signed } from './dom.js';
import { abilityTip } from './hud.js';
import { ITEMS } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';
import { CLASSES, ATTRS, ATTR_INFO, SKILLS, AI_PRESETS, BACKGROUNDS } from '../data/classes.js';
import { DIFFICULTY } from '../data/enemies.js';
import { QUESTS } from '../data/quests.js';
import { COMPANIONS } from '../data/companions.js';
import { XP_LEVELS, MAX_LEVEL } from '../rules/consts.js';
import { derive, canEquip, slotFor, pendingChoices, respec, gearVariant, hitChance } from '../rules/rules.js';
import { avgDice } from '../engine/rng.js';
import { equip, unequip, countItem, partyChars } from '../game/state.js';
import { SLOTS, SLOT_NAMES, readMeta, readSave, exportSave, importSave, deleteSave } from '../engine/save.js';

const TABS = [['inventory', 'Inventory'], ['character', 'Character'], ['journal', 'Journal'], ['map', 'Map'], ['system', 'System']];
const TYPE_ORDER = ['weapon', 'armor', 'shield', 'trinket', 'consumable', 'quest'];
const SLOT_LABEL = { weapon: 'Weapon', offhand: 'Shield', armor: 'Armor', trinket: 'Trinket' };

export function itemSummary(it) {
  const p = [];
  if (it.type === 'weapon') { p.push(`${{ blade: 'One-handed', dagger: 'Paired knives', bow: 'Bow', staff: 'Stave' }[it.wtype]} · ${it.dice}${it.dmg ? '+' + it.dmg : ''} damage`); if (it.acc) p.push(`${signed(it.acc)} to hit`); if (it.range) p.push(`range ${it.range}`); }
  if (it.type === 'armor') p.push(`${it.weight[0].toUpperCase() + it.weight.slice(1)} armor · +${it.guard} Guard · Grace counts up to ${it.cap}`);
  if (it.type === 'shield') p.push(`Shield · +${it.guard} Guard`);
  if (it.type === 'consumable') p.push(`Heals ${it.heal}`);
  if (it.type === 'quest') p.push('Quest item');
  if (it.type === 'trinket') p.push('Trinket');
  for (const [k, v] of Object.entries(it.mods || {})) p.push(`${signed(v)} ${k.startsWith('skill_') ? SKILLS[k.slice(6)].name : { acc: 'to hit', dmg: 'damage', power: 'Power', guard: 'Guard', body: 'Body', will: 'Will', maxHp: 'health', sight: 'sight' }[k] || k}`);
  return p.join(' · ');
}
function compare(char, it) {
  const slot = slotFor(it); if (!slot || !canEquip(char, it)) return null;
  const a = derive(char), c2 = structuredClone(char); c2.equip[slot] = it.id;
  if (slot === 'weapon' && it.wtype !== 'blade') c2.equip.offhand = null;
  const b = derive(c2), out = [];
  const d = (label, x, y, dec = 0) => { const v = +(y - x).toFixed(dec); if (v) out.push([label, v]); };
  d('to hit', a.acc, b.acc); d('avg damage', avgDice(a.dice) + a.dmg, avgDice(b.dice) + b.dmg, 1); d('Power', a.power, b.power);
  d('Guard', a.guard, b.guard); d('Body', a.body, b.body); d('Will', a.will, b.will); d('health', a.maxHp, b.maxHp);
  return out;
}

export function createPanels(root, g, ui) {
  const shell = h('div#panel.hidden'), body = h('div.pbody'), tabs = h('div.ptabs');
  shell.append(h('div.phead', null, tabs, h('button.x.big', { onclick: () => close(), 'aria-label': 'Close' }, '✕')), body);
  root.append(shell);
  let cur = null, who = 'hero', selItem = null, selSlot = null, isOpen = false;

  function open(tab, charId) {
    if (!g.rt) return;
    if (!isOpen) { isOpen = true; g.blocked++; ui.audio && ui.audio.play('open'); }
    if (charId) who = charId;
    if (!g.state.party.includes(who)) who = 'hero';
    cur = tab || cur || 'inventory'; selItem = null; selSlot = null;
    shell.classList.remove('hidden'); render();
  }
  function close() { if (!isOpen) return; isOpen = false; g.blocked--; ui.audio && ui.audio.play('close'); shell.classList.add('hidden'); g.refreshParty(); ui.hudDirty(); }
  function render() {
    clear(tabs);
    for (const [id, name] of TABS) tabs.append(h('button.ptab', { class: id === cur ? 'on' : '', onclick: () => { cur = id; selItem = null; selSlot = null; render(); } }, name));
    clear(body); body.className = 'pbody p-' + cur;
    ({ inventory, character, journal, map, system })[cur]();
  }
  const whoBar = () => h('div.who', null, g.state.party.map(id => { const c = g.state.chars[id]; return h('button.wbtn', { class: id === who ? 'on' : '', onclick: () => { who = id; selItem = null; selSlot = null; render(); } }, icon('port.' + c.look, 'pimg'), h('span', null, c.name.split(' ')[0]), pendingChoices(c).length ? h('span.lvl', null, '▲') : null); }));

  // ---------------- inventory ----------------
  function inventory() {
    const s = g.state, c = s.chars[who], d = derive(c), inCombat = g.rt.world.inCombat;
    const v = gearVariant(c);
    const slotBtn = slot => { const id = c.equip[slot], it = ITEMS[id]; return h('button.slot.s-' + slot, { class: selSlot === slot ? 'on' : '', onclick: () => { selSlot = slot; selItem = id || null; render(); } }, it ? icon('ic.it.' + id) : h('span.empty', null, SLOT_LABEL[slot]), h('span.sl', null, it ? it.name : SLOT_LABEL[slot])); };
    const left = h('div.inv-left', null, whoBar(),
      h('div.dollrow', null, h('div.doll', null, icon('doll.' + v.weight, 'dollimg'), h('div.fieldlook', null, icon(g.rt.world.byId[who] ? g.rt.world.byId[who].sprite : 'pc.hero_a.light.blade'))),
        h('div.slots', null, ['weapon', 'offhand', 'armor', 'trinket'].map(slotBtn))),
      h('div.stats', null, [['Health', d.maxHp], ['Guard', d.guard], ['Body', d.body], ['Will', d.will], ['To hit', '+' + d.acc], ['Damage', `${d.dice}${d.dmg ? '+' + d.dmg : ''}`], ['Power', d.power]].map(([k, val]) => h('div.stat', null, h('span', null, k), h('b', null, val)))));
    const ids = Object.keys(s.inv).sort((a, b) => TYPE_ORDER.indexOf(ITEMS[a].type) - TYPE_ORDER.indexOf(ITEMS[b].type) || (ITEMS[b].tier || 0) - (ITEMS[a].tier || 0));
    const grid = h('div.grid', null, ids.length ? ids.map(id => h('button.item', { class: (selItem === id && !selSlot ? 'on ' : '') + 't' + (ITEMS[id].tier || 0) + (canEquip(c, ITEMS[id]) || ITEMS[id].type === 'consumable' || ITEMS[id].type === 'quest' ? '' : ' no'), onclick: () => { selItem = id; selSlot = null; render(); } }, icon('ic.it.' + id), s.inv[id] > 1 ? h('span.cnt', null, '×' + s.inv[id]) : null)) : h('div.dim', null, 'The party\'s shared pack is empty.'));
    const detail = h('div.detail');
    if (selItem) {
      const it = ITEMS[selItem];
      detail.append(h('b.t' + (it.tier || 0), null, it.name), h('div.meta', null, itemSummary(it)), h('div.lore', null, it.lore));
      if (selSlot) { if (selSlot !== 'weapon' && !inCombat) detail.append(h('button.act', { onclick: () => { unequip(s, who, selSlot); selItem = null; selSlot = null; g.refreshParty(); render(); } }, 'Unequip')); }
      else if (it.type === 'consumable') detail.append(h('button.act', { onclick: () => { g.useItem(selItem, who); if (!countItem(s, selItem)) selItem = null; render(); } }, `Use on ${c.name.split(' ')[0]}`));
      else if (slotFor(it)) {
        if (canEquip(c, it)) {
          const cmp = compare(c, it);
          detail.append(h('div.cmp', null, cmp.length ? cmp.map(([k, val]) => h('span', { class: val > 0 ? 'up' : 'dn' }, `${signed(val)} ${k}`)) : 'No change for ' + c.name.split(' ')[0]));
          detail.append(inCombat ? h('div.dim', null, 'Cannot change gear during a fight.') : h('button.act', { onclick: () => { equip(s, who, selItem); selItem = null; g.refreshParty(); render(); } }, `Equip on ${c.name.split(' ')[0]}`));
        } else detail.append(h('div.dim', null, `${CLASSES[c.classId].name}s cannot use this. Usable by: ${Object.values(CLASSES).filter(k => it.type === 'weapon' ? k.weapons.includes(it.wtype) : it.type === 'armor' ? k.armors.includes(it.weight) : it.type === 'shield' ? k.shield : true).map(k => k.name).join(', ')}.`));
      }
    } else detail.append(h('div.dim', null, 'Tap an item to see what it does. The pack is shared by the whole party.'));
    body.append(left, h('div.inv-right', null, h('div.gold', null, `${s.gold} marks`), grid, detail));
  }

  // ---------------- character ----------------
  function character() {
    const s = g.state, c = s.chars[who], cls = CLASSES[c.classId], d = derive(c), inCombat = g.rt.world.inCombat, pend = pendingChoices(c);
    const next = c.level < MAX_LEVEL ? XP_LEVELS[c.level + 1] : null;
    const bdRow = (label, key, val) => { const det = h('div.bd.hidden', null, d.breakdown[key].filter(([, n]) => n).map(([k, n]) => `${k} ${signed(n)}`).join('  ·  ')); return h('button.statrow', { onclick: () => det.classList.toggle('hidden') }, h('span', null, label), h('b', null, val), det); };
    const actor = g.rt.world.byId[who];
    const col1 = h('div.col', null, whoBar(),
      h('div.cname', null, h('b', null, c.name), ` · Level ${c.level} ${cls.name}`, COMPANIONS[c.id] ? h('div.dim', null, COMPANIONS[c.id].title) : h('div.dim', null, BACKGROUNDS[c.background].name)),
      h('div.xp', null, h('i', { style: { width: (next ? Math.min(100, (s.xp - XP_LEVELS[c.level]) / (next - XP_LEVELS[c.level]) * 100) : 100) + '%' } }), h('span', null, next ? `${s.xp} / ${next} XP` : `${s.xp} XP · level cap for this chapter`)),
      pend.length ? h('button.act.pulse', { onclick: () => { inCombat ? ui.toast('Finish the fight first.') : ui.openLevelUp(who, render); } }, `Level up: ${pend.length} choice${pend.length > 1 ? 's' : ''} to make`) : null,
      h('div.sec', null, 'Attributes'),
      h('div.attrs', null, ATTRS.map(a => h('div.attr', { class: a === cls.primary ? 'prim' : '' }, h('b', null, d.attrs[a]), h('span', null, ATTR_INFO[a].name)))),
      h('div.dim.small', null, `${ATTR_INFO[cls.primary].name} is this class's key attribute: it drives to-hit${cls.martial ? ' and weapon damage' : ' and Power'}.`),
      h('div.sec', null, 'Numbers (tap for the math)'),
      bdRow('Health', 'maxHp', d.maxHp), bdRow('To hit', 'acc', '+' + d.acc), bdRow('Guard', 'guard', d.guard), bdRow('Body', 'body', d.body), bdRow('Will', 'will', d.will),
      h('div.statrow', null, h('span', null, 'Weapon damage'), h('b', null, `${d.dice}${d.dmg ? '+' + d.dmg : ''}`)), h('div.statrow', null, h('span', null, 'Power (abilities)'), h('b', null, d.power)),
      h('div.sec', null, 'Skills'),
      h('div.skills', null, Object.entries(SKILLS).map(([k, sk]) => h('div.attr', null, h('b', null, d.skills[k]), h('span', null, sk.name)))));
    const abil = id => { const ab = ABILITIES[id], t = abilityTip(ab, ab.kind === 'active' ? actor : null); return h('div.abrow', null, icon('ic.ab.' + id), h('div', null, h('b', null, ab.name), ' ', h('span.meta', null, t.meta), t.lines.map(l => h('div.small', null, l)))); };
    const col2 = h('div.col', null,
      h('div.sec', null, 'Abilities'), cls.kit.map(abil), Object.values(c.talents).map(abil),
      COMPANIONS[c.id] ? [h('div.sec', null, 'About'), h('div.small', null, COMPANIONS[c.id].bio), h('div.small.dim', null, `Values: ${COMPANIONS[c.id].likes}. Dislikes: ${COMPANIONS[c.id].dislikes}.`), h('div.small', null, `Regard for you: ${c.approval > 3 ? 'devoted' : c.approval > 0 ? 'warm' : c.approval === 0 ? 'neutral' : c.approval > -3 ? 'cool' : 'strained'} (${signed(c.approval)})`),
        inCombat ? null : h('button.act', { onclick: () => { close(); g.talk('talk_' + c.id); } }, `Talk to ${c.name.split(' ')[0]}`)] : null,
      h('div.sec', null, 'Behavior in a fight'),
      h('div.chips', null, Object.entries(AI_PRESETS).map(([k, p]) => h('button.chip', { class: c.ai.preset === k ? 'on' : '', onclick: () => { c.ai.preset = k; g.refreshParty(); render(); } }, p.name))),
      h('div.small.dim', null, AI_PRESETS[c.ai.preset].desc),
      h('label.tog', null, h('input', { type: 'checkbox', checked: c.ai.auto, onchange: e => { c.ai.auto = e.target.checked; g.refreshParty(); } }), 'Uses abilities on their own'),
      h('label.tog', null, h('input', { type: 'checkbox', checked: c.ai.dodge, onchange: e => { c.ai.dodge = e.target.checked; g.refreshParty(); } }), 'Steps out of telegraphed attacks'),
      h('div.sec', null, 'Retrain'),
      h('div.small.dim', null, 'Free at any time outside a fight. Clears talent and attribute picks so you can choose again.'),
      h('button.act.ghost', { onclick: () => { if (inCombat) return ui.toast('Finish the fight first.'); ui.confirm(`Retrain ${c.name.split(' ')[0]}? Their talents and attribute picks are cleared and you choose again.`, () => { respec(c); g.refreshParty(); ui.openLevelUp(who, render); }); } }, 'Retrain'));
    body.append(col1, col2);
  }

  // ---------------- journal ----------------
  function journal() {
    const s = g.state, act = [], done = [];
    for (const [id, q] of Object.entries(QUESTS)) { const st = s.quests[id]; if (!st) continue; (st.done ? done : act).push([id, q, st]); }
    const card = ([id, q, st]) => h('div.quest', { class: (st.done ? 'done ' : '') + (g.tracked === id ? 'tracked' : '') },
      h('div.qh', null, h('b', null, q.name), h('span.tag', null, { main: 'Main', side: 'Side', companion: COMPANIONS[q.who] ? COMPANIONS[q.who].name.split(' ')[0] : 'Companion' }[q.kind])),
      h('div.small.dim', null, q.intro),
      st.done ? h('div.qo', null, '✓ ' + (q.outcomes[st.outcome] || 'Done.')) : [h('div.qo', null, '◆ ' + (q.stages[st.stage] ? q.stages[st.stage].text : '')),
        g.tracked === id ? h('span.tag.on', null, 'Tracked on map') : h('button.small', { onclick: () => { s.flags.tracked = id; g.updateMarker(); ui.hudDirty(); render(); } }, 'Track')]);
    body.append(h('div.col', null, h('div.sec', null, 'Active'), act.length ? act.map(card) : h('div.dim', null, 'Nothing yet. Talk to people.')), h('div.col', null, h('div.sec', null, 'Finished'), done.length ? done.map(card) : h('div.dim', null, 'Nothing finished yet.')));
  }

  // ---------------- map ----------------
  function map() {
    const cv = h('canvas.mini');
    const wrap = h('div.mapwrap', null, cv);
    body.append(wrap, h('div.col.narrow', null, h('b', null, g.rt.def.name), h('div.small.dim', null, g.rt.def.blurb),
      h('div.legend', null, h('span.dot.g'), 'Party', h('span.dot.y'), 'People', h('span.dot.r'), 'Enemies in sight', h('span.dia'), 'Tracked quest', h('span.sq'), 'Ways out'),
      h('button.act', { onclick: () => { if (g.rt.world.inCombat) return ui.toast('Not during a fight.'); close(); ui.openWorldMap(true); } }, 'World map / fast travel')));
    requestAnimationFrame(() => { const r = wrap.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.max(100, r.width * dpr); cv.height = Math.max(100, r.height * dpr); ui.renderer.drawMini(cv, g); g.rt.fogDirty = true; });
  }

  // ---------------- system ----------------
  function system() {
    const s = g.state, set = s.settings, inCombat = g.rt.world.inCombat;
    const slotRow = slot => { const m = readMeta(slot); return h('div.saverow', null, h('div', null, h('b', null, SLOT_NAMES[slot]), h('div.small.dim', null, m ? `${m.name}, level ${m.level} ${m.cls} · ${m.area} · ${new Date(m.ts).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}` : 'Empty')),
      slot !== 'auto' ? h('button.small', { onclick: () => { if (inCombat) return ui.toast('Cannot save during a fight.'); const go = () => { ui.toast(g.saveTo(slot) ? `Saved to ${SLOT_NAMES[slot]}.` : 'Could not save: storage is full or blocked.'); render(); }; m ? ui.confirm(`Overwrite ${SLOT_NAMES[slot]}?`, go) : go(); } }, 'Save') : null,
      m ? h('button.small', { onclick: () => ui.confirm(`Load ${SLOT_NAMES[slot]}? Unsaved progress is lost.`, () => { try { const st = readSave(slot); close(); g.rt = null; g.start(st, true); } catch (e) { ui.toast(e.message); } }) }, 'Load') : null); };
    const chk = (obj, key, label) => h('label.tog', null, h('input', { type: 'checkbox', checked: obj[key], onchange: e => { obj[key] = e.target.checked; g.refreshParty(); } }), label);
    body.append(
      h('div.col', null, h('div.sec', null, 'Saves'), SLOTS.map(slotRow),
        h('div.small.dim', null, 'The game also autosaves when you enter an area, after each fight, and every minute.'),
        h('div.sec', null, 'Keep your save safe'),
        h('div.small.dim', null, 'Phones can clear a web app\'s storage. Export a save file now and then; import it to restore.'),
        h('div.row', null, h('button.act', { onclick: async () => { g.saveTo('auto'); const r = await exportSave(g.state); ui.toast(r === 'cancelled' ? 'Export cancelled.' : 'Save exported.'); } }, 'Export save to a file'),
          h('button.act.ghost', { onclick: async () => { try { const st = await importSave(); close(); g.rt = null; g.start(st, true); ui.toast('Save imported.'); } catch (e) { ui.toast(e.message); } } }, 'Import a save file'))),
      h('div.col', null, h('div.sec', null, 'Difficulty'),
        h('div.chips', null, Object.entries(DIFFICULTY).map(([k, dd]) => h('button.chip', { class: set.difficulty === k ? 'on' : '', onclick: () => { if (inCombat) return ui.toast('Change difficulty between fights.'); if (set.difficulty === k) return; set.difficulty = k; g.reloadArea(); g.autosave(); ui.toast(`Difficulty: ${dd.name}.`); render(); } }, dd.name))),
        h('div.small.dim', null, DIFFICULTY[set.difficulty].desc),
        h('div.sec', null, 'Sound'),
        ui.audio ? h('div.sound', null,
          ...[['sfx', 'Effects'], ['music', 'Music and ambience']].map(([k, label]) => h('label.vol', null, h('span', null, label), h('input', { type: 'range', min: 0, max: 100, value: Math.round(ui.audio.prefs[k] * 100), oninput: e => ui.audio.setPref(k, e.target.value / 100), onchange: () => ui.audio.play(k === 'sfx' ? 'coin' : 'quest') }))),
          h('button.chip', { class: ui.audio.prefs.mute ? 'on' : '', onclick: () => { ui.audio.setPref('mute', !ui.audio.prefs.mute); render(); } }, ui.audio.prefs.mute ? 'Muted' : 'Mute')) : null,
        h('div.sec', null, 'Fights'),
        chk(set, 'turnBased', 'Turn-based: the fight stops at each of your party\'s turns and waits for your order'),
        h('div.sec', null, 'Auto-pause when…'),
        chk(set.autopause, 'combat', 'a fight starts'), chk(set.autopause, 'telegraph', 'an enemy starts a big area attack'), chk(set.autopause, 'down', 'a companion goes down'), chk(set.autopause, 'low', 'your hero is badly hurt'),
        h('div.sec', null, 'Your hero'),
        chk(s.chars.hero.ai, 'auto', 'Hero uses abilities automatically'), chk(s.chars.hero.ai, 'dodge', 'Hero steps out of telegraphed attacks automatically'),
        h('div.sec', null, 'Controls'),
        h('div.small.dim', null, 'Touch: tap to move or target, long-press to inspect, drag to pan, pinch to zoom. Keyboard: Space pause, 1–4 select, ` all, Q W E R T abilities, Tab highlight, F speed, I/C/J/M panels, arrows pan, +/− zoom. Controller: left stick moves a cursor, A presses what is under it, X looks, B backs out, Y selects everyone, LB/RB change who is selected, right stick moves the view, triggers zoom, D-pad uses the first four abilities (and steps between buttons in menus), Start pauses.'),
        h('div.row', null, h('button.act.ghost', { onclick: () => ui.confirm('Return to the title screen? Unsaved progress is lost.', () => { close(); ui.toTitle(); }) }, 'Quit to title'), h('button.act.ghost', { onclick: () => ui.showInstall() }, 'How to install'), h('button.act.ghost', { onclick: () => { close(); ui.showGuide('combat'); } }, 'How to play'), h('button.act.ghost', { onclick: () => ui.showReport() }, 'Report a problem')),
        h('div.small.dim', null, `Bellfall ${ui.build.VERSION} · build ${ui.build.BUILD.slice(0, 7)}`)));
  }
  return { open, close, get isOpen() { return isOpen; }, render: () => isOpen && render() };
}
