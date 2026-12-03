// The Reeve's Hall — the first interior. One room, entered by the front door of the red-roofed house in Brinemoor.
// An interior is an area like any other with `kind: 'interior'` and `within` naming the place it stands in (the world
// map shows the party there). A door is an exit whose `to` is an area id and `entry` an entry of that area.
export default {
  id: 'reevehall', name: "The Reeve's Hall", kind: 'interior', within: 'brinemoor', w: 48, h: 32,
  chunks: [{ asset: 'bg.reevehall.0', x: 0, y: 0 }],
  mood: { fog: '#0a0806', tint: null, light: 'rgba(255,214,150,0.12)', shade: 'rgba(14,8,4,0.30)', ground: '70,52,34', sun: 0.5 },
  sound: 'hall',
  blurb: 'One long room under a red roof: the toll ledgers, the town seal, and a table nobody has seen the Reeve leave in eleven days.',
  layout: [
    ['fill', 'void', 0, 0, 48, 32],
    ['fill', 'wood', 17, 12, 14, 9],
    ['fill', 'wood', 23, 21, 2, 2],   // the threshold and the step outside
  ],
  clutter: [],
  props: [
    { type: 'table', x: 22, y: 14, w: 4, h: 1, label: 'The Reeve\'s table' },
    { type: 'crates', x: 18, y: 12 }, { type: 'crates', x: 29, y: 12 },
  ],
  entries: { door: [23, 20], start: [23, 20], map: [23, 20] },
  exits: [
    { id: 'door', x: 23, y: 22, w: 2, h: 1, to: 'brinemoor', entry: 'reeve_door', label: 'Out to the lane' },
  ],
  gates: [],
  npcs: [
    { id: 'reeve', name: 'Reeve Aldith', sprite: 'npc.reeve', x: 24, y: 13, dialogue: 'reeve' },
  ],
  interactables: [],
  containers: [],
  triggers: [],
  encounters: [],
  banterSpots: [],
};
