# TFT Fight Predictor

Predicts who wins a Teamfight Tactics fight between two boards (units, star levels, items and hex positions), using equations that are checked against a fight simulator.

- **Event equations**: the main predictor. It averages the dice rolls and jumps through the fight from one event to the next (reaching a target, a full mana bar, a death). On 200 held-out test boards it picks the same favourite as 200 simulated fights **94.5%** of the time (97% on clear-cut fights), and its win chances are well calibrated. One answer takes ~10 ms (65 ms for the 7-run version).
- **Quick equation**: team damage per second against team effective HP, in one formula. It takes under 1 ms and agrees 80% of the time.
- **Simulator**: plays the fight every 0.05 s with real dice rolls. It's the reference the equations are tested against.
- **Position finder**: tries hundreds of arrangements of your units with the event equations and keeps the best. On test fights it added 13 points of win chance on average, and the simulator confirmed it.

**How the equations work, in plain language, with a worked example:** [`docs/EQUATIONS.md`](docs/EQUATIONS.md)
**Research behind it** (TFT combat rules, existing tools, data sources, Riot's rules, combat math): [`../reports/TFT fight predictor research.md`](../reports/TFT%20fight%20predictor%20research.md)

## Quick start

Needs Node.js 20 or newer. There are no dependencies to install.

```bash
cd tft-predictor
npm test                          # 12 tests: formulas, items, traits, fairness, agreement
node bench/validate.mjs 400 200   # equations vs simulator on 400 random boards (~90 s on 4 cores)
node bench/realworld.mjs metatft 30   # round-robin of 60 real Set 18 comps vs their real placements
node scripts/worked-example.mjs   # the worked example from docs/EQUATIONS.md
```

The browser page [`index.html`](index.html) loads the same code: build both boards, see the prediction, and watch the fight. Boards can be copied and pasted as text codes like `You: Rengar 2* @0,0 [Infinity Edge]; Ornn 2* @1,0` (row 0 is that player's back row, column 0 their left). Serve the `tft-predictor` folder with any static server (for example `python3 -m http.server`) and open `index.html`.

## Using it from code

```js
import { readFileSync } from 'node:fs';
import { predictEvent, quickScore } from './src/model.js';
import { simulateMany } from './src/sim.js';
import { placeForTeam } from './src/hex.js';

const set = JSON.parse(readFileSync('data/set18.json'));
// placeForTeam(team, row, col): row 0 = that player's back row, row 3 = front row
const me = [
  { id: 'DA_18_Xayah', star: 2, items: ['InfinityEdge', 'GuinsoosRageblade'], hex: placeForTeam(0, 0, 3) },
  { id: 'DA_18_Shen', star: 2, items: ['WarmogsArmor'], hex: placeForTeam(0, 3, 3) },
];
const them = [
  { id: 'DA_18_Leona', star: 2, items: ['BrambleVest'], hex: placeForTeam(1, 3, 3) },
  { id: 'DA_18_Varus', star: 2, items: ['Deathblade'], hex: placeForTeam(1, 0, 3) },
];
predictEvent(set, me, them).winA;      // 0.91: event equations, 7 runs
quickScore(set, me, them).winA;        // 0.67: quick equation
simulateMany(set, me, them, 500).winA; // 1.00: simulator, 500 replays
```

## Files

| Path | What's in it |
|---|---|
| `src/hex.js` | Board geometry: 8 × 7 hexes, distances, paths, lines and cones |
| `src/units.js` | Builds units from a board: star levels, item stats and passives, trait bonuses |
| `src/abilities18.js` | Every Set 18 champion's spell, translated from its tooltip numbers into effect steps |
| `src/sim.js` | The tick-by-tick fight simulator (the reference) |
| `src/model.js` | The equations: unit formulas, the quick equation and the event equations |
| `src/optimize.js` | The position finder (and `optimize-worker.js` to run it in a browser) |
| `src/draft-abilities.js` | Automatic spell translator: drafts effect steps from spell text, for new sets |
| `src/boards.js` | Random realistic boards and automatic positioning, for testing |
| `data/set18.json` | Set 18 units, items and traits, built from the files in `data/raw/` by `scripts/build-data.mjs` |
| `bench/validate.mjs` | Equations vs simulator on random boards |
| `bench/realworld.mjs` | Equations vs real comp placements from MetaTFT and TFT Academy |
| `test/core.test.mjs` | Unit tests |

## Data

Set 18 ("Enchanted Wilds", patch 18.6) unit stats, spell numbers, item effects and trait text come from public mirrors of Community Dragon data on GitHub; see `scripts/build-data.mjs` for the exact files. The real-world comp statistics come from MetaTFT and TFT Academy snapshots (patch 18.6) collected in a public GitHub repository. All game data belongs to Riot Games.

Set 19 goes live around December 1–2, 2026. The rules engine carries over, but `src/abilities18.js` and the trait table in `src/units.js` will need a Set 19 version.

## Limits

- Accuracy is measured against the simulator. Against real games, which here means comp placements, the signal is weak. That's mainly because several Set 18 mechanics (Elderwood plants, Sprykin, Primal, Riftbeast buffs, augments) and the real star levels and positions aren't captured. See the "How good is it?" section of `docs/EQUATIONS.md`.
- A few timings aren't published (walking speed, cast times, attack wind-up). Walking speed and a start-of-combat pause were fitted to one recorded fight; more recorded fights would confirm them.
- Riot's TFT policy forbids apps that make suggestions from the live game state during a match. This is meant as an out-of-game planner and post-game review tool.

TFT Fight Predictor isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
