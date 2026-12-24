// Creatures of the shadow realm: ten kinds, each one skinned mesh with its own clips (tools/creatures). The town never makes
// them by itself: they come from the toolbox, /creature, or realm(true). A kind is only loaded when it is first wanted.
//   W.creatures.spawn(kind,x,z,{y,yaw,pack,still})  remove(c)  clear()  realm(on)  preload(kinds)  set(on)  list  KINDS  max
import * as THREE from 'three';
import {patch} from './shaders.js';
import {RAPIER} from './physics.js';
import {Feet} from './feet.js';
import {loadBytes,unstep} from './blob.js';
import {lotAt,roadsAt} from './town.js';
import {waterD,waterY,forestAt,SIZE} from './townapi.js';
const {random,min,max,hypot,abs,sin,cos,PI,atan2,sqrt,exp}=Math,V3=THREE.Vector3,cl=(v,a=0,b=1)=>min(b,max(a,v)),R=(a,b)=>a+random()*(b-a),pick=a=>a[random()*a.length|0],wrap=a=>a-2*PI*Math.floor((a+PI)/(2*PI)),UP=new V3(0,1,0),DN={x:0,y:-1,z:0};
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p;
// hp; dmg of a blow to a player with 1; reach; r half width; see: how far it notices; bash: what it does to doors and walls; m: mass against shoves
export const KINDS={
  walker:{name:'Hollow Walker',hp:150,dmg:.24,reach:1.75,r:.38,see:60,bash:16,m:1,place:'street',weak:'head',hint:'It stands still while you watch it. Its open head is soft'},
  hound:{name:'Shade Hound',hp:65,dmg:.12,reach:1.7,r:.42,see:55,bash:5,m:.6,weak:'head',hint:'They come in threes, one at a time. Hit the head',place:'forest',pack:3},
  wraith:{name:'Veil Wraith',hp:100,dmg:.2,reach:1.9,r:.35,see:50,bash:0,m:.4,weak:'head',hint:'It hates your flashlight',place:'open',col:[.5,.7,1]},
  lurker:{name:'Mire Lurker',hp:190,dmg:.28,reach:2.1,r:.55,see:16,bash:8,m:1.4,weak:'lure',hint:'Shoot out its lamp to blind it',place:'water'},
  weaver:{name:'Weaver',hp:140,dmg:.18,reach:2.3,r:.75,see:45,bash:8,m:1,weak:'abdomen',hint:'It climbs, and it drops. Burst the belly',place:'street'},
  warden:{name:'Antlered Warden',hp:560,dmg:.4,reach:2.55,r:.62,see:60,bash:120,m:4,weak:'heart',hint:'Slow to turn. Shoot the fire in its chest',place:'forest'},
  dragger:{name:'Dragger',hp:85,dmg:.16,reach:1.6,r:.4,see:45,bash:8,m:.7,weak:'head',hint:'It rests between rushes. Strike then',place:'street'},
  watcher:{name:'Watcher',hp:170,dmg:.16,reach:2.4,r:.6,see:42,bash:0,m:1,weak:'head',hint:'Its stare slows you. Shoot the eye shut',place:'open'},
  brute:{name:'Maw Brute',hp:460,dmg:.34,reach:2.1,r:.75,see:50,bash:140,m:4,weak:'mouth',hint:'Step aside when it charges. Hit the open mouth',place:'open'},
  leviathan:{name:'Lagoon Leviathan',hp:680,dmg:.45,reach:4.6,r:.7,see:40,bash:60,m:9,weak:'head',hint:'Stay away from the edge',place:'water'}};
export const NAMES=Object.keys(KINDS);
const FX={glow:.8},RY=new RAPIER.Ray({x:0,y:0,z:0},{x:0,y:0,z:1});

// ------------------------------------------------------------------ files
const lib={};
export function loadKind(k){return lib[k]||(lib[k]=read(k).catch(e=>{delete lib[k];throw e;}));}
async function read(kind){
  const b=await loadBytes(`cr_${kind}.png`),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),d=b.subarray(4+n),A=THREE.BufferAttribute;
  const geo=m=>{const far=m.z===21,v=unstep(d.subarray(m.v,m.v+m.n*m.z),m.z),D=new DataView(v.buffer),N=m.n,P=new Float32Array(N*3),No=new Int8Array(N*4),SI=new Uint8Array(N*4),SW=new Uint8Array(N*4),T=far?null:new Uint16Array(N*2),C=far?new Uint8Array(N*4):new Uint8Array(N);
    for(let i=0;i<N;i++){const o=i*m.z;for(let a=0;a<3;a++){P[i*3+a]=D.getInt16(o+a*2,true)/32767*m.s;No[i*4+a]=D.getInt8(o+6+a);}for(let a=0;a<4;a++){SI[i*4+a]=v[o+9+a];SW[i*4+a]=v[o+13+a];}
      if(far)for(let a=0;a<4;a++)C[i*4+a]=v[o+17+a];else{T[i*2]=D.getUint16(o+17,true);T[i*2+1]=D.getUint16(o+19,true);C[i]=v[o+21];}}
    const g=new THREE.BufferGeometry(),x=unstep(d.subarray(m.x,m.x+m.i*2),2);g.setAttribute('position',new A(P,3));g.setAttribute('normal',new A(No,4,true));g.setAttribute('skinIndex',new A(SI,4));g.setAttribute('skinWeight',new A(SW,4,true));if(far)g.setAttribute('aFar',new A(C,4,true));else{g.setAttribute('uv',new A(T,2,true));g.setAttribute('aAo',new A(C,1,true));}g.setIndex(new A(new Uint16Array(x.buffer),1));return g;};
  const clips={},off=Object.fromEntries(H.bones.map(o=>[o.name,o.offset]));
  for(const k in H.clips){const c=H.clips[k],K=c.k,q=unstep(d.subarray(c.q,c.q+c.b.length*K*8),8),D=new DataView(q.buffer),t=Float32Array.from({length:K},(_,i)=>c.duration*i/(K-1)),tr=[];
    c.b.forEach((n,j)=>{const v=new Float32Array(K*4);for(let i=0;i<v.length;i++)v[i]=D.getInt16((j*K*4+i)*2,true)/32767;tr.push(new THREE.QuaternionKeyframeTrack(n+'.quaternion',t,v));});
    for(const n in c.p)tr.push(new THREE.VectorKeyframeTrack(n+'.position',t,Float32Array.from(c.p[n],(v,i)=>v+off[n][i%3])));clips[k]=Object.assign(new THREE.AnimationClip(k,c.duration,tr),{stride:c.stride,hit:c.hitTime});}
  if(!clips.run)clips.run=clips.walk;if(!clips.hurt)clips.hurt=null;
  const K={kind,H,near:geo(H.mesh.near),far:geo(H.mesh.far),clips,pics:0};K.near.computeBoundingBox();const bb=K.near.boundingBox;K.R=bb.getSize(new V3()).length()*.5+1;K.C=bb.getCenter(new V3());
  const tx=(s,cs)=>{const t=new THREE.TextureLoader().load(url(`models/cr_${kind}_${s}.webp`),()=>{K.pics++;});t.flipY=true;t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t;};K.c=tx('c',1);K.n=tx('n');K.m=tx('m');
  return K;}
const ASH='if(uAsh>0.){float q=vn(vRp.xy*9.+vRp.z*7.)*.6+vn(vRp.zy*31.+vRp.x*23.)*.4;if(q<uAsh*1.05)discard;float e=smoothstep(uAsh*1.05+.16,uAsh*1.05,q);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),min(1.,uAsh*2.+e));totalEmissiveRadiance+=vec3(1.6,.35,.06)*pow(e,5.)*uGl;}\n';
const VP='varying vec3 vRp;\n',SAW={};
const NEAR={key:'creature',vp:VP+'attribute float aAo;varying float vAo;\n',vert:'vAo=aAo;vRp=position;\n',fp:VP+'varying float vAo;uniform float uAsh,uGl;\n',nrm:'gAO=vAo;gRough=clamp(texture2D(normalMap,vNormalMapUv).b*.85+.15,.24,1.);gMetal=0.;\n'+ASH};
const FAR={key:'creaturefar',vp:VP+'attribute vec4 aFar;varying vec4 vFar;\n',vert:'vFar=aFar;vRp=position;\n',fp:VP+'varying vec4 vFar;uniform float uAsh,uGl;\n',nrm:'diffuseColor.rgb=vFar.rgb*vFar.rgb*.82;totalEmissiveRadiance*=vFar.a;gRough=.72;gMetal=0.;\n'+ASH};

