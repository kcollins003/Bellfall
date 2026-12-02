// Epilogue slides, assembled from what the game remembers. A slide may name a picture (`art`: an asset id) to show beside its words.
export function epilogue(s) {
  const f = s.flags, q = id => (s.quests[id] && s.quests[id].done ? s.quests[id].outcome : null);
  const has = id => s.party.includes(id), appr = id => (s.chars[id] ? s.chars[id].approval : 0);
  const out = [];
  const end = s.ending;
  if (end === 'ring') out.push({ title: 'The Bell Rings', art: 'slide.ring', text: `The Low Bell rang the hour that evening, and every hour after. Birds came back to the Fenward within the week. In Brinemoor they call you the Ringer, and they do not ask what the bell is made of. ${f.ledger_kept ? 'You know. The ledger is in your pack, and one day someone will have to read it aloud.' : 'Perhaps it is better that way.'}` });
  if (end === 'break') out.push({ title: 'The Bell Breaks', art: 'slide.break', text: `The dead of Brinemoor went wherever the dead go when no one is holding them. The Hush did not rush in. It came the way a tide comes: a street at a time. Reeve Aldith began counting carts. ${f.ledger_kept ? 'She had you read her the ledger first, start to finish, and did not interrupt once.' : 'She never did learn why you did it.'}` });
  if (end === 'take') out.push({ title: 'The Carried Voice', art: 'slide.take', text: `There is no bell in Brinemoor now. There is you. Where you walk, the Hush stays back about the length of a shout, and the eighth note hums behind your teeth when you are tired. It will hold for as long as you do. Nobody has asked yet what happens after that.` });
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
    out.push({ title: 'Odo Marrin', art: 'port.odo', text: t });
  }
  if (has('sable')) {
    let t = end === 'break' ? `Sable bought the first round in the Dry Rope and the second. "To the dead," she said. "First honest wage they ever got: nothing, and their freedom."` : end === 'ring' ? (appr('sable') >= 2 ? `Sable stayed, which surprised her more than anyone. "Somebody has to keep an eye on what you people do with that bell."` : `Sable was gone by morning. She left a note that said "You rang it" and nothing else.`) : `Sable laughed until she had to sit down. "You've made yourself the toll. You know that? Everybody pays you by standing near you."`;
    if (q('debts') === 'deal') t += ` Her reed-runner is back on the water, repainted, and renamed the Third Share.`;
    out.push({ title: 'Sable Wren', art: 'port.sable', text: t });
  }
  if (has('ilse')) {
    const t = end === 'take' ? `Ilse walks a little behind you with Oren's ledger open, reading the names aloud, one page a day. "So they're said by someone," she says. "It was always supposed to be a living voice."` : end === 'break' ? (f.ledger_kept ? `Ilse carved every name in the ledger into the stones of the bell tower. It took her the winter. Brinemoor's children learn their letters from it now.` : `Ilse tried to write down the names from memory. She got four hundred and eleven before she had to stop.`) : `Ilse stayed in the Foundry for a month, trying to find a way to tune the bell to something else. She has not found one yet. She writes to you about it.`;
    out.push({ title: 'Ilse Venn', art: 'port.ilse', text: t });
  }
  out.push({ title: 'End of Chapter One', art: 'slide.end', text: `Thank you for playing the Bellfall slice. The shrine in the Fenward was dedicated "To the Listeners Below, who keep our names". Chapter Two goes to ask them.` });
  return out;
}

/** Slides shown between chapters. */
export function interlude(s, n) {
  if (n === 2) {
    const sl = epilogue(s); sl.pop();
    sl.push({ title: 'Chapter Two: The Listeners Below', art: 'slide.ch2', text: `The fen shrine was raised "To the Listeners Below, who keep our names". A month after the Vault, a ferry leaves Brinemoor pier for the Reedmere, where a village on stilts has never needed a bell. You are on it.` });
    return sl;
  }
  return [{ title: 'Chapter Three: The Quiet Deep', art: 'slide.ch3', text: s.flags.warden_answered ? `The Listeners have let you pass. Below their hall the stair has no landings and the dark has no echo. Whatever the Hush was only the edge of is down there, turning over in its sleep.` : `You went through a Listener to get here, and the names it kept are gone for good. Below its hall the stair has no landings and the dark has no echo. Nothing is holding the Still down now but you.` }];
}

