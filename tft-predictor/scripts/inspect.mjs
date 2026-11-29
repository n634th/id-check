import { readFileSync } from 'node:fs';
import { simulateMany } from '../src/sim.js';
import { eventFight } from '../src/model.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const { results } = JSON.parse(readFileSync(new URL('../bench/out/validation.json', import.meta.url)));
for (const seed of process.argv.slice(2).map(Number)) {
  const r = results.find((x) => x.seed === seed);
  const [A, B] = r.boards;
  const m = simulateMany(set, A, B, 200);
  const e = eventFight(set, A, B);
  console.log(`== seed ${seed}: sim winA ${m.winA.toFixed(2)} time ${m.avgTime.toFixed(1)} | event winner ${e.winner} margin ${e.margin.toFixed(2)} time ${e.time.toFixed(1)}`);
  const all = [...A.map((u) => ({ ...u, team: 0 })), ...B.map((u) => ({ ...u, team: 1 }))];
  all.forEach((u, i) => {
    const eu = e.units[i];
    console.log(`  ${u.team} ${set.units[u.id].name.padEnd(13)} ${u.star}* [${u.items.join(',')}] sim dmg ${Math.round(m.unitDamage[i]).toString().padStart(6)} surv ${m.unitSurvival[i].toFixed(2)} casts ${m.unitCasts[i].toFixed(1)} | ev dmg ${Math.round(eu.dmgDealt).toString().padStart(6)} ${eu.alive ? 'alive' : 'dead'} casts ${eu.casts}`);
  });
}
