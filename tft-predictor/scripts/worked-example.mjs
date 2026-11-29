import { readFileSync } from 'node:fs';
import { buildTeam } from '../src/units.js';
import { unitProfile, critFactor, quickScore, eventFight, predictEvent } from '../src/model.js';
import { simulateMany } from '../src/sim.js';
import { placeForTeam } from '../src/hex.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const A = [{ id: 'DA_18_Xayah', star: 2, items: ['InfinityEdge', 'GuinsoosRageblade'], hex: placeForTeam(0, 0, 3) }, { id: 'DA_18_Shen', star: 2, items: ['WarmogsArmor'], hex: placeForTeam(0, 3, 3) }];
const B = [{ id: 'DA_18_Leona', star: 2, items: ['BrambleVest'], hex: placeForTeam(1, 3, 3) }, { id: 'DA_18_Varus', star: 2, items: ['Deathblade'], hex: placeForTeam(1, 0, 3) }];
const ua = buildTeam(set, 0, A).units, ub = buildTeam(set, 1, B).units;
for (const u of [...ua, ...ub]) {
  const p = unitProfile(u, u.team === 0 ? ub : ua);
  const as = Math.min(5, u.baseAs * (1 + u.asBonus));
  console.log(`${u.name} ${u.star}*: HP ${u.maxHp.toFixed(0)} AD ${u.ad.toFixed(1)} AP ${u.ap} AS ${as.toFixed(3)} armor ${u.armor} MR ${u.mr} crit ${u.critChance} critFactor ${critFactor(u).toFixed(3)} amp ${u.amp} dr ${u.dr} | mana ${u.startMana}/${u.maxMana} per attack ${u.manaPerAttack} regen ${u.regen}`);
  console.log(`   autoDPS raw ${(u.ad * as * critFactor(u) * (1 + u.amp)).toFixed(1)} | profile dps phys ${p.dps.phys.toFixed(1)} magic ${p.dps.magic.toFixed(1)} | EHPphys ${p.ehpPhys.toFixed(0)} EHPmagic ${p.ehpMagic.toFixed(0)} | firstCast ${p.firstCast.toFixed(2)}s cycle ${p.cycle.toFixed(2)}s casts ${p.casts}`);
}
const q = quickScore(set, A, B);
console.log('quick', { dpsA: q.dpsA.toFixed(1), dpsB: q.dpsB.toFixed(1), ehpA: q.ehpA.toFixed(0), ehpB: q.ehpB.toFixed(0), wipeA: q.timeToWipeA.toFixed(2), wipeB: q.timeToWipeB.toFixed(2), score: q.score.toFixed(3), winA: q.winA.toFixed(3) });
const e = eventFight(set, A, B, { record: true });
const names = [...ua, ...ub].map((u) => u.name);
console.log('event', e.winner, 'margin', e.margin.toFixed(3), 'winA', e.winA.toFixed(3), 'time', e.time.toFixed(2), 'pieces', e.pieces);
console.log(e.events.map((x) => `${x.t.toFixed(2)} ${x.type} ${names[x.uid] ?? 'summon'}`).join('\n'));
// HP at each cast/death
for (const ev of e.events) {
  const f = e.frames.find((fr) => fr.t >= ev.t - 1e-9) || e.frames[e.frames.length - 1];
  console.log(ev.t.toFixed(2), ev.type, names[ev.uid], '| HP:', f.u.slice(0, 4).map((x, i) => names[i] + ' ' + x[1] + (x[6] ? '+' + x[6] + 'sh' : '')).join(', '));
}
const pe = predictEvent(set, A, B, 7);
console.log('ensemble winA', pe.winA.toFixed(3), 'margins', pe.margins.map((m) => m.toFixed(3)).join(' '));
const m = simulateMany(set, A, B, 1000);
console.log('sim 1000 runs winA', m.winA, 'draw', m.draw, 'avg time', m.avgTime.toFixed(2));
