#!/usr/bin/env node
// Normalizes raw image-generator output into game assets. The game needs no code changes afterwards.
//
//   node tools/import-art.mjs <raw-file> <asset-id> [--bg auto|none|#rrggbb] [--tolerance 36] [--no-trim]
//   node tools/import-art.mjs --all art/raw [--qc art/qc]
//
// --all takes every picture in the folder by its file name:
//   <asset-id>.png            one picture for one asset (a background, a portrait, a prop, a single sprite)
//   poses.<sprite-id>.png     nine poses of one character in a 3x3 grid on magenta -> an animated sprite (tools/pose-cut.mjs)
//   poses2.<sprite-id>.png    nine more of the same character (seen from behind, and four more actions): folded into the same sprite
//   sheet.<name>.png          up to nine icons, portraits, props or paper dolls in a grid on magenta, listed in
//                             tools/art-sheets.json (icons, generated) and tools/art-sheets-more.json (the rest)
// A pose sheet wins over a single picture of the same sprite.
//
// What it does: removes the flat background where the asset is a cut-out (magenta is keyed and un-mixed from the edges;
// any other flat colour is flood-filled from the corners), trims, scales to the size the manifest asks for with feet on
// the anchor, writes WebP (PNG only for the app icons) at the manifest path and marks the asset "final".
// --qc also writes a contact picture of every imported sprite on a checkerboard, to look over before shipping.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { requiredAssets, AMBIENT } from './assetlist.mjs';
import { matte, cells, lift, plan, join, sized } from './pose-cut.mjs';
import { poseKind } from '../src/data/poses.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MANIFEST = path.join(ROOT, 'assets/manifest.json');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const CUTOUT = new Set(['sprite', 'prop', 'icon', 'uicut']);
const DESIGN = Object.fromEntries(requiredAssets().map(a => [a.id, a]));   // the size an asset was designed at, whatever an earlier import made of it
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };
const QC = opt('qc', null);
const magentaCorners = (d, W, H) => [0, W - 1, (H - 1) * W, H * W - 1].filter(i => d[i * 4] > 170 && d[i * 4 + 2] > 170 && d[i * 4 + 1] < 120).length >= 3;
/** Write an asset where the manifest says, as WebP unless it is an app icon, and forget the placeholder it replaces. */
async function finish(a, img, { lossless = false, quality = 90 } = {}) {
  const old = path.join(ROOT, a.file), app = a.type === 'app';
  if (!app) a.file = a.file.replace(/\.(png|jpe?g|webp)$/i, '.webp');
  const out = path.join(ROOT, a.file); fs.mkdirSync(path.dirname(out), { recursive: true });
  if (app) await img.png({ compressionLevel: 9 }).toFile(out); else await img.webp(lossless ? { lossless: true, effort: 5 } : { quality, alphaQuality: 100, effort: 5, smartSubsample: true }).toFile(out);
  if (old !== out && fs.existsSync(old)) fs.unlinkSync(old);
  a.status = 'final';
  return fs.statSync(out).size;
}
async function checker(buf, w, h, out) {   // a sprite on a checkerboard, to judge the cut-out by eye
  const sq = 16, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><pattern id="c" width="${sq * 2}" height="${sq * 2}" patternUnits="userSpaceOnUse"><rect width="${sq * 2}" height="${sq * 2}" fill="#8a8f98"/><rect width="${sq}" height="${sq}" fill="#5c6068"/><rect x="${sq}" y="${sq}" width="${sq}" height="${sq}" fill="#5c6068"/></pattern></defs><rect width="100%" height="100%" fill="url(#c)"/></svg>`;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await sharp(Buffer.from(svg)).composite([{ input: buf }]).jpeg({ quality: 86 }).toFile(out);
}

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

// ---- interface textures: a painted square made to repeat ----
// A painter's "tileable" texture never quite is: the light falls off toward the edges and the four sides do not meet.
// Here the slow change of light is taken out (the picture minus a wide blur of itself), each seam is cross-faded against
// the same picture shifted half-way round (contrast kept, so the faded band is not smoother than the rest), and the
// average is pulled onto the interface's own colour so paint and CSS agree.
const TEXTURE = { 'ui.oak': { to: [34, 26, 18], gain: 0.85 }, 'ui.vellum': { to: [231, 220, 190], gain: 0.8 } };
async function tileable(buf, N, { to, gain }) {
  const px = await sharp(buf).resize(N, N, { fit: 'cover' }).removeAlpha().raw().toBuffer();
  const nine = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) nine.push({ input: px, raw: { width: N, height: N, channels: 3 }, left: x * N, top: y * N });
  const tiled = await sharp({ create: { width: N * 3, height: N * 3, channels: 3, background: '#000' } }).composite(nine).removeAlpha().raw().toBuffer();
  const wide = await sharp(tiled, { raw: { width: N * 3, height: N * 3, channels: 3 } }).blur(N / 10).raw().toBuffer();       // blurred as a tiling, so the blur itself wraps
  const low = await sharp(wide, { raw: { width: N * 3, height: N * 3, channels: 3 } }).extract({ left: N, top: N, width: N, height: N }).raw().toBuffer();
  const mean = [0, 0, 0]; for (let i = 0; i < px.length; i++) mean[i % 3] += px[i] / (N * N);
  let f = new Float32Array(px.length); for (let i = 0; i < px.length; i++) f[i] = px[i] - low[i];        // detail only, around zero
  const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  for (const axis of [0, 1]) {
    const g = new Float32Array(f.length);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const p = axis ? y : x, w = smooth(Math.min(p, N - 1 - p) / (N * 0.22)), k = 1 / Math.sqrt(w * w + (1 - w) * (1 - w));
      const sx = axis ? x : (x + (N >> 1)) % N, sy = axis ? (y + (N >> 1)) % N : y;
      for (let c = 0; c < 3; c++) g[(y * N + x) * 3 + c] = (f[(y * N + x) * 3 + c] * w + f[(sy * N + sx) * 3 + c] * (1 - w)) * k;
    }
    f = g;
  }
  const out = Buffer.alloc(px.length); for (let i = 0; i < px.length; i++) out[i] = Math.max(0, Math.min(255, Math.round(to[i % 3] + f[i] * gain)));
  return sharp(out, { raw: { width: N, height: N, channels: 3 } }).png().toBuffer();
}

async function importOne(raw, id, manifest) {
  const a = manifest.assets.find(x => x.id === id), D = DESIGN[id];
  if (!a || !D) throw new Error(`unknown asset id "${id}" (see assets/manifest.json)`);
  let buf = fs.readFileSync(raw), size;
  if (CUTOUT.has(a.type) && a.type !== 'icon' || (a.type === 'icon' && opt('bg', null))) {
    const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    if (opt('bg', 'auto') === 'auto' && magentaCorners(data, info.width, info.height)) buf = await sharp(Buffer.from(matte(data, info.width, info.height).rgba.buffer), { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
    else buf = await removeBackground(buf, opt('bg', 'auto'), +opt('tolerance', 36));
    if (a.type === 'uicut') {   // pockets of the key colour shut inside the shape (the crack in the wordmark's A) are not reached from the corners: clear whatever is still plainly magenta
      const { data: d, info: fo } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      for (let i = 0; i < d.length; i += 4) { const k = Math.min(d[i], d[i + 2]) - d[i + 1]; if (k > 12) { const t = Math.min(1, (k - 12) / 40); d[i + 3] = Math.round(d[i + 3] * (1 - t)); d[i] = d[i + 2] = d[i + 1]; } }
      buf = await sharp(d, { raw: { width: fo.width, height: fo.height, channels: 4 } }).png().toBuffer();
    }
    if (!args.includes('--no-trim')) buf = await sharp(buf).trim({ threshold: 1 }).png().toBuffer();
    const pad = a.type === 'sprite' ? Math.round(D.h * (1 - (D.anchor ? D.anchor[1] : 1))) : 0;
    buf = await sharp(buf).resize(D.w, D.h - pad, { fit: 'contain', position: 'bottom', background: CLEAR }).extend({ bottom: pad, background: CLEAR }).png().toBuffer();
    Object.assign(a, { w: D.w, h: D.h, anchor: D.anchor, frames: 1 }); delete a.cols; delete a.tall;
    size = await finish(a, sharp(buf));
    if (QC) await checker(buf, D.w, D.h, path.join(QC, id + '.jpg'));
  } else if (a.type === 'uitex') {
    buf = await tileable(buf, D.w, TEXTURE[id] || { to: [128, 128, 128], gain: 1 });
    Object.assign(a, { w: D.w, h: D.h });
    size = await finish(a, sharp(buf), { quality: 92 });
    if (QC) {   // three by three: any seam shows as a grid
      const nine = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) nine.push({ input: buf, left: x * D.w, top: y * D.h });
      fs.mkdirSync(QC, { recursive: true });
      await sharp({ create: { width: D.w * 3, height: D.h * 3, channels: 3, background: '#000' } }).composite(nine).jpeg({ quality: 90 }).toFile(path.join(QC, id + '.3x3.jpg'));
    }
  } else {
    // a world map painted on a canvas of another shape is squeezed to fit, never cropped: the places must stay under their labels
    const img = sharp(buf).resize(D.w, D.h, { fit: id === 'ui.worldmap' ? 'fill' : 'cover', position: 'centre' });
    Object.assign(a, { w: D.w, h: D.h });
    size = await finish(a, a.type === 'app' ? img : img.removeAlpha(), { quality: a.type === 'background' ? 86 : 90 });
    buf = await sharp(buf).resize(D.w, D.h, { fit: 'cover' }).png().toBuffer();
  }
  console.log(`imported ${id} -> ${a.file} (${a.w}x${a.h}, ${Math.round(size / 1024)} KB)`);
  if (id === 'app.icon512') for (const [sid, s] of [['app.icon192', 192], ['app.touch', 180]]) {
    const b = manifest.assets.find(x => x.id === sid);
    await sharp(buf).resize(s, s).flatten({ background: '#16303a' }).png().toFile(path.join(ROOT, b.file)); b.status = 'final';
  }
}

// ---- pose sheets: nine poses of one character on magenta -> one picture of equal frames, feet on one line ----
// A sprite may have a second sheet, poses2.<id> (the party does): the same person from behind and four more actions.
// Both are cut the same way, brought to one scale (join), and laid out as eighteen frames, six to a row.
async function cut(raw) {
  const { data, info } = await sharp(raw).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, m = matte(data, W, H), cs = cells(m.rgba, W, H);
  return { poses: cs.cells.map(c => (c ? lift(m.rgba, W, cs.label, c) : null)), notes: cs.notes, bg: m.bgShare };
}
async function importPoses(raw, id, manifest, raw2 = null) {
  const a = manifest.assets.find(x => x.id === id), D = DESIGN[id];
  if (!a || !D || a.type !== 'sprite') throw new Error(`"${id}" is not a sprite in assets/manifest.json`);
  const one = await cut(raw), notes = one.notes.filter(n => !/^pose 9 is in/.test(n));   // a fallen fighter and the sword beside them are two pieces, as they should be
  if (one.poses.slice(0, 5).some(p => !p)) throw new Error(`${one.notes.join('; ') || 'no figures found'} (background ${Math.round(one.bg * 100)}%)`);
  let poses = one.poses.map(p => p || one.poses[0]);                     // a pose the painter skipped falls back to standing
  if (raw2) {
    const two = await cut(raw2), j = join(one.poses, two.poses);
    poses = j.poses;
    const backsOnly = poseKind(id) !== 'fighter' && two.poses.slice(0, 5).every(Boolean) && !two.poses.slice(5).some(Boolean);   // townsfolk are painted from behind and nothing more
    if (j.note) notes.push(j.note); else if (!backsOnly) notes.push(...two.notes.map(n => 'second sheet: ' + n));
  }
  const n = poses.length, cols = n > 9 ? 6 : 3;
  const animal = !!D.amb && AMBIENT[D.amb].kind === 'animal', upright = D.h >= D.w * 1.1 && !animal;   // people stand on their feet; beasts and floating things are centred on their bulk
  const pl = plan(poses.map(sized), D, { upright, lying: poseKind(id) === 'fighter' ? [8] : [] });
  const layers = [];
  for (let k = 0; k < n; k++) {
    const p = poses[k], at = pl.at[k];
    const input = await sharp(Buffer.from(p.buf.buffer, p.buf.byteOffset, p.buf.byteLength), { raw: { width: p.w, height: p.h, channels: 4 } }).resize(at.w, at.h, { kernel: 'lanczos3', fit: 'fill' }).png().toBuffer();
    layers.push({ input, left: (k % cols) * pl.fw + Math.max(0, Math.min(pl.fw - at.w, at.dx)), top: Math.floor(k / cols) * pl.fh + Math.max(0, at.dy) });
  }
  const sheet = await sharp({ create: { width: pl.fw * cols, height: pl.fh * Math.ceil(n / cols), channels: 4, background: CLEAR } }).composite(layers).png().toBuffer();
  Object.assign(a, { w: pl.fw, h: pl.fh, frames: n, cols, anchor: [0.5, +(pl.base / pl.fh).toFixed(4)], tall: pl.tall, scale: +((D.scale || 0.3) / pl.shrink).toFixed(4) });
  const size = await finish(a, sharp(sheet));
  if (QC) await checker(sheet, pl.fw * cols, pl.fh * Math.ceil(n / cols), path.join(QC, id + '.jpg'));
  console.log(`posed ${id} -> ${a.file} (${n} x ${pl.fw}x${pl.fh}, scale ${pl.scale.toFixed(2)}, ${Math.round(size / 1024)} KB)${notes.length ? '  NOTE: ' + notes.join('; ') : ''}`);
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
/** A sheet of cut-out objects (props): each cell's shapes are lifted off the magenta, like poses, then sized like a single prop. */
async function importCutSheet(raw, sheetId, ids, manifest) {
  const { data, info } = await sharp(raw).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, m = matte(data, W, H), cs = cells(m.rgba, W, H);
  console.log(`sheet ${sheetId}: ${W}x${H}, ${ids.length} cut-outs`);
  for (let k = 0; k < ids.length; k++) {
    const a = manifest.assets.find(x => x.id === ids[k]), D = DESIGN[ids[k]], c = cs.cells[k];
    if (!a || !D) { console.error(`  unknown asset ${ids[k]}`); continue; }
    if (!c) { console.error(`  ${ids[k]}: empty cell, skipped`); continue; }
    const p = lift(m.rgba, W, cs.label, c);
    const buf = await sharp(Buffer.from(p.buf.buffer), { raw: { width: p.w, height: p.h, channels: 4 } }).resize(D.w, D.h, { fit: 'contain', position: 'bottom', background: CLEAR }).png().toBuffer();
    Object.assign(a, { w: D.w, h: D.h }); await finish(a, sharp(buf));
    if (QC) await checker(buf, D.w, D.h, path.join(QC, ids[k] + '.jpg'));
    console.log(`  ${ids[k]} <- cell ${k + 1} (${p.w}x${p.h})`);
  }
}
async function importSheet(raw, sheetId, ids, manifest) {
  if (ids.every(id => (manifest.assets.find(x => x.id === id) || {}).type === 'prop')) return importCutSheet(raw, sheetId, ids, manifest);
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
      const D = DESIGN[a.id]; if (D) Object.assign(a, { w: D.w, h: D.h });   // the size it is designed at now, whatever an earlier import made of it
      const inset = Math.round(Math.min(w, h) * 0.015) + 1;   // shave the pink fringe where paint meets the gutter
      buf = await sharp(data, { raw: { width: W, height: H, channels: 4 } }).extract({ left: bx0 + inset, top: by0 + inset, width: w - inset * 2, height: h - inset * 2 }).resize(a.w, a.h, { fit: 'cover', position: 'centre', kernel: 'lanczos3' }).removeAlpha().png().toBuffer();
    }
    await finish(a, sharp(buf));
    console.log(`  ${ids[k]} <- cell ${k + 1} (${w}x${h})`);
  }
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
const readJson = f => (fs.existsSync(path.join(ROOT, f)) ? JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')) : {});
const SHEETS = { ...readJson('tools/art-sheets.json'), ...readJson('tools/art-sheets-more.json') };
if (args[0] === '--all') {
  const dir = path.resolve(args[1] || 'art/raw'), names = fs.readdirSync(dir).sort(), posed = new Set(names.map(f => /^poses\.(.+)\.(png|jpe?g|webp)$/i.exec(f)).filter(Boolean).map(m => m[1]));
  let ok = 0; const failed = [];
  for (const f of names) {
    const m = /^(.+)\.(png|jpe?g|webp)$/i.exec(f); if (!m) continue;
    const full = path.join(dir, f), name = m[1];
    try {
      if (SHEETS[name]) await importSheet(full, name, SHEETS[name], manifest);
      else if (name.startsWith('poses2.')) continue;                               // taken together with its first sheet
      else if (name.startsWith('poses.')) { const second = names.find(x => x.startsWith('poses2.' + name.slice(6) + '.') && /\.(png|jpe?g|webp)$/i.test(x)); await importPoses(full, name.slice(6), manifest, second ? path.join(dir, second) : null); }
      else if (posed.has(name)) { console.log(`skip ${f}: poses.${name} replaces it`); continue; }
      else await importOne(full, name, manifest);
      ok++;
    } catch (e) { failed.push(f); console.error(`FAILED ${f}: ${e.message}`); }
  }
  console.log(`${ok} files imported${failed.length ? `, ${failed.length} failed: ${failed.join(', ')}` : ''}`);
} else if (args.length >= 2 && args[1].startsWith('poses.')) await importPoses(path.resolve(args[0]), args[1].slice(6), manifest);
else if (args.length >= 2) await importOne(path.resolve(args[0]), args[1], manifest);
else { console.log('usage: node tools/import-art.mjs <raw-file> <asset-id> [--bg auto|none|#rrggbb] [--tolerance 36] [--no-trim]\n       node tools/import-art.mjs --all art/raw'); process.exit(1); }
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
console.log('manifest updated. Run: node tools/gen-sw-files.mjs  (bumps the offline cache)');
