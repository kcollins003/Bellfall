#!/usr/bin/env node
// Generates clean placeholder art for every asset that is not yet final, and keeps assets/manifest.json complete.
// Final art replaces the PNG at the same path (see tools/import-art.mjs) — the game code never changes.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { requiredAssets, LOOKS, NPCS, AMBIENT } from './assetlist.mjs';
import { AREAS } from '../src/data/areas/index.js';
import { buildArea, TERRAIN, TERRAIN_IDS } from '../src/game/areabuild.js';
import { ITEMS } from '../src/data/items.js';
import { CELL } from '../src/rules/consts.js';
import { hashSeed, makeRng } from '../src/engine/rng.js';
import { WORLD_MAP } from '../src/data/quests.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MANIFEST = path.join(ROOT, 'assets/manifest.json');
const INK = '#16161d';
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f >= 0 ? v + (255 - v) * f : v * (1 + f))))); return '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// ---------- characters ----------
function pawn({ color, skin = '#e0b48c', hair = '#3a2a1c', weight = 'medium', wtype = null, shield = false, hunched = false, face = true, s = 1 }) {
  const st = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;
  let o = `<ellipse cx="128" cy="301" rx="68" ry="15" fill="#000" opacity="0.28"/>`;
  if (wtype === 'bow') o += `<path d="M58 112 Q8 200 58 288" fill="none" stroke="#7a4f2a" stroke-width="8" stroke-linecap="round"/><path d="M58 112 L58 288" stroke="#e8e2d0" stroke-width="2"/>`;
  if (wtype === 'staff') o += `<path d="M206 300 L206 70" stroke="#7a4f2a" stroke-width="9" stroke-linecap="round"/><circle cx="206" cy="58" r="15" fill="none" stroke="#d9b24a" stroke-width="7"/>`;
  if (weight === 'light') o += `<path d="M90 132 Q128 118 166 132 L188 290 L68 290 Z" fill="${color}" ${st}/><path d="M128 130 L128 288" stroke="${shade(color, -0.3)}" stroke-width="5"/>`;
  else {
    o += `<rect x="98" y="226" width="26" height="68" rx="8" fill="#2b2b33" ${st}/><rect x="132" y="226" width="26" height="68" rx="8" fill="#2b2b33" ${st}/>`;
    o += `<rect x="84" y="126" width="88" height="112" rx="22" fill="${color}" ${st}/>`;
    if (weight === 'medium') o += `<rect x="84" y="206" width="88" height="14" fill="#5a3d24" ${st}/><path d="M104 136 L152 200 M152 136 L104 200" stroke="${shade(color, -0.35)}" stroke-width="4"/>`;
    else o += `<rect x="100" y="140" width="56" height="60" rx="10" fill="#aeb6c0" ${st}/><circle cx="78" cy="142" r="22" fill="#9aa3ad" ${st}/><circle cx="178" cy="142" r="22" fill="#9aa3ad" ${st}/>`;
  }
  const hy = hunched ? 100 : 90;
  o += `<circle cx="128" cy="${hy}" r="37" fill="${skin}" ${st}/>`;
  if (weight === 'heavy') o += `<path d="M91 ${hy - 2} A37 37 0 0 1 165 ${hy - 2} L165 ${hy - 14} L91 ${hy - 14} Z" fill="#9aa3ad" ${st}/><rect x="122" y="${hy - 16}" width="12" height="30" fill="#9aa3ad" ${st}/>`;
  else if (weight === 'light') o += `<path d="M88 ${hy + 8} A40 42 0 0 1 168 ${hy + 8} L160 ${hy - 20} Q128 ${hy - 56} 96 ${hy - 20} Z" fill="${shade(color, -0.2)}" ${st}/>`;
  else o += `<path d="M92 ${hy - 6} A37 37 0 0 1 164 ${hy - 6} Q128 ${hy - 30} 92 ${hy - 6} Z" fill="${hair}" ${st}/>`;
  if (face) o += `<circle cx="115" cy="${hy + 6}" r="4.5" fill="${INK}"/><circle cx="141" cy="${hy + 6}" r="4.5" fill="${INK}"/>`;
  else o += `<ellipse cx="128" cy="${hy + 12}" rx="10" ry="14" fill="${INK}"/>`;
  if (wtype === 'blade') o += `<path d="M196 226 L224 100" stroke="#e6ecf2" stroke-width="10" stroke-linecap="round"/><path d="M184 206 L214 216" stroke="#8a6a3a" stroke-width="9" stroke-linecap="round"/>`;
  if (wtype === 'blade' || shield) o += `<circle cx="64" cy="200" r="34" fill="#6b7785" ${st}/><circle cx="64" cy="200" r="9" fill="#c9a227"/>`;
  if (wtype === 'dagger') o += `<path d="M190 218 L216 158" stroke="#e6ecf2" stroke-width="8" stroke-linecap="round"/><path d="M66 218 L40 158" stroke="#e6ecf2" stroke-width="8" stroke-linecap="round"/>`;
  return s === 1 ? o : `<g transform="translate(${128 * (1 - s)} ${300 * (1 - s)}) scale(${s})">${o}</g>`;
}
function fit(w, h, inner, iw = 256, ih = 320) { const k = Math.min(w / iw, h / ih); return `<g transform="translate(${(w - iw * k) / 2} ${h - ih * k}) scale(${k})">${inner}</g>`; }
const ENEMY_DRAW = {
  hushling: (w, h) => `<ellipse cx="${w / 2}" cy="${h - 12}" rx="46" ry="10" fill="#000" opacity=".28"/><path d="M${w / 2 - 50} ${h - 40} Q${w / 2 - 60} 40 ${w / 2} 36 Q${w / 2 + 60} 40 ${w / 2 + 50} ${h - 40} Q${w / 2} ${h - 16} ${w / 2 - 50} ${h - 40} Z" fill="#23232e" stroke="#7fd3e6" stroke-width="5"/><circle cx="${w / 2 - 18}" cy="88" r="7" fill="#e8fbff"/><circle cx="${w / 2 + 18}" cy="88" r="7" fill="#e8fbff"/><path d="M${w / 2 - 20} ${h - 30} v18 M${w / 2 + 20} ${h - 30} v18" stroke="#23232e" stroke-width="8"/>`,
  hound: (w, h) => `<ellipse cx="${w / 2}" cy="${h - 12}" rx="100" ry="12" fill="#000" opacity=".28"/><path d="M60 ${h - 20} v-70 M100 ${h - 20} v-60 M190 ${h - 20} v-60 M226 ${h - 20} v-70" stroke="#4a3f33" stroke-width="16" stroke-linecap="round"/><ellipse cx="146" cy="${h - 100}" rx="96" ry="42" fill="#6e5f4c" stroke="${INK}" stroke-width="5"/><circle cx="52" cy="${h - 128}" r="34" fill="#7b6a55" stroke="${INK}" stroke-width="5"/><path d="M30 ${h - 160} l-8 -26 l26 14 Z M64 ${h - 164} l10 -26 l12 28 Z" fill="#4a3f33" stroke="${INK}" stroke-width="4"/><circle cx="40" cy="${h - 132}" r="5" fill="#ffd34d"/><path d="M22 ${h - 112} l34 6" stroke="#fff" stroke-width="5"/><path d="M238 ${h - 110} q30 -20 26 -50" fill="none" stroke="#6e5f4c" stroke-width="10" stroke-linecap="round"/>`,
  leech: (w, h) => `<ellipse cx="${w / 2}" cy="${h - 10}" rx="90" ry="11" fill="#000" opacity=".28"/><path d="M40 ${h - 20} Q120 ${h - 60} 150 ${h - 30} Q200 ${h - 10} 196 60 Q190 20 150 40 Q120 70 150 110 Q110 ${h - 70} 40 ${h - 20} Z" fill="#25303a" stroke="#8fd68f" stroke-width="5"/><circle cx="170" cy="50" r="20" fill="#7a1f2b" stroke="${INK}" stroke-width="4"/><circle cx="170" cy="50" r="8" fill="${INK}"/>`,
  wisp: (w, h) => `<ellipse cx="${w / 2}" cy="${h - 10}" rx="40" ry="8" fill="#000" opacity=".2"/><circle cx="${w / 2}" cy="110" r="84" fill="none" stroke="#bfe9f5" stroke-width="3" opacity=".5"/><circle cx="${w / 2}" cy="110" r="62" fill="none" stroke="#bfe9f5" stroke-width="5" opacity=".7"/><circle cx="${w / 2}" cy="110" r="40" fill="#dff6fb" opacity=".85"/><circle cx="${w / 2}" cy="110" r="18" fill="#1b2230"/>`,
  bogmother: (w, h) => { let eyes = ''; const r = makeRng(7); for (let i = 0; i < 16; i++) eyes += `<circle cx="${120 + r.int(0, 200)}" cy="${110 + r.int(0, 110)}" r="${r.int(5, 9)}" fill="${INK}"/>`; return `<ellipse cx="${w / 2}" cy="${h - 16}" rx="190" ry="22" fill="#000" opacity=".3"/><path d="M40 ${h - 30} Q20 80 ${w / 2} 50 Q${w - 20} 80 ${w - 40} ${h - 30} Q${w / 2} ${h} 40 ${h - 30} Z" fill="#c9c3a6" stroke="#5f7a3c" stroke-width="7"/>${eyes}<ellipse cx="${w / 2}" cy="${h - 110}" rx="60" ry="34" fill="#7a1f2b" stroke="${INK}" stroke-width="5"/><path d="M${w / 2 - 50} ${h - 110} h100" stroke="#fff" stroke-width="4" stroke-dasharray="6 8"/>`; },
  sexton: (w, h, big) => `<ellipse cx="${w / 2}" cy="${h - 14}" rx="${w * 0.36}" ry="16" fill="#000" opacity=".3"/><rect x="${w * 0.3}" y="${h * 0.72}" width="${w * 0.14}" height="${h * 0.24}" fill="#6a5a2e" stroke="${INK}" stroke-width="5"/><rect x="${w * 0.56}" y="${h * 0.72}" width="${w * 0.14}" height="${h * 0.24}" fill="#6a5a2e" stroke="${INK}" stroke-width="5"/><rect x="${w * 0.22}" y="${h * 0.34}" width="${w * 0.56}" height="${h * 0.42}" rx="18" fill="#b8963e" stroke="${INK}" stroke-width="6"/><path d="M${w * 0.3} ${h * 0.44} h${w * 0.4} M${w * 0.3} ${h * 0.56} h${w * 0.4}" stroke="#5f8f7a" stroke-width="6"/><path d="M${w * 0.34} ${h * 0.34} Q${w * 0.34} ${h * 0.08} ${w / 2} ${h * 0.06} Q${w * 0.66} ${h * 0.08} ${w * 0.66} ${h * 0.34} Z" fill="#d9b24a" stroke="${INK}" stroke-width="6"/><circle cx="${w / 2}" cy="${h * 0.26}" r="${w * 0.04}" fill="#7fd3e6"/><path d="M${w * 0.8} ${h * 0.4} L${w * 0.92} ${h * 0.82}" stroke="#6a5a2e" stroke-width="14" stroke-linecap="round"/><rect x="${w * 0.82}" y="${h * 0.78}" width="${w * 0.16}" height="${h * 0.1}" fill="#8f8f9a" stroke="${INK}" stroke-width="5"/>${big ? `<path d="M${w * 0.2} ${h * 0.42} q-${w * 0.14} ${h * 0.2} -${w * 0.04} ${h * 0.44}" fill="none" stroke="#8f8f9a" stroke-width="9" stroke-dasharray="14 8"/>` : ''}`,
  cantor: (w, h) => `<ellipse cx="${w / 2}" cy="${h - 14}" rx="110" ry="16" fill="#000" opacity=".3"/><circle cx="${w / 2}" cy="92" r="86" fill="none" stroke="#d9b24a" stroke-width="9" stroke-dasharray="120 16 60 22"/><path d="M${w / 2 - 50} 150 Q${w / 2} 120 ${w / 2 + 50} 150 L${w / 2 + 104} ${h - 22} L${w / 2 - 104} ${h - 22} Z" fill="#3f6b5e" stroke="${INK}" stroke-width="6"/><path d="M${w / 2} 150 V${h - 24}" stroke="#d9b24a" stroke-width="7"/><circle cx="${w / 2}" cy="96" r="44" fill="#cfd4cc" stroke="${INK}" stroke-width="6"/><ellipse cx="${w / 2}" cy="112" rx="17" ry="24" fill="${INK}"/><circle cx="${w / 2 - 17}" cy="84" r="5" fill="${INK}"/><circle cx="${w / 2 + 17}" cy="84" r="5" fill="${INK}"/>`,
};
function enemySvg(a) {
  const { w, h, enemy: id } = a;
  const P = { deserter: { color: '#8f3b2e', weight: 'heavy', wtype: 'blade' }, archer: { color: '#6b4a3a', weight: 'medium', wtype: 'bow' }, hesk: { color: '#5c2222', weight: 'heavy', wtype: 'blade' },
    thrall: { color: '#7d8590', skin: '#b9bec4', weight: 'light', face: false, hunched: true }, husk: { color: '#8f8a72', skin: '#a9a48c', weight: 'light', face: false, hunched: true },
    tam: { color: '#5d6f8a', skin: '#b9bec4', weight: 'light', face: false, hunched: true } }[id];
  const P2 = { picker: { color: '#8a7440', weight: 'medium', wtype: 'blade' }, pickershot: { color: '#6a5a30', weight: 'medium', wtype: 'bow' }, quay: { color: '#b8963e', weight: 'heavy', wtype: 'blade' },
    chorister: { color: '#35507a', skin: '#9fb0a8', weight: 'light', face: false, hunched: true }, quietling: { color: '#0a0a12', skin: '#0a0a12', weight: 'light', face: false }, unsung: { color: '#2a2c38', skin: '#3a3c48', weight: 'heavy', wtype: 'blade', face: false } }[id];
  const ALIAS = { stalker: 'hound', echo: 'wisp', deepwisp: 'wisp', warden: 'cantor', still: 'bogmother', keeper: 'bogmother', herald: 'cantor' }[id];
  let body;
  if (P2) body = fit(w, h, pawn(P2));
  else if (id === 'frame') body = ENEMY_DRAW.sexton(w, h, true);
  else if (ALIAS) body = `<g${id === 'still' || id === 'deepwisp' ? ' style="filter:invert(0.92) hue-rotate(180deg)"' : ''}>${ENEMY_DRAW[ALIAS](w, h)}</g>`;
  else if (P) { body = fit(w, h, pawn(P)); if (id === 'tam') body += `<circle cx="${w * 0.42}" cy="${h * 0.55}" r="10" fill="#6fae8a" stroke="${INK}" stroke-width="3"/>`; if (id === 'hesk') body += `<path d="M${w / 2} ${h * 0.12} q14 -30 34 -8" stroke="#c9a227" stroke-width="9" fill="none"/>`; }
  else if (id === 'gatewarden') body = ENEMY_DRAW.sexton(w, h, true);
  else body = ENEMY_DRAW[id](w, h);
  return svg(w, h, body);
}

