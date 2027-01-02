// The town: roads, lots, water, fields, ground shape and everything that stands outdoors. Data and
// functions only. x runs east, z runs south, y is up, metres. The green on Main Street is at the origin.
// Yards (fences, sheds, gardens) and woods are worked out only for the part of town somebody asks for.
import {KNOWN} from './known.js';
import {cover} from './maps/cover.js';
import {PLANS,buildPlan} from './plans.js';
import {layLine} from './railline.js';
import {SPEC as MP} from './maps/index.js'; // null in Hollow Pine; another map brings its own streets, land and lots
const PI=Math.PI,SIZE=MP?MP.size:1500,HALF=SIZE/2,KS=SIZE/1500,{min,max,abs,floor,atan2,cos,sin,sqrt}=Math,hypot=(a,b)=>sqrt(a*a+b*b); // much faster than Math.hypot, and the land is asked millions of times
export const mul=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const sm=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const hash=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const vn=(x,z)=>{const i=floor(x),j=floor(z),f=x-i,g=z-j,u=f*f*(3-2*f),v=g*g*(3-2*g);return(hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v};
export const noise=(x,z)=>vn(x,z)*.55+vn(x*2.1+17,z*2.1+5)*.3+vn(x*4.3+3,z*4.3+31)*.15;
const CELL=14,key=(i,j)=>i*4096+j,cellOf=(x,z)=>key(floor(x/CELL),floor(z/CELL));
const gridAdd=(g,x0,x1,z0,z1,o)=>{for(let u=floor(x0/CELL);u<=floor(x1/CELL);u++)for(let v=floor(z0/CELL);v<=floor(z1/CELL);v++){const k=key(u,v),a=g.get(k);if(a)a.push(o);else g.set(k,[o])}};
const NONE=[];

// ------------------------------------------------------------------ roads
// w: width kerb to kerb. walk: [grass verge, pavement width]. mark: lane paint. kerb: stone kerb
const KIND={main:{w:11.5,walk:[0,3],mark:'double',kerb:1},avenue:{w:9,walk:[2,1.6],mark:'dash',kerb:1},road:{w:7.4,mark:'edge'},street:{w:7.6,walk:[2.2,1.5],mark:'none',kerb:1},drive:{w:7,walk:null,mark:'none',kerb:1},lane:{w:5.8,mark:'none'},track:{w:3.6,mark:'none'},...MP?.kinds};
const roads=[],byId={};
// centripetal Catmull-Rom, resampled every ~3 m
function spline(c){const P=[],n=c.length,g=i=>i<0?[2*c[0][0]-c[1][0],2*c[0][1]-c[1][1]]:i>=n?[2*c[n-1][0]-c[n-2][0],2*c[n-1][1]-c[n-2][1]]:c[i];
  for(let i=0;i<n-1;i++){const a=g(i-1),b=g(i),d=g(i+1),e=g(i+2),dt=(p,q)=>Math.sqrt(hypot(p[0]-q[0],p[1]-q[1]))||1e-3,t1=dt(a,b),t2=t1+dt(b,d),t3=t2+dt(d,e),K=max(4,Math.ceil(hypot(d[0]-b[0],d[1]-b[1])));
    for(let j=0;j<K;j++){const t=t1+(t2-t1)*j/K;P.push([0,1].map(q=>{const A1=a[q]*(t1-t)/t1+b[q]*t/t1,A2=b[q]*(t2-t)/(t2-t1)+d[q]*(t-t1)/(t2-t1),A3=d[q]*(t3-t)/(t3-t2)+e[q]*(t-t2)/(t3-t2),B1=A1*(t2-t)/t2+A2*t/t2,B2=A2*(t3-t)/(t3-t1)+A3*(t-t1)/(t3-t1);return B1*(t2-t)/(t2-t1)+B2*(t-t1)/(t2-t1)}))}}
  P.push(c[n-1]);
  for(let k=0;k<14;k++)for(let i=2;i<P.length-2;i++){P[i]=[(P[i-1][0]+2*P[i][0]+P[i+1][0])/4,(P[i-1][1]+2*P[i][1]+P[i+1][1])/4]}
  let L=0;const cu=[0];for(let i=1;i<P.length;i++)cu.push(L+=hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));const m=max(2,Math.round(L/3)),out=[];let k=0;for(let i=0;i<=m;i++){const s=L*i/m;while(k<P.length-2&&cu[k+1]<s)k++;const t=(s-cu[k])/(cu[k+1]-cu[k]||1);out.push([P[k][0]+(P[k+1][0]-P[k][0])*t,P[k][1]+(P[k+1][1]-P[k][1])*t])}return out}
const nearOn=(r,p)=>{let b=1e9,o=null;for(let i=1;i<r.pts.length;i++){const A=r.pts[i-1],B=r.pts[i],vx=B[0]-A[0],vz=B[1]-A[1],L=hypot(vx,vz),t=min(1,max(0,((p[0]-A[0])*vx+(p[1]-A[1])*vz)/(L*L))),x=A[0]+vx*t,z=A[1]+vz*t,d=hypot(p[0]-x,p[1]-z);if(d<b){b=d;o={x,z,dx:vx/L,dz:vz/L,s:r.cum[i-1]+L*t}}}return o};
// a: / b: name the road an end meets. The end is moved onto it and arrives square to it.
function road(id,name,kind,ctrl,o={}){let c=ctrl.map(p=>[...p]);const K=KIND[kind],r={id,name,kind,...K,...o,nodes:[]};
  const snap=(ref,rev)=>{const t=byId[ref];if(rev)c.reverse();const h=nearOn(t,c[0]),nx=-h.dz,nz=h.dx,q=c[1],sgn=Math.sign((q[0]-h.x)*nx+(q[1]-h.z)*nz)||1;c[0]=[h.x,h.z];const l=t.w/2+13;if(hypot(q[0]-h.x,q[1]-h.z)>l*1.7)c.splice(1,0,[h.x+nx*sgn*l,h.z+nz*sgn*l]);if(rev)c.reverse();r.nodes.push({s:rev?1:0,to:ref,ts:h.s});t.nodes.push({ts:h.s,by:id})};
  if(o.a)snap(o.a,0);if(o.b)snap(o.b,1);r.pts=spline(c);r.cum=[0];for(let i=1;i<r.pts.length;i++)r.cum.push(r.cum[i-1]+hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]));r.len=r.cum.at(-1);
  if(o.bulb){const e=r.pts.at(-1);r.disc={x:e[0],z:e[1],R:o.bulb};r.cut=r.pts.filter(p=>hypot(p[0]-e[0],p[1]-e[1])>o.bulb-1.5).length-1}
  roads.push(r);byId[id]=r;return r}
if(MP)MP.roads(road,byId);else{
road('main','MAIN ST','main',[[-750,128],[-640,112],[-540,78],[-440,42],[-330,8],[-210,-8],[-100,-2],[0,5],[100,3],[215,-12],[330,-8],[440,22],[545,42],[650,34],[750,6]]);
road('north','NORTH RD','avenue',[[62,4],[62,-50],[64,-110],[76,-195],[98,-300],[92,-410],[122,-530],[104,-640],[118,-750]],{a:'main'});
road('mill','MILL RD','avenue',[[-108,-2],[-102,80],[-118,180],[-98,290],[-62,400],[-86,520],[-52,640],[-70,750]],{a:'main'});
road('court','COURT ST','street',[[-62,1],[-62,-55],[-66,-112],[-82,-200],[-70,-275],[-88,-345],[-50,-412],[20,-428],[96,-408]],{a:'main',b:'north'});
road('square','COURTHOUSE SQ','street',[[-65,-98],[0,-95],[63,-98]],{a:'court',b:'north'});
// north-west: old Victorian streets
road('maple','MAPLE AVE','street',[[-68,-140],[-150,-128],[-250,-122],[-345,-104],[-428,-58],[-452,46]],{a:'court',b:'main'});
road('walnut','WALNUT ST','street',[[-82,-212],[-170,-206],[-270,-203],[-370,-186],[-455,-146],[-505,-70],[-520,72]],{a:'court',b:'main'});
road('ferry','FERRY ST','street',[[-262,-122],[-256,-160],[-262,-203]],{a:'maple',b:'walnut'});
// north-east: colonials, then the modern hillside
road('linden','LINDEN AVE','street',[[66,-136],[150,-126],[250,-134],[345,-122],[418,-78],[446,24]],{a:'north',b:'main'});
road('ridge','RIDGE RD','drive',[[92,-262],[180,-240],[290,-250],[395,-234],[490,-190],[545,-118],[552,-40],[560,38]],{a:'north',b:'main'});
road('summit','SUMMIT CT','drive',[[300,-250],[312,-300],[360,-338],[430,-350],[494,-326]],{a:'ridge',bulb:11});
road('vista','VISTA CT','drive',[[185,-240],[176,-292],[196,-352],[250,-392]],{a:'ridge',bulb:11});
// south: brick and row houses by the centre, bungalows, then ranch loops
road('orchard','ORCHARD DR','avenue',[[318,-8],[322,80],[342,175],[330,262],[292,332],[205,376],[80,388],[-66,384]],{a:'main',b:'mill'});
road('water','WATER ST','street',[[-102,84],[-20,90],[70,86],[170,78],[250,84],[322,88]],{a:'mill',b:'orchard'});
road('cherry','CHERRY ST','street',[[-116,170],[-30,170],[60,166],[160,160],[250,168],[340,172]],{a:'mill',b:'orchard'});
road('depot','DEPOT ST','street',[[118,2],[116,44],[120,83]],{a:'main',b:'water'});
road('sunset','SUNSET LOOP','drive',[[324,96],[410,92],[492,112],[545,170],[540,240],[480,282],[400,272],[332,248]],{a:'orchard',b:'orchard'});
road('meadow','MEADOW CT','drive',[[338,178],[390,180],[442,188]],{a:'orchard',bulb:11});
road('fairway','FAIRWAY DR','drive',[[508,124],[552,104],[604,122],[644,172],[650,232]],{a:'sunset',bulb:11.5});
road('valley','VALLEY LOOP','drive',[[318,292],[390,322],[474,334],[526,386],[506,452],[424,476],[336,458],[262,350]],{a:'orchard',b:'orchard'});
road('robin','ROBIN CT','drive',[[498,446],[550,486],[604,494]],{a:'valley',bulb:11});
road('school','SCHOOL ST','street',[[120,386],[128,450],[112,526],[30,566],[-72,548]],{a:'orchard',b:'mill'});
// south-west: the lake
road('lake','LAKE RD','lane',[[-118,186],[-180,160],[-250,118],[-320,92],[-405,100],[-478,140],[-520,215],[-516,300],[-470,378],[-392,424],[-300,436],[-205,418],[-140,386],[-66,392]],{a:'mill',b:'mill'});
road('cove','COVE LN','lane',[[-392,92],[-388,68],[-374,18]],{a:'lake',b:'main'});
road('pine','PINE LN','lane',[[-420,414],[-440,470],[-420,540],[-350,572],[-270,560],[-200,520],[-84,510]],{a:'lake',b:'mill'});
// farm country
road('dairy','DAIRY RD','road',[[-604,102],[-616,0],[-606,-110],[-625,-240],[-600,-380],[-520,-480],[-400,-520],[-250,-560],[-90,-596],[108,-620]],{a:'main',b:'north'});
road('county','COUNTY RD','road',[[676,30],[690,130],[684,260],[700,400],[660,540],[560,610],[400,640],[200,660],[-60,660]],{a:'main',b:'mill'});

byId.main.built=[-598,692]; // x range with pavements and kerbs
}
export function along(r,s){s=min(r.len,max(0,s));const n=r.pts.length-1;let i=min(n,floor(s/r.len*n)+1);while(i<n&&r.cum[i]<s)i++;while(i>1&&r.cum[i-1]>s)i--;const a=r.pts[i-1],b=r.pts[i],t=(s-r.cum[i-1])/(r.cum[i]-r.cum[i-1]||1),L=hypot(b[0]-a[0],b[1]-a[1])||1;return{x:a[0]+(b[0]-a[0])*t,z:a[1]+(b[1]-a[1])*t,dx:(b[0]-a[0])/L,dz:(b[1]-a[1])/L}}
const rg=new Map();
for(const r of roads){for(let i=1;i<r.pts.length;i++){const a=r.pts[i-1],b=r.pts[i],m=CELL;r.idx=roads.indexOf(r);const vx=b[0]-a[0],vz=b[1]-a[1];gridAdd(rg,min(a[0],b[0])-m,max(a[0],b[0])+m,min(a[1],b[1])-m,max(a[1],b[1])+m,{r,ax:a[0],az:a[1],vx,vz,q:1/(vx*vx+vz*vz||1),i})}if(r.disc){const d=r.disc,m=d.R+CELL;gridAdd(rg,d.x-m,d.x+m,d.z-m,d.z+m,{r,disc:d})}}
// nearest edge of each road round a point, closest first: [{r,e,x,z,s}]
const _E=new Float64Array(64);
export function roadsAt(x,z){const L=rg.get(cellOf(x,z));if(!L)return NONE;const out=[];for(const g of L){let e,px,pz,s=0;if(g.disc){const d=hypot(x-g.disc.x,z-g.disc.z);e=d-g.disc.R;px=x;pz=z;s=g.r.len}else{let t=((x-g.ax)*g.vx+(z-g.az)*g.vz)*g.q;t=t<0?0:t>1?1:t;px=g.ax+g.vx*t;pz=g.az+g.vz*t;e=hypot(x-px,z-pz)-g.r.w/2;s=g.i-1+t}
    let o=null;for(const k of out)if(k.r===g.r){o=k;break}if(!o)out.push({r:g.r,e,x:px,z:pz,s});else if(e<o.e){o.e=e;o.x=px;o.z=pz;o.s=s}}
  if(out.length>1)out.sort((a,b)=>a.e-b.e);return out}
// {e: distance to the kerb (negative on the road) with rounded corners, r, d, x, z, all}
export function roadAt(x,z){const o=roadsAt(x,z);if(!o.length)return null;const a=o[0];return{e:min(a.e,edgeAt(x,z,a.e)),d:a.e+a.r.w/2,r:a.r,x:a.x,z:a.z,all:o}}
// The blend that rounds the corners. It must stay the same as the one in terrain.js (KV[0], FV[0]), or kerbs leave their road
const RK=.42,RF=10,RC=Math.exp(-RK*RF);
function edgeAt(x,z,e0){if(e0>9.5)return e0;const L=rg.get(cellOf(x,z)),A=[],B=[];let S=0;for(const g of L){let d;if(g.disc)d=g.disc.R-hypot(x-g.disc.x,z-g.disc.z);else{if(g.r.cut&&g.i>g.r.cut)continue;let t=((x-g.ax)*g.vx+(z-g.az)*g.vz)*g.q,o=0;const n=g.r.cut||g.r.pts.length-1;if(t<0){if(g.i===1)o=t;t=0}else if(t>1){if(g.i===n)o=1-t;t=1}
      if(o){const l=hypot(g.vx,g.vz),u=abs((x-g.ax)*g.vz-(z-g.az)*g.vx)/l;d=min(g.r.w/2-u,o*l)}else d=g.r.w/2-hypot(x-g.ax-g.vx*t,z-g.az-g.vz*t);const k=A.indexOf(g.r);if(k<0){A.push(g.r);B.push(d)}else B[k]=max(B[k],d);continue}S+=max(0,Math.exp(RK*min(d,4))-RC)}
  for(const d of B)S+=max(0,Math.exp(RK*min(d,4))-RC);return S>0?-Math.log(S+RC)/RK:e0}
for(const r of roads)for(const n of r.nodes)n.r=r;

// ------------------------------------------------------------------ water
const lake=MP?MP.lake:{x:-322,z:258,rx:128,rz:98};
const lakeD=MP?.coast?MP.coast(vn,HALF):(x,z)=>{const dx=(x-lake.x)/lake.rx,dz=(z-lake.z)/lake.rz,q=hypot(dx,dz);if(q>1.7)return(q-1)*lake.rz;const a=atan2(dz,dx);return(q-(1+.1*sin(a*2+.6)+.07*sin(a*3+2)+.035*sin(a*7+1)))*lake.rz}; // metres, roughly
const creekPts=MP?MP.creeks.map(spline):[spline([[-700,-750],[-672,-640],[-700,-520],[-668,-400],[-690,-270],[-655,-150],[-668,-40],[-640,60],[-590,150],[-545,220],[-440,250]]),spline([[-250,300],[-205,350],[-160,440],[-120,470],[-20,492],[40,512],[170,560],[250,610],[330,690],[360,750]])];
const cg=new Map();creekPts.forEach((p,c)=>{for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],m=26,vx=b[0]-a[0],vz=b[1]-a[1];gridAdd(cg,min(a[0],b[0])-m,max(a[0],b[0])+m,min(a[1],b[1])-m,max(a[1],b[1])+m,{c,i,ax:a[0],az:a[1],vx,vz,q:1/(vx*vx+vz*vz)})}});
const creekW=(x,z)=>MP?.creekW?MP.creekW(x,z,vn):2.3+1.3*vn(x/31+5,z/31+8);
export const creekAt=(x,z)=>{const L=cg.get(cellOf(x,z));if(!L)return null;let b=1e9,o=null,T=0;for(const g of L){let t=((x-g.ax)*g.vx+(z-g.az)*g.vz)*g.q;t=t<0?0:t>1?1:t;const d=hypot(x-g.ax-g.vx*t,z-g.az-g.vz*t);if(d<b){b=d;o=g;T=t}}return{d:b-creekW(x,z),c:o.c,s:o.i-1+T}};
// lagoons in the free land between the streets: a clear one with pale sand, a dark one in the wood, a pool under a small fall
const lagoons=MP?[]:[
 {id:'blue',name:'Turquoise Lagoon',x:48,z:444,r:27,depth:4.6,beach:4.2,ph:[.4,2.1,.9],kind:0},
 {id:'black',name:'Blackwood Lagoon',x:-168,z:72,r:23,depth:5.8,beach:2.4,ph:[2.2,.3,4.],kind:1},
 {id:'falls',name:'Mossfall Pool',x:156,z:-432,r:12,depth:3.4,beach:1.4,ph:[1.1,4.,2.],kind:2}];
