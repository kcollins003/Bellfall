# ROADMAP

## Done: the art revisions (ART_REVISIONS.md, 3 Dec)
All thirteen: figures grounded, scaled and spread; no black unknown; quiet labels; oak, bronze and vellum interface with painted materials and a painted wordmark; twelve full-screen story plates; class plates and six hero faces; portraits at 512; dungeon rooms with walls and landmarks; backgrounds at double size. Left from the review on purpose: top-right icons and the Pause plaque are still the old glyphs.

## Open
- **Paint the Reeve's Hall and open it.** Everything else is built. The job is in the Mac art folder (`_driver/jobs.int1.json`, plan `layout.bg.reevehall.0.png`); ChatGPT said pictures come back at 02:04 on 4 Dec. Then: set `HALL_OPEN = true`, `node tools/gen-placeholders.mjs`, save the painting as `art/raw10/bg.reevehall.0.png`, `node tools/import-art.mjs --all art/raw10`, `node tools/walkcheck.mjs reevehall` and LOOK (the table must be under the closed cells; close whatever else the painter stood on the floor), double it with `tools/stitch.mjs`, `node tools/export-layouts.mjs`, `node tools/gen-sw-files.mjs`, tests, `npm run play` (the bot goes in by the door when the hall exists), commit, push.
- **More interiors**, now that a door is one line of data: The Dry Rope inn in Brinemoor, the Speaker's hall in Stiltwick. Each is one area file, one plan, five pictures (one painting, four quarters).

## Done (3 Dec, evening): what the first look at the new art asked for
Solid roofs and a solid-objects pass over every outdoor area; fog that eases instead of stepping; drawn HUD marks and a Pause plaque; doors and interiors (engine); a controller cursor; turn-based fights as an option. DECISIONS 106 to 111.

## Done (v0.6, after the first real playthrough)
All final art imported (332 paintings; 71 sprites with 18 poses, the shapeless things with nine). Painted obstacles block the way (`clutter` per area, `tools/walkcheck.mjs`). First-time guides for moving and fighting, a moves list on the ability bar. Every conversation rewritten as a scene with stage directions.

## Next
- 32 back-view sheets still to paint (ChatGPT's allowance), the hound's to repaint.
- Brinemoor's palisade is in the walk grid but not in the painting: paint it in or open the edges.
- A wider audit of feel: pacing of the first hour, loot and level-up feedback, the journal, sound mix on a phone speaker.

## Done (v0.5, sound, motion and a living world)
Sound and music (synthesized: 45 effects, footsteps by terrain, a generated score per area with a combat layer, ambience, volume settings). Painted-pose animation (walk cycles, wind-up, strike, skill and down poses for the party and every enemy; talk, startled, busy and bow for townsfolk; the party have nine more poses: they turn their backs walking up the screen, flinch, drink, kneel at a chest and stand on guard), with arrows and thrown notes in flight, strokes of light on a hit, and a jolt on a heavy blow. A living world: named people pace and turn to face you, seven extras walk rounds and remark on the day, a dog, hens, a cat and herons react to you, birds lift off, frogs plop, rats bolt, mist and motes drift, water glints, fires flicker, feet leave rings in the shallows, gates grind open. The art pipeline to match: nine-pose character sheets cut apart by shape, icon sheets, WebP output, a contact sheet for checking.

**Final art:** generated in ChatGPT on the player's Mac (see ART_PASS.md for exactly what is painted and what is imported).

## Done (v0.4, debug pass)
A bug hunt across the whole game. Fixed: fights that could never end (now they break off), the world map opening by itself on arrival, endings that could be chosen twice, a chapter change lost if the app closed mid-interlude, a quest left dangling when Odo was never recruited, the largest tonic being unusable from the HUD, companions stealing taps, two-tap level-up, save import on iOS, a corrupt save breaking the title screen, touch input that could stick after a lost finger-lift, updates not reaching an installed phone. Also: the world map was redrawn wide so its eight labels no longer overlap on a phone, windows that open under a tapping finger no longer take the tap, difficulty changes apply at once and a defeat offers an easier retry. Added: build number on the title screen, Menu › System › Report a problem, Escape closing panels, a dialogue/script fuzzer, and a WebKit (Safari engine) option for the playthrough bot.

## Done (v0.3, chapters Two and Three deepened)
The Drowned Orchard (Chapter Two wilderness) with personal quests for Odo (*The Last Muster*), Sable (*The Third Share*) and Ilse (*The Eighth Note*), an optional boss, and the side quest *The Empty Chair*. The Sunless Shore (Chapter Three) with a last camp where each companion has a final talk, the side quest *A Name to Go By*, and a mini-boss guarding the last stair. 29 tuned encounters, 15 quests, 8 areas.

## Done (v0.2, all three chapters)
Chapter Two (Stiltwick, the Undercroft, a fourth companion, party swapping at the hearth, levels 6–7) and Chapter Three (the Quiet Deep, level 8, three final endings that remember the Chapter One choice). 22 simulator-tuned encounters, 10 quests, 24 more talents, tier 3–4 gear.

## Done (v0.1, the vertical slice)
Character creation · 3 areas · 12 simulator-tuned encounters · 4 classes with talent choices at every level · 3 companions with quests, banter, approval · 7 quests with multiple solutions · 3 endings and an epilogue · RTwP combat with telegraphs, cast bars, auto-pause, speed · AI behaviors · fog of war · world-map fast travel · shared inventory with paper doll and compare · journal with tracking · saves with export/import · installable offline PWA · asset manifest, placeholder generator, layout references, import script, ART_PLAN · tests, simulator, tuner, automated full playthrough.

## Stubbed or thin
- **Audio:** synthesized only; no recorded music or voices.
- **Extras:** townsfolk and animals in Brinemoor and Stiltwick only; the wilds and dungeons have small creatures and weather, not people.
- **Stealth:** authored Sneak routes only.
- **Shop:** one merchant, fixed stock.
- **Art:** see ART_PASS.md. Anything not yet imported still shows its placeholder; the game runs either way.
- **Enemy variety:** 13 types; AI does not kite or flank deliberately.
- **Hard difficulty** is steep for an unassisted AI party in the simulator (see TUNING.md); it has not been played by hand.

## Next three milestones
1. **Finish and tune the art.** Import whatever is still in the folder, look at every sheet in game, repaint weak ones, nudge frame anchors by eye, and position smoke and lights on the painted backgrounds.
2. **Feel and input.** A gamepad cursor with radial ability menu, a turn-based toggle on the existing round sim, a hands-on balance pass on Normal and Hard from real phone play, and a listen-through of the score on a real phone speaker.
3. **More choice and more places.** A third talent option per tier, building interiors, a personal quest for Veyra, and a second merchant with rotating stock.

## Later
Free-form stealth and traps, crafting from bell-bronze, companion relationship scenes, more enemy behaviors, accessibility options (text size, colour-blind telegraphs), localisation.
