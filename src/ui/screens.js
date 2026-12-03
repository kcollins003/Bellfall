// Dialogue sheet, modals (loot, shop, level-up, world map, ending, defeat), title screen and character creation.
import { h, clear, icon, signed, rich } from './dom.js';
import { abilityTip } from './hud.js';
import { itemSummary } from './panels.js';
import { startNode, resolveNode, enterNode, choose } from '../game/dialogue.js';
import { ITEMS, SHOPS } from '../data/items.js';
import { ABILITIES } from '../data/abilities.js';
import { CLASSES, ATTRS, ATTR_INFO, BACKGROUNDS, SKILLS, ATTR_START_POINTS, ATTR_CAP } from '../data/classes.js';
import { DIFFICULTY } from '../data/enemies.js';
import { WORLD_MAP } from '../data/quests.js';
import { AREAS } from '../data/areas/index.js';
import { interlude, finale } from '../data/endings.js';
import { pendingChoices, derive, attrTotal, newChar, autoLevel } from '../rules/rules.js';
import { newGame, shopStock, addItem, removeItem, countItem } from '../game/state.js';
import { test } from '../game/script.js';
import { Assets } from '../engine/assets.js';
import { latestSlot, readSave, readMeta, SLOTS, SLOT_NAMES, importSave, requestPersistence } from '../engine/save.js';

