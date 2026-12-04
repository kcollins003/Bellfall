// Ambient life: what moves in a place when nothing is happening. None of it has rules behind it, none of it is saved,
// and nothing here can block a path or a quest. src/game/life.js runs it; tests/content.test.mjs checks every cell.
import { HALL_OPEN } from './switches.js';

/** The air of a place, by the area's `sound` mood. Numbers are how much; 0 or missing = none. */
export const AIR = {
  hall:       { motes: 'dust' },
  town:       { mist: 0.10, mistColor: '205,212,215', motes: 'dust', flocks: 1, perch: 3, glint: 1 },
  fen:        { mist: 0.30, mistColor: '170,195,185', motes: 'firefly', flocks: 1, perch: 3, frogs: 7, glint: 1, drizzle: 0.5 },
  stilts:     { mist: 0.26, mistColor: '150,180,190', motes: 'firefly', flocks: 1, perch: 2, frogs: 6, glint: 1 },
  orchard:    { mist: 0.18, mistColor: '190,200,180', motes: 'petal', flocks: 1, perch: 3, frogs: 3, glint: 1 },
  foundry:    { mist: 0.12, mistColor: '150,140,120', motes: 'ember', rats: 6, drips: 5 },
  undercroft: { mist: 0.14, mistColor: '140,150,170', motes: 'dust', rats: 5, drips: 6 },
  shore:      { mist: 0.30, mistColor: '120,130,150', motes: 'ash', glint: 1 },
  deep:       { mist: 0.22, mistColor: '90,100,140', motes: 'spark' },
};

/**
 * Per area:
 *   roam:   { npcId: cells }  named people who pace near where they stand (everyone else keeps their post)
 *   busy:   [npcId]           people who stay put and work at something
 *   glow:   { interactableId: 'r,g,b' }  things that give off flickering light
 *   smoke:  [[x, y]]         chimney tops in the painted background, in world pixels (the plan does not say where they are:
 *                            they were read off the finished painting, so repaint the background and these move)
 *   lamps:  [[x, y, r]]      lit windows and lanterns in the painting, likewise; r is how far the glow reaches
 *   extras: people and animals with no part in the story.
 *           { id, sprite, at: [x, y], roam: cells } wanders;  { route: [[x, y], ...], pause: ticks } walks a round;
 *           as: 'dog' | 'hen' | 'cat' | 'heron' gives an animal its manners; bark: a key of BARKS; hideIf/showIf as for NPCs.
 */
