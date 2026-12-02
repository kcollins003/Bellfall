// Cutting a painted pose sheet apart. Pure functions over raw RGBA, so the same code runs in Node (tools/import-art.mjs)
// and in a browser tab (to check a freshly painted sheet before it is ever downloaded).
//
// A sheet is nine figures in a 3x3 grid on flat magenta. Three steps:
//   matte()  magenta -> transparent, with the pink fringe taken out of the edge pixels
//   cells()  which pixels belong to which of the nine poses (connected shapes, not a ruler: swords cross the gutters)
//   plan()   one common scale and one frame size for the nine, feet on one baseline, bodies centred
//   join()   a second sheet of the same character (seen from behind, and more actions) brought to the first one's size
// Everything is plain arrays in, plain arrays out.

/** Flat magenta itself. Anything only partly magenta (a soft edge, mist, a shadow painted on the sheet) is paint seen through it, and is un-mixed by matte(). */
export const isBg = (d, i) => d[i] > 200 && d[i + 2] > 200 && d[i + 1] < 80 && Math.abs(d[i] - d[i + 2]) < 60;

/**
 * Returns a new RGBA buffer: background alpha 0, and paint un-mixed from the magenta it was blended with.
 * Two things are taken out. At the very edge (two pixels), each pixel is compared with the paint just inside it, which
 * handles any colour of clothing. Further in (fifteen pixels), anything that still reads as strongly pink is treated as
 * something neutral seen through magenta, which is what smoke, mist, torn cloth and ghosts are on a magenta sheet: the
 * pink comes out and the pixel becomes as see-through as it was painted. Purples the painter meant (a violet scarf) are
 * far weaker than that and are left alone.
 */
export function matte(src, W, H) {
  const N = W * H, out = new Uint8ClampedArray(src.length), bg = new Uint8Array(N), D = new Uint16Array(N);
  let nbg = 0;
  for (let i = 0; i < N; i++) if (isBg(src, i * 4)) { bg[i] = 1; nbg++; } else D[i] = 60000;
  // distance to the nearest background pixel in thirds of a pixel (3-4 chamfer, two sweeps)
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    let d = D[i]; if (!d) continue;
    if (x > 0) d = Math.min(d, D[i - 1] + 3);
    if (y > 0) { d = Math.min(d, D[i - W] + 3); if (x > 0) d = Math.min(d, D[i - W - 1] + 4); if (x < W - 1) d = Math.min(d, D[i - W + 1] + 4); }
    D[i] = d;
  }
  for (let y = H - 1, i = N - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--, i--) {
    let d = D[i]; if (!d) continue;
    if (x < W - 1) d = Math.min(d, D[i + 1] + 3);
    if (y < H - 1) { d = Math.min(d, D[i + W] + 3); if (x < W - 1) d = Math.min(d, D[i + W + 1] + 4); if (x > 0) d = Math.min(d, D[i + W - 1] + 4); }
    D[i] = d;
  }
  const EDGE = 6, ZONE = 45, M = [255, 0, 255];                 // two pixels, fifteen pixels
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, o = i * 4;
    if (bg[i]) continue;                                        // stays 0,0,0,0
    let r = src[o], g = src[o + 1], b = src[o + 2], a = 1;
    if (D[i] <= EDGE) {
      // the colour just inside the edge, to tell paint from pink
      let fr = 0, fg = 0, fb = 0, n = 0;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const j = yy * W + xx; if (D[j] <= EDGE) continue; fr += src[j * 4]; fg += src[j * 4 + 1]; fb += src[j * 4 + 2]; n++; }
      if (n >= 3) { fr /= n; fg /= n; fb /= n; } else { fr = 45; fg = 38; fb = 40; }   // a thin thing (a blade tip, a bowstring): assume the dark rim
      const vr = M[0] - fr, vg = M[1] - fg, vb = M[2] - fb, vv = vr * vr + vg * vg + vb * vb || 1;
      let t = ((r - fr) * vr + (g - fg) * vg + (b - fb) * vb) / vv;
      t = Math.max(0, Math.min(1, t)); if (t < 0.06) t = 0;
      if (t > 0.92) continue;
      if (t > 0) { const k = 1 - t; r = (r - t * M[0]) / k; g = (g - t * M[1]) / k; b = (b - t * M[2]) / k; a = k; }
    }
    if (D[i] <= ZONE) {
      const pink = Math.min(r, b) - g;                          // how much magenta a neutral colour would have had to take on to look like this
      if (pink > 30) {
        const w = Math.min(1, (pink - 30) / 40), fade = D[i] <= 24 ? 1 : 1 - (D[i] - 24) / (ZONE - 24), t = Math.min(0.97, pink / 255 * w * w * (3 - 2 * w) * fade);
        if (t > 0.02) { const k = 1 - t; r = (r - t * 255) / k; g = g / k; b = (b - t * 255) / k; a *= k; }
      }
    }
    if (a < 0.05) continue;
    out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = Math.round(255 * a);
  }
  return { rgba: out, bgShare: nbg / N };
}