const lgR=(l,a)=>l.r*(1+.15*sin(a*2+l.ph[0])+.09*sin(a*3+l.ph[1])+.035*sin(a*7+l.ph[2]));
const lagoonD=(l,x,z)=>{const dx=x-l.x,dz=z-l.z,q=hypot(dx,dz);return q>l.r*1.35+40?99:q-lgR(l,atan2(dz,dx))};
// the lagoon round this point and the distance to its shore, or null further than 40 m away
let lgOn=0; // homes are laid out first, as if there were none, so that adding a lagoon moves no house
export const lagoonAt=(x,z)=>{if(lgOn)for(const l of lagoons){if(abs(x-l.x)+abs(z-l.z)>120)continue;const d=lagoonD(l,x,z);if(d<40)return{l,d}}return null};
// distance to open water, metres; negative in the water
// height of the water surface here, or null on dry land
export const waterTop=(x,z)=>{if(lakeD(x,z)<0)return MP?.ice?null:LY;const g=lagoonAt(x,z);if(g&&g.d<.5)return g.l.y;const c=creekAt(x,z);return c&&c.d<.5?creekLevel(c):null};
export const waterD=(x,z)=>{const c=creekAt(x,z);return min(lakeD(x,z),lagoonAt(x,z)?.d??99,c?c.d:99)};

// ------------------------------------------------------------------ land
// smooth land that roads can follow, with a rise to the north-east and hills round the rim
const land=MP?(x,z)=>MP.land(x,z,vn,sm):(x,z)=>{const r=max(abs(x),abs(z))*.6+hypot(x,z)*.4,q=(x-430)/300,p=(z+440)/210;return(vn(x/210+4.2,z/210+9.1)-.5)*7+(vn(x/115+31,z/115+3)-.5)*2.6+17*Math.exp(-q*q-p*p)-4.5*Math.exp(-((x-lake.x)**2+(z-lake.z)**2)/62000)+sm(520,760,r)*8};
// coarse map of the distance to the nearest road, so the hills at the rim open into valleys where a road runs through
const RN=161,RD=new Float32Array(RN*RN).fill(400),RS=(SIZE+100)/(RN-1);
{for(const r of roads)for(let i=0;i<r.pts.length;i++){const u=(r.pts[i][0]+HALF+50)/RS,v=(r.pts[i][1]+HALF+50)/RS;for(let a=max(0,floor(u)-1);a<=min(RN-1,floor(u)+2);a++)for(let b=max(0,floor(v)-1);b<=min(RN-1,floor(v)+2);b++){const o=b*RN+a;RD[o]=min(RD[o],hypot(a-u,b-v)*RS)}}
 const D2=RS*1.414;for(let j=0;j<RN;j++)for(let i=0;i<RN;i++){const o=j*RN+i;if(i)RD[o]=min(RD[o],RD[o-1]+RS);if(j)RD[o]=min(RD[o],RD[o-RN]+RS,i?RD[o-RN-1]+D2:400,i<RN-1?RD[o-RN+1]+D2:400)}
 for(let j=RN-1;j>=0;j--)for(let i=RN-1;i>=0;i--){const o=j*RN+i;if(i<RN-1)RD[o]=min(RD[o],RD[o+1]+RS);if(j<RN-1)RD[o]=min(RD[o],RD[o+RN]+RS,i<RN-1?RD[o+RN+1]+D2:400,i?RD[o+RN-1]+D2:400)}}
const roadD=(x,z)=>{const f=min(RN-1.001,max(0,(x+HALF+50)/RS)),g=min(RN-1.001,max(0,(z+HALF+50)/RS)),i=floor(f),j=floor(g),u=f-i,v=g-j,o=j*RN+i;return(RD[o]*(1-u)+RD[o+1]*u)*(1-v)+(RD[o+RN]*(1-u)+RD[o+RN+1]*u)*v};
let rail=null; // the railway (railline.js), once roads and creeks are known. Homes are laid out without it: it goes where none of them is
const rough=(x,z)=>{const r=max(abs(x),abs(z))*.65+hypot(x,z)*.35,a=sm(600*KS,800*KS,r);if(MP?.rough)return MP.rough(x,z,{noise,sm,roadD,a});return(noise(x/38+40,z/38+2)-.5)*1.3+(a>0?a*34*(.35+noise(x/120+8,z/120+21))*(.04+.96*sm(8,115,roadD(x,z)))*(rail?hill(rail.near(x,z)):1):0)};
// the line runs through open land: the hills of the rim begin on its far side
const hill=o=>o&&o.d>0?.1+.9*sm(5,62,o.d):.1;
let LY=1e9;for(let i=0;i<48;i++){const a=i/48*2*PI;LY=min(LY,land(lake.x+cos(a)*lake.rx*1.12,lake.z+sin(a)*lake.rz*1.12))}LY-=.35;if(MP?.lake.y!=null)LY=MP.lake.y;
export const waterY=LY;
// each lagoon lies a little under the lowest point of its rim; up: the way the land rises
for(const l of lagoons){let m=1e9,b=-1e9;for(let i=0;i<48;i++){const a=i/48*2*PI,R=lgR(l,a)*1.2+2,h=land(l.x+cos(a)*R,l.z+sin(a)*R);m=min(m,h);if(h>b){b=h;l.up=a}}l.y=m-.35}
// creek surface: always downhill, meeting the lake level
const creekY=creekPts.map((p,c)=>{const y=p.map(q=>land(...q)-1.15);if(c===0){let m=1e9;for(let i=0;i<y.length;i++){m=min(m,y[i]);y[i]=max(m,LY)}}else{let m=LY;for(let i=0;i<y.length;i++){m=min(m,y[i]);y[i]=m}}for(let k=0;k<10;k++)for(let i=1;i<y.length-1;i++)y[i]=(y[i-1]+2*y[i]+y[i+1])/4;return y});
const creekLevel=o=>{const y=creekY[o.c],i=min(y.length-2,floor(o.s));return y[i]+(y[i+1]-y[i])*(o.s-i)};
if(!MP)rail=layLine({land,byId,creekAt,creekLevel});export const RAIL=rail;
// metres to the middle of the track, 99 where there is none near
export const railD=(x,z)=>{const o=rail&&rail.near(x,z);return o?abs(o.d):99};
// bridges: where a road crosses the creek
const bridges=[];for(const r of roads)for(let s=3,was=9;s<r.len;s+=1){const p=along(r,s),c=creekAt(p.x,p.z),d=c?c.d:9;if(d<0&&was>=0){let e=s;while(e<r.len&&(creekAt(along(r,e).x,along(r,e).z)?.d??9)<0)e++;const m=along(r,(s+e)/2),l=e-s+7;bridges.push({road:r.id,x:m.x,z:m.z,y:land(m.x,m.z),yaw:atan2(m.dx,m.dz),l,w:r.w+(r.walk?2*(r.walk[0]+r.walk[1])+.9:1.6),s0:(s+e)/2-l/2,s1:(s+e)/2+l/2});s=e+4;was=9;continue}was=d}
export const bridgeAt=(x,z,m=0)=>{for(const b of bridges){const dx=x-b.x,dz=z-b.z;if(abs(dx)+abs(dz)>40)continue;const c=cos(b.yaw),s=sin(b.yaw);if(abs(dx*c-dz*s)<b.w/2+m&&abs(dx*s+dz*c)<b.l/2+m)return b}return null};

// ------------------------------------------------------------------ set pieces: rectangles kept free of homes
const areas=[],area=(k,x,z,w,d,yaw=0,o={})=>{const a={k,x,z,w,d,yaw,e:{x0:-w/2,x1:w/2,z0:-d/2,z1:d/2},...o};areas.push(a);return a};
const toL=(l,x,z)=>{const c=cos(l.yaw),s=sin(l.yaw),dx=x-l.x,dz=z-l.z;return[dx*c-dz*s,dx*s+dz*c]},toW=(l,x,z)=>{const c=cos(l.yaw),s=sin(l.yaw);return[l.x+x*c+z*s,l.z-x*s+z*c]};
const rectD=(l,e,x,z)=>{const[a,b]=toL(l,x,z),dx=max(e.x0-a,0,a-e.x1),dz=max(e.z0-b,0,b-e.z1);return hypot(dx,dz)};
const cornersE=(l,e,m=0)=>[[e.x0-m,e.z0-m],[e.x1+m,e.z0-m],[e.x1+m,e.z1+m],[e.x0-m,e.z1+m]].map(([a,b])=>toW(l,a,b));
const green=MP?null:area('green',0,-45,106,76);
if(!MP)area('park',-190,250,64,120,.06);
if(!MP)area('playground',-190,222,22,16,.06);
if(!MP)area('schoolyard',100,318,118,62,0);
if(!MP)area('ballfield',100,240,104,82,.02);
if(!MP)area('cemetery',-160,-360,86,62,-.1);
const FIELDS=MP?MP.fields||[]:[['corn',-714,10,54,170,.03],['wheat',-430,-330,190,110,.3],['corn',-420,-610,190,96,.2],['pasture',-180,-650,170,110,.12],['corn',365,-630,220,130,.05],['wheat',610,-470,150,200,.1],['pasture',694,-150,80,190,0],['corn',600,370,96,150,.05],['wheat',330,556,210,84,.08],['corn',-240,662,250,110,0],['pasture',-560,560,190,150,.1],['wheat',-640,330,120,190,.1],['corn',540,690,190,80,.0],['wheat',200,-590,130,70,-.05]];
for(const f of FIELDS)area('field',f[1],f[2],f[3],f[4],f[5],{crop:f[0]});
MP?.areas?.(area);
const ag=new Map();for(const a of areas){const R=hypot(a.w,a.d)/2+4;gridAdd(ag,a.x-R,a.x+R,a.z-R,a.z+R,a)}
export const areaAt=(x,z,m=0)=>{let b=null;for(const a of ag.get(cellOf(x,z))||NONE)if(rectD(a,a.e,x,z)<=m&&(!b||a.w*a.d<b.w*b.d))b=a;return b};

// ------------------------------------------------------------------ lots
const lots=[],lg=new Map(),byKey=Object.keys(PLANS),tagged={};for(const k of byKey)for(const t of PLANS[k].area)(tagged[t]||(tagged[t]=[])).push(k);
const anyHome=byKey.filter(k=>PLANS[k].spec.type==='house'&&!PLANS[k].area.some(t=>t==='cabin'||t==='lodge'));
const FALL={townhall:['police','church'],school:['police','townhall','library'],library:['books','police'],firehouse:['workshop','police'],bank:['pharmacy','books'],bakery:['laundry','books'],cafe:['diner','bar'],motel:['police'],clinic:['pharmacy'],barber:['laundry'],toys:['books'],clothes:['books'],theater:['bar'],post:['police'],greenhouse:['workshop'],suburb:['colonial'],bandstand:[]};
const plansFor=t=>{if(tagged[t])return tagged[t];if(MP?.exact&&PLANS[t])return[t];for(const f of FALL[t]||[])if(tagged[f])return tagged[f];return/^[a-z]+$/.test(t)&&FALL[t]?tagged.shop||anyHome:anyHome};
const hit=(A,B)=>{for(const P of[A,B])for(let i=0;i<2;i++){const a=P[i],b=P[i+1],nx=b[1]-a[1],nz=a[0]-b[0];let p0=1e9,p1=-1e9,q0=1e9,q1=-1e9;for(const p of A){const d=p[0]*nx+p[1]*nz;p0=min(p0,d);p1=max(p1,d)}for(const q of B){const d=q[0]*nx+q[1]*nz;q0=min(q0,d);q1=max(q1,d)}if(p1<=q0||q1<=p0)return false}return true};
const boxOf=c=>{let a=1e9,b=-1e9,d=1e9,e=-1e9;for(const p of c){a=min(a,p[0]);b=max(b,p[0]);d=min(d,p[1]);e=max(e,p[1])}return[a,b,d,e]};
const used={};
const R0=mul(20261223);
// pick a plan that suits the street, unlike the houses next to it
function choose(tag,recent,maxW=99){const L=plansFor(tag);let best=null,bs=-1;for(let i=0;i<9;i++){const k=L[floor(R0()*L.length)],P=PLANS[k],e=P.e;if(e.x1-e.x0>maxW)continue;const fam=(P.spec.style||P.spec.type)+'';const s=(P.w||1)*R0()/(1+(used[k]||0)*.35)*(recent.includes(k)?.02:1)*(recent.some(q=>PLANS[q].spec.style===fam)?.35:1);if(s>bs){bs=s;best=k}}return best||L[0]}
function tryLot(r,s,side,plan,o){const P=PLANS[plan],p=along(r,s),nx=side*-p.dz,nz=side*p.dx,off=r.w/2+(r.walk&&o.set<20?0:0)+o.set+P.e.z1,gap=o.gap??3,back=o.back??9;
  const l={plan,x:p.x+nx*off,z:p.z+nz*off,yaw:atan2(-nx,-nz),e:P.e,front:P.front||0,gar:P.gar,kind:P.spec.type,road:r.id,s,side,setback:o.set,tag:o.tag,...(o.sea?{sea:1}:{})};
  // the parcel: house, side yards, back yard and the front down to the pavement
  l.pz={x0:P.e.x0-gap,x1:P.e.x1+gap,z0:P.e.z0-back,z1:o.front!=null?P.e.z1+o.front:P.e.z1+o.set-(r.walk?r.walk[0]+r.walk[1]:.8)};
  const C=cornersE(l,l.pz),B=boxOf(C);if(B[0]<-HALF+30||B[1]>HALF-30||B[2]<-HALF+30||B[3]>HALF-30)return null;
  const seen=new Set();for(let u=floor(B[0]/CELL);u<=floor(B[1]/CELL);u++)for(let v=floor(B[2]/CELL);v<=floor(B[3]/CELL);v++)for(const k of lg.get(key(u,v))||NONE){if(seen.has(k))continue;seen.add(k);if(hit(C,k.C))return null}
  for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){const[x,z]=toW(l,l.pz.x0+(l.pz.x1-l.pz.x0)*i/6,l.pz.z0+(l.pz.z1-l.pz.z0)*j/6);const q=roadsAt(x,z)[0];if(q&&q.e<(q.r===r?-.4+(r.walk&&j===6?0:0):(q.r.walk?q.r.walk[0]+q.r.walk[1]-.3:.8)))return null;if(waterD(x,z)<(o.wd??5))return null;const a=areaAt(x,z,1);if(a&&a.k!==o.in)return null}
  // the building itself keeps its distance even on the inside of a bend
  for(const[x,z]of cornersE(l,P.e,.2)){const q=roadsAt(x,z)[0];if(q&&q.e<(q.r===r?o.set*.55:3.2))return null}
  if(o.dry)return l;l.C=C;gridAdd(lg,B[0]-9,B[1]+9,B[2]-9,B[3]+9,l);l.id='b'+lots.length;lots.push(l);used[plan]=(used[plan]||0)+1;l.pi=(used[plan]*3+floor(R0()*2))%P.pals.length;l.pal=P.pals[l.pi];l.seed=1000+lots.length*37;return l}
// fill one side of a street with neighbours that share side boundaries
let mute=!!MP; // Hollow Pine's own lines below place nothing on another map
function fill(id,side,s0,s1,tags,o){if(mute)return 0;const r=byId[id],recent=[];let s=s0,n=0;if(s1<=0)s1=r.len+s1;
  while(s<s1){const tag=Array.isArray(tags)?tags[n%tags.length]:tags,pl=choose(tag,recent,o.maxW),P=PLANS[pl],g=o.gap??3,hw=-P.e.x0+g;let l=null;
    // walk forward until it fits, trying a slightly deeper or shallower front
    for(let t=0;t<(o.reach??14)&&!l;t+=1){const c=s+(side>0?(P.e.x1+g):hw)+t;if(c>s1)break;l=tryLot(r,c,side,pl,{...o,tag,set:o.set+(o.vary?R0()*o.vary:0)});if(l){s=c+(side>0?hw:(P.e.x1+g))+.05}}
    if(l){n++;recent.push(pl);if(recent.length>4)recent.shift()}else s+=(o.reach??14)*.5;if(o.count&&n>=o.count)break}return n}
// a building on a spot of its own, away from any road: the castle's parts stand where the map says. y: its floor, else the ground there
const putLot=(plan,x,z,yaw,o={})=>{const P=PLANS[plan],e=P.e,l={plan,x,z,yaw,e,front:P.front||0,gar:null,kind:P.spec.type,road:roads[0].id,s:0,side:1,setback:30,tag:o.tag||plan,pz:{x0:e.x0-.6,x1:e.x1+.6,z0:e.z0-.6,z1:e.z1+.6},y0:o.y??land(x,z)},C=cornersE(l,l.pz),B=boxOf(C);
  l.C=C;gridAdd(lg,B[0]-9,B[1]+9,B[2]-9,B[3]+9,l);l.id='b'+lots.length;lots.push(l);l.pi=lots.length%P.pals.length;l.pal=P.pals[l.pi];l.seed=1000+lots.length*37;return l};
const one=(id,at,side,tag,o={})=>{if(mute)return null;const r=byId[id];for(let k=0;k<60;k++){const s=at+(k%2?1:-1)*Math.ceil(k/2)*1.5,l=tryLot(r,s,side,choose(tag,[]),{gap:2,back:3,set:5,tag,...o});if(l)return l}return null};
// s on Main Street for a given x
const mx=x=>nearOn(byId.main,[MP?MP.mx(x):x,0]).s,sAt=(id,x,z)=>byId[id]?nearOn(byId[id],[x,z]).s:0;

