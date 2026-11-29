# Analytical (Equation-Based) Combat Modeling vs Fast Simulation for Predicting Team-Fight Outcomes

> Researcher note on method and source access: `ojs.aaai.org`, `arxiv.org` and `articles.hsreplay.net` could not be fetched directly from this session (network allowlist). The figures from those papers and pages below come from search-engine extracts of their text, not from full-text reads. They agree across multiple independent searches, but the report writer should treat the exact decimals (e.g. 94.10%, 92.09%) as "reported in search extracts of the paper" and, where possible, have someone check them against the PDFs. Table column meanings were sometimes missing from the extracts; this is flagged where it applies.

## 1. Lanchester's laws and their heterogeneous-force extensions: formulas, assumptions, what they predict, and how they handle mixed DPS/HP, focus fire, ranged vs melee

### Takeaway
Lanchester's laws are a pair of differential equations that say "each side loses strength at a rate set by the other side's firepower." The square law (aimed fire, everyone can shoot) means an army's power grows with the square of its numbers. The linear law (unaimed/area fire, or one-at-a-time fights like a choke point) means power grows only linearly. Fitted to StarCraft battles, the best-fitting exponent was about 1.56, between the two laws. Mixed armies are handled by averaging or aggregating each unit's damage and HP into one "strength" number. That makes the laws fast but blind to who targets whom, range, and abilities unless extensions add target-selection rules.

