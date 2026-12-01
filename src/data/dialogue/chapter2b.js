// Chapter Two and Three, deepened: the Drowned Orchard (companion quests) and the Sunless Shore.
export default {
  corrin: {
    start: [['flag:muster_done', 'gone'], ['flag:met_corrin', 'again'], ['', 'a']],
    nodes: {
      a: { fx: 'flag:met_corrin quest:muster:start', s: 'corrin', t: `Stand where you are. We're the East Gate watch, and this is... this is our post. Isn't it. Lads? What was the post?`, to: 'o' },
      o: { if: 'party:odo', else: 'again', s: 'odo', t: `Corrin. It's the Sergeant. You're eleven days' march from your post, and you've been gone from it since the bell stopped.`, to: 'o2' },
      o2: { s: 'corrin', t: `...Sergeant. I had it written on my arm. The oath. It's just marks now. I know I broke something. I can't read what.`, to: 'again' },
      again: { s: 'narrator', t: `Four men in rusted East Gate mail, around a badly laid fire. They have forgotten the words of their oath and kept every ounce of the shame.`, c: [
        { t: `Odo. They're your watch. Call the muster.`, to: 'muster', if: 'party:odo' },
        { t: `There is no post. Nobody's coming to judge you. Go home, or go anywhere.`, to: 'release', check: 'skill:persuade:6' },
        { t: `Deserters hang. You knew that when you walked.`, to: 'fight' },
        { t: `Leave them be for now.` }] },
      muster: { s: 'odo', t: `East Gate! Fall in! ...Wace, Tolland, Pike, Dunmow. I know your names even if you've dropped your oath. Say it after me, then. From the top. "I stand the wall so that others may sleep."`, to: 'muster2' },
      muster2: { s: 'corrin', t: `"...so that others may sleep." Oh. Oh, that's what it was. Sergeant, we'll walk back. Tonight. Take the whistle. You were always the one meant to carry it.`, fx: 'resolve:o_muster flag:muster_done flag:muster_returned quest:muster:done:returned give:musters_badge xp:250 approve:odo:+3' },
      release: { s: 'corrin', t: `Nobody's coming. Then it's just us that knows. ...That's worse, somehow. But thank you. Come on, lads.`, fx: 'resolve:o_muster flag:muster_done quest:muster:done:released xp:250 approve:odo:-1 approve:sable:+1' },
      fight: { s: 'corrin', t: `Aye. That part I remember.`, fx: 'combat:o_muster' },
      gone: { s: 'narrator', t: `A dead fire and four sets of prints, all heading the same way.` },
    },
  },
  brand: {
    start: [['flag:share_done', 'gone'], ['flag:met_brand', 'again'], ['', 'a']],
    nodes: {
      a: { fx: 'flag:met_brand quest:share:start', s: 'brand', t: `Halt for assessment. One reed-runner, unlicensed, seized under the Reach Toll Act. Outstanding duty, with interest and storage: two hundred and fifty marks. I am Assessor Brand. I do not negotiate.`, to: 's' },
      s: { if: 'party:sable', else: 'again', s: 'sable', t: `That's my boat. My gran built that boat. The toll-house that wrote your Act has been underwater since the bell stopped, you ridiculous man.`, to: 'again' },
      again: { s: 'brand', t: `Two hundred and fifty marks. Or stand away from the impound.`, c: [
        { t: `Here. Two hundred and fifty. Write a receipt.`, to: 'paid', check: 'gold:250', fx: 'gold:-250 resolve:o_hard flag:share_done quest:share:done:paid give:third_share xp:200 approve:odo:+1' },
        { t: `(Come back after dark and cut her loose.)`, to: 'stolen', check: 'skill:sneak:6', fx: 'resolve:o_hard flag:share_done quest:share:done:stolen give:third_share xp:200 approve:sable:+2 approve:odo:-1' },
        { t: `Sable. It's your boat. What do you want done?`, to: 'burn', if: 'party:sable' },
        { t: `We're taking the boat.`, to: 'fight' },
        { t: `Another time.` }] },
      paid: { s: 'brand', t: `Paid in full. Received with thanks. You would be amazed how seldom I get to write that.` },
      stolen: { s: 'narrator', t: `One knot, one push, no sound. By the time the Assessor's lamp comes round, the hard is empty and his ledger is somehow in the water as well.` },
      burn: { s: 'sable', t: `...I've spent a year wanting her back. And I look at her and she's a boat. I ran the fen for coin and called it freedom. Give me your tinderbox.`, to: 'burn2' },
      burn2: { s: 'narrator', t: `She burns to the waterline in ten minutes. The Assessor is still writing down the value when Sable pries the name-plate off the stern and walks away.`, fx: 'resolve:o_hard flag:share_done flag:share_burned quest:share:done:burned give:third_share xp:200 approve:sable:+3' },
      fight: { s: 'brand', t: `Obstruction of an officer. Wardens!`, fx: 'combat:o_hard' },
      gone: { s: 'narrator', t: `An empty hard, and a great many notices nailed to a post.` },
    },
  },
  reed_runner: {
    start: [['', 'a']],
    nodes: { a: { s: 'narrator', t: `A slim black reed-runner, chained to the hard. The brass plate on her stern reads THIRD SHARE.` } },
  },
  tuning_stone: {
    start: [['flag:stone_done', 'done'], ['flag:stone_struck', 'struck'], ['', 'a']],
    nodes: {
      a: { fx: 'quest:eighth:start', s: 'narrator', t: `A waist-high stone drilled with eight holes, each a different width. Seven are worn smooth by generations of testing breath. The eighth has never been touched.`, c: [
        { t: `Ilse. If you want to try it, we'll stand with you.`, to: 'strike', if: 'party:ilse', fx: 'flag:stone_struck' },
        { t: `Read the cutting around the eighth hole, and leave it silent.`, to: 'read', check: 'skill:lore:6', fx: 'flag:stone_done quest:eighth:done:left xp:150' },
        { t: `Leave it.` }] },
      strike: { s: 'ilse', t: `If it can only be taken, I'll know my whole craft was theft. If it can be given... (She breathes across the eighth hole. The note is very quiet. Across the orchard, things turn to look.)` },
      read: { s: 'narrator', t: `"NOT TO BE SOUNDED UNASKED." Under it, smaller, in another hand: "we sounded it."` },
      struck: { s: 'narrator', t: `The stone is still humming.` },
      done: { s: 'narrator', t: `Eight holes. All of them, now, a little worn.` },
    },
  },
  stone_after: {
    start: [['party:ilse', 'a'], ['', 'n']],
    nodes: {
      a: { s: 'ilse', t: `They came for it, and it didn't go to them. It stayed with me, because I offered. It can be given. It could always have been given. I'm going to cut a fork to this pitch tonight.`, fx: 'flag:stone_done quest:eighth:done:learned give:eighth_fork approve:ilse:+3' },
      n: { s: 'narrator', t: `The echoes disperse. The eighth hole is quiet again.`, fx: 'flag:stone_done quest:eighth:done:left' },
    },
  },
  old_hives: {
    start: [['has:name_wax|done:chair', 'done'], ['started:chair', 'a'], ['', 'idle']],
    nodes: {
      idle: { s: 'narrator', t: `A row of collapsed straw bee-skeps. The bees left long ago. The wax did not.` },
      a: { s: 'narrator', t: `You break open the soundest skep. Inside, grey with age and still sweet: a fist of old wax.`, fx: 'give:name_wax quest:chair:2' },
      done: { s: 'narrator', t: `Straw, and the memory of bees.` },
    },
  },
  last_fire: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A ring of stones on the grey sand. Somebody camped here once, on the way down. You could do the same.`, c: [
        { t: `Sit with Odo a while.`, to: 'odo', if: 'party:odo !flag:fire_odo' },
        { t: `Sit with Sable a while.`, to: 'sable', if: 'party:sable !flag:fire_sable' },
        { t: `Sit with Ilse a while.`, to: 'ilse', if: 'party:ilse !flag:fire_ilse' },
        { t: `Sit with Veyra a while.`, to: 'veyra', if: 'party:veyra !flag:fire_veyra' },
        { t: `Rest, and choose who goes down with you.`, fx: 'heal party' },
        { t: `Go on.` }] },
      odo: { if: 'flag:muster_returned', else: 'odo2', s: 'odo', t: `They're back on the wall by now. Wace sent word by the ferry: "All present, Sergeant." Whatever's down there, I've already had the thing I came for. The rest is just the job.`, fx: 'flag:fire_odo approve:odo:+1 xp:40', to: 'a' },
      odo2: { s: 'odo', t: `I've buried a brother and half a watch on this road. I'm not telling you that so you'll be gentle with me. I'm telling you so you'll know I don't break.`, fx: 'flag:fire_odo approve:odo:+1 xp:40', to: 'a' },
      sable: { if: 'flag:share_burned', else: 'sable2', s: 'sable', t: `I keep reaching for what I'll do with my cut. Then I remember I burned the boat. Turns out I came this far for free. Don't tell the Sergeant. He'd be unbearable.`, fx: 'flag:fire_sable approve:sable:+1 xp:40', to: 'a' },
      sable2: { s: 'sable', t: `For the record: if there's treasure under the end of the world, I want a third. And if there isn't, I'd like it noted that I came anyway.`, fx: 'flag:fire_sable approve:sable:+1 xp:40', to: 'a' },
      ilse: { if: 'has:eighth_fork', else: 'ilse2', s: 'ilse', t: `(She taps the fork on a stone. You feel it more than hear it.) That's the note. The whole Compact was built to steal that, and it turns out you only had to ask people.`, fx: 'flag:fire_ilse approve:ilse:+1 xp:40', to: 'a' },
      ilse2: { s: 'ilse', t: `I'm writing all of this down. If we don't come back, the book's in my pack, left side. Somebody should know it wasn't a monster. It was a bill nobody would read.`, fx: 'flag:fire_ilse approve:ilse:+1 xp:40', to: 'a' },
      veyra: { s: 'veyra', t: `I said the roll at sunset. I had to guess when sunset was. Four thousand and eleven names, and then I added four more, in case. Yours was one. Do not make me say it in earnest.`, fx: 'flag:fire_veyra approve:veyra:+1 xp:40', to: 'a' },
    },
  },
  king: {
    start: [['', 'a']],
    nodes: {
      a: { fx: 'quest:king:start', s: 'king', t: `You. Living. I ruled... somewhere. There were banners. I have the crown and I have the manner, and the Still has had the rest. I will not go into it as nobody. Give me a name.`, c: [
        { t: `Take mine. I'm still using it, but there's enough for two.`, to: 'mine', fx: 'approve:ilse:+1 approve:veyra:+1' },
        { t: `Tam. A man I knew of who heard his name and was freed by it.`, to: 'named', if: 'flag:tam_rest' },
        { t: `Pip. It belonged to a boy who is very well remembered.`, to: 'named', if: 'flag:pip_told' },
        { t: `(Give him an old Stiltwick name from the roll.)`, to: 'named', check: 'skill:lore:5|party:veyra' },
        { t: `You had your name and your kingdom. I have nothing for you.`, to: 'refuse' },
        { t: `Let me think.` }] },
      mine: { s: 'king', t: `...A generous name. It fits badly. I shall wear it anyway.`, to: 'gift' },
      named: { s: 'king', t: `A small name. A good one. It has been held by honest hands. Yes. That will do to go on with.`, to: 'gift' },
      gift: { s: 'narrator', t: `He lifts the crown from his head, looks at it as if for the first time, and sets it on the sand. Then he walks into the lake without a ripple. Where he stood lies something small and very old.`, fx: 'flag:king_done quest:king:done:named give:first_name xp:250' },
      refuse: { s: 'king', t: `Then I will have yours off your corpse. GUARD!`, fx: 'flag:king_refused combat:s_court approve:ilse:-1 approve:veyra:-1' },
    },
  },
};