/** Connected shapes (8-way) of everything that is not transparent, each given to one of the grid's cells. */
export function cells(rgba, W, H, cols = 3, rows = 3) {
  const N = W * H, label = new Int32Array(N), comps = [], stack = new Int32Array(N);
  for (let s = 0; s < N; s++) {
    if (label[s] || rgba[s * 4 + 3] < 40) continue;
    const id = comps.length + 1; let sp = 0, area = 0, x0 = W, y0 = H, x1 = 0, y1 = 0, sx = 0, sy = 0;
    stack[sp++] = s; label[s] = id;
    while (sp) {
      const p = stack[--sp], x = p % W, y = (p / W) | 0;
      area++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const q = yy * W + xx; if (label[q] || rgba[q * 4 + 3] < 40) continue;
        label[q] = id; stack[sp++] = q;
      }
    }
    comps.push({ id, area, x0, y0, x1, y1, cx: sx / area, cy: sy / area, cell: -1 });
  }
  const cw = W / cols, ch = H / rows, big = comps.filter(c => c.area >= cw * ch * 0.012), notes = [];
  const cellAt = c => Math.min(rows - 1, Math.floor(c.cy / ch)) * cols + Math.min(cols - 1, Math.floor(c.cx / cw));
  for (const c of big) { c.cell = cellAt(c); if (c.x1 - c.x0 > cw * 1.5 || c.y1 - c.y0 > ch * 1.5) notes.push(`a shape ${c.x1 - c.x0 + 1}x${c.y1 - c.y0 + 1} px is wider than a cell: two poses may be touching`); }
  const gap = (a, b) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.y0 - b.y1, b.y0 - a.y1));
  for (const c of comps) {
    if (c.cell >= 0) continue;
    let best = null, bd = Infinity; for (const b of big) { const d = gap(c, b); if (d < bd) { bd = d; best = b; } }
    if (best && bd <= cw * 0.14) c.cell = best.cell;            // a dropped sword, a halo, a puff of breath: goes with its figure
    else if (c.area >= 80) c.cell = cellAt(c);                  // something on its own, big enough to mean it
  }
  const out = [];
  for (let k = 0; k < cols * rows; k++) {
    const mine = comps.filter(c => c.cell === k), bigs = mine.filter(c => big.includes(c));
    if (!bigs.length) { out.push(null); notes.push(`pose ${k + 1} is missing`); continue; }
    if (bigs.length > 1) notes.push(`pose ${k + 1} is in ${bigs.length} large pieces`);
    out.push({ ids: mine.map(c => c.id), x0: Math.min(...mine.map(c => c.x0)), y0: Math.min(...mine.map(c => c.y0)), x1: Math.max(...mine.map(c => c.x1)), y1: Math.max(...mine.map(c => c.y1)), area: mine.reduce((t, c) => t + c.area, 0) });
  }
  return { label, cells: out, notes, shapes: comps.length, large: big.length };
}

/** Copy one pose out to its own tight RGBA buffer, leaving behind anything that belongs to a neighbour. */
export function lift(rgba, W, label, cell) {
  const w = cell.x1 - cell.x0 + 1, h = cell.y1 - cell.y0 + 1, buf = new Uint8ClampedArray(w * h * 4), ids = new Set(cell.ids);
  let sx = 0, sa = 0, fx = 0, fa = 0; const feetFrom = h * 0.72;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = (cell.y0 + y) * W + cell.x0 + x; if (!ids.has(label[p])) continue;
    const o = (y * w + x) * 4, a = rgba[p * 4 + 3];
    buf[o] = rgba[p * 4]; buf[o + 1] = rgba[p * 4 + 1]; buf[o + 2] = rgba[p * 4 + 2]; buf[o + 3] = a;
    sx += x * a; sa += a; if (y >= feetFrom) { fx += x * a; fa += a; }
  }
  return { buf, w, h, midX: sa ? sx / sa : w / 2, feetX: fa ? fx / fa : w / 2 };
}

