// Recruitable companions. Voices, banter and quests live in src/data/dialogue and src/data/banter.js.
export const COMPANIONS = {
  odo: {
    name: 'Odo Marrin', classId: 'vanguard', background: 'tollhand', spend: { might: 2, vigor: 2 }, look: 'odo',
    title: 'Sergeant of the East Gate',
    bio: 'Twenty years on the Brinemoor wall. Believes a kept oath is the only thing that holds a town together. His brother Tam went to the Foundry as a bell-hand nine years ago and did not come back.',
    likes: 'duty, honest dealing, protecting the town', dislikes: 'theft, broken oaths, cruelty',
    quest: 'tam',
  },
  sable: {
    name: 'Sable Wren', classId: 'shade', background: 'fenwalker', spend: { grace: 2, vigor: 1, wits: 1 }, look: 'sable',
    title: 'Fen-runner',
    bio: 'Ran untaxed eel and brass through the reed channels until Captain Hesk took the bridge and her boat with it. Trusts coin, distrusts anyone who says "for the good of the town".',
    likes: 'freedom, cleverness, a fair cut', dislikes: 'authority, sermons, being owned',
    quest: 'debts',
  },
  ilse: {
    name: 'Ilse Venn', classId: 'mender', background: 'ringer', spend: { presence: 2, vigor: 1, grace: 1 }, look: 'ilse',
    title: 'Last apprentice of the Chimewrights',
    bio: 'Came to Brinemoor to find out why her master\'s bell stopped. Would rather know a terrible thing than believe a comfortable one.',
    likes: 'truth, curiosity, mercy', dislikes: 'lies, burning books, needless killing',
    quest: 'ledger',
  },
  veyra: {
    name: 'Veyra Oon', classId: 'chanter', background: 'ringer', spend: { wits: 2, vigor: 1, grace: 1 }, look: 'veyra', gear: { weapon: 'reedpipe_staff', armor: 'vestment_plain' },
    title: 'Namekeeper of Stiltwick',
    bio: 'Granddaughter of Mother Oon and the last in Stiltwick who can speak the whole roll of the dead from memory. She has never left the Reedmere and is not sure the rest of the world deserves her.',
    likes: 'remembrance, patience, keeping your word', dislikes: 'salvagers, forgetting, haste',
    quest: 'unsaid',
  },
};
for (const [id, c] of Object.entries(COMPANIONS)) c.id = id;
