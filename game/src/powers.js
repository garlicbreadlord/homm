// One thing that each creature does and no other can. A power is a state of its own ('power'): it winds up where the player can
// see it, so that it can be dodged, and ends when it is done or when a blow makes the creature stagger.
//   start(c,P,X) once   go(c,dt,P,dp,X,t) every step, true when done   passive powers have only when() and start()
import * as THREE from 'three';
import {patch} from './shaders.js';
import {waterD} from './townapi.js';
import {lotAt} from './town.js';
const {random,min,max,hypot,abs,sin,cos,PI,atan2,exp}=Math,V3=THREE.Vector3,cl=(v,a=0,b=1)=>min(b,max(a,v)),R=(a,b)=>a+random()*(b-a),UP=new V3(0,1,0),wrap=a=>a-2*PI*Math.floor((a+PI)/(2*PI)),v1=new V3(),v2=new V3(),v3=new V3();
const chest=(M,P,o=v3)=>{const D=M.W.drive;return o.set(P.x,P.y+(D?.7:1.15),P.z);};
let G=null;
function kit(){if(G)return G;const mat=o=>patch(new THREE.MeshStandardMaterial(o),'plain'),rough=(g,k,s)=>{const P=g.attributes.position;for(let i=0;i<P.count;i++){v1.fromBufferAttribute(P,i);const n=1+k*(sin(v1.x*7.1*s+v1.y*3.7*s)*.5+sin(v1.y*9.3*s+v1.z*5.1*s)*.5);P.setXYZ(i,v1.x*n,v1.y*n,v1.z*n);}g.computeVertexNormals();return g;};
  const root=new THREE.ConeGeometry(.13,1,7,9);{const P=root.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i)+.5;P.setXYZ(i,P.getX(i)*(1+.25*sin(y*17+i))+.16*sin(y*3.1),y,P.getZ(i)*(1+.25*cos(y*13+i))+.10*sin(y*4.7));}root.computeVertexNormals();}
  const net=[];for(let k=0;k<9;k++){const a=k/9*2*PI;net.push([cos(a)*.03,sin(a)*.03,cos(a),sin(a)]);for(const r of[.3,.55,.8]){const b=a+2*PI/9;net.push([cos(a)*r,sin(a)*r,cos(b)*r*.96,sin(b)*r*.96]);}}
  const P=[];for(const[x,z,X,Z]of net){const l=hypot(X-x,Z-z)||1,nx=-(Z-z)/l*.011,nz=(X-x)/l*.011;P.push(x-nx,0,z-nz,X-nx,0,Z-nz,x+nx,0,z+nz, x+nx,0,z+nz,X-nx,0,Z-nz,X+nx,0,Z+nz);}
  const web=new THREE.BufferGeometry();web.setAttribute('position',new THREE.Float32BufferAttribute(P,3));web.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));
  return G={rock:rough(new THREE.IcosahedronGeometry(1,3),.16,.8),ball:new THREE.IcosahedronGeometry(1,2),tube:new THREE.CylinderGeometry(1,1,1,10,1,true).translate(0,.5,0),root,web,stone:mat({color:0x6d675d,roughness:.95}),silk:mat({color:0xdad8d0,roughness:.6,side:THREE.DoubleSide}),bark:mat({color:0x2e241b,roughness:.95}),meat:mat({color:0x8a3140,roughness:.25}),ray:mat({color:0,emissive:0x9a28ff,emissiveIntensity:3.2,roughness:1})};}
