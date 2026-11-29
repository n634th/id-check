// Real-world check: do the equations rank real Set 18 comps the way real games did?
//
//   node bench/realworld.mjs [source=metatft] [simRuns=100]
//
// Data: MetaTFT's patch 18.6 comp clusters (data/raw/advisor-meta_comps.metatft.json, collected from
// real ranked games, with each comp's average placement and number of games). For each comp we build
// its late-game board from its core units and core items, play every comp against every other comp,
// and rank comps by how often they win. Then we compare that ranking with the comps' real average
// placements. Average placement depends on more than the final board (economy, how contested a comp
// is, augments, star levels), so even a perfect fight predictor would not match it exactly; the point
// is whether the equations see the same strong and weak comps that real games do, and whether they do
// better than simply adding up board value.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import os from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const set = JSON.parse(readFileSync(join(root, 'data/set18.json'), 'utf8'));
const SOURCES = {
  metatft: 'advisor-meta_comps.metatft.json',
  tftacademy: 'advisor-meta_comps.tftacademy.json',
  tactics: 'advisor-meta_comps_tactics.json',
};

const AD_ITEMS = new Set(['InfinityEdge', 'Deathblade', 'GiantSlayer', 'LastWhisper', 'RedBuff', 'Bloodthirster', 'HandOfJustice', 'KrakensFury', 'StrikersFlail', 'SteraksGage', 'TitansResolve', 'EdgeOfNight']);
const AP_ITEMS = new Set(['JeweledGauntlet', 'RabadonsDeathcap', 'ArchangelsStaff', 'SpearOfShojin', 'BlueBuff', 'NashorsTooth', 'VoidStaff', 'Morellonomicon', 'HextechGunblade', 'GuinsoosRageblade']);

// Traits whose in-fight effect the engine does not model yet (plants, mounts, blessings, summons).
export const UNMODELLED_TRAITS = ['Elderwood', 'Sprykin', 'Primal', 'Summoner', 'Coven'];

// Build a late-game board for a comp: up to 9 units, items on carries.
// Star levels are not in the data, so they follow how comps are usually played: if the comp's named
// carry costs 1-3 gold it is a "reroll" comp (the carry and up to two other cheap units 3-star,
// 4-costs 1-star); otherwise 1-4 costs are 2-star. 5-costs are always 1-star.
export async function compBoard(comp, team) {
  const { autoPosition } = await import('../src/boards.js');
  const { mulberry32 } = await import('../src/sim.js');
  const ids = comp.core_units.filter((id) => set.units[id]).slice(0, 9);
  const def = (u) => set.units[u.id];
  const named = (comp.name.match(/DA_[A-Za-z0-9_]+/g) || []).filter((id) => set.units[id] && ids.includes(id));
  const key = named.length ? named[named.length - 1] : null;
  const reroll = key && set.units[key].cost <= 3;
  const units = ids.map((id) => ({ id, star: set.units[id].cost >= 5 ? 1 : 2, items: [] }));
  if (reroll) {
    const keyCost = set.units[key].cost;
    let extra = 0;
    for (const u of units) {
      if (u.id === key) u.star = 3;
      else if (def(u).cost <= keyCost && extra < 2) {
        u.star = 3;
        extra++;
      } else if (def(u).cost === 4) u.star = 1;
    }
  }
  const front = (u) => def(u).stats.range <= 1 || def(u).role === 'tank';
  // the named carry takes items first, then the most expensive units
  const byValue = (a, b) => (b.id === key) - (a.id === key) || def(b).cost - def(a).cost;
  const adCarries = units.filter((u) => (!front(u) || u.id === key) && def(u).style === 'attack').sort(byValue);
  const apCarries = units.filter((u) => (!front(u) || u.id === key) && def(u).style === 'magic').sort(byValue);
  const tanks = units.filter((u) => front(u) && u.id !== key).sort(byValue);
  const items = comp.core_items.map((i) => i.replace(/^DA_/, '')).filter((i) => set.items[i] && !set.items[i].component);
  for (const it of items) {
    const pool = AD_ITEMS.has(it) ? [...adCarries, ...apCarries, ...tanks] : AP_ITEMS.has(it) ? [...apCarries, ...adCarries, ...tanks] : [...tanks, ...adCarries, ...apCarries];
    const holder = pool.find((u) => u.items.length < 3 && !u.items.includes(it));
    if (holder) holder.items.push(it);
  }
  return autoPosition(set, team, units, mulberry32(7));
}

async function playPair(i, j, comps, simRuns) {
  const { simulateMany } = await import('../src/sim.js');
  const { predictEvent, quickScore } = await import('../src/model.js');
  const A = await compBoard(comps[i], 0);
  const B = await compBoard(comps[j], 1);
  return {
    i,
    j,
    event: predictEvent(set, A, B, 7).winA,
    quick: quickScore(set, A, B).winA,
    sim: simRuns > 0 ? (() => { const m = simulateMany(set, A, B, simRuns, i * 1000 + j); return m.winA + 0.5 * m.draw; })() : null,
  };
}

