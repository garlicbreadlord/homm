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
    this.w=new RAPIER.World({x:0,y:-9.81,z:0});this.w.timestep=1/60;if(this.w.mapNewSoftBodies)this.w.mapNewSoftBodies=()=>{}; /* after every step rapier asks each body and collider whether it still exists, for the sake of soft bodies that tear: there are none here */
    // Taking away one body makes it do the same: here only that body's own colliders are forgotten
    {const w=this.w,C=w.colliders,rm=w.removeRigidBody.bind(w);if(C.unmap&&C.unmapRemovedColliders){C.unmapRemovedColliders=()=>{};w.removeRigidBody=b=>{const h=[];for(let i=0,n=b.numColliders();i<n;i++)h.push(b.collider(i).handle);rm(b);for(const k of h)C.unmap(k);};}}this.low=low;this.map=new Map();this.queue=[];this.ev=new RAPIER.EventQueue(true);
    this.ter=terrain;this.tiles=new Map();
    this.cc=this.w.createCharacterController(.02);this.cc.enableAutostep(.34,.16,true);this.cc.enableSnapToGround(.32);this.cc.setNormalNudgeFactor(.01);this.cc.setMaxSlopeClimbAngle(.95);this.cc.setApplyImpulsesToDynamicBodies(true);this.cc.setCharacterMass(70);
  }
  // Nobody walks or drives further than r from the middle
  walls(r){for(const[x,z]of[[1,0],[-1,0],[0,1],[0,-1]])this.w.createCollider(RAPIER.ColliderDesc.cuboid(x?2:r+4,300,z?2:r+4).setTranslation(x*(r+2),0,z*(r+2)).setCollisionGroups(grp(G.STATIC,G.ALL)));}
  // Ground in 80 m tiles, kept only near things that move. spots [{x,z}]
  ground(spots,all){const S=80,N=54,k=S/N,H=this.ter,half=H.SIZE/2;let made=0;const want=new Set();
    for(const p of spots)if(p.x<2000)for(let a=Math.floor((p.x-28)/S);a<=Math.floor((p.x+28)/S);a++)for(let b=Math.floor((p.z-28)/S);b<=Math.floor((p.z+28)/S);b++)want.add(a*4096+b);
    // a tile is 3000 heights: those further off are measured a few rows at a time, one that is needed now at once
    const at=q=>{const b=((q%4096)+4096+2048)%4096-2048;return[(q-b)/4096,b];},cut=v=>Math.max(-half,Math.min(half,v));
    for(const q of want){if(this.tiles.has(q)||made&&!all)continue;const[a,b]=at(q),near=all||spots.some(p=>p.x>a*S-9&&p.x<a*S+S+9&&p.z>b*S-9&&p.z<b*S+S+9);let r=this.row;if(r?.q!==q){if(r&&!near&&want.has(r.q)&&!this.tiles.has(r.q))continue;r={q,x:0,h:new Float32Array((N+1)*(N+1))};if(!near||!this.row)this.row=r;}
      const h=r.h;for(let n=near?99:5;r.x<=N&&n>0;n--,r.x++)for(let z=0;z<=N;z++)h[r.x*(N+1)+z]=H.h(cut(a*S+r.x*k),cut(b*S+z*k));if(r.x<=N){made++;continue;}if(this.row===r)this.row=null;
      const c=this.w.createCollider(RAPIER.ColliderDesc.heightfield(N,N,h,{x:S,y:1,z:S}).setTranslation((a+.5)*S,0,(b+.5)*S).setFriction(1).setCollisionGroups(grp(G.STATIC,G.ALL)));this.map.set(c.handle,{t:'ground'});this.tiles.set(q,c);made++;}
    // only the call of every frame knows all the places that need ground: the one for a single car must not take it away from under the others
    if(!all&&this.tiles.size>want.size+6)for(const[q,c]of this.tiles)if(!want.has(q)){this.drop(c);this.tiles.delete(q);}}
  under(p){return this.tiles.has(Math.floor(p.x/80)*4096+Math.floor(p.z/80));}
  drop(c){this.map.delete(c.handle);this.w.removeCollider(c,false);}
  desc(k,s,round){k=k||'box';
    if(k==='cyl'||k==='cone')return Math.abs(s[0]-s[2])<.02?RAPIER.ColliderDesc.cylinder(s[1]/2,s[0]/2):RAPIER.ColliderDesc.cuboid(s[0]/2,s[1]/2,s[2]/2);
    if(k==='sph')return Math.max(...s)-Math.min(...s)<.03?RAPIER.ColliderDesc.ball(s[0]/2):RAPIER.ColliderDesc.cuboid(s[0]*.42,s[1]*.42,s[2]*.42);
    if(k==='wedge'){const a=s[0]/2,b=s[1]/2,c=s[2]/2;return RAPIER.ColliderDesc.convexHull(new Float32Array([-a,-b,-c,a,-b,-c,-a,b,-c,-a,-b,c,a,-b,c,-a,b,c]))||RAPIER.ColliderDesc.cuboid(a,b,c);}
    return RAPIER.ColliderDesc.cuboid(Math.max(.004,s[0]/2),Math.max(.004,s[1]/2),Math.max(.004,s[2]/2));}
  // Static collider for a piece entity e {p, wm: world matrix without scale}
  addStatic(e){if(e.col||e.dead||e.body||e.p.nocol)return;const d=this.desc(e.p.k,e.p.s);e.quat(Q);d.setTranslation(e.wp.x,e.wp.y,e.wp.z).setRotation(Q).setFriction(.8).setCollisionGroups(grp(e.low?G.LOW:G.STATIC,G.ALL));e.col=this.w.createCollider(d);this.map.set(e.col.handle,e);}
  dropCol(e){if(e.col){this.map.delete(e.col.handle);this.w.removeCollider(e.col,false);e.col=null;}}
  fixed(k,s,p,r,ent,yaw=0,g=G.STATIC){E.set(...(r||[0,0,0]),'YXZ');Q.setFromEuler(E);if(yaw)Q.premultiply(Q2.setFromAxisAngle(V.set(0,1,0),yaw));const c=this.w.createCollider(this.desc(k,s).setTranslation(p[0],p[1],p[2]).setRotation(Q).setCollisionGroups(grp(g,G.ALL)));this.map.set(c.handle,ent);return c;}
  dynamic(pos,quat,shapes,mass,ent,{vel,ang,debris=true,ccd=false,damp=.12,bounce=.15,small=false}={}){
    const b=this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(pos.x,pos.y,pos.z).setRotation(quat).setLinearDamping(damp).setAngularDamping(.35).setCcdEnabled(ccd));
    if(vel)b.setLinvel(vel,true);if(ang)b.setAngvel(ang,true);ent.small=small;let vol=0;for(const s of shapes)vol+=Math.max(1e-5,s.s[0]*s.s[1]*s.s[2]);
    ent.cols=shapes.map(s=>{const d=this.desc(s.k,s.s).setDensity(mass/vol).setFriction(.75).setRestitution(bounce).setCollisionGroups(debris?grp(G.DEBRIS,G.ALL&~G.CAR&~(small?G.DEBRIS:0)):grp(G.STATIC,G.ALL));if(s.p)d.setTranslation(...s.p);if(s.q)d.setRotation(s.q);const c=this.w.createCollider(d,b);this.map.set(c.handle,ent);return c;});return b;}
  carHits(ent){for(const c of ent.cols||[])c.setCollisionGroups(grp(G.DEBRIS,G.ALL&~(ent.small?G.DEBRIS:0)));}
  kill(ent){if(!ent.body)return;for(const c of ent.cols||[])this.map.delete(c.handle);this.w.removeRigidBody(ent.body);ent.body=null;ent.cols=null;}
  // Colliders exist only near the player; past them the pieces themselves are tested (stream.js)
  ray(o,d,max,skip){const h=this.w.castRayAndGetNormal(new RAPIER.Ray(o,d),max,true,undefined,undefined,undefined,undefined,c=>{const e=this.map.get(c.handle);return !(e&&(e.t==='player'||e===skip));});const far=this.stream?.ray(o,d,h?h.timeOfImpact:max);if(far&&far.e!==skip)return far;if(!h)return null;const t=h.timeOfImpact;return{t,p:new THREE.Vector3(o.x+d.x*t,o.y+d.y*t,o.z+d.z*t),n:new THREE.Vector3(h.normal.x,h.normal.y,h.normal.z),e:this.map.get(h.collider.handle),c:h.collider};}
  around(p,r,f){this.w.collidersWithAabbIntersectingAabb(p,{x:r,y:r,z:r},c=>{const e=this.map.get(c.handle);if(e)f(e,c);return true;});}
  obb(p,q,h,f){this.w.intersectionsWithShape(p,q,new RAPIER.Cuboid(h[0],h[1],h[2]),c=>{const e=this.map.get(c.handle);if(e)f(e,c);return true;});}
  makePlayer(p){const b=this.w.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x,p.y+.9,p.z));const c=this.w.createCollider(RAPIER.ColliderDesc.capsule(.57,.25).setTranslation(0,-.06,0).setCollisionGroups(grp(G.PLAYER,G.ALL)),b);this.map.set(c.handle,{t:'player'});return{b,c};}
  // A door at rest is fixed (it is only kinematic while it swings): walking along a kinematic body holds the player as if by glue
  door(d){const b=this.w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...d.wp).setRotation(d.q()));const c=this.w.createCollider(RAPIER.ColliderDesc.cuboid(d.d.w/2,d.d.h/2,(d.d.t||.045)/2).setTranslation(d.d.w/2,d.d.h/2,0).setCollisionGroups(grp(G.DOOR,G.ALL)),b);this.map.set(c.handle,d);return{b,c};}
  vehicle(v,x,y,z,yaw){const[w,h,l]=v.size,R=v.wheelRadii||[0,0,0,0].fill(v.wheelR);
    const b=this.w.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,y,z).setRotation(Q.setFromAxisAngle(V.set(0,1,0),yaw)).setLinearDamping(.05).setAngularDamping(.6).setCcdEnabled(true).setCanSleep(true));
    const g=grp(G.CAR,G.ALL&~G.LOW),lo=v.wheelR*.75,mid=h*.56;const ent={t:'car',v};
    const cs=v.hull?v.hull(RAPIER):[RAPIER.ColliderDesc.roundCuboid(w/2-.1,(mid-lo)/2-.08,l/2-.12,.08).setTranslation(0,(mid+lo)/2,0).setMass(v.mass*.92),RAPIER.ColliderDesc.roundCuboid(w/2-.22,(h-mid)/2-.05,l*.2,.05).setTranslation(0,(h+mid)/2-.03,l*.06).setMass(v.mass*.08)];
    for(const d of cs){const c=this.w.createCollider(d.setFriction(.35).setRestitution(.1).setCollisionGroups(g),b);this.map.set(c.handle,ent);}
    const inertia=v.mass;b.setAdditionalMassProperties(v.mass*.25,{x:0,y:lo*.6,z:0},{x:inertia*.25,y:inertia*.35,z:inertia*.12},{x:0,y:0,z:0,w:1},true);
    const c=this.w.createVehicleController(b);c.indexUpAxis=1;c.setIndexForwardAxis=2;const S=v.susp||{rest:.22,stiff:32,comp:2.6,relax:3.4,travel:.22,force:14},rest=S.rest;
    v.wheelPos.forEach((p,i)=>{c.addWheel({x:p[0],y:p[1]+rest*.75,z:p[2]},{x:0,y:-1,z:0},{x:-1,y:0,z:0},rest,R[i]);c.setWheelSuspensionStiffness(i,S.stiff);c.setWheelSuspensionCompression(i,S.comp);c.setWheelSuspensionRelaxation(i,S.relax);c.setWheelMaxSuspensionTravel(i,S.travel);c.setWheelMaxSuspensionForce(i,v.mass*S.force);c.setWheelFrictionSlip(i,i<2?1.9:1.75);c.setWheelSideFrictionStiffness(i,.95);});
    v.cols=[...Array(b.numColliders())].map((_,i)=>b.collider(i));return{b,c,ent};}
}
