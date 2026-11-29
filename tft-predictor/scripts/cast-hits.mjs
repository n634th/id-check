// Which enemies each of one unit's spell casts hits, and whether it crits, on a board code.
//   printf "You: ...\nEnemy: ...\n" | node scripts/cast-hits.mjs LeBlanc 0
import { readFileSync } from 'node:fs';
import { createFight, step } from '../src/sim.js';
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
const who = process.argv[2] || 'LeBlanc';
const team = Number(process.argv[3] ?? 0);
const patterns = {};
for (let seed = 1; seed <= 100; seed++) {
  const F = createFight(set, boards[0], boards[1], seed * 7919);
  const me = F.units.find((u) => u.name === who && u.team === team);
  let hits = [];
  F.onDamage = (src, tgt, post, kind, crit) => { if (src === me && kind === 'ability') hits.push(`${tgt.name}${crit ? ' (crit)' : ''}${!tgt.alive || tgt.hp <= 0 ? ' KILLED' : ''}`); };
  const casts = [];
  let last = 0;
  while (F.t < 45 && F.units.some((u) => u.alive && u.team === 0) && F.units.some((u) => u.alive && u.team === 1)) {
    hits = [];
    step(F);
    if (me.casts > last) { last = me.casts; casts.push(`${F.t.toFixed(1)}s: ${hits.join(', ')}`); }
  }
  const key = casts.map((c) => c.replace(/^[\d.]+s: /, '')).join('  |  ');
  const lil = F.units.find((u) => u.name === 'Lillia');
  (patterns[key] ||= []).push({ text: casts.join('  |  '), end: F.t, lilliaDead: !lil.alive });
}
for (const [k, v] of Object.entries(patterns).sort((a, b) => b[1].length - a[1].length).slice(0, 8)) {
  const avgEnd = v.reduce((s, x) => s + x.end, 0) / v.length;
  console.log(`${v.length}% of fights (fight ends ${avgEnd.toFixed(1)} s): ${v[0].text}`);
}
