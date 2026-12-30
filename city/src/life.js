import { restoreDay } from './flight-state.js';
// "Live a life": one person from the kindergarten to old age. Pure rules, tested by tests/city-life.test.cjs.
// No interest, no games of chance, no buying of votes; faith is never measured, only deeds towards people are counted.
import { cleanMarks } from './books.js';
import { rng } from './land.js';
import { TRUE, FALSE } from './sim.js';
const { min, max, round, floor } = Math, cl = (x, a, b) => min(b, max(a, x));
export const HOURS = 8, ACTS = 5, NISAB = 5000, END = 80, RET = 63;
// profession: [education 0..3, base salary, knowledge for work]
export const JOB = { courier: [0, 190, 0], seller: [0, 210, 10], farmer: [0, 225, 10], driver: [0, 245, 15], cook: [1, 270, 20], carpenter: [1, 300, 20], nurse: [1, 320, 35], teacher: [2, 340, 48], economist: [2, 420, 50], lawyer: [2, 430, 52], athlete: [1, 340, 18], footballer: [1, 470, 18], coach: [1, 330, 22], architect: [2, 440, 50], engineer: [2, 450, 52], coder: [2, 480, 50], pilot: [2, 540, 55], scientist: [3, 450, 60], diplomat: [3, 530, 62], doctor: [3, 540, 58] };
// sport needs a healthy body and ends early: at 38 the sportsman becomes a coach
export const SPORT = ['athlete', 'footballer'], FIT = 65, COACH = 38;
export const DREAMS = [...Object.keys(JOB).slice(2).filter(k => k !== 'coach'), 'trader', 'leader'];
export const EDU = [null, { m: 24, fee: 25, know: 26 }, { m: 48, fee: 50, know: 42 }, { m: 72, fee: 70, know: 52 }];
const LM = [1, 1.22, 1.5, 1.85, 2.3], LV = [0, 18, 48, 100, 180], LK = [0, 0, 40, 50, 60];
export const BIZ = { shop: 800, craft: 1200, apps: 1500, cafe: 1800, farm: 2300 };
export const HOME = [{ buy: 0, m: 0 }, { buy: 0, m: 110 }, { buy: 7000, m: 0 }, { buy: 16000, m: 0 }], CAR = [0, 120, 2200, 3800, 7200, 5600, 12500, 14800, 24000, 38000], FUEL = [0, 0, 35, 45, 70, 60, 85, 100, 130, 170];
export const FREE = 60, MAHR = 300, FEAST = 150, MOVE = 400, QARD = 1000, WELL = 1500, WAQF = 6000;
export const OFFICE = [null, { age: 25, trust: 60, deeds: 20 }, { age: 30, trust: 68, deeds: 45 }, { age: 35, trust: 75, deeds: 120 }];
const OFFPAY = [0, 60, 620, 900];
export const age = s => floor(s.m / 12), stage = s => { const a = age(s); return a < 7 ? 1 : a < 18 ? 2 : a < 25 ? 3 : a < RET ? 4 : 5; };
export const hours = s => { const a = age(s), o = ['study', 'fam', 'sport', 'rest']; if (a >= 10) o.splice(3, 0, 'help'); if (a >= 16 && (s.job || s.biz || s.office > 1)) o.splice(1, 0, 'work'); return o; };
const PLAN = [null, { study: 2, fam: 3, sport: 1, rest: 2 }, { study: 4, fam: 2, sport: 1, rest: 1 }, { study: 3, fam: 2, sport: 1, help: 1, rest: 1 }, { study: 0, fam: 3, sport: 1, help: 1, rest: 3 }, { study: 1, fam: 3, sport: 1, help: 2, rest: 1 }];
export function plan(s, k, v) { const o = hours(s); if (!o.includes(k)) return false; const used = o.reduce((a, x) => a + (x === k ? 0 : s.plan[x] || 0), 0); s.plan[k] = cl(v, 0, min(6, HOURS - used)); return true; }
export const free = s => HOURS - hours(s).reduce((a, x) => a + (s.plan[x] || 0), 0);
// work or study needs hours: take them from the longest other line
function need(s, k, n) { s.plan[k] ||= 0; while (s.plan[k] < n) { if (free(s) <= 0) { const o = hours(s).filter(x => x !== k && (s.plan[x] || 0) > 0).sort((a, b) => s.plan[b] - s.plan[a] || (a === 'rest' ? 1 : -1)); if (!o.length) return; s.plan[o[0]]--; } s.plan[k]++; } }
const log = (s, k, x) => { s.log.push([s.m, k, x || '']); if (s.log.length > 90) s.log.splice(20, 1); };
export function create({ sex = 'm', at = 4, city = 'dushanbe', dream = 'doctor', seed = Date.now() % 1e9 } = {}) {
  const a = cl(at, 4, 62), s = { v: 1, seed, tick: 0, city, sex, dream, m: a * 12, from: a, know: a < 7 ? 4 + (a - 4) * 4 : a < 18 ? 15 + (a - 7) * 4.3 : min(74, 62 + (a - 18) * 1.6), health: a < 45 ? 78 : 66, fam: 66, trust: a < 25 ? 50 : 58, deeds: a < 10 ? 0 : a < 25 ? 3 : 10, money: a < 7 ? 5 : a < 18 ? 20 : a < 23 ? 160 : a < 35 ? 1100 : a < 50 ? 3600 : 6000, bank: 0, share: 0, qard: null, inst: [], plan: {}, seen: {}, act: ACTS, stu: null, dip: [], job: '', lvl: 0, exp: 0, last: 0, biz: null, home: a < 23 ? 0 : 1, car: 0, wed: 0, kids: [], jar: 0, taught: 0, haul: 0, zak: 0, paid: 0, earned: 0, office: 0, term: 0, runAt: 0, ev: null, evs: [], evAt: 0, due: [], cnt: {}, ok: {}, log: [], dreamOk: 0, end: 0 };
  s.plan = { ...PLAN[stage(s)] }; const j = SPORT.includes(dream) && a >= COACH ? 'coach' : JOB[dream] ? dream : dream === 'trader' ? 'seller' : 'economist'; if (a >= 23) { if (JOB[j][0]) s.dip.push(j); s.job = j; s.lvl = a < 32 ? 1 : a < 42 ? 2 : 3; s.exp = LV[s.lvl - 1]; need(s, 'work', 4); } s.evAt = s.m + 4; log(s, 'S' + stage(s)); return s;
}
export const salary = s => s.job ? round(JOB[s.job][1] * LM[s.lvl - 1] * cl((s.plan.work || 0) / 4, .3, 1.4) * (s.health < 30 ? .75 : 1) * (SPORT.includes(s.job) ? .55 + s.health / 160 : 1)) : 0;
export const kidAge = (s, k) => floor((s.m - k) / 12);
export function lines(s) {
  const a = age(s), L = {}, add = (k, v) => { if (v) L[k] = round(v); };
  add('parents', a < 7 ? 3 : a < 18 ? 6 + a / 2 : s.stu && a < 24 ? 75 : 0); if (s.stu?.free) add('stip', 45); if (s.office < 2) add('job', salary(s) * (1 - min(1, (s.miss || 0) / 22))); add('office', OFFPAY[s.office]); if (s.biz) add('biz', s.biz.last); if (a >= RET && !s.job && s.office < 2) add('pension', max(130, s.last * .45));
  const inc = Object.values(L).reduce((p, q) => p + max(0, q), 0); add('life', a < 18 ? 0 : -((s.home ? 90 : 40) + (s.wed ? 60 : 0) + max(0, inc - 260) * .34)); add('kids', -(40 + min(60, inc * .04)) * s.kids.filter(k => kidAge(s, k) < 18).length); add('rent', -HOME[s.home].m); add('car', -FUEL[s.car]); add('inst', -(s.inst.reduce((o, x) => o + min(x.left, x.pay), 0) + (s.qard ? min(s.qard.left, s.qard.pay) : 0))); if (s.stu && !s.stu.free) add('fee', -EDU[JOB[s.stu.k][0]].fee); return L;
}
export const net = s => Object.values(lines(s)).reduce((a, b) => a + b, 0);
export const income = s => Object.values(lines(s)).filter(v => v > 0).reduce((a, b) => a + b, 0);
// ——— Zakat: 2.5% of savings that stayed above the nisab for a lunar year; debts due within the year are left out
export const wealth = s => max(0, round(s.money + s.bank + s.share + (s.biz ? s.biz.cap * .6 : 0) - (s.qard ? s.qard.left : 0) - s.inst.reduce((o, x) => o + min(x.left, x.pay * 12), 0)));
export function payZakat(s) { if (!s.zak) return 'busy'; let n = s.zak; if (s.money + s.bank < n) return 'money'; const c = min(s.money, n); s.money -= c; s.bank -= n - c; s.paid += n; s.zak = 0; s.zLate = 0; s.trust = min(100, s.trust + 2); s.deeds += 2; if (!s.ok.zakat) { s.ok.zakat = 1; log(s, 'zt_paid'); } return ''; }
// ——— things to do: place, ages, price, [knowledge, health, family, trust, deeds]
export const ACT = {
  // h: hours, one: once a day, free: does not count as one of the five things of a day
  eat: { p: ['home'], from: 4, h: .5, free: 1, meal: 48, e: [0, 0, .4, 0, 0] }, lunch: { p: ['market'], from: 7, h: .7, free: 1, meal: 58, cost: 6 }, salah: { p: ['mosque'], from: 7, h: .4, free: 1 },
  lesson: { p: ['school'], from: 7, to: 17, h: 5, one: 'work', free: 1, day: 1, e: [3.4, 0, 0, .5, 0] }, lecture: { p: ['uni'], from: 17, h: 4, one: 'study', stu: 1, free: 1, day: 1, e: [3, 0, 0, 0, 0] },
  gym: { p: ['gym'], from: 14, h: 1.5, sport: 1, cost: 5 }, team: { p: ['gym'], from: 10, h: 1.5, sport: 1, cost: 4, e: [0, 0, 0, 1, 0] }, pool: { p: ['pool'], from: 6, h: 1.2, sport: 1.2, cost: 4 }, swimles: { p: ['pool'], from: 6, to: 16, h: 1, sport: 1, cost: 5, e: [.8, 0, 0, .4, 0] },
  heal: { p: ['clinic'], from: 4, h: 1, cost: 35, hurt: 1, free: 1 }, meds: { p: ['clinic', 'market'], from: 16, h: .2, cost: 12, kit: 1, free: 1 },
  rest: { p: ['home'], h: 2, e: [0, 5, 2, 0, 0] }, chores: { p: ['home'], to: 24, e: [0, 0, 3, .5, 1] }, read: { p: ['home'], from: 6, e: [1.4, 0, 0, 0, 0] },
  letters: { p: ['kinder'], to: 6, e: [2.4, 0, 0, 0, 0] }, play: { p: ['kinder'], to: 6, e: [0, 3, 0, 1, 0] }, surah: { p: ['kinder', 'mosque'], to: 12, e: [1.6, 0, 2, 0, 0] },
  exam: { p: ['school', 'uni'], from: 7, quiz: 1 }, extra: { p: ['school', 'uni'], from: 7, to: 30, e: [2.2, -1, 0, 0, 0] }, club: { p: ['school'], from: 7, to: 17, e: [1.6, 0, 0, 1.5, 0] }, teach: { p: ['school', 'uni', 'mosque'], from: 30, know: 50, e: [0, 0, 0, 1.6, 1], taught: 1 },
  shift: { p: ['work'], from: 16, h: 8, one: 'work', job: 1, free: 1, day: 1, e: [0, -.6, -.3, 0, 0], pay: .02 }, parcel: { p: ['work', 'market'], from: 16, drive: 1 }, taxi: { p: ['work', 'market'], from: 18, car: 2, drive: 1 },
  food: { p: ['market'], from: 7, cost: 25, e: [0, 0, 4, .5, 1] }, gift: { p: ['market'], from: 7, cost: 40, e: [0, 0, 6, 0, 0] },
  quran: { p: ['mosque'], from: 5, e: [1.2, 0, 1, 0, 0] }, sadaqah: { p: ['mosque', 'zakat'], from: 5, give: 1, e: [0, 0, 0, .8, 1] },
  day: { p: ['zakat'], from: 10, e: [0, -2, 0, 2, 2] }, case: { p: ['zakat'], from: 18, check: 1 }, well: { p: ['zakat'], from: 18, cost: WELL, e: [0, 0, 0, 4, 4], jar: 1 }, waqf: { p: ['zakat'], from: 18, cost: WAQF, e: [0, 0, 0, 8, 8], jar: 1 },
  check: { p: ['clinic'], from: 18, cost: 30, e: [0, 9, 0, 0, 0] }, sick: { p: ['clinic'], from: 7, e: [0, 0, 0, 1.2, 1] },
  run: { p: ['park'], from: 7, e: [0, 6, 0, 0, 0] }, tree: { p: ['park'], from: 5, cost: 10, e: [0, 1, 0, 1, 1] }, friends: { p: ['park'], from: 4, e: [0, 2, 0, 1.6, 0] }, clean: { p: ['park'], from: 7, e: [0, 1, 0, 1.6, 1] },
  council: { p: ['hall'], from: 18, e: [.5, 0, 0, 2.6, 1] },
};
export const price = (s, k) => ACT[k].give ? (s.money >= 2000 ? 200 : s.money >= 300 ? 50 : s.money >= 60 ? 10 : 2) : ACT[k].cost || 0;
export function can(s, k) { const x = ACT[k], a = age(s); if (x.from > a) return 'age'; if (x.to < a) return 'old'; if (x.job && !s.job) return 'job'; if (x.stu && !s.stu) return 'old'; if (x.one && s.did?.[x.one]) return 'done'; if (x.hurt && !(s.hurt > 0)) return 'well'; if (x.car && s.car < x.car) return 'car'; if (x.know > s.know) return 'know'; if (!x.free && s.act < 1) return 'act'; return price(s, k) > s.money ? 'money' : ''; }
export const at = (s, p) => Object.keys(ACT).filter(k => ACT[k].p.includes(p) && !['age', 'old'].includes(can(s, k)));
// one thing of one day is a small step, a month lived in days is about as much as a month passed over
const EACH = .5;
const give = (s, e) => { const f = (k, v, hi = 100) => { s[k] = cl(s[k] + (v > 0 && k === 'know' ? v * (1 - s.know / 115) : v), k === 'health' ? 5 : 0, hi); }; f('know', (e[0] || 0) * (age(s) < 7 ? .8 : age(s) < 18 ? .3 : .22)); f('health', e[1] || 0); f('fam', e[2] || 0); f('trust', (e[3] || 0) * ((e[3] || 0) > 0 ? max(.05, .95 - s.trust / 98) : 1)); s.deeds = max(0, s.deeds + (e[4] || 0)); };
// part: how much of the deed was really done (the pages of a book that were read)
export function act(s, k, part = 1) { const e = can(s, k); if (e) return e; const x = ACT[k], c = price(s, k); if (!x.free) s.act--; s.money -= c; if (x.one) (s.did ||= {})[x.one] = 1; if (x.kit) s.kit = (s.kit || 0) + 1; if (x.stu) s.stu.left = max(1, s.stu.left - .04); if (x.e) give(s, x.e.map(v => v * (x.cost > 20 || x.jar ? 1 : EACH) * part)); if (x.pay) { const n = round(salary(s) * x.pay); s.money += n; s.earned += n; s.exp += 1.5; } if (x.jar) { s.jar++; log(s, 'x_' + k); } if (x.taught) s.taught++; s.cnt[k] = (s.cnt[k] || 0) + 1; return ''; }
// parcel or passenger: paid by the way, half when late
export const fare = (k, d) => round(k === 'taxi' ? 12 + d / 34 : 8 + d / 42);
export function drove(s, k, d, late) { const n = round(fare(k, d) * (late ? .5 : 1)); s.money += n; s.earned += n; s.haul++; s.trust = min(100, s.trust + (late ? 0 : .4)); return n; }
// ——— test: numbers only, so it needs no translation
export function quiz(s, R = rng(s.seed + s.tick * 31 + (s.cnt.exam || 0) * 7)) {
  const a = age(s), n = (x, y) => x + floor(R() * (y - x + 1)), Q = []; for (let i = 0; i < 4; i++) { let q, v, z = 0; const t = floor(R() * 4);
    if (a < 9) { const x = n(2, 9), y = n(1, 9); t % 2 ? (q = `${x} + ${y}`, v = x + y) : (q = `${x + y} − ${y}`, v = x); } else if (a < 13) { const x = n(3, 12), y = n(3, 9); t % 2 ? (q = `${x} × ${y}`, v = x * y) : (q = `${x * y} ÷ ${y}`, v = x); } else if (i === 3 || a > 17 && i === 1) { v = n(2, 40) * 5; q = v * 40; z = 1; } else if (t === 0) { const x = n(11, 19), y = n(3, 9); q = `${x} × ${y}`; v = x * y; } else if (t === 1) { const p = [10, 20, 25, 50][n(0, 3)], x = n(2, 20) * 20; q = `${p}% × ${x}`; v = x * p / 100; } else if (t === 2) { const x = n(2, 12); q = `${x}²`; v = x * x; } else { const x = n(3, 12), b = n(2, 20), k = n(2, 6); q = `${k}x + ${b} = ${k * x + b}, x`; v = x; }
    const o = new Set([v]); while (o.size < 4) { const d = max(1, round(v * .15)); const w = v + (R() < .5 ? -1 : 1) * n(1, max(3, d * 2)); if (w >= 0) o.add(w); } Q.push({ q, v, z, o: [...o].sort((x, y) => x - y) }); } return Q;
}
export function exam(s, right, of) { s.act = max(0, s.act - 1); const g = right / of; give(s, [g >= .99 ? 3.4 : g >= .7 ? 2.4 : g >= .5 ? 1.2 : .3, 0, 0, g >= .99 ? .5 : 0, 0]); if (g >= .5) { s.cnt.exam = (s.cnt.exam || 0) + 1; if (s.stu) s.stu.left = max(1, s.stu.left - 1); return true; } return false; }
export function caseOf(s, R = rng(s.seed + s.tick * 13 + (s.cnt.case || 0))) { const y = R() < .68, a = y ? TRUE[floor(R() * TRUE.length)] : [FALSE[floor(R() * FALSE.length)], '']; return { k: a[0], c: a[1], ok: y ? 1 : 0 }; }
export function judge(s, c, help) { s.act = max(0, s.act - 1); s.cnt.case = (s.cnt.case || 0) + 1; const r = !!c.ok === !!help; give(s, r ? [.6, 0, 0, 2.2, 2] : [0, 0, 0, -3, 0]); return r; }
// ——— study and work
export const mayLearn = (s, k) => !JOB[k][0] ? 'busy' : age(s) < 18 ? 'age' : s.stu ? 'busy' : s.dip.includes(k) ? 'busy' : s.know < EDU[JOB[k][0]].know ? 'know' : '';
export function learn(s, k) { const e = mayLearn(s, k); if (e) return e; const E = EDU[JOB[k][0]]; s.stu = { k, left: E.m, all: E.m, free: s.know >= FREE ? 1 : 0 }; need(s, 'study', 4); return ''; }
export const mayWork = (s, k) => age(s) < 16 ? 'age' : SPORT.includes(k) && s.health < FIT ? 'fit' : SPORT.includes(k) && age(s) >= COACH ? 'old' : s.job === k ? 'busy' : JOB[k][0] && !s.dip.includes(k) ? 'edu' : s.know < JOB[k][2] * .8 ? 'know' : '';
export function take(s, k) { const e = mayWork(s, k); if (e) return e; s.job = k; s.lvl = 1; s.exp = 0; need(s, 'work', s.stu ? 2 : 4); log(s, 'J_' + k, 'j'); return ''; }
export function quit(s) { s.last = max(s.last, salary(s)); s.job = ''; s.lvl = 0; s.exp = 0; if (!s.biz) s.plan.work = 0; }
export function openBiz(s, k) { if (age(s) < 18) return 'age'; if (s.biz) return 'busy'; if (s.money < BIZ[k]) return 'money'; s.money -= BIZ[k]; s.biz = { k, cap: BIZ[k], lvl: 1, last: 0 }; need(s, 'work', s.job ? 4 : 3); log(s, 'B_' + k, 'b'); return ''; }
export const growCost = s => round(s.biz.cap * .9 / 10) * 10;
export function growBiz(s) { if (s.biz.lvl > 4) return 'busy'; const c = growCost(s); if (s.money < c) return 'money'; s.money -= c; s.biz.cap = round(s.biz.cap * 1.9); s.biz.lvl++; dreamCheck(s); return ''; }
export const bizWorth = s => round(s.biz.cap * .9 / 10) * 10;
export function sellBiz(s) { s.money += bizWorth(s); s.biz = null; if (!s.job) s.plan.work = 0; }
// ——— bank without interest
export function bank(s, k, n) { if (k === 'put') { n = min(n, floor(s.money)); if (n <= 0) return 'money'; s.money -= n; s.bank += n; } else if (k === 'get') { n = min(n, floor(s.bank)); if (n <= 0) return 'money'; s.bank -= n; s.money += n; } else if (k === 'in') { if (s.money < n) return 'money'; s.money -= n; s.share += n; s.put = (s.put || 0) + n; } else if (k === 'out') { s.money += round(s.share); s.share = 0; s.put = 0; } else if (k === 'qard') { if (s.qard) return 'busy'; if (age(s) < 18) return 'age'; s.qard = { left: QARD, pay: 40 }; s.money += QARD; } return ''; }
// the bank's price in instalments is fixed at the start and never grows
export const instal = (k, i) => { const c = k === 'H' ? HOME[i].buy : CAR[i], t = k === 'H' ? 96 : 36, down = round(c / 100) * 10, all = round(c * (k === 'H' ? 1.12 : 1.06) / 10) * 10; return { down, left: all - down, pay: Math.ceil((all - down) / t) }; };
export function buy(s, k, i, slow) { if (age(s) < (k === 'V' && i === 1 ? 7 : 18)) return 'age'; if (s[k === 'H' ? 'home' : 'car'] === i) return 'busy'; const c = k === 'H' ? HOME[i].buy : CAR[i]; if (c && slow) { const x = instal(k, i); if (s.money < x.down) return 'money'; if (net(s) - x.pay < -40 && s.money < x.pay * 12) return 'income'; s.money -= x.down; s.inst.push({ k: k + i, left: x.left, pay: x.pay }); } else { if (s.money < c) return 'money'; s.money -= c; } if (k === 'H') { s.home = i; if (i > 1) log(s, 'H' + i); } else { s.car = i; log(s, 'V' + i); } return ''; }
// ——— family
export const mayWed = s => s.wed ? 'busy' : age(s) < 20 ? 'age' : income(s) < 200 ? 'income' : s.money < FEAST + (s.sex === 'm' ? MAHR : 0) ? 'money' : '';
export function wed(s) { const e = mayWed(s); if (e) return e; s.money += -FEAST + (s.sex === 'm' ? -MAHR : MAHR); s.wed = s.m; s.fam = min(100, s.fam + 18); if (!s.home) s.home = 1; log(s, 'fm_nikah'); return ''; }
// ——— public service
// a sight of the city seen for the first time
export function visit(s, city, i) { const l = s.seen[city] ||= []; if (l.includes(i)) return false; l.push(i); give(s, [2.4, 1, 0, 0, 0]); return true; }
export const mayRun = s => { const k = s.office + 1, o = OFFICE[k]; if (!o) return 'busy'; if (s.m < s.runAt) return 'wait'; if (k > 1 && s.term < 12 * (k - 1)) return 'wait'; return age(s) < o.age || s.trust < o.trust || s.deeds < o.deeds ? 'need' : ''; };
export function run(s, R = rng(s.seed + s.tick * 71 + 3)) { const k = s.office + 1; let y = 14 + s.trust * .46 + min(10, s.deeds * .05) + s.know * .07 - (k - 1) * 5.5 + (R() - .5) * 15; y = cl(round(y), 12, 88); const win = y >= 50; if (win) { s.office = k; s.term = 0; if (k > 1) need(s, 'work', 4); log(s, 'of' + k); dreamCheck(s); } s.runAt = s.m + 14; return { you: y, win, k }; }
export function resign(s) { s.office = 0; s.term = 0; if (!s.job && !s.biz) s.plan.work = 0; }
export function dreamCheck(s) { if (s.dreamOk) return false; const d = s.dream, y = d === 'leader' ? s.office === 3 : d === 'trader' ? s.biz && s.biz.lvl >= 3 : s.job === d && s.lvl >= 3; if (y) { s.dreamOk = s.m; s.news = 'dream'; log(s, 'ms_dream'); } return y; }
// ——— life situations: [trust, family, knowledge, health, money, deeds] for every choice
export const EV = {
  E1K: [[3, 2, 0, 0, 0, 1], [-4, -2]], E2K: [[3, 0, 0, 1, 0, 1], [-1]], E3K: [[2, 1, 0, 0, 0, 1], [-2]], E4K: [[1, 4, 0, 0, 0, 1], [0, -3]],
  E1S: [[3, 0, 1, 0, 0, 1], [-4, 0, -1]], E2S: [[5, 0, 0, 0, 0, 2], [3, 0, 0, 0, 0, 1], [-7, 0, 0, 0, 60]], E3S: [[4, 0, 0, 0, 0, 1], [2, 0, 0, 0, 0, 1], [-4]], E4S: [[1, 0, 4, 0], [0, 0, -5, 2]], E5S: [[3, 0, 0, 0, 0, 1], [-2]], E6S: [[3, 0, 0, 0, 0, 1], [-4, 0, 0, 0, 5]], E7S: [[3, 0, 1, 0, 0, 1], [-6]], E8S: [[1, 4, 0, 0, 10], [2, 0, 0, 0, 0, 1], [-1, 0, 0, 1]],
  E1Y: [[3], [-9, -2, -4, 0, -100]], E2Y: [[4, 0, -1, -2, 0, 2], [1, 0, 0, 0, 0, 1], [-5]], E3Y: [[4, 0, 1], [-4]], E4Y: [[4, 0, 0, -1, 0, 2], [2, 0, 0, 0, -60, 1], [-3]],
  E1A: [[4], [-10, 0, 0, 0, 200]], E2A: [[3, 0, 0, 0, -120], [-5]], E3A: [[1, 0, 1, 0, -600], [0]], E4A: [[4, 0, 0, 0, 60, 1], [-7, 0, 0, 0, 110]], E5A: [[2, 4, 0, 0, -400, 1], [1, 3, 0, 0, -100, 1], [0, -2]], E6A: [[4, 0, 0, 0, -10, 1], [-4, 0, 0, -2], [1, 0, 0, -2]], E7A: [[0, 5, 1, -1], [0, -4]], E8A: [[2, 6, 0, -1, 0, 2], [1, 3, 0, 0, -150, 1], [-2, -7]], E9A: [[5, 0, 0, 0, 0, 1], [-2], [-8]], E10A: [[5, -1, 0, -2, 0, 3], [2, 0, 0, 0, -300, 2], [-3]], E11A: [[2, 0, 0, 0, -80, 2], [3, 0, 0, 0, 0, 2], [-3]], E12A: [[4], [1]],
  E1O: [[3, 0, 0, 0, 0, 1], [-1]], E2O: [[0, 0, 0, 8], [0, 0, 0, -5]], E3O: [[5, 0, 0, 0, 0, 3], [0, 0, 0, 0, 2000]], E4O: [[1, 6], [0, -3]],
  E1: [[4], [1], [-6]], E3: [[5, 0, 0, 0, 0, 2], [3, 0, 0, 0, 0, 1], [-6]], E4: [[4], [-7]], E5: [[4], [1], [-5]], E6: [[4], [-5]], E7: [[4], [5], [-7]], E8: [[4], [4], [-5]], E9: [[5, 0, 0, 0, 0, 3], [1], [-5]], E10: [[5], [-4], [0]], E11: [[3], [-3], [1]], E12: [[4, 0, 0, 0, 0, 1], [0]],
};
const POOL = ['', 'K', 'S', 'Y', 'A', 'O'], GAP = [0, 7, 14, 17, 26, 30];
export const fits = (s, i) => { const c = EV[s.ev.k][i]; return !(c[4] < 0 && s.money + c[4] < 0); };
export function decide(s, i) { const k = s.ev.k, c = EV[k][i]; give(s, [c[2] || 0, c[3] || 0, c[1] || 0, c[0] || 0, c[5] || 0]); s.money = max(0, s.money + (c[4] || 0)); if (k === 'E3A' && !i) s.due.push([s.m + 6, 'share']); if (k === 'E5A' && !i) s.due.push([s.m + 10, 'back']); if (k === 'E1O' && !i) s.taught++; if (k === 'E3O' && !i) { s.jar++; log(s, 'x_waqf'); } s.ev = null; const v = (c[0] || 0) + (c[1] || 0) * .6 + (c[2] || 0) * .5 + (c[3] || 0) * .3; return v >= 2 ? 'good' : v < 0 ? 'bad' : 'mid'; }
function situation(s, R) {
  if (s.ev || s.m < s.evAt) return false; const g = stage(s), off = s.office > 1 && R() < .6, L = off ? (s.office === 2 ? ['E1', 'E3', 'E4', 'E5', 'E6'] : ['E7', 'E8', 'E9', 'E10', 'E11', 'E12']) : Object.keys(EV).filter(k => k.endsWith(POOL[g]) && k.length > 2 && (k !== 'E7A' || s.kids.some(q => { const a = kidAge(s, q); return a > 6 && a < 16; })) && (k !== 'E8A' || age(s) < 55) && (k !== 'E12A' || s.job)); const l = L.filter(k => !s.evs.includes(k)); if (!l.length) { if (off) s.evs = s.evs.filter(k => !L.includes(k)); s.evAt = s.m + 8; return false; }
  const k = l[floor(R() * l.length)], a = 1 + floor(R() * 6), b = 1 + (a + floor(R() * 5)) % 6; s.ev = { k, a, b, c: a }; s.evs.push(k); s.evAt = s.m + round(GAP[g] * (.7 + R() * .6) * (s.office > 1 ? .55 : 1)); return true;
}
// ——— tasks of a stage
export function tasks(s) {
  const c = s.cnt, g = stage(s), T = [null,
    [['letters', 3, c.letters || 0], ['chores', 2, c.chores || 0], ['know', 14, s.know]],
    [['exam', 4, c.exam || 0], ['deeds', 8, s.deeds], ['know', 50, s.know]],
    [['prof', 0, s.stu || s.job || s.biz ? 1 : 0], ['earn', 600, s.earned], ['trust', 58, s.trust]],
    [['home', 0, s.home > 1 ? 1 : 0], ['wed', 0, s.wed ? 1 : 0], ['zakat', 0, s.ok.zakat || 0], ['dream', 0, s.dreamOk ? 1 : 0]],
    [['teach', 5, s.taught], ['last', 0, s.jar ? 1 : 0], ['sum', 0, s.end]]][g];
  return T.map(([k, n, v]) => ({ k, n, v: n ? min(n, floor(v)) : v ? 1 : 0, ok: n ? v >= n : !!v }));
}
// ——— one lunar month. News for the screen: [key, value]
export function tick(s) {
  if (s.end) return []; const R = rng(s.seed + s.tick * 7919 + 17), g0 = stage(s), N = []; s.tick++; s.act = ACTS; const h = k => hours(s).includes(k) ? s.plan[k] || 0 : 0, a = age(s);
  s.know = min(100, s.know + (a < 7 ? .16 : a < 18 ? .085 : s.stu ? .12 : .035) * h('study') * (1 - s.know / 112) * (s.health < 30 ? .6 : 1));
  const H = 58 + 8 * h('sport') + 4 * min(3, h('rest')) - max(0, a - 38) * .5 - max(0, h('work') + h('study') * .5 - 4) * 7; s.health = cl(s.health + (H - s.health) * .06, 5, 100);
  const F = 40 + 9 * h('fam') + (s.wed ? 6 : 0) + (a < 18 ? 8 : 0); s.fam = cl(s.fam + (F - s.fam) * .05, 0, 100); s.deeds += h('help') * .1;
  const T = 40 + min(24, Math.sqrt(s.deeds) * 1.25) + (s.office ? 2 : 0); s.trust = cl(s.trust + (T - s.trust) * (T > s.trust ? .02 : .085), 5, 100);
  // work, study, business
  if (SPORT.includes(s.job) && age(s) >= COACH) { s.job = 'coach'; if (!s.dip.includes('coach')) s.dip.push('coach'); N.push(['coach', 0]); log(s, 'ms_coach', ''); }
  if (s.job && s.office < 2) { s.exp += h('work') * .25 * (.6 + s.know / 140); const l = s.lvl; if (l < 5 && s.exp >= LV[l] && s.know >= LK[l] + (JOB[s.job][0] > 1 ? 6 : 0)) { s.lvl++; N.push(['up', s.lvl]); log(s, 'jl' + s.lvl); dreamCheck(s); } }
  if (s.stu) { s.stu.left -= h('study') >= 3 ? 1 : .5; if (s.stu.left <= 0) { const k = s.stu.k; s.dip.push(k); s.stu = null; s.know = min(100, s.know + 5); N.push(['grad', k]); log(s, 'ms_grad', k); s.plan.study = min(1, s.plan.study); } }
  if (s.biz) { const w = min(1.2, .4 + h('work') * .2); s.biz.last = round(s.biz.cap * (.017 + .0003 * (s.know - 40) + .0003 * (s.trust - 50) + (R() - .5) * .06) * w); }
  // money: nobody goes below zero, the shortfall becomes a loan without interest from relatives
  const L = lines(s); for (const k of ['job', 'biz', 'office']) if (L[k] > 0) s.earned += L[k]; s.money += net(s); for (const x of s.inst) x.left -= min(x.left, x.pay); s.inst = s.inst.filter(x => x.left > 0); if (s.qard) { s.qard.left -= min(s.qard.left, s.qard.pay); if (s.qard.left <= 0) s.qard = null; }
  if (s.money < 0 && s.bank > 0) { const n = min(s.bank, -s.money); s.bank -= n; s.money += n; } if (s.money < 0) { s.qard ? s.qard.left -= s.money : s.qard = { left: round(-s.money), pay: 25 }; s.money = 0; if (!s.broke || s.m - s.broke > 5) { N.push(['broke']); s.broke = s.m; } }
  for (const d of s.due.filter(d => d[0] <= s.m)) { const n = d[1] === 'back' ? 400 : R() < .72 ? 760 : 380; s.money += n; N.push(['due', n]); } s.due = s.due.filter(d => d[0] > s.m);
  // health and family
  if (s.health < 26 && R() < .16) { s.act = 1; s.money = max(0, s.money - 40); N.push(['ill']); }
  if (s.wed && s.kids.length < 4 && a < 45 && s.m - s.wed > 9 && (!s.kids.length || s.m - s.kids[s.kids.length - 1] > 22) && R() < .05) { s.kids.push(s.m); s.fam = min(100, s.fam + 8); N.push(['born']); log(s, 'fm_born'); }
  if (s.office) s.term++;
  // Zakat year
  if (a >= 15) { if (wealth(s) >= NISAB) { s.hawl = (s.hawl || 0) + 1; if (s.hawl >= 12) { s.zak += round(wealth(s) * .025); s.hawl = 0; N.push(['zakat', s.zak]); } } else s.hawl = 0; if (s.zak) { s.zLate = (s.zLate || 0) + 1; if (s.zLate % 6 === 0) { s.trust = max(5, s.trust - 2); N.push(['zakat', s.zak]); } } }
  s.m++; if (s.m % 12 === 0) { N.push(['age', age(s)]); if (s.share > 0) { const n = round(s.share * (.03 + (R() - .48) * .16)); s.share += n; N.push(['share', n]); } }
  const g = stage(s); if (g !== g0) { const w = s.plan.work || 0, st = s.plan.study; s.plan = { ...PLAN[g] }; if (s.job || s.biz) need(s, 'work', max(3, min(5, w || 4))); if (s.stu) need(s, 'study', max(3, st)); if (g === 5 && s.job) { quit(s); } N.push(['stage', g]); log(s, 'S' + g); }
  if (s.news) { N.push([s.news]); s.news = ''; } if (tasks(s).every(t => t.ok) && !s.ok['g' + stage(s)]) { s.ok['g' + stage(s)] = 1; s.trust = min(100, s.trust + 3); s.money += 20 * stage(s) * stage(s); N.push(['done', stage(s)]); }
  s.miss = 0; if (situation(s, R)) N.push(['ev']); if (age(s) >= END) N.push(['end']); return N;
}
// ——— what remains: Muslim 1631
export function sum(s) { const good = s.kids.length && s.fam >= 55 ? s.kids.length : 0; s.end = 1; return { age: age(s), jar: s.jar, taught: s.taught, kids: good, deeds: floor(s.deeds), paid: s.paid, dream: !!s.dreamOk, few: !s.jar && !s.taught && !good }; }
export function heir(s, seed = (s.seed * 7 + 11) % 1e9) { return create({ sex: seed % 2 ? 'm' : 'f', at: 7, city: s.city, dream: DREAMS[seed % DREAMS.length], seed }); }
// a save from the device is checked like any foreign data: numbers in their limits, only known names, nothing else
export function load(txt) {
  try {
    const a = JSON.parse(txt); if (!a || a.v !== 1 || typeof a !== 'object') return null; const s = create({ sex: a.sex === 'f' ? 'f' : 'm', at: 4, city: /^[a-z0-9_]{2,24}$/.test(a.city) ? a.city : 'dushanbe', dream: DREAMS.includes(a.dream) ? a.dream : a.dream && a.dream.startsWith('pres') ? 'leader' : 'doctor', seed: +a.seed || 1 }), N = (k, lo, hi) => { const v = +a[k]; if (isFinite(v)) s[k] = cl(v, lo, hi); };
    if (!(a.m >= 48 && a.m <= END * 12 + 12)) return null; for (const [k, lo, hi] of [['tick', 0, 1e4], ['m', 48, 1000], ['from', 4, 62], ['know', 0, 100], ['health', 5, 100], ['fam', 0, 100], ['trust', 5, 100], ['deeds', 0, 1e5], ['money', 0, 1e7], ['bank', 0, 1e7], ['share', 0, 1e7], ['put', 0, 1e7], ['act', 0, ACTS], ['lvl', 0, 5], ['exp', 0, 1e4], ['last', 0, 1e4], ['home', 0, 3], ['wed', 0, 1000], ['jar', 0, 999], ['taught', 0, 9999], ['haul', 0, 1e5], ['zak', 0, 1e6], ['paid', 0, 1e7], ['earned', 0, 1e8], ['office', 0, 3], ['term', 0, 1000], ['runAt', 0, 1100], ['evAt', 0, 1100], ['dreamOk', 0, 1000], ['end', 0, 1], ['hawl', 0, 12], ['zLate', 0, 999], ['look', 0, 99]]) N(k, lo, hi);
    restoreDay(s,a);
    // v1 profiles can contain every catalogue model, including the newer V6–V9.
    const car = +a.car;
    if (Number.isInteger(car) && car >= 0 && car < CAR.length) s.car = car;
    if (Number.isInteger(a.paint) && a.paint >= 0 && a.paint < 10) s.paint = a.paint;
    const validItem = k => typeof k === 'string' && /^[HV][1-9]$/.test(k) && +k[1] < (k[0] === 'V' ? CAR : HOME).length;
    s.job = JOB[a.job] ? a.job : ''; if (!s.job) s.lvl = 0; s.dip = (Array.isArray(a.dip) ? a.dip : []).filter(k => JOB[k]); s.stu = a.stu && JOB[a.stu.k] && JOB[a.stu.k][0] ? { k: a.stu.k, left: cl(+a.stu.left || 1, 0, 72), all: EDU[JOB[a.stu.k][0]].m, free: a.stu.free ? 1 : 0 } : null; s.biz = a.biz && BIZ[a.biz.k] ? { k: a.biz.k, cap: cl(+a.biz.cap || BIZ[a.biz.k], 0, 1e6), lvl: cl(+a.biz.lvl || 1, 1, 5), last: +a.biz.last || 0 } : null; s.qard = a.qard && a.qard.left > 0 ? { left: cl(+a.qard.left, 0, 1e6), pay: cl(+a.qard.pay || 25, 1, 1e4) } : null; s.inst = (Array.isArray(a.inst) ? a.inst : []).filter(x => x && validItem(x.k) && x.left > 0 && x.pay > 0).slice(0, 12).map(x => ({ k: x.k, left: cl(+x.left, 0, 1e6), pay: cl(+x.pay, 1, 1e5) })); s.kids = (Array.isArray(a.kids) ? a.kids : []).filter(x => x >= 0 && x <= s.m).slice(0, 6).map(Number); s.evs = (Array.isArray(a.evs) ? a.evs : []).filter(k => EV[k]); s.ev = a.ev && EV[a.ev.k] ? { k: a.ev.k, a: cl(a.ev.a | 0, 1, 6), b: cl(a.ev.b | 0, 1, 6), c: cl(a.ev.c | 0, 1, 6) } : null; s.due = (Array.isArray(a.due) ? a.due : []).filter(d => Array.isArray(d) && ['share', 'back'].includes(d[1])).slice(0, 9); s.plan = {}; for (const k of ['study', 'work', 'fam', 'sport', 'help', 'rest']) s.plan[k] = cl(a.plan?.[k] | 0, 0, 6); if (free(s) < 0) s.plan = { ...PLAN[stage(s)] }; s.seen = {}; for (const [c, l] of Object.entries(a.seen && typeof a.seen === 'object' ? a.seen : {}).slice(0, 40)) if (/^[a-z0-9_]{2,24}$/.test(c) && c !== '__proto__' && Array.isArray(l)) s.seen[c] = [...new Set(l.filter(n => Number.isInteger(n) && n >= 0 && n < 4000))].slice(0, 60); s.cnt = {}; for (const k in ACT) if (a.cnt?.[k] > 0) s.cnt[k] = cl(+a.cnt[k], 0, 1e5); s.ok = {}; for (const k of ['zakat', 'g1', 'g2', 'g3', 'g4', 'g5']) if (a.ok?.[k]) s.ok[k] = 1; s.books = cleanMarks(a.books); s.log = (Array.isArray(a.log) ? a.log : []).filter(l => Array.isArray(l) && isFinite(l[0]) && /^[A-Za-z0-9_]{1,16}$/.test(l[1])).slice(-90).map(l => [+l[0], l[1], /^[A-Za-z0-9_]{0,16}$/.test(l[2]) ? l[2] : '']); return s;
  } catch (e) { return null; }
}
