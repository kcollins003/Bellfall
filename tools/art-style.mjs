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
export const T = {
  sprite: (d, w, h) => `${d} ${BASE}${CAM}${END} One full-body figure, facing the viewer and turned slightly to the right, standing, feet near the bottom edge, whole figure in frame with a little margin. Thin dark rim around the silhouette so it reads on any ground. ${ALPHA} No ground, no cast shadow. Square image; it will be trimmed and scaled to ${w}x${h}.`,
  portrait: d => `${d} ${BASE}${END} Head-and-shoulders portrait at eye level, three-quarter face, the face large in the frame, plain dark vignette background, square, painterly.`,
  prop: (d, w, h) => `Game prop: ${d}. ${BASE}${CAM}${END} A single object seen from that three-quarter top-down angle, centred, whole object in frame with a little margin, thin dark rim around the silhouette. ${ALPHA} No ground, no cast shadow. Square image; it will be trimmed and scaled to ${w}x${h}.`,
  doll: d => `${d} ${BASE}${END} Full-body front view, plain dark slate background, tall portrait image (2:3), arms slightly away from the body, slightly desaturated, the figure centred with a little margin.`,
  app: d => `${d} ${BASE}. Square app icon, bold and simple, the picture fills the whole frame edge to edge, no rounded corners, no transparency, no text.`,
  title: d => `${d} ${BASE}${END} Landscape 3:2 (1536x1024), the whole frame filled. Keep the left third dark and calm, because the game's menu is drawn there; put the tower and bell in the right half.`,
  plan: (d, w, h) => `Repaint the attached plan as a finished illustration and keep its layout exactly: every marked place, road, river and lake stays where the plan puts it. ${d} Aged parchment, sepia ink line work with muted watercolour washes in the palette reed green #55703f, cold teal #2c5870 and bell-bronze #d2a84e. No lettering, no labels, no compass text, no border. The plan is a very wide ${w}x${h} image: keep that wide shape if you can; if you must use 3:2, add plain parchment above and below instead of stretching or cropping the plan.`,
  bg: (d, w, h, seam) => `Repaint the attached top-down game map as a finished, richly detailed background for an isometric fantasy RPG. The attached image is a flat colour-coded plan: keep its layout exactly. Every building, roof, tree, wall, rock, crate, path, plaza, bridge, dock, pool and shoreline stays in the same position, with the same size and outline, because the game's walking and collision map is built on this plan. Same framing, nothing cropped, nothing added, removed or moved. Scene: ${d} ${BASE}${CAM}. Turn the flat shapes into believable painted places with weathered, mossy, water-stained surfaces and soft contact shadows. No people, no creatures, no text, no labels, no grid, no interface, no border. Landscape 3:2, ${w}x${h}.${seam ? ' The second attached image is the finished painting of the neighbouring map section that sits directly ' + seam + '. Continue it seamlessly: same palette, light and brushwork, and make water, paths, walls and banks meet across that shared edge.' : ''}`,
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
const SEAM = { fenward: 'to the LEFT of this one (its right edge touches this image\'s left edge)', foundry: 'ABOVE this one (its bottom edge touches this image\'s top edge)' };
/** One conversation per named character, so a portrait and every sprite of that person share a face. */
export const chatFor = a => { const m = /^(pc|port|npc|en)\.([a-z_0-9]+)/.exec(a.id); return m ? 'c-' + m[2] : null; };
const clean = d => (d || '').trim().replace(/^Portrait of ([^:]+): \1: /i, 'Portrait of $1: ').replace(/^Portrait of (The [^:]+): the \1: /i, 'Portrait of $1: ').replace(/^([a-z])/, c => c.toUpperCase()).replace(/([^.!?])$/, '$1.');
/** How one manifest asset is asked for: { kind, d, chat, attach?, attachSaved?, seam? }, or null (icons go out as sheets, the two small app icons are downscales). */
export function request(a) {
  const d = clean(a.desc);
  let m = /^bg\.([a-z]+)\.(\d)$/.exec(a.id);
  if (m) { const [, area, i] = m, r = { kind: 'bg', d: d.replace(/, background \d of \d\./, '.') + (LIGHT[area] ? ' ' + LIGHT[area] : ''), chat: null, attach: [`${PAGES}art/layout/${a.id}.clean.png`] }; if (i !== '0' && SEAM[area]) { r.seam = SEAM[area]; r.attachSaved = [`bg.${area}.0`]; } return r; }
  if (a.id === 'ui.worldmap') return { kind: 'plan', d, chat: null, attach: [PAGES + a.file] };
  if (a.id === 'ui.title') return { kind: 'title', d, chat: null };
  if (a.id === 'port.narrator') return { kind: 'app', d: 'A painterly emblem for a storyteller\'s voice: a cracked bronze bell on dark slate.', chat: null };
  if (a.type === 'app') return a.id === 'app.icon512' ? { kind: 'app', d, chat: null } : null;
  if (a.type === 'icon') return null;
  const kind = { sprite: 'sprite', portrait: 'portrait', prop: 'prop', doll: 'doll' }[a.type];
  return kind ? { kind, d: a.type === 'prop' ? d.replace(/\.$/, '').replace(/^([A-Z])/, c => c.toLowerCase()) : d, chat: chatFor(a) } : null;
}
/** The full prompt for one asset as it is sent (first picture in its conversation). */
export const promptFor = a => { const r = request(a); return r ? 'Generate an image. ' + T[r.kind](r.d, a.w, a.h, r.seam).replace(/\s+/g, ' ').trim() : null; };