// ---------- portraits, icons, props ----------
function portraitSvg(a) {
  const L = LOOKS[a.look] || NPCS[a.npc] || { hesk: { color: '#5c2222', skin: '#d0a17c', hair: '#2a2a2a' }, quay: { color: '#b8963e', skin: '#d6ad8c', hair: '#1c1c1c' }, warden: { color: '#55607a', skin: '#c9c9c0', hair: '#c9c9c0' }, tam: { color: '#5d6f8a', skin: '#b9bec4', hair: '#70757c' }, cantor: { color: '#3f6b5e', skin: '#cfd4cc', hair: '#cfd4cc' } }[a.enemy];
  if (!L) return svg(256, 256, `<rect width="256" height="256" fill="#20242c"/><path d="M88 190 Q84 80 128 64 Q172 80 168 190 Z" fill="#b8963e" stroke="${INK}" stroke-width="6"/><path d="M130 70 l-10 50 l14 24 l-8 44" stroke="${INK}" stroke-width="4" fill="none"/><circle cx="128" cy="200" r="12" fill="#8a6a2a" stroke="${INK}" stroke-width="5"/>`);
  const hollow = a.enemy === 'cantor' || a.enemy === 'tam';
  return svg(256, 256, `<rect width="256" height="256" fill="${shade(L.color, -0.55)}"/><path d="M28 256 Q32 176 128 168 Q224 176 228 256 Z" fill="${L.color}" stroke="${INK}" stroke-width="6"/><circle cx="128" cy="108" r="62" fill="${L.skin}" stroke="${INK}" stroke-width="6"/><path d="M68 96 A60 60 0 0 1 188 96 Q128 46 68 96 Z" fill="${L.hair}" stroke="${INK}" stroke-width="6"/>${hollow ? `<ellipse cx="128" cy="134" rx="16" ry="22" fill="${INK}"/>` : `<path d="M108 140 Q128 152 148 140" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`}<circle cx="106" cy="108" r="7" fill="${INK}"/><circle cx="150" cy="108" r="7" fill="${INK}"/>`);
}
const abbr = s => s.replace(/^The /, '').split(/[\s-]+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('') || '?';
const ITEM_SHAPE = {
  blade: `<path d="M34 96 L88 30 L96 38 L42 104 Z" fill="#e6ecf2" stroke="${INK}" stroke-width="5"/><path d="M26 78 L52 104" stroke="#8a6a3a" stroke-width="10" stroke-linecap="round"/>`,
  dagger: `<path d="M30 98 L70 46 L78 54 L38 104 Z" fill="#e6ecf2" stroke="${INK}" stroke-width="4"/><path d="M60 98 L98 50 L106 58 L68 104 Z" fill="#e6ecf2" stroke="${INK}" stroke-width="4"/>`,
  bow: `<path d="M40 18 Q104 64 40 110" fill="none" stroke="#7a4f2a" stroke-width="9" stroke-linecap="round"/><path d="M40 18 L40 110" stroke="#e8e2d0" stroke-width="3"/><path d="M30 64 H96" stroke="#e6ecf2" stroke-width="4"/>`,
  staff: `<path d="M34 108 L88 36" stroke="#7a4f2a" stroke-width="9" stroke-linecap="round"/><circle cx="94" cy="28" r="14" fill="none" stroke="#d9b24a" stroke-width="7"/>`,
  armor: `<path d="M34 34 L52 24 Q64 38 76 24 L94 34 L104 60 L88 66 L88 106 L40 106 L40 66 L24 60 Z" fill="COL" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>`,
  shield: `<path d="M30 28 H98 V66 Q98 96 64 110 Q30 96 30 66 Z" fill="#6b7785" stroke="${INK}" stroke-width="5"/><circle cx="64" cy="62" r="10" fill="#c9a227"/>`,
  trinket: `<circle cx="64" cy="70" r="26" fill="none" stroke="#d9b24a" stroke-width="9"/><circle cx="64" cy="38" r="12" fill="#7fd3e6" stroke="${INK}" stroke-width="4"/>`,
  consumable: `<path d="M52 22 H76 V46 L96 92 Q100 108 84 108 H44 Q28 108 32 92 L52 46 Z" fill="#6fae8a" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><rect x="48" y="16" width="32" height="10" fill="#8a6a3a" stroke="${INK}" stroke-width="4"/>`,
  quest: `<rect x="30" y="26" width="68" height="78" rx="6" fill="#e8dcb8" stroke="${INK}" stroke-width="5"/><path d="M42 46 H86 M42 62 H86 M42 78 H70" stroke="#8a6a3a" stroke-width="5"/>`,
};
const TIER_BG = ['#3a3d47', '#2f4a5e', '#5a3f6d', '#7a5a1e', '#7a3a1e'];
function iconSvg(a) {
  if (a.glyph) return svg(96, 96, `<text x="48" y="50" font-family="DejaVu Sans" font-size="56" font-weight="bold" fill="#e9dfc3" text-anchor="middle" dominant-baseline="middle">${esc(a.glyph)}</text>`);
  if (a.item) {
    const it = ITEMS[a.item];
    const key = it.type === 'weapon' ? it.wtype : it.type;
    const col = { light: '#b9a98a', medium: '#7a5a3a', heavy: '#9aa3ad' }[it.weight] || '#888';
    return svg(128, 128, `<rect x="4" y="4" width="120" height="120" rx="18" fill="${TIER_BG[it.tier || 0]}" stroke="${INK}" stroke-width="5"/>${ITEM_SHAPE[key].replace('COL', col)}`);
  }
  const s = a.w, fs = s * 0.4;
  return svg(s, s, `<rect x="${s * 0.03}" y="${s * 0.03}" width="${s * 0.94}" height="${s * 0.94}" rx="${s * 0.16}" fill="${a.color || '#444'}" stroke="${INK}" stroke-width="${s * 0.04}"/><text x="${s / 2}" y="${s * 0.54}" font-family="DejaVu Sans" font-size="${fs}" font-weight="bold" fill="#fff" text-anchor="middle" dominant-baseline="middle">${esc(abbr(a.label))}</text>`);
}
function propSvg(a) {
  const { w, h, prop: id } = a, st = `stroke="${INK}" stroke-width="5" stroke-linejoin="round"`;
  const box = (fill, extra = '') => `<ellipse cx="${w / 2}" cy="${h - 10}" rx="${w * 0.42}" ry="9" fill="#000" opacity=".28"/><rect x="${w * 0.12}" y="${h * 0.3}" width="${w * 0.76}" height="${h * 0.6}" rx="8" fill="${fill}" ${st}/>${extra}`;
  const D = {
    gate: () => `<rect x="10" y="10" width="${w - 20}" height="${h - 20}" fill="#6a4a2c" ${st}/>${[0.25, 0.5, 0.75].map(f => `<path d="M10 ${h * f} H${w - 10}" stroke="#3a2a1a" stroke-width="6"/>`).join('')}<rect x="20" y="${h / 2 - 12}" width="${w - 40}" height="24" fill="#8f8f9a" ${st}/>`,
    barricade: () => [0.15, 0.4, 0.65, 0.9].map(f => `<path d="M${w * f} ${h - 8} L${w * f - 10} 14" stroke="#6a4a2c" stroke-width="14" stroke-linecap="round"/>`).join('') + `<path d="M6 ${h * 0.55} H${w - 6}" stroke="#8f3b2e" stroke-width="16"/>`,
    reeds: () => { let o = ''; const r = makeRng(3); for (let i = 0; i < 40; i++) { const x = 8 + r.int(0, w - 16); o += `<path d="M${x} ${h - 4} Q${x + r.int(-10, 10)} ${h / 2} ${x + r.int(-14, 14)} ${r.int(6, 40)}" stroke="${r.chance(0.5) ? '#8a9a4a' : '#5f7a3c'}" stroke-width="5" fill="none" stroke-linecap="round"/>`; } return o; },
    door: () => `<rect x="8" y="8" width="${w - 16}" height="${h - 16}" rx="10" fill="#6a5a2e" ${st}/><circle cx="${w / 2}" cy="${h / 2}" r="12" fill="#d9b24a" ${st}/>`,
    vaultdoor: () => `<rect x="4" y="4" width="${w - 8}" height="${h - 8}" rx="10" fill="#8c7440" ${st}/><ellipse cx="${w / 2}" cy="${h / 2}" rx="${w * 0.36}" ry="${h * 0.34}" fill="none" stroke="#d9b24a" stroke-width="6"/><ellipse cx="${w / 2}" cy="${h / 2}" rx="${w * 0.18}" ry="${h * 0.17}" fill="none" stroke="#d9b24a" stroke-width="5"/>`,
    chest: () => box('#7a4f2a', `<path d="M${w * 0.12} ${h * 0.52} H${w * 0.88}" stroke="${INK}" stroke-width="5"/><rect x="${w / 2 - 9}" y="${h * 0.46}" width="18" height="22" fill="#d9b24a" ${st}/>`),
    crate: () => box('#9a7a4a', `<path d="M${w * 0.12} ${h * 0.3} L${w * 0.88} ${h * 0.9} M${w * 0.88} ${h * 0.3} L${w * 0.12} ${h * 0.9}" stroke="#5a3d24" stroke-width="5"/>`),
    stump: () => `<ellipse cx="${w / 2}" cy="${h - 12}" rx="${w * 0.42}" ry="10" fill="#000" opacity=".28"/><path d="M${w * 0.2} ${h * 0.9} L${w * 0.26} ${h * 0.36} Q${w / 2} ${h * 0.2} ${w * 0.74} ${h * 0.36} L${w * 0.8} ${h * 0.9} Z" fill="#5a4630" ${st}/><ellipse cx="${w / 2}" cy="${h * 0.4}" rx="${w * 0.2}" ry="${h * 0.1}" fill="${INK}"/>`,
    midden: () => `<ellipse cx="${w / 2}" cy="${h * 0.7}" rx="${w * 0.44}" ry="${h * 0.26}" fill="#5e4d38" ${st}/><path d="M40 70 l40 -16 M70 90 l44 -10 M54 60 l10 36" stroke="#e8e2d0" stroke-width="7" stroke-linecap="round"/><circle cx="104" cy="62" r="12" fill="#e8e2d0" ${st}/>`,
    bowl: () => `<ellipse cx="${w / 2}" cy="${h - 12}" rx="${w * 0.4}" ry="9" fill="#000" opacity=".28"/><path d="M20 60 Q64 124 108 60 Z" fill="#b8963e" ${st}/><ellipse cx="64" cy="60" rx="44" ry="12" fill="#d9b24a" ${st}/>`,
    bellrope: () => `<path d="M${w / 2} 0 Q${w / 2 + 10} ${h / 2} ${w / 2} ${h - 30}" stroke="#b89a5a" stroke-width="10" fill="none"/><circle cx="${w / 2}" cy="${h - 24}" r="14" fill="#8a6a3a" ${st}/>`,
    hatch: () => box('#6a4a2c', `<circle cx="${w / 2}" cy="${h * 0.6}" r="12" fill="none" stroke="#8f8f9a" stroke-width="6"/>`),
    reedmark: () => `<path d="M${w / 2} ${h - 8} V20" stroke="#6a4a2c" stroke-width="8"/><path d="M${w / 2} 24 q30 6 34 30 q-20 -8 -34 -6 Z" fill="#b5533c" ${st}/>`,
    shrine: () => `<ellipse cx="${w / 2}" cy="${h - 12}" rx="${w * 0.4}" ry="10" fill="#000" opacity=".28"/><path d="M28 ${h - 14} V70 Q64 20 100 70 V${h - 14} Z" fill="#84868d" ${st}/><path d="M48 ${h - 14} V96 Q64 76 80 96 V${h - 14} Z" fill="${INK}"/><circle cx="64" cy="110" r="8" fill="#7fd3e6"/>`,
    sign: () => `<path d="M${w / 2} ${h - 8} V30" stroke="#5a4630" stroke-width="10"/><rect x="12" y="24" width="${w - 24}" height="44" fill="#6a5a44" ${st}/><path d="M24 52 q12 -14 24 0 q12 -14 24 0" stroke="${INK}" stroke-width="4" fill="none"/>`,
    gibbet: () => `<path d="M30 ${h - 8} V16 H${w - 24} V56" stroke="#4a3a28" stroke-width="12" fill="none" stroke-linejoin="round"/><circle cx="${w - 24}" cy="72" r="14" fill="none" stroke="#b89a5a" stroke-width="5"/>`,
    lock: () => `<circle cx="48" cy="48" r="36" fill="#b8963e" ${st}/><path d="M48 34 a8 8 0 1 1 0.1 0 M44 48 L40 70 H56 L52 48" fill="${INK}"/>`,
    flue: () => `<ellipse cx="${w / 2}" cy="${h * 0.6}" rx="${w * 0.42}" ry="${h * 0.3}" fill="#6a3f36" ${st}/><ellipse cx="${w / 2}" cy="${h * 0.62}" rx="${w * 0.26}" ry="${h * 0.18}" fill="${INK}"/>`,
    plaque: () => `<rect x="10" y="20" width="${w - 20}" height="${h - 40}" rx="6" fill="#8c7440" ${st}/><path d="M26 40 H${w - 26} M26 56 H${w - 40}" stroke="#3a2f18" stroke-width="5"/>`,
    hearth: () => `<ellipse cx="64" cy="112" rx="46" ry="10" fill="#000" opacity=".3"/><path d="M28 60 H100 L88 108 H40 Z" fill="#3a3b45" ${st}/><ellipse cx="64" cy="60" rx="36" ry="12" fill="#ff8a3c" ${st}/><ellipse cx="64" cy="56" rx="20" ry="6" fill="#ffd27a"/>`,
    post: () => [28, 64, 100].map((x, i) => `<rect x="${x - 9}" y="${40 + i * 14}" width="18" height="${110 - i * 14}" rx="5" fill="#5a4630" ${st}/>`).join(''),
    bellglow: () => `<ellipse cx="80" cy="100" rx="70" ry="34" fill="none" stroke="#e8fbff" stroke-width="6" opacity=".8"/><ellipse cx="80" cy="100" rx="46" ry="22" fill="#e8fbff" opacity=".25"/>`,
  };
  // props added later get plain stand-ins: a ring of stones, three domes, a hull, a standing stone
  D.firering = () => `<ellipse cx="${w / 2}" cy="${h * 0.66}" rx="${w * 0.38}" ry="${h * 0.2}" fill="#3a3b45" ${st}/><ellipse cx="${w / 2}" cy="${h * 0.66}" rx="${w * 0.24}" ry="${h * 0.11}" fill="#8a8d92"/>`;
  D.skeps = () => [0.2, 0.5, 0.8].map(f => `<path d="M${w * f - 20} ${h * 0.82} Q${w * f - 22} ${h * 0.3} ${w * f} ${h * 0.28} Q${w * f + 22} ${h * 0.3} ${w * f + 20} ${h * 0.82} Z" fill="#c9a04a" ${st}/>`).join('') + `<rect x="8" y="${h * 0.8}" width="${w - 16}" height="10" fill="#5a4a3a" ${st}/>`;
  D.boat = () => `<path d="M12 ${h * 0.5} Q${w / 2} ${h * 0.95} ${w - 12} ${h * 0.5} Q${w / 2} ${h * 0.62} 12 ${h * 0.5} Z" fill="#7a5a3a" ${st}/><path d="M${w * 0.84} ${h * 0.5} V${h * 0.16}" stroke="#4a3a2a" stroke-width="9" stroke-linecap="round"/>`;
  D.tuningstone = () => `<ellipse cx="${w / 2}" cy="${h - 14}" rx="${w * 0.38}" ry="10" fill="#000" opacity=".28"/><path d="M${w * 0.28} ${h - 16} L${w * 0.34} ${h * 0.14} Q${w / 2} ${h * 0.06} ${w * 0.66} ${h * 0.14} L${w * 0.72} ${h - 16} Z" fill="#84868d" ${st}/><circle cx="${w / 2}" cy="${h * 0.42}" r="${w * 0.14}" fill="none" stroke="#d2a84e" stroke-width="5"/>`;
  return svg(w, h, D[id]());
}
function dollSvg(a) {
  return svg(512, 768, `<rect width="512" height="768" rx="24" fill="#1d2027"/><g transform="translate(-52 -40) scale(2.4)" opacity="0.9">${pawn({ color: { light: '#8f8468', medium: '#6e5238', heavy: '#7d8590' }[a.weight], skin: '#bfa58c', weight: a.weight })}</g>`);
}
function appIconSvg(s) {
  return svg(512, 512, `<rect width="512" height="512" fill="#16303a"/><circle cx="256" cy="256" r="210" fill="#1f4450"/><path d="M150 372 Q142 150 256 110 Q370 150 362 372 Z" fill="#c9a04a" stroke="#0e1a20" stroke-width="14" stroke-linejoin="round"/><path d="M262 118 l-22 96 l30 44 l-18 110" stroke="#0e1a20" stroke-width="9" fill="none"/><rect x="128" y="366" width="256" height="30" rx="12" fill="#a8822e" stroke="#0e1a20" stroke-width="12"/><circle cx="256" cy="418" r="24" fill="#8a6a2a" stroke="#0e1a20" stroke-width="12"/>`);
}

// ---------- backgrounds ----------
/** Built places underground, whose rooms are drawn with standing walls. The Sunless Shore is a cavern and has none. */
const WALLED = new Set(['foundry', 'undercroft', 'deep', 'reevehall', 'dryrope']);
export function backgroundSvg(area, chunkIndex, overlay = false) {
  const b = buildArea(area), c = area.chunks[chunkIndex];
  const W = 1536, H = 1024, cw = 48, chh = 32, ox = c.x, oy = c.y;
  const rng = makeRng(hashSeed(area.id));
  const jit = new Float32Array(b.w * b.h); for (let i = 0; i < jit.length; i++) jit[i] = rng.next();
  let o = `<rect width="${W}" height="${H}" fill="${TERRAIN.void.color}"/>`, walls = '';
  const indoor = WALLED.has(area.id);
  const tAt = (x, y) => (x < 0 || y < 0 || x >= b.w || y >= b.h) ? 'void' : TERRAIN_IDS[b.terrain[y * b.w + x]];
  // the face of a room's north wall, drawn upward from the floor cell at its foot (which may belong to the chunk below this one)
  const north = (x, y, px, py) => {
    if (tAt(x, y - 1) === 'void') {
      let rise = 0; while (rise < 3 && tAt(x, y - 1 - rise) === 'void' && tAt(x, y - 2 - rise) === 'void') rise++;
      const hh = Math.max(22, Math.min(80, rise * CELL - 6));
      walls += `<rect x="${px}" y="${py - hh}" width="${CELL + 0.5}" height="${hh}" fill="#3b3e4c"/><rect x="${px}" y="${py - hh}" width="${CELL + 0.5}" height="7" fill="#5c6072"/><rect x="${px}" y="${py - 9}" width="${CELL + 0.5}" height="9" fill="#262833"/>`;
      for (let k = 1; k * 18 < hh - 10; k++) walls += `<path d="M${px} ${py - 9 - k * 18} h${CELL}" stroke="#2c2e3a" stroke-width="1.5"/>`;
      if ((x + y) % 2 === 0 && hh > 40) walls += `<path d="M${px + 16} ${py - 9} v-18 M${px + 16} ${py - 45} v-18" stroke="#2c2e3a" stroke-width="1.5"/>`;
    }
  };
  for (let y = oy; y < oy + chh; y++) for (let x = ox; x < ox + cw; x++) {
    const t = tAt(x, y); if (t === 'void') continue;
    const j = jit[y * b.w + x], px = (x - ox) * CELL, py = (y - oy) * CELL;
    o += `<rect x="${px}" y="${py}" width="${CELL + 0.5}" height="${CELL + 0.5}" fill="${shade(TERRAIN[t].color, (j - 0.5) * 0.14)}"/>`;
    if (t === 'water' && j > 0.6) o += `<path d="M${px + 4} ${py + 16} q6 -6 12 0 t12 0" stroke="#5f93a8" stroke-width="2" fill="none"/>`;
    if ((t === 'grass' || t === 'marsh') && j > 0.75) o += `<path d="M${px + 10} ${py + 24} l3 -10 M${px + 16} ${py + 24} l0 -12 M${px + 22} ${py + 24} l-3 -9" stroke="${shade(TERRAIN[t].color, 0.25)}" stroke-width="2"/>`;
    if (t === 'reeds') o += `<path d="M${px + 6} ${py + 30} l2 -24 M${px + 16} ${py + 30} l-2 -26 M${px + 26} ${py + 30} l3 -22" stroke="#a9b060" stroke-width="3"/>`;
    if (t === 'wood') o += `<path d="M${px} ${py + 10} h${CELL} M${px} ${py + 21} h${CELL}" stroke="#6a4f30" stroke-width="2"/>`;
    if (t === 'floor' || t === 'stone' || t === 'brass') o += `<rect x="${px + 1}" y="${py + 1}" width="${CELL - 2}" height="${CELL - 2}" fill="none" stroke="${shade(TERRAIN[t].color, -0.25)}" stroke-width="1.5"/>`;
    if (t === 'wall') o += `<rect x="${px}" y="${py}" width="${CELL}" height="6" fill="${shade(TERRAIN.wall.color, 0.3)}"/>`;
    if (t !== 'wall' && tAt(x, y - 1) === 'void' && !indoor) o += `<rect x="${px}" y="${py - 22}" width="${CELL + 0.5}" height="22" fill="#2a2c38"/><rect x="${px}" y="${py - 22}" width="${CELL + 0.5}" height="5" fill="#454859"/>`;
    if (indoor && t !== 'wall') {
      // Underground, a room has walls (ART_REVISIONS.md, E6). They stand in cells that are already closed: the north wall
      // shows its face, two and a half cells high unless another room is in the way; the other three sides show the
      // top of their masonry. Nothing here changes where anyone can walk.
      north(x, y, px, py);
      if (tAt(x - 1, y) === 'void') walls += `<rect x="${px - 13}" y="${py - 0.5}" width="13" height="${CELL + 1}" fill="#4a4d5d"/><rect x="${px - 13}" y="${py - 0.5}" width="3" height="${CELL + 1}" fill="#2c2e3a"/>`;
      if (tAt(x + 1, y) === 'void') walls += `<rect x="${px + CELL}" y="${py - 0.5}" width="13" height="${CELL + 1}" fill="#4a4d5d"/><rect x="${px + CELL + 10}" y="${py - 0.5}" width="3" height="${CELL + 1}" fill="#2c2e3a"/>`;
      if (tAt(x, y + 1) === 'void') walls += `<rect x="${px - (tAt(x - 1, y) === 'void' ? 13 : 0)}" y="${py + CELL}" width="${CELL + 0.5 + (tAt(x - 1, y) === 'void' ? 13 : 0) + (tAt(x + 1, y) === 'void' ? 13 : 0)}" height="13" fill="#4a4d5d"/><rect x="${px - (tAt(x - 1, y) === 'void' ? 13 : 0)}" y="${py + CELL + 10}" width="${CELL + 0.5 + (tAt(x - 1, y) === 'void' ? 13 : 0) + (tAt(x + 1, y) === 'void' ? 13 : 0)}" height="3" fill="#2c2e3a"/>`;
    }
    if (t !== 'water' && t !== 'shallows' && t !== 'wall' && tAt(x, y - 1) === 'water') o += `<rect x="${px}" y="${py}" width="${CELL}" height="4" fill="#00000030"/>`;
  }
  if (indoor) for (let y = oy + chh; y < oy + chh + 3; y++) for (let x = ox; x < ox + cw; x++) { const t = tAt(x, y); if (t !== 'void' && t !== 'wall') north(x, y, (x - ox) * CELL, (y - oy) * CELL); }   // walls of the rooms just below this picture stand in it
  o += walls;
  const st = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  const props = [...b.props].sort((p, q) => (p.y + p.h) - (q.y + q.h));
  for (const p of props) {
    const x = (p.x - ox) * CELL, y = (p.y - oy) * CELL, w = p.w * CELL, h = p.h * CELL;
    if (x + w < -100 || x > W + 100 || y + h < -100 || y > H + 100) continue;
    if (p.type === 'tree') o += `<ellipse cx="${x + 16}" cy="${y + 28}" rx="26" ry="8" fill="#000" opacity=".25"/><rect x="${x + 10}" y="${y - 16}" width="12" height="44" fill="#5a4630" ${st}/><circle cx="${x + 16}" cy="${y - 34}" r="34" fill="#3f6b3a" ${st}/><circle cx="${x - 4}" cy="${y - 16}" r="22" fill="#4a7a42" ${st}/><circle cx="${x + 38}" cy="${y - 18}" r="24" fill="#356033" ${st}/>`;
    else if (p.type === 'deadtree') o += `<ellipse cx="${x + 16}" cy="${y + 28}" rx="20" ry="6" fill="#000" opacity=".25"/><path d="M${x + 16} ${y + 28} V${y - 50} M${x + 16} ${y - 10} l-22 -26 M${x + 16} ${y - 24} l24 -22 M${x + 16} ${y - 40} l-12 -20" stroke="#3d3528" stroke-width="7" stroke-linecap="round" fill="none"/>`;
    else if (p.type === 'rock') o += `<ellipse cx="${x + 16}" cy="${y + 18}" rx="18" ry="13" fill="#7c7f86" ${st}/><ellipse cx="${x + 12}" cy="${y + 13}" rx="8" ry="4" fill="#a3a6ad"/>`;
    else if (p.type === 'crates') o += `<rect x="${x + 3}" y="${y - 8}" width="26" height="34" fill="#9a7a4a" ${st}/><path d="M${x + 3} ${y - 8} l26 34 M${x + 29} ${y - 8} l-26 34" stroke="#5a3d24" stroke-width="2"/>`;
    else if (p.type === 'pillar') o += `<ellipse cx="${x + 16}" cy="${y + 26}" rx="20" ry="7" fill="#000" opacity=".3"/><rect x="${x + 5}" y="${y - 50}" width="22" height="78" fill="#7b7f8e" ${st}/><rect x="${x}" y="${y - 54}" width="32" height="10" fill="#9ea2b0" ${st}/><rect x="${x + 1}" y="${y + 20}" width="30" height="9" fill="#5d606c" ${st}/>`;
    else if (p.type === 'house' || p.type === 'tower') {
      const tall = p.type === 'tower' ? 2.2 : 1.3, roof = p.roof || '#5a5f6d', ry = y - tall * CELL;
      o += `<rect x="${x}" y="${y + h - 46}" width="${w}" height="46" fill="#cbbf9f" ${st}/>`;
      o += `<path d="M${x - 8} ${y + h - 44} L${x + 18} ${ry} L${x + w - 18} ${ry} L${x + w + 8} ${y + h - 44} Z" fill="${roof}" ${st}/><path d="M${x + 18} ${ry} L${x + w - 18} ${ry}" stroke="${shade(roof, 0.3)}" stroke-width="5"/>`;
      for (let i = 1; i < 6; i++) o += `<path d="M${x - 8 + i * 4} ${y + h - 44 - i * (h + tall * CELL - 44) / 6} H${x + w + 8 - i * 4}" stroke="${shade(roof, -0.25)}" stroke-width="2"/>`;
      o += `<rect x="${x + w / 2 - 12}" y="${y + h - 34}" width="24" height="34" fill="#5a3d24" ${st}/>`;
      if (p.type === 'tower') o += `<rect x="${x + w / 2 - 26}" y="${ry - 70}" width="52" height="74" fill="#84868d" ${st}/><path d="M${x + w / 2 - 34} ${ry - 68} L${x + w / 2} ${ry - 108} L${x + w / 2 + 34} ${ry - 68} Z" fill="${roof}" ${st}/><path d="M${x + w / 2 - 14} ${ry - 20} Q${x + w / 2 - 14} ${ry - 54} ${x + w / 2} ${ry - 56} Q${x + w / 2 + 14} ${ry - 54} ${x + w / 2 + 14} ${ry - 20} Z" fill="#b8963e" ${st}/>`;
    } else if (p.type === 'stall') o += `<rect x="${x}" y="${y + 6}" width="${w}" height="${h - 6}" fill="#8e6c45" ${st}/><path d="M${x - 4} ${y + 10} L${x + 6} ${y - 18} H${x + w - 6} L${x + w + 4} ${y + 10} Z" fill="#b5533c" ${st}/>${[0.25, 0.5, 0.75].map(f => `<path d="M${x + w * f} ${y - 18} V${y + 10}" stroke="#e8dcb8" stroke-width="5"/>`).join('')}`;
    else if (p.type === 'bell') o += `<ellipse cx="${x + w / 2}" cy="${y + h - 4}" rx="${w * 0.6}" ry="12" fill="#000" opacity=".35"/><path d="M${x - 6} ${y + h - 6} Q${x - 10} ${y - 30} ${x + w / 2} ${y - 50} Q${x + w + 10} ${y - 30} ${x + w + 6} ${y + h - 6} Z" fill="#b8963e" ${st}/><path d="M${x + w / 2 + 4} ${y - 44} l-8 36 l12 20 l-8 44" stroke="${INK}" stroke-width="3" fill="none"/><rect x="${x - 10}" y="${y + h - 12}" width="${w + 20}" height="10" rx="4" fill="#8c7440" ${st}/>`;
    else if (p.type === 'counter') o += `<rect x="${x + 2}" y="${y + 4}" width="${w - 4}" height="${h - 8}" rx="2" fill="#6a4a2a" ${st}/><path d="M${x + 8} ${y + 14} h${w - 16}" stroke="#8a6a40" stroke-width="4"/>` + [0.2, 0.5, 0.8].map(f => `<circle cx="${x + w * f}" cy="${y + h / 2 + 4}" r="6" fill="#c9b98a"/>`).join('');
    else if (p.type === 'roundtable') o += `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${Math.min(w, h) / 2 - 5}" fill="#7a5632" ${st}/><circle cx="${x + 6}" cy="${y + h / 2}" r="7" fill="#5a3e22"/><circle cx="${x + w - 6}" cy="${y + h / 2}" r="7" fill="#5a3e22"/><circle cx="${x + w / 2}" cy="${y + h - 6}" r="7" fill="#5a3e22"/>`;
    else if (p.type === 'table') o += `<rect x="${x + 3}" y="${y + 4}" width="${w - 6}" height="${h - 6}" rx="3" fill="#7a5632" ${st}/><rect x="${x + 12}" y="${y + 9}" width="22" height="13" fill="#e0d6b8"/><rect x="${x + w - 40}" y="${y + 9}" width="22" height="13" fill="#e0d6b8"/>`;
    else if (p.type === 'wreck') o += `<path d="M${x - 14} ${y + h / 2} Q${x + w / 2} ${y - 20} ${x + w + 14} ${y + h / 2} Q${x + w / 2} ${y + h + 20} ${x - 14} ${y + h / 2} Z" fill="none" stroke="#5a4630" stroke-width="7"/><path d="M${x + w * 0.6} ${y + h * 0.3} L${x + w * 0.75} ${y - 46}" stroke="#5a4630" stroke-width="7" stroke-linecap="round"/>`;
  }
  if (overlay) {
    for (let y = oy; y < oy + chh; y++) for (let x = ox; x < ox + cw; x++) if (!b.grid.walk[y * b.w + x] && tAt(x, y) !== 'void') o += `<rect x="${(x - ox) * CELL}" y="${(y - oy) * CELL}" width="${CELL}" height="${CELL}" fill="#ff2a2a" opacity="0.28"/>`;
    for (let i = 0; i <= cw; i++) o += `<path d="M${i * CELL} 0 V${H}" stroke="#fff" stroke-width="${i % 4 ? 0.4 : 1}" opacity=".35"/>`;
    for (let i = 0; i <= chh; i++) o += `<path d="M0 ${i * CELL} H${W}" stroke="#fff" stroke-width="${i % 4 ? 0.4 : 1}" opacity=".35"/>`;
    for (const oc of b.occluders) o += `<rect x="${oc.x - ox * CELL}" y="${oc.y - oy * CELL}" width="${oc.w}" height="${oc.h}" fill="none" stroke="#3af" stroke-width="2" stroke-dasharray="6 4"/>`;
    const lab = (x, y, t, col = '#ffe14d') => { o += `<text x="${(x - ox) * CELL + 4}" y="${(y - oy) * CELL - 4}" font-family="DejaVu Sans" font-size="15" font-weight="bold" fill="${col}" stroke="#000" stroke-width="3" paint-order="stroke">${esc(t)}</text>`; };
    for (const e of area.exits) { o += `<rect x="${(e.x - ox) * CELL}" y="${(e.y - oy) * CELL}" width="${e.w * CELL}" height="${e.h * CELL}" fill="#3f6" opacity=".35"/>`; lab(e.x, e.y, 'EXIT: ' + e.label, '#7f7'); }
    for (const g of area.gates || []) { o += `<rect x="${(g.x - ox) * CELL}" y="${(g.y - oy) * CELL}" width="${(g.w || 1) * CELL}" height="${(g.h || 1) * CELL}" fill="#f0f" opacity=".35"/>`; lab(g.x, g.y, 'GATE (leave floor clear): ' + g.label, '#f7f'); }
    for (const p of b.props) if (p.label) lab(p.x, p.y + p.h / 2, p.label);
    for (const t of [...(area.npcs || []), ...(area.interactables || []), ...(area.containers || [])]) { o += `<circle cx="${(t.x - ox + 0.5) * CELL}" cy="${(t.y - oy + 0.5) * CELL}" r="7" fill="#ffe14d" stroke="#000" stroke-width="2"/>`; }
  }
  return svg(W, H, o);
}
function worldmapSvg() {
  // Drawn from the same node positions the game uses, so the placeholder always matches the labels.
  const W = WORLD_MAP.w, H = WORLD_MAP.h, n = WORLD_MAP.nodes, at = id => `${n[id].x} ${n[id].y}`;
  const reeds = Array.from({ length: 46 }, (_, i) => { const r = makeRng(i + 9); const x = 60 + r.int(0, W - 120), y = 150 + r.int(0, 300); return `<path d="M${x} ${y} l4 -14 M${x + 8} ${y} l0 -16 M${x + 16} ${y} l-4 -12" stroke="#6f8a52" stroke-width="3"/>`; }).join('');
  const dots = Object.values(n).map(p => `<circle cx="${p.x}" cy="${p.y}" r="46" fill="#cdbb8c" stroke="#6a5330" stroke-width="4"/>`).join('');
  return svg(W, H, `<rect width="${W}" height="${H}" fill="#d9c9a0"/><rect x="16" y="16" width="${W - 32}" height="${H - 32}" fill="none" stroke="#6a5330" stroke-width="6"/>
    <ellipse cx="${(n.reedmere.x + n.undercroft.x) / 2}" cy="${n.reedmere.y - 10}" rx="${(n.undercroft.x - n.reedmere.x) / 2 + 150}" ry="70" fill="#8fb3bd" opacity=".75"/>
    <path d="M${(n.fenward.x + n.foundry.x) / 2} ${n.orchard.y + 50} q-40 120 0 210 t-10 ${H - n.orchard.y - 260}" stroke="#8fb3bd" stroke-width="30" fill="none"/>
    ${reeds}
    <path d="M${at('brinemoor')} Q${(n.brinemoor.x + n.fenward.x) / 2} ${n.fenward.y - 46} ${at('fenward')} T${at('foundry')}" stroke="#6a5330" stroke-width="7" stroke-dasharray="18 12" fill="none"/>
    <rect x="${n.shore.x - 190}" y="${n.shore.y - 88}" width="${n.deep.x - n.shore.x + 380}" height="176" rx="26" fill="#3a3f47" opacity=".55" stroke="#2a2018" stroke-width="5"/>
    ${dots}`);
}
function titleSvg() {
  return svg(1536, 1024, `<rect width="1536" height="1024" fill="#0f1a20"/><circle cx="1100" cy="300" r="420" fill="#16303a"/><path d="M0 820 Q400 740 768 800 T1536 780 V1024 H0 Z" fill="#0b1317"/><path d="M620 760 Q600 330 768 250 Q936 330 916 760 Z" fill="#b8903e" stroke="#06090b" stroke-width="16" stroke-linejoin="round"/><path d="M776 262 l-30 190 l44 80 l-28 210" stroke="#06090b" stroke-width="10" fill="none"/><rect x="580" y="750" width="376" height="40" rx="14" fill="#96712a" stroke="#06090b" stroke-width="14"/><circle cx="300" cy="880" r="10" fill="#ffd27a"/><circle cx="300" cy="880" r="40" fill="#ffd27a" opacity=".15"/>`);
}

function animalSvg(a) {
  const { w, h } = a, c = AMBIENT[a.amb].color, st = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`, tall = h > w;
  const legs = tall ? `<path d="M${w * 0.45} ${h * 0.58} V${h - 14} M${w * 0.57} ${h * 0.58} V${h - 14}" stroke="${INK}" stroke-width="6"/>` : `<path d="M${w * 0.3} ${h * 0.7} V${h - 12} M${w * 0.42} ${h * 0.7} V${h - 12} M${w * 0.62} ${h * 0.7} V${h - 12} M${w * 0.72} ${h * 0.7} V${h - 12}" stroke="${shade(c, -0.4)}" stroke-width="${w * 0.045}" stroke-linecap="round"/>`;
  const body = tall ? `<ellipse cx="${w * 0.5}" cy="${h * 0.46}" rx="${w * 0.24}" ry="${h * 0.15}" fill="${c}" ${st}/><path d="M${w * 0.62} ${h * 0.4} Q${w * 0.74} ${h * 0.2} ${w * 0.62} ${h * 0.13}" fill="none" stroke="${c}" stroke-width="${w * 0.07}" stroke-linecap="round"/><circle cx="${w * 0.63}" cy="${h * 0.11}" r="${w * 0.07}" fill="${c}" ${st}/><path d="M${w * 0.68} ${h * 0.11} L${w * 0.92} ${h * 0.14}" stroke="#c9a04a" stroke-width="5" stroke-linecap="round"/>`
    : `<ellipse cx="${w * 0.5}" cy="${h * 0.58}" rx="${w * 0.3}" ry="${h * 0.2}" fill="${c}" ${st}/><circle cx="${w * 0.78}" cy="${h * 0.42}" r="${h * 0.15}" fill="${c}" ${st}/><circle cx="${w * 0.83}" cy="${h * 0.4}" r="3.5" fill="${INK}"/><path d="M${w * 0.2} ${h * 0.52} Q${w * 0.08} ${h * 0.36} ${w * 0.14} ${h * 0.28}" fill="none" stroke="${c}" stroke-width="${w * 0.04}" stroke-linecap="round"/>`;
  return svg(w, h, `<ellipse cx="${w / 2}" cy="${h - 10}" rx="${w * 0.34}" ry="${h * 0.06}" fill="#000" opacity=".26"/>${legs}${body}`);
}

// ---------- main ----------
function draw(a) {
  if (a.type === 'background') return a.id === 'ui.worldmap' ? worldmapSvg() : a.id === 'ui.title' ? titleSvg() : backgroundSvg(AREAS[a.area], a.chunk);
  if (a.type === 'sprite') {
    if (a.enemy) return enemySvg(a);
    if (a.amb && AMBIENT[a.amb].kind === 'animal') return animalSvg(a);
    const L = LOOKS[a.look] || NPCS[a.npc] || AMBIENT[a.amb];
    return svg(a.w, a.h, pawn({ color: L.color, skin: L.skin, hair: L.hair, weight: a.weight || 'light', wtype: a.wtype || null }));
  }
  if (a.type === 'portrait') return portraitSvg(a);
  if (a.type === 'icon') return iconSvg(a);
  if (a.type === 'prop') return propSvg(a);
  if (a.type === 'doll') return dollSvg(a);
  if (a.type === 'slide' || a.type === 'plate' || a.type === 'classart' || a.type === 'uitex' || a.type === 'uicut') return svg(a.w, a.h, `<rect width="${a.w}" height="${a.h}" fill="#141a20"/><circle cx="${a.w / 2}" cy="${a.h / 2}" r="${a.w * 0.3}" fill="none" stroke="#5a4a22" stroke-width="10"/><path d="M${a.w * 0.4} ${a.h * 0.62} Q${a.w * 0.38} ${a.h * 0.36} ${a.w / 2} ${a.h * 0.32} Q${a.w * 0.62} ${a.h * 0.36} ${a.w * 0.6} ${a.h * 0.62} Z" fill="#b8903e" stroke="${INK}" stroke-width="6"/>`);
  if (a.type === 'app') return appIconSvg();
  throw new Error('no placeholder drawer for ' + a.id);
}

if (process.argv[1] && process.argv[1].endsWith('gen-placeholders.mjs')) {
  const prev = fs.existsSync(MANIFEST) ? JSON.parse(fs.readFileSync(MANIFEST, 'utf8')) : { assets: [] };
  const prevById = Object.fromEntries(prev.assets.map(a => [a.id, a]));
  const force = process.argv.includes('--force');
  const req = requiredAssets();
  let made = 0, kept = 0;
  for (const a of req) {
    const old = prevById[a.id];
    if (old && old.status === 'final' && a.status !== 'drawn') { Object.assign(a, { status: 'final', file: old.file }); for (const k of ['frames', 'cols', 'w', 'h', 'tall', 'anchor', 'anim']) if (old.frames > 1 && old[k] != null) a[k] = old[k]; kept++; continue; }
    const out = path.join(ROOT, a.file);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    if (!force && fs.existsSync(out) && old && !['background'].includes(a.type)) continue;
    let img = sharp(Buffer.from(draw(a))).resize(a.w, a.h, { fit: 'fill' });
    if (a.id === 'app.touch') img = img.flatten({ background: '#16303a' });
    await img.png({ compressionLevel: 9, palette: a.type !== 'background' ? false : true }).toFile(out);
    made++;
  }
  const clean = req.map(({ look, npc, enemy, amb, prop, weight, wtype, item, label, color, glyph, area, chunk, ...keep }) => keep);
  fs.writeFileSync(MANIFEST, JSON.stringify({ version: 1, note: 'Every visual in Bellfall. status=placeholder files are generated by tools/gen-placeholders.mjs; import final art with tools/import-art.mjs.', assets: clean }, null, 1));
  console.log(`manifest: ${req.length} assets (${made} placeholders drawn, ${kept} final kept)`);
}
