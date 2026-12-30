// Fleet aC.w: 0 parked, 1 normal traffic, 2..4 signals. Fractions within
// the running-light interval select the occupant without another attribute.
export function occupant(own, occupied, female, live) {
  if (!occupied) return 0;
  if (!own) return 1;
  return live ? 1.375 : female ? 1.25 : 1.125;
}

// Same translation as the fitted S90 interior, including the lowered GT.
export function cabinFrame([bottom, top, , front, width]) {
  return { x:Math.min(1.06,width/.774), y:Math.min(bottom-.99,top-1.36), z:front-1.146 };
}
export function drivingSeat(cab, low) {
  const {x,y,z}=cabinFrame(cab);
  const at=(a,b,c)=>[a*x,Math.max(.235,b+y),c+z];
  return { seat:at(.385,.475,-.06), wheel:at(.385,.84,.555),
    foot:[at(.26,.25,.79),at(.42,.31,.8)], restFoot:at(.535,.27,.74),
    rim:.18, lean:low ? -.34 : -.255, lowRoof:low, eye:at(.385,1.135,.05) };
}

// Shift the baked upper body towards the wheel and away from the headrest.
// Anchor thighs and hands. Both occupants stay in the existing near batch.
export function driverPosture(P, N, i) {
  const y=P.getY(i), z=P.getZ(i);
  if (y<=.52 || z>=.49) return;
  const f=Math.min(1,(y-.52)/.56);
  const lean=f*f*(3-2*f)*Math.min(1,(.49-z)/.31);
  // cabin.glb contains the old backwards head pose. Pivot at the neck
  // with a short blend below the jaw, keeping the shoulder line intact.
  const a=.72*Math.min(1,Math.max(0,(y-.99)/.105));
  const c=Math.cos(a), s=Math.sin(a), h=y-1.055, d=z-.035;
  P.setY(i,1.055+c*h-s*d-.019*lean);
  P.setZ(i,.035+s*h+c*d+.039*lean);
  const ny=N.getY(i), nz=N.getZ(i);
  N.setY(i,c*ny-s*nz);
  N.setZ(i,s*ny+c*nz);
}
