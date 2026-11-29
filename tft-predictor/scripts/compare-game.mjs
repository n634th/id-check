// Replays a board code many times and reports per-unit damage, survival and end Health, to compare with a real game.
//   printf "You: ...\nEnemy: ...\n" | node scripts/compare-game.mjs [runs]
import { readFileSync } from 'node:fs';
import { simulate } from '../src/sim.js';
import { eventFight } from '../src/model.js';
import { placeForTeam } from '../src/hex.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
const byName = Object.fromEntries(Object.values(set.units).map((u) => [norm(u.name), u.id]));
const itemBy = {};
for (const it of Object.values(set.items)) itemBy[norm(it.name)] = it.id;
const boards = [[], []];
for (const line of readFileSync(0, 'utf8').split('\n')) {
  const m = line.match(/^(you|enemy):\s*(.*)$/i);
  if (!m) continue;
  const team = /you/i.test(m[1]) ? 0 : 1;
  for (const raw of m[2].split(';').map((x) => x.trim()).filter(Boolean)) {
    const u = raw.match(/^(.+?)\s+([123])\*\s*@(\d),(\d)\s*(?:\[(.*)\])?$/);
    boards[team].push({ id: byName[norm(u[1])], star: +u[2], hex: placeForTeam(team, +u[3], +u[4]), items: (u[5] || '').split(',').map((x) => itemBy[norm(x)]).filter(Boolean) });
  }
}
const N = Number(process.argv[2] || 200);
const n = boards[0].length + boards[1].length;
const acc = Array.from({ length: n }, () => ({ dmg: 0, alive: 0, hpEnd: 0, casts: 0, healed: 0, taken: 0 }));
let winA = 0, winB = 0, time = 0;
let names = null;
for (let s = 1; s <= N; s++) {
  const r = simulate(set, boards[0], boards[1], s * 7919);
  names = r.units.map((u) => `${u.team === 0 ? 'your' : 'enemy'} ${u.name}`);
  if (r.winner === 0) winA++; else if (r.winner === 1) winB++;
  time += r.time;
  for (let i = 0; i < n; i++) {
    const u = r.units[i];
    acc[i].dmg += u.dmgDealt; acc[i].alive += u.alive ? 1 : 0; acc[i].hpEnd += u.alive ? u.hp / u.maxHp : 0; acc[i].casts += u.casts; acc[i].healed += u.healed; acc[i].taken += u.dmgTaken;
  }
}
console.log(`simulator x${N}: you win ${(winA / N * 100).toFixed(0)}%, enemy wins ${(winB / N * 100).toFixed(0)}%, average fight ${(time / N).toFixed(1)} s`);
for (let i = 0; i < n; i++) console.log(`  ${names[i].padEnd(16)} damage ${String(Math.round(acc[i].dmg / N)).padStart(5)}  survives ${(acc[i].alive / N * 100).toFixed(0).padStart(3)}%  health left when alive ${acc[i].alive ? (acc[i].hpEnd / acc[i].alive * 100).toFixed(0) + '%' : '-'}  casts ${(acc[i].casts / N).toFixed(1)}  healed ${Math.round(acc[i].healed / N)}  taken ${Math.round(acc[i].taken / N)}`);
const e = eventFight(set, boards[0], boards[1]);
console.log(`event equations: winner ${e.winner === 0 ? 'you' : e.winner === 1 ? 'enemy' : 'none'}, ${e.time.toFixed(1)} s`);
for (const u of e.units) if (!u.summon) console.log(`  ${(u.team === 0 ? 'your ' : 'enemy ') + u.name}`.padEnd(18) + ` damage ${Math.round(u.dmgDealt)} ${u.alive ? 'alive ' + Math.round(u.hp / u.maxHp * 100) + '%' : 'dead'} casts ${u.casts}`);
