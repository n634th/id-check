// Random but realistic boards for testing: unit counts by level, shop odds by level, star levels by
// cost, items on carries and tanks, tanks in front and ranged units behind.
import { placeForTeam } from './hex.js';
import { mulberry32 } from './sim.js';

const COST_ODDS = {
  5: [0.45, 0.33, 0.2, 0.02, 0],
  6: [0.3, 0.4, 0.25, 0.05, 0],
  7: [0.19, 0.3, 0.35, 0.15, 0.01],
  8: [0.18, 0.25, 0.32, 0.22, 0.03],
  9: [0.1, 0.2, 0.25, 0.3, 0.15],
};
const TWO_STAR = { 1: 0.8, 2: 0.7, 3: 0.55, 4: 0.3, 5: 0.08 };
const THREE_STAR = { 1: 0.12, 2: 0.08, 3: 0.03, 4: 0, 5: 0 };

export const ITEM_POOLS = {
  ad: ['InfinityEdge', 'Deathblade', 'GiantSlayer', 'LastWhisper', 'GuinsoosRageblade', 'RedBuff', 'Bloodthirster', 'HandOfJustice', 'KrakensFury', 'StrikersFlail', 'SteraksGage', 'TitansResolve'],
  ap: ['JeweledGauntlet', 'RabadonsDeathcap', 'ArchangelsStaff', 'SpearOfShojin', 'BlueBuff', 'NashorsTooth', 'VoidStaff', 'Morellonomicon', 'HextechGunblade', 'GuinsoosRageblade', 'GiantSlayer'],
  tank: ['WarmogsArmor', 'BrambleVest', 'DragonsClaw', 'GargoyleStoneplate', 'SunfireCape', 'Evenshroud', 'IonicSpark', 'SteadfastHeart', 'ProtectorsVow', 'Crownguard', 'AdaptiveHelm', 'SpiritVisage'],
};

const pick = (rand, arr) => arr[Math.floor(rand() * arr.length)];
function weighted(rand, weights) {
  let r = rand() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

const isFront = (u) => u.stats.range <= 1 || u.role === 'tank';

// Place units on a team's half: melee and tanks in the front two rows, ranged units in the back two.
// Rows here are from the player's own point of view: 0 = back row, 3 = front row.
export function autoPosition(set, team, units, rand = Math.random) {
  const taken = new Set();
  const out = [];
  const rowsFor = (u) => (isFront(set.units[u.id]) ? [3, 2, 1, 0] : set.units[u.id].stats.range <= 2 ? [2, 1, 3, 0] : [0, 1, 2, 3]);
  // tanks first so they get the centre of the front row
  const order = [...units].sort((a, b) => (set.units[a.id].role === 'tank' ? -1 : 0) - (set.units[b.id].role === 'tank' ? -1 : 0));
  for (const u of order) {
    let placed = false;
    for (const row of rowsFor(u)) {
      const cols = [3, 2, 4, 1, 5, 0, 6].filter((c) => !taken.has(row * 7 + c));
      if (!cols.length) continue;
      // a little randomness so boards differ
      const col = rand() < 0.6 ? cols[0] : pick(rand, cols);
      taken.add(row * 7 + col);
      out.push({ ...u, hex: placeForTeam(team, row, col) });
      placed = true;
      break;
    }
    if (!placed) throw new Error('board full');
  }
  return out;
}

export function randomBoard(set, team, seed, level = null) {
  const rand = mulberry32(seed);
  const lvl = level ?? 5 + Math.floor(rand() * 5);
  const byCost = [1, 2, 3, 4, 5].map((c) => Object.values(set.units).filter((u) => u.cost === c));
  const chosen = new Set();
  const units = [];
  while (units.length < lvl) {
    const cost = weighted(rand, COST_ODDS[lvl]) + 1;
    const def = pick(rand, byCost[cost - 1]);
    if (chosen.has(def.id)) continue;
    chosen.add(def.id);
    let star = 1;
    if (rand() < TWO_STAR[cost]) star = 2;
    if (lvl >= 7 && rand() < THREE_STAR[cost]) star = 3;
    units.push({ id: def.id, star, items: [] });
  }
  // items: one main carry (3), one tank (2-3), a few loose ones
  const nItems = Math.round(lvl * 0.9 + rand() * 3);
  const defOf = (u) => set.units[u.id];
  const carries = units.filter((u) => !isFront(defOf(u))).sort((a, b) => defOf(b).cost * b.star - defOf(a).cost * a.star);
  const tanks = units.filter((u) => isFront(defOf(u))).sort((a, b) => defOf(b).cost * b.star - defOf(a).cost * a.star);
  let left = nItems;
  const give = (u, pool, n) => {
    for (let i = 0; i < n && left > 0 && u.items.length < 3; i++) {
      let it = pick(rand, pool);
      if (u.items.includes(it)) it = pick(rand, pool);
      u.items.push(it);
      left--;
    }
  };
  const carry = carries[0] || units[0];
  give(carry, ITEM_POOLS[defOf(carry).style === 'magic' ? 'ap' : 'ad'], 3);
  if (tanks[0]) give(tanks[0], ITEM_POOLS.tank, 3);
  if (carries[1]) give(carries[1], ITEM_POOLS[defOf(carries[1]).style === 'magic' ? 'ap' : 'ad'], 2);
  if (tanks[1]) give(tanks[1], ITEM_POOLS.tank, 1);
  for (const u of units) if (left > 0 && rand() < 0.4) give(u, ITEM_POOLS[isFront(defOf(u)) ? 'tank' : defOf(u).style === 'magic' ? 'ap' : 'ad'], 1);
  return { level: lvl, board: autoPosition(set, team, units, rand) };
}

// Rough "gold on board" value: the baseline any predictor has to beat.
export function boardValue(set, board) {
  return board.reduce((s, u) => s + set.units[u.id].cost * Math.pow(3, u.star - 1) + 2.5 * (u.items?.length || 0), 0);
}
