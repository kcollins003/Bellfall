// The full list of visual assets the game needs, derived from game data.
// gen-placeholders.mjs merges this into assets/manifest.json and draws a placeholder for anything not yet final.
import { AREAS } from '../src/data/areas/index.js';
import { ABILITIES, STATUSES } from '../src/data/abilities.js';
import { ITEMS } from '../src/data/items.js';
import { ENEMIES } from '../src/data/enemies.js';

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
};
const WEIGHT_DESC = { light: 'cloth robes or a travelling coat', medium: 'boiled leather with reed lacing', heavy: 'ring-mail and plate with a helm' };
const WTYPE_DESC = { blade: 'a one-handed blade or hammer and a round shield', dagger: 'a pair of long knives', bow: 'a short recurve bow, arrow nocked', staff: 'a tall tuning stave topped with a brass ring' };

export const NPCS = {
  reeve: { name: 'Reeve Aldith', color: '#6d3f36', skin: '#e3c0a0', hair: '#d8d8d8', desc: 'a stern silver-haired town reeve in a dark red wool coat with a chain of office' },
  wenna: { name: 'Old Wenna', color: '#7b7462', skin: '#d6ad8c', hair: '#f0f0f0', desc: 'a tiny, bent bell-keeper in her eighties, grey shawl, rope-callused hands' },
  hobb: { name: 'Hobb', color: '#3f6d4a', skin: '#c79a70', hair: '#5a3a1c', desc: 'a cheerful round stallkeeper in a green apron hung with eel-hooks and bottles' },
  pell: { name: 'Dunmore Pell', color: '#c9c2a8', skin: '#e3c0a0', hair: '#3a2a1c', desc: 'a flour-dusted miller with a thin moustache and a too-ready smile' },
  carrow: { name: 'Widow Carrow', color: '#2d2d3a', skin: '#ddb594', hair: '#6a6a6a', desc: 'a sharp-eyed widow in black, basket on her arm' },
  ansel: { name: 'Old Ansel', color: '#3f5a6d', skin: '#b98a64', hair: '#e8e8e8', desc: 'a ruined old ferryman in an oilskin, staring at the water' },
  brin: { name: 'Gate-hand Brin', color: '#8a5a3a', skin: '#e0b48c', hair: '#c9a227', desc: 'a nervous teenage gate guard in mail too big for him, leaning on a spear' },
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
  bellglow: [160, 160, 'a faint ring of pale light on the floor in front of a great bell'],
};
const UI_ICONS = { pause: 'II', play: '▶', speed: '»', highlight: '◎', journal: '☰', inventory: '▣', map: '✦', menu: '⚙', all: '◈', log: '≡', sheet: '☺', close: '✕' };
const CLASS_COLOR = { vanguard: '#b5533c', shade: '#7a5ea8', chanter: '#c9a227', mender: '#4d8fcf' };

export function requiredAssets() {
  const out = [];
  const add = a => out.push({ frames: 1, anchor: [0.5, 0.5], status: 'placeholder', ...a });
  // backgrounds
  for (const area of Object.values(AREAS)) area.chunks.forEach((c, i) => add({
    id: c.asset, type: 'background', file: `assets/bg/${area.id}.${i}.png`, w: 1536, h: 1024, anchor: [0, 0], priority: 1, area: area.id, chunk: i,
    desc: `${area.name}, background ${i + 1} of ${area.chunks.length}. ${area.blurb}`,
  }));
  add({ id: 'ui.worldmap', type: 'background', file: 'assets/ui/worldmap.png', w: 1536, h: 1024, anchor: [0, 0], priority: 2, desc: 'Hand-inked parchment map of the Brinemoor Reach: a walled coastal town in the west, a wide fen crossed by one causeway and a river with a bridge, a half-sunken foundry in the east.' });
  add({ id: 'ui.title', type: 'background', file: 'assets/ui/title.png', w: 1536, h: 1024, anchor: [0, 0], priority: 2, desc: 'Title art: a great cracked bell hanging in a ruined tower above a fog-drowned marsh at dusk, one lantern lit far below.' });
  // party sprites: armor weight x weapon type
  for (const [look, L] of Object.entries(LOOKS)) for (const combo of L.combos) {
    const [weight, wtype] = combo.split('.');
    add({ id: `pc.${look}.${combo}`, type: 'sprite', file: `assets/sprites/pc_${look}_${weight}_${wtype}.png`, w: 256, h: 320, anchor: [0.5, 0.94], scale: 0.3,
      priority: combo === L.combos[0] || (look === 'odo' && weight === 'heavy') ? 1 : 3, look, weight, wtype,
      desc: `${L.name}: ${L.desc}. Wearing ${WEIGHT_DESC[weight]}, carrying ${WTYPE_DESC[wtype]}.` });
  }
  for (const [look, L] of Object.entries(LOOKS)) add({ id: `port.${look}`, type: 'portrait', file: `assets/portraits/${look}.png`, w: 256, h: 256, priority: 1, look, desc: `Portrait of ${L.name}: ${L.desc}.` });
  for (const [id, N] of Object.entries(NPCS)) {
    add({ id: `npc.${id}`, type: 'sprite', file: `assets/sprites/npc_${id}.png`, w: 256, h: 320, anchor: [0.5, 0.94], scale: 0.3, priority: 2, npc: id, desc: `${N.name}: ${N.desc}.` });
    add({ id: `port.${id}`, type: 'portrait', file: `assets/portraits/${id}.png`, w: 256, h: 256, priority: 2, npc: id, desc: `Portrait of ${N.name}: ${N.desc}.` });
  }
  for (const id of ['hesk', 'tam', 'cantor']) add({ id: `port.${id}`, type: 'portrait', file: `assets/portraits/${id}.png`, w: 256, h: 256, priority: 2, enemy: id, desc: `Portrait of ${ENEMIES[id].name}: ${ENEMY_ART[id].desc}.` });
  add({ id: 'port.narrator', type: 'portrait', file: 'assets/portraits/narrator.png', w: 256, h: 256, priority: 3, desc: 'An emblem: a cracked bronze bell on dark slate.' });
  for (const [id, E] of Object.entries(ENEMY_ART)) add({ id: `en.${id}`, type: 'sprite', file: `assets/sprites/en_${id}.png`, w: E.size[0], h: E.size[1], anchor: [0.5, 0.94], scale: 0.3, priority: ENEMIES[id].boss ? 1 : 2, enemy: id, desc: E.desc });
  for (const [id, [w, h, desc]] of Object.entries(PROP_ART)) add({ id: `prop.${id}`, type: 'prop', file: `assets/props/${id}.png`, w, h, anchor: [0.5, 0.9], scale: 0.4, priority: 3, prop: id, desc });
  for (const w of ['light', 'medium', 'heavy']) add({ id: `doll.${w}`, type: 'doll', file: `assets/ui/doll_${w}.png`, w: 512, h: 768, priority: 3, weight: w, desc: `Inventory paper-doll figure, front view, neutral standing pose, wearing ${WEIGHT_DESC[w]}. Muted, slightly desaturated so item icons read on top.` });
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
