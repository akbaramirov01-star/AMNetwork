const CACHE = 'amnetwork-v166-audit';
// Must match QURAN_OFFLINE_CACHE in quran/index.html byte-for-byte — that
// page is the only writer of this bucket (a per-surah "save for offline"
// button). It is user data (surahs someone explicitly chose to keep) and
// must survive every site update, unlike the CACHE bucket above.
const QURAN_OFFLINE_CACHE = 'amn-quran-offline-v1';
const QURAN_OFFLINE_HOSTS = ['api.quran.com', 'everyayah.com'];
// The "Download for offline" pack (/offline/). Like the Quran bucket it is
// user data — what someone chose to keep for a trip with no signal — so it
// must survive every CACHE bump. /offline/ is its only writer. Must match
// PACK in offline/index.html byte-for-byte.
const OFFLINE_PACK = 'amn-offline-pack-v1';
// Third-party files the pack may hold: hadith editions (fawazahmed0),
// dua/dhikr (fitrahive), 99 Names (KabDeveloper) and the Google Fonts the
// pages use. Served cache-first from the pack once downloaded; never
// written here at runtime — only an explicit download fills the pack.
const PACK_HOSTS = ['cdn.jsdelivr.net', 'raw.githubusercontent.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];
// Amanah City keeps its own files here (city/src/main.js fills it on the first
// visit), so the game opens without a network, also inside the app, and a site
// update does not make people download it again.
const GAME_CACHE = 'amn-game-v1';
const STATIC = [
  '/',
  '/index.html',
  '/amn-lang.js?v=20270101',
  '/i18n-data.js',
  '/faq-assistant.js?v=20261130b',
  '/voice-assistant.js?v=20261224',
  '/assistant-ui.js?v=20261124',
  '/site-motion.js?v=20261124',
  '/amn-site.js?v=20270102',
  '/i18n-data.js?v=cb0637b911',
  '/i18n-data.js?v=7f8a280e16',
  '/logo.webp',
  '/favicon.svg?v=20260914',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/app-180.png',
  '/icons/app-192.png',
  '/zakat/currency.js?v=20270101',
  '/zakat/livestock.js?v=20270102',
  '/apply/review.js?v=20261214',
  '/academy/progress-transfer.js?v=20270101',
  '/updates/',
  '/updates/index.html',
  '/zakat/',
  '/zakat/metal-prices.js?v=20270101',
  '/zakat/index.html',
  '/ai_scoring/',
  '/ai_scoring/index.html',
  '/investors/',
  '/investors/index.html',
  '/apply/',
  '/apply/index.html',
  '/academy/quran-course/qc.js?v=20270101',
  '/academy/quran-course/qc.css?v=20270101',
  '/academy/',
  '/academy/index.html',
  '/privacy/',
  '/privacy/index.html',
  '/givers/',
  '/family/',
  '/verification/',
  '/today/',
  '/today/index.html',
  '/demo/',
  '/demo/index.html',
  '/amn-demo.js',
  '/amn-prayer-method.js',
  '/amn-push.js',
  '/verification/index.html',
  '/videos/',
  '/givers/index.html',
  '/family/index.html',
  '/terms/',
  '/terms/index.html',
  '/faq/',
  '/faq/index.html',
  '/why-zakat/',
  '/why-zakat/index.html',
  '/team/',
  '/team/index.html',
  '/roadmap/',
  '/roadmap/index.html',
  '/tasbeeh/',
  '/tasbeeh/index.html',
  '/calendar/',
  '/calendar/index.html',
  '/qibla/',
  '/qibla/index.html',
  '/prayer-times/',
  '/prayer-times/index.html',
  '/hadith/',
  '/hadith/index.html',
  '/hadith/enc.js?v=20261230',
  '/games/',
  '/games/index.html',
  '/games/games.js?v=20261225',
  '/sunnah/',
  '/sunnah/index.html',
  '/sunnah/day.js?v=20261224',
  '/sunnah/data/labels.json?v=20261224',
  '/names/data/plus.json?v=20261224',
  '/dua/',
  '/dua/sources.js?v=20270102',
  '/dua/index.html',
  '/offline.html',
  '/icons/app-maskable-192.png',
  '/icons/app-maskable-512.png',
  '/live/',
  '/live/index.html',
  '/names/',
  '/names/index.html',
  '/quran/',
  '/quran/index.html',
  '/quran/hifz.js',
  '/app/bridge/amn-native.js', '/app/bridge/amn-app.js', '/app/bridge/capacitor-core.js',
  '/offline/',
  '/stats/',
  '/masjids/',
  '/offline/index.html',
];

self.addEventListener('install', e => {
  // Cached one by one rather than with addAll(): addAll is all-or-nothing, so
  // a single 404 anywhere in this list (a renamed page, a stale ?v= hash)
  // silently aborts the install and the site loses offline support entirely,
  // with nothing to show for it. A missing entry should cost that one entry.
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(STATIC.map(url => c.add(url))).then(results => {
        const failed = results
          .map((r, i) => (r.status === 'rejected' ? STATIC[i] : null))
          .filter(Boolean);
        if (failed.length) console.warn('[sw] not precached:', failed);
      }))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== QURAN_OFFLINE_CACHE && k !== OFFLINE_PACK && k !== GAME_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const reqUrl = new URL(e.request.url);
  // fetch(url, {cache: 'reload'}) is how /offline/ asks for a fresh copy on
  // "Update": it must reach the network, not get the stored copy back.
  const reload = e.request.cache === 'reload';
  if (reqUrl.origin !== self.location.origin) {
    if (reload && (QURAN_OFFLINE_HOSTS.includes(reqUrl.hostname) || PACK_HOSTS.includes(reqUrl.hostname))) return;
    if (QURAN_OFFLINE_HOSTS.includes(reqUrl.hostname)) {
      e.respondWith(
        caches.open(QURAN_OFFLINE_CACHE)
          .then(c => c.match(e.request))
          .then(hit => hit || fetch(e.request))
      );
    }
    if (PACK_HOSTS.includes(reqUrl.hostname)) {
      e.respondWith(
        caches.open(OFFLINE_PACK)
          .then(c => c.match(e.request.url, { ignoreVary: true }))
          .then(hit => hit || fetch(e.request))
      );
      return;
    }
    // AlAdhan (prayer times, Hijri dates): always network first — times
    // depend on place and method. Only when the network fails, answer from
    // what the offline pack downloaded (see aladhanFromPack below).
    if (reqUrl.hostname === 'api.aladhan.com') {
      e.respondWith(fetch(e.request).catch(err => aladhanFromPack(reqUrl).then(r => {
        if (r) return r;
        throw err;
      })));
      return;
    }
    // Never persist third-party API quotes or private API responses.
    return;
  }

  // Adhan recordings, once downloaded with the offline pack. Audio elements
  // ask with Range headers, so a cached file is answered as a 206 slice.
  if (reqUrl.pathname.startsWith('/media/adhan/')) {
    e.respondWith(
      caches.open(OFFLINE_PACK)
        .then(c => c.match(reqUrl.origin + reqUrl.pathname, { ignoreVary: true }))
        .then(hit => {
          if (!hit) return fetch(e.request);
          const range = e.request.headers.get('range');
          return range ? rangeSlice(hit, range) : hit;
        })
    );
    return;
  }

  // Video goes straight to the network: Safari plays <video> through Range
  // requests (206) that a cache-first reply would break, and the films are
  // megabytes that should not fill the offline cache.
  if (reqUrl.pathname.startsWith('/media/') || e.request.headers.has('range')) return;

  // Network-first для HTML-страниц — всегда свежий контент
  // Network-first for pages, but never hang: on a slow or flaky connection (common in the
  // home-screen app) show the saved copy after 3.5 s and let the fresh one update the cache.
  if (e.request.mode === 'navigate') {
    const net = fetch(e.request).then(r => {
      if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {}); }
      return r;
    });
    const fallback = () => caches.match(e.request, { ignoreSearch: true })
      .then(hit => hit || caches.match('/offline.html'))
      .then(hit => hit || caches.match('/'));
    e.respondWith(new Promise(resolve => {
      let done = false;
      const timer = setTimeout(() => {
        caches.match(e.request, { ignoreSearch: true }).then(hit => { if (hit && !done) { done = true; resolve(hit); } });
      }, 3500);
      net.then(r => { if (!done) { done = true; clearTimeout(timer); resolve(r); } })
         .catch(() => { if (!done) { done = true; clearTimeout(timer); resolve(fallback()); } });
    }));
    e.waitUntil(net.catch(() => {}));
    return;
  }

  if (reload) {
    e.respondWith(fetch(e.request).catch(() => caches.match(e.request)));
    return;
  }

  // Cache-first для статики (иконки, шрифты, картинки)
  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(r => {
        if (r && r.status === 200 && r.type !== 'opaque') {
          // the game keeps its own files (their address holds a hash), so a site update does not throw them away
          const copy = r.clone(); caches.open(reqUrl.pathname.startsWith('/city/') ? GAME_CACHE : CACHE).then(c => c.put(e.request, copy)).catch(() => {});
        }
        return r;
      });
    })
  );
});