const POWERS={
  // ---- out of sight it is suddenly behind you
  stalker:{name:'it comes nearer whenever you look away'},
  walker:{name:'it steps through the dark when you look away',cd:[11,17],when:(c,P,dp,dy,T)=>dp>9&&dp<40&&c.st>1.2&&c.alert!=null&&!T.look(c)&&!c.M.W.drive,start(c,P){const M=c.M,W=M.W;for(let i=0;i<9;i++){const a=atan2(-W.fx_,-W.fz_)+R(-.5,.5)*(1+i*.2),d=R(3.4,5),x=P.x+sin(a)*d,z=P.z+cos(a)*d,y=M.floor(x,z);if(abs(y-P.y)>1.2||waterD(x,z)<0||!!lotAt(x,z,.2)!==!!lotAt(P.x,P.z,.2)||M.hit(P.x,P.y+1,P.z,sin(a),0,cos(a),d+.5))continue;
      smoke(W,c.pos,14);c.x=c.px=x;c.z=c.pz=z;c.y=c.py=y;c.yaw=c.pyaw=atan2(-(P.x-x),-(P.z-z));c.vx=c.vz=0;c.held=0;c.cd=max(c.cd,.7);c.set('idle');smoke(W,v1.set(x,y+1,z),14);W.sfx.play('whoosh',{p:v1.clone(),v:.6,rate:.6});c.say('idle',.7);return 1;}return 0;}},
  // ---- a long leap that knocks you over
  hound:{name:'it leaps at you: step aside',cd:[6,10],when:(c,P,dp,dy)=>dp>4.2&&dp<9&&abs(dy)<1.6&&c.sees&&!c.M.between(c,P),start(c){c.say('alert');c.play('idle',.1);},go(c,dt,P,dp,X,t){if(t<.42){c.stop(dt,12);c.face(P,dt,9);c.tilt=-.12;return;}if(!X.up){X.up=1;const T=.62,l=dp+.4;X.x=-sin(c.yaw)*l/T;X.z=-cos(c.yaw)*l/T;c.vy=14*T/2;c.y+=.05;c.air=1;c.play('run',.05,.55);c.say('attack');}
      c.vx=X.x;c.vz=X.z;if(!X.hit&&dp<1.25&&abs(P.y-c.y)<1.7){X.hit=1;c.hitPlayer(1.4,9);c.M.slow(.6,1.1);c.M.W.shake(.8,c.pos);}if(t>.6&&!c.air||t>1.7){c.vx*=.3;c.vz*=.3;c.cd=.9;return 1;}}},
  // ---- thins out and comes through the wall
  wraith:{name:'it comes through walls',cd:[7,11],when:(c,P,dp)=>dp<38&&!c.phase&&!(c.lit>c.M.W.t)&&!!c.M.between(c,P),start(c){c.phase=c.M.W.t+4.5;c.say('idle',.8);return 1;}},
  // ---- a tongue that pulls you in
  lurker:{name:'its tongue drags you in: hit it to be let go',cd:[7,12],when:(c,P,dp,dy)=>dp>4&&dp<11&&abs(dy)<3&&c.sees&&!c.M.between(c,P)&&!c.M.W.drive,start(c,P,X){X.o=add(c.M,kit().tube,kit().meat);X.b=add(c.M,kit().ball,kit().meat);if(c.sub){c.sub=0;}c.say('alert');c.play('idle',.1);},
    go(c,dt,P,dp,X,t){const M=c.M,W=M.W;c.stop(dt);c.face(P,dt,5);(c.B?.jaw||c.B?.head||c.g).getWorldPosition(v1);const to=chest(M,P,v2);if(t<.35)X.l=0;else if(!X.on){X.l=min(1,(X.l||0)+dt*4.5);if(X.l>=1){if(dp<11.5&&!M.between(c,P)&&!lucky(W,c)){X.on=t;M.strikePlayer(.03,v3.set(0,0,0),0,c);W.sfx.play('flesh_hit',{p:to.clone(),v:.9});}else return 1;}}
      else{const f=v3.subVectors(v1,to).setY(0).normalize(),k=95*dt;W.player.v.x+=f.x*k;W.player.v.z+=f.z*k;if(dp<c.K.reach*.8||t-X.on>1.6||dp>12){c.cd=0;return 1;}}
      line(X.o,v1,v3.lerpVectors(v1,to,X.l||0),.035+.015*sin(t*30));X.b.position.copy(v3);X.b.scale.setScalar(X.l?.08:NONE);}},
  // ---- a web that holds you
  weaver:{name:'it spits webs that hold you',cd:[6,10],when:(c,P,dp,dy)=>dp>5.5&&dp<20&&!c.climb&&!c.air&&c.sees&&!c.M.between(c,P)&&!c.M.W.drive,start(c){c.play('idle',.15);},go(c,dt,P,dp,X,t){c.stop(dt);c.face(P,dt,6);c.tilt=-.18*sin(min(1,t/.5)*PI);if(t>.42&&!X.shot){X.shot=1;(c.B?.jaw||c.g).getWorldPosition(v1);const p=throwTo(c.M,v1,P,17,9,'web',.13);p.w=c;c.say('attack',.7);c.M.W.sfx.play('swing_light',{p:v1.clone(),v:.8,rate:.7});}return t>.95;}},
  // ---- strikes the ground, and roots run at you
  warden:{name:'its roots run along the ground: jump or step aside',cd:[8,12],when:(c,P,dp,dy)=>dp>4.5&&dp<17&&abs(dy)<2&&c.sees,start(c,P,X){const h=c.L?.clips.attack.hit||.7;X.h=h/.8;c.play('attack',.15,.8);c.say('attack');},go(c,dt,P,dp,X,t){const M=c.M,W=M.W;c.stop(dt);if(t<X.h){c.face(P,dt,2.2);return;}
      if(!X.d){X.d=1.6;X.a=c.yaw;M.thud(c,1.4);W.shake(1,c.pos);W.sfx.play('break_dirt_l',{p:c.pos,v:1.2});}X.d+=12*dt;const x=c.x-sin(X.a)*X.d,z=c.z-cos(X.a)*X.d;if(X.d-(X.n||0)>.75){X.n=X.d;const y=M.floor(x,z);if(abs(y-(X.y??c.y))>1.3){return 1;}X.y=y;M.powers.roots(x,y,z,X.a);}
      if(!X.hit&&P.y-(X.y??c.y)<.55&&hypot(P.x-x,P.z-z)<1.25&&!W.drive){X.hit=1;c.hitPlayer(.75,3);W.player.v.y=5.4;W.player.gr=false;}return X.d>18;}},
  // ---- a scream that breaks the windows and takes your legs
  dragger:{name:'its scream weakens you: keep away or behind a wall',cd:[9,14],when:(c,P,dp)=>dp>3&&dp<13&&c.sees,start(c){c.play('idle',.1);},go(c,dt,P,dp,X,t){const M=c.M,W=M.W;c.stop(dt);c.face(P,dt,5);c.tilt=-.25*sin(cl(t/1.3)*PI);if(t>.45&&!X.on){X.on=1;c.say('alert',1.5);W.sfx.play('voice_scream_f',{p:c.pos.clone(),v:1,rate:.72});let n=0;W.phys.around(c.pos,9,e=>{if(n<7&&e.t==='piece'&&e.p?.g&&!e.dead){n++;X.g=(X.g||[]);X.g.push(e);}});W.shake(.8,c.pos);if(dp<13&&!M.between(c,P)&&!W.drive){M.slow(.62,2.4);M.strikePlayer(.03,v3.set(0,0,0),0,c);}for(const q of M.list)if(q!==c&&!q.dead&&q.dist(c)<45&&q.alert==null){q.alert=W.t;q.lx=P.x;q.lz=P.z;}}
      if(X.g?.length&&t>.6){const e=X.g.shift();if(!e.dead&&e.wp)W.des.hit(e,60,e.wp.clone?.()||v1.set(...e.wp).clone(),v2.subVectors(c.pos,e.wp).normalize().negate().clone(),1);}if(X.on&&(X.r=(X.r||0)-dt)<0&&t<1.2){X.r=.13;for(let i=0;i<14;i++){const a=i/14*2*PI;W.fx.p(v1.set(c.pos.x+sin(a)*.4,c.pos.y+.4,c.pos.z+cos(a)*.4),{x:sin(a)*11,y:0,z:cos(a)*11},{size:.10,grow:3,life:.55,col:[.75,.75,.8],a:.14,drag:.3});}}return t>1.4;}},
  // ---- a ray out of its eye that follows you slowly
  watcher:{name:'its eye burns: keep moving sideways',cd:[8,12],when:(c,P,dp)=>dp>5&&dp<24&&c.sees&&(c.gaze||0)>.75&&!(c.shut>c.M.W.t),start(c,P,X){X.o=add(c.M,kit().tube,kit().ray);X.y=c.yaw;c.say('alert');},go(c,dt,P,dp,X,t){const M=c.M,W=M.W;if(c.shut>W.t)return 1;c.stop(dt,3);M.eye=1;const e=c.hd||c.g;(c.B?.eye||e).getWorldPosition(v1);const to=chest(M,P,v2),fire=t>1;
      const want=v3.subVectors(to,v1);const l=want.length();want.divideScalar(l||1);if(!X.dir)X.dir=want.clone();if(t<.85)X.dir.copy(want);else X.dir.lerp(want,min(1,dt*1.7)).normalize();c.yaw=atan2(-X.dir.x,-X.dir.z);v1.addScaledVector(X.dir,.35);const h=M.hit(v1.x,v1.y,v1.z,X.dir.x,X.dir.y,X.dir.z,34,1),L=h?h.t:34;
      line(X.o,v1,v3.copy(v1).addScaledVector(X.dir,L),fire?.03+.008*sin(t*60):.008*cl(t));if(!fire)return;if(!X.s){X.s=1;W.sfx.play('whoosh',{p:v1.clone(),v:1,rate:1.7});}if((X.f=(X.f||0)-dt)<0){X.f=.05;if(h)W.fx.p(h.p,{x:h.n.x*2+R(-1,1),y:h.n.y*2+R(0,1.5),z:h.n.z*2+R(-1,1)},{size:.05,grow:1,life:.4,col:[1.2,.5,1.9],a:.9,g:5});}
      const a=v2.copy(to).sub(v1),k=cl(a.dot(X.dir),0,L);if((X.b=(X.b||0)-dt)<0&&a.addScaledVector(X.dir,-k).length()<.5&&k<L-.1){X.b=.28;M.strikePlayer(.055,v2.set(0,0,0),0,c);W.sfx.play('flesh_hit',{p:to.clone(),v:.5,rate:1.4});}return t>2.7;}},
  // ---- tears a lump out of the ground and throws it, through walls if need be
  brute:{name:'it throws boulders',cd:[7,11],when:(c,P,dp,dy)=>dp>9&&dp<30&&c.sees&&!c.charge&&!(c.stun>0)&&!c.M.between(c,P),start(c,P,X){c.charge=null;c.play('attack',.15,.75);X.o=add(c.M,kit().rock,kit().stone);X.o.scale.setScalar(NONE);c.M.W.sfx.play('break_dirt_l',{p:c.pos,v:1});c.M.W.fx.dust(v1.set(c.x-sin(c.yaw),c.y+.1,c.z-cos(c.yaw)),9,.8,[.3,.25,.19],1.8);},
    go(c,dt,P,dp,X,t){const M=c.M,W=M.W;c.stop(dt);c.face(P,dt,4);const a=c.B?.handR||c.B?.forearmR,b=c.B?.handL||c.B?.forearmL;if(!X.gone){a.getWorldPosition(v1);b.getWorldPosition(v2);v1.lerp(v2,.5);const s=(c.hd||c.g).getWorldPosition(v2);v1.lerp(s.setY(s.y+.7),cl(t/.5)*.7);X.o.position.copy(v1);X.o.rotation.set(t,t*.6,0);X.o.scale.setScalar(.42*cl(t/.25)+NONE);if(t>.72){X.gone=1;const p=throwTo(M,v1,P,19,9.8,'rock',.42);p.w=c;c.say('attack');W.sfx.play('swing_heavy',{p:v1.clone(),v:1,rate:.7});M.powers.free(X.o);X.o=null;}}return t>1.25;}},
  // ---- a jet of water that washes you towards it
  leviathan:{name:'it spits water that washes you in',cd:[5,8],when:(c,P,dp)=>c.up>1.1&&dp>4&&dp<19&&!c.M.W.drive,start(c){c.say('alert');},go(c,dt,P,dp,X,t){const M=c.M,W=M.W;c.stop(dt,4);c.face(P,dt,2);const w=c.wy_;if(t<.5)return;if((X.s=(X.s||0)-dt)<0&&t<1.7){X.s=.09;(c.B?.jaw||c.B?.head||c.g).getWorldPosition(v1);const p=throwTo(M,v1,P,16,9.8,'water',.12,.35);p.w=c;if(!X.q){X.q=1;W.sfx.splash?.(true,{p:v1.clone(),v:1.2});}}return t>2;}},
  // ---- goes under and comes out of the ground where you stand
  // worm.js: it shakes the sand, comes up from below and swallows who stands there
  sandworm:{name:'it swallows people whole: walk softly'},
  wormqueen:{name:'she swallows whatever stands where the sand shakes'},
  zombie:{name:'it gets up again unless the head comes off'}};
