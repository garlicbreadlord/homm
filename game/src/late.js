// Pictures that can wait until the title is on screen (army, Shadow Realm scenery).
//   later(file,cs,wrap)     a texture whose picture comes after go(R): decoded off the main thread, handed to the card one per frame
//   go(R,busy)              after W.ready; busy() true = somebody plays, so leave room between two pictures
import * as THREE from 'three';
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p,Q=[],HELD=globalThis.location?.hash!=='#test'&&!globalThis.__EMBED&&typeof createImageBitmap==='function';
export function later(file,cs,wrap){const f=url('models/'+file+'.webp'),t=HELD?new THREE.Texture():new THREE.TextureLoader().load(f);t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;if(wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;if(HELD)Q.push({t,f});return t;}
async function one(q){try{const r=await fetch(q.f);if(!r.ok)throw 0;const b=await createImageBitmap(await r.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});q.t.flipY=false;q.t.image=b;}catch{const i=await new THREE.ImageLoader().loadAsync(q.f).catch(()=>null);if(i)q.t.image=i;}return q;}
export async function go(R,busy){const L=Q.splice(0),up=[];let n=0;const pull=async()=>{while(L.length)up.push(await one(L.shift()));n++;};for(let i=0;i<4;i++)pull();
  for(;;){await new Promise(r=>setTimeout(r,busy()?120:16));const q=up.shift();if(q){if(q.t.image){q.t.needsUpdate=true;R.initTexture(q.t);}}else if(n===4)return;}}
