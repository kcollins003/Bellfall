# DECISIONS

Decisions made without asking, with the reasoning. Newest sections at the bottom.

## Product
1. **Title and setting: "Bellfall", the Brinemoor Reach.** A marsh frontier whose great bell holds back "the Hush", a silence that eats names and memory. Original, small enough to hand-build, and it gives sound-themed classes, enemies and a final choice with no clean answer.
2. **Stack: vanilla JS ES modules + Canvas 2D + DOM UI, no build step.** The same rules code runs in the browser, Node tests and the simulator, and GitHub Pages serves the repo as-is. DOM for UI gives real text, scrolling and big tap targets for free.
3. **Slice scope:** 1 town, 1 wilderness, 1 dungeon, 12 encounters, 7 quests, 3 companions, levels 1–5, 3 endings. Depth over breadth.

## Rules ("Tollbook")
4. **d20 + bonus vs three ascending defenses** (Guard, Body, Will). Natural 1 misses, natural 20 hits; beating a defense by 10 is a critical (x1.5). Every roll is printed in the log with its math, and long-press shows hit chances both ways.
5. **Attributes are plain bonuses (0–6), no score/modifier table.** Five attributes; each class has one key attribute that drives to-hit and damage/Power, and the class grants +2 in it, so the worst legal build is only 2 to-hit behind the best (unit-tested: "no trap builds").
6. **Cooldowns, no spell slots or resting.** Health refills quickly out of combat and downed allies stand up after a win. Each fight can then be tuned on its own, which is what makes simulator tuning meaningful. Tonics are the only attrition resource.
7. **No friendly fire** from party area abilities. On a phone, precise placement is fiddly; enemy telegraphs carry the positioning game instead.
8. **Every level 2–5 offers two talents (one usually active, one passive), plus an attribute point at 3 and 5.** Retraining is free outside combat. Companions' picks can be auto-suggested but are the player's to make.
9. **Class weapon/armor limits** (e.g. Chanters use staves and light armor) so loot is never a trap; the inventory says who can use what and shows stat deltas before equipping.
10. **Shared XP, companions never fall behind.** Peaceful solutions pay the same XP as fighting.
11. **Level thresholds 100 / 300 / 750 / 1250** with a 200 XP milestone at the Gatewarden, so a main-path-only player still reaches level 5 for the boss and a completionist is at most one level ahead.

## Combat
12. **Real-time with pause over a tick sim (0.1 s ticks, 2.5 s rounds); each actor may start one action per round.** A turn-based mode can later step the same `tickWorld` actor by actor.
13. **Telegraphs:** big enemy attacks have a cast bar with the ability name and a red ring (or a target reticle); stuns break casts; bosses resist stun duration but can still be interrupted.
14. **One shared AI for enemies and companions**, driven by `ai` hints on abilities. Presets: Defender, Striker, Support, Hold, Manual; toggles for auto-abilities and stepping out of telegraphs. The hero defaults to auto-attack only, so the player presses the hero's buttons.
15. **Auto-pause** on combat start, big telegraph, ally down (and optionally hero low). Speed toggle 1x / 2x / ½x.
16. **Tuning by simulation:** each encounter declares the party the slice expects there and a target win-rate band; `tools/tune.mjs` searches a per-encounter scale on enemy health and damage. The sim party is AI-only, drinks nothing and has main-path gear, so real players do better. Bands run from ~100% (tutorial) to 60–78% (boss); the optional Bog-Mother is 50–70% on purpose.
17. **Difficulty** scales enemy health, damage and accuracy globally (Story / Normal / Hard) on top of the tuned values.
18. **A defeat reloads an autosave taken at the start of that fight.**

