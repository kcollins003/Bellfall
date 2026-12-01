// Items. Few, hand-placed, each named piece carries one line of lore.
// mods keys: acc, dmg, power, guard, body, will, maxHp, sight, skill_<name>
export const ITEMS = {
  // ---- starting gear ----
  militia_blade: { name: 'Militia Blade', type: 'weapon', wtype: 'blade', dice: '1d8', tier: 0, value: 10,
    lore: 'Stamped with the Brinemoor toll-mark. Every gate-hand is issued one and told not to lose it.' },
  bell_hammer: { name: 'Ringer\'s Hammer', type: 'weapon', wtype: 'blade', dice: '1d8', tier: 0, value: 10,
    lore: 'A hand-bell striker with the felt worn off. It was never meant for skulls.' },
  fen_knives: { name: 'Fen Knives', type: 'weapon', wtype: 'dagger', dice: '2d4', acc: 1, tier: 0, value: 10,
    lore: 'A matched pair for gutting eels. They do not care what they gut.' },
  yew_bow: { name: 'Fowler\'s Bow', type: 'weapon', wtype: 'bow', dice: '1d8', range: 9, tier: 0, value: 10,
    lore: 'Cut for marsh-hens. The string smells of goose fat.' },
  ash_staff: { name: 'Ash Stave', type: 'weapon', wtype: 'staff', dice: '1d6', range: 8, tier: 0, value: 10,
    lore: 'A tuning stave: struck on stone, it gives a single clean note to sing against.' },
  plank_shield: { name: 'Plank Shield', type: 'shield', guard: 2, tier: 0, value: 8,
    lore: 'Three boards from a ferry deck and a rope handle.' },
  toll_mail: { name: 'Toll-mail', type: 'armor', weight: 'heavy', guard: 5, cap: 0, tier: 0, value: 20,
    lore: 'Ring-mail issued to the gate watch. Each ring was once a bent toll-penny.' },
  reed_leathers: { name: 'Reed Leathers', type: 'armor', weight: 'medium', guard: 3, cap: 2, tier: 0, value: 15,
    lore: 'Boiled hide laced with split reed. Quiet in water.' },
  chorister_robe: { name: 'Chorister\'s Robe', type: 'armor', weight: 'light', guard: 1, cap: 4, tier: 0, value: 10,
    lore: 'Undyed wool. The cuffs are stitched with the eight notes of the Low Bell.' },

  // ---- Hobb's stall (tier 1) ----
  eel_hooks: { name: 'Eel-hook Pair', type: 'weapon', wtype: 'dagger', dice: '2d4', acc: 2, dmg: 1, tier: 1, value: 60,
    lore: 'Barbed for pulling eels from the mud. Hobb swears he cleaned them.' },
  reedpipe_staff: { name: 'Reedpipe Stave', type: 'weapon', wtype: 'staff', dice: '1d6', range: 8, acc: 1, dmg: 1, mods: { power: 1 }, tier: 1, value: 60,
    lore: 'Hollow, drilled, and tuned a half-step sharp so it carries over the fen.' },
  toll_coat: { name: 'Oiled Toll-coat', type: 'armor', weight: 'heavy', guard: 6, cap: 0, tier: 1, value: 70,
    lore: 'Scale over oilcloth, made for standing a causeway watch in the rain.' },
  eelskin_jack: { name: 'Eelskin Jack', type: 'armor', weight: 'medium', guard: 4, cap: 2, tier: 1, value: 60,
    lore: 'Slick, black, and never quite dry.' },
  waxed_cassock: { name: 'Waxed Cassock', type: 'armor', weight: 'light', guard: 2, cap: 4, tier: 1, value: 50,
    lore: 'A ringer\'s winter cassock. The wax keeps out rain and, they say, a little of the Hush.' },

  // ---- hand-placed named loot ----
  reckoner: { name: 'The Tollkeeper\'s Reckoner', type: 'weapon', wtype: 'blade', dice: '1d8', acc: 1, dmg: 2, tier: 1, value: 120,
    lore: 'A notch on the spine for every traveller who paid Gallows Bridge in blood instead of coin.' },
  reedwhisper: { name: 'Reedwhisper', type: 'weapon', wtype: 'bow', dice: '1d8', range: 9, acc: 1, dmg: 2, mods: { skill_sneak: 1 }, tier: 1, value: 120,
    lore: 'The ferryman\'s bow. Its string is wrapped in heron down and makes no sound at all.' },
  lantern: { name: 'The Ferryman\'s Lantern', type: 'trinket', mods: { will: 2, sight: 2 }, tier: 1, value: 100,
    lore: 'Old Ansel lit it every dusk so the drowned would know which way was shore.' },
  saltglass: { name: 'Saltglass Charm', type: 'trinket', mods: { body: 2, maxHp: 8 }, tier: 1, value: 100,
    lore: 'Sea-glass left at a fen shrine by someone who came back. Most do not leave one.' },
  signet: { name: 'Hesk\'s Signet', type: 'trinket', mods: { skill_persuade: 2, acc: 1 }, tier: 1, value: 110,
    lore: 'A sergeant\'s seal ring. Hesk kept the rank long after he stopped keeping the oath.' },
  mirehide: { name: 'Mirehide', type: 'armor', weight: 'medium', guard: 5, cap: 2, mods: { maxHp: 8 }, tier: 2, value: 200,
    lore: 'Cut from the Bog-Mother\'s flank. It still twitches when it rains.' },
  wick: { name: 'Wick and Snuff', type: 'weapon', wtype: 'dagger', dice: '2d4', acc: 2, dmg: 3, tier: 2, value: 220,
    lore: 'A candle-lighter\'s blades. One for the flame, one for putting it out.' },
  buckler: { name: 'Buckler of the Last Toll', type: 'shield', guard: 3, mods: { body: 1 }, tier: 2, value: 160,
    lore: 'Hammered from the rim of a bell that cracked on its final ring.' },
  drowned_hammer: { name: 'The Drowned Hammer', type: 'weapon', wtype: 'blade', dice: '1d10', acc: 1, dmg: 3, tier: 2, value: 240,
    lore: 'The Sexton rang the hours with it for two hundred years after there was anyone to hear.' },
  fork: { name: 'The Cantor\'s Fork', type: 'weapon', wtype: 'staff', dice: '1d8', range: 8, acc: 1, dmg: 2, mods: { power: 3 }, tier: 2, value: 260,
    lore: 'Corvane\'s great tuning fork. It hums at the exact pitch of a held breath.' },
  vestment: { name: 'Vestment of the Quiet Choir', type: 'armor', weight: 'light', guard: 3, cap: 4, mods: { will: 2, power: 1 }, tier: 2, value: 200,
    lore: 'The bell-hands wore these to sing the dead into the bronze. None of them knew that was the song.' },
  stillwater: { name: 'Stillwater', type: 'weapon', wtype: 'bow', dice: '1d10', range: 9, acc: 1, dmg: 3, tier: 2, value: 240,
    lore: 'Strung with a wire of bell-bronze. The arrow arrives before the sound does.' },
  shard: { name: 'Knell-Shard', type: 'trinket', mods: { power: 2, acc: 1 }, tier: 2, value: 200,
    lore: 'A sliver of the Low Bell\'s lip. Hold it to your ear and someone is always mid-sentence.' },
  brass_plate: { name: 'Sexton\'s Brass', type: 'armor', weight: 'heavy', guard: 7, cap: 0, mods: { body: 1 }, tier: 2, value: 260,
    lore: 'Plates unbolted from the Gatewarden. They ring faintly when struck, like a cup.' },
  tams_badge_worn: { name: 'Tam\'s Toll-Badge', type: 'trinket', mods: { guard: 1, will: 1, maxHp: 6 }, tier: 2, value: 0,
    lore: 'Odo polished his brother\'s badge every feast-day for nine years. Now someone can wear it.' },
  tongue_shard: { name: 'Tongue of the Low Bell', type: 'trinket', mods: { power: 3, acc: 2, will: 2 }, tier: 3, value: 0,
    lore: 'You carry the bell\'s voice now. It is heavier than bronze.' },

  // ---- consumables ----
  tonic: { name: 'Marsh Tonic', type: 'consumable', heal: '2d8+8', tier: 0, value: 15,
    lore: 'Bitter-root and eel liver. Restores some health to one companion.' },
  bright_tonic: { name: 'Bright Tonic', type: 'consumable', heal: '4d8+18', tier: 1, value: 40,
    lore: 'Hobb\'s good stuff. Restores a lot of health to one companion.' },

  // ---- quest items ----
  writ: { name: 'Reeve\'s Writ', type: 'quest', value: 0, lore: 'Passage through the East Gate, sealed in grey wax.' },
  reliquary_key: { name: 'Reliquary Key', type: 'quest', value: 0, lore: 'A brass key shaped like a tiny clapper.' },
  vault_key: { name: 'Gatewarden\'s Sigil', type: 'quest', value: 0, lore: 'The Bell Vault opens to whoever carries it.' },
  ledger: { name: 'The Master\'s Ledger', type: 'quest', value: 0, lore: 'Chimewright Oren\'s casting ledger. The last pages are names, thousands of names.' },
  tams_badge: { name: 'Tarnished Toll-Badge', type: 'quest', value: 0, lore: 'A gate-hand\'s badge, nine years green. The name on the back is TAM MARRIN.' },
  short_weights: { name: 'Shaved Weights', type: 'quest', value: 0, lore: 'A set of market weights, each one filed a little light.' },
};
for (const [id, it] of Object.entries(ITEMS)) it.id = id;

export const SHOPS = {
  hobb: { name: 'Hobb\'s Stall', stock: ['tonic', 'tonic', 'tonic', 'tonic', 'bright_tonic', 'bright_tonic', 'eel_hooks', 'reedpipe_staff', 'toll_coat', 'eelskin_jack', 'waxed_cassock', 'yew_bow'], sellRate: 0.5 },
};
