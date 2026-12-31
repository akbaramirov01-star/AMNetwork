# AM Network app — technical design (Android + iOS, Q1 2027)

Status: Android project builds since 1 Jan 2027 (widgets, notifications, icon: `app/native/`, `npm run build:android`); iOS not built yet. Plain-language version for the founder: `docs/app/README.md`.
This supersedes the TWA-only plan in `docs/store-release.md` (that file still has the old
`io.amnetwork.twa` id and store copy written for the 20 Nov in-person-volunteer model; use it only
for the Data-safety notes and the Apple donation note).

## 1. Goal

Almost every change must reach users **without a store update**. So the app is a thin native shell
that shows the live site `https://amnetwork.io`, plus a small, stable set of native features that the
web cannot do well on phones. Design, texts, pages, the Quran/hadith/dua readers, the cabinet,
`/apply/`, the AI assistant, translations — all ship by pushing to `main`, exactly like today.

| Ships with a website deploy (no store review) | Needs a new store build |
|---|---|
| All pages, design, languages, new tools, bug fixes | Adding or upgrading a native plugin (package.json) |
| `app/bridge/amn-native.js` — *what* we notify, when, with which text | Notification sounds (adhan file), small notification icon |
| Which prayers notify, Friday/Mon-Thu wording and times | Home-screen widgets (native code) |
| Deep-link handling, share texts, opt-in UI | App icon, splash, app name, permissions, `capacitor.config.json` |
| Offline behaviour of the site (sw.js, `/offline/` packs) | Background prayer-time refresh (background runner) |
| Store screenshots (uploaded by hand anyway) | Universal-link / App-Link domain list (entitlements) |

Rule of thumb: the shell should be rebuilt **rarely** (a few times a year). Keep logic in the bridge
(served from the site), keep the native side dumb.

## 2. Options compared

| | Android TWA (Bubblewrap) | Capacitor (Android + iOS) — **recommended** |
|---|---|---|
| What it is | Chrome tab without UI, verified by assetlinks | Native app with a system WebView + native plugins |
| iOS | Not possible (no TWA on iOS) | Same project, same bridge |
| Updates | Instant (it is Chrome) | Instant for web content (`server.url`) |
| Local notifications with custom sound | No (only Web Push; no adhan sound, no exact time offline) | Yes — `@capacitor/local-notifications`, exact alarms, own sound per channel |
| Widgets | No | Yes, as native extensions later (Android App Widget / iOS WidgetKit) |
| Share sheet | Web Share works in Chrome | `@capacitor/share` (Android WebView has no Web Share) |
| Deep links | Yes (assetlinks) | Yes (App Links + Universal Links) |
| Offline | Site service worker | Site service worker (Android; iOS needs App-Bound Domains) + bundled `errorPath` page |
| Apple 4.2 risk | n/a | Mitigated by real native features (see §5) |
| Effort | Lowest | Low–medium; one codebase for both stores |

Decision: **Capacitor for both platforms** with `server.url = https://amnetwork.io`. A TWA would cover
Android only and cannot ring the adhan at prayer time without the network, which is the founder's
first must-have.

Honest caveat: Capacitor's docs label `server.url` "intended for live reload, not for production".
It works in production (many apps ship this way) but it means: (a) the WebView origin is
`https://amnetwork.io`, so the site's own storage/service worker/CSP apply; (b) Capacitor injects its
native bridge into that origin; (c) if the site is down, the app shows `www/index.html`. We accept
this because instant updates are the whole point. The fallback, if Apple ever objects, is the same
project with a bundled `www/` start page that links into the site — no other change.

## 3. Architecture

```
┌──────────────── phone ────────────────────────────────────────────┐
│ Native shell (app/, Capacitor 8)                                  │
│  • WebView → https://amnetwork.io  (allowNavigation: our hosts)   │
│  • plugins: LocalNotifications, Share, App, SplashScreen,         │
│    StatusBar (+ core SystemBars)                                  │
│  • bundled: www/index.html (offline/error), www/adhan.caf (iOS),  │
│    res/raw/adhan.mp3 + ic_stat_amn (Android)                      │
│       ▲ window.Capacitor (injected)                               │
│       │                                                           │
│ Website (GitHub Pages, deploy = git push)                         │
│  • /app/bridge/amn-native.js  → window.AMN_NATIVE                 │
│  • /app/bridge/capacitor-core.js (registerPlugin, self-hosted)    │
│  • localStorage: amn_offline_times, amn_today_tim, amn_lang …     │
└───────────────────────────────────────────────────────────────────┘
```

