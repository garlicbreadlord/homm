// Keeps the world around the player real and the rest cheap.
//  near    every piece of a building: drawn, breakable, with doors, lamps and rooms
//  middle  one mesh per plan made of its real outside faces, instanced, tinted per lot
//  far     a hundred or so triangles per building
// The new level is always drawn before the old one dissolves, so there is never a gap.
import {mapFile} from './maps/index.js';
import * as THREE from 'three';
import {patch,U} from './shaders.js';
import {F,lin,pack,packOne,expand,shapeOf,boxes,rot} from './lod.js';
import {GONE} from './prims.js';
import {loadBytes,unstep,handOver} from './blob.js';
import {LOTS,PROPS,propPieces} from './townapi.js';
const V3=THREE.Vector3,now=()=>performance.now(),hyp=(x,y,z=0)=>Math.sqrt(x*x+y*y+z*z),ONE=new V3(1,1,1),UP=new V3(0,1,0);
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p;
const STRUCT={found:1,wall:1,floor:1,roof:1};

// ---------------------------------------------------------------- pieces and the sites they belong to
const E0=new THREE.Euler(),Q0=new THREE.Quaternion();
export class Piece{ // made the first time something touches it
  constructor(B,i){const p=B.ps[i];this.t='piece';this.p=p;this.B=B;this.i=i;this.hp=p.hp||30;this.dead=B.dead&&B.dead[i]?1:0;this.col=null;this.low=!B.isProp&&(p.sup==='found'||p.sup==='floor')&&p.p[1]+p.s[1]/2<.85;this.wp=B.world(p.p);}
  get wm(){if(this._m)return this._m;const r=this.p.r;E0.set(r?r[0]:0,r?r[1]:0,r?r[2]:0,'YXZ');return this._m=new THREE.Matrix4().makeRotationFromEuler(E0).setPosition(...this.p.p).premultiply(this.B.xf);}
  quat(q){const r=this.p.r;q.copy(this.B.q);if(r&&(r[0]||r[1]||r[2]))q.multiply(Q0.setFromEuler(E0.set(r[0],r[1],r[2],'YXZ')));return q;}
  get h(){const B=this.B,P=B.P,b=B.blocks[P.blk[this.i]];return b?{b,i:P.slot[this.i]}:null;}
}
export class Site{
  constructor(x,y,z,yaw,isProp){Object.assign(this,{x,y,z,yaw,c:Math.cos(yaw),s:Math.sin(yaw),isProp:!!isProp,ents:[],blocks:[],lights:[],uses:[],doors:[],ramps:[],gI:{vis:0},ready:0,cols:new Set(),lost:[]});
    this.xf=new THREE.Matrix4().makeRotationY(yaw).setPosition(x,y,z);this.q=new THREE.Quaternion().setFromAxisAngle(UP,yaw);}
  world(p){return new V3(this.x+p[0]*this.c+p[2]*this.s,this.y+p[1],this.z-p[0]*this.s+p[2]*this.c);}
  local(p){const x=p.x-this.x,z=p.z-this.z;return[x*this.c-z*this.s,p.y-this.y,x*this.s+z*this.c];}
  ent(i){return this.ents[i]||(this.ents[i]=new Piece(this,i));}
  grpEnts(g){return(this.grp[g]||[]).map(i=>this.ent(i));}
  isDead(i){return this.dead?this.dead[i]:0;}
  kill(i){(this.dead||(this.dead=new Uint8Array(this.n)))[i]=1;this.hurts=(this.hurts||0)+1;this.deaths=(this.deaths||0)+1;}
}

// ---------------------------------------------------------------- distant meshes
const PAL=['wall','trim','door','roof','accent'],num=h=>parseInt((h||'#b4b4b4').slice(1).replace(/^(.)(.)(.)$/,'$1$1$2$2$3$3'),16);
function lodMat(low,tile,lots){ // pieces shader, plus palette per copy and a dissolve
  const m=patch(new THREE.MeshStandardMaterial(),'prim',{LODMESH:tile?2:1,NSCALE:'1.0'}),o=m.onBeforeCompile;
  m.onBeforeCompile=s=>{o(s);const at=/\baT\b/g,k=s.vertexShader.indexOf('void main');let head=s.vertexShader.slice(0,k),main=s.vertexShader.slice(k);
    if(tile){head+='attribute vec3 aC;uniform vec3 uPropR;\n#ifdef LODFADE\nvarying float vFade;\n#endif\n';
      main=main.replace('#include <project_vertex>','float cd=distance(aC.xy,cameraPosition.xz);float cf=aC.z>0.?smoothstep(uPropR.x,uPropR.y,cd):0.;if(cf<=0.||cd>uPropR.z)transformed=vec3(0.,-9e3,0.);\n#ifdef LODFADE\nvFade=cf;\n#endif\n#include <project_vertex>');
      if(lots){head=head.replace('uniform vec3 uPropR;','uniform sampler2D uLots;');main=main.replace(/float cd=distance[^\n]*/,'float cf=texelFetch(uLots,ivec2(int(aC.x+.5),0),0).r;if(cf<.004)transformed=vec3(0.,-9e3,0.);');}}
    else{head+=`attribute vec4 iP0;attribute vec4 iP1;
#ifdef LODFADE
varying float vFade;
#endif
vec3 unp(float p){vec3 c=vec3(floor(p/65536.),mod(floor(p/256.),256.),mod(p,256.))/255.;return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
vec3 palOf(float r){return r<.5?vec3(1.):unp(r<1.5?iP0.x:r<2.5?iP0.y:r<3.5?iP0.z:r<4.5?iP0.w:iP1.x);}
`;main=main.replace(at,'vec4(aT.rgb*palOf(aL.w),aT.w)').replace('#include <project_vertex>','#ifdef LODFADE\nvFade=iP1.y;\n#endif\n#include <project_vertex>');}
    s.vertexShader=head+main;if(tile)s.uniforms[lots?'uLots':'uPropR']=tile;
    s.fragmentShader=s.fragmentShader.replace('void main() {',`#ifdef LODFADE
varying float vFade;
#endif
void main() {
#ifdef LODFADE
if(vFade<.999&&fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>=vFade)discard;
#endif`).replace('#include <roughnessmap_fragment>','if(fL.z<-.5){diffuseColor.rgb=vec3(.018,.022,.026);gRough=.07;gNm=vec2(0.);}\n#include <roughnessmap_fragment>').replace('float roughnessFactor=gRough;','if(fL.z<-.5){diffuseColor.rgb=vec3(.018,.022,.026);gRough=.07;gNm=vec2(0.);\n#if NUM_SPOT_LIGHTS>0\ngGlow+=winGlow(vWP);\n#endif\n}float roughnessFactor=gRough;');
    const D=low?'':'#define LODFADE\n';s.vertexShader=D+s.vertexShader;s.fragmentShader=D+s.fragmentShader;};
  const k=m.customProgramCacheKey();m.customProgramCacheKey=()=>k+(lots?'lots':'')+(low?'low':'');return m;}
