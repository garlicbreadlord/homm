// Rapier wrapper: lazy static colliders, player capsule, doors, vehicles, rays.
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
export {RAPIER};
const E=new THREE.Euler(),Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),V=new THREE.Vector3(),S=new THREE.Vector3(),M=new THREE.Matrix4();
// Collision groups: membership<<16 | filter
export const G={STATIC:1,PLAYER:2,DEBRIS:4,CAR:8,DOOR:16,LOW:32,ALL:0xffff};
const grp=(m,f)=>(m<<16)|f;
export class Physics{
  static async init(){await RAPIER.init();}
  constructor(terrain,low){
    this.w=new RAPIER.World({x:0,y:-9.81,z:0});this.w.timestep=1/60;this.low=low;this.map=new Map();this.queue=[];this.ev=new RAPIER.EventQueue(true);
    const n=terrain.W.n,step=2,m=((n-1)/step|0)+1,h=new Float32Array(m*m);for(let x=0;x<m;x++)for(let z=0;z<m;z++)h[x*m+z]=terrain.W.H[Math.min(n-1,z*step)*n+Math.min(n-1,x*step)]; // column-major: rows run along z
    const c=this.w.createCollider(RAPIER.ColliderDesc.heightfield(m-1,m-1,h,{x:terrain.SIZE,y:1,z:terrain.SIZE}).setFriction(1).setCollisionGroups(grp(G.STATIC,G.ALL)));this.map.set(c.handle,{t:'ground'});
    this.cc=this.w.createCharacterController(.02);this.cc.enableAutostep(.44,.18,true);this.cc.enableSnapToGround(.32);this.cc.setMaxSlopeClimbAngle(.95);this.cc.setApplyImpulsesToDynamicBodies(true);this.cc.setCharacterMass(70);
  }
  desc(k,s,round){k=k||'box';
    if(k==='cyl'||k==='cone')return Math.abs(s[0]-s[2])<.02?RAPIER.ColliderDesc.cylinder(s[1]/2,s[0]/2):RAPIER.ColliderDesc.cuboid(s[0]/2,s[1]/2,s[2]/2);
    if(k==='sph')return Math.max(...s)-Math.min(...s)<.03?RAPIER.ColliderDesc.ball(s[0]/2):RAPIER.ColliderDesc.cuboid(s[0]*.42,s[1]*.42,s[2]*.42);
    if(k==='wedge'){const a=s[0]/2,b=s[1]/2,c=s[2]/2;return RAPIER.ColliderDesc.convexHull(new Float32Array([-a,-b,-c,a,-b,-c,-a,b,-c,-a,-b,c,a,-b,c,-a,b,c]))||RAPIER.ColliderDesc.cuboid(a,b,c);}
    return RAPIER.ColliderDesc.cuboid(Math.max(.004,s[0]/2),Math.max(.004,s[1]/2),Math.max(.004,s[2]/2));}
  // Static collider for a piece entity e {p, wm: world matrix without scale}
  addStatic(e){if(e.col||e.dead||e.body||e.p.nocol)return;const d=this.desc(e.p.k,e.p.s);e.wm.decompose(V,Q,S);d.setTranslation(V.x,V.y,V.z).setRotation(Q).setFriction(.8).setCollisionGroups(grp(e.low?G.LOW:G.STATIC,G.ALL));e.col=this.w.createCollider(d);this.map.set(e.col.handle,e);}
  dropCol(e){if(e.col){this.map.delete(e.col.handle);this.w.removeCollider(e.col,false);e.col=null;}}
  fixed(k,s,p,r,ent,yaw=0,g=G.STATIC){E.set(...(r||[0,0,0]),'YXZ');Q.setFromEuler(E);if(yaw)Q.premultiply(Q2.setFromAxisAngle(V.set(0,1,0),yaw));const c=this.w.createCollider(this.desc(k,s).setTranslation(p[0],p[1],p[2]).setRotation(Q).setCollisionGroups(grp(g,G.ALL)));this.map.set(c.handle,ent);return c;}
  dynamic(pos,quat,shapes,mass,ent,{vel,ang,debris=true,ccd=false,damp=.12,bounce=.15}={}){
    const b=this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x,pos.y,pos.z).setRotation(quat).setLinearDamping(damp).setAngularDamping(.35).setCcdEnabled(ccd));
    if(vel)b.setLinvel(vel,true);if(ang)b.setAngvel(ang,true);let vol=0;for(const s of shapes)vol+=Math.max(1e-5,s.s[0]*s.s[1]*s.s[2]);
    ent.cols=shapes.map(s=>{const d=this.desc(s.k,s.s).setDensity(mass/vol).setFriction(.75).setRestitution(bounce).setCollisionGroups(debris?grp(G.DEBRIS,G.ALL&~G.CAR):grp(G.STATIC,G.ALL));if(s.p)d.setTranslation(...s.p);if(s.q)d.setRotation(s.q);const c=this.w.createCollider(d,b);this.map.set(c.handle,ent);return c;});return b;}
  carHits(ent){for(const c of ent.cols||[])c.setCollisionGroups(grp(G.DEBRIS,G.ALL));}
  kill(ent){if(!ent.body)return;for(const c of ent.cols||[])this.map.delete(c.handle);this.w.removeRigidBody(ent.body);ent.body=null;ent.cols=null;}
  ray(o,d,max,skip){const h=this.w.castRayAndGetNormal(new RAPIER.Ray(o,d),max,true,undefined,undefined,undefined,undefined,c=>{const e=this.map.get(c.handle);return !(e&&(e.t==='player'||e===skip));});if(!h)return null;const t=h.timeOfImpact;return{t,p:new THREE.Vector3(o.x+d.x*t,o.y+d.y*t,o.z+d.z*t),n:new THREE.Vector3(h.normal.x,h.normal.y,h.normal.z),e:this.map.get(h.collider.handle),c:h.collider};}
  around(p,r,f){this.w.collidersWithAabbIntersectingAabb(p,{x:r,y:r,z:r},c=>{const e=this.map.get(c.handle);if(e)f(e,c);return true;});}
  obb(p,q,h,f){this.w.intersectionsWithShape(p,q,new RAPIER.Cuboid(h[0],h[1],h[2]),c=>{const e=this.map.get(c.handle);if(e)f(e,c);return true;});}
  makePlayer(p){const b=this.w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x,p.y+.9,p.z));const c=this.w.createCollider(RAPIER.ColliderDesc.capsule(.52,.3).setTranslation(0,-.06,0).setCollisionGroups(grp(G.PLAYER,G.ALL)),b);this.map.set(c.handle,{t:'player'});return{b,c};}
  door(d){const b=this.w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(...d.wp).setRotation(d.q()));const c=this.w.createCollider(RAPIER.ColliderDesc.cuboid(d.d.w/2,d.d.h/2,(d.d.t||.045)/2).setTranslation(d.d.w/2,d.d.h/2,0).setCollisionGroups(grp(G.DOOR,G.ALL)),b);this.map.set(c.handle,d);return{b,c};}
  vehicle(v,x,y,z,yaw){const[w,h,l]=v.size,R=v.wheelRadii||[0,0,0,0].fill(v.wheelR);
    const b=this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation(Q.setFromAxisAngle(V.set(0,1,0),yaw)).setLinearDamping(.05).setAngularDamping(.6).setCcdEnabled(true).setCanSleep(true));
    const g=grp(G.CAR,G.ALL&~G.LOW),lo=v.wheelR*.75,mid=h*.56;const ent={t:'car',v};
    const cs=[RAPIER.ColliderDesc.roundCuboid(w/2-.1,(mid-lo)/2-.08,l/2-.12,.08).setTranslation(0,(mid+lo)/2,0).setMass(v.mass*.92),RAPIER.ColliderDesc.roundCuboid(w/2-.22,(h-mid)/2-.05,l*.2,.05).setTranslation(0,(h+mid)/2-.03,l*.06).setMass(v.mass*.08)];
    for(const d of cs){const c=this.w.createCollider(d.setFriction(.35).setRestitution(.1).setCollisionGroups(g),b);this.map.set(c.handle,ent);}
    const inertia=v.mass;b.setAdditionalMassProperties(v.mass*.25,{x:0,y:lo*.6,z:0},{x:inertia*.25,y:inertia*.35,z:inertia*.12},{x:0,y:0,z:0,w:1},true);
    const c=this.w.createVehicleController(b);c.indexUpAxis=1;c.setIndexForwardAxis=2;const rest=.22;
    v.wheelPos.forEach((p,i)=>{c.addWheel({x:p[0],y:p[1]+rest*.75,z:p[2]},{x:0,y:-1,z:0},{x:-1,y:0,z:0},rest,R[i]);c.setWheelSuspensionStiffness(i,32);c.setWheelSuspensionCompression(i,2.6);c.setWheelSuspensionRelaxation(i,3.4);c.setWheelMaxSuspensionTravel(i,.22);c.setWheelMaxSuspensionForce(i,v.mass*14);c.setWheelFrictionSlip(i,i<2?1.9:1.75);c.setWheelSideFrictionStiffness(i,.95);});
    return{b,c,ent};}
}
