# TFT Game Data Sources for a Combat Prediction App (as of 2026-11-29)

> Research-environment note (read first): from this session, `raw.communitydragon.org` and `developer.riotgames.com` could not be fetched (DNS blocked by the session's network allowlist), and the GitHub MCP was limited to the user's own repo. So no real CDragon file could be downloaded and opened directly. All findings below come from web search results (which quote and summarize the pages) plus a few real field snippets that surfaced through search. Statements drawn from the researcher's prior knowledge are kept in the **Inferences** sections and flagged "(prior knowledge, not verified this session)". To verify field names against the live file, allow `raw.communitydragon.org` and fetch `https://raw.communitydragon.org/latest/cdragon/tft/en_us.json`.
>
> Context: the live set is **Set 18 "Enchanted Wilds"** (launched 2026-08-26). **Set 19 launches about 2026-12-01/02**, which is days after this note's date, so every unit, trait and augment ID will change almost at once ([seemeta schedule](https://seemeta.com/en/tft/set-18/release-dates); [esports.gg 18.7](https://esports.gg/news/teamfight-tactics/tft-patch-18-7-notes-memes-and-s-tier-comps-before-set-19/)).

## 1. Community Dragon (CDragon): which TFT files exist, unit/ability/trait/item fields, variables and placeholders

### Takeaway
CDragon is the main practical source of TFT numbers. Its `cdragon/tft/<locale>.json` (e.g. `en_us.json`) holds every unit's base stats (hp, armor, magicResist, damage, attackSpeed, range, mana, initialMana, critChance, critMultiplier). It also holds an `ability` object with `name`, `desc`, `icon` and a `variables` list of per-star-level numbers, plus items and traits. Exact formulas (`mSpellCalculations`) and spell parameters sit only in the raw `.bin`-derived JSON. Many projects parse those files directly to get resolved numbers.

### Cited Findings
- CDragon's RAW service "provides all data directly scraped from both the game client and the LCU… for both live patches and PBE"; a CDN service proxies RAW with more structured assets; there is a web UI to browse PBE bin files; the scraping tools are on GitHub as CDTB (CommunityDragon ToolBox) — [CommunityDragon documentation](https://communitydragon.org/documentation)
- An analysis project loads TFT data from `https://raw.communitydragon.org/pbe/cdragon/tft/en_us.json`. The champion fields it extracts are `stats.armor`, `stats.attackSpeed`, `stats.critChance`, `stats.critMultiplier`, `stats.damage`, `stats.hp`, `stats.initialMana`, `stats.magicResist`, `stats.mana`, `stats.range`, plus `ability.desc`, `ability.name`, `ability.icon`, `ability.variables` — [RPubs TFT analysis](https://rstudio-pubs-static.s3.amazonaws.com/1254557_9823222d0c694ea4a61b59fca5a22273.html)
- **Real stat excerpt** (Set 4 Ornn, from the League wiki's JSON mirror of TFT data, which uses the CDragon stat keys), via search snippet: `"name": "Ornn", "stats": { "armor": 50.0, "attackSpeed": 0.550000011920929, "critChance": 0.25, "critMultiplier": 1.5, "damage": 100.0, "hp": 900.0, "initialMana": 80.0 …`. The float artifacts (0.550000011920929) show that values are raw single-precision floats from the game files. Other `initialMana` examples: Aatrox 75, Swain 40 — [League Wiki Template:Set/TFT.json](https://wiki.leagueoflegends.com/en-us/Template:Set/TFT.json)
- The wiki's own module maps these keys to short names (`armor`→`arm`, `attackSpeed`→`as`, `damage`→`ad`, `initialMana`→`startmana`) — [League Wiki Template:Set/TFT.json](https://wiki.leagueoflegends.com/en-us/Template:Set/TFT.json)
- The RAW directory lists separate `tftitems.json` and `tfttraits.json` files (e.g. `tftitems.json | 1.7 MiB | 2026-Nov-20 08:21`) — [CDragon RAW listing via search](https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/)
- Items carry `associatedTraits` and `incompatibleTraits` fields. In Set 18, none of the 17 emblems fill either field, so projects match emblems to traits by name ("<Trait> Emblem") — [tft-theorylab PR #51](https://github.com/alienheadbill/tft-theorylab/pull/51); [TFT-Help-Agent PR #34](https://github.com/KU-CS-HTG/TFT-Help-Agent-for-Shuriel-/pull/34)
- CDragon's `items` array contains trait emblems **from every past TFT set**, so consumers must filter to the current set — [TFT-Help-Agent PR #34](https://github.com/KU-CS-HTG/TFT-Help-Agent-for-Shuriel-/pull/34); also see [tft_set_info_tools PR #4](https://github.com/ColleenN/tft_set_info_tools/pull/4) on augments getting dropped when "unmarked"
- `tft-scout` "imports TFT data straight from CommunityDragon BIN files with full mSpellCalculations evaluation, RST stringtable resolution, and variant champion detection (MF forms, Hero Augments, Mecha pairs)". So the friendly `en_us.json` alone is not enough for fully resolved numbers or variant units — [Borcioo/tft-scout](https://github.com/Borcioo/tft-scout)
- In League spell bins, `mDataValues` (`DataValues`) holds static per-level values and `mSpellCalculations` holds "dynamic game calculations that use a number of variables to determine its value"; a named-value calculation reads from the DataValues table by level — [HextechDocs: Resolving spells and variables in spell texts](https://hextechdocs.dev/resolving-variables-in-spell-textsa/)
- In League (same engine and file format), "ability damage numbers exist only in CommunityDragon per-champion .bin.json files (mSpell.DataValues + mSpellCalculations)", and Data Dragon tooltips leave those values as unresolved placeholders — [shepherdjerred/monorepo PR #2741](https://github.com/shepherdjerred/monorepo/pull/2741)
- CDragon directories are keyed by **League client version**, not TFT patch number. One project pins "CommunityDragon 16.21", which matches **TFT 18.5** — [TFT-lab](https://github.com/Caleb-Todd-commits/TFT-lab). Versioned paths like `raw.communitydragon.org/16.9/cdragon/arena/en_us.json` exist — [CDragon arena file](https://raw.communitydragon.org/16.9/cdragon/arena/en_us.json)
- File paths inside WAD archives are hashed. CDTB keeps a hash list that it updates "regularly… with new hashes as they are discovered, especially after client updates" — [CDTB on GitHub](https://github.com/communitydragon/CDTB); [CommunityDragon Docs/assets.md](https://github.com/CommunityDragon/Docs/blob/master/assets.md)
- Raw scaling tokens such as `scaleAP` / `scaleAD` show up verbatim in some sites' trait text (e.g. "scaleAP 10%, + scaleAP 1% per cast"). This suggests tooltip strings contain icon/keyword tokens that each app must render — [Blitz Set 18 traits](https://blitz.gg/tft/traits)

### Inferences
- (Prior knowledge, not verified this session.) Top level of `cdragon/tft/en_us.json`: `items` (all items and augments across sets), `setData` (per-set/mutator lists of `champions` and `traits`) and `sets` (keyed by set number). Champion objects add `apiName` (e.g. `TFT18_<Name>`-style IDs), `characterName`, `cost`, `traits` (display names), `icon`, `squareIcon`, `tileIcon` and `role`. Trait objects have `apiName`, `name`, `desc`, `icon` and `effects: [{minUnits, maxUnits, style, variables:{…}}]`. Item/augment objects have `apiName`, `id`, `name`, `desc`, `icon`, `composition` (component apiNames), `effects` (a name→number dict, often with unresolved hash keys like `{a1b2c3d4}`), `from`, `unique`, `associatedTraits`, `incompatibleTraits` and `tags`.
- (Prior knowledge, not verified.) `ability.variables` is a list like `{"name": "Damage", "value": [0, 200, 300, 900, 0, 0, 0]}`: an array of ~7 floats indexed by star level (index 1–3 = 1★–3★; other slots are padding or unused). `desc` uses `@VariableName@` placeholders (sometimes with multipliers, e.g. `@ModifiedDamage@`, `@Duration*100@`), HTML-like tags (`<magicDamage>`, `<TFTBonus>`, `<br>`) and `%i:scaleAP%`-style icon tokens. Computed values such as `ModifiedDamage` (base × AP) often appear in `desc` but **not** in `variables`, because they come from `mSpellCalculations` in the `.bin`. That matches the tft-scout and League findings above.
- (Prior knowledge, not verified.) The raw per-unit bins live under paths like `game/characters/tft18_<name>/tft18_<name>.bin.json` (spell objects under `Characters/<Name>/Spells/...`). The TFT "map" bin (`map22`) defines sets, traits and items. A predictor needing resolved formulas should parse these, as tft-scout does.
- Expect hashed or unnamed keys (e.g. `{3f0a…}`) in both bins and `effects` dicts wherever CDragon's hash list lacks the string. Field names can therefore look different patch to patch.

### Gaps
- Could not download a live Set 18 `en_us.json` to quote a real current unit and ability (host blocked). The exact current shape of `variables` (array length, index meaning) and the placeholder syntax are therefore unverified this session.
- No official CDragon schema documentation for the TFT JSON was found. The schema is defined only by CDTB's exporter code (`cdtb/tftdata.py` in the CDTB repo), which could not be read here.

## 2. Is ability *logic* (AoE shapes, targeting, projectiles, stuns, conditions) machine-readable in the game files?

### Takeaway
No public source reads out TFT ability logic as runnable behavior. The client files give numbers (DataValues), formulas (mSpellCalculations) and presentation or spell parameters (cast data, missiles, VFX). The conditional logic ("stun the 2 nearest enemies", "hexes in a cone", "if target below X% HP…") exists only as tooltip text. Every simulator project surveyed hand-codes abilities.

### Cited Findings
- TFT-lab, a 2026 simulator pinned to CDragon 16.21 / TFT 18.5, states that "real champion-specific ability scripts and effects need independent implementation and game-replay validation" — [Caleb-Todd-commits/TFT-lab](https://github.com/Caleb-Todd-commits/TFT-lab)
- tft-balance-simulator covers only reproducible basic-attack 1v1 baselines, and its README warns that "CommunityDragon is a community extraction source, not a Riot-authored combat-engine specification" — [liuc030722-sudo/tft-balance-simulator](https://github.com/liuc030722-sudo/tft-balance-simulator)
- TFT_GOAT (Set 17 RL agent) uses "a learned neural surrogate instead of a brittle hand-written simulator for combat", with data from CommunityDragon — [MielPopsssssss/TFT_GOAT](https://github.com/MielPopsssssss/TFT_GOAT)
- tacticians-academy/teamfight-simulator (TypeScript, CDragon-tagged, last updated Mar 2024) simulates and replays fights. TFTMuZeroAgent ships a hand-built Set 4 battle simulator (Apache-2.0) — [GitHub topic: teamfight-tactics](https://github.com/topics/teamfight-tactics); [silverlight6/TFTMuZeroAgent](https://github.com/silverlight6/TFTMuZeroAgent)
- Spell bins hold data definitions: `mSpell` with `DataValues` and `mSpellCalculations`. Spell database generators build from CDragon bins — [HadockKali/SpellDB](https://github.com/HadockKali/SpellDB); [HextechDocs](https://hextechdocs.dev/resolving-variables-in-spell-textsa/)
- A live-game tooltip companion reads TFT data from memory to show ability "description and scalings + calculations". This means description and calculation data exist client-side, not logic scripts — [TFT-Tooltips-Twitch-Extension-Companion](https://github.com/conradftw/TFT-Tooltips-Twitch-Extension-Companion)

### Inferences
- (Prior knowledge, not verified this session.) Spell objects in the `.bin` JSON (`SpellObject` → `mSpell: SpellDataResource`) typically include `mCastTime`, `mCastRange`/`castRangeDisplayOverride`, `mCantCancelWhileWindingUp`, `mMissileSpec` (speed, width, movement type), `mTargetingTypeData`, `mAnimationName`, `mClientData` (tooltip and VFX references), `mDataValues` and `mSpellCalculations`. Missile width and speed, and sometimes a cast range, are therefore machine-readable for some spells. AoE radii can show up as DataValues (e.g. `HexRadius`, `ConeAngle`) when designers put them in tooltips.
- (Prior knowledge, not verified.) Riot's gameplay scripting (who gets targeted, branching, buff application) runs server-side and is not shipped in readable form in the client. The old League "BuildingBlocks"/Lua spell scripts have not shipped for years. So "behavior" must come from (a) DataValue names, (b) the `desc` text, (c) community wikis and testing, or (d) learned models.
- A practical design is a per-unit, hand-written "ability behavior spec": shape, targeting rule, CC type and duration key, and conditions. It references CDragon variable names so that patch number changes flow through automatically and only new or reworked units need code. Each new set (~60 units) requires rewriting most of these specs.

### Gaps
- No primary Riot or CDragon statement confirming that TFT gameplay scripts are server-only was found. This is inferred from the absence of logic in every parser or simulator surveyed.
- Could not open a real TFT spell `.bin.json` to list exact field names for a current Set 18 unit.

## 3. Riot Data Dragon for TFT: contents and limits

### Takeaway
Data Dragon offers TFT static files (e.g. `tft-champion.json`) and images, but its champion data is thin: id, name, tier and image, with **no combat stats or ability variables**. It is updated by hand and can lag patches. It is fine for names and icons and useless for simulation numbers.

### Cited Findings
- URL pattern `ddragon.leagueoflegends.com/cdn/{version}/data/en_US/tft-champion.json`, shown in Riot's TFT docs with example version `13.24.1`. It "includes id, translated name, tier, and image for all champions for all active sets"; icons under `img/tft-champion` — [Riot TFT docs (via search)](https://developer.riotgames.com/docs/tft)
- "Updating Data Dragon after each League of Legends/Teamfight Tactics patch is a manual process, so it is not always updated immediately after a patch" — [Riot TFT docs (via search)](https://developer.riotgames.com/docs/tft)
- Beginning with **Set 19.1 on December 1, 2026**, some locales are being dropped (`el_GR`, `id_ID`, `ro_RO`), and apps should fall back to en-US — [Riot TFT docs (via search)](https://developer.riotgames.com/docs/tft)
- Community repo TFT_DDragon says Riot "didn't release at all an official version of Data Dragon for these sets", or doesn't release a TFT DDragon pack anymore. It offers community `items.json`, `champions.json` and `traits.json`, warning these "can contain some mistakes" — [InFinity54/TFT_DDragon](https://github.com/InFinity54/TFT_DDragon). This **conflicts** with Riot's docs, which show `tft-champion.json`. The repo likely refers to specific older sets.
- There is a long-standing developer-relations issue requesting "Data dragon for TFT" — [RiotGames/developer-relations #138](https://github.com/RiotGames/developer-relations/issues/138)

### Inferences
- (Prior knowledge, not verified this session.) DDragon TFT files typically include `tft-champion.json`, `tft-item.json`, `tft-trait.json`, `tft-augments.json`, `tft-hero-augments.json`, `tft-tactician.json`, `tft-arena.json`, `tft-regalia.json` and `tft-queues.json`. The item and trait files give names, ids and images, not full numeric effects.
- For a predictor, DDragon is best used only to map Riot API IDs (e.g. `TFT18_*` character_id strings) to display names and icons. CDragon also covers that.

### Gaps
- Could not open developer.riotgames.com/docs/tft directly to list every current TFT DDragon file and its fields.

## 4. Riot official TFT API (tft-match-v1, tft-summoner-v1, tft-league-v1): what it returns, what it does not, keys and rate limits

### Takeaway
`tft-match-v1` returns **end-of-game snapshots only**: each player's placement, level, gold_left, last_round, damage dealt to players, augments, active traits, and final-board units with star tier and item names. It has **no hex positions, no bench, no per-round fights, no opponent pairings and no round-by-round boards**. So it can teach "final board X tends to place Y" but not "board A beats board B in round 4-2". Development keys are rate-limited to 20 req/s and 100 req/2 min and expire every 24 h. Public apps need a production key granted per project.

### Cited Findings
- Endpoint `GET /tft/match/v1/matches/{matchId}` returns a MatchDto. match-v1 uses regional routing (AMERICAS, ASIA, EUROPE, SEA), not platform routing — [Riot tft-match-v1](https://developer.riotgames.com/api-details/tft-match-v1); [riot-docs mirror](https://glama.ai/mcp/servers/@chirpon9/riot-docs-mcp/blob/bd23bbcbe155efed4c6774a7dde0bb8020d76191/src/riot_docs/tft-match-v1.md)
- MatchDto = `metadata` (data_version, match_id, participants [PUUIDs]) + `info` (participants list, etc.) — [riven Match struct](https://docs.rs/riven/latest/riven/models/tft_match_v1/struct.Match.html); [equinox Go client](https://pkg.go.dev/github.com/Kyagara/equinox/v2/clients/tft)
- Participant fields documented by Riot: `gold_left` ("Gold left after participant was eliminated"); `last_round` ("If the player was eliminated in stage 2-1 their last_round would be 5"); `level` (Little Legend level, not the number of active units); `traits` ("complete list of traits for the participant's active units"); `units` ("list of active units"); `total_damage_to_players`; `win`; `companion` — [Riot tft-match-v1](https://developer.riotgames.com/api-details/tft-match-v1)
- Fields that exist but were undocumented: `InfoDto.tft_game_type / tft_set_core_name / endOfGameResult / gameCreation / gameId / mapId / queueId`, `ParticipantDto.augments / partner_group_id / missions / win / skill_tree`, `Companion.item_ID`, `UnitDto.itemNames` — [developer-relations #749](https://github.com/RiotGames/developer-relations/issues/749)
- UnitDto: `character_id` (since patch 9.22, data_version 2), `itemNames` (list of item apiName strings; libraries call it `item_names`), `items` (legacy int ids), `name`, `rarity` (int; "doesn't equate to the unit cost"), `tier` (star level), `chosen` (Fates mechanic, "effectively deprecated in set 10") — [riven Unit](https://docs.rs/riven/latest/riven/models/tft_match_v1/struct.Unit.html); [developer-relations #403](https://github.com/RiotGames/developer-relations/issues/403); [developer-relations #863](https://github.com/RiotGames/developer-relations/issues/863)
- TraitDto: `name`, `num_units`, `style` (0 none, 1 bronze, 2 silver, 3 gold, 4 chromatic), `tier_current`, `tier_total` — [equinox Go client](https://pkg.go.dev/github.com/Kyagara/equinox/clients/tft)
- Augments are a participant-level list of strings, not per unit — [equinox Go client](https://pkg.go.dev/github.com/Kyagara/equinox/clients/tft); [developer-relations #749](https://github.com/RiotGames/developer-relations/issues/749)
- The API "does not track headliners" (a set mechanic), which shows set mechanics can be missing from match data — [developer-relations #863](https://github.com/RiotGames/developer-relations/issues/863)
- Development keys: "20 calls every second and 100 calls every 2 minutes", and they "expire after 24 hours". You "may not maintain a public product with a development API key". Limits are enforced per region, with method-level limits on top, and exceeding them returns 429 — [Riot API change log](https://www.riotgames.com/en/DevRel/riot-games-api-change-log); [Riot rate limiting](https://developer.riotgames.com/rate-limiting.html); [Riot API keys](https://developer.riotgames.com/api-keys.html)
- Key types: **Development** (auto-issued, prototyping, 24 h), **Personal** (registered project for you or a small private community, no verification, "won't be approved for rate limit increases", not for public use including open alpha/beta), **Production** (public products; needs a working site/app or at least a prototype or mockups; "unable to accept GitHub repositories and source code in lieu of a functioning application"; one key per project; approval time varies). RSO (Riot Sign On) is available only with production keys — [Riot API keys](https://developer.riotgames.com/api-keys.html); [Riot application process](https://developer.riotgames.com/application-process.html); [Riot TFT policy](https://support-developer.riotgames.com/hc/en-us/articles/22698732381587-Teamfight-Tactics)
- Production limits: Riot says only that they are "much larger" and expandable in good standing. Third-party figures conflict (e.g. "500 per 10 seconds" vs "500–3000 requests per second") — [Riot API keys](https://developer.riotgames.com/api-keys.html); [apis.io summary](https://apis.io/rate-limits/riot-games/riot-games-rate-limits/) (unverified)

### Inferences
- From the UnitDto field list (items/itemNames, character_id, name, rarity, tier, chosen), the API has **no position/hex field**, and from the Participant list it has **no bench, no per-round HP, gold or board, no shop or reroll history and no opponent-per-round**. Riot's own docs describe `gold_left` and `last_round` as end-state values.
- (Prior knowledge, not verified.) Related endpoints: `GET /tft/match/v1/matches/by-puuid/{puuid}/ids`; `tft-summoner-v1` (`/tft/summoner/v1/summoners/by-puuid/{puuid}`); `tft-league-v1` (challenger/grandmaster/master lists, entries by PUUID, rated ladders for Hyper Roll); `account-v1` for Riot ID → PUUID. A crawler walks ladders → PUUIDs → match IDs → matches.
- At dev-key limits (100 req / 2 min / region), a crawler collects at most ~72k requests per day per region. That is enough for a prototype dataset of final boards but needs a production key at scale.

### Gaps
- Could not open developer.riotgames.com directly, so the current production-key default limits and full current `tft-summoner-v1` / `tft-league-v1` endpoint lists are unconfirmed this session.

## 5. Public datasets or APIs with round-by-round combat results or board positions

### Takeaway
None of Riot's public APIs expose round-by-round fights or hex positions. That data exists only in client-side capture: Overwolf's Game Events Provider (`board`, `bench`, `roster`, `match_info.round_type`, `match_info.opponent`) and apps built on it like MetaTFT, which stores per-round board, gold, HP, level, bench, win/loss and a round-start screenshot. No open public dataset of round-level fight outcomes with positions was found.

### Cited Findings
- Overwolf's TFT Game Events Provider features: `gep_internal, game_info, live_client_data, me, match_info, roster, store, board, bench, carousel, augments`. `match_info.round_type` gives stage, name and type (PVE/PVP/Carousel), e.g. stage "3-3" Combat/PVP; `match_info.opponent` gives the opponent's name and tag line — [Overwolf TFT GEP docs](https://dev.overwolf.com/ow-native/live-game-data-gep/supported-games/teamfight-tactics)
- Known GEP bug: in Hyper Roll rounds 5-2/6-2, `round_type` reports PVP for PVE rounds and `opponent` stays stale. Overwolf said their logs matched the game — [Overwolf forum](https://discuss.overwolf.com/t/tft-info-db-match-info-round-type-is-not-updated-correctly-with-the-stage-number/1741)
- MetaTFT's Overwolf app advertises "Detailed Match History - Round by Round data", "win chance estimates", lobby scouting and matchup tracking — [Overwolf: MetaTFT](https://www.overwolf.com/app/MetaTFT.com-MetaTFT)
- MetaTFT developer (2021): stored data is "round by round match history data including your board, gold, health, level and bench, and whether you won or lost", plus damage graphs and "a screenshot of the round as it started" for positioning review. 2023: the web Timeline shows board evolution per turn, economy, health, rerolls and scouting time, and round detail covers "positioning, damage done, your shops" — [r/CompetitiveTFT MetaTFT launch post](https://reddit.birdcat.cafe/r/CompetitiveTFT/comments/pskq6x/announcing_the_metatft_in_game_app); [r/CompetitiveTFT 2023 post](https://reddit.birdcat.cafe/r/CompetitiveTFT/comments/182vv4c/indepth_player_profiles_and_a_quick_alternative/kam5ld6/?context=3)
- Public datasets found are built from tft-match-v1 (final boards), e.g. Kaggle "Team Fight Tactics matches" and the tftchamp pipeline — [Kaggle dataset](https://www.kaggle.com/datasets/teckmengwong/team-fight-tactics-matches); [furyhawk/tftchamp](https://github.com/furyhawk/tftchamp)

### Inferences
- A combat predictor that needs labeled (board A + positions vs board B + positions → winner, remaining units) examples must either (a) capture its own data via an Overwolf or Electron app using GEP `board`/`roster` plus round results, under Overwolf's and Riot's compliance rules; (b) generate labels from its own simulator; or (c) partner with a site like MetaTFT that already collects it.
- MetaTFT's approved, publicly listed "win chance estimates" are a precedent that combat or outcome prediction is a tolerated product category, subject to Riot's "don't remove decisions" rule (see section 8).

### Gaps
- The exact GEP `board` payload (does it include hex coordinates, star level and items per unit, and opponent boards?) was not visible in search snippets. Read the Overwolf TFT page directly.
- No public dataset of round-level fight outcomes with positions was found. Absence is not proof; private datasets (MetaTFT, tactics.tools) clearly exist.

## 6. Third-party data: tactics.tools, MetaTFT, lolchess — APIs and terms

### Takeaway
None of the three publishes a documented public developer API. MetaTFT collects richer, round-level data through its Overwolf app, but third-party access requires a direct arrangement. Scraping their sites is legally and ethically uncertain, and Riot's API terms bar acting as a data broker. Their own terms of service could not be retrieved.

### Cited Findings
- MetaTFT "does not publish a documented public developer API or developer portal for third-party access to its composition data". This comes from a third-party API marketplace listing, not MetaTFT itself — [parse.bot MetaTFT listing](https://parse.bot/marketplace/5194af2c-7ceb-40ce-8b3f-b6f70748fa6e/metatft-com-api)
- Searches for tactics.tools and lolchess.gg developer APIs returned nothing relevant. Riot's API policy prohibits apps that act "as a data broker between Riot's API and another third-party company", which affects redistribution of API-derived stats — [Riot developer policies](https://developer.riotgames.com/policies.html)

### Inferences
- Plan on building your own data pipeline (CDragon + Riot API). Approach MetaTFT or tactics.tools directly if round-level data is essential.

### Gaps
- tactics.tools, MetaTFT and lolchess terms of service, robots.txt and any private or partner APIs were not retrieved.

## 7. Update speed after patches; how much changes between patches vs sets

### Takeaway
TFT patches roughly every two weeks, with "B" hotfix patches between. CDragon mirrors both PBE and live client data and updates quickly, often the same day as a client push. Data Dragon is manual and can lag. Between patches, mostly numbers change (stats, variables, trait breakpoints), so a data-driven pipeline absorbs them. A new set (Set 19 lands about Dec 1–2, 2026) replaces nearly all units, traits, abilities and augments, so any hand-written ability logic must be redone.

### Cited Findings
- TFT patch numbers are set.patch: "the number before the decimal identifies the set and the number after it counts full patches within that set". Set 18 schedule: 18.4 on 2026-10-07, 18.5 on 2026-10-21, 18.6 on 2026-11-04, 18.6B on 2026-11-11 — [seemeta Set 18 schedule](https://seemeta.com/en/tft/set-18/release-dates); [esports.gg 18.5](https://esports.gg/news/teamfight-tactics/tft-patch-18-5/)
- Set 18 ran from 2026-08-26 to Set 19 on 2026-12-01 per seemeta. esports.gg says the final patch landed Nov 17 and Set 19 arrives Dec 2. **Sources conflict by a day** — [seemeta](https://seemeta.com/en/tft/set-18/release-dates); [esports.gg 18.7](https://esports.gg/news/teamfight-tactics/tft-patch-18-7-notes-memes-and-s-tier-comps-before-set-19/); Riot's official schedule: [Riot Patch Schedule](https://support-teamfighttactics.riotgames.com/hc/en-us/articles/37127675562387-Patch-Schedule-Teamfight-Tactics)
- Riot's docs reference "Set 19.1 on December 1, 2026" — [Riot TFT docs (via search)](https://developer.riotgames.com/docs/tft)
- CDragon RAW serves live and PBE — [CommunityDragon documentation](https://communitydragon.org/documentation). `tftitems.json` / `tfttraits.json` timestamps of 2026-Nov-20 show updates between scheduled live patches, likely PBE pushes for Set 19 — [CDragon RAW listing](https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/)
- Data Dragon "is not always updated immediately after a patch" — [Riot TFT docs (via search)](https://developer.riotgames.com/docs/tft)
- The CDTB hash list must be extended after client updates. Newly added names can appear as hashes until it is — [CDTB](https://github.com/communitydragon/CDTB)
- Community projects pin per-patch snapshots (e.g. "Patch-Wide 18.3 Collection Guardrails"; CDragon 16.21 ↔ TFT 18.5), showing per-patch versioning is standard practice — [tft-theorylab PR #21](https://github.com/alienheadbill/tft-theorylab/pull/21); [TFT-lab](https://github.com/Caleb-Todd-commits/TFT-lab)

### Inferences
- Use `raw.communitydragon.org/pbe/...` to prepare for a patch about 2 weeks ahead (PBE cycle), `latest/` for live, and versioned directories (`16.21/`, etc.) for reproducible training data. Map TFT patch to client version using `info.game_version` in match data.
- Within a set, mostly numbers change, plus occasional reworks and mid-set ("revival"/".5") changes. A model trained on one patch's results degrades at each patch and largely resets at each set. Base the predictor on game numbers rather than only historical outcomes.

### Gaps
- No measured "hours after patch until CDragon updates" figure was found. "Same-day" is inferred from CDragon scraping PBE/live client pushes directly, not from a documented SLA.
- No quantitative count of how many units or variables change per patch was found.

## 8. Licensing and terms: Legal Jibber Jabber, Riot developer and TFT policies

### Takeaway
Fan apps may use Riot game data and assets under the Legal Jibber Jabber (free projects, non-endorsement disclaimer, Riot can revoke anytime). Monetized products must follow the API Terms and Policies with a valid project-specific key. TFT-specific policy bans MMR/ELO calculators, deanonymizing hidden players, "removing game decisions", and displaying win rates for Legends and Legend-based augments. A combat predictor should present odds that inform the player's choice, not dictate it.

### Cited Findings
- Legal Jibber Jabber: Riot supports free fan projects but can shut any down if it judges IP misuse. Commercial projects are allowed only if they follow the API Terms and Policies and use a currently valid Riot API key for that project. Projects need a "not endorsed by Riot" notice, must not use Riot trademarks as search keywords, and must be labeled as fan projects. The search summary also states Riot "prohibits the use of its IP in games and apps", which reflects LJJ's ban on fan *games*, while API-based apps fall under the developer policies (summary wording; verify on page). The English page found is dated August 2018 — [Riot Legal Jibber Jabber](https://www.riotgames.com/en/legal)
- Riot TFT developer policy: no alternatives to official ranked (MMR/ELO calculators); no identifying or analyzing players the game deliberately hides; no altering the game's goal; no historic Riot IDs; "Products should not remove game decisions, but may highlight decisions that are important and give multiple choices"; "Products cannot display win rates for Legends and Legend-based Augments" (all sites, apps, overlays) — [Riot TFT policy](https://support-developer.riotgames.com/hc/en-us/articles/22698732381587-Teamfight-Tactics)
- Overwolf's TFT compliance guide repeats these and adds "Do not display Augment average game placements" for in-game apps — [Overwolf TFT compliance](https://dev.overwolf.com/ow-native/guides/game-compliance/teamfight-tactics)
- History: Riot restricted augment win-rate data in patch 13.12 (2023) as "unhealthy for TFT overall". Mortdog later said the ban would be reverted as the experiment ended (Aug 9), calling it "naive". Current rules are whatever the live policy page says — [Dot Esports 13.12](https://dotesports.com/tft/news/riot-shuts-down-unhealthy-win-rate-data-through-updated-api-policy-in-tft-patch-13-12); [Dot Esports reversal](https://dotesports.com/tft/news/mortdog-admits-tfts-ban-on-augment-stats-sites-was-naive-as-riot-changes-course)
- Approved use cases include training tools showing a player's own match history and aggregate stats. Developers must read the General and Game Policies, Terms of Use and Legal Notices — [Riot developer policies](https://developer.riotgames.com/policies.html)
- Any public product needs registration and a production key. Personal keys can't serve public users, including open betas — [Riot API keys](https://developer.riotgames.com/api-keys.html)

### Inferences
- CDragon data is extracted from Riot's client. Using it is covered by the same LJJ fan-content tolerance, not by a separate license; CDragon is not Riot-endorsed. Show the LJJ disclaimer and avoid implying official status.
- A "who wins this fight" predictor used **live during a game** is the riskiest framing under "should not remove game decisions". Pre-game or post-game analysis and "what-if" sandboxes are safer. An in-game overlay would also need Overwolf compliance review if built on Overwolf.

### Gaps
- Could not read the full current API Terms (developer.riotgames.com/terms) or confirm the policies' last-updated date (search showed "LAST UPDATED: MARCH 11, 2025" on the policies page, unverified as current).
- No explicit Riot statement on combat-outcome predictors specifically was found.
