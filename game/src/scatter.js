// Trees and low plants. Three levels for a tree: full (near), simple (middle), and a picture taken from eight sides (far).
// Trees made in Blender (those with `leafMid`) have one more: full to 17 m, middle to 38 m, simple to 120 m.
// Levels hand over to each other through a fine dither, and every level uses the same tint, so a switch does not show.
//
//   const sc=new Scatter(scene,q,R); await sc.load(fk,name=>loadLeaf(name,R)); sc.trees(list,h); sc.under(list,h); sc.bake();
//   each frame: sc.update(cam.position,fx,fz,hfov)
// list items: {k,x,z,y?,s,yaw,v?}. k is a kind name (see KIND) or the index used by the town plan.
import * as THREE from 'three';
import {patch,U} from './shaders.js';
import {SPEC} from './maps/index.js';
import {LI} from './texlist.js';
import {LEAVES,UNDER} from './flora.js';

const V3=THREE.Vector3,SQ=50,hash=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s);};
const KIND={pine:['pine_tall','pine_bent'],spruce:['spruce'],oak:['oak'],maple:['maple'],elm:['elm'],birch:['birch'],fruit:['plum','myrtle'],plum:['plum'],myrtle:['myrtle'],young:['young'],street:['maple','elm','young'],columnar:['columnar'],snag:['snag'],sakura:['sakura'],bamboo:['bamboo']};
export const ren=g=>{g=g.clone();const c=g.attributes.color,n=g.attributes.position.count,a=new Float32Array(n*4);for(let i=0;i<n;i++){a[i*4]=c?c.getX(i):1;a[i*4+1]=c?c.getY(i):0;a[i*4+2]=c?c.getZ(i):0;a[i*4+3]=1;}g.deleteAttribute('color');g.setAttribute('color2',new THREE.BufferAttribute(a,4));if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));return g;};
// ---- shader pieces
const put16=(a,i,b,j)=>{for(let k=0;k<16;k++)a[i+k]=b[j+k];};
const VP='varying float vLod;\n';
const VERT=`
#ifdef USE_INSTANCING
vLod=distance(cameraPosition,instanceMatrix[3].xyz);
#endif
`;
const FP=`varying float vLod; uniform vec4 uLod;
float ignz(){return fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));}
// the next level is complete before the last one starts to go, so a crown never turns to mesh
void lodFade(){ float n=ignz(); if(uLod.y>0.&&n>smoothstep(uLod.x,mix(uLod.x,uLod.y,.5),vLod))discard; if(n<smoothstep(mix(uLod.z,uLod.w,.5),uLod.w,vLod))discard; }
// one hue per tree, one tone per cluster of leaves
vec3 treeTint(float r,float tone){ vec3 t=mix(vec3(.80,.92,.80),vec3(1.08,1.02,.84),r); t=mix(t,vec3(1.5,1.12,.55),smoothstep(.965,1.,fract(r*7.13))*.7); return t*mix(.80,1.22,tone); }
`;
// Blossom is no leaf: what is pink or white takes none of the green and gold of the trees, but the pink of the cherry, a little different on each
const PINK=SPEC?.cherry?'float bl=smoothstep(.93,1.02,diffuseColor.b/max(diffuseColor.g,.001))*step(.22,diffuseColor.r); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b))*mix(vec3(1.02,.74,.81),vec3(1.05,.86,.89),fract(vRnd*5.3)),bl);':'';
const LEAF=`{ vec4 c=texture2D(tLeaf,vQ); vec3 cx=dFdx(vWP),cy=dFdy(vWP),cn=normalize(cross(cx,cy)); // a spray seen from its edge would show as a streak: it thins out instead
  c.a*=smoothstep(.10,.34,abs(dot(cn,normalize(cameraPosition-vWP)))); float aa=(c.a-.42)/max(fwidth(c.a),.0001)+.5; if(aa<uCut)discard;
  diffuseColor=vec4(c.rgb*uTint*treeTint(vRnd,vCol.b)*1.5,clamp(aa,0.,1.)); gAO=vCol.r; gRough=1.; gUv=vQ; ${PINK} }`;
const IMPV=`
{ vec3 ip=instanceMatrix[3].xyz; mat3 im=mat3(instanceMatrix); float s2=dot(im[0],im[0]); vec3 tc=cameraPosition-ip; float hd=max(length(tc.xz),.01); vec3 to=vec3(tc.x/hd,0.,tc.z/hd),rt=vec3(to.z,0.,-to.x);
  int k=int(aK+.5); vec4 b=uKind[k]; vec2 q=uv; vLod=length(tc);
  vec3 off=rt*(q.x*2.-1.)*b.x+vec3(0.,mix(b.y,b.z,q.y),0.);
  // seen from high up the card leans back a little so the crown does not look cut out
  float el=clamp(tc.y/hd,0.,1.2); off-=to*(q.y-.35)*el*b.x*.9;
  vec3 lt=transpose(im)*to; float a=atan(lt.x,lt.z)/6.2831853*8.; a=a<0.?a+8.:a; float f=floor(a); vTile=vec4(f,mod(f+1.,8.),a-f,aK); vIu=q; vYaw=normalize(im[0].xz);
  transformed=vLod<uLod.x*.97?vec3(0.):transpose(im)*(off*sqrt(s2))/s2; }
`;
const IMPF=`{ lodFade(); float tl=fract(ignz()*7.31+.37)<smoothstep(.15,.85,vTile.z)?vTile.y:vTile.x; vec2 q=clamp(vIu,.004,.996),t=(vec2(tl,vTile.w)+q)/vec2(8.,KN);
  vec2 gx=dFdx(vIu)/vec2(8.,KN),gy=dFdy(vIu)/vec2(8.,KN); vec2 ts=vec2(textureSize(tImA,0)); float lo=max(0.,.5*log2(max(dot(gx*ts,gx*ts),dot(gy*ts,gy*ts))));
  vec4 c=textureGrad(tImA,t,gx,gy),n=textureGrad(tImN,t,gx,gy); float al=c.a*(1.+min(lo,4.)*.07),aa=(al-.42)/max(fwidth(al)*.8,.0001)+.5; if(aa<uCut)discard;
  float bark=step(.97,n.z*0.); diffuseColor=vec4(c.rgb*c.rgb*treeTint(vRnd,.5),clamp(aa,0.,1.)); ${PINK} gAO=n.a; gRough=.7; vec3 l=n.xyz*2.-1.; gIm=normalize(vec3(vYaw.x*l.x-vYaw.y*l.z,l.y,vYaw.y*l.x+vYaw.x*l.z)); gUv=vIu; }
#define sunSh(a,b) 1.
`;

