// The town: roads, lots, ground shape and everything that stands outdoors. Pure data and functions.
// x runs east, z runs south, y is up. The town centre is at the origin.
import {makeBuilding,STYLES} from './buildings.js';
const PI=Math.PI,SIZE=420,HALF=SIZE/2;
const mul=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const sm=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const hash=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
export const noise=(x,z)=>vn(x,z)*.55+vn(x*2.1+17,z*2.1+5)*.3+vn(x*4.3+3,z*4.3+31)*.15;

// Catmull-Rom through the control points, one point every ~2 m
const spline=(c,closed)=>{const out=[],n=c.length,g=i=>closed?c[(i+n)%n]:c[Math.max(0,Math.min(n-1,i))];for(let i=0;i<(closed?n:n-1);i++){const a=g(i-1),b=g(i),d=g(i+1),e=g(i+2),L=Math.hypot(d[0]-b[0],d[1]-b[1]),k=Math.max(2,Math.round(L/2));for(let j=0;j<k;j++){const t=j/k,t2=t*t,t3=t2*t;out.push([0,1].map(q=>.5*(2*b[q]+(d[q]-a[q])*t+(2*a[q]-5*b[q]+4*d[q]-e[q])*t2+(3*b[q]-a[q]-3*d[q]+e[q])*t3)))}}out.push(closed?[...out[0]]:[...c[n-1]]);return out};
const R=(id,kind,w,c,closed)=>({id,kind,w,pts:spline(c,closed)});
const roads=[
 R('main','main',8,[[-212,34],[-165,22],[-118,4],[-70,-6],[-24,-3],[24,4],[72,6],[118,-6],[162,-26],[212,-34]]),
 R('birch','lane',5.6,[[-58,-5],[-62,-34],[-52,-66],[-28,-92],[6,-104],[42,-98],[66,-74],[74,-40],[70,6]]),
 R('mill','lane',5.6,[[-96,-2],[-104,30],[-94,62],[-66,88],[-30,100],[4,94],[30,72],[38,40],[34,5]]),
 R('hill','lane',5.4,[[-120,5],[-132,-30],[-126,-66],[-106,-98],[-74,-122],[-46,-128],[-28,-92]]),
 R('orchard','lane',5.4,[[112,-4],[122,26],[116,58],[92,84],[58,92],[30,72]]),
 R('forest','track',4,[[118,-6],[134,-44],[130,-86],[104,-122],[64,-146],[18,-152],[-20,-140],[-46,-128]]),
 R('farm','track',3.6,[[-94,62],[-124,82],[-142,112],[-140,142]])
];
const len=p=>{let s=0;const o=[0];for(let i=1;i<p.length;i++)o.push(s+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));return o};
for(const r of roads){r.cum=len(r.pts);r.len=r.cum[r.cum.length-1]}
export function along(r,s){s=Math.min(r.len,Math.max(0,s));let i=1;while(i<r.cum.length-1&&r.cum[i]<s)i++;const a=r.pts[i-1],b=r.pts[i],t=(s-r.cum[i-1])/(r.cum[i]-r.cum[i-1]||1),L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return{x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,dx:(b[0]-a[0])/L,dz:(b[1]-a[1])/L}}

const pond={x:-30,z:48,rx:19,rz:12.5};
const corn={x:-176,z:118,w:42,d:62};               // field centre, full size
const pondD=(x,z)=>{const a=Math.atan2((z-pond.z)/pond.rz,(x-pond.x)/pond.rx);return Math.hypot((x-pond.x)/pond.rx,(z-pond.z)/pond.rz)-(1+.09*Math.sin(a*3+1)+.05*Math.sin(a*5))};
// open rolling land with hills round the edge
const base=(x,z)=>{const r=Math.max(Math.abs(x),Math.abs(z))*.55+Math.hypot(x,z)*.45;return(noise(x/95+4,z/95+9)-.5)*5+(noise(x/33+40,z/33+2)-.5)*.9*sm(20,110,Math.hypot(x,z))+sm(150,235,r)*17*(.55+.9*noise(x/60+8,z/60+21))};

