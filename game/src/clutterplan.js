// Where the small things along walls and in alleys stand: gas meters, window air conditioners, trash cans, crates, extra dumpsters,
// and the light litter of gutters and alleys. It has its own random numbers and comes after everything town.js places,
// so nothing that was there before moves. Wall and window places per plan come from tools/wallspots.mjs.
import {SPOTS} from './wallspots.js';
const PI=Math.PI,hyp=Math.hypot,f3=v=>Math.round(v*1000)/1000;
const rng=s=>()=>((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0),((s^s>>>14)>>>0)/4294967296);
export function extras(w,real){
  const T=w.TOWN,out=[],G=new Map(),key=(x,z)=>(Math.floor(x/8)+500)*1000+Math.floor(z/8)+500;
  const RAD={dumpster:1.3,bench:.9,bin:.4,planter:.6,picnic:1.3,pole:.3,shed:1.8,fence:.5,propane:1.2,acunit:.6,woodpile:1,gardenbed:1.3,patioset:1.7,trampoline:2,crates:.9,pallets:.8,cafetable:1,rowboat:1.6,trailerboat:2.6,kidpool:1,pool:3,busstop:1.8,phonebox:.7,firepit:.8,clothesline:1.6,ladder:.6,swing:1.8,playset:2.4,sandbox:1.3,doghouse:.7,hammock:1.8,grill:.5,wheelbarrow:.6,bike:.7,mower:.6};
  const hold=(x,z,r)=>{const k=key(x,z),a=G.get(k);a?a.push([x,z,r]):G.set(k,[[x,z,r]]);};for(const p of real)hold(p.p[0],p.p[2],RAD[p.k]||.5);
  const busy=(x,z,r)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const q of G.get(key(x+a*8,z+b*8))||[])if(hyp(q[0]-x,q[1]-z)<q[2]+r)return 1;return 0;};
  for(const l of T.lots){const S=SPOTS[l.plan];if(!S)continue;const r=rng(l.id*7919+31|0||Math.round(l.x*13+l.z*7)),c=Math.cos(l.yaw),s=Math.sin(l.yaw),W=(x,z)=>[l.x+x*c+z*s,l.z-x*s+z*c],shop=l.setback<4&&l.kind!=='house';
    const clear=(x,z,rad)=>{const[u,v]=W(x,z);if(busy(u,v,rad)||w.driveAt(u,v,rad*.6))return 0;const o=w.roadAt(u,v);if(o&&o.e<.6)return 0;for(const d of S.d)if(hyp(d[0]-x,d[1]-z)<rad+1.15)return 0;for(const n of w.lotsNear(u,v,40)){if(n===l||!n.e)continue;const a=u-n.x,b=v-n.z,C=Math.cos(n.yaw),Z=Math.sin(n.yaw),X=a*C-b*Z,Y=a*Z+b*C;if(X>n.e.x0-rad&&X<n.e.x1+rad&&Y>n.e.z0-rad&&Y<n.e.z1+rad)return 0;}return[u,v];};
    const put=(k,x,z,yaw,rad,o={},y)=>{const p=clear(x,z,rad);if(!p)return 0;if(y==null){y=w.heightAt(p[0],p[1]);if(Math.abs(y-l.y)>1.1)return 0;}out.push({k,p:[f3(p[0]),f3(y),f3(p[1])],yaw:f3(l.yaw+yaw),lot:l.id,...o});hold(p[0],p[1],rad);return 1;};
    // gas: the side wall further from the front. The model needs a slope of no more than a step
    const g=S.g.length&&r()<(shop?.75:.55)?S.g[r()*S.g.length|0]:null;r();if(g)put('gasmeter',g[0]+Math.sin(g[2])*.01,g[1]+Math.cos(g[2])*.01,g[2],.25,{wall:1});
    // an old air conditioner in a window here and there, more above the shops
    const n=S.a.length?(r()<(shop?.6:.2)?1+(shop&&r()<.5?1:0):0):0;for(let i=0;i<n;i++){const a=S.a[r()*S.a.length|0],q=W(a[0],a[2]);if(!out.some(p=>p.k==='windowac'&&hyp(p.p[0]-q[0],p.p[2]-q[1])<1&&Math.abs(p.p[1]-l.y-a[1])<1))out.push({k:'windowac',p:[f3(q[0]),f3(l.y+a[1]),f3(q[1])],yaw:f3(l.yaw+a[3]),lot:l.id,wall:1});}
    if(!l.e)continue;const e=l.e;
    if(shop){const L=e.x0+.8,R=e.x1-.8,at=()=>L+(R-L)*r(),z=e.z0;
      if(r()<.5){const X=at(),q=W(X,z-1);if(!real.some(p=>p.k==='dumpster'&&hyp(p.p[0]-q[0],p.p[2]-q[1])<16))put('dumpster',X,z-1.05,PI,1.2);}for(let i=0,m=r()<.8?1+(r()*2|0):0;i<m;i++)put('bin',at(),z-.5-r()*.15,PI+r()-.5,.33);if(r()<.55)put('woodcrates',at(),z-.75,PI+(r()-.5)*.5,.65);
      for(let i=0,m=r()*4|0;i<m;i++)put(['can','cup','wad'][r()*3|0],at(),z-.3-r()*1.9,r()*6.28,.06);
      // a narrow alley beside the shop
      for(const sd of[-1,1]){const X=(sd<0?e.x0:e.x1)+sd*.5;if(r()<.3)put('bin',X,e.z0+1+r()*Math.max(1,(e.z1-e.z0)*.45),sd*PI/2,.33);if(r()<.35)put(['can','cup','wad'][r()*3|0],X+sd*r()*.3,e.z0+r()*(e.z1-e.z0)*.8,r()*6.28,.06);}
    }else if(g&&l.kind==='house'&&r()<.35){const t=r()<.5?-1:1,o=Math.sin(g[2]),k=Math.cos(g[2]);put('bin',g[0]+o*.42+k*t*.85,g[1]+k*.42-o*t*.85,g[2],.33);}
  }
  // back yards: what each home has gathered behind it, by its own dice. Things that belong to a wall stand at the wall, the rest
  // keeps to the edges and corners, so the middle and the ways through stay free
  for(const l of T.lots){if(l.kind!=='house'&&l.kind!=='row'||!l.e||!l.pz)continue;const S=SPOTS[l.plan]||{d:[]},r=rng((l.seed|0)*31+977),e=l.e,p=l.pz,c=Math.cos(l.yaw),s=Math.sin(l.yaw),W=(x,z)=>[l.x+x*c+z*s,l.z-x*s+z*c],row=l.kind==='row',D=e.z0-p.z0;if(D<3)continue;
    const put=(k,x,z,yaw,rad,o={},step=.7)=>{if(x<p.x0+.35||x>p.x1-.35||z<p.z0+.35)return 0;const[u,v]=W(x,z);if(busy(u,v,rad)||w.driveAt(u,v,rad*.7)||w.waterD(u,v)<rad+.6)return 0;const q=w.roadAt(u,v);if(q&&q.e<.8)return 0;for(const d of S.d)if(hyp(d[0]-x,d[1]-z)<rad+1.3||Math.abs(d[0]-x)<rad+.5&&z<d[1]&&z>d[1]-3.2)return 0;
      for(const n of w.lotsNear(u,v,30)){if(!n.e)continue;const a=u-n.x,b=v-n.z,C=Math.cos(n.yaw),Z=Math.sin(n.yaw),X=a*C-b*Z,Y=a*Z+b*C,g=n===l?Math.min(rad,.3):rad;if(X>n.e.x0-g&&X<n.e.x1+g&&Y>n.e.z0-g&&Y<n.e.z1+g)return 0;}for(const t of w.treesNear(u,v,rad+.5))return 0;
      const y=w.heightAt(u,v);if(Math.abs(w.heightAt(u+.7,v)-y)>step*.35||Math.abs(w.heightAt(u,v+.7)-y)>step*.35)return 0;out.push({k,p:[f3(u),f3(y),f3(v)],yaw:f3(l.yaw+yaw),lot:l.id,...o});hold(u,v,rad);return 1;};
    const tryN=(n,f)=>{for(let i=0;i<n;i++)if(f())return 1;return 0;},wall=(k,rad,o)=>tryN(3,()=>put(k,e.x0+.7+(e.x1-e.x0-1.4)*r(),e.z0-.42,PI,rad,o)),rim=(k,rad,o,turn)=>tryN(4,()=>{const t=r(),m=rad+.55;return t<.5?put(k,p.x0+m+(p.x1-p.x0-2*m)*r(),p.z0+m+r()*.5,turn??(r()-.5)*.3,rad,o):t<.75?put(k,p.x0+m,p.z0+m+(D-2*m)*r(),turn??PI/2,rad,o):put(k,p.x1-m,p.z0+m+(D-2*m)*r(),turn??-PI/2,rad,o);}),open=(k,rad,o)=>tryN(3,()=>put(k,p.x0+1.4+(p.x1-p.x0-2.8)*r(),e.z0-2.2-(D-3.4)*r(),r()*6.28,rad,o));
    const life=r(),kids=life<.42,grower=life>.30&&life<.78,fixer=life>.62; // a family, people who garden, people who mend things
    if(r()<.55)wall('hose',.5,{v:r()*2|0});if(r()<.4)wall('waterbutt',.36);if(r()<.45)wall('pots',.6,{v:r()*3|0});if(r()<(grower||fixer?.7:.25))wall('tools',.6,{v:r()*2|0});
    if(row){if(r()<.5)rim('planks',.8);if(r()<.4)open('toys',.8,{v:r()*3|0});continue;}
    if(kids){open('toys',.8,{v:r()*3|0});if(r()<.45)open('toys',.8,{v:r()*3|0});if(r()<.5)rim('sandbox',1.35);if(r()<.35)rim('swing',1.9);if(r()<.5)open('bike',.75,{c:['#8a2a24','#2c4a6e','#3a5a3c'][r()*3|0]});}
    if(grower){rim('beanrow',1.3,{v:r()*4|0});if(r()<.6)rim('gardenbed',1.3,{v:r()*9|0},0);if(r()<.7)rim('compost',.75);if(r()<.35)open('wheelbarrow',.7);if(r()<.4)rim('pots',.6,{v:r()*3|0});}
    if(fixer){rim('tarp',1.05,{v:r()*3|0});if(r()<.7)rim('planks',.9);if(r()<.4)rim('pallets',.9);if(r()<.4)rim('woodpile',1);}
    else{if(r()<.28)rim('woodpile',1);if(r()<.22)rim('planks',.9);if(r()<.18)rim('tarp',1.05,{v:r()*3|0});}
    if(r()<.3&&rim('clothesline',1.8,{v:r()*9|0})){const q=out[out.length-1],a=q.yaw-l.yaw;const dx=q.p[0]-l.x,dz=q.p[2]-l.z,X=dx*c-dz*s,Z=dx*s+dz*c;put('basket',X+Math.sin(a)*.95,Z+Math.cos(a)*.95,r()*6,-1,{});}
    if(r()<.16)rim('doghouse',.8);
  }
  // gutters of Main Street: a thing or two between long clean stretches
  const m=T.roads.find(r=>r.id==='main'),r=rng(4711);for(let i=1;i<m.pts.length;i++){const[a,b]=m.pts[i-1],[c,d]=m.pts[i],L=hyp(c-a,d-b);if(Math.abs((a+c)/2)>330)continue;for(const q of[-1,1])if(r()<.32){const t=r()*L,o=m.w/2-.1-r()*.22,x=a+(c-a)*t/L-(d-b)/L*o*q,z=b+(d-b)*t/L+(c-a)/L*o*q;for(let j=0,n=r()<.25?2:1;j<n;j++){const X=x+(r()-.5)*.5*j,Z=z+(r()-.5)*.3*j;out.push({k:['can','cup','wad','wad'][r()*4|0],p:[f3(X),f3(w.heightAt(X,Z)),f3(Z)],yaw:f3(r()*6.28)});}}}
  return out;}
