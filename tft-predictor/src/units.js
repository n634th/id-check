// Turns a board description (units, stars, items, hexes) into combat-ready units with final stats.
// Item and trait numbers come from data/set18.json; how each passive works is written out here.
import { abilityFor } from './abilities18.js';

export const ROLE_MANA_PER_ATTACK = { tank: 5, fighter: 10, assassin: 10, marksman: 10, caster: 7, specialist: 0 };
export const ROLE_TARGET_PRIORITY = { tank: 0, fighter: 1, specialist: 2, marksman: 3, caster: 3, assassin: 4 };

// ---------- Items ----------
// Base stats every item gives (from its effect numbers), then the passive it carries.
// AD and AS are percentages of the unit's base value; AP is flat points on top of 100.
function itemStats(item) {
  const e = item.effects;
  const s = {
    hp: e.Health || 0,
    adPct: e.AD || e.AD_NotStatBar || 0,
    ap: e.AP || e.AP_NotStatBar || 0,
    asPct: (e.AS || 0) / 100,
    armor: e.Armor || 0,
    mr: e.MagicResist || 0,
    crit: (e.CritChance || 0) / 100,
    regen: e.ManaRegen || 0,
    amp: e.BonusDamage || 0, // Giant Slayer's DamageAmp only counts against Tanks (see ITEM_PASSIVES)
    omnivamp: e.StatOmnivamp || e.StatOmnivamp_NotStatBar || 0,
    hpPct: (e.BonusPercentHP || 0) + (e.PercentMaxHP || 0),
  };
  return s;
}

// Passive effects by item id. The simulator reads these flags; the equation model reads the same flags.
export const ITEM_PASSIVES = {
  InfinityEdge: { precision: true },
  JeweledGauntlet: { precision: true },
  ProtectorsVow: { startMana: 20, lowHpShield: { pct: 0.4, shieldPct: 0.2, dur: 60, mana: 15 } },
  SpiritVisage: { missingHealPerSec: 0.02, missingHealCap: 250 },
  ThiefsGloves: { extraStats: { adPct: 0.15, ap: 15, asPct: 0.1, hp: 150, armor: 10, mr: 10 } }, // two random items, averaged
  GuinsoosRageblade: { asPerSecond: 0.07 }, // "Gain 7% stacking Attack Speed every second"
  IonicSpark: { auraShred: 0.3, auraR: 2, castPunish: 1.5 },
  SteraksGage: { lowHpShield: { pct: 0.6, shieldPct: 0.4, dur: 4 } },
  DragonsClaw: { regenPctEvery: { pct: 0.025, every: 2 } }, // heal 2.5% max Health every 2 s (plus 6% max Health)
  StrikersFlail: { ampOnCrit: { amp: 0.05, dur: 5, max: 4 } },
  GargoyleStoneplate: { resistPerTargeter: 10 },
  BrambleVest: { attackDR: 0.05, thorns: { amt: 100, every: 2 } },
  SunfireCape: { auraBurn: { pct: 0.01, wound: 0.33, r: 2, every: 2, dur: 10 } },
  HandOfJustice: { hoj: { adPct: 0.15, ap: 15, omnivamp: 0.12 } }, // above 50% Health: AD and AP doubled; below: omnivamp doubled
  EdgeOfNight: { stealthAt: 0.6, stealthHealMissing: 0.2 },
  TitansResolve: { titanStacks: { ad: 0.02, ap: 2, max: 25, ampAtMax: 0.1, ccImmuneAtMax: true } },
  KrakensFury: { adPerAttack: { pct: 0.035, max: 15, asAtMax: 0.15 } },
  Bloodthirster: { lowHpShield: { pct: 0.4, shieldPct: 0.25, dur: 5 } },
  ArchangelsStaff: { apEvery: { ap: 20, every: 5 } },
  SpearOfShojin: { manaPerAttackBonus: 5 },
  Evenshroud: { auraSunder: 0.3, auraR: 2, startResists: { val: 15, dur: 15 } },
  NashorsTooth: { manaPerAttackBonus: 2, manaOnCrit: 2 }, // 2 mana per attack, 4 if it crits
  Morellonomicon: { burnOnDamage: { pct: 0.01, wound: 0.33, dur: 10 } },
  RedBuff: { burnOnDamage: { pct: 0.01, wound: 0.33, dur: 5 }, rangeBonus: 1 },
  Crownguard: { startShieldPct: { pct: 0.25, dur: 8, apAfter: 25 } },
  AdaptiveHelm: { manaMult: 1.15, helm: { frontResist: 30, backAdAp: 0.1 } }, // Tanks/Fighters: +30 resists; others: +10% AD and AP
  BlueBuff: { adApMult: 1.1 }, // 10% more Attack Damage and Ability Power from all sources
  LastWhisper: { sunderOnDamage: { pct: 0.3, dur: 3 } }, // attacks and Abilities
  SteadfastHeart: { steadfast: { above: 0.15, below: 0.05 } },
  Quicksilver: { ccImmuneFor: 18, asPerSecond: 0.03 },
  VoidStaff: { shredOnDamage: { pct: 0.3, dur: 5 } },
  HextechGunblade: {},
  WarmogsArmor: {},
  Deathblade: {},
  RabadonsDeathcap: {},
  GiantSlayer: { vsTankAmp: 0.15 }, // "15% additional Damage Amp against Tanks"
};

