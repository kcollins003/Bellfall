// Fenward dialogue.
export default {
  hesk: {
    start: [['flag:bridge_clear', 'gone'], ['flag:met_hesk', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'hesk', t: `*A big man in good mail is sitting on an upturned cask in the middle of the bridge, a length of chain looped idly round one fist. He does not get up.* That's far enough, friends. You'll have noticed Gallows Bridge is a toll bridge again. By order of me. Forty marks a head, or you're welcome to try the river. *He nods at the black water.* There are leeches in there as long as my arm. I've measured.`, fx: 'flag:met_hesk quest:bridge:start', to: 'odo' },
      odo: { if: 'party:odo', else: 'sable', s: 'odo', t: `*Odo has stopped walking. His voice is very quiet.* Hesk. You took the oath standing at my left shoulder. I held the book.`, to: 'odo2' },
      odo2: { s: 'hesk', t: `And you stood on that wall and listened to the bell stop, Sergeant, same as I did. *The chain clinks as he shifts.* The only difference between us is that I quit pretending the wall still meant something. Don't look at me like a father. You were never that good at it.`, to: 'sable' },
      sable: { if: 'party:sable', else: 'again', s: 'sable', t: `Hello, Hesk. *Sable strolls to the front as if arriving at a party.* That's my bridge you're sat on. That's my ring on your hand. And I would bet what's left of my reputation that my boat is tied up underneath us right now, with your dirty boots in her.`, to: 'sable2' },
      sable2: { s: 'hesk', t: `*For the first time his eyes do something other than count.* Wren. Well, now. I'd have sworn the fen had eaten you. I had a drink to it.`, to: 'again' },
      again: { s: 'hesk', t: `Well? *He opens his free hand, palm up.* Coin, or the river. I'm not a hard man. I'll let you choose.`, c: [
        { t: `We're crossing. Stand aside, or be moved aside.`, to: 'fight' },
        { t: `Here. A hundred and twenty for the lot of us.`, to: 'paid', check: 'gold:120', fx: 'gold:-120 flag:bridge_clear flag:hesk_paid quest:bridge:done:paid resolve:fen_bridge xp:170 approve:odo:-1' },
        { t: `The bell's Tongue is at the Foundry. If I don't cross, the Hush takes this bridge, and it takes it with you sitting on it. You know I'm right. You've seen it coming.`, to: 'talked', check: 'skill:persuade:5', fx: 'flag:bridge_clear flag:hesk_talked quest:bridge:done:talk resolve:fen_bridge xp:170' },
        { t: `Sable. I believe this one's yours.`, to: 'deal', if: 'party:sable' },
        { t: `We'll find another way.`, to: 'leave' }] },
      fight: { s: 'hesk', t: `*He sighs like a man asked to move a cart, and stands, and the chain pays out to its full ugly length.* Lads! On your feet. Time to earn your supper.`, fx: 'combat:fen_bridge' },
      paid: { s: 'hesk', t: `*He weighs the purse, tosses it to a man behind him, and sweeps an arm toward the far bank like an innkeeper.* A pleasure doing honest business. Mind the third plank. It's the only thing on this bridge that'll rob you for nothing.`, to: 'sour' },
      talked: { s: 'hesk', t: `*He is silent long enough for his men to start glancing at one another.* ...I've sat here eleven nights. I've seen what comes up the east road once it's dark. It doesn't walk right. *The chain goes slack in his hand.* Go. Go on, all of you. And if you find the thing that did this, hit it once for the East Gate. Tell it Hesk sends his regards.`, to: 'sour' },
      sour: { if: 'party:sable', s: 'sable', t: `*Sable watches the bridge go by under her feet without a word, until she can't.* So he keeps my boat. Fine. Good. Some debts keep. *She catches your eye.* Don't look at me like that. I said fine.`, fx: 'quest:debts:done:left approve:sable:-1' },
      deal: { s: 'sable', t: `Here's my offer, and you'll want to listen, because I'm only saying it the once. You're a sergeant playing at toll-keeper. I've run this fen since I was nine years old. You don't know what to charge, who to wave through, or which reeve's clerk to pay. *She smiles.* So you keep your men and your skin, and you work this bridge for me. Or my friends here take it off you for nothing, and I work it myself.`, to: 'deal2' },
      deal2: { s: 'hesk', t: `*He looks at her. He looks at the people standing behind her. He does the sum.* ...Half.`, to: 'deal3' },
      deal3: { s: 'sable', t: `A third. *She holds out her hand, and waits, and goes on waiting.* And my ring. Off the finger, Hesk. Slowly. I want to enjoy it.`, fx: 'flag:bridge_clear flag:sable_bridge quest:bridge:done:sable quest:debts:done:deal resolve:fen_bridge xp:170 give:signet approve:sable:+2 approve:odo:-1' },
      leave: { s: 'hesk', t: `Suit yourselves. *He settles back onto his cask.* The fen's wide. It's kept wider men than you.` },
      gone: { s: 'narrator', t: `The bridge stands open. The cask is still there in the middle of it, with nobody on it.` },
    },
  },
  hesk_dead: {
    start: [['party:sable', 's'], ['', 'n']],
    nodes: {
      s: { s: 'narrator', t: `Sable kneels on the planks beside Hesk and takes his hand almost gently. The signet is tight. She has to work it over the knuckle.`, to: 's2' },
      s2: { s: 'sable', t: `That's mine. *She closes her fist round it and stays where she is, looking at his face.* ...Eleven nights I've thought about this. I had a whole speech ready. *A short breath.* I thought it would feel a good deal better than it does.`, fx: 'quest:debts:done:blood approve:sable:+1' },
      n: { s: 'narrator', t: `Gallows Bridge is quiet. Nothing is left to hold the barricade but its own weight, and that can be dragged aside.` },
    },
  },
  ferry_locker: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `Under the lantern, in the bottom of the locker, lies the Marigold's fare-slate. The ferryman chalked every crossing on it. The last line is in a shaking hand: "1 passenger, robed. 2 of brass. 1 bundle, long, in sailcloth. Hums. Paid in silver. East bank." It is dated the night the bell stopped.`, fx: 'flag:ferry_slate xp:15', to: 'i' },
      i: { if: 'party:ilse', s: 'ilse', t: `*Ilse reads it twice.* He didn't go by the causeway at all. He crossed here, by water, in the dark, with the Tongue in his lap. And the ferryman has sat on that pier for eleven days and said nothing to anyone. *She looks back toward Brinemoor.* I don't think it's the boat he's grieving.` },
    },
  },
  ford: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `Here the river spreads itself wide and slow, and the reeds stand up out of it in a wall as dense as thatch. It looks like the end of the bank. It is meant to.`, c: [
        { t: `Find the channel through.`, to: 'found', check: 'skill:sneak:4', fx: 'flag:ford_found xp:20' },
        { t: `Sable?`, to: 'sable', if: 'party:sable', fx: 'flag:ford_found approve:sable:+1' },
        { t: `You grew up reading reed-beds. There is always a way through.`, to: 'found', if: 'bg:fenwalker', fx: 'flag:ford_found' },
        { t: `Leave it.` }] },
      found: { s: 'narrator', t: `There. Not a path so much as a habit: a gap one body wide where the stems lean the same way, and under a hand's depth of water, a bar of pale gravel. Someone has poled a boat through here, often, and taken care each time to leave no sign.` },
      sable: { s: 'sable', t: `*She parts the reeds with two fingers, like a curtain she hung herself.* Told you. I'm the map. Keep to the gravel, walk like the water's asleep, and for the love of your own neck don't splash. Hesk's bowmen can't shoot, but they can hear.` },
    },
  },
  gibbet: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `Gallows Bridge takes its name from this frame: black oak, older than the planking, leaning out over the water. Nobody has hung from it in living memory. The rope on it is new.`, c: [
        { t: `Why new rope?`, to: 'law', check: 'skill:lore:2' }, { t: `Move on.` }] },
      law: { s: 'narrator', t: `The old toll-law is short on the subject. A keeper who takes blood for toll hangs from his own bridge. Hesk has read it, evidently. He put up fresh rope where every traveller would see it, to say that the law out here has a new owner.` },
    },
  },
  shrine: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A fen shrine, a single stone older than the causeway, worn smooth as a river pebble. Travellers leave a piece of sea-glass here on the way home, to say they got there. There is not much sea-glass.`, c: [
        { t: `Read the worn dedication.`, to: 'read', check: 'skill:lore:3', if: '!flag:shrine_read', fx: 'flag:shrine_read give:saltglass xp:20' },
        { t: `Leave an offering of five marks.`, to: 'offer', check: 'gold:5', if: '!flag:shrine_offering', fx: 'gold:-5 flag:shrine_offering heal' },
        { t: `Leave.` }] },
      read: { s: 'narrator', t: `The letters have nearly gone back into the stone. "To the Listeners Below, who keep our names." So the Hush had worshippers, once, and they were grateful to it. Behind the stone, on a rotted cord, hangs a charm of salt-glass, left there for whoever could still read this.` },
      offer: { s: 'narrator', t: `The coins ring on the stone. And for the length of one breath the fen sounds like a fen: frogs, a wading bird somewhere, wind going through ten thousand reeds. Then it is taken away again. But something in your shoulders has come unknotted, and stays that way.` },
    },
  },
  wallow_sign: {
    start: [['dead:fen_bogmother', 'dead'], ['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `Someone has cut a warning into the post, for people who cannot read: a wave, a skull, and tally-marks. A great many tally-marks. The oldest are grey and furred with moss. The newest is still white.`, to: 's' },
      s: { if: 'party:sable', s: 'sable', t: `The Bog-Mother. *Sable counts the marks under her breath and gives up.* She was old when my gran poached this water. Every one of those was carrying something, mind. Purses. Rings. There's a fortune sat in that mud. *She glances at you sideways.* I'm only saying. We'd want to be a good deal stronger first.` },
      dead: { s: 'narrator', t: `Somebody ought to cut one last mark into this post, and then draw a line through all of them.` },
    },
  },
};
