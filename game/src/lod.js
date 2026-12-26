// Pure functions (no three.js) shared by the build tool, the plan worker and the page:
//  pack()    pieces -> packed instance data, in blocks by group and shape
//  graph()   which pieces hold which, for collapses
//  shell()   pieces -> merged outside faces: the middle and far versions of a building
//  expand()  quads -> vertex arrays
import {LAYERS,LI} from './texlist.js';
export const F=32; // floats per instance: matrix 16, aO 4, aT 4, aI 4, aL 4
export const ROLES=['wall','trim','door','roof','accent'];
// Plans are generated with this palette, so whatever is shaded from a palette colour can be told apart from it.
export const PROBE={wall:'#b4b4b4',trim:'#b4b4b4',door:'#b4b4b4',roof:'#b4b4b4',accent:'#b4b4b4'};
const lc={};export const lin=h=>lc[h||'#ffffff']||(lc[h||'#ffffff']=(h&&h.length===4?(h='#'+h[1]+h[1]+h[2]+h[2]+h[3]+h[3]):0,[1,3,5]).map((i,j)=>{const v=(h&&h.length===4?parseInt(h[j+1],16)*17:parseInt((h||'#ffffff').slice(i,i+2),16))/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4}));
export const hex=c=>'#'+c.map(v=>{v=Math.min(1,Math.max(0,v));return Math.round((v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055)*255).toString(16).padStart(2,'0')}).join('');
const PL=lin('#b4b4b4')[0];
// Cushions, pillows and upholstery are padded shapes (soft), long hangings fall in folds (drape); both are plain boxes to everything else.
const CLOTH={fabric:1,leather:1,linen:1},boxOf=p=>{const b=p.b??.008;if(b<=.0005)return'panel';if(p.in&&CLOTH[p.m]){if(p.lb===4&&p.s[1]>.9)return'drape';if(b>=.02)return'soft'}return'box'};
export const shapeOf=p=>p.g?'glass':p.k==='box'||!p.k?boxOf(p):p.k;
export function rot(r){if(!r||(!r[0]&&!r[1]&&!r[2]))return[1,0,0,0,1,0,0,0,1];const a=Math.cos(r[0]),b=Math.sin(r[0]),c=Math.cos(r[1]),d=Math.sin(r[1]),e=Math.cos(r[2]),f=Math.sin(r[2]);
  return[c*e+d*f*b,a*f,c*f*b-d*e, d*e*b-c*f,a*e,d*f+c*e*b, a*d,-b,a*c];} // column vectors x,y,z of YXZ
