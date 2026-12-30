// The smartphone of the hero. It is taken out of the pocket over the game, the city goes on behind it. One element #phone with its own
// style; when the phone is put away the page is as it was. Rules: phone-rules.js, look: phone-look.js, the apps: phone-apps.js.
import * as L from './life.js';
import * as D from './day.js';
import * as R from './phone-rules.js';
import { CSS, APPS, ic, wall } from './phone-look.js';
import { NET, mark } from './phone-net.js';
import { wsvg } from './dayui.js';
import { apps } from './phone-apps.js';
const { min, max, abs, round, hypot } = Math, GRID = ['nb', 'soc', 'bank', 'work', 'health', 'cal', 'sky', 'taxi', 'set'], DOCK = ['am', 'msg', 'map', 'cam'], own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, small = () => innerWidth < 760 || innerHeight <= 500;
export class Phone {
  constructor(life) { this.life = life; this.e = null; this.shown = false; this.app = ''; this.view = null; this.shots = []; this.pics = new Map(); this.sec = 0; this.last = null; this.acc = 0; this.onKey = v => this.key(v); addEventListener('keydown', this.onKey, true); }
  get on() { return this.shown; }
  get s() { return this.life.s; }
  // the state of the phone lives in the save; an old save gets a new phone
  get p() { const s = this.s; if (!s) return null; if (s.ph?.v !== 1) s.ph = R.fresh(s); return s.ph; }
  t(k, v) { return this.life.t('ph_' + k, v); }
  T(k, v) { return this.life.esc(this.t(k, v)); }
  esc(x) { return this.life.esc(x); }
  n1(v) { const l = this.life.lang(); return new Intl.NumberFormat(l === 'tj' ? 'ru' : l === 'ar' ? 'ar-u-nu-latn' : l, { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(v); }
  deg(t) { const v = round(t); return (v > 0 ? '+' : v < 0 ? '−' : '') + abs(v) + '°'; }
  // money that comes through the phone (a review, a loan given and returned); connect life.pay(n) to count it in your own way
  pay(n) { const l = this.life, s = this.s; if (!n) return; if (l.pay) l.pay(n); else { s.money = max(0, s.money + n); if (n > 0) s.earned += n; } l.save(); l.hud?.(); }
  ctx() { const l = this.life, s = this.s, w = l.wx || {}, work = L.age(s) >= 18 || s.job; return { temp: w.temp ?? 18, today: !!w.today, snow: !!w.snow, cover: D.cover(s, l.cl), bloom: D.leaves(s, l.cl).bloom, off: D.off(s, s.cc), duty: !!l.duty?.(), home: !!l.pl?.home && !!l.st && this.far('home') < 60, start: D.OPEN[work ? 'work' : 'school'][0] }; }
  // how many things wait for the hero: for the round mark on the button of the game
  badge() { const s = this.s; if (!s?.ph) return 0; return R.unread(s) + (L.age(s) >= R.SOCIAL ? R.waiting(s) : 0); }
  // a ready round button for the game; the mark on it is kept fresh by tick()
  btn() { if (L.age(this.s) < R.FROM) return ''; const n = this.badge(); return '<button class="ib" id="lPhn" type="button" aria-label="' + this.T('phone') + '"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6.500" y="2.800" width="11" height="18.400" rx="2.600"/><path d="M10.500 18.300h3"/></svg><em' + (n ? '' : ' hidden') + '>' + n + '</em></button>'; }

  // ——— every frame of the city: steps, the clock of the phone, letters, news
  tick(dt) {
    const l = this.life, S = l.st; if (!l.on || !l.ready || !S || !this.s) return; const P = S.p, n = performance.now(); if (dt === undefined) dt = min(.3, (n - (this.t0 || n)) / 1000); this.t0 = n; this.p;
    if (this.last && !S.ride && !P.sat && !S.fly) { const d = hypot(P.x - this.last[0], P.z - this.last[1]); if (d < 3) R.walk(this.s, d); } this.last = [P.x, P.z];
    this.sec -= dt; if (this.sec <= 0) { this.sec = 1; this.beat(); } if (this.shown && (this.app === 'cam' || !this.paced)) this['l_' + this.app]?.(dt); this.paced = false;
  }
  beat() {
    const l = this.life, s = this.s, p = this.p, P = l.st.p; if (!this.g && !l.inside && own(l, 'make') && 'under' in l.make) l.make.under ? l.make = l.make.under : delete l.make; R.newDay(s); R.record(s); R.jarOf(s); if (this.shown && !this.idle) p.use += 1; for (const k of new Set(['home', p.pr?.k || 'home'])) { const e = l.pl?.[k]; if (e && hypot(e.x - P.x, e.z - P.z) < 40) { const m = R.near(s, k); if (m) this.news(m); } }
    if (!l.fastTo && l.speed !== 0) { const c = this.ctx(), m = R.mail(s, c); if (m) { if (m.k === 'back') this.pay(m.v); this.news(m); } const old = L.age(s) >= R.SOCIAL; for (const q of R.settle(s)) if (old && q.g) this.tell('nb', this.t(q.g > 0 ? 'nb_up' : 'nb_down', { n: l.num(abs(q.g)) }), q.g > 0); if (old && R.offer(s)) this.tell('nb', this.t('of_t'), true); }
    const b = document.getElementById('lPhn')?.querySelector('em'), n = this.badge(); if (b) { b.hidden = !n; b.textContent = n; } if (this.shown) { this.stat(); this.fresh(); }
  }
  // a letter has come: a mark from above when the phone is open, one line over the city when it is in the pocket
  news(m) { const w = this.who(m.w), x = this.mt(m); if (this.shown && this.app === 'msg' && this.view?.w === m.w) { m.r = 1; this.render(true); this.down(); this.life.buzz(8); return; } this.shown ? this.banner('<span class="ph-av" style="--h:' + w.h + '" aria-hidden="true">' + w.i + '</span>', w.n, x, () => { this.app === 'msg' ? this.to({ w: m.w }) : this.go('msg', { w: m.w }); }) : this.life.toast(w.n + ': ' + (x.length > 84 ? x.slice(0, 80).replace(/\s+\S*$/, '') + '…' : x)); this.life.buzz([10, 40, 10]); }
  tell(app, x, good) { if (this.shown) { if (this.app !== app) this.banner(this.icon(app), this.name(app), x, () => this.go(app)); else this.render(true); } else if (good) this.life.toast(this.name(app) + ': ' + x); }
  banner(pic, a, b, f) { const e = this.q('.ph-bn'); e.innerHTML = pic + '<span><b></b><small></small></span>'; e.querySelector('b').textContent = a; e.querySelector('small').textContent = b; e.onclick = () => { this.hush(); if (!this.q('.ph-lk').hidden) this.unlock(true); f(); }; e.hidden = false; void e.offsetWidth; e.classList.add('on'); clearTimeout(this.bt); this.bt = setTimeout(() => this.hush(), 5200); }
  hush() { clearTimeout(this.bt); const e = this.q('.ph-bn'); if (!e) return; e.classList.remove('on'); this.bt = setTimeout(() => { e.hidden = true; }, 400); }

  // ——— names, pictures of people and apps
  // a pupil has a school where a grown-up has work
  kid() { const s = this.s; return L.age(s) < 18 && !s.job; }
  name(a) { return a === 'map' ? this.life.t('go_map') : a === 'taxi' ? this.life.t('how_taxi') : a === 'work' ? this.life.t(this.kid() ? 'pl_school' : 'a_work') : a === 'health' ? this.life.t('k_health') : this.t('a_' + a); }
  icon(a, n = 0) { return '<span class="ph-ic" style="--a:' + APPS[a][0] + ';--b:' + APPS[a][1] + '">' + (a === 'am' ? '<img src="/icons/icon-192.png" alt="" width="60" height="60">' : a === 'soc' ? '<i class="sf">' + NET.map(q => mark(q, 13)).join('') + '</i>' : ic(a === 'work' && this.kid() ? 'hat' : a, 30, 1.7)) + (n ? '<em>' + n + '</em>' : '') + '</span>'; }
  person(n) { return this.t(n > R.NAMES ? 'nf' + (n - R.NAMES) : 'nm' + n); }
  who(w) {
    const l = this.life, s = this.s, q = R.people(s)[w] || {}, named = { pal1: 'pal', pal2: 'pal', mate: 'mate', neigh: 'neigh', cuz: 'cuz', pupil: 'pupil', sib: 'sib' }[w] || (/^c\d$/.test(w) ? 'child' : ''), role = { pal: ['palm', 'palf'], sib: ['bro', 'sis'], child: ['son', 'dau'] }[named], first = x => this.esc([...x][0] || '?'), h = [...w].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 360;
    if (named) { const n = this.t((q.m === false ? 'nf' : 'nm') + (q.n || 1)); return { n, r: this.t('w_' + (role ? role[q.m === false ? 1 : 0] : named)), i: first(n), h }; } const n = w === 'half' ? l.t(s.sex === 'm' ? 'fm_wife' : 'fm_husband') : w === 'clin' ? l.t('pl_clinic') : w === 'zak' ? l.t('pl_zakat') : this.t('w_' + w); return { n, r: '', i: w === 'clin' ? l.svg('med', 21) : w === 'zak' ? l.svg('need', 21) : w === 'unk' ? '?' : first(n), h };
  }
  // the text of a letter and of an answer
  mt(m, a = '') {
    if (m.text) return this.t(m.pending ? 'smsTyping' : m.reply.startsWith('sms') ? m.reply : 'r_'+m.reply);
     const l = this.life, s = this.s; return this.t('m_' + m.k + a, { n: l.num(m.v || 0), j: this.low(s.dream ? l.t('J_' + s.dream) : ''), c: l.cityName(s.city), t: this.deg(m.v > 0 && m.k === 'cuz' ? m.v - 100 : l.wx?.temp ?? 18) }); }
  // a word inside a sentence: German keeps its capitals
  low(x) { const l = this.life.lang(); return l === 'de' || !x ? x : x[0].toLocaleLowerCase(l === 'tj' ? 'ru' : l) + x.slice(1); }
  place(k) { return this.life.t('pl_' + k); }
  far(k) { const l = this.life, P = l.st.p, e = Array.isArray(k) ? { x: k[0], z: k[1] } : l.pl[k]; return e ? hypot(e.x - P.x, e.z - P.z) : 0; }
  metres(d) { return this.life.t('go_m', { n: this.life.num(round(d / 10) * 10) }); }

  // ——— the body of the phone
  q(x) { return this.e?.querySelector(x); }
  build() {
    const lang = this.life.lang(); if (this.e && this.lang === lang) return; this.e?.remove(); this.lang = lang; const e = this.e = document.createElement('div'); e.id = 'phone'; e.dir = lang === 'ar' ? 'rtl' : 'ltr'; e.lang = lang === 'tj' ? 'tg' : lang; e.hidden = true;
    e.innerHTML = '<style>' + CSS + '</style><div class="ph-bg"></div><div class="ph-dev" role="dialog" aria-label="' + this.T('phone') + '" tabindex="-1"><i class="ph-key k1"></i><i class="ph-key k2"></i><i class="ph-key k3"></i><div class="ph-scr"><div class="ph-home"></div><section class="ph-app" hidden></section><div class="ph-lk" hidden></div><section class="ph-rd" hidden></section><div class="ph-st"><b></b><i></i><span></span></div><nav class="ph-nv"><button type="button" class="fl" data-do="back" aria-label="' + this.T('back') + '">' + ic('back', 21, 2.2) + '</button><button type="button" class="pill" data-do="home" aria-label="' + this.T('home') + '"></button><button type="button" data-do="away" aria-label="' + this.T('away') + '" title="' + this.T('away') + '">' + ic('away', 21, 2.2) + '</button></nav><button type="button" class="ph-bn" hidden></button></div></div>';
    document.body.append(e); this.q('.ph-bg').onclick = () => this.close(); e.addEventListener('click', v => { const b = v.target.closest?.('[data-do]'); if (!b || b.disabled || !e.contains(b)) return; if (this.drag) return; const [f, ...a] = b.dataset.do.split('|'); this.life.buzz(5); this['x_' + f]?.(...a, b); }); e.addEventListener('pointerdown', () => { this.held = 1; }, true); for (const n of ['pointerup', 'pointercancel']) e.addEventListener(n, () => { this.held = 0; }, true); e.addEventListener('scroll', () => { this.rolled = performance.now(); }, true); this.pull();
  }
  // one motion: from … to, then the element rests in its own style
  go0(el, frames, ms, ease = 'cubic-bezier(.2,.85,.25,1)') { if (!el?.animate || calm()) return Promise.resolve(); return el.animate(frames, { duration: ms, easing: ease }).finished.catch(() => {}); }
  // the finger on the lower bar: up to the home screen, down into the pocket; on the lock: up to open
  pull() {
    const nav = this.q('.ph-nv'), dev = this.q('.ph-dev'), lk = this.q('.ph-lk'); const on = (el, mode) => { let id = null, y0 = 0, t0 = 0, dy = 0; el.addEventListener('pointerdown', v => { if (v.button) return; id = v.pointerId; y0 = v.clientY; t0 = performance.now(); dy = 0; this.drag = false; });
      el.addEventListener('pointermove', v => { if (v.pointerId !== id) return; dy = v.clientY - y0; if (abs(dy) > 7 && !this.drag) { this.drag = true; try { el.setPointerCapture(id); } catch (e) {} } if (!this.drag) return; const a = this.q('.ph-app'); if (mode === 'lock') lk.style.transform = 'translateY(' + min(0, dy) + 'px)'; else if (dy > 0) dev.style.transform = 'translateY(' + dy + 'px)'; else { dev.style.transform = 'none'; if (this.app) { const k = max(.7, 1 + dy / 900); a.style.transform = 'translateY(' + dy * .4 + 'px) scale(' + k + ')'; a.style.borderRadius = min(44, -dy / 2) + 'px'; } } });
      const up = v => { if (v.pointerId !== id) return; id = null; if (!this.drag) return; const sp = dy / max(1, performance.now() - t0), a = this.q('.ph-app'); setTimeout(() => { this.drag = false; }, 0); const rest = (x, tr) => { const f = x.style.transform; x.style.transform = tr; x.style.borderRadius = ''; this.go0(x, [{ transform: f }, { transform: tr || 'none' }], 260); }; if (v.type === 'pointercancel') { rest(mode === 'lock' ? lk : dev, mode === 'lock' ? '' : 'none'); if (this.app) rest(a, ''); return; } if (mode === 'lock') { if (dy < -60 || sp < -.5) this.unlock(); else rest(lk, ''); } else if (dy > 74 || sp > .7 && dy > 24) this.close(); else if (dy > 0) rest(dev, 'none'); else if (this.app && (dy < -44 || sp < -.4)) this.home(); else if (this.app) rest(a, ''); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }; on(nav, 'nav'); on(lk, 'lock');
  }

  // ——— out of the pocket and back
  open(app) {
    const l = this.life, s = this.s; if (!s || !l.ready || !l.st || l.modal?.() || l.ap || l.intro) return false; if (L.age(s) < R.FROM) { l.toast(l.t('lf_early', { n: R.FROM })); return false; } if (this.shown) { if (app) this.go(app); return true; } const p = this.p; R.newDay(s); l.unchat?.(true); this.build(); const e = this.e, dev = this.q('.ph-dev'); this.shown = true; this.s0 = s; this.in0 = !!l.inside; this.focus0 = document.activeElement; this.guard(true); document.querySelectorAll('#toasts>*').forEach(x => x.remove()); e.hidden = false; this.theme(); this.stat(); this.paint();
    const same = this.shutAt && performance.now() - this.shutAt < 90000 && this.app && this.app !== 'cam' && !app; if (app) { p.lock = s.days; this.q('.ph-lk').hidden = true; this.go(app, null, true); } else if (p.lock !== s.days) { this.app = ''; this.view = null; this.q('.ph-app').hidden = true; this.lock(); } else { this.q('.ph-lk').hidden = true; if (same) this.go(this.app, this.view, true); else { this.app = ''; this.view = null; this.q('.ph-app').hidden = true; this.bar(); } } this.road();
    void dev.offsetWidth; e.classList.add('up'); dev.style.transform = 'none'; this.go0(dev, [{ transform: 'translateY(calc(100% + 60px)) rotate(5deg)' }, { transform: 'translateY(-6px) rotate(-.3deg)', offset: .72 }, { transform: 'none' }], 560, 'cubic-bezier(.22,.8,.3,1)'); dev.focus({ preventScroll: true }); clearInterval(this.iv); this.iv = setInterval(() => this.watch(), 250); l.buzz(10); return true;
  }
  close(now) {
    if (!this.shown) return; const e = this.e, dev = this.q('.ph-dev'); this.shown = false; this.shutAt = performance.now(); clearInterval(this.iv); clearTimeout(this.bt); this.q('.ph-bn').hidden = true; this.quit(); this.guard(false); e.classList.remove('up'); const f = dev.style.transform || 'none', end = () => { if (this.shown || !this.e) return; e.hidden = true; dev.style.transform = ''; }; dev.style.transform = 'translateY(calc(100% + 60px)) rotate(4deg)'; if (now) end(); else this.go0(dev, [{ transform: f }, { transform: 'translateY(calc(100% + 60px)) rotate(4deg)' }], 340, 'cubic-bezier(.5,0,.85,.4)').then(end); if (this.life.on) { this.life.save(); this.life.hud?.(); } const b = document.getElementById('lPhn') || this.focus0; if (b?.isConnected) b.focus?.({ preventScroll: true }); this.focus0 = null;
  }
  // the life is over or left: nothing of the phone stays on the page
  drop() { if (this.shown) this.close(true); this.quit(); clearInterval(this.iv); clearTimeout(this.bt); this.e?.remove(); this.e = null; this.app = ''; this.view = null; this.last = null; this.big = this.ln = this.fd = null; this.shots = []; this.pics.clear(); }
  // what an app holds while it is open: the page of the site, the eye of the camera
  quit() { this.typing(false); this.eye?.(false); this.unpage?.(); }
  watch() { const l = this.life; if (!l.on || l.s !== this.s0) return this.drop(); if (l.modal?.() || l.chatQ || !l.ready || l.ap || !!l.inside !== this.in0) return this.close(); this.road(); }
  // the Back button of the browser: the page asks life.mk and calls life.make() before it would end the life; only for that one moment they answer for the phone
  guard(on) {
    const l = this.life; if (on === !!this.g) return; if (!on) { const v = l.mk, g = this.g; this.g = null; delete l.mk; l.mk = v; if (l.make === g.f) g.m ? l.make = g.m : delete l.make; return; }
    // a room that was entered with the phone in the hand gives back what it found: our own answer from before; take what lies under it
    let v = l.mk; const m0 = own(l, 'make') ? l.make : null, m = m0 && 'under' in m0 ? m0.under : m0, back = () => window.event?.type === 'popstate' && this.shown, f = (...a) => { if (back()) return this.back(); if (this.shown) this.close(); return (m || Object.getPrototypeOf(l).make).apply(l, a); }; f.under = m; this.g = { f, m }; l.make = f; Object.defineProperty(l, 'mk', { configurable: true, enumerable: true, get: () => back() ? { phone: 1 } : v, set: x => { v = x; } });
  }
  typing(on) {
    const vv=window.visualViewport;
    this.detachInput?.();
    this.detachInput=null;
    this.composing=false;
    if (!on) return;
    this.life.releaseInput?.();
    const el=this.e, fit=()=>{
      el.style.height=(vv?.height || innerHeight)+'px';
      el.style.top=(vv?.offsetTop || 0)+'px';
      this.down();
    };
    el.classList.add('writing');
    vv?.addEventListener('resize',fit);
    vv?.addEventListener('scroll',fit);
    fit();
    this.detachInput=()=>{
      el.classList.remove('writing');
      vv?.removeEventListener('resize',fit);
      vv?.removeEventListener('scroll',fit);
      el.style.height=el.style.top='';
    };
  }
  key(v) {
    if (this.shown && v.target?.closest?.('.sms')) {
      if (v.isComposing || this.composing) return;
      if (v.key==='Escape') { v.preventDefault(); v.target.blur(); }
      if (v.repeat && v.key==='Enter') v.preventDefault();
      return;
    }
    const l = this.life, typing = v.target?.closest?.('input,textarea,select'), plain = !v.ctrlKey && !v.metaKey && !v.altKey && !v.repeat; if (!this.shown) { if (v.code === 'KeyP' && plain && !typing && l.on && l.ready && !l.modal?.() && !l.inside && !l.mk && !l.ap && document.body.classList.contains('life')) { v.preventDefault(); this.open(); } return; }
    if (v.key === 'Escape') { v.preventDefault(); v.stopImmediatePropagation(); return this.back(); } if (v.code === 'KeyP' && plain && !typing) { v.preventDefault(); return this.close(); }
    if (this.e.contains(v.target)) { if (v.key === 'Tab' && small()) this.ring(v); if (/^( |Enter|Tab|Home|End|Page(Up|Down)|Arrow\w+)$/.test(v.key)) v.stopImmediatePropagation(); }
  }
  // on a small screen the focus stays in the phone
  ring(v) { const L1 = [...this.q('.ph-scr').querySelectorAll('button:not([disabled]),iframe,[tabindex="0"]')].filter(b => b.offsetParent && !b.closest('[hidden]')), a = L1[0], z = L1[L1.length - 1]; if (!a) return; if (v.shiftKey && (document.activeElement === a || document.activeElement === this.q('.ph-dev'))) { v.preventDefault(); z.focus(); } else if (!v.shiftKey && document.activeElement === z) { v.preventDefault(); a.focus(); } }
  // while the phone covers a small screen, the city behind it needs only ten pictures a second: call it at the top of Life.frame
  pace(dt) { this.paced = true; if (this.shown && this.app !== 'cam') this['l_' + this.app]?.(dt); if (!this.shown || !small() || this.app === 'cam') { const a = this.acc; this.acc = 0; return min(.1, dt + a); } this.acc += dt; if (this.acc < .092) return 0; const a = min(.1, this.acc); this.acc = 0; return a; }

  // ——— lock, home, apps
  x_away() { this.close(); }
  x_home() { if (this.app) this.home(); else { const h = this.q('.ph-home'); this.go0(h, [{ transform: 'none' }, { transform: 'scale(.985)' }, { transform: 'none' }], 200); } }
  x_back() { this.back(); }
  x_open(a) { this.go(a); }
  x_unlock(a) { this.unlock(); if (a && APPS[a]) this.go(a); }
  back() { if (!this.q('.ph-rd').hidden || !this.q('.ph-lk').hidden) return this.close(); if (!this.app) return this.close(); if (this.up?.()) return; this.home(); }
  theme() { const s = this.s, p = this.p, t = D.times(this.life.lat ?? 40, s), n = p.look === 2 || p.look !== 1 && (s.t < t.rise + .1 || s.t > t.set - .1); this.e.dataset.th = n ? 'night' : 'day'; }
  // the look of the sky now, for icons
  sky() { const s = this.s, w = this.life.wx || {}, t = D.times(this.life.lat ?? 40, s); return w.snow ? 'snow' : w.wet ? 'rain' : w.cloud > .5 ? 'cloud' : s.t < t.rise || s.t > t.set ? 'moon' : 'sun'; }
  stat() { const s = this.s, b = R.power(s), e = this.q('.ph-st'), sig = D.clock(s.t) + b + this.sky() + round(this.life.wx?.temp ?? 18); if (this.st0 === sig + this.lang) return; this.st0 = sig + this.lang; e.firstElementChild.textContent = D.clock(s.t); e.lastElementChild.innerHTML = wsvg(this.sky(), 16) + '<span>' + this.deg(this.life.wx?.temp ?? 18) + '</span><span class="ph-bt' + (b < 16 ? ' lo' : '') + '" role="img" aria-label="' + b + '%"><u style="width:' + round(b * .19) + 'px"></u></span>'; this.theme(); const h = this.q('.ph-lk .h'); if (h) h.textContent = D.clock(s.t); }
  bar() { const dark = !this.app || ['cam', 'am', 'map', 'sky'].includes(this.app) && !this.view?.gal && this.view?.one === undefined || !this.q('.ph-lk').hidden || !this.q('.ph-rd').hidden; this.q('.ph-scr').dataset.bar = dark ? 'light' : 'ink'; this.q('.ph-scr').dataset.app = this.q('.ph-lk').hidden ? this.app : ''; this.q('.ph-nv [data-do=back]').hidden = !this.app; }
  lock() {
    const l = this.life, s = this.s, c = this.ctx(), k = this.q('.ph-lk'), N = R.notices(s, c), row = n => { const v = n.v, m = v.m, w = m && this.who(m.w), a = m ? w.n : this.name(n.app), b = m ? this.mt(m) : n.k === 'zak' ? l.t('zt_due', { n: l.num(v.n) }) : n.k === 'job' || n.k === 'les' ? this.t('nt_' + n.k + (v.on ? 1 : ''), { t: D.clock(v.t) }) : this.t('nt_' + n.k); return '<button type="button" data-do="unlock|' + n.app + '">' + this.icon(n.app, m && v.n > 1 ? v.n : 0) + '<span><b>' + this.esc(a) + '</b><small>' + this.esc(b) + '</small></span></button>'; };
    k.style.background = wall(this.p.wall); k.innerHTML = '<p class="d">' + this.esc(l.names('w')[D.week(s)] + ', ' + l.date(true)) + '</p><p class="h">' + D.clock(s.t) + '</p><p class="w">' + wsvg(this.sky(), 21) + '<span dir="ltr">' + this.deg(l.wx?.temp ?? 18) + '</span><span>' + this.T('sk_' + (this.sky() === 'moon' ? 'sun' : this.sky())) + '</span></p><div class="ns">' + N.map(row).join('') + '</div><button type="button" class="go" data-do="unlock">' + ic('up', 18, 2.2) + '<span>' + this.T('unlock') + '</span></button>'; k.style.transform = ''; k.hidden = false; k.onclick = v => { if (!v.target.closest('[data-do]') && !this.drag) this.unlock(); }; this.bar();
  }
  unlock(now) { const k = this.q('.ph-lk'); if (k.hidden) return; this.p.lock = this.s.days; const f = k.style.transform || 'none', end = () => { k.hidden = true; k.style.transform = ''; this.bar(); }; if (now) return end(); this.go0(k, [{ transform: f, opacity: 1 }, { transform: 'translateY(-60%)', opacity: 0 }], 300).then(end); k.style.transform = 'translateY(-60%)'; k.style.pointerEvents = 'none'; setTimeout(() => { k.style.pointerEvents = ''; }, 320); this.go0(this.q('.ph-home'), [{ transform: 'scale(1.06)', opacity: .4 }, { transform: 'none', opacity: 1 }], 380); }
  // the home screen: the day, the weather, the steps, and the apps
  paint() {
    const l = this.life, s = this.s, p = this.p, c = this.ctx(), h = this.q('.ph-home'), kid = this.kid(), busy = kid ? L.age(s) >= 7 : !!s.job && (s.office || 0) < 2, dt = c.off ? this.t('nt_off') : !busy ? '' : !c.duty ? this.t('wk_done') : this.t((kid ? 'nt_les' : 'nt_job') + (s.t >= c.start ? 1 : ''), { t: D.clock(c.start) }), sk = this.sky(), B = { msg: R.unread(s), nb: L.age(s) >= R.SOCIAL ? R.waiting(s) : 0 }, app = (a, dock) => '<button type="button" data-do="open|' + a + '" data-app="' + a + '"' + (dock ? ' aria-label="' + this.esc(this.name(a)) + (B[a] ? ' ' + B[a] : '') + '" title="' + this.esc(this.name(a)) + '"' : '') + '>' + this.icon(a, B[a]) + (dock ? '' : '<span>' + this.esc(this.name(a)) + '</span>') + '</button>';
    h.style.background = wall(p.wall); h.innerHTML = '<div class="ph-wg"><button type="button" class="dy" data-do="open|cal"><em>' + this.esc(l.names('w')[D.week(s)]) + '</em><b>' + s.d + '</b><em>' + this.esc(l.names('m')[D.month(s)]) + '</em>' + (dt ? '<small>' + ic(c.off ? 'home' : kid ? 'hat' : 'work', 15) + '<span>' + this.esc(dt) + '</span></small>' : '') + '</button><button type="button" class="wx" data-do="open|sky">' + wsvg(sk, 34) + '<span><b>' + this.deg(l.wx?.temp ?? 18) + '</b><small>' + this.T('sk_' + (sk === 'moon' ? 'sun' : sk)) + '</small></span></button><button type="button" class="sp" data-do="open|health">' + this.ringOf(p.steps / R.GOAL, 44, 5, ic('steps', 21)) + '<span><b id="phStep">' + l.num(p.steps) + '</b><small>' + this.T('hl_steps') + '</small></span></button></div><div class="ph-ap">' + GRID.filter(a => a !== 'soc' || !l.small?.()).map(a => app(a)).join('') + '</div><div class="ph-dk">' + DOCK.map(a => app(a, 1)).join('') + '</div>'; this.hs = this.sigHome();
  }
  sigHome() { const s = this.s; return [this.badge(), s.d, this.sky(), round(this.life.wx?.temp ?? 18), !!this.life.duty?.(), this.p.wall, this.lang].join(); }
  ringOf(v, z, w, inner = '') { const r = (z - w) / 2, c = 2 * Math.PI * r; return '<span style="position:relative;display:grid;place-items:center;width:' + z + 'px;height:' + z + 'px;flex:none"><svg width="' + z + '" height="' + z + '" viewBox="0 0 ' + z + ' ' + z + '" style="position:absolute;inset:0;transform:rotate(-90deg)" aria-hidden="true"><circle cx="' + z / 2 + '" cy="' + z / 2 + '" r="' + r + '" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-width="' + w + '"/><circle cx="' + z / 2 + '" cy="' + z / 2 + '" r="' + r + '" fill="none" stroke="var(--rg,#f0d48a)" stroke-width="' + w + '" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - min(1, v))).toFixed(1) + '"' + (v > .004 ? '' : ' opacity="0"') + '/></svg>' + inner + '</span>'; }
  // the place of an icon on the screen: apps grow out of it and go back into it
  spot(a) { const b = this.q('.ph-home [data-app=' + a + '] .ph-ic'), r = this.q('.ph-scr').getBoundingClientRect(), q = b?.getBoundingClientRect(); return q?.width ? { x: q.left + q.width / 2 - r.left - r.width / 2, y: q.top + q.height / 2 - r.top - r.height / 2, k: q.width / r.width } : { x: 0, y: r.height * .2, k: .3 }; }
  go(app, view, now) {
    if (!APPS[app]) return; if (!this.q('.ph-lk').hidden) this.unlock(true); const was = this.app; if (was) this.quit(); this.app = app; this.view = view || null; const a = this.q('.ph-app'); for (const x of a.getAnimations?.() || []) x.cancel(); a.style.transform = a.style.borderRadius = a.style.opacity = ''; a.hidden = false; this.render(); const h = this.q('.ph-home'); h.classList.add('far'); if (!now && !was) { const o = this.spot(app); this.go0(a, [{ transform: 'translate(' + o.x + 'px,' + o.y + 'px) scale(' + o.k + ')', opacity: .2, borderRadius: '90px' }, { transform: 'none', opacity: 1, borderRadius: '0' }], 360); } else if (!now) this.go0(a, [{ opacity: 0 }, { opacity: 1 }], 200);
  }
  home() {
    const app = this.app; if (!app) return; this.quit(); this.app = ''; this.view = null; const a = this.q('.ph-app'), h = this.q('.ph-home'); this.paint(); h.classList.remove('far'); this.bar(); const o = this.spot(app), f = a.style.transform || 'none', end = () => { if (this.app) return; a.hidden = true; a.innerHTML = ''; a.style.transform = a.style.borderRadius = a.style.opacity = ''; }; a.style.opacity = 0; a.style.transform = 'translate(' + o.x + 'px,' + o.y + 'px) scale(' + o.k + ')'; this.go0(a, [{ transform: f, opacity: 1, borderRadius: '10px' }, { transform: a.style.transform, opacity: 0, borderRadius: '90px' }], 300).then(end);
  }
  // a deeper page of an app and the way back
  to(view, back) { this.view = view; this.render(); const b = this.q('.ph-app'), d = (this.e.dir === 'rtl' ? -1 : 1) * (back ? -1 : 1); this.go0(b, [{ transform: 'translateX(' + d * 34 + 'px)', opacity: .2 }, { transform: 'none', opacity: 1 }], 240); }
  render(keep) {
    if (!this.app) return; const a = this.q('.ph-app'), b0 = a.querySelector('.ph-b'), y = keep && b0 ? b0.scrollTop : 0, f = keep && a.contains(document.activeElement) ? document.activeElement.dataset?.do : ''; a.dataset.a = this.app; const html=this['a_' + this.app]();
    const form=keep && this.app==='msg' && a.querySelector('.sms');
    if (form && html.includes('class="sms"')) {
      // Leave the original input mounted so a reply cannot dismiss the OS keyboard or interrupt IME.
      const tmp=document.createElement('template');
      tmp.innerHTML=html;
      tmp.content.querySelector('.sms').remove();
      while (a.firstChild!==form) a.firstChild.remove();
      a.prepend(tmp.content);
    } else { this.typing(false); a.innerHTML=html; }
     const b = a.querySelector('.ph-b'); if (b) { b.scrollTop = y; if (!b.hasAttribute('tabindex')) b.tabIndex = -1; } this['w_' + this.app]?.(a, keep); if (f) [...a.querySelectorAll('[data-do]')].find(x => x.dataset.do === f)?.focus({ preventScroll: true }); this.sg = this['s_' + this.app]?.(); this.bar();
  }
  // once a second: only what has changed is drawn again
  fresh() { if (!this.q('.ph-lk').hidden || this.held || performance.now() - (this.rolled || 0) < 600) return; if (!this.app) { if (this.hs !== this.sigHome()) this.paint(); else { const e = document.getElementById('phStep'); if (e) e.textContent = this.life.num(this.p.steps); } return; } const g = this['s_' + this.app]?.(); if (g !== undefined && g !== this.sg) this.render(true); }
  down() { const b = this.q('.ph-app .ph-b'); if (b) b.scrollTop = b.scrollHeight; }
  // nobody looks into a phone at the wheel or on a bicycle
  moving() { const S = this.life.st; return !!S && (S.ride === 1 || S.ride === 2) && (!!S.path || abs(S.p.v) > 1); }
  road() { const e = this.q('.ph-rd'), m = this.moving(); if (m !== e.hidden) return; e.hidden = !m; if (m) { this.eye?.(false); e.innerHTML = ic('wheel', 74, 1.4) + '<h1>' + this.T('dr_t') + '</h1><p>' + this.T('dr_d') + '</p><button type="button" class="ph-btn g" data-do="away">' + this.T('away') + '</button>'; } this.bar(); }
  hd(title, o = {}) { return o.back ? '<header class="ph-hd in"><button type="button" class="rb bk fl" data-do="back" aria-label="' + this.T('back') + '">' + ic('back', 22, 2.2) + '</button>' + (o.pic || '') + '<h1>' + this.esc(title) + (o.sub ? '<small>' + this.esc(o.sub) + '</small>' : '') + '</h1>' + (o.right || '') + '</header>' : '<header class="ph-hd"><h1>' + this.esc(title) + '</h1>' + (o.right || '') + '</header>'; }
}
Object.assign(Phone.prototype, apps);
