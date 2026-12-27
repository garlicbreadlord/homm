// A person: how it is dressed, how it moves, and how a whole crowd is drawn at once. The figure itself is in figure.js.
// It stands in a rest pose, 1.77 m tall, facing -z, arms down. Parts turn about their JOINT. Every corner follows one or two
// parts, so elbows and knees bend smoothly. All people share one mesh: a small data texture holds each person's parts and colours.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {FRIENDS,ERA,PART,NB,JOINT,PARENT,BIT,GEAR,WARM,gear,CURL,MARKS,MK,EY,wears,headbits,skirts,HIPS,CHEST,HEAD,UAL,UAR,FAL,FAR,HAL,HAR,THL,THR,SHL,SHR,FTL,FTR,ROW,TW,VDEF,VP,POSE,VERT,FP,NRM,LIT,FIN,buildFigure,textures} from './figure.js';
export * from './figure.js';
const {sin,cos,abs,min,max,PI,exp,hypot,sqrt,sign,floor}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),mixf=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);},damp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt));
const L1=.425,L2=.4;

// ------------------------------------------------------------------ looks
const SKIN=['#f0c8ae','#e8b596','#d9a07e','#c68a64','#a86f4b','#87543a','#643c2a','#4a2c20'],HAIR=['#17120f','#2a1c14','#3f2a1c','#5a3a22','#7a4f2c','#a87c46','#c9a56a','#7d2f1a','#8c8884','#c9c6c0'],TOP=['#e9e6de','#2d3a52','#7b2e2c','#4a6a55','#c9b48a','#5f7fa3','#22252a','#a8432f','#d9a441','#8a8f94','#6b5877','#b9d0d8','#d98e86','#3d5b3a'],BOT=['#2b3a55','#3a4a68','#2b3240','#6b6250','#a3916d','#4a4a48','#38383b','#54627a'],SKI=['#8c3a3a','#2f4460','#5b6d4e','#b9a27a','#26262a','#a9607a','#3f6f7c'],SHOE=['#2a1d14','#1a1a1c','#e6e3dc','#5a3b22','#7d7f82','#8c2f2a'],HATC=['#24314a','#7b2a26','#2f4a34','#d9cba6','#26262a','#c9b083'];
const EYE=['#3a2414','#4a321c','#55708c','#5f7a5a','#6b5b3a'];
const LAST=[]; // what the last few wore: whoever comes next looks different
export function randomLook(r=Math.random,sex){let L;for(let k=0;k<6;k++){L=roll(r,sex);if(!LAST.some((o,i)=>o.top===L.top||FRIENDS&&o.who===L.who&&i>LAST.length-6||i>LAST.length-5&&(o.bottom===L.bottom||o.f===L.f&&o.hair===L.hair&&o.skin===L.skin)))break;}LAST.push(L);if(LAST.length>7)LAST.shift();return L;}
const OUTER=['#3a3328','#23272e','#5b4a34','#4c5a45','#6d6a62','#2f3d52','#7a4a2c','#1f1f21'];
function roll(r,sex){const pick=a=>a[floor(r()*a.length)],f=FRIENDS?0:sex??(r()<.5?1:0),old=!FRIENDS&&r()<.22,L={f,old};
  // who it is: a face, and the skin and hair that go with it
  const who=old&&r()<.75?3:floor(r()*3),sk=who===0?floor(r()*3):who===1?4+floor(r()*4):who===2?1+floor(r()*3):floor(r()*3);L.skin=SKIN[sk];let bits=BIT['head'+(f?4:0)+0]*0|BIT['head'+((f?4:0)+who)];
  L.hair=old?pick(HAIR.slice(8)):who===1||who===2?pick(HAIR.slice(0,3)):pick(HAIR.slice(0,8));L.eye=who===1||who===2?EYE[floor(r()*2)]:pick(EYE);
  const hat=r()<.09,cap=!f&&!hat&&r()<.16,worn=f?[hat||r()<.3?'pony':pick(old?['bob','bob','pony']:['long','long','bob','pony'])]:cap?[...(r()<.3?['beard']:[]),'cap']:old?pick([['short','beard'],['short'],['short'],['beard']]):who===1?pick([[],['beard'],['short'],[]]):pick([['short'],['messy'],['short'],['messy','beard'],['short','beard'],['messy']]);for(const w of worn)bits|=BIT[w];if(hat)bits|=BIT.sunhat;
  // clothes: a jacket over a T-shirt, a shirt, a jumper, a T-shirt; or a skirt or a dress with a blouse
  const skirt=f&&r()<.36,dress=skirt&&r()<.55,shorts=!skirt&&r()<.18,t=r();bits|=skirt?BIT.skirt|BIT.blouse:shorts?BIT.shorts|(t<.75?BIT.tee:BIT.shirt):BIT.trousers|(t<.27?BIT.jacket:t<.54?BIT.shirt:t<.74?BIT.sweater:BIT.tee);if(r()<(old?.4:.14))bits|=BIT.glasses;
  L.top=pick(TOP);L.bottom=dress?L.top:skirt?pick(SKI):pick(BOT);L.outer=pick(OUTER);const has=b=>bits&b;L.pattern=dress?pick([0,4,4]):has(BIT.shirt)?pick([0,0,0,2,2]):has(BIT.tee)?pick([0,0,0,1,3]):has(BIT.jacket)?pick([0,0,1]):0;L.denim=!skirt&&(L.bottom===BOT[0]||L.bottom===BOT[1]||L.bottom===BOT[7])?1:0;L.shoe=pick(SHOE);L.hat=pick(HATC);
  L.tall=(f?.925:1.0)+(r()+r()-1)*.055;L.heavy=max(0,(r()+r()*.7-.65)*.95);L.face=[(r()-.45)*.11+L.heavy*.07,(r()-.4)*.005,(r()-.5)*.16,r()];L.bits=bits;L.who=0;if(FRIENDS){const w=L.who=floor(r()*FRIENDS.length),q=FRIENDS[w];L.skin=q.skin;L.hair=q.hair;L.eye=q.eye||L.eye;L.face=[0,0,0,0];if(r()<.35)L.top=q.top;}L.voice=(f?196:112)*(.9+r()*.25);return L;}
