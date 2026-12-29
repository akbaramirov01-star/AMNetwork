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
