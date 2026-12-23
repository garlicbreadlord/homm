// Lettering on signs, power lines and the pond.
import * as THREE from 'three';
import {patch} from './shaders.js';
const V=new THREE.Vector3();
export class Signs{ // one texture, one draw call for every sign in town
  constructor(scene){this.scene=scene;this.l=[];}
  // key: site key + ':' + piece index. m: world matrix of the piece without scale
  add(key,p,m){this.l.push({key,p,wm:m.clone()});}
  build(){
    this.k=new Map();const S=2048,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),slots=new Map();let x=0,y=0;const RH=96;g.textBaseline='middle';g.textAlign='center';
    for(const e of this.l){const p=e.p,k=p.txt+'|'+p.tc;if(slots.has(k))continue;g.font='600 60px Georgia, "Times New Roman", serif';if(/^[\d]+$|^STOP$|LN$|RD$|ST$|WAY$|LOOP$|TRACK$/.test(p.txt))g.font='700 64px "Arial Narrow", Arial, sans-serif';const w=Math.min(S,Math.ceil(g.measureText(p.txt).width)+24);if(x+w>S){x=0;y+=RH;}if(y+RH>S)break;g.fillStyle=p.tc||'#fff';g.fillText(p.txt,x+w/2,y+RH/2+3);slots.set(k,[x/S,1-(y+RH)/S,(x+w)/S,1-y/S,w/RH]);x+=w;}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const P=[],N=[],T=[],I=[],C=[];
    this.l=this.l.filter(e=>slots.has(e.p.txt+'|'+e.p.tc));this.l.forEach((e,i)=>{const p=e.p,s=slots.get(p.txt+'|'+p.tc),cy=p.k==='cyl',W=p.tw||p.s[0]*.9,Hh=p.th||p.s[1]*.8;let h=Math.min(Hh,W/s[4]*1.1),w=h*s[4];if(w>W){w=W;h=w/s[4];}
      const nz=cy?p.s[1]/2+.004:p.s[2]/2+.004;for(const f of(p.sup?[1]:[1,-1])){const b=P.length/3;for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){cy?V.set(u*w/2*f,f*nz,-v*h/2):V.set(u*w/2*f,v*h/2,nz*f);V.applyMatrix4(e.wm);P.push(V.x,V.y,V.z);cy?V.set(0,f,0):V.set(0,0,f);V.transformDirection(e.wm);N.push(V.x,V.y,V.z);T.push(u<0?s[0]:s[2],v<0?s[1]:s[3]);const k=p.e?1.6:0;C.push(k,k,k);}I.push(b,b+1,b+2,b,b+2,b+3);(e.sg||(e.sg=[])).push(b);this.k.set(e.key,e);}});
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(T,2));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));G.setIndex(I);this.p0=new Float32Array(P);
    const m=patch(new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.6,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),'plain',{SIGN:1}),o=m.onBeforeCompile;
    m.onBeforeCompile=s=>{o(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 color;varying float vGl;').replace('#include <uv_vertex>','#include <uv_vertex>\nvGl=color.r;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vGl;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vGl;');};
    this.m=new THREE.Mesh(G,m);this.m.renderOrder=2;this.m.frustumCulled=false;this.scene.add(this.m);}
  all(on){for(const k of this.k.keys())this.show(k,on);}
  show(key,on){const e=this.k?.get(key);if(!e)return;const a=this.m.geometry.attributes.position;for(const b of e.sg)for(let i=0;i<4;i++)for(let q=0;q<3;q++)a.array[(b+i)*3+q]=on?this.p0[(b+i)*3+q]:this.p0[b*3+q];for(const b of e.sg)a.addUpdateRange(b*3,12);a.needsUpdate=true;}
}
export function wires(scene,list){if(!list?.length)return;const P=[],N=[],I=[];for(const[a,b]of list){const n=9;for(let i=0;i<=n;i++){const t=i/n,sag=Math.sin(t*Math.PI)*.75,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t-sag,z=a[2]+(b[2]-a[2])*t,k=P.length/3;P.push(x,y-.011,z,x,y+.011,z);N.push(0,0,1,0,0,1);if(i<n)I.push(k,k+1,k+2,k+1,k+3,k+2);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(P.length/3*2).fill(0),2));g.setIndex(I);const m=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({color:0x111111,roughness:.6,side:THREE.DoubleSide}),'plain'));scene.add(m);return m;}
function waterMat(){const m=patch(new THREE.MeshStandardMaterial({color:0x1b2b24,roughness:.06,metalness:0,transparent:true,opacity:.86,depthWrite:false}),'plain',{WATER:1}),o=m.onBeforeCompile;
  m.onBeforeCompile=q=>{o(q);q.fragmentShader=q.fragmentShader.replace('uniform float uIndoor;','uniform float uIndoor;uniform float uTime;').replace('vec3 wN=normalize(','{vec2 w=vWP.xz;float t=uTime*.35;vec2 e=vec2(.07,0.);\n#define WH(p) (vn((p)*1.7+t)*.6+vn((p)*4.3-t*1.4)*.25)\nfloat h0=WH(w);vec3 nw=normalize(vec3((h0-WH(w+e.xy))*.4,1.,(h0-WH(w+e.yx))*.4));normal=normalize((viewMatrix*vec4(nw,0.)).xyz);}\nvec3 wN=normalize(');};return m;}
