#!/usr/bin/env node
// Screenshots of the party standing in four kinds of place, to judge how figures sit on the ground, the fog and the
// map's edge (ART_REVISIONS.md, phases A and B).
//   node tools/groundcheck.mjs [label] [--port 8143] [--areas brinemoor,fenward,foundry,deep]
// Writes shots-ground/<label>/<area>-z<zoom>.png (ignored by git). Needs Chrome: CHROME=/path if not /usr/bin/google-chrome.
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const LABEL = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'x', PORT = +arg('port', 8143), AREAS = arg('areas', 'brinemoor,fenward,foundry,deep').split(',');
const OUT = `shots-ground/${LABEL}`; fs.mkdirSync(OUT, { recursive: true });
const srv = await serve(PORT);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const page = await ctx.newPage(), errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', e => errors.push('PAGEERROR ' + e.message));
const sleep = ms => page.waitForTimeout(ms), tap = sel => page.locator(sel).first().tap({ timeout: 4000 });
await page.goto(`http://localhost:${PORT}/`);
await page.waitForSelector('#title .tbox', { timeout: 20000 }); await sleep(500);
await tap('text=New game'); await sleep(200); await tap('text=Next ›'); await sleep(150); await tap('text=Next ›'); await sleep(150); await page.fill('input.name', 'Kestrel');
await tap('text=Begin'); await page.waitForFunction(() => window.__bellfall.game.rt, null, { timeout: 10000 }); await sleep(600);
const quiet = async () => { for (let i = 0; i < 14; i++) {
  if (await page.locator('#dlg:not(.hidden) button.choice').first().isVisible().catch(() => false)) { await page.locator('#dlg button.choice').last().tap().catch(() => {}); await sleep(300); continue; }
  if (await page.locator('#modal:not(.hidden) button.act').first().isVisible().catch(() => false)) { await page.locator('#modal button.act').first().tap().catch(() => {}); await sleep(300); continue; }
  break; } };
await quiet();
await page.evaluate(() => { const g = window.__bellfall.game; g.state.settings.guides = false; g.runFx('join:odo join:sable join:ilse'); });
await sleep(400); await quiet();
for (const area of AREAS) {
  await page.evaluate(a => { const g = window.__bellfall.game; if (g.state.areaId !== a) g.enterArea(a, 'start'); }, area).catch(e => errors.push(`${area}: ${e.message}`));
  await sleep(1200); await quiet();
  await page.evaluate(() => { const g = window.__bellfall.game; g.paused = false; });
  await sleep(1500);   // let the party settle into its places
  for (const z of [1, 1.6]) {
    await page.evaluate(z => { const g = window.__bellfall.game; g.cam.zoom = z; g.centerOn(g.rt.world.byId.hero); g.zoomBy(1, 0, 0); }, z);
    await sleep(450); await page.screenshot({ path: `${OUT}/${area}-z${z}.png` });
  }
}
await browser.close(); srv.close();
console.log(errors.length ? 'CONSOLE ERRORS:\n' + [...new Set(errors)].join('\n') : 'no console errors'); console.log('screens in', OUT);
