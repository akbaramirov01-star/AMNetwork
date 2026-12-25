// An ordinary day: clock, calendar, sun, weather, food, sleep, strength, injuries. Pure rules, tested by tests/city-day.test.cjs.
// Time is calm: one real second is one minute. Weeks and months pass only when the player asks for it.
import { rng } from './land.js';
const { sin, cos, tan, asin, acos, atan2, PI, min, max, floor, round, exp } = Math, cl = (x, a, b) => min(b, max(a, x)), D = PI / 180, soft = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export const DAYS = 30;
// a new life or an old save gets its day
export function begin(s) { s.t ??= 9; s.d ??= 1; s.days ??= floor((s.seed || 7) % 7) + s.m * DAYS; s.day0 ??= s.days; s.food ??= 82; s.rest ??= 90; s.fit ??= round(38 + (s.health - 50) * .4); s.hurt ??= 0; s.did ??= {}; s.miss ??= 0; s.kit ??= 0; s.dents ??= []; return s; }
export const month = s => (s.m % 12 + 6) % 12, week = s => s.days % 7; // 0 January … 11 December; 0 Monday … 6 Sunday
export const friday = s => week(s) === 4;
// days off: Friday and Saturday in Egypt and Qatar, otherwise Saturday and Sunday
export const off = (s, cc) => (cc === 'eg' || cc === 'qa' ? [4, 5] : [5, 6]).includes(week(s));
// ——— the sky by the latitude and the date
const year = s => month(s) * 30.4 + (s.d || 1), decl = n => 23.44 * sin(2 * PI * (284 + n) / 365) * D;
export function sun(lat, s, t = s.t) { const p = lat * D, d = decl(year(s)), H = (t - 12) * 15 * D, e = asin(cl(sin(p) * sin(d) + cos(p) * cos(d) * cos(H), -1, 1)), a = atan2(sin(H), cos(H) * sin(p) - tan(d) * cos(p)); return { el: e / D, az: a }; } // az: 0 south, + west
const at = (lat, d, el) => { const p = lat * D, c = (sin(el * D) - sin(p) * sin(d)) / (cos(p) * cos(d)); return c > 1 ? 0 : c < -1 ? 12 : acos(c) / D / 15; };
// times of the day for the clock of the game; for real prayers everybody uses /prayer-times/
export function times(lat, s) { const d = decl(year(s)), h = at(lat, d, -.833), f = min(at(lat, d, -18), h + 2.2), i = min(at(lat, d, -17), h + 2), z = Math.abs(lat - d / D) * D, asr = at(lat, d, atan2(1, 1 + tan(z)) / D); return { fajr: 12 - f, rise: 12 - h, noon: 12.1, asr: 12 + asr, set: 12 + h, isha: 12 + i }; }
// ——— weather: real monthly averages of the city, every day a little different, the same for the same day
const mix = (a, s, k = 0) => { const x = month(s) + ((s.d || 1) - 15 + k) / 30, i = floor(x), u = x - i; return a[(i + 12) % 12] * (1 - u) + a[(i + 13) % 12] * u; };
const roll = (s, k) => rng(((s.seed || 1) % 9973) * 31 + (s.days + k) * 7919 + 13);
export function weather(s, c, t = s.t, k = 0) {
  if (!c) return { temp: 18, wet: 0, snow: 0, cloud: .3 }; const R = roll(s, k), an = (R() - .5) * 7, wet = R() < (s.days + k >= s.day0 && s.days + k < s.day0 + 2 ? 0 : 1) * min(.78, 1 - exp(-mix(c.p, s, k) / 3)), a = R() * 18, len = 2 + R() * 7, mean = mix(c.t, s, k) + an - (wet ? 2 : 0), temp = mean - mix(c.r, s, k) * (wet ? .28 : .46) * cos((t - 15 + 12) * PI / 12), on = wet && t >= a && t <= a + len; return { temp: round(temp * 10) / 10, mean, wet: on ? 1 : 0, today: wet, snow: on && temp < 1.3 ? 1 : 0, cloud: on ? .9 : wet ? .55 : .1 + R() * .35 };
}
// snow lies while it is cold: the last ten days decide
export function cover(s, c) { if (!c) return 0; let h = 0; for (let k = -10; k <= 0; k++) { const w = weather(s, c, 12, k); if (w.today && w.mean < 1.2) h += .5; h -= max(0, w.mean) * .11; h = cl(h, 0, 1.4); } return cl(h, 0, 1); }
// leaves: green, golden in autumn, gone in winter, new in spring; warm countries stay green
export function leaves(s, c) { if (!c || min(...c.t) > 13.5) return { gold: 0, bare: 0, bloom: 0 }; const x = month(s) + (s.d || 1) / 30, cold = soft(12, 2, min(...c.t)); return { gold: soft(8.6, 10, x) * (x < 11.4 ? 1 : 0) * (.55 + cold * .45), bare: x >= 11.1 ? soft(11.1, 11.5, x) : x < 2.9 ? 1 - soft(2.35, 2.9, x) : 0, bloom: x > 2.2 && x < 4.3 ? soft(2.2, 2.8, x) * (1 - soft(3.6, 4.3, x)) : 0 }; }
// ——— the body. kind: '' awake, sleep, work, sport, walk
export function pass(s, h, kind = '') {
  const N = [], sl = kind === 'sleep'; s.food = cl(s.food - h * (sl ? 2 : kind === 'sport' ? 9 : kind === 'work' ? 4.6 : 4.2), 0, 100); s.rest = cl(s.rest + h * (sl ? 12.5 : kind === 'sport' ? -11 : kind === 'work' ? -5.6 : -4.4), 0, 100); if (kind === 'sport') { s.fit = cl(s.fit + h * 2.4 * (1 - s.fit / 118), 0, 100); s.health = cl(s.health + h * .7, 5, 100); s.did.sport = (s.did.sport || 0) + h; } if (kind === 'walk') s.fit = cl(s.fit + h * .5 * (1 - s.fit / 118), 0, 100);
  if (s.food < 8) s.health = cl(s.health - h * .7, 5, 100); if (s.rest < 6 && !sl) s.health = cl(s.health - h * .5, 5, 100); s.t += h; while (s.t >= 24) { s.t -= 24; if (dawn(s)) N.push('month'); N.push('day'); } return N;
}
// midnight: the date changes, wounds heal, a missed working day is remembered
function dawn(s) { if (s.job && s.office < 2 && s.did.due && !s.did.work) s.miss = min(22, s.miss + 1); if (!s.did.sport) s.fit = cl(s.fit - .5, 0, 100); if (s.hurt > 0) { s.hurt = max(0, s.hurt - (s.did.cure || s.cure ? .5 : .2)); if (s.cure) s.cure--; } if (s.food > 45 && s.rest > 30 && !s.hurt) s.health = cl(s.health + .25, 5, 100); s.did = {}; s.days++; s.d++; if (s.d > DAYS) { s.d = 1; return true; } return false; }
// sleep until the morning: at least four hours, at most eleven
export function sleep(s, wake = 6.5) { let h = (wake - s.t + 24) % 24; if (h < 4) h = s.rest < 40 ? 8 : 4; h = min(11, h); const N = pass(s, h, 'sleep'); s.rest = max(s.rest, min(100, 55 + h * 6)); return { h, N }; }
// days or a week lived as usual, without watching: the hero eats, sleeps and works by himself
export function jump(s, n) { const N = []; for (let i = 0; i < n; i++) { s.did = { work: 1, sport: s.plan?.sport ? 1 : 0 }; s.food = 80; s.rest = 88; if (dawn(s)) { N.push('month'); break; } } s.t = 8; N.push('day'); return N; }
export const left = s => DAYS - s.d + 1;
// ——— accidents and medicine
export const HOSPITAL = 18;
export function knock(s, v) { const d = round(cl(3 + (v - 2) * 2.6, 3, 46)); s.health = max(5, s.health - d); s.hurt = cl(s.hurt + (v > 9 ? 2 : v >= 5 ? 1.2 : .5), 0, 3); return { d, hospital: s.health <= HOSPITAL || v > 11.5 }; }
export function ward(s) { const n = 1 + round(s.hurt); for (let i = 0; i < n; i++) { s.did.work = 1; dawn(s); } s.t = 10; s.health = max(s.health, 46); s.hurt = min(s.hurt, 1); s.food = 85; s.rest = 95; return n; }
// a doctor's plan heals twice as fast; the medicine box helps once a day
export function heal(s) { if (s.hurt <= 0) return false; s.cure = 4; s.hurt = max(0, s.hurt - .5); return true; }
export function pill(s) { if (s.kit < 1) return 'none'; if (s.did.cure) return 'today'; s.kit--; s.did.cure = 1; s.health = min(100, s.health + 3); s.hurt = max(0, s.hurt - .3); return ''; }
export const eat = (s, n) => { s.food = min(100, s.food + n); s.did.ate = (s.did.ate || 0) + 1; };
// how fast the legs are today
export const speed = s => (1 - min(.35, (s.hurt || 0) * .14)) * (s.rest < 12 ? .8 : 1) * (.94 + (s.fit || 50) / 100 * .16);
// opening hours of the places
export const OPEN = { school: [7.5, 17], kinder: [7.5, 18], uni: [8, 20], work: [7, 22], market: [7, 22], bank: [9, 17], hall: [9, 17], zakat: [8, 19], clinic: [0, 24], gym: [6, 23], pool: [7, 22], park: [0, 24], mosque: [0, 24], home: [0, 24], air: [0, 24] };
export function closed(s, k, cc) { const o = OPEN[k]; if (!o) return 0; const w = ['school', 'kinder', 'uni', 'bank', 'hall'].includes(k) && off(s, cc); if (!w && s.t >= o[0] && s.t < o[1]) return 0; let h = (o[0] - s.t + 24) % 24; if (w || s.t >= o[1]) { const q = { ...s, days: s.days + 1 }; let n = s.t < o[0] ? 0 : 1; while (off({ ...s, days: s.days + n }, cc) && ['school', 'kinder', 'uni', 'bank', 'hall'].includes(k)) n++; h = n * 24 + o[0] - s.t; } return max(.1, h); }
export const clock = t => { const m = floor((t % 24) * 60 + .001); return String(floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