// roads cut through the hills on a gentler line
const rbase=(x,z)=>{const r=Math.max(Math.abs(x),Math.abs(z))*.55+Math.hypot(x,z)*.45;return(noise(x/95+4,z/95+9)-.5)*5+sm(140,250,r)*5};
// spatial hash of road segments
const CELL=14,grid=new Map(),key=(i,j)=>i*4096+j;
roads.forEach((r,ri)=>{for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i],m=CELL;for(let u=Math.floor((Math.min(a[0],b[0])-m)/CELL);u<=Math.floor((Math.max(a[0],b[0])+m)/CELL);u++)for(let v=Math.floor((Math.min(a[1],b[1])-m)/CELL);v<=Math.floor((Math.max(a[1],b[1])+m)/CELL);v++){const k=key(u,v);if(!grid.has(k))grid.set(k,[]);grid.get(k).push([ri,i])}}});
// nearest road: {d: distance to its centre line, r, x,z: nearest point, e: distance to its edge}
export function roadAt(x,z){const L=grid.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));let best=null;if(!L)return null;for(const[ri,i]of L){const r=roads[ri],a=r.pts[i-1],b=r.pts[i],vx=b[0]-a[0],vz=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz||1))),px=a[0]+vx*t,pz=a[1]+vz*t,d=Math.hypot(x-px,z-pz),e=d-r.w/2;if(!best||e<best.e)best={d,e,r,x:px,z:pz}}return best}

// ---- lots
const lots=[],toL=(l,x,z)=>{const c=Math.cos(l.yaw),s=Math.sin(l.yaw),dx=x-l.x,dz=z-l.z;return[dx*c-dz*s,dx*s+dz*c]},toW=(l,x,z)=>{const c=Math.cos(l.yaw),s=Math.sin(l.yaw);return[l.x+x*c+z*s,l.z-x*s+z*c]};
const corners=(l,m=0)=>[[l.e.x0-m,l.e.z0-m],[l.e.x1+m,l.e.z0-m],[l.e.x1+m,l.e.z1+m],[l.e.x0-m,l.e.z1+m]].map(([a,b])=>toW(l,a,b));
const hit=(A,B)=>{for(const[P,Q]of[[A,B],[B,A]])for(let i=0;i<4;i++){const a=P[i],b=P[(i+1)%4],nx=b[1]-a[1],nz=a[0]-b[0];let m=-1e9,M=1e9;let p0=1e9,p1=-1e9,q0=1e9,q1=-1e9;for(const p of P){const d=p[0]*nx+p[1]*nz;p0=Math.min(p0,d);p1=Math.max(p1,d)}for(const q of Q){const d=q[0]*nx+q[1]*nz;q0=Math.min(q0,d);q1=Math.max(q1,d)}if(p1<q0||q1<p0)return false}return true};
// nearest road edge to a lot rectangle, sampled round and inside it
const clear=(l,m)=>{for(let i=0;i<=8;i++)for(let j=0;j<=8;j++){const[x,z]=toW(l,l.e.x0+(l.e.x1-l.e.x0)*i/8,l.e.z0+(l.e.z1-l.e.z0)*j/8),r=roadAt(x,z);if(r&&r.e<m)return false;if(pondD(x,z)<.25)return false;if(Math.abs(x)>HALF-14||Math.abs(z)>HALF-14)return false;if(Math.abs(x-corn.x)<corn.w/2+3&&Math.abs(z-corn.z)<corn.d/2+3)return false}return true};
// a throwaway copy of each building gives its true footprint
const ext=(spec,seed)=>{const b=makeBuilding({...spec,rng:mul(seed)});return{e:b.ext,front:b.front??0,gar:b.gar,b:b}};
let nid=0;
function tryLot(road,s,side,spec,setback,m=1.6){const p=along(road,s),nx=side*-p.dz,nz=side*p.dx,seed=1000+nid*37,o=ext(spec,seed);const yaw=Math.atan2(-nx,-nz),off=road.w/2+setback+o.e.z1-(0);
  const l={x:p.x+nx*off,z:p.z+nz*off,yaw,e:o.e,front:o.front,gar:o.gar,spec,seed,road:road.id,s,side,setback};if(!clear(l,setback*.72))return null;const A=corners(l,m);for(const k of lots)if(hit(A,corners(k,m)))return null;l.id='b'+nid++;lots.push(l);return l}
