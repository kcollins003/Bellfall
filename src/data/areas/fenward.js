// The Fenward — wilderness. 96 x 32 cells = two 1536 x 1024 painted backgrounds side by side.
export default {
  id: 'fenward', name: 'The Fenward', kind: 'wild', w: 96, h: 32,
  chunks: [{ asset: 'bg.fenward.0', x: 0, y: 0 }, { asset: 'bg.fenward.1', x: 48, y: 0 }],
  mood: { fog: '#0a1110', tint: 'rgba(40,70,60,0.10)', light: 'rgba(215,240,225,0.09)', shade: 'rgba(4,16,16,0.30)', ground: '52,64,44', sun: 0.85 },
  sound: 'fen',
  blurb: 'Reed-beds, black water and a single raised causeway. Since the bell stopped, nothing here makes a sound.',
  layout: [
    ['fill', 'marsh', 0, 0, 96, 32],
    // pools and the river
    ['circle', 'water', 8, 6, 3.5], ['circle', 'water', 30, 26, 4], ['circle', 'water', 33, 4, 3], ['circle', 'water', 12, 27, 3],
    ['circle', 'water', 60, 6, 3], ['circle', 'water', 72, 27, 4.5], ['circle', 'water', 58, 27, 3], ['circle', 'water', 90, 26, 3.5],
    ['fill', 'water', 46, 0, 5, 32],
    ['circle', 'reeds', 44, 5, 3], ['circle', 'reeds', 53, 5, 3],
    ['fill', 'shallows', 46, 4, 5, 2],
    // the causeway
    ['path', 'dirt', [[0, 16], [12, 16], [18, 12], [30, 12], [38, 16], [45, 16]], 3],
    ['fill', 'wood', 45, 15, 7, 3],
    ['path', 'dirt', [[52, 16], [60, 16], [66, 20], [78, 20], [86, 16], [95, 16]], 3],
    // deserters' camp
    ['circle', 'mud', 41, 16, 3.6],
    // the wreck spur
    ['path', 'mud', [[14, 17], [19, 22], [22, 24]], 2],
    ['circle', 'mud', 24, 25, 4.2],
    ['fill', 'wood', 21, 24, 7, 3],
    // shrine knoll
    ['circle', 'grass', 70, 8, 3.2],
    ['path', 'mud', [[66, 19], [69, 11]], 1],
    // Bog-Mother's wallow
    ['circle', 'water', 85, 6, 6.2],
    ['circle', 'mud', 84, 7, 4.6],
    ['path', 'mud', [[84, 15], [84, 11]], 2],
  ],
  // what the finished painting shows that the plan did not (see buildArea): check with `node tools/walkcheck.mjs`
  clutter: [[21, 24, 5, 2]],
  props: [
    { type: 'wreck', x: 21, y: 24, w: 7, h: 3, label: "Ansel's ferry (wreck)" },
    { type: 'deadtree', x: 5, y: 11 }, { type: 'deadtree', x: 16, y: 7 }, { type: 'deadtree', x: 26, y: 8 }, { type: 'deadtree', x: 27, y: 17 },
    { type: 'deadtree', x: 36, y: 9 }, { type: 'deadtree', x: 9, y: 21 }, { type: 'deadtree', x: 34, y: 21 }, { type: 'deadtree', x: 40, y: 24 },
    { type: 'deadtree', x: 56, y: 11 }, { type: 'deadtree', x: 63, y: 12 }, { type: 'deadtree', x: 75, y: 14 }, { type: 'deadtree', x: 67, y: 25 },
    { type: 'deadtree', x: 80, y: 25 }, { type: 'deadtree', x: 91, y: 11 }, { type: 'deadtree', x: 55, y: 22 }, { type: 'deadtree', x: 76, y: 4 },
    { type: 'rock', x: 20, y: 15 }, { type: 'rock', x: 39, y: 12 }, { type: 'rock', x: 43, y: 19 }, { type: 'rock', x: 68, y: 6 }, { type: 'rock', x: 72, y: 6 },
    { type: 'rock', x: 88, y: 12 }, { type: 'rock', x: 80, y: 11 }, { type: 'crates', x: 39, y: 18 }, { type: 'crates', x: 42, y: 13 },
  ],
  entries: { west: [2, 16], east: [93, 16], map: [2, 16], ford: [52, 5], bridge_east: [53, 16] },
  exits: [
    { id: 'west', x: 0, y: 14, w: 1, h: 5, to: 'worldmap', label: 'Back to Brinemoor' },
    { id: 'east', x: 95, y: 14, w: 1, h: 5, to: 'worldmap', label: 'The Drowned Foundry', fx: 'flag:found_foundry quest:bell:6' },
  ],
  gates: [
    { id: 'bridge_bar', x: 48, y: 15, w: 1, h: 3, sprite: 'prop.barricade', openIf: 'flag:bridge_clear', label: 'Barricade' },
    { id: 'fen_ford', x: 46, y: 4, w: 5, h: 2, sprite: 'prop.reeds', openIf: 'flag:ford_found', label: 'Hidden ford' },
  ],
  npcs: [],
  interactables: [
    { id: 'ford_reeds', name: 'Reed-choked channel', sprite: 'prop.reedmark', x: 44, y: 5, dialogue: 'ford', hideIf: 'flag:ford_found' },
    { id: 'shrine', name: 'Fen shrine', sprite: 'prop.shrine', x: 70, y: 8, dialogue: 'shrine' },
    { id: 'wallow_sign', name: 'Rotten marker post', sprite: 'prop.sign', x: 84, y: 14, dialogue: 'wallow_sign' },
    { id: 'gibbet', name: 'The gallows', sprite: 'prop.gibbet', x: 44, y: 13, dialogue: 'gibbet' },
  ],
  containers: [
    { id: 'fw_ferrybox', name: "Ferryman's locker", sprite: 'prop.chest', x: 26, y: 25, gold: 20, loot: ['lantern', 'reedwhisper'], onOpen: 'quest:lantern:2 dialogue:ferry_locker' },
    { id: 'fw_camp', name: 'Toll chest', sprite: 'prop.chest', x: 40, y: 19, gold: 60, loot: ['reckoner', 'tonic'], lockedIf: '!flag:bridge_clear', lockedMsg: 'Hesk\'s men are watching it.' },
    { id: 'fw_hollow', name: 'Hollow stump', sprite: 'prop.stump', x: 57, y: 12, gold: 25, loot: ['tonic'] },
    { id: 'fw_wallow', name: 'Bone midden', sprite: 'prop.midden', x: 87, y: 8, gold: 70, loot: ['mirehide', 'wick'], lockedIf: '!dead:fen_bogmother', lockedMsg: 'Not while she is watching.' },
  ],
  triggers: [
    { id: 'fen_enter', x: 1, y: 13, w: 4, h: 7, once: true, fx: 'quest:bell:4 banter:fen_enter' },
    { id: 'hesk_hail', x: 35, y: 13, w: 2, h: 7, once: true, when: '!flag:bridge_clear !flag:ford_found', fx: 'dialogue:hesk' },
    { id: 'ford_cross', x: 51, y: 3, w: 2, h: 5, once: true, when: '!flag:bridge_clear', fx: 'quest:bridge:done:sneak xp:90 flag:sneaked_bridge' },
    { id: 'east_bank', x: 53, y: 3, w: 3, h: 16, once: true, fx: 'flag:crossed_river xp:40 banter:east_bank quest:bell:5' },
  ],
  encounters: [
    { id: 'fen_hounds', aggro: 7, enemies: [{ def: 'hound', x: 22, y: 12 }, { def: 'hound', x: 24, y: 13 }, { def: 'hound', x: 23, y: 10 }],
      partyStart: [15, 14], sim: { level: 2, tier: 0 }, target: [0.92, 0.99], note: 'First full-party fight. Should feel easy.' },
    { id: 'fen_wreck', aggro: 5, enemies: [{ def: 'leech', x: 22, y: 27 }, { def: 'leech', x: 25, y: 26 }, { def: 'leech', x: 27, y: 24 }],
      partyStart: [19, 22], sim: { level: 2, tier: 0 }, target: [0.9, 0.99], note: 'Optional. Teaches poison.' },
    { id: 'fen_bridge', aggro: 0, talk: 'hesk', enemies: [{ def: 'hesk', x: 42, y: 16 }, { def: 'deserter', x: 43, y: 14 }, { def: 'deserter', x: 43, y: 18 }, { def: 'archer', x: 46, y: 15 }, { def: 'archer', x: 46, y: 17 }],
      partyStart: [37, 16], onWin: 'flag:bridge_clear flag:hesk_dead quest:bridge:done:fight give:signet dialogue:hesk_dead',
      sim: { level: 2, tier: 0 }, target: [0.72, 0.88], note: 'First real test. Can be talked or sneaked past.' },
    { id: 'fen_hushed', aggro: 7, enemies: [{ def: 'thrall', x: 62, y: 16 }, { def: 'thrall', x: 63, y: 18 }, { def: 'wisp', x: 65, y: 16 }],
      partyStart: [56, 16], sim: { level: 3, tier: 1 }, target: [0.88, 0.99], note: 'Introduces the Hushed and silence.' },
    { id: 'fen_bogmother', aggro: 4, enemies: [{ def: 'bogmother', x: 84, y: 6 }, { def: 'leech', x: 82, y: 8 }, { def: 'leech', x: 86, y: 8 }],
      partyStart: [84, 12], onWin: 'flag:bogmother_dead',
      sim: { level: 3, tier: 1 }, target: [0.5, 0.7], note: 'Optional and deliberately hard at level 3. Named loot.' },
  ],
};
