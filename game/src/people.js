// People who live in the town: where they walk, whom they meet, what frightens them, and how they fall over.
// W.people.spawn(x,z,{sex,top,...,still}) puts one there, clear() sends all away, max limits the number (null: the town decides).
import * as THREE from 'three';
import {RAPIER,G} from './physics.js';
import {TOWN,along,roadsAt,lotAt,waterD,bridgeAt,deckAt} from './town.js';
import {Crowd,Pose,lookOf,HITS,JOINT,PART,PARENT,NB,TW,HIPS,CHEST,HEAD,UAL,UAR,FAL,FAR,HAL,HAR,THL,THR,SHL,SHR,FTL,FTR} from './body.js';
const {sin,cos,abs,min,max,PI,exp,hypot,sqrt,floor,atan2,random}=Math,V3=THREE.Vector3,cl=(v,a=0,b=1)=>min(b,max(a,v)),wrap=a=>atan2(sin(a),cos(a)),pick=a=>a[floor(random()*a.length)],R=(a,b)=>a+random()*(b-a);
const HELLO=['Morning!','Hello there.','Nice day, isn\'t it?','Hey, how are you?','Afternoon.','Lovely weather today.','Hi! Lost?','Good to see you.','The bakery is worth a visit.','Mind the traffic.','Hey, neighbor.','Have a good one.'],EVENING=['Good evening.','Getting dark, isn\'t it?','Evening. Off home?'],ANGRY=['Hey! Watch it!','Ow! What was that for?','Leave me alone!','Stop that!'];
const CELL=20,ck=(x,z)=>floor(x/CELL)*4096+floor(z/CELL),put=(m,x,z,o)=>{const k=ck(x,z),a=m.get(k);a?a.push(o):m.set(k,[o]);};

// ------------------------------------------------------------------ where one can walk: pavements, crossings and paths
const roadE=(x,z)=>{let e=99;for(const o of roadsAt(x,z))e=min(e,o.e);return e;};
const clear=(x,z,e=.3,m=.34)=>roadE(x,z)>=e&&!lotAt(x,z,m)&&(waterD(x,z)>.5||!!bridgeAt(x,z,-.3));
const lineOk=(a,b,e=.2,m=.3)=>{const d=hypot(b.x-a.x,b.z-a.z),n=Math.ceil(d/.4);for(let i=1;i<n;i++)if(!clear(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,e,m))return false;return true;};
export function walkways(){
  const N=[],grid=new Map(),add=(x,z,o)=>{const n={i:N.length,x,z,adj:[],...o};N.push(n);put(grid,x,z,n);return n;},link=(a,b,cross)=>{if(a===b||a.adj.some(e=>e.n===b))return;const d=hypot(a.x-b.x,a.z-b.z);a.adj.push({n:b,d,cross});b.adj.push({n:a,d,cross});};
  const near=(x,z,r,f=()=>1)=>{let b=null,bd=r;for(let i=floor((x-r)/CELL);i<=floor((x+r)/CELL);i++)for(let j=floor((z-r)/CELL);j<=floor((z+r)/CELL);j++)for(const n of grid.get(i*4096+j)||[]){const d=hypot(n.x-x,n.z-z);if(d<bd&&f(n)){bd=d;b=n;}}return b;};
  const ends=[];
  for(const r of TOWN.roads){const main=r.kind==='main';if(!r.walk&&!/drive|lane/.test(r.kind))continue;const off=r.w/2+(main?1.95:r.walk?r.walk[0]+r.walk[1]/2:.95),hw=main?.55:.38; // no pavement: along the edge of the grass
    
    for(const side of[-1,1]){let last=null,ls=0;const n=max(2,Math.round(r.len/3));for(let i=0;i<=n;i++){const s=r.len*i/n,p=along(r,s),x=p.x-p.dz*off*side,z=p.z+p.dx*off*side;if(!clear(x,z)){continue;}
        const q=add(x,z,{hw,main:main&&x>-215&&x<305,road:r});if(last){const gap=s-ls;if(gap<r.len/n*1.5&&lineOk(last,q))link(last,q);else{ends.push(last,q);if(gap<20&&roadE((x+last.x)/2,(z+last.z)/2)<.3&&!lotAt((x+last.x)/2,(z+last.z)/2,.3))link(last,q,1);}}else ends.push(q);last=q;ls=s;}if(last)ends.push(last);}}
  // round the corners
  for(const a of ends)for(let i=floor((a.x-8)/CELL);i<=floor((a.x+8)/CELL);i++)for(let j=floor((a.z-8)/CELL);j<=floor((a.z+8)/CELL);j++)for(const b of grid.get(i*4096+j)||[])if(b.road!==a.road&&hypot(a.x-b.x,a.z-b.z)<7&&lineOk(a,b))link(a,b);
  // marked crossings
  for(const c of TOWN.crossings){const p=along(c.r,c.s),o=c.r.w/2+1.4,A=[-1,1].map(k=>near(p.x-p.dz*o*k,p.z+p.dx*o*k,4.5,n=>roadE(n.x,n.z)>.25));if(A[0]&&A[1])link(A[0],A[1],1);}
  // paths on the green, in the park, and from the pavement to front doors
  const seg=[];for(const d of TOWN.drives){if(!d.path)continue;const[a,b]=d.pts,n=max(1,Math.round(d.L/2.5));let last=null,first=null;for(let i=0;i<=n;i++){const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n;if(!clear(x,z,.3,d.lot!=null&&!i?-.2:.3))continue;const e=near(x,z,1.1),q=e||add(x,z,{hw:min(.5,d.w/2-.4),path:1,lot:d.lot});if(last)link(last,q);else first=q;last=q;}
      if(first)seg.push(first,last);if(first&&d.lot!=null&&first!==last)first.door=d.lot;}
  for(const a of seg)for(let i=floor((a.x-6)/CELL);i<=floor((a.x+6)/CELL);i++)for(let j=floor((a.z-6)/CELL);j<=floor((a.z+6)/CELL);j++)for(const b of grid.get(i*4096+j)||[])if(b!==a&&!a.door&&hypot(a.x-b.x,a.z-b.z)<(b.path?2.2:5)&&lineOk(a,b))link(a,b);
  // small islands lead nowhere
  const seen=new Uint8Array(N.length);for(const s of N){if(seen[s.i])continue;const q=[s];seen[s.i]=1;for(const a of q)for(const e of a.adj)if(!seen[e.n.i]){seen[e.n.i]=1;q.push(e.n);}if(q.length<14)for(const a of q)a.off=1;}
  return{N,grid,near};}

