// Local coachwork for catalogue slots 7 and 8. Use metres in car space,
// +Z forward. All layers, including windows, follow one surface.
const ramp = (a, b, n) => {
  const t = Math.min(1, Math.max(0, (n-a)/(b-a)));
  return t*t*(3-2*t);
};

export function panel(out, coupe, x, y, z) {
  const side = ramp(.32, .83, Math.abs(x)), end = ramp(1.3, 2.24, Math.abs(z));
  if (coupe) {
    const top = ramp(.79, 1.38, y), belt = ramp(.45, .86, y);
    const deck = ramp(1.55, 2.16, -z), nose = ramp(1.23, 2.25, z);
    // Pinched roof, flared rear haunches, swept windscreen and raised lip.
    out[0] = x * (1 + side * (.058 * belt * (1-top) * (1-.5*end) - .034*top));
    out[1] = y - .108*top - .066*nose*belt + .061*deck*belt + .026*side*belt*(1-top);
    out[2] = z - top*(.088 + .092*ramp(.25,-1.38,z))*(1-end);
  } else {
    const top = ramp(1.05,1.75,y), belt = ramp(.77,1.15,y);
    // Upright rear pillars, longer roof, level bonnet and squared shoulders.
    out[0] = x * (1 + side * (.034*belt + .066*top) * (1-.55*end));
    out[1] = y + .135*top + .09*ramp(1.14,2.48,z)*belt;
    out[2] = z + top * (.14*ramp(.1,.95,z) - .28*ramp(-.75,-1.96,z)) * (1-ramp(2,2.52,Math.abs(z)));
  }
  return out;
}

export function reshape(g, coupe) {
  const { position: p, normal: n, aWh } = g.attributes;
  const a = [], b = [], c = [], d = [], step = .001;
  for (let i=0; i<p.count; i++) {
    if (aWh && aWh.getX(i)>0) continue;
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    panel(a,coupe,x,y,z);
    p.setXYZ(i,a[0],a[1],a[2]);
    if (!n) continue;
    // Cofactor of the local Jacobian preserves authored hard edges.
    panel(b,coupe,x+step,y,z);
    panel(c,coupe,x,y+step,z);
    panel(d,coupe,x,y,z+step);
    for (let j=0;j<3;j++) {
      b[j]=(b[j]-a[j])/step;
      c[j]=(c[j]-a[j])/step;
      d[j]=(d[j]-a[j])/step;
    }
    const u=n.getX(i), v=n.getY(i), w=n.getZ(i);
    for (let j=0;j<3;j++) {
      const k=(j+1)%3, l=(j+2)%3;
      a[j]=u*(c[k]*d[l]-c[l]*d[k])+v*(d[k]*b[l]-d[l]*b[k])+w*(b[k]*c[l]-b[l]*c[k]);
    }
    const len=Math.hypot(a[0],a[1],a[2]) || 1;
    n.setXYZ(i,a[0]/len,a[1]/len,a[2]/len);
  }
  g.boundingBox = g.boundingSphere = null;
}

const sport = [[.14,.79,.024],[.018,.19,.83],[.016,.42,.68],[.04,.54,.12]];
const utility = [[.93,.92,.88],[.023,.026,.032],[.84,.88,.92],[.045,.046,.05]];
export function localPaint(k,u) {
  const colors = k === 'gt' ? sport : k === 'lsuv' ? utility : null;
  return colors && colors[Math.floor(u * colors.length)];
}

// Recessed visor with two separate lamp signatures. Build into the car
// mesh once. Roles 4 and 8 reuse Fleet's existing lamps and brightwork.
export function visor(coupe, distant) {
  const positions=[], colors=[], indices=[];
  const stations = coupe ? [0,.17,.32,.46,.59,.7,.775] : [0,.23,.44,.54,.67,.78,.89];
  const point = (x,t,depth) => {
    const y = coupe ? .534 + .155*t + x*x*(.048-.035*t) : .832 + .196*t + .012*x;
    const z = coupe ? 2.191 - .377*x*x - .036*t : 2.548 - 1.12*Math.max(0,x-.34)**2 - (.051+.065*x)*t;
    return [x,y,z+depth];
  };
  const dark=[22,30,38,0], metal=[109,127,137,8], led=[223,249,255,4];
  function strip(from,to,lo,hi,shade,offset=0,inset=offset) {
    const xs=[from,...stations.filter(x=>x>from && x<to),to];
    for (const side of [-1,1]) {
      let prev;
      for (const x of xs) {
        const j=positions.length/3;
        for (const [t,d] of [[lo,offset],[hi,inset]]) {
          const [u,v,w]=point(x,t,d);
          positions.push(side*u,v,w);
          colors.push(...shade);
        }
        if (prev !== undefined) {
          if (side>0) indices.push(prev,j,j+1, prev,j+1,prev+1);
          else indices.push(prev,j+1,j, prev,prev+1,j+1);
        }
        prev=j;
      }
    }
  }
  const edge=stations.at(-1);
  strip(0,edge,0,1,dark);
  strip(0,edge,1,1.015,metal,0,-.09);
  strip(0,edge,-.015,0,dark,-.08,0);
  strip(coupe ? .29 : .48,edge-.025,.69,.85,led,.008);
  if (!distant) {
    strip(0,edge,.92,.98,metal,.004);
    if (coupe) {
      strip(.43,.68,.32,.42,led,.007);
      strip(.015,.29,.46,.5,metal,.006);
    } else {
      for (const x of [.51,.61,.71]) strip(x,x+.063,.25,.5,led,.008);
      strip(.828,.865,.06,.85,led,.01);
    }
  }
  return {positions,colors,indices};
}
