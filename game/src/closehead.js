// The detailed head for the one or two people right before the player, over the crowd's body (body.js), which then leaves its own
// head out. One mesh: kind 0 skin, 1 and 2 the eyeballs, 3 hair, 4 lashes, 5 brows, 6 the wet line of the lids, 7 metal. It is
// loaded when somebody who has one comes near. tools/people/close.py packs them; without that nobody has one.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {loadBytes,unstep} from './blob.js';
import {HairSim,guides} from './hair.js';
import {picture} from './late.js';
import {FRIENDS,ERA,ROW,TW,HEAD,GLOB,LIT,FIN,PORES,HAT,carried,covered} from './figure.js';
const V3=THREE.Vector3,MOST={near:3.4,most:2,keep:4},LOTS={near:5.6,most:4,keep:6};let hairPic=null; // on Ultra more faces at once, and from further off
const VPC=`attribute vec3 aB;attribute vec3 aJ;attribute vec3 aT;attribute vec3 aC;attribute float aK;attribute vec4 aG;uniform vec3 uG[288];uniform vec4 uLid;uniform vec3 uE1;uniform vec3 uE2;
varying vec2 vT;varying vec3 vR;varying vec3 vS;varying vec3 vC;flat varying float vK;varying vec3 vE;
`;
const VERTC=`{vec3 q=position+aB*uLid.x+aJ*uLid.w,n_=normal;vE=vec3(0.);if(aK>.5&&aK<2.5){vec3 c=aK<1.5?uE1:uE2;q-=c;vE=q;float a=uLid.y,b=uLid.z;mat3 m=mat3(cos(a),0.,sin(a),0.,1.,0.,-sin(a),0.,cos(a))*mat3(1.,0.,0.,0.,cos(b),-sin(b),0.,sin(b),cos(b));q=m*q;n_=m*n_;vE=q;q+=c;}
 if(aK>2.5&&aK<3.5){float f=aG.w/50.;int i=int(min(floor(f),4.));f-=float(i);int a=int(aG.x+.5)*6+i,b=int(aG.y+.5)*6+i;q+=mix(mix(uG[a],uG[a+1],f),mix(uG[b],uG[b+1],f),aG.z/255.);vE=normalize(normalMatrix*(q-vec3(0.,uE1.y+.02,uE1.z+.095)));} // the hair goes with its guides (hair.js); vE: straight out of the skull
 transformed=q;vNormal=normalize(normalMatrix*n_);vT=uv;vR=position;vS=normalMatrix*aT;vC=aC;vK=aK;}
`;
const FPC='uniform sampler2D hC;uniform sampler2D hN;uniform sampler2D hM;uniform sampler2D hH;uniform sampler2D hE;uniform vec3 uHair;uniform vec3 uBrow;uniform vec3 uNeck;uniform vec4 uLid;uniform float uIns;varying vec2 vT;varying vec3 vR;varying vec3 vS;varying vec3 vC;flat varying float vK;varying vec3 vE;uniform vec2 uHat;\n'+HAT+GLOB+PORES;
// the sky is not mirrored inside a mouth (mo: teeth, gums, tongue and lining, by their place in the picture) and little in deep folds
const NRMC=`{gIn=step(.004+.99*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),uIns);float k=floor(vK+.5),dist=length(vViewPosition),bump=0.,r1=.5;vec3 c=vec3(.5),V=normalize(vViewPosition);
 if(k<.5){if(uHat.x>.5&&hat(vR-vec3(0.,.022,0.),uHat.y))discard;vec3 m=texture2D(hM,vT).rgb,nt=texture2D(hN,vT).xyz*2.-1.;c=texture2D(hC,vT).rgb*vec3(.93,.90,.86);c*=mix(1.,.82,smoothstep(.14,.42,dot(c,vec3(.3,.6,.1))));float nk=smoothstep(1.565,1.503,vR.y)*smoothstep(-.095,-.06,vR.z);c=mix(c,uNeck*clamp(mix(1.,dot(c,vec3(.3,.6,.1))/dot(uNeck,vec3(.3,.6,.1)),.35*smoothstep(1.505,1.54,vR.y)),.8,1.12),nk);m=mix(m,vec3(1.,.55,.1),nk);nt=mix(nt,vec3(0.,0.,1.),nk*.7);gAO=m.r;gSk=1.;gSkT=m.b;gSoft=1.;float mo=max(step(.934,vT.y)*step(.45,vT.x)*step(vT.x,.552),step(.838,vT.x)*step(vT.y,.262));gSpec=mix(mix(.25,1.,smoothstep(.15,.75,m.r)),.06,mo);m.g=mix(m.g,max(m.g,.42),mo);c=mix(c,texture2D(hC,vT).rgb*vec3(1.1,1.,.88),mo);gNs=normal;vec2 po=pores(vR,dist,bump);bump*=.5;r1=clamp(m.g+po.x*.10-po.y*.04,.2,.95);normal=normalize(tbnOf(-vViewPosition,normal,vT)*nt);gNs=normalize(mix(gNs,normal,.35));
  if(m.g>.80){gHr=1.;gSk=gSkT=0.;c*=1.35;gSn=.22;vec3 dn=(viewMatrix*vec4(0.,-1.,0.,0.)).xyz;gHt=normalize(dn-gNs*dot(dn,gNs)+vec3(.001));}} // the painted scalp shines like hair, not like skin: its grey film was brighter than its colour

 else if(k<2.5){vec3 e=vE/.01558;float lid=smoothstep(.62,.12,e.y+uLid.x*1.1)*smoothstep(-.75,-.30,e.y)*smoothstep(1.05,.55,abs(e.x)),sh=mix(.34,1.,lid);c=texture2D(hE,vT).rgb*sh*1.15;r1=.05;gAO=mix(.5,1.,lid);
  vec3 r=reflect(-V,normal);vec2 w=(r.xy-vec2(-.42,.50))/vec2(.17,.20);gWet=(smoothstep(1.2,.85,max(abs(w.x),abs(w.y)))*.30+smoothstep(.16,.05,length(r.xy-vec2(.40,-.42)))*.03)*step(0.,r.z)*lid;}
 else if(k<3.5){if(uHat.x>.5&&hat(vR,uHat.y))discard;vec4 h=texture2D(hH,vT);{ // the locks in the picture all run together in a point, which looks wet: fine single hairs of every length fill what is between them, and thin out the lock itself near its tip
   float x_=vT.x*210.,fw=fwidth(x_),i_=floor(x_),r_=fract(sin(i_*12.9898+vC.z*61.)*43758.5453),q_=fract(r_*57.31),up_=vT.y+.05*sin(vT.x*90.),on=smoothstep(1.1,.45,fw),L_=.06+.80*q_*q_,w_=mix(.30,.95,smoothstep(L_,L_+.45,up_)),s_=step(.34,r_)*step(L_,up_)*smoothstep(w_+fw*.6,w_-fw*.6,abs(fract(x_)-.5)*2.);
   h.a=mix(h.a,max(h.a*mix(1.,step(.30,fract(r_*91.7)),smoothstep(.55,.2,up_)),s_*.95),on);h.r=mix(h.r,mix(.38,.80,q_),on*.45);}diffuseColor.a=clamp((h.a-.30)/max(fwidth(h.a),.02)+.5,0.,1.);if(diffuseColor.a<.1)discard;c=uHair*.60*mix(.62,1.38,vC.y)*mix(.8,1.18,vC.z)*(.35+1.1*h.r);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.72);gHr=1.;gSoft=1.;gAO=mix(.6,1.15,vC.x);gSn=.22;r1=.95;normal=normalize(vNormal);if(dot(normal,V)<0.)normal=normalize(normal-V*dot(normal,V)*1.1);normal=normalize(mix(normalize(vE),normal,.4));nonPerturbedNormal=normalize(normalize(vE)+mat3(viewMatrix)*uSunD*.45);gHt=normalize(normalize(vS)+normal*(vC.y-.5)*.16);}
 else if(k<5.5){c=k<4.5?vec3(.0035,.0022,.0015):uBrow*mix(.85,1.6,vC.y);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,.62);gHr=1.;gSoft=1.;gAO=vC.x;r1=.95;normal=normalize(vNormal);gHt=normalize(vS);}
 else if(k<6.5){c=vec3(.22,.11,.09);r1=.10;}
 else{c=vec3(.58,.60,.63);r1=.18;gMetal=1.;}
 diffuseColor.rgb=c;gRough=r1;
 if(bump!=0.){vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float bx=dFdx(bump),by=dFdy(bump);vec3 R1=cross(dpy,normal),R2=cross(normal,dpx);float det=dot(dpx,R1);normal=normalize(abs(det)*normal-sign(det)*(bx*R1+by*R2));}
}
`;
const breath=()=>new Promise(r=>requestAnimationFrame(()=>r()));
async function load(n){const d=await loadBytes(`close_${n}.png`),l=new DataView(d.buffer,d.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(d.subarray(4,4+l))),b=d.subarray(4+l),v=unstep(b.subarray(0,h.n*h.s),h.s),D=new DataView(v.buffer),N=h.n,o=h.o,q=h.q;
  const P=new Float32Array(N*3),B=new Float32Array(N*3),J=new Float32Array(N*3),T=new Uint16Array(N*2),n8=new Int8Array(N*3),t8=new Int8Array(N*3),C=new Uint8Array(N*3),K=new Uint8Array(N),W=new Uint8Array(N*4);
  for(let i=0;i<N;i++){const a=i*h.s;for(let k=0;k<3;k++){P[i*3+k]=D.getInt16(a+k*2,true)/q+o[k];B[i*3+k]=D.getInt16(a+10+k*2,true)/q;J[i*3+k]=D.getInt16(a+16+k*2,true)/q;n8[i*3+k]=D.getInt8(a+22+k);t8[i*3+k]=D.getInt8(a+25+k);C[i*3+k]=v[a+28+k];}T[i*2]=D.getUint16(a+6,true);T[i*2+1]=D.getUint16(a+8,true);K[i]=v[a+31];if(h.s>32)for(let k=0;k<4;k++)W[i*4+k]=v[a+32+k];}
  const g=new THREE.BufferGeometry(),at=(n_,a,s,z=false)=>g.setAttribute(n_,new THREE.BufferAttribute(a,s,z));at('position',P,3);at('normal',n8,3,true);at('uv',T,2,true);at('aB',B,3);at('aJ',J,3);at('aT',t8,3,true);at('aC',C,3,true);at('aK',K,1);at('aG',W,4);g.setIndex(new THREE.BufferAttribute(new Uint16Array(unstep(b.subarray(h.n*h.s,h.n*h.s+h.i*2),2).buffer),1));
  const t=(f,cs)=>picture(`models/${f}.webp`).then(x=>{x.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;x.anisotropy=8;return{value:x};}),[hC,hN,hM,hH,hE]=await Promise.all([t(`close_${n}_c`,1),t(`close_${n}_n`),t(`close_${n}_m`),hairPic||(hairPic=t('close_hair')),t(`close_${n}_e`,1)]);
  return{g,hair:h.hair,brow:h.brow,eyes:h.eyes,neck:h.neck,move:h.move?guides({...h.move,rest:new Float32Array(h.move.rest)}):null,uni:{hC,hN,hM,hH,hE}};}

