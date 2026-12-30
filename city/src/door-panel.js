// Clip the already shaped driver side in local metres. Both halves use the
// very same edge intersections, including the inner wall of the cabin.
export function opening(gt) {
  return gt ? { hinge:[.854, .8, .87], back:-.51, bottom:.27, top:1.14, belt:.81, slope:1.34, inner:.59 }
    : { hinge:[.948,1,.94], back:-.39, bottom:.413, top:1.67, belt:1.16, slope:.98, inner:.695 };
}

export function splitPanel(g, spec) {
  const {back,bottom,top,belt,slope,inner,hinge:[,,front]} = spec;
  const p = g.attributes.position, index = g.index, n = p.count;
  const planes = [[1,0,0,-inner],[0,1,0,-bottom],[0,-1,0,top],[0,0,1,-back],
    [0,0,-1,front],[0,-slope,-1,front+slope*belt]];
  const extra = [], hull = [], leaf = [];
  const coord = (i,k) => i<n ? p.getComponent(i,k) : extra[i-n][k];
  const fan = (list, poly) => {
    for(let j=2;j<poly.length;j++) list.push(poly[0],poly[j-1],poly[j]);
  };
  for(let j=0;j<(index?.count ?? n);j+=3) {
    const a=index?index.getX(j):j, b=index?index.getX(j+1):j+1, c=index?index.getX(j+2):j+2;
    if(Math.max(p.getX(a),p.getX(b),p.getX(c))<inner ||
       Math.min(p.getZ(a),p.getZ(b),p.getZ(c))>front ||
       Math.max(p.getZ(a),p.getZ(b),p.getZ(c))<back) { hull.push(a,b,c); continue; }
    let poly=[a,b,c];
    for(const [x,y,z,w] of planes) {
      const dist=i=>coord(i,0)*x+coord(i,1)*y+coord(i,2)*z+w;
      const yes=[], no=[];
      let i=poly[poly.length-1], d=dist(i);
      for(const k of poly) {
        const e=dist(k);
        if(d*e<0) {
          const t=d/(d-e), lerp=q=>coord(i,q)*(1-t)+coord(k,q)*t;
          const id=n+extra.length;
          extra.push([lerp(0),lerp(1),lerp(2),i,k,t]);
          yes.push(id); no.push(id);
        }
        if(e>=0) yes.push(k);
        if(e<=0) no.push(k);
        i=k; d=e;
      }
      if(no.length >= 3 && no.some(i=>dist(i)<0)) fan(hull,no);
      poly=yes;
      if(poly.length<3) break;
    }
    fan(leaf,poly);
  }
  // Preserve normalized integer material channels and interpolated normals.
  const attrs={};
  for(const [key,attr] of Object.entries(g.attributes)) {
    const m=attr.itemSize, data=new attr.array.constructor((n+extra.length)*m);
    data.set(attr.array);
    for(let j=0;j<extra.length;j++) {
      const [,,,a,b,t]=extra[j];
      for(let k=0;k<m;k++) data[(n+j)*m+k]=data[a*m+k]*(1-t)+data[b*m+k]*t;
    }
    attrs[key]=new attr.constructor(data,m,attr.normalized);
  }
  return [hull,leaf].map(indices=>{
    const geom=new g.constructor();
    for(const [k,a] of Object.entries(attrs)) geom.setAttribute(k,a);
    geom.setIndex(indices);
    return geom;
  });
}
