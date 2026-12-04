// Brinemoor dialogue. Node: { s: speaker, t: text, to: next, c: choices[], fx: effects, if/else: gate }.
// Choice: { t, to, if, check, fx }. No `to` ends the conversation.
// In a spoken line, *text between asterisks* is what the speaker does while they talk; the sheet sets it apart.
import { HALL_OPEN } from '../switches.js';
export default {
  intro: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `Eleven days on the Toll Road, and somewhere in the last three the birds gave out. You did not notice them stop. You only noticed, this morning, that you had been walking for hours inside a quiet with no edges to it, and that your own boots had begun to sound like an intrusion.`, to: 'a2' },
      a2: { s: 'narrator', t: `Brinemoor's west gate stands open ahead of you, salt-grey and leaning. Beyond it a bell tower rises over the roofs. By the sun it is past the hour. The bell should be telling you so. It hangs up there in plain sight and says nothing at all.`, to: 'b' },
      b: { s: 'brin', t: `*A boy in a mail shirt cut for a man twice his width comes off the gatepost so fast he nearly loses his spear.* Hoy! Hold there! You're the one, aren't you? The one the Reeve wrote for? Oh, thank the bell. ${HALL_OPEN ? `Go on in, go on. Her hall's the red roof, right there behind me; the door's on this side. She'll be at her table. She's always at her table.` : `Go on, go on. That's her on the step of the red roof, right there behind me, with the ledger. She's hardly left that step in eleven days.`} *He drops his voice.* And mind the quiet while you're here. It gets in your ears and sits there. You'll find yourself humming just to prove you still can.`, to: 'c' },
      c: { s: 'narrator', t: `He steps aside. Past him the lane runs up between drying nets and shuttered windows toward a town that is awake, and going about its day, and making almost no sound while it does.` },
    },
  },
  brin: {
    start: [['flag:gate_open', 'later'], ['', 'a']],
    nodes: {
      a: { s: 'brin', t: `${HALL_OPEN ? `Reeve's hall is the red roof, right here; go in by the front door.` : `Reeve's hall is the red roof, right here; that's her on the step.`} Bell tower's the tall one in the middle, you can't miss it, nobody can, that's rather the point of it. *He jerks his chin east.* The East Gate's barred. Sergeant Odo's orders, and nobody in this town argues with Sergeant Odo. I tried once. About boots. I polish them every night now.`, c: [
        { t: `What is it about the quiet, exactly?`, to: 'q' }, { t: `My thanks.` }] },
      q: { s: 'brin', t: `*He is a long time answering.* My mum called me "boy" this morning. Not sharp, not cross. She just stood at the stove with the spoon in her hand and her mouth a little open, hunting for the rest of it. Sixteen years she's had my name in her mouth. *He looks at his polished boots.* That's what it is about the quiet.` },
      later: { s: 'brin', t: `You got the East Gate open? And you're going through it? *He lets out a breath.* Then you're braver than I am, and I'm the one drawing pay for it.` },
    },
  },
  reeve: {
    start: [['quest:bell:3', 'go'], ['stage:bell:2', 'report'], ['started:bell', 'waiting'], ['', 'first']],
    nodes: {
      first: { s: 'reeve', t: `*${HALL_OPEN ? `The woman behind the table does not rise. She finishes the line she is writing, sands it, and only then looks up` : `The woman on the step of the red-roofed hall has a ledger propped on her arm. She finishes the line she is writing, blows on the ink, and only then looks up`}: silver hair, a chain of office worn smooth, eyes that have not slept well in some time.* You came. Good. I half thought the letter would not carry. I am Aldith, Reeve of Brinemoor. Eleven days ago the Low Bell stopped in the middle of a toll. One stroke, and then not the next. Since that hour the fen has gone silent a little nearer to us every night, and I have run out of ways to tell my people it is weather.`, c: [
        { t: `What has a bell to do with silence?`, to: 'lore' },
        { t: `Tell me what you need done.`, to: 'task' },
        { t: `A bell that stops between strokes hasn't cracked. Someone has taken its tongue.`, to: 'ringer', if: 'class:mender|bg:ringer !flag:reeve_ringer' },
        { t: `A reeve doesn't write to strangers unless her town is desperate. Desperate towns pay. What does this one pay?`, to: 'pay', check: 'skill:persuade:3', if: '!flag:paid_upfront' }] },
      lore: { s: 'reeve', t: `The Low Bell holds back the Hush. That is the whole of what any of us were ever taught, and we were taught it the way you teach a child not to touch the stove. It rings, and the fen stays a fen. *She turns the quill over in her fingers.* It stops, and a woman two streets from here stands in her own kitchen unable to find her son's name. I am not a superstitious person. I have had to become one very quickly.`, to: 'first' },
      ringer: { s: 'reeve', t: `*Her eyebrows go up, and for the first time something like relief crosses her face.* Then you already know more than my entire council, who have spent eleven days debating whether to oil it. Yes. The clapper is gone. Taken, not fallen.`, fx: 'flag:reeve_ringer xp:10', to: 'first' },
      pay: { s: 'reeve', t: `*She unlocks a drawer and counts out coin without looking at you.* Forty marks now. And you have just cost yourself my good opinion. *The last coin hangs in her fingers a moment.* ...No. That was unworthy. You have walked eleven days on my word alone and you will need to eat. Take it, and forgive a tired woman her temper.`, fx: 'gold:+40 flag:paid_upfront', to: 'first' },
      task: { s: 'reeve', t: `Eyes that were not born here. Mine see what they expect to see. Go to the tower plaza and look at the bell for yourself. Old Wenna keeps it, has kept it since before I could walk, and there is a Chimewright's girl who has been circling it for days with a lamp and a notebook. Speak to them. Look up into the thing. Then come back and tell me what I am too close to notice.`, fx: 'quest:bell:1' },
      waiting: { s: 'reeve', t: `The bell first. The tower plaza, in the middle of town. *She has already gone back to her letter.* I will be here. I am always here.` },
      report: { s: 'hero', t: `Things came down out of your bell tower. Small. Hungry. They made no sound when they moved and none when they died.`, to: 'r2' },
      r2: { s: 'reeve', t: `*She sets the quill down very carefully, as though it might go off.* Hushlings. Inside the walls. In daylight. *A long breath.* Then it is exactly as bad as Wenna has been telling me, and I owe an old woman an apology I do not have time to make.`, to: 'r3' },
      r3: { s: 'reeve', t: `Here is what I have kept from the council. The bell's Tongue, its clapper, was not stolen by a stranger. It was carried out of this town by Cantor Corvane, who has sung its hours for thirty years, and taken to the Drowned Foundry to be "re-tuned." His word. He went at night and he went himself. Neither he nor the Tongue has come back.`, to: 'theft' },
      theft: { if: 'flag:stole_strongbox', else: 'writ', s: 'reeve', t: `One thing more, before I put my seal in your hand. The strongbox by my wall was forced open today. *Her eyes rest on you, level and unhurried.* I am choosing to believe that was the Hush. I want you to understand that it is a choice, and that I will not make it twice.`, to: 'writ' },
      writ: { s: 'reeve', t: `*She presses her ring into warm wax and ${HALL_OPEN ? 'slides the paper across the table' : 'puts the paper in your hand'}.* My writ for the East Gate. Sergeant Odo will open it for you. He will very likely insist on coming, and you should let him; the causeway was his watch and he has taken its loss personally. Go to the Foundry. Find the Tongue. Bring this town back its voice.`, fx: 'give:writ quest:bell:3 xp:30', c: [
        { t: `I'll find it.` }, { t: `And if Corvane would rather it stayed lost?`, to: 'why' }] },
      why: { s: 'reeve', t: `Then find out why a good man did a terrible thing, and bring me that instead. *She meets your eye.* I would rather have one hard truth ${HALL_OPEN ? 'on this table' : 'in this ledger'} than another quiet night in that square.` },
      go: { s: 'reeve', t: `The East Gate, traveller. *She does not look up.* Brinemoor has not many nights left in it, and I have counted them more carefully than I would like.` },
    },
  },
  wenna: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'wenna', t: `*She is tiny and bent as a boathook, and she holds the end of the bell-rope the way another woman might hold a child's hand.* Sixty-one years I've pulled this. Every hour, every weather. Buried a husband between two tolls and was back for the third. *Her thumb moves over the worn hemp.* Eleven days ago it came down in my hands as light as string. Nothing on the other end of it. You don't know what that is, a rope with nothing on it. I hope you never do.`, c: [
        { t: `Who took the Tongue?`, to: 'who' }, { t: `What is the Hush?`, to: 'hush' },
        { t: `A bell like this isn't only loud. It's tuned against something.`, to: 'tuned', check: 'skill:lore:3', if: '!flag:wenna_hint' },
        { t: `Thank you, Wenna.` }] },
      who: { s: 'wenna', t: `Cantor Corvane. Came in the small hours with two Sextons, those brass walking things out of the Foundry, and had them lift it down like a sleeping bairn. Said it wanted re-tuning. *She shakes her head slowly.* Said it kindly, mind. Thanked me for my years. His face was wet the whole time and he never once wiped it. I've turned that over every night since and I still can't make it come out as wickedness.`, to: 'a' },
      hush: { s: 'wenna', t: `It's what was here before the bell was. Folk hear that and think dark, think cold. It's neither. *She searches for it.* You know how you say a thing into a room, and the room gives a little of it back, and that's how you know you're somewhere? The Hush is nothing giving back. You say a name into it and the name doesn't come home.`, to: 'a' },
      tuned: { s: 'wenna', t: `*A dry, surprised crack of a laugh.* Well. Somebody taught you to listen. Eight notes stitched on every chorister's cuff, did you ever see? And they only ever sing the seven. The eighth is the bell's. Always was. *Her voice drops.* Don't ask me what that note is made of. I was told once, when I was young enough to be told things, and I have spent sixty years being glad I forgot.`, fx: 'flag:wenna_hint xp:15', to: 'a' },
    },
  },
  low_bell: {
    start: [['flag:bell_inspected', 'after'], ['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `The rope hangs slack in the stairwell, grey with six decades of one woman's hands. Far above, where the light gives out, the Low Bell is a dark open mouth. You take hold and pull. The rope comes down easily, far too easily, and the great bronze shape overhead swings through its arc in perfect silence.`, to: 'b' },
      b: { s: 'narrator', t: `No sound comes down the tower. Something else does.`, fx: 'quest:bell:1 flag:bell_inspected xp:40' },
      after: { s: 'narrator', t: `The rope hangs slack. Up in the dark the bell sways very slightly, as if it were still getting over the insult.` },
    },
  },
  ilse: {
    start: [['flag:met_ilse', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'ilse', t: `*A young woman with a copper braid and ink to the wrists has crossed the plaza at a run and stopped just short of taking the rope out of your hand.* Don't. Please. Not again. *She gets her breath.* I'm sorry. Ilse Venn. I was apprenticed to the Chimewright who cast that bell, so I am allowed to be rude about it. Every time someone rings it empty, it still calls. It just calls with nothing. And the Hush has very good hearing, and now it knows exactly where the door is.`, fx: 'flag:met_ilse', to: 'again' },
      again: { s: 'ilse', t: `*She has a lamp in one hand and is running the other along the bell-frame, lips moving.* I keep counting the tool-marks. Four hundred and twelve. It was four hundred and twelve yesterday. I don't know what I think is going to change. I think I'm hoping it'll have changed its mind.`, c: [
        { t: `What brings a Chimewright's apprentice to Brinemoor?`, to: 'why' }, { t: `Can you handle yourself in a fight?`, to: 'fight' },
        { t: `I'm going to the Foundry. Come with me.`, to: 'join' }, { t: `Another time.` }] },
      why: { s: 'ilse', t: `My master made one perfect thing in his life, and it has gone dumb, and he isn't alive to be told. So I came instead. *She taps the notebook at her belt.* His casting ledger never left the Foundry. Every bell has one: what went into the metal, in what order, at what heat, and why. If I can read how this one was made, I can tell you why it stopped. I might even be able to tell you how to start it.`, to: 'again' },
      fight: { s: 'ilse', t: `I can mend people, a little, if they hold still. I know two or three notes the Hush cannot bear to hear. *She unhooks a short brass-headed hammer and regards it without much confidence.* And when I am frightened I hit things with this. I am frightened quite a lot, so I have had the practice.`, to: 'again' },
      join: { s: 'ilse', t: `Yes. *It comes out before you have finished asking.* Yes. Thank you. I have stood at that gate every morning for nine days telling myself today I'd go alone, and every morning I have come back here and counted tool-marks instead.`, fx: 'join:ilse quest:ledger:start' },
    },
  },
  odo: {
    start: [['flag:gate_open', 'later'], ['has:writ', 'writ'], ['', 'a']],
    nodes: {
      a: { s: 'odo', t: `*He is broad as the gate he stands in front of, grey in the beard, and he has plainly said this many times today.* East Gate's barred, by the Reeve's order and by mine. Nobody goes out on that causeway. *His hand rests flat on the bar.* I have carried too many people back along it who were certain they knew the fen.`, c: [
        { t: `What's out there?`, to: 'out' },
        { t: `You'd be through that gate yourself by now if you were allowed. It's in every word you say.`, to: 'tam', check: 'skill:persuade:4', if: '!flag:odo_opened_up' },
        { t: `I'll come back with a writ.` }] },
      out: { s: 'odo', t: `Deserters on Gallows Bridge, to start with. Half my own watch. I drilled them, I fed them, I know which of them snores. *He spits, neatly, to one side.* Past the bridge, the Foundry. Past the Foundry I couldn't tell you, and I've reached the age where I've stopped asking what's past things.`, to: 'a' },
      tam: { s: 'odo', t: `*The big hands go still.* ...My brother Tam went up to the Foundry nine years back, to be a bell-hand. Proudest day of our mother's life. Never one letter after. Not one. *He looks at you properly for the first time, and it is not friendly.* You've sharp ears, stranger. Don't use them on me twice. Bring a writ, and then we'll talk like people.`, fx: 'flag:odo_opened_up xp:15', to: 'a' },
      writ: { s: 'odo', t: `*He reads the writ once, slowly, and then the seal a second time, as if it might be persuaded to say something else.* That's Aldith's ring, right enough. Then the gate's yours. *He folds the paper into his tabard.* And I'm coming through it with you. I'm not asking. That causeway was my watch, and those are my deserters sitting on my bridge.`, c: [
        { t: `I'd be glad of a shield beside me, Sergeant.`, to: 'joined', fx: 'take:writ flag:gate_open join:odo quest:bell:4 quest:tam:start approve:odo:+1' },
        { t: `I work alone.`, to: 'alone', fx: 'take:writ flag:gate_open quest:bell:4' }] },
      joined: { s: 'odo', t: `Odo. *He hauls the bar up one-handed and sets it against the wall.* "Sergeant" is for people I'm allowed to shout at. You, I'll have to reason with, which I'm told I'm worse at.` },
      alone: { s: 'odo', t: `Then you'll die alone, and it'll be me that opened the gate for it. *A long moment. Then the bar comes up.* ...Fine. It's open. I'll be standing right here when the fen changes your mind. It changes everybody's.` },
      later: { s: 'odo', t: `Changed your mind? *He glances out along the causeway.* The fen hasn't changed its.`, c: [
        { t: `Come with me.`, to: 'joined', if: '!flag:tam_done', fx: 'join:odo quest:tam:start' },
        { t: `Come with me. There's something of your brother's you ought to have.`, to: 'joined', if: 'flag:tam_done', fx: 'join:odo' }, { t: `Not yet.` }] },
    },
  },
  sable: {
    start: [['flag:met_sable', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'sable', t: `*She is leaning in the one patch of shade on the street as though she had rented it, a violet-grey scarf loose at her throat, and she lets you get almost past before she speaks.* So you're the Reeve's stray. The word is you'll be going out the East Gate. *A half-smile.* The word is also that a man called Hesk is sitting on Gallows Bridge with a pack of deserters and my boat. I find I have opinions about the boat.`, fx: 'flag:met_sable', to: 'again' },
      again: { s: 'sable', t: `Well, then. *She pushes off the wall.* Are you and I doing business, or are we just admiring each other?`, c: [
        { t: `Your boat?`, to: 'boat' }, { t: `You know the fen?`, to: 'fen' },
        { t: `A fair cut of whatever we find. Done.`, to: 'joined', fx: 'join:sable quest:debts:start approve:sable:+1' },
        { t: `You need that bridge cleared a good deal more than I need a guide. You'll come for the boat. No cut.`, to: 'nocut', check: 'skill:persuade:3' },
        { t: `I don't travel with smugglers.`, to: 'no' }] },
      boat: { s: 'sable', t: `A reed-runner. Fast, shallow, quiet as a cat on a quilt. She carried certain things up certain channels that the toll-house was happier not hearing about. *The smile stays; her eyes do not join it.* Hesk took her the night he deserted. Her, and the cargo aboard her, and with it my good name with every buyer between here and the coast. I can earn the cargo back. The name is harder.`, to: 'again' },
      fen: { s: 'sable', t: `Every channel, every sandbar, every place it'll take a boot and every place it'll keep one. There's a ford north of the bridge that isn't on any map in Brinemoor. *She taps her temple.* It isn't on any map because I am the map. Take me along and I'll walk you over it dry.`, to: 'again' },
      joined: { s: 'sable', t: `Partners, then. *She spits in her palm, thinks better of offering it, and wipes it on her coat.* One thing. Don't say "smuggler" where the Sergeant can hear. He knows. He has always known. He simply prefers not having to.` },
      nocut: { s: 'sable', t: `*She laughs out loud, and it is the first unguarded thing she has done.* Ha! And here I had you down as soft. Look at you, haggling with a woman's grief. Fine. For the boat, and not a mark more. I'll remember you can do that.`, fx: 'join:sable quest:debts:start flag:sable_no_cut' },
      no: { s: 'sable', t: `*She settles back into her shade, entirely unoffended.* Then enjoy the bridge. Give Hesk my love on your way into the river.` },
    },
  },
  merrin: {
    start: [['flag:met_merrin', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'merrin', t: `*The woman behind the counter is drying a tankard that is already dry. She looks you over the way you would look over a boat you were thinking of trusting.* You'll be the one the Reeve sent for. Merrin Oake. This is the Dry Rope, and before you ask: when a boat comes home, her crew hangs the wet line over my door and I stand them the first cup. *She nods at the lintel.* That one's been bone dry eleven days. So. I've beds, I've broth, and I've ears, and at present I'm doing a far better trade in the last.`, fx: 'flag:met_merrin', to: 'again' },
      again: { s: 'merrin', t: `*Merrin sets the tankard down and leans on the counter.* What'll it be?`, c: [
        { t: `A bed and a hot meal for all of us. (5 coin)`, to: 'bed', if: 'gold:5' },
        { t: `A bed and a hot meal for all of us. (5 coin; you are short)`, to: 'short', if: '!gold:5' },
        { t: `What are people saying?`, to: 'rumor' },
        { t: `Why does nobody in here go home?`, to: 'home' },
        { t: `Nothing just now.` }] },
      bed: { s: 'narrator', t: `Broth with more eel in it than you expected, bread still warm, and a bed under the eaves with the fire's last heat coming up through the boards. You sleep like something sunk. Nobody rings anything. When you come down, Merrin has left your boots by the hearth to dry.`, fx: 'gold:-5 heal', to: 'bed2' },
      bed2: { s: 'merrin', t: `*She slides a heel of bread across the counter, unasked.* For the road. You all look like people again. Try to come back looking the same.` },
      short: { s: 'merrin', t: `*She glances at your purse, and then, kindly, does not glance at it again.* Then it's broth on the house and the bench by the fire, and you'll owe me a story. I won't have it said that the Dry Rope turned out the one soul in Brinemoor who was walking toward the trouble.`, fx: 'heal' },
      rumor: { if: 'flag:gate_open', else: 'rumor0', s: 'merrin', t: `*She lowers her voice, though there is nobody in the room who is not already listening.* The Sergeant unbarred the East Gate for you. That's the first time that bar has come off in a fortnight, and half the town watched from behind their shutters. They say Hesk's lot are on Gallows Bridge and that he was a decent man once. Both can be true. Mind the reeds north of the causeway: the cutters won't go there now, and the cutters will go anywhere.`, to: 'again' },
      rumor0: { s: 'merrin', t: `*She lowers her voice, though there is nobody in the room who is not already listening.* That the bell rang empty the night Ansel's ferry went down, and that Old Wenna hasn't slept since. That the Reeve has a writ ready and nobody to carry it. And that something came up the tower stair that had no business having feet. *She shrugs.* I only pour. But I'd talk to Wenna, and I'd go careful near that bell.`, to: 'again' },
      home: { s: 'merrin', t: `Listen. *She holds up a finger, and for a moment nobody speaks, and the quiet comes down on the room like a lid.* That. You notice it at home, with the door shut and the children asleep. Here there's always someone coughing, or lying about a fish. *She picks the tankard up again.* I've not charged for the benches since it started. It didn't seem the thing to be making money on.`, to: 'again' },
    },
  },
  hobb: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'hobb', t: `*A round man in a green apron hung with eel-hooks, bottles and one small brass bell he has stuffed with wool.* Hobb's the name, and Hobb's the stall! Tonics, hooks, coats, and a kind word thrown in at no charge. Prices are what they are, I'm afraid. Nothing's come down that causeway in a fortnight but bad news, and I can't sell that.`, c: [
        { t: `Show me what you have.`, fx: 'shop:hobb' }, { t: `Heard anything worth hearing?`, to: 'rumor' }, { t: `Not today.` }] },
      rumor: { s: 'hobb', t: `*He leans over the counter, delighted to be asked.* Old Ansel's ferry went down off the south spur the very night the bell stopped. He's sat on the pier since, hasn't said ten words. And the reed-cutters swear there's something big gone to nest in the wallow up north-east. Big enough to have young. *He straightens, tapping his nose.* I would not go looking. But then I sell tonics, so by all means go looking.`, to: 'a' },
    },
  },
  carrow: {
    start: [['done:measures:exposed', 'thanks'], ['done:measures', 'hmph'], ['stage:measures:2', 'have'], ['started:measures', 'well'], ['', 'a']],
    nodes: {
      a: { s: 'carrow', t: `*A widow in black with a basket on her arm plants herself squarely in your road.* You. The Reeve's stranger. You've an honest face, or one that'll pass for it. Dunmore Pell sells his flour by the "pound," and my pound loaf comes out of the oven the size of my fist. *She holds the fist up for inspection.* His weights are shaved. I'd swear to it on my husband's stone, and I do not swear on that lightly, he was particular.`, c: [
        { t: `I'll look into it.`, fx: 'quest:measures:start' }, { t: `That's no trouble of mine.` }] },
      well: { s: 'carrow', t: `Well? *The basket shifts to the other arm.* Have you had a look at his weights, or only at his smile? He's free enough with the one.` },
      have: { s: 'carrow', t: `*Her eyes fasten on what you're carrying.* Those are his. Those are his! Give them here, and I'll have Dunmore Pell stood in front of the Reeve before the noon bell. Before where the noon bell would be.`, c: [
        { t: `Take them. Let the whole market see what a pound has been weighing.`, to: 'done', fx: 'take:short_weights quest:measures:done:exposed gold:+40 approve:odo:+1 flag:pell_exposed' }, { t: `Not yet.` }] },
      done: { s: 'carrow', t: `*She turns a weight over and runs her thumbnail across its base.* Ha! File-marks, plain as a bishop's nose. *A purse comes out of the basket.* Here. From the widows' purse, and don't you argue, we voted. You've fed more mouths in this town today than you'll ever meet.` },
      thanks: { s: 'carrow', t: `A pound is a pound again in Brinemoor. *She gives you one short nod, which from her is a parade.* I'll remember who saw to that.` },
      hmph: { s: 'carrow', t: `Pell's loaves have got bigger of a sudden. Funny, that. Nobody stood up in the market and said why. *She sniffs.* I suppose I ought to thank you. I suppose.` },
    },
  },
  pell: {
    start: [['done:measures:mercy', 'd_mercy'], ['done:measures:exposed', 'd_exposed'], ['done:measures', 'd_black'], ['stage:measures:2', 'caught'], ['started:measures', 'q'], ['', 'a']],
    nodes: {
      a: { s: 'pell', t: `*A flour-dusted man with a thin moustache and a smile that arrives a little before he does.* Finest flour in Brinemoor! Only flour in Brinemoor, these days, ha, but I'd say it regardless. Something for the road, friend? A traveller wants bread in him.` },
      q: { s: 'pell', t: `Finest flour in Brinemoor! Only flour in... *The smile stays exactly where it is while everything behind it changes.* ...Why are you looking at my scales like that?`, c: [
        { t: `Widow Carrow is telling the whole market. Show me the weights now, and you still get a say in how this ends.`, to: 'confess', check: 'skill:persuade:3' },
        { t: `(Look closely at the scale.) Your pound weight has file-marks on its base.`, to: 'confess', check: 'attr:wits:3' },
        { t: `Just looking.` }] },
      confess: { s: 'pell', t: `*The smile goes out of his face like a tide.* ...It's the causeway. There's no grain coming in, none, and I've six mouths at home that don't understand a fortnight. I shaved an ounce. I told myself it was the one ounce. *He reaches under the counter with a shaking hand.* Then it was another. Here. Take the cursed things. I can't stand to pick them up any more.`, fx: 'give:short_weights quest:measures:2', to: 'caught' },
      caught: { s: 'pell', t: `*He has both floury hands flat on the counter, as if it might otherwise get away.* Please. Whatever you mean to do, say it. What do you want?`, c: [
        { t: `Honest weights from today, and you make good what you owe, quietly, sack by sack. I keep these to be sure of it.`, to: 'mercy', fx: 'take:short_weights quest:measures:done:mercy give:bright_tonic approve:ilse:+1 flag:pell_mercy' },
        { t: `Eighty marks, and you can have them back.`, to: 'black', fx: 'take:short_weights gold:+80 quest:measures:done:blackmail approve:sable:+1 approve:odo:-1 approve:ilse:-1 flag:pell_blackmail' },
        { t: `The ounces you shaved never reached your till. Your own children are thin. Where does the flour go, Pell?`, to: 'fed', if: '!flag:pell_fed' },
        { t: `I'm taking these to Widow Carrow.` }] },
      fed: { s: 'pell', t: `*He looks, of all things, embarrassed.* ...The tower step. Every night, a bowl of it, on the tower step. My gran did it, and hers. "A bell that's fed is a bell that's heard." That was the saying, when I was small; nobody says it now. *He rubs flour into his palms.* When the grain stopped coming I'd nothing to spare for it. So I took it out of the pound. I thought, if the bell's gone hungry, perhaps that's why it's gone quiet. And the bowl is always empty by morning. Always. I never once stayed to see what empties it.`, fx: 'flag:pell_fed xp:20', to: 'caught' },
      mercy: { s: 'pell', t: `Every sack. Every one, I swear it on the children. *He fumbles a stoppered bottle out from behind the flour bins and pushes it into your hands.* Here. It isn't much, but it's the good tonic, the one I was keeping back for the winter. I'd sooner you had it than I did.` },
      black: { s: 'pell', t: `*He counts it out coin by coin and does not look up once.* Eighty. Yes. Fine. *The weights vanish under the counter.* We never spoke, you and I. I never saw your face.` },
      d_mercy: { s: 'pell', t: `An honest pound! *He drops the weight on the pan with a flourish and watches the beam settle dead level.* Look, I'll weigh it in front of you. I weigh it in front of everyone now. I've come to rather like the sound it makes.` },
      d_exposed: { s: 'pell', t: `Come to admire your work? *The stall is very clean and very empty.* I've a fine to pay and not a soul buying. I hope the widow's loaf was worth it.` },
      d_black: { s: 'pell', t: `We're square, you and I. *He is already looking past your shoulder.* Keep walking.` },
    },
  },
  pell_store: {
    start: [['stage:measures:1', 'a'], ['', 'empty']],
    nodes: {
      a: { s: 'narrator', t: `Behind Pell's stall, half hidden by empty sacks, a cellar hatch is set into the cobbles. The padlock on it is new and rather better than a flour-seller ought to need.`, c: [
        { t: `Slip inside while the market is looking the other way.`, to: 'in', check: 'skill:sneak:3' },
        { t: `Pick the padlock.`, to: 'in', check: 'skill:tinker:3' }, { t: `Leave it.` }] },
      in: { s: 'narrator', t: `Flour dust, mouse-traps, the sour smell of a cellar near water. And on a shelf at the back, wrapped in a clean cloth as if they were something to be ashamed of, a second set of brass weights. Each one has been filed, very patiently, just a little light. Beside them sits a wooden bowl, floured white, and a slate with a tally on it that has nothing to do with money. Across the top someone has chalked two words: FOR THE BELL.`, fx: 'give:short_weights quest:measures:2' },
      empty: { s: 'narrator', t: `Pell's storeroom. Flour, traps, damp. Nothing else down here is worth the trouble of the stairs.` },
    },
  },
  ansel: {
    start: [['done:lantern:returned', 'd_ret'], ['done:lantern', 'd_kept'], ['stage:lantern:2', 'have'], ['started:lantern', 'wait'], ['', 'a']],
    nodes: {
      a: { s: 'ansel', t: `*An old man in an oilskin sits at the end of the pier with his boots over the water, and he begins as though you had been talking for some time.* She went down off the south spur. The Marigold. I'd lit the lantern, same as every dusk these forty years, and then the bell stopped. And the light... *He holds up a hand, fingers spread, and closes it on nothing.* It just didn't carry. Went a boat's length and gave up. I put her on the old piles at full pole.`, to: 'b' },
      b: { s: 'ansel', t: `The lantern's still aboard her. It was my father's, and his before. It never was much for the living. It was for the drowned, so they'd know which way was shore. *He turns his head at last; his eyes are very pale.* Would you bring it home? I've nothing to pay you with but thanks, and I know what that's worth at Hobb's.`, c: [
        { t: `I'll look for it.`, fx: 'quest:lantern:start' }, { t: `I'm sorry about your boat.` }] },
      wait: { s: 'ansel', t: `South of the causeway, where the water goes black. *He nods toward it without looking.* You'll know her. You'll see her ribs.` },
      have: { s: 'ansel', t: `*He is on his feet before you reach him, and he does not seem to know he has stood.* That's her. Oh, that's the light. Look at the dent in her, I did that when I was nine.`, c: [
        { t: `There was a fare-slate in the locker with it. Your last crossing that night: a cantor, two of brass, and something long wrapped in sailcloth.`, to: 'truth', if: 'flag:ferry_slate !flag:ansel_truth' },
        { t: `It's yours. Light it.`, to: 'ret', fx: 'take:lantern quest:lantern:done:returned gold:+30 approve:odo:+1 approve:ilse:+1 flag:lantern_returned' },
        { t: `I need it more than you do, old man.`, to: 'kept', fx: 'quest:lantern:done:kept approve:sable:+1 approve:ilse:-1 approve:odo:-1 flag:lantern_kept' },
        { t: `Not yet.` }] },
      truth: { s: 'ansel', t: `*He sits down again, slowly, as if the pier had been pulled out from under him.* ...I've not said it to a soul. Aye. I carried him. Cantor Corvane, and his two brass men, and that thing in its sailcloth, humming like a hive. He paid in silver and he wept the whole way over. And when we were out past the spur he said to me, "Forgive me, ferryman. After tonight nobody will pay your dead their fare but you." *His pale eyes come up.* Then the bell stopped. Mid-stroke. And my light went out a boat's length from the bow. He knew it would. He'd known when he stepped aboard.`, fx: 'flag:ansel_truth xp:40', to: 'have' },
      ret: { s: 'ansel', t: `*He takes it in both hands and stands a while with his forehead against the glass.* Here. The Marigold's fare-box. She's no more use for it and neither have I. *He is already trimming the wick.* Thank you. The dead will know the shore again tonight. I'll tell them who to thank.` },
      kept: { s: 'ansel', t: `*His hands stay out a moment longer, then go slowly back to his knees.* ...Aye. Maybe you do. *He sits down again, facing the water.* It's dark where you're going. Darker than here. Mind it shows you the way back and not only the way in.` },
      d_ret: { s: 'ansel', t: `*The lantern hangs from the last pile of the pier, its flame small and steady.* Lit at dusk. Every dusk. They're finding their way in, you know. I hear them come up the shingle.` },
      d_kept: { s: 'narrator', t: `He does not look up from the water. He does not look as though he will again.` },
    },
  },
};
