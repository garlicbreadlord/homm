// What the trains of Hollow Pine (rail.js) and the metro of Harrow (metro.js) share.
//   new Track([[x,y,z],...])   a closed line; y is the top of the rail. .len, .at(s,out) -> V3, .near(x,z) -> {s,d}
//   new Train(W,scene,track,[{k,flip}],o)   its cars, front one first. .s: how far along the track its nose is, .v: m/s
//       step(dt)  after s has been moved on: poses and bodies    draw(a)  between two steps
//       car(i): {k,p,q,yaw,I,open:[left,right]} left is -x of the model; open 0..1 moves the metro's doors    local(i,world,out)  world(i,local,out)
//   new Aboard(W)   the player on a moving floor. board(train,i,x,z), step(dt) true while it moves the player, leave(at)
//       .on {t,i,x,z,sit}   hooks: onLeave(on)
// A train is on rails: nothing pushes it. Its cars are kinematic bodies near the player and only drawn further off.
import * as THREE from 'three';
import {RAPIER,G} from './physics.js';
import {info,geo,skin,glass,has} from './hulls.js';
const V3=THREE.Vector3,{hypot,atan2,sin,cos,PI,min,max,abs,floor}=Math,A=new V3(),B=new V3(),X=new V3(),Y=new V3(),Z=new V3(),UP=new V3(0,1,0),M=new THREE.Matrix4(),M2=new THREE.Matrix4(),L=new THREE.Matrix4(),Q=new THREE.Quaternion(),wrap=a=>atan2(sin(a),cos(a));
// Lamps inside: half width, from, to, strength
const LAMP={loco:{w:1.5,y0:1.56,y1:4.24,k:.10,z0:-5.16,z1:-2.74,day:2},coach:{w:1.45,y0:1.2,y1:3.97,k:.5},metro:{w:1.31,y0:1.05,y1:3.4,k:1}};
// Where the middle of a walking person may be, in the car: x from, to, z from, to
export const WALK={coach:[[-.28,.28,-10.7,10.7],[-1.15,1.15,-10.6,-9.15],[-1.15,1.15,9.7,10.6]],metro:[[-.52,.52,-7.6,-2],[-.24,.52,-2,-.8],[-.52,.52,-.8,.8],[-.52,.24,.8,2],[-.52,.52,2,7.6],[-1.05,1.05,-5.05,-4.25],[-1.05,1.05,-.4,.4],[-1.05,1.05,4.25,5.05]]};
export const THROUGH={coach:1}; // cars one can walk through to the next of their kind
const NEAR=110,FAR=900,BODY=130;

export class Track{
  constructor(pts,step=1){const n=pts.length,S=[0];for(let i=1;i<=n;i++){const a=pts[i-1],b=pts[i%n];S.push(S[i-1]+hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]));}this.len=S[n];const m=this.n=Math.round(this.len/step);this.d=this.len/m;const P=this.P=new Float32Array(m*3);
    for(let i=0,j=0;i<m;i++){const s=i*this.d;while(S[j+1]<s)j++;const u=(s-S[j])/(S[j+1]-S[j]||1),a=pts[j],b=pts[(j+1)%n];for(let c=0;c<3;c++)P[i*3+c]=a[c]+(b[c]-a[c])*u;}}
  wrap(s){return((s%this.len)+this.len)%this.len;}
  at(s,out=new V3()){const q=this.wrap(s)/this.d,i=floor(q)%this.n,j=(i+1)%this.n,u=q-floor(q),P=this.P;return out.set(P[i*3]+(P[j*3]-P[i*3])*u,P[i*3+1]+(P[j*3+1]-P[i*3+1])*u,P[i*3+2]+(P[j*3+2]-P[i*3+2])*u);}
  // the direction one looks in when going with it, as a yaw of the game (0 looks to -z)
  yaw(s){this.at(s-.5,A);this.at(s+.5,B);return atan2(A.x-B.x,A.z-B.z);}
  near(x,z){let b=1e9,k=0;const P=this.P;for(let i=0;i<this.n;i+=4){const d=(P[i*3]-x)**2+(P[i*3+2]-z)**2;if(d<b){b=d;k=i;}}for(let i=k-4;i<=k+4;i++){const j=(i+this.n)%this.n,d=(P[j*3]-x)**2+(P[j*3+2]-z)**2;if(d<b){b=d;k=j;}}return{s:((k+this.n)%this.n)*this.d,d:Math.sqrt(b)};}
}

