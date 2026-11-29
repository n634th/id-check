// Tick-by-tick fight simulator: the reference ("ground truth") the equations are checked against.
//
// It follows the rules gathered in the research notes: 8x7 hex board, closest-enemy targeting with
// tie-breaks, hex-by-hex movement around other units, role-based mana (Set 15+ rules), armor/MR
// formula 100/(100+resist), multiplicative durability, 25% / 140% crits, overtime from 30 s, a 45 s
// cap that counts as a loss for both sides. Randomness: crits, exact ties in targeting, and a small
// random offset to each unit's first attack. Run it many times to get a win probability.
import { DIST, EUCLID, N_HEX, NEIGHBORS, firstStepToward, hexesOnLine, hexesInCone, stepsFrom, inReach } from './hex.js';
import { buildTeam, resolveAmount } from './units.js';

export const SIM_RULES = {
  dt: 0.05, // seconds per tick
  hexMoveTime: 0.75, // seconds to walk one hex (not published; fitted to a recorded Set 18 fight)
  followWait: 0.1, // a unit stuck behind a walking teammate checks again after this long
  waitLimit: 0.6, // ...and walks around it if it is still stuck after this long
  maxTime: 45,
  overtimeStart: 30,
  ccImmuneAt: 38,
  attackWindup: [0.15, 0.4], // first attack lands after this fraction of an attack interval (random)
  castTimeScale: 1, // multiplies every spell's cast time
  startDelay: 0.5, // seconds at the start of combat before units act (fitted to a recorded Set 18 fight)
  tankManaCap: 42.5,
  tankManaPre: 0.01, // Tanks gain 1% of the damage before armor/MR...
  tankManaPost: 0.03, // ...plus 3% of the damage after it as mana (community wiki; not confirmed by Riot)
};

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- helpers on fight state ----------
const otSteps = (t) => (t < SIM_RULES.overtimeStart ? 0 : Math.floor(t - SIM_RULES.overtimeStart) + 1);
export const overtimeDamageMult = (t) => Math.pow(1.1, Math.min(15, otSteps(t)));
export const overtimeHealMult = (t) => Math.max(0.3, 1 - 0.1 * otSteps(t));

export function buffSum(F, u, stat) {
  let s = 0;
  for (const b of u.buffs) {
    if (b.stat !== stat || b.until <= F.t) continue;
    s += b.decay ? b.val * ((b.until - F.t) / b.dur) : b.val;
  }
  return s;
}

const statusActive = (st, F) => st && st.until > F.t;

export function countTargeters(F, u) {
  // cached until any unit changes target (targetVersion) or the unit list grows
  if (F.tcVersion !== F.targetVersion || !F.tc || F.tc.length !== F.units.length) {
    F.tc = new Int16Array(F.units.length);
    for (const o of F.units) if (o.alive && o.target) F.tc[o.target.uid]++;
    F.tcVersion = F.targetVersion;
  }
  return F.tc[u.uid];
}

function auraFrom(F, u, key) {
  // Strongest aura of `key` from an enemy holding it within its radius of u.
  if (!F.auras) return 0;
  let best = 0;
  for (const o of F.units) {
    if (!o.alive || o.team === u.team || !o.flags[key]) continue;
    if (DIST[o.hex][u.hex] <= (o.flags.auraR || 2)) best = Math.max(best, o.flags[key]);
  }
  return best;
}

const hojHigh = (u) => u.flags.hoj && u.hp > u.maxHp * 0.5; // Hand of Justice: doubled AD/AP above 50% Health
export function effAD(F, u) {
  let pct = u.ad / u.baseAd - 1 + buffSum(F, u, 'adPct') + u.stackAdPct + (hojHigh(u) ? u.flags.hoj.adPct : 0);
  return u.baseAd * (1 + pct) * (u.flags.adApMult || 1);
}
export function effAP(F, u) {
  return (u.ap + buffSum(F, u, 'ap') + u.stackAp + (hojHigh(u) ? u.flags.hoj.ap : 0)) * (u.flags.adApMult || 1);
}
export function effAS(F, u) {
  const slow = statusActive(u.slow, F) ? u.slow.pct : 0;
  const emp = u.empower && u.empower.left > 0 ? u.empower.as || 0 : 0;
  const bonus = u.asBonus + buffSum(F, u, 'as') + u.stackAs + emp;
  return Math.min(5, u.baseAs * Math.max(0.2, 1 + bonus) * (1 - slow)) * overtimeDamageMult(F.t);
}
export function effArmor(F, u) {
  let a = u.armor + buffSum(F, u, 'armor') - u.armorFlatLoss + u.stackResist;
  if (u.flags.resistPerTargeter) a += u.flags.resistPerTargeter * countTargeters(F, u);
  if (u.flags.startResists && F.t < u.flags.startResists.dur) a += u.flags.startResists.val;
  const sunder = Math.max(statusActive(u.sunder, F) ? u.sunder.pct : 0, auraFrom(F, u, 'auraSunder'));
  return Math.max(0, a) * (1 - sunder);
}
export function effMR(F, u) {
  let m = u.mr + buffSum(F, u, 'mr') - u.mrFlatLoss + u.stackResist;
  if (u.flags.resistPerTargeter) m += u.flags.resistPerTargeter * countTargeters(F, u);
  if (u.flags.startResists && F.t < u.flags.startResists.dur) m += u.flags.startResists.val;
  const shred = Math.max(statusActive(u.shred, F) ? u.shred.pct : 0, auraFrom(F, u, 'auraShred'));
  return Math.max(0, m) * (1 - shred);
}
export const effRange = (F, u) => u.range + buffSum(F, u, 'range');
export const isStunned = (F, u) => u.stunUntil > F.t;
export const isTargetable = (F, u) => u.alive && u.untargetableUntil <= F.t;
const ccImmune = (F, u) => F.t >= SIM_RULES.ccImmuneAt || u.ccImmuneUntil > F.t || buffSum(F, u, 'ccImmune') > 0;

