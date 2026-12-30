// The phone of the hero: pure rules without a picture, tested by tests/city-phone.test.cjs.
// Family, friends and neighbours write by what happens in the life; everything is chosen from templates (texts: ph_... in i18n), no live AI.
// Money is only moved, never made: no interest, no prizes. Prayer marks belong to the real person: the game never sees or counts them.
import { contact, compose, restoreSMS } from './sms.js';
import { rng } from './land.js';
import * as L from './life.js';
import * as D from './day.js';
import { family } from './plan.js';
const { min, max, round, floor, sqrt, abs } = Math, cl = (x, a, b) => min(b, max(a, x)), pad = n => String(n).padStart(2, '0'), num = (v, d = 0) => isFinite(+v) ? +v : d;
export const KEEP = 48, PER_DAY = 2, AGAIN = 30, GAIN = 1.5, SHOTS = 12, POSTS = 14, MONTHS = 24, GOAL = 8000, SOCIAL = 14, STAR = 1000, FROM = 7;

// ——— the state in the save: s.ph, small and plain
export const fresh = s => ({
  v: 1, wall: 0, look: 0, quiet: 1, lock: -1, use: 0,          // wallpaper; 0 by the sun, 1 light, 2 dark; quiet hours; day of the last unlocking; minutes in the phone today
  day: num(s.days), n: 0, up: 0, down: 0,                      // today: messages that came, what answers gave and took
  steps: 0, m: 0, week: [], o: [num(s.deeds), num(s.cnt?.read)], // steps today, metres that are not a step yet, the days before; good deeds and books at the start of the day
  money: [], mm: num(s.m), jar: null,                          // all money at the end of a month, up to 24 numbers; the saving jar: { g, n }
  box: [], sms: [], last: {}, pr: null, lend: null, at: num(s.days),    // messages, when a template was used, a promise, money lent to a friend, the last day at home
  nb: { f: round(8 + num(s.trust, 50) * .28), ok: 0, id: 0, n: 0, posts: [], like: [], ad: -99, deal: null, help: -1 },
});
// a saved phone is checked like any foreign data; L.load() lets only known things of a life through, so the phone is put back by restore()
export function clean(a, s) {
  if (!a || typeof a !== 'object' || a.v !== 1) return fresh(s); const p = fresh(s), I = (v, lo, hi, d = lo) => cl(floor(num(v, d)), lo, hi), A = x => Array.isArray(x) ? x : [], O = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  p.wall = I(a.wall, 0, 3); p.look = I(a.look, 0, 2); p.quiet = a.quiet === 0 ? 0 : 1; p.lock = I(a.lock, -1, 1e5, -1); p.use = cl(num(a.use), 0, 1440); p.day = I(a.day, 0, 1e5, p.day); p.n = I(a.n, 0, 9); p.up = cl(num(a.up), 0, GAIN); p.down = cl(num(a.down), 0, GAIN);
  p.steps = I(a.steps, 0, 99999); p.o = [cl(num(A(a.o)[0], p.o[0]), 0, 1e5), I(A(a.o)[1], 0, 1e5, p.o[1])]; p.week = A(a.week).slice(-6).map(v => I(v, 0, 99999)); p.money = A(a.money).slice(-MONTHS).map(v => I(v, 0, 3e7)); p.mm = I(a.mm, 0, 1100, p.mm); p.jar = GOALS.includes(O(a.jar).g) ? { g: a.jar.g, n: I(a.jar.n, 0, 1e7) } : null;
  p.sms = restoreSMS(a.sms);
  p.box = A(a.box).filter(x => x && MSG[x.k] && /^[a-z0-9]{2,6}$/.test(x.w || '')).slice(-KEEP).map(x => ({ k: x.k, w: x.w, d: I(x.d, 0, 1e5), t: cl(num(x.t), 0, 24), a: I(x.a, -1, MSG[x.k][5].length - 1, -1), r: x.r ? 1 : 0, v: I(x.v, 0, 1e4) })); for (const k in O(a.last)) if (MSG[k]) p.last[k] = I(a.last[k], 0, 1e5);
  p.pr = PLACES.includes(O(a.pr).k) ? { k: a.pr.k, d: I(a.pr.d, 0, 1e5), w: /^[a-z0-9]{2,6}$/.test(a.pr.w || '') ? a.pr.w : 'mom' } : null; p.lend = O(a.lend).n > 0 ? { n: I(a.lend.n, 0, 500), d: I(a.lend.d, 0, 1e5), w: /^pal[12]$/.test(a.lend.w) ? a.lend.w : 'pal1' } : null; p.at = I(a.at, 0, 1e5, p.at);
  const b = O(a.nb), n = p.nb; n.f = I(b.f, 0, 1e6, n.f); n.ok = b.ok ? 1 : 0; n.id = I(b.id, 0, 1e6); n.n = I(b.n, 0, 99); n.ad = I(b.ad, -99, 1e5, -99); n.help = I(b.help, -1, 1e5, -1); n.like = A(b.like).filter(x => /^\d{1,6}[a-z]{2,8}$/.test(x)).slice(-30); n.deal = O(b.deal).n > 0 ? { n: I(b.deal.n, 1, 90), d: I(b.deal.d, 0, 1e5) } : null;
  n.posts = A(b.posts).filter(x => x && KIND[x.k]).slice(-POSTS).map(x => ({ i: I(x.i, 0, 1e6), k: x.k, v: I(x.v, 0, 2), d: I(x.d, 0, 1e5), t: cl(num(x.t), 0, 24), g: I(x.g, -1e5, 1e5, 0), l: I(x.l, 0, 1e5), f: FAULT.includes(x.f) ? x.f : '', s: x.s ? 1 : 0, a: I(x.a, -1, 2, -1), p: String(x.p || '').slice(0, 60), w: /^(sun|cloud|rain|snow|moon)$/.test(x.w) ? x.w : 'sun' })); return p;
}
export function restore(s, txt) { if (s) { let a = null; try { a = JSON.parse(txt)?.ph; } catch (e) {} if (a) s.ph = clean(a, s); } return s; }

