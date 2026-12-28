// What happens inside: home(life) — the family greets, one sits down with the parents; airport(life) — ticket, gate or the pilots' door;
// flight(life, o) — bus, stairs, the cabin, the seat by the window, and the way back after landing.
// Every function makes its own scene and screen, takes the frames of the game over, and gives everything back at the end.
import * as THREE from 'three';
import { Inside } from './inside.js';
import { Boarding } from './boarding.js';
import { Ui, GONE } from './in_ui.js';
import { turn } from './plan.js';
import { hero, look, tall, walk, hurry, free, Visit } from './visit.js';
import { homeDeeds } from './deeds.js';
import { Things, V } from './luggage.js';
import { Kit } from './furniture.js';
import { carry } from './do.js';
import { SCOOP } from './tools3d.js';
const { atan2, PI, hypot, floor, random } = Math;
// ——— at home. o.things: opens the old window with the things to do at home; without it life.enter('home', 1) is called
export async function home(life, o = {}) {
  const s = life.s, ui = new Ui(life), st = life.st, t = (k, v) => life.t(k, v), out = {}; let room = null;
  try {
    await ui.dark(t('H' + s.home)); life.frame = () => {}; room = life.inn = new Inside(life.W, 'home', s.city, { look: look(life, s.city), life: s, day: st?.day, wet: st?.rainT > 0, t, lang: life.lang() }); ui.room = room; await room.build(v => ui.bar(v * .92)); await hero(life, room, { hands: 1 }); ui.bar(1);
    const P = room.plan, me = room.p, b = room.me, D = P.door, T = P.table, Z = P.D / 2, by = w => room.men.find(m => m.who === w), dad = by('father') || room.men[0], mum = by('mother') || room.men[1], door = room.doors[0], say = (who, k, sec) => who && ui.say(who, t(k), sec); let told = 0;
    // first the door from inside, then over the shoulder of the one who came
    Object.assign(me, { x: P.start.x, z: P.start.z, a: PI, v: 0, y: .012 }); b.on = 1; room.film = 1; room.cutC = 1; const eye = [D.x - 1.75, 1.5, Z - 3.05], to = [D.x - .02, 1.02, Z]; let q = 0; room.shot0 = { t: 0, T: 99, f: (u, dt) => { q += dt; return { p: [eye[0] - q * .05, eye[1], eye[2] + q * .02], a: [to[0] + (me.x - to[0]) * .55, to[1], to[2] + (me.z - to[2]) * .4], v: 44 }; } }; const v = new Visit(life, ui, room, {}, out); ui.skip(true); room.frame(.001); ui.light();
    await ui.wait(.55); door.to = 1; await ui.wait(.5); await walk(ui, room, P.inn.x, P.inn.z); door.to = 0; room.shot0 = null; me.a = atan2(T.x - me.x, T.z - me.z); { const up = innerHeight > innerWidth ? .32 : .2; Object.assign(room.c, { a: me.a + PI + .1, ta: me.a + PI + .1, tp: up, p: up, look: 9 }); } room.cutC = 1; room.eyes1 = 9;
    say(b, 'in_salam', 2.6); b.hello(2, .15); await ui.wait(1.5); dad?.hello(2.4); room.men.slice(1).forEach((m, i) => m.hello(2, .35 + i * .3)); say(dad, 'in_reply', 3.2); await ui.wait(2.1); say(mum, 'in_come', 3.4);
    ui.title('home', t('H' + s.home), t('in_tip')); setTimeout(() => ui.e && !v.busy && ui.title('home', t('H' + s.home)), 9000);
    // the free place of the hero: a tap on it or on the button
    const seat = P.seats[P.me]; room.seatAt = (x, z) => hypot(x - seat.x, z - seat.z) < .55 && !room.on ? P.me : -1; const talk = ['in_eat', 'in_day', 'in_glad', 'in_honest', 'in_tea', 'in_hello2', 'in_help', 'in_rest']; room.onSit = () => { if (room.on?.i !== P.me) return; ui.next = 1.1; ui.buzz(10); if (!told) { told = 1; out.sat = true; o.sat?.(); } };
    const each = dt => { if (room.on?.ph !== 'on' || room.on.i !== P.me) return; ui.next -= dt; if (ui.next < 0) { const i = ui.line = (ui.line || 0) + 1, who = i % 4 === 0 && room.men[2] || (i % 2 ? mum : dad); say(who, talk[(i - 1) % talk.length], 4); if (who) { who.at0 = 'me'; who.next = 4; } ui.next = 6.5; } };
    // what can really be done at home stands in deeds.js; the old window keeps what is only a choice
    const things = () => { if (o.things) o.things(); else life.enter?.('home', 1); }, deeds = homeDeeds(v);
    await v.stay(() => [...deeds.near(), room.on ? ['stand', t('in_stand'), () => room.stand()] : ['sit', t('in_sit'), () => { room.beam(null); room.sit(P.me); }], ...deeds.acts(), ['home', t('in_things'), things], ['door', t('in_out'), () => ui.leave()]], each); deeds.end();
    // out: up, a word to the family, through the door
    ui.acts(null); ui.pad(false); ui.title('home', ''); ui.skip(true); ui.each = null; room.beam(null); room.film = 1; if (room.on) await new Promise(r => { room.stand(r); if (ui.fast) { room.on = null; room.me.u = 0; r(); } }); say(b, 'in_go', 2.2); room.eyes1 = 9; await walk(ui, room, P.out.x, P.out.z); say(mum || dad, 'in_bye', 2.6); mum?.hello(2.2); dad?.hello(2.2, .3); door.to = 1; await ui.wait(.7); room.path = { ...room.floor.line([[me.x, me.z], [D.x, Z + .2], [D.x, Z + 1]], .2), r: .2, lock: 1 }; hurry(ui, room); await ui.wait(.9); await ui.dark('');
  } catch (e) { if (e !== GONE) console.warn(e); } finally { life.inn = null; if (!ui.dead) room?.leave(); ui.room = null; ui.drop(); }
  return out;
}
// ——— at the airport: from the door to the gate, and after the flight from the gate to the city (journey.js)
export { depart as airport, arrive } from './journey.js';
// ——— the passenger's way. o: { from, to, km, place, ap } — by bus to the plane, up the stairs, along the cabin to the seat by the window;
// with back: true — out of the plane in the city of arrival (o.ap is its field), down the stairs, to the bus. Returns { ap }: the field, still alive,
// ready for the film of the flight; whoever called shows it and leaves it.
export async function flight(life, o = {}) {
  const s = life.s, ui = new Ui(life), t = (k, v) => life.t(k, v), from = o.back ? o.to || s.city : o.from || s.city, a = floor(s.m / 12) + s.m % 12 / 12, row = [3, 5, 7, 8].includes(parseInt(o.place) - 1) ? parseInt(o.place) - 1 : 5, place = row + 1 + 'A', city = c => life.cityName(c), arrow = life.lang() === 'ar' ? ' ← ' : ' → '; let ap = o.ap || life.ap || null, bd = null, room = null, ok = false;
  try {
    await ui.dark(o.to ? city(o.to) : '', o.back ? '' : t('in_busnow'), 1); life.frame = () => {}; if (!ap) ap = await life.field(from).catch(() => null); if (ap && !ap.jets) await ap.build(v => ui.bar(v * .55));
    if (o.back) await getUp();
    if (ap) {
      bd = new Boarding(ap, { body: life.body(), k: tall(a), look: look(life, from) }); await bd.build(v => ui.bar(.55 + v * .4)); ui.bar(1); ui.room = bd; ui.run(dt => bd.frame(dt)); const b = bd.bus, me = bd.me;
      if (o.back) { bd.stay(); bd.dt0 = 1; bd.walkers(true); bd.shot('down'); bd.frame(.001); ui.title('plane', t('in_arrived', { n: city(from) })); ui.light(); await ui.film(async () => { await ui.until(() => me.s > 9.4, 40); bd.shot('off'); await ui.until(() => bd.men.every(m => m.in), 40); await ui.wait(.4); bd.dt0 = 0; await ui.wait(.8); bd.away(); await ui.wait(3.2); }); }
      else { bd.shot('behind'); b.go = 1; b.v = 5; bd.frame(.001); ui.title('bus', t('in_bus'), city(from) + (o.to ? arrow + city(o.to) : '')); ui.light(); await ui.film(async () => { const way = b.L.len - b.s; await ui.until(() => b.L.len - b.s < way * .56, 40); bd.shot('beside'); await ui.until(() => b.L.len - b.s < 27, 40); bd.shot('arrive'); await ui.until(() => b.here, 40); await ui.wait(.5); ui.title('bus', ''); bd.shot('door'); await ui.wait(.5); bd.dt0 = 1; await ui.wait(.6); bd.walkers(); await ui.until(() => me.s > 6.6, 30); bd.shot('foot'); await ui.until(() => me.s > bd.W.len - 5.2, 60); bd.shot('top'); await ui.until(() => me.out, 30); }); }
      await ui.dark(o.back ? city(from) : t('in_aboard')); ui.f = null; ui.room = null; bd.leave(); bd = null;
    }
    if (!o.back) {
      room = life.inn = new Inside(life.W, 'cabin', from, { look: look(life, from), life: s, day: life.st?.day ?? ap?.day, wet: life.st?.rainT > 0, row }); ui.room = room; await room.build(v => ui.bar(v * .94)); await hero(life, room); ui.bar(1);
      const P = room.plan, me = room.p, b = room.me, S = P.seats[P.me], host = room.men.find(m => m.who === 'host'), up = innerHeight > innerWidth, film = f => { let q = 0; room.shot0 = { t: 0, T: 99, f: (u, dt) => f(q += dt) }; room.cutC = 1; }, way = o.to ? city(from) + arrow + city(o.to) : city(from);
      // in through the door, a greeting, between the partitions and along the aisle towards us
      Object.assign(me, { x: P.start.x, z: P.start.z, a: PI / 2, v: 0 }); b.on = 1; room.film = 1; room.slim = .2; film(q => ({ p: [up ? 1.35 : 1.02 + q * .012, 1.56, -.03], a: up ? [-.6 + me.x * .3, 1.2, -.66] : [-.72 + me.x * .2, 1.18, -.6], v: up ? 62 : 56 })); ui.run(dt => { hurry(ui, room); room.frame(dt); }); ui.leave = null; ui.title('plane', way); ui.skip(true); room.frame(.001); ui.light();
      const lane = (x, z) => new Promise(r => { room.go(x, z, r, .2); if (room.path) room.path.lock = 1; hurry(ui, room); }), face = async a => { for (let i = 0; i < 40 && Math.abs(turn(a - me.a)) > .04 && !ui.fast; i++) { me.a += turn(a - me.a) * .16; await ui.wait(.016); } me.a = a; }; await ui.wait(.3); await lane(-.42, -.42); say(host, t('in_welcome', { n: place })); host?.hello(2.2, 0, 1); await face(1.95); await ui.wait(2.1); await lane(0, .3); film(q => ({ p: [.05, 1.5, 5.2 - q * .16], a: [me.x * .5, 1.22, me.z], v: up ? 40 : 38 })); await lane(0, 2.5); me.a = 0; room.shot0 = null; Object.assign(room.c, { a: PI, ta: PI, tp: up ? .2 : .1, p: up ? .2 : .1, td: up ? 2.4 : 2.2, look: 9 }); room.cutC = 1; ui.fast = false; ui.skip(false); ui.q('.in-pad').hidden = false; room.film = 0; ui.title('plane', t('in_place', { n: place }), t('in_aisle'));
      // along the aisle by oneself or with the button
      let done, went = 0; const sat = new Promise(r => { done = r; }), sit = () => { if (went) return; went = 1; room.beam(null); ui.acts(null); ui.sign('me'); ui.pad(false); ui.title('plane', way); ui.skip(true); room.sit(P.me, done); hurry(ui, room); }; ui.sign('me', 'sit', t('in_place', { n: place }), [S.x + .1, 1.62, S.z], sit); ui.goal('me'); ui.acts(() => [['sit', t('in_window'), sit]]); ui.tap = (x, y) => { if (went) return; const h = room.pick(x, y), z = Math.max(.6, Math.min(P.D - .6, h.z)); if (Math.abs(z - S.z) < .5 && h.x < -.3) return sit(); room.beam(0, z); room.go(0, z, () => room.beam(null), .2); }; await Promise.race([sat, ui.until(() => false, 90).then(() => { sit(); return sat; })]); if (ui.dead) throw GONE;
      // the last look through the window, with the eyes of the passenger: first the field, then, leaning forward, our own wing
      ui.tap = null; room.film = 1; ui.fast = false; ui.title('plane', way, t('in_belt')); await ui.film(async () => { await ui.wait(1.5); const wz = P.window(S.z), k = q => { const u = Math.max(0, Math.min(1, (q - 2) / 2.6)); return u * u * (3 - 2 * u); }; b.hid = 1; film(q => { const e = k(q), n = Math.sin(q * 1.1) * .004; return { p: [-1.38 - e * .07, 1.215 + n, wz - .02 - e * .25], a: [-3.2, 1.06 - e * .05, up ? wz - .1 + q * .03 + e * 1.5 : wz - .42 + q * .05 + e * 2.05], v: (up ? 45 : 48) - e * 3 }; }); await ui.wait(7.4); }); await ui.dark(o.to ? city(o.to) : '');
    }
    ok = true;
  } catch (e) { if (e !== GONE) console.warn(e); } finally { life.inn = null; bd?.leave(); if (!ui.dead) room?.leave(); ui.room = null; ui.drop(); if (!ok && ap && !o.ap && ap !== life.ap) { ap.leave(); ap = null; } }
  return { ap };
  // after the landing: the sign goes out, one unfastens the belt, stands up and walks forward to the open door
  async function getUp() {
    room = life.inn = new Inside(life.W, 'cabin', from, { look: look(life, from), own: o.own, life: s, day: ap?.day ?? .45, row }); ui.room = room; await room.build(v => ui.bar(v * .9)); await hero(life, room, { hands: 1 }); ui.bar(1); const v = new Visit(life, ui, room, {}, {}), T = await new Things(v).make(), P = room.plan, me = room.p, b = room.me, S = P.seats[P.me], host = room.men.find(m => m.who === 'host'), up = innerHeight > innerWidth; Object.assign(me, { x: S.x, z: S.z, a: S.a, v: 0 }); room.on = { i: P.me, s: S, ph: 'on', t: 9, x: S.at[0], z: S.at[1], a: S.a }; b.sitOn(S, true); b.on = 1; room.film = 1; ui.leave = null; ui.title('plane', t('in_arrived', { n: city(from) }), t('av_off')); ui.skip(true); const cam = f => { v.shot(f); room.cutC = 1; }; cam(q => ({ p: [S.x + (up ? .86 : .95), 1.72 - q * .006, S.z - (up ? .62 : .7)], a: [S.x + .02, .74, S.z - .12], v: up ? 40 : 44 }));
    // the belt over the knees: two straps, the buckle hangs on the right one
    const strap = async (e, buckle) => { const K = new Kit(41 + e), q = b.q; const P0 = [], I = [], n = 14; for (let i = 0; i <= n; i++) { const u = i / n, x = e * .215 * (1 - u), y = .575 + .142 * Math.sin(u * 1.57), z = (.03 + .16 * Math.sin(u * 1.57)); for (const k of [-1, 1]) P0.push(x * q, y - k * .006, (z + k * .023) * q); if (i) { const a = i * 2 - 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P0, 3)); ge.setIndex(I); ge.computeVertexNormals(); if (ge.attributes.normal.getY(4) < 0) { ge.setIndex(I.slice().reverse()); ge.computeVertexNormals(); } K.add('cloth', ge, 0, 0, 0, { c: 0x2f3946, r: .9 }); if (buckle) K.box('flat', 0, .713, .19 * q, .062, .014, .05, { c: 0xc3c9cc, r: .25, m: .9, b: .004, seg: 1 }).box('flat', 0, .728, .19 * q, .05, .004, .03, { c: 0x9aa1a5, r: .3, m: .9 }); const g = await room.thing(K, [S.x, .8, S.z]); g.position.set(S.x, 0, S.z); g.rotation.y = S.a; return g; }, straps = [await strap(-1, 1), await strap(1, 0)]; room.frame(.001); ui.light(); life.snd?.bell?.(); await v.wait(1.6);
    // the buckle of the belt
    { const c = Math.cos(S.a), n = Math.sin(S.a), at = (x, y, z) => V(S.x + x * c + z * n, y, S.z - x * n + z * c); await carry(v, { text: t('av_d14'), from: () => at(0, .66, .2), to: () => at(-.24, .56, .1), move: u => { if (!T.go) { T.go = 1; T.arms.go(0, () => ({ w: at(-.02 - .2 * T.u, .7 - .06 * T.u, .12 - .05 * T.u), y: at(0, 1, .1).sub(at(0, 0, 0)), z: at(.5 - .4 * T.u, -.25, .9).sub(at(0, 0, 0)), a: SCOOP }), .4); } T.u = u; straps.forEach((g, i) => { const e = i ? 1 : -1, c0 = Math.cos(S.a), n0 = Math.sin(S.a), d = e * .15 * u; g.position.set(S.x + d * c0, -.1 * u, S.z - d * n0); g.scale.x = 1 - .45 * u; }); } }); life.snd?.play?.('belt', .5); } T.let(.5); await v.wait(.5); for (const g of straps) g.visible = false; cam(() => ({ p: [.12, 1.68, S.z - (up ? 2.2 : 2)], a: [up ? (S.x + me.x) / 2 - .1 : S.x * .6, 1.16, S.z], v: up ? 58 : 46 })); await v.stand(); await v.wait(.2); room.path = { ...room.floor.line([[me.x, me.z], S.via], .05, .05), r: .1, lock: 1, free: 1, face: S.a, pace: .5, duck: .95 }; await new Promise((ok, no) => { room.path.done = ok; ui.waits.push({ t: 1e9, f: () => false, ok, no }); hurry(ui, room); });
    cam(q => ({ free: 1, p: [.05, 1.5, -.35 - q * .01], a: [me.x * .5, 1.25, me.z], v: up ? 44 : 42 })); room.path = { ...room.floor.line([[me.x, me.z], [0, .3], [-.35, -.42]], .3, .2), r: .2, lock: 1, pace: 1.05 }; const walk1 = new Promise((ok, no) => { room.path.done = ok; ui.waits.push({ t: 1e9, f: () => false, ok, no }); hurry(ui, room); }); await ui.until(() => me.z < .75, 30); cam(() => ({ free: 1, p: [up ? 1.35 : 1.05, 1.56, -.1], a: [-.5 + me.x * .3, 1.22, -.5], v: up ? 62 : 56 })); host?.hello(2.2, 0, 1); say(host, t('av_bye'), 3); await walk1; await v.turn(-PI / 2); await v.wait(.9); room.path = { ...room.floor.line([[me.x, me.z], [-1.6, -.42]], .1), r: .1, lock: 1, free: 1 }; hurry(ui, room); await v.wait(1); await ui.dark(city(from)); T.drop(); room.leave(); room = life.inn = null; ui.room = null; ui.fast = false;
  }
  function say(who, text, sec = 3.2) { return who && ui.say(who, text, sec); }
}
export { walk, hurry, free, hero, look, tall, random };
export { mosque, clinic, shop, gym, pool, classroom, classroom as class, office } from './rooms.js';