if (!isMainThread) {
  const out = [];
  for (const [i, j] of workerData.pairs) out.push(await playPair(i, j, workerData.comps, workerData.simRuns));
  parentPort.postMessage(out);
} else {
  const source = process.argv[2] || 'metatft';
  const simRuns = Number(process.argv[3] ?? 100);
  const raw = JSON.parse(readFileSync(join(root, 'data/raw', SOURCES[source]), 'utf8'));
  const comps = raw.comps.filter((c) => c.core_units.filter((id) => set.units[id]).length >= 6 && c.avg_placement > 0);
  const pairs = [];
  for (let i = 0; i < comps.length; i++) for (let j = i + 1; j < comps.length; j++) pairs.push([i, j]);
  const nWorkers = Math.max(1, Math.min(os.cpus().length, 8));
  const chunks = Array.from({ length: nWorkers }, (_, w) => pairs.filter((_, k) => k % nWorkers === w));
  const t0 = performance.now();
  const results = (
    await Promise.all(chunks.map((chunk) => new Promise((res, rej) => {
      const w = new Worker(fileURLToPath(import.meta.url), { workerData: { pairs: chunk, comps, simRuns } });
      w.on('message', res);
      w.on('error', rej);
    })))
  ).flat();
  const wall = (performance.now() - t0) / 1000;

  const { boardValue } = await import('../src/boards.js');
  const strength = (key) => {
    const s = new Array(comps.length).fill(0);
    for (const r of results) {
      s[r.i] += r[key];
      s[r.j] += 1 - r[key];
    }
    return s.map((x) => x / (comps.length - 1));
  };
  const boards = await Promise.all(comps.map((c) => compBoard(c, 0)));
  const value = boards.map((b) => boardValue(set, b));
  const real = comps.map((c) => -c.avg_placement); // higher = better
  const methods = { event: strength('event'), quick: strength('quick'), value };
  if (simRuns > 0) methods.sim = strength('sim');
  const weights = comps.map((c) => c.sample_n || 1);
  const traitOf = (c) => Object.keys(c.traits || {}).map((t) => set.traits[t]?.name || Object.values(set.traits).find((x) => x.id === t)?.name || t);
  const modelled = comps.map((c) => !traitOf(c).some((t) => UNMODELLED_TRAITS.includes(t) && (c.traits[Object.keys(c.traits).find((k) => (set.traits[k]?.name || Object.values(set.traits).find((x) => x.id === k)?.name || k) === t)] || 0) >= 3));
  const report = { source, comps: comps.length, fights: results.length, simRuns, wallSeconds: wall, correlation: {} };
  for (const [name, xs] of Object.entries(methods)) {
    report.correlation[name] = {
      spearman: +spearman(xs, real).toFixed(3),
      pearson: +pearson(xs, real).toFixed(3),
      weightedPearson: +pearson(xs, real, weights).toFixed(3),
      top10vsBottom10: topVsBottom(xs, comps),
      spearmanModelledOnly: +spearman(xs.filter((_, k) => modelled[k]), real.filter((_, k) => modelled[k])).toFixed(3),
    };
  }
  report.modelledComps = modelled.filter(Boolean).length;
  // Pairwise check: for two comps whose real average placement differs by at least 0.5, how often
  // does the equation favour the one that placed better?
  report.pairwise = {};
  for (const key of ['event', 'quick', ...(simRuns > 0 ? ['sim'] : [])]) {
    let n = 0;
    let agree = 0;
    let nm = 0;
    let am = 0;
    for (const r of results) {
      const d = comps[r.i].avg_placement - comps[r.j].avg_placement;
      if (Math.abs(d) < 0.5) continue;
      n++;
      const ok = (r[key] > 0.5) === (d < 0);
      if (ok) agree++;
      if (modelled[r.i] && modelled[r.j]) {
        nm++;
        if (ok) am++;
      }
    }
    report.pairwise[key] = { pairs: n, favoursBetterComp: +(agree / Math.max(1, n)).toFixed(3), modelledPairs: nm, favoursBetterCompModelledOnly: +(am / Math.max(1, nm)).toFixed(3) };
  }
  report.table = comps
    .map((c, k) => ({ comp: c.name.replace('MetaTFT: ', ''), modelled: modelled[k], games: c.sample_n, avgPlacement: c.avg_placement, eventStrength: +methods.event[k].toFixed(3), quickStrength: +methods.quick[k].toFixed(3), ...(simRuns > 0 ? { simStrength: +methods.sim[k].toFixed(3) } : {}) }))
    .sort((a, b) => b.eventStrength - a.eventStrength);
  mkdirSync(join(root, 'bench/out'), { recursive: true });
  writeFileSync(join(root, `bench/out/realworld-${source}.json`), JSON.stringify(report, null, 1));
  const { table, ...summary } = report;
  console.log(JSON.stringify(summary, null, 2));
}

function ranks(xs) {
  const idx = xs.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]);
  const r = new Array(xs.length);
  for (let k = 0; k < idx.length; ) {
    let m = k;
    while (m + 1 < idx.length && idx[m + 1][0] === idx[k][0]) m++;
    for (let q = k; q <= m; q++) r[idx[q][1]] = (k + m) / 2;
    k = m + 1;
  }
  return r;
}
function pearson(xs, ys, w = null) {
  const ws = w || xs.map(() => 1);
  const W = ws.reduce((a, b) => a + b, 0);
  const mx = xs.reduce((s, x, i) => s + ws[i] * x, 0) / W;
  const my = ys.reduce((s, y, i) => s + ws[i] * y, 0) / W;
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < xs.length; i++) {
    sxy += ws[i] * (xs[i] - mx) * (ys[i] - my);
    sxx += ws[i] * (xs[i] - mx) ** 2;
    syy += ws[i] * (ys[i] - my) ** 2;
  }
  return sxy / Math.sqrt(sxx * syy);
}
function spearman(xs, ys) {
  return pearson(ranks(xs), ranks(ys));
}
function topVsBottom(xs, comps) {
  const order = xs.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]).map((p) => p[1]);
  const avg = (ids) => ids.reduce((s, i) => s + comps[i].avg_placement, 0) / ids.length;
  return { predictedTop10AvgPlacement: +avg(order.slice(0, 10)).toFixed(2), predictedBottom10AvgPlacement: +avg(order.slice(-10)).toFixed(2) };
}
