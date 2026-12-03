// Tiny DOM helpers.
import { Assets } from '../engine/assets.js';
export function h(tag, props, ...kids) {
  const [head, ...cls] = tag.split('.');
  const [name, id] = head.split('#');
  const el = document.createElement(name || 'div');
  if (id) el.id = id;
  if (cls.length) el.className = cls.join(' ');
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className += ' ' + v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && k !== 'list') el[k] = v;
    else el.setAttribute(k, v);
  }
  for (const k of kids.flat(9)) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k)));
  return el;
}
export const clear = el => { while (el.firstChild) el.removeChild(el.firstChild); return el; };
export const icon = (id, cls = '') => h('img.' + (cls || 'ic'), { src: Assets.frameUrl(id), alt: '', draggable: false });
/** Tap vs long-press on any element (nothing in the UI depends on hover). */
export function pressable(el, onTap, onLong) {
  let timer = null, long = false, sx = 0, sy = 0;
  el.addEventListener('pointerdown', e => { long = false; sx = e.clientX; sy = e.clientY; clearTimeout(timer); if (onLong) timer = setTimeout(() => { long = true; onLong(e); }, 450); });
  el.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > 12) clearTimeout(timer); });
  el.addEventListener('pointerup', () => clearTimeout(timer));
  el.addEventListener('pointerleave', () => clearTimeout(timer));
  el.addEventListener('contextmenu', e => { e.preventDefault(); if (onLong) { long = true; onLong(e); } });
  el.addEventListener('click', e => { if (long) { long = false; e.preventDefault(); return; } onTap && onTap(e); });
  return el;
}
export const signed = n => (n > 0 ? '+' : '') + n;

/** A line of dialogue as nodes: text between *asterisks* is what someone does while they speak, set apart from what they say. */
export function rich(text) {
  const out = [], parts = String(text).split(/\*([^*]+)\*/);
  parts.forEach((p, i) => { if (!p) return; out.push(i % 2 ? h('span.beat', null, p) : document.createTextNode(p)); });
  return out;
}

/** The interface's own marks, drawn as engraved lines in whatever colour the button gives them (no picture files). */
const GLYPHS = {
  journal: '<path d="M12 6.6c-2-1.4-4.6-1.9-7.6-1.5v12.6c3-.4 5.6.1 7.6 1.5 2-1.4 4.6-1.9 7.6-1.5V5.100c-3-.4-5.600.1-7.600 1.500z"/><path d="M12 6.6v12.6"/><path d="M6.600 8.300c1.300 0 2.500.2 3.400.6M6.600 11.200c1.300 0 2.500.2 3.400.6M17.400 8.300c-1.300 0-2.500.2-3.400.6M17.400 11.200c-1.300 0-2.500.2-3.400.6" stroke-width="1.100"/>',
  inventory: '<path d="M4.800 9.600h14.400l-1 9.600H5.800z"/><path d="M4.800 9.600c0 4.200 3 5.800 7.200 5.800s7.200-1.600 7.200-5.800"/><path d="M8.600 9.600V7.400a3.400 3.400 0 0 1 6.800 0v2.200"/><path d="M12 14.200v2.400"/>',
  map: '<path d="M3.800 6.600l5.200-2 6 2 5.200-2v13l-5.200 2-6-2-5.200 2z"/><path d="M9 4.600v13M15 6.600v13"/><path d="M11.200 9.400l1.800 1.800M13 9.400l-1.800 1.800" stroke-width="1.200"/>',
  menu: '<circle cx="12" cy="12" r="5.600"/><circle cx="12" cy="12" r="2.300"/><path d="M12 2.800v3.600M12 17.600v3.600M2.800 12h3.600M17.600 12h3.600M5.500 5.500l2.500 2.500M16 16l2.500 2.500M5.500 18.500L8 16M16 8l2.500-2.500" stroke-width="2.400"/>',
  all: '<circle cx="12" cy="7.400" r="2.500"/><path d="M7.200 19.200c0-3.800 2-5.800 4.800-5.800s4.800 2 4.800 5.800"/><circle cx="5.600" cy="9.400" r="1.900"/><path d="M2.400 18c0-2.800 1.300-4.300 3.200-4.300.7 0 1.300.2 1.800.5"/><circle cx="18.400" cy="9.400" r="1.900"/><path d="M21.600 18c0-2.800-1.300-4.300-3.200-4.300-.7 0-1.300.2-1.800.5"/>',
  highlight: '<path d="M2.400 12s3.600-6.200 9.600-6.200 9.600 6.200 9.600 6.200-3.600 6.200-9.600 6.200S2.400 12 2.400 12z"/><circle cx="12" cy="12" r="2.900"/><path d="M12 2.200v1.800M5.200 4.400l1 1.500M18.800 4.400l-1 1.500" stroke-width="1.300"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4.200" stroke-linecap="butt"/>',
  play: '<path d="M8 4.800l11 7.200-11 7.200z" fill="currentColor"/>',
};
export function glyph(name, cls = 'glyph') {
  const el = document.createElement('span'); el.className = cls;
  el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPHS[name] || ''}</svg>`;
  return el;
}
