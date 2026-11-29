// The equation model. Two levels, both much faster than replaying the fight hundreds of times:
//
//  Level 1, "quick equation" (quickScore): one closed-form number per team.
//     Each team's damage per second (DPS) against the other team's armor and magic resist, and each
//     team's effective HP (EHP) against the other team's damage mix. The time each team needs to wipe
//     the other is enemy EHP / own DPS; the faster team is favoured. Ignores positions.
//
//  Level 2, "event equations" (eventFight): the fight is cut into short pieces between events
//     (a unit reaches its target, a mana bar fills, a stun ends, someone dies). Inside a piece every
//     unit deals a steady, averaged damage rate (crits are averaged, not rolled), so time-to-kill is a
//     division: remaining HP / incoming damage per second. At each event the board is updated
//     (targets switch, spells fire, shields pop) and the next piece starts. Positions, spell shapes,
//     focus fire and chain reactions are all included, and the answer is the same every time.
//
// Both levels turn their raw output into a win chance with a logistic curve whose steepness was fitted
// against the simulator (see bench/validate.mjs and docs/EQUATIONS.md).
import {
  createFight, mitigate, effAD, effAP, effAS, effRange, isStunned, isTargetable, pickTarget, setTarget,
  cast, perSecond, heal, dealDamage, execStep, moveTo, enemiesWithin, buffSum, SIM_RULES, shieldEndedPublic, mulberry32,
} from './sim.js';
import { DIST, N_HEX, firstStepToward, hexesOnLine } from './hex.js';
import { buildTeam, resolveAmount } from './units.js';

// Logistic calibration constants (fitted in bench/validate.mjs; see docs/EQUATIONS.md).
// b is 0 for all of them: the methods are symmetric, so swapping the boards turns p into 1 - p.
export const CALIBRATION = {
  quick: { k: 3.23, b: 0 },
  event: { k: 9.47, b: 0 }, // one averaged run
  ensemble: { k: 10.75, b: 0 }, // average of 7 runs with jittered timings (predictEvent)
};
const logistic = (x) => 1 / (1 + Math.exp(-x));

// ---------------------------------------------------------------------------------------------
// Unit equations (shared by both levels and printed in the explainer)
// ---------------------------------------------------------------------------------------------
export const critFactor = (u) => 1 + u.critChance * (u.critMult - 1);
export const resistMult = (resist) => 100 / (100 + Math.max(0, resist));
export const attackDps = (u) => u.ad * Math.min(5, u.baseAs * (1 + u.asBonus)) * critFactor(u) * (1 + u.amp);

export function manaPerSecond(u, incomingDps = 0) {
  const as = Math.min(5, u.baseAs * (1 + u.asBonus));
  let m = as * u.manaPerAttack + u.regen + u.manaPerSecond;
  if (u.tankMana) m += 0.035 * incomingDps; // ~1% of raw + 3% of mitigated damage taken
  return m;
}

// Expected number of enemies a target pattern hits, given how bunched up the enemy board is.
function expectedHits(spec, enemyBoard) {
  if (!spec || spec === 'target' || spec === 'self') return 1;
  const [kind, arg] = spec.split(':');
  const n = Number(arg);
  const count = enemyBoard.length;
  const density = (r) => {
    // average number of enemies within r hexes of an enemy (including itself)
    let s = 0;
    for (const a of enemyBoard) for (const b of enemyBoard) if (DIST[a.hex][b.hex] <= r) s++;
    return count ? s / count : 1;
  };
  switch (kind) {
    case 'near':
    case 'nearT':
    case 'nearTx':
      return Math.min(n, count);
    case 'aoeT':
    case 'aoeS':
    case 'densest':
      return Math.min(count, density(n) * (kind === 'densest' ? 1.3 : 1));
    case 'adjT':
      return Math.max(0, density(1) - 1);
    case 'line':
      return Math.min(count, 2);
    case 'cone':
      return Math.min(count, 2.2);
    case 'all':
      return count;
    default:
      return 1;
  }
}

