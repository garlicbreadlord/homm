// Pictures, unpacked off the main thread and handed to the graphics card one at a time, so that none of them ever stops the game.
// A picture that arrives in the middle of play the plain way is unpacked and handed over in the frame that first shows it: up to 200 ms.
//   soon(path,cs,done)      a texture whose picture is fetched right away; done() once it is on the card
//   host(R,busy)            before the first of them; all() waits for every picture asked for so far
// Pictures that can wait until the title is on screen (army, Shadow Realm scenery):
//   later(file,cs,wrap)     a texture whose picture comes after go(R): decoded off the main thread, handed to the card one per frame
//   go(R,busy)              after W.ready; busy() true = somebody plays, so leave room between two pictures
//   picture(path)           a texture as a promise, ready to be handed over
// Big colour and normal pictures arrive compressed (tools/ktx.mjs, list in __KTX__) and stay so on the graphics card. Callers still name the
// .webp. three.js's KTX2Loader unpacks them in workers; its decoder comes from basis.png, since a page on claude.ai may not fetch blob: or data: addresses.
import * as THREE from 'three';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {loadBytes} from './blob.js';
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p,Q=[],HELD=(globalThis.location?.hash!=='#test'||globalThis.__WARM)&&!globalThis.__EMBED&&typeof createImageBitmap==='function';
// Small pictures come in one file (tools/build.mjs). Before the first of them is asked for: they answer to their old names from then on
const IN=new Map(); // compressed ones among them
export async function smalls(){const b=await loadBytes('smalls.png'),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),E=globalThis.__EMBED||={};let o=4+n;for(const[f,l]of JSON.parse(new TextDecoder().decode(b.subarray(4,o)))){let s='';const d=b.subarray(o,o+=l);if(f.endsWith('.ktx2')){IN.set(f,d);continue;}for(let i=0;i<l;i+=8192)s+=String.fromCharCode(...d.subarray(i,i+8192));E[f]='data:image/webp;base64,'+btoa(s);}}
const KT=new Set(typeof __KTX__==='undefined'?[]:__KTX__);let KL=null,known;const card=new Promise(r=>{known=r;});
async function decoder(){const R=await card,b=await loadBytes('basis.png'),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),js=new TextDecoder().decode(b.subarray(4,4+n)),wasm=b.slice(4+n).buffer,K=new KTX2Loader();
  K.detectSupport(R);const c=K.workerConfig;if(c.dxtSupported)c.bptcSupported=c.etc1Supported=c.etc2Supported=c.astcSupported=false; // half a byte a pixel where the card has it
  const f=KTX2Loader.BasisWorker.toString(),src=URL.createObjectURL(new Blob([['EngineFormat','EngineType','TranscoderFormat','BasisFormat'].map(k=>`let _${k}=${JSON.stringify(KTX2Loader[k])};`).join('\n')+'\n'+js+'\n'+f.slice(f.indexOf('{')+1,f.lastIndexOf('}'))],{type:'text/javascript'}));
  K.workerPool.setWorkerCreator(()=>{const w=new Worker(src),transcoderBinary=wasm.slice(0);w.postMessage({type:'init',config:c,transcoderBinary},[transcoderBinary]);return w;});K.setWorkerLimit(3);K.transcoderPending=Promise.resolve();return K;}
async function packed(t,path){if(globalThis.__LITE){t.image={data:new Uint8Array(4).fill(128),width:1,height:1};t.isDataTexture=true;return t;} // a test that needs no picture
  const[K,b]=await Promise.all([KL||=decoder(),IN.get(path.replace('.webp','.ktx2'))||loadBytes(path.replace('.webp','.png'))]),read=b=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('the decoder does not answer')),60000);K.parse(b.slice().buffer,x=>{clearTimeout(t);ok(x);},e=>{clearTimeout(t);no(e);});});let x;
  if(b[0]===72&&b[1]===65){const n=new DataView(b.buffer,b.byteOffset).getUint32(4,true),[p,q]=await Promise.all([read(b.subarray(8,8+n)),read(b.subarray(8+n))]);x=p;x.image={width:p.image.width,height:p.image.height*2}; // a very big one, in two halves
    x.mipmaps=p.mipmaps.filter(m=>m.height>=4).map((m,i)=>{const o=new Uint8Array(m.data.length*2);o.set(m.data);o.set(q.mipmaps[i].data,m.data.length);return{data:o,width:m.width,height:m.height*2};});}
  else x=await read(b);
  t.isCompressedTexture=true;t.image=x.image;t.mipmaps=x.mipmaps;t.format=x.format;t.type=x.type;t.minFilter=x.minFilter;t.generateMipmaps=false;t.flipY=false;return t;}
const blob=async f=>{if(f.startsWith('data:'))return new Blob([Uint8Array.from(atob(f.slice(f.indexOf(',')+1)),c=>c.charCodeAt(0))],{type:'image/webp'});const r=await fetch(f);if(!r.ok)throw 0;return r.blob();}; // a page may forbid fetching data: addresses
export function later(file,cs,wrap){const p='models/'+file+'.webp',f=url(p),kt=KT.has(p)&&f===p;if(kt&&!HELD){const t=soon(p,cs);if(wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}const t=HELD?new THREE.Texture():new THREE.TextureLoader().load(f);t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;if(wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;if(HELD)Q.push({t,f});return t;}
async function one(q){if(KT.has(q.f)){await packed(q.t,q.f).catch(e=>console.error(q.f,e?.message||e));return q;}try{const b=await createImageBitmap(await blob(q.f),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});q.t.flipY=false;q.t.image=b;}catch{const i=await new THREE.ImageLoader().loadAsync(q.f).catch(()=>null);if(i)q.t.image=i;}return q;}
export async function go(R,busy){const L=Q.splice(0),up=[];let n=0;const pull=async()=>{while(L.length)up.push(await one(L.shift()));n++;};for(let i=0;i<4;i++)pull();
  for(;;){await new Promise(r=>setTimeout(r,busy()?120:16));const q=up.shift();if(q){if(q.t.image){q.t.needsUpdate=true;R.initTexture(q.t);}}else if(n===4)return;}}
let H=null,run=0,open=0;const S=[],idle=[];
export function host(R,busy){H={R,busy};known(R);}
export function soon(path,cs,done){const f=url(path),cb=done||(()=>{}),L=(HELD||KT.has(f))&&H,t=L?new THREE.Texture():new THREE.TextureLoader().load(f,cb);t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;if(L){open++;one({t,f}).then(q=>{q.cb=cb;S.push(q);pump();});}return t;}
async function pump(){if(run)return;run=1;while(S.length){const q=S.shift();if(q.t.image){q.t.needsUpdate=true;H.R.initTexture(q.t);}q.cb();if(!--open)for(const f of idle.splice(0))f();await new Promise(r=>setTimeout(r,H.busy()?120:0));}run=0;}
export function all(){return open?new Promise(r=>idle.push(r)):Promise.resolve();}
export async function picture(path){const f=url(path),t=new THREE.Texture();if(KT.has(f))await packed(t,f);else{const i=new Image();i.crossOrigin='anonymous';i.src=f;await i.decode();t.image=i;
  try{t.image=await createImageBitmap(i,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});t.flipY=false;}catch{/* the plain image will do */}}t.needsUpdate=true;return t;}