### Cited Findings
- **Square law (aimed fire):** each side's loss rate is proportional to the number of enemy units still shooting. With no reinforcements, it gives an invariant in which the squares of force sizes, weighted by effectiveness, are conserved. Hence the name "square." — [Mekler, "Mathematics of Rivalry" (AMIDD 2020)](https://accio.github.io/AMIDD/assets/2020/10/Mekler-AMIDD-2020.pdf); [Wikipedia: Lanchester's laws](https://en.wikipedia.org/wiki/Lanchester%27s_laws)
  - Standard plain form: dA/dt = −β·B and dB/dt = −α·A, where A and B are unit counts and α and β are per-unit killing rates. The fight's outcome is decided by comparing α·A₀² with β·B₀². Note that the Mekler invariant came through garbled in the search extract; this standard form follows [Wikipedia](https://en.wikipedia.org/wiki/Lanchester%27s_laws) and [Washburn, NPS notes](https://faculty.nps.edu/awashburn/Files/Notes/Lanchester.pdf).
- **The practical lesson of the square law is concentration of force.** A larger force both kills faster and spreads (dilutes) the enemy's fire across more targets. — [Washburn, NPS Lanchester notes](https://faculty.nps.edu/awashburn/Files/Notes/Lanchester.pdf); see also [Washburn, "Lanchester Systems" (DTIC, 2000)](https://apps.dtic.mil/sti/pdfs/ADA383409.pdf)
- **Linear law (unaimed/area fire):** fire goes into an area, so kills depend on how densely targets are packed there. Equations: dx/dt = −β·x·y and dy/dt = −α·x·y. These integrate to α(x − x₀) = β(y − y₀), so numbers matter less than under the square law because there is no dilution effect. — [Mekler (AMIDD 2020)](https://accio.github.io/AMIDD/assets/2020/10/Mekler-AMIDD-2020.pdf); [Kress, "Lanchester Models for Irregular Warfare" (MDPI Mathematics 2020)](https://www.mdpi.com/2227-7390/8/5/737); [Washburn, NPS](https://faculty.nps.edu/awashburn/Files/Notes/Lanchester.pdf)
- **General power-law form:** fighting strength is proportional to numbers raised to an exponent of 1 + p − q, where aimed fire (p = 1, q = 0) gives exponent 2, the square law. A mixed aimed/unaimed model becomes a nonlinear Lotka–Volterra-type system. — [MacKay, "Lanchester combat models" (arXiv math/0606300)](https://arxiv.org/pdf/math/0606300)
  - Discrepancy: the search extract gave the unaimed exponent as "α = 0," but 1 + p − q with p = q = 1 gives 1, the linear law. The report should use exponent 1 for unaimed fire and treat the "0" as an extraction error.
- **The square-law form does not hold for multilateral (more than two-sided) battles.** — [Kress (MDPI 2020)](https://www.mdpi.com/2227-7390/8/5/737)
- **StarCraft adaptation (Stanescu, Barriga & Buro, AIIDE 2015):** each unit's "strength" defaults to damage × maximum HP, with current HP used for injured units. Mixed armies are aggregated: one side's combat effectiveness comes from the average damage per frame its units deal, divided by the average HP of the opposing army. — [Stanescu, Barriga & Buro 2015, PDF mirror](https://cdn.aaai.org/ojs/12780/12780-52-16297-1-2-20201228.pdf); [AIIDE page](https://ojs.aaai.org/index.php/AIIDE/article/view/12780)
- **Best-fit exponent ≈ 1.56:** in the 2015 paper, an attrition order of o = 1.56, between linear (1) and square (2), gave the best accuracy on StarCraft battles. — [Stanescu et al. 2015 (search extract of PDF)](https://ojs.aaai.org/index.php/AIIDE/article/download/12780/12628)
- **The 2015 model predicts the winner's remaining army, not just the winner.** It was built to fix earlier models' gaps: no handling of injured units, few supported unit types, and winner-only output. — [AIIDE 2015 abstract](https://ojs.aaai.org/index.php/AIIDE/article/view/12780)
- **Focus fire / target selection:** Uriarte & Ontañón's TS-Lanchester² ("target-selection Lanchester square law") extends the square law to heterogeneous armies by adding explicit target-selection policies. Their best configuration was TS-Lanchester² with static DPF (damage per frame) and a Borda-count target-selection policy. — [Uriarte & Ontañón, "Combat Models for RTS Games" (arXiv 1605.05305; IEEE Trans. on Games 10(1):29–41, 2018)](https://arxiv.org/abs/1605.05305); [Drexel record](https://researchdiscovery.drexel.edu/esploro/outputs/journalArticle/Combat-Models-for-RTS-Games/991019168112804721)
- **Further extensions exist** (titles found but not read): "Advanced Lanchester Combat Model for Inhomogeneous Armies in RTS Games" — [ResearchGate](https://www.researchgate.net/publication/358450661_Advanced_Lanchester_Combat_Model_for_Inhomogeneous_Armies_in_RTS_Games); "Battle Prediction System in StarCraft Combined with Topographic Considerations" (terrain-aware) — [Springer](https://link.springer.com/chapter/10.1007/978-981-15-0187-6_14); "The Least Action-Augmented Lanchester Model" — [arXiv 2512.15058](https://arxiv.org/pdf/2512.15058)

### Inferences
- **Plain-language version for the report:** Lanchester says "a fight is two buckets of HP being drained by the other bucket's DPS." The square law adds that "each surviving unit keeps shooting." So killing enemies early compounds, and a 2× bigger army is about 4× as strong, not 2×.
- **Ranged vs melee maps onto the two laws only roughly.** When every unit can attack at once (all ranged, or melee with free access), the square law fits. When only a few can engage at a time (melee bottlenecks, tanks blocking), it behaves more like the linear law. The empirical 1.56 exponent suggests real RTS fights are a blend. This is an inference from the sources above, not a measured TFT result.
- **Basic Lanchester ignores focus fire and target choice.** Aggregating to averages implicitly assumes damage is spread "smoothly." TS-Lanchester² shows that adding target rules improves accuracy, which implies target choice matters to outcomes.
- **For TFT, the exponent and strength weights would need re-fitting.** TFT's 4×7 hex board, melee frontlines and taunt-like positioning mean StarCraft's 1.56 has no reason to carry over.

### Gaps
- I could not read the full equation set for TS-Lanchester², or the 2015 model's exact remaining-army formula, because the PDFs were blocked. The report should describe them qualitatively.
- I found no Lanchester-type model fitted to any auto-battler (TFT, Underlords, Auto Chess, Mechabellum).

## 2. Simple game heuristics used in practice (DPS × HP, time-to-kill, effective HP) and how accurate they are

### Takeaway
The dominant community and academic heuristic is "strength ≈ DPS × HP," summed or squared across the army. Its refined form, LTD2 (sum of √HP × DPS), predicted StarCraft combat winners about 92–93% of the time in published tests, versus about 90–92% for plain "life-time damage" (LTD). These heuristics do well on typical fights but carry systematic errors from discrete hits (overkill and attacks-to-kill rounding) and ignore abilities. I found no published accuracy figures for auto-battler community heuristics.

### Cited Findings
- **StarCraft forum (SC2):** a Blizzard forum post proposes dps × hp × N² as an army-strength estimate, where N is the unit count. The same post admits its per-unit math says an unupgraded Adept needs about 2.05 attacks to kill a Marine, when the real figure is 3. That is a rounding/overkill error of about 46%. — [Blizzard SC2 forums, "Unit counters by Lanchester's Law"](https://us.forums.blizzard.com/en/sc2/t/unit-counters-by-lanchesters-law/7501)
- **Square-law intuition from a StarCraft AI blog:** six Dragoons are about 4× as strong as three, not 2×. The author warns that the derivation rests on simplifying assumptions. — [satirist.org StarCraft AI blog, "local preponderance of force"](http://satirist.org/ai/starcraft/blog/archives/58-local-preponderance-of-force.html)
- **Teamliquid community posts** on the square law ("an army with twice as many units beats one with units twice as strong") and the linear law (choke points, where outcome depends on how many units can attack at once). — [TL.net, Simple Combat: Square Law](https://tl.net/forum/starcraft-2/465353-simple-combat-lanchesters-square-law); [TL.net, Simple Combat: Linear Law](https://tl.net/forum/starcraft-2/465113-simple-combat-lanchesters-linear-law)
- **Designer-facing explainer** of Lanchester's laws for game balance (Ernest Adams). — [Designer's Notebook, "Kicking Butt By the Numbers: Lanchester's Laws"](http://designersnotebook.com/Columns/064_Kicking_Butt_By_the_Number/body_064_kicking_butt_by_the_numbers.htm)
- **LTD and LTD2 heuristics** (from Kovarsky & Buro, used by Churchill et al. and others):
  - LTD ("life-time damage") sums HP × DPF per side and takes the difference.
  - LTD2 uses the square root of HP times DPF, Σ_A √HP·DPF − Σ_B √HP·DPF. It deliberately values several weakened units more than one full-HP unit.
  - Damage per frame is dpf(u) = damage / (cooldown + 1).
  - Sources: [Uriarte & Ontañón (arXiv 1605.05305)](https://arxiv.org/pdf/1605.05305); [Moraes et al., "Asymmetric Action Abstractions…" (arXiv 1711.08101)](https://arxiv.org/html/1711.08101)
  - Caveat: one extract rendered the formula as √(HP × DPF). The canonical form multiplies √HP by DPF, which matches the stated intent of favouring many damaged units. The report writer should use √HP × DPF.
- **Accuracy of these heuristics as winner predictors, on Uriarte & Ontañón's StarCraft combat dataset:**
  - LTD with static DPF: 90.37% and 91.82%.
  - LTD2 with static DPF: 92.09% and 93.22%.
  - The two columns were not labeled in the extract; they are likely two datasets or settings. — [Uriarte & Ontañón (search extract)](https://arxiv.org/pdf/1605.05305)
- **Effective-HP theory** (HP adjusted for damage reduction) has a worked general treatment for tabletop RPG combat. — [The Finished Book, "Effective HP and Damage"](https://tomedunn.github.io/the-finished-book/theory/effective-hp-and-damage/) (found, not read in full)

### Inferences
- **"DPS × HP" works because it approximates Lanchester's square law.** A unit's contribution is how long it lives (HP / enemy DPS) times how much damage it does while alive. LTD2's √HP tempers the overvaluation of single tanky units.
- **The Adept/Marine example is the canonical failure of continuous formulas.** Real damage arrives in chunks, so a target with 1 HP left costs a whole extra attack. TFT auto-attacks and spells are also discrete chunks, so the same rounding error applies.
- **TFT-relevant effective-HP rule (from game knowledge, not sourced in this note):** TFT/LoL-style armor reduces damage by armor/(100 + armor), so effective HP ≈ HP × (1 + armor/100). Another researcher's TFT-mechanics notes should confirm the current formula.
- **No accuracy is reported for "total DPS × total HP" in auto-battlers.** By analogy to StarCraft's ~90–93%, a well-built heuristic could plausibly call most lopsided fights correctly. TFT's spell-heavy design, however, likely lowers that, since mana-gated burst and CC are not captured by DPS × HP.

### Gaps
- No sourced accuracy figures were found for community heuristics in Dota Underlords, Auto Chess, Hearthstone Battlegrounds, Super Auto Pets or Mechabellum. Those communities appear to rely on simulators (HSBG) or experience rather than published formulas.
- No GDC talk on combat-outcome heuristics was found within the search budget.

## 3. Research results on predicting combat outcomes: equation models vs simulation vs learned models

### Takeaway
On StarCraft benchmark battles, every family of predictor lands in a similar 83–94% range for "who wins."
- Learned Lanchester models: ~90–93%.
- Bayesian model: 83–91% depending on training size.
- LTD/LTD2 heuristics: ~90–93%.
- Target-selection Lanchester: up to ~94%.
- SparCraft scripted-behaviour simulation, used as a predictor against real outcomes: ~84–88%.

A simulator is only as good as the behaviour scripts it assumes. A well-fitted equation model can match or beat a simulator whose unit AI differs from the real game. For auto-battlers, the only peer-reviewed outcome-prediction study found (TFT) reached 85% with XGBoost on match-level outcomes, not individual fights.

### Cited Findings
- **Stanescu et al. 2013 ("Predicting Army Combat Outcomes in StarCraft," AIIDE 2013):** a Bayesian model learned from SparCraft-simulated battles predicts the winner of isolated battles. It can also suggest which units would beat a given army. It predicts only the winner. — [Semantic Scholar](https://www.semanticscholar.org/paper/Predicting-Army-Combat-Outcomes-in-StarCraft-St%C4%83nescu-Hernandez/01bc5fa4e79a16161f7215dbf7d210470ba43743); [AIIDE page](https://ojs.aaai.org/index.php/AIIDE/article/view/12683); [ResearchGate](https://www.researchgate.net/publication/285588950_Predicting_army_combat_outcomes_in_StarCraft)
- **Stanescu, Barriga & Buro 2015, head-to-head:** the Lanchester model scored about 90–93% winner accuracy across training-set sizes. The Bayesian baseline scored 83.0% to 91.2% as training size grew, on 500 test battles generated with SparCraft. These are the 2015 paper's re-run of the Bayesian baseline, not necessarily the 2013 paper's own headline. — [Stanescu et al. 2015 (search extract of PDF)](https://ojs.aaai.org/index.php/AIIDE/article/download/12780/12628)
- **The 2015 Lanchester model is pitched as faster than simulation.** The authors note that simulation-based prediction "requires extensive coding to model the game engine accurately." — [AIIDE 2015 abstract](https://ojs.aaai.org/index.php/AIIDE/article/view/12780)
- **In-game use (2015):** plugged into UAlbertaBot to decide attack vs retreat, the version with learned unit-strength values performed about 6% better than default strengths, with roughly a 60% win rate against top AIIDE 2014 bots. The extracts disagree on whether the 6% is a win-rate gain or a prediction-accuracy gain; one says "UAlbertaBot achieved a 60% win rate… improving 6% with learned strength values." — [Stanescu et al. 2015 (search extracts)](https://ojs.aaai.org/index.php/AIIDE/article/download/12780/12628)
- **Uriarte & Ontañón 2018 ("Combat Models for RTS Games"):**
  - Proposes three forward combat models: TS-Lanchester², Sustained DPF and Decreasing DPF.
  - Learns their parameters from replays.
  - Tests winner prediction on a SparCraft-compatible dataset of 4,558 combats.
  - The best model reached up to 94.10% (TS-Lanchester², static DPF), versus about 84–88% for SparCraft simulations using scripted behaviours.
  - Sustained DPF (no attrition, everyone keeps full DPS until the end) performed worst. — [arXiv 1605.05305 (search extracts)](https://arxiv.org/pdf/1605.05305); [arXiv abstract](https://arxiv.org/abs/1605.05305)
- **Related:** "Automatic Learning of Combat Models for RTS Games" (Uriarte & Ontañón, AIIDE 2015) learns combat models from a large set of StarCraft replays. — [AIIDE](https://ojs.aaai.org/index.php/AIIDE/article/view/12793)
- **Auto-battler, TFT Set 13 (Phommee & Natwichai, CMU Data Science and Engineering Record):**
  - About 78,000 samples from the Riot API.
  - Three encodings: label, one-hot and bag-of-words.
  - Four classifiers: k-NN, SVM, Random Forest and XGBoost.
  - XGBoost was best at 85.25% accuracy, F1 0.85.
  - This predicts match outcome from compositions, not a single fight with full board state. — [DSE Record vol. 7 issue 1 (PDF)](https://datascience.cmu.ac.th/storage/articles/96.pdf)
- **Other TFT and auto-battler ML work:**
  - Kristianstad University thesis (2020) applying sports-prediction ML and word2vec embeddings to TFT compositions — [HKR research portal](https://researchportal.hkr.se/en/studentTheses/predicting-teamfight-tactics-results-with-machine-learning-techni-5/)
  - Leiden bachelor thesis "Neural Networks for Auto Battlers" (2021–22) — [LIACS](https://theses.liacs.nl/pdf/2021-2022-KientzL.pdf)
  - A hobby project training a DNN on CNN-extracted gameplay footage to predict the probability of beating a given player (not peer-reviewed) — [GitHub JackXu2333/teamfight-tactics-ai](https://github.com/JackXu2333/teamfight-tactics-ai)
  - A 2026 arXiv paper on a Hearthstone Battlegrounds AI describes the game as an eight-player auto-battler with stochastic shops and battles, hidden information and nearly 1,000 interacting cards. It targets play, not outcome prediction. — [arXiv 2610.33845](https://arxiv.org/abs/2610.33845)

### Inferences
- **The key academic lesson: accuracy is capped by how closely the model matches the real game's targeting and behaviour, not by "equation vs simulation" per se.** SparCraft's simulations scored lower (84–88%) than learned equation models (up to 94%) when predicting replay outcomes because its scripted unit AI did not match human or bot micro.
- **For TFT this favours simulation.** TFT's unit AI is deterministic game code (target nearest, cast at full mana), not human micro, so an engine-faithful simulator should beat equations. That advantage depends on replicating targeting, mana and ability rules exactly.
- **Learned models trained on match results (85%) answer a different question** ("which comp places well") than the single-fight question. They are not directly comparable to the StarCraft single-battle numbers.
- **All published StarCraft accuracies are measured on mostly decided, not near-even, battles.** A 90% headline can hide much lower accuracy on close fights, which are the ones a predictor most needs to get right. This is an inference; the papers' per-margin breakdowns were not accessible.

### Gaps
- Exact per-model numbers for Sustained vs Decreasing DPF, and timing figures (microseconds per prediction vs SparCraft), could not be extracted because the PDFs were blocked.
- No peer-reviewed paper was found that predicts single TFT, Underlords or Auto Chess fight outcomes from full board state, or that compares an equation model against a simulator in an auto-battler.

## 4. Discrete-event (event-driven) simulation: how it works, why it is faster than fixed-tick, and its limits with movement and many timers

### Takeaway
An event-driven simulator keeps a priority queue of "next things that happen" (next attack, mana full, buff expiry, death) and jumps the clock straight to the next event, skipping idle time. Fixed-tick simulation, by contrast, updates every unit every frame. The speed-up is large when events are sparse relative to the tick rate. It shrinks or vanishes when things change continuously (movement, pathing, collision, AoE that depends on exact position) or when many interacting timers fire constantly. Those cases need either frequent "approximate movement" events or a hybrid with a ticked movement phase.

### Cited Findings
- **How it works:** in discrete-event simulation (DES), state changes only at event times and the clock jumps to the next scheduled event. No change is assumed between consecutive events. Events are kept in a priority queue sorted by time. — [Wikipedia: Discrete-event simulation](https://en.wikipedia.org/wiki/Discrete-event_simulation)
- **Why it's faster:** because not every time slice is simulated, a next-event simulation "can typically run faster than a corresponding incremental time simulation." The later the next event, the bigger the jump. — [Wikipedia: DES](https://en.wikipedia.org/wiki/Discrete-event_simulation); [Bressoud, Intro to DES slides (Denison)](http://personal.denison.edu/~bressoud/cs-173/desslides.pdf)
- **Time-stepped strengths:** updates everything at a fixed Δt, which is simpler to implement and reason about, and suits systems where something changes every instant. — [Bohrium Sciencepedia, "Event-driven and Time-stepped Simulation Methods"](https://www.bohrium.com/en/sciencepedia/feynman/neuromorphic_and_brain-inspired_computing_graduate-event-driven_and_time-stepped_simulation_methods); [ExtendSim, modeling methodologies](https://extendsim.com/solutions/simulation/methodologies)
- **Limitation with continuous movement:** DES assumes state is constant between events, so smooth motion must be approximated by scheduling events or by a separate continuous model. The A/B Street traffic simulator gives vehicles "best-case" crossing-time events, and a car that catches up is treated as queued rather than moved continuously. — [A/B Street docs, Discrete event simulation](https://a-b-street.github.io/docs/tech/trafficsim/discrete_event/index.html); [R.P. Churchill, "A Major Difference Between Continuous Simulation and Discrete-Event Simulation"](https://rpchurchill.com/wordpress/posts/2016/01/11/a-major-difference-between-continuous-simulation-and-discrete-event-simulation/)
- **Hybrid models are the usual answer:** time-stepped for continuous dynamics and event-driven for discrete, precisely timed occurrences. — [Bohrium Sciencepedia](https://www.bohrium.com/en/sciencepedia/feynman/neuromorphic_and_brain-inspired_computing_graduate-event-driven_and_time-stepped_simulation_methods)
- **SparCraft, the standard StarCraft combat simulator, is an abstract simulator** that "can handle millions of unit actions per second." It achieves this by abstracting the game rather than emulating the engine frame by frame. — [Churchill & Buro, Portfolio Greedy Search (CIG 2013), Semantic Scholar](https://www.semanticscholar.org/paper/Portfolio-greedy-search-and-simulation-for-combat-Churchill-Buro/f78a522c99cd3056dbfbbeae9d3410f08ab12027); [UAlbertaBot wiki: SparCraft](https://github.com/davechurchill/ualbertabot/wiki/SparCraft-Artificial-Intelligence)

### Inferences
- **Why TFT suits event-driven simulation:** most of a TFT fight is units standing still and auto-attacking on timers (attack speed), gaining mana per hit, and casting at full mana. Those are exactly the sparse, schedulable events DES handles well. A unit attacking every 0.7–1.0 s generates about 1 event per second, versus 30–60 ticks per second in a frame-based engine. That is a plausible 10–50× reduction in work, an estimate not measured in any source here.
- **Where it gets hard in TFT:**
  - the opening walk-in and any re-targeting walks (continuous movement)
  - dashes, knock-backs and pulls
  - AoE and cone spells whose hit set depends on exact positions at cast time
  - dozens of buff and debuff timers (burn, chill, shred, shields expiring) that each spawn events
  - "on death" retargeting cascades
- **A practical design follows from this:** treat movement as discrete hex-to-hex moves (TFT's board is a hex grid, so movement can be scheduled as "arrive at hex X at time t"). Everything else is a timer event. This avoids continuous physics entirely, an inference to be checked against TFT's actual movement implementation.

### Gaps
- No published benchmark was found comparing event-driven vs fixed-tick runtime specifically for game combat simulators.
- No source documents how TFT's own server simulates movement (tick rate or pathing). Another researcher's TFT-mechanics notes should cover this.

## 5. Monte Carlo simulation: runs needed for a stable win probability, and typical simulator runtimes

### Takeaway
A Monte Carlo win rate is a sample proportion, so its uncertainty shrinks with the square root of the number of runs. For a coin-flip fight (true p = 50%), the 95% margin of error is about ±9.8 points at 100 runs, ±3.1 at 1,000, and ±1.0 at 10,000. Each 10× more runs buys only about 3.2× more precision. The most-used real-world auto-battler simulator, Bob's Buddy for Hearthstone Battlegrounds, runs about 10,000 simulations per combat, which its developers found to be the speed/accuracy sweet spot.

### Cited Findings
- **Standard error of a proportion:** SE = √(p(1 − p) / n). The 95% interval is about p ± 1.96·SE (normal/Wald approximation). For p near 0 or 1, or small n, Wilson or other intervals are preferred. — [Wikipedia: Binomial proportion confidence interval](https://en.wikipedia.org/wiki/Binomial_proportion_confidence_interval)
- **Worked numbers** (arithmetic from the formula above):

  | Runs (n) | SE at p = 0.50 | 95% margin at p = 0.50 | 95% margin at p = 0.80 | 95% margin at p = 0.95 |
  |---|---|---|---|---|
  | 100 | 5.0 pts | ±9.8 pts | ±7.8 pts | ±4.3 pts |
  | 1,000 | 1.58 pts | ±3.1 pts | ±2.5 pts | ±1.35 pts |
  | 10,000 | 0.50 pts | ±0.98 pts | ±0.78 pts | ±0.43 pts |
  | 100,000 | 0.16 pts | ±0.31 pts | ±0.25 pts | ±0.14 pts |

- **Bob's Buddy (HSReplay / Hearthstone Deck Tracker):**
  - Simulates "upwards of 10,000" combats per round; the overlay page says it plays out the combat "10,000+ different times."
  - Developers: after "running Bob's Buddy over tens of thousands of turns in our database, we found that having 10,000 simulations strikes a great balance between running quickly and producing very accurate results." They may run fewer on older machines.
  - "Even somewhat 'simple' combats with 6–7 minions on each side of the board already present billions of different possible outcomes," so exhaustive enumeration is infeasible.
  - Sources: [HSReplay, "Introducing Bob's Buddy" (2020)](https://articles.hsreplay.net/2020/04/24/introducing-bobs-buddy/); [HSReplay, "Bob's Buddy: Week 2 Status Update" (2020)](https://articles.hsreplay.net/2020/05/08/more-on-bobs-buddy/); [HSReplay Battlegrounds overlay page](https://hsreplay.net/battlegrounds/overlay/)
- **Bob's Buddy accuracy monitoring (self-reported, not independently audited):**
  - The team says it monitors accuracy across "hundreds of thousands of combat rounds each day."
  - A 2020 update reported a "terminal failure rate" of 0.005%, about 1 in 20,000 turns.
  - Opponent-controlled Secrets are hidden information and cannot be simulated.
  - A help-centre article addresses cases where results "weren't accurate enough to show," meaning the tool suppresses output in some situations; the article itself was not read.
  - Sources: [HSReplay status update](https://articles.hsreplay.net/2020/05/08/more-on-bobs-buddy/); [HearthSim help: "Why did Bob's Buddy tell me its results weren't accurate enough to show?"](https://help.hearthsim.net/en/articles/3948400-why-did-bob-s-buddy-tell-me-its-results-weren-t-accurate-enough-to-show)
- **Runtime:** HSReplay describes prediction as happening "in the blink of an eye" but publishes no millisecond figure. — [HSReplay](https://articles.hsreplay.net/2020/04/24/introducing-bobs-buddy/)
- **Open-source HSBG simulator:** runs n simulations and reports statistics, default n = 1,000. — [GitHub twanvl/hearthstone-battlegrounds-simulator](https://github.com/twanvl/hearthstone-battlegrounds-simulator)
- **SparCraft throughput:** "millions of unit actions per second." — [Churchill & Buro 2013 (Semantic Scholar)](https://www.semanticscholar.org/paper/Portfolio-greedy-search-and-simulation-for-combat-Churchill-Buro/f78a522c99cd3056dbfbbeae9d3410f08ab12027)
- **Search with simulation in the loop:** Portfolio Greedy Search ran full search with simulation playouts within 40 ms per decision on battles up to 50 vs 50 units. — [Churchill & Buro 2013](https://www.semanticscholar.org/paper/Portfolio-greedy-search-and-simulation-for-combat-Churchill-Buro/f78a522c99cd3056dbfbbeae9d3410f08ab12027); [ResearchGate](https://www.researchgate.net/publication/261527070_Portfolio_greedy_search_and_simulation_for_large-scale_combat_in_starcraft)

### Inferences
- **Plain-language version:** 1,000 simulated fights tells you "about 60%, give or take 3." 10,000 tells you "about 60%, give or take 1." For deciding who is favoured, 1,000 runs is usually enough. For displaying a precise percentage or ranking near-identical boards, 10,000 is the practical standard (Bob's Buddy's choice).
- **Sequential stopping saves most of the cost.** Lopsided fights can stop early, since 200 runs showing 98% wins already has a 95% margin under ±2 points; close fights run longer. This is standard statistics, not taken from a cited source here.
- **Back-of-envelope budget for TFT:** a fight is roughly 16 units × ~30 s, about a few thousand events if event-driven. At SparCraft-like throughput (millions of actions per second), one fight takes on the order of 1 ms. So 10,000 runs ≈ 10 s single-threaded and 1,000 runs ≈ 1 s, suggesting a 1,000–2,000 run default with parallelism. This is an extrapolation, not a measured figure.
- **The real accuracy risk is model error, not Monte Carlo noise.** Bob's Buddy's main failure sources are hidden information and unsupported card interactions, not sample size. A TFT predictor's error will likewise be dominated by unknown or unmodeled mechanics (item procs, augments, positioning), not run count.

### Gaps
- No published millisecond-per-combat runtime for Bob's Buddy or Firestone was found. Firestone's simulator docs did not surface in search.
- No independent audit of Bob's Buddy's predicted-vs-actual calibration was found.

## 6. Expected-value approaches: when replacing random crits/procs with averages gives the right winner, and when it fails

### Takeaway
Replacing randomness with its average (e.g. crit chance × crit damage as a flat DPS multiplier) gives the correct favourite when the fight is lopsided relative to the spread of random outcomes. It produces a single, falsely confident answer when the fight is close, or when outcomes hinge on thresholds: a kill landing just before a cast, a shield breaking, a unit surviving at 1 HP. Win probability is a step function of damage, and the average of a step function is not the step function of the average. No empirical study measuring this for auto-battlers was found.

### Cited Findings
- **Discrete thresholds create large errors in averaged formulas.** The SC2 forum example: averaged math says an Adept needs about 2.05 attacks to kill a Marine; the real number is 3. Averaged damage hides integer attacks-to-kill thresholds. — [Blizzard SC2 forums](https://us.forums.blizzard.com/en/sc2/t/unit-counters-by-lanchesters-law/7501)
- **Branching randomness is large even in small auto-battler fights:** 6–7 minions per side already produce "billions of different possible outcomes" (Hearthstone Battlegrounds, whose combat randomness is mainly random target selection and random effects). Its developers chose 10,000-run Monte Carlo rather than any averaged formula. — [HSReplay, Bob's Buddy status update](https://articles.hsreplay.net/2020/05/08/more-on-bobs-buddy/)
- **Comparison of attrition assumptions:** Uriarte & Ontañón's "Sustained DPF" model assumes units deal full damage until the end; "Decreasing DPF" reduces damage as units die. Sustained performed worst. Ignoring the order and timing of deaths, a kind of averaging over the fight, hurts accuracy. — [Uriarte & Ontañón (arXiv 1605.05305)](https://arxiv.org/abs/1605.05305)

### Inferences
- **When EV gets the winner right:**
  - the gap in effective strength is large compared with the swing randomness can create (e.g. a 3-star carry vs 1-star board)
  - many small random events average out over a long fight (law of large numbers: 100 auto-attacks with 25% crit land close to 25 crits)
  - there are no hard thresholds near the decision point
- **When EV fails:**
  1. Close fights, where randomness decides and EV outputs "A wins" with no probability. Monte Carlo would say "52%."
  2. Few, high-variance events: one big crit spell, a dodge on the key cast, a single random-target ability (e.g. a nuke that may or may not hit the carry).
  3. Thresholds: kill-before-cast races, shield vs burst ("does the shield absorb the one-shot?"), execute effects below X% HP, revive or guardian-angel style triggers.
  4. Chain reactions: if the carry dies 0.5 s earlier, the entire second half of the fight changes. Averaging damage does not average outcomes.
- **Practical rule (inference):** use EV, or a single deterministic run with averaged randomness, as a fast first-pass score. Switch to Monte Carlo when that score's margin is small, or when the board contains known high-variance, threshold-type effects.
- **Hybrid tactic (inference):** run one EV simulation plus a "pessimistic" and an "optimistic" deterministic run (e.g. no crits vs max crits on the key cast). If all three agree, skip Monte Carlo.

### Gaps
- I found no published study quantifying how often EV/deterministic models pick the wrong winner versus Monte Carlo in any game. The failure modes above are reasoned from first principles plus the cited threshold example, not measured.

## 7. Where equation models fail: positioning, movement, clustering-dependent AoE, CC timing, chain reactions, overkill, healing/shield thresholds

### Takeaway
Equation models treat each army as a smooth pool of HP and DPS, so they systematically miss anything that depends on where units stand, which unit is hit when, or discrete "all-or-nothing" events. The cited literature shows improvement each time a model adds target selection (TS-Lanchester²), attrition ordering (Decreasing DPF) or terrain. That confirms these factors carry real predictive weight. Auto-battlers like TFT are dominated by exactly these factors: positioning, spell AoE, CC and on-death triggers.

### Cited Findings
- **Overkill / discrete-hit error:** Adept vs Marine, 2.05 averaged attacks vs 3 real attacks, as above. — [Blizzard SC2 forums](https://us.forums.blizzard.com/en/sc2/t/unit-counters-by-lanchesters-law/7501)
- **Target selection matters:** adding explicit target-selection policies to the square law (TS-Lanchester²) gave the best accuracy in Uriarte & Ontañón's study, up to about 94%, and beat models without it. — [Uriarte & Ontañón](https://arxiv.org/abs/1605.05305)
- **Order of deaths matters:** the Sustained DPF model, which ignores that dead units stop shooting, was the worst performer. — [Uriarte & Ontañón](https://arxiv.org/abs/1605.05305)
- **Terrain/positioning matters enough that a published StarCraft battle predictor adds topography.** — [Springer, "Battle Prediction System in StarCraft Combined with Topographic Considerations"](https://link.springer.com/chapter/10.1007/978-981-15-0187-6_14) (title and abstract only)
- **Engagement geometry:** the linear law applies at choke points where only some units can fight, and the square law where all can. Which law applies depends on geometry, not on unit stats. — [TL.net Linear Law](https://tl.net/forum/starcraft-2/465113-simple-combat-lanchesters-linear-law); [Washburn NPS](https://faculty.nps.edu/awashburn/Files/Notes/Lanchester.pdf)
- **The square law breaks down for multilateral battles** (more than two sides), and mixed aimed/area fire makes the system nonlinear. — [Kress, MDPI 2020](https://www.mdpi.com/2227-7390/8/5/737); [MacKay, arXiv math/0606300](https://arxiv.org/pdf/math/0606300)
- **Simulation is not automatically correct either.** SparCraft's scripted-behaviour simulations scored lower (~84–88%) than learned equation models (up to ~94%) when predicting real StarCraft combat outcomes, because the scripts did not match real unit control. — [Uriarte & Ontañón](https://arxiv.org/pdf/1605.05305)

### Inferences
TFT-specific failure modes, by mechanism (reasoned from the above):
- **Positioning and movement.** Melee units' time-to-engage, backline access (assassins jumping) and corner stacking all change who is hit first. Equations have no positions.
- **AoE vs clustering.** A spell hitting "all enemies within 2 hexes" is worth 1× to 5× depending on formation. An equation must assume an average cluster size, which is wrong for spread or stacked boards.
- **Crowd-control timing.** A stun landing just before the enemy carry reaches full mana delays or denies the cast entirely, a timing threshold. Averaged "CC uptime" cannot represent "denied the one cast that mattered."
- **Mana and cast thresholds.** Spell damage is a large lump released at a discrete time. Fights are often races to the first cast, so "DPS" is the wrong abstraction for casters.
- **Chain reactions and retargeting.** When a frontliner dies, every enemy picks a new target, walks, and possibly overkills. On-death triggers (e.g. summons, item procs) add events. Equations assume smooth, independent attrition.
- **Overkill.** Several units attacking a nearly-dead target waste damage. The square law assumes zero waste; real waste grows with focus fire.
- **Healing and shield thresholds.** A shield that exactly absorbs a burst nullifies it; one point less and the carry dies. Healing over time interacts with burst timing. Equations can add "effective HP" but cannot represent "absorbed vs not absorbed."
- **Net:** equations are good at "which board is generally stronger" and poor at "who wins this specific matchup." The literature's best equation models compensate by adding exactly the simulation-like features (target selection, ordering) that move them toward simulators.

### Gaps
- No source quantifies how much each factor (AoE, CC, overkill) contributes to prediction error. The ranking above is qualitative.

## 8. Search/optimization on top of a fast evaluator: a cheap formula to prune, a simulator to verify; examples in game AI

### Takeaway
Game-AI practice mirrors chess engines: a cheap evaluation (LTD/LTD2, Lanchester) scores many candidate states, and a simulator is used for playouts or verification. StarCraft research shows this works:
- Churchill & Buro's Portfolio Greedy Search wraps SparCraft simulation playouts in a search that ran within 40 ms per decision for battles up to 50 vs 50, beating Alpha-Beta and UCT at large scales.
- Other work evaluates states with LTD2 after a short 100-step simulated playout.
- Bots have used Lanchester and combat models directly for attack/retreat decisions, with measurable win-rate gains.

For a TFT predictor, this supports a hybrid: a formula or ML score to rank many candidate boards or positionings, then simulation, with Monte Carlo where randomness matters, to verify the top few.

### Cited Findings
- **Portfolio Greedy Search** (Churchill & Buro, CIG 2013) is a hill-climbing search over scripted behaviours using simulation playouts for evaluation. It beat Alpha-Beta and UCT on StarCraft battles up to 50 vs 50 under a 40 ms real-time limit per search. PGS loses to AB/UCT on small battles but easily beats them at larger sizes. — [Semantic Scholar](https://www.semanticscholar.org/paper/Portfolio-greedy-search-and-simulation-for-combat-Churchill-Buro/f78a522c99cd3056dbfbbeae9d3410f08ab12027); [UAlbertaBot wiki: SparCraft AI](https://github.com/davechurchill/ualbertabot/wiki/SparCraft-Artificial-Intelligence)
- **Model-based heuristic search for StarCraft combat** has been analysed in "An Analysis of Model-Based Heuristic Search Techniques for StarCraft Combat Scenarios" (AIIDE). — [AIIDE](https://ojs.aaai.org/index.php/AIIDE/article/view/12962) (title found, contents not read)
- **Evaluation after a short simulated playout:** one approach simulates forward 100 state-transition steps from state s to reach s′, then uses the LTD2 value of s′ as the value of s. That is a cheap formula applied after a short simulation, a classic hybrid. — [Moraes et al., arXiv 1711.08101](https://arxiv.org/html/1711.08101)
- **Lanchester model as a bot decision tool:** Stanescu et al. 2015 integrated their Lanchester predictor into UAlbertaBot to decide when to attack or retreat. Learned strengths gave about a 6% improvement, with roughly a 60% win rate vs top 2014 bots (see the caveat in section 3 on what the 6% measures). — [AIIDE 2015](https://ojs.aaai.org/index.php/AIIDE/article/view/12780); [PDF extract](https://ojs.aaai.org/index.php/AIIDE/article/download/12780/12628)
- **Combat models for tactical decisions in real games:** in Uriarte & Ontañón's in-game tests, the Decreasing DPF model gave the best tactical performance, winning 75% of games and losing none. This differs from the winner-prediction ranking, where TS-Lanchester² led. — [Uriarte & Ontañón (search extract)](https://arxiv.org/pdf/1605.05305)
- **The 2013 Bayesian model was also designed for decision support:** it can identify which units would defeat a given army, i.e. army composition search. — [Semantic Scholar](https://www.semanticscholar.org/paper/Predicting-Army-Combat-Outcomes-in-StarCraft-St%C4%83nescu-Hernandez/01bc5fa4e79a16161f7215dbf7d210470ba43743)
- **Prismata's Hierarchical Portfolio Search** (Churchill & Buro, AIIDE 2015) is a later portfolio-search approach in a commercial game. — referenced in [Churchill PhD thesis, "Heuristic Search Techniques for Real-Time Strategy Games"](https://ualberta.scholaris.ca/server/api/core/bitstreams/3bd76db8-2ea1-4264-afc3-92e8ed690a13/content) (not read in detail)
- **A survey on AI and wargaming** covers combat simulation and search in military and game contexts. — [arXiv 2009.08922](https://arxiv.org/pdf/2009.08922) (not read in detail)

### Inferences
- **Recommended architecture for a TFT fight predictor**, synthesising all sections (an inference, not a sourced conclusion):
  1. **Tier 0, instant formula** (microseconds): effective-HP × DPS / LTD2-style score with a fitted exponent, plus burst-adjusted spell DPS. Use it to rank or prune hundreds of candidate boards, item placements or positionings, and to show a rough "strength" number. Expect it to be right on lopsided fights and unreliable on close ones; the StarCraft analogue is ~90–93% winner accuracy overall.
  2. **Tier 1, deterministic event-driven simulation** (about 1 run, ~ms): faithful targeting, mana, casts, CC, on-death retargeting, hex-based movement, with randomness replaced by expected values. Use it to verify the top candidates and pick the favourite.
  3. **Tier 2, Monte Carlo event-driven simulation** (1,000–10,000 runs): run only when tier 1's margin is small, or the board has high-variance or threshold effects. It reports a win probability with an error bar (±3 points at 1,000 runs, ±1 at 10,000 for a 50/50 fight).
  4. **Optional ML layer:** learn residual corrections or calibrate the formula from real match data (cf. 85% XGBoost on TFT match outcomes; learned Lanchester strengths +6% in StarCraft). Do not rely on ML alone for single-fight prediction: it has no access to timing and threshold mechanics unless they are engineered in, and requires large labelled fight datasets.
- **Why not pure equations:** the literature's best equation models reach ~94% only by adding simulation-like features, and they still have no notion of positions, AoE geometry or cast timing, which TFT is built around.
- **Why not only fixed-tick Monte Carlo:** it costs 10–50× more per run than event-driven (estimate). Bob's Buddy shows 10,000 runs is practical only if each run is cheap, and model fidelity, not run count, dominates error.

### Gaps
- No public documentation was found of a TFT-specific combat simulator, its accuracy, or its runtime. Another researcher's tools survey may cover this.
- Mechabellum, Super Auto Pets and Dota Underlords community simulators or heuristics did not surface within the search budget. No accuracy claims can be made for them.
- Firestone's simulator details (run count, runtime) were not found. Only Bob's Buddy (HDT/HSReplay) is documented here.
