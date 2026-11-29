# How the equations work

This explains, in plain language, how the TFT Fight Predictor decides who wins a fight between two boards. Every number in the examples below was produced by the real code (`scripts/worked-example.mjs`) with Set 18 data.

## The short version

There are three ways the app can answer "who wins?". They trade speed for detail.

| Method | What it does | Time per answer | Picks the simulator's favourite |
|---|---|---|---|
| **Quick equation** | One formula per team: total damage per second against total effective HP | about 0.4 ms | 78% of fights |
| **Event equations** | Works out the fight piece by piece with averages, from one event to the next (a unit reaches its target, a mana bar fills, someone dies) | about 10 ms (65 ms for the 7-run version) | **94.5% of fights** (97% of clear-cut ones) |
| **Simulator** | Plays the fight out every 0.05 s with real dice rolls, hundreds of times | about 800 ms for 200 replays | the reference |

The event equations are your idea built out: turn every unit, item and spell into equations, then compute the fight event by event instead of frame by frame. They give the same answer as hundreds of simulated fights about 80 times faster, and they give it the same way every time.

The equations can't say *exactly* who wins, because the game itself rolls dice (critical hits, ties in who-targets-whom). Even knowing the true odds perfectly, the favourite only wins **94.6%** of single fights in the test boards. The equations' favourite wins **92.7%**, so they're within about 1.9 points of perfect.

---

## Part 1: Equations for one unit

### 1. Star level

> **HP = base HP × 1.8 per star**, and the same for attack damage.

A 2-star unit has 1.8× the base, and a 3-star has 3.24×.

*Example:* Leona has 700 base HP, so a 2-star Leona has 700 × 1.8 = **1,260 HP**.

### 2. Items and traits add stats

Items add flat stats (Health, Armor, Ability Power), or percentages of base stats (Attack Damage %, Attack Speed %). Traits add stats to the whole team or only to their members.

*Example:* 2-star Shen with Warmog's Armor (+500 HP, then +18%): (1,620 + 500) × 1.18 = **2,502 HP**.
*Example:* 2-star Xayah with Infinity Edge (+35% AD, +35% crit chance) and Guinsoo's Rageblade (+10% attack speed and +10 AP, then 7% more attack speed every second of the fight): AD 81 × 1.35 = **109.4**, attack speed 0.7 × 1.1 = **0.77 per second**, crit chance 25% + 35% = **60%**.

### 3. Damage after armor (or magic resist)

> **damage taken = damage × 100 / (100 + armor)**

Use magic resist instead of armor for magic damage. True damage ignores both. 100 armor halves physical damage.

*Example:* Xayah hits for 109.4. Leona has 40 armor plus 50 from Bramble Vest = 90. She takes 109.4 × 100 / 190 = **57.6** per hit.

### 4. Average crit

Each attack has a crit chance *c* to deal *m* times damage (base 25% and 1.4×). On average every attack is multiplied by:

> **crit factor = 1 + c × (m − 1)**

*Example:* 25% crit gives 1 + 0.25 × 0.4 = **1.10** (10% more damage on average). Xayah's 60% crit gives 1 + 0.6 × 0.4 = **1.24**.

### 5. Attack damage per second (DPS)

> **attack DPS = AD × attack speed × crit factor × (1 + damage amp)**

*Example:* Xayah: 109.4 × 0.77 × 1.24 = **104.4 damage per second** before armor. Against Leona's 90 armor that's 104.4 × 100/190 ≈ 55 per second.

### 6. Mana and time to the first spell

Since Set 15, mana per attack depends on the unit's role: Tank 5, Fighter / Assassin / Marksman 10, Caster 7 (+2 per second), Specialist 0. Tanks also gain mana when hit: 1% of the damage before armor plus 3% after, up to 42.5 per hit.

> **time to first spell = (max mana − starting mana) / (attack speed × mana per attack + mana per second)**

*Example:* Xayah (Marksman, 0/50 mana): 50 / (0.77 × 10) = **6.5 seconds**, before counting Guinsoo's growing attack speed.

### 7. Spell damage