## World and content
19. **Three-quarter view with a screen-space rectangular collision grid (32 px cells)**, as the originals did, not diamond tiles. One 1536x1024 painted background per chunk; larger areas are two chunks.
20. **Areas are authored as layout operations in data** (fills, paths, props). Collision, sight, occluders, the placeholder painting and the layout reference all derive from that one definition, so they cannot drift apart.
21. **No interiors in the slice;** NPCs stand outside their buildings. Saves a second art set per building.
22. **Sneak is authored routes gated by the Sneak skill** (hidden ford, storeroom, flue), not a free-form stealth system. Every main obstacle has fight / talk / sneak answers.
23. **Dialogue checks are thresholds, not rolls,** shown on the choice ("[Persuade 4 · Sable]"); skills use the best in the party, attributes use the hero. No save-scumming.
24. **Towns have no fog of war;** wilderness and dungeon do.
25. **Consequences are flags** read by later dialogue, banter and the epilogue (theft, the lantern, the miller, Hesk, Tam, the ledger, companion approval).
26. **Loot:** about 25 hand-placed items in three tiers, each with a lore line. Enemies drop only coin.

## Phone-first
27. **Landscape only on phones** (portrait shows a "turn your phone" card). Safe-area insets pad every edge.
28. **Tap targets are 44 px or more;** nothing uses hover. Long-press (or right-click) inspects.
29. **Camera can overscroll past map edges** so exits and edge objects can be pulled clear of the HUD.
30. **Saves in localStorage** (a few KB of JSON) with export/import to a file via the share sheet or a download; `navigator.storage.persist()` is requested.
31. **Offline:** a service worker precaches every file; the cache version is a content hash.

