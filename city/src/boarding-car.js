import * as T from 'three';
import { Auto, SPEC, swing } from './auto.js';
import { glassMat } from './cars.js';
import { opening, splitPanel } from './door-panel.js';

// Only during a transfer. Driving still uses the original animated Fleet
// wheels, damage, LOD, mirrors and interior camera.
const panels = new WeakMap();
export function boardingCar(scene, o, v) {
  const gt=o.k==='gt', cut=opening(gt), g=new T.Group(), b=new T.Group();
  const pivot=new T.Group(), leaf=new T.Group();
  g.add(b); b.add(pivot); pivot.add(leaf);
  pivot.position.fromArray(cut.hinge);
  leaf.position.copy(pivot.position).negate();
  const door=[{o:pivot,s:-1,a:0,v:0,to:0}];
  let parts=panels.get(v);
  if(!parts) {
    parts=[splitPanel(v.geo,cut), splitPanel(v.glass,cut)];
    panels.set(v,parts);
  }
  const l=o.l, attrs={aB:l.b,aR:l.r||[0,0,0,0],aL:l.l||[0,0,0,0],aC:[o.sp||0,o.st||0,0,0],aN:[l.one?23:(l.n||0)%23]};
  const meshes=[];
  for(const [j,parent] of [b,leaf].entries()) {
    for(const layer of [0,1]) {
      const source=parts[layer][j], geo=new T.BufferGeometry();
      geo.setIndex(source.index);
      for(const [key,val] of Object.entries(source.attributes)) geo.setAttribute(key,val);
      for(const [key,val] of Object.entries(attrs)) {
        const n=key==='aB'?3:key==='aN'?1:4;
        const data=new Float32Array(n); data.set(val.slice(0,n));
        if(n===4 && val.length===3) data[3]=1;
        geo.setAttribute(key,new T.InstancedBufferAttribute(data,n));
      }
      const m=new T.InstancedMesh(geo,layer?glassMat():v.mat,1);
      m.castShadow=m.receiveShadow=!layer;
      if(layer) m.renderOrder=4;
      parent.add(m); meshes.push(m);
    }
  }
  const x=cut.hinge[0], y=cut.belt, h=cut.bottom;
  const liner=new T.MeshStandardMaterial({color:0x222128,roughness:.74});
  const metal=new T.MeshStandardMaterial({color:0xa4a8ab,metalness:.54});
  function trim(parent,m,w,height,d,X,Y,Z) {
    const piece=new T.Mesh(new T.BoxGeometry(w,height,d),m);
    piece.position.set(X,Y,Z); parent.add(piece); meshes.push(piece);
  }
  const length=cut.hinge[2]-cut.back, mid=cut.back+length/2;
  trim(leaf,liner,.085,y-h-.035,length-.04,x-.113,(h+y)/2,mid);
  trim(leaf,liner,.065,.06,.5,x-.18,y-.2,.26);
  trim(leaf,metal,.032,.027,.16,x-.17,y-.105,.52);
  trim(b,liner,x-cut.inner,.055,length,(x+cut.inner)/2,h-.025,mid);
  const out=[x+.026,y-.092,cut.back+.2];
  trim(leaf,metal,.043,.032,.155,...out);
  const S={...SPEC.e,lowRoof:gt,size:v.size,seat:gt?[.36,.377,-.28]:[.41,.68,-.19],
    out,inn:[x-.17,y-.105,.52],lift:gt?-.03:.145};
  scene.add(g);
  return {transfer:true,S,g,b,o,door,sw:0,axis:new T.Vector3(0,.4,-.92).normalize(),rimAt:0,
    p:{steer:{position:new T.Vector3(S.seat[0],S.seat[1]+.34,.42)}},
    at:Auto.prototype.at,handle:Auto.prototype.handle,strap(){},
    place(o,base,dt) {
      g.position.set(o.x,base+(o.hy||0)+(o.gy||0),o.z);
      g.rotation.set(-(o.pi||0)-(o.gp||0),o.h,(o.ro||0)+(o.gr||0),'YXZ');
      swing(door[0],dt);
    },
    drop() {
      g.removeFromParent();
      for(const m of meshes) { m.geometry.dispose(); if(m.isInstancedMesh) m.dispose(); }
      liner.dispose(); metal.dispose();
    }};
}

// Transform only. Fleet continues to render the car and animated wheels.
export function driverAnchor(S) {
  return {S, b:new T.Group(), axis:new T.Vector3(0,.4,-.92).normalize(),
    rimAt:0, p:{steer:{position:new T.Vector3(...S.wheel)}}, at:Auto.prototype.at};
}
