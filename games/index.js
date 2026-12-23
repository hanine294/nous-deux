import * as A from './arcade.js';
import { pictionary } from './turns.js';
import { words } from './words.js';
import { penaltyVersus } from './versus.js';

// type : 'score' (chacun joue, on compare), 'exchange' (chacun prépare pour l'autre puis devine), 'morpion'
// low : true si le plus petit score gagne
export const GAMES = [
  { id: 'basket', emoji: '🏀', name: 'Basket', desc: 'Un match en même temps sur le même terrain : 3 quart-temps, vent, Orange qui contre, double panier doré… et vos ballons peuvent se cogner !', type: 'score', play: A.basket, unit: 'pts', together: true },
  { id: 'race', emoji: '🏎️', name: 'Course de voitures', desc: 'Vos deux voitures sur la même route : premier à la ligne d’arrivée !', type: 'score', play: A.race, unit: 's', low: true, together: true, soloUnit: 'm' },
  { id: 'runner', emoji: '🏃', name: "Parcours d'obstacles", desc: 'Cours avec Orange : prairie, toits, souterrain puis la mer. De plus en plus dur. 3 vies.', type: 'score', play: A.runner, unit: 'pts' },
  { id: 'whack', emoji: '💗', name: 'Tape-cœurs', desc: 'Tape les cœurs, pas les cœurs brisés.', type: 'score', play: A.whack, unit: 'cœurs' },
  { id: 'stack', emoji: '🎂', name: 'Tour de gâteau', desc: 'Pose les étages pile : les poses parfaites font regagner de la place.', type: 'score', play: A.stack, unit: 'pts' },
  { id: 'balloon', emoji: '🎈', name: "Envol d'Orange", desc: 'Guide sa montgolfière entre les orages, attrape les cœurs. 3 vies.', type: 'score', play: A.balloon, unit: 'pts' },
  { id: 'memory', emoji: '🧠', name: 'Les souvenirs d’Orange', desc: 'Retrouve les paires : 3 étages, combos, ⭐ bonus, 🔦 lampe et Orange farceur qui échange les cartes.', type: 'score', play: A.memory, unit: 'pts' },
  { id: 'morpion', emoji: '⭕', name: 'Morpion géant', desc: 'Plateau 7 × 7 : aligne 4 signes avant l’autre.', type: 'morpion' },
];