## Chapters Two and Three
35. **"All chapters" = a three-chapter story.** The slice set up one mystery (what the bell pays, and to whom); two more chapters answer it and stop. Chapter Two: Stiltwick and the Undercroft. Chapter Three: the Quiet Deep.
36. **Chapter One's ending carries forward** as flags (`bell_ring` / `bell_break` / `bell_take`) read by Chapter Two dialogue, the Warden, and the final epilogue. The old one-save "ending" became an interlude; the game now ends after Chapter Three.
37. **Levels 6–8**, two new talents per class per level and a third attribute point at 7. Thresholds 1900 / 3600 / 4700 with milestone XP on arriving in Stiltwick and on passing the Warden, so a main-path player is level 6 for Chapter Two and level 8 for the finale.
38. **Fourth companion (Veyra, a Chanter) and party swapping** at the Stiltwick hearth. The party stays at four; companions in reserve keep pace in XP and choose their talents when they return.
39. **Both late bosses can be answered instead of fought** only where it fits: the Warden of Names (ask, with Veyra, the kept ledger, the carried Tongue or Persuade 6). The Still cannot be talked to; that is what it is.
40. **The final choice has three options** (renew the Compact, teach the Rite, take the seat). The Rite needs something earned (Veyra, the kept ledger, or Pip's name) so it is not a free best answer.
41. **Chapters Two and Three reuse the placeholder drawers** for new enemies; ART_PLAN.md lists their real descriptions and prompts.

42. **Deepening pass:** each chapter after the first gets a second area rather than longer dungeons. Companion quest finales live in the Drowned Orchard so they are optional and visitable in any order; each has a peaceful resolution tied to that companion being present, and each changes that companion's epilogue and last-camp talk.
43. **Chapter Three opens on the Sunless Shore** (camp, one moral side quest, a mini-boss) so the finale has a breath before the last dungeon. The Quiet Deep now unlocks from the Shore's far stair.
44. **New human enemies reuse existing sprite ids** (gate-watch mail) to keep the art list down; only the Keeper, the Herald, Corrin, Brand and the king add art.

## Debug pass (v0.4)
45. **A fight nobody can finish breaks off by itself.** If neither side lands a blow for 12 rounds (the sides cannot reach each other, or the party walked away), the enemies stand down, heal to full, walk home and stay quiet until the party has gone out of their sight or attacks again. No loot, no XP. Reason: before this, a fight started across a closed gate could never end, and the player was locked out of talking, looting and saving. Full heal on the enemy side keeps it from being a way to chip a boss down. The simulator counts a lapse as a loss.
46. **Nobody stays inside a wall.** Ten times a second the rules move any living actor that is on a non-walkable cell to the nearest floor. It covers gates shutting on someone, saves made on an older map, and bad spawn data, without each of those needing its own fix. The simulator also snaps its party start, which was putting the fourth member inside a wall in two encounters and skewing their tuning.
47. **Big choices are made once, and chapter changes survive the app closing.** The bell and the seat each have an "already decided" branch. `chapter:n` records `pendingChapter` in the save before the interlude plays, and loading a save with it set replays the interlude. Saves from before Chapter Two existed are carried forward on load. A finished game can re-read its ending at the seat.
48. **Taps go to what the player most likely meant.** Enemies, people and objects win over a companion standing in front of them; a companion is picked only by a tap right on them. While aiming an ability only valid targets can be picked (enemies for attacks, companions for heals), with a slightly larger finger area.
49. **The running build is visible and updates reach an installed phone.** `tools/gen-sw-files.mjs` stamps the content hash into `sw.js` and `src/build.js`. The title and System panel show it. The app looks for a new build whenever it returns to the foreground (an installed iPhone app is rarely closed), then switches over at the title screen rather than mid-play.
50. **Errors are kept on the device, never sent anywhere.** The last twelve are stored locally and shown under Menu, System, Report a problem, with the build, device and where the player is, to copy into a message. There is no backend to send them to, and a phone has no console to read them from.
51. **One bad frame does not freeze the game.** The frame loop catches errors, records them and carries on; if every frame fails it pauses the clock so the menus still work.
52. **The tonic button drinks the smallest tonic that will do**, otherwise the largest carried. One button stays simpler on a phone than one per tonic.
53. **Rotation lock gets an explanation, not a forced-sideways mode.** Rotating the whole interface in CSS would touch every pointer coordinate and safe-area rule and cannot be checked here on a real phone. Revisit if the hint proves not to be enough.
54. **The world map is a wide picture shown whole, with places on three rows.** The old 3:2 map was stretched and cropped to fit a phone held sideways, so labels overlapped once all eight places were open (Stiltwick sat under the Orchard) and would not have lined up with painted art. The map asset is now 1536x640, the box keeps that shape, and the placeholder and the art prompt are generated from the same node positions the game uses.
55. **Fresh windows ignore input for about a third of a second**, and so does a dialogue node that offers a real choice. A finger tapping to walk when the world map or a conversation opens underneath it must not pick a destination or an answer. Found when the playthrough bot was sent to the wrong town by exactly that.
56. **Difficulty applies immediately** (the area is rebuilt in place, out of combat) and **a defeat offers a retry one step easier.** Before, a change only took effect in the next area, and a retry dropped the player straight back into the same fight, so there was no practical way to ease a fight they were stuck on.

## Sound, motion and a living world (v0.5)
57. **All sound is synthesized in the browser; the game ships no audio files.** Bells are built from partials, everything else from oscillators and filtered noise, with a generated reverb. Music is composed a bar at a time from a seeded pattern per area mood, and a drum-and-ostinato layer comes in during fights. It costs nothing to download, works offline at once, never needs licensing, and a bell game should sound like bells. The cost is that it will never sound like an orchestra; revisit only if the player asks for recorded music.
58. **Sound starts on the first touch and stops when the app is hidden.** Phones refuse audio before a gesture, and an installed app left in the background must not keep playing. Effects and music have separate sliders and a mute under Menu, System, kept on the device.
59. **Abilities sound like their class, not one by one.** Vanguard is weight, Shade is steel, Chanter is a bell, Mender is light, enemies share one cold voice; an ability can name its own sound later. 64 hand-made sounds would have been a week of work for a difference few would hear on a phone speaker.
60. **Characters are painted as sheets of nine poses, not single figures.** One picture per character: standing, a four-pose walk, then four that depend on who it is (fighters and creatures: wind-up, strike, skill, down; townsfolk: talk, startled, busy, bow; animals: sit, sleep, startled, eat). The image model keeps one character consistent across a single picture far better than across nine requests, and it gives real walking and fighting poses for one generation each. `src/data/poses.js` is the only place the order is written down for the game; `tools/art-style.mjs` for the prompt.
61. **The code still moves every sprite; the poses are chosen on top.** Bob, lunge, hit flash and squash stay, so a single-picture sprite (every placeholder) animates exactly as before, and a posed one adds the right pose: walk frames advance with ground covered (never with a clock, so feet do not slide at any game speed), wind-up shows for the length of the real attack delay, strike and skill for about a quarter of a second after the blow. A weapon ability uses wind-up and strike; a shout, chant or prayer uses the skill pose.
62. **Pose sheets are cut apart by shape, not by ruler.** `tools/pose-cut.mjs` keys out the magenta, un-mixes the pink from edge pixels, finds connected shapes and gives each to a cell, so a blade that crosses a gutter stays with its owner and a dropped sword stays with the fallen fighter. One scale for all nine (a standing figure fills nine tenths of the design height), one frame size, feet on one baseline, body centred on the feet. The same file runs in a browser tab, which is how every sheet was checked before it could be downloaded.
63. **Final art ships as WebP.** A painted background is about 3 MB as PNG and a few hundred KB as WebP; with 300 pictures the difference is the whole offline download. App icons stay PNG because home screens require it. The importer rewrites the manifest path, so nothing else changes.
64. **Painted sprites get a soft shadow drawn by the game.** The art is asked for with no ground and no shadow so it sits on any terrain; the renderer puts a soft ellipse under each figure.
65. **The world moves, and none of it has rules.** `src/game/life.js` runs townsfolk routines, extras, animals, birds, frogs, rats, mist, motes, rain, water glints, light from fires, and rings where feet land in water. It reads the sim and never writes to it, is rebuilt on entering an area and is never saved. That is what makes it safe to add this late: it cannot break a quest, a fight, a save or the balance numbers. What lives where is data (`src/data/life.js`), checked by `tests/life.test.mjs`.
66. **Named people keep to a short leash.** Some pace a cell or three from where the story put them, some work at their post; all stop and turn when the party comes within a few steps or is walking over to talk, and bow once. Nobody the player needs can wander off, and quest markers follow them.
67. **Extras cannot be talked to.** Seven townsfolk and four kinds of animal walk rounds and say one line now and then in a bubble. Giving them dialogue would mean writing lines that stay true through every story state; a remark that is deliberately vague does not have that problem. The dog comes over and sits by you, hens scatter, the cat wakes and watches, herons ruffle.
68. **Small animals are drawn in code.** Birds, frogs and rats are a few pixels across; painting sprite sheets for them would cost generations and download for no visible gain. They react to the party (lift off, plop into the water, bolt for the wall) and come back later.
69. **Combat shows what happened.** Arrows and thrown notes fly, a stroke of light marks a blow, a heavy hit jolts the view, gates grind aside instead of vanishing, chests rattle. All of it is drawn after the fact from the same events the log uses, so it cannot disagree with the rules.
73. **A phone that cannot keep up gets a plainer sky.** If frames run slower than about 30 a second for four seconds, the drifting mist, specks and rain are switched off for the rest of the session; people, animals, water and light stay. Reduced-motion in the phone's settings does the same from the start and also removes the view jolt. Nobody should have to find a graphics menu.
74. **The offline download is fetched a few files at a time, with retries.** With painted art the game is tens of megabytes; one dropped request used to fail the whole install. Now each file gets three tries, files already fetched are kept, and a build is only switched to once every file is in.
75. **Chimney smoke and window light are placed by hand on the finished paintings**, in world pixels in `src/data/life.js`, and only drawn when the area's background is final art. The collision plan knows where a house is, not where the painter put its chimney.

## Art pipeline
32. **Placeholders are real PNG files at final sizes, generated from data.** Final art replaces the file at the same path; the manifest holds size, anchor, scale and description.
33. **Gear shows as whole-sprite variants** (armor weight x weapon type; 29 party sprites) plus a paper doll per armor weight. All motion was code until v0.5 (see 60, 61).
34. **ART_PLAN.md is generated from the manifest** so prompts and sizes always match what the game loads.
70. **The final art was made in ChatGPT, driven from the page.** `tools/art-worker.js` runs in the chatgpt.com tab: it types each prompt, attaches the layout plan or an earlier picture where needed, waits for the image and writes the original file into a folder the player picked. One conversation per named character keeps a face the same across portrait and poses. Never screenshots: the player asked for the real files.
71. **Backgrounds are repaints of the collision plan.** Each area's flat plan (`art/layout/<id>.clean.png`) is attached with "keep the layout exactly", so walls, water and paths in the painting sit where the game's walk grid says they are. Two-tile areas attach the finished first tile so the seam matches.
72. **Icons are painted nine to a sheet on magenta** and cut apart by the importer. 171 icons in 22 pictures instead of 171 requests, and one sheet shares a palette.