### 3.1 Detecting the app
* `window.Capacitor.isNativePlatform()` is true only inside the app (Capacitor injects it).
* `AMN_NATIVE.isApp` / `AMN_NATIVE.platform` (`android`|`ios`|`web`) after loading the bridge.
* The User-Agent ends with `AMNetworkApp/1` (config `appendUserAgent`) — useful for our own stats
  (`track_view` could record `source=app`) and for hiding things like the PWA install prompt.
* The bridge adds `html.amn-app` and `html.amn-app-ios|android` classes for CSS.

### 3.2 The bridge (`app/bridge/amn-native.js`)
Safe to include on every page: in a browser it does nothing. Inside the app it:
1. loads `/app/bridge/capacitor-core.js` (a verbatim copy of `@capacitor/core@8.3.7/dist/capacitor.js`;
   the native side injects `window.Capacitor` + `PluginHeaders` but not `registerPlugin`);
2. registers listeners: `appUrlOpen` (deep link → same path in the WebView), `resume` (top up
   notifications), notification tap → `extra.url` (default `/today/`);
3. hides the splash screen once the page is up;
4. exposes `AMN_NATIVE.enablePrayerNotifications(opts)`, `disablePrayerNotifications()`,
   `reschedule()`, `askExactAlarms()`, `share({title,text,url})`, `prefs()`, `timetable()`, `plugin(name)`.

To wire it (web-only change, do it when the app is about to ship):
`<script src="/app/bridge/amn-native.js" defer></script>` in `amn-site.js`'s shared loader (or on
`/today/` and `/prayer-times/`), plus an "Adhan notifications" toggle that calls
`AMN_NATIVE.enablePrayerNotifications({ strings })` from a tap (permission prompts need a gesture).
Add `/app/bridge/*.js` to `sw.js` precache so the bridge also works offline.

### 3.3 Prayer notifications
Source of times (both already written by the site):
* `amn_offline_times` (from `/offline/`): `{days:{'YYYY-MM-DD':{Fajr,Sunrise,Dhuhr,Asr,Maghrib,Isha}}, …}`,
  31 days, `'HH:MM'` local. Preferred.
* `amn_today_tim` (from `/today/`): `{day, t, tom, label, off}` — today + tomorrow. Fallback.
* Times honour the visitor's method choice, including the Tajikistan official timetable, because
  the site computed them. The bridge never recomputes or edits times.
* Times are wall-clock times of the chosen place; we schedule them in the phone's time zone. If the
  phone is in another time zone than the saved place, the site must refresh the place first.

What is scheduled:
* each enabled prayer at its time — title `"<prayer name> · HH:MM"`, body = place label;
* **Fajr never uses the adhan recording** (it has no «الصلاة خير من النوم»; same rule as
  `FAJR_ADHAN = null` on `/today/`). Fajr uses the normal notification sound
  (Android channel `prayer-v1`; iOS: a deliberately missing sound name → system default);
* Dhuhr–Isha use channel `adhan-v1` (Android, full recording) / `adhan.caf` (iOS, first 29 s);
* optional "Have you prayed X?" 20 min before X's time ends (Fajr→sunrise, Dhuhr→Asr, Asr→Maghrib,
  Maghrib→Isha; Isha skipped because scholars differ on when it ends) — default **off**;
* weekly: Friday 09:00 (`ics_fri` text), Monday and Thursday 08:00 (`ics_monthu`) — same times
  and wording as the `/today/` .ics downloads; the Friday text names no particular minute.

Platform limits handled in code:
* **iOS: max 64 pending local notifications.** The bridge reserves 3 weekly + 1 spare and fills the
  rest day by day (≈12 days of 5 prayers; ≈7 days with "Have you prayed?" on). It re-schedules on
  every app start and `resume`. A user who never opens the app for two weeks stops getting
  notifications — background refresh (§3.6) fixes that later.
* **iOS: notification sounds longer than 30 s are replaced by the default sound.** Hence the 29 s
  `adhan.caf`. Tapping the notification opens `/today/`, which can play the whole adhan.
* **Android 8+: sound is a property of the channel and is frozen once created.** Channel ids carry
  `-v1`; to change a sound, ship a new file and a new id (`adhan-v2`).
* **Android 12+: exact alarms.** The plugin declares `SCHEDULE_EXACT_ALARM`; on Android 14+ it is
  off by default for new installs, so call `AMN_NATIVE.askExactAlarms()` after enabling (opens
  "Alarms & reminders"). Without it Android may deliver a few minutes late. Play Console asks for
  an exact-alarm declaration — answer: "prayer-time alarms the user sets". Do **not** add
  `USE_EXACT_ALARM` (reserved for alarm-clock/calendar apps; risk of rejection).