// ---------- creating the fight ----------
function initRuntime(F, u) {
  u.alive = true;
  u.hp = u.maxHp;
  u.mana = u.startMana;
  u.shields = [];
  u.buffs = [];
  u.dots = [];
  u.burns = {};
  u.wound = null;
  u.sunder = null;
  u.shred = null;
  u.slow = null;
  u.armorFlatLoss = 0;
  u.mrFlatLoss = 0;
  u.stackAdPct = 0;
  u.stackAp = 0;
  u.stackAs = 0;
  u.stackResist = 0;
  u.stacks = { guinsoo: 0, kraken: 0, titan: 0, rapid: 0, flail: [] };
  u.target = null;
  u.atkCd = null; // set when the unit first gets a target in range
  u.moveCd = 0;
  u.walking = true; // at the start of a fight everyone is about to walk; updated every tick
  u.waitStart = null;
  u.castLock = 0;
  u.stunUntil = 0;
  u.untargetableUntil = 0;
  u.ccImmuneUntil = u.flags.ccImmuneFor || 0;
  u.tauntBy = null;
  u.tauntUntil = 0;
  u.reave = 0;
  u.attacks = 0;
  u.casts = 0;
  u.empower = null;
  u.onAttackExtra = [];
  u.marks = new Set();
  u.lowHpDone = {};
  u.lockTargetSince = 0;
  u.blockedAcc = 0;
  u.dmgDealt = 0;
  u.dmgTaken = 0;
  u.healed = 0;
  u.pixies = 0;
  u.nextSecond = 1;
}

export function createFight(set, boardA, boardB, seed = 1, opts = {}) {
  const A = buildTeam(set, 0, boardA);
  const B = buildTeam(set, 1, boardB);
  const F = {
    t: 0,
    set,
    rand: mulberry32(seed),
    units: [...A.units, ...B.units],
    traits: [A.traits, B.traits],
    occ: new Int16Array(N_HEX).fill(-1),
    scheduled: [],
    targetVersion: 0,
    record: !!opts.record,
    expected: !!opts.expected,
    frames: [],
    events: [],
  };
  F.auras = F.units.some((u) => u.flags.auraShred || u.flags.auraSunder);
  F.units.forEach((u, i) => {
    u.uid = i;
    initRuntime(F, u);
    if (F.occ[u.hex] !== -1) throw new Error(`Two units on hex ${u.hex}`);
    F.occ[u.hex] = i;
  });
  for (const u of F.units) combatStart(F, u);
  return F;
}

function combatStart(F, u) {
  const fl = u.flags;
  if (fl.vanguard) addShield(F, u, fl.vanguard * u.maxHp, 10);
  if (fl.startShieldPct) addShield(F, u, fl.startShieldPct.pct * u.maxHp, fl.startShieldPct.dur, fl.startShieldPct.apAfter ? { apAfter: fl.startShieldPct.apAfter } : null);
  if (u.ability.start) for (const s of u.ability.start) execStep(F, u, s);
}

// ---------- damage, healing, shields ----------
export function addShield(F, u, amt, dur, onEnd = null) {
  const val = amt * overtimeHealMult(F.t);
  if (val <= 0) return;
  u.shields.push({ val, until: F.t + dur, onEnd });
}

export function heal(F, u, amt) {
  if (!u.alive || amt <= 0) return 0;
  const wound = statusActive(u.wound, F) ? u.wound.pct : 0;
  const v = Math.min(u.maxHp - u.hp, amt * (1 - wound) * overtimeHealMult(F.t));
  if (v > 0) {
    u.hp += v;
    u.healed += v;
  }
  return v;
}

function ampFor(F, src, tgt, type) {
  let amp = src.amp + buffSum(F, src, 'amp');
  const fl = src.flags;
  if (fl.ravager) amp += tgt.hp < tgt.maxHp * 0.5 ? 2 * fl.ravager : fl.ravager;
  if (fl.lockOnAmp && src.target && F.t - src.lockTargetSince >= 3) amp += fl.lockOnAmp;
  if (fl.magicAmp && type === 'magic') amp += fl.magicAmp;
  if (fl.vsTankAmp && tgt.role === 'tank') amp += fl.vsTankAmp;
  if (fl.titanStacks && src.stacks.titan >= fl.titanStacks.max) amp += fl.titanStacks.ampAtMax;
  if (fl.ampOnCrit) amp += src.stacks.flail.filter((x) => x > F.t).length * fl.ampOnCrit.amp;
  return 1 + amp;
}

// How much of a hit gets through: crit, damage amp, overtime, armor/MR, durability.
// kind: 'attack' | 'attackNoCrit' | 'ability' | 'onhit' | 'dot' | 'burn'.
// In expected mode (the equation model) crits are averaged instead of rolled.
export function mitigate(F, src, tgt, raw, type, kind) {
  let dmg = raw;
  let crit = false;
  if (kind === 'attack' || (kind === 'ability' && src.precision)) {
    if (F.expected) dmg *= 1 + src.critChance * (src.critMult - 1);
    else if (kind === 'ability' && src.castingNow) {
      // one crit roll per spell cast: every enemy the cast hits crits, or none does
      if (src.castCrit) {
        dmg *= src.critMult;
        crit = true;
      }
    } else if (F.rand() < src.critChance) {
      dmg *= src.critMult;
      crit = true;
    }
  }
  if (kind !== 'burn') dmg *= ampFor(F, src, tgt, type);
  dmg *= overtimeDamageMult(F.t);
  const pre = dmg;
  if (type === 'phys') {
    const pen = Math.min(1, buffSum(F, src, 'armorPen'));
    dmg *= 100 / (100 + effArmor(F, tgt) * (1 - pen));
  } else if (type === 'magic') {
    dmg *= 100 / (100 + effMR(F, tgt));
  }
  if (type !== 'true') {
    let dr = (1 - tgt.dr) * (1 - Math.min(0.9, buffSum(F, tgt, 'dr')));
    if (tgt.flags.steadfast) dr *= 1 - (tgt.hp > tgt.maxHp * 0.5 ? tgt.flags.steadfast.above : tgt.flags.steadfast.below);
    if ((kind === 'attack' || kind === 'attackNoCrit') && tgt.flags.attackDR) dr *= 1 - tgt.flags.attackDR;
    dmg *= dr;
  }
  return { pre, post: dmg, crit };
}

