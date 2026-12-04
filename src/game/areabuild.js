// Turns an area definition (data) into its collision layer: walk grid, sight grid, terrain map and occluders.
// Pure: used by the game, the placeholder-art generator, the layout exporter and the tests.
import { CELL } from '../rules/consts.js';

export const TERRAIN = {
  void:     { walk: 0, opaque: 1, color: '#0b0c11' },
  grass:    { walk: 1, color: '#55703f', step: 'dirt' },
  marsh:    { walk: 1, color: '#47583c', step: 'mud' },
  mud:      { walk: 1, color: '#5e4d38', step: 'mud' },
  dirt:     { walk: 1, color: '#8f7853', step: 'dirt' },
  stone:    { walk: 1, color: '#84868d', step: 'stone' },
  floor:    { walk: 1, color: '#585b68', step: 'stone' },
  wood:     { walk: 1, color: '#8e6c45', step: 'wood' },
  water:    { walk: 0, color: '#2c5870' },
  shallows: { walk: 1, color: '#4b8396', step: 'splash' },
  reeds:    { walk: 1, color: '#73803e', step: 'mud' },
  wall:     { walk: 0, opaque: 1, color: '#33343e' },
  brass:    { walk: 1, color: '#8c7440', step: 'stone' },
};
export const TERRAIN_IDS = Object.keys(TERRAIN);

// Footprints and occlusion (in cells) for props baked into the painted background.
export const PROPS = {
  tree:   { w: 1, h: 1, tall: 2.2, wide: 1, opaque: 0 },
  deadtree: { w: 1, h: 1, tall: 2.0, wide: 0.8, opaque: 0 },
  rock:   { w: 1, h: 1, tall: 0, opaque: 0 },
  pillar: { w: 1, h: 1, tall: 1.6, wide: 0, opaque: 0 },
  house:  { tall: 1.3, opaque: 1 },
  tower:  { tall: 2.2, opaque: 1 },
  stall:  { tall: 0.6, opaque: 0, roof: 1 },
  bell:   { w: 2, h: 2, tall: 1.6, wide: 0, opaque: 0 },
  wreck:  { tall: 0, opaque: 0, walk: 1 },
  crates: { w: 1, h: 1, tall: 0.4, opaque: 0 },
  table:  { tall: 0, opaque: 0 },
  counter: { tall: 0, opaque: 0 },
  roundtable: { tall: 0, opaque: 0 },
};

