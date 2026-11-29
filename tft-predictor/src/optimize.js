// Position finder: rearranges your units (team A) to raise your win chance against a fixed enemy board.
//
// It uses the event equations as the judge. Each candidate arrangement is scored by the average
// margin of 3 event-equation runs with slightly different timings (one run alone can be fooled by a
// single lucky race). Moves tried: put one unit on an empty hex of your half, or swap two of your units.
// It keeps any move that helps (hill climbing) until the time budget runs out or nothing helps.
import { eventFight } from './model.js';
import { mulberry32 } from './sim.js';

const SEEDS = [null, 1101, 2203];

export function scoreBoard(set, A, B) {
  let s = 0;
  for (const seed of SEEDS) s += eventFight(set, A, B, seed == null ? {} : { jitterSeed: seed }).margin;
  return s / SEEDS.length;
}

const ownHexes = () => Array.from({ length: 28 }, (_, i) => 28 + i); // rows 4-7: your half

export function optimizePositions(set, A, B, { budgetMs = 3000, seed = 1, onProgress = null } = {}) {
  const rand = mulberry32(seed);
  const start = performance.now();
  let best = A.map((u) => ({ ...u }));
  let bestScore = scoreBoard(set, best, B);
  const startScore = bestScore;
  let evaluations = 1;
  let improved = true;
  const history = [];
  while (improved && performance.now() - start < budgetMs) {
    improved = false;
    // all single moves and swaps, in random order
    const moves = [];
    const taken = new Set(best.map((u) => u.hex));
    best.forEach((u, i) => {
      for (const h of ownHexes()) if (!taken.has(h)) moves.push({ kind: 'move', i, hex: h });
      for (let j = i + 1; j < best.length; j++) moves.push({ kind: 'swap', i, j });
    });
    for (let k = moves.length - 1; k > 0; k--) {
      const r = Math.floor(rand() * (k + 1));
      [moves[k], moves[r]] = [moves[r], moves[k]];
    }
    for (const m of moves) {
      if (performance.now() - start >= budgetMs) break;
      const cand = best.map((u) => ({ ...u }));
      if (m.kind === 'move') cand[m.i].hex = m.hex;
      else [cand[m.i].hex, cand[m.j].hex] = [cand[m.j].hex, cand[m.i].hex];
      const s = scoreBoard(set, cand, B);
      evaluations++;
      if (s > bestScore + 0.005) {
        history.push({ move: m, from: bestScore, to: s, name: set.units[best[m.i].id].name });
        best = cand;
        bestScore = s;
        improved = true;
        if (onProgress) onProgress({ evaluations, bestScore, startScore, board: best });
        break; // restart from the improved board
      }
    }
  }
  return { board: best, startScore, bestScore, evaluations, ms: performance.now() - start, history };
}
