// The nine poses of a painted sprite sheet, in the order they are painted (three rows of three).
// Every sheet starts the same way: standing, then a four-pose walk. The last four depend on who it is.
export const POSE = {
  idle: 0, walk: 1,                        // everyone: 0 standing, 1-4 walk cycle
  windup: 5, strike: 6, skill: 7, down: 8, // fighters and creatures (the party and every enemy)
  talk: 5, startled: 6, busy: 7, bow: 8,   // townsfolk
  sit: 5, sleep: 6, jump: 7, eat: 8,       // animals
  // A second sheet, for sprites that have one (the party): the same person seen from behind, and four more things to do.
  back: 9, backWalk: 10,                   // 9 standing with their back to us, 10-13 walking away
  flinch: 14, drink: 15, kneel: 16, guard: 17,
  threat: 15, stagger: 16,                 // what a creature's second sheet holds where the party's has drinking and kneeling
};
/** A sprite with both sheets has this many poses; with one, nine. */
export const FULL = 18;
// World pixels covered per pose of the four-pose walk. The party jogs (11 px a tick), so a full cycle is two long strides;
// townsfolk stroll and animals patter, so theirs are shorter. Tied to ground covered, never to a clock: feet keep pace.
export const STRIDE = 20, AMBLE = 13, PATTER = 8;
// People you can talk to and may also end up fighting. Their sheets are painted in the fighters' order, with talking in
// place of the skill pose, so they can swing, fall and still gesture while they speak.
export const FIGHTING_FOLK = ['npc.king', 'npc.corrin', 'npc.brand'];
/** Which set of last-four poses a sprite id has. */
export const poseKind = id => (FIGHTING_FOLK.includes(id) ? 'fighter' : id.startsWith('npc.') ? 'folk' : id.startsWith('amb.') ? 'amb' : 'fighter');
/** The pose someone holds, on and off, while speaking: townsfolk have one painted, fighting folk gesture, the rest just stand. */
export const talkPose = id => (FIGHTING_FOLK.includes(id) ? POSE.skill : poseKind(id) === 'folk' ? POSE.talk : POSE.idle);
