#!/usr/bin/env node
// Double-size backgrounds (ART_REVISIONS.md, E7). A background is 1536x1024; the painter cannot make a bigger picture
// in one go, so the picture is cut into four overlapping quarters, each quarter is repainted at twice the detail, and
// the four are stitched back into 3072x2048.
//
//   node tools/stitch.mjs cut <asset-id> <original.png> <out-dir>      four quarters, q.<asset-id>.<0-3>.png, and their jobs on stdout
//   node tools/stitch.mjs check <asset-id> <original.png> <dir>        how far each repainted quarter (q2.<asset-id>.<n>.png) has drifted
//   node tools/stitch.mjs join <asset-id> <original.png> <dir> [--qc dir] [--force]   stitch, write the asset, keep the manifest's design size
//
// Two things keep the result honest. (1) Nothing may move: the game's collision is built on the original, so each
// quarter is compared with the original block by block and a quarter whose blocks have slid more than MOVE px is
// refused. (2) The four quarters come back in four slightly different moods: only the fine detail of a repaint is
// kept (what is left after a wide blur is taken out); the broad colour and light are the original's, enlarged. The
// overlaps are cross-faded. The renderer maps any image width onto the chunk, so no engine change is needed.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { BASE } from './art-style.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const W = 1536, H = 1024, QW = 832, QH = 555, MOVE = 4;             // quarter size keeps 3:2; 128 px and 86 px of overlap
const AT = [[0, 0], [W - QW, 0], [0, H - QH], [W - QW, H - QH]];
const [cmd, id, src, dir] = process.argv.slice(2), flag = k => process.argv.includes('--' + k), opt = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
if (!cmd || !id || !src || !dir) { console.log('usage: node tools/stitch.mjs cut|check|join <asset-id> <original.png> <dir>'); process.exit(1); }
export const PROMPT = `Generate an image. The attached image is one part of a hand-painted top-down map for a game. Paint the same picture again at twice the detail, 1536x1024, landscape 3:2, the whole frame filled with exactly the same framing, nothing cropped. Nothing may move: every wall, door, roof, path, fence, tree, rock, pool, bank and shadow stays exactly where it is, the same size and shape, with the same colours and the same light. Only the brushwork gets finer: stone courses, roof tiles, planks, leaves, reeds, ripples, moss and grain painted crisply where the attached picture is soft. Add no new objects, no people, no creatures, no text, no grid, no border. ${BASE}.`;

const gray = async (input, w, h) => (await sharp(input).resize(w, h, { fit: 'fill' }).greyscale().blur(1.2).raw().toBuffer());
/** How far each block of a repainted quarter sits from the same block of the original, in original pixels. */
async function drift(orig, quarter, n) {
  const [x0, y0] = AT[n], a = await gray(await sharp(orig).extract({ left: x0, top: y0, width: QW, height: QH }).toBuffer(), QW, QH), b = await gray(quarter, QW, QH);
  const BW = 104, BH = 111, R = 10, out = [];
  for (let by = 0; by + BH <= QH; by += BH) for (let bx = 0; bx + BW <= QW; bx += BW) {
    let ma = 0, va = 0; for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) ma += a[(by + y) * QW + bx + x]; ma /= BW * BH;
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) va += (a[(by + y) * QW + bx + x] - ma) ** 2;
    if (va / (BW * BH) < 60) continue;                              // a flat block (open water, dark rock) says nothing about position
    let best = Infinity, bdx = 0, bdy = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      let s = 0, c = 0, mb = 0;
      for (let y = 0; y < BH; y += 2) for (let x = 0; x < BW; x += 2) { const yy = by + y + dy, xx = bx + x + dx; if (yy < 0 || xx < 0 || yy >= QH || xx >= QW) continue; mb += b[yy * QW + xx]; c++; }
      if (c < BW * BH / 6) continue; mb /= c;
      for (let y = 0; y < BH; y += 2) for (let x = 0; x < BW; x += 2) { const yy = by + y + dy, xx = bx + x + dx; if (yy < 0 || xx < 0 || yy >= QH || xx >= QW) continue; s += Math.abs((a[(by + y) * QW + bx + x] - ma) - (b[yy * QW + xx] - mb)); }
      s /= c; if (s < best) { best = s; bdx = dx; bdy = dy; }
    }
    out.push({ bx, by, dx: bdx, dy: bdy, d: Math.hypot(bdx, bdy), err: best });
  }
  const ds = out.map(o => o.d).sort((p, q) => p - q);
  return { blocks: out, median: ds[ds.length >> 1] || 0, p90: ds[Math.floor(ds.length * 0.9)] || 0, max: ds.at(-1) || 0, n: out.length };
}

