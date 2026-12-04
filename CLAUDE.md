# CLAUDE.md: how to pick this project up cold

Bellfall is a static-site RPG (no backend, no build step). Plain JavaScript ES modules + Canvas 2D for the world + DOM for UI. The same rules code runs in the browser, in Node tests and in the headless simulator. Deployed by GitHub Pages straight from `main` (repo root).

## Commands
- `npm install` (dev tools only: sharp, playwright-core; the game has zero runtime dependencies)
- `npm test`: must pass before every commit
- `npm run sim [-- --enc fd_cantor --n 300 --difficulty normal,hard]`
- `npm run tune`: rewrites `src/data/tuning.js` and `TUNING.md`
- `npm run assets`: placeholders + layout references + ART_PLAN.md + `sw-files.js`
- `npm run play [-- Chanter --speed 16]`: plays the game start to finish in headless Chrome at 844x390, screenshots in `shots/` (needs Chrome; set `CHROME=/path` if not `/usr/bin/google-chrome`). Add `--browser webkit` to run it in Safari's engine (`npx playwright-core install webkit` once), `--peace` / `--keeper` for the other routes, `--port` and `--shots` to run two at once. It prints `SURPRISES` (a world map nobody asked for, an unknown modal, a fight that lapsed) at the end: treat any as a bug.
- **After changing any shipped file run `node tools/gen-sw-files.mjs`**, or installed phones keep the old cached version. It also stamps the build id into `sw.js` and `src/build.js`; never edit those two lines by hand.

## Layout
- `src/rules/`: pure, deterministic. `rules.js` (d20 math, derived stats), `world.js` (tick sim, one action per round), `ai.js` (shared AI from ability hints), `path.js`, `simulate.js`.
- `src/data/`: ALL content. classes, abilities, items, enemies, companions, quests, banter, endings, `areas/*.js`, `dialogue/*.js`, `tuning.js` (generated), `music.js` (moods), `life.js` (who and what moves in each place), `poses.js` (the order of a sprite sheet's nine poses).
- `src/game/`: `state.js` (one JSON save object), `script.js` (condition/effect mini-language), `dialogue.js`, `area.js` (area runtime, fog), `areabuild.js` (collision from data), `game.js` (controller), `life.js` (ambient life: reads the sim, never writes to it, never saved), `soundmap.js` (event → sound).
- `src/engine/`: `assets.js` (manifest loader, pose frames), `render.js`, `input.js` (touch/mouse/keyboard/gamepad → semantic events), `save.js`, `rng.js`, `audio.js` (all sound is synthesized here; no audio files), `compose.js` (the score, a bar at a time).
- `src/ui/`: `hud.js`, `panels.js`, `screens.js` (dialogue, modals, title, creation), `dom.js`.
- `tools/`: sim, tune, placeholder/layout/art-plan generators, `import-art.mjs` (+ `pose-cut.mjs`), `playthrough.mjs`, `serve.mjs`, `uicheck.mjs` (screenshots of every interface screen at phone sizes: look at them after touching `styles.css`), `groundcheck.mjs` (the party standing in each kind of place), `stitch.mjs` (double-size backgrounds from four repainted quarters), `room.mjs` (an interior's plan and painting at the scale of its people: `room` in the area file; use this for rooms, not the whole-picture prompt); the art pass: `art-style.mjs` (every prompt), `art-icons.mjs`, `art-jobs.mjs`, `art-worker.js` (runs in the ChatGPT tab).
- `assets/manifest.json`: every visual. `art/layout/`: layout reference images for painting backgrounds.

## Rules of the road
- Content goes in data files; engine code should not name specific quests, NPCs or items.
- Never reference an image path in code; use an asset id from the manifest.
- New dialogue/trigger tokens must be added to `script.js` (and its `COND_KEYS`/`FX_KEYS`); `tests/content.test.mjs` validates every token, link, item, quest stage and reachability.
- New or changed encounters: set `sim` and `target` in the area file, then `npm run tune`.
- Log design decisions in DECISIONS.md; keep DESIGN.md and ROADMAP.md current.
- No D&D / Forgotten Realms names, monsters or text. The setting and the "Tollbook" rules are original.
- Tests: `rules`, `sim`, `content` (every token, link and reachability), `fuzz` (random walks through every dialogue and script from random states), `lapse` (stalemates, walls), `audio` (every ability, area and terrain has a sound), `life` (extras' rounds are walkable; a long run of town life), `art` (pose sheets cut apart). A bug found by hand should become a test in one of them.
- Interface materials (`ui.oak`, `ui.vellum`, `ui.frame`) reach `styles.css` as `--tex-*` variables set in `src/ui/ui.js` from the manifest; a hero face can share another look's body through `face` on its portrait's manifest entry; a background may be larger than its design size (the renderer scales it onto the chunk).
- A repainted background means `node tools/walkcheck.mjs <area>` and a look: close what the painting covers (`clutter`), open what it uncovers, then `npm test` (reachability).
- Art: `node tools/import-art.mjs --all art/raw --qc art/qc` takes `<asset-id>.png`, `poses.<sprite-id>.png` (nine poses on magenta; the party also have `poses2.<sprite-id>.png`, nine more, folded into the same sprite) and `sheet.<name>.png` (nine icons), writes WebP and updates the manifest; then `node tools/gen-sw-files.mjs`. Look at `art/qc/` before shipping. A sprite's poses are numbered in `src/data/poses.js`; never reorder them without repainting.
- Nothing solid may be walked through: after any change to a painting or to what stands in an area, `node tools/walkcheck.mjs <area>` and look. A house closes the rows its roof covers by itself.
- A new ability may name its own sound with `snd:`; a new area must set `sound:` to a mood in `src/data/music.js` (it also picks the area's air in `src/data/life.js`).
- The player's only bug channel is Menu › System › Report a problem (build, device, place, recorded errors). Ask for that text when a report is vague.
- Debug hook in the browser console: `__bellfall.game` (e.g. `__bellfall.game.runFx('xp:500 give:fork')`).

## Known gaps (see ROADMAP.md)
Free-form stealth is not built yet. Turn-based fights are an option (Menu › System), a controller drives a cursor (`src/engine/input.js`), and interiors exist as areas with a door (`kind: 'interior'`, `within`, an exit whose `to` is an area id). There are two, the Reeve's Hall and The Dry Rope inn (`src/data/areas/reevehall.js`, `dryrope.js`); a few pictures are painted with `tools/art-painter.js`; `src/data/switches.js` holds the switch for any place still waiting on its painting. The final-art pass is imported (ART_PASS.md says how the painter runs). **The art revisions: read ART_REVISIONS.md's Status table; do the first row that is not done, if any is left.** The full playthrough (`npm run play`) now takes 10–15 minutes at `--speed 20`; run it in the background.
