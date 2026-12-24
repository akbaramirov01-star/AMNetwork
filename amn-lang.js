// AM Network — the language of a first visit (24 Dec 2026).
// Every page reads localStorage 'amn_lang' and used to fall back to English (the cabinet: Russian), so a
// phone set to Arabic, French or Turkish still opened an English form. This runs before the page's own
// scripts and picks the phone's language ONCE; after that only the language menu changes it.
// 'en' without our mark was written by the old default, not chosen by the person, so it is re-checked once.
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