// civic buildings
one('square',sAt('square',0,-95),-1,'townhall',{set:9,gap:5,back:6});
one('square',sAt('square',-38,-95),-1,'library',{set:6});one('square',sAt('square',38,-95),-1,'post',{set:6});
one('court',sAt('court',-62,-34),-1,'police',{set:5.6});one('north',sAt('north',62,-30),1,'bank',{set:5.6});one('court',sAt('court',-62,-80),-1,'church',{set:8,gap:1.5});one('north',sAt('north',62,-46),1,'theater',{set:5.6,gap:1});one('north',sAt('north',63,-72),1,'clinic',{set:5.6,gap:1});one('north',sAt('north',64,-90),1,'cafe',{set:5.6,gap:1});
one('orchard',sAt('orchard',100,388),1,'school',{set:16,gap:6,back:4,in:'schoolyard'});
one('court',sAt('court',-90,-345),1,'church',{set:10,gap:4});one('orchard',sAt('orchard',10,388),-1,'church',{set:12,gap:4});
one('mill',sAt('mill',-104,50),1,'firehouse',{set:9,gap:3});
// Main Street shopfronts stand shoulder to shoulder at the pavement
const SHOPS=['bakery','hardware','diner','books','bar','pharmacy','thrift','cafe','laundry','grocery','barber','clothes'];
let sh=0;const shops=(id,side,a,b,n,o={})=>fill(id,side,a,b,SHOPS.slice(sh=(sh+5)%12).concat(SHOPS),{set:3.05,gap:.35,back:5,reach:8,count:n,...o});
shops('main',1,mx(-92),mx(-4),9);shops('main',1,mx(4),mx(108),9);shops('main',1,mx(130),mx(178),4);shops('main',-1,mx(-182),mx(-78),7);shops('main',-1,mx(76),mx(180),8);
fill('main',1,mx(-190),mx(-122),'row',{set:4.6,gap:.06,back:8,reach:7});fill('main',-1,mx(188),mx(240),'row',{set:4.6,gap:.06,back:8,reach:7});
// small shop clusters with parking in front
const parking=[];// town parking behind the shops, reached by an alley from both side streets
const back=(x,z,w,d,yaw)=>{if(mute)return;const a=area('parking',x,z,w,d,yaw,{rear:1}),R=hypot(w,d)/2+4;gridAdd(ag,a.x-R,a.x+R,a.z-R,a.z+R,a);parking.push(a)};back(-2,43,120,17,.02);back(-132,-54,80,17,.06);back(142,-54,80,17,.06);
const lotP=(id,at,side,w,d,off)=>{if(mute)return;const r=byId[id],p=along(r,at),nx=side*-p.dz,nz=side*p.dx,o=r.w/2+off+d/2,a=area('parking',p.x+nx*o,p.z+nz*o,w,d,atan2(-nx,-nz),{road:id});const R=hypot(w,d)/2+4;gridAdd(ag,a.x-R,a.x+R,a.z-R,a.z+R,a);parking.push(a);return a};
{const cl=(id,s,side,tags,w)=>{const a=lotP(id,s,side,w,17,2.6);fill(id,side,s-w/2,s+w/2+4,tags,{set:21.5,gap:.6,back:5,reach:3,count:tags.length,in:'parking'})};
 one('main',mx(566),-1,'gas',{set:6,gap:4});cl('main',mx(566)-0,1,['grocery','laundry','pharmacy'],44);
 one('mill',sAt('mill',-97,296),-1,'gas',{set:6,gap:4});cl('mill',sAt('mill',-80,350),1,['bar','thrift'],27);
 one('north',sAt('north',92,-345),1,'gas',{set:6,gap:3});cl('north',sAt('north',110,-466),-1,['diner','hardware','cafe'],38);
 one('main',mx(-470),1,'gas',{set:7,gap:4});one('main',mx(-440),1,'diner',{set:12,gap:4});one('main',mx(-150),1,'workshop',{set:9,gap:3});one('county',150,1,'workshop',{set:12,gap:5});one('main',mx(655),-1,'motel',{set:14,gap:5});one('lake',sAt('lake',-330,92),-1,'cafe',{set:7,gap:4,wd:3})}
// farms: house by the road, barn behind
const farms=[];for(const[id,s,side]of MP?[]:[['main',46,-1],['main',74,1],['dairy',190,-1],['dairy',330,1],['dairy',560,1],['dairy',760,-1],['dairy',930,1],['north',620,1],['north',560,-1],['main',mx(716),1],['county',250,-1],['county',430,1],['county',640,-1],['county',820,1],['county',1000,-1],['county',1180,1],['mill',640,1],['mill',690,-1],['pine',330,1]]){const r=byId[id];let h=null;for(const o of[0,18,-18,36,-36,54,-54]){h=tryLot(r,s+o,side,choose('farm',[]),{set:20,gap:9,back:12,tag:'farm'});if(h)break}if(!h)continue;let b=null;for(const o of[30,-30,36,-36,42,-42]){b=tryLot(r,h.s+o,side,choose('barn',[]),{set:30,gap:5,back:8,tag:'barn'});if(b)break}farms.push({h,b})}
// neighbourhoods. gap: half the space between houses
const H=(id,tags,o,sides=[1,-1])=>{if(mute)return;const r=byId[id];for(const sd of sides)fill(id,sd,o.a??12,r.disc?r.len+6:-(o.z??12),tags,{gap:2.6,back:9,...o})};
const row={set:5.2,gap:.06,back:9,reach:7};
fill('water',-1,14,92,'row',row);fill('water',1,14,62,'row',row);
H('maple',['old','old','old','bungalow'],{set:8.4,vary:.8,gap:5});H('court',['old'],{set:8,vary:.6,a:118,gap:5.2});H('walnut',['old','old','colonial'],{set:8.4,vary:.8,gap:6});H('ferry','old',{set:7.6,back:5});
H('linden','colonial',{set:9.5,vary:.8,gap:6});H('north',['colonial','old'],{set:9,vary:.8,gap:6.5,a:118,z:480});
H('ridge','modern',{set:10,vary:3,gap:9.5});H('summit','modern',{set:9,vary:3,gap:7});H('vista','modern',{set:9,vary:3,gap:7});
H('water',['bungalow','old'],{set:7.6,vary:.6,gap:4.2});H('cherry','bungalow',{set:7.6,vary:.8,gap:4.4});
H('orchard',['suburb','ranch'],{set:9.6,vary:1,gap:6.5,z:210});H('sunset','ranch',{set:9.5,vary:2,gap:6});H('meadow','ranch',{set:8,vary:1.5,gap:4});H('fairway',['ranch','suburb'],{set:9.5,vary:2,gap:6.5});H('valley',['suburb','ranch'],{set:9.8,vary:2,gap:6.5});H('robin','suburb',{set:9,vary:2,gap:4.5});
H('school',['suburb','bungalow'],{set:8.4,vary:1,gap:6});H('mill',['old','colonial'],{set:9,vary:1,gap:6.5,a:100,z:280});H('main',['old','colonial'],{set:9.5,vary:1,gap:6.5,a:mx(-430),z:byId.main.len-mx(585)});
H('lake','lake',{set:8,vary:4,gap:11,wd:9});H('cove','lake',{set:7,vary:2,gap:5});H('pine',['lake','lake','farm'],{set:10,vary:5,gap:14});

// Exactly 500 buildings. Homes left out are spread along the streets as small wooded lots.
if(MP){mute=false;MP.lots({putLot,land:(x,z)=>land(x,z),fill,one,shops,back,lotP,H,row,mx,sAt,byId,roads,tryLot,choose,along,lots,area:(...a)=>{const o=area(...a),q=hypot(o.w,o.d)/2+4;gridAdd(ag,o.x-q,o.x+q,o.z-q,o.z+q,o);return o}})}
export const TARGET=MP?1e4:500;
{let n=lots.length-TARGET;const by={};for(const l of lots)if(l.kind==='house'&&l.tag!=='farm')(by[l.road+l.side]||(by[l.road+l.side]=[])).push(l);const L=Object.values(by).sort((a,b)=>b.length-a.length),out=new Set(),tot=L.reduce((a,b)=>a+b.length,0);let acc=.5;const step=n/tot;if(n>0)for(const g of L){g.sort((a,b)=>a.s-b.s);for(const l of g){acc+=step;if(acc>=1&&out.size<n){acc-=1;out.add(l)}}}
 for(const l of out){lots.splice(lots.indexOf(l),1);l.gone=1}for(const[k,a]of lg)if(a.some(l=>l.gone))lg.set(k,a.filter(l=>!l.gone));lots.forEach((l,i)=>{l.id='b'+i;l.i=i})}
// The fire station, the theater and the post office stand where the map has always named them. They come in after the rest is laid
// out, on the spot that a smaller building kept for them, so that no house moves.
for(const[tag,plan]of[['firehouse','firestation'],['theater','cinema'],['post','postoffice']])for(const l of lots.filter(l=>l.tag===tag)){const near=[...lg].filter(([,a])=>a.includes(l));for(const[k,a]of near)lg.set(k,a.filter(o=>o!==l));let n=null;
  for(let k=0;k<25&&!n;k++)for(const[gap,back]of[[2,3],[.6,1],[.2,.2]])if(n=tryLot(byId[l.road],l.s+(k%2?1:-1)*Math.ceil(k/2)*.75,l.side,plan,{gap,back,set:l.setback,tag,dry:1}))break;
  if(n){const C=cornersE(n,n.pz),B=boxOf(C);Object.assign(l,n,{C});gridAdd(lg,B[0]-9,B[1]+9,B[2]-9,B[3]+9,l)}else for(const[k]of near)lg.get(k).push(l)}
for(const l of lots){const p=along(byId[l.road],l.s);l.y=+(land(l.x,l.z)*.5+land(p.x,p.z)*.5+.1).toFixed(3);if(l.sea)l.y=LY;if(l.y0!=null)l.y=l.y0}
// touching buildings share one floor level
{const seen=new Set();for(const l of lots){if(seen.has(l)||l.sea)continue;const g=[l];seen.add(l);for(let i=0;i<g.length;i++){const A=cornersE(g[i],g[i].e,1.2),B=boxOf(A);for(let u=floor(B[0]/CELL);u<=floor(B[1]/CELL);u++)for(let v=floor(B[2]/CELL);v<=floor(B[3]/CELL);v++)for(const k of lg.get(key(u,v))||NONE)if(!k.sea&&!seen.has(k)&&hit(A,cornersE(k,k.e,1.2))){seen.add(k);g.push(k)}}if(g.length>1){
    const y=g.reduce((a,k)=>a+k.y,0)/g.length;for(const k of g)k.y=g.length<5?+y.toFixed(3):+(k.y).toFixed(3)}}}
// the building within m metres of a point; m below 0 asks for a point that far inside one
const rectIn=(l,e,x,z)=>{const[a,b]=toL(l,x,z);return min(a-e.x0,e.x1-a,b-e.z0,e.z1-b)};
export const lotAt=(x,z,m=0)=>{for(const l of lg.get(cellOf(x,z))||NONE)if(m<0?rectIn(l,l.e,x,z)>=-m:rectD(l,l.e,x,z)<=m)return l;return null};
export const parcelAt=(x,z)=>{for(const l of lg.get(cellOf(x,z))||NONE)if(rectD(l,l.pz,x,z)<=0)return l;return null};

lgOn=1;
// ------------------------------------------------------------------ driveways and front paths
const drives=[],dg=new Map(),addDrive=d=>{const[a,b]=d.pts,m=d.w/2+2;d.L=hypot(b[0]-a[0],b[1]-a[1])||1;drives.push(d);gridAdd(dg,min(a[0],b[0])-m,max(a[0],b[0])+m,min(a[1],b[1])-m,max(a[1],b[1])+m,d)};
// from one point outwards until the distance to the kerb is lim
const reach=(q,z0,lim,far)=>{for(let z=z0;z<z0+far;){const r=roadAt(...q(z)),e=r?r.e-lim:6;if(e<.03)return{z,r:r.r};z+=max(.04,min(e,6)*.9)}return null};
// a way from z0 to the street: the drive itself to the back of the pavement, then concrete to the kerb. Front paths end at the pavement
const outTo=(q,z0,far,d)=>{const end=reach(q,z0,.0,far);if(!end){addDrive({...d,pts:[q(z0),q(z0+far*.5)]});return}const w=end.r.walk,k=w?reach(q,z0,w[0]+w[1]-.04,far):null;
  if(!k||(d.path&&w[0]===0&&d.m==='sidewalk')){addDrive({...d,pts:[q(z0),q(end.z+(d.path?0:.3))]});return}if(k.z>z0+.2)addDrive({...d,pts:[q(z0),q(k.z)]});if(!d.path)addDrive({lot:d.lot,w:d.w+.5,m:'sidewalk',ap:1,pts:[q(k.z-.1),q(end.z+.12)]})};
for(const l of lots){const at=x=>z=>toW(l,x,z),q=(x,z)=>toW(l,x,z),go=(x,z0,d)=>outTo(at(x),z0,l.setback+l.e.z1-z0+9,{lot:l.id,...d});
  const home=l.kind==='house',P=PLANS[l.plan];
  if(l.gar)go(l.gar.x,min(l.e.z1,3.4)-.6,{w:l.gar.w-.5,m:l.tag==='farm'?'gravel':'sidewalk'});
  else if(home){const right=l.pz.x1-l.e.x1,x=l.e.x1-1.5>l.front+2.4?l.e.x1-1.4+min(1.2,right-1.6):l.e.x0+1.4-min(1.2,right-1.6);l.drv=x;go(x,l.e.z1+.5,{w:2.9,m:/farm|lake/.test(l.tag)?'gravel':'asphalt'})}
  if(l.kind==='workshop'||l.tag==='firehouse')go(0,l.e.z1-.8,{w:8,m:'asphalt'});
  else if(l.kind==='gas'){for(const x of[-6.4,6.4])go(x,5,{w:4.6,m:'asphalt'});addDrive({lot:l.id,w:9.4,m:'asphalt',pts:[q(-8.8,9.7),q(8.8,9.7)]})}
  else if(l.plan==='motel'){for(const x of[-9.6,10])go(x,14,{w:5,m:'asphalt'});addDrive({lot:l.id,w:8.6,m:'asphalt',pts:[q(-12.4,10.4),q(13.4,10.4)]})} // guests park at their door
  else if(l.kind==='barn')go(0,l.e.z1,{w:4,m:'dirt'});
  else if(l.setback<20)go(l.front,l.e.z1-.3,{w:home||l.kind==='row'?1.25:2.6,m:MP?.old?'dirt':l.tag==='lake'?'gravel':'sidewalk',path:1})}
for(const a of parking){if(a.rear){const f=a.z>0?-1:1,z=f*(a.d/2+3);addDrive({w:7,m:'asphalt',pts:[toW(a,-a.w/2,z),toW(a,a.w/2,z)]});for(const k of[-1,1]){let x=k*(a.w/2-2),n=0;const[u,v]=toW(a,x,-3);while(n++<60&&(roadsAt(...toW(a,x+k*n,-3))[0]?.e??9)>.1);if(n<60){let ok=1;for(let i=0;i<=n;i++){const q=toW(a,x+k*i,-3);if(lotAt(q[0],q[1],1.6)){ok=0;break}}if(ok)outTo(z=>toW(a,x+k*z,-3),0,n+4,{w:5,m:'asphalt'})}}continue}for(const x of[-a.w/2+4,a.w/2-4])outTo(z=>toW(a,x,z),a.d/2-1,9,{w:5.4,m:'asphalt'});addDrive({w:2.6,m:'sidewalk',path:1,pts:[toW(a,-a.w/2,-a.d/2-1.2),toW(a,a.w/2,-a.d/2-1.2)]})}
if(!MP){const a=areas.find(a=>a.k==='schoolyard');addDrive({w:14.6,m:'asphalt',pts:[toW(a,-44,-22.9),toW(a,-44,.9)]})} // the basketball court
// paths across the green, the park and the cemetery
const paths=(a,list,w=1.8,m='sidewalk')=>{for(const[p,q]of list)addDrive({w,m,path:1,pts:[toW(a,...p),toW(a,...q)]})};
if(!MP)paths(green,[[[-54.6,-39],[-6,-4]],[[54.6,-39],[6,-4]],[[-54,40],[-6,4]],[[54,38.5],[6,4]],[[0,-43],[0,-6]],[[0,6],[0,40.6]]],2);
if(!MP){const a=areas.find(a=>a.k==='park');paths(a,[[[a.w/2+6,-34],[8,-22]],[[8,-22],[-6,0]],[[-6,0],[2,30]],[[2,30],[20,56]],[[8,-22],[-20,-52]]],1.8,'gravel');const c=areas.find(a=>a.k==='cemetery');paths(c,[[[0,-c.d/2],[0,c.d/2]],[[-c.w/2+6,0],[c.w/2+4,0]]],2.2,'gravel')}
export const driveAt=(x,z,m=0)=>{let best=null;for(const d of dg.get(cellOf(x,z))||NONE){const[a,b]=d.pts,vx=b[0]-a[0],vz=b[1]-a[1],t=((x-a[0])*vx+(z-a[1])*vz)/(d.L*d.L),q=abs((x-a[0])*vz-(z-a[1])*vx)/d.L;if(t>=-m/d.L&&t<=1+m/d.L&&q<=d.w/2+m){if(!best||(best.path&&!d.path))best=d}}return best};

// ------------------------------------------------------------------ ground
// Lagoon: a shallow shelf, then a slope to the deep middle; the bank comes down to the water. The fall drops over a ledge on the uphill side
const cliffAt=(l,x,z)=>{if(l.kind!==2)return 0;const a=atan2(z-l.z,x-l.x)-l.up;return sm(.72,.42,abs(atan2(sin(a),cos(a))))};
function basin(l,d,x,z,h){const w=1-sm(l.kind?2:4,18,d),y=l.y,k=cliffAt(l,x,z);h+=(max(y+.35,min(h,y+.7+d*(l.kind?.16:.07)))-h)*w;
  if(k>0){h=max(h,y+3.1*k*sm(1.3,2.5,d)*sm(17,9,d));if(d<2.4)h+=(min(h,y-.3+3.4*sm(1.3,2.5,d))-h)*k}const e=l.beach;
  if(d<e&&k<1){const s=y+.36*sm(-.4,e,d)-.06;h=s+(h-s)*max(sm(0,e,d),k)}
  if(d<=0)h=y-.06-(k>0?1.6*k:.8)*sm(0,-3.4,d)-(l.depth-.86)*sm(-2.2,-l.r*.62,d)+(vn(x/2.3+7,z/2.3)-.5)*.34*sm(-.8,-4,d);return h}
