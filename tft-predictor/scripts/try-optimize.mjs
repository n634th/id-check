import { readFileSync } from 'node:fs';
import { optimizePositions } from '../src/optimize.js';
import { predictEvent } from '../src/model.js';
import { simulateMany } from '../src/sim.js';
import { randomBoard } from '../src/boards.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
let gainsEq = [], gainsSim = [];
for (const s of [3, 7, 11, 19, 23, 31]) {
  const lvl = 7 + (s % 3);
  const A = randomBoard(set, 0, s * 31 + 1, lvl).board;
  const B = randomBoard(set, 1, s * 31 + 2, lvl).board;
  const before = predictEvent(set, A, B).winA;
  const o = optimizePositions(set, A, B, { budgetMs: 4000, seed: s });
  const after = predictEvent(set, o.board, B).winA;
  const simBefore = simulateMany(set, A, B, 200, 99).winA;
  const simAfter = simulateMany(set, o.board, B, 200, 99).winA;
  gainsEq.push(after - before); gainsSim.push(simAfter - simBefore);
  console.log(`seed ${s} lvl ${lvl}: equations ${(before * 100).toFixed(0)}% -> ${(after * 100).toFixed(0)}% | simulator ${(simBefore * 100).toFixed(0)}% -> ${(simAfter * 100).toFixed(0)}% | ${o.evaluations} boards tried in ${Math.round(o.ms)} ms, ${o.history.length} moves`);
}
const avg = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
console.log('avg gain equations', (avg(gainsEq) * 100).toFixed(1), 'pts; simulator', (avg(gainsSim) * 100).toFixed(1), 'pts');
