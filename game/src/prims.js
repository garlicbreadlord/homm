// Instanced renderer for pieces. Every wall panel, plank, chair leg and lamp in town lives in one
// of six instanced meshes, so a whole street costs a handful of draw calls. Pieces are kept in
// master arrays; the visible ones are compacted into the GPU buffers when the view changes.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {LI} from './texlist.js';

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
const DOMAIN={box:'',panel:''};
const F=32; // floats per instance: matrix 16, aO 4, aT 4, aI 4, aL 4
const E=new THREE.Euler(),Q=new THREE.Quaternion(),P0=new THREE.Vector3(),S0=new THREE.Vector3(),M0=new THREE.Matrix4(),C0=new THREE.Color();
const cc={};const lin=h=>cc[h]||(cc[h]=(C0.set(h||'#ffffff'),[C0.r,C0.g,C0.b]));

export class Prims{
  constructor(scene,maxVisible=16000,low=false){
    const LO={box:SHAPES.panel,cyl:()=>from(new THREE.CylinderGeometry(.5,.5,1,10,1)),cone:()=>from(new THREE.CylinderGeometry(.3,.5,1,10,1)),sph:()=>from(new THREE.SphereGeometry(.5,9,6))};
    this.scene=scene;this.sets={};this.groups=[];
    for(const k in SHAPES){const glass=k==='glass',round=/cyl|cone|sph/.test(k);
      const mat=patch(new THREE.MeshStandardMaterial(glass?{transparent:true,opacity:.16,depthWrite:false,color:0xffffff}:{color:0xffffff}),'prim',{...(round?{PRIM_ROUND:1}:{}),...(glass?{IS_GLASS:1}:{}),NSCALE:'1.0'});
      const cap=k==='panel'?maxVisible:k==='box'?maxVisible:maxVisible>>2, g=(low&&LO[k]||SHAPES[k])(),m=new THREE.InstancedMesh(g,mat,1);
      m.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(cap*16),16);m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const at={};for(const n of['aO','aT','aI','aL']){at[n]=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4);at[n].setUsage(THREE.DynamicDrawUsage);g.setAttribute(n,at[n]);}
      m.frustumCulled=false;m.count=0;m.castShadow=!glass;m.receiveShadow=!glass;if(glass)m.renderOrder=5;scene.add(m);
      this.sets[k]={m,at,cap,data:new Float32Array(1024*F),n:0,free:[],slot:new Int32Array(1024).fill(-1),vis:new Uint8Array(1024),own:[],dirty:new Set(),full:true};}
  }
  shapeOf(p){return p.g?'glass':p.k==='box'||!p.k?((p.b??.008)<=.0005?'panel':'box'):p.k;}
  // xf: Matrix4 of the building; returns a handle {k,i}
  add(p,xf,grp){
    const k=this.shapeOf(p),s=this.sets[k];let i=s.free.pop();if(i===undefined){i=s.n++;if(i*F>=s.data.length){const d=new Float32Array(s.data.length*2);d.set(s.data);s.data=d;const a=new Int32Array(s.slot.length*2).fill(-1);a.set(s.slot);s.slot=a;const v=new Uint8Array(s.vis.length*2);v.set(s.vis);s.vis=v;}}
    const d=s.data,o=i*F;E.set(...(p.r||[0,0,0]),'YXZ');Q.setFromEuler(E);M0.compose(P0.set(...p.p),Q,S0.set(...p.s));if(xf)M0.premultiply(xf);M0.toArray(d,o);
    const t=lin(p.c),it=p.mi?lin(p.ci):t;let h=0;if(p.grp)for(const ch of p.grp)h=(h*31+ch.charCodeAt(0))%997;
    d.set([p.p[0]+(p.uo?.[0]||0),p.p[1]+(p.uo?.[1]||0),p.p[2]+(p.uo?.[2]||0),k==='panel'?0:Math.max(.001,p.b??.008)],o+16);
    d.set([t[0],t[1],t[2],p.e||0],o+20);d.set([it[0],it[1],it[2],p.mi?LI[p.mi]??-1:-1],o+24);d.set([LI[p.m]??LI.plastic,p.in??0,0,0],o+28);
    s.vis[i]=1;s.own[i]=grp;s.slot[i]=-1;s.full=true;if(grp){(grp.h[k]||(grp.h[k]=[])).push(i);}return{k,i};
  }
  group(info){const g={vis:0,h:{},...info};this.groups.push(g);return g;}
  remove(h){const s=this.sets[h.k];s.vis[h.i]=0;const g=s.own[h.i];if(g){const a=g.h[h.k],j=a.indexOf(h.i);if(j>=0)a.splice(j,1);}s.own[h.i]=null;s.free.push(h.i);s.full=true;}
  hide(h,v){this.sets[h.k].vis[h.i]=v?0:1;this.sets[h.k].full=true;}
  regroup(h,grp){const s=this.sets[h.k],g=s.own[h.i];if(g===grp)return;if(g){const a=g.h[h.k],j=a.indexOf(h.i);if(j>=0)a.splice(j,1);}s.own[h.i]=grp;if(grp)(grp.h[h.k]||(grp.h[h.k]=[])).push(h.i);s.full=true;}
  setMatrix(h,m){const s=this.sets[h.k];m.toArray(s.data,h.i*F);s.dirty.add(h.i);}
  getMatrix(h,m){return m.fromArray(this.sets[h.k].data,h.i*F);}
  setEmissive(h,e){const s=this.sets[h.k];s.data[h.i*F+23]=e;s.dirty.add(h.i);}
  setBroken(h){const s=this.sets[h.k];s.data[h.i*F+30]=1;s.dirty.add(h.i);}
  touchAll(){for(const k in this.sets)this.sets[k].full=true;}
  // Copy the visible instances into the GPU arrays. Whole rebuild only when the visible set changed.
  flush(){
    for(const k in this.sets){const s=this.sets[k],{m,at}=s,A=m.instanceMatrix.array,O=at.aO.array,T=at.aT.array,I=at.aI.array,L=at.aL.array,d=s.data;
      const put=(i,j)=>{const o=i*F,a=j*16,b=j*4;for(let q=0;q<16;q++)A[a+q]=d[o+q];for(let q=0;q<4;q++){O[b+q]=d[o+16+q];T[b+q]=d[o+20+q];I[b+q]=d[o+24+q];L[b+q]=d[o+28+q];}};
      if(s.full){let j=0;s.slot.fill(-1);
        for(const g of this.groups)if(g.vis){const a=g.h[k];if(a)for(let q=0;q<a.length&&j<s.cap;q++){const i=a[q];if(s.vis[i]){put(i,j);s.slot[i]=j++;}}}
        m.count=j;m.visible=j>0;for(const t of[m.instanceMatrix,at.aO,at.aT,at.aI,at.aL]){t.addUpdateRange(0,j*t.itemSize);t.needsUpdate=true;}s.full=false;s.dirty.clear();
      }else if(s.dirty.size){const big=s.dirty.size>300;
        for(const i of s.dirty){const j=s.slot[i];if(j<0)continue;put(i,j);if(!big)for(const t of[m.instanceMatrix,at.aT,at.aL])t.addUpdateRange(j*t.itemSize,t.itemSize);}
        if(big)for(const t of[m.instanceMatrix,at.aT,at.aL])t.addUpdateRange(0,m.count*t.itemSize);
        for(const t of[m.instanceMatrix,at.aT,at.aL])t.needsUpdate=true;s.dirty.clear();}
    }
  }
}
