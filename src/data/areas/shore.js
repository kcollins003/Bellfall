// Chapter Three, first half: the Sunless Shore. A last camp, a nameless king, and the way down.
export default {
  id: 'shore', name: 'The Sunless Shore', kind: 'dungeon', w: 48, h: 32,
  chunks: [{ asset: 'bg.shore.0', x: 0, y: 0 }],
  mood: { fog: '#030406', tint: 'rgba(15,20,45,0.20)', light: 'rgba(190,210,255,0.08)', shade: 'rgba(2,4,16,0.40)', ground: '50,50,56', sun: 0.5 },
  sound: 'shore',
  blurb: 'A beach of grey sand under a stone sky, on a lake that has never had a wave.',
  layout: [
    ['fill', 'void', 0, 0, 48, 32],
    ['fill', 'floor', 21, 0, 7, 4],
    ['fill', 'mud', 6, 4, 37, 20],
    ['fill', 'void', 6, 4, 4, 3], ['fill', 'void', 39, 4, 4, 3], ['fill', 'void', 6, 21, 3, 3],
    ['fill', 'water', 6, 24, 30, 8], ['circle', 'water', 20, 22, 4], ['circle', 'water', 30, 23, 3],
    ['fill', 'shallows', 14, 20, 3, 2],
    ['circle', 'stone', 24, 8, 3.2], ['circle', 'stone', 11, 15, 3.4],
    ['fill', 'floor', 36, 22, 9, 8], ['fill', 'floor', 39, 30, 4, 2],
  ],
  // what the finished painting shows that the plan did not (see buildArea): check with `node tools/walkcheck.mjs`
  clutter: [[14, 20, 3, 3], [17, 18, 2, 1]],
  props: [
    { type: 'rock', x: 15, y: 6 }, { type: 'rock', x: 33, y: 7 }, { type: 'rock', x: 19, y: 14 }, { type: 'rock', x: 30, y: 15 }, { type: 'rock', x: 27, y: 19 },
    { type: 'pillar', x: 9, y: 13 }, { type: 'pillar', x: 13, y: 13 }, { type: 'pillar', x: 37, y: 23 }, { type: 'pillar', x: 43, y: 23 },
    { type: 'deadtree', x: 35, y: 12 }, { type: 'deadtree', x: 17, y: 10 }, { type: 'crates', x: 26, y: 6 },
  ],
  entries: { start: [24, 2], map: [24, 2], south: [41, 28] },
  exits: [
    { id: 'up', x: 21, y: 0, w: 7, h: 1, to: 'worldmap', label: 'Back up to the Undercroft' },
    { id: 'down', x: 39, y: 31, w: 4, h: 1, to: 'worldmap', label: 'The last stair, down to the Quiet Deep', fx: 'flag:deep_open quest:still:2' },
  ],
  gates: [],
  npcs: [{ id: 'king', name: 'A crowned shade', sprite: 'npc.king', x: 11, y: 16, dialogue: 'king', hideIf: 'flag:king_done|flag:king_refused' }],
  interactables: [
    { id: 'last_fire', name: 'A cold fire-ring', sprite: 'prop.firering', x: 24, y: 8, dialogue: 'last_fire' },
  ],
  containers: [
    { id: 'sh_wrack', name: 'Tide-wrack', sprite: 'prop.midden', x: 31, y: 18, gold: 180, loot: ['grand_tonic', 'grand_tonic'] },
    { id: 'sh_court', name: 'A courtier\'s coffer', sprite: 'prop.chest', x: 9, y: 17, gold: 260, loot: ['grand_tonic'], lockedIf: '!flag:king_done', lockedMsg: 'The crowned shade is watching it.' },
  ],
  triggers: [
    { id: 'sh_enter', x: 21, y: 1, w: 7, h: 3, once: true, fx: 'banter:shore_enter' },
  ],
  encounters: [
    { id: 's_quietlings', aggro: 6, enemies: [{ def: 'quietling', x: 30, y: 12 }, { def: 'quietling', x: 33, y: 14 }, { def: 'quietling', x: 31, y: 16 }, { def: 'quietling', x: 34, y: 11 }, { def: 'deepwisp', x: 35, y: 15 }],
      partyStart: [26, 11], sim: { level: 8, tier: 3 }, target: [0.82, 0.95], note: 'First taste of the Deep.' },
    { id: 's_court', aggro: 0, when: 'flag:king_refused', enemies: [{ def: 'shadeking', x: 11, y: 16 }, { def: 'unsung', x: 9, y: 18 }, { def: 'unsung', x: 13, y: 18 }],
      partyStart: [15, 14], onWin: 'flag:king_done quest:king:done:refused',
      sim: { level: 8, tier: 3 }, target: [0.7, 0.87], note: 'Only if the king is refused a name.' },
    { id: 's_herald', aggro: 5, enemies: [{ def: 'herald', x: 40, y: 26 }, { def: 'quietling', x: 38, y: 25 }, { def: 'quietling', x: 42, y: 25 }],
      partyStart: [36, 20], onWin: 'xp:200',
      sim: { level: 8, tier: 3 }, target: [0.68, 0.85], note: 'Guards the last stair.' },
  ],
};