// Shadows of the merged meshes: buildings by the table of lots (g: does it shade cascade 1, b: cascade 2), street furniture unless it was knocked over
function tileDepth(tex){const m=new THREE.MeshDepthMaterial();m.onBeforeCompile=s=>{if(tex)s.uniforms.uLots=tex;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aC;'+(tex?'uniform sampler2D uLots;':'')).replace('#include <project_vertex>',(tex?'{vec4 k=texelFetch(uLots,ivec2(int(aC.x+.5),0),0);if((projectionMatrix[0][0]>.012?k.g:k.b)<.5)transformed=vec3(0.,-9e3,0.);}':'if(aC.z<.5)transformed=vec3(0.,-9e3,0.);')+'\n#include <project_vertex>');};m.customProgramCacheKey=()=>'tiledepth'+!!tex;return m;}
// Smallest squared distance, less the squared reach, from box o of b to the places in SQ
const SQ=new Float64Array(96);
function apart(b,o,n){let m=1e9;const x0=b[o],y0=b[o+1],z0=b[o+2],x1=b[o+3],y1=b[o+4],z1=b[o+5];for(let j=0;j<n;j++){const k=j*4,x=SQ[k],y=SQ[k+1],z=SQ[k+2],r=SQ[k+3],dx=x<x0?x0-x:x>x1?x-x1:0,dy=y<y0?y0-y:y>y1?y-y1:0,dz=z<z0?z0-z:z>z1?z-z1:0,d=dx*dx+dy*dy*.6+dz*dz-r*r;if(d<m)m=d;}return m;}
const NOIN=new Float32Array([0,0,0,-1]);
function geo(u8){const x=expand(u8),g=new THREE.InstancedBufferGeometry(),B=THREE.BufferAttribute;g.setAttribute('position',new B(x.P,3));g.setAttribute('normal',new B(x.N,4,true));g.setAttribute('aO',new B(x.O,4));g.setAttribute('aT',new B(x.T,4));g.setAttribute('aL',new B(x.L,4));g.setIndex(new B(x.I,1));
  const z=(n,v)=>{const a=new THREE.InstancedBufferAttribute(v,n);a.meshPerAttribute=1e6;g.setAttribute(n===4?'aI':'x',a);};z(4,NOIN);return handOver(g,'aI');}
const NEAREST=(a,b)=>a.cd-b.cd;
class Copies{ // one mesh drawn for many lots
  constructor(scene,g,mat,cast){this.cap=0;this.g=g;this.key=0;const m=this.m=new THREE.InstancedMesh(g,mat,1);m.frustumCulled=false;m.count=0;m.visible=false;m.renderOrder=-5;m.castShadow=cast;if(cast)m.layers.mask=13;m.receiveShadow=true;scene.add(m);this.scene=scene;}
  set(L,fk){let k=L.length;for(const l of L)k=(Math.imul(k,1000003)+l.i*256+(l[fk]*255|0))|0;if(k===this.key)return 0;this.key=k;const n=L.length,m=this.m;if(n>this.cap){const c=this.cap=Math.max(4,n*1.6|0);const mk=q=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(c*q),q);a.setUsage(THREE.DynamicDrawUsage);return a;};m.instanceMatrix=mk(16);this.g.setAttribute('iP0',this.p0=mk(4));this.g.setAttribute('iP1',this.p1=mk(4));}
    for(let i=0;i<n;i++){const l=L[i];m.instanceMatrix.array.set(l.mat,i*16);this.p0.array.set(l.pk,i*4);this.p1.array[i*4]=l.pk4;this.p1.array[i*4+1]=l[fk];}
    for(const a of[m.instanceMatrix,this.p0,this.p1]){a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;}m.count=n;m.visible=n>0;return n;}
  dispose(){this.scene.remove(this.m);this.g.dispose();}
}

// Many meshes, each turned about y and moved, as one. parts [{x,y,z,yaw,m:expanded,c:[3 numbers for aC],pal,i}]
function*fuse(parts,keep='aI'){let nv=0,ni=0;for(const p of parts){nv+=p.m.n;ni+=p.m.I.length;}const P=new Float32Array(nv*3),N=new Int8Array(nv*4),O=new Float32Array(nv*4),T=new Float32Array(nv*4),Lr=new Int8Array(nv*4),C=new Float32Array(nv*3),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni),at=new Map();let k=0,q=0,v=0,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;
  for(const p of parts){const x=p.m,c=Math.cos(p.yaw),s=Math.sin(p.yaw);O.set(x.O,v*4);T.set(x.T,v*4);Lr.set(x.L,v*4);for(let i=0;i<x.n;i++){const a=(v+i)*3,b=i*3,X=x.P[b],Y=x.P[b+1],Z=x.P[b+2],n=(v+i)*4,m=i*4,nx=x.N[m],nz=x.N[m+2],ax=P[a]=X*c+Z*s+p.x,ay=P[a+1]=Y+p.y,az=P[a+2]=Z*c-X*s+p.z;N[n]=nx*c+nz*s;N[n+1]=x.N[m+1];N[n+2]=nz*c-nx*s;
      if(ax<x0)x0=ax;if(ax>x1)x1=ax;if(ay<y0)y0=ay;if(ay>y1)y1=ay;if(az<z0)z0=az;if(az>z1)z1=az;
      // texture position minus world position, on the axis the turned face now uses
      const oy=x.O[m+1]+Y-P[a+1],u=Math.abs(nx)>Math.abs(nz)?x.O[m+2]+Z:x.O[m]+X;O[n+1]=oy;if(Math.abs(x.N[m+1])<90){O[n]=u-P[a];O[n+2]=u-P[a+2];}else{O[n]=x.O[m]+X-P[a];O[n+2]=x.O[m+2]+Z-P[a+2];}
      const r=p.pal&&x.L[m+3];if(r)for(let j=0;j<3;j++)T[n+j]*=p.pal[r][j];C.set(p.c,a);}for(let i=0;i<x.I.length;i++)I[k++]=x.I[i]+v;at.set(p.i,[v,x.n]);v+=x.n;if(++q%6===0)yield;}
  const g=new THREE.InstancedBufferGeometry(),A=THREE.BufferAttribute;g.setAttribute('position',new A(P,3));g.setAttribute('normal',new A(N,4,true));g.setAttribute('aO',new A(O,4));g.setAttribute('aT',new A(T,4));g.setAttribute('aL',new A(Lr,4));g.setAttribute('aC',new A(C,3));g.setIndex(new A(I,1));const n=new THREE.InstancedBufferAttribute(NOIN,4);n.meshPerAttribute=1e6;g.setAttribute('aI',n);
  g.boundingSphere=new THREE.Sphere(new V3((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),hyp(x1-x0,y1-y0,z1-z0)/2);g.at=at;return handOver(g,keep);}
