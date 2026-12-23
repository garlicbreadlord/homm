// Instanced renderer for pieces. Every wall panel, plank, chair leg and lamp nearby lives in one
// of seven instanced meshes, so a whole street costs a handful of draw calls. Pieces come in blocks
// (one shape, one building part). A block owns its data and, while shown, a run of slots on the GPU.
// Showing, hiding and editing upload only the slots that changed; holes are closed a little each frame.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {F,packOne,shapeOf} from './lod.js';

function chamferBox(){ // 24 inset corners; face quads + 12 edge quads + 8 corner triangles
  const P=[],N=[],B=[],I=[],id={};
  for(let a=0;a<3;a++)for(const s of[-1,1])for(const u of[-1,1])for(const v of[-1,1]){const p=[0,0,0],n=[0,0,0],b=[1,1,1];p[a]=s/2;p[(a+1)%3]=u/2;p[(a+2)%3]=v/2;n[a]=s;b[a]=0;id[a+'|'+p.map(Math.sign)]=P.length/3;P.push(...p);N.push(...n);B.push(...b);}
  const get=(a,p)=>id[a+'|'+p],V=i=>new THREE.Vector3(P[i*3],P[i*3+1],P[i*3+2]).addScaledVector(new THREE.Vector3(N[i*3],N[i*3+1],N[i*3+2]),.2);
  const tri=(a,b,c)=>{const x=V(a),y=V(b),z=V(c),n=y.clone().sub(x).cross(z.clone().sub(x)),m=x.add(y).add(z);n.dot(m)>0?I.push(a,b,c):I.push(a,c,b);};
  for(let a=0;a<3;a++)for(const s of[-1,1]){const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{const p=[0,0,0];p[a]=s;p[(a+1)%3]=u;p[(a+2)%3]=v;return get(a,p);});tri(q[0],q[1],q[2]);tri(q[0],q[2],q[3]);}
  for(let a=0;a<3;a++){const b=(a+1)%3,c=(a+2)%3;for(const u of[-1,1])for(const v of[-1,1]){const m=t=>{const p=[0,0,0];p[a]=t;p[b]=u;p[c]=v;return p;};const A=get(b,m(-1)),B2=get(b,m(1)),C=get(c,m(1)),D=get(c,m(-1));tri(A,B2,C);tri(A,C,D);}}
  for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])tri(get(0,[x,y,z]),get(1,[x,y,z]),get(2,[x,y,z]));
  return mk(P,N,B,I);
}
function mk(P,N,B,I,UV){const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('bev',new THREE.Float32BufferAttribute(B||new Array(P.length).fill(0),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV||new Array(P.length/3*2).fill(0),2));g.setIndex(I);return g;}
const from=(g,fix)=>{fix&&fix(g);const a=g.attributes,ix=g.index?[...g.index.array]:[...Array(a.position.count).keys()];return mk([...a.position.array],[...a.normal.array],null,ix,[...a.uv.array]);};
const wedge=()=>{const s=new THREE.Shape();s.moveTo(-.5,-.5);s.lineTo(.5,-.5);s.lineTo(-.5,.5);const g=new THREE.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return from(g);};
export const SHAPES={
  panel:()=>from(new THREE.BoxGeometry(1,1,1)),box:chamferBox,cyl:()=>from(new THREE.CylinderGeometry(.5,.5,1,18,1)),
  cone:()=>from(new THREE.CylinderGeometry(.3,.5,1,18,1)),wedge,sph:()=>from(new THREE.SphereGeometry(.5,16,11)),glass:()=>from(new THREE.BoxGeometry(1,1,1))
};

