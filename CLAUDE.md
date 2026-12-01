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
- `src/data/`: ALL content. classes, abilities, items, enemies, companions, quests, banter, endings, `areas/*.js`, `dialogue/*.js`, `tuning.js` (generated).
- `src/game/`: `state.js` (one JSON save object), `script.js` (condition/effect mini-language), `dialogue.js`, `area.js` (area runtime, fog), `areabuild.js` (collision from data), `game.js` (controller).
- `src/engine/`: `assets.js` (manifest loader), `render.js`, `input.js` (touch/mouse/keyboard/gamepad → semantic events), `save.js`, `rng.js`.
- `src/ui/`: `hud.js`, `panels.js`, `screens.js` (dialogue, modals, title, creation), `dom.js`.
- `tools/`: sim, tune, placeholder/layout/art-plan generators, `import-art.mjs`, `playthrough.mjs`, `serve.mjs`.
- `assets/manifest.json`: every visual. `art/layout/`: layout reference images for painting backgrounds.

## Rules of the road
- Content goes in data files; engine code should not name specific quests, NPCs or items.
- Never reference an image path in code; use an asset id from the manifest.
- New dialogue/trigger tokens must be added to `script.js` (and its `COND_KEYS`/`FX_KEYS`); `tests/content.test.mjs` validates every token, link, item, quest stage and reachability.
- New or changed encounters: set `sim` and `target` in the area file, then `npm run tune`.
- Log design decisions in DECISIONS.md; keep DESIGN.md and ROADMAP.md current.
- No D&D / Forgotten Realms names, monsters or text. The setting and the "Tollbook" rules are original.
- Tests: `rules`, `sim`, `content` (every token, link and reachability), `fuzz` (random walks through every dialogue and script from random states), `lapse` (stalemates, walls). A bug found by hand should become a test in one of them.
- The player's only bug channel is Menu › System › Report a problem (build, device, place, recorded errors). Ask for that text when a report is vague.
- Debug hook in the browser console: `__bellfall.game` (e.g. `__bellfall.game.runFx('xp:500 give:fork')`).

## Known gaps (see ROADMAP.md)
Turn-based mode, a gamepad cursor, audio, interiors, free-form stealth and final art are not built yet. The full playthrough (`npm run play`) now takes 10–15 minutes at `--speed 20`; run it in the background.