// ——— a new day: the counters start again, the steps of yesterday go into the week; days that passed unseen were ordinary days
const usual = (s, d) => { const R = rng((num(s.seed, 1) % 99991) + d * 131); return round((3600 + (s.plan?.sport || 0) * 1700 + R() * 2600) / 10) * 10; };
// a life that is continued begins its month again, so the calendar can go back: the past of the phone moves with it. What was today is yesterday, a loan keeps its days, a promise for "today" lapses without a reproach
function rewind(p, by) { const f = d => max(0, d + by), n = p.nb; for (const x of [...p.box, ...p.sms, ...n.posts, p.lend, n.deal]) if (x) x.d = f(x.d); for (const k in p.last) p.last[k] = f(p.last[k]); p.at = f(p.at); if (n.ad > 0) n.ad = f(n.ad); if (n.help > 0) n.help = f(n.help); p.pr = null; p.week = [...p.week, p.steps].slice(-6); }
export function newDay(s) {
  const p = s.ph, gone = num(s.days) - p.day; if (!gone) return false; if (gone < 0) rewind(p, gone - 1); if (gone > 0) { p.week.push(gone > 1 ? max(p.steps, usual(s, p.day)) : p.steps); for (let i = 1; i < min(gone, 7); i++) p.week.push(usual(s, p.day + i)); p.week = p.week.slice(-6); if (gone > 2) { p.at = max(p.at, s.days); if (p.pr) p.pr = null; } }
  p.day = num(s.days); p.n = 0; p.up = p.down = 0; p.steps = 0; p.m = 0; p.use = 0; p.nb.n = 0; p.o = [num(s.deeds), num(s.cnt?.read)]; return true;
}
export const stride = s => { const a = L.age(s); return a < 7 ? .44 : a < 13 ? .56 : s.sex === 'f' ? .67 : .73; };
export function walk(s, m) { const p = s.ph; if (!(m > 0)) return 0; p.m = num(p.m) + m; const n = floor(p.m / stride(s)); p.m -= n * stride(s); p.steps += n; return n; }
// a full battery in the morning, less and less until midnight; at night the phone lies on the charger
export const power = s => { const t = num(s.t, 9); return round(cl(t < 6.5 ? 25 + t * 15 : 100 - (t - 6.5) * 4.3 - num(s.ph?.use) / 60 * 8, 5, 100)); };
export const quiet = s => !!s.ph.quiet && (s.t >= 22 || s.t < 7);

// ——— what an answer may give: small steps, never more than 1.5 a day together, for family and trust
export function give(s, fam, trust) {
  const p = s.ph, f = (k, v) => { if (!v) return 0; const room = v > 0 ? GAIN - p.up : GAIN - p.down, x = v > 0 ? min(v, max(0, room)) : -min(-v, max(0, room)); if (v > 0) p.up += x; else p.down -= x; s[k] = cl(s[k] + x, 0, 100); return x; }; return { fam: f('fam', fam), trust: f('trust', trust) };
}

// ——— who is in the phone book
export const NAMES = 10, CROWD = NAMES * 2; // names of men, then as many names of women
const pick = (s, a) => 1 + (floor(num(s.seed, 1) / 7) + a * 3) % NAMES;
export function people(s) {
  const a = L.age(s), F = family(s), o = { mom: 1, dad: 1, neigh: { m: 1, n: pick(s, 3) }, unk: 1, clin: 1, zak: 1, pal1: { m: s.sex === 'm', n: pick(s, 0) }, pal2: { m: s.sex === 'm', n: pick(s, 1) }, cuz: { m: s.sex === 'm', n: pick(s, 4) } };
  if (a < 35) o.gran = 1; if (s.wed) o.half = s.sex === 'm' ? 'f' : 'm'; const b = family({ ...s, m: min(s.m, 215), wed: 0, kids: [] }).filter(q => q.who === 'sib' && q.age > 5)[0]; if (b) o.sib = { m: b.boy, n: pick(s, 5), off: a >= 18 };
  // every child has a name and an own conversation: c0, c1 …; a small one builds towers, a bigger one goes to school
  F.filter(q => q.who === 'kid').forEach((q, i) => { const c = o['c' + i] = { m: q.boy, n: pick(s, 6 + i), key: 'c' + i }; if (q.age >= 4 && q.age < 10) o.kid ||= c; if (q.age >= 7 && q.age < 16) o.big ||= c; }); if (s.job && num(s.office) < 2) o.mate = { m: s.sex === 'm', n: pick(s, 2) }; if (a >= 7 && a < 18) o.teach = 1; if (a >= 25) o.old = 1; if (a >= 50 || s.taught) o.pupil = { m: s.sex === 'm', n: pick(s, 5) }; return o;
}

