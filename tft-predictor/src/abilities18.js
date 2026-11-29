// Set 18 champion abilities, translated from the ability text into effect steps.
//
// Every number below comes from the resolved ability text in data/set18.json (values per star level
// 1/2/3). Amount parts scale the way the game's tooltip icons say:
//   ad    scales with the unit's Attack Damage (bonus AD% from items and traits)
//   ap    scales with Ability Power (100 AP = the listed value)
//   hp    scales with the unit's max Health
//   armor / mr scale with the unit's Armor / Magic Resist
//   flat  does not scale
//
// Targets: 'target' (current target), 'self', 'near:N' (N enemies nearest the caster),
// 'nearT:N' (the target plus the N-1 enemies nearest it), 'aoeT:R' / 'aoeS:R' (enemies within R hexes
// of the target / the caster), 'adjT' (enemies next to the target, not the target), 'line', 'cone:R',
// 'densest:R' (the spot with the most enemies within R), 'lowestHp:R', 'lowestPct:R', 'farthest:R'
// (an enemy within R hexes, used for leaps), 'all', 'random'.
// Ally targets: 'allyLowest:N', 'allyTopDmg', 'allies:R', 'alliesAll'.
//
// `fidelity` says how close the translation is: 'full' = everything in the text that matters in a
// single fight is modelled; 'approx' = simplified (the note says how); 'partial' = some effects skipped.

const castTime = 0.5;

