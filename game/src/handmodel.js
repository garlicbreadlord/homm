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

// What the player wears, on the arms and the body one sees through one's own eyes: wardrobe.js calls dressArms with a look (body.js).
// The pictures show a red checked shirt, blue jeans and brown shoes; everything else is dyed or woven over them here.
const WEAR={uTop:{value:new THREE.Color('#8a2420')},uBot:{value:new THREE.Color('#2b3a55')},uShoe:{value:new THREE.Color('#5a3b22')},uSkin:{value:new THREE.Color(1,1,1)},uWear:{value:new THREE.Vector4(2,0,0,1)}}; // uWear: pattern, 1 knitted 2 quilted, 1 T-shirt sleeves, 1 denim 2 shorts
const SKIN0=new THREE.Color('#ad8a7c');
let BARE=0;
export function dressArms(L,B){const u=WEAR,b=L.bits,coat=b&B.jacket||L.warm&4;u.uTop.value.set(coat?L.outer:L.top);u.uBot.value.set(L.bottom);u.uShoe.value.set(L.shoe);const s=u.uSkin.value.set(L.skin);s.r/=SKIN0.r;s.g/=SKIN0.g;s.b/=SKIN0.b;
  u.uWear.value.set(coat?0:L.pattern||0,L.warm&4?2:b&B.sweater&&!coat?1:0,BARE=!coat&&b&B.tee?1:0,b&B.shorts?2:L.denim?1:0);}