// Average damage one cast does (before the enemy's armor/MR), split by damage type.
export function abilityDamagePerCast(u, enemyBoard) {
  const out = { phys: 0, magic: 0, true: 0 };
  const ab = u.ability;
  if (!ab || ab.passiveOnly) return out;
  const steps = [...(ab.steps || [])];
  if (ab.everyNthCast && !ab.everyNthCast.replace) for (const s of ab.everyNthCast.steps) steps.push({ ...s, weight: 1 / ab.everyNthCast.n });
  for (const s of steps) {
    const w = s.weight ?? 1;
    if (s.t === 'dmg' || s.t === 'dot') {
      let v = resolveAmount(u, s.amt);
      if (s.pctMaxHp) v += (Array.isArray(s.pctMaxHp) ? s.pctMaxHp[u.star - 1] : s.pctMaxHp) * 1500;
      const hits = s.split ? 1 : expectedHits(s.to, enemyBoard);
      const fall = s.falloff ? (1 + Math.max(s.falloff.min, 1 - s.falloff.per)) / 2 : 1;
      out[s.type] += v * hits * fall * w * (u.precision ? critFactor(u) : 1);
    }
    if (s.t === 'empower') {
      const extra = s.replace ? resolveAmount(u, s.replace.amt) - u.ad : 0;
      if (s.replace) out[s.replace.type] += s.attacks * Math.max(0, extra);
      if (s.bonus) out[s.bonus.type] += s.attacks * resolveAmount(u, s.bonus.amt);
    }
  }
  return out;
}

// Shield and healing one unit gets per cast (adds to its effective HP).
function selfSustainPerCast(u) {
  let v = 0;
  for (const s of u.ability?.steps || []) {
    if ((s.t === 'shield' || s.t === 'heal') && (s.to === 'self' || s.to?.startsWith('ally'))) v += resolveAmount(u, s.amt);
    if (s.t === 'maxhp') v += resolveAmount(u, s.amt);
  }
  return v;
}

// Damage of each passive "on attack" effect, averaged per attack.
function passivePerAttack(u) {
  const out = { phys: 0, magic: 0, true: 0, replaceAd: 0 };
  for (const p of u.ability?.onAttack || []) {
    if (p.minStar && u.star < p.minStar) continue;
    if (p.bonus) out[p.bonus.type] += resolveAmount(u, p.bonus.amt);
    if (p.everyN && p.replace) {
      out[p.replace.type] += resolveAmount(u, p.replace.amt) / p.everyN;
      out.replaceAd += 1 / p.everyN;
    }
    if (p.everyN && p.doubleStrike) out.phys += u.ad / p.everyN;
    if (p.bleed) out.phys += resolveAmount(u, p.bleed.amt) * 0.6; // most of each bleed lands before the fight ends
    if (p.replaceAdj) {
      out.phys += resolveAmount(u, p.replaceAdj.amt) * 1.8;
      out.replaceAd += 1;
    }
    if (p.splashAdj) out.phys += u.ad * (Array.isArray(p.splashAdj) ? p.splashAdj[u.star - 1] : p.splashAdj) * 1.2;
  }
  return out;
}

// One unit summarised as two numbers per damage type.
export function unitProfile(u, enemyBoard, fightLength = 22) {
  const as = Math.min(5, u.baseAs * (1 + u.asBonus));
  const cf = critFactor(u);
  const amp = 1 + u.amp;
  const pa = passivePerAttack(u);
  const autoPhys = (u.ad * cf * (1 - pa.replaceAd) + pa.phys) * as * amp;
  const autoMagic = pa.magic * as * amp;
  const mps = manaPerSecond(u, 120);
  const castTime = u.ability?.castTime ?? 0.5;
  const cycle = u.ability?.passiveOnly ? Infinity : u.maxMana / Math.max(0.1, mps) + castTime;
  const firstCast = u.ability?.passiveOnly ? Infinity : Math.max(0, u.maxMana - u.startMana) / Math.max(0.1, mps);
  const casts = Number.isFinite(cycle) ? Math.max(0, Math.floor((fightLength - firstCast) / cycle) + 1) : 0;
  const perCast = abilityDamagePerCast(u, enemyBoard);
  const castShare = Number.isFinite(cycle) ? castTime / cycle : 0;
  const dps = {
    phys: autoPhys * (1 - castShare) + (perCast.phys * amp * casts) / fightLength,
    magic: autoMagic * (1 - castShare) + (perCast.magic * amp * casts) / fightLength,
    true: (perCast.true * casts) / fightLength,
  };
  const sustain = selfSustainPerCast(u) * Math.min(casts, 3) + u.omnivamp * (dps.phys + dps.magic) * 0.6 * fightLength * 0.5;
  let shields = 0;
  if (u.flags.vanguard) shields += u.flags.vanguard * u.maxHp * 1.5;
  if (u.flags.startShieldPct) shields += u.flags.startShieldPct.pct * u.maxHp;
  if (u.flags.lowHpShield) shields += u.flags.lowHpShield.shieldPct * u.maxHp;
  const hp = u.maxHp + shields + sustain;
  const drMult = 1 / (1 - u.dr);
  return {
    dps,
    hp,
    ehpPhys: hp * (1 + u.armor / 100) * drMult,
    ehpMagic: hp * (1 + u.mr / 100) * drMult,
    firstCast,
    cycle,
    casts,
    mps,
    as,
  };
}

