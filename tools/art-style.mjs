// The one place the look of Bellfall's art is written down as prompt text. ART_PLAN.md (tools/gen-art-plan.mjs) and the
// in-page ChatGPT queue (tools/art-jobs.mjs --page) are both generated from this file, so they cannot drift apart.
// T[kind](description, w, h, extra) returns the full request for one image, without the "Generate an image." lead-in.
export const PAGES = 'https://kcollins003.github.io/Bellfall/';
export const BASE = 'Hand-painted late-1990s isometric CRPG look, gouache and oil texture, soft edges, muted marsh palette (reed green #55703f, mud #5e4d38, pewter #84868d, cold teal water #2c5870, bell-bronze #d2a84e, lantern amber accents), overcast light from the upper left';
export const CAM = ', soft shadows falling to the lower right, three-quarter top-down view (camera about 55 degrees above the horizon, orthographic, no vanishing point)';
export const END = '. No text, no watermark, no border.';
export const ALPHA = 'Fully transparent background (PNG with alpha); if that is not possible, a perfectly flat pure magenta #ff00ff background with no gradient.';
export const SAME = 'Same character as the earlier images in this conversation: same face, hair, build and colours. ';
export const SAME_GEAR = 'Same character as the earlier images in this conversation: same face, hair, build and colours; only the armour and weapon change. ';
/** The last four poses of a sheet, by who it is. The first five are always: standing, then a four-pose walk. Order matters: src/data/poses.js reads frames by number. */
export const POSES = {
  fighter: ['attack wind-up: weapon drawn back, weight on the back foot', 'attack: weapon at full reach in front of the body, lunging forward', 'using a skill: free hand thrust up, head raised, mouth open in a shout', 'knocked down: lying on the ground on one side, weapon beside them'],
  parley: ['attack wind-up: weapon drawn back, weight on the back foot', 'attack: weapon at full reach in front of the body, lunging forward', 'talking, one hand open in a gesture', 'knocked down: lying on the ground on one side, weapon beside them'],   // townsfolk who may also be fought (src/data/poses.js FIGHTING_FOLK)
  folk: ['talking, one hand open in a gesture', 'startled, leaning back with both hands raised', 'busy with their work, looking down at their hands', 'a small bow of greeting'],
  creature: ['about to strike: drawn back, coiled', 'striking: lunging forward at full reach', 'its special attack: reared up, at its most threatening', 'defeated: collapsed on the ground'],
  animal: ['sitting', 'lying curled up asleep', 'startled, leaping back', 'head down, eating from the ground'],
};
/**
 * A second sheet: the same character seen from behind, then (for those who fight) four more things they do. Frames 9-17 in
 * src/data/poses.js. The party drink and kneel; enemies make a threat and stagger; townsfolk only need their backs.
 */
const BACK = { person: ['standing, seen from behind: back to the viewer, turned slightly to the right', 'walking away from the viewer, seen from behind, left foot forward', 'walking away, seen from behind, feet passing under the body', 'walking away, seen from behind, right foot forward', 'walking away, seen from behind, feet passing again'],
  beast: ['standing, seen from behind: back to the viewer, turned slightly to the right', 'moving away from the viewer, seen from behind, first step', 'moving away, seen from behind, legs passing under the body', 'moving away, seen from behind, second step', 'moving away, seen from behind, legs passing again'] };
