// Cutting painted pose sheets apart (tools/pose-cut.mjs). Pure pixel work: no image library needed. Run with: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { matte, cells, lift, plan, isBg } from '../tools/pose-cut.mjs';

/** A 3x3 sheet on magenta: in each cell a dark-rimmed coloured figure, soft-edged the way a painter leaves it. */
function sheet(W, H, draw) {
  const d = new Uint8ClampedArray(W * H * 4);
  for (let i = 0; i < W * H; i++) { d[i * 4] = 255; d[i * 4 + 1] = 0; d[i * 4 + 2] = 255; d[i * 4 + 3] = 255; }
  const put = (x, y, r, g, b, a = 1) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; d[o] = d[o] * (1 - a) + r * a; d[o + 1] = d[o + 1] * (1 - a) + g * a; d[o + 2] = d[o + 2] * (1 - a) + b * a; };
  const box = (x0, y0, w, h, c) => { for (let y = y0 - 1; y <= y0 + h; y++) for (let x = x0 - 1; x <= x0 + w; x++) { const edge = x < x0 || y < y0 || x >= x0 + w || y >= y0 + h, rim = !edge && (x < x0 + 2 || y < y0 + 2 || x >= x0 + w - 2 || y >= y0 + h - 2); if (edge) put(x, y, 30, 26, 28, 0.5); else if (rim) put(x, y, 30, 26, 28); else put(x, y, ...c); } };
  draw(box);
  return d;
}
const W = 600, H = 600, C = 200;
const figures = box => {
  for (let k = 0; k < 9; k++) {
    const cx = (k % 3) * C + C / 2, by = Math.floor(k / 3) * C + C - 20;
    if (k === 8) { box(cx - 70, by - 40, 140, 40, [200, 160, 60]); box(cx + 20, by + 6, 50, 5, [210, 214, 220]); }   // lying down, sword dropped beside
    else { const lean = [0, 6, -4, 8, -6, 14, 22, 0][k]; box(cx - 30 + lean, by - 150, 60, 150, [200, 160, 60]); if (k === 6) box(cx + 30 + lean, by - 100, 62, 6, [210, 214, 220]); }   // pose 7 thrusts a blade far to the right
  }
};

test('magenta goes, paint stays, and the pink fringe is taken out of the edge', () => {
  const src = sheet(W, H, figures), m = matte(src, W, H);
  assert.ok(m.bgShare > 0.7 && m.bgShare < 0.9, 'background share ' + m.bgShare);
  assert.equal(m.rgba[3], 0, 'a corner is transparent');
  const cx = C / 2, by = C - 20, inside = ((by - 80) * W + cx) * 4;
  assert.deepEqual([...m.rgba.slice(inside, inside + 4)], [200, 160, 60, 255], 'the middle of a figure is untouched');
  for (let y = by - 152; y < by + 2; y++) for (let x = cx - 33; x < cx + 33; x++) {   // nothing left around the figure reads as pink
    const o = (y * W + x) * 4; if (m.rgba[o + 3] < 30) continue;
    assert.ok(!(m.rgba[o] > 120 && m.rgba[o + 2] > 120 && m.rgba[o + 1] < 60), `pink left at ${x},${y}: ${[...m.rgba.slice(o, o + 4)]}`);
  }
  assert.ok(isBg([250, 8, 246, 255], 0), 'magenta with a little noise in it is background');
  assert.ok(!isBg([122, 94, 168, 255], 0), 'a violet scarf is not');
});

