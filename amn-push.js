/* AM Network — Web Push helper shared by /prayer-times/ and /today/ (Dec 2026).
 *
 * One push subscription per device, carrying a set of reminder kinds:
 *   jumua   — the Friday reminder (server works out the local Friday itself)
 *   bedtime — a few minutes after this device's own Isha, every night
 * The server never computes prayer times, so for "bedtime" this file sends
 * the next ~30 days of local Isha times (UTC seconds) plus the chosen offset,
 * on opt-in and again whenever a page refreshes its prayer times.
 *
 * Times come from the same place as the rest of the site: the official
 * timetable where we have one (Tajikistan, via AMN_PRAYER.official), AlAdhan
 * otherwise, with the method/school the visitor chose on /prayer-times/.
 * Needs /amn-prayer-method.js loaded first. Nothing personal is sent: no
 * location, only the push endpoint, the times, the UTC offset and the language.
 */
(function () {
  const API_BASE = 'https://amnetwork.onrender.com';
  const KINDS_KEY = 'amn_push_kinds', BT_MIN_KEY = 'amn_bedtime_min', BT_SYNC_KEY = 'amn_bedtime_sync';
  const LOC_KEY = 'amn_pt_loc';
  const BT_CHOICES = [10, 20, 30, 45];
  const pad2 = n => String(n).padStart(2, '0');
  const J = {
    get(k, d) { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const dayKey = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  function at(hhmm, base) { const [h, m] = String(hhmm).slice(0, 5).split(':').map(Number); const d = new Date(base || Date.now()); d.setHours(h, m, 0, 0); return d; }

  function supported() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
  async function reg() { return navigator.serviceWorker.ready; }
  async function subscription() { try { const r = await reg(); return r ? await r.pushManager.getSubscription() : null; } catch (e) { return null; } }
  function b64(s) {
    const p = '='.repeat((4 - s.length % 4) % 4), raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from([...raw].map(c => c.charCodeAt(0)));
  }
  function bedtimeMin() { const n = parseInt(J.get(BT_MIN_KEY, 20), 10); return BT_CHOICES.includes(n) ? n : 20; }
  function setBedtimeMin(n) { n = parseInt(n, 10); if (BT_CHOICES.includes(n)) J.set(BT_MIN_KEY, n); }

  /* Which kinds this device asked for. A subscription from before Dec 2026
     has no local record: it can only be the Friday reminder. */
  async function kinds() {
    const sub = await subscription();
    if (!sub) return [];
    const k = J.get(KINDS_KEY, null);
    return Array.isArray(k) ? k : ['jumua'];
  }

  /* The next 30 days of prayer timings for the saved location:
     [{ base: Date (local midnight), timings: {Fajr, Isha, …} }], sorted. */
  async function days30(raw) {   // raw = without the visitor's own mosque correction
    const lc = J.get(LOC_KEY, null); if (!lc || !window.AMN_PRAYER) return [];
    const st = AMN_PRAYER.settings(), mid = AMN_PRAYER.resolve(st).id, now = new Date();
    const months = [[now.getFullYear(), now.getMonth() + 1]]; const nx = new Date(now.getFullYear(), now.getMonth() + 1, 1); months.push([nx.getFullYear(), nx.getMonth() + 1]);
    const days = [];
    // Official timetable (Tajikistan) day by day where we have it; AlAdhan fills any day it does not cover.
    const offDays = {};
    if (st.method === 'auto' && AMN_PRAYER.official) {
      for (let i = 0; i <= 31; i++) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
        const o = await AMN_PRAYER.official(lc.cc, lc.lat, lc.lng, d).catch(() => null);
        if (o) offDays[dayKey(d)] = o.timings;
      }
    }
    const covered = d => !!offDays[dayKey(d)];
    for (const [y, m] of months) {
      // skip AlAdhan for a month the official table fully covers (within the 30-day window)
      let need = false;
      for (let d = new Date(y, m - 1, 1); d.getMonth() === m - 1; d.setDate(d.getDate() + 1)) {
        if (d >= new Date(now.toDateString()) && d <= new Date(+now + 30 * 864e5) && !covered(d)) { need = true; break; }
      }
      if (!need) continue;
      const r = await fetch('https://api.aladhan.com/v1/calendar/' + y + '/' + m + '?latitude=' + lc.lat + '&longitude=' + lc.lng + '&method=' + mid + '&school=' + (st.school || 0)).then(x => x.json());
      (r.data || []).forEach(x => days.push({ key: x.date.gregorian.date, timings: x.timings }));
    }
    Object.keys(offDays).forEach(k => { const [yy, mm, dd] = k.split('-'); days.push({ key: dd + '-' + mm + '-' + yy, timings: offDays[k] }); });
    const end = new Date(+now + 30 * 864e5), seen = {}, out = [];
    days.forEach(x => {
      const [dd, mm, yy] = x.key.split('-').map(Number), base = new Date(yy, mm - 1, dd);
      if (base < new Date(now.toDateString()) || base > end) return;
      if (seen[dayKey(base)]) return; seen[dayKey(base)] = 1;
      out.push({ base, timings: raw === true ? offDays[dayKey(base)] || x.timings : AMN_PRAYER.tune(offDays[dayKey(base)] || x.timings) });
    });
    return out.sort((a, b) => a.base - b.base);
  }

  /* Upcoming local Isha times as UTC seconds (what the server stores). */
  async function ishaTimes() {
    const now = Date.now(), min = bedtimeMin();
    return (await days30())
      .map(x => Math.floor(at(x.timings.Isha, x.base).getTime() / 1000))
      .filter(s => s * 1000 + min * 6e4 > now + 60e3)
      .slice(0, 31);
  }

  async function post(sub, ks, lang, withTimes) {
    const body = { subscription: sub.toJSON(), kinds: ks, utcOffsetMinutes: -new Date().getTimezoneOffset(), lang: lang || 'en' };
    if (withTimes && ks.includes('bedtime')) {
      const times = await ishaTimes();
      if (!times.length) throw new Error('no prayer times');
      body.bedtime = { times, offsetMinutes: bedtimeMin() };
    }
    const r = await fetch(API_BASE + '/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('save failed ' + r.status);
    J.set(KINDS_KEY, ks);
    if (body.bedtime) J.set(BT_SYNC_KEY, { at: Date.now(), sig: syncSig(lang) });
  }

  function syncSig(lang) {
    const lc = J.get(LOC_KEY, {}) || {}, st = window.AMN_PRAYER ? AMN_PRAYER.settings() : {};
    return [lc.lat, lc.lng, st.method, st.school, JSON.stringify(window.AMN_PRAYER ? AMN_PRAYER.tuneOf().m : {}), bedtimeMin(), lang, -new Date().getTimezoneOffset()].join('|');
  }

  /* Turn one kind on or off; returns the new list of kinds. Throws on failure
     (no permission, backend asleep/unconfigured, no location for bedtime). */
  async function setKind(kind, on, lang) {
    const cur = await kinds();
    const next = on ? Array.from(new Set(cur.concat(kind))) : cur.filter(k => k !== kind);
    const existing = await subscription();
    if (!next.length) {
      if (existing) {
        await fetch(API_BASE + '/push/unsubscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: existing.endpoint }) }).catch(() => {});
        await existing.unsubscribe().catch(() => {});
      }
      J.del(KINDS_KEY); J.del(BT_SYNC_KEY);
      return [];
    }
    let sub = existing, fresh = false;
    if (!sub) {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('permission');
      const res = await fetch(API_BASE + '/push/public-key');
      if (!res.ok) throw new Error('no key');
      const { publicKey } = await res.json();
      sub = await (await reg()).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(publicKey) });
      fresh = true;
    }
    try { await post(sub, next, lang, next.includes('bedtime')); }
    catch (e) { if (fresh) await sub.unsubscribe().catch(() => {}); throw e; }
    if (!next.includes('bedtime')) J.del(BT_SYNC_KEY);
    return next;
  }

  /* Called when a page has (re)loaded prayer times: if the bedtime reminder is
     on, re-send the next 30 nights when they are older than ~20 h or anything
     that changes them (place, method, offset, language, time zone) changed. */
  async function syncBedtime(lang, force) {
    try {
      if (!supported()) return false;
      const ks = await kinds(); if (!ks.includes('bedtime')) return false;
      const last = J.get(BT_SYNC_KEY, null);
      if (!force && last && Date.now() - last.at < 20 * 36e5 && last.sig === syncSig(lang)) return false;
      const sub = await subscription(); if (!sub) return false;
      await post(sub, ks, lang, true);
      return true;
    } catch (e) { return false; }
  }

  window.AMN_PUSH = { API_BASE, BT_CHOICES, supported, subscription, kinds, setKind, syncBedtime, days30, ishaTimes, bedtimeMin, setBedtimeMin };
})();
