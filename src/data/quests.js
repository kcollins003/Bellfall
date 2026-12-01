// Quests. Stages are numbered; a quest only ever moves forward. Markers point at an entity id (ref) or a cell.
export const QUESTS = {
  bell: {
    name: 'The Silent Bell', kind: 'main', xp: 0,
    intro: 'The Low Bell of Brinemoor has not rung in eleven days, and the Hush is creeping in off the fen.',
    stages: {
      1: { text: 'Examine the Low Bell in the tower plaza.', marker: { area: 'brinemoor', ref: 'low_bell' } },
      2: { text: 'Tell Reeve Aldith what came out of the bell tower.', marker: { area: 'brinemoor', ref: 'reeve' } },
      3: { text: 'Take the Reeve\'s writ to Sergeant Odo at the East Gate.', marker: { area: 'brinemoor', ref: 'odo', alt: 'east' } },
      4: { text: 'Cross the river in the Fenward. Gallows Bridge is the only crossing anyone admits to.', marker: { area: 'fenward', x: 45, y: 16 } },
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
    intro: 'Widow Carrow swears Dunmore Pell\'s flour weights are shaved. With the fen road closed, his is the only flour in town.',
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
      2: { text: 'Bring the lantern back to Old Ansel on the Brinemoor pier — or keep it.', marker: { area: 'brinemoor', ref: 'ansel' } },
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
};
for (const [id, q] of Object.entries(QUESTS)) q.id = id;

export const WORLD_MAP = {
  asset: 'ui.worldmap',
  nodes: {
    brinemoor: { name: 'Brinemoor', x: 300, y: 560, entry: 'map', desc: 'The town of the Low Bell.' },
    fenward: { name: 'The Fenward', x: 760, y: 500, entry: 'map', needs: 'flag:gate_open', desc: 'Marsh, causeway and Gallows Bridge.' },
    foundry: { name: 'The Drowned Foundry', x: 1260, y: 430, entry: 'map', needs: 'flag:found_foundry', desc: 'Where the bell was cast.' },
  },
};
