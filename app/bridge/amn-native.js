/* ═══════════════════════════════════════════════════════════════════════
   AM Network — native bridge (window.AMN_NATIVE)

   WHAT THIS IS
   The phone app is a thin Capacitor shell that opens https://amnetwork.io.
   This file is the ONLY place where the website talks to the native side.
   It lives on the website (served from /app/bridge/amn-native.js), so we can
   change it — and everything it does — without a store update. Only the
   native plugins it calls (listed in app/package.json) need a new build.

   In a normal browser it does nothing: AMN_NATIVE.isApp === false and every
   method resolves to a harmless "not in app" result. So it is safe to add
   <script src="/app/bridge/amn-native.js" defer></script> to any page.

   HOW THE SITE DETECTS THE APP
   Capacitor injects window.Capacitor into every page it loads from
   server.url. Its isNativePlatform() is true only inside the app.
   The User-Agent also ends with "AMNetworkApp/1" (capacitor.config.json
   appendUserAgent) for server-side or CSS-free checks.
   The plugin proxies (registerPlugin) live in @capacitor/core, which the
   native side does NOT inject, so this file loads our self-hosted copy
   /app/bridge/capacitor-core.js (same origin → allowed by the CSP 'self').

   DATA IT READS (all written by existing pages, documented in CLAUDE.md)
   - localStorage 'amn_offline_times' (from /offline/): {made, lat, lng, cc,
     method, school, days: {'YYYY-MM-DD': {Fajr, Sunrise, Dhuhr, Asr,
     Maghrib, Isha}}, official} — 31 days of 'HH:MM' local times. Preferred.
   - localStorage 'amn_today_tim' (from /today/): {day:'YYYY-MM-DD', t:{…},
     tom:{…}, label, off} — today and tomorrow (AlAdhan timings shape).
     Used when the 30-day pack is missing or older than today.
   - localStorage 'amn_lang' — the site language (en ru ar tj id tr zh ms fr de).
   DATA IT WRITES
   - localStorage 'amn_app_notify' = {on, prayers:{fajr,dhuhr,asr,maghrib,
     isha}, adhan, ask, friday, monthu, updated, scheduled, until}
     — the visitor's choices and when we last scheduled.

   RULES WE KEEP (see CLAUDE.md)
   - Fajr never gets this adhan: the recording has no «الصلاة خير من النوم».
     Fajr uses the phone's normal notification sound until a freely licensed
     Fajr adhan exists (same rule as FAJR_ADHAN = null in /today/).
   - The Friday text does not claim a particular minute is the hour of
     answered du'a; we reuse the site's own approved wording (ics_fri).
   - Everything stays on the device. Nothing is sent to any server.

   PLATFORM LIMITS THE CODE RESPECTS
   - iOS keeps at most 64 pending local notifications per app → we schedule
     as many days as fit (≈12 days of 5 prayers) and top up every time the
     app is opened or resumed.
   - iOS plays a notification sound for at most 30 s → the iOS file
     (www/adhan.caf, made by scripts/prepare-sounds.sh) is the first ~29 s.
     Tapping the notification opens /today/, which can play the full adhan.
   - Android 8+: the sound belongs to a notification channel and cannot be
     changed after the channel exists → channel ids carry a version suffix.
   - Android 12+: exact alarms need the "Alarms & reminders" permission;
     without it Android may deliver a few minutes late. askExactAlarms()
     opens that setting.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.AMN_NATIVE) return;

  var C = window.Capacitor;
  var isApp = !!(C && typeof C.isNativePlatform === 'function' && C.isNativePlatform());
  var platform = isApp && typeof C.getPlatform === 'function' ? C.getPlatform() : 'web';

  var CORE_SRC = '/app/bridge/capacitor-core.js';
  var PREF_KEY = 'amn_app_notify';
  var TIMES_KEY = 'amn_offline_times';
  var TODAY_KEY = 'amn_today_tim';

  var PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  var API = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };

  // Native resources (names must match scripts/prepare-sounds.sh and docs/app/TECH.md).
  var SOUND_ADHAN_ANDROID = 'adhan.mp3';        // android/app/src/main/res/raw/adhan.mp3 (full recording)
  var SOUND_ADHAN_IOS = 'adhan.caf';            // www/adhan.caf (first ~29 s; iOS limit is 30 s)
  var SOUND_DEFAULT_IOS = 'amn-system-default.caf'; // deliberately missing file → iOS plays its default sound
  var CH_ADHAN = 'adhan-v1', CH_PRAYER = 'prayer-v1', CH_REMIND = 'reminders-v1';

  var IOS_MAX_PENDING = 64;
  var ID_WEEKLY = { fri: 9001, mon: 9002, thu: 9003 };

  // Strings: copied from /today/ (T.<lang>.p_*, ask_h, ics_fri, ics_monthu) so the
  // wording stays the site's reviewed wording. A page may pass fresher strings
  // to enablePrayerNotifications({strings}) and they win.
  var S = {
    en: { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha', ask: 'Have you prayed {p}?', fri: 'Friday: send blessings on the Prophet ﷺ, read al-Kahf, make duʿa in the last hour before Maghrib', monthu: 'Deeds are presented today — reconcile with anyone you are not speaking to' },
    ru: { fajr: 'Фаджр', dhuhr: 'Зухр', asr: 'Аср', maghrib: 'Магриб', isha: 'Иша', ask: 'Вы прочитали {p}?', fri: 'Пятница: салаваты Пророку ﷺ, сура аль-Кахф, дуа в последний час перед Магрибом', monthu: 'Сегодня дела представляются — помиритесь с тем, с кем не разговариваете' },
    tj: { fajr: 'Бомдод', dhuhr: 'Пешин', asr: 'Аср', maghrib: 'Шом', isha: 'Хуфтан', ask: 'Намози {p}-ро хондед?', fri: 'Ҷумъа: бар Пайғамбар ﷺ салавот фиристед, сураи Каҳфро хонед, дар соати охир пеш аз Шом дуо кунед', monthu: 'Имрӯз амалҳо арза мешаванд — бо касе, ки бо ӯ гап намезанед, оштӣ кунед' },
    ar: { fajr: 'الفجر', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء', ask: 'هل صلّيت {p}؟', fri: 'الجمعة: أكثِر من الصلاة على النبي ﷺ، واقرأ سورة الكهف، وادعُ في آخر ساعة قبل المغرب', monthu: 'اليوم تُعرض الأعمال — صالِح من تخاصمه' },
    id: { fajr: 'Subuh', dhuhr: 'Zuhur', asr: 'Asar', maghrib: 'Maghrib', isha: 'Isya', ask: 'Sudah salat {p}?', fri: 'Jumat: perbanyak selawat kepada Nabi ﷺ, baca al-Kahfi, berdoa di satu jam terakhir sebelum Maghrib', monthu: 'Hari ini amal-amal diperlihatkan — berdamailah dengan orang yang tidak Anda ajak bicara' },
    tr: { fajr: 'Sabah', dhuhr: 'Öğle', asr: 'İkindi', maghrib: 'Akşam', isha: 'Yatsı', ask: '{p} namazını kıldınız mı?', fri: 'Cuma: Peygamber ﷺ\'e salavat getirin, Kehf sûresini okuyun, akşamdan önceki son saatte dua edin', monthu: 'Bugün ameller arz edilir — küs olduğunuz kişiyle barışın' },
    zh: { fajr: '晨礼', dhuhr: '晌礼', asr: '晡礼', maghrib: '昏礼', isha: '宵礼', ask: '您礼过{p}了吗？', fri: '主麻日：为先知ﷺ祝福，诵读《山洞章》，在昏礼前最后一个时辰做杜阿', monthu: '今天功修被呈报——与不再来往的人和好吧' },
    ms: { fajr: 'Subuh', dhuhr: 'Zohor', asr: 'Asar', maghrib: 'Maghrib', isha: 'Isyak', ask: 'Sudah solat {p}?', fri: 'Jumaat: berselawat ke atas Nabi ﷺ, baca al-Kahfi, berdoa pada satu jam terakhir sebelum Maghrib', monthu: 'Hari ini amalan dibentangkan — berdamailah dengan sesiapa yang anda tidak bertegur sapa' },
    fr: { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha', ask: 'Avez-vous prié {p} ?', fri: 'Vendredi : priez sur le Prophète ﷺ, lisez al-Kahf, faites des duʿa dans la dernière heure avant Maghrib', monthu: 'Les actes sont présentés aujourd\'hui — réconciliez-vous avec celui à qui vous ne parlez plus' },
    de: { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha', ask: 'Haben Sie {p} gebetet?', fri: 'Freitag: Segen über den Propheten ﷺ sprechen, al-Kahf lesen, in der letzten Stunde vor Maghrib Duʿa machen', monthu: 'Heute werden die Taten vorgelegt — versöhnen Sie sich mit jemandem, mit dem Sie nicht sprechen' }
  };

  var DEFAULT_PREFS = {
    on: false,                                   // nothing is scheduled until the visitor turns it on
    prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
    adhan: true,                                 // adhan sound for Dhuhr–Isha (never Fajr, see above)
    ask: false,                                  // "Have you prayed X?" 20 min before the time runs out
    bed: false,                                  // 'time to sleep' after Isha (minutes: amn_bedtime_min, as on /prayer-times/)
    friday: true,                                // Friday 09:00 (same time as the /today/ .ics)
    monthu: true                                 // Monday & Thursday 08:00 (same as the /today/ .ics)
  };

  /* ── tiny helpers ─────────────────────────────────────────────────────── */
  function jget(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function jset(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function lang() { var l = 'en'; try { l = localStorage.getItem('amn_lang') || 'en'; } catch (e) {} return S[l] ? l : 'en'; }
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = a[k]; for (k in (b || {})) o[k] = b[k]; return o; }
  function prefs() { var p = merge(DEFAULT_PREFS, jget(PREF_KEY, {})); p.prayers = merge(DEFAULT_PREFS.prayers, p.prayers); return p; }
  /** 'YYYY-MM-DD' + '05:12' or '05:12 (+05)' → Date in the phone's local time, or null. */
  function at(day, hhmm) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || '')); if (!m) return null;
    var p = day.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2], +m[1], +m[2], 0, 0);
  }
  function nextDay(key) { var p = key.split('-'); return dayKey(new Date(+p[0], +p[1] - 1, +p[2] + 1)); }
  /** Notification ids: YYMMDD*10 + slot (0–4 prayer, 5–9 "have you prayed"). Fits a 32-bit int. */
  function idFor(day, slot) { return Number(day.replace(/-/g, '').slice(2)) * 10 + slot; }

  /* ── plugin access ────────────────────────────────────────────────────── */
  var corePromise = null;
  function core() {
    if (!isApp) return Promise.reject(new Error('not-in-app'));
    if (C.registerPlugin) return Promise.resolve(C);
    if (!corePromise) corePromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script'); s.src = CORE_SRC; s.async = true;
      s.onload = function () { C = window.Capacitor; C.registerPlugin ? resolve(C) : reject(new Error('core-missing')); };
      s.onerror = function () { reject(new Error('core-load-failed')); };
      (document.head || document.documentElement).appendChild(s);
    });
    return corePromise;
  }
  var cache = {};
  function plugin(name) {
    return core().then(function (c) {
      // registerPlugin builds a proxy from window.Capacitor.PluginHeaders (injected by the
      // native side), so only plugins compiled into this app build answer; others reject
      // with code UNIMPLEMENTED — which is how an old app build degrades gracefully.
      if (!cache[name]) cache[name] = (c.Plugins && c.Plugins[name]) || c.registerPlugin(name);
      return cache[name];
    });
  }

  /* ── prayer times from localStorage ───────────────────────────────────── */
  /** Returns [{day:'YYYY-MM-DD', t:{Fajr,Sunrise,Dhuhr,Asr,Maghrib,Isha}}] from today on, best source first. */
  function timetable() {
    var today = dayKey(new Date()), out = [], seen = {};
    var pack = jget(TIMES_KEY, null);
    if (pack && pack.days) {
      Object.keys(pack.days).sort().forEach(function (d) {
        if (d >= today && !seen[d]) { seen[d] = 1; out.push({ day: d, t: pack.days[d] }); }
      });
    }
    var tt = jget(TODAY_KEY, null);
    if (tt && tt.day && tt.t) {
      if (tt.day >= today && !seen[tt.day]) { seen[tt.day] = 1; out.push({ day: tt.day, t: tt.t }); }
      var tom = nextDay(tt.day);
      if (tt.tom && tom >= today && !seen[tom]) { seen[tom] = 1; out.push({ day: tom, t: tt.tom }); }
    }
    return out.sort(function (a, b) { return a.day < b.day ? -1 : 1; });
  }

  /* ── building the notification list ───────────────────────────────────── */
  function buildPrayerNotifications(p, strings, maxCount) {
    var s = merge(S[lang()], strings), now = Date.now(), list = [];
    var bedMin = 20; try { bedMin = Math.min(120, Math.max(0, parseInt(localStorage.getItem('amn_bedtime_min'), 10) || 20)); } catch (e) {}
    var label = (jget(TODAY_KEY, {}) || {}).label || '';
    var days = timetable();
    for (var i = 0; i < days.length; i++) {
      var d = days[i], t = d.t || {};
      for (var k = 0; k < PRAYERS.length; k++) {
        var pr = PRAYERS[k];
        if (!p.prayers[pr]) continue;
        var when = at(d.day, t[API[pr]]);
        if (when && +when > now + 30000) {
          var adhan = p.adhan && pr !== 'fajr';
          list.push({
            id: idFor(d.day, k),
            title: s[pr] + ' · ' + pad2(when.getHours()) + ':' + pad2(when.getMinutes()),
            body: label || 'AM Network',
            schedule: { at: when, allowWhileIdle: true },
            channelId: adhan ? CH_ADHAN : CH_PRAYER,                                  // Android 8+
            sound: platform === 'ios' ? (adhan ? SOUND_ADHAN_IOS : SOUND_DEFAULT_IOS) // iOS
                                      : (adhan ? SOUND_ADHAN_ANDROID : undefined),    // Android 7
            smallIcon: 'ic_stat_amn',
            iconColor: '#C9A84C',
            interruptionLevel: 'timeSensitive',
            extra: { kind: 'prayer', prayer: pr, day: d.day, url: '/today/?source=notification' }
          });
        }
        if (p.bed && s.bed && pr === 'isha' && when) {
          var bedAt = new Date(+when + bedMin * 60000);
          if (+bedAt > now + 30000) list.push({
            id: idFor(d.day, 9),                       // slot 9: Isha has no "have you prayed" of its own
            title: s.bed, body: 'AM Network',
            schedule: { at: bedAt, allowWhileIdle: true },
            channelId: CH_REMIND, smallIcon: 'ic_stat_amn', iconColor: '#C9A84C',
            extra: { kind: 'bed', day: d.day, url: '/today/?source=notification' }
          });
        }
        // "Have you prayed X?" — 20 min before the time of X runs out (Fajr → sunrise,
        // Dhuhr → Asr, Asr → Maghrib, Maghrib → Isha). Isha is skipped: when its time
        // ends is a matter where scholars differ, so we do not pick one.
        if (p.ask && pr !== 'isha') {
          var endKey = pr === 'fajr' ? 'Sunrise' : API[PRAYERS[k + 1]];
          var end = at(d.day, t[endKey]);
          var askAt = end ? new Date(+end - 20 * 60000) : null;
          if (askAt && +askAt > now + 30000 && (!when || +askAt > +when)) {
            list.push({
              id: idFor(d.day, 5 + k),
              title: s.ask.replace('{p}', s[pr]),
              body: 'AM Network',
              schedule: { at: askAt, allowWhileIdle: true },
              channelId: CH_REMIND,
              smallIcon: 'ic_stat_amn',
              iconColor: '#C9A84C',
              extra: { kind: 'ask', prayer: pr, day: d.day, url: '/today/?source=notification' }
            });
          }
        }
      }
      if (list.length >= maxCount) break;
    }
    return list.slice(0, maxCount);
  }

  function buildWeekly(p, strings) {
    var s = merge(S[lang()], strings), list = [];
    var base = { body: '', channelId: CH_REMIND, smallIcon: 'ic_stat_amn', iconColor: '#C9A84C' };
    if (p.friday) list.push(merge(base, { id: ID_WEEKLY.fri, title: 'AM Network', body: s.fri, schedule: { on: { weekday: 6, hour: 9, minute: 0 }, allowWhileIdle: true }, extra: { kind: 'weekly', url: '/today/?source=notification' } }));
    if (p.monthu) {
      list.push(merge(base, { id: ID_WEEKLY.mon, title: 'AM Network', body: s.monthu, schedule: { on: { weekday: 2, hour: 8, minute: 0 }, allowWhileIdle: true }, extra: { kind: 'weekly', url: '/today/?source=notification' } }));
      list.push(merge(base, { id: ID_WEEKLY.thu, title: 'AM Network', body: s.monthu, schedule: { on: { weekday: 5, hour: 8, minute: 0 }, allowWhileIdle: true }, extra: { kind: 'weekly', url: '/today/?source=notification' } }));
    }
    return list;
  }

  /* ── channels (Android only; no-op on iOS) ────────────────────────────── */
  var channelsDone = false;
  function ensureChannels(LN) {
    if (platform !== 'android' || channelsDone) return Promise.resolve();
    channelsDone = true;
    return Promise.all([
      LN.createChannel({ id: CH_ADHAN, name: 'Adhan', description: 'Prayer times with the adhan (not Fajr)', importance: 5, visibility: 1, sound: SOUND_ADHAN_ANDROID, vibration: true }),
      LN.createChannel({ id: CH_PRAYER, name: 'Prayer times', description: 'Prayer times with the normal notification sound', importance: 4, visibility: 1, vibration: true }),
      LN.createChannel({ id: CH_REMIND, name: 'Reminders', description: 'Friday, Monday/Thursday and "Have you prayed?"', importance: 3, visibility: 1 })
    ]).catch(function () { channelsDone = false; });
  }

  /* ── public: notifications ────────────────────────────────────────────── */
  var lastStrings = null;

  /** Cancel what we scheduled before (prayer, ask, weekly) and schedule again from current data. */
  function reschedule(strings) {
    var p = prefs(); if (strings) lastStrings = strings;
    return plugin('LocalNotifications').then(function (LN) {
      return ensureChannels(LN).then(function () { return LN.getPending(); }).then(function (res) {
        var ours = (res && res.notifications || []).filter(function (n) {
          var k = n.extra && n.extra.kind; return k === 'prayer' || k === 'ask' || k === 'bed' || k === 'weekly' ||
            n.id === ID_WEEKLY.fri || n.id === ID_WEEKLY.mon || n.id === ID_WEEKLY.thu;
        }).map(function (n) { return { id: n.id }; });
        return ours.length ? LN.cancel({ notifications: ours }) : null;
      }).then(function () {
        if (!p.on) return { scheduled: 0 };
        var weekly = buildWeekly(p, lastStrings);
        var max = platform === 'ios' ? IOS_MAX_PENDING - weekly.length - 1 : 31 * 10;
        var prayers = buildPrayerNotifications(p, lastStrings, max);
        var all = prayers.concat(weekly);
        if (!all.length) return { scheduled: 0, reason: 'no-times' };
        return LN.schedule({ notifications: all }).then(function (r) {
          var until = prayers.length ? prayers[prayers.length - 1].extra.day : null;
          jset(PREF_KEY, merge(prefs(), { scheduled: all.length, until: until, updated: new Date().toISOString() }));
          return { scheduled: all.length, until: until, warning: r && r.warning ? r.warning.code : null };
        });
      });
    });
  }

  /** Called from a button on /today/ or /prayer-times/ (a user gesture). */
  function enablePrayerNotifications(opts) {
    opts = opts || {};
    if (!isApp) return Promise.resolve({ ok: false, reason: 'not-in-app' });
    return plugin('LocalNotifications').then(function (LN) {
      return LN.requestPermissions().then(function (perm) {
        if (!perm || perm.display !== 'granted') return { ok: false, reason: 'denied' };
        var p = prefs(); p.on = true;
        ['adhan', 'ask', 'bed', 'friday', 'monthu'].forEach(function (k) { if (k in opts) p[k] = !!opts[k]; });
        if (opts.prayers) p.prayers = merge(p.prayers, opts.prayers);
        jset(PREF_KEY, p);
        return reschedule(opts.strings).then(function (r) { r.ok = true; return r; });
      });
    });
  }

  function disablePrayerNotifications() {
    var p = prefs(); p.on = false; jset(PREF_KEY, p);
    return isApp ? reschedule() : Promise.resolve({ ok: false, reason: 'not-in-app' });
  }

  /** One notification in ten seconds, with the adhan sound if it is on: shows the visitor that it works on this phone. */
  function testNotification(title) {
    return plugin('LocalNotifications').then(function (LN) {
      return ensureChannels(LN).then(function () {
        var adhan = prefs().adhan;
        return LN.schedule({ notifications: [{ id: 9009, title: title, body: 'AM Network', schedule: { at: new Date(Date.now() + 10000), allowWhileIdle: true },
          channelId: adhan ? CH_ADHAN : CH_PRAYER, sound: platform === 'ios' ? (adhan ? SOUND_ADHAN_IOS : SOUND_DEFAULT_IOS) : (adhan ? SOUND_ADHAN_ANDROID : undefined),
          smallIcon: 'ic_stat_amn', iconColor: '#C9A84C', extra: { kind: 'test', url: '/today/' } }] });
      });
    });
  }
  /** 'granted' when alarms may ring on the minute (iOS and Android 11 or older: always). */
  function exactState() {
    if (platform !== 'android') return Promise.resolve('granted');
    return plugin('LocalNotifications').then(function (LN) { return LN.checkExactNotificationSetting(); }).then(function (s) { return s && s.exact_alarm || 'granted'; }).catch(function () { return 'granted'; });
  }

  /** Android 12+: open "Alarms & reminders" so prayer notifications arrive on the minute. */
  function askExactAlarms() {
    if (platform !== 'android') return Promise.resolve({ exact_alarm: 'granted' });
    return plugin('LocalNotifications').then(function (LN) {
      return LN.checkExactNotificationSetting().then(function (s) {
        return s && s.exact_alarm === 'granted' ? s : LN.changeExactNotificationSetting();
      });
    });
  }

  /* ── public: share sheet ──────────────────────────────────────────────── */
  /** share({title, text, url}) — native sheet in the app, Web Share in browsers, else copy. */
  function share(data) {
    data = data || {};
    if (isApp) return plugin('Share').then(function (Sh) { return Sh.share({ title: data.title, text: data.text, url: data.url, dialogTitle: data.title }); });
    if (navigator.share) return navigator.share(data);
    var t = [data.text, data.url].filter(Boolean).join('\n');
    return navigator.clipboard ? navigator.clipboard.writeText(t).then(function () { return { copied: true }; }) : Promise.reject(new Error('no-share'));
  }

  /* ── app lifecycle: deep links, resume, notification taps ─────────────── */
  function goTo(url) {
    try {
      var u = new URL(url, location.href);
      if (u.hostname === 'amnetwork.io' || u.hostname === 'www.amnetwork.io' || u.origin === location.origin) {
        var path = u.pathname + u.search + u.hash;
        if (path !== location.pathname + location.search + location.hash) location.assign(path);
      }
    } catch (e) {}
  }

  function init() {
    if (!isApp) return;
    document.documentElement.classList.add('amn-app', 'amn-app-' + platform);
    plugin('App').then(function (App) {
      // Universal Links / App Links: https://amnetwork.io/quran/?s=18 opens that page in the app.
      App.addListener('appUrlOpen', function (e) { if (e && e.url) goTo(e.url); });
      // Opened cold by a link or a widget: the same page, once per start.
      var seen = null; try { seen = sessionStorage.getItem('amn_launch'); sessionStorage.setItem('amn_launch', '1'); } catch (e) {}
      if (!seen && App.getLaunchUrl) App.getLaunchUrl().then(function (r) { if (r && r.url) goTo(r.url); }).catch(function () {});
      // Every time the app comes back, top up the notification window (iOS: 64 max).
      App.addListener('resume', function () { if (prefs().on) reschedule().catch(function () {}); });
    }).catch(function () {});
    plugin('LocalNotifications').then(function (LN) {
      LN.addListener('localNotificationActionPerformed', function (a) {
        var x = a && a.notification && a.notification.extra; if (x && x.url) goTo(x.url);
      });
    }).catch(function () {});
    if (prefs().on) reschedule().catch(function () {});
    plugin('SplashScreen').then(function (Sp) { Sp.hide(); }).catch(function () {});
  }

  window.AMN_NATIVE = {
    isApp: isApp,
    platform: platform,                 // 'android' | 'ios' | 'web'
    version: 1,                         // bump when the bridge API changes
    prefs: prefs,
    timetable: timetable,
    names: function () { return S[lang()]; },   // prayer names in the site language
    enablePrayerNotifications: enablePrayerNotifications,
    disablePrayerNotifications: disablePrayerNotifications,
    reschedule: reschedule,
    askExactAlarms: askExactAlarms,
    exactState: exactState,
    testNotification: testNotification,
    share: share,
    plugin: plugin                      // escape hatch: AMN_NATIVE.plugin('StatusBar').then(...)
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
