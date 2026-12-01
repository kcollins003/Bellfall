#!/usr/bin/env node
// Normalizes raw image-generator output into a game asset. The game needs no code changes afterwards.
//
//   node tools/import-art.mjs <raw-file> <asset-id> [--bg auto|none|#rrggbb] [--tolerance 36] [--no-trim]
//   node tools/import-art.mjs --all art/raw        (every file named <asset-id>.png|jpg|webp in that folder)
//
// What it does: (1) removes a flat background for sprites, props, icons and portraits-with-cutout (flood fill from
// the edges, or chroma key if --bg is a colour; skipped if the image already has transparency); (2) trims empty
// margins; (3) resizes to the manifest's exact pixel size, bottom-anchored for sprites so feet stay on the anchor;
// (4) writes the PNG at the manifest path and marks the asset "final" in assets/manifest.json.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MANIFEST = path.join(ROOT, 'assets/manifest.json');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const CUTOUT = new Set(['sprite', 'prop', 'icon']);

async function removeBackground(buf, mode, tol) {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  let hasAlpha = false;
  for (let i = 3; i < data.length; i += 4 * 97) if (data[i] < 250) { hasAlpha = true; break; }
  if (hasAlpha || mode === 'none') return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  const key = mode !== 'auto' ? [parseInt(mode.slice(1, 3), 16), parseInt(mode.slice(3, 5), 16), parseInt(mode.slice(5, 7), 16)] : [data[0], data[1], data[2]];
  const near = i => Math.abs(data[i] - key[0]) + Math.abs(data[i + 1] - key[1]) + Math.abs(data[i + 2] - key[2]) <= tol * 3;
  if (mode !== 'auto') { for (let i = 0; i < data.length; i += 4) if (near(i)) data[i + 3] = 0; }
  else {
    const seen = new Uint8Array(w * h), q = [];
    for (let x = 0; x < w; x++) q.push(x, (h - 1) * w + x);
    for (let y = 0; y < h; y++) q.push(y * w, y * w + w - 1);
    while (q.length) {
      const p = q.pop(); if (seen[p]) continue; seen[p] = 1;
      if (!near(p * 4)) continue;
      data[p * 4 + 3] = 0;
      const x = p % w, y = (p / w) | 0;
      if (x > 0) q.push(p - 1); if (x < w - 1) q.push(p + 1); if (y > 0) q.push(p - w); if (y < h - 1) q.push(p + w);
    }
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

async function importOne(raw, id, manifest) {
  const a = manifest.assets.find(x => x.id === id);
  if (!a) throw new Error(`unknown asset id "${id}" (see assets/manifest.json)`);
  let buf = fs.readFileSync(raw);
  const out = path.join(ROOT, a.file);
  if (CUTOUT.has(a.type) && a.type !== 'icon' || (a.type === 'icon' && opt('bg', null))) {
    buf = await removeBackground(buf, opt('bg', 'auto'), +opt('tolerance', 36));
    if (!args.includes('--no-trim')) buf = await sharp(buf).trim({ threshold: 1 }).png().toBuffer();
    const pad = a.type === 'sprite' ? Math.round(a.h * (1 - (a.anchor ? a.anchor[1] : 1))) : 0;
    buf = await sharp(buf).resize(a.w, a.h - pad, { fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .extend({ bottom: pad, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  } else {
    buf = await sharp(buf).resize(a.w, a.h, { fit: 'cover', position: 'centre' }).png().toBuffer();
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, buf);
  a.status = 'final';
  console.log(`imported ${id} -> ${a.file} (${a.w}x${a.h})`);
  if (id === 'app.icon512') for (const [sid, s] of [['app.icon192', 192], ['app.touch', 180]]) {
    const b = manifest.assets.find(x => x.id === sid);
    await sharp(buf).resize(s, s).flatten({ background: '#16303a' }).png().toFile(path.join(ROOT, b.file)); b.status = 'final';
  }
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
if (args[0] === '--all') {
  const dir = path.resolve(args[1] || 'art/raw');
  for (const f of fs.readdirSync(dir)) {
    const m = /^(.+)\.(png|jpe?g|webp)$/i.exec(f); if (!m) continue;
    try { await importOne(path.join(dir, f), m[1], manifest); } catch (e) { console.error(`skip ${f}: ${e.message}`); }
  }
} else if (args.length >= 2) await importOne(path.resolve(args[0]), args[1], manifest);
else { console.log('usage: node tools/import-art.mjs <raw-file> <asset-id> [--bg auto|none|#rrggbb] [--tolerance 36] [--no-trim]\n       node tools/import-art.mjs --all art/raw'); process.exit(1); }
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
console.log('manifest updated. Run: node tools/gen-sw-files.mjs  (bumps the offline cache)');
