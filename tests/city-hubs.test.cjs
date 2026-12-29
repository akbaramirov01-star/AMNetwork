const test = require('node:test'), assert = require('node:assert/strict');
test('hub arcs: mirrored turns, stationary steer, reverse and suspension at 30/60 Hz', async () => {
  const {rollHubs} = await import('../city/src/vehicle-contact.js');
  const spec = {zf:1.4,zr:-1.4,x:.8,r:.34};
  const run = (sign,hz) => {
    const hubs = Array.from({length:4},()=>({h:{rotation:{},position:{}},q:{rotation:{x:0}}}));
    const spin = () => hubs.map(b=>b.q.rotation.x);
    const go = d => rollHubs(hubs,spec,sign*.4,d,[.04,0,0,-.02]);
    for(let i=0;i<hz;i++) go(6/hz);
    const a = spin(), inner = sign===1 ? 0 : 1, outer = 1-inner;
    assert.ok(a[outer]>a[inner] && a[outer+2]>a[inner+2]);
    assert.ok(a[inner]>a[inner+2]);
    assert.ok(Math.abs(hubs[inner].h.rotation.y)>Math.abs(hubs[outer].h.rotation.y));
    assert.equal(hubs[2].h.rotation.y,0);
    assert.equal(hubs[0].h.position.y,spec.r+.04);
    rollHubs(hubs,spec,0,0);
    assert.deepEqual(spin(),a);
    assert.equal(hubs[0].h.position.y,spec.r);
    for(let i=0;i<hz;i++) go(-6/hz);
    assert.ok(spin().every(x=>Math.abs(x)<1e-9));
    return a;
  };
  const l=run(1,30),r=run(-1,60);
  l.forEach((x,i)=>assert.ok(Math.abs(x-r[i^1])<1e-9));
});
