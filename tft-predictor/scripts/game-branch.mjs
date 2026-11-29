// How often the replays follow the recorded game's story: LeBlanc's 1st cast hits Lillia, Rengar and
// Ornn without critting, her 2nd cast crits and kills Lillia. And how long those fights last.
import { readFileSync } from 'node:fs';
import { createFight, step } from '../src/sim.js';
import { placeForTeam } from '../src/hex.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const H = (t, r, c) => placeForTeam(t, r, c);
const A = [{ id: 'DA_18_LeBlanc', star: 2, items: ['JeweledGauntlet'], hex: H(0, 0, 0) }, { id: 'DA_Karma18', star: 1, items: [], hex: H(0, 0, 1) }, { id: 'DA_18_Sejuani', star: 1, items: [], hex: H(0, 3, 3) }, { id: 'DA_18_Sejuani', star: 1, items: [], hex: H(0, 3, 2) }];
const B = [{ id: 'DA_18_Varus', star: 2, items: [], hex: H(1, 0, 0) }, { id: 'DA_18_Xayah', star: 1, items: [], hex: H(1, 0, 1) }, { id: 'DA_18_Rengar', star: 1, items: ['GuinsoosRageblade', 'Component_RecurveBow'], hex: H(1, 1, 0) }, { id: 'DA_18_Lillia', star: 1, items: [], hex: H(1, 3, 3) }, { id: 'DA_18_Ornn', star: 1, items: [], hex: H(1, 2, 2) }];
const N = 400;
let match = 0, firstNoCrit = 0;
const ends = { match: [], other: [] }, lilT = { match: [], other: [] };
for (let s = 1; s <= N; s++) {
  const F = createFight(set, A, B, s * 104729);
  const lb = F.units[0];
  const lil = F.units.find((u) => u.name === 'Lillia');
  const casts = [];
  let cur = null;
  F.onDamage = (src, tgt, post, kind, crit) => { if (src === lb && kind === 'ability' && cur) cur.push({ name: tgt.name, crit, killed: tgt.hp - post <= 0 }); };
  let last = 0, lilDeath = null;
  while (F.t < 45 && F.units.some((u) => u.alive && u.team === 0) && F.units.some((u) => u.alive && u.team === 1)) {
    cur = [];
    step(F);
    if (lb.casts > last) { last = lb.casts; casts.push(cur); }
    if (!lil.alive && lilDeath == null) lilDeath = F.t;
  }
  const c1 = casts[0] || [];
  const c2 = casts[1] || [];
  const noCrit1 = c1.length && c1.every((h) => !h.crit);
  if (noCrit1) firstNoCrit++;
  const isMatch = noCrit1 && ['Lillia', 'Rengar', 'Ornn'].every((n) => c1.some((h) => h.name === n)) && c2.some((h) => h.name === 'Lillia' && h.crit && h.killed);
  if (isMatch) match++;
  ends[isMatch ? 'match' : 'other'].push(F.t);
  if (lilDeath != null) lilT[isMatch ? 'match' : 'other'].push(lilDeath);
}
const avg = (xs) => (xs.length ? (xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(1) : '-');
console.log(`LeBlanc's 1st cast doesn't crit: ${(firstNoCrit / N * 100).toFixed(0)}% of replays`);
console.log(`replays that follow your game's story exactly: ${(match / N * 100).toFixed(0)}% -> fight lasts ${avg(ends.match)} s, Lillia dies at ${avg(lilT.match)} s`);
console.log(`all other replays: fight lasts ${avg(ends.other)} s, Lillia dies at ${avg(lilT.other)} s`);
