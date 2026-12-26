// Breaking things: damage, pieces turning into physics bodies, support and collapse, blasts, debris budget.
// Cost is kept level: large pieces become rapier bodies (this.live, few), small ones and settled rubble only fly and lie (this.bits, no
// colliders, one ray every few steps), and what one step cannot do within its time waits in this.todo and this.wave.
import * as THREE from 'three';
const V=new THREE.Vector3(),V2=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),M=new THREE.Matrix4(),tmp=new THREE.Vector3();
const CHIP={wood:[.42,.3,.18],glass:[.7,.8,.82],metal:[.4,.4,.42],concrete:[.5,.49,.47],brick:[.45,.2,.14],fabric:[.4,.38,.34],ceramic:[.8,.8,.77],plastic:[.6,.6,.6],paper:[.8,.77,.7],foliage:[.15,.24,.08],plaster:[.75,.73,.68],rubber:[.05,.05,.05],dirt:[.3,.24,.17]};
const DENS={wood:480,glass:900,metal:900,concrete:1700,brick:1500,fabric:120,ceramic:900,plastic:300,paper:260,foliage:60,plaster:520,rubber:600,dirt:900};
import {F,solve,floating,floats} from './lod.js';
import {onRamp} from './stream.js';
import {RAPIER} from './physics.js';
const now=()=>performance.now(),clamp=(v,a,b)=>v<a?a:v>b?b:v,GR=((4<<16)|(1|32))>>>0,A3=new THREE.Vector3(),Q1=new THREE.Quaternion(),ONE=new THREE.Vector3(1,1,1);
const FLOAT=/wood|plastic|paper|foliage|fabric|rubber/;
const STRUCT={found:1,wall:1,floor:1,roof:1};
export class Destruct{
  constructor(w){this.w=w;this.live=[];this.max=w.q.low?50:88;this.bits=[];this.maxB=w.q.low?80:300;this.todo=[];this.calm=[];this.plume=[];this.ms=1.4;this.k=0;this.fxn=0;this.ray=new RAPIER.Ray({x:0,y:0,z:0},{x:0,y:-1,z:0});this.pend=new Set();this.wave=[];this.breaks=0;this.snd=0;this.t=0;}
  massOf(p){return p.mass||Math.min(p.sup?42:160,Math.max(.03,p.s[0]*p.s[1]*p.s[2]*(DENS[p.snd]||400)));}
  // Hit a piece. Returns true when it broke.
  hit(e,dmg,point,dir,power=1){
    if(!e||e.dead)return false;const w=this.w,p=e.p;if(p)w.fuel?.hit(e,dmg,point,dir);
    if(e.t==='debris'){if(e.body)this.free(e);if(e.body)e.body.applyImpulseAtPoint({x:dir.x*power*4,y:dir.y*power*4+power,z:dir.z*power*4},point,true);w.sfx.hitPiece(p,Math.min(1,power*.3),{p:point});return false;}
    if(p.sup==='found'){w.sfx.hitPiece(p,Math.min(1,power*.4),{p:point});return false;}
    e.hp-=dmg;const en=Math.min(1,dmg/80);
    if(e.hp>0){w.sfx.hitPiece(p,.25+en*.75,{p:point,size:Math.max(...p.s)});w.fx.chips(point,3+en*5|0,CHIP[p.snd]||CHIP.wood,.02,2,dir);if(/plaster|brick|concrete/.test(p.snd))w.fx.dust(point,3,.2,[.6,.57,.52],.6);return false;}
    this.break(e,point,dir,power);return true;
  }
  break(e,point,dir,power=1,quiet){
    if(e.dead||e.t!=='piece')return;const w=this.w,p=e.p,B=e.B,vol=p.s[0]*p.s[1]*p.s[2],size=Math.max(...p.s);this.breaks++;
    w.fx.undecal(e);
    if(!quiet||this.t-this.snd>.06){w.sfx.breakPiece(p,{p:point||e.wp,size});this.snd=this.t;}
    if(p.g||p.snd==='glass'){this.shatter(e,point||e.wp,dir);this.remove(e);this.after(e);return;}
    if(p.grp&&!STRUCT[p.sup]){this.loose(e,point||e.wp,dir,power,!B.mdl);this.after(e);return;}
    const c=CHIP[p.snd]||CHIP.wood,few=this.fxn++>5;w.fx.chips(point||e.wp,few?2:Math.min(14,5+size*5|0),c,.05,3,dir);if(!few&&size>.4&&p.snd==='wood')w.fx.splinters(e.wp,Math.min(9,3+size*3|0),c,size*.6,2+power*1.6,dir);
    if(size>.5&&!few)w.fx.dust(e.wp,Math.min(8,3+size*3|0),Math.min(1,size*.6),/plaster|wood/.test(p.snd)?[.55,.5,.43]:[.5,.48,.46],1.1);
    this.remove(e);
    if(vol>.0008&&!e.p.nocol){ // split a large panel along its long side
      const ax=p.s[0]>=p.s[1]&&p.s[0]>=p.s[2]?0:p.s[1]>=p.s[2]?1:2,full=Math.max(this.live.length/this.max,(this.mov||0)/52),n=size>.9?(size>1.6&&full<.8?3:2):1,lim=.5+Math.max(0,full-.3)*1.6;
      for(let i=0;i<n;i++){const s=[...p.s],o=[0,0,0];s[ax]=p.s[ax]/n*(n>1?.94:1);o[ax]=((i+.5)/n-.5)*p.s[ax];const q={...p,s,uo:o,p:[...p.p],grp:p.grp,b:p.b};
        if(Math.max(...s)<=lim)this.bit(q,e,o,dir,power);else this.spawnDebris(q,e,o,point,dir,power);}}
    this.after(e);
  }
  spawnDebris(q,e,o,point,dir,power){const w=this.w;
    if(this.live.length>=this.max&&!this.reclaim())return this.bit(q,e,o,dir,power);
    e.wm.decompose(V,Q,S);const pos=V.set(...o).applyQuaternion(Q).add(V2.setFromMatrixPosition(e.wm)).clone(),qt=Q.clone();
    const h=this.piece(q,e);const mass=this.massOf(q);const d={t:'debris',p:q,parts:[{h,s:q.s,o:new THREE.Matrix4()}],mass,snd:q.snd||'wood',age:0,quiet:0,size:Math.max(...q.s)};
    const k=Math.min(4.4,power*(.6+Math.random()*.7)*clamp(1.25-mass*.008,.75,1.2)),dr=dir||{x:0,y:0,z:0};
    d.body=w.phys.dynamic(pos,qt,[{k:q.k,s:q.s.map(v=>Math.max(.03,v*.96))}],mass,d,{vel:{x:dr.x*k*3+(Math.random()-.5)*k,y:dr.y*k*2+Math.random()*k*1.2,z:dr.z*k*3+(Math.random()-.5)*k},ang:{x:(Math.random()-.5)*k*4,y:(Math.random()-.5)*k*3,z:(Math.random()-.5)*k*4},small:d.size<.75});
    this.live.push(d);this.sync(d);return d;
  }
  piece(q,e){const P=this.w.prims,h=P.one(q);if(e.h){const o=e.h.i*F;h.b.d.set(e.h.b.d.subarray(o+20,o+30),20);}P.setBroken(h);P.put(h,20,12);return h;}
  // ---- bits: st 0 flies, 1 comes to rest, 2 lies, 3 shrinks away
  bit(q,e,o,dir,power){if(this.bits.length>=this.maxB)this.spare();e.wm.decompose(V,Q,S);V.set(...o).applyQuaternion(Q).add(V2.setFromMatrixPosition(e.wm));const k=Math.min(4.6,power*(.7+Math.random()*.8)),r=()=>Math.random()-.5,dr=dir||{x:0,y:0,z:0};
    const b={h:this.piece(q,e),s:q.s,x:V.x,y:V.y,z:V.z,q:Q.clone(),to:null,vx:dr.x*k*3+r()*k*1.4,vy:dr.y*k*2+Math.random()*k*1.4,vz:dr.z*k*3+r()*k*1.4,ax:new THREE.Vector3(r(),r(),r()).normalize(),w:(2+Math.random()*4)*Math.min(3,k),st:0,t:0,hop:0,hit:1e9,n:this.k+(this.bits.length%3)};
    this.bits.push(b);this.put(b);return b;}
  // Rubble that has come to rest needs no body any more
  rest(i){const d=this.live[i],t=d.body.translation(),r=d.body.rotation(),q=d.parts[0],R=this.ray;R.origin.x=t.x;R.origin.y=t.y;R.origin.z=t.z;R.dir.x=R.dir.z=0;R.dir.y=-1;d.kept=1;if(!this.w.phys.w.castRay(R,d.size/2+.12,true,undefined,GR))return false; /* high on a heap: it stays a body */
    this.w.phys.kill(d);this.live.splice(i,1);if(this.bits.length>=this.maxB)this.spare();this.bits.push({h:q.h,s:q.s,x:t.x,y:t.y,z:t.z,q:new THREE.Quaternion(r.x,r.y,r.z,r.w),to:null,vx:0,vy:0,vz:0,ax:new THREE.Vector3(1,0,0),w:0,st:2,t:0,hop:1,hit:1e9,n:0});return true;}
  // A body that lies still is nailed down: nothing trembles, and heaps cost nothing. free() lets it move again
  nail(d){d.fix=1;d.sl=0;d.body.setLinvel({x:0,y:0,z:0},false);d.body.setAngvel({x:0,y:0,z:0},false);d.body.setBodyType(RAPIER.RigidBodyType.Fixed,false);}
  free(d){d.calm=0;d.kept=0;d.sl=0;if(d.fix){d.fix=0;d.body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);}else d.body?.wakeUp();}
  spare(){for(const b of this.bits)if(b.st===2){b.st=3;b.t=0;return;}const b=this.bits.shift();if(b)this.w.prims.remove(b.h);}
  put(b,k=1){M.compose(V.set(b.x,b.y,b.z),b.q,S.set(b.s[0]*k,b.s[1]*k,b.s[2]*k));S.set(1,1,1);this.w.prims.setMatrix(b.h,M);}
  land(b,y,n){const s=b.s,a=s[0]<=s[1]&&s[0]<=s[2]?0:s[1]<=s[2]?1:2;A3.set(a===0?1:0,a===1?1:0,a===2?1:0).applyQuaternion(b.q);if(A3.dot(n)<0)A3.negate();b.to=Q1.setFromUnitVectors(A3,n).clone().multiply(b.q);b.ty=y+s[a]/2+.002;b.st=1;b.t=0;}
  stepBits(dt){const L=this.bits,W=this.w,R=this.ray,P=W.drive?W.drive.pos:W.player.p,LOOK=3;for(let i=L.length-1;i>=0;i--){const b=L[i];if(b.st===2){if((i+this.k)%97===0&&(b.x-P.x)**2+(b.z-P.z)**2>12100){W.prims.remove(b.h);L.splice(i,1);}continue;}b.t+=dt;
      if(b.st===3){if(b.t>.4){W.prims.remove(b.h);L.splice(i,1);}else this.put(b,1-b.t/.41);continue;}
      if(b.st===1){const k=Math.min(1,b.t*7);b.q.slerp(b.to,k);b.y+=(b.ty-b.y)*Math.min(1,k*1.5);if(b.t>.3){b.q.copy(b.to);b.y=b.ty;b.st=2;R.origin.x=b.x;R.origin.y=b.y+.04;R.origin.z=b.z;R.dir.x=R.dir.z=0;R.dir.y=-1;if(!W.phys.w.castRay(R,.3+Math.min(...b.s),true,undefined,GR)&&b.y-W.ter.h(b.x,b.z)>.2){b.st=0;b.hit=1e9;b.t=0;b.vx=b.vy=b.vz=0;b.w=.5;}/* what it fell on broke meanwhile */}this.put(b);continue;}
      if(b.t>9||b.y<-60){b.st=3;b.t=0;continue;}
      b.vy-=9.81*dt;const d=1-.35*dt;b.vx*=d;b.vy*=d;b.vz*=d;
      if(b.hit>1e8&&(b.n+this.k)%LOOK===0){const v=Math.sqrt(b.vx*b.vx+b.vy*b.vy+b.vz*b.vz)||1e-6;R.origin.x=b.x;R.origin.y=b.y;R.origin.z=b.z;R.dir.x=b.vx/v;R.dir.y=b.vy/v;R.dir.z=b.vz/v;const h=W.phys.w.castRayAndGetNormal(R,v*dt*LOOK+.06,true,undefined,GR);
        if(h){b.hit=h.timeOfImpact/v;b.nx=h.normal.x;b.ny=h.normal.y;b.nz=h.normal.z;b.hx=b.x+R.dir.x*h.timeOfImpact;b.hy=b.y+R.dir.y*h.timeOfImpact;b.hz=b.z+R.dir.z*h.timeOfImpact;}
        else{const g=W.ter.h(b.x,b.z);if(b.y<g){b.hit=0;b.nx=b.nz=0;b.ny=1;b.hx=b.x;b.hy=g;b.hz=b.z;}}}
      if(b.hit<1e8&&(b.hit-=dt)<=0){b.hit=1e9;b.x=b.hx;b.y=b.hy;b.z=b.hz;
        if(b.nx*b.nx+b.ny*b.ny+b.nz*b.nz<.1){b.nx=b.nz=0;b.ny=1;} // it began inside something
        if(b.ny>.6){if(b.vy<-2.6&&b.hop<2){b.hop++;b.y+=.02;b.vy*=-.24;b.vx*=.5;b.vz*=.5;b.w*=.5;}else{this.land(b,b.hy,A3.set(b.nx,b.ny,b.nz)&&V2.set(b.nx,b.ny,b.nz).normalize());this.put(b);continue;}}
        else{const q=b.vx*b.nx+b.vy*b.ny+b.vz*b.nz;b.x+=b.nx*.04;b.y+=b.ny*.04;b.z+=b.nz*.04;b.vx=(b.vx-1.25*q*b.nx)*.6;b.vy=(b.vy-1.25*q*b.ny)*.8;b.vz=(b.vz-1.25*q*b.nz)*.6;b.w*=.6;}}
      else{b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;}
      b.q.premultiply(Q1.setFromAxisAngle(b.ax,b.w*dt));this.put(b);}}
  // Something that things may have been lying on is gone
  unrest(e){const r=Math.hypot(...e.p.s)/2+.35,p=e.wp;for(const b of this.bits)if(b.st===2&&Math.abs(b.x-p.x)<r&&Math.abs(b.z-p.z)<r&&Math.abs(b.y-p.y)<r){b.st=0;b.t=0;b.hop=2;b.w=.6;b.vx=b.vy=b.vz=0;b.hit=1e9;}
    for(const d of this.live){if(!d.body||!d.sl&&!d.fix)continue;const t=d.body.translation(),q=r+Math.min(1,d.size/2);if(Math.abs(t.x-p.x)<q&&Math.abs(t.z-p.z)<q&&Math.abs(t.y-p.y)<q)this.free(d);}}
  clear(){while(this.live.length)this.drop(0);for(const b of this.bits)this.w.prims.remove(b.h);this.bits.length=this.todo.length=this.calm.length=this.wave.length=this.plume.length=0;}
  // ---- work that may wait for the next step
  job(f){this.todo.push(f);}
  // Break this very soon: nothing collides with it from now on
  soon(e,point,dir,power,quiet){if(e.dead||e.wq)return;e.wq=1;this.w.phys.dropCol(e);const p=point.clone(),d=dir.clone();this.todo.push(()=>{e.wq=0;if(!e.dead&&!e.B.out)this.break(e,p,d,power,quiet);});}
  // Colliders must stay under whatever still moves, however far the player has gone
  under(){const W=this.w,C=this.cells||(this.cells=new Map());C.clear();const add=(x,y,z)=>{const k=Math.floor(x/6)*8192+Math.floor(z/6),c=C.get(k);if(c){c.n++;c.y=Math.min(c.y,y);}else C.set(k,{k,n:1,y});};for(const d of this.live)if(d.body&&!d.sl&&!d.fix)add(d.px,d.py,d.pz);for(const b of this.bits)if(b.st===0)add(b.x,b.y,b.z);
    for(const c of[...C.values()].sort((a,b)=>b.n-a.n).slice(0,4)){const h=W.hot.find(h=>h.k===c.k);if(h){h.till=W.t+.8;continue;}const b=((c.k%8192)+12288)%8192-4096,a=(c.k-b)/8192;W.hot.push({k:c.k,x:(a+.5)*6,y:Math.round(c.y),z:(b+.5)*6,r:5,till:W.t+.8});}}
  // Knock a whole object (chair, lamp, fence section) loose as one body.
  loose(e,point,dir,power=1,hurt){
    const w=this.w,B=e.B,ms=e.p.grp?B.grpEnts(e.p.grp).filter(x=>!x.dead):[e];if(!ms.length)return;
    if(hurt&&ms.length>3){ // the part that was hit comes off by itself
      this.remove(e);this.spawnDebris({...e.p},e,[0,0,0],point,dir,power);const i=ms.indexOf(e);ms.splice(i,1);w.fx.chips(point,6,CHIP[e.p.snd]||CHIP.wood,.03,3,dir);}
    if(this.live.length>=this.max&&!this.reclaim()){for(const m of ms){this.gone(m,2);if(m.h)w.prims.remove(m.h);}w.fx.dust(point,4,.6);return;}
    let mass=0;const c=new THREE.Vector3();for(const m of ms){const k=this.massOf(m.p);mass+=k;c.addScaledVector(m.wp,k);}c.multiplyScalar(1/mass);
    const base=new THREE.Matrix4().makeRotationY(B.yaw).setPosition(c),inv=base.clone().invert(),shapes=[],parts=[];
    for(const m of ms){this.gone(m,2);const o=inv.clone().multiply(m.wm);o.decompose(V,Q,S);const mh=m.h;if(mh){parts.push({h:w.prims.copy(mh),s:m.p.s,o,p:m.p});w.prims.remove(mh);}if(!m.p.nocol)shapes.push({k:m.p.k,s:m.p.s,p:V.toArray(),q:Q.clone(),v:m.p.s[0]*m.p.s[1]*m.p.s[2]+Math.max(...m.p.s)*.004});w.fx.undecal(m);}
    if(shapes.length>6){shapes.sort((a,b)=>b.v-a.v);shapes.length=6;}if(!shapes.length)shapes.push({k:'box',s:[.1,.1,.1]});for(const l of B.lights)if(l.d.grp===e.p.grp&&l.d.grp)l.on=0,l.dead=1;for(const u of B.uses)if(u.grp&&u.grp===e.p.grp)u.dead=1;
    const d={t:'debris',p:e.p,parts,mass,snd:e.p.snd||'wood',age:0,size:1,obj:1,hp:80,B},k=power,dr=dir||{x:0,y:0,z:0},sc=Math.min(1,14/mass+.25);
    base.decompose(V,Q,S);d.body=w.phys.dynamic(V.clone(),Q.clone(),shapes,mass,d,{vel:{x:dr.x*k*2.6*sc,y:dr.y*k*2*sc+k*.7*sc,z:dr.z*k*2.6*sc},ang:{x:dr.z*k*1.6*sc,y:(Math.random()-.5)*k,z:-dr.x*k*1.6*sc}});this.live.push(d);this.sync(d);if(B.thing)w.creative?.loosed(d,inv.multiply(B.xf));w.fuel?.loosed(e,d,power);return d;
  }
  shatter(e,point,dir){const s=e.p.s,w=this.w;e.wm.decompose(V,Q,S);const o=V.clone(),n=w.q.low?14:this.fxn++>4?8:30,q=tmp;for(let i=0;i<n;i++){q.set((Math.random()-.5)*s[0],(Math.random()-.5)*s[1],(Math.random()-.5)*s[2]).applyQuaternion(Q).add(o);w.fx.chips(q,1,CHIP.glass,.045,1.6,dir);}}
  // Mark a piece as gone, for good: its site remembers
  gone(e,how=1){const B=e.B;if(this.bits.length||this.live.length)this.unrest(e);if(e.p.grp&&this.w.store&&!this.w.store.quiet){const S=this.w.store;this.calm.push(()=>{if(!e.B.out)S.broke(e);});} /* the first time in a house this looks through all its furniture */e.dead=how;B.kill(e.i);B.cols.delete(e.i);this.w.phys.dropCol(e);this.w.worn?.broke(e);if(e.p.txt)this.w.signs.show(B.key+':'+e.i,0);if(B.rec)this.w.stream.hurtProp(B.rec);}
  remove(e){if(e.dead)return;this.gone(e);const h=e.h;if(h)this.w.prims.remove(h);for(const l of e.B.lights)if(l.d.grp&&l.d.grp===e.p.grp&&e.p.e){l.on=0;l.dead=1;}}
  // ---- support. The graph belongs to the plan (lod.js); the site only counts what still holds what
  // before play: the sums of a falling house are done a few times on whole ones, so that the first crash finds them compiled
  *warm(L){for(let k=0,t=performance.now();k<24&&L.length&&performance.now()-t<900;k++){const B=L[k%L.length],G=B.G,d=Uint8Array.from({length:B.n},(_,i)=>(i*7+k)%11?0:1),H=new Int16Array(B.n);for(let j=0;j<B.n;j++)for(let q=G.ro[j];q<G.ro[j+1];q++)H[G.R[q]]++;solve(G,B.ps,d);yield;floats(G,B.ps,d);yield;}yield*this.drill(L);}
  // Pieces fly apart that never leave the ground of memory: rubble, bodies, dust and chips are made, moved for a few steps and taken away
  // before anything is drawn, so the first real crash does not find that code cold
  *drill(L){const F=this.w.fx,dir=new THREE.Vector3(.2,.3,-1).normalize(),t=performance.now(),f0=F.todo.length;for(let k=0;k<14&&L.length&&performance.now()-t<500;k++){const B=L[k%L.length];let n=0;for(let i=k*3;i<B.n&&n<9;i++){const p=B.ps[i];if(p.grp||p.nocol||p.g||p.sup==='found'||B.isDead(i))continue;const e=B.ent(i);if(!e?.wm)continue;n++;const q={...p,s:p.s.map(v=>v*.5),p:[...p.p]};if(n%3)this.bit(q,e,[0,0,0],dir,1);else this.spawnDebris(q,e,[0,0,0],e.wp,dir,1);F.chips(e.wp,4,[.4,.3,.2],.03,2,dir);F.dust(e.wp,3,.4);F.splinters(e.wp,2,[.4,.3,.2],.3,2,dir);}
      for(let j=0;j<4;j++){this.k++;this.stepBits(1/60);for(const d of this.live)this.sync(d);F.update(1/60,(x,z)=>this.w.ter.h(x,z));}this.clear();yield;}
    for(const o of F.a)o.l=0;for(const o of F.ch){o.l=Math.min(o.l,.01);o.on=true;}F.todo.length=f0;F.update(.1,()=>0);}
  holds(B){if(B.hold)return B.hold;const G=B.G,H=B.hold=new Int16Array(B.n);for(let j=0;j<B.n;j++)if(!B.isDead(j)||B.lost.includes(j))for(let k=G.ro[j];k<G.ro[j+1];k++)H[G.R[k]]++;return H;}
  after(e){const B=e.B;if(B.isProp)return;if(e.p.sup==='floor')for(const r of B.ramps)if(!r.off&&onRamp(e.p,r.s)&&++r.n>7){r.off=1;if(r.c){this.w.phys.drop(r.c);r.c=null;}}B.lost.push(e.i);if(!this.pend.has(B)){this.pend.add(B);B.when=this.t+.28;}/* a moment in which it still seems to hold */}
  forget(B){this.pend.delete(B);B.fl=null;B.hold=null;B.air=null;B.left=null;}
  collapse(B){B.fl=null;const T0=now();
    const G=B.G,ps=B.ps,H=this.holds(B),D=solve(G,ps,B.dead),fall=(B.left||[]).filter(j=>!B.isDead(j));B.left=null;let walls=0,gone=0;
    for(let i=0;i<B.n;i++)if(ps[i].sup==='wall'){walls++;if(B.isDead(i))gone++;}const weak=gone/Math.max(1,walls);
    for(let i=0;i<B.n;i++)if(G.st[i]&&!B.isDead(i)&&D[i]>G.base[i]+(weak>.5?0:weak>.3?1:2)&&(D[i]>0||weak>.6))fall.push(i);
    for(const i of B.lost)for(let k=G.ro[i];k<G.ro[i+1];k++){const j=G.R[k];if(--H[j]>0||B.isDead(j))continue;const t=ps[j];if(t.sup==='trim'||!t.grp)fall.push(j);else if(G.bb[j*6+1]>G.bb[i*6+4]-.2&&t.p[1]>.3)fall.push(j);}
    B.lost=[];if(!fall.length){this.hanging(B);return;}
    fall.sort((a,b)=>ps[a].p[1]-ps[b].p[1]);if(now()-T0>.5)this.todo.push(()=>{if(!B.out)this.bring(B,fall);});else this.bring(B,fall);}
  // finding what falls and letting it fall are two steps' work in a large house
  bring(B,fall){const G=B.G,ps=B.ps;let n=Math.min(fall.length,(this.w.q.low?10:16)*Math.min(3,Math.max(1,B.n/2500))|0);let big=0,at=null;const t0=now();
    for(let k=0;k<n;k++){if(now()-t0>this.ms){n=k;break;}const e=B.ent(fall[k]);if(e.dead)continue;at=at||e.wp;big+=e.p.s[0]*e.p.s[1]*e.p.s[2];const dir=V2.set((Math.random()-.5)*.4,-.4,(Math.random()-.5)*.4).clone();if(e.p.grp&&!G.st[e.i])this.loose(e,e.wp,dir,.4);else this.break(e,e.wp,dir,.35,true);}
    if(big>.25&&at&&this.t-(this.boom||0)>.12){this.boom=this.t;this.w.sfx.breakSnd('wood',Math.min(4,1+big*2),{p:at});this.w.fx.dust(at,10,1.6);this.w.shake(Math.min(.5,big*.2),at);}
    this.pend.add(B);B.when=this.t+.045+Math.random()*.05;
    B.left=fall.slice(n).filter(j=>!G.st[j]);
  }
  // When a building has settled, whatever still hangs in the air on nothing comes down too: lamps, pictures, shelves, doors
  hanging(B){const G=B.G,ps=B.ps;if(!B.air){const d=B.dead;B.fl||=(function*(){const f=yield*floating(G,ps,d);G.air||=yield*floating(G,ps,null);return f;})();const t0=performance.now();let r;while(!(r=B.fl.next()).done)if(performance.now()-t0>1.5){this.pend.add(B);B.when=this.t;return;}B.fl=null;const f=r.value;B.air=[];for(let i=0;i<B.n;i++)if(f[i]&&!B.isDead(i)&&(!G.air[i]||this.bare(B,i,f)))B.air.push(i);B.air.sort((a,b)=>ps[a].p[1]-ps[b].p[1]);
      for(const D of B.doors||[]){if(D.dead)continue;const h=D.wc(),q=B.local(h),w=D.d.w/2+.25;let held=0;for(let i=0;i<B.n&&!held;i++){if(B.isDead(i)||f[i]||ps[i].sup==='floor'||ps[i].sup==='found')continue;const b=i*6,b_=G.bb;held=b_[b]<q[0]+w&&b_[b+3]>q[0]-w&&b_[b+2]<q[2]+w&&b_[b+5]>q[2]-w&&b_[b+1]<q[1]+.7&&b_[b+4]>q[1]-.6;}if(!held)this.w.breakDoor(D,V2.set(Math.random()-.5,0,Math.random()-.5).clone(),.6);}}
    let k=0;const t1=now();while(B.air.length&&k<12*Math.min(4,Math.max(1,B.n/2500))&&now()-t1<this.ms){const i=B.air.shift();if(B.isDead(i))continue;k++;const e=B.ent(i),dir=V2.set(0,-.3,0).clone();if(e.p.grp&&!G.st[i])this.loose(e,e.wp,dir,.2);else this.break(e,e.wp,dir,.2,true);
      if(!e.dead){for(const x of e.p.grp?B.grpEnts(e.p.grp):[e])this.remove(x);for(const u of B.uses||[])if(u.grp&&u.grp===e.p.grp)u.dead=1;for(const l of B.lights)if(l.d.grp&&l.d.grp===e.p.grp)l.on=0,l.dead=1;}}
    if(B.air.length){this.pend.add(B);B.when=this.t+.06;}else B.air=null;}
  // Drawn a little apart from what carries it: does anything stand within reach of it still?
  bare(B,i,f){const b=B.G.bb,o=i*6,m=.4;for(let j=0;j<B.n;j++){if(j===i||f[j]||B.isDead(j))continue;const q=j*6;if(b[o]<b[q+3]+m&&b[o+3]>b[q]-m&&b[o+1]<b[q+4]+m&&b[o+4]>b[q+1]-m&&b[o+2]<b[q+5]+m&&b[o+5]>b[q+2]-m)return false;}return true;}
  blast(p,r,power=1){const w=this.w;p=p.clone();const T=this.kind;w.sfx.play('explosion',{p,v:T?Math.min(1,.45+power*.5):1,kind:T});w.fx.burst(T||'bomb',p,r,w.ter.h(p.x,p.z));w.flash(p,T==='gas'||T==='electric'?[.7,.8,1]:T==='propane'?[1,.8,.55]:[1,.6,.28],900*power,r*5,T==='fuel'?.7:.3);w.shake(1.2*power,p);
    w.hot.push({x:p.x,y:p.y,z:p.z,r:r+1,till:w.t+7});this.wave.push({l:null,i:0,p,r,power,t:0,n:0});if(!T||T==='fuel')this.plume.push({p,r,t:0,e:0});
    const pl=w.player,dl=Math.hypot(pl.p.x-p.x,pl.p.y+1-p.y,pl.p.z-p.z);if(dl<r*1.6)w.hurt((1-dl/(r*1.6))*.9);
  }
  // Everything the blast reaches, nearest first
  reach(a){const{p,r}=a,w=this.w,hit=new Set(),l=a.l=[],add=(e,q)=>l.push([(q.x-p.x)**2+(q.y-p.y)**2+(q.z-p.z)**2,e]);w.phys.around(p,r,e=>{if(e.t!=='piece')hit.add(e);});w.stream.within(p,r,e=>{if(e.p.sup!=='found')add(e,e.wp);});
    for(const e of hit)add(e,e.t==='car'?e.v.pos:e.t==='door'?tmp.set(...e.wp):e.body?e.body.translation():p);l.sort((a,b)=>a[0]-b[0]);}
  // The shock wave runs outwards at 60 m/s; what it cannot break within its share of this step it reaches in the next
  surge(dt,ms){const t0=now();for(const a of this.wave)a.t+=dt;while(this.wave.length){const a=this.wave[0];if(!a.l){this.reach(a);return;}const f=(1+a.t*60)**2;while(a.i<a.l.length){if(a.l[a.i][0]>f)return;this.struck(a.l[a.i++][1],a);if(now()-t0>ms)return;}this.wave.shift();this.scorch(a);return;}}
  // Soot on what is still standing round the place
  scorch({p,r}){const w=this.w,g=w.ter.h(p.x,p.z),up=new THREE.Vector3(0,1,0);if(p.y-g<r*.7){const n=new THREE.Vector3(w.ter.h(p.x-.6,p.z)-w.ter.h(p.x+.6,p.z),1.2,w.ter.h(p.x,p.z-.6)-w.ter.h(p.x,p.z+.6)).normalize();w.fx.decal(new THREE.Vector3(p.x,g+.012,p.z),n,r*1.15,1);}
    for(const d of[[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0]])this.job(()=>{const m=r*.6,h=w.phys.ray(p,{x:d[0],y:d[1],z:d[2]},m,null);if(!h||h.e?.t!=='piece'||h.e.p.g||h.e.dead)return;const s=[...h.e.p.s].sort((a,b)=>b-a);w.fx.decal(h.p,h.n,Math.min(s[1]*1.05,r*(1.05-h.t/m*.6)),1,h.e);});}
  struck(e,a){const{p,r,power}=a,w=this.w;
      if(e.t==="car"){if(!e.v.body3)return;w.wakeCar(e.v);const b=e.v.body3,t=b.translation(),d=V.set(t.x-p.x,t.y-p.y+.8,t.z-p.z),l=d.length();b.applyImpulse(d.multiplyScalar(e.v.mass*7*power/(l*l*.4+1)),true);if(w.fuel)w.fuel.jolt=1;w.hurtCar(e.v,220*power/(l+1),p);if(w.fuel)w.fuel.jolt=0;return;}
      if(e.t==='debris'){if(!e.body||e.age<a.t+.02)return;if(e.obj&&!e.spent&&w.fuel){const q=e.body.translation();w.fuel.shock(e,Math.max(0,1-Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)/r)*power);}const t=e.body.translation(),d=V.set(t.x-p.x,t.y-p.y+.5,t.z-p.z),l=d.length();this.free(e);e.body.applyImpulse(d.multiplyScalar(e.mass*9*power/(l*l*.5+1)),true);return;}
      if(e.t==='door'){w.breakDoor(e,V.set(e.wp[0]-p.x,.3,e.wp[2]-p.z).normalize().clone(),4);return;}
      if(e.t!=='piece'||e.dead||e.B.out)return;const d=e.wp.clone().sub(p),l=d.length(),f=Math.max(0,1-l/r);if(f<=0)return;w.fuel?.shock(e,f*power);d.y+=.35;d.normalize();const dmg=f*f*420*power;if(e.hp>dmg){e.hp-=dmg;if(dmg>12&&a.n++<10){w.fx.chips(e.wp,3,CHIP[e.p.snd]||CHIP.wood,.03,3,d);w.fx.dust(e.wp,1,.5);}return;}this.break(e,e.wp,d,1+f*3.5*power);}
  reclaim(){let k=-1,b=-1;const L=this.live;for(let i=0;i<L.length;i++){const d=L[i];if(d.keep||d.age<=1.2)continue;const s0=d.age-(d.obj?8:0)-d.size*2;if(s0+20<=b)continue;const s=(d.fix||d.body?.isSleeping()?20:0)+s0;if(s>b){b=s;k=i;}}if(k<0)return false;const d=L[k];if(d.obj||d.size>1.3||!(d.fix||d.body?.isSleeping())||!this.rest(k))this.drop(k);return true;}
  drop(i){const d=this.live[i];this.w.phys.kill(d);for(const q of d.parts)this.w.prims.remove(q.h);this.live.splice(i,1);}
  sync(d,t=d.body.translation(),r=d.body.rotation()){if(d.parts.length===1&&!d.obj){M.compose(V.set(t.x,t.y,t.z),Q.set(r.x,r.y,r.z,r.w),S.fromArray(d.parts[0].s));this.w.prims.setMatrix(d.parts[0].h,M);S.set(1,1,1);return;}M.compose(V.set(t.x,t.y,t.z),Q.set(r.x,r.y,r.z,r.w),S.set(1,1,1));for(const q of d.parts){const m=q.m||(q.m=new THREE.Matrix4());m.multiplyMatrices(M,q.o).scale(S.set(...q.s));this.w.prims.setMatrix(q.h,m);S.set(1,1,1);}}
  // Debris hits cars from the start, except the bits born inside one: those wait until they are clear of it
  inCar(d){const t=d.body.translation(),r=Math.min(.6,d.size*.35);for(const c of this.w.cars){if(!c.body3||Math.abs(c.pos.x-t.x)+Math.abs(c.pos.z-t.z)>7)continue;V.set(t.x-c.pos.x,t.y-c.pos.y,t.z-c.pos.z).applyQuaternion(Q.copy(c.q).invert());if(Math.abs(V.x)<c.size[0]/2+r&&V.y>-.2-r&&V.y<c.size[1]+r&&Math.abs(V.z)<c.size[2]/2+r)return true;}return false;}
  update(dt){
    const P=this.w.drive?this.w.drive.pos:this.w.player.p;
    this.t+=dt;this.k++;this.fxn=0;const t0=now(),ms=this.ms=clamp(2.2-(this.mc||0),.9,1.4),left=()=>ms-(now()-t0); /* while much is flying, less is broken in one step */
    const busy=this.todo.length||this.pend.size;while(this.todo.length){this.todo.shift()();if(left()<0)break;}
    const turn=this.pend.size&&(this.late||0)>2;if(this.wave.length&&!turn)this.surge(dt,Math.max(.25,left())); /* the wave and a falling house take turns */
    if(this.pend.size&&(turn||left()>ms*.5||(this.late=(this.late||0)+1)>3))for(const B of[...this.pend])if(this.t>B.when){this.pend.delete(B);if(B.fl&&!B.lost.length)this.hanging(B);else this.collapse(B);this.late=0;if(left()<this.ms*.5)break;}
    for(let i=this.plume.length-1;i>=0;i--){const a=this.plume[i];a.t+=dt;if((a.e-=dt)<0){a.e=.11+a.t*.03;this.w.fx.smoke(a.p,a.r,1-a.t/6);}if(a.t>6)this.plume.splice(i,1);}
    if(this.calm.length&&(!busy&&left()>this.ms*.6||this.calm.length>40||this.calm.length&&(this.cw=(this.cw||0)+1)>30&&!(this.cw=0)))this.calm.shift()(); // what nobody sees at once
    const t1=now();this.stepBits(dt);if(this.k%6===0&&(this.live.length||this.bits.length))this.under();let mov=0;
    const C=this.w.drive&&Math.abs(this.w.drive.fs||0)>.4;let loud=0;for(let i=this.live.length-1;i>=0;i--){const d=this.live[i];d.age+=dt;const b=d.body;if(d.fix||b.isSleeping()){d.sl=(d.sl||0)+dt;if(d.keep)continue;if(d.fix&&C&&Math.abs(d.px-P.x)<5&&Math.abs(d.pz-P.z)<5){this.free(d);continue;}if(d.sl>2.5&&!d.obj&&!d.item&&!d.kept&&d.size<.75&&d.parts.length===1&&this.rest(i))continue;if(d.sl>2&&Math.hypot(d.body.translation().x-P.x,d.body.translation().z-P.z)>110){this.drop(i);continue;}continue;}d.sl=0;mov++;
      if(!d.old&&d.age>2.5&&!d.keep&&!d.wet){d.old=1;b.setAngularDamping(3);b.setLinearDamping(.5);} // nothing rolls about for ever
      if(!d.cr&&!this.inCar(d)){d.cr=1;this.w.phys.carHits(d);}
      const t=b.translation();d.px=t.x;d.py=t.y;d.pz=t.z;if((this.k+i)%4===0&&!d.wait){const g=this.w.ter.h(t.x,t.z);if(t.y<g-.25-(d.obj?.6:0)){t.y=g+.12;b.setTranslation(t,true);b.setLinvel({x:0,y:0,z:0},true);}}const dw=this.w.wet(t.x,t.y,t.z);if(dw>0){if(!d.wet){d.wet=1;if((d.sp||0)>1.2)this.w.splash({x:t.x,y:t.y+dw,z:t.z},Math.min(1,d.size*.5));b.setLinearDamping(2.2);b.setAngularDamping(2.5);}
        if(FLOAT.test(d.snd))b.applyImpulse({x:0,y:d.mass*9.81*dt*Math.min(1.7,1+(dw-.05)*3),z:0},true);}else if(d.wet&&dw<-.4){d.wet=0;b.setLinearDamping(.12);b.setAngularDamping(.35);}
      if(d.wait)continue;if(t.y<-60||Math.hypot(t.x-P.x,t.z-P.z)>110){this.drop(i);continue;}const v=b.linvel(),sp=Math.hypot(v.x,v.y,v.z);let dv=(d.sp||0)-sp;if(sp<.6&&!d.wet&&!d.keep&&(this.k+i)%20===0){const r=b.rotation(),o=d.o||(d.o=[0,-1e9,0,0,0,0,0]),mv=Math.abs(t.x-o[0])+Math.abs(t.y-o[1])+Math.abs(t.z-o[2]),tn=Math.abs(r.x*o[3]+r.y*o[4]+r.z*o[5]+r.w*o[6]);if(mv<.02&&(tn>.9998||d.size<.25)){if((d.calm=(d.calm||0)+1)>2)this.nail(d);}else d.calm=0;if(!d.calm||d.calm===1){o[0]=t.x;o[1]=t.y;o[2]=t.z;o[3]=r.x;o[4]=r.y;o[5]=r.z;o[6]=r.w;}}
      // something heavy comes to rest over several steps
      if(d.mass>150){if(v.y<-.5)d.pk=Math.max(d.pk||0,sp);if(d.pk>1.2&&sp<d.pk*.45){dv=Math.max(dv,d.pk-sp);d.pk=0;d.sp=9;}}
      if(d.sp>1.1&&dv>.9&&d.age>.06&&loud<4&&this.t-(d.ls||0)>.09){loud++;d.ls=this.t;const E=Math.min(1,dv*.09*Math.min(2,Math.cbrt(d.mass))),at={p:V.set(t.x,t.y,t.z).clone(),size:d.obj?Math.max(...d.parts.map(q=>Math.max(...q.s))):d.size};if(E>.16&&this.t-(d.lt||-9)>.7){d.lt=this.t;this.w.sfx.hitPiece(d.p||{snd:d.snd},E,at);}else this.w.sfx.impact(d.snd,E,at);V.set(t.x,t.y,t.z);if(dv>4&&d.mass>8)this.w.fx.dust(V,2,.4);}
      d.sp=sp;this.sync(d,t);}
    this.mov=mov;this.mc=(this.mc||0)*.8+(now()-t1)*.2;const it=mov>24?2:4;if(it!==this.it)this.w.phys.w.numSolverIterations=this.it=it;
  }
}