if (cmd === 'cut') {
  fs.mkdirSync(dir, { recursive: true }); const jobs = [];
  for (let n = 0; n < 4; n++) {
    await sharp(src).resize(W, H, { fit: 'fill' }).extract({ left: AT[n][0], top: AT[n][1], width: QW, height: QH }).png().toFile(path.join(dir, `q.${id}.${n}.png`));
    jobs.push({ id: `q2.${id}.${n}`, chat: null, attachSaved: [`q.${id}.${n}`], prompt: PROMPT });
  }
  console.log(JSON.stringify(jobs));
} else {
  const report = [];
  for (let n = 0; n < 4; n++) { const f = path.join(dir, `q2.${id}.${n}.png`); if (!fs.existsSync(f)) { console.error('missing', f); process.exit(1); } const r = await drift(src, f, n); report.push(r); console.log(`${id} quarter ${n}: drift median ${r.median.toFixed(1)} px, 9 in 10 under ${r.p90.toFixed(1)}, worst ${r.max.toFixed(1)} (${r.n} blocks)${r.p90 > MOVE ? '  MOVED' : ''}`); }
  const bad = report.filter(r => r.p90 > MOVE).length;
  if (cmd === 'check') process.exit(bad ? 2 : 0);
  if (bad && !flag('force')) { console.error(`${bad} quarter(s) moved more than ${MOVE} px: not stitched (repaint them, or --force)`); process.exit(2); }
  // ---- join ----
  const S = 2, OW = W * S, OH = H * S, qw = QW * S, qh = QH * S, LOW = 14;
  const base = await sharp(src).resize(OW, OH, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();           // the original, enlarged: its colour and light are kept
  const acc = new Float32Array(OW * OH * 3), wsum = new Float32Array(OW * OH);
  for (let n = 0; n < 4; n++) {
    const q = sharp(path.join(dir, `q2.${id}.${n}.png`)).resize(qw, qh, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha();
    const px = await q.clone().raw().toBuffer(), lo = await q.clone().blur(LOW).raw().toBuffer();
    const ox = AT[n][0] * S, oy = AT[n][1] * S, fx = (W - 2 * (W - QW)) * S, fy = (H - 2 * (H - QH)) * S;   // overlap widths, doubled
    for (let y = 0; y < qh; y++) for (let x = 0; x < qw; x++) {
      const wx = AT[n][0] ? Math.min(1, (x + 0.5) / fx) : Math.min(1, (qw - x - 0.5) / fx), wy = AT[n][1] ? Math.min(1, (y + 0.5) / fy) : Math.min(1, (qh - y - 0.5) / fy);
      const w = (wx * wx * (3 - 2 * wx)) * (wy * wy * (3 - 2 * wy)) + 1e-4, o = (oy + y) * OW + ox + x, i = (y * qw + x) * 3;
      for (let c = 0; c < 3; c++) acc[o * 3 + c] += (px[i + c] - lo[i + c]) * w;
      wsum[o] += w;
    }
  }
  const baseLo = await sharp(base, { raw: { width: OW, height: OH, channels: 3 } }).blur(LOW).raw().toBuffer();
  const out = Buffer.alloc(OW * OH * 3);
  for (let o = 0; o < OW * OH; o++) for (let c = 0; c < 3; c++) out[o * 3 + c] = Math.max(0, Math.min(255, Math.round(baseLo[o * 3 + c] + acc[o * 3 + c] / wsum[o])));
  const manifestFile = path.join(ROOT, 'assets/manifest.json'), manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8')), a = manifest.assets.find(x => x.id === id);
  if (!a) { console.error('unknown asset', id); process.exit(1); }
  const file = path.join(ROOT, a.file), img = sharp(out, { raw: { width: OW, height: OH, channels: 3 } });
  await img.clone().webp({ quality: +opt('quality', 82), effort: 5, smartSubsample: true }).toFile(file);
  a.detail = S; fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1));
  const qc = opt('qc', null); if (qc) { fs.mkdirSync(qc, { recursive: true }); await img.clone().extract({ left: OW / 2 - 768, top: OH / 2 - 512, width: 1536, height: 1024 }).jpeg({ quality: 90 }).toFile(path.join(qc, id + '.x2.centre.jpg')); await sharp(base, { raw: { width: OW, height: OH, channels: 3 } }).extract({ left: OW / 2 - 768, top: OH / 2 - 512, width: 1536, height: 1024 }).jpeg({ quality: 90 }).toFile(path.join(qc, id + '.x1.centre.jpg')); }
  console.log(`stitched ${id} -> ${a.file} (${OW}x${OH}, ${Math.round(fs.statSync(file).size / 1024)} KB). Run: node tools/gen-sw-files.mjs`);
}