// Fill in what a caller left out: {vest,pack,helmet: true for what a fighter wears, gear: its colour,sex:'man'|'woman',skin,hair,top,bottom,shoe,hat colours,tall,heavy,bits,work:'police'|'fire'|'apron' (an apron has the colour `outer`)}
const CLOTHES=BIT.tee|BIT.jacket|BIT.sweater|BIT.shirt|BIT.shorts|BIT.skirt|BIT.blouse,WORK={police:{top:'#5f7fa3',bottom:'#1f2530',shoe:'#1a1a1c'},fire:{top:'#1c2430',bottom:'#8a7446',shoe:'#1a1a1c'},apron:{}};
// What people wear on a map of another time (ERA in figure.js; tools/people/costume.py). lookOf({costume:'guard'}): the first colour of each list is the usual one.
// tunic and guard on the medieval map; samurai, ninja and terracotta on the Japanese one. hat: false leaves helmet or hood off
const COSTUME={tunic:{bit:BIT.apron,top:['#6b4a2c','#4d5a33','#7a3b2a','#8a7a52','#3f4d5e','#5c4a5a'],bottom:['#4a4034','#5a4a35','#3a3d38','#6a5a42'],hat:['#4a3a26','#3c4630','#5e2f24','#3a3f48'],shoe:'#2a1b10',hood:.35},
  guard:{bit:BIT.fire,top:['#5a5a58'],outer:['#7a1f1c','#1f3a68','#2c5a34','#8a6a1c'],bottom:['#3a3228'],gear:['#6c6d70','#5c5d61'],shoe:'#241810',helmet:1},
  samurai:{bit:BIT.police,top:['#2b2f45','#3a2a2a','#2f3a34'],bottom:['#23242c','#2e2a26'],gear:['#1b1a1d','#2a1412','#14181f'],outer:['#8e1f18','#23386a','#1f4a38','#c98a2a','#3a2458'],shoe:'#1c1612',helmet:1},
  ninja:{bit:BIT.fire,top:['#1b1d24','#1d1a1c','#20262b'],bottom:['#17181d','#1a1718'],hat:['#1a1c22','#1b1819'],shoe:'#1c1612',hood:1},
  terracotta:{bit:BIT.apron,top:['#8a5a3c','#7d5b44','#6f5a48'],bottom:['#6a4c38','#5c4738'],outer:['#8e2a1c'],hat:['#7a4a34','#6a5a40'],shoe:'#2a1b12',knot:1},
  kimono:{bit:BIT.jacket,top:['#26324e','#4a3626','#55565a','#2c4034','#4c2c40','#26324e','#6a6458','#8a3a34','#3f6a74','#a8803c'],bottom:['#cfc6b4','#b9b2a4','#8f9aa6','#c9b79a'],outer:['#1d2230','#6a2420','#8a6a30','#3a4a3c','#2c2420','#7a7466'],shoe:'#3a2818',straw:.3}}; // townspeople: cloth, underlayer, sash. The kimono and its straw hat have the bits of the jacket and the shorts
const on_=o=>o.hat!==false;
export function costume(L,o,r=Math.random){const C=COSTUME[o.costume],of=v=>Array.isArray(v)?v[floor(r()*v.length)]:v;if(!C)return L;for(const k of['top','bottom','outer','hat','gear','shoe'])if(C[k])L[k]=o[k]&&o[k]!==true?o[k]:of(C[k]);
  L.bits=L.bits&~CLOTHES&~(BIT.police|BIT.fire|BIT.apron)|BIT.sweater|BIT.trousers|C.bit;L.costume=o.costume;L.straw=C.straw&&on_(o)&&(o.hat===true||r()<C.straw)?1:0;if(L.straw)L.bits|=BIT.shorts;L.pattern=0;L.denim=0;const on=o.hat!==false;L.helmet=o.helmet??(C.helmet&&on?1:0);L.warm=o.warm??((C.hood&&on&&r()<C.hood?1:0)|(C.knot?2:0));return L;}
const WOOL=['#8c2622','#24314a','#d8cdb4','#2f4a34','#b0702a','#3a3a3e','#5b7f94','#6b2f45'],PADDED=['#1f2b40','#7a2320','#2c3f33','#232427','#8a5a22','#46566b','#6e6a5e']; // for the snow map
export const CLIMATE={cold:0}; // on the snow map nobody goes out in shorts or a T-shirt
export function lookOf(o={},r){const L=randomLook(r,o.sex==='woman'?1:o.sex==='man'?0:o.f);for(const k in L)if(o[k]!=null)L[k]=o[k];L.vest=o.vest;L.pack=o.pack;L.helmet=o.helmet;L.gear=o.gear;L.warm=o.warm;if(WORK[o.work]){const w=WORK[o.work];for(const k in w)L[k]=o[k]??w[k];L.bits=L.bits&~CLOTHES|BIT.trousers|BIT[o.work]|(o.work==='fire'||o.work==='apron'&&L.bits&BIT.tee?BIT.tee:BIT.shirt);if(o.work!=='apron')L.pattern=0;}if(o.plaid){L.bits=L.bits&~(BIT.tee|BIT.jacket|BIT.sweater|BIT.shorts|BIT.skirt|BIT.blouse)|BIT.shirt|BIT.trousers;L.top='#8a2420';L.pattern=2;L.bottom=BOT[0];} /* the player: the sleeves seen in the first person */if(CLIMATE.cold&&!o.plaid&&L.warm==null){const n=floor((r||Math.random)()*8);L.warm=n<5?3:n<6?1:n<7?2:0;if((r||Math.random)()<.6)L.warm|=4;L.hat=WOOL[floor((r||Math.random)()*WOOL.length)];if(L.warm&4)L.outer=PADDED[floor((r||Math.random)()*PADDED.length)];}if(CLIMATE.cold&&!o.work&&!o.plaid){let b=L.bits;if(b&(BIT.tee|BIT.blouse))b=b&~(BIT.tee|BIT.blouse)|((L.who||0)%3?BIT.jacket:BIT.sweater);if(b&(BIT.shorts|BIT.skirt))b=b&~(BIT.shorts|BIT.skirt)|BIT.trousers;L.bits=b&~BIT.sunhat;}if(FRIENDS){const q=FRIENDS[L.who%FRIENDS.length];L.skin=q.skin;L.hair=q.hair;L.eye=q.eye||L.eye;L.f=0;L.old=false;L.bits&=~BIT.skirt;}if(o.bottom!=null||o.bits!=null||o.work)L.denim=!(L.bits&BIT.skirt)&&[BOT[0],BOT[1],BOT[7]].includes(L.bottom)?1:0;if(ERA.now&&o.costume)costume(L,o,r);return L;}

