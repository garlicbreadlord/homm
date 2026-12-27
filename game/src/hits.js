// What a blow does to somebody: how hard each weapon pushes, what gives way, and the fall itself (bodies joined at the joints,
// with muscles that let go, limits to every joint, and the motion the person already had). Methods of Person in people.js.
import * as THREE from 'three';
import {RAPIER,G} from './physics.js';
import {JOINT,PART,PARENT,NB,HIPS,CHEST,HEAD,UAL,UAR,FAL,FAR,HAL,HAR,THL,THR,SHL,SHR,FTL,FTR} from './body.js';
const {sin,cos,min,max,PI,hypot,atan2,random,abs,acos}=Math,V3=THREE.Vector3,Q=THREE.Quaternion,cl=(v,a=0,b=1)=>min(b,max(a,v)),R=(a,b)=>a+random()*(b-a),pick=a=>a[Math.floor(random()*a.length)];
// The push in N s (stronger than real, as in films) and how much it bleeds. Unknown weapons: by their damage
export const FORCE={pistol:26,revolver:58,smg:19,rifle:125,sniper:200,shotgun:29,hammer:285,axe:150,crowbar:105,flashlight:38,saber:120,sword:120,greatsword:240,katana:95,rapier:40,star:26,wand:30,ray:14,plasma:32,rail:240,tesla:12,sofa:220,gravity:150,fist:42,heavy:98,thrown:90};
const BLEED={saber:.1,sword:1.1,greatsword:1.5,katana:1.35,rapier:.9,star:.6,wand:0,frost:0,gust:0,fire:0,ray:0,plasma:.05,rail:.9,tesla:0,sky:0,sofa:.2,gravity:.2,hammer:.55,crowbar:.4,flashlight:.12,fist:.05,heavy:.12,thrown:.25,axe:1.25,shotgun:.42,rifle:1.3,sniper:1.6,revolver:1.1,smg:.7},BLUNT=/hammer|crowbar|flashlight|fist|heavy|thrown/;
// the shin reaches down to the sole, or shoes sink into the road when the knees give way
const SHAPE=[[HIPS,-1,'cap',.05,.115,[0,0,0],10],[CHEST,HIPS,'cap',.09,.125,[0,.15,.004],23],[HEAD,CHEST,'ball',0,.098,[0,.17,-.02],5],[UAL,CHEST,'cap',.10,.045,[0,-.135,0],2.2],[UAR,CHEST,'cap',.10,.045,[0,-.135,0],2.2],[FAL,UAL,'cap',.14,.038,[0,-.19,-.005],1.8],[FAR,UAR,'cap',.14,.038,[0,-.19,-.005],1.8],[THL,HIPS,'cap',.15,.068,[0,-.21,0],8],[THR,HIPS,'cap',.15,.068,[0,-.21,0],8],[SHL,THL,'cap',.186,.048,[0,-.246,.004],4.4],[SHR,THR,'cap',.186,.048,[0,-.246,.004],4.4]];
// how far joints turn: middle of the range (about x), its width, and how far they twist about the bone
const LIMIT={[CHEST]:[-.12,.3,.22],[HEAD]:[0,.42,.5],[UAL]:[.6,1.15,.6],[UAR]:[.6,1.15,.6],[THL]:[.45,.68,.25],[THR]:[.45,.68,.25]};
// a dead weight, not a doll: flesh and tendons always hold back a little (HOLD), however limp
const HOLD=.24,CALM=3.4;
const NEAR={[HAL]:FAL,[HAR]:FAR,[FTL]:SHL,[FTR]:SHR},A=new Q(),B=new Q(),C=new Q(),D=new Q(),a=new V3(),b=new V3(),c=new V3(),d=new V3(),X1=new V3(1,0,0);
const turnV=(q,o)=>{if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);const an=2*acos(min(1,q.w)),l=hypot(q.x,q.y,q.z);return l<1e-6?o.set(0,0,0):o.set(q.x,q.y,q.z).multiplyScalar(an/l);}; // a turn as axis times angle