export const ABILITIES = {
  // ---------- 1 cost ----------
  DA_18_Akali_AD: {
    castTime,
    steps: [
      { t: 'dmg', to: 'target', amt: { ad: [145, 220, 380], ap: [10, 15, 25] }, type: 'phys', ifBurning: { ad: [35, 52, 80] } },
    ],
    recastOnKill: true,
    fidelity: 'full',
  },
  DA_18_Camille: {
    castTime,
    steps: [
      { t: 'dmg', to: 'target', amt: { ad: [160, 240, 410], ap: [10, 15, 25] }, type: 'phys' },
      { t: 'shield', to: 'self', amt: { flat: [60, 90, 200] }, dur: 2 },
    ],
    fidelity: 'full',
  },
  DA_Cinderling18: {
    castTime,
    steps: [
      { t: 'dmg', to: 'target', amt: { ad: [310, 465, 700], ap: [30, 45, 70] }, type: 'phys' },
      { t: 'debuff', to: 'target', wound: 0.2, burn: 0.01, dur: 4 },
    ],
    fidelity: 'full',
    note: 'Scarlet Buff (needs the Riftbeast Alpha Mark) not modelled.',
  },
  DA_Karma18: {
    castTime: 1.5,
    steps: [
      { t: 'dmg', to: 'target', amt: { ap: [280, 420, 630] }, type: 'magic' },
      { t: 'dmg', to: 'aoeT:1', amt: { ap: [120, 180, 270] }, type: 'magic' },
      { t: 'debuff', to: 'aoeT:1', slow: 0.3, dur: 2 },
    ],
    fidelity: 'full',
  },
  DA_18_Kobuko: {
    castTime,
    steps: [
      { t: 'heal', to: 'self', amt: { hp: [49, 88, 159], ap: [265, 315, 460] }, over: 2 },
      { t: 'empower', attacks: 1, bonus: { amt: { hp: [70, 126, 226.8], ap: [70, 105, 150] }, type: 'magic' } },
    ],
    fidelity: 'full',
  },
  DA_18_Leona: {
    castTime,
    start: [{ t: 'buff', to: 'self', stat: 'armor', val: { ap: [60, 80, 100] }, dur: 12, decay: true },
      { t: 'buff', to: 'self', stat: 'mr', val: { ap: [60, 80, 100] }, dur: 12, decay: true }],
    steps: [
      { t: 'dmg', to: 'target', amt: { armor: [60, 108, 162] }, type: 'magic' },
      { t: 'stun', to: 'target', dur: 1.5 },
    ],
    fidelity: 'full',
  },
  DA_18_Ornn: {
    castTime,
    steps: [
      { t: 'shield', to: 'self', amt: { ap: [400, 460, 550] }, dur: 4 },
      { t: 'dmg', to: 'cone:2', amt: { ap: [200, 300, 450] }, type: 'magic' },
    ],
    fidelity: 'full',
    note: 'Forge Power quest is between fights, not in a fight.',
  },
  DA_18_Sentry: {
    castTime: 2.8,
    steps: [
      { t: 'dot', to: 'target', amt: { ap: [457, 686, 1029] }, dur: 2.8, type: 'magic' },
      { t: 'debuff', to: 'target', mrFlat: 8, dur: 30 },
    ],
    fidelity: 'approx',
    note: 'Channel drains 35% mana per second, so it lasts about 2.8 s: 2.8 ticks of damage.',
  },
  DA_18_Rakan: {
    castTime,
    steps: [
      { t: 'shield', to: 'self', amt: { ap: [270, 320, 415] }, dur: 4 },
      { t: 'buff', to: 'allyTopDmg', stat: 'as', val: { ap: [0.9, 1.0, 1.3] }, dur: 4, decay: true },
    ],
    fidelity: 'full',
  },
  DA_18_RekSai: {
    castTime,
    perSecond: [{ t: 'heal', to: 'self', amt: { hp: [7, 13, 23], flat: [10, 14, 20] } }],
    steps: [
      { t: 'stun', to: 'aoeS:1', dur: 1 },
      { t: 'dmg', to: 'aoeS:1', amt: { ap: [70, 105, 160] }, type: 'magic' },
      { t: 'buff', to: 'self', stat: 'regenMult', val: 2, dur: 3 },
    ],
    fidelity: 'full',
  },
  DA_18_Varus: {
    castTime: 1,
    steps: [{ t: 'dmg', to: 'line', amt: { ad: [415, 625, 1000], ap: [30, 45, 70] }, type: 'phys', falloff: { per: 0.4, min: 0.4 } }],
    fidelity: 'full',
  },
  DA_18_Veigar: {
    castTime,
    steps: [{ t: 'dmg', to: 'target', amt: { ap: [175, 265, 395] }, type: 'magic', ifBelow: { pct: 0.3, amt: { ap: [265, 400, 595] } } }],
    onKill: [{ t: 'buff', to: 'self', stat: 'ap', val: 3, dur: 999 }],
    fidelity: 'full',
  },
  DA_18_Xayah: {
    castTime: 0.25,
    steps: [{ t: 'empower', attacks: 5, as: 0.5, replace: { amt: { ad: [68, 102, 155] }, type: 'phys' }, armorShred: 2 }],
    fidelity: 'full',
  },
  DA_18_Yorick: {
    castTime,
    onDeath: { spawn: { count: 1, hp: { flat: [200, 400, 750], hp: [130, 234, 421] }, taunt: true, adPct: 0.5 } },
    steps: [
      { t: 'heal', to: 'self', amt: { ap: [280, 325, 435] } },
      { t: 'dmg', to: 'target', amt: { ad: [150, 225, 340] }, type: 'phys' },
    ],
    fidelity: 'approx',
    note: 'Spirit Walker is modelled as a taunting body with half of Yorick’s attack.',
  },

  // ---------- 2 cost ----------
  DA_18_Alistar: {
    castTime,
    steps: [
      { t: 'heal', to: 'self', amt: { hp: [76, 137, 246], ap: [200, 260, 320] } },
      { t: 'heal', to: 'allyLowest:2', amt: { ap: [80, 105, 130] } },
      { t: 'dmg', to: 'target', amt: { ap: [100, 150, 225] }, type: 'magic' },
      { t: 'stun', to: 'target', dur: 1.5 },
    ],
    fidelity: 'full',
  },
  DA_18_Caitlyn: {
    passiveOnly: true,
    onAttack: [{ everyN: 3, replace: { amt: { ad: [190, 285, 470], ap: [20, 30, 45] }, type: 'phys' } }],
    fidelity: 'full',
  },
  DA_18_Elise: {
    castTime,
    firstCast: [
      { t: 'maxhp', to: 'self', amt: { ap: [375, 475, 725] } },
      { t: 'addOnAttack', bonus: { amt: { ap: [35, 50, 80] }, type: 'magic' }, heal: { ap: [55, 90, 170] } },
    ],
    steps: [{ t: 'buff', to: 'self', stat: 'as', val: 1.75, dur: 4, decay: true }],
    fidelity: 'full',
  },
  DA_Gromp18_AP: {
    castTime,
    steps: [
      { t: 'dmg', to: 'target', amt: { ap: [225, 340, 535] }, type: 'magic' },
      { t: 'dot', to: 'aoeT:1', amt: { ap: [160, 240, 360] }, dur: 3, type: 'magic' },
    ],
    fidelity: 'full',
  },
  DA_18_Kayle: {
    passiveOnly: true,
    onAttack: [
      { bonus: { amt: { ap: [62, 92, 105] }, type: 'magic' } },
      { minStar: 2, shred: 0.2, dur: 2 },
      { minStar: 3, wave: { amt: { ap: [35, 35, 35] }, type: 'magic' } },
    ],
    fidelity: 'approx',
    note: '3-star waves hit enemies in a line behind the target.',
  },
  DA_18_LeBlanc: {
    castTime,
    steps: [
      { t: 'dmg', to: 'target', amt: { ap: [260, 390, 615] }, type: 'magic' },
      { t: 'dmg', to: 'adjT', amt: { ap: [100, 150, 230] }, type: 'magic' },
    ],
    fidelity: 'full',
    note: 'Copy chance happens after combat.',
  },
  DA_Murkwolf18: {
    castTime: 0.3,
    steps: [
      { t: 'leap', to: 'lowestHp:3' },
      { t: 'dmg', to: 'target', amt: { ad: [100, 150, 225], ap: [20, 30, 45] }, type: 'phys' },
      { t: 'empower', attacks: 2, as: 1.75, bonus: { amt: { ad: [60, 90, 135] }, type: 'phys' } },
    ],
    fidelity: 'full',
  },
  DA_Scuttlecrab18: {
    castTime,
    onAttack: [{ replaceAdj: { amt: { ad: [50, 75, 112.5] }, type: 'phys' } }],
    steps: [
      { t: 'buff', to: 'self', stat: 'dr', val: 0.15, dur: 3 },
      { t: 'heal', to: 'self', amt: { ap: [325, 400, 675] }, over: 3 },
    ],
    fidelity: 'full',
  },
  DA_18_Sejuani: {
    castTime,
    steps: [
      { t: 'shield', to: 'self', amt: { hp: [90, 162, 291.6], ap: [225, 250, 275] }, dur: 4 },
      { t: 'dmg', to: 'cone:2', amt: { ap: [90, 135, 205] }, type: 'magic' },
      { t: 'dmg', to: 'line', amt: { ap: [120, 180, 270] }, type: 'magic' },
    ],
    fidelity: 'full',
  },
  DA_18_Shen: {
    castTime,
    steps: [
      { t: 'shield', to: 'self', amt: { ap: [350, 430, 550] }, dur: 4 },
      { t: 'shield', to: 'allyLowest:1', amt: { ap: [200, 275, 375] }, dur: 4 },
      { t: 'empower', attacks: 3, as: 0.4, bonus: { amt: { ap: [35, 55, 80] }, type: 'magic' } },
    ],
    fidelity: 'approx',
    note: 'The ally does not get the empowered attacks.',
  },
  DA_18_Teemo: {
    castTime,
    steps: [
      { t: 'dmg', to: 'near:3', amt: { ap: [120, 180, 270] }, type: 'magic' },
      { t: 'dmg', to: 'target', amt: { ap: [135, 200, 310] }, type: 'magic' },
    ],
    fidelity: 'full',
    note: 'Two mushroom clusters = twice the listed damage to the 3 nearest. Foraging is economy.',
  },
  DA_18_Warwick: {
    castTime,
    steps: [
      { t: 'dmg', to: 'target', amt: { ad: [215, 325, 500] }, type: 'phys', healPct: { ap: [0.2, 0.2, 0.2] } },
      { t: 'buff', to: 'self', stat: 'as', val: 0.2, dur: 999 },
    ],
    fidelity: 'full',
  },
  DA_18_Yunara: {
    castTime,
    steps: [
      { t: 'dmg', to: 'target', amt: { ad: [160, 240, 370], ap: [10, 15, 25] }, type: 'phys' },
      { t: 'dmg', to: 'nearTx:2', amt: { ad: [56, 84, 129.5], ap: [3.5, 5.25, 8.75] }, type: 'phys' },
    ],
    fidelity: 'full',
  },

  // ---------- 3 cost ----------
  DA_18_Azir: {
    castTime: 0.25,
    steps: [{ t: 'empower', attacks: 6, as: 1.5, replace: { amt: { ap: [86, 130, 206] }, type: 'magic' } }],
    fidelity: 'full',
    note: 'Two soldiers per command = twice the listed damage per attack.',
  },
  DA_18_Cassiopeia: {
    castTime,
    steps: [{ t: 'dot', to: 'nearT:2', amt: { ap: [400, 600, 950] }, dur: 15, type: 'magic', stack: true }],
    fidelity: 'approx',
    note: 'Second target is the enemy nearest the first (not checking whether it is already poisoned).',
  },
  DA_18_Diana: {
    castTime,
    steps: [
      { t: 'shield', to: 'self', amt: { flat: [150, 275, 500] }, dur: 2 },
      { t: 'dmg', to: 'aoeS:2', amt: { ap: [450, 690, 1080] }, type: 'magic', split: true, minShare: 1 / 6 },
    ],
    fidelity: 'full',
    note: '6 orbs spread among enemies within 2 hexes: the total is split, at most all 6 orbs on one enemy.',
  },
  DA_Fiddlesticks18: {
    castTime: 2,
    steps: [
      { t: 'debuff', to: 'near:3', mrFlat: 10, dur: 99 },
      { t: 'dot', to: 'near:3', amt: { ap: [70, 105, 170] }, dur: 2, type: 'magic' },
      { t: 'heal', to: 'self', amt: { ap: [410, 485, 850] }, over: 2 },
    ],
    fidelity: 'full',
  },
  DA_18_Hecarim: {
    castTime,
    steps: [
      { t: 'buff', to: 'self', stat: 'armor', val: 50, dur: 3 },
      { t: 'buff', to: 'self', stat: 'mr', val: 50, dur: 3 },
      { t: 'heal', to: 'self', amt: { ap: [375, 475, 685] }, over: 3 },
      { t: 'dmg', to: 'near:3', amt: { ap: [80, 120, 195] }, type: 'magic' },
      { t: 'stun', to: 'near:3', dur: [1.5, 1.5, 1.75] },
    ],
    fidelity: 'full',
  },
  DA_18_KhaZix: {
    castTime: 0.3,
    steps: [
      { t: 'leap', to: 'farthest:3' },
      { t: 'dmg', to: 'target', amt: { ap: [285, 400, 580] }, type: 'magic', ifIsolated: { ap: [310, 445, 660] }, isolatedMana: 10 },
    ],
    fidelity: 'full',
  },
  DA_KogMaw18_AD: {
    castTime,
    steps: [{ t: 'dmg', to: 'nearT:2', amt: { ad: [145, 220, 375], ap: [20, 30, 50] }, type: 'phys', ifBelow: { pct: 0.5, amt: { ad: [203, 308, 525], ap: [28, 42, 70] } } }],
    fidelity: 'full',
  },
  DA_Krug18: {
    castTime,
    onDeath: { spawn: { count: 2, hp: { flat: [50, 100, 180], hp: [132, 238, 428] }, taunt: true, adPct: 0.35 } },
    steps: [
      { t: 'maxhp', to: 'self', amt: { ap: [175, 225, 325] } },
      { t: 'dmg', to: 'target', amt: { ad: [135, 200, 335], hp: [88, 158.4, 285.12] }, type: 'phys' },
    ],
    fidelity: 'approx',
    note: 'Kruglettes are taunting bodies with a third of Krug’s attack.',
  },
  DA_CrimsonRaptor18: {
    castTime: 0.3,
    steps: [{ t: 'buff', to: 'self', stat: 'extraHit', val: { ad: [88, 132, 192] }, dur: 5 }],
    fidelity: 'full',
    note: '4 Tiny Beaks copy each attack: 4x the listed physical damage per attack for 5 s.',
  },
  DA_18_MasterYi_AD: {
    passiveOnly: true,
    onAttack: [{ everyN: 3, doubleStrike: true, asStack: 0.15 }],
    fidelity: 'approx',
    note: 'Assumes the AD form (AD higher than AP): double strikes add stacking attack speed.',
  },
  DA_18_Rammus: {
    castTime,
    steps: [
      { t: 'taunt', r: 2, dur: 2 },
      { t: 'buff', to: 'self', stat: 'armor', val: 60, dur: 4 },
      { t: 'buff', to: 'self', stat: 'mr', val: 60, dur: 4 },
      { t: 'shield', to: 'self', amt: { ap: [350, 450, 550] }, dur: 4, onEnd: { t: 'dmg', to: 'aoeS:2', amt: { armor: [25, 37.5, 60], mr: [25, 37.5, 60] }, type: 'phys' } },
    ],
    fidelity: 'approx',
    note: 'Taunt range is not in the text; assumed 2 hexes for 2 s.',
  },
  DA_18_Rengar: {
    castTime: 0.3,
    steps: [
      { t: 'leap', to: 'lowestPct:3' },
      { t: 'dmg', to: 'target', amt: { ad: [255, 385, 615] }, type: 'phys' },
      { t: 'heal', to: 'self', amt: { ap: [90, 135, 225] } },
    ],
    fidelity: 'approx',
    note: 'Heal uses the middle of its range (half the missing-Health bonus).',
  },
  DA_18_Tristana: {
    castTime: 0.25,
    steps: [
      { t: 'buff', to: 'self', stat: 'as', val: { ap: [0.6, 0.6, 0.6] }, dur: 4 },
      { t: 'buff', to: 'self', stat: 'range', val: 8, dur: 4 },
      { t: 'delay', after: 4, steps: [{ t: 'dmg', to: 'aoeT:2', amt: { ad: [160, 240, 385] }, perAttack: { ad: [10, 15, 25] }, type: 'phys', split: true }] },
    ],
    fidelity: 'full',
  },
  DA_Vi18: {
    castTime,
    onAttack: [{ heal: { hp: [22, 40, 71] } }],
    steps: [
      { t: 'heal', to: 'self', amt: { ap: [200, 265, 360] } },
      { t: 'buff', to: 'self', stat: 'as', val: [0.85, 1.0, 1.25], dur: 3 },
      { t: 'buff', to: 'self', stat: 'dr', val: 0.15, dur: 3 },
      { t: 'buff', to: 'self', stat: 'ccImmune', val: 1, dur: 3 },
    ],
    fidelity: 'full',
  },

  // ---------- 4 cost ----------
  DA_18_Ahri: {
    castTime,
    steps: [{ t: 'dmg', to: 'densest:3', amt: { ap: [455, 685, 3500] }, type: 'magic', distFalloff: 0.21 }],
    fidelity: 'full',
  },
  DA_Amumu18: {
    castTime,
    perSecond: [
      { t: 'heal', to: 'self', amt: { ap: [20, 25, 100], hp: [33, 59, 168] } },
      { t: 'dmg', to: 'aoeS:1', amt: { ap: [12, 18, 150] }, type: 'magic' },
    ],
    steps: [
      { t: 'dmg', to: 'aoeS:2', amt: { ap: [100, 150, 2000] }, type: 'magic' },
      { t: 'stun', to: 'aoeS:2', dur: [1, 1, 6], ifBurningExtra: [0.5, 0.5, 3] },
    ],
    fidelity: 'full',
  },
  DA_18_Aphelios: {
    castTime: 2,
    steps: [
      { t: 'dmg', to: 'target', amt: { ad: [350, 525, 4250] }, type: 'phys' },
      { t: 'dmg', to: 'aoeT:2', amt: { ad: [450, 675, 5000], ap: [40, 60, 225] }, type: 'phys', split: true },
    ],
    fidelity: 'approx',
    note: '5 swipes over 2 s folded into one hit (5x the listed damage).',
  },
  DA_Brambleback18: {
    castTime,
    onTargetDeath: [{ t: 'dmg', to: 'target', amt: { ad: [155, 235, 1000] }, type: 'phys' }],
    steps: [
      { t: 'buff', to: 'self', stat: 'adPct', val: [0.8, 0.8, 3.0], dur: 8 },
      { t: 'buff', to: 'self', stat: 'armorPen', val: { ap: [0.3, 0.3, 0.7], flat: [0.15, 0.15, 0.15] }, dur: 8 },
    ],
    fidelity: 'partial',
    note: 'Red Buff (Riftbeast Alpha Mark) not modelled.',
  },
  DA_18_Ezreal: {
    castTime,
    steps: [
      { t: 'dmg', to: 'target', amt: { ad: [250, 375, 1200] }, type: 'phys' },
      { t: 'buff', to: 'self', stat: 'as', val: { ap: [0.3, 0.3, 1.0] }, dur: 999, tag: 'natureswrath' },
    ],
    everyNthCast: { n: 4, steps: [{ t: 'clearBuff', tag: 'natureswrath' }, { t: 'dmg', to: 'line', amt: { ad: [385, 580, 2500] }, type: 'phys', falloff: { per: 0.25, min: 0.5 } }] },
    fidelity: 'approx',
    note: 'The blink away from the target is not modelled.',
  },
  DA_18_Lillia: {
    castTime,
    steps: [
      { t: 'heal', to: 'self', amt: { ap: [325, 475, 800] } },
      { t: 'dmg', to: 'near:4', amt: { ap: [90, 135, 2000] }, type: 'magic' },
      { t: 'stun', to: 'near:4', dur: [1.5, 1.75, 8] },
    ],
    fidelity: 'approx',
    note: 'Sleep is modelled as a stun; the wake-up bonus damage is skipped.',
  },
  DA_18_Malphite: {
    castTime,
    steps: [
      { t: 'shield', to: 'self', amt: { ap: [700, 850, 2000] }, dur: 4, onEnd: { t: 'dmg', to: 'aoeS:2', amt: { ap: [40, 60, 2000], armor: [21, 31.5, 699.3], mr: [21, 31.5, 699.3] }, type: 'magic' } },
    ],
    fidelity: 'approx',
    note: '“Petrified” is read as cosmetic. Wave radius 2 (3 at 3-star simplified to 2).',
  },
  DA_18_Morgana: {
    castTime,
    omnivamp: 0.25,
    steps: [
      { t: 'dmg', to: 'near:3', amt: { ap: [60, 90, 500] }, type: 'magic' },
      { t: 'dot', to: 'aoeT:2', amt: { ap: [132, 200, 2000] }, dur: 4, type: 'magic' },
    ],
    fidelity: 'partial',
    note: 'Curse bonus damage skipped.',
  },
  DA_Nidalee18_AP: {
    castTime: 0.25,
    steps: [
      { t: 'empower', attacks: 2, as: 1.5, replace: { amt: { ap: [170, 255, 2000] }, type: 'magic' } },
      { t: 'dmg', to: 'farthest:8', amt: { ap: [300, 450, 3000] }, type: 'magic' },
    ],
    fidelity: 'approx',
    note: 'AP form. The 3rd javelin is thrown at once at the farthest enemy.',
  },
  DA_Sentinel18: {
    castTime,
    steps: [
      { t: 'shield', to: 'self', amt: { ap: [350, 450, 2000], hp: [130, 234, 421.2] }, dur: 4 },
      { t: 'dmg', to: 'line', amt: { ap: [100, 150, 3500] }, type: 'magic' },
      { t: 'stun', to: 'line', dur: 0.75 },
      { t: 'reave', to: 'line', val: 10 },
    ],
    fidelity: 'full',
    note: 'Blue Buff (Riftbeast Alpha Mark) not modelled. Knock-up read as a 0.75 s stun.',
  },
  DA_18_Sett: {
    castTime: 1,
    lowHp: { pct: 0.4, steps: [{ t: 'mana', val: 100 }] },
    steps: [
      { t: 'heal', to: 'self', amt: { hp: [144, 259, 467], ap: [225, 275, 2000] } },
      { t: 'dmg', to: 'cone:2', amt: { hp: [72, 129.6, 233.28], ad: [150, 225, 5000] }, type: 'phys' },
    ],
    fidelity: 'full',
  },
  DA_18_Sivir: {
    castTime,
    steps: [
      { t: 'dmg', to: 'target', amt: { ad: [190, 285, 1050], ap: [15, 20, 100] }, type: 'phys' },
      { t: 'dmg', to: 'aoeT:3', amt: { ad: [304, 456, 3360], ap: [24, 32, 320] }, type: 'phys', split: true, minShare: 1 / 8 },
    ],
    fidelity: 'approx',
    note: '8 bounces spread evenly among enemies within 3 hexes of the target; kill-extension skipped.',
  },
  DA_18_Soraka: {
    castTime,
    steps: [{ t: 'dmg', to: 'target', amt: { ap: [225, 335, 1000] }, type: 'magic', ifMarked: { ap: [300, 450, 3000] }, mark: 'star' }],
    fidelity: 'full',
  },
  DA_18_Zyra: {
    castTime,
    steps: [{ t: 'dot', to: 'target', amt: { ap: [700, 1060, 9000] }, dur: 8, type: 'magic', followTarget: true }],
    fidelity: 'approx',
    note: 'Plants (2 at 1-2 star) attacking 10 times each are folded into damage over 8 s on the current target.',
  },

  // ---------- 5 cost ----------
  DA_18_Alune: {
    castTime: 1,
    steps: [{ t: 'dmg', to: 'near:3', amt: { ap: [165, 249, 1500] }, type: 'magic' }],
    everyNthCast: { n: 4, replace: true, steps: [{ t: 'dmg', to: 'all', amt: { ap: [2350, 3600, 7500] }, type: 'magic', split: true }] },
    fidelity: 'approx',
    note: 'The moon is assumed to be full on every 4th cast.',
  },
  DA_18_Ashe: {
    castTime,
    steps: [
      { t: 'dmg', to: 'line', amt: { ad: [465, 700, 1000] }, type: 'phys', falloff: { per: 0.8, min: 0.2 } },
      { t: 'dot', to: 'line', amt: { ad: [20, 32, 800], ap: [8, 12, 80] }, pctMaxHp: [0.08, 0.12, 0.4], dur: 4, type: 'phys' },
    ],
    fidelity: 'approx',
    note: 'Enemies in the line are assumed to stay in the trail for its 4 s.',
  },
  DA_Draven18: {
    castTime,
    onAttack: [{ bleed: { amt: { ad: [140, 210, 3000] }, dur: 12 } }],
    steps: [{ t: 'dmg', to: 'target', amt: { ad: [200, 300, 800] }, type: 'phys', consumeBleed: true }],
    fidelity: 'approx',
    note: 'Random-target attacks and the 12% double-bleed proc are averaged into the bleed.',
  },
  DA_18_ElderDragon: {
    castTime: 1.5,
    onAttack: [{ splashAdj: [0.75, 0.75, 1.0] }],
    firstCast: [
      { t: 'stun', to: 'all', dur: [1.25, 1.25, 99] },
      { t: 'buff', to: 'self', stat: 'omnivamp', val: [0.15, 0.15, 1.0], dur: 999 },
      { t: 'dot', to: 'all', amt: { flat: [0, 0, 0] }, pctMaxHp: [0.06, 0.06, 0.6], dur: 3, type: 'phys' },
    ],
    steps: [{ t: 'dmg', to: 'line', amt: { ad: [300, 450, 3000] }, type: 'phys' }],
    fidelity: 'partial',
    note: 'Flame Breath numbers are cut off in the data; assumed 3x AD to a line.',
  },
  DA_18_GnarSmall: {
    castTime: 0.5,
    manaPerSecond: 5,
    manaPerAttack: 5,
    firstCast: [
      { t: 'leap', to: 'densestWithin:3' },
      { t: 'dmg', to: 'aoeS:2', amt: { ad: [100, 150, 2000] }, type: 'phys' },
      { t: 'debuff', to: 'aoeS:2', armorFlat: 15, mrFlat: 15, dur: 99 },
      { t: 'stun', to: 'aoeS:2', dur: [1, 1, 15] },
      { t: 'maxhp', to: 'self', amt: { flat: [400, 600, 15000] } },
    ],
    steps: [{ t: 'dmg', to: 'target', amt: { ad: [300, 450, 3000] }, type: 'phys' }, { t: 'stun', to: 'target', dur: 1 }],
    fidelity: 'partial',
    note: 'Grab n’ Throw numbers are cut off in the data; assumed 3x AD and a 1 s stun.',
  },
  DA_18_Ivern: {
    castTime,
    steps: [
      { t: 'shield', to: 'allyLowest:2', amt: { ap: [185, 350, 3000] }, dur: 6 },
      { t: 'buff', to: 'allyLowest:2', stat: 'amp', val: [0.1, 0.15, 1.0], dur: 6 },
      { t: 'dmg', to: 'adjAllies', amt: { ap: [155, 235, 2000] }, type: 'magic' },
    ],
    fidelity: 'approx',
    note: 'Shields go to the two lowest-Health allies.',
  },
  DA_18_Kennen: {
    castTime: 2,
    steps: [
      { t: 'shield', to: 'self', amt: { ap: [250, 350, 3000] }, dur: 2.5 },
      { t: 'dmg', to: 'aoeT:1', amt: { ap: [80, 120, 1500] }, type: 'magic' },
      { t: 'dot', to: 'aoeT:2', amt: { ap: [475, 715, 5000] }, dur: 2, type: 'magic', split: true },
    ],
    fidelity: 'approx',
    note: 'The rush is centred on the current target.',
  },
  DA_Lux18_Base: {
    castTime,
    steps: [
      { t: 'dmg', to: 'line', amt: { ap: [375, 565, 6500] }, type: 'magic', falloff: { per: 0.25, min: 0.4 } },
      { t: 'manaShareTrait', val: 3 },
    ],
    fidelity: 'full',
    note: 'Avatar trait bonuses not modelled.',
  },
  DA_18_Maokai: {
    castTime,
    blockedSapling: { every: 650, amt: { hp: [80.5, 144.9, 2794.5] }, type: 'magic' },
    onDeath: { saplings: { count: [3, 5, 10], amt: { hp: [80.5, 144.9, 2794.5] }, type: 'magic' } },
    steps: [
      { t: 'dmg', to: 'target', amt: { hp: [69, 124.2, 3726] }, type: 'magic' },
      { t: 'heal', to: 'self', amt: { ap: [330, 400, 2000] }, missingPct: 0.1 },
    ],
    fidelity: 'full',
  },
  DA_Taric18: {
    castTime,
    lowHp: { pct: 0.5, steps: [{ t: 'shield', to: 'allies:3', amt: { flat: [100, 225, 10000], hp: [195, 351, 4212] }, dur: 3 }] },
    steps: [
      { t: 'heal', to: 'self', amt: { ap: [250, 375, 3000] } },
      { t: 'empower', attacks: 2, bonus: { amt: { ap: [100, 150, 1000] }, type: 'magic' } },
    ],
    fidelity: 'approx',
    note: 'Paired-ally (Emerald Aspect) effects skipped.',
  },
};

// For experiments: replace the hand-written spells with another set (for example the automatic drafts).
let override = null;
export function setAbilityOverride(map) {
  override = map;
}

export function abilityFor(id) {
  if (override && override[id]) return override[id];
  return ABILITIES[id] ?? { castTime, steps: [{ t: 'dmg', to: 'target', amt: { ad: [200, 300, 450] }, type: 'phys' }], fidelity: 'missing' };
}
