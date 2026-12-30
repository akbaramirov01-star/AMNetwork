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

test('traffic tail respects each camera, padding, and the last visible vehicle', async () => {
  const { visiblePrefix } = await import('../city/src/visibility.js');
  const mesh = { count: 4, geometry: { boundingSphere: { radius: 2 } },
    matrixWorld: 10, getMatrixAt(i, m) { m.x = [-30, 0, 20, 50][i]; } };
  const matrix = { multiplyMatrices(p, v) { this.eye = p + v; } };
  const clip = { setFromProjectionMatrix(m) { this.eye = m.eye; },
    intersectsSphere(s) { return Math.abs(s.x - this.eye) <= s.radius; } };
  const sphere = { copy(s) { this.radius = s.radius; this.x = 0; return this; },
    applyMatrix4(m) { this.x += m.x ?? m; return this; } };
  const count = eye => visiblePrefix(mesh, { projectionMatrix: 1, matrixWorldInverse: eye - 1 }, clip, matrix, {}, sphere);
  assert.equal(count(13), 2);
  assert.equal(count(60), 4);
  assert.equal(count(27), 3);
  assert.equal(count(-20), 1);
  assert.equal(count(100), 0);
  assert.equal(mesh.count, 4);
  mesh.count = 1;
  assert.equal(count(100), 1);
});
