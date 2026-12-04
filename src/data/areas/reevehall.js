// The Reeve's Hall — the first interior. One room, entered by the front door of the red-roofed house in Brinemoor.
// An interior is an area like any other with `kind: 'interior'` and `within` naming the place it stands in (the world
// map shows the party there). A door is an exit whose `to` is an area id and `entry` an entry of that area.
export default {
  id: 'reevehall', name: "The Reeve's Hall", kind: 'interior', within: 'brinemoor', w: 48, h: 32,
  chunks: [{ asset: 'bg.reevehall.0', x: 0, y: 0 }],
  view: [15, 7, 18, 21],   // the room and its walls, and enough dark below the door that the way out is never under the ability bar
  mood: { fog: '#0a0806', tint: null, light: 'rgba(255,214,150,0.12)', shade: 'rgba(14,8,4,0.30)', ground: '70,52,34', sun: 0.5 },
  sound: 'hall',
  blurb: 'One long room under a red roof: the toll ledgers, the town seal, and a table nobody has seen the Reeve leave in eleven days.',
  layout: [
    ['fill', 'void', 0, 0, 48, 32],
    ['fill', 'wood', 17, 11, 14, 10],
    ['fill', 'wood', 23, 21, 2, 2],   // the threshold and the step outside
  ],
  // Painted by tools/room.mjs: the room alone is the picture, so boards and furniture come out at the size of the people.
  // `furnish` is the plan the painter is given (cells, fractions allowed); what is solid is `props` and `clutter`, fitted to the painting.
  room: {
    crop: [13, 9, 21, 14],
    paint: "This is the Reeve's hall in a marsh town: the toll office and the Reeve's own living room in one, timber and plaster, lit by a hearth and candles. In the middle of the north wall is a stone hearth with a low fire, an iron kettle and a basket of split logs beside it; either side of it against the wall stand tall shelves crowded with ledgers, scroll cases and boxes, with two small shuttered windows above. In front of the hearth is the Reeve's writing desk (the brown rectangle with two pale ledgers and a brass seal), no bigger than drawn, with a high-backed chair behind it, an inkwell, quills, a candle and a stack of papers. The red rectangle is a worn woven rug. Against the west wall is a long petitioners' bench with a folded cloak on it, and a clerk's small slanted lectern with a stool. On the east side are a low table with brass weighing scales, coin trays and toll-tallies of knotted cord, two iron-bound strongboxes, and a tall cupboard against the wall. The two dark squares are timber posts holding up the roof, with lanterns hung on them. In the south-east corner are casks and sacks of goods taken in toll; in the south-west corner a short bench under a row of coat pegs with boots under it. The pale rectangle inside the doorway is a rush mat; grey daylight falls in through the open door across the boards.",
    furnish: [
      { k: 'hearth', x: 22.5, y: 9.6, w: 3, h: 1.4 }, { k: 'window', x: 18.5, y: 9.4, w: 0.7, h: 0.7 }, { k: 'window', x: 28.8, y: 9.4, w: 0.7, h: 0.7 },
      { k: 'shelf', x: 17.1, y: 11, w: 4.6, h: 0.5 }, { k: 'shelf', x: 26.3, y: 11, w: 4.6, h: 0.5 }, { k: 'sacks', x: 21.9, y: 11.1, w: 0.5, h: 0.5 },
      { k: 'rug', x: 21, y: 14.6, w: 6, h: 3.2 },
      { k: 'desk', x: 22.5, y: 13, w: 3, h: 0.9 }, { k: 'stool', x: 24, y: 12.4, r: 0.28 },
      { k: 'bench', x: 17.05, y: 13.5, w: 0.5, h: 3.4 }, { k: 'table', x: 19.2, y: 12.4, w: 0.8, h: 0.7 }, { k: 'stool', x: 19.6, y: 13.5, r: 0.2 },
      { k: 'table', x: 28.4, y: 13.6, w: 2, h: 0.9 }, { k: 'chest', x: 28.6, y: 12.1, w: 0.9, h: 0.6 }, { k: 'chest', x: 29.8, y: 12.1, w: 0.9, h: 0.6 }, { k: 'shelf', x: 30.4, y: 15.4, w: 0.55, h: 2.2 },
      { k: 'post', x: 20.5, y: 17.5, r: 0.2 }, { k: 'post', x: 27.5, y: 17.5, r: 0.2 },
      { k: 'cask', x: 30.4, y: 20.4, r: 0.4 }, { k: 'cask', x: 29.5, y: 20.5, r: 0.4 }, { k: 'cask', x: 30.45, y: 19.5, r: 0.35 }, { k: 'sacks', x: 28.3, y: 20.3, w: 0.9, h: 0.6 },
      { k: 'bench', x: 17.3, y: 20.4, w: 2.4, h: 0.5 },
      { k: 'mat', x: 23.1, y: 20.2, w: 1.8, h: 0.7 },
    ],
  },
  clutter: [   // as painted
    [17, 11, 5, 1], [22, 11, 1, 1], [25, 11, 6, 1],            // shelves, the stool and the log basket along the north wall (the hearth's two cells stay open)
    [19, 12, 1, 2], [17, 13, 1, 5],                            // the clerk's lectern and stool; the petitioners' bench
    [28, 12, 3, 3], [30, 15, 1, 3],                            // strongboxes and the weighing table; the cupboard
    [20, 17, 1, 2], [27, 17, 1, 2],                            // the two posts
    [17, 19, 3, 2], [28, 19, 3, 2], [30, 18, 1, 1],                            // the bench under the coat pegs; casks and sacks
  ],
  props: [
    { type: 'table', x: 22, y: 13, w: 4, h: 1, label: 'The Reeve\'s desk' },
  ],
  entries: { door: [23, 20], start: [23, 20], map: [23, 20] },
  exits: [
    { id: 'door', x: 23, y: 22, w: 2, h: 1, to: 'brinemoor', entry: 'reeve_door', label: 'Out to the lane' },
  ],
  gates: [],
  npcs: [
    { id: 'reeve', name: 'Reeve Aldith', sprite: 'npc.reeve', x: 24, y: 12, dialogue: 'reeve' },
  ],
  interactables: [],
  containers: [],
  triggers: [],
  encounters: [],
  banterSpots: [],
};
