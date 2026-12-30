const test = require('node:test'), assert = require('node:assert/strict');
const load = () => import('../city/src/doorway.js');
test('exit requires a full stop including reverse, sideways motion and yaw', async () => {
  const { parked } = await load();
  const s = { own: { v: 0 }, p: { v: 0 } };
  assert.ok(parked(s));
  for (const [key, v] of [['v', 62/3.6], ['v', -.1], ['vx', .5], ['vz', -.6], ['w', .2]]) {
    assert.equal(parked({ ...s, own: { v: 0, [key]: v } }), false);
  }
  for (const key of ['en','halt','path']) assert.equal(parked({ ...s, [key]: 1 }), false);
});
test('check driver clearance in local coordinates including walls, traffic and water', async () => {
  const { room } = await load();
  const pass = (x,z) => [x,z,false];
  for (const h of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
    const o = { x: 10, z: 7, h }, s = { push:pass, so:{out:pass}, clear:()=>1, wet:()=>false, near8:()=>[{r:o}] };
    assert.ok(room(s,o));
    for (const obstacle of [{ clear:()=>.5 },{ wet:()=>true },{ so:{out:()=>[0,0,true]} },
      { near8:()=>[{ x:o.x+2*Math.cos(h), z:o.z-2*Math.sin(h), h, W:1.8,L:4 }] },
      { push:(x,z)=>[x,z,(x-o.x)*Math.cos(h)-(z-o.z)*Math.sin(h)>1.9] }])
      assert.equal(room({...s,...obstacle},o),false);
  }
});
test('automatic trips brake to rest before exit in either gear at 30/60 Hz', async () => {
  const { stationary, stoppingInput } = await load();
  const { drive, car0 } = await import('../city/src/drive.js');
  for (const gear of [1,-1]) {
    const distances = [];
    for (const hz of [30,60]) {
      const o = car0({ k:'lux', x:0, z:0, h:0, v:gear*5, vz:gear*5, gear });
      const pass = (x,z) => [x,z,false];
      const s = { own:o, p:{v:o.v}, fl:{}, season:{wet:0,snow:0}, s:{get:()=>2},
        ppl:[], push:pass, so:{out:pass}, wet:()=>false, near8:()=>[] };
      for (let i=0; i<7*hz && !stationary(s); i++) {
        drive(s,o,stoppingInput(o),1/hz);
        s.p.v = o.v;
        assert.equal(o.gear < 0, gear < 0);
        assert.ok(o.v*gear >= 0);
      }
      assert.ok(stationary(s));
      distances.push(o.z);
    }
    assert.ok(Math.abs(distances[0]-distances[1]) < .1);
  }
});
test('test drive starts on a clear driver-side approach, stopping short of obstacles', async () => {
  const { approachStart } = await load();
  const pass = (x,z) => [x,z,false];
  const s = { near8:()=>[], push:pass, so:{out:pass}, wet:()=>false };
  const o = { x:0,z:0,h:0 };
  assert.deepEqual(approachStart(s,o),[1.52,-5.5]);
  assert.deepEqual(approachStart({...s,wet:(x,z)=>z<=-3},o),[1.52,-2.75]);
  const car = {x:1.52,z:-5,h:0,W:2,L:4};
  assert.deepEqual(approachStart({...s,near8:()=>[car]},o),[1.52,-2.5]);
  assert.equal(approachStart({...s,wet:()=>true},o),null);
});
test('Moscow approach reaches door on foot without a retry at 30 and 60 Hz', async () => {
  const { approachStart } = await load();
  const { walk } = await import('../city/src/drive.js');
  const o = {x:66.24,z:-280.325,h:.85138,W:1.891,L:4.996};
  const pass = (x,z) => [x,z,false];
  const s = {near8:()=>[o,{x:60.68,z:-282.93,h:0,W:1.827,L:4.77}],push:pass,so:{out:pass},wet:()=>false,floor:()=>0};
  for (const hz of [30,60]) {
    const [x,z] = approachStart(s,o);
    const p = s.p = {x,z,a:o.h,v:0,y:0};
    const distance = () => Math.hypot(p.x-66.865,p.z+281.798);
    for (let i=0;i<3*hz && distance()>=.3;i++)
      walk(s,Math.min(2.8,.8+distance()),o.h,1/hz);
    assert.ok(distance()<.3);
  }
});

test('exit keeps the sill pose then steps back 35 cm at 30 and 60 Hz', () => {
  const src = require('node:fs').readFileSync(require.resolve('../city/src/rider.js'), 'utf8');
  const pose = Function('const {min,max}=Math, ' + src.slice(src.indexOf('soft = u'), src.indexOf('// fingers')) +
    src.slice(src.indexOf('const track ='), src.indexOf('const END =')) +
    'return (b,out)=>track(out ? EXIT_ROOT : IN.root,b)')();
  for (const hz of [30,60]) {
    let prev = pose(3.15,true), distance = 0;
    for (let i=1; i<=hz*3; i++) {
      const b = 3.15 - Math.min(2, Math.max(0,i*1.12/hz-.95));
      const p = pose(b,true);
      if (b>=1.6) assert.deepEqual(p,pose(b,false));
      else {
        const d = Math.hypot(p[0]-prev[0],p[1]-prev[1]);
        assert.ok(d < 1.4/hz);
        distance += d;
      }
      prev = p;
    }
    assert.ok(distance > .34 && distance < .36);
  }
});

test('rental clearance excludes only the selected parking record before charging', async () => {
  const { rentalRoom } = await load();
  const p=[0,0,0,'gt'], pass=(x,z)=>[x,z,false];
  const cars=[{x:0,z:0,h:0,W:2,L:5,r:p}];
  const s={push:pass,so:{out:pass},clear:()=>1,wet:()=>false,near8:()=>cars};
  assert.ok(rentalRoom(s,p));
  cars.push({x:2,z:0,h:0,W:2,L:5,r:p.slice()});
  assert.equal(rentalRoom(s,p),false);
});

test('Dushanbe SUV exit becomes available after passing traffic clears at 30 and 60 Hz', async () => {
  const {room,parked}=await load();
  for (const hz of [30,60]) {
    const own={x:-18.35,z:-110,h:Math.PI,v:0};
    const car={x:-20.807,z:-110.16,h:Math.PI,W:1.9,L:4.8,r:{}};
    const s={own,p:{v:0},near8:()=>[car],push:(x,z)=>[x,z,false],
      so:{out:(x,z)=>[x,z,false]},wet:()=>false,clear:()=>1};
    assert.ok(parked(s));
    assert.equal(room(s,own),false);
    for(let i=0;i<5*hz;i++) car.z-=7.488/hz;
    assert.ok(parked(s)&&room(s,own));
    s.clear=()=>.5;
    assert.equal(room(s,own),false);
  }
});
