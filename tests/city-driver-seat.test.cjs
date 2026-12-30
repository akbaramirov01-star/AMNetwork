const test = require('node:test');
const assert = require('node:assert/strict');
const load = () => import('../city/src/driver-seat.js');

test('own driver overrides plate randomization without setting indicators', async () => {
  const {occupant}=await load();
  for(const female of [true,false]) {
    assert.equal(occupant(true,false,female,true),0);
    assert.equal(occupant(false,true,female,true),1);
    assert.equal(occupant(true,true,female,false),female?1.25:1.125);
    assert.equal(occupant(true,true,female,true),1.375);
  }
});

test('Dushanbe seats follow the fitted cabin and keep both feet ahead of the hips', async () => {
  const {drivingSeat}=await load();
  const gt=drivingSeat([.783,1.197,-1.754,.911,.76],true);
  const suv=drivingSeat([1.229,1.628,-2.333,1.17,1.99*.455],false);
  for (const a of [gt,suv]) {
    assert.equal(a.wheel[0],a.seat[0]);
    for (const foot of [...a.foot,a.restFoot]) {
      assert.ok(foot[2]>a.wheel[2] && foot[1]<a.seat[1]);
    }
    assert.ok(a.foot[0][0]<a.foot[1][0] && a.foot[1][0]<a.restFoot[0]);
  }
  assert.ok(gt.seat[1]+.4<suv.seat[1]);
  assert.ok(gt.lean<suv.lean);
});

test('baked driver head turns forward while hands and feet remain fixed', async () => {
  const {driverPosture}=await load();
  const v=(y,z)=>({y,z,getY(){return this.y},getZ(){return this.z},setY(_,a){this.y=a},setZ(_,a){this.z=a}});
  for (const [y,z] of [[.86,.58],[.27,.85],[1.2,-.08]]) {
    const p=v(y,z),n=v(1,0);
    driverPosture(p,n,0);
    if(y>1) assert.ok(p.z>z && n.z>.6);
    else assert.deepEqual([p.y,p.z],[y,z]);
    assert.ok(Math.abs(Math.hypot(n.y,n.z)-1)<1e-6);
  }
});