Each spell's damage comes from the game data, one number per star level, scaled by AD or AP as the tooltip says. Then it's multiplied by how many enemies the spell usually hits. "The target" hits 1; "enemies within 1 hex" depends on how bunched up the enemy board is, which the board positions tell us.

*Example:* Xayah's spell makes her next 5 attacks feathers dealing 102 physical damage each (2-star), with 50% more attack speed.

### 8. Effective HP (EHP)

How much raw damage a unit can take before dying:

> **EHP = (HP + shields) × (1 + armor / 100) / (1 − damage reduction)**

*Example:* 2-star Leona with Bramble Vest (which also gives 6% more max Health, so 1,336 HP): 1,336 × (1 + 90/100) = **2,538** against physical damage, and 1,336 × (1 + 40/100) = **1,870** against magic.

### 9. Time to kill

> **time to kill = effective HP / damage per second aimed at it**

This one division drives everything else.

---

## Part 2: The quick equation (one number per team)

1. Add up each team's damage per second against the other team's average armor and magic resist, spells included.
2. Add up each team's effective HP against the other team's mix of physical and magic damage.
3. Work out how long each team needs to wipe the other: **time to wipe = enemy total EHP / own total DPS**.
4. The faster team is favoured. The win chance comes from how lopsided the two times are:

> **win chance = 1 / (1 + e^(−3.26 × ln(their wipe time / our wipe time)))**

The 3.26 was fitted so the win chances match the simulator.

**Worked example:** Xayah + Shen (team A) against Leona + Varus (team B).

| | Team A | Team B |
|---|---|---|
| Total DPS | 126.7 | 188.6 |
| Total effective HP | 6,684 | 3,595 |
| Time for the other team to wipe them | 6,684 / 188.6 = **35.4 s** | 3,595 / 126.7 = **28.4 s** |

Team A wipes B faster (28.4 s vs 35.4 s): ln(35.4/28.4) = 0.222, and the win chance for A = 1 / (1 + e^(−3.26 × 0.222)) = **67%**.

This is fast and easy to follow, but it doesn't know where anyone stands, who dies first, or when spells land. It picks the simulator's favourite about **80%** of the time, a bit better than just adding up the gold on each board (78%).

---

## Part 3: The event equations (event by event)

This is the main engine. It uses all the unit equations above, but applies them to the actual board over time:

1. **Targets.** Every unit picks the closest enemy, using the game's tie-breaks: fewest steps until in range, then hex distance, then straight-line distance, then role (tanks get targeted first).
2. **Rates.** Every unit in range deals a steady damage rate to its target, using equations 3–5 with crits averaged. Units out of range walk one hex at a time.
3. **Next event.** Using *time = HP / damage rate* (equation 9) and *time = mana needed / mana rate* (equation 6), it works out which of these happens first:
   - a unit dies
   - a mana bar fills, so a spell fires
   - a unit reaches its target
   - a stun, shield or buff runs out
   - HP crosses 60% / 50% / 40%, where items like Sterak's Gage and traits like Vanguard trigger
4. **Jump.** It jumps straight to that moment (never more than half a second at once), subtracts all the damage, adds all the mana, and handles the event: fire the spell, remove the dead unit, retarget its attackers, pop the shield.
5. **Repeat** until one team is gone. A typical fight is 50–250 pieces, instead of the simulator's ~600 ticks × hundreds of replays.

The result is a **margin**: the winning team's share of HP left. It's turned into a win chance with the same kind of curve:

> **win chance = 1 / (1 + e^(−8.47 × margin))**

**Worked example** (same boards). The event equations produced this timeline:

| Time | Event |
|---|---|
| 5.32 s | Xayah casts (5 empowered feather attacks) |
| 6.50 s | Shen casts (shield, empowered attacks) |
| 7.82 s | Leona casts (bash + stun) |
| 9.01 s | Xayah casts again (Guinsoo's Rageblade adds 7% attack speed every second) |
| 11.26 s | **Leona dies**; everyone retargets to Varus |
| 13.16 s | Xayah casts a third time |
| 13.75 s | Varus casts his arrow |
| 14.39 s | Shen casts again |
| 15.50 s | **Varus dies**, so team A wins |

Team A ends with 23% more of its HP left: margin = 0.228, and the win chance = 1 / (1 + e^(−8.47 × 0.228)) = **87%**. Running it 7 times with slightly varied attack timings gives **91%**. The simulator, playing it 1,000 times with real dice, says team A wins **100%**, in about 16.1 s on average. The event equations' fight lasted 15.9 s.

### Why run it 7 times?

Some fights are races decided by a fraction of a second: does the enemy carry finish her second spell before she dies? One averaged run lands on one side of the race, and a real fight could go either way. Running the event equations 7 times with slightly different first-attack timings and tie-breaks (crits stay averaged) shows how fragile the result is. It still takes only ~65 ms, and it improves agreement from 92.5% to 94.5% and makes the win chances more accurate (Brier 0.061 → 0.053).

---

## Part 4: Finding your best positions

Because the event equations are fast and see positions, they can judge hundreds of arrangements in a few seconds. The position finder (`src/optimize.js`):

1. Scores your current board: the average margin of 3 event-equation runs with slightly different timings, so a single lucky race can't fool it.
2. Tries every single change: each unit moved to each free hex of your half, and each pair of units swapped.
3. Keeps the first change that raises the score, and starts again from the new board.
4. Stops when nothing helps or after 4 seconds (about 100–350 arrangements).

On six random fights it raised the win chance by **13 points on average**, and the simulator, playing each fight 200 times, confirmed the gain (also **13 points**). On one board the event equations went from 46% to 99%, and the simulator from **28% to 100%**. Run it yourself: `node scripts/try-optimize.mjs`.

---

## Part 5: The automatic spell translator

Every set brings about 60 new spells. Translating them by hand is the slow part, and it's what made earlier TFT simulators die out. `src/draft-abilities.js` reads the spell text and drafts the effect steps itself. It handles:

- damage, and who it hits (the target, the N nearest, a hex radius, a line, a cone, all enemies)
- shields and heals (instant or over time)
- stuns
- attack-speed buffs and "next N attacks" effects
- leaps and taunts
- counts like "9 moonshards" or "bounces 8 times"
- "every 4th cast"
- passives like "every third attack"

Anything conditional or unusual it can't read is listed for a person to finish (`node scripts/draft-report.mjs`).

How good are the drafts on their own? With every Set 18 spell replaced by its automatic draft, the event equations pick the simulator's favourite **82%** of the time, against **95%** with the hand-written spells. 22 of 65 spells are read completely. So the translator is a fast first draft that saves most of the typing, not a replacement for checking. Measure it with `node bench/auto-abilities.mjs`.

---

## How good is it?

### Against the simulator (400 random, realistic board pairs)

Boards were generated at levels 5–9 with shop odds by level, star levels by cost, items on carries and tanks, tanks in front and ranged units behind. For each pair, the simulator played the fight 200 times to get the reference win chance. Half the pairs were used to fit the curves and half to score them. The numbers below are from the scored half (200 pairs).

| Method | Picks the simulator's favourite | On clear-cut fights | Its favourite wins a single fight | Brier score (lower is better) |
|---|---|---|---|---|
| Event equations, 7 runs | **94.5%** | **96.8%** | **92.7%** | **0.053** |
| Event equations, 1 run | 92.5% | 95.7% | 91.5% | 0.061 |
| Quick equation | 78.5% | 79.3% | 77.0% | 0.152 |
| Gold on board | 79.0% | 78.2% | 78.7% | 0.157 |
| Coin flip | none | none | 49.2% | 0.250 |
| *Perfect knowledge of the odds* | *100.0%* | *100%* | *94.6%* | *0.038* |

The Brier score measures how close the win chances are, not just whether the favourite is right. 0.25 is guessing 50% every time, and 0.029 is the best possible here, because the dice make some fights genuinely uncertain.

When the event equations say 90–100%, team A won 99.3% of the simulated fights. When they say 0–10%, it won 0.6%. So the percentages can be trusted.

Run the check yourself: `node bench/validate.mjs 400 200` (about 90 seconds on 4 cores).

**Per champion.** Every Set 18 champion (2-star, no items) fought the same enemy board alongside a tank. For **60 of 65 champions**, the event equations' damage was within 15% of the simulator's average over 60 fights, and the largest gap was 20%. Fight lengths also match: on random boards the simulator averages 15.9 s and the event equations 15.3 s. Run it: `node bench/per-champion.mjs`.

### Against a recorded fight

You sent a real fight with both boards, unit positions, and what happened:

```
You: LeBlanc 2* @0,0 [Jeweled Gauntlet]; Karma 1* @0,1; Sejuani 1* @3,3; Sejuani 1* @3,2
Enemy: Varus 2* @0,0; Xayah 1* @0,1; Rengar 1* @1,0 [Guinsoo's Rageblade, Recurve Bow]; Lillia 1* @3,3; Ornn 1* @2,2
```

That fight exposed four rules the simulator had wrong. Each one is now fixed:

1. Units chose targets by straight-line distance instead of real walking steps, which sent Rengar on long detours.
2. Guinsoo's Rageblade stacked per attack instead of every second.
3. Attack range was measured center to center instead of edge to edge, so LeBlanc walked forward when in game she stands still.
4. Spell crits were rolled separately for each enemy a spell hits. Now one roll covers the whole cast: in game, LeBlanc's first cast hit three enemies with no crit, and her second cast crit everything it hit.

| | Your game | Simulator (150 replays) |
|---|---|---|
| Winner | enemy | enemy, every time |
| Last of your units to die | LeBlanc | LeBlanc, every time |
| LeBlanc's damage | 1,563 | 1,567 |
| Karma's damage | 526 | 528 |
| Lillia | dies, never casts | dies in 96% of replays, casts in under 1 in 10 |
| LeBlanc's casts | 2: the 1st hits Lillia, Rengar and Ornn; the 2nd crits and kills Lillia | 2: the 1st hits Lillia, Rengar and Ornn in most replays; 8% follow your game's exact story |
| Fight length | 16.5–17 s | 16.9 s |

Fight length was the last mismatch: with walking at 0.45 s per hex and no pause at the start, the replay ended at 14.6 s. Trying other timing rules on this fight, the best match by far was **0.75 s to walk a hex plus a 0.5 s pause at the start of combat**. That gives 16.9 s, LeBlanc 1,567 and Karma 528, so it's now the default. A few other combinations fit this one fight almost as well, so 2–3 more recorded fights would confirm it (`node scripts/sweep-timing.mjs` tries them). Rengar's in-fight stacks aren't modelled yet: his only trait, Rival, gives attack damage only after 30 takedowns, and its exact in-fight effect hasn't been confirmed.

Replay it yourself: `printf "<the code above>" | node scripts/compare-game.mjs`.

### Against real games (stats sites)

No public data records real TFT fights with both boards, positions and the result. Riot's API only gives final boards and placements. So the real-world check uses the next best thing: comp statistics from real ranked games.

- **MetaTFT** (patch 18.6, 60 comps, from 600 to 147,000 games each).
- **TFT Academy** (patch 18.6, 73 comps).

Each comp's late-game board was rebuilt from its core units and items. Every comp then fought every other comp (1,770 and 2,628 fights), and comps were ranked by how often they won. That ranking was compared with the comps' real average placement.

| Source | Method | Rank correlation with real placement | When two comps differ by 0.5+ places, favours the better one |
|---|---|---|---|
| MetaTFT | Event equations | 0.16 | 60% |
| MetaTFT | Quick equation | 78.5% | 79.3% | 77.0% | 0.152 |
| MetaTFT | Simulator | 0.17 | 63% |
| TFT Academy | Event equations | 0.07 | 56% |
| TFT Academy | Quick equation | 78.5% | 79.3% | 77.0% | 0.152 |

**The result is weak.** The equations match the simulator almost perfectly, so the gap is between the simulator and the real game, and between "who wins a fight" and "average placement". The main reasons:

1. **Star levels and positions aren't in the data.** I had to assume them (named carry 3-star in reroll comps, otherwise 2-star; tanks front, ranged back). Real boards differ.
2. **Set 18's biggest mechanics aren't modelled yet:** Elderwood plants, the Sprykin mount, Primal blessings, Riftbeast Alpha Mark buffs, Coven, Summoner bonuses, and augments. Comps built around them, such as Elderwood, Riftbeast Pebbles and Sprykin, are the ones the equations underrate most.
3. **Placement isn't only fights.** Economy, how contested a comp is, augments and flexibility all affect it.

Honest summary: **the equations reproduce the simulator almost perfectly, but the simulator is only as good as its rules, and it doesn't capture Set 18 fully yet.** The real test needs recorded fights (both boards, positions, result). See "Next steps".

Run it yourself: `node bench/realworld.mjs metatft 30` and `node bench/realworld.mjs tftacademy 0`.

---

## What's modelled, and what's assumed

**Modelled:**
- The 8 × 7 hex board and closest-enemy targeting with tie-breaks.
- Attack range measured from the edge of one unit to the edge of the other: a unit reaches a hex within its range in hex steps, or whose centre is within its range + 0.72 hex widths. Melee units still need to be adjacent; a range-4 caster in a back corner can hit an enemy 5 steps away without walking.
- Targets: the enemy it can reach in the fewest walking steps (going around units in the way), then hex distance, straight-line distance and role.
- Walking: the shortest route, and among equally short routes the one heading most directly at the target. Teammates who are walking themselves don't block: a unit follows right behind them (waiting up to 0.6 s), the way units file forward in the game. Enemies and teammates who are standing still are walked around.
- Role-based mana (Set 15+), tank mana from damage, mana lock while casting, and Mana Reave.
- Armor / magic resist, durability, damage amp, crits (25% / 140%), and Precision (spell crits).
- Shields, heals, omnivamp, Burn, Wound, Shred, Sunder, stuns, taunts, slows.
- Overtime from 30 s (damage ×1.1 per second, healing down to −70%, crowd control off at 38 s) and a 45 s cap that counts as a loss for both.
- **All 65 Set 18 champions' spells**, each translated from its tooltip numbers (`src/abilities18.js`): 39 fully, 22 approximately and 4 partly, with a note on each simplification.
- **All 36 combat items** with their passives (the 3 Tactician items only matter between fights), the **8 components** with stats on their own, and the **20 emblems** (each gives its holder the trait).
- **23 traits** with combat effects: Adaptor, Attuned, Blackthorn, Blossom, Brawler, Caustic, Defender, Executioner, Fae, Flora Fatalis, Hunter, Inferno, Invoker, Juggernaut, Lunar, Monolith, Rapidfire, Ravager, Riftbeast (growth at 7), Solar, Spellweaver, Thornmaiden and Vanguard.

**Assumed, because the numbers aren't published:**
- Walking speed: 0.75 s per hex, and a 0.5 s pause at the start of combat (both fitted to a recorded fight).
- Spell cast time: 0.5 s unless the spell says otherwise.
- First attack lands 15–40% of an attack interval after a unit reaches range.
- Taunt radius for Rammus, the Spirit Walker and Kruglettes: 2 hexes for 2 s.

**Not modelled yet:** Elderwood plants, Sprykin's Big Furry Friend, Primal blessings, Riftbeast Alpha Mark buffs, Summoner bonuses, Old Growth, Rival, Eclipse, Emerald Aspect pairing, Avatar trait doubling and augments. Coven, Bounty Seeker, Greenfather and Apex Predator only matter between fights.

---

## Next steps

1. **Set 19 arrives around December 1–2, 2026.** The rules engine carries over. Champion spells, items and traits need translating again from the Set 19 data. The automatic spell translator (below) drafts the spells; a person then finishes the sentences it marks.
2. **Model the set mechanics** listed above. They're why some Set 18 comps are underrated.
3. **Record real fights** (both boards, positions, result) to measure accuracy against the actual game. For example, let users submit a board and the real result after a game, which Riot allows as post-game analysis.
4. **Measure the unpublished timings** (walking speed, attack wind-up, cast times) in the live game.
5. **Smarter position finder:** the current one (below) only moves your units; it could also predict where the opponent is likely to stand.

**Riot's rules:** keep this an out-of-game planner and post-game review tool. Riot's TFT policy forbids apps that make suggestions from the live game state during a match. See `reports/TFT fight predictor research.md`.