export const POSES2 = {
  fighter: [...BACK.person, 'seen from the front: flinching from a blow, shoulders hunched, head turned aside', 'seen from the front: drinking from a small glass flask, head tilted back', 'seen from the front: kneeling on one knee, reaching down to the ground with one hand', 'seen from the front: braced on guard, weapon and free arm raised to block'],
  creature: [...BACK.beast, 'seen from the front: recoiling from a blow, flinching back', 'seen from the front: a threat display, drawn up to its full height, gathering itself to unleash something terrible', 'seen from the front: staggered and dazed, sagging, off balance', 'seen from the front: braced and wary, guarding itself'],
  folk: BACK.person,
};
/** Things with no back to speak of (blobs, wisps, a worm, a shape of darkness, a queen sunk in the mud) and the four animals, which are painted side-on: one sheet is all they get. */
const NO_SECOND = /^(en\.(hushling|leech|wisp|echo|quietling|deepwisp|still|bogmother)|amb\.(dog|hen|cat|heron))$/;
const WALK = { person: ['standing idle', 'walking, left foot forward', 'walking, feet passing under the body', 'walking, right foot forward', 'walking, feet passing again'], beast: ['standing', 'walking, first step', 'walking, legs passing under the body', 'walking, second step', 'walking, legs passing again'] };
const few = n => (n < 9 ? ` There are only ${n}: fill the first ${n} cells in reading order and leave the remaining ${9 - n === 1 ? 'cell' : 9 - n + ' cells'} as empty magenta.` : '');
const numbered = a => a.map((b, i) => `(${i + 1}) ${b}`).join('; ');
export const T = {
  // nine poses of one character in one picture: what every party member, townsperson, enemy and animal is made from (tools/pose-cut.mjs cuts it up)
  poses: (d, kind = 'fighter') => {
    const beast = kind === 'animal' || kind === 'creature', list = [...(beast ? WALK.beast : WALK.person), ...POSES[kind]];
    return `${d} ${BASE}${CAM}. A sprite sheet for a game: nine poses of this one ${kind === 'animal' ? 'animal' : kind === 'creature' ? 'creature' : 'person'} in a strict 3x3 grid on a flat pure magenta #ff00ff background, wide magenta gaps between the cells. Every pose shows the whole body at exactly the same scale, on the same baseline inside its cell, ${kind === 'animal' ? 'seen from the side and slightly from above, facing right' : 'facing the viewer and turned slightly to the right'}, with the same lighting, the same ${kind === 'animal' ? 'markings' : 'clothes and gear'}, and a thin dark rim around the silhouette. Poses, left to right, top to bottom: ${list.map((p, i) => `(${i + 1}) ${p}`).join('; ')}. No ground, no cast shadows, no text, no numbers, no labels.`;
  },
  // the second sheet of a character: sent with the first sheet attached, so the painter matches it instead of inventing them again
  poses2: (d, kind = 'fighter') => {
    const list = POSES2[kind], what = kind === 'creature' ? 'creature' : 'person', n = list.length;
    return `The attached image is the first sprite sheet of a game character. Paint a second sheet of the same character: the same ${what} with the same face, hair, build, clothes, gear and colours, in the same painting style, at the same scale and with the same lighting as in the attached sheet. ${d} ${BASE}${CAM}. A sprite sheet for a game: ${n === 9 ? 'nine' : n} more poses of this one ${what} in a strict 3x3 grid on a flat pure magenta #ff00ff background, wide magenta gaps between the cells.${few(n)} Every pose shows the whole body at exactly the same scale, on the same baseline inside its cell, with a thin dark rim around the silhouette. Poses, left to right, top to bottom: ${numbered(list)}. No ground, no cast shadows, no text, no numbers, no labels.`;
  },
  sprite: (d, w, h) => `${d} ${BASE}${CAM}${END} One full-body figure, facing the viewer and turned slightly to the right, standing, feet near the bottom edge, whole figure in frame with a little margin. Thin dark rim around the silhouette so it reads on any ground. ${ALPHA} No ground, no cast shadow. Square image; it will be trimmed and scaled to ${w}x${h}.`,
  portrait: d => `${d} ${BASE}${END} Head-and-shoulders portrait at eye level, three-quarter face, the face large in the frame, plain dark vignette background, square, painterly.`,
  prop: (d, w, h) => `Game prop: ${d}. ${BASE}${CAM}${END} A single object seen from that three-quarter top-down angle, centred, whole object in frame with a little margin, thin dark rim around the silhouette. ${ALPHA} No ground, no cast shadow. Square image; it will be trimmed and scaled to ${w}x${h}.`,
  doll: d => `${d} ${BASE}${END} Full-body front view, plain dark slate background, tall portrait image (2:3), arms slightly away from the body, slightly desaturated, the figure centred with a little margin.`,
  app: d => `${d} ${BASE}. Square app icon, bold and simple, the picture fills the whole frame edge to edge, no rounded corners, no transparency, no text.`,
  title: d => `${d} ${BASE}${END} Landscape 3:2 (1536x1024), the whole frame filled. Keep the left third dark and calm, because the game's menu is drawn there; put the tower and bell in the right half.`,
  plan: (d, w, h) => `Repaint the attached plan as a finished illustration and keep its layout exactly: every marked place, road, river and lake stays where the plan puts it. ${d} Aged parchment, sepia ink line work with muted watercolour washes in the palette reed green #55703f, cold teal #2c5870 and bell-bronze #d2a84e. No lettering, no labels, no compass text, no border. The plan is a very wide ${w}x${h} image: keep that wide shape if you can; if you must use 3:2, add plain parchment above and below instead of stretching or cropping the plan.`,
  bg: (d, w, h, seam) => `Repaint the attached top-down game map as a finished, richly detailed background for an isometric fantasy RPG. The attached image is a flat colour-coded plan: keep its layout exactly. Every building, roof, tree, wall, rock, crate, path, plaza, bridge, dock, pool and shoreline stays in the same position, with the same size and outline, because the game's walking and collision map is built on this plan. Same framing, nothing cropped, nothing added, removed or moved. Scene: ${d} ${BASE}${CAM}. Turn the flat shapes into believable painted places with weathered, mossy, water-stained surfaces and soft contact shadows. No people, no creatures, no text, no labels, no grid, no interface, no border. Landscape 3:2, ${w}x${h}.${seam ? ' The second attached image is the finished painting of the neighbouring map section that sits directly ' + seam + '. Continue it seamlessly: same palette, light and brushwork, and make water, paths, walls and banks meet across that shared edge.' : ''}`,
  // Several of one kind in one picture, to save generations when the service slows down (ids per sheet: tools/art-sheets-more.json).
  // Portraits of people who only talk; props; the three paper dolls. A character who also has a pose sheet in the same
  // conversation still gets a portrait of their own there, so the face matches.
  portSheet: briefs => `A sheet of ${briefs.length} separate square character portraits laid out in a strict 3x3 grid on a flat pure magenta #ff00ff background. Every square is exactly the same size, evenly spaced, with a wide magenta gap between squares and around the outside.${few(briefs.length)} Each square is a full-bleed painted head-and-shoulders portrait of a different person at eye level, three-quarter face, the face large in its square, on a plain dark vignette background, with no frame and no border. ${BASE}. The portraits, left to right, top to bottom: ${numbered(briefs)}. No text, letters or numbers anywhere in the image.`,
  propSheet: briefs => `A sheet of ${briefs.length} separate game props laid out in a strict 3x3 grid on a flat pure magenta #ff00ff background, with wide magenta gaps between them.${few(briefs.length)} Each prop is a single object, centred in its cell with clear magenta all around it, the whole object in view, drawn with a thin dark rim around its silhouette, all at a similar size. ${BASE}${CAM}. No ground, no cast shadows. The props, left to right, top to bottom: ${numbered(briefs)}. No text, letters or numbers anywhere in the image.`,
  dollSheet: wear => `Three tall panels side by side in a single row on a flat pure magenta #ff00ff background, with a wide magenta gap between the panels and around the outside. Every panel is exactly the same size, twice as tall as it is wide. Each panel shows the same lean adult adventurer, full body, front view, standing in a neutral pose with the arms slightly away from the body, on a plain dark slate background, slightly desaturated, the figure filling the height of its panel with a little margin. ${BASE}. The three panels differ only in what is worn: ${numbered(wear)}. Wide landscape image. No text, letters or numbers anywhere in the image.`,
  // nine icons a picture; family is one sentence about the set's colours, or 'GLYPHS' for flat interface symbols
  sheet: (briefs, family) => {
    const n = briefs.length, rest = 9 - n;
    return `A sheet of ${n} separate square game icons laid out in a strict 3x3 grid on a flat pure magenta #ff00ff background. Every square is exactly the same size, evenly spaced, with a wide magenta gap between neighbours and a magenta margin around the whole sheet; nothing touches or crosses a gap.`
      + (rest ? ` There are only ${n} icons: fill the first ${n} cells in reading order and leave the remaining ${rest === 1 ? 'cell' : rest + ' cells'} as empty magenta.` : '')
      + (family === 'GLYPHS' ? ' These are interface glyphs, not paintings: each is one flat, solid pale-bronze (#d9c08a) symbol made of thick simple shapes, drawn directly on the magenta with no square, tile or shadow behind it, centred in its grid cell.'
        : ` Each square is a small full-bleed painting: one bold emblem, large and centred, on a dark slate vignette, readable at 48 pixels, strong silhouette, limited palette, no frame, no border, no rounded corners. ${family} Hand-painted look, gouache and oil texture, muted palette of bell-bronze #d2a84e, pewter #84868d, cold teal #2c5870 and reed green #55703f.`)
      + ' The icons, left to right, top to bottom: ' + briefs.map((b, i) => `(${i + 1}) ${b}`).join('; ') + '. No text, letters or numbers anywhere in the image.';
  },
};
const LIGHT = { brinemoor: 'Grey daylight.', fenward: 'Colder, greener light than the town.', foundry: 'Lit by a faint bronze glow and blue water-light.' };
/** Underground rooms have walls (ART_REVISIONS.md, E6). The plan draws them in cells nobody can enter; this says what they are, and names one thing to remember each room by, always on a wall or in a pool so the floor stays as walkable as the plan says. */
export const WALLS = 'This place is underground and its rooms have walls. On the plan, the dark grey bands of coursed stone along the upper side of each room are its north walls: paint them as standing masonry wall faces two to three paces high, seen from the front and slightly above, exactly as wide and as tall as drawn, with arches, niches, sconces, stains and hanging chains. The narrow lighter strips along the other three sides of each room are the tops of its walls seen from above: paint them as thick wall-tops. Everything outside the walls is solid dark rock in deep shadow, never water or open ground. Keep every floor tile area exactly as large as on the plan.';
const LANDMARK = {
  'bg.foundry.0': 'Things to remember the rooms by, painted on the north walls or in the pools and never on the open floor: behind the great cracked bell at the top, a wall of cast bronze tally-plates with no readable writing; along the north wall of the wide lower gallery, a row of cold furnace mouths with soot above them; the long pool in that gallery has drowned casting ladles in it.',
  'bg.foundry.1': "Things to remember the rooms by, painted on the north walls or in the pool and never on the open floor: the open doorway in the middle of the north wall of the big casting floor at the top stays an open passage of bare floor, exactly as wide as on the plan, with nothing standing in it; set into that north wall to the left of the doorway, the great bell-mould, a huge half-dome of fired clay bound in iron, with hoist chains above it; in the pool in the middle of that floor, a fallen bronze bell lying half under the water; on the north wall of the lower hall, racks of bell-founders' tongs and hammers.",
  'bg.undercroft.0': 'Things to remember the rooms by, painted on the north walls or in the pools and never on the open floor: along the north wall of the bronze-floored hall at the top, a row of carved stone choir stalls under pointed arches; in the wide lower hall, candle niches along the north wall and pale lilies in the two pools.',
  'bg.deep.0': 'Things to remember the rooms by, painted on the north walls or in the pools and never on the open floor: the north wall of the upper hall is a name-wall, cut from end to end with thousands of small tally marks and no readable writing; in the north wall of the bronze-floored hall at the bottom, the mouth of a last broad stair going down into the dark.',
};
const SEAM = { fenward: 'to the LEFT of this one (its right edge touches this image\'s left edge)', foundry: 'ABOVE this one (its bottom edge touches this image\'s top edge)' };
/** One conversation per named character, so a portrait and every sprite of that person share a face. */
/** Prompts for the art revisions (ART_REVISIONS.md, phase E). One function so the style block is never retyped. */
export function revFor(a) {
  const d = clean(a.desc);
  if (a.type === 'plate') return `${d} ${BASE}${END} A wide story illustration for a game, landscape 3:2 (1536x1024), the whole frame filled edge to edge, seen at eye level like a painting, not from above. Keep the lower third of the picture dark, simple and quiet, because the story's words are set over it; put the subject in the upper two thirds. No people's faces in close-up.`;
  if (a.type === 'classart') return `${d} ${BASE}${END} A half-length character plate for a game's class selection screen: the figure from the hips up, turned three-quarters, filling a tall 4:5 frame, plain dark misty marsh behind with no detail, light from the upper left. Painterly, the same hand as a set of hand-painted character portraits.`;
  if (a.type === 'uitex') return `A seamless tileable texture for a game interface: ${d} ${BASE.split(',').slice(0, 2).join(',')}. Square, shot flat-on with no perspective and no vignette, the same brightness from edge to edge so it repeats without a visible seam. No objects, no text, no border.`;
  if (a.id === 'ui.wordmark') return `The single word BELLFALL as a logotype for a dark fantasy role-playing game, on a perfectly flat pure magenta #ff00ff background with no gradient. Tall, slightly condensed roman capitals with small sharp serifs, cast in worn bell-bronze with verdigris in the recesses and a soft warm highlight along the upper left edges, wide even letter-spacing, one straight line. A fine crack runs down through the middle A, like the crack in a bell. Spelled exactly B E L L F A L L, eight letters. Nothing else in the image: no other words, no tagline, no bell picture, no frame, no shadow on the background.`;
  if (a.id === 'ui.frame') return `A square ornamental frame for a game interface panel, seen flat-on, on a perfectly flat pure magenta #ff00ff background, with the whole inside of the frame also flat pure magenta. The frame is thin (about one sixteenth of the image width on each side): dark oiled oak bound with a narrow band of worn bell-bronze, small plain riveted bronze corner plates, the four sides identical and perfectly straight so the frame can be stretched. ${BASE.split(',').slice(0, 2).join(',')}, lit from the upper left. No text, no pictures, no curls.`;
  return null;
}
export const chatFor = a => { const m = /^(pc|port|npc|en)\.([a-z_0-9]+)/.exec(a.id); return m ? 'c-' + m[2] : null; };
const clean = d => (d || '').trim().replace(/^Portrait of ([^:]+): \1: /i, 'Portrait of $1: ').replace(/^Portrait of (The [^:]+): the \1: /i, 'Portrait of $1: ').replace(/^([a-z])/, c => c.toUpperCase()).replace(/([^.!?])$/, '$1.');
/** How one manifest asset is asked for: { kind, d, chat, attach?, attachSaved?, seam? }, or null (icons go out as sheets, the two small app icons are downscales). */
export function request(a) {
  const d = clean(a.desc);
  let m = /^bg\.([a-z]+)\.(\d)$/.exec(a.id);
  if (m) { const [, area, i] = m, r = { kind: 'bg', d: d.replace(/, background \d of \d\./, '.') + (LIGHT[area] ? ' ' + LIGHT[area] : '') + (LANDMARK[a.id] ? ' ' + WALLS + ' ' + LANDMARK[a.id] : ''), chat: null, attach: [`${PAGES}art/layout/${a.id}.clean.png`] }; if (i !== '0' && SEAM[area]) { r.seam = SEAM[area]; r.attachSaved = [`bg.${area}.0`]; } return r; }
  if (a.id === 'ui.worldmap') return { kind: 'plan', d, chat: null, attach: [PAGES + a.file] };
  if (a.id === 'ui.title') return { kind: 'title', d, chat: null };
  if (a.id === 'port.narrator') return { kind: 'app', d: 'A painterly emblem for a storyteller\'s voice: a cracked bronze bell on dark slate.', chat: null };
  if (a.type === 'app') return a.id === 'app.icon512' ? { kind: 'app', d, chat: null } : null;
  if (a.type === 'icon') return null;
  const kind = { sprite: 'sprite', portrait: 'portrait', prop: 'prop', doll: 'doll' }[a.type];
  return kind ? { kind, d: a.type === 'prop' ? d.replace(/\.$/, '').replace(/^([A-Z])/, c => c.toLowerCase()) : d, chat: chatFor(a) } : null;
}
/** Which last-four poses a sprite's sheet has. */
export const sheetKind = a => (a.id.startsWith('pc.') ? 'fighter' : a.id.startsWith('en.') ? 'creature' : /^amb\.(dog|hen|cat|heron)$/.test(a.id) ? 'animal' : /^npc\.(king|corrin|brand)$/.test(a.id) ? 'parley' : 'folk');
/** The request for a sprite's nine-pose sheet (saved as poses.<id>.png). Later sheets in a character's conversation start with SAME or SAME_GEAR. */
export const posesFor = a => 'Generate an image. ' + T.poses(clean(a.desc), sheetKind(a)).replace(/\s+/g, ' ').trim();
/** Who gets a second sheet: everyone who walks and has a back worth painting. */
export const hasSecond = a => a.type === 'sprite' && !NO_SECOND.test(a.id);
/** Which nine (or five) a sprite's second sheet holds: the party's, a fighter's without the flask, or just the back views. */
export const secondKind = a => (a.id.startsWith('pc.') ? 'fighter' : a.id.startsWith('en.') || sheetKind(a) === 'parley' ? 'creature' : 'folk');
/** The request for a sprite's second sheet (saved as poses2.<id>.png), sent in a fresh conversation with poses.<id>.png attached. */
export const poses2For = a => 'Generate an image. ' + T.poses2(clean(a.desc), secondKind(a)).replace(/\s+/g, ' ').trim();
/** The full prompt for one asset as it is sent (first picture in its conversation). */
export const promptFor = a => { const r = request(a); return r ? 'Generate an image. ' + T[r.kind](r.d, a.w, a.h, r.seam).replace(/\s+/g, ' ').trim() : null; };
