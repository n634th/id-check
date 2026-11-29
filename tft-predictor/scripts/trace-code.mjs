// Loads a board code (same format as the page) and prints where one unit walks and whom it targets.
import { readFileSync } from 'node:fs';
import { createFight, step } from '../src/sim.js';
import { placeForTeam, hexOf, DIST } from '../src/hex.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
const byName = Object.fromEntries(Object.values(set.units).map((u) => [norm(u.name), u.id]));
const itemBy = {};
for (const it of Object.values(set.items)) itemBy[norm(it.name)] = it.id;
export function parseCode(code) {
  const boards = [[], []];
  for (const line of code.split('\n')) {
    const m = line.match(/^(you|enemy):\s*(.*)$/i);
    if (!m) continue;
    const team = /you/i.test(m[1]) ? 0 : 1;
    for (const raw of m[2].split(';').map((x) => x.trim()).filter(Boolean)) {
      const u = raw.match(/^(.+?)\s+([123])\*\s*@(\d),(\d)\s*(?:\[(.*)\])?$/);
      boards[team].push({ id: byName[norm(u[1])], star: +u[2], hex: placeForTeam(team, +u[3], +u[4]), items: (u[5] || '').split(',').map((x) => itemBy[norm(x)]).filter(Boolean) });
    }
  }
  return boards;
}
const code = readFileSync(0, 'utf8');
const [A, B] = parseCode(code);
const who = process.argv[2] || 'Rengar';
const all = [...A.map((u) => ({ ...u, team: 0 })), ...B.map((u) => ({ ...u, team: 1 }))];
const names = all.map((u) => (u.team === 0 ? 'your ' : 'enemy ') + set.units[u.id].name);
const idx = all.findIndex((u) => set.units[u.id].name === who && u.team === Number(process.argv[3] ?? 1));
const fmt = (h) => { const x = hexOf(h); return `(${x.row},${x.col})`; };
console.log(all.map((u, i) => `${names[i]}${fmt(u.hex)}`).join('  '));
for (let seed = 1; seed <= 8; seed++) {
  const F = createFight(set, A, B, seed);
  const path = [fmt(F.units[idx].hex)];
  const targets = [];
  while (F.t < 4) {
    step(F);
    const u = F.units[idx];
    if (!u.alive) break;
    const h = fmt(u.hex);
    if (path[path.length - 1] !== h) path.push(h);
    const tn = u.target ? names[u.target.uid] ?? 'summon' : '-';
    if (targets[targets.length - 1] !== tn) targets.push(tn);
  }
  console.log(`seed ${seed}: path ${path.join(' ')} | targets ${targets.join(' > ')}`);
}