// `hits` > 1 means several attacks folded into one call (used by the equation model).
export function dealDamage(F, src, tgt, raw, type, kind, hits = 1) {
  if (!tgt.alive || raw <= 0) return 0;
  if (tgt.invulnUntil && tgt.invulnUntil > F.t) return 0;
  const { pre, post, crit } = mitigate(F, src, tgt, raw, type, kind);
  if (F.onDamage) F.onDamage(src, tgt, post, kind, crit);
  // shields absorb first
  let rest = post;
  if (tgt.shields.length) {
    let broke = false;
    for (const s of tgt.shields) {
      if (s.until <= F.t || s.val <= 0 || rest <= 0) continue;
      const take = Math.min(s.val, rest);
      s.val -= take;
      rest -= take;
      if (s.val <= 0) {
        broke = true;
        if (s.onEnd) shieldEnded(F, tgt, s);
      }
    }
    if (broke) tgt.shields = tgt.shields.filter((s) => s.val > 0 && s.until > F.t);
  }
  tgt.hp -= rest;
  if (kind !== 'burn') src.dmgDealt += post;
  tgt.dmgTaken += post;
  // mana from damage taken (Tanks only since Set 15)
  if (tgt.tankMana && kind !== 'burn' && tgt.castLock <= F.t && !isStunned(F, tgt)) {
    tgt.mana += Math.min(SIM_RULES.tankManaCap * Math.max(1, hits), SIM_RULES.tankManaPre * pre + SIM_RULES.tankManaPost * post) * (tgt.manaMult || 1);
  }
  // healing from damage dealt
  const vamp = kind === 'burn' ? 0 : src.omnivamp + buffSum(F, src, 'omnivamp') + (src.flags.hoj && src.hp <= src.maxHp * 0.5 ? src.flags.hoj.omnivamp : 0);
  if (vamp > 0 && rest > 0 && src.alive) heal(F, src, vamp * rest);
  // Maokai saplings from damage blocked
  if (tgt.ability.blockedSapling && pre > post) {
    tgt.blockedAcc += pre - post;
    const bs = tgt.ability.blockedSapling;
    while (tgt.blockedAcc >= bs.every) {
      tgt.blockedAcc -= bs.every;
      const e = nearestEnemies(F, tgt, 1)[0];
      if (e) dealDamage(F, tgt, e, resolveAmount(tgt, bs.amt), bs.type, 'ability');
    }
  }
  // on-damage statuses from the attacker
  if (kind === 'attack' || kind === 'ability') {
    const fl = src.flags;
    if (fl.burnOnDamage) applyBurn(F, tgt, fl.burnOnDamage, 'src' + src.uid);
    if (fl.shredOnDamage) tgt.shred = { pct: Math.max(fl.shredOnDamage.pct, statusActive(tgt.shred, F) ? tgt.shred.pct : 0), until: F.t + fl.shredOnDamage.dur };
    if (fl.sunderOnDamage) tgt.sunder = { pct: fl.sunderOnDamage.pct, until: F.t + fl.sunderOnDamage.dur };
    if (fl.caustic) {
      tgt.shred = { pct: fl.caustic, until: F.t + 4 };
      tgt.sunder = { pct: fl.caustic, until: F.t + 4 };
    }
    const critShare = F.expected ? (kind === 'attack' || (kind === 'ability' && src.precision) ? src.critChance : 0) : crit ? 1 : 0;
    if (critShare && fl.critBleed) tgt.dots.push({ src, rate: (fl.critBleed * post * critShare * (F.expected ? 1 / (1 + src.critChance * (src.critMult - 1)) * src.critMult : 1)) / 3, until: F.t + 3, type: 'true', kind: 'dot' });
    if (critShare && fl.ampOnCrit) {
      // expected mode: count fractional crits and add a stack each time a whole crit has built up
      src.critAcc = (src.critAcc || 0) + critShare * hits;
      while (src.critAcc >= 1 - 1e-9) {
        src.critAcc -= 1;
        src.stacks.flail.push(F.t + fl.ampOnCrit.dur);
      }
      while (src.stacks.flail.length > fl.ampOnCrit.max) src.stacks.flail.shift();
    }
    if (critShare && fl.manaOnCrit) src.mana += fl.manaOnCrit * critShare * hits;
  }
  if (kind === 'attack' && tgt.flags.titanStacks && tgt.stacks.titan < tgt.flags.titanStacks.max) {
    tgt.titanAcc = (tgt.titanAcc || 0) + hits;
    while (tgt.titanAcc >= 1 - 1e-9 && tgt.stacks.titan < tgt.flags.titanStacks.max) {
      tgt.titanAcc -= 1;
      addTitan(tgt);
    }
  }
  if (kind === 'attack' && tgt.flags.thorns && (tgt.thornsReady ?? 0) <= F.t) {
    tgt.thornsReady = F.t + tgt.flags.thorns.every;
    for (const e of enemiesWithin(F, tgt, tgt.hex, 1)) dealDamage(F, tgt, e, tgt.flags.thorns.amt, 'magic', 'ability');
  }
  checkLowHp(F, tgt);
  if (tgt.hp <= 0.0001) killUnit(F, tgt, src);
  return post;
}

function addTitan(u) {
  const ts = u.flags.titanStacks;
  u.stacks.titan++;
  u.stackAdPct += ts.ad;
  u.stackAp += ts.ap;
  if (ts.ccImmuneAtMax && u.stacks.titan >= ts.max) u.ccImmuneUntil = 999;
}

function applyBurn(F, tgt, spec, key) {
  tgt.burns[key] = { pct: spec.pct, until: F.t + spec.dur };
  if (spec.wound) tgt.wound = { pct: Math.max(spec.wound, statusActive(tgt.wound, F) ? tgt.wound.pct : 0), until: F.t + spec.dur };
}

function shieldEnded(F, u, s) {
  const e = s.onEnd;
  s.onEnd = null;
  if (!e || !u.alive) return;
  if (e.apAfter) u.stackAp += e.apAfter;
  else execStep(F, u, e);
}

export function checkLowHp(F, u) {
  if (!u.alive) return;
  const frac = u.hp / u.maxHp;
  const fl = u.flags;
  if (fl.lowHpShield && frac < fl.lowHpShield.pct && !u.lowHpDone.item) {
    u.lowHpDone.item = true;
    addShield(F, u, fl.lowHpShield.shieldPct * u.maxHp, fl.lowHpShield.dur);
    if (fl.lowHpShield.mana) u.mana += fl.lowHpShield.mana;
  }
  if (fl.vanguard && frac < 0.5 && !u.lowHpDone.vanguard) {
    u.lowHpDone.vanguard = true;
    addShield(F, u, fl.vanguard * u.maxHp, 10);
  }
  if (fl.stealthAt && frac < fl.stealthAt && !u.lowHpDone.stealth) {
    u.lowHpDone.stealth = true;
    u.untargetableUntil = F.t + 1;
    u.stunUntil = 0;
    // Edge of Night: shed negative effects and heal 20% of missing Health
    u.wound = null;
    u.sunder = null;
    u.shred = null;
    u.slow = null;
    u.burns = {};
    if (fl.stealthHealMissing) heal(F, u, fl.stealthHealMissing * (u.maxHp - u.hp));
    for (const o of F.units) if (o.target === u) o.target = null;
    F.targetVersion++;
  }
  const lh = u.ability.lowHp;
  if (lh && frac < lh.pct && !u.lowHpDone.ability) {
    u.lowHpDone.ability = true;
    for (const s of lh.steps) execStep(F, u, s);
  }
}