// Smaller copies of a leaf picture that keep as much leaf as the full one, so crowns neither thin out nor turn solid with distance.
const CUT=.42;
// ragged: for needles. Averaged, a spray of them has no gaps left and becomes one broad pale leaf. So each point of a smaller copy
// takes one point of the full picture, needle or gap, and is darker where the dark between the needles would show.
export function leafMips(t,ragged=0){const im=t.image;if(!im?.data||t.mipmaps.length)return t;let w=im.width,h=im.height,d=im.data;const n=w*h,cov=(a,k)=>{let c=0;for(let i=3;i<a.length;i+=4)if(a[i]*k>CUT*255)c++;return c/(a.length/4);},want=cov(d,1);
  // spread leaf colour under the clear parts, so edges never pick up a dark rim
  {let r=0,g=0,b=0,k=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200){r+=d[i];g+=d[i+1];b+=d[i+2];k++;}k=k||1;for(let i=0;i<d.length;i+=4){const a=d[i+3]/255;if(a<.5){const q=a*2;d[i]=d[i]*q+r/k*(1-q);d[i+1]=d[i+1]*q+g/k*(1-q);d[i+2]=d[i+2]*q+b/k*(1-q);}}}
  if(ragged)for(let i=0;i<d.length;i+=4){d[i]=Math.min(255,d[i]*1.12);d[i+1]=Math.min(255,d[i+1]*1.13);d[i+2]=Math.min(255,d[i+2]*1.12+2);} // needles hold more sky light than their own colour alone gives, or whole trees turn into black shapes in the shade
  const out=[{data:d,width:w,height:h}];let raw=d;while(w>1||h>1){const W=Math.max(1,w>>1),H=Math.max(1,h>>1);let o=new Uint8Array(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let q=[0,0,0],a=0;for(const[i,j]of[[0,0],[1,0],[0,1],[1,1]]){const k=(Math.min(h-1,y*2+j)*w+Math.min(w-1,x*2+i))*4,v=raw[k+3]+1;for(let c=0;c<3;c++)q[c]+=raw[k+c]*v;a+=v;}const k=(y*W+x)*4;for(let c=0;c<3;c++)o[k+c]=q[c]/a;o[k+3]=Math.max(0,a/4-1);}
    raw=o;if(ragged){const u=new Uint8Array(o),z=im.width/W,zy=im.height/H;for(let i=0;i<u.length;i+=4){const x=(i>>2)%W,y=(i>>2)/W|0;let n=Math.sin(x*12.9898+y*78.233)*43758.5453;n-=Math.floor(n);
      const m=(n*7919)%1,j=((y*zy+m*zy|0)*im.width+(x*z+n*z|0))*4,p=d[j+3],q=(1-ragged*.36*(1-u[i+3]/255))*(1-ragged*.12*Math.min(1,out.length/2)),e=p>108?ragged:0;for(let c=0;c<3;c++)u[i+c]=Math.min(255,(u[i+c]+(d[j+c]-u[i+c])*e)*q);u[i+3]+=(p-u[i+3])*ragged;}o=u;}
    let lo=.3,hi=4;for(let i=0;i<12;i++){const m=(lo+hi)/2;cov(o,m)<want?lo=m:hi=m;}const f=W*H<17?1:hi,e=new Uint8Array(o);for(let i=3;i<e.length;i+=4)e[i]=Math.min(255,e[i]*f);out.push({data:e,width:W,height:H});w=W;h=H;}
  t.mipmaps=out;t.generateMipmaps=false;t.needsUpdate=true;return t;}

// Cards of the simpler trees are two to three times larger. Their picture holds eight small sprays instead of one big one,
// so leaves keep their size and the outline stays loose.
const FARLEAF=new Set(['elm','plum','blossom','box']);
function bunch(t,S){const im=t.image,w=im.width,h=im.height,d=im.data,o=new Uint8Array(S*S*4),A=[[.5,.30,0,.50],[.27,.40,.75,.50],[.73,.40,-.75,.50],[.36,.62,.35,.50],[.66,.62,-.4,.50],[.5,.74,.05,.5],[.24,.66,1.1,.44],[.77,.66,-1.1,.44],[.5,.5,-.1,.48]];
  for(const[cx,cy,a,k]of A){const c=Math.cos(a),s=Math.sin(a);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const p=(x+.5)/S-cx,q=(y+.5)/S-cy,u=(c*p+s*q)/k+.5,v=(-s*p+c*q)/k+.5;if(u<0||v<0||u>=1||v>=1)continue;const i=((v*h|0)*w+(u*w|0))*4;if(d[i+3]<108)continue;const j=(y*S+x)*4;o[j]=d[i];o[j+1]=d[i+1];o[j+2]=d[i+2];o[j+3]=d[i+3];}}
  const n=new THREE.DataTexture(o,S,S);n.colorSpace=t.colorSpace;n.minFilter=t.minFilter;n.magFilter=t.magFilter;n.anisotropy=t.anisotropy;n.needsUpdate=true;return n;}

