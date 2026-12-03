# ART_REVISIONS.md: the thirteen revisions, and how to pick them up cold

Kevin's instruction (3 Dec 2026): "Implement every single revision with top tier quality, as if from a seriously legit
gaming studio. Use an implementation plan, since my Fable credits will run out, and ChatGPT will need to reset its image
generating abilities."

The revisions come from the art direction review (https://claude.ai/artifact/GvgfbndnELD7gu72Pgwkhv). This file is the
plan and the ledger. **Whoever works on this next: read the Status table, do the first row that is not `done`, update the
row, commit, push.** Do not ask Kevin design questions; decide and log in DECISIONS.md. The rules in CLAUDE.md all apply
(tests before every commit, `node tools/gen-sw-files.mjs` after shipped files change, commit trailers, no D&D names).

## How the work is split

- **Code phases (A to D)** need no new paintings. They can be done in any session with the repo.
- **Paint phases (E1 to E8)** need Kevin's ChatGPT tab on the Mac mini (see "Running the painter" below). ChatGPT caps
  images per window of a few hours; when it says "try again at HH:MM", write that time in the Status table and go on
  with code work, or schedule a check-in for that time and stop.
- Every phase ends the same way: `npm test`, the relevant scratch check, a full `npm run play` on a snapshot with
  **no surprises and no console errors**, look at the screenshots, commit, push, confirm the live build id with curl.

## Status

| # | Revision | Phase | State | Notes |
| --- | --- | --- | --- | --- |
| 1 | Ground the sprites | A | done (see git log, 3 Dec) | lit from upper left per area (`mood.light/shade/ground/sun`), own-shape shadow, ground colour at the feet. Rim not touched. |
| 2 | Correct the scale | A | done | `ACTOR_SCALE = 0.82` in render.js |
| 3 | Spread the party | A | done | `formation()` slots widened to a loose diamond |
| 5 | Replace the black | B | done | walls of seen ground are seen; remembered ground dimmed; unknown ground is a ghost of the painting under moving mist; sight 10 to 12. Room-by-room reveal NOT built (not needed once walls showed); add only if Kevin still sees voids. |
| 11 | Quieter labels and markers | C | done | small-caps plates, bell marker, paper toasts, bronze/bone rings. The bell now marks the quest on the small map and the map of the Reach too. |
| 13 | Brinemoor's east edge | C | done: no change | the review was wrong: that strip is the painted town wall, so it is right that it blocks |
| 7 | Re-skin the interface (code) | D | done | oak/bronze palette, Crimson Pro + Cormorant SC bundled (assets/fonts, OFL), tooled panel lines, paper toasts. Top-right icons and Pause art still the old glyphs. Health stayed sage green, not wax red (DECISIONS 95). |
| 10 | Wordmark | E1 | done (3 Dec) | on the title screen. The crack in the A kept a thread of key colour: the importer now clears key-coloured pockets inside a cut-out. App icons left as the bell (a word does not read at 60 px). |
| 7b | Interface textures | E2 | done (3 Dec) | oak on panels and windows, vellum on the dialogue sheet and toasts, the frame nine-sliced round windows and maps. Tiles are made seamless at import (DECISIONS 97). `ui.btn`, `ui.divider`, `ui.plaque` not painted on purpose. |
| 8 | Full-size story plates | E3 | done (3 Dec) | 12 plates; slide text set in the text face (DECISIONS 99) |
| 9 | Class and hero art | E4 | done (3 Dec) | 4 class plates, 4 more hero faces (six in all, two bodies: DECISIONS 102) |
| 12 | Portraits at 512 px | E5 | done (3 Dec), no repaint | re-imported from the originals at 512 (DECISIONS 103) |
| 6 | Give dungeons walls | E6 | done (3 Dec) | Foundry x2, Undercroft, Deep repainted with walls and landmarks; collision re-checked (DECISIONS 104) |
| 4 | Backgrounds at double size | E7 | doing: Brinemoor done; quarters for the other nine pictures are being painted (3 Dec, 08:20 PT) | `tools/stitch.mjs` (DECISIONS 105) |

### Next action for whoever opens this

Only E7 is open. Brinemoor is at double size. For each of `bg.fenward.0`, `bg.fenward.1`, `bg.reedmere.0`, `bg.orchard.0`,
`bg.shore.0`, `bg.foundry.0`, `bg.foundry.1`, `bg.undercroft.0`, `bg.deep.0`: the four source quarters `q.<id>.<n>.png` are in
the Mac folder and the repaints arrive there as `q2.<id>.<n>.png`. Stage the four `q2` files, copy them to `art/raw8/`, make
`art/raw8/<id>.png` from the shipped picture if it is not there (`sharp('assets/bg/<name>.webp').png()`; do this BEFORE joining,
and only from a 1536-wide picture), then `node tools/stitch.mjs join <id> art/raw8/<id>.png art/raw8 --qc art/qc8`. It refuses
a quarter that moved. Do both halves of the Fenward and of the Foundry in the same commit so a join never has one sharp side.
Then `node tools/gen-sw-files.mjs`, tests, `npm run play`, commit, push. If a quarter is missing, queue it again:
`node tools/stitch.mjs cut <id> ...` prints the jobs.

State is one of `todo`, `doing`, `done (build id)`, `blocked: why`.

## Phase A: characters belong to the ground (revisions 1, 2, 3)

Files: `src/engine/render.js` (drawActor, sprite, shadow), `src/game/area.js` (`formation`), `src/game/game.js`
(follow distances), `src/data/music.js` or the area `mood` (tint and shadow per mood), `src/engine/assets.js`.

1. **Scale.** One constant `ACTOR_SCALE` in render (start 0.8) applied to every actor, NPC and extra sprite, their rings,
   labels, bubbles and float text offsets. Bosses keep their relative size. Indoors and outdoors use the same value
   unless it looks wrong in the Foundry; if so make it a `mood` field. Tap targets (`pick` slop) must NOT shrink.
2. **Spacing.** `formation()` spacing from ~1 cell to ~1.4; idle party settles into a loose arc behind the lead, never
   on the same cell row within 20 px; followers stop a step short. Check doorways and the Stiltwick pier still pass
   (`tests/lapse`, `tests/life`).
3. **Shaped shadow.** Replace the ellipse under posed sprites with the sprite's own frame drawn black, alpha ~0.28,
   squashed to ~35% height and sheared toward the lower right (light is upper left in every painting), blurred once into
   a cached canvas per sprite frame. Keep the ellipse for sprites without poses and when `prefers-reduced-motion` asks
   for less work on slow phones (measure: frame time must stay under 16 ms at 844x390 with 8 actors).
4. **Tint.** Each `mood` gets `actorTint` (rgba multiply) and `actorRim` (warm or cold edge colour). Apply with a cached
   tinted copy per sprite sheet per mood, not per frame per draw. Fenward: cool green-grey; Foundry: brass-warm dark;
   Deep: near monochrome blue. Subtle: the test is that portraits and sprites still match.
5. **Rim.** The painted dark rim stays in the files; soften it at import time only if it still reads as a sticker after
   3 and 4. Do not re-import 71 sheets unless needed.
6. **Ground bounce.** Bottom 18% of each sprite takes a low-alpha gradient of the ground colour under its feet (sample
   the chunk at the feet, cache per cell).

Acceptance: `tools/scratch/groundcheck.mjs` (write it) screenshots the party in Brinemoor, Fenward, Foundry, Deep at
zoom 1 and 1.6; figures stand no taller than a cottage door plus lintel; four party members are separately visible;
shadows fall lower right and match the trees'. Compare before/after side by side and keep both images in
`tools/scratch/logs/`.

## Phase B: replace the black (revision 5)

Files: `src/engine/render.js` (`updateFog`, fog draw), `src/game/area.js` (`updateFog`, visibility), area data.

1. **Unknown ground** is not black: draw the painting through a heavy treatment (cached per chunk: downscale to 1/8,
   desaturate to 15%, darken to ~22%, tint with `mood.fog`) and lay slow drifting mist over it. No detail is readable,
   so nothing is spoiled, but the screen is never a void.
2. **Remembered ground** (explored, not in sight) is the painting at ~55% brightness and 60% saturation. Actors there
   are hidden as now.
3. **Soft edge** between the three states stays a blurred mask (the existing fog canvas, scaled up with smoothing).
4. **Rooms.** Indoors (`def.indoor: true` on foundry, undercroft, deep) entering a room reveals the whole room: add
   `rooms: [[x,y,w,h], ...]` per indoor area (derive from the layout strings by flood fill between door cells; write
   `tools/rooms.mjs` to print them, paste into data) and mark all cells of the room explored+visible while any party
   member is inside. Sight radius outdoors +2 cells.
5. Map panel (`drawMini`) uses the same three states.

Acceptance: in `26-hall`, `34-cantor`, `51-undercroft` playthrough shots, pure black covers under 10% of the screen;
`tests/content` reachability and the `fuzz` test still pass; no enemy is visible in unknown ground.

## Phase C: small things (revisions 11, 13)

- Labels: small-caps serif, 10.5 px, on a soft dark plate with 3 px radius; enemies in the plate's red, people in bone.
- Quest marker: a small hanging bell drawn in bronze (canvas path, no asset), swinging 4 degrees; same shape on the map.
- Toasts: slips of paper (vellum colour, dark ink, slight rotation alternating +/-0.6 deg); combat warnings stay red.
- Selection rings: bronze `#d2a84e` for selected, bone `#e8dcc0` for party unselected, wax red for enemies. Health
  frames on portraits: wax red bar on dark, no green border. (Shared with phase D.)
- Brinemoor east edge: open columns 45 and 46 where the painting shows grass, keep column 47 closed; check hens, entries
  and the east exit still work (`tests/life`, `tests/content`).

## Phase D: interface re-skin, code part (revision 7)

Files: `styles.css`, `src/ui/*.js`, `index.html`, `assets/fonts/`.

- **Type.** Bundle two open-licence fonts as woff2 in `assets/fonts/` (they must be added to `sw-files.js` by the
  generator): a text serif for body and dialogue (EB Garamond or Crimson Pro, SIL OFL) and keep a clean sans only for
  numbers in stat tables. If the workspace cannot download fonts (network allowlist: npm works, try the
  `@fontsource/eb-garamond` package and copy the woff2 out of `node_modules`), fall back to Georgia everywhere and log it.
- **Materials as CSS first.** Variables: `--oak #1c1611`, `--oak2 #2a2018`, `--bronze #d2a84e`, `--bronze-dk #8a6a2a`,
  `--vellum #e9dfc3`, `--ink #1d1a12`, `--wax #9c2f2a`, `--bone #e8dcc0`. Panels: oak with a 1 px bronze inner line and
  corner notches (CSS `border-image` once E2 delivers a frame; until then a double border). Dialogue box and log on
  vellum with dark ink. Buttons: bronze face for primary, oak for secondary, pressed state darker, 44 px minimum.
- **HUD.** Portrait frames bronze, health as a wax-red bar under the face, selected = brighter bronze ring. Top-right
  icon buttons redrawn as inline SVG in the same line weight (book, satchel, map, cog). Pause as an engraved plaque.
- **Panels.** Inventory, Character, Journal, Map, System tabs as ledger tabs. Tables keep sans numerals.
- Every screen must be checked at 667x375, 844x390, 932x430 and in portrait refusal state. Write
  `tools/scratch/uicheck.mjs` to screenshot title, creation x3, HUD, dialogue, each panel, guide, defeat, slide.

Acceptance: no system-ui text remains outside numerals; contrast of body text on its ground at least 7:1; nothing
overlaps at the three sizes; playthrough bot still finds every button (it matches on text, so do not rename labels).

## Phase E: paintings

Read ART_PASS.md first: it has the worker, the folder, the import tool and what went wrong last time.
All prompts go through `tools/art-style.mjs` so the style block is identical. Add a `T.<kind>` template for each new
kind below and a flag to `tools/art-jobs.mjs`; never paste one-off prompts.

- **E1 Wordmark (1).** `ui.wordmark`: BELLFALL as an engraved bell-bronze logotype on flat magenta, wide tracking, the
  A or the second L formed by a cracked bell silhouette; no other text. Import as a cut-out; use on title, chapter
  cards, icon regeneration (`assets/app/*`). Keep the Georgia text as the fallback when the image is missing.
- **E2 Interface textures (6).** `ui.frame` (9-slice bronze-and-oak frame, 384 square, flat magenta centre),
  `ui.vellum` (tileable 512), `ui.oak` (tileable 512), `ui.btn` (sheet: primary, secondary, pressed, disabled),
  `ui.divider` (engraved rule), `ui.plaque` (Pause). Tileables must be checked by tiling 3x3 before import.
- **E3 Story plates (14).** Full-bleed 1536x1024, lower third kept dark and quiet for text: chapter 1, 2, 3 cards; the
  nine existing slide subjects repainted wide (`slide.*` in the manifest lists them); the text-only slides
  (Gallows Bridge, Small Things, and any other found by `grep -n "slide" src/data/endings.js`) get their own; one
  defeat plate. Code: slides become full-screen with a 20 s slow pan and text on a gradient over the lower third.
- **E4 Class and hero art (10).** Four half-length class plates (`ui.class.vanguard|shade|chanter|mender`, 512x640);
  four more hero faces (`port.hero_c..f`, two men two women, varied ages and complexions) and for each the matching
  sprite sheets are NOT repainted: hero sprites stay shared per body type, only the face differs. Log that.
- **E5 Portraits at 512 (26).** Attach the existing 256 portrait, ask for the same picture at higher detail, same
  crop, same light. Reject any that changes the face (view old and new side by side); a changed face is worse than a
  soft one.
- **E6 Dungeon repaint (4 chunks).** First redesign the layout references (`npm run assets` writes `art/layout/`):
  walls drawn 2 to 3 cells tall on the north and west sides of every room, one landmark per room (the great mould, the
  quench pool with a fallen bell, the choir stalls, the name-wall, the last stair). Collision does not change: walls
  are painted INTO cells that are already closed. Add occluders for wall tops so the party walks behind the south
  walls. Paint, `tools/walkcheck.mjs`, fix `clutter`/`open`, `tools/seam-blend.mjs` on the two Foundry chunks.
- **E7 Double-size backgrounds (10 chunks).** For each chunk: cut the current painting into four overlapping quarters
  (64 px overlap), attach a quarter, ask for the same picture at twice the detail with nothing moved, receive
  1536x1024, stitch four into 3072x2048 with feathered overlaps (`tools/seam-blend.mjs` logic, new `tools/stitch.mjs`).
  The renderer already maps any image width onto 1536 world px per chunk (`k = im.naturalWidth / cw`), so no engine
  change. Reject and redo any quarter where a door, path or prop has moved more than 4 px (difference image against the
  2x upscale of the original). Budget: ~1.2 MB per chunk as WebP q82; total download grows ~10 MB. Do E6 first so the
  dungeons are only painted at double size once.

### Running the painter (as it went on 3 Dec, second session)

- A fresh chatgpt.com tab already had the folder permission (`queryPermission` said granted), so nobody had to press Allow.
- The page's CSP blocks `eval` and blob scripts, so the worker cannot be loaded from a file: it is pasted with the
  JavaScript tool. Jobs, though, need not be pasted: write them as JSON into the art folder's `_driver/` with
  `device_commit_files` and call `window.__bf.load('jobs.x.json')` (add that one-line `B.load` when pasting the worker; it
  reads `_driver/<name>` through the folder handle). Reference pictures go into the folder the same way and are named in
  `attachSaved`.
- Never let a job's id be an existing file's name unless you mean to replace it: the worker overwrites. Repaints were
  saved as `v2.`/`v3.`/`v4.<id>` and quarters as `q2.<id>.<n>`, then renamed on the way into `art/raw*/`.
- A JavaScript call that waits longer than about 40 s times out; poll in shorter waits.
- Pictures took 30 to 100 s each and 50-odd were made in forty minutes without meeting a limit.

### Running the painter (first notes)

1. Kevin's Mac mini must be on with Chrome open and the Claude extension connected; the Claude desktop app must be open
   for the folder bridge (`/Users/kevin/Downloads/Bellfall-art`).
2. Open chatgpt.com in a tab, paste `tools/art-worker.js` with the JavaScript tool, load the folder handle from
   IndexedDB `bellfall-art` / `kv` / `dir`, inject an "Allow Bellfall-art folder" button and click it. **Chrome then
   asks Kevin to allow editing the folder; only he may press Allow.** Tell him in one line and wait.
3. `node tools/art-jobs.mjs --<flag>` prints the jobs; send them compactly (shared prompt head/tail once), `B.add`,
   `B.resume()`. About 50 to 60 s per image. Schedule a check-in instead of idling.
4. When done: `device_stage_files` the new PNGs, copy to `art/raw6/` (and so on), `node tools/import-art.mjs --all
   art/raw6 --qc art/qc6`, LOOK at every QC image, then placeholders, sw-files, tests, play, commit, push.
5. If the worker halts on the image limit, record the reset time in the Status table and stop painting.

## Order, and why

A, B, C, D first: they cost no image allowance and change every screenshot. Then E1 and E2 (seven images finish the
interface). Then E3, E4 (story and first impressions). Then E6 before E7 (never paint a dungeon twice). E5 last: the
smallest visible gain per image.

## If credits run out mid-phase

Commit what passes tests even if the phase is not finished, set the row to `doing` with one line on what is left, and
push. A half-applied visual change must be behind its constant (for example `ACTOR_SCALE = 1`) so the live game never
looks half-done.
