// Epilogue slides, assembled from what the game remembers.
export function epilogue(s) {
  const f = s.flags, q = id => (s.quests[id] && s.quests[id].done ? s.quests[id].outcome : null);
  const has = id => s.party.includes(id), appr = id => (s.chars[id] ? s.chars[id].approval : 0);
  const out = [];
  const end = s.ending;
  if (end === 'ring') out.push({ title: 'The Bell Rings', text: `The Low Bell rang the hour that evening, and every hour after. Birds came back to the Fenward within the week. In Brinemoor they call you the Ringer, and they do not ask what the bell is made of. ${f.ledger_kept ? 'You know. The ledger is in your pack, and one day someone will have to read it aloud.' : 'Perhaps it is better that way.'}` });
  if (end === 'break') out.push({ title: 'The Bell Breaks', text: `The dead of Brinemoor went wherever the dead go when no one is holding them. The Hush did not rush in. It came the way a tide comes: a street at a time. Reeve Aldith began counting carts. ${f.ledger_kept ? 'She had you read her the ledger first, start to finish, and did not interrupt once.' : 'She never did learn why you did it.'}` });
  if (end === 'take') out.push({ title: 'The Carried Voice', text: `There is no bell in Brinemoor now. There is you. Where you walk, the Hush stays back about the length of a shout, and the eighth note hums behind your teeth when you are tired. It will hold for as long as you do. Nobody has asked yet what happens after that.` });
  const bridge = q('bridge');
  if (bridge === 'fight') out.push({ title: 'Gallows Bridge', text: `With Hesk dead the causeway opened, and the first grain carts in a month rolled into Brinemoor. Someone cut down the new rope on the gallows. Nobody put up another.` });
  else if (bridge === 'sable') out.push({ title: 'Gallows Bridge', text: `Gallows Bridge has a new keeper. The toll is a third of what the toll-house used to charge, nobody is asked what is under the tarpaulin, and Captain Hesk has discovered he is quite good at carrying crates.` });
  else if (bridge === 'talk') out.push({ title: 'Gallows Bridge', text: `Hesk held the bridge until the night the bell's fate was settled. Then he walked back to the East Gate with five men, laid his sword on the Reeve's table, and asked for whatever the law thought he had coming.` });
  else out.push({ title: 'Gallows Bridge', text: `Hesk still holds Gallows Bridge and still takes his toll. The causeway is open to anyone who can pay him. Most of Brinemoor cannot.` });
  const small = [];
  if (q('measures') === 'exposed') small.push(`Dunmore Pell paid his fine in front of the whole market, and Widow Carrow weighs every loaf in town now, whether or not she is asked.`);
  if (q('measures') === 'mercy') small.push(`Dunmore Pell gave back what he had shaved, sack by sack, at night, to doorsteps. Nobody ever said a word about it, which was the point.`);
  if (q('measures') === 'blackmail') small.push(`Dunmore Pell bought new weights. They are also light.`);
  if (q('lantern') === 'returned') small.push(`Old Ansel lights his father's lantern on the pier every dusk. He says the drowned can see it. He has started building a boat.`);
  if (q('lantern') === 'kept') small.push(`The Brinemoor pier is dark at night. Old Ansel still sits on it.`);
  if (f.stole_strongbox) small.push(`The Reeve never did find out who forced the gate strongbox. She has a guess, and she has decided not to make it out loud.`);
  if (small.length) out.push({ title: 'Small Things', text: small.join(' ') });
  if (has('odo')) {
    const tam = q('tam');
    let t = end === 'ring' ? `Odo went back to the East Gate and stood his watch.` : end === 'break' ? (appr('odo') >= 3 ? `Odo led the first carts out of Brinemoor himself, walking backwards half the way so he could keep an eye on the wall.` : `Odo did not speak to you for a long time after the bell broke. He organised the evacuation anyway. It was his job.`) : `Odo saluted you. He had not saluted anyone since his own sergeant died.`;
    t += tam === 'rest' ? ` He told his mother that Tam had written at last, and for once it was nearly true.` : tam === 'slain' ? ` He buried a badge under the East Gate and has not said whose.` : '';
    out.push({ title: 'Odo Marrin', text: t });
  }
  if (has('sable')) {
    let t = end === 'break' ? `Sable bought the first round in the Dry Rope and the second. "To the dead," she said. "First honest wage they ever got: nothing, and their freedom."` : end === 'ring' ? (appr('sable') >= 2 ? `Sable stayed, which surprised her more than anyone. "Somebody has to keep an eye on what you people do with that bell."` : `Sable was gone by morning. She left a note that said "You rang it" and nothing else.`) : `Sable laughed until she had to sit down. "You've made yourself the toll. You know that? Everybody pays you by standing near you."`;
    if (q('debts') === 'deal') t += ` Her reed-runner is back on the water, repainted, and renamed the Third Share.`;
    out.push({ title: 'Sable Wren', text: t });
  }
  if (has('ilse')) {
    const t = end === 'take' ? `Ilse walks a little behind you with Oren's ledger open, reading the names aloud, one page a day. "So they're said by someone," she says. "It was always supposed to be a living voice."` : end === 'break' ? (f.ledger_kept ? `Ilse carved every name in the ledger into the stones of the bell tower. It took her the winter. Brinemoor's children learn their letters from it now.` : `Ilse tried to write down the names from memory. She got four hundred and eleven before she had to stop.`) : `Ilse stayed in the Foundry for a month, trying to find a way to tune the bell to something else. She has not found one yet. She writes to you about it.`;
    out.push({ title: 'Ilse Venn', text: t });
  }
  out.push({ title: 'End of Chapter One', text: `Thank you for playing the Bellfall slice. The shrine in the Fenward was dedicated "To the Listeners Below, who keep our names". Chapter Two goes to ask them.` });
  return out;
}