// ---------------------------------------------------------------------------------------------
// Level 1: quick equation
// ---------------------------------------------------------------------------------------------
export function quickScore(set, boardA, boardB) {
  const A = buildTeam(set, 0, boardA).units;
  const B = buildTeam(set, 1, boardB).units;
  const side = (mine, theirs) => {
    const profiles = mine.map((u) => unitProfile(u, theirs));
    const avgArmor = theirs.reduce((s, u) => s + u.armor, 0) / Math.max(1, theirs.length);
    const avgMr = theirs.reduce((s, u) => s + u.mr, 0) / Math.max(1, theirs.length);
    const dps = profiles.reduce((s, p) => s + p.dps.phys * resistMult(avgArmor) + p.dps.magic * resistMult(avgMr) + p.dps.true, 0);
    return { profiles, dps };
  };
  const a = side(A, B);
  const b = side(B, A);
  // effective HP of each team against the other team's damage mix
  const mix = (profiles) => {
    const t = profiles.reduce((acc, p) => ({ phys: acc.phys + p.dps.phys, magic: acc.magic + p.dps.magic, tr: acc.tr + p.dps.true }), { phys: 0, magic: 0, tr: 0 });
    const tot = t.phys + t.magic + t.tr || 1;
    return { phys: t.phys / tot, magic: t.magic / tot, tr: t.tr / tot };
  };
  const ehp = (profiles, enemyMix) => profiles.reduce((s, p) => s + 1 / (enemyMix.phys / p.ehpPhys + enemyMix.magic / p.ehpMagic + enemyMix.tr / p.hp), 0);
  const ehpA = ehp(a.profiles, mix(b.profiles));
  const ehpB = ehp(b.profiles, mix(a.profiles));
  const timeToWipeB = ehpB / Math.max(1e-6, a.dps); // how long A needs to kill all of B
  const timeToWipeA = ehpA / Math.max(1e-6, b.dps);
  const lnRatio = Math.log(timeToWipeA / timeToWipeB);
  const { k, b: bias } = CALIBRATION.quick;
  return {
    winA: logistic(k * lnRatio + bias),
    dpsA: a.dps,
    dpsB: b.dps,
    ehpA,
    ehpB,
    timeToWipeA,
    timeToWipeB,
    score: lnRatio,
    unitsA: A.map((u, i) => ({ name: u.name, ...summary(a.profiles[i]) })),
    unitsB: B.map((u, i) => ({ name: u.name, ...summary(b.profiles[i]) })),
  };
}
const summary = (p) => ({
  dps: Math.round(p.dps.phys + p.dps.magic + p.dps.true),
  ehpPhys: Math.round(p.ehpPhys),
  ehpMagic: Math.round(p.ehpMagic),
  firstCast: Math.round(p.firstCast * 10) / 10,
});

// ---------------------------------------------------------------------------------------------
// Level 2: event equations
// ---------------------------------------------------------------------------------------------
const WINDUP_AVG = (SIM_RULES.attackWindup[0] + SIM_RULES.attackWindup[1]) / 2;
// Longest stretch of fight treated as one piece (seconds). Exported so the speed/accuracy trade-off
// can be measured (scripts/speed-tune.mjs).
export const TUNING = { maxPiece: 0.5 };
const THRESHOLDS = [0.6, 0.5, 0.4]; // HP fractions where items and traits trigger