const RAD={lamp:.16,pole:.2,hydrant:.24,bin:.34,meter:.14,planter:.55,postbox:.38,phonebox:.62,newsbox:.36,busstop:0,trafficlight:.2,streetsign:.1,speedsign:.1,bikerack:.7,bike:.5,table:.6,cafetable:.6,aboard:.4,crate:.45,flag:.2,fence:0,hedge:0,bridge:0};
const ragShape=[[HIPS,-1,'cap',.05,.115,[0,0,0],9],[CHEST,HIPS,'cap',.09,.125,[0,.15,.004],22],[HEAD,CHEST,'ball',0,.098,[0,.17,-.02],5],[UAL,CHEST,'cap',.10,.045,[0,-.135,0],2.2],[UAR,CHEST,'cap',.10,.045,[0,-.135,0],2.2],[FAL,UAL,'cap',.14,.038,[0,-.19,-.005],1.8],[FAR,UAR,'cap',.14,.038,[0,-.19,-.005],1.8],[THL,HIPS,'cap',.15,.068,[0,-.21,0],8],[THR,HIPS,'cap',.15,.068,[0,-.21,0],8],[SHL,THL,'cap',.15,.048,[0,-.21,.006],4.2],[SHR,THR,'cap',.15,.048,[0,-.21,.006],4.2]];
const q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),q3=new THREE.Quaternion(),a0=new V3(),a1=new V3(),a2=new V3(),a3=new V3(),EU=new THREE.Euler();
// how far shoulders, hips, neck and waist may turn: centre of the range (turn about x) and its width
const LIMIT={[CHEST]:[-.08,.34],[HEAD]:[0,.45],[UAL]:[.7,1.5],[UAR]:[.7,1.5],[THL]:[.5,.85],[THR]:[.5,.85]};

