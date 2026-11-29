// Runs the position finder off the page's main thread so the page stays responsive.
import { optimizePositions } from './optimize.js';

self.onmessage = (e) => {
  const { set, A, B, budgetMs } = e.data;
  const res = optimizePositions(set, A, B, {
    budgetMs,
    onProgress: (p) => self.postMessage({ type: 'progress', evaluations: p.evaluations, bestScore: p.bestScore, startScore: p.startScore, board: p.board }),
  });
  self.postMessage({ type: 'done', ...res });
};
