# Amanah City

A 3D city-building game about Zakat (like SimCity), its own installable web app at `/city/` (own manifest and icon),
part of AM Network. Source: `src/` — `land.js` (valley maths), `sim.js` (rules, pure data, tested by
`tests/city-sim.test.cjs`), `build.js` (21 building models, trees, cars, turbines, boats), `mats.js` (one shader for
plain colours, snow, autumn, wet roads), `world.js` (sky, light, terrain, roads, weather, smoke, camera), `map.js` (the
country as a relief model and the world as a globe, both invented), `main.js` (screens, touch, saving). Texts: `i18n/<lang>.json`, 10 languages.

Build after any change in `src/`: `npm i three@0.187.0 esbuild@0.25.0` in a folder outside the repo, then
`sh city/build.sh <that folder> <version>` — it writes `city.js` and bumps `?v=` in `index.html`.

**Six levels** (`TASK` in `sim.js`): settlement, village, town, city (first elections), country (five regions), world (six
invented countries). A level is finished by tasks, not by population, and opens new buildings. Economy: budget, building
materials, food, goods, power, a city service fee and three programmes, 24-month chart. Elections: two promises are
measured on election day. Decisions `E1`–`E12` come about twice a year. Saves of the first version open (`load`).

**Offline / app:** the page keeps every file it needs in the `amn-game-v1` cache (`files.json`, written by `build.sh`;
`sw.js` never deletes that cache), so the game opens without a network, also inside the native app (`app/`, which loads the
site). The Back button closes a window, then the map, then the game.

Rules of the game (keep): no ads, purchases, random prizes, music, people's faces or prophets; Zakat goes only to people,
buildings come from the budget and waqf; the loan has no interest; the game pauses at prayer time (times saved by /today/)
and suggests a break after 30 minutes; everything is saved only on the device (`amn_city_v1`).

Credits: three.js r187 (MIT). Textures from Poly Haven (CC0). Water normal map from the three.js examples (MIT).
