# Existing TFT Combat Simulators, Fight Predictors and Related Tools (as of 2026-11-29)

Research method note: this session's network only allowed GitHub, package registries and the search engine. Direct fetches of predictft.com, tft-elo.com, media.gdcvault.com, raw.communitydragon.org and most non-GitHub sites failed. Facts about those sites come from search-engine summaries of the pages, which are less reliable than a full read, and are flagged as such. GitHub repo metadata (stars, created and last-push dates) comes from the GitHub repository search API, queried on 2026-11-29. The Firestone simulator facts come from reading the published npm package code directly (v1.1.782).

## 1. Which TFT combat simulators exist or have existed, and which are defunct (and why)?

### Takeaway
There is no mainstream, accurate, maintained TFT board-vs-board fight simulator. What exists is: (a) one serious open-source tick-based simulator (tacticians-academy) that stopped at Set 6.5 and was last pushed in March 2024; (b) RL research simulators (Set 4, Set 17) built for AI training, not player use; (c) a wave of small 2025–2026 hobby projects, including some Set 18 web tools (PredicTFT, TFT Lab, tft-battle-sim); and (d) one notable 2022 public simulator that was taken down "due to IP". None of the big stats sites (MetaTFT, tactics.tools, Mobalytics, Blitz, lolchess, tftactics) offers fight simulation.