// Half the leaf cards, each larger, for the widest shadows, where one point of the shadow picture is wider than a twig
function half(g){const A=g.attributes,n=A.position.count>>3,o=new THREE.BufferGeometry(),I=[];for(const k in A){const q=A[k].itemSize,a=A[k].array,b=new Float32Array(n*4*q);for(let i=0;i<n;i++)for(let c=0;c<q;c++){const s=i*8*q+c,m=k==='position'?(a[s]+a[s+q]+a[s+2*q]+a[s+3*q])/4:0,z=k==='position'?1.38:1;for(let v=0;v<4;v++)b[(i*4+v)*q+c]=m+(a[s+v*q]-m)*z;}o.setAttribute(k,new THREE.BufferAttribute(b,q));}
  for(let i=0;i<n;i++)for(let j=0;j<6;j++)I.push(g.index.array[i*12+j]-i*4);o.setIndex(I);return o;}
// A trunk for shadows cast from far off: three sides, foot to crown. A wide shadow map has two texels across it at most
function post(g){const P=g.attributes.position,b=new THREE.Box3().setFromBufferAttribute(P),h=b.max.y,o=new THREE.BufferGeometry(),n=P.count;let r=0,x=0,z=0,k=0,y0=b.min.y;for(let i=0;i<n;i++)if(P.getY(i)<h*.2){x+=P.getX(i);z+=P.getZ(i);k++;}if(!k)return g;x/=k;z/=k;for(let i=0;i<n;i++)if(P.getY(i)<h*.2)r+=Math.hypot(P.getX(i)-x,P.getZ(i)-z)/k;
  let c=0,cx=0,cz=0;for(let i=0;i<n;i++)if(P.getY(i)>h*.6){cx+=P.getX(i);cz+=P.getZ(i);c++;}if(c){cx/=c;cz/=c;}else{cx=x;cz=z;}
  for(const q in g.attributes){const s=g.attributes[q].itemSize,a=new Float32Array(6*s);for(let i=0;i<6;i++)for(let j=0;j<s;j++)a[i*s+j]=g.attributes[q].array[j];if(q==='position')for(let i=0;i<6;i++){const t=i%3*2.0944,u=i>2?.45:1.1;a[i*3]=(i>2?cx:x)+Math.cos(t)*r*u;a[i*3+1]=i>2?h*.75:y0;a[i*3+2]=(i>2?cz:z)+Math.sin(t)*r*u;}o.setAttribute(q,new THREE.BufferAttribute(a,s));}
  o.setIndex([0,3,1,1,3,4,1,4,2,2,4,5,2,5,0,0,5,3]);return o;}
// Trunk and leaves as one mesh for the shadows. The trunk takes its cover from a spot of the leaf picture that is solid.
function onto(a,b,t){const im=t.image,w=im.width,h=im.height,d=t.mipmaps[0]?.data||im.data;let s=[.5,.5];find:for(let y=2;y<h-2;y+=2)for(let x=2;x<w-2;x+=2){let ok=1;for(let j=-1;j<2&&ok;j++)for(let i=-1;i<2;i++)if(d[((y+j)*w+x+i)*4+3]<250){ok=0;break;}if(ok){s=[(x+.5)/w,(y+.5)/h];break find;}}
  const g=new THREE.BufferGeometry(),A=a.attributes,B=b.attributes,n=A.position.count,m=B.position.count;for(const k of['position','normal','uv','color2']){const q=A[k].itemSize,o=new Float32Array((n+m)*q);o.set(A[k].array);o.set(B[k].array,n*q);if(k==='uv')for(let i=0;i<n;i++){o[i*2]=s[0];o[i*2+1]=s[1];}g.setAttribute(k,new THREE.BufferAttribute(o,q));}
  const I=[];const add=(g,c,o)=>{if(g.index)for(const i of g.index.array)I.push(i+o);else for(let i=0;i<c;i++)I.push(i+o);};add(a,n,0);add(b,m,n);g.setIndex(I);return g;}