export const normalizeItemId = (id) => id.replace(/^DA_/, '').replace(/^TFT\d*_Item_/, '');

// ---------- Traits ----------
// Combat effects of Set 18 traits at each breakpoint. Traits that only matter between fights
// (economy, shops, quests) are listed as `none`; traits we could not model are `skipped`.
export const TRAIT_EFFECTS = {
  Adaptor: { bp: [2, 3, 4], members: (i) => ({ adaptive: [0.25, 0.34, 0.5][i] }) },
  Blossom: { bp: [3, 5, 7, 9, 11], members: (i) => ({ hpPct: 0.1, adPct: [0.11, 0.3, 0.5, 0.55, 1][i], ap: [11, 30, 50, 55, 100][i] }) },
  Brawler: { bp: [2, 4, 6], team: () => ({ hp: 120 }), members: (i) => ({ hpPct: [0.25, 0.4, 0.64][i] }) },
  Caustic: { bp: [1], members: () => ({ caustic: 0.3 }) },
  Defender: { bp: [2, 4, 6], team: () => ({ armor: 12, mr: 12 }), members: (i) => ({ armor: [25, 60, 115][i], mr: [25, 60, 115][i] }) },
  Blackthorn: { bp: [2, 4, 6], team: (i) => ({ hp: [175, 350, 600][i] }) },
  Executioner: { bp: [2, 3, 4], members: (i) => ({ precision: true, crit: 0.15, critBleed: [0, 0.25, 0.34][i] }) },
  Fae: { bp: [2, 4], members: (i) => ({ pixies: [0.04, 0.07][i] }) },
  'Flora Fatalis': { bp: [1, 2], members: (i) => ({ takedownMana: 10, takedownTeamHeal: i >= 1 ? 0.07 : 0 }) },
  Hunter: { bp: [2, 3, 4, 5], members: (i) => ({ adPct: [0.2, 0.3, 0.44, 0.6][i], lockOnAmp: 0.1 }) },
  Inferno: { bp: [2, 5, 7], members: (i) => ({ burnOnDamage: { pct: [0.01, 0.03, 0.04][i], wound: 0.33, dur: 3 } }) },
  Invoker: { bp: [2, 3, 4, 5], team: (i) => ({ regen: [1, 1, 2, 2][i] }), members: (i) => ({ regen: [2, 3, 4, 6][i] }) },
  Lunar: { bp: [2, 3, 4, 5], members: (i) => ({ asPct: 2 * [0.07, 0.12, 0.15, 0.2][i], ap: 2 * [7, 10, 14, 18][i] }), adjacent: (i) => ({ asPct: [0.07, 0.12, 0.15, 0.2][i], ap: [7, 10, 14, 18][i] }) },
  Rapidfire: { bp: [2, 3, 4, 5], team: () => ({ asPct: 0.1 }), members: (i) => ({ asPerAttackStack: { pct: [0.02, 0.04, 0.08, 0.12][i], max: 10 } }) },
  Riftbeast: { bp: [3, 5, 7, 10], members: (i) => (i >= 2 ? { riftGrow: true } : {}) },
  Juggernaut: { bp: [2, 4, 6], team: (i) => ({ dr: [0.04, 0.06, 0.07][i] }), members: (i) => ({ dr: [0.19, 0.32, 0.42][i] }) },
  Ravager: { bp: [2, 4, 6], members: (i) => ({ omnivamp: 0.1, ravager: [0.11, 0.25, 0.4][i] }) },
  Spellweaver: { bp: [2, 4, 6], team: () => ({ ap: 10 }), members: (i) => ({ ap: [10, 30, 55][i], apPerCast: 1 }) },
  Solar: { bp: [3], team: () => ({ startShieldPct: { pct: 0.05, dur: 99 }, magicAmp: 0.07 }) },
  Vanguard: { bp: [2, 4, 6], members: (i) => ({ vanguard: [0.18, 0.3, 0.4][i] }) },
  Thornmaiden: { bp: [1], team: () => ({ dr: 0.05 }) },
  Attuned: { bp: [1], team: () => ({ amp: 0.035, dr: 0.03 }) },
  Monolith: { bp: [1], members: () => ({ resistPerTargeter: 10 }) },
  // No effect inside a single fight, or not modelled:
  Coven: { none: true }, 'Bounty Seeker': { none: true }, 'Emerald Aspect': { none: true }, Greenfather: { none: true },
  Avatar: { none: true }, 'Old Growth': { skipped: true }, Elderwood: { skipped: true }, Primal: { skipped: true },
  Rival: { skipped: true }, Sprykin: { skipped: true }, Summoner: { skipped: true }, 'Apex Predator': { none: true },
  Eclipse: { skipped: true },
};

