# Long-form Family #1 — "Every Morning He Left for Work. There Was No Work."

Status: DONE 22 Dec 2026 (8:50, final script in bench-film/script.py). Texts: publish/long-4-family.md
Earlier note: DRAFT for founder approval (10 Dec 2026). Native 16:9, ~11 min, voice B (elevenlabs_v4, stability 0.3–0.35),
seedance_2_0_mini 720p, real ambience in every scene, no music. Label "Not a fatwa · AI-animated".

## Sources (checked 10 Dec 2026, api.quran.com, Sahih International)
- Quran 65:2–3: "…whoever fears Allah – He will make for him a way out, and will provide for him from where he does not
  expect. And whoever relies upon Allah – then He is sufficient for him."
- Quran 94:5–6: "For indeed, with hardship [will be] ease. Indeed, with hardship [will be] ease."
- Sahih al-Bukhari 2072 — nobody has eaten better food than what he earned by working with his own hands
  (marked verified in heart-stories.md; re-check the wording before recording).

## Cast (fixed, modest dress)
| Character | Voice |
|---|---|
| Dad — Hamza (≈45) | element Hamza |
| Mom — Khadija | element Khadija |
| Maryam (16) | preset voice, to be picked in the voice test |
| Yusuf (12) | element Yusuf |
| Grandma Amina | preset voice, to be picked in the voice test |
| Uncle Idris | preset voice |

## Script (English, short lines for YouTube auto-dubbing)

### 0. Cold open (0:00–0:40) — hook
- 6:40 a.m., kitchen. Dad ties his tie. Yusuf, half asleep: "Have a good day at work, Baba."
  Dad (smile): "In sha Allah."
- Door closes. CUT: 9:15 a.m., a park bench. Same suit, same briefcase. He sits. He does not move.
- On-screen text: **Every morning he left for work. There was no work.**
- Ambience: kettle, door; then park birds, distant traffic.

### 1. The secret (0:40–2:30)
- Two weeks earlier. An office, boxes. Manager: "I'm sorry, Hamza. The company is closing. Today is the last day."
- Dad in the car, alone. Inner voice (narration, his own voice): "They have exams. Maryam's birthday is next week.
  I'll find something first. Then I'll tell them."
- Montage: the bench, a laptop at a library, emails: "Unfortunately…", "Unfortunately…". Zuhr in the masjid, he stays
  after everyone has left.
- Ambience: office printer, car rain, library quiet, masjid fan.

### 2. Everyone has one (2:30–4:00)
- Dinner. Maryam: "Baba, everyone in my class has the new phone. Mine is so old it's embarrassing."
- Yusuf: "And my shoes have a hole. Look!" (lifts his foot, everyone laughs).
- Dad, smiling too wide: "Next month, in sha Allah."
- Mom watches him. He has not touched his plate. Close-up on the full plate.

### 3. The bus window (4:00–6:00) — first turn
- School trip. Maryam on the bus, looking out. The bus stops at a red light by the park.
- She sees Dad on the bench at 11 a.m., in his suit, eating bread from a paper bag.
- Maryam (whisper): "Baba…?"
- Evening. Dad: "Busy day at the office." Maryam looks at him, says nothing.
- Night. Maryam goes for water. Kitchen light on. Dad on the prayer mat, quietly:
  "O Allah, I am not asking for much. Let me feed them from my own hands. Don't let them see me weak."
- Maryam behind the door. Tears. She goes back without water.
- Ambience: bus engine, indicator ticks, fridge hum, clock.

### 4. The children's plan (6:00–8:30)
- Maryam wakes Yusuf. "Baba lost his job." Yusuf: "But… he goes to work every day." "He goes to a bench."
- Yusuf takes his savings jar. Counts coins. "Is this enough for a job?" Maryam laughs through tears.
- They go to Grandma Amina. Grandma: "Your grandfather lost his work once too. He told no one for a month.
  You know what he said after? 'The hardest part was not the money. It was being alone with it.'"
- Grandma opens the Quran: 65:2–3 on screen, her finger on "from where he does not expect".
- Mom in the doorway: "I knew. I was waiting for him to tell me." (She sits with them.)
- Ambience: coins, a creaky floor, Grandma's room clock.

### 5. The bench (8:30–10:30) — main turn
- Next morning. Dad on the bench. Someone sits next to him: Maryam with a thermos. Then Yusuf. Then Mom.
- Maryam: "Baba, you don't have to pretend for us."
- He cannot speak. He looks down. Yusuf puts the savings jar on the bench: "For your new job."
- Dad laughs and cries at the same time. Group hug.
- Maryam: "I don't need a new phone. I need you not to sit here alone."
- Yusuf: "Also… I already told Uncle Idris." Dad: "You did WHAT?"
- Ambience: birds, wind in leaves, thermos lid.

### 6. From where he does not expect (10:30–11:30)
- A few weeks later. Uncle Idris's friend runs a small bakery and needed someone to keep the books.
  Dad in an apron over his shirt, a calculator and flour. Smaller job. Big smile.
- After school, the kids come in. Yusuf: "Do employees get free bread?"
- On screen: Quran 65:2–3, then 94:5–6.
- Last line (narration): **"He tried to carry it alone. He never had to."**
- End card: sources + "Not a fatwa · AI-animated".

## Production
- ~45 clips × 10–15 s, 16:9, seedance_2_0_mini 720p.
- Voice B first, each line as a separate file. Then the line goes into the clip as an `audio_references`
  (seedance_2_0_mini accepts 2–15 s audio references — checked via models_explore 10 Dec) so the lips follow
  the emotional voice. Test this on 1–2 clips before the full shoot.
- Ambience per scene from Epidemic Sound (SFX only), the amb.py check (no 0.5 s window below −42 dB), Whisper check
  of every line.
- Chapters in the description, event-first cover: the man in a suit on the bench + "THERE WAS NO WORK".

## Cost estimate
- Video ≈ 660 s × ~1 cr/s ≈ 660 cr; voice ≈ 80 lines × ~0.7 ≈ 55 cr; reshoots +20% ≈ 140 cr → **≈ 850 cr**.
- Balance 10 Dec: 5,102 cr → room for ~5 such videos.
