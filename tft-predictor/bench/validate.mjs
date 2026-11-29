// Checks the equations against the simulator on many random, realistic boards.
//
//   node bench/validate.mjs [pairs=400] [runs=200]
//
// For every pair of boards: the simulator plays the fight `runs` times (the reference win chance),
// then the quick equation, the event equations and a "gold on board" baseline each predict it.
// Half the pairs are used to fit each method's logistic curve, the other half to score it.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import os from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const set = JSON.parse(readFileSync(join(root, 'data/set18.json'), 'utf8'));

async function evaluatePair(seed, runs) {
  const { simulateMany } = await import('../src/sim.js');
  const { eventFight, quickScore, predictEvent } = await import('../src/model.js');
  const { randomBoard, boardValue } = await import('../src/boards.js');
  const a = randomBoard(set, 0, seed * 2 + 1);
  // half the pairs are same-level fights (usually closer), half are any level
  const b = randomBoard(set, 1, seed * 2 + 2, seed % 2 === 0 ? a.level : null);
  let t = performance.now();
  const sim = simulateMany(set, a.board, b.board, runs, seed * 1000 + 17);
  const simMs = performance.now() - t;
  t = performance.now();
  const ev = eventFight(set, a.board, b.board);
  const evMs = performance.now() - t;
  t = performance.now();
  const q = quickScore(set, a.board, b.board);
  const qMs = performance.now() - t;
  t = performance.now();
  const ens = predictEvent(set, a.board, b.board, 7);
  const ensMs = performance.now() - t;
  return {
    seed,
    levels: [a.level, b.level],
    boards: [a.board, b.board],
    sim: { winA: sim.winA, winB: sim.winB, draw: sim.draw, time: sim.avgTime },
    event: { margin: ev.margin, winner: ev.winner, time: ev.time },
    quick: { score: q.score },
    ensemble: { margins: ens.margins },
    value: Math.log(boardValue(set, a.board) / boardValue(set, b.board)),
    ms: { sim: simMs, event: evMs, quick: qMs, ensemble: ensMs },
  };
}

if (!isMainThread) {
  const out = [];
  for (const seed of workerData.seeds) out.push(await evaluatePair(seed, workerData.runs));
  parentPort.postMessage(out);
} else {
  const pairs = Number(process.argv[2] || 400);
  const runs = Number(process.argv[3] || 200);
  const nWorkers = Math.max(1, Math.min(os.cpus().length, 8));
  const seeds = Array.from({ length: pairs }, (_, i) => i + 1);
  const chunks = Array.from({ length: nWorkers }, (_, w) => seeds.filter((_, i) => i % nWorkers === w));
  const t0 = performance.now();
  const results = (
    await Promise.all(
      chunks.map(
        (chunk) =>
          new Promise((res, rej) => {
            const w = new Worker(fileURLToPath(import.meta.url), { workerData: { seeds: chunk, runs } });
            w.on('message', res);
            w.on('error', rej);
          }),
      ),
    )
  ).flat().sort((x, y) => x.seed - y.seed);
  const wall = (performance.now() - t0) / 1000;

  const y = (r) => r.sim.winA + 0.5 * r.sim.draw; // reference win chance (a timeout counts as half)
  const train = results.filter((r) => r.seed % 2 === 1);
  const test = results.filter((r) => r.seed % 2 === 0);

  const methods = {
    event: (r) => r.event.margin,
    quick: (r) => r.quick.score,
    value: (r) => r.value,
  };
  const fits = {};
  for (const [name, x] of Object.entries(methods)) fits[name] = fitLogistic(train.map(x), train.map(y));
  fits.ensemble = fitEnsemble(train.map((r) => r.ensemble.margins), train.map(y));
  const predict = (name, r) => {
    if (name === 'coin') return 0.5;
    if (name === 'ensemble') return r.ensemble.margins.reduce((s, m) => s + sigmoid(fits.ensemble.k * m + fits.ensemble.b), 0) / r.ensemble.margins.length;
    return sigmoid(fits[name].k * methods[name](r) + fits[name].b);
  };

  const report = { pairs, runs, wallSeconds: wall, fits, methods: {} };
  for (const name of ['ensemble', 'event', 'quick', 'value', 'coin']) {
    report.methods[name] = score(test.map((r) => predict(name, r)), test.map(y));
  }
  report.oracle = score(test.map(y), test.map(y));
  const ms = (k) => results.reduce((s, r) => s + r.ms[k], 0) / results.length;
  report.speed = { simMsPerFight: ms('sim') / runs, simMsPerPrediction: ms('sim'), eventMs: ms('event'), ensembleMs: ms('ensemble'), quickMs: ms('quick') };
  report.drawRate = results.reduce((s, r) => s + r.sim.draw, 0) / results.length;
  report.closeFights = test.filter((r) => Math.abs(y(r) - 0.5) < 0.2).length;
  report.calibration = { ensemble: calibrationTable(test.map((r) => predict('ensemble', r)), test.map(y)), event: calibrationTable(test.map((r) => predict('event', r)), test.map(y)), quick: calibrationTable(test.map((r) => predict('quick', r)), test.map(y)) };
  // biggest misses of the event equations, for inspection
  report.worstEvent = test
    .map((r) => ({ seed: r.seed, sim: +y(r).toFixed(3), event: +predict('ensemble', r).toFixed(3), levels: r.levels }))
    .sort((a, b) => Math.abs(b.sim - b.event) - Math.abs(a.sim - a.event))
    .slice(0, 12);

  mkdirSync(join(root, 'bench/out'), { recursive: true });
  writeFileSync(join(root, 'bench/out/validation.json'), JSON.stringify({ report, results }, null, 1));
  console.log(JSON.stringify(report, null, 2));
}

