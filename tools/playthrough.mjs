#!/usr/bin/env node
// Plays the whole slice start to finish in headless Chrome at iPhone landscape size, using real touch taps for
// movement, targeting, dialogue and menus, and saves screenshots to shots/.
// Usage: node tools/playthrough.mjs [class] [--speed 16] [--browser webkit] [--port 8137] [--shots shots] [--peace] [--keeper]
// `--browser webkit` runs the same playthrough in Safari's engine (npx playwright-core install webkit).
import fs from 'node:fs';
import { chromium, webkit } from 'playwright-core';
import { serve } from './serve.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const HERO_CLASS = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'Vanguard';
const SPEED = +arg('speed', 16), PORT = +arg('port', 8137), VW = +arg('w', 844), VH = +arg('h', 390), SHOTS = arg('shots', 'shots'), WEBKIT = arg('browser', 'chrome') === 'webkit';
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
fs.rmSync(SHOTS, { recursive: true, force: true }); fs.mkdirSync(SHOTS, { recursive: true });
const srv = await serve(PORT);
const browser = WEBKIT ? await webkit.launch() : await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [], surprises = []; let shotN = 0, defeats = 0;
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
const log = (...a) => console.log(`[${new Date().toISOString().slice(14, 19)}]`, ...a);
const sleep = ms => page.waitForTimeout(ms);
const shot = async name => { await page.screenshot({ path: `${SHOTS}/${String(++shotN).padStart(2, '0')}-${name}.png` }); };
const vis = sel => page.locator(sel).first().isVisible().catch(() => false);
const tap = async sel => { const l = page.locator(sel).first(); await l.tap({ timeout: 4000 }); };
const S = () => page.evaluate(() => {
  const { game: g } = window.__bellfall; if (!g.rt) return { title: true };
  const w = g.rt.world, h = w.byId.hero;
  return { area: g.state.areaId, inCombat: w.inCombat, paused: g.paused, dlg: g.dialogueOpen, blocked: g.blocked, hx: h.x, hy: h.y, hp: h.hp / h.maxHp, down: h.downed, level: g.state.chars.hero.level, xp: g.state.xp, gold: g.state.gold, over: g.over, party: g.state.party.slice(), flags: g.state.flags, quests: g.state.quests, dead: g.state.dead, ticks: g.state.ticks,
    lowest: Math.min(...w.actors.filter(a => a.team === 'party' && !a.downed).map(a => a.hp / a.maxHp)), tonics: g.tonicCount(), lapsed: w.lapsed };
});
const setSpeed = () => page.evaluate(sp => { const g = window.__bellfall.game; if (g.rt) { g.speedMul = sp; } }, SPEED);

/** Tap a world position with a real touch. Moves the camera first so the point is on screen and clear of the HUD. */
async function tapWorld(x, y) {
  const p = await page.evaluate(([x, y]) => {
    const g = window.__bellfall.game; g.cam.follow = false; g.cam.x = x; g.cam.y = y + 20; g.zoomBy(1, 0, 0);
    let s = g.worldToScreen(x, y);
    const el = document.elementFromPoint(s.x, s.y);
    if (!el || el.id !== 'view') { g.cam.x = x - 120; g.cam.y = y - 40; g.zoomBy(1, 0, 0); s = g.worldToScreen(x, y); }
    const el2 = document.elementFromPoint(s.x, s.y);
    return { ...s, ok: !!el2 && el2.id === 'view', what: el2 ? el2.id || el2.className : null };
  }, [x, y]);
  if (!p.ok) { log('  (tap blocked by', p.what, 'at', Math.round(p.x), Math.round(p.y), ')'); return false; }
  await page.touchscreen.tap(p.x, p.y);
  return true;
}
const entityPos = (id) => page.evaluate(id => {
  const g = window.__bellfall.game, rt = g.rt;
  const e = [...rt.npcs, ...rt.interactables, ...rt.containers].find(o => o.id === id);
  if (e) return { x: e.x, y: e.y - 16 };
  const a = rt.world.actors.find(o => o.alive && !o.removed && (o.defId === id || o.id === id));
  return a ? { x: a.x, y: a.y - 26 } : null;
}, id);

