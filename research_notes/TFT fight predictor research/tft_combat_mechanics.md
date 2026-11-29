# TFT Combat Mechanics: rules that decide a fight between two boards (as of 2026-11-29)

*How these notes were made: WebFetch could not reach any outside host in this session. leagueoflegends.fandom.com, wiki.leagueoflegends.com, teamfighttactics.leagueoflegends.com, liquipedia.net and metabot.gg all failed with DNS errors. Every finding below therefore comes from WebSearch result summaries of the cited pages, not from reading the pages myself. Treat exact numbers as second-hand, and check them against the cited page or CommunityDragon data before hard-coding them into a simulator. Set context: on 2026-11-29 the live set is **Set 18 "Enchanted Wilds"** (patch 18.1, 2026-08-26, first set on Unreal Engine). **Set 19 "Prismatic Tour"** is on PBE and goes live around 2026-12-01/02. Many mechanics below were documented for Sets 15–18.*

---

## 1. Board geometry, hex distance and range

### Takeaway
Each player places units on a 4-row x 7-column hex half (28 hexes). The two halves together form an 8 x 7 combat board (56 hexes). Range is measured in hexes. I found no explicit published distance formula, so a standard hex-grid metric is the practical modeling choice.

### Cited Findings
- The board grew from 3 rows of 7 hexes to 4 rows of 7 in patch 9.22 (Set 2, Rise of the Elements), giving each player 28 placement spots. — [Dexerto 9.22 patch notes](https://www.dexerto.com/league-of-legends/teamfight-tactics-9-22-patch-notes-rise-of-the-elementals-hexes-1219332/); [Dot Esports](https://dotesports.com/league-of-legends/news/teamfight-tactics-board-increases-in-size-for-set-2-rise-of-the-elements)
- The battlefield is 8 x 7 hexes overall, and each player's half is 4 x 7. — [LoL Wiki, TFT:Arena](https://wiki.leagueoflegends.com/en-us/TFT:Arena) (via search summary); [TFT Ninja, The Board](https://tft.ninja/guides/getting-started/the-board)
- Player level caps how many units can be fielded (level 5 = 5 units). The number of hexes is not the limit. — [TFT Ninja, The Board](https://tft.ninja/guides/getting-started/the-board)
- Movement is counted one hex at a time in the 6 hex directions, and closeness uses "hex distance" and "the straight-line distance between centers" as separate measures. Both a hex metric and a Euclidean metric therefore exist in the engine. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- Some traits scale with distance in hexes, so the engine tracks attacker-to-target distance in hexes. Set 14 Sniper gives +1% damage per hex, and Set 16 Longshot has its own per-hex increment. — [tft.tools Set 14 Sniper](https://tft.tools/info/set-14/traits/tft14_sniper); [tft.tools Set 16 Longshot](https://tft.tools/info/set-16/traits/tft16_longshot)

### Inferences
- The board's rows are offset (pointy-top hexes). A simulator can use axial/cube coordinates with `dist = max(|dq|, |dr|, |ds|)` as hex distance, and center-to-center Euclidean distance as the secondary tiebreaker TFTips describes. The geometry is standard. That this is Riot's exact internal metric is unverified.
- A unit with attack range R can attack a target whose hex distance is <= R. Melee units have range 1. This is the conventional reading and is not confirmed by a source found here.
- One player's board is mirrored (rotated 180 degrees) onto the far half. Each player sees their own units at the bottom. Exact mirroring of column offsets matters for symmetric fights and was not verified.

### Gaps
- No source here gave the exact coordinate system, row-offset parity, or whether range is checked in hex steps or world-unit distance. (In LoL-engine sets, range was historically world units divided by hex size, so 180 units ~ 1 hex.) Any of these may have changed with the Set 18 Unreal Engine migration.
- Attack-range values per unit (1, 2, 4, 6 ...) live in each unit's data; they were not collected here.

---

## 2. Targeting (initial target, retargeting, special targeting, taunt)

### Takeaway
Basic-attack targeting is "closest enemy". Closeness is ranked by **(1) movement steps to an attack position, (2) hex distance, (3) Euclidean center distance, (4) role targeting priority**. Targets are picked at combat start and re-picked after each hex moved. Tanks are more likely to be targeted and Assassins less, which is a deterministic tie-break. Beyond that tie-break, I found no documented tiebreaker, random or fixed.

### Cited Findings
- The basic-attack target is "basically the closest enemy", chosen at combat start and re-chosen after every hex the unit moves. Closeness is compared by hexes walked to reach an attack position, then hex distance, then straight-line distance between centers, with targeting priority as the final tiebreaker. Tanks rank high and Assassins low. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- Occupied hexes are blocked, so detours add to the "steps to attack position" count. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- The Tank role is described as "more likely to be targeted". — [TFTips, Roles specs](https://tftips.app/en/specs/roles)
- Many abilities use their own targeting (for example "the 3 closest enemies", farthest enemy, lowest HP). These are defined per ability. — [Search summary citing unit ability text, e.g. op.gg/tft.tools set pages](https://tft.tools/info/set-14/units)
- I found no official or community source on how ties are broken beyond role priority. One generic programming Q&A notes that unspecified tie-breaks usually fall back to the code's iteration order. That source is not TFT-specific. — [yomotherboard Q&A](https://yomotherboard.com/?p=489014)

### Inferences
- For a simulator, implement target selection as a lexicographic sort on (path_steps_to_attack_hex, hex_dist, euclid_dist, role_priority). Then use a fixed internal order (for example unit spawn/ID order) or a seeded RNG as the last tiebreaker, and test both against replays.
- Assassin "backline jump" (leap to the farthest/backline enemy at combat start) was a long-standing class mechanic in older sets. In Set 15+ "Assassin" is a role with its own mana rules (section 6). Whether a jump exists depends on the current set's trait/role text and was not verified for Set 18.
- "Retarget after each hex moved" means a unit that has started attacking normally keeps its target until the target dies or becomes untargetable. Moving units, by contrast, can switch targets often.

### Gaps
- Taunt/aggro mechanics (forced targeting, and how long a forced target lasts) were not found in any accessible source.
- No source found for retargeting rules after stealth/untargetable, after a target dies mid-windup, or after a unit is displaced.
- Whether final ties are random (seeded per combat) or deterministic is undocumented. Ties matter most in mirrored or symmetric positions.

---

## 3. Movement and pathing

### Takeaway
Units move hex by hex toward an attack position on their target. Occupied hexes count as blocked, so pathing is shortest-path on the hex graph around obstacles. I found no exact move speed, hex-reservation rule, collision rule, or dash/blink timing.

### Cited Findings
- Movement goes one hex at a time in the six hex directions. Hexes holding other units are blocked, so detours count toward path length. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- Target re-evaluation happens after each hex moved, which ties movement and targeting together in a single loop. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)

### Inferences
- A workable model: BFS/A* over free hexes to the nearest hex within attack range of the chosen target. Move one hex per movement step, then re-run target selection. Other moving units probably reserve their destination hex to avoid stacking. That is standard and unverified.
- Melee units engage within the first ~1–2 seconds of a typical fight, because front lines start at most ~3 hexes apart when both players place on their front rows. This is my estimate, not a sourced number.

### Gaps
- Move speed (hexes/second or world units/second) was not found. Historically a single global move speed was used, but that may have changed with the Set 18 Unreal migration.
- No source found for hex reservation, swapping, what happens when no path exists (wait vs. retarget), or dash/blink/knock-back resolution.

---

## 4. Attacks: attack speed, windup and projectiles, AD, AP

### Takeaway
Attack speed is capped at **5.0 attacks/second** by default. Attack damage and ability power are per-unit stats scaled by star level (section 8) and by items and traits. I found no sourced attack-windup or projectile-speed numbers.

### Cited Findings
- The default attack-speed cap is 5.0 attacks per second. — [TFTips, Stats specs](https://tftips.app/en/specs/stats)
- In overtime, attack speed grows by x1.1 per second (section 11). — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- After the Set 15 role revamp, Casters gain less mana from attacks and more from passive regen, so "attack speed will be less valuable to them than in the past". — [TFTComps Set 15 explainer](https://tftcomps.gg/news/tft-set-15-explainer-roles-revamped/)
- The damage chain multiplies base damage by crit, damage amp, resistance and damage reduction (section 5). AD and AP feed the "base damage" term. — [TFTips, Battle specs](https://tftips.app/en/specs/battle); [TFTSense damage guide](https://tftsense.gg/study-hall/tft-damage-guide/)

### Inferences
- The conventional (LoL-derived) attack-speed formula is `AS = base_AS x (1 + sum(bonus_AS%))`, clamped to 5.0, with bonus percentages adding together. This matches how TFT item text is written (for example "+10% Attack Speed"), but the formula was not confirmed by a source reachable here.
- Ability Power in TFT scales ability damage as a percentage. Ability text shows values like "250/375/600 (scaled by AP)", where 100 AP = 1.0x base. This is from background knowledge and unverified here.

### Gaps
- Attack windup (cast point as a fraction of the attack interval), projectile speeds, and whether damage lands on release or on impact were not found.
- The base AP model (start at 100 AP? flat or %?) was not confirmed by an accessible source.

---

## 5. Damage formulas (armor/MR, true damage, amp/DR, durability, crit, dodge, omnivamp, shields, wounds/burn, shred/sunder)

### Takeaway
Damage taken = `base x crit_mult x (1 + damage_amp) x 100/(100 + resist) x product(1 - DR_i)`. A Vulnerable-type increase is added after DR. True damage ignores armor, MR and DR. Base crit is **25% chance, 140% damage**. Abilities cannot crit without a "Precision" source (IE/JG/traits/augments). **Dodge was removed in Set 8 (late 2022).** Typical debuffs: **Wound -33% healing, Burn 1% max HP true damage per second, Sunder -30% armor, Shred -30% MR**.

### Cited Findings
- **Resist formula:** damage taken fraction = `100 / (100 + Armor)` for physical damage, and the same with MR for magic damage. 100 armor/MR halves damage taken. — [TFTPad, Defensive Stats](https://tftpad.com/blog/defensive-stats); [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- **Order of operations:** base damage x crit damage x damage amp x resistance x damage reduction. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- **DR stacks multiplicatively:** two 50% damage-reduction sources give 75% total reduction, not 100%. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- **Vulnerable** is added after all damage reduction is applied. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- **Damage types:** physical is reduced by armor and DR, magic by MR and DR, and true damage is not reduced by armor, MR or DR. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- Pure damage reduction appears on Set 14 traits (for example Vanguard) and items (for example Steadfast Heart). — [TFTPad, Defensive Stats](https://tftpad.com/blog/defensive-stats)
- **Durability** appears as a percentage damage-reduction stat on many abilities and traits, for example a Set 16 ability granting 15% Durability. The defining page for the stat was not retrieved. — [TFTips, Stats specs](https://tftips.app/en/specs/stats); [TFTips Set 16 timeline](https://tftips.app/en/timeline/set16)
- **Crit chance:** base 25% for champions. — [LoL Wiki, TFT:Critical strike](https://wiki.leagueoflegends.com/en-us/TFT:Critical_strike); [Fandom, Critical strike (TFT)](https://leagueoflegends.fandom.com/wiki/Critical_strike_(Teamfight_Tactics))
- **Crit damage:** base 140% (1.4x, i.e. +40% bonus) per the current LoL Wiki and TFTips. An older wiki revision listed 130% after a patch. Set 8 coverage says Riot "returned base crit damage to 140%". — [LoL Wiki, TFT:Critical strike](https://wiki.leagueoflegends.com/en-us/TFT:Critical_strike); [TFTips, Stats specs](https://tftips.app/en/specs/stats); [Dot Esports Set 8](https://dotesports.com/tft/news/tft-set-8-shifts-power-from-items-to-champions). The older value conflicts with these.
- **Ability crits:** abilities cannot crit by default. Riot's keyword for ability crit is "Precision", which comes from Infinity Edge, Jeweled Gauntlet, certain traits or certain augments. One guide says this has applied since patch 17.1. — [TFTSense damage guide](https://tftsense.gg/study-hall/tft-damage-guide/); [LoL Wiki, TFT:Critical strike](https://wiki.leagueoflegends.com/en-us/TFT:Critical_strike)
- **Dodge removed (Set 8, Nov 2022):** Sparring Gloves lost dodge, and its crit chance went back to 20%. The old split (physical spells could crit and be dodged, magic spells needed JG) was removed. — [Dot Esports Set 8](https://dotesports.com/tft/news/tft-set-8-shifts-power-from-items-to-champions); [Game News 24](https://game-news24.com/2022/11/14/the-new-tft-set-8-is-to-shift-power-from-the-items-to-the-champions-and-the-jg-ie-combo-is-gone/)
- **Omnivamp** heals only from damage that reduced the target's health. Damage absorbed by shields does not heal. — [tactics.tools items (search summary)](https://tactics.tools/info/items)
- **Fighter role** grants 10% omnivamp innately (Set 15+). — [Patch 15.1 notes](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-15-1-notes-2025/); [esports.gg 15.1](https://esports.gg/news/teamfight-tactics/tft-15-1-patch-notes-k-o-coliseum/)
- **Shields:** usually triggered by items at an HP threshold. One Radiant item example: a shield of 50% max HP, once per combat, at 50% HP. — [Mobalytics Radiant items Set 18](https://mobalytics.gg/tft/items/radiant)
- **Wound:** cuts incoming healing by 33% in current listings. Older sets used 50% (for example Set 9). — [TFTips, Stats specs](https://tftips.app/en/specs/stats)
- **Burn:** 1% of the target's max HP as true damage per second. — [TFTips, Stats specs](https://tftips.app/en/specs/stats)
- **Sunder:** reduces armor, usually 30% from items. **Shred:** reduces MR, usually 30% from items. — [TFTips, Stats specs](https://tftips.app/en/specs/stats)

### Inferences
- A practical per-hit pipeline for a simulator:
  `raw = (AD or ability_base x AP_scale)`
  `x (crit ? crit_dmg : 1)` (crit rolled per attack; for abilities only with Precision)
  `x (1 + sum(damage_amp))` (amp sources are probably additive, as is conventional; unverified)
  `x 100/(100 + effective_resist)` where `effective_resist = resist x (1 - sunder_or_shred)`
  `x product(1 - DR_i)` (durability probably sits here as another DR term; unverified)
  then add Vulnerable, absorb into shields first, then subtract HP. Omnivamp/lifesteal heal = `omnivamp% x HP_damage x (1 - wound)`, scaled down further in overtime.
- Whether Sunder/Shred multiply (-30% of current) or subtract flatly is ambiguous in the summaries. "Usually apply 30%" points to multiplicative percentage reduction.
- Whether Durability is a separate multiplicative layer from "damage reduction" or the same stat renamed is not resolved. Treat both as multiplicative (1 - x) terms.

### Gaps
- No source found on whether negative resist is possible, or how sunder and shred from multiple sources combine (refresh vs. stack).
- How damage amp sources combine (additive vs. multiplicative) was not confirmed by an accessible source.
- Whether true damage is reduced by Durability specifically was not confirmed.

---

## 6. Mana

### Takeaway
Since **Set 15 (patch 15.1, July 2025)**, mana gain depends on the unit's **role**. **Tank 5/attack + mana from damage taken; Fighter, Assassin and Marksman 10/attack; Caster 7/attack + 2 mana/s; Specialist 0.** Starting mana was removed system-wide and replaced by mana regen. Only Tanks gain mana from damage taken: 1% of pre-mitigation + 3% of post-mitigation damage, capped at 42.5 per instance. Mana does not grow while stunned. Mana Reave raises the cost of the next cast.

### Cited Findings
- **Role mana (15.1):** Tank: 5 mana per attack and generates mana from taking damage. Fighter: 10 mana per attack and 10% omnivamp. Caster: 7 mana per attack and 2 mana each second. — [Patch 15.1 notes](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-15-1-notes-2025/); [Roles Revamped and Item Changes (Riot)](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/roles-revamped-and-item-changes/); [esports.gg 15.1](https://esports.gg/news/teamfight-tactics/tft-15-1-patch-notes-k-o-coliseum/)
- **All six roles (current TFTips):** Tank 5, Fighter 10, Assassin 10, Marksman 10, Caster 7, Specialist 0 mana per attack. Tanks gain mana from damage taken. — [TFTips, Roles specs](https://tftips.app/en/specs/roles)
- **Only Tanks** gain mana from damage taken (Set 15 designer statement; 15.1 notes say champions no longer gain mana from damage taken by default). — [TFTComps Set 15 explainer](https://tftcomps.gg/news/tft-set-15-explainer-roles-revamped/); [Patch 15.1 notes](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-15-1-notes-2025/)
- **Damage-to-mana formula:** 1% of pre-mitigation damage taken + 3% of post-mitigation damage taken, up to 42.5 mana per instance. This is community-wiki data and may reflect post-15.1 tuning. — [LoL Wiki, TFT:Mana](https://wiki.leagueoflegends.com/en-us/TFT:Mana) (via search summary)
- **Historical (2019, Set 1):** mana from damage was based on pre-mitigation damage, capped at 50 per damage source, so shields and armor did not reduce it. Superseded. — [ComicBook, how mana generation works](https://comicbook.com/gaming/news/teamfight-tactics-how-mana-generation-works); [r/CompetitiveTFT Q&A Aug 2019 (mirror)](https://reddit.birdcat.cafe/r/CompetitiveTFT/comments/cpc03t/weekly_qa_thread_august_12th_2019/exd1gtj/?context=3)
- **Starting mana removed, mana regen added (15.1):** Tear-type items now grant mana regen instead of flat starting mana. Tears no longer grant 15 mana and instead grant 1 additional mana regen. — [TFTComps Set 15 explainer](https://tftcomps.gg/news/tft-set-15-explainer-roles-revamped/); [Patch 15.1 notes](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-15-1-notes-2025/)
- **Stun stops mana:** mana does not increase while stunned. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- **Mana Reave:** a debuff that increases the mana cost of the next ability cast. One patch lowered a reave from 65% to 50%, a set-specific value. — [TFTips, Battle specs](https://tftips.app/en/specs/battle); [tactics.tools Shroud](https://tactics.tools/info/items/Shroud)

### Inferences
- Simulator loop: on each completed attack, `mana += role_mana_per_attack (+ item/trait bonuses)`. Every tick, `mana += regen x dt` (Caster base 2/s, plus item regen). For Tanks on each damage instance, `mana += min(42.5, 0.01 x pre + 0.03 x post)`. Skip mana gain while stunned. Cast when `mana >= max_mana`.
- Starting mana is 0 by default post-15.1. Some traits, items or augments may still set initial mana.
- "Mana lock" (no mana gain during the cast animation, plus some abilities locking mana for their duration) is a long-standing TFT convention, and overflow mana is usually discarded. Neither was confirmed by an accessible source.

### Gaps
- Per-unit max mana values (in each unit's data) were not collected.
- Ability cast-animation durations and mana-lock rules were not found.
- Whether Set 18 or Set 19 changed role mana numbers was not verified. The TFTips page is current but undated in the summary.

---

## 7. Abilities: star-level scaling, AoE shapes, CC and CC immunity

### Takeaway
Ability values are defined per unit as a separate number for each star level (for example "X/Y/Z"), scaled by AP. AoE shapes (hex radius, cones, lines, "N closest enemies") are per-ability data. CC stops mana gain. From **8 seconds into overtime (38 s), all units are CC-immune**. Items can give timed CC immunity.

### Cited Findings
- Ability targeting such as "the 3 closest enemies" is defined in each ability's text. — [tft.tools Set 14 units](https://tft.tools/info/set-14/units) (via search summary)
- Crowd control stops working 8 seconds into overtime, so every unit is CC-immune from 38 s. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- Items grant CC immunity for timed windows, for example 18 s on one item and 45 s on its Radiant version. One item is described as ignoring CC immunity. — [tactics.tools items](https://tactics.tools/info/items); [Mobalytics Radiant items](https://mobalytics.gg/tft/items/radiant)
- Mana does not increase while stunned. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)

### Inferences
- Abilities need per-unit hand-coded scripts (or parsing of CommunityDragon spell data). There is no universal ability formula. A math-model simplification is "ability DPS = expected damage per cast / (time to fill mana + cast time)".

### Gaps
- No accessible source listed standard AoE radii, cone angles or line widths. These are per-ability data (CommunityDragon `tft` bin files would hold them).
- Cast times and whether abilities can be cancelled by CC were not found.

---

## 8. Star levels

### Takeaway
HP multiplies by **1.8x per star** (1.8x at 2-star, 3.24x at 3-star). Sources **conflict on AD**: one says 1.5x per star (2.25x at 3-star), another shows 1.8x per star. I found no 4-star numbers.

### Cited Findings
- 2-star is about 1.8x HP and 1.5x AD; 3-star is about 3.24x HP and 2.25x AD of the 1-star. — [TFT Ninja, Star Levels](https://tft.ninja/guides/game-mechanics/champions/star-levels) / [Metabot star-levels guide](https://metabot.gg/en/TFT/guides/tft-star-levels-champion-pool-explained) (the search summary did not say which of the two)
- Conflicting: HP and AD both grow 1.8x per star. A Set 18 Sett table shows AD 80 -> 144 -> 259, which matches 1.8x. — [Metabot, Sett Set 18](https://metabot.gg/en/TFT/unit/DA_18_Sett/tiers)
- 3 copies make a 2-star, and three 2-stars (9 copies) make a 3-star. — [Wikipedia, Teamfight Tactics](https://en.wikipedia.org/wiki/Teamfight_Tactics)

### Inferences
- The long-standing community value is HP x1.8 / AD x1.5 per star. The Sett table may reflect a unit-specific override or a data error on the site. Verify per unit in CommunityDragon (the `mHPMult`/star-level scaling fields), since some sets override scaling for specific units.
- Abilities scale through their own per-star values (section 7), not through these multipliers.

### Gaps
- 4-star multipliers were not found. 4-stars exist only through specific set mechanics or augments, which vary by set.

---

## 9. Traits and how bonuses apply at combat start

### Takeaway
Traits are counted from unique units on board, and their bonuses (stats, DR, amp, mana) are applied as combat buffs. For the current set, trait values are per-set data. Only generic behavior was found here.

### Cited Findings
- Trait examples with fixed stat mechanics: Set 14 Vanguard gives damage reduction, Set 14 Sniper +1% damage per hex of distance, Set 16 Longshot a percentage plus per-hex increment. — [TFTPad](https://tftpad.com/blog/defensive-stats); [tft.tools Sniper](https://tft.tools/info/set-14/traits/tft14_sniper); [tft.tools Longshot](https://tft.tools/info/set-16/traits/tft16_longshot)
- TFTips keeps a trait list with per-breakpoint values per set. — [TFTips trait list](https://tftips.app/en/traits)

### Inferences
- Model traits as (a) static stat buffs applied at t=0 and (b) event-driven scripts (on attack, on cast, at HP threshold, every N seconds). Most traits fit one of these templates.

### Gaps
- The exact order in which trait, item and augment buffs apply at combat start (and whether percentage buffs multiply base or total stats) was not found.
- Set 18 Enchanted Wilds trait specifics were not collected. They belong to a separate per-set data task.

---

## 10. Items

### Takeaway
Components give flat stats. Completed items give combined stats plus passives (shields at HP thresholds, stacking buffs, CC immunity windows, sunder/shred/wound). Radiant versions are stronger copies. Since Set 15, Tear-line items give mana regen instead of starting mana.

### Cited Findings
- Tear changed from +15 starting mana to +1 mana regen in 15.1. — [TFTComps Set 15 explainer](https://tftcomps.gg/news/tft-set-15-explainer-roles-revamped/)
- Item passive patterns: a one-time shield at an HP threshold (Radiant example: 50% max HP shield at 50% HP); stacks on attack or on taking damage (example: +2% AD and +2% AP per stack, up to 25 stacks) that grant CC immunity at full stacks; timed CC immunity (18 s, or 45 s Radiant). — [Mobalytics Radiant items Set 18](https://mobalytics.gg/tft/items/radiant); [tactics.tools items](https://tactics.tools/info/items)
- Typical item debuffs: Sunder 30% armor, Shred 30% MR, Wound 33% healing, Burn 1% max HP true damage per second. — [TFTips, Stats specs](https://tftips.app/en/specs/stats)
- Glove gives 20% crit chance and no dodge (Set 8 onward). Infinity Edge and Jeweled Gauntlet give "Precision" (abilities can crit). — [Dot Esports Set 8](https://dotesports.com/tft/news/tft-set-8-shifts-power-from-items-to-champions); [TFTSense damage guide](https://tftsense.gg/study-hall/tft-damage-guide/)
- Current item catalogs (components, recipes, Radiant, artifacts, emblems) are at tactics.tools and TFTips. — [tactics.tools Set 18 items](https://tactics.tools/info/items); [TFTips equipment](https://tftips.app/en/equipment)

### Gaps
- Exact Set 18 stat values per item were not collected. Use CommunityDragon `items` data or tactics.tools.
- Whether item stats are applied before or after trait percentage buffs was not found.

---

## 11. Combat end: round timer, overtime, timeout, draws

### Takeaway
After **30 s** of combat, overtime runs for **up to 15 s**. Each second of overtime, damage dealt and attack speed multiply by **x1.1** (about x1.8 at 5 s, x2.9 at 10 s, x4.2 at 14 s). Healing and shields drop by **-10% per second, down to -70% at 6 s**. All units become **CC-immune at 8 s into overtime**. If neither side is wiped at the end, **both players lose** and take damage.

### Cited Findings
- Overtime starts 30 s into combat and lasts up to 15 s. Damage dealt and attack speed each grow x1.1 per second (about x1.8 at 5 s, x2.9 at 10 s, x4.2 at 14 s). — [TFTips, Battle specs](https://tftips.app/en/specs/battle) (the search summary attributed this to "one source"; TFTips is the most likely origin, but this is not certain)
- Healing and shields drop by 10% per second during overtime, reaching -70% at 6 s. — [TFTips, Battle specs](https://tftips.app/en/specs/battle); [TFTips, Stats specs](https://tftips.app/en/specs/stats)
- CC stops working 8 s into overtime (38 s into combat). — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- Conflicting/older: another source says teams fight "until either one team is defeated or 40 seconds have passed". The same source says a timeout counts as a loss for both players, and each takes damage. — [Fandom, Teamfight Tactics (game)](https://leagueoflegends.fandom.com/wiki/Teamfight_Tactics_(game)) (via search summary; probably older text). The 40 s figure conflicts with the 30 s + 15 s figure above.

### Inferences
- Overtime multiplier: the quoted values (x1.8 at 5 s, x2.9 at 10 s, x4.2 at 14 s) match `1.1^(n+1)` (1.1^6 = 1.77, 1.1^11 = 2.85, 1.1^15 = 4.18). They do not match `1.1^n` (1.61, 2.59, 3.80). The best fit is therefore that the first x1.1 step applies the moment overtime starts (t = 30 s) and compounds once per whole second after that: `mult(t) = 1.1^(floor(t - 30) + 1)` for 30 <= t < 45. That this is stepwise rather than continuous is my inference and unverified.
- Hard fight cap is about 45 s (30 + 15). Simulators should end at 45 s and treat surviving units on both sides as a double loss.

### Gaps
- The exact overtime step function (stepwise vs. continuous; whether the first step lands at 30.0 s) is inferred from quoted values, not stated by a source.
- Exact behavior for a simultaneous wipe (true draw) was not found.
- PvE rounds and special modes may use different timers. Not checked.

---

## 12. Player damage after a fight

### Takeaway
Player damage = **stage (round) damage + damage from surviving enemy units**. Set 18 sources disagree on the per-unit term. TFT Ninja says each surviving unit deals exactly 1 damage regardless of star level. op.gg shows 1–10 surviving units adding 1–10 damage, plus a stage term that rises to +17 at later stages.

### Cited Findings
- Set 18 model: total = base stage damage + number of surviving enemy units, with each unit dealing exactly 1 damage regardless of star level. — [TFT Ninja, Player Damage (Set 18)](https://tft.ninja/guides/game-mechanics/player-damage-calculation)
- op.gg Season 18 damage calculator: damage per surviving unit (1 to 10 units add 1 to 10 damage) plus per-round damage starting at 0 in Round 1 and rising to +17 at "Round 7 and later". — [op.gg TFT damage formula](https://op.gg/tft/game-guide/damage-formula?hl=cs_CZ); [op.gg mirror (Set 15)](https://tft.op.gg/game-guide/damage-formula?hl=undefined)
- Blitz Set 10 guide uses the same unit-plus-round structure with different values (older set). — [Blitz Set 10 damage guide](https://champion.blitz.gg/tft/guides/damage)
- A timeout counts as a loss for both players, and both take damage. — [Fandom, Teamfight Tactics (game)](https://leagueoflegends.fandom.com/wiki/Teamfight_Tactics_(game))

### Inferences
- The op.gg "Round 7" label probably means **Stage** 7 (stage numbers, not rounds within a stage). The two Set 18 sources likely agree on "1 per surviving unit" and differ only in how they present the stage table.

### Gaps
- The exact Set 18 stage damage table (stages 1–7+) could not be read in full, because WebFetch was blocked.

---

## 13. Sources of randomness in a fight

### Takeaway
The documented, confirmed random elements are **crit rolls** (25% base chance per attack, 1.4x damage) and **ability or item effects that target randomly**. Target selection is deterministic through four tiebreak levels. Dodge, once a major random element, has not existed since Set 8. I found no quantified estimate of how much randomness affects fight outcomes.

### Cited Findings
- Base crit chance 25% and crit damage 140% apply to every unit's attacks. Abilities can crit only with Precision. — [LoL Wiki, TFT:Critical strike](https://wiki.leagueoflegends.com/en-us/TFT:Critical_strike); [TFTSense damage guide](https://tftsense.gg/study-hall/tft-damage-guide/)
- Dodge was removed in Set 8 (Nov 2022). — [Dot Esports Set 8](https://dotesports.com/tft/news/tft-set-8-shifts-power-from-items-to-champions)
- Targeting is resolved by path steps, then hex distance, then Euclidean distance, then role priority. These are all deterministic. — [TFTips, Battle specs](https://tftips.app/en/specs/battle)
- No source found on how ties are broken beyond role priority. — [yomotherboard (generic, non-TFT)](https://yomotherboard.com/?p=489014)

### Inferences
- **Deterministic:** board geometry, pathing (given positions), target selection (except unresolved final ties), resist/DR/amp math, mana from attacks and regen (and thus cast timing, apart from crit-driven kill timing), overtime schedule, player damage.
- **Random:** crit per attack (variance in damage per attack is 0.25 x 0.75 x 0.4^2 x AD^2, i.e. sd of about 0.17 x AD at base crit). Abilities with random targets (for example "a random enemy"). Item or trait procs with "chance" wording. Possibly the final targeting tiebreak.
- Crit variance shrinks relative to the mean as the number of attacks grows, so it matters most in short fights or one-shot breakpoints. Random-target abilities and early target ties can change a fight's whole trajectory, for example which carry dies first. Monte Carlo with at least 100–1000 seeds per matchup is advisable.

### Gaps
- No public measurement of outcome variance (for example "same boards win X% of the time") was found.
- Whether TFT combat uses a per-combat seed (reproducible replays) is undocumented in the accessible sources.

---

## 14. Recent changes that matter for modeling (sets and dates)

### Takeaway
The big modeling shifts are: dodge removed (Set 8, 2022); the role system replacing generic mana rules, with starting mana removed and mana regen added (Set 15, July 2025); ability crit gated behind "Precision" (noted from 17.1); and an engine migration to Unreal (Set 18, 2026-08-26), which may have changed low-level timing and pathing. Set 19 arrives around 2026-12-01/02.

### Cited Findings
- **Set 8 (Monsters Attack!, Nov 2022):** dodge removed from Glove (crit back to 20%), base crit damage returned to 140%, JG/IE spell-crit split removed. — [Dot Esports](https://dotesports.com/tft/news/tft-set-8-shifts-power-from-items-to-champions)
- **Set 15 (K.O. Coliseum, patch 15.1, launched ~2025-07-29/30):** roles revamped (Tank 5/attack + mana from damage; Fighter 10/attack + 10% omnivamp; Caster 7/attack + 2 mana/s). Mana from damage taken limited to Tanks. Starting mana removed, mana regen added. Tear changed to +1 regen. — [Patch 15.1 notes](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-15-1-notes-2025/); [Riot: Roles Revamped and Item Changes](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/roles-revamped-and-item-changes/); [esports-news.co.uk 15.1](https://esports-news.co.uk/2025/07/29/teamfight-tactics-ko-coliseum-patch-notes/)
- **Set 16 (Lore & Legends):** Durability appears as an ability stat (example: 15% Durability). — [TFTips Set 16 timeline](https://tftips.app/en/timeline/set16)
- **Patch 17.1:** one guide says the ability-crit "Precision" rule has applied since 17.1. — [TFTSense damage guide](https://tftsense.gg/study-hall/tft-damage-guide/); [Patch 17.1 notes](https://teamfighttactics.leagueoflegends.com/en-au/news/game-updates/teamfight-tactics-patch-17-1)
- **Set 18 (Enchanted Wilds, patch 18.1, 2026-08-26):** TFT moved from the shared League (Hextech) engine to Unreal Engine with a standalone client. PBE ran 4 weeks (from about 2026-07-28). Riot schedule pages list 18.1 as both 2026-07-29 and 2026-08-26 (conflict; Liquipedia and Wikipedia support 08-26). — [Liquipedia Patch TFT18.1](https://liquipedia.net/tft/Patch_TFT18.1); [Wikipedia, Teamfight Tactics](https://en.wikipedia.org/wiki/Teamfight_Tactics); [Riot patch schedule](https://support-teamfighttactics.riotgames.com/hc/en-us/articles/37127675562387-Patch-Schedule-Teamfight-Tactics)
- The engine migration and standalone client needed several follow-up fixes, and Set 19 includes compensation for migration problems. — [SenseOS Set 18 to 19 changes](https://senseos.gg/guides/tft/set-18-to-set-19-changes/)
- **Set 19 (Prismatic Tour):** PBE opened 2026-11-17. Patch 19.1 is listed for 2026-12-01 and live play for 2026-12-02. Patch 19.2 is set for 2026-12-15. — [Blitz](https://blitz.gg/tft/articles/tft-set-19-prismatic-tour); [TFT Ninja Set 19 release](https://tft.ninja/guides/news/set-19-release-date); [Sheep Esports 2026 roadmap](https://www.sheepesports.com/us/articles/tft-2026-roadmap-shows-everything-players-can-expect-up-to-set-19/en)

### Inferences
- Any sim built on pre-Set-18 timing data (move speed, attack windups, world-unit ranges) should be re-validated on Set 18 replays, because the engine changed.
- A sim targeting "current" play should parametrize per-set data (units, traits, items) and expect a Set 19 data swap around 2026-12-02. The core rules (resist formula, crit, overtime, roles) are likely to carry over but should be checked against the 19.1 notes.

### Gaps
- No source found describing combat-rule changes caused by the Unreal migration itself (pathing, tick rate, timing). The Set 18 to 19 change lists cover content and features, not combat mechanics.
- Whether Set 19 changes role mana, overtime or player damage was unknown at research time (19.1 notes not yet public or not found).
