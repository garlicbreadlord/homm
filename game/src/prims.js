// Instanced renderer for pieces. Every wall panel, plank, chair leg and lamp nearby lives in one data
// texture, 8 texels a piece. What is drawn is a list of slot numbers, so each view (the camera and every
// sun shadow) draws only the blocks it can see, and small or distant pieces use plainer shapes.
// Pieces come in blocks (one shape, one building part). A block owns its data and, while shown, a run of
// slots. Showing, hiding and editing upload only the slots that changed.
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
// A padded box: round edges and corners, faces that swell a little. bev is negative where the face bulges past the box.
function softBox(){const N1=[[-1,-45],[-1,-30],[-1,-15],[-1,0],[0,0],[1,0],[1,15],[1,30],[1,45]].map(([f,a])=>[f,Math.tan(a*Math.PI/180)]),P=[],N=[],B=[],I=[],U=[];
  for(let a=0;a<3;a++)for(const s of[-1,1]){const u=(a+1)%3,v=(a+2)%3,o=P.length/3;
    for(const[fu,tu]of N1)for(const[fv,tv]of N1){const d=[0,0,0],p=[0,0,0],b=[0,0,0];d[a]=s;d[u]=tu;d[v]=tv;const l=Math.hypot(...d);for(let k=0;k<3;k++)d[k]/=l;
      p[a]=s/2;p[u]=fu/2;p[v]=fv/2;b[a]=1-Math.abs(d[a]);b[u]=fu?1-Math.abs(d[u]):0;b[v]=fv?1-Math.abs(d[v]):0;const w=(1-fu*fu)*(1-fv*fv);b[a]-=tu||tv?0:.42*w+(fu&&fv?0:.16);
      const n=[...d];if(!tu)n[u]+=fu*.16;if(!tv)n[v]+=fv*.16;const m=Math.hypot(...n);P.push(...p);N.push(...n.map(x=>x/m));B.push(...b);U.push(2,0);}
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){const q=o+i*9+j;s>0?I.push(q,q+9,q+10,q,q+10,q+1):I.push(q,q+10,q+9,q,q+1,q+10);}}
  return mk(P,N,B,I,U);}
// A can, a plate, a table leg: a cylinder whose rims are rounded like the edges of the boxes. top: how wide the upper end is
function rounded(top){const S=20,P=[],N=[],B=[],U=[],I=[],at=(x,y,z,n,b,u,v)=>{P.push(x,y,z);N.push(...n);B.push(...b);U.push(u,v);return P.length/3-1;},sl=.5-top,l=Math.hypot(1,sl),ring=[[],[],[],[]];
  for(let i=0;i<=S;i++){const t=i/S*Math.PI*2,s=Math.sin(t),c=Math.cos(t),R=[Math.abs(s),0,Math.abs(c)],side=[s/l,sl/l,c/l];ring[0].push(at(.5*s,-.5,.5*c,[0,-1,0],R,i/S,0));ring[1].push(at(.5*s,-.5,.5*c,side,[0,1,0],i/S,0));ring[2].push(at(top*s,.5,top*c,side,[0,1,0],i/S,1));ring[3].push(at(top*s,.5,top*c,[0,1,0],R,i/S,1));}
  for(let i=0;i<S;i++){for(let k=0;k<3;k++){const a=ring[k][i],b=ring[k][i+1],c=ring[k+1][i+1],d=ring[k+1][i];I.push(a,b,c,a,c,d);}if(i&&i<S-1)I.push(ring[3][0],ring[3][i],ring[3][i+1],ring[0][0],ring[0][i+1],ring[0][i]);}
  return mk(P,N,B,I,U);}
// A hanging: cloth gathered at the top that opens into folds
function drape(){const nx=26,ny=4,P=[],N=[],I=[],U=[],Z=(x,y)=>{const g=.55+.45*Math.min(1,(.5-y)*3);return(.44*g*Math.sin((x+.03*Math.sin(y*5))*25.13+.5*Math.sin(x*9+1)));};
  for(const s of[1,-1]){const o=P.length/3;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=i/nx-.5,y=j/ny-.5,e=.004,z=Z(x,y),dx=(Z(x+e,y)-Z(x-e,y))/(2*e),dy=(Z(x,y+e)-Z(x,y-e))/(2*e),l=Math.hypot(dx,dy,1);P.push(x,y,z+s*.03);N.push(-dx/l*s,-dy/l*s,s/l);U.push(0,0);}
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const q=o+j*(nx+1)+i,r=q+nx+1;s>0?I.push(q,q+1,r+1,q,r+1,r):I.push(q,r+1,q+1,q,r,r+1);}}
  return mk(P,N,null,I,U);}
