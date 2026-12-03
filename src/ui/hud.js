// The in-game HUD: portraits, quest line, combat log, ability bar, pause / speed / highlight, toasts, inspect card.
import { h, clear, icon, pressable, glyph } from './dom.js';
import { ABILITIES, STATUSES } from '../data/abilities.js';
import { ITEMS } from '../data/items.js';
import { QUESTS } from '../data/quests.js';
import { COMPANIONS } from '../data/companions.js';
import { ROUND_TICKS } from '../rules/consts.js';
import { pendingChoices, hitChance } from '../rules/rules.js';
import { powerOf, eff } from '../rules/world.js';
import { countItem } from '../game/state.js';
import { avgDice } from '../engine/rng.js';
import { entityVisible } from '../game/area.js';

export function abilityTip(ab, actor) {
  const lines = [ab.desc];
  const meta = [];
  if (ab.kind !== 'passive') {
    meta.push(ab.cast >= 8 ? `Cast ${(ab.cast / 10).toFixed(1)}s` : 'Quick');
    if (ab.cd) meta.push(`Cooldown ${ab.cd} rounds`);
    if (ab.range && ab.range !== 'weapon') meta.push(`Range ${ab.range}`);
    if (ab.attack) meta.push(`vs ${{ guard: 'Guard', body: 'Body', will: 'Will' }[ab.attack.vs]}`);
  }
  if (actor) for (const fx of ab.fx || []) {
    if (fx.dmg) { const base = fx.dmg === 'weapon' ? avgDice(actor.st.dice) + actor.st.dmg : avgDice(fx.dmg) + (fx.power ? powerOf(actor) : 0); lines.push(`≈ ${Math.round(base * (fx.mult || 1))} damage on a hit${fx.flanked ? ` (${Math.round(base * fx.flanked)} if the target is distracted)` : ''}. Your to-hit is +${eff(actor, 'acc') + ((ab.attack && ab.attack.acc) || 0)}.`); }
    if (fx.heal) lines.push(`≈ ${Math.round(avgDice(fx.heal) + (fx.power ? powerOf(actor) : 0))} healing.`);
    if (fx.shield) lines.push(`Absorbs ${fx.shield + (fx.shieldPower || 0) * powerOf(actor)} damage.`);
  }
  return { title: ab.name, meta: meta.join(' · '), lines };
}

