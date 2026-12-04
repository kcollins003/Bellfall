// The full list of visual assets the game needs, derived from game data.
// gen-placeholders.mjs merges this into assets/manifest.json and draws a placeholder for anything not yet final.
import { AREAS } from '../src/data/areas/index.js';
import { ABILITIES, STATUSES } from '../src/data/abilities.js';
import { ITEMS } from '../src/data/items.js';
import { ENEMIES } from '../src/data/enemies.js';
import { WORLD_MAP } from '../src/data/quests.js';

/** More faces for the hero (ART_REVISIONS.md, E4). A face only: each walks the world in the body it is `as`, so the cloak
 *  and the hood stay the same and what differs is age, complexion and bearing. No new sprite sheets. */
export const FACES = {
  hero_c: { as: 'hero_a', desc: 'a broad-faced man near fifty in a mustard-gold road cloak, deep brown skin, close-cropped greying hair and a short grey beard, calm level eyes' },
  hero_d: { as: 'hero_b', desc: 'a woman of about sixty in a sea-teal hooded mantle with the hood up, pale weather-lined skin, a strand of iron-grey hair at the temple, dry amused eyes' },
  hero_e: { as: 'hero_a', desc: 'a slight young man barely twenty in a mustard-gold road cloak, light olive skin, freckles, untidy dark hair, wary and quick' },
  hero_f: { as: 'hero_b', desc: 'a young woman in a sea-teal hooded mantle with the hood up, dark brown skin, black hair in tight braids showing under the hood, a steady direct gaze' },
};
export const LOOKS = {
  hero_a: { name: 'Hero (look A)', color: '#c9a227', skin: '#e0b48c', hair: '#3a2a1c', combos: ['light.blade', 'medium.blade', 'heavy.blade', 'light.dagger', 'medium.dagger', 'light.bow', 'medium.bow', 'light.staff', 'medium.staff'],
    desc: 'a weathered traveller in a mustard-gold road cloak, short dark hair, determined face' },
  hero_b: { name: 'Hero (look B)', color: '#2aa198', skin: '#b98a64', hair: '#16161c', combos: ['light.blade', 'medium.blade', 'heavy.blade', 'light.dagger', 'medium.dagger', 'light.bow', 'medium.bow', 'light.staff', 'medium.staff'],
    desc: 'a lean traveller in a sea-teal hooded mantle, black braided hair, watchful face' },
  odo: { name: 'Odo Marrin', color: '#b5533c', skin: '#d9a57c', hair: '#8d8d8d', combos: ['light.blade', 'medium.blade', 'heavy.blade'],
    desc: 'a broad, grey-bearded gate sergeant in his fifties, brick-red toll-watch tabard, squared shoulders' },
  sable: { name: 'Sable Wren', color: '#7a5ea8', skin: '#c99874', hair: '#1c1420', combos: ['light.dagger', 'medium.dagger', 'light.bow', 'medium.bow'],
    desc: 'a wiry fen-smuggler in her thirties, violet-grey scarf, cropped black hair, half-smile' },
  ilse: { name: 'Ilse Venn', color: '#4d8fcf', skin: '#ecc7a4', hair: '#b5652a', combos: ['light.blade', 'medium.blade', 'light.staff', 'medium.staff'],
    desc: 'a young bell-scholar with a copper braid, sky-blue chorister\'s stole, ink-stained fingers, tuning fork at her belt' },
  veyra: { name: 'Veyra Oon', color: '#3f7f8a', skin: '#c9a07c', hair: '#101820', combos: ['light.staff'],
    desc: 'a grave young namekeeper from a stilt village, blue reed-cloth wrap with a knotted hem, long black hair bound with cord' },
};
const WEIGHT_DESC = { light: 'cloth robes or a travelling coat', medium: 'boiled leather with reed lacing', heavy: 'ring-mail and plate with a helm' };
const WTYPE_DESC = { blade: 'a one-handed blade or hammer and a round shield', dagger: 'a pair of long knives', bow: 'a short recurve bow, arrow nocked', staff: 'a tall tuning stave topped with a brass ring' };

