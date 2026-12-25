// What happens inside: home(life) — the family greets, one sits down with the parents; airport(life) — ticket, gate or the pilots' door;
// flight(life, o) — bus, stairs, the cabin, the seat by the window, and the way back after landing.
// Every function makes its own scene and screen, takes the frames of the game over, and gives everything back at the end.
import { Inside } from './inside.js';
import { Ui, GONE } from './in_ui.js';
import { region } from './styles.js';
const { atan2, PI, hypot, floor, random } = Math;
const tall = a => a < 7 ? .9 + (a - 4) * .055 : a < 18 ? .82 + (a - 7) * .033 : 1;
// the look of a city found by the player is the look of its country
const look = (life, id) => { const m = life.mine?.()[id]; return m ? region(+m.lat, +m.lon, m.cc) : id; };
const hero = async (life, room) => { const s = life.s, a = floor(s.m / 12) + s.m % 12 / 12; room.kid = a < 13; await room.wear(life.body(), tall(a)); };
// walking with a promise; a skipped scene puts the person straight to the goal
const walk = (ui, room, x, z, r) => new Promise((ok, no) => { if (ui.dead) return no(GONE); room.go(x, z, ok, r); if (room.path) room.path.lock = 1; hurry(ui, room); });
const hurry = (ui, room) => { const T = room.path; if (!ui.fast || !T) return; const n = T.X.length - 1; room.p.x = T.X[n]; room.p.z = T.Z[n]; room.p.v = 0; room.path = null; T.done?.(); };
const free = (ui, room) => { ui.fast = false; ui.skip(false); ui.pad(true); room.film = 0; };
// ——— at home. o.things: opens the old window with the things to do at home; without it life.enter('home', 1) is called
export async function home(life, o = {}) {
  const s = life.s, ui = new Ui(life), st = life.st, t = (k, v) => life.t(k, v), out = {}; let room = null;
  try {
    await ui.dark(t('H' + s.home)); life.frame = () => {}; room = life.inn = new Inside(life.W, 'home', s.city, { look: look(life, s.city), life: s, day: st?.day, wet: st?.rainT > 0 }); ui.room = room; await room.build(v => ui.bar(v * .92)); await hero(life, room); ui.bar(1);
    const P = room.plan, me = room.p, b = room.me, D = P.door, T = P.table, Z = P.D / 2, by = w => room.men.find(m => m.who === w), dad = by('father') || room.men[0], mum = by('mother') || room.men[1], door = room.doors[0], say = (who, k, sec) => who && ui.say(who, t(k), sec); let leaving = false, told = 0;
    // first the door from inside, then over the shoulder of the one who came
    Object.assign(me, { x: P.start.x, z: P.start.z, a: PI, v: 0, y: .012 }); b.on = 1; room.film = 1; room.cutC = 1; const eye = [D.x - 1.75, 1.5, Z - 3.05], to = [D.x - .02, 1.02, Z]; let q = 0; room.shot0 = { t: 0, T: 99, f: (u, dt) => { q += dt; return { p: [eye[0] - q * .05, eye[1], eye[2] + q * .02], a: [to[0] + (me.x - to[0]) * .55, to[1], to[2] + (me.z - to[2]) * .4], v: 44 }; } }; ui.run(dt => { hurry(ui, room); room.frame(dt); }); ui.leave = () => { if (!leaving) { leaving = true; ui.fast = true; ui.acts(null); ui.win(''); } }; ui.skip(true); room.frame(.001); ui.light();
    await ui.wait(.55); door.to = 1; await ui.wait(.5); await walk(ui, room, P.inn.x, P.inn.z); door.to = 0; room.shot0 = null; me.a = atan2(T.x - me.x, T.z - me.z); { const up = innerHeight > innerWidth ? .32 : .2; Object.assign(room.c, { a: me.a + PI + .1, ta: me.a + PI + .1, tp: up, p: up, look: 9 }); } room.cutC = 1; room.eyes1 = 9;
    say(b, 'in_salam', 2.6); b.hello(2, .15); await ui.wait(1.5); dad?.hello(2.4); room.men.slice(1).forEach((m, i) => m.hello(2, .35 + i * .3)); say(dad, 'in_reply', 3.2); await ui.wait(2.1); say(mum, 'in_come', 3.4);
    if (!leaving) free(ui, room);
    ui.title('home', t('H' + s.home), t('in_tip')); setTimeout(() => ui.e && ui.title('home', t('H' + s.home)), 9000);
    // the free place of the hero: a tap on it or on the button
    const seat = P.seats[P.me]; room.seatAt = (x, z) => hypot(x - seat.x, z - seat.z) < .55 && !room.on ? P.me : -1; const talk = ['in_eat', 'in_day', 'in_glad', 'in_honest', 'in_tea', 'in_hello2', 'in_help', 'in_rest']; room.onSit = () => { ui.next = 1.1; ui.buzz(10); if (!told) { told = 1; out.sat = true; o.sat?.(); } };
    ui.each = dt => { if (room.on?.ph !== 'on') return; ui.next -= dt; if (ui.next < 0) { const i = ui.line = (ui.line || 0) + 1, who = i % 4 === 0 && room.men[2] || (i % 2 ? mum : dad); say(who, talk[(i - 1) % talk.length], 4); if (who) { who.at0 = 'me'; who.next = 4; } ui.next = 6.5; } };
    ui.tap = (x, y) => { if (room.film || ui.open) return; const h = room.pick(x, y); if (!h) return; if (room.on) { if (hypot(h.x - me.x, h.z - me.z) > 1) room.stand(() => room.go(h.x, h.z)); return; } room.beam(h.x, h.z); room.go(h.x, h.z, () => room.beam(null)); };
    const things = () => { if (o.things) o.things(); else life.enter?.('home', 1); };
    if (!leaving) ui.acts(() => [room.on ? ['stand', t('in_stand'), () => room.stand()] : ['sit', t('in_sit'), () => { room.beam(null); room.sit(P.me); }], ['home', t('in_things'), things], ['door', t('in_out'), () => ui.leave()]]);
    let bye; const gone = new Promise(r => { bye = r; }); ui.leave = () => { if (!leaving) { leaving = true; bye(); } }; if (!leaving) await gone; if (ui.dead) throw GONE;
    // out: up, a word to the family, through the door
    ui.acts(null); ui.pad(false); ui.title('home', ''); ui.skip(true); ui.each = null; room.beam(null); room.film = 1; if (room.on) await new Promise(r => { room.stand(r); if (ui.fast) { room.on = null; room.me.u = 0; r(); } }); say(b, 'in_go', 2.2); room.eyes1 = 9; await walk(ui, room, D.x - .12, Z - 1.12); say(mum || dad, 'in_bye', 2.6); mum?.hello(2.2); dad?.hello(2.2, .3); door.to = 1; await ui.wait(.7); room.path = { ...room.floor.line([[me.x, me.z], [D.x, Z + .2], [D.x, Z + 1]], .2), r: .2, lock: 1 }; hurry(ui, room); await ui.wait(.9); await ui.dark('');
  } catch (e) { if (e !== GONE) console.warn(e); } finally { life.inn = null; if (!ui.dead) room?.leave(); ui.room = null; ui.drop(); }
  return out;
}
export { walk, hurry, free, hero, look, tall, random };
