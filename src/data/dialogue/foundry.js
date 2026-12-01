// Drowned Foundry dialogue, including the boss and the final choice.
export default {
  plaque: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A bronze plaque set in the floor: CAST HERE IN THE NINTH YEAR OF THE COMPACT: THE LOW BELL. LET IT BE FED AND LET IT BE HEARD.`, c: [
        { t: `"Fed"?`, to: 'fed', check: 'skill:lore:4', if: '!flag:plaque_read', fx: 'flag:plaque_read xp:15' }, { t: `Move on.` }] },
      fed: { if: 'party:ilse', else: 'fed2', s: 'ilse', t: `Bells aren't fed. Furnaces are fed. ...Unless whoever wrote that chose the word very carefully.` },
      fed2: { s: 'narrator', t: `Furnaces are fed. Bells are rung. Whoever wrote this chose the word carefully.` },
    },
  },
  reliquary_door: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A brass door with a keyhole shaped like a tiny clapper.`, c: [
        { t: `Use the Reliquary Key.`, to: 'open', check: 'has:reliquary_key', fx: 'flag:reliquary_open' },
        { t: `Work the lock.`, to: 'open', check: 'skill:tinker:4', fx: 'flag:reliquary_open xp:20' },
        { t: `Leave it.` }] },
      open: { s: 'narrator', t: `The lock turns with a sound like a small bell. The door swings in.` },
    },
  },
  ledger_read: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A casting ledger in a small, neat hand. Alloys, weights, pour temperatures. Then, where the tuning notes should be: names. Page after page of names.`, to: 'b' },
      b: { if: 'party:ilse', else: 'b2', s: 'ilse', t: `These are burial rolls. Brinemoor's dead, two hundred years of them. "Sung into the bronze." Oh, Master. The eighth note. The bell doesn't hold the Hush back. It pays it. With them.`, to: 'c' },
      b2: { s: 'narrator', t: `Burial rolls. Every soul buried in Brinemoor for two hundred years, "sung into the bronze". The bell does not hold the Hush back. It pays it.`, to: 'c' },
      c: { s: 'narrator', t: `So Corvane was not stealing the bell's voice. He was stopping the payment.`, to: 'odo' },
      odo: { if: 'party:odo', else: 'd', s: 'odo', t: `Tam's name will be in there. If he's dead. If he's lucky.`, to: 'd' },
      d: { s: 'narrator', t: `The ledger is the only proof. What do you do with it?`, c: [
        { t: `People have to know this. We keep it.`, to: 'kept', fx: 'quest:ledger:done:kept approve:ilse:+2 flag:ledger_kept' },
        { t: `No one should have to carry this. Burn it.`, to: 'burned', fx: 'take:ledger quest:ledger:done:burned approve:ilse:-2 approve:odo:+1 flag:ledger_burned' }] },
      kept: { if: 'party:ilse', s: 'ilse', t: `Thank you. There's more in the margins. Something about the Tongue being "carried". I need time with it.` },
      burned: { if: 'party:ilse', s: 'ilse', t: `Those were people. That was the only place they were written down. ...Give me a moment.` },
    },
  },
  tam: {
    start: [['flag:tam_done', 'done'], ['flag:met_tam', 'again'], ['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A bell-hands' dormitory. One of the Hushed stands at the last cot, folding and unfolding a blanket that rotted away years ago. On its chest is a gate-hand's badge.`, fx: 'flag:met_tam', to: 'o' },
      o: { if: 'party:odo', else: 'again', s: 'odo', t: `...Tam.`, to: 'again' },
      again: { s: 'narrator', t: `It turns toward you. The mouth works. Nothing comes out.`, c: [
        { t: `Odo. Say his name. All of it.`, to: 'rest1', if: 'party:odo' },
        { t: `(Sing the eighth note, the one nobody sings.)`, to: 'rest_lore', check: 'skill:lore:4' },
        { t: `It isn't him anymore. Put it down.`, to: 'fight' },
        { t: `Back away.` }] },
      rest1: { s: 'odo', t: `Tam Marrin. Gate-hand, second watch. You were late for every shift of your life, you little... Tam. It's Odo. You can stand down.`, to: 'rest2' },
      rest2: { s: 'narrator', t: `The thing that was Tam Marrin stops folding. Unpins the badge. Holds it out. Then there is only a robe on the floor, and a sound like a breath let go.`, fx: 'resolve:fd_tam flag:tam_done flag:tam_rest give:tams_badge xp:60 approve:odo:+2 dialogue:tam_after' },
      rest_lore: { s: 'narrator', t: `One note, held. The Hushed thing goes still, as if listening to its own name. It unpins the badge and sets it on the cot. Then there is only a robe on the floor.`, fx: 'resolve:fd_tam flag:tam_done flag:tam_rest give:tams_badge xp:60 approve:odo:+1 approve:ilse:+1 dialogue:tam_after' },
      fight: { s: 'narrator', t: `It hears the steel leave the scabbard, and it remembers what a gate-hand does about that.`, fx: 'approve:odo:-1 combat:fd_tam' },
      done: { s: 'narrator', t: `An empty cot. A folded blanket that is not there.` },
    },
  },
  tam_after: {
    start: [['party:odo flag:tam_rest', 'rest'], ['party:odo', 'slain'], ['', 'none']],
    nodes: {
      rest: { s: 'odo', t: `Nine years I told our mother he'd write. ...He heard me. That's more than I had this morning. Here. I can't wear it. Somebody should.`, fx: 'take:tams_badge give:tams_badge_worn quest:tam:done:rest' },
      slain: { s: 'odo', t: `He'd have wanted it quick. I'll tell myself that. Take the badge. I can't look at it.`, fx: 'take:tams_badge give:tams_badge_worn quest:tam:done:slain' },
      none: { s: 'narrator', t: `You pocket the badge. Someone in Brinemoor will know the name on the back.`, fx: 'take:tams_badge give:tams_badge_worn' },
    },
  },
  flue: {
    start: [['flag:used_flue', 'used'], ['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A collapsed flue, half choked with brick. Air moves in it. It climbs toward the upper works.`, c: [
        { t: `Lead everyone up through it, quietly.`, to: 'up', check: 'skill:sneak:5' }, { t: `Leave it.` }] },
      up: { s: 'narrator', t: `Twenty minutes of soot and held breath, and you come out above the flooded gallery, behind whatever is waiting in it.`, fx: 'flag:used_flue xp:30 goto:foundry:flue' },
      used: { s: 'narrator', t: `The flue. You know where it goes.`, c: [{ t: `Climb.`, fx: 'goto:foundry:flue' }, { t: `Leave it.` }] },
    },
  },
  vault_door: {
    start: [['', 'a']],
    nodes: { a: { s: 'narrator', t: `A round bronze door, cast with rings like a struck bell. No handle. It will open for the Gatewarden's sigil and nothing else.` } },
  },
  cantor: {
    start: [['flag:cantor_done', 'done'], ['flag:met_cantor', 'ch'], ['', 'a']],
    nodes: {
      a: { fx: 'flag:met_cantor', s: 'narrator', t: `The Bell Vault. The Low Bell hangs cracked over the casting pit, taller than a house. Beneath it kneels a man in a drowned bronze cope. Where his mouth and throat should be is a smooth, careful hollow.`, to: 'b' },
      b: { s: 'narrator', t: `He does not speak. The bell hums, and you understand him anyway.`, to: 'c' },
      c: { s: 'cantor', t: `«Go back. I gave my voice so that it would stay quiet. I will not let you feed it again.»`, to: 'i' },
      i: { if: 'party:ilse', else: 'ch', s: 'ilse', t: `Cantor Corvane. He cut out his own voice so that no one could ever make him sing the eighth note.`, to: 'ch' },
      ch: { s: 'narrator', t: `The hollow man waits.`, c: [
        { t: `We read Oren's ledger. We know what the bell eats. We came to end this properly, not to feed it. Let us pass.`, to: 'spare', if: 'has:ledger', check: 'skill:persuade:5|skill:lore:5' },
        { t: `Brinemoor is dying, Cantor. We need the Tongue.`, to: 'dying' },
        { t: `Stand aside or fall.`, to: 'fight' }] },
      dying: { s: 'cantor', t: `«Brinemoor has been dying for two hundred years. I only stopped it being quiet about it.»`, to: 'fight' },
      fight: { s: 'narrator', t: `He rises. The cracked halo behind his head begins to turn.`, fx: 'combat:fd_cantor' },
      spare: { s: 'cantor', t: `«...You know. And you came anyway.»`, to: 'spare2' },
      spare2: { s: 'narrator', t: `He looks at each of you for a long time. Then the Tongue of the Low Bell slides from his sleeves into your hands, heavy as a sleeping child.`, to: 'spare3' },
      spare3: { s: 'cantor', t: `«Then it is yours to decide. I am so tired of deciding.»`, fx: 'resolve:fd_cantor flag:cantor_done flag:cantor_spared quest:bell:8 xp:300 approve:ilse:+2' },
      done: { s: 'narrator', t: `The bell waits.` },
    },
  },
  cantor_dies: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `The Hollow Cantor folds like a robe dropped on a floor. The Tongue of the Low Bell rolls from his sleeve and rings, once, against the stone.`, to: 'b' },
      b: { s: 'narrator', t: `It is the first real sound you have heard in days. The bell waits.` },
    },
  },
  final_choice: {
    start: [['done:bell', 'after'], ['', 'a']],
    nodes: {
      after: { s: 'narrator', t: `The fate of the Low Bell is decided. Whatever you chose, the vault is only a room now.` },
      a: { if: 'flag:ledger_kept|flag:ledger_burned', else: 'a2', s: 'narrator', t: `The Tongue is in your hands. Hang it, and the bell rings, and the Hush is paid in the dead of Brinemoor, as it always has been. Break the bell, and the dead go free, and nothing stands between the town and the quiet.`, to: 'odo' },
      a2: { s: 'narrator', t: `The Tongue is in your hands. You do not fully understand what the Cantor meant by "feed". You understand enough to be afraid of it. Hang the Tongue and the bell rings again. Break the bell and it never will.`, to: 'odo' },
      odo: { if: 'party:odo', else: 'sable', s: 'odo', t: `I swore to keep that town alive. Ring it.`, to: 'odo2' },
      odo2: { if: 'flag:tam_rest', else: 'sable', s: 'odo', t: `...Tam was in there. I heard him go. The rest of them are in there still. Damn it. Your call. I'll stand by it.`, to: 'sable' },
      sable: { if: 'party:sable', else: 'ilse', s: 'sable', t: `Break it. Nobody asked the dead if they'd sign on. A town that only stands because it owns its ghosts? I've had owners. Let Brinemoor learn to run.`, to: 'ilse' },
      ilse: { if: 'party:ilse', else: 'ch', s: 'ilse', t: `There may be a third way.`, to: 'ilse2' },
      ilse2: { if: 'flag:ledger_kept', else: 'ilse3', s: 'ilse', t: `Oren's margins say the Tongue can be carried. One living voice, freely given, in place of all the dead ones. It holds for as long as the carrier does. I would do it. I think you would do it better.`, to: 'ch' },
      ilse3: { s: 'ilse', t: `...No. I can't prove it. I wish we still had the names to read.`, to: 'ch' },
      ch: { s: 'narrator', t: `The Low Bell hangs over you.`, c: [
        { t: `Hang the Tongue. Ring the bell.`, to: 'ring', fx: 'approve:odo:+1 approve:sable:-2 approve:ilse:-1' },
        { t: `Break the bell. Let them go.`, to: 'brk', fx: 'approve:sable:+2 approve:odo:-1 approve:ilse:+1' },
        { t: `Carry the Tongue yourself: one living voice instead of all the dead.`, to: 'take', check: 'flag:ledger_kept|skill:lore:5', fx: 'approve:ilse:+2 approve:odo:+1' },
        { t: `Not yet.` }] },
      ring: { s: 'narrator', t: `You hang the Tongue. The Low Bell swings, and rings, and the sound goes out across the Fenward like a tide coming in. Under it, very faint, a great many voices take up the eighth note.`, fx: 'quest:bell:done:ring flag:bell_ring ending:ring chapter:2' },
      brk: { s: 'narrator', t: `You bring the Tongue down on the crack. The Low Bell opens like a hand. For one breath the vault is full of voices, all of them saying their own names, and then they are gone, and they are free.`, fx: 'quest:bell:done:break flag:bell_break ending:break chapter:2' },
      take: { s: 'narrator', t: `You hold the Tongue to your chest and sing the eighth note yourself. It hurts. It keeps hurting. The bell falls silent for good, and the silence around you, for the first time, is only silence.`, fx: 'give:tongue_shard quest:bell:done:take flag:bell_take ending:take chapter:2' },
    },
  },
};
