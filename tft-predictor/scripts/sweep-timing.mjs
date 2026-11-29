// Tries different timing rules on the recorded fight and ranks them by how well they match it.
import { simulate, SIM_RULES } from '../src/sim.js';
import { readFileSync } from 'node:fs';
import { placeForTeam } from '../src/hex.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const H = (t, r, c) => placeForTeam(t, r, c);
const A = [{ id: 'DA_18_LeBlanc', star: 2, items: ['JeweledGauntlet'], hex: H(0, 0, 0) }, { id: 'DA_Karma18', star: 1, items: [], hex: H(0, 0, 1) }, { id: 'DA_18_Sejuani', star: 1, items: [], hex: H(0, 3, 3) }, { id: 'DA_18_Sejuani', star: 1, items: [], hex: H(0, 3, 2) }];
const B = [{ id: 'DA_18_Varus', star: 2, items: [], hex: H(1, 0, 0) }, { id: 'DA_18_Xayah', star: 1, items: [], hex: H(1, 0, 1) }, { id: 'DA_18_Rengar', star: 1, items: ['GuinsoosRageblade', 'Component_RecurveBow'], hex: H(1, 1, 0) }, { id: 'DA_18_Lillia', star: 1, items: [], hex: H(1, 3, 3) }, { id: 'DA_18_Ornn', star: 1, items: [], hex: H(1, 2, 2) }];
const GAME = { time: 16.75, leb: 1563, kar: 526 };
const base = { ...SIM_RULES };
function run(rules, N = 120) {
  Object.assign(SIM_RULES, base, rules);
  let time = 0, leb = 0, kar = 0, lebLast = 0, lilCast = 0;
  for (let s = 1; s <= N; s++) {
    const r = simulate(set, A, B, s * 7919, { record: true });
    time += r.time;
    leb += r.units[0].dmgDealt;
    kar += r.units[1].dmgDealt;
    lilCast += r.units.find((u) => u.name === 'Lillia').casts;
    const d = r.events.filter((e) => e.type === 'death' && r.units[e.uid].team === 0);
    if (d.length && d[d.length - 1].uid === 0) lebLast++;
  }
  Object.assign(SIM_RULES, base);
  const res = { time: time / N, leb: leb / N, kar: kar / N, lebLast: lebLast / N, lilCast: lilCast / N };
  // error: fight length in seconds, damage in relative terms
  res.err = Math.abs(res.time - GAME.time) / 1 + Math.abs(res.leb - GAME.leb) / GAME.leb * 4 + Math.abs(res.kar - GAME.kar) / GAME.kar * 4 + (1 - res.lebLast) * 2;
  return res;
}
const variants = [];
for (const hexMoveTime of [0.33, 0.45, 0.6, 0.75])
  for (const castTimeScale of [1, 1.5, 2])
    for (const startDelay of [0, 0.5, 1, 1.5])
      for (const windup of [[0.15, 0.4], [0.5, 1.0], [1, 1]])
        variants.push({ hexMoveTime, castTimeScale, startDelay, attackWindup: windup });
const out = [];
for (const v of variants) out.push({ v, r: run(v, 60) });
out.sort((a, b) => a.r.err - b.r.err);
console.log(`game: ${GAME.time} s, LeBlanc ${GAME.leb}, Karma ${GAME.kar}, LeBlanc last, Lillia doesn't cast`);
const fmt = ({ v, r }) => `walk ${v.hexMoveTime}s/hex, casts x${v.castTimeScale}, start pause ${v.startDelay}s, 1st attack after ${v.attackWindup.join('-')} of an interval -> ${r.time.toFixed(1)} s, LeBlanc ${Math.round(r.leb)}, Karma ${Math.round(r.kar)}, LeBlanc last ${Math.round(r.lebLast * 100)}%, Lillia casts ${r.lilCast.toFixed(1)}`;
console.log('current rules:', fmt({ v: { hexMoveTime: 0.45, castTimeScale: 1, startDelay: 0, attackWindup: [0.15, 0.4] }, r: run({}, 60) }));
for (const o of out.slice(0, 12)) console.log(fmt(o));
