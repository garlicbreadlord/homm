// node tools/pack_models.mjs <folder with (maple|oak|elm)_(near|mid|far).json pole.json wagon.json wagon_far.json shrub.json grass_clump.json grass_wide.json>
// Packs models made in Blender into assets/models/models.bin: positions, normals, texture places and colours as whole numbers,
// column by column (see unstep in src/blob.js). tools/build.mjs puts the file into a plain picture, src/models.js reads it.
// The shrub also gets its simpler version here, out of the same leaves, so that shape and colour stay the same.
import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const src=process.argv[2],out=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','assets','models','models.bin');
const rd=n=>JSON.parse(fs.readFileSync(path.join(src,n+'.json'),'utf8'));
// ---- parts as lists of separate pieces (a leaf card, a branch)
function pieces(p){const n=p.position.length/3,U=Array.from({length:n},(_,i)=>i),f=i=>{while(U[i]!==i)i=U[i]=U[U[i]];return i;},m=new Map();
  for(let i=0;i<n;i++){const k=[0,1,2].map(a=>Math.round(p.position[i*3+a]*2e3)).join();if(m.has(k))U[f(i)]=f(m.get(k));else m.set(k,i);}
  for(let i=0;i<p.index.length;i+=3){U[f(p.index[i+1])]=f(p.index[i]);U[f(p.index[i+2])]=f(p.index[i]);}
  const o=new Map();for(let i=0;i<p.index.length;i+=3){const r=f(p.index[i]);let l=o.get(r);if(!l)o.set(r,l=[]);l.push(p.index[i],p.index[i+1],p.index[i+2]);}return[...o.values()];}
const size=(p,l)=>{const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];for(const v of l)for(let k=0;k<3;k++){a[k]=Math.min(a[k],p.position[v*3+k]);b[k]=Math.max(b[k],p.position[v*3+k]);}return Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);};
function join(p,ls,grow=1,flat=0,ao=1){const o={position:[],normal:[],uv:[],color:[],index:[]};for(const l of ls){const id=new Map(),c=[0,0,0],vs=[...new Set(l)];for(const v of vs)for(let k=0;k<3;k++)c[k]+=p.position[v*3+k]/vs.length;
    const use=flat?vs.filter(v=>p.uv[v*2+1]<.02||p.uv[v*2+1]>.98):vs;for(const v of use){id.set(v,o.position.length/3);for(let k=0;k<3;k++){o.position.push(c[k]+(p.position[v*3+k]-c[k])*grow);o.normal.push(p.normal[v*3+k]);o.color.push(p.color[v*3+k]*(k?1:ao));}o.uv.push(p.uv[v*2],p.uv[v*2+1]);}
    if(flat){const q=(a,b)=>use.find(v=>Math.abs(p.uv[v*2]-a)<.02&&Math.abs(p.uv[v*2+1]-b)<.02),[a,b,d,e]=[q(0,0),q(1,0),q(1,1),q(0,1)].map(v=>id.get(v));o.index.push(a,b,d,a,d,e);}else for(const v of l)o.index.push(id.get(v));}return o;}
const every=(a,n)=>Array.from({length:Math.min(n,a.length)},(_,i)=>a[Math.floor((i+.5)*a.length/Math.min(n,a.length))]);
const uvBy=(p,k)=>{p.uv=p.uv.map(v=>v*k);return p;};
// ---- the models
const parts={},info={};
// The simpler levels carry less leaf than the near one (up to a quarter less): their cards of four corners grow until the crowns are equally full
const GROW={maple_far:1.1,oak_far:1.13,elm_mid:1.04,elm_far:1.17},grow=(p,z)=>{const a=p.position;for(let i=0;i<a.length;i+=12)for(let k=0;k<3;k++){const m=(a[i+k]+a[i+3+k]+a[i+6+k]+a[i+9+k])/4;for(let v=0;v<4;v++)a[i+v*3+k]=m+(a[i+v*3+k]-m)*z;}return p;};
for(const t of['maple','oak','elm'])for(const l of['near','mid','far']){const m=rd(t+'_'+l);parts[`${t}.trunk.${l}`]=m.trunk;parts[`${t}.leaves.${l}`]=grow(m.leaves,GROW[t+'_'+l]||1);info[t]=info[t]||{h:m.h,r:m.r,spread:m.spread,crown:m.crown,layer:m.layer};} // bark places are in tiles already
{const m=rd('shrub'),b=pieces(m.stems).sort((a,b)=>size(m.stems,b)-size(m.stems,a)),c=pieces(m.leaves);parts['shrub.leaves']=m.leaves;parts['shrub.stems']=join(uvBy(m.stems,.6),b.slice(0,26));parts['shrub.far']=join(m.leaves,every(c,74),1.75,1);info.shrub={h:m.h,r:m.r};}
for(const n of['grass_clump','grass_wide']){const m=rd(n);parts[n+'.leaves']=m.leaves;info[n]={h:m.h,r:m.r};}
{const m=rd('pole');parts['pole.body']=m.body;info.pole={h:m.h,wires:m.wires};}
{const m=rd('wagon');parts['wagon.body']=m.body;parts['wagon.glass']=m.glass;parts['wagon.far']=rd('wagon_far').body;info.wagon={size:m.size,wheelR:m.wheelR,wheelPos:m.wheelPos};}
// ---- write
const H={info,parts:{}},bl=[];let at=0;const put=(b,sz)=>{const n=b.length/sz,o=Buffer.alloc(b.length);for(let c=0,k=0;c<sz;c++){let p=0;for(let i=0;i<n;i++){const v=b[i*sz+c];o[k++]=v-p;p=v;}}bl.push(o);const s=at;at+=o.length;return s;};
for(const[k,p]of Object.entries(parts)){const n=p.position.length/3,b=Buffer.alloc(n*16),r=a=>Math.max(1e-6,a.reduce((m,v)=>Math.max(m,Math.abs(v)),0)),ps=r(p.position),us=r(p.uv);
  for(let i=0;i<n;i++){const o=i*16;for(let a=0;a<3;a++){b.writeInt16LE(Math.round(p.position[i*3+a]/ps*32767),o+a*2);b.writeInt8(Math.round(Math.max(-1,Math.min(1,p.normal[i*3+a]))*127),o+10+a);b[o+13+a]=Math.round(Math.max(0,Math.min(1,p.color[i*3+a]))*255);}for(let a=0;a<2;a++)b.writeInt16LE(Math.round(p.uv[i*2+a]/us*32767),o+6+a*2);}
  const ix=Buffer.alloc(p.index.length*2);p.index.forEach((v,i)=>ix.writeUInt16LE(v,i*2));H.parts[k]={n,i:p.index.length,p:ps,u:us,v:put(b,16),x:put(ix,2)};console.log(k.padEnd(20),n,'corners',p.index.length/3,'triangles');}
const js=Buffer.from(JSON.stringify(H)),hd=Buffer.alloc(4);hd.writeUInt32LE(js.length);fs.writeFileSync(out,Buffer.concat([hd,js,...bl]));console.log('models.bin',(fs.statSync(out).size/1024|0)+' KB');