* Android keeps ≤ ~500 alarms per app; 31 days × 10 = 310 max. Boot persistence is handled by
  the plugin (`RECEIVE_BOOT_COMPLETED`).
* Ids: `YYMMDD*10 + slot` (0–4 prayers, 5–9 "have you prayed"); weekly 9001–9003.

### 3.4 Adhan recording and licence
`/media/adhan/aaqib-azeez.mp3` — Aaqib Azeez, uploaded by Atcovi, **CC BY-SA 4.0**, Wikimedia Commons.
The 29 s iOS cut is a derivative → it stays CC BY-SA 4.0 and needs the credit in the app (About /
store description) — the site already credits it on `/today/`. `app/scripts/prepare-sounds.sh`
makes both files (ffmpeg). Any other adhan only with written permission or a free licence.

### 3.5 Widgets (later build)
Widgets are native code and cannot read the WebView's localStorage. Plan:
1. a tiny custom plugin `AmnWidgetData.set({json})` that writes to an Android `SharedPreferences`
   file / an iOS App Group (`group.io.amnetwork.app`) — called by the bridge whenever times or the
   tasbeeh count change (bridge change = no store update once the plugin exists);
2. Android `AppWidgetProvider` + iOS WidgetKit extension that render: next prayer + countdown,
   Hijri date, dhikr counter (tap → increments via App Intent / broadcast), ayah of the day.
3. **Ayah of the day must come from an authentic source** (Quran.com text + certified translation,
   fetched exactly as published, never typed or paraphrased by us). The widget caches the day's
   verse JSON fetched by the bridge.
Estimated: 1–2 weeks of native work per platform. Ship v1 without widgets if needed, but keep the
App Group / package id now so the data path exists.

### 3.6 Background refresh (later build)
`@capacitor/background-runner` (4.x, separate JS runtime, no DOM/localStorage) can fetch AlAdhan
`/v1/calendar` for the saved lat/lng once a day and reschedule. It needs the place copied into its
own key-value store by the bridge. For Tajikistan the runner must use the official timetable file
(`/prayer-times/data/tj-dushanbe-2026.json` + offsets) — mirror `AMN_PRAYER.official()`.
Until then: rescheduling on every open + 30 days ahead on Android is good enough.

### 3.7 Deep links
* Android App Links: `/.well-known/assetlinks.json` (package `io.amnetwork.app`, placeholder
  fingerprint). After `npx cap add android`, add to `AndroidManifest.xml` inside the main activity:
  ```xml
  <intent-filter android:autoVerify="true">
    <action android:name="android.intent.action.VIEW" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="android.intent.category.BROWSABLE" />
    <data android:scheme="https" android:host="amnetwork.io" />
  </intent-filter>
  ```
* iOS Universal Links: `/.well-known/apple-app-site-association` (no extension, `TEAMID.io.amnetwork.app`,
  all paths). In Xcode → Signing & Capabilities → Associated Domains: `applinks:amnetwork.io`,
  `webcredentials:amnetwork.io` (lets iOS offer saved cabinet passwords).
* **`.nojekyll` at the repo root is required**: GitHub Pages' Jekyll build drops dot-folders, which
  is why `https://amnetwork.io/.well-known/assetlinks.json` returned 404 until now. The site uses no
  Jekyll features (no `_config.yml`, `_layouts`, front matter or Liquid; `.md` files were already
  served raw), so `.nojekyll` changes nothing else. The repo is public, so serving dot-folders
  (`.github/`, `.claude/skills/`) exposes nothing new.
* GitHub Pages serves the AASA file as `application/octet-stream`. Apple's CDN accepts that in
  practice; verify after deploy with
  `curl -sI https://amnetwork.io/.well-known/apple-app-site-association` and
  `curl -s https://app-site-association.cdn-apple.com/a/v1/amnetwork.io`.

### 3.8 Offline
* Android WebView runs the site's service worker for `amnetwork.io`, so everything sw.js and the
  `/offline/` packs cache works in the app.
* iOS WKWebView runs service workers only with **App-Bound Domains**: Info.plist
  `WKAppBoundDomains = [amnetwork.io, www.amnetwork.io, localhost]` and
  `ios.limitsNavigationsToAppBoundDomains: true` (already in the config). Max 10 domains; other
  hosts open in Safari, API fetches are unaffected.
* If the first launch has no network, Capacitor shows `www/index.html` (`server.errorPath`): our
  styled "no connection" page in 10 languages (phone language), auto-retries when online.