export const NPCS = {
  reeve: { name: 'Reeve Aldith', color: '#6d3f36', skin: '#e3c0a0', hair: '#d8d8d8', desc: 'a stern silver-haired town reeve in a dark red wool coat with a chain of office' },
  wenna: { name: 'Old Wenna', color: '#7b7462', skin: '#d6ad8c', hair: '#f0f0f0', desc: 'a tiny, bent bell-keeper in her eighties, grey shawl, rope-callused hands' },
  merrin: { name: 'Merrin Oake', color: '#8a5a3a', skin: '#d2a37c', hair: '#6b4a34', desc: 'the keeper of the Dry Rope inn, a broad unhurried woman in her fifties with her sleeves rolled, a rust-brown apron with a short length of knotted rope at the belt, a cloth over one shoulder, greying brown hair pinned up, sharp kind eyes' },
  hobb: { name: 'Hobb', color: '#3f6d4a', skin: '#c79a70', hair: '#5a3a1c', desc: 'a cheerful round stallkeeper in a green apron hung with eel-hooks and bottles' },
  pell: { name: 'Dunmore Pell', color: '#c9c2a8', skin: '#e3c0a0', hair: '#3a2a1c', desc: 'a flour-dusted miller with a thin moustache and a too-ready smile' },
  carrow: { name: 'Widow Carrow', color: '#2d2d3a', skin: '#ddb594', hair: '#6a6a6a', desc: 'a sharp-eyed widow in black, basket on her arm' },
  ansel: { name: 'Old Ansel', color: '#3f5a6d', skin: '#b98a64', hair: '#e8e8e8', desc: 'a ruined old ferryman in an oilskin, staring at the water' },
  dallow: { name: 'Speaker Dallow', color: '#3f5a6d', skin: '#b98a64', hair: '#e0e0e0', desc: 'a weathered village speaker in a heron-feather mantle, leaning on a notched reed staff' },
  oon: { name: 'Mother Oon', color: '#6a6f8a', skin: '#c79a70', hair: '#f4f4f4', desc: 'a blind, very old namekeeper wrapped in knotted cords, smiling' },
  gull: { name: 'Gull', color: '#8a7a3a', skin: '#d6ad8c', hair: '#7a4a1c', desc: 'a wiry raft-trader hung with bottles and fish-hooks' },
  marl: { name: 'Marl', color: '#5a4a5a', skin: '#ddb594', hair: '#3a2a1c', desc: 'a hollow-eyed fisher woman in a patched shawl' },
  corrin: { name: 'Corrin Wace', color: '#7a3b2e', skin: '#d0a17c', hair: '#5a4a3a', desc: 'a worn corporal of the gate watch in patched mail, a brass muster-whistle on a cord, eyes that keep losing their place' },
  brand: { name: 'Assessor Brand', color: '#2f3f5a', skin: '#e3c0a0', hair: '#9a9a9a', desc: 'a thin toll-house assessor in a long blue-black coat with a ledger chained to his belt and a seal-staff' },
  king: { name: 'The Nameless King', color: '#22242e', skin: '#8f95a3', hair: '#d9b24a', desc: 'the shade of a king: tall, translucent grey, in dark unmarked plate with a thin gold crown, face smoothed almost featureless' },
  brin: { name: 'Gate-hand Brin', color: '#8a5a3a', skin: '#e0b48c', hair: '#c9a227', desc: 'a nervous teenage gate guard in mail too big for him, leaning on a spear' },
};
// People and animals with no part in the story: they walk, work and react so a place feels lived in (src/data/life.js).
export const AMBIENT = {
  fisher: { kind: 'person', size: [256, 320], color: '#6f6a4d', skin: '#c99874', hair: '#4a3a2a', desc: 'A Brinemoor eel-fisher: a wiry, weather-beaten man in a salt-stained oilskin smock and a knitted cap, a wicker eel-basket on his back' },
  porter: { kind: 'person', size: [256, 320], color: '#7a5a3a', skin: '#d9a57c', hair: '#2a2018', desc: 'A dock porter: a thick-armed young man in a sleeveless leather jerkin and rolled trousers, a grain sack over one shoulder' },
  goodwife: { kind: 'person', size: [256, 320], color: '#55703f', skin: '#e3c0a0', hair: '#f0f0f0', desc: 'A Brinemoor townswoman: a brisk woman in her forties in a moss-green wool dress, white coif and apron, a bundle of cut reeds under one arm' },
  child: { kind: 'person', size: [256, 320], scale: 0.22, color: '#c9c2a8', skin: '#e0b48c', hair: '#b08a4a', desc: 'A barefoot town child of about nine in a patched undyed smock, tousled sandy hair, holding a toy boat carved from bark' },
  watch: { kind: 'person', size: [256, 320], color: '#8f3b2e', skin: '#d0a17c', hair: '#5a4a3a', desc: 'A town watchman: a stolid middle-aged man in a quilted jack and a kettle helm, a brick-red armband, carrying a lantern on a short pole' },
  stilter: { kind: 'person', size: [256, 320], color: '#3f7f8a', skin: '#c9a07c', hair: '#101820', desc: 'A stilt-village reed-cutter: a lean woman in a blue reed-cloth wrap with a knotted hem and a wide woven hat, a sickle at her belt and a sheaf of reeds on her back' },
  netter: { kind: 'person', size: [256, 320], color: '#4d6f8a', skin: '#b98a64', hair: '#e0e0e0', desc: 'A stilt-village net-mender: an old man in a faded blue reed-cloth wrap, a fishing net draped over one arm and a bone needle in his hand' },
  dog: { kind: 'animal', size: [224, 192], color: '#7a6248', desc: 'A scruffy harbour dog: a medium-sized shaggy brown-and-grey mongrel with one torn ear' },
  hen: { kind: 'animal', size: [128, 128], color: '#8a6a44', desc: 'A plump speckled brown hen with a red comb' },
  cat: { kind: 'animal', size: [160, 128], color: '#8a8d92', desc: 'A lean grey tabby cat with white paws' },
  heron: { kind: 'animal', size: [192, 256], color: '#9aa3ad', desc: 'A tall grey marsh heron with a dagger beak and a black crest' },
};
const ENEMY_ART = {
  hushling: { size: [192, 192], desc: 'a knee-high scrap of living silence: a smoke-black blob on thin legs with two pale pin-prick eyes and no mouth' },
  hound: { size: [288, 224], desc: 'a gaunt feral marsh hound, mud-matted grey-brown fur, ears pinned back, mid-snarl' },
  leech: { size: [256, 192], desc: 'an arm-long glistening black bog leech reared up, ringed sucker mouth open' },
  deserter: { size: [256, 320], desc: 'a deserter gate-guard in rusted ring-mail and a torn brick-red tabard, notched sword and a weighted net' },
  archer: { size: [256, 320], desc: 'a deserter bowman in a patched hood, longbow drawn' },
  hesk: { size: [288, 352], desc: 'Captain Hesk: a big scarred sergeant in good mail, a signet ring, a long chain-flail looped in one fist' },
  thrall: { size: [256, 320], desc: 'a Hushed thrall: a grey, hollow-eyed villager whose mouth hangs open in a silent shout, clothes sodden, skin the colour of ash' },
  husk: { size: [256, 320], desc: 'a Hushed husk: a half-formed grey human figure of bronze dust and mist, featureless face' },
  wisp: { size: [224, 256], desc: 'a Hush-wisp: a floating knot of pale mist around a dark core, concentric rings like a struck bell seen from below' },
  bogmother: { size: [448, 400], desc: 'the Bog-Mother: a cart-sized pale leech-queen half out of the mud, dozens of small black eyes, young leeches clinging to her flanks' },
  sexton: { size: [320, 400], desc: 'a Brass Sexton: a verdigris-streaked brass automaton with a bell for a head, one arm ending in a great ringing hammer' },
  tam: { size: [256, 320], desc: 'Tam Marrin: a Hushed bell-hand in a rotted chorister\'s robe, a tarnished gate-badge still pinned to his chest' },
  gatewarden: { size: [448, 512], desc: 'the Gatewarden: a huge brass automaton twice a man\'s height, bell-headed, trailing heavy chains, plates stamped with chime-marks' },
  stalker: { size: [288, 352], desc: 'a Reed Stalker: a gaunt grey heron as tall as a horse, dagger beak, eyes like wet stones' },
  picker: { size: [256, 320], desc: 'a brass-picker salvager in a coat hung with pried-off bronze plates, crowbar in hand' },
  pickershot: { size: [256, 320], desc: 'a brass-picker with a heavy crank crossbow and a satchel of bolts' },
  quay: { size: [288, 352], desc: 'Tolliver Quay: a sleek, smiling salvage-master in a knitted coat of brass wire, weighing a chain in one hand' },
  echo: { size: [224, 288], desc: 'an Echo: a translucent human outline made of overlapping pale ripples, mouth open mid-word' },
  chorister: { size: [256, 320], desc: 'a Drowned Chorister: a water-swollen singer in a rotted blue choir robe, eyes closed, mouth sewn with weed' },
  frame: { size: [448, 512], desc: 'the Choirmaster\'s Frame: a tall brass conducting engine of rods and wires with two long baton arms and a metronome for a head' },
  warden: { size: [416, 512], desc: 'the Warden of Names: a towering robed figure whose robe is made of thousands of tiny written names, a face like a worn coin' },
  quietling: { size: [224, 256], desc: 'a Quietling: a waist-high void-black figure with a faint pale outline and no features at all' },
  unsung: { size: [288, 352], desc: 'one of the Unsung: a faceless knight in unmarked dark plate, greatsword trailing' },
  deepwisp: { size: [224, 256], desc: 'a Deep Wisp: a cold blue-black orb ringed with slow dark halos' },
  still: { size: [512, 512], desc: 'the Still: a vast, vaguely seated shape of absolute darkness with a thin pale rim, light bending into it' },
  keeper: { size: [448, 448], desc: 'the Orchard Keeper: a hulking grafting-engine of brass and living applewood, rooted legs, shears for hands, blossom growing from its joints' },
  herald: { size: [352, 448], desc: 'the Herald of the Still: a tall thin figure of pale mist holding a long horn it never sounds, a dark halo behind it' },
  cantor: { size: [352, 448], desc: 'the Hollow Cantor: a tall gaunt figure in a drowned bronze-green cope, a smooth hollow where the mouth and throat should be, a cracked halo of bell-bronze floating behind the head' },
};
const PROP_ART = {
  gate: [128, 224, 'a heavy timber town gate, barred, seen in three-quarter top-down view'],
  barricade: [128, 160, 'a rough barricade of sharpened stakes and a toll-bar across a plank bridge'],
  reeds: [224, 128, 'a dense wall of tall marsh reeds growing out of shallow water'],
  door: [96, 128, 'a brass-bound dungeon door with a clapper-shaped keyhole'],
  vaultdoor: [128, 96, 'a round bronze vault door cast with concentric bell-rings'],
  chest: [128, 128, 'a small iron-banded chest'], crate: [128, 128, 'a salvage crate with rope handles'],
  stump: [128, 128, 'a hollow rotted tree stump'], midden: [160, 128, 'a heap of bones and old belongings in mud'],
  bowl: [128, 128, 'a bronze offering bowl full of coins'], bellrope: [96, 160, 'a thick bell-rope hanging slack, knotted end frayed'],
  hatch: [128, 128, 'a wooden cellar hatch with an iron ring'], reedmark: [128, 128, 'a gap in reeds marked by a knotted rag on a pole'],
  shrine: [128, 192, 'a small weathered stone fen shrine hung with sea-glass charms'], sign: [96, 160, 'a rotten wooden marker post with a skull-and-wave warning carved in it'],
  gibbet: [128, 224, 'an old gallows frame beside a causeway, empty noose'], lock: [96, 96, 'a brass keyhole plate shaped like a bell'],
  flue: [128, 128, 'a collapsed brick flue opening, just wide enough to crawl through'], plaque: [128, 96, 'a bronze dedication plaque set in the floor'],
  hearth: [128, 128, 'an iron brazier of glowing coals on a plank deck'],
  post: [128, 160, 'a row of three rotten mooring posts with children\'s carvings'],
  bellglow: [160, 160, 'a faint ring of pale light on the floor in front of a great bell'],
  firering: [128, 128, 'a ring of blackened stones around cold grey ash, with a few charred sticks'],
  skeps: [160, 128, 'a row of three old straw bee-skeps on a mossy wooden plank'],
  boat: [224, 128, 'a small flat-bottomed reed boat pulled up on a bank and chained to a post'],
  tuningstone: [128, 192, 'a waist-high standing stone carved with concentric rings, a small bronze chime hanging from an iron hook on it'],
};
// Small square paintings shown beside the words when a chapter turns or the story ends (src/data/endings.js names them).
export const SLIDE_ART = {
  ring: 'A great bronze bell swinging in the open belfry of a marsh-town tower at dusk, birds wheeling around it, warm light in the windows below.',
  break: 'A great bronze bell lying broken in two on a flooded stone floor, mist rolling in through an open archway.',
  take: 'A lone cloaked traveller on a fen causeway at night carrying a glowing bronze bell-clapper like a lantern, the fog held back in a circle around them.',
  ch2: 'A village on stilts over black water at night, every doorway lit, seen from the prow of a ferry approaching.',
  ch3: 'A wide stone stair going down into darkness under a vaulted hall, one small pale light far below.',
  compact: 'A new bronze bell being hauled up on ropes in a town square in daylight, scaffolding around it, a crowd of townsfolk watching.',
  rite: 'A ring of villagers holding candles on a wooden pier at night, mouths open as they speak, the flames reflected in black water.',
  seat: 'An empty stone seat in a vast dark cavern with a thin pale rim of light around it, a worn travelling cloak laid across it.',
  end: 'A cracked bronze bell half-sunk among marsh reeds at dawn, a grey heron standing beside it, soft gold light.',
};
const UI_ICONS = { pause: 'II', play: '▶', speed: '»', highlight: '◎', journal: '☰', inventory: '▣', map: '✦', menu: '⚙', all: '◈', log: '≡', sheet: '☺', close: '✕' };
const CLASS_COLOR = { vanguard: '#b5533c', shade: '#7a5ea8', chanter: '#c9a227', mender: '#4d8fcf' };

