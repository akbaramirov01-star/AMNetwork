// One visit to a room: curtain, door, greeting, free walk with buttons and signs, small films in between, the way out.
// home and airport use the first helpers, all public rooms (rooms.js) use visit(): it gives back the frames, the screen and the light of the street.
import { Inside } from './inside.js';
import { Ui, GONE } from './in_ui.js';
import { region } from './styles.js';
import { Hold } from './hold.js';
const { PI, hypot, floor, min, max } = Math;
export const tall = a => a < 7 ? .9 + (a - 4) * .055 : a < 18 ? .82 + (a - 7) * .033 : 1, years = s => floor(s.m / 12) + s.m % 12 / 12;
// the look of a city found by the player is the look of its country
export const look = (life, id) => { const m = life.mine?.()[id]; return m ? region(+m.lat, +m.lon, m.cc) : id; };
// the hero in the room; o: other clothes for this place (wardrobe.js)
export const hero = async (life, room, o) => { const a = years(life.s); room.kid = a < 13; await room.wear(o?.body || life.body(), tall(a), o || {}); };
// walking with a promise; a skipped scene puts the person straight to the goal
export const walk = (ui, room, x, z, r) => new Promise((ok, no) => { if (ui.dead) return no(GONE); room.go(x, z, ok, r); if (room.path) room.path.lock = 1; hurry(ui, room); });
export const hurry = (ui, room) => { const T = room.path; if (!ui.fast || !T) return; const n = T.X.length - 1; room.p.x = T.X[n]; room.p.z = T.Z[n]; room.p.v = 0; room.path = null; T.done?.(); };
export const free = (ui, room) => { ui.fast = false; ui.skip(false); ui.pad(true); room.film = 0; };
export const portrait = () => innerHeight > innerWidth;
// ——— kind: the room; q: { title, small, icon, wear: clothes of the hero, room: more for the builder }; story(v) tells what happens
export async function visit(life, kind, q, story) {
  const s = life.s, ui = new Ui(life), st = life.st, t = (k, v) => life.t(k, v), out = {}; let room = null;
  try {
    await ui.dark(q.title, q.small || ''); if (life.modal?.()) life.close0?.(); /* the window of the place would stop the clock of the room */ life.frame = () => {}; room = life.inn = new Inside(life.W, kind, s.city, { look: look(life, s.city), life: s, day: st?.day, wet: st?.rainT > 0, t, lang: life.lang(), sex: s.sex, ...(q.room || {}) }); ui.room = room; await room.build(v => ui.bar(v * .92)); await hero(life, room, q.wear); ui.bar(1);
    const v = new Visit(life, ui, room, q, out); await story(v); if (ui.dead) throw GONE; await ui.dark('');
  } catch (e) { if (e !== GONE) console.warn(e); } finally { life.inn = null; if (!ui.dead) room?.leave(); ui.room = null; ui.drop(); }
  return out;
}
export class Visit {
  constructor(life, ui, room, q, out) { Object.assign(this, { life, s: life.s, ui, room, q, out, P: room.plan, me: room.p, b: room.me, busy: 0, going: false, lines: {} }); ui.run(dt => { hurry(ui, room); room.frame(dt); }); ui.leave = () => this.hurryOut(); life.goOut = () => ui.leave(); }
  t(k, v) { return this.life.t(k, v); }
  by(w) { return this.room.men.find(m => m.who === w); }
  say(who, k, sec = 3.4, v) { return who && this.ui.say(who, this.t(k, v), sec); }
  near(p, r = 1.3) { return hypot(this.me.x - p.x, this.me.z - p.z) < r; }
  // the door button during a film: the rest runs fast and the person leaves
  hurryOut() { if (this.going) return; this.going = true; this.ui.fast = true; this.ui.acts(null); }
  // a camera that follows its own line: f(seconds) gives { p: from, a: to, v: angle }
  shot(f) { let q = 0; this.room.shot0 = f ? { t: 0, T: 1e9, f: (u, dt) => f(q += dt) } : null; }
  // behind the shoulder of the hero, who looks along a
  over(a = this.me.a, p = portrait() ? .24 : .15, d) { Object.assign(this.room.c, { a: a + PI + .12, ta: a + PI + .12, tp: p, p, look: 9, ...(d ? { td: d } : {}) }); this.room.cutC = 1; }
  put(x, z, a) { Object.assign(this.me, { x, z, a, v: 0, y: this.room.high0?.(x, z) || 0 }); this.room.path = null; }
  walk(p, r) { return walk(this.ui, this.room, p.x, p.z, r).then(() => { if (p.a !== undefined) return this.turn(p.a); }); }
  // turns on the spot
  turn(a) { if (this.ui.fast) { this.me.a = a; return; } const me = this.me, R = this.room; return new Promise(ok => { const f = dt => { let d = a - me.a; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; me.a += d * min(1, dt * 7); if (Math.abs(d) < .05 || this.ui.fast || this.ui.dead) { me.a = a; R.tick.splice(R.tick.indexOf(f), 1); ok(); } }; R.tick.push(f); }); }
  wait(sec) { return this.ui.wait(sec); }
  // until something is true, at most sec seconds; each: called every moment
  until(f, sec, each) { const { ui, room: R } = this; if (ui.dead) return Promise.reject(GONE); return new Promise((ok, no) => { let q = 0; const g = dt => { q += dt; each?.(dt); if (f() || q > sec || ui.fast) { R.tick.splice(R.tick.indexOf(g), 1); ok(); } }; R.tick.push(g); ui.waits.push({ t: 1e9, f: () => false, ok, no }); }); }
  // something that changes evenly: f gets 0 to 1
  tween(sec, f) { const { ui, room: R } = this; if (ui.dead) return Promise.reject(GONE); if (ui.fast) { f(1); return Promise.resolve(); } return new Promise((ok, no) => { let q = 0; const g = dt => { q += dt; const u = ui.fast ? 1 : min(1, q / sec); f(u); if (u >= 1) { R.tick.splice(R.tick.indexOf(g), 1); ok(); } }; R.tick.push(g); ui.waits.push({ t: 1e9, f: () => false, ok, no }); }); }
  // somebody else walks to the point p, round the furniture, and turns to p.a
  send(b, p, v = 1.05) { const R = this.room, F = R.floor, ui = this.ui, q = F.route(b.x, b.z, p.x, p.z, .2), T = q && q.p.length > 1 ? F.line(q.p, .3, .2) : null, old = b.drive, on = d => { while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; return d; }; let sp = 0; b.fd = 0; return new Promise((ok, no) => { if (ui.dead) return no(GONE); ui.waits.push({ t: 1e9, f: () => false, ok, no }); b.drive = dt => { if (ui.fast || !T) { b.x = p.x; b.z = p.z; if (p.a !== undefined) b.a = p.a; b.drive = old; b.step(dt, 0); return ok(); } if (T.s < T.len - .02) { sp += (min(v, .22 + (T.len - T.s) * 2.2) - sp) * min(1, dt * 5); T.s += sp * dt; const [x, z] = R.at(T.s, T), [u, w] = R.at(Math.min(T.len, T.s + .3), T); if (hypot(u - x, w - z) > .02) b.a += on(Math.atan2(u - x, w - z) - b.a) * min(1, dt * 8); b.x = x; b.z = z; b.step(dt, sp); return; } const d = p.a === undefined ? 0 : on(p.a - b.a); b.a += d * min(1, dt * 7); b.step(dt, Math.abs(d) > .2 ? .4 : 0); if (Math.abs(d) < .05) { b.drive = old; ok(); } }; }); }
  // b takes a thing into the right hand, moves it, puts it down: grip: a name of grips.js, at: a point or before(b)
  async grab(b, grip, thing, at, o, sec = .75) { const h = new Hold(b, grip, thing, at, o); await this.tween(sec, u => { h.u = u; }); h.held = 1; return h; }
  move(h, to, sec = .9) { h.to(to); return this.tween(sec, u => { h.k = u; }); }
  async free(h, sec = .6) { h.held = 0; await this.tween(sec, u => { h.u = 1 - u; }); h.drop(); }
  // sits down on a place of the plan and stands up again; a skip puts the body there at once
  sit(i) { const { ui, room: R, me } = this, s = R.plan.seats[i]; return new Promise((ok, no) => { if (ui.dead) return no(GONE); let over = 0; const end = () => { if (!over) { over = 1; R.tick.splice(R.tick.indexOf(g), 1); ok(); } }, g = () => { if (!ui.fast) return; R.path = null; Object.assign(me, { x: s.x, z: s.z, a: s.a, v: 0 }); R.on = { i, s, ph: 'on', t: 9, x: s.x, z: s.z, a: s.a }; R.me.sitOn(s, true); end(); }; R.tick.push(g); ui.waits.push({ t: 1e9, f: () => false, ok, no }); R.sit(i, end); }); }
  stand() { const { ui, room: R } = this; return new Promise((ok, no) => { if (ui.dead) return no(GONE); if (!R.on) return ok(); if (ui.fast) { R.on = null; R.me.u = 0; R.me.kind = ''; return ok(); } ui.waits.push({ t: 1e9, f: () => false, ok, no }); R.stand(ok); }); }
  // comes in through the door; f: the camera of this moment
  async enter(f) { const { P, me, b, ui, room } = this, D = room.doors; Object.assign(me, { x: P.start.x, z: P.start.z, a: P.start.a, v: 0, y: 0 }); b.on = 1; room.film = 1; room.cutC = 1; this.shot(f); ui.skip(true); room.frame(.001); ui.light(); await ui.wait(.5); for (const d of D) if (!d.no) d.to = 1; await ui.wait(.55); await walk(ui, room, P.inn.x, P.inn.z); for (const d of D) if (!d.no) d.to = 0; }
  // out through the door by which one came
  async exit(f) { const { P, me, ui, room } = this, D = room.doors; ui.each = null; ui.acts(null); for (const k in ui.signs) ui.sign(k); ui.pad(false); ui.title('home', ''); ui.skip(true); room.beam(null); room.film = 1; if (room.on) await this.stand(); await f?.(); await walk(ui, room, P.out.x, P.out.z); for (const d of D) if (!d.no) d.to = 1; await ui.wait(.75); room.path = { ...room.floor.line([[me.x, me.z], [P.door.x, P.D / 2 + .1], [P.start.x, P.start.z]], .2), r: .2, lock: 1, free: 1 }; hurry(ui, room); await ui.wait(1); }
  // the free part: acts() gives the buttons of this moment; ends when leave() or end() is called
  async stay(acts, each) {
    const { ui, room, me } = this; if (this.going) return; /* what else can be done in this place */ { const own = acts; acts = () => { const L = own(), m = this.life.more?.(room.kind); if (m) L.splice(max(0, L.length - 1), 0, ['make', this.t('in_more'), m]); return L; }; } this.list = acts; room.shot0 = null; free(ui, room); let bye; const gone = new Promise(r => { bye = r; }); ui.onKill = () => bye(); this.end = () => { this.going = true; bye(); }; ui.leave = () => { if (this.busy) { if (this.answer) { const a = this.answer; this.answer = null; a(false); } ui.fast = true; return; } this.end(); };
    ui.tap = (x, y) => { if (room.film || ui.open || this.busy || room.touch?.(x, y)) return; const h = room.pick(x, y); if (!h) return; if (room.on) { if (hypot(h.x - me.x, h.z - me.z) > 1) room.stand(() => room.go(h.x, h.z)); return; } room.beam(h.x, h.z); room.go(h.x, h.z, () => room.beam(null)); }; ui.each = each || null; ui.acts(() => this.busy ? [] : acts()); await gone; if (ui.dead) throw GONE;
  }
  // a question inside a film: [[icon, text, answer], ...]; the film waits for the button, a skipped one takes the first answer
  ask(L) { const { ui } = this; if (ui.dead) return Promise.reject(GONE); if (ui.fast) { ui.fast = false; } ui.skip(false); return new Promise((ok, no) => { const go = a => { this.answer = null; for (const q of ui.says) q.t = 0; ui.acts(null); ui.skip(true); ok(a); }; this.answer = go; ui.waits.push({ t: 1e9, f: () => false, ok, no }); ui.acts(() => L.map(([ic, text, a]) => [ic, text, () => go(a)])); }); }
  // a small film in the middle of the visit; the story goes on afterwards, or ends with it (last)
  act(f, last) { if (this.busy || this.ui.dead) return; const { ui, room } = this; this.busy = 1; for (const q of ui.says) q.t = 0; ui.acts(null); ui.pad(false); ui.hide0 = true; room.stop(); room.beam(null); room.film = 1; ui.skip(true); return (async () => { try { await f(); if (last) { this.end(); return; } this.shot(null); free(ui, room); ui.hide0 = false; this.busy = 0; if (this.going) this.end(); else ui.acts(() => this.busy ? [] : this.list()); } catch (e) { if (e !== GONE) console.warn(e); this.busy = 0; this.end?.(); } })(); }
  // the next line of somebody; the hero greets by hand the first time
  talk(who, L) { if (!who) return; const k = who.who || who.name, i = this.lines[k] = (this.lines[k] ?? -1) + 1; if (!i) { this.b.hello(1.6, 0, 1); who.hello?.(1.8, .3, 1); } this.say(who, L[i % L.length], 4); who.next = 4; }
}
export { GONE };
