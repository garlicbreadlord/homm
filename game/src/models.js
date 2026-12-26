// Models made in Blender: maple, oak and elm in three levels, a power pole, parked cars, a wild shrub and tufts of tall grass.
// tools/pack_models.mjs packs their shapes, tools/pack_model_tex.py their pictures. The wagon and street clutter: tools/pack_street.*
//   const M=await loadModels();  M.into(fk)        the trees and the plants join the flora kit (flora.js)
//   weeds(town)                                    where tall grass and wild shrubs stand
//   new Stand(W,scene,M)                           poles and parked cars near the player; .update() every frame
import * as THREE from 'three';
import {soon} from './late.js';
import {patch} from './shaders.js';
import {loadBytes,unstep} from './blob.js';
import {LEAVES,UNDER} from './flora.js';
import {carSkins,PAINT} from './wagon.js';
import {Clutter} from './clutter.js';

export async function loadModels(file='models.png'){
  const A=THREE.BufferAttribute,cache={},read=async f=>{const b=await loadBytes(f),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),d=b.subarray(4+n);for(const k in h.parts)h.parts[k].d=d;return h;};
  const h=await read(file);if(file==='models.png'){const h2=await read('street.png');Object.assign(h.parts,h2.parts);Object.assign(h.info,h2.info);const h3=await read('city.png');Object.assign(h.parts,h3.parts);const h4=await read('rides.png');Object.assign(h.parts,h4.parts);h3.info.cars=[...h2.info.cars,...h3.info.cars,...h4.info.cars];const city=h3.info.city;Object.assign(h.info,h3.info,h4.info,{cars:h3.info.cars,city});} // the wagon and the street clutter: tools/pack_street.mjs
  const geo=(k,name='color')=>{if(cache[k])return cache[k];const p=h.parts[k],d=p.d,v=unstep(d.subarray(p.v,p.v+p.n*16),16),D=new DataView(v.buffer),P=new Float32Array(p.n*3),N=new Float32Array(p.n*3),T=new Float32Array(p.n*2),C=new Float32Array(p.n*(name==='color'?3:4)).fill(1),s=C.length/p.n;
    for(let i=0;i<p.n;i++){const o=i*16;for(let a=0;a<3;a++){P[i*3+a]=D.getInt16(o+a*2,true)/32767*p.p;N[i*3+a]=D.getInt8(o+10+a)/127;C[i*s+a]=v[o+13+a]/255;}for(let a=0;a<2;a++)T[i*2+a]=D.getInt16(o+6+a*2,true)/32767*p.u;}
    const g=new THREE.BufferGeometry(),x=unstep(d.subarray(p.x,p.x+p.i*2),2);g.setAttribute('position',new A(P,3));g.setAttribute('normal',new A(N,3));g.setAttribute('uv',new A(T,2));g.setAttribute(name,new A(C,s));g.setIndex(new A(new Uint16Array(x.buffer),1));g.computeBoundingSphere();return cache[k]=g;};
  return{info:h.info,geo,has:k=>!!h.parts[k],into(fk){for(const n of['maple','oak','elm','birch','spruce','pine'])for(const nm of n==='pine'?['pine_tall','pine_bent']:[n]){const t=fk.trees.find(t=>t.name===nm),q=h.info[n];Object.assign(t,{trunk:geo(n+'.trunk.near'),leaves:geo(n+'.leaves.near'),trunkMid:geo(n+'.trunk.mid'),leavesMid:geo(n+'.leaves.mid'),trunkLod:geo(n+'.trunk.far'),leavesLod:geo(n+'.leaves.far'),leafMid:n+'_spray',h:q.h,r:q.r,spread:q.spread});if(!LEAVES.includes(n+'_spray'))LEAVES.push(n+'_spray');}
      const wild={parts:[{geo:geo('shrub.leaves'),leaf:'sprig'},{geo:geo('shrub.stems'),layer:'bark_pine'}],lod:[{geo:geo('shrub.far'),leaf:'sprig'}],h:h.info.shrub.h,r:h.info.shrub.r,snd:'foliage'},tuft=k=>({parts:[{geo:geo(k+'.leaves'),leaf:'weeds'}],h:h.info[k].h,r:h.info[k].r,snd:'foliage'});
      fk.bush=fk.wildshrub=wild;fk.weedsA=tuft('grass_clump');fk.weedsB=tuft('grass_wide');UNDER.wild=['wildshrub'];UNDER.weeds=['weedsA','weedsB'];for(const l of['sprig','weeds'])if(!LEAVES.includes(l))LEAVES.push(l);}};
}