// ——— messages. who, from, to (hours), weight, when, answers: [family, trust, reaction, place, 'promise' | 'lend' | 'scam']
const day0 = (s, c) => !c.off, off = (s, c) => c.off, A = L.age, pupil = s => A(s) >= 7 && A(s) < 18, moved = s => (s.log || []).some(l => l[1] === 'ms_move' && s.m - l[0] <= 1);
export const MSG = {
  gran1: ['gran', 7, 22, 10, s => !s.ph.box.length, [[.7, 0, 'glad'], [.7, 0, 'glad']]],
  first: ['pal1', 7, 22, 10, s => !s.ph.box.length, [[0, .4, 'well'], [0, .3, 'thanks']]],
  born: ['mom', 7, 21, 9, s => s.d === 1 && s.m % 12 === 0 && s.m > s.from * 12, [[.7, 0, 'glad'], [.7, 0, 'glad']]],
  hurt: ['mom', 7, 21, 8, s => s.hurt > .5 || s.health < 35, [[.5, 0, 'calm'], [.4, 0, 'care', 'clinic']]],
  far: ['mom', 9, 21, 7, (s, c) => s.days - s.ph.at >= 2, [[.5, 0, 'wait', 'home', 'promise'], [.2, 0, 'see'], [-.4, 0, 'pity']]],
  rain: ['mom', 7, 13, 6, (s, c) => c.today && !c.snow && c.temp > 2, [[.6, 0, 'calm'], [.2, 0, 'shoes']]],
  cold: ['gran', 7, 13, 6, (s, c) => c.temp < 3, [[.6, 0, 'glad'], [.3, 0, 'mind']]],
  heat: ['dad', 9, 16, 6, (s, c) => c.temp > 31, [[.5, 0, 'care'], [.2, 0, 'calm']]],
  move: ['mom', 9, 21, 7, moved, [[.4, .1, 'calm'], [.4, .2, 'wise']]],
  late: ['mate', 10.5, 15, 7, (s, c) => c.duty, [[0, .2, 'ok', 'work'], [0, -.1, 'see']]],
  absent: ['teach', 9.5, 14, 7, (s, c) => c.duty && !s.job, [[0, .2, 'ok', 'school'], [0, -.1, 'see']]],
  jumua: ['dad', 8, 11.8, 6, s => D.friday(s) && s.sex === 'm' && A(s) >= 10, [[0, 0, 'meet', 'mosque'], [0, 0, 'see']]],
  table: ['mom', 13, 18.5, 5, s => D.friday(s), [[.6, 0, 'wait', 'home', 'promise'], [.3, 0, 'see']]],
  pay: ['dad', 9, 20, 5, s => !!s.job && s.d <= 2, [[.5, .1, 'wise'], [.3, .4, 'bless'], [-.2, 0, 'think']]],
  ate: ['mom', 12, 16, 5, s => s.food < 45, [[.5, 0, 'calm'], [.1, 0, 'eat']]],
  sleep: ['mom', 20, 22, 5, s => s.rest < 50, [[.5, 0, 'night'], [0, 0, 'care']]],
  bloom: ['pal1', 9, 18, 5, (s, c) => c.bloom > .25, [[0, .4, 'meet', 'park'], [0, .2, 'later']]],
  test: ['pal1', 12, 19, 4, (s, c) => A(s) >= 13 && pupil(s) || !!s.stu, [[0, .4, 'meet', 'learn'], [0, -.5, 'learn']]],
  maths: ['sib', 14, 20, 4, day0, [[.7, 0, 'thanks'], [0, 0, 'wrong'], [.5, 0, 'try']]],
  top: ['sib', 13, 20, 3, day0, [[.6, 0, 'glad'], [.6, 0, 'glad']]],
  poem: ['big', 13, 20, 3, day0, [[.6, 0, 'glad'], [.6, 0, 'glad']]],
  tower: ['kid', 11, 20, 4, () => true, [[.7, 0, 'wait', 'home', 'promise'], [.3, 0, 'ok']]],
  game: ['big', 15, 21, 3, () => true, [[.5, 0, 'ok'], [.7, 0, 'ok'], [-.3, 0, 'ok']]],
  cook: ['half', 12, 19, 3, () => true, [[.8, 0, 'glad'], [.6, 0, 'thanks', 'market'], [0, 0, 'ok']]],
  grat: ['half', 18, 22, 3, () => true, [[.6, 0, 'glad'], [.6, 0, 'glad']]],
  bread: ['mom', 15, 20, 2, s => A(s) >= 8, [[.6, 0, 'thanks', 'market'], [0, 0, 'see']]],
  tap: ['dad', 9, 17, 3, (s, c) => c.off && A(s) >= 12, [[.7, 0, 'wait', 'home', 'promise'], [.3, 0, 'mind']]],
  story: ['gran', 14, 20, 2, () => true, [[.7, 0, 'wait', 'home', 'promise'], [.4, 0, 'glad']]],
  guest: ['dad', 11, 18, 2, () => true, [[.7, .1, 'wait', 'home', 'promise'], [.3, 0, 'see']]],
  dawn: ['dad', 7, 9.5, 2, s => A(s) >= 12, [[.4, .1, 'wise'], [.1, 0, 'step']]],
  cuz: ['cuz', 10, 21, 2, () => true, [[.4, 0, 'glad'], [.3, 0, 'smile']]],
  ball: ['pal1', 9, 17, 3, (s, c) => c.off && s.sex === 'm' && A(s) >= 10 && A(s) < 50 && !(s.hurt > .5), [[0, .5, 'meet', 'gym'], [0, .1, 'later']]],
  stroll: ['pal1', 8, 17, 3, (s, c) => s.sex === 'f' && A(s) >= 10 && !(s.hurt > .5) && !c.today, [[0, .5, 'meet', 'park'], [0, .1, 'later']]],
  boxes: ['pal2', 10, 20, 2, s => A(s) >= 15 && A(s) < 65, [[0, .6, 'help'], [0, .4, 'help'], [0, 0, 'see']]],
  book: ['pal1', 10, 21, 2, s => A(s) >= 10, [[0, .5, 'thanks'], [0, .2, 'see'], [0, -.5, 'mark']]],
  rumour: ['pal2', 12, 21, 2, s => A(s) >= 12, [[0, .6, 'right'], [0, -.5, 'shame']]],
  dream: ['pal1', 12, 21, 2, s => A(s) >= 12 && !s.dreamOk && !!s.dream, [[0, .3, 'drops'], [0, .1, 'step']]],
  ill: ['pal2', 10, 20, 2, s => A(s) >= 10, [[0, .6, 'glad'], [0, .4, 'thanks']]],
  lend: ['pal2', 10, 20, 2, s => A(s) >= 18 && s.money >= 150 && !s.ph.lend, [[0, .6, 'thanks', '', 'lend'], [0, 0, 'see']]],
  photo: ['pal1', 10, 21, 2, s => A(s) >= 12, [[0, .3, 'thanks'], [0, .3, 'ok']]],
  model: ['pal2', 12, 21, 1, s => A(s) >= 14, [[0, .3, 'right'], [0, .3, 'right'], [0, -.3, 'think']]],
  swap: ['mate', 11, 20, 3, () => true, [[0, .7, 'reward'], [0, .4, 'help'], [0, 0, 'see']]],
  client: ['mate', 11, 19, 2, (s, c) => s.lvl >= 2 && !c.off, [[0, .5, 'right'], [0, -.4, 'work']]],
  newone: ['mate', 9, 17, 2, (s, c) => s.lvl >= 2 && !c.off, [[0, .6, 'thanks'], [0, 0, 'ok']]],
  neat: ['teach', 13, 19, 3, day0, [[0, .4, 'read'], [0, .3, 'glad']]],
  club: ['teach', 11, 17, 2, day0, [[0, .4, 'meet', 'school'], [0, .1, 'later']]],
  desk: ['old', 10, 19, 1, (s, c) => !!s.job && A(s) < 63, [[0, .7, 'thanks', 'school'], [0, .2, 'later']]],
  lift: ['neigh', 9, 21, 2, s => A(s) >= 12, [[0, .7, 'reward'], [0, .4, 'thanks'], [0, -.3, 'see']]],
  hush: ['neigh', 19, 22, 2, s => A(s) >= 10, [[0, .5, 'thanks'], [0, -.4, 'see']]],
  keys: ['neigh', 8, 20, 2, s => A(s) >= 9, [[0, .5, 'right'], [0, -.6, 'owner']]],
  plate: ['neigh', 13, 20, 2, () => true, [[0, .6, 'glad'], [0, .5, 'right']]],
  water: ['neigh', 8, 13, 1, s => A(s) >= 9, [[0, .6, 'right'], [0, .2, 'ok']]],
  plant: ['neigh', 8, 15, 3, (s, c) => c.off && [2, 3, 9, 10].includes(D.month(s)) && !c.today, [[0, .6, 'meet', 'park'], [0, .3, 'smile']]],
  salam: ['neigh', 11, 21, 2, s => s.deeds >= 10, [[0, .4, 'thanks'], [0, .4, 'smile']]],
  pack: ['zak', 9, 18, 3, (s, c) => c.off && A(s) >= 14, [[0, .6, 'reward', 'zakat'], [0, .5, 'reward'], [0, 0, 'see']]],
  blood: ['clin', 9, 17, 1, s => A(s) >= 18 && A(s) < 60 && s.health > 60 && !(s.hurt > 0), [[0, .7, 'reward', 'clinic'], [0, .2, 'thanks']]],
  scam: ['unk', 9, 21, 2, s => A(s) >= 10, [[.3, .2, 'gone'], [0, 0, 'card'], [0, -.3, 'lost', '', 'scam']]],
  pupil: ['pupil', 10, 20, 2, () => true, [[0, .5, 'glad'], [0, .5, 'right']]],
  // these come by themselves: a promise that was kept or forgotten, a friend who returns the money
  kept: ['mom', 0, 24, 0, () => false, [[.4, 0, 'wait'], [.4, 0, 'glad']]],
  broke: ['mom', 0, 24, 0, () => false, [[.2, 0, 'calm'], [-.3, 0, 'see']]],
  tall: ['kid', 0, 24, 0, () => false, [[.5, 0, 'glad'], [.5, 0, 'glad']]],
  asleep: ['kid', 0, 24, 0, () => false, [[.2, 0, 'ok'], [-.3, 0, 'ok']]],
  back: ['pal2', 0, 24, 0, () => false, [[0, .3, 'thanks'], [0, .2, 'thanks']]],
};
export const REPLY = [...new Set(Object.values(MSG).flatMap(m => m[5].map(a => a[2])))];
const child = w => /^c\d$/.test(w);
export const PLACES = ['home', 'kinder', 'school', 'uni', 'work', 'market', 'bank', 'mosque', 'zakat', 'clinic', 'park', 'hall', 'air', 'gym', 'pool'];
// where an answer leads: 'learn' is the school or the university
export const placeOf = (s, k) => k === 'learn' ? (A(s) >= 18 ? 'uni' : 'school') : k || '';
function put(s, k, w, v = 0) { const p = s.ph, m = { k, w, d: s.days, t: round(s.t * 1000) / 1000, a: -1, r: 0, v }; p.box.push(m); if (p.box.length > KEEP) p.box.shift(); p.last[k] = s.days; return m; }
export const fits = (s, c, k, P = people(s)) => { const m = MSG[k], l = s.ph.last[k]; return !!m && m[3] > 0 && s.t >= m[1] && s.t < m[2] && !!P[m[0]] && !P[m[0]].off && (l === undefined || abs(s.days - l) >= AGAIN) && !(c.home && m[5].some(a => a[3] === 'home')) && !!m[4](s, c); };
// is there a message now? c: { temp, today (wet), snow, bloom, off, duty, home (the hero is there) }
export function mail(s, c) {
  const p = s.ph; newDay(s); if (quiet(s) || A(s) < FROM) return null;
  if (p.lend && s.days >= p.lend.d) { const l = p.lend; p.lend = null; return put(s, 'back', l.w, l.n); }
  if (p.pr && s.days > p.pr.d) { const w = p.pr.w; p.pr = null; return put(s, child(w) ? 'asleep' : 'broke', w); }
  if (p.n >= PER_DAY) return null; const one = !p.box.length, R = rng((num(s.seed, 1) % 9973) * 17 + s.days * 911 + p.n * 77), at = [7.6 + R() * 4.6, 14.5 + R() * 5][p.n]; if (!one && s.t < at) return null;
  const P = people(s), K = Object.keys(MSG).filter(k => fits(s, c, k, P)); if (!K.length) return null; const top = max(...K.map(k => MSG[k][3])), T = K.filter(k => MSG[k][3] === top), k = T[floor(R() * T.length)]; p.n++; return put(s, k, P[MSG[k][0]].key || MSG[k][0], k === 'born' ? A(s) : k === 'lend' ? 50 : 0);
}
// the hero answers: small changes, a way to go, a promise, money lent (or lost to a swindler, once)
export function answer(s, m, i) {
  const a = MSG[m.k]?.[5][i]; if (!a || m.a >= 0) return null; m.a = i; m.r = 1; const g = give(s, a[0], a[1]), o = { ...g, r: a[2], go: placeOf(s, a[3]), pay: 0 };
  if (a[4] === 'promise') s.ph.pr = { k: a[3], d: s.t >= 20 ? s.days + 1 : s.days, w: m.w }; if (a[4] === 'lend') { o.pay = -50; s.ph.lend = { n: 50, d: s.days + 10, w: m.w }; } if (a[4] === 'scam') o.pay = -min(50, floor(s.money)); return o;
}
// the hero is near a place: at home the days of absence end, a promise is kept
export function near(s, k) { const p = s.ph; if (k === 'home') p.at = s.days; if (!p.pr || p.pr.k !== k) return null; const w = p.pr.w; p.pr = null; return put(s, child(w) ? 'tall' : 'kept', w); }
export function canText(s,w) {
  if (!contact(w) || L.age(s)<FROM) return false;
  const q=people(s)[w];
  return !!q && !q.off;
}
export function sendText(s,w,value,ctx={}) {
  return canText(s,w) ? compose(s,w,value,ctx) : null;
}
const history = s => [...s.ph.box,...s.ph.sms].sort((a,b)=>a.d-b.d || a.t-b.t);
export const unread = s => s?.ph ? s.ph.box.filter(m=>!m.r).length + s.ph.sms.filter(m=>!m.r).length : 0;
// conversations: the newest first
export function talks(s) { const o = new Map(); for (const m of history(s)) { const l = o.get(m.w) || []; l.push(m); o.delete(m.w); o.set(m.w, l); } return [...o].reverse().map(([w, l]) => ({ w, l, n: l.filter(m => !m.r).length })); }

