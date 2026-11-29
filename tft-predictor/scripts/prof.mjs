import { readFileSync } from 'node:fs';
import { eventFight } from '../src/model.js';
import { simulate } from '../src/sim.js';
import { randomBoard } from '../src/boards.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
let tot = 0, totSim = 0, pieces = [];
for (let seed = 1; seed <= 40; seed++) {
  const a = randomBoard(set, 0, seed * 2 + 1);
  const b = randomBoard(set, 1, seed * 2 + 2, seed % 2 === 0 ? a.level : null);
  let t = performance.now();
  const e = eventFight(set, a.board, b.board);
  const dt = performance.now() - t; tot += dt; pieces.push([seed, e.pieces, Math.round(dt), e.time.toFixed(1)]);
  t = performance.now(); simulate(set, a.board, b.board, seed); totSim += performance.now() - t;
}
console.log('event avg ms', (tot / 40).toFixed(2), 'sim single avg ms', (totSim / 40).toFixed(2));
console.log(pieces.sort((x, y) => y[1] - x[1]).slice(0, 8));