const M=roads[0],W=(id)=>roads.find(r=>r.id===id);
// stores and row houses along Main Street
const mid=M.pts.reduce((b,p,i)=>Math.hypot(p[0],p[1])<Math.hypot(M.pts[b][0],M.pts[b][1])?i:b,0),S0=M.cum[mid];
{const put=(at,side,spec,sb=5.2)=>{for(let k=0;k<26;k++){const s=S0+at+(k%2?1:-1)*Math.ceil(k/2)*1.5;const l=tryLot(M,s,side,spec,sb,.7);if(l)return l}return null};
 put(-39,-1,{type:'books'});put(-26,-1,{type:'bar'});put(-9,-1,{type:'grocery'});put(9,-1,{type:'pharmacy'});put(24,-1,{type:'thrift'});put(43,-1,{type:'police'},7);
 put(-76,1,{type:'gas'},5);put(-40,1,{type:'hardware'});put(-20,1,{type:'diner'},6);put(-1,1,{type:'laundry'});
 const st=['brown','greek','federal','italianate'];let s=11;for(const k of st){for(let t=0;t<14;t++){const l=tryLot(M,S0+s,1,{type:'row',style:k},4.4,.12);s+=l?6.65:.6;if(l)break}}
 put(-82,-1,{type:'workshop'},9);put(92,1,{type:'church'},12)}
// farm
{const f=W('farm');for(let s=f.len-6;s>30;s-=3)if(tryLot(f,s,1,{type:'barn'},9,3)||tryLot(f,s,-1,{type:'barn'},9,3))break;for(let s=f.len-14;s>10;s-=3)if(tryLot(f,s,-1,{type:'house',style:'farm'},7)||tryLot(f,s,1,{type:'house',style:'farm'},7))break}
// homes along the lanes
{const order=['ranch','trad','craftsman','cape','colonial','cottage','midcentury','victorian','spanish','dutchc','log','tudor','ranch','medit','cape','farm','craftsman','contemp','spanish','prairie','midcentury','french','cottage','intl'];let k=0;const r=mul(77),TINT={ranch:['#a65a48','#8a8378','#9a6a52'],craftsman:['#6f7d63','#8a6a4a','#5d7386'],cape:['#e6e4dc','#a4b0b4','#d9c3a0'],trad:['#c9c4b5','#a8b4a4'],cottage:['#e6cf86','#d8d0bc'],midcentury:['#7a5236','#5a6a5c'],spanish:['#f1e8d8','#e0c8a0']};
 const want=34;for(const[id,sb]of[['birch',7],['mill',7],['orchard',7.5],['hill',8]]){const rd=W(id);for(const side of[1,-1]){let s=13;while(s<rd.len-12&&lots.filter(l=>l.spec.type==='house').length<want){const style=order[k%order.length],t=TINT[style],spec={type:'house',style,mirror:r()<.5,...(t?{c:t[k%t.length]}:{})};const l=tryLot(rd,s,side,spec,sb+r()*2.5,2.6);if(l){k++;s+=(l.e.x1-l.e.x0)*.5+9+r()*5}else s+=2.5}}}
 for(const side of[-1,1])for(const a of[-1,1])for(let s=S0+a*62;s>16&&s<M.len-16&&lots.filter(l=>l.spec.type==='house').length<want;){const style=order[k%order.length],l=tryLot(M,s,side,{type:'house',style,mirror:r()<.5},8+r()*2,3);if(l){k++;s+=a*24}else s+=a*3}}
for(const l of lots)l.y=(()=>{const p=toW(l,(l.e.x0+l.e.x1)/2,l.e.z1+l.setback*.6),r=roadAt(...p);const h=base(l.x,l.z),q=r?rbase(r.x,r.z):h;return h*.3+q*.7})();
// neighbours close enough to share flat ground stand at one height
{const near=(a,b)=>hit(corners(a,1.4),corners(b,1.4));const seen=new Set();for(const l of lots){if(seen.has(l))continue;const g=[l];seen.add(l);for(let i=0;i<g.length;i++)for(const k of lots)if(!seen.has(k)&&near(g[i],k)){seen.add(k);g.push(k)}const y=g.reduce((a,k)=>a+k.y,0)/g.length;for(const k of g)k.y=y}}