// ——— money: the end of every month is remembered; the jar is a marked part of the bank account, so Zakat still counts it and nothing is lost
export const total = s => max(0, round(s.money + s.bank + s.share));
export function record(s) { const p = s.ph; if (s.m === p.mm) return false; if (s.m > p.mm) { p.money.push(total(s)); if (p.money.length > MONTHS) p.money.splice(0, p.money.length - MONTHS); } p.mm = s.m; return true; }
export const GOALS = ['home', 'car', 'study', 'hajj', 'help'];
export const goal = k => ({ home: L.HOME[2].buy, car: L.CAR[2], study: L.EDU[2].m * L.EDU[2].fee / 2, hajj: 6000, help: L.WELL })[k];
export const toward = k => ({ home: 'bank', car: 'market', study: 'uni', help: 'zakat' })[k] || '';
export const jarOf = s => { const j = s.ph.jar; if (j) j.n = max(0, min(j.n, floor(s.bank))); return j; };
export function aim(s, g) { if (!GOALS.includes(g)) return false; const j = jarOf(s); s.ph.jar = { g, n: j ? j.n : 0 }; return true; }
export function jar(s, n) { const j = jarOf(s); if (!j) return 'none'; if (n > 0) { n = min(n, floor(s.money)); if (n < 1) return 'money'; const e = L.bank(s, 'put', n); if (e) return e; j.n += n; } else { n = min(-n, j.n); if (n < 1) return 'money'; const e = L.bank(s, 'get', n); if (e) return e; j.n -= n; } return ''; }
// steps of a sum that make sense for the purse
export const sums = v => v >= 4000 ? [100, 500, 2000] : v >= 700 ? [50, 200, 500] : v >= 120 ? [10, 50, 100] : [1, 5, 20];
// a clean axis: 0 and two or three round numbers above the largest value
export function axis(v) { const m = max(10, v), e = 10 ** floor(Math.log10(m / 2)), st = [1, 2, 2.5, 5, 10].map(k => k * e).find(q => m / q <= 3.0001), n = max(2, Math.ceil(m / st - 1e-9)); return Array.from({ length: n + 1 }, (_, i) => round(i * st * 100) / 100); }

