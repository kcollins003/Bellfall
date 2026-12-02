#!/usr/bin/env node
// Draws each area's walk grid over its painted background, so a painter's fence that the game lets you walk through
// (or open ground it will not let you cross) can be seen at a glance. Red = closed, blue = water/slow, nothing = open.
//   node tools/walkcheck.mjs [areaId ...] [--out dir]
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { AREAS } from '../src/data/areas/index.js';
import { buildArea } from '../src/game/areabuild.js';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const args = process.argv.slice(2), oi = args.indexOf('--out'), out = oi >= 0 ? args.splice(oi, 2)[1] : path.join(ROOT, 'art/walk');
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/manifest.json'), 'utf8')).assets;
fs.mkdirSync(out, { recursive: true });
for (const def of Object.values(AREAS)) {
  if (args.length && !args.includes(def.id)) continue;
  const b = buildArea(def), g = b.grid || b, W = def.w * 32, H = def.h * 32, layers = [];
  for (const c of def.chunks) { const a = manifest.find(x => x.id === c.asset); layers.push({ input: await sharp(path.join(ROOT, a.file)).resize(a.w, a.h, { fit: 'fill' }).toBuffer(), left: c.x * 32, top: c.y * 32 }); }
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
  for (let y = 0; y < def.h; y++) for (let x = 0; x < def.w; x++) { if (g.walk[y * g.w + x] !== 1) svg += `<rect x="${x * 32}" y="${y * 32}" width="32" height="32" fill="#ff2a2a" fill-opacity="0.38" stroke="#7a0000" stroke-opacity="0.5"/>`; }
  for (let x = 0; x < def.w; x += 4) svg += `<text x="${x * 32 + 2}" y="12" font-size="12" fill="#fff" stroke="#000" stroke-width="0.6">${x}</text>`;
  for (let y = 0; y < def.h; y += 4) svg += `<text x="2" y="${y * 32 + 14}" font-size="12" fill="#fff" stroke="#000" stroke-width="0.6">${y}</text>`;
  for (const o of [...(def.containers || []), ...(def.interactables || []), ...(def.npcs || [])]) svg += `<circle cx="${o.x * 32 + 16}" cy="${o.y * 32 + 16}" r="7" fill="none" stroke="#ffe24a" stroke-width="3"/>`;
  svg += '</svg>';
  await sharp({ create: { width: W, height: H, channels: 3, background: '#000' } }).composite([...layers, { input: Buffer.from(svg), left: 0, top: 0 }]).jpeg({ quality: 82 }).toFile(path.join(out, def.id + '.jpg'));
  console.log(def.id, W + 'x' + H);
}
