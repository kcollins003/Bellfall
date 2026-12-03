// The Drowned Foundry — dungeon. 48 x 64 cells = two 1536 x 1024 painted backgrounds stacked.
export default {
  id: 'foundry', name: 'The Drowned Foundry', kind: 'dungeon', w: 48, h: 64,
  chunks: [{ asset: 'bg.foundry.0', x: 0, y: 0 }, { asset: 'bg.foundry.1', x: 0, y: 32 }],
  mood: { fog: '#050609', tint: 'rgba(20,30,60,0.14)', light: 'rgba(255,214,150,0.10)', shade: 'rgba(4,8,18,0.36)', ground: '50,46,40', sun: 0.6 },
  sound: 'foundry',
  blurb: 'Where the Chimewrights cast the Low Bell. The fen took the lower works long ago.',
  layout: [
    ['fill', 'void', 0, 0, 48, 64],
    // entry stair and hall
    ['fill', 'floor', 21, 58, 6, 6],
    ['fill', 'floor', 14, 50, 20, 8],
    // trapped corridor
    ['fill', 'floor', 22, 44, 4, 6],
    // casting floor
    ['fill', 'floor', 10, 32, 28, 12],
    ['fill', 'water', 21, 37, 6, 3],
    // reliquary (west)
    ['fill', 'floor', 2, 33, 7, 10], ['fill', 'floor', 9, 37, 1, 2],
    // bell-hands' quarters (east)
    ['fill', 'floor', 39, 33, 7, 10], ['fill', 'floor', 38, 37, 1, 2],
    // north corridor and flooded gallery
    ['fill', 'floor', 22, 28, 4, 4],
    ['fill', 'floor', 8, 21, 32, 7],
    ['fill', 'water', 12, 26, 5, 2], ['fill', 'water', 30, 21, 5, 2], ['fill', 'shallows', 17, 24, 13, 2],
    // gatewarden's landing, flue alcove
    ['fill', 'floor', 20, 15, 8, 6],
    ['fill', 'floor', 28, 17, 6, 2], ['fill', 'floor', 34, 16, 8, 4],
    // vault corridor and the Bell Vault
    ['fill', 'floor', 23, 11, 2, 4],
    ['fill', 'brass', 17, 1, 14, 10],
    ['fill', 'void', 17, 1, 2, 2], ['fill', 'void', 29, 1, 2, 2], ['fill', 'void', 17, 9, 2, 2], ['fill', 'void', 29, 9, 2, 2],
  ],
  // what the finished painting shows that the plan did not (see buildArea): check with `node tools/walkcheck.mjs`
  // the long pool; then the feet of the painted north walls: the vault's tally-wall, the gallery's furnace mouths either side of the way through, the casting floor either side of its doorway (the great mould is on the left), the two side rooms
  clutter: [[17, 24, 13, 2], [19, 1, 10, 2], [8, 21, 14, 2], [26, 21, 14, 2], [10, 32, 13, 3], [26, 32, 12, 3], [2, 33, 7, 3], [39, 33, 7, 3]],
  open: [[30, 21, 5, 2], [12, 26, 5, 2]],
  props: [
    { type: 'pillar', x: 15, y: 35 }, { type: 'pillar', x: 32, y: 35 }, { type: 'pillar', x: 15, y: 41 }, { type: 'pillar', x: 32, y: 41 },
    { type: 'pillar', x: 17, y: 52 }, { type: 'pillar', x: 30, y: 52 },
    { type: 'pillar', x: 20, y: 4 }, { type: 'pillar', x: 27, y: 4 }, { type: 'pillar', x: 20, y: 8 }, { type: 'pillar', x: 27, y: 8 },
    { type: 'bell', x: 23, y: 1, label: 'The Low Bell' },
    { type: 'crates', x: 15, y: 56 }, { type: 'crates', x: 36, y: 33 }, { type: 'rock', x: 11, y: 22 }, { type: 'rock', x: 38, y: 26 },
    { type: 'crates', x: 3, y: 41 }, { type: 'crates', x: 40, y: 41 },
  ],
  entries: { south: [24, 61], map: [24, 61], flue: [40, 18] },
  exits: [
    { id: 'south', x: 21, y: 63, w: 6, h: 1, to: 'worldmap', label: 'Up to the causeway' },
  ],
  gates: [
    { id: 'reliquary_door', x: 9, y: 37, w: 1, h: 2, sprite: 'prop.door', openIf: 'flag:reliquary_open', opaque: true, label: 'Reliquary door' },
    { id: 'vault_door', x: 23, y: 14, w: 2, h: 1, sprite: 'prop.vaultdoor', openIf: 'flag:vault_open', opaque: true, label: 'Vault door' },
  ],
  npcs: [],
  interactables: [
    { id: 'reliquary_lock', name: 'Reliquary door', sprite: 'prop.lock', x: 10, y: 38, dialogue: 'reliquary_door', hideIf: 'flag:reliquary_open' },
    { id: 'flue', name: 'Collapsed flue', sprite: 'prop.flue', x: 44, y: 41, dialogue: 'flue' },
    { id: 'plaque', name: 'Casting plaque', sprite: 'prop.plaque', x: 24, y: 33, dialogue: 'plaque' },
    { id: 'vault_lock', name: 'Vault door', sprite: 'prop.lock', x: 24, y: 15, dialogue: 'vault_door', hideIf: 'flag:vault_open' },
    { id: 'the_bell', name: 'The Low Bell', sprite: 'prop.bellglow', x: 24, y: 3, dialogue: 'final_choice', showIf: 'flag:cantor_done' },
  ],
  containers: [
    { id: 'fd_hall', name: 'Bell-hand\'s footlocker', sprite: 'prop.chest', x: 32, y: 51, gold: 30, loot: ['buckler', 'tonic'] },
    { id: 'fd_coffer', name: 'Reliquary coffer', sprite: 'prop.chest', x: 4, y: 36, gold: 80, loot: ['fork', 'ledger'], onOpen: 'quest:ledger:2 flag:has_ledger dialogue:ledger_read' },
    { id: 'fd_quarters', name: 'Choir press', sprite: 'prop.chest', x: 44, y: 36, gold: 20, loot: ['vestment', 'bright_tonic'] },
    { id: 'fd_gallery', name: 'Sunken strongbox', sprite: 'prop.chest', x: 9, y: 23, gold: 60, loot: ['stillwater', 'shard'], lock: { tinker: 4, soft: true } },
    { id: 'fd_landing', name: 'Offering bowl', sprite: 'prop.bowl', x: 21, y: 19, gold: 40, loot: ['bright_tonic', 'bright_tonic'] },
  ],
  triggers: [
    { id: 'fd_enter', x: 21, y: 58, w: 6, h: 4, once: true, fx: 'quest:bell:7 banter:foundry_enter' },
    { id: 'fd_trap', x: 22, y: 46, w: 4, h: 1, once: true, trap: { tinker: 3, dice: '2d6+2', name: 'chime-trap' } },
    { id: 'fd_quarters', x: 39, y: 36, w: 2, h: 4, once: true, when: '!flag:tam_done', fx: 'dialogue:tam' },
    { id: 'fd_vault', x: 17, y: 9, w: 14, h: 3, once: true, fx: 'dialogue:cantor' },
    { id: 'fd_casting', x: 22, y: 43, w: 4, h: 1, once: true, fx: 'banter:casting_floor' },
  ],
  encounters: [
    { id: 'fd_hall', aggro: 7, enemies: [{ def: 'thrall', x: 20, y: 52 }, { def: 'thrall', x: 27, y: 52 }, { def: 'thrall', x: 24, y: 51 }],
      partyStart: [24, 57], sim: { level: 3, tier: 1 }, target: [0.88, 0.99], note: 'Warm-up for the dungeon.' },
    { id: 'fd_casting', aggro: 7, enemies: [{ def: 'sexton', x: 24, y: 34 }, { def: 'thrall', x: 18, y: 36 }, { def: 'thrall', x: 29, y: 36 }],
      partyStart: [24, 42], onWin: 'give:reliquary_key give:drowned_hammer',
      sim: { level: 3, tier: 1 }, target: [0.75, 0.9], note: 'First big telegraph (Bell-Slam). Drops the Reliquary Key.' },
    { id: 'fd_tam', aggro: 0, talk: 'tam', enemies: [{ def: 'tam', x: 43, y: 36 }],
      partyStart: [40, 38], onWin: 'flag:tam_done flag:tam_slain give:tams_badge dialogue:tam_after',
      sim: { level: 4, tier: 1 }, target: [0.85, 0.96], note: 'Odo\'s brother. Can be laid to rest without a fight.' },
    { id: 'fd_gallery', aggro: 7, enemies: [{ def: 'wisp', x: 13, y: 23 }, { def: 'wisp', x: 36, y: 24 }, { def: 'thrall', x: 20, y: 23 }, { def: 'thrall', x: 28, y: 23 }, { def: 'thrall', x: 24, y: 22 }],
      partyStart: [24, 27], sim: { level: 4, tier: 2 }, target: [0.75, 0.9], note: 'Biggest pack. Can be bypassed through the flue.' },
    { id: 'fd_gatewarden', aggro: 4, enemies: [{ def: 'gatewarden', x: 24, y: 16 }],
      partyStart: [24, 20], onWin: 'flag:vault_open give:vault_key give:brass_plate xp:200',
      sim: { level: 4, tier: 2 }, target: [0.7, 0.85], note: 'Mini-boss: two overlapping telegraphs.' },
    { id: 'fd_cantor', aggro: 0, talk: 'cantor', enemies: [{ def: 'cantor', x: 24, y: 5 }],
      partyStart: [24, 9], onWin: 'flag:cantor_done flag:cantor_slain quest:bell:8 dialogue:cantor_dies',
      sim: { level: 5, tier: 2 }, target: [0.6, 0.78], note: 'Boss. Leave the ring, break the cast, kill the summons.' },
  ],
};