const plainMesh=(scene,P,I,m)=>{const g=new THREE.BufferGeometry(),n=P.length/3,N=new Float32Array(P.length);for(let i=0;i<n;i++)N[i*3+1]=1;g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));g.setIndex(I);const o=new THREE.Mesh(g,m);o.receiveShadow=true;scene.add(o);return o;};
// The lake is a grid cut to its shore, the creeks are ribbons. Both run a little under the bank, which hides their edge.
export function water(scene,W){
  const m=waterMat(),out=[],L=W.lake,S=6,P=[],I=[],id=new Map(),v=(i,j)=>{const k=i*4096+j;let n=id.get(k);if(n===undefined){id.set(k,n=P.length/3);P.push(L.x+(i-64)*S,L.y,L.z+(j-64)*S);}return n;};
  for(let i=0;i<128;i++)for(let j=0;j<128;j++)if(L.d(L.x+(i-63.5)*S,L.z+(j-63.5)*S)<5){const a=v(i,j),b=v(i+1,j),c=v(i,j+1),d=v(i+1,j+1);I.push(a,c,b,b,c,d);}
  out.push(plainMesh(scene,P,I,m));
  for(const c of W.creeks){const P=[],I=[],n=c.pts.length;for(let i=0;i<n;i++){const a=c.pts[Math.max(0,i-1)],b=c.pts[Math.min(n-1,i+1)],p=c.pts[i],l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,w=c.w[i]/2+.8,nx=-(b[2]-a[2])/l*w,nz=(b[0]-a[0])/l*w;P.push(p[0]-nx,p[1],p[2]-nz,p[0]+nx,p[1],p[2]+nz);if(i<n-1){const k=i*2;I.push(k,k+1,k+2,k+1,k+3,k+2);}}
    out.push(plainMesh(scene,P,I,m));}
  m.side=THREE.DoubleSide;return out;}
// Stone kerbs along the streets, in 120 m tiles so only nearby ones are drawn. Dropped where a drive crosses.
export function kerbs(scene,list,layer){
  const H=.085,W=.15,T=120,tiles=new Map();
  for(const{pts}of list){const n=pts.length,loop=Math.hypot(pts[0][0]-pts[n-1][0],pts[0][2]-pts[n-1][2])<1.6,cr=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],l=Math.hypot(b[0]-a[0],b[2]-a[2])||1,nx=(b[2]-a[2])/l,nz=-(b[0]-a[0])/l,h=p[3]?.018:H;return{p,nx,nz,h};});
    for(let i=0;i<n-1+(loop?1:0);i++){const a=cr[i],b=cr[(i+1)%n],k=Math.floor(a.p[0]/T)+','+Math.floor(a.p[2]/T);let t=tiles.get(k);if(!t)tiles.set(k,t={P:[],N:[],U:[],I:[]});
      // road side, chamfer, top, back
      const S=[[0,-.12,-1,0],[0,.75,-1,0],[.02,1,-.7,.7],[W-.01,1,0,1],[W,-.12,1,0]];
      for(let q=0;q<4;q++){const o=t.P.length/3;for(const[c,e]of[[a,0],[b,1]])for(const r of[S[q],S[q+1]]){const y=r[1]<0?-.12:c.h*r[1],d=q===3?1:q===0?-1:0,u=q===2?1:q===1?.6:0;t.P.push(c.p[0]+c.nx*r[0],c.p[1]+y,c.p[2]+c.nz*r[0]);const l=Math.hypot(d,u)||1,dx=q===1?-.8:d;t.N.push(c.nx*dx/l,u/l,c.nz*dx/l);t.U.push((i+e)*1.25,r[0]+r[1]*.1);}t.I.push(o,o+1,o+2,o+1,o+3,o+2);}}}
  const m=patch(new THREE.MeshStandardMaterial({color:0x9d9a93,roughness:.9,side:THREE.DoubleSide}),'plain'),out=[];
  for(const t of tiles.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(t.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(t.N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(t.U,2));g.setIndex(t.I);g.computeBoundingSphere();const o=new THREE.Mesh(g,m);o.receiveShadow=true;scene.add(o);out.push(o);}
  return{tiles:out,update(c,far=170){for(const o of out){const s=o.geometry.boundingSphere;o.visible=Math.hypot(s.center.x-c.x,s.center.z-c.z)<far+s.radius;}}};}
