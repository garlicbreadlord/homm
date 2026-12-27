// Parked cars (alt: those with a model from Blender, see Stand.cars): real ones near the player, light shells further away, driven or hurt ones remembered.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {makeVehicle,VEHICLE_KINDS} from './vehicles.js';
const COL={trim:'#1c1d1e',interior:'#1a1816',glass:'#0b1013',head:'#c9cac4',tail:'#6e1410',beaconR:'#b01810',beaconB:'#1830b0',wheel:'#17181a'};
function shell(v,cell){ // merge vertices that share a small cube, drop what collapses
  const out=[{P:[],I:[]},{P:[],I:[],C:[]}],c=new THREE.Color(),q=new THREE.Vector3();v.group.updateMatrixWorld(true);
  v.group.traverse(o=>{if(!o.isMesh||o.name==='interior')return;const paint=o.name==='paint'?0:1,D=out[paint],g=o.geometry,pa=g.attributes.position,ix=g.index.array,M=new Map(),sum=[],id=new Int32Array(pa.count);c.set(COL[o.name]||COL.wheel);const cs=o.name==='trim'||!COL[o.name]?cell*1.25:cell;
    for(let i=0;i<pa.count;i++){q.fromBufferAttribute(pa,i).applyMatrix4(o.matrixWorld);const k=Math.round(q.x/cs)+','+Math.round(q.y/cs)+','+Math.round(q.z/cs);let j=M.get(k);if(j===undefined){M.set(k,j=sum.length);sum.push([0,0,0,0]);}id[i]=j;const s=sum[j];s[0]+=q.x;s[1]+=q.y;s[2]+=q.z;s[3]++;}
    const b=D.P.length/3,seen=new Set();for(const s of sum){D.P.push(s[0]/s[3],s[1]/s[3],s[2]/s[3]);D.C?.push(c.r,c.g,c.b);}for(let i=0;i<ix.length;i+=3){const a=id[ix[i]],e=id[ix[i+1]],f=id[ix[i+2]];if(a===e||e===f||a===f)continue;const k=[a,e,f].sort((x,y)=>x-y).join();if(seen.has(k))continue;seen.add(k);D.I.push(b+a,b+e,b+f);}});
  // body paint and the rest in one mesh; the 4th colour value marks what takes the car's own colour
  const[a,b]=out,n=a.P.length/3,g=new THREE.BufferGeometry(),C=[];for(let i=0;i<n;i++)C.push(1,1,1,1);for(let i=0;i<b.C.length;i+=3)C.push(b.C[i],b.C[i+1],b.C[i+2],0);
  g.setAttribute('position',new THREE.Float32BufferAttribute([...a.P,...b.P],3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(C.length/2),2));g.setAttribute('aCol',new THREE.Float32BufferAttribute(C,4));g.setIndex([...a.I,...b.I.map(i=>i+n)]);g.computeVertexNormals();return g;
}
const farMat=()=>{const m=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.43,metalness:.22,side:THREE.DoubleSide}),'plain',{CARFAR:1},{},{key:'carfar',vp:'attribute vec4 aCol;attribute vec3 aTone;varying vec4 vCar;\n',vert:'vCar=vec4(mix(aCol.rgb,aTone,aCol.a),aCol.a);\n',fp:'varying vec4 vCar;\n',nrm:'diffuseColor.rgb=vCar.rgb;gMetal*=vCar.a;\n'});return m;};
export class Cars{
  // make(v,rec) gives a vehicle its body; drop(v) takes it away; adopt(group) prepares its materials
  constructor(W,scene,list,adopt,make,drop){Object.assign(this,{W,scene,make,drop,adopt});this.R=W.q.low?34:58;this.Rm=W.q.low?34:48;/* the traffic costs more than a parked car */this.far=W.q.low?120:300;this.mid=W.q.low?45:95;this.pool={};this.kinds={};this.paint=new Map();this.busy=false;
    this.recs=list.map((c,i)=>({...c,i,v:null}));for(const r of this.recs)r.hex=r.color;}
  *warm(){const low=this.W.q.low,used=new Set(this.recs.map(r=>r.kind));for(const k of VEHICLE_KINDS){const v=makeVehicle(k);yield;if(!v)continue;this.adopt(v.group);v.hex0??='#'+v.meshes.paint.material.color.getHexString();(this.pool[k]=[]).push(v);if(!used.has(k)&&v.own!=='air')continue;const Y=this.alt?.[k],sv=v.plain&&!Y?v.plain():v,X=Y?{geo:Y.geo(),mat:Y.mat}:v.far?.(),a=X?X.geo:shell(sv,low?.2:.115);yield;const b=X?X.geo.clone():shell(sv,.3);yield;
      const n=this.recs.filter(r=>r.kind===k).length+12,mt=X?X.mat:this.mat||(this.mat=farMat()),mk=(g,cast,m=mt)=>{const i=new THREE.InstancedMesh(g,m,n);i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);i.frustumCulled=false;i.castShadow=cast;i.receiveShadow=true;i.count=0;i.visible=false;if(cast)i.layers.set(1);else g.setAttribute('aTone',i.tone=new THREE.InstancedBufferAttribute(new Float32Array(n*3),3));this.scene.add(i);return i;};
      // three lists: shells, coarser shells further off, and what throws a shadow into the wide sun cascades (real cars nearby too)
      this.kinds[k]={m:[mk(a),mk(b)],sh:low?[mk(b,1)]:[mk(b,1),mk(b,1)],l:[[],[]],key:[0,0],base:v.hex0,wake:v.wake,big:v.own==='air'?v.size[2]+v.size[1]:0};this.kinds[k].sh.forEach((m,i)=>m.layers.set(i+2));this.tris=(this.tris||0)+a.index.count/3;
      for(let i=0;i<(low?1:2)&&/sedan|wagon|pickup|van|hatchback|offroader/.test(k);i++){const u=makeVehicle(k);this.adopt(u.group);u.hex0=v.hex0;this.pool[k].push(u);yield;}}}
  // Crashed cars are bent at the start: it takes too long on the way
  bend(){for(const r of this.recs)if(r.wreck&&!r.bent){const v=this.get(r.kind,r.hex);this.dent(v);r.bent=1;r.v0=v;}}
  color(v,hex){if(v.setPaint)return v.setPaint(hex);const m=v.meshes.paint;hex=hex||v.hex0;if(v.tint)return v.tint(hex);const k=v.kind+hex;let q=this.paint.get(k);if(!q){q=m.material.clone();q.color.set(hex);patch(q,'plain',{});this.paint.set(k,q);}m.material=q;for(const o of v.more||[])o.material=q;}
  get(kind,hex){const v=this.pool[kind]?.pop()||(()=>{const v=makeVehicle(kind);this.adopt(v.group);v.hex0??=this.pool[kind]?.hex0||'#'+v.meshes.paint.material.color.getHexString();return v;})();this.color(v,hex);return v;}
  add(r){const old=r.v0;r.v0=null;const v=old||this.get(r.kind,r.hex);r.v=v;v.rec=r;if(v.tint)r.tint=v.tint;this.make(v,r);return v;}
  leave(v){const r=v.rec;const t=v.body3.translation(),q=v.body3.rotation();r.x=t.x;r.y=t.y;r.z=t.z;r.q={x:q.x,y:q.y,z:q.z,w:q.w};r.hp=v.hp;r.v=null;this.drop(v);if(r.man)v.on=false;/* from the traffic: the next one is parked */if(v.hp<299||v.wreck||v.on)r.v0=v;else(this.pool[v.kind]||(this.pool[v.kind]=[])).push(v);}
  // takes a car, or its record
  remove(v){const r=v.rec||v,i=this.recs.indexOf(r);if(r.v)this.leave(r.v);if(i>=0)this.recs.splice(i,1);}
  // Every dented, burnt or drowned car as new, and back on its wheels
  repair(){const W=this.W;for(const r of this.recs){const v=r.v||r.v0;if(!v)continue;if(v.flat){if(r.v)this.leave(v);W.army.unsquash(v);}const hurt=v.hp<299||v.wreck||v.burnt||v.flood,up=v.q?1-2*(v.q.x*v.q.x+v.q.z*v.q.z):1;if(!hurt&&up>.8)continue;if(r.wreck)continue;const live=!!r.v&&v!==W.drive;if(live)this.leave(v);
      if(v.burnt){r.v0=null;v.group.traverse(o=>{if(o.isMesh)o.geometry.dispose();});}else{v.fix();v.hp=300;v.wreck=0;v.flood=0;v.fuse=v.fire=0;if(v!==W.drive){v.on=false;r.v0=null;const p=this.pool[v.kind]||(this.pool[v.kind]=[]);if(!p.includes(v))p.push(v);}} /* a tipped car without a dent is back in the pool already, and must not be there twice */
      r.hp=300;if(r.hue&&v!==W.drive)r.bl=1;if(up<.8&&v!==W.drive){const f=new THREE.Vector3(0,0,-1).applyQuaternion(v.q);r.yaw=Math.atan2(-f.x,-f.z);r.q=null;r.y=W.ter.h(r.x,r.z)+.15;}}}
  update(cam,fx,fz,cone,ahead){const P=this.W.drive?this.W.drive.pos:this.W.player.p;let best=null,bd=1e9,ch=0;for(const k in this.kinds)for(const l of this.kinds[k].l)l.length=0;
    for(const r of this.recs){if(r.v){const p=r.v.pos;if(r.v!==this.W.drive&&!r.v.aloft&&hyp(p.x-P.x,p.z-P.z)+Math.max(0,P.y-p.y-25)>(r.man?this.Rm+8:this.R+14)&&(P.y-p.y>40||clear(p,ahead)))this.leave(r.v);continue;}
      let d=hyp(r.x-P.x,r.z-P.z);for(const a of ahead)d=Math.min(d,hyp(r.x-a.x,r.z-a.z)+14);d+=Math.max(0,P.y-r.y-25);/* from high up in the air the light shapes will do */if(d<(r.man?this.Rm:this.R)&&d<bd){bd=d;best=r;}
      const dx=r.x-cam.x,dz=r.z-cam.z,e=hyp(dx,dz),big=this.kinds[r.kind]?.big||0;if(e<(big?this.far*3:this.far)&&(e<25+big||(dx*fx+dz*fz)/e>cone-(3+big*.5)/e)&&!(e>30&&this.W.stream?.masked(r.x,r.z,2.6,r.y+(big?big*.3:/bus|truck/.test(r.kind)?3.2:1.8))))this.kinds[r.kind]?.l[e<this.mid+big*4?0:1].push(r);}
    if(best){this.add(best);this.W.prims.fresh=1;}
    for(const k in this.kinds){const K=this.kinds[k];for(let q=0;q<2;q++){const L=K.l[q],x=K.m[q];let key=L.length;for(const r of L)key=(Math.imul(key,31)+(r.id||(r.id=++ID))*4+(r.v0?.wreck?2:0)+(r.q?1:0)+(r.bl?0:7)+(r.tick||0)*8)|0;if(key!==K.key[q]){K.key[q]=key;if(L.length)K.wake?.();L.forEach((r,i)=>{x.setMatrixAt(i,this.mtx(r));C0.set(r.v0?.wreck?'#0a0a0a':r.tint||r.hex||K.base).toArray(x.tone.array,i*3);});this.up(x,L.length);x.tone.needsUpdate=true;}}}}
  mtx(r){const v=r.v;return v?T0.compose(V0.copy(v.group.position),v.group.quaternion,S0):T0.compose(V0.set(r.x,r.y,r.z),r.q?Q0.copy(r.q):Q0.setFromAxisAngle(UP,r.yaw),ONE);}
  up(x,n){x.count=n;x.visible=n>0;x.instanceMatrix.clearUpdateRanges();x.instanceMatrix.addUpdateRange(0,n*16);x.instanceMatrix.needsUpdate=true;}
  // Cars that shade sun cascade i (1 and up; the nearest cascade uses the real ones)
  cascade(i,c){if(!i)return;for(const k in this.kinds)this.kinds[k].n=0;for(const r of this.recs){const K=this.kinds[r.kind];if(!K)continue;const p=r.v?r.v.pos:r;if(hyp(p.x-c.eye.x,p.z-c.eye.z)<this.far&&c.hit(p.x,p.y+.7,p.z,3+K.big*.5)&&K.n<K.sh[i-1].instanceMatrix.count)K.sh[i-1].setMatrixAt(K.n++,this.mtx(r));}
    for(const k in this.kinds){const K=this.kinds[k];this.up(K.sh[i-1],K.n);}}
}
const hyp=(a,b)=>Math.sqrt(a*a+b*b),clear=(p,l)=>{for(const a of l)if(hyp(p.x-a.x,p.z-a.z)<=40)return false;return true;};let ID=0;const T0=new THREE.Matrix4(),Q0=new THREE.Quaternion(),V0=new THREE.Vector3(),C0=new THREE.Color(),ONE=new THREE.Vector3(1,1,1),S0=new THREE.Vector3(.95,.96,.95),UP=new THREE.Vector3(0,1,0);
