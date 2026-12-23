// Stand-in town with the agreed interface: 500 lots on a loose set of winding roads, 1500 m square.
// Only used while town.js has no TOWN.lots (see townapi.js). Good for speed tests, not for looks.
import {PLANS,buildPlan} from './plans.js';
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const {sin,cos,min,max,abs,hypot,PI,floor}=Math;
export const SIZE=1500;
const NR=10,GAP=124,RW=7.4,X0=-572,X1=572;
const rz=(r,x)=>(r-(NR-1)/2)*GAP+13*sin(x/118+r*1.7)+5*sin(x/47+r*3.1),rs=(r,x)=>(rz(r,x+.5)-rz(r,x-.5));
const land=(x,z)=>4.2*sin(x/190+.6)*cos(z/230)+2.1*sin((x+z)/97)+1.2*cos((x-z*1.3)/71);
const cross=[-572,0,572];
// distance to the nearest road edge (negative on it)
export const roadD=(x,z)=>{let d=1e9;const i=Math.round(z/GAP+(NR-1)/2);if(x>X0-4&&x<X1+4)for(let r=max(0,i-1);r<=min(NR-1,i+1);r++)d=min(d,abs(z-rz(r,x))*cos(Math.atan(rs(r,x)))-RW/2);if(z>rz(0,0)-24&&z<rz(NR-1,0)+24)for(const c of cross)d=min(d,abs(x-c-6*sin(z/60))-RW/2);return d;};
export const lots=[],props=[],lamps=[],vehicles=[],trees=[],under=[],wires=[];
const grid=new Map(),K=(x,z)=>floor(x/32)*4096+floor(z/32);
const lotAt=(x,z,m)=>{for(const l of grid.get(K(x,z))||[]){const dx=x-l.x,dz=z-l.z,c=cos(l.yaw),s=sin(l.yaw),a=dx*c-dz*s,b=dx*s+dz*c,q=max(l.e.x0-a,a-l.e.x1,l.e.z0-b,b-l.e.z1);if(q<m)return[l,q];}return null;};
export function heightAt(x,z){const h=land(x,z),l=lotAt(x,z,7);if(l){const t=min(1,max(0,(l[1]-1)/6));return l[0].y+(h-l[0].y)*t*t*(3-2*t);}return h;}
export function groundAt(x,z){const d=roadD(x,z),o={a:0,s:0,r:0,d:0,f:0,g:0};if(d<0){o.a=1;return o;}if(d>.2&&d<1.7){o.s=1;return o;}if(lotAt(x,z,.4)){o.d=.6;return o;}const w=max(abs(x),abs(z))>650?1:0;o.f=w*.8;o.g=1-w*.6;return o;}
const HOMES=Object.keys(PLANS).filter(k=>PLANS[k].type==='house'||PLANS[k].type==='row'||PLANS[k].spec?.type==='house'),SHOPS=Object.keys(PLANS).filter(k=>!HOMES.includes(k));
const WALL=['#c9c4b5','#f2f0ea','#8d9aa3','#d8cdb5','#6f7d63','#a65a48','#e6cf86','#5d7386','#b9a68c','#7c8b88'],TR=['#f4f2ea','#e8e2d2','#3a3f42','#efe9dc'],DR=['#7a2c24','#2c4a3c','#28384e','#5a3d28','#c8a23c'],RF=['#4b4c50','#5a4a40','#6a5a4e','#3c4246','#7a4a3a'];
{const r=rng(77),E={};for(const k in PLANS){const b=buildPlan(k,null,k);E[k]={x0:b.ext.x0,x1:b.ext.x1,z0:b.ext.z0,z1:b.ext.z1};}
 let n=0;for(let i=0;i<NR;i++)for(const sd of[-1,1])for(let j=0;j<25;j++){let x=X0+22+(j+.5)*(X1-X0-44)/25+(r()-.5)*5;if(abs(x)<22)x+=x<0?-9:9;const shop=(i===4||i===5)&&j>4&&j<20&&n%2===0,plan=(shop?SHOPS:HOMES)[r()*(shop?SHOPS:HOMES).length|0],e=E[plan],yaw=(sd<0?0:PI)-Math.atan(rs(i,x)),z=rz(i,x)+sd*(RW/2+(shop?5:10+r()*4)+max(e.z1,4)),q=a=>a[r()*a.length|0];
   const l={id:'L'+n,plan,pal:{wall:q(WALL),trim:q(TR),door:q(DR),roof:q(RF),accent:q(DR)},x,y:land(x,z)+.02,z,yaw,e};lots.push(l);const R=hypot(max(-e.x0,e.x1),max(-e.z0,e.z1))+8;for(let a=floor((x-R)/32);a<=floor((x+R)/32);a++)for(let b=floor((z-R)/32);b<=floor((z+R)/32);b++){const k=a*4096+b;let g=grid.get(k);if(!g)grid.set(k,g=[]);g.push(l);}n++;
   const f=(k,dx,dz,y2,o={})=>{const c=cos(yaw),s=sin(yaw),X=x+dx*c+dz*s,Z=z-dx*s+dz*c;return{k,x:X,z:Z,yaw:yaw+y2,...o};},front=e.z1+9;
   props.push(f('mailbox',e.x1-1,front,0,{num:n}));if(r()<.6)props.push(f('bin',e.x0-1,1,0));if(!shop&&r()<.55)for(let s=0;s<5;s++)props.push(f('fence',e.x0-1.2+s*2.2,e.z0-4,0,{w:2.2,c:r()<.5?'#e8e4da':'#8a7458'}));
   if(r()<.68){const p=f('car',e.x1+2.6>19?19:e.x1+2.6,e.z1+1,r()<.8?0:PI);vehicles.push({kind:['sedan','wagon','pickup','van','sedan','sport','sedan'][r()*7|0],color:null,x:p.x,z:p.z,yaw:p.yaw});}
   for(let t=0;t<3;t++){const p=f('t',e.x0-3+r()*(e.x1-e.x0+6),r()<.5?e.z0-7-r()*8:e.z1+6.5,0);if(roadD(p.x,p.z)>2.6&&!lotAt(p.x,p.z,3))trees.push({k:3+(r()*3|0),x:p.x,z:p.z,s:.8+r()*.4,yaw:r()*6.3});}}
 for(let i=0;i<NR;i++){let last=null;for(let x=X0+12;x<X1-8;x+=44){const sl=Math.atan(rs(i,x)),lz=rz(i,x)+RW/2+.7,pz=rz(i,x)-RW/2-1.9;props.push({k:'lamp',x,z:lz,yaw:PI-sl});const y=heightAt(x,lz),yw=PI-sl;lamps.push({p:[x+sin(yw)*1.7,y+6.4,lz+cos(yw)*1.7],c:'#ffcf8a',i:60,r:20,on:1,B:props.length-1});
   if(x+20<X1){const px=x+20,z=rz(i,px)-RW/2-1.9;props.push({k:'pole',x:px,z,yaw:H(i,px)});const p=[px,heightAt(px,z)+8,z];if(last)for(const o of[-.95,.95])wires.push([[last[0],last[1],last[2]+o],[p[0],p[1],p[2]+o]]);last=p;}if(r()<.15)props.push({k:'hydrant',x:x+9,z:rz(i,x+9)+RW/2+1.9,yaw:0});if(r()<.1)props.push({k:'roadsign',x:x+14,z:rz(i,x+14)+RW/2+2,yaw:0,txt:['OAK','ELM','MILL','LAKE','HILL'][r()*5|0]+' ST'});}}
 for(let x=-740;x<740;x+=6.4)for(let z=-740;z<740;z+=6.4){const X=x+(r()-.5)*5,Z=z+(r()-.5)*5,rim=max(abs(X),abs(Z))>655||roadD(X,Z)>38&&abs(Z)<640;if(r()>(rim?.8:0)||lotAt(X,Z,5)||roadD(X,Z)<3)continue;trees.push({k:r()<.55?r()*3|0:3+(r()*3|0),x:X,z:Z,s:.8+r()*.5,yaw:r()*6.3});if(r()<.35)under.push({k:'bush',v:0,x:X+1.5,z:Z+1,s:.8+r()*.5,yaw:r()*6});}
 for(const p of props)p.y=heightAt(p.x,p.z);for(const v of vehicles)v.y=heightAt(v.x,v.z)+.12;}
