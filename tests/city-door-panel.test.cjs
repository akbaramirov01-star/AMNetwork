const test = require('node:test');
const assert = require('node:assert/strict');
class Attr {
  constructor(array,itemSize) { Object.assign(this,{array,itemSize,count:array.length/itemSize}); }
  getComponent(i,k) { return this.array[this.itemSize*i+k]; }
  getX(i) { return this.getComponent(i,0); }
  getZ(i) { return this.getComponent(i,2); }
}
class Geometry {
  attributes={};
  setAttribute(k,v) { this.attributes[k]=v; }
  setIndex(v) { this.index=new Attr(v,1); }
}
function area(g) {
  const p=g.attributes.position, ix=g.index.array;
  let sum=0;
  for(let i=0;i<ix.length;i+=3) {
    const [a,b,c]=ix.slice(i,i+3), y=j=>p.getComponent(j,1), z=j=>p.getZ(j);
    sum+=Math.abs((y(b)-y(a))*(z(c)-z(a))-(z(b)-z(a))*(y(c)-y(a)))/2;
  }
  return sum;
}
for(const gt of [true,false]) test((gt?'GT':'SUV')+' cuts through both cabin and glass while keeping sill, roof and far side',async()=>{
  const {opening,splitPanel}=await import('../city/src/door-panel.js');
  const s=opening(gt);
  const expected=(s.top-s.bottom)*(s.hinge[2]-s.back)-s.slope*(s.top-s.belt)**2/2;
  for(const x of [s.hinge[0],s.inner+.01,-.8]) {
    const g=new Geometry();
    g.setAttribute('position',new Attr(new Float32Array([x,0,-1,x,2,-1,x,2,2,x,0,2]),3));
    g.setIndex([0,1,2,0,2,3]);
    const [wall,door]=splitPanel(g,s);
    assert.ok(Math.abs(area(door)-(x>0?expected:0))<1e-5);
    assert.ok(Math.abs(area(wall)+area(door)-6)<1e-5);
    assert.equal(area(g),6);
  }
});
