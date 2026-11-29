import { readFileSync } from 'node:fs';
import { simulateMany } from '../src/sim.js';
import { eventFight } from '../src/model.js';
import { placeForTeam } from '../src/hex.js';
import { randomBoard } from '../src/boards.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const enemy = [
  { id: 'DA_Fiddlesticks18', star: 2, items: ['WarmogsArmor'], hex: placeForTeam(1, 3, 3) },
  { id: 'DA_18_Hecarim', star: 2, items: ['DragonsClaw'], hex: placeForTeam(1, 3, 4) },
  { id: 'DA_18_Veigar', star: 2, items: [], hex: placeForTeam(1, 0, 3) },
];
for (const id of ['DA_18_Xayah', 'DA_18_Soraka', 'DA_18_RekSai']) {
  const u = set.units[id]; const front = u.stats.range <= 1 || u.role === 'tank';
  const mine = [{ id, star: 2, items: [], hex: front ? placeForTeam(0, 3, 3) : placeForTeam(0, 0, 3) }, { id: 'DA_18_Leona', star: 2, items: ['WarmogsArmor'], hex: front ? placeForTeam(0, 3, 4) : placeForTeam(0, 3, 3) }];
  const s = simulateMany(set, mine, enemy, 60, 1); const e = eventFight(set, mine, enemy, { record: true });
  console.log(u.name, 'sim time', s.avgTime.toFixed(1), 'event time', e.time.toFixed(1), '| enemy dmg sim', s.unitDamage.slice(2).map(Math.round).join('/'), 'event', e.units.slice(2, 5).map((x) => Math.round(x.dmgDealt)).join('/'), '| deaths', e.events.filter((x) => x.type === 'death').map((x) => x.t.toFixed(1) + ':' + x.uid).join(' '));
}
// random boards: average fight length
let ds = 0, de = 0, n = 0;
for (let s = 1; s <= 40; s++) { const a = randomBoard(set, 0, s * 7 + 1).board, b = randomBoard(set, 1, s * 7 + 2).board; ds += simulateMany(set, a, b, 30, s).avgTime; de += eventFight(set, a, b).time; n++; }
console.log('random boards avg fight length: sim', (ds / n).toFixed(2), 'event', (de / n).toFixed(2));