// Exactly flat under every building, level across every road. Under a bridge this is the creek bed.
// Dry Wash, a small desert on the empty land north-west of the town. desertD: metres to its edge, below 0 inside
export const DESERT=MP?{x:0,z:0,r:0}:{x:-285,z:-465,r:64,name:'Dry Wash',sign:{x:-305.8,z:-539.7,yaw:-2.87}};
export const desertD=(x,z)=>{if(MP)return 99;const dx=x-DESERT.x,dz=z-DESERT.z,q=hypot(dx,dz);if(q>140)return 99;const a=atan2(dz,dx);return q-DESERT.r*(1+.07*sin(a*3+1)+.05*sin(a*5+2.2)+.03*sin(a*9))};
// dunes: long backs to the west, steeper fronts to the east
const dune=(x,z)=>{const u=x*.94+z*.34,v=z*.94-x*.34,f=(p,q)=>{const t=p-floor(p);return t<.68?sm(0,.68,t):1-sm(.68,1,t)};return 1.9*f(u/24+.16*sin(v/13)+.05*sin(v/5.3))*(.55+.45*sin(v/17+1))+.35*f(u/9.5+.2*sin(v/6)+.4)};
// a lake that is frozen over is level ground (maps/snow.js): its ice is drawn by ice.js
const ICE=MP?.ice;
export function heightAt(x,z){if(rail&&railD(x,z)<75){const r=roadAt(x,z),c=creekAt(x,z);return rail.shape(x,z,groundY(x,z),r?r.e-(r.r.walk&&!(r.r.built&&(x<r.r.built[0]||x>r.r.built[1]))?r.r.walk[0]+r.r.walk[1]:.5):99,c?c.d:null)}return groundY(x,z)}
function groundY(x,z){if(ICE&&lakeD(x,z)<-2.5)return LY;const b0=land(x,z);let h=b0+rough(x,z),n=1;const L=lg.get(cellOf(x,z)),br=bridgeAt(x,z,-.3),o=br?null:roadAt(x,z);if(br&&abs((x-br.x)*sin(br.yaw)+(z-br.z)*cos(br.yaw))>br.l/2-1.7)return deckAt(x,z)-.07;
  let nl=null,nq=1.1;if(L){for(const l of L){if(l.sea)continue;const q=rectD(l,l.e,x,z);if(q<nq){nq=q;nl=l}}if(nl)return nl.y;for(const l of L){if(l.sea)continue;const q=rectD(l,l.e,x,z);if(q<6.5){const w=1-sm(1.1,6.5,q),k=w/(1-w+1e-6);n+=k;h+=k*l.y}}}
  let onRoad=0;if(o){const w=1-sm(.8,10,o.e);if(w>0){onRoad=w;const k=w>=.9999?1e6:w/(1-w)*1.6;n+=k;const t=o.d>.01?max(0,o.d-o.e)/o.d:0;h+=k*(o.e<=0&&o.d<o.r.w?b0:land(o.x+(x-o.x)*t,o.z+(z-o.z)*t))}}
  const a=areaAt(x,z,6);if(a&&a.k!=='field'){const w=1-sm(0,6,rectD(a,a.e,x,z)),k=w>=.9999?40:w/(1-w)*1.5;n+=k;h+=k*b0}
  h/=n;if(onRoad>.98)return h;
  const ld=lakeD(x,z),raw=h;if(ld<34){const w=1-sm(3,34,ld);h+=(max(LY+.35,min(h,LY+1.2+ld*.06))-h)*w;if(ICE){if(ld<3)h=LY+max(0,h-LY)*sm(-2.5,3,ld)}else if(ld<3)h+=(LY+.45-1.0*sm(3,-1.5,ld)*1-2.6*sm(-1,-26,ld)-h)*sm(3,0,ld);if(MP?.shore)h=MP.shore(x,z,ld,h,raw,LY,sm)}
  const g=ld>40?lagoonAt(x,z):null;if(g&&g.d<18)h=basin(g.l,g.d,x,z,h);
  const c=creekAt(x,z);if(c&&c.d<13&&ld>0){const y=creekLevel(c),bed=y-.75+.1*noise(x*.7,z*.7),bank=max(h,y+.25);const t=c.d<0?bed+(1+c.d/3>0?.35*max(0,1+c.d/2):0):bed+.35+(bank-bed-.35)*sm(0,min(13,3+max(0,bank-y)*2.2),c.d);h=onRoad>0?t+(h-t)*onRoad:t}
  if(MP?.stands)for(const s of MP.stands)if(s.k==='subway'){const[u,v]=toL(s,x,z),e=max(abs(u)-3.5,abs(v)-4.7);if(e<2.5){const y=land(s.x,s.z);if(abs(u)<1.95&&abs(v)<3.15)return y-3.3;h=y+(h-y)*sm(0,2.5,e)}} // the way down; the paving is wide enough to cover the 1.5 m steps in which the ground is walked on
  const ds=desertD(x,z);if(ds<0)h+=dune(x,z)*sm(0,-17,ds);
  return h}
// What the road surface is at: the deck on a bridge, the ground elsewhere
export const deckAt=(x,z)=>{const b=bridgeAt(x,z);return b?b.y+b.g*((x-b.x)*sin(b.yaw)+(z-b.z)*cos(b.yaw)):heightAt(x,z)};
for(const b of bridges){const c=k=>heightAt(b.x+sin(b.yaw)*k*(b.l/2+.15),b.z+cos(b.yaw)*k*(b.l/2+.15)),u=c(-1),v=c(1);b.y=(u+v)/2+.012;b.g=(v-u)/(b.l+.3)}

const kindOf=l=>l.kind==='house'?'home':l.kind==='row'?'row':l.tag;
export function groundAt(x,z){const o=roadAt(x,z);if(o){if(o.e<=0)return o.r.dirt?'dirt':o.r.kind==='track'?'gravel':o.r.disc&&hypot(x-o.r.disc.x,z-o.r.disc.z)<3.1?'grass_ground':'asphalt'}
  if(waterD(x,z)<0)return'water';if(desertD(x,z)<(vn(x/3.1,z/3.1)-.5)*5)return'dirt';const d=driveAt(x,z);
  if(o){if(d&&!d.path)return d.m;for(const q of o.all){const w=q.r.walk;if(w&&o.e>=w[0]-.02&&q.e>=w[0]&&q.e<=w[0]+w[1])return'sidewalk'}if(o.r.kind==='main'&&o.e<5&&inShops(x,z))return'sidewalk'}
  if(rail?.gravel(x,z))return'gravel';if(d)return d.m;const a=areaAt(x,z);if(MP){const k=MP.ground(x,z,o,a,vn);if(k)return k}if(a){if(a.k==='parking')return'asphalt';if(a.k==='playground')return'forest_floor';if(a.k==='field')return a.crop==='corn'?'corn':a.crop==='wheat'?'wheat':'grass_ground';if(a.k==='ballfield'){const[u,v]=toL(a,x,z);const p=abs(u+a.w/2-14-14)+abs(v+a.d/2-14-14);if(p<20.5&&p>17.5||hypot(u+a.w/2-28,v+a.d/2-28)<2.4||hypot(u+a.w/2-28+19,v+a.d/2-28)<3.4)return'dirt'}if(a.k!=='schoolyard')return'grass_ground'}
  if(o&&!o.r.kerb&&o.e<.8)return o.r.dirt?'dirt':'gravel';if(waterD(x,z)<.9)return'dirt';const g=lagoonAt(x,z);if(g&&g.d<g.l.beach+(vn(x/2.7+3,z/2.7)-.5)*2.4)return'dirt';if(o&&o.r.kind==='main'&&o.e<4)return inShopsX(x)?'sidewalk':'grass_ground';
  return forestAt(x,z)>.45?'forest_floor':'grass_ground'}
const inShops=(x,z)=>{const l=lotNearTag(x,z);return!!l};
const lotNearTag=(x,z)=>{for(const l of lg.get(cellOf(x,z))||NONE)if(l.setback<4&&rectD(l,l.pz,x,z)<.8)return l;return null};
// coarse map of the distance to the nearest parcel, so woods fade evenly round the homes
const DN=151,DC=SIZE/(DN-1),DF=new Float32Array(DN*DN).fill(200);
{for(const l of lots){const B=boxOf(cornersE(l,l.pz)),I=v=>min(DN-1,max(0,floor((v+HALF)/DC)));for(let i=I(B[0]);i<=I(B[1])+1&&i<DN;i++)for(let j=I(B[2]);j<=I(B[3])+1&&j<DN;j++)DF[j*DN+i]=min(DF[j*DN+i],rectD(l,l.pz,i*DC-HALF,j*DC-HALF))}
 const D2=DC*1.414;for(let j=0;j<DN;j++)for(let i=0;i<DN;i++){const o=j*DN+i;if(i)DF[o]=min(DF[o],DF[o-1]+DC);if(j)DF[o]=min(DF[o],DF[o-DN]+DC);if(i&&j)DF[o]=min(DF[o],DF[o-DN-1]+D2);if(j&&i<DN-1)DF[o]=min(DF[o],DF[o-DN+1]+D2)}
 for(let j=DN-1;j>=0;j--)for(let i=DN-1;i>=0;i--){const o=j*DN+i;if(i<DN-1)DF[o]=min(DF[o],DF[o+1]+DC);if(j<DN-1)DF[o]=min(DF[o],DF[o+DN]+DC);if(i<DN-1&&j<DN-1)DF[o]=min(DF[o],DF[o+DN+1]+D2);if(j<DN-1&&i)DF[o]=min(DF[o],DF[o+DN-1]+D2)}}
export const homeD=(x,z)=>{const f=min(DN-1.001,max(0,(x+HALF)/DC)),g=min(DN-1.001,max(0,(z+HALF)/DC)),i=floor(f),j=floor(g),u=f-i,v=g-j,o=j*DN+i;return(DF[o]*(1-u)+DF[o+1]*u)*(1-v)+(DF[o+DN]*(1-u)+DF[o+DN+1]*u)*v};
// 0 = open, 1 = thick wood. Woods fill the rim, follow the creek and stand in belts behind the streets.
export function forestAt(x,z){if(MP?.open(x,z))return 0;const ds=desertD(x,z),rd=rail?railD(x,z):99;if(ds<3||rd<6.5||rd<11&&rail.haltAt(rail.near(x,z).s,16))return 0;const o=roadAt(x,z);if(o&&o.e<2.5)return 0;const c=creekAt(x,z),g=lagoonAt(x,z),wd=min(lakeD(x,z),g?g.d:99,c?c.d:99);if(wd<.6||driveAt(x,z,1.4)||g&&g.d<(g.l.kind?1.3:g.l.beach+2)||g&&cliffAt(g.l,x,z)>0&&g.d<13)return 0;if(areaAt(x,z,3))return 0;if(parcelAt(x,z))return 0;const q=homeD(x,z);
  const r=max(abs(x),abs(z)),n=noise(x/70+11,z/70+63),e=sm(560*KS,690*KS,r);let f=sm(.5,.66,n+e*.45);if(c&&c.d<22)f=max(f,.75*sm(24,6,c.d));if(q<60)f=max(f,sm(.38,.52,noise(x/36+7,z/36+91))*.85*sm(60,30,q));f=max(f,e*.6*sm(.3,.45,n));if(g)f=max(f,[.42*sm(24,12,g.d),.97*sm(30,12,g.d),.8*sm(22,8,g.d)][g.l.kind]);if(q<7)f*=sm(0,7,q);if(ds<16)f*=sm(3,16,ds);if(o)f*=sm(2.5,10,o.e);if(rd<13)f*=sm(5.5,13,rd);return f}
// 1 where grass is mown (yards, verges, park), 0 where it grows wild
export function lawnAt(x,z){const a=areaAt(x,z);if(a)return a.k==='field'?0:1;if(parcelAt(x,z))return 1;const o=roadAt(x,z);return o&&o.r.walk&&o.e<5?1:0}

// ------------------------------------------------------------------ crossings: road r is crossed at s; tl: with a stop line
const crossings=[];
for(const r of roads)for(const n of r.nodes)if(n.to){const t=byId[n.to];if(!(t.walk&&r.walk))continue;const at=t.w/2+t.walk[0]+t.walk[1]/2;crossings.push({r,s:n.s?r.len-at:at});
  if((MP||n.to==='main')&&(MP?r.walk[1]>2.5:/^(north|mill|orchard|court|depot)$/.test(r.id)))for(const u of r.id==='court'||r.id==='depot'?[-1]:[-1,1])crossings.push({r:t,s:n.ts+u*(r.w/2+r.walk[0]+r.walk[1]/2+1.2)})}
if(!MP)crossings.push({r:byId.main,s:mx(0)},{r:byId.square,s:sAt('square',0,-95)},{r:byId.orchard,s:sAt('orchard',100,388)-9},{r:byId.main,s:mx(-150)+9});
if(MP)for(let i=crossings.length;i--;){const c=crossings[i];if(c.r.pave||crossings.some((d,j)=>j<i&&d.r===c.r&&abs(d.s-c.s)<3))crossings.splice(i,1)}
const crossAt=(r,s,m)=>crossings.some(c=>c.r===r&&abs(c.s-s)<m),ramps=crossings.flatMap(c=>{const p=along(c.r,c.s),o=c.r.w/2;return[-1,1].map(k=>({x:p.x-p.dz*o*k,z:p.z+p.dx*o*k,nx:-p.dz*k,nz:p.dx*k}))});
// ------------------------------------------------------------------ street furniture
const lamps=[],props=[],cars=[],streetTrees=[],r0=mul(4242),og=new Map(),CH=50,chunkOf=(x,z)=>floor((x+HALF)/CH)*100+floor((z+HALF)/CH);
const hold=(x,z,d)=>{const k=key(floor(x/7),floor(z/7)),a=og.get(k);if(a)a.push([x,z,d]);else og.set(k,[[x,z,d]])},busy=(x,z,m)=>{const u=floor(x/7),v=floor(z/7);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const o of og.get(key(u+a,v+b))||NONE)if(hypot(o[0]-x,o[1]-z)<o[2]+m)return true;return false};
const f3=v=>Math.round(v*1000)/1000,okAt=(x,z,m=.6)=>{const r=roadAt(x,z);if(r&&r.e<.25)return false;for(const c of ramps)if(abs(c.x-x)+abs(c.z-z)<6&&hypot(c.x+c.nx-x,c.z+c.nz-z)<1.3+m)return false;return!busy(x,z,m)&&!lotAt(x,z,m)&&!driveAt(x,z,.35)&&waterD(x,z)>.5};
const mk=(k,x,z,yaw,o)=>({k,p:[f3(x),f3(heightAt(x,z)),f3(z)],yaw:f3(yaw),...o});
const prop=(k,x,z,yaw,o={},rad=.5)=>{if(!o.force&&!okAt(x,z,rad))return null;hold(x,z,rad);const p=mk(k,x,z,yaw,o);delete p.force;props.push(p);return p};
const sideAt=(r,s,side,off)=>{const p=along(r,s),nx=side*-p.dz,nz=side*p.dx;return{x:p.x+nx*(r.w/2+off),z:p.z+nz*(r.w/2+off),yaw:atan2(-nx,-nz)}};
const other=(r,q,m)=>roadsAt(q.x,q.z).some(o=>o.r!==r&&o.e<m);
const inShopsX=x=>MP?MP.busy(x):x>-215&&x<305,town=(r,q)=>r.id==='main'&&inShopsX(q.x);
// yaw of a lamp: its arm reaches along local +z, over the road
const lamp=(r,s,side,off,kind)=>{if(MP?.gas?.(r)){kind='gas';off=.35}for(const j of[0,1.2,-1.2,2.4,-2.4,3.6]){const q=sideAt(r,s+j,side,off);if(!other(r,q,.6)&&okAt(q.x,q.z,.35)){hold(q.x,q.z,.4);const T=kind==='town',G=kind==='gas';lamps.push(G?{id:lamps.length,p:[f3(q.x),f3(heightAt(q.x,q.z)),f3(q.z)],yaw:f3(q.yaw),h:3.7,arm:0,kind,on:1,c:'#ffcf8a',i:38,r:13}:{id:lamps.length,p:[f3(q.x),f3(heightAt(q.x,q.z)),f3(q.z)],yaw:f3(q.yaw),h:T?5.4:6.6,arm:T?.9:1.6,kind,on:1,c:T?'#ffe9cc':'#fff0d8',i:T?60:80,r:T?17:20,...(T?{deco:1+floor(s/25)%2}:{})});return}}};
const lampEvery={avenue:46,street:52,drive:58,lane:78,...MP?.lampEvery};
for(let s=mx(-215),k=0;s<mx(305);s+=25,k++)lamp(byId.main,s,k%2?1:-1,.5,'town');
for(const r of roads){const g=lampEvery[r.kind];if(g)for(let s=22,k=0;s<r.len-12;s+=g,k++)lamp(r,s,k%2?1:-1,r.walk?.75:.9,r.id==='square'?'town':'road');}
if(!MP)for(const s of[60,150,240])lamp(byId.main,s,1,1,'road');for(const x of[350,420,490,560,620])lamp(byId.main,mx(x),-1,.9,'road');
if(!MP)for(const[a,b]of[[-16,-12],[16,-12],[-16,12],[16,12]]){const[x,z]=toW(green,a*2,b*2);if(okAt(x,z,.3)){hold(x,z,.4);lamps.push({id:lamps.length,p:[f3(x),f3(heightAt(x,z)),f3(z)],yaw:0,h:3.6,arm:.3,kind:'town',on:1,c:'#ffe9cc',i:34,r:12})}}
// power poles stand on one side; wires join the poles of a line in order
const wires=[];for(const r of roads){if(MP&&!MP.poles?.(r))continue;if(/square|depot|summit|vista|ridge/.test(r.id))continue;const side=r.id==='main'?1:-1,L=[];const flush=()=>{for(let i=1;i<L.length;i++)wires.push({a:L[i-1],b:L[i]});L.length=0};
  for(let s=16;s<r.len-8;s+=38){let ok=null;const t=sideAt(r,s,side,1);const tw=town(r,t);for(const j of[0,2.5,-2.5,5,-5,8]){const q=sideAt(r,s+j,side,tw?.5:r.walk?r.walk[0]+r.walk[1]+.75:1.9);if(!other(r,q,1.5)&&okAt(q.x,q.z,.4)){ok=prop('pole',q.x,q.z,q.yaw,{h:9},.4);break}}if(ok)L.push(ok)}flush()}
