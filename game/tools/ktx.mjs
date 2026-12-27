// Compressed pictures (KTX2, Basis Universal): they stay compressed on the graphics card, at an eighth of the memory (a quarter with transparency).
//   ktx([{f: picture.webp, srgb}]) -> Buffers in the same order, or null when a tool is missing (then the build keeps the WebP)
// Colours and normals only (ETC1S). Roughness and masks hold unrelated values in R, G, B, which ETC1S smears, and the kind that keeps them apart is ten times the download.
// Rows are written bottom up, as three.js wants them. Results are kept in node_modules/.cache/ktx; KTX_CACHE names another folder.
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import crypto from 'node:crypto';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
const me=fileURLToPath(import.meta.url),V='2',PY='import sys\nfrom PIL import Image\nfor l in sys.stdin.read().split("\\n"):\n  if l:\n    f,o=l.split("\\t");i=Image.open(f).convert("RGBA").transpose(Image.FLIP_TOP_BOTTOM);open(o,"wb").write(i.width.to_bytes(4,"little")+i.height.to_bytes(4,"little")+i.tobytes())\n';
if(!isMainThread){
  console.log=console.warn=()=>{};const{encodeToKTX2}=await import('ktx2-encoder');
  parentPort.on('message',async j=>{try{
    const r=spawnSync('python3',['-I','-c',PY],{input:j.f+'\t'+j.tmp});if(r.status)throw new Error(r.stderr+'');const b=fs.readFileSync(j.tmp),width=b.readUInt32LE(0),height=b.readUInt32LE(4),data=new Uint8Array(b.buffer,b.byteOffset+8,width*height*4);fs.rmSync(j.tmp);
    const n=/_n\.webp$/.test(j.f),enc=(data,height)=>encodeToKTX2(data,{isUASTC:false,generateMipmap:true,isPerceptual:!!j.srgb,isSetKTX2SRGBTransferFunc:!!j.srgb,isNormalMap:n,qualityLevel:230,compressionLevel:2,outputBufferSize:width*height*2+65536,imageDecoder:async()=>({data,width,height})});
    let k;if(width*height<12e6)k=await enc(data,height);else{ // more than the encoder takes at once: two halves, one after the other, joined again by src/late.js
      const h=height/2,m=h*width*4,a=await enc(data.slice(0,m),h),b=await enc(data.slice(m),h),n=Buffer.alloc(8);n.write('HALF');n.writeUInt32LE(a.length,4);k=Buffer.concat([n,a,b]);}
    fs.writeFileSync(j.out+'.part',k);fs.renameSync(j.out+'.part',j.out);parentPort.postMessage({i:j.i});}catch(e){parentPort.postMessage({i:j.i,error:e.message||e+''});}});
}
export async function ktx(L){
  const dir=process.env.KTX_CACHE||path.join(path.dirname(me),'..','node_modules','.cache','ktx');fs.mkdirSync(dir,{recursive:true});
  const J=L.map((l,i)=>({...l,i,out:path.join(dir,crypto.createHash('md5').update(V+(l.srgb?'s':'l')+path.basename(l.f).slice(-7)).update(fs.readFileSync(l.f)).digest('hex')+'.ktx2')})),todo=J.filter(j=>!fs.existsSync(j.out));
  if(todo.length){
    if(spawnSync('python3',['-I','-c','import PIL']).status||!fs.existsSync(path.join(path.dirname(me),'..','node_modules','ktx2-encoder'))){console.log('no compressed pictures: python3 with Pillow or ktx2-encoder is missing');return null;}
    console.log('compressing',todo.length,'pictures');const N=Math.min(os.cpus().length,todo.length),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ktx-')),bad=[];let at=0,done=0;todo.sort((a,b)=>fs.statSync(b.f).size-fs.statSync(a.f).size);
    await Promise.all(Array.from({length:N},(_,w)=>new Promise((ok,no)=>{const W=new Worker(me),next=()=>{const j=todo[at++];if(!j){W.terminate();return ok();}W.postMessage({...j,tmp:path.join(tmp,w+'.raw')});};
      W.on('message',m=>{if(m.error)bad.push(path.basename(L[m.i].f)+': '+m.error);if(++done%20===0)console.log(' ',done,'of',todo.length);next();});W.on('error',no);next();})));
    fs.rmSync(tmp,{recursive:true,force:true});if(bad.length)throw new Error('could not compress '+bad.join(', '));}
  return J.map(j=>fs.readFileSync(j.out));}
