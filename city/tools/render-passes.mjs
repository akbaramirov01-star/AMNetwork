// Local developer probe, outside the bundle. In a local /city/ test drive:
// const { passes } = await import('/city/tools/render-passes.mjs')
// const s = CITY.life.st; console.table(passes(s, () => s.draw()))
// Wrap one synchronous frame. Include Sheen.frame in the callback to count paint.
export function passes(s, draw) {
  const { info, shadowMap: shadow } = s.r, restore = [], auto = info.autoReset;
  const rows = Object.fromEntries(['main', 'near', 'far', 'mirrors', 'paint', 'puddles']
    .map(k => [k, { calls: 0, triangles: 0 }]));
  let current = 'main', calls = 0, triangles = 0;
  function flush() {
    const r = info.render;
    rows[current].calls += r.calls - calls;
    rows[current].triangles += r.triangles - triangles;
    calls = r.calls; triangles = r.triangles;
  }
  function wrap(obj, key, label) {
    if (!obj?.[key]) return;
    const fn = obj[key], own = Object.hasOwn(obj, key);
    obj[key] = function (...args) {
      const prev = current;
      flush(); current = label || (shadow.far?.pass ? 'far' : 'near');
      try { return fn.apply(this, args); }
      finally { flush(); current = prev; }
    };
    restore.push(() => { if (own) obj[key] = fn; else delete obj[key]; });
  }
  try {
    info.autoReset = false;
    calls = info.render.calls; triangles = info.render.triangles;
    wrap(shadow, shadow.amn ? 'amn' : 'render');
    wrap(s, 'behind', 'mirrors'); wrap(s, 'back', 'mirrors');
    wrap(s.mir, 'frame', 'puddles'); wrap(s.sheen, 'frame', 'paint');
    draw(); flush();
    return rows;
  } finally {
    for (const undo of restore) undo();
    info.autoReset = auto;
  }
}

// In a local test drive: console.table(meshes(s, () => s.draw()).slice(0, 20))
// Only the street camera. Aggregate multi-material groups by object id.
export function meshes(s, draw) {
  const r = s.r, direct = r.renderBufferDirect, byId = new Map();
  r.renderBufferDirect = function (camera, scene, geo, material, obj, group) {
    const before = r.info.render.triangles;
    const result = direct.apply(this, arguments);
    const triangles = r.info.render.triangles - before;
    if (camera === s.cam && triangles > 0) {
      if (!byId.has(obj.id)) byId.set(obj.id, {
        id: obj.id, name: obj.name || material.name || material.map?.image?.src?.split('/').pop() || geo.type,
        instances: obj.count ?? 1, calls: 0, triangles: 0
      });
      const row = byId.get(obj.id);
      row.calls++; row.triangles += triangles;
    }
    return result;
  };
  try { draw(); return [...byId.values()].sort((a, b) => b.triangles - a.triangles); }
  finally { r.renderBufferDirect = direct; }
}