// Main Street, the green, the park, the school
for(let s=mx(-180);s<mx(180);s+=21)for(const side of[-1,1]){const q=sideAt(byId.main,s+side*5,side,.75),b=!other(byId.main,q,2)&&prop('bench',q.x,q.z,q.yaw+PI,{},.95);if(b){const u=sideAt(byId.main,s+side*5+1.7,side,.7);prop('bin',u.x,u.z,q.yaw,{},.3);const t=sideAt(byId.main,s+side*5+9,side,.8);prop('planter',t.x,t.z,q.yaw,{v:floor(r0()*3)},.6)}}
for(let s=mx(-170),k=0;s<mx(230);s+=62,k++)for(const side of[-1,1]){const q=sideAt(byId.main,s+(side>0?20:0),side,.55);if(!other(byId.main,q,2))prop('hydrant',q.x,q.z,q.yaw,{},.3)}
for(const[x,side,k]of[[-30,1,'phonebox'],[40,1,'postbox'],[-48,-1,'newsbox'],[52,-1,'postbox'],[150,1,'busstop'],[-120,-1,'busstop'],[20,1,'newsbox'],[108,-1,'phonebox']])for(const j of[0,2,-2,4,-4,6,-6]){const q=sideAt(byId.main,mx(x)+j,side,k==='busstop'?1.1:.9);if(prop(k,q.x,q.z,q.yaw+(k==='busstop'?0:PI),{},k==='busstop'?1.7:.6))break}
// shopfronts: tables, boards, bicycles, crates; meters and more planters along the kerb
{const AF=['FRESH PIE','LUNCH 5.95','SALE TODAY','COFFEE','COME ON IN'],BK=['#8a2a24','#2c4a6e','#3a5a3c','#23262a'],rm=mul(909);
 for(const l of lots){if(!(l.setback<4)||l.kind==='house')continue;const w=l.e.x1-l.e.x0,put=(k,x,o,rad,yaw=0,off=.62)=>{const[u,v]=toW(l,x,l.e.z1+off),d=toW(l,l.front,l.e.z1+.6);if(hypot(u-d[0],v-d[1])<rad+.75)return null;return prop(k,u,v,l.yaw+yaw,o,rad)};
  const eat=/bakery|cafe|diner|bar/.test(l.tag),L=l.e.x0+1.1,Rr=l.e.x1-1.1;
  if(eat){const u=rm()<.7?1:0,v=floor(rm()*4);put('cafetable',L,{v,u},.62,0,.95);put('cafetable',Rr,{v,u},.62,0,.95);if(w>9)put('cafetable',L+2.3,{v,u},.62,0,.95)}
  if(rm()<.62)put('aframe',l.front+(rm()<.5?1.95:-1.95),{txt:eat?AF[floor(rm()*2)*3%4]:AF[rm()<.5?2:4]},.42,PI/2,1.5)||put('aframe',l.front-2.1,{txt:AF[4]},.42,PI/2,1.7);
  if(/grocery/.test(l.tag)){put('crates',L+.2,{},.8,0,.45);put('crates',Rr-.2,{},.8,0,.45)}
  if(/hardware|thrift|clothes/.test(l.tag)){put('bike',L+.2,{c:BK[floor(rm()*3)]},.6,.04,.32);if(l.tag==='hardware'){put('wheelbarrow',Rr,{},.6,PI/2,.6);put('mower',Rr-1.4,{},.55,.4,.7)}}
  if(/books|laundry|barber|pharmacy/.test(l.tag)&&rm()<.7)put('bench',rm()<.5?L+.2:Rr-.2,{},.9,0,.45);
  // out at the back: bins, pallets
  const bk=(k,x,o,rad)=>{const[u,v]=toW(l,x,l.e.z0-1.1);return!lotAt(u,v,.55)&&!busy(u,v,rad)&&!((roadsAt(u,v)[0]?.e??9)<1)&&prop(k,u,v,l.yaw+PI,{force:1,...o},rad)};if(rm()<.62)bk('dumpster',(L+Rr)/2+(rm()-.5)*2,{c:rm()<.5?'#2f5140':'#4a4f56'},1.1);if(rm()<.4)bk('pallets',Rr,{},.75)}
 for(let s=mx(-205)+3.3;s<mx(300);s+=6.6)for(const side of[-1,1]){const q=sideAt(byId.main,s,side,.42);if(!other(byId.main,q,5)&&inShops(q.x+(q.x-along(byId.main,s).x)*.35,q.z+(q.z-along(byId.main,s).z)*.35))prop('meter',q.x,q.z,q.yaw+PI,{},.2)}
 for(let s=mx(-175),k=0;s<mx(250);s+=31,k++)for(const side of[-1,1]){const q=sideAt(byId.main,s+side*4,side,.8);if(other(byId.main,q,3))continue;if(k%3===2){const b=prop('bikerack',q.x,q.z,q.yaw+PI/2,{},.95);if(b)for(const o of[-.6,.2])if(rm()<.75){const u=sideAt(byId.main,s+side*4+o,side,.8);props.push(mk('bike',u.x,u.z,q.yaw+PI/2,{c:BK[floor(rm()*4)]}))}}else prop('planter',q.x,q.z,q.yaw,{v:floor(rm()*3)},.6)}
 for(const l of lots)if(l.kind==='gas'){for(const o of[3,-3,5,-5]){const z=reach(z=>toW(l,l.e.x1+o,z),2,1.6,30);if(z){const[u,v]=toW(l,l.e.x1+o,z.z-.8);if(prop('pricesign',u,v,l.yaw+PI/2,{},1))break}}}}
if(!MP){const A=(a,list)=>{for(const[k,x,z,yaw,o,rad]of list){const[u,v]=toW(a,x,z);prop(k,u,v,a.yaw+(yaw||0),{force:1,...o},rad??1)}};
 A(green,[['bandstand',0,0,0,{},5.5],['flagpole',0,-29,0,{},.5],['statue',0,27,0,{},1.2],...[[-9,-9],[9,-9],[-9,9],[9,9],[-28,-16],[28,-16],[-28,16],[28,16]].map(([x,z])=>['bench',x,z,atan2(-x,-z),{},.9]),['picnic',-38,2,.3],['picnic',38,-3,1.2],['townsign',-20,35,PI,{txt:'HOLLOW PINE GREEN'},1.8]]);
 A(areas.find(a=>a.k==='playground'),[['playset',-4,0,0,{},4],['swing',6,3,PI/2,{},1.8],['seesaw',5,-4,.3,{},1.6],['bench',0,-7,0,{},.9],['sandbox',-6,-6,0,{},1.6]]);
 const pk=areas.find(a=>a.k==='park');A(pk,[['picnic',18,-10,.2],['picnic',22,4,1.1],['picnic',14,14,2],['bench',-2,-14,PI/2,{},.9],['bench',-4,22,PI/2,{},.9],['gazebo',14,38,0,{},4],['bin',10,-18,0,{},.4],['bin',12,24,0,{},.4],['townsign',33,-40,PI/2,{txt:'LAKESIDE PARK'},1.8]]);
 const bf=areas.find(a=>a.k==='ballfield'),hx=-bf.w/2+28,hz=-bf.d/2+28;A(bf,[['backstop',hx-23,hz,PI/2,{},4],['bleachers',hx-17,hz-17.5,PI*.25,{},4],['bleachers',hx-17,hz+17.5,PI*.75,{},4],['scoreboard',bf.w/2-8,bf.d/2-14,-PI*.7,{txt:'HOME 4  GUEST 2'},2]]);
  // a hoop over some driveways, beside the garage door
 for(const l of lots)if(l.kind==='house'&&l.gar?.side==='z1'&&l.seed%7===0){const[u,v]=toW(l,l.gar.x+l.gar.w/2+.35,l.gar.z+.75);if(!lotAt(u,v,.1)&&!busy(u,v,.5)){hold(u,v,.4);props.push(mk('hoop',u,v,l.yaw))}}
 const sy=areas.find(a=>a.k==='schoolyard');A(sy,[['flagpole',22,21,0,{},.5],['hoop',-44,-22,0,{},.8],['hoop',-44,0,PI,{},.8],['playset',38,-18,0,{},4],['swing',50,-16,0,{},1.8],['bikerack',14,18,0,{},1.2],['bike',13.4,18,PI/2,{c:'#2c4a6e'},.2],['bike',14.6,18.05,PI/2,{c:'#8a2a24'},.2],['bike',15,17.95,PI/2,{c:'#3a5a3c'},.2],['picnic',30,2,.4],['picnic',34,8,1.4]]);
 const ce=areas.find(a=>a.k==='cemetery');for(let i=0;i<13;i++)for(let j=0;j<8;j++){if(r0()<.22)continue;const x=-ce.w/2+7+i*6.1,z=-ce.d/2+6+j*7.2;if(abs(x)<2.4||abs(z)<2.4)continue;const[u,v]=toW(ce,x+r0()*.3,z);prop('grave',u,v,ce.yaw+r0()*.14-.07,{v:floor(r0()*4)},.6)}
 // iron fence round the graves, chain link behind the ball field
 for(const[a,sty]of[[ce,'iron']]){const e=a.e;fence([[e.x0,e.z0],[e.x1,e.z0]],a,sty);fence([[e.x1,e.z1],[e.x0,e.z1]],a,sty);fence([[e.x0,e.z1],[e.x0,e.z0]],a,sty);fence([[e.x1,e.z0],[e.x1,-3]],a,sty);fence([[e.x1,3],[e.x1,e.z1]],a,sty)}
 for(const a of areas)if(a.k==='field'&&a.crop==='pasture'){const e=a.e;fence([[e.x0,e.z0],[e.x1,e.z0]],a,'rail');fence([[e.x1,e.z0],[e.x1,e.z1]],a,'rail');fence([[e.x1,e.z1],[e.x0,e.z1]],a,'rail');fence([[e.x0,e.z1],[e.x0,e.z0]],a,'rail');for(let i=0;i<7;i++){const[u,v]=toW(a,(r0()-.5)*a.w*.8,(r0()-.5)*a.d*.8);prop('hayroll',u,v,r0()*6,{},1.2)}}}
// Fence panels between two points in a local frame. Skips roads, drives, water and buildings.
function fence(run,frame,sty,out=props,o={}){const[a,b]=run.map(p=>toW(frame,...p)),L=hypot(b[0]-a[0],b[1]-a[1]),W0=sty==='rail'?3:2.4;if(L<.5)return;const c={picket:'#ece8dc',rail:'#8a7458',board:o.c||'#a08a6c',iron:'#1c2022',link:'#9a9ea0',brickwall:o.c||'#9a5a44',sheet:o.c&&o.c!=='#a4563f'?'#8f9698':'#7c8a8c'}[sty],dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,yaw=f3(atan2(-dz,dx)),at=s=>[a[0]+dx*s,a[1]+dz*s];
  const k=floor(L/W0+.02),rem=L-k*W0,W=[];for(let i=0;i<k;i++)W.push(W0);if(rem>.25)W.push(f3(Math.ceil(rem*2.5-.12)/2.5));let s=0,open=0;
  const post=t=>{const[x,z]=at(t);out.push({k:'fencepost',sty,p:[f3(x),f3(heightAt(x,z)),f3(z)],yaw,c})};
  for(let w of W){if(s+w>L&&w<W0)s=max(0,L-w);const e=min(L,s+w),p=at(s),n=at(e),q=at((s+e)/2),y0=heightAt(...p),y1=heightAt(...n);
    const bad=t=>{const g=at(t),r=roadsAt(...g)[0];return driveAt(g[0],g[1],.18)||waterD(...g)<.8||(r&&r.e<(r.r.walk?r.r.walk[0]+r.r.walk[1]+.1:1.2))||lotAt(g[0],g[1],.12)||busy(g[0],g[1],.55)};
    if(bad(s+.1)||bad((s+e)/2)||bad(e-.1)||abs(y1-y0)>1.6){if(open)post(s);open=0}else{out.push({k:'fence',sty,p:[f3(q[0]-(w<W0?dz*.012:0)),f3((y0+y1)/2),f3(q[1]+(w<W0?dx*.012:0))],yaw,w,tilt:f3(atan2(y1-y0,e-s)),c});open=1}s=e}
  if(open)post(L)}
// signs and lights where roads meet, on the right as you drive up
for(const r of roads)for(const n of r.nodes)if(n.to){const t=byId[n.to],w=t.walk?t.walk[0]+t.walk[1]:1,sd=n.s?1:-1,put=(k,off,side,yaw,o)=>{for(const j of[0,.8,1.6,2.6,3.8]){const a=t.w/2+w+off+j,q=sideAt(r,n.s?r.len-a:a,side,.75),p=along(r,n.s?r.len-a:a);if(prop(k,q.x,q.z,yaw(p),o,.25))return 1}};const face=p=>atan2(-p.dx*sd,-p.dz*sd);
  if(MP?MP.light(r,t):n.to==='main'&&/^(north|mill|orchard)$/.test(r.id)){put('trafficlight',.2,sd,face,{arm:r.w/2});const m=along(t,n.ts);for(const u of[-1,1])for(const j of[4,5,6,7.5,9]){const q=sideAt(t,n.ts-u*(r.w/2+j),u,.55);if(prop('trafficlight',q.x,q.z,atan2(-m.dx*u,-m.dz*u),{arm:t.w/2-1},.3))break}}
  else put('stopsign',1,sd,face,{});
  put('roadsign',.2,-sd,face,{txt:r.name,txt2:t.name})}
if(!MP)for(const[id,s,sd]of[['main',34,1],['main',byId.main.len-34,-1],['north',byId.north.len-40,-1],['mill',byId.mill.len-40,-1]]){const q=sideAt(byId[id],s,sd,3);const p=along(byId[id],s);prop('townsign',q.x,q.z,atan2(-p.dx*(s<99?1:-1),-p.dz*(s<99?1:-1)),{txt:'WELCOME TO HOLLOW PINE'},1.8)}
if(!MP)for(const[id,s,t]of[['main',90,'35'],['main',byId.main.len-110,'35'],['main',mx(-230),'25'],['main',mx(330),'25'],['north',420,'35'],['mill',470,'35'],['dairy',60,'45'],['county',60,'45'],['school',40,'20'],['orchard',300,'20'],['maple',60,'25'],['ridge',60,'25'],['sunset',50,'25'],['valley',50,'25']]){const r=byId[id],q=sideAt(r,s,-1,1),p=along(r,s);prop('speedsign',q.x,q.z,atan2(p.dx,p.dz),{txt:t},.3)}
for(const b of bridges)props.push({k:'bridge',p:[f3(b.x),f3(b.y),f3(b.z)],yaw:f3(b.yaw),l:f3(b.l),w:f3(b.w),g:+b.g.toFixed(4),rw:byId[b.road].w,walk:byId[b.road].walk?1:0,...(MP?.old?{old:1}:{})});
// the pasture that the railway cuts gets a new fence on this side of it
if(rail)for(const a of areas)if(a.k==='field'&&a.crop==='pasture'&&a.x>600){const x=rail.R-7.5-a.x;fence([[x,a.e.z0],[x,a.e.z1]],a,'rail')}
// lake: two jetties, boats, benches, reeds
if(!MP?.noJetties)for(const[a,l]of[[.95*PI,9],[1.42*PI,7],[.1,8],[.52*PI,8]]){let d=30;const dx=cos(a),dz=sin(a);while(lakeD(lake.x+dx*d,lake.z+dz*d)<-1)d+=.5;const x=lake.x+dx*(d-l/2+1.6),z=lake.z+dz*(d-l/2+1.6);props.push({k:'jetty',p:[f3(x),f3(LY+.38),f3(z)],yaw:f3(atan2(dx,dz)),w:1.6,l});if(r0()<.8)props.push({k:'rowboat',p:[f3(x-dz*1.9),f3(LY-.05),f3(z+dx*1.9)],yaw:f3(atan2(dx,dz)+.15)})}
const reeds=[];if(!MP?.noReeds)for(let i=0;i<150;i++){const a=i/150*2*PI,k=vn(i/9,3);if(k<.45)continue;let d=30;while(lakeD(lake.x+cos(a)*d,lake.z+sin(a)*d)<-.9&&d<220)d+=.5;for(let j=0;j<5;j++)reeds.push({k:'reed',v:j,x:f3(lake.x+cos(a)*d+(r0()-.5)*4),z:f3(lake.z+sin(a)*d+(r0()-.5)*4),s:f3(.45+r0()*.25),yaw:f3(r0()*6.3)})}
// lagoons: a footpath from the nearest road, a jetty or a bench, reeds, boulders, sunken logs, lily pads
for(const l of lagoons){const r=mul(9100+l.kind*77),at=(a,d)=>{const R=lgR(l,a)+d;return[l.x+cos(a)*R,l.z+sin(a)*R]},und=(k,x,z,s,o={})=>reeds.push({k,v:floor(r()*97),x:f3(x),z:f3(z),s:f3(s),yaw:f3(r()*6.28),...o});
  let best=null;for(let i=0;i<72;i++){const a=i/72*2*PI,q=atan2(sin(a-l.up),cos(a-l.up));if(l.kind===2&&abs(q)<1.1)continue;for(let d=2;d<78;d+=1.5){const[x,z]=at(a,d);if(parcelAt(x,z)||lotAt(x,z,2)||areaAt(x,z,1)||(creekAt(x,z)?.d??9)<2)break;const o=roadAt(x,z);if(o&&o.e<.4+(o.r.walk?o.r.walk[0]:0)){if(!best||d<best.d)best={a,d};break}}}
  if(best){const n=5,b=r()*3,P=[];for(let i=0;i<=n;i++){const[x,z]=at(best.a+sin(i/n*PI)*.05*sin(i*1.9+b)*(30/l.r),l.beach*.5+(best.d-l.beach*.5)*i/n);P.push([x,z])}for(let i=0;i<n;i++)addDrive({w:1.5,m:'gravel',path:1,pts:[P[i],P[i+1]]});l.path=[f3(P[n][0]),f3(P[n][1])]}
  const pa=best?best.a:0;l.way=f3(pa);
  const jet=(a,len)=>{const[x,z]=at(a,1.5-len/2);props.push({k:'jetty',p:[f3(x),f3(l.y+.4),f3(z)],yaw:f3(atan2(cos(a),sin(a))),w:1.6,l:len});l.jetty=f3(a)},seat=(a,d)=>{const[x,z]=at(a,d);prop('bench',x,z,atan2(l.x-x,l.z-z),{force:1},1)};
  if(l.kind<2)jet(pa+(l.kind?.5:-.42),l.kind?6:9);seat(pa+(l.kind===1?-.35:.4),l.beach+1.1);if(l.kind===0)seat(pa+1.5,l.beach+1.2);
  if(l.kind===1){const[x,z]=at(l.jetty+.16,-3.2);props.push({k:'rowboat',p:[f3(x),f3(l.y-.05),f3(z)],yaw:f3(r()*6)})}
  const clear=a=>[pa,l.jetty??9].some(q=>abs(atan2(sin(a-q),cos(a-q)))*l.r<3.4);
  for(let i=0,n=[90,60,26][l.kind];i<n;i++){const a=i/n*2*PI;if(vn(i/7+l.kind*9,5)<.52||clear(a)||l.kind===2&&abs(atan2(sin(a-l.up),cos(a-l.up)))<.9)continue;for(let j=0;j<4;j++){const[x,z]=at(a+(r()-.5)*.09,-.2-r()*1.6);und('reed',x,z,.42+r()*.3)}}
  for(let c=0;c<[7,6,5][l.kind];c++){const a=r()*2*PI;if(clear(a))continue;for(let j=0;j<5;j++){const[x,z]=at(a+(r()-.5)*.3,-3.4*r()+.9);und('rock',x,z,j?.5+r()*.9:1.5+r()*1.1)}}
  if(l.kind!==1)for(let i=0;i<14;i++){const a=r()*2*PI,[x,z]=at(a,-l.r*(.25+r()*.6));und('rock',x,z,.4+r()*1.1)}
  if(l.kind===1){for(let i=0;i<9;i++){const a=r()*2*PI;if(clear(a))continue;const[x,z]=at(a,-1.2-r()*5);und('log',x,z,1.1+r()*.9)}for(let i=0;i<26;i++){const a=r()*2*PI;if(clear(a))continue;const[x,z]=at(a,.6+r()*3);und('fern',x,z,.7+r()*.6)}}
  l.pads=[];if(l.kind===1)for(let c=0;c<17;c++){const a=r()*2*PI,d=-1.8-r()*l.r*.42;if(abs(atan2(sin(a-l.jetty),cos(a-l.jetty)))<.3)continue;const[x,z]=at(a,d),n=9+floor(r()*16);for(let j=0;j<n;j++){const q=r()*6.28,R=Math.sqrt(r())*2.5,s=.13+r()*.17,u=x+cos(q)*R,v=z+sin(q)*R;if(lagoonD(l,u,v)<-.5&&!l.pads.some(p=>hypot(p[0]-u,p[1]-v)<(p[2]+s)*.86))l.pads.push([f3(u),f3(v),f3(s),f3(r()*6.28),r()<.09?1:0])}}
  if(l.kind===2){const A=l.up;for(let i=0;i<44;i++){const k=(i%22)/21*2-1,row=i<22?0:1,a=A+k*.62;if(abs(k)<.24)continue;const[x,z]=at(a,1.1+row*1.3+r()*.5);und('rock',x,z,(row?1.5:1.25)+r()*.9)}for(const[q,d,s]of[[-.19,1.1,1.25],[.19,1.2,1.35],[-.27,.2,1.1],[.28,.3,1.],[-.17,2.3,1.],[.17,2.4,1.05],[-.02,.55,.62],[.07,.3,.5]]){const[x,z]=at(A+q,d);und('rock',x,z,s)}for(let i=0;i<10;i++){const[x,z]=at(A+(r()-.5)*.7,-1.2-r()*1.8);und('rock',x,z,.45+r()*.4)}
    for(let i=0;i<22;i++){const[x,z]=at(A+(r()-.5)*1.5,2.6+r()*5);und('fern',x,z,.7+r()*.7)}l.fall={a:f3(A),w:2.2,p:at(A,2.75).map(f3),q:at(A,-.35).map(f3),src:at(A,9).map(f3)}}}
