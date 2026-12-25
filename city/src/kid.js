// Children play for 30 or 60 minutes: a notice, a second notice, then the game saves itself and closes for two or three hours.
// Only on this device; a grown-up answers a small sum to change the setting.
const KEY = 'amn_city_kid_v1', H = 36e5, $ = i => document.getElementById(i);
export const rules = {
  fresh: (who, lim, rest) => ({ v: 1, who, lim, rest, used: 0, told: 0, last: 0, lock: 0 }),
  // seconds of play are added; the answer says what to do now: '', 'one', 'two', 'end'
  add(d, sec, now) { if (!d?.lim) return ''; if (d.last && now - d.last > d.rest * H) { d.used = 0; d.told = 0; } d.last = now; d.used += sec; const left = d.lim * 60 - d.used, a = d.lim > 30 ? 600 : 420, b = d.lim > 30 ? 240 : 150; if (left <= 0) { d.lock = now + d.rest * H; d.used = 0; d.told = 0; return 'end'; } if (left <= b && d.told < 2) { d.told = 2; return 'two'; } if (left <= a && d.told < 1) { d.told = 1; return 'one'; } return ''; },
  locked: (d, now) => d?.lim && d.lock > now ? d.lock - now : 0,
};
export class Kid {
  constructor(api) { Object.assign(this, api); try { const d = JSON.parse(this.LS.get(KEY) || 'null'); this.d = d && d.v === 1 && [0, 30, 60].includes(d.lim) ? d : null; } catch (e) { this.d = null; } const b = this.box = document.createElement('div'); b.id = 'kid'; b.hidden = true; document.body.append(b); this.n = 0; }
  save() { this.LS.set(KEY, JSON.stringify(this.d)); }
  get open() { return !this.box.hidden; }
  T(k, v) { return this.esc(this.t(k, v)); }
  show(html, btns) { this.box.innerHTML = '<div class="kd" role="dialog" aria-modal="true">' + html + '<div class="kd-b">' + btns.map((x, i) => '<button type="button" class="b' + (x[2] ? ' ' + x[2] : '') + '" data-i="' + i + '">' + x[0] + '</button>').join('') + '</div></div>'; this.box.hidden = false; this.box.querySelectorAll('[data-i]').forEach(e => { e.onclick = () => btns[+e.dataset.i][1](); }); this.box.querySelector('button')?.focus({ preventScroll: true }); }
  hide() { this.box.hidden = true; this.box.innerHTML = ''; clearInterval(this.iv); }
  // before every start: who plays? and is the rest over?
  gate(then) { if (rules.locked(this.d, Date.now())) return this.lock(); if (this.d) return then(); this.ask(then); }
  ask(then) { const set = (w, l) => { this.d = rules.fresh(w, l, 2); this.save(); this.buzz(8); this.hide(); if (l) return this.rest(then); then?.(); }; this.show('<h2>' + this.T('kd_who') + '</h2><p class="mut">' + this.T('kd_d') + '</p>', [[this.T('kd_a') + '<small>' + this.T('kd_min', { n: 30 }) + '</small>', () => set('child', 30)], [this.T('kd_b') + '<small>' + this.T('kd_hour') + '</small>', () => set('teen', 60)], [this.T('kd_c') + '<small>' + this.T('kd_free') + '</small>', () => this.sum(() => set('adult', 0), () => this.ask(then))]]); }
  rest(then) { const f = h => { this.d.rest = h; this.save(); this.hide(); then?.(); }; this.show('<h2>' + this.T('kd_rest') + '</h2>', [[this.T('kd_h2'), () => f(2), 'gold'], [this.T('kd_h3'), () => f(3)]]); }
  // a small sum for the grown-up
  sum(ok, no) { const a = 12 + Math.floor(Math.random() * 8), b = 6 + Math.floor(Math.random() * 4), v = a * b, o = [v, v + b, v - 10, v + 14].sort(() => Math.random() - .5); this.show('<h2>' + this.T('kd_grown') + '</h2><p class="kq" dir="ltr">' + a + ' × ' + b + ' = ?</p>', [...o.map(x => [String(x), () => x === v ? ok() : (this.buzz(40), no()), 'num'])]); }
  set() { this.sum(() => { this.d = null; this.ask(() => this.after?.()); }, () => { this.hide(); this.after?.(); }); }
  // called every frame while somebody plays; true: the game must close now
  tick(dt) { if (!this.d?.lim || this.open) return false; this.n += Math.min(dt, .5); if (this.n < 1) return false; const r = rules.add(this.d, this.n, Date.now()); this.n = 0; if (r || this.d.used % 10 < 1) this.save(); if (r === 'end') return true; if (r) { const m = Math.max(1, Math.round((this.d.lim * 60 - this.d.used) / 60)); this.buzz([30, 60, 30]); this.show('<span class="kd-n">' + (r === 'one' ? 1 : 2) + '</span><h2>' + this.T('kd_left', { n: m }) + '</h2><p>' + this.T(r === 'one' ? 'kd_one' : 'kd_two') + '</p>', [[this.T('kd_ok'), () => this.hide(), 'gold']]); } return false; }
  lock() { const f = () => { const l = rules.locked(this.d, Date.now()); if (!l) { this.hide(); return this.after?.(); } const m = Math.ceil(l / 6e4), e = $('kdT'); if (e) e.textContent = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); }; this.show('<h2>' + this.T('kd_end') + '</h2><p>' + this.T('kd_end_d', { n: this.d.rest }) + '</p><p class="kq" id="kdT" dir="ltr"></p><p class="mut">' + this.T('kd_ideas') + '</p>', [[this.T('kd_site'), () => { location.href = '/today/'; }, 'gold'], [this.T('kd_change'), () => this.set()]]); f(); clearInterval(this.iv); this.iv = setInterval(f, 15000); }
  label() { const d = this.d; return d ? this.T(d.lim ? 'kd_now' : 'kd_now0', { n: d.lim }) : this.T('kd_who'); }
}
