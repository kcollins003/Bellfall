#!/usr/bin/env node
// Screenshots of every interface screen, to judge the skin by eye (ART_REVISIONS.md, phases D and E2).
//   node tools/uicheck.mjs [label] [--sizes 844x390,667x375,932x430] [--port 8141] [--only title,dialogue]
// Writes shots-ui/<label>/<size>-<nn>-<screen>.png (ignored by git). Needs Chrome: CHROME=/path if not /usr/bin/google-chrome.
// Also prints the fonts the page really used and any console errors: a screen set in the fallback face is a bug.
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const LABEL = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'x';
const SIZES = arg('sizes', '844x390').split(',').map(s => s.split('x').map(Number)), PORT = +arg('port', 8141), ONLY = arg('only', '').split(',').filter(Boolean);
const OUT = `shots-ui/${LABEL}`; fs.mkdirSync(OUT, { recursive: true });
const srv = await serve(PORT);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const errors = [];
for (const [W, H] of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage(); let n = 0;
  page.on('console', m => { if (m.type() === 'error') errors.push(`${W}x${H}: ${m.text()}`); });
  page.on('pageerror', e => errors.push(`${W}x${H}: PAGEERROR ${e.message}`));
  const sleep = ms => page.waitForTimeout(ms);
  const shot = async name => { n++; if (ONLY.length && !ONLY.includes(name)) return; await page.screenshot({ path: `${OUT}/${W}x${H}-${String(n).padStart(2, '0')}-${name}.png` }); };
  const tap = sel => page.locator(sel).first().tap({ timeout: 4000 });
  const ev = (f, a) => page.evaluate(f, a);
  await page.goto(`http://localhost:${PORT}/`);
  await page.waitForSelector('#title .tbox', { timeout: 20000 }); await sleep(900); await shot('title');
  await tap('text=How to install'); await sleep(250); await shot('install'); await tap('text=Got it');
  await tap('text=New game'); await sleep(300); await shot('create-class');
  await tap('.create .card:has-text("Chanter")'); await sleep(150);
  await tap('text=Next ›'); await sleep(200); await shot('create-attrs');
  await tap('text=Next ›'); await sleep(200); await page.fill('input.name', 'Kestrel'); await shot('create-name');
  await tap('text=Begin'); await page.waitForFunction(() => window.__bellfall.game.rt, null, { timeout: 10000 }); await sleep(700);
  await shot('intro');
  // close whatever opened by itself (the opening words, the first guide)
  for (let i = 0; i < 12; i++) {
    if (await page.locator('#dlg:not(.hidden) button.choice').first().isVisible().catch(() => false)) { await page.locator('#dlg button.choice').last().tap(); await sleep(350); continue; }
    if (await page.locator('#modal:not(.hidden) button.act').first().isVisible().catch(() => false)) { await page.locator('#modal button.act').first().tap(); await sleep(350); continue; }
    break;
  }
  await ev(() => { window.__bellfall.game.state.settings.guides = false; });
  await sleep(500);
  await ev(() => { const u = window.__bellfall.ui; u.toast('Quest updated: The Low Bell'); u.toast('You found a reed whistle.', 'good'); u.toast('Odo is badly hurt!', 'bad'); });
  await sleep(250); await shot('hud');
  await ev(() => window.__bellfall.ui.openDialogue('reeve')); await sleep(500); await shot('dialogue');
  for (let i = 0; i < 2; i++) { const c = page.locator('#dlg button.choice:not(:disabled)'); if (await c.count() > 1) { await shot('dialogue-choices'); break; } await c.first().tap().catch(() => {}); await sleep(400); }
  await ev(() => { document.querySelector('#dlg').classList.add('hidden'); const g = window.__bellfall.game; g.dialogueClosed && g.dialogueClosed(); });
  for (const tab of ['inventory', 'character', 'journal', 'map', 'system']) { await ev(t => window.__bellfall.ui.openPanel(t), tab); await sleep(350); await shot('panel-' + tab); }
  await ev(() => window.__bellfall.ui.panels.close()); await sleep(150);
  await ev(() => window.__bellfall.ui.showGuide('explore')).catch(() => {}); await sleep(300); await shot('guide'); await ev(() => window.__bellfall.ui.screens.closeModal());
  await ev(() => window.__bellfall.ui.openWorldMap()).catch(() => {}); await sleep(300); await shot('worldmap'); await ev(() => window.__bellfall.ui.screens.closeModal());
  await ev(() => window.__bellfall.ui.openParty()).catch(() => {}); await sleep(300); await shot('party'); await ev(() => window.__bellfall.ui.screens.closeModal());
  await ev(() => window.__bellfall.ui.openShop && window.__bellfall.ui.openShop('wenna')).catch(() => {}); await sleep(300); await shot('shop'); await ev(() => window.__bellfall.ui.screens.closeModal());
  await ev(() => window.__bellfall.ui.confirm('Leave the Fenward?', () => {}, 'Leave', 'Stay')).catch(() => {}); await sleep(300); await shot('confirm'); await ev(() => window.__bellfall.ui.screens.closeModal());
  await ev(() => window.__bellfall.ui.showSlides(2, () => {})); await sleep(2400); await shot('slide'); await ev(() => window.__bellfall.ui.screens.closeModal());
  await ev(() => window.__bellfall.ui.showSlides('final')); await sleep(2400); await shot('slide-final'); await ev(() => window.__bellfall.ui.screens.closeModal());
  await ev(() => window.__bellfall.ui.showDefeat()); await sleep(2400); await shot('defeat');
  if (W === SIZES[0][0]) {
    const fonts = await ev(() => { const seen = {}; for (const sel of ['body', '.mtitle', '.mtext', 'button.act', '.dline', '.toast', '.ptab', '.small']) { const el = document.querySelector(sel); if (el) seen[sel] = getComputedStyle(el).fontFamily.slice(0, 60); } return { seen, loaded: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight + ' ' + f.style) }; });
    console.log('fonts:', JSON.stringify(fonts, null, 1));
  }
  await ctx.close();
}
await browser.close(); srv.close();
console.log(errors.length ? 'CONSOLE ERRORS:\n' + errors.join('\n') : 'no console errors'); console.log('screens in', OUT);
