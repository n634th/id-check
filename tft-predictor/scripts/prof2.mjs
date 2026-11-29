import { readFileSync } from 'node:fs';
import { eventFight } from '../src/model.js';
import { simulate } from '../src/sim.js';
import { randomBoard } from '../src/boards.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const boards = [];
for (let seed = 1; seed <= 40; seed++) { const a = randomBoard(set, 0, seed * 2 + 1); boards.push([a.board, randomBoard(set, 1, seed * 2 + 2, seed % 2 === 0 ? a.level : null).board]); }
for (let rep = 0; rep < 3; rep++) {
  let t = performance.now(); for (const [a, b] of boards) eventFight(set, a, b); const te = (performance.now() - t) / boards.length;
  t = performance.now(); for (const [a, b] of boards) simulate(set, a, b, rep); const ts = (performance.now() - t) / boards.length;
  console.log('rep', rep, 'event ms', te.toFixed(2), 'sim ms', ts.toFixed(2));
}
