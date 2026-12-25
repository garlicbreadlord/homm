// Sandworms: how they roam, how they come up under what they heard, and what they swallow whole. A worm under the sand
// first shakes the ground where it will come up, so whoever is quick can still get away. c.s is its size: the common ones
// are about sixteen metres long, the queen about forty-five. Sizes below are those of the model at size one.
import * as THREE from 'three';
import {desertD} from './townapi.js';
const {random,min,max,hypot,abs,sin,cos,PI,atan2}=Math,V3=THREE.Vector3,R=(a,b)=>a+random()*(b-a),cl=(v,a=0,b=1)=>min(b,max(a,v));
const SAND=[.56,.42,.27],LEAP=2.6,OUT=1.15,h=new V3(),d=new V3();
const rate=c=>c.s**-.4;                  // a bigger body takes longer over the same leap
const mouth=c=>.42*c.s+.35;              // how wide it takes
const inside=(c,x,z)=>!c.desert||desertD(x,z)<-1;

function sand(c,x,z,n,r,up){const W=c.M.W,k=c.s**.5,y=c.M.floor(x,z);for(let i=0;i<n;i++){const a=R(0,2*PI),q=r*random()**.5;W.fx.p({x:x+cos(a)*q,y:y+.1,z:z+sin(a)*q},{x:cos(a)*R(0,1.6)*k,y:R(.3,1)*up,z:sin(a)*R(0,1.6)*k},{size:R(.12,.34)*(.5+.5*c.s),grow:1.5,life:R(.5,1.1)*k,col:SAND,a:.6,g:7,drag:.8});}}
// sand thrown up where it comes out and where it goes in. t: seconds into the clip
export function burst(c,t){const n=t<.1?0:t<.9?1:t<1.5?0:t<2.1?2:0;if(!n)return;const k=(n===1?OUT:-OUT)*c.s,x=c.x+sin(c.yaw)*k,z=c.z+cos(c.yaw)*k,W=c.M.W;if(c.dn<70+c.s*12)sand(c,x,z,2+c.s|0,.18*c.s+.2,4.2*c.s**.5);
  if(c.spr!==n){c.spr=n;const p=new V3(x,c.M.floor(x,z),z);W.sfx.play('break_dirt_m',{p,v:1,rate:.8/c.s**.3});if(c.s>2)W.sfx.play('body_fall',{p,v:1,rate:.5});W.shake(min(1,.12*c.s+.1),p);if(n===1){c.say('attack',1);flatten(c,x,z);}}}
// what stands where it comes up: cacti, cars, and floors and walls when it was called up in town
function flatten(c,x,z){const W=c.M.W,r=mouth(c);for(const t of W.desert?.things||[])if(!t.down&&t.n!=='rock'&&hypot(t.x-x,t.z-z)<r+.3)W.desert.topple(t,{x:t.x-x||1,z:t.z-z});
  for(const v of W.cars){if(!v.body3||hypot(v.pos.x-x,v.pos.z-z)>r+1.4||abs(v.pos.y-c.y)>4)continue;W.wakeCar(v);const m=v.body3.mass();v.body3.applyImpulse({x:0,y:m*min(12,3+c.s),z:0},true);v.body3.applyTorqueImpulse({x:m*R(-1,1)*2,y:0,z:m*R(-1,1)*2},true);W.hurtCar(v,c.s*9,new V3(x,v.pos.y,z),new V3(0,1,0));if(v===W.drive&&c.M.target(c))W.hurt(cl(c.s*.09,.1,.6));}}
function smash(c,dt){if(c.s<2||c.desert||(c.sm=(c.sm||0)-dt)>0)return;c.sm=.08;const M=c.M,W=M.W;for(const q of c.caps){if(q.A.y<c.y-.5)continue;const a=R(0,2*PI),u=R(-.3,1),l=(1-u*u)**.5;d.set(cos(a)*l,u,sin(a)*l);const g=M.hit(q.A.x,q.A.y,q.A.z,d.x,d.y,d.z,.32*c.s+.3);if(!g)continue;if(g.e.t==='piece')W.des.hit(g.e,170,g.p,d.clone(),5);else if(g.e.t==='door')M.api.hitDoor(g.e,170,g.p,d.clone(),5);}}

// everyone in the mouth is gone: no blood, only sand. True when the player was one of them
function swallow(c,x,z,r,y0,y1){const M=c.M,W=M.W,P=W.player,PP=W.people;let n=0;
  for(const q of[...(PP?.list||[])]){if(q.net||q.gone||hypot(q.pos.x-x,q.pos.z-z)>r||q.pos.y+.9<y0||q.pos.y-.9>y1)continue;if(!q.dead)PP.voice(q,'voice_scream');PP.alarm(q,34,q);sand(c,q.pos.x,q.pos.z,10,.6,4);W.log.push(['eaten',q.id]);PP.remove(q);n++;}
  const me=!W.drive&&M.target(c)&&hypot(P.p.x-x,P.p.z-z)<r&&P.p.y+1.7>y0&&P.p.y<y1;
  if(n||me){W.sfx.play('body_fall',{p:new V3(x,c.y+1,z),v:.9,rate:.6});c.full=W.t+(c.K.queen?R(16,30):R(10,20));}
  if(me){W.log.push(['eaten','player']);c.heard=null;W.eaten=1;W.hurt(99);W.eaten=0;}
  return me;}
function jaws(c,t){const S=c.hunt;if(!c.hd)return;if(t>.1&&t<.62&&S)swallow(c,S.x,S.z,mouth(c),c.y-1.5,c.y+1+c.s*.6*cl(t/.3));else if(t>.7&&t<1.9){c.hd.getWorldPosition(h);if(h.y>c.y-1)swallow(c,h.x,h.z,.34*c.s+.2,h.y-.4*c.s-.3,h.y+.4*c.s);}}