const lg=new Map();lots.forEach((l,i)=>{const R=Math.hypot(Math.max(-l.e.x0,l.e.x1),Math.max(-l.e.z0,l.e.z1))+9;for(let u=Math.floor((l.x-R)/CELL);u<=Math.floor((l.x+R)/CELL);u++)for(let v=Math.floor((l.z-R)/CELL);v<=Math.floor((l.z+R)/CELL);v++){const k=key(u,v);if(!lg.has(k))lg.set(k,[]);lg.get(k).push(l)}});
const lotD=(l,x,z)=>{const[a,b]=toL(l,x,z),dx=Math.max(l.e.x0-a,0,a-l.e.x1),dz=Math.max(l.e.z0-b,0,b-l.e.z1);return Math.hypot(dx,dz)};
export const lotAt=(x,z,m=0)=>{for(const l of lg.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||[])if(lotD(l,x,z)<=m)return l;return null};

// Ground height. Exactly flat under every building, level across every road.
export function heightAt(x,z){let h=base(x,z),n=1,d=1;const L=lg.get(key(Math.floor(x/CELL),Math.floor(z/CELL)));if(L)for(const l of L){const q=lotD(l,x,z);if(q<1.3)return l.y;const w=1-sm(1.3,8,q);if(w>0){const k=w/(1-w+1e-6);n+=k;h+=k*l.y}}
  const r=roadAt(x,z);if(r){const w=1-sm(.9,8.5,r.e);if(w>0){const k=w>=.9999?1e6:w/(1-w)*1.5;n+=k;h+=k*(rbase(r.x,r.z))}}
  h/=n;const p=pondD(x,z);if(p<.35)h-=2.1*(1-sm(-.55,.35,p));return h}
export const waterY=(()=>{let m=1e9;for(let i=0;i<40;i++){const a=i/40*2*PI;m=Math.min(m,heightAt(pond.x+Math.cos(a)*pond.rx*1.45,pond.z+Math.sin(a)*pond.rz*1.45))}return m-.35})();

// ---- driveways and front paths, as polylines with a surface
const drives=[];for(const l of lots){const t=l.spec.type,q=(x,z)=>toW(l,x,z),edge=(x)=>{for(let z=l.e.z1;z<l.e.z1+40;z+=.25){const r=roadAt(...q(x,z));if(r&&r.e<.1)return z+.4}return l.e.z1+l.setback+2};
  if(l.gar)drives.push({lot:l.id,w:l.gar.w-.6,m:'asphalt',pts:[q(l.gar.x,l.e.z1<4?l.e.z1:3.4),q(l.gar.x,edge(l.gar.x))]});
  else if(t==='house'){const x=l.e.x1-1.6>l.front+2.6?l.e.x1-1.6:l.e.x0+1.6;drives.push({lot:l.id,w:3,m:'gravel',pts:[q(x,l.e.z1+.6),q(x,edge(x))]});l.drv=x}
  if(t==='workshop')drives.push({lot:l.id,w:8,m:'asphalt',pts:[q(0,l.e.z1-.8),q(0,edge(0))]});
  if(t==='gas')for(const x of[-6.4,6.4])drives.push({lot:l.id,w:4.6,m:'asphalt',pts:[q(x,5),q(x,edge(x))]});
  if(t==='barn')drives.push({lot:l.id,w:4,m:'dirt',pts:[q(0,l.e.z1),q(0,edge(0))]});
  if(!/barn|gas|workshop/.test(t))drives.push({lot:l.id,w:t==='house'?1.2:2.2,m:t==='house'?'sidewalk':'sidewalk',pts:[q(l.front,l.e.z1-.3),q(l.front,edge(l.front))],path:1})}
{const g=lots.find(l=>l.spec.type==='gas');if(g)drives.push({lot:g.id,w:8.6,m:'asphalt',pts:[toW(g,-8.6,10.8),toW(g,8.6,10.8)]})}
const dg=new Map();drives.forEach(d=>{const[a,b]=d.pts,m=d.w/2+1;d.L=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let u=Math.floor((Math.min(a[0],b[0])-m)/CELL);u<=Math.floor((Math.max(a[0],b[0])+m)/CELL);u++)for(let v=Math.floor((Math.min(a[1],b[1])-m)/CELL);v<=Math.floor((Math.max(a[1],b[1])+m)/CELL);v++){const k=key(u,v);if(!dg.has(k))dg.set(k,[]);dg.get(k).push(d)}});
export const driveAt=(x,z,m=0)=>{let best=null;for(const d of dg.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||[]){const[a,b]=d.pts,vx=b[0]-a[0],vz=b[1]-a[1],t=((x-a[0])*vx+(z-a[1])*vz)/(d.L*d.L),q=Math.abs((x-a[0])*vz-(z-a[1])*vx)/d.L;if(t>=-.002&&t<=1.002&&q<=d.w/2+m){if(!best||(best.path&&!d.path))best=d}}return best};