/**
 * One scale and one frame size for the nine poses.
 *   poses: [{ w, h, midX, feetX }] as lifted;  design: { w, h } the size one standing figure was meant to fill;
 *   o.upright: stand on their feet (people) or not (four legs, things that float);  o.lying: indexes drawn lying down.
 * Returns { scale, fw, fh, base, tall, at: [{ dx, dy, w, h }] }: where each scaled pose goes inside its fw x fh frame.
 */
export function plan(poses, design, o = {}) {
  const upright = o.upright !== false, lying = new Set(o.lying || [8]), stand = poses.slice(0, 5).filter(Boolean);
  const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const refH = med(stand.map(p => p.h)), refW = med(stand.map(p => p.w));
  let scale = Math.min(design.h * 0.9 / refH, upright ? Infinity : design.w * 0.94 / refW);
  const pad = Math.round(design.h * 0.06), cap = o.cap || Math.max(512, Math.max(design.w, design.h) * 1.7);
  const size = s => {
    let half = 0, top = 0;
    poses.forEach((p, k) => { if (!p) return; const ax = (lying.has(k) || !upright ? p.midX : p.feetX) * s; half = Math.max(half, ax, p.w * s - ax); top = Math.max(top, p.h * s); });
    return { fw: Math.ceil((half * 2 + 8) / 4) * 4, fh: Math.ceil((top + pad + 8) / 4) * 4 };
  };
  let { fw, fh } = size(scale), shrink = 1;
  const full = scale;
  while (fw > cap || fh > cap) { scale *= Math.min(cap / fw, cap / fh, 0.995); ({ fw, fh } = size(scale)); }   // frames are rounded up, so creep down until both sides fit
  shrink = scale / full;
  const base = fh - Math.round(pad * shrink);
  const at = poses.map((p, k) => { if (!p) return null; const w = Math.max(1, Math.round(p.w * scale)), h = Math.max(1, Math.round(p.h * scale)), ax = (lying.has(k) || !upright ? p.midX : p.feetX) * scale; return { dx: Math.round(fw / 2 - ax), dy: Math.min(fh - h, base - h + (lying.has(k) ? Math.round(pad * shrink * 0.5) : 0)), w, h }; });
  return { scale, shrink, fw, fh, base, tall: Math.round(refH * scale / 0.9), at };
}

/** If the painter left a pose out of the second sheet, the first-sheet pose that stands in for it: back views fall back to front views, flinch and kneel to standing, drinking to the skill pose, guarding to the wind-up. */
export const SECOND_FALLBACK = [0, 1, 2, 3, 4, 0, 7, 0, 5];
/**
 * Eighteen poses from two sheets of nine. Two sheets are rarely painted at quite the same size, so the second is
 * measured against the first by standing height (poses 1-5 of each) and every one of its poses carries that factor as `k`.
 *   first, second: nine lifted poses each (null where the painter left one out)
 * Returns { poses, k, note }: eighteen poses, or the first nine and a note if the second sheet cannot be used.
 */
export function join(first, second) {
  const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
  const front = first.map(p => p || first[0]), backs = second.slice(0, 5).filter(Boolean);
  if (backs.length < 3) return { poses: front, k: 1, note: 'second sheet has no usable back views: nine poses kept' };
  const k = med(first.slice(0, 5).filter(Boolean).map(p => p.h)) / med(backs.map(p => p.h));
  if (!(k > 0.6 && k < 1.7)) return { poses: front, k, note: `second sheet is painted at ${k.toFixed(2)}x the size of the first: nine poses kept` };
  return { poses: front.concat(second.map((p, i) => (p ? { ...p, k } : front[SECOND_FALLBACK[i]]))), k, note: '' };
}
/** A lifted pose as plan() should see it: at its own sheet's scale factor. */
export const sized = p => (p ? { w: p.w * (p.k || 1), h: p.h * (p.k || 1), midX: p.midX * (p.k || 1), feetX: p.feetX * (p.k || 1) } : null);
