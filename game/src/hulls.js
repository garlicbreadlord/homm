// The planes, trains and metro cars made in code by tools/craft (packed by OUT=craft.bin tools/pack_city.mjs). Front is -z.
//   await loadCraft()          before the first of the others; false when the file is missing
//   info(kind)                 size, and for rail cars base (bogies at z = +-base), wb (axles +-wb/2 from there), R, floor, seat, doors, leaf
//   geo(kind, part)            part: none = the body, glass, axle, door, prop, missile...; far: the light version, which wears the same picture
//   skin(kind, hex, lamp)      its material. Neutral paint takes the colour hex. lamp {w, y0, y1, k}: what lies inside that box of the model
//                              (half width w, from y0 to y1) is lit by the car's own lamps; returned.userData.lamp.value.w is their strength k
//   glass(opacity)
// Pictures are fetched when the first car of a kind is made, so a map without trains never loads them.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {loadModels} from './models.js';
import {soon} from './late.js';
let M=null;const T={},S={},GL={};
export const HUE={loco:'#8f1d1a',coach:'#2f6ea8',boxcar:'#8e3a22',tanker:'#17181a',metro:'#c8362b',plane:'#b3201c',jet:'#6f7a83',airliner:'#1f4f6b',blimp:'#c9ccd0'};
export async function loadCraft(){if(M)return true;try{M=await loadModels('craft.png');}catch(e){console.warn('craft',e);}return!!M;}
export const has=k=>!!M?.has('s.'+k),info=k=>M?.info.city[k],geo=(k,part)=>M.geo('s.'+k+(part==='far'?'_far':part?'.'+part:''),'color2');
const tex=(f,cs)=>T[f]||=soon('models/'+f+'.webp',cs);
export function skin(k,hex=HUE[k]||'#ffffff',lamp=null){
  const id=k+hex+(lamp?JSON.stringify(lamp):'');if(S[id])return S[id];const u={value:new THREE.Vector4(lamp?.w||0,lamp?.y0||0,lamp?.y1||0,lamp?.k||0)};
  const m=S[id]=patch(new THREE.MeshStandardMaterial({map:tex(k+'_c',1),normalMap:tex(k+'_n'),roughnessMap:tex(k+'_r'),metalnessMap:tex(k+'_r'),roughness:1,metalness:1}),'plain',{},{uTone:{value:new THREE.Color(hex)},uLamp:u},
    {key:'craft',vp:'attribute vec4 color2;varying float vAo;varying vec3 vLp;\n',vert:'vAo=color2.r;vLp=position;\n',fp:'varying float vAo;varying vec3 vLp;uniform vec3 uTone;uniform vec4 uLamp;\n',
      nrm:'gAO=vAo;\ndiffuseColor.rgb*=mix(vec3(1.),uTone*1.8,texture2D(roughnessMap,vRoughnessMapUv).r);\nif(uLamp.w>0.&&abs(vLp.x)<uLamp.x&&vLp.y>uLamp.y&&vLp.y<uLamp.z)gGlow=diffuseColor.rgb*uLamp.w*(.35+.65*vAo)*(.6+.4*(vLp.y-uLamp.y)/(uLamp.z-uLamp.y));\n#if NUM_SPOT_LIGHTS==0\nif(uSunC.g<=0.&&uLamp.w>0.&&abs(vLp.x)<uLamp.x&&vLp.y>uLamp.y&&vLp.y<uLamp.z)totalEmissiveRadiance+=diffuseColor.rgb*uLamp.w*(.35+.65*vAo)*(.6+.4*(vLp.y-uLamp.y)/(uLamp.z-uLamp.y));\n#endif\n'});
  m.userData.keep=1;m.userData.lamp=u;return m;}
export function glass(o=.42){return GL[o]||=(()=>{const m=patch(new THREE.MeshStandardMaterial({color:0x0b1013,roughness:.06,metalness:0,transparent:true,opacity:o,depthWrite:false}),'plain',{},{},{key:'craftglass'});m.userData.keep=1;return m;})();}
