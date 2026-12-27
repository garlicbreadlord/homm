// Tracks in the snow: whoever walks leaves prints and whoever drives leaves ruts, so a fighter can be followed and a chase can be read
// afterwards. All of them are one instanced mesh with a fixed number of places; the oldest track gives way to the newest.
import * as THREE from 'three';
import {patch} from './shaders.js';
const {hypot,atan2,sin,cos,min}=Math,SOFT=/^(snow|ice)$/,N=2600,SEE=70,STEP=.74,RUT=1.5,UP=new THREE.Vector3(0,1,0);
const Q=new THREE.Quaternion(),Q2=new THREE.Quaternion(),M=new THREE.Matrix4(),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();
// left half: the sole of a boot; right half: a tyre's rut with its tread. Red is how deep, drawn dark; the pushed-up rim is lighter than the snow
function picture(){const W=128,H=128,d=new Uint8Array(W*2*H*4),sm=(a,b,x)=>{x=Math.max(0,min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
  for(let y=0;y<H;y++)for(let x=0;x<W*2;x++){const rut=x>=W,u=((x%W)+.5)/W*2-1,v=(y+.5)/H*2-1;let e,t;
    if(!rut){const w=v>-.1?.40+.10*sin((v+.1)*2.6):.32,c=v>.1?.03:0,dx=(u-c)/w,dy=v/.86;e=Math.pow(Math.abs(dx),2.6)+Math.pow(Math.abs(dy),4);const arch=sm(.22,.05,Math.abs(v+.18))*.5;t=(1-arch)*(.75+.25*(sin(v*34)>0?1:0));}
    else{e=Math.pow(Math.abs(u)/.72,4);t=.7+.3*(sin(v*Math.PI*10+Math.abs(u)*5)>0?1:0);}
    const inn=sm(1.12,.72,e),rim=sm(1.0,1.25,e)*sm(rut?2.9:2.1,1.35,e),k=(y*W*2+x)*4,dark=inn>rim*.6,ends=1; // ruts run on into the next one
    const g=dark?[96+60*(1-t),112+56*(1-t),140+48*(1-t)]:[236,241,250];d[k]=g[0];d[k+1]=g[1];d[k+2]=g[2];d[k+3]=255*Math.max(inn*(.42+.40*t),rim*.5)*ends;}
  const T=new THREE.DataTexture(d,W*2,H);T.colorSpace=THREE.SRGBColorSpace;T.generateMipmaps=true;T.minFilter=THREE.LinearMipmapLinearFilter;T.magFilter=THREE.LinearFilter;T.anisotropy=4;T.needsUpdate=true;return T;}
export class Tracks{
  constructor(W,scene){this.W=W;this.i=0;this.was=new WeakMap();
    const g=new THREE.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);this.k=new THREE.InstancedBufferAttribute(new Float32Array(N),1);g.setAttribute('aD',this.k);
    const m=patch(new THREE.MeshStandardMaterial({map:picture(),transparent:true,depthWrite:false,roughness:.9,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),'plain',{TRACK:1}),ob=m.onBeforeCompile;
    m.onBeforeCompile=s=>{ob(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aD;').replace('#include <uv_vertex>','#include <uv_vertex>\nvMapUv=vec2(uv.x*.5+aD*.5,uv.y);');};
    this.m=new THREE.InstancedMesh(g,m,N);this.m.count=0;this.m.frustumCulled=false;this.m.receiveShadow=true;this.m.renderOrder=1;scene.add(this.m);}
  // one mark on the ground, turned the way it was made and laid along the slope
  put(x,z,yaw,w,l,k){const t=this.W.ter,e=.3,h=t.h(x,z);A.set(t.h(x-e,z)-t.h(x+e,z),2*e,t.h(x,z-e)-t.h(x,z+e)).normalize();Q.setFromUnitVectors(UP,A).multiply(Q2.setFromAxisAngle(UP,yaw));const i=this.i;this.i=(i+1)%N;
    this.m.setMatrixAt(i,M.compose(B.set(x,h+.012,z),Q,C.set(w,1,l)));this.k.setX(i,k);if(this.m.count<N)this.m.count=Math.max(this.m.count,i+1);this.m.instanceMatrix.needsUpdate=true;this.k.needsUpdate=true;}
  clear(){this.i=0;this.m.count=0;this.was=new WeakMap();}
  soft(x,z,y){return SOFT.test(this.W.ter.surface(x,z,this.W.snow))&&!(this.W.phys&&y-this.W.ter.h(x,z)>.35);}
  walk(o,x,y,z){let q=this.was.get(o);if(!q){this.was.set(o,{x,z,s:1});return;}const dx=x-q.x,dz=z-q.z,d=hypot(dx,dz);if(d<STEP)return;q.x=x;q.z=z;if(d>3)return;q.s=-q.s;
    const yaw=atan2(dx,dz);const px=x+cos(yaw)*.11*q.s,pz=z-sin(yaw)*.11*q.s;if(this.soft(px,pz,y))this.put(px,pz,yaw+q.s*.10,.26,.36,0);}
  roll(v){const w=v.wheelPos;if(!w?.length||v.own)return;let q=this.was.get(v);const c=v.group.matrixWorld.elements;let L=q||(this.was.set(v,q=[]),q);
    // the back wheels run in the ruts of the front ones, so one pair is enough
    if(v.bars){const x=c[8]*.9+v.pos.x,z=c[10]*.9+v.pos.z,o=L[0];if(!o){L[0]={x,z};return;}const dx=x-o.x,dz=z-o.z,d=hypot(dx,dz);if(d<RUT)return;const mx=(x+o.x)/2,mz=(z+o.z)/2;o.x=x;o.z=z;if(d<5&&this.soft(mx,mz,v.pos.y-.3))this.put(mx,mz,atan2(dx,dz),.62,d*1.03,1);return;} // one broad belt
    let zr=-1e9;for(const p of w)zr=Math.max(zr,p[2]);let n=0;for(const p of w){if(p[2]<zr-.05)continue;const i=n++,x=c[0]*p[0]+c[8]*p[2]+v.pos.x,z=c[2]*p[0]+c[10]*p[2]+v.pos.z,o=L[i];if(!o){L[i]={x,z};continue;}
      const dx=x-o.x,dz=z-o.z,d=hypot(dx,dz);if(d<RUT)continue;const mx=(x+o.x)/2,mz=(z+o.z)/2;o.x=x;o.z=z;if(d<5&&this.soft(mx,mz,v.pos.y-.3))this.put(mx,mz,atan2(dx,dz),.36,d*1.03,1);}}
  update(){const W=this.W;if(W.snow<.5||W.realm?.on){if(this.m.visible){this.m.visible=false;this.clear();}return;}this.m.visible=true;const P=W.player;
    if(!W.drive&&P.gr&&!W.sled?.on&&!W.horses?.on&&!W.bikes?.on)this.walk(P,P.p.x,P.p.y,P.p.z);
    for(const q of W.people?.list||[]){if(q.rag||q.gone||q.net&&q.pup?.car)continue;const x=q.x,z=q.z;if(Math.abs(x-P.p.x)<SEE&&Math.abs(z-P.p.z)<SEE)this.walk(q,x,q.pos.y,z);}
    for(const v of W.cars)if(!v.frozen&&(v===W.drive||Math.abs(v.fs||0)>.5)&&hypot(v.pos.x-P.p.x,v.pos.z-P.p.z)<SEE*1.5)this.roll(v);}
}
