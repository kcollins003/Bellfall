// Chapter Two wilderness: the Drowned Orchard. Companion quests for Odo, Sable and Ilse live here.
export default {
  id: 'orchard', name: 'The Drowned Orchard', kind: 'wild', w: 48, h: 32,
  chunks: [{ asset: 'bg.orchard.0', x: 0, y: 0 }],
  mood: { fog: '#0a100c', tint: 'rgba(50,70,40,0.10)', light: 'rgba(235,240,200,0.09)', shade: 'rgba(6,16,10,0.28)', ground: '58,66,40', sun: 0.85 },
  sound: 'orchard',
  blurb: 'Apple terraces the Reedmere took back a century ago. The trees still fruit. Nobody eats it.',
  layout: [
    ['fill', 'marsh', 0, 0, 48, 32],
    ['circle', 'water', 6, 26, 4], ['circle', 'water', 24, 15, 3], ['circle', 'water', 44, 15, 3], ['circle', 'water', 30, 26, 5.5], ['circle', 'water', 20, 2, 2.5],
    ['path', 'dirt', [[0, 16], [10, 16], [16, 12], [20, 11]], 3],
    ['path', 'dirt', [[10, 17], [18, 21], [26, 22]], 2],
    ['path', 'mud', [[20, 11], [30, 9], [38, 9]], 2],
    ['path', 'mud', [[34, 10], [38, 18], [40, 22]], 2],
    ['circle', 'grass', 14, 8, 4], ['circle', 'grass', 39, 8, 4], ['circle', 'grass', 40, 24, 4.2], ['circle', 'grass', 23, 6, 2.4],
    ['fill', 'wood', 25, 21, 8, 4],
    ['fill', 'stone', 37, 6, 5, 4],
  ],
  // what the finished painting shows that the plan did not (see buildArea): check with `node tools/walkcheck.mjs`
  clutter: [[22, 24, 3, 2], [20, 13, 1, 5], [22, 26, 3, 3]],   // open water the plan drew as bank: beside the jetty, the west edge of the middle pond, the south-west of the lower one
  props: [
    { type: 'tree', x: 10, y: 6 }, { type: 'tree', x: 17, y: 5 }, { type: 'tree', x: 11, y: 11 }, { type: 'tree', x: 35, y: 5 }, { type: 'tree', x: 43, y: 6 },
    { type: 'tree', x: 36, y: 22 }, { type: 'tree', x: 44, y: 22 }, { type: 'tree', x: 37, y: 27 }, { type: 'tree', x: 43, y: 27 }, { type: 'tree', x: 26, y: 5 },
    { type: 'deadtree', x: 4, y: 10 }, { type: 'deadtree', x: 21, y: 18 }, { type: 'deadtree', x: 33, y: 15 }, { type: 'deadtree', x: 14, y: 26 },
    { type: 'pillar', x: 37, y: 6 }, { type: 'pillar', x: 41, y: 6 }, { type: 'rock', x: 28, y: 12 }, { type: 'crates', x: 16, y: 9 }, { type: 'crates', x: 32, y: 22 },
  ],
  entries: { west: [2, 16], map: [2, 16] },
  exits: [{ id: 'west', x: 0, y: 14, w: 1, h: 5, to: 'worldmap', label: 'The causeway back to Stiltwick' }],
  gates: [],
  npcs: [],
  interactables: [
    { id: 'tuning_stone', name: 'Chimewright tuning-stone', sprite: 'prop.tuningstone', x: 39, y: 8, dialogue: 'tuning_stone' },
    { id: 'old_hives', name: 'Old bee-skeps', sprite: 'prop.skeps', x: 23, y: 6, dialogue: 'old_hives' },
    { id: 'reed_runner', name: 'An impounded reed-runner', sprite: 'prop.boat', x: 31, y: 24, dialogue: 'reed_runner', showIf: 'started:share' },
  ],
  containers: [
    { id: 'or_camp', name: 'Muster chest', sprite: 'prop.chest', x: 16, y: 7, gold: 120, loot: ['grand_tonic', 'grand_tonic'], lockedIf: '!flag:muster_done', lockedMsg: 'Corrin\'s men are watching it.' },
    { id: 'or_keeper', name: 'Root-bound hoard', sprite: 'prop.midden', x: 42, y: 25, gold: 300, loot: ['orchard_heart', 'grand_tonic'], lockedIf: '!dead:o_keeper', lockedMsg: 'The Keeper is standing on it.' },
  ],
  triggers: [
    { id: 'or_enter', x: 1, y: 13, w: 4, h: 7, once: true, fx: 'banter:orchard_enter' },
    { id: 'or_muster', x: 12, y: 10, w: 6, h: 2, once: true, when: '!flag:muster_done', fx: 'dialogue:corrin' },
    { id: 'or_hard', x: 24, y: 20, w: 3, h: 3, once: true, when: '!flag:share_done', fx: 'dialogue:brand' },
  ],
  encounters: [
    { id: 'o_muster', aggro: 0, talk: 'corrin', enemies: [{ def: 'corrin', x: 14, y: 8 }, { def: 'oathless', x: 12, y: 7 }, { def: 'oathless', x: 16, y: 8 }, { def: 'oathless', x: 13, y: 9 }, { def: 'lawshot', x: 15, y: 6 }],
      partyStart: [14, 12], onWin: 'flag:muster_done quest:muster:done:judged approve:odo:-1',
      sim: { level: 7, tier: 3 }, target: [0.75, 0.9], note: 'Odo\'s old watch. Can be brought home or released.' },
    { id: 'o_hard', aggro: 0, talk: 'brand', enemies: [{ def: 'brand', x: 29, y: 22 }, { def: 'lawman', x: 27, y: 23 }, { def: 'lawman', x: 31, y: 22 }, { def: 'lawshot', x: 30, y: 24 }],
      partyStart: [24, 21], onWin: 'flag:share_done quest:share:done:taken give:third_share approve:sable:+1',
      sim: { level: 7, tier: 3 }, target: [0.78, 0.92], note: 'The Assessor holding Sable\'s boat. Pay, steal, burn or fight.' },
    { id: 'o_choir', when: 'flag:stone_struck', aggro: 14, enemies: [{ def: 'echo', x: 36, y: 7 }, { def: 'echo', x: 42, y: 8 }, { def: 'echo', x: 39, y: 5 }, { def: 'chorister', x: 37, y: 10 }, { def: 'chorister', x: 41, y: 10 }],
      partyStart: [39, 11], onWin: 'flag:stone_won dialogue:stone_after',
      sim: { level: 7, tier: 3 }, target: [0.75, 0.9], note: 'What answers when the tuning-stone is struck.' },
    { id: 'o_keeper', aggro: 4, enemies: [{ def: 'keeper', x: 40, y: 24 }, { def: 'stalker', x: 38, y: 25 }, { def: 'stalker', x: 42, y: 23 }],
      partyStart: [39, 19], sim: { level: 7, tier: 3 }, target: [0.5, 0.7], note: 'Optional and hard. Named loot.' },
  ],
};