export class Train{
  constructor(W,scene,track,cars,o={}){
    this.W=W;this.track=track;this.o=o;this.s=o.s||0;this.v=0;this.cars=[];let d=0;this.group=new THREE.Group();scene.add(this.group);
    for(const c of cars){const I=info(c.k),l=I.size[2]+.12,g=new THREE.Group(),near=new THREE.Group(),sk=skin(c.k,c.hue,LAMP[c.k]);const mk=(ge,m,p)=>{const q=new THREE.Mesh(ge,m);q.castShadow=q.receiveShadow=true;p.add(q);return q;};
      const body=mk(geo(c.k),sk,near);if(has(c.k+'.glass')){const q=mk(geo(c.k,'glass'),glass(c.k==='loco'?.5:.3),near);q.castShadow=false;q.renderOrder=2;}const far=mk(geo(c.k,'far'),sk,g);g.add(near);this.group.add(g);
      const ax=new THREE.InstancedMesh(geo(c.k,'axle'),sk,4);ax.castShadow=true;ax.frustumCulled=false;near.add(ax);let lf=null;if(I.doors){lf=new THREE.InstancedMesh(geo(c.k,'door'),sk,I.doors.length*4);lf.castShadow=true;lf.frustumCulled=false;near.add(lf);}
      const q={k:c.k,flip:!!c.flip,I,mid:d+l/2,g,near,far,body,ax,lf,open:[0,0],was:[-1,-1],p:new V3(),q:new THREE.Quaternion(),pp:new V3(),pq:new THREE.Quaternion(),yaw:0,dyaw:0,b:null};q.ent={t:'train',train:this,car:q,snd:'metal'};this.cars.push(q);d+=l;}
    this.len=d;this.roll=0;for(const c of this.cars){this.pose(c);c.pp.copy(c.p);c.pq.copy(c.q);}}
  // where a car is: its two bogies are on the track
  pose(c){const s=this.s-c.mid,b=c.I.base,w=c.yaw;this.track.at(s+b,A);this.track.at(s-b,B);c.p.addVectors(A,B).multiplyScalar(.5);Z.subVectors(B,A).normalize();if(c.flip)Z.negate();X.crossVectors(UP,Z).normalize();Y.crossVectors(Z,X);M.makeBasis(X,Y,Z);c.q.setFromRotationMatrix(M);c.yaw=atan2(Z.x,Z.z);c.dyaw=wrap(c.yaw-w);}
  // to call after a jump, so that nothing is drawn or pushed on the way
  settle(){for(const c of this.cars){this.pose(c);c.pp.copy(c.p);c.pq.copy(c.q);c.dyaw=0;if(c.b){c.b.setTranslation(c.p,true);c.b.setRotation(c.q,true);}}}
  world(i,l,out=new V3()){const c=this.cars[i];return out.copy(l).applyQuaternion(c.q).add(c.p);}
  local(i,p,out=new V3()){const c=this.cars[i];return out.copy(p).sub(c.p).applyQuaternion(Q.copy(c.q).invert());}
  // walls one can be in, or one block for the closed cars
  shapes(c){const[w,h,l]=c.I.size,f=c.I.floor,z=l/2-.3,q=(sx,sy,sz,x,y,Z)=>[[sx,sy,sz],[x,y,Z]];if(!WALK[c.k])return c.k==='loco'?[q(3,1.1,l-.6,0,1.05,0),q(1.75,2.2,10.2,0,2.7,2.4),q(2.9,.5,2.6,0,4.2,-3.95),q(2.9,1,2.6,0,2.1,-3.95),q(1.7,1.4,2,0,2.3,-6.4)]:[q(w-.1,h-.95,l-.6,0,(h+.95)/2,0),q(1.6,.6,l-1,0,.7,0)];
    const W=c.k==='metro'?1.36:1.5,out=[q(W*2,f-.55,z*2,0,(f+.55)/2,0),q(W*2,.3,z*2,0,h-.25,0),q(W*2,h-f,.08,0,(h+f)/2,-z+.1),q(W*2,h-f,.08,0,(h+f)/2,z-.1)];
    if(!c.I.doors)for(const s of[-1,1])out.push(q(.08,h-f-.3,z*2,s*(W-.04),(h+f)/2-.1,0));else for(const s of[-1,1]){let a=-z;for(const d of[...c.I.doors,9e9]){const b=min(z,d-c.I.leaf);out.push(q(.08,h-f-.3,b-a,s*(W-.04),(h+f)/2-.1,(a+b)/2));a=d+c.I.leaf;}}return out;}
  body(c,on){const w=this.W.phys.w,map=this.W.phys.map;if(on===!!c.b)return;if(!on){for(const x of c.cols)map.delete(x.handle);w.removeRigidBody(c.b);c.b=null;c.cols=null;return;}
    c.b=w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(c.p.x,c.p.y,c.p.z).setRotation(c.q));c.cols=this.shapes(c).map(([s,p])=>{const x=w.createCollider(RAPIER.ColliderDesc.cuboid(s[0]/2,s[1]/2,s[2]/2).setTranslation(...p).setFriction(.4).setCollisionGroups((G.STATIC<<16)|G.ALL),c.b);map.set(x.handle,c.ent);return x;});}
  step(dt){this.s=this.track.wrap(this.s);this.roll+=this.v*dt;const E=this.W.drive?.pos||this.W.player.p;
    for(const c of this.cars){c.pp.copy(c.p);c.pq.copy(c.q);this.pose(c);const d=hypot(c.p.x-E.x,c.p.z-E.z);if(c.b?d>BODY+15:d<BODY)this.body(c,!c.b);if(c.b){c.b.setNextKinematicTranslation(c.p);c.b.setNextKinematicRotation(c.q);}}}
  draw(a){const C=this.W.cam.position;for(const c of this.cars){const d=hypot(c.p.x-C.x,c.p.z-C.z);if(!(c.g.visible=d<(this.o.far||FAR)))continue;c.g.position.lerpVectors(c.pp,c.p,a);c.g.quaternion.slerpQuaternions(c.pq,c.q,a);const n=d<NEAR;c.near.visible=n;c.far.visible=!n;if(!n)continue;
      const I=c.I,r=(c.flip?1:-1)*(this.roll-this.v*(1-a)/60)/I.R;let i=0;for(const s of[-1,1])for(const e of[-1,1])c.ax.setMatrixAt(i++,L.makeRotationX(r+i).setPosition(0,I.R,s*I.base+e*I.wb/2));c.ax.instanceMatrix.needsUpdate=true;
      if(c.lf&&(c.open[0]!==c.was[0]||c.open[1]!==c.was[1])){c.was=[...c.open];let j=0;for(const z of I.doors)for(const[k,s]of[[0,-1],[1,1]])for(const e of[-1,1]){/* the edge with the rubber, -z of the leaf, meets its neighbour: the leaf at +z stays, the one at -z is turned */L.makeRotationY(e>0?0:PI).setPosition(s*1.325,0,z+e*(I.leaf/2+c.open[k]*(I.leaf-.04)));c.lf.setMatrixAt(j++,L);}c.lf.instanceMatrix.needsUpdate=true;}}}
  // the nearest car, and how far off
  near(x,z){let b=null;for(let i=0;i<this.cars.length;i++){const c=this.cars[i],d=hypot(c.p.x-x,c.p.z-z);if(!b||d<b.d)b={i,d,c};}return b;}
  dispose(){for(const c of this.cars)this.body(c,false);this.group.removeFromParent();}
}

