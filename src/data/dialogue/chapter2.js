// Chapter Two: The Listeners Below.
export default {
  ch2_intro: {
    start: [['', 'a']],
    nodes: {
      a: { fx: 'quest:listeners:1 xp:350', s: 'narrator', t: `Three days by ferry up the Reedmere, through water the colour of strong tea. Then Stiltwick, all at once, out of the mist: a village standing on a thousand black legs above the lake, its walkways hung with nets and blue cord. And from every doorway, as the ferry noses in, the same low sound, like bees in a wall. People reciting.`, to: 'b' },
      b: { if: 'flag:bell_take', else: 'c', s: 'narrator', t: `The Tongue hums against your ribs, as it has every hour since the Vault. Here, for the first time, something down under the water hums back.`, to: 'c' },
      c: { if: 'party:ilse', else: 'd', s: 'ilse', t: `*Ilse has gone to the rail, head on one side.* Names. They're saying names. Every one of them, out loud, to the water, like a lesson. *She turns, stricken and delighted at once.* This is it. This is the thing the bell was built to replace. They never stopped doing it by hand.`, to: 'd' },
      d: { if: 'known:ilse', else: 'e', s: 'narrator', t: `The ferryman, coiling his line, mentions that there is a Chimewright tuning-stone still standing out in the Drowned Orchard, east of here. Nobody has struck it in his lifetime. Ilse, who has not stopped talking for three days, goes very quiet.`, fx: 'quest:eighth:start', to: 'e' },
      e: { if: 'known:odo', else: 'f', s: 'narrator', t: `The same ferryman has carried men out to that orchard, too. Men in East Gate mail, with their badges turned inward. Odo asks how many. He is told. He does not ask anything else, and he does not speak again until the ferry is tied.`, fx: 'quest:muster:start', to: 'f' },
      f: { if: 'known:sable', s: 'narrator', t: `And tied up at an Assessor's hard on the far side, the ferryman adds, impounded for unpaid duty: a fast little reed-runner, very pretty lines. He describes the name-plate. Sable finishes the description for him.`, fx: 'quest:share:start' },
    },
  },
  dallow: {
    start: [['flag:stair_open', 'open'], ['quest:listeners:3', 'seal'], ['stage:listeners:2', 'wait'], ['', 'a']],
    nodes: {
      a: { s: 'dallow', t: `*A weathered man in a mantle of heron feathers is waiting at the head of the landing, leaning on a reed staff notched from end to end.* So you are the one from Brinemoor. We heard the bell's story end, all the way up here; the water carried it. I am Dallow. I speak for Stiltwick, when it wants speaking for. *He taps the staff once on the boards.* We never had a bell. We have breath, and we use it.`, fx: 'quest:listeners:1', to: 'b' },
      b: { if: 'flag:bell_ring', else: 'b2', s: 'dallow', t: `You rang it again. *He says it without judgment, the way a man reports the weather.* Then Brinemoor is still paying in its dead, and the Listeners are still being fed by force, the way you fatten a goose. I will tell you something for nothing. They do not like it any better than the dead do.`, to: 'c' },
      b2: { if: 'flag:bell_break', else: 'b3', s: 'dallow', t: `You broke it. *A slow nod.* Good. Hard, and good, and I would not have had the nerve. But the Listeners have gone unpaid a month now. And underneath them, where even we do not send our voices, something has begun to turn over in its sleep.`, to: 'c' },
      b3: { s: 'dallow', t: `You carry it. *His eyes go to your chest and stay there.* I can hear it from here. One living voice doing the work of thousands. I did not think that could be done. Under the Listeners, something has begun to turn over in its sleep. And I am sorry to tell you that it has noticed you in particular.`, to: 'c' },
      c: { s: 'dallow', t: `The Heron Stair goes down from here to the Listeners' hall. I keep it sealed, as the Speaker before me did, and hers. Lately things have been coming up it that have no business in the air. And as if that were not enough, a man named Tolliver Quay has camped his brass-pickers at the top and set them to prising the old bronze off the stair-head, plate by plate.`, c: [
        { t: `Who are the Listeners?`, to: 'who' },
        { t: `Open the Stair. I'm going down.`, to: 'price' }] },
      who: { s: 'dallow', t: `The first dead of the Reach. Our oldest neighbours. They keep every name that is given to them, and for as long as a name is kept, the Hush cannot have the one who bore it. That is all. It is not complicated. *He turns the staff, and you see that every notch is a different depth.* We give ours freely, every sunset, with our own mouths. Brinemoor's Chimewrights found it quicker to take.`, to: 'c' },
      price: { s: 'dallow', t: `Get Quay off my stair-head, and the Heron Seal is yours. Talk him off, buy him off, throw him in the lake; I am too old to be particular. *His mouth thins.* He has a buyer lined up for every pound of bell-metal in the Reach, and not the smallest notion what that bronze was holding shut.`, fx: 'quest:listeners:2' },
      wait: { s: 'dallow', t: `Quay's camp is east along the causeway, a little south of the path. You'll smell the cook-fire. Mind the reed-beds on your way. The stalkers are nesting, and a nesting stalker does not distinguish between a threat and a passer-by.` },
      seal: { s: 'dallow', t: `Quay is gone from the stair-head? *He closes his eyes a moment, and some of the weight goes out of his shoulders.* Then here is the Heron Seal, and the gate stands open to you. Go down gently. Whatever you meet at the bottom, remember that they were people once, and that they have been patient for a very long time.`, fx: 'give:stair_key flag:stair_open quest:listeners:4 xp:100' },
      open: { s: 'dallow', t: `The Stair is open. One piece of advice, and then I'll keep my peace. Speak plainly down there. They can hear a lie the way you or I can hear a cracked cup.` },
    },
  },
  oon: {
    start: [['flag:oon_knot', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'oon', t: `*A very old woman sits by the brazier, wrapped from chin to ankle in knotted cords, her eyes the colour of milk. She is smiling before you have said a word.* Come where I can smell you. Closer. Mm. Bell-bronze and fen mud, and a long road under both. I am Oon. I spoke the roll of Stiltwick for sixty years. Now the names slide off me like eels off a wet plank, and I find I mind it less than I expected.`, c: [
        { t: `What is the roll?`, to: 'roll' },
        { t: `You're losing names. Is it the Hush?`, to: 'hush' },
        { t: `Rest, Mother.` }] },
      roll: { s: 'oon', t: `Every soul who ever died in this place, said aloud, one after another, from sunset until the moon is up. The Listeners hear them, and keep them, and that is the whole of our religion. *She chuckles.* My granddaughter Veyra says it now. She is quicker than I ever was, and she never drops one. Don't you dare tell her I said so.`, to: 'a' },
      hush: { s: 'oon', t: `*She laughs, a dry and comfortable sound.* It's age, child. Only age. Not everything in the world is a monster, whatever your trade has taught you. *Her fingers find one cord among the dozens and lift it over her head.* But take this. My knot. A knot for every name on the roll, tied with these hands. I can't read it any more. And where you're going, you'll want something about you that remembers.`, fx: 'give:oons_knot flag:oon_knot', to: 'again' },
      again: { s: 'oon', t: `Go on with you. *She turns her face back to the warmth.* And if the Listeners should ask after old Oon, tell them I'm coming. Tell them I'm taking my time about it.`, c: [
        { t: `Is there anything you need, Mother?`, to: 'chair', if: '!started:chair' },
        { t: `I brought the wax.`, to: 'seal', if: 'has:name_wax', fx: 'take:name_wax quest:chair:done:sealed give:grand_tonic approve:veyra:+1 approve:ilse:+1 flag:oon_sealed' },
        { t: `Rest well.` }] },
      chair: { s: 'oon', t: `One thing, since you're kind enough to ask. There is old skep-wax still in the hives of the Drowned Orchard. In my mother's day we would seal a name in it, when its owner could no longer be trusted to keep hold of it. *She pats her own chest.* Bring me a little. I should like mine put safely by, before it goes sliding off after all the others.`, fx: 'quest:chair:start' },
      seal: { if: 'flag:wax_oren', else: 'seal_b', s: 'oon', t: `*She takes the wax, and stops, and turns it over under her fingertips for a long moment.* This has held a name before. You've rubbed it out, but wax remembers being pressed. A heavy one, too. A guilty one. *She sighs through her nose.* Well. Guilt keeps wax supple; mine will sit in it comfortably enough. *She presses her thumb deep and says, quite clearly, a name you have never heard anyone call her.* There. Take this for your trouble. And next time, child, say the old name out loud before you smooth it. It costs you nothing, and it is the whole of our religion.` },
      seal_b: { s: 'oon', t: `*She takes the wax in both hands, warms it, and presses her thumb deep into it. Then she bends her head and says, quite clearly, a name you have never heard anyone call her.* There. *She sits back, lighter.* Now I can forget in peace. Take this for your trouble. And don't look so solemn, child. It's only a name. I've had the use of it.` },
    },
  },
  gull: {
    start: [['', 'a']],
    nodes: { a: { s: 'gull', t: `*A wiry man hung all over with bottles and fish-hooks poles his raft alongside and drops a stone on a rope without looking.* Gull. I sell what floats past, and you'd be amazed what floats past. Cordial. Blades. A coat of plate that swims better than you do, and I've the scars to prove I tested it.`, c: [{ t: `Let's see it.`, fx: 'shop:gull' }, { t: `Not now.` }] } },
  },
  marl: {
    start: [['done:unsaid:told', 'd_told'], ['done:unsaid', 'd_with'], ['has:moor_post', 'have'], ['started:unsaid', 'wait'], ['', 'a']],
    nodes: {
      a: { s: 'marl', t: `*A woman in a patched shawl is mending the same square of net she was mending when you passed before. She speaks to it, not to you.* I had a boy. He drowned off the east posts, four winters back. I said his name at the roll every night after. I never missed. *The needle stops.* And a week ago I opened my mouth for it at sunset, the same as always, and there was nothing there. Just the shape of where it used to be.`, to: 'b' },
      b: { s: 'marl', t: `Nobody else can find it either. I've asked them all. They look at me so kindly. *Her hands twist in the net.* He cut it into a mooring post once, with his father's knife, when he was too small to be let have a knife. Out past the reed-beds. It'll still be there. I can't go. I can't look at that water. I'm sorry, I know I ought to be able to.`, c: [
        { t: `I'll find the post.`, fx: 'quest:unsaid:start' }, { t: `I'm sorry.` }] },
      wait: { s: 'marl', t: `East, past the reed-beds, on the little rise where the shore used to be. The old mooring posts. His is one of them. I don't remember which. Isn't that a terrible thing.` },
      have: { s: 'marl', t: `*The net falls off her knees.* That's his knife-work. I'd know that anywhere, look how he's dug the corners. *She does not reach for it. She does not dare.* What does it say? Please. I can't make my eyes do it. What does it say?`, c: [
        { t: `Pip. His name was Pip.`, to: 'told', fx: 'take:moor_post quest:unsaid:done:told approve:ilse:+1 approve:odo:+1 approve:veyra:+2 flag:pip_told' },
        { t: `(Say nothing. Some griefs are kinder forgotten.)`, to: 'with', fx: 'take:moor_post quest:unsaid:done:withheld approve:sable:+1 approve:veyra:-2 approve:ilse:-1 flag:pip_withheld' },
        { t: `Not yet.` }] },
      told: { s: 'marl', t: `Pip. *She says it as though tasting it.* Pip. Oh. Oh, there you are. *She has the post in her arms like a child, and she is laughing and crying, and neither seems to get in the way of the other.* Pip. Pip. I'll say it till I've no breath left to say it with.` },
      with: { s: 'narrator', t: `You tell her the weather has worn the post smooth, and there is nothing left to read. She nods, slowly, several times. Something in her face that has been held tight for four winters lets go. She looks younger. She looks a little empty. You are not at all sure that knot was yours to loosen.` },
      d_told: { s: 'marl', t: `Pip. *She looks up from her net and smiles, properly.* First on the roll, every night, before all the grand old names. Veyra lets me. Thank you. I don't think I said it enough at the time.` },
      d_with: { s: 'marl', t: `*She looks up from the net with a mild, pleasant, unremembering face.* Do I know you? Forgive me. I've been forgetting things lately. It's quite restful.` },
    },
  },
  moor_post: {
    start: [['has:moor_post|done:unsaid', 'gone'], ['started:unsaid', 'a'], ['', 'idle']],
    nodes: {
      idle: { s: 'narrator', t: `A row of rotten mooring posts stands along a rise that was a shoreline once, before the lake drew back. Generations of children have carved things in them with borrowed knives.` },
      a: { s: 'narrator', t: `A row of old mooring posts. On the third, cut deep and crooked by a blade far too big for the hand that held it, three letters: PIP. He went over each stroke twice to be sure. You put your shoulder to the post and work it out of the mud.`, fx: 'give:moor_post quest:unsaid:2' },
      gone: { s: 'narrator', t: `The other posts say other things. BERRO. WET HEN. A fish, or possibly a boat. And on the last one, small and firm: I WAS HERE.` },
    },
  },
  veyra: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'veyra', t: `*A grave young woman in a blue reed-cloth wrap has been watching you from the walkway for some time, with the frank attention of someone who has never been taught it is rude.* You have a bell on your breath, stranger. I can hear it when you talk. I am Veyra Oon. I speak the roll here. Dallow says that you mean to go down the Stair.`, c: [
        { t: `Come with us. You know how to talk to them.`, to: 'join' },
        { t: `What would the Listeners want with us?`, to: 'want' },
        { t: `Later.` }] },
      want: { s: 'veyra', t: `What does anyone want? To be asked, for once. *She considers the lake.* Everyone above has spent two hundred years either taking from them or paying them, as if they were a mine or a landlord. Nobody in all that time has gone down the Stair and simply spoken to them. I find that extraordinary. You people have such good manners about everything that does not matter.`, to: 'a' },
      join: { s: 'veyra', t: `I have never in my life been further than the east posts. *She thinks about it for exactly as long as it deserves.* Very well. But understand me. I say the roll at sunset, wherever we are, whatever is chasing us. It takes until moonrise. And every one of you will be quiet for it.`, fx: 'join:veyra flag:veyra_joined' },
    },
  },
  hearth: {
    start: [['', 'a']],
    nodes: { a: { s: 'narrator', t: `The hearth-brazier of Stiltwick, which has not been let go out in the memory of anyone living. Someone is always feeding it. Companions who are not walking with you wait here, in the warm.`, c: [{ t: `Choose who travels with you.`, fx: 'party' }, { t: `Rest a while.`, fx: 'heal' }, { t: `Leave.` }] } },
  },
  stair_gate: {
    start: [['', 'a']],
    nodes: { a: { s: 'narrator', t: `The gate at the head of the Heron Stair, bound shut with turn upon turn of blue cord and stopped with Speaker Dallow's seal. Cold air breathes up through the bars. It smells of stone, and of something older than stone.` } },
  },
  quay: {
    start: [['flag:pickers_done', 'gone'], ['flag:met_quay', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'quay', t: `*A sleek man in a coat knitted, improbably, from brass wire rises from a camp-stool with his hands spread wide and his smile already in place.* Easy, now, easy. Tolliver Quay, licensed salvage, at your service. That is Chimewright bronze in the stair-head, four hundredweight of it if it's an ounce, and not a Chimewright left alive to mind. *He weighs a length of chain from hand to hand.* So. You'll be wanting a share. Or you'll be wanting me gone. In my experience it is always one or the other.`, fx: 'flag:met_quay', to: 'again' },
      again: { s: 'quay', t: `*The chain goes from one hand to the other, unhurried.* Well? Which is it to be?`, c: [
        { t: `Gone. That bronze is a door, and you're unhinging it.`, to: 'door' },
        { t: `Three hundred marks to pack up and leave.`, to: 'paid', check: 'gold:300', fx: 'gold:-300 flag:pickers_done flag:quay_paid resolve:r_pickers quest:listeners:3 xp:350' },
        { t: `I've seen what's under that stair. Stay and you'll be the first thing it meets.`, to: 'talked', check: 'skill:persuade:6', fx: 'flag:pickers_done flag:quay_talked resolve:r_pickers quest:listeners:3 xp:350' },
        { t: `Sable. Does he look solvent to you?`, to: 'sable', if: 'party:sable' },
        { t: `We'll talk later.` }] },
      door: { s: 'quay', t: `A door. *He laughs, genuinely tickled.* A door to what, the cellar? Oh, that's very good. *The smile does not move, but he steps back among his men.* Lads. The customer is declining to buy. See them off the premises.`, fx: 'combat:r_pickers' },
      paid: { s: 'quay', t: `*He counts it twice, with real pleasure.* Now that is how civilised people settle a claim. No raised voices, no blood on the bronze. Strike camp, lads! There's a bell in Harrowmouth that nobody is watching, and it has been on my conscience.` },
      talked: { s: 'quay', t: `*The smile comes off his face a piece at a time.* ...You're not bluffing. I can always tell. It's the whole of my trade, telling. *He looks at the stair-head, at the dark between the loosened plates, and takes one careful step away from it.* Strike camp. Now. Leave the haul. It'll only slow us down.` },
      sable: { s: 'sable', t: `*Sable looks him up and down like a horse she is not going to buy.* He looks like a man who has borrowed against that bronze already, and spent it. Quay, my love, who's your buyer? Because if it's the Harrowmouth founders, I happen to know for a fact that they pay in promises. I still have some of theirs. You can have them cheap.`, to: 'sable2' },
      sable2: { s: 'quay', t: `*His eyes close briefly, like a man hearing a bill read out.* ...Wren. You always were bad for business. Fine. Fine! Half the haul stays where it lies, and none of us was ever here.`, fx: 'flag:pickers_done flag:quay_talked resolve:r_pickers quest:listeners:3 xp:350 approve:sable:+2' },
      gone: { s: 'narrator', t: `Cold ashes, a snapped pry-bar, and a great many boot-prints all pointing away.` },
    },
  },
  first_roll: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A wall of names, cut small and close and beautifully even, from the floor to the spring of the vault. Thousands. Near the bottom the hands begin to change. The cutting grows shallow, then hurried. Then, in the middle of a line, it stops.`, c: [
        { t: `Read the last entries.`, to: 'read', check: 'skill:lore:5', if: '!flag:roll_read', fx: 'flag:roll_read xp:60' }, { t: `Move on.` }] },
      read: { s: 'narrator', t: `"The Chimewrights say that a bell can do in one stroke what we do in a night. They say that the dead will not mind. We are tired, and there are fewer of us each year. We have agreed to let them try." It is signed by the whole choir, every name in a different hand. You do not think that any of them left this hall.` },
    },
  },
  name_door: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A door of pale bronze, with no lock, no handle and no hinge that you can find. Across it, cut very deep by someone who meant it to be read in the dark by touch: SAY WHO YOU CARRY.`, c: [
        { t: `Veyra. The roll.`, to: 'veyra', if: 'party:veyra', fx: 'flag:name_door xp:300' },
        { t: `(Open Oren's ledger and read the names of Brinemoor.)`, to: 'ledger', if: 'flag:ledger_kept', fx: 'flag:name_door xp:300 approve:ilse:+1' },
        { t: `(Say the names you know: Tam Marrin. Pip. Corvane.)`, to: 'own', check: 'skill:lore:6', fx: 'flag:name_door xp:300' },
        { t: `Break it down.`, to: 'force', fx: 'flag:door_forced' },
        { t: `Step back.` }] },
      veyra: { s: 'veyra', t: `*Veyra folds her hands, lifts her chin, and begins in the flat carrying voice of someone who has done this every evening of her life.* Anner Oon. Berro Tide. Callow Marsh-Hen... *It takes a long time. Nobody interrupts; nobody would dream of it. Somewhere past the four-hundredth name you realise that the door has been standing open for a while, and that she is finishing anyway.*` },
      ledger: { s: 'narrator', t: `You open Oren's ledger and you read. Page after page of Brinemoor's dead, the ones nobody asked, said aloud at last by someone who is sorry. Your voice is hoarse before the end. The bronze under your palm grows warm as skin. Past the last name, it swings inward without a sound.` },
      own: { s: 'narrator', t: `Three names is not many, set against a wall of thousands. But these are names you carried here yourself, on your own back, through fen and fire. The door seems to know the difference. It opens.` },
      force: { s: 'narrator', t: `The first blow rings through the whole Undercroft like a struck gong, and goes on ringing. In the choir stalls behind you, with a dry and unanimous rustle, a great many heads turn.` },
    },
  },
  warden: {
    start: [['flag:warden_done', 'done'], ['flag:met_warden', 'ch'], ['', 'a']],
    nodes: {
      a: { fx: 'flag:met_warden', s: 'narrator', t: `The hall beyond is filled by a single figure, towering, robed in what you take at first for mist. Then your eyes find their focus, and you see that it is writing. Names, in ten thousand hands, laid one over another so deep that they have become cloth. It turns to you a face like a coin worn smooth by handling.`, to: 'b' },
      b: { s: 'warden', t: `LIVING. *The voice is not loud. It is simply everywhere, like cold.* YOU HAVE COME TO TAKE FROM US, OR YOU HAVE COME TO PAY US. IN TWO HUNDRED YEARS THERE HAS NEVER BEEN A THIRD KIND.`, to: 'c' },
      c: { if: 'flag:bell_ring', else: 'c2', s: 'warden', t: `YOUR BELL RINGS AGAIN. WE ARE FED AGAIN, BY THE THROAT, LIKE GEESE FOR A FEAST DAY. *The robe of names stirs.* DID YOU THINK WE ASKED FOR THAT? DID ANY OF YOU, EVER, THINK TO WONDER?`, to: 'ch' },
      c2: { if: 'flag:bell_break', else: 'c3', s: 'warden', t: `YOU BROKE THE BELL. WE FELT IT GO. WE ARE HUNGRY NOW, AND WE ARE FREE, AND WE DO NOT YET KNOW WHICH OF THOSE IS THE LARGER THING. BUT UNDER US THE STILL IS WAKING, BECAUSE WE HAVE GROWN TOO WEAK TO SING IT DOWN.`, to: 'ch' },
      c3: { s: 'warden', t: `YOU CARRY THE TONGUE. ONE VOICE, WHERE THERE WERE THOUSANDS. IT IS BRAVELY DONE. *The worn face inclines, almost gently.* YOU WILL LAST A LITTLE WHILE. THEN THE STILL WILL COME UP THROUGH YOU LIKE WATER THROUGH A CRACK IN A CUP.`, to: 'ch' },
      ch: { s: 'narrator', t: `The Warden of Names waits for your answer. It has had a great deal of practice at waiting.`, c: [
        { t: `Neither. I came to ask. What do you need?`, to: 'ask', check: 'skill:persuade:6|flag:veyra_joined|flag:ledger_kept' },
        { t: `(Hold out the Tongue.) Hear it. It was given, not taken.`, to: 'ask', if: 'flag:bell_take' },
        { t: `What is the Still?`, to: 'still' },
        { t: `Stand aside. I'm going below.`, to: 'fight' }] },
      still: { s: 'warden', t: `THE HUSH IS ONLY ITS BREATH. THE STILL IS THE THING THAT BREATHES. IT ENDS WHAT IS FINISHED, AND A THING IS FINISHED WHEN NO ONE IS LEFT TO SAY IT. SO WE KEPT THE NAMES, THAT IT WOULD FIND NOTHING FINISHED. THE BELL FED US SO THAT WE COULD GO ON KEEPING. NOW WE STARVE, OR WE CHOKE, AND EITHER WAY IT WAKES.`, to: 'ch' },
      ask: { s: 'warden', t: `*For a long moment there is no sound in the hall at all.* ...ASK. *Something in the great voice has shifted, like ice in a thaw.* IN ALL THIS TIME, NO ONE HAS ASKED.`, to: 'ask2' },
      ask2: { s: 'warden', t: `WE NEED TO BE TOLD. NOT FED. A NAME, SAID ALOUD BY SOMEONE WHO KNEW THE ONE WHO WORE IT. THAT IS ALL THE COMPACT EVER WAS, BEFORE YOUR BELL-MAKERS FOUND A SHORTER WAY. *It draws itself aside.* GO BELOW. STILL IT. AND WHEN YOU HAVE, CHOOSE BETTER THAN THEY DID.`, fx: 'resolve:u_warden flag:warden_done flag:warden_answered give:name_stone xp:400 approve:veyra:+2 approve:ilse:+1 dialogue:warden_after' },
      fight: { s: 'warden', t: `*The worn face shows nothing. It has been disappointed before.* THEN YOU ARE THE FIRST KIND.`, fx: 'combat:u_warden' },
      done: { s: 'narrator', t: `The hall is quiet, and very large without its Warden. The way down stands open.` },
    },
  },
  warden_after: {
    start: [['flag:warden_answered', 'a'], ['', 's']],
    nodes: {
      a: { s: 'narrator', t: `The Warden folds itself aside like a curtain drawn back by a courteous hand. Behind it a stair goes down, turning, into a dark that gives back no echo at all.`, fx: 'quest:listeners:done:answered xp:600 chapter:3' },
      s: { s: 'narrator', t: `The Warden comes apart. Not into pieces: into names, thousands upon thousands of them, lifting and drifting like ash above a fire. For a moment you can read them, every one. Then you cannot. Behind where it stood, a stair goes down.`, to: 's2' },
      s2: { if: 'party:veyra', else: 's3', s: 'veyra', t: `*Veyra has caught one drifting name on her palm, and watched it fade there.* That was two hundred years of my people. *Her voice does not shake. It would be easier to hear if it did.* I will be saying them back for the rest of my life. And I do not know them all.`, fx: 'approve:veyra:-2', to: 's3' },
      s3: { s: 'narrator', t: `There is nothing left to do here but go on, and down.`, fx: 'quest:listeners:done:slain xp:600 chapter:3' },
    },
  },
  still: {
    start: [['flag:still_done', 'done'], ['flag:met_still', 'ch'], ['', 'a']],
    nodes: {
      a: { fx: 'flag:met_still quest:still:3', s: 'narrator', t: `The last chamber has no far wall. Where a wall ought to be there is a shape instead, or the lack of one: a vast, seated absence, a place where the torchlight goes in and does not come back out. Your own breathing sounds borrowed. Your heartbeat sounds like something you will be asked to return.`, to: 'o' },
      o: { if: 'party:odo', else: 's', s: 'odo', t: `*Odo settles his feet, the way he has on a hundred cold mornings.* I've stood a wall against worse-looking things than that. *A breath.* Never against anything so patient. Right. Shields up. Stay where I can see you.`, to: 's' },
      s: { if: 'party:sable', else: 'i', s: 'sable', t: `*Sable draws both knives and regards the dark with real dislike.* For the record, and I want it noted, I would have settled for the boat.`, to: 'i' },
      i: { if: 'party:ilse', else: 'v', s: 'ilse', t: `*Ilse is gripping her hammer in both hands, and her voice comes out steady with a kind of wonder.* It isn't evil. Do you feel that? There's no malice in it at all. It's just the end of the sentence. *She swallows.* We only have to make it wait.`, to: 'v' },
      v: { if: 'party:veyra', else: 'ch', s: 'veyra', t: `Say your own names. *Veyra's voice cracks across the chamber like a roll-call.* All of you. Aloud. Now, and keep saying them. It cannot end a thing that is still being said.`, to: 'ch' },
      ch: { s: 'narrator', t: `The Still does not wait for you to finish. Waiting is all that it is, and it has done enough.`, fx: 'combat:d_still' },
      done: { s: 'narrator', t: `The dark at the end of the chamber is only dark. You could hang a lamp in it.` },
    },
  },
  still_dies: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `It does not die. It was never the kind of thing that could. It settles, the way silt settles in a jar, and all at once the far wall of the chamber is a wall again: stone, damp, ordinary. And where the absence sat there stands an empty seat, worn into the shape of everyone who has ever used it.`, to: 'b' },
      b: { s: 'narrator', t: `It will sleep, now, for exactly as long as someone, somewhere, is listening. That seat is where the listening is done.` },
    },
  },
  final2: {
    start: [['done:still', 'after'], ['', 'a']],
    nodes: {
      after: { s: 'narrator', t: `The seat has been answered. It is only stone now, a little worn, and it is no longer waiting for anyone.`, c: [
        { t: `Remember how it ended.`, fx: 'finale' }, { t: `Leave it be.` }] },
      a: { s: 'narrator', t: `The Listeners' seat. Whoever decides what the living owe to the dead has always decided it here, sitting down, in the dark, with nobody watching.`, to: 'o' },
      o: { if: 'party:odo', else: 's', s: 'odo', t: `*Odo folds his arms.* Cast a new bell. Do it right this time, in daylight, and put honest keepers on it, and hang the first one that isn't. *He nods to himself.* A wall works, if the men on it are sound. I know walls.`, to: 's' },
      s: { if: 'party:sable', else: 'v', s: 'sable', t: `No more bells. *Sable says it flatly.* No more anybody owning anybody else's dead, however nicely it's written down. If people want their ghosts kept, let them get off their backsides every evening and do the work. Things you pay for yourself, you look after.`, to: 'v' },
      v: { if: 'party:veyra', else: 'i', s: 'veyra', t: `Stiltwick has done it with breath alone for longer than Brinemoor has had walls. *Veyra says it with no pride at all, as a plain fact.* I can teach it. It is not hard. A child can do it; I did. It only takes every evening of your life.`, to: 'i' },
      i: { if: 'party:ilse', else: 'ch', s: 'ilse', t: `*Ilse has her notebook out already.* Whatever you choose, write it down this time. All of it, the cost as well. And not in a ledger behind a brass door. On a wall. In the square. Where a child can read it and ask what it means.`, to: 'ch' },
      ch: { s: 'narrator', t: `The seat is cold to the touch, and exactly your size. It would be. It is everyone's.`, c: [
        { t: `Renew the Compact. A new bell, kept honestly, and the Listeners fed.`, to: 'compact', fx: 'approve:odo:+2 approve:sable:-2 approve:veyra:-1' },
        { t: `Teach the Rite. Let every town name its own dead, aloud, every night.`, to: 'rite', check: 'flag:veyra_joined|flag:ledger_kept|flag:pip_told', fx: 'approve:veyra:+2 approve:sable:+1 approve:ilse:+2' },
        { t: `Sit down. Take the seat, and listen.`, to: 'seat', fx: 'approve:ilse:+1 approve:odo:+1' },
        { t: `Not yet.` }] },
      compact: { s: 'narrator', t: `You speak the old terms into the stone, and then you add new ones in your own words: a keeper's oath, sworn in the open. A public roll. No name taken that was not first given. The stone is quiet a long while. Then the Listeners accept. They have accepted a good deal worse, from people who asked a good deal less politely.`, fx: 'quest:still:done:compact finale:compact' },
      rite: { s: 'narrator', t: `You say a name aloud. Then another. Then a third. It is slow, and it is plain, and it is all there is to it; there was never any more to it than this. Far above you, in Stiltwick, it is sunset, and a girl's voice is beginning the roll. And for the first time in two hundred years, from below, the roll is answered.`, fx: 'quest:still:done:rite finale:rite' },
      seat: { s: 'narrator', t: `You sit. The stone is not cold after all; it has only been waiting. And one by one, very politely, taking turns, the dead of the Reach begin to tell you who they were. There are a great many of them. You find that you have time.`, fx: 'quest:still:done:seat finale:seat' },
    },
  },
  talk_veyra: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'veyra', t: `*She gives you her whole attention, which is a considerable thing to be given.* Speak. I am listening. It is what I am for.`, c: [
        { t: `Tell me about the roll.`, to: 'roll' }, { t: `What do you make of the world outside the Reedmere?`, to: 'world' }, { t: `That's all.` }] },
      roll: { s: 'veyra', t: `Four thousand and eleven names. It takes from sunset to moonrise, and longer in winter, when my teeth chatter. *The ghost of a smile.* I had learned it all before I learned to swim. In a village on stilts that is considered doing things in the wrong order.`, to: 'a' },
      world: { s: 'veyra', t: `Loud. *She considers further.* Careless. You people will say anything at all, to anyone, and almost none of it is anybody's name. You spend words as though there were no bottom to the purse. *She looks at you for a moment longer.* But you came down here, when you could very well have stayed up there. I am revising my opinion. Slowly. I will let you know.`, to: 'a' },
    },
  },
};