export const PLACES = {
  dryrope: {
    busy: ['merrin'],
    extras: [
      { id: 'x_inn_fisher', sprite: 'amb.fisher', at: [19, 17], roam: 0, bark: 'drinker' },
      { id: 'x_inn_netter', sprite: 'amb.netter', at: [28, 18], roam: 0, bark: 'drinker' },
      { id: 'x_inn_porter', sprite: 'amb.porter', at: [30, 15], roam: 1, bark: 'drinker' },
    ],
  },
  brinemoor: {
    roam: { ...(HALL_OPEN ? {} : { reeve: 1 }), wenna: 1, ilse: 2, sable: 1, carrow: 3, brin: 1 },
    busy: ['hobb', 'pell'],
    smoke: [[254, 93], [1275, 69], [207, 542], [604, 546], [1404, 542]],
    lamps: [[214, 288, 20], [388, 288, 20], [1067, 289, 20], [1226, 289, 20], [794, 163, 16], [143, 704, 18], [278, 704, 18], [618, 704, 18], [1351, 704, 18], [1442, 704, 18]],
    extras: [
      { id: 'x_fisher', sprite: 'amb.fisher', route: [[23, 29], [23, 26], [17, 25], [23, 26]], pause: 70, bark: 'fisher' },
      { id: 'x_porter', sprite: 'amb.porter', route: [[27, 25], [24, 20], [30, 22], [24, 20]], pause: 45, bark: 'porter' },
      { id: 'x_goodwife', sprite: 'amb.goodwife', route: [[10, 15], [20, 15], [35, 16], [34, 22], [35, 16], [20, 15]], pause: 55, bark: 'goodwife' },
      { id: 'x_child', sprite: 'amb.child', route: [[18, 10], [28, 10], [28, 12], [18, 12]], pause: 12, speed: 7, bark: 'child' },
      { id: 'x_watch', sprite: 'amb.watch', route: [[40, 15], [6, 15]], pause: 90, speed: 3.2, bark: 'watch' },
      { id: 'x_dog', sprite: 'amb.dog', as: 'dog', at: [35, 23], roam: 4 },
      { id: 'x_hen1', sprite: 'amb.hen', as: 'hen', at: [6, 24], roam: 2 },
      { id: 'x_hen2', sprite: 'amb.hen', as: 'hen', at: [7, 23], roam: 2 },
      { id: 'x_hen3', sprite: 'amb.hen', as: 'hen', at: [5, 23], roam: 2 },
      { id: 'x_cat', sprite: 'amb.cat', as: 'cat', at: [14, 18], roam: 1 },
    ],
  },
  reedmere: {
    roam: { dallow: 1, marl: 2, veyra: 1 },
    busy: ['gull'],
    glow: { hearth: '255,170,90' },
    smoke: [[193, 257], [633, 257], [186, 486]],
    lamps: [[188, 396, 20], [542, 396, 20], [181, 597, 18], [615, 579, 22]],
    extras: [
      { id: 'x_stilter', sprite: 'amb.stilter', route: [[21, 15], [30, 15], [34, 12], [30, 15]], pause: 80, bark: 'stilter' },
      { id: 'x_netter', sprite: 'amb.netter', at: [10, 20], roam: 0, busy: true, bark: 'netter' },
      { id: 'x_hen4', sprite: 'amb.hen', as: 'hen', at: [7, 20], roam: 1 },
      { id: 'x_cat2', sprite: 'amb.cat', as: 'cat', at: [21, 19], roam: 1 },
      { id: 'x_heron1', sprite: 'amb.heron', as: 'heron', at: [31, 25] },
      { id: 'x_heron2', sprite: 'amb.heron', as: 'heron', at: [43, 5] },
    ],
  },
  fenward: { extras: [{ id: 'x_heron3', sprite: 'amb.heron', as: 'heron', at: [30, 2] }, { id: 'x_heron4', sprite: 'amb.heron', as: 'heron', at: [6, 3] }, { id: 'x_heron5', sprite: 'amb.heron', as: 'heron', at: [50, 23] }] },
  orchard: { extras: [{ id: 'x_heron6', sprite: 'amb.heron', as: 'heron', at: [26, 13] }, { id: 'x_heron7', sprite: 'amb.heron', as: 'heron', at: [8, 23] }] },
  foundry: { glow: { the_bell: '255,236,170' } },
  deep: { glow: { the_quiet: '200,215,255' } },
};

/** One-line remarks from people with no dialogue of their own. Kept vague on purpose: they must be true at any point in the story. */
export const BARKS = {
  drinker: ['Same again, Merrin.', 'I\'m not drunk. I\'m keeping my voice in.', 'It\'s quieter in here than out there. That\'s wrong, for an inn.', 'Go on, sit. Nobody\'s using the silence.', 'My wife says come home. I say it\'s warmer where there\'s talk.'],
  fisher: ['Nets came up empty. Second week running.', 'Water\'s too quiet. Hear that? No. That\'s my point.', 'Even the eels can tell something\'s listening.'],
  porter: ['Mind the sacks.', 'Salt goes out. Not much comes back.', 'If you\'re headed into the fen, don\'t dawdle.'],
  goodwife: ['Keep your voice up, love. It helps.', 'Reeds are rotting where they stand this year.', 'You\'ve a kind face. Don\'t let the marsh have it.'],
  child: ['Bet you can\'t catch me!', 'My boat\'s called Clapper.', 'Do you fight monsters? Proper ones?'],
  watch: ['Keep to the lit streets.', 'All quiet. I\'ve come to hate saying that.', 'Move along. Kindly.'],
  stilter: ['Mind the wet boards.', 'We name them every night. All of them.', 'Reeds cut easier if you sing. Don\'t ask me why.'],
  netter: ['A net\'s just holes tied together. Still holds.', 'Sit a while. No? Nobody sits any more.', 'I\'ll say her name tonight. Loud as I can.'],
};
