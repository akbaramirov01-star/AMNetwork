# AM Network — Project Context for Claude

> Read this file at the start of every session to restore full project context. Short current briefing (esp. for media/video sessions): `docs/BRIEFING.md`.

## What We Are Building

**AM Network** — a verification and transparency service for Zakat and Sadaqah: families checked in person, an open SHA-256 hash-chained payout report, money never passes through us. Wording rules: `docs/messaging-2026-11.md`.

⚠️ **Never call AM Network "the first"** (checked October 2026). Blockchain Zakat platforms already exist (e.g. Benevolence by IBF Net, Zakat Chain, ZakatDAO) and AI-matched verified-recipient Zakat apps too (MyZakat, Poket). Describe what we do — in-person verification by trained volunteers, a transparent need checklist (a person decides), donor gives directly, open hash-chained report, nothing taken from Zakat — not a ranking.

⚠️ **Higgsfield / AI media rule (founder, 1 Dec 2026 — "запомни навсегда"):** whenever pictures, animations or mini-videos would make the Academy or any page clearer (real-life analogies, examples), propose them — but ALWAYS first give the founder a cost estimate in Higgsfield credits (check `balance` and `estimate_*_cost`), and generate only after he approves. No text inside generated images/videos (captions go in HTML, 10 languages); no faces of people (hands, objects, silhouettes, scenes); never depict prophets or companions; never show real people, Paradise or Hell, or sensitive Islamic topics (founder, 1 Dec 2026); logos/emblem only composited from the real file.

⚠️ **Never name a madhab or a sect (Sunni/Shia etc.) in anything public; say 'Islamic scholars'. Unity, not division (founder, 25 Nov 2026).** All 10 languages, the assistant and AI-review prompts included. Where rulings differ (Academy, Zakat calculator): "scholars differ: some hold A, others B; if unsure, the more cautious view is A — or ask a scholar you trust". The prayer-times Asr setting is labelled "Standard Asr (shadow length 1×)" / "Later Asr (shadow length 2×)" (AlAdhan `school` 0/1). `/team/` shows only the founder — no recruiting or adviser cards.

- **Website:** amnetwork.io (live, GitHub Pages)
- **Founder:** Akbar Amirzoda — economist, diplomat (Plekhanov University Moscow)
- **Stage:** launching as an AI-assisted matching platform, all countries, apps planned for the first quarter of 2027 (Q1 2027; moved from December 2026 by the founder, 30 Nov 2026). No "beta Q4 2026".
- **Email:** contact@amnetwork.io
- **LinkedIn:** linkedin.com/company/amnetwork-io

## ⚠️ Model update (24 November 2026) — overrides the 20 November decision where they differ

Founder: **a platform that connects people in need with givers (donors and charities, any country), with AI.** Request → AI review (suggests which of the 8 Zakat categories of 9:60 it *may* fit, what to verify, red flags — a hint, not a fatwa) → the giver verifies it themselves and helps directly. No own volunteers yet (no money); every request is labelled "Not verified by AM Network". Contacts only to admin-approved givers and only with the applicant's consent. Outreach to charities in all countries starts now. Money still never passes through us; nothing taken from Zakat. Later, with income: own verifiers, "recommended by AM Network team", Sharia review, legal entity, maybe blockchain. Wording: `docs/messaging-2026-11.md`, record: `docs/strategy-2026-11.md`.

## Model decision (20 November 2026, partly superseded — see above)

Founder chose: **verification & transparency service, money never passes through AM Network.** Pilot = founder's own and relatives' Zakat only, no public fundraising. No outreach to funds/charities until the platform is 100% ready (then Saliheen first). No income in year one (later: optional tips, grants, service fees paid by funds — never from Zakat). Blockchain/token/NFT/DAO/ujrah-from-Zakat promises are being removed. Full record: `docs/strategy-2026-11.md`. Where the sections below (Tech Stack, Revenue, Seed Funding, Oracle Network) contradict this, this wins.

## Games: founder's decision (29 December 2026)

AM Network stays the main product (Quran, hadith, Sunnah, prayer, AM Zakat, AM Academy, tools). Amanah Life and the other games are separate products under the brand; in the App Store and Google Play they are **two separate apps**, the browser version stays on the site, AM Network links to the games, later possibly one account. Quality reference: Forza Horizon 6 (level only: own models, no foreign logos or story; no music, gambling or riba). Goal: steady 30 FPS on phones, 60 on suitable computers, played sideways. It stays a life simulator, not only racing. **Until 31 December 2026 Codex alone works on the games in `codex/life-independent-v1`; Claude works on everything else and does not touch the games.** Codex's version is not merged or published on the main site without the founder's approval. No new engine, native port or additional paid service without asking him. Full text: `AMANAH_LIFE_MASTER_PLAN.md`, section 10d.

## Core Products

1. **AM Zakat** — verification & transparency service (see the model decision above). The old "Zakat.ai / Base blockchain / oracle network / ujrah" description is retired.
2. **AM Academy** — Sharia-compliant financial literacy, explained for 4 audiences (pre-generated, no live AI), downloadable certificate (no NFT)

## Tech Stack (historical — see model decision)

- **Blockchain:** Base (primary), Solana (backup), LayerZero cross-chain
- **Revenue:** 1–2.5% ujrah on transactions — NO speculative token
- **AI:** Recipient scoring model 0–100
- **Website:** Multi-page (vanilla JS + CSS, no framework), GitHub Pages

## Key Numbers (verified sources)

- **$50B–$600B** — annual Zakat *obligation/potential*, global (World Bank + IRTI/IsDB, "Global Report on Islamic Finance," 2016). The primary source states this as a range, not a single figure — secondary sources vary ($50B–$600B in most citations, occasionally misquoted as $550B–$600B). Cross-checked independently against OIC countries' combined GDP (~$9.2T in 2024) and published Zakat-to-GDP estimation ratios (~1%–7.5% depending on country/method): 1–7.5% of $9.2T ≈ $92B–$690B, consistent with the $50B–$600B range. Actually distributed formally: <$25B
- **~2B** Muslims globally (Pew Research / Carnegie 2024)
- **$6T** Islamic Finance market (LSEG/ICD Report 2025: $5.98T in 2024), +12% CAGR
- **$341B** Islamic Fintech by 2029 (GIFT Report 2025/26, Qatar Financial Centre), +11.5% CAGR

⚠️ When writing about Zakat potential: always cite it as the "$50B–$600B" range (or "up to $600B"), always say "potential/obligation", never "collected" and never a flat "$600B" as if it were a precise point estimate. The collected amount is <$25B. Do NOT cite UNDP (2018) for this figure — that blog post's $200B–$1T range is a different secondary citation; World Bank/IRTI-IsDB 2016 is the source we've verified and standardized on.

## Socials

