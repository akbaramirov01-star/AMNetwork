# Family stories — ideas and short script (draft 10 Dec 2026, for founder approval)

Format learned from Quranly (see `quranly-analysis.md`): conflict in second 0, a cut every 2–3 s, the ayah or dua read
aloud at the turn, mercy at the end. Our cast (character sheets in `docs/BRIEFING.md`, Hamza without a cap), 3D style,
voice B (elevenlabs_v4), continuous real ambience, no music.

**App integration:** real AM Network screens composited into an unbranded phone (`tools/phone/phone2.py`), taken from
the site built from `main`: Today, Quran (65 At-Talaq), Dua → By situation → Distress & worry. The AM NETWORK logo in the
header is real. CTA: "Duas for every situation — free, no ads · amnetwork.io/dua". The mobile app is not in the stores
yet, so we never say "download the app".

## Why now
- AI layoffs: Challenger counted nearly 21,000 AI-attributed US job cuts in November 2026, up from 1,265 in October
  (report of 3 Dec 2026, via cryptobriefing.com).
- Rajab 1, 1448 began on 10 Dec 2026 (our /today/ page). Ramadan is expected around 8 Feb 2027 (Gulf News, The National).
- Winter and the holidays bring loneliness, cold houses and spending on credit.

## Ideas
| # | Title | Conflict → turn | App moment | Sources |
|---|---|---|---|---|
| **A** | **"Replaced by AI"** | Dad loses his job to an AI system and hides it; his son is proud that AI wrote his essay; the daughter hears Dad's night dua | Dua → Distress & worry; Quran 65:2–3 | Bukhari 6369 (checked); Quran 65:2–3, 11:6 (checked) |
| B | "The Neighbour's Light" | Every Fajr, Yusuf sees the old neighbour's kitchen light. One morning it stays off. Two mornings. He fell and was alone over the holidays | Today page with Fajr time | Bukhari 6014 (checked) |
| C | "Buy Now, Pay Later" | Maryam buys holiday sale items on instalments; the debt grows and she hides the letters | Dua for debt (Bukhari 6369) | Quran 2:275–276 (to be checked) |

## Short A — "Replaced by AI" (9:16, ~1:45)
| Time | Shot | Line / sound |
|---|---|---|
| 0:00 | Glass office, the manager across the desk | Manager: "Hamza, from Monday your department runs on AI. I'm sorry." Caption: REPLACED |
| 0:04 | Close-up of Hamza | "Fourteen years… and a program takes my desk?" |
| 0:08 | He carries a box of desk things out into the rain | rain, traffic |
| 0:12 | Evening, Yusuf with his laptop, beaming | "Baba, look! AI wrote my whole essay in ten seconds!" — Dad's face freezes |
| 0:18 | Maryam | "And the school trip money is due Friday." Dad: "In sha Allah, I'll handle it." Khadija watches him |
| 0:24 | Morning, tie, Yusuf sleepy | "Have a good day at work, Baba." (line already recorded) |
| 0:28 | Park bench (test clip done) | Caption: "There was no work." |
| 0:34 | His phone: "Unfortunately…", "Unfortunately…" | notification sounds |
| 0:40 | Night kitchen, he opens AM Network → Dua → Distress & worry (real screen) | Whisper: "O Allah, I seek refuge in You from worry and grief… and from being heavily in debt." |
| 0:50 | Prayer mat (test clip done) | "O Allah… just let me feed them with my own hands." |
| 0:58 | Maryam behind the door, tears | clock, fridge hum |
| 1:02 | Maryam wakes Yusuf | "Baba lost his job. To an AI." Yusuf looks at his laptop and closes it |
| 1:08 | Bench: Maryam sits with a thermos, then Yusuf, then Khadija | Maryam: "Baba, you don't have to pretend for us." |
| 1:16 | Yusuf | "Baba… will AI take my job too one day?" |
| 1:20 | Dad, smiling through tears | "A machine can take a desk. It can't take your rizq. Your rizq is written by Allah." |
| 1:27 | Phone: Quran 65:2–3 (real screen, highlighted) | Khadija reads 65:2–3 |
| 1:37 | Weeks later: Dad in an apron in a small bakery (Uncle Idris's friend) | Yusuf: "Do employees get free bread?" — laughter |
| 1:42 | End card: logo + "Duas for every situation — free, no ads · amnetwork.io/dua" | sources: Bukhari 6369, Quran 65:2–3, 11:6 · Not a fatwa · AI-animated |

### Cost (estimates)
- ~24 clips × ~6 s ≈ 145 cr (seedance_2_0_mini ≈ 1 cr/s, quote 15 cr per 15 s on 10 Dec);
  ~22 voice lines ≈ 15 cr; ~20 start frames × 0.75 cr ≈ 15 cr; reshoots +30% ≈ 50 cr → **≈ 225 cr (≈ €7 at the Ultra plan rate)**.
- The long version of the same story (16:9, ~10–11 min, `long-family-1.md` plus the AI motive) ≈ 850 cr.

## Short A — built 10 Dec 2026 (awaiting the founder's review, not published)
- File (scratchpad, not in repo): `fam/a/replaced_by_ai_short.mp4` — 9:16, 2:03, −16.0 LUFS, no 0.5 s window below −42 dB.
- App moments are the real pages from `main`, rendered locally: `/dua/` "Distress & worry" — the English words light up with Hamza's whisper; `/quran/` At-Talaq — Khadija taps ▶ on 65:2, the page's own `qword-active` gold highlight follows the recitation word by word, scrolls into 65:3.
- Recitation 65:2 (end)–65:3 cut from Atcovi's CC0 "Chapter 65, At-Talaq (Murattal)" (Wikimedia Commons), 106.25–119.35 s; word times from Whisper + energy dips.
- Fixes: manager take repeated "from Monday" → cutaway to Hamza drops the repeat; Yusuf's park take said "Papa" → recorded line laid over; one take refused by the model for "copyright" → regenerated without the character sheet.
- Spend ≈131 credits (budget 225). Build: `tools/short_ai/build.py` (+ screen-state scripts).

### v2 — after the founder's review (10 Dec 2026, not published)
- Hamza in two fixed outfits from outfit sheets: work suit + navy tie (office, street, morning, bench, park), home white shirt (evening, night). Maryam keeps one beige coat in the park.
- Removed every picture of a living being: the family photo in the box, wall frames, fridge drawings. Extra man removed from the office.
- "In shaa Allah, I'll handle it": new voice take, re-animated clip, said once and clearly. Whisper check: `Inshallah, I'll handle it` [proof: local Whisper transcript of the final file, 10 Dec]
- Smooth transitions: a dissolve inside a scene, a dip to black between days, a zoom into the phone screens, a slight push-in on the screens. Sound crossfades with the picture.
- Final: 1:54.5, −15.9 LUFS integrated, no silent gaps below −42 dB [proof: ffmpeg ebur128 + silencedetect on the final file, 10 Dec]
- Extra spend ≈ 215 credits of the approved 225 {unverified}