### Cited Findings
**Current or recent (2025–2026) TFT tools**
- **PredicTFT** (predictft.com) bills itself as a free "TFT fight predictor and win chance calculator (Set 18)". You set up both boards and it returns win chance, survivors and damage to the player. It also has daily positioning challenges. I could not fetch the site, so I don't know its method, accuracy or author. — [PredicTFT](https://predictft.com/) (search-engine summary only)
- **TFT Lab** (HugoLacaci/tft-lab, plus a fork at hoangnguyenhung1998/tft-lab) is a study site whose team planner has a "Versus" mode and a "Monte-Carlo fight simulator". "Simulate fight" runs `lib/sim` N times and reports win rate, survivors, fight length and per-unit damage dealt, taken and healed. It was created 2026-09-21, last pushed 2026-11-28, and has 1 star. — [GitHub: tft-lab](https://github.com/HugoLacaci/tft-lab); [fork](https://github.com/hoangnguyenhung1998/tft-lab)
- **hamzarazaqpur/tft-battle-sim** is a work-in-progress fight simulator for Set 18, active 2026-09-05 to 2026-10-19, with 0 stars. — [GitHub: tft-battle-sim](https://github.com/hamzarazaqpur/tft-battle-sim)
- **bryanliu08/TFT_SIM** is described in a search snippet as "an open, data-driven simulator built on WordPlay", with Set 18 content "built from client data (patch 16.19)". The repo page returned 404 when fetched, so it may be private or deleted. Unverified. — [GitHub: TFT_SIM (search snippet)](https://github.com/bryanliu08/TFT_SIM)
- **carsonhu/tftsimulator** (live at tftsimulator.app) is a damage and value simulator, not a two-board fight simulator. It aims to "mathematically determine the value that different items, buffs, augments, anomalies provide to different units" and plots "marginal DPS increase". Its files are per-set Python modules (`set18champs.py`, `set18items.py`, …). It runs in the browser through Pyodide. It was created 2025-03-29, last pushed 2026-11-26, and has 4 stars. An earlier repo, carsonhu/tft_simulator ("Damage simulator for Teamfight Tactics"), ran 2024-07 to 2025-03. — [GitHub: carsonhu/tftsimulator](https://github.com/carsonhu/tftsimulator); [GitHub: carsonhu/tft_simulator](https://github.com/carsonhu/tft_simulator)
- **sai3zung1/simfight-tactics** is a "Teamfight Tactics combat simulator" created 2026-05 and last pushed 2026-09, with 0 stars. I did not read its README. — [GitHub: simfight-tactics](https://github.com/sai3zung1/simfight-tactics)
- **Mqw7373/tft-replay-viewer** is a "Local-first TFT combat log viewer: replay positions, inspect damage timelines and audit raw events", from 2026-09. It replays combats rather than predicting them. — [GitHub: tft-replay-viewer](https://github.com/Mqw7373/tft-replay-viewer)
- **liuc030722-sudo/tft-balance-simulator** is a Python and PostgreSQL data pipeline with a "simplified combat simulator". Monte Carlo analysis is listed as planned. It describes itself as a simplified research model, not a full client reproduction. — [GitHub: tft-balance-simulator](https://github.com/liuc030722-sudo/tft-balance-simulator)
- **rentierek/ludki_tftools** describes itself as "A highly accurate, data-driven combat simulator for Teamfight Tactics", but the repository is empty. It was created and last pushed on 2025-07-15. — [GitHub: ludki_tftools](https://github.com/rentierek/ludki_tftools)
- **TFT ELO** (tft-elo.com) rates any board on one scale. The rating gap between two boards converts to the probability that one beats the other. It has a Builder and an Overwolf overlay that "reads your board between rounds and rates it during play". It is a learned rating, not a simulator (see section 5). — [TFT ELO](https://www.tft-elo.com/) (search-engine summary only)

**Older or defunct TFT simulators**
- **tacticians-academy/teamfight-simulator** is the most complete open-source tick-based simulator found. It was created 2021-12-31, last pushed 2024-03-16, and has 47 stars, 12 forks and 956 commits. Its code is organized under `set6` and it shipped a Set 6.5 milestone. Past sets appear only as future ideas. It is effectively dormant: there have been no pushes for about 2.7 years, and it never moved past Set 6.5. — [GitHub: teamfight-simulator](https://github.com/tacticians-academy/teamfight-simulator)
- **"Teamfight Tactics Simulator" by Bniais** (itch.io, released Sep 27, 2022) was promoted on r/CompetitiveTFT. You could "create any comp and make them fight each other, with speedup and stats" to help competitive players "figure out positioning". Both the Reddit post and the itch.io page were later edited to "[DISABLED DUE TO IP]", and the itch.io status is "Canceled". No Riot statement or takedown notice was found. A Reddit commenter had predicted Riot would shut it down because a tool that computes winning positions against an opponent's board could be used live. — [Reddit mirror: TFT Simulator Released](https://pomegranate.glitch.me/r/CompetitiveTFT/comments/xr35fz/tft_simulator_released/); [itch.io: tft simumalor](https://bniais.itch.io/tft-simumalor)
- **silverlight6/TFTMuZeroAgent** is "A Teamfight Tactics Set 4 battle simulator for reinforcement learning", covering shops, combat, items, traits and positioning. It has 232 stars, 54 forks, 735 commits and an Apache-2.0 license. It is an RL environment (PettingZoo and Gymnasium), not a player tool, and has no sign of moving past Set 4. — [GitHub: TFTMuZeroAgent](https://github.com/silverlight6/TFTMuZeroAgent)
- **utilForever/AlphaTFT** is a "Teamfight Tactics simulator using C++ with some reinforcement learning", with 13 stars. It was active only from 2020-02 to 2020-04. — [GitHub: AlphaTFT](https://github.com/utilForever/AlphaTFT)
- **TikaWorld/TFT-simulator** is an early Python project built on SimPy. Its stated first goal was to predict a deck's "pov (percent of victories)". — [GitHub: TFT-simulator](https://github.com/TikaWorld/TFT-simulator) (search snippet)
- **Other small or dead repos:** Avadaa/Teamfight-Tactics-simulator (10 stars, last push 2022-11) — [GitHub](https://github.com/Avadaa/Teamfight-Tactics-simulator). NOTF-API/tft-simulator-web, a Vue3 web simulator in Chinese (7 stars, a single push in 2023-01) — [GitHub](https://github.com/NOTF-API/tft-simulator-web). etngo2001/ThinkFast (2024-01 to 2024-02) — [GitHub](https://github.com/etngo2001/ThinkFast). ash-s03/tft-visual-combat-sim (2024-06) — [GitHub](https://github.com/ash-s03/tft-visual-combat-sim).
- **Related tools that are not fight simulators:** rolldown practice tools such as bryanjwong/rolldown (created 2020-03, still pushed 2026-02) — [GitHub](https://github.com/bryanjwong/rolldown); and "next opponent" predictors such as geoffnelson94/TFT_NextFight (2020) — [GitHub](https://github.com/geoffnelson94/TFT_NextFight).

**Stats sites**
- Searches found no documented fight-simulation or matchup feature on MetaTFT or tactics.tools, only drag-and-drop team builders ("drag and drop units, items, augments & legends to create your custom TFT comps"). — [MetaTFT Team Builder](https://www.metatft.com/team-builder/team_29f205de-02d7-4b3e-b0c0-4f55ee62faad); [tactics.tools Team Builder](https://tactics.tools/team-builder)
- Mobalytics' overlay shows "ideal units and formation positionings" for a chosen comp. Its paid Plus tier lists "Predicts Opponents" (who you will fight next) and a Lobby Scouter. Neither predicts fight outcomes. — [Mobalytics TFT overlay guide](https://mobalytics.gg/blog/tft/how-to-use-the-mobalytics-tft-overlay/); [Mobalytics overlay](https://mobalytics.gg/tft-overlay/)
- Blitz's TFT overlay covers augment info, benchmarking, comp tips, an item cheat sheet, leveling and "matchup tracking" of opponents already faced. Again, there is no fight prediction. — [Blitz TFT overlays](https://blitz.gg/overlays/tft); [TFTSense comparison](https://tftsense.gg/comparison/)

### Inferences
- The only serious public tick-based TFT simulator for players (tacticians-academy) died after one set. The likely cause is the per-set cost of re-implementing every ability, trait and augment, which its own README lists as a requirement each set (see section 4). The 2022 itch.io tool died over IP or Riot concerns.
- 2026 brought a cluster of new hobby projects targeting Set 18: PredicTFT, TFT Lab, tft-battle-sim, TFT_SIM, and tftsimulator.app for DPS. The space is active but fragmented, and none has visible traction (all have 0–4 stars).
- Several tool pages refer to "Set 18" as live in late 2026, and one tactics.tools page mentions Set 19, possibly PBE. Set numbering in sources should be double-checked.

### Gaps
- I could not read PredicTFT's or TFT ELO's pages directly, so their methods, authors, accuracy and pricing are unknown beyond the search summaries.
- I found no evidence of fight simulators on lolchess.gg or tftactics.gg; searches returned only team builders for those sites. I found no Reddit complaint threads specifically about current simulators.
- I did not read the READMEs of sai3zung1/simfight-tactics, hamzarazaqpur/tft-battle-sim or bryanliu08/TFT_SIM, because per-repo API access was blocked and TFT_SIM returned 404.

## 2. What inputs do they take, and how do they compute results (tick-by-tick vs formulas vs match statistics; Monte Carlo)?

### Takeaway
There are three architectures. **Tick-based engines** (tacticians-academy, TFT Lab, TFT_GOAT's engine, TFTMuZero) reproduce pathing, targeting, attacks, mana and casts; TFT Lab repeats the fight N times as Monte Carlo. **Learned predictors** (hubkrieb ViT, TFT ELO, TFT_GOAT's CombatNet, Riot's internal neural simulator) map two boards straight to a win probability. **Value or DPS calculators** (tftsimulator.app) model a single unit's damage. Inputs almost always include units, stars, items and hex positions. Traits are usually derived from the board. Augments are the most commonly missing input.

### Cited Findings
- **tacticians-academy:** you place units on two teams and set items, star levels and augments per team. Traits are not a direct input; they come from the data. The engine runs as "a series of game ticks". Assassins jump to the backline, units pathfind into range, auto-attack, gain mana and cast, and the fight "runs until one team is left standing". It has an optional replay layer but no animation interpolation. It also has a rolldown mode. — [GitHub: teamfight-simulator](https://github.com/tacticians-academy/teamfight-simulator)
- **TFT Lab:** hex board, star level, up to 3 items per unit, and up to 3 augments per side. Traits are computed by breakpoint tier. It is Monte Carlo (it runs the sim N times; N is not stated). It models base stats, attack speed, crit, range, mana and item effects. Stars scale "health ×1.8 and attack damage ×1.5 per star". Abilities are **approximated**: "abilities are modelled by cost and star and by the stat their text scales with." — [GitHub: tft-lab](https://github.com/HugoLacaci/tft-lab)
- **TFT_GOAT (Set 17):** a pluggable combat resolver with three backends: HeuristicResolver (board strength), NeuralResolver (learned "CombatNet" surrogate for P(win | board A, board B)), and EngineResolver (a "faithful but slow" tick-by-tick engine with a hex grid, real stats, abilities, CC, omnivamp, grievous wounds, durability, shields and ability crit). — [GitHub: TFT_GOAT](https://github.com/MielPopsssssss/TFT_GOAT)
- **hubkrieb/tft-round-prediction:** a learned model. "The models see units, star levels, items, positions and traits, nothing else." Augments are not included. The CNN and ViT models use unit and item placement plus traits; the XGBoost model uses units, traits and total board cost. It ships a FastAPI board-builder web app with ONNX inference. — [GitHub: tft-round-prediction](https://github.com/hubkrieb/tft-round-prediction)
- **TFT ELO:** trained on ranking tasks ("which of two boards won a fight and how the eight boards in a Grandmaster lobby finished"). The win probability is a logistic function of the rating difference divided by a learned temperature. — [TFT ELO](https://www.tft-elo.com/) (search-engine summary only)
- **PredicTFT:** inputs are two boards; outputs are win chance, survivors and player damage. The method is unknown. — [PredicTFT](https://predictft.com/) (search-engine summary only)
- **Riot internal (GDC 2023):** Riot data scientist Ran Cao presented "Simulating Teamfight Tactics Using Deep Learning for Fast Reinforcement Learning AI Training". Riot built a version of TFT outside the game engine that used a neural network to predict combat outcomes instead of fully simulating each fight. The slides reportedly compare CNN, Transformer and CNN+Transformer architectures for predicting damage distributions. — [GDC Vault](https://gdcvault.com/play/1028851/Machine-Learning-Summit-Simulating-Teamfight); [slides PDF](https://media.gdcvault.com/gdc2023/Slides/Simulating++Teamfight+Tactics_Cao_Ran.pdf) (not fetched directly; search-engine summary only)
- **JackXu2333/teamfight-tactics-ai (archived, ~2022):** a CNN extracts items, units and levels from YouTube gameplay frames, then a deep network outputs win probability against a particular opponent. — [GitHub: teamfight-tactics-ai](https://github.com/JackXu2333/teamfight-tactics-ai)
- Riot designers describe a typical TFT combat as lasting about 15–25 seconds. — [PCGamesN Set 16 interview](https://www.pcgamesn.com/teamfight-tactics/set-16-paris-open-interview)

### Inferences
- Two-board tools are converging on the same inputs: unit, star, items (up to 3), hex position, auto-derived traits, and optionally augments. Augments, plus set-specific mechanics such as anomalies and legends, are the main dividing line between "approximate" and "faithful" tools.
- A full TFT fight is a real-time 15–25 s combat with pathing and targeting. A tick engine × N Monte Carlo runs is therefore much more expensive than an HSBG combat, which is why Riot and TFT_GOAT both moved to neural surrogates for speed.

### Gaps
- No TFT tool found publishes a speed figure (fights per second or time to answer). I could not find N (the simulation count) for TFT Lab or PredicTFT.

## 3. How accurate are they, and what do users complain about?

### Takeaway
No TFT tick simulator publishes an accuracy figure against real fights. All accuracy numbers come from ML predictors and are self-reported: about 82% accuracy and 0.907 ROC AUC (hubkrieb ViT, Set 16, 4.8M rounds), and about 83% agreement with its own engine / about 85% on real games (TFT_GOAT). Simulator authors themselves warn about approximated abilities, measured-by-hand values, missing overtime rules and weak pathfinding.

### Cited Findings
- **hubkrieb ViT (self-reported):** ROC AUC 0.907, accuracy 0.819, log-loss 0.381, Brier 0.124 on a chronological newest-10% test split. The baselines were CNN (0.882 AUC / 0.791 acc) and XGBoost (0.802 / 0.722). — [GitHub: tft-round-prediction](https://github.com/hubkrieb/tft-round-prediction)
- **hubkrieb limitations (self-stated):** "Combat RNG caps accuracy" (identical boards can produce different outcomes); "No damage information" (labels are win/loss only); augments are invisible; and "Out-of-distribution boards" — hand-built boards with impossible positions still get confident predictions. — [GitHub: tft-round-prediction](https://github.com/hubkrieb/tft-round-prediction)
- **TFT_GOAT (self-reported):** CombatNet trained on 8,000 engine pairs gives "~83% agreement with the tick-by-tick engine". Trained on challenger Riot API games, it gives "~85% accuracy at predicting which board places higher". A "Robust hybrid surrogate" reaches "real val ~0.88". Note that the Riot-API version predicts relative final placement, not individual fights. Item procs and augment combat logic are listed as coverage gaps. — [GitHub: TFT_GOAT](https://github.com/MielPopsssssss/TFT_GOAT)
- **tacticians-academy (self-stated caveats):** a closed feature "doesn't mean it's working exactly like should in the original game". "Some values must be experimentally determined" by manually timing or measuring the live game. Some features are "a placeholder that makes a good-enough approximation". It is missing the "30 second overtime limit", and its "pathfinding needs improvement". — [GitHub: teamfight-simulator](https://github.com/tacticians-academy/teamfight-simulator)
- **TFT Lab (self-stated):** "The simulator is an estimate, not the client"; abilities and augments are approximations; summon (plant) stats are estimates. — [GitHub: tft-lab](https://github.com/HugoLacaci/tft-lab)
- **TFT Lab maintenance fragility:** its page records a 2026-09-23 incident where a "patch 18.3 rename" broke the data sync. — [GitHub: tft-lab](https://github.com/HugoLacaci/tft-lab)
- An EONSR article (Jan 2026) on "real-time win probability estimation for Set 16" claims a one-hex positioning shift can swing win probability by 30% or more. There is no visible methodology, so treat it as an unverified, likely content-marketing claim. — [EONSR](https://eonsr.com/en/real-time-win-probability-estimation-for-set-16-combat-rounds/) (search-engine summary only)

### Inferences
- About 82% accuracy is a reasonable self-reported ceiling for board-only ML on real fights, given combat RNG and hidden augments. It is a benchmark to beat or match, not an independently verified figure.
- A board-only ML model is weakest exactly where a "what-if" tool is used most: hand-built, unusual or theorycraft boards that are out of distribution. A simulator is weakest on fidelity (abilities, augments, pathing). This argues for a hybrid.

### Gaps
- I found no independent, third-party accuracy audit of any TFT simulator or predictor, and no user-review threads quantifying complaints about PredicTFT, TFT Lab or TFT ELO.

## 4. How do they keep up with patches and new sets?

### Takeaway
Stats, items and traits are pulled automatically from CommunityDragon, but ability, trait and augment *behaviour* must be hand-coded each set. That per-set cost is the main reason TFT simulators die: tacticians-academy stalled at Set 6.5, TFTMuZero at Set 4. Projects that avoid per-ability coding (TFT Lab's cost/star heuristics, ML models retrained on new match data) trade fidelity for maintainability.

### Cited Findings
- tacticians-academy "Generates champion/trait/augment/item stats and assets from the current patch, thanks to Community Dragon", but "each new Set requires new champion abilities, traits, and augments" to be implemented. — [GitHub: teamfight-simulator](https://github.com/tacticians-academy/teamfight-simulator)
- TFT Lab syncs set data from CommunityDragon (`en_us.json`), with Data Dragon as fallback, and auto-detects the live set as the highest set number. It states "Riot ships no ability numbers", so it models abilities by cost, star and scaling stat. — [GitHub: tft-lab](https://github.com/HugoLacaci/tft-lab)
- TFT_GOAT claims its content layer is data-driven so that "a new TFT set is a data refresh, not a rewrite". It uses CommunityDragon for Set 17 static content and shop odds, plus a per-entity audit file marking items as implemented, partial or shadowed. — [GitHub: TFT_GOAT](https://github.com/MielPopsssssss/TFT_GOAT)
- carsonhu/tftsimulator uses per-set hand-written modules (`set18champs.py`, `set18items.py`, …) plus `download_reference_data.py` and `patch_pin.json`. It also has a `verify_varus_mana.py` script and a test suite. — [GitHub: tftsimulator](https://github.com/carsonhu/tftsimulator)
- The ML predictor (hubkrieb) was trained on Set 16, patches 16.1–16.4 (Dec 2025 – Feb 2026). It needs new round data each set. — [GitHub: tft-round-prediction](https://github.com/hubkrieb/tft-round-prediction)
- Riot's public match API (tft-match-v1) "only gives the final boards", so round-by-round training data must come from somewhere else. A user asked whether hubkrieb used "Overwolf, MetaTFT, or something you built yourself", with no answer as of Oct 2026. — [GitHub issue #10](https://github.com/hubkrieb/tft-round-prediction/issues/10)
- Riot's TFT policy page noted (historically, patch 9.19) that only last_round, level, placement and puuid were guaranteed accurate per participant. API bugs have included traits returned only for the first-place player, and headliner info missing from UnitDto. — [Riot TFT policy](https://developer.riotgames.com/docs/tft); [developer-relations #330](https://github.com/RiotGames/developer-relations/issues/330); [developer-relations #863](https://github.com/RiotGames/developer-relations/issues/863)

### Inferences
- Any new predictor needs an automated data pipeline (CommunityDragon) plus a strategy for ability behaviour that does not require weeks of hand-coding per set. Options: a generic ability template system, learned corrections, or ML calibrated on real round outcomes.
- Getting real round-outcome data at scale (for training or validation) needs an overlay or partner data source, because the Riot API only provides final boards. This is a significant moat or barrier.

### Gaps
- **Conflict:** TFT Lab says Riot ships no ability numbers, while tacticians-academy and TFT_GOAT both use CommunityDragon for champion data. I could not open CommunityDragon (raw.communitydragon.org was blocked by the session proxy) to check whether its TFT JSON includes per-star ability variable values. This needs verifying.

## 5. Machine-learning approaches to predicting TFT fights or placements

### Takeaway
ML work splits into **round-level fight prediction** (hubkrieb ViT 0.819 accuracy; JackXu2333 vision-based; TFT ELO ratings; TFT_GOAT and Riot neural surrogates) and **final-placement prediction** from Riot API data. Top-4 vs bottom-4 placement reaches about 80–84% accuracy, while exact 1–8 placement is much harder (about 31% in one project). All figures are self-reported or from student or academic work.

### Cited Findings
- **Round outcome (hubkrieb):** about 4.8M usable PvP rounds from about 258k matches, Set 16 patches 16.1–16.4 (Dec 2025 – Feb 2026), all regions, about 1,500 tracked players; best ViT result 0.819 accuracy / 0.907 AUC. It cites "two Riot Games talks on simulating TFT with deep learning". — [GitHub: tft-round-prediction](https://github.com/hubkrieb/tft-round-prediction)
- **Vision-based (JackXu2333, ~2022, archived):** frames from TFT YouTubers' videos (480p/30fps) with OpenCV key-frame detection and a CNN plus DNN. No accuracy or dataset size is reported. — [GitHub: teamfight-tactics-ai](https://github.com/JackXu2333/teamfight-tactics-ai)
- **Riot (GDC 2023):** a neural network predicts combat outcomes in an off-engine TFT simulator used to train RL agents. Reported uses include balance testing: problematic units were reportedly flagged "within hours", harder-to-play ones took "days". — [GDC Vault](https://gdcvault.com/play/1028851/Machine-Learning-Summit-Simulating-Teamfight); [slides](https://media.gdcvault.com/gdc2023/Slides/Simulating++Teamfight+Tactics_Cao_Ran.pdf) (search-engine summary only)
- **TFT_GOAT (Set 17, 2026):** an RL agent with a neural combat surrogate (figures in section 3). The agent "still loses to a scripted opponent" (top-4 about 40%). — [GitHub: TFT_GOAT](https://github.com/MielPopsssssss/TFT_GOAT)
- **Placement, DSE Record (Chiang Mai Univ.), Set 13 Master-rank Riot API data:** compares kNN, Random Forest and SVM. XGBoost with Bag-of-Words encoding performed best, and accuracy rose from 0.8350 to 0.8437 after adding features and tuning (the summary suggests a binary or top-4 style target; verify). It notes prediction is harder among high-skill players. — [DSE Record Vol 7 Issue 1 (PDF)](https://datascience.cmu.ac.th/storage/articles/96.pdf) (search-engine summary only)
- **Placement, Kristianstad University bachelor thesis (Casian & Zannato, Sept 2020):** regression for placement and classification for win/loss; Random Forest did best on placement. A secondary summary reports classification averaged about 0.81 vs about 0.64 for regression. That is not verified against the thesis table. — [DiVA PDF](https://www.diva-portal.org/smash/get/diva2:1463305/ATTACHMENT01.pdf); [HKR research portal](https://researchportal.hkr.se/en/studentTheses/predicting-teamfight-tactics-results-with-machine-learning-techni-5/); secondary: [Medium](https://medium.com/@matthewpham098/strategic-decision-making-in-teamfight-tactics-an-analysis-of-player-choices-a28fcfda876a)
- **Placement, ph_tft (PH Challenger/GM+ data, 2023):** Random Forest accuracy 0.306 for 8 classes, 0.550 for 4 bins, 0.804 for 2 bins. — [GitHub: ph_tft](https://github.com/rndmagtanong/ph_tft)
- **Kaggle:** a "Team Fight Tactics matches" dataset scraped from challenger games, with placement as the target. It suggests a top-4/bottom-4 binary framing. — [Kaggle dataset](https://www.kaggle.com/datasets/teckmengwong/team-fight-tactics-matches)
- **Adjacent:** a 2025 ACM (ICMML) paper models shop-refresh probabilities with ML (not fight outcomes). — [ACM DL](https://dl.acm.org/doi/10.1145/3783779.3783793)

### Inferences
- Final-placement models built on the Riot API measure "how good is this end-of-game comp", not "who wins this fight". They can't answer a positional two-board question.
- The best evidence for fight-level ML (hubkrieb) suggests positional neural models (CNN/ViT on the hex grid) clearly beat composition-only models (XGBoost): 0.907 vs 0.802 AUC. So positions carry real signal.

### Gaps
- I could not read Riot's GDC slides, so Riot's own accuracy figures are unknown. I could not get exact RMSE values from the Kristianstad thesis.

## 6. Do statistics sites (tactics.tools, MetaTFT, etc.) offer matchup or board-vs-board predictions?

### Takeaway
No. The big sites offer comp and placement averages, unit/item/augment stats, team builders and overlays, but no board-vs-board or fight-outcome prediction. Riot policy also restricts in-game, state-based suggestions and has banned augment win rates since Set 9.

### Cited Findings
- MetaTFT and tactics.tools: searches surfaced only team builders and comp stats pages ("Best TFT Meta Comps & Builds"), with no matchup or simulation feature. — [MetaTFT comps](https://www.metatft.com/comps); [tactics.tools team-compositions](https://tactics.tools/team-compositions); [tactics.tools team builder](https://tactics.tools/team-builder)
- Mobalytics: overlay positioning templates; the paid "Predicts Opponents" (next opponent) feature; Lobby Scouter. — [Mobalytics overlay guide](https://mobalytics.gg/blog/tft/how-to-use-the-mobalytics-tft-overlay/)
- Blitz: opponent "matchup tracking" (opponents already faced), not outcome prediction. — [Blitz TFT overlays](https://blitz.gg/overlays/tft)
- Riot disallowed showing win rates for Augments and Legends from Set 9 (June 14, 2023). — [Riot DevRel on X](https://x.com/RiotGamesDevRel/status/1668692267786469377)
- MetaTFT advertises that its app "Meets Riot's 3rd party app policies and won't get you banned" (vendor claim). — [MetaTFT download](https://www.metatft.com/download)

### Inferences
- The absence of fight prediction on the major sites is probably partly policy-driven (see section 8) and partly technical (no faithful engine; Riot API lacks round data). It leaves an open niche for out-of-game theorycrafting.

### Gaps
- I couldn't confirm from primary pages whether MetaTFT or tactics.tools hide any matchup data behind accounts or paywalls.

## 7. Similar tools for other auto-battlers (HSBG, Underlords, Auto Chess); especially how HSBG simulators compute win/tie/loss and how fast

### Takeaway
HSBG simulators are the mature reference design. **Bob's Buddy** (inside Hearthstone Deck Tracker) and **Firestone** both run Monte Carlo over a hand-coded rules engine: HDT uses 10,000 iterations with a 1.5 s cap (3 s for complex boards, 5 s for Leapfrogger) on half the CPU cores; Firestone uses 8,000 by default with an 8 s cap and streams partial results every 200 sims. They report win/tie/loss plus lethal odds and damage. They refuse to show results when too few sims finish or cards are unsupported, and they validate against real outcomes through telemetry (Bob's Buddy self-reported a 0.005% "terminal failure" rate in 2020). Nothing comparable exists for Underlords or Auto Chess.

### Cited Findings
**Bob's Buddy (HSReplay / HDT)**
- It was introduced April 2020. The HDT overlay runs the combat 10,000+ times and reports win, tie and loss chances. HSReplay says every change goes through "thousands of tests" and that it "continuously monitor[s] the accuracy … across hundreds of thousands of combat rounds happening each day". It re-simulates when non-random info (e.g. a revealed secret) appears mid-combat. — [Introducing Bob's Buddy](https://articles.hsreplay.net/2020/04/24/introducing-bobs-buddy/) (search-engine summary)
- Its 2020 "terminal failure" rate (an outcome the tool called 0% possible actually happening) was 0.005%, or 1 per 20,000 turns. This is self-reported. The post also called the per-machine simulation limit a tradeoff against accuracy. — [Bob's Buddy: Week 2 Status Update](https://articles.hsreplay.net/2020/05/08/more-on-bobs-buddy/) (search-engine summary)
- **HDT source constants** (`BobsBuddyInvoker.cs`): `Iterations = 10_000`, `MaxTime = 1_500` ms, `MaxTimeForComplexBoards = 3_000`, `MaxTimeForLeapfrogger = 5_000`, `ThreadCount = Environment.ProcessorCount / 2`, `StateChangeDelay = 500`, `MinimumSpinTime = 500`, `MinimumSimulationsToReportSentry = 2500`, `LichKingDelay = 2000`. If `simulationCount <= 500` when the time limit hits, it shows `NotEnoughData` instead of odds. Unknown cards, or cards whose text changed, trigger an `UnknownCards` error state through `SupportedCards.VerifyCardIsSupported`. Unsupported interactions are reported to Influx, and errors to Sentry. Results include `winRate`, `tieRate`, `lossRate`, `theirDeathRate` and `myDeathRate` (lethal). — [HDT BobsBuddyInvoker.cs](https://github.com/HearthSim/Hearthstone-Deck-Tracker/blob/master/Hearthstone%20Deck%20Tracker/BobsBuddy/BobsBuddyInvoker.cs)
- HSReplay has a help article explaining why Bob's Buddy sometimes says its results "weren't accurate enough to show". — [HearthSim help](https://help.hearthsim.net/en/articles/3948400-why-did-bob-s-buddy-tell-me-its-results-weren-t-accurate-enough-to-show)
- The simulator ships as a closed DLL (`lib/BobsBuddy.dll`) bundled with HDT and its forks. — [Battlegrounds-Tracker fork](https://github.com/hyc3z/Battlegrounds-Tracker)
- **Independent audit (user-run, Oct–Nov 2026, macOS HSTracker):** 243 replayed real combats. Before a tribe-parsing fix: 28 confident misses (≥95% and wrong), most-likely outcome correct 76%, Brier 0.387. After the fix, on 200 live combats: 0 confident misses, 91% correct, Brier 0.112. All misses traced to a data-parsing bug (race tags), not the engine. — [HSTracker issue #1](https://github.com/HearthSim/HSTracker/issues/1)

**Firestone (Zero-to-Heroes, Sébastien Tromp's app)**
- Simulator package `@firestone-hs/simulate-bgs-battle`: first published 2020-03-26, version 1.1.782 updated 2026-11-24, license "All rights reserved". — [npm](https://www.npmjs.com/package/@firestone-hs/simulate-bgs-battle)
- **From package code (`dist/simulate-bgs-battle.js`, v1.1.782):** defaults are `numberOfSimulations` 8000 and `maxAcceptableDuration` 8000 ms (it stops early and sets `stoppedEarly`). It yields intermediate results every 200 sims, so the UI can show converging odds. `damageConfidence` is 0.9 (damage ranges), and `includeOutcomeSamples` (example replays per outcome) is true. It tallies won, tied, lost, wonLethal and lostLethal, plus damage distributions. Card behaviour is hand-coded: about 946 JS implementation files under `cards/impl/` (minion, hero-power, trinket, quest-reward, spell, secret, anomaly, enchantments, spellcraft, bg-spell). — [npm package](https://www.npmjs.com/package/@firestone-hs/simulate-bgs-battle) (code read locally)
- The re-simulation screen "always [runs] 10,000" simulations. It uses RNG for attack order, targets and deathrattle summons, so results vary between runs. "You usually can't really compare two positions when the difference is only a couple of %". Users can reorder minions and re-simulate to find the best placement. Hero powers were not handled at the time of writing. — [Firestone wiki: Battle Resimulation](https://github.com/Zero-to-Heroes/firestone/wiki/Battlegrounds---Battle-Resimulation)
- Example accuracy bug: a fight shown as 100% loss was actually a win, because the sim applied similar buffs simultaneously instead of sequentially (Whelp Smuggler era). — [Firestone issue #53 (mirror)](https://githubhot.com/index.php/repo/Zero-to-Heroes/firestone/issues/53)

**Other HSBG simulators**
- MCG-NJU/AutoTavern (TavernGym) is a "faithful, full-content" deterministic Rust simulator for complete 8-player HSBG games (patch 37.0.2) with an RL interface. It was created 2026-10-24, has 312 stars, and goes with arXiv 2610.33845 ("Build, Don't Play…"). The README gives no fidelity validation. — [GitHub: AutoTavern](https://github.com/MCG-NJU/AutoTavern)
- Older open simulators: twanvl/hearthstone-battlegrounds-simulator (57 stars, 2019–2020) — [GitHub](https://github.com/twanvl/hearthstone-battlegrounds-simulator); a deep-learning HSBG sim, yossielimelech/BGSimulator (2019–2020) — [GitHub](https://github.com/yossielimelech/BGSimulator); Hearthpulse-Companion (2026), with win/tie/loss — [GitHub](https://github.com/Zulut30/Hearthpulse-Companion).

**Underlords / Auto Chess**
- No Underlords combat simulator or win-chance tool was found. The closest is a Game State Integration tracker that records round win/loss/draw. — [GitHub: Then19 Underlords GSI](https://github.com/Then19/dota-underlords_game-state-interface)
- Auto Chess: only small 2019 hobby simulators (utilForever/RobotChess, JCRPaquin/DACSim). — [GitHub: RobotChess](https://github.com/utilForever/RobotChess); [GitHub: DACSim](https://github.com/JCRPaquin/DACSim)

### Inferences
- HSBG simulators succeed because HSBG combat is discrete and turn-based (attack order, targets, deathrattles) and runs in microseconds, so 8–10k sims fit in about 1–8 s. A TFT combat is a continuous 15–25 s real-time simulation, so the same Monte Carlo budget would be orders of magnitude more expensive per answer. An "instant" TFT predictor likely needs a fast engine (compiled or WASM), fewer adaptive sims, or a learned surrogate.
- The design patterns worth copying from HSBG: win/tie/loss plus lethal odds and damage ranges; progressive results; explicit "not enough data / unsupported card" refusals; a reorder-and-resimulate positioning workflow; a warning that differences of a few percent are noise; and continuous telemetry against real outcomes. Unsupported content is detected through card-text changes.
- HSBG tooling shows that faithful simulators can be maintained for years (Firestone since 2020, about 946 card files). But it took dedicated, paid-app teams and per-card hand-coding.

### Gaps
- Neither Bob's Buddy nor Firestone publishes a current calibration curve. The 0.005% figure is from 2020 and self-reported. I found no per-sim timing (microseconds per combat) for either.

## 8. Has Riot commented on or banned combat simulators?

### Takeaway
I found no Riot statement specifically about TFT combat simulators. But Riot's TFT developer policy bars in-game apps from showing real-time, state-based suggestions or predicting opponents' plays, and Overwolf says round-outcome data can't be displayed. A live in-game fight predictor would very likely be non-compliant, while an out-of-game theorycrafting tool appears permissible. The one notable public simulator taken down (2022) cited only "IP".

### Cited Findings
- Riot's TFT policy: in-game apps "may not include any real-time data that would improve a player's performance immediately by altering player behavior". An app "cannot make suggestions based on the player's current game state". During gameplay (including the loading screen), apps "may not track your opponent's champions/plays or predict their next plays". — [Riot Developer Portal: TFT policy](https://developer.riotgames.com/docs/tft) (search-engine summary; the page may be dated)
- Overwolf's TFT game-events docs list round outcome and post-battle unit combat stats but warn: "This data can't be displayed on third-party apps and websites by any means as this is a violation of Riot TOS." — [Overwolf TFT game events](https://dev.overwolf.com/ow-native/live-game-data-gep/supported-games/teamfight-tactics/)
- Riot's Third Party Applications policy (Feb 10, 2025) objects to apps that expose hidden information, take actions for you, "draw conclusions for you during a game", or change what you see. In-game third-party ads have been banned since May 2025. — [TFTSense: are overlays safe](https://tftsense.gg/study-hall/are-tft-overlays-safe/); [Porofessor TFT guide](https://porofessor.org/guides/porofessor-tft-guide/) (secondary sources)
- Starting October 6, 2026, unknown third-party apps are blocked by default from reading or writing game memory (League, TFT, VALORANT). Known approved tools have a grace period until April 2027 to move to official APIs. — [Riot Support: Game Memory Access Removed](https://support.riotgames.com/en-us/riot/performance/game-memory-access-removed-for-third-party-apps); [Hexgate explainer](https://hexgate.app/blog/riot-third-party-apps/)
- The 2022 itch.io "TFT Simulator" was disabled "DUE TO IP" with no public Riot statement. — [itch.io](https://bniais.itch.io/tft-simumalor); [Reddit mirror](https://pomegranate.glitch.me/r/CompetitiveTFT/comments/xr35fz/tft_simulator_released/)
- TFT_GOAT explicitly keeps its agent offline, saying in-game actuation would violate Riot's ToS. — [GitHub: TFT_GOAT](https://github.com/MielPopsssssss/TFT_GOAT)
- Riot itself built an internal neural TFT combat simulator for RL and balance testing (GDC 2023), so Riot sees value in the concept internally. — [GDC Vault](https://gdcvault.com/play/1028851/Machine-Learning-Summit-Simulating-Teamfight)

### Inferences
- The positioning that looks safe is an out-of-game web app for practice and theorycrafting (manual board entry). Auto-reading the live game, or showing odds during combat or planning, would collide with the "suggestions based on current game state" and "predict opponents' plays" rules. TFT ELO's in-game Overwolf rating overlay may be pushing this line (unverified).
- IP risk: copying Riot art, assets or branding (as the 2022 tool apparently did) is a separate risk from policy compliance. Riot's Legal Jibber Jabber / fan-content terms should be checked.

### Gaps
- I could not fetch Riot's current TFT policy page directly to confirm the exact current wording, and found no Riot comment that names a combat simulator.

## 9. What gap could a new "instant win/lose predictor for any two boards with positions and items" fill?

### Takeaway
The gap is a *current-set, maintained, fast, honest-about-uncertainty* two-board predictor. Today players choose between dead or approximate simulators (Set 6.5 / Set 4 engines; heuristic abilities), board-only ML that is blind to augments and overconfident on unusual boards, and one or two unverified Set 18 web tools (PredicTFT, TFT Lab). Nobody publishes validated accuracy against real TFT fights the way Bob's Buddy does for HSBG.

### Cited Findings
- Direct competitors as of Nov 2026: PredicTFT (Set 18; win chance, survivors, damage) — [PredicTFT](https://predictft.com/); TFT Lab Versus mode (Monte Carlo, approximated abilities) — [GitHub: tft-lab](https://github.com/HugoLacaci/tft-lab); TFT ELO (rating-gap probability, Overwolf overlay) — [TFT ELO](https://www.tft-elo.com/); hubkrieb web app (ViT, Set 16) — [GitHub: tft-round-prediction](https://github.com/hubkrieb/tft-round-prediction).
- Known weaknesses to beat: augments not modelled, no damage output, and confident predictions on out-of-distribution boards (hubkrieb) — [GitHub: tft-round-prediction](https://github.com/hubkrieb/tft-round-prediction); abilities approximated by cost and star (TFT Lab) — [GitHub: tft-lab](https://github.com/HugoLacaci/tft-lab); missing overtime and weak pathfinding (tacticians-academy) — [GitHub: teamfight-simulator](https://github.com/tacticians-academy/teamfight-simulator); item procs and augments only partially covered (TFT_GOAT) — [GitHub: TFT_GOAT](https://github.com/MielPopsssssss/TFT_GOAT).
- The HSBG benchmark for "instant": 10k sims within 1.5 s (Bob's Buddy), or 8k sims within 8 s with streaming partial results (Firestone), plus win/tie/loss, lethal and damage outputs. — [HDT BobsBuddyInvoker.cs](https://github.com/HearthSim/Hearthstone-Deck-Tracker/blob/master/Hearthstone%20Deck%20Tracker/BobsBuddy/BobsBuddyInvoker.cs); [Firestone npm](https://www.npmjs.com/package/@firestone-hs/simulate-bgs-battle)
- Riot's and TFT_GOAT's use of neural surrogates shows a learned model can stand in for a slow full simulation. TFT_GOAT's CombatNet agrees with its engine about 83% of the time (self-reported). — [GDC Vault](https://gdcvault.com/play/1028851/Machine-Learning-Summit-Simulating-Teamfight); [GitHub: TFT_GOAT](https://github.com/MielPopsssssss/TFT_GOAT)

### Inferences
- Differentiators a new app could own:
  1. A hybrid engine plus learned model, giving an instant estimate refined by Monte Carlo.
  2. Augments and set mechanics as first-class inputs.
  3. HSBG-style outputs: win/tie/loss, lethal odds, damage range, survivors.
  4. Explicit uncertainty and "unsupported unit or augment" flags instead of false confidence.
  5. A positioning optimizer (reorder and re-sim), the Firestone pattern applied to hexes.
  6. A published, regularly updated accuracy report against real fights. No TFT tool does this.
  7. A set-update pipeline from CommunityDragon with templated abilities, so it survives set changes where tacticians-academy didn't.
- The policy-safe scope is out-of-game: manual board entry, practice and theorycrafting. Avoid live game reading and Riot art, given section 8.
- A realistic accuracy target is around or above 82% on real round outcomes (hubkrieb's self-reported ViT). Combat RNG means no model will approach 100%.

### Gaps
- PredicTFT's actual accuracy and method are unknown, and it is the closest competitor. Someone with network access should test it directly.
- I found no market-size or usage data (traffic, users) for any TFT simulator.
