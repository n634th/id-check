import { readFileSync } from 'node:fs';
import { simulateMany } from '../src/sim.js';
import { eventFight, quickScore } from '../src/model.js';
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
let t0 = performance.now();
const e = eventFight(set, A, B);
const te = performance.now() - t0;
console.log('event:', e.winner, 'margin', e.margin.toFixed(3), 'winA', e.winA.toFixed(3), 'time', e.time.toFixed(2), 'pieces', e.pieces, 'ms', te.toFixed(2));
for (const u of e.units) console.log(' ', u.team, u.name.padEnd(12), u.alive ? 'alive' : 'dead ', Math.round(u.hp), 'dmg', Math.round(u.dmgDealt), 'casts', u.casts);
const q = quickScore(set, A, B);
console.log('quick: winA', q.winA.toFixed(3), 'wipeA', q.timeToWipeA.toFixed(1), 'wipeB', q.timeToWipeB.toFixed(1));
const m = simulateMany(set, A, B, 300);
console.log('sim winA', m.winA, 'time', m.avgTime.toFixed(1), m.unitDamage.map(Math.round));
t0 = performance.now(); for (let i = 0; i < 200; i++) eventFight(set, A, B); console.log('event x200 ms', Math.round(performance.now() - t0));
