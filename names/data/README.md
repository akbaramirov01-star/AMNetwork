# Names of Allah — fuller entries

- `plus.json`: for each of the 99 (`n`) and for 30 more Names (`x`): `t` = TerminologyEnc id, `q` = verses, `m: 1` = the verse
  carries the meaning, not the Name itself, `d` = a dua from the Qur'an, `h` = HadeethEnc id.
  Every verse was checked by script against the Quran.com text for the Name; wrong references found in the sources
  (for example 3:300, 38:149, 57:1) were dropped or replaced.
- `enc-<lang>.json`: explanation of each Name from TerminologyEnc.com (human translations en, ru, ar, id, tr, zh);
  `ai: 1` files (tj, ms, fr, de) were translated by AI from the Arabic and are labelled on the page.
- `hadith-<lang>.json`: 21 hadiths from HadeethEnc.com that mention the Names; `ai: 1` = our AI translation.
- Verse text and translations are not stored: the page reads them live from Quran.com.
- `<lang>.json`: the older short meanings.
