// Brinemoor dialogue. Node: { s: speaker, t: text, to: next, c: choices[], fx: effects, if/else: gate }.
// Choice: { t, to, if, check, fx }. No `to` ends the conversation.
export default {
  intro: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `Eleven days on the Toll Road, and for the last three you have not heard a single bird. Brinemoor's west gate stands open. Its bell should be ringing the hour. It is not.`, to: 'b' },
      b: { s: 'brin', t: `Hoy! You're the one the Reeve sent for? Go on in. Her hall's the red roof, just up the lane. And mind the quiet. It gets in your ears.`, to: 'c' },
      c: { s: 'narrator', t: `Tap the ground to walk. Tap people and things to use them. Long-press anything to inspect it. The ◎ button shows what can be used nearby.` },
    },
  },
  brin: {
    start: [['flag:gate_open', 'later'], ['', 'a']],
    nodes: {
      a: { s: 'brin', t: `Reeve's hall is the red roof. Bell tower's the tall one, middle of town. East Gate's barred. Sergeant Odo's orders, and nobody argues with Sergeant Odo.`, c: [
        { t: `What's wrong with the quiet?`, to: 'q' }, { t: `Thanks.` }] },
      q: { s: 'brin', t: `My mum called me "boy" this morning. Just "boy". Stood there with her mouth open, looking for the rest of it. That's what's wrong with it.` },
      later: { s: 'brin', t: `You got the East Gate open? Then you're braver than me, and I'm paid to be brave.` },
    },
  },
  reeve: {
    start: [['quest:bell:3', 'go'], ['stage:bell:2', 'report'], ['started:bell', 'waiting'], ['', 'first']],
    nodes: {
      first: { s: 'reeve', t: `You came. Good. I am Aldith, Reeve of Brinemoor. Eleven days ago the Low Bell stopped mid-toll. Since then the fen has gone silent, and the silence is walking toward us.`, c: [
        { t: `What does a bell have to do with silence?`, to: 'lore' },
        { t: `What do you need from me?`, to: 'task' },
        { t: `A bell that stops mid-toll has had its tongue pulled.`, to: 'ringer', if: 'class:mender|bg:ringer !flag:reeve_ringer' },
        { t: `A reeve doesn't send for strangers unless the town is desperate. What does it pay?`, to: 'pay', check: 'skill:persuade:3', if: '!flag:paid_upfront' }] },
      lore: { s: 'reeve', t: `The Low Bell holds back the Hush. That is all any of us were ever told. It rings, and the fen stays a fen. It stops, and people begin to forget their children's names.`, to: 'first' },
      ringer: { s: 'reeve', t: `Then you already know more than my whole council. Yes. The clapper is gone.`, fx: 'flag:reeve_ringer xp:10', to: 'first' },
      pay: { s: 'reeve', t: `Forty marks now, and you have cost yourself my good opinion. ...No. That was unfair of me. You'll need to eat. Take it.`, fx: 'gold:+40 flag:paid_upfront', to: 'first' },
      task: { s: 'reeve', t: `Eyes that are not from here. Go to the tower plaza and look at the bell. Old Wenna keeps it, and a Chimewright girl has been poking at it for days. Then tell me what you find.`, fx: 'quest:bell:1' },
      waiting: { s: 'reeve', t: `The bell first. The tower plaza, middle of town.` },
      report: { s: 'hero', t: `Things came down out of the bell tower. Small, quiet, hungry.`, to: 'r2' },
      r2: { s: 'reeve', t: `Hushlings. Inside the walls. ...Then it is as bad as Wenna says.`, to: 'r3' },
      r3: { s: 'reeve', t: `The bell's Tongue, its clapper, was taken to the Drowned Foundry to be "re-tuned". Cantor Corvane carried it off himself. Neither has come back.`, to: 'theft' },
      theft: { if: 'flag:stole_strongbox', else: 'writ', s: 'reeve', t: `One more thing. The gate strongbox was forced open today. I am choosing to believe that was the Hush. I will not choose that twice.`, to: 'writ' },
      writ: { s: 'reeve', t: `My writ for the East Gate. Sergeant Odo will let you through. He may insist on coming; let him. Find the Tongue. Bring back the bell's voice.`, fx: 'give:writ quest:bell:3 xp:30', c: [
        { t: `I'll find it.` }, { t: `And if Corvane doesn't want it found?`, to: 'why' }] },
      why: { s: 'reeve', t: `Then find out why. I would rather have a hard truth than another quiet night.` },
      go: { s: 'reeve', t: `The East Gate, traveller. Brinemoor does not have many nights left in it.` },
    },
  },
  wenna: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'wenna', t: `Sixty-one years I've pulled that rope. Never missed an hour. Eleven days ago it came down in my hands light as string. Nothing on the other end.`, c: [
        { t: `Who took the Tongue?`, to: 'who' }, { t: `What is the Hush?`, to: 'hush' },
        { t: `The bell isn't just loud. It's tuned to something.`, to: 'tuned', check: 'skill:lore:3', if: '!flag:wenna_hint' },
        { t: `Thank you, Wenna.` }] },
      who: { s: 'wenna', t: `Cantor Corvane. Came in the night with two Sextons, the brass ones from the Foundry. Said it had to be re-tuned. Said it kindly. He'd been crying.`, to: 'a' },
      hush: { s: 'wenna', t: `It's what was here before the bell. Not dark. Not cold. Just nothing listening back. You say a name into it, and the name doesn't come home.`, to: 'a' },
      tuned: { s: 'wenna', t: `Clever. Eight notes stitched on every chorister's cuff, and the eighth one nobody sings. The bell sings that one. Don't ask me what it's made of. I never wanted to know.`, fx: 'flag:wenna_hint xp:15', to: 'a' },
    },
  },
  low_bell: {
    start: [['flag:bell_inspected', 'after'], ['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `The bell-rope hangs slack. Far above, the Low Bell is a dark mouth with nothing in it. You pull. The rope gives. No sound comes down.`, to: 'b' },
      b: { s: 'narrator', t: `Something else does.`, fx: 'quest:bell:1 flag:bell_inspected xp:40' },
      after: { s: 'narrator', t: `The rope hangs slack. The bell above is empty.` },
    },
  },
  ilse: {
    start: [['flag:met_ilse', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'ilse', t: `Don't pull that rope again. Please. I'm Ilse Venn. I was apprenticed to the Chimewright who cast that bell. Every time someone rings an empty bell, the Hush hears where the door is.`, fx: 'flag:met_ilse', to: 'again' },
      again: { s: 'ilse', t: `I keep counting the tool-marks. As if the bell will have changed its mind.`, c: [
        { t: `What is a Chimewright doing in Brinemoor?`, to: 'why' }, { t: `Can you fight?`, to: 'fight' },
        { t: `I'm going to the Foundry. Come with me.`, to: 'join' }, { t: `Later.` }] },
      why: { s: 'ilse', t: `Finding out why my master's best work went dumb. His casting ledger never left the Foundry. If I can read how the bell was made, I can tell you why it stopped. Maybe how to mend it.`, to: 'again' },
      fight: { s: 'ilse', t: `I can mend. I can make the Hush flinch. And I hit things with a ringing-hammer when I'm frightened, which is often.`, to: 'again' },
      join: { s: 'ilse', t: `Yes. Yes, thank you. I have been trying to work up the nerve to go alone for nine days.`, fx: 'join:ilse quest:ledger:start' },
    },
  },
  odo: {
    start: [['flag:gate_open', 'later'], ['has:writ', 'writ'], ['', 'a']],
    nodes: {
      a: { s: 'odo', t: `East Gate's barred by the Reeve's order. Nobody goes out on the causeway. I've buried enough people who thought they knew the fen.`, c: [
        { t: `What's out there?`, to: 'out' },
        { t: `You want to go out there yourself. I can hear it.`, to: 'tam', check: 'skill:persuade:4', if: '!flag:odo_opened_up' },
        { t: `I'll be back with a writ.` }] },
      out: { s: 'odo', t: `Deserters at Gallows Bridge. Half my own watch, rot them. Past that, the Foundry. Past that I don't know, and I've stopped asking.`, to: 'a' },
      tam: { s: 'odo', t: `...My brother Tam went to the Foundry nine years back. Bell-hand. Never a letter. Don't push me, stranger. Bring a writ and we'll talk.`, fx: 'flag:odo_opened_up xp:15', to: 'a' },
      writ: { s: 'odo', t: `That's Aldith's seal. Right. The gate's yours. And I'm coming. That is not a request. The causeway was my watch, and those are my deserters on that bridge.`, c: [
        { t: `Glad to have a shield, Sergeant.`, to: 'joined', fx: 'take:writ flag:gate_open join:odo quest:bell:4 quest:tam:start approve:odo:+1' },
        { t: `I work alone.`, to: 'alone', fx: 'take:writ flag:gate_open quest:bell:4' }] },
      joined: { s: 'odo', t: `Odo. "Sergeant" is for people I'm allowed to shout at.` },
      alone: { s: 'odo', t: `Then you'll die alone, and I'll have opened the gate for it. ...Fine. It's open. I'll be here when you change your mind.` },
      later: { s: 'odo', t: `Changed your mind? The fen hasn't.`, c: [
        { t: `Come with me.`, to: 'joined', if: '!flag:tam_done', fx: 'join:odo quest:tam:start' },
        { t: `Come with me. There's something of your brother's you should have.`, to: 'joined', if: 'flag:tam_done', fx: 'join:odo' }, { t: `Not yet.` }] },
    },
  },
  sable: {
    start: [['flag:met_sable', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'sable', t: `You're the Reeve's stray. Word is you're going out the East Gate. Word is Hesk is sitting on Gallows Bridge with a pack of deserters and my boat.`, fx: 'flag:met_sable', to: 'again' },
      again: { s: 'sable', t: `So. Are we doing business?`, c: [
        { t: `Your boat?`, to: 'boat' }, { t: `You know the fen?`, to: 'fen' },
        { t: `A fair cut of what we find. Done.`, to: 'joined', fx: 'join:sable quest:debts:start approve:sable:+1' },
        { t: `You need me more than I need you. You come for the boat, not a cut.`, to: 'nocut', check: 'skill:persuade:3' },
        { t: `I don't travel with smugglers.`, to: 'no' }] },
      boat: { s: 'sable', t: `Fast little reed-runner. She carried things the toll-house didn't need to hear about. Hesk took her the night he deserted, and my cargo, and my good name with the buyers.`, to: 'again' },
      fen: { s: 'sable', t: `Every channel. There's a ford north of the bridge that isn't on any map, because I am the map. Take me along and I'll show you.`, to: 'again' },
      joined: { s: 'sable', t: `Then we're partners. Don't call me "smuggler" in front of the Sergeant. He knows. He just likes not having to know.` },
      nocut: { s: 'sable', t: `Ha. And there I was thinking you were soft. Fine. For the boat.`, fx: 'join:sable quest:debts:start flag:sable_no_cut' },
      no: { s: 'sable', t: `Then enjoy the bridge.` },
    },
  },
  hobb: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'hobb', t: `Hobb's the name. Tonics, hooks, coats. Prices are what they are; nothing's come down the causeway in a fortnight.`, c: [
        { t: `Show me what you have.`, fx: 'shop:hobb' }, { t: `Heard anything?`, to: 'rumor' }, { t: `Not today.` }] },
      rumor: { s: 'hobb', t: `Old Ansel's ferry went down off the south spur the night the bell stopped. And they say something big is nesting in the north-east wallow. I would not go looking.`, to: 'a' },
    },
  },
  carrow: {
    start: [['done:measures:exposed', 'thanks'], ['done:measures', 'hmph'], ['stage:measures:2', 'have'], ['started:measures', 'well'], ['', 'a']],
    nodes: {
      a: { s: 'carrow', t: `You. The Reeve's stranger. Dunmore Pell sells flour by the "pound" and my pound loaf comes out the size of a fist. His weights are shaved. I'd swear it on my husband's stone.`, c: [
        { t: `I'll look into it.`, fx: 'quest:measures:start' }, { t: `Not my trouble.` }] },
      well: { s: 'carrow', t: `Well? Have you looked at his weights?` },
      have: { s: 'carrow', t: `Those are his? Give them here and I'll have him in front of the Reeve by noon.`, c: [
        { t: `Take them. Let the whole market see.`, to: 'done', fx: 'take:short_weights quest:measures:done:exposed gold:+40 approve:odo:+1 flag:pell_exposed' }, { t: `Not yet.` }] },
      done: { s: 'carrow', t: `Ha! File-marks, plain as day. Here, from the widows' purse. You've fed more people than you know.` },
      thanks: { s: 'carrow', t: `A pound is a pound again. I'll remember who did that.` },
      hmph: { s: 'carrow', t: `Pell's loaves got bigger. Funny, that. I suppose I should thank you. I suppose.` },
    },
  },
  pell: {
    start: [['done:measures:mercy', 'd_mercy'], ['done:measures:exposed', 'd_exposed'], ['done:measures', 'd_black'], ['stage:measures:2', 'caught'], ['started:measures', 'q'], ['', 'a']],
    nodes: {
      a: { s: 'pell', t: `Finest flour in Brinemoor! Only flour in Brinemoor, these days, ha. Something for the road?` },
      q: { s: 'pell', t: `Finest flour in Brinemoor! ...Why are you looking at my scales like that?`, c: [
        { t: `Carrow is telling the whole market. Show me the weights now and you still get a say in how this ends.`, to: 'confess', check: 'skill:persuade:3' },
        { t: `(Look closely at his scale.) Your pound weight has file-marks on the base.`, to: 'confess', check: 'attr:wits:3' },
        { t: `Just looking.` }] },
      confess: { s: 'pell', t: `...It's the causeway. No grain coming in, and I've six mouths. I shaved an ounce. Then another. Here. Take the cursed things.`, fx: 'give:short_weights quest:measures:2', to: 'caught' },
      caught: { s: 'pell', t: `Please. What do you want?`, c: [
        { t: `Honest weights from today, and make good what you owe, quietly. I keep these.`, to: 'mercy', fx: 'take:short_weights quest:measures:done:mercy give:bright_tonic approve:ilse:+1 flag:pell_mercy' },
        { t: `Eighty marks and you can have them back.`, to: 'black', fx: 'take:short_weights gold:+80 quest:measures:done:blackmail approve:sable:+1 approve:odo:-1 approve:ilse:-1 flag:pell_blackmail' },
        { t: `I'm taking these to Widow Carrow.` }] },
      mercy: { s: 'pell', t: `Every sack. I swear it. Here, it's not much, but it's the good tonic.` },
      black: { s: 'pell', t: `Eighty. Yes. Fine. We never spoke.` },
      d_mercy: { s: 'pell', t: `An honest pound. Look, I'll weigh it in front of you.` },
      d_exposed: { s: 'pell', t: `Come to gloat? I've a fine to pay and nobody buying.` },
      d_black: { s: 'pell', t: `We're square. Keep walking.` },
    },
  },
  pell_store: {
    start: [['stage:measures:1', 'a'], ['', 'empty']],
    nodes: {
      a: { s: 'narrator', t: `A cellar hatch behind Pell's stall, padlocked.`, c: [
        { t: `Slip inside while the market is looking elsewhere.`, to: 'in', check: 'skill:sneak:3' },
        { t: `Pick the padlock.`, to: 'in', check: 'skill:tinker:3' }, { t: `Leave it.` }] },
      in: { s: 'narrator', t: `Flour, mouse-traps, and a second set of weights, each one filed a little light.`, fx: 'give:short_weights quest:measures:2' },
      empty: { s: 'narrator', t: `Pell's storeroom. Nothing else in it is worth the trouble.` },
    },
  },
  ansel: {
    start: [['done:lantern:returned', 'd_ret'], ['done:lantern', 'd_kept'], ['stage:lantern:2', 'have'], ['started:lantern', 'wait'], ['', 'a']],
    nodes: {
      a: { s: 'ansel', t: `She went down off the south spur. The Marigold. I'd lit the lantern, same as every dusk, and then the bell stopped and the light just didn't carry. Hit the old piles.`, to: 'b' },
      b: { s: 'ansel', t: `The lantern's still aboard. My father's. It showed the drowned which way was shore. Would you bring it home? I've nothing to pay with but thanks.`, c: [
        { t: `I'll look for it.`, fx: 'quest:lantern:start' }, { t: `I'm sorry about your boat.` }] },
      wait: { s: 'ansel', t: `South of the causeway. You'll see her ribs.` },
      have: { s: 'ansel', t: `That's her. That's the light.`, c: [
        { t: `It's yours. Light it.`, to: 'ret', fx: 'take:lantern quest:lantern:done:returned gold:+30 approve:odo:+1 approve:ilse:+1 flag:lantern_returned' },
        { t: `I need it more than you do, old man.`, to: 'kept', fx: 'quest:lantern:done:kept approve:sable:+1 approve:ilse:-1 approve:odo:-1 flag:lantern_kept' },
        { t: `Not yet.` }] },
      ret: { s: 'ansel', t: `Take this, the Marigold's fare-box. And thank you. The dead will know the shore again.` },
      kept: { s: 'ansel', t: `...Aye. Maybe you do. It's dark where you're going.` },
      d_ret: { s: 'ansel', t: `Lit at dusk. Every dusk.` },
      d_kept: { s: 'narrator', t: `He does not look up from the water.` },
    },
  },
};
