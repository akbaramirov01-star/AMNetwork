# Amanah: master plan of the games

Single source of requirements for everyone who works on the games (Claude Code, Codex, people). Status: agreed on 28 December 2026, decisions in the last section.
This repository is public: no prices of negotiations, personal data, keys or internal papers here.

## 0. One project, four products

AM Network is the project. The products bring people of different ages to it; every product names AM Network as its home, and none hides another.

| Product | Task | People | Pages |
|---|---|---|---|
| **AM Zakat** (main) | connects people in need with givers | givers, charities, people in need | `/givers/`, `/apply/`, `/cabinet/`, `/zakat/` |
| **AM Daily** (working name) | worship every day | every Muslim | `/today/`, `/quran/`, `/hadith/`, `/prayer-times/`, … |
| **AM Academy** | halal money made clear | learners from school age | `/academy/` |
| **AM Games** | honesty, care and Zakat through play | children, teenagers, families | `/games/`, `/city/` |

## 1. Two games

| | Amanah Life (`Live a life`) | Amanah City (`Build a city`) |
|---|---|---|
| Idea | one person, one real city, from childhood to the grandchildren | a settlement that becomes a metropolis, months of play instead of two hours |
| Rules | `city/src/life.js` | `city/src/sim.js` |
| World | `street.js`, `roads.js`, `town.js`, `tiles.js`, real map of Dushanbe | `world.js`, `land.js`, `build.js`, grid 26 × 26 |
| Next step | reference quarter of Dushanbe | version 3, see section 6 |

Shared and never copied: language files, sounds, `asset.js`, child protection `kid.js`, saves stay on the device.
Fixed rules: no music, gambling, riba, purchases, ads, faces, flags along roads, the word "president" or points for faith. Quran and hadith only from the sources of the site.

## 2. Audit

| Area | Today | Verdict |
|---|---|---|
| City | whole Dushanbe from open data (111,142 houses), 22 other cities smaller | keep |
| Light | reflections, garlands, light in the air, colours of a film (`mirror.js`, `garland.js`, `post.js`) | keep, tune on real phones |
| Sharpness | was cut to about 490 points across on busy phones and could stay in the coarsest mode | fixed: never below 720; effects go first (`World.hd`, `Street.lower`) |
| Smoothness | shadows, road mirror and paint reflections often fell into the same picture | spread out; still to be measured on real phones |
| Cars | two real cabins, tyre and gearbox model (`drive.js`) | keep; steering feel to be tuned with the founder |
| Fountains | flat animated pictures (`t_jet`) | replace in the reference quarter: drops as particles, rings on the water |
| People of the street | nameless, forgotten when they leave the window; ready phrases (`talk.js`) | extend: 10–20 permanent people with names |
| Professions | differ mostly by pay; small tasks in rooms (`in_work.js`) | deepen three first: doctor, teacher, driver |
| Next generation | `life.js heir()` starts an empty new life in the same city: family, home, trees, waqf are lost | replace |
| Album | none | new |
| Size | game folder 160 MB without studio files; loaded in parts | set a budget for the first start |

## 3. The five ideas, tied to code

1. **The world remembers.** `s.mem`: list of facts `{m, k, x, z, who}`. Planted trees store the month; `setProps` draws their size from the age. Permanent people age with `s.m`.
2. **Own fate.** Origin of the family, one gift, one difficulty at the start; events in `EV` ask for facts in `s.mem`, so early choices return years later.
3. **Joys of childhood.** Football in the yard, first bicycle, holidays at the grandparents, first snow, first wages. Each is played, not a button.
4. **Family album.** `W.shot()` already takes pictures. Small WebP pictures in IndexedDB, 60 at most, with date and one line of text; the child in `kid.js` never uploads anything.
5. **Legacy.** `heir(s)` receives the chosen child, home, business, trees, waqf, album and the people who knew the parent. Limits so that wealth does not explode; inheritance is told in general words, no fatwa.

## 4. People who really talk

Everyday behaviour runs on the device. A model is asked only when the player speaks. The model returns text and at most one proposal from a fixed list; the game checks it and only the game changes money, things or trust.

Path: microphone button held → speech to text → model → voice. Server: a new route next to `ai_scoring/`, keys only there, daily limit in the database, no recording kept.

| Item | Price (official pages, 28 Dec 2026) |
|---|---|
| GPT-6 Luna | $0.10 in, $0.50 out per million tokens |
| Claude Haiku 5.5 | $0.10 in, $0.50 out (prompts up to 100,000 tokens) |
| gpt-transcribe | $0.0045 a minute |
| gpt-4o-mini-tts | $12 per million audio tokens |
| GPT-Live | $0.05 a minute of active audio |

One answer of about 1,500 tokens in and 100 out costs about $0.0002 with either model: the voice is the expensive part, not the thinking. The choice between the two is made by a blind test of 50 lines each in Tajik, Russian and English, with the delay measured.
Tajik: Azure lists speech recognition for `tg-TJ` in some modes, but no Tajik voice. Until there is one, Tajik answers are text plus our recorded phrases.
Children: prepared phrases only, no free AI talk, no microphone. A person of the game never claims to be real or a scholar; questions of religion lead to the pages of the site.

## 5. Reference quarter (stage 1, Amanah Life)

Rudaki avenue with the yard of the hero: home, yard, park with a fountain, market, mosque, clinic as workplace, 12 permanent people, one full day.

Done when: 30 pictures a second at 720 points on the founder's phone for ten minutes; every action done with the hands; a person met yesterday says something about yesterday; a tree planted at eight is tall at twenty; ten pictures of the album; three outside players finish a day without help.