/** The final epilogue, after Chapter Three. */
export function finale(s) {
  const f = s.flags, has = id => !!s.chars[id], appr = id => (s.chars[id] ? s.chars[id].approval : 0), bell = s.ending, end = s.finale, out = [];
  if (end === 'compact') out.push({ title: 'The New Compact', art: 'slide.compact', text: `A new bell was cast at Brinemoor, in the open, with the whole town watching the pour. Its roll hangs in the tower where anyone may read it, and no name goes into the bronze that was not given by someone who loved it. ${bell === 'break' ? 'You broke one bell and raised another. People argue about which of those was the mistake.' : bell === 'take' ? 'You hung the Tongue in it yourself, and for the first night in months slept without humming.' : 'It rings the hours, and under it the Listeners are fed, and this time they agreed to the menu.'}` });
  if (end === 'rite') out.push({ title: 'The Rite', art: 'slide.rite', text: `It spread the way songs spread. Stiltwick taught Brinemoor, and Brinemoor taught the causeway inns, and within a year there was not a town in the Reach where you could walk at sunset without hearing the dead named aloud. ${bell === 'ring' ? 'The Low Bell was let fall silent on purpose this time, and nothing came.' : bell === 'take' ? 'You set the Tongue down on the Stiltwick pier one evening and found you did not need to pick it up again.' : 'It is slow, and it takes every evening of every life. Nobody has yet called that too high a price.'}` });
  if (end === 'seat') out.push({ title: 'The Listener', art: 'slide.seat', text: `You did not come back up. In the Reach they say that when you speak a dead friend's name aloud at dusk you can sometimes hear, very far down, someone say "Go on". ${bell === 'take' ? 'The Tongue hangs behind the seat. It rings whenever a name is given freely, which is more often than you had feared.' : 'The Still sleeps. The Hush has drawn back to the edges of maps.'}` });
  out.push({ title: 'Stiltwick', art: 'slide.ch2', text: `${f.warden_slain ? 'The night the Warden fell, four thousand names went out of the world. Stiltwick has been writing down every one anyone can remember. There are gaps. There will always be gaps.' : 'The Warden of Names still keeps its hall. Stiltwick children are taken down the Heron Stair once, at ten years old, to be introduced.'} ${f.pip_told ? 'Marl says "Pip" first, every sunset, before the roll begins.' : f.pip_withheld ? 'Marl is gentler than she was, and emptier, and does not know why.' : ''} ${f.quay_dead ? 'Tolliver Quay\'s bronze was carried back to the stair-head and hammered home.' : f.pickers_done ? 'Tolliver Quay was last seen pricing the bells of Harrowmouth.' : ''}` });
  const q = id => (s.quests[id] && s.quests[id].done ? s.quests[id].outcome : null);
  const extra = { odo: { returned: ' Four men stand the East Gate again who had forgotten how, and he drills them harder than anyone.', judged: ' He keeps a muster-roll with four names struck through, and reads those too.', released: ' He still looks east some evenings, counting men who are not his any more.' }[q('muster')] || '', sable: { burned: ' She never did replace the boat.', paid: ' The receipt hangs over her bunk.', stolen: ' The Third Share is the fastest hull on the Reedmere and has never once paid duty.', taken: ' The Third Share is hers again, with a new notch in the gunwale.' }[q('share')] || '', ilse: q('eighth') === 'learned' ? ' On the last page is one line of music: eight notes, with a mark over the eighth that means "only if offered".' : '' };
  if (has('odo')) out.push({ title: 'Odo Marrin', art: 'port.odo', text: (end === 'compact' ? `Odo is Keeper of the Roll at Brinemoor now. He reads every new name aloud before it goes in the book, and he has never once been late.` : end === 'rite' ? `Odo says Tam's name at the East Gate every evening. The gate-hands have started saying theirs with him. ${appr('odo') >= 4 ? 'He calls it the best watch he ever stood.' : 'He does not talk about it.'}` : `Odo built a cairn at the head of the Heron Stair and stands a watch there one night in seven. Nobody asked him to.`) + extra.odo });
  if (has('sable')) out.push({ title: 'Sable Wren', art: 'port.sable', text: (end === 'compact' ? (appr('sable') >= 3 ? `Sable called the new bell "a better-run racket" and then, to everyone's surprise, took the contract to guard its bronze.` : `Sable left the Reach the week the new bell was hung. "Third one I've watched you people build," her note said.`) : end === 'rite' ? `Sable runs the Reedmere ferry now, carrying singers out to the far villages. She charges for the crossing and nothing for the names.` : `Sable poles a boat to the stair-head twice a year and shouts the news down it. She says she is only testing the echo.`) + extra.sable });
  if (has('ilse')) out.push({ title: 'Ilse Venn', art: 'port.ilse', text: `Ilse wrote it all down: the Compact, the ledger, the Vault, the Deep. ${f.ledger_kept ? 'She bound Oren\'s ledger into the front of it.' : 'She left the first pages blank, for the names that were burned.'} There are forty copies now. She is making more.${extra.ilse}` });
  if (has('veyra')) out.push({ title: 'Veyra Oon', art: 'port.veyra', text: end === 'rite' ? `Veyra has walked the whole Reach teaching the roll, and has revised her opinion of the outside world to "loud, but teachable".` : end === 'seat' ? `Veyra says the roll at the stair-head now instead of the pier, so that you can hear it properly.` : `Veyra went home to Stiltwick. She says the roll as she always has. ${f.warden_slain ? 'It is shorter than it was.' : 'Lately, something answers.'}` });
  if (q('king') === 'named') out.push({ title: 'The King', art: 'port.king', text: `Nobody will ever know what he was king of. But a name went into the Still attached to someone, and the Still, which ends everything, could not end that. Veyra's people have added him to the roll, under the name you gave.` });
  out.push({ title: 'Bellfall', art: 'slide.end', text: `The end. Thank you for playing. Your save stays where it is: you can load it to walk the Reach, or begin again and choose differently.` });
  return out;
}