// ------------------------------------------------------------------ one creature
let ids=0;const v1=new V3(),v2=new V3(),v3=new V3(),v4=new V3(),q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),e1=new THREE.Euler();
class Creature{
  constructor(M,kind,x,z,o){this.M=M;this.W=M.W;this.t='creature';this.kind=kind;this.K=KINDS[kind];this.id=ids++;this.x=this.px=x;this.z=this.pz=z;this.y=this.py=o.y??M.floor(x,z);this.yaw=this.pyaw=o.yaw??R(-PI,PI);this.vx=this.vz=this.vy=0;this.hp=this.K.hp;this.state='idle';this.st=0;this.age=0;this.think=R(0,.2);this.home={x,z};this.s=o.s||R(.95,1.06);this.still=o.still;this.mine=o.mine??1;this.pack=o.pack||null;this.side=random()<.5?-1:1;this.pos=new V3(x,this.y+1,z);this.wait=R(1,4);this.voice=R(2,7);this.anim=null;this.ash=0;this.fl=[];this.head=0;this.tilt=0;this.cd=0;this.step_=0;this.wob=R(0,9);this.seen=0;this.sub=0;}
  get dead(){return this.hp<=0;}
  // the body arrives when its files are there
  body(L){this.L=L;const M=this.M,H=L.H,g=this.g=new THREE.Group();g.name='creature '+this.kind;const B=this.B={},bs=H.bones.map(b=>{const n=new THREE.Bone();n.name=b.name;n.position.set(...b.offset);(b.parent?B[b.parent]:g).add(n);return B[b.name]=n;});this.bs=bs;g.updateMatrixWorld(true);const sk=this.sk=new THREE.Skeleton(bs);
    this.u={uAsh:{value:0},uGl:{value:1}};const D=H.double?THREE.DoubleSide:THREE.FrontSide,em=new THREE.Color(...(H.glow||[0,0,0]));
    this.mn=patch(new THREE.MeshStandardMaterial({map:L.c,normalMap:L.n,emissiveMap:L.m,emissive:em,roughness:1,metalness:0,side:D}),'plain',{CREATURE:1},this.u,NEAR);this.mn.defines.USE_PACKED_NORMALMAP='';this.mf=patch(new THREE.MeshStandardMaterial({emissive:em,roughness:1,metalness:0,side:D}),'plain',{CREATURE:1},this.u,FAR);
    const mk=(geo,mat)=>{const m=new THREE.SkinnedMesh(geo,mat);g.add(m);m.bind(sk,new THREE.Matrix4());m.castShadow=m.receiveShadow=true;m.layers.mask=M.W.q.low?3:7;m.boundingSphere=new THREE.Sphere(L.C.clone(),L.R*1.35);m.visible=false;return m;};this.near=mk(L.near,this.mn);this.far=mk(L.far,this.mf);
    this.mix=new THREE.AnimationMixer(g);this.act={};for(const k in L.clips)if(L.clips[k]){const a=this.act[k]=this.mix.clipAction(L.clips[k]);if(/attack|hurt|die|rise/.test(k)){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true;}}
    this.caps=H.capsules.map(c=>({b:B[c.bone],a:new V3(...c.a),z:new V3(...c.b),r:c.r,k:c.k,part:c.part,A:new V3(),Z:new V3(),bone:c.bone})).filter(c=>c.b);this.hd=B.head||B.neck;this.lure=H.lure&&B[H.lure];M.W.scene.add(g);if(this.state!=='die')this.play(this.K.place==='water'&&this.act.swim&&this.sub?'swim':'idle',0);else this.play('die',0);if(!this.fly_)this.feet=new Feet(this);this.pose(0,1);}
  play(n,f=.22,rate=1){const a=this.act?.[n];if(!a){return null;}if(this.anim===a){a.timeScale=rate;return a;}a.reset();a.timeScale=rate;a.enabled=true;a.setEffectiveWeight(1);a.play();if(this.anim)a.crossFadeFrom(this.anim,f,false);if(this.anim&&f===0)this.anim.stop();this.anim=a;this.an=n;return a;}
  dur(n){return this.L?.clips[n]?.duration??1;}
  say(what,v=1){const n=`mon_${this.kind}_${what}`,s=this.W.sfx;if(!s?.meta?.has(n))return;s.play(n,{p:this.pos.clone(),v,rate:R(.94,1.06)*(1.04-(this.s-1))});}
  dist(p){return hypot(p.x-this.x,p.z-this.z);}
  // ---- moving: feelers in front, slide along what is touched, stand on what is below
  clear(a,d,h=.75){const y=this.y+h*(this.K===KINDS.dragger?.55:1);return this.M.hit(this.x,y,this.z,-sin(a),0,-cos(a),d);}
  steer(tx,tz,sp,dt,turn=5){const want=atan2(-(tx-this.x),-(tz-this.z));if((this.think-=dt)<0||this.go==null){this.think=.16+random()*.05;const L=min(3.2,max(1.3,sp*.7))+this.K.r,far=hypot(tx-this.x,tz-this.z);let best=0,bs=-9;this.block=null;
      for(const o of[0,.5,-.5,1.05,-1.05,1.7,-1.7]){const h=o===0||bs<.75?this.clear(want+o,min(L,far+.3),this.ghost?2.1:.75):null;let c=1;if(o===0)this.block=h&&h.t<this.K.r+.75?h:null;if(h)c=cl((h.t-this.K.r)/L);if(this.W.people?.hitOb(this.x-sin(want+o)*1.2,this.z-cos(want+o)*1.2,this.K.r*.7))c*=.5;if(!this.wet&&this.kind!=='lurker'&&!this.fly&&waterD(this.x-sin(want+o)*2,this.z-cos(want+o)*2)<-.6)c*=.3;const s=c*(1-abs(o)*.17)+(Math.sign(o)===this.side?.06:0);if(s>bs+1e-3){bs=s;best=o;}if(o===0&&c>.98)break;}
      if(best)this.side=Math.sign(best);this.go=best;}
    const a=want+this.go,k=wrap(a-this.yaw);this.yaw=wrap(this.yaw+cl(k,-turn*dt,turn*dt)*min(1,.35+abs(k)));const v=sp*cl(1.25-abs(k)*.75,.12,1);this.vx+=(-sin(this.yaw)*v-this.vx)*min(1,7*dt);this.vz+=(-cos(this.yaw)*v-this.vz)*min(1,7*dt);}
  face(p,dt,turn=5){const k=wrap(atan2(-(p.x-this.x),-(p.z-this.z))-this.yaw);this.yaw=wrap(this.yaw+cl(k,-turn*dt,turn*dt)*min(1,.3+abs(k)));return abs(k);}
  stop(dt,k=8){const f=exp(-k*dt);this.vx*=f;this.vz*=f;}
  move(dt){const M=this.M;let mx=this.vx*dt,mz=this.vz*dt;const l=hypot(mx,mz),near=this.dn<46;this.touch=null;
    if(this.sub||this.kind==='leviathan'){const nx=this.x+mx,nz=this.z+mz,m=this.kind==='leviathan'?-1.3:-.5;if(waterD(nx,nz)<m||waterD(nx,nz)<waterD(this.x,this.z)){this.x=nx;this.z=nz;}else{this.vx*=.5;this.vz*=.5;}return;}
    if(l>1e-5&&near){const r=this.K.r,dx=mx/l,dz=mz/l;for(const h of this.ghost?[2.1]:this.kind==='dragger'?[.45]:[.5,1.15]){const q=M.hit(this.x,this.y+h,this.z,dx,0,dz,r+l);if(!q)continue;this.touch=q;const n=q.n,d=mx*n.x+mz*n.z,g=q.t-r;if(d<0){const u=hypot(n.x,n.z)||1,nx=n.x/u,nz=n.z/u,e=mx*nx+mz*nz;mx-=nx*(e-min(0,-g*.0));mz-=nz*e;if(g<0){mx+=nx*min(.06,-g);mz+=nz*min(.06,-g);}}}
      const sx=mx,sz=mz,l2=hypot(sx,sz);if(l2>1e-5&&this.touch){const q=M.hit(this.x,this.y+.6,this.z,sx/l2,0,sz/l2,r*.8+l2);if(q)mx=mz=0;}}
    this.x+=mx;this.z+=mz;if(!this.ghost){const o=this.W.people?.hitOb(this.x,this.z,this.K.r*.55);if(o&&o.r<.9){const d=hypot(this.x-o.x,this.z-o.z)||1,p=o.r+this.K.r*.55-d;this.x+=(this.x-o.x)/d*p;this.z+=(this.z-o.z)/d*p;}}
    const S=SIZE/2-4;this.x=cl(this.x,-S,S);this.z=cl(this.z,-S,S);
    let f=M.floor(this.x,this.z);if(near){const q=M.hit(this.x,this.y+.75,this.z,0,-1,0,1.9,1);if(q&&q.p.y>f)f=q.p.y;}
    if(this.fly){const w=waterD(this.x,this.z)<0?waterY(this.x,this.z)??f:f;this.y+=(max(f,w)-this.y)*min(1,2.5*dt);return;}
    if(this.kind==='lurker'&&waterD(this.x,this.z)<-.4)f=max(f,(waterY(this.x,this.z)??f)-.45);
    const g=f-this.y;if(g<-.5||this.vy>0||this.air){this.air=1;this.vy-=14*dt;this.y+=this.vy*dt;if(this.y<=f){this.y=f;if(this.vy<-4){M.W.fx.dust(v1.set(this.x,f+.1,this.z),8,.8);M.thud(this,cl(-this.vy/9));this.wait=.4;}this.vy=0;this.air=0;}}else this.y+=g*min(1,12*dt);}
  // ---- blows it takes. Called with the same words as for people
  ent(i){const c=this.caps[i];return{t:'creature',c:this,part:c.part,snd:'flesh',hurt:(d,p,dir,_,o)=>{let k=c.k||1,weak=c.part===this.K.weak;
      // the fire behind the ribs shows from the front only, a mouth has to be open, and light makes a wraith solid
      if(this.kind==='warden'&&c.part==='body'&&/spine|chest/.test(c.bone)&&dir&&-(dir.x*sin(this.yaw)+dir.z*cos(this.yaw))<-.35){k=2.3;weak=true;}
      if(this.kind==='weaver'&&weak)k=2.2;if(this.kind==='brute'&&weak&&(this.charge||this.state==='attack'))k=3.2;if(this.kind==='wraith')k*=this.lit>this.W.t?1:.55;
      this.hurt(d*k,p,dir,o,c,weak);if(weak&&!this.dead&&d>15){if(this.kind==='watcher'){this.shut=this.W.t+4;this.gaze=0;}if(this.kind==='lurker'&&!this.blind){this.blind=this.W.t+6;this.set('hurt');this.play('hurt',.06);}}}};}
  hurt(d,p,dir,o={},c,weak){if(this.dead)return;const W=this.W;this.hp-=d;this.angry=1;this.passive=0;if(weak)this.ow=(this.ow||0)+d*.6;this.alert=W.t;const s=cl(d/60,.15,1)*(weak?1.5:1);this.M.ichor(p||this.pos,dir||UP,s);if(c&&dir)this.fl.push({b:c.b,x:dir.z,z:-dir.x,a:cl(d/70,.08,.5)/sqrt(this.K.m),t:0});if(this.fl.length>5)this.fl.shift();
    if(dir&&!this.sub){const k=cl(d/30,.1,4)/this.K.m;this.vx+=dir.x*k;this.vz+=dir.z*k;}
    if(this.hp<=0)return this.die(dir);if((this.vt||0)<W.t){this.vt=W.t+.45;this.say('hurt',.6+s*.4);}
    if((this.ow=(this.ow||0)*.8+d)>this.K.hp*.2&&W.t>(this.stag||0)&&this.state!=='rise'){this.ow=0;this.stag=W.t+2.4;this.set('hurt');this.play('hurt',.06);}
    if(this.pack)for(const q of this.pack)q.alert=W.t,q.angry=1;}
  die(dir){this.hp=0;this.set('die');this.play('die',.12);this.say('die');if(this.pack)this.pack=this.pack.filter(q=>q!==this);this.M.killed(this);}
  set(s){this.state=s;this.st=0;}
  // ---- a blow it gives
  hitPlayer(k=1,push=2){const W=this.W,P=W.player,d=v1.set(P.p.x-this.x,0,P.p.z-this.z).normalize();this.M.strikePlayer(this.K.dmg*k*(W.drive?.5:1),d,push,this);}
  hitThing(q,k=1){const W=this.W,e=q?.e,b=this.K.bash*k;if(!e||!b)return;const d=v2.set(-sin(this.yaw),.05,-cos(this.yaw)).clone();this.M.say(e,q.p,min(1,b/60));if(e.t==='door')this.M.api.hitDoor(e,b,q.p,d,2+b/40);else if(e.t==='piece'){if(b>30||e.p.g||e.p.snd==='wood'&&!/^(wall|floor|roof)$/.test(e.p.sup||''))W.des.hit(e,b,q.p,d,2+b/40);if(b>60)for(let i=0;i<3;i++){const a=this.yaw+R(-.4,.4),u=this.M.hit(this.x,this.y+R(.5,2.2),this.z,-sin(a),0,-cos(a),this.K.reach+.6);if(u?.e?.t==='piece')W.des.hit(u.e,b,u.p,d,3);}}
    else if(e.t==='car'){W.wakeCar(e.v);W.hurtCar(e.v,b*1.2,q.p,d);e.v.body3.applyImpulseAtPoint({x:d.x*b*26,y:b*9,z:d.z*b*26},q.p,true);}else if(e.t==='debris'&&e.body){W.des.free(e);e.body.applyImpulse({x:d.x*e.mass*4,y:e.mass*2,z:d.z*e.mass*4},true);}}
  attack(then){this.set('attack');this.hitAt=(this.L?.clips.attack.hit??.5);this.play('attack',.1);this.then=then;this.say('attack');}
  // ------------------------------------------------ thinking
  update(dt){const W=this.W,M=this.M,T=M.target(this),P=T?.p;this.age+=dt;this.st+=dt;this.cd-=dt;this.px=this.x;this.py=this.y;this.pz=this.z;this.pyaw=this.yaw;const C=W.cam.position;this.dn=hypot(this.x-C.x,this.z-C.z);this.fly=!!this.L?.H.floats||/wraith|watcher/.test(this.kind);this.ghost=this.kind==='wraith';
    if(this.state==='die'){this.stop(dt,3);if(this.st<1.5)this.move(dt);else if(!this.sub&&this.kind!=='leviathan'){const f=M.floor(this.x,this.z);if(this.y>f+.6)this.move(dt);}const L=this.dur('die');if(this.st>L+3.2){this.ash=max(this.ash,min(1,(this.st-L-3.2)/3.4));if(random()<.5&&this.dn<50){const b=this.caps?.[random()*this.caps.length|0];b&&W.fx.p(v1.copy(b.A).lerp(b.Z,random()),{x:R(-.2,.2),y:R(.3,1),z:R(-.2,.2)},{size:R(.03,.09),grow:.4,life:R(1,2.2),col:[.05,.045,.05],a:.8,g:-.2});}}if(this.ash>=1)this.gone=1;return;}
    if(this.burn){this.hp-=dt*this.K.hp/5.5;if(random()<dt*26){const b=this.caps?.[random()*this.caps.length|0];b&&W.fx.p(v1.copy(b.A).lerp(b.Z,random()),{x:R(-.3,.3),y:R(.6,1.7),z:R(-.3,.3)},{size:R(.06,.16),grow:2,life:R(.8,1.9),col:[.05,.045,.05],a:.7,g:-.3});}this.ash=min(.42,this.ash+dt*.07);if(this.hp<=0){this.die(null);return;}}
    this.voice-=dt;if(this.voice<0&&this.state!=='attack'){this.voice=R(6,17);if(this.dn<60&&W.t-(M.lastIdle||-9)>2.2){M.lastIdle=W.t;this.say('idle',.8);}}
    const dp=P?hypot(P.x-this.x,P.z-this.z):1e9,dy=P?P.y-this.y:0;this.dp=dp;
    if(P&&(this.sight=(this.sight||0)-dt)<0){this.sight=.3+random()*.1;this.sees=dp<this.K.see&&(dp<7||M.los(this,P));if(this.sees||T.noise>.9&&dp<this.K.see*1.6){if(!this.passive&&(!this.alert||W.t-this.alert>14)){if(!this.pack||W.t-(this.pack.cry||-9)>2){if(this.pack)this.pack.cry=W.t;this.say('alert');}M.hint(this,dp);}this.alert=W.t;this.lx=P.x;this.lz=P.z;}}
    if(this.passive&&P&&(dp<11||T.noise>.9&&dp<26))this.passive=0;const hunt=P&&!this.passive&&!(this.blind>W.t)&&!this.burn&&this.alert!=null&&W.t-this.alert<(M.on?30:14)&&!this.still;
    if(this.state==='hurt'){this.stop(dt,5);if(this.st>this.dur('hurt')*.9)this.set('idle');this.move(dt);return;}
    if(this.state==='attack'){this.struck(dt,P,dp,dy);return;}
    this[this.kind](dt,hunt?P:null,dp,dy,T);if(this.gone)return;this.move(dt);this.gait(dt);}
  struck(dt,P,dp,dy){const h=this.hitAt,lunge=/hound|dragger|weaver/.test(this.kind);if(P&&this.st<h*1.05&&!this.wreck_)this.face(P,dt,this.K.m>2?2.4:6);
    if(this.kind==='leviathan'||this.sub){this.stop(dt);}else if(lunge&&this.st>h*.45&&this.st<h*1.1){const v=dp>this.K.reach*.62?5.5:dp<.9?-1:.4;this.vx=-sin(this.yaw)*v;this.vz=-cos(this.yaw)*v;}else this.stop(dt,this.st<h?3:7);
    if(h&&this.st>=h){this.hitAt=0;const q=this.wreck_;this.wreck_=null;if(q)this.hitThing(q);else if(P){const a=abs(wrap(atan2(-(P.x-this.x),-(P.z-this.z))-this.yaw));if(dp<this.K.reach+.35&&a<1&&abs(dy)<(this.kind==='leviathan'?5:this.L?.H.height||2)&&!this.M.between(this,P)){this.hitPlayer(1,this.K.m>2?5:2);if(this.kind==='weaver')this.M.slow(.4,1.6);}
        else if(this.K.bash>60){const u=this.M.hit(this.x,this.y+1.1,this.z,-sin(this.yaw),0,-cos(this.yaw),this.K.reach);if(u)this.hitThing(u);}if(this.K.m>2&&this.kind!=='leviathan'){this.M.thud(this,1);}if(this.kind==='leviathan')this.W.splash(v1.set(this.x-sin(this.yaw)*3,waterY(this.x,this.z)??this.y,this.z-cos(this.yaw)*3).clone(),1);}}
    this.move(dt);if(this.st>this.dur('attack')*.97){this.cd=R(.5,1.2)*(this.K.m>2?1.4:1);this.set('idle');this.then?.();this.then=null;}}
  // walk, run or stand by how fast it really goes, so that feet hold the ground
  gait(){const v=hypot(this.x-this.px,this.z-this.pz)*60/this.s,c=this.L?.clips;if(!c)return;if(this.sub){const w=c.swim||c.walk;this.play(v>.15?c.swim?'swim':'walk':this.kind==='lurker'?'swim':'idle',.4,v>.15?cl(v*w.duration/w.stride,.4,2.4):.45);return;}
    this.vs=(this.vs??v)+(v-(this.vs??v))*.12;const spin=abs(wrap(this.yaw-this.pyaw))*60*min(1,this.K.r+.25),u=max(this.vs,spin>.35?spin*.7:0);if(u<.12){this.play('idle',.3,1);return;}const vw=c.walk.stride/c.walk.duration,vr=c.run.stride/c.run.duration,run=this.an==='run'?u>vw*1.25:u>sqrt(vw*vr)*1.02,k=run?c.run:c.walk;this.play(run?'run':'walk',.25,cl(u*k.duration/k.stride,.35,2.2));}
  roam(dt,sp=.7){if(this.still){this.stop(dt);return;}if(!this.to||this.dist(this.to)<1.2||this.st>14){if((this.wait-=dt)>0){this.stop(dt);return;}this.wait=R(1.5,6);this.st=0;const a=R(-PI,PI),d=R(5,14);this.to={x:this.home.x+sin(a)*d,z:this.home.z+cos(a)*d};}this.steer(this.to.x,this.to.z,(this.L?.H.speed||1)*sp,dt,2.4);if(this.block&&this.st>1)this.to=null;}
  // the common hunt: come near, strike; a wall in the way is gone round, through an open door or broken
  chase(dt,P,sp,dp,dy,turn=5){const W=this.W,M=this.M,Kn=this.K;if(dp<Kn.reach*.86&&this.cd<0&&abs(dy)<2.6&&!M.between(this,P)){this.attack();return;}
    if(dp<Kn.reach*.62){this.stop(dt);this.face(P,dt,turn);return;}let tx=P.x,tz=P.z;const D=M.way(this,P);if(D){tx=D.x;tz=D.z;}
    if((this.det=(this.det||0)-dt)>0){tx=this.x+cos(this.da)*4;tz=this.z+sin(this.da)*4;}
    this.steer(tx,tz,sp,dt,turn);const q=this.block;if(q&&Kn.bash&&this.cd<0&&(Kn.bash>30&&(q.e.t==='piece'||q.e.t==='car'||q.e.t==='door')||q.e.t==='door'||q.e.p?.g)){this.wreck_=q;this.attack();return;}
    this.pr=(this.pr||0)+dt;if(this.pr>1.6){const m=hypot(this.x-(this.ox??1e9),this.z-(this.oz??1e9));if(m<.5&&this.cd<0){this.det=R(.7,1.7);this.da=random()*2*PI;}this.ox=this.x;this.oz=this.z;this.pr=0;}}
  lost(dt){if(this.lx!=null&&this.alert!=null&&this.W.t-this.alert<25&&this.dist({x:this.lx,z:this.lz})>2&&!this.still){this.steer(this.lx,this.lz,this.L?.H.speed||1,dt,3);return;}this.roam(dt);}

