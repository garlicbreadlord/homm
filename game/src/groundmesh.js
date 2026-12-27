// The ground as a mesh. Near the camera: chunks of 48 x 48 cells at full or half detail, made when they are first needed.
// Everything further away: nine big meshes that hold every chunk at a quarter of the detail, with an index list that
// is put together again when a chunk changes its level. So the whole ground is a couple of dozen draw calls.
import * as THREE from 'three';
import {handOver} from './blob.js';
const PER=48,Q=4;
const idx={};
// Index lists for a chunk of nx by nz cells, at steps 1, 2, 4, 8, with a skirt round the edge that hides the joints
function index(nx,nz){const key=nx+'_'+nz;if(idx[key])return idx[key];return idx[key]=[1,2,4,8].map(s=>{const I=[],X=[],Z=[];for(let x=0;x<nx;x+=s)X.push(x);X.push(nx);for(let z=0;z<nz;z+=s)Z.push(z);Z.push(nz);const id=(x,z)=>z*(nx+1)+x,sk=(nx+1)*(nz+1);
    for(let j=0;j<Z.length-1;j++)for(let i=0;i<X.length-1;i++){const a=id(X[i],Z[j]),b=id(X[i],Z[j+1]),c=id(X[i+1],Z[j]),d=id(X[i+1],Z[j+1]);if((i+j)&1)I.push(a,b,c,c,b,d);else I.push(a,b,d,a,d,c);}
    for(let i=0;i<X.length-1;i++)for(const[z,f]of[[0,1],[nz,0]]){const a=id(X[i],z),b=id(X[i+1],z),c=sk+(z?nx+1:0)+X[i],d=sk+(z?nx+1:0)+X[i+1];f?I.push(a,b,c,b,d,c):I.push(a,c,b,b,c,d);}
    for(let j=0;j<Z.length-1;j++)for(const[x,f]of[[0,0],[nx,1]]){const o=sk+2*(nx+1)+(x?nz+1:0),a=id(x,Z[j]),b=id(x,Z[j+1]),c=o+Z[j],d=o+Z[j+1];f?I.push(a,b,c,b,d,c):I.push(a,c,b,b,c,d);}
    return new Uint16Array(I);});}