export function activeTraits(units) {
  const counts = {};
  const seen = new Set();
  for (const u of units) {
    if (seen.has(u.id)) continue;
    seen.add(u.id);
    for (const t of u.traits) counts[t] = (counts[t] || 0) + 1;
  }
  const active = {};
  for (const [name, n] of Object.entries(counts)) {
    const fx = TRAIT_EFFECTS[name];
    if (!fx || !fx.bp) continue;
    let level = -1;
    fx.bp.forEach((b, i) => { if (n >= b) level = i; });
    if (level >= 0) active[name] = { count: n, level };
  }
  return active;
}

function addMods(target, mods) {
  for (const [k, v] of Object.entries(mods)) {
    if (typeof v === 'number') target[k] = (target[k] || 0) + v;
    else if (typeof v === 'boolean') target[k] = target[k] || v;
    else target[k] = v;
  }
}

// ---------- Building a unit ----------
// A unit's traits: its own, plus any trait an emblem it holds gives it.
export function unitTraits(set, spec) {
  const own = set.units[spec.id]?.traits ?? [];
  const extra = (spec.items || []).map((i) => set.items[normalizeItemId(i)]?.emblem).filter((t) => t && !own.includes(t));
  return [...own, ...new Set(extra)];
}

// spec: { id, star (1-3), items: [itemId], hex }
export function buildTeam(set, team, specs) {
  const base = specs.map((s) => {
    const def = set.units[s.id];
    if (!def) throw new Error(`Unknown unit ${s.id}`);
    return { spec: s, def: { ...def, traits: unitTraits(set, s) } };
  });
  const traitView = base.map((b) => ({ id: b.def.id, traits: b.def.traits }));
  const traits = activeTraits(traitView);
  const units = base.map(({ spec, def }, i) => makeUnit(set, team, i, spec, def, traits));
  // Lunar: adjacent allies get the base bonus.
  if (traits.Lunar) {
    const adj = TRAIT_EFFECTS.Lunar.adjacent(traits.Lunar.level);
    for (const u of units) {
      if (u.traits.includes('Lunar')) continue;
      const nearLunar = units.some((o) => o !== u && o.traits.includes('Lunar') && Math.abs(o.hexRow - u.hexRow) <= 1 && hexAdjacent(o.hex, u.hex));
      if (nearLunar) {
        u.asBonus += adj.asPct;
        u.ap += adj.ap;
      }
    }
  }
  return { units, traits };
}

import { DIST } from './hex.js';
const hexAdjacent = (a, b) => DIST[a][b] === 1;

