// Sound content: the mood of each kind of place and the flavour of each kind of ability. All of it is synthesized by
// src/engine/audio.js, so "content" here means numbers and names, not files.
//
// A mood is: a root note (MIDI), a scale (semitones from the root), a tempo, a chord walk (scale degrees), which voices
// play, how busy the melody is, and which ambience beds run underneath (0..1 each).
// The Low Bell is silent in this story, so bells are used sparingly: the Reach is carried by reed pipes, low strings and
// small chimes, and the deeper you go the less there is to hear.
const DORIAN = [0, 2, 3, 5, 7, 9, 10], AEOLIAN = [0, 2, 3, 5, 7, 8, 10], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11];

export const MOODS = {
  title: { root: 50, scale: DORIAN, bpm: 50, prog: [0, 5, 3, 4], lead: 'bell', density: 0.30, pad: 'strings', bright: 0.45, amb: { wind: 0.25, water: 0.15 } },
  town: { root: 50, scale: DORIAN, bpm: 58, prog: [0, 3, 5, 4], lead: 'pipe', density: 0.34, pad: 'strings', bright: 0.55, amb: { wind: 0.22, water: 0.30, gulls: 0.25 } },
  hall: { root: 50, scale: DORIAN, bpm: 54, prog: [0, 3, 5, 4], lead: 'pipe', density: 0.22, pad: 'strings', bright: 0.40, amb: { wind: 0.06 } },
  fen: { root: 45, scale: AEOLIAN, bpm: 46, prog: [0, 5, 0, 3], lead: 'pipe', density: 0.14, pad: 'strings', bright: 0.30, amb: { wind: 0.40, water: 0.20, insects: 0.10 } },
  foundry: { root: 43, scale: PHRYGIAN, bpm: 44, prog: [0, 1, 0, 5], lead: 'chime', density: 0.16, pad: 'drone', bright: 0.25, amb: { drips: 0.50, rumble: 0.35 } },
  stilts: { root: 52, scale: DORIAN, bpm: 56, prog: [0, 4, 3, 0], lead: 'pipe', density: 0.38, pad: 'strings', bright: 0.50, amb: { water: 0.45, wind: 0.18, insects: 0.20 } },
  orchard: { root: 48, scale: LYDIAN, bpm: 50, prog: [0, 4, 1, 0], lead: 'chime', density: 0.26, pad: 'strings', bright: 0.50, amb: { wind: 0.25, insects: 0.35, water: 0.15 } },
  undercroft: { root: 45, scale: AEOLIAN, bpm: 42, prog: [0, 3, 5, 4], lead: 'choir', density: 0.20, pad: 'choir', bright: 0.35, amb: { drips: 0.35, rumble: 0.20 } },
  shore: { root: 41, scale: PHRYGIAN, bpm: 38, prog: [0, 0, 5, 0], lead: 'chime', density: 0.09, pad: 'drone', bright: 0.20, amb: { rumble: 0.25, water: 0.08 } },
  deep: { root: 38, scale: PHRYGIAN, bpm: 36, prog: [0, 1, 0, 0], lead: 'none', density: 0.05, pad: 'drone', bright: 0.14, amb: { rumble: 0.45 } },
  ending: { root: 50, scale: LYDIAN, bpm: 52, prog: [0, 4, 3, 0], lead: 'bell', density: 0.40, pad: 'strings', bright: 0.60, amb: { wind: 0.15 } },
};
/** What a fight adds on top of the mood: a faster pulse, a drum, a restless figure in the low strings. */
export const COMBAT = { bpm: 104, drum: true, ostinato: true, bright: 0.25 };

/** The sound an ability makes, by the class that owns it; an ability can override with its own `snd`. */
export const CLASS_SOUND = { vanguard: 'heavy', shade: 'blade', chanter: 'bell', mender: 'light' };
export const ENEMY_SOUND = 'hush';
/** Footsteps by ground. Areas name one with `sound.step`; water cells always splash. */
export const STEPS = ['dirt', 'wood', 'stone', 'mud'];
