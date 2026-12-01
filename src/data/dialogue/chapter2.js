// Chapter Two: The Listeners Below.
export default {
  ch2_intro: {
    start: [['', 'a']],
    nodes: {
      a: { fx: 'quest:listeners:1 xp:350', s: 'narrator', t: `Three days by ferry up the Reedmere. The village of Stiltwick stands on a thousand black legs over the water, and from every doorway comes the same low sound: people reciting.`, to: 'b' },
      b: { if: 'flag:bell_take', else: 'c', s: 'narrator', t: `The Tongue hums against your ribs. Here, for the first time since the Vault, something hums back.`, to: 'c' },
      c: { if: 'party:ilse', else: 'd', s: 'ilse', t: `Names. They're saying names. Every one of them, out loud, to the water. This is what the bell replaced.`, to: 'd' },
      d: { if: 'known:ilse', else: 'e', s: 'narrator', t: `A ferryman mentions a Chimewright tuning-stone still standing in the Drowned Orchard, east of here. Ilse has gone very quiet.`, fx: 'quest:eighth:start', to: 'e' },
      e: { if: 'known:odo', else: 'f', s: 'narrator', t: `The same ferryman has carried men in East Gate mail out to that orchard. Deserters. Odo asks how many, and then does not say anything else.`, fx: 'quest:muster:start', to: 'f' },
      f: { if: 'known:sable', s: 'narrator', t: `And tied up at an Assessor's hard out there, impounded for unpaid duty: a fast little reed-runner. Sable knows the name-plate.`, fx: 'quest:share:start' },
    },
  },
  dallow: {
    start: [['flag:stair_open', 'open'], ['quest:listeners:3', 'seal'], ['stage:listeners:2', 'wait'], ['', 'a']],
    nodes: {
      a: { s: 'dallow', t: `So you're the one from Brinemoor. We heard the bell's story end, all the way up here. I am Dallow; I speak for Stiltwick. We never had a bell. We have breath, and we use it.`, fx: 'quest:listeners:1', to: 'b' },
      b: { if: 'flag:bell_ring', else: 'b2', s: 'dallow', t: `You rang it again. Then Brinemoor is still paying in its dead, and the Listeners are still being fed by force. They do not like it any better than the dead do.`, to: 'c' },
      b2: { if: 'flag:bell_break', else: 'b3', s: 'dallow', t: `You broke it. Good. Hard, and good. But the Listeners have gone unpaid for a month now, and under them something has started to turn over in its sleep.`, to: 'c' },
      b3: { s: 'dallow', t: `You carry it. I can hear it from here. One voice doing the work of thousands. Under the Listeners something has started to turn over in its sleep, and it has noticed you.`, to: 'c' },
      c: { s: 'dallow', t: `The Heron Stair goes down to the Listeners' hall. I keep it sealed. Lately things have been coming up it, and Tolliver Quay's brass-pickers are camped at the top prising the old bronze off the stair-head.`, c: [
        { t: `Who are the Listeners?`, to: 'who' },
        { t: `Open the Stair. I'm going down.`, to: 'price' }] },
      who: { s: 'dallow', t: `The first dead of the Reach. They keep every name given to them, and while a name is kept the Hush cannot have that person. We give ours freely, every night. Brinemoor's Chimewrights found it quicker to take.`, to: 'c' },
      price: { s: 'dallow', t: `Get Quay off my stair-head and the Heron Seal is yours. I don't care how. He has a buyer for every bell in the Reach and no notion what the bronze was holding shut.`, fx: 'quest:listeners:2' },
      wait: { s: 'dallow', t: `Quay's camp is east along the causeway, south of the path. Mind the reed-beds on the way. The stalkers are nesting.` },
      seal: { s: 'dallow', t: `Quay's gone from the stair-head? Then here is the Heron Seal, and the gate is open. Go down gently. They were people once, and they have been patient a very long time.`, fx: 'give:stair_key flag:stair_open quest:listeners:4 xp:100' },
      open: { s: 'dallow', t: `The Stair is open. Speak plainly down there. They can hear a lie the way you can hear a cracked cup.` },
    },
  },
  oon: {
    start: [['flag:oon_knot', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'oon', t: `Come where I can smell you. Mm. Bell-bronze and fen mud. I am Oon. I spoke the roll of Stiltwick for sixty years, and now the names slide off me like eels.`, c: [
        { t: `What is the roll?`, to: 'roll' },
        { t: `You're losing names. Is it the Hush?`, to: 'hush' },
        { t: `Rest, Mother.` }] },
      roll: { s: 'oon', t: `Every soul who ever died here, said aloud, sunset to moonrise. The Listeners hear, and keep them. Veyra says it now. She's quicker than I was. Don't tell her.`, to: 'a' },
      hush: { s: 'oon', t: `It's age, child. Not everything is a monster. But take this. My knot. A knot for every name. I can't read it any more, and where you're going you'll want something that remembers.`, fx: 'give:oons_knot flag:oon_knot', to: 'again' },
      again: { s: 'oon', t: `Go on. And if the Listeners ask after Oon, tell them I'm coming, but I'm taking my time.`, c: [
        { t: `Is there anything you need, Mother?`, to: 'chair', if: '!started:chair' },
        { t: `I brought the wax.`, to: 'seal', if: 'has:name_wax', fx: 'take:name_wax quest:chair:done:sealed give:grand_tonic approve:veyra:+1 approve:ilse:+1 flag:oon_sealed' },
        { t: `Rest well.` }] },
      chair: { s: 'oon', t: `One thing. There's old skep-wax in the Drowned Orchard. We seal a name in it when the owner can't be trusted to keep it. Bring me some. I'd like mine put by before it slides off with the rest.`, fx: 'quest:chair:start' },
      seal: { s: 'oon', t: `(She presses her thumb into the wax and says a name you have never heard anyone call her.) There. Now I can forget in peace. Take this for your trouble, and don't look so solemn.` },
    },
  },
  gull: {
    start: [['', 'a']],
    nodes: { a: { s: 'gull', t: `Gull. I sell what floats past. Cordial, blades, a coat of plate that swims better than you do.`, c: [{ t: `Let's see it.`, fx: 'shop:gull' }, { t: `Not now.` }] } },
  },
  marl: {
    start: [['done:unsaid:told', 'd_told'], ['done:unsaid', 'd_with'], ['has:moor_post', 'have'], ['started:unsaid', 'wait'], ['', 'a']],
    nodes: {
      a: { s: 'marl', t: `I had a boy. He drowned off the east posts four winters back. I said his name at the roll every night. And a week ago I opened my mouth for it, and there was nothing there.`, to: 'b' },
      b: { s: 'marl', t: `Nobody else can find it either. He cut it into a mooring post once, with his father's knife. Out past the reed-beds. I can't go. I can't look at that water.`, c: [
        { t: `I'll find the post.`, fx: 'quest:unsaid:start' }, { t: `I'm sorry.` }] },
      wait: { s: 'marl', t: `East, past the reed-beds, on the little rise. The old mooring posts.` },
      have: { s: 'marl', t: `That's his knife-work. I'd know it anywhere. What does it say? Please.`, c: [
        { t: `Pip. His name was Pip.`, to: 'told', fx: 'take:moor_post quest:unsaid:done:told approve:ilse:+1 approve:odo:+1 approve:veyra:+2 flag:pip_told' },
        { t: `(Say nothing. Some griefs are kinder forgotten.)`, to: 'with', fx: 'take:moor_post quest:unsaid:done:withheld approve:sable:+1 approve:veyra:-2 approve:ilse:-1 flag:pip_withheld' },
        { t: `Not yet.` }] },
      told: { s: 'marl', t: `Pip. Pip. Oh, there you are. Pip. I'll say it till I've no breath left.` },
      with: { s: 'narrator', t: `You tell her the post was worn smooth. She nods slowly, and something in her face lets go. You are not sure it was yours to loosen.` },
      d_told: { s: 'marl', t: `Pip. First on the roll, every night. Thank you.` },
      d_with: { s: 'marl', t: `Do I know you? Forgive me. I've been forgetting things.` },
    },
  },
  moor_post: {
    start: [['has:moor_post|done:unsaid', 'gone'], ['started:unsaid', 'a'], ['', 'idle']],
    nodes: {
      idle: { s: 'narrator', t: `A row of rotten mooring posts on a rise that was once a shoreline. Children have carved things in them.` },
      a: { s: 'narrator', t: `A row of old mooring posts. On the third, cut deep with a blade too big for the hand that held it: PIP. You work the post loose.`, fx: 'give:moor_post quest:unsaid:2' },
      gone: { s: 'narrator', t: `The other posts say other things. BERRO. WET HEN. I WAS HERE.` },
    },
  },
  veyra: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'veyra', t: `You have a bell on your breath, stranger. I'm Veyra Oon. I speak the roll here. Dallow says you mean to go down the Stair.`, c: [
        { t: `Come with us. You know how to talk to them.`, to: 'join' },
        { t: `What would the Listeners want with us?`, to: 'want' },
        { t: `Later.` }] },
      want: { s: 'veyra', t: `To be asked, for once. Everyone above has spent two hundred years taking from them or paying them. Nobody has gone down and simply spoken.`, to: 'a' },
      join: { s: 'veyra', t: `I have never been further than the east posts. Very well. But I say the roll at sunset wherever we are, and you will all be quiet for it.`, fx: 'join:veyra flag:veyra_joined' },
    },
  },
  hearth: {
    start: [['', 'a']],
    nodes: { a: { s: 'narrator', t: `The hearth-brazier of Stiltwick, never let go out. Companions who are not walking with you wait here.`, c: [{ t: `Choose who travels with you.`, fx: 'party' }, { t: `Rest a while.`, fx: 'heal' }, { t: `Leave.` }] } },
  },
  stair_gate: {
    start: [['', 'a']],
    nodes: { a: { s: 'narrator', t: `The gate at the head of the Heron Stair, bound shut with blue cord and Speaker Dallow's seal. Cold air comes up through the bars.` } },
  },
  quay: {
    start: [['flag:pickers_done', 'gone'], ['flag:met_quay', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'quay', t: `Easy, now. Tolliver Quay, licensed salvage. That's Chimewright bronze in the stair-head, four hundredweight, and no Chimewrights left to mind. You'll be wanting a share, or wanting me gone.`, fx: 'flag:met_quay', to: 'again' },
      again: { s: 'quay', t: `Which is it?`, c: [
        { t: `Gone. That bronze is a door, and you're unhinging it.`, to: 'door' },
        { t: `Three hundred marks to pack up and leave.`, to: 'paid', check: 'gold:300', fx: 'gold:-300 flag:pickers_done flag:quay_paid resolve:r_pickers quest:listeners:3 xp:350' },
        { t: `I've seen what's under that stair. Stay and you'll be the first thing it meets.`, to: 'talked', check: 'skill:persuade:6', fx: 'flag:pickers_done flag:quay_talked resolve:r_pickers quest:listeners:3 xp:350' },
        { t: `Sable. Does he look solvent to you?`, to: 'sable', if: 'party:sable' },
        { t: `We'll talk later.` }] },
      door: { s: 'quay', t: `A door. To what, the cellar? Lads, the customer is declining to buy.`, fx: 'combat:r_pickers' },
      paid: { s: 'quay', t: `Now that is how civilised people settle a claim. Strike camp, lads. There's a bell in Harrowmouth nobody's watching.` },
      talked: { s: 'quay', t: `...You're not bluffing. I can always tell, it's my whole trade. Strike camp. Leave the haul, it'll slow us.` },
      sable: { s: 'sable', t: `He looks like a man who's borrowed against the bronze already. Quay, who's your buyer? Because if it's the Harrowmouth founders, I happen to know they pay in promises.`, to: 'sable2' },
      sable2: { s: 'quay', t: `...Wren. You always were bad for business. Fine. Half the haul stays, and we were never here.`, fx: 'flag:pickers_done flag:quay_talked resolve:r_pickers quest:listeners:3 xp:350 approve:sable:+2' },
      gone: { s: 'narrator', t: `Cold ashes and a great many boot-prints.` },
    },
  },
  first_roll: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A wall of names cut small and close, floor to vault. Near the bottom the hands change, and the cutting gets hurried, and then stops.`, c: [
        { t: `Read the last entries.`, to: 'read', check: 'skill:lore:5', if: '!flag:roll_read', fx: 'flag:roll_read xp:60' }, { t: `Move on.` }] },
      read: { s: 'narrator', t: `"The Chimewrights say a bell can do in a stroke what we do in a night. They say the dead will not mind. We have agreed to let them try." It is signed by the whole choir. None of them, you think, left this hall.` },
    },
  },
  name_door: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A door of pale bronze with no lock. Across it, cut very deep: SAY WHO YOU CARRY.`, c: [
        { t: `Veyra. The roll.`, to: 'veyra', if: 'party:veyra', fx: 'flag:name_door xp:300' },
        { t: `(Open Oren's ledger and read the names of Brinemoor.)`, to: 'ledger', if: 'flag:ledger_kept', fx: 'flag:name_door xp:300 approve:ilse:+1' },
        { t: `(Say the names you know: Tam Marrin. Pip. Corvane.)`, to: 'own', check: 'skill:lore:6', fx: 'flag:name_door xp:300' },
        { t: `Break it down.`, to: 'force', fx: 'flag:door_forced' },
        { t: `Step back.` }] },
      veyra: { s: 'veyra', t: `Anner Oon. Berro Tide. Callow Marsh-Hen... (It takes a long time. Nobody interrupts. Somewhere past the four-hundredth name, the door is simply open.)` },
      ledger: { s: 'narrator', t: `You read. Page after page of Brinemoor's dead, the ones nobody asked. The bronze grows warm. Past the last name it swings inward without a sound.` },
      own: { s: 'narrator', t: `Three names is not many. But they are ones you carried yourself, and the door seems to know the difference. It opens.` },
      force: { s: 'narrator', t: `The first blow rings through the whole Undercroft. In the stalls behind you, a great many heads turn.` },
    },
  },
  warden: {
    start: [['flag:warden_done', 'done'], ['flag:met_warden', 'ch'], ['', 'a']],
    nodes: {
      a: { fx: 'flag:met_warden', s: 'narrator', t: `The hall beyond is full of a single figure, robed in what you take for mist until you see it is writing: names, layered so deep they have become cloth. It turns a face like a worn coin.`, to: 'b' },
      b: { s: 'warden', t: `LIVING. YOU HAVE COME TO TAKE, OR TO PAY. THERE HAS NEVER BEEN A THIRD KIND.`, to: 'c' },
      c: { if: 'flag:bell_ring', else: 'c2', s: 'warden', t: `YOUR BELL RINGS AGAIN. WE ARE FED AGAIN, BY THE THROAT, LIKE GEESE. DO YOU THINK WE ASKED FOR THAT?`, to: 'ch' },
      c2: { if: 'flag:bell_break', else: 'c3', s: 'warden', t: `YOU BROKE THE BELL. WE ARE HUNGRY, AND FREE, AND UNDER US THE STILL IS WAKING BECAUSE WE ARE TOO WEAK TO SING IT DOWN.`, to: 'ch' },
      c3: { s: 'warden', t: `YOU CARRY THE TONGUE. ONE VOICE. YOU WILL LAST A LITTLE WHILE. THEN THE STILL COMES UP THROUGH YOU LIKE WATER THROUGH A CRACK.`, to: 'ch' },
      ch: { s: 'narrator', t: `The Warden of Names waits. It has had practice.`, c: [
        { t: `Neither. I came to ask. What do you need?`, to: 'ask', check: 'skill:persuade:6|flag:veyra_joined|flag:ledger_kept' },
        { t: `(Hold out the Tongue.) Hear it. It was given, not taken.`, to: 'ask', if: 'flag:bell_take' },
        { t: `What is the Still?`, to: 'still' },
        { t: `Stand aside. I'm going below.`, to: 'fight' }] },
      still: { s: 'warden', t: `WHAT THE HUSH IS THE BREATH OF. WE KEPT NAMES SO IT WOULD HAVE NOTHING TO END. THE BELL FED US SO WE COULD KEEP KEEPING. NOW WE STARVE, OR CHOKE, AND IT WAKES.`, to: 'ch' },
      ask: { s: 'warden', t: `...ASK. NO ONE HAS ASKED.`, to: 'ask2' },
      ask2: { s: 'warden', t: `WE NEED TO BE TOLD, NOT FED. A NAME SAID BY SOMEONE WHO KNEW IT. THAT IS ALL THE COMPACT EVER WAS, BEFORE YOUR BELL-MAKERS FOUND A SHORTER WAY. GO BELOW. STILL IT. THEN CHOOSE BETTER THAN THEY DID.`, fx: 'resolve:u_warden flag:warden_done flag:warden_answered give:name_stone xp:400 approve:veyra:+2 approve:ilse:+1 dialogue:warden_after' },
      fight: { s: 'warden', t: `THEN YOU ARE THE FIRST KIND.`, fx: 'combat:u_warden' },
      done: { s: 'narrator', t: `The hall is quiet. The way down is open.` },
    },
  },
  warden_after: {
    start: [['flag:warden_answered', 'a'], ['', 's']],
    nodes: {
      a: { s: 'narrator', t: `The Warden folds itself aside like a curtain. Behind it a stair goes down into a dark that has no echo.`, fx: 'quest:listeners:done:answered xp:600 chapter:3' },
      s: { s: 'narrator', t: `The Warden comes apart into names, thousands of them, drifting like ash. For a moment you can read them. Then you can't. Behind it, a stair goes down.`, to: 's2' },
      s2: { if: 'party:veyra', else: 's3', s: 'veyra', t: `That was two hundred years of my people. I will be saying them back for the rest of my life, and I don't know them all.`, fx: 'approve:veyra:-2', to: 's3' },
      s3: { s: 'narrator', t: `There is nothing left to do but go on.`, fx: 'quest:listeners:done:slain xp:600 chapter:3' },
    },
  },
  still: {
    start: [['flag:still_done', 'done'], ['flag:met_still', 'ch'], ['', 'a']],
    nodes: {
      a: { fx: 'flag:met_still quest:still:3', s: 'narrator', t: `The last chamber has no far wall. Where it should be there is a shape, or the lack of one: a place where the torchlight goes and does not come back. Your own breathing sounds borrowed.`, to: 'o' },
      o: { if: 'party:odo', else: 's', s: 'odo', t: `I've stood a wall against worse-looking things. Not against anything this patient. Shields up.`, to: 's' },
      s: { if: 'party:sable', else: 'i', s: 'sable', t: `For the record, I'd have settled for the boat.`, to: 'i' },
      i: { if: 'party:ilse', else: 'v', s: 'ilse', t: `It isn't evil. It's just the end of the sentence. We only have to make it wait.`, to: 'v' },
      v: { if: 'party:veyra', else: 'ch', s: 'veyra', t: `Say your own names, all of you. Out loud. Now. It cannot end what is being said.`, to: 'ch' },
      ch: { s: 'narrator', t: `The Still does not wait. Waiting is all it is.`, fx: 'combat:d_still' },
      done: { s: 'narrator', t: `The dark at the end of the chamber is only dark.` },
    },
  },
  still_dies: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `It does not die. It settles, the way silt settles, and the far wall of the chamber is suddenly a wall again. In its place stands an empty seat of worn stone.`, to: 'b' },
      b: { s: 'narrator', t: `It will sleep for as long as someone, somewhere, is listening. The seat is where the listening is done.` },
    },
  },
  final2: {
    start: [['done:still', 'after'], ['', 'a']],
    nodes: {
      after: { s: 'narrator', t: `The seat has been answered. It is only stone now, and it is no longer waiting for anyone.`, c: [
        { t: `Remember how it ended.`, fx: 'finale' }, { t: `Leave it be.` }] },
      a: { s: 'narrator', t: `The Listeners' seat. Whoever decides what the living owe the dead decides it here.`, to: 'o' },
      o: { if: 'party:odo', else: 's', s: 'odo', t: `Cast a new bell and put honest keepers on it. A wall works. I know walls.`, to: 's' },
      s: { if: 'party:sable', else: 'v', s: 'sable', t: `No more bells. No more anybody owning anybody's dead. If people want their ghosts kept, let them do the work.`, to: 'v' },
      v: { if: 'party:veyra', else: 'i', s: 'veyra', t: `Stiltwick has done it with breath alone for longer than Brinemoor has stood. I can teach it. It is not hard. It only takes every evening of your life.`, to: 'i' },
      i: { if: 'party:ilse', else: 'ch', s: 'ilse', t: `Whatever you choose, write it down this time. All of it. Where anyone can read it.`, to: 'ch' },
      ch: { s: 'narrator', t: `The seat is cold, and exactly your size.`, c: [
        { t: `Renew the Compact. A new bell, kept honestly, and the Listeners fed.`, to: 'compact', fx: 'approve:odo:+2 approve:sable:-2 approve:veyra:-1' },
        { t: `Teach the Rite. Let every town name its own dead, aloud, every night.`, to: 'rite', check: 'flag:veyra_joined|flag:ledger_kept|flag:pip_told', fx: 'approve:veyra:+2 approve:sable:+1 approve:ilse:+2' },
        { t: `Sit down. Take the seat, and listen.`, to: 'seat', fx: 'approve:ilse:+1 approve:odo:+1' },
        { t: `Not yet.` }] },
      compact: { s: 'narrator', t: `You speak the old terms into the stone, and add new ones: a keeper's oath, a public roll, no name taken that was not given. The Listeners accept. They have accepted worse.`, fx: 'quest:still:done:compact finale:compact' },
      rite: { s: 'narrator', t: `You say a name aloud. Then another. It is slow, and it is all there is to it. Far above, in Stiltwick, it is sunset, and for the first time the roll is answered.`, fx: 'quest:still:done:rite finale:rite' },
      seat: { s: 'narrator', t: `You sit. The stone is not cold after all. One by one, very politely, the dead of the Reach begin to tell you who they were.`, fx: 'quest:still:done:seat finale:seat' },
    },
  },
  talk_veyra: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'veyra', t: `Speak. I am listening. It is what I am for.`, c: [
        { t: `Tell me about the roll.`, to: 'roll' }, { t: `What do you make of the world outside the Reedmere?`, to: 'world' }, { t: `That's all.` }] },
      roll: { s: 'veyra', t: `Four thousand and eleven names. It takes from sunset to moonrise. I learned it before I learned to swim, which in Stiltwick is the wrong order.`, to: 'a' },
      world: { s: 'veyra', t: `Loud. Careless. You people will say anything, and almost none of it is anyone's name. But you came down here when you could have stayed up there. I am revising my opinion.`, to: 'a' },
    },
  },
};