// All the damage one unit's attacks do over `n` attacks, as a list of hits to apply later.
function attackBundle(F, u, tgt, n, manaExtra = 0) {
  const AD = effAD(F, u);
  const AP = effAP(F, u);
  const amt = (a) => resolveAmount(u, a, AD, AP);
  const hits = [];
  u.lastHit = tgt;
  const onAtk = (u.ability.onAttack || []).filter((p) => !p.minStar || u.star >= p.minStar);
  let nNorm = n;
  const emp = u.empower && u.empower.left > 0 ? u.empower : null;
  if (emp) {
    const nEmp = Math.min(n, emp.left);
    if (emp.replace) {
      hits.push([tgt, amt(emp.replace.amt) * nEmp, emp.replace.type, 'attack', nEmp]);
      if (emp.armorShred) tgt.armorFlatLoss += emp.armorShred * nEmp;
      nNorm -= nEmp;
    }
    if (emp.bonus) hits.push([tgt, amt(emp.bonus.amt) * nEmp, emp.bonus.type, 'ability', nEmp]);
    emp.left -= nEmp;
  }
  const replAdj = onAtk.find((p) => p.replaceAdj);
  const everyN = onAtk.find((p) => p.everyN);
  if (nNorm > 0) {
    if (replAdj) {
      for (const e of enemiesWithin(F, u, u.hex, 1)) hits.push([e, amt(replAdj.replaceAdj.amt) * nNorm, replAdj.replaceAdj.type, 'attack', nNorm]);
    } else if (everyN && everyN.replace) {
      const f = 1 / everyN.everyN;
      hits.push([tgt, AD * nNorm * (1 - f), 'phys', 'attack', nNorm * (1 - f)]);
      hits.push([tgt, amt(everyN.replace.amt) * nNorm * f, everyN.replace.type, u.precision ? 'ability' : 'attackNoCrit', nNorm * f]);
    } else {
      hits.push([tgt, AD * nNorm, 'phys', 'attack', nNorm]);
    }
  }
  if (everyN && everyN.doubleStrike) {
    hits.push([tgt, (AD * n) / everyN.everyN, 'phys', 'attack', n / everyN.everyN]);
    u.stackAs += (everyN.asStack * n) / everyN.everyN;
  }
  for (const p of onAtk) {
    if (p.bonus) hits.push([tgt, amt(p.bonus.amt) * n, p.bonus.type, 'onhit', n]);
    if (p.heal) heal(F, u, amt(p.heal) * n);
    if (p.splashAdj) {
      const pct = Array.isArray(p.splashAdj) ? p.splashAdj[u.star - 1] : p.splashAdj;
      for (const e of enemiesWithin(F, u, tgt.hex, 1)) if (e !== tgt) hits.push([e, AD * pct * n, 'phys', 'onhit', n]);
    }
    if (p.bleed) tgt.dots.push({ src: u, rate: (amt(p.bleed.amt) * n) / p.bleed.dur, until: F.t + p.bleed.dur, type: 'phys', kind: 'dot', bleed: true });
    if (p.shred) tgt.shred = { pct: p.shred, until: F.t + p.dur };
    if (p.wave) for (const h of hexesOnLine(u.hex, tgt.hex)) {
      const e = F.units[F.occ[h]];
      if (e && e.alive && e.team !== u.team && e !== tgt) hits.push([e, amt(p.wave.amt) * n, p.wave.type, 'onhit', n]);
    }
  }
  for (const p of u.onAttackExtra) {
    if (p.bonus) hits.push([tgt, amt(p.bonus.amt) * n, p.bonus.type, 'onhit', n]);
    if (p.heal) heal(F, u, amt(p.heal) * n);
  }
  const extra = buffSum(F, u, 'extraHit');
  if (extra > 0) hits.push([tgt, extra * n, 'phys', 'onhit', n]);
  // stacking effects
  const fl = u.flags;
  if (fl.asPerAttack) u.stackAs += fl.asPerAttack * n;
  if (fl.adPerAttack && u.stacks.kraken < fl.adPerAttack.max) {
    const k = Math.min(n, fl.adPerAttack.max - u.stacks.kraken);
    u.stacks.kraken += k;
    u.stackAdPct += fl.adPerAttack.pct * k;
    if (u.stacks.kraken >= fl.adPerAttack.max) u.stackAs += fl.adPerAttack.asAtMax;
  }
  if (fl.titanStacks && u.stacks.titan < fl.titanStacks.max) {
    const k = Math.min(n, fl.titanStacks.max - u.stacks.titan);
    u.stacks.titan += k;
    u.stackAdPct += fl.titanStacks.ad * k;
    u.stackAp += fl.titanStacks.ap * k;
  }
  if (fl.asPerAttackStack && u.stacks.rapid < fl.asPerAttackStack.max) {
    const k = Math.min(n, fl.asPerAttackStack.max - u.stacks.rapid);
    u.stacks.rapid += k;
    u.stackAs += fl.asPerAttackStack.pct * k;
  }
  u.attacks += n;
  // Mana comes in whole attacks (10 mana per attack, not 1 per tenth of an attack), so a mana bar
  // fills on the same attack it would in the game.
  u.atkAcc = (u.atkAcc || 0) + n + manaExtra;
  const whole = Math.floor(u.atkAcc + 1e-9);
  u.atkAcc -= whole;
  if (u.castLock <= F.t) u.mana += u.manaPerAttack * whole;
  return hits;
}

