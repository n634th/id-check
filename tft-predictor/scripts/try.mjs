import { readFileSync } from 'node:fs';
import { simulate, simulateMany } from '../src/sim.js';
import { hexIndex } from '../src/hex.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const A = [
  { id: 'DA_18_Leona', star: 2, items: ['WarmogsArmor'], hex: hexIndex(4, 3) },
  { id: 'DA_18_Shen', star: 2, items: [], hex: hexIndex(4, 4) },
  { id: 'DA_18_Xayah', star: 2, items: ['InfinityEdge', 'GuinsoosRageblade'], hex: hexIndex(7, 3) },
  { id: 'DA_18_LeBlanc', star: 2, items: [], hex: hexIndex(7, 5) },
];
const B = [
  { id: 'DA_18_Kobuko', star: 2, items: [], hex: hexIndex(3, 3) },
  { id: 'DA_18_Camille', star: 2, items: ['Bloodthirster'], hex: hexIndex(3, 2) },
  { id: 'DA_18_Varus', star: 2, items: ['Deathblade'], hex: hexIndex(0, 3) },
  { id: 'DA_Karma18', star: 2, items: ['JeweledGauntlet'], hex: hexIndex(0, 1) },
];
const r = simulate(set, A, B, 7, { record: true });
console.log('winner', r.winner, 'time', r.time.toFixed(2), 'surv', r.survivors);
for (const u of r.units) console.log(u.team, u.name.padEnd(14), u.alive ? 'alive' : 'dead ', Math.round(u.hp), '/', Math.round(u.maxHp), 'dmg', Math.round(u.dmgDealt), 'casts', u.casts);
let t0 = performance.now();
const m = simulateMany(set, A, B, 500);
console.log('500 runs in', Math.round(performance.now() - t0), 'ms', m.winA, m.winB, m.draw, m.avgTime.toFixed(1));