// Main Street has raised walks from x=-100 to 100
const SW=[-104,104],walkW=2.3;
export function groundAt(x,z){const r=roadAt(x,z);if(r&&r.e<=0)return r.r.kind==='track'?(r.r.id==='farm'?'dirt':'gravel'):'asphalt';
  if(pondD(x,z)<0)return'water';if(r&&r.r.kind==='main'&&r.e<walkW+.15&&x>SW[0]&&x<SW[1])return driveAt(x,z)&&!driveAt(x,z).path?'asphalt':'sidewalk';
  const d=driveAt(x,z);if(d)return d.m;if(r&&r.r.kind!=='main'&&r.e<.7)return'gravel';if(pondD(x,z)<.16)return'dirt';
  if(Math.abs(x-corn.x)<corn.w/2&&Math.abs(z-corn.z)<corn.d/2)return'corn';const g=lots.find(l=>l.spec.type==='gas');if(g){const[a,b]=toL(g,x,z);if(Math.abs(a)<9&&b>4&&b<15.4)return'asphalt'}
  if(M&&Math.abs(x)<60&&r&&r.r.kind==='main'&&r.e<5.4)return'sidewalk';
  return forestAt(x,z)>.45?'forest_floor':'grass_ground'}
// 0 = open, 1 = thick forest
export function forestAt(x,z){const r=roadAt(x,z);if(r&&r.e<2.2)return 0;if(pondD(x,z)<.22||driveAt(x,z,1.2))return 0;if(Math.abs(x-corn.x)<corn.w/2+4&&Math.abs(z-corn.z)<corn.d/2+4)return 0;
  let q=99;for(const l of lg.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||[])q=Math.min(q,lotD(l,x,z));if(q<2.6)return 0;
  const town=1-sm(46,92,Math.hypot(x*.8,z*1.15)),n=noise(x/38+11,z/38+63),e=sm(150,196,Math.max(Math.abs(x),Math.abs(z)));let f=sm(.3,.52,n+e*.5-town*.32);f=Math.max(f,e*.95);
  if(q<9)f*=sm(2.6,9,q)*.7;if(r)f*=r.r.id==='forest'?sm(2.2,5,r.e):sm(2.2,9,r.e);return f}