// Tall grass where nobody mows: along kerbless road edges, on the banks of the creek, on empty land, and a little at the foot of walls.
export function weeds(town){
  const out=[];let s=40961;const r=()=>(s=s*16807%2147483647)/2147483647,vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=(a,b)=>{const q=Math.sin(a*127.1+b*311.7)*43758.5453;return q-Math.floor(q);},u=x-i,v=z-j,a=u*u*(3-2*u),b=v*v*(3-2*v);return(f(i,j)*(1-a)+f(i+1,j)*a)*(1-b)+(f(i,j+1)*(1-a)+f(i+1,j+1)*a)*b;};
  const H=town.SIZE/2-3,lot=(x,z,m)=>{for(const l of town.lotsNear(x,z,34)){const c=Math.cos(l.yaw),n=Math.sin(l.yaw),a=x-l.x,b=z-l.z,X=a*c-b*n,Z=a*n+b*c,e=l.e||{x0:-6,x1:6,z0:-6,z1:6};if(X>e.x0-m&&X<e.x1+m&&Z>e.z0-m&&Z<e.z1+m)return l;}return null;};
  const PV=town.town().paved||[],slab=(x,z)=>PV.some(q=>{const c=Math.cos(q.yaw),n=Math.sin(q.yaw),a=x-q.x,b=z-q.z,X=a*c-b*n,Z=a*n+b*c;return X>q.x0-.3&&X<q.x1+.3&&Z>q.z0-.3&&Z<q.z1+.3;});
  const free=(x,z)=>{if(Math.abs(x)>H||Math.abs(z)>H||slab(x,z))return 0;const g=town.groundAt(x,z);return(g.a||0)+(g.s||0)<.08&&(g.r||0)<.5&&town.waterD(x,z)>.25&&(town.roadAt(x,z)?.e??9)>.22;};
  const add=(k,x,z,sz,m=1.2)=>{if(!free(x,z)||lot(x,z,m))return 0;out.push({k,v:r()<.6?0:1,x,z,s:sz,yaw:r()*6.28});return 1;};
  for(const R of town.ROADS){let carry=0;for(let i=1;i<R.pts.length;i++){const[a,b]=R.pts[i-1],[c,d]=R.pts[i],L=Math.hypot(c-a,d-b),dx=(c-a)/L,dz=(d-b)/L;for(let t=carry;t<L;t+=1.35)for(const q of[-1,1]){const x=a+dx*t,z=b+dz*t,p=vn(x*.07+q*9,z*.07);if(p<.42)continue; // in drifts, not in a row
        const o=R.w/2+.35+r()*r()*2.6,X=x-dz*o*q+(r()-.5)*.8,Z=z+dx*o*q+(r()-.5)*.8,near=lot(X,Z,9);if(R.walk){if(r()<.12)add('weeds',X,Z,.24+r()*.14);}else{if(near&&r()<.72)continue;add('weeds',X,Z,(near?.34:.5)+r()*.4*p);} // people mow the strip beside a sidewalk
       if(!near&&p>.66&&r()<.10)add('wild',x-dz*(R.w/2+3.2+r()*4)*q,z+dx*(R.w/2+3.2+r()*4)*q,.6+r()*.6,4);
        if(!near&&r()<.5){const w=R.w/2+3+r()*11;if(!town.areaAt(x-dz*w*q,z+dx*w*q))add('weeds',x-dz*w*q,z+dx*w*q,.5+r()*.5,5);}}carry=0;}}
  for(const w of town.town().water?.creeks||[])for(let i=1;i<w.pts.length;i++){const[a,,b]=w.pts[i-1],[c,,d]=w.pts[i],L=Math.hypot(c-a,d-b)||1,dx=(c-a)/L,dz=(d-b)/L;for(let t=0;t<L;t+=1.1)for(const q of[-1,1])for(let o=1;o<9;o+=.6){const x=a+dx*t-dz*o*q,z=b+dz*t+dx*o*q;if(town.waterD(x,z)<.35)continue;if(vn(x*.13,z*.13+4)>.36){const j=r()*1.9;add('weeds',x-dz*j*q,z+dx*j*q,.55+r()*.5);if(r()<.07)add('wild',x-dz*(j+1)*q,z+dx*(j+1)*q,.6+r()*.5,3);}break;}}
  for(const l of town.LOTS){if(!l.e||r()<.5)continue;const c=Math.cos(l.yaw),n=Math.sin(l.yaw),e=l.e;for(let k=0,m=2+r()*5|0;k<m;k++){const sd=r()<.4,X=sd?(r()<.5?e.x0-.22:e.x1+.22):e.x0+(e.x1-e.x0)*r(),Z=sd?e.z0+(e.z1-e.z0)*r():e.z0-.22;add('weeds',l.x+X*c+Z*n,l.z-X*n+Z*c,.22+r()*.22,-.1);}}
  return out;}

