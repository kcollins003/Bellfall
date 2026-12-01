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

## Art pipeline
32. **Placeholders are real PNG files at final sizes, generated from data.** Final art replaces the file at the same path; the manifest holds size, anchor, scale and description.
33. **Gear shows as whole-sprite variants** (armor weight x weapon type; 29 party sprites) plus a paper doll per armor weight. All motion is code.
34. **ART_PLAN.md is generated from the manifest** so prompts and sizes always match what the game loads.
