// Children play for 30 or 60 minutes: a notice, a second notice, then the game saves itself and closes for two or three hours.
// Nobody is asked "child or grown-up?": every new player fills in a small card with the date of birth and is not told what it is for,
// because a clever child would choose what gives more time. Some minutes later the age is asked once more in another form; who made
// the date up answers wrongly and quietly gets the time of a young person. Only a parent page explains it and can change it: at once
// with the code of the parents, without a code from the next day on. Everything stays on this device.
const KEY = 'amn_city_kid_v1', H = 36e5, $ = i => document.getElementById(i), num = v => Number.isFinite(+v) ? +v : 0;
export const rules = {
  fresh: (lim, rest, o = {}) => ({ v: 2, lim, rest, used: 0, told: 0, last: 0, lock: 0, ...o }),
  // full years on a day; b: [year, month 1-12, day]
  age(b, now) { const t = new Date(now), y = t.getFullYear() - b[0]; return t.getMonth() + 1 < b[1] || t.getMonth() + 1 === b[1] && t.getDate() < b[2] ? y - 1 : y; },
  time: a => a < 13 ? 30 : a < 18 ? 60 : 0,
  // the card of a new player
  card(b, now) { const a = rules.age(b, now); return rules.fresh(rules.time(a), a < 10 ? 3 : 2, { b, chk: a >= 18 ? 0 : 1 }); },
  // the second question: does the age fit the date? if not, the time of a young person
  check(d, years, now) { const ok = Math.abs(rules.age(d.b, now) - years) <= 1; d.chk = 1; if (!ok) { d.lim = Math.min(60, rules.time(years) || 60); d.odd = 1; } return ok; },
  // what the parents set; without their code it begins tomorrow
  plan(d, lim, rest, now, code) { if (code) { d.lim = lim; d.rest = rest; d.odd = 0; d.chk = 1; if (!lim) d.lock = 0; delete d.next; } else { const t = new Date(now); d.next = { lim, rest, at: new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1).getTime() }; } },
  due(d, now) { if (d?.next && now >= d.next.at) { d.lim = d.next.lim; d.rest = d.next.rest; d.odd = 0; d.chk = 1; if (!d.lim) d.lock = 0; delete d.next; return true; } return false; },
  // seconds of play are added; the answer says what to do now: '', 'one', 'two', 'end'
  add(d, sec, now) { if (!d?.lim) return ''; if (d.last && now - d.last > d.rest * H) { d.used = 0; d.told = 0; } d.last = now; d.used += sec; const left = d.lim * 60 - d.used, a = d.lim > 30 ? 600 : 420, b = d.lim > 30 ? 240 : 150; if (left <= 0) { d.lock = now + d.rest * H; d.used = 0; d.told = 0; return 'end'; } if (left <= b && d.told < 2) { d.told = 2; return 'two'; } if (left <= a && d.told < 1) { d.told = 1; return 'one'; } return ''; },
  locked: (d, now) => d?.lim && d.lock > now ? d.lock - now : 0,
  // what was saved, with foreign or old data made harmless; who was set as a child by the old question stays one
  read(t, now) { let a = null; try { a = JSON.parse(t || 'null'); } catch (e) {} if (!a || typeof a !== 'object') return null; const lim = [0, 30, 60, 90].includes(a.lim) ? a.lim : 30, rest = a.rest === 3 ? 3 : 2; if (a.v === 1) return lim ? rules.fresh(lim, rest, { chk: 1, used: num(a.used), told: num(a.told), last: num(a.last), lock: Math.min(num(a.lock), now + 3 * H) }) : null; if (a.v !== 2) return null; const d = rules.fresh(lim, rest, { used: num(a.used), told: num(a.told), last: Math.min(num(a.last), now), lock: Math.min(num(a.lock), now + 3 * H), chk: a.chk ? 1 : 0, odd: a.odd ? 1 : 0 }); if (Array.isArray(a.b) && a.b.length === 3 && a.b.every(v => Number.isInteger(v))) d.b = a.b; else d.chk = 1; if (/^\d{4}$/.test(a.code || '')) d.code = a.code; if (a.next && [0, 30, 60, 90].includes(a.next.lim)) d.next = { lim: a.next.lim, rest: a.next.rest === 3 ? 3 : 2, at: num(a.next.at) }; return d; },
};
export class Kid {
  constructor(api) {
    Object.assign(this, api); let t = this.LS.get(KEY); if (!t) { const m = /(?:^|; )amn_city_k=([^;]+)/.exec(document.cookie); try { if (m) t = decodeURIComponent(m[1]); } catch (e) {} } this.d = rules.read(t, Date.now()); if (rules.due(this.d, Date.now())) this.save(); const b = this.box = document.createElement('div'); b.id = 'kid'; b.hidden = true; document.body.append(b); this.n = 0; this.play = 0;
  }
  // twice, so that emptying one of the two does not give new time
  save() { const t = JSON.stringify(this.d); this.LS.set(KEY, t); try { document.cookie = 'amn_city_k=' + encodeURIComponent(t) + ';path=/city;max-age=31536000;SameSite=Lax' + (location.protocol === 'https:' ? ';Secure' : ''); } catch (e) {} }
  get open() { return !this.box.hidden; }
  T(k, v) { return this.esc(this.t(k, v)); }
  show(html, btns) { this.box.innerHTML = '<div class="kd" role="dialog" aria-modal="true">' + html + '<div class="kd-b">' + btns.map((x, i) => '<button type="button" class="b' + (x[2] ? ' ' + x[2] : '') + '" data-i="' + i + '">' + x[0] + '</button>').join('') + '</div></div>'; this.box.hidden = false; this.box.querySelectorAll('[data-i]').forEach(e => { e.onclick = () => btns[+e.dataset.i][1](); }); this.box.querySelector('select,input,button')?.focus({ preventScroll: true }); }
  hide() { this.box.hidden = true; this.box.innerHTML = ''; clearInterval(this.iv); }
  // before every start: the card once, and is the rest over?
  gate(then) { if (rules.locked(this.d, Date.now())) return this.lock(); if (this.d) return then(); this.ask(then); }
  pick(id, label, list) { return '<label class="kd-s"><span>' + this.T(label) + '</span><select id="' + id + '"><option value="">—</option>' + list.map(([v, x]) => '<option value="' + v + '">' + this.esc(x) + '</option>').join('') + '</select></label>'; }
  ask(then) {
    const y = new Date().getFullYear(), l = this.lang?.() || 'en', mon = i => { try { return new Intl.DateTimeFormat(l === 'tj' ? 'tg' : l === 'ar' ? 'ar-u-nu-latn' : l, { month: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, i, 15))); } catch (e) { return String(i + 1); } }, R = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => { const v = a < b ? a + i : a - i; return [v, String(v)]; });
    this.show('<h2>' + this.T('kd_card') + '</h2><p>' + this.T('kd_born') + '</p><div class="kd-3">' + this.pick('kdD', 'kd_day', R(1, 31)) + this.pick('kdM', 'kd_mon', R(1, 12).map(([v]) => [v, mon(v - 1)])) + this.pick('kdY', 'kd_year', R(y - 3, y - 100)) + '</div><p class="mut">' + this.T('kd_here') + '</p>', [[this.T('kd_next'), () => { const b = [+$('kdY').value, +$('kdM').value, +$('kdD').value]; if (!b.every(Boolean) || new Date(b[0], b[1] - 1, b[2]).getMonth() !== b[1] - 1) { this.buzz(30); this.box.querySelectorAll('select').forEach(s => s.classList.toggle('no', !s.value)); if (b.every(Boolean)) $('kdD').classList.add('no'); return; } this.d = rules.card(b, Date.now()); this.save(); this.buzz(8); this.hide(); then?.(); }, 'gold']]);
  }
  // the second question, in the middle of the play
  again() { const f = n => { rules.check(this.d, n, Date.now()); this.save(); this.buzz(8); this.hide(); }; this.show('<h2>' + this.T('kd_card') + '</h2><p>' + this.T('kd_howold') + '</p><div class="kd-3">' + this.pick('kdA', 'kd_age', Array.from({ length: 97 }, (_, i) => [i + 4, String(i + 4)])) + '</div>', [[this.T('kd_next'), () => { const v = +$('kdA').value; if (!v) { this.buzz(30); $('kdA').classList.add('no'); return; } f(v); }, 'gold']]); }
  // a sum for the grown-up, to be typed: a child without help does not pass by chance
  sum(ok, no) { const a = 13 + Math.floor(Math.random() * 16), b = 12 + Math.floor(Math.random() * 9), c = 11 + Math.floor(Math.random() * 60); this.show('<h2>' + this.T('kd_grown') + '</h2><p class="kq" dir="ltr">' + a + ' × ' + b + ' + ' + c + ' = ?</p><input id="kdC" class="kd-c" inputmode="numeric" maxlength="4" autocomplete="off" dir="ltr" aria-label="' + this.T('kd_grown') + '">', [[this.T('kd_next'), () => { if (+$('kdC').value === a * b + c) ok(); else { this.buzz(40); no(); } }, 'gold'], [this.T('kd_back'), no]]); }
  code(title, ok, no) { this.show('<h2>' + this.T('kd_change') + '</h2><p>' + this.T(title) + '</p><input id="kdC" class="kd-c" inputmode="numeric" maxlength="4" autocomplete="off" dir="ltr" aria-label="' + this.T(title) + '">', [[this.T('kd_next'), () => { const v = $('kdC').value.trim(); if (!/^\d{4}$/.test(v) || ok(v) === false) { this.buzz(40); $('kdC').classList.add('no'); $('kdC').value = ''; } }, 'gold'], [this.T('kd_back'), no]]); }
  // the page of the parents: what the game does, how long, which rest, their code
  parents(done) {
    const go = known => { const d = this.d, set = (lim, rest) => { this.d ||= rules.fresh(30, 2, { chk: 1 }); rules.plan(this.d, lim, rest, Date.now(), known || !d); this.save(); if (known || !d) return this.d.code ? done() : this.code('kd_code_new', v => { this.d.code = v; this.save(); done(); }, done); this.show('<h2>' + this.T('kd_change') + '</h2><p>' + this.T('kd_tomorrow') + '</p>', [[this.T('kd_ok'), () => this.code('kd_code_new', v => { this.d.code = v; this.save(); done(); }, done), 'gold']]); }, rest = lim => lim ? this.show('<h2>' + this.T('kd_rest') + '</h2>', [[this.T('kd_h2'), () => set(lim, 2), 'gold'], [this.T('kd_h3'), () => set(lim, 3)]]) : set(0, 2); this.show('<h2>' + this.T('kd_change') + '</h2><p>' + this.T('kd_par_d') + '</p><p class="mut">' + this.T('kd_par_2') + '</p>' + (d ? '<p class="mut">' + this.T(d.lim ? 'kd_now2' : 'kd_now3', { n: d.lim }) + '</p>' : ''), [[this.T('kd_min', { n: 30 }), () => rest(30)], [this.T('kd_hour'), () => rest(60)], [this.T('kd_min', { n: 90 }), () => rest(90)], [this.T('kd_free'), () => rest(0)], [this.T('kd_back'), done]]); };
    if (this.d?.code) return this.code('kd_code', v => v === this.d.code ? (go(true), true) : false, done); this.sum(() => go(false), done);
  }
  set() { this.parents(() => { this.hide(); this.after?.(); }); }
  // called every frame while somebody plays; true: the game must close now
  tick(dt) {
    if (!this.d || this.open) return false; this.n += Math.min(dt, .5); if (this.n < 1) return false; this.play += this.n; if (!this.d.chk && this.d.b && this.play > 240 && !this.busy?.()) { this.n = 0; this.again(); return false; } if (!this.d.lim) { this.n = 0; return false; }
    const r = rules.add(this.d, this.n, Date.now()); this.n = 0; if (r || this.d.used % 10 < 1) this.save(); if (r === 'end') return true; if (r) { const m = Math.max(1, Math.round((this.d.lim * 60 - this.d.used) / 60)); this.buzz([30, 60, 30]); this.show('<span class="kd-n">' + (r === 'one' ? 1 : 2) + '</span><h2>' + this.T('kd_left', { n: m }) + '</h2><p>' + this.T(r === 'one' ? 'kd_one' : 'kd_two') + '</p>', [[this.T('kd_ok'), () => this.hide(), 'gold']]); } return false;
  }
  lock() { const f = () => { const l = rules.locked(this.d, Date.now()); if (!l) { this.hide(); return this.after?.(); } const m = Math.ceil(l / 6e4), e = $('kdT'); if (e) e.textContent = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }; this.show('<h2>' + this.T('kd_end') + '</h2><p>' + this.T('kd_end_d', { n: this.d.rest }) + '</p><p class="kq" id="kdT" dir="ltr"></p><p class="mut">' + this.T('kd_ideas') + '</p>', [[this.T('kd_site'), () => { location.href = '/today/'; }, 'gold'], [this.T('kd_change'), () => this.set()]]); f(); clearInterval(this.iv); this.iv = setInterval(f, 15000); }
  label() { return this.T('kd_change'); }
  // links out of the game are not for everybody
  small() { const d = this.d; return !d?.b || rules.age(d.b, Date.now()) < 13 || !!d.odd; }
}