const inside=(k,x,z)=>(WALK[k]||[]).some(r=>x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3]);
export class Aboard{
  constructor(W){this.W=W;this.on=null;this.onLeave=null;}
  // x, z: where in the car
  board(t,i,x=0,z=0){const P=this.W.player,c=t.cars[i];this.on={t,i,x,z,y:0,vy:0,sit:null,dist:0};P.v.set(0,0,0);this.put();P.pp.copy(P.p);this.W.log.push(['aboard',c.k]);}
  put(){const o=this.on,P=this.W.player,c=o.t.cars[o.i];A.set(o.x,c.I.floor+o.y+(o.sit?.dy||0),o.z);o.t.world(o.i,A,P.p);P.body.setNextKinematicTranslation({x:P.p.x,y:P.p.y+.9,z:P.p.z});}
  leave(at){const o=this.on,P=this.W.player;if(!o)return;this.on=null;if(at){P.p.copy(at);P.pp.copy(at);P.body.setTranslation({x:at.x,y:at.y+.9,z:at.z},true);}P.v.set(0,0,0);P.eye=1.66;P.gr=true;P.air=0;this.onLeave?.(o);}
  // sit {x,z,yaw,dy,eye}: in the car; null stands up
  sit(q){const o=this.on;if(!o)return;if(q){o.back=[o.x,o.z];o.x=q.x;o.z=q.z;o.sit=q;this.W.player.yaw=o.t.cars[o.i].yaw+(q.yaw||0);}else if(o.sit){[o.x,o.z]=o.back;o.sit=null;}}
  step(dt){const o=this.on,W=this.W;if(!o)return false;const P=W.player,I=W.in,c=o.t.cars[o.i];if(P.hp<=0||W.drive){this.leave();return false;}
    P.pp.copy(P.p);P.yaw+=c.dyaw;const cr=I.crouch;P.eye+=((o.sit?o.sit.eye||1.15:cr?1.02:1.66)-P.eye)*min(1,dt*10);if(o.sit){P.sp=0;P.v.set(0,0,0);this.put();return true;}
    let mx=I.mx,mz=-I.my;const l=hypot(mx,mz);if(l>1){mx/=l;mz/=l;}const run=I.sprint&&!cr&&I.my>.2,sp=cr?1.2:run?4:2.3,y=P.yaw-c.yaw,k=min(1,dt*12);P.v.x+=((mx*cos(y)+mz*sin(y))*sp-P.v.x)*k;P.v.z+=((-mx*sin(y)+mz*cos(y))*sp-P.v.z)*k; /* P.v is in the car's own directions while aboard */
    const nx=o.x+P.v.x*dt,nz=o.z+P.v.z*dt,x0=o.x,z0=o.z;if(inside(c.k,nx,nz)){o.x=nx;o.z=nz;}else if(inside(c.k,0,nz)&&abs(P.v.z)>.4&&abs(P.v.z)>abs(P.v.x)*1.5){/* beside the door of the aisle: along the wall into it */o.x-=Math.sign(o.x)*min(abs(o.x),1.6*dt);P.v.x=0;}else if(inside(c.k,nx,o.z)){o.x=nx;P.v.z=0;}else if(inside(c.k,o.x,nz)){o.z=nz;P.v.x=0;}else{P.v.x=P.v.z=0;}
    if(THROUGH[c.k]&&abs(nz)>10.65&&abs(o.x)<.5){const j=o.i+(nz<0!==c.flip?-1:1),n=o.t.cars[j];if(n&&n.k===c.k){const e=c.flip===n.flip;o.i=j;o.z=(nz<0?1:-1)*(e?10.6:-10.6);if(!e){o.x=-o.x;P.v.multiplyScalar(-1);}W.sfx.play('door_metal_close',{v:.35});}}
    if(I.jump&&o.y<=0&&!P.jl){o.vy=3.4;P.jl=1;}if(!I.jump)P.jl=0;if(o.y>0||o.vy>0){o.vy-=13*dt;o.y=max(0,o.y+o.vy*dt);if(o.y<=0){o.vy=0;W.sfx.step?.('metal',{land:.2});}}
    this.put();const v=hypot(o.x-x0,o.z-z0)/dt;P.sp=v;P.gr=o.y<=0;P.air=0;P.bob+=v*dt*(run?2.05:3.1);o.dist+=v*dt;if(o.dist>(run?1.42:.82)){o.dist=0;W.sfx.step?.(c.k==='coach'?'carpet':'metal',{run,crouch:cr});}return true;}
}