Order: smoothness on a real phone → permanent people and memory → tree, album, legacy → childhood scenes → fountain → talk with AI for adults.

Beta for Ramadan: this quarter, one day, one childhood, legacy. Not in it: AI voice in Tajik, all 23 cities on this level, own flying. AM Zakat, Academy, Quran and hadith have priority over the game.

## 6. Amanah City version 3

Problem: six levels are finished in about two hours. The grid has 26 × 26 fields and nineteen kinds of buildings.

- Own entry, own save and own app icon; the present save is carried over.
- 30 levels in six eras, each level with three to five tasks; growth limited by needs, not by waiting for a clock.
- Zones instead of single houses: homes, trade, industry. Houses grow by themselves, from one floor to towers, when water, power, school, clinic, park and jobs are near.
- Trade grows with them: stall, shop, market, shopping centre.
- Large projects in stages: stadium, university hospital, airport, metro, bridge, grand mosque, library, solar field, water works.
- Real difficulty: traffic, wear of roads, water in summer, prices from supply and demand, budget by districts, waste, air.
- Map 64 × 64 opened in pieces; districts with own needs; river, hills and weather matter.
- After level 30: free city, tasks that change with the seasons, twin cities.
- Done when: an experienced player needs at least 30 hours for level 30, and simulated careful play never gets stuck (test in `tests/city-sim.test.cjs`).

## 7. Working with two assistants

- Development branch: `claude/website-review-feedback-Od5gA`; Codex works in its own branch `codex/<task>`. Nobody merges into `main` or publishes without the founder.
- One file has one owner at a time. Proposal: Claude `street.js`, `post.js`, `mirror.js`, cars, `life.js`, memory and legacy; Codex `sim.js`, `world.js`, `build.js` and version 3 of the city.
- Before work: `git fetch`, read the journal below. After work: tests, one line in the journal. Built files (`city.js`, `files.json`, `index.html`) are made only by whoever integrates.
- Checks: `node --test tests/city-*.test.cjs`, a picture of every changed scene, a try with the real page (its CSP forbids WebAssembly and inline scripts).

## 8. Risks

| Risk | Answer |
|---|---|
| No real phone in the workshop | the menu now shows pictures a second and points; the founder sends a screenshot |
| Phone browsers have little memory | budget for textures, coarse mode only after two real crashes |
| Cost of AI talk | daily limit per person and in all, talk works without AI |
| Two assistants in one file | owners per file |
| Scope before Ramadan | only section 5 |

## 9. Journal

- 29 Dec 2026, independent Life visibility. Local /city/ Berlin cockpit 816×1472 step 2. meshes() identified two always-submitted kerbs of 109,758 and 105,114 triangles, three individual detailed traffic batches of 42,111 / 41,936 / 37,950 and a 7-car group of 50,988. Large kerbs now share vertex attributes across 4×4 indexed cells, with every triangle corner included in bounds. Fleet refreshes instance bounds each frame, including glass and shadow proxies. No change to resolution, time, LOD distances or collision geometry.
- Frozen scene, same camera with helpers applied in place. Main went from 156 calls / 1,280,859 triangles to 143 / 1,094,130 with traffic bounds, then 155 / 960,359 including kerb cells. Mirrors 100 / 1,101,154 → 99 / 805,624. Near shadow 57 / 504,976 → 53 / 468,887. Separate SwiftShader snapshots, no physical GPU timing.
- Rebuilt candidate through Test drive, fixed 1/30 s simulation, placed on a clear Berlin straight, full throttle 0–100 km/h in 215 steps. Cockpit median total 907,854 triangles, peak 2,330,306. Extra chase draws sampled every ten steps (22), median 910,216. With GL submissions suppressed, cockpit CPU p95 below 60 km/h was 29.5 ms, above 60 it was 40.2 ms. A 179 ms spike at 84 coincided with mirrors, others occurred in main alone. Not causal evidence. Profile streaming and allocation on device. Repeat same location, car, weather, preset and orientation, 120 warm frames per view. 156 tests passed.
- 29 Dec 2026, independent Life. Eco only: if a cabin mirror renders on a scheduled paint tick, move that tick one frame, then resume the original phase. Mirrors always take priority on the scheduled frame. Berlin /city/ test drive, stationary cockpit, dry, 816×1472, step 2, same 30-sample diagnostic as below using the source scheduler after draw. Baseline → candidate peak 380 → 308 calls, 3,517,792 → 2,966,217 triangles. Both had mirrors on samples 0/9/18/27 and four paint passes (0/8/16/24 → 1/8/16/24). Main geometry varied between launches (1,268,132 → 1,320,022). Replaying the old schedule on candidate counts would put 67 calls and 658,821 triangles back on sample 0 (calculated peak 375 / 3,625,038). This redistributes work without reducing total scheduled passes. GL submissions suppressed, no device timing or moving-car claim. 154/154 city tests passed.
- 29 Dec 2026, Codex independent branch from cfacf8d, 20261229d. Developer-only probe in city/tools/render-passes.mjs. No game or save changes. Field reference: Berlin cockpit 816×1472, step 2/0, 12 FPS, p50/p95 76/106 ms, 258 calls, 2.751M triangles. R1 at 1080×1946 reached 58.2 FPS, 17/19 ms, 75 calls on its separate track. Different workloads.
- Local Chromium /city/ → Test drive → Berlin cockpit. Stationary dry daytime, 816×1472, forced step 2, fixed camera, 30 synchronous draw samples at simulated 1/30 s. Requested near shadows every sixth sample and paint work every fourth. GL draws suppressed for geometry accounting. No timing inference. Nested totals matched renderer counters on every sample. Main includes post. Zero means inactive here.

