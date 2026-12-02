// Drowned Foundry dialogue, including the boss and the final choice.
export default {
  plaque: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A bronze plaque is let into the floor, its letters worn shallow by two centuries of feet. CAST HERE IN THE NINTH YEAR OF THE COMPACT: THE LOW BELL. LET IT BE FED AND LET IT BE HEARD.`, c: [
        { t: `"Fed"?`, to: 'fed', check: 'skill:lore:4|flag:pell_fed', if: '!flag:plaque_read', fx: 'flag:plaque_read xp:15' }, { t: `Move on.` }] },
      fed: { if: 'party:ilse', else: 'fed2', s: 'ilse', t: `*Ilse crouches and traces the word with one inky finger.* That's wrong. You don't feed a bell. You feed a furnace. You ring a bell, you hang it, you tune it. *Her finger stops.* ...Unless the man who cut this chose his word very, very carefully, and meant exactly what he said.` },
      fed2: { s: 'narrator', t: `Furnaces are fed. Bells are rung. Whoever cut this plaque had the whole language to choose from, and chose that word, and had it cast in bronze so that it would last.` },
    },
  },
  reliquary_door: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A door of dull brass, seamless but for a keyhole no larger than a fingernail. The keyhole is shaped, precisely, like a tiny bell-clapper.`, c: [
        { t: `Use the Reliquary Key.`, to: 'open', check: 'has:reliquary_key', fx: 'flag:reliquary_open' },
        { t: `Work the lock.`, to: 'open', check: 'skill:tinker:4', fx: 'flag:reliquary_open xp:20' },
        { t: `Leave it.` }] },
      open: { s: 'narrator', t: `The lock turns over with a single clear note, like a small bell struck under water. The door swings inward on a breath of cold, dry air that has been waiting a long time to get out.` },
    },
  },
  ledger_read: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A casting ledger, bound in oiled calf, written in a small and scrupulous hand. Alloys. Weights. Pour temperatures to the degree. Then you turn to where the tuning notes ought to begin, and there are no notes. There are names. Page after page after page of names.`, to: 'b' },
      b: { if: 'party:ilse', else: 'b2', s: 'ilse', t: `*Ilse reads over your arm, and you feel her stop breathing.* These are burial rolls. Brinemoor's dead. Two hundred years of them, every one, and beside each... "sung into the bronze." *Her voice has gone very small.* Oh, Master. The eighth note. That's what it's made of. The bell doesn't hold the Hush back. It pays it. It has been paying it, every hour, with them.`, to: 'c' },
      b2: { s: 'narrator', t: `Burial rolls. Every soul laid in Brinemoor's ground for two hundred years, and beside each name the same three words in the same neat hand: "sung into the bronze." The bell has never held the Hush back. It has been paying it, hour by hour, in the town's own dead.`, to: 'c' },
      c: { s: 'narrator', t: `So Cantor Corvane did not come in the night to steal the bell's voice. He came, weeping, to stop the payment.`, to: 'odo' },
      odo: { if: 'party:odo', else: 'd', s: 'odo', t: `*Odo has not come any closer to the book.* Tam's name will be in there. If he's dead. *A pause.* If he's been that lucky.`, to: 'd' },
      d: { s: 'narrator', t: `This book is the only proof there is. It weighs almost nothing. What do you do with it?`, c: [
        { t: `People have to know what has been done in their name. We keep it.`, to: 'kept', fx: 'quest:ledger:done:kept approve:ilse:+2 flag:ledger_kept' },
        { t: `No one should have to carry this. Burn it.`, to: 'burned', fx: 'take:ledger quest:ledger:done:burned approve:ilse:-2 approve:odo:+1 flag:ledger_burned' }] },
      kept: { if: 'party:ilse', s: 'ilse', t: `Thank you. *She takes it from you as if it were asleep.* There's more, in the margins. He was arguing with himself for years. Something about the Tongue being "carried." I don't understand it yet. I need time with him.` },
      burned: { if: 'party:ilse', s: 'ilse', t: `*She watches every page go.* Those were people. That was the only place in the world they were still written down. *She turns her face to the wall.* ...Give me a moment. Please. Just don't speak to me for a moment.` },
    },
  },
  tam: {
    start: [['flag:tam_done', 'done'], ['flag:met_tam', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A dormitory for bell-hands: two rows of narrow cots, most of them collapsed. At the last one stands one of the Hushed, grey as wet ash, folding and unfolding with great care a blanket that rotted to nothing years ago. Pinned to the ruin of its robe is a gate-hand's badge, tarnished black.`, fx: 'flag:met_tam', to: 'o' },
      o: { if: 'party:odo', else: 'again', s: 'odo', t: `*The sound that comes out of Odo is not quite a word at first.* ...Tam.`, to: 'again' },
      again: { s: 'narrator', t: `It turns toward you. The jaw works, patiently, the way a man works at a knot. Nothing comes out. It has been trying for a long time and it has not given up.`, c: [
        { t: `Odo. Say his name. All of it.`, to: 'rest1', if: 'party:odo' },
        { t: `(Sing the eighth note, the one nobody sings.)`, to: 'rest_lore', check: 'skill:lore:4' },
        { t: `It isn't him any more. Put it down.`, to: 'fight' },
        { t: `Back away.` }] },
      rest1: { s: 'odo', t: `*Odo takes off his helm. His voice comes out parade-ground steady, and it costs him everything to keep it there.* Tam Marrin. Gate-hand, second watch. You were late for every shift of your life, you little... *It cracks.* Tam. It's Odo. It's your brother. Your watch is over, lad. You can stand down.`, to: 'rest2' },
      rest2: { s: 'narrator', t: `The thing that was Tam Marrin stops folding. Its hands, very slowly, find the badge, and unpin it, and hold it out across the cot. Then there is only an empty robe settling to the floor, and a sound in the room like a breath let go after nine years.`, fx: 'resolve:fd_tam flag:tam_done flag:tam_rest give:tams_badge xp:60 approve:odo:+2 dialogue:tam_after' },
      rest_lore: { s: 'narrator', t: `One note, low and held, the one the choristers stitch on their cuffs and never sing. The Hushed thing goes utterly still, head tilted, like a man who has heard his own name called from another room. It unpins the badge and lays it on the cot, square, as for inspection. Then there is only a robe on the floor.`, fx: 'resolve:fd_tam flag:tam_done flag:tam_rest give:tams_badge xp:60 approve:odo:+1 approve:ilse:+1 dialogue:tam_after' },
      fight: { s: 'narrator', t: `It hears steel leave a scabbard. And something older than the grey in it, something drilled into it on a wall at dawn by a shouting sergeant, remembers what a gate-hand does about that.`, fx: 'approve:odo:-1 combat:fd_tam' },
      done: { s: 'narrator', t: `An empty cot. At its foot, neatly folded, a blanket that is not there.` },
    },
  },
  tam_after: {
    start: [['party:odo flag:tam_rest', 'rest'], ['party:odo', 'slain'], ['', 'none']],
    nodes: {
      rest: { s: 'odo', t: `Nine years I told our mother he'd write. Every feast day. "He'll write, Mam." *He turns the badge over in his big hands and rubs at the tarnish with his thumb.* ...He heard me. He knew the voice. That's more than I had when I woke this morning. *He holds it out.* Here. I can't wear it. But somebody should.`, fx: 'take:tams_badge give:tams_badge_worn quest:tam:done:rest' },
      slain: { s: 'odo', t: `He'd have wanted it quick. *Odo says it like a man reading from a card.* I'll tell myself that. I'll tell our mother that. *He pushes the badge at you without looking at it.* Take it. Go on. I can't have it on me.`, fx: 'take:tams_badge give:tams_badge_worn quest:tam:done:slain' },
      none: { s: 'narrator', t: `You pocket the badge. There is a name scratched on the back, in a boy's uneven hand. Somebody in Brinemoor will know it.`, fx: 'take:tams_badge give:tams_badge_worn' },
    },
  },
  flue: {
    start: [['flag:used_flue', 'used'], ['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A furnace flue has come down here, half choking its own throat with brick. But air is moving in it, cold on your face, and when you look up into the dark it goes on climbing toward the upper works.`, c: [
        { t: `Lead everyone up through it, quietly.`, to: 'up', check: 'skill:sneak:5' }, { t: `Leave it.` }] },
      up: { s: 'narrator', t: `Twenty minutes of soot and scraped knuckles and held breath, each of you climbing on the heels of the one above. Then a lip of broken brick, and you haul yourselves out above the flooded gallery, behind whatever has been waiting so patiently in it.`, fx: 'flag:used_flue xp:30 goto:foundry:flue' },
      used: { s: 'narrator', t: `The flue. You know where it goes, and your knees remember how.`, c: [{ t: `Climb.`, fx: 'goto:foundry:flue' }, { t: `Leave it.` }] },
    },
  },
  vault_door: {
    start: [['', 'a']],
    nodes: { a: { s: 'narrator', t: `A round door of bronze, taller than two men, cast all over with rings like the rings that spread from a struck bell. There is no handle, no hinge, no keyhole. It was made to open for the Gatewarden's sigil, and it has never in two hundred years opened for anything else.` } },
  },
  cantor: {
    start: [['flag:cantor_done', 'done'], ['flag:met_cantor', 'ch'], ['', 'a']],
    nodes: {
      a: { fx: 'flag:met_cantor', s: 'narrator', t: `The Bell Vault. The Low Bell hangs over the old casting pit, taller than a house, a crack running up its flank like a river on a map. Beneath it kneels a man in a cope of drowned bronze-green. Where his mouth and throat should be there is a smooth and careful hollow, healed long ago.`, to: 'b' },
      b: { s: 'narrator', t: `He does not speak. He cannot. But the great bell above him hums, very low, and the hum arranges itself inside your skull into something you understand.`, to: 'c' },
      c: { s: 'cantor', t: `«Go back. I gave my voice so that this would stay quiet. I sang its hours for thirty years before I learned what I was singing. I will not let you feed it again.»`, to: 'i' },
      i: { if: 'party:ilse', else: 'ch', s: 'ilse', t: `*Ilse's hand has gone to her own throat.* Cantor Corvane. He didn't lose his voice. He cut it out. He cut it out himself, so that no one, ever, by any means, could make him sing the eighth note again.`, to: 'ch' },
      ch: { s: 'narrator', t: `The hollow man waits on his knees. He has the patience of someone who has already done the hardest thing he will ever do.`, c: [
        { t: `We have read Oren's ledger. We know what the bell eats. We came to end this properly, not to feed it. Let us pass.`, to: 'spare', if: 'has:ledger', check: 'skill:persuade:5|skill:lore:5' },
        { t: `Ansel the ferryman told me what you said on the water. "Nobody will pay your dead their fare but you." You did not come here to rob them. You came to stop them being robbed.`, to: 'heard', if: 'flag:ansel_truth' },
        { t: `Brinemoor is dying, Cantor. We need the Tongue.`, to: 'dying' },
        { t: `Stand aside or fall.`, to: 'fight' }] },
      dying: { s: 'cantor', t: `«Brinemoor has been dying for two hundred years. One grave at a time, and each grave robbed. All I did was stop it being quiet about it.»`, to: 'fight' },
      fight: { s: 'narrator', t: `He rises. He is taller than he looked. Behind his head the cracked halo of bell-bronze begins, slowly, to turn.`, fx: 'combat:fd_cantor' },
      heard: { s: 'cantor', t: `«...The ferryman. He kept it. I was sure the Hush would have had that out of him by now.» *The hollow face turns toward you, and the great bell's hum falters like a voice catching.* «Then one living person knows that I was sorry. I had not thought to be allowed that.»`, to: 'spare2' },
      spare: { s: 'cantor', t: `«...You know. You have read the names. And you came up here anyway.»`, to: 'spare2' },
      spare2: { s: 'narrator', t: `He looks at each of you in turn, for a long time, the way a man looks at faces he wants to remember. Then he opens his arms, and the Tongue of the Low Bell slides out of his sleeves and into your hands. It is as heavy as a sleeping child, and as warm.`, to: 'spare3' },
      spare3: { s: 'cantor', t: `«Then it is yours to decide. Forgive me. I am so tired of deciding.»`, fx: 'resolve:fd_cantor flag:cantor_done flag:cantor_spared quest:bell:8 xp:300 approve:ilse:+2' },
      done: { s: 'narrator', t: `The bell waits. It has had two hundred years of practice.` },
    },
  },
  cantor_dies: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `The Hollow Cantor folds, all at once, like a robe let fall from a hook. The Tongue of the Low Bell rolls out of his sleeve, turns over twice on the flagstones, and rings: one note, bright and clean, against the stone.`, to: 'b' },
      b: { s: 'narrator', t: `It is the first true sound you have heard in days, and it goes on in the air of the vault for a long time after it ought to have stopped. Above you, the bell waits.` },
    },
  },
  final_choice: {
    start: [['done:bell', 'after'], ['', 'a']],
    nodes: {
      after: { s: 'narrator', t: `The fate of the Low Bell is decided. Whatever you chose here, the vault is only a room now, and its echo is only an echo.` },
      a: { if: 'flag:ledger_kept|flag:ledger_burned', else: 'a2', s: 'narrator', t: `The Tongue is in your hands. Hang it, and the bell rings, and the Hush is paid as it has always been paid, in the dead of Brinemoor, and the living sleep sound. Break the bell, and two hundred years of the dead go free, and nothing at all stands between the town and the quiet.`, to: 'odo' },
      a2: { s: 'narrator', t: `The Tongue is in your hands. You do not fully understand what the Cantor meant by "feed." You understand enough to be afraid of the word. Hang the Tongue, and the bell rings again. Break the bell, and it never will.`, to: 'odo' },
      odo: { if: 'party:odo', else: 'sable', s: 'odo', t: `*Odo squares himself, as if for an order he does not like.* I swore an oath to keep that town alive. Not happy. Not good. Alive. Ring it.`, to: 'odo2' },
      odo2: { if: 'flag:tam_rest', else: 'sable', s: 'odo', t: `*And then his shoulders come down.* ...Tam was in there. I heard him go out of it. And the rest of them are in there still, every mother's son. *He scrubs a hand over his face.* Damn it. Damn it. It's your call. Whatever it is, I'll stand by it, and I'll knock down the man who says you chose wrong.`, to: 'sable' },
      sable: { if: 'party:sable', else: 'ilse', s: 'sable', t: `Break it. *Sable doesn't hesitate.* Nobody asked the dead whether they'd sign on. A town that only stands because it owns its ghosts? I've had owners. I know what that's worth. Let Brinemoor do what the rest of us had to. Let it learn to run.`, to: 'ilse' },
      ilse: { if: 'party:ilse', else: 'ch', s: 'ilse', t: `*Ilse has been very quiet.* There may be a third way.`, to: 'ilse2' },
      ilse2: { if: 'flag:ledger_kept', else: 'ilse3', s: 'ilse', t: `It's in Oren's margins. The Tongue can be carried. One living voice, freely given, in place of all the dead ones. It holds for as long as the carrier does, and not an hour longer. *She swallows.* I would do it. I mean that. But I think you would do it better, and I think you already know that.`, to: 'ch' },
      ilse3: { s: 'ilse', t: `...No. No, I can't prove it. I can't stand here and ask you to stake a town on something I half remember. *Her eyes are bright.* I wish we still had the names to read.`, to: 'ch' },
      ch: { s: 'narrator', t: `The Low Bell hangs over you, cracked, enormous, patient. It will do whatever you tell it. It always has.`, c: [
        { t: `Hang the Tongue. Ring the bell.`, to: 'ring', fx: 'approve:odo:+1 approve:sable:-2 approve:ilse:-1' },
        { t: `Break the bell. Let them go.`, to: 'brk', fx: 'approve:sable:+2 approve:odo:-1 approve:ilse:+1' },
        { t: `Carry the Tongue yourself: one living voice in place of all the dead.`, to: 'take', check: 'flag:ledger_kept|skill:lore:5', fx: 'approve:ilse:+2 approve:odo:+1' },
        { t: `Not yet.` }] },
      ring: { s: 'narrator', t: `You hang the Tongue. The Low Bell swings out, and back, and speaks, and the sound of it goes out over the Fenward like a tide coming in across flat sand. And under it, very faint, so faint you could tell yourself you imagined it, a great many voices take up the eighth note.`, fx: 'quest:bell:done:ring flag:bell_ring ending:ring chapter:2' },
      brk: { s: 'narrator', t: `You bring the Tongue down on the crack with everything you have. The Low Bell opens like a hand. For the space of one breath the vault is full of voices, hundreds, thousands, every one of them saying its own name, and laughing to hear it. Then they are gone. They are free. The quiet they leave behind is enormous.`, fx: 'quest:bell:done:break flag:bell_break ending:break chapter:2' },
      take: { s: 'narrator', t: `You hold the Tongue against your chest and sing the eighth note yourself. It hurts. It goes on hurting; it settles in behind your breastbone like a second heart. Above you the bell falls silent for good. And the silence that comes down around you, for the first time since the Toll Road, is only silence.`, fx: 'give:tongue_shard quest:bell:done:take flag:bell_take ending:take chapter:2' },
    },
  },
};