// Damage per second unit u currently puts on its target (after the target's armor/MR), for timing.
function dpsOn(F, u, tgt) {
  const as = effAS(F, u);
  const emp = u.empower && u.empower.left > 0 ? u.empower : null;
  let raw = effAD(F, u);
  let type = 'phys';
  if (emp && emp.replace) {
    raw = resolveAmount(u, emp.replace.amt, effAD(F, u), effAP(F, u));
    type = emp.replace.type;
  }
  return as * mitigate(F, u, tgt, raw, type, 'attack').post;
}

// Time until the mana bar is full, counting mana from attacks in whole attacks plus steady regen.
function timeToFullMana(u, as, instantAttacks) {
  const need = u.maxMana + u.reave - u.mana;
  if (need <= 1e-6) return Infinity; // already full: it casts as soon as it is in range
  const r = u.regen + u.manaPerSecond;
  const mpa = u.manaPerAttack;
  if (mpa <= 0 || as <= 0) return r > 0 ? need / r : Infinity;
  // progress toward the next whole attack (an attack landing right at engagement counts as done)
  const acc = (u.atkAcc || 0) + instantAttacks;
  let prevT = 0;
  for (let k = 1; k <= 60; k++) {
    const tk = Math.max(0, (k - acc) / as); // time when the k-th next whole attack has landed
    // between attacks, regen alone may finish the bar
    if (r > 0) {
      const tr = (need - mpa * (k - 1)) / r;
      if (tr >= prevT && tr <= tk) return tr;
    }
    if (mpa * k + r * tk >= need) return tk;
    prevT = tk;
  }
  return Infinity;
}

