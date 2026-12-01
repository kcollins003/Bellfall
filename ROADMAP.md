# ROADMAP

## Done (v0.2, all three chapters)
Chapter Two (Stiltwick, the Undercroft, a fourth companion, party swapping at the hearth, levels 6–7) and Chapter Three (the Quiet Deep, level 8, three final endings that remember the Chapter One choice). 22 simulator-tuned encounters, 10 quests, 24 more talents, tier 3–4 gear.

## Done (v0.1, the vertical slice)
Character creation · 3 areas · 12 simulator-tuned encounters · 4 classes with talent choices at every level · 3 companions with quests, banter, approval · 7 quests with multiple solutions · 3 endings and an epilogue · RTwP combat with telegraphs, cast bars, auto-pause, speed · AI behaviors · fog of war · world-map fast travel · shared inventory with paper doll and compare · journal with tracking · saves with export/import · installable offline PWA · asset manifest, placeholder generator, layout references, import script, ART_PLAN · tests, simulator, tuner, automated full playthrough.

## Stubbed or thin
- **Gamepad:** buttons map to pause / cycle party / highlight / abilities and the sticks pan and zoom, but there is no cursor, so a controller cannot yet move or target by itself.
- **Turn-based mode:** the sim is round-based and ready, but there is no turn-based UI.
- **Audio:** none.
- **Stealth:** authored Sneak routes only.
- **Shop:** one merchant, fixed stock.
- **Art:** all placeholders.
- **Enemy variety:** 13 types; AI does not kite or flank deliberately.
- **Hard difficulty** is steep for an unassisted AI party in the simulator (see TUNING.md); it has not been played by hand.

## Next three milestones
1. **Final art pass (P1 and P2 of ART_PLAN.md).** Five backgrounds, the default party sprites, portraits, bosses, then the rest through `tools/import-art.mjs`. Check each background against its layout reference in game.
2. **Feel and input.** Sound and music, a gamepad cursor with radial ability menu, a turn-based toggle on the existing round sim, hit-stop and screen shake, and a hands-on balance pass on Normal and Hard from real phone play.
3. **Depth pass on Chapters Two and Three.** They are shorter than Chapter One (one area each beyond the hub). Add a second Reedmere wilderness area, personal-quest finales for Odo, Sable and Ilse, more side quests in Stiltwick, a third talent option per tier, and interiors.

## Later
Free-form stealth and traps, crafting from bell-bronze, companion relationship scenes, more enemy behaviors, accessibility options (text size, colour-blind telegraphs), localisation.