export const SHAPES={
  panel:()=>from(new THREE.BoxGeometry(1,1,1)),box:chamferBox,cyl:()=>rounded(.5),
  cone:()=>rounded(.3),wedge,sph:()=>from(new THREE.SphereGeometry(.5,16,11)),glass:()=>from(new THREE.BoxGeometry(1,1,1)),soft:softBox,drape
};

// Empty slots hold a speck far below the ground: a zero matrix would divide by zero in the shader
const GONE=new Float32Array(16);GONE[0]=GONE[5]=GONE[10]=1e-3;GONE[13]=-9e3;GONE[15]=1;
export {GONE};
const ROW=128,TW=ROW*8; // slots per texture row
const FETCH='{ int s_=int(aS+.5); ivec2 q_=ivec2((s_&127)<<3,s_>>7); iM=mat4(texelFetch(tPc,q_,0),texelFetch(tPc,q_+ivec2(1,0),0),texelFetch(tPc,q_+ivec2(2,0),0),texelFetch(tPc,q_+ivec2(3,0),0));';
// Reads the piece from the texture in place of the usual instance attributes
function pull(mat,uni,depth){const o=mat.onBeforeCompile;mat.onBeforeCompile=s=>{if(!depth)o(s);s.uniforms.tPc=uni;const D='attribute float aS;uniform highp sampler2D tPc;mat4 iM;\n#define instanceMatrix iM\n';
    if(depth)s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+D).replace('void main() {','void main() {\n'+FETCH+'}');
    else s.vertexShader=s.vertexShader.replace('attribute vec4 aO; attribute vec4 aT; attribute vec4 aI; attribute vec4 aL;',D+'vec4 aO,aT,aI,aL;').replace('void main() {','void main() {\n'+FETCH+'aO=texelFetch(tPc,q_+ivec2(4,0),0);aT=texelFetch(tPc,q_+ivec2(5,0),0);aI=texelFetch(tPc,q_+ivec2(6,0),0);aL=texelFetch(tPc,q_+ivec2(7,0),0);}');};
  const k=mat.customProgramCacheKey?.()||'';mat.customProgramCacheKey=()=>'pull'+(depth?'d':k);return mat;}
