// node tools/pack_street.mjs <folder that holds cars, street and scenery>     (pictures: tools/pack_street.py)
// Packs the cars (wagon, sedan, pickup) with their parts and the street clutter into assets/models/street.bin, in the same form as pack_models.mjs.
// wagon.body here is the whole parked car in one piece; wagon.p.<part> are its parts, each round its own hinge or hub.
import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const src=process.argv[2],out=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','assets','models','street.bin'),rd=n=>JSON.parse(fs.readFileSync(path.join(src,n+'.json'),'utf8'));
const parts={},info={},ARR=['position','normal','uv','color','index'];
const join=l=>{const o={position:[],normal:[],uv:[],color:[],index:[]};for(const[p,at]of l){const n=o.position.length/3;p.position.forEach((v,i)=>o.position.push(v+at[i%3]));for(const k of['normal','uv','color'])for(const v of p[k])o[k].push(v);for(const i of p.index)o.index.push(i+n);}return o;};
info.cars=['wagon','sedan','pickup'];for(const c of info.cars){const m=rd('cars/'+c),O=m.origin,on=k=>O[k.replace('glass_','door_')]||[0,0,0],K=Object.keys(m).filter(k=>m[k]?.position);for(const k of K)parts[c+'.p.'+k]=m[k];
  parts[c+'.body']=join(K.filter(k=>!/^glass/.test(k)).map(k=>[m[k],on(k)]));parts[c+'.glass']=join(K.filter(k=>/^glass/.test(k)).map(k=>[m[k],on(k)]));parts[c+'.far']=rd('cars/'+c+'_far').body;
  info[c]={size:m.size,wheelR:m.wheelR,wheelPos:m.wheelPos,origin:O};}
info.street={};for(const f of fs.readdirSync(path.join(src,'street')).filter(f=>f.endsWith('.json')).sort()){const n=f.slice(0,-5),m=rd('street/'+n);parts['s.'+n]=m.body;if(!/_far$/.test(n))info.street[n]=m.size;}
// Scenery of the Shadow Realm and the lagoons, at the size it has in the game (the arch must let a car through)
const BIG={dead_tree:1.35,swamp_tree:1.5,rift_arch:1.5,standing_stone:1.15};info.scenery={};if(fs.existsSync(path.join(src,'scenery')))for(const f of fs.readdirSync(path.join(src,'scenery')).filter(f=>f.endsWith('.json')).sort()){const n=f.slice(0,-5),m=rd('scenery/'+n),z=BIG[n.replace(/_far$/,'')]||1;m.body.position=m.body.position.map(v=>v*z);parts['s.'+n]=m.body;if(!/_far$/.test(n))info.scenery[n]={h:m.h*z,r:m.r*z,glow:m.glow};}
const H={info,parts:{}},bl=[];let at=0;const put=(b,sz)=>{const n=b.length/sz,o=Buffer.alloc(b.length);for(let c=0,k=0;c<sz;c++){let p=0;for(let i=0;i<n;i++){const v=b[i*sz+c];o[k++]=v-p;p=v;}}bl.push(o);const s=at;at+=o.length;return s;};
for(const[k,p]of Object.entries(parts)){const n=p.position.length/3,b=Buffer.alloc(n*16),r=a=>Math.max(1e-6,a.reduce((m,v)=>Math.max(m,Math.abs(v)),0)),ps=r(p.position),us=r(p.uv);
  for(let i=0;i<n;i++){const o=i*16;for(let a=0;a<3;a++){b.writeInt16LE(Math.round(p.position[i*3+a]/ps*32767),o+a*2);b.writeInt8(Math.round(Math.max(-1,Math.min(1,p.normal[i*3+a]))*127),o+10+a);b[o+13+a]=Math.round(Math.max(0,Math.min(1,p.color[i*3+a]))*255);}for(let a=0;a<2;a++)b.writeInt16LE(Math.round(p.uv[i*2+a]/us*32767),o+6+a*2);}
  const ix=Buffer.alloc(p.index.length*2);p.index.forEach((v,i)=>ix.writeUInt16LE(v,i*2));H.parts[k]={n,i:p.index.length,p:ps,u:us,v:put(b,16),x:put(ix,2)};console.log(k.padEnd(20),n,'corners',p.index.length/3,'triangles');}
const js=Buffer.from(JSON.stringify(H)),hd=Buffer.alloc(4);hd.writeUInt32LE(js.length);fs.writeFileSync(out,Buffer.concat([hd,js,...bl]));console.log('street.bin',(fs.statSync(out).size/1024|0)+' KB');