export class CloseHeads{
  constructor(W,scene,crowd){this.W=W;this.scene=scene;this.crowd=crowd;this.kinds=new Map();this.on=!W.q?.low;this.used=[];this.much=MOST;}
  // One head's pictures take about 60 MB on the graphics card, so only the last few seen (much.keep) stay there
  tidy(){const old=[...this.kinds.values()].filter(k=>k.ok).sort((a,b)=>b.t-a.t).slice(this.much.keep);for(const k of old){if(this.used.some(u=>u[1]===k))continue;for(const m of k.all){this.scene.remove(m);m.material.dispose();}k.L.g.dispose();for(const[n,u]of Object.entries(k.L.uni))if(n!=='hH')u.value.dispose();this.kinds.delete(k.n);}}
  // the head of friend n, ready to be shown, or null while it is on its way
  kind(n){let k=this.kinds.get(n);if(k)k.t=performance.now();else{k={n,free:[],all:[],t:performance.now()};this.kinds.set(n,k);load(n).then(async L=>{k.L=L;const m=this.make(k);k.free.push(m);const R=this.W.R;if(R?.compileAsync){for(const u of Object.values(L.uni)){await breath();R.initTexture(u.value);}await breath();await R.compileAsync(m,this.W.cam,this.scene).catch(()=>{});if(R.properties?.get(m.material).currentProgram?.diagnostics?.runnable===false)throw new Error('cannot be drawn here');}k.ok=1;this.tidy();}).catch(e=>{console.warn('close head',n,e.message);k.bad=1;});}return k.ok?k:null;}
  make(k){const L=k.L,u={...L.uni,uLid:{value:new THREE.Vector4()},uIns:{value:0},uHat:{value:new THREE.Vector2()},uE1:{value:new V3(...L.eyes[0])},uE2:{value:new V3(...L.eyes[1])},uNeck:{value:new V3(...L.neck)},uHair:{value:new THREE.Color(L.hair)},uBrow:{value:new THREE.Color(L.brow)},uG:{value:new Float32Array(864)}};
    const mat=patch(new THREE.MeshStandardMaterial({roughness:.6,metalness:0,side:THREE.DoubleSide,alphaToCoverage:true}),'plain',{PEOPLE:1,CLOSE:1},u,{key:'closehead',vp:VPC,vert:VERTC,fp:FPC,nrm:ERA.now?NRMC.replace('uHat.x>.5&&hat(vR-vec3(0.,.022,0.),uHat.y)','false').replace('uHat.x>.5&&hat(vR,uHat.y)','(uHat.x>1.5?vR.y>1.862-.62*length(vR.xz+vec2(0.,.02)):uHat.x>.5)'):NRMC, /* a hood or a helmet with a neck guard hides all the hair and none of the face */lit:LIT,fin:FIN}),m=new THREE.Mesh(L.g,mat);m.name='close head';m.u=u;m.matrixAutoUpdate=false;m.frustumCulled=false;m.receiveShadow=true;m.visible=false;this.scene.add(m);k.all.push(m);return m;}
  // list: [distance, slot, person] of everybody drawn near by who has such a head. Says for each slot whether the crowd leaves its head out
  show(list,air){const C=this.crowd,off=C.bare||(C.bare=new Uint8Array(C.marks.length)),was=this.used;for(const[m,k]of was){m.visible=false;k.free.push(m);}this.used=[];const old=this.old||(this.old=new Set()),now=new Set();off.fill(0);if(!this.on)return;this.much=this.W.qn==='ultra'?LOTS:MOST;
    const D=this.W.drive,fast=D&&Math.abs(D.fs||0)>5; // nobody looks at faces from a moving car, and only one head is fetched at a time
    list.sort((a,b)=>a[0]-b[0]);let n=0;const near=new Set();for(const[d,s,q]of list){if(d>9)break;const face=FRIENDS[q.L.who%FRIENDS.length].close;/* no more faces than are kept, or in a crowd each would push out the next, for ever */if(near.size>=this.much.keep&&!near.has(face))continue;near.add(face);if(!this.kinds.has(face)&&(fast||[...this.kinds.values()].some(k=>!k.ok&&!k.bad)))continue;const k=this.kind(face);if(!k||q.nohead||n>=this.much.most||d>this.much.near+(old.has(q)?.6:0))continue;n++;now.add(q);const m=k.free.pop()||this.make(k),a=C.d,o=(s*TW+HEAD*3)*4,r=(s*TW+ROW)*4;
      m.matrix.set(a[o],a[o+1],a[o+2],a[o+3],a[o+4],a[o+5],a[o+6],a[o+7],a[o+8],a[o+9],a[o+10],a[o+11],0,0,0,1);m.matrixWorldNeedsUpdate=true;if(k.L.move){const h=q.hair?.d===k.L.move?q.hair:(q.hair=new HairSim(k.L.move));m.u.uG.value.set(h.to(a,o,this.W.t,air,!!q.pup?.car));}m.u.uLid.value.set(.10+.9*Math.min(1,Math.max(0,a[r+3])),a[r+32]/.0135,a[r+33]/.0135,Math.min(.8,a[r+31]*1.7));m.u.uIns.value=a[r+34];m.u.uHat.value.set(covered(q.L),carried(q.L.who));m.visible=true;off[s]=1;this.used.push([m,k]);}
    this.old=now;}
}
