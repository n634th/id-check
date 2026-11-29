import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DIST, hexIndex, placeForTeam } from '../src/hex.js';
import { buildTeam } from '../src/units.js';
import { createFight, mitigate, simulate, simulateMany, overtimeDamageMult, overtimeHealMult } from '../src/sim.js';
import { eventFight, quickScore, resistMult, critFactor, predictEvent } from '../src/model.js';
import { randomBoard } from '../src/boards.js';

const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const mirror = (board) => board.map((u) => ({ ...u, hex: (7 - Math.floor(u.hex / 7)) * 7 + (6 - (u.hex % 7)) }));
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);

test('hex distances', () => {
  assert.equal(DIST[hexIndex(4, 3)][hexIndex(3, 3)], 1);
  assert.equal(DIST[hexIndex(4, 3)][hexIndex(4, 4)], 1);
  assert.equal(DIST[hexIndex(7, 0)][hexIndex(0, 6)], 9);
  // front rows of the two teams touch
  assert.equal(DIST[placeForTeam(0, 3, 3)][placeForTeam(1, 3, 3)], 1);
});

test('armor formula: 100 armor halves physical damage', () => {
  close(resistMult(100), 0.5);
  close(resistMult(0), 1);
  const F = createFight(set, [{ id: 'DA_18_Leona', star: 1, items: [], hex: hexIndex(4, 3) }], [{ id: 'DA_18_Kobuko', star: 1, items: [], hex: hexIndex(3, 3) }]);
  const [a, b] = F.units;
  b.armor = 100;
  b.flags = {};
  b.dr = 0;
  const { post } = mitigate(F, a, b, 100, 'phys', 'onhit');
  close(post, 50);
  const tru = mitigate(F, a, b, 100, 'true', 'onhit');
  close(tru.post, 100);
});

test('average crit: 25% chance for 140% adds 10%', () => {
  close(critFactor({ critChance: 0.25, critMult: 1.4 }), 1.1);
});

test('star levels multiply health by 1.8 per star', () => {
  const one = buildTeam(set, 0, [{ id: 'DA_18_Leona', star: 1, items: [], hex: 30 }]).units[0];
  const two = buildTeam(set, 0, [{ id: 'DA_18_Leona', star: 2, items: [], hex: 30 }]).units[0];
  const three = buildTeam(set, 0, [{ id: 'DA_18_Leona', star: 3, items: [], hex: 30 }]).units[0];
  close(two.maxHp / one.maxHp, 1.8);
  close(three.maxHp / one.maxHp, 3.24);
});

test("Warmog's Armor gives 500 Health and 18% more", () => {
  const plain = buildTeam(set, 0, [{ id: 'DA_18_Leona', star: 1, items: [], hex: 30 }]).units[0];
  const warmog = buildTeam(set, 0, [{ id: 'DA_18_Leona', star: 1, items: ['WarmogsArmor'], hex: 30 }]).units[0];
  close(warmog.maxHp, (plain.maxHp + 500) * 1.18);
});

test('Defender trait: team +12, Defenders more', () => {
  // Leona and Shen are Defenders; Xayah is not
  const team = buildTeam(set, 0, [
    { id: 'DA_18_Leona', star: 1, items: [], hex: 30 },
    { id: 'DA_18_Shen', star: 1, items: [], hex: 31 },
    { id: 'DA_18_Xayah', star: 1, items: [], hex: 50 },
  ]);
  assert.ok(team.traits.Defender);
  const [leona, , xayah] = team.units;
  assert.equal(leona.armor - set.units.DA_18_Leona.stats.armor, 12 + 25);
  assert.equal(xayah.armor - set.units.DA_18_Xayah.stats.armor, 12);
});

test('overtime: x1.1 damage per second from 30 s, healing down to -70%', () => {
  close(overtimeDamageMult(29.9), 1);
  close(overtimeDamageMult(30), 1.1);
  close(overtimeDamageMult(35.5), Math.pow(1.1, 6));
  close(overtimeHealMult(36.5), 0.3);
});

