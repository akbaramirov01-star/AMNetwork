# Amanah City

Two 3D games in one installable web app at `/city/` (own manifest and icon), part of AM Network: **Build a country**
(like SimCity, about Zakat) and **Live a life** (one person from the kindergarten to old age in a real city).

## Build a country

Source: `src/` — `land.js` (valley maths), `sim.js` (rules, pure data, tested by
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

## Live a life

`life.js` — all rules, pure and tested (`tests/city-life.test.cjs`): age 4–60 at the start, school, study, 16 professions,
own business, marriage, children, public office, Zakat, the last page (Sahih Muslim 1631 from
HadeethEnc.com) and the next generation. One month is nine seconds; three things to do a month. **No interest anywhere**
(tested): savings do not grow, a loan is returned exactly, instalments have one price known from the start, profit comes
only from a shared business that can also lose. No theft, crime, bribes or gambling as a way to win. A save changed by
hand is cleaned by `load`.

`lifeui.js` — screens. `street.js` — the walkable city (body, bicycle, car, camera, sky, weather, people, traffic).
`citymesh.js` — houses from the map, `roads.js` — streets, parks, lamps, `actors.js` — vehicles, people, trees.
`osm.js` — turns OpenStreetMap answers into a small file; used by the page (any city found by the player) and by
`tools/fetch-city.mjs` (the 23 ready cities in `data/`). `styles.js` — what is typical for each city: facades, trees, cars,
taxi and bus colours; the facts and their sources are in `tools/typical-cities.json`.

`airport.js` — the airport of every city in 3D from the real layout (`data/air/<id>.json`, made by
`tools/fetch-airport.mjs`): runways with their numbers and markings, taxiways, aprons, stands, terminals with the real
name. Planes wear the colours of the flag and the name of the country. A flight is a film of about 35 seconds (stand,
take-off, clouds, landing) with Quran 43:13–14 live from Quran.com; it can be skipped.

Every picture, model and map is addressed with the hash of its content (`asset.js`, written by `build.sh`), so a changed
file is always fetched again and an opened city stays on the device (`sw.js` puts `/city/` files into `amn-game-v1`).

Map data: © OpenStreetMap contributors, Open Database Licence (ODbL) 1.0; the files in `data/` are derived from it and are
offered under the same licence. City search: Nominatim, live maps: Overpass API (only after the player presses the button;
only the name of the city is sent). Airport names: Wikidata (CC0) and the airports' own names; no airlines, no liveries.
National flags: flagcdn.com (public domain). `marks.js`: old monuments built by formula where the map is too rough
(Eiffel Tower, the dome of the Palace of Nations in Dushanbe). Vehicles have no brands. Models, facades and pictures were generated with Higgsfield for AM Network (`tools/*.mjs` show how
they were cut and compressed); people have no faces. Sacred places are never a
playground: the search refuses Makkah, Madinah and al-Aqsa (`HOLY` in `styles.js`), and mosques cannot be changed in the
creative mode. A found city flies only its own country's flag, or none.

## Rooms one can walk in

`indoors.js` is the door to them; every function returns a promise that ends when the person leaves, and puts the page
back exactly as it was (frames, tone mapping, HUD, Back button):

- `home(life, { things })`: the living room with the family. The room follows the country and `s.home` (Central Asia:
  carpet, kurpacha, dastarkhan; elsewhere sofas), the family follows the save. Gives `{ sat: true }` if one sat down.
  Every country has its own table (`table.js`, 17 of them: plov and piala, samovar and borscht, tulip glass and simit,
  dallah and dates, lamian, miso...), everything halal.
- `mosque(life, { now, name, friday })`: a prayer hall typical for the country (seven styles, no real mosque). Shoes stay at
  the door. `now`: a prayer in the congregation begins, `name`: its name on the screen, `friday`: first the sermon. Women
  have their own hall. Gives `{ read: true }` (open the Quran page), `{ prayed: true, friday }` or `{}`; both can come together.
- `clinic(life, { can, price, meds, medsPrice, why })`: hall, room of the doctor, pharmacy. The doctor listens with the
  stethoscope; if `can`, the player may accept the treatment (`price` is only shown on the button). `meds: false`: medicine
  cannot be bought, `why` is said at the window. Gives `{ healed: true }`, `{ meds: true }`, both or `{}`. No money is touched.
- `shop(life)`: a covered market with a glass roof (`in_market.js`, seven styles): fruit, dried fruit, spices, bread, vegetables,
  melons, a tea house, a shop. Sellers greet, one may taste. Gives `{ lunch: true }` (has eaten in the tea house),
  `{ open: 'shop' }` (the caller opens the window with things to buy) or `{}`.
- `gym(life)`: machines, weights before a mirror, a small pitch. Gives `{ act: 'gym' }` (from 14), `{ act: 'team' }` (football with
  friends) or `{}`. `pool(life, { lesson })`: three lanes; `{ act: 'pool' }`, `{ act: 'swimles' }` (with the coach; offered under
  16 or if `lesson` is true) or `{}`. Men and women have their own hours, so everybody inside is of the sex of the hero. Clothes
  are decent: men shirt and long shorts, women covered (`wardrobe.js`: `sport`, `sportf`, `swim`, `swimf`).
- `classroom(life, { uni, lesson, exam })` (also exported as `class`): school, or from 18 / with `uni` a seminar room. The teacher
  writes on the board (`in_class.js`: every sign is a few lines, the chalk line grows under the hand), at school the hero raises
  a hand and answers. Gives `{ act: 'lesson' }`, `{ act: 'lecture' }`, `{ act: 'exam' }` (sits at the desk, the caller opens the
  test) or `{}`. `lesson: false` / `exam: false` hide a button.
- `office(life, { job, can })`: the work place by profession (`plans.js` PLACE): office desk (most), clinic (doctor, nurse), class
  (teacher), counter of the market (seller, farmer), gym (athlete, footballer, coach), workshop (carpenter), kitchen (cook);
  the last three rooms are in `in_work.js`. Gives `{ act: 'shift' }` when the work is done, or `{}`.
  `can: false`: today's work is done already, one may only walk round and talk.
- `airport(life)`: the hall. Gives `{ to, from, km, price, seat, place }` with a ticket through the gate, `{ pilot: true }`
  through the pilots' door, `{}` back to the street. It never touches the money: the caller takes the price.
- `flight(life, { from, to, place, ap })`: the bus, the stairs, the cabin, the seat by the window; `back: true` is the way
  out after landing. Gives `{ ap }`, the field of the airport, still alive for the film of the flight.

How it is made: `plan.js` floor plans, walking (A*, sliding along things, half a metre between people), stairs, the road of
the bus on concrete only; `inside.js` the room itself, camera, walking, sitting; `bake.js` soft light counted once in the
browser (sky, bounce, lamps), so day and night need no new files; `furniture.js` things by formula; `bodies.js` sitting,
greeting; `in_home.js`, `in_hall.js`, `in_cabin.js`, `in_mosque.js`, `in_clinic.js`, `in_market.js`,
`in_sport.js`, `in_class.js`, `in_work.js` the rooms; `visit.js` what every visit to a public room
has in common, `rooms.js` what happens there; `boarding.js` the way over the field;
`in_ui.js` the overlay `#ins` with its own style. Texts: `i18n/add-inside.json` (keys `in_...`) ; keys `rm_...` are in the language
files, new ones wait in `i18n/add-rooms.json` until they are merged. Tests: `tests/city-inside.test.cjs`.

Hands: the bodies have no fingers, so whoever sits gets real hands (`hand.js` joints and vessels as numbers, `hands.js` skin and
the way of a cup from the table to the mouth, `m/hand.bin`, `grips.js`). `tools/hands.mjs` makes the skin and finds how each
vessel is held: the fingertips touch it, nothing goes into it. Eating and drinking with the right hand.

Things: `hold.js` lets anybody reach for a thing, carry it and give it to somebody else (`Hold`), or leads a hand through a movement
(`Lead`: dumbbells, a swimming board).

Goods: `goods.js` heaps photographs from above with real relief (`tex/in/g_*`, 36 kinds, cut by `tools/goods.mjs` from pictures made
for AM Network); all goods of one market lie on one picture and are drawn at once. Prices are numbers without a currency.

The mosque: `ornament.js` draws stars, plants, tiles and carpets by formula, without any writing; `wardrobe.js` sews robes, caps
and socks onto the bodies; `postures.js` and `pray.js` are the movements of the prayer. People are seen from behind and from
far, no sound, nobody recites, no points for worship; in the hall of the women the camera looks up while they bow. The Quran
is there to be read, never as decoration. People greet and do not embrace.

Furniture (`m/in_*.glb`) and the wood and stone pictures in `tex/in`: Poly Haven (CC0), made small by `tools/inside.mjs` and
`tools/inside-tex.mjs`; carpets, fabrics, window views, the airliner seats and the dishes (`tex/in/d_*`, made small by `tools/food.mjs`) were generated
for AM Network.

## Both

Rules of the game (keep): no ads, purchases, random prizes, music, people's faces or prophets; Zakat goes only to people,
buildings come from the budget and waqf; the loan has no interest; the game pauses at prayer time (times saved by /today/)
and suggests a break after 30 minutes; everything is saved only on the device (`amn_city_v1`, `amn_life_v1`, `amn_life_edit_v1`).

Credits: three.js r187 (MIT). Textures from Poly Haven (CC0). Water normal map from the three.js examples (MIT).

## Version 14: the airport, done by hand (28 Dec 2026)

- **The way** (`journey.js`, things in the hand `luggage.js`, movement of the finger `do.js`, halls `in_hall.js` + `in_port.js`): machine at the
  entrance, tickets, scales, boarding pass, passport, customs, tray and frame, waiting hall, gate; after the landing belt, stairs, bus, passport,
  own suitcase, exit. Every part can be skipped; the ticket is paid only when the bus leaves. The dua stays until the traveller goes on.
- **The fronts** (`fronts.js` = parts and one material, `ports.js` = which terminal stands where, `front_*.js` = one airport each): outlines from
  OpenStreetMap/Overture, shapes and colours after photographs that were only looked at. Test `city-ports`.

| Airport | Follows the real building | Guessed |
|---|---|---|
| Dushanbe DYU | places and outlines of all five houses; the ribbed grey shell with the mouth of red glass, slanted struts and net of diamonds; canopy; older house with dark bays, blue corners, swinging canopy, eight-sided tower, letters in Tajik and English; stone house with columns; hourglass tower; garden with hedges and conifers, car park, road | number of doors, exact heights (map: 11 m and 33 m), the sign "Terminal 1" on the canopy, side windows, back walls, bollards, trolleys, taxi row, details of the stone houses |

| Dubai DXB, Terminal 1 | place, outline and length of the front (650 m), roads, car parks, line and station of the metro (OpenStreetMap); roof of folded white plates that ends in a round silver pipe, dark glass, yellow-black kerb, rows of red trolleys, hanging blue and turquoise signs, sand-coloured taxis with red roofs; the shell of the station with its white ring, viaduct with a red band | number and place of the doors, heights, upper storey with its ribbon of windows, the large letters on the roof, size of the shell, palms between the roads; the airfield behind is not drawn |
| Samarkand SKD | place, outline, width (201 m), roads and garden; two roofs that sweep down, cross in the middle and stand on the ground (the open book), nested ribs before blue glass, name under the arch | that the street side looks like the side towards the field, which the photograph shows; heights, doors, bodies behind |
| Almaty ALA, new terminal | place, outline, road and car park; hall of glass between slanted pillars with standing seams, roof that rises outwards with a soffit like wood, open gallery and white shell beside it, name in Kazakh and English | length of the hall (one is drawn, 38 m), heights, everything further along the front |
| Tashkent TAS, international terminal | place, outline; roof of metal plates that rises over the road, round pillars, dark hall, portals of white steel over the road, trees | number and distance of portals and pillars, their coloured fields, letters on the roof; the covered walks of the car park are left out |
| Istanbul IST, **mostly typical** | place, length of the front (577 m), the roof over the kerb (55 m deep) and the garages from the map; vaults on a net of 36 m and round skylights after a description | shape of the pillars, upper road, facade, letters, heights; the control tower is not drawn |
| Moscow SVO, terminals B and C, **typical** | places, outlines and length of both fronts; the manner of the Russian constructivists after a description | the whole pattern in red, black and white, fins of terminal C, letters on the roof, canopy |
| Khujand LBD, **typical** | places and outlines, park with its paths, road, car park | the whole front: white plates with blue stripes and turquoise glass, portal, canopy, letters |
| Marrakesh RAK: close | place, outline, garden, car park; net of white concrete rhombs as high as the house with arabesque screens, hall of glass in its shade | number and size of the rhombs, the pattern itself, heights, letters |
| Berlin BER: close | place, outline, size of the flat roof (map: 36 m high, here 32), columns far before the glass, regular grid, sand-coloured stone, walnut inside | distance of the columns, upper road, letters; piers behind are plain |
| Paris CDG, Terminal 1: close | the drum of raw concrete, 190 m wide, on its place in the ring of roads, open upper decks; the satellites stand as plain houses | number of storeys, entrance and its roof (the real one is reached by ramps), letters |
| London LHR, Terminal 5: close | place, 390 m front, one arch of roof, leaning glass wall, white steel legs with great joints, bridges to the car park, plane trees | number of legs and bridges, heights, letters |
| New York JFK, terminal of 1962: close in shape | place, outline; wings of white concrete, shell like a beak over the door, forked legs, dark glass; the newer terminal stands behind as a plain house | exact curves of the shells, legs, name over the door; its historic name is an airline's and is not used |
| Kuala Lumpur KUL: close | place, outline; roof of shells on a net of 38 m, white cones as pillars, glass walls, garages, trees | height and curve of the shells, trees, letters |
| Shanghai PVG, Terminal 1: close in shape | place, 410 m front; roof like the wing of a gull, leaning blue glass, white rods under the roof | only the first wing is drawn as such; number of rods; the great station opposite is left out |
| Xi'an XIY, Terminal 5: after descriptions | place, 525 m front; modern white house, eaves and brackets in the manner of Tang halls | the whole roof and its second storey, pillars, letters; houses opposite are plain |
| Doha DOH: typical in detail | place, outline, garages; roofs in waves, blue glass, palms | number and height of the waves, pillars, letters |
| Jakarta CGK, Terminal 3: typical | place, nearly 400 m front, garages; steel roof over glass | curve of the roof, leaning pillars, band with a woven pattern |
| Lahore LHE: typical, in the Mughal manner | place, 316 m front, car park; "Mughal and Spanish features" after a description | brick, arches, portal, pavilions on the roof, letters |
| Cairo CAI, Terminal 3: typical | place, outline of the hall; "lines of dunes and tents" after a description | everything else |
| Tokyo HND, Terminal 3: typical | place, outline, station and halls opposite as plain houses | steps of the front, wooden soffits, canopy, letters |
| Kazan KZN: typical | place, outline, garden, car park | roof, pillars, band of rhombs in the manner of Tatar ornament, letters |
| Sarajevo SJJ: typical | place, outline, car park | lamellas, blue glass, canopy, letters |

The square before a terminal that lies outside the drawn quarter is a window of its own (`data/port/<id>.json`, made by `tools/fetch-port.mjs`,
`portui.js`): one comes there by the edge road of the city or after the landing, and goes back on foot, by car or by taxi behind a short curtain.
Dushanbe needs none, its airport is part of the town. After a landing only the square is built (`Street.first`); the city follows when the hero
leaves it, and only then the places of his life are looked up (`places1`, `fromPort`). The halls behind the glass are computed in the shader (kind 8 in `fronts.js`).

Looked at: builder's project page (vinci-construction-projets.com), Wikimedia Commons, categories "Dushanbe International Airport" and "Dubai International Airport". Samarkand, Almaty, Tashkent: one photograph
each on Wikimedia Commons ("Samarkand airport (SKD - UTSS) 31.05.2022", "Terminal 2 Almaty International Airport") and a press picture of Uzbekistan
Airports. The fifteen after Moscow: OpenStreetMap for every outline, general
knowledge of well-known buildings and descriptions in words; no pictures were opened for them. Istanbul, Moscow: descriptions in words only (architects' and trade pages). Khujand: no description found; a small news picture was seen once.
Wikimedia limits automatic requests: look at its pages by hand, do not fetch them with scripts. The house whose
foundation was laid in October 2026 is not drawn.

## Version 14: seen on a big screen (28 Dec 2026)

- `ministry.js`: the ministry on Somoni avenue after photographs; the map's own block is hidden (`SET … hide`), its walls stay solid.
- `fountain.js`: drops thrown up with v² = 2gh, wind, rings on the water; beyond 58 m the old picture.
- `tools/shop-glass.mjs` draws the glass of the shop fronts (alpha of `tex/f/g_*`); `tools/clear-streets.mjs dushanbe write` cuts houses back from the roadway (run after `cut-town` and `home-widths`).
- `street.js back()`: the look back laid into the mirrors of the photographed cabin; `controls.js lay()`: the map laid into the four corners of its screen.
- `tools/traffic.mjs`: in dense generated meshes triangles between seen ones are kept (they were holes); a roof is always paint.
- Menu: language, start screen, leave the game. `relang()` writes a running life anew.

## Version 13: wheels feel the ground (28 Dec 2026)

- `src/aryk.js`: open water channels (aryks) with little bridges along the quieter streets of Dushanbe (`aryk: 1` in `styles.js`), a map of half metres (`Level`) says
  what is under a wheel or a foot; the pavement is raised behind the kerb. `drive.js` gives every wheel its own height: kerb, channel, lean of the whole car.
- `blow()` in `drive.js`: impulse with masses, point of contact and rubbing; the other car slides and turns (`Street.slide`). The car never leaves the ground.
- Buttons answer to `pointerdown`, so several fingers work at once; the horn sounds while it is held; pedals: high = light foot, low = whole foot. Reverse only after the pedal was let go.
- Far models with 7,000 triangles, the nearest cars of all get the detailed shape (`tools/traffic.mjs`).

## Version 12: walking, more cars (28 Dec 2026)

- `src/gait.js`: the foot that carries the body stands still (slip 0 in the middle, before 0.5 to 1 m/s), stride and pace grow with the speed, the pelvis
  sways over the standing leg, the shoulders turn against it. People further than 20 m keep the plain recording (`easy`). A soft dark spot under everybody.
- `lsuv`, `sedan80`, `duster`: real cars by razor24 and domhathair. The mix per city (`cars` in `styles.js`) follows listings and registrations: Dushanbe and
  Khujand somon.tj (Dec 2026), Istanbul, Tashkent, London, Paris national registers, others new-car sales, which is weaker. No own data: Kazan, Samarkand, Xi'an, Sarajevo.

## Version 11: light of the evening (28 Dec 2026)

- `src/mirror.js`: planar reflections. The street is drawn once more from below the road (half the points, on phones a third and every second
  picture) and laid on asphalt, pavement and paint; smeared on damp ground, sharp in puddles. Dry evening: washed streets, dry day: switched off.
- `src/garland.js`: warm strings of lamps over the big streets and round the trunks beside them, one cloud of points.
- `src/post.js` (`mV`, `air`, `uG`): light of lamps and headlights in the air, shafts of the sun through the trees, blue shadows and gold lights at night.
- `m/r_he.glb`, `m/mini.glb`: a small electric car with its cabin, the first car a hero can buy.
- `cars.js plate()`: number plates per city. Sources: Wikipedia, "Vehicle registration plates of" the country (read 28 Dec 2026); the green plates of electric cars in Dushanbe after the founder's video. Letters and numbers are random. Not confirmed by the pages: Jakarta's electric plate, Xi'an's letter, details of the New York plate.
- `street.js lower()`: a busy phone gets rarer reflections first, then coarser light, then fewer effects.

## Version 10: doors of real houses, real cars everywhere (26 Dec 2026)

- `src/doors.js`: every mosque, school, clinic, market, bank … of the map under the feet has an entrance one sees (a portal with a carved
  door and a dome for a mosque, glass doors with a name for the others, the real Terminal 1 of the airport). Whoever walks into a door is
  inside (`walkIn` in `lifeui.js`), no card in between. The mosque of a life is the real one nearest to the home (`q` in `data/t/dushanbe/p.json`).
- `tools/real.mjs`, `tools/real-cars.mjs` -> `m/r_s90.glb` (and `r_s90m.glb` for phones), `src/grand.js`: a detailed model of an artist becomes
  the car of the hero: doors, lids, wheels, pedals, mirrors as parts, the marks of the maker cut away or smoothed over, the daylight that
  reaches every point baked into it, two screens drawn by us. `within()` in `auto.js` leaves out what cannot be seen from the seat.
- `tools/traffic.mjs`, `tools/traffic-cars.mjs`, `tools/inside-cars.mjs` -> `m/<kind>.glb`, `.lod.glb`, `cabin.glb`, `src/cars.js`: eleven real cars for the
  traffic without pictures: a colour and a role in every point, one shader. Windows one looks through, one light cabin with a man or a woman
  at the wheel for all of them, number plates in the manner of the country, bonnet and roof of a taxi found along the gaps of the panels.
- `src/sheen.js`: paint, glass and chrome mirror the street (a small cube of pictures round the hero, one side in a frame); dark ground under
  every car; the coarse shadow of the sun no longer draws grids on them.
- `src/unmesh.js`: the shapes are packed; they are unpacked in plain JavaScript, because the page forbids WebAssembly on purpose.
- `src/post.js` (`scale`), `World.pace`: a busy phone draws fewer points and enlarges them along their edges (FSR 1.0) instead of getting blurred.
- Licences and authors of all models: `/city/credits.html`. A model whose author is not certain is not used.

## Version 9: every house of Dushanbe (26 Dec 2026)

Founder: "finish the map of Dushanbe to 100 %, all districts and streets; realistic trees and flagpole, remove the cartoon-like one". Google Maps
and 2GIS may not be copied into a game; these open maps may:

- **Houses**: Overture Maps, theme buildings, release 2026-12-16 (ODbL): what OpenStreetMap does not have yet comes from Microsoft ML
  Buildings. 41,387 houses became 111,142. **Heights**: 3D-GloBFP (CC BY 4.0) as a hint (`guess` in `osm.js`), known floors always win.
  **Places**: Overture, theme places (CDLA-Permissive-2.0 and others), 315 more cafes, shops, schools.
- **How to do it again**: `tools/fetch-town.mjs` (OpenStreetMap) → the squares of Overture for the town with DuckDB over https into
  `buildings.parquet`, `places.parquet`; 3D-GloBFP tiles from figshare into `glo/dush.pkl` → `tools/more-houses.py`, `tools/more-places.py` →
  `tools/cut-town.mjs`, `tools/center-houses.mjs`. What lies on a street or on a known house is left out.
- **Mahalla** (`yards.js`, `fence` in `citymesh.js`): walls of clay and brick with gates along the streets of low houses; they are thin houses of the
  kind 10. Family houses have four facades and roofs of slate, painted steel and tiles (`tools/family.mjs`, pictures from Higgsfield).
- A house keeps its looks when the window moves on: its number comes from its place in the town (`CityMesh.no`).
- **Flagpole** (`mast.js`): 165 m of welded steel, a cloth of 60 x 30 m that moves and folds in the shader, a terrace of granite, lights at night.
- Tests: `tests/city-town.test.cjs`.

## Version 8: a real car, opened by the hero, driven with a turning wheel (26 Dec 2026)

Founder: "like in GTA or better: the hero opens the door, sits down exactly, starts the car and drives; real bends, a real
steering wheel, real cars, real sounds; no cartoon".

- **The car** (`auto.js`, `m/r_e.glb`): a real model with doors, bonnet, boot, wheels, brakes, steering wheel, pedals and needles as
  separate parts. "Mercedes-Benz E W212" by Peter_D, Sketchfab, CC BY 4.0; the marks of the maker are cut out and ours put in.
  Made by `tools/hero.mjs` (with `carlib.mjs`): `OBJ=<folder with the source> OUT=<folder> node hero.mjs e`. A new car needs an entry
  in `C` (hero.mjs), in `SPEC` and `BODY` (auto.js). Own number plate, dial with speed and gear, map with the way on the screen,
  live mirrors (one small picture for both, every third or fifth frame), lamps that know what they are by their colour, dents.
- **The driver** (`rider.js`, `hands.js`): takes the handle, opens, sits down, shuts, belt, starter, hands on the rim; the hands walk
  round the wheel, the foot changes from gas to brake; the same way out. In his own eyes the head is left out of the body
  (`blind`), a long coat is replaced by a cloth over the legs (`lap`).
- **Driving** (`drive.js`): engine curve, automatic gears, engine brake, weight that moves, tyres that slip, wet and snow, hand
  brake; the wheel turns 400 degrees to each side and comes back by itself. The car always stops in front of people. Kinds of cars in
  `CAR`. Tests: `tests/city-drive.test.cjs`.
- **Hands on the glass** (`controls.js`): the finger turns the wheel in a circle, over several rounds; seen from the seat the 3D wheel itself
  is under the finger. Indicators go out after the bend. Keys: W S A D, space, Q E, C, H, F.
- **Sounds** (`sound.js`, `snd/car/`): starter, idling, horn, door recorded at the real cars or at one of the same maker, made by
  `tools/car-sounds.py`; authors on `/city/credits.html` (CC BY must stay named there).
- **Test drive** (`Life.drive`): the button on the first screen puts the player into the car at once; nothing of it is saved (`s.try`).
- **Grass** (`green.js`): tufts of real blades. **Streets** (`roads.js`): a long street without a corner is found along its whole length; the own
  car waits at the kerb (`valet`).

## Version 7: the whole of Dushanbe, voices, real sounds (26 Dec 2026)

- **The town in squares.** `tools/fetch-town.mjs` (map, piece by piece), `fetch-town-poi.mjs` (lights, crossings, stops, named places), `cut-town.mjs` (740 squares of 500 m, all houses for the far view, the net of roads), `town-places.mjs` (districts, microdistricts, 21 places in ten languages), `RR=9600 NN=2048 fetch-wide.mjs t dushanbe` (land and relief). Data: `data/t/dushanbe`, `data/wide/t_dushanbe.*`, © OpenStreetMap contributors, ODbL.
- **Windows.** Nine squares are one window with the same shape as a ready city. `Street.stand()` builds a window on a shadow of the street in pieces of a few milliseconds, `take()` swaps it in; cars, people, the way, the goal move with it. `jumpTo()` goes straight to another quarter behind a curtain.
- **Led cars and walkers** (`pilot.js`): the own car on its way and the taxi are drivers of the traffic with a route over lanes; a walker is led over pavements and crossings and waits at the kerb. `dual.js` sets the two halves of a wide street side by side.
- **Phone** (`phone*.js`): map, taxi, messages, bank, camera, health and the pages of AM Network in a frame. **Mosque** from inside: door in the window of the place.
- **Memory** (`squeeze.js`): the graphics chip turns every picture into blocks (ETC2 on phones, BC3 on computers) while the game loads: a quarter of the memory, 36 to 46 dB from the original. The first picture is a test; a chip that fails it keeps ordinary pictures. Parts of the town that are left behind free their pictures. If the device closes the page while a city is being built, the next start is lighter (`amn_city_boot`, `amn_city_lite`).
- **Children** (`kid.js`): a card with the date of birth and no hint what it is for; some minutes later the age is asked once more; who made the date up quietly gets the time of a young person. Only the page for parents explains it; a change without the parents' code begins the next day. Everything stays on the device. Test: `tests/city-kid.test.cjs`.
- **Sounds** (`sound.js`, `snd/`), all recordings CC0: BigSoundBank.com 0257, 0259, 0655, 0771, 0971, 0969, 1286, 1289, 1293, 1502, 1520, 1526, 2368, 2369, 2370, 3097, 3098, 3099, 3100, 3110, 3113, 0557; Freesound.org 237375, 346299, 420356, 592388, 151624, 865222, 790750, 563547, 404663, 333221, 523389, 169250, 446019, 444660, 553167, 406128, 66792, 319512, 153277, 435508, 429948, 637556, 331167, 613849. The engine is one recording held on one note (idle, 1440, 3000, 3750 revolutions) and mixed by speed, gear and gas. No music.
- **Voices** (`snd/v/<language>`): 42 phrases in ten languages, a man and a woman, made with a speech model (Higgsfield, Eleven v4 Turbo) in our own two voices; every clip was checked by speech recognition against its text. Native speakers have not listened to them yet.

## Version 6: a living street (26 Dec 2026)

- `src/traffic.js` (`Flow`): every street has lanes, every crossing smooth turns between them. A driver follows the car in
  front by speed (Treiber's intelligent driver model), slows down before a bend, stops at red, lets others pass, indicates,
  changes the lane gently, sounds the horn when somebody blocks the way for long. U-turns only where there is room.
  Cars that end in a dead end leave when nobody looks. Check it with positions, never by eye alone: no car off the road,
  none inside another one, none over a red light.
- `src/walk.js` (`Walks`): pavements on both sides of every street, corners, foot paths, crossings. Nobody walks along the
  carriageway; a walker waits at the kerb for the light or for a gap, drivers let people at a crossing pass. Measured rules:
  nobody on the road outside a crossing, nobody inside a house, nobody inside another person.
- `src/town.js`: traffic lights with seconds (not in countries that have none), shop signs in the language of the country
  (words, never brands), awnings, shelters and bus stops, road signs, bins.
- `src/green.js`: real blades of grass near the hero. `mats.js` `ROADS`: how old or smooth the roads of a country are;
  Dushanbe has dark even asphalt, fresh paint and yellow-black kerbs on the avenues, as in the founder's video.
- `far.js` `lamps()`: street lamps and headlights light the road, people and walls at night.
- `data/poi/` (made by `tools/fetch-poi.mjs`, OpenStreetMap): where traffic lights, crossings and bus stops really are, and the
  shops, cafes, schools, clinics, hotels of the streets with their real names (plain words on a board, no logos). Bars, night
  life, gambling, tobacco, banks are left out. No flags along the roads (the founder's wish), no red clock in Dushanbe.
- `src/talk.js`: passers-by greet, warn a fast rider and talk: weather, hour, season, work, the way to every place.
  Prepared texts (`tl_*`), no live AI.
- `src/sound.js`: wind, rain, cars, engine, steps, birds, fountain made by the browser; no music. Switch in the menu.
- `img/city/`: pictures of the 23 cities for the opening and the chooser, made with AI (Higgsfield) and labelled so
  (`ph_ai`). Dushanbe was drawn over a frame of our own 3D model, so that streets and buildings stand where they really are.
  Every picture must show the real place; look at each one before it is published. No people, statues, brands or text.
- The chooser marks Dushanbe as the most realistic city (`ct_vip`), the others as being improved (`ct_wip`).

## Version 5: the city from the sky, a camera like in a film, an ordinary day (26 Dec 2026)

Founder: the level of the browser ride through New York he sent, Dushanbe first, no stinginess.

- **Opening** (`intro.js`): while the city is built, `Plan` lights up its real houses and streets on a canvas, seen from the
  same point as the first picture of the flight; `Intro` then flies from about 4 km away down to the back of the hero (10 s,
  5 s when the city was seen before, button "Skip"; none with reduced motion). Names over the city: `data/wide/n_<id>.json`
  from `tools/fetch-names.mjs` (ten languages, Dushanbe by hand, `DROP`/`NO` keep out brands, politics, other temples).
  Painted pictures of cities are no longer shown at the opening; the cards use a photo taken during the flight (`pano`).
- **Camera** (`post.js`): HDR picture, soft shade in corners, haze towards the sun, glow, blur of fast movement, film curve.
  A slow phone drops it step by step (`Street.lower`). `far.js`: a second calm shadow map for the whole quarter (whole city
  during the flight); it wraps `onBeforeCompile` of every material and must be imported before materials are made.
- **Floor** (`pave.js`): scanned asphalt, paving, granite and earth (Poly Haven, CC0, `tools/ground.mjs`), kerbs with an edge,
  round corners at crossings, worn paint, stop lines, arrows, repaired squares, cracks, manholes. Never hash a varying
  without rounding it: it is slightly different in every pixel.
- **Time** (`day.js` pure, `dayui.js` screens): one second is one minute, nights three times faster; calendar, days off by
  country, opening hours, sun by latitude, weather from `data/climate.json` (NASA POWER 2001–2025), snow, golden, bare and
  blooming trees; sleep, a week, a month, a year by one button. Food, rest, fitness, wounds, medicine. Tests `city-day`.
- **Children** (`kid.js`, key `amn_city_kid_v1`): 30 or 60 minutes, two notices, the game saves and closes for 2 or 3 hours;
  a small sum guards the setting.
- **Accidents** (`wreck.js`): a car that cannot stop throws the hero down, no blood; ambulance and days of treatment; sheet
  metal bends where the blow came, repair at the market; spray, tyre marks, grass, smoke.
- **Rooms** (`indoors.js` and its parts): home with the parents, the airport step by step, see below.

## Version 4: the real Dushanbe, physics, driving

- `src/wide.js` + `data/wide/` (made by `tools/fetch-wide.mjs`): real relief, hills with houses, rivers, main roads and
  forests round every ready city, up to 60 km. Heights: open elevation tiles; land, houses, roads: OpenStreetMap.
- `src/dush.js`: Dushanbe after photographs: which facade and height each known building has, the parliament, the arch,
  the three towers, far landmarks, trees, flower carpets, fountains. Statues of people are left out on purpose.
- `src/phys.js`, `src/drive.js`: walls, trunks, lamps, cars and people are solid; the car has engine, brakes, grip, a
  leaning body and brakes by itself before people; the hero climbs stairs, jumps and swims.
- `src/controls.js`: round buttons, wheel and pedals, keys (WASD, space, C view, H horn, F door, G salam, X sit), the view
  from the seat (`img/in_*.webp`, made by `tools/cabin.mjs`).
- Taxi, honest rental of any parked car, cars per city (`cars`, `xcars` in `styles.js`): models without brands or emblems.
