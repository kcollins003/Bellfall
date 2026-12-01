// Grid helpers: A* pathfinding, line of sight, nearest walkable cell. Grid = { w, h, walk:Uint8Array, opaque:Uint8Array }.
import { CELL } from './consts.js';

export const cellOf = v => Math.floor(v / CELL);
export const centerOf = c => c * CELL + CELL / 2;
export function walkable(g, cx, cy) { return cx >= 0 && cy >= 0 && cx < g.w && cy < g.h && g.walk[cy * g.w + cx] === 1; }
export function walkablePx(g, x, y) { return walkable(g, cellOf(x), cellOf(y)); }
export function opaque(g, cx, cy) { return cx < 0 || cy < 0 || cx >= g.w || cy >= g.h || g.opaque[cy * g.w + cx] === 1; }

export function nearestWalkable(g, cx, cy, maxR = 12) {
  if (walkable(g, cx, cy)) return [cx, cy];
  for (let r = 1; r <= maxR; r++) {
    let best = null, bd = 1e9;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (walkable(g, cx + dx, cy + dy)) { const d = dx * dx + dy * dy; if (d < bd) { bd = d; best = [cx + dx, cy + dy]; } }
    }
    if (best) return best;
  }
  return null;
}

/** True if a straight walk between two pixel points stays on walkable cells. */
export function walkLine(g, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 8));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    if (!walkablePx(g, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false;
  }
  return true;
}

/** Line of sight between two pixel points (blocked by opaque cells). */
export function los(g, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 12));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (opaque(g, cellOf(x0 + (x1 - x0) * t), cellOf(y0 + (y1 - y0) * t))) return false;
  }
  return true;
}

let _g = null, _came = null, _open = null, _closed = null, _gs = null;
function ensure(g) {
  const n = g.w * g.h;
  if (!_gs || _gs.length < n) { _gs = new Float32Array(n); _came = new Int32Array(n); _closed = new Uint8Array(n); }
}
/** A* over 8-connected cells (no corner cutting). Returns a smoothed list of pixel waypoints, or null. */
export function findPath(g, x0, y0, x1, y1, maxNodes = 6000) {
  const s = nearestWalkable(g, cellOf(x0), cellOf(y0), 3);
  const e = nearestWalkable(g, cellOf(x1), cellOf(y1));
  if (!s || !e) return null;
  const goalExact = walkablePx(g, x1, y1);
  if (s[0] === e[0] && s[1] === e[1]) return [{ x: goalExact ? x1 : centerOf(e[0]), y: goalExact ? y1 : centerOf(e[1]) }];
  ensure(g);
  const W = g.w, n = W * g.h;
  _gs.fill(Infinity, 0, n); _closed.fill(0, 0, n);
  const si = s[1] * W + s[0], ei = e[1] * W + e[0];
  const heap = [], hf = [];
  const push = (i, f) => { heap.push(i); hf.push(f); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (hf[p] <= hf[c]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; [hf[p], hf[c]] = [hf[c], hf[p]]; c = p; } };
  const pop = () => { const top = heap[0]; const li = heap.pop(), lf = hf.pop(); if (heap.length) { heap[0] = li; hf[0] = lf; let c = 0; for (;;) { const l = c * 2 + 1, r = l + 1; let m = c; if (l < heap.length && hf[l] < hf[m]) m = l; if (r < heap.length && hf[r] < hf[m]) m = r; if (m === c) break; [heap[m], heap[c]] = [heap[c], heap[m]]; [hf[m], hf[c]] = [hf[c], hf[m]]; c = m; } } return top; };
  const h = (cx, cy) => { const dx = Math.abs(cx - e[0]), dy = Math.abs(cy - e[1]); return Math.max(dx, dy) + 0.4142 * Math.min(dx, dy); };
  _gs[si] = 0; _came[si] = -1; push(si, h(s[0], s[1]));
  let found = false, count = 0;
  while (heap.length && count++ < maxNodes) {
    const cur = pop();
    if (cur === ei) { found = true; break; }
    if (_closed[cur]) continue;
    _closed[cur] = 1;
    const cx = cur % W, cy = (cur / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const nx = cx + dx, ny = cy + dy;
      if (!walkable(g, nx, ny)) continue;
      if (dx && dy && (!walkable(g, cx + dx, cy) || !walkable(g, cx, cy + dy))) continue;
      const ni = ny * W + nx;
      if (_closed[ni]) continue;
      const ng = _gs[cur] + (dx && dy ? 1.4142 : 1);
      if (ng < _gs[ni]) { _gs[ni] = ng; _came[ni] = cur; push(ni, ng + h(nx, ny)); }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let i = ei; i !== -1; i = _came[i]) cells.push(i);
  cells.reverse();
  const pts = cells.map(i => ({ x: centerOf(i % W), y: centerOf((i / W) | 0) }));
  pts[0] = { x: x0, y: y0 };
  if (goalExact) pts[pts.length - 1] = { x: x1, y: y1 };
  // string-pull
  const out = [];
  let a = 0;
  while (a < pts.length - 1) {
    let b = pts.length - 1;
    while (b > a + 1 && !walkLine(g, pts[a].x, pts[a].y, pts[b].x, pts[b].y)) b--;
    out.push(pts[b]);
    a = b;
  }
  return out;
}

/** Flood fill from a cell; returns Uint8Array of reachable cells. Used by tests to validate areas. */
export function flood(g, cx, cy) {
  const seen = new Uint8Array(g.w * g.h);
  if (!walkable(g, cx, cy)) return seen;
  const q = [cx, cy]; seen[cy * g.w + cx] = 1;
  while (q.length) {
    const y = q.pop(), x = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (walkable(g, nx, ny) && !seen[ny * g.w + nx]) { seen[ny * g.w + nx] = 1; q.push(nx, ny); }
    }
  }
  return seen;
}
