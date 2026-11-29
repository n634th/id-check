// Replays a board code and draws the board every few seconds as text.
import { readFileSync } from 'node:fs';
import { createFight, step } from '../src/sim.js';
import { placeForTeam, hexOf } from '../src/hex.js';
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
const seed = Number(process.argv[2] || 1);
const F = createFight(set, boards[0], boards[1], seed, { record: true });
const label = (u) => (u.team === 0 ? u.name.slice(0, 3).toLowerCase() : u.name.slice(0, 3).toUpperCase()) + (u.name === 'Sejuani' ? u.uid : '');
function draw() {
  const grid = Array.from({ length: 8 }, () => Array(7).fill(' .  '));
  for (const u of F.units) if (u.alive) { const h = hexOf(u.hex); grid[h.row][h.col] = label(u).padEnd(4).slice(0, 4); }
  return grid.map((r, i) => (i & 1 ? '  ' : '') + r.join(' ')).join('\n');
}
const marks = [0.05, 1, 2, 3, 4, 6, 8, 10];
let mi = 0;
let lastEv = 0;
while (F.t < 30 && F.units.some((u) => u.alive && u.team === 0) && F.units.some((u) => u.alive && u.team === 1)) {
  step(F);
  if (mi < marks.length && F.t >= marks[mi] - 1e-9) {
    const evs = F.events.slice(lastEv).filter((e) => e.type === 'death').map((e) => `${F.units[e.uid].team === 0 ? 'your' : 'enemy'} ${F.units[e.uid].name} died at ${e.t.toFixed(1)}s`);
    lastEv = F.events.length;
    console.log(`--- t = ${F.t.toFixed(1)} s ${evs.length ? '(' + evs.join(', ') + ')' : ''}\n${draw()}`);
    mi++;
  }
}
console.log(`--- end at ${F.t.toFixed(1)} s; deaths: ${F.events.filter((e) => e.type === 'death').map((e) => `${F.units[e.uid].team === 0 ? 'your' : 'enemy'} ${F.units[e.uid].name} ${e.t.toFixed(1)}s`).join(', ')}`);
