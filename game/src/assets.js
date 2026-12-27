// Loads textures into two 2D arrays (colour, normal+roughness) and the baked world maps.
import {mapFile,SPEC} from './maps/index.js';
const SWAP=SPEC?.swap||{}; // a map may put a texture of its own in the place of a layer it does not use
import * as THREE from 'three';
import {LAYERS} from './texlist.js';
import {loadBytes,heights,ground} from './blob.js';

const have=new Set(__FILES__); // filled in by tools/build.mjs
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p;
// One canvas for everything: iOS counts every canvas against a small limit, and is slow to give them back
let cv=null,cg=null;const cut=(im,w,h)=>{if(!cv){cv=document.createElement('canvas');cg=cv.getContext('2d',{willReadFrequently:true});}cv.width=w;cv.height=h;cg.drawImage(im,0,0,w,h);const d=cg.getImageData(0,0,w,h);cv.width=cv.height=1;return d;};
async function open(b){try{return await createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none'});}catch{ // old browsers know no options
    const i=new Image();i.src=URL.createObjectURL(b);await i.decode();URL.revokeObjectURL(i.src);return i;}}
export async function pixels(path,w,h){const r=await fetch(url(path));if(!r.ok)throw new Error(`could not load ${path} (${r.status})`);const im=await open(await r.blob()),d=cut(im,w||im.width,h||im.height);im.close?.();return d;}
const LEAF=['birch','blossom','box','bush','corn','elm','elm_spray','fern','hosta','hydr','ivy','maple','maple_spray','mophead','oak','oak_spray','pine','plum','reed','sprig','spruce','weeds'],W5=5;let sheet=null; // order of tools/bake_low.py
export const small=p=>have.has(p);
function tile(d,i,cols,S,out,at){const W=d.width,x=i%cols*S,y=(i/cols|0)*S;for(let r=0;r<S;r++){const o=((y+r)*W+x)*4;out.set(d.data.subarray(o,o+S*4),at+r*S*4);}}
// Placeholder used only while a texture file is missing.
const FB={grass:[62,74,34],forest:[70,56,38],dirt:[92,74,54],gravel:[118,112,104],asphalt:[62,62,64],bark:[92,78,64],rock:[118,116,110],moss:[70,86,40],rust:[120,70,44],broken:[170,130,86],books:[120,70,60],rug:[120,60,50],cardboard:[160,124,84],tile_c:[180,180,176]};
function fallback(n,S){const k=Object.keys(FB).find(k=>n.startsWith(k)),b=k?FB[k]:[186,186,186],c=new Uint8Array(S*S*4),m=new Uint8Array(S*S*4);let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=0;i<S*S;i++){const v=.85+.3*r();for(let q=0;q<3;q++)c[i*4+q]=Math.min(255,b[q]*v);c[i*4+3]=255;m[i*4]=120+r()*16;m[i*4+1]=120+r()*16;m[i*4+2]=200;m[i*4+3]=255;}return[c,m];}
export async function loadArrays(R,S,prog){
  const n=LAYERS.length,C=new Uint8Array(S*S*4*n),N=new Uint8Array(S*S*4*n);let done=0,missing=[];
  if(S===256&&have.has('tex/lo_c0.webp')){ // phones: 16 small textures to a picture
    const m=Math.ceil(n/16);for(let s=0;s<m;s++)for(const[k,D]of[['c',C],['n',N]]){const d=await pixels(`tex/lo_${k}${s}.webp`);for(let i=s*16;i<Math.min(n,s*16+16);i++)tile(d,i-s*16,4,S,D,i*S*S*4);prog(++done/m/2);}
    for(const k in SWAP){const i=LAYERS.findIndex(l=>l.n===k);if(i>=0&&have.has(`tex/${SWAP[k]}_c.webp`)){C.set((await pixels(`tex/${SWAP[k]}_c.webp`,S,S)).data,i*S*S*4);N.set((await pixels(`tex/${SWAP[k]}_n.webp`,S,S)).data,i*S*S*4);}}
    sheet=pixels('tex/lo_leaf.webp');sheet.catch(()=>{});
  }else
  await Promise.all(Array.from({length:4},async(_,w)=>{for(let i=w;i<n;i+=4){const nm=SWAP[LAYERS[i].n]||LAYERS[i].n,pc=`tex/${nm}_c.webp`,pn=`tex/${nm}_n.webp`;let a,b;
    if(have.has(pc)&&have.has(pn)){[a,b]=[(await pixels(pc,S,S)).data,(await pixels(pn,S,S)).data];}else{missing.push(nm);[a,b]=fallback(nm,S);}
    C.set(a,i*S*S*4);N.set(b,i*S*S*4);prog(++done/n);}}));
  const mk=(d,cs)=>{const t=new THREE.DataArrayTexture(d,S,S,n);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.colorSpace=cs;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null;t.onUpdate=null;};return t;};
  return{tC:mk(C,THREE.SRGBColorSpace),tN:mk(N,THREE.NoColorSpace),missing};
}
export async function loadLeaf(name,R){
  const p=`tex/leaf_${name}.webp`;let im;
  const q=sheet&&LEAF.indexOf(name);if(q>=0&&sheet){const d=await sheet,o=new Uint8ClampedArray(256*256*4);tile(d,q,W5,256,o,0);im={data:o,width:256,height:256};}
  else if(have.has(p))im=await pixels(p);
  else{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');let s=3;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<260;i++){g.fillStyle=`rgb(${50+r()*40},${70+r()*50},${28+r()*20})`;g.beginPath();g.ellipse(128+(r()-.5)*200,128+(r()-.5)*200,16,6,r()*6.3,0,7);g.fill();}im=g.getImageData(0,0,256,256);}
  const t=new THREE.DataTexture(new Uint8Array(im.data.buffer),im.width,im.height);t.flipY=true;const W=im.width*4,d=t.image.data,row=new Uint8Array(W);for(let y=0;y<im.height>>1;y++){const a=y*W,b=(im.height-1-y)*W;row.set(d.subarray(a,a+W));d.copyWithin(a,b,b+W);d.set(row,b);}t.flipY=false;
  t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
export async function loadWorld(){
  const[{n,H},g]=await Promise.all([loadBytes(mapFile('world_h.png')).then(heights),loadBytes(mapFile('world_g.png')).then(ground)]);
  // dirt, gravel, forest floor, grass. The processor keeps a copy at half the size, for footsteps and tyres.
  const t=new THREE.DataTexture(g.d,g.n,g.n);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null;t.onUpdate=null;};
  const m=g.n>>1,A=new Uint8Array(m*m*4);for(let z=0,o=0;z<m;z++)for(let x=0;x<m;x++)for(let c=0;c<4;c++)A[o++]=g.d[(z*2*g.n+x*2)*4+c];
  const hf=new Uint16Array(n*n);for(let i=0;i<n*n;i++)hf[i]=THREE.DataUtils.toHalfFloat(H[i]);const th=new THREE.DataTexture(hf,n,n,THREE.RedFormat,THREE.HalfFloatType);th.minFilter=th.magFilter=THREE.LinearFilter;th.needsUpdate=true;th.onUpdate=()=>{th.image.data=null;th.onUpdate=null;};
  return{n,H,tH:th,tA:t,A:{width:m,height:m,data:A}};
}
