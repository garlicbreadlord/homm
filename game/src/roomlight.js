// The light in the rooms of the building one is in, or stands in front of: worked out by bake.js in a worker and kept as a grid of
// points in one 3D picture, which the shaders look up twice instead of adding up windows, corners and furniture (ROOMVOL in shaders.js).
//   W.vol = new RoomLight(W)   update(dt)   on: off for comparison   k: how far it is faded in   at(x,y,z): brightness there, or null
// Until a building's light is ready, and in buildings that are only seen from afar, the older way of lighting rooms stays in place.
import * as THREE from 'three';
import {U} from './shaders.js';
const {hypot,min,max,abs}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),KEEP=5,NEAR=12,V3=THREE.Vector3;
export const GAIN={sky:1,sun:.7};
export class RoomLight{
  constructor(W){this.W=W;this.on=true;this.k=0;this.B=null;this.now=null;this.kept=new Map();this.id=0;this.t=0;this.wait=null;
    try{const w=this.w=new Worker(W.stream.lods.worker);w.onmessage=e=>this.got(e.data);w.onerror=e=>{console.error('room light',e.message);this.w=null;};}catch{this.w=null;}}
  get sky(){const v=c=>c.value.toArray();return{up:v(U.uSkyU),side:v(U.uSkyS),gnd:v(U.uGnd),sunC:v(U.uSunC)};}
  // what a building is lit by right now, in its own directions
  state(B){const S=U.uSunD.value,o=this.sky,f=this.W.sunny?.(B)??1;return{sun:[S.x*B.c-S.z*B.s,S.y,S.x*B.s+S.z*B.c],up:o.up.map(v=>v*GAIN.sky),side:o.side.map(v=>v*GAIN.sky),gnd:o.gnd.map(v=>v*GAIN.sky),sunC:o.sunC.map(v=>v*GAIN.sun*f/Math.PI*(U.uDay.value>.5?1:0)),hurts:B.hurts||0};}
  // is what was worked out still right? 0 yes, 1 nearly, 2 no
  old(e,s){const a=e.s,d=a.sun[0]*s.sun[0]+a.sun[1]*s.sun[1]+a.sun[2]*s.sun[2],lum=c=>c[0]*.3+c[1]*.6+c[2]*.1,r=(p,q)=>abs(Math.log((lum(p)+1e-4)/(lum(q)+1e-4)));if(a.hurts!==s.hurts)return 2;const sun=max(lum(a.sunC),lum(s.sunC))>.05;return sun&&d<.97||r(a.sunC,s.sunC)>1&&sun?2:sun&&d<.9988||sun&&r(a.sunC,s.sunC)>.12||r(a.side,s.side)>.12?1:0;}
  ask(B,s){const m=B.b;this.wait={id:++this.id,B,s,t:performance.now()};this.w.postMessage({t:'light',id:this.id,key:B.key,rooms:m.rooms.map(r=>({min:r.min,max:r.max})),pieces:this.pieces(B),doors:B.doors.filter(D=>D.d.ext&&!D.d.glass&&!(D.dead||D.hp<=0)).map(D=>D.d),...s});}
  // what stands in the light: everything of some size that is still whole
  pieces(B){const o=[];for(let i=0;i<B.ps.length;i++){const p=B.ps[i],s=p.s;if(p.g||B.isDead(i)||s[0]*s[1]<.07&&s[1]*s[2]<.07&&s[0]*s[2]<.07)continue;o.push({k:p.k,p:p.p,s,r:p.r,c:p.mi&&p.ci?p.ci:p.c,lb:p.lb});}return o;}
  got(m){const w=this.wait;if(m.t==='err'){this.wait=null;const B=w?.B;if(B)B.novol=1;console.error('room light',m.key,m.e);return;}if(m.t!=='light'||!w||m.id!==w.id)return;this.wait=null;this.ms=performance.now()-w.t;const B=w.B;if(B.L&&B.L.B!==B)return;
    let e=this.kept.get(B);const[nx,ny,nz]=m.n;if(e&&(e.n+''!==m.n+'')){e.T.dispose();e=null;}
    if(!e){const d=new Uint16Array(nx*ny*nz*8),T=new THREE.Data3DTexture(d,nx,ny,nz*2);T.format=THREE.RGBAFormat;T.type=THREE.HalfFloatType;T.minFilter=T.magFilter=THREE.LinearFilter;T.unpackAlignment=1;T.generateMipmaps=false;e={T,n:m.n};this.kept.set(B,e);}
    e.T.image.data.set(m.a,0);e.T.image.data.set(m.b,m.a.length);e.T.needsUpdate=true;Object.assign(e,{lo:m.lo,h:m.h,s:w.s,mean:m.mean});
    for(const[b,o]of this.kept)if(this.kept.size>KEEP&&o!==e&&b!==this.B){o.T.dispose();this.kept.delete(b);}}
  // how bright it is at a place of the building whose light is in use
  at(x,y,z){const e=this.now,B=this.B;if(!e||!B||this.k<=0)return null;const l=B.local({x,y,z}),i=[0,1,2].map(k=>Math.round((l[k]-e.lo[k])/e.h));if(i.some((v,k)=>v<0||v>=e.n[k]))return null;const j=((i[2]*e.n[1]+i[1])*e.n[0]+i[0])*4,d=e.T.image.data,f=THREE.DataUtils.fromHalfFloat,w=f(d[j+3]);return w<.5?null:(f(d[j])*.21+f(d[j+1])*.72+f(d[j+2])*.07)*this.scale;}
  // the building it should be for: the one we are in, else the nearest whose rooms are there, and not a new one at every step
  pick(){const W=this.W,c=W.cam.position,ok=B=>B&&!B.isProp&&!B.novol&&B.inner===2&&B.b?.rooms?.length&&B.b.h<30;if(ok(W.inB))return W.inB;let b=null,bd=NEAR;for(const B of W.near||[]){if(!ok(B))continue;const l=B.local(c),d=hypot(max(0,abs(l[0])-B.box[0]),max(0,abs(l[2])-B.box[2]))-(B===this.B?2.5:0);if(d<bd){bd=d;b=B;}}return b;}
  update(dt){const W=this.W;if(!this.w)return;const B=this.on&&!W.metro?.on?this.pick():null;
    if(B!==this.B||this.now&&this.kept.get(B)!==this.now){this.k=W.snapF?0:max(0,this.k-dt*5);if(this.k<=0){this.B=B;this.now=null;}}
    if(this.B){const e=this.kept.get(this.B);if(e&&e.T.image){if(this.now!==e){this.now=e;this.B0=this.B;}this.k=min(1,this.k+dt*1.6);}}
    if(B&&!this.wait&&(this.t-=dt)<0){const e=this.kept.get(B),s=this.state(B),o=e?this.old(e,s):2;if(o){this.t=o>1?.4:6;if(!e||o)this.ask(B,s);}else this.t=.5;}
    const e=this.now;U.uVk.value=e?this.k:0;if(!e)return;const b=this.B0,h=e.h,n=e.n;U.tVol.value=e.T;U.uVa.value.set(b.x,b.y,b.z,1/h);U.uVb.value.set(e.lo[0],e.lo[1],e.lo[2],h);U.uVc.value.set(b.c,b.s,0,0);U.uVn.value.set(n[0],n[1],n[2]);
    // the light outside may have become a little brighter or darker since
    const s=this.sky,v=U.uVs.value;for(let k=0;k<3;k++)v.setComponent(k,cl((s.side[k]*GAIN.sky+1e-5)/(e.s.side[k]+1e-5),.3,3));this.scale=v.x*.21+v.y*.72+v.z*.07;}
}
