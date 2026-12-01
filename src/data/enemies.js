// Enemy definitions (Normal difficulty numbers; difficulty scaling is applied in rules.js).
// range: 0 = melee, otherwise cells. power: bonus added to ability dice that use `power`.
export const ENEMIES = {
  hushling: { name: 'Hushling', sprite: 'en.hushling', hp: 12, acc: 3, dice: '1d4', dmg: 1, guard: 11, body: 10, will: 12, speed: 10, range: 0, xp: 15, r: 10,
    lore: 'A scrap of the Hush given legs. It eats small sounds: footsteps, a cough, a name.' },
  hound: { name: 'Mire Hound', sprite: 'en.hound', hp: 44, acc: 5, dice: '1d8', dmg: 4, guard: 12, body: 12, will: 10, speed: 13, range: 0, abilities: ['e_lunge'], xp: 18, r: 12,
    lore: 'Lean marsh dogs gone feral. They hunt by sound, and the fen has gone very quiet.' },
  leech: { name: 'Bog Leech', sprite: 'en.leech', hp: 60, acc: 5, dice: '1d8', dmg: 5, guard: 11, body: 14, will: 9, speed: 8, range: 0, abilities: ['e_drain'], xp: 20, r: 12,
    lore: 'Arm-long and patient. The bite does not hurt until later.' },
  deserter: { name: 'Deserter Tollman', sprite: 'en.deserter', hp: 48, acc: 6, dice: '1d10', dmg: 3, guard: 15, body: 13, will: 11, speed: 11, range: 0, abilities: ['e_net'], xp: 25, r: 12,
    lore: 'Gate watch who walked off the wall when the bell stopped. They still wear the mail.' },
  archer: { name: 'Deserter Bowman', sprite: 'en.archer', hp: 34, acc: 7, dice: '1d8', dmg: 3, guard: 13, body: 11, will: 11, speed: 11, range: 9, abilities: ['e_aimed'], xp: 25, r: 12,
    lore: 'Keeps to the back. Watch for the long draw.' },
  hesk: { name: 'Captain Hesk', sprite: 'en.hesk', hp: 110, acc: 7, dice: '1d10', dmg: 4, guard: 16, body: 15, will: 14, speed: 11, range: 0, abilities: ['e_sweep'], power: 0, xp: 70, r: 14, ccResist: 0.5,
    lore: 'Sergeant of the East Gate until he decided a bridge was a better living than a wall.' },
  thrall: { name: 'Hushed Thrall', sprite: 'en.thrall', hp: 95, acc: 8, dice: '2d6', dmg: 5, guard: 13, body: 13, will: 14, speed: 10, range: 0, abilities: ['e_grasp'], xp: 30, r: 12,
    lore: 'Someone the Hush finished with. The mouth still moves.' },
  husk: { name: 'Hushed Husk', sprite: 'en.husk', hp: 34, acc: 8, dice: '1d8', dmg: 3, guard: 12, body: 12, will: 13, speed: 11, range: 0, xp: 0, r: 11,
    lore: 'Called up out of the bronze for a few breaths. It will not last, but it does not need to.' },
  wisp: { name: 'Hush-wisp', sprite: 'en.wisp', hp: 56, acc: 9, dice: '1d10', dmg: 6, guard: 14, body: 10, will: 15, speed: 9, range: 8, abilities: ['e_unvoice'], power: 2, xp: 30, r: 10,
    lore: 'A knot of silence that drifts toward voices. It takes them.' },
  bogmother: { name: 'The Bog-Mother', sprite: 'en.bogmother', hp: 420, acc: 9, dice: '2d8', dmg: 8, guard: 14, body: 17, will: 12, speed: 8, range: 0, abilities: ['e_spit', 'e_brood'], power: 3, xp: 130, r: 22, ccResist: 0.5, boss: true,
    phases: [{ below: 0.5, ability: 'e_brood' }],
    lore: 'Every leech in the Fenward is hers. She is older than the causeway.' },
  sexton: { name: 'Brass Sexton', sprite: 'en.sexton', hp: 230, acc: 10, dice: '2d8', dmg: 6, guard: 17, body: 17, will: 12, speed: 9, range: 0, abilities: ['e_slam'], power: 4, xp: 90, r: 16, ccResist: 0.5,
    lore: 'A Chimewright automaton built to ring the hours. It rings them on whatever is nearest.' },
  tam: { name: 'Tam Marrin', sprite: 'en.tam', hp: 260, acc: 10, dice: '2d8', dmg: 7, guard: 15, body: 15, will: 13, speed: 10, range: 0, abilities: ['e_grasp', 'e_sweep'], power: 2, xp: 60, r: 13, ccResist: 0.5,
    lore: 'A bell-hand, nine years Hushed. He still wears a gate badge.' },
  gatewarden: { name: 'The Gatewarden', sprite: 'en.gatewarden', hp: 430, acc: 11, dice: '2d10', dmg: 8, guard: 18, body: 18, will: 14, speed: 9, range: 0, abilities: ['e_sweep', 'e_slam'], power: 5, xp: 160, r: 20, ccResist: 0.5, boss: true,
    lore: 'The first Sexton and the largest. It was told to let no one into the Vault, and no one has told it otherwise.' },
  cantor: { name: 'The Hollow Cantor', sprite: 'en.cantor', hp: 620, acc: 11, dice: '2d8', dmg: 6, guard: 16, body: 15, will: 19, speed: 9, range: 8, abilities: ['e_toll', 'e_stillness', 'e_call'], power: 8, xp: 300, r: 16, ccResist: 0.4, boss: true,
    phases: [{ below: 0.66, ability: 'e_call' }, { below: 0.33, ability: 'e_call' }],
    lore: 'Cantor Corvane gave his own voice to keep the bell quiet. What is left of him sings in the gaps.' },
};
for (const [id, e] of Object.entries(ENEMIES)) e.id = id;

export const DIFFICULTY = {
  story:  { name: 'Story',  desc: 'Enemies are frailer and hit softer. For the tale.', hp: 0.8,  dmg: 0.75, acc: -1 },
  normal: { name: 'Normal', desc: 'Tuned so a sensible party wins most fights and has to think in a few.', hp: 1, dmg: 1, acc: 0 },
  hard:   { name: 'Hard',   desc: 'Enemies are tougher and more accurate. Use pause.', hp: 1.15, dmg: 1.1, acc: 1 },
};
