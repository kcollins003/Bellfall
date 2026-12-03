#!/usr/bin/env node
// Two halves of an area repainted at double size (tools/stitch.mjs) agree in colour where they meet but not stroke for
// stroke, which shows as a hair-line down the water. This knits the join: over a narrow band each side is cross-faded
// with the other side's picture mirrored across the join, half and half at the join itself, so the two edges are the
// same pixels and the brushwork runs through.   node tools/seam-knit.mjs [fenward|foundry]   (once, after stitching both halves)
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PAIRS = [['assets/bg/fenward.0.webp', 'assets/bg/fenward.1.webp', 'x'], ['assets/bg/foundry.0.webp', 'assets/bg/foundry.1.webp', 'y']];
const BAND = 56, ONLY = process.argv.slice(2);
for (const [fa, fb, axis] of PAIRS) {
  if (ONLY.length && !ONLY.some(n => fa.includes('/' + n + '.'))) continue;
  const A = await sharp(path.join(ROOT, fa)).removeAlpha().raw().toBuffer({ resolveWithObject: true }), B = await sharp(path.join(ROOT, fb)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = A.info.width, H = A.info.height, a = A.data, b = B.data, a0 = Buffer.from(a), b0 = Buffer.from(b);
  if (B.info.width !== W || B.info.height !== H) { console.error('sizes differ:', fa, fb); process.exit(1); }
  const L = axis === 'x' ? H : W, ia = (l, d) => (axis === 'x' ? l * W + (W - 1 - d) : (H - 1 - d) * W + l) * 3, ib = (l, d) => (axis === 'x' ? l * W + d : d * W + l) * 3;
  for (let l = 0; l < L; l++) for (let d = 0; d < BAND; d++) {
    const t = d / BAND, w = 0.5 * (1 - t * t * (3 - 2 * t)), pa = ia(l, d), pb = ib(l, d);
    for (let c = 0; c < 3; c++) { a[pa + c] = Math.round(a0[pa + c] * (1 - w) + b0[pb + c] * w); b[pb + c] = Math.round(b0[pb + c] * (1 - w) + a0[pa + c] * w); }
  }
  for (const [f, buf] of [[fa, a], [fb, b]]) { await sharp(buf, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 84, effort: 5, smartSubsample: true }).toFile(path.join(ROOT, f + '.tmp')); fs.renameSync(path.join(ROOT, f + '.tmp'), path.join(ROOT, f)); }
  console.log('knitted', fa, '|', fb);
}
