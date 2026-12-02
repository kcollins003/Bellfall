// The music is written a bar at a time by this file and played by audio.js. It is pure and seeded, so the same place
// always hums the same tune and the tests can check it without a sound card.
//
// composeBar returns note events in beats within one 4-beat bar:
//   { v: voice, t: start beat, d: length in beats, n: MIDI note | notes: [MIDI...], g: loudness 0..1 }
import { makeRng, hashSeed } from './rng.js';

/** The MIDI note at a scale position (0 = root), walking up through octaves. */
export const degree = (mood, i) => mood.root + mood.scale[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7);
/** A triad stacked in thirds on a scale degree. */
export const chord = (mood, deg) => [degree(mood, deg), degree(mood, deg + 2), degree(mood, deg + 4)];

export function composeBar(name, mood, bar, combat = null) {
  const r = makeRng((hashSeed(name) ^ Math.imul(bar + 1, 2654435761) ^ (combat ? 0x9e3779b9 : 0)) >>> 0);
  const deg = mood.prog[bar % mood.prog.length], ch = chord(mood, deg), ev = [];
  ev.push({ v: 'pad', t: 0, d: 4, notes: ch.map(n => n + 12), g: combat ? 0.8 : 1 });
  ev.push({ v: 'bass', t: 0, d: 4, n: ch[0] - 12, g: 1 });

  // Melody: half the bar is silence by design. Strong beats land on chord tones; weak ones step to a neighbour.
  if (mood.lead && mood.lead !== 'none') {
    let pos = deg + 7 + r.pick([0, 2, 4]);                       // a chord tone an octave up
    for (let b = 0; b < 8; b++) {
      const strong = b % 2 === 0, p = mood.density * (strong ? 1 : 0.45) * (combat ? 0.55 : 1);
      if (!r.chance(p)) continue;
      pos = strong ? deg + 7 + r.pick([0, 2, 4, 7]) : pos + r.pick([-1, 1, -2, 2]);
      pos = Math.max(deg + 5, Math.min(deg + 16, pos));
      ev.push({ v: mood.lead, t: b / 2, d: strong ? 1.5 + r.next() : 0.75, n: degree(mood, pos), g: 0.55 + r.next() * 0.4 });
    }
  }
  if (combat) {
    // a slow drum on one and three with the odd pickup, and a restless figure under it
    ev.push({ v: 'drum', t: 0, g: 1 }, { v: 'drum', t: 2, g: 0.85 });
    if (r.chance(0.45)) ev.push({ v: 'drum', t: 3.5, g: 0.6 });
    if (r.chance(0.3)) ev.push({ v: 'drum', t: 1.5, g: 0.5 });
    for (let b = 0; b < 8; b++) if (b % 2 || r.chance(0.6)) ev.push({ v: 'tick', t: b / 2, g: b % 2 ? 0.5 : 0.3 });
    if (combat.ostinato) { const fig = [ch[0], ch[2], ch[1], ch[2], ch[0], ch[2], ch[1] + 12, ch[2]]; for (let b = 0; b < 8; b++) ev.push({ v: 'pluck', t: b / 2, d: 0.45, n: fig[b], g: b % 2 ? 0.5 : 0.8 }); }
  }
  return ev;
}

/** Hertz for a MIDI note. */
export const hz = n => 440 * Math.pow(2, (n - 69) / 12);