- Instagram: @amnetwork.io (https://www.instagram.com/amnetwork.io — changed November 2026; X stays @amnet_io)
- Telegram: @amnetwork_global
- Twitter/X: @amnet_io
- YouTube: youtube.com/@amnetwork_io
- TikTok: @amnetwork.io (tiktok.com/@amnetwork.io)
- LinkedIn: linkedin.com/company/amnetwork-io

## Sharia Compliance (historical — now: no fee from Zakat, seeking review by qualified Islamic scholars, not certified)

- **Model:** Ujrah only (service fee) — NO riba, NO speculative token
- **Why no token:** Gharar/maysir risk — scholars divided on speculative tokens
- **Advisory:** Seeking formal Sharia board + fatwa before mainnet

## Recipient Categories (AI Scoring)

1. Widows and single mothers with dependents
2. Orphans under 18 with no guardian income
3. Elderly forced to work for survival
4. Disabled individuals unable to work
5. Families below poverty threshold
6. Students from low-income backgrounds
7. People trapped in riba-based debt
8. Refugees and displaced persons
9. Chronically ill without healthcare access
10. Large families with single breadwinner
11. Food-insecure households
12. New Muslim converts facing hardship
13. Trafficking / forced-labour survivors
14. Conflict-zone / natural-disaster victims
15. Those invisible to traditional charitable systems *(list will expand)*

This matches `ai_scoring/scorer.py` (groups A–O, each mapped to one of the 8 Quranic asnaf). The site says "15 categories" — keep the two in sync.

## Local Oracle Network (retired — verifiers are trained AM Network volunteers)

Verified local representatives who confirm recipient physical presence:
- Mosque imams
- AM Network volunteers
- Representatives of partner charitable organizations

## Outreach — Completed (awaiting responses)

- ✅ Mufti Faraz Adam — amanahadvisors.com form sent
- ✅ IsDB — innovation@isdb.org email sent
- ✅ Flat6Labs — info@flat6labs.com email sent
- ✅ Hub71+ Digital Assets — application submitted (deadline Aug 2, 2026)
- ✅ LinkedIn CTO post published

⚠️ None of the above have confirmed partnership yet. Do NOT show them as partners on the site.

## Seed Funding (on hold — not raising now)

- **Target:** $150,000–$500,000 (ideal $300K)
- **Use of funds:**
  - Technical development (CTO equity + smart contracts): $120,000
  - Sharia certification: $30,000
  - Legal registration (UAE ADGM or Malaysia Labuan): $20,000
  - Security audit: $40,000
  - Marketing: $50,000
  - Operations 12 months: $40,000

## What Is BUILT (as of September 2026)

### Live pages on amnetwork.io
- `/` — Main site, **homepage v2 (October 2026): 9 blocks instead of 23** — hero (two CTAs), a two-bar problem chart ($50–600B owed vs <$25B formal), How it works (animated coin flow + donor/recipient CTAs), Products (two clean cards with a gold line icon each — the brand films were removed from the cards per founder, October 2026: "they make it look ugly"), an honest status block (available / in development / after audit and fatwa), free tools grid with ayah 9:103 as epigraph, 4 FAQ answers, waitlist, a slim socials row. Investor material (market, fund usage, ecosystem) lives on `/investors/`; the AI explainer on `/ai_scoring/`. 10 languages, dark/light mode.
- `/why-zakat/` — Quran verses (9:103, 2:261, 73:20) and hadith (Muslim 16 — the five pillars in the order fasting then Hajj; Bukhari 6023 — "half a date… or a good word"; Tirmidhi 2616 — "charity extinguishes sins as water extinguishes fire"; an older misattributed quote was removed) moved off the homepage.
- **Brand films (`media/brand/`, Higgsfield Kling 3.0 Pro, approved by the founder):** "Path of Light" (AM Zakat.ai, 22.5 s), "Knowledge Grows" (AM Academy, 10.5 s), 8 s brand ident. The AM emblem and the laptop lecture screen were composited from the official logo / our own HTML, never AI-drawn — keep it that way (models distort logos and text). The films are no longer on the site (cards use icons since October 2026); `media/site/` was deleted. Keep the masters in `media/brand/` for social/ads; `sw.js` deliberately bypasses `/media/` and Range requests (Safari video + cache size). The "Ayah of the Day" widget that used to sit near the top was removed per founder's request (September 2026).
- `/ai_scoring/` — AI Scoring quiz (6 steps, score 0–100, client-side)
- `/zakat/` — Zakat Calculator (assets, nisab, 159 countries)
- **Whitepaper:** `AM_Network_Whitepaper_EN.pdf` (v2.1, 24 Nov 2026; renamed 30 Nov — the build also writes a copy to the old `…_v1_EN.pdf` name so old links work) is built from `docs/whitepaper/whitepaper-en.html` — edit the HTML, then `NODE_PATH=$(npm root -g) node docs/whitepaper/build-pdf.cjs`. Never hand-edit the PDF. Russian version: `AM-Network-Whitepaper-RU.md`.
- `/apply/` — Application form (5 steps, delivered by email via Web3Forms, live)
- `/investors/` — Investor pitch page (noindex)
- `/quran/` — The Noble Quran: 114 surahs, live from the Quran.com API (Quran Foundation) — Tanzil Uthmani Arabic text, certified translations, official reciter audio, word-by-word tap-to-translate, per-ayah/whole-surah repeat modes, Khatm (continuous) mode, and a Mushaf view (authentic Madinah-layout page images via the self-hosted quran-qcf4 dataset — real QCF4 Hafs font/glyphs, not our own rendering). We never store, edit or translate this content ourselves; it is always fetched live and shown exactly as published. UI chrome in 10 languages. **Offline saving (September 2026):** a "save offline" button per surah caches that surah's verse+translation JSON and the selected reciter's per-ayah audio into a dedicated Cache Storage bucket (`amn-quran-offline-v1`, separate from the app-shell precache so it survives every `sw.js` version bump); `sw.js` serves `api.quran.com`/`everyayah.com` cache-first from that bucket once saved, so a saved surah opens and plays with no network at all.
- `/hadith/` — Hadith Collection: Sahih al-Bukhari, Sahih Muslim, Jami' at-Tirmidhi by chapter, live from the open fawazahmed0/hadith-api dataset. Arabic + certified translation where available (en/ar/ru/id/tr, fr for Bukhari & Muslim only). Everywhere else (zh/ms/de always, tj always, ru/fr for Tirmidhi specifically), the chapter opens with the English text first, then upgrades in place to an on-demand AI translation from the backend's `/hadith/translate` endpoint (see Backend section) — cached forever server-side so each hadith is only ever paid for once per language, with a clear "AI-translated, unverified" disclosure. Falls back to plain English + the old honest note if that call fails. Chapter/book titles (metadata.sections, English-only in every edition the dataset publishes, Arabic one included) get the same on-demand translation treatment for every non-English language — this covers the chapter grid AND the breadcrumb title shown once a chapter is open, both sharing the backend's cache.
- `/dua/` — Dua & Dhikr: morning/evening dhikr, dhikr after prayer, daily duas, selected duas — Arabic, transliteration, translation, repeat count and virtue (fawaid/benefits — both fields now render; a bug previously dropped "benefits" text entirely), each with its hadith citation, from the open fitrahive/dua-dhikr dataset. en/id are natively translated by the dataset; every other language (ar/ru/tj/tr/zh/ms/fr/de) is covered by our own AI-generated translation (self-hosted under `/dua/data/ai/<lang>/<category>.json`), shown with a clear "AI-translated, unverified, will be replaced once certified" disclosure — no language falls back to English anymore.
- `/tasbeeh/` — Dhikr counter (tap counter with haptic-style tap animation), plus the two most-repeated dhikr with full Arabic text and translated hadith citation, in all 10 languages.
- `/qibla/` — Qibla direction: geolocation + device compass, with manual lat/lng fallback.
- `/prayer-times/` — Prayer times via AlAdhan.com (5 calculation methods, Asr school choice), plus a simple daily 5-prayer tracker checklist (resets automatically each calendar day, independent of the location lookup).
- `/calendar/` — Islamic Calendar: today's Hijri date, upcoming named observances (explicitly excluding Mawlid an-Nabi per founder's instruction), and a two-way Hijri↔Gregorian converter, via AlAdhan.com's confirmed conversion endpoints.
- `/faq/`, `/team/`, `/roadmap/` — extracted from homepage sections into standalone pages, with short teasers + "Read more" links left in place on the homepage at their original anchors.

