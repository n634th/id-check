// Per-champion check: each champion (2-star, no items) plus a tank fights the same enemy pair.
// Compares the champion's average damage in 60 simulated fights with the event equations' number.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { simulateMany } from '../src/sim.js';
import { eventFight } from '../src/model.js';
import { placeForTeam } from '../src/hex.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const enemy = [
  { id: 'DA_Fiddlesticks18', star: 2, items: ['WarmogsArmor'], hex: placeForTeam(1, 3, 3) },
  { id: 'DA_18_Hecarim', star: 2, items: ['DragonsClaw'], hex: placeForTeam(1, 3, 4) },
  { id: 'DA_18_Veigar', star: 2, items: [], hex: placeForTeam(1, 0, 3) },
];
const rows = [];
for (const u of Object.values(set.units).sort((a, b) => a.cost - b.cost)) {
  const front = u.stats.range <= 1 || u.role === 'tank';
  const mine = [
    { id: u.id, star: 2, items: [], hex: front ? placeForTeam(0, 3, 3) : placeForTeam(0, 0, 3) },
    { id: 'DA_18_Leona', star: 2, items: ['WarmogsArmor'], hex: front ? placeForTeam(0, 3, 4) : placeForTeam(0, 3, 3) },
  ];
  if (u.id === 'DA_18_Leona') mine[1].id = 'DA_18_Shen';
  const sim = simulateMany(set, mine, enemy, 60, 4242);
  const ev = eventFight(set, mine, enemy);
  const simD = sim.unitDamage[0];
  const evD = ev.units[0].dmgDealt;
  rows.push({ name: u.name, cost: u.cost, sim: Math.round(simD), event: Math.round(evD), ratio: +(evD / Math.max(1, simD)).toFixed(2), simCasts: +sim.unitCasts[0].toFixed(1), evCasts: ev.units[0].casts, simWin: sim.winA, evWin: ev.winner === 0 ? 1 : 0 });
}
rows.sort((a, b) => Math.abs(Math.log(b.ratio || 0.01)) - Math.abs(Math.log(a.ratio || 0.01)));
mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
writeFileSync(new URL('./out/per-champion.json', import.meta.url), JSON.stringify(rows, null, 1));
for (const r of rows) console.log(`${r.name.padEnd(14)} c${r.cost} sim ${String(r.sim).padStart(6)} event ${String(r.event).padStart(6)} ratio ${r.ratio.toFixed(2)} casts ${r.simCasts}/${r.evCasts} win ${r.simWin}/${r.evWin}`);
const within = rows.filter((r) => r.ratio >= 0.85 && r.ratio <= 1.15).length;
console.log(`within 15%: ${within}/${rows.length}`);