### 3.9 Safe areas / status bar
Capacitor 8 draws Android edge-to-edge and injects `--safe-area-inset-*` CSS variables
(`SystemBars.insetsHandling: "css"`). iOS uses `contentInset: "automatic"` so nothing hides under
the notch even though our pages lack `viewport-fit=cover`. When the site later adds
`viewport-fit=cover` + `env(safe-area-inset-*)` padding, switch iOS to `"never"` in the next build.

## 4. Build commands

Prerequisites: Node 22+ (Capacitor 8 — **not 9**, which came out 30 Nov 2026 and needs Node 24;
upgrade after it has settled), Android Studio (SDK 35+, JDK 21), Xcode 16+ on a Mac or a cloud Mac.

```bash
cd app
npm ci                         # installs the exact versions in package-lock.json
npx cap add android            # creates app/android (git-ignored)
npx cap add ios                # creates app/ios (git-ignored; needs macOS + CocoaPods/SPM)
npm run sounds                 # www/adhan.caf + res/raw/adhan.mp3 + ic_stat_amn.png (needs ffmpeg)
npx @capacitor/assets generate --iconBackgroundColor '#0A1A11' --splashBackgroundColor '#0A1A11'
                               # needs app/assets/icon.png 1024×1024 — see "missing" below
npx cap sync
npx cap open android           # Build → Generate Signed App Bundle (.aab)
npx cap open ios               # Product → Archive → Distribute (TestFlight / App Store)
```

Native edits after `cap add` (keep them in a patch or note — `android/` and `ios/` are git-ignored
so CI can regenerate them; alternatively commit them once they stabilise):
* Android: App-Links intent filter (§3.7); `res/drawable/ic_stat_amn` in proper densities
  (Android Studio → Image Asset → Notification icon, from `/icons/monochrome-512.png`).
