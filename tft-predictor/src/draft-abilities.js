// Automatic spell translator: turns a champion's resolved spell text into effect steps.
//
// Every new set brings ~60 new spells, and translating them by hand is what made earlier TFT
// simulators die. This reads the tooltip text ("dealing 145/220/380 [AD] physical damage to enemies
// within 2 hexes and Stunning them for 1.5 seconds") and drafts the same kind of steps that
// src/abilities18.js holds. Anything it can't read is listed so a person can finish it by hand.
//
// It recognises: damage (with target patterns), shields, heals (instant or over time), stuns,
// attack-speed buffs, "next N attacks" empowerment, leaps, taunts, and "Passive: every Nth attack".

const NUM = String.raw`\d+(?:\.\d+)?%?`;
const LIST = String.raw`${NUM}(?:\s*\/\s*${NUM})*`;
const AMOUNT_PART = String.raw`(${LIST})\s*(?:\[(\w+)\])?`;
const AMOUNT = String.raw`${AMOUNT_PART}(?:\s*\+\s*${AMOUNT_PART})*`;

const SCALE = { AD: 'ad', AP: 'ap', Health: 'hp', Armor: 'armor', MR: 'mr' };

function parseList(s) {
  return s.split('/').map((x) => parseFloat(x)).slice(0, 3);
}

// "145/220/380 [AD] + 10/15/25 [AP]" -> { ad: [...], ap: [...] }
export function parseAmount(text) {
  const out = {};
  const re = new RegExp(String.raw`(${LIST})\s*(?:\[(\w+)\])?`, 'g');
  let m;
  while ((m = re.exec(text))) {
    const vals = parseList(m[1]);
    if (!vals.length || vals.some(Number.isNaN)) continue;
    while (vals.length < 3) vals.push(vals[vals.length - 1]);
    const key = SCALE[m[2]] || (m[2] ? 'flat' : 'flat');
    out[key] = vals;
  }
  return out;
}

function targetFrom(sentence) {
  const s = sentence.toLowerCase();
  let m;
  if (/all enemies/.test(s)) return 'all';
  if ((m = s.match(/(\d+) (?:nearest|closest|nearby) enem/))) return `near:${m[1]}`;
  if ((m = s.match(/the (?:target|current target) and the (?:other )?(?:nearest|closest) enem/))) return 'nearT:2';
  if (/most enemies in a line|in a line|in line|through the largest group|line/.test(s)) return 'line';
  if ((m = s.match(/most surrounding enemies[^.]*?(\d+) hex radius/)) || (m = s.match(/largest group[^.]*?within (\d+) hex/))) return `densest:${m[1]}`;
  if (/cone/.test(s)) return 'cone:2';
  if ((m = s.match(/(\d+) hex radius/))) return /around (?:him|her|them|itself|themselves)|around self/.test(s) ? `aoeS:${m[1]}` : `aoeT:${m[1]}`;
  if ((m = s.match(/(?:enemies )?within (\d+) hex/))) return /of the target|around the target|explosion|of them|epicenter/.test(s) ? `aoeT:${m[1]}` : `aoeS:${m[1]}`;
  if (/adjacent enemies|enemies adjacent to (?:him|her|them)/.test(s) && !/adjacent to the target/.test(s)) return 'aoeS:1';
  if (/adjacent to the target|adjacent enemies of the target/.test(s)) return 'adjT';
  if (/lowest (?:percent )?health enemy/.test(s)) return 'lowestHp:3';
  if (/farthest|furthest/.test(s)) return 'farthest:8';
  return 'target';
}

