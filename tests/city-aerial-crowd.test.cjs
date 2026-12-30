const test = require('node:test');
const assert = require('node:assert/strict');

test('distant crowd is limited to the aerial camera and respects projected pixel height', async () => {
  const { distantCrowd } = await import('../city/src/aerial-crowd.js');
  const position = { x:0, y:1750, z:4300 };
  const s = { aloft:true, cam:{position,fov:46}, p:{x:0,z:0}, r:{domElement:{height:780}} };
  assert.ok(distantCrowd(s));
  position.y=500; position.z=1200;
  assert.ok(distantCrowd(s));
  s.r.domElement.height=1946;
  assert.equal(distantCrowd(s),false);
  position.y=2; position.z=6;
  assert.equal(distantCrowd(s),false);
  assert.equal(distantCrowd({aloft:false}),false);
});
