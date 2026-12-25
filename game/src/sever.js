// Creatures come apart. A blow that is heavy enough, or enough blows on the same limb, takes it off at the joint: on the body the
// bones past that joint shrink to nothing, and the same mesh with only those bones is thrown as a thing of its own. Heads come off
// only with the last blow. Used by creatures.js alone: townspeople never come apart.
import * as THREE from 'three';
import {patch} from './shaders.js';
const {random,min,max,hypot,abs}=Math,V3=THREE.Vector3,M4=THREE.Matrix4,Q=THREE.Quaternion,R=(a,b)=>a+random()*(b-a),UP=new V3(0,1,0),NIL=1e-4,MOST=22;
const CUT=/^(b_)?(upperArm|forearm|hand|thigh|shin|foot|hock|upper|fore|paw|hpaw)[RL]$|^(leg|shin|claw)\d[RL]$|^arm\d[abc]$|^head$|^tail[1-3]$|^t(9|10|11)$/,LEG=/thigh|shin|foot|hock|paw|leg\d|claw/,TWO=/walker|warden|brute/;
const a=new V3(),b=new V3(),m=new M4(),inv=new M4(),q=new Q();
// ---- the raw end: flesh round a bone. Black in what the realm made, red in the dead
let raw;const mats={};
function stump(red,r){if(!raw){raw=new THREE.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI*.56);const P=raw.attributes.position,C=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);const d=hypot(x,z),t=Math.atan2(z,x),n=.5+.5*Math.sin(t*5+d*9)*Math.cos(t*3-d*13),bone=d<.27,rim=d<.36&&!bone;y=y*.34+(bone?.2:-.1*n)*(1-d*.4);const k=1+.1*(n-.5);P.setXYZ(i,x*k,y,z*k);const c=bone?(d<.13?[.14,.04,.03]:[.42,.33,.22]):rim?[.12,.035,.02]:[.055+.085*n,.006+.010*n,.005+.007*n];C.set(c,i*3);}raw.computeVertexNormals();raw.setAttribute('color',new THREE.BufferAttribute(C,3));}
  const o=new THREE.Mesh(raw,mats[red]||(mats[red]=patch(new THREE.MeshStandardMaterial({vertexColors:true,color:red?0xffffff:0x4a4456,roughness:.34,metalness:0}),'plain')));o.scale.setScalar(r);o.castShadow=false;o.receiveShadow=true;return o;}
// Where the raw end goes. The cut bone shrinks to its joint and pulls the skin that hangs half on it into a funnel; the end closes that funnel.
// Measured on the body at rest, from the joint: middle, way out and width. Kept for the kind.
function girth(L,n,ids){const K=L.girth||(L.girth={});if(n in K)return K[n];K[n]=null;const B=L.H.bones,J=new V3();for(let o=B.find(x=>x.name===n);o;o=B.find(x=>x.name===o.parent))J.add(a.set(...o.offset));
  const G=L.near.attributes,S=G.skinIndex.array,W=G.skinWeight.array,P=G.position.array,Q=[],near=new V3(),far=new V3(),m=new V3();let k=0;
  for(let i=0;i<P.length/3;i++){let w=0;for(let j=0;j<4;j++)if(ids.has(S[i*4+j]))w+=W[i*4+j]/255;if(w<.04||w>.75)continue;const p=new V3(P[i*3],P[i*3+1],P[i*3+2]).sub(J);if(w<.3){near.add(p);k++;}else{far.add(p);p.multiplyScalar(1-w);Q.push(p);m.add(p);}}
  if(Q.length<6||k<6)return null;m.divideScalar(Q.length);const ax=far.divideScalar(Q.length).sub(near.divideScalar(k));if(ax.length()<.004)return null;ax.normalize();if(n==='head')ax.y+=1,ax.normalize();
  const d=Q.map(p=>{const v=p.clone().sub(m);return v.addScaledVector(ax,-v.dot(ax)).length();}).sort((x,y)=>x-y);return K[n]={r:d[d.length*.7|0],m,ax};}
// only the triangles that hang on these bones; kept for the kind
function part(L,far,name,ids){const K=L.parts||(L.parts={}),k=name+(far?'f':'n')+ids.size;if(K[k])return K[k];const g=far?L.far:L.near,S=g.attributes.skinIndex.array,W=g.attributes.skinWeight.array,I=g.index.array,o=[],on=i=>{let s=0;for(let j=0;j<4;j++)if(ids.has(S[i*4+j]))s+=W[i*4+j];return s>40;};
  for(let i=0;i<I.length;i+=3)if(on(I[i])||on(I[i+1])||on(I[i+2]))o.push(I[i],I[i+1],I[i+2]);const n=new THREE.BufferGeometry();for(const t in g.attributes)n.setAttribute(t,g.attributes[t]);n.setIndex(new THREE.BufferAttribute(new Uint16Array(o),1));return K[k]=n;}