| Pass | Active samples | Mean calls per sample | Mean triangles per sample | Triangles in busiest combined sample |
|---|---:|---:|---:|---:|
| Main | 30 | 156 | 1,268,132 | 1,268,132 |
| Near shadow | 5 | 9.9 | 85,923 | 504,148 |
| Far shadow | 0 | 0 | 0 | 0 |
| Mirrors | 4 | 13.3 | 145,124 | 1,088,427 |
| Paint reflection | 4 | 9.1 | 88,752 | 657,085 |
| Puddles | 0 | 0 | 0 | 0 |

- Peak 380 calls and 3,517,792 triangles. First test separating paint updates from mirror frames, then inspect main geometry by mesh since main alone exceeds 1M. Validate above 60 km/h with streaming on device before attributing stalls. Keep short side ≥720. 153/153 city tests passed, including nested counters and restoration after exceptions. Drain removal (geometry and wheel/foot heights, preserve other water) and R1 controls remain separate tasks.
- 29 Dec 2026, the city on the same telephone (founder, test page 20261229c, Berlin, cockpit, standing at a red light, "better graphics" on): 12.0 fps · p50/p95 76/106 ms · n=120 · 258 calls · 2751k triangles · 816×1472 · step 2/0 · Apple GPU. The simple track gives 58 fps at a higher size, so the load of the scene is the limit, not the points of the screen. Goal for the city: 30 fps, about 1000k triangles over all passes. Claude in 20261229d: brake, hold after stopping, buttons, white points in the cabin.

- 29 Dec 2026, first number from a real phone (founder, test page 20261229c): Life R1 · iOS · 1080×1946 · 58.2 FPS · p50/p95 17/19 ms · 75 calls. The simple track runs at the limit of the screen; the city itself (about 300 to 400 calls, two million triangles) is not measured yet. Next: the fps line of the menu after a minute of driving in the city.

