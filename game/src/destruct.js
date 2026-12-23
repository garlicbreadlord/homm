// Breaking things: damage, pieces turning into physics bodies, support and collapse, blasts, debris budget.
import * as THREE from 'three';
const V=new THREE.Vector3(),V2=new THREE.Vector3(),Q=new THREE.Quaternion(),S=new THREE.Vector3(),M=new THREE.Matrix4(),tmp=new THREE.Vector3();
const CHIP={wood:[.42,.3,.18],glass:[.7,.8,.82],metal:[.4,.4,.42],concrete:[.5,.49,.47],brick:[.45,.2,.14],fabric:[.4,.38,.34],ceramic:[.8,.8,.77],plastic:[.6,.6,.6],paper:[.8,.77,.7],foliage:[.15,.24,.08],plaster:[.75,.73,.68],rubber:[.05,.05,.05],dirt:[.3,.24,.17]};
const DENS={wood:480,glass:900,metal:900,concrete:1700,brick:1500,fabric:120,ceramic:900,plastic:300,paper:260,foliage:60,plaster:520,rubber:600,dirt:900};
import {F,solve,floating} from './lod.js';
import {onRamp} from './stream.js';
const FLOAT=/wood|plastic|paper|foliage|fabric|rubber/;
const STRUCT={found:1,wall:1,floor:1,roof:1};
export class Destruct{
  constructor(w){this.w=w;this.live=[];this.max=w.q.low?70:190;this.pend=new Set();this.wave=[];this.breaks=0;this.snd=0;this.t=0;}
  massOf(p){return p.mass||Math.min(p.sup?42:160,Math.max(.03,p.s[0]*p.s[1]*p.s[2]*(DENS[p.snd]||400)));}
  // Hit a piece. Returns true when it broke.
  hit(e,dmg,point,dir,power=1){
    if(!e||e.dead)return false;const w=this.w,p=e.p;
    if(e.t==='debris'){if(e.body)e.body.applyImpulseAtPoint({x:dir.x*power*4,y:dir.y*power*4+power,z:dir.z*power*4},point,true);w.sfx.hitPiece(p,Math.min(1,power*.3),{p:point});return false;}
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
    const h=w.prims.one(q);if(e.h){const o=e.h.i*F;h.b.d.set(e.h.b.d.subarray(o+20,o+30),20);}w.prims.setBroken(h);w.prims.put(h,20,12);const mass=this.massOf(q);const d={t:'debris',p:q,parts:[{h,s:q.s,o:new THREE.Matrix4()}],mass,snd:q.snd||'wood',age:0,quiet:0,size:Math.max(...q.s)};
    const k=power*(.6+Math.random()*.7),dr=dir||{x:0,y:0,z:0};
    d.body=w.phys.dynamic(pos,qt,[{k:q.k,s:q.s.map(v=>Math.max(.02,v*.96))}],mass,d,{vel:{x:dr.x*k*3+(Math.random()-.5)*k,y:dr.y*k*2+Math.random()*k*1.2,z:dr.z*k*3+(Math.random()-.5)*k},ang:{x:(Math.random()-.5)*k*4,y:(Math.random()-.5)*k*3,z:(Math.random()-.5)*k*4}});
    this.live.push(d);this.sync(d);return d;
  }
  // Knock a whole object (chair, lamp, fence section) loose as one body.
  loose(e,point,dir,power=1,hurt){
    const w=this.w,B=e.B,ms=e.p.grp?B.grpEnts(e.p.grp).filter(x=>!x.dead):[e];if(!ms.length)return;
    if(hurt&&ms.length>3){ // the part that was hit comes off by itself
      this.remove(e);this.spawnDebris({...e.p},e,[0,0,0],point,dir,power);const i=ms.indexOf(e);ms.splice(i,1);w.fx.chips(point,6,CHIP[e.p.snd]||CHIP.wood,.03,3,dir);}
    if(this.live.length>=this.max&&!this.reclaim())return;
    let mass=0;const c=new THREE.Vector3();for(const m of ms){const k=this.massOf(m.p);mass+=k;c.addScaledVector(m.wp,k);}c.multiplyScalar(1/mass);
    const base=new THREE.Matrix4().makeRotationY(B.yaw).setPosition(c),inv=base.clone().invert(),shapes=[],parts=[];
    for(const m of ms){this.gone(m,2);const o=inv.clone().multiply(m.wm);o.decompose(V,Q,S);const mh=m.h;if(mh){parts.push({h:w.prims.copy(mh),s:m.p.s,o});w.prims.remove(mh);}if(!m.p.nocol&&shapes.length<14)shapes.push({k:m.p.k,s:m.p.s,p:V.toArray(),q:Q.clone()});w.fx.undecal(m);}
    if(!shapes.length)shapes.push({k:'box',s:[.1,.1,.1]});for(const l of B.lights)if(l.d.grp===e.p.grp&&l.d.grp)l.on=0,l.dead=1;for(const u of B.uses)if(u.grp&&u.grp===e.p.grp)u.dead=1;
    const d={t:'debris',p:e.p,parts,mass,snd:e.p.snd||'wood',age:0,size:1,obj:1,hp:80,B},k=power,dr=dir||{x:0,y:0,z:0},sc=Math.min(1,14/mass+.25);
    base.decompose(V,Q,S);d.body=w.phys.dynamic(V.clone(),Q.clone(),shapes,mass,d,{vel:{x:dr.x*k*2.6*sc,y:dr.y*k*2*sc+k*.7*sc,z:dr.z*k*2.6*sc},ang:{x:dr.z*k*1.6*sc,y:(Math.random()-.5)*k,z:-dr.x*k*1.6*sc}});this.live.push(d);this.sync(d);if(B.thing)w.creative?.loosed(d,inv.multiply(B.xf));return d;
  }
  shatter(e,point,dir){const s=e.p.s,w=this.w;e.wm.decompose(V,Q,S);const o=V.clone(),n=w.q.low?14:34;for(let i=0;i<n;i++){const q=new THREE.Vector3((Math.random()-.5)*s[0],(Math.random()-.5)*s[1],(Math.random()-.5)*s[2]).applyQuaternion(Q).add(o);w.fx.chips(q,1,CHIP.glass,.045,1.6,dir);}}
  // Mark a piece as gone, for good: its site remembers
  gone(e,how=1){const B=e.B;this.w.store?.broke(e);e.dead=how;B.kill(e.i);B.cols.delete(e.i);this.w.phys.dropCol(e);this.w.worn?.broke(e);if(e.p.txt)this.w.signs.show(B.key+':'+e.i,0);if(B.rec)this.w.stream.hurtProp(B.rec);}
  remove(e){if(e.dead)return;this.gone(e);const h=e.h;if(h)this.w.prims.remove(h);for(const l of e.B.lights)if(l.d.grp&&l.d.grp===e.p.grp&&e.p.e){l.on=0;l.dead=1;}}
  // ---- support. The graph belongs to the plan (lod.js); the site only counts what still holds what
  holds(B){if(B.hold)return B.hold;const G=B.G,H=B.hold=new Int16Array(B.n);for(let j=0;j<B.n;j++)if(!B.isDead(j)||B.lost.includes(j))for(let k=G.ro[j];k<G.ro[j+1];k++)H[G.R[k]]++;return H;}
  after(e){const B=e.B;if(B.isProp)return;if(e.p.sup==='floor')for(const r of B.ramps)if(!r.off&&onRamp(e.p,r.s)&&++r.n>7){r.off=1;if(r.c){this.w.phys.drop(r.c);r.c=null;}}B.lost.push(e.i);this.pend.add(B);B.when=this.t+.12;}
  forget(B){this.pend.delete(B);B.fl=null;B.hold=null;B.air=null;B.left=null;}
  collapse(B){B.fl=null;
    const G=B.G,ps=B.ps,H=this.holds(B),D=solve(G,ps,B.dead),fall=(B.left||[]).filter(j=>!B.isDead(j));B.left=null;let walls=0,gone=0;
    for(let i=0;i<B.n;i++)if(ps[i].sup==='wall'){walls++;if(B.isDead(i))gone++;}const weak=gone/Math.max(1,walls);
    for(let i=0;i<B.n;i++)if(G.st[i]&&!B.isDead(i)&&D[i]>G.base[i]+(weak>.5?0:weak>.3?1:2)&&(D[i]>0||weak>.6))fall.push(i);
    for(const i of B.lost)for(let k=G.ro[i];k<G.ro[i+1];k++){const j=G.R[k];if(--H[j]>0||B.isDead(j))continue;const t=ps[j];if(t.sup==='trim'||!t.grp)fall.push(j);else if(G.bb[j*6+1]>G.bb[i*6+4]-.2&&t.p[1]>.3)fall.push(j);}
    B.lost=[];if(!fall.length){this.hanging(B);return;}
    fall.sort((a,b)=>ps[a].p[1]-ps[b].p[1]);const n=Math.min(fall.length,this.w.q.low?10:16);let big=0,at=null;
    for(let k=0;k<n;k++){const e=B.ent(fall[k]);if(e.dead)continue;at=at||e.wp;big+=e.p.s[0]*e.p.s[1]*e.p.s[2];const dir=V2.set((Math.random()-.5)*.4,-.4,(Math.random()-.5)*.4).clone();if(e.p.grp&&!G.st[e.i])this.loose(e,e.wp,dir,.4);else this.break(e,e.wp,dir,.35,true);}
    if(big>.25&&at&&this.t-(this.boom||0)>.12){this.boom=this.t;this.w.sfx.breakSnd('wood',Math.min(4,1+big*2),{p:at});this.w.fx.dust(at,10,1.6);this.w.shake(Math.min(.5,big*.2),at);}
    this.pend.add(B);B.when=this.t+.045+Math.random()*.05;
    B.left=fall.slice(n).filter(j=>!G.st[j]);
  }
  // When a building has settled, whatever still hangs in the air on nothing comes down too: lamps, pictures, shelves, doors
  hanging(B){const G=B.G,ps=B.ps;if(!B.air){const d=B.dead;B.fl||=(function*(){const f=yield*floating(G,ps,d);G.air||=yield*floating(G,ps,null);return f;})();const t0=performance.now();let r;while(!(r=B.fl.next()).done)if(performance.now()-t0>1.5){this.pend.add(B);B.when=this.t;return;}B.fl=null;const f=r.value;B.air=[];for(let i=0;i<B.n;i++)if(f[i]&&!G.air[i]&&!B.isDead(i))B.air.push(i);B.air.sort((a,b)=>ps[a].p[1]-ps[b].p[1]);
      for(const D of B.doors||[]){if(D.dead)continue;const h=D.wc(),q=B.local(h),w=D.d.w/2+.25;let held=0;for(let i=0;i<B.n&&!held;i++){if(B.isDead(i)||f[i]||ps[i].sup==='floor'||ps[i].sup==='found')continue;const b=i*6,b_=G.bb;held=b_[b]<q[0]+w&&b_[b+3]>q[0]-w&&b_[b+2]<q[2]+w&&b_[b+5]>q[2]-w&&b_[b+1]<q[1]+.7&&b_[b+4]>q[1]-.6;}if(!held)this.w.breakDoor(D,V2.set(Math.random()-.5,0,Math.random()-.5).clone(),.6);}}
    let k=0;while(B.air.length&&k<12){const i=B.air.shift();if(B.isDead(i))continue;k++;const e=B.ent(i),dir=V2.set(0,-.3,0).clone();if(e.p.grp&&!G.st[i])this.loose(e,e.wp,dir,.2);else this.break(e,e.wp,dir,.2,true);
      if(!e.dead){for(const x of e.p.grp?B.grpEnts(e.p.grp):[e])this.remove(x);for(const u of B.uses||[])if(u.grp&&u.grp===e.p.grp)u.dead=1;for(const l of B.lights)if(l.d.grp&&l.d.grp===e.p.grp)l.on=0,l.dead=1;}}
    if(B.air.length){this.pend.add(B);B.when=this.t+.06;}else B.air=null;}
  blast(p,r,power=1){const w=this.w;w.sfx.play('explosion',{p,v:1});w.fx.fire(p,r*.55);w.flash(p,[1,.62,.3],900*power,r*5,.35);w.shake(1.2*power,p);w.fx.decal(new THREE.Vector3(p.x,w.ter.h(p.x,p.z)+.01,p.z),new THREE.Vector3(0,1,0),r*1.1,1);
    w.hot.push({x:p.x,y:p.y,z:p.z,r:r+1,till:w.t+7});w.phys.ground([p],1);w.stream.solid([{x:p.x,y:p.y,z:p.z,r:r+.5}],3000);const hit=new Set();w.phys.around(p,r,e=>{if(e.t!=='piece')hit.add(e);});w.stream.within(p,r,e=>hit.add(e));const at=e=>e.t==='piece'?e.wp:e.t==='car'?e.v.pos:e.t==='door'?tmp.set(...e.wp):e.body?e.body.translation():p,l=[];for(const e of hit){if(e.t==='piece'&&e.dead)continue;const q=at(e);l.push([(q.x-p.x)**2+(q.y-p.y)**2+(q.z-p.z)**2,e]);}l.sort((a,b)=>a[0]-b[0]);this.wave.push({l,i:0,p,r,power});this.surge(4);
    const pl=w.player,dl=Math.hypot(pl.p.x-p.x,pl.p.y+1-p.y,pl.p.z-p.z);if(dl<r*1.6)w.hurt((1-dl/(r*1.6))*.9);
  }
  // The shock wave runs outwards: what it cannot break within its share of this frame it reaches in the next
  surge(ms){const t0=performance.now();while(this.wave.length){const a=this.wave[0];while(a.i<a.l.length){this.struck(a.l[a.i++][1],a);if(performance.now()-t0>ms)return;}this.wave.shift();}}
  struck(e,{p,r,power}){const w=this.w;
      if(e.t==="car"){if(!e.v.body3)return;w.wakeCar(e.v);const b=e.v.body3,t=b.translation(),d=V.set(t.x-p.x,t.y-p.y+.8,t.z-p.z),l=d.length();b.applyImpulse(d.multiplyScalar(e.v.mass*7*power/(l*l*.4+1)),true);w.hurtCar(e.v,220/(l+1),p);return;}
      if(e.t==='debris'){if(!e.body)return;const t=e.body.translation(),d=V.set(t.x-p.x,t.y-p.y+.5,t.z-p.z),l=d.length();e.body.applyImpulse(d.multiplyScalar(e.mass*9*power/(l*l*.5+1)),true);return;}
      if(e.t==='door'){w.breakDoor(e,V.set(e.wp[0]-p.x,.3,e.wp[2]-p.z).normalize().clone(),4);return;}
      if(e.t!=='piece'||e.dead||e.B.out)return;const d=e.wp.clone().sub(p),l=d.length(),f=Math.max(0,1-l/r);if(f<=0)return;d.y+=.35;d.normalize();this.hit(e,f*f*420*power,e.wp,d,1+f*3.5*power);}
  reclaim(){let k=-1,b=-1;const L=this.live;for(let i=0;i<L.length;i++){const d=L[i];if(d.keep||d.age<=1.2)continue;const s0=d.age-(d.obj?8:0)-d.size*2;if(s0+20<=b)continue;const s=(d.body?.isSleeping()?20:0)+s0;if(s>b){b=s;k=i;}}if(k<0)return false;this.drop(k);return true;}
  drop(i){const d=this.live[i];this.w.phys.kill(d);for(const q of d.parts)this.w.prims.remove(q.h);this.live.splice(i,1);}
  sync(d){const t=d.body.translation(),r=d.body.rotation();M.compose(V.set(t.x,t.y,t.z),Q.set(r.x,r.y,r.z,r.w),S.set(1,1,1));for(const q of d.parts){const m=q.m||(q.m=new THREE.Matrix4());m.multiplyMatrices(M,q.o).scale(S.set(...q.s));this.w.prims.setMatrix(q.h,m);S.set(1,1,1);}}
  // Debris hits cars from the start, except the bits born inside one: those wait until they are clear of it
  inCar(d){const t=d.body.translation(),r=Math.min(.6,d.size*.35);for(const c of this.w.cars){if(!c.body3||Math.abs(c.pos.x-t.x)+Math.abs(c.pos.z-t.z)>7)continue;V.set(t.x-c.pos.x,t.y-c.pos.y,t.z-c.pos.z).applyQuaternion(Q.copy(c.q).invert());if(Math.abs(V.x)<c.size[0]/2+r&&V.y>-.2-r&&V.y<c.size[1]+r&&Math.abs(V.z)<c.size[2]/2+r)return true;}return false;}
  update(dt){
    const P=this.w.drive?this.w.drive.pos:this.w.player.p;
    this.t+=dt;for(const B of[...this.pend])if(this.t>B.when){this.pend.delete(B);if(B.fl&&!B.lost.length)this.hanging(B);else this.collapse(B);}if(this.wave.length)this.surge(2.5);
    let loud=0;for(let i=this.live.length-1;i>=0;i--){const d=this.live[i];d.age+=dt;const b=d.body;if(b.isSleeping()){d.sl=(d.sl||0)+dt;if(d.keep)continue;if(d.sl>2&&Math.hypot(d.body.translation().x-P.x,d.body.translation().z-P.z)>110){this.drop(i);continue;}if(d.sl>45&&!d.obj&&d.size<.7)this.drop(i);continue;}d.sl=0;
      if(!d.cr&&!this.inCar(d)){d.cr=1;this.w.phys.carHits(d);}
      const t=b.translation(),dw=this.w.wet(t.x,t.y,t.z);if(dw>0){if(!d.wet){d.wet=1;if((d.sp||0)>1.2)this.w.splash({x:t.x,y:t.y+dw,z:t.z},Math.min(1,d.size*.5));b.setLinearDamping(2.2);b.setAngularDamping(2.5);}
        if(FLOAT.test(d.snd))b.applyImpulse({x:0,y:d.mass*9.81*dt*Math.min(1.7,1+(dw-.05)*3),z:0},true);}else if(d.wet&&dw<-.4){d.wet=0;b.setLinearDamping(.12);b.setAngularDamping(.35);}
      if(d.wait)continue;if(t.y<-60||Math.hypot(t.x-P.x,t.z-P.z)>110){this.drop(i);continue;}const v=b.linvel(),sp=Math.hypot(v.x,v.y,v.z);let dv=(d.sp||0)-sp;
      // something heavy comes to rest over several steps
      if(d.mass>150){if(v.y<-.5)d.pk=Math.max(d.pk||0,sp);if(d.pk>1.2&&sp<d.pk*.45){dv=Math.max(dv,d.pk-sp);d.pk=0;d.sp=9;}}
      if(d.sp>1.1&&dv>.9&&d.age>.06&&loud<4&&this.t-(d.ls||0)>.09){loud++;d.ls=this.t;const E=Math.min(1,dv*.09*Math.min(2,Math.cbrt(d.mass))),at={p:V.set(t.x,t.y,t.z).clone(),size:d.obj?Math.max(...d.parts.map(q=>Math.max(...q.s))):d.size};if(E>.16&&this.t-(d.lt||-9)>.7){d.lt=this.t;this.w.sfx.hitPiece(d.p||{snd:d.snd},E,at);}else this.w.sfx.impact(d.snd,E,at);V.set(t.x,t.y,t.z);if(dv>4&&d.mass>8)this.w.fx.dust(V,2,.4);}
      d.sp=sp;this.sync(d);}
  }
}
