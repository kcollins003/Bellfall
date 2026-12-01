// Seeded RNG (mulberry32). State is a single uint32 so it can be saved and restored.
export function makeRng(seed = 1) {
  let s = seed >>> 0;
  const r = {
    get state() { return s; },
    set state(v) { s = v >>> 0; },
    next() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(a, b) { return a + Math.floor(r.next() * (b - a + 1)); },
    d(n) { return r.int(1, n); },
    pick(arr) { return arr[Math.floor(r.next() * arr.length)]; },
    chance(p) { return r.next() < p; },
  };
  return r;
}

const DICE_RE = /^(\d+)d(\d+)([+-]\d+)?$/;
export function parseDice(spec) {
  if (typeof spec === 'number') return { n: 0, d: 0, b: spec };
  const m = DICE_RE.exec(spec);
  if (!m) throw new Error('bad dice spec: ' + spec);
  return { n: +m[1], d: +m[2], b: m[3] ? +m[3] : 0 };
}
export function rollDice(rng, spec) {
  const { n, d, b } = parseDice(spec);
  let t = b;
  for (let i = 0; i < n; i++) t += rng.d(d);
  return t;
}
export function avgDice(spec) {
  const { n, d, b } = parseDice(spec);
  return n * (d + 1) / 2 + b;
}
export function diceRange(spec) {
  const { n, d, b } = parseDice(spec);
  return [n + b, n * d + b];
}
export function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