const tileMesh=(g,mat)=>{const m=new THREE.InstancedMesh(g,mat,1);m.setMatrixAt(0,new THREE.Matrix4());m.receiveShadow=true;m.castShadow=false;m.renderOrder=-4;return m;};

export async function loadLods(){const b=await loadBytes(mapFile('lod.png')),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),q=unstep(b.subarray(h.off),32);h.at=([o,l])=>q.subarray(o,o+l);// from a blob, because a hosted page may not start a worker from its own files
  h.worker=URL.createObjectURL(new Blob([await(await fetch(url('worker.js'))).text()],{type:'text/javascript'}));return h;}

const NOP=[];
// Places that lie wholly within another one add nothing: blasts and falling rubble leave many
const LONE=[];const lone=a=>{if(a.length<3)return a;LONE.length=0;for(let i=0;i<a.length;i++){const s=a[i];let k=1;for(let j=0;j<a.length&&k;j++){const o=a[j];if(j===i||o.r<s.r||o.r===s.r&&j>i)continue;const x=s.x-o.x,y=s.y-o.y,z=s.z-o.z,m=o.r-s.r+.3;if(x*x+y*y+z*z<=m*m)k=0;}if(k)LONE.push(s);}return LONE;};
const still=(A,S)=>{if(A.length!==S.length)return false;for(let i=0;i<S.length;i++){const a=A[i],s=S[i],x=s.x-a[0],y=s.y-a[1],z=s.z-a[2];if(a[3]!==s.r||x*x+y*y+z*z>.1225)return false;}return true;};
export class Stream{
  // hooks: door(B,d,i) makes a door, light(B,l,ext) a lamp, undoor(D), unlight(L)
  constructor(W,scene,lods,hooks){
    this.W=W;this.scene=scene;this.lods=lods;this.hooks=hooks;const low=this.low=W.q.low;
    this.R=low?{near:33,out:42,mid:150,far:900,in:15,prop:32,propM:74,tall:180}:{near:55,out:66,mid:260,far:1600,in:27,prop:52,propM:130,tall:380};
    this.tpl=new Map();this.jobs=[];this.near=[];this.budget=low?1.6:2;this.use=0;this.maxT=low?14:60;this.stat={job:0,jobMax:0,midN:0,farN:0};
    const w=this.w=new Worker(lods.worker);w.onmessage=e=>{const t=now();this.got(e.data);const d=now()-t;if(W.rec)W.rec.msg=(W.rec.msg||0)+d;};w.onerror=e=>console.error('worker',e.message);
    this.mat=lodMat(low);this.plans={};
    this.lots=LOTS.map((l,i)=>this.lot(l,i));
    this.props=PROPS.map((p,i)=>({i,p,x:p.x,y:p.y,z:p.z,yaw:p.yaw||0,B:null,sh:lods.props[i]>=0?lods.shapes[lods.props[i]]:null,hurt:0}));
    this.pg=new Map();for(const p of this.props){const k=(p.x>>4)*4096+(p.z>>4);let a=this.pg.get(k);if(!a)this.pg.set(k,a=[]);a.push(p);}
    this.ptile=new Map();for(const p of this.props){if(!p.sh)continue;const q=p.sh.tall?1:0,S=q?260:low?72:100,k=q+':'+Math.floor(p.x/S)+','+Math.floor(p.z/S);let t=this.ptile.get(k);if(!t)this.ptile.set(k,t={k,q,x:(Math.floor(p.x/S)+.5)*S,z:(Math.floor(p.z/S)+.5)*S,l:[],m:[],st:0});p.tile=t;t.l.push(p);}
    this.propR=[this.R.propM,this.R.tall].map(d=>({value:new V3(this.R.prop-12,this.R.prop-7,d)}));this.propMat=this.propR.map(r=>lodMat(low,r));this.propDepth=tileDepth();this.goneProps=[];
  }
  lot(l,i){const h=this.lods.plans[l.plan],c=Math.cos(l.yaw),s=Math.sin(l.yaw);return{i,l,x:l.x,y:l.y,z:l.z,yaw:l.yaw,r:h.so>30?Math.hypot(l.e.x1-l.e.x0,l.e.z1-l.e.z0)/2:h.r,h:h.h,plan:l.plan,hd:h,so:h.so||0,hid:0,B:null,up:0,mf:0,ff:0,sv:{doors:{},lt:{}},mat:[c,0,-s,0,0,1,0,0,s,0,c,0,l.x,l.y,l.z,1],pk:[0,1,2,3].map(k=>num(l.pal?.[PAL[k]])),pk4:num(l.pal?.accent)};}
  plan(k){let p=this.plans[k];if(!p){const h=this.lods.plans[k];p=this.plans[k]={mid:new Copies(this.scene,geo(this.lods.at(h.m)),this.mat,false),ml:[]};}return p;}
  // Everything the first frames would otherwise make on the spot
  *warm(){for(const k in this.lods.plans){this.plan(k);yield;}yield*this.farTiles();}
  // All distant buildings as a few big meshes. A small table says how visible each lot's copy is.
  *farTiles(){const T=375,by=new Map(),n=this.lots.length+140,xs={};this.table=new THREE.DataTexture(new Uint8Array(n*4),n,1);this.table.needsUpdate=true;const u={value:this.table},mat=lodMat(this.low,u,1),dep=tileDepth(u);this.far=[];
    for(const L of this.lots){const k=Math.floor(L.x/T)+','+Math.floor(L.z/T);let a=by.get(k);if(!a)by.set(k,a=[]);const x=xs[L.plan]||(xs[L.plan]=expand(this.lods.at(L.hd.f)));a.push({x:L.x,y:L.y,z:L.z,yaw:L.yaw,m:x,c:[L.i,0,1],pal:['',...PAL.map(k=>lin(L.l.pal?.[k]||'#b4b4b4'))]});}
    for(const a of by.values()){const g=yield*fuse(a),m=tileMesh(g,mat);m.castShadow=true;m.customDepthMaterial=dep;m.layers.mask=13;this.scene.add(m);this.far.push(m);yield;}}