// ---- street furniture
const lamps=[],props=[],cars=[],r0=mul(4242),occ=[];
const G=(x,z)=>heightAt(x,z),okAt=(x,z,m=.6)=>{if(lotAt(x,z,m))return false;const r=roadAt(x,z);if(r&&r.e<.25)return false;const d=driveAt(x,z,.35);if(d)return false;return!occ.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]+m)};
const prop=(k,x,z,yaw,o={},rad=.5)=>{if(!o.force&&!okAt(x,z,rad))return null;occ.push([x,z,rad]);const p={k,p:[+x.toFixed(3),+G(x,z).toFixed(3),+z.toFixed(3)],yaw:+yaw.toFixed(3),...o};delete p.force;props.push(p);return p};
const sideAt=(r,s,side,off)=>{const p=along(r,s),nx=side*-p.dz,nz=side*p.dx;return{x:p.x+nx*(r.w/2+off),z:p.z+nz*(r.w/2+off),yaw:Math.atan2(-nx,-nz)}};
// yaw of a lamp: its arm reaches along local +z, over the road
const lamp=(r,s,side,off,kind,on=1)=>{for(const j of[0,1.2,-1.2,2.4,-2.4,3.6]){const q=sideAt(r,s+j,side,off);if(okAt(q.x,q.z,.35)){occ.push([q.x,q.z,.4]);lamps.push({p:[q.x,G(q.x,q.z),q.z],yaw:q.yaw,h:kind==='town'?5.4:6.2,arm:kind==='town'?.9:1.5,kind,on,c:kind==='town'?'#ffe9cc':'#e6efff',i:kind==='town'?60:80,r:kind==='town'?17:20});return}}};
for(let s=S0-150,k=0;s<S0+150;s+=28,k++)lamp(M,s,k%2?1:-1,.45,Math.abs(s-S0)<104?'town':'road',k===1||k===9?2:1); // on 2 = flickers
for(let s=20;s<S0-155;s+=46)lamp(M,s,1,1.2,'road');for(let s=S0+165;s<M.len-10;s+=46)lamp(M,s,-1,1.2,'road');
{let q=0;for(const r of roads)if(r.kind==='lane')for(let s=24;s<r.len-14;s+=44)lamp(r,s,(q++%2)?1:-1,1,'road',q%7===3?2:q%9===5?0:1);for(const[id,L]of[['forest',[40,130,215]],['farm',[34,70]]])for(const s of L)lamp(W(id),s,1,1,'road',id==='forest'&&s===130?2:1)}
// power poles along the lanes; wires join poles with the same line id in order
for(const id of['main','birch','mill','hill','orchard']){const r=W(id),side=id==='main'?1:id==='mill'?1:-1;let n=0;for(let s=14;s<r.len-6;s+=34)for(const j of[0,2.5,-2.5,5,-5]){const q=sideAt(r,s+j,side,id==='main'?3:2.3);if(okAt(q.x,q.z,.5)){prop('pole',q.x,q.z,q.yaw,{h:8.4,line:id,n:n++},.4);break}}}
for(let s=S0-88;s<S0+90;s+=19)for(const side of[-1,1]){const q=sideAt(M,s+side*4,side,1.9),b=prop('bench',q.x,q.z,q.yaw,{},.95);if(b){const u=sideAt(M,s+side*4+1.6,side,1.95);prop('bin',u.x,u.z,q.yaw,{},.3)}}
for(const[s,side]of[[S0-55,-1],[S0+33,1],[S0+3,-1]]){const q=sideAt(M,s,side,.6);prop('hydrant',q.x,q.z,q.yaw,{},.3)}
for(const[s,side,k]of[[S0-14,-1,'phonebox'],[S0+30,-1,'postbox'],[S0-30,1,'newsbox'],[S0+52,1,'busstop']]){for(const j of[0,2,-2,4,-4,6,-6]){const q=sideAt(M,s+j,side,1.7);if(prop(k,q.x,q.z,q.yaw,{},k==='busstop'?1.6:.6))break}}
// road names and speed signs at junctions
const NM={main:'MAIN ST',birch:'BIRCH LN',mill:'MILL RD',hill:'HILL RD',orchard:'ORCHARD WAY',forest:'FOREST LOOP',farm:'FARM TRACK'};
for(const r of roads){if(r.id==='main')continue;for(const s of[7.5,r.len-7.5]){for(const side of[1,-1]){const q=sideAt(r,s,side,1);if(prop('roadsign',q.x,q.z,q.yaw,{txt:NM[r.id]},.3))break}}if(r.kind==='lane'){const q=sideAt(r,11,-1,.9);prop('stopsign',q.x,q.z,Math.atan2(-along(r,11).dx,-along(r,11).dz)+PI,{},.3)}}
{const q=sideAt(M,30,1,2.4);prop('townsign',q.x,q.z,q.yaw+.9,{txt:'WELCOME TO HOLLOW PINE'},1.8);const v=sideAt(M,M.len-30,-1,2.4);prop('townsign',v.x,v.z,v.yaw+.9,{txt:'WELCOME TO HOLLOW PINE'},1.8);for(const s of[70,M.len-75]){const e=sideAt(M,s,1,1.1);prop('speedsign',e.x,e.z,e.yaw+PI/2,{txt:'25'},.3)}}
// gardens: mailbox, bins, fence, shrubs, and a car on the drive
const CARC=['#5d7386','#8b3a2b','#24382c','#c9c4b5','#2c2c30','#a0714a','#3c4d63','#d8d4c8','#6b4636'];
lots.forEach((l,i)=>{const h=l.spec.type==='house',q=(x,z)=>toW(l,x,z),r=mul(l.seed+9);l.ground=l.spec.type==='barn'?'dirt':h?'grass_ground':'sidewalk';if(!h)return;
  let ze=l.e.z1;while(ze<l.e.z1+30){const e=roadAt(...q(l.front+1.4,ze));if(e&&e.e<1.15)break;ze+=.2}
  prop('mailbox',...q(l.front+1.4,ze),l.yaw,{num:100+i*7},.3);const gx=l.gar?l.gar.x+l.gar.w/2+.1:l.drv>0?l.e.x1+.5:l.e.x0-.5;prop('bin',...q(l.gar?l.e.x1+.5:-Math.sign(l.drv||1)*(-l.e.x0+.4),l.e.z1-3.5),l.yaw,{wheelie:1,c:r()<.5?'#2c4a3a':'#3a3f4a'},.35);
  // fence at the sides and back
  if(r()<.62){const sty=['picket','rail','board'][Math.floor(r()*3)],m=3.2,x0=l.e.x0-m,x1=l.e.x1+m,z0=l.e.z0-5,z1=Math.min(l.e.z1,2);const run=(a,b)=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(L/2.2);for(let j=0;j<n;j++){const t=(j+.5)/n,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],w=q(...p),e=roadAt(...w);if((e&&e.e<1.6)||lotAt(w[0],w[1],.9)||driveAt(w[0],w[1],1.2)||pondD(...w)<.2||occ.some(o=>o[3]!==l.id&&Math.hypot(o[0]-w[0],o[1]-w[1])<o[2]+1.1))continue;const wy=G(...w);const E0=q(a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n),E1=q(a[0]+(b[0]-a[0])*(j+1)/n,a[1]+(b[1]-a[1])*(j+1)/n);occ.push([...w,.3,l.id]);
      props.push({k:'fence',sty,p:[+w[0].toFixed(3),+wy.toFixed(3),+w[1].toFixed(3)],yaw:+Math.atan2(-(E1[1]-E0[1]),E1[0]-E0[0]).toFixed(4),w:+(L/n).toFixed(3),tilt:+Math.atan2(G(...E1)-G(...E0),L/n).toFixed(4),c:sty==='picket'?'#e8e4d8':'#8a7458'})}};run([x0,z1],[x0,z0]);run([x0,z0],[x1,z0]);run([x1,z0],[x1,z1])}
  for(let j=0;j<4;j++){const s=j%2?1:-1,x=l.front+s*(1.7+r()*2.4),z=l.e.z1+.7+r()*.5;const[a,b]=q(x,z);if(okAt(a,b,.4))prop('shrub',a,b,r()*6,{s:+(.7+r()*.5).toFixed(2)},.5)}
  if(r()<.3)prop('woodpile',...q(l.e.x0-.7,l.e.z0+2),l.yaw+PI/2,{},.8);if(r()<.35)prop('picnic',...q((l.e.x0+l.e.x1)/2+r()*3,l.e.z0-3),r()*3,{},1.2);if(r()<.22)prop('swing',...q(l.e.x0+2,l.e.z0-3.4),l.yaw,{},1.6);if(r()<.25)prop('doghouse',...q(l.e.x1-1,l.e.z0-2.4),l.yaw+.3,{},.8);if(r()<.3)prop('birdbath',...q(l.front-3.4,l.e.z1+3),0,{},.4);
  if(r()<.62){const x=l.gar?l.gar.x:l.drv,z=l.e.z1+(l.gar?3.4:3.6),w=q(x,z),e=roadAt(...w);if(x!=null&&(!e||e.e>2.6)){const kd=['sedan','wagon','pickup','van','sedan','sport'][Math.floor(r()*6)];cars.push({kind:kd,color:CARC[Math.floor(r()*CARC.length)],p:[w[0],G(...w),w[1]],yaw:l.yaw+(r()<.7?0:PI)});occ.push([w[0],w[1],2.4])}}});
