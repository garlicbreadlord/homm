// Street clutter from Blender near the player: trash cans, hydrants, meters, benches, dumpsters, what hangs on walls and lies in gutters.
// The plain pieces of world.js stay the thing that is stood on, hit and driven into; here they are hidden and a model drawn in their place.
//   near   instanced, one draw per kind that is in view range
//   far    every simple one together in one mesh (this.soup), rebuilt when the set changes; it also throws the shadows further off
//   loose  knocked over: one mesh each with its own shape, which bends where it was struck
import * as THREE from 'three';
import {patch} from './shaders.js';
import {dentGeo,ownGeo} from './dent.js';
const V3=THREE.Vector3,E=new THREE.Euler(),M0=new THREE.Matrix4(),M1=new THREE.Matrix4(),v0=new V3(),v1=new V3(),Q0=new THREE.Quaternion(),hyp=Math.hypot;
// m: the model, r: how far it is drawn in full, yaw: how the coded one stands to it, bend: how easily it bends
export const KIND={bin:{m:'trash_can',r:17,bend:1},hydrant:{m:'hydrant',r:18,bend:0},newsbox:{m:'news_box',r:20,bend:.6},meter:{m:'parking_meter',r:15,bend:.7},bench:{m:'bench',r:20,bend:.3},bike:{m:'bicycle',r:15,yaw:Math.PI/2,bend:1},dumpster:{m:'dumpster',r:26,bend:.35},aframe:{m:'sidewalk_sign',r:16,bend:0},gasmeter:{m:'gas_meter',r:14,bend:.7},windowac:{m:'air_conditioner',r:20,bend:.6},woodcrates:{m:'crates',r:18,bend:.2},can:{m:'litter_can',lit:1,bend:.4},cup:{m:'litter_cup',lit:1,bend:.4},wad:{m:'litter_paper',lit:1,bend:0},
  // own: its own picture and its own draws, see scenery.js
  deadtree:{m:'dead_tree',own:1},swamptree:{m:'swamp_tree',own:1},standstone:{m:'standing_stone',own:1},sundial:{m:'sundial',own:1},sundialf:{m:'sundial_fallen',own:1},bonepile:{m:'bone_pile',own:1},eggsacs:{m:'egg_sacs',own:1},riftarch:{m:'rift_arch',own:1},cattails:{m:'reeds',own:1},newsstand:{m:'newsstand',own:1},subway:{m:'subway',own:1},fishboat:{m:'fishboat',own:1},tug:{m:'tug',own:1},dockcrane:{m:'crane',own:1},cov_barrier:{m:'cov_barrier',own:1},cov_pallets:{m:'cov_pallets',own:1},cov_dumpster:{m:'cov_dumpster',own:1},cov_wreck:{m:'cov_wreck',own:1}};
