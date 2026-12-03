// Quests. Stages are numbered; a quest only ever moves forward. Markers point at an entity id (ref) or a cell.
import { HALL_OPEN } from './switches.js';
export const QUESTS = {
  bell: {
    name: 'The Silent Bell', kind: 'main', xp: 0,
    intro: 'The Low Bell of Brinemoor has not rung in eleven days, and the Hush is creeping in off the fen.',
    stages: {
      1: { text: 'Examine the Low Bell in the tower plaza.', marker: { area: 'brinemoor', ref: 'low_bell' } },
      2: { text: 'Tell Reeve Aldith what came out of the bell tower.', marker: { area: HALL_OPEN ? 'reevehall' : 'brinemoor', ref: 'reeve' } },
      3: { text: 'Take the Reeve\'s writ to Sergeant Odo at the East Gate.', marker: { area: 'brinemoor', ref: 'odo', alt: 'east' } },
      4: { text: 'Cross the river in the Fenward. Gallows Bridge is the only crossing anyone admits to.', marker: { area: 'fenward', x: 54, y: 16 } },
      5: { text: 'Follow the causeway east to the Drowned Foundry.', marker: { area: 'fenward', x: 94, y: 16 } },
      6: { text: 'Enter the Drowned Foundry.', marker: { area: 'foundry', x: 24, y: 60 } },
      7: { text: 'Find the Bell Vault at the top of the Foundry.', marker: { area: 'foundry', x: 24, y: 14 } },
      8: { text: 'Decide the fate of the Low Bell.', marker: { area: 'foundry', ref: 'the_bell' } },
    },
    outcomes: {
      ring: 'You hung the Tongue and rang the Low Bell. Brinemoor is safe, and the dead go on paying for it.',
      break: 'You broke the Low Bell and let the dead go. The Hush is coming to Brinemoor, slowly.',
      take: 'You took the Tongue. The bell\'s voice is yours to carry now, and so is the town.',
    },
  },
  bridge: {
    name: 'Gallows Bridge', kind: 'main', xp: 40,
    intro: 'Captain Hesk and his deserters hold the only bridge over the Fenward river and charge blood-toll to cross.',
    stages: { 1: { text: 'Get across the river: fight Hesk, talk him round, pay him, or find another way over.', marker: { area: 'fenward', x: 42, y: 16 } } },
    outcomes: {
      fight: 'You cut your way across. Hesk will not be collecting any more tolls.',
      talk: 'You talked Hesk into standing aside.',
      paid: 'You paid Hesk\'s toll. He counted it twice.',
      sneak: 'You crossed by the hidden ford. Hesk still thinks the river is his.',
      sable: 'Sable and Hesk settled their account. The bridge is open, and it has a new toll-keeper.',
    },
  },
  measures: {
    name: 'Short Measures', kind: 'side', xp: 30,
    intro: 'Widow Carrow swears Dunmore Pell\'s flour weights are shaved. With the fen road closed, his is the only flour in town. But his own children are thin, and the missing flour is not in his till.',
    stages: {
      1: { text: 'Find proof that Pell is cheating: lean on him, examine his scales, or get into his storeroom.', marker: { area: 'brinemoor', ref: 'pell' } },
      2: { text: 'You have Pell\'s shaved weights. Decide who gets them.', marker: { area: 'brinemoor', ref: 'carrow' } },
    },
    outcomes: {
      exposed: 'You gave the weights to Widow Carrow. Pell was fined before the whole market.',
      blackmail: 'You sold Pell his own weights back. He is still cheating, a little more carefully.',
      mercy: 'Pell made it right quietly, sack by sack, and nobody had to be shamed.',
    },
  },
  lantern: {
    name: 'The Ferryman\'s Lantern', kind: 'side', xp: 30,
    intro: 'Old Ansel\'s ferry went down in the Fenward the night the bell stopped. He wants his lantern back.',
    stages: {
      1: { text: 'Search the wreck of Ansel\'s ferry, south of the causeway in the Fenward.', marker: { area: 'fenward', x: 24, y: 25 } },
      2: { text: 'Bring the lantern back to Old Ansel on the Brinemoor pier, or keep it. The fare-slate in his locker says who his last passenger was.', marker: { area: 'brinemoor', ref: 'ansel' } },
    },
    outcomes: {
      returned: 'You gave Ansel his lantern. He lights it on the pier every dusk.',
      kept: 'You kept the lantern. Ansel\'s pier stays dark.',
    },
  },
  tam: {
    name: 'A Brother\'s Name', kind: 'companion', who: 'odo', xp: 40,
    intro: 'Odo\'s brother Tam went to the Foundry as a bell-hand nine years ago. No letter ever came back.',
    stages: {
      1: { text: 'Look for any trace of Tam Marrin in the Drowned Foundry.', marker: { area: 'foundry', x: 42, y: 37 } },
      3: { text: 'Speak with Odo about his brother.', marker: null },
    },
    outcomes: {
      rest: 'Tam heard his name and let go. Odo carried him out of the Hush with a word.',
      slain: 'Tam is at rest the hard way. Odo closed his eyes himself.',
    },
  },
  debts: {
    name: 'Old Debts', kind: 'companion', who: 'sable', xp: 40,
    intro: 'Captain Hesk took Sable\'s boat, her cargo and her route. She would like a word.',
    stages: { 1: { text: 'Bring Sable to Captain Hesk at Gallows Bridge.', marker: { area: 'fenward', x: 42, y: 16 } } },
    outcomes: {
      paid: 'Sable bought her name back from Hesk with coin.',
      blood: 'Hesk is dead. Sable took her ring back off his hand.',
      deal: 'Sable took the bridge off Hesk without drawing a knife.',
      left: 'Sable let it lie. Some debts keep.',
    },
  },
  ledger: {
    name: 'The Master\'s Ledger', kind: 'companion', who: 'ilse', xp: 40,
    intro: 'Ilse\'s master, Chimewright Oren, cast the Low Bell. His casting ledger never left the Foundry.',
    stages: {
      1: { text: 'Find the Chimewrights\' reliquary in the Drowned Foundry and open it.', marker: { area: 'foundry', x: 5, y: 37 } },
      2: { text: 'Read the ledger with Ilse.', marker: null },
    },
    outcomes: {
      kept: 'You kept the ledger. Whatever happens, the names are written down.',
      burned: 'You burned the ledger. Nobody else will have to know what the bell is made of.',
    },
  },
  listeners: {
    name: 'The Listeners Below', kind: 'main', xp: 150,
    intro: 'The fen shrine was raised "To the Listeners Below, who keep our names". Whatever the bell was paying, it lives under the Reedmere.',
    stages: {
      1: { text: 'Speak with Speaker Dallow in Stiltwick.', marker: { area: 'reedmere', ref: 'dallow' } },
      2: { text: 'Get Tolliver Quay\'s brass-pickers off the Heron Stair: fight, pay, or talk.', marker: { area: 'reedmere', x: 36, y: 21 } },
      3: { text: 'Return to Speaker Dallow for the Heron Seal.', marker: { area: 'reedmere', ref: 'dallow' } },
      4: { text: 'Go down the Heron Stair, at the east end of the Reedmere.', marker: { area: 'reedmere', x: 46, y: 15 } },
      5: { text: 'Find the Warden of Names beyond the Door of Names.', marker: { area: 'undercroft', x: 24, y: 9 } },
    },
    outcomes: {
      answered: 'You answered the Warden of Names, and it let you pass below.',
      slain: 'You cut down a Listener. Two hundred years of names went out like a lamp.',
    },
  },
  unsaid: {
    name: 'The Unsaid', kind: 'side', xp: 120,
    intro: 'Marl of Stiltwick has forgotten her drowned son\'s name. It is the first name the village has ever lost.',
    stages: {
      1: { text: 'Look for the boy\'s name on the old mooring posts east of Stiltwick.', marker: { area: 'reedmere', ref: 'moor_post' } },
      2: { text: 'Bring the carved post to Marl in Stiltwick.', marker: { area: 'reedmere', ref: 'marl' } },
    },
    outcomes: {
      told: 'You gave Marl her son\'s name. Stiltwick says it every night now, twice.',
      withheld: 'You kept the name from Marl. She does not know what she is missing, which was the idea.',
    },
  },
  muster: {
    name: 'The Last Muster', kind: 'companion', who: 'odo', xp: 80,
    intro: 'What is left of the East Gate deserters is camped in the Drowned Orchard, east of Stiltwick. They were Odo\'s watch.',
    stages: { 1: { text: 'Find Corrin Wace and the deserters in the Drowned Orchard.', marker: { area: 'orchard', x: 14, y: 9 } } },
    outcomes: { returned: 'Odo called the muster, and they answered. They are going back to the wall.', judged: 'The deserters died as deserters. Odo said the words over them himself.', released: 'You let them go. Odo did not argue. He did not agree, either.' },
  },
  share: {
    name: 'The Third Share', kind: 'companion', who: 'sable', xp: 80,
    intro: 'Sable\'s reed-runner was sold on, seized, and now sits impounded at an Assessor\'s hard in the Drowned Orchard.',
    stages: { 1: { text: 'Get Sable\'s boat back from Assessor Brand in the Drowned Orchard.', marker: { area: 'orchard', x: 29, y: 22 } } },
    outcomes: { paid: 'You paid the fine. Sable framed the receipt.', stolen: 'You cut the boat loose in the night. Sable was insufferable for a week.', taken: 'The Assessor\'s last assessment was of his own position.', burned: 'Sable burned her own boat on the water and watched until it sank.' },
  },
  eighth: {
    name: 'The Eighth Note', kind: 'companion', who: 'ilse', xp: 80,
    intro: 'A Chimewright tuning-stone stands in the Drowned Orchard. Ilse wants to know whether the eighth note can be sung by the living.',
    stages: { 1: { text: 'Bring Ilse to the tuning-stone in the Drowned Orchard.', marker: { area: 'orchard', ref: 'tuning_stone' } } },
    outcomes: { learned: 'Ilse struck the stone, stood her ground, and learned the eighth note as a gift instead of a theft.', left: 'You read the stone and left it silent. Some notes can wait.' },
  },
  chair: {
    name: 'The Empty Chair', kind: 'side', xp: 120,
    intro: 'Mother Oon wants her own name sealed in wax before she forgets it, so the roll will have it when she cannot give it.',
    stages: {
      1: { text: 'Find sound wax in the old bee-skeps of the Drowned Orchard. Stiltwick sealed names in it once.', marker: { area: 'orchard', ref: 'old_hives' } },
      2: { text: 'Bring the wax to Mother Oon in Stiltwick.', marker: { area: 'reedmere', ref: 'oon' } },
    },
    outcomes: { sealed: 'Oon pressed her name into the wax with her thumb. It hangs by the hearth, in case.' },
  },
  king: {
    name: 'A Name to Go By', kind: 'side', xp: 150,
    intro: 'A crowned shade on the Sunless Shore has lost everything to the Still except the knowledge that he once had a name.',
    stages: { 1: { text: 'Answer the crowned shade on the Sunless Shore.', marker: { area: 'shore', ref: 'king' } } },
    outcomes: { named: 'You gave the king a name to go by. He went, and the Still got nothing.', refused: 'You refused him, and he took it as kings do.' },
  },
  still: {
    name: 'The Quiet Deep', kind: 'main', xp: 0,
    intro: 'Under the Listeners lies the thing the Hush is only the edge of. It is waking.',
    stages: {
      1: { text: 'Cross the Sunless Shore and find the last stair.', marker: { area: 'shore', x: 41, y: 29 } },
      2: { text: 'Descend through the Quiet Deep.', marker: { area: 'deep', x: 24, y: 22 } },
      3: { text: 'Face the Still.', marker: { area: 'deep', x: 24, y: 27 } },
      4: { text: 'Decide who listens now.', marker: { area: 'deep', ref: 'the_quiet' } },
    },
    outcomes: {
      compact: 'You renewed the Compact. A new bell will be cast, and it will be fed.',
      rite: 'You carried the Stiltwick rite up into the world: the living will name their own dead.',
      seat: 'You took the Listeners\' seat. Someone has to hear them. Now someone does.',
    },
  },
};
for (const [id, q] of Object.entries(QUESTS)) q.id = id;