export function buildArea(def) {
  const { w, h } = def, n = w * h;
  const terrain = new Uint8Array(n);
  const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < w && y < h) terrain[y * w + x] = t; };
  const T = name => { const i = TERRAIN_IDS.indexOf(name); if (i < 0) throw new Error('unknown terrain ' + name); return i; };
  for (const op of def.layout) {
    const [kind, tn, ...a] = op, t = T(tn);
    if (kind === 'fill') { const [x, y, ww, hh] = a; for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) set(i, j, t); }
    else if (kind === 'circle') { const [cx, cy, r] = a; for (let j = Math.floor(cy - r); j <= cy + r; j++) for (let i = Math.floor(cx - r); i <= cx + r; i++) if ((i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 <= r * r) set(i, j, t); }
    else if (kind === 'path') {
      const [pts, width] = a, hw = width / 2;
      for (let k = 0; k < pts.length - 1; k++) {
        const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], len = Math.hypot(x1 - x0, y1 - y0), steps = Math.ceil(len * 2) + 1;
        for (let s = 0; s <= steps; s++) {
          const px = x0 + (x1 - x0) * s / steps + 0.5, py = y0 + (y1 - y0) * s / steps + 0.5;
          for (let j = Math.floor(py - hw); j <= py + hw; j++) for (let i = Math.floor(px - hw); i <= px + hw; i++) if (Math.abs(i + 0.5 - px) <= hw && Math.abs(j + 0.5 - py) <= hw) set(i, j, t);
        }
      }
    } else throw new Error('unknown layout op ' + kind);
  }
  const walk = new Uint8Array(n), opaque = new Uint8Array(n);
  for (let i = 0; i < n; i++) { const d = TERRAIN[TERRAIN_IDS[terrain[i]]]; walk[i] = d.walk; opaque[i] = d.opaque ? 1 : 0; }
  const occluders = [], props = [];
  for (const p of def.props || []) {
    const d = PROPS[p.type]; if (!d) throw new Error('unknown prop ' + p.type);
    const pw = p.w || d.w || 1, ph = p.h || d.h || 1;
    props.push({ ...p, w: pw, h: ph });
    if (!d.walk) for (let j = p.y; j < p.y + ph; j++) for (let i = p.x; i < p.x + pw; i++) { if (i < 0 || j < 0 || i >= w || j >= h) continue; walk[j * w + i] = 0; if (d.opaque) opaque[j * w + i] = 1; }
    // A roof is as solid as the wall under it. The painting shows a house's roof (and a stall's awning) rising over the
    // ground behind it; that ground was open, so people walked "behind" the house and seemed to pass through it.
    const roof = d.opaque ? Math.ceil(d.tall) : d.roof || 0;
    for (let j = p.y - roof; j < p.y; j++) for (let i = p.x; i < p.x + pw; i++) if (i >= 0 && j >= 0 && i < w && j < h) walk[j * w + i] = 0;
    if (d.tall) {
      const wide = d.wide || 0;
      occluders.push({ soft: !d.opaque, leafy: p.type === 'tree', x: (p.x - wide) * CELL, y: (p.y - d.tall) * CELL, w: (pw + wide * 2) * CELL, h: (d.tall + (d.opaque ? 0 : ph - 0.1)) * CELL, baseY: (p.y + (d.opaque ? 0 : ph - 0.1)) * CELL });
    }
  }
  // Things the painter put in the picture that the plan never had (a drying rack, barrels, a pool moved across the room):
  // closed to walking, open to sight, drawn by nobody. [x, y, w, h] in cells. `open` is the reverse: ground the painting
  // shows as plain floor where the plan had water.
  for (const [x, y, ww, hh] of def.open || []) for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (i >= 0 && j >= 0 && i < w && j < h) { walk[j * w + i] = 1; opaque[j * w + i] = 0; terrain[j * w + i] = T(def.openAs || 'floor'); }
  for (const [x, y, ww, hh] of def.clutter || []) for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (i >= 0 && j >= 0 && i < w && j < h) walk[j * w + i] = 0;
  return { w, h, terrain, grid: { w, h, walk, opaque }, occluders, props };
}

/** Things one uses that lie flat, hang, or are part of a wall: they can be walked over. Everything else that stands in the world (chests, shrines, stones) is in the way. */
export const FLAT_PROPS = new Set(['prop.bellrope', 'prop.hatch', 'prop.reedmark', 'prop.lock', 'prop.plaque', 'prop.bellglow', 'prop.firering', 'prop.flue']);
/** The cells taken up by an area's standing chests and fixtures (ones that are always there). */
export const solidCells = def => [...(def.containers || []), ...(def.interactables || [])].filter(o => !o.showIf && o.solid !== false && !FLAT_PROPS.has(o.sprite)).map(o => [o.x, o.y]);
/** Rect of cells covered by a gate (door / barricade) definition. */
export function gateCells(g) {
  const out = [];
  for (let j = g.y; j < g.y + (g.h || 1); j++) for (let i = g.x; i < g.x + (g.w || 1); i++) out.push([i, j]);
  return out;
}
export function setGate(grid, g, open) {
  for (const [i, j] of gateCells(g)) { grid.walk[j * grid.w + i] = open ? 1 : 0; if (g.opaque) grid.opaque[j * grid.w + i] = open ? 0 : 1; }
}
export const cellCenter = (cx, cy) => ({ x: cx * CELL + CELL / 2, y: cy * CELL + CELL / 2 });
