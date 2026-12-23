// Trees and undergrowth: one instanced mesh per part, refilled from a grid around the camera.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {LI} from './texlist.js';

const ren=g=>{g=g.clone();const c=g.attributes.color;const n=g.attributes.position.count,a=new Float32Array(n*4);for(let i=0;i<n;i++){a[i*4]=c?c.getX(i):1;a[i*4+1]=c?c.getY(i):0;a[i*4+2]=c?c.getZ(i):0;a[i*4+3]=1;}g.deleteAttribute('color');g.setAttribute('color2',new THREE.BufferAttribute(a,4));if(!g.attributes.uv)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(n*2),2));return g;};
export class Scatter{
  constructor(scene,q){this.scene=scene;this.kinds=[];this.q=q;this.last=[1e9,0,0,0];}
  bark(layer,tint=[1,1,1],mossy=0){return patch(new THREE.MeshStandardMaterial(),'layer',mossy?{MOSSY:mossy.toFixed(2)}:{},{uLayer:{value:LI[layer]??0},uTint:{value:new THREE.Color(...tint)}});}
  leaf(tex,tint=[1,1,1]){return patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,alphaToCoverage:true}),'leaf',{},{tLeaf:{value:tex},uLayer:{value:0},uTint:{value:new THREE.Color(...tint)}});}
  // parts: [{geo,mat,cast,leaf,far}], list: [{x,y,z,s,yaw,tilt}]
  add(parts,list,far,behind=12){
    const n=list.length;if(!n)return;const M=new Float32Array(n*16),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
    list.forEach((t,i)=>{e.set(t.tx||0,t.yaw||0,t.tz||0,'YXZ');m.compose(new THREE.Vector3(t.x,t.y,t.z),q.setFromEuler(e),new THREE.Vector3(t.s,t.s*(t.sy||1),t.s));m.toArray(M,i*16);});
    const cap=Math.min(n,2400);const ms=parts.map(p=>{const g=ren(p.geo),k=new THREE.InstancedMesh(g,p.mat,1);k.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(cap*16),16);k.instanceMatrix.setUsage(THREE.DynamicDrawUsage);k.count=0;k.frustumCulled=false;k.castShadow=p.cast!==false;k.receiveShadow=true;
      if(p.leaf){k.customDepthMaterial=new THREE.MeshDepthMaterial({map:p.leaf,alphaTest:.45,side:THREE.DoubleSide});}
      this.scene.add(k);return k;});
    const K={M,n,ms,far,behind,cap,list,gone:new Uint8Array(n),parts};this.kinds.push(K);return K;
  }
  update(c,fx,fz,fov,force){
    const l=this.last;if(!force&&Math.hypot(c.x-l[0],c.z-l[1])<1.2&&fx*l[2]+fz*l[3]>.9962)return;this.last=[c.x,c.z,fx,fz];const cs=Math.cos(Math.min(3.1,fov*.5+.2));
    for(const K of this.kinds){let j=0;const F2=K.far*K.far;
      for(let i=0;i<K.n&&j<K.cap;i++){if(K.gone[i])continue;const dx=K.M[i*16+12]-c.x,dz=K.M[i*16+14]-c.z,d2=dx*dx+dz*dz;if(d2>F2)continue;if(d2>K.behind*K.behind){const d=Math.sqrt(d2);if((dx*fx+dz*fz)/d<cs-3/d)continue;}
        for(const m of K.ms)m.instanceMatrix.array.set(K.M.subarray(i*16,i*16+16),j*16);j++;}
      for(const m of K.ms){m.count=j;m.visible=j>0;m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.addUpdateRange(0,j*16);m.instanceMatrix.needsUpdate=true;}}
  }
}
