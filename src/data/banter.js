// Companion banter: short exchanges shown as speech bubbles while you walk. Never blocks play.
// `auto` banters are drawn at random (once each) while exploring the listed area kinds.
export const BANTER = {
  fen_enter: { lines: [['odo', `Stay on the stone. The reeds lie about how deep it is.`], ['sable', `The reeds don't lie, Sergeant. You just never learned to listen.`], ['ilse', `Do you hear that? ...No. Neither do I. That's what I mean.`]] },
  east_bank: { lines: [['ilse', `The air is different on this side. Thinner. Like a room after someone stops talking.`], ['odo', `Eyes up. This is where they come from.`]] },
  foundry_enter: { lines: [['ilse', `The great works. Master Oren described these doors to me a hundred times. He never mentioned the water.`], ['sable', `Never mentioned the brass, either. That's a year's eating, bolted to the wall.`]] },
  casting_floor: { lines: [['odo', `Something heavy, moving. When it lifts that hammer, get out from under it.`], ['sable', `Noted. Standing somewhere else is my whole trade.`]] },
  b_theft: { auto: true, when: 'flag:stole_strongbox party:odo', lines: [['odo', `That strongbox by the Reeve's hall. Forced. You wouldn't know anything about that.`], ['sable', `Locks rust, Sergeant. It's the damp.`]] },
  b_oath: { auto: true, when: 'party:odo party:sable', lines: [['sable', `Twenty years on a wall. Did you never once want to see what was past it?`], ['odo', `Every day. That's what the oath is for.`]] },
  b_notes: { auto: true, when: 'party:ilse', lines: [['ilse', `Eight notes on the cuff. I was only ever taught seven. I thought the eighth was decoration.`]] },
  b_cut: { auto: true, when: 'party:sable party:ilse', lines: [['sable', `What's a Chimewright apprentice earn?`], ['ilse', `Earn?`], ['sable', `Oh, you poor thing.`]] },
  b_hushed: { auto: true, when: 'dead:fen_hushed party:ilse', lines: [['ilse', `They were people. The Hushed. They still have their boots on.`], ['odo', `Then we do them the courtesy of being quick.`]] },
  b_lantern: { auto: true, when: 'flag:lantern_kept party:ilse', lines: [['ilse', `He lit that lantern for the drowned. I keep thinking about the pier being dark.`]] },
  b_mercy: { auto: true, when: 'flag:pell_mercy party:sable', lines: [['sable', `You let the miller off for a bottle of tonic. I'd have had his mill.`], ['ilse', `And his children would have had what, exactly?`]] },
  b_bridge: { auto: true, when: 'flag:sable_bridge party:odo', lines: [['odo', `A smuggler holding Gallows Bridge with my deserters. I'll be writing that report for a week.`], ['sable', `Put down that tolls are up a third and nobody's been hanged. He'll forgive the rest.`]] },
  b_ledger: { auto: true, when: 'flag:ledger_kept party:odo party:ilse', lines: [['odo', `Is my mother's name in that book?`], ['ilse', `...Yes. Third page from the end. I'm sorry.`], ['odo', `Don't be. Read it to me sometime.`]] },
  reedmere_east: { lines: [['sable', `Brass-pickers. I know the type. I am the type, with better manners.`], ['veyra', `They are taking the hinges off a door they have not looked behind.`], ['odo', `Then we close it for them.`]] },
  undercroft_enter: { lines: [['ilse', `This is older than the Foundry. Older than the Compact. They sang here before anyone thought of bronze.`], ['veyra', `Lower your voices. Not from fear. From manners.`]] },
  deep_enter: { lines: [['odo', `No echo. Listen. Nothing comes back.`], ['sable', `I liked it better when the dark at least had the decency to be haunted.`], ['ilse', `Keep talking. Any of you. Please keep talking.`]] },
  orchard_enter: { lines: [['sable', `Apples. In a swamp. I don't trust fruit that's had this long to think.`], ['odo', `Smoke, north of the path. Small fire, badly laid. Those are my lads. I taught them better than that.`]] },
  shore_enter: { lines: [['veyra', `No tide. No wind. This water has never once been surprised.`], ['odo', `Fire-ring, there. Someone camped here before us. I'd give a lot to know if they walked back up.`]] },
  b_veyra1: { auto: true, when: 'party:veyra party:ilse', lines: [['ilse', `Four thousand names, by heart? I can barely keep my tuning tables.`], ['veyra', `You keep them in a book. That is a kind of heart. A cold one.`]] },
  b_veyra2: { auto: true, when: 'party:veyra party:sable', lines: [['sable', `Is there money in remembering people?`], ['veyra', `No.`], ['sable', `Then why do it so well?`], ['veyra', `You have just answered yourself.`]] },
};
for (const [id, b] of Object.entries(BANTER)) b.id = id;
