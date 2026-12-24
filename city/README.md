# Amanah City

A 3D city-building game about Zakat (like SimCity), its own installable web app at `/city/` (own manifest and icon),
part of AM Network. Source: `src/` — `land.js` (valley maths), `sim.js` (rules, pure data, tested by
`tests/city-sim.test.cjs`), `build.js` (the 14 building models, trees, cars), `mats.js` (materials), `world.js`
(sky, light, terrain, roads, camera), `main.js` (screens, touch, saving). Texts: `i18n/<lang>.json`, 10 languages.

Build after any change in `src/`: `npm i three@0.187.0 esbuild@0.25.0` in a folder outside the repo, then
`sh city/build.sh <that folder> <version>` — it writes `city.js` and bumps `?v=` in `index.html`.

Rules of the game (keep): no ads, purchases, random prizes, music, people's faces or prophets; Zakat goes only to people,
buildings come from the budget and waqf; the loan has no interest; the game pauses at prayer time (times saved by /today/)
and suggests a break after 30 minutes; everything is saved only on the device (`amn_city_v1`).

Credits: three.js r187 (MIT). Textures from Poly Haven (CC0). Water normal map from the three.js examples (MIT).