export function killUnit(F, u, killer) {
  if (!u.alive) return;
  u.alive = false;
  u.hp = 0;
  F.occ[u.hex] = -1;
  if (F.record) F.events.push({ t: F.t, type: 'death', uid: u.uid });
  F.targetVersion++;
  for (const o of F.units) {
    if (o.target === u) o.target = null;
    if (o.tauntBy === u) o.tauntBy = null;
  }
  // on-death passives
  const od = u.ability.onDeath;
  if (od?.spawn) for (let i = 0; i < od.spawn.count; i++) spawnSummon(F, u, od.spawn);
  if (od?.saplings) {
    const n = od.saplings.count[u.star - 1];
    for (let i = 0; i < n; i++) {
      const e = nearestEnemies(F, u, 3)[i % 3];
      if (e) dealDamage(F, u, e, resolveAmount(u, od.saplings.amt), od.saplings.type, 'ability');
    }
  }
  // takedown effects
  if (killer && killer.alive && killer.team !== u.team) {
    const fl = killer.flags;
    if (fl.takedownMana) killer.mana += fl.takedownMana;
    if (fl.takedownTeamHeal) {
      const ally = alliesOf(F, killer).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (ally) heal(F, ally, fl.takedownTeamHeal * ally.maxHp);
    }
    if (killer.ability.onKill && killer.castingNow) for (const s of killer.ability.onKill) execStep(F, killer, s);
    if (killer.ability.recastOnKill && killer.castingNow) killer.mana = killer.maxMana + killer.reave;
  }
  // Brambleback-style: attackers whose target died
  for (const o of F.units) {
    if (o.alive && o.ability.onTargetDeath && o.lastHit === u) {
      const next = pickTarget(F, o);
      if (next) {
        setTarget(F, o, next);
        for (const s of o.ability.onTargetDeath) execStep(F, o, s);
      }
    }
  }
}

function spawnSummon(F, owner, spec) {
  const hex = nearestFreeHex(F, owner.hex);
  if (hex < 0) return;
  const hp = resolveAmount(owner, spec.hp);
  const s = {
    id: owner.id + '_summon',
    name: owner.name + ' summon',
    cost: 0,
    traits: [],
    role: 'tank',
    style: 'attack',
    team: owner.team,
    star: owner.star,
    hex,
    baseHp: hp,
    maxHp: hp,
    baseAd: Math.max(1, owner.ad * (spec.adPct || 0.5)),
    ad: Math.max(1, owner.ad * (spec.adPct || 0.5)),
    ap: 100,
    baseAs: 0.7,
    asBonus: 0,
    baseArmor: owner.baseArmor,
    armor: owner.baseArmor,
    baseMr: owner.baseMr,
    mr: owner.baseMr,
    critChance: 0.25,
    critMult: 1.4,
    amp: 0,
    dr: 0,
    omnivamp: 0,
    regen: 0,
    range: 1,
    maxMana: 9999,
    startMana: 0,
    manaPerAttack: 0,
    manaPerSecond: 0,
    tankMana: false,
    priority: 0,
    precision: false,
    flags: {},
    ability: { passiveOnly: true },
    summon: true,
    uid: F.units.length,
  };
  initRuntime(F, s);
  F.units.push(s);
  F.occ[hex] = s.uid;
  if (spec.taunt) for (const e of enemiesWithin(F, s, s.hex, 2)) taunt(F, s, e, 2);
}

function nearestFreeHex(F, from) {
  let best = -1;
  let bd = 99;
  for (let h = 0; h < N_HEX; h++) {
    if (F.occ[h] !== -1) continue;
    const d = DIST[from][h];
    if (d < bd) {
      bd = d;
      best = h;
    }
  }
  return best;
}

function taunt(F, src, e, dur) {
  if (ccImmune(F, e)) return;
  e.tauntBy = src;
  e.tauntUntil = F.t + dur;
  e.target = src;
  F.targetVersion++;
}

// ---------- target selection ----------
export const enemiesOf = (F, u) => F.units.filter((o) => o.alive && o.team !== u.team);
export const alliesOf = (F, u) => F.units.filter((o) => o.alive && o.team === u.team);
export const enemiesWithin = (F, u, hex, r) => F.units.filter((o) => o.alive && o.team !== u.team && DIST[hex][o.hex] <= r);

function nearestEnemies(F, u, n, from = u.hex, exclude = null) {
  return enemiesOf(F, u)
    .filter((o) => o !== exclude && isTargetable(F, o))
    .sort((a, b) => DIST[from][a.hex] - DIST[from][b.hex] || EUCLID[from][a.hex] - EUCLID[from][b.hex])
    .slice(0, n);
}

// Hexes a unit can't walk through: enemies, and teammates that are standing still. Teammates that are
// walking themselves are passable (see walkStep).
function wallsFor(F, u, patient = true) {
  const blocked = new Uint8Array(N_HEX);
  for (let h = 0; h < N_HEX; h++) {
    const k = F.occ[h];
    if (k === -1 || k === u.uid) continue;
    const o = F.units[k];
    blocked[h] = patient && o.team === u.team && o.walking ? 0 : 1;
  }
  return blocked;
}

export function pickTarget(F, u) {
  // Closest enemy: fewest walking steps until it is in range (going around units in the way), then
  // hex distance, then straight-line distance, then role priority (tanks first), then a random pick.
  const range = effRange(F, u);
  const row = DIST[u.hex];
  const erow = EUCLID[u.hex];
  // walking steps from here to every hex (only needed when some enemy is out of range)
  let reach = null;
  const stepsTo = (o) => {
    if (inReach(u.hex, o.hex, range)) return 0;
    if (!reach) reach = stepsFrom(u.hex, wallsFor(F, u));
    let best = 99;
    for (let h = 0; h < N_HEX; h++) {
      if (reach[h] < 0 || reach[h] >= best || !inReach(h, o.hex, range)) continue;
      const k = F.occ[h];
      if (k !== -1 && k !== u.uid && !(F.units[k].team === u.team && F.units[k].walking)) continue;
      best = reach[h];
    }
    return best === 99 ? 99 + row[o.hex] : best; // unreachable for now: rank after reachable ones
  };
  let best = null;
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, ties = 0;
  for (const o of F.units) {
    if (!o.alive || o.team === u.team || o.untargetableUntil > F.t) continue;
    const d = row[o.hex];
    const k0 = stepsTo(o);
    const k2 = erow[o.hex];
    const k3 = o.priority;
    let better = false;
    if (!best) better = true;
    else if (k0 !== b0) better = k0 < b0;
    else if (d !== b1) better = d < b1;
    else if (Math.abs(k2 - b2) > 1e-9) better = k2 < b2;
    else if (k3 !== b3) better = k3 < b3;
    else {
      ties++;
      better = F.rand() * (ties + 1) < 1; // uniform choice among exact ties
    }
    if (better) {
      if (!best || k0 !== b0 || d !== b1 || Math.abs(k2 - b2) > 1e-9 || k3 !== b3) ties = 0;
      best = o;
      b0 = k0;
      b1 = d;
      b2 = k2;
      b3 = k3;
    }
  }
  return best;
}