* iOS Info.plist: `WKAppBoundDomains`; `NSLocationWhenInUseUsageDescription` ("Used only on your
  phone to show prayer times and the qibla."); Associated Domains; Time Sensitive Notifications
  capability (we set `interruptionLevel: timeSensitive`); Background Modes only when §3.6 ships.
* Versioning: bump `versionCode`/`versionName` (Android) and `CFBundleVersion` (iOS) per upload.

CI without a Mac: Codemagic (free tier has macOS minutes, handles signing) or GitHub Actions
`macos-latest` + fastlane match. Android can build on `ubuntu-latest`.

## 5. Apple guideline 4.2 (minimum functionality)

Apple rejects apps that are "just a website in a wrapper". What makes ours more than that:
* local prayer notifications with the adhan sound, scheduled on the device, working offline;
* exact Friday / Monday-Thursday reminders without any server;
* native share sheet, Universal Links, offline start page, App-Bound offline cache;
* (next build) home-screen widgets — next prayer, Hijri date, dhikr counter, ayah of the day.
Review notes should list these with steps to see them (enable notifications on Today → wait for the
next prayer or change the phone clock). Ideally ship widgets in the first iOS submission — that is
the strongest argument. Also state: no payments, no donations in the app, money never passes
through AM Network (avoids guideline 3.2.1/3.2.2 questions); requests for help are routed to
approved givers with the applicant's consent.

## 6. Release checklist

**Accounts and money**
- [ ] Google Play Console — $25 one-time. Personal accounts created after Nov 2023 must run a
      **closed test with ≥ 12 testers for 14 consecutive days** before production access. Recruit
      12 real Android users (family, friends, Telegram) early. An organisation account (needs a
      D-U-N-S number / legal entity) skips this rule — decide before registering; switching later
      means a new listing.
- [ ] Apple Developer Program — $99/year (organisation also needs D-U-N-S). Pay only when the iOS
      build with notifications (and ideally widgets) is ready.
- [ ] A Mac with Xcode, or Codemagic / GitHub Actions macOS for builds and uploads.

**Before the first upload (website changes, no store update)**
- [ ] **In-app account deletion** for cabinet accounts (Apple 5.1.1(v) and Google Play's account
      deletion policy, including a public web link to request deletion). Not built yet — add a
      "Delete my account" action in `/cabinet/` + an RPC.
- [ ] Wire the bridge + an opt-in toggle on `/today/` and `/prayer-times/` (§3.2).
- [ ] Decide GA4 inside the app. Simplest honest label: skip GA when `AMN_NATIVE.isApp` and rely on
      our own anonymous `track_view` stats. If GA stays, declare "Analytics — usage data, not linked
      to identity, not used for tracking".
- [ ] Privacy policy (`/privacy/`) mentions the app: notifications are scheduled on the device,
      location stays on the device, no ads, no tracking.

**Signing and links**
- [ ] Android: enable Play App Signing; copy the **App signing key SHA-256** from Play Console →
      Test and release → Setup → App integrity → App signing, into `/.well-known/assetlinks.json`
      (replace the placeholder). Add the upload-key fingerprint as a second entry if you test
      sideloaded builds. Back up the upload keystore + passwords in a password manager.
- [ ] iOS: replace `TEAMID` in `/.well-known/apple-app-site-association` with the 10-character Team ID
      (developer.apple.com → Membership).
- [ ] Verify: `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://amnetwork.io&relation=delegate_permission/common.handle_all_urls`
      and Apple's CDN URL in §3.7.

**Store listing**
- [ ] Icon 512×512 (Play) and **1024×1024 (App Store) — we only have 512 px.** Export the official
      emblem master at 1024 px (do not upscale or redraw with AI — CLAUDE.md rule on logos).
- [ ] Play feature graphic 1024×500.
- [ ] Screenshots: `/screenshots/*-mobile.png` (1080×1920, refreshed 1 Dec 2026). App Store needs
      6.9″ (1320×2868 or 1290×2796) — capture from the iOS simulator.
- [ ] Texts (below), privacy policy URL `https://amnetwork.io/privacy/`, support email
      contact@amnetwork.io, category Lifestyle (Play: Lifestyle; App Store: Lifestyle, secondary Reference/Education).
- [ ] Play Data safety / Apple privacy labels — honest version:
      no ads; no tracking; no data sold; location used on device only (prayer times, qibla) and
      sent to AlAdhan / BigDataCloud to resolve times and the city; `/apply/` collects name, email,
      optional phone and a description of the person's situation (sensitive: financial situation)
      for connecting them with approved givers — stored in Supabase (EU), deletable on request;
      cabinet accounts: email + password; notifications are local.
- [ ] Content rating questionnaire (IARC / Apple age rating): no objectionable content → Everyone / 4+.
- [ ] Review notes (Apple): how to see the native features (§5), no payments, demo cabinet login if
      the reviewer needs one.

**Store texts (follow `docs/messaging-2026-11.md`; never "the first", no madhab names)**

EN — Title (30): `AM Network: Quran & Prayer`
Short (80): `Quran, prayer times with adhan, qibla, dua, Zakat — and help for those in need.`
Full (start): Free Islamic tools in 10 languages — the Quran with certified translations and
recitations, hadith, dua & dhikr, prayer times with adhan notifications, qibla (also offline),
tasbeeh, Hijri calendar and a Zakat calculator. We never write or edit religious text ourselves;
every source is named. AM Network also connects people in need with those who give Zakat and
Sadaqah — private donors and charities in any country. AI reads each request and suggests which
Zakat category it may fall under and what to check; the giver checks, decides and gives directly.
Money never passes through AM Network. No ads. No tracking. Adhan recording: Aaqib Azeez (CC BY-SA 4.0).

RU — Название: `AM Network: Коран и намаз`
Кратко: `Коран, время намаза с азаном, кибла, дуа, закят — и помощь нуждающимся.`
Полностью: см. EN, по смыслу; ядро — фраза «One line» из `docs/messaging-2026-11.md` (RU).
Other 8 languages: translate from EN when the listing is final; have a native speaker read the Tajik one.

## 7. Files

| Path | What |
|---|---|
| `app/package.json`, `app/package-lock.json` | Capacitor 8.3.7 + plugins, exact versions (verified with `npm install`, 1 Dec 2026) |
| `app/capacitor.config.json` | appId `io.amnetwork.app`, `server.url`, allowNavigation, errorPath, plugin config |
| `app/www/index.html` | Bundled offline/error page, 10 languages, no network needed |
| `app/bridge/amn-native.js` | The website ↔ native bridge (served by the site) |
| `app/bridge/capacitor-core.js` | Verbatim `@capacitor/core` 8.3.7 browser build (MIT); keep in sync with package.json |
| `app/scripts/prepare-sounds.sh` | Builds iOS/Android adhan files + notification icon |
| `manifest.json` | Store-quality PWA manifest (also read by Bubblewrap if a TWA is ever wanted) |
| `icons/maskable-*.png`, `icons/monochrome-*.png`, `icons/shortcuts/*.png` | Adaptive / themed / shortcut icons |
| `.well-known/assetlinks.json`, `.well-known/apple-app-site-association` | Link verification templates |
| `.nojekyll` | Makes GitHub Pages serve `.well-known/` |

Pinned versions (all exist on npm, `npm install` resolved them): `@capacitor/core|cli|android|ios`
8.3.7, `local-notifications` 8.3.1, `app` 8.1.2, `share` 8.0.3, `splash-screen` 8.0.2,
`status-bar` 8.0.4.
