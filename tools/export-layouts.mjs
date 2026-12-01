#!/usr/bin/env node
// Exports a layout reference image for every area background: the placeholder with the collision layer drawn on top.
// Upload the matching art/layout/*.png alongside the prompt when generating a painted background so walls, water,
// doors and tall objects (blue dashed boxes = occluders) line up with the game's collision data.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { AREAS } from '../src/data/areas/index.js';
import { buildArea } from '../src/game/areabuild.js';
import { backgroundSvg } from './gen-placeholders.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
fs.mkdirSync(path.join(ROOT, 'art/layout'), { recursive: true });
for (const area of Object.values(AREAS)) {
  const b = buildArea(area);
  for (let i = 0; i < area.chunks.length; i++) {
    const id = area.chunks[i].asset;
    await sharp(Buffer.from(backgroundSvg(area, i, true))).png({ palette: true }).toFile(path.join(ROOT, `art/layout/${id}.layout.png`));
    await sharp(Buffer.from(backgroundSvg(area, i, false))).png({ palette: true }).toFile(path.join(ROOT, `art/layout/${id}.clean.png`));
  }
  fs.writeFileSync(path.join(ROOT, `art/layout/${area.id}.collision.json`), JSON.stringify({
    area: area.id, cell: 32, w: b.w, h: b.h, chunks: area.chunks,
    walk: Array.from({ length: b.h }, (_, y) => Array.from(b.grid.walk.slice(y * b.w, (y + 1) * b.w)).join('')),
    occluders: b.occluders, gates: area.gates, exits: area.exits,
  }));
  console.log(`layout: ${area.id} (${area.chunks.length} chunk${area.chunks.length > 1 ? 's' : ''})`);
}