export function draftAbility(unit) {
  const text = (unit.abilityText || '').replace(/\r/g, '');
  const steps = [];
  const onAttack = [];
  const perSecond = [];
  const everyNth = { n: 0, steps: [] };
  const unread = [];
  const castTime = 0.5;
  let passiveOnly = false;
  // Split into "Passive:" and "Active:" parts when both exist; otherwise everything is active.
  const parts = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  let seenAdaptor = false;
  for (const part of parts) {
    const isPassive = /^Passive:/i.test(part);
    let body = part.replace(/^(Passive|Active):\s*/i, '');
    // "Adaptor" units list two forms; keep the first one. Skip lines that need a trait or define a keyword.
    if (/^Adaptor\s*\[(AD|AP)\]:/i.test(body)) {
      if (seenAdaptor) continue;
      seenAdaptor = true;
      body = body.replace(/^Adaptor\s*\[(AD|AP)\]:\s*/i, '');
    }
    if (/^(\w+ Buff:|\w+ Bonus:|Burn:|Wound:|Shred:|Sunder:|Slow:|Mana Reave:|Vulnerable:)/i.test(body)) continue;
    const sentences = body.split(/(?<=\.)\s+(?=[A-Z])/);
    let prevPattern = 'target';
    let prevCount = null;
    for (const raw of sentences) {
      const s = raw.replace(/^Adaptor\s*\[AD\]:\s*/i, '');
      let used = false;
      // Conditional extras ("If ...", "... instead", "If the moon is full") are left to a person.
      if (/^If\b|\binstead\b|^When this kills/i.test(s)) {
        unread.push(s);
        continue;
      }
      // "Every 4th cast ..." effects happen on every Nth cast only.
      const nth = s.match(/^Every (\d+)(?:st|nd|rd|th) cast\b/i);
      const target = nth ? (everyNth.steps) : steps;
      if (nth) everyNth.n = Number(nth[1]);
      // Counts: "9 moonshards", "swipe 5 times", "bounces 8 times", "Spawn 2/2/4 plants", "2 soldiers".
      const cm = s.match(/\b(\d+(?:\/\d+){0,3})\s+(?:\[\w+\]\s+)?(times|moonshards|orbs|plants|soldiers|stars|butterflies|feathers|leaves|mushrooms|axes|kunai|clusters|bounces|riders|javelins|missiles|bolts|shards|spirits|daggers|knives|blades)\b/i)
        || s.match(/\bbounces (\d+) times\b/i);
      const count = cm ? parseList(cm[1]) : prevCount;
      prevCount = cm ? count : null;
      let lastTargets = 'target';
      // a sentence like "It deals ..." refers back to the shape named in the previous sentence
      const ctx = /^(It|They|These|Enemies hit|Each)\b/.test(s) ? prevPattern : 'target';
      prevPattern = targetFrom(s) !== 'target' ? targetFrom(s) : prevPattern;
      if (isPassive) {
        let m;
        if ((m = s.match(/every (third|3rd|second|2nd|fourth|4th) attack .*?(?:deals?|dealing) (.+?) (physical|magic|true) damage/i))) {
          const n = { third: 3, '3rd': 3, second: 2, '2nd': 2, fourth: 4, '4th': 4 }[m[1].toLowerCase()];
          onAttack.push({ everyN: n, replace: { amt: parseAmount(m[2]), type: m[3].toLowerCase() === 'physical' ? 'phys' : m[3].toLowerCase() } });
          used = true;
        } else if ((m = s.match(/attacks? (?:deal|deals) (.+?) bonus (physical|magic|true) damage/i))) {
          onAttack.push({ bonus: { amt: parseAmount(m[1]), type: m[2].toLowerCase() === 'physical' ? 'phys' : m[2].toLowerCase() } });
          used = true;
        } else if (/^every second/i.test(s)) {
          const h = s.match(new RegExp(String.raw`restore (${AMOUNT}) (?:Health|max Health)`, 'i'));
          const d = s.match(new RegExp(String.raw`deal (${AMOUNT}) (physical|magic|true) damage`, 'i'));
          perSecond.push(...(h ? [{ t: 'heal', to: 'self', amt: parseAmount(h[1]) }] : []), ...(d ? [{ t: 'dmg', to: targetFrom(s.slice(d.index)), amt: parseAmount(d[1]), type: d[d.length - 1].toLowerCase() === 'physical' ? 'phys' : d[d.length - 1].toLowerCase() }] : []));
          used = !!(h || d);
        }
        if (!used) unread.push(s);
        continue;
      }
      // damage
      const dmgRe = new RegExp(String.raw`(?:deal(?:ing|s)?|take|takes)\s+(?:a total of\s+)?(${AMOUNT})\s+(physical|magic|true) damage`, 'gi');
      let m;
      while ((m = dmgRe.exec(s))) {
        const type = m[m.length - 1].toLowerCase() === 'physical' ? 'phys' : m[m.length - 1].toLowerCase();
        const amt = parseAmount(m[1]);
        if (/instead/.test(s.slice(m.index - 40, m.index))) continue; // "instead" variants are conditions
        const after = s.slice(m.index);
        lastTargets = targetFrom(after.length > 20 ? after : s);
        if (lastTargets === 'target') lastTargets = targetFrom(s) !== 'target' ? targetFrom(s) : ctx;
        if (/^(Leap|Jump|Dash|Lunge)\b/i.test(s) || /\b(?:leap|jump)s? to\b/i.test(s)) lastTargets = 'target';
        // "These attacks are replaced with ... that deal X damage": the damage belongs to the empowered attacks
        const emp = steps.find((x) => x.t === 'empower');
        if (emp && /replaced/i.test(s)) {
          emp.replace = { amt, type };
          used = true;
          continue;
        }
        // "each" damage is multiplied by the count ("9 moonshards ... dealing 55 each")
        let amount = amt;
        // only the damage clause that says "each" (right around it) is multiplied
        const clause = s.slice(Math.max(0, m.index - 25), m.index + m[0].length + 20);
        const each = /\beach\b/i.test(clause);
        if (each && count) {
          amount = {};
          for (const [k, v] of Object.entries(amt)) amount[k] = v.map((x, i) => x * (count[Math.min(i, count.length - 1)] || 1));
        }
        const split = /split|spread|bounce/i.test(s) || (each && count && /among|nearby enemies/i.test(s));
        if (/over (\d+(?:\.\d+)?) seconds/i.test(after)) {
          const dur = parseFloat(after.match(/over (\d+(?:\.\d+)?) seconds/i)[1]);
          target.push({ t: 'dot', to: lastTargets, amt: amount, dur, type, split });
        } else target.push({ t: 'dmg', to: lastTargets, amt: amount, type, split });
        used = true;
      }
      // shield
      const sh = s.match(new RegExp(String.raw`(?:gain|grant|granting)s?\s+(?:allies\s+)?(${AMOUNT})\s+(?:\[\w+\]\s*)*Shield(?:.*?for (\d+(?:\.\d+)?) seconds)?`, 'i'));
      if (sh) {
        target.push({ t: 'shield', to: /allies|ally/i.test(s) && !/to (?:\w+ )?(?:shen|self)/i.test(s) ? 'allyLowest:1' : 'self', amt: parseAmount(sh[1]), dur: sh[sh.length - 1] ? parseFloat(sh[sh.length - 1]) : 4 });
        used = true;
      }
      // heal
      const he = s.match(new RegExp(String.raw`(?:restore|restoring|heal|healing)s?\s+(?:for\s+)?(${AMOUNT})\s+(?:\[\w+\]\s*)*(?:Health|max Health)?(?:.*?over (\d+(?:\.\d+)?) seconds)?`, 'i'));
      if (he && !/damage dealt/i.test(s)) {
        const step = { t: 'heal', to: /lowest|allies/i.test(s.slice(he.index)) && !/restoring/i.test(s) ? 'allyLowest:2' : 'self', amt: parseAmount(he[1]) };
        if (he[he.length - 1]) step.over = parseFloat(he[he.length - 1]);
        target.push(step);
        used = true;
      }
      // stun
      const st = s.match(new RegExp(String.raw`Stun(?:ning|s)?\b[^.]*?for (${LIST}) seconds?`, 'i'));
      if (st) {
        const durs = parseList(st[1]);
        target.push({ t: 'stun', to: lastTargets !== 'target' || !/stunning them|stun them/i.test(s) ? targetFrom(s) : lastTargets, dur: durs.length === 1 ? durs[0] : durs });
        used = true;
      }
      // attack speed for the next N attacks (empower) or for a time (buff)
      const asm = s.match(new RegExp(String.raw`gain (${LIST})\s*(?:\[\w+\]\s*)?(?:bonus |decaying )?Attack Speed(?: for the next (\d+) attacks| for (\d+(?:\.\d+)?) seconds)?`, 'i'));
      const nextN = s.match(/next (\d+) attacks?/i);
      if (asm) {
        const v = parseList(asm[1]).map((x) => x / 100);
        if (asm[2] || nextN) steps.push({ t: 'empower', attacks: Number(asm[2] || nextN[1]), as: v[0] });
        else steps.push({ t: 'buff', to: 'self', stat: 'as', val: v.length === 1 ? v[0] : v, dur: asm[3] ? parseFloat(asm[3]) : 999 });
        used = true;
      }
      const nextAtk = s.match(new RegExp(String.raw`next (\d+) attacks?[^.]*?deal (${AMOUNT}) (?:bonus )?(physical|magic|true) damage`, 'i'));
      if (nextAtk) {
        const type = nextAtk[nextAtk.length - 1].toLowerCase() === 'physical' ? 'phys' : nextAtk[nextAtk.length - 1].toLowerCase();
        const existing = [...steps].reverse().find((x) => x.t === 'empower');
        const bonus = { amt: parseAmount(nextAtk[2]), type };
        if (/replaced/i.test(s)) {
          if (existing) existing.replace = bonus;
          else steps.push({ t: 'empower', attacks: Number(nextAtk[1]), replace: bonus });
        } else if (existing) existing.bonus = bonus;
        else steps.push({ t: 'empower', attacks: Number(nextAtk[1]), bonus });
        // the generic damage regex may have caught the same numbers; drop that duplicate
        const dup = steps.findIndex((x) => x.t === 'dmg' && JSON.stringify(x.amt) === JSON.stringify(bonus.amt));
        if (dup >= 0) steps.splice(dup, 1);
        used = true;
      }
      if (/^(Leap|Jump|Dash|Lunge)\b/i.test(s) || /\b(?:leap|jump)s? to\b/i.test(s)) {
        const to = /lowest percent/i.test(s) ? 'lowestPct:3' : /lowest/i.test(s) ? 'lowestHp:3' : /farthest|furthest/i.test(s) ? 'farthest:3' : /largest group|most enemies/i.test(s) ? 'densestWithin:3' : null;
        if (to) {
          steps.unshift({ t: 'leap', to });
          used = true;
        }
      }
      if (/\bTaunt/i.test(s)) {
        steps.push({ t: 'taunt', r: 2, dur: 2 });
        used = true;
      }
      if (!used) unread.push(s);
    }
  }
  if (!steps.length && onAttack.length) passiveOnly = true;
  if (!steps.length && !onAttack.length) {
    steps.push({ t: 'dmg', to: 'target', amt: { ad: [200, 300, 450] }, type: 'phys' });
    unread.push('(nothing recognised: placeholder damage used)');
  }
  return {
    castTime,
    steps,
    onAttack: onAttack.length ? onAttack : undefined,
    perSecond: perSecond.length ? perSecond : undefined,
    everyNthCast: everyNth.n && everyNth.steps.length ? { n: everyNth.n, steps: everyNth.steps } : undefined,
    passiveOnly,
    fidelity: 'auto',
    unread,
  };
}

export function draftAll(set) {
  const out = {};
  for (const u of Object.values(set.units)) out[u.id] = draftAbility(u);
  return out;
}