if(!MP)for(const[x,z]of[[430,-600],[-540,-560],[260,470],[-470,470]])if(okAt(x,z,3)){prop('tent',x,z,r0()*6,{},1.8);prop('campfire',x+3.2,z+.8,0,{},.8);prop('logseat',x+3.4,z+2.5,.2,{},.8)}

// ------------------------------------------------------------------ flat things: k 1 patch, 2 manhole, 3 drain, 4 ramp pad, 5 tree pit, 6 oil
const decals=[];{const rd=mul(5150),put=(r,s,off,k,w,l,turn=0)=>{const p=along(r,s),x=p.x-p.dz*off,z=p.z+p.dx*off;if(bridgeAt(x,z,2))return;decals.push({k,x:f3(x),z:f3(z),yaw:f3(atan2(p.dx,p.dz)+turn),w,l})};
 for(const c of ramps){const e=roadAt(c.x,c.z);if(e&&abs(e.e)<.5)decals.push({k:4,x:f3(c.x+c.nx*.62),z:f3(c.z+c.nz*.62),yaw:f3(atan2(c.nx,c.nz)),w:1.2,l:.6})}
 for(const r of roads){if(r.kind==='track'||r.pave)continue;for(let s=20+rd()*20;s<r.len-14;s+=26+rd()*46){const o=(rd()-.5)*(r.w-2.6);if(!roadsAt(along(r,s).x,along(r,s).z).some(q=>q.r!==r&&q.e<5))put(r,s,o,1,+(1+rd()*1.5).toFixed(2),+(1.4+rd()*4).toFixed(2))}
  if(r.kerb){for(let s=31;s<r.len-10;s+=58)put(r,s,(floor(s)%2?1:-1)*r.w*.22,2,.72,.72);for(let s=44;s<r.len-16;s+=64)for(const k of[-1,1]){const p=along(r,s),x=p.x-p.dz*k*(r.w/2-.2),z=p.z+p.dx*k*(r.w/2-.2),e=roadAt(x,z),d=driveAt(p.x-p.dz*k*(r.w/2+.6),p.z+p.dx*k*(r.w/2+.6),1);if(e&&e.e>-.3&&!d&&!crossAt(r,s,2))put(r,s,k*(r.w/2-.225),3,.42,.86)}}}
 for(const a of parking)for(const[x,z]of a.bays||[])if(rd()<.6){const[u,v]=toW(a,x,z);decals.push({k:6,x:f3(u),z:f3(v),yaw:rd()*6,w:.9,l:1.3})}}

// ------------------------------------------------------------------ cars (they face local -z)
// Before engines: what the lines above set along the roads is taken away again, only the bridges stay
if(MP?.old){lamps.length=wires.length=decals.length=0;og.clear();for(let i=props.length;i--;)if(props[i].k!=='bridge')props.splice(i,1)}
MP?.streets?.({roads,sAt,byId,lots,areas,prop,props,sideAt,along,other,toW,toL,atan2,hold,busy,okAt,lotAt,driveAt,crossAt,roadsAt,waterD,heightAt,f3,mk,mul,lamp,crossings,LY,fence});
const HUE_OF={p964:['#c4a212','#a3160f','#17181a','#4a1238','#16343a'],countach:['#a3130d','#c4c3bd','#141416','#bd970f','#16306a'],...Object.fromEntries(Object.entries(KNOWN).filter(([,c])=>c.parked!==0).map(([k,c])=>[k,c.hues]))};
const CARC=['#5d7386','#8b3a2b','#24382c','#c9c4b5','#2c2c30','#a0714a','#3c4d63','#d8d4c8','#6b4636','#9aa0a4','#7a1f1f','#b8b4a8'],pick=(a,r=r0)=>a[floor(r()*a.length)],KD=['sedan','hatchback','wagon','pickup','van','offroader','sport','wagon','hatchback','sedan','boxtruck'];
const car=(kind,color,x,z,yaw,o)=>{if(MP?.old||busy(x,z,1.5))return null;hold(x,z,1.9);const c={id:cars.length,kind,color,p:[f3(x),f3(heightAt(x,z)),f3(z)],yaw:f3(yaw),...o};cars.push(c);return c};
for(let s=mx(-205);s<mx(300);s+=6.6)for(const side of[-1,1]){if(r0()>.62||byId.main.mark==='bike'||crossAt(byId.main,s,5.4))continue;const p=along(byId.main,s),q=sideAt(byId.main,s,side,-1.15);if(roadsAt(q.x,q.z).some(o=>o.r.id!=='main'&&o.e<6.5)||driveAt(q.x,q.z,2.6))continue;const f=driveAt(sideAt(byId.main,s,side,.6).x,sideAt(byId.main,s,side,.6).z,2.2);if(f&&!f.path)continue;car(pick(KD),pick(CARC),q.x,q.z,atan2(-p.dx*side,-p.dz*side))}
for(const r of roads)if(/avenue|street|drive/.test(r.kind)&&r.id!=='square'&&!MP)for(let s=24;s<r.len-22;s+=11){if(r0()>.15||crossAt(r,s,6))continue;const side=r0()<.5?1:-1,p=along(r,s),q=sideAt(r,s,side,-1.1),k=sideAt(r,s,side,.8);if(roadsAt(q.x,q.z).some(o=>o.r!==r&&o.e<7))continue;const d=driveAt(k.x,k.z,3.4);if(d&&!d.path||bridgeAt(q.x,q.z,3))continue;car(pick(KD),pick(CARC),q.x,q.z,atan2(-p.dx*side,-p.dz*side))}
for(const a of parking){a.bays=[];for(const z of a.rear?[a.d/2-2.7,-a.d/2+2.7]:[-a.d/2+2.7]){const m=z<0&&a.rear?7:2;for(let x=-a.w/2+m;x<a.w/2-m+.6;x+=2.75){a.bays.push([x,z]);if(r0()<.45){const[u,v]=toW(a,x,z);car(pick(KD),pick(CARC),u,v,a.yaw+(r0()<.75?0:PI))}}}}
for(const l of lots){const r=mul(l.seed+5),home=l.kind==='house',x=l.gar?l.gar.x:l.drv;l.kindOf=kindOf(l);
  if(home&&x!=null&&r()<(l.gar?.5:.68)){const z0=l.e.z1+.15,o=reach(z=>toW(l,x,z),z0,byId[l.road].walk?byId[l.road].walk[0]+byId[l.road].walk[1]:.9,40),room=o?o.z-z0:0,a=r(),b=r(),c=r();if(room>4.9){const[u,v]=toW(l,x,z0+2.45+min(3.5,room-4.9)*a);car(l.tag==='farm'?'pickup':KD[floor(b*KD.length)],pick(CARC,r),u,v,l.yaw+(c<.7?0:PI),{lot:l.id})}}
  if(l.kind==='barn'){const[u,v]=toW(l,l.e.x1+3,2);if(!lotAt(u,v,1))car('tractor',pick(['#a8322a','#3a6a34','#b8862a'],r),u,v,l.yaw+.4,{lot:l.id})}
  if(l.kind==='police')for(const k of[-1,1]){const[u,v]=toW(l,l.e.x1+2.4,k*3);if(okAt(u,v,1))car('police','#e8e8e4',u,v,l.yaw,{lot:l.id})}
  if(l.kind==='workshop'){const[u,v]=toW(l,l.e.x1+2.2,0);if(okAt(u,v,1))car('sedan','#6b5a4a',u,v,l.yaw+.2,{wreck:1,lot:l.id})}}

MP?.cars?.({roads,lots,areas,car,pick,CARC,KD,r0,sideAt,along,crossAt,roadsAt,driveAt,bridgeAt,atan2,toW,cars});
if(MP?.cover)cover(MP,MP.cover,{byId,along,sideAt,crossAt,busy,hold,heightAt,lotAt,driveAt,bridgeAt,waterD,mul,cars});
for(const l of lots)if(l.kind==='workshop'){const[u,v]=toW(l,1.95,1.05);cars.push({id:cars.length,kind:'sedan',color:'#3f6f78',p:[f3(u),f3(heightAt(u,v)),f3(v)],yaw:f3(l.yaw),lot:l.id})} // the one being worked on, in the bay
for(const l of lots)if(l.plan==='firestation'){const[u,v]=toW(l,-.75,2.6);cars.push({id:cars.length,kind:'van',color:'#9c1512',own:1,p:[f3(u),f3(heightAt(u,v)),f3(v)],yaw:f3(l.yaw+Math.PI),lot:l.id})} // the rescue van, nose to the open door
for(const l of lots)if(l.plan==='parking_garage')for(let k=0;k<12;k++){const h=(k*61+Math.abs(floor(l.x)))%97;if(h<30)continue;const s=k%2?1:-1,[u,v]=toW(l,-6.5+2.6*(k>>1),s*12.9);cars.push({id:cars.length,kind:['sedan','wagon','hatchback','sport','van','pickup'][h%6],color:['#24382c','#c9c4b5','#7a1f1f','#3a5a7c','#8c8f90','#1f2326'][(h>>2)%6],p:[f3(u),f3(heightAt(u,v)+.1),f3(v)],yaw:f3(l.yaw+(h%5?0:Math.PI)),lot:l.id})} // the ground floor of the garage
for(const l of lots)if(l.plan==='motel')for(const[x,k,c]of[[-2.6,'wagon','#24382c'],[6.6,'sedan','#c9c4b5'],[11.2,'pickup','#7a1f1f']]){const[u,v]=toW(l,x,8.9);cars.push({id:cars.length,kind:k,color:c,p:[f3(u),f3(heightAt(u,v)),f3(v)],yaw:f3(l.yaw+(k==='sedan'?PI:0)),lot:l.id})}
// ------------------------------------------------------------------ trees
// k: index into this list, the same order as floraKit().trees
export const TREES=['pine_tall','pine_bent','pine_full','oak_wide','maple','birch','snag'];
const SPEC={maple:4,walnut:3,court:3,cherry:4,water:4,linden:3,north:4,mill:3,orchard:3,ferry:4,school:4,square:3};
for(const r of roads)if(r.walk&&r.kind!=='main')for(const side of[-1,1])for(let s=17+side*3;s<r.len-14;s+=r.kind==='avenue'?17:14){const q=sideAt(r,s+(r0()-.5)*2,side,MP?.85:r.walk[0]*.5+.05);if(r0()<(MP?.45:.14)||other(r,q,4)||!okAt(q.x,q.z,1.1)||driveAt(q.x,q.z,1.4)||bridgeAt(q.x,q.z,1.2))continue;hold(q.x,q.z,.6);streetTrees.push({k:r0()<.12?5:SPEC[r.id]??4,x:f3(q.x),z:f3(q.z),s:f3(.62+r0()*.3),yaw:f3(r0()*6.28),street:1,...(MP?{pit:1}:{})});if(MP)decals.push({k:5,x:f3(q.x),z:f3(q.z),yaw:f3(q.yaw),w:1.15,l:1.15})}
for(let s=mx(-190);s<mx(190);s+=17)for(const side of[-1,1]){const q=sideAt(byId.main,s+side*3,side,.85);if(other(byId.main,q,4)||!okAt(q.x,q.z,1.2))continue;hold(q.x,q.z,.7);streetTrees.push({k:5,x:f3(q.x),z:f3(q.z),s:.5+f3(r0()*.12),yaw:f3(r0()*6.28),street:1,pit:1});decals.push({k:5,x:f3(q.x),z:f3(q.z),yaw:f3(q.yaw),w:1.15,l:1.15})}
// broad crowns between the shops, wherever a kerb has room for one (own dice, so nothing else in town moves)
{const r9=mul(977);for(let s=mx(-186);s<mx(186);s+=2.5)for(const side of[-1,1]){const q=sideAt(byId.main,s,side,.85);if(streetTrees.some(t=>t.street&&hypot(t.x-q.x,t.z-q.z)<11.5)||other(byId.main,q,4)||!okAt(q.x,q.z,.95))continue;hold(q.x,q.z,.7);streetTrees.push({k:r9()<.75?4:5,x:f3(q.x),z:f3(q.z),s:f3(.50+r9()*.14),yaw:f3(r9()*6.28),street:1,pit:1});decals.push({k:5,x:f3(q.x),z:f3(q.z),yaw:f3(q.yaw),w:1.15,l:1.15})}}
const PARKS=MP?MP.parks(areas):[[green,16,3],[areas.find(a=>a.k==='park'),26,3],[areas.find(a=>a.k==='cemetery'),12,3],[areas.find(a=>a.k==='schoolyard'),6,4]];
// No street tree right before the door of a public building: the town hall and the church are there to be seen from the road
if(MP?.fewer)for(let i=streetTrees.length;i--;){const t=streetTrees[i],v=sin(t.x*12.9898+t.z*78.233)*43758.5453;if(t.street&&v-floor(v)<MP.fewer){streetTrees.splice(i,1);const j=decals.findIndex(d=>d.k===5&&d.x===t.x&&d.z===t.z);if(j>=0)decals.splice(j,1)}}
if(MP?.old)streetTrees.length=0;
for(const t of MP?.trees?.()||[])if(!MP.cherry||!lotAt(t.x,t.z,1.4)&&!((roadsAt(t.x,t.z)[0]?.e??9)<.9)&&waterD(t.x,t.z)>.6)streetTrees.push({k:t.k,x:f3(t.x),z:f3(t.z),s:t.s||f3(.55+r0()*.2),yaw:f3(r0()*6.28)});
for(const l of lots)if(/^(townhall|church|library|school|bank|police|postoffice|firestation|cinema|clinic)$/.test(l.plan))for(let i=streetTrees.length;i--;){const t=streetTrees[i],dx=t.x-l.x,dz=t.z-l.z,c=cos(l.yaw),n=sin(l.yaw),x=dx*c-dz*n,z=dx*n+dz*c;if(z>0&&z<l.e.z1+l.setback+9&&abs(x-(l.front||0))<5.5)streetTrees.splice(i,1)}
for(const[a,n,k]of PARKS)for(let i=0,t=0;i<n&&t<n*12;t++){const x=(r0()-.5)*(a.w-5),z=(r0()-.5)*(a.d-5),[u,v]=toW(a,x,z);if(a===green&&hypot(x,z)<13||!okAt(u,v,3)||driveAt(u,v,1.6))continue;if(areaAt(u,v)?.k!==a.k)continue;hold(u,v,3.2);i++;streetTrees.push({k:k+floor(r0()*3),x:f3(u),z:f3(v),s:f3(.8+r0()*.35),yaw:f3(r0()*6.28)})}

// The railway came after all of this: what stood on its way is gone, everything else is where it was
if(rail){const drop=(L,m,at=o=>[o.p[0],o.p[2]])=>{for(let i=L.length;i--;){const[x,z]=at(L[i]);if(railD(x,z)<(typeof m==='function'?m(L[i]):m)||rail.haltAt(rail.near(x,z)?.s??0,3)&&(rail.near(x,z)?.d??-99)>-9&&rail.near(x,z).d<0)L.splice(i,1)}},t=o=>[o.x,o.z];
  drop(props,p=>p.k==='bridge'?0:p.k==='townsign'?7:/^fence/.test(p.k)&&rail.near(p.p[0],p.p[2])?.d>-7&&areaAt(p.p[0],p.p[2],1)?.crop==='pasture'?99:5);drop(lamps,4.6);drop(cars,6);drop(streetTrees,7,t);drop(decals,3.4,t);lamps.forEach((l,i)=>{l.id=i});cars.forEach((c,i)=>{c.id=i});for(let i=wires.length;i--;)if(!props.includes(wires[i].a)||!props.includes(wires[i].b))wires.splice(i,1)}
// What belongs to the railway: stations, and the posts at the crossings (railprops.js). x: metres beside the track, on the side of the town
if(rail){const put=(k,s,x,o={},turn=0,y)=>{const q=rail.at(s),X=q.x-q.dz*x,Z=q.z+q.dx*x;props.push({k,p:[f3(X),f3(y??heightAt(X,Z)),f3(Z)],yaw:f3(atan2(-q.dx,-q.dz)+turn),...o})},OUT=-PI/2; // turned by OUT, the front (+z) looks at the track
  for(const h of rail.halts){const y=rail.y(h.s),T=y+1.25,n=8,l=(h.s1-h.s0)/n,near=h.way>0?h.s0:h.s1,far=h.way>0?h.s1:h.s0;for(let i=0;i<n;i++)put('platform',h.s0+l*(i+.5),0,{l,...(i===5?{gap:1}:{}),...(i===0||i===4?{end:1}:{})},0,y);
    // the ramp goes down to the road, on the other end there are steps, and more of them in the middle
    put('platramp',near-h.way*4.8,0,{l:9.6},h.way>0?0:PI,y);if(h.way<0){const r=props[props.length-1],q=rail.at(near-h.way*4.8),x=7.3;r.p[0]=f3(q.x-q.dz*x);r.p[2]=f3(q.z+q.dx*x)}
    put('platsteps',h.s0+l*5.5,0,{w:3},0,y);const S=h.s0+l*3;put('stationshed',S,4.2,{},OUT,T);for(const u of[-24,24])put('stationsign',h.s+u,5.05,{txt:h.name},OUT,T);for(const u of[-16,9,16,30])put('bench',h.s+u,5.05,{},OUT,T);put('stationclock',S+5.4,3.6,{},0,T);put('bin',S-4.2,5,{},OUT,T);
    for(const u of[-33,-19,0,19,33]){const q=rail.at(h.s+u),x=5.2;lamps.push({id:lamps.length,p:[f3(q.x-q.dz*x),f3(T),f3(q.z+q.dx*x)],yaw:f3(atan2(-q.dx,-q.dz)+OUT),h:3.7,arm:.5,kind:'town',on:1,c:'#ffe9cc',i:34,r:13})}}
  rail.posts=[];for(const c of rail.pass){for(const k of[-1,1]){const tx=c.rx*k,tz=c.rz*k,w=c.rw/2+.95;let u=4,x,z;do{u+=.1;x=c.x-tx*u-tz*w;z=c.z-tz*u+tx*w}while(railD(x,z)<3.7);const o={k:'crossbuck',p:[f3(x),f3(heightAt(x,z)),f3(z)],yaw:f3(atan2(-tx,-tz))};props.push(o);rail.posts.push({o,c,k,l:c.rw/2+.7})}
    const s=c.s+(c.w/2+3.2)*(rail.haltAt(c.s+c.w/2+3.2,14)?-1:1),q=rail.at(s),X=q.x+q.dz*4.3,Z=q.z-q.dx*4.3;props.push({k:'railbox',p:[f3(X),f3(heightAt(X,Z)),f3(Z)],yaw:f3(atan2(-q.dx,-q.dz)+OUT)})}}