  // ---- templates from the worker
  want(key){let t=this.tpl.get(key);if(!t){this.tpl.set(key,t={key,left:-1,ps:[]});this.w.postMessage({t:'plan',key});if(this.tpl.size>this.maxT)for(const[k,o]of this.tpl)if(o.left===0&&!o.refs&&k!==key){this.tpl.delete(k);break;}}t.used=++this.use;return t.left===0?t:null;}
  got(m){if(m.t==='err')return console.error('worker',m.key,m.e);
    if(m.t==='nav')return this.W.inside.got(m);
    if(m.t==='tpl'){const t=this.tpl.get(m.key);if(t){t.head=m;t.left=m.parts;t.refs=0;}}
    else if(m.t==='ps'){const t=this.tpl.get(m.key);if(t){t.ps.push(...m.ps);t.left--;}}
    else if(m.t==='mesh'){const L=this.lots[m.id];L.pend=0;if(L.sv.v!==m.v||!L.sv.dead)return;this.unmesh(L);L.own={mid:new Copies(this.scene,geo(m.mid),this.mat,true),far:new Copies(this.scene,geo(m.far),this.mat,false),ml:[],fl:[]};L.ov=m.v;}}
  unmesh(L){if(L.own){L.own.mid.dispose();L.own.far.dispose();L.own=null;L.ov=0;}}

  // ---- raising a site: a generator, so it can stop whenever the frame's time is up
  *fill(B,gs,pal){const P=B.P,out=[];const lp=pal&&['',...PAL.map(k=>lin(pal[k]||'#b4b4b4'))],c=B.c,s=B.s,X=B.x,Y=B.y,Z=B.z;
    for(let bi=0;bi<P.blocks.length;bi++){const q=P.blocks[bi];if(!gs.includes(q.g)||B.blocks[bi])continue;const d=new Float32Array(q.n*F);
      for(let a=0;a<q.n;a+=160){const e=Math.min(q.n,a+160);d.set(P.D.subarray((q.o+a)*F,(q.o+e)*F),a*F);
        for(let i=a;i<e;i++){const o=i*F;if(B.dead&&B.dead[P.order[q.o+i]]){d.set(GONE,o);continue;}for(let k=0;k<16;k+=4){const x=d[o+k],z=d[o+k+2];d[o+k]=x*c+z*s;d[o+k+2]=z*c-x*s;}d[o+12]+=X;d[o+13]+=Y;d[o+14]+=Z;const r=P.role[q.o+i];if(r&&lp){const t=lp[r];d[o+20]*=t[0];d[o+21]*=t[1];d[o+22]*=t[2];}}
        yield;}
      out.push([bi,this.W.prims.block(q.k,d,0,q.g,B)]);}
    return out;}
  wipe(B,bl){if(B.dead)for(const[bi,b]of bl){const q=B.P.blocks[bi];for(let i=0;i<q.n;i++)if(B.dead[B.P.order[q.o+i]])b.d.set(GONE,i*F);}}
  *raise(L,t){const W=this.W,m=t.head.meta,B=new Site(L.x,L.y,L.z,L.yaw),h=t.head;Object.assign(B,{b:m,L,n:h.n,ps:t.ps,P:h.P,G:h.G,grp:h.grp,tx:h.tx,r:h.r,i:L.i,dead:L.sv.dead||null,pal:L.l.pal});B.box=[m.w/2+.2,(m.h||6)+1,m.d/2+.2];B.key='L'+L.i;t.refs++;B.t=t;L.B=B;W.signs?.fit(L,B,W.pieceAt);
    const bl=yield*this.fill(B,[0,1],L.l.pal);for(const[i,b]of bl)B.blocks[i]=b;
    for(let i=0;i<(m.doors||[]).length;i++)if(m.doors[i].ext&&!L.sv.doors[i]){this.hooks.door(B,m.doors[i],i);yield;}
    (m.extLights||[]).forEach((l,i)=>this.hooks.light(B,l,1,i));
    for(const s of m.solidRamps||[]){let n=0;if(B.dead)B.ps.forEach((p,i)=>{if(B.dead[i]&&onRamp(p,s))n++;});B.ramps.push({s,n,off:n>7,c:null});}
    yield;this.wipe(B,bl);for(const[,b]of bl){W.prims.pre(b);yield;}if(L.gone){this.fell(L);return;}for(const b of B.blocks)if(b)W.prims.show(b,1);for(const D of B.doors)D.show(1);
    if(L.gone){this.fell(L);return;}B.ready=1;W.buildings.push(B);L.up=1;}
  *rooms(L){const W=this.W,B=L.B;if(!B)return;const m=B.b;B.inner=1;const bl=yield*this.fill(B,[2],L.l.pal);if(L.B!==B||!B.ready)return;for(const[i,b]of bl){B.blocks[i]=b;}
    for(let i=0;i<(m.doors||[]).length;i++)if(!m.doors[i].ext&&!L.sv.doors[i]){this.hooks.door(B,m.doors[i],i);yield;if(L.B!==B)return;}
    for(const u of m.use||[])B.uses.push({...u,wp:B.world(u.p),B,dead:u.grp&&B.dead&&(B.grp[u.grp]||[]).some(i=>B.dead[i])?1:0});yield;if(L.B!==B)return;
    (m.lights||[]).forEach((l,i)=>this.hooks.light(B,l,0,i));yield;this.wipe(B,bl);for(const[,b]of bl){W.prims.pre(b);yield;if(L.B!==B||!B.ready)return;}this.wipe(B,bl);for(const[,b]of bl)W.prims.show(b,1);for(const D of B.doors)D.show(1);B.gI.vis=1;B.inner=2;B.seen=null;}
  // The upper floors of a tower: only for somebody who is inside it or as high up as they are
  *upper(L){const W=this.W,B=L.B;if(!B||B.inner!==2||B.hi)return;B.hi=1;const bl=yield*this.fill(B,[3],L.l.pal);if(L.B!==B||B.inner!==2)return;this.wipe(B,bl);for(const[i,b]of bl){B.blocks[i]=b;W.prims.pre(b);yield;if(L.B!==B||B.inner!==2){if(B.blocks[i]===b)B.blocks[i]=null;return;}W.prims.show(b,1);}B.seen=null;}
  empty(L){const B=L.B,W=this.W;if(!B||B.inner!==2)return;B.P.blocks.forEach((q,i)=>{if(q.g>=2&&B.blocks[i]){W.prims.show(B.blocks[i],0);B.blocks[i]=null;}});for(const D of B.doors.filter(D=>!D.d.ext))this.hooks.undoor(D);B.doors=B.doors.filter(D=>D.d.ext);for(const l of B.lights.filter(l=>!l.ext))this.hooks.unlight(l);B.lights=B.lights.filter(l=>l.ext);for(const u of B.uses){u.dead=1;}B.uses=[];B.inner=0;B.hi=0;B.gI.vis=0;
    for(const i of B.cols)if(B.ps[i].in)this.uncol(B,i);}
  save(L){const B=L.B,S=L.sv;if(B.dead)S.dead=B.dead;if(B.hurts){S.v=(S.v||0)+1;B.hurts=0;}}
  // Leave a building. A damaged one waits until its distant mesh shows the damage.
  fell(L){const B=L.B;this.save(L);const S=L.sv;if(S.dead&&L.ov!==S.v&&!L.gone){if(L.pend!==S.v){L.pend=S.v;this.w.postMessage({t:'mesh',id:L.i,key:L.plan,v:S.v,dead:S.dead,doors:(B.b.doors||[]).map((d,i)=>S.doors[i]?1:0)});}return false;}
    this.clear(B);B.t.refs--;L.B=null;L.up=0;L.gone=0;const W=this.W,i=W.buildings.indexOf(B);if(i>=0)W.buildings.splice(i,1);if(W.inB===B)W.inB=null;return true;}
  clear(B){const W=this.W;B.out=1;for(const b of B.blocks)if(b)W.prims.show(b,0);for(const i of[...B.cols])this.uncol(B,i);for(const D of B.doors)this.hooks.undoor(D);for(const l of B.lights)this.hooks.unlight(l);for(const r of B.ramps)if(r.c){W.phys.drop(r.c);r.c=null;}for(const u of B.uses)u.dead=1;W.des.forget(B);B.blocks=[];B.gI.vis=0;}

