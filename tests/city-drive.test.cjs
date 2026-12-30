// The driving model of the game: engine, gears, brakes, tyres, steering wheel. An endless flat road without other people unless a test puts them there.
const test = require('node:test'), assert = require('node:assert'), path = require('path'), { pathToFileURL } = require('url');
const load = () => import(pathToFileURL(path.join(__dirname, '../city/src/drive.js')).href);
const road = (o = {}) => ({ fl: {}, season: { wet: 0, snow: 0 }, s: { get: () => 2 }, ppl: [], push: (x, z) => [x, z, false], so: { out: (x, z) => [x, z, false] }, wet: () => false, near8: () => [], ...o });
const drive = async () => { const D = await load(); return (o, In, T, end, S = road(), dt = 1 / 60) => { for (let t = 0; t < T; t += dt) { D.drive(S, o, typeof In === 'function' ? In(t, o) : In, dt); assert.ok(Number.isFinite(o.x + o.z + o.h + o.v + o.sw + o.rpm), 'numbers stay numbers'); if (end && end(o, t)) return t; } return T; }; };
const car = async k => (await load()).car0({ k, x: 0, z: 0, h: 0, v: 0 }), KINDS = ['lux', 'sedan', 'hatch', 'suv', 'offroad', 'van', 'gt', 'ev', 'evsuv', 'mpv'];
test('every car pulls away, changes its gears and stops like a real one', async () => {
  const go = await drive(); for (const k of KINDS) { const o = await car(k), g = new Set(), t = go && go(o, { gas: 1, turn: 0 }, 40, q => { g.add(q.gear); return q.v > 27.78; }); assert.ok(t > 4.5 && t < 15, k + ' needs ' + t.toFixed(1) + ' s to 100'); if (!/^ev/.test(k)) assert.ok(g.size > 1, k + ' has gears'); assert.ok(o.rpm > 500 && o.rpm < 17000); const z = o.z; go(o, { gas: -1, turn: 0 }, 20, q => q.v < .05); assert.ok(o.z - z > 34 && o.z - z < 60, k + ' brakes in ' + (o.z - z).toFixed(0) + ' m'); assert.ok(Math.abs(o.x) < .2, k + ' stays straight'); }
});
test('nobody drives like a rocket: the top speed is limited', async () => { const go = await drive(); for (const k of ['lux', 'gt', 'ev']) { const o = await car(k); go(o, { gas: 1, turn: 0 }, 80); assert.ok(o.v * 3.6 > 110 && o.v * 3.6 < 165, k + ' ' + (o.v * 3.6).toFixed(0)); } });
test('the steering wheel turns more than a full round, moves the front wheels and comes back by itself', async () => {
  const go = await drive(), o = await car('lux'); go(o, (t, q) => ({ gas: q.v < 2.2 ? .25 : 0, turn: 1 }), 5); assert.ok(o.sw > 6.5, 'to the lock when parking: ' + o.sw.toFixed(1)); const r = o.v / o.w; assert.ok(r > 3.4 && r < 6, 'turning circle ' + r.toFixed(1)); assert.ok(o.h !== 0);
  const p = await car('lux'); go(p, { gas: 1, turn: 0 }, 5); go(p, { gas: .2, turn: 1 }, 1); assert.ok(p.sw > .5 && p.sw < 4, 'at speed the hands stay calm'); const t = go(p, { gas: .2, turn: 0 }, 5, q => Math.abs(q.sw) < .06); assert.ok(t < 1.5, 'straight again after ' + t.toFixed(1));
  const q = await car('lux'); q.v = 0; go(q, { gas: .3, turn: 0, sw: 2 }, 1); assert.ok(Math.abs(q.sw - 2) < .05, 'the finger holds the wheel where it is'); assert.ok(q.h > 0, 'left is left');
});
test('backwards, on ice and with very few pictures a second it still behaves', async () => {
  const go = await drive(), o = await car('lux'); go(o, { gas: -1, turn: 0 }, 3); assert.equal(o.gear, -1); assert.ok(o.v < -2 && o.v > -10); go(o, { gas: 1, turn: 0 }, 3); assert.ok(o.gear > 0 && o.v > 2, 'forwards again');
  const dist = async S => { const c = await car('lux'); go(c, { gas: 1, turn: 0 }, 20, q => q.v > 20, S); const z = c.z; go(c, { gas: -1, turn: 0 }, 30, q => q.v < .05, S); return c.z - z; }, dry = await dist(road()), wet = await dist(road({ season: { wet: 1, snow: 0 } })), snow = await dist(road({ season: { wet: 0, snow: 1 } })); assert.ok(dry < wet && wet < snow, [dry, wet, snow].map(v => v.toFixed(0)).join(' < '));
  const s = await car('lux'); go(s, { gas: 1, turn: .4 }, 10, null, road(), .1); assert.ok(s.v > 1 && s.v < 40);
});
test('the car stops by itself in front of a person, whatever the foot does', async () => { const go = await drive(); for (const [k, z, wet] of [['lux', 60, 0], ['lux', 900, 0], ['gt', 1200, 0], ['van', 700, 1], ['lux', 900, 1]]) { const S = road({ ppl: [{ x: 0, z, dead: 0 }], season: { wet, snow: 0 } }), o = await car(k); go(o, { gas: 1, turn: 0 }, 60, null, S); assert.ok(o.z + 2.4 < z, k + ' stands at ' + (z - o.z - 2.4).toFixed(1) + ' m'); assert.ok(z - o.z < 9, 'and not far away'); assert.ok(Math.abs(o.v) < .4); } });
test('a finger anywhere on the brake stops the car, the gas starts gently', () => { const src = require('fs').readFileSync(require('path').join(__dirname, '../city/src/controls.js'), 'utf8'), f = new Function('max', 'min', 'return ' + src.match(/export const pedal = (.*);/)[1])(Math.max, Math.min); assert.ok(f(0, true) >= .7); assert.equal(f(.5, true), 1); assert.equal(f(1, true), 1); assert.ok(f(0, false) < .45); assert.equal(f(1, false), 1); });
test('after braking to a stop the car stays, and gas sets it free', async () => { const go = await drive(), o = await car('lux'); go(o, { gas: 1, turn: 0 }, 3); go(o, { gas: -1, turn: 0 }, 10, q => q.v < .05); const z = o.z; go(o, { gas: 0, turn: 0 }, 5); assert.ok(Math.abs(o.z - z) < .3, 'moved ' + (o.z - z).toFixed(2)); go(o, { gas: .5, turn: 0 }, 2); assert.ok(o.v > 1); });

