import { HALL_OPEN, INN_OPEN } from '../switches.js';
// Brinemoor — the town hub. 48 x 32 cells = one 1536 x 1024 painted background.
export default {
  id: 'brinemoor', name: 'Brinemoor', kind: 'town', w: 48, h: 32,
  chunks: [{ asset: 'bg.brinemoor.0', x: 0, y: 0 }],
  mood: { fog: '#0b0f14', tint: null, light: 'rgba(255,240,205,0.10)', shade: 'rgba(8,14,22,0.24)', ground: '74,68,44', sun: 1 },
  sound: 'town',
  blurb: 'A salt-and-eel town at the edge of the Fenward, built around the tower of the Low Bell.',
  layout: [
    ['fill', 'grass', 0, 0, 48, 32],
    ['fill', 'mud', 0, 25, 48, 2],
    ['fill', 'water', 0, 27, 48, 5],
    ['fill', 'dirt', 0, 14, 48, 3],
    ['fill', 'dirt', 22, 7, 3, 20],
    ['fill', 'stone', 17, 6, 13, 8],
    ['fill', 'wood', 22, 26, 3, 5],
    ['fill', 'stone', 30, 18, 10, 6],
    ['path', 'dirt', [[8, 14], [8, 11]], 2],
    ['path', 'dirt', [[36, 14], [36, 11]], 2],
    ['path', 'dirt', [[34, 16], [34, 18]], 2],
    ['path', 'dirt', [[15, 16], [15, 23]], 1],
    // palisade
    ['fill', 'wall', 0, 0, 48, 1],
    ['fill', 'wall', 0, 0, 1, 13], ['fill', 'wall', 0, 18, 1, 8],
    ['fill', 'wall', 45, 0, 3, 13], ['fill', 'wall', 45, 18, 3, 8],
  ],
  // what the finished painting shows that the plan did not (see buildArea): check with `node tools/walkcheck.mjs`
  clutter: [[10, 10, 3, 2], [20, 4, 1, 2], [19, 5, 1, 1], [32, 10, 2, 1], [37, 10, 1, 1], [38, 10, 2, 1], [41, 9, 1, 2], [40, 10, 1, 1], [3, 23, 2, 1], [8, 23, 1, 1], [16, 23, 1, 1], [30, 20, 1, 1], [35, 20, 1, 1], [39, 20, 1, 1]],
  props: [
    { type: 'tower', x: 21, y: 2, w: 5, h: 4, label: 'Bell Tower' },
    { type: 'house', x: 4, y: 5, w: 9, h: 5, label: "Reeve's Hall", roof: '#6d3f36' },
    { type: 'house', x: 31, y: 4, w: 10, h: 6, label: 'The Dry Rope (inn)', roof: '#3f5a6d' },
    { type: 'house', x: 3, y: 19, w: 7, h: 4, roof: '#5a4a3a' },
    { type: 'house', x: 12, y: 19, w: 2, h: 4, roof: '#4d5a3a' },
    { type: 'house', x: 16, y: 19, w: 4, h: 4, roof: '#4d5a3a' },
    { type: 'house', x: 41, y: 19, w: 5, h: 4, roof: '#5a3a4a' },
    { type: 'stall', x: 31, y: 19, w: 3, h: 2, label: "Hobb's stall" },
    { type: 'stall', x: 36, y: 19, w: 3, h: 2, label: "Miller's stall" },
    { type: 'tree', x: 15, y: 4 }, { type: 'tree', x: 28, y: 3 }, { type: 'tree', x: 43, y: 4 }, { type: 'tree', x: 44, y: 10 },
    { type: 'tree', x: 2, y: 3 }, { type: 'tree', x: 14, y: 11 }, { type: 'tree', x: 28, y: 20 }, { type: 'tree', x: 11, y: 24 },
    { type: 'tree', x: 39, y: 25 }, { type: 'tree', x: 5, y: 12 },
    { type: 'crates', x: 26, y: 25 }, { type: 'crates', x: 20, y: 24 }, { type: 'rock', x: 44, y: 24 },
  ],
  entries: { start: [3, 15], map: [44, 15], west: [3, 15], reeve_door: [8, 11], inn_door: [35, 11] },
  exits: [
    { id: 'east', x: 46, y: 13, w: 2, h: 5, to: 'worldmap', label: 'East Gate — the Fenward causeway' },
    ...(HALL_OPEN ? [{ id: 'reeve_door', x: 8, y: 10, w: 1, h: 1, to: 'reevehall', entry: 'door', label: "The Reeve's Hall" }] : []),
    ...(INN_OPEN ? [{ id: 'inn_door', x: 35, y: 10, w: 2, h: 1, to: 'dryrope', entry: 'door', label: 'The Dry Rope' }] : []),
    { id: 'west', x: 0, y: 13, w: 1, h: 5, to: 'none', label: 'The Toll Road home', msg: 'The road home can wait. Brinemoor cannot.' },
  ],
  gates: [
    { id: 'east_gate', x: 45, y: 13, w: 1, h: 5, sprite: 'prop.gate', openIf: 'flag:gate_open', label: 'East Gate (barred)' },
  ],
  npcs: [
    ...(HALL_OPEN ? [] : [{ id: 'reeve', name: 'Reeve Aldith', sprite: 'npc.reeve', x: 8, y: 11, dialogue: 'reeve' }]),   // on her step until her hall can be entered
    { id: 'wenna', name: 'Old Wenna', sprite: 'npc.wenna', x: 19, y: 8, dialogue: 'wenna' },
    { id: 'ilse', name: 'Ilse Venn', sprite: 'pc.ilse.medium.blade', x: 26, y: 8, dialogue: 'ilse', hideIf: 'party:ilse' },
    { id: 'odo', name: 'Sergeant Odo Marrin', sprite: 'pc.odo.heavy.blade', x: 43, y: 12, dialogue: 'odo', hideIf: 'party:odo' },
    { id: 'sable', name: 'Sable Wren', sprite: 'pc.sable.medium.dagger', x: 40, y: 11, dialogue: 'sable', hideIf: 'party:sable' },
    { id: 'hobb', name: 'Hobb', sprite: 'npc.hobb', x: 32, y: 21, dialogue: 'hobb' },
    { id: 'pell', name: 'Dunmore Pell', sprite: 'npc.pell', x: 37, y: 21, dialogue: 'pell' },
    { id: 'carrow', name: 'Widow Carrow', sprite: 'npc.carrow', x: 15, y: 24, dialogue: 'carrow' },
    { id: 'ansel', name: 'Old Ansel', sprite: 'npc.ansel', x: 23, y: 28, dialogue: 'ansel' },
    { id: 'brin', name: 'Gate-hand Brin', sprite: 'npc.brin', x: 3, y: 13, dialogue: 'brin' },
  ],
  interactables: [
    { id: 'low_bell', name: 'The Low Bell', sprite: 'prop.bellrope', x: 23, y: 6, dialogue: 'low_bell' },
    { id: 'pell_store', name: "Pell's storeroom hatch", sprite: 'prop.hatch', x: 40, y: 20, dialogue: 'pell_store', showIf: 'quest:measures' },
  ],
  containers: [
    { id: 'bm_crate', name: 'Salvage crate', sprite: 'prop.crate', x: 21, y: 25, gold: 15, loot: ['tonic'] },
    { id: 'bm_strongbox', name: "Reeve's strongbox", sprite: 'prop.chest', x: 13, y: 8, gold: 45, loot: ['tonic'], lock: { tinker: 3 }, onOpen: 'flag:stole_strongbox approve:odo:-1 approve:sable:+1',
      warn: 'This is the town\'s toll money. Taking it is theft.' },
  ],
  triggers: [
    { id: 'intro', x: 1, y: 13, w: 5, h: 5, once: true, fx: 'dialogue:intro' },
  ],
  encounters: [
    { id: 'town_hush', when: 'flag:bell_inspected', aggro: 12, enemies: [{ def: 'hushling', x: 22, y: 9 }, { def: 'hushling', x: 25, y: 10 }],
      partyStart: [23, 7], onWin: 'flag:hushlings_dead quest:bell:2',
      sim: { level: 1, tier: 0, solo: true }, target: [0.9, 1.0], note: 'Tutorial. Must be safe for a lone level-1 hero of any class.' },
  ],
  banterSpots: [],
};