export const LAYERS_=LAYERS.map(l=>l.n);
const layer=m=>LI[m]??LI.plastic;
const GRP=p=>p.in?p.hi?3:2:p.sm?1:0; // outside, small outside parts, inside, the upper floors of a tower inside
const SH=['panel','box','cyl','cone','wedge','sph','glass','soft','drape'];
export function pack(ps){
  const n=ps.length,ord=[...ps.keys()].map(i=>[GRP(ps[i])*16+SH.indexOf(shapeOf(ps[i])),i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const D=new Float32Array(n*F),role=new Int8Array(n),blk=new Int16Array(n),slot=new Int32Array(n),order=new Int32Array(n),blocks=[];let last=-1;
  ord.forEach(([k,i],j)=>{if(k!==last){blocks.push({g:k>>4,k:SH[k&15],o:j,n:0});last=k;}const b=blocks[blocks.length-1],p=ps[i],o=j*F;blk[i]=blocks.length-1;slot[i]=b.n++;order[j]=i;
    const m=rot(p.r),s=p.s,sh=b.k;for(let a=0;a<3;a++){D[o+a]=m[a]*s[0];D[o+4+a]=m[3+a]*s[1];D[o+8+a]=m[6+a]*s[2];D[o+12+a]=p.p[a];}D[o+15]=1;
    const ro=role[j]=p.ck?ROLES.indexOf(p.ck)+1:0,c=lin(p.c),t=ro?c.map(v=>v/PL):c,it=p.mi?lin(p.ci):t;
    D[o+16]=p.p[0]+(p.uo?.[0]||0);D[o+17]=p.p[1]+(p.uo?.[1]||0);D[o+18]=p.p[2]+(p.uo?.[2]||0);D[o+19]=sh==='panel'?0:Math.max(.001,p.b??.008);
    D[o+20]=t[0];D[o+21]=t[1];D[o+22]=t[2];D[o+23]=p.e||0;D[o+24]=it[0];D[o+25]=it[1];D[o+26]=it[2];D[o+27]=p.mi?LI[p.mi]??-1:-1;D[o+28]=layer(p.m);D[o+29]=p.in??0;D[o+31]=p.lb||0;});
  return{D,role,blk,slot,order,blocks};
}
// Same packing for one piece in world space.
export function packOne(p,out,o=0){const m=rot(p.r),s=p.s,c=lin(p.c),it=p.mi?lin(p.ci):c;for(let a=0;a<3;a++){out[o+a]=m[a]*s[0];out[o+4+a]=m[3+a]*s[1];out[o+8+a]=m[6+a]*s[2];out[o+12+a]=p.p[a];}out[o+3]=out[o+7]=out[o+11]=0;out[o+15]=1;
  out[o+16]=p.p[0]+(p.uo?.[0]||0);out[o+17]=p.p[1]+(p.uo?.[1]||0);out[o+18]=p.p[2]+(p.uo?.[2]||0);out[o+19]=shapeOf(p)==='panel'?0:Math.max(.001,p.b??.008);out[o+20]=c[0];out[o+21]=c[1];out[o+22]=c[2];out[o+23]=p.e||0;out[o+24]=it[0];out[o+25]=it[1];out[o+26]=it[2];out[o+27]=p.mi?LI[p.mi]??-1:-1;out[o+28]=layer(p.m);out[o+29]=p.in??0;out[o+30]=0;out[o+31]=p.lb||0;}

// ---- support graph as flat arrays: list i is N[no[i]..no[i+1]]
const STRUCT={found:1,wall:1,floor:1,roof:1};
export function boxes(ps,pad=.05){const B=new Float32Array(ps.length*6);ps.forEach((p,i)=>{const m=rot(p.r),s=p.s;for(let a=0;a<3;a++){const h=(Math.abs(m[a])*s[0]+Math.abs(m[3+a])*s[1]+Math.abs(m[6+a])*s[2])/2+pad;B[i*6+a]=p.p[a]-h;B[i*6+3+a]=p.p[a]+h;}});return B;}
export function graph(ps){
  const n=ps.length,bb=boxes(ps),st=new Uint8Array(n),C=1.6,H=new Map();ps.forEach((p,i)=>st[i]=STRUCT[p.sup]?1:0);
  const cells=(i,f)=>{const o=i*6;for(let x=Math.floor(bb[o]/C);x<=Math.floor(bb[o+3]/C);x++)for(let y=Math.floor(bb[o+1]/C);y<=Math.floor(bb[o+4]/C);y++)for(let z=Math.floor(bb[o+2]/C);z<=Math.floor(bb[o+5]/C);z++)f(x*73856093^y*19349663^z*83492791);};
  for(let i=0;i<n;i++)if(st[i])cells(i,k=>{let a=H.get(k);if(!a)H.set(k,a=[]);a.push(i);});
  const nb=ps.map(()=>[]),rest=ps.map(()=>[]),seen=new Int32Array(n).fill(-1);
  for(let i=0;i<n;i++)cells(i,k=>{for(const j of H.get(k)||[]){if(j===i||seen[j]===i)continue;seen[j]=i;const a=i*6,b=j*6;if(bb[a]<bb[b+3]&&bb[a+3]>bb[b]&&bb[a+1]<bb[b+4]&&bb[a+4]>bb[b+1]&&bb[a+2]<bb[b+5]&&bb[a+5]>bb[b+2]){if(st[i])nb[i].push(j);else rest[j].push(i);}}});
  const flat=a=>{const o=new Int32Array(n+1);let t=0;a.forEach((l,i)=>{o[i]=t;t+=l.length;});o[n]=t;const d=new Int32Array(t);a.forEach((l,i)=>d.set(l,o[i]));return[o,d];};
  const[no,N]=flat(nb),[ro,R]=flat(rest),G={bb,st,no,N,ro,R};G.base=solve(G,ps,null);return G;
}
// What touches nothing that reaches the ground any more, by way of any piece: 0 stands, 1 floats. Parts of one object hold together.
export function floats(G,ps,dead){const g=floating(G,ps,dead);let r;while(!(r=g.next()).done);return r.value;}
// The same with a pause every so often, so that a big house does not hold up a frame
export function*floating(G,ps,dead){const n=ps.length,bb=G.bb,C=1.6,H=new Map(),out=new Uint8Array(n),q=[],by=new Map(),e=.03,cells=(o,f)=>{for(let x=Math.floor((bb[o]-e)/C);x<=Math.floor((bb[o+3]+e)/C);x++)for(let y=Math.floor((bb[o+1]-e)/C);y<=Math.floor((bb[o+4]+e)/C);y++)for(let z=Math.floor((bb[o+2]-e)/C);z<=Math.floor((bb[o+5]+e)/C);z++)f(x*73856093^y*19349663^z*83492791);};
  for(let i=0;i<n;i++){if(!(i&127))yield;if(dead&&dead[i])continue;if(ps[i].sup==='found'||bb[i*6+1]<.3)q.push(i);else{out[i]=1;cells(i*6,k=>{const a=H.get(k);if(a)a.push(i);else H.set(k,[i]);});}const g=ps[i].grp;if(g){const a=by.get(g);if(a)a.push(i);else by.set(g,[i]);}}
  for(let c=0;q.length;c++){if(!(c&63))yield;const i=q.pop(),a=i*6,g=ps[i].grp;if(g&&by.has(g)){for(const j of by.get(g))if(out[j]){out[j]=0;q.push(j);}by.delete(g);}
    cells(a,k=>{const l=H.get(k);if(!l)return;let w=0;for(const j of l){if(!out[j])continue;const b=j*6;if(bb[a]<bb[b+3]+e&&bb[a+3]>bb[b]-e&&bb[a+1]<bb[b+4]+e&&bb[a+4]>bb[b+1]-e&&bb[a+2]<bb[b+5]+e&&bb[a+5]>bb[b+2]-e){out[j]=0;q.push(j);}else l[w++]=j;}l.length=w;});}
  return out;}
// Cost of the easiest path to the ground: up is free, sideways costs 1, hanging costs 2.
export function solve(G,ps,dead){const n=ps.length,D=new Float32Array(n).fill(99),q=[[],[],[]];
  for(let i=0;i<n;i++)if(G.st[i]&&!(dead&&dead[i])&&(ps[i].sup==='found'||G.bb[i*6+1]<.12)){D[i]=0;q[0].push(i);}
  for(let c=0,idle=0;idle<4;c++){const a=q[c%3];if(!a.length){idle++;continue;}idle=0;for(let m=0;m<a.length;m++){const i=a[m];if(D[i]!==c)continue;const yi=ps[i].p[1];for(let e=G.no[i];e<G.no[i+1];e++){const j=G.N[e];if(dead&&dead[j])continue;const dy=ps[j].p[1]-yi,d=c+(dy>.25?0:dy<-.25?2:1);if(d<D[j]){D[j]=d;q[d%3].push(j);}}}a.length=0;}
  return D;}

// ---------------------------------------------------------------- outside shells
// A quad: o corner, u and v edge vectors, uv start, normal, layer, tint, role, flags
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const col=(m,a)=>[m[a*3],m[a*3+1],m[a*3+2]];
const fr=v=>v-Math.floor(v);
function facesOf(p,i,out,opt){
  const m=rot(p.r),s=p.s,k=p.k||'box',ro=p.ck?ROLES.indexOf(p.ck)+1:0,c0=lin(p.c),tint=ro?c0.map(v=>v/PL):c0,bev=/box|soft|drape/.test(shapeOf(p));
  const base={i,m:layer(p.m),t:tint,ro,e:p.e||0,inn:p.in?1:0,gl:p.g?1:0,R:m,rk:(p.r||[0,0,0]).map(v=>v.toFixed(4)).join(),bev};
  const org=[0,1,2].map(a=>p.p[a]+(p.uo?.[a]||0)),W=l=>add(add(add(p.p,col(m,0),l[0]),col(m,1),l[1]),col(m,2),l[2]);
  if(k==='box'||k==='wedge'){
    for(let a=0;a<3;a++)for(const sg of[-1,1]){if(k==='wedge'&&a<2&&sg>0)continue;
      const ua=a===0?2:0,va=a===1?2:1,l=[0,0,0];l[a]=sg*s[a]/2;l[ua]=-s[ua]/2;l[va]=-s[va]/2;const f={...base,ax:a,sg};
      if(a===2&&sg<0&&p.mi){f.m=layer(p.mi);f.t=lin(p.ci);f.ro=0;f.inn=1;f.back=1;}
      f.o=W(l);f.u=col(m,ua).map(v=>v*s[ua]);f.v=col(m,va).map(v=>v*s[va]);f.n=col(m,a).map(v=>v*sg);f.uv=[org[ua]-s[ua]/2,org[va]-s[va]/2];f.lu=s[ua];f.lv=s[va];
      if(bev&&s[va]>s[ua]*1.05){[f.u,f.v]=[f.v,f.u];f.uv.reverse();[f.lu,f.lv]=[f.lv,f.lu];}if(bev){f.uv[0]+=fr(org[0]*.731)*3;f.uv[1]+=fr(org[2]*.731)*3;}
      if(k==='wedge'&&a===2)f.tri=1;out.push(f);}
    if(k==='wedge'){ // sloping side: from the bottom right edge up to the top left edge
      const a=W([s[0]/2,-s[1]/2,-s[2]/2]),b=W([-s[0]/2,s[1]/2,-s[2]/2]),h=add(b,a,-1),z=col(m,2).map(v=>v*s[2]);let nn=cross(z,h);const l=Math.hypot(...nn);nn=nn.map(v=>v/l);if(dot(nn,add(col(m,0).map(v=>v*s[1]),col(m,1),s[0]))<0)nn=nn.map(v=>-v);
      const steep=s[1]>s[0];out.push({...base,ax:3,sg:1,o:a,u:steep?z:h,v:steep?h:z,n:nn,uv:steep?[org[2]-s[2]/2,org[1]-s[1]/2]:[org[0]-s[0]/2,org[2]-s[2]/2],lu:steep?s[2]:s[0],lv:steep?s[1]:s[2]});}
  }else{ // round things as a few flat sides
    const N=opt.sides||7,top=k==='cone'?.6:1,sph=k==='sph',y1=s[1]/2;const P=(a,y,r)=>W([Math.sin(a)*s[0]/2*r,y,Math.cos(a)*s[2]/2*r]),C=Math.PI*Math.max(s[0],s[2]);
    const band=(ya,ra,yb,rb)=>{if(rb>ra)[ya,ra,yb,rb]=[yb,rb,ya,ra];for(let j=0;j<N;j++){const a=j/N*6.28319,b=(j+1)/N*6.28319,o=P(a,ya,ra),q=P(b,ya,ra),t=P(a,yb,rb);let u=add(q,o,-1),v=add(add(t,o,-1),u,(rb/ra-1)/2);const mid=(a+b)/2;let n=[0,1,2].map(q=>col(m,0)[q]*Math.sin(mid)+col(m,2)[q]*Math.cos(mid)+col(m,1)[q]*((ra-rb)*Math.max(s[0],s[2])/2/(Math.abs(yb-ya)<.01?.01:yb-ya)));const l=Math.hypot(...n);n=n.map(v=>v/l);
      out.push({...base,ax:4,sg:1,o,u,v,n,uv:[j/N*C,Math.min(ya,yb)],lu:C/N,lv:Math.abs(yb-ya),w:rb/ra});}};
    if(sph){band(-y1*.95,.35,0,1);band(0,1,y1*.95,.35);}else band(-y1,1,y1,top);
    if(Math.max(s[0],s[2])>.12)for(const sg of[-1,1]){const r=sph?.35:sg>0?top:1,y=y1*(sph?.95:1)*sg,h=.42*r,o=W([-h*s[0],y,-h*s[2]]);out.push({...base,ax:4,sg,o,u:col(m,0).map(v=>v*2*h*s[0]),v:col(m,2).map(v=>v*2*h*s[2]),n:col(m,1).map(v=>v*sg),uv:[-h*s[0],-h*s[2]],lu:2*h*s[0],lv:2*h*s[2]});}
  }
}
// Occluders in a grid: is a point inside a solid, does a ray get out
function solids(ps,bb){const C=1.25,H=new Map(),M=ps.map(p=>rot(p.r));ps.forEach((p,i)=>{const o=i*6;for(let x=Math.floor(bb[o]/C);x<=Math.floor(bb[o+3]/C);x++)for(let y=Math.floor(bb[o+1]/C);y<=Math.floor(bb[o+4]/C);y++)for(let z=Math.floor(bb[o+2]/C);z<=Math.floor(bb[o+5]/C);z++){const k=(x+512)*1048576+(y+512)*1024+z+512;let a=H.get(k);if(!a)H.set(k,a=[]);a.push(i);}});
  const inside=(q,i)=>{const p=ps[i],m=M[i],d=[q[0]-p.p[0],q[1]-p.p[1],q[2]-p.p[2]],x=dot(d,col(m,0)),y=dot(d,col(m,1)),z=dot(d,col(m,2)),e=.002;if(Math.abs(x)>p.s[0]/2+e||Math.abs(y)>p.s[1]/2+e||Math.abs(z)>p.s[2]/2+e)return false;if(p.k==='wedge')return x/p.s[0]+y/p.s[1]<=.01;if(p.k==='cyl'||p.k==='cone'||p.k==='sph')return Math.hypot(x/p.s[0],z/p.s[2])<.3;return true;};
  const at=(q,skip)=>{for(const i of H.get((Math.floor(q[0]/C)+512)*1048576+(Math.floor(q[1]/C)+512)*1024+Math.floor(q[2]/C)+512)||[])if(i!==skip&&inside(q,i))return true;return false;};
  const hit=(q,d,i)=>{const p=ps[i],m=M[i],e=[p.p[0]-q[0],p.p[1]-q[1],p.p[2]-q[2]];let a=0,b=1e9;for(let k=0;k<3;k++){const ax=[m[k*3],m[k*3+1],m[k*3+2]],f=dot(ax,d),g=dot(ax,e),h=p.s[k]/2;if(Math.abs(f)<1e-6){if(Math.abs(g)>h)return false;continue;}let t0=(g-h)/f,t1=(g+h)/f;if(t0>t1)[t0,t1]=[t1,t0];if(t0>a)a=t0;if(t1<b)b=t1;if(a>b)return false;}return b>.004;};
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<ps.length;i++)for(let a=0;a<3;a++){lo[a]=Math.min(lo[a],bb[i*6+a]);hi[a]=Math.max(hi[a],bb[i*6+3+a]);}
  const mark=new Int32Array(ps.length);let tick=0;
  const free=(q,d,skip)=>{tick++;let x=Math.floor(q[0]/C),y=Math.floor(q[1]/C),z=Math.floor(q[2]/C);const st=d.map(v=>v>0?1:-1),td=d.map(v=>C/Math.max(1e-9,Math.abs(v))),t=[x,y,z].map((v,a)=>((d[a]>0?v+1:v)*C-q[a])/(Math.abs(d[a])<1e-9?1e-9*(d[a]<0?-1:1):d[a]));
    for(let n=0;n<80;n++){for(const i of H.get((x+512)*1048576+(y+512)*1024+z+512)||[]){if(i===skip||mark[i]===tick)continue;mark[i]=tick;const k=ps[i].k;if(k&&k!=='box'&&k!=='wedge')continue;if(hit(q,d,i)&&(k!=='wedge'||wedgeHit(q,d,i)))return false;}
      const a=t[0]<t[1]?(t[0]<t[2]?0:2):(t[1]<t[2]?1:2);if(a===0)x+=st[0];else if(a===1)y+=st[1];else z+=st[2];const c=a===0?x:a===1?y:z;if((c+1)*C<lo[a]||c*C>hi[a])return true;if(y*C<-.5)return false;t[a]+=td[a];}return true;};
  const wedgeHit=(q,d,i)=>{for(let k=0;k<12;k++){const e=.05+k*.12*ps[i].s[0]*.3;if(inside(add(q,d,e+k*.15),i))return true;}return false;};
  return{at,free};}
const DIRS=[];for(let i=0;i<26;i++){const y=-.12+1.05*(i+.5)/26,r=Math.sqrt(Math.max(0,1-y*y)),a=i*2.39996;DIRS.push([Math.cos(a)*r,y,Math.sin(a)*r]);}
function merge(Q){ // join rectangles that lie in one plane, share a whole edge and continue the same pattern
  const G=new Map(),out=[];for(const f of Q){if(f.ax>2||f.tri){out.push(f);continue;}
    const R=f.R,T=v=>[dot(v,col(R,0)),dot(v,col(R,1)),dot(v,col(R,2))],o=T(f.o),u=T(f.u),v=T(f.v),pl=o[f.ax],ui=[0,1,2].find(a=>Math.abs(u[a])>1e-5),vi=[0,1,2].find(a=>Math.abs(v[a])>1e-5);if(ui==null||vi==null)continue;
    const tm=LAYERS[f.m]?.m||1,ph=x=>{const q=x/tm;return Math.round((q-Math.floor(q))*tm*40)%Math.round(tm*40)};f.a=[o[ui],o[vi],o[ui]+f.lu,o[vi]+f.lv];
    const key=[f.rk,f.ax,f.sg,Math.round(pl*250),f.m,f.t.map(x=>x.toFixed(3)).join(),f.ro,f.e,f.inn,f.gl,ui,f.bev?'b'+Math.round((f.uv[0]-o[ui])*20):ph(f.uv[0]-o[ui])+'_'+ph(f.uv[1]-o[vi])].join('|');let g=G.get(key);if(!g)G.set(key,g=[]);g.push(f);}
  const q=x=>Math.round(x*200);
  for(let g of G.values()){for(let ch=1,n=0;ch&&n<12;n++){ch=0;for(const[A,B]of[[0,1],[1,0]]){const M=new Map();for(const f of g)M.set(q(f.a[A])+','+q(f.a[B])+','+q(f.a[B+2]),f);const gone=new Set();for(const f of g){if(gone.has(f))continue;for(;;){const h=M.get(q(f.a[A+2])+','+q(f.a[B])+','+q(f.a[B+2]));if(!h||h===f||gone.has(h))break;gone.add(h);const L=A?f.lv:f.lu,L2=h.a[A+2]-f.a[A];if(A){f.v=f.v.map(x=>x*L2/L);f.lv=L2;}else{f.u=f.u.map(x=>x*L2/L);f.lu=L2;}f.a[A+2]=h.a[A+2];ch=1;}}if(gone.size)g=g.filter(f=>!gone.has(f));}}
    out.push(...g);}
  return out;}
export const doorPieces=ds=>(ds||[]).filter(d=>!d.dead).map(d=>{const c=Math.cos(d.yaw||0),s=Math.sin(d.yaw||0);return{k:'box',p:[d.p[0]+c*d.w/2,d.p[1]+d.h/2,d.p[2]-s*d.w/2],s:[d.w,d.h,d.t||.045],r:[0,d.yaw||0,0],m:d.glass?'plastic':d.m||'painted_wood',c:d.c||'#6b4a33',ck:d.ck,b:.0,g:d.glass?1:0,in:d.ext?0:1,sup:'trim'};});
// opt.rays: test what can be seen from outside (build time). Without it: everything not buried (damaged buildings, props).
export function shell(ps,opt={}){
  const src=[...ps,...doorPieces(opt.doors)],bb=boxes(src,.004),S=solids(src,bb),out=[],fs=[];
  src.forEach((p,i)=>{if(p.nolod||p.flat||p.txt&&p.nocol&&p.s[2]<.01)return;if(p.in&&!(opt.inside&&STRUCT[p.sup]))return;const mx=Math.max(...p.s);if(mx<(opt.min||.13)||p.p[1]+mx/2<-.02)return;facesOf(p,i,fs,opt);});
  for(const f of fs){if(f.back&&!opt.inside)continue;const area=f.lu*f.lv;if(area<(opt.area??.004)||Math.min(f.lu,f.lv)<(opt.thin??.012)&&area<.05)continue;if(f.n[1]<-.7&&!opt.under&&f.o[1]<1.2)continue;
    let ok=0;const pts=f.tri?[[.2,.2],[.6,.12],[.12,.6]]:f.ax===4?[[.5,.5],[.5,.2],[.3,.88],[.12,.12],[.88,.88]]:area>.3?[[.5,.5],[.1,.1],[.9,.1],[.1,.9],[.9,.9]]:[[.5,.5],[.12,.12],[.88,.88]];
    for(const[a,b]of pts){const q=add(add(add(f.o,f.u,a),f.v,b),f.n,.012);if(q[1]<-.02||S.at(q,f.i))continue;if(!opt.rays){ok=1;break;}
      for(const d of DIRS)if(dot(d,f.n)>.06&&S.free(q,d,f.i)){ok=1;break;}if(ok)break;}
    if(ok)out.push(f);}
  return merge(out);
}
// A tower from afar: the panes of one floor as one strip, the piers between them as one line from the bottom to the top, a little in front of the strips
function tall(Q,sink){const S=new Map(),P=new Map(),out=[],side=f=>f.ax===0||f.ax===2,put=(M,k,f)=>{const g=M.get(k);if(g)g.push(f);else M.set(k,[f]);},pl=f=>[f.rk,f.ax,f.sg,Math.round(f.o[f.ax]*20)].join();
  for(const f of Q){if(f.gl&&side(f)&&f.a&&f.a[2]-f.a[0]>2.5)put(S,pl(f)+'|'+Math.round(f.a[1]*10)+'|'+Math.round(f.a[3]*10),f);else{if(!f.gl&&side(f)&&f.a&&f.lu<1.9&&f.lu>.25&&f.lv>1.6&&f.lv<2.8&&f.rk==='0.0000,0.0000,0.0000')put(P,pl(f)+'|'+f.m+'|'+Math.round(f.a[0]*10),f);out.push(f);}}
  const span=(g,push)=>{let[x0,y0,x1,y1]=g[0].a;const f=g[0];for(const q of g){x0=Math.min(x0,q.a[0]);y0=Math.min(y0,q.a[1]);x1=Math.max(x1,q.a[2]);y1=Math.max(y1,q.a[3]);}const u=f.u.map(v=>v/f.lu),v=f.v.map(q=>q/f.lv);return{...f,o:add(add(add(f.o,u,x0-f.a[0]),v,y0-f.a[1]),f.n,push),u:u.map(q=>q*(x1-x0)),v:v.map(q=>q*(y1-y0)),lu:x1-x0,lv:y1-y0,a:[x0,y0,x1,y1],uv:[f.uv[0]+x0-f.a[0],f.uv[1]+y0-f.a[1]]};};
  for(const g of S.values())out.push(span(g,0));for(const g of P.values())if(g.length>3)out.push({...span(g,sink-.04),up:1});return out;}
// Big shapes only: façades as whole rectangles with the windows laid on top.
export function farShell(Q,max=70,sink=.05){ // sink: how far the panes stand back in the wall
  if(sink>.05)Q=tall(Q,sink);const G=new Map(),out=[];for(const f of Q){if(f.up){out.push(f);continue;}if(f.ax>2||f.tri){if(f.ax<=3&&f.lu*f.lv*(f.tri?.5:1)>1.2)out.push(f);continue;}if(f.gl){if(f.lu*f.lv>.35)out.push({...f,o:add(f.o,f.n,sink)});continue;}
    const T=v=>[dot(v,col(f.R,0)),dot(v,col(f.R,1)),dot(v,col(f.R,2))],k=[f.rk,f.ax,f.sg,Math.round(T(f.o)[f.ax]*7),f.m,f.ro].join('|');let g=G.get(k);if(!g)G.set(k,g=[]);g.push(f);}
  const C=.25;for(const g of G.values()){let area=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,big=g[0];for(const f of g){area+=f.lu*f.lv;x0=Math.min(x0,f.a[0]);y0=Math.min(y0,f.a[1]);x1=Math.max(x1,f.a[2]);y1=Math.max(y1,f.a[3]);if(f.lu*f.lv>big.lu*big.lv)big=f;}if(area<1.2)continue;
    const w=Math.max(1,Math.round((x1-x0)/C)),h=Math.max(1,Math.round((y1-y0)/C)),M=new Uint8Array((w+2)*(h+2)),W=w+2;for(const f of g)for(let y=Math.round((f.a[1]-y0)/C);y<Math.max(Math.round((f.a[1]-y0)/C)+1,Math.round((f.a[3]-y0)/C));y++)for(let x=Math.round((f.a[0]-x0)/C);x<Math.max(Math.round((f.a[0]-x0)/C)+1,Math.round((f.a[2]-x0)/C));x++)if(x<w&&y<h)M[(y+1)*W+x+1]=1;
    // openings: anything the outside can't reach, plus gaps narrower than a door along each row
    for(let y=1;y<=h;y++){let l=-1;for(let x=1;x<=w;x++)if(M[y*W+x]){if(l>0&&x-l<13)for(let q=l+1;q<x;q++)M[y*W+q]=1;l=x;}}for(let x=1;x<=w;x++){let l=-1;for(let y=1;y<=h;y++)if(M[y*W+x]){if(l>0&&y-l<9)for(let q=l+1;q<y;q++)M[q*W+x]=1;l=y;}}
    const u=big.u.map(v=>v/big.lu),v=big.v.map(q=>q/big.lv);for(let n=0;n<6;n++){let b=[0];for(let y=1;y<=h;y++)for(let x=1;x<=w;x++){if(!M[y*W+x])continue;let m=1e9;for(let q=0;y+q<=h&&M[(y+q)*W+x];q++){let c=0;while(c<m&&M[(y+q)*W+x+c])c++;m=Math.min(m,c);if(m*(q+1)>b[0])b=[m*(q+1),x,y,m,q+1];}if(w*h>4e3)x+=3;}
      if(b[0]*C*C<1)break;const[,bx,by,bw,bh]=b;for(let y=by;y<by+bh;y++)for(let x=bx;x<bx+bw;x++)M[y*W+x]=0;const a0=Math.max(x0,x0+(bx-1)*C),b0=Math.max(y0,y0+(by-1)*C),a1=Math.min(x1,a0+bw*C),b1=Math.min(y1,b0+bh*C),du=a0-big.a[0],dv=b0-big.a[1];
      out.push({...big,o:add(add(big.o,u,du),v,dv),u:u.map(q=>q*(a1-a0)),v:v.map(q=>q*(b1-b0)),lu:a1-a0,lv:b1-b0,uv:[big.uv[0]+du,big.uv[1]+dv]});}}
  return out.sort((a,b)=>b.lu*b.lv*(b.gl?1.6:1)-a.lu*a.lv*(a.gl?1.6:1)).slice(0,max);}

// ---- 32 bytes a quad on disk
const Z=32;
export function encode(Q){const b=new ArrayBuffer(Q.length*Z),D=new DataView(b);Q.forEach((f,i)=>{const o=i*Z,mm=v=>Math.max(-32767,Math.min(32767,Math.round(v*1000))),far=[...f.o,...f.u,...f.v].some(v=>Math.abs(v)>32.7)?4:1; /* towers and cranes reach past 32 m: those faces are kept to 4 mm */for(let a=0;a<3;a++){D.setInt16(o+a*2,mm(f.o[a]/far),true);D.setInt16(o+6+a*2,mm(f.u[a]/far),true);D.setInt16(o+12+a*2,mm(f.v[a]/far),true);}
    const tm=LAYERS[f.m]?.m||1;D.setInt16(o+18,mm(f.uv[0]%(tm*4)),true);D.setInt16(o+20,mm(f.uv[1]%(tm*4)),true);const flip=dot(cross(f.u,f.v),f.n)<0;D.setUint8(o+22,f.m);D.setUint8(o+23,(f.tri?1:0)|(flip?2:0)|(f.inn?4:0)|(f.gl?8:0)|(f.bev?16:0)|f.ro<<5);
    for(let a=0;a<3;a++)D.setUint8(o+24+a,f.ro?Math.min(255,f.t[a]*100):Math.min(255,Math.sqrt(f.t[a])*255));D.setUint8(o+27,Math.min(255,f.e*28));D.setUint16(o+28,Math.min(65535,f.lu*1000),true);D.setUint8(o+30,f.w!=null?Math.round(f.w*200):200);D.setUint8(o+31,(f.ax===4?1:0)|(far>1?2:0));});return new Uint8Array(b);}
// Vertex arrays laid out so the shared piece shader finds its texture coordinates (aO = pattern position - position).
export function expand(u8){const D=new DataView(u8.buffer,u8.byteOffset,u8.byteLength),n=u8.byteLength/Z;let nv=0,ni=0;for(let i=0;i<n;i++){const t=D.getUint8(i*Z+23)&1;nv+=t?3:4;ni+=t?3:6;}
  const P=new Float32Array(nv*3),N=new Int8Array(nv*4),O=new Float32Array(nv*4),T=new Float32Array(nv*4),L=new Int8Array(nv*4),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v=0,k=0;
  for(let i=0;i<n;i++){const o=i*Z,g=a=>D.getInt16(o+a,true)/1000,F=D.getUint8(o+31)&2?4:1,A=[g(0)*F,g(2)*F,g(4)*F],U=[g(6)*F,g(8)*F,g(10)*F],V=[g(12)*F,g(14)*F,g(16)*F],u0=g(18),v0=g(20),m=D.getUint8(o+22),fl=D.getUint8(o+23),tri=fl&1,ro=fl>>5,lu=D.getUint16(o+28,true)/1000,lv=Math.hypot(...V),w=D.getUint8(o+30)/200;
    let nn=cross(U,V);const l=Math.hypot(...nn)||1;nn=nn.map(x=>x/l*(fl&2?-1:1));const an=nn.map(Math.abs),ax=an[0]>an[1]&&an[0]>an[2]?0:an[1]>an[2]?1:2,ua=ax===0?2:0,va=ax===1?2:1;
    const t=[24,25,26].map(a=>{const x=D.getUint8(o+a);return ro?x/100:(x/255)**2}),e=D.getUint8(o+27)/28,b=v;
    for(const[c,d]of tri?[[0,0],[1,0],[0,1]]:[[0,0],[1,0],[1,1],[0,1]]){const s=d&&w!==1?(c-.5)*w+.5:c;for(let a=0;a<3;a++){P[v*3+a]=A[a]+U[a]*s+V[a]*d;N[v*4+a]=nn[a]*127;}const q=[P[v*3],P[v*3+1],P[v*3+2]];q[ua]=u0+lu*c;q[va]=v0+lv*d;for(let a=0;a<3;a++)O[v*4+a]=q[a]-P[v*3+a];O[v*4+3]=fl&16?.001:0;T.set([t[0],t[1],t[2],e],v*4);L.set([m,fl&4?1:0,fl&8?-1:0,ro],v*4);v++;}
    if(tri){fl&2?I.set([b+1,b,b+2],k):I.set([b,b+1,b+2],k);k+=3;}else{fl&2?I.set([b+1,b,b+3,b+2,b+1,b+3],k):I.set([b,b+1,b+3,b+1,b+2,b+3],k);k+=6;}}
  return{P,N,O,T,L,I,n:nv};}
