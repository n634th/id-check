# Riot Games policy on third-party TFT apps (as of 2026-11-29), applied to a board-vs-board fight predictor

> **Method caveat (read first):** In this research session the fetch tool could not reach `developer.riotgames.com`, `support-developer.riotgames.com`, `support.riotgames.com` or `dotesports.com` (DNS blocked by the session's network allowlist). So every quote below comes from **web-search result snippets and summaries** that point to those pages. I did not read the full pages. Quoted wording matches what the search results reported, but it should be checked against the live pages before anyone relies on it legally. Riot's General Policies page carries a "LAST UPDATED: MARCH 11, 2025" header ([Riot Dev Portal – policies](https://developer.riotgames.com/policies.html)). One third-party guide says the TFT policy text was last updated 7 March 2025 ([tftsense.gg](https://tftsense.gg/study-hall/are-tft-overlays-safe/)). The search engine also stamped the TFT page as about four years old, so dates are uncertain.

## 1. Riot's official TFT third-party application policies (General Policies + TFT-specific)

### Takeaway
Riot's TFT policy draws its line between **information that exists before a game** and **live game state**:
- Allowed: static, pre-game data (e.g. augment statistics), pre-game prep and post-game analysis.
- Not allowed: anything that gives dynamic, real-time information, or suggestions based on the player's *current game state*.

The General Policies add that products must not remove player decisions, though they may highlight decisions and offer several options.

### Cited Findings
**TFT-specific policy (developer.riotgames.com/docs/tft), quoted as returned by search:**
- "An app cannot make suggestions based on the player's current game state as that information is dynamic and not readily available prior to the game start." — [Riot Dev Portal – TFT Policy](https://developer.riotgames.com/docs/tft)
- "Products may not provide information that was not available prior to the game. For example, an app can provide metadata on augment statistics as this information is available prior to the game and is not based on in-game activity." — [Riot Dev Portal – TFT Policy](https://developer.riotgames.com/docs/tft)
- "Apps and overlays during the game may not include any real-time data that would improve a player's performance immediately by altering player behavior." The policy contrasts this with feedback given after the game, through reflection and coaching. — [Riot Dev Portal – TFT Policy](https://developer.riotgames.com/docs/tft)
- Approved use case: "game overlays that provide static data that is available prior to the game". Riot also says "having a static recommendation for a player pre-game is acceptable." Apps "that provide dynamic, real-time information" are listed as not approved. — [Riot Dev Portal – TFT Policy](https://developer.riotgames.com/docs/tft)
- The policy encourages pre-game preparation and post-game analysis. "Issues arise when the recommendations adjust in real time based on the player's actions in game and give direct prescriptions of what to do." — [Riot Dev Portal – TFT Policy](https://developer.riotgames.com/docs/tft) (paraphrase and quote as relayed via [tftsense.gg](https://tftsense.gg/study-hall/are-tft-overlays-safe/))
- "Products cannot display win rates for Legends and Legend-based Augments. This applies to all websites, applications, and overlays." — [Riot Developer Support – TFT Developer API Policy](https://support-developer.riotgames.com/hc/en-us/articles/22698732381587-Teamfight-Tactics)
- One search summary attributed this to Riot's TFT developer documentation: apps and overlays during gameplay (including the loading screen) may not track your opponent's champions/plays or predict their next plays. — [Riot Dev Portal – TFT](https://developer.riotgames.com/docs/tft). **Flag:** a later search said it could *not* find an explicit "scouting opponents" entry in Riot's own text. This wording may come from the League policy and be misattributed. Verify it.

**General Policies (developer.riotgames.com/policies/general):**
- "Products should not remove game decisions, but may highlight decisions that are important and give multiple choices to help players make good decisions." Products should widen, not narrow, the choices players have around builds, compositions, characters and decks. — [Riot Developer Support – General Policies](https://support-developer.riotgames.com/hc/en-us/articles/22698591841939-General-Policies)
- "Products cannot alter the goal of the game, for example, they cannot destroy the Nexus." — [Riot Developer Support – TFT Developer API Policy](https://support-developer.riotgames.com/hc/en-us/articles/22698732381587)
- Game-integrity rules (shown in the League policy, and the same model across Riot games):
  - No tools that use information missing from the game client to gain an edge, especially data a player could not otherwise get in normal play.
  - No identifying or analysing players the game deliberately hides.
  - [Riot Dev Portal – League of Legends](https://developer.riotgames.com/docs/lol)
- No alternatives to official ranked systems, such as MMR or ELO calculators (shown on the 2XKO policy page). — [Riot Dev Portal – 2XKO](https://developer.riotgames.com/docs/2xko)
- Other core policies:
  - "Do not create or develop games utilizing Riot's Intellectual Property (IP)."
  - "All products must be registered in, and audited by Riot Games through the Developer Portal."
  - [Riot Dev Portal – policies](https://developer.riotgames.com/policies.html)

**Riot's player-facing "Third Party Applications" stance (support site):**
- Riot objects to apps that:
  - expose information the game hides;
  - take actions for you (botting or scripting);
  - **draw conclusions for you during a game**;
  - change what you can see.

  Riot judges what an app does, not whether it is labelled third-party. — [Riot Support – Third Party Applications](https://support-leagueoflegends.riotgames.com/hc/en-us/articles/225266848), as summarised by [hexgate.app](https://hexgate.app/blog/riot-third-party-apps/)

### Inferences
- A fight predictor used *during* a live game turns the current game state (both boards, items, star levels, positions) into a direct verdict ("you will win/lose this fight"). That collides with at least three rules:
  1. "cannot make suggestions based on the player's current game state";
  2. "may not include any real-time data that would improve a player's performance immediately";
  3. the support-site objection to apps that "draw conclusions for you during a game".

  If it reads the opponent's board automatically, it also touches the opponent-tracking/scouting concern, which is unverified for TFT.
- The same engine is consistent with the policy's encouragement of "pre-game preparation and post-game analysis" when used:
  - as a theorycrafting or "sandbox" tool outside a match, or
  - for post-game replay of a finished match.
- A fight-sim that outputs a win probability is arguably "dictating" (removing) the decision rather than "highlighting" it. It may be safer to frame the output as several options with explanations, e.g. "positioning A vs B, key threats", rather than a single prescription. The General Policies explicitly endorse that "multiple choices" framing.

### Gaps
- I could not read the full TFT policy page, so I may have missed exact headings ("Approved Use Cases" / "Unapproved Use Cases"), any explicit mention of combat simulators, and the exact current wording.
- I found no Riot text that mentions "combat simulator", "fight predictor" or "matchup predictor" by name.

## 2. 2023 and later restrictions: what was banned, when, and what is still allowed

### Takeaway
I could not confirm a single "2023 ban on in-game tools that tell players what to do". The dated TFT-specific actions I found were:
- a June 2023 API/policy change banning per-stage Augment and Legend win-rate data (Patch 13.12);
- its reversal announced 9 Aug 2023;
- the November 2024 removal of Augments from match history and the API (Set 13), still in place at least through 1 May 2026;
- in 2025–2026, Riot-wide changes: the 29 May 2025 in-game third-party ad ban (League-focused), and the block on game-memory access for unknown third-party apps from **6 Oct 2026**, which covers TFT.

The "no real-time / current-game-state suggestions" rule sits in the TFT policy, but I could not establish when it was adopted.

### Cited Findings
**June 2023 – Patch 13.12 (Set 9 "Runeterra Reforged"):**
- Riot's API change barred third-party sites from showing win rates for Augments at each stage. Riot said it had seen an increasing number of sites showing that data, and that relying on those win rates at these crucial stages was unhealthy for TFT. Legend win rates were also covered. — [Dot Esports](https://dotesports.com/tft/news/riot-shuts-down-unhealthy-win-rate-data-through-updated-api-policy-in-tft-patch-13-12)
- Sources disagree on the start date: one says the ban took effect **June 14** (2023), another that all API changes took effect **June 19**. — [Dot Esports](https://dotesports.com/tft/news/riot-shuts-down-unhealthy-win-rate-data-through-updated-api-policy-in-tft-patch-13-12)
- "Beginning with set 9 of TFT, third-party websites will no longer have the right to share data pertaining to particular Legends and Augments' win rates." — [Not A Gamer](https://notagamer.net/riot-mortdog-tft-augment-legend-data-banned-set-9/)

**August 2023 – reversal:**
- On **9 Aug 2023** Mortdog announced the ban would be reverted starting with the Runeterra Reforged mid-set (Set 9.5). He said: "We were naive to think that everyone would happily go along with this and just adopt this way of approaching the game", and "we aren't willing to remove the ability to share match history and with it, the social moments that we love sharing". He described the ban as an experiment, never meant to be permanent. — [Dot Esports](https://dotesports.com/tft/news/mortdog-admits-tfts-ban-on-augment-stats-sites-was-naive-as-riot-changes-course); [Game News 24 (dated 2023-08-09)](https://game-news24.com/2023/08/09/mortdog-admitted-that-lowering-the-number-of-tfts-on-augment-stats-sites-was-naive-as-riot-changed-its-course/)

**November 2024 – Augments removed from match history (Set 13 "Into the Arcane"):**
- Mortdog wrote: "I'd like to talk to you today about removing Augments from the end of game and match history, and, therefore, from stats sites. The last time we tried to remove the Augment stats in Runeterra Reforged, we saw some immediate positives toward TFT game health…". The removal started with the launch of Into the Arcane. — [Mortdog on X](https://x.com/Mortdog/status/1856785428852216007)
- Riot's stated concern was that players rush to conclusions from stats-site data rather than experimenting. — [Mortdog on X](https://x.com/Mortdog/status/1856785428852216007)
- Caster Frodan backed the change: "There is very little curiosity in players since 'stats say X is optimal' sucks the air out of the room. Players are just reading spreadsheets and not playing the game." — [Frodan on X](https://x.com/Frodan/status/1856836293080268998)
- A Manifold Markets question, "TFT augment stats return before May 1, 2026?", resolved **NO** on 2 May 2026. This suggests Augments were still hidden through that date. It is a prediction market, not an official Riot statement. — [Manifold Markets](https://manifold.markets/Cy/tft-augment-stats-return-before-may)

**Matchmaking-tracker add-ons:**
- Riot previously banned matchmaking-tracker add-ons in TFT and later lifted that ban. The lead developer reportedly called the ban "just a band-aid fix". I found no exact date. — [Upcomer](https://upcomer.com/tft-dev-announces-ban-lift-on-matchmaking-add-ons/)

**29 May 2025 – third-party in-game ads banned:**
- Riot's policy change: "third party in-game advertisements are no longer allowed, this includes ads in overlays, during loading screens, and in the Riot Client." Announced 29 May 2025, and described as a League-focused change. — [Overwolf Blog](https://blog.overwolf.com/supporting-creators-in-riots-ecosystem-our-response-and-commitment/); [Overwolf dev docs – Riot in-game ads](https://dev.overwolf.com/ow-native/guides/game-compliance/riot-in-game-ads)
- Coverage conflicts on whether overlays themselves were banned:
  - Breakflip (French) reported that in-game ads "and, above all, overlays are now prohibited". — [Breakflip](https://www.breakflip.com/actualites/7944.html)
  - LoLNOW says overlays are still allowed under conditions: approval, a free version, no in-game ads. — [LoLNOW](https://lolnow.gg/riot-cracks-down-on-overlays-in-league-of-legends-a-long-overdue-clean-up/)
- Overwolf said it was still assessing the full scope of Riot's update. — [Overwolf dev docs – Riot games compliance](https://dev.overwolf.com/ow-native/guides/game-compliance/riot-games)

**29 Sept 2026 announcement, effective 6 Oct 2026 – game-memory access blocked:**
- Riot's support article "Game Memory Access Removed for Third Party Apps" says that starting 6 October 2026, Riot will begin proactively preventing game memory access by default for all unknown third-party applications. This applies to all titles, including League, TFT and VALORANT. Riot points to data alternatives in its official APIs. — [Riot Support](https://support.riotgames.com/en-us/riot/performance/game-memory-access-removed-for-third-party-apps)
- Riot previously allowed third-party apps to read from or write to game memory for trackers, overlays or mods. The new default block removes that. — [Riot Support](https://support.riotgames.com/en-us/riot/performance/game-memory-access-removed-for-third-party-apps)
- Per secondary sources:
  - Known, currently permitted tools have until **April 2027** to move to the official APIs.
  - Riot says the block bans nobody by itself.
  - Many third-party tools don't take data from game memory.
  - [hexgate.app](https://hexgate.app/blog/riot-third-party-apps/); [shattered.io](https://shattered.io/riot-memory-access-block-valorant-rank-trackers-april-2027-privacy/)
  - **Flag:** one source said the "no bans" claim could not be confirmed on Riot's own page. — [agatasmurf.com](https://agatasmurf.com/lol-overlays-vanguard/)
- Riot's Vanguard FAQ is quoted as saying "Overlays and internal tools using the API, game client, and in-game APIs should continue to function." — quoted by [senseos.gg](https://senseos.gg/guides/league-of-legends/third-party-apps-after-memory-block/) (secondary)

**Still allowed (per current TFT policy):**
- static, pre-game data overlays;
- augment and meta statistics that are available before the game;
- static pre-game recommendations;
- post-game analysis and coaching.

  — [Riot Dev Portal – TFT Policy](https://developer.riotgames.com/docs/tft)

### Inferences
- There is a clear trend:
  - Riot has twice restricted *stats-driven, in-the-moment* decision-making (2023, then 2024 onward);
  - Riot has tightened technical access (memory block, 2026);
  - Riot has tightened overlay monetization (ads, 2025).

  A tool that gives a live "you win/lose this fight" answer runs against the direction of travel. A theorycrafting simulator does not.
- The October 2026 memory block makes it technically harder for any new overlay to read live board state other than through official channels (Riot APIs / the game client's in-game APIs / Overwolf's Game Events Provider).

### Gaps
- I found no primary source for a 2023 announcement specifically banning "scouting overlays" or "in-match comp recommendations". This may be a conflation of the 2023 win-rate ban with the standing TFT policy text. A Riot dev blog or patch note confirming this was not found.
- I could not find the effective date of the 29 May 2025 ad ban, or whether it formally applies to TFT overlays as well as League.
- Whether Augments are still absent from match history as of Nov 2026 (Set 16 era) is unconfirmed after May 2026.

## 3. Combat simulator / matchup predictor: outside a live game vs during a live game (second screen or phone, manual input)

### Takeaway
- **Outside a live game** (theorycrafting, practice, post-game review): this fits Riot's stated encouragement of "pre-game preparation and post-game analysis" and appears allowed.
- **During a live game, as an overlay or auto-reading tool:** this would fail the TFT policy, since it offers suggestions based on current game state and real-time data.
- **Second screen or phone with manual input:** Riot's policy is written about what the app does, not where it runs. No Riot text found addresses this case directly. It sits in a grey zone that leans toward "not approvable" if it is designed or marketed for live use.

### Cited Findings
- Riot judges what an app does, not whether it is labelled third-party. It objects to apps that "draw conclusions for you during a game". — [Riot Support – Third Party Applications](https://support-leagueoflegends.riotgames.com/hc/en-us/articles/225266848), via [hexgate.app](https://hexgate.app/blog/riot-third-party-apps/)
- "An app cannot make suggestions based on the player's current game state…" — [Riot Dev Portal – TFT Policy](https://developer.riotgames.com/docs/tft)
- "Apps and overlays during the game may not include any real-time data that would improve a player's performance immediately…". The policy contrasts this with improvement through post-game reflection and coaching. — [Riot Dev Portal – TFT Policy](https://developer.riotgames.com/docs/tft)
- Static pre-game recommendations are acceptable; problems arise when recommendations "adjust in real time based on the player's actions in game and give direct prescriptions of what to do". — [Riot Dev Portal – TFT Policy](https://developer.riotgames.com/docs/tft)
- I found no Riot source that explicitly addresses manual-input, second-device companion apps during a live TFT match. — (search across [Riot Dev Portal – TFT](https://developer.riotgames.com/docs/tft), [tftsense.gg](https://tftsense.gg/study-hall/are-tft-overlays-safe/), [hexgate.app](https://hexgate.app/blog/can-you-get-banned-for-lol-apps/))

### Inferences
- **Lowest risk – allowed design:**
  - a standalone planner or board builder where users build both boards by hand and run "what-if" simulations;
  - used for practice, content, or after a game (e.g. loading a finished match from the API for review);
  - no live game-state ingestion, no overlay, no timers.
- **Medium risk – grey zone:**
  - the same tool on a phone or second screen that users choose to consult mid-match.
  - Riot's policy restricts *products*, so a product that markets live use ("check if you'll win your next fight") would likely be refused or lose its production key, even though data entry is manual. The verdict is a conclusion drawn from current game state.
  - Mitigations worth considering:
    - no "live mode";
    - no timers or round tracking;
    - frame it as practice/analysis;
    - give explanations and options rather than a single prescription.
- **High risk – not allowed:**
  - an overlay, or any tool that auto-reads both boards (via API, screen capture/OCR, or memory) during a match and shows a predicted result or positioning advice;
  - after 6 Oct 2026, memory reading by unknown apps is also technically blocked.
- Player-side ban risk for manual second-screen use is unknown. No source covers enforcement against players who consult such tools.

### Gaps
- There is no official Riot statement on second-device or manual-input tools for TFT. The safest course is to ask Riot Developer Relations during product registration.
- There is no Riot ruling on whether "scouting" via the in-game interface plus manual entry counts as "information not readily available" (opponents' boards are visible in-game to any player who scouts, so it is arguably available).

## 4. Rules on unavailable information, automation, and "dictating player decisions"

### Takeaway
Riot prohibits:
- showing information not available to the player (hidden information, or anything unavailable before the match, under the TFT rule);
- automation (botting/scripting);
- removing player decisions.

It permits highlighting important decisions and offering multiple choices.

### Cited Findings
- "Products should not remove game decisions, but may highlight decisions that are important and give multiple choices to help players make good decisions." — [Riot Developer Support – General Policies](https://support-developer.riotgames.com/hc/en-us/articles/22698591841939-General-Policies)
- Game integrity: no tools that use information missing from the game client to gain an edge, especially data a player could not otherwise get in normal play. — [Riot Dev Portal – League of Legends](https://developer.riotgames.com/docs/lol)
- TFT: "Products may not provide information that was not available prior to the game." — [Riot Dev Portal – TFT Policy](https://developer.riotgames.com/docs/tft)
- Riot objects to apps that expose information the game hides, take actions for you (botting or scripting), draw conclusions for you during a game, or change what you can see. — [Riot Support – Third Party Applications](https://support-leagueoflegends.riotgames.com/hc/en-us/articles/225266848), via [hexgate.app](https://hexgate.app/blog/riot-third-party-apps/)
- I could not confirm the exact phrase "dictate player decisions" in Riot's text. The closest wording found is "should not remove game decisions". — [Riot Dev Portal – General Policies](https://developer.riotgames.com/policies/general)

### Inferences
- Simulated fight outcomes are derived information, not raw hidden data. In-game, though, they count as "suggestions based on current game state". The "information not available prior to the game" rule is the binding constraint for TFT, and it is stricter than League's "hidden information" rule.

### Gaps
- I could not read the exact full text of the General Policies' "Game Integrity" section.

## 5. Registration, production API keys, and monetization (ads, subscriptions)

### Takeaway
- Any public product must be registered on the Riot Developer Portal and approved for a **production key**. Personal keys are for private use only.
- Monetization is allowed only for registered, approved or acknowledged products. They must offer a **free tier** (ads allowed there), may charge through subscriptions and similar models, must keep charged content transformative, may not offer gambling, and may not place ads inside Riot properties. Since 29 May 2025 that rule covers in-game overlays, loading screens and the Riot Client.

### Cited Findings
- "You may not run your application for public consumption using a personal key, regardless of how long the approval process for your production key takes." Production keys are for public products. Approval "typically requires a working prototype before receiving an API key". To apply, click "Register Project" on the dashboard. — [Riot Developer Support – Developer Portal Overview](https://support-developer.riotgames.com/hc/en-us/articles/22698431229203-Developer-Portal-Overview); [Riot Dev Portal – Rate Limiting/portal docs](https://developer.riotgames.com/docs/portal)
- "If you are working on multiple projects, you should register each one separately and each one needs to be individually approved for a separate production API key." Keys must stay out of distributed code, and a production key should not be used for more than one product. — [Riot Dev Portal – portal docs](https://developer.riotgames.com/docs/portal)
- "All products must be registered in, and audited by Riot Games through the Developer Portal." — [Riot Dev Portal – policies](https://developer.riotgames.com/policies.html)
- Monetization (General Policies, last updated 11 Mar 2025) — [Riot Dev Portal – General Policies](https://developer.riotgames.com/policies/general); [Riot Developer Support – General Policies](https://support-developer.riotgames.com/hc/en-us/articles/22698591841939-General-Policies):
  - A product can be monetized only if it is registered on the Developer Portal and approved or acknowledged.
  - It must offer a free tier, which may include ads.
  - Charging players is allowed through:
    - subscriptions;
    - donations or crowdfunding;
    - entry fees for tournaments;
    - currencies that cannot be exchanged back into fiat.
  - Riot decides whether pricing is unfair.
  - You may not place advertisements in Riot properties.
  - Charged content must be transformative.
  - "Your product cannot feature betting or gambling functionality."
- "Third party in-game advertisements are no longer allowed, this includes ads in overlays, during loading screens, and in the Riot Client" (announced 29 May 2025). — [Overwolf Blog](https://blog.overwolf.com/supporting-creators-in-riots-ecosystem-our-response-and-commitment/)
- No ads inside Riot properties; overlays still allowed with approval, a free version and no in-game ads. — [LoLNOW (secondary)](https://lolnow.gg/riot-cracks-down-on-overlays-in-league-of-legends-a-long-overdue-clean-up/)

### Inferences
- A fight predictor that uses the Riot API (e.g. to import a player's past matches or boards) needs a registered product and a production key before going public. A purely manual sandbox using only static game data (Data Dragon / CDN assets) might not need an API key. It is still bound by the Developer Policies if registered, and by IP/Legal Jibber Jabber terms if not.
- A freemium model looks compliant:
  - the core simulator free, with ads on the website or app UI (not in-game);
  - a subscription for transformative extras (e.g. batch simulations, deeper analytics).

  Paywalling raw Riot data, or showing ads in an in-game overlay, would not be.

### Gaps
- I did not verify whether static-data-only apps (no API calls) need registration. I also did not find the current rules for Data Dragon / Community Dragon asset use for TFT.
- I could not read the full monetization section verbatim, for example whether all features must be in the free tier or only some.

## 6. "Legal Jibber Jabber" / fan content: champion names, images, game data; disclaimer requirements

### Takeaway
- **Legal Jibber Jabber** covers *non-commercial* fan projects only. It forbids commercial use, including crowdfunding, and requires a "not endorsed" notice.
- **Developer API products** are governed instead by the Developer Policies. These allow approved monetization and require their own "isn't endorsed by Riot Games" disclaimer.
- A paid or ad-supported app should rely on the Developer Policies route (registration plus disclaimer), not on Legal Jibber Jabber.

### Cited Findings
- Required Legal Jibber Jabber notice: "[The title of your Project] was created under Riot Games' 'Legal Jibber Jabber' policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project." — [Riot Games – Legal Jibber Jabber](https://riotgames.com/legal-jibber-jabber); [Riot Games Legal](https://www.riotgames.com/en/legal)
- Legal Jibber Jabber: people should be told it is a fan project, not a Riot project. Projects can't be commercial: "you may not create commercial Projects, including any Project that crowdsources any portion of its funding." The page was last updated August 2018. — [Riot Games Legal](https://www.riotgames.com/en/legal)
- Developer Policies disclaimer: the product "isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties." — [Riot Dev Portal – policies](https://developer.riotgames.com/policies.html)
- Also in the Developer Policies: "Do not create or develop games utilizing Riot's Intellectual Property (IP)." — [Riot Dev Portal – policies](https://developer.riotgames.com/policies.html)

### Inferences
- The developer disclaimer is commonly followed by a trademark sentence ("Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc."). **I did not verify that in this session.** It comes from prior knowledge; check the live page.
- A fight simulator is a tool, not a "game", but an interactive sandbox that plays out TFT fights could edge toward the "do not create games utilizing Riot's IP" rule if it is presented as a playable game, e.g. a playable auto-battler clone. Keep it framed as an analysis/planning tool.

### Gaps
- I did not find Riot's specific rules on using champion splash/icon art and TFT unit/item images in a commercial app beyond these general policies. Data Dragon / Community Dragon licensing terms were not researched.
- It is unclear how Legal Jibber Jabber and the Developer Policies interact for an app that uses no API key but monetizes.

## 7. Examples of apps forced to change or remove features, and how they adapted

### Takeaway
- The clearest forced changes hit **stats sites** (MetaTFT, tactics.tools and others). They lost per-stage Augment win-rate data in June 2023 (restored at Set 9.5), then lost Augment data entirely from Set 13 (Nov 2024), because Riot stopped exposing it in match history and the API.
- I found **no reliable source** that a specific TFT overlay (MetaTFT, Mobalytics, Blitz, tactics.tools) was forced to remove a live-recommendation feature.
- Vendor adaptation to the October 2026 memory block appears to be:
  - moving to standalone/official-API delivery (e.g. MetaTFT offering a standalone download alongside Overwolf);
  - staying quiet publicly.

### Cited Findings
- June 2023: third-party sites were barred from showing per-stage Augment win rates and Legend win rates (13.12). This was reverted from the Set 9.5 mid-set after Riot saw that players weren't "happily go[ing] along". — [Dot Esports – ban](https://dotesports.com/tft/news/riot-shuts-down-unhealthy-win-rate-data-through-updated-api-policy-in-tft-patch-13-12); [Dot Esports – reversal](https://dotesports.com/tft/news/mortdog-admits-tfts-ban-on-augment-stats-sites-was-naive-as-riot-changes-course)
- November 2024: Augments were removed from end-of-game screens and match history, "and, therefore, from stats sites", starting with Into the Arcane. — [Mortdog on X](https://x.com/Mortdog/status/1856785428852216007)
- The current TFT policy bans display of win rates for Legends and Legend-based Augments on "all websites, applications, and overlays". — [Riot Developer Support – TFT Policy](https://support-developer.riotgames.com/hc/en-us/articles/22698732381587-Teamfight-Tactics)
- Mobalytics, MetaTFT and TFT Academy distribute their in-game apps through Overwolf. MetaTFT now also offers a standalone download next to its Overwolf version. — [tftsense.gg (competitor blog)](https://tftsense.gg/study-hall/best-tft-overlay/); [tftsense.gg – without Overwolf](https://tftsense.gg/study-hall/tft-overlay-without-overwolf/)
- Blitz and OP.GG are described as standalone (not Overwolf). — [tftsense.gg](https://tftsense.gg/study-hall/best-tft-overlay/)
- "As of October 7, 2026 we found no public statement about the change from Blitz, Porofessor, OP.GG, U.GG, Mobalytics or Overwolf." Riot's announcement names no app, and Riot does not publish a list of approved apps. — [hexgate.app](https://hexgate.app/blog/riot-third-party-apps/)
- Mobalytics says its overlay "will not get you banned or otherwise sanctioned". This is a vendor claim, not a Riot statement. — [Mobalytics TFT app download page](https://mobalytics.gg/tft/glp/app-download)
- Overwolf's response to the May 2025 ad ban: a blog post, "Supporting Creators in Riot's Ecosystem: Our Response and Commitment". Its developer docs say Overwolf is "committed to ensuring that all apps on its platform strictly adhere to Riot's in-game ad rules". — [Overwolf Blog](https://blog.overwolf.com/supporting-creators-in-riots-ecosystem-our-response-and-commitment/); [Overwolf dev docs](https://dev.overwolf.com/ow-native/guides/game-compliance/riot-in-game-ads)
- League caster CaptainFlowers publicly asked Riot to ban third-party apps with in-game overlays (May 2025), showing ongoing community pressure. — [Esports News UK](https://esports-news.co.uk/2025/05/30/captainflowers-riot-games-lol-third-party-apps)
- Some sources disagree on whether an allow-list exists for the memory block. — [senseos.gg](https://senseos.gg/guides/league-of-legends/third-party-apps-after-memory-block/); [hexgate.app](https://hexgate.app/blog/riot-third-party-apps/)

### Inferences
- Riot's main enforcement lever for TFT has been **cutting off data** (removing fields from the API/match history), not banning individual apps. A fight predictor that depends on live opponent data would be exposed to the same lever. One that relies on static game data (unit stats, items, traits) plus user input is far less exposed.
- Most of the 2026 commentary comes from competing tool vendors (tftsense, hexgate, senseos, buildzcrank) with an interest in the answer. Treat their characterisations cautiously.

### Gaps
- I found no reliable report of MetaTFT, Mobalytics, Blitz or tactics.tools being forced to remove a specific *in-game recommendation* or *scouting* feature, and no developer statements from them on complying with the real-time rule.
- I did not find whether any existing public TFT fight or board simulators are registered with Riot or have received Riot feedback. This would be a useful precedent to check.