export function eventFight(set, boardA, boardB, opts = {}) {
  const F = createFight(set, boardA, boardB, 1, { expected: true, record: !!opts.record });
  // With no jitter, ties are broken the same way every time and every first attack takes the
  // average wind-up. With a jitter seed, wind-ups and ties vary a little (crits stay averaged).
  const jitter = opts.jitterSeed != null ? mulberry32(opts.jitterSeed) : null;
  F.rand = jitter || (() => 0.5);
  for (const u of F.units) u.engageAt = null;
  let pieces = 0;
  const alive = (team) => F.units.some((u) => u.alive && u.team === team);
  while (F.t < SIM_RULES.maxTime && alive(0) && alive(1)) {
    pieces++;
    const t0 = F.t;
    // 1. Decide what every unit is doing right now. Units act in alternating team order, and the team
    // that goes first switches every piece, so neither side gets to cast first by default.
    const attackers = [];
    const ta = F.units.filter((u) => u.alive && u.team === pieces % 2);
    const tb = F.units.filter((u) => u.alive && u.team !== pieces % 2);
    const order = [];
    for (let i = 0; i < Math.max(ta.length, tb.length); i++) {
      if (ta[i]) order.push(ta[i]);
      if (tb[i]) order.push(tb[i]);
    }
    for (const u of order) {
      if (!u.alive) continue;
      u._moving = false;
      if (isStunned(F, u) || u.castLock > t0) continue;
      if (u.tauntBy && u.tauntUntil > t0 && u.tauntBy.alive) setTarget(F, u, u.tauntBy);
      else if (!u.target || !u.target.alive || !isTargetable(F, u.target)) {
        setTarget(F, u, pickTarget(F, u));
        u.engageAt = null;
      }
      const tgt = u.target;
      if (!tgt) continue;
      const inRange = DIST[u.hex][tgt.hex] <= effRange(F, u);
      if (inRange && !u.ability.passiveOnly && u.mana >= u.maxMana + u.reave) {
        cast(F, u);
        continue;
      }
      if (inRange) {
        if (u.engageAt == null) {
          const [lo, hi] = SIM_RULES.attackWindup;
          u.engageAt = t0 + (jitter ? lo + (hi - lo) * jitter() : WINDUP_AVG) / effAS(F, u);
          u.firstHitPending = true; // the first attack lands whole at engageAt, then attacks flow at the attack rate
        }
        attackers.push(u);
      } else {
        u.engageAt = null;
        u._moving = true;
        if (u.moveCd <= 1e-9) {
          const re = pickTarget(F, u);
          if (re) setTarget(F, u, re);
          const blocked = new Uint8Array(N_HEX);
          for (let h = 0; h < N_HEX; h++) blocked[h] = F.occ[h] !== -1 ? 1 : 0;
          const nxt = firstStepToward(u.hex, u.target.hex, effRange(F, u), blocked);
          if (nxt >= 0 && nxt !== u.hex) moveTo(F, u, nxt);
          u.moveCd = SIM_RULES.hexMoveTime;
        }
      }
    }
    // Spells cast this moment may have killed someone's target.
    for (let i = attackers.length - 1; i >= 0; i--) {
      const u = attackers[i];
      if (!u.alive || !u.target || !u.target.alive || F.t > t0) attackers.splice(i, 1);
    }
    // 2. Find the next event.
    let next = t0 + TUNING.maxPiece;
    const incoming = new Map();
    for (const u of attackers) {
      const tgt = u.target;
      const start = Math.max(t0, u.engageAt);
      if (start > t0 + 1e-9) next = Math.min(next, start);
      incoming.set(tgt, (incoming.get(tgt) || 0) + dpsOn(F, u, tgt));
      if (!u.ability.passiveOnly) {
        const tFill = timeToFullMana(u, effAS(F, u), u.firstHitPending ? 1 : 0);
        if (Number.isFinite(tFill)) next = Math.min(next, start + tFill);
      }
      if (u.empower && u.empower.left > 0) next = Math.min(next, start + u.empower.left / effAS(F, u));
    }
    for (const u of F.units) {
      if (!u.alive) continue;
      const inc = incoming.get(u) || 0;
      if (inc > 0) {
        const buffer = u.hp + u.shields.reduce((s, x) => s + x.val, 0);
        next = Math.min(next, t0 + buffer / inc);
        for (const thr of THRESHOLDS) if (u.hp - thr * u.maxHp > 1) next = Math.min(next, t0 + (u.hp - thr * u.maxHp) / inc);
      }
      if (u.castLock > t0) next = Math.min(next, u.castLock);
      if (u.stunUntil > t0) next = Math.min(next, u.stunUntil);
      if (u._moving) next = Math.min(next, t0 + Math.max(1e-3, u.moveCd));
      next = Math.min(next, u.nextSecond);
      if (!u.ability.passiveOnly && u.regen + u.manaPerSecond > 0 && u.castLock <= t0 && u.mana < u.maxMana + u.reave - 1e-6) {
        next = Math.min(next, t0 + Math.max(0, u.maxMana + u.reave - u.mana) / (u.regen + u.manaPerSecond));
      }
      for (const s of u.shields) next = Math.min(next, s.until);
    }
    for (const s of F.scheduled) next = Math.min(next, s.at);
    if (t0 >= SIM_RULES.overtimeStart - 1) next = Math.min(next, Math.floor(t0) + 1);
    next = Math.min(next, SIM_RULES.maxTime);
    const dt = Math.max(1e-3, next - t0);

    // 3. Everyone acts at the same time for this piece: collect all hits first, then apply them.
    const bundles = [];
    for (const u of attackers) {
      const active = Math.max(0, t0 + dt - Math.max(t0, u.engageAt));
      if (active <= 0 && !(u.firstHitPending && u.engageAt <= t0 + dt + 1e-9)) continue;
      let n = effAS(F, u) * active;
      let manaExtra = 0;
      if (u.firstHitPending) {
        // The first attack lands whole at engagement. For damage, half an attack is added so the
        // smooth damage curve sits in the middle of the game's step curve; for mana the whole
        // attack counts, so the mana bar fills on the right attack.
        n += 0.5;
        manaExtra = 0.5;
        u.firstHitPending = false;
      }
      bundles.push([u, attackBundle(F, u, u.target, n, manaExtra)]);
    }
    for (const [u, hits] of bundles) for (const [tgt, raw, type, kind, n] of hits) if (tgt.alive) dealDamage(F, u, tgt, raw, type, kind, n);
    for (const u of F.units) {
      if (!u.alive) continue;
      if (u.dots.length) {
        for (const d of u.dots) {
          if (d.until <= t0) continue;
          const frac = Math.min(dt, d.until - t0);
          if (d.type === 'heal') heal(F, u, -d.rate * frac);
          else {
            let victim = u;
            if (d.follow && d.src.alive && d.src.target && d.src.target.alive) victim = d.src.target;
            dealDamage(F, d.src, victim, d.rate * frac, d.type, 'dot');
          }
          if (!u.alive) break;
        }
        u.dots = u.dots.filter((d) => d.until > t0 + dt);
        if (!u.alive) continue;
      }
      let burnPct = 0;
      for (const key in u.burns) if (u.burns[key].until > t0) burnPct += u.burns[key].pct;
      if (burnPct > 0) dealDamage(F, u, u, burnPct * u.maxHp * dt, 'true', 'burn');
      if (!u.alive) continue;
      if (!isStunned(F, u) && u.castLock <= t0) u.mana += (u.regen + u.manaPerSecond) * dt;
      if (u._moving) u.moveCd -= dt;
    }
    F.t = t0 + dt;
    // 4. Events that happen at the end of the piece.
    for (const u of F.units) {
      if (!u.alive) continue;
      if (F.t >= u.nextSecond - 1e-9) {
        u.nextSecond += 1;
        perSecond(F, u);
      }
      if (u.shields.length) {
        const ended = u.shields.filter((s) => s.until <= F.t + 1e-9 && s.onEnd);
        u.shields = u.shields.filter((s) => s.until > F.t + 1e-9 && s.val > 0);
        for (const s of ended) shieldEndedPublic(F, u, s);
      }
    }
    if (F.scheduled.length) {
      const due = F.scheduled.filter((s) => s.at <= F.t + 1e-9);
      F.scheduled = F.scheduled.filter((s) => s.at > F.t + 1e-9);
      for (const d of due) {
        if (!d.u.alive) continue;
        d.u.attacksDuringCast = d.u.attacks - d.attacksAtStart;
        for (const s of d.steps) execStep(F, d.u, s);
      }
    }
    if (F.record) F.frames.push({ t: Math.round(F.t * 100) / 100, u: F.units.map((u) => [u.hex, Math.max(0, Math.round(u.hp)), Math.round(u.maxHp), u.alive ? 1 : 0, Math.round(u.mana), Math.round(u.maxMana + u.reave), Math.round(u.shields.reduce((a, s) => a + s.val, 0))]) });
    if (pieces > 4000) break;
  }
  const frac = (team) => {
    const us = F.units.filter((u) => u.team === team && !u.summon);
    const max = us.reduce((s, u) => s + u.maxHp, 0) || 1;
    return F.units.filter((u) => u.team === team && u.alive).reduce((s, u) => s + u.hp, 0) / max;
  };
  const fa = frac(0);
  const fb = frac(1);
  const a = alive(0);
  const b = alive(1);
  const winner = a && !b ? 0 : b && !a ? 1 : -1;
  const margin = fa - fb;
  const { k, b: bias } = CALIBRATION.event;
  return {
    winner,
    margin,
    winA: logistic(k * margin + bias),
    time: F.t,
    pieces,
    hpLeftA: fa,
    hpLeftB: fb,
    survivors: [0, 1].map((tm) => F.units.filter((u) => u.alive && u.team === tm).length),
    units: F.units.map((u) => ({ uid: u.uid, name: u.name, team: u.team, alive: u.alive, hp: u.hp, maxHp: u.maxHp, dmgDealt: u.dmgDealt, casts: u.casts, summon: !!u.summon })),
    frames: F.frames,
    events: F.events,
  };
}

// The event equations run a handful of times with slightly different attack timings and tie-breaks.
// TFT fights can hinge on a race decided by a fraction of a second, so one averaged run can land on
// the wrong side of it; averaging a few runs shows how fragile the result is.
export function predictEvent(set, boardA, boardB, runs = 7) {
  const base = eventFight(set, boardA, boardB);
  const margins = [base.margin];
  for (let i = 1; i < runs; i++) margins.push(eventFight(set, boardA, boardB, { jitterSeed: 1000 + i * 7919 }).margin);
  const { k, b } = CALIBRATION.ensemble;
  const winA = margins.reduce((s, m) => s + logistic(k * m + b), 0) / margins.length;
  const meanMargin = margins.reduce((s, m) => s + m, 0) / margins.length;
  return { winA, margins, meanMargin, base };
}
