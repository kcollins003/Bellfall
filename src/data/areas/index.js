import brinemoor from './brinemoor.js';
import fenward from './fenward.js';
import foundry from './foundry.js';
export const AREAS = { brinemoor, fenward, foundry };
export const allEncounters = () => Object.values(AREAS).flatMap(a => a.encounters.map(e => ({ area: a, enc: e })));
