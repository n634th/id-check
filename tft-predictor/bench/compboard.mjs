// Rebuilds a comp's late-game board from stats-site data (core units and core items).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const set = JSON.parse(readFileSync(join(root, 'data/set18.json'), 'utf8'));

const AD_ITEMS = new Set(['InfinityEdge', 'Deathblade', 'GiantSlayer', 'LastWhisper', 'RedBuff', 'Bloodthirster', 'HandOfJustice', 'KrakensFury', 'StrikersFlail', 'SteraksGage', 'TitansResolve', 'EdgeOfNight']);
const AP_ITEMS = new Set(['JeweledGauntlet', 'RabadonsDeathcap', 'ArchangelsStaff', 'SpearOfShojin', 'BlueBuff', 'NashorsTooth', 'VoidStaff', 'Morellonomicon', 'HextechGunblade', 'GuinsoosRageblade']);

// Traits whose in-fight effect the engine does not model yet (plants, mounts, blessings, summons).
export const UNMODELLED_TRAITS = ['Elderwood', 'Sprykin', 'Primal', 'Summoner', 'Coven'];

// Build a late-game board for a comp: up to 9 units, items on carries.
// Star levels are not in the data, so they follow how comps are usually played: if the comp's named
// carry costs 1-3 gold it is a "reroll" comp (the carry and up to two other cheap units 3-star,
// 4-costs 1-star); otherwise 1-4 costs are 2-star. 5-costs are always 1-star.
export async function compBoard(comp, team) {
  const { autoPosition } = await import('../src/boards.js');
  const { mulberry32 } = await import('../src/sim.js');
  const ids = comp.core_units.filter((id) => set.units[id]).slice(0, 9);
  const def = (u) => set.units[u.id];
  const named = (comp.name.match(/DA_[A-Za-z0-9_]+/g) || []).filter((id) => set.units[id] && ids.includes(id));
  const key = named.length ? named[named.length - 1] : null;
  const reroll = key && set.units[key].cost <= 3;
  const units = ids.map((id) => ({ id, star: set.units[id].cost >= 5 ? 1 : 2, items: [] }));
  if (reroll) {
    const keyCost = set.units[key].cost;
    let extra = 0;
    for (const u of units) {
      if (u.id === key) u.star = 3;
      else if (def(u).cost <= keyCost && extra < 2) {
        u.star = 3;
        extra++;
      } else if (def(u).cost === 4) u.star = 1;
    }
  }
  const front = (u) => def(u).stats.range <= 1 || def(u).role === 'tank';
  // the named carry takes items first, then the most expensive units
  const byValue = (a, b) => (b.id === key) - (a.id === key) || def(b).cost - def(a).cost;
  const adCarries = units.filter((u) => (!front(u) || u.id === key) && def(u).style === 'attack').sort(byValue);
  const apCarries = units.filter((u) => (!front(u) || u.id === key) && def(u).style === 'magic').sort(byValue);
  const tanks = units.filter((u) => front(u) && u.id !== key).sort(byValue);
  const items = comp.core_items.map((i) => i.replace(/^DA_/, '')).filter((i) => set.items[i] && !set.items[i].component);
  for (const it of items) {
    const pool = AD_ITEMS.has(it) ? [...adCarries, ...apCarries, ...tanks] : AP_ITEMS.has(it) ? [...apCarries, ...adCarries, ...tanks] : [...tanks, ...adCarries, ...apCarries];
    const holder = pool.find((u) => u.items.length < 3 && !u.items.includes(it));
    if (holder) holder.items.push(it);
  }
  return autoPosition(set, team, units, mulberry32(7));
}