test('a 3-star beats a 1-star copy of the same champion', () => {
  const A = [{ id: 'DA_18_Camille', star: 3, items: [], hex: placeForTeam(0, 3, 3) }];
  const B = [{ id: 'DA_18_Camille', star: 1, items: [], hex: placeForTeam(1, 3, 3) }];
  assert.equal(simulateMany(set, A, B, 30).winA, 1);
  assert.equal(eventFight(set, A, B).winner, 0);
  assert.ok(quickScore(set, A, B).winA > 0.9);
});

test('same seed, same fight; event equations give the same answer every time', () => {
  const a = randomBoard(set, 0, 11).board;
  const b = randomBoard(set, 1, 12).board;
  assert.deepEqual(simulate(set, a, b, 5).hpLeft, simulate(set, a, b, 5).hpLeft);
  assert.equal(eventFight(set, a, b).margin, eventFight(set, a, b).margin);
});

test('fairness: the same board wins about half the time from either side', () => {
  // Each single mirror match is decided by small timing races, so fairness is checked on averages.
  let sim = 0;
  let margin = 0;
  const n = 40;
  for (let s = 1; s <= n; s++) {
    const a = randomBoard(set, 0, 100 + s).board;
    const b = mirror(a);
    if (s <= 16) sim += simulateMany(set, a, b, 40, s).winA + 0.5 * 0;
    margin += eventFight(set, a, b).margin;
  }
  assert.ok(Math.abs(sim / 16 - 0.5) < 0.12, `sim ${sim / 16}`);
  assert.ok(Math.abs(margin / n) < 0.05, `event margin ${margin / n}`);
});

test('swapping the boards flips the prediction', () => {
  const a = randomBoard(set, 0, 21).board;
  const b = randomBoard(set, 1, 22).board;
  const q1 = quickScore(set, a, b).winA;
  const q2 = quickScore(set, mirror(b), mirror(a)).winA;
  close(q1 + q2, 1, 1e-9);
});

test('equations agree with the simulator on lopsided fights', () => {
  for (let s = 1; s <= 6; s++) {
    const a = randomBoard(set, 0, 300 + s, 9).board;
    const b = randomBoard(set, 1, 400 + s, 5).board; // level 9 vs level 5
    const sim = simulateMany(set, a, b, 30, s).winA;
    const ev = predictEvent(set, a, b, 3).winA;
    assert.ok(sim > 0.8, `sim ${sim}`);
    assert.ok(ev > 0.8, `event ${ev}`);
  }
});

test('units walk straight behind a teammate who is also walking, instead of going around', async () => {
  const { createFight, step } = await import('../src/sim.js');
  // Rengar in the back-left corner, Ornn right in front of him, the enemy straight ahead in the same column
  const mine = [
    { id: 'DA_18_Rengar', star: 2, items: [], hex: placeForTeam(0, 0, 0) },
    { id: 'DA_18_Ornn', star: 2, items: [], hex: placeForTeam(0, 1, 0) },
  ];
  // the enemy stands far back in the same column, so the straight route up the left edge stays open
  const enemy = [{ id: 'DA_18_Varus', star: 2, items: [], hex: placeForTeam(1, 0, 6) }];
  const F = createFight(set, mine, enemy, 3);
  // Rengar stays in Ornn's lane (columns 0-1) and at some point waits behind him, instead of going around
  const { hexOf } = await import('../src/hex.js');
  let maxCol = 0;
  let waited = false;
  while (F.t < 3) {
    step(F);
    maxCol = Math.max(maxCol, hexOf(F.units[0].hex).col);
    if (F.units[0].waitStart != null) waited = true;
  }
  assert.ok(maxCol <= 1, `Rengar went out to column ${maxCol}`);
  assert.ok(waited, 'Rengar never waited behind Ornn');
});

test('an emblem gives its holder the trait', () => {
  const team = buildTeam(set, 0, [
    { id: 'DA_18_Leona', star: 1, items: [], hex: 30 },
    { id: 'DA_18_Xayah', star: 1, items: ['18_EmblemDefender'], hex: 50 },
  ]);
  assert.ok(team.traits.Defender);
  assert.ok(team.units[1].traits.includes('Defender'));
});

