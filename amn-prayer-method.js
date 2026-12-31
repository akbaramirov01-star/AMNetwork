/* AM Network — which prayer-time calculation to use (30 Nov 2026).
 * IDs are AlAdhan's own method IDs (https://api.aladhan.com/v1/methods). By default we use the
 * method of the official authority of the visitor's country where AlAdhan has one; elsewhere the
 * Muslim World League. The visitor can always choose another, and we always say: follow your local
 * mosque if it publishes a different timetable.
 * Note: until 30 Nov 2026 the prayer-times page sent wrong IDs (the labels and values were shifted);
 * stored settings without v:2 are migrated here.
 */
(function () {
  const METHODS = [
    [3, 'Muslim World League'],
    [4, 'Umm Al-Qura University, Makkah'],
    [5, 'Egyptian General Authority of Survey'],
    [1, 'University of Islamic Sciences, Karachi'],
    [2, 'Islamic Society of North America (ISNA)'],
    [13, 'Diyanet İşleri Başkanlığı, Türkiye'],
    [14, 'Spiritual Administration of Muslims of Russia'],
    [17, 'JAKIM, Malaysia'],
    [20, 'Kementerian Agama, Indonesia'],
    [11, 'MUIS, Singapore'],
    [8, 'Gulf Region'],
    [9, 'Kuwait'],
    [10, 'Qatar'],
    [16, 'Dubai'],
    [12, 'Union des Organisations Islamiques de France'],
    [21, 'Morocco'],
    [19, 'Algeria'],
    [18, 'Tunisia'],
    [23, 'Ministry of Awqaf, Jordan'],
    [22, 'Comunidade Islâmica de Lisboa'],
    [7, 'Institute of Geophysics, University of Tehran'],
    [15, 'Moonsighting Committee Worldwide'],
  ];
  // Country (ISO 3166-1 alpha-2) → the method of its official body, where AlAdhan publishes one.
  const BY_COUNTRY = {
    SA: 4, YE: 4, AE: 16, KW: 9, QA: 10, BH: 8, OM: 8, EG: 5, JO: 23, TR: 13, MY: 17, BN: 17, ID: 20, SG: 11,
    FR: 12, RU: 14, PK: 1, IN: 1, BD: 1, AF: 1, US: 2, CA: 2, MA: 21, DZ: 19, TN: 18, PT: 22, IR: 7,
  };
  const OLD = { 0: 3, 1: 2, 2: 5, 3: 4, 4: 1 }; // shifted values used before 30 Nov 2026
  const SET_KEY = 'amn_pt_settings', LOC_KEY = 'amn_pt_loc';
  const get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  function settings() {
    let s = get(SET_KEY) || {};
    if (s.v !== 2) {
      const old = s.method != null ? OLD[String(s.method)] : null;
      s = { method: old != null ? String(old) : 'auto', school: s.school != null ? String(s.school) : '0', v: 2 };
      set(SET_KEY, s);
    }
    return s;
  }
  function country() { const l = get(LOC_KEY) || {}; return (l.cc || '').toUpperCase(); }
  function resolve(s) {
    s = s || settings();
    if (s.method && s.method !== 'auto') return { id: parseInt(s.method, 10), auto: false };
    const cc = country();
    return { id: BY_COUNTRY[cc] || 3, auto: true, cc };
  }
  function name(id) { const m = METHODS.find(x => x[0] === id); return m ? m[1] : 'Muslim World League'; }
  // Official published timetables (1 Dec 2026). Tajikistan: the Islamic Centre of the Republic of
  // Tajikistan (shuroiulamo.tj) publishes a monthly table for Dushanbe plus minute offsets for other
  // cities; scraped into /prayer-times/data/tj-dushanbe-<year>.json. Returns null when we have no table.
  // The Centre publishes a new year late (2027 was still empty on 1 Jan 2027). Until then the same date of the
  // last published year is used and the pages say so (`oldYear`): the sun shifts by one minute at most, while the
  // general calculation is up to 99 minutes off for Asr and 12 for Maghrib. New year: add the file and `years`.
  const OFFICIAL = {
    TJ: { box: [36.6, 41.1, 67.3, 75.2], years: [2026], url: y => '/prayer-times/data/tj-dushanbe-' + y + '.json' },
  };
  const _tables = {};
  function _table(url) {
    if (!_tables[url]) {
      _tables[url] = fetch(url).then(r => (r.ok ? r.json() : null)).catch(() => null)
        .then(d => { if (!d) delete _tables[url]; return d; });
    }
    return _tables[url];
  }
  function _ymd(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function _shift(hm, min) {
    let t = parseInt(hm.slice(0, 2), 10) * 60 + parseInt(hm.slice(3, 5), 10) + min;
    t = ((t % 1440) + 1440) % 1440;
    return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0');
  }
  function _km(a1, o1, a2, o2) {
    const r = Math.PI / 180, x = (o2 - o1) * r * Math.cos((a1 + a2) / 2 * r), y = (a2 - a1) * r;
    return Math.sqrt(x * x + y * y) * 6371;
  }
  async function official(cc, lat, lng, date) {
    cc = (cc || '').toUpperCase();
    lat = parseFloat(lat); lng = parseFloat(lng);
    const hasPos = isFinite(lat) && isFinite(lng);
    let key = OFFICIAL[cc] ? cc : null;
    if (!key && !cc && hasPos) {
      key = Object.keys(OFFICIAL).find(k => { const b = OFFICIAL[k].box; return lat >= b[0] && lat <= b[1] && lng >= b[2] && lng <= b[3]; }) || null;
    }
    if (!key) return null;
    const d = date instanceof Date ? date : (date ? new Date(date) : new Date());
    const Y = d.getFullYear(), ys = OFFICIAL[key].years, y = ys.includes(Y) ? Y : ys[ys.length - 1];
    if (Y < ys[0] || Y > y + 1) return null;   // never older than one year
    const data = await _table(OFFICIAL[key].url(y));
    const md = _ymd(d).slice(4), day = data && data.days && (data.days[y + md] || (md === '-02-29' && data.days[y + '-02-28']));
    if (!day) return null;
    let city = (data.cities || [])[0] || { name: data.city, offset: 0 };
    if (hasPos && data.cities && data.cities.length) {
      let best = Infinity;
      data.cities.forEach(c => { const k = _km(lat, lng, c.lat, c.lng); if (k < best) { best = k; city = c; } });
    }
    const off = city.offset || 0;
    return {
      timings: {
        Fajr: _shift(day.fajr, off), Sunrise: _shift(day.sunrise, off), Dhuhr: _shift(day.dhuhr, off),
        Asr: _shift(day.asr, off), Maghrib: _shift(day.maghrib, off), Isha: _shift(day.isha, off),
      },
      makruhFrom: day.makruh_from ? _shift(day.makruh_from, off) : null,
      source: data.source, city: city.name, offset: off, oldYear: y === Y ? 0 : y,
      cityNames: { en: city.name, ru: city.name_ru || city.name, tj: city.name_tj || city.name },
    };
  }
  /* "My mosque's times" (1 Jan 2027): the visitor's own correction in whole minutes per prayer, stored as
   * settings.tune = {Fajr: 3, …} together with the place it was made for. It is used only within 50 km of that
   * place. Every page passes the times it loads through tune(); sunrise is astronomy and is never moved. */
  const TUNABLE = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'], TUNE_MAX = 30;
  function tuneOf() {
    const s = settings(), out = {};
    TUNABLE.forEach(k => { const n = Math.round(Number(s.tune && s.tune[k])) || 0; if (n) out[k] = Math.max(-TUNE_MAX, Math.min(TUNE_MAX, n)); });
    if (!Object.keys(out).length) return { on: false, far: false, m: {} };
    const l = get(LOC_KEY) || {}, p = s.tunePos;
    const far = !!(p && isFinite(p.lat) && isFinite(l.lat) && _km(p.lat, p.lng, +l.lat, +l.lng) > 50);
    return { on: !far, far, m: far ? {} : out };
  }
  function tune(timings) {
    if (!timings) return timings;
    const m = tuneOf().m, out = Object.assign({}, timings);
    Object.keys(m).forEach(k => { if (/^\d\d:\d\d/.test(out[k] || '')) out[k] = _shift(out[k], m[k]); });
    return out;
  }
  function saveTune(m) {
    const s = settings(), l = get(LOC_KEY) || {}, clean = {};
    TUNABLE.forEach(k => { const n = Math.max(-TUNE_MAX, Math.min(TUNE_MAX, Math.round(Number(m && m[k])) || 0)); if (n) clean[k] = n; });
    if (Object.keys(clean).length) { s.tune = clean; s.tunePos = { lat: +l.lat, lng: +l.lng }; } else { delete s.tune; delete s.tunePos; }
    set(SET_KEY, s);
    // The saved copies other pages and the app read are kept with the correction; `raw` is what was loaded.
    const c = get('amn_today_tim');
    if (c && c.raw) { c.t = tune(c.raw); c.tom = tune(c.rawTom); set('amn_today_tim', c); }
    const o = get('amn_offline_times');
    if (o && o.raw) { o.days = tuneDays(o.raw); set('amn_offline_times', o); }
  }
  function tuneDays(days) { const out = {}; Object.keys(days || {}).forEach(k => { out[k] = tune(days[k]); }); return out; }
  window.AMN_PRAYER = { TUNABLE, TUNE_MAX, tune, tuneOf, tuneDays, saveTune, METHODS, BY_COUNTRY, settings, resolve, name, official, officialFile: (cc, y) => { const o = OFFICIAL[cc]; return o ? o.url(o.years.includes(y) ? y : o.years[o.years.length - 1]) : null; }, save: s => set(SET_KEY, Object.assign({}, settings(), s, { v: 2 })) };
})();
