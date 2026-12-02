// Talking to companions in the party (tap their portrait, then Talk).
export default {
  talk_odo: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'odo', t: `*He falls into step beside you, eyes still on the road ahead.* Something on your mind? Say it while we're walking. I think better with my feet.`, c: [
        { t: `Tell me about the gate watch.`, to: 'watch' },
        { t: `Your brother.`, to: 'tam', if: '!flag:tam_done' },
        { t: `Tam.`, to: 'tam_done', if: 'flag:tam_done' },
        { t: `What do you make of all this?`, to: 'think' },
        { t: `That's all.` }] },
      watch: { s: 'odo', t: `Twenty years of it. People think a watchman is there to fight. He isn't. He stands on a wall so that the folk asleep behind it never have to find out what's in front of it. That's the whole of the job, both halves. *He grunts.* Hesk remembered the standing. He forgot who it was for.`, to: 'a' },
      tam: { s: 'odo', t: `Eight years younger than me. A voice like a cracked jug, and the Chimewrights took him anyway, the bell alone knows why. You should have seen him in that robe. Proud as a cockerel on a midden. *His jaw works.* If he's in that Foundry, in whatever state, I want it to be me that finds him. Not a stranger. Me.`, to: 'a' },
      tam_done: { if: 'flag:tam_rest', else: 'tam_slain', s: 'odo', t: `He knew me. *Odo says it to the road.* Right at the end, under all that grey, he looked up and he knew whose brother he was. I'll carry that the rest of my days. I'll carry it gladly.`, to: 'a' },
      tam_slain: { s: 'odo', t: `It needed doing. *He is quiet for twenty paces.* I keep telling myself it needed doing. I expect one of these mornings I'll wake up and believe it.`, to: 'a' },
      think: { if: 'flag:ledger_kept|flag:ledger_burned', else: 'think0', s: 'odo', t: `A wall built out of our own dead. Twenty years I've been guarding a graveyard and calling it a town. *He shakes his head like a dog coming out of water.* I don't know what to do with that. So I'll do my job until I do. It's got me through worse. No, it hasn't. But it's what I've got.`, to: 'a' },
      think0: { s: 'odo', t: `Find the Tongue. Hang it. Ring it. *He ticks them off on thick fingers.* I like simple orders. Simple orders are the ones that still get followed when everything's gone wrong.`, to: 'a' },
    },
  },
  talk_sable: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'sable', t: `*She doesn't turn round.* If this is about my cut, the answer is "more." If it isn't, I'm listening, which is free.`, c: [
        { t: `How did you come to run the fen?`, to: 'fen' },
        { t: `Hesk.`, to: 'hesk', if: '!flag:bridge_clear' },
        { t: `What do you make of all this?`, to: 'think' },
        { t: `That's all.` }] },
      fen: { s: 'sable', t: `My gran poached it. My mother smuggled across it. The toll-house taxed the pair of them into the ground and called it order. *She shrugs.* All I did was cut out the middle. Nobody has ever been hurt by an eel that didn't pay duty. I've looked. I checked the eel.`, to: 'a' },
      hesk: { s: 'sable', t: `He used to wave my boat through for a cut, and a civil arrangement it was. Then the bell stopped, and he looked about him and thought: why take a cut, when a man could take the boat? *Her voice stays light.* I'm not angry. People always think I'm angry. I'm owed. It's a different thing, and it lasts a great deal longer.`, to: 'a' },
      think: { if: 'flag:ledger_kept|flag:ledger_burned', else: 'think0', s: 'sable', t: `So the whole town has been living off its own dead and calling it piety. *A short, unamused laugh.* And they called me a thief. I took cargo. Cargo doesn't have a mother. At least nobody I ever robbed was asked to be grateful for it.`, to: 'a' },
      think0: { s: 'sable', t: `Bells, reeves, sergeants. Everybody in Brinemoor is perfectly sure the bell is on their side. *She tilts her head toward the tower, far behind.* I notice nobody has asked the bell.`, to: 'a' },
    },
  },
  talk_ilse: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'ilse', t: `Oh! *She startles badly, then laughs at herself.* Yes? Sorry. I was listening for something. I'm always listening for something now. Go on.`, c: [
        { t: `Tell me about the Chimewrights.`, to: 'cw' },
        { t: `Your master's ledger.`, to: 'ledger', if: '!flag:ledger_kept !flag:ledger_burned' },
        { t: `What do you make of all this?`, to: 'think' },
        { t: `That's all.` }] },
      cw: { s: 'ilse', t: `We cast bells that do things. Not grand things, mostly. A bell to call rain down a valley. A bell that settles cattle in a storm. One that holds a river in its bed. *Her face softens.* The Low Bell was the greatest any of us ever made. Master Oren would never tell me what it was tuned against. I thought he was being modest. I'd give a great deal to still think that.`, to: 'a' },
      ledger: { s: 'ilse', t: `Every Chimewright keeps one for every bell. The alloy, the pour, the tuning, and the reasons, in his own hand. It's how you mend a bell a hundred years after the man who made it is dust. *She chews her lip.* His will be in the Foundry reliquary, behind a brass door. The Sextons keep the key, and Sextons are not known for lending things.`, to: 'a' },
      think: { if: 'flag:ledger_burned', else: 'think1', s: 'ilse', t: `You burned their names. *She says it without heat.* I understand why you did. I've made myself understand. But I'm going to say every one I can remember, every night, out loud, for as long as I have a voice. You don't have to listen. I'd just rather you knew what the muttering was.`, to: 'a' },
      think1: { if: 'flag:ledger_kept', else: 'think0', s: 'ilse', t: `I'd rather know. Even this. *She touches the book through her satchel.* Especially this. A kind lie is still somebody else deciding what you're allowed to grieve for, and I am so tired of being decided for.`, to: 'a' },
      think0: { s: 'ilse', t: `The bell isn't broken. I keep coming back to it. Bells crack, bells sour, bells go flat over a century. They do not stop between one stroke and the next. *She looks up at you.* Somebody stopped it. A person, with hands. And I want to know what frightened them more than the Hush did.`, to: 'a' },
    },
  },
};
