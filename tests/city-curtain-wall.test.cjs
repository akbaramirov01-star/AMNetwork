const test = require('node:test');
const assert = require('node:assert/strict');

test('Dushanbe shop piers stay above signs and within the paired bay budget', async () => {
  const { piers } = await import('../city/src/curtain-wall.js');
  const faces = [], mesh = { quad: (...args) => faces.push(args) };
  piers(mesh,[0,0],[8,0],4.44,16,3,7);
  piers(mesh,[0,0],[106,0],4.44,5,35,7);
  assert.equal(faces.length,0);
  piers(mesh,[0,53],[0,-53],4.44,15.68,35,7);
  assert.equal(faces.length,17*3);
  for (const [a,b,base,top,,,,,layer] of faces) {
    assert.equal(base,4.44);
    assert.equal(top,15.68);
    assert.deepEqual(layer,[7,1,1,3]);
    for (const [x,z] of [a,b]) {
      assert.ok(x >= -.36 && x <= 0);
      assert.ok(Math.abs(z) < 53);
    }
  }
});
