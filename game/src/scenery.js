// What stands about in the Shadow Realm and at the lagoons, all made in Blender (packed by tools/pack_street.*):
//   in the realm    standing stones: in rings with bones in the middle, by the rifts, and alone in the open
//                   and tall sundials on open ground, turned to the black sun: their shadow is a path (shade.js)
//   in both worlds  swamp trees and cattails in the shallows of the Blackwood lagoon and the lake, a stone arch round every rift
//   W.scenery = new Scenery(W, scene, W.stand); .update() every frame, .realm(on) at the change, .repair()
// Near the player a solid thing is a real prop of the stream (pieces of world.js, so it is stood on, hit and broken like any other);
// further off it is only drawn. What clutter.js finds of these kinds (also from the toolbox) is drawn here too.
import {SPEC} from './maps/index.js';
import * as THREE from 'three';
import {patch} from './shaders.js';
import {later,soon} from './late.js';
import {propPieces,SIZE} from './world.js';
import {KIND} from './clutter.js';
import {waterD,lotAt,roadsAt} from './town.js';
import {REALM_SUN} from './sky.js';
const V3=THREE.Vector3,{cos,sin,hypot,PI,min,max,abs,atan2}=Math,M0=new THREE.Matrix4(),Q0=new THREE.Quaternion(),UP=new V3(0,1,0),v0=new V3(),v1=new V3();
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p;
// tone: the picture made lighter, tex: a picture that repeats and serves near and far, near: drawn in full, far: drawn at all, cap: at most so many in full
const SHOW={deadtree:{near:22,far:150,cap:6,tone:1.8},swamptree:{near:30,far:190,cap:6,two:1,tone:2},standstone:{near:18,far:120,cap:10},sundial:{near:42,far:200,cap:2,tex:'sundial'},sundialf:{near:24,far:120,cap:2,tex:'sundial'},bonepile:{near:12,far:62,cap:5},eggsacs:{near:14,far:75,cap:6},riftarch:{near:26,far:210,cap:2},cattails:{near:11,far:85,cap:12,two:1,sway:1},newsstand:{near:24,far:210,cap:2},subway:{near:30,far:210,cap:2},fishboat:{near:42,far:1200,cap:2},tug:{near:50,far:1200,cap:1},dockcrane:{near:60,far:1200,cap:1},cov_barrier:{near:26,far:330,cap:8},cov_pallets:{near:15,far:240,cap:5},cov_dumpster:{near:18,far:260,cap:3},cov_wreck:{near:20,far:330,cap:1}};
// Street pieces that only one map has (SPEC.stands): their pictures are not asked for anywhere else
const ALL={...SHOW}; // what this map has none of is made when somebody puts one down
for(const k of['newsstand','subway','fishboat','tug','dockcrane','cov_barrier','cov_pallets','cov_dumpster','cov_wreck'])if(!SPEC?.stands?.some(s=>s.k===k))delete SHOW[k];
const SITE=36,GONE=48,REACH=max(...Object.values(SHOW).map(s=>s.far)),GLOW={deadtree:0,standstone:1.6,eggsacs:.9,riftarch:2.2};
export class Scenery{
  constructor(W,scene,stand){this.W=W;this.on=false;this.recs=[];this.live=new Set();this.sets={};this.key='';this.at=new V3(1e9,0,0);this.n=0;const M=stand.M,cl=this.cl=stand.clutter,tl=new THREE.TextureLoader();
    const tex=(f,cs)=>{const t=/^sundial/.test(f);if(t)return this.dial?.[f]||((this.dial||={})[f]=later(f,cs,1));if(!/^rift/.test(f))return later(f,cs);return soon('models/'+f+'.webp',cs);};
    this.kind=k=>{const S=SHOW[k]||=ALL[k],m=KIND[k].m,g=M.info.scenery[m]?.glow,ext={key:'scenery'+(S.sway?1:0),vp:'attribute vec4 color2;varying float vAo;\n'+(S.sway?'uniform float uSw;\n':''),vert:'vAo=color2.r;\n'+(S.sway?'{vec3 w_=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float b_=max(0.,transformed.y);b_*=b_*.035;transformed.x+=b_*(sin(uSw*1.7+w_.x*.6+transformed.x*2.)+.4*sin(uSw*3.9+w_.z));transformed.z+=b_*.6*cos(uSw*1.3+w_.z*.7);}\n':''),fp:'varying float vAo;uniform vec3 uGl;\n',nrm:'gAO=vAo;gGlow=uGl*texture2D(roughnessMap,vRoughnessMapUv).r;\n'};
      const c=new THREE.Color(g||'#000');if(!GLOW[k])c.set(0);else c.multiplyScalar(GLOW[k]);const uni={uGl:{value:new V3(c.r,c.g,c.b)}};if(S.sway)uni.uSw=this.sw={value:0};
      const mat=n=>patch(new THREE.MeshStandardMaterial({color:new THREE.Color().setScalar(S.tone||1),map:tex(n+'_c',1),normalMap:tex(n+'_n'),roughnessMap:tex(n+'_r'),metalnessMap:tex(n+'_r'),roughness:1,metalness:1,side:S.two?THREE.DoubleSide:THREE.FrontSide}),'plain',{},uni,ext);
      const mk=(geo,m,cap,mask)=>{const i=new THREE.InstancedMesh(geo,m,cap);i.instanceMatrix.setUsage(THREE.DynamicDrawUsage);i.count=0;i.visible=false;i.frustumCulled=false;i.receiveShadow=true;i.castShadow=mask!==1;i.layers.mask=mask;scene.add(i);return i;};
      const a=mat(S.tex||m),b=S.tex?a:mat(m+'_far'),G=cl.geo(m),F=cl.geo(m+'_far');this.sets[k]={mat:a,near:mk(G,a,S.cap,3),far:mk(F,b,96,1),shade:mk(F,b,96,k==='cattails'?2:12),a:[],b:[]};return this.sets[k];};
    for(const k in SHOW)this.kind(k);this.place();}
  // ---- where everything stands. Always the same places
  place(){const W=this.W,H=(x,z)=>W.ter.h(x,z);let s=77731;const r=()=>(s=s*16807%2147483647)/2147483647,E=SIZE/2-30;
    const add=(k,x,y,z,yaw,o={})=>{const q={k,x,y,z,yaw,s:1,i:'sc'+this.recs.length,...o};q.m=new THREE.Matrix4().compose(v0.set(x,y,z),new THREE.Quaternion().setFromAxisAngle(UP,yaw),v1.set(q.s,q.s,q.s));this.recs.push(q);return q;};
    const open=(x,z,m,w=2.5)=>{if(abs(x)>E||abs(z)>E||waterD(x,z)<w||lotAt(x,z,1.2+m*.3))return false;for(const o of roadsAt(x,z))if(o.e<m*.5+.4)return false;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const t of W.solidGrid.get(((x>>4)+a)+','+((z>>4)+b))||[])if(hypot(t.x-x,t.z-z)<m+.4)return false;for(const q of this.recs)if(abs(q.x-x)<9&&hypot(q.x-x,q.z-z)<m+(q.k==='riftarch'?4.5:1.2))return false;return true;};
    // arches: they look at the nearest road, unless something is in the way of a foot
    for(const f of W.realm?.rifts||[]){const o=roadsAt(f.x,f.z)[0];let yaw=0,b=-1e9;const st=W.town.spawn,near=st&&hypot(st.x-f.x,st.z-f.z)<40,want=near?atan2(st.x-f.x,st.z-f.z):o&&o.x!==undefined?atan2(o.x-f.x,o.z-f.z):r()*6;for(let i=0;i<12;i++){const y=want+(i%2?1:-1)*Math.ceil(i/2)*PI/12;let c=-i*.35;for(const q of[-1,1]){const x=f.x+cos(y)*2.6*q,z=f.z-sin(y)*2.6*q;c-=abs(H(x,z)-f.y)*2;for(let a=-1;a<=1;a++)for(let e=-1;e<=1;e++)for(const t of W.solidGrid.get(((x>>4)+a)+','+((z>>4)+e))||[])if(hypot(t.x-x,t.z-z)<1.5)c-=5;if(lotAt(x,z,.9))c-=6;for(const d of roadsAt(x,z))if(d.e<.9)c-=6;}if(c>b){b=c;yaw=y;}}
      f.yaw=yaw;let y=f.y;for(const q of[-1,1])y=min(y,H(f.x+cos(yaw)*2.6*q,f.z-sin(yaw)*2.6*q));add('riftarch',f.x,max(y,f.y-.7),f.z,yaw,{solid:1});}
    for(const s of SPEC?.stands||[]){const n=sin(s.yaw),c=cos(s.yaw);add(s.k,s.x,s.y??(s.k==='subway'?H(s.x+c*3.5,s.z-n*3.5):H(s.x,s.z)),s.z,s.yaw,{solid:s.r||1});}
    // shallows: go outward from deep water until it is as deep as wanted
    const shore=(cx,cz,a,y,deep,R)=>{for(let q=2;q<R;q+=.4){const x=cx+cos(a)*q,z=cz+sin(a)*q;if(waterD(x,z)<0&&y-H(x,z)<deep&&q>3)return{x,z,d:y-H(x,z)};}return null;},wt=W.town.water,bl=wt?.lagoons?.find(l=>l.id==='black'),lk=wt?.lake;
    const wade=(c,R,trees,reeds,arcs)=>{const T=[];for(let i=0;i<trees*6&&T.length<trees;i++){const a=arcs?arcs[i%arcs.length]+(r()-.5)*.35:i/trees*2*PI+r()*.7,p=shore(c.x,c.z,a,c.y,.35+r()*.7,R);if(!p||T.some(t=>hypot(t.x-p.x,t.z-p.z)<7))continue;let ok=1;for(const o of roadsAt(p.x,p.z))if(o.e<4)ok=0;if(!ok)continue;T.push(p);add('swamptree',p.x,c.y,p.z,r()*6.28,{solid:1,s:.85+r()*.4});}
      let n=0;for(let i=0;i<reeds*5&&n<reeds;i++){const a=arcs?arcs[i%arcs.length]+(r()-.5)*.5:r()*6.28,p=shore(c.x,c.z,a,c.y,r()*.42,R);if(!p)continue;for(let j=0,m=1+r()*3|0;j<m&&n<reeds;j++){const x=p.x+(r()-.5)*2.4*(j?1:0),z=p.z+(r()-.5)*2.4*(j?1:0),d=c.y-H(x,z);if(d<-.12||d>.6||roadsAt(x,z).some(o=>o.e<1.5))continue;n++;const q=add('cattails',x,min(c.y,H(x,z)+.5),z,r()*6.28,{s:.8+r()*.45}),key=(x>>3)+','+(z>>3);(W.underGrid.get(key)||W.underGrid.set(key,[]).get(key)).push({x,z,y:q.y,r:.8,s:q.s,snd:'foliage',k:'reed'});}}};
    if(bl)wade(bl,46,7,46);if(lk&&!SPEC?.noReeds)wade({x:lk.x,z:lk.z,y:lk.y},260,11,70,[.5,1.1,2.4,3.6,4.9]);
    // the realm: rings of stones first, they need room
    for(let i=0,n=0;i<4000&&n<4;i++){const x=(r()-.5)*2*E*.8,z=(r()-.5)*2*E*.8,y=H(x,z);let ok=1;for(let j=0;j<8&&ok;j++){const a=j/8*2*PI,X=x+cos(a)*5.4,Z=z+sin(a)*5.4;ok=open(X,Z,1.4)&&abs(H(X,Z)-y)<1.1;}if(!ok||!open(x,z,2))continue;n++;add('bonepile',x,y,z,r()*6,{solid:1,dark:1});for(let j=0;j<8;j++){if(j===5)continue;const a=j/8*2*PI,X=x+cos(a)*5.4,Z=z+sin(a)*5.4;add('standstone',X,H(X,Z)-r()*.35,Z,PI/2-a+(r()-.5)*.4,{solid:1,dark:1,s:.95+r()*.3});}}
    for(const f of W.realm?.rifts||[])for(let i=0,n=0;i<40&&n<3;i++){const a=r()*6.28,d=5.5+r()*5,x=f.x+cos(a)*d,z=f.z+sin(a)*d;if(abs(sin(a-(PI/2-f.yaw)))<.55||!open(x,z,1.6))continue;n++;add('standstone',x,H(x,z)-r()*.3,z,r()*6.28,{solid:1,dark:1,s:.9+r()*.3});}
    // sundials, where it is a long way from one house to the next. The blade leans away from the black sun, broad side to it
    {const a=REALM_SUN[1]*PI/180,ux=-sin(a),uz=cos(a),yaw=atan2(-ux,-uz),D=[];for(let i=0;i<14000&&D.length<40;i++){const x=(r()-.5)*2*E,z=(r()-.5)*2*E,k=D.length%3===2?'sundialf':'sundial',m=k==='sundial'?3.4:2.2;if(D.some(q=>hypot(q.x-x,q.z-z)<46)||!open(x,z,m,4))continue;const y=H(x,z);let ok=1;for(let j=0;j<8&&ok;j++){const b=j*PI/4;ok=abs(H(x+cos(b)*m,z+sin(b)*m)-y)<.45;}for(let j=1;j<6&&ok;j++)ok=!lotAt(x-ux*j*4,z-uz*j*4,1)&&waterD(x-ux*j*4,z-uz*j*4)>1;for(let j=-4;j<6&&ok;j++){const X=x-ux*j*4,Z=z-uz*j*4;for(let e=-1;e<=1&&ok;e++)for(let f=-1;f<=1&&ok;f++)for(const t of W.solidGrid.get(((X>>4)+e)+','+((Z>>4)+f))||[])if(t.tree!==undefined&&hypot(t.x-X,t.z-Z)<6.5){ok=0;break;}}if(!ok)continue;D.push(add(k,x,y,z,yaw+(k==='sundial'?0:(r()-.5)*.5),{solid:1,dark:1}));}}
    const scatter=(k,n,m,sz)=>{for(let i=0,c=0;i<n*14&&c<n;i++){const x=(r()-.5)*2*E,z=(r()-.5)*2*E;if(!open(x,z,m))continue;const y=H(x,z);if(abs(H(x+1,z)-H(x-1,z))+abs(H(x,z+1)-H(x,z-1))>1.6)continue;c++;add(k,x,y-.05,z,r()*6.28,{solid:1,dark:1,s:sz[0]+r()*sz[1]});}};
    scatter('standstone',210,1.8,[.9,.75]); // each throws a long shadow to hide in where there is no house
    this.grid=new Map();for(const q of this.recs){const k=(q.x>>6)+','+(q.z>>6);(this.grid.get(k)||this.grid.set(k,[]).get(k)).push(q);}}
  // ---- real props close by
  make(q){const o=propPieces({k:q.k},q.i);if(q.s!==1)for(const p of o.pieces){p.p=p.p.map(v=>v*q.s);p.s=p.s.map(v=>v*q.s);}if(q.dead)return;const B=this.W.stream.prop(q,o,1);B.scen=q;this.live.add(q);return B;}
  drop(q){const B=q.B,W=this.W;this.live.delete(q);if(!B)return;W.stream.unprop(q);W.near=(W.near||[]).filter(b=>b!==B);}
  realm(on){this.on=on;this.key='';for(const q of[...this.live])if(q.dark&&!on)this.drop(q);}
  // The stream has thrown out everything that was put down later, ours too
  repair(){this.live.clear();for(const q of this.recs){q.dead=null;q.B=null;}this.key='';}
  each(x,z,R,f){const a=(x-R)>>6,b=(x+R)>>6,c=(z-R)>>6,d=(z+R)>>6;for(let i=a;i<=b;i++)for(let j=c;j<=d;j++)for(const q of this.grid.get(i+','+j)||[])if(!q.dark||this.on)f(q,hypot(q.x-x,q.z-z));}
  update(){const W=this.W,c=W.cam.position,P=(W.drive?W.drive.pos:W.player.p);if(this.sw)this.sw.value=W.t;const J=W.jumped||hypot(c.x-this.at.x,c.z-this.at.z)>40;
    if(this.n++%8===0||J){for(const q of[...this.live])if(!q.B||q.B.out||hypot(q.x-P.x,q.z-P.z)>max(GONE,q.solid+12))this.drop(q);let n=J?99:2;this.each(P.x,P.z,150,(q,d)=>{if(d<max(SITE,q.solid)&&q.solid&&!q.dead&&!q.B&&n>0){n--;this.make(q);}});}
    let k=(this.on?1:0)+':'+this.live.size;for(const B of this.cl.own)k+=','+(B.cid||(B.cid='o'+ID++))+(B.thing?Math.round(B.x*10)+'_'+Math.round(B.z*10):'');if(k===this.key&&hypot(c.x-this.at.x,c.z-this.at.z)<1.5)return;this.key=k;this.at.copy(c);this.fill(c);}
  fill(c){const Z=this.sets;for(const k in Z)Z[k].a.length=Z[k].b.length=0;const put=(k,m,d)=>{const L=Z[k]||ALL[k]&&this.kind(k);if(L)L.a.push({m,d});},own=new Set();
    for(const B of this.cl.own){if(!B.mm||B.out)continue;if(B.scen)own.add(B.scen);put(B.ps[0].mk.k,B.mm,hypot(B.x-c.x,B.z-c.z));}
    this.each(c.x,c.z,REACH,(q,d)=>{if(d<SHOW[q.k].far&&!own.has(q)&&!(q.dead&&q.dead.some(v=>v))&&!(q.B&&q.B.dead?.some(v=>v)))put(q.k,q.m,d);});
    for(const k in Z){const S=Z[k],K=SHOW[k];S.a.sort((p,q)=>p.d-q.d);let n=0,f=0,h=0;for(const o of S.a){if(o.d<K.near&&n<K.cap)S.near.setMatrixAt(n++,o.m);else if(f<96)S.far.setMatrixAt(f++,o.m);if(o.d<110&&h<96)S.shade.setMatrixAt(h++,o.m);}for(const[m,v]of[[S.near,n],[S.far,f],[S.shade,h]]){if(!v&&!m.count)continue;m.count=v;m.visible=v>0;m.instanceMatrix.needsUpdate=true;}}
    this.W.prims.fresh=1;}
}
let ID=0;
