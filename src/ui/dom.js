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