// ------------------------------------------------------------------ drawing: one mesh for everybody near, one for everybody far, one for shadows
const PEOPLE=112;
const _c=new THREE.Color();
export const PARTS_GL={VP,VERT,FP,NRM,LIT,FIN}; // for tools/figure.mjs
export class Crowd{
  constructor(scene,low){this.tex=new THREE.DataTexture(this.d=new Float32Array(TW*PEOPLE*4),TW,PEOPLE,THREE.RGBAFormat,THREE.FloatType);this.tex.needsUpdate=true;this.free=Array.from({length:PEOPLE},(_,i)=>PEOPLE-1-i);const uni={tP:{value:this.tex},...textures()};this.uni=uni;
    this.mat=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,metalness:0,side:THREE.DoubleSide,alphaToCoverage:true}),'plain',{PEOPLE:1},uni,{key:'people'+ERA.now,vp:VP,vert:skirts(VERT),fp:skirts(FP),nrm:skirts(NRM),lit:LIT,fin:FIN});
    this.depth=new THREE.MeshDepthMaterial();this.depth.onBeforeCompile=s=>{s.uniforms.tP=uni.tP;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+VDEF).replace('#include <begin_vertex>','#include <begin_vertex>\n'+skirts(POSE('transformed','')));};this.depth.customProgramCacheKey=()=>'peopleDepth';
    const far=buildFigure(0),near=low?far:buildFigure(1);this.geo=near;this.marks=new Uint8Array(PEOPLE);this.tris=[near.index.count/3,far.index.count/3];this.scene=scene;this.low=low;this.wear=new Uint32Array(PEOPLE);this.pool=[];this.use=0;
    this.far=this.mesh(far,0);this.shadow=this.mesh(far,1);}
  mesh(src,cast){const g=new THREE.InstancedBufferGeometry();g.index=src.index;for(const k in src.attributes)g.setAttribute(k,src.attributes[k]);g.setAttribute('aId',new THREE.InstancedBufferAttribute(new Float32Array(this.most||PEOPLE),1).setUsage(THREE.DynamicDrawUsage));g.instanceCount=0;const m=new THREE.Mesh(g,this.mat);m.frustumCulled=false;m.receiveShadow=true;m.customDepthMaterial=this.depth;m.castShadow=!!cast;if(cast)m.layers.mask=2|4;m.visible=false;m.name='people';this.scene.add(m);return m;}
  // Near by, only what somebody wears is drawn: one index for each outfit in sight, made when first seen and shared by all who wear it
  worn(key,mid=0){let m=this.pool.find(m=>m.key===key&&m.mid===mid);if(!m){if(this.pool.length<28){m=this.mesh(this.geo,0);this.pool.push(m);}else m=this.pool.reduce((a,b)=>b.used<a.used?b:a);const G=this.geo,I=G.index.array,B=G.userData.need,Y=G.userData.lv,no=mid?1:2,o=[];for(let i=0;i<I.length;i+=3){const n=B[I[i]];if((!n||(n&key)!==0)&&Y[I[i]]!==no)o.push(I[i],I[i+1],I[i+2]);}
      m.geometry.index?.own&&m.geometry.dispose();const x=new THREE.BufferAttribute(G.attributes.position.count>65535?new Uint32Array(o):new Uint16Array(o),1);x.own=1;m.geometry.setIndex(x);m.key=key;m.mid=mid;m.list=[];}m.used=this.use;return m;}
  first(){return this.low?this.far:this.worn(this.wear[0]);} // the detailed body, for the warm-up: 3 MB that should not go over with the first person met
  // room for more people, for a full house. The slots everybody has stay as they are
  grow(n){const o=this.marks.length;n+=PEOPLE;if(n<=o)return;const wide=(a,T)=>{const b=new T(n);if(a)b.set(a);return b;},d=new Float32Array(TW*n*4);d.set(this.d);this.d=d;this.tex.dispose();this.tex=new THREE.DataTexture(d,TW,n,THREE.RGBAFormat,THREE.FloatType);this.tex.needsUpdate=true;this.uni.tP.value=this.tex;this.marks=wide(this.marks,Uint8Array);this.wear=wide(this.wear,Uint32Array);for(const k of['cut','bare','mid'])if(this[k])this[k]=wide(this[k],Uint8Array);
    this.most=n;for(const m of[this.far,this.shadow,this.nearAll,...this.pool])if(m){const g=m.geometry;g.dispose();g.setAttribute('aId',new THREE.InstancedBufferAttribute(new Float32Array(n),1).setUsage(THREE.DynamicDrawUsage));}for(let i=n-1;i>=o;i--)this.free.unshift(i);}
  take(L){const i=this.free.pop();if(i===undefined)return-1;this.dress(i,L);return i;}
  drop(i){if(i>=0&&this.cut)this.cut[i]=0;if(i>=0)this.free.push(i);}
  dress(i,L){const d=this.d,o=(i*TW+ROW)*4,put=(k,c,w)=>{_c.set(c);d[o+k*4]=_c.r;d[o+k*4+1]=_c.g;d[o+k*4+2]=_c.b;d[o+k*4+3]=w;};_c.set(L.eye||'#3a2414');_c.convertLinearToSRGB();const eye=Math.round(_c.r*63)+Math.round(_c.g*63)*64+Math.round(_c.b*63)*4096;
    put(0,L.skin,0);put(1,L.top,(L.pattern||0)+8*eye);put(2,L.bottom,(L.denim?1:0)+(L.warm&4?2:0)+(L.pattern===4&&L.bottom===L.top?4:0)); // kinds of cloth
    put(3,L.hair,L.f?1:0);put(4,L.shoe,L.heavy||0);this.wear[i]=wears(L);put(5,gear(L)?L.gear||'#5a5a3c':L.hat,this.wear[i]&0xffffff);put(7,L.outer||'#3a3328',0);d[o+32]=d[o+33]=d[o+34]=0;d[o+35]=L.old?1:0;const g=L.face||[0,0,0,0];for(let k=0;k<3;k++)d[o+24+k]=g[k];d[o+27]=0;d.fill(0,(i*TW+MK)*4,(i*TW+TW)*4);(FRIENDS?.[(L.who||0)%FRIENDS.length].eyes||[0,0,0,0]).forEach((v,k)=>{d[(i*TW+EY)*4+k]=v;});this.marks[i]=0;}
  // a bandage on the left forearm: k 0 none to 1 all of it
  wrap(i,k){if(i<0)return;const o=(i*TW+ROW+8)*4+3,v=Math.floor(this.d[o]+.001);this.d[o]=v%2+2*Math.round(Math.min(1,Math.max(0,k))*8);}
  // hands that hold something are closed
  grip(i,on){if(i>=0&&FRIENDS)this.d[(i*TW+ROW+5)*4+3]=(this.wear[i]&0xffffff)|(on?CURL:0);}
  // somebody puts on or takes off a vest, a backpack or a helmet: change L.vest, L.pack, L.helmet, L.gear, then call this. Marks on them stay
  refit(i,L){if(i<0)return;const d=this.d,o=(i*TW+ROW+5)*4;this.wear[i]=wears(L);_c.set(gear(L)?L.gear||'#5a5a3c':L.hat);d[o]=_c.r;d[o+1]=_c.g;d[o+2]=_c.b;d[o+3]=this.wear[i]&0xffffff;}
  // a shot leaves a mark on cloth or skin: p in world space, on the part b posed at P,R; s the size of the person, L the look
  mark(i,b,p,P,R,s,L,r=.0045){if(i<0)return;const g=this.geo.attributes,W=this.geo.userData.part,X=this.geo.index.array,j=JOINT[b],q=v1.copy(p).sub(P[b]).applyQuaternion(q1.copy(R[b]).invert()).multiplyScalar(1/s),V=g.position.array,F=g.aF.array,H=g.aH.array,f=b===HEAD?0:L.f?1:0,h=b===HEAD?0:L.heavy||0,B=this.geo.userData.need,has=this.wear[i];q.x+=j[0];q.y+=j[1];q.z+=j[2];
    // the nearest place on the skin of that part
    let bd=1e9;const at=(o,k)=>o.set(V[k*3]+F[k*3]*f+H[k*3]*h,V[k*3+1],V[k*3+2]+F[k*3+2]*f+H[k*3+2]*h);for(let t=0;t<X.length;t+=3){const a=X[t],c=X[t+1],e=X[t+2];if(W[a]!==b||B[a]&&!(has&B[a]))continue;at(TR.a,a);at(TR.b,c);at(TR.c,e);TR.closestPointToPoint(q,v2);const d=v2.distanceToSquared(q);if(d<bd&&TR.getBarycoord(v2,v3)){bd=d;v4.set(0,0,0);[a,c,e].forEach((k,n)=>{const w=v3.getComponent(n);v4.x+=V[k*3]*w;v4.y+=V[k*3+1]*w;v4.z+=V[k*3+2]*w;});}}
    if(bd>1e8)return-1;const k=this.marks[i]++%MARKS,o=(i*TW+MK+k)*4;this.d[(i*TW+ROW+6)*4+3]=min(MARKS,this.marks[i]);this.d[o]=v4.x;this.d[o+1]=v4.y;this.d[o+2]=v4.z;this.d[o+3]=r;this.stain(i,k,0,1,0,Math.random()*50);return k;}
  // the blood round mark k: size, 1 fresh .. 0 dry, how far it ran down
  stain(i,k,r,wet,run,seed){if(i<0||k<0)return;const o=(i*TW+MK+MARKS+k)*4,d=this.d;d[o]=r;d[o+1]=wet;d[o+2]=run;if(seed!=null)d[o+3]=seed;}
  inside(i,v){this.d[(i*TW+ROW+8)*4+2]=v;} // in a room or under the sky
  blink(i,v){this.d[(i*TW+ROW)*4+3]=v;}
  // the mouth 0..1 open, and where the eyes turn from straight ahead (radians)
  face(i,open,x=0,y=0){const o=(i*TW+ROW+7)*4;this.d[o+3]=open;this.d[o+4]=x*.0135;this.d[o+5]=y*.0135;}
  // near and far: lists of slots to draw; sh: slots that throw a shadow
  show(near,far,sh){this.use++;let N=near;const HEADBITS=headbits();if(!this.low){for(const m of this.pool){m.list.length=0;}for(const i of near)this.worn(this.cut?.[i]?(this.wear[i]&~HEADBITS&~(FRIENDS?GEAR.helmet|WARM.hat:0))>>>0:this.bare?.[i]?(this.wear[i]&~HEADBITS)>>>0:this.wear[i],FRIENDS&&this.mid?.[i]?1:0).list.push(i);for(const m of this.pool)this.fill(m,m.list);N=null;}for(const[m,l]of[[N&&(this.nearAll||=this.mesh(this.geo,0)),near],[this.far,far],[this.shadow,sh]]){if(m)this.fill(m,l);}this.tex.needsUpdate=true;}
  fill(m,l){m.visible=l.length>0;if(!m.visible)return;const a=m.geometry.attributes.aId;for(let i=0;i<l.length;i++)a.array[i]=l[i];a.needsUpdate=true;m.geometry.instanceCount=l.length;}
}

