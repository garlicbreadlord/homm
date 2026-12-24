// The first-person hands and arms made in Blender (tools/pack_hands.py packs them, src/viewmodel.js moves them).
//   const H=await loadHands();  H.geo('grip',1)  a hand of the right (1) or left (-1) side;  new Sleeve(H,s)  the bending arm
// Every piece has its origin at the wrist, the fingers along -z, the forearm along +z and the palm facing down.
import * as THREE from 'three';
import {loadBytes,unstep} from './blob.js';
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
export const HANDS=['relaxed','fist','grip','trigger','support','pinch'];

export async function loadHands(){
  const b=await loadBytes('hands.png'),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),d=b.subarray(4+n),A=THREE.BufferAttribute,cache={};
  const geo=(k,s)=>{k+=s>0?'.right':'.left';if(cache[k])return cache[k];const p=h.parts[k],v=unstep(d.subarray(p.v,p.v+p.n*14),14),D=new DataView(v.buffer),P=new Float32Array(p.n*3),N=new Float32Array(p.n*3),T=new Float32Array(p.n*2);
    for(let i=0;i<p.n;i++){const o=i*14;for(let a=0;a<3;a++){P[i*3+a]=D.getInt16(o+a*2,true)/32767*p.p;N[i*3+a]=D.getInt8(o+10+a)/127;}for(let a=0;a<2;a++)T[i*2+a]=D.getInt16(o+6+a*2,true)/32767;}
    // where hand and arm overlap at the wrist each one dives under the other, so no edge shows
    const arm=k.startsWith('arm');for(let i=0;i<p.n;i++){const z=P[i*3+2],m=1-.07*(arm?1-smooth(-.012,.01,z):smooth(0,.022,z));P[i*3]*=m;P[i*3+1]*=m;}
    const g=new THREE.BufferGeometry(),x=unstep(d.subarray(p.x,p.x+p.i*2),2);g.setAttribute('position',new A(P,3));g.setAttribute('normal',new A(N,3));g.setAttribute('uv',new A(T,2));g.setIndex(new A(new Uint16Array(x.buffer),1));g.computeBoundingSphere();return cache[k]=g;};
  const tex=(f,cs)=>{const t=new THREE.TextureLoader().load(url('models/hands_'+f+'.webp'));t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t;};
  const mat=new THREE.MeshStandardMaterial({map:tex('c',1),normalMap:tex('n'),roughnessMap:tex('r'),roughness:1,metalness:0});mat.name='hands';
  return{info:h.info,geo,mat};
}

// The arm is one skin from the wrist to the shoulder. Each ring of it is placed along the bones, so the wrist and the elbow
// bend softly and the inside never shows. fore = where the elbow is along it.
const c0=V(),c1=V(),F=V(),U=V(),P0=V(),N0=V();
export class Sleeve{
  constructor(H,s,fore){this.fore=fore;const g=H.geo('arm',s).clone();this.P=g.attributes.position.array.slice();this.N=g.attributes.normal.array.slice();g.attributes.position.usage=g.attributes.normal.usage=THREE.DynamicDrawUsage;
    // the cuff sits just above the wrist: rolled up to the elbow it was seen on the far arm only
    for(let i=2;i<this.P.length;i+=3){const z=this.P[i];if(z>0)this.P[i]=z<.118?z*.45:.0531+(z-.118)*1.1135;}
    const id=new Map();this.z=[];this.r=new Uint16Array(this.P.length/3);for(let i=0;i<this.r.length;i++){const z=Math.round(this.P[i*3+2]*1e4)/1e4;let k=id.get(z);if(k==null){id.set(z,k=this.z.length);this.z.push(z);}this.r[i]=k;}
    this.c=this.z.map(()=>V());this.q=this.z.map(()=>new THREE.Quaternion());this.mesh=new THREE.Mesh(g,H.mat);this.mesh.frustumCulled=false;}
  // w,qw: the wrist and the way the hand is turned; e: elbow; h: shoulder; qf,qu: frames of the lower and upper arm (z along the bone)
  bend(w,qw,e,h,qf,qu){let c=this.was||(this.was=new Float64Array(21)),k=0,ch=0;for(const v of[w,qw,e,h,qf,qu]){for(const x of v){if(Math.abs(c[k]-x)>1e-6){c[k]=x;ch=1;}k++;}}if(!ch)return; // held still: the skin stays
    const L=e.distanceTo(w),K=L/this.fore,R=.075;F.copy(e).sub(w).divideScalar(L||1);U.copy(h).sub(e).normalize();
    for(let i=0;i<this.z.length;i++){const z=this.z[i],c=this.c[i],q=this.q[i],l=z>this.fore?L+z-this.fore:z*K;
      if(l<L-R){const k=smooth(.02,.085,z);c.copy(w).addScaledVector(F,l);if(k<1){c0.set(0,0,z).applyQuaternion(qw).add(w);c.lerp(c0,1-k);}q.copy(qw).slerp(qf,k);}
      else if(l>L+R){c.copy(e).addScaledVector(U,l-L);q.copy(qu);}
      else{const t=(l-L+R)/(2*R);c0.copy(e).addScaledVector(F,-R*(1-t));c1.copy(e).addScaledVector(U,R*t);c.lerpVectors(c0,c1,t);q.copy(qf).slerp(qu,t);}}
    const g=this.mesh.geometry.attributes,A=g.position.array,B=g.normal.array,P=this.P,N=this.N;
    for(let i=0,o=0;i<this.r.length;i++,o+=3){const k=this.r[i],c=this.c[k],q=this.q[k];P0.set(P[o],P[o+1],0).applyQuaternion(q).add(c);N0.set(N[o],N[o+1],N[o+2]).applyQuaternion(q);A[o]=P0.x;A[o+1]=P0.y;A[o+2]=P0.z;B[o]=N0.x;B[o+1]=N0.y;B[o+2]=N0.z;}
    g.position.needsUpdate=g.normal.needsUpdate=true;}
}