/** How much of the game is painted yet: nothing said once it all is. */
const artNote = () => { const all = Object.values(Assets.byId).filter(a => a.status !== 'drawn'), done = all.filter(a => a.status === 'final').length; return !done ? ' · placeholder art' : done < all.length ? ` · ${done} of ${all.length} pictures painted` : ''; };   // 'drawn' = made by code on purpose
export function createScreens(root, g, ui) {
  const dlg = h('div#dlg.hidden'), modal = h('div#modal.hidden'), title = h('div#title.hidden');
  root.append(dlg, modal, title);

  // ---------------- dialogue ----------------
  function openDialogue(id) {
    const s = g.state;
    let nodeId = resolveNode(s, id, startNode(s, id));
    const end = () => { dlg.classList.add('hidden'); g.dialogueClosed(); ui.hudDirty(); };
    const show = () => {
      if (!nodeId) return end();
      const v = enterNode(s, id, nodeId, g.host);
      if (dlg.classList.contains('hidden') || v.choices.length > 1) arm(dlg, dlg.classList.contains('hidden') ? 320 : 240); // just opened, or a real choice: a stray second tap must not pick an answer
      clear(dlg); dlg.classList.remove('hidden');
      if (ui.audio) { ui.audio.play('page'); let hsh = 0; for (const ch of String(v.speaker || '')) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0; ui.audio.play('voice', { pitch: 0.75 + (hsh % 70) / 100, vary: 0.03 }); } // each speaker has a pitch of their own
      const go = next => { nodeId = next ? resolveNode(s, id, next) : null; show(); };
      const choices = h('div.choices');
      if (v.choices.length) {
        v.choices.forEach((c, n) => {
          const tag = c.check ? h('span.chk', { class: c.check.ok ? 'ok' : 'no' }, `[${c.check.label}${c.check.who ? ' · ' + c.check.who : ''}${!c.check.ok && c.check.have != null ? ` · you have ${c.check.have}` : ''}] `) : null;
          choices.append(h('button.choice', { disabled: c.disabled, onclick: () => { nodeId = choose(s, id, nodeId, c.i, g.host); show(); } }, h('span.n', null, n + 1 + '.'), tag, c.text));
        });
      } else choices.append(h('button.choice.cont', { onclick: () => go(v.next) }, v.end ? 'End ›' : 'Continue ›'));
      dlg.append(h('div.dbox', null, v.port ? icon(v.port, 'dport') : null, h('div.dtext', null, v.speaker ? h('div.dname', null, v.speaker) : null, h('div.dline', { class: v.speaker ? '' : 'narr' }, rich(v.text)), choices)));
    };
    show();
  }
  window.addEventListener('keydown', e => {
    if (dlg.classList.contains('hidden') || !modal.classList.contains('hidden')) return;
    const btns = [...dlg.querySelectorAll('button.choice:not(:disabled)')];
    const n = e.key === ' ' || e.key === 'Enter' ? 0 : +e.key - 1;
    const all = [...dlg.querySelectorAll('button.choice')];
    const b = e.key === ' ' || e.key === 'Enter' ? (btns.length === 1 ? btns[0] : null) : all[n];
    if (b && !b.disabled) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); }
  }, true);

  // ---------------- modal plumbing ----------------
  /** A window that appears under a finger that was tapping to walk must not act on that tap: it ignores input for a moment. */
  function arm(el, ms = 320) { el.classList.add('arming'); clearTimeout(el._arm); el._arm = setTimeout(() => el.classList.remove('arming'), ms); }
  let modalOpen = false;
  /** Is this picture the finished painting (and not a stand-in)? Screens that depend on new art fall back to the old layout until it is. */
  const painted = id => { const a = Assets.get(id); return !!a && a.status === 'final'; };
  function showModal(content, { wide = false, onClose = null, dismiss = true, plate = null } = {}) {
    if (!modalOpen) { modalOpen = true; g.blocked++; arm(modal); }
    clear(modal); modal.classList.remove('hidden');
    const box = h('div.mbox', { class: plate ? 'plate' : wide ? 'wide' : '' }, plate ? [h('div.plateart', { style: `background-image:url("${Assets.url(plate)}")` }), h('div.platetext', null, content)] : content);
    modal.classList.toggle('plated', !!plate);
    modal.append(box); modal._onClose = onClose;
    modal._esc = dismiss ? closeModal : null;
    modal.onclick = e => { if (e.target === modal && modal._esc && !modal.classList.contains('arming')) modal._esc(); };
    return box;
  }
  /** Escape / controller B: close the open modal if it may be closed. True when a modal swallowed the press. */
  function dismiss() { if (!modalOpen) return false; modal._esc && modal._esc(); return true; }
  function closeModal() { if (!modalOpen) return; modalOpen = false; g.blocked--; modal.classList.add('hidden'); const f = modal._onClose; modal._onClose = null; f && f(); ui.hudDirty(); }
  function confirm(text, yes, yesLabel = 'Yes', noLabel = 'Cancel') {
    const prev = [...modal.childNodes], wasOpen = modalOpen, prevClose = modal._onClose, prevEsc = modal._esc;
    const restore = () => { if (wasOpen) { clear(modal); modal.append(...prev); modal._onClose = prevClose; modal._esc = prevEsc; } else closeModal(); };
    if (!modalOpen) { modalOpen = true; g.blocked++; }
    clear(modal); modal.classList.remove('hidden'); modal._esc = restore; modal._onClose = null;
    modal.append(h('div.mbox.small', null, h('div.mtext', null, text), h('div.row', null, h('button.act', { onclick: () => { restore(); yes(); } }, yesLabel), h('button.act.ghost', { onclick: restore }, noLabel))));
  }

  // ---------------- loot ----------------
  function openLoot(c, onTake) {
    const go = () => showModal([h('div.mtitle', null, c.name),
      h('div.loot', null, c.gold ? h('div.lrow', null, h('span.coin', null, '◉'), h('div', null, h('b', null, `${c.gold} marks`))) : null,
        (c.loot || []).map(id => { const it = ITEMS[id]; return h('div.lrow', null, icon('ic.it.' + id), h('div', null, h('b.t' + (it.tier || 0), null, it.name), h('div.meta', null, itemSummary(it)), h('div.lore', null, it.lore))); })),
      h('div.row', null, h('button.act', { onclick: () => { ui.audio && ui.audio.play('loot'); closeModal(); onTake(); } }, 'Take all'), h('button.act.ghost', { onclick: closeModal }, 'Leave it'))]);
    if (c.warn) confirm(c.warn + ' Open it anyway?', go, 'Open it', 'Leave it'); else go();
  }

  // ---------------- shop ----------------
  function openShop(id) {
    const s = g.state, shop = SHOPS[id], stock = shopStock(s, id);
    const render = () => {
      const buy = h('div.shopcol', null, h('div.sec', null, shop.name), stock.length ? [...new Set(stock)].map(item => { const it = ITEMS[item], n = stock.filter(x => x === item).length;
        return h('div.lrow', null, icon('ic.it.' + item), h('div', null, h('b.t' + (it.tier || 0), null, it.name, n > 1 ? ` ×${n}` : ''), h('div.meta', null, itemSummary(it))), h('button.small', { disabled: s.gold < it.value, onclick: () => { ui.audio && ui.audio.play('coin'); s.gold -= it.value; addItem(s, item); stock.splice(stock.indexOf(item), 1); render(); } }, `Buy ${it.value}`)); }) : h('div.dim', null, 'Sold out.'));
      const mine = Object.keys(s.inv).filter(i => ITEMS[i].value > 0 && ITEMS[i].type !== 'quest');
      const sell = h('div.shopcol', null, h('div.sec', null, `Your pack · ${s.gold} marks`), mine.length ? mine.map(item => { const it = ITEMS[item], v = Math.max(1, Math.floor(it.value * shop.sellRate));
        return h('div.lrow', null, icon('ic.it.' + item), h('div', null, h('b.t' + (it.tier || 0), null, it.name, s.inv[item] > 1 ? ` ×${s.inv[item]}` : ''), h('div.meta', null, itemSummary(it))), h('button.small', { onclick: () => { ui.audio && ui.audio.play('coin', { pitch: 0.8 }); removeItem(s, item); s.gold += v; stock.push(item); render(); } }, `Sell ${v}`)); }) : h('div.dim', null, 'Nothing to sell.'));
      showModal([h('div.shop', null, buy, sell), h('div.row', null, h('button.act', { onclick: closeModal }, 'Done'))], { wide: true });
    };
    render();
  }

  // ---------------- level up ----------------
  function openLevelUp(charId, after) {
    const c = g.state.chars[charId], cls = CLASSES[c.classId];
    const step = () => {
      const p = pendingChoices(c)[0];
      if (!p) { closeModal(); g.refreshParty(true); after && after(); return; }
      const actor = g.rt.world.byId[charId];
      if (p.type === 'talent') {
        showModal([h('div.mtitle', null, `${c.name.split(' ')[0]}: level ${p.tier} talent`), h('div.small.dim', null, 'Pick one. You can retrain for free at any time outside a fight.'),
          h('div.cards', null, p.options.map(id => { const ab = ABILITIES[id], t = abilityTip(ab, ab.kind === 'active' ? actor : null);
            return h('button.card', { onclick: () => { c.talents[p.tier] = id; step(); } }, icon('ic.ab.' + id), h('b', null, ab.name), h('span.tag', null, ab.kind === 'passive' ? 'Passive' : 'Active'), cls.rec.talents[p.tier] === id ? h('span.tag.on', null, 'Suggested') : null, h('div.meta', null, t.meta), t.lines.map(l => h('div.small', null, l))); }))], { wide: true, dismiss: false });
      } else {
        showModal([h('div.mtitle', null, `${c.name.split(' ')[0]}: +1 attribute`), h('div.small.dim', null, 'Every attribute does something for every class.'),
          h('div.cards.five', null, ATTRS.map(a => h('button.card', { onclick: () => { c.bumps.push(a); step(); } }, h('b', null, `${ATTR_INFO[a].name} ${attrTotal(c, a)} → ${attrTotal(c, a) + 1}`), a === cls.primary ? h('span.tag.on', null, 'Key attribute') : null, h('div.small', null, ATTR_INFO[a].desc))))], { wide: true, dismiss: false });
      }
    };
    step();
  }

  // ---------------- world map ----------------
  function openWorldMap(fromPanel = false) {
    const s = g.state, here = (AREAS[s.areaId] || {}).within || s.areaId;   // inside a house, you are in its town
    const nodes = Object.entries(WORLD_MAP.nodes).filter(([id, n]) => !n.needs || test(s, n.needs));
    const map = h('div.wmap', { style: { backgroundImage: `url(${Assets.url(WORLD_MAP.asset)})`, aspectRatio: `${WORLD_MAP.w} / ${WORLD_MAP.h}` } },
      nodes.map(([id, n]) => h('button.wnode', { class: id === here ? 'here' : '', style: { left: (n.x / WORLD_MAP.w * 100) + '%', top: (n.y / WORLD_MAP.h * 100) + '%' }, onclick: () => { if (id === here) return closeModal(); closeModal(); const entry = id === 'fenward' && here === 'foundry' ? 'east' : id === 'reedmere' && here === 'undercroft' ? 'east' : id === 'shore' && here === 'deep' ? 'south' : n.entry; g.enterArea(id, entry); g.autosave(); } },
        h('span.pin'), h('b', null, n.name), h('span.small', null, id === here ? 'You are here' : s.visited.includes(id) ? 'Travel' : 'Travel (new)'))));
    map.style.setProperty('--ratio', WORLD_MAP.w / WORLD_MAP.h);
    showModal([h('div.mtitle', null, 'The Brinemoor Reach'), map, h('div.row', null, h('button.act.ghost', { onclick: closeModal }, 'Stay here'))], { wide: true, onClose: () => { // step the party back off the exit
      g.exitCooldown = 60; } });
  }

  // ---------------- ending, defeat, install ----------------
  function showSlides(kind, then) {
    const slides = kind === 'final' ? finale(g.state) : interlude(g.state, kind); let i = 0;
    if (ui.audio) ui.audio.setMood('ending');
    // A slide with a wide painting is shown as a full plate: the picture fills the screen and drifts, the words sit on its dark lower third.
    const plateOf = sl => { const id = sl.art && sl.art.startsWith('slide.') ? 'plate.' + sl.art.slice(6) : sl.title === 'Gallows Bridge' ? 'plate.bridge' : sl.title === 'Small Things' ? 'plate.small' : null; return id && painted(id) ? id : null; };
    const show = () => { const sl = slides[i], plate = plateOf(sl); showModal([h('div.mtitle.end', null, sl.title), h('div.slide', null, !plate && sl.art && Assets.get(sl.art) ? icon(sl.art, 'slideart') : null, h('div.endtext', null, sl.text)), h('div.row', null, h('span.dim.small', null, `${i + 1} / ${slides.length}`),
      i < slides.length - 1 ? h('button.act', { onclick: () => { i++; show(); } }, 'Continue ›') : kind === 'final' ? [h('button.act', { onclick: () => { closeModal(); toTitle(); } }, 'Return to title'), h('button.act.ghost', { onclick: closeModal }, 'Keep exploring')] : h('button.act', { onclick: () => { closeModal(); then && then(); } }, kind === 2 ? 'Begin Chapter Two ›' : 'Descend ›'))], { wide: true, dismiss: false, plate }); };
    show();
  }
  function openParty() {
    const s = g.state, all = Object.keys(s.chars).filter(id => id !== 'hero'); let pick = s.party.filter(id => id !== 'hero');
    const render = () => showModal([h('div.mtitle', null, 'Who walks with you?'), h('div.small.dim', null, 'Choose up to three. The others wait at the hearth and keep pace in experience.'),
      h('div.cards', null, all.map(id => { const c = s.chars[id], on = pick.includes(id); return h('button.card', { class: on ? 'on' : '', onclick: () => { if (on) pick = pick.filter(x => x !== id); else if (pick.length < 3) pick.push(id); else return ui.toast('Three companions at most.'); render(); } }, icon('port.' + c.look, 'cport'), h('b', null, c.name), h('div.small', null, `Level ${c.level} ${CLASSES[c.classId].name}`), on ? h('span.tag.on', null, 'In the party') : h('span.tag', null, 'Waiting')); })),
      h('div.row', null, h('button.act', { onclick: () => { closeModal(); g.setParty(pick); } }, 'Set out'), h('button.act.ghost', { onclick: closeModal }, 'Cancel'))], { wide: true });
    render();
  }
  function showDefeat() {
    const order = Object.keys(DIFFICULTY), at = order.indexOf(g.state.settings.difficulty), easier = at > 0 ? order[at - 1] : null;
    const retry = diff => { try { const st = readSave('auto'); if (diff) st.settings.difficulty = diff; closeModal(); g.rt = null; g.start(st, true); if (diff) { g.autosave(true); ui.toast(`Difficulty: ${DIFFICULTY[diff].name}. Change it back under Menu › System.`); } } catch (e) { ui.toast(e.message); } };
    showModal([h('div.mtitle', null, 'The party has fallen'), h('div.mtext', null, 'The quiet closes over you. The last autosave was made just before this fight.'),
      h('div.small.dim', null, 'Tips: pause and focus one enemy at a time, step out of red rings, break casts with a stun, and drink tonics.'),
      h('div.row', null, h('button.act', { onclick: () => retry(null) }, 'Try again'), easier ? h('button.act.ghost', { onclick: () => retry(easier) }, `Try again on ${DIFFICULTY[easier].name}`) : null, h('button.act.ghost', { onclick: () => { closeModal(); toTitle(); } }, 'Title screen'))], { dismiss: false, plate: painted('plate.defeat') ? 'plate.defeat' : null });
  }
  function showInstall() {
    showModal([h('div.mtitle', null, 'Install Bellfall'), h('div.mtext', null, h('b', null, 'iPhone / iPad: '), 'open this page in Safari, tap the Share button, then "Add to Home Screen". Launch it from the icon and turn the phone sideways. It then runs full-screen and works offline.'),
      h('div.mtext', null, h('b', null, 'Android / desktop Chrome: '), 'use the browser menu → "Install app" (or the install icon in the address bar).'),
      h('div.small.dim', null, 'Saves are stored on this device. Use Menu → System → Export save to keep a copy.'), h('div.row', null, h('button.act', { onclick: closeModal }, 'Got it'))]);
  }

  // ---------------- title and character creation ----------------
  function toTitle() {
    if (ui.updateReady) { ui.updateReady = false; location.reload(); return; } // a new build was fetched while playing
    g.rt = null; g.state = null; ui.hud.el.classList.add('hidden');
    if (ui.audio) ui.audio.setMood('title');
    clear(title); title.classList.remove('hidden'); title.style.backgroundImage = `url(${Assets.url('ui.title')})`;
    const last = latestSlot();
    const load = () => showModal([h('div.mtitle', null, 'Load game'), SLOTS.map(sl => { const m = readMeta(sl); return h('div.saverow', null, h('div', null, h('b', null, SLOT_NAMES[sl]), h('div.small.dim', null, m ? `${m.name}, level ${m.level} ${m.cls} · ${m.area}` : 'Empty')), m ? h('button.small', { onclick: () => { try { const st = readSave(sl); closeModal(); begin(st, true); } catch (e) { ui.toast('That save could not be loaded: ' + e.message, 'bad'); } } }, 'Load') : null); }), h('div.row', null, h('button.act.ghost', { onclick: closeModal }, 'Back'))]);
    title.append(h('div.tbox', null, painted('ui.wordmark') ? h('img.wordmark', { src: Assets.url('ui.wordmark'), alt: 'BELLFALL' }) : h('h1', null, 'BELLFALL'), h('div.sub', null, 'A tale of the Brinemoor Reach, in three chapters'),
      last ? h('button.act', { onclick: () => { try { begin(readSave(last.slot), true); } catch (e) { ui.toast('That save could not be loaded: ' + e.message, 'bad'); } } }, `Continue: ${last.name}, level ${last.level} · ${last.area}`) : null,
      h('button.act', { class: last ? 'ghost' : '', onclick: creation }, 'New game'),
      last ? h('button.act.ghost', { onclick: load }, 'Load game') : null,
      h('button.act.ghost', { onclick: async () => { try { begin(await importSave(), true); } catch (e) { ui.toast(e.message); } } }, 'Import a save file'),
      h('button.act.ghost', { onclick: showInstall }, 'How to install'),
      h('div.small.dim', null, `v${ui.build.VERSION} · build ${ui.build.BUILD.slice(0, 7)}${artNote()}`)));
  }
  function begin(state, usePos) { title.classList.add('hidden'); ui.hud.el.classList.remove('hidden'); requestPersistence(); g.start(state, usePos); }

  function creation() {
    const d = { name: '', classId: 'vanguard', background: 'tollhand', look: 'hero_a', difficulty: 'normal', spend: { ...CLASSES.vanguard.rec.attrs }, step: 0 };
    const left = () => ATTR_START_POINTS - Object.values(d.spend).reduce((a, b) => a + b, 0);
    const render = () => {
      clear(title);
      const cls = CLASSES[d.classId];
      const preview = derive(autoLevel(newChar({ id: 'p', name: 'p', classId: d.classId, spend: d.spend, background: d.background })));
      const steps = ['Class', 'Background & attributes', 'Name & look'];
      let content;
      if (d.step === 0) content = h('div.cards.four', null, Object.entries(CLASSES).map(([id, c]) => h('button.card', { class: d.classId === id ? 'on' : '', onclick: () => { d.classId = id; d.spend = { ...c.rec.attrs }; render(); } },
        painted('ui.class.' + id) ? icon('ui.class.' + id, 'cplate') : icon(`pc.${d.look}.${c.armors[c.armors.length - 1]}.${c.weapons[0]}`, 'csprite'), h('b', null, c.name), h('div.small', null, c.desc), h('div.small.dim', null, `Key attribute: ${ATTR_INFO[c.primary].name}. Starts with ${c.kit.map(a => ABILITIES[a].name).join(' and ')}.`))));
      else if (d.step === 1) content = h('div.two', null,
        h('div.col', null, h('div.sec', null, 'Background'), h('div.cards.bg', null, Object.entries(BACKGROUNDS).map(([id, b]) => h('button.card', { class: d.background === id ? 'on' : '', onclick: () => { d.background = id; render(); } }, h('b', null, b.name), h('div.small', null, b.desc), h('div.small.dim', null, Object.entries(b.skills).map(([k, v]) => `${SKILLS[k].name} +${v}`).join(', ')))))),
        h('div.col', null, h('div.sec', null, `Attributes · ${left()} point${left() === 1 ? '' : 's'} left`),
          ATTRS.map(a => { const base = cls.base[a] || 0, v = base + (d.spend[a] || 0);
            return h('div.arow', null, h('div', null, h('b', null, ATTR_INFO[a].name), a === cls.primary ? h('span.tag.on', null, 'Key') : null, h('div.small.dim', null, ATTR_INFO[a].desc)),
              h('button.step', { disabled: !(d.spend[a] > 0), onclick: () => { d.spend[a]--; render(); } }, '−'), h('b.aval', null, v), h('button.step', { disabled: left() <= 0 || v >= ATTR_CAP, onclick: () => { d.spend[a] = (d.spend[a] || 0) + 1; render(); } }, '+')); }),
          h('div.small', null, `Health ${preview.maxHp} · Guard ${preview.guard} · To hit +${preview.acc} · ${Object.entries(preview.skills).map(([k, v]) => `${SKILLS[k].name} ${v}`).join(' · ')}`),
          h('button.small', { onclick: () => { d.spend = { ...cls.rec.attrs }; render(); } }, 'Use suggested spread')));
      else content = h('div.two', null,
        h('div.col', null, h('div.sec', null, 'Name'), h('input.name', { type: 'text', maxLength: 16, placeholder: 'Your hero\'s name', value: d.name, oninput: e => { d.name = e.target.value; }, autocomplete: 'off', autocapitalize: 'words' }),
          h('div.sec', null, 'Look'), h('div.cards.look', null, Object.keys(Assets.byId).filter(k => /^port\.hero_/.test(k) && painted(k)).sort().map(k => k.slice(5)).map(l => h('button.card', { class: d.look === l ? 'on' : '', onclick: () => { d.look = l; render(); } }, icon('port.' + l, 'cport'))))),
        h('div.col', null, h('div.sec', null, 'Difficulty'), h('div.cards.bg', null, Object.entries(DIFFICULTY).map(([id, x]) => h('button.card', { class: d.difficulty === id ? 'on' : '', onclick: () => { d.difficulty = id; render(); } }, h('b', null, x.name), h('div.small', null, x.desc)))),
          h('div.small.dim', null, 'You can change difficulty later, and retrain talents for free.')));
      title.append(h('div.create', null,
        h('div.chead', null, steps.map((t, i) => h('button.ptab', { class: i === d.step ? 'on' : '', onclick: () => { d.step = i; render(); } }, `${i + 1}. ${t}`)), h('button.x.big', { onclick: toTitle }, '✕')),
        h('div.cbody', null, content),
        h('div.cfoot', null, d.step > 0 ? h('button.act.ghost', { onclick: () => { d.step--; render(); } }, '‹ Back') : h('span'),
          d.step < 2 ? h('button.act', { onclick: () => { d.step++; render(); } }, 'Next ›') : h('button.act', { onclick: () => { if (left() > 0) { d.step = 1; render(); return ui.toast(`You still have ${left()} attribute point${left() === 1 ? '' : 's'} to spend.`); } begin(newGame({ name: (d.name || '').trim() || 'Wren', classId: d.classId, spend: d.spend, background: d.background, look: d.look, difficulty: d.difficulty }), false); } }, 'Begin'))));
    };
    render();
  }

  /** Everything needed to chase a bug from a phone: build, device, where the player is, and any recorded errors. */
  // ---- how to play: shown once when it first matters (state.seen), and from the "?" by the ability bar at any time ----
  function movesList(a) {
    const rows = [h('div.move', null, h('span.mi.plain', null, '⚔'), h('div', null, h('b', null, 'Weapon attack'), h('div.small', null, 'Tap any enemy. Your fighter keeps at it until it falls or you give another order.')))];
    for (const id of a.abilities) {
      const ab = ABILITIES[id], t = abilityTip(ab, a);
      rows.push(h('div.move', null, h('span.mi', null, icon('ic.ab.' + id)), h('div', null, h('b', null, t.title), t.meta ? h('span.small.dim', null, '  ' + t.meta) : null, ...t.lines.map(l => h('div.small', null, l)))));
    }
    return rows;
  }
  function showGuide(kind, then) {
    const a = g.focus && g.focus(), who = a ? a.name : 'your fighter';
    const pages = {
      explore: [['Finding your way', [
        h('div.mtext', null, h('b', null, 'Tap the ground'), ' to walk there. ', h('b', null, 'Tap a person, a door or a chest'), ' to go to it and use it.'),
        h('div.mtext', null, h('b', null, 'Press and hold'), ' on anyone or anything to look at it first.'),
        h('div.mtext', null, 'The ', h('b', null, 'eye'), ' button lights up everything nearby you can use. The line at the top of the screen is your current task; tap it for the journal.'),
      ]]],
      combat: [['Steel is drawn', [
        h('div.mtext', null, 'The world has ', h('b', null, 'stopped'), ' so you can think. Nothing moves until you press ', h('b', null, 'Resume'), ', and you can stop it again whenever you like.'),
        h('div.mtext', null, 'A fight runs in rounds of a few seconds. Each fighter does one thing a round: strike, use a skill, or drink a tonic.'),
      ]], ['Giving orders', [
        h('div.mtext', null, h('b', null, 'Tap an enemy'), ' to attack it with your weapon. ', h('b', null, 'Tap the ground'), ' to move.'),
        h('div.mtext', null, h('b', null, 'Tap a skill'), ' along the bottom, then tap its target. A skill that is greyed out is recovering; the number on it counts the rounds.'),
        h('div.mtext', null, h('b', null, 'Tap a portrait'), ' to give orders to someone else. Companions fight sensibly on their own until you do.'),
      ]], [`What ${who} can do`, [...(a ? movesList(a) : []), h('div.small.dim', null, 'Hold any skill to read it again, or tap the ? beside them.')]]],
      moves: [[`What ${who} can do`, a ? movesList(a) : []]],
    }[kind];
    if (!pages) { then && then(); return; }
    let i = 0;
    const show = () => {
      const [title, body] = pages[i], last = i === pages.length - 1;
      showModal([h('div.mtitle', null, title), h('div.guide', null, body), h('div.row', null, pages.length > 1 ? h('span.small.dim', null, `${i + 1} of ${pages.length}`) : null,
        h('button.act', { onclick: () => { if (last) { closeModal(); then && then(); } else { i++; show(); } } }, last ? (kind === 'combat' ? 'To the fight' : 'Close') : 'Next ›'))], { dismiss: kind === 'moves' });
    };
    show();
  }
  /** Show a guide the first time its moment comes in this save. */
  function teach(kind, then) { const s = g.state; if (!s || (s.seen && s.seen[kind]) || (s.settings && s.settings.guides === false)) { then && then(); return false; } (s.seen = s.seen || {})[kind] = 1; showGuide(kind, then); return true; }
  function showReport() {
    const text = ui.problemReport(), ta = h('div.report', null, text);
    const copy = async () => { try { await navigator.clipboard.writeText(text); ui.toast('Copied. Paste it into your message.', 'good'); } catch (e) { const r = document.createRange(); r.selectNodeContents(ta); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); ui.toast('Selected. Tap Copy in the bubble above the text.'); } };
    showModal([h('div.mtitle', null, 'Report a problem'), h('div.small.dim', null, 'Copy this and send it along with what you were doing. It holds no personal information: just the build, your device, where you are in the game, and any errors the game recorded.'), ta,
      h('div.row', null, h('button.act', { onclick: copy }, 'Copy'), h('button.act.ghost', { onclick: closeModal }, 'Close'))], { wide: true });
  }
  return { showGuide, teach, showReport, openDialogue, openLoot, openShop, openLevelUp, openWorldMap, showSlides, openParty, showDefeat, showInstall, confirm, toTitle, closeModal, dismiss };
}