// ------------------------------------------------------------------ posing
const Q=()=>new THREE.Quaternion(),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),AX=V(1,0,0),AY=V(0,1,0),AZ=V(0,0,1),q1=Q(),q2=Q(),q3=Q(),v1=V(),v2=V(),v3=V(),v4=V(),m1=new THREE.Matrix4(),TR=new THREE.Triangle(),e1=new THREE.Euler();
const eul=(q,x,y,z)=>q.setFromEuler(e1.set(x,y,z,'YXZ'));
export class Pose{ // where every part is: P joint positions, R rotations (rest = no turn), both in world space
  constructor(){this.P=PART.map((_,i)=>V(...JOINT[i]));this.R=PART.map(Q);this.phase=Math.random();this.t=Math.random()*50;this.spd=0;this.hy=0;this.look=0;this.lookY=0;this.lean=0;this.turn=0;this.sit=0;this.fist=0;this.wave=0;this.talk=0;this.fx=0;this.fz=0;this.fr=0;this.style=[.9+Math.random()*.25,Math.random()*.06,Math.random(),Math.random()];this.fear=0;this.foot=[V(),V()];this.step=0;this.hx=this.hz=this.hr=0;this.crouch=0;this.dip=this.dipV=0;this.limp=0;this.drop=[0,0];this.hold=0;this.go=this.hipY=this.brace=this.kneel=0;this.back=false;}
  // One step of the animation. o: {x,y,z,yaw,s:scale,v:speed,look:[yaw,pitch] of the head relative to the body, sit, talk, wave, fear, ground:(x,z)=>y,
  // go: which way they move, seen from where they face (0 ahead, PI/2 to the left), guard: 1 with a gun at the shoulder}
  animate(dt,o){const s=o.s,v=o.v/s;
    // the hips turn towards where they go, or away from it when they step back; the chest stays with the gun
    {const m=ss(.04,.45,abs(v)),g=o.guard||0;let go=o.go||0;if(m<.05)go=this.go;let d=go-this.go;d-=2*PI*Math.round(d/(2*PI));this.go+=d*(1-exp(-10*dt));this.go-=2*PI*Math.round(this.go/(2*PI));const ag=abs(this.go);if(this.back?ag<1.45:ag>1.85)this.back=!this.back;const to=this.back?this.go-PI*sign(this.go):this.go;
      this.brace=damp(this.brace,g*(1-ss(2.4,3.4,abs(v))),6,dt);this.kneel=damp(this.kneel,g&&o.duck&&m<.3?1:0,6,dt);this.hipY=damp(this.hipY,o.sit?0:mixf(-.42*g,cl(to,-.75,.75),m),7,dt);}
    const hy=this.hipY,ga=this.go-hy,gc=cos(ga),gs=sin(ga),br_=this.brace,kn=this.kneel*ss(.2,.8,this.crouch),yaw=o.yaw+hy;this.t+=dt;this.spd=damp(this.spd,abs(v),12,dt);const sp=this.spd,t=this.t,run=ss(2.0,2.9,sp),mv=ss(.04,.45,sp);this.fist=.62*run+.16*mv*(1-run);
    const L=mixf(1.36*sqrt(max(.25,sp)/1.3),1.75+.26*sp,run)*mixf(1,.72,abs(gs))*(gc<0?.85:1),D=mixf(.62,.38,run);const p0=this.phase;this.phase=((p0+v*dt/L)%1+1)%1;const lm=this.limp=damp(this.limp,o.limp||0,5,dt),bad=o.limpL?0:1;this.crouch=damp(this.crouch,o.duck||0,o.duck?6:2.6,dt);{const h=min(dt,.03);this.dipV+=(-this.dip*90-this.dipV*13)*h;this.dip=max(0,this.dip+this.dipV*h);}this.step=(p0<.02&&this.phase>=.02||p0>this.phase&&this.phase>=.02)?1:p0<.52&&this.phase>=.52?2:0;
    this.sit=damp(this.sit,o.sit?1:0,4.5,dt);this.slump=damp(this.slump||0,o.sit&&this.lap===2&&!o.talk&&!o.wave?1:0,2.2,dt);this.wave=damp(this.wave,o.wave?1:0,7,dt);this.talk=damp(this.talk,o.talk||0,4,dt);this.fear=damp(this.fear,o.fear||0,4,dt);this.look=damp(this.look,cl((o.look?.[0]||0)-hy,-1.25,1.25),5,dt);this.lookY=damp(this.lookY,cl(o.look?.[1]||0,-.5,.5),5,dt);this.lean=damp(this.lean,cl((o.v-(this.v0??o.v))/max(dt,.001)*.02,-.12,.16),5,dt);this.v0=o.v;this.turn=damp(this.turn,cl((o.turn||0)*.05*mv,-.03-.09*run,.03+.09*run),6,dt);
    const dk=exp(-6*dt);this.fx*=dk;this.fz*=dk;this.fr*=dk;const hk=exp(-7.5*dt);this.hx*=hk;this.hz*=hk;this.hr*=hk;
    const ph=this.phase*2*PI,sit=this.sit,idle=(1-mv)*(1-sit),sw=(sin(t*.23+this.style[2]*9)*.35+(this.lead=damp(this.lead??(this.style[2]<.5?-1:1),sin(t*.11+this.style[3]*20)>0?1:-1,1.6,dt))*1.15)*idle/* the weight rests on one leg */,rest=ss(-.1,.9,sw*(this.style[2]<.5?1:-1)),tilt=sw*(.014+.040*rest)/* most on the back leg: then the free knee has room to give */,P=this.P,R=this.R;
    // feet: on the ground they move back exactly as fast as the body goes forward, so they stand still on the pavement
    const F=this.foot,pit=[0,0];let hip=1e9,gd=1e9;
    for(let k=0;k<2;k++){const sd=k?1:-1,p=(this.phase+(k?.5:0))%1,half=D*L;let f,y=0,a=0,piv=0;
      if(p<D){const u=p/D;f=half*mixf(.42,.52,run*.2)-half*u;const hs=ss(.16,0,u)*(1-run*.8),to=ss(.62,1,u);a=hs*.34-to*mixf(.85,1.0,run);piv=hs>0&&to<=0?1:0;}
      else{const u=(p-D)/(1-D),e=u*u*(3-2*u)*.75+u*.25,f0=half*(.42+run*.02),lift=mixf(.055,.24,run)*sin(PI*min(1,u*1.25)**.8)+mixf(.012,.03,run)*sin(PI*u);f=mixf(f0-half,f0,e);y=max(0,lift);a=mixf(-mixf(.85,1.,run),.34*(1-run*.8),ss(0,.85,u))-run*.6*sin(PI*min(1,u*1.6))*ss(1,.5,u);piv=u>.6?1:0;}
      // turn about the ball of the foot, or the heel
      const bz=piv?.055:-.125,ca=cos(a),sa=sin(a),oy=.085,oz=-bz;/* ankle above and behind the pivot */const ay=oy*ca-oz*sa,az=bz+oy*sa+oz*ca;
      const x=sd*mixf(.097,mixf(.07,.05,run),mv)+(k?.028:-.028)*(.4+this.style[3])*idle,sf=((k?-1:1)*(this.style[2]<.5?-.042:.042)-.004)*idle; /* one foot a little ahead, out to the side */
      let fy=mixf(.085,ay+y,mv),fz=mixf(sf,-f*gc+az,mv),fx=x-f*gs*mv;const am=max(0,gc);if(am<1){fy=mixf(.085+y,ay+y,mixf(1,am,mv))*mv+fy*(1-mv);}pit[k]=a*mv*am;if(gs){const near=sd*.075;if(sd>0?fx<near-.10:fx>near+.10)fz+=(k?.10:-.10)*abs(gs)*mv;}
      if(br_>.01){const w=br_*(1-mv);fx=mixf(fx,sd*.125,w);fz=mixf(fz,sd*.185,w);}if(kn>.01){fx=mixf(fx,sd*.115,kn);fy=mixf(fy,k?.115:.085,kn);fz=mixf(fz,k?.36:-.34,kn);pit[k]=mixf(pit[k],k?-1.15:0,kn);}
      if(sit>.01){fy=mixf(fy,.088,sit);fz=mixf(fz,-.01-(k===(this.style[2]<.5?1:0)?.05+.11*this.style[3]:0)+.05*this.slump,sit);pit[k]*=1-sit;}
      F[k].set(mixf(fx,sd*.11,sit),fy,fz);if(o.ground&&sit<.5){const c=cos(yaw),q=sin(yaw),wx=o.x+(F[k].x*c+F[k].z*q)*s,wz=o.z+(-F[k].x*q+F[k].z*c)*s;const g=(o.ground(wx,wz)-o.y)/s;F[k].y+=g;gd=min(gd,g);}else gd=min(gd,0);
      const reach=(L1+L2)*mixf(.9985,mixf(.997,.985,run),mv),dx=F[k].x-sd*.092-sw*.036,dz=F[k].z-sit*.49,air=p>=D&&mv>.3;const h=F[k].y+sqrt(max(.04,reach*reach-dx*dx-dz*dz))+.02-sd*.092*tilt;/* the tilted, swaying hips: the leg that carries the weight is straight */if(!air||run>.5)hip=min(hip,air?h+.2:h);}
    hip=min(hip,.93+cl(gd,0,.06)*idle)-lm*mv*.045*(1+cos(ph-(bad?PI:0)))-min(.22,this.dip);hip-=br_*(1-sit)*mixf(.030,.045,mv);hip=mixf(hip,mixf(.50,.535,kn),this.crouch*(1-sit));if(run>.01)hip=mixf(hip,min(hip,.885+.035*sin(ph*2+1.1)),run);hip=mixf(hip-.001*idle,.535,sit);this.hy=this.hy?damp(this.hy,hip,mixf(26,20,run),dt):hip;
    const cross=cos(ph)*mv;// 1 when the left foot is ahead
    P[0].set(sw*.036-sin(ph)*.018*mv*(1-run),this.hy+.0,sit*.49);eul(R[0],-.03*run-this.lean*.4+this.fx*.25+sit*(.08-.26*this.slump),-cross*.10+sw*.05,sin(ph)*mixf(.038,.056,this.f||0)*mv*(1-run*.5)+tilt+this.turn+this.fz*.2+lm*mv*(bad?-1:1)*.11*(1+cos(ph-(bad?PI:0)))*.5);
    const br=sin(t*1.45)*.008;eul(q1,-(.015+.17*run+this.fear*.22*(1-run)+this.lean+lm*.10+this.crouch*mixf(.85,.22,kn)+min(.4,this.dip))+br+this.fx+this.talk*.03+sit*(-.02-.42*this.slump),cross*.20-hy+(this.look+hy)*.16+this.fr,-sw*.08-sin(ph)*.03*mv+this.fz);
    const at=(c,p)=>{const a=JOINT[c],b=JOINT[p];P[c].set(a[0]-b[0],a[1]-b[1],a[2]-b[2]).applyQuaternion(R[p]).add(P[p]);};
    at(1,0);R[1].copy(R[0]).multiply(q1);at(2,1);P[2].y-=.016;
    // the head stays level and looks where it wants to
    const nod=this.talk*sin(t*5.3)*.05;eul(q2,this.lookY+.02+nod+this.fx*.7-this.fear*.15+this.hx-this.crouch*mixf(.35,.08,kn),this.look+.03*sin(t*.6)*idle+this.hr,sw*.05+this.hz);R[2].copy(R[1]).slerp(q3.identity(),.75).multiply(q2);
    for(let k=0;k<2;k++){const sd=k?1:-1,ua=3+k,fa=5+k,ha=7+k,c=k?-cross:cross;at(ua,1);
      // a: swing forward (+), b: away from the body, e: elbow
      let a=-c*mixf(.34*this.style[0],.72,run)+.02,b=.055+.03*run,e=mixf(.18+max(0,-c)*.22,1.55+max(0,-c)*.3,run),tw=.0;a=mixf(a,.035+sw*.05+(k?.05:-.02)*(this.style[3]-.3)+sin(t*.8+k*2)*.008,(1-mv)*(1-run));e+=(1-mv)*(1-run)*(.05+.16*(k?this.style[3]:1-this.style[3]));tw+=(1-mv)*(1-run)*-.10;
      if(sit>.01){a=mixf(a,.48,sit);b=mixf(b,.10,sit);e=mixf(e,.55,sit);tw=mixf(tw,-.35,sit);}
      if(this.talk>.01){const g=.5+.5*sin(t*(1.9+k*.7)+k*2)*sin(t*.83+k);a=mixf(a,.32+.22*g,this.talk*(k?1:.65));e=mixf(e,1.25+.45*g,this.talk*(k?1:.65));tw-=.4*this.talk*g;}
      const dr=this.drop[k]=damp(this.drop[k],o.arm?.[k]?1:0,7,dt),af=this.fear*(1-run)*(1-dr);if(af>.01){a=mixf(a,1.0+.5*this.crouch,af);e=mixf(e,2.1+.15*this.crouch,af);b+=.12*this.fear;}if(dr>.01){a=mixf(a,.03-c*.08,dr);e=mixf(e,.10,dr);b=mixf(b,.045,dr);}
      a+=this.fx*.8;b+=abs(this.fz)*.6;
      if(k&&this.wave>.01){a=mixf(a,.42,this.wave);b=mixf(b,.52,this.wave);e=mixf(e,2.25,this.wave);}
      eul(q1,a,0,sd*b);if(k&&this.wave>.01)q1.multiply(q2.setFromAxisAngle(AY,-1.35*this.wave));else if(tw)q1.multiply(q2.setFromAxisAngle(AY,-sd*tw));R[ua].copy(R[1]).multiply(q1);at(fa,ua);
      R[fa].copy(R[ua]).multiply(q2.setFromAxisAngle(AX,e));if(k&&this.wave>.01)R[fa].multiply(q2.setFromAxisAngle(AZ,sin(t*9)*.42*this.wave));at(ha,fa);R[ha].copy(R[fa]).multiply(eul(q2,-.05-.1*run+c*.10*mv*(1-run),0,sd*-.05));
      // leg: two bones from hip to ankle
      const th=9+k,shn=11+k,ft=13+k;at(th,0);const A=P[th],B=F[k];v1.subVectors(B,A);let d=v1.length();const dm=(L1+L2)*.9985;if(d>dm){v1.multiplyScalar(dm/d);d=dm;}
      const ca=cl((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1),h=L1*ca,w=L1*sqrt(max(0,1-ca*ca));v2.copy(v1).multiplyScalar(1/d);v3.set(sd*.06+sit*sd*.05,0,-1);v3.addScaledVector(v2,-v3.dot(v2)).normalize();
      v4.copy(A).addScaledVector(v2,h).addScaledVector(v3,w);P[shn].copy(v4);
      const bone=(q,top,bot)=>{const y=v2.subVectors(top,bot).normalize(),X=v4.crossVectors(y,v3).multiplyScalar(-1).normalize();const zx=X.y*y.z-X.z*y.y,zy=X.z*y.x-X.x*y.z,zz=X.x*y.y-X.y*y.x;m1.set(X.x,y.x,zx,0,X.y,y.y,zy,0,X.z,y.z,zz,0,0,0,0,1);q.setFromRotationMatrix(m1);}; // y up the bone, x the knee's axis
      v2.copy(A).add(v1);P[ft].copy(v2);BA.copy(P[shn]);BB.copy(P[ft]);bone(R[th],A,BA);bone(R[shn],BA,BB);eul(R[ft],pit[k],-sd*.10+(k?-.12:.22)*br_*(1-mv),0);}
    this.rest(dt,mv,o);if(sit>.01)this.seated(dt,o);
    // into the world
    const c=cos(yaw),n=sin(yaw);q3.setFromAxisAngle(AY,yaw);for(let i=0;i<NB;i++){const p=P[i],x=p.x*s,z=p.z*s;p.set(o.x+x*c+z*n,o.y+p.y*s,o.z-x*n+z*c);R[i].premultiply(q3);}
    this.clutch(dt,o,s);}
  // What the hands do when somebody just stands there. Now and then they do something else
  rest(dt,mv,o){this.still=mv>.12||o.sit||o.fear||o.duck||o.hold||o.hands===0||o.arm?.[0]||o.arm?.[1]?0:(this.still||0)+dt;if(this.still>(this.next||(this.next=.8+Math.random()*3))){this.next=this.still+6+Math.random()*14;const r=Math.random();this.pose=r<.20?0:r<.34?1:r<.46?2:r<.58?3:r<.84?4:5;if(this.pose===4&&this.apron)this.pose=1;if(this.pose===5&&this.big>.35)this.pose=3;this.side=Math.random()<.5?0:1;this.both=Math.random()<.4;}
    const P=this.P,R=this.R,free=this.still>0&&this.talk<.15&&this.wave<.1;this.held||=[0,0];const wait=this.pose&&this.was&&this.pose!==this.was&&max(this.held[0],this.held[1])>.06; /* from one to another by way of hanging arms */
    for(let k=0;k<2;k++){const g=free&&!wait&&(this.pose===1||this.pose===2||this.pose===5||this.pose===3&&k===this.side||this.pose===4&&(this.both||k===this.side))?this.pose:0;if(g)this.was=g;const w0=this.held[k]=damp(this.held[k],g?1:0,3.2,dt);if(w0<.01)continue;const w=w0*w0*(3-2*w0),sd=k?1:-1,m=this.was,ua=UAL+k,fa=FAL+k,ha=HAL+k,A=P[ua];
      if(m===1){v1.set(sd*.05,-.05+k*.025,-.232-k*.036);v3.set(sd*.8,-.35,.28);}else if(m===2){v1.set(sd*.05,-.03+k*.015,.158+k*.020);v3.set(sd*.80,-.15,.38);}else if(m===4){v1.set(sd*.172,.030,-.050);v3.set(sd*.55,-.10,.75);}else if(m===5){v1.set(-sd*.060,.135+k*.022,-.150-k*.052);v3.set(sd*.85,-.62,.10);}else{v1.set(sd*.212,.085,-.015);v3.set(sd*.75,.05,.62);} // clasped in front, behind the back, in the pocket, folded, on the hip
      const on=m===5?CHEST:HIPS;v1.applyQuaternion(R[on]).add(P[on]).sub(A);let d=v1.length();const l1=.272,l2=.262,dm=(l1+l2)*.995;if(d>dm){v1.multiplyScalar(dm/d);d=dm;}v3.applyQuaternion(R[CHEST]);v2.copy(v1).multiplyScalar(1/d);v3.addScaledVector(v2,-v3.dot(v2)).normalize();const ca=cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1);BA.copy(A).addScaledVector(v2,l1*ca).addScaledVector(v3,l1*sqrt(1-ca*ca));BB.copy(A).add(v1);v3.negate();
      along(q1,A,BA);along(q2,BA,BB);R[ua].slerp(q1,w);R[fa].slerp(q2,w);for(const[c,p]of[[fa,ua],[ha,fa]]){const a=JOINT[c],b=JOINT[p];P[c].set(a[0]-b[0],a[1]-b[1],a[2]-b[2]).applyQuaternion(R[p]).add(P[p]);}q3.copy(R[fa]).multiply(m===3?eul(q1,-.2,sd*1.1,sd*.75):m===2?q2.identity():eul(q1,-.05,-sd*.4,-sd*.8)/* one hand holds the other */);if(m===2){v3.set(sd*.62,.78,-.06).normalize();v2.set(0,0,k?sd:-sd);v2.addScaledVector(v3,-v2.dot(v3)).normalize();v4.crossVectors(v2,v3);m1.makeBasis(v2,v3,v4);q3.setFromRotationMatrix(m1).premultiply(R[HIPS]);/* fingers down and across; the outer palm lies over the inner one */}
      if(m>3){if(m===4){v3.set(sd*.30,.94,-.05);v2.set(sd*.25,0,-1);}else{v3.set(sd*.90,k?-.16:.10,k?-.42:-.62);v2.set(0,k?1:.8,k?.1:-.1).multiplyScalar(sd);}v3.normalize();if(m===4){/* the thumb in front, the palm on the thigh */v4.set(0,0,1).addScaledVector(v3,-v3.z).normalize();v2.crossVectors(v3,v4);}else{v4.set(0,sd>0?-1:-1,0).addScaledVector(v3,v3.y).normalize();v2.crossVectors(v3,v4);}m1.makeBasis(v2,v3,v4);q3.setFromRotationMatrix(m1).premultiply(R[on]);}R[ha].slerp(q3,w);}}
  // The hands of somebody who sits: 0 on the thighs, 1 folded in the lap, 2 leaning on the knees with the hands together (only on a bench, o.free), 3 one on the thigh and one in the lap, 4 forearms on the table (o.table: how high it is)
  seated(dt,o){this.lapT=(this.lapT??0)-dt;if(this.lap===4&&!o.table)this.lap=0;if(this.lapT<=0){const r=Math.random();this.lap=o.table&&Math.random()<.65?4:r<.34?0:r<.58?1:r<.80&&o.free?2:3;this.lapT=12+Math.random()*25;}
    const P=this.P,R=this.R,m=this.lap,sl=this.slump,l1=.272,l2=.262;this.lapW||=[0,0];
    for(let k=0;k<2;k++){const w0=this.lapW[k]=damp(this.lapW[k],o.sit&&!(this.talk>.15||this.fear>.2||o.hold||o.arm?.[k]||k&&this.wave>.1)?1:0,3.5,dt),w=w0*this.sit;if(w<.01)continue;
      const sd=k?1:-1,ua=UAL+k,fa=FAL+k,ha=HAL+k,A=P[ua],T=P[THL+k],K=P[SHL+k],lay=m===0||m===4||m===3&&k===(this.style[2]<.5?1:0)?1:0,L=(this.lapL||=[lay,lay]);L[k]=damp(L[k],lay,3,dt);const y=L[k];
      v4.subVectors(K,T).normalize();v2.set(0,1,0).addScaledVector(v4,-v4.y).normalize();                              // along the thigh, and up from it
      BA.copy(T).lerp(K,.50+.06*this.style[3]).addScaledVector(v2,.105);BA.x-=sd*.004;if(m===4){v4.set(-sd*.45,0,-.9).normalize();v2.set(0,1,0);BA.set(sd*.155,o.table/o.s+.034,.215-.05*(k?this.style[3]:1-this.style[3]));}                                  // the wrist above the thigh
      BB.set(sd*mixf(.075,.052,sl),mixf(K.y+.125+(k?.022:0),K.y+.075+(k?.02:0),sl),mixf(T.z-.215-(k?.02:0),K.z-.10-(k?.025:0),sl));v1.copy(BB).lerp(BA,y).sub(A); // or before the belly
      // the hand: fingers along f, palm down
      v3.copy(v4).multiplyScalar(y).add(BA.set(-sd*.80,-.20,-.55).multiplyScalar(1-y));v3.addScaledVector(v2,-.16*y).normalize().negate();const Y=BA.copy(v3),X=BB.copy(v2).multiplyScalar(sd);X.x+=(1-y)*sd*.55;X.addScaledVector(Y,-X.dot(Y)).normalize();v4.crossVectors(X,Y);m1.makeBasis(X,Y,v4);q3.setFromRotationMatrix(m1);
      let d=v1.length();const dm=(l1+l2)*.995;if(d>dm){v1.multiplyScalar(dm/d);d=dm;}v3.set(sd*.75,-.45,.45);v2.copy(v1).multiplyScalar(1/d);v3.addScaledVector(v2,-v3.dot(v2)).normalize();const ca=cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1);BA.copy(A).addScaledVector(v2,l1*ca).addScaledVector(v3,l1*sqrt(1-ca*ca));BB.copy(A).add(v1);v3.negate();
      along(q1,A,BA);along(q2,BA,BB);R[ua].slerp(q1,w);R[fa].slerp(q2,w);for(const[c,p]of[[fa,ua],[ha,fa]]){const a=JOINT[c],b=JOINT[p];P[c].set(a[0]-b[0],a[1]-b[1],a[2]-b[2]).applyQuaternion(R[p]).add(P[p]);}R[ha].slerp(q3,w);}}
  // a hand goes to the wound: o.hold={part,p: place on that part in its own axes}, the arm that can
  clutch(dt,o,s){const H=o.hold;this.hold=damp(this.hold,H?1:0,6,dt);if(this.hold<.02||!(H||this.lastH))return;const h=this.lastH=H||this.lastH,P=this.P,R=this.R,k=h.k,w=this.hold,ua=UAL+k,fa=FAL+k,ha=HAL+k;v1.copy(h.p).applyQuaternion(R[h.part]).add(P[h.part]);const A=P[ua],l1=.272*s,l2=.262*s;v2.subVectors(A,v1).normalize();v1.addScaledVector(v2,.085*s);
    v2.set(0,0,-1).applyQuaternion(R[1]);const f=v3.subVectors(v1,P[1]).dot(v2);if(f<.12*s)v1.addScaledVector(v2,.12*s-f);/* round the chest, not through it */
    v1.sub(A);let d=v1.length();const dm=(l1+l2)*.995;if(d>dm){v1.multiplyScalar(dm/d);d=dm;}const ca=cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),si=sqrt(1-ca*ca);v2.copy(v1).multiplyScalar(1/d);v3.set(k?.8:-.8,-.55,.35).applyQuaternion(R[1]);v3.addScaledVector(v2,-v3.dot(v2)).normalize();BA.copy(A).addScaledVector(v2,l1*ca).addScaledVector(v3,l1*si);BB.copy(A).add(v1);v3.negate();
    along(q1,A,BA);along(q2,BA,BB);R[ua].slerp(q1,w);R[fa].slerp(q2,w);for(const[c,p]of[[fa,ua],[ha,fa]]){const a=JOINT[c],b=JOINT[p];P[c].set(a[0]-b[0],a[1]-b[1],a[2]-b[2]).multiplyScalar(s).applyQuaternion(R[p]).add(P[p]);}R[ha].copy(R[fa]);}
  // on the belly, drawing oneself along by the arms
  crawl(dt,o){const s=o.s,P=this.P,R=this.R;this.t+=dt;this.phase=(this.phase+o.v/s*dt/.58)%1;const t=this.t,ph=this.phase*2*PI,sw=sin(ph),j=(c,p)=>{const a=JOINT[c],b=JOINT[p];P[c].set(a[0]-b[0],a[1]-b[1],a[2]-b[2]).applyQuaternion(R[p]).add(P[p]);};const br=sin(t*2.6)*.012;
    P[0].set(sw*.02,.135,.35);eul(R[0],-1.50,sw*.10,0);R[0].multiply(q2.setFromAxisAngle(AY,sw*.16));j(1,0);eul(R[1],-1.27+br,-sw*.13,0);R[1].multiply(q2.setFromAxisAngle(AY,-sw*.12));j(2,1);eul(R[2],-.62+sin(t*.9)*.09,-sw*.10+sin(t*.5)*.12,sin(t*.7)*.08);
    const g=(x,z)=>{if(!o.ground)return 0;const c=cos(o.yaw),q=sin(o.yaw);return cl((o.ground(o.x+(x*c+z*q)*s,o.z+(-x*q+z*c)*s)-o.y)/s,-.2,.25);};
    const ik=(a,x,y,z,l1,l2,px,py,pz,arm,iu,il)=>{BA.set(x,y,z).sub(a);let d=BA.length();const m=(l1+l2)*.99;if(d>m){BA.multiplyScalar(m/d);d=m;}const ca=cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1);v2.copy(BA).multiplyScalar(1/d);v3.set(px,py,pz);v3.addScaledVector(v2,-v3.dot(v2)).normalize();v4.copy(a).addScaledVector(v2,l1*ca).addScaledVector(v3,l1*sqrt(1-ca*ca));BB.copy(a).add(BA);v1.copy(v4);if(arm)v3.negate();along(R[iu],a,v1);along(R[il],v1,BB);};
    for(let k=0;k<2;k++){const sd=k?1:-1,p=ph+(k?PI:0),up=max(0,sin(p)),dead=o.arm?.[k];j(3+k,1);const S=P[3+k],z=dead?S.z+.30:S.z-.20-.17*cos(p),x=sd*(dead?.30:.24);ik(S,x,.045+(dead?0:up*.05)+g(x,z),z,.272,.262,sd*.9,.5,dead?0:.35,1,3+k,5+k);j(5+k,3+k);j(7+k,5+k);R[7+k].copy(R[5+k]).multiply(q2.setFromAxisAngle(AX,dead?0:-.25));
      j(9+k,0);const B=P[9+k],lame=o.limp>.2&&(o.limpL?k===0:k===1),b=lame?0:.16*(.5+.5*cos(p+PI)),fz=B.z+.79-b;ik(B,sd*(.13+b*.5),.075+g(sd*.13,fz),fz,L1,L2,sd*.9,-.35,-.2,0,9+k,11+k);j(11+k,9+k);j(13+k,11+k);R[13+k].copy(R[11+k]).multiply(q2.setFromAxisAngle(AX,-.75));}
    const c=cos(o.yaw),n=sin(o.yaw);q3.setFromAxisAngle(AY,o.yaw);for(let i=0;i<NB;i++){const p=P[i],x=p.x*s,z=p.z*s;p.set(o.x+x*c+z*n,o.y+p.y*s,o.z-x*n+z*c);R[i].premultiply(q3);}this.spd=0;this.step=0;}
  // into the crowd's texture: rest pose -> world
  // The friends' heads were modelled a little large: grown people are about seven heads tall, these were six and a half. Everything on a head goes with it
  write(d,slot,z0){let o=slot*TW*4;const e=o+(ROW+8)*4+3;d[e]=Math.floor(d[e]+.001)+this.fist; /* old or not, and how far the hands are closed */const hs=z0*(FRIENDS?.93:1);for(let i=0;i<NB;i++){const s=i===HEAD?hs:z0,q=this.R[i],p=this.P[i],j=JOINT[i],x=q.x,y=q.y,z=q.z,w=q.w;const a=(1-2*(y*y+z*z))*s,b=2*(x*y-z*w)*s,c=2*(x*z+y*w)*s,e=2*(x*y+z*w)*s,f=(1-2*(x*x+z*z))*s,g=2*(y*z-x*w)*s,h=2*(x*z-y*w)*s,k=2*(y*z+x*w)*s,l=(1-2*(x*x+y*y))*s;
      d[o]=a;d[o+1]=b;d[o+2]=c;d[o+3]=p.x-a*j[0]-b*j[1]-c*j[2];d[o+4]=e;d[o+5]=f;d[o+6]=g;d[o+7]=p.y-e*j[0]-f*j[1]-g*j[2];d[o+8]=h;d[o+9]=k;d[o+10]=l;d[o+11]=p.z-h*j[0]-k*j[1]-l*j[2];o+=12;}}
}
const BA=V(),BB=V();
// a limb from top to bottom: y up the bone, x the hinge, its front towards v3
function along(q,top,bot){const y=v2.subVectors(top,bot).normalize(),X=v4.crossVectors(y,v3).multiplyScalar(-1).normalize(),zx=X.y*y.z-X.z*y.y,zy=X.z*y.x-X.x*y.z,zz=X.x*y.y-X.y*y.x;m1.set(X.x,y.x,zx,0,X.y,y.y,zy,0,X.z,y.z,zz,0,0,0,0,1);q.setFromRotationMatrix(m1);}
// What a bullet or a car can hit: [part, from, to, radius] in the rest pose
export const HITS=[[HEAD,[0,1.585,-.075],[0,1.675,-.062],.098],[HIPS,[-.06,.92,0],[.06,.92,0],.135],[CHEST,[0,1.12,0],[0,1.33,.005],.155],[UAL,JOINT[UAL],JOINT[FAL],.055],[UAR,JOINT[UAR],JOINT[FAR],.055],[FAL,JOINT[FAL],[-.174,.75,-.005],.048],[FAR,JOINT[FAR],[.174,.75,-.005],.048],[THL,JOINT[THL],JOINT[SHL],.085],[THR,JOINT[THR],JOINT[SHR],.085],[SHL,JOINT[SHL],JOINT[FTL],.062],[SHR,JOINT[SHR],JOINT[FTR],.062]];