  walker(dt,P,dp,dy,T){const H=this.L?.H;if(!P)return this.lost(dt);if(dp>13&&!this.angry){const w=T.look(this);if(w&&this.sees&&(this.held=(this.held||0)+dt)<9){this.stop(dt,14);this.frozen=1;this.face(P,dt,.7);return;}this.held=max(0,(this.held||0)-dt*(this.frozen&&this.held>8?0:.7));this.frozen=0;this.chase(dt,P,(H?.speed||1)*1.5,dp,dy,3);return;}this.chase(dt,P,(H?.runSpeed||4)*(dp<4?.85:1),dp,dy,4.5);}
  hound(dt,P,dp,dy){const H=this.L?.H,v=H?.runSpeed||7;if(!P)return this.lost(dt);const pk=this.pack||(this.pack=[this]),i=pk.indexOf(this),n=pk.length;if(pk.lead==null||!pk.includes(pk.lead)||pk.lead.dead||this.W.t>(pk.till||0)){pk.lead=pick(pk);pk.till=this.W.t+R(2.2,3.8);pk.go=this.W.t+(n>1?R(.3,1):0);}
    if(dp>17||pk.lead===this&&this.W.t>pk.go||dp<1.3){this.chase(dt,P,v,dp,dy,6.5);return;}const a=atan2(this.x-P.x,this.z-P.z)+this.side*.55+(i-(n-1)/2)*.05,r=6.2+i*.9;this.steer(P.x+sin(a)*r,P.z+cos(a)*r,v*.56,dt,5.5);if(this.block){this.side*=-1;this.go=null;}}
  wraith(dt,P,dp,dy,T){const H=this.L?.H;if(!P)return this.roam(dt,1);const lit=T.torch&&dp<14&&T.look(this)&&this.sees;if(lit){this.lit=this.W.t+.4;if(random()<dt*9)this.W.fx.p(v1.copy(this.pos).add(v2.set(R(-.3,.3),R(-.6,.7),R(-.3,.3))),{x:R(-.2,.2),y:R(.3,.8),z:R(-.2,.2)},{size:.1,grow:2.2,life:1.1,col:[.05,.05,.07],a:.35,g:-.3});}if(dp<16)this.M.gloom=max(this.M.gloom,cl(1.25-dp/16)*.88);const v=(H?.runSpeed||4)*(lit?.4:dp>18?.55:.85);if(dp<this.K.reach*.86&&this.cd<0&&abs(dy)<2.6&&!this.M.between(this,P)){this.attack(()=>{this.back=1.6;});return;}if((this.back=(this.back||0)-dt)>0){const a=atan2(this.x-P.x,this.z-P.z)+this.side*.9;this.steer(P.x+sin(a)*9,P.z+cos(a)*9,v,dt,3);return;}const w=sin(this.age*.8+this.wob)*min(2.5,dp*.18);this.chase(dt,{x:P.x+cos(this.yaw)*w,y:P.y,z:P.z-sin(this.yaw)*w},v,dp,dy,3.4);}
  // waits under water with only its lamp above; on land it is slow to give up but does not go far
  lurker(dt,P,dp,dy){const H=this.L?.H,inw=waterD(this.x,this.z)<-.5,hd=waterD(this.home.x,this.home.z)<-.3;if(inw&&this.sub&&!(P&&dp<8.5&&this.cd<0)){this.hide(dt,1);const u=P&&dp<26?P:this.to;if(u){const near=P&&u===P&&dp>7;if(near||u===this.to)this.steer(u.x,u.z,P?1.6:.7,dt,1.6);if(this.dist(u)<2)this.to=null;}else{this.stop(dt,2);if(random()<dt*.15)this.to={x:this.home.x+R(-8,8),z:this.home.z+R(-8,8)};}return;}
    if(this.sub&&P){this.sub=0;this.vy=4.6;this.air=1;this.y+=.2;this.W.splash(new V3(this.x,waterY(this.x,this.z)??this.y,this.z),1);this.say('alert');this.vx=-sin(this.yaw)*5;this.vz=-cos(this.yaw)*5;return;}
    const out=hypot(this.x-this.home.x,this.z-this.home.z);if(hd&&(!P||out>24)){if(inw&&out<12){this.sub=1;return;}this.steer(this.home.x,this.home.z,(H?.runSpeed||3)*.7,dt,3);return;}if(!P)return this.lost(dt);this.chase(dt,P,H?.runSpeed||3.5,dp,dy,4);}
  hide(dt,d){const w=waterY(this.x,this.z)??this.y;const b=this.W.ter.h(this.x,this.z);this.y+=(max(w-d*1.12,b)-this.y)*min(1,2*dt);if(random()<dt*1.4&&this.dn<40)this.W.fx.p(v1.set(this.x+R(-.5,.5),w+.03,this.z+R(-.5,.5)),{x:0,y:.1,z:0},{size:.05,grow:3,life:.7,col:[.6,.7,.65],a:.35});}
  weaver(dt,P,dp,dy){const H=this.L?.H,M=this.M,v=H?.runSpeed||5;if(this.climb){const c=this.climb;c.t+=dt;this.vx=this.vz=0;const h=M.hit(this.x,this.y+.4,this.z,-c.nx,0,-c.nz,2.2);if(!h||c.t>7){this.climb=null;this.x-=c.nx*1.5;this.z-=c.nz*1.5;this.y+=.5;this.vy=1;this.air=1;this.perch=this.W.t+R(2,6);return;}this.y+=v*.42*dt;this.yaw=wrap(this.yaw+cl(wrap(atan2(c.nx,c.nz)-this.yaw),-6*dt,6*dt));const g=h.t-.75;this.x-=c.nx*g*min(1,6*dt);this.z-=c.nz*g*min(1,6*dt);return;}
    if(!P)return this.lost(dt);const up=dy<-2.2;if(up){if(dp<3.4){if(this.cd<0){const a=atan2(-(P.x-this.x),-(P.z-this.z));this.yaw=a;this.vx=-sin(a)*4;this.vz=-cos(a)*4;this.vy=2.4;this.air=1;this.cd=1;this.say('attack');}return;}this.steer(P.x,P.z,v*.6,dt,5);return;}
    this.chase(dt,P,v*(dp>9?.7:1),dp,dy,5);const q=this.block;if(q&&this.state!=='attack'&&dp>5&&q.e?.t==='piece'&&abs(q.n.y)<.4&&!q.e.B?.isProp&&M.hit(this.x,this.y+2.2,this.z,-q.n.x,0,-q.n.z,2.2)){const l=hypot(q.n.x,q.n.z)||1;this.climb={nx:q.n.x/l,nz:q.n.z/l,t:0};}}
  warden(dt,P,dp,dy){const H=this.L?.H;if(!P)return this.lost(dt);this.chase(dt,P,dp>16?(H?.speed||1)*1.25:(H?.runSpeed||3)*.92,dp,dy,1.9);}
  // bursts: still and low, then very fast
  dragger(dt,P,dp,dy){const H=this.L?.H,v=H?.runSpeed||6;if(!P)return this.lost(dt);this.bt=(this.bt||0)-dt;if(this.bt<0){this.burst=!this.burst;this.bt=this.burst?R(.9,1.9):R(.35,1.1)*(dp>12?1.5:.7);}if(this.burst||dp<3)this.chase(dt,P,v,dp,dy,6);else{this.stop(dt,9);this.face(P,dt,3);}}
  watcher(dt,P,dp,dy,T){const H=this.L?.H,v=H?.runSpeed||2.6;if(!P)return this.roam(dt,1);if(this.sees&&dp<24){const a=this.face(P,dt,2.2);if(a<.35){this.gaze=min(1,(this.gaze||0)+dt*.8);this.M.slow(.5*this.gaze,.25);this.M.eye=max(this.M.eye,this.gaze*cl(1.3-dp/24));if(!this.told||this.W.t-this.told>6){this.told=this.W.t;for(const q of this.M.list)if(q!==this&&!q.dead&&q.dist(this)<70){q.alert=this.W.t;q.lx=P.x;q.lz=P.z;}}}else this.gaze=max(0,(this.gaze||0)-dt);}else this.gaze=0;if(this.shut>this.W.t){this.M.eye=0;this.gaze=0;this.stop(dt,3);return;}
    if(dp<this.K.reach*.9&&this.cd<0&&!this.M.between(this,P)){this.attack();return;}if(dp<9&&!(dp<4)&&this.sees){const s=sin(this.age*.4+this.wob)>0?1:-1;const yaw=this.yaw;this.vx+=(cos(yaw)*s*1.1-sin(yaw)*.7-this.vx)*min(1,2*dt);this.vz+=(-sin(yaw)*s*1.1-cos(yaw)*.7-this.vz)*min(1,2*dt);return;}this.chase(dt,P,v,dp,dy,2.4);}
  brute(dt,P,dp,dy){const H=this.L?.H,M=this.M,W=this.W,C=this.charge;if(C){C.t+=dt;if(C.t<.75){this.stop(dt);if(P)this.face(P,dt,3);if(C.t>.7)C.yaw=this.yaw;return;}if(P&&C.t<1.3)this.yaw=wrap(this.yaw+cl(wrap(atan2(-(P.x-this.x),-(P.z-this.z))-this.yaw),-.8*dt,.8*dt));const v=min(9.6,(C.t-.75)*11);this.vx=-sin(this.yaw)*v;this.vz=-cos(this.yaw)*v;
        if(P&&dp<1.9&&abs(dy)<2&&!C.hit){C.hit=1;this.hitPlayer(1.15,9);}const q=M.hit(this.x,this.y+.9,this.z,-sin(this.yaw),0,-cos(this.yaw),1.7);if(q&&C.t>.95){this.hitThing(q,1.4);M.thud(this,1);W.shake(.5,this.pos);if(q.e.t==='car'||q.e.dead){this.vx*=.6;this.vz*=.6;C.t+=.5;}else{this.charge=null;this.stun=1.5;this.cd=1.6;this.play('hurt',.08);this.set('idle');}}if(C.t>3.4){this.charge=null;this.cd=1;this.rest=R(3,6);}return;}
    if((this.stun=(this.stun||0)-dt)>0){this.stop(dt);return;}if(!P)return this.lost(dt);this.rest=(this.rest||0)-dt;if(dp>7&&dp<30&&this.rest<0&&this.sees&&abs(dy)<2){this.charge={t:0};this.say('alert');return;}this.chase(dt,P,(H?.runSpeed||6)*(dp<7?.5:.42),dp,dy,2.6);}
  // under the surface until somebody is near the edge; then up, strike, down and somewhere else
  leviathan(dt,P,dp){const w=waterY(this.x,this.z);if(w==null||waterD(this.x,this.z)>0){this.dry=(this.dry||0)+dt;this.sub=0;this.y+=(this.M.floor(this.x,this.z)-this.y)*.2;if(P){this.face(P,dt,2);if(dp<this.K.reach*.95&&this.cd<0)this.attack();}return;}
    if(this.up){this.up+=dt;this.sub=0;this.stop(dt,4);this.y+=(w-.55-this.y)*min(1,5*dt);if(P)this.face(P,dt,2.2);if(P&&dp<this.K.reach*.98&&this.cd<0&&this.up>1){this.attack();return;}if(this.up>1.2)this.play('idle',.3);if(this.up>9||(!P||dp>13)&&this.up>4){this.up=0;this.hid=R(1.2,3.5);this.W.splash(new V3(this.x,w,this.z),.8);}return;}
    this.sub=1;this.hid=(this.hid||0)-dt;const b=this.W.ter.h(this.x,this.z);this.y+=(max(w-4.3,b-3.6)-this.y)*min(1,1.6*dt);if(P&&dp<40){if(dp>4.5)this.steer(P.x,P.z,dp>12?5.2:3.4,dt,1.8);else this.stop(dt);const stuck=hypot(this.x-this.px,this.z-this.pz)*60<.4;this.wt=stuck?(this.wt||0)+dt:0;if(this.hid<0&&(dp<this.K.reach*.95||dp<11&&this.wt>.7)){this.up=.01;this.set('idle');this.play('rise',.1);this.cd=this.dur('rise')*.55;this.W.splash(new V3(this.x,w,this.z),1);this.say('alert');this.W.shake(.35,this.pos);}
        if(this.dn<45&&random()<dt*3)this.W.fx.p(v1.set(this.x+R(-.7,.7),w+.03,this.z+R(-.7,.7)),{x:0,y:.15,z:0},{size:.12,grow:4,life:1.1,col:[.62,.68,.66],a:.3});}else{if(!this.to||this.dist(this.to)<3||this.st>12){this.st=0;this.to={x:this.home.x+R(-22,22),z:this.home.z+R(-22,22)};}this.steer(this.to.x,this.to.z,1.8,dt,.9);}}
  // ------------------------------------------------ drawing
  pose(dt,force){const L=this.L;if(!L)return;const W=this.W,far=this.dn>70;this.fr=(this.fr||0)+1;this.adt=(this.adt||0)+dt;const vis=this.inView=force||this.dn<6||((this.x-W.cam.position.x)*W.fx_+(this.z-W.cam.position.z)*W.fz_)/(this.dn||1)>cos(min(3,W.hf/2+3/max(1,this.dn)));const skip=!force&&(far&&this.fr%3||!vis&&this.fr%4);
    if(!skip){const ql=this.ql||(this.ql=this.bs.map(b=>b.quaternion.clone()));for(let i=0;i<ql.length;i++)this.bs[i].quaternion.copy(ql[i]);this.mix.update(this.adt);this.adt=0;for(let i=0;i<ql.length;i++)ql[i].copy(this.bs[i].quaternion);
      for(let i=this.fl.length-1;i>=0;i--){const f=this.fl[i];f.t+=max(dt,1/120);const k=f.a*sin(min(1,f.t/.07)*PI/2)*exp(-f.t*7);if(f.t>.6){this.fl.splice(i,1);continue;}q1.setFromAxisAngle(v1.set(f.x,0,f.z).applyAxisAngle(UP,-this.yaw).normalize(),k);f.b.quaternion.premultiply(q1);}
      if(this.hd&&!this.dead&&this.kind!=='watcher'&&this.state!=='attack'){const P=this.M.target(this)?.p;let a=0;if(P&&this.alert!=null&&this.dp<30)a=cl(wrap(atan2(-(P.x-this.x),-(P.z-this.z))-this.yaw),-.95,.95);if(abs(a)>=.94&&this.dp>3&&abs(wrap(atan2(-(P.x-this.x),-(P.z-this.z))-this.yaw))>1.9)a=0;this.head+=(a-this.head)*min(1,4*max(dt,.016));if(this.B.neck&&this.B.neck!==this.hd){q1.setFromAxisAngle(UP,this.head*.4);this.B.neck.quaternion.premultiply(q1);}q1.setFromAxisAngle(UP,this.head*.6);this.hd.quaternion.premultiply(q1);}}
    const a=this.M.a,g=this.g;const jump=hypot(this.x-this.px,this.z-this.pz)>2;g.position.set(jump?this.x:this.px+(this.x-this.px)*a,this.py+(this.y-this.py)*a,jump?this.z:this.pz+(this.z-this.pz)*a);const yaw=this.pyaw+wrap(this.yaw-this.pyaw)*a;
    const tl=this.climb?1.35:this.air&&this.kind==='weaver'?-.35:0;this.tilt+=(tl-this.tilt)*min(1,6*dt);let gx=0,gz=0;if(this.dead&&!this.sub&&this.kind!=='leviathan'&&this.dn<60){const s=sin(yaw),c=cos(yaw),q=1,k=cl(this.st/(this.dur('die')*.8)),F=(a,b)=>this.M.floor(this.x-s*a+c*b,this.z-c*a-s*b);gx=cl(atan2(F(q,0)-F(-q,0),2*q),-.7,.7)*k;gz=cl(atan2(F(0,q)-F(0,-q),2*q),-.7,.7)*k;}else if(!this.fly&&!this.climb&&!this.sub&&this.K.r>.41&&this.dn<40&&this.kind!=='leviathan'){const s=sin(yaw),c=cos(yaw),q=.9;gx=cl(atan2(this.M.floor(this.x-s*q,this.z-c*q)-this.M.floor(this.x+s*q,this.z+c*q),q*2),-.5,.5)*(abs(this.y-this.M.floor(this.x,this.z))<.3?1:0);}this.gx=(this.gx||0)+(gx*(!this.dead&&/warden|walker|brute/.test(this.kind)?.2:1)-(this.gx||0))*min(1,6*dt);this.gz=(this.gz||0)+(gz-(this.gz||0))*min(1,6*dt);g.quaternion.setFromEuler(e1.set(this.tilt+this.gx,yaw,this.gz,'YXZ'));g.scale.setScalar(this.s);if(this.feet&&!skip&&(this.dn<34||force)){g.updateMatrixWorld(true);this.dy=yaw;this.gy=g.position.y;const k=jump?0:60;this.fvx=(this.fvx||0)+((this.x-this.px)*k-(this.fvx||0))*.25;this.fvz=(this.fvz||0)+((this.z-this.pz)*k-(this.fvz||0))*.25;this.feet.update(max(dt,.001),this.fvx,this.fvz);if(this.dead&&this.st>.3)this.feet.settle(cl((this.st-.3)/(this.dur('die')*.7)));}
    if(!skip||vis)g.updateMatrixWorld(true);for(const c of this.caps){c.A.copy(c.a).applyMatrix4(c.b.matrixWorld);c.Z.copy(c.z).applyMatrix4(c.b.matrixWorld);}const m=this.caps[0];this.pos.copy(m.A).lerp(m.Z,.5);
    const show=this.dn<190,nr=show&&this.dn<(W.q.low?9:this.near.visible?30:27)&&L.pics>=3;this.near.visible=nr;this.far.visible=show&&!nr;const cast=this.dn<(W.q.low?22:48)&&this.ash<.5&&!(this.sub&&this.kind==='leviathan');this.near.castShadow=this.far.castShadow=cast;this.u.uAsh.value=this.ash;this.mn.emissiveIntensity=this.mf.emissiveIntensity=(this.M.glow)*(this.dead?max(0,1-this.st*.8):1)*(.88+.12*sin(this.age*3+this.wob));this.u.uGl.value=this.M.glow;
    if(this.lure){const l=this.light;if(l){l.on=this.dead||!show?0:1;const e=this.lure.matrixWorld.elements;l.x=e[12];l.y=e[13];l.z=e[14];}}
    this.steps(dt);}
  steps(){if(this.feet?.w>.9&&this.dn<34)return;if(!this.anim||this.fly||this.sub||this.dn>32||!/walk|run/.test(this.an)||this.kind==='leviathan')return;const t=this.anim.time/this.anim.getClip().duration,h=(t*2|0);if(h===this.step_)return;this.step_=h;this.tread();}
  tread(x=this.x,z=this.z){if(this.dn>32||this.W.t-(this.tr||0)<.06)return;this.tr=this.W.t;const n=`mon_${this.kind}_step`,s=this.W.sfx,v=cl(.35+this.K.m*.2+(this.an==='run'?.2:0));if(s?.meta?.has(n))s.play(n,{p:new V3(x,this.y+.1,z),v,rate:R(.92,1.08)});if(this.K.m>2&&this.dn<16)this.W.shake(.09*(this.an==='run'?1.6:1),this.pos);if(this.K.m>2||this.an==='run')this.W.fx.dust(v1.set(x,this.y+.06,z),2,.3,[.3,.28,.25],.4);}
  remove(){if(this.light){this.light.on=0;this.light.gone=1;const L=this.W.lights,i=L.indexOf(this.light);if(i>=0)L.splice(i,1);}if(this.g){this.W.scene.remove(this.g);this.mix.stopAllAction();this.sk.dispose();this.mn.dispose();this.mf.dispose();}this.gone=1;}
}

