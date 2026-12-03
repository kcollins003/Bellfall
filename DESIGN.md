# DESIGN: Bellfall

## Premise
Brinemoor's Low Bell has stopped, and the Hush (a silence that eats names) is walking in off the fen. You are sent to find the bell's stolen Tongue. The truth, in the Master's Ledger: the bell never held the Hush back. It paid it, in the town's dead. The slice ends at the bell with three choices: ring it, break it, or carry its voice yourself.

## Chapters
1. **The Low Bell of Brinemoor** (levels 1–5): Brinemoor, the Fenward, the Drowned Foundry. Ends at the bell: ring it, break it, or carry its voice.
2. **The Listeners Below** (levels 6–7): Stiltwick on the Reedmere, where the dead are named aloud each night; Tolliver Quay's brass-pickers; the Drowned Orchard (companion quests for Odo, Sable and Ilse, optional Orchard Keeper); the Undercroft, the Door of Names and the Warden of Names. Side quests *The Unsaid* and *The Empty Chair*. New companion Veyra Oon (Chanter); swap companions at the hearth.
3. **The Quiet Deep** (level 8): the Sunless Shore (last camp, the Nameless King, the Herald), then the descent, the Unsung, and the Still. Final choice at the Listeners' seat: renew the Compact, teach the Rite, or take the seat. The epilogue combines both choices and everything remembered.

## The Tollbook rules
- **Attributes:** Might, Grace, Vigor, Wits, Presence (bonuses, 0–6). **Skills:** Persuade, Sneak, Lore, Tinker.
- **Attack:** d20 + to-hit vs Guard / Body / Will. To-hit = level bonus (1 + level/2) + key attribute + 2 + gear.
- **Defenses:** Guard = 10 + armor + shield + Grace (capped by armor). Body = 10 + level bonus + Vigor + Might/2. Will = 10 + level bonus + Presence + Wits/2.
- **Rounds:** 2.5 s; one action per actor per round; abilities have cast times and cooldowns in rounds.
- **Classes:** Vanguard (Might, tank/interrupt), Shade (Grace, flanking damage, Sneak/Tinker), Chanter (Wits, area damage/control), Mender (Presence, healing/shields). Talents are in `src/data/abilities.js`.
- **Statuses:** Stunned, Lulled, Hobbled, Blinded, Envenomed, Challenged, Unvoiced, Deathmarked, Mettle, Roused, Veiled, Warded, Vanished.

## Companions
| | Class | Wants | Personal quest |
|---|---|---|---|
| Odo Marrin | Vanguard | duty, honest dealing | *A Brother's Name*: find Tam in the Foundry; lay him to rest by name, or by steel |
| Sable Wren | Shade | freedom, a fair cut | *Old Debts*: settle with Captain Hesk (pay, blood, or take his bridge) |
| Ilse Venn | Mender | the truth, mercy | *The Master's Ledger*: find it, then keep it or burn it |

Each has approval (shown as "approves / disapproves"), banter, a talk menu, a say at the final choice, and an epilogue that depends on approval and choices.

## Areas and encounters
- **Brinemoor** (town hub): Reeve, bell tower, shop, two side quests (*Short Measures*, *The Ferryman's Lantern*), all three recruits, tutorial fight.
- **The Fenward** (wilderness): Mire Hounds; the wreck (leeches); **Gallows Bridge** (fight / pay / Persuade 5 / Sable's deal / hidden ford by Sneak 4, Sable or Fen-walker); the Hushed; a shrine; the optional **Bog-Mother**.
- **The Drowned Foundry** (dungeon): hall; chime-trap; **Brass Sexton** (first big telegraph); reliquary (key or Tinker 4); Tam; flooded gallery (or bypass by the flue, Sneak 5); **Gatewarden**; **The Hollow Cantor** (fight, or talk him down with the ledger and Persuade/Lore 5).

Targets and measured win rates are in TUNING.md.

## Interface
- **HUD:** portraits (tap select, tap again to centre, long-press for the sheet, ▲ = level-up waiting, one tap opens it out of combat), quest line, combat log (tap to expand), ability bar for the selected character (long-press for numbers), All / Highlight / Speed, a large Pause.
- **Orders:** tap ground to move (whole party keeps formation), tap an enemy to attack, tap an ability then a target (abilities fire at the current target if there is one). Orders can be given while paused.
- **Panels:** Inventory (shared pack, paper doll, compare), Character (math breakdowns, AI behavior, retrain), Journal (track a quest), Map (area map + world map fast travel), System (saves, export/import, difficulty that applies at once, auto-pause, *Report a problem*).
- **Taps:** enemies, people and objects win over a companion standing in front of them; while aiming an ability only valid targets can be picked. A window or dialogue that opens under a tapping finger ignores input for a third of a second, so a walk-tap can never pick a travel destination or an answer.
- **World map:** wider than tall and always shown whole (`WORLD_MAP.w/h` in quests.js), so node positions are positions on the painted map. Places sit on three rows; a test keeps their labels from overlapping on the smallest phone.
- **Fights that cannot finish** break off after 12 rounds without a blow landed by either side (DECISIONS 45). A defeat offers a retry one difficulty step down.
- **Updates and errors:** the title and System panel show the build. The app checks for a new build when it returns to the foreground and switches at the title screen. Errors are recorded on the device and shown in the problem report.

## Data model
- `state` (src/game/state.js) is the whole save: characters, party, xp, gold, inventory, flags, quests, dead encounters, opened containers, fired triggers, explored fog, settings.
- Script mini-language (src/game/script.js): conditions such as `flag:x !quest:bell:3 party:odo skill:lore:4`; effects such as `give:writ quest:bell:3 approve:odo:+1 xp:30 combat:fen_bridge`.
- Area files define layout ops, props, entries, exits, gates, NPCs, interactables, containers, triggers and encounters. Adding a chapter means adding area, dialogue, quest and item data, plus manifest entries.

## Asset pipeline
`assets/manifest.json` → `Assets.get(id)`. Backgrounds are designed at 1536x1024 per chunk and shipped at twice that where `detail: 2` (the renderer scales any width onto the chunk; the world map is 1536x640); portraits 512; icons 128; story plates 1536x1024; the interface's oak, vellum and frame are assets too. A sprite is either one picture (256x320, moved about in code), a 3x3 sheet of nine poses (`frames: 9`), or for the party a 6x3 sheet of eighteen (`frames: 18, cols: 6`: the nine, then standing and walking seen from behind, flinch, drink, kneel, guard); frame size, anchor and `tall` are set by the importer, and every pose is drawn at the same scale and anchored at the feet. Pose order is in `src/data/poses.js`; the renderer only uses poses 9-17 when a sprite has them. Final art is WebP. See ART_PLAN.md and `tools/import-art.mjs`.

## Sound
`src/engine/audio.js` synthesizes everything: effects by name, a per-mood score composed bar by bar (`src/engine/compose.js`, moods in `src/data/music.js`), ambience, three buses with player volumes. `src/game/soundmap.js` says which sound a combat event makes; the game layer only adds where on screen it came from. Each area names its mood with `sound:`.

## Life
`src/game/life.js` moves everything that has no rules: named people (`roam`, `busy`), extras with routes and one-line barks, animals with manners (`as: 'dog' | 'hen' | 'cat' | 'heron'`), code-drawn birds, frogs and rats, and the air of each mood (mist, motes, drizzle, glints, glows). `src/data/life.js` holds all of it. It reads the sim, never writes to it, and is not saved.
