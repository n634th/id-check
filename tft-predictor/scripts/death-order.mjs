// For a board code: average death time of each unit, how often each dies last on the losing side, fight length.
import { readFileSync } from 'node:fs';
import { simulate, SIM_RULES } from '../src/sim.js';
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
if (process.argv[2]) SIM_RULES.hexMoveTime = Number(process.argv[2]);
const N = 200;
const deathT = {}, lastCount = {}, dmg = {};
let time = 0, lost = 0;
for (let s = 1; s <= N; s++) {
  const r = simulate(set, boards[0], boards[1], s * 7919, { record: true });
  time += r.time;
  if (r.winner === 1) lost++;
  const mine = r.units.filter((u) => u.team === 0 && !u.summon);
  for (const u of r.units) if (u.team === 0 && !u.summon) dmg[u.name + u.uid] = (dmg[u.name + u.uid] || 0) + u.dmgDealt;
  const deaths = r.events.filter((e) => e.type === 'death' && r.units[e.uid].team === 0 && !r.units[e.uid].summon);
  for (const e of deaths) { const k = r.units[e.uid].name + e.uid; (deathT[k] ||= []).push(e.t); }
  if (deaths.length === mine.length) { const k = r.units[deaths[deaths.length - 1].uid].name + deaths[deaths.length - 1].uid; lastCount[k] = (lastCount[k] || 0) + 1; }
}
console.log(`move ${SIM_RULES.hexMoveTime}s/hex: lost ${lost}/${N}, average fight ${(time / N).toFixed(1)} s`);
for (const [k, ts] of Object.entries(deathT)) console.log(`  ${k.padEnd(12)} dies at ${(ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(1)} s on average; dies last ${(((lastCount[k] || 0) / N) * 100).toFixed(0)}%; damage ${Math.round(dmg[k] / N)}`);