// ---------- ability targets ----------
export function resolveTargets(F, u, spec) {
  const tgt = u.target && u.target.alive ? u.target : pickTarget(F, u);
  if (spec === 'self') return [u];
  if (spec === 'target') return tgt ? [tgt] : [];
  const [kind, arg] = spec.split(':');
  const n = Number(arg);
  switch (kind) {
    case 'near':
      return nearestEnemies(F, u, n);
    case 'nearT':
      return tgt ? [tgt, ...nearestEnemies(F, u, n - 1, tgt.hex, tgt)] : [];
    case 'nearTx':
      return tgt ? nearestEnemies(F, u, n, tgt.hex, tgt) : [];
    case 'aoeT':
      return tgt ? enemiesWithin(F, u, tgt.hex, n) : [];
    case 'aoeS':
      return enemiesWithin(F, u, u.hex, n);
    case 'adjT':
      return tgt ? enemiesWithin(F, u, tgt.hex, 1).filter((o) => o !== tgt) : [];
    case 'line':
      return bestLine(F, u, tgt);
    case 'cone':
      if (!tgt) return [];
      return hexesInCone(u.hex, tgt.hex, n).map((h) => F.units[F.occ[h]]).filter((o) => o && o.alive && o.team !== u.team);
    case 'densest':
      return densest(F, u, n);
    case 'all':
      return enemiesOf(F, u);
    case 'random': {
      const es = enemiesOf(F, u);
      return es.length ? [es[Math.floor(F.rand() * es.length)]] : [];
    }
    case 'farthest': {
      const es = enemiesWithin(F, u, u.hex, n).filter((o) => isTargetable(F, o));
      es.sort((a, b) => DIST[u.hex][b.hex] - DIST[u.hex][a.hex]);
      return es.slice(0, 1);
    }
    case 'lowestHp':
    case 'lowestPct': {
      const es = enemiesWithin(F, u, u.hex, n).filter((o) => isTargetable(F, o));
      es.sort((a, b) => (kind === 'lowestHp' ? a.hp - b.hp : a.hp / a.maxHp - b.hp / b.maxHp));
      return es.slice(0, 1).length ? es.slice(0, 1) : tgt ? [tgt] : [];
    }
    case 'densestWithin': {
      const es = enemiesWithin(F, u, u.hex, n);
      es.sort((a, b) => enemiesWithin(F, u, b.hex, 1).length - enemiesWithin(F, u, a.hex, 1).length);
      return es.slice(0, 1);
    }
    case 'allyLowest':
      return alliesOf(F, u).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, n);
    case 'allyTopDmg':
      return alliesOf(F, u).filter((a) => a !== u).sort((a, b) => b.dmgDealt - a.dmgDealt).slice(0, 1);
    case 'allies':
      return alliesOf(F, u).filter((a) => DIST[a.hex][u.hex] <= n);
    case 'alliesAll':
      return alliesOf(F, u);
    case 'adjAllies': {
      const out = new Set();
      for (const a of alliesOf(F, u).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp).slice(0, 2)) for (const e of enemiesWithin(F, u, a.hex, 1)) out.add(e);
      return [...out];
    }
    default:
      return tgt ? [tgt] : [];
  }
}

function bestLine(F, u, tgt) {
  // "Fire through the most enemies in a line": try a line through each enemy, keep the one with most hits.
  let best = [];
  const cands = tgt ? [tgt, ...enemiesOf(F, u)] : enemiesOf(F, u);
  for (const c of cands) {
    const hit = hexesOnLine(u.hex, c.hex)
      .map((h) => F.units[F.occ[h]])
      .filter((o) => o && o.alive && o.team !== u.team);
    if (hit.length > best.length) best = hit;
  }
  return best;
}

function densest(F, u, r) {
  const es = enemiesOf(F, u);
  let bestC = null;
  let bestN = -1;
  for (const c of es) {
    if (DIST[u.hex][c.hex] > Math.max(4, effRange(F, u))) continue;
    const n = es.filter((o) => DIST[c.hex][o.hex] <= r).length;
    if (n > bestN) {
      bestN = n;
      bestC = c;
    }
  }
  if (!bestC) return [];
  const hits = es.filter((o) => DIST[bestC.hex][o.hex] <= r);
  hits.center = bestC.hex;
  return hits;
}

