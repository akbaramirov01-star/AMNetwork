const test = require('node:test');
const assert = require('node:assert/strict');
const models = () => import('../city/src/dushanbe-cars.js');

test('Dushanbe profiles keep sill, wheelbase, symmetry and a continuous roof', async () => {
  const { panel } = await models();
  for (const coupe of [true,false]) {
    assert.deepEqual(panel([],coupe,.8,.4,1.45),[.8,.4,1.45]);
    for (let z=-2.5;z<2.5;z+=.07) {
      let previous = 0;
      for (let y=.1;y<1.8;y+=.03) {
        const [x,h,t] = panel([],coupe,.79,y,z);
        assert.deepEqual(panel([],coupe,-.79,y,z),[-x,h,t]);
        assert.ok(h > previous);
        assert.ok(panel([],coupe,.79,y,z+.01)[2] > t);
        previous=h;
      }
    }
  }
  assert.ok(panel([],true,0,1.368,0)[1]<1.27);
  assert.ok(panel([],false,0,1.752,0)[1]>1.88);
});

test('fleet reshaping preserves moving wheel vertices and normal lengths', async () => {
  const { reshape, localPaint } = await models();
  const attr = data => ({data,count:data.length,getX:i=>data[i][0],getY:i=>data[i][1],getZ:i=>data[i][2],setXYZ:(i,...v)=>data[i]=v});
  const position=attr([[.8,.75,1.46],[.77,1.1,-1.45]]), normal=attr([[0,1,0],[1,0,0]]);
  reshape({attributes:{position,normal,aWh:attr([[1],[0]])}},true);
  assert.deepEqual(position.data[0],[.8,.75,1.46]);
  assert.deepEqual(normal.data[0],[0,1,0]);
  assert.ok(Math.abs(Math.hypot(...normal.data[1])-1)<1e-6);
  assert.equal(localPaint('byd',.2),null);
  assert.ok(localPaint('gt',0)[1]>.7 && localPaint('gt',.3)[2]>.8);
  assert.ok(localPaint('lsuv',0)[0]>.9 && localPaint('lsuv',.3)[0]<.05);
});

test('local front lighting uses the Fleet material with bounded detail on both LODs', async () => {
  const { visor } = await models();
  for (const coupe of [true,false]) for (const far of [true,false]) {
    const {positions:p,colors:c,indices:id} = visor(coupe,far);
    assert.equal(p.length/3,c.length/4);
    assert.ok(id.length/3 <= (far ? 96 : 160));
    for (let i=0;i<id.length;i+=3) {
      const [a,b,d]=id.slice(i,i+3).map(j=>3*j);
      const cross=(p[b]-p[a])*(p[d+1]-p[a+1])-(p[d]-p[a])*(p[b+1]-p[a+1]);
      assert.ok(cross>0);
    }
    assert.ok(c.some((v,i)=>i%4===3 && v===4));
  }
});

test('four seconds of straight acceleration with local clearance at 30 and 60 Hz', async () => {
  const {car0,drive} = await import('../city/src/drive.js');
  for (const [k,size] of [['gt',[1.81,1.26,4.49]],['lsuv',[1.99,1.89,5.05]]]) {
    const s={ fl:{[k]:{v:{size}}}, season:{wet:0,snow:0}, s:{get:()=>2}, ppl:[],
      push:(x,z)=>[x,z,false], so:{out:(x,z)=>[x,z,false]}, wet:()=>false,near8:()=>[] };
    const runs=[30,60].map(hz=>{
      const o=car0({k,x:0,z:0,h:0,v:0});
      for(let i=0;i<4*hz;i++) drive(s,o,{gas:1,turn:0},1/hz);
      return o;
    });
    assert.ok(runs.every(o=>o.v>14 && Math.abs(o.x)<.01 && !o.shock));
    assert.ok(Math.abs(runs[0].z-runs[1].z)<.3);
  }
});
