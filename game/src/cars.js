// Parked cars: real ones near the player, light shells further away, driven or hurt ones remembered.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {makeVehicle,VEHICLE_KINDS} from './vehicles.js';
const COL={trim:'#1c1d1e',interior:'#1a1816',glass:'#0b1013',head:'#c9cac4',tail:'#6e1410',beaconR:'#b01810',beaconB:'#1830b0',wheel:'#17181a'};
function shell(v,cell){ // merge vertices that share a small cube, drop what collapses
  const out=[{P:[],I:[]},{P:[],I:[],C:[]}],c=new THREE.Color(),q=new THREE.Vector3();v.group.updateMatrixWorld(true);
  v.group.traverse(o=>{if(!o.isMesh||o.name==='interior')return;const paint=o.name==='paint'?0:1,D=out[paint],g=o.geometry,pa=g.attributes.position,ix=g.index.array,M=new Map(),sum=[],id=new Int32Array(pa.count);c.set(COL[o.name]||COL.wheel);const cs=o.name==='trim'||!COL[o.name]?cell*1.25:cell;
    for(let i=0;i<pa.count;i++){q.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);const k=Math.round(q.x/cs)+','+Math.round(q.y/cs)+','+Math.round(q.z/cs);let j=M.get(k);if(j===undefined){M.set(k,j=sum.length);sum.push([0,0,0,0]);}id[i]=j;const s=sum[j];s[0]+=q.x;s[1]+=q.y;s[2]+=q.z;s[3]++;}
    const b=D.P.length/3,seen=new Set();for(const s of sum){D.P.push(s[0]/s[3],s[1]/s[3],s[2]/s[3]);D.C?.push(c.r,c.g,c.b);}for(let i=0;i<ix.length;i+=3){const a=id[ix[i]],e=id[ix[i+1]],f=id[ix[i+2]];if(a===e||e===f||a===f)continue;const k=[a,e,f].sort((x,y)=>x-y).join();if(seen.has(k))continue;seen.add(k);D.I.push(b+a,b+e,b+f);}});
  return out.map(D=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(D.P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(D.P.length/3*2),2));if(D.C)g.setAttribute('color',new THREE.Float32BufferAttribute(D.C,3));g.setIndex(D.I);g.computeVertexNormals();return g;});
}
export class Cars{
  // make(v,rec) gives a vehicle its body; drop(v) takes it away; adopt(group) prepares its materials
  constructor(W,scene,list,adopt,make,drop){Object.assign(this,{W,scene,make,drop,adopt});this.R=W.q.low?34:58;this.far=W.q.low?120:300;this.pool={};this.kinds={};this.paint=new Map();this.busy=false;
    this.recs=list.map((c,i)=>({...c,i,v:null}));for(const r of this.recs)r.hex=r.color;}
  *warm(){const low=this.W.q.low,used=new Set(this.recs.map(r=>r.kind));for(const k of VEHICLE_KINDS){const v=makeVehicle(k);yield;if(!v)continue;this.adopt(v.group);v.hex0='#'+v.meshes.paint.material.color.getHexString();(this.pool[k]=[]).push(v);if(!used.has(k))continue;const[a,b]=shell(v,low?.17:.115);yield;
      const n=this.recs.filter(r=>r.kind===k).length+12,mk=(g,m)=>{const i=new THREE.InstancedMesh(g,patch(new THREE.MeshStandardMaterial(m),'plain'),n);i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);i.frustumCulled=false;i.castShadow=i.receiveShadow=true;i.count=0;i.visible=false;this.scene.add(i);return i;};
      const p=mk(a,{roughness:.42,metalness:.22,side:THREE.DoubleSide}),t=mk(b,{vertexColors:true,roughness:.45,side:THREE.DoubleSide});p.setColorAt(0,new THREE.Color());this.kinds[k]={p,t,l:[],key:'',base:v.hex0};this.tris=(this.tris||0)+(a.index.count+b.index.count)/3;
      for(let i=0;i<(low?1:2)&&/sedan|wagon|pickup|van/.test(k);i++){const u=makeVehicle(k);this.adopt(u.group);u.hex0=v.hex0;this.pool[k].push(u);yield;}}}
  color(v,hex){const m=v.meshes.paint;hex=hex||v.hex0;const k=v.kind+hex;let q=this.paint.get(k);if(!q){q=m.material.clone();q.color.set(hex);patch(q,'plain',{});this.paint.set(k,q);}m.material=q;}
  get(kind,hex){const v=this.pool[kind]?.pop()||(()=>{const v=makeVehicle(kind);this.adopt(v.group);v.hex0=this.pool[kind]?.hex0||'#'+v.meshes.paint.material.color.getHexString();return v;})();this.color(v,hex);return v;}
  add(r){const old=r.v0;r.v0=null;const v=old||this.get(r.kind,r.hex);r.v=v;v.rec=r;this.make(v,r);return v;}
  leave(v){const r=v.rec;const t=v.body3.translation(),q=v.body3.rotation();r.x=t.x;r.y=t.y;r.z=t.z;r.q={x:q.x,y:q.y,z:q.z,w:q.w};r.hp=v.hp;r.v=null;this.drop(v);if(v.hp<299||v.wreck||v.on)r.v0=v;else(this.pool[v.kind]||(this.pool[v.kind]=[])).push(v);}
  remove(v){this.leave(v);this.recs.splice(this.recs.indexOf(v.rec),1);}
  // Every dented, burnt or drowned car as new, and back on its wheels
  repair(){const W=this.W;for(const r of this.recs){const v=r.v||r.v0;if(!v)continue;const hurt=v.hp<299||v.wreck||v.burnt||v.flood,up=v.q?1-2*(v.q.x*v.q.x+v.q.z*v.q.z):1;if(!hurt&&up>.8)continue;if(r.wreck)continue;const live=!!r.v&&v!==W.drive;if(live)this.leave(v);
      if(v.burnt){r.v0=null;v.group.traverse(o=>{if(o.isMesh)o.geometry.dispose();});}else{v.fix();v.hp=300;v.wreck=0;v.flood=0;v.fuse=v.fire=0;if(v!==W.drive){v.on=false;r.v0=null;this.pool[v.kind].push(v);}}
      r.hp=300;if(up<.8&&v!==W.drive){const f=new THREE.Vector3(0,0,-1).applyQuaternion(v.q);r.yaw=Math.atan2(-f.x,-f.z);r.q=null;r.y=W.ter.h(r.x,r.z)+.15;}}}
  update(cam,fx,fz,cone,ahead){const P=this.W.drive?this.W.drive.pos:this.W.player.p;let best=null,bd=1e9,ch=0;for(const k in this.kinds)this.kinds[k].l.length=0;
    for(const r of this.recs){if(r.v){const p=r.v.pos;if(r.v!==this.W.drive&&Math.hypot(p.x-P.x,p.z-P.z)>this.R+14&&ahead.every(a=>Math.hypot(p.x-a.x,p.z-a.z)>40))this.leave(r.v);continue;}
      let d=Math.hypot(r.x-P.x,r.z-P.z);for(const a of ahead)d=Math.min(d,Math.hypot(r.x-a.x,r.z-a.z)+14);if(d<this.R&&d<bd){bd=d;best=r;}
      const dx=r.x-cam.x,dz=r.z-cam.z,e=Math.hypot(dx,dz);if(e<this.far&&(e<25||(dx*fx+dz*fz)/e>cone-3/e))this.kinds[r.kind]?.l.push(r);}
    if(best)this.add(best);const m=T0,q=Q0;
    for(const k in this.kinds){const K=this.kinds[k];let key='';for(const r of K.l)key+=r.i+',';if(key===K.key)continue;K.key=key;let i=0;for(const r of K.l){m.compose(V0.set(r.x,r.y,r.z),r.q?q.copy(r.q):q.setFromAxisAngle(UP,r.yaw),ONE);K.p.setMatrixAt(i,m);K.t.setMatrixAt(i,m);K.p.setColorAt(i,C0.set(r.v0?.wreck?'#0a0a0a':r.hex||K.base));i++;}
      for(const x of[K.p,K.t]){x.count=i;x.visible=i>0;x.instanceMatrix.clearUpdateRanges();x.instanceMatrix.addUpdateRange(0,i*16);x.instanceMatrix.needsUpdate=true;}K.p.instanceColor.needsUpdate=true;}}
}
const T0=new THREE.Matrix4(),Q0=new THREE.Quaternion(),V0=new THREE.Vector3(),C0=new THREE.Color(),ONE=new THREE.Vector3(1,1,1),UP=new THREE.Vector3(0,1,0);
