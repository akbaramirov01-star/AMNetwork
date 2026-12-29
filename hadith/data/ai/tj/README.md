# Tajik Jami' at-Tirmidhi — AI translation

`tirmidhi.json` maps hadith numbers (as in the fawazahmed0/hadith-api English
edition) to a Tajik (Cyrillic) translation.

- Translated from the English edition by AI (Claude), October 2026, in batches
  of 100 with automatic checks (every source number present, no empty entries,
  no mixed Latin/Cyrillic words). Not paid per view: it is a static file.
- Style follows the published, government-reviewed «Мухтасари Саҳеҳи Бухорӣ»
  (Abdulhalim Orifi, ЭР-граф, 2011): «Аз X (р) ривоят аст…», «Паёмбари Худо (с)».
- Where the English source is truncated or garbled, the translation carries it
  across as written; nothing is invented to fill gaps.
- The reader labels it "AI-translated, not yet reviewed by a scholar". A
  verified published translation must always take priority when available.
- Complete: all 3,926 non-empty hadiths of the English edition (October 2026).

# Tajik Sahih Muslim — AI translation, in parts

`muslim.json` (December 2026): the Book of Zakat (12), the Book of Fasting (13) and the Book of I'tikaf (14).
Translated from the English edition by AI (Claude), checked by script (every number present, no mixed letters, length)
and partly reread against the English. Not reviewed by a scholar; the reader says so.

- 2546: the English is misleading ("You should stop eating till…"), the Tajik follows the Arabic text.
- 2455-2471: hadiths whose narrators or translator name a group are left out on purpose (the narrators name a group; founder's rule of 25 Nov 2026):
  the page shows them in English. Brackets of the English translator naming groups are left out in 2459 and 2461.
- Other books of Sahih Muslim are still shown in English in Tajik.
