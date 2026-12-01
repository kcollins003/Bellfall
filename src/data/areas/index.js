import brinemoor from './brinemoor.js';
import fenward from './fenward.js';
import foundry from './foundry.js';
import reedmere from './reedmere.js';
import undercroft from './undercroft.js';
import deep from './deep.js';
export const AREAS = { brinemoor, fenward, foundry, reedmere, undercroft, deep };
export const allEncounters = () => Object.values(AREAS).flatMap(a => a.encounters.map(e => ({ area: a, enc: e })));
