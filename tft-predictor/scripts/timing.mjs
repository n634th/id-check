import { readFileSync } from 'node:fs';
import { simulate } from '../src/sim.js';
import { eventFight } from '../src/model.js';
import { hexIndex } from '../src/hex.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
function firstCasts(A, B) {
  const names = [...A, ...B].map((u) => set.units[u.id].name);
  const acc = {};
  for (let s = 1; s <= 50; s++) {
    const r = simulate(set, A, B, s, { record: true });
    const seen = new Set();
    for (const e of r.events) if (e.type === 'cast' && !seen.has(e.uid)) { seen.add(e.uid); (acc[e.uid] ||= []).push(e.t); }
  }
  const ev = eventFight(set, A, B, { record: true });
  const seen = new Set(); const evt = {};
  for (const e of ev.events) if (e.type === 'cast' && !seen.has(e.uid)) { seen.add(e.uid); evt[e.uid] = e.t; }
  for (const [uid, ts] of Object.entries(acc)) console.log(names[uid].padEnd(10), 'sim first cast', (ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(2), ' event', evt[uid]?.toFixed(2));
}
console.log('-- melee vs melee, adjacent');
firstCasts([{ id: 'DA_18_RekSai', star: 2, items: [], hex: hexIndex(4, 3) }], [{ id: 'DA_18_Leona', star: 2, items: [], hex: hexIndex(3, 3) }]);
console.log('-- ranged vs ranged far');
firstCasts([{ id: 'DA_18_Varus', star: 2, items: [], hex: hexIndex(7, 3) }], [{ id: 'DA_18_Ashe', star: 1, items: [], hex: hexIndex(0, 3) }]);
console.log('-- melee walking');
firstCasts([{ id: 'DA_18_Camille', star: 2, items: [], hex: hexIndex(7, 3) }], [{ id: 'DA_18_Ornn', star: 2, items: [], hex: hexIndex(0, 3) }]);
