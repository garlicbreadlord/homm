// node tools/swap_piece.mjs city.bin <folder> <name>     Puts one street piece made again (<name>.json, <name>_far.json) into a file of tools/pack_city.mjs and leaves the rest of it alone.
// Its pictures: python3 tools/pack_city.py <folder>
import fs from'node:fs';import path from'node:path';import os from'node:os';import{fileURLToPath}from'node:url';import{execFileSync}from'node:child_process';
const here=path.dirname(fileURLToPath(import.meta.url)),M=path.join(here,'..','assets','models'),[bin,dir,name]=process.argv.slice(2),read=f=>{const b=fs.readFileSync(f),n=4+b.readUInt32LE(0);return{H:JSON.parse(b.subarray(4,n)),d:b.subarray(n)};};
const only=fs.mkdtempSync(path.join(os.tmpdir(),'piece-'));for(const f of[name+'.json',name+'_far.json'])fs.copyFileSync(path.join(dir,f),path.join(only,f));
const tmp=`piece-${process.pid}.bin`;let B;try{execFileSync(process.execPath,[path.join(here,'pack_city.mjs'),only],{env:{...process.env,OUT:tmp}});B=read(path.join(M,tmp));}finally{fs.rmSync(path.join(M,tmp),{force:true});fs.rmSync(only,{recursive:true});}
const A=read(path.join(M,bin)),mine=k=>k==='s.'+name||k==='s.'+name+'_far'||k.startsWith('s.'+name+'.'),out={info:A.H.info,parts:{}},bl=[];let at=0;
const add=(F,k)=>{const p=F.H.parts[k],put=(o,l)=>{const s=at;bl.push(F.d.subarray(o,o+l));at+=l;return s;};out.parts[k]={...p,v:put(p.v,p.n*16),x:put(p.x,p.i*2)};};
if(!Object.keys(A.H.parts).some(mine))throw Error(name+' is not in '+bin);for(const k in A.H.parts)if(!mine(k))add(A,k);for(const k in B.H.parts)add(B,k);out.info.city[name]=B.H.info.city[name];
const js=Buffer.from(JSON.stringify(out)),h=Buffer.alloc(4);h.writeUInt32LE(js.length);fs.writeFileSync(path.join(M,bin),Buffer.concat([h,js,...bl]));console.log(name,Object.entries(B.H.parts).map(([k,p])=>`${k} ${p.i/3} triangles`).join(', '));
