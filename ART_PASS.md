# ART_PASS: working notes for the final-art pass (started 2026-12-01, 23:10 PT)

Read this first if you pick the art pass up in a new session. Delete it when the pass is finished and folded into the docs.

## Where things are

- **Generation** runs inside the user's Chrome (Mac mini), in a chatgpt.com tab named "Bellfall art", driven by
  `tools/art-worker.js` (pasted into the page). It writes original PNGs into the folder the user picked:
  `~/Downloads/Bellfall-art/` on the Mac. File names are `<asset id>.png`, `sheet.<family>.<n>.png` (icon sheets) and
  `poses.<sprite id>.png` (nine-pose character sheets), and for the party `poses2.<sprite id>.png` (nine more: see below).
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

## State at 03:00 PT, 3 Dec

- **Imported and live.** All 332 paintings are in the game; originals are staged from the Mac with `device_stage_files`
  into `/mnt/user-data/uploads/Bellfall-art/` and copied to `art/raw2/`…`art/raw5/` (ignored by git).
- **Second sheets: done for every sprite that was meant to have one.** 71 sprites have 18 poses (30 party, 41 others: back
  views; fighters also flinch, threat, stagger, guard). Twelve shapeless or four-legged things (wisps, leech, bogmother, echo,
  hushling, quietling, still, dog, hen, cat, heron) keep nine on purpose.
- **The hound took two paintings and a correction.** Its second sheet came back slightly warmer than the first; it is pulled onto
  the first sheet's colours (mean and spread per channel) before import, and its flinch and threat cells are blanked so those
  two fall back to first-sheet poses. The corrected sheet is `art/raw5/poses2.en.hound.png`.
- To run the painter again: paste `tools/art-worker.js` into a chatgpt.com tab; the folder handle is in IndexedDB
  `bellfall-art` / `kv` / `dir`, and Chrome asks the person to allow it again in each new tab (only they can press Allow).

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

## What is painted

Everything. In `~/Downloads/Bellfall-art/` on the Mac (about 166 files, 310 MB of original PNGs):

- 10 area backgrounds, the title, the world map (it came back 1942x810, the plan's own 2.4:1, and every place sits on
  its node), the app icon, the narrator emblem
- 7 single portraits (both hero looks, Odo, Sable, Ilse, Veyra, the Warden) and 2 sheets of nine (`sheet.port.1-2`)
- 83 pose sheets: 30 party variants, 14 townsfolk (the king, Corrin and Brand in the fighters' order), 28 enemies and
  bosses, 11 ambient people and animals
- 25 props as 4 sheets (`sheet.prop.1-4`), 3 paper dolls as one row (`sheet.doll`), 9 story paintings (`sheet.slide.1`)
- 171 icons as 22 sheets (`sheet.ab.*`, `sheet.it.*`, `sheet.st.*`, `sheet.ui.*`)
- 30 second pose sheets for the party (`poses2.pc.*`): standing and a four-step walk seen from behind, flinch, drink,
  kneel, guard. Each was painted in its own conversation with the first sheet attached (`node tools/art-jobs.mjs
  --poses2` prints the jobs). The pilot matched the first sheet's person, gear and size to within a few pixels.
- two early single sprites (`pc.odo.light.blade`, `pc.hero_a.light.blade`): the importer skips them because a pose sheet
  for the same sprite exists

Checked in the page, without downloading: every pose sheet cuts into nine poses (`window.__qc()`), no two files are the
same picture, and all of them were looked at as contact sheets. The magenta key was tried on real sheets in the page
(clean edges on the heroes, the wire-and-rod Choirmaster's Frame, the smoke-hemmed Still). A mock-up of Brinemoor with
real cut-outs at game scale is in `tools/scratch/preview/` (not shipped).

Known oddities to look at when importing:
- The Still was painted as a hooded wraith with a lantern rather than "a seated shape of darkness". It reads well; keep
  unless the player objects. Its smoke comes off the magenta violet and see-through.
- `prop.gibbet` carries a patch of ground and water under it.
- Bosses are painted smaller than their design size, so the importer scales them up by about a third.

## Still to do once files can be read

- [ ] stage the folder into `art/raw/`, run the three commands at the top, look at every `art/qc` picture
- [ ] the importer picks up `poses2.<id>.png` next to `poses.<id>.png` by itself; read its NOTE lines (a second sheet
      that cannot be used leaves that sprite at nine poses, which is safe)
- [ ] by eye in game: back views against front views (same height? same cloak colour?), frame anchors (feet sliding?), the down pose's height on the ground, bar heights (`tall`), the
      size of animals and the child next to adults
- [ ] smoke and window light were placed from a scaled view of the paintings: nudge any that sit off their chimney
- [ ] check the total download (expect 25-35 MB of WebP) and first-load time on the phone
- [ ] `npm run assets`, playthrough in both engines, commit, push, then delete this file and fold what matters into
      DESIGN.md