let ID=0;
class Person{
  constructor(M,x,z,o={}){this.M=M;this.id=++ID;this.t='person';this.snd='fabric';this.L=lookOf(o);this.s=cl(this.L.tall,.85,1.15);this.x=x;this.z=z;this.y=M.floor(x,z);this.yaw=o.yaw??R(-PI,PI);this.v=0;this.vx=0;this.vz=0;this.pace=(this.L.old?1.0:1.28)+R(-.14,.22);this.pose=new Pose();this.hp=100;this.state=o.still?'stand':'walk';this.still=!!o.still;this.till=0;this.lane=R(-.8,.8);this.slot=M.crowd.take(this.L);this.think=random()*.2;this.cool=R(3,14);this.look=[0,0];this.stuck=0;this.px=x;this.pz=z;this.wt=0;this.age=0;this.mine=!!o.mine;this.blinkT=R(1,4);
    this.pos=new V3(x,this.y,z);this.parts={};this.anim={x,y:0,z,yaw:0,s:this.s,v:0,look:this.look,ground:(a,b)=>M.floor(a,b)};this.go(null);}
  get p(){return undefined;} // pieces of the town have p; people do not
  get dead(){return this.hp<=0;}
  ent(part){return this.parts[part]||(this.parts[part]={t:'person',person:this,part,name:PART[part],snd:'fabric',hurt:(d,p,dir,pt,o)=>this.hurt(d,p,dir,pt??part,o)});}
  go(from){const M=this.M;this.to=from||M.nav.near(this.x,this.z,30,n=>!n.off);this.from=null;}
  // pick the way on: rather straight ahead than back, away from danger when afraid
  next(){const a=this.to,E=a?.adj;if(!E?.length)return this.go(null);const T=this.fear>0?this.threat:null,hx=this.from?a.x-this.from.x:-sin(this.yaw),hz=this.from?a.z-this.from.z:-cos(this.yaw),hl=hypot(hx,hz)||1;let b=null,bs=-1e9;
    for(const e of E){const n=e.n;if(n.off)continue;const dx=(n.x-a.x)/e.d,dz=(n.z-a.z)/e.d;let s=(dx*hx+dz*hz)/hl*1.6+random()*2.0-(n===this.from?4.5:0)-(e.cross?.5:0)+(n.main?.5:0)-(n.path&&n.lot!=null?2.6:0);if(T)s=(hypot(n.x-T.x,n.z-T.z)-hypot(a.x-T.x,a.z-T.z))/e.d*6+random()-(n===this.from?1:0);if(s>bs){bs=s;b=e;}}
    if(!b)return this.go(null);this.from=a;this.to=b.n;this.cross=b.cross;this.hold=b.cross&&!T?1:0;}
  scare(p,t=R(7,12)){if(this.rag||this.hp<=0)return;const first=!(this.fear>0);this.threat={x:p.x,z:p.z};this.fear=max(this.fear||0,t);if(this.still&&this.state==='stand'){this.state='cower';}else if(this.state!=='run'){this.leave();this.state='run';
      // turn round when the danger lies ahead
      if(this.to&&this.from&&(this.to.x-this.x)*(p.x-this.x)+(this.to.z-this.z)*(p.z-this.z)>0){[this.from,this.to]=[this.to,this.from];}}
    if(first&&random()<.55)this.M.voice(this,'voice_fright');}
  leave(){if(this.mate){const m=this.mate;this.mate=null;if(m.mate===this){m.mate=null;if(m.state==='chat'){m.state='walk';m.cool=R(20,50);}}}if(this.seat){this.seat.by=null;this.seat=null;}this.anim.sit=0;this.anim.talk=0;this.cool=R(20,50);}
  // dmg as for pieces of a wall: pistol 26, rifle 95, fist about 8
  hurt(dmg,point,dir,part=CHEST,o={}){if(this.gone)return;const M=this.M,W=M.W,p=point||this.pos;if(part&&part.isVector3===undefined&&typeof part==='string')part=PART.indexOf(part);const k=part===HEAD?2.6:part===CHEST||part===HIPS?1:.5,was=this.hp;this.hp-=dmg*k;
    if(point){W.fx.dust(point,3,.12,[.62,.58,.5],.5);W.sfx.impact('fabric',cl(.3+dmg*.008),{p:point});}
    if(point&&dmg>=12&&o.mark!==0)M.crowd.mark(this.slot,part===HAL||part===HAR?part-2:part,point,this.pose.P,this.pose.R,this.s,this.L,dmg>60?.0055:.0042);const d=dir?a0.copy(dir):a0.set(0,0,1);if(this.rag){this.push(part,d,min(5,dmg*.05),point);return;}
    // flinch: bend away from the blow
    const c=cos(this.yaw),s=sin(this.yaw),lx=d.x*c-d.z*s,lz=d.x*s+d.z*c,f=cl(dmg/55,.15,.7);const up=part===HEAD||part===CHEST||part>=UAL&&part<=HAR?1:-.6;this.pose.fx+=lz*f*up;this.pose.fz+=-lx*f*up;this.pose.fr+=(part%2?1:-1)*lz*f*.6*(part>=UAL&&part<=HAR?1:.2);
    this.vx+=d.x*f*1.4;this.vz+=d.z*f*1.4;
    if(this.hp<=0||o.fall||dmg>=60||(part>=THL&&dmg>30))this.fall({x:d.x*cl(dmg*.011,.35,2.4),y:0,z:d.z*cl(dmg*.011,.35,2.4)},part,point,1.1);
    if(this.hp>0){if(was-this.hp>1)M.voice(this,'voice_ouch');if(dmg<20&&random()<.5)M.say(this,pick(ANGRY));this.scare(o.from||W.player.p,R(9,15));}else if(was>0)M.voice(this,'voice_ouch',.7);
    M.alarm(p,18,this);}
  // ---- falling: every part becomes a body, joined at the joints
  fall(vel={x:0,y:0,z:0},part,point,kick=2.4){if(this.rag)return;const M=this.M,w=M.W.phys.w,S=this.s,P=this.pose;this.leave();M.room(this);if(M.W.phys.ground)M.W.phys.ground([{x:this.x,z:this.z}],1);M.W.hot.push({x:this.x,y:this.y,z:this.z,r:3.5,till:M.W.t+8});const B=this.rag={b:[],j:[],t:0,still:0,hit:0};this.state='down';this.pose.sit=0;
    for(const[i,pa,kind,h,r,off,mass]of ragShape){const q=P.R[i],p=P.P[i],b=w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x,p.y+.01,p.z).setRotation({x:q.x,y:q.y,z:q.z,w:q.w}).setLinvel(vel.x+this.vx,vel.y,vel.z+this.vz).setLinearDamping(.12).setAngularDamping(kick<2?3.4:2.2).setCcdEnabled(true));
      const D=(kind==='ball'?RAPIER.ColliderDesc.ball(r*S):RAPIER.ColliderDesc.capsule(h*S,r*S)).setTranslation(off[0]*S,off[1]*S,off[2]*S).setMass(mass).setFriction(.95).setRestitution(.02).setCollisionGroups(((G.DEBRIS<<16)|(G.STATIC|G.CAR|G.DOOR|G.LOW))>>>0);if(i===HIPS||i===CHEST)D.setRotation(q1.setFromAxisAngle(a1.set(0,0,1),i===HIPS?PI/2:0).clone());
      const c=w.createCollider(D,b);M.W.phys.map.set(c.handle,this.ent(i));B.b[i]={b,c,i};
      if(pa>=0){const a=B.b[pa].b,ja=JOINT[i],jp=JOINT[pa],an={x:(ja[0]-jp[0])*S,y:(ja[1]-jp[1])*S,z:(ja[2]-jp[2])*S},o={x:0,y:0,z:0};let J;if(i===FAL||i===FAR||i===SHL||i===SHR){const d=RAPIER.JointData.revolute(an,o,{x:1,y:0,z:0});d.limitsEnabled=true;d.limits=i<HAL?[0,2.4]:[-2.3,0];J=w.createImpulseJoint(d,a,b,true);}else J=w.createImpulseJoint(RAPIER.JointData.spherical(an,o),a,b,true);J.setContactsEnabled?.(false);B.j.push([i,pa,J]);}}
    if(part!=null)this.push(part,a3.set(vel.x,vel.y,vel.z).normalize(),kick,point);}
  push(part,dir,k,point){const m={[HAL]:FAL,[HAR]:FAR,[FTL]:SHL,[FTR]:SHR}[part]??part,b=this.rag?.b?.[m]?.b;if(!b)return;const n=b.mass()*.35+5;b.applyImpulseAtPoint({x:dir.x*k*n,y:dir.y*k*n+k*2,z:dir.z*k*n},point||b.translation(),true);this.rag.still=0;}
  stepRag(dt){const B=this.rag,P=this.pose,M=this.M;B.t+=dt;if(!B.b)return;let sp=0;
    for(const[i,pa]of B.j){const L=LIMIT[i];if(!L)continue;const a=B.b[pa].b,b=B.b[i].b,A=a.rotation(),C=b.rotation();q0.set(A.x,A.y,A.z,A.w);q1.setFromAxisAngle(a1.set(1,0,0),L[0]);q0.multiply(q1);q1.copy(q0).invert().multiply(q2.set(C.x,C.y,C.z,C.w));if(q1.w<0)q1.set(-q1.x,-q1.y,-q1.z,-q1.w);const an=2*Math.acos(min(1,q1.w)),ex=an-L[1];if(ex<=0)continue;const l=hypot(q1.x,q1.y,q1.z)||1;a1.set(q1.x/l,q1.y/l,q1.z/l).applyQuaternion(q0);
      const wa=a.angvel(),wb=b.angvel(),rel=(wb.x-wa.x)*a1.x+(wb.y-wa.y)*a1.y+(wb.z-wa.z)*a1.z,k=-min(8,ex*(i===CHEST?18:11))-max(0,rel)*.5,ma=a.mass(),mb=b.mass(),f=ma/(ma+mb),g=1-f;b.setAngvel({x:wb.x+a1.x*k*f,y:wb.y+a1.y*k*f,z:wb.z+a1.z*k*f},true);a.setAngvel({x:wa.x-a1.x*k*g,y:wa.y-a1.y*k*g,z:wa.z-a1.z*k*g},true);}
    for(const e of B.b){if(!e)continue;const v=e.b.linvel(),l=hypot(v.x,v.y,v.z);if(l>16)e.b.setLinvel({x:v.x/l*16,y:v.y/l*16,z:v.z/l*16},true);sp=max(sp,l);const t=e.b.translation(),r=e.b.rotation();P.P[e.i].set(t.x,t.y,t.z);P.R[e.i].set(r.x,r.y,r.z,r.w);}
    const h=B.b[HIPS].b.translation(),c=B.b[CHEST].b,hv=c.linvel().y;if((B.vy||0)<-1.2&&hv-B.vy>.9&&M.W.t-(B.snd||0)>.4){B.snd=M.W.t;M.W.sfx.play('body_fall',{p:this.pos,v:cl(-B.vy*.22,.3,1)});}B.vy=hv;
    if(!Number.isFinite(h.x+h.y+h.z)||h.y<this.y-60){this.gone=1;return;}const fl=M.floor(h.x,h.z);if(h.y<fl-.6)for(const e of B.b){if(e){const t=e.b.translation();e.b.setTranslation({x:t.x,y:t.y+fl+.25-h.y,z:t.z},true);}}
    this.x=h.x;this.z=h.z;this.pos.set(h.x,h.y,h.z);this.hang();B.still=sp<.22?B.still+dt:0;if(B.still>.7||B.t>14&&sp<1.5){if(this.hp>0)this.rise();else this.freeze();}}
  hang(){const P=this.pose,S=this.s;for(const[c,p]of[[HAL,FAL],[HAR,FAR],[FTL,SHL],[FTR,SHR]]){const a=JOINT[c],b=JOINT[p];P.P[c].set((a[0]-b[0])*S,(a[1]-b[1])*S,(a[2]-b[2])*S).applyQuaternion(P.R[p]).add(P.P[p]);P.R[c].copy(P.R[p]);if(c>=FTL)P.R[c].multiply(q0.setFromAxisAngle(a1.set(1,0,0),-.5));else P.R[c].multiply(q0.setFromAxisAngle(a1.set(1,0,0),.25));}}
  freeze(){const B=this.rag,W=this.M.W;if(!B?.b)return;for(const[, ,j]of B.j)W.phys.w.removeImpulseJoint(j,false);for(const e of B.b)if(e){W.phys.map.delete(e.c.handle);W.phys.w.removeRigidBody(e.b);}B.b=null;B.j=[];}
  // hurt but alive: get back on their feet. The fallen pose melts into the standing one
  rise(){this.freeze();const P=this.pose;this.from_={P:P.P.map(v=>v.clone()),R:P.R.map(q=>q.clone()),t:0};this.rag=null;const f=a1.set(0,0,-1).applyQuaternion(P.R[HIPS]);this.yaw=atan2(-f.x,-f.z);this.y=this.M.floor(this.x,this.z);this.state='rise';this.v=this.vx=this.vz=0;this.go(null);}
}