  // ---- street furniture and things placed from the menu
  prop(rec,o,spawned){const W=this.W,ps=o.pieces,B=new Site(rec.x,rec.y,rec.z,rec.yaw,1),P=pack(ps),grp={};let r=0;const id='o'+(rec.i??'s'+(this.sp=(this.sp||0)+1));ps.forEach((p,i)=>{const g=p.grp||(p.grp=id);(grp[g]||(grp[g]=[])).push(i);r=Math.max(r,hyp(...p.p)+Math.max(...p.s)*.6);});
    Object.assign(B,{b:{lights:[],use:o.use||[]},n:ps.length,ps,P,G:{bb:boxes(ps)},grp,tx:[],r:r+.5,rec,dead:rec.dead||null,spawned,key:'P'+rec.i});const g=this.fill(B,[0,1,2]);let q;while(!(q=g.next()).done);for(const[i,b]of q.value){B.blocks[i]=b;W.prims.show(b,1);}
    const any=B.dead?.some(v=>v);if(!any)for(const l of o.lights||[])this.hooks.light(B,{...l,grp:l.grp||ps[0].grp},1,0);for(const u of o.use||[])B.uses.push({...u,grp:u.grp||ps[0].grp,wp:B.world(u.p),B,dead:any?1:0});if(!any)for(const l of rec.lamps||[]){l.B=B;l.d={grp:ps.find(p=>p.e>0)?.grp};B.lights.push(l);if(!l.on)for(let i=0;i<ps.length;i++)if(ps[i].e>0)W.prims.setEmissive(B.ent(i).h,0);}B.ready=1;W.buildings.push(B);rec.B=B;return B;}
  unprop(rec){const B=rec.B,W=this.W;if(B.dead)rec.dead=B.dead;B.lights=B.lights.filter(l=>!l.lamp);this.clear(B);const i=W.buildings.indexOf(B);if(i>=0)W.buildings.splice(i,1);rec.B=null;}
  hurtProp(rec){if(rec.hurt)return;rec.hurt=1;for(const m of rec.tile?.m||[]){const g=m?.at?.get(rec.i);if(!g)continue;const a=m.geometry.attributes.aC;for(let i=g[0];i<g[0]+g[1];i++)a.array[i*3+2]=0;a.addUpdateRange(g[0]*3,g[1]*3);a.needsUpdate=true;}}
  *tile(t){const parts=[];for(const p of t.l)if(p.sh.m[1])parts.push({x:p.x,y:p.y,z:p.z,yaw:p.yaw,m:p.sh.x||(p.sh.x=expand(this.lods.at(p.sh.m))),c:[p.x,p.z,p.hurt?0:1],i:p.i,p});yield;
    if(!parts.length){t.st=2;return;}const g=yield*fuse(parts,'aC'),m=tileMesh(g,this.propMat[t.q]);for(const o of parts)if(o.p.hurt)for(let i=g.at.get(o.i)[0],k=i+o.m.n;i<k;i++)g.attributes.aC.array[i*3+2]=0;m.at=g.at;if(t.q){m.castShadow=true;m.customDepthMaterial=this.propDepth;m.layers.mask=13;}this.scene.add(m);t.m=[m];t.st=2;}