- 29 Dec 2026, Codex §10c.2, f6d322f. Street.behind only. Once eco is active, stationary cockpit mirrors can wait up to twice the normal frame count, checking elapsed scene time after the normal interval. Gas, reverse, leaving idle or returning to the seat refresh immediately. No changes to shadow cadence, controls or resolution. Local /city/ test drive in Dushanbe, same parked cockpit at 800×720, forced eco, 1/30 s scene steps and shadows every six frames. Compared the original and replacement method in one Chromium session. Over 20 frames each, mirror passes 4 → 2, mean calls 255.2 → 230.8, mean triangles 1.618M → 1.498M. CPU draw preparation p95 52.5 → 27.5 ms with GL draw submissions suppressed, sensitive to warm-up and sample order. Full SwiftShader timing stopped for cost. Two separately rendered WebGL snapshots with a fresh mirror matched byte for byte. This view excludes the mirror surfaces. Check moving traffic in the mirror and actual frame p95 on a phone. 150/150 city tests passed.
- 29 Dec 2026, Codex, §10c.1 (65a9485). Life menu → Test track. R1 uses the game renderer on an isolated loop for four 15 s laps (day chase, day cockpit, night chase, rainy night cockpit). Compare only R1 runs at the same render size. Simplified cockpit and weather exclude live street streaming and mirrors. A full city replay would need a separate Street instance with independent input, clock, weather and save hooks from Claude. Local copy only, coarse device class. Chromium touch 390×844 through /city/ → new Life → menu, cancel and full 60 s run both preserved the serialized hero and exact Life save. SwiftShader smoke only (71 mean calls), no phone GPU claim. 148/148 city tests passed, including hidden intervals and empty frames. On device check background/resume, copying and repeatability before tuning.
- 29 Dec 2026, Codex, Life opening 9668f88 on e4aa5cb (same city/src as e08550b). On sustained slow frames use the existing city cover for the welcome card instead of a synchronous WebGL readback and JPEG. Keep the live panorama on faster starts. Standard quality reuses the near shadow map above 200 m while the aerial map is active. The route, resolution, initial render, street physics and car files are unchanged. A tap on the tour finishes it immediately. The start gesture plays the local CC0 n_leaves loop at low gain during loading and descent. Respect amn_city_snd, fade and close the temporary context on completion, skip, quit or hide. 146/146 city tests, including slow audio cancellation, repeat and mute.
- Local /city/ → New Life → Dushanbe, age 26, Chromium SwiftShader, emulated 480×320 touch, normal quality. Same home (385.91, 48.96) and heading, 14 frames including 10 fixed timeline probes for a feasible descent. Before → after, 13 wall intervals in ms, p50 6876 → 5626, p95 (first interval, also maximum) 27386 → 28459. Without the first interval p95 7414 → 6801. Long tasks ≥50 ms stayed at 17. No hardware FPS claim. At 320 m the synchronous Life.photo call took 7253 ms including GPU wait, now omitted in this run. The frame callback went from 7291 to 22 ms, which does not remove the GPU workload. First eight frames 3455 → 3179 draws, 13.05 → 11.05 million triangles. Label and clock work had a median of 0.6 ms.
- Claude follow-up: instrument the first S.frame in Life.begin and the first visible frame separately on hardware. Prioritise staging initial shader compilation and measuring far shadow work. Intro.frame caps progress at 50 ms per frame and can stretch the descent below 20 fps. Test a bounded camera clock independent of simulation, batch the first label width reads before transform writes. No changes to intro.js, lifeui.js, street.js or sound.js here.
- 29 Dec 2026, Codex, §10b verification of 84882d4 against 602d2df. Local /city/ → Test Drive, Dushanbe, s90 on Rudaki, same scripted start at 7 m/s, left then right, dt 1/30. Chromium SwiftShader 480×320. Cockpit before → after p95 6328.5 → 6049.8 ms, median draw calls 313 → 315. Chase p95 4221.2 → 4352.1 ms, calls 386 → 388. Only seven frames and six wall intervals per view, nearest-rank p95 equals the maximum and includes start-up and capture overhead. No hardware performance conclusion. Rear-view passes in Street.behind added 251–252 draws on two cockpit frames after the change. Flat route, maximum position difference 1.62 mm. A repeat of the baseline for the frame-stepped clip gave 6020 and 4528 ms, 322 and 353 calls. Check mirror timing on devices before changing quality.
- Static browser check on the same loaded s90 rig, comparing the baseline street solver and 84882d4 drive module on real Level cells. Pose at heading 1.178097 rad, settle 40 × 1/60 s. One front +X wheel on pavement (+75 mm) at car centre (−34.05118, −335.11392), then in an aryk (−340 mm) at (41.44882, −192.61392). Maximum absolute hub height error across four wheels relative to base + radius + lift fell from 20.48 and 96.37 mm respectively to below 0.01 mm in both poses. This tests nominal wheel centres against the sampled map, not tyre deformation or mesh clearance at speed. Replay uses the same input sequence with variable traffic and weather.
- 29 Dec 2026, Codex → Claude, Life §10b on 602d2df. Detailed cars now sample lift at the rig's four hub offsets. Auto already consumes o.sus in metres (+X/−X front, +X/−X rear). This is only local travel left after the YXZ ground plane, capped at ±min(12 cm, 35% of radius). Keep o.wy as the filtered terrain heights. o.loadAx carries the existing acceleration filter across frames. Pilot and lean ease contact back to neutral. Cockpit now blends 85% toward world up, chase unchanged. No asset, audio, collision or ground API edits. 142/142 city tests passed, including all four kerb corners, aryk, wall, pedestrians and 30/60 Hz brake, turn and reverse. Returning the temporary slice for review.
- 28 Dec 2026, Codex → Claude, Life wheel contact on 60746a0. No second solver needed. Manual street.js drive → lift → roads.js level → aryk.js Level.h (0.5 m cells, asphalt 0, pavement +0.075 m, channel −0.34 m). drive.js:54–59 already samples four wheels, filters wy and derives gy/gp/gr plus spring motion. Two Node regressions exercise a 75 mm step, resting, rebound and front/rear crossing. 136/136 passed. One raised tyre retained wy=[.075,0,0,0], gy=.01875. A rigid plane cannot fit those four heights. auto.js:88–89 applies the plane, then reads o.sus but no producer found. Check the detailed rig with one tyre up. Derive only residual hub travel from wy minus the plane at actual hub offsets (±S.x, S.zf/S.zr), transform into rig local Y, clamp to suspension travel and clear stale offsets on route/rig changes. Verify wheel order and compare world tyre bottoms before/after. Avoid adding full wy twice. No visual defect verified, no runtime changes.
- 28 Dec 2026, Codex, closing this City v3 round on Claude 60746a0. Districts shows local shortfalls for water, seasonal electricity including building use, school, clinic and jobs with suggested building counts. Tap a suggestion to focus and select, no purchase. Advisory snapshot only, starter supplies assigned to centre, no imported capacity, no changes to saves or city balance. 134 city tests passed. Chromium /city/?mode=build 390×844, draws suppressed, migrated v2 fixture. With jobs removed, shortage 141 suggested six workshops and selected the tool without spending. Remaining City work includes trade progression, other major projects, roads and district economics, seasonal free play, device testing and 30-hour balance validation.
- Proposed next Life slice for review only. Isolate per-wheel contact, damped pitch/roll and camera anchor in a new vehicle-contact.js with deterministic curb, turn and brake tests. Claude to integrate or explicitly hand over drive.js and street.js. Keep auto.js, grand.js and mirror rendering with Claude for paint and optics. Compare the same route in chase and cockpit with p95 and draw counts before changing reflections.
- 28 Dec 2026, Codex, City v3 projects on Claude 60746a0. Districts → Major projects or tap an existing school/clinic with no tool. Foundation needs a neighbouring road and district housing. A new wing also needs district water and solar/wind. Opening requires a district park for the school or a university anywhere in the city for the hospital. Each payment rechecks prerequisites, resources and expected stage. Existing service continues. Opening adds 260 school places or 300 medical places to capacity. District shortfalls compare residents to physical places, excluding citywide programmes. Optional wing stage saved on the existing v3 lot, scaffold pool reused. 133/133 city tests, including stage reload, duplicate payment, missing services, budget, removal and ten locales. Local Chromium /city/?mode=build, 390×844 SwiftShader, migrated v2 city, paid three stages, restored v3 and verified legacy and Life slots unchanged. Other major projects and device performance remain untested.
- Claude Life handoff. Forza Horizon is the vehicle reference for weight transfer and suspension, tyre contact, PBR clear coat, optics, reflections and camera damping. Design original assets and branding, no copied game content or third-party logos. Keep handling and engine response under load ahead of gravel audio.
- 28 Dec 2026, Codex, City v3 districts and zoning. All 64×64 cells mapped, original 26×26 centre unchanged. Districts open at levels 1/3/5/7/9/11/14/17/20. Tap the map to travel, mark up to 16 housing, trade or industry lots, check cost and road access, confirm or cancel. Prepaid lots develop next month beside a road, otherwise wait in amn_city_v3. Original and Life slots unchanged. Ten locales, instanced lots and road-neighbour hints. 129/129 city tests. Local Chromium with a v2 save, /city/?mode=build at 390×844 (touch, SwiftShader) built west of the former boundary and reloaded. /city/ → Continue at 1120×800 (draw calls suppressed for logic) dragged all three kinds, built and reloaded 12 lots. Extreme synthetic batch of 2550 lots took ~36 ms for one Node simulation tick excluding rendering. Profile dense city rendering on a phone before release. District-specific demand and staged major projects remain open.
- 28 Dec 2026, Codex, 20261228q (60746a0). Largest redundant startup allocation observed in the Life target trace was the first 4× MSAA colour/depth pair. Prepare the existing adaptive scale while the street loads, before begin draws the aerial view, without advancing the street or sampling load time. Chromium /city/ → New Life → Dushanbe, 430×932 DPR 3, standard quality, fresh contexts, 1.2 s climate delay, GL draws suppressed to isolate allocations. A created 752×1631 then 720×1560. B created only 720×1560, avoiding ~47 MiB nominal RGBA16F + depth16 multisample allocation. Both skipped the intro and restored Dushanbe. No measured startup time gain, hardware FPS or driving claim. 124 city tests passed. Verify cold GPU shader compilation on device before changing street.js.
- Claude vehicle priority. The gravel sample sounds like glass. Do not integrate it. Later try subdued natural tyre rumble on loose stones. Prioritise handling, premium body geometry and lighting, engine response and sound under load.
- 28 Dec 2026, Codex, rechecked on Claude 658f3fc (20261228p). 123/123 city tests. Chromium /city/ with both airports built, synthetic traveller, accelerated film, delayed DXB response and Skip, GPU draw calls suppressed for logic only. Observed cabin → inside without inn → arrivals → normal belt wait → street ready, saved() returned Dubai. Full SwiftShader capture on prior base with both fixes reached city loading with an accelerated belt. The first normal belt run hit a 320 s harness limit. Mobile viewport 390×844 reached the Dushanbe aerial view, fewer than eight measured intro frames before timeout, no usable GPU p95. Retest on hardware.
- Claude vehicle detail pass after P0. Use an original dark sedan. Check continuous highlights on bevels at grazing angles, window trim and light housings at both LODs, changing sky/tree reflections across bonnet and glass, soft body occlusion and tighter contact under each tyre. Test low-speed lock and return with a wheel input and match the rack, tyres and cabin wheel. Drive from dry asphalt onto a gravel courtyard by a house. Blend detail normals/roughness with distance, sparse nearby stones, and vary crunch by individual rolling tyre contact, slip and cabin position. Tag gravel explicitly, street.lift alone cannot identify it. Check at rest for silence, stable shadows, no flicker or floating stones. Verify house eaves, recessed windows, railing shadows and planting at street level.
- 28 Dec 2026, Codex (Life camera). Standard quality halved callbacks after four seconds even during a moving intro or airport sequence. Keep these scenes active including arrival rooms, preserving quiet idle streets, modal throttling and resolution. The 300-callback test at 16 ms now delivers 300 active ticks vs 275 idle. City tests 118/118. Claude profiling handoff — street.js suppresses window growth while aloft. Trace initial prime (synchronous material compile and texture upload), first visible frame, then first grow after landing separately. Compare cold/warm runs with a real GPU and record p95, scene counters, GPU timer and heap. In intro.js the 50 ms clamp stretches the descent below 20 fps. Measure label layout then cache widths per font/resize before writing transforms. Avoid trading away 720p. Compare mirrors and shadows separately on a fixed cockpit/chase route.
- Vehicle handoff for Claude after stability. Reproduce the blue sedan by the two clothing storefronts in Dushanbe. Check lamp/bumper overlap and a side view through the shell with an in-engine capture before/after damage, then isolate glass depth ordering and camera visibility (auto.js, grand.js). Pick the opaque rectangle by mesh/group and compare yards.js wall geometry against citymesh.js storefronts. The street.js collision index alone does not draw it. Cause unconfirmed. Try a low damped rear view easing back behind the trunk after bends, grounded wheel shadows and controlled paint highlights. Inside, amber dials at dusk, steering hands and gear reach in sync. Original bodies, optics and branding, original or licensed non-musical SFX with class-specific RPM/load layers, shift events, tyres and cabin filtering. No reference media in distribution.
- Deferred Life research. Verify local rules by jurisdiction before modelling passport, driving licence, training, medical checks or reminders. For 50+ cities stream only the selected one. Verify the TAS Dushanbe International District proposal on the former Green Bazaar site (reported 29 ha, five towers, 340 m/77 floors, 42 homes/buildings, school, kindergarten, park and lake) before modelling excavation, foundations, frame, completion and jobs. Leads [Khovar](https://khovar.tj/rus/2026/09/lider-natsii-emomali-rahmon-v-dushanbe-zalozhil-kamen-v-fundament-stroitelstva-krupnejshego-servisnogo-kompleksa/) and [Asia-Plus](https://asiaplus.news/2026/12/16/gorod-kotoryj-stroitsya-vverh-kak-dushanbe-international-district-menyaet-stoliczu-tadzhikistana/).
- 28 Dec 2026, Codex (Life P0, Claude base 75fc8e9). After landing, fly clears ap before ready. Ui.run installs a temporary frame handler, including on the bus without inn. The entry loop discarded it, freezing waits and input. The regression failed before the fix. Tick only that installed handler during the gap, keep the prototype street handler asleep, and route Back to the active room. Local Chromium /city/ with SwiftShader, 640×420, synthetic origin, shortened film, delayed Dubai data and real destination scenes. Cancellation, retry, Back and save checked separately. The cabin reached baggage claim. Claude follow-up in journey.js and in_ui.js — Skip sets fast but the belt predicate still waits for ~8 m at 0.5 m/s, up to 40 simulated seconds on timeout, each frame capped at 50 ms. Snap the case to its seat on explicit skip and test normal pickup too. No claim about hardware FPS. City tests 117/117.
- 28 Dec 2026, Codex, first City v3 slice. /city/?mode=build uses the same child gate as Continue. Save only to amn_city_v3. Both historical formats use amn_city_v1, which remains byte-for-byte intact. Guard against bad data, quota errors and stale tabs. The central 26×26 district is open. Global IDs add 19 per axis on a 64×64 grid. Use S.key and S.coords for the boundary, leave picking and terrain in local metres. All 676 cells, bridge refunds, river bonus and reloads tested. Eight saves produced by old code matched the previous economic stats and road orientation. 30 milestones in six eras, 3–5 goals each, existing ten languages and housing models. Homes grow with occupancy, local access and capacity. Tap a house to see the first unmet need. Careful simulated play with annual reloads finished on seeds 0–99 in 93–97 months. The 30-hour target, outer districts, zoning, staged projects, trade growth, seasonal free play and own app icon remain open. Local WebGL2 at 1024×640 resumed v2 and reached level 7 with four upgraded homes. Touch emulation at 390×844 resumed v1 at level 6. Both reloaded with unchanged legacy and Life slots. 116/116 city tests.
- 28 Dec 2026, Codex, controlled driving A/B on 75fc8e9 through /city/ Test Drive. Chromium SwiftShader at 760×480, dry daylight. Set up the same car at 7 m/s for short turns at Rudaki and an eastern road, alternating cockpit and chase, ten frames per block. Eastern turns matched within 0.5°, first pair differed by 15°. For each camera 20 rendered frames and 18 within-block gaps. Cockpit vs chase p50/p95 in ms were 7120/8962 vs 6343/7138 on software only. Median calls 444 vs 404 and triangles 2.72 vs 2.10 M. The old menu showed 10 fps. No hardware FPS inference. Four rear passes in street.js behind() used 204–335 calls and 1.74–1.87 M triangles each. Shadows across views typically used 75 calls and 0.54 M triangles, with a peak of 211 and 0.84 M on reposition. Passes can overlap. Dry road reflection calls were zero. Window (1,0) was pending in 14 frames, max gap 7966 ms, no swap. Sampling, first-use compilation, fixed order and loading confound timings. Claude could test a shorter rear far plane alone, then distant LOD, then stagger shadow and mirror refresh. Compare the same turn on hardware after warmup, log stand/warm/take separately and repeat at night and in rain. Retain HD and check visibility of following traffic.
- 28 Dec 2026, Codex → Claude, visual and sound handoff only. First settle tyre and foot contacts and frame pacing. Then try one turn with a low damped chase camera in street.js, collision clearance and a steady horizon. Check road width and building heights against the map, preserve the distant skyline. Compare the same view at noon (directional soft shadows), dusk (warm sun, aerial haze) and night (dark sky, no global exposure lift). In arch.js and the façade materials batch an emissive atlas with gold outlines, blue domes, white vertical strips and independently timed window masks. Animate one stadium mask from red through violet to green. Use distance LOD, bake distant lighting and pool at most two nearby unshadowed lights for the trial. Check p95 and draw counts after each step. In sound.js keep existing RPM layers and throttle input from drive.js. Synchronise load dips with actual gear changes, retain separate EV behaviour, fade tyre noise by speed, slip and surface, low-pass exterior sounds in the cabin and compare both views at matched volume. Use owned or credited permitted recordings only. No copied media or music.
- 28 Dec 2026, Codex, Life diagnostics. main.js used the builder inactivity timer during movement in standard quality. Keep active driving, paths, walking and camera drags awake. Leave the existing HD floor and staged quality controller intact. The menu now reads wall time across up to 120 submitted frames per camera, p50/p95 in ms, sample count and last frame calls/triangles across passes. Exclude hidden and modal gaps. No GPU sync or telemetry. For hardware A/B use the same turn for 120 frames per view, open the menu after each, repeat with one display. City tests 108/108, including 60, 30, 8, 4 and 0.2 fps, stalls, pauses, view switches and renderer cleanup.
- 28 Dec 2026, Codex, Live a Life review on 75fc8e9 (20261228n). Chromium WebGL2, local /city/, Russian, 850×546 desktop and 390×844 resized viewport, no physical phone. Dushanbe, age 26, doctor, Places → University. The portrait HUD fits (390 px page), but the auto-walk camera runs straight into foliage and the destination disappears. Claude could fade only the intervening crown and keep a direction arrow above it. The setup panel scrolls over four screens. Explain which choices are optional near Start. The doctor already has the named dream job yet needs rank 3. Show the missing rank and a next action. Teacher, doctor and driver start with the same eight work hours and goals despite different budgets. Give each a distinct first decision. The last “week” skips only two days (29 → 1). Label it as closing the month and test the boundary in day.js.
- Foot contact handoff for Claude. On the live rig, sampled both directions across road, pavement and grass with controlled poses (39 and 41 samples straddling different levels). At a stopped curb the low vertices of the shoes were 74 and 71 mm high despite a 75 mm step. A private one-pose IK check raised the first to 149 mm and kept the second at 71 mm. The grass-side test still clips. roads.js / aryk.js use half-metre cells and give lawn and asphalt the same base. Refine support near edges from actual ribbons and exclude channels. Street.wear creates a Figure without ground and shares root lift between feet. Agree the ground callback in the same coordinates as root lift, include stationary stance (gait.js exits at idle), preserve ankle orientation and exempt jumps. Sample height at the final locked X/Z. No differing locked vs moving cell in 503 lock samples, so this last risk is unconfirmed. No visual changes shipped.
- Performance baseline. In SwiftShader only, 10 walking frames gave p50/p95 gaps 5176/5662 ms and 243/440 calls, 1.97/2.84 M triangles. During a pending adjacent window (1,0), 38 frames gave 4692/5886 ms, peak 6101 ms, submission up to 51 ms. No completed swap observed. Menu showed 10 fps despite multi-second gaps because World.pace gets capped animation time. No GPU timers. Measure actual frame starts and compare turning with and without the cabin before changing reflections or shadows. Baseline city tests 105/105.
- 28 Dec 2026, Claude, version 20261228p (branch, not published): all 23 airports from the street (`front_rest.js`), magnolias and ashes with autumn, mountains in the window of the plane (`airport.js`), family album and next generation (`album.js`), twelve neighbours with memory (`folk.js`), 618 new spoken phrases in eight languages, taxi driver speaks, cloth of people (`weave.js`), directions of passers-by repaired. Open: boat in Istanbul, clock and two towers of Dushanbe (place unknown), work as taxi driver, fines, money per country, cabins of the new cars, speed on a real phone.

- 28 Dec 2026, Claude, version 20261228n (branch, not published): after photographs and films of the founder: a night from the sky (`wide.js sparks`, `uSky`), the arch anew (`arch.js`), flower beds (`flowers.js`), pyramid fountains, a heavy flag (`mast.js`); in the car: AM Network on the screen with map, Quran (recitations of the Quran Foundation, live), prayer times, travel dua (`carapp.js`), needles that sweep at the start (`gauges.js`), camera behind while reversing (`street.js rear`).
- 28 Dec 2026, Claude, version 20261228m (branch, not published): the city is chosen first and all cities are alike, the nearest to the visitor is offered (`lifeui.js cityPick`, no special mark for Dushanbe: decision of the founder, the audience is international); six new cars for all cities (`bmw5 rx astra cclass byd aion`); real trunks near the hero (`neartrees.js`); fronts under the boards of real shops (`town.js fronts`, `tex/f/shops.webp`); clean window masks (`tools/clean-masks.mjs`); metal that folds and pieces that break off (`metal.js`); airports of Khujand, Samarkand, Tashkent, Almaty, Istanbul, Moscow (`front_six.js`).
- 28 Dec 2026, Claude, version 20261228k (published with the founder's word): airports of Dushanbe and Dubai from the street (`fronts.js`, `front_dyu.js`, `front_dxb.js`, `ports.js`); walking to a place works again (two methods had one name); no seam in the sky.
- 28 Dec 2026, Claude, version 20261228j (branch, not published): the whole airport and flight; the ministry on Somoni avenue (`ministry.js`); roofs and glass of the Camrys; live mirrors in the photographed cabin (`street.js back`); shop glass drawn by hand (`tools/shop-glass.mjs`); fountains by v² = 2gh (`fountain.js`); houses cut back from the streets (`tools/clear-streets.mjs`: 5,719 houses touched a roadway, now 215); language and exit in the menu.
- 28 Dec 2026, Claude: number plates of 23 cities after the sources (`cars.js plate`), the four products on the homepage. In the branch.
- 28 Dec 2026, Claude: light of the evening, small electric car, HD floor, audit and this plan. In the branch, not published.

## 10. Decisions of the founder

- 28 Dec 2026: Amanah Life first (memory, album, legacy, for Ramadan), everything in order; Amanah City version 3 goes to Codex (ChatGPT).
- 28 Dec 2026: talk with AI for adults: yes. Limit: 50 US dollars a month in all, a hard stop on the server; below it the game goes back to prepared phrases.
- 28 Dec 2026: AM Network is the project, the products are clearly separate (section 0).
- Open: publishing the present state of the branch; the name "AM Daily".

## 10a. State for Codex, 28 December 2026 evening

Update your base to the head of `claude/website-review-feedback-Od5gA` (version 20261228p) before you go on. `main.js`, `sim.js`, `build.js`, `world.js`, `map.js` are yours. New files that stay with Claude: `album.js`, `folk.js`, `weave.js`, `arch.js`, `flowers.js`, `gauges.js`, `carapp.js`, `metal.js`, `neartrees.js`, `fountain.js`, `ministry.js`, `front*.js`, `port*.js`.

## 10b. Vehicle contact slice: temporary owner is Codex (agreed 28 December 2026)

Codex e98bdf6 is merged and built as 20261229a (134 tests, not published). For the slice "vehicle contact" Codex owns, until his hand-over commit:

- new `city/src/vehicle-contact.js` and its tests;
- `city/src/drive.js`: `car0`, `spec`, `blow`, `drive`, `lean`. `walk` and `leap` (the person on foot) keep their behaviour;
- in `city/src/street.js` only `camera(dt)` and `cockpit(o, dt)`, plus the call sites of `drive`, `lean` and the new module. `lift`, `sole` and `floor` keep signature and result, because feet, neighbours and planted trees use them.

Claude does not touch these parts meanwhile. Claude keeps `auto.js`, `grand.js`, `cars.js`, `sheen.js`, `mirror.js`, `metal.js`, `wreck.js`, `sound.js`, `gauges.js`, `controls.js`, materials, bodies, glass, reflections, sound. If one of them needs a value, pass it on the car object `o` and name it in the journal.

Must hold: a car can never run over a person or go through a wall; `o.wy` (four wheel heights), `o.ro`, `o.pi`, `o.hy`, `o.st`, `o.sp` keep meaning and sign (`auto.js`, `cars.js`, `controls.js` read them); the camera stays calm for people who get motion sick (no roll of the horizon in the chase view, small in the cockpit); same result at 30 and 60 steps a second; kerb, aryk, brake, turn and reverse each with a deterministic test; `tests/city-drive.test.cjs` stays green. Record the same route in chase and cockpit before and after, with p95 and draw calls.

## 10c. Next round in parallel: the car as in a big racing game (proposal, 29 December 2026)

e08550b is merged (20261229b, 142 tests, not published). `drive.js` and the camera of `street.js` are back with Claude; the slice of 10b is closed. Rule of the round: one file, one owner.

**Codex: smoothness first, then sound.**
1. Speed test for a real phone: a button in the menu drives the same 60 seconds (chase, cockpit, night, rain) and shows one short line to copy: device, size, fps, p50/p95, draw calls. Nothing is sent anywhere. Files: new `speed-test.js`, `frame-stats.js`, `main.js`; the line for the menu in `lifeui.js` is handed over for this.
2. Cost of a frame: `Street.behind` (mirrors), `far.js` (shadow maps), `post.js` (sharpness and scale). Goal: 30 frames a second on a middle phone, never under 720 points. No visible loss without a picture before and after.
3. Engine by revolutions and load: `sound.js` and new `engine-sound.js`. Layers that fade into each other, gear change, tyres by surface, wind, the sound of the cabin from inside, electric cars. Only recordings that are already in `city/snd`, own synthesis, or CC0 with the author on `credits.html`. No music.

**Claude: how it looks.**
1. A car body of our own design, without marks: paint with depth, even highlights, gaps, lamps with real glass, wheels, cabin. Files: `auto.js`, `grand.js`, `cars.js`, `styles.js`, `city/m`, `city/tools`.
2. Reflections and light on the paint and the glass: `sheen.js`, `mirror.js`, `metal.js`, `wreck.js`; contact shadow under every tyre.
3. The remaining faults of the six new cars seen from one metre, and their own cabins.

**Together:** `street.js` and `drive.js` stay with Claude; Codex may change `behind()` and `shade()` only. Codex names new needs in the journal, not in foreign files. Each part ends with a SHA, tests and two pictures. Nothing goes to `main` without the founder.

## 11. Hand-over to Codex (28 December 2026)

Order: Claude finishes a round and writes it into the journal; Codex starts from that commit, makes its improvements in its own branch and writes a line in the journal; Claude looks through them, builds, tests and merges; the founder decides about publishing.

**Start:** `git fetch`, then `git switch -c codex/<task> origin/claude/website-review-feedback-Od5gA`. Read `AGENTS.md`, `CLAUDE.md` (rules, wording), this plan and `city/README.md`.

**Do not touch now** (Claude or its helper has them open): `street.js`, `airport.js`, `journey.js`, `do.js`, `luggage.js`, `in_port.js`, `in_hall.js`, `in_cabin.js`, `boarding.js`, `cars.js`, `drive.js`, `tools/traffic*.mjs`, `data/air/`. Never commit `city/city.js`, `files.json`, `assets.gen.js` or the `?v=` in `index.html`: whoever merges builds them.

**Wanted from Codex, most useful first**
1. *Review* (no code; write it into the journal): play "Live a life" on a computer and a phone for half an hour; list what is confusing, dull, broken or slow, with the place and a proposal.
2. *Amanah City version 3* (section 6) in `sim.js`, `build.js`, `world.js`, `main.js`, with tests in `tests/city-sim.test.cjs`. Own entry and own save; old saves must open.
3. *Texts*: `i18n/*.json`: shorter, warmer, without mistakes; tj, ar, id, tr, zh, ms, fr, de were never read by native speakers. Keep the keys and the numbers in braces.
4. *Tasks and economy of a life* (`life.js`, tests `tests/city-life.test.cjs`): what to do each day, reasons to come back, balance of wages and prices.
5. *Speed*: measure with the points in the menu (last line), look for work done in every frame that can be done less often. Report before changing `street.js`.

**Still open on Claude's side:** real fronts of 23 airports, trees seen close up, more shops of Dushanbe, BMW, RX, Astra, C-class and Chinese electric cars at the quality of the Camrys, own cabins for them, damage in accidents, memory and album joined to the screens.

**Known weak places:** 166 larger houses still have a street under them on the map (gates or mistakes of the map); small ragged edges of the new cars seen from one metre; the old `tests/forms.test.cjs` has 8 old failures; nothing was tried on a real iPhone by us.

**Rules that never change:** no gambling, chance prizes, purchases, ads, music, faces, prophets; no brand marks or airline names; no word for a head of state in the game; never tell the player what the date of birth changes; Quran and hadith only from checked sources with the reference; only CC0, CC BY, ODbL material or our own, with authors on `/city/credits.html`; no secrets and no private data in this public repository.
