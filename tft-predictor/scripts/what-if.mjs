// Tries a few rule changes on one board and compares death order, fight length and damage with a real game.
import { readFileSync } from 'node:fs';
import { simulate, SIM_RULES } from '../src/sim.js';
import { placeForTeam } from '../src/hex.js';
const base = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, '');
const code = readFileSync(0, 'utf8');
function parse(set) {
  const byName = Object.fromEntries(Object.values(set.units).map((u) => [norm(u.name), u.id]));
  const itemBy = {};
  for (const it of Object.values(set.items)) itemBy[norm(it.name)] = it.id;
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
function run(label, set, rules = {}) {
  const saved = { ...SIM_RULES };
  Object.assign(SIM_RULES, rules);
  const [A, B] = parse(set);
  const N = 150;
  let time = 0;
  const last = {}, dmg = {};
  let lilliaCasts = 0;
  const lilliaDeath = [];
  for (let s = 1; s <= N; s++) {
    const r = simulate(set, A, B, s * 7919, { record: true });
    time += r.time;
    for (const u of r.units) if (u.team === 0 && !u.summon) dmg[u.name] = (dmg[u.name] || 0) + u.dmgDealt;
    const lil = r.units.find((u) => u.name === 'Lillia');
    lilliaCasts += lil.casts;
    const ld = r.events.find((e) => e.type === 'death' && e.uid === lil.uid);
    if (ld) lilliaDeath.push(ld.t);
    const d = r.events.filter((e) => e.type === 'death' && r.units[e.uid].team === 0 && !r.units[e.uid].summon);
    if (d.length) { const k = r.units[d[d.length - 1].uid].name; last[k] = (last[k] || 0) + 1; }
  }
  Object.assign(SIM_RULES, saved);
  console.log(`${label.padEnd(44)} fight ${(time / N).toFixed(1)} s | last to die: ${Object.entries(last).map(([k, v]) => `${k} ${Math.round((v / N) * 100)}%`).join(', ')} | LeBlanc dmg ${Math.round(dmg.LeBlanc / N)} | Karma dmg ${Math.round(dmg.Karma / N)} | Lillia casts ${(lilliaCasts / N).toFixed(1)}, dies at ${(lilliaDeath.reduce((a, b) => a + b, 0) / Math.max(1, lilliaDeath.length)).toFixed(1)} s`);
}
console.log('your game: fight 16.5-17 s | last to die: LeBlanc | LeBlanc dmg 1563 | Karma dmg 526 | Lillia dies to LeBlanc\'s 2nd cast');
run('as it is now (1% + 3% of damage taken)', base);
run('tank mana 1% + 5%', base, { tankManaPost: 0.05 });
run('tank mana 1% + 7%', base, { tankManaPost: 0.07 });
run('tank mana 1% + 7%, walking 0.6 s/hex', base, { tankManaPost: 0.07, hexMoveTime: 0.6 });
