// Talking to companions in the party (tap their portrait, then Talk).
export default {
  talk_odo: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'odo', t: `Something on your mind?`, c: [
        { t: `Tell me about the gate watch.`, to: 'watch' },
        { t: `Your brother.`, to: 'tam', if: '!flag:tam_done' },
        { t: `Tam.`, to: 'tam_done', if: 'flag:tam_done' },
        { t: `What do you make of all this?`, to: 'think' },
        { t: `That's all.` }] },
      watch: { s: 'odo', t: `Twenty years. You stand on a wall so that people asleep behind it never have to learn what's in front of it. That's the whole job. Hesk forgot the second half.`, to: 'a' },
      tam: { s: 'odo', t: `Younger than me by eight years. Voice like a cracked jug, and the Chimewrights took him anyway. Proud as a cockerel in that robe. If he's in that Foundry, I want to be the one who finds him.`, to: 'a' },
      tam_done: { if: 'flag:tam_rest', else: 'tam_slain', s: 'odo', t: `He knew me. At the end he knew me. I'll carry that the rest of my days, and gladly.`, to: 'a' },
      tam_slain: { s: 'odo', t: `It needed doing. I keep telling myself it needed doing.`, to: 'a' },
      think: { if: 'flag:ledger_kept|flag:ledger_burned', else: 'think0', s: 'odo', t: `A wall built out of our own dead. I've been guarding a graveyard and calling it a town. I don't know what to do with that, so I'll do my job until I do.`, to: 'a' },
      think0: { s: 'odo', t: `Find the Tongue, hang it, ring it. Simple orders are the ones that get followed.`, to: 'a' },
    },
  },
  talk_sable: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'sable', t: `If this is about my cut, the answer's "more".`, c: [
        { t: `How did you end up running the fen?`, to: 'fen' },
        { t: `Hesk.`, to: 'hesk', if: '!flag:bridge_clear' },
        { t: `What do you make of all this?`, to: 'think' },
        { t: `That's all.` }] },
      fen: { s: 'sable', t: `My gran poached it, my mother smuggled it, and the toll-house taxed both of them poor. I just cut out the middle. Nobody's ever been hurt by an eel that didn't pay duty.`, to: 'a' },
      hesk: { s: 'sable', t: `He used to wave my boat through for a cut. Then the bell stopped, and he decided why take a cut when you can take the boat. I'm not angry. I'm owed. It's different.`, to: 'a' },
      think: { if: 'flag:ledger_kept|flag:ledger_burned', else: 'think0', s: 'sable', t: `So the whole town's been living off its dead and calling it piety. And they called me a thief. At least the eels consented to nothing either way.`, to: 'a' },
      think0: { s: 'sable', t: `Bells, reeves, sergeants. Everyone in Brinemoor is very sure the bell is on their side. Nobody's asked the bell.`, to: 'a' },
    },
  },
  talk_ilse: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'ilse', t: `Oh! Yes? Sorry. I was listening for something.`, c: [
        { t: `Tell me about the Chimewrights.`, to: 'cw' },
        { t: `Your master's ledger.`, to: 'ledger', if: '!flag:ledger_kept !flag:ledger_burned' },
        { t: `What do you make of all this?`, to: 'think' },
        { t: `That's all.` }] },
      cw: { s: 'ilse', t: `We cast bells that do things. Call rain, calm cattle, hold a river in its bed. The Low Bell was the greatest of them. Master Oren would never tell me what it was tuned to. I thought he was being modest.`, to: 'a' },
      ledger: { s: 'ilse', t: `Every Chimewright keeps one. Alloy, pour, tuning. It's how you mend a bell a century later. His will be in the Foundry reliquary, behind a brass door. The Sextons keep the key.`, to: 'a' },
      think: { if: 'flag:ledger_burned', else: 'think1', s: 'ilse', t: `You burned their names. I understand why. I'm still going to say every one I can remember, every night, out loud. You don't have to listen.`, to: 'a' },
      think1: { if: 'flag:ledger_kept', else: 'think0', s: 'ilse', t: `I'd rather know. Even this. Especially this. A kind lie is still someone deciding what you're allowed to grieve.`, to: 'a' },
      think0: { s: 'ilse', t: `The bell isn't broken. Bells don't stop mid-toll. Someone stopped it, and I want to know what frightened them more than the Hush.`, to: 'a' },
    },
  },
};
