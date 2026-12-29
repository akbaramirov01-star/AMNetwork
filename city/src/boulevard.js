// Woven pennants on the existing street light instances. Reuse their
// transforms and visibility budget rather than scanning the road twice.
import * as T from 'three';

export function pennants(masts) {
  const canvas = document.createElement('canvas');
  canvas.width = 128; canvas.height = 384;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#00605e'; ctx.fillRect(0,0,128,384);
  ctx.strokeStyle = '#ffda85'; ctx.lineWidth = 5;
  ctx.strokeRect(7,6,114,372);
  for (const cy of [75,192,309]) {
    ctx.save(); ctx.translate(64,cy);
    ctx.fillStyle = cy === 192 ? '#ad3729' : '#14898b';
    ctx.beginPath();
    for (let j=0; j<16; j++) {
      const angle = j*Math.PI/8, radius = j%2 ? 31 : 52;
      ctx.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.rotate(Math.PI/4); ctx.fillStyle='#fff2bc'; ctx.fillRect(-12,-12,24,24); ctx.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const sheet = new T.PlaneGeometry(.87,2.61,4,1);
  sheet.rotateY(Math.PI/2);
  sheet.translate(0,4.9,.49);
  const p = sheet.attributes.position;
  for(let i=0;i<p.count;i++) p.setX(i,.055*Math.sin(7*p.getZ(i)));
  sheet.computeVertexNormals();
  const flags = new T.InstancedMesh(sheet,new T.MeshStandardMaterial({
    map,side:T.DoubleSide,roughness:.91,emissiveMap:map,emissive:0x626262
  }),masts.instanceMatrix.count);
  flags.instanceMatrix = masts.instanceMatrix;
  flags.count = 0; flags.frustumCulled = false; flags.receiveShadow = true;
  masts.add(flags);
  masts.pennants = flags;
}
