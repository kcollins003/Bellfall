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
  room: {
    crop: [13, 8, 21, 14],
    paint: "This is the common room of the Dry Rope, a fishing town's inn: low, smoky and warm, lamp-lit, with a worn plank floor. In the middle of the north wall is a broad stone hearth with a good fire and a hanging kettle. In front of it stands the serving counter (the long brown rectangle with tankards on it), no bigger than drawn, with a jug, a bowl of apples and a rag on it. Against the north wall to the west of the hearth is a rack of small casks on their sides with taps; to the east shelves of bottles, mugs and plates, and a coil of dry rope on a peg; two small shuttered windows above. In the north-east corner a narrow wooden stair goes up. In the middle of the room is a long trestle table with a bench down each side, set with bowls, bread, a candle and tankards. The four brown circles are small round tables, each with three stools tucked in, tankards and dice or cards on them. Against the west wall is a high-backed settle with a blanket; against the east wall a bench under hanging fishing nets and glass floats. The two dark squares are timber posts with lanterns. By the door stand an upturned cask used as a table, a stand of oars and gaffs, and a row of pegs with oilskin coats. The pale rectangle inside the doorway is a rush mat.",
    furnish: [
      { k: 'hearth', x: 22.5, y: 8.6, w: 3, h: 1.4 }, { k: 'window', x: 18.3, y: 8.4, w: 0.7, h: 0.7 }, { k: 'window', x: 27.6, y: 8.4, w: 0.7, h: 0.7 },
      { k: 'shelf', x: 16.2, y: 10, w: 4.8, h: 0.55 }, { k: 'shelf', x: 26.4, y: 10, w: 2.8, h: 0.5 }, { k: 'stairs', x: 29.6, y: 10, w: 2.4, h: 1.1 },
      { k: 'counter', x: 20.6, y: 12, w: 6.4, h: 0.8 },
      { k: 'table', x: 21.2, y: 15.9, w: 5.2, h: 0.9 }, { k: 'bench', x: 21.4, y: 15.35, w: 4.8, h: 0.35 }, { k: 'bench', x: 21.4, y: 17, w: 4.8, h: 0.35 },
      { k: 'round', x: 18, y: 13.8, r: 0.55, turn: 0.3 }, { k: 'round', x: 18.2, y: 18.3, r: 0.55, turn: 1.2 }, { k: 'round', x: 29.8, y: 14.4, r: 0.55, turn: 2 }, { k: 'round', x: 29.4, y: 18.4, r: 0.55, turn: 0.8 },
      { k: 'bench', x: 16.05, y: 15.4, w: 0.55, h: 1.9 }, { k: 'bench', x: 31.4, y: 16, w: 0.5, h: 1.6 },
      { k: 'post', x: 20, y: 14.5, r: 0.2 }, { k: 'post', x: 28, y: 14.5, r: 0.2 },
      { k: 'cask', x: 26.6, y: 20.2, r: 0.4 }, { k: 'sacks', x: 20.6, y: 20.4, w: 0.8, h: 0.5 },
      { k: 'mat', x: 23.1, y: 20.2, w: 1.8, h: 0.7 },
    ],
  },
  clutter: [   // as painted
    [16, 10, 5, 1], [26, 10, 3, 1], [29, 10, 3, 2],            // the cask rack, the shelves, the stair
    [17, 13, 2, 2], [17, 17, 2, 3], [29, 13, 2, 2], [29, 15, 1, 1], [28, 17, 2, 3], [30, 18, 1, 1],   // four small tables and their stools
    [16, 15, 1, 3], [31, 14, 1, 4],                            // the settle; the bench under the nets
    [19, 14, 1, 2], [28, 14, 1, 2],                            // the two posts
    [21, 15, 6, 3],                                            // the long table and its benches
    [20, 19, 1, 2], [21, 20, 1, 1], [26, 19, 3, 2],            // oars and basket; the lantern cask and the coat pegs
  ],
  props: [
    { type: 'counter', x: 20, y: 12, w: 7, h: 1, label: 'The counter' },
  ],
  entries: { door: [23, 20], start: [23, 20], map: [23, 20] },
  exits: [
    { id: 'door', x: 23, y: 22, w: 2, h: 1, to: 'brinemoor', entry: 'inn_door', label: 'Out to the street' },
  ],
  gates: [],
  npcs: [
    { id: 'merrin', name: 'Merrin Oake', sprite: 'npc.merrin', x: 23, y: 11, dialogue: 'merrin' },
  ],
  interactables: [],
  containers: [],
  triggers: [],
  encounters: [],
  banterSpots: [],
};