let prefs = [], travelTo = null, openWarned = false, slideShots = 3;
/** Deal with whatever is on screen: defeat, loot, level-up, map, dialogue, combat. Returns what it handled, or null. */
async function settle() {
  if (await vis('#modal:not(.hidden)')) {
    const txt = await page.locator('#modal').innerText();
    if (txt.includes('Try again')) { defeats++; log('  DEFEAT #' + defeats); await shot('defeat'); await tap('#modal >> text=Try again'); await sleep(600); await setSpeed(); return 'defeat'; }
    if (txt.includes('Begin Chapter') || txt.includes('Descend ›')) { await shot('chapter'); await tap('#modal button.act'); await sleep(700); await setSpeed(); return 'chapter'; }
    if (txt.includes('Continue ›')) { if (slideShots-- > 0) await shot('slide'); await tap('#modal >> text=Continue ›'); return 'slide'; }
    if (txt.includes('Set out')) { await shot('party-swap'); const v = page.locator('#modal .card:has-text("Veyra")'); if (await v.locator('text=Waiting').count()) { await tap('#modal .card:has-text("Sable")'); await v.tap(); } await shot('party-swap2'); await tap('#modal >> text=Set out'); await sleep(400); await setSpeed(); return 'party'; }
    if (txt.includes('Return to title')) return null;
    if (txt.includes('Take all')) { await tap('#modal >> text=Take all'); return 'loot'; }
    if (txt.includes('Open it')) { await tap('#modal >> text=' + (openWarned ? 'Open it' : 'Leave it')); return 'confirm'; }
    if (await vis('#modal .wmap')) { if (travelTo) { await tap(`#modal .wnode:has-text("${travelTo}")`); travelTo = null; await sleep(500); await setSpeed(); } else { const at = await S(); surprises.push(`world map opened by itself in ${at.area} at ${Math.round(at.hx)},${Math.round(at.hy)}`); log('  SURPRISE: the world map opened without being asked for'); await shot('surprise-map'); await tap('#modal >> text=Stay here'); } return 'map'; }
    if (await vis('#modal .cards')) { const sug = page.locator('#modal .card:has-text("Suggested"), #modal .card:has-text("Key attribute")').first(); if (await sug.isVisible().catch(() => false)) await sug.tap(); else await tap('#modal .card'); return 'level'; }
    if (txt.includes('Done')) { await tap('#modal >> text=Done'); return 'shop'; }
    if (txt.includes('Got it')) { await tap('#modal >> text=Got it'); return 'info'; }
    if (!surprises.includes('unknown modal: ' + txt.slice(0, 60))) { surprises.push('unknown modal: ' + txt.slice(0, 60)); await shot('surprise-modal'); }
    return 'modal?';
  }
  if (await vis('#dlg:not(.hidden)')) {
    const btns = await page.locator('#dlg button.choice').evaluateAll(els => els.map(e => ({ t: e.innerText, d: e.disabled, cont: e.classList.contains('cont') })));
    let idx = -1;
    for (const p of prefs) { idx = btns.findIndex(b => !b.d && b.t.includes(p)); if (idx >= 0) { prefs = prefs.filter(x => x !== p); break; } }
    if (idx < 0) idx = btns.findIndex(b => b.cont);
    if (idx < 0) { for (let i = btns.length - 1; i >= 0; i--) if (!btns[i].d) { idx = i; break; } }
    await page.locator('#dlg button.choice').nth(idx).tap();
    return 'dlg';
  }
  const s = await S();
  if (s.title) return null;
  if (s.inCombat) {
    if (s.paused) await tap('#pause');
    if (s.lowest < 0.4 && s.tonics > 0 && Math.random() < 0.5) { // drink: select the most hurt, tap the tonic button
      const idx = await page.evaluate(() => { const g = window.__bellfall.game; const L = g.state.party.map(id => g.rt.world.byId[id]); let b = 0; L.forEach((a, i) => { if (!a.downed && a.hp / a.maxHp < L[b].hp / L[b].maxHp || L[b].downed) b = i; }); return b; });
      await page.locator('#portraits .port').nth(idx).tap().catch(() => {});
      await page.locator('#abilities .abil.item').first().tap({ timeout: 800 }).catch(() => {});
      await page.locator('#portraits .port').first().tap().catch(() => {});
    }
    return 'combat';
  }
  if (s.blocked) return null;
  const badge = page.locator('#portraits .port:has(.lvl)').first();
  if (await badge.isVisible().catch(() => false)) { await badge.tap({ timeout: 2000 }).catch(() => {}); await sleep(120); if (!(await vis('#modal:not(.hidden)'))) await badge.tap({ timeout: 2000 }).catch(() => {}); await sleep(150); return 'levelopen'; }
  return null;
}
async function idle(ms = 400) { for (let t = 0; t < ms; t += 120) { const r = await settle(); await sleep(r ? 90 : 120); } }
async function untilQuiet(max = 240000) {
  const t0 = Date.now(); let quiet = 0;
  while (Date.now() - t0 < max) { const r = await settle(); if (r) quiet = 0; else if (++quiet > 3) return; await sleep(r === 'combat' ? 200 : 100); }
  throw new Error('untilQuiet timed out');
}
/** Walk the party to a cell, handling anything that happens on the way. */
async function goTo(cx, cy, { radius = 56, max = 90000, until = null } = {}) {
  const tx = cx * 32 + 16, ty = cy * 32 + 16; let t0 = Date.now(), lastTap = 0, area = (await S()).area, taps = 0, lastD = 1e9;
  for (;;) {
    if (Date.now() - t0 > max) throw new Error(`goTo(${cx},${cy}) timed out at ${JSON.stringify(await S().then(s => [Math.round(s.hx / 32), Math.round(s.hy / 32), s.area]))}`);
    const t1 = Date.now(), r = await settle();
    if (r) { lastTap = 0; await sleep(r === 'combat' ? 200 : 100); if (r === 'combat' || r === 'defeat') t0 += Date.now() - t1; continue; }   // a fight on the way (or two lost ones) is not time spent walking
    const s = await S();
    if (s.area !== area) return 'area';
    if (until && s.flags[until]) return 'until';
    const dd = Math.hypot(s.hx - tx, s.hy - ty);
    if (dd <= radius) return 'ok';
    if (Date.now() - lastTap > 1200) { if (taps > 2 && dd < 130 && Math.abs(dd - lastD) < 2) return 'near'; lastD = dd; taps++; await page.locator('#all').tap().catch(() => {}); const o = [[0, 0], [44, 0], [-44, 0], [0, 44], [0, -44]][taps % 5]; await tapWorld(tx + o[0], ty + o[1]); lastTap = Date.now(); }
    await sleep(120);
  }
}
/** Tap an NPC / object / enemy by id and resolve what follows. */
async function use(id, choicePrefs = [], { expect = 'any' } = {}) {
  prefs = choicePrefs.slice(); log('use', id);
  for (let tries = 0; tries < 12; tries++) {
    await untilQuiet();
    const p = await entityPos(id); if (!p) throw new Error('no entity ' + id);
    await page.locator('#all').tap().catch(() => {});
    await tapWorld(p.x, p.y);
    for (let i = 0; i < 80; i++) { await sleep(150); if (await vis('#dlg:not(.hidden)') || await vis('#modal:not(.hidden)') || (await S()).inCombat) { await untilQuiet(); return; } }
  }
  throw new Error('could not use ' + id);
}
/** Walk through a door (an exit that leads straight to another area). */
async function door(cx, cy, to) { if (!(await page.evaluate(a => window.__bellfall.hasArea(a), to)) || (await S()).area === to) return; log('door ->', to); await untilQuiet(); for (let i = 0; i < 4 && (await S()).area !== to; i++) { await goTo(cx, cy, { radius: 10, max: 40000 }); await sleep(500); } const s = await S(); if (s.area !== to) throw new Error('door to ' + to + ' did not open; in ' + s.area); await setSpeed(); await untilQuiet(); }
async function travel(exitCell, node) { travelTo = node; log('travel ->', node); const r = await goTo(exitCell[0], exitCell[1], { radius: 20 }); await sleep(400); await untilQuiet(); await setSpeed(); const s = await S(); log('  now in', s.area); }
async function autoEquip() {
  const n = await page.evaluate(() => {
    const { game: g, api } = window.__bellfall, s = g.state; let n = 0;
    const order = ['hero', ...s.party.filter(x => x !== 'hero')];
    for (const slot of ['weapon', 'armor', 'offhand', 'trinket']) for (const id of order) {
      const c = s.chars[id], cur = api.ITEMS[c.equip[slot]];
      const best = Object.keys(s.inv).map(k => api.ITEMS[k]).filter(it => ({ weapon: 'weapon', armor: 'armor', shield: 'offhand', trinket: 'trinket' })[it.type] === slot && api.canEquip(c, it) && (!cur || (it.tier || 0) > (cur.tier || 0))).sort((a, b) => (b.tier || 0) - (a.tier || 0))[0];
      if (best && api.equip(s, id, best.id)) n++;
    }
    g.refreshParty(); return n;
  });
  if (n) log('  equipped', n, 'upgrades');
}
/** Fight a talk-started boss, retrying after defeats; after three losses drop to Story difficulty through the menu. */
async function boss({ done, met, id, at, say, back }) {
  for (let attempt = 1; attempt <= 7 && !(await S()).flags[done]; attempt++) {
    const d0 = defeats;
    if (attempt === 4) { log('  switching to Story difficulty'); await untilQuiet(); await tap('#b-menu'); await sleep(200); await tap('#panel .chip:has-text("Story")'); await sleep(100); await shot('difficulty'); await tap('#panel button.x'); await page.evaluate(() => { const g = window.__bellfall.game; g.setParty(g.state.party.filter(x => x !== 'hero')); }); await setSpeed(); }
    prefs = say.slice();
    if (!(await S()).flags[met]) { await goTo(at[0], at[1], { radius: 40, until: done }); await sleep(400); await shot(id); }
    else { const p = await entityPos(id); await page.locator('#all').tap().catch(() => {}); await tapWorld(p.x, p.y); }
    for (let i = 0; i < 60; i++) { await sleep(200); if ((await S()).inCombat) break; await settle(); }
    await sleep(1200); if (attempt === 1) await shot(id + '-fight');
    for (let i = 0; i < 2500; i++) { const r = await settle(); const s = await S(); if (defeats > d0 || s.flags[done]) break; await sleep(r === 'combat' ? 200 : 100); }
    await sleep(300);
    log('  ' + id + ' attempt', attempt, (await S()).flags[done] ? 'WON' : 'lost');
  }
  if (!(await S()).flags[done]) throw new Error('could not beat ' + id);
}
const report = async label => { const s = await S(); log(`${label}: L${s.level} xp ${s.xp} gold ${s.gold} party [${s.party}] defeats ${defeats}`); if (s.lapsed && !surprises.includes('a fight lapsed in ' + s.area)) { surprises.push('a fight lapsed in ' + s.area); log('  SURPRISE: a fight broke off unfinished in', s.area); } return s; };