// ---------- executing ability steps ----------
export function execStep(F, u, s) {
  const AD = effAD(F, u);
  const AP = effAP(F, u);
  const amt = (a) => resolveAmount(u, a, AD, AP);
  const byStar = (v) => (Array.isArray(v) ? v[u.star - 1] : v);
  switch (s.t) {
    case 'dmg': {
      const targets = resolveTargets(F, u, s.to);
      if (!targets.length) return;
      let base = amt(s.amt);
      if (s.perAttack) base += amt(s.perAttack) * (u.attacksDuringCast || 0);
      const share = s.split ? Math.max(s.minShare || 0, 1 / targets.length) : 1;
      targets.forEach((e, i) => {
        let v = base * share;
        if (s.ifBelow && e.hp < e.maxHp * s.ifBelow.pct) v = amt(s.ifBelow.amt) * share;
        if (s.ifBurning && Object.values(e.burns).some((b) => b.until > F.t)) v += amt(s.ifBurning);
        if (s.ifIsolated) {
          const alone = !F.units.some((o) => o.alive && o.team === e.team && o !== e && DIST[o.hex][e.hex] === 1);
          if (alone) {
            v = amt(s.ifIsolated);
            if (s.isolatedMana) u.mana += s.isolatedMana;
          }
        }
        if (s.ifMarked) {
          if (e.marks.has(s.mark + u.uid)) v += amt(s.ifMarked);
          e.marks.add(s.mark + u.uid);
        }
        if (s.falloff) v *= Math.max(s.falloff.min, 1 - s.falloff.per * i);
        if (s.distFalloff && targets.center != null) v *= Math.max(0, 1 - s.distFalloff * DIST[targets.center][e.hex]);
        if (s.consumeBleed) {
          for (const d of e.dots) if (d.src === u && d.bleed) {
            v += d.rate * Math.max(0, d.until - F.t);
            d.until = F.t;
          }
        }
        const dealt = dealDamage(F, u, e, v, s.type, 'ability');
        if (s.healPct) heal(F, u, dealt * amt(s.healPct));
      });
      break;
    }
    case 'shield':
      for (const a of resolveTargets(F, u, s.to)) addShield(F, a, amt(s.amt), s.dur, s.onEnd || null);
      break;
    case 'heal':
      for (const a of resolveTargets(F, u, s.to)) {
        let v = amt(s.amt) + (s.missingPct ? s.missingPct * (a.maxHp - a.hp) : 0);
        if (s.over) a.dots.push({ src: u, rate: -v / s.over, until: F.t + s.over, type: 'heal' });
        else heal(F, a, v);
      }
      break;
    case 'stun':
      for (const e of resolveTargets(F, u, s.to)) {
        if (ccImmune(F, e)) continue;
        let d = byStar(s.dur);
        if (s.ifBurningExtra && Object.values(e.burns).some((b) => b.until > F.t)) d += byStar(s.ifBurningExtra);
        e.stunUntil = Math.max(e.stunUntil, F.t + d);
      }
      break;
    case 'buff': {
      const val = typeof s.val === 'object' && !Array.isArray(s.val) ? amt(s.val) : byStar(s.val);
      for (const a of resolveTargets(F, u, s.to)) {
        if (s.stat === 'ccImmune') a.ccImmuneUntil = Math.max(a.ccImmuneUntil, F.t + s.dur);
        a.buffs.push({ stat: s.stat, val, until: F.t + s.dur, dur: s.dur, decay: !!s.decay, tag: s.tag });
      }
      break;
    }
    case 'clearBuff':
      u.buffs = u.buffs.filter((b) => b.tag !== s.tag);
      break;
    case 'debuff':
      for (const e of resolveTargets(F, u, s.to)) {
        if (s.wound) e.wound = { pct: s.wound, until: F.t + s.dur };
        if (s.burn) applyBurn(F, e, { pct: s.burn, dur: s.dur }, 'ab' + u.uid);
        if (s.slow) e.slow = { pct: s.slow, until: F.t + s.dur };
        if (s.mrFlat) e.mrFlatLoss += s.mrFlat;
        if (s.armorFlat) e.armorFlatLoss += s.armorFlat;
      }
      break;
    case 'dot': {
      const targets = resolveTargets(F, u, s.to);
      const share = s.split ? 1 / Math.max(1, targets.length) : 1;
      for (const e of targets) {
        let total = amt(s.amt) * share;
        if (s.pctMaxHp) total += byStar(s.pctMaxHp) * e.maxHp;
        e.dots.push({ src: u, rate: total / s.dur, until: F.t + s.dur, type: s.type, kind: 'dot', follow: s.followTarget });
      }
      break;
    }
    case 'empower':
      u.empower = { left: s.attacks, as: s.as || 0, replace: s.replace, bonus: s.bonus, armorShred: s.armorShred };
      break;
    case 'addOnAttack':
      u.onAttackExtra.push({ bonus: s.bonus, heal: s.heal });
      break;
    case 'leap': {
      const dest = resolveTargets(F, u, s.to)[0];
      if (!dest) return;
      let bestHex = -1;
      let bd = 99;
      for (const h of NEIGHBORS[dest.hex]) {
        if (F.occ[h] !== -1) continue;
        const d = DIST[u.hex][h];
        if (d < bd) {
          bd = d;
          bestHex = h;
        }
      }
      if (bestHex >= 0) moveTo(F, u, bestHex);
      setTarget(F, u, dest);
      break;
    }
    case 'taunt':
      for (const e of enemiesWithin(F, u, u.hex, s.r)) taunt(F, u, e, s.dur);
      break;
    case 'maxhp': {
      const v = amt(s.amt);
      u.maxHp += v;
      u.hp += v;
      break;
    }
    case 'mana':
      u.mana += s.val;
      break;
    case 'reave':
      for (const e of resolveTargets(F, u, s.to)) e.reave += s.val;
      break;
    case 'delay':
      F.scheduled.push({ at: F.t + s.after, u, steps: s.steps, attacksAtStart: u.attacks });
      break;
    case 'manaShareTrait':
      for (const a of alliesOf(F, u)) if (a !== u && a.traits.some((t) => u.traits.includes(t))) a.mana += s.val;
      break;
    default:
      break;
  }
}

export function moveTo(F, u, hex) {
  F.occ[u.hex] = -1;
  u.hex = hex;
  F.occ[hex] = u.uid;
}

export function setTarget(F, u, t) {
  if (u.target !== t) {
    u.lockTargetSince = F.t;
    F.targetVersion++;
  }
  u.target = t;
}

export function cast(F, u) {
  const ab = u.ability;
  u.castingNow = true;
  u.castCrit = u.precision && !F.expected && F.rand() < u.critChance;
  if (F.record) F.events.push({ t: F.t, type: 'cast', uid: u.uid });
  let steps = ab.steps || [];
  if (ab.firstCast && u.casts === 0) steps = ab.firstCast.concat(u.id === 'DA_18_ElderDragon' ? ab.steps : []);
  else if (ab.everyNthCast && (u.casts + 1) % ab.everyNthCast.n === 0) {
    steps = ab.everyNthCast.replace ? ab.everyNthCast.steps : steps.concat(ab.everyNthCast.steps);
  }
  u.mana = 0;
  u.reave = 0;
  u.casts++;
  for (const s of steps) execStep(F, u, s);
  u.castingNow = false;
  u.castLock = F.t + (ab.castTime ?? 0.5) * SIM_RULES.castTimeScale;
  if (u.flags.apPerCast) u.stackAp += u.flags.apPerCast;
  // Ionic Spark: enemies holding it nearby punish the cast
  for (const o of F.units) {
    if (o.alive && o.team !== u.team && o.flags.castPunish && DIST[o.hex][u.hex] <= 2) dealDamage(F, o, u, o.flags.castPunish * u.maxMana, 'magic', 'ability');
  }
}

