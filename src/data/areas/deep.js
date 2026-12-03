// Chapter Three: the Quiet Deep. 48 x 32 cells = one background.
export default {
  id: 'deep', name: 'The Quiet Deep', kind: 'dungeon', w: 48, h: 32,
  chunks: [{ asset: 'bg.deep.0', x: 0, y: 0 }],
  mood: { fog: '#020305', tint: 'rgba(10,10,30,0.22)', light: 'rgba(255,220,160,0.08)', shade: 'rgba(2,3,12,0.42)', ground: '42,40,44', sun: 0.5 },
  sound: 'deep',
  blurb: 'Below the Listeners. The place the Hush was only ever the edge of.',
  layout: [
    ['fill', 'void', 0, 0, 48, 32],
    ['fill', 'floor', 22, 0, 5, 5],
    ['fill', 'floor', 10, 5, 29, 8],
    ['fill', 'shallows', 16, 8, 6, 3], ['fill', 'shallows', 27, 6, 6, 2],
    ['fill', 'floor', 4, 6, 6, 5], ['fill', 'floor', 39, 6, 6, 5],
    ['fill', 'floor', 22, 13, 5, 2],
    ['fill', 'floor', 15, 15, 19, 6],
    ['fill', 'floor', 9, 16, 6, 4],
    ['fill', 'floor', 22, 21, 5, 2],
    ['fill', 'brass', 9, 23, 31, 8],
    ['fill', 'void', 9, 23, 2, 2], ['fill', 'void', 38, 23, 2, 2], ['fill', 'void', 9, 29, 2, 2], ['fill', 'void', 38, 29, 2, 2],
  ],
  // what the finished painting shows that the plan did not (see buildArea): check with `node tools/walkcheck.mjs`
  clutter: [[16, 7, 6, 4], [27, 6, 6, 2], [15, 15, 7, 1], [27, 15, 7, 1], [11, 23, 11, 1], [27, 23, 11, 1]],   // the two pools; the feet of the middle and lower halls' north walls
  props: [
    { type: 'pillar', x: 14, y: 6 }, { type: 'pillar', x: 34, y: 6 }, { type: 'pillar', x: 14, y: 11 }, { type: 'pillar', x: 34, y: 11 },
    { type: 'pillar', x: 18, y: 16 }, { type: 'pillar', x: 30, y: 16 }, { type: 'pillar', x: 18, y: 19 }, { type: 'pillar', x: 30, y: 19 },
    { type: 'pillar', x: 15, y: 25 }, { type: 'pillar', x: 33, y: 25 }, { type: 'pillar', x: 15, y: 29 }, { type: 'pillar', x: 33, y: 29 },
    { type: 'rock', x: 5, y: 10 }, { type: 'rock', x: 44, y: 7 },
  ],
  entries: { start: [24, 2], map: [24, 2] },
  exits: [{ id: 'up', x: 22, y: 0, w: 5, h: 1, to: 'worldmap', label: 'Back up to the Sunless Shore' }],
  gates: [],
  npcs: [],
  interactables: [
    { id: 'the_quiet', name: 'The Listeners\' seat', sprite: 'prop.bellglow', x: 24, y: 26, dialogue: 'final2', showIf: 'flag:still_done' },
  ],
  containers: [
    { id: 'dp_west', name: 'Nameless reliquary', sprite: 'prop.chest', x: 5, y: 7, gold: 200, loot: ['unsung_blade', 'stillplate', 'grand_tonic'] },
    { id: 'dp_east', name: 'Sunken casket', sprite: 'prop.chest', x: 43, y: 9, gold: 200, loot: ['quieter', 'deepskin', 'last_breath'] },
    { id: 'dp_side', name: 'A king\'s travelling chest', sprite: 'prop.chest', x: 10, y: 17, gold: 250, loot: ['eighth_reed', 'listeners_shroud', 'grand_tonic', 'grand_tonic'] },
  ],
  triggers: [
    { id: 'dp_enter', x: 22, y: 1, w: 5, h: 4, once: true, fx: 'banter:deep_enter' },
    { id: 'dp_still', x: 11, y: 23, w: 27, h: 2, once: true, fx: 'dialogue:still' },
  ],
  encounters: [
    { id: 'd_quietlings', aggro: 7, enemies: [{ def: 'quietling', x: 14, y: 8 }, { def: 'quietling', x: 30, y: 9 }, { def: 'quietling', x: 24, y: 10 }, { def: 'quietling', x: 20, y: 11 }, { def: 'quietling', x: 34, y: 7 }],
      partyStart: [24, 4], sim: { level: 8, tier: 3 }, target: [0.85, 0.96], note: 'The Deep\'s welcome.' },
    { id: 'd_unsung', aggro: 6, enemies: [{ def: 'unsung', x: 21, y: 18 }, { def: 'unsung', x: 27, y: 18 }, { def: 'deepwisp', x: 19, y: 20 }, { def: 'deepwisp', x: 29, y: 20 }],
      partyStart: [24, 14], sim: { level: 8, tier: 4 }, target: [0.72, 0.88], note: 'The honour guard of a forgotten king.' },
    { id: 'd_still', aggro: 0, talk: 'still', enemies: [{ def: 'still', x: 24, y: 28 }],
      partyStart: [24, 24], onWin: 'flag:still_done quest:still:4 dialogue:still_dies',
      sim: { level: 8, tier: 4 }, target: [0.55, 0.75], note: 'Final boss: three waves of Quietlings and the Stillwave.' },
  ],
};