// signs on the way to the stations: near the start of the game, and where one turns off Main Street. mi: what is left to go
if(rail&&!MP)for(const[id,s,d,sd,txt,mi]of[['maple',106,-1,0,'NORTH ROAD','1/2 MILE'],['north',26,1,1,'NORTH ROAD','1/2 MILE'],['mill',30,1,1,'MILL ROAD','1/2 MILE'],['main',mx(150),1,1,'HOLLOW PINE','600 YARDS']]){const r=byId[id];let ok=0;for(const side of sd?[sd,-sd]:[1,-1])for(let j=0;j<16&&!ok;j++){const u=s+d*j,q=sideAt(r,u,side,1),p=along(r,u);if(prop('trainsign',q.x,q.z,atan2(-p.dx*d,-p.dz*d),{txt,mi},.35))ok=1}}
// ------------------------------------------------------------------ yards, made when asked for
const yards=new Map();
export function yardOf(l){let Y=yards.get(l.id);if(Y)return Y;Y={props:[],trees:[],under:[]};yards.set(l.id,Y);if(l.kind!=='house'&&l.kind!=='row'){if(l.kind==='barn'){const add=(k,x,z,yaw,o)=>{const[u,v]=toW(l,x,z);if(!lotAt(u,v,.6)&&!driveAt(u,v,.5))Y.props.push(mk(k,u,v,l.yaw+yaw,o))};add('trough',l.e.x1+3.4,-1,PI/2,{});add('pallets',l.e.x1+1.4,l.e.z1-1.6,.2,{});add('silo',l.e.x1+4.5,-6,0,{h:9,r:2.1});add('windmill',l.e.x0-3.5,-9,0,{h:9});for(let i=0;i<4;i++)add('haybale',l.e.x0-1.6-(i%2),2+i*1.4,i*.4,{})}return Y}
  const r=mul(l.seed+9),q=(x,z)=>toW(l,x,z),occ=[],P=l.pz,E=l.e,row=l.kind==='row';
  const free=(u,v,m)=>!lotAt(u,v,m)&&!driveAt(u,v,m*.7)&&waterD(u,v)>1&&!busy(u,v,m)&&!occ.some(o=>hypot(o[0]-u,o[1]-v)<o[2]+m)&&!((roadsAt(u,v)[0]?.e??9)<.35),add=(k,x,z,yaw,o={},m=.6)=>{const[u,v]=q(x,z);if(!free(u,v,m))return 0;occ.push([u,v,m]);Y.props.push(mk(k,u,v,l.yaw+yaw,o));return 1},plant=(k,x,z,s,m=.4,o)=>{const[u,v]=q(x,z);if(!free(u,v,m))return;occ.push([u,v,m]);Y.under.push({k,v:floor(r()*97),x:f3(u),z:f3(v),s:f3(s),yaw:f3(r()*6.28),...o})},tree=(x,z,k,s,m=2.2)=>{const[u,v]=q(x,z);if(!free(u,v,m)||parcelAt(u,v)!==l)return;occ.push([u,v,m]);Y.trees.push({k,x:f3(u),z:f3(v),s:f3(s),yaw:f3(r()*6.28),yard:1})};
  const pc=(E.x0+E.x1)/2,bx=(E.x0+E.x1)/2,back=P.z0;
  // back fence line: each home owns its right side and rear; the left side too if nobody lives there
  const nb=x=>{const[u,v]=q(x,-1),o=parcelAt(u,v);return o&&o!==l},sty=row?'board':l.tag==='farm'?'rail':/ranch|suburb/.test(l.tag)?pick(['board','board','rail'],r):/old|colonial/.test(l.tag)?pick(['picket','board','picket'],r):/modern/.test(l.tag)?'board':pick(['picket','rail','board'],r),FC={c:pick(['#a08a6c','#8a7458','#93866f'],r)};
  if(row||r()<.72){const zf=row?E.z0:min(E.z1-2.5,1.5);fence([[P.x1,zf],[P.x1,back+.1]],l,sty,Y.props,FC);fence([[P.x1,back+.1],[P.x0,back+.1]],l,sty,Y.props,FC);if(!nb(P.x0-1.2))fence([[P.x0,back+.1],[P.x0,zf]],l,sty,Y.props,FC);if(!row&&sty!=='rail'){fence([[E.x1+.1,zf],[P.x1,zf]],l,sty,Y.props,FC);fence([[P.x0,zf],[E.x0-.1,zf]],l,sty,Y.props,FC)}}
  if(!row&&/old|colonial|bungalow/.test(l.tag)&&r()<.34){const z=P.z1-.25;fence([[P.x0+.2,z],[l.front-1,z]],l,'picket',Y.props);fence([[l.front+1,z],[P.x1-.2,z]],l,'picket',Y.props)}
  else if(!row&&r()<.3){const z=P.z1-.7;for(let x=P.x0+.6;x<P.x1-.4;x+=.75)if(abs(x-l.front)>1.3)plant('hedge',x,z,.62+r()*.06,.28,{yaw:f3(l.yaw+(Math.round(x/.75)%2?PI:0)+.05*sin(x*7))})}
  // front garden
  {let z=P.z1+.1;if(!row){const o={num:100+l.i*2,c:floor(r()*4)},v=l.drv!=null&&l.drv>l.front||l.gar?-1:1,w=byId[l.road].walk?l.e.z1+l.setback-.45:z;for(const k of[1.5,-1.5,2.4,-2.4,3.6])if(add('mailbox',l.front+v*k,w,0,o,.2))break};if(!row)for(let x=E.x0+.6;x<E.x1-.3;x+=1.05+r()*.5)if(abs(x-l.front)>1.5&&r()<.72)plant(r()<.3?'flower':'shrub',x,E.z1+.65+r()*.25,.62+r()*.4,.4);if(row&&r()<.7)plant('shrub',l.front-2.4,E.z1+1,.6)}
  if(!row){if(r()<.72)tree(E.x0+1.5+r()*(E.x1-E.x0-3),E.z1+4+r()*2,pick([3,4,4,5,2],r),.5+r()*.28,2.4);if(r()<.25)add('birdbath',l.front-3.4,E.z1+3.4,0,{},.45);if(l.tag==='modern'&&r()<.5)plant('rock',l.front+4,E.z1+3.6,.7,.8);add('bin',(l.gar||l.drv>0?E.x0-.45:E.x1+.45),r()*3-3,PI/2*(l.gar||l.drv>0?-1:1),{wheelie:1,c:r()<.5?'#2c4a3a':'#3a3f4a'},.35)}
  // back garden
  const W=P.x1-P.x0,B=E.z0-P.z0,rx=()=>P.x0+1.8+r()*(W-3.6),rz=(d=1.6)=>P.z0+d+r()*max(0,B-d-2);
  // things people leave about, so that no two yards look the same
  const more=(rx,rz)=>{const q=mul(l.seed+77),on=p=>q()<p,BK=['#8a2a24','#2c4a6e','#3a5a3c'],far=/lake|farm/.test(l.tag);
    if(on(.34)){const v=on(.5)?1:0;add('patioset',bx+(q()-.5)*4,E.z0-2.4,q()*3,{v},1.5)}else if(on(.4)){const x=rx(),z=rz(2.2);if(add('firepit',x,z,0,{},.8))for(let i=0,n=2+floor(q()*3),v=floor(q()*3);i<n;i++){const a=i*1.5+q()*.4;add('lawnchair',x+sin(a)*1.75,z+cos(a)*1.75,a+PI,{v},.36)}}
    if(on(.2)){const v=floor(q()*3),x=l.front+(q()<.5?3.2:-3.4),z=E.z1+2.6;add('lawnchair',x,z,.2,{v},.4);add('lawnchair',x+.95,z+.1,-.25,{v},.4)}
    if(on(.22))add('bike',(l.gar?l.gar.x-l.gar.w/2-.9:E.x0+1.2),E.z1+.5,.06,{c:BK[floor(q()*3)],v:on(.3)?1:0},.55);if(on(.13))add('bike',rx(),rz(1.6),q()*6,{c:BK[floor(q()*3)]},.6);
    if(on(.17))add('wheelbarrow',rx(),rz(1.6),q()*6,{},.6);if(on(.15))add('mower',rx(),rz(1.8),q()*6,{},.6);if(on(.12))add('kidpool',rx(),rz(1.8),0,{},1);if(on(.10))add('hammock',rx(),rz(2),q()*3,{},1.9);
    if(on(.07)){const x=l.front+3+q()*2;for(let i=0;i<3;i++)add('flamingo',x+i*.7,E.z1+1.9+(i%2)*.6,q()*2-1,{},.22)}if(on(.12))add('yardflag',l.front-4.2,E.z1+3,0,{},.4);if(on(.045))add('forsale',l.front+(l.drv>l.front?-3.6:3.6),P.z1-1.2,0,{v:floor(q()*2)},.5);
    if(on(.08))add('ladder',E.x0-.55,E.z0+3+q()*2,-PI/2,{},.4);if(far&&on(.55))add('propane',E.x1+2.4,E.z0+1.4,PI/2,{},1.2);if(l.tag==='lake'&&on(.4))add('trailerboat',P.x0+2.2,E.z0+1,0,{},2);if(far&&on(.35))add('woodpile',E.x0+1.6,E.z0-1.1,0,{},.8)};
  if(!row){if(r()<.42)add('shed',r()<.5?P.x0+2.2:P.x1-2.2,P.z0+2,0,{c:pick(['#8a3a2a','#6a6f68','#c9c4b5','#5d7386'],r)},1.9);if(r()<.4)add('grill',bx+(r()-.5)*4,E.z0-2.2,r()*3,{},.5);if(r()<.45)add('picnic',rx(),rz(2),r()*3,{},1.3);if(r()<.24)add('swing',rx(),rz(2),r()<.5?0:PI/2,{},1.8);if(r()<.14)add('trampoline',rx(),rz(2.4),0,{},2);if(r()<.2)add('doghouse',rx(),rz(1.2),r()*6,{},.8);if(r()<.24)add('clothesline',rx(),rz(1.6),r()<.5?0:PI/2,{v:floor(r()*9)},1.7);if(r()<.3)add('gardenbed',rx(),rz(1.4),0,{v:floor(r()*9)},1.3);if(r()<.1)add('pool',rx(),rz(2.8),0,{},2.4);if(r()<.2)add('woodpile',E.x0-1.1,E.z0+2.5,PI/2,{},.8);if(l.gar&&r()<.22)add('hoop',l.gar.x+l.gar.w/2+.5,E.z1+4,PI,{},.4);
    more(rx,rz);
    const n=l.tag==='modern'?4:/lake|farm/.test(l.tag)?4:2;for(let i=0;i<n;i++)if(r()<.8)tree(rx(),rz(1.8),/lake|modern/.test(l.tag)?pick([0,1,2,5],r):pick([3,4,4,5,2],r),.55+r()*.4,2.2);if(/lake|modern/.test(l.tag))for(let i=0;i<4;i++)plant(pick(['fern','rock','shrub'],r),rx(),rz(1),.7,.5)}
  else{if(r()<.6)add('bin',E.x0+1,E.z0-.7,0,{wheelie:1,c:'#3a3f4a'},.35);if(r()<.5)add('gardenbed',E.x0+2.2,P.z0+2,0,{v:floor(r()*9)},1.1);if(r()<.4)tree(E.x0+3,P.z0+2.6,5,.5,1.4)}
  for(const A of[Y.trees,Y.under])for(const t of A)t.y=f3(heightAt(t.x,t.z));return Y}

// ------------------------------------------------------------------ 50 m squares and queries
const N=SIZE/CH,sq=(list,pos)=>{const m=new Map();for(const o of list){const[x,z]=pos(o),k=chunkOf(x,z),a=m.get(k);if(a)a.push(o);else m.set(k,[o])}return m};
const LQ=sq(lots,l=>[l.x,l.z]),PQ=sq(props,p=>[p.p[0],p.p[2]]),MQ=sq(lamps,p=>[p.p[0],p.p[2]]),CQ=sq(cars,p=>[p.p[0],p.p[2]]),TQ=sq(streetTrees,t=>[t.x,t.z]),RQ=sq(reeds,t=>[t.x,t.z]);
export const CHUNK=CH,CHUNKS=N;
const inSq=(i,j,x,z)=>chunkOf(x,z)===i*100+j,yardsBy=(i,j,f,pos)=>{const out=[];for(let a=max(0,i-1);a<=min(N-1,i+1);a++)for(let b=max(0,j-1);b<=min(N-1,j+1);b++)for(const l of LQ.get(a*100+b)||NONE)for(const o of yardOf(l)[f]){const[x,z]=pos(o);if(inSq(i,j,x,z))out.push(o)}return out};
const memo=f=>{const m=new Map();return(i,j)=>{if(i<0||j<0||i>=N||j>=N)return NONE;const k=i*100+j;let a=m.get(k);if(!a)m.set(k,a=f(i,j));return a}};
// props standing in one square: street furniture and what is in the yards
export const chunkProps=memo((i,j)=>[...(PQ.get(i*100+j)||NONE),...yardsBy(i,j,'props',p=>[p.p[0],p.p[2]])]);
// trees in one square: {k,x,y,z,s,yaw}
export const chunkTrees=memo((i,j)=>{const out=[...(TQ.get(i*100+j)||NONE)],G=4.9,r=mul(i*7331+j*97+5);for(const t of out)t.y??=f3(heightAt(t.x,t.z));out.push(...yardsBy(i,j,'trees',t=>[t.x,t.z]));const m=floor(CH/G),h=CH/m;
  for(let a=0;a<m;a++)for(let b=0;b<m;b++){const x=-HALF+i*CH+(a+.5+(r()-.5)*.82)*h,z=-HALF+j*CH+(b+.5+(r()-.5)*.82)*h,p=r(),c=r(),s=r(),y=r();if(max(abs(x),abs(z))>HALF-2||desertD(x,z)<2)continue;const f=forestAt(x,z);if(p>f*.86){if(f<.02&&p>.9935&&railD(x,z)>8&&!MP?.open(x,z)&&!lotAt(x,z,5)&&okAt(x,z,2.6)&&!areaAt(x,z,1)&&!parcelAt(x,z)&&!(roadsAt(x,z)[0]?.e<4))out.push({k:3+floor(c*3),x:f3(x),z:f3(z),s:f3(.8+s*.4),yaw:f3(y*6.28),y:f3(heightAt(x,z))});continue}
    if(busy(x,z,1.2)||lotAt(x,z,2)||railD(x,z)<7)continue;const sp=vn(x/60+80,z/60+12);out.push({k:MP?.tree?MP.tree(sp,c):c<.05?6:sp>.5&&c<.8?3+floor(c*3.7)%3:floor(c*2.99),x:f3(x),z:f3(z),s:f3(.72+s*.5),yaw:f3(y*6.28),y:f3(heightAt(x,z))})}return out});
// low growth in one square: {k:'fern'|'bush'|'rock'|'log'|'stump'|'mushroom'|'deadBranch'|'flower'|'shrub'|'hedge'|'reed'|'corn', v, x,y,z,s,yaw}
export const chunkUnder=memo((i,j)=>{const out=[...(RQ.get(i*100+j)||NONE),...yardsBy(i,j,'under',t=>[t.x,t.z])],r=mul(i*911+j*3571+9),G=2.1,m=floor(CH/G),h=CH/m;
  for(let a=0;a<m;a++)for(let b=0;b<m;b++){const x=-HALF+i*CH+(a+r())*h,z=-HALF+j*CH+(b+r())*h,p=r(),c=r(),s=r(),y=r();if(desertD(x,z)<1||railD(x,z)<4||rail?.gravel(x,z))continue;let f=forestAt(x,z);const wd=waterD(x,z),wild=!f&&!parcelAt(x,z)&&!areaAt(x,z,1)&&!MP?.open(x,z);if(wild&&wd>.5&&wd<5)f=.5;if(f<.03){if(!wild||p>.035)continue}else if(p>f*.52+.02)continue;if(wd<.5||wd<8&&(q=>q&&q.d<q.l.beach+(q.l.kind?0:3))(lagoonAt(x,z))||(roadsAt(x,z)[0]?.e??9)<1.6||busy(x,z,.5)||driveAt(x,z,.6)||lotAt(x,z,1))continue;
    const k=f<.1?(c<.7?'flower':'bush'):c<.46?'fern':c<.63?'bush':c<.74?'deadBranch':c<.82?'rock':c<.88?'mushroom':c<.935?'stump':c<.975?'log':'flower';out.push({k,v:floor(s*97),x:f3(x),z:f3(z),s:f3(.65+s*.65),yaw:f3(y*6.28)})}
  // the wood does not stop at a line: tall grass, ferns, bushes and dropped branches reach out of it, thinning towards the open
  {const e=mul(i*1913+j*389+71),n=floor(CH/1.75),g=CH/n;for(let a=0;a<n;a++)for(let b=0;b<n;b++){const x=-HALF+i*CH+(a+e())*g,z=-HALF+j*CH+(b+e())*g,p=e(),c=e(),s=e(),y=e(),f=forestAt(x,z);if(f>.55||desertD(x,z)<0||railD(x,z)<3.6||rail?.gravel(x,z))continue;let m=0;for(const[u,v]of[[2.6,0],[-2.6,0],[0,2.6],[0,-2.6]])m=max(m,forestAt(x+u,z+v));if(m<.16||p>(f>.03?.62:.42)*min(1,m*2.2)*(vn(x*.16+9,z*.16)>.40?1.25:.45))continue;if(waterD(x,z)<1||lagoonAt(x,z)?.d<9||(roadsAt(x,z)[0]?.e??9)<1||parcelAt(x,z)||areaAt(x,z,.5)||busy(x,z,.4)||driveAt(x,z,.5)||lotAt(x,z,1))continue;
    const k=c<.52?'tallGrass':c<.74?'fern':c<.88?'bush':c<.96?'deadBranch':'flower';out.push({k,v:floor(s*97),x:f3(x),z:f3(z),s:f3(k==='tallGrass'?.35+s*.45:.5+s*.6),yaw:f3(y*6.28)})}}
  for(const t of out)t.y??=f3(heightAt(t.x,t.z));return out});