// ——— the calendar of the game: 12 months of 30 days; only Friday is marked, nothing is said about Islamic dates
export function month(s, cc, k = 0) {
  const w0 = ((s.days - (s.d - 1) + k * D.DAYS) % 7 + 7) % 7, m = ((D.month(s) + k) % 12 + 12) % 12, busy = !!s.job && num(s.office) < 2 || pupil(s) && !s.job, days = []; for (let d = 1; d <= D.DAYS; d++) { const w = (w0 + d - 1) % 7, o = D.off({ days: w }, cc); days.push({ d, w, off: o, fri: w === 4, work: busy && !o, now: !k && d === s.d, pay: d === 1 && L.income(s) > 0, born: m === 6 && d === 1 }); } return { m, w0, days };
}
// what comes next: [key, days from now, number]
export function ahead(s, cc) { const o = [], left = D.DAYS - s.d + 1; for (let i = 0; i < 8; i++) if (D.off({ days: s.days + i }, cc)) { if (s.job || pupil(s)) o.push(['off', i, 0]); break; } o.push(['fri', ((4 - D.week(s)) % 7 + 7) % 7, 0]); if (L.income(s) > 0) o.push(['pay', left, 0]); o.push(['born', s.m % 12 === 0 && s.d === 1 ? 0 : (12 - s.m % 12 - 1) * D.DAYS + left, A(s) + (s.m % 12 === 0 && s.d === 1 ? 0 : 1)]); return o.sort((a, b) => a[1] - b[1]); }
// the weather of the next days is already certain in this world
export const sky = w => w.snow || w.today && w.mean < 1.3 ? 'snow' : w.today ? 'rain' : w.cloud > .3 ? 'cloud' : 'sun';
export function forecast(s, c, n = 7) { return Array.from({ length: n }, (_, k) => { const a = D.weather(s, c, 15, k), b = D.weather(s, c, 4, k); return { w: (s.days + k) % 7, hi: round(a.temp), lo: round(b.temp), i: sky(a) }; }); }

