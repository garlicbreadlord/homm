// The sniper rifle made in Blender (tools/pack_sniper.py packs it). loadSniper() once, then make() gives the weapon that viewmodel.js moves.
import * as THREE from 'three';
import {icon} from './weapons.js';
import {loadBytes,unstep} from './blob.js';
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p;
export async function loadSniper(){
  const b=await loadBytes('sniper.png'),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),d=b.subarray(4+n),A=THREE.BufferAttribute;let tris=0;const geo={};
  for(const k in h.parts){const p=h.parts[k],v=unstep(d.subarray(p.v,p.v+p.n*14),14),D=new DataView(v.buffer),P=new Float32Array(p.n*3),N=new Float32Array(p.n*3),T=new Float32Array(p.n*2),C=new Float32Array(p.n*3);
    for(let i=0;i<p.n;i++){const o=i*14,a=.45+.55*v[o+13]/255;for(let j=0;j<3;j++){P[i*3+j]=D.getInt16(o+j*2,true)/32767*p.p;N[i*3+j]=D.getInt8(o+10+j)/127;C[i*3+j]=a;}for(let j=0;j<2;j++)T[i*2+j]=D.getInt16(o+6+j*2,true)/32767;}
    const g=geo[k]=new THREE.BufferGeometry(),x=unstep(d.subarray(p.x,p.x+p.i*2),2);g.setAttribute('position',new A(P,3));g.setAttribute('normal',new A(N,3));g.setAttribute('uv',new A(T,2));g.setAttribute('color',new A(C,3));g.setIndex(new A(new Uint16Array(x.buffer),1));g.computeBoundingSphere();tris+=p.i/3;}
  let mat=null;const tex=(f,cs)=>{const t=new THREE.TextureLoader().load(url('models/sniper_'+f+'.webp'));t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t;};
  {const r=tex('r');mat=new THREE.MeshStandardMaterial({map:tex('c',1),normalMap:tex('n'),roughnessMap:r,metalnessMap:r,roughness:1,metalness:.85,vertexColors:true});mat.name='sniper';}
  return()=>{const group=new THREE.Group(),parts={};group.name='sniper';for(const k in geo){const m=new THREE.Mesh(geo[k],mat),g=new THREE.Group(),o=h.origin[k];m.name=k;g.name=k;if(o)g.position.set(...o);g.userData.rest=g.position.clone();g.add(m);group.add(g);if(k!=='body')parts[k==='magazine'?'mag':k]=g;}
    return{kind:'sniper',icon:()=>icon('sniper'),group,parts,muzzle:h.muzzle,eject:h.eject,support:h.support,aim:h.aim,scopeEye:h.scopeEye,twoHanded:true,stats:()=>({total:tris})};};
}