export class Sever{
  constructor(M){this.M=M;this.W=M.W;this.list=[];}
  can(c,n){return CUT.test(n)&&c.B?.[n]&&!(c.kind==='watcher'&&n==='head')&&!this.lost(c,n);}
  // gone itself, or something nearer the body is
  lost(c,n){if(!c.cut)return false;for(let o=c.B[n];o&&o!==c.g;o=o.parent)if(c.cut.has(o.name))return true;return false;}
  // a blow of strength d on one part
  blow(c,cap,d,p,dir,o={}){const n=cap.bone;if(!this.can(c,n)||this.W.blood?.on===false)return;const w=c.wear||(c.wear={}),hard=/axe|heavy|shotgun|blast/.test(o.kind||'')?1.6:o.kind==='fist'?.3:1;w[n]=(w[n]||0)+d*hard;const lim=max(26,c.K.hp*(c.K.red?.34:.24));if(w[n]<lim)return;
    if(n==='head'){if(!c.dead&&!c.K.red)return;this.off(c,n,dir,d);if(c.K.red){c.back=0;if(!c.dead)c.die(dir,{clean:1});}return;}
    if(!c.dead){if(LEG.test(n)&&(TWO.test(c.kind)||(c.legs_||0)>=(/weaver/.test(c.kind)?4:1)&&!c.K.red))return;if(!LEG.test(n)&&/lurker|dragger/.test(c.kind)&&(c.arms_||0)>=1)return;}
    this.off(c,n,dir,d);}
  // the last blow: a blast or a car takes several, a heavy one takes what it hit
  last(c,dir,o={}){if(o.clean||!c.g||this.W.blood?.on===false)return;const big=o.kind==='blast'?3:o.kind==='car'?1:0;let n=big+(big&&random()<.5?1:0);if(!n)return;const all=c.caps.map(q=>q.bone).filter(n=>this.can(c,n)&&(n!=='head'||random()<.45));while(n-->0&&all.length){const k=all.splice(random()*all.length|0,1)[0];if(this.can(c,k)){this.off(c,k,dir,60);if(k==='head')c.back=0;}}}
  off(c,n,dir,d=30){const W=this.W,L=c.L,bone=c.B[n],par=bone.parent;if(!L||!bone)return;c.g.updateMatrixWorld(true);const ids=new Set(),names=new Set();bone.traverse(o=>{const i=c.bs.indexOf(o);if(i>=0){ids.add(i);names.add(o.name);}});const caps=c.caps.filter(q=>names.has(q.bone));
    for(const q of caps){q.A.copy(q.a).applyMatrix4(q.b.matrixWorld);q.Z.copy(q.z).applyMatrix4(q.b.matrixWorld);}
    const J=new V3().setFromMatrixPosition(bone.matrixWorld),C=new V3(),ax=new V3();if(caps.length){for(const q of caps)C.add(q.A).add(q.Z);C.multiplyScalar(.5/caps.length);}else{const k=bone.children[0];C.copy(J);if(k?.isBone)C.lerp(a.setFromMatrixPosition(k.matrixWorld),.5);else C.addScaledVector(a.subVectors(J,b.setFromMatrixPosition(par.matrixWorld)).normalize(),.06);}
    ax.subVectors(C,J);if(ax.lengthSq()<1e-6)ax.set(0,-1,0);ax.normalize();const gi=girth(L,n,ids),cap=(caps[0]?.r||.05)*(n==='head'?.62:.86),rad=gi?min(cap*1.1,gi.r*1.35):cap,red=!!c.K.red;
    if(c.dn<75){const F=new M4().compose(C,q.setFromUnitVectors(UP,ax),b.set(1,1,1)),rot=q.clone();inv.copy(F).invert();const far=!(c.near.visible||L.pics>=3&&c.dn<25),src=far?c.far:c.near,o=new THREE.SkinnedMesh(part(L,far,n,ids),src.material);
      const sk=new THREE.Skeleton(c.bs,c.sk.boneInverses),j=a.copy(J).applyMatrix4(inv);for(let i=0;i<c.bs.length;i++){if(ids.has(i))m.multiplyMatrices(inv,c.bs[i].matrixWorld).multiply(c.sk.boneInverses[i]);else m.makeScale(NIL,NIL,NIL).setPosition(j);m.toArray(sk.boneMatrices,i*16);}sk.update=()=>{};
      o.bindMode='detached';o.bind(sk,new M4());let rr=.1;const shapes=caps.map(k=>{const A=k.A.clone().applyMatrix4(inv),Z=k.Z.clone().applyMatrix4(inv),l=A.distanceTo(Z),e=A.clone().add(Z).multiplyScalar(.5),r=k.r*c.s;rr=max(rr,e.length()+l/2+r+.3);return{k:'box',s:[r*1.5,l+r*1.4,r*1.5],p:e.toArray(),q:new Q().setFromUnitVectors(UP,l>1e-4?Z.sub(A).divideScalar(l):UP)};});if(!shapes.length)shapes.push({k:'box',s:[.09,.16,.09]});
      o.boundingSphere=new THREE.Sphere(new V3(),rr+.2);o.layers.mask=src.layers.mask;o.castShadow=o.receiveShadow=true;o.name='part '+n;const s=stump(red,rad*c.s);s.position.copy(j);s.quaternion.setFromUnitVectors(UP,b.set(0,-1,0));o.add(s);W.scene.add(o);
      const e={t:'limb',c,o,sk,s,mass:min(28,max(2,3.5*c.K.m*shapes.length)),p0:C.clone(),p1:C.clone(),q0:rot.clone(),q1:rot.clone(),v:0,t0:W.t};e.hurt=(d,p,dir)=>{if(e.body&&dir){const k=min(5,d*.06)*e.mass;e.body.applyImpulse({x:dir.x*k,y:dir.y*k+k*.3,z:dir.z*k},true);}this.M.ichor(p||e.p1,dir||UP,.3,c);W.sfx.play('body_fall',{p:e.p1,v:.4,rate:1.3});};
      const sp=min(6,1.4+d*.03)/Math.sqrt(max(1,c.K.m*.6)),D=dir||UP;{const h=W.ter.h(C.x,C.z)+.25;if(C.y<h){C.y=h;e.p0.copy(C);e.p1.copy(C);}}e.body=W.phys.dynamic(C,rot,shapes,e.mass,e,{vel:{x:c.vx*.5+D.x*sp+ax.x*.8,y:1.2+random()*1.6+max(0,D.y)*sp,z:c.vz*.5+D.z*sp+ax.z*.8},ang:{x:R(-7,7),y:R(-5,5),z:R(-7,7)},damp:.2,bounce:.08,ccd:true});o.position.copy(C);o.quaternion.copy(rot);this.list.push(e);
      while(this.list.length>MOST)this.drop(this.list[0]);}
    // what is left on the body
    bone.scale.setScalar(NIL);c.caps=c.caps.filter(k=>!names.has(k.bone));(c.cut||(c.cut=new Set())).add(n);if(names.has('head'))c.hd=null;c.fl=c.fl.filter(f=>!names.has(f.b.name));
    const s=stump(red,rad);s.position.copy(bone.position);if(gi){s.position.add(gi.m).addScaledVector(gi.ax,rad*.12);s.quaternion.setFromUnitVectors(UP,gi.ax);}else s.quaternion.setFromUnitVectors(UP,b.copy(ax).applyQuaternion(par.getWorldQuaternion(q).invert()));par.add(s);(c.stumps||(c.stumps=[])).push({s,n:ax.clone(),t:W.t,d:0});
    if(LEG.test(n)){c.legs_=(c.legs_||0)+1;c.feet=null;if(c.K.red&&!c.dead){c.low=1;c.anim&&c.set('idle');}}else if(n!=='head'&&!/^t/.test(n))c.arms_=(c.arms_||0)+1;
    this.M.ichor(J,ax,1,c);if(red)W.blood?.spray?.(J,dir||ax,.9,{wide:.5,skip:c});W.sfx.play('body_fall',{p:J,v:1,rate:1.25});if(W.sfx.meta?.has('branch_snap'))W.sfx.play('branch_snap',{p:J,v:.7,rate:.8});W.log.push(['limb',c.kind,n]);}
  step(dt){const W=this.W;for(let i=this.list.length-1;i>=0;i--){const e=this.list[i];if(!e.body)continue;e.p0.copy(e.p1);e.q0.copy(e.q1);e.p1.copy(e.body.translation());e.q1.copy(e.body.rotation());const v=e.body.linvel();if(e.v<-1.6&&v.y-e.v>1.2&&W.t-(e.sn||0)>.25){e.sn=W.t;W.sfx.play('body_fall',{p:e.p1,v:min(.8,-e.v*.16),rate:1.2});if(e.c.K.red&&W.t-e.t0<4)W.blood?.drip?.(e.p1.x,e.p1.y+.2,e.p1.z,.14);}e.v=v.y;if(e.p1.y<-60)this.drop(e);}
    for(const c of this.M.list)if(c.stumps&&c.dn<45)for(const k of c.stumps){const g=W.t-k.t;if(g>5||(k.d-=dt)>0)continue;k.d=.05+g*.05;k.s.getWorldPosition(a);W.fx.p(a,{x:k.n.x*R(.2,1.4)+R(-.3,.3),y:R(.2,1.3)*(1-g*.17),z:k.n.z*R(.2,1.4)+R(-.3,.3)},{size:R(.02,.05),grow:.2,life:R(.4,.8),col:c.K.red?[.10,.006,.005]:[.012,.010,.018],a:.95,g:9.8,drag:.5});if(c.K.red&&random()<.2)W.blood?.drip?.(a.x,a.y,a.z,.06);}}
  draw(k){for(const e of this.list){e.o.position.lerpVectors(e.p0,e.p1,k);e.o.quaternion.slerpQuaternions(e.q0,e.q1,k);e.s.visible=e.c.ash<.3;e.o.castShadow=e.c.ash<.5&&e.c.dn<40;}for(const c of this.M.list)if(c.stumps)for(const s of c.stumps)s.s.visible=c.ash<.3&&c.dn<60;}
  drop(e){const i=this.list.indexOf(e);if(i>=0)this.list.splice(i,1);this.W.phys.kill(e);this.W.scene.remove(e.o);e.sk.dispose();}
  gone(c){for(const e of this.list.filter(e=>e.c===c))this.drop(e);}
}
