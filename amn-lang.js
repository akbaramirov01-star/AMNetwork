// AM Network — the language of a first visit (24 Dec 2026).
// Every page reads localStorage 'amn_lang' and used to fall back to English (the cabinet: Russian), so a
// phone set to Arabic, French or Turkish still opened an English form. This runs before the page's own
// scripts and picks the phone's language ONCE; after that only the language menu changes it.
// 'en' without our mark was written by the old default, not chosen by the person, so it is re-checked once.
// The phone app has no Google Analytics at all (its user agent ends with AMNetworkApp/1).
if (/AMNetworkApp\//.test(navigator.userAgent)) window['ga-disable-G-G4GSRVJB5M'] = true;
(function () {
  try {
    var ls = window.localStorage, KEY = 'amn_lang', MARK = 'amn_lang_auto';
    if (ls.getItem(MARK)) return;
    var OK = ['en', 'ar', 'ru', 'tj', 'id', 'tr', 'zh', 'ms', 'fr', 'de'];
    var cur = ls.getItem(KEY) || ls.getItem('amLang');
    if (!cur || cur === 'en' || OK.indexOf(cur) < 0) {
      // Uzbek, Kazakh and Kyrgyz phones: no such version yet, Russian is the closest one we have.
      var ALIAS = { tg: 'tj', 'in': 'id', uz: 'ru', kk: 'ru', ky: 'ru' }, pick = 'en';
      var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
      for (var i = 0; i < list.length; i++) {
        var c = String(list[i]).toLowerCase().split(/[-_]/)[0];
        c = ALIAS[c] || c;
        if (OK.indexOf(c) >= 0) { pick = c; break; }
      }
      ls.setItem(KEY, pick);
    }
    ls.setItem(MARK, '1');
  } catch (e) {}
})();

// Tajik dates and names (1 Jan 2027). Chrome, Android and most desktops have no 'tg' language data and silently
// answered in English ("Friday, January 1"). Where it is missing: Russian formatting with Tajik months and weekdays.
(function () {
  try {
    var D = Intl.DateTimeFormat;
    if (D.supportedLocalesOf(['tg']).length) return;
    var W = { 'января': 'январ', 'январь': 'январ', 'февраля': 'феврал', 'февраль': 'феврал', 'марта': 'март', 'апреля': 'апрел', 'апрель': 'апрел', 'мая': 'май', 'июня': 'июн', 'июнь': 'июн', 'июля': 'июл', 'июль': 'июл', 'августа': 'август', 'сентября': 'сентябр', 'сентябрь': 'сентябр', 'октября': 'октябр', 'октябрь': 'октябр', 'ноября': 'ноябр', 'ноябрь': 'ноябр', 'декабря': 'декабр', 'декабрь': 'декабр',
      'воскресенье': 'якшанбе', 'понедельник': 'душанбе', 'вторник': 'сешанбе', 'среда': 'чоршанбе', 'четверг': 'панҷшанбе', 'пятница': 'ҷумъа', 'суббота': 'шанбе', 'вс': 'яшб', 'пн': 'дшб', 'вт': 'сшб', 'ср': 'чшб', 'чт': 'пшб', 'пт': 'ҷмъ', 'сб': 'шнб' };
    var tj = function (s) { return String(s).replace(/[а-яё]+/gi, function (w) { return W[w.toLowerCase()] || w; }).replace(/\s*г\.(?=$|[\s,)])/g, ''); };
    var isTg = function (l) { l = Array.isArray(l) ? l[0] : l; return /^tg(-|$)/i.test(String(l || '')); };
    var ru = function (l) { return String(Array.isArray(l) ? l[0] : l).replace(/^tg/i, 'ru').replace(/^ru-TJ/i, 'ru'); };
    ['toLocaleDateString', 'toLocaleString', 'toLocaleTimeString'].forEach(function (k) {
      var f = Date.prototype[k];
      Date.prototype[k] = function (l, o) { return isTg(l) ? tj(f.call(this, ru(l), o)) : f.apply(this, arguments); };
    });
    var F = function (l, o) {
      if (!isTg(l)) return new D(l, o);
      var x = new D(ru(l), o), g = x.format;
      Object.defineProperty(x, 'format', { value: function (d) { return tj(g(d)); } });
      return x;
    };
    F.prototype = D.prototype; F.supportedLocalesOf = D.supportedLocalesOf.bind(D); Intl.DateTimeFormat = F;
    ['NumberFormat', 'DisplayNames'].forEach(function (k) {
      var N = Intl[k]; if (!N) return;
      var G = function (l, o) { return new N(isTg(l) ? ru(l) : l, o); };
      G.prototype = N.prototype; G.supportedLocalesOf = N.supportedLocalesOf.bind(N); Intl[k] = G;
    });
    var n = Number.prototype.toLocaleString;
    Number.prototype.toLocaleString = function (l, o) { return isTg(l) ? n.call(this, ru(l), o) : n.apply(this, arguments); };
  } catch (e) {}
})();