const NEARS=Object.keys(KIND).filter(k=>!KIND[k].lit&&!KIND[k].own),LIT=24;
// From the first piece of a prop to the whole model: undo that piece's own place and turn
export function rel(mk,sc,out){const r=mk.r||[0,0,0];out.makeRotationFromEuler(E.set(r[0],r[1],r[2],'YXZ')).invert().multiply(M1.makeTranslation(-mk.p[0]*sc,-mk.p[1]*sc,-mk.p[2]*sc));const y=KIND[mk.k].yaw;if(y)out.multiply(M1.makeRotationY(y));return out.scale(v1.set(sc,sc,sc));}
export class Clutter{
  constructor(W,scene,M,tex,AO){this.W=W;this.scene=scene;this.M=M;this.sites=[];this.k=0;this.key='';this.loose=new Map();this.jets=[];this.own=[];this.low=W.q.low;
    this.geo=k=>M.geo('s.'+k,'color2');this.far=k=>this.geo(M.has('s.'+k+'_far')?k+'_far':k);
    const mat=this.mat=patch(new THREE.MeshStandardMaterial({map:tex('street_c',1),normalMap:tex('street_n'),roughnessMap:tex('street_r'),metalnessMap:tex('street_r'),roughness:1,metalness:1}),'plain',{},{},AO);
    this.near={};for(const k of NEARS){const i=new THREE.InstancedMesh(this.geo(KIND[k].m),mat,24);i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);i.count=0;i.visible=false;i.frustumCulled=false;i.castShadow=i.receiveShadow=true;i.layers.mask=3;scene.add(i);this.near[k]=i;}
    this.cap=0;this.soup=new THREE.Mesh(new THREE.BufferGeometry(),mat);this.shade=new THREE.Mesh(new THREE.BufferGeometry(),mat);for(const m of[this.soup,this.shade]){m.frustumCulled=false;m.visible=false;scene.add(m);}this.soup.receiveShadow=this.shade.castShadow=true;this.soup.layers.mask=1;this.shade.layers.mask=6;this.grow(9000);}
  grow(n){this.cap=n;this.ic=n*2;const A=(s,T=Float32Array)=>{const a=new THREE.BufferAttribute(new T(n*s),s);a.setUsage(THREE.DynamicDrawUsage);return a;};this.at={position:A(3),normal:A(3),uv:A(2),color2:A(4)};this.ix=new THREE.BufferAttribute(new Uint32Array(this.ic),1);this.ix.setUsage(THREE.DynamicDrawUsage);for(const m of[this.soup,this.shade]){m.geometry.dispose();const g=m.geometry=new THREE.BufferGeometry();for(const k in this.at)g.setAttribute(k,this.at[k]);g.setIndex(this.ix);g.boundingSphere=new THREE.Sphere(new V3(),1e5);}}
  show(B,v){for(const b of B.blocks)if(b)this.W.prims.show(b,v);this.W.prims.fresh=1;}
  // Which sites near by have a model, and are they still whole?
  scan(){const L=this.sites;L.length=0;for(const B of this.W.buildings){if(!B.isProp||!B.ready)continue;const mk=B.ps[0].mk;if(mk&&KIND[mk.k]&&B.ps[0].c===mk.c)L.push(B);}}
  update(){const W=this.W,t=W.t,dt=Math.min(.1,Math.max(0,t-(this.t||t)));this.t=t;if(this.k++%6===0||W.jumped)this.scan();const cam=W.cam.position;let key=0,n=0;this.own.length=0;
    for(const B of this.sites){if(B.out)continue;const bad=B.dead&&B.dead.some(v=>v);if(bad){if(B.mdl){B.mdl=0;this.show(B,1);this.lost(B);}continue;}
      if(!B.mdl){B.mdl=1;this.show(B,0);if(!B.mm){const p=B.ps[0];B.mm=new THREE.Matrix4().copy(B.ent(0).wm).multiply(rel(p.mk,p.s[0]/p.mk.s,M0));}}
      const K=KIND[B.ps[0].mk.k],d=hyp(B.x-cam.x,B.y-cam.y,B.z-cam.z);if(K.own){this.own.push(B);continue;}const z=K.lit?(d<LIT+(B.lod?2:0)?2:0):d<K.r+(B.lod===1?1.5:0)?1:2;B.lod=z;n++;key=(Math.imul(key,31)+(B.cid||(B.cid=++ID))*4+z)|0;}
    key=key+':'+n;if(key!==this.key){this.key=key;this.fill();}
    this.knocked(dt);if(this.jets.length)this.spray(dt);this.kick();this.walls();}
  fill(){const N={};for(const k of NEARS)N[k]=0;let nv=0,ni=0,first=0;const A=[],Z=[];
    for(const B of this.sites){if(B.out||!B.mdl||!B.lod||KIND[B.ps[0].mk.k].own)continue;const k=B.ps[0].mk.k;if(B.lod===1){const m=this.near[k];if(N[k]<24)m.setMatrixAt(N[k]++,B.mm);Z.push(B);}else A.push(B);}
    for(const k of NEARS){const m=this.near[k];if(!N[k]&&!m.count)continue;m.count=N[k];m.visible=N[k]>0;m.instanceMatrix.needsUpdate=true;}
    for(const B of A.concat(Z)){const g=this.far(KIND[B.ps[0].mk.k].m);nv+=g.attributes.position.count;ni+=g.index.count;}if(nv>this.cap||ni>this.ic)this.grow(Math.ceil(Math.max(nv,ni/2)*1.4));
    const P=this.at.position.array,R=this.at.normal.array,T=this.at.uv.array,C=this.at.color2.array,I=this.ix.array;let v=0,q=0;
    for(const L of[A,Z]){for(const B of L){const g=this.far(KIND[B.ps[0].mk.k].m),a=g.attributes,p=a.position.array,r=a.normal.array,e=B.mm.elements,c=a.position.count,sc=1/hyp(e[0],e[1],e[2]);for(let i=0,j=v*3;i<c*3;i+=3,j+=3){const x=p[i],y=p[i+1],z=p[i+2],nx=r[i],ny=r[i+1],nz=r[i+2];P[j]=e[0]*x+e[4]*y+e[8]*z+e[12];P[j+1]=e[1]*x+e[5]*y+e[9]*z+e[13];P[j+2]=e[2]*x+e[6]*y+e[10]*z+e[14];R[j]=(e[0]*nx+e[4]*ny+e[8]*nz)*sc;R[j+1]=(e[1]*nx+e[5]*ny+e[9]*nz)*sc;R[j+2]=(e[2]*nx+e[6]*ny+e[10]*nz)*sc;}
        T.set(a.uv.array,v*2);C.set(a.color2.array,v*4);const x=g.index.array;for(let i=0;i<x.length;i++)I[q++]=x[i]+v;v+=c;}if(L===A)first=q;}
    for(const k in this.at){const a=this.at[k];a.clearUpdateRanges();a.addUpdateRange(0,v*a.itemSize);a.needsUpdate=true;}this.ix.clearUpdateRanges();this.ix.addUpdateRange(0,q);this.ix.needsUpdate=true;
    this.soup.geometry.setDrawRange(0,first);this.soup.visible=first>0;this.shade.geometry.setDrawRange(0,q);this.shade.visible=q>0;this.tris=[first/3,q/3];this.W.prims.fresh=1;}
  // Knocked over: the body made by destruct.js carries the model
  knocked(dt){const W=this.W,L=W.des.live;for(const d of L){if(d.lm!==undefined)continue;const i=d.parts.findIndex(q=>q.p?.mk&&KIND[q.p.mk.k]&&q.p.c===q.p.mk.c);d.lm=null;if(i<0)continue;const q=d.parts[i],mk=q.p.mk,sc=q.p.s[0]/mk.s,K=KIND[mk.k],m=new THREE.Mesh(this.geo(K.m),K.own&&W.scenery?(W.scenery.sets[mk.k]||W.scenery.kind(mk.k)).mat:this.mat);m.castShadow=m.receiveShadow=true;m.layers.mask=3;m.matrixAutoUpdate=false;
      d.lm={m,K,k:mk.k,rel:q.o.clone().multiply(rel(mk,sc,M0)),sp:0,n:0};for(const p of d.parts)W.prims.show(p.h.b,0);this.scene.add(m);this.loose.set(d,d.lm);if(d.thing)d.lm.calm=1;}
    for(const[d,o]of this.loose){if(!d.body||!L.includes(d)){this.scene.remove(o.m);if(o.m.geometry.userData.tpl)o.m.geometry.dispose();this.loose.delete(d);continue;}const t=d.body.translation(),r=d.body.rotation();M0.compose(v0.set(t.x,t.y,t.z),Q0.set(r.x,r.y,r.z,r.w),v1.set(1,1,1));o.m.matrix.multiplyMatrices(M0,o.rel);o.m.matrixWorldNeedsUpdate=true;
      const v=d.body.linvel(),s=hyp(v.x,v.y,v.z),first=!o.n&&s>2.2&&!o.calm,dv=o.sp-s;if(o.K.bend&&o.n<5&&(first||dv>2.6)){o.n++;this.bend(o,first?v:{x:0,y:-1,z:0},Math.min(.16,(first?s:dv)*.022)*o.K.bend,first);}o.sp=s;}}
  bend(o,v,am,first){const g=o.m.geometry.userData.tpl?o.m.geometry:o.m.geometry=ownGeo(o.m.geometry),b=g.userData.tpl.boundingBox||(g.userData.tpl.computeBoundingBox(),g.userData.tpl.boundingBox),z=b.getSize(new V3()),c=b.getCenter(new V3()),d=new V3(v.x,v.y,v.z).normalize().transformDirection(M1.copy(o.m.matrix).invert());
    const p=new V3(c.x-d.x*z.x*.5,c.y+(first?-.15+Math.random()*.4:Math.random()-.5)*z.y*.8,c.z-d.z*z.z*.5);if(!first)p.set(c.x+(Math.random()-.5)*z.x,c.y-d.y*z.y*.5,c.z+(Math.random()-.5)*z.z),d.negate().multiplyScalar(-1);dentGeo(g,p,d,am,Math.max(.16,Math.max(z.x,z.y,z.z)*.42),{lim:.2});}
  // A hydrant that was knocked off its pipe lets the water out for a while
  lost(B){if(B.ps[0].mk.k==='hydrant'&&!B.thing&&this.jets.length<3){const p=[B.x,B.y+.1,B.z];this.jets.push({B:B.rec,p,t:80,lp:this.W.sfx.loop?.('fountain',{p,v:1.5})});this.W.sfx.play('splash_l',{p:{x:p[0],y:p[1],z:p[2]}});}}
  spray(dt){const W=this.W,J=this.jets;for(let i=J.length-1;i>=0;i--){const j=J[i];j.t-=dt;const back=!j.B.dead&&!(j.B.B&&j.B.B.dead);if(j.t<=0||back){j.lp?.stop?.(1);J.splice(i,1);continue;}const c=W.cam.position,d=hyp(j.p[0]-c.x,j.p[2]-c.z);if(d>90)continue;const k=Math.min(1,j.t/12),n=d<35?3:1;for(let q=0;q<n;q++){if(dt<=0)break;const a=Math.random()*6.283,s=Math.random()*.9;W.fx.p({x:j.p[0],y:j.p[1]+Math.random()*.25,z:j.p[2]},{x:Math.cos(a)*s,y:(7.6+Math.random()*2.2)*k,z:Math.sin(a)*s},{size:.10+Math.random()*.10,grow:1.5,life:1.25+Math.random()*.35,col:[.78,.84,.88],a:.42,g:9.8,drag:.25});}
      if(Math.random()<.4){const a=Math.random()*6.283,s=.5+Math.random()*1.5;W.fx.p({x:j.p[0]+Math.cos(a)*s,y:j.p[1]+.03,z:j.p[2]+Math.sin(a)*s},{x:Math.cos(a)*.6,y:.7,z:Math.sin(a)*.6},{size:.12,grow:1.6,life:.5,col:[.8,.85,.88],a:.35,g:5});}}}
  // Walking into litter sends it a little way
  kick(){const W=this.W,P=W.player;if(W.drive||(P.sp||0)<1.2||this.k%3)return;for(const B of this.sites)if(B.mdl&&KIND[B.ps[0].mk.k].lit&&hyp(B.x-P.p.x,B.z-P.p.z)<.38&&Math.abs(B.y-P.p.y)<.4){const dx=B.x-P.p.x,dz=B.z-P.p.z,l=hyp(dx,dz)||1;W.sfx.hitPiece(B.ps[0],.12,{p:{x:B.x,y:B.y,z:B.z}});W.des.loose(B.ent(0),B.ent(0).wp,new V3(dx/l,.35,dz/l),.35+Math.random()*.3);return;}}
  // What hangs on a wall comes down with it
  walls(){const W=this.W;if(this.br===W.des.breaks||this.k%20)return;this.br=W.des.breaks;for(const B of this.sites){const s=B.rec.p?.src;if(!B.mdl||!s?.wall)continue;const L=W.stream.lots.find(l=>l.l.id===s.lot);if(!L?.B?.dead)continue;let n=0;const p=B.world([0,.3,-.05]);W.stream.within(p,.32,e=>{if(e.B===L.B&&e.p.sup==='wall')n++;});if(B.held===undefined&&n){B.held=n;continue;}if(!n)W.des.loose(B.ent(0),p,new V3(B.s,0,B.c),.3);}}
}
let ID=0;