function sigmoid(x) {
  return 1 / (1 + Math.exp(-x));
}

// Fit p = sigmoid(k*x + b) to soft labels by maximum likelihood (Newton's method).
function fitLogistic(xs, ys) {
  let k = 1;
  let b = 0;
  for (let it = 0; it < 100; it++) {
    let gk = 0, gb = 0, hkk = 0, hkb = 0, hbb = 0;
    for (let i = 0; i < xs.length; i++) {
      const p = sigmoid(k * xs[i] + b);
      const e = ys[i] - p;
      const w = p * (1 - p);
      gk += e * xs[i];
      gb += e;
      hkk += w * xs[i] * xs[i];
      hkb += w * xs[i];
      hbb += w;
    }
    hkk += 1e-6;
    hbb += 1e-6;
    const det = hkk * hbb - hkb * hkb;
    const dk = (hbb * gk - hkb * gb) / det;
    const db = (hkk * gb - hkb * gk) / det;
    k += dk;
    b += db;
    if (Math.abs(dk) + Math.abs(db) < 1e-9) break;
  }
  return { k: +k.toFixed(4), b: +b.toFixed(4) };
}

// Fit k, b for p = mean_i sigmoid(k*m_i + b) by a coarse-to-fine search on log-loss.
function fitEnsemble(marginSets, ys) {
  const loss = (k, b) => {
    let l = 0;
    marginSets.forEach((ms, i) => {
      const p = Math.min(1 - 1e-6, Math.max(1e-6, ms.reduce((s, m) => s + sigmoid(k * m + b), 0) / ms.length));
      l -= ys[i] * Math.log(p) + (1 - ys[i]) * Math.log(1 - p);
    });
    return l;
  };
  let best = { k: 8, b: 0, l: Infinity };
  for (let k = 1; k <= 40; k += 0.5) for (let b = -1; b <= 1; b += 0.1) {
    const l = loss(k, b);
    if (l < best.l) best = { k, b, l };
  }
  return { k: +best.k.toFixed(2), b: +best.b.toFixed(2) };
}

function score(ps, ys) {
  const n = ps.length;
  let brier = 0, mae = 0, fightAcc = 0, favAgree = 0, clear = 0, clearAgree = 0, logloss = 0;
  for (let i = 0; i < n; i++) {
    const p = ps[i];
    const yv = ys[i];
    brier += yv * (1 - p) ** 2 + (1 - yv) * p ** 2;
    mae += Math.abs(p - yv);
    fightAcc += p >= 0.5 ? yv : 1 - yv;
    if (p !== 0.5 && (p > 0.5) === (yv > 0.5)) favAgree++;
    if (Math.abs(yv - 0.5) >= 0.2) {
      clear++;
      if ((p > 0.5) === (yv > 0.5) && p !== 0.5) clearAgree++;
    }
    const pc = Math.min(1 - 1e-6, Math.max(1e-6, p));
    logloss -= yv * Math.log(pc) + (1 - yv) * Math.log(1 - pc);
  }
  return {
    pickSameFavourite: +(favAgree / n).toFixed(4),
    pickSameFavouriteClearFights: +(clearAgree / Math.max(1, clear)).toFixed(4),
    favouriteWinsSingleFight: +(fightAcc / n).toFixed(4),
    brier: +(brier / n).toFixed(4),
    meanAbsError: +(mae / n).toFixed(4),
    logLoss: +(logloss / n).toFixed(4),
  };
}

function calibrationTable(ps, ys) {
  const bins = Array.from({ length: 10 }, () => ({ n: 0, p: 0, y: 0 }));
  ps.forEach((p, i) => {
    const b = bins[Math.min(9, Math.floor(p * 10))];
    b.n++;
    b.p += p;
    b.y += ys[i];
  });
  return bins.map((b, i) => ({ bin: `${i * 10}-${i * 10 + 10}%`, n: b.n, predicted: b.n ? +(b.p / b.n).toFixed(3) : null, actual: b.n ? +(b.y / b.n).toFixed(3) : null }));
}
