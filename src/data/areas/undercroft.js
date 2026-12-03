// Chapter Two dungeon: the Undercroft of the Listeners. 48 x 32 cells = one background.
export default {
  id: 'undercroft', name: 'The Undercroft', kind: 'dungeon', w: 48, h: 32,
  chunks: [{ asset: 'bg.undercroft.0', x: 0, y: 0 }],
  mood: { fog: '#04060a', tint: 'rgba(30,40,80,0.16)', light: 'rgba(200,215,255,0.08)', shade: 'rgba(2,6,20,0.38)', ground: '44,46,54', sun: 0.55 },
  sound: 'undercroft',
  blurb: 'The first choir-hall, built before the bell, where the dead were sung to instead of sold.',
  layout: [
    ['fill', 'void', 0, 0, 48, 32],
    ['fill', 'floor', 21, 28, 7, 4], ['fill', 'floor', 22, 27, 5, 1],
    ['fill', 'floor', 8, 20, 33, 7],
    ['fill', 'floor', 2, 20, 5, 7], ['fill', 'floor', 7, 23, 1, 1],
    ['fill', 'floor', 42, 20, 5, 7], ['fill', 'floor', 41, 23, 1, 1],
    ['fill', 'shallows', 12, 24, 8, 2], ['fill', 'shallows', 29, 21, 8, 2],
    ['fill', 'floor', 23, 18, 3, 2],
    ['fill', 'floor', 14, 11, 21, 7],
    ['fill', 'floor', 23, 10, 3, 1],
    ['fill', 'brass', 12, 1, 25, 9],
    ['fill', 'void', 12, 1, 2, 2], ['fill', 'void', 35, 1, 2, 2], ['fill', 'void', 12, 8, 2, 2], ['fill', 'void', 35, 8, 2, 2],
  ],
  // what the finished painting shows that the plan did not (see buildArea): check with `node tools/walkcheck.mjs`
  clutter: [[12, 24, 8, 2], [29, 21, 8, 2], [14, 1, 21, 2], [22, 4, 5, 3]],   // the two pools; the choir wall's foot; the altar
  props: [
    { type: 'pillar', x: 12, y: 21 }, { type: 'pillar', x: 20, y: 21 }, { type: 'pillar', x: 28, y: 25 }, { type: 'pillar', x: 36, y: 25 },
    { type: 'pillar', x: 16, y: 12 }, { type: 'pillar', x: 32, y: 12 }, { type: 'pillar', x: 16, y: 16 }, { type: 'pillar', x: 32, y: 16 },
    { type: 'pillar', x: 17, y: 3 }, { type: 'pillar', x: 31, y: 3 }, { type: 'pillar', x: 17, y: 7 }, { type: 'pillar', x: 31, y: 7 },
    { type: 'crates', x: 3, y: 26 }, { type: 'rock', x: 45, y: 26 },
  ],
  entries: { south: [24, 30], map: [24, 30] },
  exits: [{ id: 'south', x: 21, y: 31, w: 7, h: 1, to: 'worldmap', label: 'Up the Heron Stair' }],
  gates: [{ id: 'name_door', x: 23, y: 10, w: 3, h: 1, sprite: 'prop.vaultdoor', openIf: 'flag:name_door', opaque: true, label: 'The Door of Names' }],
  npcs: [],
  interactables: [
    { id: 'door_names', name: 'The Door of Names', sprite: 'prop.lock', x: 24, y: 11, dialogue: 'name_door', hideIf: 'flag:name_door' },
    { id: 'roll', name: 'The first roll', sprite: 'prop.plaque', x: 44, y: 21, dialogue: 'first_roll' },
  ],
  containers: [
    { id: 'uc_chapel', name: 'Chapel aumbry', sprite: 'prop.chest', x: 3, y: 21, gold: 150, loot: ['speakers_mantle', 'grand_tonic'] },
    { id: 'uc_vestry', name: 'Vestry press', sprite: 'prop.chest', x: 45, y: 24, gold: 120, loot: ['stiltwarden_plate', 'grand_tonic'] },
    { id: 'uc_dais', name: 'Conductor\'s case', sprite: 'prop.chest', x: 33, y: 17, gold: 100, loot: ['namekeepers_reed', 'mooring_pins'], lockedIf: '!dead:u_frame', lockedMsg: 'The Frame is still keeping time.' },
  ],
  triggers: [
    { id: 'uc_enter', x: 21, y: 28, w: 7, h: 3, once: true, fx: 'quest:listeners:5 banter:undercroft_enter' },
    { id: 'uc_hall', x: 12, y: 8, w: 25, h: 2, once: true, fx: 'dialogue:warden' },
  ],
  encounters: [
    { id: 'u_choir', aggro: 7, enemies: [{ def: 'chorister', x: 14, y: 22 }, { def: 'chorister', x: 20, y: 23 }, { def: 'chorister', x: 28, y: 22 }, { def: 'chorister', x: 34, y: 23 }],
      partyStart: [24, 27], sim: { level: 6, tier: 3 }, target: [0.82, 0.95], note: 'The drowned choir.' },
    { id: 'u_frame', aggro: 6, enemies: [{ def: 'frame', x: 24, y: 13 }, { def: 'echo', x: 18, y: 12 }, { def: 'echo', x: 30, y: 12 }],
      partyStart: [24, 17], onWin: 'xp:100',
      sim: { level: 6, tier: 3 }, target: [0.7, 0.85], note: 'Mini-boss: slam, sweep and summons.' },
    { id: 'u_gate', when: 'flag:door_forced', aggro: 14, enemies: [{ def: 'chorister', x: 18, y: 14 }, { def: 'chorister', x: 30, y: 14 }, { def: 'chorister', x: 24, y: 12 }, { def: 'echo', x: 15, y: 16 }, { def: 'echo', x: 33, y: 16 }],
      partyStart: [24, 16], onWin: 'flag:name_door',
      sim: { level: 7, tier: 3 }, target: [0.75, 0.9], note: 'Only if the Door of Names is forced.' },
    { id: 'u_warden', aggro: 0, talk: 'warden', enemies: [{ def: 'warden', x: 24, y: 3 }],
      partyStart: [24, 8], onWin: 'flag:warden_done flag:warden_slain give:name_stone dialogue:warden_after',
      sim: { level: 7, tier: 3 }, target: [0.62, 0.8], note: 'Chapter Two boss. Can be answered instead of fought.' },
  ],
};