function H(i,x){return PI/2-Math.atan(rs(i,x));}
const M={snd:'metal',hp:90};
export function propPieces(p){const ps=[],L=[],use=[],a=(k,m,c,s,q,o={})=>ps.push({k,m,c,s,p:q,snd:'wood',hp:40,b:.008,...o}),y=(m,c,d,h,q,o)=>a('cyl',m,c,[d,h,d],q,o),b=(m,c,s,q,o)=>a('box',m,c,s,q,o);
  if(p.k==='lamp'){const c='#6c7472';y('metal_painted',c,.16,6.6,[0,3.3,0],{...M,hp:240});y('metal_painted',c,.3,.3,[0,.15,0],{...M,hp:240});y('metal_painted',c,.07,1.7,[0,6.55,.8],{...M,r:[PI/2-.08,0,0]});b('metal_painted',c,[.26,.12,.62],[0,6.62,1.7],{...M,b:.04});b('plastic','#ffcf8a',[.2,.05,.42],[0,6.52,1.74],{e:6,snd:'glass',hp:8,nocol:1});}
  else if(p.k==='pole'){y('wood_worn','#6a5846',.27,9,[0,4.2,0],{hp:240});b('wood_worn','#6a5846',[2.1,.11,.1],[0,8,.1],{hp:90});for(const x of[-.95,.95])y('plastic','#5f7a72',.07,.12,[x,8.1,.1],{snd:'ceramic',nocol:1});y('metal_painted','#6d7472',.4,.75,[.05,6.7,.32],{...M,nocol:1});}
  else if(p.k==='mailbox'){b('wood_worn','#7a6248',[.1,1.05,.1],[0,.5,0]);const c=['#2c2c30','#8a2a22','#3c4d63','#6a6f68'][(p.num||0)%4];b('metal_painted',c,[.2,.14,.46],[0,1.13,0],{...M,hp:40});y('metal_painted',c,.2,.455,[0,1.2,0],{...M,hp:40,r:[PI/2,0,0]});b('metal_painted','#b8241c',[.012,.12,.05],[.11,1.24,.05],{...M,nocol:1});}
  else if(p.k==='bin'){b('plastic','#3a3f4a',[.56,.86,.6],[0,.5,0],{snd:'plastic',b:.04});b('plastic','#3a3f4a',[.6,.06,.68],[0,.97,.02],{snd:'plastic',b:.02});for(const x of[-.24,.24])y('rubber','#222',.2,.05,[x,.1,-.26],{r:[0,0,PI/2],snd:'rubber',nocol:1});}
  else if(p.k==='hydrant'){y('metal_painted','#a82a22',.23,.6,[0,.3,0],M);a('sph','metal_painted','#a82a22',[.28,.24,.28],[0,.6,0],M);for(const s of[-1,1])y('metal_painted','#c8c4b8',.12,.1,[s*.15,.42,0],{...M,r:[0,0,PI/2]});}
  else if(p.k==='roadsign'){y('metal_brushed','#9a9c9a',.06,2.7,[0,1.35,0],M);b('metal_painted','#1f5a3c',[1.05,.2,.03],[0,2.6,.03],{...M,txt:p.txt,tc:'#f2f4ee',nocol:1});}
  else if(p.k==='fence'){const w=p.w,H=.98,c=p.c;b('wood_worn',c,[.1,H+.25,.1],[-w/2,H/2-.08,0]);for(const y of[.25,H-.25])b('wood_worn',c,[w,.08,.035],[0,y,-.03],{hp:30});const n=11,d=w/n;for(let i=0;i<n;i++)b('painted_wood',c,[.085,H,.02],[-w/2+d*(i+.5),H/2+.05,.01],{hp:14,nocol:i%2?1:0});}
  return{pieces:ps,lights:L,use};}
const ROADS=[];for(let r=0;r<NR;r++){const pts=[];for(let x=X0;x<=X1;x+=4.5)pts.push([x,rz(r,x)]);ROADS.push({kind:'asphalt',w:RW,pts});}
export {ROADS};
export const spawn={x:-30,z:rz(4,-30),yaw:-PI/2};