// Far trees keep their places in a texture; what is drawn is a list of the ones in view
const FROW=256,ftake=m=>{const o=m.onBeforeCompile;m.onBeforeCompile=s=>{o(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aS;uniform highp sampler2D tPl;mat4 iM;float aK;\n#define instanceMatrix iM\n').replace('void main() {','void main() {\n{int s_=int(aS+.5);ivec2 q_=ivec2((s_&255)<<2,s_>>8);iM=mat4(texelFetch(tPl,q_,0),texelFetch(tPl,q_+ivec2(1,0),0),texelFetch(tPl,q_+ivec2(2,0),0),texelFetch(tPl,q_+ivec2(3,0),0));aK=iM[0][3];iM[0][3]=0.;}');};return m;};

export class Scatter{
  constructor(scene,q,R){this.scene=scene;this.q=q;this.R=R;this.kinds=[];this.sets=[];this.last=[1e9,0,0,0];this.gone=new Set();
    // where each level starts to fade and where it is gone, in metres
    const n=q.low?[17,21]:[40,47],m=q.low?[52,60]:[112,126];this.D={near:n,mid:m,b0:[14,19],b1:[33,42],end:q.low?[36,44]:[64,76],small:q.low?[9,11]:[15,18],tiny:q.low?[20,25]:[36,44],cast:q.low?80:215};this.mats=new Map();}
  lod(a,b){const v={value:new THREE.Vector4(a?.[0]||0,a?.[1]||0,b[0],b[1])};(this.lods||=[]).push([v,a,b]);return v;}
  // Ultra low: every level of detail begins nearer. The lists of distances are changed in place, so that shaders and lists agree.
  light(on){const D=this.D,F=this.full||(this.full=structuredClone(D)),L={near:[14,18],mid:[70,80],b0:[4,6],b1:[15,20],end:[22,28],small:[5,7],tiny:[10,14],cast:70};for(const k in D)if(Array.isArray(D[k])){const v=on?L[k]:F[k];D[k][0]=v[0];D[k][1]=v[1];}else D[k]=on?L[k]:F[k];
    for(const[v,a,b]of this.lods||[])v.value.set(a?.[0]||0,a?.[1]||0,b[0],b[1]);for(const S of this.sets){S.fd=S.end[1];if(S.nd)S.nd=S.has?D.small[1]:S.end[1];if(S.md)S.md=D.small[0];}this.last[0]=1e9;}
  bark(layer,tint,mossy,lod,key){const k='b'+layer+(tint||'')+mossy+key;let m=this.mats.get(k);if(!m){m=patch(new THREE.MeshStandardMaterial(),'layer',mossy?{MOSSY:mossy.toFixed(2)}:{},{uLayer:{value:LI[layer]??0},uTint:{value:new THREE.Color(tint||'#ffffff')},uLod:lod},{key:'lod',vp:VP,vert:VERT,fp:FP,nrm:'lodFade();\n'});this.mats.set(k,m);}return m;}
  leaf(name,tint,lod,key,inn=.08){const k='l'+name+(tint||'')+key;let m=this.mats.get(k);if(!m){m=patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,alphaToCoverage:true}),'leaf',{CARD:1},{tLeaf:{value:this.tex[name]||this.tex.bush},uLayer:{value:inn},uTint:{value:new THREE.Color(tint||'#ffffff')},uLod:lod},{key:'lod',vp:VP,vert:VERT,fp:FP,map:'lodFade(); INROOM\n'+LEAF});this.mats.set(k,m);}return m;}
  depth(name){this.dm=this.dm||{};return this.dm[name]||(this.dm[name]=new THREE.MeshDepthMaterial({map:this.tex[name]||this.tex.bush,alphaTest:.4,side:THREE.DoubleSide}));}
  async load(fk,get){this.fk=fk;this.tex={};await Promise.all(LEAVES.map(async n=>{const t=await get(n);if(FARLEAF.has(n))this.tex[n+'_far']=leafMips(bunch(t,this.q.low?256:512));this.tex[n]=leafMips(t,/^(spruce|pine)/.test(n)?.95:0);}));return this;}
  mesh(geo,mat,cap,{cast=false,leaf=null,layers=0}={}){const m=new THREE.InstancedMesh(geo,mat,1);m.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(cap*16),16);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.count=0;m.frustumCulled=false;m.castShadow=cast;m.receiveShadow=true;m.cap=cap;if(layers)m.layers.mask=layers;if(cast&&leaf)m.customDepthMaterial=this.depth(leaf);
    this.scene.add(m);return m;}
  // ---- filling
  grid(list,set){const g=new Map();list.forEach((t,i)=>{const k=Math.floor(t.x/SQ)*4096+Math.floor(t.z/SQ);let c=g.get(k);if(!c)g.set(k,c={x:(Math.floor(t.x/SQ)+.5)*SQ,z:(Math.floor(t.z/SQ)+.5)*SQ,i:[]});c.i.push(i);});set.cells=[...g.values()];}
  matrices(list){const M=new Float32Array(list.length*16),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),p=new V3(),s=new V3();list.forEach((t,i)=>{e.set(t.tx||0,t.yaw||0,t.tz||0,'YXZ');m.compose(p.set(t.x,t.y,t.z),q.setFromEuler(e),s.set(t.s,t.s*(t.sy||1),t.s));m.toArray(M,i*16);});return M;}
  kindOf(t){const T=this.fk.trees,one=i=>T[i].name==='pine_bent'&&T[i].leafMid?0:i; /* both pines share one model */if(typeof t.k==='number'){const r=hash(t.x,t.z);if(t.yard&&r<.34)return 8+Math.floor(r*8.7);if(t.k===3&&r>.7)return 7;return one(t.k%T.length);}const n=KIND[t.k]||[t.k],w=n[(t.v??Math.floor(hash(t.x,t.z)*97))%n.length],i=T.findIndex(k=>k.name===w);return i<0?4:one(i);}
  trees(src,h){const T=this.fk.trees,list=src.map(t=>({...t,y:(h?h(t.x,t.z):t.y)-.05,k:this.kindOf(t),s:t.s||1})).map(t=>{if(T[t.k].leafMid){const a=hash(t.x+3.1,t.z),b=hash(t.x,t.z+7.7);t.s*=.86+.28*a;t.sy=t.sy||.93+.16*b;t.tx=(a-.5)*.07;t.tz=(b-.5)*.07;}return t;}),low=this.q.low,D=this.D,S=this.T={list,M:this.matrices(list),K:new Uint8Array(list.map(t=>t.k))};this.grid(list,S);
    const nl=this.lod(null,D.near),ml=this.lod(D.near,D.mid),b0=this.lod(null,D.b0),b1=this.lod(D.b0,D.b1),b2=this.lod(D.b1,D.mid),wide=this.lod(null,[1e6,1e6+1]);S.kinds=T.map((k,i)=>{const n=list.reduce((a,t)=>a+(t.k===i),0),fl=this.farLeaf(k);if(!n)return null;
      if(k.leafMid&&this.tex[k.leafMid])return this.levels(k,n,[b0,b1,b2],nl,ml,wide);const cn=Math.min(n,low?60:160),cm=Math.min(n,low?260:900),L=k.leaves?.attributes.position.count,tg=ren(k.trunk),tl=ren(k.trunkLod),lg=L&&ren(k.leaves),ll=L&&ren(k.leavesLod),lm=L&&ren(k.leavesMid||k.leavesLod);
      const o={near:[this.mesh(low?tl:tg,this.bark(k.layer,k.tint||null,.8,nl,'n'),cn)],mid:[this.mesh(tl,this.bark(k.layer,k.tint||null,.8,ml,'m'),cm)],sh:[]};
      if(L){o.near.push(this.mesh(low?lm:lg,this.leaf(low?fl:k.leaf,null,nl,'n',.5),cn));o.mid.push(this.mesh(low?ll:lm,this.leaf(fl,null,ml,'m',.5),cm));}
      // shadows: a list of its own for each sun cascade, simpler leaves for the widest
      for(let c=0;c<(low?2:3);c++){const p={cast:true,layers:2<<c},cs=Math.min(n,c?low?220:c<2?300:1100:60),a=[L?this.mesh(onto(c>1&&!low?post(tl):tl,low||c>1?ll:lm,this.tex[fl]),this.leaf(fl,null,wide,'s'),cs,{...p,leaf:fl}):this.mesh(tl,this.bark(k.layer,k.tint||null,.8,wide,'s'),cs,p)];o.sh.push(a);}o.r=k.spread||3;o.h=k.h||9;return o;});
    return list;}
  farLeaf(k){return this.tex[k.leafMid]?k.leafMid:this.tex[k.leaf+'_far']?k.leaf+'_far':k.leaf;}
  // A tree made in Blender. Shadows come from the middle level close by, from the simple one further off.
  levels(k,n,B,nl,ml,wide){const low=this.q.low,g=[[k.trunk,k.leaves],[k.trunkMid,k.leavesMid],[k.trunkLod,k.leavesLod]].map(p=>p.map(ren)),set=(l,ld,key,cap,near)=>[this.mesh(g[l][0],this.bark(k.layer,k.tint||null,.8,ld,key),Math.min(n,cap)),this.mesh(g[l][1],this.leaf(near?k.leaf:k.leafMid,null,ld,key,.5),Math.min(n,cap))];
    const o=low?{near:set(1,nl,'n',60),mid:set(2,ml,'m',260)}:{near:set(0,B[0],'b0',40,1),mid:set(1,B[1],'b1',160),far:set(2,B[2],'b2',700)};o.sh=[];
    for(let c=0;c<(low?2:3);c++){const l=c||low?2:1;o.sh.push([this.mesh(onto(c>1?post(g[2][0]):g[l][0],c>1?half(half(g[2][1])):g[l][1],this.tex[k.leafMid]),this.leaf(k.leafMid,null,wide,'s'),Math.min(n,c?low?220:c<2?300:1100:60),{cast:true,layers:2<<c,leaf:k.leafMid})]);}
    o.r=k.spread||3;o.h=k.h||9;return o;}
  under(src,h){const by=new Map(),fk=this.fk,low=this.q.low,D=this.D;for(const u of src){const a=UNDER[u.k==='reed'?'reeds':u.k];if(!a)continue;let name=a[0],i=0;if(typeof a[1]==='number')i=(u.v||0)%a[1];else name=a[(u.v||0)%a.length];const d=Array.isArray(fk[name])?fk[name][i]:fk[name];if(!d)continue;const k=name+i;let g=by.get(k);if(!g)by.set(k,g={d,k,name,l:[]});u.y=(h?h(u.x,u.z):u.y)-(name==='rocks'?.12*u.s:.02)+(u.up||0);u.s=u.s||1;g.l.push(u);} // the town's own list is used up: a quarter of a million copies would fill a phone
   
    for(const{d,name,l}of by.values()){const S={list:l,M:this.matrices(l)};this.grid(l,S);const solid=/rocks|logs|stumps/.test(name),big=/hedge|boxwood|yew|shrub|burgundy|hydrangea|bush|reeds|rocks/.test(name),end=big?D.end:D.tiny,has=!!d.lod,near=has?this.lod(null,D.small):this.lod(null,end),far=this.lod(D.small,end),cap=Math.min(l.length,name==='corn'?(low?900:3200):(low?400:1500));
      const mk=(P,ld,key,cast)=>P.map(p=>this.mesh(ren(p.geo),p.leaf?this.leaf(p.leaf,p.tint,ld,name+key):this.bark(p.layer,p.tint,solid?1:0,ld,name+key),cap,{cast,leaf:p.leaf,layers:cast||0}));
      const small=/mushroom|flowers|corn/.test(name);S.near=has&&low?null:mk(d.parts,near,'n',!low&&!small?(has||/weeds/.test(name)?3:7):0);S.mid=has?mk(d.lod,low?this.lod(null,end):far,'m',!low&&!small&&!/fern/.test(name)?5:0):null;S.nd=low&&has?0:has?D.small[1]:end[1];S.fd=end[1];S.end=end;S.has=has;S.md=has&&!low?D.small[0]:0;this.sets.push(S);}
    return this;}
  // ---- each frame: rewrite the instance lists when the view has moved enough. Trees at once, low plants over the next few frames.
  update(c,fx,fz,fov,force){
    const l=this.last,go=force||Math.hypot(c.x-l[0],c.z-l[1])>1.2||fx*l[2]+fz*l[3]<.9962;if(!go&&!(this.todo>0))return;let far=0;const cs=Math.cos(Math.min(3.1,fov*.5+.2)),D=this.D;
    if(go){far=force||Math.hypot(c.x-l[0],c.z-l[1])>12||fx*l[2]+fz*l[3]<.95;this.jumped=force||Math.hypot(c.x-l[0],c.z-l[1])>12;l[0]=c.x;l[1]=c.z;l[2]=fx;l[3]=fz;this.near(c,fx,fz,cs);this.todo=this.sets.length;this.at=this.at||0;}
    if(go&&!far)return; // the trees were enough work for this frame; the low plants follow in the next ones
    if(!far&&this.late?.()&&(this.held=(this.held||0)+1)<4)return;this.held=0;
    let k=far?Math.ceil(this.todo/(force?1:this.jumped?3:4)):Math.ceil(this.sets.length/6);while(k-->0&&this.todo>0){this.todo--;this.plants(this.sets[this.at=(this.at+1)%this.sets.length],c,fx,fz,cs);}}
  near(c,fx,fz,cs){const S=this.T,D=this.D;if(!S)return;const K=S.kinds,M=S.M,cy=c.y,n0=D.near[0]-1.5,n1=(D.near[1]+1.5)**2,m0=n0*n0,m1=(D.mid[1]+1.5)**2;const b0=(D.b0[0]-1.5)**2,b1=(D.b0[1]+1.5)**2,b2=(D.b1[0]-1.5)**2,b3=(D.b1[1]+1.5)**2;for(const k of K)if(k)k.a=k.b=k.c=0;const F=(D.mid[1]+39)**2,ls=this.imp&&this.seen.array,F0=Math.max(0,D.mid[0]-40)**2;let sn=0;
    for(const ce of S.cells){const ex=ce.x-c.x,ez=ce.z-c.z,e2=ex*ex+ez*ez;if(ls&&e2>F0){const e=Math.sqrt(e2);if(e<90||ex*fx+ez*fz>cs*e-46){ls.set(ce.f,sn);sn+=ce.f.length;}}if(e2>F)continue;for(const i of ce.i){const o=i*16,dx=M[o+12]-c.x,dz=M[o+14]-c.z,h2=dx*dx+dz*dz,dy=M[o+13]-cy,d2=h2+dy*dy;if(d2>m1)continue;const k=K[S.K[i]],r=k.r+1,h=Math.sqrt(h2);if(h>=r*1.5&&(dx*fx+dz*fz)<cs*h-r*1.2||this.gone.has(i))continue;
      if(k.far){if(d2<b1&&k.a<k.near[0].cap){for(const m of k.near)put16(m.instanceMatrix.array,k.a*16,M,o);k.a++;}if(d2>b0&&d2<b3&&k.b<k.mid[0].cap){for(const m of k.mid)put16(m.instanceMatrix.array,k.b*16,M,o);k.b++;}
        if(d2>b2&&k.c<k.far[0].cap){for(const m of k.far)put16(m.instanceMatrix.array,k.c*16,M,o);k.c++;}continue;}
      if(d2<n1&&k.a<k.near[0].cap){for(const m of k.near)put16(m.instanceMatrix.array,k.a*16,M,o);k.a++;}
      if(d2>m0&&k.b<k.mid[0].cap){for(const m of k.mid)put16(m.instanceMatrix.array,k.b*16,M,o);k.b++;}}}
    if(ls){this.imp.count=sn;this.seen.clearUpdateRanges();this.seen.addUpdateRange(0,sn);this.seen.needsUpdate=true;}
    for(const k of K)if(k){this.flush(k.near,k.a);this.flush(k.mid,k.b);if(k.far)this.flush(k.far,k.c);}}
  plants(S,c,fx,fz,cs){let a=0,b=0;const M=S.M,F=S.fd+2,F2=F*F,C2=(F+36)**2,N2=(S.nd+1.5)**2,m0=Math.max(0,S.md-1.5)**2,cn=S.near?.[0].cap||0,cm=S.mid?.[0].cap||0;for(const ce of S.cells){const ex=ce.x-c.x,ez=ce.z-c.z;if(ex*ex+ez*ez>C2)continue;for(const i of ce.i){const o=i*16,dx=M[o+12]-c.x,dz=M[o+14]-c.z,dy=M[o+13]-c.y,h2=dx*dx+dz*dz,d2=h2+dy*dy;if(d2>F2)continue;const h=Math.sqrt(h2)+.01;if(h>=6&&dx*fx+dz*fz<=cs*h-4.8)continue;
        if(a<cn&&d2<N2){for(const m of S.near)put16(m.instanceMatrix.array,a*16,M,o);a++;}if(b<cm&&d2>=m0){for(const m of S.mid)put16(m.instanceMatrix.array,b*16,M,o);b++;}}}
    if(S.near)this.flush(S.near,a);if(S.mid)this.flush(S.mid,b);}
  flush(a,n){for(const m of a){if(!n&&!m.count)continue;m.count=n;m.visible=n>0;m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,n*16);m.instanceMatrix.needsUpdate=n>0;}}
  // Trees that shade sun cascade i (see Daylight.cascades)
  cascade(i,c){const S=this.T;if(!S)return;const K=S.kinds,M=S.M,R=this.D.cast;for(const k of K)if(k)k.n=0;const p=c.eye;
    for(const ce of S.cells){if(Math.hypot(ce.x-p.x,ce.z-p.z)-36>R||!c.hit(ce.x,p.y,ce.z,75))continue;for(const t of ce.i){if(this.gone.has(t))continue;const k=K[S.K[t]],o=t*16,s=Math.hypot(M[o],M[o+1],M[o+2]),h=k.h*s;if(!c.hit(M[o+12],M[o+13]+h*.5,M[o+14],Math.max(h*.55,k.r*s)))continue;const A=k.sh[i],n=k.n;if(n>=A[0].cap)continue;for(const e of A)put16(e.instanceMatrix.array,n*16,M,o);k.n++;}}
    for(const k of K)if(k)this.flush(k.sh[i],k.n);}
  back(i){const a=this.was?.get(i),t=this.places;this.gone.delete(i);if(a&&t){t.image.data.set(a,i*16);t.addUpdateRange(i*16,16);t.needsUpdate=true;}this.last[0]=1e9;}
  remove(i){this.gone.add(i);if(this.places){const t=this.places,o=i*16;(this.was||=new Map()).set(i,t.image.data.slice(o,o+16));t.image.data.fill(0,o,o+16);t.image.data[o+15]=1;t.addUpdateRange(o,16);t.needsUpdate=true;}this.last[0]=1e9;}
  // ---- pictures of every tree from eight sides: colour + cover, and direction + shade
  bake(){
    // one row of eight views is drawn smoothed, then copied into the atlas, so the big smoothed buffers do not stay in memory
    const T=this.fk.trees,N=T.length,R=this.R,s=this.q.low?128:256,mk=(k)=>{const r=new THREE.WebGLRenderTarget(s*8*k,s*N*k,{generateMipmaps:false,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false});r.texture.anisotropy=4;return r;},row=k=>new THREE.WebGLRenderTarget(s*8*k,s*k,{depthBuffer:true,samples:4,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false}),A=mk(1),B=mk(.5),rA=row(1),rB=row(.5),sc=new THREE.Scene(),cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,100),box=[];
    const mat=(mode,leaf,layer)=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.DoubleSide,defines:{[mode]:1,...(leaf?{LEAFY:1}:{})},uniforms:{tL:{value:leaf},tC:U.tC,uL:{value:layer||0},uV:{value:new V3()}},
      vertexShader:'in vec4 color2;out vec4 c;out vec2 q;out vec3 n;void main(){c=color2;q=uv;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader:`precision highp sampler2DArray;in vec4 c;in vec2 q;in vec3 n;out vec4 o;uniform sampler2D tL;uniform sampler2DArray tC;uniform float uL;uniform vec3 uV;
      void main(){vec3 l;float ao=c.r;
      #ifdef LEAFY
      vec4 t=texture(tL,q);if(t.a<.35)discard;l=t.rgb*1.5*mix(.80,1.22,c.b)/1.01;
      #else
      l=texture(tC,vec3(q,uL)).rgb*vec3(1.);
      #endif
      #ifdef COL
      o=vec4(sqrt(clamp(l,0.,1.)),1.);
      #else
      vec3 m=normalize(n);
      #ifdef LEAFY
      if(dot(m,uV)<0.)m=normalize(m-uV*dot(m,uV)*1.6);
      #else
      if(!gl_FrontFacing)m=-m;
      #endif
      o=vec4(m*.5+.5,ao);
      #endif
      }`});
    const old=R.getRenderTarget(),oc=R.getClearColor(new THREE.Color()),oa=R.getClearAlpha(),ac=R.autoClear,sh=R.shadowMap.enabled,tm=R.toneMapping;R.autoClear=false;R.toneMapping=THREE.NoToneMapping;
    T.forEach((k,i)=>{const L=k.leaves?.attributes.position.count,tg=ren(k.trunk),lg=L&&ren(k.leaves);let w=.1,y1=0;for(const g of[tg,lg])if(g){const p=g.attributes.position.array;for(let j=0;j<p.length;j+=3){w=Math.max(w,Math.hypot(p[j],p[j+2]));y1=Math.max(y1,p[j+1]);}}w*=1.04;y1*=1.03;const y0=-.15;box.push(new THREE.Vector4(w,y0,y1,0));
      Object.assign(cam,{left:-w,right:w,bottom:y0,top:y1,far:w*2+60});cam.updateProjectionMatrix();
      const im=this.tex[k.leaf]?.image,av=[.2,.3,.1];if(L&&im?.data){let n=0;av.fill(0);for(let j=0;j<im.data.length;j+=68)if(im.data[j+3]>200){for(let q=0;q<3;q++)av[q]+=im.data[j+q]/255;n++;}for(let q=0;q<3;q++)av[q]/=n||1;}
      for(const[rt,mode,to]of[[rA,'COL',A],[rB,'NRM',B]]){const m=[new THREE.Mesh(tg,mat(mode,null,LI[k.layer]??0))];if(L)m.push(new THREE.Mesh(lg,mat(mode,this.tex[k.leaf])));for(const e of m){e.frustumCulled=false;sc.add(e);}const t=rt===rA?s:s/2;
        for(let a=0;a<8;a++){const g=a/8*Math.PI*2;cam.position.set(Math.sin(g)*(w+20),0,Math.cos(g)*(w+20));cam.lookAt(0,0,0);for(const e of m)e.material.uniforms.uV.value.copy(cam.position).normalize();R.setRenderTarget(rt);rt.viewport.set(a*t,0,t,t);rt.scissor.set(a*t,0,t,t);rt.scissorTest=true;R.setRenderTarget(rt);
          rt===rA?R.setClearColor(new THREE.Color().setRGB(...av,THREE.LinearSRGBColorSpace),0):R.setClearColor(new THREE.Color().setRGB(.5,.85,.5,THREE.LinearSRGBColorSpace),.8);R.clear();R.render(sc,cam);}
        if(i===0)R.initRenderTarget(to);R.copyTextureToTexture(rt.texture,to.texture,null,new THREE.Vector2(0,i*t));
        for(const e of m){sc.remove(e);e.material.dispose();}}tg.dispose();lg&&lg.dispose();});
    for(const r of[A,B]){r.texture.generateMipmaps=true;R.setRenderTarget(r);R.render(sc,cam);}rA.dispose();rB.dispose(); // an empty draw makes the smaller copies
    R.setRenderTarget(old);R.setClearColor(oc,oa);R.autoClear=ac;R.toneMapping=tm;for(const r of[A,B]){r.scissorTest=false;r.viewport.set(0,0,r.width,r.height);}this.atlas=[A,B];
    // all far trees in one draw
    const S=this.T;if(!S?.list.length)return;const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,0,1,0,0,1,1,0,0,1,0]),3));g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,1,0,0,1,0,0,1,0,0,1,0]),3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2));g.setAttribute('color2',new THREE.BufferAttribute(new Float32Array(16).map((_,i)=>i%4===1?0:1),4));g.setIndex([0,1,2,0,2,3]);
    const D=this.D,mt=patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,alphaToCoverage:true}),'leaf',{KN:N+'.'},{tLeaf:{value:null},uLayer:{value:0},uTint:{value:new THREE.Color(1,1,1)},uLod:this.lod(D.mid,[1e6,1e6+1]),tImA:{value:A.texture},tImN:{value:B.texture},uKind:{value:box}},
      {key:'imp'+N,vp:`uniform vec4 uKind[${N}];uniform vec4 uLod;varying float vLod;varying vec4 vTile;varying vec2 vIu;varying vec2 vYaw;\n`,vert:IMPV,fp:FP+'uniform sampler2D tImA;uniform sampler2D tImN;varying vec4 vTile;varying vec2 vIu;varying vec2 vYaw;vec3 gIm;\n',map:IMPF,nrm:'normal=normalize((viewMatrix*vec4(gIm,0.)).xyz)*faceDirection;\n'});
    const cnt=S.list.length,far=new Float32Array(FROW*16*Math.ceil(cnt/FROW));far.set(S.M);for(let i=0;i<cnt;i++)far[i*16+3]=S.K[i];const tx=this.places=new THREE.DataTexture(far,FROW*4,far.length/16/FROW,THREE.RGBAFormat,THREE.FloatType);tx.needsUpdate=true;mt.userData.uni.tPl={value:tx};ftake(mt);
    const ls=this.seen=new THREE.InstancedBufferAttribute(new Float32Array(cnt),1);ls.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aS',ls);for(const c of S.cells)c.f=Float32Array.from(c.i);
    const m=this.imp=new THREE.InstancedMesh(g,mt,1);m.setMatrixAt(0,new THREE.Matrix4());m.count=0;m.frustumCulled=false;this.last[0]=1e9;m.castShadow=false;m.receiveShadow=false;this.scene.add(m);
  }
  // Cover of the ground by crowns, for shade in the far distance (see Terrain.setCanopy)
  canopy(size,n=this.q.low?512:1024){const d=new Uint8Array(n*n),k=n/size;for(const t of this.T?.list||[]){const T=this.fk.trees[t.k],r=(T.spread||3)*t.s*.92*k,cx=(t.x+size/2)*k,cz=(t.z+size/2)*k;for(let z=Math.floor(cz-r-1);z<=cz+r+1;z++)for(let x=Math.floor(cx-r-1);x<=cx+r+1;x++){if(x<0||z<0||x>=n||z>=n)continue;const v=Math.min(1,Math.max(0,r+.5-Math.hypot(x+.5-cx,z+.5-cz)))*215;if(v>d[z*n+x])d[z*n+x]=v;}}
    const t=new THREE.DataTexture(d,n,n,THREE.RedFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;}
}
// Things to bump into and to brush past, as cells of 16 m and 8 m
export function plantCells(sc,solid,brush){const cell=(g,x,z,o,sh)=>{const k=(x>>sh)+','+(z>>sh);let a=g.get(k);if(!a)g.set(k,a=[]);a.push(o);},T=sc.fk.trees;
  sc.T?.list.forEach((t,i)=>{const r=(T[t.k].r||.2)*1.7*t.s;cell(solid,t.x,t.z,{x:t.x,y:t.y,z:t.z,sz:[r,7,r],tree:i},4);});
  for(const S of sc.sets)for(const u of S.list){const d=(a=>Array.isArray(a)?a[(u.v||0)%a.length]:a)(sc.fk[{rock:'rocks',log:'logs',stump:'stumps',flower:'flowers',deadBranch:'deadBranches'}[u.k]||(UNDER[u.k]||[u.k])[0]])||{},o=u;u.r=d.r;u.snd=d.snd;if(!/rock|log|stump|mushroom/.test(u.k))cell(brush,u.x,u.z,o,3);
    if(u.k==='rock')cell(solid,u.x,u.z,{...o,snd:'concrete',shape:'sph',sz:[1.3*(d.r||.7)*1.2*u.s,(d.h||.8)*1.1*u.s,1.3*(d.r||.7)*1.2*u.s]},4);if(u.k==='stump')cell(solid,u.x,u.z,{...o,sz:[.7*u.s,.5*u.s,.7*u.s]},4);if(u.k==='log')cell(solid,u.x,u.z,{...o,shape:'box',yaw:u.yaw,sz:[(d.len||4)*.92*u.s,(d.h||.6)*.9*u.s,(d.h||.6)*.8*u.s]},4);}}
