// node tools/add_scenery.mjs <folder> name [name...]     e.g. /mnt/project-files/sundial sundial sundial_fallen
// Adds scenery (name.json and name_far.json) to assets/models/street.bin, or replaces it there, without the sources of everything else.
// Same form as pack_street.mjs. The pictures go to assets/models as they are.
import fs from 'node:fs';import path from 'node:path';import{fileURLToPath}from'node:url';
const [src,...names]=process.argv.slice(2),out=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','assets','models','street.bin'),old=fs.readFileSync(out),n0=old.readUInt32LE(0),H=JSON.parse(old.subarray(4,4+n0)),bl=[];let at=0;
const put=(b,sz)=>{const n=b.length/sz,o=Buffer.alloc(b.length);for(let c=0,k=0;c<sz;c++){let p=0;for(let i=0;i<n;i++){const v=b[i*sz+c];o[k++]=v-p;p=v;}}bl.push(o);const s=at;at+=o.length;return s;};
// what stays, copied as it is
const body=old.subarray(4+n0),keep=(s,l)=>{bl.push(body.subarray(s,s+l));const r=at;at+=l;return r;};for(const k in H.parts){const p=H.parts[k];if(names.some(n=>k==='s.'+n||k==='s.'+n+'_far')){delete H.parts[k];continue;}p.v=keep(p.v,p.n*16);p.x=keep(p.x,p.i*2);}
const r=a=>Math.max(1e-6,a.reduce((m,v)=>Math.max(m,Math.abs(v)),0));
for(const f of names.flatMap(n=>[n,n+'_far'])){const m=JSON.parse(fs.readFileSync(path.join(src,f+'.json'),'utf8')),p=m.body,n=p.position.length/3,b=Buffer.alloc(n*16),ps=r(p.position),us=r(p.uv);
  for(let i=0;i<n;i++){const o=i*16;for(let a=0;a<3;a++){b.writeInt16LE(Math.round(p.position[i*3+a]/ps*32767),o+a*2);b.writeInt8(Math.round(Math.max(-1,Math.min(1,p.normal[i*3+a]))*127),o+10+a);b[o+13+a]=Math.round(Math.max(0,Math.min(1,p.color[i*3+a]))*255);}for(let a=0;a<2;a++)b.writeInt16LE(Math.round(p.uv[i*2+a]/us*32767),o+6+a*2);}
  const ix=Buffer.alloc(p.index.length*2);p.index.forEach((v,i)=>ix.writeUInt16LE(v,i*2));H.parts['s.'+f]={n,i:p.index.length,p:ps,u:us,v:put(b,16),x:put(ix,2)};if(!/_far$/.test(f))H.info.scenery[f]={h:m.h,r:m.r,glow:m.glow};console.log(f,p.index.length/3,'triangles');}
const js=Buffer.from(JSON.stringify(H)),hd=Buffer.alloc(4);hd.writeUInt32LE(js.length);fs.writeFileSync(out,Buffer.concat([hd,js,...bl]));console.log('street.bin',(fs.statSync(out).size/1024|0)+' KB, was '+(old.length/1024|0));
