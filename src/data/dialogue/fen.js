// Fenward dialogue.
export default {
  hesk: {
    start: [['flag:bridge_clear', 'gone'], ['flag:met_hesk', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'hesk', t: `That's far enough. Gallows Bridge is a toll bridge again, by order of me. Forty marks a head, or you can try the river. The river has leeches as long as my arm.`, fx: 'flag:met_hesk quest:bridge:start', to: 'odo' },
      odo: { if: 'party:odo', else: 'sable', s: 'odo', t: `Hesk. You took the oath standing next to me.`, to: 'odo2' },
      odo2: { s: 'hesk', t: `And you watched the bell stop, same as I did, Sergeant. I just stopped pretending the wall mattered.`, to: 'sable' },
      sable: { if: 'party:sable', else: 'again', s: 'sable', t: `Hello, Hesk. That's my bridge you're standing on, that's my ring you're wearing, and I'd bet my boat is tied up underneath.`, to: 'sable2' },
      sable2: { s: 'hesk', t: `Wren. Thought the fen had eaten you.`, to: 'again' },
      again: { s: 'hesk', t: `Well? Coin, or the river?`, c: [
        { t: `We're crossing. Stand aside or be moved.`, to: 'fight' },
        { t: `Here. A hundred and twenty for the lot of us.`, to: 'paid', check: 'gold:120', fx: 'gold:-120 flag:bridge_clear flag:hesk_paid quest:bridge:done:paid resolve:fen_bridge xp:170 approve:odo:-1' },
        { t: `The bell's Tongue is at the Foundry. If I don't cross, the Hush takes this bridge with you on it. You know I'm right.`, to: 'talked', check: 'skill:persuade:5', fx: 'flag:bridge_clear flag:hesk_talked quest:bridge:done:talk resolve:fen_bridge xp:170' },
        { t: `Sable. This one's yours.`, to: 'deal', if: 'party:sable' },
        { t: `We'll find another way.`, to: 'leave' }] },
      fight: { s: 'hesk', t: `Lads! Earn your supper.`, fx: 'combat:fen_bridge' },
      paid: { s: 'hesk', t: `Pleasure. Mind the planks.`, to: 'sour' },
      talked: { s: 'hesk', t: `...I've seen what comes up the east road at night. Go. Go on. And if you find what did this, hit it once for the East Gate.`, to: 'sour' },
      sour: { if: 'party:sable', s: 'sable', t: `So he keeps my boat. Fine. Some debts keep. Don't look at me like that.`, fx: 'quest:debts:done:left approve:sable:-1' },
      deal: { s: 'sable', t: `Here's my offer. You're a sergeant playing at toll-keeper; I've run this fen since I was nine. Keep your men and your skin, and work the bridge for me. Or my friends here take it for nothing.`, to: 'deal2' },
      deal2: { s: 'hesk', t: `...Half.`, to: 'deal3' },
      deal3: { s: 'sable', t: `A third. And my ring. Off the finger, Hesk.`, fx: 'flag:bridge_clear flag:sable_bridge quest:bridge:done:sable quest:debts:done:deal resolve:fen_bridge xp:170 give:signet approve:sable:+2 approve:odo:-1' },
      leave: { s: 'hesk', t: `Suit yourself. The fen's wide.` },
      gone: { s: 'narrator', t: `The bridge is open.` },
    },
  },
  hesk_dead: {
    start: [['party:sable', 's'], ['', 'n']],
    nodes: {
      s: { s: 'narrator', t: `Sable kneels and works a signet ring off Hesk's hand.`, to: 's2' },
      s2: { s: 'sable', t: `That's mine. ...I thought it would feel better than this.`, fx: 'quest:debts:done:blood approve:sable:+1' },
      n: { s: 'narrator', t: `Gallows Bridge is quiet. The barricade can be pulled aside now.` },
    },
  },
  ford: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A wall of reeds, thick as thatch, where the river runs wide and slow.`, c: [
        { t: `Find the channel through.`, to: 'found', check: 'skill:sneak:4', fx: 'flag:ford_found xp:20' },
        { t: `Sable?`, to: 'sable', if: 'party:sable', fx: 'flag:ford_found approve:sable:+1' },
        { t: `You grew up reading reed-beds. There is a way through.`, to: 'found', if: 'bg:fenwalker', fx: 'flag:ford_found' },
        { t: `Leave it.` }] },
      found: { s: 'narrator', t: `There: a gap one body wide, and a gravel bar under a hand of water. Someone has poled through here, often.` },
      sable: { s: 'sable', t: `Told you. I'm the map. Stay on the gravel and don't splash. Hesk's bowmen have ears.` },
    },
  },
  gibbet: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `Gallows Bridge takes its name from this frame. The rope is new.`, c: [
        { t: `Why new rope?`, to: 'law', check: 'skill:lore:2' }, { t: `Move on.` }] },
      law: { s: 'narrator', t: `Toll-law: a keeper who takes blood-toll hangs from his own bridge. Hesk put up fresh rope to say the law belongs to him now.` },
    },
  },
  shrine: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A fen shrine, older than the causeway. Travellers leave sea-glass here on the way home. There is not much sea-glass.`, c: [
        { t: `Read the worn dedication.`, to: 'read', check: 'skill:lore:3', if: '!flag:shrine_read', fx: 'flag:shrine_read give:saltglass xp:20' },
        { t: `Leave an offering of five marks.`, to: 'offer', check: 'gold:5', if: '!flag:shrine_offering', fx: 'gold:-5 flag:shrine_offering heal' },
        { t: `Leave.` }] },
      read: { s: 'narrator', t: `"To the Listeners Below, who keep our names." The Hush had worshippers once. Behind the stone hangs a salt-glass charm, left for whoever could still read this.` },
      offer: { s: 'narrator', t: `For a moment the fen sounds like a fen. Frogs. Wind in the reeds. Then it is gone again, but you feel rested.` },
    },
  },
  wallow_sign: {
    start: [['dead:fen_bogmother', 'dead'], ['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `Carved into the post: a wave, a skull, and tally-marks. A great many tally-marks.`, to: 's' },
      s: { if: 'party:sable', s: 'sable', t: `The Bog-Mother. She was old when my gran poached here. There's a fortune in what she's eaten. I'm only saying. We'd want to be stronger first.` },
      dead: { s: 'narrator', t: `Someone should cut one last tally-mark, and then cross them all out.` },
    },
  },
};
