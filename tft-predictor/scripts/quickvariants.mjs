import { readFileSync } from 'node:fs';
import { unitProfile, resistMult } from '../src/model.js';
import { buildTeam } from '../src/units.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const { results } = JSON.parse(readFileSync(new URL('../bench/out/validation.json', import.meta.url)));
const sig = (x) => 1 / (1 + Math.exp(-x));
function teamInfo(mine, theirs, fl) {
  const avgArmor = theirs.reduce((s, u) => s + u.armor, 0) / theirs.length;
  const avgMr = theirs.reduce((s, u) => s + u.mr, 0) / theirs.length;
  return mine.map((u) => {
    const p = unitProfile(u, theirs, fl);
    const dps = p.dps.phys * resistMult(avgArmor) + p.dps.magic * resistMult(avgMr) + p.dps.true;
    return { u, p, dps };
  });
}
function ehpVs(info, enemyInfo) {
  const t = enemyInfo.reduce((a, x) => ({ ph: a.ph + x.p.dps.phys, mg: a.mg + x.p.dps.magic, tr: a.tr + x.p.dps.true }), { ph: 0, mg: 0, tr: 0 });
  const tot = t.ph + t.mg + t.tr || 1;
  return info.map((x) => 1 / ((t.ph / tot) / x.p.ehpPhys + (t.mg / tot) / x.p.ehpMagic + (t.tr / tot) / x.p.hp));
}
function variants(A, B) {
  const a = teamInfo(A, B), b = teamInfo(B, A);
  const ea = ehpVs(a, b), eb = ehpVs(b, a);
  const sum = (xs) => xs.reduce((s, x) => s + x, 0);
  const DA = sum(a.map((x) => x.dps)), DB = sum(b.map((x) => x.dps));
  const v = {};
  v.v0 = Math.log((DA * sum(ea)) / (DB * sum(eb)));
  v.ltd2 = Math.log(sum(a.map((x, i) => x.dps * Math.sqrt(ea[i]))) / sum(b.map((x, i) => x.dps * Math.sqrt(eb[i]))));
  v.ltd = Math.log(sum(a.map((x, i) => x.dps * ea[i])) / sum(b.map((x, i) => x.dps * eb[i])));
  // kill-order race: front units die first
  const order = (info, ehp, team) => info.map((x, i) => ({ dps: x.dps, ehp: ehp[i], max: ehp[i], row: Math.floor(x.u.hex / 7) }))
    .sort((p, q) => (team === 0 ? p.row - q.row : q.row - p.row) || p.ehp - q.ehp);
  let qa = order(a, ea, 0), qb = order(b, eb, 1);
  const totA = sum(qa.map((x) => x.max)), totB = sum(qb.map((x) => x.max));
  let t = 0;
  while (qa.length && qb.length && t < 45) {
    const dA = sum(qa.map((x) => x.dps)), dB = sum(qb.map((x) => x.dps));
    const tKillB = qb[0].ehp / dA, tKillA = qa[0].ehp / dB;
    const dt = Math.min(tKillA, tKillB);
    qb[0].ehp -= dA * dt; qa[0].ehp -= dB * dt; t += dt;
    if (qb[0].ehp <= 1e-6) qb.shift();
    if (qa[0].ehp <= 1e-6) qa.shift();
  }
  v.race = sum(qa.map((x) => x.ehp)) / totA - sum(qb.map((x) => x.ehp)) / totB;
  return v;
}
const rows = results.map((r) => {
  const A = buildTeam(set, 0, r.boards[0]).units, B = buildTeam(set, 1, r.boards[1]).units;
  return { y: r.sim.winA + 0.5 * r.sim.draw, v: variants(A, B), value: r.value };
});
for (const name of Object.keys(rows[0].v)) {
  // fit k by grid on all rows, report pick accuracy and brier
  let best = null;
  for (let k = 0.2; k <= 40; k *= 1.15) for (let b = -0.6; b <= 0.6; b += 0.1) {
    let br = 0; for (const r of rows) { const p = sig(k * r.v[name] + b); br += r.y * (1 - p) ** 2 + (1 - r.y) * p ** 2; }
    if (!best || br < best.br) best = { k, b, br };
  }
  let agree = 0; for (const r of rows) { const p = sig(best.k * r.v[name] + best.b); if ((p > 0.5) === (r.y > 0.5)) agree++; }
  console.log(name.padEnd(6), 'agree', (agree / rows.length).toFixed(3), 'brier', (best.br / rows.length).toFixed(4), 'k', best.k.toFixed(2), 'b', best.b.toFixed(2));
}
// adaptive fight length and combined with gold value
const rows2 = results.map((r) => {
  const A = buildTeam(set, 0, r.boards[0]).units, B = buildTeam(set, 1, r.boards[1]).units;
  let fl = 22, out = null;
  for (let it = 0; it < 3; it++) {
    const a = teamInfo(A, B, fl), b = teamInfo(B, A, fl);
    const ea = ehpVs(a, b), eb = ehpVs(b, a);
    const s = (xs) => xs.reduce((p, x) => p + x, 0);
    const DA = s(a.map((x) => x.dps)), DB = s(b.map((x) => x.dps));
    const tA = s(eb) / DA, tB = s(ea) / DB;
    out = Math.log(tB / tA);
    fl = Math.max(8, Math.min(40, Math.min(tA, tB)));
  }
  return { y: r.sim.winA + 0.5 * r.sim.draw, x: out, value: r.value };
});
function evalFeat(f, label) {
  let best = null;
  for (let k = 0.2; k <= 40; k *= 1.15) for (let b = -0.6; b <= 0.6; b += 0.1) {
    let br = 0; for (const r of rows2) { const p = sig(k * f(r) + b); br += r.y * (1 - p) ** 2 + (1 - r.y) * p ** 2; }
    if (!best || br < best.br) best = { k, b, br };
  }
  let agree = 0; for (const r of rows2) { const p = sig(best.k * f(r) + best.b); if ((p > 0.5) === (r.y > 0.5)) agree++; }
  console.log(label.padEnd(14), 'agree', (agree / rows2.length).toFixed(3), 'brier', (best.br / rows2.length).toFixed(4), 'k', best.k.toFixed(2));
}
evalFeat((r) => r.x, 'adaptiveLen');
for (const w of [0.5, 1, 2, 3]) evalFeat((r) => r.x + w * r.value, 'adapt+val*' + w);
