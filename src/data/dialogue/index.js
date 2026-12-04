import town from './town.js';
import fen from './fen.js';
import foundry from './foundry.js';
import companions from './companions.js';
import chapter2 from './chapter2.js';
import chapter2b from './chapter2b.js';
export const DIALOGUES = { ...town, ...fen, ...foundry, ...companions, ...chapter2, ...chapter2b };

// Who can speak, and which portrait they use.
export const SPEAKERS = {
  narrator: { name: '', port: 'port.narrator' },
  hero: { name: null, port: null }, // filled from the save
  odo: { name: 'Odo', port: 'port.odo' }, sable: { name: 'Sable', port: 'port.sable' }, ilse: { name: 'Ilse', port: 'port.ilse' },
  reeve: { name: 'Reeve Aldith', port: 'port.reeve' }, wenna: { name: 'Old Wenna', port: 'port.wenna' }, hobb: { name: 'Hobb', port: 'port.hobb' }, merrin: { name: 'Merrin Oake', port: 'port.merrin' },
  pell: { name: 'Dunmore Pell', port: 'port.pell' }, carrow: { name: 'Widow Carrow', port: 'port.carrow' }, ansel: { name: 'Old Ansel', port: 'port.ansel' },
  veyra: { name: 'Veyra', port: 'port.veyra' }, dallow: { name: 'Speaker Dallow', port: 'port.dallow' }, oon: { name: 'Mother Oon', port: 'port.oon' }, gull: { name: 'Gull', port: 'port.gull' },
  marl: { name: 'Marl', port: 'port.marl' }, quay: { name: 'Tolliver Quay', port: 'port.quay' }, warden: { name: 'The Warden of Names', port: 'port.warden' },
  corrin: { name: 'Corrin Wace', port: 'port.corrin' }, brand: { name: 'Assessor Brand', port: 'port.brand' }, king: { name: 'The crowned shade', port: 'port.king' },
  brin: { name: 'Gate-hand Brin', port: 'port.brin' }, hesk: { name: 'Captain Hesk', port: 'port.hesk' }, cantor: { name: 'The Hollow Cantor', port: 'port.cantor' },
};
