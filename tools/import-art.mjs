#!/usr/bin/env node
// Normalizes raw image-generator output into a game asset. The game needs no code changes afterwards.
//
//   node tools/import-art.mjs <raw-file> <asset-id> [--bg auto|none|#rrggbb] [--tolerance 36] [--no-trim]
//   node tools/import-art.mjs --all art/raw        (every file named <asset-id>.png|jpg|webp in that folder)
//                                                  files named after a sheet in tools/art-sheets.json are cut into icons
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

// ---- icon sheets: nine icons a picture on flat magenta, listed in tools/art-sheets.json, cut apart here ----
const isMagenta = (d, i) => d[i] > 170 && d[i + 2] > 170 && d[i + 1] < 120 && Math.abs(d[i] - d[i + 2]) < 90;
/** Runs of rows or columns that hold something other than magenta, small gaps bridged. */
function runs(profile, len, minGap, minRun) {
  const out = []; let start = -1, gap = 0;
  for (let i = 0; i <= len; i++) {
    const on = i < len && profile[i] > 0.012;                   // more than about 1% of the line is not background
    if (on) { if (start < 0) start = i; gap = 0; }
    else if (start >= 0 && (++gap > minGap || i === len)) { const end = i - gap + 1; if (end - start >= minRun) out.push([start, end]); start = -1; gap = 0; }
  }
  return out;
}
async function importSheet(raw, sheetId, ids, manifest) {
  const { data, info } = await sharp(raw).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info, rowsWanted = Math.ceil(ids.length / 3);
  const colP = new Float32Array(W), rowP = new Float32Array(H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!isMagenta(data, (y * W + x) * 4)) { colP[x] += 1 / H; rowP[y] += 1 / W; }
  let cols = runs(colP, W, W * 0.012, W * 0.12), rows = runs(rowP, H, H * 0.012, H * 0.12), how = 'gutters';
  if (cols.length !== 3 || rows.length !== rowsWanted) { // the picture did not keep clean gutters: fall back to an even grid
    how = `even grid (found ${cols.length}x${rows.length})`;
    cols = [0, 1, 2].map(i => [Math.round(W * i / 3), Math.round(W * (i + 1) / 3)]); rows = [0, 1, 2].map(i => [Math.round(H * i / 3), Math.round(H * (i + 1) / 3)]);
  }
  console.log(`sheet ${sheetId}: ${W}x${H}, ${ids.length} icons, cut by ${how}`);
  for (let k = 0; k < ids.length; k++) {
    const a = manifest.assets.find(x => x.id === ids[k]); if (!a) { console.error(`  unknown icon ${ids[k]}`); continue; }
    const [x0, x1] = cols[k % 3], [y0, y1] = rows[(k / 3) | 0];
    // tight box of what is not magenta inside the cell
    let bx0 = x1, bx1 = x0, by0 = y1, by1 = y0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!isMagenta(data, (y * W + x) * 4)) { if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y; }
    if (bx1 <= bx0 || by1 <= by0) { console.error(`  ${ids[k]}: empty cell, skipped`); continue; }
    const w = bx1 - bx0 + 1, h = by1 - by0 + 1; let buf;
    if (a.id.startsWith('ui.ic.')) {
      // a flat glyph on magenta: alpha is how far each pixel has moved from magenta toward the glyph colour
      const G = [217, 192, 138], M = [255, 0, 255], dv = G.map((g, i) => g - M[i]), dd = dv.reduce((t, v) => t + v * v, 0), cell = Buffer.alloc(w * h * 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((by0 + y) * W + bx0 + x) * 4, o = (y * w + x) * 4; const t = Math.max(0, Math.min(1, ((data[i] - M[0]) * dv[0] + (data[i + 1] - M[1]) * dv[1] + (data[i + 2] - M[2]) * dv[2]) / dd)); cell[o] = G[0]; cell[o + 1] = G[1]; cell[o + 2] = G[2]; cell[o + 3] = Math.round(255 * Math.min(1, Math.max(0, (t - 0.15) / 0.7))); }
      const inner = Math.round(a.w * 0.8);
      buf = await sharp(cell, { raw: { width: w, height: h, channels: 4 } }).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).extend({ top: (a.h - inner) >> 1, bottom: a.h - inner - ((a.h - inner) >> 1), left: (a.w - inner) >> 1, right: a.w - inner - ((a.w - inner) >> 1), background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    } else {
      const inset = Math.round(Math.min(w, h) * 0.015) + 1;   // shave the pink fringe where paint meets the gutter
      buf = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract({ left: bx0 + inset, top: by0 + inset, width: w - inset * 2, height: h - inset * 2 }).resize(a.w, a.h, { fit: 'cover', position: 'centre' }).removeAlpha().png().toBuffer();
    }
    const out = path.join(ROOT, a.file); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, buf); a.status = 'final';
    console.log(`  ${ids[k]} <- cell ${k + 1} (${w}x${h})`);
  }
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const SHEETS = fs.existsSync(path.join(ROOT, 'tools/art-sheets.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/art-sheets.json'), 'utf8')) : {};
if (args[0] === '--all') {
  const dir = path.resolve(args[1] || 'art/raw');
  for (const f of fs.readdirSync(dir).sort()) {
    const m = /^(.+)\.(png|jpe?g|webp)$/i.exec(f); if (!m) continue;
    try { if (SHEETS[m[1]]) await importSheet(path.join(dir, f), m[1], SHEETS[m[1]], manifest); else await importOne(path.join(dir, f), m[1], manifest); } catch (e) { console.error(`skip ${f}: ${e.message}`); }
  }
} else if (args.length >= 2) await importOne(path.resolve(args[0]), args[1], manifest);
else { console.log('usage: node tools/import-art.mjs <raw-file> <asset-id> [--bg auto|none|#rrggbb] [--tolerance 36] [--no-trim]\n       node tools/import-art.mjs --all art/raw'); process.exit(1); }
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
console.log('manifest updated. Run: node tools/gen-sw-files.mjs  (bumps the offline cache)');
