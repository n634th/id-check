import { readFileSync } from 'node:fs';
import { createFight, step, SIM_RULES } from '../src/sim.js';
import { eventFight } from '../src/model.js';
import { placeForTeam } from '../src/hex.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const T = Number(process.argv[3] || 12);
const id = process.argv[2] || 'DA_18_Xayah';
const mine = [{ id, star: 2, items: [], hex: placeForTeam(0, 0, 3) }];
const enemy = [{ id: 'DA_18_Leona', star: 3, items: ['WarmogsArmor', 'DragonsClaw', 'BrambleVest'], hex: placeForTeam(1, 0, 3) }];
let tot = 0, casts = 0, att = 0; const N = 60;
for (let s = 1; s <= N; s++) { const F = createFight(set, mine, enemy, s * 31); while (F.t < T - 1e-9) step(F); tot += F.units[0].dmgDealt; casts += F.units[0].casts; att += F.units[0].attacks; }
const old = SIM_RULES.maxTime; SIM_RULES.maxTime = T;
const e = eventFight(set, mine, enemy, { record: true });
SIM_RULES.maxTime = old;
console.log(id, `first ${T}s: sim dmg ${(tot / N).toFixed(0)} casts ${(casts / N).toFixed(2)} attacks ${(att / N).toFixed(1)} | event dmg ${e.units[0].dmgDealt.toFixed(0)} casts ${e.units[0].casts} time ${e.time.toFixed(2)}`);
console.log('event casts at', e.events.filter((x) => x.type === 'cast' && x.uid === 0).map((x) => x.t.toFixed(2)).join(' '));
const F = createFight(set, mine, enemy, 31, { record: true }); while (F.t < T - 1e-9) step(F);
console.log('sim casts at  ', F.events.filter((x) => x.type === 'cast' && x.uid === 0).map((x) => x.t.toFixed(2)).join(' '), 'attacks', F.units[0].attacks);
