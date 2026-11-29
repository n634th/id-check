import { readFileSync } from 'node:fs';
import { simulateMany } from '../src/sim.js';
import { eventFight } from '../src/model.js';
import { randomBoard } from '../src/boards.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const mirror = (board) => board.map((u) => { const R = Math.floor(u.hex / 7), C = u.hex % 7; return { ...u, hex: (7 - R) * 7 + (6 - C) }; });
let simSum = 0, evSum = 0, n = 0;
for (let seed = 1; seed <= 30; seed++) {
  const a = randomBoard(set, 0, seed * 13 + 5).board;
  const b = mirror(a); // the same board on the other side
  const m = simulateMany(set, a, b, 100, seed * 99);
  const e = eventFight(set, a, b);
  simSum += m.winA + 0.5 * m.draw; evSum += e.margin; n++;
}
console.log('mirror matches: sim P(A) avg', (simSum / n).toFixed(3), ' event margin avg', (evSum / n).toFixed(3));
