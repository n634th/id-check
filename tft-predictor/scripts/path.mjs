// Prints the hexes a unit walks through. Scenario from the user: Rengar in the back-left corner with
// Ornn in front of him; both walk toward the enemy.
import { readFileSync } from 'node:fs';
import { createFight, step } from '../src/sim.js';
import { eventFight } from '../src/model.js';
import { placeForTeam, hexOf } from '../src/hex.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const scenarios = {
  'Ornn right in front': [{ id: 'DA_18_Rengar', star: 2, items: [], hex: placeForTeam(0, 0, 0) }, { id: 'DA_18_Ornn', star: 2, items: [], hex: placeForTeam(0, 1, 0) }],
  'Ornn on the front row': [{ id: 'DA_18_Rengar', star: 2, items: [], hex: placeForTeam(0, 0, 0) }, { id: 'DA_18_Ornn', star: 2, items: [], hex: placeForTeam(0, 3, 0) }],
};
const enemyCentre = [{ id: 'DA_18_Leona', star: 2, items: [], hex: placeForTeam(1, 3, 3) }, { id: 'DA_18_Varus', star: 2, items: [], hex: placeForTeam(1, 0, 3) }];
// enemy straight ahead in the same (left) column
const enemyAhead = [{ id: 'DA_18_Leona', star: 2, items: [], hex: placeForTeam(1, 3, 6) }, { id: 'DA_18_Varus', star: 2, items: [], hex: placeForTeam(1, 0, 6) }];
const fmt = (h) => { const x = hexOf(h); return `(${x.row},${x.col})`; };
for (const [label, enemy] of [['enemy in the centre', enemyCentre], ['enemy straight ahead', enemyAhead]]) for (const [name, mine] of Object.entries(scenarios)) {
  const F = createFight(set, mine, enemy, 3);
  const path = { 0: [fmt(F.units[0].hex)], 1: [fmt(F.units[1].hex)] };
  while (F.t < 4) {
    step(F);
    for (const k of [0, 1]) { const h = fmt(F.units[k].hex); if (path[k][path[k].length - 1] !== h) path[k].push(h); }
  }
  console.log(`${name}, ${label}:\n  Rengar ${path[0].join(' -> ')}\n  Ornn   ${path[1].join(' -> ')}`);
}