test('Berlin test drive clears mapped trunks for four seconds at 30 and 60 Hz', async () => {
  const { testDriveAnchor } = await import('../city/src/doorway.js');
  assert.deepEqual(testDriveAnchor('moscow'), [169,-42]);
  assert.deepEqual(testDriveAnchor('dushanbe'), [-22,-200]);
  const { t } = require('../city/data/berlin.json');
  const trees = [];
  for (let i=0,x=0,z=0;i<t.length;i+=2) {
    x += t[i]; z += t[i+1];
    if (Math.hypot(x/10,z/10+180)<110) trees.push([x/10,z/10]);
  }
  const S = road({so:{out(x,z,r) {
    for (const [a,b] of trees) {
      const d = Math.hypot(x-a,z-b);
      if (d < r+.18) return [a+(x-a)*(r+.18)/d,b+(z-b)*(r+.18)/d,true];
    }
    return [x,z,false];
  }}});
  const go = await drive();
  // Measured outer lane centres returned by Street.valet for the two anchors.
  const lanes = {'-22,-200':[-4.538,-237.905,.68546], '55,-125':[55.122,-124.712,-.82795]};
  for (const hz of [30,60]) {
    for (const city of ['old-anchor','berlin']) {
      const [x,z,h] = lanes[testDriveAnchor(city).join()];
      const o = Object.assign(await car('grand'), {x,z,h});
      const time = go(o,{gas:1,turn:0},4,q=>q.shock>0,S,1/hz);
      if (city === 'berlin') assert.equal(time,4);
      else assert.ok(time < 2); // old anchor on Berlin map reproduces impact
    }
  }
});

for (const hz of [30, 60]) {
  test('reverse yields to a pedestrian and can drive away at '+hz, async () => {
    const go = await drive(), o = await car('lux'), S = road({ppl:[{x:0,z:-12}]});
    go(o,{gas:-1,turn:0},5,null,S,1/hz);
    assert.ok(o.z < -3 && o.z > -9.4 && Math.abs(o.v)<.1, JSON.stringify([o.z,o.v]));
    const z=o.z;
    go(o,{gas:1,turn:0},1,null,S,1/hz);
    assert.ok(o.z>z+.2);
  });
  test('side impact above 60 km/h cannot slide into water at '+hz, async () => {
    const go=await drive(), o=await car('gt');
    o.vx=8; o.vz=21;
    go(o,{gas:0,turn:0},.6,null,road({wet:(x,z)=>x>2}),1/hz);
    assert.ok(o.x<=1.06, String(o.x));
    const p=await car('gt'); p.vx=8; p.vz=21;
    go(p,{gas:0,turn:0},.6,null,road({wet:(x,z)=>x>2 && Math.abs(z)>25}),1/hz);
    assert.ok(p.x>2);
  });
}

test('signs clear both streets at a junction and retain a usable pavement',async()=>{
  const {roadsideSigns,Solids}=await import('../city/src/phys.js');
  const S={indoors:x=>x>9,wet:(x,z)=>z>9,
    s:{over:(x,z,ignore,pad)=>Math.min(Math.abs(x),Math.abs(z)) < 4+pad}};
  const signs=roadsideSigns(S,[[5,0],[4.03,6],[5,5],[5,10],[11,5]]);
  assert.deepEqual(signs,[[5,5]]);
  const so=new Solids();
  so.add(...signs[0],.06,2.8);
  assert.ok(so.out(5.1,5,.3)[2]);
  assert.ok(!so.out(5.6,5,.3)[2]);
  for(const hz of [30,60]){
    const go=await drive(), o=await car('lux');
    Object.assign(o,{x:5,z:-4,vz:23,v:23});
    go(o,{gas:0,turn:0},.6,null,road({so}),1/hz);
    assert.ok(o.z<3 && o.z>0);
  }
});
