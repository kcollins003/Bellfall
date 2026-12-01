#!/usr/bin/env node
// Plays the whole slice start to finish in headless Chrome at iPhone landscape size, using real touch taps for
// movement, targeting, dialogue and menus, and saves screenshots to shots/. Usage: node tools/playthrough.mjs [class] [--speed 16]
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const HERO_CLASS = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'Vanguard';
const SPEED = +arg('speed', 16), PORT = 8137, VW = +arg('w', 844), VH = +arg('h', 390);
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
fs.rmSync('shots', { recursive: true, force: true }); fs.mkdirSync('shots', { recursive: true });
const srv = await serve(PORT);
const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, acceptDownloads: true });
const page = await ctx.newPage();
const errors = []; let shotN = 0, defeats = 0;
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message + ' ' + (e.stack || '').split('\n')[1]));
const log = (...a) => console.log(`[${new Date().toISOString().slice(14, 19)}]`, ...a);
const sleep = ms => page.waitForTimeout(ms);
const shot = async name => { await page.screenshot({ path: `shots/${String(++shotN).padStart(2, '0')}-${name}.png` }); };
const vis = sel => page.locator(sel).first().isVisible().catch(() => false);
const tap = async sel => { const l = page.locator(sel).first(); await l.tap({ timeout: 4000 }); };
const S = () => page.evaluate(() => {
  const { game: g } = window.__bellfall; if (!g.rt) return { title: true };
  const w = g.rt.world, h = w.byId.hero;
  return { area: g.state.areaId, inCombat: w.inCombat, paused: g.paused, dlg: g.dialogueOpen, blocked: g.blocked, hx: h.x, hy: h.y, hp: h.hp / h.maxHp, down: h.downed, level: g.state.chars.hero.level, xp: g.state.xp, gold: g.state.gold, over: g.over, party: g.state.party.slice(), flags: g.state.flags, quests: g.state.quests, dead: g.state.dead, ticks: g.state.ticks,
    lowest: Math.min(...w.actors.filter(a => a.team === 'party' && !a.downed).map(a => a.hp / a.maxHp)), tonics: (g.state.inv.tonic || 0) + (g.state.inv.bright_tonic || 0) };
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

let prefs = [], travelTo = null, openWarned = false;
/** Deal with whatever is on screen: defeat, loot, level-up, map, dialogue, combat. Returns what it handled, or null. */
async function settle() {
  if (await vis('#modal:not(.hidden)')) {
    const txt = await page.locator('#modal').innerText();
    if (txt.includes('Try again')) { defeats++; log('  DEFEAT #' + defeats); await shot('defeat'); await tap('#modal >> text=Try again'); await sleep(600); await setSpeed(); return 'defeat'; }
    if (txt.includes('Take all')) { await tap('#modal >> text=Take all'); return 'loot'; }
    if (txt.includes('Open it')) { await tap('#modal >> text=' + (openWarned ? 'Open it' : 'Leave it')); return 'confirm'; }
    if (await vis('#modal .wmap')) { if (travelTo) { await tap(`#modal .wnode:has-text("${travelTo}")`); travelTo = null; await sleep(500); await setSpeed(); } else await tap('#modal >> text=Stay here'); return 'map'; }
    if (await vis('#modal .cards')) { const sug = page.locator('#modal .card:has-text("Suggested"), #modal .card:has-text("Key attribute")').first(); if (await sug.isVisible().catch(() => false)) await sug.tap(); else await tap('#modal .card'); return 'level'; }
    if (txt.includes('Done')) { await tap('#modal >> text=Done'); return 'shop'; }
    if (txt.includes('Got it')) { await tap('#modal >> text=Got it'); return 'info'; }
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
async function goTo(cx, cy, { radius = 56, max = 90000 } = {}) {
  const tx = cx * 32 + 16, ty = cy * 32 + 16, t0 = Date.now(); let lastTap = 0, area = (await S()).area, taps = 0, lastD = 1e9;
  for (;;) {
    if (Date.now() - t0 > max) throw new Error(`goTo(${cx},${cy}) timed out at ${JSON.stringify(await S().then(s => [Math.round(s.hx / 32), Math.round(s.hy / 32), s.area]))}`);
    const r = await settle();
    if (r) { lastTap = 0; await sleep(r === 'combat' ? 200 : 100); continue; }
    const s = await S();
    if (s.area !== area) return 'area';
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
const report = async label => { const s = await S(); log(`${label}: L${s.level} xp ${s.xp} gold ${s.gold} party [${s.party}] defeats ${defeats}`); return s; };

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
  await use('reeve', ['What does a bell', 'What do you need from me?']);
  await report('got quest');
  await use('wenna', ['Who took the Tongue', 'Thank you']);
  await use('low_bell'); await sleep(300); await shot('first-fight');
  await untilQuiet(); await report('after hushlings');
  await use('ilse', ['I\'m going to the Foundry']);
  await use('reeve', ['I\'ll find it']);
  await report('after writ'); await untilQuiet(); await shot('levelled');
  await use('sable', ['A fair cut']);
  await use('carrow', ['I\'ll look into it']);
  await use('pell', ['Carrow is telling', '(Look closely', 'Honest weights', 'Just looking']);
  await use('hobb', ['Show me what you have']); await sleep(200);
  await use('ansel', ['I\'ll look for it']);
  await use('bm_crate');
  await use('odo', ['Glad to have a shield']);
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
  prefs = (await S()).party.includes('sable') && process.argv.includes('--peace') ? ['Sable. This one\'s yours'] : ['We\'re crossing'];
  await goTo(37, 16, { radius: 80 }); await sleep(400); await shot('bridge'); await untilQuiet();
  if (!(await S()).flags.bridge_clear) { log('  bridge not clear yet; talking to Hesk'); await use('hesk', defeats >= 2 ? ['Sable. This one\'s yours', 'We\'re crossing'] : ['We\'re crossing']); await untilQuiet(); }
  if (!(await S()).flags.bridge_clear) { await use('hesk', ['Sable. This one\'s yours', 'We\'re crossing']); await untilQuiet(); }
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
  await goTo(37, 38); prefs = ['Odo. Say his name', '(Sing the eighth note', 'It isn\'t him anymore'];
  await goTo(40, 38, { radius: 50 }); await sleep(300); await shot('tam'); await untilQuiet(); await report('after Tam');
  await use('fd_quarters'); await autoEquip();
  await goTo(24, 30); await goTo(24, 27, { radius: 50 }); await sleep(300); await shot('gallery'); await untilQuiet(); await report('after gallery');
  await use('fd_gallery'); await autoEquip();
  await use('fd_landing');
  await goTo(24, 20, { radius: 40 }); await sleep(300); await shot('gatewarden'); await untilQuiet(); await report('after gatewarden'); await autoEquip();
  await tap('#b-inv'); await sleep(250); await shot('inventory-late'); await tap('#panel .ptab:has-text("Character")'); await sleep(200); await shot('character-late'); await tap('#panel button.x');
  await goTo(24, 13);
  for (let attempt = 1; attempt <= 6 && !(await S()).flags.cantor_done; attempt++) {
    const d0 = defeats;
    if (attempt === 4) { // three losses: drop to Story difficulty through the menu, as a player would
      log('  switching to Story difficulty'); await untilQuiet(); await tap('#b-menu'); await sleep(200); await tap('#panel .chip:has-text("Story")'); await sleep(100); await shot('difficulty'); await tap('#panel button.x');
      travelTo = 'The Fenward'; await goTo(24, 63, { radius: 20 }); await sleep(400); await untilQuiet(); await travel([95, 16], 'The Drowned Foundry'); await goTo(24, 44); await goTo(24, 30); await goTo(24, 20); await goTo(24, 13);
    }
    prefs = ['Stand aside or fall'];
    if (!(await S()).flags.met_cantor) { await goTo(24, 10, { radius: 40 }); await sleep(400); await shot('cantor'); }
    else { const p = await entityPos('cantor'); await page.locator('#all').tap().catch(() => {}); await tapWorld(p.x, p.y); }
    for (let i = 0; i < 60; i++) { await sleep(200); if ((await S()).inCombat) break; await settle(); }
    await sleep(1500); if (attempt === 1) await shot('boss-fight');
    for (let i = 0; i < 2000; i++) { const r = await settle(); const s = await S(); if (defeats > d0 || s.flags.cantor_done) break; if (i === 40 && attempt === 1) await shot('boss-fight-2'); await sleep(r === 'combat' ? 200 : 100); }
    await untilQuiet();
    log('  boss attempt', attempt, (await S()).flags.cantor_done ? 'WON' : 'lost');
  }
  await report('after cantor');
  // ---------- the choice ----------
  prefs = ['Carry the Tongue yourself', 'Break the bell'];
  { const p = await entityPos('the_bell'); await page.locator('#all').tap().catch(() => {}); await tapWorld(p.x, p.y); for (let i = 0; i < 60 && !(await vis('#dlg:not(.hidden)')); i++) await sleep(150); }
  await shot('final-choice');
  for (let i = 0; i < 30 && !(await vis('#modal:not(.hidden)')); i++) { if (await vis('#dlg:not(.hidden)')) { const hasChoices = await page.locator('#dlg button.choice:not(.cont)').count(); if (hasChoices) await shot('final-options'); await settle(); } await sleep(150); }
  let n = 0;
  while (await vis('#modal >> text=Continue ›')) { await shot('ending-' + (++n)); await tap('#modal >> text=Continue ›'); await sleep(150); }
  await shot('ending-last');
  const end = await S(); log('ENDING', end.quests.bell, 'ticks', end.ticks, `(~${Math.round(end.ticks / 600)} min of game time at 1x, excluding reading and menus)`);
  await tap('#modal >> text=Return to title'); await sleep(300); await shot('title-continue');

  // ---------- persistence: reload, continue, export, offline ----------
  await page.reload(); await page.waitForSelector('#title .tbox'); await sleep(300);
  await tap('#title >> text=Continue'); await page.waitForFunction(() => window.__bellfall.game.rt); await sleep(400);
  const re = await S(); log('reloaded save: area', re.area, 'level', re.level, 'ending', re.quests.bell.outcome);
  await tap('#b-menu'); await sleep(200);
  const dl = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await tap('text=Export save to a file'); const d = await dl; log('export:', d ? d.suggestedFilename() : 'no download event (share sheet path)');
  await tap('#panel button.x');
  const sw = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return !!r.active; }).catch(() => false);
  await sleep(2500);
  await ctx.setOffline(true); await page.reload().catch(() => {}); const offline = await page.waitForSelector('#title .tbox', { timeout: 8000 }).then(() => true).catch(() => false);
  log('service worker active:', sw, '· loads offline:', offline); await shot('offline'); await ctx.setOffline(false);
  log(errors.length ? 'CONSOLE ERRORS:\n' + [...new Set(errors)].join('\n') : 'no console errors');
  log(`DONE. defeats: ${defeats}. screenshots: ${shotN}`);
} catch (e) {
  console.error('PLAYTHROUGH FAILED:', e.message);
  await shot('FAILED').catch(() => {});
  console.error(JSON.stringify(await S().catch(() => ({})), null, 0).slice(0, 600));
  console.error([...new Set(errors)].join('\n'));
  process.exitCode = 1;
} finally { await browser.close(); srv.close(); }
