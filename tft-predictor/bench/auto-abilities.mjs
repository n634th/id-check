// How good are automatically drafted spells? The simulator keeps the hand-written spells (the
// reference); the event equations use the automatic drafts. Same 400 boards as bench/validate.mjs.
import { readFileSync } from 'node:fs';
import { eventFight } from '../src/model.js';
import { setAbilityOverride } from '../src/abilities18.js';
import { draftAll } from '../src/draft-abilities.js';
const set = JSON.parse(readFileSync(new URL('../data/set18.json', import.meta.url)));
const { results } = JSON.parse(readFileSync(new URL('./out/validation.json', import.meta.url)));
const sig = (x) => 1 / (1 + Math.exp(-x));
const y = (r) => r.sim.winA + 0.5 * r.sim.draw;
const drafts = draftAll(set);
const unread = Object.values(drafts).filter((d) => d.unread.length).length;
function run(useAuto) {
  setAbilityOverride(useAuto ? drafts : null);
  const out = results.map((r) => ({ seed: r.seed, y: y(r), m: eventFight(set, r.boards[0], r.boards[1]).margin }));
  setAbilityOverride(null);
  return out;
}
function scoreRows(rows) {
  const train = rows.filter((r) => r.seed % 2 === 1);
  const test = rows.filter((r) => r.seed % 2 === 0);
  let best = { k: 1, l: Infinity };
  for (let k = 1; k <= 30; k += 0.25) {
    let l = 0;
    for (const r of train) { const p = Math.min(1 - 1e-6, Math.max(1e-6, sig(k * r.m))); l -= r.y * Math.log(p) + (1 - r.y) * Math.log(1 - p); }
    if (l < best.l) best = { k, l };
  }
  let agree = 0, brier = 0;
  for (const r of test) { const p = sig(best.k * r.m); if ((p > 0.5) === (r.y > 0.5)) agree++; brier += r.y * (1 - p) ** 2 + (1 - r.y) * p ** 2; }
  return { k: best.k, pickSameFavourite: +(agree / test.length).toFixed(3), brier: +(brier / test.length).toFixed(4) };
}
console.log('drafts with unread sentences:', unread, 'of', Object.keys(drafts).length);
console.log('hand-written spells:', JSON.stringify(scoreRows(run(false))));
console.log('automatic drafts:  ', JSON.stringify(scoreRows(run(true))));