// corn plants in one square, in rows. Kept apart because there are many: about 3,000 in a full square
export const chunkCorn=memo((i,j)=>{const out=[],r=mul(i*77+j*13+1);for(const a of areas){if(a.crop!=='corn'||hypot(a.x+HALF-(i+.5)*CH,a.z+HALF-(j+.5)*CH)>hypot(a.w,a.d)/2+36)continue;for(let x=a.e.x0+.6;x<a.e.x1;x+=.95)for(let z=a.e.z0+.5;z<a.e.z1;z+=.8){const[u,v]=toW(a,x+(vn(x*3,z*3)-.5)*.2,z+(vn(x*5,z*2)-.5)*.3);if(!inSq(i,j,u,v)||waterD(u,v)<2||(roadsAt(u,v)[0]?.e??9)<3||railD(u,v)<5)continue;out.push({k:'corn',v:0,x:f3(u),y:f3(heightAt(u,v)),z:f3(v),s:f3(.85+r()*.3),yaw:f3(r()*6.28)})}}return out});
const near=(f,pos)=>(x,z,r)=>{const out=[];for(let i=max(0,floor((x-r+HALF)/CH));i<=min(N-1,floor((x+r+HALF)/CH));i++)for(let j=max(0,floor((z-r+HALF)/CH));j<=min(N-1,floor((z+r+HALF)/CH));j++)for(const o of f(i,j)){const[a,b]=pos(o);if((a-x)**2+(b-z)**2<=r*r)out.push(o)}return out},pp=p=>[p.p[0],p.p[2]],px=t=>[t.x,t.z],of=m=>(i,j)=>m.get(i*100+j)||NONE;
export const lotsNear=near(of(LQ),px),propsNear=near(chunkProps,pp),lampsNear=near(of(MQ),pp),carsNear=near(of(CQ),pp),treesNear=near(chunkTrees,px),underNear=near(chunkUnder,px);

// ------------------------------------------------------------------ beyond the edge. The ground there is the edge of the map drawn on
export const exits=(MP?MP.exits:[['main',0],['main',1],['north',1],['mill',1]]).map(([id,e])=>{const r=byId[id],p=e?r.pts.at(-1):r.pts[0],q=e?r.pts.at(-5):r.pts[4],l=hypot(p[0]-q[0],p[1]-q[1]);return{w:r.w,mark:r.mark,x:p[0],z:p[1],dx:(p[0]-q[0])/l,dz:(p[1]-q[1])/l,bend:id==='mill'?-1:1}});
// a point on the road d metres past the edge; the road curves away behind the trees
export const beyond=(e,d)=>{const o=e.bend*90*(max(0,d-12)/150)**2;return[e.x+e.dx*d-e.dz*o,e.z+e.dz*d+e.dx*o]};
export function outerTrees(){const out=[],r=mul(8181),add=(x,z)=>{if(max(abs(x),abs(z))<HALF+1.5||MP?.coast&&lakeD(x,z)<12)return;const c=r();out.push({k:c<.7?floor(c/.7*2.99):3+floor((c-.7)/.3*2.99),x:f3(x),z:f3(z),s:f3(.8+r()*.5),yaw:f3(r()*6.28),y:0})};
  for(let s=-HALF-36;s<HALF+36;s+=7.5)for(let d=4;d<34;d+=8)for(const k of[0,1,2,3]){const a=s+r()*6,b=HALF+d+r()*6,[x,z]=k===0?[a,-b]:k===1?[a,b]:k===2?[-b,a]:[b,a];if(exits.some(e=>hypot(e.x-x,e.z-z)<95))continue;add(x,z)}
  for(const e of exits)for(let d=3;d<172;d+=7.5)for(let o=-120;o<120;o+=7.5){const a=d+r()*6,b=o+r()*6,x=e.x+e.dx*a-e.dz*b,z=e.z+e.dz*a+e.dx*b;let m=99;for(let t=0;t<200;t+=8){const p=beyond(e,t);m=min(m,hypot(p[0]-x,p[1]-z))}if(m<e.w/2+3.5)continue;add(x,z)}return out}
for(const e of exits){const h=(x,z)=>heightAt(min(HALF,max(-HALF,x)),min(HALF,max(-HALF,z))),yaw=atan2(e.dx,e.dz)+PI,at=(o,d)=>[e.x+e.dx*d-e.dz*o,e.z+e.dz*d+e.dx*o],put=(k,o,d,q={},t=0)=>{const[x,z]=at(o,d);props.push({k,p:[f3(x),f3(h(x,z)),f3(z)],yaw:f3(yaw+t),...q})};
  for(let o=-e.w/2+.6;o<e.w/2;o+=2.05)put('barrier',o,34,{},(o*7%1)*.12);put('townsign',0,36.5,{txt:'ROAD CLOSED'});for(const o of[-3.2,-1,1.2,3.4])put('cone',o,30+abs(o)*.4)}

// ------------------------------------------------------------------ paint and kerbs, worked out on first use
// lane paint: {c:'yellow'|'white', w, pts:[[x,y,z]..]} strips, ready to lay on the road
let _marks,_kerbs;
export function marks(){if(_marks)return _marks;const M=[];const Y=(x,z)=>f3(deckAt(x,z)),strip=(r,off,s0,s1,c,w,clear=.9)=>{let P=[];const end=()=>{if(P.length>1)M.push({c,w,pts:P});P=[]};const n=max(1,Math.ceil((s1-s0)/3));for(let i=0;i<=n;i++){const p=along(r,s0+(s1-s0)*i/n),x=p.x-p.dz*off,z=p.z+p.dx*off;if(railD(x,z)<4.6||crossAt(r,s0+(s1-s0)*i/n,2.2)||roadsAt(x,z).some(o=>o.r!==r&&o.e<clear&&(o.r.kind==='main'||r.kind!=='main'||c==='white'))){end();continue}P.push([f3(x),Y(x,z),f3(z)])}end()};
  const bar=(r,s,o0,o1)=>{const p=along(r,s),A=[p.x-p.dz*o0,p.z+p.dx*o0],B=[p.x-p.dz*o1,p.z+p.dx*o1];M.push({c:'white',w:.4,pts:[[f3(A[0]),Y(...A),f3(A[1])],[f3(B[0]),Y(...B),f3(B[1])]]})};
  for(const r of roads){const L=r.len;if(r.mark==='double'){for(const o of[-.13,.13])strip(r,o,0,L,'yellow',.1);for(const sd of[-1,1]){strip(r,sd*(r.w/2-2.25),mx(-205),mx(300),'white',.1,2);for(let s=mx(-205);s<mx(300);s+=6.6){const a=along(r,s),q=k=>[a.x-a.dz*sd*k,a.z+a.dx*sd*k],p0=q(r.w/2-2.25),p1=q(r.w/2-.15);if(crossAt(r,s,2.6)||roadsAt(...p1).some(o=>o.r!==r&&o.e<5))continue;M.push({c:'white',w:.1,pts:[[f3(p0[0]),Y(...p0),f3(p0[1])],[f3(p1[0]),Y(...p1),f3(p1[1])]]})}for(const[a,b]of[[0,mx(-215)],[mx(306),L]])strip(r,sd*(r.w/2-.45),a,b,'white',.11)}}
    // bicycle lanes: red, between a white line and the kerb
    if(r.mark==='bike')for(const sd of[-1,1]){const a=r.built?sAt(r.id,r.built[0],0):0,b=r.built?sAt(r.id,r.built[1],0):L;strip(r,sd*(r.w/2-1.07),a,b,'red',1.62);strip(r,sd*(r.w/2-1.96),a,b,'white',.13)}
    if(r.mark==='dash'||r.mark==='edge'||r.mark==='bike')for(let s=6;s<L-8;s+=9)strip(r,0,s,s+3.2,'yellow',.11,2);if(r.mark==='edge')for(const sd of[-1,1])strip(r,sd*(r.w/2-.4),0,L,'white',.1);
    // stop line at each end that meets another road
    for(const n of r.nodes)if(n.to&&!r.pave&&!byId[n.to].pave&&!/lane/.test(r.kind)){const t=byId[n.to],d=n.s?-1:1,s0=n.s?L:0,walk=t.walk&&r.walk,at=t.w/2+(walk?t.walk[0]+t.walk[1]/2:0);bar(r,s0+d*(at+(walk?2.4:1.6)),n.s?.2:-r.w/2+.3,n.s?r.w/2-.3:-.2)}
    if(r.kind==='main')for(const c of crossings)if(c.r===r)for(const k of[-1,1])bar(r,c.s-k*2.5,k>0?.25:-r.w/2+.4,k>0?r.w/2-.4:-.25)}
  for(const{r,s}of crossings)for(let o=-r.w/2+.5;o<r.w/2-.2;o+=.95){const a=along(r,s-1.25),b=along(r,s+1.25),A=[a.x-a.dz*o,a.z+a.dx*o],B=[b.x-b.dz*o,b.z+b.dx*o];M.push({c:'white',w:.42,pts:[[f3(A[0]),Y(...A),f3(A[1])],[f3(B[0]),Y(...B),f3(B[1])]]})}
  for(const a of parking)for(const b of a.bays)for(const k of a.bays.some(q=>q[1]===b[1]&&abs(q[0]-b[0]-2.75)<.01)?[-1]:[-1,1]){const x=b[0]+k*1.375,z=b[1],A=toW(a,x,z-2.4),B=toW(a,x,z+2.4);M.push({c:'white',w:.1,pts:[[f3(A[0]),Y(...A),f3(A[1])],[f3(B[0]),Y(...B),f3(B[1])]]})}
  for(const l of MP?.paint?.()||[])M.push({c:l.c||'white',w:l.w||.1,pts:l.map(([x,z])=>[f3(x),Y(x,z),f3(z)])});
  const line=(a,w,P)=>M.push({c:'white',w,pts:P.map(([x,z])=>{const q=toW(a,x,z);return[f3(q[0]),Y(...q),f3(q[1])]})}),arc=(x,z,R,a,b)=>Array.from({length:17},(_,i)=>{const t=a+(b-a)*i/16;return[x+sin(t)*R,z+cos(t)*R]});
  // the basketball court, and the bases of the ball field
  if(!MP){const a=areas.find(a=>a.k==='schoolyard'),cx=-44,cz=-11,X=6.4,Z=10.4;line(a,.06,[[cx-X,cz-Z],[cx+X,cz-Z],[cx+X,cz+Z],[cx-X,cz+Z],[cx-X,cz-Z]]);line(a,.06,[[cx-X,cz],[cx+X,cz]]);line(a,.06,arc(cx,cz,1.8,0,PI*2));
   for(const s of[-1,1]){const z=cz+s*Z,q=s>0?PI:0;line(a,.06,[[cx-1.8,z],[cx-1.8,z-s*5],[cx+1.8,z-s*5],[cx+1.8,z]]);line(a,.06,arc(cx,z-s*5,1.8,q-PI/2,q+PI/2));line(a,.06,arc(cx,z-s*.5,5.9,q-PI/2,q+PI/2))}}
  if(!MP){const a=areas.find(a=>a.k==='ballfield'),x=-a.w/2+28,z=-a.d/2+28;for(const[u,v]of[[-19,0],[0,-19],[19,0],[0,19]])line(a,.44,[[x+u-.22,z+v],[x+u+.22,z+v]]);for(const s of[-1,1])line(a,.08,[[x-18.5,z+s*.5],[x-.6,z+s*18.4]])}
  // where the road crosses the railway: stop lines, and RXR on the way there
  if(rail)for(const c of rail.pass)for(const k of[-1,1]){const r=byId[c.road],q=nearOn(r,[c.x,c.z]),R=u=>{const s=q.s+k*u;return s>2&&s<r.len-2};if(R(6.2))bar(r,q.s+k*6.2,k<0?.25:-r.w/2+.4,k<0?r.w/2-.4:-.25);if(R(24)){const p=along(r,q.s+k*24),o=(k<0?1:-1)*r.w*.24,X=p.x-p.dz*o,Z=p.z+p.dx*o;for(const e of[-1,1]){const A=[X-p.dz*.85+p.dx*1.7*e,Z+p.dx*.85+p.dz*1.7*e],B=[X+p.dz*.85-p.dx*1.7*e,Z-p.dx*.85-p.dz*1.7*e];M.push({c:'white',w:.34,pts:[[f3(A[0]),Y(...A),f3(A[1])],[f3(B[0]),Y(...B),f3(B[1])]]})}}}
  return _marks=M}
// stone kerbs: strips that follow the road edge round every corner. y is the road surface; drop:1 where a drive crosses
export function kerbs(){for(const _ of kerbSteps());return _kerbs}
export function*kerbSteps(){if(_kerbs)return;const K=[],seen=new Set(),id=(x,z)=>Math.round(x/1.1)*100000+Math.round(z/1.1),E=(x,z)=>{const o=roadAt(x,z);return o?o.e:9};
  const snap=(x,z)=>{for(let k=0;k<4;k++){const e=E(x,z),h=.15,gx=(E(x+h,z)-E(x-h,z))/(2*h),gz=(E(x,z+h)-E(x,z-h))/(2*h),g=gx*gx+gz*gz||1;x-=gx*e/g;z-=gz*e/g}return[x,z]};
  for(const r of roads)if(r.kerb)for(const side of[-1,1])for(let s=6;s<r.len-4;s+=18){const q=sideAt(r,s,side,0);let[x,z]=snap(q.x,q.z);if(seen.has(id(x,z)))continue;const own=(x,z)=>roadsAt(x,z).some(o=>o.r.kerb&&o.e<4&&!(o.r.built&&(x<o.r.built[0]||x>o.r.built[1])))&&!bridgeAt(x,z)&&max(abs(x),abs(z))<HALF-2&&railD(x,z)>2.7;
    let P=[];const end=()=>{if(P.length>2)K.push({pts:P});P=[]};for(let i=0;i<4000;i++){if(i%40===39)yield;if(!own(x,z)||seen.has(id(x,z)))break;seen.add(id(x,z));const h=.15,gx=E(x+h,z)-E(x-h,z),gz=E(x,z+h)-E(x,z-h),g=hypot(gx,gz)||1,dv=driveAt(x+gx/g*.7,z+gz/g*.7);P.push([f3(x),f3(heightAt(x,z)),f3(z),dv&&!dv.path||ramps.some(c=>abs(c.x-x)<2&&abs(c.z-z)<2&&hypot(c.x-x,c.z-z)<1.1)?1:0]);[x,z]=snap(x-gz/g*1.25,z+gx/g*1.25)}end()}
  _kerbs=K}

// ------------------------------------------------------------------
// start on the pavement of Maple Avenue where the way ahead is clear and houses stand on both sides
const sp=MP?.spawn?null:(()=>{const r=byId[MP?MP.start:'maple'];let b=null,bs=-1;for(let s=r.len*.25;s<r.len*.75;s+=2.5)for(const d of[1,-1]){const side=1,off=r.walk[0]+r.walk[1]*.5,q=sideAt(r,s,side,off);let ok=okAt(q.x,q.z,.3)||driveAt(q.x,q.z);if(!ok)continue;let c=0;for(let k=1;k<18;k++){const f=sideAt(r,s+d*k,side,off);if(!busy(f.x,f.z,.35))c++;else break}const n=lotsNear(along(r,s+d*28).x,along(r,s+d*28).z,34).length;if(c+n*3>bs){bs=c+n*3;b=[q,(p=>({dx:p.dx*d,dz:p.dz*d}))(along(r,s))]}}return b||[sideAt(r,60,1,3),along(r,60)]})();
{ // some cars are ones that people know: nearest to where the player starts one of each, further out every fourth sports car and every ninth of the plain ones
  const o=MP?.spawn||sp[0],d=c=>hypot(c.p[0]-o.x,c.p[2]-o.z),S=cars.filter(c=>/^(sport|sedan|hatchback)$/.test(c.kind)&&!c.wreck&&!c.own&&(c.lot==null||c.kind==='sport')).sort((a,b)=>d(a)-d(b)),K=Object.keys(HUE_OF).filter(k=>MP?.id!=='snow'||k!=='countach'),n=K.length;let m=0,s=0,q=0;
  for(const c of S){if(m>=n&&(c.kind==='sport'?s++%4:q++%9))continue;const k=K[m%n],H=HUE_OF[k];c.kind=k;c.color=H[(m/n|0)%H.length];c.own=1;m++;}}
if(MP?.old){decals.length=0;for(let i=props.length;i--;)if(/^(barrier|cone|roadsign|stopsign|trafficlight|speedsign|pole|sandbags)$/.test(props[i].k)||props[i].txt==='ROAD CLOSED')props.splice(i,1)}
export const TOWN={size:SIZE,...(MP?.old?{old:1}:{}),name:MP?MP.name:'Hollow Pine',id:MP?MP.id:'town',crowd:MP?.crowd||1,match:MP?MP.match:{x:0,z:0,r:410,high:270},paved:MP?.paved?.(),roads,lots,lamps,streetProps:props,cars,wires,drives,decals,crossings,areas,parking,bridges,farms,
  get props(){return this._p||(this._p=[...props,...lots.flatMap(l=>yardOf(l).props)])},
  lagoons,
  water:{y:LY,lagoons:lagoons.map(l=>({...l,d:(x,z)=>lagoonD(l,x,z)})),lake:{...lake,y:LY,d:lakeD,...(MP?.ice?{ice:1}:{})},creeks:creekPts.map((p,c)=>({pts:p.map((q,i)=>[f3(q[0]),f3(creekY[c][i]),f3(q[1])]),w:p.map(q=>f3(creekW(...q)*2))}))},
  pond:{...lake,y:LY,inside:(x,z)=>lakeD(x,z)<0},
  spawn:MP?.spawn?{p:[MP.spawn.x,f3(heightAt(MP.spawn.x,MP.spawn.z)),MP.spawn.z],yaw:MP.spawn.yaw}:{p:[f3(sp[0].x),f3(heightAt(sp[0].x,sp[0].z)),f3(sp[0].z)],yaw:f3(atan2(-sp[1].dx,-sp[1].dz))}};
// Building for a lot, in its own space. Place it at lot x,y,z with lot.yaw
export const buildLot=l=>{const b=buildPlan(l.plan,l.pal,l.id);b.pos=[l.x,l.y,l.z];b.yaw=l.yaw;b.lot=l;return b};
export {PLANS};
// What one stands on at a subway entrance, whose paving covers ground that lies lower: the paving, or the way down. Null elsewhere
export const pavedAt=(x,z)=>{if(MP?.stands)for(const s of MP.stands)if(s.k==='subway'){const[u,v]=toL(s,x,z);if(abs(u)<3.5&&abs(v)<4.7)return heightAt(...toW(s,3.5,0))+(abs(u)<.98&&v>-2.1&&v<2.2?-min(2,(v+2.1)/1.62):.03);}return null;};
