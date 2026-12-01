// What gear the simulator assumes the party has at each stage of the slice (main path only, no optional loot).
// "unique" items are given to the first character who can use them.
export const TIER_GEAR = {
  0: {},
  1: { vanguard: { weapon: 'reckoner', armor: 'toll_coat' }, shade: { weapon: 'eel_hooks', armor: 'eelskin_jack' }, chanter: { weapon: 'reedpipe_staff', armor: 'waxed_cassock' }, mender: { armor: 'eelskin_jack' } },
  2: { vanguard: { weapon: 'drowned_hammer', offhand: 'buckler', armor: 'toll_coat' }, shade: { weapon: 'eel_hooks', armor: 'eelskin_jack' }, chanter: { weapon: 'fork', armor: 'vestment' }, mender: { armor: 'eelskin_jack', weapon: 'drowned_hammer' } },
  3: { vanguard: { weapon: 'heronbill', offhand: 'tide_door', armor: 'stiltwarden_plate' }, shade: { weapon: 'mooring_pins', armor: 'brassweave' }, chanter: { weapon: 'namekeepers_reed', armor: 'speakers_mantle' }, mender: { armor: 'eelskin_jack', weapon: 'heronbill', offhand: 'buckler' } },
  4: { vanguard: { weapon: 'unsung_blade', offhand: 'tide_door', armor: 'stillplate' }, shade: { weapon: 'quieter', armor: 'deepskin' }, chanter: { weapon: 'eighth_reed', armor: 'listeners_shroud' }, mender: { armor: 'brassweave', weapon: 'heronbill', offhand: 'buckler' } },
};
export const UNIQUE = ['reckoner', 'drowned_hammer', 'buckler', 'fork', 'vestment', 'tide_door', 'brassweave', 'speakers_mantle', 'namekeepers_reed', 'unsung_blade', 'stillplate', 'quieter', 'deepskin', 'eighth_reed', 'listeners_shroud'];
export const HERO_CLASSES = ['vanguard', 'shade', 'chanter', 'mender'];