try {
  // ---------- title and creation ----------
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('#title .tbox', { timeout: 20000 });
  await sleep(400); await shot('title');
  await tap('text=How to install'); await sleep(200); await shot('install'); await tap('text=Got it');
  await tap('text=New game'); await sleep(200);
  await tap(`.create .card:has-text("${HERO_CLASS}")`); await sleep(150); await shot('create-class');
  await tap('text=Next ›'); await sleep(150); await shot('create-attrs');
  await tap('text=Next ›'); await sleep(150);
  await page.fill('input.name', 'Kestrel'); await shot('create-name');
  await tap('text=Begin'); await page.waitForFunction(() => window.__bellfall.game.rt, null, { timeout: 10000 });
  await page.evaluate(() => { window.__bellfall.game.state.settings.guides = false; });   // the bot has read the manual
  await sleep(500); await shot('intro');
  await setSpeed();
  await untilQuiet(); await shot('town-start');
  // long-press inspect on Brin
  { const p = await entityPos('brin'); const sp = await page.evaluate(([x, y]) => window.__bellfall.game.worldToScreen(x, y), [p.x, p.y]);
    await page.mouse.move(sp.x, sp.y); await page.mouse.down({ button: 'right' }); await page.mouse.up({ button: 'right' }); await sleep(200); await shot('inspect'); }
  await page.locator('#hl').tap(); await sleep(200); await shot('highlight'); await page.locator('#hl').tap();
  // settings: let the hero use abilities automatically (the bot cannot think tactically)
  await tap('#b-menu'); await sleep(200); await shot('system');
  await tap('label.tog:has-text("Hero uses abilities automatically")'); await tap('label.tog:has-text("Hero steps out")');
  await tap('#panel .saverow:has-text("Slot 1") >> text=Save'); await sleep(150);
  await tap('#panel button.x'); await sleep(150);

  // ---------- Brinemoor ----------
  await door(8, 10, 'reevehall'); await shot('reeve-hall');
  await use('reeve', ['What has a bell', 'Tell me what you need done']);
  await door(23, 22, 'brinemoor');
  await report('got quest');
  if (await page.evaluate(() => window.__bellfall.hasArea('dryrope'))) { await door(35, 10, 'dryrope'); await shot('inn'); await use('merrin', ['A bed', 'What are people saying', 'Nothing just now']); await door(23, 22, 'brinemoor'); }
  await use('wenna', ['Who took the Tongue', 'Thank you']);
  await use('low_bell'); await sleep(300); await shot('first-fight');
  await untilQuiet(); await report('after hushlings');
  await use('ilse', ['I\'m going to the Foundry']);
  await door(8, 10, 'reevehall');
  await use('reeve', ['I\'ll find it']);
  await door(23, 22, 'brinemoor');
  await report('after writ'); await untilQuiet(); await shot('levelled');
  await use('sable', ['A fair cut']);
  await use('carrow', ['I\'ll look into it']);
  await use('pell', ['Carrow is telling', '(Look closely', 'Honest weights', 'Just looking']);
  await use('hobb', ['Show me what you have']); await sleep(200);
  await use('ansel', ['I\'ll look for it']);
  await use('bm_crate');
  await use('odo', ['glad of a shield']);
  await report('party assembled'); await shot('party');
  // look at the panels
  await tap('#b-inv'); await sleep(250); await shot('inventory');
  await page.locator('#panel .grid .item').first().tap().catch(() => {}); await sleep(150); await shot('inventory-item');
  await tap('#panel .ptab:has-text("Character")'); await sleep(200); await shot('character');
  await tap('#panel .ptab:has-text("Journal")'); await sleep(200); await shot('journal');
  await tap('#panel .ptab:has-text("Map")'); await sleep(400); await shot('map');
  await tap('#panel button.x'); await sleep(150);
  await travel([46, 15], 'The Fenward');

  // ---------- Fenward ----------
  await shot('fenward'); await untilQuiet();
  await goTo(17, 13); await sleep(300); await shot('hounds'); await untilQuiet(); await report('after hounds');
  await goTo(19, 22); await sleep(200); await shot('wreck'); await untilQuiet(); await report('after leeches');
  await use('fw_ferrybox'); await autoEquip();
  await goTo(30, 12);
  prefs = (await S()).party.includes('sable') && process.argv.includes('--peace') ? ['this one\'s yours'] : ['We\'re crossing'];
  await goTo(37, 16, { radius: 80 }); await sleep(400); await shot('bridge'); await untilQuiet();
  if (!(await S()).flags.bridge_clear) { log('  bridge not clear yet; talking to Hesk'); await use('hesk', defeats >= 2 ? ['this one\'s yours', 'We\'re crossing'] : ['We\'re crossing']); await untilQuiet(); }
  if (!(await S()).flags.bridge_clear) { await use('hesk', ['this one\'s yours', 'We\'re crossing']); await untilQuiet(); }
  await report('after bridge'); await shot('bridge-done');
  await use('fw_camp'); await autoEquip();
  await goTo(54, 16); await untilQuiet();
  await goTo(58, 16); await sleep(300); await shot('hushed'); await untilQuiet(); await report('after hushed');
  await use('fw_hollow');
  await use('shrine', ['Read the worn dedication', 'Leave']); await autoEquip();
  // fast travel home to return the lantern, then on to the Foundry
  await travel([95, 16], 'Brinemoor');
  await use('ansel', ['It\'s yours. Light it']);
  await use('hobb', ['Show me what you have']);
  await report('back in town');
  await travel([46, 15], 'The Drowned Foundry');

  // ---------- Foundry ----------
  await shot('foundry'); await untilQuiet();
  await goTo(24, 56); await sleep(300); await shot('hall'); await untilQuiet(); await report('after hall');
  await use('fd_hall'); await autoEquip();
  await goTo(24, 45); await untilQuiet();
  await goTo(24, 42); await sleep(500); await shot('sexton'); await untilQuiet(); await report('after sexton'); await autoEquip();
  await use('plaque', ['"Fed"?', 'Move on']);
  await use('reliquary_lock', ['Use the Reliquary Key', 'Work the lock']);
  await use('fd_coffer', ['People have to know']); await autoEquip(); await shot('ledger');
  await goTo(37, 38); prefs = ['Odo. Say his name', '(Sing the eighth note', 'It isn\'t him any more'];
  await goTo(40, 38, { radius: 50 }); await sleep(300); await shot('tam'); await untilQuiet(); await report('after Tam');
  await use('fd_quarters'); await autoEquip();
  await goTo(24, 30); await goTo(24, 27, { radius: 50 }); await sleep(300); await shot('gallery'); await untilQuiet(); await report('after gallery');
  await use('fd_gallery'); await autoEquip();
  await use('fd_landing');
  await goTo(24, 20, { radius: 40 }); await sleep(300); await shot('gatewarden'); await untilQuiet(); await report('after gatewarden'); await autoEquip();
  await tap('#b-inv'); await sleep(250); await shot('inventory-late'); await tap('#panel .ptab:has-text("Character")'); await sleep(200); await shot('character-late'); await tap('#panel button.x');
  await goTo(24, 13);
  await boss({ done: 'cantor_done', met: 'met_cantor', id: 'cantor', at: [24, 10], say: ['Stand aside or fall'], back: async () => { travelTo = 'The Fenward'; await goTo(24, 63, { radius: 20 }); await sleep(400); await untilQuiet(); await travel([95, 16], 'The Drowned Foundry'); await goTo(24, 44); await goTo(24, 30); await goTo(24, 20); await goTo(24, 13); } });
  await report('after cantor');
  // ---------- the choice, and on to Chapter Two ----------
  prefs = ['Carry the Tongue yourself', 'Break the bell'];
  // the victory lines can still be on screen here, and a tap on the bell behind them does nothing: clear them first, and tap again if nothing opened
  const ringBell = async () => { await untilQuiet(); const p = await entityPos('the_bell'); if (!p) return; await page.locator('#all').tap().catch(() => {}); await tapWorld(p.x, p.y); for (let i = 0; i < 60 && !(await vis('#dlg:not(.hidden)')); i++) await sleep(150); };
  await ringBell();
  await shot('final-choice');
  for (let i = 0, idle = 0; i < 400 && (await S()).area !== 'reedmere'; i++) { const did = await settle(); idle = did ? 0 : idle + 1; if (idle > 25 && !(await S()).flags.ch2) { idle = 0; await ringBell(); } await sleep(120); }
  const c1 = await S(); log('CHAPTER ONE DONE', c1.quests.bell, 'ticks', c1.ticks);

  // ---------- Chapter Two: Stiltwick ----------
  await untilQuiet(); await shot('stiltwick');
  await use('dallow', ['Who are the Listeners', 'Open the Stair']);
  await use('oon', ['You\'re losing names', 'Rest, Mother']);
  await use('veyra', ['Come with us']);
  await use('marl', ['I\'ll find the post']);
  await use('hearth', ['Choose who travels']); await untilQuiet();
  await use('gull', ['Let\'s see it']);
  await report('stiltwick party'); await shot('stiltwick-party');
  await goTo(30, 15); await goTo(33, 13); await sleep(300); await untilQuiet(); await report('after stalkers');
  await use('rm_nest'); await use('moor_post'); await autoEquip();
  prefs = ['Gone. That bronze'];
  await goTo(35, 17, { radius: 60 }); await sleep(400); await shot('quay'); await untilQuiet();
  for (let i = 0; i < 4 && !(await S()).flags.pickers_done; i++) { await use('quay', ['Gone. That bronze']); await untilQuiet(); }
  await report('after pickers'); await use('rm_haul'); await autoEquip();
  await use('marl', ['Pip. His name']);
  await use('dallow');
  await goTo(36, 15); await goTo(39, 15, { radius: 70 }); await sleep(300); await untilQuiet(); await report('after echoes');
  // ---------- the Drowned Orchard: companion quests ----------
  await page.evaluate(() => { const g = window.__bellfall.game; g.setParty(['odo', 'sable', 'ilse']); }); await setSpeed(); await untilQuiet();
  await travel([13, 28], 'The Drowned Orchard'); await shot('orchard'); await untilQuiet();
  prefs = ['Odo. They\'re your watch', 'Deserters hang'];
  await goTo(12, 14); await goTo(14, 11, { radius: 40 }); await sleep(400); await shot('corrin'); await untilQuiet();
  if (!(await S()).flags.muster_done) { await use('corrin', ['Odo. They\'re your watch', 'Deserters hang']); await untilQuiet(); }
  await use('or_camp'); await use('old_hives', ['Say his name aloud', '(Say his name yourself']);
  prefs = process.argv.includes('--peace') ? ['Sable. It\'s your boat', 'We\'re taking the boat'] : ['We\'re taking the boat'];
  await goTo(20, 21); await goTo(25, 21, { radius: 40 }); await sleep(400); await untilQuiet();
  for (let i = 0; i < 3 && !(await S()).flags.share_done; i++) { await use('brand', ['We\'re taking the boat']); await untilQuiet(); }
  await report('after assessor');
  await use('tuning_stone', ['Ilse. If you want to try it', 'Read the cutting', 'Leave it']); await sleep(500); await untilQuiet(); await report('after tuning stone'); await autoEquip();
  if (process.argv.includes('--keeper')) { await goTo(39, 19); await sleep(300); await untilQuiet(); await use('or_keeper'); await report('after keeper'); }
  await travel([0, 16], 'Stiltwick');
  await use('oon', ['I brought the wax', 'Rest well']);
  await use('hearth', ['Choose who travels']); await untilQuiet();
  await goTo(30, 15); await goTo(42, 15);
  await travel([46, 15], 'The Undercroft');
  // ---------- the Undercroft ----------
  await shot('undercroft'); await untilQuiet();
  await goTo(24, 27, { radius: 50 }); await sleep(300); await untilQuiet(); await report('after choir');
  await use('uc_chapel'); await use('uc_vestry'); await use('roll', ['Read the last entries', 'Move on']); await autoEquip();
  await goTo(24, 19); await goTo(24, 17, { radius: 50 }); await sleep(300); await shot('frame'); await untilQuiet(); await report('after frame');
  await use('uc_dais'); await autoEquip();
  await use('door_names', ['Veyra. The roll', '(Open Oren', '(Say the names', 'Break it down']); await untilQuiet(); await shot('name-door');
  await goTo(24, 12);
  await boss({ done: 'warden_done', met: 'met_warden', id: 'warden', at: [24, 8], say: process.argv.includes('--peace') ? ['Neither. I came to ask', 'Stand aside. I\'m going below'] : ['Stand aside. I\'m going below'], back: null });
  for (let i = 0; i < 400 && (await S()).area !== 'shore'; i++) { await settle(); await sleep(120); }
  await report('CHAPTER TWO DONE');
  // ---------- Chapter Three: the Quiet Deep ----------
  await untilQuiet(); await shot('shore');
  await use('last_fire', ['Sit with Odo', 'Sit with Ilse', 'Sit with Veyra', 'Sit with Sable', 'Go on']); await untilQuiet();
  await use('king', process.argv.includes('--peace') ? ['Take mine', 'Let me think'] : ['You had your name']); await sleep(400); await shot('king'); await untilQuiet();
  await use('sh_court'); await report('after king');
  await goTo(26, 11, { radius: 50 }); await sleep(300); await untilQuiet(); await use('sh_wrack'); await report('after shore quietlings'); await autoEquip();
  await goTo(36, 20, { radius: 50 }); await sleep(300); await shot('herald'); await untilQuiet(); await report('after herald');
  await travel([41, 31], 'The Quiet Deep');
  await untilQuiet(); await shot('deep');
  await goTo(24, 5, { radius: 50 }); await sleep(300); await untilQuiet(); await report('after quietlings');
  await use('dp_west'); await use('dp_east'); await autoEquip();
  await goTo(24, 13); await goTo(24, 15, { radius: 50 }); await sleep(300); await untilQuiet(); await report('after unsung');
  await use('dp_side'); await autoEquip();
  await tap('#b-inv'); await sleep(250); await shot('inventory-final'); await tap('#panel .ptab:has-text("Character")'); await sleep(200); await shot('character-final'); await tap('#panel button.x');
  await goTo(24, 21);
  await boss({ done: 'still_done', met: 'met_still', id: 'still', at: [24, 24], say: [], back: null });
  await report('after the Still');
  prefs = ['Teach the Rite', 'Sit down'];
  { const p = await entityPos('the_quiet'); await page.locator('#all').tap().catch(() => {}); await tapWorld(p.x, p.y); for (let i = 0; i < 60 && !(await vis('#dlg:not(.hidden)')); i++) await sleep(150); }
  await shot('final-seat'); slideShots = 2;
  for (let i = 0; i < 400 && !(await vis('#modal >> text=Return to title')); i++) { await settle(); await sleep(120); }
  await shot('finale-last');
  const end = await S(); log('GAME COMPLETE', JSON.stringify(end.quests.still), 'level', end.level, 'ticks', end.ticks, `(~${Math.round(end.ticks / 600)} min of game time at 1x, excluding reading and menus)`);
  await tap('#modal >> text=Return to title'); await sleep(300); await shot('title-continue');

  // ---------- persistence: reload, continue, export, offline ----------
  await page.reload(); await page.waitForSelector('#title .tbox'); await sleep(300);
  await tap('#title >> text=Continue'); await page.waitForFunction(() => window.__bellfall.game.rt); await sleep(400);
  const re = await S(); log('reloaded save: area', re.area, 'level', re.level, 'ending', re.quests.still.outcome);
  await tap('#b-menu'); await sleep(200);
  const dl = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await tap('text=Export save to a file'); const d = await dl; log('export:', d ? d.suggestedFilename() : 'no download event (share sheet path)');
  await tap('#panel button.x');
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; }).catch(() => false);
  await sleep(2500);
  await ctx.setOffline(true); await page.reload().catch(() => {}); const offline = await page.waitForSelector('#title .tbox', { timeout: 8000 }).then(() => true).catch(() => false);
  log('service worker active:', sw, '· loads offline:', offline); await shot('offline'); await ctx.setOffline(false);
  log(errors.length ? 'CONSOLE ERRORS:\n' + [...new Set(errors)].join('\n') : 'no console errors');
  log(surprises.length ? 'SURPRISES:\n' + surprises.join('\n') : 'no surprises');
  log(`DONE. defeats: ${defeats}. screenshots: ${shotN}`);
} catch (e) {
  console.error('PLAYTHROUGH FAILED:', e.message);
  await shot('FAILED').catch(() => {});
  console.error(JSON.stringify(await S().catch(() => ({})), null, 0).slice(0, 600));
  console.error([...new Set(errors)].join('\n'));
  process.exitCode = 1;
} finally { await browser.close(); srv.close(); }