export class People{
  constructor(W,scene){this.W=W;this.list=[];this.max=null;this.on=true;this.crowd=new Crowd(scene,W.q.low);this.near=[];this.far=[];this.sh=[];this.t=0;this.nt=0;this.gun=0;this.grid=new Map();
    this.nav=walkways();this.obst=new Map();this.seats=[];
    const add=(x,z,r)=>{if(r>0)put(this.obst,x,z,{x,z,r});};
    for(const p of TOWN.streetProps){const x=p.p[0],z=p.p[2];if(p.k==='bench'){this.seats.push({x,z,yaw:p.yaw,by:null});for(const k of[-.55,0,.55])add(x+cos(p.yaw)*k,z-sin(p.yaw)*k,.33);}else if(p.w>.8&&/table|shelter|busstop/.test(p.k))add(x,z,p.w/2);else add(x,z,RAD[p.k]??(p.k==='fence'||p.k==='hedge'?0:.35));}
    for(const l of TOWN.lamps)add(l.p[0],l.p[2],.18);
    for(const[,L]of W.solidGrid)for(const t of L)add(t.x,t.z,min(.7,max(t.sz[0],t.sz[2]||0)/2+.06));
    for(const c of TOWN.cars)for(const k of[-1.5,0,1.5])add(c.p[0]+sin(c.yaw)*k,c.p[2]+cos(c.yaw)*k,1.0);
    // move the way aside where something stands on it
    for(const n of this.nav.N){if(n.off)continue;const o=this.hitOb(n.x,n.z,.3);if(!o)continue;let ok=0;for(const r of[.35,.6,.9,1.2]){for(let k=0;k<12&&!ok;k++){const x=n.x+cos(k*PI/6)*r,z=n.z+sin(k*PI/6)*r;if(clear(x,z,.28,.3)&&!this.hitOb(x,z,.28)){n.x=x;n.z=z;ok=1;}}if(ok)break;}}
    for(const n of this.nav.N)for(const e of n.adj)e.d=max(.2,hypot(e.n.x-n.x,e.n.z-n.z));
    // shots and views meet people too
    const ph=W.phys,ray=ph.ray.bind(ph);ph.ray=(o,d,m,skip)=>{const h=ray(o,d,m,skip),q=this.ray(o,d,h?h.t:m,skip);return q||h;};
    const de=W.des,bl=de.blast.bind(de);de.blast=(p,r,k=1)=>{const q=p.clone?.()||p;bl(p,r,k);this.blast(q,r,k);};
  }
  floor(x,z){const b=bridgeAt(x,z,-.3);return b?deckAt(x,z)+.02:this.W.ter.h(x,z)+(this.W.ter.lift?.(x,z)||0)+.012;}
  hitOb(x,z,m){for(let i=floor((x-1.5)/CELL);i<=floor((x+1.5)/CELL);i++)for(let j=floor((z-1.5)/CELL);j<=floor((z+1.5)/CELL);j++)for(const o of this.obst.get(i*4096+j)||[])if((o.x-x)**2+(o.z-z)**2<(o.r+m)**2)return o;return null;}
  // ---- for other modules and the toolbox
  spawn(x,z,o={}){if(this.crowd.free.length<1){const v=this.list.filter(p=>!p.mine).sort((a,b)=>this.dist(b)-this.dist(a))[0]||this.list[0];if(!v)return null;this.remove(v);}const p=new Person(this,x,z,{mine:true,...o});if(o.y!=null)p.y=o.y;this.list.push(p);this.place(p);return p;}
  remove(p){p.leave();p.freeze();p.rag=null;p.gone=1;this.crowd.drop(p.slot);p.slot=-1;const i=this.list.indexOf(p);if(i>=0)this.list.splice(i,1);}
  clear(){for(const p of[...this.list])this.remove(p);}
  dist(p){const c=this.W.cam.position;return hypot(p.x-c.x,p.z-c.z);}
  place(p){Object.assign(p.anim,{x:p.x,y:p.y,z:p.z,yaw:p.yaw,v:p.v});p.pose.animate(1/60,p.anim);p.pose.write(this.crowd.d,p.slot,p.s);p.pos.set(p.x,p.y,p.z);}
  // the first person on a line: {t,p,n,e,part}
  ray(o,d,m,skip){let b=null,bt=m;for(const q of this.list){if(q.rag?.b||q.gone||skip&&(skip===q||skip.person===q))continue;const cx=q.x-o.x,cy=q.pos.y+.9-o.y,cz=q.z-o.z,l=cx*d.x+cy*d.y+cz*d.z;if(l<-1.3||l>bt+1.3||cx*cx+cy*cy+cz*cz-l*l>1.7)continue;
      for(const[i,A,B,r]of HITS){const j=JOINT[i],P=q.pose.P[i],Qt=q.pose.R[i],s=q.s;a0.set((A[0]-j[0])*s,(A[1]-j[1])*s,(A[2]-j[2])*s).applyQuaternion(Qt).add(P);a1.set((B[0]-j[0])*s,(B[1]-j[1])*s,(B[2]-j[2])*s).applyQuaternion(Qt).add(P);const R0=r*s*(i<3?1+q.L.heavy*.3:1);
        // nearest approach of the line to the bone, then back along the line to the surface
        a2.subVectors(a1,a0);const wx=o.x-a0.x,wy=o.y-a0.y,wz=o.z-a0.z,uu=a2.lengthSq(),ud=a2.x*d.x+a2.y*d.y+a2.z*d.z,uw=a2.x*wx+a2.y*wy+a2.z*wz,dw=d.x*wx+d.y*wy+d.z*wz,den=uu-ud*ud;let k=den>1e-9?cl((uw-ud*dw)/den):0;const t=k*ud-dw,ex=wx+d.x*t-a2.x*k,ey=wy+d.y*t-a2.y*k,ez=wz+d.z*t-a2.z*k,g=ex*ex+ey*ey+ez*ez;if(g>R0*R0)continue;const T=t-sqrt(R0*R0-g);if(T<.05||T>=bt)continue;bt=T;const p=new V3(o.x+d.x*T,o.y+d.y*T,o.z+d.z*T);b={t:T,p,n:new V3(p.x-a0.x-a2.x*k,p.y-a0.y-a2.y*k,p.z-a0.z-a2.z*k).normalize(),e:q.ent(i),part:i};}}
    return b;}
  blast(p,r,k){for(const q of[...this.list]){const dx=q.x-p.x,dy=q.pos.y+.9-p.y,dz=q.z-p.z,l=hypot(dx,dy,dz);if(l<r*1.25){const f=cl(1.15-l/(r*1.25))*k,d=new V3(dx/(l+.1),.55,dz/(l+.1)).normalize();if(q.rag){for(const i of[HIPS,CHEST,HEAD,THL,THR])q.push(i,d,f*9);q.hp-=f*140;}else{q.hp-=f*150;q.fall({x:d.x*f*11,y:2+f*5,z:d.z*f*11});if(q.hp>0)q.scare(p,14);}}}this.alarm(p,75);}
  alarm(p,r,but){for(const q of this.list)if(q!==but&&!q.rag&&hypot(q.x-p.x,q.z-p.z)<r)(q.late||(q.late=[])).push([R(.05,.55),{x:p.x,z:p.z}]);}
  greet(e){const q=e.person;if(!q||q.rag||q.hp<=0)return;if(q.fear>0){this.say(q,pick(['Please, leave me alone!','Stay back!']));return;}q.greet=2.4;q.gt=this.W.t;const P=this.W.player.p;if(q.state!=='sit'&&q.state!=='chat'){q.state='greet';q.face=atan2(-(P.x-q.x),-(P.z-q.z));}this.say(q,pick(/day|morning/.test(this.W.time)?HELLO:EVENING));this.voice(q,'voice_hello',.8);}
  say(q,text){if(this.dist(q)>14)return;this.W.ui?.subtitle?.(text);this.W.log.push(['say',text]);}
  voice(q,n,v=1){if(this.W.t-(q.vt||-9)<.7||this.W.t-(this.lv||-9)<.12)return;q.vt=this.lv=this.W.t;this.W.sfx.play(n,{p:new V3(q.x,q.pos.y+1.5,q.z),v,rate:q.L.voice/150});}
  touch(e,d){const q=e.person;this.W.sfx.play('rustle',{p:q.pos,v:.8});if(q.rag){q.push(e.part,d,1.2);return;}q.vx+=d.x*1.1;q.vz+=d.z*1.1;q.pose.fx+=.1;if(!(q.fear>0)){q.greet=1.2;q.nudge=(q.nudge||0)+1;if(q.nudge%3===0){this.say(q,pick(ANGRY));this.voice(q,'voice_ouch',.5);}}}
  room(keep){const f=this.list.filter(p=>p.rag?.b&&p!==keep);if(f.length>=(this.W.q.low?2:6))f.sort((a,b)=>b.rag.t-a.rag.t)[0].freeze();}
  // how many people suit this place and hour
  want(){const W=this.W;if(!this.on)return 0;let k=this.goal??0;if(this.max!=null)return min(this.max,48);const tm={day:1,morning:.75,dawn:.3,dusk:.45,night:.08}[W.time]??1;return Math.round(min(W.q.low?10:25,k)*tm*(W.weather==='clear'?1:.5));}
  // ---- every step
  update(dt){const W=this.W,P=W.drive?W.drive.pos:W.player.p,cam=W.cam.position;this.t+=dt;
    if(!W.drive&&W.player.noise>.93&&W.t-this.gun>.25){this.gun=W.t;this.alarm(P,48);}
    this.nt-=dt;if(this.nt<0){this.nt=.22;this.density(P,cam);}
    const L=this.list,cars=this.cars||(this.cars=[]);cars.length=0;for(const v of W.cars){if(v.frozen||!v.body3)continue;const l=v.body3.linvel(),s=hypot(l.x,l.z);if(s<.5&&v!==W.drive)continue;cars.push({v,x:v.pos.x,z:v.pos.z,vx:l.x,vz:l.z,s,w:v.size[0]/2,l:v.size[2]/2,c:cos(v.yaw=atan2(-(-2*(v.q.x*v.q.z+v.q.w*v.q.y)),-(-(1-2*(v.q.x*v.q.x+v.q.y*v.q.y))))),n:sin(v.yaw)});}
    this.tick=(this.tick||0)+1;for(let i=L.length-1;i>=0;i--){const q=L[i];this.step(q,dt,P,cars,i);if(q.gone)this.remove(q);}
  }
  density(P,cam){const W=this.W;if(((this.gt=(this.gt||0)+1)%5)===1||this.goal==null){let main=0,n=0,all=this.around=[];for(let i=floor((P.x-75)/CELL);i<=floor((P.x+75)/CELL);i++)for(let j=floor((P.z-75)/CELL);j<=floor((P.z+75)/CELL);j++)for(const a of this.nav.grid.get(i*4096+j)||[]){if(a.off)continue;const d=hypot(a.x-P.x,a.z-P.z);if(d>78)continue;n++;if(a.main)main++;all.push(a);}this.goal=n<8?0:min(25,3+n*.022+main*.14);}
    const g=this.want(),L=this.list;let mine=0;for(let i=L.length-1;i>=0;i--){const p=L[i],d=hypot(p.x-P.x,p.z-P.z);if(p.mine&&d<160){mine++;continue;}if(d>98||d>45&&this.max==null&&L.length-mine>g+3&&!this.seen(p.x,p.z,cam))this.remove(p);}
    const sudden=this.first==null;if(this.max!=null&&L.length>this.max){const v=[...L].filter(p=>!p.rag&&!p.mine).sort((a,b)=>this.dist(b)-this.dist(a))[0];if(v)this.remove(v);}
    const c=this.around;if(!c?.length)return;for(let k=0,n=sudden?g*4:3;k<n&&L.length-(this.max!=null?0:mine)<g;k++){const a=pick(c),d=hypot(a.x-cam.x,a.z-cam.z);if(a.path&&a.lot!=null)continue;if(d<(sudden?7:26)||!sudden&&d<62&&this.seen(a.x,a.z,cam)||a.main?false:random()<.35)continue;if(L.some(p=>hypot(p.x-a.x,p.z-a.z)<3))continue;const p=this.spawn(a.x,a.z,{mine:false});if(p){p.to=a;p.next();const n=p.to;p.yaw=atan2(-(n.x-a.x),-(n.z-a.z));if(random()<.16)this.seat(p,14,1);this.place(p);}}
    if(sudden&&g>0)this.first=1;}
  seen(x,z,cam){const W=this.W,dx=x-cam.x,dz=z-cam.z,d=hypot(dx,dz);if(d<8)return true;if((dx*W.fx_+dz*W.fz_)/d<cos(min(3,W.hf/2+.12)))return false;if(d>85)return false;const n=min(24,Math.ceil(d/3));for(let i=1;i<n;i++)if(lotAt(cam.x+dx*i/n,cam.z+dz*i/n,-.3))return false;return true;}
  seat(p,r,now){if(p.L.bits&16)return false; /* skirts do not fold well on a bench */let b=null,bd=r;for(const s of this.seats){const d=hypot(s.x-p.x,s.z-p.z);if(s.by||d>bd)continue;const x=s.x-sin(s.yaw+PI)*.62,z=s.z-cos(s.yaw+PI)*.62;if(roadE(x,z)<.02||lotAt(x,z,.2))continue;bd=d;b=s;}if(!b)return false;p.seat=b;b.by=p;p.sx=b.x-sin(b.yaw+PI)*.62;p.sz=b.z-cos(b.yaw+PI)*.62;p.sy=b.yaw+PI;p.state=now?'sit':'toSeat';p.till=W_t(this)+R(25,80);if(now){p.x=p.sx;p.z=p.sz;p.yaw=p.sy;p.y=this.floor(p.x,p.z);p.pose.sit=1;p.anim.sit=1;}return true;}
  // ---- one person
  step(q,dt,P,cars,i){const W=this.W,T=W.t;q.age+=dt;if(q.late){for(let k=q.late.length-1;k>=0;k--)if((q.late[k][0]-=dt)<0){const[,p]=q.late.splice(k,1)[0];q.scare(p);}if(!q.late.length)q.late=null;}
    if(q.rag){const d=this.dist(q);if(q.rag.b){q.stepRag(dt);if(!q.rag)return;}else{q.rag.t+=dt;if(q.rag.t>40){q.fade=(q.fade||0)+dt*.5;}if(q.fade>=1||q.rag.t>12&&d>35&&!this.seen(q.x,q.z,W.cam.position)){q.gone=1;return;}}if(!q.rag)return; /* just got up */if(q.rag.b||!q.rag.wrote||q.fade){q.rag.wrote=!q.rag.b;q.pose.write(this.crowd.d,q.slot,q.s);if(q.fade)this.sink(q);}return;}
    const dx=q.x-P.x,dz=q.z-P.z,dp=hypot(dx,dz),far=dp>55;
    // thinking happens five times a second, each at their own moment
    if((q.think-=dt)<0){q.think+=.2;this.mind(q,P,dp,cars);}
    if(q.fear>0){q.fear-=dt;if(q.fear<=0){q.fear=0;if(q.state==='run'||q.state==='cower')q.state=q.still?'stand':'walk';q.cool=R(10,25);}}
    // where to and how fast
    let sp=0,tx=q.x,tz=q.z,face=null;const S=q.state;
    if(S==='walk'||S==='run'){const a=q.to;if(!a){q.go(null);if(!q.to&&!q.mine){q.gone=1;return;}}else{sp=S==='run'?(q.L.old?2.7:3.9)+q.pace*.3:q.pace;const f=q.from;let ox=0,oz=0;if(f){const l=hypot(a.x-f.x,a.z-f.z)||1,k=q.lane*min(a.hw,f.hw);ox=-(a.z-f.z)/l*k;oz=(a.x-f.x)/l*k;}tx=a.x+ox;tz=a.z+oz;
        const ahead=f?((q.x-a.x)*(a.x-f.x)+(q.z-a.z)*(a.z-f.z))/(hypot(a.x-f.x,a.z-f.z)||1):-9,d=hypot(tx-q.x,tz-q.z);if(d<.55||ahead>-.35&&d<1.6){q.next();}else if(q.hold&&f){if(this.traffic(q,a,cars)){sp=0;face=atan2(-(a.x-q.x),-(a.z-q.z));}else q.hold=0;}}}
    else if(S==='toSeat'){tx=q.sx;tz=q.sz;sp=q.pace*.8;const d=hypot(tx-q.x,tz-q.z);if(d<.35){sp=min(sp,d*2.5+.15);face=q.sy;if(d<.09&&abs(wrap(q.yaw-q.sy))<.2){q.state='sit';q.x=q.sx;q.z=q.sz;}}if(T>q.till){q.leave();q.state='walk';q.go(null);}}
    else if(S==='sit'){face=q.sy;if(T>q.till){q.leave();q.state='walk';q.cool=R(20,60);q.go(null);}}
    else if(S==='chat'){const m=q.mate;if(!m||m.gone||m.state!=='chat'||T>q.till){q.leave();q.state='walk';}else{const d=hypot(m.x-q.x,m.z-q.z);face=atan2(-(m.x-q.x),-(m.z-q.z));if(d>1.25){tx=m.x;tz=m.z;sp=.8;}q.anim.talk=q.speak&&sin(T*.55+q.id)*(q.id<m.id?1:-1)>-.1?1:0;}}
    else if(S==='greet'){face=q.face;if(!(q.greet>0))q.state=q.still?'stand':'walk';}
    else if(S==='rise'){const f=q.from_;f.t+=dt*.62;if(f.t>=1){q.from_=null;q.state=q.fear>0?'run':'walk';}}
    if(q.dodge>0){q.dodge-=dt;sp=3.4;tx=q.x+q.dx*3;tz=q.z+q.dz*3;face=q.yaw;}
    if(q.greet>0)q.greet-=dt;
    // steer: towards the goal, round people and posts
    let wx=0,wz=0;const gd=hypot(tx-q.x,tz-q.z);if(sp>0&&gd>.02){wx=(tx-q.x)/gd;wz=(tz-q.z)/gd;}
    if(!far||(this.tick+q.id)%3===0){let ax=0,az=0,slow=1;if(sp>0){for(const o of this.list){if(o===q||o.gone)continue;const ex=o.x-q.x,ez=o.z-q.z,d=ex*ex+ez*ez;if(d>5.5||d<1e-6||o===q.mate)continue;const l=sqrt(d),fr=(ex*wx+ez*wz)/l;if(fr<.1)continue;const sd=(ex*wz-ez*wx)>=0?1:-1,k=(1-l/2.4)*(o.rag?1.2:.9)*fr;/* pass on the side they are not on */ax+=-wz*sd*k;az+=wx*sd*k;if(l<.75&&fr>.8&&!o.v)slow=.6;}
        {const ex=P.x-q.x,ez=P.z-q.z,l=hypot(ex,ez);if(!W.drive&&l<2.2&&l>.01){const fr=(ex*wx+ez*wz)/l;if(fr>.1){const sd=(ex*wz-ez*wx)>=0?1:-1,k=(1-l/2.2)*1.3*fr;ax+=-wz*sd*k;az+=wx*sd*k;}}}
        for(let a=floor((q.x-2)/CELL);a<=floor((q.x+2)/CELL);a++)for(let b=floor((q.z-2)/CELL);b<=floor((q.z+2)/CELL);b++)for(const o of this.obst.get(a*4096+b)||NO){const ex=o.x-q.x,ez=o.z-q.z,d=ex*ex+ez*ez;if(d>(o.r+1.5)**2||d<1e-6)continue;if(q.seat&&q.state==='toSeat'&&hypot(o.x-q.seat.x,o.z-q.seat.z)<.8)continue;const l=sqrt(d),fr=ex*wx+ez*wz;if(fr<0)continue;const lat=ex*wz-ez*wx,m=o.r+.34-abs(lat);if(m<=0)continue;const sd=lat>=0?1:-1,k=min(1.4,m*2.2)*(1-cl((l-o.r)/1.5))*1.4;ax+=-wz*sd*k;az+=wx*sd*k;}
      }q.ax=ax;q.az=az;q.slow=slow;}
    let ux=wx+(q.ax||0),uz=wz+(q.az||0);const ul=hypot(ux,uz);if(sp>0&&ul>.01){ux*=sp*(q.slow||1)/ul;uz*=sp*(q.slow||1)/ul;}else ux=uz=0;
    const ak=1-exp(-(S==='run'||q.dodge>0?7:4.5)*dt);q.vx+=(ux-q.vx)*ak;q.vz+=(uz-q.vz)*ak;let nx=q.x+q.vx*dt,nz=q.z+q.vz*dt;
    // never into a wall, a post, a person or the player
    if(S!=='sit'){
      if(!far){const sit=q.seat&&S==='toSeat';for(let a=floor((nx-1.6)/CELL);a<=floor((nx+1.6)/CELL);a++)for(let b=floor((nz-1.6)/CELL);b<=floor((nz+1.6)/CELL);b++)for(const o of this.obst.get(a*4096+b)||NO){const ex=nx-o.x,ez=nz-o.z,m=o.r+.2,d=ex*ex+ez*ez;if(d>=m*m||d<1e-8||sit&&hypot(o.x-q.seat.x,o.z-q.seat.z)<.8)continue;const l=sqrt(d);nx=o.x+ex/l*m;nz=o.z+ez/l*m;}
        for(let k=0;k<i;k++){const o=this.list[k];if(o.rag||o.state==='sit')continue;const ex=nx-o.x,ez=nz-o.z,d=ex*ex+ez*ez;if(d>.2||d<1e-8)continue;const l=sqrt(d),m=(.447-l)*.5;nx+=ex/l*m;nz+=ez/l*m;if(!lotAt(o.x-ex/l*m,o.z-ez/l*m,.2)){o.x-=ex/l*m;o.z-=ez/l*m;}}
        if(!W.drive&&dp<1.2&&abs(P.y-q.y)<1.6){const ex=nx-P.x,ez=nz-P.z,l=hypot(ex,ez);if(l<.52&&l>1e-4){nx=P.x+ex/l*.52;nz=P.z+ez/l*.52;if(T-(q.rt||0)>1.2){q.rt=T;W.sfx.play('rustle',{p:q.pos,v:.5});}}}}
      if(lotAt(nx,nz,.16)&&!lotAt(q.x,q.z,.16)){const xo=!lotAt(nx,q.z,.16),zo=!lotAt(q.x,nz,.16);if(xo)nz=q.z;else if(zo)nx=q.x;else{nx=q.x;nz=q.z;}}
      if(!Number.isFinite(nx+nz)){nx=q.px;nz=q.pz;q.vx=q.vz=0;}
    }else{nx=q.x;nz=q.z;q.vx=q.vz=0;}
    const mvx=(nx-q.x)/dt,mvz=(nz-q.z)/dt,real=hypot(mvx,mvz);q.x=nx;q.z=nz;
    // the body turns the way it goes
    const gy=face??(real>.25?atan2(-mvx,-mvz):q.yaw),dy=wrap(gy-q.yaw),tr=cl(dy*7,-(S==='run'?7:3.6),S==='run'?7:3.6);q.yaw=wrap(q.yaw+(abs(tr*dt)>abs(dy)?dy:tr*dt));const fwd=-(mvx*sin(q.yaw)+mvz*cos(q.yaw));q.v+=(max(0,min(real,fwd+.05))-q.v)*(1-exp(-14*dt));
    // not getting anywhere?
    if(sp>.3){q.wt+=dt;if(q.wt>1.5){const m=hypot(q.x-q.px,q.z-q.pz);q.stuck=m<.35?q.stuck+1:0;q.wt=0;q.px=q.x;q.pz=q.z;if(q.stuck){q.lane=R(-1,1);if(q.stuck===1&&q.from)[q.from,q.to]=[q.to,q.from];else if(q.stuck>=2){if(q.seat)q.leave();q.state=q.fear>0?'run':'walk';q.go(null);if(q.stuck>4&&!q.mine&&!this.seen(q.x,q.z,W.cam.position))q.gone=1;}}}}else{q.wt=0;q.px=q.x;q.pz=q.z;}
    this.cars_(q,cars,dt);if(q.rag||q.gone)return;this.thrown(q,dp);if(q.rag)return;
    // feet on the ground: the eye does not notice a height that is 50 ms old
    if(!far||(this.tick+q.id)%4===0)q.fy=this.floor(q.x,q.z);q.y+=((q.fy??q.y)-q.y)*(1-exp(-14*dt));if(q.y0!=null&&q.mine&&q.still)q.y=q.y0;q.pos.set(q.x,q.y,q.z);
    this.show_(q,dt,P,dp,dy);
  }
  show_(q,dt,P,dp,dy){const W=this.W,C=W.cam.position,dc=hypot(q.x-C.x,q.z-C.z),vis=dc<4||((q.x-C.x)*W.fx_+(q.z-C.z)*W.fz_)/dc>cos(min(3,W.hf/2+.2));q.vis=vis;const every=vis?dc<28?1:dc<50?2:3:dc<16?2:12;q.dt=(q.dt||0)+dt;if((this.tick+q.id)%every)return;const D=q.dt;q.dt=0;
    // look at whoever greets, at the danger, at the player who comes close, or about
    const o=q.anim;let ly=0,lp=0;const at=(x,z,y=1.6)=>{ly=wrap(atan2(-(x-q.x),-(z-q.z))-q.yaw);lp=atan2(y+(0)-1.6,1);};if(q.greet>0||dp<4.2&&!W.drive&&q.state!=='run'){at(P.x,P.z);if(abs(ly)>1.75)ly=0;lp=cl(((W.player.p.y||0)-q.y)*.4,-.4,.4);}else if(q.state==='chat'&&q.mate)at(q.mate.x,q.mate.z);else{q.gz=(q.gz||0)-D;if(q.gz<0){q.gz=R(1.2,5);q.gy=random()<.45?R(-.8,.8):0;q.gp=R(-.12,.06);}ly=q.gy||0;lp=q.gp||0;}
    q.look[0]=ly;q.look[1]=lp;o.x=q.x;o.y=q.y;o.z=q.z;o.yaw=q.yaw;o.v=q.v;o.turn=dy;o.sit=q.state==='sit'?1:0;o.wave=q.greet>.5&&q.state!=='chat'?1:0;o.fear=q.fear>0?1:0;if(q.state!=='chat')o.talk=0;o.ground=dc<18?q.gf||(q.gf=(a,b)=>this.floor(a,b)):null;
    q.pose.animate(D,o);
    if(q.from_){const f=q.from_,k=f.t*f.t*(3-2*f.t);for(let i=0;i<NB;i++){q.pose.P[i].lerpVectors(f.P[i],q.pose.P[i],k);q0.copy(q.pose.R[i]);q.pose.R[i].copy(f.R[i]).slerp(q0,k);}this.join(q);}
    if(vis||dc<20)q.pose.write(this.crowd.d,q.slot,q.s);
    if(dc<16){q.blinkT-=D;if(q.blinkT<-.13)q.blinkT=R(1.5,5);this.crowd.blink(q.slot,q.blinkT<0?1:0);if(q.pose.step&&q.v>.35)W.sfxRaw.step?.(this.under(q.x,q.z),{p:[q.x,q.y,q.z],run:q.v>2.4,self:false});}}
  // keep the parts joined while one pose melts into another
  join(q){const P=q.pose,s=q.s;for(let i=1;i<NB;i++){const a=JOINT[i],b=JOINT[PARENT[i]];P.P[i].set((a[0]-b[0])*s,(a[1]-b[1])*s,(a[2]-b[2])*s).applyQuaternion(P.R[PARENT[i]]).add(P.P[PARENT[i]]);}}
  under(x,z){return this.W.ter.surface?.(x,z,this.W.snow)||'concrete';}
  sink(q){const d=this.crowd.d,k=1-cl(q.fade),w=q.slot*TW*4;for(let i=0;i<NB;i++)for(let j=0;j<3;j++)for(let c=0;c<3;c++)d[w+(i*3+j)*4+c]*=1;for(let i=0;i<NB;i++)d[w+(i*3+1)*4+3]-=(1-k)*.55;}
  mind(q,P,dp,cars){const W=this.W,T=W.t;q.cool-=.2;
    // a fast car coming this way: jump aside, then run
    for(const c of cars){if(c.s<2.2)continue;const ex=q.x-c.x,ez=q.z-c.z,d=hypot(ex,ez);if(d>c.s*1.8+4)continue;const ux=c.vx/c.s,uz=c.vz/c.s,al=ex*ux+ez*uz,la=ex*uz-ez*ux;if(al<-c.l||al>c.s*1.5+c.l||abs(la)>c.w+1.1)continue;const sd=la>=0?1:-1;let gx=uz*sd,gz=-ux*sd;if(lotAt(q.x+gx*1.1,q.z+gz*1.1,.2)&&!lotAt(q.x-gx*1.6,q.z-gz*1.6,.2)&&abs(la)<c.w){gx=-gx;gz=-gz;}if(q.state==='sit'&&c.s<5)continue;if(q.state==='sit'||q.state==='chat'){q.leave();q.state='walk';}q.dodge=.55;q.dx=gx;q.dz=gz;if(c.s>8)q.scare({x:c.x,z:c.z},R(3,6));}
    if(q.state==='walk'&&!q.still&&q.cool<0&&!q.cross&&q.from&&!q.from.lot){q.cool=R(4,9);const near=roadE(q.x,q.z)>.4;
      if(near&&random()<.3&&this.seat(q,5))return;
      if(near)for(const o of this.list)if(o!==q&&o.state==='walk'&&!o.still&&!o.cross&&!o.mate&&o.cool<3&&hypot(o.x-q.x,o.z-q.z)<3.2&&random()<.5){q.mate=o;o.mate=q;q.state=o.state='chat';q.speak=o.speak=1;q.till=o.till=T+R(10,30);return;}}
    if(q.state==='walk'&&q.to?.door!=null&&hypot(q.to.x-q.x,q.to.z-q.z)<1.2&&!q.mine&&dp>14&&!this.seen(q.x,q.z,W.cam.position))q.gone=1; // went in
    if(dp<2.6&&!W.drive&&q.state==='walk'&&!(q.greet>0)&&T-(q.gt||-99)>50&&random()<.05){q.gt=T;q.greet=1.7;} // a wave in passing
  }
  traffic(q,a,cars){for(const c of cars){if(c.s<1.5)continue;const mx=(q.x+a.x)/2-c.x,mz=(q.z+a.z)/2-c.z,d=hypot(mx,mz);if(d<5+c.s*2.8&&(mx*c.vx+mz*c.vz)>0)return true;}return false;}
  cars_(q,cars,dt){for(const c of cars){const ex=q.x-c.x,ez=q.z-c.z;if(ex*ex+ez*ez>16||abs(c.v.pos.y-q.y)>1.6)continue;const lx=ex*c.c-ez*c.n,lz=ex*c.n+ez*c.c,ox=c.w+.24-abs(lx),oz=c.l+.22-abs(lz);if(ox<=0||oz<=0)continue;
      if(c.s>2.6){const e=c.s*c.s*.9,d=a3.set(c.vx/c.s,0,c.vz/c.s).clone();q.hp-=max(0,e-9);this.W.sfx.impact('fabric',.9,{p:q.pos});q.fall({x:c.vx*.85+d.x*.6,y:1+min(4,c.s*.22),z:c.vz*.85+d.z*.6},c.s>5?THL:CHEST);this.voice(q,'voice_ouch',.9);if(q.hp>0)q.scare({x:c.x,z:c.z},12);this.alarm(q.pos,22,q);return;}
      if(ox<oz){const s=lx>=0?ox:-ox;q.x+=s*c.c;q.z-=s*c.n;}else{const s=lz>=0?oz:-oz;q.x+=s*c.n;q.z+=s*c.c;}}}
  // loose things that fly into someone
  thrown(q,dp){if((this.tick+q.id)%2||dp>45)return;for(const d of this.W.des.live){if(!d.body||d.age<.03||d.hitP===q.id)continue;const t=d.body.translation(),r=.28+min(.5,(d.size||.2)*.4);if(abs(t.x-q.x)>r||abs(t.z-q.z)>r||t.y<q.y-.1||t.y>q.y+1.8)continue;const v=d.body.linvel(),s=hypot(v.x,v.y,v.z);if(s<2.6)continue;d.hitP=q.id;const m=min(60,d.mass||1);q.hurt(min(120,m*s*.55),new V3(t.x,t.y,t.z),new V3(v.x/s,v.y/s,v.z/s),t.y-q.y>1.45?HEAD:t.y-q.y>.9?CHEST:THL,{fall:m*s>70});d.body.setLinvel({x:v.x*.4,y:v.y*.6,z:v.z*.4},true);if(q.rag)return;}}
  // ---- every picture
  draw(){const W=this.W,n=this.near,f=this.far,s=this.sh,C=W.cam.position,NR=W.q.low?0:15;n.length=f.length=s.length=0;let mv=0;for(const q of this.list){if(q.slot<0)continue;const dx=q.x-C.x,dz=q.z-C.z,d=hypot(dx,dz);if(d<(W.q.low?22:46))s.push(q.slot);if(d<17&&(!q.rag||q.rag.b))mv=2;else if(d<30&&!mv&&q.v>.1)mv=1;if(d>120||d>4&&(dx*W.fx_+dz*W.fz_)/d<cos(min(3,W.hf/2+1.6/d)))continue;(d<NR?n:f).push(q.slot);}this.moving=mv;this.crowd.show(n,f,s);}
  stats(){const o={};for(const p of this.list)o[p.state]=(o[p.state]||0)+1;return{n:this.list.length,want:this.want(),near:this.near.length,far:this.far.length,...o};}
}
// A single person for other modules: makePerson(W,x,z,{sex,yaw,still,top,...})
export const makePerson=(W,x,z,o)=>W.people.spawn(x,z,o);
const NO=[],W_t=M=>M.W.t;
if(globalThis.__TEST)globalThis.GAMEQ={lotAt,roadE,JOINT,PARENT};