// ---------- attacks ----------
export function attack(F, u, tgt) {
  const AD = effAD(F, u);
  const AP = effAP(F, u);
  const amt = (a) => resolveAmount(u, a, AD, AP);
  u.attacks++;
  if (u.castLock > F.t) u.attacksDuringCast = (u.attacksDuringCast || 0) + 1;
  u.lastHit = tgt;
  const emp = u.empower && u.empower.left > 0 ? u.empower : null;
  let dealt = 0;
  const onAtk = (u.ability.onAttack || []).filter((p) => !p.minStar || u.star >= p.minStar);
  const replAdj = onAtk.find((p) => p.replaceAdj);
  const everyN = onAtk.find((p) => p.everyN && u.attacks % p.everyN === 0);
  if (emp && emp.replace) {
    dealt = dealDamage(F, u, tgt, amt(emp.replace.amt), emp.replace.type, 'attack');
    if (emp.armorShred) tgt.armorFlatLoss += emp.armorShred;
  } else if (replAdj) {
    for (const e of enemiesWithin(F, u, u.hex, 1)) dealt += dealDamage(F, u, e, amt(replAdj.replaceAdj.amt), replAdj.replaceAdj.type, 'attack');
  } else if (everyN && everyN.replace) {
    dealt = dealDamage(F, u, tgt, amt(everyN.replace.amt), everyN.replace.type, u.precision ? 'ability' : 'attackNoCrit');
  } else {
    dealt = dealDamage(F, u, tgt, AD, 'phys', 'attack');
  }
  if (everyN && everyN.doubleStrike && tgt.alive) {
    dealt += dealDamage(F, u, tgt, AD, 'phys', 'attack');
    u.stackAs += everyN.asStack;
  }
  if (emp) {
    if (emp.bonus && tgt.alive) dealDamage(F, u, tgt, amt(emp.bonus.amt), emp.bonus.type, 'ability');
    emp.left--;
  }
  for (const p of onAtk) {
    if (p.bonus && tgt.alive) dealDamage(F, u, tgt, amt(p.bonus.amt), p.bonus.type, 'onhit');
    if (p.heal) heal(F, u, amt(p.heal));
    if (p.splashAdj) for (const e of enemiesWithin(F, u, tgt.hex, 1)) if (e !== tgt) dealDamage(F, u, e, AD * (Array.isArray(p.splashAdj) ? p.splashAdj[u.star - 1] : p.splashAdj), 'phys', 'onhit');
    if (p.bleed && tgt.alive) {
      const total = amt(p.bleed.amt);
      tgt.dots.push({ src: u, rate: total / p.bleed.dur, until: F.t + p.bleed.dur, type: 'phys', kind: 'dot', bleed: true });
    }
    if (p.shred && tgt.alive) tgt.shred = { pct: p.shred, until: F.t + p.dur };
    if (p.wave) for (const e of hexesOnLine(u.hex, tgt.hex).map((h) => F.units[F.occ[h]]).filter((o) => o && o.alive && o.team !== u.team && o !== tgt)) dealDamage(F, u, e, amt(p.wave.amt), p.wave.type, 'onhit');
  }
  for (const p of u.onAttackExtra) {
    if (p.bonus && tgt.alive) dealDamage(F, u, tgt, amt(p.bonus.amt), p.bonus.type, 'onhit');
    if (p.heal) heal(F, u, amt(p.heal));
  }
  const extra = buffSum(F, u, 'extraHit');
  if (extra > 0 && tgt.alive) dealDamage(F, u, tgt, extra, 'phys', 'onhit');
  // item / trait stacking on attack
  const fl = u.flags;
  if (fl.adPerAttack && u.stacks.kraken < fl.adPerAttack.max) {
    u.stacks.kraken++;
    u.stackAdPct += fl.adPerAttack.pct;
    if (u.stacks.kraken === fl.adPerAttack.max) u.stackAs += fl.adPerAttack.asAtMax;
  }
  if (fl.titanStacks && u.stacks.titan < fl.titanStacks.max) addTitan(u);
  if (fl.asPerAttackStack && u.stacks.rapid < fl.asPerAttackStack.max) {
    u.stacks.rapid++;
    u.stackAs += fl.asPerAttackStack.pct;
  }
  // mana from attacking
  if (u.castLock <= F.t && !isStunned(F, u)) u.mana += u.manaPerAttack;
  return dealt;
}

// ---------- per-second effects ----------
export function perSecond(F, u) {
  const fl = u.flags;
  for (const s of u.ability.perSecond || []) execStep(F, u, s);
  if (fl.missingHealPerSec) heal(F, u, Math.min(fl.missingHealCap, fl.missingHealPerSec * (u.maxHp - u.hp)));
  if (fl.regenPctEvery && Math.round(F.t) % fl.regenPctEvery.every === 0) heal(F, u, fl.regenPctEvery.pct * u.maxHp);
  if (fl.apEvery && Math.round(F.t) % fl.apEvery.every === 0) u.stackAp += fl.apEvery.ap;
  if (fl.auraBurn && Math.round(F.t) % fl.auraBurn.every === 0) {
    const e = nearestEnemies(F, u, 1)[0];
    if (e && DIST[u.hex][e.hex] <= fl.auraBurn.r) applyBurn(F, e, fl.auraBurn, 'sun' + u.uid);
  }
  if (fl.riftGrow && Math.round(F.t) % 5 === 0) {
    u.stackAdPct += 0.05;
    u.stackAp += 5;
    u.stackAs += 0.05;
    u.stackResist += 5;
    u.maxHp += 50;
    u.hp += 50;
  }
  if (fl.asPerSecond) u.stackAs += fl.asPerSecond; // Guinsoo's Rageblade, Quicksilver: stacking Attack Speed every second
  if (fl.pixies && Math.round(F.t) % 2 === 0 && u.pixies < 7) {
    u.pixies++;
    u.stackAdPct += fl.pixies;
    u.stackAp += fl.pixies * 100;
  }
}

// ---------- walking ----------
// One step toward the target. Returns how long until the unit tries to step again.
// Enemies and teammates that are standing still (attacking, casting, stunned) are walls. Teammates that
// are walking themselves are not: the unit plans its route through them and, if one is right in front,
// waits a moment for it to move on, the way units follow each other in the game, instead of going
// around. If it has waited longer than waitLimit, it gives up and walks around.
export function walkStep(F, u) {
  const range = effRange(F, u);
  const patient = u.waitStart == null || F.t - u.waitStart < SIM_RULES.waitLimit;
  const blocked = wallsFor(F, u, patient);
  let nxt = firstStepToward(u.hex, u.target.hex, range, blocked);
  if (nxt >= 0 && nxt !== u.hex && F.occ[nxt] !== -1) {
    if (u.waitStart == null) u.waitStart = F.t;
    return SIM_RULES.followWait;
  }
  if (nxt < 0 && patient) {
    // no route even through walking teammates: plan around everyone
    for (let h = 0; h < N_HEX; h++) blocked[h] = F.occ[h] !== -1 && F.occ[h] !== u.uid ? 1 : 0;
    nxt = firstStepToward(u.hex, u.target.hex, range, blocked);
  }
  u.waitStart = null;
  if (nxt >= 0 && nxt !== u.hex) moveTo(F, u, nxt);
  return SIM_RULES.hexMoveTime;
}