export function createHud(root, g, ui) {
  const el = h('div#hud');
  const ports = h('div#portraits'), questline = h('button#questline'), logbox = h('div#logbox'), abil = h('div#abilities'),
    banner = h('div#banner'), inspect = h('div#inspect'), toasts = h('div#toasts'), tip = h('div#tip');
  const btn = (id, ic, label, fn) => { const b = h('button.hbtn', { id, 'aria-label': label, title: label }, glyph(ic)); b.addEventListener('click', fn); return b; };
  const pause = h('button#pause', { 'aria-label': 'Pause' });
  pause.addEventListener('click', () => g.togglePause());
  const speed = h('button.hbtn.txt#speed', { 'aria-label': 'Speed' }, '1×'); speed.addEventListener('click', () => g.cycleSpeed());
  const hl = btn('hl', 'highlight', 'Highlight things you can use', () => g.command('highlight'));
  const all = btn('all', 'all', 'Select the whole party', () => g.selectAll());
  const topright = h('div#topright', null,
    btn('b-journal', 'journal', 'Journal', () => ui.openPanel('journal')), btn('b-inv', 'inventory', 'Inventory', () => ui.openPanel('inventory')),
    btn('b-map', 'map', 'Map', () => ui.openPanel('map')), btn('b-menu', 'menu', 'Menu', () => ui.openPanel('system')));
  const turnbar = h('div#turnbar', null, h('button.act.small', { onclick: () => g.turnAuto() }, 'Let them choose'), h('button.act.ghost.small', { onclick: () => g.turnWait() }, 'Wait'));
  turnbar.style.display = 'none';
  el.append(turnbar, ports, h('div#topleft', null, questline, logbox), topright, abil, h('div#rightcol', null, h('div.row', null, all, hl, speed), pause), banner, inspect, toasts, tip);
  banner.style.display = 'none'; inspect.style.display = 'none';
  root.append(el);
  questline.addEventListener('click', () => ui.openPanel('journal'));
  logbox.addEventListener('click', () => { logbox.classList.toggle('open'); renderLog(); logbox.scrollTop = logbox.scrollHeight; });

  let dirty = true, logDirty = true, portEls = {}, abilEls = [];
  function showTip(t, anchor) {
    clear(tip); tip.append(h('b', null, t.title), t.meta ? h('div.meta', null, t.meta) : null, ...t.lines.map(l => h('div', null, l)));
    tip.style.display = 'block';
    const r = anchor.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(window.innerWidth - tw - 8, r.left + r.width / 2 - tw / 2)) + 'px';
    tip.style.top = Math.max(8, r.top - th - 8) + 'px';
    clearTimeout(showTip.t); showTip.t = setTimeout(() => { tip.style.display = 'none'; }, 6000);
  }
  document.addEventListener('pointerdown', () => { tip.style.display = 'none'; }, true);

  function rebuild() {
    dirty = false;
    const s = g.state, w = g.rt.world;
    // portraits
    clear(ports); portEls = {};
    for (const id of s.party) {
      const c = s.chars[id], a = w.byId[id]; if (!a) continue;
      const hp = h('i'), stat = h('span.pst');
      const b = h('button.port', { class: (g.sel.includes(id) ? 'sel ' : '') + (a.downed ? 'down' : '') }, icon('port.' + c.look, 'pimg'), h('div.hp', null, hp), stat,
        pendingChoices(c).length ? h('span.lvl', null, '▲') : null);
      pressable(b, () => { if (pendingChoices(c).length && !g.rt.world.inCombat && !g.targeting) { g.sel = [id]; ui.openLevelUp(id); } else g.select(id); }, () => ui.openPanel('character', id));
      ports.append(b); portEls[id] = { b, hp, stat };
    }
    // quest line
    const tq = g.tracked;
    if (tq) { const q = QUESTS[tq], st = q.stages[s.quests[tq].stage]; questline.textContent = `◆ ${q.name}: ${st ? st.text : ''}`; questline.style.display = ''; } else questline.style.display = 'none';
    // ability bar
    clear(abil); abilEls = [];
    const f = g.focus();
    if (g.targeting) {
      const ab = ABILITIES[g.targeting.ability];
      abil.append(h('div.targeting', null, `${ab.name}: tap ${ab.target === 'enemy' ? 'an enemy' : ab.target === 'downed' ? 'a fallen ally' : 'an ally (or their portrait)'}`, h('button.small', { onclick: () => { g.targeting = null; dirty = true; } }, 'Cancel')));
    } else if (f && !f.downed) {
      for (const id of f.abilities) {
        const ab = ABILITIES[id], cd = h('span.cd');
        const b = h('button.abil', { 'aria-label': ab.name }, icon('ic.ab.' + id), cd, h('span.an', null, ab.name));
        pressable(b, () => g.useAbility(f.id, id), () => showTip(abilityTip(ab, f), b));
        abil.append(b); abilEls.push({ id, b, cd });
      }
      const q = h('button.abil.help', { 'aria-label': 'What can I do?' }, h('span.qm', null, '?'), h('span.an', null, 'Moves')); q.addEventListener('click', () => ui.showGuide('moves')); abil.prepend(q);
      const tonic = g.pickTonic(f);
      if (tonic) { const b = h('button.abil.item', { 'aria-label': 'Drink a tonic' }, icon('ic.it.' + tonic), h('span.cnt', null, '×' + g.tonicCount()), h('span.an', null, 'Tonic'));
        pressable(b, () => { const t = g.pickTonic(g.focus()); if (t) g.useItem(t, g.focus().id); }, () => { const t = ITEMS[g.pickTonic(g.focus()) || tonic]; showTip({ title: t.name, meta: `Heals ${t.heal}`, lines: [t.lore, 'Uses the smallest tonic that will do the job. In a fight, drinking costs part of a round.'] }, b); }); abil.append(b); }
    }
    hl.classList.toggle('on', g.highlight);
    all.classList.toggle('on', g.sel.length === s.party.length && s.party.length > 1);
    speed.textContent = g.speedMul === 0.5 ? '½×' : g.speedMul + '×';
    speed.classList.toggle('on', g.speedMul !== 1);
  }
  function renderLog() {
    logDirty = false;
    const open = logbox.classList.contains('open'), lines = g.log.slice(open ? -120 : -3);
    clear(logbox);
    for (const l of lines) logbox.append(h('div.l', { class: l.cls }, l.text));
    if (open) logbox.scrollTop = logbox.scrollHeight;
  }
  function update() {
    if (!g.rt) return;
    if (dirty) rebuild();
    if (logDirty) renderLog();
    const w = g.rt.world;
    for (const [id, p] of Object.entries(portEls)) {
      const a = w.byId[id]; if (!a) continue;
      const f = Math.max(0, a.hp / a.maxHp);
      p.hp.style.width = (f * 100).toFixed(0) + '%'; p.hp.style.background = f > 0.5 ? '#5fd46a' : f > 0.25 ? '#e0b83c' : '#e0503c';
      const key = a.statuses.map(s => s.id).join(',') + (a.cast && a.cast.ability !== 'basic' ? '|' + a.cast.ability : '');
      if (p.key !== key) { p.key = key; clear(p.stat); for (const s of a.statuses) p.stat.append(icon('ic.st.' + s.id, 'sti')); if (a.cast && a.cast.ability !== 'basic') p.stat.append(h('span.casting', null, ABILITIES[a.cast.ability].name)); }
      p.b.classList.toggle('down', a.downed);
    }
    const f = g.focus();
    if (f) for (const e of abilEls) {
      const cd = f.cds[e.id] || 0, sil = f.statuses.some(s => STATUSES[s.id].noAbility), casting = f.cast && f.cast.ability === e.id, queued = f.intent && f.intent.ability === e.id;
      const txt = cd > 0 ? String(Math.ceil(cd / ROUND_TICKS)) : '';
      if (e.cd.textContent !== txt) e.cd.textContent = txt;
      e.b.classList.toggle('off', cd > 0 || sil); e.b.classList.toggle('act', !!(casting || queued));
    }
    const pausedNow = g.paused;
    if (pause._p !== pausedNow) { pause._p = pausedNow; clear(pause).append(glyph(pausedNow ? 'play' : 'pause'), h('span', null, pausedNow ? 'Resume' : 'Pause')); pause.classList.toggle('on', pausedNow); }
    const ta = g.paused && g.turn ? w.byId[g.turn] : null;
    const bt = ta ? `${ta.name.split(' ')[0].toUpperCase()}'S TURN · move, attack or use an ability` : g.paused ? (w.inCombat ? 'PAUSED · give orders, then resume' : 'PAUSED') : '';
    if (turnbar._on !== !!ta) { turnbar._on = !!ta; turnbar.style.display = ta ? '' : 'none'; }
    if (banner.textContent !== bt) { banner.textContent = bt; banner.style.display = bt ? '' : 'none'; el.classList.toggle('paused', !!bt); }
  }
  function toast(text, cls = '') {
    const t = h('div.toast', { class: cls }, text);
    toasts.append(t);
    while (toasts.children.length > 4) toasts.firstChild.remove();
    setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3200);
  }
  function showInspect(p) {
    clear(inspect);
    if (!p) { inspect.style.display = 'none'; return; }
    inspect.style.display = '';
    const close = h('button.x', { onclick: () => showInspect(null) }, '✕');
    if (p.kind === 'actor') {
      const a = p.ref;
      inspect.append(close, h('b', null, a.name), ...g.describeActor(a).map(l => h('div', null, l)));
      if (a.lore) inspect.append(h('div.lore', null, a.lore));
      if (a.team === 'enemy') { const abs = (a.abilities || []).map(id => ABILITIES[id]); if (abs.length) inspect.append(h('div.meta', null, 'Watch for: ' + abs.map(x => x.name).join(', '))); }
      if (a.team === 'party') {
        const row = h('div.row');
        if (!a.isHero && COMPANIONS[a.id] && !g.rt.world.inCombat) row.append(h('button.small', { onclick: () => { showInspect(null); g.talk('talk_' + a.id); } }, 'Talk'));
        row.append(h('button.small', { onclick: () => { showInspect(null); ui.openPanel('character', a.id); } }, 'Character sheet'));
        inspect.append(row);
      }
    } else if (p.kind === 'exit') inspect.append(close, h('b', null, 'Way out'), h('div', null, p.ref.label));
    else {
      const e = p.ref;
      inspect.append(close, h('b', null, e.name));
      if (p.kind === 'npc') inspect.append(h('div', null, 'Tap to talk.'));
      if (p.kind === 'container') inspect.append(h('div', null, g.state.opened[e.id] ? 'Empty.' : e.lock ? `Locked: needs Tinker ${e.lock.tinker}.` : 'Tap to open.'));
      if (p.kind === 'interactable') inspect.append(h('div', null, 'Tap to examine.'));
    }
  }
  return { update, toast, showInspect, dirty: () => { dirty = true; }, logDirty: () => { logDirty = true; }, el };
}