// ------------------------------------------------------------------ all of them
export class Creatures{
  constructor(W,api){this.W=W;this.api=api;this.list=[];this.KINDS=KINDS;this.max=null;this.on=false;this.enabled=true;this.a=1;this.gloom=this.dim=0;this.eye=this.seenBy=0;this.sl=0;this.slT=0;this.hex=1;this.nt=0;this.calm=0;this.glow=1;this.T={p:null};const M=this;
    const ph=W.phys;this.raw=Object.getPrototypeOf(ph).ray;const ray=ph.ray.bind(ph);ph.ray=(o,d,m,skip)=>{const h=ray(o,d,m,skip);if(!M.list.length)return h;return M.ray(o,d,h?h.t:m,skip)||h;};
    const de=W.des,bl=de.blast.bind(de);de.blast=(p,r,k=1)=>{const q=p.clone?.()||p;bl(p,r,k);M.blast(q,r,k);};
    this.items=NAMES.map(k=>({id:'cr_'+k,creature:k,name:KINDS[k].name,tab:'creatures',still:1,icon:`<img alt="" src="${url(`models/cr_${k}_i.webp`)}">`}));}
  floor(x,z){return this.W.people?this.W.people.floor(x,z)-.01:this.W.ter.h(x,z);}
  // what stands in the way: walls, cars, trees; not people, the player or the creatures themselves. down: 1 for looking at the floor
  hit(x,y,z,dx,dy,dz,m,down){const ph=this.W.phys,q=RY;q.origin.x=x;q.origin.y=y;q.origin.z=z;q.dir.x=dx;q.dir.y=dy;q.dir.z=dz;const u=ph.w.castRayAndGetNormal(q,m,true,undefined,0xffff0000|(0xffff&~2));if(!u)return null;const t=u.timeOfImpact,h={t,p:new V3(x+dx*t,y+dy*t,z+dz*t),n:new V3(u.normal.x,u.normal.y,u.normal.z),e:ph.map.get(u.collider.handle)};if(!h.e)return null;if(!down&&(h.e.t==='ground'||h.e.t==='debris'&&(h.e.mass||0)<60||h.n&&h.n.y>.75))return null;return h;}
  between(c,P){const dx=P.x-c.x,dz=P.z-c.z,l=hypot(dx,dz);if(l<.5)return null;return this.hit(c.x,c.y+min(1.2,(c.L?.H.eye||1)*.8),c.z,dx/l,0,dz/l,l-.25);}
  los(c,P){const y=c.y+(c.L?.H.eye||1.4),dx=P.x-c.x,dy=P.y+1.2-y,dz=P.z-c.z,l=hypot(dx,dy,dz)||1,h=this.raw.call(this.W.phys,{x:c.x,y,z:c.z},{x:dx/l,y:dy/l,z:dz/l},l-.4,null);return!h||h.e?.p?.g||h.e?.t==='debris';}
  // who it is after: the player, unless they cannot be hurt and did not start it
  target(c){const W=this.W,T=this.T,P=W.player;if(!P||W.creative?.spec||W.t<this.calm||W.god&&!c.angry)return null;const D=W.drive;T.p=D?D.pos:P.p;T.noise=P.noise;T.torch=W.torch&&!D;T.look=T.look||(q=>{const C=W.cam.position,dx=q.x-C.x,dz=q.z-C.z,l=hypot(dx,dz)||1;return(dx*W.fx_+dz*W.fz_)/l>.93-min(.2,1/l);});return T;}
  // the player is in a house: which open door leads there
  way(c,P){if((c.wy=(c.wy||0)-1)>0)return c.wd_;c.wy=30;c.wd_=null;const B=this.W.inB;if(!B||this.W.drive)return null;const l=B.local({x:c.x,y:c.y,z:c.z});if(abs(l[0])<B.box[0]&&abs(l[2])<B.box[2])return null;let bd=1e9;for(const D of B.doors||[]){if(!D.dead&&!(D.ang>.8)&&!(c.K.bash>5))continue;const w=D.wp;if(!w||abs(w[1]-c.y)>2)continue;const h=D.wc(),d=c.dist(h)+hypot(h.x-P.x,h.z-P.z)+(D.dead||D.ang>.8?0:12);if(d<bd){bd=d;c.wd_={x:h.x,z:h.z};}}if(c.wd_&&c.dist(c.wd_)<.9)c.wd_=null;return c.wd_;}
  spawn(kind,x,z,o={}){if(!KINDS[kind]||!this.enabled)return null;const n=o.one?1:o.n||1;let first=null,pack=n>1?[]:o.pack||null;for(let i=0;i<n;i++){const a=i/n*2*PI,c=new Creature(this,kind,x+(i?cos(a)*1.8:0),z+(i?sin(a)*1.8:0),{...o,pack});if(pack)pack.push(c);if(KINDS[kind].place==='water'&&waterD(c.x,c.z)<(kind==='lurker'?-.5:-1)){c.sub=1;const w=waterY(c.x,c.z);if(w!=null)c.y=c.py=w-(kind==='lurker'?1.1:4);}this.list.push(c);first=first||c;loadKind(kind).then(L=>{if(!c.gone){c.body(L);if(c.lure)this.lamp(c);this.warm(c);}}).catch(e=>{console.warn('creature',kind,e.message);c.gone=1;});}return first;}
  lamp(c){const f=this.api.light;if(!f)return;c.light=f({c:c.kind==='lurker'?'#7dffb8':'#'+new THREE.Color(...c.L.H.glow).getHexString(),i:9,r:7,prio:4});this.W.lights.push(c.light);}
  // the first of each look is made ready without a stop
  warm(c){if(this.ok||!this.W.R?.compileAsync)return;this.ok=1;const n=c.near.visible,f=c.far.visible;c.near.visible=c.far.visible=true;try{this.W.R.compileAsync(c.g,this.W.cam,this.W.scene).catch(()=>{});}catch{/* it will be made when drawn */}c.near.visible=n;c.far.visible=f;}
  preload(ks=NAMES){return Promise.all(ks.map(k=>loadKind(k).catch(()=>null)));}
  remove(c){const i=this.list.indexOf(c);if(i>=0)this.list.splice(i,1);c.remove();}
  clear(){for(const c of[...this.list])this.remove(c);}
  set(on){this.enabled=!!on;if(!on)this.clear();}
  realm(on){this.on=!!on;this.nt=1;this.since=this.W.t;this.act=null;this.fear=0;if(!on)this.follow();if(!on)for(const c of[...this.list])if(!c.mine)this.remove(c);if(on)this.lay();}
  // bodies and voices of all kinds, one after the other while nobody is looking, so that the first of a kind does not stop the game
  async lay(){if(this.laid)return;this.laid=1;for(const k of ['walker','hound','dragger','wraith',...NAMES]){await loadKind(k).catch(()=>null);this.W.sfxRaw?.preload?.(['idle','alert','attack','hurt','die','step'].map(a=>`mon_${k}_${a}`).filter(n=>this.W.sfxRaw.meta?.has(n)));await new Promise(r=>setTimeout(r,250));}}
  // places where walls must be solid for them
  spots(o){for(const c of this.list)if(!c.dead&&!c.sub&&!c.demo&&c.dn<60)o.push({x:c.x,y:c.y+1,z:c.z,r:c.climb||c.charge?5:3.6});}
  // ---- what they do to the player
  strikePlayer(k,d,push,c){const W=this.W,P=W.player;if(W.god&&!c.angry||W.t<this.calm)return;const was=P.hp;W.hurt(k);if(W.drive){W.shake(.6);return;}P.v.x+=d.x*push;P.v.z+=d.z*push;const s=Math.sign(d.x*cos(P.yaw)-d.z*sin(P.yaw))||1;P.pitch=cl(P.pitch+R(.02,.07)+k*.12,-1.5,1.5);P.yaw-=s*(.05+k*.22);W.shake(.35+k);if(P.hp>was&&P.hp>=1&&!W.god){this.calm=W.t+7;for(const q of this.list){q.alert=null;q.angry=0;q.charge=null;}for(const q of[...this.list])if(!q.mine&&q.dist(P.p)<30)this.remove(q);this.fell=W.t;}}
  slow(k,t){this.sl=max(this.sl,k);this.slT=max(this.slT,t);}
  thud(c,k){this.W.shake(.35*k,c.pos);this.W.fx.dust(v3.set(c.x-sin(c.yaw),c.y+.08,c.z-cos(c.yaw)),6*k,.9,[.34,.31,.27],1.6);}
  say(e,p,v){const s=this.W.sfx;try{if(e.t==='door')s.impact(e.snd||'wood',v,{p});else if(e.t==='car')s.impact('metal',v,{p});else if(e.t==='piece'&&!this.W.des.live)s.hitPiece?.(e.p,v,{p});}catch{/* no sound for it */}}
  // black blood that turns to smoke
  ichor(p,d,k){const fx=this.W.fx,n=4+k*9|0;for(let i=0;i<n;i++)fx.p(p,{x:d.x*R(.4,3)+R(-1.1,1.1),y:d.y*2+R(.2,2.2),z:d.z*R(.4,3)+R(-1.1,1.1)},{size:R(.02,.06),grow:.2,life:R(.4,.9),col:[.012,.010,.018],a:.95,g:9.8,drag:.6});for(let i=0;i<2+k*2;i++)fx.p(p,{x:R(-.3,.3)+d.x*.5,y:R(.1,.6),z:R(-.3,.3)+d.z*.5},{size:.1+k*.08,grow:2.6,life:R(.6,1.4),col:[.03,.027,.04],a:.42});}
  killed(c){const W=this.W;this.ichor(c.pos,UP,1);W.log.push(['creature',c.kind]);}
  ray(o,d,m,skip){let b=null,bt=m;for(const c of this.list){if(!c.L||c.dead&&c.st>1.5||skip&&skip.c===c)continue;const rr=c.L.R*1.2,cx=c.x-o.x,cy=c.y+c.L.C.y-o.y,cz=c.z-o.z,l=cx*d.x+cy*d.y+cz*d.z;if(l<-rr||l>bt+rr||cx*cx+cy*cy+cz*cz-l*l>rr*rr)continue;
      for(let i=0;i<c.caps.length;i++){const q=c.caps[i],r=q.r*c.s,a=v1.subVectors(q.Z,q.A),wx=o.x-q.A.x,wy=o.y-q.A.y,wz=o.z-q.A.z,uu=a.lengthSq(),ud=a.x*d.x+a.y*d.y+a.z*d.z,uw=a.x*wx+a.y*wy+a.z*wz,dw=d.x*wx+d.y*wy+d.z*wz,den=uu-ud*ud,k=den>1e-9?cl((uw-ud*dw)/den):0,t=k*ud-dw,ex=wx+d.x*t-a.x*k,ey=wy+d.y*t-a.y*k,ez=wz+d.z*t-a.z*k,g=ex*ex+ey*ey+ez*ez;if(g>r*r)continue;const T=t-sqrt(r*r-g);if(T<.05||T>=bt)continue;bt=T;const p=new V3(o.x+d.x*T,o.y+d.y*T,o.z+d.z*T);b={t:T,p,n:new V3(p.x-q.A.x-a.x*k,p.y-q.A.y-a.y*k,p.z-q.A.z-a.z*k).normalize(),e:c.ent(i),part:q.part};}}return b;}
  blast(p,r,k){for(const c of this.list){if(c.dead)continue;const l=c.pos.distanceTo(p),R0=r*1.3+c.K.r;if(l>=R0)continue;const f=cl(1.15-l/R0)*k;c.hurt(f*230,c.pos.clone(),v1.subVectors(c.pos,p).normalize().clone(),{kind:'blast'});if(c.K.m<2&&!c.sub&&!c.fly&&!c.dead){c.vy=2+f*3;c.air=1;}}}
  // ---- every step
  update(dt){const W=this.W,L=this.list;this.gloom=0;this.eye=0;if(!L.length&&!this.on){this.dim=this.seenBy=0;this.hex=1;return;}const P=W.player;
    for(let i=L.length-1;i>=0;i--){const c=L[i];if(!c)continue;try{c.update(dt);}catch(e){if(!this.err){this.err=e;console.error('creature',c.kind,e);}c.gone=1;}if(c.gone)this.remove(c);}
    // keep out of each other
    for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(a.dead||b.dead||abs(a.y-b.y)>2)continue;const dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz)||.01,m=a.K.r+b.K.r+.15-d;if(m>0){const k=m*.12/d,s=b.K.m/(a.K.m+b.K.m);a.x-=dx*k*s;a.z-=dz*k*s;b.x+=dx*k*(1-s);b.z+=dz*k*(1-s);}}
    for(const v of W.cars){if(v.frozen||!v.body3)continue;const l=v.body3.linvel(),s=hypot(l.x,l.z);if(s<3)continue;for(const c of L){if(c.dead||c.sub||abs(c.y-v.pos.y)>2)continue;const dx=c.x-v.pos.x,dz=c.z-v.pos.z,f=(dx*l.x+dz*l.z)/s,o=abs(dx*l.z-dz*l.x)/s;if(f<0||f>v.size[2]/2+c.K.r+.2||o>v.size[0]/2+c.K.r*.7||(c.run||0)>W.t)continue;c.run=W.t+.6;const d=new V3(l.x/s,.25,l.z/s);c.hurt(s*s*.9+s*4,c.pos.clone(),d,{kind:'car'});W.sfx.play('body_fall',{p:c.pos,v:cl(s/9)});if(!c.dead){c.vx+=l.x*.7/c.K.m;c.vz+=l.z*.7/c.K.m;if(c.K.m<2){c.vy=2.2;c.air=1;}}const m=min(.8,.12*c.K.m);v.body3.setLinvel({x:l.x*(1-m),y:l.y,z:l.z*(1-m)},true);W.hurtCar(v,s*2*c.K.m,c.pos,d.clone().negate());}}
    if((this.ft=(this.ft||0)-dt)<0){this.ft=.25;for(const f of W.fuel?.fires||[])for(const c of L)if(!c.dead&&!c.sub&&f.p.distanceTo(c.pos)<f.s+.9)c.hurt(9,c.pos.clone(),UP,{kind:'fire'});if(!this.on)for(const c of L)if(!c.dead&&!c.sub)W.people?.alarm(c.pos,16);}
    this.dim+=(this.gloom-this.dim)*min(1,3*dt);this.seenBy+=(this.eye-this.seenBy)*min(1,2*dt);if((this.slT-=dt)<0)this.sl=max(0,this.sl-dt*1.5);this.hex+=(1-this.sl-this.hex)*min(1,5*dt);
    this.pulse(dt);if((this.nt-=dt)<0){this.nt=.7;this.keep(P.p);}}
  // In the realm: long quiet with something far off, then signs that one is near, then a hunt, then quiet again. Hunts grow with the
  // time spent there, no kind comes twice until the others have been, and nothing is put down in plain sight.
  keep(P){const W=this.W,L=this.list;for(const c of[...L])if(!c.mine&&!c.dead&&c.dist(P)>(c.K.place==='water'?120:92))this.remove(c);if(!this.on||!this.enabled||W.t<this.calm){this.act=null;return;}
    const D=this.act||(this.act={s:'quiet',t:W.t+(this.hunts?R(18,30):R(12,18))}),low=W.q.low,after=L.filter(c=>!c.mine&&!c.dead&&!c.passive),idle=L.filter(c=>!c.mine&&!c.dead&&c.passive);
    if(this.max!==null&&this.max<=0)return;
    if(D.s==='quiet'){if(idle.length<(low?1:2)&&random()<.35)this.put(P,34,64,{passive:1});if(W.t>D.t&&!after.length){D.s='omen';D.t=W.t+R(9,16);D.n=0;D.nx=W.t+R(1,3);D.q=this.choose(P);}}
    else if(D.s==='omen'){if(W.t>D.nx&&D.n<3){D.n++;D.nx=W.t+R(3,5.5);this.omen(P,D.q,D.n);}if(W.t>D.t){D.s='hunt';D.t=W.t+R(50,75);D.more=low?0:min(2,(this.hunts||0)*.4+random()*.8|0);const c=this.put(P,24,46,{kind:D.q});if(c)for(const q of c.pack||[c]){q.alert=W.t;q.lx=P.x;q.lz=P.z;}else D.t=0;this.hunts=(this.hunts||0)+1;}}
    else if(D.s==='hunt'){if(D.more>0&&random()<.07&&after.length<(low?3:5)){D.more--;const c=this.put(P,26,48,{});if(c){c.alert=W.t;c.lx=P.x;c.lz=P.z;}}if(!after.length&&D.more<=0||W.t>D.t){D.s='quiet';D.t=W.t+R(24,42);for(const c of after)if(c.dist(P)>15&&!c.sees){c.passive=1;c.alert=null;}}}
    // the heart is heard when one is on the player's heels
    let near=99;for(const c of after)if(c.sees&&c.dp<near&&!c.sub)near=c.dp;this.fear=near<18?cl(1.25-near/18):0;}
  pulse(dt){this.fr_=(this.fr_||0)+((this.fear||0)-(this.fr_||0))*min(1,dt*.8);if(this.fr_<.12||!this.on||this.W.drive)return;if((this.ht=(this.ht||0)-dt)<0){this.ht=1.02-.42*this.fr_;const s=this.W.sfx;if(s?.meta?.has('heart_beat'))s.play('heart_beat',{v:.35+.6*this.fr_});}}
  // steps that stop when one turns round, something moving in the dark, a voice too far to place
  omen(P,kind,n){const W=this.W,s=W.sfx,a=atan2(W.fx_,W.fz_)+PI+R(-.7,.7),d=19-n*4,at=(k,e=0)=>new V3(P.x+sin(a+e)*k,this.floor(P.x,P.z)+.3,P.z+cos(a+e)*k),has=q=>s?.meta?.has(q);if(waterD(P.x+sin(a)*d,P.z+cos(a)*d)<0)n=3;
    if(n===3){if(has(`mon_${kind}_idle`))s.play(`mon_${kind}_idle`,{p:at(26),v:.7});return;}
    if(n===1&&random()<.5&&has('branch_snap')){s.play('branch_snap',{p:at(d+3),v:.8});return;}
    if(!has(`mon_${kind}_step`)||/wraith|watcher|lurker|leviathan/.test(kind)){if(has('rustle'))s.play('rustle',{p:at(d),v:1.1});return;}
    const f0=[W.fx_,W.fz_],k=3+random()*3|0,gap=KINDS[kind].m>2?.8:.42;for(let i=0;i<k;i++)W.delay?.push([i*gap*R(.9,1.12),()=>{if(this.on&&f0[0]*W.fx_+f0[1]*W.fz_>.45)s.play(`mon_${kind}_step`,{p:at(d-i*.8,i*.03),v:.75,rate:R(.93,1.07)});}]);}
  choose(P){const w=waterD(P.x,P.z)<16,b=this.bag=(this.bag||[]).filter(k=>KINDS[k]);if(b.length<2)b.push(...NAMES.filter(k=>!b.includes(k)));const pl=forestAt(P.x,P.z)>.3?'forest':(roadsAt(P.x,P.z)[0]?.e??99)<14?'street':'open',ok=b.filter(k=>(KINDS[k].place!=='water'||w)&&((this.hunts||0)>1||KINDS[k].m<3)),q=pick(ok.filter(k=>KINDS[k].place===pl||w&&KINDS[k].place==='water'))||pick(ok)||'walker';b.splice(b.indexOf(q),1);return q;}
  // one out of sight at a distance; a kind that lives there when none is asked for
  put(P,r0,r1,{kind,passive}){const W=this.W,L=this.list;for(let k=0;k<26;k++){const a=R(-PI,PI),d=R(r0,r1),x=P.x+sin(a)*d,z=P.z+cos(a)*d,w=waterD(x,z);if(abs(x)>SIZE/2-20||abs(z)>SIZE/2-20)continue;const dx=x-W.cam.position.x,dz=z-W.cam.position.z,l=hypot(dx,dz);
      if((dx*W.fx_+dz*W.fz_)/l>cos(min(3,W.hf/2+.1))&&l<46&&!lotAt(W.cam.position.x+dx*.5,W.cam.position.z+dz*.5,-.3)&&random()<.95)continue;let place;if(w<-.8)place='water';else if(w<1||lotAt(x,z,1.2)||W.people?.hitOb(x,z,.8))continue;else place=forestAt(x,z)>.3?'forest':(roadsAt(x,z)[0]?.e??99)<9?'street':'open';
      let q=kind;if(q){if((KINDS[q].place==='water')!==(place==='water')||q==='leviathan'&&w>-4)continue;}else{const o=NAMES.filter(q=>(KINDS[q].place===place||place!=='water'&&KINDS[q].place!=='water'&&random()<.18)&&!L.some(c=>c.kind===q&&!c.dead)&&(q!=='leviathan'||w<-4)&&(!passive||KINDS[q].m<3&&q!=='hound'));if(!o.length)continue;q=pick(o);}
      const c=this.spawn(q,x,z,{mine:0,n:q==='hound'?KINDS.hound.pack:1});if(c&&passive)c.passive=1;return c;}return null;}
  // one line the first time a kind comes near, kept like the other hints
  hint(c,dp){const W=this.W;if(dp>26||!W.ui?.tip||W.creative?.on)return;W.ui.tip('cr_'+c.kind,[[c.K.name,c.K.hint]]);}
  // who was close behind may come through the tear after the player, and does not live long in the sun
  follow(){const W=this.W,P=W.player.p,L=this.list.filter(c=>!c.dead&&!c.sub&&c.K.m<2&&c.dist(P)<13&&c.alert!=null&&W.t-c.alert<3);if(!L.length||random()>.3)return;const k=L.sort((a,b)=>a.dist(P)-b.dist(P))[0].kind,x=P.x,z=P.z;W.delay?.push([1.5,()=>{if(this.on)return;const c=this.spawn(k,x,z,{mine:1,one:1});if(c){c.burn=1;c.say('hurt');}}]);}
  draw(a,dt){this.a=a;const W=this.W,L=this.list;const day=/day|morning/.test(W.time)?1:/dusk|dawn/.test(W.time)?.7:0;this.glow=FX.glow*(day?2.6*day:3);let mv=0;for(const c of L){c.pose(dt);if(c.L&&c.dn<30&&!(c.dead&&c.st>3)&&!c.sub)mv=c.dn<17?2:max(mv,1);}this.moving=mv;if(W.sky||W.dl)(W.sky||W.dl).eye=this.seenBy;}
  // the animation page
  show(kind,clip){const W=this.W,P=W.player;let c=this.list.find(c=>c.kind===kind&&c.demo);if(!c){const d=KINDS[kind].m>3?6:3.6;c=this.spawn(kind,P.p.x-sin(P.yaw)*d,P.p.z-cos(P.yaw)*d,{yaw:P.yaw+PI,still:1,one:1});if(!c)return;c.demo=1;c.update=function(dt){const C=W.cam.position;this.st+=dt;this.age+=dt;this.dn=hypot(this.x-C.x,this.z-C.z);this.px=this.x;this.pz=this.z;this.py=this.y;this.pyaw=this.yaw;this.fly=0;if(this.dead)Creature.prototype.update.call(this,dt);};}loadKind(kind).then(()=>{if(!c.gone){c.anim=null;c.mix?.stopAllAction();c.play(clip,0);}});}
  anims(){const o={};for(const k of NAMES)for(const c of['idle','walk','run','attack','hurt','die',...(k==='leviathan'?['swim','rise']:k==='lurker'?['swim']:[])])o[KINDS[k].name.toLowerCase()+' '+c]=()=>this.show(k,c);return o;}
}
if(globalThis.__TEST)Object.assign(globalThis.GAMEQ||(globalThis.GAMEQ={}),{waterD,waterY,forestAt});
