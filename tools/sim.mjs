#!/usr/bin/env node
// Headless combat simulator. Usage: node tools/sim.mjs [--n 200] [--enc id] [--difficulty normal|story|hard] [--raw]
import { allEncounters } from '../src/data/areas/index.js';
import { winRate } from '../src/rules/simulate.js';
import { HERO_CLASSES } from '../src/data/simprofiles.js';
import { ENCOUNTER_SCALE } from '../src/data/tuning.js';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const n = +arg('n', 200), only = arg('enc', null), raw = process.argv.includes('--raw');
const diffs = arg('difficulty', 'normal').split(',');
console.log(`encounter         diff    scale  ${HERO_CLASSES.map(c => c.padEnd(9)).join('')} mean   target      rounds hpLeft`);
for (const { area, enc } of allEncounters()) {
  if (only && enc.id !== only) continue;
  for (const difficulty of diffs) {
    const scale = raw ? 1 : (ENCOUNTER_SCALE[enc.id] ?? 1);
    const rs = HERO_CLASSES.map(heroClass => winRate(area, enc, { heroClass, difficulty, scale }, n));
    const mean = rs.reduce((s, r) => s + r.rate, 0) / rs.length;
    const [lo, hi] = enc.target;
    const flag = difficulty !== 'normal' ? '' : mean < lo ? ' LOW' : mean > hi ? ' HIGH' : ' ok';
    console.log(`${enc.id.padEnd(17)} ${difficulty.padEnd(7)} ${scale.toFixed(2)}   ${rs.map(r => (r.rate * 100).toFixed(0).padStart(3) + '%     ').join('')} ${(mean * 100).toFixed(0).padStart(3)}%   ${(lo * 100).toFixed(0)}-${(hi * 100).toFixed(0)}%${flag.padEnd(5)}  ${(rs.reduce((s, r) => s + r.rounds, 0) / rs.length).toFixed(1)}  ${(rs.reduce((s, r) => s + r.hpLeft, 0) / rs.length * 100).toFixed(0)}%${rs.some(r => r.timeouts) ? ' TIMEOUTS' : ''}`);
  }
}
