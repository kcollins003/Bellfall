# ART_PASS: working notes for the final-art pass (started 2026-12-01, 23:10 PT)

Read this first if you pick the art pass up in a new session. Delete it when the pass is finished and folded into the docs.

## Where things are

- **Generation** runs inside the user's Chrome (Mac mini), in a chatgpt.com tab named "Bellfall art", driven by
  `tools/art-worker.js` (pasted into the page). It writes original PNGs into the folder the user picked:
  `~/Downloads/Bellfall-art/` on the Mac. File names are `<asset id>.png`, `sheet.<family>.<n>.png` (icon sheets) and
  `poses.<sprite id>.png` (nine-pose character sheets).
- In the tab: `window.__bf.status()` (progress), `window.__bf.log` (history), `window.__bf.resume()` after a HALT,
  `window.__bf.sheet([...ids], cols)` + screenshot to look at saved files (looking only), `window.__bf.unsheet()`.
  `window.__pcRun([...poseSheetIds])` cuts saved pose sheets apart in the page and reports sizes and problems
  (`tools/pose-cut.mjs` pasted in as `window.__pc`): run it over new sheets before trusting them.
- **Nothing is imported yet.** The cloud session cannot read the Mac folder. The user was asked to open this chat in the
  Claude desktop app on the Mac and Add folder -> Bellfall-art. When `mcp__remote-devices__` file tools appear: stage
  every PNG into `art/raw/`, then

      node tools/import-art.mjs --all art/raw --qc art/qc     # look through art/qc/*.jpg
      node tools/gen-placeholders.mjs && node tools/gen-sw-files.mjs && npm test
      npm run play                                             # then commit and push

  Fallback: the user drags the files into the chat. He is not signed in to GitHub in that Chrome, and there is no way
  from the browser tab into this workspace that does not go through him (checked: artifact pages cannot receive from
  another site's tab, and image data cannot come back through tool results).

## What was asked for (user, verbatim intent)

1. Real downloads into a folder, never screenshots.
2. "Wake up to a fully-art-upgraded game, EVERYTHING done, top tier."
3. Characters well animated when moving and in combat ("all actions fully animated"); a world that feels alive (moving
   NPCs, nature); interactive/reactive where sensible; sound effects and music.

## Lessons from the queue

- In a long conversation ChatGPT drops older pictures from the page. Counting pictures to spot a new one stalls; the
  worker now also accepts "the last picture is not the one that was last when the prompt went in", and refuses to save
  the same bytes twice (a re-mounted old picture has a new blob address).
- ChatGPT often ends its turn and delivers the picture up to a few minutes later. Wait; retry once; then move on.
- A pose sheet takes 60-120 s, sometimes 300 s. No hard image cap was hit in the first 35 pictures.
- **The big one: a hidden tab's timers.** Once the Mac's screen slept, Chrome woke the page's timers once a minute, so
  each picture took about four minutes instead of one; the tell was saves landing on the same second of every minute.
  Holding a Web Lock did nothing. An open loopback WebRTC data channel inside the page plus a worker-driven tick fixed it
  at once (ten pictures in the next seven minutes). `B.keepAwake()` in `tools/art-worker.js` now does both on start.
  Still do not open other tabs over the ChatGPT tab.

- When ChatGPT slowed to 3-5 minutes a picture (about 40 pictures in), the queue was cut from 131 to 91 by painting several
  of a kind in one picture: 18 talk-only portraits as two sheets of nine, 21 props as three sheets of seven, the three
  paper dolls as one row (`tools/art-sheets-more.json`; templates `portSheet`, `propSheet`, `dollSheet`). The glow ring
  `prop.bellglow` is not painted at all: light on magenta cannot be keyed; it stays a drawn ring plus the game's own glow.
- Order was changed to: companions, title and app icon, props, portraits, every enemy, townsfolk, ambient people and
  animals, icon sheets, dolls, world map. Things that stand in the world first; a placeholder icon is plainer than a
  placeholder person.

## What is painted (update as the queue runs)

Done and checked by eye: all 10 area backgrounds; `port.odo`, `port.hero_a`; pose sheets for every hero look A variant;
icon sheet `sheet.ab.v.1`. In the queue, in order: hero look B, Odo, Sable, Ilse, Veyra (portrait + pose sheets), bosses,
14 townsfolk (portrait then poses), Hesk and Tam, the narrator emblem, about 20 enemies, 11 ambient people and animals
(`poses.amb.*`), title, world map (plan attached), app icon, 3 paper dolls, 22 props, 21 icon sheets.

## Still to do once files can be read

- [ ] import everything, look at every `art/qc` picture, repaint weak sheets
- [ ] by eye in game: frame anchors (feet sliding?), the down pose's height on the ground, bar heights (`tall`)
- [ ] world map: it is painted from a 1536x640 plan on a 3:2 canvas; the importer squeezes it to fit rather than crop.
      Check the places still sit under their labels
- [ ] place chimney smoke and window lights on the painted town (needs the painted background to position them)
- [ ] regenerate ART_PLAN.md (`npm run assets`) so it lists pose sheets and the ambient set
