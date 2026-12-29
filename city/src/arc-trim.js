import { rise } from './fastback.js';
// Touring trim for the detailed sedan. Cross sections in metres in body
// space. Each strip follows the panel it is fixed to, including the lid.
import * as T from 'three';

export function arcTrim(car) {
  const dark = new T.MeshStandardMaterial({name:'gloss',color:0x141921,metalness:.58,roughness:.24,side:T.DoubleSide});
  const ruby = new T.MeshStandardMaterial({name:'tailglow',color:0x720410,emissive:0xff0711,roughness:.16,side:T.DoubleSide});
  const ice = new T.MeshStandardMaterial({name:'drl',color:0xcdeaff,emissive:0xcdeaff,roughness:.18,side:T.DoubleSide});
  car.free.push(dark,ruby,ice);
  // Sweep a closed bevelled section along each half. Batch by hinge and finish.
  function batch(parent, mat, build) {
    const xyz=[], idx=[];
    build((path, height, depth) => {
      for (const sign of [-1,1]) {
        const base=xyz.length/3;
        for(const [x,y,z,k=1] of path) {
          for(const [u,v] of [[-1,1],[.6,1],[1,.45],[1,-1],[-1,-1]])
            xyz.push(sign*x,y+rise(x,y,z)+u*height*k/2,z+v*depth/2);
        }
        for (const end of [0,path.length-1]) {
          if (!path[end][0]) continue;
          const a=base+5*end;
          for(let j=1;j<4;j++) idx.push(a,a+j,a+j+1);
        }
        for(let i=0;i<path.length-1;i++) for(let j=0;j<5;j++) {
          const a=base+i*5+j,b=base+i*5+(j+1)%5;
          if(sign>0) idx.push(a,b,b+5,a,b+5,a+5);
          else idx.push(a,b+5,b,a,a+5,b+5);
        }
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setIndex(idx); g.computeVertexNormals();
    g.translate(-parent.position.x,-parent.position.y,-parent.position.z);
    const m=new T.Mesh(g,mat);
    parent.add(m); car.free.push(g);
  }
  const ribbon=[[0,.846,-2.418],[.18,.846,-2.411],[.32,.855,-2.39],[.46,.875,-2.357],[.536,.881,-2.336,.68]];
  const shift=(p,dy,dz)=>p.map(([x,y,z,k])=>[x,y+dy,z+dz,k]);
  batch(car.p.trunk,dark,strip=>{
    strip([[0,1.036,-2.379],[.21,1.03,-2.37],[.38,1.019,-2.337],[.524,.998,-2.292,.28]],.032,.097);
    strip(ribbon,.092,.045);
  });
  batch(car.p.trunk,ruby,strip=>{
    strip(shift(ribbon,.009,-.024),.026,.008);
    strip(shift(ribbon.slice(2),-.023,-.024),.011,.008);
  });
  batch(car.p.body,ruby,strip=>{
    strip([[.554,.881,-2.32],[.63,.88,-2.291],[.72,.866,-2.25],[.79,.848,-2.182],[.84,.813,-2.10,.3]],.036,.018);
  });
  batch(car.p.body,ice,strip=>{
    strip([[.535,.753,2.418,.35],[.605,.765,2.355],[.703,.771,2.283],[.794,.764,2.18],[.844,.759,2.06,.22]],.028,.014);
  });
  batch(car.p.body,dark,strip=>{
    strip([[0,.216,2.501],[.38,.22,2.488],[.56,.222,2.44],[.72,.231,2.361],[.86,.26,2.19,.3]],.048,.112);
    strip([[0,.235,-2.4],[.29,.238,-2.39],[.48,.249,-2.367],[.69,.258,-2.30],[.8,.27,-2.18,.3]],.068,.13);
  });
  return (night,brake)=>{
    ruby.emissiveIntensity=(night > .4 ? .68 : .46)+brake*2.1;
    ice.emissiveIntensity=night>.4?1.65:.78;
  };
}

// One machined cap shared by the four spinning wheel nodes. The recessed
// barrel, rubber, brake discs and stationary calipers remain underneath.
export function turbine(car) {
  const xyz=[], idx=[];
  function section(rows) {
    const base=xyz.length/3;
    for (const [r,a,b,x] of rows) {
      for (const [u,d] of [[a,-.009],[a,0],[(a+b)/2,.003],[b,0],[b,-.009]])
        xyz.push(x+d,r*Math.cos(u),r*Math.sin(u));
    }
    for(let i=1;i<rows.length;i++) for(let j=0;j<4;j++){
      const k=base+(i-1)*5+j;
      idx.push(k,k+5,k+1,k+1,k+5,k+6);
    }
  }
  for(let i=0;i<5;i++){
    const a=i*Math.PI*2/5;
    section([[.027,a-.64,a+.64,.095],[.061,a-.52,a+.52,.105],[.137,a-.09,a+.31,.12]]);
    for(const edge of [-1,1]){
      const b=a+.11+edge*.098,c=a+.23+edge*.225;
      section([[.136,b-.105,b+.105,.12],[.19,b-.06,b+.115,.124],[.264,c-.062,c+.052,.116]]);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setIndex(idx);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({color:0xe2ded6,metalness:.72,roughness:.23,side:T.DoubleSide});
  car.free.push(g,m);
  for(const {q} of car.hub) q.add(new T.Mesh(g,m));
}