  // What stands behind the houses nearer to the camera. Round the camera, for each of 360 directions, how high up the view is closed (as a slope), house
  // by house from near to far. hid: 2 nothing of it can be seen; 1 only through the windows of a house close by, for which the simplest picture is enough.
  conceal(cam){const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,N=360,S=this.sl||(this.sl=[new Float32Array(N),new Float32Array(N),new Float32Array(N)]),Q=this.byD||(this.byD=this.lots.filter(L=>L.so||L.h>4)),K=N/(2*Math.PI);S[0].fill(-9);S[1].fill(-9);S[2].fill(1e9);this.ex=cx;this.ey=cy;this.ez=cz;
    for(const L of Q)L.cd=hyp(L.x-cx,L.z-cz);Q.sort((a,b)=>a.cd-b.cd);
    for(const L of Q){L.hid=0;const e=L.l.e,d=L.cd;if(d>520)break;const R=Math.hypot(e.x1-e.x0,e.z1-e.z0)/2+1.5;if(d<R+3)continue;
      const a=Math.atan2(L.z-cz,L.x-cx),w=Math.asin(Math.min(1,R/d)),up=(L.y+L.h+1-cy)/(d-R);let h0=1,h1=1;for(let i=Math.floor((a-w)*K),k=Math.ceil((a+w)*K);i<=k&&h1;i++){const j=(i%N+N)%N;if(S[0][j]<up){h0=0;if(S[1][j]<up)h1=0;}}L.hid=h0?2:h1?1:0;
      if(!L.so||L.own||d>260||L.hid===2||L.sv.dead)continue;
      // the walls themselves, without what sticks out: directions they close from edge to edge
      const c=Math.cos(L.yaw),s=Math.sin(L.yaw),X=[e.x0+.3,e.x1-.3,e.x1-.3,e.x0+.3],Z=[e.z0+1,e.z0+1,e.z1-1.5,e.z1-1.5],px=[],pz=[];let lo=9,hi=-9;for(let i=0;i<4;i++){px[i]=L.x+X[i]*c+Z[i]*s-cx;pz[i]=L.z-X[i]*s+Z[i]*c-cz;let q=Math.atan2(pz[i],px[i])-a;q-=Math.round(q/(2*Math.PI))*2*Math.PI;if(q<lo)lo=q;if(q>hi)hi=q;}
      const T=L.y+L.so-cy;if(T<=0)continue;let last=0;for(let i=Math.ceil((a+lo)*K),k=Math.floor((a+hi)*K);i<=k;i++){const t=i/K,ux=Math.cos(t),uz=Math.sin(t);let near=1e9;for(let m=0;m<4;m++){const n=(m+1)%4,ex=px[n]-px[m],ez=pz[n]-pz[m],D=ux*ez-uz*ex;if(Math.abs(D)<1e-9)continue;const f=(px[m]*ez-pz[m]*ex)/D,g=(px[m]*uz-pz[m]*ux)/D;if(f>0&&g>-.001&&g<1.001&&f<near)near=f;}
        if(near<1e9&&last){const v=T/Math.max(near,last),j=((i-1)%N+N)%N;if(v>S[1][j]){S[1][j]=v;if(v>.04&&S[2][j]>1e8)S[2][j]=Math.max(near,last)+18;}if(!L.up&&!L.B&&v>S[0][j])S[0][j]=v;}last=near<1e9?near:0;}}}
  // The same question for something small on the ground, such as a parked car: behind the first house that closes its direction?
  masked(x,z,r,top){const S=this.sl;if(!S)return false;const N=360,K=N/(2*Math.PI),dx=x-this.ex,dz=z-this.ez,d=hyp(dx,dz);if(d<r+4||top>this.ey+1)return false;const a=Math.atan2(dz,dx),w=Math.asin(r/d);for(let i=Math.floor((a-w)*K),k=Math.ceil((a+w)*K);i<=k;i++){const j=(i%N+N)%N;if(S[2][j]>d-r)return false;}return true;}
  // Work for later, nearest first (made here, because a function made inside update()'s loops costs memory at every turn of them)
  later(L,g,p){L.q=1;this.jobs.push({L,p,g,end:()=>{L.q=0;}});}
  setOut(p,k){p.q=1;const S=this;this.jobs.push({p:k,g:(function*(){yield;if(!p.B)S.prop(p,propPieces(p.p));})(),end:()=>{p.q=0;}});}
  // ---- each frame
  // Ultra low: the finest level only close by. The two pictures of a level overlap, so nothing goes missing on the way
  light(on){const R=this.R,F=this.full||(this.full={...R});Object.assign(R,on?{near:30,out:40,mid:110,far:850,in:16,prop:30,propM:64,tall:170}:F);this.propMat.forEach((m,i)=>this.propR[i].value.set(R.prop-12,R.prop-7,i?R.tall:R.propM));}
  update(cam,P,fx,fz,hf,dt,ahead){const W=this.W,R=this.R,cx=cam.position.x,cz=cam.position.z;this.cone=Math.cos(Math.min(3.1,hf*.5+.16));this.fx=fx;this.fz=fz;
    if(this.city??=(U.uPane.value=this.lots.some(L=>L.so>40)?1:0))if((this.cn=(this.cn||0)+1)%2||W.snapF)this.conceal(cam);const near=W.near=[];let midN=0,farN=0;for(const k in this.plans)this.plans[k].ml.length=0;const tb=this.table.image.data;let ch=0;
    let px=P.x,pz=P.z;const fast=ahead.length?ahead[ahead.length-1]:null,high=Math.max(0,cam.position.y-P.y>6&&W.drive?.own!=='air'?0:P.y-W.ter.h(P.x,P.z)-22);
    for(const L of this.lots){const dx=L.x-cx,dz=L.z-cz,d=hyp(dx,dz),e=d-L.r;let en=hyp(L.x-px,L.z-pz)-L.r;if(fast)en=Math.min(en,hyp(L.x-fast.x,L.z-fast.z)-L.r+8);if(high)en+=Math.min(high,Math.max(0,P.y-L.y-L.h-12)); /* on top of a tower, that tower is near */
      if(!L.B){if(en<R.near&&!L.gone&&!L.ghost){const t=this.want(L.plan);L.en=en;if(t&&!L.q)this.later(L,this.raise(L,t),0);}}
      else if(L.B.ready){L.en=en;if(en>R.out){L.up&&this.fell(L);}else{const B=L.B,want=R.in*(B.dead?1.7:1);if(en<want&&!B.inner&&!L.q)this.later(L,this.rooms(L),6);else if(en>want+9&&B.inner===2)this.empty(L);else if(L.so&&B.inner===2&&!B.hi&&!L.q&&(W.inB===B||P.y>L.y+4))this.later(L,this.upper(L),3);if(hyp(L.x-P.x,L.z-P.z)-L.r<7)near.push(B);}}
      // which distant copy
      const ds=dt*2.6;if(L.up){L.mf=Math.max(0,L.mf-ds);L.ff=Math.max(0,L.ff-ds);}else if(!L.hid&&e<R.mid*(L.h>30?.5:1)+(L.mf>=1?8:0)){L.mf=1;L.ff=Math.max(0,L.ff-ds);}else if(e<R.far){L.ff=1;L.mf=Math.max(0,L.mf-ds);}else L.mf=L.ff=0;
      if(this.low){if(L.mf<1)L.mf=0;if(L.ff<1)L.ff=0;}
      {const o=L.i*4,r=L.own||L.hid===2?0:Math.round(L.ff*255),s=L.own||L.up?0:255,b=L.own?0:255;if(tb[o]!==r||tb[o+1]!==s||tb[o+2]!==b){if(tb[o+1]!==s)W.prims.fresh=1;tb[o]=r;tb[o+1]=s;tb[o+2]=b;ch=1;}if(L.ff)farN++;}
      if(L.own){if(L.mf)L.own.ml.push(L);if(L.ff)L.own.fl.push(L);continue;}
      if(!L.mf||e>45&&(dx*fx+dz*fz)/d<this.cone-L.r/d)continue;this.plan(L.plan).ml.push(L);midN++;}
    if(ch)this.table.needsUpdate=true;let up=0;for(const k in this.plans){const p=this.plans[k];if(this.city&&p.ml.length){p.ml.sort(NEAREST);p.mid.m.renderOrder=-5-Math.max(0,.9-(p.ml[0].cd||0)/400);}up+=p.mid.set(p.ml,'mf');} /* in a city near before far: what a tower hides is not painted */
    for(const L of this.lots)if(L.own){up+=L.own.mid.set(L.own.ml.length?[L]:NOP,'mf')+L.own.far.set(L.own.fl.length?[L]:NOP,'ff');L.own.ml.length=L.own.fl.length=0;}
    // street furniture near the player, and ahead of a fast car
    const c=[P,...ahead];this.pn=(this.pn||0)+1;let made=0;const rr=R.prop;for(let j=0;j<c.length;j++){const r=j?16:rr,o=c[j];for(let a=(o.x-r)>>4;a<=(o.x+r)>>4;a++)for(let b=(o.z-r)>>4;b<=(o.z+r)>>4;b++)for(const p of this.pg.get(a*4096+b)||NOP){if(p.B||p.q)continue;const d=hyp(p.x-o.x,p.z-o.z);if(d<r)this.setOut(p,d+(p.sh?.tall?0:4));}}
    if(this.pn%4===0){let k=0;for(const B of W.buildings){const p=B.rec;if(!p||!p.B||!p.p||k>5)continue;let far=1;for(let j=0;j<c.length&&far;j++)if(hyp(p.x-c[j].x,p.z-c[j].z)<=(j?26:rr+8))far=0;if(far){this.goneProps.push(p);k++;}}for(const p of this.goneProps)this.unprop(p);this.goneProps.length=0;}
    for(const B of W.buildings)if(B.isProp&&hyp(B.x-P.x,B.z-P.z)-B.r<7)near.push(B);
    for(const t of this.ptile.values()){const d=hyp(t.x-cx,t.z-cz),lim=t.q?R.tall+185:R.propM+(this.low?52:72);if(d<lim+40&&!t.st){t.st=1;const k=t.q?20:40;this.jobs.push({p:k,g:this.tile(t)});}const m=t.m[0];if(m)m.visible=d<lim;if(m&&d>lim+(this.low?90:300)){this.scene.remove(m);m.geometry.dispose();m.dispose();t.m=[];t.st=0;}}
    this.stat.midN=midN;this.stat.farN=farN;this.work(this.budget);}
  work(ms){const J=this.jobs,t0=now();if(!J.length){this.stat.job=0;return;}for(const j of J)j.k=j.L?j.L.en+j.p:j.p;J.sort((a,b)=>a.k-b.k);while(J.length){const j=J[0];if(j.g.next().done){J.shift();j.end?.();}if(now()-t0>ms)break;}const d=now()-t0;this.stat.job=d;this.stat.jobMax=Math.max(this.stat.jobMax,d);}
  busy(){for(const L of this.lots)if(!L.B&&!L.ghost&&L.en<this.R.near&&hyp(L.x-this.W.player.p.x,L.z-this.W.player.p.z)-L.r<this.R.near)return true;return this.jobs.length>0;}
  // Test and teleport helper: wait for everything around the player
  async settle(cam,P,ms=20000){const t=now();do{this.update(cam,P,this.W.fx_,this.W.fz_,this.W.hf,.5,[]);this.work(50);await new Promise(r=>setTimeout(r,2));}while(this.busy()&&now()-t<ms);this.solid([{x:P.x,y:P.y,z:P.z,r:12}],1e5);return now()-t;}

