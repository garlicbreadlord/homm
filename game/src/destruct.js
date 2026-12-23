// Breaking things: damage, pieces turning into physics bodies, support and collapse, blasts, debris budget.
import * as THREE from 'three';
const V=new THREE.Vector3(),V2=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),M=new THREE.Matrix4();
const CHIP={wood:[.42,.3,.18],glass:[.7,.8,.82],metal:[.4,.4,.42],concrete:[.5,.49,.47],brick:[.45,.2,.14],fabric:[.4,.38,.34],ceramic:[.8,.8,.77],plastic:[.6,.6,.6],paper:[.8,.77,.7],foliage:[.15,.24,.08],plaster:[.75,.73,.68],rubber:[.05,.05,.05],dirt:[.3,.24,.17]};
const DENS={wood:480,glass:900,metal:900,concrete:1700,brick:1500,fabric:120,ceramic:900,plastic:300,paper:260,foliage:60,plaster:520,rubber:600,dirt:900};
const STRUCT={found:1,wall:1,floor:1,roof:1};
export class Destruct{
  constructor(w){this.w=w;this.live=[];this.max=w.q.low?70:190;this.pend=new Set();this.breaks=0;this.snd=0;this.t=0;}
  massOf(p){return p.mass||Math.min(p.sup?42:160,Math.max(.03,p.s[0]*p.s[1]*p.s[2]*(DENS[p.snd]||400)));}
  // Hit a piece. Returns true when it broke.
  hit(e,dmg,point,dir,power=1){
    if(!e||e.dead)return false;const w=this.w,p=e.p;
    if(e.t==='debris'){if(e.body)e.body.applyImpulseAtPoint({x:dir.x*power*4,y:dir.y*power*4+power,z:dir.z*power*4},point,true);w.sfx.impact(p.snd||'wood',Math.min(1,power*.3),{p:point});return false;}
    if(p.sup==='found'){w.sfx.impact(p.snd||'concrete',Math.min(1,power*.4),{p:point});return false;}
    e.hp-=dmg;const en=Math.min(1,dmg/80);
    if(e.hp>0){w.sfx.impact(p.snd||'wood',.25+en*.75,{p:point,size:Math.max(...p.s)});w.fx.chips(point,3+en*5|0,CHIP[p.snd]||CHIP.wood,.02,2,dir);if(/plaster|brick|concrete/.test(p.snd))w.fx.dust(point,3,.2,[.6,.57,.52],.6);return false;}
    this.break(e,point,dir,power);return true;
  }
  break(e,point,dir,power=1,quiet){
    if(e.dead||e.t!=='piece')return;const w=this.w,p=e.p,B=e.B,vol=p.s[0]*p.s[1]*p.s[2],size=Math.max(...p.s);this.breaks++;
    w.fx.undecal(e);
    if(!quiet||this.t-this.snd>.06){w.sfx.breakSnd(p.snd||'wood',size,{p:point||e.wp});this.snd=this.t;}
    if(p.g||p.snd==='glass'){this.shatter(e,point||e.wp,dir);this.remove(e);this.after(e);return;}
    if(p.grp&&!STRUCT[p.sup]){this.loose(e,point||e.wp,dir,power,true);this.after(e);return;}
    const c=CHIP[p.snd]||CHIP.wood;w.fx.chips(point||e.wp,Math.min(16,5+size*5|0),c,.05,3,dir);
    if(size>.5)w.fx.dust(e.wp,Math.min(8,3+size*3|0),Math.min(1,size*.6),/plaster|wood/.test(p.snd)?[.55,.5,.43]:[.5,.48,.46],1.1);
    this.remove(e);
    if(vol>.0008&&!e.p.nocol){ // split a large panel along its long side
      const ax=p.s[0]>=p.s[1]&&p.s[0]>=p.s[2]?0:p.s[1]>=p.s[2]?1:2,n=size>.9&&this.live.length<this.max*.7?(size>1.6?3:2):1;
      for(let i=0;i<n;i++){const s=[...p.s],o=[0,0,0];s[ax]=p.s[ax]/n*(n>1?.94:1);o[ax]=((i+.5)/n-.5)*p.s[ax];const q={...p,s,uo:o,p:[...p.p],grp:p.grp,b:p.b};
        this.spawnDebris(q,e,o,point,dir,power);}}
    this.after(e);
  }
  spawnDebris(q,e,o,point,dir,power){const w=this.w;
    if(this.live.length>=this.max&&!this.reclaim()){w.fx.dust(e.wp,3,.5);return;}
    e.wm.decompose(V,Q,S);const pos=V.set(...o).applyQuaternion(Q).add(V2.setFromMatrixPosition(e.wm)).clone(),qt=Q.clone();
    const h=w.prims.add(q,null,w.dynG);w.prims.setBroken(h);const mass=this.massOf(q);const d={t:'debris',p:q,parts:[{h,s:q.s,o:new THREE.Matrix4()}],mass,snd:q.snd||'wood',age:0,quiet:0,size:Math.max(...q.s)};
    const k=power*(.6+Math.random()*.7),dr=dir||{x:0,y:0,z:0};
    d.body=w.phys.dynamic(pos,qt,[{k:q.k,s:q.s.map(v=>Math.max(.02,v*.96))}],mass,d,{vel:{x:dr.x*k*3+(Math.random()-.5)*k,y:dr.y*k*2+Math.random()*k*1.2,z:dr.z*k*3+(Math.random()-.5)*k},ang:{x:(Math.random()-.5)*k*4,y:(Math.random()-.5)*k*3,z:(Math.random()-.5)*k*4}});
    this.live.push(d);this.sync(d);return d;
  }
  // Knock a whole object (chair, lamp, fence section) loose as one body.
  loose(e,point,dir,power=1,hurt){
    const w=this.w,B=e.B,ms=e.p.grp?B.byGrp.get(e.p.grp).filter(x=>!x.dead):[e];if(!ms.length)return;
    if(hurt&&ms.length>3){ // the part that was hit comes off by itself
      this.remove(e);this.spawnDebris({...e.p},e,[0,0,0],point,dir,power);const i=ms.indexOf(e);ms.splice(i,1);w.fx.chips(point,6,CHIP[e.p.snd]||CHIP.wood,.03,3,dir);}
    if(this.live.length>=this.max&&!this.reclaim())return;
    let mass=0;const c=new THREE.Vector3();for(const m of ms){const k=this.massOf(m.p);mass+=k;c.addScaledVector(m.wp,k);}c.multiplyScalar(1/mass);
    const base=new THREE.Matrix4().makeRotationY(B.yaw).setPosition(c),inv=base.clone().invert(),shapes=[],parts=[];
    for(const m of ms){w.phys.dropCol(m);m.dead=2;if(m.p.txt)w.signs.show(m,0);if(m.light!=null)this.killLight(m);const o=inv.clone().multiply(m.wm);o.decompose(V,Q,S);w.prims.regroup(m.h,w.dynG);parts.push({h:m.h,s:m.p.s,o});if(!m.p.nocol&&shapes.length<14)shapes.push({k:m.p.k,s:m.p.s,p:V.toArray(),q:Q.clone()});w.fx.undecal(m);}
    if(!shapes.length)shapes.push({k:'box',s:[.1,.1,.1]});for(const l of B.lights)if(l.d.grp===e.p.grp&&l.d.grp)l.on=0,l.dead=1;for(const u of B.uses)if(u.grp&&u.grp===e.p.grp)u.dead=1;
    const d={t:'debris',p:e.p,parts,mass,snd:e.p.snd||'wood',age:0,size:1,obj:1,hp:80,B},k=power,dr=dir||{x:0,y:0,z:0},sc=Math.min(1,14/mass+.25);
    base.decompose(V,Q,S);d.body=w.phys.dynamic(V.clone(),Q.clone(),shapes,mass,d,{vel:{x:dr.x*k*2.6*sc,y:dr.y*k*2*sc+k*.7*sc,z:dr.z*k*2.6*sc},ang:{x:dr.z*k*1.6*sc,y:(Math.random()-.5)*k,z:-dr.x*k*1.6*sc}});this.live.push(d);this.sync(d);return d;
  }
  killLight(e){}
  shatter(e,point,dir){const s=e.p.s,w=this.w;e.wm.decompose(V,Q,S);const o=V.clone(),n=w.q.low?14:34;for(let i=0;i<n;i++){const q=new THREE.Vector3((Math.random()-.5)*s[0],(Math.random()-.5)*s[1],(Math.random()-.5)*s[2]).applyQuaternion(Q).add(o);w.fx.chips(q,1,CHIP.glass,.045,1.6,dir);}}
  remove(e){if(e.dead)return;if(e.p.txt)this.w.signs.show(e,0);e.dead=1;this.w.phys.dropCol(e);this.w.prims.remove(e.h);for(const l of e.B.lights)if(l.d.grp&&l.d.grp===e.p.grp&&e.p.e){l.on=0;l.dead=1;}}
  // ---- support
  graph(B){ // neighbours by touching boxes, built the first time a building is hurt
    if(B.nb)return;const E=B.ents,C=1.6,H=new Map(),bb=E.map(e=>{const s=e.p.s,m=e.lm.elements,x=(Math.abs(m[0])*s[0]+Math.abs(m[4])*s[1]+Math.abs(m[8])*s[2])/2+.05,y=(Math.abs(m[1])*s[0]+Math.abs(m[5])*s[1]+Math.abs(m[9])*s[2])/2+.05,z=(Math.abs(m[2])*s[0]+Math.abs(m[6])*s[1]+Math.abs(m[10])*s[2])/2+.05;return[m[12]-x,m[13]-y,m[14]-z,m[12]+x,m[13]+y,m[14]+z];});
    const cells=(b,f)=>{for(let x=Math.floor(b[0]/C);x<=Math.floor(b[3]/C);x++)for(let y=Math.floor(b[1]/C);y<=Math.floor(b[4]/C);y++)for(let z=Math.floor(b[2]/C);z<=Math.floor(b[5]/C);z++)f(x*73856093^y*19349663^z*83492791);};
    B.st=E.map(e=>!!STRUCT[e.p.sup]);B.bb=bb;bb.forEach((b,i)=>{if(B.st[i])cells(b,k=>{let a=H.get(k);if(!a)H.set(k,a=[]);a.push(i);});});
    B.nb=E.map(()=>[]);B.rest=E.map(()=>[]);const seen=new Int32Array(E.length).fill(-1);
    bb.forEach((b,i)=>cells(b,k=>{for(const j of H.get(k)||[]){if(j===i||seen[j]===i)continue;seen[j]=i;const c=bb[j];if(b[0]<c[3]&&b[3]>c[0]&&b[1]<c[4]&&b[4]>c[1]&&b[2]<c[5]&&b[5]>c[2]){if(B.st[i])B.nb[i].push(j);else B.rest[j].push(i);}}}));
    B.hold=E.map(()=>0);B.rest.forEach(a=>a.forEach(i=>B.hold[i]++));
    B.base=this.solve(B,true);
  }
  solve(B,all){ // cost of the easiest path to the ground: up is free, sideways costs 1, hanging costs 2
    const E=B.ents,D=new Float32Array(E.length).fill(99),q=[[],[],[]];let left=0;E.forEach((e,i)=>{if(B.st[i]&&(all||!e.dead)&&(e.p.sup==='found'||B.bb[i][1]<.12)){D[i]=0;q[0].push(i);left++;}});
    for(let c=0,idle=0;idle<4;c++){const a=q[c%3];if(!a.length){idle++;continue;}idle=0;for(let n=0;n<a.length;n++){const i=a[n];if(D[i]!==c)continue;const yi=E[i].lm.elements[13];for(const j of B.nb[i]){if(!all&&E[j].dead)continue;const dy=E[j].lm.elements[13]-yi,k=dy>.25?0:dy<-.25?2:1,d=c+k;if(d<D[j]){D[j]=d;q[d%3].push(j);}}}a.length=0;}
    return D;
  }
  after(e){if(e.B.isProp)return;if(e.p.sup==='floor')for(const r of e.B.ramps||[]){const p=e.p.p,c=r.s.p;if(!r.off&&Math.abs(p[0]-c[0])<r.s.s[0]/2+.1&&Math.abs(p[2]-c[2])<r.s.s[2]/2&&++r.n>7){r.off=1;this.w.phys.map.delete(r.c.handle);this.w.phys.w.removeCollider(r.c,true);}}e.B.hurt=(e.B.hurt||0)+1;(e.B.lost||(e.B.lost=[])).push(e.i);this.pend.add(e.B);e.B.when=this.t+.12;}
  collapse(B){
    this.graph(B);const E=B.ents,D=this.solve(B),fall=[];let walls=0,gone=0;
    E.forEach((e,i)=>{if(e.p.sup==='wall'){walls++;if(e.dead)gone++;}});const weak=gone/Math.max(1,walls);
    E.forEach((e,i)=>{if(B.st[i]&&!e.dead&&D[i]>B.base[i]+(weak>.5?0:weak>.3?1:2)&&(D[i]>0||weak>.6))fall.push(e);});
    for(const i of B.lost||[])for(const j of B.rest[i]){const t=E[j];if(t.dead||--B.hold[j]>0)continue;if(t.p.sup==='trim'||!t.p.grp)fall.push(t);else if(B.bb[j][1]>B.bb[i][4]-.2&&t.p.p[1]>.3)fall.push(t);}
    B.lost=[];if(!fall.length)return;
    fall.sort((a,b)=>a.wp.y-b.wp.y);const n=Math.min(fall.length,this.w.q.low?14:34);let big=0;
    for(let k=0;k<n;k++){const e=fall[k];if(e.dead)continue;big+=e.p.s[0]*e.p.s[1]*e.p.s[2];const dir=V2.set((Math.random()-.5)*.4,-.4,(Math.random()-.5)*.4).clone();if(e.p.grp&&!B.st[e.i])this.loose(e,e.wp,dir,.4);else this.break(e,e.wp,dir,.35,true);}
    if(big>.25){this.w.sfx.breakSnd('wood',Math.min(4,1+big*2),{p:fall[0].wp});this.w.fx.dust(fall[0].wp,10,1.6);this.w.shake(Math.min(.5,big*.2),fall[0].wp);}
    if(fall.length){this.pend.add(B);B.when=this.t+.09+Math.random()*.1;}
  }
  blast(p,r,power=1){const w=this.w;w.sfx.play('explosion',{p,v:1});w.fx.fire(p,r*.55);w.flash(p,[1,.62,.3],900*power,r*5,.35);w.shake(1.2*power,p);w.fx.decal(new THREE.Vector3(p.x,w.ter.h(p.x,p.z)+.01,p.z),new THREE.Vector3(0,1,0),r*1.1,1);
    const hit=new Set();w.phys.around(p,r,e=>hit.add(e));for(const e of hit){
      if(e.t==='car'){const b=e.v.body3,t=b.translation(),d=V.set(t.x-p.x,t.y-p.y+.8,t.z-p.z),l=d.length();b.applyImpulse(d.multiplyScalar(e.v.mass*7*power/(l*l*.4+1)),true);w.hurtCar(e.v,220/(l+1),p);continue;}
      if(e.t==='debris'){if(!e.body)continue;const t=e.body.translation(),d=V.set(t.x-p.x,t.y-p.y+.5,t.z-p.z),l=d.length();e.body.applyImpulse(d.multiplyScalar(e.mass*9*power/(l*l*.5+1)),true);continue;}
      if(e.t==='door'){w.breakDoor(e,V.set(e.wp[0]-p.x,.3,e.wp[2]-p.z).normalize().clone(),4);continue;}
      if(e.t!=='piece'||e.dead)continue;const d=e.wp.clone().sub(p),l=d.length(),f=Math.max(0,1-l/r);if(f<=0)continue;d.y+=.35;d.normalize();this.hit(e,f*f*420*power,e.wp,d,1+f*3.5*power);}
    const pl=w.player,dl=Math.hypot(pl.p.x-p.x,pl.p.y+1-p.y,pl.p.z-p.z);if(dl<r*1.6)w.hurt((1-dl/(r*1.6))*.9);
  }
  reclaim(){let k=-1,b=-1;this.live.forEach((d,i)=>{const s=(d.body?.isSleeping()?20:0)+d.age-(d.obj?8:0)-d.size*2;if(d.age>1.2&&s>b){b=s;k=i;}});if(k<0)return false;this.drop(k);return true;}
  drop(i){const d=this.live[i];this.w.phys.kill(d);for(const q of d.parts)this.w.prims.remove(q.h);this.live.splice(i,1);}
  sync(d){const t=d.body.translation(),r=d.body.rotation();M.compose(V.set(t.x,t.y,t.z),Q.set(r.x,r.y,r.z,r.w),S.set(1,1,1));for(const q of d.parts){const m=q.m||(q.m=new THREE.Matrix4());m.multiplyMatrices(M,q.o).scale(S.set(...q.s));this.w.prims.setMatrix(q.h,m);S.set(1,1,1);}}
  update(dt){
    this.t+=dt;for(const B of[...this.pend])if(this.t>B.when){this.pend.delete(B);this.collapse(B);}
    let loud=0;for(let i=this.live.length-1;i>=0;i--){const d=this.live[i];d.age+=dt;const b=d.body;if(b.isSleeping()){d.sl=(d.sl||0)+dt;if(d.sl>45&&!d.obj&&d.size<.7)this.drop(i);continue;}d.sl=0;
      if(!d.cr&&d.age>.8){const t=b.translation();if(!this.w.cars.some(c=>Math.hypot(c.pos.x-t.x,c.pos.z-t.z)<4)){d.cr=1;this.w.phys.carHits(d);}}
      const t=b.translation();if(t.y<-60){this.drop(i);continue;}const v=b.linvel(),sp=Math.hypot(v.x,v.y,v.z),dv=(d.sp||0)-sp;
      if(d.sp>1.1&&dv>.9&&d.age>.06&&loud<4&&this.t-(d.ls||0)>.09){loud++;d.ls=this.t;this.w.sfx.impact(d.snd,Math.min(1,dv*.09*Math.min(2,Math.cbrt(d.mass))),{p:V.set(t.x,t.y,t.z).clone(),size:d.size});if(dv>4&&d.mass>8)this.w.fx.dust(V,2,.4);}
      d.sp=sp;this.sync(d);}
  }
}
