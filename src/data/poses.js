// The nine poses of a painted sprite sheet, in the order they are painted (three rows of three).
// Every sheet starts the same way: standing, then a four-pose walk. The last four depend on who it is.
export const POSE = {
  idle: 0, walk: 1,                        // everyone: 0 standing, 1-4 walk cycle
  windup: 5, strike: 6, skill: 7, down: 8, // fighters and creatures (the party and every enemy)
  talk: 5, startled: 6, busy: 7, bow: 8,   // townsfolk
  sit: 5, sleep: 6, jump: 7, eat: 8,       // animals
};
// World pixels covered per pose of the four-pose walk. The party jogs (11 px a tick), so a full cycle is two long strides;
// townsfolk stroll and animals patter, so theirs are shorter. Tied to ground covered, never to a clock: feet keep pace.
export const STRIDE = 20, AMBLE = 13, PATTER = 8;
/** Which set of last-four poses a sprite id has. */
export const poseKind = id => (id.startsWith('npc.') ? 'folk' : id.startsWith('amb.') ? 'amb' : 'fighter');
