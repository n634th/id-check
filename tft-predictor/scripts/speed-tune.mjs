// Speed vs accuracy of the event equations for a few settings, on the stored validation boards.
import { readFileSync } from 'node:fs';
import { eventFight, TUNING } from '../src/model.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const { results } = JSON.parse(readFileSync(new URL('../bench/out/validation.json', import.meta.url)));
const sig = (x) => 1 / (1 + Math.exp(-x));
const y = (r) => r.sim.winA + 0.5 * r.sim.draw;
for (const maxPiece of [0.5, 1.0, 1.5]) {
  TUNING.maxPiece = maxPiece;
  for (const r of results.slice(0, 20)) eventFight(set, r.boards[0], r.boards[1]); // warm up
  const t0 = performance.now();
  const rows = results.map((r) => ({ seed: r.seed, y: y(r), m: eventFight(set, r.boards[0], r.boards[1]).margin }));
  const ms = (performance.now() - t0) / results.length;
  const train = rows.filter((r) => r.seed % 2), test = rows.filter((r) => !(r.seed % 2));
  let best = { k: 1, l: Infinity };
  for (let k = 1; k <= 30; k += 0.25) { let l = 0; for (const r of train) { const p = Math.min(1 - 1e-6, Math.max(1e-6, sig(k * r.m))); l -= r.y * Math.log(p) + (1 - r.y) * Math.log(1 - p); } if (l < best.l) best = { k, l }; }
  let agree = 0, brier = 0; for (const r of test) { const p = sig(best.k * r.m); if ((p > 0.5) === (r.y > 0.5)) agree++; brier += r.y * (1 - p) ** 2 + (1 - r.y) * p ** 2; }
  console.log(`maxPiece ${maxPiece}: ${ms.toFixed(2)} ms per fight, agree ${(agree / test.length).toFixed(3)}, brier ${(brier / test.length).toFixed(4)}, k ${best.k}`);
}