// cars at the kerb on Main Street (vehicles face -z, so yaw follows the road)
for(const[s,side,kd,c]of[[-52,1,'sedan','#3c4d63'],[-31,-1,'pickup','#8b3a2b'],[-12,-1,'wagon','#a0714a'],[4,1,'sport','#a02a24'],[17,-1,'van','#d8d4c8'],[29,1,'sedan','#24382c'],[39,-1,'police','#e8e8e4'],[56,1,'wagon','#6b7a80']]){const p=along(M,S0+s),nx=side*-p.dz,nz=side*p.dx,o=M.w/2-1.05,x=p.x+nx*o,z=p.z+nz*o;cars.push({kind:kd,color:c,p:[x,G(x,z),z],yaw:Math.atan2(-p.dx*side,-p.dz*side)})}
{const b=lots.find(l=>l.spec.type==='barn');if(b){const w=toW(b,b.e.x1+3,2);if(!lotAt(w[0],w[1],1))cars.push({kind:'tractor',color:'#a8322a',p:[w[0],G(...w),w[1]],yaw:b.yaw+.4});for(const[x,z]of[[-9.5,3],[-9.5,5.2],[-10.6,4]]){const v=toW(b,x,z);prop('haybale',v[0],v[1],r0()*3,{},.9)}const m=toW(b,b.e.x0-9,-9);prop('windmill',m[0],m[1],b.yaw,{h:9},1.8);const t=toW(b,b.e.x1+7,-6);prop('silo',t[0],t[1],0,{h:9,r:2.1},2.4)}
 const g=lots.find(l=>l.spec.type==='workshop');if(g){for(const[x,z]of[[7.6,-2],[7.9,1]]){const w=toW(g,x,z);if(!lotAt(w[0],w[1],.6)&&!(roadAt(...w)?.e<1))cars.push({kind:'sedan',color:'#6b5a4a',p:[w[0],G(...w),w[1]],yaw:g.yaw+.2,wreck:1})}}
 const c=lots.find(l=>l.spec.type==='church');if(c)for(let i=0;i<22;i++){const w=toW(c,c.e.x1+3+(i%5)*2.1,-7+Math.floor(i/5)*2.6);prop('grave',w[0]+r0()*.2,w[1],c.yaw+r0()*.16-.08,{v:i%4},.5)}}
