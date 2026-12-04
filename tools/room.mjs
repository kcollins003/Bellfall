#!/usr/bin/env node
// Interiors painted at their own scale (DECISIONS 115). A room fills only a third of its 48x32 picture, so painted with
// the whole picture it came back with floorboards a pace wide and a table for giants. Here the room alone is the
// picture: the plan is the room's `room.crop` (21x14 cells, 3:2) drawn at 1536x1024 with narrow boards, every piece of
// `room.furnish` at its true size and a pale figure in the margin for scale; the painting is set back into the full
// picture at double size (no stitch pass needed: the room is already painted finer than that).
//
//   node tools/room.mjs plan <area> <out-dir>          plan.<area>.png and the job on stdout
//   node tools/room.mjs join <area> <painted.png> [--qc dir]   writes the background asset (3072x2048), manifest detail 2
// Then fit the area's props/clutter to what was painted: node tools/walkcheck.mjs <area>, npm test, gen-sw-files.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { AREAS } from '../src/data/areas/index.js';
import { BASE } from './art-style.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const [cmd, id, arg] = process.argv.slice(2), opt = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const area = AREAS[id];
if (!cmd || !area || !area.room || !arg) { console.log('usage: node tools/room.mjs plan <area> <out-dir> | join <area> <painted.png>   (the area needs `room: { crop, furnish, paint }`)'); process.exit(1); }
const [CX, CY, CW, CH] = area.room.crop, PW = 1536, PH = 1024, C = PW / CW;
const floor = new Set();
for (const [op, t, x, y, w, h] of area.layout) if (op === 'fill') for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) t === 'void' ? floor.delete(i + ',' + j) : floor.add(i + ',' + j);
const F = (x, y) => floor.has(x + ',' + y), X = x => (x - CX) * C, Y = y => (y - CY) * C;
const rnd = (a, b) => { let h = (a * 73856093) ^ (b * 19349663); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export const PROMPT = a => `Generate an image. The attached image is the plan of one room for a hand-painted fantasy role-playing game, in the classic late-1990s view: seen from above and a little from the south, so the north wall shows its face and the other three walls show only their tops. Paint it as a finished, richly detailed interior, 1536x1024, landscape 3:2, exactly the same framing, nothing cropped, walls and doorway exactly where they are on the plan. ` +
  `Scale is the whole point of this picture. The pale figure standing in the left margin of the plan shows exactly how big a grown person is here. Do not paint the figure. Paint everything else to fit a person of that size: the floorboards are narrow, no wider than that person's foot is long, exactly as fine as on the plan, dozens of boards from the north wall to the door; a chair or stool seat is no wider than the figure's shoulders; a table top would reach the figure's hip; a cask comes to its waist; the doorway is a little wider than one person. This is a big room and its furniture is small in it. Every brown, grey or coloured shape on the plan is one piece of furniture: paint each one where it is drawn and no larger than it is drawn. ` +
  `${a.room.paint} The room is lived in and full of small true things, all at that same scale, none of them oversized. Keep the open floor open: the bare boards on the plan stay bare boards. No people, no animals, no text, no grid, no border. Outside the walls is plain flat darkness. ${BASE.replace('overcast light from the upper left', 'no daylight but what the door and small windows let in')}.`;

if (cmd === 'plan') {
  let o = `<rect width="${PW}" height="${PH}" fill="#09090d"/>`;
  const xs = [...floor].map(k => +k.split(',')[0]), ys = [...floor].map(k => +k.split(',')[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  // floor: six boards to a cell, each a slightly different brown, butt joints staggered
  const B = 6;
  for (const k of floor) { const [x, y] = k.split(',').map(Number); o += `<rect x="${X(x)}" y="${Y(y)}" width="${C + 0.5}" height="${C + 0.5}" fill="#8e6c46"/>`; }
  for (let y = y0; y <= y1; y++) for (let b = 0; b < B; b++) {
    const row = y * B + b; let x = x0; while (x <= x1) {
      const len = 2 + Math.floor(rnd(row, x) * 4), off = x === x0 ? rnd(row, 7) * 2 : 0, xe = Math.min(x1 + 1, x + len - off);
      for (let i = Math.floor(x); i < xe; i++) if (F(i, y)) { const a = Math.max(x, i), e = Math.min(xe, i + 1), t = 118 + Math.round(rnd(row, Math.floor(x * 10)) * 26); o += `<rect x="${X(a)}" y="${Y(y) + b * C / B}" width="${(e - a) * C + 0.5}" height="${C / B + 0.5}" fill="rgb(${t + 20},${t - 12},${t - 50})"/>`; }
      if (F(Math.floor(xe - 0.01), y) && xe <= x1) o += `<path d="M${X(xe)} ${Y(y) + b * C / B} v${C / B}" stroke="#4a3520" stroke-width="1.6"/>`;
      x = xe;
    }
    o += `<path d="M${X(x0)} ${Y(y) + b * C / B} H${X(x1 + 1)}" stroke="#4a3520" stroke-width="1.4" opacity="${F(x0, y) && F(x1, y) ? 1 : 0}"/>`;
  }
  for (const k of floor) { const [x, y] = k.split(',').map(Number); if (!(F(x0, y) && F(x1, y))) for (let b = 0; b < B; b++) o += `<path d="M${X(x)} ${Y(y) + b * C / B} h${C}" stroke="#4a3520" stroke-width="1.4"/>`; }
  // walls: the north wall's face (two cells high) above the top row of floor; wall-tops on the other sides
  const top = y => { for (let x = x0; x <= x1; x++) if (F(x, y) && !F(x, y - 1)) return true; return false; };
  for (let y = y0; y <= y1; y++) if (top(y)) { let a = null; for (let x = x0; x <= x1 + 1; x++) { const on = F(x, y) && !F(x, y - 1); if (on && a === null) a = x; if (!on && a !== null) { if (x - a > 4) { o += `<rect x="${X(a) - C * 0.3}" y="${Y(y - 2)}" width="${(x - a) * C + C * 0.6}" height="${2 * C}" fill="#3b3e4d"/>`; for (let r = 0; r < 6; r++) { o += `<path d="M${X(a) - C * 0.3} ${Y(y - 2) + r * C / 3} h${(x - a) * C + C * 0.6}" stroke="#2a2c38" stroke-width="2"/>`; for (let s = (r % 2) * 0.4; s < x - a; s += 0.8) o += `<path d="M${X(a + s)} ${Y(y - 2) + r * C / 3} v${C / 3}" stroke="#2a2c38" stroke-width="2"/>`; } } a = null; } } }
  const W = 0.3 * C, wt = (x, y, w, h) => { o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#4a4d5e" stroke="#2a2c38" stroke-width="2"/>`; };
  for (const k of floor) { const [x, y] = k.split(',').map(Number);
    if (!F(x - 1, y)) wt(X(x) - W, Y(y) - (F(x, y - 1) ? 0 : 0), W, C + (F(x, y + 1) ? 0 : W));
    if (!F(x + 1, y)) wt(X(x + 1), Y(y), W, C + (F(x, y + 1) ? 0 : W));
    if (!F(x, y + 1) && y + 1 < CY + CH) wt(X(x) - (F(x - 1, y) ? 0 : W), Y(y + 1), C + (F(x - 1, y) ? 0 : W), W); }
  // furniture, each at its true size
  const R = (f, fill, extra = '') => `<rect x="${X(f.x)}" y="${Y(f.y)}" width="${f.w * C}" height="${f.h * C}" rx="4" fill="${fill}" stroke="#1c140c" stroke-width="3" ${extra}/>`;
  for (const f of area.room.furnish) {
    const cx = X(f.x + (f.w || 0) / 2), cy = Y(f.y + (f.h || 0) / 2);
    if (f.k === 'rug') o += `<rect x="${X(f.x)}" y="${Y(f.y)}" width="${f.w * C}" height="${f.h * C}" fill="${f.c || '#7a3b2e'}" opacity="0.75" stroke="#c9a45a" stroke-width="4"/>`;
    else if (f.k === 'mat') o += `<rect x="${X(f.x)}" y="${Y(f.y)}" width="${f.w * C}" height="${f.h * C}" fill="#b89a4e" opacity="0.85"/>`;
    else if (f.k === 'hearth') o += `<rect x="${X(f.x)}" y="${Y(f.y)}" width="${f.w * C}" height="${f.h * C}" fill="#55524e" stroke="#1c140c" stroke-width="3"/><path d="M${X(f.x + 0.4)} ${Y(f.y + f.h)} v${-f.h * C * 0.6} q${(f.w - 0.8) * C / 2} ${-C * 0.5} ${(f.w - 0.8) * C} 0 v${f.h * C * 0.6} z" fill="#e8892a"/>`;
    else if (f.k === 'window') o += `<rect x="${X(f.x)}" y="${Y(f.y)}" width="${f.w * C}" height="${f.h * C}" fill="#cfd8c0" stroke="#5a3e22" stroke-width="5"/>`;
    else if (f.k === 'round' || f.k === 'cask' || f.k === 'stool' || f.k === 'post') { const r = (f.r || 0.5) * C, cx2 = X(f.x), cy2 = Y(f.y); o += f.k === 'post' ? `<rect x="${cx2 - r}" y="${cy2 - r}" width="${2 * r}" height="${2 * r}" fill="#4d371f" stroke="#1c140c" stroke-width="3"/>` : `<circle cx="${cx2}" cy="${cy2}" r="${r}" fill="${f.k === 'cask' ? '#6b4a26' : f.k === 'stool' ? '#5a3e22' : '#80592f'}" stroke="#1c140c" stroke-width="3"/>` + (f.k === 'cask' ? `<circle cx="${cx2}" cy="${cy2}" r="${r * 0.6}" fill="none" stroke="#3a3a3a" stroke-width="3"/>` : ''); if (f.k === 'round') for (let i = 0; i < (f.stools || 3); i++) { const an = (f.turn || 0.5) + i * 2 * Math.PI / (f.stools || 3); o += `<circle cx="${cx2 + Math.cos(an) * (r + 0.3 * C)}" cy="${cy2 + Math.sin(an) * (r + 0.3 * C)}" r="${0.2 * C}" fill="#5a3e22" stroke="#1c140c" stroke-width="2"/>`; } }
    else if (f.k === 'shelf') { o += R(f, '#5b4024'); const n = Math.round(f.w * 5); for (let i = 0; i < n; i++) o += `<rect x="${X(f.x) + 5 + i * (f.w * C - 10) / n}" y="${Y(f.y) + 4}" width="${(f.w * C - 10) / n - 2}" height="${f.h * C - 8}" fill="${['#7d2f26', '#2f4a3a', '#8a7440', '#3a3f5a'][i % 4]}"/>`; }
    else if (f.k === 'chest') o += R(f, '#4a3a2a') + `<path d="M${X(f.x)} ${cy} h${f.w * C}" stroke="#8a8a90" stroke-width="5"/><rect x="${cx - 5}" y="${cy - 6}" width="10" height="12" fill="#d2a84e"/>`;
    else if (f.k === 'stairs') { o += R(f, '#6a4a2a'); const n = Math.round(f.w * 3); for (let i = 1; i < n; i++) o += `<path d="M${X(f.x) + i * f.w * C / n} ${Y(f.y)} v${f.h * C}" stroke="#2c1f10" stroke-width="3"/>`; }
    else if (f.k === 'sacks') o += `<ellipse cx="${cx}" cy="${cy}" rx="${f.w * C / 2}" ry="${f.h * C / 2}" fill="#a8946a" stroke="#1c140c" stroke-width="3"/>`;
    else { o += R(f, f.k === 'bench' ? '#5a3e22' : f.k === 'bed' ? '#6d5a48' : '#80592f'); if (f.k === 'desk') o += `<rect x="${X(f.x) + 10}" y="${Y(f.y) + 8}" width="${0.5 * C}" height="${0.35 * C}" fill="#e6dcc0"/><rect x="${X(f.x + f.w) - 10 - 0.5 * C}" y="${Y(f.y) + 8}" width="${0.5 * C}" height="${0.35 * C}" fill="#e6dcc0"/><circle cx="${cx}" cy="${cy}" r="7" fill="#d2a84e"/>`; if (f.k === 'bed') o += `<rect x="${X(f.x) + 6}" y="${Y(f.y) + 6}" width="${0.5 * C}" height="${f.h * C - 12}" fill="#e6dcc0"/>`; if (f.k === 'counter') for (const t of [0.15, 0.4, 0.62, 0.85]) o += `<circle cx="${X(f.x + f.w * t)}" cy="${cy}" r="8" fill="#b9bcc4"/>`; }
  }
  // the scale figure, in the dark margin left of the room: 0.55 of a cell across the shoulders, 1.45 cells tall
  { const fx = X(x0) - 1.5 * C, fy = Y((y0 + y1) / 2 + 1), h = 1.45 * C, w = 0.55 * C; o += `<g fill="#e9e4d6"><circle cx="${fx}" cy="${fy - h + 0.13 * h}" r="${0.12 * h}"/><path d="M${fx - w / 2} ${fy - h * 0.72} q${w / 2} ${-h * 0.1} ${w} 0 l${-w * 0.12} ${h * 0.4} l${w * 0.02} ${h * 0.32} h${-w * 0.3} l${-w * 0.1} ${-h * 0.3} l${-w * 0.1} ${h * 0.3} h${-w * 0.3} l${w * 0.02} ${-h * 0.32} z"/></g>`; }
  fs.mkdirSync(arg, { recursive: true });
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}">${o}</svg>`)).png().toFile(path.join(arg, `plan.${id}.png`));
  console.log(JSON.stringify([{ id: `room.${id}`, attachSaved: [`plan.${id}`], prompt: PROMPT(area) }]));
} else if (cmd === 'join') {
  const S = 2, CELL = 32 * S, OW = 48 * CELL, OH = 32 * CELL, w = CW * CELL, h = CH * CELL, FE = 40;
  const room = await sharp(arg).resize(w, h, { fit: 'fill', kernel: 'lanczos3' }).removeAlpha().raw().toBuffer();
  const out = Buffer.alloc(OW * OH * 3), dark = [10, 8, 6];
  for (let i = 0; i < OW * OH; i++) { out[i * 3] = dark[0]; out[i * 3 + 1] = dark[1]; out[i * 3 + 2] = dark[2]; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = Math.min(1, x / FE, y / FE, (w - 1 - x) / FE, (h - 1 - y) / FE), o = ((CY * CELL + y) * OW + CX * CELL + x) * 3, i = (y * w + x) * 3; for (let c = 0; c < 3; c++) out[o + c] = Math.round(dark[c] + (room[i + c] - dark[c]) * k); }
  const manifestFile = path.join(ROOT, 'assets/manifest.json'), manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8')), a = manifest.assets.find(x => x.id === `bg.${id}.0`);
  await sharp(out, { raw: { width: OW, height: OH, channels: 3 } }).webp({ quality: +opt('quality', 84), effort: 5, smartSubsample: true }).toFile(path.join(ROOT, a.file));
  a.detail = S; a.status = 'final'; fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 1));
  const qc = opt('qc', null); if (qc) { fs.mkdirSync(qc, { recursive: true }); await sharp(arg).jpeg({ quality: 88 }).toFile(path.join(qc, `room.${id}.jpg`)); }
  console.log(`joined ${id} -> ${a.file} (${OW}x${OH}, ${Math.round(fs.statSync(path.join(ROOT, a.file)).size / 1024)} KB). Now: walkcheck, fit props/clutter, npm test, gen-sw-files`);
}