class List{ // one shape in one view
  constructor(scene,geo,mat,depth,layer,cast,glass){this.g=geo;this.cap=0;this.n=0;this.key=0;this.next=0;const m=this.m=new THREE.InstancedMesh(geo,mat,1);m.setMatrixAt(0,new THREE.Matrix4());m.frustumCulled=false;m.count=0;m.visible=false;m.castShadow=cast;m.receiveShadow=!glass;m.customDepthMaterial=depth;m.layers.set(layer);m.renderOrder=glass?5:-6; /* walls first: what they hide then costs nothing */scene.add(m);this.size(256);}
  size(n){const a=new Float32Array(n);if(this.a)a.set(this.a);this.a=a;this.cap=n;if(this.at)this.g.dispose();this.at=new THREE.InstancedBufferAttribute(a,1);this.at.setUsage(THREE.DynamicDrawUsage);this.g.setAttribute('aS',this.at);this.key=0;}
  begin(){this.n=0;this.next=17;}
  add(l,id){const n=l.length;if(!n)return;if(this.n+n>this.cap)this.size(Math.max(this.n+n,this.cap*2));this.a.set(l,this.n);this.n+=n;this.next=(Math.imul(this.next,31)+id)|0;}
  end(){const m=this.m;m.count=this.n;m.visible=this.n>0;if(this.next!==this.key){this.key=this.next;if(this.n){this.at.clearUpdateRanges();this.at.addUpdateRange(0,this.n);this.at.needsUpdate=true;}}}
}
const same=(a,b,n)=>{for(let i=0;i<n;i++)if(a[i]!==b[i])return false;return true;};
const NONE=new Float32Array(0),FR=new THREE.Frustum(),PM=new THREE.Matrix4(),SP=new THREE.Sphere();
export class Prims{
  constructor(scene,low=false){this.low=low;this.scene=scene;
    this.cap=(low?192:384)*ROW;this.tex=null;this.uni={value:null};this.grow(this.cap);this.n=0;this.live=0;this.holes=[];this.dirty=[];this.shown=[];this.ids=0;this.up=0;
    const FAR={box:SHAPES.panel,cyl:()=>from(new THREE.CylinderGeometry(.5,.5,1,10,1)),cone:()=>from(new THREE.CylinderGeometry(.3,.5,1,10,1)),sph:()=>from(new THREE.SphereGeometry(.5,9,6)),soft:chamferBox,drape:chamferBox};this.sets={};this.views=[];
    const mat={},depth=this.depth=pull(new THREE.MeshDepthMaterial(),this.uni,true);
    for(const k in SHAPES){const glass=k==='glass',round=/cyl|cone|sph/.test(k),key=glass?'glass':round?'round':'flat';
      mat[key]=mat[key]||pull(patch(new THREE.MeshStandardMaterial(glass?{transparent:true,opacity:.16,depthWrite:false,color:0xffffff}:{color:0xffffff}),'prim',{...(round?{PRIM_ROUND:1}:{}),...(glass?{IS_GLASS:1}:{}),NSCALE:'1.0'}),this.uni);
      this.sets[k]=new List(scene,(low&&FAR[k]||SHAPES[k])(),mat[key],depth,0,!glass,glass);
      if(FAR[k]&&!/box|soft|drape/.test(k)&&!low)this.sets[k+' far']=new List(scene,FAR[k](),mat[key],depth,0,true);}
    for(let v=0;v<3;v++){const o={};for(const k of['panel','cyl','cone','wedge','sph'])o[k]=new List(scene,(FAR[k]||SHAPES[k])(),mat.flat,depth,v+1,true);this.views.push(o);for(const k in o)this.sets['shadow'+v+' '+k]=o[k];}
  }
  grow(cap){const a=new Float32Array(cap*F);if(this.a)a.set(this.a);this.a=a;this.cap=cap;this.tex?.dispose();const t=this.tex=new THREE.DataTexture(a,TW,cap/ROW,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;t.onUpdate=()=>{this.whole=0;t.onUpdate=null;};this.whole=1;this.uni.value=t;if(this.dirty)this.dirty.length=0;}
  // ---- slots
  take(n){const H=this.holes;for(let i=0;i<H.length;i++){const h=H[i];if(h[1]>=n){const o=h[0];h[0]+=n;h[1]-=n;if(!h[1])H.splice(i,1);return o;}}
    const o=this.n;if(o+n>this.cap)this.grow(Math.ceil(Math.max(o+n,this.cap*1.5)/ROW)*ROW);this.n+=n;return o;}
  free(o,n){let a=0,b=this.holes.length;const H=this.holes;while(a<b){const c=a+b>>1;H[c][0]<o?a=c+1:b=c;}const p=H[a-1],q=H[a];if(p&&p[0]+p[1]===o){p[1]+=n;if(q&&p[0]+p[1]===q[0]){p[1]+=q[1];H.splice(a,1);}}else if(q&&o+n===q[0]){q[0]=o;q[1]+=n;}else H.splice(a,0,[o,n]);
    const l=H[H.length-1];if(l&&l[0]+l[1]===this.n){this.n=l[0];H.pop();}}
  // ---- blocks
  // A block of packed instances (F floats each, world space). Not drawn until shown. g: 0 outside, 1 small outside parts, 2 inside; site: who owns it.
  block(k,d,show,g=0,site=null){const b={k,d,n:d.length/F,o:-1,g,site,q:null,near:NONE,far:NONE,x:0,y:0,z:0,r:0,id:0};if(show)this.show(b,1);return b;}
  show(b,v){if(!b.n||(b.o>=0)===!!v)return;if(v){b.o=this.take(b.n);this.a.set(b.d,b.o*F);this.dirty.push([b.o,b.n]);this.live+=b.n;b.at=this.shown.length;this.shown.push(b);if(!b.pre)b.q=null;b.pre=0;b.cx=1e9;this.fresh=1;}else{this.free(b.o,b.n);b.o=-1;this.live-=b.n;{const l=this.shown.pop();if(l!==b){this.shown[b.at]=l;l.at=b.at;}}this.fresh=1;}}
  // Worked out ahead of show(), so that a large block does not hold up the frame it appears in
  pre(b){this.measure(b);b.pre=1;}
  // One piece on its own: debris, thrown things. m: world matrix without scale (else p's own place is used).
  one(p){const d=new Float32Array(F);packOne(p,d);return{b:this.block(shapeOf(p),d,1),i:0};}
  copy(h){return{b:this.block(h.b.k,h.b.d.slice(h.i*F,h.i*F+F),1),i:0};}
  put(h,from=0,n=F){const b=h.b;if(from<16)b.q=null;if(b.o<0)return;const a=h.i*F+from;this.a.set(b.d.subarray(a,a+n),(b.o+h.i)*F+from);this.dirty.push([b.o+h.i,1]);}
  remove(h){if(!h)return;if(h.b.n===1)return this.show(h.b,0);h.b.d.set(GONE,h.i*F);this.put(h,0,16);this.fresh=1;}
  setMatrix(h,m){m.toArray(h.b.d,h.i*F);this.put(h,0,16);}
  getMatrix(h,m){return m.fromArray(h.b.d,h.i*F);}
  setEmissive(h,e){if(!h)return;h.b.d[h.i*F+23]=e;this.put(h,23,1);}
  setBroken(h){h.b.d[h.i*F+30]=1;this.put(h,30,1);}
  color(h){const o=h.i*F+20;return h.b.d.slice(o,o+3);}
  // Where a block's pieces are, and from how far each looks the same as a plainer shape or cannot be seen at all
  measure(b){const d=b.d,n=b.n,q=b.q=b.q0||(b.q0=new Float32Array(n*5)),low=this.low,box=b.k==='box',round=/cyl|cone/.test(b.k),sph=b.k==='sph',cloth=/soft|drape/.test(b.k);let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;b.nd=0;
    for(let i=0;i<n;i++){const o=i*F,p=i*5,X=d[o+12],Y=d[o+13],Z=d[o+14];if(Y<-5e3){q[p+4]=-1;continue;}const sx=Math.hypot(d[o],d[o+1],d[o+2]),sy=Math.hypot(d[o+4],d[o+5],d[o+6]),sz=Math.hypot(d[o+8],d[o+9],d[o+10]),h=Math.sqrt(sx*sx+sy*sy+sz*sz)/2,mx=Math.max(sx,sy,sz);
      q[p]=X;q[p+1]=Y;q[p+2]=Z;const nd=low?0:h+(cloth?Math.max(3,Math.min(8,d[o+19]*110+(b.k==='drape'?6:0))):box?Math.max(7,d[o+19]*900):round?Math.max(3,Math.max(sx,sz)*36):sph?Math.max(3,mx*45):0);q[p+3]=nd;q[p+4]=h+mx*(low?420:650)+2;if(nd>b.nd)b.nd=nd;
      if(X-h<x0)x0=X-h;if(X+h>x1)x1=X+h;if(Y-h<y0)y0=Y-h;if(Y+h>y1)y1=Y+h;if(Z-h<z0)z0=Z-h;if(Z+h>z1)z1=Z+h;}
    if(x1<x0){b.r=-1;return;}b.x=(x0+x1)/2;b.y=(y0+y1)/2;b.z=(z0+z1)/2;b.r=Math.hypot(x1-x0,y1-y0,z1-z0)/2;}
  split(b,cx,cy,cz){const q=b.q,n=b.n,o=b.o,two=!this.low&&/box|cyl|cone|sph|soft|drape/.test(b.k);let N=0,M=0;for(let i=0;i<n;i++){const p=i*5,D=q[p+4];if(D<0)continue;const x=q[p]-cx,y=q[p+1]-cy,z=q[p+2]-cz,d=x*x+y*y+z*z;if(d>D*D)continue;const nd=q[p+3];if(two&&d>nd*nd)TF[M++]=o+i;else TN[N++]=o+i;if(N>=TN.length||M>=TF.length){TN=grow2(TN);TF=grow2(TF);}}
    if(N===b.near.length&&M===b.far.length&&same(b.near,TN,N)&&same(b.far,TF,M)){b.cx=cx;b.cy=cy;b.cz=cz;return;}b.near=N?TN.slice(0,N):NONE;b.far=M?TF.slice(0,M):NONE;b.id=(this.ids=this.ids+1|0);b.cx=cx;b.cy=cy;b.cz=cz;}
  // What stands in front is drawn first and hides the rest before the card has worked it out: outsides from near to far, then what is in rooms
  sort(p){if(!this.fresh&&!this.mix&&this.sp&&p.distanceToSquared(this.sp)<9)return;this.mix=0;(this.sp||(this.sp=p.clone())).copy(p);const L=this.shown;for(const b of L){if(!b.q){this.mix=1;b.sd=0;continue;}b.sd=Math.max(0,Math.hypot(b.x-p.x,b.z-p.z)-b.r)+(b.g===2?16:0);}
    L.sort((a,b)=>a.sd-b.sd);for(let i=0;i<L.length;i++)L[i].at=i;}
  // Each frame: upload what changed, then list what the camera sees. near: metres around the camera to keep whatever way it looks
  flush(cam,near=0){
    const D=this.dirty;if(D.length){D.sort((a,b)=>a[0]-b[0]);const t=this.tex;let[o,n]=D[0],up=0;const put=()=>{n=Math.min(n,this.cap-o);up+=n;if(this.whole)return; /* a new table goes up in one piece; with ranges the card would get only those */while(n>0){const c=Math.min(n,ROW-(o&127));t.addUpdateRange(o*F,c*F);o+=c;n-=c;}};for(let i=1;i<D.length;i++){const[a,c]=D[i];if(a<=o+n+4)n=Math.max(n,a+c-o);else{put();o=a;n=c;}}put();t.needsUpdate=true;this.up=up;D.length=0;}else this.up=0;
    if(!cam)return;const p=cam.position,S=this.sets;this.sort(p);const step=this.step||.75;let left=5000;
    FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));for(const k in S)if(!S[k].m.layers.test(L123))S[k].begin();
    for(const b of this.shown){if(!b.q||b.cx===1e9){if(!b.q)this.measure(b);if(b.r>=0)this.split(b,p.x,p.y,p.z);}else if(left>0&&b.r>=0){const x=p.x-b.cx,y=p.y-b.cy,z=p.z-b.cz,m=x*x+y*y+z*z;if(m>step*step){const dx=b.x-p.x,dy=b.y-p.y,dz=b.z-p.z,dd=Math.sqrt(dx*dx+dy*dy+dz*dz)-b.r,t=dd<b.nd?step:Math.max(3,dd*.15);if(m>t*t){left-=b.n;this.split(b,p.x,p.y,p.z);}}}
      if(b.r<0)continue;SP.center.set(b.x,b.y,b.z);SP.radius=b.r;if(!FR.intersectsSphere(SP)&&!(near&&Math.hypot(b.x-p.x,b.z-p.z)<near+b.r))continue;
      const k=this.low&&b.k==='box'?'panel':b.k;S[k].add(b.near,b.id);if(b.far.length)S[k==='box'?'panel':k==='soft'||k==='drape'?'box':k+' far'].add(b.far,b.id);}
    for(const k in S)if(!S[k].m.layers.test(L123))S[k].end();}
  // Pieces that throw a shadow into sun cascade i. c.hit(x,y,z,r) tells whether a ball does. inB: the building the player is in
  cascade(i,c,inB){const V=this.views[i];for(const k in V)V[k].begin();
    for(const b of this.shown){if(b.k==='glass'||!b.q||b.r<0)continue;const B=b.site;if((i===1||this.lean&&!i)&&b.g>=2&&B!==inB)continue;if(i===2&&!(B&&!B.isProp&&B.dead&&b.g===0))continue;if(!c.hit(b.x,b.y,b.z,b.r))continue;const L=V[/box|soft|drape/.test(b.k)?'panel':b.k];L.add(b.near,b.id);L.add(b.far,b.id);}
    for(const k in V)V[k].end();}
  stats(){return{slots:this.n,shown:this.live,uploaded:this.up};}
}
let TN=new Float32Array(4096),TF=new Float32Array(4096);const grow2=a=>{const b=new Float32Array(a.length*2);b.set(a);return b;},L123=new THREE.Layers();L123.mask=14;
