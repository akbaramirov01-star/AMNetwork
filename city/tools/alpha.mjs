// leaves: keep some alpha under the empty pixels, otherwise browsers lose their colour (premultiplied upload) and edges turn white.
// Run once after tex.mjs / plants.mjs: marks the texture in info.json with k:1.
import sharp from 'sharp'; import fs from 'fs'; const O='/home/user/AMNetwork/city/tex/f/',inf=JSON.parse(fs.readFileSync(O+'info.json'));
for(const n of ['chinar','poplar','linden','palm','rain','cypress','bush','spruce','rose','flower']){const k='t_'+n;if(inf[k].k)continue;const {data:d,info:i}=await sharp(O+k+'.webp').ensureAlpha().raw().toBuffer({resolveWithObject:true}),W=i.width,H=i.height,o=Buffer.from(d);
// one pixel less at the edge, colour of the edge taken from the leaf itself
const A=(x,y)=>x<0||y<0||x>=W||y>=H?0:d[(y*W+x)*4+3];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const q=(y*W+x)*4,a=d[q+3];const m=Math.min(a,(A(x-1,y)+A(x+1,y)+A(x,y-1)+A(x,y+1)+a*2)/6);if(a<250){let r=0,g=0,b=0,s=0;for(let j=-3;j<=3;j++)for(let z=-3;z<=3;z++){const X=x+z,Y=y+j;if(X<0||Y<0||X>=W||Y>=H)continue;const p=(Y*W+X)*4,w=d[p+3]>235?1:0;if(w){r+=d[p];g+=d[p+1];b+=d[p+2];s++}}if(s){o[q]=r/s;o[q+1]=g/s;o[q+2]=b/s}}o[q+3]=Math.round(40+Math.max(0,(m-28)/227)*215)}
await sharp(o,{raw:{width:W,height:H,channels:4}}).webp({quality:78,alphaQuality:84,exact:true,effort:5}).toFile(O+k+'.webp');inf[k].k=1;console.log(k,W+'x'+H,fs.statSync(O+k+'.webp').size>>10)}
fs.writeFileSync(O+'info.json',JSON.stringify(inf));
