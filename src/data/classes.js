// Classes, attributes, skills, backgrounds. Pure data.
export const ATTRS = ['might', 'grace', 'vigor', 'wits', 'presence'];
export const ATTR_INFO = {
  might:    { name: 'Might',    desc: 'Raw strength. Adds half to Body defense. Used for feats of force in dialogue.' },
  grace:    { name: 'Grace',    desc: 'Speed and poise. Adds to Guard (up to your armor\'s limit), Sneak and initiative.' },
  vigor:    { name: 'Vigor',    desc: 'Toughness. Adds health every level and adds to Body defense.' },
  wits:     { name: 'Wits',     desc: 'Sharpness. Adds to Lore and Tinker, and half to Will defense.' },
  presence: { name: 'Presence', desc: 'Force of self. Adds to Persuade and to Will defense.' },
};
export const SKILLS = {
  persuade: { name: 'Persuade', attr: 'presence', desc: 'Talk people round.' },
  sneak:    { name: 'Sneak',    attr: 'grace',    desc: 'Go unseen and unheard.' },
  lore:     { name: 'Lore',     attr: 'wits',     desc: 'Know the old things.' },
  tinker:   { name: 'Tinker',   attr: 'wits',     alt: 'grace', desc: 'Locks, traps and mechanisms.' },
};
export const ATTR_START_POINTS = 4;
export const ATTR_CAP = 4;

export const CLASSES = {
  vanguard: {
    name: 'Vanguard', primary: 'might', martial: true,
    desc: 'Shield-wall fighter. Holds enemies on themself and breaks their casts.',
    hpBase: 30, hpPer: 8,
    base: { might: 2, vigor: 1 },
    weapons: ['blade'], armors: ['light', 'medium', 'heavy'], shield: true,
    skills: { persuade: 1 },
    kit: ['v_bash', 'v_challenge'],
    tiers: { 2: ['v_cleave', 'v_bulwark'], 3: ['v_punish', 'v_secondwind'], 4: ['v_warcry', 'v_undying'], 5: ['v_quake', 'v_exec'], 6: ['v_holdline', 'v_ironhide'], 7: ['v_sunder', 'v_master'], 8: ['v_avalanche', 'v_lastwall'] },
    rec: { attrs: { might: 2, vigor: 2 }, talents: { 2: 'v_cleave', 3: 'v_punish', 4: 'v_warcry', 5: 'v_quake', 6: 'v_ironhide', 7: 'v_sunder', 8: 'v_avalanche' }, bumps: ['might', 'vigor'] },
    ai: 'defender',
    start: { weapon: 'militia_blade', offhand: 'plank_shield', armor: 'toll_mail' },
  },
  shade: {
    name: 'Shade', primary: 'grace', martial: true,
    desc: 'Knife-and-bow opportunist. Punishes distracted enemies; best at Sneak and Tinker.',
    hpBase: 22, hpPer: 6,
    base: { grace: 2, wits: 1 },
    weapons: ['dagger', 'bow'], armors: ['light', 'medium'], shield: false,
    skills: { sneak: 2, tinker: 2 },
    kit: ['s_backstab', 's_veil'],
    tiers: { 2: ['s_poison', 's_opportunist'], 3: ['s_hamstring', 's_evasion'], 4: ['s_flurry', 's_dirty'], 5: ['s_mark', 's_vanish'], 6: ['s_garrote', 's_aim'], 7: ['s_fan', 's_ghost'], 8: ['s_assassinate', 's_predator'] },
    rec: { attrs: { grace: 2, vigor: 1, wits: 1 }, talents: { 2: 's_poison', 3: 's_evasion', 4: 's_flurry', 5: 's_mark', 6: 's_aim', 7: 's_fan', 8: 's_assassinate' }, bumps: ['grace', 'vigor'] },
    ai: 'striker',
    start: { weapon: 'fen_knives', armor: 'reed_leathers' },
  },
  chanter: {
    name: 'Chanter', primary: 'wits', martial: false,
    desc: 'Bell-voiced caster. Area damage and control at range; fragile up close.',
    hpBase: 18, hpPer: 5,
    base: { wits: 2, presence: 1 },
    weapons: ['staff'], armors: ['light'], shield: false,
    skills: { lore: 2 },
    kit: ['c_knell', 'c_dirge'],
    tiers: { 2: ['c_lull', 'c_resonance'], 3: ['c_shatter', 'c_tempo'], 4: ['c_toll', 'c_ward'], 5: ['c_cataclysm', 'c_crescendo'], 6: ['c_rupture', 'c_deepvoice'], 7: ['c_thunder', 'c_composure'], 8: ['c_requiem', 'c_overtone'] },
    rec: { attrs: { wits: 2, vigor: 1, grace: 1 }, talents: { 2: 'c_resonance', 3: 'c_shatter', 4: 'c_ward', 5: 'c_cataclysm', 6: 'c_deepvoice', 7: 'c_thunder', 8: 'c_requiem' }, bumps: ['wits', 'vigor'] },
    ai: 'striker',
    start: { weapon: 'ash_staff', armor: 'chorister_robe' },
  },
  mender: {
    name: 'Mender', primary: 'presence', martial: false,
    desc: 'Healer and steadying hand. Keeps the party standing and rebukes the Hush.',
    hpBase: 24, hpPer: 6,
    base: { presence: 2, vigor: 1 },
    weapons: ['blade', 'staff'], armors: ['light', 'medium'], shield: true,
    skills: { persuade: 1, lore: 1 },
    kit: ['m_mend', 'm_rebuke'],
    tiers: { 2: ['m_hymn', 'm_smite'], 3: ['m_circle', 'm_rally'], 4: ['m_aegis', 'm_censure'], 5: ['m_miracle', 'm_radiance'], 6: ['m_benediction', 'm_devotion'], 7: ['m_massward', 'm_martyr'], 8: ['m_dawn', 'm_halo'] },
    rec: { attrs: { presence: 2, vigor: 1, grace: 1 }, talents: { 2: 'm_hymn', 3: 'm_circle', 4: 'm_aegis', 5: 'm_miracle', 6: 'm_devotion', 7: 'm_massward', 8: 'm_dawn' }, bumps: ['presence', 'vigor'] },
    ai: 'support',
    start: { weapon: 'bell_hammer', offhand: 'plank_shield', armor: 'reed_leathers' },
  },
};

export const BACKGROUNDS = {
  tollhand:  { name: 'Toll-hand',   desc: 'You collected road tolls and learned to read a liar.', skills: { persuade: 2, tinker: 1 } },
  fenwalker: { name: 'Fen-walker',  desc: 'You grew up poling the reed channels.',                skills: { sneak: 2, lore: 1 } },
  ringer:    { name: 'Bell-ringer', desc: 'You pulled rope in a chime-house and heard the old lessons.', skills: { lore: 2, persuade: 1 } },
  salvager:  { name: 'Salvager',    desc: 'You stripped drowned works for brass.',                skills: { tinker: 2, sneak: 1 } },
};

// AI behavior presets a player can assign per companion.
export const AI_PRESETS = {
  defender: { name: 'Defender', desc: 'Engages whoever threatens allies and holds them.' },
  striker:  { name: 'Striker',  desc: 'Focuses the leader\'s target, then the weakest enemy.' },
  support:  { name: 'Support',  desc: 'Heals and shields first, attacks when everyone is healthy.' },
  hold:     { name: 'Hold',     desc: 'Stands ground. Attacks only what comes into reach.' },
  manual:   { name: 'Manual',   desc: 'Does nothing unless ordered.' },
};
