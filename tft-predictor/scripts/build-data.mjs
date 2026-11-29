// Builds data/set18.json from the raw community data snapshots in data/raw/.
// Sources (all mirrors of Riot game data via Community Dragon, Set 18, patch ~18.6):
//   toofxd-calculator.json   unit stats, star multipliers, resolved ability numbers, item stats
//   khang-set18.json         unit roles (Tank/Fighter/Caster/...) and traits
//   jsw-traits-16.20.1.json  trait names and descriptions
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const raw = (f) => JSON.parse(readFileSync(join(root, 'data/raw', f), 'utf8'));

const calc = raw('toofxd-calculator.json');
const khang = raw('khang-set18.json');
const jswTraits = raw('jsw-traits-16.20.1.json');
const jswChamps = raw('jsw-champions-16.20.1.json');

const roleById = Object.fromEntries(khang.champions.map((c) => [c.id, c.role]));
const traitsById = Object.fromEntries(khang.champions.map((c) => [c.id, c.traits]));
const traitNameById = Object.fromEntries(Object.entries(jswTraits).map(([id, t]) => [id, t.name]));

const ROLE_WORDS = ['Tank', 'Fighter', 'Assassin', 'Marksman', 'Caster', 'Specialist'];
function parseRole(roleText, name) {
  if (roleText) {
    const word = ROLE_WORDS.find((w) => roleText.includes(w));
    const style = roleText.startsWith('Magic') ? 'magic' : 'attack';
    if (word) return { role: word.toLowerCase(), style };
  }
  if (name.startsWith('Lux')) return { role: 'caster', style: 'magic' };
  return { role: 'fighter', style: 'attack' };
}

const units = {};
for (const u of Object.values(calc.units)) {
  if (!u.cost) continue; // summons and plants
  const id = u.cdId;
  if (id.startsWith('DA_Lux18_') && id !== 'DA_Lux18_Base') continue; // Lux variants share one kit
  if (id.startsWith('DA_18_Lux_')) continue;
  const s = u.stats;
  const jsw = jswChamps[id]?.stats ?? {};
  const { role, style } = parseRole(roleById[id], u.name);
  units[id] = {
    id,
    name: u.name,
    cost: u.cost,
    role,
    style,
    traits: traitsById[id] ?? (u.traits || []),
    stats: {
      hp: s.hp,
      ad: s.ad || jsw.damage || 45, // Kayle has no AD in the data; 45 is an assumption
      as: s.as,
      armor: s.armor,
      mr: s.mr,
      range: s.range,
      mana: s.mana,
      startMana: s.initialMana ?? 0,
      critChance: s.critChance ?? 0.25,
      critMult: s.critMultiplier ?? 1.4,
    },
    abilityName: u.ability?.name ?? '',
    abilityText: (u.ability?.desc ?? '').replace(/%i:scale(\w+)%/g, '[$1]').replace(/<[^>]+>/g, ''),
  };
}

const items = {};
for (const [key, it] of Object.entries(calc.items)) {
  const tags = it.tags || [];
  const emblem = tags.includes('CraftableEmblem') || tags.includes('Emblem');
  if (!tags.includes('Craftable') && !tags.includes('Component') && !emblem) continue;
  if (key.includes('Augment')) continue; // augment-only copies of an emblem
  const fx = Object.fromEntries(Object.entries(it.allEffects || {}).filter(([k]) => !k.startsWith('{')));
  const id = key.replace(/^DA_/, '');
  items[id] = { id, name: it.name, component: tags.includes('Component'), effects: fx };
  // an emblem gives its holder the trait (Set 18 emblems give no other stats)
  if (emblem) items[id].emblem = it.name.replace(/ Emblem$/, '');
}

const traits = {};
for (const [id, t] of Object.entries(jswTraits)) {
  traits[t.name] = {
    id,
    name: t.name,
    breakpoints: (t.effects || []).map((e) => e.minUnits).filter((n) => n != null),
    text: t.description.replace(/<[^>]+>/g, ' ').replace(/%i:scale(\w+)%/g, '[$1]').replace(/\s+/g, ' ').trim(),
  };
}

const out = {
  set: 18,
  setName: 'Enchanted Wilds',
  patch: '18.6 (Community Dragon 16.20–16.23)',
  starMult: { hp: [1, 1.8, 3.24], ad: [1, 1.8, 3.24] },
  units,
  items,
  traits,
};
writeFileSync(join(root, 'data/set18.json'), JSON.stringify(out, null, 1));
console.log(`units ${Object.keys(units).length}, items ${Object.keys(items).length}, traits ${Object.keys(traits).length}`);
