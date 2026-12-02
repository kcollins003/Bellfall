// Everything you hear is made here with Web Audio: effects, ambience and music. There are no sound files, so audio
// costs nothing to download and works offline. The music is written a bar at a time by compose.js from the mood of the
// place (src/data/music.js); a fight adds a drum and a faster pulse on top of the same harmony.
//
// Browsers only allow sound after a touch or key press, so nothing plays until unlock() has been called from one.
import { MOODS, COMBAT } from '../data/music.js';
import { composeBar, hz } from './compose.js';

const PREF_KEY = 'bellfall.audio';
const DEFAULT_PREFS = { sfx: 0.8, music: 0.6, mute: false };
// A bell is not a harmonic sound: these are the partials of a cast bell [ratio to the strike note, level, ring time].
const BELL = [[0.5, 0.22, 1], [1, 1, 0.9], [1.19, 0.55, 0.7], [1.5, 0.3, 0.55], [2, 0.45, 0.45], [2.51, 0.2, 0.3], [3.01, 0.16, 0.25], [4.1, 0.1, 0.18]];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createAudio() {
  const A = { ctx: null, prefs: { ...DEFAULT_PREFS }, moodName: null, mood: null, combat: false };
  try { Object.assign(A.prefs, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) { /* unreadable prefs: defaults */ }
  let master, sfxBus, musicBus, ambBus, verb, tap, noiseBuf, gen = null, timer = null, nextBar = 0, barNo = 0;
  const last = {}, beds = {};

  // ---------- plumbing ----------
  function ensure() {
    if (A.ctx) return A.ctx;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    const c = A.ctx = new AC({ latencyHint: 'interactive' });
    const comp = c.createDynamicsCompressor();          // a safety net so a pile-up of hits cannot clip
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.2;
    master = c.createGain(); tap = c.createAnalyser(); tap.fftSize = 2048;
    master.connect(comp); comp.connect(tap); tap.connect(c.destination);
    verb = c.createConvolver(); verb.buffer = impulse(c, 2.6); verb.connect(master);
    const bus = wet => { const g = c.createGain(), s = c.createGain(); s.gain.value = wet; g.connect(master); g.connect(s); s.connect(verb); return g; };
    sfxBus = bus(0.16); musicBus = bus(0.42); ambBus = bus(0.25);
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyPrefs(0);
    return c;
  }
  /** A room to put the sound in: decaying noise, darker toward the tail. */
  function impulse(c, secs) {
    const n = Math.floor(c.sampleRate * secs), b = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.6 - 0.45 * k); d[i] = lp * Math.pow(1 - k, 2.4); } }
    return b;
  }
  function applyPrefs(ramp = 0.08) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime, set = (g, v) => g.gain.setTargetAtTime(v, t, Math.max(0.001, ramp));
    set(master, A.prefs.mute ? 0 : 0.9); set(sfxBus, A.prefs.sfx); set(musicBus, A.prefs.music * 0.75); set(ambBus, A.prefs.music * 0.5);
  }
  const running = () => A.ctx && A.ctx.state === 'running' && !A.prefs.mute;
  /** Where a sound goes: its bus, through a pan if the sound has a place on screen. */
  function dest(bus, pan) { if (!pan || !A.ctx.createStereoPanner) return bus; const p = A.ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); p.connect(bus); return p; }
  function shape(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + Math.max(0.01, d)); }
  function osc(to, type, f, t, dur, peak, { f1 = 0, a = 0.004, detune = 0 } = {}) {
    const c = A.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); if (detune) o.detune.value = detune;
    shape(g, t, a, peak, dur - a); o.connect(g); g.connect(to); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  function hiss(to, t, dur, peak, { type = 'bandpass', f = 1000, f1 = 0, q = 1, a = 0.003 } = {}) {
    const c = A.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur); fl.Q.value = q;
    shape(g, t, a, peak, dur - a); s.connect(fl); fl.connect(g); g.connect(to); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  }
  function bell(to, f, t, peak, ring = 2, bright = 1) { for (const [r, lvl, rt] of BELL) if (f * r < 9000) osc(to, 'sine', f * r, t, ring * rt, peak * lvl * (r > 2 ? bright : 1), { a: 0.002 }); }

  // ---------- effects ----------
  // Each takes (destination, time, pitch multiplier, loudness). Keep them short: a fight fires dozens a second.
  const SFX = {
    tap: (d, t, p, v) => { osc(d, 'triangle', 760 * p, t, 0.05, 0.10 * v); hiss(d, t, 0.02, 0.05 * v, { type: 'highpass', f: 3500 }); },
    open: (d, t, p, v) => hiss(d, t, 0.16, 0.2 * v, { f: 420, f1: 1700, q: 0.8 }),
    close: (d, t, p, v) => hiss(d, t, 0.14, 0.16 * v, { f: 1500, f1: 380, q: 0.8 }),
    page: (d, t, p, v) => hiss(d, t, 0.08, 0.06 * v, { type: 'highpass', f: 2600 }),
    voice: (d, t, p, v) => osc(d, 'triangle', 240 * p, t, 0.07, 0.07 * v, { f1: 220 * p }),
    deny: (d, t, p, v) => { osc(d, 'triangle', 170, t, 0.08, 0.14 * v); osc(d, 'triangle', 150, t + 0.1, 0.1, 0.14 * v); },
    step_dirt: (d, t, p, v) => hiss(d, t, 0.07, 0.32 * v, { type: 'lowpass', f: 340 * p }),
    step_wood: (d, t, p, v) => { osc(d, 'sine', 150 * p, t, 0.06, 0.12 * v, { f1: 90 }); hiss(d, t, 0.03, 0.05 * v, { f: 900 }); },
    step_stone: (d, t, p, v) => { hiss(d, t, 0.04, 0.08 * v, { f: 1900 * p, q: 2 }); osc(d, 'sine', 110, t, 0.05, 0.07 * v, { f1: 70 }); },
    step_mud: (d, t, p, v) => { hiss(d, t, 0.11, 0.16 * v, { type: 'lowpass', f: 480 * p }); osc(d, 'sine', 90, t, 0.09, 0.06 * v, { f1: 60 }); },
    splash: (d, t, p, v) => hiss(d, t, 0.2, 0.24 * v, { f: 1300 * p, f1: 420, q: 0.7 }),
    swing: (d, t, p, v) => hiss(d, t, 0.16, 0.36 * v, { f: 520 * p, f1: 2400 * p, q: 1.3 }),
    miss: (d, t, p, v) => hiss(d, t, 0.14, 0.2 * v, { f: 900 * p, f1: 3200 * p, q: 1.5 }),
    arrow: (d, t, p, v) => { osc(d, 'triangle', 230 * p, t, 0.1, 0.12 * v, { f1: 170 * p }); hiss(d, t + 0.02, 0.2, 0.10 * v, { f: 3000, f1: 1100, q: 2 }); },
    hit: (d, t, p, v) => { hiss(d, t, 0.09, 0.26 * v, { type: 'lowpass', f: 950 * p }); osc(d, 'sine', 165 * p, t, 0.12, 0.3 * v, { f1: 70 }); },
    hurt: (d, t, p, v) => { hiss(d, t, 0.1, 0.22 * v, { type: 'lowpass', f: 620 * p }); osc(d, 'sine', 120 * p, t, 0.16, 0.34 * v, { f1: 52 }); },
    clang: (d, t, p, v) => { SFX.hit(d, t, p, v * 0.8); bell(d, 1250 * p, t, 0.05 * v, 0.5, 1.4); },
    crit: (d, t, p, v) => { SFX.hit(d, t, p * 0.85, v * 1.25); bell(d, 880 * p, t, 0.11 * v, 0.9, 1.3); hiss(d, t, 0.12, 0.10 * v, { type: 'highpass', f: 4200 }); },
    tick: (d, t, p, v) => osc(d, 'sine', 300 * p, t, 0.05, 0.06 * v, { f1: 220 }),
    cast: (d, t, p, v) => osc(d, 'sine', 300 * p, t, 0.45, 0.06 * v, { f1: 470 * p, a: 0.25 }),
    bell: (d, t, p, v) => bell(d, 392 * p, t, 0.16 * v, 1.7),
    bell_big: (d, t, p, v) => { bell(d, 196 * p, t, 0.19 * v, 2.6); bell(d, 294 * p, t + 0.03, 0.12 * v, 2.2); },
    light: (d, t, p, v) => { [660, 880, 1320].forEach((f, i) => osc(d, 'sine', f * p, t + i * 0.06, 0.5, 0.07 * v, { a: 0.03 })); hiss(d, t, 0.4, 0.03 * v, { type: 'highpass', f: 6000, a: 0.1 }); },
    heal: (d, t, p, v) => { osc(d, 'sine', 520 * p, t, 0.4, 0.10 * v, { f1: 780 * p, a: 0.05 }); osc(d, 'sine', 1040 * p, t + 0.12, 0.4, 0.05 * v, { a: 0.05 }); },
    hush: (d, t, p, v) => { hiss(d, t, 0.7, 0.2 * v, { type: 'lowpass', f: 520, f1: 110, a: 0.25 }); osc(d, 'sine', 110 * p, t, 0.7, 0.16 * v, { f1: 52, a: 0.2 }); },
    heavy: (d, t, p, v) => { osc(d, 'sine', 125 * p, t, 0.32, 0.42 * v, { f1: 44 }); hiss(d, t, 0.16, 0.2 * v, { type: 'lowpass', f: 420 }); },
    blade: (d, t, p, v) => { hiss(d, t, 0.08, 0.3 * v, { f: 2200 * p, f1: 4800, q: 2 }); hiss(d, t + 0.07, 0.08, 0.3 * v, { f: 2600 * p, f1: 5200, q: 2 }); osc(d, 'square', 2100 * p, t + 0.12, 0.04, 0.03 * v); },
    interrupt: (d, t, p, v) => { hiss(d, t, 0.08, 0.14 * v, { type: 'highpass', f: 4200 }); osc(d, 'sawtooth', 900, t, 0.16, 0.07 * v, { f1: 210 }); },
    buff: (d, t, p, v) => osc(d, 'sine', 620 * p, t, 0.22, 0.09 * v, { f1: 930 * p, a: 0.02 }),
    debuff: (d, t, p, v) => osc(d, 'triangle', 440 * p, t, 0.26, 0.10 * v, { f1: 262 * p, a: 0.02 }),
    stun: (d, t, p, v) => { osc(d, 'square', 500, t, 0.12, 0.05 * v); osc(d, 'square', 531, t, 0.12, 0.05 * v); },
    down: (d, t, p, v) => { osc(d, 'sine', 210, t, 0.55, 0.3 * v, { f1: 48 }); hiss(d, t + 0.25, 0.2, 0.18 * v, { type: 'lowpass', f: 300 }); },
    death: (d, t, p, v) => { hiss(d, t, 0.5, 0.16 * v, { type: 'lowpass', f: 700 * p, f1: 90 }); osc(d, 'sine', 150 * p, t, 0.45, 0.2 * v, { f1: 42 }); },
    revive: (d, t, p, v) => [392, 523, 659].forEach((f, i) => osc(d, 'sine', f, t + i * 0.09, 0.35, 0.09 * v, { a: 0.02 })),
    summon: (d, t, p, v) => { SFX.hush(d, t, p * 1.4, v * 0.7); osc(d, 'sine', 1400, t + 0.2, 0.5, 0.04 * v, { f1: 700, a: 0.1 }); },
    combat: (d, t, p, v) => { osc(d, 'sine', 92, t, 0.5, 0.5 * v, { f1: 40 }); hiss(d, t, 0.2, 0.2 * v, { type: 'lowpass', f: 200 }); bell(d, 147, t + 0.04, 0.09 * v, 1.8, 0.6); bell(d, 156, t + 0.04, 0.06 * v, 1.8, 0.6); },
    victory: (d, t, p, v) => [392, 494, 587].forEach((f, i) => bell(d, f, t + i * 0.16, 0.12 * v, 1.9)),
    defeat: (d, t, p, v) => { osc(d, 'sine', 196, t, 1.3, 0.2 * v, { f1: 98, a: 0.1 }); bell(d, 98, t + 0.2, 0.1 * v, 3, 0.5); },
    coin: (d, t, p, v) => { osc(d, 'sine', 2100 * p, t, 0.06, 0.08 * v); osc(d, 'sine', 2800 * p, t + 0.06, 0.09, 0.08 * v); },
    loot: (d, t, p, v) => { SFX.coin(d, t, 1, v); SFX.coin(d, t + 0.11, 1.12, v * 0.8); hiss(d, t, 0.12, 0.04 * v, { type: 'highpass', f: 3000 }); },
    quest: (d, t, p, v) => { bell(d, 523, t, 0.13 * v, 1.6); bell(d, 784, t + 0.18, 0.11 * v, 1.9); },
    levelup: (d, t, p, v) => [392, 523, 659, 784].forEach((f, i) => bell(d, f, t + i * 0.12, 0.12 * v, 2.2)),
    flutter: (d, t, p, v) => { for (let i = 0; i < 5; i++) hiss(d, t + i * 0.055, 0.045, 0.11 * v * (1 - i * 0.14), { type: 'bandpass', f: 1500 * p + i * 160, q: 1.2 }); },
    plop: (d, t, p, v) => { osc(d, 'sine', 520 * p, t, 0.09, 0.16 * v, { f1: 170 }); hiss(d, t + 0.03, 0.12, 0.07 * v, { f: 1500, f1: 500, q: 0.8 }); },
    squeak: (d, t, p, v) => { osc(d, 'sine', 2500 * p, t, 0.05, 0.05 * v, { f1: 3300 * p }); osc(d, 'sine', 2900 * p, t + 0.07, 0.04, 0.04 * v, { f1: 3500 * p }); },
    drip: (d, t, p, v) => osc(d, 'sine', 1700 * p, t, 0.07, 0.05 * v, { f1: 820 * p }),
    gate: (d, t, p, v) => { osc(d, 'sawtooth', 84, t, 0.5, 0.08 * v, { f1: 62, a: 0.05 }); hiss(d, t, 0.5, 0.08 * v, { type: 'lowpass', f: 380, a: 0.05 }); },
  };
  const GAP = { step_dirt: 0.09, step_wood: 0.09, step_stone: 0.09, step_mud: 0.09, splash: 0.12, hit: 0.035, hurt: 0.035, swing: 0.05, tap: 0.03, tick: 0.12, voice: 0.045, buff: 0.08, debuff: 0.08 };

  /** Play an effect by name. o: { pan: -1..1, vol: 0..1.5, pitch: multiplier, vary: random pitch spread }. */
  function play(name, o = {}) {
    const fn = SFX[name]; if (!fn || !running()) return false;
    const t = A.ctx.currentTime; if (t - (last[name] ?? -9) < (GAP[name] ?? 0.02)) return false; last[name] = t;
    const vary = o.vary ?? 0.06, pitch = (o.pitch || 1) * (1 + (Math.random() * 2 - 1) * vary);
    fn(dest(sfxBus, o.pan), t + 0.004, pitch, o.vol ?? 1);
    return true;
  }

  // ---------- music ----------
  const beat = () => 60 / (A.combat ? COMBAT.bpm : A.mood.bpm);
  const VOICE = {
    pad(t, d, e, bright) {
      const kind = A.mood.pad || 'strings';
      for (const n of e.notes) {
        const f = hz(n), g = A.ctx.createGain(), fl = A.ctx.createBiquadFilter(), hold = d + 1.4;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045 * e.g, t + Math.min(1.1, d * 0.4)); g.gain.setValueAtTime(0.045 * e.g, t + d); g.gain.exponentialRampToValueAtTime(0.0001, t + hold);
        if (kind === 'choir') { fl.type = 'bandpass'; fl.frequency.value = 680; fl.Q.value = 3; const f2 = A.ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1100; f2.Q.value = 5; f2.connect(g); for (const dt of [-8, 8]) { const o = A.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(fl); o.connect(f2); o.start(t); o.stop(t + hold + 0.1); } }
        else { fl.type = 'lowpass'; fl.frequency.value = (kind === 'drone' ? 240 : 320) + 1500 * bright; for (const dt of kind === 'drone' ? [0] : [-7, 7]) { const o = A.ctx.createOscillator(); o.type = kind === 'drone' ? 'triangle' : 'sawtooth'; o.frequency.value = kind === 'drone' ? f / 2 : f; o.detune.value = dt; o.connect(fl); o.start(t); o.stop(t + hold + 0.1); } }
        fl.connect(g); g.connect(gen);
      }
    },
    bass(t, d, e) { const f = hz(e.n), g = A.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.11, t + 0.35); g.gain.setValueAtTime(0.11, t + d * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.6); for (const ty of ['sine', 'triangle']) { const o = A.ctx.createOscillator(); o.type = ty; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + d + 0.7); } g.connect(gen); },
    pipe(t, d, e) { // a reed pipe: a soft triangle that starts steady and then wavers
      const f = hz(e.n), o = osc(gen, 'triangle', f, t, d + 0.25, 0.06 * e.g, { a: 0.07 }), l = A.ctx.createOscillator(), lg = A.ctx.createGain();
      l.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + Math.min(0.5, d)); l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + 0.3);
      osc(gen, 'sine', f * 2, t, d + 0.2, 0.012 * e.g, { a: 0.07 }); hiss(gen, t, Math.min(0.2, d), 0.012 * e.g, { f: f * 2, q: 3 });
    },
    bell(t, d, e) { bell(gen, hz(e.n), t, 0.055 * e.g, 2.4); },
    chime(t, d, e) { const f = hz(e.n + 12); osc(gen, 'sine', f, t, 1.3, 0.045 * e.g, { a: 0.002 }); osc(gen, 'sine', f * 2.76, t, 0.6, 0.018 * e.g, { a: 0.002 }); osc(gen, 'sine', f * 5.4, t, 0.3, 0.008 * e.g, { a: 0.002 }); },
    choir(t, d, e) { VOICE.pad(t, d, { notes: [e.n], g: e.g * 1.2 }, 0); },
    drum(t, d, e) { osc(gen, 'sine', 96, t, 0.36, 0.42 * e.g, { f1: 42 }); hiss(gen, t, 0.12, 0.16 * e.g, { type: 'lowpass', f: 190 }); },
    tick(t, d, e) { hiss(gen, t, 0.03, 0.035 * e.g, { type: 'highpass', f: 6200 }); },
    pluck(t, d, e) { const g = A.ctx.createGain(), fl = A.ctx.createBiquadFilter(), o = A.ctx.createOscillator(); fl.type = 'lowpass'; fl.frequency.value = 1200; o.type = 'triangle'; o.frequency.value = hz(e.n); shape(g, t, 0.004, 0.06 * e.g, 0.3); o.connect(fl); fl.connect(g); g.connect(gen); o.start(t); o.stop(t + 0.4); },
  };
  /** A new section: whatever is still ringing fades, and the next bar starts almost at once. */
  function restart(fade) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    if (gen) { const old = gen; old.gain.setTargetAtTime(0.0001, t, fade / 3); setTimeout(() => old.disconnect(), fade * 1000 + 600); }
    gen = A.ctx.createGain(); gen.gain.setValueAtTime(0.0001, t); gen.gain.exponentialRampToValueAtTime(1, t + 0.3); gen.connect(musicBus);
    nextBar = t + 0.12; barNo = 0;
  }
  function pump() {
    if (!A.ctx || A.ctx.state !== 'running') return;
    const t = A.ctx.currentTime;
    if (A.mood && gen) {
      if (nextBar < t - 0.5) nextBar = t + 0.05;                 // the tab was asleep: do not play the backlog
      while (nextBar < t + 0.4) { const b = beat(), bright = A.mood.bright + (A.combat ? COMBAT.bright : 0); for (const e of composeBar(A.moodName, A.mood, barNo, A.combat ? COMBAT : null)) VOICE[e.v] && VOICE[e.v](nextBar + e.t * b, (e.d || 1) * b, e, bright); nextBar += 4 * b; barNo++; }
    }
    ambientEvents(t);
  }

  // ---------- ambience ----------
  // Beds are loops of filtered noise that breathe; events (drips, insects, gulls) are scattered on top of them.
  function bed(name) {
    if (beds[name]) return beds[name];
    const c = A.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(), out = c.createGain();
    s.buffer = noiseBuf; s.loop = true; out.gain.value = 0.0001;
    const cfg = { wind: ['bandpass', 430, 0.6, 0.07, 0.5, 0.5], water: ['lowpass', 900, 0.7, 0.23, 0.45, 0.4], rumble: ['lowpass', 85, 0.7, 0.05, 0.3, 1.2] }[name];
    fl.type = cfg[0]; fl.frequency.value = cfg[1]; fl.Q.value = cfg[2]; l.frequency.value = cfg[3]; lg.gain.value = cfg[4] * cfg[5]; g.gain.value = cfg[5];
    l.connect(lg); lg.connect(g.gain); s.connect(fl); fl.connect(g); g.connect(out); out.connect(ambBus); s.start(); l.start();
    return (beds[name] = out);
  }
  function setBeds() {
    if (!A.ctx) return;
    const want = (A.mood && A.mood.amb) || {}, t = A.ctx.currentTime;
    for (const name of ['wind', 'water', 'rumble']) { if (!want[name] && !beds[name]) continue; bed(name).gain.setTargetAtTime(Math.max(0.0001, (want[name] || 0) * 0.22), t, 0.8); }
  }
  let ambT = 0;
  function ambientEvents(t) {
    if (t - ambT < 0.25 || !running() || !A.mood) return; ambT = t;
    const amb = A.mood.amb || {}, pan = Math.random() * 1.6 - 0.8, when = t + 0.05 + Math.random() * 0.2;
    if (amb.drips && Math.random() < amb.drips * 0.10) { const d = dest(ambBus, pan), f = 900 + Math.random() * 900; osc(d, 'sine', f, when, 0.09, 0.05, { f1: f * 0.6 }); }
    if (amb.insects && Math.random() < amb.insects * 0.16) { const d = dest(ambBus, pan), f = 4200 + Math.random() * 1400; for (let i = 0; i < 3 + (Math.random() * 3 | 0); i++) osc(d, 'sine', f, when + i * 0.055, 0.035, 0.012); }
    if (amb.gulls && Math.random() < amb.gulls * 0.02) { const d = dest(ambBus, pan); for (let i = 0; i < 2 + (Math.random() * 2 | 0); i++) osc(d, 'triangle', 950, when + i * 0.3, 0.24, 0.025, { f1: 1500 - i * 150, a: 0.05 }); }
  }

  // ---------- the outside ----------
  function unlock() {
    const c = ensure(); if (!c) return;
    if (c.state !== 'running') c.resume().catch(() => {});
    if (!timer) timer = setInterval(pump, 110);
    if (A.mood && !gen) { restart(0.1); setBeds(); }
  }
  function setMood(name) {
    if (!MOODS[name] || name === A.moodName) return;
    A.moodName = name; A.mood = MOODS[name]; A.combat = false;
    if (A.ctx) { restart(1.6); setBeds(); }
  }
  function setCombat(on) { on = !!on; if (on === A.combat || !A.mood) return; A.combat = on; if (A.ctx) restart(on ? 0.35 : 1.4); }
  function setPref(k, v) { A.prefs[k] = v; try { localStorage.setItem(PREF_KEY, JSON.stringify(A.prefs)); } catch (e) { /* private mode: lasts this visit */ } applyPrefs(); }
  /** Peak of what is leaving the speakers right now, 0..1 (used by the tests and nothing else). */
  function peak() { if (!tap) return 0; const b = new Float32Array(tap.fftSize); tap.getFloatTimeDomainData(b); let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); return m; }
  document.addEventListener('visibilitychange', () => { if (!A.ctx) return; if (document.hidden) A.ctx.suspend().catch(() => {}); else if (timer) A.ctx.resume().catch(() => {}); });
  for (const ev of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(ev, unlock, { passive: true });
  return { play, unlock, setMood, setCombat, setPref, peak, names: () => Object.keys(SFX), get prefs() { return A.prefs; }, get state() { return A.ctx ? A.ctx.state : 'none'; }, get mood() { return A.moodName; }, get combat() { return A.combat; } };
}
