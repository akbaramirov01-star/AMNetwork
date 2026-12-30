// Static indexed kerbs share vertex buffers. Only their triangle lists are
// partitioned, once per district. Include every corner in the culling bounds.
export function kerbCells(p, index, radius) {
  const cells = new Array(16);
  const cell = x => Math.min(3, Math.max(0, Math.floor(2 + x * 2 / radius)));
  for (let i = 0; i < index.length; i += 3) {
    const j = index[i] * 3;
    const id = cell(p[j]) + 4 * cell(p[j + 2]);
    const q = cells[id] ||= { indices: [], min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let k = i; k < i + 3; k++) {
      const v = index[k];
      q.indices.push(v);
      for (let axis = 0; axis < 3; axis++) {
        const x = p[v * 3 + axis];
        if (x < q.min[axis]) q.min[axis] = x;
        if (x > q.max[axis]) q.max[axis] = x;
      }
    }
  }
  return cells.filter(Boolean);
}

// Instance transforms change each frame. Never reuse yesterday's bounding
// sphere, even for glass and shadow proxies sharing the same matrices.
export function boundFleet(mesh) {
  if (!mesh.count) return;
  mesh.computeBoundingSphere();
  mesh.boundingSphere.radius += 1; // steering, suspension and shader displacement
  mesh.frustumCulled = true;
}

// Instance matrices and colour/plate attributes have matching indices.
// Only trim a contiguous invisible tail. Earlier holes must stay in the draw.
export function visiblePrefix(mesh, camera, clip, matrix, instance, sphere) {
  if (mesh.count < 2) return mesh.count;
  matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  clip.setFromProjectionMatrix(matrix);
  const g = mesh.geometry;
  if (!g.boundingSphere) g.computeBoundingSphere();
  let n = mesh.count;
  while (n) {
    mesh.getMatrixAt(n - 1, instance);
    sphere.copy(g.boundingSphere).applyMatrix4(instance);
    sphere.radius += 1; // same allowance as the full batch
    if (clip.intersectsSphere(sphere.applyMatrix4(mesh.matrixWorld))) break;
    n--;
  }
  return n;
}