export const HitMethods={
  // dmg as for pieces of a wall: pistol 26, rifle 95, fist about 8. o: {kind: weapon, dist: metres it flew, force: N s if known}
  hurt(dmg,point,dir,part=CHEST,o={}){if(this.gone||this.toad)return;const M=this.M,W=M.W;if(this.ice)W.magic.crack(this);const p=point||this.pos;if(this.net){W.net?.hit(this,dmg);W.fx.p(p,{x:0,y:.5,z:0},{size:.05,grow:1,life:.25,col:[.3,.02,.02],a:.6});return;}if(typeof part==='string')part=PART.indexOf(part);const kind=o.kind||(o.fall?'thrown':dmg>=80?'rifle':dmg<12?'fist':'pistol'),blunt=BLUNT.test(kind),k=part===HEAD?blunt?1.7:2.6:part===CHEST||part===HIPS?1:.5,was=this.hp;
    const near=kind==='shotgun'?cl(1.3-(o.dist||0)/17,.12,1):1,J=(o.force??FORCE[kind]??cl(dmg*1.1,8,260))*near/(this.big>1?this.big:1),v=dir?new V3().copy(dir).normalize():new V3(0,0,1);this.hp-=dmg*k*(kind==='shotgun'?.45+.55*near:1);if(!o.fall&&(o.kind===W.item?.id||o.kind==='fist'||o.kind==='heavy'))W.favors?.wrong(this,this.hp<=0);if(this.hp<=0&&was>0){this.died=W.t;W.craft?.person(this);}
    // skin and cloth
    let bl=(BLEED[kind]??cl(dmg/30,.05,1.3))*(o.bleed??1);if(blunt&&part!==HEAD)bl*=.3;if(point){if(kind==='fist'||kind==='heavy')W.sfx.play(kind==='heavy'?'punch_heavy':'punch_light',{p:point});else W.sfx.play(blunt?'flesh_thud':'flesh_hit',{p:point,v:cl(.35+dmg*.01,.35,1)});if(kind!=='shotgun'||!this.blow)W.fx.dust(point,2,.08,[.6,.56,.5],.4);
      if(bl>.04){W.blood?.spray(point,v,bl*(blunt?.8:1),{wide:blunt?.6:kind==='shotgun'?.3:.26,skip:this,back:blunt?.45:.22});if(blunt||kind==='axe'){W.blood?.stain(kind==='heavy'?'hands':kind==='fist'?'hands':kind,bl*(kind==='axe'?.7:.8)+.05);}}
      if(o.mark!==0&&(bl>.1||part===HEAD&&bl>.04))this.wound(part,point,blunt||kind==='axe'?-1:dmg>60?.0055:.0042,cl(.03+bl*.062,.02,.13)*(part===HEAD?.55:part>=UAL&&part<=HAR||part>=SHL?.75:1),bl);}
    this.bleed=min(3,(this.bleed||0)+(blunt?bl*.4:bl));
    if(this.rag){if(!this.rag.b){if(J<14)return;this.thaw();}this.push(part,v,J,point);if(was>0&&this.hp<=0)this.rag.tone=min(this.rag.tone,.25);return;}
    // several pellets in one moment are one blow, felt at the next step
    const Bw=this.blow||(this.blow={J:0,x:0,y:0,z:0,dmg:0,best:-1,part,point:null,kind,sharp:0,was,from:o.from,fall:0});Bw.J+=J;Bw.x+=v.x*J;Bw.y+=v.y*J;Bw.z+=v.z*J;Bw.dmg+=dmg;Bw.fall|=o.fall?1:0;if(!blunt)Bw.sharp=1;if(dmg*k>Bw.best){Bw.best=dmg*k;Bw.part=part;Bw.point=point?new V3().copy(point):null;Bw.kind=kind;}
    if(part>=THL&&!blunt)Bw.leg=part%2?1:2;if(part>=UAL&&part<=HAR&&!blunt)Bw.arm=part%2?1:2;}, // left parts have odd numbers
  // a hole or cut with blood that spreads round it. r<0: no hole. big: how wide the stain gets
  wound(part,point,r,big,bl){const M=this.M,m=part===HAL||part===HAR?part-2:part===FTL||part===FTR?part-2:part,k=M.crowd.mark(this.slot,m,point,this.pose.P,this.pose.R,this.s,this.L,r<0?-1:r);if(k<0)return;(this.cuts||(this.cuts=[]))[k]={k,R:big*2,t:0,bl,up:part===HEAD?.5:1,part:m};this.at={part:m,p:new V3().copy(point).sub(this.pose.P[m]).applyQuaternion(A.copy(this.pose.R[m]).invert())};this.stains(1);},
  // spread, run down, dry: ten times a second at most, and no longer once dry
  stains(now){const L=this.cuts;if(!L)return;const on=this.M.W.blood?.on!==false,up=!this.rag;for(const w of L){if(!w||w.done&&!now)continue;const wet=1-cl((w.t-45)/170),s=w.R*w.up*(.34+.66*(1-Math.exp(-w.t/11)));w.run=up?min(1,(w.run||0)+.006*w.bl):w.run||0;this.M.crowd.stain(this.slot,w.k,on?s:0,wet,w.run);if(w.t>230)w.done=1;}},
  // ---- what the blow of this moment does
  react(){const B0=this.blow;this.blow=null;if(this.rag||this.gone)return;const M=this.M,W=M.W,J=B0.J,l=hypot(B0.x,B0.y,B0.z)||1,v=new V3(B0.x/l,B0.y/l,B0.z/l),{part,kind}=B0,head=part===HEAD,leg=part>=THL&&part!==HIPS,P=this.pose,lost=B0.was-this.hp;
    if(B0.leg){this.limp=cl((this.limp||0)+(J>50?1:.75),0,1);this.limpL=B0.leg===1;this.legs=(this.legs||0)|B0.leg;}if(B0.arm)(this.arm=this.arm||[0,0])[B0.arm-1]=1;
    // swung tools come from the right
    if(kind==='hammer'||kind==='axe'||kind==='heavy'){const y=W.player.yaw,k=kind==='hammer'?.95:kind==='axe'?.4:.3;v.x-=cos(y)*k;v.z+=sin(y)*k;v.y=min(v.y,.1);v.normalize();}
    const blunt=BLUNT.test(kind),down=this.hp<=0||B0.fall||J>=140||B0.dmg>=60&&J>60||leg&&(B0.sharp&&(random()<.4||this.legs===3)||J>80)||head&&(kind==='heavy'?random()<.6:kind==='fist'?random()<.09:J>70)||kind==='crowbar'&&random()<.5||kind==='heavy'&&random()<.14||this.hp<16&&random()<.7;
    if(this.hp>0)M.voice(this,lost>18||down?'voice_pain':'voice_ouch',1);else if(!head||random()<.3)M.voice(this,'voice_groan',.8);
    if(down){const s=min(2.1,J/125),up=J>200?.3:J>120?.15:0;this.fall({x:v.x*s*.75,y:up,z:v.z*s*.75},part,B0.point,0,{push:J*.24,dir:v,spin:kind==='hammer'?-.8:0,tone:this.hp<=0?head?.4:.75:1});if(this.hp>0)this.scare(B0.from||W.player.p,14,1);}
    else{ // stay on the feet: bend away, step back, the arm drops
      const cy=cos(this.yaw),sy=sin(this.yaw),lx=v.x*cy-v.z*sy,lz=v.x*sy+v.z*cy,f=cl(.16+J/150,.2,.75),hi=leg?-.45:1;P.fx+=lz*f*hi*(head?.45:1);P.fz+=-lx*f*hi*(head?.45:1);P.fr+=(B0.arm?B0.arm===1?1:-1:(part%2?1:-1)*.35)*lz*f*(B0.arm?1:.5);
      if(head){P.hx+=lz*f*1.7;P.hz+=-lx*f*1.6;P.hr+=(random()<.5?-1:1)*f*1.1;}const s=min(2.6,J/44);this.vx+=v.x*s;this.vz+=v.z*s;this.stag=cl(.28+J/190,.3,.85);
      if(leg)P.dipV+=1.6+J/60;else P.dipV+=J/160;if(lost>1&&!blunt&&!(this.bandage>0))this.hold=R(5,14);if(lost<9&&random()<.5)M.say(this,pick(M.angry));this.scare(B0.from||W.player.p,R(9,15),1);}
    M.alarm(B0.point||this.pos,B0.sharp?26:18,this);},

  // ---- falling: every part becomes a body, joined at the joints, and keeps the motion it had
  // vel: m/s for the whole; o.at(i,p,out): m/s to add for one part; o.push N s at part and point; tone: how much the muscles still hold
  fall(vel={x:0,y:0,z:0},part,point,kick=0,o={}){if(this.rag||this.toad)return;const M=this.M,P=this.pose;if(this.ice)M.W.magic.crack(this);this.leave();if(!this.fighter?.up)this.y=min(this.y,M.floor(this.x,this.z)+.6);if(this.slot<0)return;
    const P0=P.P.map(p=>p.clone()),R0=P.R.map(q=>q.clone()),n=this.anim,h=1/60;let mo=null;if(!this.from_&&this.state!=='crawl'){Object.assign(n,{x:this.x+this.vx*h,z:this.z+this.vz*h,y:this.y,yaw:this.yaw,v:this.v});P.animate(h,n);let j=0;for(let i=0;i<NB;i++)j=max(j,P.P[i].distanceTo(P0[i]));if(j<.12)mo=[P0,R0];else{P.P.forEach((p,i)=>p.copy(P0[i]));P.R.forEach((q,i)=>q.copy(R0[i]));}}
    this.state='down';P.sit=0;this.from_=null;this.build(vel,mo,o);if(part!=null&&(o.push||kick))this.push(part,o.dir||a.set(vel.x,vel.y,vel.z).normalize().clone(),o.push||kick*20,point);},
  build(vel,mo,o={}){const M=this.M,W=M.W,w=W.phys.w,S=this.s,P=this.pose;M.room(this);W.phys.ground?.([{x:this.x,z:this.z}],1);W.hot.push({x:this.x,y:this.y,z:this.z,r:3.5*max(1,(this.big||1)*.8),till:W.t+8});const G0=this.rag={b:[],j:[],T:[],t:0,still:0,tone:o.tone??.6,y0:this.y};
    // the lowest point starts above the floor, or the first step would throw it up
    let low=1e9;for(const[i,,kind,hh,r,off]of SHAPE){if(i!==SHL&&i!==SHR&&i!==HIPS&&i!==CHEST&&i!==HEAD)continue;for(const e of[-1,1]){a.set(off[0],off[1]+(kind==='ball'||i===HIPS?0:e*hh),off[2]).multiplyScalar(S).applyQuaternion(P.R[i]).add(P.P[i]);low=min(low,a.y-r*S-M.floor(a.x,a.z));}}const lift=low<0&&low>-.5?-low+.004:.004;
    for(const[i,pa,kind,hh,r,off,mass]of SHAPE){const q=P.R[i],p=P.P[i],B1=w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x,p.y+lift,p.z).setRotation({x:q.x,y:q.y,z:q.z,w:q.w}).setLinearDamping(.1).setAngularDamping(CALM).setCcdEnabled(true).setAdditionalSolverIterations(4));
      const K=(kind==='ball'?RAPIER.ColliderDesc.ball(r*S):RAPIER.ColliderDesc.capsule(hh*S,r*S)).setTranslation(off[0]*S,off[1]*S,off[2]*S).setMass(mass).setFriction(i<=CHEST?.8:.95).setRestitution(.02).setCollisionGroups(((G.DEBRIS<<16)|(G.STATIC|G.CAR|G.DOOR|G.LOW))>>>0);if(i===HIPS)K.setRotation(A.setFromAxisAngle(a.set(0,0,1),PI/2).clone());
      const cd=w.createCollider(K,B1);W.phys.map.set(cd.handle,this.ent(i));G0.b[i]={b:B1,c:cd,i};
      // speed of its middle: what it had, what the blow gives, and its own turning
      b.set(vel.x,vel.y,vel.z);c.set(0,0,0);if(mo){a.subVectors(p,mo[0][i]).multiplyScalar(60);b.add(a);turnV(C.copy(q).multiply(D.copy(mo[1][i]).invert()),c).multiplyScalar(60);if(c.length()>5)c.setLength(5);}if(o.at)o.at(i,p,b);if(o.spin&&i<=HEAD)c.y+=o.spin;d.set(off[0]*S,off[1]*S,off[2]*S).applyQuaternion(q).cross(c).negate();b.add(d);if(b.length()>15)b.setLength(15);B1.setLinvel({x:b.x,y:b.y,z:b.z},true);B1.setAngvel({x:c.x,y:c.y,z:c.z},true);
      if(pa>=0){G0.T[i]=new Q().copy(P.R[pa]).invert().multiply(q);const pb=G0.b[pa].b,ja=JOINT[i],jp=JOINT[pa],an={x:(ja[0]-jp[0])*S,y:(ja[1]-jp[1])*S,z:(ja[2]-jp[2])*S},z={x:0,y:0,z:0};let jd;if(i===FAL||i===FAR||i===SHL||i===SHR){jd=RAPIER.JointData.revolute(an,z,{x:1,y:0,z:0});jd.limitsEnabled=true;jd.limits=i<HAL?[.02,2.1]:[-1.95,-.02];}else jd=RAPIER.JointData.spherical(an,z);const Jn=w.createImpulseJoint(jd,pb,B1,true);Jn.setContactsEnabled?.(false);G0.j.push([i,pa,Jn]);}}},
  // the body lies frozen; something moves it again
  thaw(){if(!this.rag||this.rag.b)return;const t=this.rag.t;this.build({x:0,y:0,z:0},null,{tone:.1});this.rag.old=t;this.rag.wrote=0;this.pooled=0;},
  // J N s at a part. A light part does not fly off with all of it: the rest goes to the trunk
  push(part,dir,J,point){const L=this.rag?.b,m=NEAR[part]??part,e=L?.[m]?.b;if(!e)return;const own=min(J,e.mass()*2.6),rest=J-own,at=point||e.translation(),up=J*.015;e.applyImpulseAtPoint({x:dir.x*own,y:dir.y*own+up*.4,z:dir.z*own},at,true);if(rest>0){const ch=L[CHEST].b,hp=L[HIPS].b,k=m>=THL||m===HIPS?.3:.7;ch.applyImpulse({x:dir.x*rest*k,y:dir.y*rest*k+up*k,z:dir.z*rest*k},true);hp.applyImpulse({x:dir.x*rest*(1-k),y:dir.y*rest*(1-k)+up*(1-k),z:dir.z*rest*(1-k)},true);}this.rag.still=0;this.soft(0);},
  soft(k){const B0=this.rag;if(!B0?.b||B0.sf===k)return;B0.sf=k;for(const e of B0.b)if(e){e.b.setAngularDamping(k?9:CALM);e.b.setLinearDamping(k?.9:.1);}}, // calm once it lies
  // one step: limits, muscles, then the pose follows
  stepRag(dt){const B0=this.rag,P=this.pose,M=this.M,W=M.W;B0.t+=dt;if(!B0.b)return;let sp=0;/* a joint pushes back at its end, but not for ever: with the arm under a body that lies, the push has nowhere to go and the arm would spin on the floor */const ease=B0.ease=B0.sf?max(.04,(B0.ease??1)-dt*.9):1,tone=B0.tone=max(HOLD,B0.tone-dt*(this.hp>0?.5:.95));
    for(const[i,pa]of B0.j){const L=LIMIT[i],pb=B0.b[pa].b,e=B0.b[i].b;const r0=pb.rotation(),r1=e.rotation();A.set(r0.x,r0.y,r0.z,r0.w);B.set(r1.x,r1.y,r1.z,r1.w);let wx=0,wy=0,wz=0;const wa=pb.angvel(),wb=e.angvel(),rx=wb.x-wa.x,ry=wb.y-wa.y,rz=wb.z-wa.z;
      if(tone>.03){turnV(C.copy(B).multiply(D.copy(A).multiply(B0.T[i]).invert()),c);const k=min(1,tone)*(i<=HEAD?1:.6),l=c.length();if(l>.9)c.multiplyScalar(.9/l);wx-=(c.x*3.2+rx*.34)*k;wy-=(c.y*3.2+ry*.34)*k;wz-=(c.z*3.2+rz*.34)*k;}
      if(L){D.copy(A).multiply(C.setFromAxisAngle(X1,L[0]));C.copy(D).invert().multiply(B);if(C.w<0)C.set(-C.x,-C.y,-C.z,-C.w);const tw=2*atan2(C.y,C.w),stop=(ax,ex,g)=>{const rel=rx*ax.x+ry*ax.y+rz*ax.z,k=(-min(7,ex*g)-max(0,rel)*.55)*ease;wx+=ax.x*k;wy+=ax.y*k;wz+=ax.z*k;};
        if(abs(tw)>L[2]){const s=tw>0?1:-1;a.set(0,s,0).applyQuaternion(B);stop(a,min(1.2,abs(tw)-L[2]),9);}const h=hypot(C.y,C.w)||1;/* swing without twist */C.multiply(D.set(0,-C.y/h,0,C.w/h));if(C.w<0)C.set(-C.x,-C.y,-C.z,-C.w);const an=2*acos(min(1,C.w));if(an>L[1]){const l=hypot(C.x,C.y,C.z)||1;a.set(C.x/l,C.y/l,C.z/l).applyQuaternion(D.copy(A).multiply(E1.setFromAxisAngle(X1,L[0])));stop(a,an-L[1],i===CHEST?18:12);}}
      if(wx||wy||wz){const ma=pb.mass(),mb=e.mass(),f=ma/(ma+mb),g=1-f;e.setAngvel({x:wb.x+wx*f,y:wb.y+wy*f,z:wb.z+wz*f},true);pb.setAngvel({x:wa.x-wx*g,y:wa.y-wy*g,z:wa.z-wz*g},true);}}
    for(const e of B0.b){if(!e)continue;const v=e.b.linvel(),l=hypot(v.x,v.y,v.z);if(l>16)e.b.setLinvel({x:v.x/l*16,y:v.y/l*16,z:v.z/l*16},true);const w=e.b.angvel(),m=hypot(w.x,w.y,w.z);if(m>8.5)e.b.setAngvel({x:w.x/m*8.5,y:w.y/m*8.5,z:w.z/m*8.5},true);sp=max(sp,l,m*.12);const t=e.b.translation(),r=e.b.rotation();P.P[e.i].set(t.x,t.y,t.z);P.R[e.i].set(r.x,r.y,r.z,r.w);}
    const h=B0.b[HIPS].b.translation(),cv=B0.b[CHEST].b.linvel().y;if((B0.vy||0)<-1.2&&cv-B0.vy>.9&&W.t-(B0.snd||0)>.4){B0.snd=W.t;W.sfx.play('body_fall',{p:this.pos,v:cl(-B0.vy*.22,.3,1)});if(this.bleed>.5&&-B0.vy>2)W.blood?.drip(P.P[CHEST].x,P.P[CHEST].y+.3,P.P[CHEST].z,.12);}B0.vy=cv;
    if(!Number.isFinite(h.x+h.y+h.z)||h.y<this.y-60){this.gone=1;return;}const fl=M.floor(h.x,h.z);if(h.y<fl-.6)for(const e of B0.b)if(e){const t=e.b.translation();e.b.setTranslation({x:t.x,y:t.y+fl+.25-h.y,z:t.z},true);}
    this.x=h.x;this.z=h.z;this.pos.set(h.x,h.y,h.z);this.hang();M.join(this);if(B0.t>.9&&sp<1.3)this.soft(1);else if(sp>2.4)this.soft(0);B0.still=sp<.24?B0.still+dt:0;
    if(B0.still>.6||B0.t>13&&sp<1.6){if(this.hp>0){if(B0.still>.6)this.lying(dt);}else this.freeze();}},
  // awake on the ground: get up, crawl away, or stay down holding the wound
  lying(dt){const T=this.M.W.t;if(!this.wake)this.wake=T+(this.hp>60?R(.2,1.1):R(1.2,3.2));if(T<this.wake)return;this.wake=0;const bad=this.legs===3||this.hp<34;if(!bad){this.rise();return;}this.tries=(this.tries||0)+1;if(this.hp>9&&(this.tries<3&&random()<.72)){this.crawl();return;}
    if(this.hp>22&&this.legs!==3){this.rise();return;}this.freeze();this.moan=T+R(1,3);},
  hang(){const P=this.pose,S=this.s;for(const[c1,p]of[[HAL,FAL],[HAR,FAR],[FTL,SHL],[FTR,SHR]]){const k=JOINT[c1],j=JOINT[p];P.P[c1].set((k[0]-j[0])*S,(k[1]-j[1])*S,(k[2]-j[2])*S).applyQuaternion(P.R[p]).add(P.P[p]);P.R[c1].copy(P.R[p]).multiply(A.setFromAxisAngle(X1,c1>=FTL?-.5:.25));}},
  freeze(){const B0=this.rag,W=this.M.W;if(!B0?.b)return;for(const[, ,j]of B0.j)W.phys.w.removeImpulseJoint(j,false);for(const e of B0.b)if(e){W.phys.map.delete(e.c.handle);W.phys.w.removeRigidBody(e.b);}B0.b=null;B0.j=[];B0.wrote=0;},
  melt(){this.freeze();const P=this.pose;this.from_={P:P.P.map(v=>v.clone()),R:P.R.map(q=>q.clone()),t:0};this.rag=null;const f=a.set(0,0,-1).applyQuaternion(P.R[HIPS]),u=b.set(0,1,0).applyQuaternion(P.R[HIPS]);if(hypot(f.x,f.z)<hypot(u.x,u.z)){f.copy(u);}this.yaw=atan2(-f.x,-f.z);this.y=this.M.floor(this.x,this.z);this.v=this.vx=this.vz=0;P.spd=0;this.go(null);},
  // hurt but alive: get back on the feet by way of a crouch
  rise(){this.melt();this.state='rise';this.pose.crouch=1;this.pooled=0;if(this.hp<50)this.hold=R(8,20);},
  crawl(){this.melt();this.state='crawl';this.till=this.M.W.t+R(6,13);const T=this.threat||this.M.W.player.p,u=b.set(0,1,0).applyQuaternion(this.pose.R[HIPS]);this.yaw=atan2(-u.x,-u.z);const y=atan2(this.x-T.x,this.z-T.z)+PI;this.cy=y;this.pooled=0;},
};
const E1=new Q();