// p: what it goes for. v: how that moves. who: the person, if it is one
export function strike(c,p,v,who){const w=(.8+.13*c.s)*(who?1:1.7),k=(w+.25/rate(c)),l=hypot(v?.x||0,v?.z||0),f=min(k,14/max(1,l));let x=p.x+(v?.x||0)*f,z=p.z+(v?.z||0)*f;if(!inside(c,x,z)){x=p.x;z=p.z;if(!inside(c,x,z))return false;}
  // it comes down on the side with more sand
  const a=c.desert?atan2(-(c.home.x-x),-(c.home.z-z))+R(-.5,.5):atan2(-(x-c.x),-(z-c.z));
  c.hunt={x,z,a,t:0,w,up:-1};c.play('dive',.15,1.6);const W=c.M.W,q=new V3(x,c.M.floor(x,z),z);W.sfx.play('explosion_far',{p:q,v:cl(.3+c.s*.08),rate:.62/c.s**.15});if(who&&!who.dead)who.scare(q,9);if(!who&&!(W.wormT>W.t)){W.wormT=W.t+15;W.ui?.toast?.('The sand shakes. Get away from here!',2600);}return true;}
function hunt(c,dt){const S=c.hunt,M=c.M,W=M.W;c.stop(dt,9);S.t+=dt;if(S.up<0){sand(c,S.x,S.z,1+(c.s>5?2:0),mouth(c),1.6*c.s**.4);if((S.k=(S.k||0)-dt)<0){S.k=.14;W.shake(min(.22,.03*c.s),h.set(S.x,c.y,S.z));}if(S.t<S.w)return;
    S.up=0;c.x=c.px=S.x-sin(S.a)*OUT*c.s;c.z=c.pz=S.z-cos(S.a)*OUT*c.s;c.y=c.py=M.floor(S.x,S.z);c.yaw=c.pyaw=S.a;c.vx=c.vz=0;c.spr=0;c.play('leap',0,rate(c));return;}
  S.up+=dt*rate(c);if(c.an!=='leap'){c.hunt=null;return;}burst(c,S.up);jaws(c,S.up);smash(c,dt);if(S.up>LEAP-.05){c.hunt=null;c.rest=W.t+R(3,6);}}

export function brain(c,dt,P,dp){const W=c.M.W,H=c.L?.H,V=W.player?.v,loud=P&&(W.drive?abs(W.drive.fs||0)>1:V&&hypot(V.x,V.z)>3.1||c.M.T.noise>.9);
  // a few quick steps go unnoticed
  c.ld=max(0,min(2.4,(c.ld||0)+(loud?dt:-dt*.6)));
  if(loud&&c.ld>1.6&&dp<24+c.s*3||c.angry){c.heard=W.t;c.angry=0;}
  if(c.hunt)return hunt(c,dt);
  if(c.br>0){c.br-=dt*rate(c);c.stop(dt,1.5);if(c.an!=='leap')c.br=0;else{burst(c,LEAP-c.br);jaws(c,LEAP-c.br);smash(c,dt);}return;}
  const free=!(c.rest>W.t)&&!c.still;
  if(P&&c.heard!=null&&W.t-c.heard<4&&free&&dp<14+c.s*4&&strike(c,P,W.drive?W.drive.body3?.linvel():V))return;
  // people need not be loud: they do not know
  if(free&&!(c.full>W.t)&&(c.look_=(c.look_||0)-dt)<0){c.look_=.6;let b=null,bl=c.desert?44:12+c.s*3;for(const q of W.people?.list||[]){if(q.net||q.gone||!inside(c,q.pos.x,q.pos.z)||q.prey>W.t)continue;const l=hypot(q.pos.x-c.x,q.pos.z-c.z);if(l<bl){bl=l;b=q;}}
    if(b){b.prey=W.t+8;if(strike(c,b.pos,b.rag?null:{x:b.vx||0,z:b.vz||0},b))return;}}
  if(P&&c.heard!=null&&W.t-c.heard<5){c.steer(P.x,P.z,(H?.runSpeed||3.3)*1.35,dt,2.6/c.s**.4);return;}
  if((c.far0=(c.far0??R(6,16))-dt)<0){c.far0=c.K.queen?R(22,45):R(12,30);if(!c.still){c.br=LEAP;c.spr=0;c.play('leap',.25,rate(c));return;}}
  if(!c.to||c.dist(c.to)<3+c.s||c.st>24){c.st=0;const a=R(-PI,PI),l=R(6,c.K.queen?26:c.desert?42:12);c.to={x:c.home.x+sin(a)*l,z:c.home.z+cos(a)*l};}
  if(c.still)c.stop(dt);else c.steer(c.to.x,c.to.z,H?.speed||1.6,dt,1/c.s**.3);}

// over the sand, never out of the desert it belongs to
export function crawl(c,dt,mx,mz,l){const M=c.M;let nx=c.x+mx,nz=c.z+mz;if(c.desert){const D=desertD(nx,nz);if(D>-5-c.s&&D>desertD(c.x,c.z)){c.vx*=.5;c.vz*=.5;c.to=null;nx=c.x;nz=c.z;}}c.x=nx;c.z=nz;c.y+=(M.floor(nx,nz)-c.y)*min(1,14*dt);
  if(c.dn<40+c.s*5&&l>dt*.7&&!c.dead&&random()<dt*9)M.W.fx.dust(h.set(c.x+sin(c.yaw)*R(-1,2)*c.s,c.y+.08,c.z+cos(c.yaw)*R(-1,2)*c.s),c.s|0||1,.3*c.s**.5,SAND,.7*c.s**.5);}
