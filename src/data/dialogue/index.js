import town from './town.js';
import fen from './fen.js';
import foundry from './foundry.js';
import companions from './companions.js';
export const DIALOGUES = { ...town, ...fen, ...foundry, ...companions };

// Who can speak, and which portrait they use.
export const SPEAKERS = {
  narrator: { name: '', port: 'port.narrator' },
  hero: { name: null, port: null }, // filled from the save
  odo: { name: 'Odo', port: 'port.odo' }, sable: { name: 'Sable', port: 'port.sable' }, ilse: { name: 'Ilse', port: 'port.ilse' },
  reeve: { name: 'Reeve Aldith', port: 'port.reeve' }, wenna: { name: 'Old Wenna', port: 'port.wenna' }, hobb: { name: 'Hobb', port: 'port.hobb' },
  pell: { name: 'Dunmore Pell', port: 'port.pell' }, carrow: { name: 'Widow Carrow', port: 'port.carrow' }, ansel: { name: 'Old Ansel', port: 'port.ansel' },
  brin: { name: 'Gate-hand Brin', port: 'port.brin' }, hesk: { name: 'Captain Hesk', port: 'port.hesk' }, cantor: { name: 'The Hollow Cantor', port: 'port.cantor' },
};