function makeUnit(set, team, idx, spec, def, traits) {
  const star = Math.min(3, Math.max(1, spec.star || 1));
  const si = star - 1;
  const st = def.stats;
  const hpMult = set.starMult.hp[si];
  const adMult = set.starMult.ad[si];

  const mods = { hp: 0, hpPct: 0, adPct: 0, ap: 0, asPct: 0, armor: 0, mr: 0, crit: 0, regen: 0, amp: 0, omnivamp: 0, dr: 0 };
  const flags = {};

  for (const raw of spec.items || []) {
    const id = normalizeItemId(raw);
    const item = set.items[id];
    if (!item) continue;
    addMods(mods, itemStats(item));
    const p = ITEM_PASSIVES[id];
    if (p) {
      if (p.extraStats) addMods(mods, p.extraStats);
      for (const [k, v] of Object.entries(p)) if (k !== 'extraStats') flags[k] = flags[k] && typeof v === 'number' ? flags[k] + v : v;
    }
  }

  const traitMods = {};
  for (const [name, { level }] of Object.entries(traits)) {
    const fx = TRAIT_EFFECTS[name];
    if (fx.team) addMods(traitMods, fx.team(level));
    if (fx.members && def.traits.includes(name)) addMods(traitMods, fx.members(level));
  }
  // Durability from several sources multiplies: 1 - (1-a)(1-b).
  const drTeam = traitMods.dr || 0;
  delete traitMods.dr;
  if (traitMods.adaptive) {
    const v = traitMods.adaptive;
    if (def.style === 'magic') traitMods.ap = (traitMods.ap || 0) + v * 100;
    else traitMods.adPct = (traitMods.adPct || 0) + v;
    delete traitMods.adaptive;
  }
  for (const [k, v] of Object.entries(traitMods)) {
    if (k in mods && typeof v === 'number') mods[k] += v;
    else flags[k] = v;
  }

  if (flags.helm) {
    if (def.role === 'tank' || def.role === 'fighter') {
      mods.armor += flags.helm.frontResist;
      mods.mr += flags.helm.frontResist;
    } else {
      mods.adPct += flags.helm.backAdAp;
      mods.ap += flags.helm.backAdAp * 100;
    }
  }
  const manaMult = flags.manaMult || 1;
  const ability = abilityFor(def.id);
  const baseHp = st.hp * hpMult;
  const maxHp = (baseHp + mods.hp) * (1 + mods.hpPct);
  const baseAd = st.ad * adMult;
  const ad = baseAd * (1 + mods.adPct);
  const role = def.role;
  const drSources = [drTeam].filter((x) => x > 0);

  return {
    id: def.id,
    name: def.name,
    cost: def.cost,
    traits: def.traits,
    role,
    style: def.style,
    team,
    idx,
    star,
    hex: spec.hex,
    hexRow: Math.floor(spec.hex / 7),
    items: (spec.items || []).map(normalizeItemId),
    // stats
    baseHp,
    maxHp,
    baseAd,
    ad,
    ap: 100 + mods.ap,
    baseAs: st.as,
    asBonus: mods.asPct,
    baseArmor: st.armor,
    armor: st.armor + mods.armor,
    baseMr: st.mr,
    mr: st.mr + mods.mr,
    critChance: Math.min(1, (st.critChance ?? 0.25) + mods.crit),
    critMult: st.critMult ?? 1.4,
    amp: mods.amp,
    dr: 1 - drSources.reduce((p, x) => p * (1 - x), 1),
    omnivamp: mods.omnivamp + (role === 'fighter' ? 0.1 : 0) + (ability.omnivamp || 0),
    regen: (mods.regen + (role === 'caster' ? 2 : 0)) * manaMult,
    manaMult,
    range: st.range + (flags.rangeBonus || 0),
    maxMana: st.mana,
    startMana: (st.startMana || 0) + (flags.startMana || 0),
    manaPerAttack: ((ability.manaPerAttack ?? ROLE_MANA_PER_ATTACK[role] ?? 10) + (flags.manaPerAttackBonus || 0)) * manaMult,
    manaPerSecond: ability.manaPerSecond || 0,
    tankMana: role === 'tank',
    priority: ROLE_TARGET_PRIORITY[role] ?? 2,
    precision: !!flags.precision,
    flags,
    ability,
  };
}

// Scale an ability amount for a unit. Amount parts: ad, ap, hp, armor, mr, flat (arrays by star).
export function resolveAmount(u, amt, adNow = u.ad, apNow = u.ap) {
  if (amt == null) return 0;
  if (typeof amt === 'number') return amt;
  if (Array.isArray(amt)) return amt[u.star - 1];
  const si = u.star - 1;
  let v = 0;
  if (amt.ad) v += amt.ad[si] * (adNow / u.baseAd || 1);
  if (amt.ap) v += amt.ap[si] * (apNow / 100);
  if (amt.hp) v += amt.hp[si] * (u.maxHp / u.baseHp);
  if (amt.armor) v += amt.armor[si] * (u.armor / u.baseArmor);
  if (amt.mr) v += amt.mr[si] * (u.mr / u.baseMr);
  if (amt.flat) v += amt.flat[si];
  return v;
}
