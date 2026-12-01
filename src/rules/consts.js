// Core simulation constants. Everything in the sim is measured in ticks and world pixels.
export const TICK_MS = 100;        // one sim tick = 0.1 s of game time at 1x speed
export const ROUND_TICKS = 25;     // one combat round = 2.5 s; every actor gets one action per round
export const CELL = 32;            // collision grid cell size in background pixels
export const BASIC_WINDUP = 4;     // ticks between starting a basic attack and it landing
export const MELEE_RANGE = 46;     // px, centre to centre
export const BASE_SPEED = 11;      // px per tick (~3.4 cells / s)
export const MAX_LEVEL = 8;
export const XP_LEVELS = [0, 0, 100, 300, 750, 1250, 1900, 3600, 4700]; // XP_LEVELS[n] = total xp needed for level n
export const PARTY_MAX = 4;