export const WORLD_MAP = {
  asset: 'ui.worldmap',
  // The map is wider than tall (it has to fit a phone held sideways) and is always shown whole, so x/y are positions on
  // the painted map itself. Places sit on three rows so their labels never overlap, even on the smallest phone:
  // tests/content.test.mjs checks that. `label` is the widest text the node can show, in rough characters.
  w: 1536, h: 640,
  nodes: {
    brinemoor: { name: 'Brinemoor', x: 200, y: 300, entry: 'map', desc: 'The town of the Low Bell.' },
    fenward: { name: 'The Fenward', x: 640, y: 300, entry: 'map', needs: 'flag:gate_open', desc: 'Marsh, causeway and Gallows Bridge.' },
    foundry: { name: 'The Drowned Foundry', x: 1100, y: 300, entry: 'map', needs: 'flag:found_foundry', desc: 'Where the bell was cast.' },
    reedmere: { name: 'Stiltwick', x: 300, y: 96, entry: 'map', needs: 'flag:ch2', desc: 'The village on the Reedmere.' },
    orchard: { name: 'The Drowned Orchard', x: 760, y: 96, entry: 'map', needs: 'flag:ch2', desc: 'Flooded apple terraces east of Stiltwick.' },
    undercroft: { name: 'The Undercroft', x: 1220, y: 96, entry: 'map', needs: 'flag:found_undercroft', desc: 'The Listeners\' hall.' },
    shore: { name: 'The Sunless Shore', x: 880, y: 512, entry: 'map', needs: 'flag:ch3', desc: 'Under the Undercroft.' },
    deep: { name: 'The Quiet Deep', x: 1330, y: 512, entry: 'map', needs: 'flag:deep_open', desc: 'Below everything.' },
  },
};
