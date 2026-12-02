// Chapter Two and Three, deepened: the Drowned Orchard (companion quests) and the Sunless Shore.
export default {
  corrin: {
    start: [['flag:muster_done', 'gone'], ['flag:met_corrin', 'again'], ['', 'a']],
    nodes: {
      a: { fx: 'flag:met_corrin quest:muster:start', s: 'corrin', t: `*A worn man in patched mail lurches up from a badly laid fire, one hand out, the other fumbling for a whistle on a cord.* Stand where you are! We're the East Gate watch, and this is... *His eyes slide off you and wander the apple trees.* ...this is our post. Isn't it. *He turns to the others, and his voice goes small.* Lads? What was the post?`, to: 'o' },
      o: { if: 'party:odo', else: 'again', s: 'odo', t: `*Odo walks forward slowly, hands where they can be seen, as you would toward a frightened horse.* Corrin. Corrin Wace. Look at me. It's the Sergeant. You're eleven days' march from your post, lad, and you've been gone from it since the hour the bell stopped.`, to: 'o2' },
      o2: { s: 'corrin', t: `...Sergeant. *He shoves back his sleeve. The forearm is covered in ink, gone over and over until the skin is raw.* I had it written here. The oath. I wrote it the first night, so I'd keep it. It's just marks now. *He looks up, and he is crying without seeming to know it.* I know I broke something. I can feel exactly where. I just can't read what.`, to: 'again' },
      again: { s: 'narrator', t: `Four men in rusted East Gate mail sit around a fire that no soldier in his right mind would have laid. The Hush has been through them like a tide through a house. It has taken the words of their oath, clean, and it has left them every ounce of the shame.`, c: [
        { t: `Odo. They're your watch. Call the muster.`, to: 'muster', if: 'party:odo' },
        { t: `There is no post. Nobody's coming to judge you. Go home, or go anywhere.`, to: 'release', check: 'skill:persuade:6' },
        { t: `Deserters hang. You knew that when you walked.`, to: 'fight' },
        { t: `Leave them be for now.` }] },
      muster: { s: 'odo', t: `*Odo fills his chest, and the orchard rings with it.* EAST GATE! FALL IN! *Four men are on their feet and in a line before they know they have moved.* ...Wace. Tolland. Pike. Dunmow. I know your names, even if you've dropped your oath in the mud. So you'll say it after me. From the top, and loud, as if you meant it. "I stand the wall so that others may sleep."`, to: 'muster2' },
      muster2: { s: 'corrin', t: `"...so that others may sleep." *Corrin says it, and stops, and says the last four words again very quietly.* Oh. Oh, that's what it was. It was for them. *He drags the cord over his head with shaking hands.* Sergeant, we'll walk back. Tonight, now, we'll not wait for light. Take the whistle. You were always the one meant to carry it.`, fx: 'resolve:o_muster flag:muster_done flag:muster_returned quest:muster:done:returned give:musters_badge xp:250 approve:odo:+3' },
      release: { s: 'corrin', t: `Nobody's coming. *He turns that over.* No rope. No Sergeant. Then it's only us that knows what we did. *A long, shaky breath.* ...That's worse, somehow. I think I wanted the rope. But thank you for the truth of it. Come on, lads. Up. We'll find somewhere.`, fx: 'resolve:o_muster flag:muster_done quest:muster:done:released xp:250 approve:odo:-1 approve:sable:+1' },
      fight: { s: 'corrin', t: `*Something almost like relief crosses his face.* Aye. *He draws.* That part I remember.`, fx: 'combat:o_muster' },
      gone: { s: 'narrator', t: `A dead fire, properly banked this time, and four sets of boot-prints all heading the same way, in step.` },
    },
  },
  brand: {
    start: [['flag:share_done', 'gone'], ['flag:met_brand', 'again'], ['', 'a']],
    nodes: {
      a: { fx: 'flag:met_brand quest:share:start', s: 'brand', t: `*A thin man in a long blue-black coat steps into your path and opens a ledger that is chained to his belt.* Halt for assessment. One reed-runner, unlicensed, seized under the Reach Toll Act, section nine. Outstanding duty, with interest and storage to this date: two hundred and fifty marks. *He looks up over the page.* I am Assessor Brand. I do not negotiate, I do not round down, and I have heard about your mother.`, to: 's' },
      s: { if: 'party:sable', else: 'again', s: 'sable', t: `*Sable has gone white around the mouth.* That is my boat. My gran built that boat with her own hands, plank by plank, out of a wreck. And the toll-house that wrote your Act has been under four foot of water since the bell stopped. There is no Reach Toll. There's you, in a marsh, with a book. You ridiculous man.`, to: 'again' },
      again: { s: 'brand', t: `*He has not moved, and neither has his pen.* Two hundred and fifty marks. Or stand away from the impound.`, c: [
        { t: `Here. Two hundred and fifty. Write a receipt.`, to: 'paid', check: 'gold:250', fx: 'gold:-250 resolve:o_hard flag:share_done quest:share:done:paid give:third_share xp:200 approve:odo:+1' },
        { t: `(Come back after dark and cut her loose.)`, to: 'stolen', check: 'skill:sneak:6', fx: 'resolve:o_hard flag:share_done quest:share:done:stolen give:third_share xp:200 approve:sable:+2 approve:odo:-1' },
        { t: `Sable. It's your boat. What do you want done?`, to: 'burn', if: 'party:sable' },
        { t: `We're taking the boat.`, to: 'fight' },
        { t: `Another time.` }] },
      paid: { s: 'brand', t: `*He writes for some time, blots it, and tears the receipt out along a ruler.* Paid in full. Received with thanks. *Something flickers across the thin face that in another man would be joy.* You would be amazed how seldom I am permitted to write that.` },
      stolen: { s: 'narrator', t: `One knot, one push, not a sound. The reed-runner slides out into the dark like a thought you had meant to keep to yourself. By the time the Assessor's lamp comes round again, the hard is empty. And his ledger, chain and all, is somehow in the water as well.` },
      burn: { s: 'sable', t: `*Sable walks the length of the hull with one hand trailing along the gunwale. She is a long time about it.* ...I've lain awake wanting her back. Every night. And I'm standing here looking at her and she's a boat. *A short laugh with nothing in it.* I ran the fen for coin and I told myself it was freedom. She's just the thing I was chained to that I happened to love. *She holds out her hand without turning.* Give me your tinderbox.`, to: 'burn2' },
      burn2: { s: 'narrator', t: `She burns to the waterline in ten minutes, tarred planks roaring, the reflection burning with her. The Assessor is still writing down the value, very fast, when Sable wades in to her knees, pries the brass name-plate off the stern with her knife, and walks away without looking back.`, fx: 'resolve:o_hard flag:share_done flag:share_burned quest:share:done:burned give:third_share xp:200 approve:sable:+3' },
      fight: { s: 'brand', t: `*He makes a small, satisfied note.* Obstruction of an officer in the course of his duty. Wardens! To me!`, fx: 'combat:o_hard' },
      gone: { s: 'narrator', t: `An empty hard, and a post with a great many notices nailed to it, each one countersigned.` },
    },
  },
  reed_runner: {
    start: [['', 'a']],
    nodes: { a: { s: 'narrator', t: `A slim black reed-runner, lovely as a knife, chained by the bow to the Assessor's hard. The brass plate on her stern, polished by somebody's sleeve for years, reads THIRD SHARE.` } },
  },
  tuning_stone: {
    start: [['flag:stone_done', 'done'], ['flag:stone_struck', 'struck'], ['', 'a']],
    nodes: {
      a: { fx: 'quest:eighth:start', s: 'narrator', t: `A waist-high stone stands alone on its little paved platform, drilled through with eight holes, each a different width. Seven of them are worn as smooth as the inside of a shell by generations of apprentices testing their breath. The eighth is as sharp as the day it was cut. Nobody has ever touched it.`, c: [
        { t: `Ilse. If you want to try it, we'll stand with you.`, to: 'strike', if: 'party:ilse', fx: 'flag:stone_struck' },
        { t: `Read the cutting around the eighth hole, and leave it silent.`, to: 'read', check: 'skill:lore:6', fx: 'flag:stone_done quest:eighth:done:left xp:150' },
        { t: `Leave it.` }] },
      strike: { s: 'ilse', t: `If it can only ever be taken, then I'll know that my whole craft was theft from the first pour, and I'll put my hammer in the lake. But if it can be given... *Ilse wets her lips, bends, and breathes across the eighth hole. The note is very quiet. It is the quietest thing you have ever heard. All across the orchard, among the drowned trees, things turn to look.*` },
      read: { s: 'narrator', t: `Around the eighth hole, in capitals cut to last: "NOT TO BE SOUNDED UNASKED." And under that, smaller, in another and much less steady hand: "we sounded it."` },
      struck: { s: 'narrator', t: `The stone is still humming, too low to hear. You can feel it in your back teeth.` },
      done: { s: 'narrator', t: `Eight holes. All of them, now, just a little worn.` },
    },
  },
  stone_after: {
    start: [['party:ilse', 'a'], ['', 'n']],
    nodes: {
      a: { s: 'ilse', t: `*Ilse is shaking, and grinning, and does not seem able to stop either.* Did you see? They came for it. They came straight for it, and it wouldn't go to them. It stayed with me. Because I offered it. *She presses both hands flat against the stone.* It can be given. It could always have been given. Two hundred years, and nobody thought to try the kind way first. I'm going to cut a fork to this pitch tonight, and I am never going to let anyone forget it.`, fx: 'flag:stone_done quest:eighth:done:learned give:eighth_fork approve:ilse:+3' },
      n: { s: 'narrator', t: `The echoes thin, and scatter among the apple trees, and are gone. The eighth hole is quiet again, and keeps its secret.`, fx: 'flag:stone_done quest:eighth:done:left' },
    },
  },
  old_hives: {
    start: [['has:name_wax|done:chair', 'done'], ['started:chair', 'a'], ['', 'idle']],
    nodes: {
      idle: { s: 'narrator', t: `A row of straw bee-skeps, slumped and green with moss. The bees left long ago. The wax did not.` },
      a: { s: 'narrator', t: `You break open the soundest of the skeps. Inside, grey with age, there is a fist of old wax, still very faintly sweet. It has been used. A thumb has been pressed deep into it, long ago, and beside the print someone has scratched the eight-note mark the Chimewrights stitch on their cuffs, and under that a single name: OREN.`, to: 'i' },
      i: { if: 'party:ilse', else: 'ch', s: 'ilse', t: `*Ilse has gone as grey as the wax.* That's his thumb. I'd know it, he had a burn across the pad, look. He came out here and sealed his own name away. *Her voice shakes.* You only do that when you don't trust yourself to keep it. Or when you don't think you deserve to. He never told me. He told me he was being modest.`, to: 'ch' },
      ch: { s: 'narrator', t: `It is the only sound wax left in the orchard. To carry Oon's name, it will have to give up his.`, c: [
        { t: `Ilse. Say his name aloud first. Then it's kept, and the wax is only wax.`, to: 'named', if: 'party:ilse', fx: 'give:name_wax quest:chair:2 flag:oren_named approve:ilse:+2 xp:40' },
        { t: `(Say his name yourself, to the orchard, and then take the wax.)`, to: 'self', fx: 'give:name_wax quest:chair:2 flag:oren_named xp:40' },
        { t: `Wax is wax, and Oon is alive. Take it.`, to: 'took', fx: 'give:name_wax quest:chair:2 flag:wax_oren approve:ilse:-1' },
        { t: `Leave it for now.` }] },
      named: { s: 'ilse', t: `*She cups the wax in both hands and bends over it.* Oren Halse. Chimewright. He cast the Low Bell and he knew what it cost, and he taught me anyway, and he was kind to me every day of it. *She wipes her face with her wrist.* There. The Listeners have him now. They can decide what he deserved. I only know what he was to me.` },
      self: { s: 'narrator', t: `You say it to the drowned trees, plainly, the way Veyra's people do: Oren, Chimewright, who made the bell. Nothing answers. But the wax in your hand feels lighter, as a pack does when someone has taken a turn carrying it.` },
      took: { s: 'narrator', t: `You work the old name out of the wax with your thumb until the surface is smooth. It takes less time than it should.` },
      done: { s: 'narrator', t: `Straw, moss, and the memory of bees.` },
    },
  },
  last_fire: {
    start: [['', 'a']],
    nodes: {
      a: { s: 'narrator', t: `A ring of blackened stones on the grey sand, at the edge of a lake that has never seen the sun. Somebody camped here once, on their way down. There is no sign that they came back this way. You could sit a while, all the same.`, c: [
        { t: `Sit with Odo a while.`, to: 'odo', if: 'party:odo !flag:fire_odo' },
        { t: `Sit with Sable a while.`, to: 'sable', if: 'party:sable !flag:fire_sable' },
        { t: `Sit with Ilse a while.`, to: 'ilse', if: 'party:ilse !flag:fire_ilse' },
        { t: `Sit with Veyra a while.`, to: 'veyra', if: 'party:veyra !flag:fire_veyra' },
        { t: `Rest, and choose who goes down with you.`, fx: 'heal party' },
        { t: `Go on.` }] },
      odo: { if: 'flag:muster_returned', else: 'odo2', s: 'odo', t: `*Odo feeds the fire one stick at a time, like a man who has done sentry-go by a great many of them.* They're back on the wall by now. Wace sent word down by the ferry. Three words. "All present, Sergeant." *He turns the brass whistle over in his palm.* Whatever's waiting down there, I've already had the thing I came out for. The rest is only the job. I've always been all right at the job.`, fx: 'flag:fire_odo approve:odo:+1 xp:40', to: 'a' },
      odo2: { s: 'odo', t: `*Odo stares into the fire for a long time before he speaks.* I've buried a brother and half a watch on this road. *He looks up.* I'm not telling you so you'll go gentle with me. Don't you dare. I'm telling you so that when it gets bad down there, and it will, you'll know there's one of us who doesn't break. You can put your back against that.`, fx: 'flag:fire_odo approve:odo:+1 xp:40', to: 'a' },
      sable: { if: 'flag:share_burned', else: 'sable2', s: 'sable', t: `*Sable lies back on the sand with her hands behind her head.* I keep catching myself working out what I'll do with my cut. It's a habit, like counting the exits. Then I remember I burned the boat. *She laughs up at the dark.* Turns out I've come all this way for nothing. For free. Me. Don't tell the Sergeant. He would be unbearable about it for years.`, fx: 'flag:fire_sable approve:sable:+1 xp:40', to: 'a' },
      sable2: { s: 'sable', t: `*Sable flips a coin, catches it, flips it again.* For the record. If there turns out to be treasure under the end of the world, I want a third of it. *The coin vanishes into her sleeve.* And if there isn't, I should like it noted, somewhere official, that I came anyway.`, fx: 'flag:fire_sable approve:sable:+1 xp:40', to: 'a' },
      ilse: { if: 'has:eighth_fork', else: 'ilse2', s: 'ilse', t: `*Ilse taps the little fork against a hearth-stone. You feel it far more than you hear it: a hum in the breastbone, in the roots of the teeth.* That's the note. That's all it is. The whole Compact, the bell, the Foundry, two centuries of graves... all of it built to steal that. *She closes her hand round the fork to still it.* And it turns out you only ever had to ask people.`, fx: 'flag:fire_ilse approve:ilse:+1 xp:40', to: 'a' },
      ilse2: { s: 'ilse', t: `*Ilse is writing by firelight, small and fast.* I'm putting all of it down. Everything, as it happened. If we don't come back up, the book's in my pack, left-hand side, wrapped in oilcloth. *She finishes a line.* Somebody ought to know that it wasn't a monster. It was a bill. It was just a bill that nobody could bear to read.`, fx: 'flag:fire_ilse approve:ilse:+1 xp:40', to: 'a' },
      veyra: { s: 'veyra', t: `*Veyra sits very upright, hands folded, looking at the black water.* I said the roll at sunset. I had to guess when sunset was. I hope I did not insult anyone. Four thousand and eleven names. *A pause.* And then I added four more, at the end. In case. Yours was one of them. *She turns her head and regards you gravely.* Do not make me say it in earnest.`, fx: 'flag:fire_veyra approve:veyra:+1 xp:40', to: 'a' },
    },
  },
  king: {
    start: [['', 'a']],
    nodes: {
      a: { fx: 'quest:king:start', s: 'king', t: `*The shade of a tall man in dark, unmarked plate stands at the water's edge. His face has been smoothed almost to nothing, like a statue left out in two hundred winters. Only the thin gold crown is sharp.* You. Living. Attend me. I ruled... somewhere. There were banners; I remember the sound they made. I have the crown still, and I have the manner. The Still has had all the rest. *The blank face lowers.* I will not go into it as nobody. Give me a name.`, c: [
        { t: `Take mine. I'm still using it, but there's enough for two.`, to: 'mine', fx: 'approve:ilse:+1 approve:veyra:+1' },
        { t: `Tam. A man I knew of who heard his name and was freed by it.`, to: 'named', if: 'flag:tam_rest' },
        { t: `Pip. It belonged to a boy who is very well remembered.`, to: 'named', if: 'flag:pip_told' },
        { t: `(Give him an old Stiltwick name from the roll.)`, to: 'named', check: 'skill:lore:5|party:veyra' },
        { t: `You had your name and your kingdom. I have nothing for you.`, to: 'refuse' },
        { t: `Let me think.` }] },
      mine: { s: 'king', t: `*He is silent. Then he inclines his head, a full inch, which you understand is a very great deal.* ...A generous name. It fits badly; you are not a tall person. I shall wear it anyway, and I shall wear it well.`, to: 'gift' },
      named: { s: 'king', t: `*He turns the name over, the way a man tries the balance of a borrowed sword.* A small name. A good one. It has been held in honest hands, and loved; I can feel the warmth still on it. *Something in the smoothed face eases.* Yes. That will do to go on with.`, to: 'gift' },
      gift: { s: 'narrator', t: `He lifts the crown from his head, looks at it for a while as if for the first time, and sets it down on the sand with care. Then he walks into the lake, upright, unhurried, and the water closes over him without a ripple. Where he stood, something small and very old is lying.`, fx: 'flag:king_done quest:king:done:named give:first_name xp:250' },
      refuse: { s: 'king', t: `*The crown comes up. The manner is suddenly all there is of him.* Then I will have yours off your corpse. GUARD! TO YOUR KING!`, fx: 'flag:king_refused combat:s_court approve:ilse:-1 approve:veyra:-1' },
    },
  },
};
