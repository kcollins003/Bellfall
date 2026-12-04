// The Dry Rope — Brinemoor's inn, the second interior. One common room: the counter along the hearth wall with Merrin
// behind it, two tables, a few people with nowhere better to be. A bed here mends the party.
export default {
  id: 'dryrope', name: 'The Dry Rope', kind: 'interior', within: 'brinemoor', w: 48, h: 32,
  chunks: [{ asset: 'bg.dryrope.0', x: 0, y: 0 }],
  view: [14, 4, 20, 24],   // three rows of dark above the bar too, so the keeper is never under the journal line
  mood: { fog: '#0a0806', tint: null, light: 'rgba(255,206,140,0.13)', shade: 'rgba(14,8,4,0.30)', ground: '70,52,34', sun: 0.5 },
  sound: 'hall',
  blurb: 'Low beams, a good fire, and a rope over the door that has not been wet in a fortnight. Nobody in here is talking above a murmur, and nobody has gone home.',
  layout: [
    ['fill', 'void', 0, 0, 48, 32],
    ['fill', 'wood', 16, 11, 16, 10],
    ['fill', 'wood', 16, 10, 16, 1],    // the strip between the counter and the hearth, where Merrin works (round either end of the counter)
    ['fill', 'wood', 23, 21, 2, 2],     // the threshold and the step outside
  ],
  clutter: [],
  props: [
    // as painted: the counter runs nearly wall to wall with its back to the hearth (its last row is its front face, where a customer stands), and each table is three cells with its stools
    { type: 'counter', x: 17, y: 11, w: 13, h: 2, label: 'The counter' },
    { type: 'roundtable', x: 16, y: 16, w: 3, h: 4 },
    { type: 'roundtable', x: 29, y: 17, w: 3, h: 4 },
  ],
  entries: { door: [23, 20], start: [23, 20], map: [23, 20] },
  exits: [
    { id: 'door', x: 23, y: 22, w: 2, h: 1, to: 'brinemoor', entry: 'inn_door', label: 'Out to the street' },
  ],
  gates: [],
  npcs: [
    { id: 'merrin', name: 'Merrin Oake', sprite: 'npc.merrin', x: 23, y: 10, dialogue: 'merrin' },
  ],
  interactables: [],
  containers: [],
  triggers: [],
  encounters: [],
  banterSpots: [],
};