// k: 'hand', 'arm' (aRest: how far up the arm) or 'me' (aRest: shirt 0, trousers 1 or shoes 2, and the height)
const worn=k=>m=>{const was=m.onBeforeCompile,key=m.customProgramCacheKey();m.onBeforeCompile=(s,r)=>{Object.assign(s.uniforms,WEAR);const D='\nuniform vec3 uTop,uBot,uShoe,uSkin;uniform vec4 uWear;'+(k==='hand'?'':'varying vec2 vRest;');
  if(k!=='hand')s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec2 aRest;varying vec2 vRest;uniform vec4 uWear;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=aRest;'+(k==='arm'?'if(uWear.y>1.5)transformed+=normal*.006*smoothstep(.07,.11,aRest.y);':'if(uWear.w>1.5&&aRest.x>.5&&aRest.x<1.5&&aRest.y<.52)transformed-=normal*.016;'));
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>'+D+'float wBare=0.;').replace('#include <map_fragment>','#include <map_fragment>\n'+(k==='hand'?'diffuseColor.rgb*=uSkin;':`{vec3 t=diffuseColor.rgb,w_=vec3(.3,.6,.1);float part=${k==='arm'?'0.':'vRest.x'},l=vRest.y;
 if(part<.5){float sh=clamp(dot(textureLod(map,vMapUv,5.5).rgb,w_)/.053,.6,1.35),px=fwidth(l*20.);
  if(uWear.z>.5&&${k==='arm'?'l<.385':'false'}){wBare=1.;diffuseColor.rgb=vec3(.50,.262,.178)*uSkin*mix(.92,1.06,sin(l*61.+vMapUv.x*9.)*.5+.5)*mix(1.,.72,smoothstep(.355,.385,l));}
  else if(uWear.x>1.5&&uWear.x<2.5){float m=smoothstep(.12,.42,(t.r-max(t.g,t.b))/max(t.r,.004));diffuseColor.rgb=mix(t,uTop*t.r/.250,m);}
  else{vec3 c=uTop;if(uWear.x>.5&&uWear.x<1.5)c=mix(c,vec3(.72,.70,.65),mix(smoothstep(.23-max(.02,px*.6),.23+max(.02,px*.6),abs(fract(l*20.)-.5)),.5,smoothstep(.4,.8,px))*.85);if(uWear.x>2.5&&uWear.x<3.5&&${k==='arm'?'false':'true'})c=mix(c,vec3(.65,.62,.55),smoothstep(1.27,1.275,l)*smoothstep(1.33,1.325,l));
   vec2 q=vMapUv*${k==='arm'?'vec2(260.,300.)':'vec2(420.)'}*(uWear.y>.5&&uWear.y<1.5?.45:1.6);float f=smoothstep(1.1,.3,max(length(dFdx(q)),length(dFdy(q))));vec2 a=fract(q)-.5;float k_=uWear.y>.5&&uWear.y<1.5?(1.-a.x*a.x*3.2)*(1.-pow(fract(q.y+abs(a.x)*1.3)-.5,2.)*2.6):mod(floor(q.x)+floor(q.y),2.)>.5?1.-a.x*a.x*3.:1.-a.y*a.y*3.;
   if(uWear.y>1.5)sh*=mix(.55,1.05,smoothstep(0.,.22,abs(fract(l*${k==='arm'?'11.':'10.'})-.5)*2.));diffuseColor.rgb=c*.62*sh*mix(1.,mix(.66,1.14,k_),f*.7);${k==='arm'?'if(uWear.y<1.5)diffuseColor.rgb*=mix(1.,.8,step(l,.088)*step(.084,l));':''}}}
 else if(part<1.5){float g=dot(t,w_);if(uWear.w>1.5&&l<.52){wBare=1.;diffuseColor.rgb=vec3(.50,.262,.178)*uSkin*mix(1.,.7,smoothstep(.47,.52,l));if(l<.16)diffuseColor.rgb=vec3(.62)*uSkin;}else diffuseColor.rgb=uWear.w>.5&&uWear.w<1.5?t*uBot/vec3(.0242,.0423,.0908):uBot*mix(1.,clamp(dot(textureLod(map,vMapUv,3.).rgb,w_)/.0545,.6,1.35),.9);}
 else diffuseColor.rgb=uShoe*clamp(dot(t,w_)/.052,.15,2.2);}`));
  if(k!=='hand')s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(wBare>.5)normal=nonPerturbedNormal;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(wBare>.5)roughnessFactor=.55;');
  was.call(m,s,r);};m.customProgramCacheKey=()=>'worn'+k+key;};
// which piece of clothing each corner of the body belongs to: pieces that hang together, by where they are
function pieces(g){const P=g.attributes.position.array,I=g.index.array,n=P.length/3,f=new Uint16Array(n).map((_,i)=>i),at=i=>{while(f[i]!==i)i=f[i]=f[f[i]];return i;},M=new Map();for(let i=0;i<n;i++){const k=P[i*3].toFixed(4)+P[i*3+1].toFixed(4)+P[i*3+2].toFixed(4);if(M.has(k))f[at(i)]=at(M.get(k));else M.set(k,i);}
  for(let i=0;i<I.length;i+=3){f[at(I[i])]=at(I[i+1]);f[at(I[i+1])]=at(I[i+2]);}const lo=new Float32Array(n).fill(9),hi=new Float32Array(n);for(let i=0;i<n;i++){const k=at(i),y=P[i*3+1];lo[k]=Math.min(lo[k],y);hi[k]=Math.max(hi[k],y);}
  const R=new Float32Array(n*2);for(let i=0;i<n;i++){const k=at(i);R[i*2]=lo[k]>.85?0:hi[k]<.13?2:1;R[i*2+1]=P[i*3+1];}g.setAttribute('aRest',new THREE.BufferAttribute(R,2));return g;}

export async function loadHands(){
  const b=await loadBytes('hands.png'),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),d=b.subarray(4+n),A=THREE.BufferAttribute,cache={};
  const geo=(k,s)=>{if(s)k+=s>0?'.right':'.left';if(cache[k])return cache[k];const p=h.parts[k],v=unstep(d.subarray(p.v,p.v+p.n*14),14),D=new DataView(v.buffer),P=new Float32Array(p.n*3),N=new Float32Array(p.n*3),T=new Float32Array(p.n*2);
    for(let i=0;i<p.n;i++){const o=i*14;for(let a=0;a<3;a++){P[i*3+a]=D.getInt16(o+a*2,true)/32767*p.p;N[i*3+a]=D.getInt8(o+10+a)/127;}for(let a=0;a<2;a++)T[i*2+a]=D.getInt16(o+6+a*2,true)/32767;}
    const g=new THREE.BufferGeometry(),x=unstep(d.subarray(p.x,p.x+p.i*2),2);g.setAttribute('position',new A(P,3));g.setAttribute('normal',new A(N,3));g.setAttribute('uv',new A(T,2));g.setIndex(new A(new Uint16Array(x.buffer),1));g.computeBoundingSphere();if(p.b!=null)g.userData.b=unstep(d.subarray(p.b,p.b+p.n*3),3);return cache[k]=g;};
  const tex=(f,cs,w='hands_')=>{const t=new THREE.TextureLoader().load(url('models/'+w+f+'.webp'));t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t;};
  const mat=new THREE.MeshStandardMaterial({map:tex('c',1),normalMap:tex('n'),roughnessMap:tex('r'),roughness:1,metalness:0});mat.name='hands';mat.after=worn('arm');
  const hand=mat.clone();hand.name='hands';hand.after=m=>{gloved(m);worn('hand')(m);}; // main.js calls it on its own copy
  const me=h.parts.me&&new THREE.MeshStandardMaterial({map:tex('c',1,'me_'),normalMap:tex('n',0,'me_'),roughnessMap:tex('r',0,'me_'),roughness:1,metalness:0});if(me){me.name='me';me.after=worn('me');}
  return{info:h.info,geo,mat,hand,me};
}

// The arm is one skin from the wrist to the shoulder. Each ring of it is placed along the bones, so the wrist and the elbow
// bend softly and the inside never shows. fore = where the elbow is along it.
const c0=V(),c1=V(),F=V(),U=V(),P0=V(),N0=V();
export class Sleeve{
  constructor(H,s,fore){this.fore=fore;const g=H.geo('arm',s).clone();this.P=g.attributes.position.array.slice();this.N=g.attributes.normal.array.slice();{const R=new Float32Array(this.P.length/3*2);for(let i=0;i<R.length/2;i++)R[i*2+1]=this.P[i*3+2];g.setAttribute('aRest',new THREE.BufferAttribute(R,2));}g.attributes.position.usage=g.attributes.normal.usage=THREE.DynamicDrawUsage;
    const id=new Map();this.z=[];this.r=new Uint16Array(this.P.length/3);for(let i=0;i<this.r.length;i++){const z=Math.round(this.P[i*3+2]*1e4)/1e4;let k=id.get(z);if(k==null){id.set(z,k=this.z.length);this.z.push(z);}this.r[i]=k;}
    // the same arm without its sleeve, up to where that of a T-shirt begins: thin at the wrist, where it goes into the hand. What was inside the cuff is folded away
    const P=this.P,N=this.N,R=[],O=this.O=P.slice(),M=this.M=N.slice(),thick=z=>z<.125?.0215+.011*smooth(.05,.125,z):.0325+.0125*smooth(.125,.255,z)-.002*smooth(.30,.36,z);for(let i=0;i<this.r.length;i++)R[this.r[i]]=Math.max(R[this.r[i]]||0,Math.hypot(P[i*3],P[i*3+1]));
    for(let i=0;i<this.r.length;i++){const o=i*3,z=P[o+2];if(z>.385)continue;const l=Math.hypot(P[o],P[o+1]),out=l>1e-4?(N[o]*P[o]+N[o+1]*P[o+1])/l:-1,k=l>.75*R[this.r[i]]&&R[this.r[i]]>.03&&out>.2?thick(z)/l:.15,f=1-.16*(1-smooth(.05,.16,z));O[o]=P[o]*k;O[o+1]=P[o+1]*k*f;if(k>.2){const a=Math.hypot(N[o],N[o+1])||1;M[o]=N[o]/a;M[o+1]=N[o+1]/a;M[o+2]=0;}}
    this.c=this.z.map(()=>V());this.q=this.z.map(()=>new THREE.Quaternion());this.mesh=new THREE.Mesh(g,H.mat);this.mesh.frustumCulled=false;}
  // w,qw: the wrist and the way the hand is turned; e: elbow; h: shoulder; qf,qu: frames of the lower and upper arm (z along the bone)
  bend(w,qw,e,h,qf,qu){let c=this.was||(this.was=new Float64Array(21)),k=0,ch=0;for(const v of[w,qw,e,h,qf,qu]){for(const x of v){if(Math.abs(c[k]-x)>1e-6){c[k]=x;ch=1;}k++;}}if(this.off!==BARE){this.off=BARE;ch=1;}if(!ch)return; // held still: the skin stays
    const L=e.distanceTo(w),K=L/this.fore,R=.075;F.copy(e).sub(w).divideScalar(L||1);U.copy(h).sub(e).normalize();
    for(let i=0;i<this.z.length;i++){const z=this.z[i],c=this.c[i],q=this.q[i],l=z>this.fore?L+z-this.fore:z*K;
      if(l<L-R){const k=smooth(.045,.125,z);c.copy(w).addScaledVector(F,l);if(k<1){c0.set(0,0,z).applyQuaternion(qw).add(w);c.lerp(c0,1-k);}q.copy(qw).slerp(qf,k);}
      else if(l>L+R){c.copy(e).addScaledVector(U,l-L);q.copy(qu);}
      else{const t=(l-L+R)/(2*R);c0.copy(e).addScaledVector(F,-R*(1-t));c1.copy(e).addScaledVector(U,R*t);c.lerpVectors(c0,c1,t);q.copy(qf).slerp(qu,t);}}
    const g=this.mesh.geometry.attributes,A=g.position.array,B=g.normal.array,P=BARE?this.O:this.P,N=BARE?this.M:this.N;
    for(let i=0,o=0;i<this.r.length;i++,o+=3){const k=this.r[i],c=this.c[k],q=this.q[k];P0.set(P[o],P[o+1],0).applyQuaternion(q).add(c);N0.set(N[o],N[o+1],N[o+2]).applyQuaternion(q);A[o]=P0.x;A[o+1]=P0.y;A[o+2]=P0.z;B[o]=N0.x;B[o+1]=N0.y;B[o+2]=N0.z;}
    g.position.needsUpdate=g.normal.needsUpdate=true;}
}

// The body below the eyes: shirt, jeans and boots as one skin on eight bones (hips, chest, then thigh, shin, foot of the left and the right).
// Bones are set by viewmodel.js as a place and a turn; the skin is worked out here, only while one looks down.
const REST=[[0,.93,0],[0,1.05,0],[-.092,.91,0],[-.092,.485,-.004],[-.092,.085,.004],[.092,.91,0],[.092,.485,-.004],[.092,.085,.004],[-.092,.485,-.004],[.092,.485,-.004]].map(a=>V(...a));
export class Me{
  constructor(H){const g=pieces(H.geo('me').clone());this.P=g.attributes.position.array.slice();this.N=g.attributes.normal.array.slice();const b=this.b=H.geo('me').userData.b.slice();
    for(let i=0;i<b.length;i+=3){let a=b[i],c=b[i+1],w=b[i+2]/255;if(a>c){[a,c]=[c,a];w=1-w;}if(!(a===2&&c===3||a===5&&c===6))continue;const m=a===2?8:9;if(w<.5){b[i]=a;b[i+1]=m;b[i+2]=w*510;}else{b[i]=m;b[i+1]=c;b[i+2]=w*510-255;}}
    for(const k of['position','normal'])g.attributes[k].usage=THREE.DynamicDrawUsage;this.rest=REST;this.p=REST.map(v=>v.clone());this.q=REST.map(()=>new THREE.Quaternion());this.M=REST.map(()=>new Float32Array(12));this.mesh=new THREE.Mesh(g,H.me);this.mesh.frustumCulled=false;this.m=new THREE.Matrix4();}
  bend(){const{P,N,b,M,m}=this;for(let i=0;i<2;i++){const t=2+i*3,k=8+i;this.p[k].copy(this.p[t+1]);this.q[k].copy(this.q[t]).slerp(this.q[t+1],.5);} // a knee turned half way keeps a deep bend round
    const A=this.mesh.geometry.attributes.position.array,B=this.mesh.geometry.attributes.normal.array;
    for(let k=0;k<10;k++){m.makeRotationFromQuaternion(this.q[k]);const e=m.elements,o=M[k],r=REST[k],p=this.p[k];for(let i=0;i<3;i++){o[i]=e[i];o[i+3]=e[i+4];o[i+6]=e[i+8];}o[9]=p.x-(o[0]*r.x+o[3]*r.y+o[6]*r.z);o[10]=p.y-(o[1]*r.x+o[4]*r.y+o[7]*r.z);o[11]=p.z-(o[2]*r.x+o[5]*r.y+o[8]*r.z);}
    for(let i=0,o=0,n=P.length/3;i<n;i++,o+=3){const u=M[b[o]],v=M[b[o+1]],w=b[o+2]/255,s=1-w,x=P[o],y=P[o+1],z=P[o+2],a=N[o],c=N[o+1],d=N[o+2];
      for(let j=0;j<3;j++){const e0=u[j]*s+v[j]*w,e1=u[j+3]*s+v[j+3]*w,e2=u[j+6]*s+v[j+6]*w;A[o+j]=e0*x+e1*y+e2*z+u[j+9]*s+v[j+9]*w;B[o+j]=e0*a+e1*c+e2*d;}}
    const G=this.mesh.geometry.attributes;G.position.needsUpdate=G.normal.needsUpdate=true;}
}