test('smoke and torn cloth painted over magenta come out see-through, not pink', () => {
  // a dark figure with a wide soft skirt of mist: each ring further out is more magenta showing through neutral grey
  const src = sheet(W, H, box => box(70, 40, 60, 120, [70, 68, 72]));
  const mix = (x, y, t) => { const o = (y * W + x) * 4; src[o] = 70 * (1 - t) + 255 * t; src[o + 1] = 68 * (1 - t); src[o + 2] = 72 * (1 - t) + 255 * t; };
  for (let y = 60; y < 140; y++) for (let k = 1; k <= 8; k++) mix(130 + k, y, k / 12);          // t from 0.08 to 0.67, eight pixels wide
  const m = matte(src, W, H);
  for (const k of [3, 5, 7]) {
    const o = (100 * W + 130 + k) * 4, [r, g, b, a] = m.rgba.slice(o, o + 4), t = k / 12;
    assert.ok(Math.abs(a / 255 - (1 - t)) < 0.2, `mist ${k} px out should be about ${Math.round((1 - t) * 100)}% solid, is ${Math.round(a / 2.55)}%`);
    assert.ok(Math.min(r, b) - g < 28, `mist ${k} px out still reads pink: ${[r, g, b, a]}`);
  }
  // a shadow the painter put on the sheet (darker magenta) comes out as a faint dark stain, not a pink one
  const sh = sheet(W, H, box => box(70, 40, 60, 120, [70, 68, 72])); for (let y = 162; y < 170; y++) for (let x = 80; x < 120; x++) { const o = (y * W + x) * 4; sh[o] = 170; sh[o + 1] = 0; sh[o + 2] = 170; }
  const ms = matte(sh, W, H), so = (165 * W + 100) * 4;
  assert.ok(ms.rgba[so + 3] < 110 && ms.rgba[so] < 40 && ms.rgba[so + 2] < 40, `a painted shadow should be dark and mostly clear: ${[...ms.rgba.slice(so, so + 4)]}`);
  // a violet scarf at the very edge of a figure keeps its colour
  const v = sheet(W, H, box => box(70, 40, 60, 120, [122, 94, 168])), mv = matte(v, W, H), o = (100 * W + 76) * 4;
  assert.ok(mv.rgba[o + 3] > 215 && mv.rgba[o + 2] - mv.rgba[o + 1] > 50, `violet near an edge was washed out: ${[...mv.rgba.slice(o, o + 4)]}`);
});

test('nine poses are found by shape, each keeps its loose pieces, and a neighbour\'s blade stays out', () => {
  const m = matte(sheet(W, H, figures), W, H), cs = cells(m.rgba, W, H);
  assert.equal(cs.cells.filter(Boolean).length, 9, cs.notes.join('; '));
  const poses = cs.cells.map(c => lift(m.rgba, W, cs.label, c));
  assert.ok(poses[8].w >= 138 && poses[8].h >= 50, 'the fallen figure includes the sword beside it: ' + poses[8].w + 'x' + poses[8].h);
  assert.ok(poses[6].w > poses[0].w + 40, 'the thrusting pose is wider');
  assert.ok(Math.abs(poses[0].feetX - poses[0].w / 2) < 3, 'feet are found under a standing figure');
  assert.ok(poses[6].feetX < poses[6].w * 0.45, 'and stay under the body when a blade sticks out');
});

test('one scale, one frame size, feet on one line', () => {
  const m = matte(sheet(W, H, figures), W, H), cs = cells(m.rgba, W, H), poses = cs.cells.map(c => lift(m.rgba, W, cs.label, c));
  const pl = plan(poses, { w: 256, h: 320 });
  assert.ok(Math.abs(pl.scale - 288 / poses[0].h) < 0.02, 'a standing figure fills nine tenths of the design height');
  assert.equal(pl.fw % 4, 0); assert.equal(pl.fh % 4, 0);
  for (let k = 0; k < 8; k++) assert.equal(pl.at[k].dy + pl.at[k].h, pl.base, `pose ${k + 1} stands on the baseline`);
  for (const a of pl.at) assert.ok(a.dx >= 0 && a.dx + a.w <= pl.fw && a.dy >= 0 && a.dy + a.h <= pl.fh, 'every pose fits its frame');
  assert.ok(Math.abs(pl.tall - 320) <= 2);
  const small = plan(poses, { w: 256, h: 320 }, { cap: 200 });
  assert.ok(small.fw <= 200 && small.fh <= 200 && small.shrink < 1, 'a sheet too big for its cap is shrunk, and says by how much');
});

test('a pose the painter left out is reported, not guessed at', () => {
  const cs = (m => cells(m.rgba, W, H))(matte(sheet(W, H, box => { for (let k = 0; k < 8; k++) box((k % 3) * C + 70, Math.floor(k / 3) * C + 30, 60, 150, [90, 120, 80]); }), W, H));
  assert.equal(cs.cells[8], null); assert.ok(cs.notes.some(n => /pose 9 is missing/.test(n)));
});