export class GroundMesh{
  constructor(scene,W,SIZE,mat,low){const n=this.n=W.n,cells=n-1,CH=Math.ceil(cells/PER);Object.assign(this,{scene,W,SIZE,mat,low,k:SIZE/cells,half:SIZE/2,use:0});this.chunks=[];this.regs=[];this.live=[];this.bufs={};
    const R=Math.ceil(CH/3),regs=new Map();
    for(let cx=0;cx<CH;cx++)for(let cz=0;cz<CH;cz++){const x0=cx*PER,z0=cz*PER,nx=Math.min(PER,cells-x0),nz=Math.min(PER,cells-z0);if(nx<1||nz<1)continue;const c={x0,z0,nx,nz,x:(x0+nx/2)*this.k-this.half,z:(z0+nz/2)*this.k-this.half,r:PER*this.k*.71,l:-1,m:null},q=(cx/R|0)*3+(cz/R|0);let r=regs.get(q);if(!r)regs.set(q,r={c:[],dirty:1});r.c.push(c);c.reg=r;this.chunks.push(c);}
    for(const r of regs.values()){let nv=0,ni=0;for(const c of r.c){c.qx=Math.ceil(c.nx/Q);c.qz=Math.ceil(c.nz/Q);c.o=nv;nv+=(c.qx+1)*(c.qz+1)+2*(c.qx+1)+2*(c.qz+1);ni+=index(c.qx,c.qz)[0].length;}
      const P=new Float32Array(nv*3),N=new Int8Array(nv*4);for(const c of r.c)this.fill(c,Q,c.qx,c.qz,P,N,c.o);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.computeBoundingSphere();
      r.i=new THREE.BufferAttribute(nv>65535?new Uint32Array(ni):new Uint16Array(ni),1);r.i.setUsage(THREE.DynamicDrawUsage);g.setIndex(r.i);handOver(g,'index');const m=r.m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=false;scene.add(m);this.regs.push(r);}}
  fill(c,s,nx,nz,P,M,i){const n=this.n,k=this.k,H=this.W.H,at=(a,b)=>H[Math.min(n-1,Math.max(0,b))*n+Math.min(n-1,Math.max(0,a))],half=this.half,put=(x,z,d)=>{const gx=c.x0+Math.min(c.nx,x*s),gz=c.z0+Math.min(c.nz,z*s);P[i*3]=gx*k-half;P[i*3+1]=at(gx,gz)-d;P[i*3+2]=gz*k-half;const a=at(gx-1,gz)-at(gx+1,gz),b=at(gx,gz-1)-at(gx,gz+1),l=Math.hypot(a,2*k,b);M[i*4]=a/l*127;M[i*4+1]=2*k/l*127;M[i*4+2]=b/l*127;i++;};
    for(let z=0;z<=nz;z++)for(let x=0;x<=nx;x++)put(x,z,0);for(let x=0;x<=nx;x++)put(x,0,1.5);for(let x=0;x<=nx;x++)put(x,nz,1.5);for(let z=0;z<=nz;z++)put(0,z,1.5);for(let z=0;z<=nz;z++)put(nx,z,1.5);}
  near(c){const N=(c.nx+1)*(c.nz+1)+2*(c.nx+1)+2*(c.nz+1),P=new Float32Array(N*3),M=new Int8Array(N*4);this.fill(c,1,c.nx,c.nz,P,M,0);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(M,4,true));handOver(g);const m=c.m=new THREE.Mesh(g,this.mat);m.receiveShadow=true;m.castShadow=false;this.scene.add(m);this.live.push(c);}
  // One index buffer per shape and level on the graphics card, shared by all chunks
  ib(c,l){const k=c.nx+'_'+c.nz+'_'+l;return this.bufs[k]||(this.bufs[k]=new THREE.BufferAttribute(index(c.nx,c.nz)[l],1));}
  update(x,z,up){const lo=this.low?.6:1,A=55*lo,B=170*lo,C=420*lo,E=this.low?430:1e9,h=Math.max(0,up-20)*.5,show=(c,l)=>{c.m.geometry.setIndex(this.ib(c,l));c.m.visible=true;};let best=null,bd=1e9,bl=0;for(const c of this.chunks){const d=Math.max(0,Math.hypot(x-c.x,z-c.z)-c.r)+h;let l=d<A?0:d<B?1:d<C?2:d<E?3:4;if(l===c.l)continue;
      if(l<2){if(!c.m){if(c.l>=0){if(d<bd){bd=d;best=c;bl=l;}continue;}this.near(c);}show(c,l);}else if(c.m)c.m.visible=false;
      if(l>1||c.l>1||c.l<0)c.reg.dirty=1;c.l=l;c.t=++this.use;}
    if(best){const c=best;this.near(c);show(c,bl);c.reg.dirty=1;c.l=bl;c.t=++this.use;} // one new piece a frame, the nearest first: after a jump one stood on coarse ground for half a second
    if(this.live.length>(this.low?60:120)){const f=this.live.filter(c=>c.l>1).sort((a,b)=>a.t-b.t)[0];if(f){this.scene.remove(f.m);f.m.geometry.setIndex(null);f.m.geometry.dispose();f.m=null;this.live.splice(this.live.indexOf(f),1);}}
    for(const r of this.regs){if(!r.dirty)continue;r.dirty=0;const a=r.i.array;let n=0;for(const c of r.c){if(c.l<2)continue;const L=index(c.qx,c.qz)[c.l-2];for(let i=0;i<L.length;i++)a[n+i]=L[i]+c.o;n+=L.length;}r.i.clearUpdateRanges();r.i.addUpdateRange(0,n);r.i.needsUpdate=true;r.m.geometry.setDrawRange(0,n);r.m.visible=n>0;}}
}
// Cuts a flat, town-wide mesh into tiles, so only those in view are drawn. far: tile distance past which it is not drawn.
export function tiles(m,T,pick,far=1e9){const g=m.geometry,P=g.attributes.position,I=g.index.array,by=new Map(),out=[];for(let i=0;i<I.length;i+=3){const a=I[i];if(pick&&!pick(a))continue;const k=Math.floor(P.getX(a)/T)*4096+Math.floor(P.getZ(a)/T);let l=by.get(k);if(!l)by.set(k,l=[]);l.push(a,I[i+1],I[i+2]);}
  for(const l of by.values()){const id=new Map(),ix=l.map(v=>{let j=id.get(v);if(j===undefined)id.set(v,j=id.size);return j;}),q=new THREE.BufferGeometry();for(const n in g.attributes){const A=g.attributes[n],s=A.itemSize,a=new Float32Array(id.size*s);for(const[v,j]of id)for(let c=0;c<s;c++)a[j*s+c]=A.array[v*s+c];q.setAttribute(n,new THREE.BufferAttribute(a,s));}
    q.setIndex(ix);const o=new THREE.Mesh(handOver(q),m.material);o.receiveShadow=m.receiveShadow;o.renderOrder=m.renderOrder;o.far=far;out.push(o);}
  return out;}
