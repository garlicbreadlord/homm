// The planes, trains and metro cars made in code by tools/craft (packed by OUT=craft.bin tools/pack_city.mjs). Front is -z.
//   await loadCraft()          before the first of the others; false when the file is missing
//   info(kind)                 size, and for rail cars base (bogies at z = +-base), wb (axles +-wb/2 from there), R, floor, seat, doors, leaf
//   geo(kind, part)            part: none = the body, glass, axle, door, prop, missile...; far: the light version, which wears the same picture
//   skin(kind, hex, lamp)      its material. Neutral paint takes the colour hex. lamp {w, y0, y1, k}: what lies inside that box of the model
//                              (half width w, from y0 to y1) is lit by the car's own lamps, with z0, z1 only what looks inwards there, day: also by day; returned.userData.lamp.value.w is their strength k
//   glass(opacity)
// Pictures are fetched when the first car of a kind is made, so a map without trains never loads them.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {loadModels} from './models.js';
import {soon} from './late.js';
let M=null;const T={},S={},GL={};
export const HUE={loco:'#8f1d1a',coach:'#2f6ea8',boxcar:'#8e3a22',tanker:'#17181a',metro:'#c8362b',plane:'#b3201c',jet:'#6f7a83',airliner:'#1f4f6b',blimp:'#c9ccd0'};
export async function loadCraft(){if(M)return true;try{M=await loadModels('craft.png');}catch(e){console.warn('craft',e);}return!!M;}
export const DOWN={value:0}; // 1: down in the metro. No sun there: what lights a car inside is its own lamps
export const has=k=>!!M?.has('s.'+k),info=k=>M?.info.city[k],geo=(k,part)=>M.geo('s.'+k+(part==='far'?'_far':part?'.'+part:''),'color2');
const tex=(f,cs)=>T[f]||=soon('models/'+f+'.webp',cs);
// Aircraft are made at the start but seldom seen: until wake(kind) their skin wears one grey dot instead of its pictures
const dot=(cs,r,g,b)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,255]),1,1);t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.needsUpdate=true;return t;};let DOT=null;const AWAKE={},WAIT={};
export function wake(k){if(AWAKE[k])return;AWAKE[k]=1;for(const m of WAIT[k]||[])dress(m,k);delete WAIT[k];}
const dress=(m,k)=>{m.map=tex(k+'_c',1);m.normalMap=tex(k+'_n');m.roughnessMap=m.metalnessMap=tex(k+'_r');};
// lazy: 0 pictures at once, 1 only after wake(k), 2 the same for instances that bring their colour along as aTone
export function skin(k,hex=HUE[k]||'#ffffff',lamp=null,lazy=0){
  const id=k+hex+(lamp?JSON.stringify(lamp):'')+(lazy===2?'far':'');if(!lazy)wake(k);if(S[id])return S[id];const u={value:new THREE.Vector4(lamp?.w||0,lamp?.y0||0,lamp?.y1||0,lamp?.k||0)},u2={value:new THREE.Vector3(lamp?.z0||0,lamp?.z1||0,lamp?.day||0)};
  const m=S[id]=patch(new THREE.MeshStandardMaterial({...(AWAKE[k]?{map:tex(k+'_c',1),normalMap:tex(k+'_n'),roughnessMap:tex(k+'_r'),metalnessMap:tex(k+'_r')}:{map:(DOT||=[dot(1,150,150,150),dot(0,128,128,255),dot(0,0,160,0)])[0],normalMap:DOT[1],roughnessMap:DOT[2],metalnessMap:DOT[2]}),roughness:1,metalness:1}),'plain',{},{uTone:{value:new THREE.Color(hex)},uLamp:u,uLampZ:u2,uDown:DOWN},
    {key:lazy===2?'craftfar':'craft',vp:'attribute vec4 color2;varying float vAo;varying vec3 vLp;varying float vLi;uniform vec4 uLamp;uniform vec3 uLampZ;\n'+(lazy===2?'attribute vec3 aTone;varying vec3 vTone;\n':''),vert:'vAo=color2.r;vLp=position;vLi=uLampZ.x<uLampZ.y?step(uLampZ.x,position.z)*step(position.z,uLampZ.y)*step(0.,dot(normal,vec3(0.,(uLamp.y+uLamp.z)*.5,(uLampZ.x+uLampZ.y)*.5)-position)):1.;\n'+(lazy===2?'vTone=aTone;\n':''),fp:'varying float vAo;varying vec3 vLp;varying float vLi;uniform vec4 uLamp;uniform vec3 uLampZ;uniform float uDown;\n'+(lazy===2?'varying vec3 vTone;\n#define uTone vTone\n':'uniform vec3 uTone;\n'),
      nrm:'gAO=vAo;\ndiffuseColor.rgb*=mix(vec3(1.),uTone*1.8,texture2D(roughnessMap,vRoughnessMapUv).r);\nif(uLamp.w>0.&&abs(vLp.x)<uLamp.x&&vLp.y>uLamp.y&&vLp.y<uLamp.z)gGlow=diffuseColor.rgb*uLamp.w*step(.5,vLi)*(.35+.65*vAo)*(.6+.4*(vLp.y-uLamp.y)/(uLamp.z-uLamp.y));\n#if NUM_SPOT_LIGHTS==0\nif(uDown>.5&&uLamp.w>0.&&abs(vLp.x)<uLamp.x&&vLp.y>uLamp.y&&vLp.y<uLamp.z)totalEmissiveRadiance+=diffuseColor.rgb*uLamp.w*(.35+.65*vAo)*(.6+.4*(vLp.y-uLamp.y)/(uLamp.z-uLamp.y));\nelse if(uLampZ.z>0.&&vLi>.5&&abs(vLp.x)<uLamp.x&&vLp.y>uLamp.y&&vLp.y<uLamp.z)totalEmissiveRadiance+=diffuseColor.rgb*uLampZ.z*(.35+.65*vAo);\n#endif\n',fin:'if(uDown>.5&&uLamp.w>0.&&abs(vLp.x)<uLamp.x&&vLp.y>uLamp.y&&vLp.y<uLamp.z)reflectedLight.directDiffuse*=.12;'});
  m.userData.keep=1;m.userData.lamp=u;if(!AWAKE[k])(WAIT[k]||=[]).push(m);return m;}
export function glass(o=.42){return GL[o]||=(()=>{const m=patch(new THREE.MeshStandardMaterial({color:0x0b1013,roughness:.06,metalness:0,transparent:true,opacity:o,depthWrite:false}),'plain',{},{},{key:'craftglass'});m.userData.keep=1;return m;})();}