  // ---- colliders: only around the player, cars on the move and blasts. spots [{x,y,z,r}]
  uncol(B,i){const e=B.ents[i];B.cols.delete(i);if(e)this.W.phys.dropCol(e);}
  solid(all,max=260){const W=this.W,t0=now(),spots=lone(all),lim=(W.des?.mc||0)>.4?.7:1.2;this.sk=(this.sk||0)+1;let n=0;for(const B of W.buildings){let hot=0;if(n>11&&max<1e4&&now()-t0>lim){B.more=1;break;}for(const s of spots)if(hyp(B.x-s.x,B.z-s.z)<B.r+s.r+1){hot=1;break;}
      if(!hot){if(B.cols.size&&(max>1e4||now()-t0<.8)&&spots.every(s=>hyp(B.x-s.x,B.z-s.z)>B.r+s.r+6)){let u=0;for(const i of B.cols){if(max<1e4&&++u>40)break;this.uncol(B,i);}if(B.cols.size)continue;for(const r of B.ramps)if(r.c){W.phys.drop(r.c);r.c=null;}for(const D of B.doors)D.solid(0);}B.seen=null;continue;}
      if(max<1e4&&!B.more&&B.seen&&(B.deadN===(B.hurts||0)||(this.sk+B.n)%6)&&still(B.seen,spots))continue; /* a house that is falling is looked over every sixth step only */B.seen=spots.map(s=>[s.x,s.y,s.z,s.r]);B.deadN=B.hurts||0;B.more=0;
      const b=B.G.bb,qn=Math.min(24,spots.length);for(let j=0;j<qn;j++){const s=spots[j],l=B.local(s);SQ[j*4]=l[0];SQ[j*4+1]=l[1];SQ[j*4+2]=l[2];SQ[j*4+3]=s.r+.4;}
      for(const D of B.doors){let k=0;for(let j=0;j<qn&&!k;j++)if(hyp(D.d.p[0]-SQ[j*4],D.d.p[2]-SQ[j*4+2])<SQ[j*4+3]+2)k=1;D.solid(k);}
      for(const r of B.ramps)if(!r.c&&!r.off)r.c=W.phys.fixed('box',r.s.s,B.world(r.s.p).toArray(),r.s.r,{t:'ramp',m:r.s.m||'floor_wood',snd:'wood'},B.yaw,32);
      for(let i=0;i<B.n;i++){const best=apart(b,i*6,qn);if(best>=0&&(best<=90||!B.cols.size))continue;
        const has=B.cols.has(i);if(best<0){if(!has&&!B.isDead(i)&&!B.ps[i].nocol){if(n>=max||n>11&&!(n&3)&&max<1e4&&now()-t0>lim){B.more=1;break;}B.cols.add(i);W.phys.addStatic(B.ent(i));n++;}}else if(has&&best>90)this.uncol(B,i);}
      if(B.more)break;}
    return n;}
  // Pieces within r of a point, whether they have a collider or not
  within(p,r,f){for(const B of this.W.buildings){if(hyp(B.x-p.x,B.z-p.z)>B.r+r)continue;const q=B.local(p),b=B.G.bb;for(let i=0;i<B.n;i++){if(B.isDead(i))continue;const o=i*6,x=Math.max(b[o]-q[0],0,q[0]-b[o+3]),y=Math.max(b[o+1]-q[1],0,q[1]-b[o+4]),z=Math.max(b[o+2]-q[2],0,q[2]-b[o+5]);if(x*x+y*y+z*z<r*r)f(B.ent(i));}}}
  // Shots reach further than colliders: test the pieces of loaded sites by hand
  ray(o,d,max){let bt=max,hit=null;for(const B of this.W.buildings){const rx=B.x-o.x,rz=B.z-o.z,dl=hyp(d.x,d.z)||1e-6,t=(rx*d.x+rz*d.z)/dl;if(Math.abs(rx*d.z-rz*d.x)/dl>B.r+1||t<-B.r||t>bt+B.r)continue;
      const p=B.local(o),q=[d.x*B.c-d.z*B.s,d.y,d.x*B.s+d.z*B.c],b=B.G.bb;for(let i=0;i<B.n;i++){if(B.isDead(i)||B.cols.has(i)||B.ps[i].in&&B.inner!==2)continue;let a=0,c=bt;for(let k=0;k<3&&a<=c;k++){const lo=b[i*6+k]+.05-p[k],hi=b[i*6+3+k]-.05-p[k];if(Math.abs(q[k])<1e-7){if(lo>0||hi<0)a=1e9;continue;}let u=lo/q[k],v=hi/q[k];if(u>v)[u,v]=[v,u];if(u>a)a=u;if(v<c)c=v;}
        if(a<=c&&a<bt&&a>.01){const h=this.fine(B.ps[i],p,q);if(h&&h.t<bt){bt=h.t;hit={B,i,n:h.n};}}}}
    if(!hit)return null;const{B,i,n}=hit;return{t:bt,p:new V3(o.x+d.x*bt,o.y+d.y*bt,o.z+d.z*bt),n:new V3(n[0]*B.c+n[2]*B.s,n[1],n[2]*B.c-n[0]*B.s),e:B.ent(i)};}
  fine(p,o,d){const m=rot(p.r),e=[p.p[0]-o[0],p.p[1]-o[1],p.p[2]-o[2]];let a=0,b=1e9,ax=2,sg=1;for(let k=0;k<3;k++){const u=m.slice(k*3,k*3+3),f=u[0]*d[0]+u[1]*d[1]+u[2]*d[2],g=u[0]*e[0]+u[1]*e[1]+u[2]*e[2],h=p.s[k]/2;if(Math.abs(f)<1e-7){if(Math.abs(g)>h)return null;continue;}let t0=(g-h)/f,t1=(g+h)/f;if(t0>t1)[t0,t1]=[t1,t0];if(t0>a){a=t0;ax=k;sg=f>0?-1:1;}if(t1<b)b=t1;if(a>b)return null;}return a>0?{t:a,n:m.slice(ax*3,ax*3+3).map(v=>v*sg)}:null;}