// Empty slots hold a speck far below the ground: a zero matrix would divide by zero in the shader
const GONE=new Float32Array(16);GONE[0]=GONE[5]=GONE[10]=1e-3;GONE[13]=-9e3;GONE[15]=1;
const ZERO=new Float32Array(64*F);for(let i=0;i<64;i++)ZERO.set(GONE,i*F);
class Pool{ // slots of one shape
  constructor(scene,geo,mat,cap,glass){const m=this.m=new THREE.InstancedMesh(geo,mat,1);this.g=geo;this.live=0;this.n=0;this.bl=[];this.holes=[];this.dirty=[];this.grow(cap);
    m.frustumCulled=false;m.count=0;m.visible=false;m.castShadow=!glass;m.receiveShadow=!glass;if(glass)m.renderOrder=5;scene.add(m);}
  grow(cap){const a=new Float32Array(cap*F);if(this.a)a.set(this.a);this.a=a;this.cap=cap;this.dirty.length=0;const ib=this.ib=new THREE.InstancedInterleavedBuffer(a,F,1);ib.setUsage(THREE.DynamicDrawUsage);
    this.m.instanceMatrix=new THREE.InterleavedBufferAttribute(ib,16,0);['aO','aT','aI','aL'].forEach((n,i)=>this.g.setAttribute(n,new THREE.InterleavedBufferAttribute(ib,4,16+i*4)));}
  find(o){let a=0,b=this.bl.length;while(a<b){const c=a+b>>1;this.bl[c].o<o?a=c+1:b=c;}return a;}
  take(n,below=1e9){for(let i=0;i<this.holes.length;i++){const h=this.holes[i];if(h[0]>=below)break;if(h[1]>=n){const o=h[0];h[0]+=n;h[1]-=n;if(!h[1])this.holes.splice(i,1);return o;}}return-1;}
  free(o,n){let a=0,b=this.holes.length;const H=this.holes;while(a<b){const c=a+b>>1;H[c][0]<o?a=c+1:b=c;}const p=H[a-1],q=H[a];if(p&&p[0]+p[1]===o){p[1]+=n;if(q&&p[0]+p[1]===q[0]){p[1]+=q[1];H.splice(a,1);}}else if(q&&o+n===q[0]){q[0]=o;q[1]+=n;}else H.splice(a,0,[o,n]);
    const l=H[H.length-1];if(l&&l[0]+l[1]===this.n){this.n=l[0];H.pop();}}
  place(b){let o=this.take(b.n);if(o<0){o=this.n;if(o+b.n>this.cap)this.grow(Math.max(o+b.n,this.cap*1.5|0));this.n+=b.n;}b.o=o;const i=this.find(o);i===this.bl.length?this.bl.push(b):this.bl.splice(i,0,b);this.a.set(b.d,o*F);this.dirty.push([o,b.n]);this.live+=b.n;}
  drop(b){const o=b.o,n=b.n,i=this.find(o);this.bl.splice(i,1);b.o=-1;this.live-=n;for(let k=0;k<n;k+=64)this.a.set(ZERO.subarray(0,Math.min(64,n-k)*F),(o+k)*F);const was=this.n;this.free(o,n);if(o<this.n)this.dirty.push([o,Math.min(n,this.n-o)]);}
  flush(){let moved=0;
    while(this.n-this.live>Math.max(64,this.live*.22)&&moved<600){const b=this.bl[this.bl.length-1];if(!b){break;}const o=this.take(b.n,b.o);if(o<0){if(this.squeeze(b))moved+=b.n;else break;continue;}moved+=b.n;this.bl.pop();const old=b.o;b.o=o;const i=this.find(o);this.bl.splice(i,0,b);this.a.set(b.d,o*F);this.dirty.push([o,b.n]);this.free(old,b.n);}
    const D=this.dirty;if(D.length){D.sort((a,b)=>a[0]-b[0]);let[o,n]=D[0],ib=this.ib;const put=()=>{n=Math.min(n,this.n-o);if(n>0)ib.addUpdateRange(o*F,n*F);};for(let i=1;i<D.length;i++){const[a,c]=D[i];if(a<=o+n+24)n=Math.max(n,a+c-o);else{put();o=a;n=c;}}put();if(ib.updateRanges.length>400){ib.clearUpdateRanges();ib.addUpdateRange(0,this.n*F);}if(ib.updateRanges.length)ib.needsUpdate=true;this.up=ib.updateRanges.reduce((s,r)=>s+r.count,0)/F;D.length=0;}else this.up=0;
    this.m.count=this.n;this.m.visible=this.live>0;}
  // No single hole fits the last block: slide the block after the first hole down over it
  squeeze(){const h=this.holes[0];if(!h)return 0;const b=this.bl[this.find(h[0]+h[1])];if(!b)return 0;const old=b.o,o=h[0];b.o=o;this.holes.shift();this.a.set(b.d,o*F);this.dirty.push([o,b.n]);const f=o+b.n,n=old+b.n-f;for(let k=0;k<n;k+=64)this.a.set(ZERO.subarray(0,Math.min(64,n-k)*F),(f+k)*F);this.dirty.push([f,n]);this.free(f,n);return 1;}
}
export {GONE};
export class Prims{
  constructor(scene,low=false){
    const LO={box:SHAPES.panel,cyl:()=>from(new THREE.CylinderGeometry(.5,.5,1,10,1)),cone:()=>from(new THREE.CylinderGeometry(.3,.5,1,10,1)),sph:()=>from(new THREE.SphereGeometry(.5,9,6))},cap={panel:12000,box:24000,cyl:5000,cone:600,wedge:900,sph:3000,glass:900};this.sets={};
    for(const k in SHAPES){const glass=k==='glass',round=/cyl|cone|sph/.test(k);
      const mat=patch(new THREE.MeshStandardMaterial(glass?{transparent:true,opacity:.16,depthWrite:false,color:0xffffff}:{color:0xffffff}),'prim',{...(round?{PRIM_ROUND:1}:{}),...(glass?{IS_GLASS:1}:{}),NSCALE:'1.0'});
      this.sets[k]=new Pool(scene,(low&&LO[k]||SHAPES[k])(),mat,low?cap[k]>>1:cap[k],glass);}
  }
  // A block of packed instances (F floats each, world space). Not drawn until shown.
  block(k,d,show){const b={k,d,n:d.length/F,o:-1};if(show)this.show(b,1);return b;}
  show(b,v){if(!b.n||(b.o>=0)===!!v)return;v?this.sets[b.k].place(b):this.sets[b.k].drop(b);}
  // One piece on its own: debris, thrown things. m: world matrix without scale (else p's own place is used).
  one(p){const d=new Float32Array(F);packOne(p,d);return{b:this.block(shapeOf(p),d,1),i:0};}
  copy(h){return{b:this.block(h.b.k,h.b.d.slice(h.i*F,h.i*F+F),1),i:0};}
  put(h,from=0,n=F){const b=h.b;if(b.o<0)return;const S=this.sets[b.k],a=h.i*F+from;S.a.set(b.d.subarray(a,a+n),(b.o+h.i)*F+from);S.dirty.push([b.o+h.i,1]);}
  remove(h){if(!h)return;if(h.b.n===1)return this.show(h.b,0);h.b.d.set(GONE,h.i*F);this.put(h,0,16);}
  setMatrix(h,m){m.toArray(h.b.d,h.i*F);this.put(h,0,16);}
  getMatrix(h,m){return m.fromArray(h.b.d,h.i*F);}
  setEmissive(h,e){if(!h)return;h.b.d[h.i*F+23]=e;this.put(h,23,1);}
  setBroken(h){h.b.d[h.i*F+30]=1;this.put(h,30,1);}
  color(h){const o=h.i*F+20;return h.b.d.slice(o,o+3);}
  flush(){for(const k in this.sets)this.sets[k].flush();}
  stats(){let n=0,l=0,u=0;for(const k in this.sets){const s=this.sets[k];n+=s.n;l+=s.live;u+=s.up||0;}return{slots:n,shown:l,uploaded:u};}
}
