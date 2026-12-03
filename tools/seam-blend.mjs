#!/usr/bin/env node
// Two painted halves of one area never quite agree where they meet: one is a shade warmer, a path a shade paler.
// This evens the tone across the join (each row or column is eased toward the other side's colour over a wide band)
// and cross-fades the last few pixels. Run once after importing the two halves:  node tools/seam-blend.mjs [fenward|foundry]
import sharp from 'sharp';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PAIRS = [['assets/bg/fenward.0.webp', 'assets/bg/fenward.1.webp', 'x'], ['assets/bg/foundry.0.webp', 'assets/bg/foundry.1.webp', 'y']];
const BAND = 220, EDGE = 10, SMOOTH = 40, ONLY = process.argv.slice(2);   // name an area to blend only its pair: blending a pair twice flattens it
for (const [fa, fb, axis] of PAIRS) {
  if (ONLY.length && !ONLY.some(n => fa.includes('/' + n + '.'))) continue;
  const A = await sharp(path.join(ROOT, fa)).raw().toBuffer({ resolveWithObject: true }), B = await sharp(path.join(ROOT, fb)).raw().toBuffer({ resolveWithObject: true });
  const W = A.info.width, H = A.info.height, C = A.info.channels, a = A.data, b = B.data;
  const L = axis === 'x' ? H : W, at = (buf, line, depth, fromEnd) => { const x = axis === 'x' ? (fromEnd ? W - 1 - depth : depth) : line, y = axis === 'x' ? line : (fromEnd ? H - 1 - depth : depth); return (y * W + x) * C; };
  // colour step across the join, per line, then smoothed along it
  const diff = Array.from({ length: L }, () => [0, 0, 0]);
  for (let l = 0; l < L; l++) for (let c = 0; c < 3; c++) { let sa = 0, sb = 0; for (let k = 0; k < 12; k++) { sa += a[at(a, l, k, true) + c]; sb += b[at(b, l, k, false) + c]; } diff[l][c] = (sb - sa) / 12; }
  const sm = diff.map((_, l) => [0, 1, 2].map(c => { let s = 0, n = 0; for (let k = -SMOOTH; k <= SMOOTH; k++) { const j = l + k; if (j >= 0 && j < L) { s += diff[j][c]; n++; } } return s / n; }));
  for (let l = 0; l < L; l++) for (let d = 0; d < BAND; d++) { const f = 0.5 * (1 - d / BAND) ** 2; for (let c = 0; c < 3; c++) { const ia = at(a, l, d, true) + c, ib = at(b, l, d, false) + c; a[ia] = Math.max(0, Math.min(255, a[ia] + sm[l][c] * f)); b[ib] = Math.max(0, Math.min(255, b[ib] - sm[l][c] * f)); } }
  // and the last few pixels lean on each other, so no hard line is left
  for (let l = 0; l < L; l++) for (let c = 0; c < 3; c++) { const ea = a[at(a, l, 0, true) + c], eb = b[at(b, l, 0, false) + c], mid = (ea + eb) / 2; for (let d = 0; d < EDGE; d++) { const f = (1 - d / EDGE) ** 2, ia = at(a, l, d, true) + c, ib = at(b, l, d, false) + c; a[ia] += (mid - ea) * f; b[ib] += (mid - eb) * f; } }
  await sharp(a, { raw: A.info }).webp({ quality: 88 }).toFile(path.join(ROOT, fa + '.tmp')); await sharp(b, { raw: B.info }).webp({ quality: 88 }).toFile(path.join(ROOT, fb + '.tmp'));
  const fs = await import('node:fs'); fs.renameSync(path.join(ROOT, fa + '.tmp'), path.join(ROOT, fa)); fs.renameSync(path.join(ROOT, fb + '.tmp'), path.join(ROOT, fb));
  console.log('blended', fa, '|', fb, 'mean step', sm.reduce((s, v) => s + Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]), 0) / L / 3 | 0);
}