/** Story plates: the nine old slide subjects repainted wide, plus the moments that had no picture. Lower third stays dark for the words. */
export const PLATE_ART = {
  ring: 'A great bronze bell swinging in the open belfry of a marsh-town tower at dusk, birds wheeling around it, warm light in the windows of the town below, fog pulling back from the roofs.',
  break: 'A great bronze bell lying broken in two on the flooded stone floor of a ruined foundry vault, mist rolling in through a tall open archway, pale light on the water.',
  take: 'A lone cloaked traveller seen from behind on a long fen causeway at night, carrying a glowing bronze bell-clapper like a lantern, the fog held back in a wide circle around them.',
  ch2: 'A village on stilts over black water at night, every doorway lit amber, lamps reflected in the water, seen from the prow of a small ferry approaching.',
  ch3: 'A wide worn stone stair going down into darkness under a vaulted hall, one small pale light very far below, dust hanging still in the air.',
  compact: 'A new bronze bell being hauled up on ropes in a marsh-town square in grey daylight, timber scaffolding around the tower, a crowd of townsfolk watching with their heads tipped back.',
  rite: 'A ring of villagers holding candles on a wooden pier at night, mouths open as they speak together, the flames doubled in black water, stilt houses behind.',
  seat: 'An empty stone seat in a vast dark cavern with a thin pale rim of light around it, a worn travelling cloak laid across it, still black water all around.',
  end: 'A cracked bronze bell half-sunk among marsh reeds at dawn, a grey heron standing beside it, soft gold light breaking through mist over open fen.',
  bridge: 'An old timber gallows bridge over a slow brown fen river in flat grey light, an empty noose-beam above the middle span, a toll-hut at the near end, reeds and a rutted causeway road.',
  small: 'A row of marsh-town cottage doorsteps at night, a small sack of flour left on each one, one lit window, wet cobbles, nobody in the street.',
  defeat: 'A dropped lantern guttering on its side in marsh mud at night, fog closing in around its last ring of light, four pairs of footprints ending there.',
};
/** A half-length plate for each class on the first screen of character creation. */
export const CLASS_ART = {
  vanguard: 'A Vanguard of the Brinemoor Reach: a broad shield-wall fighter in ring-mail and a brick-red toll-watch tabard, a round plank shield on one arm, a short militia blade, squared shoulders, rain on the mail.',
  shade: 'A Shade of the Brinemoor Reach: a lean, hooded fen-poacher in dark boiled leather with reed lacing, a long knife reversed in one hand and a short bow on the back, half the face in shadow, watchful.',
  chanter: 'A Chanter of the Brinemoor Reach: a bell-voiced singer in a long bronze-green choir cope, mouth open on a held note, one hand raised holding a two-pronged bronze tuning fork that glows faintly.',
  mender: 'A Mender of the Brinemoor Reach: a calm healer in a pale undyed travelling coat with a satchel of bottles, a small lit lantern raised in one hand, the other hand open, steady eyes.',
};
export function requiredAssets() {
  const out = [];
  const add = a => out.push({ frames: 1, anchor: [0.5, 0.5], status: 'placeholder', ...a });
  // backgrounds
  for (const area of Object.values(AREAS)) area.chunks.forEach((c, i) => add({
    id: c.asset, type: 'background', file: `assets/bg/${area.id}.${i}.png`, w: 1536, h: 1024, anchor: [0, 0], priority: 1, area: area.id, chunk: i,
    desc: `${area.name}, background ${i + 1} of ${area.chunks.length}. ${area.blurb}`,
  }));
  add({ id: 'ui.worldmap', type: 'background', file: 'assets/ui/worldmap.png', w: WORLD_MAP.w, h: WORLD_MAP.h, anchor: [0, 0], priority: 2, desc: 'Hand-inked parchment map of the Brinemoor Reach, much wider than tall, no lettering. Each place below must sit at its stated spot (percent across, percent down) with calm parchment around it, because the game puts a label there: ' + Object.values(WORLD_MAP.nodes).map(n => `${n.name} (${n.desc.replace(/\.$/, '')}) at ${Math.round(n.x / WORLD_MAP.w * 100)}% across, ${Math.round(n.y / WORLD_MAP.h * 100)}% down`).join('; ') + '. A dashed road joins the three middle places from west to east and crosses a river by a bridge between the second and third. A long reedy mere runs behind the top row. The two bottom places are underground: draw them inside a dark inset cartouche in the lower right.' });
  add({ id: 'ui.title', type: 'background', file: 'assets/ui/title.png', w: 1536, h: 1024, anchor: [0, 0], priority: 2, desc: 'Title art: a great cracked bell hanging in a ruined tower above a fog-drowned marsh at dusk, one lantern lit far below.' });
  // party sprites: armor weight x weapon type
  for (const [look, L] of Object.entries(LOOKS)) for (const combo of L.combos) {
    const [weight, wtype] = combo.split('.');
    add({ id: `pc.${look}.${combo}`, type: 'sprite', file: `assets/sprites/pc_${look}_${weight}_${wtype}.png`, w: 256, h: 320, anchor: [0.5, 0.94], scale: 0.3,
      priority: combo === L.combos[0] || (look === 'odo' && weight === 'heavy') ? 1 : 3, look, weight, wtype,
      desc: `${L.name}: ${L.desc}. Wearing ${WEIGHT_DESC[weight]}, carrying ${WTYPE_DESC[wtype]}.` });
  }
  for (const [look, F] of Object.entries(FACES)) add({ id: `port.${look}`, type: 'portrait', file: `assets/portraits/${look}.png`, w: 512, h: 512, priority: 2, face: F.as, desc: `Portrait of a traveller: ${F.desc}.` });
  for (const [look, L] of Object.entries(LOOKS)) add({ id: `port.${look}`, type: 'portrait', file: `assets/portraits/${look}.png`, w: 512, h: 512, priority: 1, look, desc: `Portrait of ${L.name}: ${L.desc}.` });
  for (const [id, N] of Object.entries(NPCS)) {
    add({ id: `npc.${id}`, type: 'sprite', file: `assets/sprites/npc_${id}.png`, w: 256, h: 320, anchor: [0.5, 0.94], scale: 0.3, priority: 2, npc: id, desc: `${N.name}: ${N.desc}.` });
    add({ id: `port.${id}`, type: 'portrait', file: `assets/portraits/${id}.png`, w: 512, h: 512, priority: 2, npc: id, desc: `Portrait of ${N.name}: ${N.desc}.` });
  }
  for (const id of ['hesk', 'tam', 'cantor', 'quay', 'warden']) add({ id: `port.${id}`, type: 'portrait', file: `assets/portraits/${id}.png`, w: 512, h: 512, priority: 2, enemy: id, desc: `Portrait of ${ENEMIES[id].name}: ${ENEMY_ART[id].desc}.` });
  add({ id: 'port.narrator', type: 'portrait', file: 'assets/portraits/narrator.png', w: 512, h: 512, priority: 3, desc: 'An emblem: a cracked bronze bell on dark slate.' });
  for (const [id, E] of Object.entries(ENEMY_ART)) add({ id: `en.${id}`, type: 'sprite', file: `assets/sprites/en_${id}.png`, w: E.size[0], h: E.size[1], anchor: [0.5, 0.94], scale: 0.3, priority: ENEMIES[id].boss ? 1 : 2, enemy: id, desc: E.desc });
  for (const [id, A] of Object.entries(AMBIENT)) add({ id: `amb.${id}`, type: 'sprite', file: `assets/sprites/amb_${id}.png`, w: A.size[0], h: A.size[1], anchor: [0.5, 0.94], scale: A.scale || 0.3, priority: 3, amb: id, desc: A.desc + '.' });
  // the glow ring is drawn, not painted: light cannot be keyed off a magenta background, and the game adds its own flicker
  for (const [id, [w, h, desc]] of Object.entries(PROP_ART)) add({ id: `prop.${id}`, type: 'prop', file: `assets/props/${id}.png`, w, h, anchor: [0.5, 0.9], scale: 0.4, priority: 3, prop: id, desc, ...(id === 'bellglow' ? { status: 'drawn' } : {}) });
  for (const [id, desc] of Object.entries(SLIDE_ART)) add({ id: `slide.${id}`, type: 'slide', file: `assets/ui/slide_${id}.png`, w: 384, h: 384, priority: 3, desc });
  for (const w of ['light', 'medium', 'heavy']) add({ id: `doll.${w}`, type: 'doll', file: `assets/ui/doll_${w}.png`, w: 512, h: 768, priority: 3, weight: w, desc: `Inventory paper-doll figure, front view, neutral standing pose, wearing ${WEIGHT_DESC[w]}. Muted, slightly desaturated so item icons read on top.` });
  // --- the art revisions (ART_REVISIONS.md): wide story plates, class plates, the wordmark and the interface's materials ---
  for (const [id, desc] of Object.entries(PLATE_ART)) add({ id: `plate.${id}`, type: 'plate', file: `assets/ui/plate_${id}.png`, w: 1536, h: 1024, anchor: [0, 0], priority: 2, desc });
  for (const [id, desc] of Object.entries(CLASS_ART)) add({ id: `ui.class.${id}`, type: 'classart', file: `assets/ui/class_${id}.png`, w: 512, h: 640, anchor: [0, 0], priority: 2, desc });
  add({ id: 'ui.wordmark', type: 'uicut', file: 'assets/ui/wordmark.png', w: 1024, h: 320, priority: 2, desc: 'The word BELLFALL as a game logotype.' });
  add({ id: 'ui.frame', type: 'uicut', file: 'assets/ui/frame.png', w: 384, h: 384, priority: 2, desc: 'A square picture frame of dark oak bound in bell-bronze.' });
  add({ id: 'ui.oak', type: 'uitex', file: 'assets/ui/oak.png', w: 512, h: 512, anchor: [0, 0], priority: 2, desc: 'Dark, nearly black-brown oak board, fine straight grain, worn and oiled, evenly lit, no knots, no seams, no highlights.' });
  add({ id: 'ui.vellum', type: 'uitex', file: 'assets/ui/vellum.png', w: 512, h: 512, anchor: [0, 0], priority: 2, desc: 'Old cream vellum paper, faint fibres and foxing, evenly lit, no folds, no stains bigger than a freckle, no writing.' });
  for (const ab of Object.values(ABILITIES)) add({ id: `ic.ab.${ab.id}`, type: 'icon', file: `assets/icons/ab_${ab.id}.png`, w: 128, h: 128, priority: 4, label: ab.name, color: CLASS_COLOR[ab.cls] || '#8a3030', desc: `Ability icon for "${ab.name}": ${ab.desc}` });
  for (const it of Object.values(ITEMS)) add({ id: `ic.it.${it.id}`, type: 'icon', file: `assets/icons/it_${it.id}.png`, w: 128, h: 128, priority: 4, item: it.id, label: it.name, desc: `Item icon for "${it.name}": ${it.lore}` });
  for (const s of Object.values(STATUSES)) add({ id: `ic.st.${s.id}`, type: 'icon', file: `assets/icons/st_${s.id}.png`, w: 64, h: 64, priority: 5, label: s.name, color: s.bad ? '#8a3030' : '#2f6b4a', desc: `Small status icon for "${s.name}": ${s.desc}` });
  for (const [id, glyph] of Object.entries(UI_ICONS)) add({ id: `ui.ic.${id}`, type: 'icon', file: `assets/ui/ic_${id}.png`, w: 96, h: 96, priority: 5, glyph, desc: `Flat UI glyph for "${id}", pale bronze on transparent.` });
  add({ id: 'app.icon512', type: 'app', file: 'assets/app/icon-512.png', w: 512, h: 512, priority: 2, desc: 'App icon: a cracked bronze bell on deep slate-teal, bold and simple, no text.' });
  add({ id: 'app.icon192', type: 'app', file: 'assets/app/icon-192.png', w: 192, h: 192, priority: 2, desc: 'App icon, 192 px version (downscale of app.icon512).' });
  add({ id: 'app.touch', type: 'app', file: 'assets/app/apple-touch-icon.png', w: 180, h: 180, priority: 2, desc: 'Apple touch icon, 180 px, no transparency (downscale of app.icon512).' });
  return out;
}
export { ENEMY_ART, PROP_ART, CLASS_COLOR };