// ── Offline pack helpers ──
const json = obj => new Response(JSON.stringify(obj), { headers: { 'Content-Type': 'application/json' } });

async function rangeSlice(resp, range) {
  const buf = await resp.arrayBuffer();
  const len = buf.byteLength;
  const m = /bytes=(\d*)-(\d*)/.exec(range) || [];
  let start = m[1] ? parseInt(m[1], 10) : 0;
  let end = m[2] ? parseInt(m[2], 10) : len - 1;
  if (!m[1] && m[2]) { start = Math.max(0, len - parseInt(m[2], 10)); end = len - 1; }
  end = Math.min(end, len - 1);
  if (start > end || start >= len) {
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + len } });
  }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': resp.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + len,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

// Offline answers for api.aladhan.com, built only from responses the pack
// stored verbatim (/offline/ downloads them):
//  - any exact URL it holds (e.g. /v1/hToGCalendar/m/y) is returned as is;
//  - /v1/timings/DD-MM-YYYY?latitude&longitude&method&school is read from the
//    stored /v1/calendar/{y}/{m} month with the very same four parameters;
//  - /v1/gToH/DD-MM-YYYY and /v1/hToG/DD-MM-YYYY are read from the stored
//    /v1/hToGCalendar months (same objects AlAdhan returns for one day).
// Nothing is computed here: every value comes from AlAdhan's own response.
async function aladhanFromPack(u) {
  const c = await caches.open(OFFLINE_PACK);
  const exact = await c.match(u.href, { ignoreVary: true });
  if (exact) return exact;
  let m = /^\/v1\/timings\/(\d{2})-(\d{2})-(\d{4})$/.exec(u.pathname);
  if (m) {
    const p = u.searchParams;
    const key = 'https://api.aladhan.com/v1/calendar/' + parseInt(m[3], 10) + '/' + parseInt(m[2], 10) +
      '?latitude=' + p.get('latitude') + '&longitude=' + p.get('longitude') +
      '&method=' + p.get('method') + '&school=' + (p.get('school') || '0');
    const hit = await c.match(key, { ignoreVary: true });
    if (!hit) return null;
    const data = await hit.json();
    const want = m[1] + '-' + m[2] + '-' + m[3];
    const day = (data.data || []).find(d => d.date && d.date.gregorian && d.date.gregorian.date === want);
    if (!day) return null;
    const timings = {};
    Object.keys(day.timings || {}).forEach(k => { timings[k] = String(day.timings[k]).replace(/\s*\(.*\)\s*$/, ''); });
    return json({ code: 200, status: 'OK', data: { timings, date: day.date, meta: day.meta } });
  }
  m = /^\/v1\/(gToH|hToG)\/(\d{2}-\d{2}-\d{4})$/.exec(u.pathname);
  if (m) {
    const side = m[1] === 'gToH' ? 'gregorian' : 'hijri';
    const keys = (await c.keys()).filter(r => r.url.indexOf('api.aladhan.com/v1/hToGCalendar/') >= 0);
    for (const k of keys) {
      const r = await c.match(k, { ignoreVary: true });
      const data = r ? await r.json().catch(() => null) : null;
      const day = data && (data.data || []).find(d => d[side] && d[side].date === m[2]);
      if (day) return json({ code: 200, status: 'OK', data: { hijri: day.hijri, gregorian: day.gregorian } });
    }
  }
  return null;
}

// ── Web Push ──
// Fires when the site is closed — the whole point of moving off the
// Notification API. Payload is whatever ai_scoring/push_send.py built.
self.addEventListener('push', e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (err) {}
  const title = data.title || 'AM Network';
  e.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    icon: '/icons/app-192.png',
    badge: '/icons/monochrome-192.png',
    tag: data.tag || 'amnetwork',
    // The bedtime reminder (after Isha) always opens /today/, where the dua is shown.
    data: { url: data.url || (data.tag === 'bedtime' ? '/today/' : '/') },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || '/';
  // Focus an open tab if there is one rather than piling up new windows.
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(wins => {
    for (const w of wins) {
      if (w.url.includes(target) && 'focus' in w) return w.focus();
    }
    return clients.openWindow(target);
  }));
});
