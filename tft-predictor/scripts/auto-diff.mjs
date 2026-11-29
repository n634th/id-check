import { readFileSync } from 'node:fs';
import { eventFight } from '../src/model.js';
import { setAbilityOverride, ABILITIES } from '../src/abilities18.js';
import { draftAll } from '../src/draft-abilities.js';
import { placeForTeam } from '../src/hex.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const drafts = draftAll(set);
const enemy = [
  { id: 'DA_Fiddlesticks18', star: 2, items: ['WarmogsArmor'], hex: placeForTeam(1, 3, 3) },
  { id: 'DA_18_Hecarim', star: 2, items: ['DragonsClaw'], hex: placeForTeam(1, 3, 4) },
  { id: 'DA_18_Veigar', star: 2, items: [], hex: placeForTeam(1, 0, 3) },
];
const rows = [];
for (const u of Object.values(set.units)) {
  const front = u.stats.range <= 1 || u.role === 'tank';
  const mine = [{ id: u.id, star: 2, items: [], hex: front ? placeForTeam(0, 3, 3) : placeForTeam(0, 0, 3) }, { id: u.id === 'DA_18_Leona' ? 'DA_18_Shen' : 'DA_18_Leona', star: 2, items: ['WarmogsArmor'], hex: front ? placeForTeam(0, 3, 4) : placeForTeam(0, 3, 3) }];
  // only this champion uses its draft; the rest of the board keeps hand-written spells
  const one = { [u.id]: drafts[u.id] };
  const hand = eventFight(set, mine, enemy);
  setAbilityOverride(one);
  const auto = eventFight(set, mine, enemy);
  setAbilityOverride(null);
  rows.push({ name: u.name, id: u.id, hand: Math.round(hand.units[0].dmgDealt), auto: Math.round(auto.units[0].dmgDealt), dm: (auto.margin - hand.margin).toFixed(2), unread: drafts[u.id].unread.length });
}
rows.sort((a, b) => Math.abs(b.dm) - Math.abs(a.dm));
for (const r of rows.slice(0, 18)) console.log(r.name.padEnd(13), 'hand', String(r.hand).padStart(5), 'auto', String(r.auto).padStart(5), 'margin change', r.dm, 'unread', r.unread, JSON.stringify(drafts[r.id].steps).slice(0, 150));
