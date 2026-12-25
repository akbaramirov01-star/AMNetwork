// the pink scarf of woman20 looked like a bare head from behind: pink cloth becomes deep teal, skin stays
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import sharp from 'sharp';
const f='/home/user/AMNetwork/city/m/p_woman20.glb',io=new NodeIO().registerExtensions(ALL_EXTENSIONS),d=await io.read(f);let n=0;
for(const m of d.getRoot().listMaterials()){const t=m.getBaseColorTexture();if(!t)continue;const {data:p,info:i}=await sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({resolveWithObject:true});for(let q=0;q<p.length;q+=3){const [r,g,b]=[p[q],p[q+1],p[q+2]];const k=Math.min(1,Math.max(0,(r-g-13)/7))*Math.min(1,Math.max(0,(b-g+14)/5))*(r>95?1:0);if(k>0){const l=(.3*r+.59*g+.11*b)/205;p[q]=r+(l*52-r)*k;p[q+1]=g+(l*104-g)*k;p[q+2]=b+(l*112-b)*k;if(k>.5)n++}}
const im=await sharp(p,{raw:{width:i.width,height:i.height,channels:3}}).webp({quality:82}).toBuffer();t.setImage(im).setMimeType('image/webp');console.log(i.width+'x'+i.height,'changed',n)}
await io.write(f,d);