// ——— health: one or two pieces of advice, the most needed first
export function advice(s, c) { const o = []; if (s.hurt > .5) o.push('doc'); if (s.food < 35) o.push('eat'); if (s.rest < 35) o.push('sleep'); if (c.temp > 31) o.push('water'); if (c.temp < 0) o.push('warm'); if (s.ph.steps < 3000 && s.t > 16 && !(s.hurt > .5)) o.push('walk'); if (s.fit < 40 && !(s.hurt > .5)) o.push('sport'); if (!o.length) o.push('fine'); return o.slice(0, 2); }

// ——— "Neighbours": a small network of one street. Honest posts bring people, boasting and rumours drive them away.
export const KIND = { work: s => !!s.job || !!s.biz, study: s => pupil(s) || !!s.stu || A(s) >= 18, deed: () => true, place: () => true, recipe: () => true, sport: () => true, ask: () => true };
export const FAULT = ['boast', 'false', 'people', 'rumour', 'many'], BAD = { work: 'boast', study: 'boast', deed: 'boast', place: 'people', recipe: 'rumour', sport: 'boast', ask: 'rumour' };
// did it really happen today? the neighbours live here too and see it
export const truth = (s, k) => k === 'work' ? !!s.did?.work && !!s.job || !!s.biz && !s.job : k === 'study' ? !!s.did?.study || pupil(s) && !!s.did?.work || num(s.cnt?.read) > s.ph.o[1] : k === 'deed' ? num(s.deeds) >= s.ph.o[0] + .4 : k === 'sport' ? !!s.did?.sport || s.ph.steps >= 6000 : true;
export function publish(s, k, v, where = '', w = 'sun') {
  if (!KIND[k] || !KIND[k](s) || v < 0 || v > 2) return null; const n = s.ph.nb, ok = truth(s, k), R = rng((num(s.seed, 1) % 7919) * 3 + n.id * 101 + 7); n.n++; n.id++; const f = v === 2 ? BAD[k] : !ok ? 'false' : n.n > 3 ? 'many' : '', sm = sqrt(max(1, n.f)), g = f ? -min(n.f, round(f === 'many' ? n.f * .02 + 1 : n.f * .045 + 2)) : round((4 + sm * .9) * (.8 + R() * .5) * [1, .65, .4][n.n - 1]);
  const p = { i: n.id, k, v, d: s.days, t: s.t, g, l: f ? round(sm * .3 * R()) : round((3 + sm * 1.6) * (.7 + R() * .6)), f, s: 0, a: -1, p: String(where).slice(0, 60), w }; n.posts.push(p); if (n.posts.length > POSTS) n.posts.shift(); return p;
}
const since = (s, p) => { const m = (s.days - p.d) * 1440 + (s.t - p.t) * 60; return m < 0 ? 1e4 : m; };
// who writes under a post, and when: minutes after it was published
export function echo(s, p) { const R = rng(p.i * 7919 + (num(s.seed, 1) % 997)), m = since(s, p), c = []; if (p.f) { if (m >= 7) c.push({ n: 1 + floor(R() * CROWD), k: 'no_' + p.f }); } else if (p.k === 'ask') { if (m >= 7) c.push({ n: 1 + floor(R() * CROWD), k: 'ad_' + 'ab'[p.v] }); if (m >= 16) c.push({ n: 1 + floor(R() * CROWD), k: 'ok' + (1 + floor(R() * 8)) }); } else { const a = 1 + floor(R() * 8); if (m >= 6) c.push({ n: 1 + floor(R() * CROWD), k: 'ok' + a }); if (m >= 14) c.push({ n: 1 + floor(R() * CROWD), k: 'ok' + (1 + (a + 2 + floor(R() * 4)) % 8) }); } if (c.length > 1 && c[1].n === c[0].n) c[1].n = 1 + c[0].n % CROWD; return { likes: round(p.l * min(1, m / 45)), c, q: !p.f && p.k !== 'ask' && m >= 24 ? { n: 1 + floor(rng(p.i * 31 + 5)() * CROWD), k: p.k } : null }; }
// people come and go twenty minutes later
export function settle(s) { const o = []; for (const p of s.ph.nb.posts) if (!p.s && since(s, p) >= 20) { p.s = 1; s.ph.nb.f = max(0, s.ph.nb.f + p.g); if (p.f) give(s, 0, p.f === 'many' ? 0 : -.4); else give(s, 0, .2); o.push(p); } return o; }
export function reply(s, p, i) { if (p.a >= 0 || p.f || p.k === 'ask' || !(i >= 0 && i < 3)) return 0; p.a = i; const n = s.ph.nb, g = i === 2 ? -min(n.f, 1) : 1 + round(sqrt(n.f) * .22); n.f += g; if (i < 2) give(s, 0, .25); return g; }
export const waiting = s => s.ph.nb.posts.filter(p => p.a < 0 && echo(s, p).q).length + (s.ph.nb.deal ? 1 : 0);
// from a thousand followers a seller may ask for an honest review: a little money for the time, never for praise
export function offer(s) { const n = s.ph.nb; if (n.deal || n.f < STAR || A(s) < 16 || s.days - n.ad < 20 && n.ad <= s.days || quiet(s) || !n.posts.some(p => !p.f)) return false; n.ad = s.days; n.deal = { n: 25 + min(35, round(sqrt(n.f - STAR) * .8)), d: s.days }; return true; }
export function deal(s, i) { const n = s.ph.nb, d = n.deal; if (!d) return null; n.deal = null; if (i === 0) { n.f += 6; give(s, 0, .4); return { pay: d.n }; } if (i === 2) { n.f = max(0, n.f - round(n.f * .03)); give(s, 0, -.6); } return { pay: 0 }; }
// ——— the street writes: 40 templates, chosen by the season, the weather and the hour; nothing is stored, the same day always shows the same posts
// id: [picture, from, to, when, help]
export const FEED = {
  bread: ['bread', 6, 11], mitten: ['mitten', 9, 18, c => c.temp < 6, 1], lift: ['house', 10, 20], kittens: ['cat', 9, 20, null, 1], bloom: ['blossom', 8, 18, c => c.bloom > .2], snow: ['snow', 8, 18, c => c.snow || c.cover > .5], rainy: ['rain', 9, 20, c => c.today && !c.snow], sew: ['sew', 10, 19, null, 1], eighty: ['sprout', 9, 18, c => c.temp > 4], class: ['book', 12, 19], melon: ['melon', 9, 19, (c, m) => m >= 6 && m <= 8], seat: ['bus', 9, 20], roof: ['sun', 6, 9], bike: ['bike', 10, 19, c => c.temp > 8], warm: ['box', 9, 19, c => c.temp < 12, 1], soup: ['pot', 11, 19, null, 1], corner: ['car', 7, 18], stars: ['night', 20, 23], loaf: ['bread', 14, 21], library: ['book', 9, 18], stairs: ['house', 8, 20], goal: ['ball', 9, 17, null, 1], dry: ['bird', 8, 18, null, 1], letter: ['letter', 13, 21], honey: ['jar', 10, 20, null, 1], bottle: ['drop', 10, 17, c => c.temp > 29], onion: ['pot', 11, 20], wire: ['wind', 8, 20, c => c.today], river: ['drop', 12, 20, c => c.temp > 6], shift: ['cup', 18, 23], forty: ['sprout', 9, 18, (c, m) => [2, 3, 9, 10].includes(m)], honest: ['phone', 10, 21], swing: ['swing', 10, 19], friday: ['pot', 11, 19, (c, m, w) => w === 4], lost: ['letter', 8, 21, null, 1], new1: ['bag', 17, 22], nuts: ['nut', 9, 19, (c, m) => m === 8 || m === 9], lose: ['ball', 12, 21, null, 1], evening: ['lamp', 8, 14], ninety: ['cup', 8, 20],
};
export function feed(s, now, back = 1) {
  const ids = Object.keys(FEED), out = []; for (let k = 0; k <= back; k++) { const d = s.days - k; if (d < 0) break; const c = now(-k), b = floor(d / 8), R = rng((num(s.seed, 1) % 9973) * 7 + b * 7717), P = ids.slice(); for (let i = P.length - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; } const Q = rng(d * 53 + 11), m = D.month({ ...s, m: s.d - k < 1 ? s.m - 1 : s.m });
    P.slice(d % 8 * 5, d % 8 * 5 + 5).forEach((id, i) => { const f = FEED[id], t = f[1] + (f[2] - f[1]) * Q(), n = 1 + floor(Q() * CROWD), l = 4 + floor(Q() * 38); if (f[3] && !f[3](c, m, d % 7) || !k && t > s.t) return; const age = k * 24 + s.t - t; out.push({ id, key: d + id, n, d, t, l: round(l * min(1, age / 5 + .1)), pic: f[0], help: !!f[4] }); }); } return out.sort((a, b) => b.d - a.d || b.t - a.t);
}
export const like = (s, key) => { const l = s.ph.nb.like, i = l.indexOf(key); if (i >= 0) l.splice(i, 1); else { l.push(key); if (l.length > 30) l.shift(); } return i < 0; };
// "I can help" under a post: once a day it is seen as help
export function lendHand(s) { const n = s.ph.nb; if (n.help === s.days) return 0; n.help = s.days; return give(s, 0, .3).trust; }

