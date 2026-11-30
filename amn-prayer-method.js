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
  window.AMN_PRAYER = { METHODS, BY_COUNTRY, settings, resolve, name, save: s => set(SET_KEY, Object.assign({ v: 2 }, s)) };
})();
