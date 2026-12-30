const test=require('node:test');
const assert=require('node:assert/strict');

test('Grand panel distances track sloping margins without touching the hinge or indices',async()=>{
  const {panelEdges}=await import('../city/src/panel-edges.js');
  const u=[0,1,.8,.2,.5], v=[0,0,1,1,.5], I=[0,1,4,1,2,4,2,3,4,3,0,4];
  const original=JSON.stringify([u,v,I]);
  const e=panelEdges(u,v,I);
  assert.equal(e.byteLength,8*u.length);
  assert.deepEqual([...e.slice(16)],[8000,8000,10000,10000]);
  assert.equal(e[0],0);
  assert.equal(e[9],0);
  assert.deepEqual(panelEdges(u.map(x=>-x),v,I).slice(0,2),e.slice(4,6));
  assert.equal(JSON.stringify([u,v,I]),original);
});
test('a flat or isolated scan row cannot darken an entire panel',async()=>{
  const {panelEdges}=await import('../city/src/panel-edges.js');
  const e=panelEdges([0,.6,1],[0,0,0],[0,1,2]);
  assert.deepEqual([...e.slice(4,6)],[60000,60000]);
});