All of the above (`/quran/`, `/hadith/`, `/dua/`, `/tasbeeh/`, `/qibla/`, `/prayer-times/`, `/calendar/`, `/names/`, `/live/`), plus `/zakat/`, `/apply/`, and `/academy/` (the last three only got this in September 2026 — they previously had just a single "back to main site" link, a real gap the founder caught with "go through the tabs so there are buttons between them"), cross-link to every other page via a shared "other tools" nav dropdown, and are wired into `sw.js`'s offline precache list.

**Push notifications:** real Web Push now exists — a Friday (Jumu'ah) reminder that fires with the site closed. Opt-in toggle on `/prayer-times/`. It needs three env vars on Render before it does anything: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `PUSH_DISPATCH_TOKEN` (see .private/docs/founder-checklist.md); until those are set, `/push/public-key` returns 503 and the toggle fails gracefully. Render's free tier has no scheduler, so the clock is external: `.github/workflows/push-reminders.yml` calls `/push/dispatch` hourly and the backend decides who is due — by the subscriber's *local* Friday, never sending twice in 12 hours.

⚠️ The notification text deliberately does NOT claim a particular minute is the hour in which du'a is answered — two scholarly opinions exist, and it is not ours to settle in a push. Keep it that way.

**Assistant: hybrid + voice (October 2026).** `faq-assistant.js` answers a tapped question chip offline from its keyword knowledge base (free). A question the visitor types goes to the live AI (`/chat`, Claude Sonnet 5, effort low, web search ≤2) when `LIVE_AI = true`; any failure (backend asleep, budget used, `LIVE_AI_ENABLED` off → 410) silently falls back to the offline answer. `voice-assistant.js` adds a mic: browser speech recognition, navigation commands in 10 languages ("открой время намаза", "open the socials") spoken back and executed, other speech asked as a question and the reply read aloud. Only the assistant may spend AI credits — hadith translation and the Academy tutor stay off. To turn live answers on: Render env `LIVE_AI_ENABLED=1` (+ `ANTHROPIC_API_KEY`), optionally `AI_DAILY_LIMIT`. Keep the prompt in `ai_scoring/assistant.py` in sync with this file.

**Assistant placement (historical):** homepage, Academy, `/apply/` and `/zakat/` only. It was removed from the nine utility pages in September 2026 — it cost a `/health` ping per page load and shared the tight AI budget, for pages where nobody asks it anything. Don't re-add it site-wide.

### Pilot platform on Supabase (November 2026)
- **Project:** `amnetwork` on Supabase (Free, Europe), URL `https://pziakammdazyytxubtrj.supabase.co`. Publishable key lives in `vendor/amn-supabase.js` — it is public by design; access is decided by RLS. The secret/service_role key and DB password are the founder's only and never go in the repo or chat.
- **Schema:** `supabase/schema.sql` (run in Supabase SQL Editor; re-runnable — it drops and recreates AM Network objects, so never re-run it once real data exists without a migration). Tables: `profiles` (roles applicant/donor/verifier/admin), `applications`, `verifications`, `payouts` (SHA-256 hash chain: `payload` → `entry_hash`, linked by `prev_hash`), `events` (timeline). Rules enforced in the DB, tested on local Postgres 16: only admin changes roles (`set_role`); approval needs ≥1 in-person verification recommending help; whoever brought a family cannot verify it; "paid" only via a payout; payout only for approved; public reads only through `public_payouts()` / `public_stats()` (no names, phones, addresses).
- **Pages:** `/cabinet/` (one page, role-based tabs, ru/tj/en, email+password auth, no analytics, noindex) and `/transparency/` (public log + in-browser chain check; noindex until the pilot). `vendor/supabase-2.118.0.js` is supabase-js UMD, self-hosted (CSP `'self'`). Neither page is linked from the homepage yet — founder wants the platform 100% ready first.
- **Need score** in the verifier form is a visible checklist (points listed next to each item, capped at 100), described as a hint — a person decides. Keep it that way.
- **Email (done 23 Nov 2026):** custom SMTP via Resend (EU region), sender `AM Network <no-reply@amnetwork.io>`, DNS at Namecheap: DKIM `resend._domainkey`, CNAME `rsend`/`send` → `*.forge.rmta.net`, DMARC `p=quarantine` (since 24 Dec 2026). Google Workspace MX for contact@ untouched. Auth email limit 30/h. Confirm-signup and reset-password templates are trilingual (tj/ru/en), source in `supabase/email/`, copy buttons on `amnetwork.io/supabase/`. Tested: signup email delivered to an external inbox.
- First admin: the founder registers in `/cabinet/`, then runs in SQL Editor `update public.profiles set role='admin' where email='<his email>';` — the email is never written into the repo.

- **Site rewrite to the new model (20 November 2026):** every page, the assistant (offline KB + `/chat` prompt), Academy, whitepaper v2.0 (EN+RU, PDF rebuilt; header in `build-pdf.cjs`), deck (rebuilt from `deck-src`), investors page (now "partners & supporters", not raising), privacy and terms (cabinet data, Supabase EU). Old outreach drafts are marked ARCHIVED. Homepage v3 design: clear hero ("Your Zakat goes to a family we checked in person"), 4 trust chips, compact step cards, an example open-report record, status as cards; `.reveal` no longer hides content (it caused large empty areas on phones). Cabinet and open report are in all 10 languages (Arabic RTL).

### Matching platform (24 November 2026)
- **Flow:** `/apply/` posts JSON to the backend `/requests/submit` (rate-limited per IP, story ≥60 chars, ISO country + currency) → Supabase RPC `intake_request` (guarded by the shared secret `amn_settings.svc_secret` = Render `AMN_SVC_SECRET`) → AI review in a background thread (`ai_scoring/review.py`, Claude, effort low, structured JSON: 9:60 category hint, zakat_fit, need_level, verify, red_flags, ask_applicant in the applicant's language). Web3Forms still emails a copy (with `saved_in_cabinet` yes/no).
- **Privacy:** Claude never receives name, email, phone or address; `amn_mask()` hides phone numbers/emails inside the story for Claude and for givers.
- **Daily AI cap** lives in the DB (`amn_settings.ai_daily_cap`, default 30), not on Render's disk — redeploys can't reset it (lesson from the hadith-translation spend).
- **Givers:** any signed-up user can ask to help (org name in Profile); admin approves in People (`set_giver`) → role donor + `giver_approved`. Feed = `open_requests()` (only `listed` requests, admin toggles "Show to approved givers"), every card labelled "Not verified by AM Network". "I want to help" → `make_offer`; admin sees `list_offers()` and connects people by hand.
- **SQL:** `supabase/matching.sql` (additive, safe to re-run; tested on local Postgres). Setup steps incl. secret generator on `amnetwork.io/supabase/`. Render env: `AMN_SVC_SECRET`, `SUPABASE_URL`, `SUPABASE_KEY` (publishable), `AI_REVIEW_ENABLED=1`, `ANTHROPIC_API_KEY`. Tests: `ai_scoring/test_review.py`.
- **Part 2 (`supabase/matching-2.sql`, 24 Nov):** applicant e-mail on intake and giver e-mail on listing (only if notify.sql + Vault key exist — the founder chose NO e-mail notifications for now, so these stay silent), `contact_consent` from the form, duplicate-story spotting (`story_hash`, `dup_of` → red warning + AI red flag), admin `connect_offer` (giver then sees applicant's first name + e-mail under "My contacts" via `my_connections()`), admin `delete_request` (not if a payout exists). Approval rule in matching.sql: a check recommending help OR a connected giver.
- **Cabinet admin UI (24 Nov):** each request has Edit / Copy (anonymised text to send to a charity) / Delete; list shows matching stages (new → shown to givers → someone wants to help → connected; rejected/paid) instead of the old verification statuses.
- **Part 3 (`supabase/matching-3.sql`, 25 Nov):** translations of the masked story (AI review returns `story_translation` en/ru; other languages via backend `/requests/translate`, cached in `applications.story_tr`, daily cap `translate_daily_cap` default 100 in `amn_ai_log`); `/apply/` optional WhatsApp/Telegram number + preferred channel (admin only, never givers or AI); admin pastes applicant `answers` → fed into the next AI review; **secure chat** (`chats`, `chat_messages`, RLS on with no table grants — only SECURITY DEFINER RPCs): admin `open_chat(offer)` returns a 48-hex secret link `amnetwork.io/chat/#<token>` (only its SHA-256 stored, fragment never reaches servers, removed from the address bar), applicant uses `chat_view/chat_post/chat_report`, giver/admin `my_chats/chat_view_my/chat_post_my`, admin `chat_close`; 30 msgs/hour/side, 90-day expiry. **Admin two-step login:** once the admin has a verified TOTP factor, `is_admin()` requires AAL2 — cabinet Profile has "Two-step login" (QR enrol), and an admin at AAL1 gets a code prompt.
- **Admin UI v2 (25 Nov):** inbox cards (flag, AI category, need dot, language, days waiting, ⚠ duplicate), request card with tabs Summary / Text (translation + original + answers) / Check (AI checklist with ticks) / Contact (contacts, "Ask the applicant" via WhatsApp/Telegram/e-mail with AI questions prefilled, offers, Connect, Open chat) / Chat; sticky bar Show to givers / Reject / ⋯ (edit, copy, delete); old verifier/payout tools under "Payout and checks".
- **1 Dec 2026 release:** Tajikistan uses the Islamic Centre's official timetable (`prayer-times/data/tj-dushanbe-2026.json`, scraped from shuroiulamo.tj POST /ru/namaz/ntime, + city offsets; `AMN_PRAYER.official()`; 2027 not yet published — re-scrape when it is). Qibla works fully offline (GPS without data, 243 embedded cities, D°M′S″, sun & shadow methods, sun-over-Kaaba dates). Quran: all Quran.com translations (3 Tajik), prayer strip, bookmarks, share ayah text/image, auto-scroll. Dua "By situation" (14 groups of existing items only). `/masjids/` (OpenStreetMap Overpass, no GA). Own anonymous stats: `supabase/stats.sql` (part 5; `track_view` beacon in amn-site.js, no cookies, skips DNT/GPC/cabinet), public `/stats/` with own SVG charts, cabinet Statistics tab. `/offline/` download packs (pages, 30-day prayer times → `amn_offline_times`, all 114 surahs, hadith, dua/names/Hijri/adhan, optional audio) in the `amn-offline-pack-v1` bucket served by sw.js. No ads, no paid features — ever (founder).
- **Prayer-time methods (fixed 30 Nov 2026):** the old `<select>` sent shifted AlAdhan IDs (label "MWL" sent 0 = a sectarian method, "Umm al-Qura" sent 3 = MWL, etc.). Now `amn-prayer-method.js` holds the real IDs, migrates stored settings (`v:2`), and "Automatic" (default) picks the official authority of the visitor's country where AlAdhan has one (SA, AE, KW, QA, Gulf, EG, JO, TR, MY, ID, SG, FR, RU, PK/IN/BD/AF, US/CA, MA, DZ, TN, PT, IR), else MWL. Never offer AlAdhan method 0. Countries without an AlAdhan preset (e.g. Tajikistan, Uzbekistan) need their muftiate's published timetable before we claim local accuracy.
- **Daily features (30 Nov 2026):** `/today/` = the app-style daily home (first tab of the phone tab bar): prayer card + shared tracker (`amn_prayer_tracker_YYYY-MM-DD`), "Have you prayed X?" in the last hour before the next prayer (at-Tirmidhi 413), "Missed Fajr?" after sunrise (al-Bukhari 597, Muslim 684) → make-up list, approximate disliked times (sunrise +15 min, zenith −10 min, sunset −15 min; Muslim 831; "scholars differ"), Monday/Thursday (Muslim 2565, at-Tirmidhi 747), Friday (Abu Dawud 1047, al-Kahf via al-Hakim, the hour: al-Bukhari 935/Muslim 852 with both views Muslim 853 / Abu Dawud 1048 — never claim one minute), white days, Ramadan card (Sha'ban countdown, suhoor/iftar, 30-day fast bar, khatm 20 pages/day, last ten nights, Zakat al-Fitr → givers), dhikr of the day with ring counter, make-up prayers (`amn_qada`), Zakat year/hawl via AlAdhan gToH/hToG (`amn_hawl_start`), and .ics downloads (weekly Fri/Mon-Thu, 30 days of prayer times + "Have you prayed?", hawl) so phones ring without an app. All on-device. `/calendar/` marks Sunnah fasts and no-fasting days (Eids, Tashriq) with hadith refs. `/quran/` has an official Tajweed-colour mode (Quran.com `uthmani_tajweed`, whitelisted & rebuilt, legend = rule names only; we never author tajweed explanations — founder: anything about the Quran must come from an authentic source).
- **Bedtime reminder after Isha (2 Dec 2026, founder's idea):** `/today/` shows a "Time to rest" card from Isha until Fajr (sleep early to wake for Fajr; dua before sleeping «بِاسْمِكَ اللَّهُمَّ أَمُوْتُ وَأَحْيَا»; Abu Barzah paraphrase — the Prophet ﷺ disliked sleeping before Isha and talking after it, al-Bukhari 568, Muslim 647) and the waking dua from Fajr until sunrise. Both duas are the fitrahive/dua-dhikr entries used on `/dua/` (Arabic, transliteration, translations; AI translations labelled), cited **al-Bukhari 6324 (also 6312, 6314), from Hudhayfa** — checked against the hadith text; the dataset's "Bukhari 6327" for the waking dua is wrong (6327 is a different hadith), don't copy it. The 30-day prayer .ics has an optional bedtime event at Isha + 10/20/30/45 min (default 20, `amn_bedtime_min`, `amn_ics_bedtime`). Real Web Push: opt-in toggle on `/prayer-times/` next to the Friday one; `amn-push.js` (shared by both pages; one subscription, kinds `jumua`/`bedtime` in `amn_push_kinds`) sends the next ≤30 local Isha times as UTC seconds + offset on opt-in and re-sends when stale (>20 h) or place/method/offset/language/time zone changed. Backend validates (≤40, now..+40 days, ≥12 h apart, offset 0–120), stores them in the `bedtime` table of `push_store.py`, and `/push/dispatch` sends each once, skips any more than 60 min late, never two within 6 h, opening `/today/`; Friday bookkeeping is separate and unchanged. The cron now runs every 10 minutes (GitHub may delay runs 5–15 min or skip some). The server never computes prayer times and never gets the location.
- **Anti-fraud + easy form (7 Dec 2026):** `/apply/` redesigned (progress bar, big chips, draft in `amn_apply_draft_v1`, inline errors — no alert(), story counter, documents marked "* not required — raises your chances; a charity will contact you and check", "I confirm it is true" tick → `truth_confirmed`, optional Follow block after sending). E-mail code: backend `POST /requests/code` (Resend API, `ai_scoring/antifraud.py`), codes hashed in Supabase (`supabase/matching-7.sql`, part 9), enforced only when Render `EMAIL_VERIFY_ENABLED=1` (+ `RESEND_API_KEY`, `FRAUD_SALT`); phone-only requests skip it. Part 9 also flags identical (`dup_of`) and similar texts (pg_trgm ≥0.6 → `similar_to`, `similar_pct`; givers see only a neutral warning) and same network/device (salted hashes in `amn_app_origin`, admin only). Applicant replies are signed "AM Network Team"; letters to charities in the founder's name + LinkedIn (`.private/outreach/daily.md`).
- **Outreach focus (founder, 9 Dec 2026):** charities of all countries may receive requests, but the emphasis is Zakat, Sadaqah and Islamic giving — Islamic charities/zakat bodies first; secular ones where Islamic givers are missing. Daily mail + outreach routine: `.private/outreach/daily.md`, log `.private/outreach/log.md`, reply rules `.private/outreach/replies.md`. Never offer calls unless asked.
- **App (Q1 2027) must-haves from the founder:** local prayer notifications with adhan (recordings only with permission/licence), "Have you prayed?", Friday/Mon-Thu reminders, a bedtime reminder a few minutes after local Isha with the dua before sleeping (as a local notification computed on the phone — no server round-trip), home-screen widgets (next prayer, ayah of the day, dhikr counter, Hijri date), Ramadan mode, daily request card. A public "request of the day" needs an extra applicant consent ("may be shown publicly, anonymised") — today requests are consented only for approved givers.
- **"Alive" release (30 Nov 2026):** homepage hero keeps the mosque photo per language and plays a living loop of the same mosque on top (`media/hero/<lang>.mp4` desktop 1280×720, `<lang>-m.mp4` phone 540×720; MAGI-2 from our own photos, prompt: architecture rigid, only clouds/light move; boomerang loop; skipped on reduced motion, Save-Data or 2G/3G). Live "AI reads a request" demo (`amn-demo.js`, `<div data-amn-demo>`): six made-up requests (Yemen/ar, Bangladesh/bn, Niger/fr, Tajikistan/tg, Pakistan/ur, Indonesia/id), always one in a language other than the reader's, clearly labelled "Mock-up · a made-up request"; all text is our own HTML in 10 languages. `/demo/` = mock giver cabinet for charities. Phones get an app-style bottom tab bar from `amn-site.js` (Home · Quran · Apply · Tools · Cabinet; not on /cabinet/ or /chat/), and every page opts into cross-document View Transitions. A full old-model sweep ran the same day (cabinet labels, transparency, deck, academy, updates, assistant).
- **Homepage hero stays the mosque photo per language** (founder, 30 Nov 2026: a painted scene hero was tried and rejected — do not replace it).
- **Tool pages redesign (30 Nov 2026):** Quran, prayer times, calendar and tasbeeh open with a painted "scene" header (own Higgsfield art in `img/scenes/*-720|1200.webp`, no people, no text; mirrored in RTL). Prayer times picks dawn/day/sunset/night by the real prayer times and floats the next-prayer card over the scene. Quran list: number in an eight-pointed star, Arabic name on the right, source note folded into a chip. Calendar: Hijri month grid (AlAdhan `hToGCalendar`) with Gregorian dates, Fridays, observance dots and the moon's course across the month. Founder's rule: take ideas from references, never copy someone else's design.
- **Audit fixes (30 Nov 2026):** an outside audit found the raw HTML fallbacks and meta descriptions still described the old in-person-volunteer model (what Google and AI bots read). Fixed site-wide; investors, ai_scoring, terms, privacy, zakat rewritten to the new model in 10 languages. New page `/verification/` ("How requests are checked": who does what, the 7 stages, what "Not verified by AM Network" means, what the hash-chained report proves and does not). `supabase/matching-4.sql` writes every stage (ai_reviewed, listed, offer, offer_connected/helped/closed, chat_opened/closed) into `events` with `detail.by` = ai/admin/giver; the cabinet history shows "by whom". Rule: never show "verified" without saying who checked, when and how. When editing a page, keep the HTML fallback text equal to T.en.
- **Homepage v4 (24 Nov, founder chose variant A):** two "doors" (help / need help), live numbers from `match_stats()` shown only from 10 requests, one-figure problem block, timeline steps, tools once (carousel + "All tools" sheet from `amn-site.js`), join block instead of the waitlist. Logo everywhere = emblem in a turning gold ring + "AM NETWORK" in Cinzel (swapped in by `amn-site.js`); icons = round gold-ring medallions site-wide. In the future app the home should look like variant B (app-style tiles + bottom tabs).
- **Language audit (24 Nov):** 5 reviewers, 236 fixes in 10 languages. Tajik is the weakest — get a native speaker to read it before big launches.
- Real applications that arrived by email before this (Egypt, Uzbekistan) contain personal data — never put them in the repo.

- **Security audit (22 Dec 2026):** ⚠️ **This repository is PUBLIC and GitHub Pages serves every file in it** (`amnetwork.io/docs/...`). Never commit internal papers, negotiations, legal/personal plans or anyone's private e-mail: they live in `.private/` (git-ignored; the founder has the zip). Render sits behind Cloudflare: `X-Forwarded-For` ends with "<caller>, <Cloudflare edge>", so `TRUSTED_PROXY_HOPS=2` (with 1 no per-client limit ever fired and the "same network" marks were false). Push endpoints are allow-listed (`is_push_endpoint`). `supabase/matching-10.sql` = part 12 (direct writes cannot set ref/id/date/translation/foreign e-mail; giver's name locked after approval; `amn_mask` covers Arabic/Persian digits, links, @names) — run on the live database 24 Dec 2026. `/cabinet/`, `/chat/`, `/status/` run with `script-src 'self'`: their code is in `cabinet/cabinet.js`, `chat/chat.js`, `status/status.js` + `vendor/amn-guard.js` (theme, no framing) — no inline scripts or `on…=` attributes there, and bump `?v=` in the HTML after every edit of those files.

- **Language of a first visit (24 Dec 2026):** `amn-lang.js` is the first script on every page: once per browser it sets `amn_lang` from the phone's languages (uz/kk/ky → ru, unsupported → en) and marks `amn_lang_auto`; after that only the language menu changes it. Before, everyone started in English (cabinet: Russian). Every new page must load it before its own scripts.

- **Hadith fix, Revive the Sunnah, fuller Names (24 Dec 2026):** the founder's brother opened Hadith in Tajik and got English text (the Tajik Bukhari hid in a 4th tab). Now `/hadith/` starts with "Hadiths with explanation" (`hadith/enc.js`): human translations with explanation and lessons, live from **HadeethEnc.com** (free with credit, text unchanged; id index in `hadith/data/enc/`, `skip.json` leaves out texts that name a school or sect) — en 2247, ru 2171, tj 711, ar 3471, id 2186, tr 2085, zh 2177, ms 147, fr 1724, de 614. Tajik has one Bukhari tab (Orifi, 2230). A book without a translation says so once and offers its hadiths in the reader's language. Still English in full: Muslim (tj/zh/ms/de), Bukhari (zh/ms/de), Tirmidhi (zh/ms/fr/de). `/sunnah/` = 40 forgotten sunnahs (our choice, sahih/hasan only; marks in `amn_sunnah`; `sunnah/day.js` = "Sunnah of the day" on `/today/`). `/names/`: explanation of each Name from **TerminologyEnc.com**, verses (live from Quran.com, every reference checked against the text), duas, hadiths, and 30 more Names. AI translations (gaps in tj/ms/fr/de, ten explanations in zh) are labelled. Notes in the three `data/README.md`; test `tests/sunnah-names-data.test.cjs`.

- **Games (24 Dec 2026, founder's idea):** `/city/` = **Amanah City**, a realistic 3D city builder (three.js, own code in `city/src`, built with `city/build.sh`, see `city/README.md`): a separate installable product that belongs to AM Network. Day/night, river and snow mountains, 14 buildings, cars; economy with jobs, water, food, power; Zakat fund filled once a lunar year, requests that must be checked before helping, waqf, interest-free loan, 8 goals, link to real requests (`/givers/`). `/games/` = hub plus five small games (`games/games.js`): build the ayah (Quran.com words and audio), Names and meanings, the path of Zakat (12 cases, 9:60), garden of good deeds (`amn_sunnah` marks), five questions a day (made only from data already on the site). Rules: no gambling, prizes by chance, purchases, ads, music, faces; a learning game, not a fatwa; everything on the device. **Version 2 (same day):** six levels (settlement → village → town → city with elections → country with five regions → world with six invented countries), harder economy (materials, goods, power, city fee, programmes), decisions, seasons, smoke, boats; works offline and in the app (`amn-game-v1` cache, Back button). Texts in `city/i18n` and `games/i18n` (10 languages; tj/ar/id/tr/zh/ms/fr/de not yet read by native speakers). **Version 3, "Live a life" (25 Dec 2026):** a second mode next to "Build a country": choose who, age 4–60, dream and one of 23 real cities from OpenStreetMap (or any city by search), then live: kindergarten, school, study, 20 professions, own business, interest-free bank, nikah and children, professions incl. athlete, footballer, diplomat, elections up to leading the country (founder, 25 Dec 2026: never use the word "president" in the game or its texts, in any language), creative mode (change houses, plant trees), flights between real airports (every city has its airport in 3D from the real layout, planes in flag colours, a film of the flight), the last page with Muslim 1631. Typical cars, taxis and facades per city without brands or airline names; models and textures from Higgsfield (`city/tools`). Rules and licences: `city/README.md`, tests `tests/city-life.test.cjs`. **Version 4 (25 Dec 2026, founder: real physics, Dushanbe first, no stinginess with quality):** Dushanbe drawn after his photos and videos (`city/src/dush.js`), real relief and city to the horizon for all 23 cities (`city/src/wide.js`, `city/data/wide`), solid walls, trees, cars and people (`phys.js`, `drive.js`), full control of the car with a view from the seat (`controls.js`), taxi, honest car rental, jump, sit, salam, swimming. Planned and agreed with him: dents and health after accidents, calm time and seasons, a time limit for children (30/60 min, two notices, then closed for 2–3 hours), real wages per country, a phone with the AM Network app inside, mosque with Friday prayer, doors and interiors, city buses, own flying. Tests: `tests/city-sim.test.cjs`. **Version 5 (26 Dec 2026, founder sent a browser ride through New York as the level to reach):** every city opens from the sky (real houses and streets light up while loading, names in 10 languages, the camera flies down to the hero: `intro.js`, `data/wide/n_*.json`), film camera and long shadows (`post.js`, `far.js`), scanned floors, kerbs and round crossings (`pave.js`), calm time with calendar, weather and seasons (`day.js`), a time limit for children (`kid.js`), accidents with dents and hospital (`wreck.js`), the home with the parents and the airport from inside (`indoors.js`). Never show a painted picture as if it were a real city. **Version 6 (26 Dec 2026):** living street: own traffic with lanes, smooth turns, right of way and indicators (`traffic.js`), traffic lights with seconds, shop signs, bus stops, passers-by who talk (`talk.js`, prepared texts), sounds without music (`sound.js`), light of lamps at night, smooth dark roads and yellow-black kerbs of Dushanbe. The founder rejected the opening with little lights on a dark map: the opening shows a photo-like picture of the city (`city/img/city/`, Higgsfield, labelled as AI, checked against the real place), then the flight from the sky. Dushanbe carries the badge VIP, the other cities "in progress, open to play". **Version 7 (26 Dec 2026):** the whole of Dushanbe (12.5 × 16 km, 740 squares of 500 m in `city/data/t`, made by `tools/fetch-town.mjs`, `cut-town.mjs`, `town-places.mjs`): nine squares round the hero make a window that grows in the background and is swapped while one drives (`tiles.js`, `street.js` stand/take/grow); districts Sino, Firdavsi, Shohmansur, Somoni, 21 places, a map of the whole town (`townui.js`); the hero's own car on its way and the taxi use the lanes of the traffic, a walker is led over pavements and crossings (`pilot.js`); wide streets drawn on the map as two lines are set side by side (`dual.js`); the hero's phone with AM Network pages (`phone*.js`); the mosque from inside; real CC0 recordings for engines, nature, markets (`sound.js`, `city/snd`) and voices in ten languages (Higgsfield, own voices "Hamza" and "Khadija"); a new entry for children: a card with the date of birth without a hint what it is for, a second question some minutes later, a parent page with a code (`kid.js`, `tests/city-kid.test.cjs`). **Never tell the player what the date of birth changes; only the parent page explains it** (founder, 26 Dec 2026). **Version 8 (26 Dec 2026):** a real car (`city/src/auto.js`, model CC BY 4.0, authors on `/city/credits.html`): the hero opens the door, sits down, belts up, starts it and drives with his hands on the wheel (`rider.js`); real gears, tyres and brakes (`drive.js`, `tests/city-drive.test.cjs`), a wheel that the finger turns in a circle, live mirrors, the map on the screen of the car, recorded starters and horns; the button "Get behind the wheel" on the first screen starts a test drive that saves nothing. **Version 9 (26 Dec 2026):** every house of Dushanbe: Overture Maps (ODbL) and heights from 3D-GloBFP (CC BY 4.0) because Google Maps and 2GIS may not be copied; 111,142 houses instead of 41,387, walls and gates of the mahalla (`yards.js`), four facades and three kinds of roofs for family houses, a real 165 m flagpole (`mast.js`), the six social networks in the hero's phone (hidden for young players). **Version 10 (26 Dec 2026):** the founder could not get into the mosque: now every real mosque, school, clinic, market of the map and the real airport terminal has a visible door, one walks in without a card (`doors.js`); the hero drives a detailed sedan (CC BY model, makers' marks removed, `tools/real.mjs`), eleven real cars in the traffic with see-through windows, drivers and number plates (`tools/traffic.mjs`, `cars.js`), live reflections of the street (`sheen.js`), sharp enlargement on phones (FSR 1.0 in `post.js`). The page forbids WebAssembly (CSP): decoders must be plain JavaScript. Founder, 26 Dec 2026: no AM Network logo on the steering wheel; all actions must be really done by the hero, not only buttons; all Higgsfield credits may be used for the game. **Version 11 (28 Dec 2026, in the development branch, NOT published):** the founder sent a video with six techniques as the look he wants: wet roads mirror the street (`mirror.js`), garlands (`garland.js`), light in the air and colours of a film (`post.js`), never fewer than 720 points across (`World.hd`), a second car with a cabin. **From now on: work in the development branch, no merge into `main` and no publishing of the game without his word.** The two games are split (Amanah Life, Amanah City); plan, owners and journal for Claude and Codex: `AMANAH_LIFE_MASTER_PLAN.md`.

- **"Help one family", consent, Tajik lessons and hadiths (published 29 Dec 2026; part 13 installed):** `/family/` shows short texts about people who ticked a separate, optional box (`/apply/` step 5 `s5_public`, or `/status/` with number + contact; taken back there at any time). `supabase/matching-11.sql` = part 13 (`public_consent`, `public_on`, `public_code`, `public_text`; RPCs `set_public_consent`, `request_public`, `admin_public`, `public_requests`, `want_to_help`, `my_interest`, `list_interest`; `set_giver` turns wishes into offers). Nothing appears by itself: the admin reads the text on the request card (tab Summary) and switches it on; the backend `/requests/public-translate` puts it into the other languages once. Never on the page: name, photo, town, income, contacts, AMN number. Path of a visitor: `/family/` → `/cabinet/#help/CODE` → sign up → "Send my wish" → admin approves under Offers. AM Academy lessons now exist in Tajik (`academy/content/tj/`). Corrected in all languages: al-Bukhari 2270 is Allah's own word ("I will be the opponent of three"), Abu Dawud 3383 is marked as disputed. Sahih Muslim in Tajik: books 12, 13, 14 only (`hadith/data/ai/tj/muslim.json`). No outreach in Germany (founder, 29 Dec 2026). `supabase/matching-12.sql` = part 14: a one-time letter asking applicants for this consent (notice kind `public_ask`, button in the bulk bar of All requests; once per address, 70 a day because Resend's free plan allows 100, sent from contact@).

### Integrations working
- **Waitlist / Apply → Web3Forms only (checked October 2026):** both forms post to `api.web3forms.com` behind hCaptcha and arrive as emails. Nothing is written to Google Sheets anymore — the old Apps Script path was removed from the frontend. `apps_script_apply.gs` remains in the repo only as reference code. If a spreadsheet is wanted again, it needs a new deployment; never commit its `/exec` URL (it is an unauthenticated write endpoint — see docs/security-deployment.md). The old URLs leaked in git history must stay archived.
- **Email delivery:** web3forms.com (both forms)
- **Analytics:** Google Analytics GA4 (G-G4GSRVJB5M)
- **PWA:** manifest.json + sw.js, installable on mobile
- **SEO:** og-image.jpg (1200×630), sitemap.xml, JSON-LD schema
- **Google Search Console:** verified, pages indexed ✅

### Backend (ai_scoring/, deployed on Render at amnetwork.onrender.com)
- Flask API behind a shared rate-limit budget (security.py — 6/min, 60/hour per client, 3 concurrent, 200/day global; SQLite-backed, fails closed). `/chat` (homepage assistant), `/academy/explain`, `/academy/chrome`, `/academy/apply` all share this budget.
- ⚠️ **Live hadith translation is OFF (October 2026).** It drained the Anthropic balance: the translation cache and the daily cap lived on Render's ephemeral disk, so both reset on every deploy and idle spin-down and the same hadiths were paid for repeatedly. The frontend flag `HADITH_LIVE_TRANSLATE = false` (hadith/index.html) and the backend env gate `HADITH_TRANSLATE_ENABLED=1` (api.py, returns 410 otherwise) both keep it off. Translations now ship only as static files in `hadith/data/` (ru Tirmidhi from the CC0 i-muslim corpus; tj Bukhari abridged by Orifi; tj Tirmidhi AI-translated in-house in October 2026, `hadith/data/ai/tj/`, labelled unverified); uncovered hadiths show English with the fallback note. Do not turn it back on without a persistent disk and a hard spend cap.
- `/hadith/translate` (added September 2026, now disabled — see above): on-demand hadith translation for languages the dataset doesn't cover. Deliberately NOT gated by the shared budget on a cache hit — only a genuine cache miss (a hadith+language never translated before) consumes a budget slot, so heavy browsing of already-cached content never competes with a live /chat user. Cache is `translate_cache.py`, a separate persistent SQLite file (`TRANSLATE_CACHE_DB_PATH`, defaults elsewhere in tmp) keyed by (lang, sha256(source text)) — survives worker restarts, unlike the in-memory `_explain_cache`/`_chrome_cache` dicts used by the Academy routes.
- `/score` (rule-based, no AI, unlimited) and `/quran/reciters`, `/quran/audio/*` (no AI) are not part of that budget.
- `/push/subscribe`, `/push/unsubscribe`, `/push/public-key`, `/push/dispatch` — the Friday reminder (`push_store.py`, `push_send.py`). `/push/dispatch` is guarded by `PUSH_DISPATCH_TOKEN` compared in constant time and is the one POST route exempt from the global JSON-body validator, since the cron sends a header and no body.
- **`Dockerfile` copies source files by name.** Add a module without adding it there and the container dies on startup with `ModuleNotFoundError` and the Render deploy fails — this has now happened twice. `python test_dockerfile.py` checks it; run it before pushing backend changes.
- **`TRUSTED_PROXY_HOPS=2` is set in the Dockerfile**, not in code (caller, then Cloudflare's edge — measured live 22 Dec 2026; see the security audit note). Must stay 0 anywhere the app is exposed directly.

### Tests (ai_scoring/)
`test_security.py` (rate limits, proxy identity, concurrency), `test_push.py` (who is due for a reminder, local-Friday logic, dispatch auth), `test_dockerfile.py` (image completeness), `test_api.py` (live HTTP). All runnable with plain `python <file>`.

### Code prototypes (not deployed)
- `/contracts/` — Solidity smart contracts (AMZakatPool.sol), audit-ready, NOT on mainnet
- `/ai_scoring/scorer.py` + `ml_model.py` — Python scoring engine, full ML model, NOT exposed as API

### Assets
- All PWA icons (144/152/180/192/512px) — beige background, clean circular edges ✅
- Favicons (16/32px + .ico + apple-touch-icon) — coin logo only ✅
- og-image.jpg ✅

## Next Priority Tasks

- [x] **Founder photo** — founder chose NO photo on the site (1 Dec 2026): /team/ shows the AM emblem, name, role, bio and LinkedIn; founder.jpg/webp deleted. Do not add a photo back.
- [ ] **Email notifications for Apply form** — auto-email applicant with reference number (Apps Script code ready, needs deployment)
- [ ] **Technical Co-Founder / CTO** — Solidity + Web3 + AI/ML, equity-based
- [ ] **Sharia Advisory Board** — formal fatwa process
- [ ] **Legal Registration** — UAE ADGM or Malaysia Labuan (~$1,500–5,000)
- [ ] **Academy course content in the other 7 languages** — chrome UI + full lesson curriculum currently only exist in en/ru/ar; needs extending to tj/id/tr/zh/ms/fr/de alongside the rest of the site
- [ ] **Real background push notifications** — a backend scheduler + Web Push (VAPID), needed for: a Friday "hour of accepted du'a" reminder (two scholarly opinions exist — from the imam mounting the minbar to the end of prayer, or the last hour before Maghrib; cite the hadith source properly, same accuracy bar as the Quran section, don't state it from our own authority) and when Sadaqah is most valuable on Friday — both are date/location-relative, not a fixed clock time; and a Ramadan-specific campaign (similar to what was run informally in a past Ramadan). The Ayah of the Day reminder that used to motivate this is gone (section removed), but the Friday/Ramadan use case still stands on its own.
- [x] **Hadith Collection translation for languages it doesn't cover** — founder chose on-demand backend translation + cache (over bulk pre-translating ~19,000 hadiths). Built and deployed: `/hadith/translate` backend endpoint (see Backend section) + frontend progressive upgrade in `/hadith/`. Each hadith is translated (and billed) once per language, ever, then served from cache to everyone after.
- [x] Dua & Dhikr AI translation for all 8 non-dataset languages (ar/ru/tj/tr/zh/ms/fr/de) — done, live under `/dua/data/ai/`, honestly labeled
- [x] Prayer tracker, Hadith Collection, and Dua & Dhikr collection — built earlier this project; Ayah of the Day was built earlier too and then removed per founder's request (September 2026)

## Website — Section IDs

- `#top` Hero · `#how` How it works · `#products` Products
- `#use-case` Real Impact · `#trust` Trust · `#market` Market
- `#roadmap` Roadmap teaser (full page: `/roadmap/`) · `#partners` Ecosystem
- `#faq` FAQ teaser (full page: `/faq/`) · `#team` Team teaser (full page: `/team/`)
- `#countdown` Countdown · `#waitlist` Waitlist
- `#community` Join Community (social cards)

## GitHub

- **Repo:** akbaramirov01-star/AMNetwork
- **Main branch:** main (live site)
- **Working branch:** main — работаем напрямую, без PR
- **GA ID:** G-G4GSRVJB5M

## Founder Quote

> "Я хочу создать что-то полезное и служащее Умме. Продукт или систему, которая станет причиной того, что Всевышний Аллах вознаградит нас и смилуется над нами. Да поможет нам Всевышний Аллах в этом благом деле. Амин!"

## How to Continue in Claude Code

```
Read CLAUDE.md — I am Akbar, founder of AM Network.
Continue where we left off. Next task: [describe current task]
```

*Last updated: September 2026 (mid-session: Mushaf word-highlight fix, Zakat/Apply/Academy nav dropdowns added, Ayah of the Day removed, Dua & Dhikr AI translations complete for all 8 missing languages, on-demand cached AI translation live for the Hadith Collection, full-site audit fixed [French language gap, proxy-trust off-by-one, crash-on-bad-env-var, leaked error internals, missing rate limits on `/push/unsubscribe` and `/quran/reciters`+`/quran/audio/*`, SW not registered on academy/investors/updates, `/quran/` missing from offline precache], offline Quran-by-surah saving shipped)*

<!-- post-compact-recovery-start -->
## Session Recovery (auto-generated by context-recovery hook)

**Branch:** claude/website-review-feedback-Od5gA

**Recent commits:**
- 87e527a City: doors of real houses (every mosque, the real terminal), one walks in; real cars in the traffic; plain steering wheel (work in progress)
- 25f42dd City: every house of Dushanbe, walls and gates of the mahalla, a real flagpole (20261226j)
- 953b76c City: the social networks of AM Network in the phone of the hero
- 7b41039 City: get into a real car, drive it with a turning wheel, test drive from the first screen (20261226i)
- 3203fd0 City: driving with a real gearbox, tyres and a turning steering wheel, own sounds of the cars, blades of grass (work in progress)

**In-progress files (96):**
- city/city.js
- city/files.json
- city/index.html
- city/m/ev.glb
- city/m/ev.lod.glb
- city/m/evsuv.glb
- city/m/evsuv.lod.glb
- city/m/gt.glb
- city/m/gt.lod.glb
- city/m/hatch.glb
- city/m/hatch.lod.glb
- city/m/hatch90.glb
- city/m/hatch90.lod.glb
- city/m/lux.glb
- city/m/lux.lod.glb
- city/m/saab.glb
- city/m/saab.lod.glb
- city/m/sedan.glb
- city/m/sedan.lod.glb
- city/m/sedan90.glb
- city/m/sedan90.lod.glb
- city/m/suv.glb
- city/m/suv.lod.glb
- city/m/van.glb
- city/m/van.lod.glb
- city/src/actors.js
- city/src/assets.gen.js
- city/src/auto.js
- city/src/cars.js
- city/src/drive.js
- city/src/hands.js
- city/src/inside.js
- city/src/lifeui.js
- city/src/main.js
- city/src/post.js
- city/src/rider.js
- city/src/sound.js
- city/src/street.js
- city/src/world.js
- city/src/wreck.js
- city/tools/cabin.mjs
- city/tools/real-cars.mjs
- city/tools/real.mjs
- city/tools/traffic-cars.mjs
- [truncated — 52 more files]

**Project reminders:**
- Verify the file content before claiming an edit is done
- Run tests before declaring task complete
- Re-read CLAUDE.md if you're unsure of project conventions

**Hook generated:** 2026-12-26 17:06:07 UTC
<!-- post-compact-recovery-end -->
