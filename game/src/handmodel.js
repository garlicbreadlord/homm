// The first-person hands and arms made in Blender (tools/pack_hands.py packs them, src/viewmodel.js moves them).
//   const H=await loadHands();  H.geo('grip',1)  a hand of the right (1) or left (-1) side;  new Sleeve(H,s)  the bending arm
// Every piece has its origin at the wrist, the fingers along -z, the forearm along +z and the palm facing down.
import * as THREE from 'three';
import {loadBytes,unstep} from './blob.js';
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
export const HANDS=['relaxed','fist','grip','trigger','support','pinch'];

// Knitted gloves over the hands, for the snow map: GLOVES.value 1. They are the same hands, a little thicker, in wool
export const GLOVES={value:0};
export function gloved(m){const was=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{s.uniforms.uGl=GLOVES;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uGl;varying vec3 vGl;').replace('#include <begin_vertex>','#include <begin_vertex>\nvGl=position;transformed+=normal*.0011*uGl;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float uGl;varying vec3 vGl;float gB=0.;')
   .replace('#include <map_fragment>',`#include <map_fragment>
if(uGl>.5){vec2 t=vMapUv*vec2(190.,165.);float px=max(length(dFdx(t)),length(dFdy(t))),f=smoothstep(1.,.35,px),a=fract(t.x)-.5,y=fract(t.y+abs(a)*1.3)-.5,k=(1.-a*a*3.2)*(1.-y*y*2.5),n=fract(sin(dot(floor(t),vec2(12.99,78.23)))*43758.5);
 diffuseColor.rgb=vec3(.082,.087,.100)*mix(1.,mix(.55,1.2,k)*(.85+.3*n),f);float w=smoothstep(-.004,.002,vGl.z);if(w>0.){float r=abs(fract(atan(vGl.x,vGl.y)*7.)-.5)*2.;diffuseColor.rgb*=mix(1.,.55+.6*r,w);gB=r*.0010*w;}gB+=(k-.6)*.00035*f;}`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(uGl>.5)roughnessFactor=.95;')
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(uGl>.5){normal=nonPerturbedNormal;vec3 X=dFdx(-vViewPosition),Y=dFdy(-vViewPosition),R1=cross(Y,normal),R2=cross(normal,X);float d=dot(X,R1);normal=normalize(abs(d)*normal-sign(d)*(dFdx(gB)*R1+dFdy(gB)*R2));}`);was.call(m,s,r);};
  m.customProgramCacheKey=()=>'gloves'+key;}

export async function loadHands(){
  const b=await loadBytes('hands.png'),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),d=b.subarray(4+n),A=THREE.BufferAttribute,cache={};
  const geo=(k,s)=>{if(s)k+=s>0?'.right':'.left';if(cache[k])return cache[k];const p=h.parts[k],v=unstep(d.subarray(p.v,p.v+p.n*14),14),D=new DataView(v.buffer),P=new Float32Array(p.n*3),N=new Float32Array(p.n*3),T=new Float32Array(p.n*2);
    for(let i=0;i<p.n;i++){const o=i*14;for(let a=0;a<3;a++){P[i*3+a]=D.getInt16(o+a*2,true)/32767*p.p;N[i*3+a]=D.getInt8(o+10+a)/127;}for(let a=0;a<2;a++)T[i*2+a]=D.getInt16(o+6+a*2,true)/32767;}
    const g=new THREE.BufferGeometry(),x=unstep(d.subarray(p.x,p.x+p.i*2),2);g.setAttribute('position',new A(P,3));g.setAttribute('normal',new A(N,3));g.setAttribute('uv',new A(T,2));g.setIndex(new A(new Uint16Array(x.buffer),1));g.computeBoundingSphere();if(p.b!=null)g.userData.b=unstep(d.subarray(p.b,p.b+p.n*3),3);return cache[k]=g;};
  const tex=(f,cs,w='hands_')=>{const t=new THREE.TextureLoader().load(url('models/'+w+f+'.webp'));t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t;};
  const mat=new THREE.MeshStandardMaterial({map:tex('c',1),normalMap:tex('n'),roughnessMap:tex('r'),roughness:1,metalness:0});mat.name='hands';
  const hand=mat.clone();hand.name='hands';hand.after=gloved; // main.js calls it on its own copy
  const me=h.parts.me&&new THREE.MeshStandardMaterial({map:tex('c',1,'me_'),normalMap:tex('n',0,'me_'),roughnessMap:tex('r',0,'me_'),roughness:1,metalness:0});if(me)me.name='me';
  return{info:h.info,geo,mat,hand,me};
}

// The arm is one skin from the wrist to the shoulder. Each ring of it is placed along the bones, so the wrist and the elbow
// bend softly and the inside never shows. fore = where the elbow is along it.
const c0=V(),c1=V(),F=V(),U=V(),P0=V(),N0=V();
export class Sleeve{
  constructor(H,s,fore){this.fore=fore;const g=H.geo('arm',s).clone();this.P=g.attributes.position.array.slice();this.N=g.attributes.normal.array.slice();g.attributes.position.usage=g.attributes.normal.usage=THREE.DynamicDrawUsage;
    const id=new Map();this.z=[];this.r=new Uint16Array(this.P.length/3);for(let i=0;i<this.r.length;i++){const z=Math.round(this.P[i*3+2]*1e4)/1e4;let k=id.get(z);if(k==null){id.set(z,k=this.z.length);this.z.push(z);}this.r[i]=k;}
    this.c=this.z.map(()=>V());this.q=this.z.map(()=>new THREE.Quaternion());this.mesh=new THREE.Mesh(g,H.mat);this.mesh.frustumCulled=false;}
  // w,qw: the wrist and the way the hand is turned; e: elbow; h: shoulder; qf,qu: frames of the lower and upper arm (z along the bone)
  bend(w,qw,e,h,qf,qu){let c=this.was||(this.was=new Float64Array(21)),k=0,ch=0;for(const v of[w,qw,e,h,qf,qu]){for(const x of v){if(Math.abs(c[k]-x)>1e-6){c[k]=x;ch=1;}k++;}}if(!ch)return; // held still: the skin stays
    const L=e.distanceTo(w),K=L/this.fore,R=.075;F.copy(e).sub(w).divideScalar(L||1);U.copy(h).sub(e).normalize();
    for(let i=0;i<this.z.length;i++){const z=this.z[i],c=this.c[i],q=this.q[i],l=z>this.fore?L+z-this.fore:z*K;
      if(l<L-R){const k=smooth(.045,.125,z);c.copy(w).addScaledVector(F,l);if(k<1){c0.set(0,0,z).applyQuaternion(qw).add(w);c.lerp(c0,1-k);}q.copy(qw).slerp(qf,k);}
      else if(l>L+R){c.copy(e).addScaledVector(U,l-L);q.copy(qu);}
      else{const t=(l-L+R)/(2*R);c0.copy(e).addScaledVector(F,-R*(1-t));c1.copy(e).addScaledVector(U,R*t);c.lerpVectors(c0,c1,t);q.copy(qf).slerp(qu,t);}}
    const g=this.mesh.geometry.attributes,A=g.position.array,B=g.normal.array,P=this.P,N=this.N;
    for(let i=0,o=0;i<this.r.length;i++,o+=3){const k=this.r[i],c=this.c[k],q=this.q[k];P0.set(P[o],P[o+1],0).applyQuaternion(q).add(c);N0.set(N[o],N[o+1],N[o+2]).applyQuaternion(q);A[o]=P0.x;A[o+1]=P0.y;A[o+2]=P0.z;B[o]=N0.x;B[o+1]=N0.y;B[o+2]=N0.z;}
    g.position.needsUpdate=g.normal.needsUpdate=true;}
}

// The body below the eyes: shirt, jeans and boots as one skin on eight bones (hips, chest, then thigh, shin, foot of the left and the right).
// Bones are set by viewmodel.js as a place and a turn; the skin is worked out here, only while one looks down.
const REST=[[0,.93,0],[0,1.05,0],[-.092,.91,0],[-.092,.485,-.004],[-.092,.085,.004],[.092,.91,0],[.092,.485,-.004],[.092,.085,.004],[-.092,.485,-.004],[.092,.485,-.004]].map(a=>V(...a));
export class Me{
  constructor(H){const g=H.geo('me').clone();this.P=g.attributes.position.array.slice();this.N=g.attributes.normal.array.slice();const b=this.b=H.geo('me').userData.b.slice();
    for(let i=0;i<b.length;i+=3){let a=b[i],c=b[i+1],w=b[i+2]/255;if(a>c){[a,c]=[c,a];w=1-w;}if(!(a===2&&c===3||a===5&&c===6))continue;const m=a===2?8:9;if(w<.5){b[i]=a;b[i+1]=m;b[i+2]=w*510;}else{b[i]=m;b[i+1]=c;b[i+2]=w*510-255;}}
    for(const k of['position','normal'])g.attributes[k].usage=THREE.DynamicDrawUsage;this.rest=REST;this.p=REST.map(v=>v.clone());this.q=REST.map(()=>new THREE.Quaternion());this.M=REST.map(()=>new Float32Array(12));this.mesh=new THREE.Mesh(g,H.me);this.mesh.frustumCulled=false;this.m=new THREE.Matrix4();}
  bend(){const{P,N,b,M,m}=this;for(let i=0;i<2;i++){const t=2+i*3,k=8+i;this.p[k].copy(this.p[t+1]);this.q[k].copy(this.q[t]).slerp(this.q[t+1],.5);} // a knee turned half way keeps a deep bend round
    const A=this.mesh.geometry.attributes.position.array,B=this.mesh.geometry.attributes.normal.array;
    for(let k=0;k<10;k++){m.makeRotationFromQuaternion(this.q[k]);const e=m.elements,o=M[k],r=REST[k],p=this.p[k];for(let i=0;i<3;i++){o[i]=e[i];o[i+3]=e[i+4];o[i+6]=e[i+8];}o[9]=p.x-(o[0]*r.x+o[3]*r.y+o[6]*r.z);o[10]=p.y-(o[1]*r.x+o[4]*r.y+o[7]*r.z);o[11]=p.z-(o[2]*r.x+o[5]*r.y+o[8]*r.z);}
    for(let i=0,o=0,n=P.length/3;i<n;i++,o+=3){const u=M[b[o]],v=M[b[o+1]],w=b[o+2]/255,s=1-w,x=P[o],y=P[o+1],z=P[o+2],a=N[o],c=N[o+1],d=N[o+2];
      for(let j=0;j<3;j++){const e0=u[j]*s+v[j]*w,e1=u[j+3]*s+v[j+3]*w,e2=u[j+6]*s+v[j+6]*w;A[o+j]=e0*x+e1*y+e2*z+u[j+9]*s+v[j+9]*w;B[o+j]=e0*a+e1*c+e2*d;}}
    const G=this.mesh.geometry.attributes;G.position.needsUpdate=G.normal.needsUpdate=true;}
}