test('components add their stats', () => {
  const plain = buildTeam(set, 0, [{ id: 'DA_18_Leona', star: 1, items: [], hex: 30 }]).units[0];
  const vest = buildTeam(set, 0, [{ id: 'DA_18_Leona', star: 1, items: ['Component_ChainVest'], hex: 30 }]).units[0];
  assert.equal(vest.armor - plain.armor, 20);
});

test("Guinsoo's Rageblade stacks 7% attack speed every second, whether or not the holder attacks", async () => {
  const { createFight, step } = await import('../src/sim.js');
  // Rengar starts far from the enemy, so he spends the first seconds walking, not attacking
  const F = createFight(set,
    [{ id: 'DA_18_Rengar', star: 1, items: ['GuinsoosRageblade'], hex: placeForTeam(0, 0, 0) }],
    [{ id: 'DA_18_Leona', star: 3, items: ['WarmogsArmor'], hex: placeForTeam(1, 0, 0) }], 1);
  while (F.t < 3.01) step(F);
  close(F.units[0].stackAs, 0.21, 1e-9); // 3 seconds x 7%
});

test("Giant Slayer's extra damage amp only applies against Tanks", async () => {
  const F = createFight(set,
    [{ id: 'DA_18_Xayah', star: 1, items: ['GiantSlayer'], hex: placeForTeam(0, 0, 3) }],
    [{ id: 'DA_18_Leona', star: 1, items: [], hex: placeForTeam(1, 3, 3) }, { id: 'DA_18_Varus', star: 1, items: [], hex: placeForTeam(1, 0, 3) }], 1);
  const [x, leona, varus] = F.units;
  const vsTank = mitigate(F, x, leona, 100, 'true', 'onhit').post;
  const vsCaster = mitigate(F, x, varus, 100, 'true', 'onhit').post;
  close(vsTank / vsCaster, 1.15, 1e-9);
});

test('a ranged unit in the back corner can hit an enemy 4.6 hexes away without walking (edge-to-edge range)', async () => {
  const { createFight, step } = await import('../src/sim.js');
  const { inReach, hexIndex: hx } = await import('../src/hex.js');
  // LeBlanc (range 4) in your back-left corner, Lillia 5 hex steps away but 4.58 hex widths centre to centre
  assert.ok(inReach(hx(7, 0), hx(3, 3), 4));
  assert.ok(!inReach(hx(7, 0), hx(3, 3), 1) && !inReach(hx(4, 3), hx(2, 3), 1)); // melee still needs to be adjacent
  const F = createFight(set,
    [{ id: 'DA_18_LeBlanc', star: 2, items: [], hex: hx(7, 0) }],
    [{ id: 'DA_18_Lillia', star: 1, items: [], hex: hx(3, 3) }], 1);
  while (F.t < 1) step(F);
  assert.equal(F.units[0].hex, hx(7, 0));
});

test('a spell cast with Precision crits all the enemies it hits, or none of them', async () => {
  const { createFight, step } = await import('../src/sim.js');
  let mixed = 0;
  let casts = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const F = createFight(set,
      [{ id: 'DA_18_LeBlanc', star: 2, items: ['JeweledGauntlet'], hex: placeForTeam(0, 0, 3) }],
      [{ id: 'DA_18_Leona', star: 1, items: [], hex: placeForTeam(1, 0, 3) }, { id: 'DA_18_Ornn', star: 1, items: [], hex: placeForTeam(1, 0, 2) }, { id: 'DA_18_Shen', star: 1, items: [], hex: placeForTeam(1, 0, 4) }], seed);
    const lb = F.units[0];
    let hits = [];
    F.onDamage = (src, tgt, post, kind, crit) => { if (src === lb && kind === 'ability') hits.push(crit); };
    let last = 0;
    while (F.t < 20 && lb.alive) {
      hits = [];
      step(F);
      if (lb.casts > last) {
        last = lb.casts;
        casts++;
        if (hits.length > 1 && new Set(hits).size > 1) mixed++;
      }
    }
  }
  assert.ok(casts >= 20, `only ${casts} casts`);
  assert.equal(mixed, 0);
});