// ——— the lock screen: up to three things that matter now. c.open, c.start: the hours of duty
export function notices(s, c) {
  const o = [], A1 = (app, k, v, w) => o.push({ app, k, v: v || {}, w }), U = history(s).filter(m => !m.r); if (U.length) A1('msg', 'last', { m: U[U.length - 1], n: U.length }); if (s.zak) A1('bank', 'zak', { n: s.zak }); if (c.duty) A1('work', pupil(s) && !s.job ? 'les' : 'job', { t: c.start, on: s.t >= c.start }); if (waiting(s) && A(s) >= SOCIAL) A1('nb', 'ask', {}); if (s.hurt > .5) A1('health', 'hurt'); if (c.today && s.t < 19) A1('sky', c.snow || c.temp < 1 ? 'snow' : 'rain'); else if (c.temp > 33) A1('sky', 'hot'); if (c.off && s.t < 14) A1('cal', 'off'); return o.slice(0, 3);
}

// ——— AM Network: the marks of the real prayers of the real person, the same place and form as on /today/ and /prayer-times/. The game only shows them.
export const PRAY = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const prayKey = d => 'amn_prayer_tracker_' + d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
export const prayed = txt => { try { const o = JSON.parse(txt || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } };
export const pray = (txt, k) => { const o = prayed(txt); if (PRAY.includes(k)) o[k] = !o[k]; return JSON.stringify(o); };
// times of today that /today/ has saved for this place, or null
export function times(txt, d) { const o = prayed(txt); if (o.day !== prayKey(d).slice(-10) || !o.t) return null; const r = {}; for (const [k, n] of [['fajr', 'Fajr'], ['dhuhr', 'Dhuhr'], ['asr', 'Asr'], ['maghrib', 'Maghrib'], ['isha', 'Isha']]) { const m = /(\d{1,2}):(\d{2})/.exec(String(o.t[n] || '')); if (m) r[k] = pad(+m[1]) + ':' + m[2]; } return Object.keys(r).length === 5 ? r : null; }
// pages of the site the phone may show inside; the cabinet, the chat and the games open outside
export const PAGES = ['today', 'quran', 'prayer-times', 'hadith', 'dua', 'qibla', 'tasbeeh', 'names'];
export const inside = path => /^\/[a-z0-9_/-]*$/i.test(path) && !/^\/(cabinet|chat|status|supabase|city|games|apply|deck|demo|investors)(\/|$)/i.test(path);