const hash=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s);},M0=new THREE.Matrix4(),V0=new THREE.Vector3(),V1=new THREE.Vector3(1,1,1),Q0=new THREE.Quaternion(),UP=new THREE.Vector3(0,1,0),C0=new THREE.Color();
// Paint of the parked cars, as sRGB of a clean car. The picture of the car holds neutral paint of about a third, hence TONE.
const TONE=1.8;
export class Stand{
  constructor(W,scene,M){this.W=W;this.M=M;this.scene=scene;this.poles=[];this.key='';
    const tex=(f,cs)=>{return soon('models/'+f+'.webp',cs);},AO={key:'modelao',vp:'attribute vec4 color2;varying float vAo;\n',vert:'vAo=color2.r;\n',fp:'varying float vAo;\n',nrm:'gAO=vAo;\n'};
    const mat=n=>patch(new THREE.MeshStandardMaterial({map:tex(n+'_c',1),normalMap:tex(n+'_n'),roughnessMap:tex(n+'_r'),metalnessMap:tex(n+'_r'),roughness:1,metalness:1}),'plain',{},{},AO);
    const mk=(k,m,cap)=>{const i=new THREE.InstancedMesh(M.geo(k,'color2'),m,cap);i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);i.count=0;i.frustumCulled=false;i.castShadow=i.receiveShadow=true;i.layers.mask=7;scene.add(i);return i;};
    this.pole=mk('pole.body',mat('pole'),40);const PV={key:'wagon',vp:AO.vp+'attribute vec3 aTone;varying vec3 vTone;\n',vert:AO.vert+'vTone=aTone;\n',fp:AO.fp+'varying vec3 vTone;\n',nrm:AO.nrm+`diffuseColor.rgb*=mix(vec3(1.),vTone*${TONE.toFixed(2)},texture2D(roughnessMap,vRoughnessMapUv).r);\n`};
    const car=n=>patch(new THREE.MeshStandardMaterial({map:tex(n+'_c',1),normalMap:tex(n+'_n'),roughnessMap:tex(n+'_r'),metalnessMap:tex(n+'_r'),roughness:1,metalness:1}),'plain',{},{},PV),tone=i=>{i.geometry.setAttribute('aTone',i.tone=new THREE.InstancedBufferAttribute(new Float32Array(i.instanceMatrix.count*3),3));i.tone.setUsage(THREE.DynamicDrawUsage);return i;};
    const pane=patch(new THREE.MeshStandardMaterial({color:0x0b1013,roughness:.06,metalness:0,envMapIntensity:1}),'plain',{},{},AO);
    const clear=patch(new THREE.MeshStandardMaterial({color:0x0b1013,roughness:.06,metalness:0,envMapIntensity:1,transparent:true,opacity:.36,depthWrite:false}),'plain',{},{},AO); // a bus shows its seats
    // body: whole and near, low: simple and further off
    this.sets={};for(const k of M.info.cars){const S=this.sets[k]={R:M.info[k].wheelR,mat:car(k+'_far'),c:0,f:0};S.body=tone(mk(k+'.body',car(k),12));S.low=tone(mk(k+'.far',S.mat,24));S.body.layers.mask=S.low.layers.mask=3;S.glass=mk(k+'.glass',k==='bus'?clear:pane,12);if(k==='bus')S.glass.renderOrder=2;S.glass.layers.mask=1;S.glass.castShadow=false;}
    carSkins(W,M,tex,AO);this.clutter=new Clutter(W,scene,M,tex,AO);W.clutter=this.clutter;}
  // The town's parked cars look like the Blender ones until somebody drives or hurts them; the car that is driven keeps the colour.
  // Far off the fleet draws the simple one (see Cars.warm).
  cars(fleet){let i=0;for(const r of fleet.recs)if(this.sets[r.kind]&&!r.wreck){r.bl=r.hue=1;r.tint=r.own?r.color:PAINT[(i++*4+(hash(r.x,r.z)*2|0))%PAINT.length];r.hex=r.tint;}
    fleet.alt={};for(const k in this.sets)fleet.alt[k]={geo:()=>{const g=this.M.geo(k+'.far','color2').clone();g.deleteAttribute('aTone');return g;},mat:this.sets[k].mat};}
  put(m,n){if(m.tone)m.tone.needsUpdate=true;m.count=n;m.visible=n>0;m.instanceMatrix.needsUpdate=true;}
  update(){const W=this.W,dt=Math.min(.05,Math.max(0,W.t-(this.t??W.t)));let n=0,key='';this.t=W.t;
    for(const B of W.buildings){if(!B.isProp||B.rec?.p?.src?.k!=='pole'||!B.ready)continue;const bad=B.dead&&B.dead.some(v=>v);if(bad){if(B.mdl){B.mdl=0;for(const b of B.blocks)if(b)W.prims.show(b,1);}continue;}
      if(!B.mdl){B.mdl=1;for(const b of B.blocks)if(b)W.prims.show(b,0);}if(n<40){this.poles[n++]=B;key+=B.key;}}
    if(key!==this.key){this.key=key;for(let i=0;i<n;i++){const B=this.poles[i];M0.compose(V0.set(B.x,B.y,B.z),B.q,V1.set(1,(B.rec.p.src.h||8.4)/this.M.info.pole.h,1));this.pole.setMatrixAt(i,M0);}this.put(this.pole,n);W.prims.fresh=1;}
    const cam=W.cam.position,Z=this.sets;for(const k in Z)Z[k].c=Z[k].f=0;for(const v of W.cars){if(!v.wagon)continue;v.tick(dt);if(v===W.drive||v.hp<299||v.wreck||v.on||v.bent||v.ajar||v.near&&Math.abs(v.fs||0)>.3){if(v.rec.bl)W.prims.fresh=1;v.rec.bl=0;continue;}if(!v.rec.bl){v.rec.bl=1;W.prims.fresh=1;}if(!v.group.visible)continue;const S=Z[v.kind],dx=v.group.position.x-cam.x,dz=v.group.position.z-cam.z,near=dx*dx+dz*dz<(v.rec.blN?729:576)*(W.q.thin?.8:1)&&S.c<(W.q.thin?5:12);if(!near&&S.f>=24)continue;v.rec.blN=near;v.group.visible=false;
      M0.compose(V0.set(0,v.wheels[0].position.y-S.R,0).applyQuaternion(v.group.quaternion).add(v.group.position),v.group.quaternion,V1.set(1,1,1));C0.set(v.rec.tint);if(near){S.body.setMatrixAt(S.c,M0);C0.toArray(S.body.tone.array,S.c*3);S.glass.setMatrixAt(S.c++,M0);}else{S.low.setMatrixAt(S.f,M0);C0.toArray(S.low.tone.array,S.f++*3);}}
    for(const k in Z){const S=Z[k];if(S.c||S.body.count){this.put(S.body,S.c);this.put(S.glass,S.c);}if(S.f||S.low.count)this.put(S.low,S.f);}this.clutter.update();}
}