const NONE=1e-3;
// a tongue that is out can be dodged only by being quick: the faster one runs across, the likelier it misses
const lucky=(W,c)=>{const v=W.player.v,a=atan2(W.player.p.x-c.x,W.player.p.z-c.z);return abs(v.x*cos(a)-v.z*sin(a))>4.6&&random()<.75;};
function add(M,g,m){const o=new THREE.Mesh(g,m);o.castShadow=true;o.receiveShadow=true;o.scale.setScalar(NONE);o.frustumCulled=false;M.W.scene.add(o);M.powers.objs.add(o);return o;}
function line(o,a,b,r){v1.copy(a);const l=max(.01,a.distanceTo(b));o.position.copy(a);o.quaternion.setFromUnitVectors(UP,new V3().subVectors(b,a).divideScalar(l));o.scale.set(r,l,r);}
function smoke(W,p,n){for(let i=0;i<n;i++)W.fx.p({x:p.x+R(-.3,.3),y:p.y+R(-.9,.9),z:p.z+R(-.3,.3)},{x:R(-.6,.6),y:R(0,.9),z:R(-.6,.6)},{size:R(.25,.5),grow:1.8,life:R(.6,1.4),col:[.015,.012,.02],a:.75});}
// thrown so that it comes down on the player, a little ahead of where they are going
function throwTo(M,from,P,v,g,kind,r,spread=0){const W=M.W,to=chest(M,P,new V3()),pv=W.drive?.body3?.linvel()||W.player.v,d0=from.distanceTo(to),T=max(.12,d0/v);to.x+=cl(pv.x,-5,5)*T*.55+R(-spread,spread);to.z+=cl(pv.z,-5,5)*T*.55+R(-spread,spread);const K=kit(),o=kind==='water'?null:add(M,kind==='rock'?K.rock:K.ball,kind==='rock'?K.stone:K.silk);
  const q={kind,r,g,o,p:from.clone(),v:new V3((to.x-from.x)/T,(to.y-from.y)/T+g*T/2,(to.z-from.z)/T),t:0};o?.position.copy(from);o?.scale.setScalar(r);M.powers.shots.push(q);return q;}