// ---------- main loop ----------
export function step(F) {
  const dt = SIM_RULES.dt;
  F.t += dt;
  const t = F.t;
  // scheduled (delayed) ability parts
  if (F.scheduled.length) {
    const due = F.scheduled.filter((s) => s.at <= t);
    F.scheduled = F.scheduled.filter((s) => s.at > t);
    for (const d of due) {
      if (!d.u.alive) continue;
      d.u.attacksDuringCast = d.u.attacks - d.attacksAtStart;
      for (const s of d.steps) execStep(F, d.u, s);
    }
  }
  // order of acting is shuffled each tick so neither side always goes first
  const order = F.order || (F.order = []);
  order.length = 0;
  for (const u of F.units) if (u.alive) order.push(u);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(F.rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (const u of order) {
    if (!u.alive) continue;
    // damage and healing over time
    if (u.dots.length) {
      for (const d of u.dots) {
        if (d.until <= t - dt) continue;
        const frac = Math.min(dt, d.until - (t - dt)) * 1;
        if (d.type === 'heal') heal(F, u, -d.rate * frac);
        else {
          let victim = u;
          if (d.follow && d.src.alive && d.src.target && d.src.target.alive) victim = d.src.target;
          dealDamage(F, d.src, victim, d.rate * frac, d.type, 'dot');
        }
        if (!u.alive) break;
      }
      let w = 0;
      for (let r = 0; r < u.dots.length; r++) if (u.dots[r].until > t) u.dots[w++] = u.dots[r];
      u.dots.length = w;
      if (!u.alive) continue;
    }
    let burnPct = 0;
    for (const key in u.burns) if (u.burns[key].until > t) burnPct += u.burns[key].pct;
    if (burnPct > 0) {
      dealDamage(F, u, u, burnPct * u.maxHp * dt, 'true', 'burn');
      if (!u.alive) continue;
    }
    if (t >= u.nextSecond) {
      u.nextSecond += 1;
      perSecond(F, u);
      if (!u.alive) continue;
    }
    if (u.shields.length) {
      // drop expired shields first, then run their "when the shield ends" effects (which may add shields)
      const ended = [];
      let w = 0;
      for (const s of u.shields) {
        if (s.until <= t && s.onEnd) ended.push(s);
        if (s.until > t && s.val > 0) u.shields[w++] = s;
      }
      u.shields.length = w;
      for (const s of ended) shieldEnded(F, u, s);
      if (!u.alive) continue;
    }
    u.walking = false;
    if (t < SIM_RULES.startDelay) continue;
    if (isStunned(F, u)) continue;
    // mana regeneration (no mana while casting)
    if (u.castLock <= t) u.mana += (u.regen + u.manaPerSecond) * dt;
    if (u.castLock > t) continue;
    // targeting
    if (u.tauntBy && u.tauntUntil > t && u.tauntBy.alive) setTarget(F, u, u.tauntBy);
    else if (!u.target || !u.target.alive || !isTargetable(F, u.target)) setTarget(F, u, pickTarget(F, u));
    const tgt = u.target;
    if (!tgt) continue;
    const inRange = inReach(u.hex, tgt.hex, effRange(F, u));
    // casting
    if (!u.ability.passiveOnly && u.mana >= u.maxMana + u.reave && inRange) {
      cast(F, u);
      continue;
    }
    if (inRange) {
      const as = effAS(F, u);
      if (u.atkCd == null) {
        const [lo, hi] = SIM_RULES.attackWindup;
        u.atkCd = (lo + (hi - lo) * F.rand()) / as;
      }
      u.atkCd -= dt;
      if (u.atkCd <= 0) {
        attack(F, u, tgt);
        u.atkCd += 1 / effAS(F, u);
      }
    } else {
      u.atkCd = null;
      u.walking = true;
      u.moveCd -= dt;
      if (u.moveCd <= 0) {
        const re = pickTarget(F, u);
        if (re) setTarget(F, u, re);
        u.moveCd = walkStep(F, u);
      }
    }
  }
  if (F.record && Math.abs(t * 10 - Math.round(t * 10)) < 1e-6) {
    F.frames.push({ t: Math.round(t * 10) / 10, u: F.units.map((u) => [u.hex, Math.max(0, Math.round(u.hp)), Math.round(u.maxHp), u.alive ? 1 : 0, Math.round(u.mana), Math.round(u.maxMana + u.reave), Math.round(u.shields.reduce((a, s) => a + s.val, 0))]) });
  }
}

export function aliveCount(F, team) {
  let n = 0;
  for (const u of F.units) if (u.alive && u.team === team) n++;
  return n;
}

export function simulate(set, boardA, boardB, seed = 1, opts = {}) {
  const F = createFight(set, boardA, boardB, seed, opts);
  while (F.t < SIM_RULES.maxTime) {
    step(F);
    const a = aliveCount(F, 0);
    const b = aliveCount(F, 1);
    if (a === 0 || b === 0) break;
  }
  const a = aliveCount(F, 0);
  const b = aliveCount(F, 1);
  const winner = a > 0 && b === 0 ? 0 : b > 0 && a === 0 ? 1 : -1;
  return {
    winner,
    time: F.t,
    survivors: [a, b],
    hpLeft: [0, 1].map((tm) => F.units.filter((u) => u.team === tm && u.alive).reduce((s, u) => s + u.hp, 0)),
    units: F.units.map((u) => ({ uid: u.uid, id: u.id, name: u.name, team: u.team, star: u.star, alive: u.alive, hp: u.hp, maxHp: u.maxHp, dmgDealt: u.dmgDealt, dmgTaken: u.dmgTaken, healed: u.healed, casts: u.casts, summon: !!u.summon })),
    frames: F.frames,
    events: F.events,
  };
}

// Run the same fight many times with different random seeds.
export function simulateMany(set, boardA, boardB, runs = 500, seed = 12345) {
  let winA = 0;
  let winB = 0;
  let draw = 0;
  let survA = 0;
  let survB = 0;
  let time = 0;
  const nA = boardA.length;
  const dmg = new Float64Array(nA + boardB.length);
  const casts = new Float64Array(nA + boardB.length);
  const alive = new Float64Array(nA + boardB.length);
  for (let i = 0; i < runs; i++) {
    const r = simulate(set, boardA, boardB, seed + i * 7919);
    if (r.winner === 0) winA++;
    else if (r.winner === 1) winB++;
    else draw++;
    survA += r.survivors[0];
    survB += r.survivors[1];
    time += r.time;
    for (const u of r.units) {
      if (u.summon) continue;
      dmg[u.uid] += u.dmgDealt;
      casts[u.uid] += u.casts;
      alive[u.uid] += u.alive ? 1 : 0;
    }
  }
  return {
    runs,
    winA: winA / runs,
    winB: winB / runs,
    draw: draw / runs,
    avgSurvivorsA: survA / runs,
    avgSurvivorsB: survB / runs,
    avgTime: time / runs,
    unitDamage: Array.from(dmg, (d) => d / runs),
    unitSurvival: Array.from(alive, (a) => a / runs),
    unitCasts: Array.from(casts, (c) => c / runs),
  };
}

export const shieldEndedPublic = (F, u, s) => shieldEnded(F, u, s);