for(let a=0;a<9;a++){const t=a/9*2*PI+.4,x=pond.x+Math.cos(t)*pond.rx*1.32,z=pond.z+Math.sin(t)*pond.rz*1.36;if(a===2||a===6)prop('bench',x,z,Math.atan2(pond.x-x,pond.z-z),{},.9);else prop('reeds',pond.x+Math.cos(t)*pond.rx*1.02,pond.z+Math.sin(t)*pond.rz*1.02,t,{force:1,s:1+r0()*.5},.7)}
{const x=pond.x+pond.rx*.98,z=pond.z+2;props.push({k:'jetty',p:[x,waterY+.35,z],yaw:PI/2,w:1.6,l:6})}
// camps in the forest
for(const[x,z]of[[92,-150],[-6,-172],[172,40]]){if(okAt(x,z,3)){prop('tent',x,z,r0()*6,{},1.8);prop('campfire',x+3.2,z+.8,0,{},.8);prop('logseat',x+3.4,z+2.5,.2,{},.8)}}

const sp=along(M,S0-6);
export const TOWN={size:SIZE,roads,lots,lamps,props,cars,drives,pond:{...pond,y:waterY,inside:(x,z)=>pondD(x,z)<0},corn,walks:{x0:SW[0],x1:SW[1],w:walkW},spawn:{p:[sp.x-sp.dz*2.5,G(sp.x,sp.z),sp.z+sp.dx*2.5],yaw:Math.atan2(-sp.dx,-sp.dz)}};
// Every building with its world position. Same result each time unless an rng is passed in.
export function buildTown(rng){return lots.map(l=>{const b=makeBuilding({...l.spec,id:l.id,rng:rng?mul(Math.floor(rng()*1e9)):mul(l.seed)});b.id=l.id;b.pos=[l.x,l.y,l.z];b.yaw=l.yaw;b.lot=l;return b})}
