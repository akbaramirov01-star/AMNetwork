// Four distances in metres to opposite edges of a moving panel. Scan its
// actual projected triangles once so the seam follows both LODs and hinges.
export function panelEdges(u,v,index) {
  const n=u.length, out=new Uint16Array(4*n);
  function scan(x,y,channel) {
    let base=Infinity, end=-Infinity;
    for(const a of y) { base=Math.min(base,a); end=Math.max(end,a); }
    const row=Int32Array.from(y,a=>Math.round((a-base)*500));
    const size=Math.round((end-base)*500)+1;
    const lo=new Float32Array(size).fill(Infinity), hi=new Float32Array(size).fill(-Infinity);
    for(let i=0;i<index.length;i++) {
      const a=index[i], b=index[i%3===2?i-2:i+1];
      const start=row[a], stop=row[b];
      if(start===stop) continue;
      const slope=(x[b]-x[a])/(stop-start);
      for(let r=Math.min(start,stop);r<=Math.max(start,stop);r++) {
        const p=x[a]+(r-start)*slope;
        lo[r]=Math.min(lo[r],p);
        hi[r]=Math.max(hi[r],p);
      }
    }
    for(let i=0;i<n;i++) {
      const r=row[i];
      out[4*i+channel]=encode(x[i]-lo[r]);
      out[4*i+channel+1]=encode(hi[r]-x[i]);
    }
  }
  scan(u,v,0);
  scan(v,u,2);
  return out;
}
const encode=d=>Number.isFinite(d)?Math.round(Math.max(0,Math.min(3,d))*20000):60000;
