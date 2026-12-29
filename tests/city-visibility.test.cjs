const test = require('node:test'), assert = require('node:assert/strict');

test('kerbs crossing cell edges retain every triangle and conservative bounds', async () => {
  const { kerbCells } = await import('../city/src/visibility.js');
  const p = [-10, 0, -11, 3, .14, -6, -3, .15, 6, 12, 0, 11];
  const cells = kerbCells(p, [0, 1, 2, 3, 2, 1], 10);
  assert.equal(cells.length, 2);
  assert.deepEqual(cells.flatMap(c => c.indices), [0, 1, 2, 3, 2, 1]);
  for (const c of cells) for (const v of c.indices) for (let i = 0; i < 3; i++)
    assert.ok(c.min[i] <= p[3*v+i] && p[3*v+i] <= c.max[i]);
});
test('traffic bounds refresh after movement and after an empty frame without padding drift', async () => {
  const { boundFleet } = await import('../city/src/visibility.js');
  let x = 1;
  const mesh = { count: 1, computeBoundingSphere() { this.boundingSphere = { x, radius: 3 }; } };
  boundFleet(mesh);
  assert.equal(mesh.frustumCulled, true);
  mesh.count = 0; x = 40; boundFleet(mesh);
  mesh.count = 1; boundFleet(mesh); boundFleet(mesh);
  assert.deepEqual(mesh.boundingSphere, { x: 40, radius: 4 });
});