  // Everything as it was built
  // one lot as it was built, with everything in it
  mend(L){const S=L.sv,any=S.dead||L.B?.dead||Object.keys(S.doors).length;S.doors={};S.dead=null;S.v=(S.v||0)+1;S.lt={};L.pend=0;if(L.own&&!L.B)this.unmesh(L);if(L.B&&any){const B=L.B;B.dead=null;B.hurts=0;if(B.ready){this.fell(L);L.mf=1;this.unmesh(L);}else L.gone=1;}else this.unmesh(L);}
  repair(){const W=this.W;for(const L of this.lots)this.mend(L);
    for(const p of this.props){if(p.B?.dead||p.hurt||p.dead){const had=p.B;if(had){had.dead=null;this.unprop(p);}p.dead=null;if(p.hurt){p.hurt=0;for(const m of p.tile?.m||[]){const g=m?.at?.get(p.i);if(!g)continue;const a=m.geometry.attributes.aC;for(let i=g[0];i<g[0]+g[1];i++)a.array[i*3+2]=1;a.addUpdateRange(g[0]*3,g[1]*3);a.needsUpdate=true;}}for(const l of p.lamps||[]){l.dead=0;l.on=l.on0;}if(had)this.prop(p,propPieces(p.p));}}
    for(const B of[...W.buildings])if(B.spawned){this.clear(B);W.buildings.splice(W.buildings.indexOf(B),1);}}
}
export const onRamp=(p,s)=>p.sup==='floor'&&Math.abs(p.p[0]-s.p[0])<s.s[0]/2+.1&&Math.abs(p.p[2]-s.p[2])<s.s[2]/2;
