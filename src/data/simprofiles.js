// What gear the simulator assumes the party has at each stage of the slice (main path only, no optional loot).
// "unique" items are given to the first character who can use them.
export const TIER_GEAR = {
  0: {},
  1: { vanguard: { weapon: 'reckoner', armor: 'toll_coat' }, shade: { weapon: 'eel_hooks', armor: 'eelskin_jack' }, chanter: { weapon: 'reedpipe_staff', armor: 'waxed_cassock' }, mender: { armor: 'eelskin_jack' } },
  2: { vanguard: { weapon: 'drowned_hammer', offhand: 'buckler', armor: 'toll_coat' }, shade: { weapon: 'eel_hooks', armor: 'eelskin_jack' }, chanter: { weapon: 'fork', armor: 'vestment' }, mender: { armor: 'eelskin_jack', weapon: 'drowned_hammer' } },
};
export const UNIQUE = ['reckoner', 'drowned_hammer', 'buckler', 'fork', 'vestment'];
export const HERO_CLASSES = ['vanguard', 'shade', 'chanter', 'mender'];