export class Powers{
  constructor(M){this.M=M;this.shots=[];this.left=[];this.objs=new Set();this.told={};this.ALL=POWERS;}
  // is there one it can use now? called while it hunts, before its own way of hunting
  may(c,P,dp,dy,T,dt){const W=this.M.W,D=POWERS[c.kind];if(!D?.start||!c.g||c.low||c.still)return false;c.pw=(c.pw??R(1.5,4))-dt;if(c.pw>0||c.state!=='idle'||c.air||c.charge||W.t<this.M.calm||!D.when(c,P,dp,dy,T))return false;return this.use(c,P);}
  use(c,P){const D=POWERS[c.kind],W=this.M.W;if(!D?.start)return false;if(!D.go){if(!D.start(c,P)){c.pw=1;return false;}c.pw=R(...D.cd);this.tell(c);return true;}this.stop(c);c.set('power');c.X={};D.start(c,P,c.X);c.pw=R(...D.cd);this.tell(c);W.log.push(['power',c.kind]);return true;}
  tell(c){const W=this.M.W;if(this.told[c.kind]||!W.ui?.tip||W.creative?.on)return;this.told[c.kind]=1;W.ui.tip('pw_'+c.kind,[[c.K.name,POWERS[c.kind].name]]);}
  go(c,dt,P,dp){const D=POWERS[c.kind];if(!P||!D?.go||D.go(c,dt,P,dp,c.X,c.st)){this.stop(c);c.set('idle');}c.move(dt);}
  stop(c){const X=c.X;if(!X)return;this.free(X.o);this.free(X.b);c.X=null;}
  free(o){if(o&&this.objs.delete(o))this.M.W.scene.remove(o);}
  clear(){for(const o of[...this.objs])this.free(o);this.shots.length=this.left.length=0;}
  roots(x,y,z,a){const n=3,W=this.M.W;for(let i=0;i<n;i++){const o=add(this.M,kit().root,kit().bark),s=R(.75,1.35);o.position.set(x+R(-.4,.4),y-.08,z+R(-.4,.4));o.rotation.set(R(-.5,.5)+cos(a)*-.35,R(0,6),R(-.5,.5),'XYZ');this.left.push({o,t:0,d:R(4,6),f:t=>{const u=cl(t/.16)*(1+.15*exp(-t*6)*sin(t*30));o.scale.set(s,s*max(NONE,u),s);}});}W.fx.dust(v1.set(x,y+.1,z),5,.6,[.27,.21,.15],1.8);W.sfx.play('impact_dirt_m',{p:v1.clone(),v:.8,rate:R(.8,1.1)});W.shake(.25,v1);}
  land(s,h,hit){const M=this.M,W=M.W,p=h?.p||s.p,c=s.w;
    if(s.kind==='rock'){W.shake(.9,p);W.sfx.impact('concrete',1,{p:p.clone()});W.sfx.play('break_concrete_m',{p:p.clone(),v:1});W.fx.dust(p,12,.9,[.42,.39,.34],2.2);for(let i=0;i<9;i++)W.fx.p(p,{x:R(-4,4),y:R(1,5),z:R(-4,4)},{size:R(.04,.11),grow:0,life:R(.6,1.2),col:[.24,.22,.19],a:1,g:9.8,drag:.2});if(h?.e){const e=h.e,d=s.v.clone().normalize();if(e.t==='piece')W.des.hit(e,150,p.clone(),d,7);else if(e.t==='door')M.api.hitDoor(e,150,p.clone(),d,7);else if(e.t==='car'){W.wakeCar(e.v);W.hurtCar(e.v,120,p.clone(),d);e.v.body3.applyImpulseAtPoint({x:d.x*3600,y:900,z:d.z*3600},p,true);}}if(hit)M.strikePlayer(.32,v1.copy(s.v).setY(0).normalize(),7,c);}
    else if(s.kind==='web'){W.sfx.play('cloth',{p:p.clone(),v:.9,rate:.7});for(let i=0;i<8;i++)W.fx.p(p,{x:R(-1.4,1.4),y:R(0,1.6),z:R(-1.4,1.4)},{size:.06,grow:1.5,life:.6,col:[.8,.79,.74],a:.6,g:3});const P=W.player;if(hit){M.slow(.94,2.3);M.strikePlayer(.04,v1.set(0,0,0),0,c);}const n=hit?UP:h?.n||UP,q=hit?v1.set(P.p.x,M.floor(P.p.x,P.p.z)+.03,P.p.z):v1.copy(p).addScaledVector(n,.02);const o=add(M,kit().web,kit().silk),z=R(.9,1.2);o.position.copy(q);o.quaternion.setFromUnitVectors(UP,v2.copy(n).normalize());o.castShadow=false;this.left.push({o,t:0,d:hit?6:10,web:n.y>.7,r:z,f:t=>o.scale.setScalar(z*max(NONE,cl(t/.12)))});}
    else{W.splash(p.clone(),.12);if(hit){const P=W.player,l=hypot(c.x-P.p.x,c.z-P.p.z)||1;P.v.x+=(c.x-P.p.x)/l*7;P.v.z+=(c.z-P.p.z)/l*7;M.strikePlayer(.012,v1.set(0,0,0),0,c);}}}
  update(dt){const M=this.M,W=M.W,P=W.drive?W.drive.pos:W.player?.p;if(!this.shots.length&&!this.left.length)return;
    for(let i=this.shots.length-1;i>=0;i--){const s=this.shots[i];s.t+=dt;const l=s.v.length()*dt,d=v2.copy(s.v).normalize();let h=l>0?M.hit(s.p.x,s.p.y,s.p.z,d.x,d.y,d.z,l+s.r*.6,1):null;const to=P&&chest(M,P,v3),k=to?cl(v1.subVectors(to,s.p).dot(d),0,h?h.t:l):0,near=to&&s.t>.05&&v1.copy(s.p).addScaledVector(d,k).sub(to),got=near&&hypot(near.x,near.z)<.42+s.r+(W.drive?.7:0)&&abs(near.y)<.95+s.r;
      if(got||h||s.t>4){this.shots.splice(i,1);if(s.t<=4)this.land(s,got?null:h,got);this.free(s.o);continue;}s.p.addScaledVector(s.v,dt);s.v.y-=s.g*dt;if(s.o){s.o.position.copy(s.p);s.o.rotation.x+=dt*5;s.o.rotation.z+=dt*3;}if(s.kind==='water')for(let j=0;j<3;j++)W.fx.p({x:s.p.x+R(-.1,.1),y:s.p.y+R(-.1,.1),z:s.p.z+R(-.1,.1)},{x:s.v.x*.7,y:s.v.y*.7,z:s.v.z*.7},{size:R(.08,.17),grow:1.4,life:.3,col:[.72,.80,.84],a:.5,g:9});else if(s.kind==='web')W.fx.p(s.p,{x:0,y:0,z:0},{size:.05,grow:.5,life:.45,col:[.8,.79,.74],a:.5});}
    for(let i=this.left.length-1;i>=0;i--){const q=this.left[i];q.t+=dt;q.f(q.t);if(q.t>q.d-.8)q.o.scale.y*=max(NONE,(q.d-q.t)/.8);if(q.web&&P&&!W.drive&&hypot(P.x-q.o.position.x,P.z-q.o.position.z)<q.r&&abs(P.y-q.o.position.y)<.6)M.slow(.55,.2);if(q.t>q.d){this.free(q.o);this.left.splice(i,1);}}}
}
