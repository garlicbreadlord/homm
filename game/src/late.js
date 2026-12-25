// Pictures, unpacked off the main thread and handed to the graphics card one at a time, so that none of them ever stops the game.
// A picture that arrives in the middle of play the plain way is unpacked and handed over in the frame that first shows it: up to 200 ms.
//   soon(path,cs,done)      a texture whose picture is fetched right away; done() once it is on the card
//   host(R,busy)            before the first of them; all() waits for every picture asked for so far
// Pictures that can wait until the title is on screen (army, Shadow Realm scenery):
//   later(file,cs,wrap)     a texture whose picture comes after go(R): decoded off the main thread, handed to the card one per frame
//   go(R,busy)              after W.ready; busy() true = somebody plays, so leave room between two pictures
import * as THREE from 'three';
import {loadBytes} from './blob.js';
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p,Q=[],HELD=(globalThis.location?.hash!=='#test'||globalThis.__WARM)&&!globalThis.__EMBED&&typeof createImageBitmap==='function';
// Small pictures come in one file (tools/build.mjs). Before the first of them is asked for: they answer to their old names from then on
export async function smalls(){const b=await loadBytes('smalls.png'),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),E=globalThis.__EMBED||={};let o=4+n;for(const[f,l]of JSON.parse(new TextDecoder().decode(b.subarray(4,o)))){let s='';const d=b.subarray(o,o+=l);for(let i=0;i<l;i+=8192)s+=String.fromCharCode(...d.subarray(i,i+8192));E[f]='data:image/webp;base64,'+btoa(s);}}
const blob=async f=>{if(f.startsWith('data:'))return new Blob([Uint8Array.from(atob(f.slice(f.indexOf(',')+1)),c=>c.charCodeAt(0))],{type:'image/webp'});const r=await fetch(f);if(!r.ok)throw 0;return r.blob();}; // a page may forbid fetching data: addresses
export function later(file,cs,wrap){const f=url('models/'+file+'.webp'),t=HELD?new THREE.Texture():new THREE.TextureLoader().load(f);t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;if(wrap)t.wrapS=t.wrapT=THREE.RepeatWrapping;if(HELD)Q.push({t,f});return t;}
async function one(q){try{const b=await createImageBitmap(await blob(q.f),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'});q.t.flipY=false;q.t.image=b;}catch{const i=await new THREE.ImageLoader().loadAsync(q.f).catch(()=>null);if(i)q.t.image=i;}return q;}
export async function go(R,busy){const L=Q.splice(0),up=[];let n=0;const pull=async()=>{while(L.length)up.push(await one(L.shift()));n++;};for(let i=0;i<4;i++)pull();
  for(;;){await new Promise(r=>setTimeout(r,busy()?120:16));const q=up.shift();if(q){if(q.t.image){q.t.needsUpdate=true;R.initTexture(q.t);}}else if(n===4)return;}}
let H=null,run=0,open=0;const S=[],idle=[];
export function host(R,busy){H={R,busy};}
export function soon(path,cs,done){const f=url(path),cb=done||(()=>{}),L=HELD&&H,t=L?new THREE.Texture():new THREE.TextureLoader().load(f,cb);t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;if(L){open++;one({t,f}).then(q=>{q.cb=cb;S.push(q);pump();});}return t;}
async function pump(){if(run)return;run=1;while(S.length){const q=S.shift();if(q.t.image){q.t.needsUpdate=true;H.R.initTexture(q.t);}q.cb();if(!--open)for(const f of idle.splice(0))f();await new Promise(r=>setTimeout(r,H.busy()?120:0));}run=0;}
export function all(){return open?new Promise(r=>idle.push(r)):Promise.resolve();}
