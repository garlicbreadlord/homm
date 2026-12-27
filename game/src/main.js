// Game loop: puts the town, lights, player, weapons, vehicles, weather and sound together.
import{CLIMATE,ERA}from'./body.js';import{GLOVES}from'./handmodel.js';
import{horizon}from'./horizon.js';
import{Traffic as Taxis}from'./traffic.js';
import {KNOWN} from './known.js';
import {Posts} from './posts.js';
import {mapFile,MAP_ID,SPEC as LAND,WORLD} from './maps/index.js';
import {Worlds} from './worlds.js';
import {Ice} from './ice.js';
import {Tracks} from './tracks.js';
import {BLANK,MAP,picture} from './graphics.js';
import './fast.js';
import * as THREE from 'three';import{Garden}from'./garden.js';import{High,drugItems}from'./high.js';
import {U,NL,GLX,patch} from './shaders.js';
import {Post} from './post.js';import {Trip} from './trip.js';
import {Prims} from './prims.js';
import {loadArrays,loadLeaf,loadWorld} from './assets.js';
import {Daylight} from './sky.js';
import {FirstAid} from './firstaid.js';
import {Realm} from './realm.js';import {Shade} from './shade.js';import {Desert} from './desert.js';import {Scenery} from './scenery.js';
import {Terrain} from './terrain.js';
import {Scatter,plantCells} from './scatter.js';
import {Worn,tufts} from './worn.js';
import {Hear} from './hear.js';
import {Soundscape} from './soundscape.js';
import {Physics,RAPIER,G} from './physics.js';
import {early} from './blob.js';
import {all,go,host,smalls} from './late.js';
import {Destruct} from './destruct.js';
import {Effects} from './effects.js';
import {Fuel} from './fuel.js';
import * as town from './townapi.js';
import {Stream,Site,loadLods} from './stream.js';
import {Cars} from './cars.js';
import {F,packOne,shapeOf} from './lod.js';
import {Adapt,Scaler,FX_TOP} from './adapt.js';
import {Perf} from './perf.js';
import {Guide} from './guide.js';
import {Story} from './story.js';
import {Net} from './net.js';
import {floraSteps} from './flora.js';
import {loadModels,weeds,Stand} from './models.js';
import {Bonkers,GUNS3,SWORDS} from './bonkers.js';
import {Wizards} from './wizards.js';
import {Warriors} from './warriors.js';
import {Scenes} from './scenes.js';
import {Petals} from './petals.js';
import {Birds} from './birds.js';
import {Magic} from './magic.js';
import {makeWeapon,addWeapon} from './weapons.js';
import {ViewModel} from './viewmodel.js';
import './still.js';
import {loadHands} from './handmodel.js';
import {loadSniper} from './sniper.js';
import {Scope} from './scope.js';
import {GUNS2,Shots} from './shots.js';
import {Royale} from './royale.js';import{Climb}from'./climb.js';import{Hop}from'./hop.js';
import {Views} from './views.js';
import {Third} from './third.js';
import {Wardrobe} from './wardrobe.js';
import {WardrobeUI} from './wardrobeui.js';
import {Sled,groom} from './sled.js';
import {loadCraft} from './hulls.js';
import {Aboard,Track,Train} from './railcar.js';
import {Rail} from './rail.js';
import {Metro} from './metro.js';
import {Horses} from './horses.js';
import {Bikes} from './bikes.js';
import {riders} from './rider.js';
import {Chop} from './chop.js';
import {HomeGuy} from './homeguy.js';
import {Home} from './home.js';
import {Clock} from './clock.js';
import {Paper} from './paper.js';
import {Dial} from './dial.js';
import {Thief} from './thief.js';
import {Law} from './law.js';
import {Notes} from './notes.js';
import {Guests} from './guests.js';
import {Rooms} from './rooms.js';
import {RoomLight} from './roomlight.js';
import {MOVE} from './motion.js';
import {Cookout} from './cookout.js';
import {Stone} from './stone.js';import{Fish}from'./fish.js';import {Witness} from './witness.js';
import {Company} from './company.js';import{Roxy}from'./roxy.js';import{Audience}from'./audience.js';
import {Ladder} from './ladder.js';
import{Ball}from'./ball.js';import {Score} from './score.js';
import {Lost} from './lost.js';
import {Talk} from './talk.js';
import {Shops} from './shops.js';
import {Animals} from './animals.js';
import {Favors} from './favors.js';
import {Bars} from './bars.js';
import {Craft} from './craft.js';
import {Sfx} from './audio.js';
import {UI} from './ui.js';
import {carPic} from './toolbox.js';
import {Creative} from './creative.js';
import {Console} from './console.js';
import {Signs,wires,water,kerbs,beyond} from './extras.js';
import {grow as growTubs,Tubs} from './tubs.js';
import {Water} from './water.js';
import {People} from './people.js';import {Creatures} from './creatures.js';import {Inside} from './inside.js';
import {Blood} from './blood.js';
import {loadFigure} from './figure.js';
import {Storage} from './storage.js';
import {TownMap} from './map.js';
import {Flat,FAR} from './flat.js';
import {Army,ARMY,armyItems,prepare} from './army.js';
import {Planes,PLANES,planeItems,preparePlanes} from './planes.js';

const V3=THREE.Vector3,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)),A=p=>p&&!Array.isArray(p)?[p.x,p.y,p.z]:p,arr=(x,y,z)=>new V3(x,y,z);
const tv=new V3(),tv2=new V3(),tq=new THREE.Quaternion(),tm=new THREE.Matrix4(),tm3=new THREE.Matrix4(),te=new THREE.Euler(),ONE=new V3(1,1,1),UP=new V3(0,1,0);
const TEST=location.hash==='#test'||globalThis.__TEST;
const touch=matchMedia('(pointer: coarse)').matches&&navigator.maxTouchPoints>0;
const canvas=document.getElementById('view');

const W={size:town.SIZE,t:0,q:{low:touch,name:touch?'low':'high'},buildings:[],doors:[],cars:[],lights:[],uses:[],lamps:[],flashes:[],projs:[],shakeV:0,time:'day',weather:'clear',fog:0,snow:0,rain:0,slow:1,dynG:null};
globalThis.W_=W;

// ------------------------------------------------------------------ weapons
const GUNS={
  pistol:{n:'Pistol',dmg:26,rpm:340,mag:12,spare:60,spread:.012,rec:.02,fl:1},revolver:{n:'Revolver',dmg:52,rpm:170,mag:6,spare:30,spread:.01,rec:.045,fl:1.3},
  rifle:{n:'Bolt rifle',dmg:95,rpm:52,mag:5,spare:25,spread:.002,rec:.06,fl:1.5,zoom:.45},shotgun:{n:'Shotgun',dmg:17,rpm:75,mag:6,spare:30,spread:.05,pel:9,rec:.075,fl:1.8},
  smg:{n:'Submachine gun',dmg:19,rpm:780,mag:30,spare:150,spread:.022,rec:.013,auto:1,fl:.9},launcher:{n:'Rocket launcher',dmg:0,rpm:45,mag:1,spare:8,spread:0,rec:.09,proj:'rocket',fl:2},
  grenade:{n:'Grenade',dmg:0,rpm:70,mag:1,spare:12,spread:0,rec:.01,proj:'grenade'},...GUNS2,...GUNS3,
  hammer:{n:'Sledgehammer',dmg:95,rpm:62,melee:2.3,heavy:1},axe:{n:'Axe',dmg:62,rpm:85,melee:2.1,heavy:1},crowbar:{n:'Crowbar',dmg:36,rpm:130,melee:2},flashlight:{n:'Flashlight',dmg:8,rpm:150,melee:1.8}};
const lowName=k=>/^(p964|countach)$/.test(k)||KNOWN[k]?'the '+CARS[k]:CARS[k].toLowerCase(),CARS={sedan:'Sedan',wagon:'Station wagon',pickup:'Pickup truck',van:'Van',sport:'Sports car',p964:'Porsche 911 (964)',countach:'Lamborghini Countach',...Object.fromEntries(Object.entries(KNOWN).map(([k,c])=>[k,c.n])),hatchback:'Hatchback',offroader:'Off-roader',boxtruck:'Box truck',bus:'City bus',plow:'Snowplow',snowmobile:'Snowmobile',taxi:'Taxi',police:'Police car',tractor:'Tractor',...ARMY,...PLANES};

// ------------------------------------------------------------------ setup
const R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false,stencil:false});host(R,()=>W.play&&!W.paused);
R.outputColorSpace=THREE.LinearSRGBColorSpace;R.toneMapping=THREE.NoToneMapping;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.info.autoReset=false;R.autoClear=false;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(75,1,.06,1700);scene.add(cam);scene.userData.low=touch;
{const g=R.getContext(),e=g.getExtension('WEBGL_provoking_vertex');if(e)e.provokingVertexWEBGL(e.FIRST_VERTEX_CONVENTION_WEBGL);else if(touch)GLX.smooth=1;} // Apple's chips take flat values from the first corner; asking for the last costs a copy of every index list
const post=new Post(R,touch);{const l=post.check();if(l)console.warn('drawing without',l);};W.post=post;W.cam=cam;W.scene=scene;W.R=R;
const dl=W.dl=new Daylight(R,scene,{low:touch,post});
const flash=new THREE.SpotLight(0xf2f5ff,0,60,.78,.9,2);const FC=flash.color.toArray();flash.castShadow=true;flash.shadow.mapSize.setScalar(touch?512:1024);flash.shadow.camera.near=.12;flash.shadow.bias=-.0006;flash.shadow.normalBias=.02;scene.add(flash,flash.target);
const lampS=new THREE.SpotLight(0xffffff,0,24,1.22,.35,2);lampS.castShadow=true;lampS.shadow.mapSize.setScalar(touch?512:1024);lampS.shadow.camera.near=.5;lampS.shadow.bias=-.0012;lampS.shadow.normalBias=.03;lampS.shadow.autoUpdate=false;scene.add(lampS,lampS.target);
{ // beam pattern: hot centre, soft ring, faint streaks from the reflector
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=g.createRadialGradient(128,128,0,128,128,128);for(const[a,b]of[[0,255],[.14,238],[.26,165],[.4,112],[.52,88],[.68,56],[.85,26],[1,0]])r.addColorStop(a,`rgb(${b},${b},${b})`);g.fillStyle=r;g.fillRect(0,0,256,256);
  for(let i=0;i<70;i++){const a=Math.random()*6.3,q=30+Math.random()*70;g.strokeStyle=`rgba(${Math.random()<.5?0:255},${0},${0},0)`;g.strokeStyle=Math.random()<.5?'rgba(0,0,0,.05)':'rgba(255,255,255,.035)';g.lineWidth=1+Math.random()*7;g.beginPath();g.arc(128,128,q,a,a+.2+Math.random()*1.4);g.stroke();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;flash.map=t;}

const sfx=W.sfxRaw=new Sfx();
// Sound calls take vectors here; muffle anything on the other side of the walls from the player.
const occ=p=>{if(!p)return 0;const b=insideOf(p);return b===W.inB?b?otherRoom(b,p):0:W.inB&&b?.75:.5;};
// the same house: next door a little dull, another floor more so
function otherRoom(B,p){const R=B.b.rooms,c=cam.position;if(!R||(p.x-c.x)**2+(p.y-c.y)**2+(p.z-c.z)**2<4)return 0;const at=q=>{const l=B.local(q);return R.findIndex(r=>l[0]>r.min[0]-.1&&l[0]<r.max[0]+.1&&l[2]>r.min[2]-.1&&l[2]<r.max[2]+.1&&l[1]>r.min[1]-.4&&l[1]<r.max[1]+.3);},a=at(p),b=at(c);return a<0||b<0||a===b?0:Math.abs(R[a].min[1]-R[b].min[1])>1?.58:.4;}
W.sfx={tool:(k,m,o={})=>sfx.tool(k,m,{...o,p:A(o.p),occl:occ(o.p)}),step:(s,o={})=>sfx.step(s,{...o,p:A(o.p),occl:occ(o.p)}),impact:(m,e,o={})=>sfx.impact(m,e,{...o,p:A(o.p),occl:occ(o.p)}),breakSnd:(m,s,o={})=>sfx.breakSnd(m,s,{...o,p:A(o.p),occl:occ(o.p)}),touch:(m,o={})=>sfx.touch(m,{...o,p:A(o.p)}),touchPiece:(q,o={})=>sfx.touchPiece(q,{...o,p:A(o.p)}),hitPiece:(q,e,o={})=>sfx.hitPiece(q,e,{...o,p:A(o.p),occl:occ(o.p)}),breakPiece:(q,o={})=>sfx.breakPiece(q,{...o,p:A(o.p),occl:occ(o.p)}),thing:(k,o={})=>sfx.thing(k,{...o,p:A(o.p)}),play:(n,o={})=>n==='explosion'?sfx.explosion({p:A(o.p),occl:occ(o.p)*.5,kind:o.kind,v:o.v}):sfx.play(n,{...o,p:A(o.p),occl:o.occl??occ(o.p)})};
// Water: how deep a point is under the surface (negative above it, -9 where there is none), and the splash it makes
const wet=W.wet=(x,y,z)=>{if(town.waterD(x,z)>.6)return-9;const s=town.waterY(x,z);return s===null?-9:s-y;};
W.splash=(p,big)=>{W.sea?.ripple(p.x,p.z,.25+big*.8);sfx.splash(big>.5,{p:[p.x,p.y,p.z],v:clamp(.5+big,.4,1.6),occl:occ(p)});for(let i=0,n=8+big*22|0;i<n;i++){const a=Math.random()*6.3,s=(.4+Math.random())*(1+big*1.3);W.fx.p({x:p.x+Math.cos(a)*.15*big,y:p.y+.03,z:p.z+Math.sin(a)*.15*big},{x:Math.cos(a)*s*.6,y:1.2+Math.random()*2.4*(.5+big),z:Math.sin(a)*s*.6},{size:.018+Math.random()*Math.random()*.05*(1+big),grow:.1,life:.5+Math.random()*.45,col:[.80,.88,.90],a:.95,k:5,g:9.8,drag:.25});}for(let i=0,n=2+big*5|0;i<n;i++){const a=Math.random()*6.3;W.fx.p({x:p.x+Math.cos(a)*.1,y:p.y+.05,z:p.z+Math.sin(a)*.1},{x:Math.cos(a)*.5,y:.9+Math.random()*(1+big),z:Math.sin(a)*.5},{size:.10+.14*big,grow:1.6,life:.4+Math.random()*.25,col:[.82,.88,.90],a:.13,g:5,drag:1});}};
W.log=[];if(TEST)for(const k in W.sfx){const f=W.sfx[k];W.sfx[k]=(...a)=>{W.log.push([k,a[0],a[1]?.p?null:a[1]]);if(W.log.length>4000)W.log.shift();return f(...a);};}
Object.defineProperty(W.sfx,'meta',{get:()=>sfx.meta});W.sfx.loop=(n,o={})=>sfx.loop(n,{...o,p:o.p&&A(o.p)});

// ------------------------------------------------------------------ lights
class Light{constructor(o){Object.assign(this,{x:0,y:0,z:0,r:10,i:10,kind:0,on:1,f:0,yaw:0,co:-1,ci:-1,sh:0,flick:0},o);this.col=new THREE.Color(o.c||'#ffffff');}}
const slots=Array(NL).fill(null);
const PC=[],cand=[];
function pool(dt,cp,fx,fz){
  for(const l of W.lights)l.want=0;cand.length=0;
  for(const l of W.lights){if(!l.on&&l.f<=0)continue;if(!l.on)continue;const dx=l.x-cp.x,dy=l.y-cp.y,dz=l.z-cp.z,d2=dx*dx+dy*dy+dz*dz,far=l.kind===1?26:l.kind===2&&l.lamp?95:60;if(d2>(far+l.r)**2)continue;const d=Math.sqrt(d2);
    let s=d-l.r*.5;if(l.kind===1)s=l.B===W.inB?d*.35:d*1.15+4;if(l.prio)s=-l.prio;if((dx*fx+dz*fz)<0&&d>l.r)s+=40;s-=l.i*.02;const c=PC[cand.length]||(PC[cand.length]=[0,null]);c[0]=s;c[1]=l;cand.push(c);}
  cand.sort((a,b)=>a[0]-b[0]);for(let i=0;i<Math.min(W.q.dim?LOW_LAMPS:NL,cand.length);i++)cand[i][1].want=1;
  for(let i=0;i<NL;i++){const l=slots[i];if(l){l.f=clamp(l.f+(l.want&&l.on?dt*(l.fast?30:3.4):-dt*(l.fast||!l.on?30:4.2)));if(l.f<=0||l.gone){l.slot=-1;l.f=0;slots[i]=null;}}}
  for(const[,l]of cand){if(!l.want||l.slot>=0)continue;const i=slots.indexOf(null);if(i<0)break;slots[i]=l;l.slot=i;l.f=l.fast?1:Math.max(l.f,.02);}
  let top=0;for(let i=0;i<NL;i++)if(slots[i])top=i+1;U.uNL.value=top;for(let i=0;i<NL;i++){const l=slots[i],a=U.uL0.value[i],b=U.uL1.value[i],c=U.uL2.value[i],e=U.uL3.value[i],g=U.uL4.value[i];if(!l){b.w=-1;continue;}
    a.set(l.x,l.y,l.z,l.r);let k=l.i*l.f;if(l.flick)k*=.72+.28*Math.sin(W.t*31+l.x)*Math.sin(W.t*17.3+l.z)+.1*Math.random();if(l.tv)k*=.55+.45*Math.abs(Math.sin(W.t*2.1)*Math.sin(W.t*5.3+1));b.set(l.col.r*k,l.col.g*k,l.col.b*k,l.kind);
    if(l.kind===1){c.set(Math.cos(l.yaw),Math.sin(l.yaw),0,0);e.set(...l.bmin,0);g.set(...l.bmax,0);}else{c.set(l.dx||0,l.dy??-1,l.dz||0,l.co);e.w=l.ci;g.w=l.sh;}}
}
W.flash=(p,c,i,r,life=.06)=>{const l=new Light({x:p.x,y:p.y,z:p.z,i,r,prio:50,fast:1,life,L:life});l.col.setRGB(...c);l.i0=i;W.lights.push(l);W.flashes.push(l);};
// Rough light level at a point, for dust and smoke.
const LT=[0,0,0];
function litAt(p){let r=U.uAmb.value.r*2,g=U.uAmb.value.g*2,b=U.uAmb.value.b*2;for(const l of slots){if(!l)continue;const d2=(l.x-p.x)**2+(l.y-p.y)**2+(l.z-p.z)**2;if(d2>l.r*l.r)continue;let k=l.i*l.f/(d2+1)*.13;if(l.kind===2){const d=Math.sqrt(d2)+.01;k*=clamp((((p.x-l.x)*(l.dx||0)+(p.y-l.y)*(l.dy??-1)+(p.z-l.z)*(l.dz||0))/d-l.co)/(l.ci-l.co));}if(l.kind===1&&insideOf(p)!==l.B)k=0;r+=l.col.r*k;g+=l.col.g*k;b+=l.col.b*k;}
  if(flash.intensity>0){tv2.set(p.x,p.y,p.z).sub(flash.position);const d=tv2.length();const c=tv2.dot(W.fdir)/(d+.01);const k=flash.intensity*.09*clamp((c-.9)/.08)/(d*d+1.5);r+=k;g+=k;b+=k;}return[r,g,b];}

// ------------------------------------------------------------------ building the world
// Buildings, street furniture and parked cars come and go with the player: see stream.js and cars.js.
// These hooks give a site its lamps and doors.
const dark=()=>!/day|morning/.test(W.time);
function makeLight(B,l,ext,i){const w=B.world(l.p),S=B.L?.sv,k=(ext?'e':'r')+i,rm=!ext&&B.b.rooms?.[l.room],m=rm||{min:[-50,-5,-50],max:[50,50,50]},want=l.on===undefined?1:l.on?1:0;
  const L=new Light({x:w.x,y:w.y,z:w.z,c:l.c,i:l.i,r:l.r||(ext?9:8),kind:rm?1:0,yaw:B.yaw,on:S?.lt[k]??((want&&(dark()||l.fire)||l.day&&!dark()||B.spawned&&want)?1:0),B,d:l,ext,k,want0:want,bmin:m.min.map((v,i)=>v-l.p[i]),bmax:m.max.map((v,i)=>v-l.p[i]),sw:l.sw&&B.world(l.sw),flick:l.flick});
  L.idx=l.grp?(B.grp[l.grp]||[]).filter(i=>B.ps[i].e>0):[];if(L.idx.some(i=>B.isDead(i))||l.grp&&S&&(B.grp[l.grp]||[]).some(i=>B.isDead(i))){L.on=0;L.dead=1;}glow(L);B.lights.push(L);W.lights.push(L);if(W.realm?.on)W.realm.tone(L);}
const glow=l=>{for(const i of l.idx||[])if(!l.B.isDead(i))W.prims.setEmissive(l.B.ent(i).h,l.on?l.B.ps[i].e:0);};
const unlight=l=>{l.on=0;l.gone=1;const i=W.lights.indexOf(l);if(i>=0)W.lights.splice(i,1);for(const u of l.B?.uses||[])if(u.l){u.l.on=0;u.l.gone=1;const j=W.lights.indexOf(u.l);if(j>=0)W.lights.splice(j,1);u.l=null;}};
function relight(){const dk=dark();if(W.realm?.on)for(const L of W.lights)W.realm.untone(L);for(const B of W.buildings)for(const l of B.lights)if(!l.lamp&&!l.dead&&!B.spawned&&!l.d.fire&&B.L?.sv.lt[l.k]===undefined){l.on=(dk?l.want0:l.d.day)?1:0;glow(l);}for(const l of W.lamps)if(!l.dead){l.on=l.on0&&dk?1:0;const B=l.B;if(B&&!B.out)for(let i=0;i<B.n;i++)if(B.ps[i].e>0&&!B.isDead(i))W.prims.setEmissive(B.ent(i).h,l.on?B.ps[i].e:0);}if(W.realm?.on)for(const L of W.lights)W.realm.tone(L);}
function makeDoor(B,d,di){
  const D={t:'door',d,B,di,ang:0,to:0,v:0,hp:d.glass?14:70,wp:A(B.world(d.p)),snd:d.snd||'wood',parts:[]};const t=d.t||.045,fr=d.glass,by={},col=(d.ck&&B.pal?.[d.ck])||d.c||'#6b4a33';
  const mk=(p,s,o={})=>{const q={k:'box',p,s,m:d.m||'painted_wood',c:col,b:.004,in:d.ext?0:1,...(d.ext?{mi:d.m||'painted_wood',ci:col}:{}),snd:D.snd,...o},k=shapeOf(q),a=by[k]||(by[k]=[]);a.push(q);D.parts.push({o:new THREE.Matrix4().setPosition(...p),s,p:q,k,n:a.length-1});};
  const w=d.w,h=d.h;if(fr){const f=.07;mk([w/2,h-f/2,0],[w,f,t]);mk([w/2,f,0],[w,f*2,t]);mk([f/2,h/2,0],[f,h,t]);mk([w-f/2,h/2,0],[f,h,t]);mk([w/2,h/2,0],[w-f*2,h-f*2,.012],{g:1,snd:'glass',c:'#cfe0e6'});}
  else{mk([w/2,h/2,0],[w,h,t*.72]);const r=.1;for(const x of[r/2,w-r/2])mk([x,h/2,0],[r,h,t]);for(const y of[r/2+.04,h*.46,h-r/2])mk([w/2,y,0],[w-r*2,y<.2?.18:r,t]);mk([w/2,h/2,0],[.09,h-.2,t]);}
  for(const s of[-1,1])mk([w-.07,h*.47,s*(t/2+.03)],[.05,.05,.05],{k:'sph',m:'metal_brushed',c:'#b89a5c',b:.02});
  D.bl=[];for(const k in by){const a=new Float32Array(by[k].length*F);by[k].forEach((q,i)=>packOne(q,a,i*F));const b=W.prims.block(k,a);D.bl.push(b);for(const p of D.parts)if(p.k===k)p.h={b,i:p.n};}
  D.sw=d.swing||1;D.q=()=>tq.setFromAxisAngle(UP,B.yaw+(d.yaw||0)+D.ang*D.sw).clone();D.wc=()=>{const q=D.q();return tv.set(w/2,h/2,0).applyQuaternion(q).add(tv2.set(...D.wp)).clone();};
  D.show=v=>{for(const b of D.bl)W.prims.show(b,v);};
  D.solid=v=>{if(D.dead||!!D.body===!!v)return;if(v){const pb=W.phys.door(D);D.kin=false;D.body=pb.b;D.col=pb.c;}else{W.phys.map.delete(D.col.handle);W.phys.w.removeRigidBody(D.body);D.body=D.col=null;}};
  D.sync=()=>{const q=D.q();tm.compose(tv.set(...D.wp),q,ONE);for(const p of D.parts){tm3.multiplyMatrices(tm,p.o).scale(tv.set(...p.s));W.prims.setMatrix(p.h,tm3);}if(D.body){const k=D.ang!==D.to;if(k!==!!D.kin){D.kin=k;D.body.setBodyType(k?2:1,true);}if(k)D.body.setNextKinematicRotation(q);else D.body.setRotation(q,true);}};D.sync();
  B.doors.push(D);W.doors.push(D);}
const undoor=D=>{D.solid(0);D.show(0);D.dead=2;const i=W.doors.indexOf(D);if(i>=0)W.doors.splice(i,1);};
W.breakDoor=(D,dir,pow=2)=>{if(D.dead)return;const q=D.q(),c=D.wc();D.solid(0);D.dead=1;if(D.B.L){D.B.L.sv.doors[D.di]=1;D.B.hurts=(D.B.hurts||0)+1;}W.sfx.breakSnd(D.snd,1.2,{p:c});W.fx.chips(c,14,[.42,.3,.2],.05,3,dir);
  const base=new THREE.Matrix4().compose(c,q,ONE),inv=new THREE.Matrix4().setPosition(-D.d.w/2,-D.d.h/2,0);const parts=[];for(const p of D.parts){if(p.p.g){W.sfx.breakSnd('glass',1,{p:c});W.fx.chips(c,24,[.7,.8,.82],.045,3,dir);continue;}parts.push({h:W.prims.copy(p.h),s:p.s,o:inv.clone().multiply(p.o)});}D.show(0);
  const d={t:'debris',p:{snd:D.snd},parts,mass:26,snd:D.snd,age:0,size:2,obj:1};d.body=W.phys.dynamic(c,q,[{k:'box',s:[D.d.w,D.d.h,.05]}],26,d,{vel:{x:dir.x*pow*2.4,y:pow*.5,z:dir.z*pow*2.4},ang:{x:dir.z*pow,y:Math.random()-.5,z:-dir.x*pow}});W.des.live.push(d);W.des.sync(d);};
function hitDoor(D,dmg,p,dir,pow){D.hp-=dmg;if(D.hp<=0)W.breakDoor(D,dir,pow);else{W.sfx.impact(D.snd,.5,{p});if(D.ang<.05&&dmg>20&&Math.random()<.4)setDoor(D,1,true);}}
// Which side of a door the player is on, in the door's own closed frame: [along, across]
function atDoor(D,p,ang=0){const a=D.B.yaw+(D.d.yaw||0)+ang,x=p.x-D.wp[0],z=p.z-D.wp[2],c=Math.cos(a),s=Math.sin(a);return[x*c-z*s,x*s+z*c];}
// Doors swing away from whoever opens them, unless a wall or cupboard is in the way on that side
function swing(D){const P=W.player,q=atDoor(D,P.p);if(Math.abs(q[1])>2.2)return D.d.swing||1;const s=q[1]>0?1:-1,a=D.B.yaw+(D.d.yaw||0)+1.5*s,w=D.d.w,h=D.d.h;let bad=0;for(const k of[.55,.85]){tv.set(D.wp[0]+Math.cos(a)*w*k,D.wp[1]+h*.5,D.wp[2]-Math.sin(a)*w*k);W.phys.obb(tv,tq.setFromAxisAngle(UP,a),[w*.12,h*.36,.03],e=>{if(e!==D&&e.t!=='player'&&e.t!=='ground'&&e.t!=='debris')bad=1;});}return bad?D.d.swing||1:s;}
W.setDoor=setDoor;function setDoor(D,open,fast){if(D.dead)return;if(D.locked&&open){sfx.door('metal','close',{p:A(D.wc()),speed:.3});return;}const was=D.to;if(open&&!D.ang)D.sw=swing(D);D.to=open?1.65:0;D.fast=fast;if(was!==D.to){W.log.push(['door',open]);W.net?.door(D,open);}const p=A(D.wc()),k=D.d.glass?'glass':D.snd==='metal'?'metal':'wood';if(open)sfx.door(k,'open',{p,speed:fast?1:.45,occl:occ(tv.set(...p)),bell:D.d.bell||(D.d.ext&&!/house|row/.test(D.B.b.kind||'house'))});}
function insideOf(p){for(const B of W.near||[]){if(!B.box)continue;const l=B.local(p);if(Math.abs(l[0])<B.r&&Math.abs(l[2])<B.r&&l[1]>-1&&l[1]<B.box[1])if(B.b.rooms?.some(r=>l[0]>r.min[0]-.1&&l[0]<r.max[0]+.1&&l[2]>r.min[2]-.1&&l[2]<r.max[2]+.1&&l[1]>r.min[1]-.4&&l[1]<r.max[1]+.3))return B;}return null;}
// the rooms of the house one is in, for the leaves: a branch that grows into the wall outside is not seen in the room (shaders.js)
let inWas=null;function walls(B){const E=U.uInE.value;E.set(0,0,0,0);if(!B?.b?.rooms?.length)return;const o=[...B.local({x:0,y:0,z:0})],a=[...B.local({x:1,y:0,z:0})],c=a[0]-o[0],n=a[2]-o[2];U.uInH.value.set(-(o[0]*c+o[2]*n),o[0]*n-o[2]*c,c,n);E.set(1e3,-1e3,1e3,-1e3);for(const r of B.b.rooms){E.x=Math.min(E.x,r.min[0]);E.y=Math.max(E.y,r.max[0]);E.z=Math.min(E.z,r.min[2]);E.w=Math.max(E.w,r.max[2]);}E.x-=.08;E.z-=.08;E.y+=.08;E.w+=.08;}
W.insideOf=insideOf;W.rooms=new Rooms(W);

// ------------------------------------------------------------------ materials of imported models
const pm=new Map();
function adopt(g,vm){g.traverse(o=>{if(!o.isMesh)return;const cab=!vm&&o.name==='interior',f=m=>{if(m.userData.keep)return m;const k=m.uuid+(vm?'v':cab?'c':'');let n=pm.get(k);if(!n){n=m.isMeshStandardMaterial?(vm||cab||m.userData.uni?m.clone():m):m;if(n.isMeshStandardMaterial&&!m.userData.own)patch(n,'plain',{...(vm?{VIEWMODEL:1,...(m.name==='hands'?{HANDS:1}:{})}:cab?{CABIN:1}:{})});m.after?.(n);pm.set(k,n);pm.set(n.uuid+(vm?'v':cab?'c':''),n);}return n;};o.material=Array.isArray(o.material)?o.material.map(f):f(o.material);o.castShadow=!vm&&!o.material.transparent;o.receiveShadow=true;if(vm)o.frustumCulled=false;});return g;}

// ------------------------------------------------------------------ vehicles
function bodyOf(v,rec){const y=rec.y??W.ter.h(rec.x,rec.z)+.12;W.phys.ground([{x:rec.x,z:rec.z}],1);scene.add(v.group);const p=W.phys.vehicle(v,rec.x,y,rec.z,rec.yaw||0);if(rec.q)p.b.setRotation(rec.q,true);v.body3=p.b;v.ctl=p.c;v.kind=rec.kind;v.steer=0;v.hp=v.hp0?v.hp:300;v.hp0=1;v.sp=0;v.rpm=.1;v.sgn=1;v.frozen=0;v.settled=v.calm=0;v.inw=v.flood=0;v.fuse=v.fire=0;v.lv=null;v.cs=undefined;v.pos=arr(rec.x,y,rec.z);v.q=new THREE.Quaternion().copy(p.b.rotation());v.pp=v.pos.clone();v.pq=v.q.clone();v.wa=v.wheelPos.map(()=>0);v.wl=v.wheelPos.map(()=>.2);
  v.on=!!v.on;v.hl=new Light({kind:2,i:0,r:52,co:.80,ci:.96,on:0,c:'#fff0d8',prio:0});v.tl=new Light({kind:0,i:0,r:7,on:0,c:'#ff2214'});W.lights.push(v.hl,v.tl);W.cars.push(v);
  if(rec.wreck&&!rec.old){rec.old=1;v.hp=60;}if(rec.wreck&&!rec.bent){rec.bent=1;W.fleet.dent(v);}if(v.own==='air')W.planes.adopt(v,rec);else if(v.top||v.flat)W.army.adopt(v,rec);return v;}
function wreckCar(v){for(let i=0;i<5;i++)v.dent?.(tv.set((Math.random()-.5)*1.6,.7,-v.size[2]/2*(i%2?1:-1)).clone(),new V3(0,-.3,i%2?1:-1).normalize(),.2);}
function dropCar(v){if(!W.cars.includes(v))return;scene.remove(v.group);for(const l of[v.hl,v.tl]){l.on=0;l.gone=1;W.lights.splice(W.lights.indexOf(l),1);}W.phys.w.removeVehicleController(v.ctl);for(const c of v.cols||[])W.phys.map.delete(c.handle);W.phys.w.removeRigidBody(v.body3);v.body3=null;W.cars.splice(W.cars.indexOf(v),1);}
function addCar(kind,color,x,z,yaw,y){const r={kind,hex:color,x,y:y??W.ter.h(x,z)+.12,z,yaw,i:'n'+(W.net?.on?W.net.tag+'-':'')+(W.cn=(W.cn||0)+1),v:null};W.fleet.recs.push(r);return W.fleet.add(r);}
W.hurtCar=(v,dmg,p,dir)=>{if(v.own==='air')return W.planes.hurt(v,dmg,p,dir);v.hp-=dmg*.5/(v.armor||1);W.fuel?.carHit(v,dmg,p);if(p&&v.dent&&dmg>4){v.group.updateMatrixWorld();const l=v.group.worldToLocal(tv.set(p.x,p.y,p.z).clone());const d=dir?dir.clone().applyQuaternion(tq.copy(v.group.quaternion).invert()):l.clone().multiplyScalar(-1).normalize();const am=clamp(dmg/220,.03,.32);bend(v,l,d,am);if(v.nearestPane&&dmg>45){const i=v.nearestPane(l);if(i>=0&&v.panes[i].center.distanceTo(l)<1.6&&v.breakGlass(i)){W.sfx.breakSnd('glass',.8,{p});W.fx.chips(p,22,[.7,.8,.82],.03,3);}}}
  if(v.hp<=0&&!v.wreck)W.fuel.wreck(v);};
// The end of the car that hits something folds up over its whole width; a hard hit lifts the bonnet and cracks the windscreen. One bend a step
const bend=(v,l,d,am,r)=>{for(let i=0;i<v.parts;i++)W.des.job(()=>v.dent(l,d,am,r,i));};
const crumple=(v,at,dir,k)=>{if(!v.dent||k<.05)return;v.group.updateMatrixWorld();const l=v.group.worldToLocal(tv.copy(at)).clone(),q=tq.copy(v.group.quaternion).invert(),d=dir.clone().negate().applyQuaternion(q).normalize(),[w,h,L]=v.size,am=clamp(k,.05,.3);if(Math.abs(d.z)>.6){l.z=-Math.sign(d.z)*L*.49;l.x=clamp(l.x,-w*.25,w*.25);l.y=h*.42;}
  bend(v,l,d,am,1.05);if(am>.14&&d.z>.6)bend(v,new V3(l.x*.5,h*.6,-L*.33),new V3(0,1,.25),am*.45,.6);if(am>.2&&d.z>.6&&v.nearestPane){const i=v.nearestPane(new V3(0,h*.75,-L*.15));if(i>=0&&v.breakGlass(i)){const p=v.group.localToWorld(tv.copy(v.panes[i].center)).clone();W.sfx.breakSnd('glass',.8,{p});W.fx.chips(p,22,[.7,.8,.82],.03,3,dir);}}};
// A car stopped dead (often by the foundation) passes its blow on: the wall in front of it is knocked in
function punch(v,dir,dv,now){const[w,h,l]=v.size,q=v.q,f=tv.set(0,0,-1).applyQuaternion(q).dot(dir),k=Math.abs(f)>.6?l/2:w/2,c=v.pos.clone().addScaledVector(dir,k+.55);c.y+=h*.62;const L=[];W.phys.obb(c,q,[w/2+.3,h*.6,.8],e=>{if(e.t==='piece'&&!e.dead&&!e.wq&&e.p.sup!=='found'&&!e.low)L.push([tv2.copy(e.wp).sub(v.pos).dot(dir)-k,e]);else if(e.t==='door')W.des.job(()=>W.breakDoor(e,dir,dv*.3));});
  L.sort((a,b)=>a[0]-b[0]);const E=.5*v.mass*(dv*dv-now*now)/420;let left=Math.min(1500,E*5),n=0;for(const[x,e]of L){if(n>21||left<=0)break;const g=E*clamp(1.3-Math.max(0,x)*.45,.2,1);if(g<e.hp*.8){e.hp-=g;continue;}left-=e.hp*(e.p.sup==='wall'?1:.4);W.des.soon(e,e.wp,dir,Math.min(2.9,dv*.17),n++>3);}
  if(n>2){W.fx.dust(c,18,2,[.6,.56,.5],1.7);W.fx.splinters(c,10,[.42,.3,.18],1.6,4,dir);}}
function crashScan(v,dt){ // break what the car is about to drive through, so walls give way instead of stopping it
  const lv=v.body3.linvel(),sp=Math.hypot(lv.x,lv.y,lv.z);if(sp<2.6)return;const t=v.body3.translation(),r=v.body3.rotation(),q=tq.set(r.x,r.y,r.z,r.w).clone(),[w,h,l]=v.size,E=.5*v.mass*sp*sp,dir=arr(lv.x/sp,lv.y/sp,lv.z/sp),k=1.6*dt;
  const c=tv.set(0,h*.52,0).applyQuaternion(q).add(tv2.set(t.x+lv.x*k,t.y+lv.y*k,t.z+lv.z*k)).clone(),hit=[];W.phys.obb(c,q,[w/2+.03,h*.5-.16,l/2+.05],e=>{if(e.t==='piece'||e.t==='door')hit.push(e);else if(e.fix)W.des.free(e);});
  let loss=0,big=0,n=0;const dmg=E/420,by={};for(const e of hit){const wp=e.t==='door'?e.wc():e.wp;if(e.t==='door'){if(sp>3){W.breakDoor(e,dir,sp*.35);loss+=900/E;n++;}continue;}
    if(e.dead||e.wq||e.p.sup==='found'||e.low)continue;if(n>(W.q.low?14:26))break;tv.copy(wp).sub(c);const ahead=tv.dot(dir);if(ahead<-.4&&e.p.sup)continue;const hp=e.hp;if(dmg>hp*.8){W.des.soon(e,wp,dir,Math.min(3.2,sp*.22),n>3);loss+=hp*(e.p.sup?38:9)/E;big+=e.p.sup?hp:hp*.1;n++;by[e.p.snd]=(by[e.p.snd]||0)+hp;}else{e.hp-=dmg;}}
  if(n){v.bm=Object.keys(by).sort((a,b)=>by[b]-by[a])[0]||'wood';v.bt=W.t;const f=Math.max(.72,Math.sqrt(Math.max(0,1-loss)));v.body3.setLinvel({x:lv.x*f,y:lv.y,z:lv.z*f},true);if(big>40){const at=tv.set(0,h*.45,-l/2*Math.sign(dir.dot(tv2.set(0,0,-1).applyQuaternion(q))||1)).applyQuaternion(q).add(tv2.set(t.x,t.y,t.z)).clone();if(W.t-(v.lc||0)>.25){v.lc=W.t;sfx.crash(sp,{p:A(at),mat:v.bm});W.shake(clamp(sp*.05),at);crumple(v,at,dir,sp*.013);W.fx.dust(at,9,1.3,[.56,.52,.46],1+sp*.12);W.fx.splinters(at,12,[.42,.3,.18],1.4,3+sp*.25,dir);}W.hurtCar(v,Math.min(60,big*.12),at,dir.clone().negate());}else if(W.t-(v.lc||0)>.3){v.lc=W.t;const p=A(v.pos);sfx.crash('s',{p,mat:by[v.bm]>60?v.bm:null});}}
}
W.wakeCar=v=>{v.settled=0;v.calm=0;if(v.frozen&&v.body3){v.frozen=0;v.body3.setBodyType(RAPIER.RigidBodyType.Dynamic,true);}};
// Steering for keys that are either up or down. The wheels come round the longer a key is held, so a tap is a small correction and a held key a
// full turn; they swing back by themselves. How far they go depends on the speed: as sharp as the grip allows and no more. The car is also held to the
// turn that the wheels ask for, which stops a slide before it starts; the handbrake lets go of that.
function steerCar(v,st,fs,grip,hb,dt){const a=Math.abs(fs),z=v.wheelPos.map(p=>p[2]),wb=v.wb_||(v.wb_=Math.max(1,Math.max(...z)-Math.min(...z))),k=W.steerK||ui.settings.steer||1,x=v.si||0,back=!st||st*x<0,r=(back?8:lerp(6,3.6,clamp(a/28))*k)*dt;v.si=st>x?Math.min(st,x+r):Math.max(st,x-r);
  const G=13.6*grip,far=Math.min(.6,Math.atan(wb*G/Math.max(1,fs*fs))*(hb?1.9:1)+.012),u=Math.abs(v.si);v.steer=v.auto?damp(v.steer,v.auto.st,10,dt):damp(v.steer,Math.sign(v.si)*far*(.7*u+.3*u*u),18,dt);
  if(a<2||v.wreck||v!==W.drive&&!v.auto)return;let on=0;for(let i=0;i<v.wheelPos.length;i++)if(v.ctl.wheelIsInContact(i))on++;if(on<2)return;const w=v.body3.angvel(),lim=(hb?1.7:1)*G/a,want=clamp(fs*Math.tan(v.steer)/wb,-lim,lim);v.body3.setAngvel({x:w.x,y:w.y+(want-w.y)*(1-Math.exp(-(hb?1.5:st?5:8)*clamp(a/6)*dt)),z:w.z},true);}
function stepCar(v,dt){if(v.remote)return;
  // a parked car that has settled is a fixed body until something comes for it
  const D=W.drive,near=v===D||v.auto||v.aloft||v.fuse>0||v.fire>0||(!v.settled||D&&Math.hypot(v.pos.x-D.pos.x,v.pos.z-D.pos.z)<11+Math.abs(D.fs||0)*.7)&&Math.hypot(v.pos.x-W.player.p.x,v.pos.z-W.player.p.z)<(W.q.low?26:46);v.near=near;if(!near){if(!v.frozen){v.frozen=1;v.body3.setBodyType(RAPIER.RigidBodyType.Fixed,false);}return;}if(v.frozen){v.frozen=0;v.body3.setBodyType(RAPIER.RigidBodyType.Dynamic,true);if(!W.phys.under(v.pos))W.phys.ground([v.pos],1);}
  if(v.pos.x<2000&&v.pos.y<W.ter.h(v.pos.x,v.pos.z)-1.6){v.body3.setTranslation({x:v.pos.x,y:W.ter.h(v.pos.x,v.pos.z)+.5,z:v.pos.z},true);v.body3.setLinvel({x:0,y:0,z:0},true);W.log.push(['car lifted',v.kind]);} // should never happen: it fell through
  if(v!==W.drive&&!v.auto&&!(v.fuse>0||v.fire>0)&&v.body3.isSleeping()){v.fs=0;v.skid=0;if(v.own==='air')v.vel=v.A.rpm=0;return;} // parked and still
  if(v.own==='air')return W.planes.step(v,dt);
  {const t=v.body3.translation(),o=v.mp||(v.mp={x:t.x,z:t.z});v.mv=damp(v.mv||0,Math.hypot(t.x-o.x,t.z-o.z)/dt,14,dt);o.x=t.x;o.z=t.z;} // how fast it really moves: against a tree the wheels may push without getting anywhere
  const c=v.ctl,dr=v===W.drive,I=W.in;const sp=c.currentVehicleSpeed()*(v.sgn||(v.sgn=1)),q=v.body3.rotation(),f=tv.set(0,0,-1).applyQuaternion(tq.set(q.x,q.y,q.z,q.w)),lv=v.body3.linvel(),fs=lv.x*f.x+lv.y*f.y+lv.z*f.z;v.fs=fs;
  let th=0,br=0,st=0,hb=0;if(v.auto&&!v.wreck&&!v.flood){th=v.auto.th;br=v.auto.br;}else if(dr&&!v.wreck&&!v.flood){th=I.my;st=-I.mx;hb=I.handbrake?1:0;if(th*fs<-.6&&v.mv>.35){br=Math.abs(th);th=0;}if(I.my&&v.body3.isSleeping())v.body3.wakeUp();/* a car left idling falls asleep: the gas must wake it */}else br=.35;
  const top={sport:52,p964:62,countach:66,police:46,tractor:9,van:32,pickup:36,hatchback:36,offroader:34,boxtruck:27,plow:24,bus:25}[v.kind]||(v.bars&&W.snow<.4?7:v.top)||38,acc={sport:14,p964:15.5,countach:16,police:11.5,tractor:4,van:7,pickup:8.6,hatchback:7.6,offroader:9,boxtruck:5,plow:5,bus:3.4}[v.kind]||v.acc||8.2;const pw=v.mass*acc*th*clamp(1-Math.abs(fs)/(th<0?9:top));
  // The grip the road has here; the wheels never turn further than it can take, so the front does not push straight on
  const nw=v.wheelPos.length,ice=W.ice?.at(v.pos.x,v.pos.z),grip=v.bars?ice?.62:.95:(1-.28*W.rain-.45*W.snow*(v.kind==='plow'?.4:1))*(ice?.42:1);if(!v.own)steerCar(v,st,fs,grip,hb,dt);
  const all=v.awd||v.kind==='pickup'||v.kind==='offroader'||v.kind==='police',sn=v.steerN||2;if(v.own)th=W.army.drive(v,dt,dr);else for(let i=0;i<nw;i++){c.setWheelSteering(i,i<sn?v.steer*(i>1?.55:1):0);c.setWheelEngineForce(i,-pw/(all?nw:nw-2)*(i>1||all?1:0));c.setWheelBrake(i,v.mass*(br*.028+(hb&&i>1?.05:0)+(dr&&!th&&!br?.0016:0))*4/nw);c.setWheelFrictionSlip(i,(i<2?1.9:hb?.8:1.75)*grip);}
  const dw=wet(v.pos.x,v.pos.y,v.pos.z);if(dw>.12){const k=clamp(dw/v.size[1]);if(!v.inw&&Math.abs(fs)>2.5)W.splash(arr(v.pos.x+f.x*1.5,v.pos.y+dw,v.pos.z+f.z*1.5),clamp(Math.abs(fs)*.12,.3,1));v.inw=1;v.body3.setLinearDamping(.05+k*1.6);v.body3.setAngularDamping(.6+k*2);if(k>.25)v.body3.applyImpulse({x:0,y:v.mass*9.81*dt*clamp(k*1.05,0,.9),z:0},true);
    if(k>.62&&!v.flood){v.flood=1;if(dr){sfx.play('engine_off',{p:A(v.pos)});v.eng?.stop();v.eng=null;ui.toast('The engine is flooded');}v.on=false;}}else if(v.inw){v.inw=0;v.body3.setLinearDamping(.05);v.body3.setAngularDamping(.6);}
  if(v.plow&&!v.own)W.army.plow(v,dt,Math.abs(th));else if(v.own!=='track')crashScan(v,dt);if(v.own!=='track')c.updateVehicle(dt,undefined,((G.CAR<<16)|(G.STATIC|G.LOW|G.DEBRIS))>>>0,k=>W.phys.map.get(k.handle)?.v!==v);
  v.th=damp(v.th||0,Math.abs(th),8,dt);const g=Math.max(1,Math.min(5,1+Math.floor(Math.abs(fs)/(top/5))));v.gear=fs<-.5?'R':dr?g:'P';const rr=(Math.abs(fs)%(top/5))/(top/5);v.rpm=damp(v.rpm,dr?clamp(.12+v.th*.12+rr*.62+(Math.abs(fs)<1?v.th*.3:0)):0,6,dt);
  const side=tv.set(1,0,0).applyQuaternion(tq);v.skid=clamp((Math.abs(lv.x*side.x+lv.z*side.z)-2.2)/5+(hb&&Math.abs(fs)>4?.7:0)+(br>.9&&Math.abs(fs)>9?.5:0));
  const dv=Math.hypot(lv.x-(v.lv?.x||0),lv.y-(v.lv?.y||0),lv.z-(v.lv?.z||0));if(v.lv&&dv>3.2&&W.t-(v.lc||0)>.3){if(v===W.drive)W.log.push(['carhit']);v.lc=W.t;const d=arr(lv.x-v.lv.x,0,lv.z-v.lv.z).normalize(),at=arr(v.pos.x-d.x*v.size[2]*.45,v.pos.y+.6,v.pos.z-d.z*v.size[2]*.45);{const m=hear.struck(v,at);if(!m&&Math.abs(lv.y-v.lv.y)>dv*.7)sfx.play('car_thump',{p:A(v.pos),v:clamp(dv*.25,.5,1.6)});else sfx.crash(dv*1.4,{p:A(at),mat:m});}W.hurtCar(v,dv*9,at,d);W.fx.sparks(at,dv*2|0,5);if(dr){W.shake(clamp(dv*.08),at);if(dv>9)W.hurt(dv*.02);}}{const s1=Math.hypot(lv.x,lv.z),D=v.hd||(v.hd=new V3());v.hv=(v.hv||0)-24*dt;if(s1>=v.hv){v.hv=s1;if(s1>1)D.set(lv.x/s1,0,lv.z/s1);}else if(v.hv-s1>5&&(s1<v.hv*.3||dv<.8)){const k=v.hv,e=D.clone(),at=v.pos.clone().addScaledVector(e,v.size[2]*.47);at.y+=.6;v.hv=s1;v.ht=W.t+.6;crumple(v,at,e,(k-s1)*.02);punch(v,e,k,s1);}
    if(v.ht>W.t){const b=lv.x*D.x+lv.z*D.z;if(b<-.5){v.body3.setLinvel({x:lv.x-D.x*(b+.5),y:lv.y,z:lv.z-D.z*(b+.5)},true);}}} // folded steel does not spring back // a stop takes a few steps: judge it whole
  v.lv={x:lv.x,y:lv.y,z:lv.z};if(dr||v.auto)v.settled=v.calm=0;else if(!v.settled){v.calm=Math.hypot(lv.x,lv.y,lv.z)<.06?(v.calm||0)+dt:0;if(v.calm>.7)v.settled=1;}
  // smoke, fire and what comes after: fuel.js
}
function drawCar(v,a,dt){const t=v.body3.translation(),r=v.body3.rotation();v.pos.set(t.x,t.y,t.z);v.q.set(r.x,r.y,r.z,r.w);const g=v.group;const d=Math.hypot(t.x-cam.position.x,t.z-cam.position.z);g.visible=d<(v.own==='air'?700:W.q.low||W.q.lite?60:95);const cs=v===W.drive||d<(W.q.low||W.q.lite?16:30);if(cs!==v.cs){v.cs=cs;g.traverse(o=>{if(o.isMesh){o.userData.cs??=o.castShadow;o.castShadow=cs&&o.userData.cs;o.layers.mask=3;}});}if(!g.visible&&!v.on)return;
  g.position.lerpVectors(v.pp,v.pos,a);g.quaternion.slerpQuaternions(v.pq,v.q,a);if(v.own==='air')W.planes.draw(v,v.near?dt:0);else if(v.track||v.tur||v.rotor)W.army.draw(v,v.near?dt:0);if(v.near&&!v.own)for(let i=0;i<v.wheels.length;i++){const L=v.ctl.wheelSuspensionLength(i)??.2;v.wl[i]=damp(v.wl[i],L,25,dt);const w=v.wheels[i],R=(v.wheelRadii||[])[i]||v.wheelR;v.wa[i]-=(v.fs||0)/R*dt;w.position.y=v.wheelPos[i][1]+(v.rest||.22)*.75-v.wl[i];te.set(v.wa[i],i<(v.steerN||2)?v.steer*(i>1?.55:1):0,0,'YXZ');w.quaternion.setFromEuler(te);}
  const stop=v.auto?v.auto.br>.1:v===W.drive&&W.in.my<0;v.setLights(v.on,stop);const f=tv.set(0,0,-1).applyQuaternion(g.quaternion);if(v.on){const h=v.lights.head;const m=tv2.set((h[0][0]+h[1][0])/2,h[0][1]+.05,Math.min(h[0][2],h[1][2])-.15).applyQuaternion(g.quaternion).add(g.position);Object.assign(v.hl,{x:m.x,y:m.y,z:m.z,dx:f.x,dy:f.y-.05,dz:f.z,i:420,on:1,prio:v===W.drive?30:0});const b=tv2.set(0,.8,v.size[2]/2+.25).applyQuaternion(g.quaternion).add(g.position);Object.assign(v.tl,{x:b.x,y:b.y,z:b.z,i:stop?5:1.6,on:1});}else{v.hl.on=0;v.tl.on=0;}
  if(v.siren!=null){v.setSiren?.(W.t);}
  if(v.eng)v.eng.set({p:A(v.pos),rpm:v.rpm,load:v.th,speed:Math.abs(v.fs||0),skid:v.loose?0:v.skid*(1-W.snow*.7),inside:W.camMode?1:0});}
const diesel=v=>/^(truck|tank|tractor)$/.test(v.sound||v.kind)?'_diesel':'';
function enterCar(v){if(v.wreck)return;if(v.flood&&!(v.inw=wet(v.pos.x,v.pos.y,v.pos.z)/v.size[1]>.6))v.flood=0;W.wakeCar(v);W.drive=v;sfx.ruin?.();if(v.ownPart)for(let i=0;i<v.parts;i++)W.des.job(()=>v.ownPart(i));v.on=!!v.on||dark();v.swing?.(0,.42);const P=W.player;P.col.setEnabled(false);const hd=W.army.door(v);sfx.play(hd||'cardoor_open',{p:A(v.pos)});if(!hd)setTimeout(()=>sfx.play('cardoor_close',{p:A(v.pos)}),420);const heli=v.rotor||v.own==='air';v.cranks=(v.cranks||0)+1;const n=v.cranks;setTimeout(()=>{if(W.drive===v&&n===v.cranks&&!heli&&v.kind!=='waymo')sfx.play('starter'+diesel(v),{p:A(v.pos)});},700);setTimeout(()=>{if(W.drive===v&&n===v.cranks&&!v.eng&&!v.flood){v.eng=v.own==='air'?W.planes.engine(v):W.army.engine(v)||sfx.engine(v.kind);v.eng.rise?.(.8);}},heli?1250:1950);if(v.beacons?.length)v.siren=1;ui.setDriving(true);setView(null);(v.own==='air'?W.planes:W.army).enter(v);}
function exitCar(){const v=W.drive;if(!v)return;W.drive=null;(v.own==='air'?W.planes:W.army).leave(v);const hd=W.army.door(v);const P=W.player,t=v.body3.translation();v.group.updateMatrixWorld();for(const s of[-1,1]){const o=tv.set(s*(v.size[0]/2+.55),.6,v.door||0).applyQuaternion(v.q).add(tv2.set(t.x,t.y,t.z)).clone();const h=v.door?null:W.phys.ray(arr(t.x,t.y+1,t.z),o.clone().sub(tv.set(t.x,t.y+1,t.z)).normalize(),1.7,null);if(!h||h.e?.t==='car'||s===1){P.p.set(o.x,Math.max(W.ter.h(o.x,o.z),o.y-.5)+.05,o.z);break;}}
  P.v.set(0,0,0);P.body.setTranslation({x:P.p.x,y:P.p.y+.9,z:P.p.z},true);P.body.setNextKinematicTranslation({x:P.p.x,y:P.p.y+.9,z:P.p.z});P.pp.copy(P.p);P.col.setEnabled(true);const e=tv.set(0,0,-1).applyQuaternion(v.q);P.yaw=Math.atan2(-e.x,-e.z);P.pitch=0;v.swing?.(0,.5);sfx.play(hd||'cardoor_open',{p:A(v.pos)});if(!hd)setTimeout(()=>sfx.play('cardoor_close',{p:A(v.pos)}),500);if(v.eng&&!v.rotor&&v.own!=='air')sfx.play('engine_off'+diesel(v),{p:A(v.pos)});if(!v.aloft){v.eng?.stop();v.eng=null;}if(v.own==='air')W.planes.out(v);v.siren=null;v.setSiren?.(null);ui.setDriving(false);setView(ui.slots?.[ui.sel]);W.creative?.select(ui.slots?.[ui.sel]);}

// ------------------------------------------------------------------ player
W.in={mx:0,my:0,lx:0,ly:0};
W.shake=(k,p)=>{const d=p?Math.hypot(p.x-cam.position.x,p.z-cam.position.z):0;W.shakeV=Math.min(1.4,W.shakeV+k/(1+d*.12));};
// v: how much of the health it takes. src: where it came from, by: what did it
W.hurt=(v,src,by)=>{if(W.god||W.magic?.block(src,v)||W.bonk?.block(src,v))return;if(W.drive?.armor>1)v/=W.drive.armor*2;const P=W.player;if(P.tough>W.t)v*=.5;P.hp-=v;P.hurtT=0;let a;if(src){const x=src.x-P.p.x,z=src.z-P.p.z,s=Math.sin(P.yaw),c=Math.cos(P.yaw);a=Math.atan2(x*c-z*s,-x*s-z*c);}ui.damage(v,a);sfx.play('body_fall',{v:.5});if(P.hp>0)return;if(W.story?.fell(by)||W.royale?.on&&W.royale.fell(by))return;
  if(W.net?.on)W.net.deaths++;W.paper?.note('died');W.high?.clear();P.hp=1;const home=W.realm?.die();ui.card(W.eaten?'A sandworm swallowed you whole':by?by+' got you':'You were knocked out','You died',4200);ui.toast(home?'You wake up in daylight, back at the start':W.metro?.below?'You wake up in the street above':'You are back at the start',5000);const s=W.metro?.below?W.metro.home():W.town.spawn;teleport(s.x,s.z,s.yaw);P.black=1;};
function teleport(x,z,yaw,y){if(W.drive)exitCar();if(W.aboard?.on)W.aboard.leave();if(W.flat?.on&&x<FAR)W.flat.leave();const P=W.player;P.p.set(x,y??(W.flat?.on?W.ter.h(x,z):Math.max(W.ter.h(x,z),town.deckY(x,z)))+.05,z);P.pp.copy(P.p);P.v.set(0,0,0);if(yaw!=null)P.yaw=yaw;P.body.setTranslation({x:P.p.x,y:P.p.y+.9,z:P.p.z},true);P.body.setNextKinematicTranslation({x:P.p.x,y:P.p.y+.9,z:P.p.z});cam.position.set(P.p.x,P.p.y+1.66,P.p.z);P.ey=P.p.y;W.phys.ground([P.p],1);W.jumped=1;}
// Standing in the middle of a cupboard makes every step slow and holds the player: what they are already inside of does not block until they are out of it
let BODY=null;function overlaps(P,ms){if(P.inside?W.sf%6:ms<1.2)return;BODY||=new RAPIER.Capsule(.52,.2);const s=new Set();W.phys.w.intersectionsWithShape({x:P.p.x,y:P.p.y+.88,z:P.p.z},{x:0,y:0,z:0,w:1},BODY,c=>{const e=W.phys.map.get(c.handle);if(e?.t==='piece'&&!e.p.sup||e?.t==='debris')s.add(c.handle);return true;},undefined,((G.PLAYER<<16)|G.ALL&~G.PLAYER)>>>0);P.inside=s.size?s:null;}
// How fast to rise or sink: swimming goes where one looks, Space lifts, Z sinks; left alone the body comes up and lies at the surface
function swimV(P,I,deep,run){const sp=run?2.5:1.6,look=Math.sin(P.pitch)*I.my*sp;if(I.crouch||look<-.5)P.dive=1;else if(deep<1.7)P.dive=0;const top=(deep-1.44)*3.2+Math.sin(W.t*1.7)*.06;if(!P.dive&&deep<1.75&&!(look<-.5))return clamp(top,-1.4,1.8);
  return Math.min((look+(I.jump?1.7:0)-(I.crouch?1.6:0)||.32),Math.max(-9,top+.2));}
function stepPlayer(dt){if(W.creative?.step(dt))return;if(W.royale?.step(dt))return;if(W.planes?.fall(dt))return;if(W.sled?.step(dt))return;if(W.horses?.step(dt))return;if(W.bikes?.step(dt))return;if(W.aboard?.step(dt))return;if(W.audience?.step(dt))return;if(W.climb?.step(dt))return;
  const P=W.player,I=W.in;P.pp.copy(P.p);const cr=(I.crouch&&!P.swim)||P.stuck;P.eye=damp(P.eye,W.shade?.slip?.55:cr?1.02:1.66,10,dt);if(P.vault>0)P.vault-=dt;const deep=P.wet=wet(P.p.x,P.p.y,P.p.z),swim=P.swim=!(P.vault>0)&&(deep>1.22||P.swim&&deep>1.05),run=I.sprint&&(!cr||swim)&&I.my>.2,wade=clamp(deep/1.2),sp=swim?run?2.3:1.5:(W.shade?.slip?7.6:cr?1.35:run?5.2:2.7)*(1-.62*wade)*(W.creatures?.hex??1)*(P.swift>W.t?1.4:1)*(W.high?.run??1);let mx=I.mx,mz=-I.my;const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}
  if(swim&&P.dive)mz*=Math.cos(P.pitch);const c=Math.cos(P.yaw),s=Math.sin(P.yaw),wx=(mx*c+mz*s)*sp,wz=(-mx*s+mz*c)*sp,k=P.gr?W.ice?.at(P.p.x,P.p.z)&&P.p.y-W.ter.h(P.p.x,P.p.z)<.3?1.9:12:swim?3:2;const H=W.hop,hy=H.look();H.step(dt);const hc=Math.cos(hy),hs=Math.sin(hy),dry=!swim&&deep<.3,hk=P.gr&&dry?H.ground(sp,I.jump&&!P.jl)??k:k;if(!(dry&&!P.gr&&H.air(dt,mx*hc+mz*hs,-mx*hs+mz*hc,mz<0&&!mx))){P.v.x=damp(P.v.x,wx,hk,dt);P.v.z=damp(P.v.z,wz,hk,dt);}
  if(I.jump&&P.gr&&!P.jl){P.v.y=4.4;P.gr=false;P.jl=1;H.jump();sfx.play('jump');}if(!I.jump)P.jl=0;if(swim){if(!P.sw0&&P.v.y<-2.5)W.splash(arr(P.p.x,P.p.y+deep,P.p.z),clamp(-P.v.y*.13));P.v.y=damp(P.v.y,swimV(P,I,deep,run),deep<1.6&&!P.dive?6:3.2,dt);P.gr=false;P.air=0;W.soft=0;
    // at the edge Space pulls the player up on a jetty, a rock or the bank
    if(I.jump&&deep<1.75&&P.edge>0){P.v.y=4.3;P.vault=.42;P.edge=0;sfx.play('step_water',{v:1});W.splash(arr(P.p.x,P.p.y+deep,P.p.z),.15);}}else P.v.y-=(P.v.y>0?11.5:15)*(W.grav??1)*(W.high?.fall??1)*dt;P.sw0=swim;if(P.gr&&P.v.y<-1.2)P.v.y=-1.2;
  const mv={x:P.v.x*dt,y:P.v.y*dt,z:P.v.z*dt};if(P.gr&&P.nm&&P.v.y<=0)mv.y=-(P.nm.x*mv.x+P.nm.z*mv.z)/P.nm.y-.012;const nm=P.nm;P.nm=null;const cc=W.phys.cc,F=((G.PLAYER<<16)|(G.ALL&~G.PLAYER))>>>0;const free=P.inside?c=>!P.inside.has(c.handle):undefined,c0=performance.now();cc.computeColliderMovement(P.col,mv,undefined,F,free);let m=cc.computedMovement(),g=cc.computedGrounded();
  // The controller now and then refuses a step where a wall or door meets the floor: ask again without the push downwards
  if(g&&Math.hypot(m.x,m.z)<Math.hypot(mv.x,mv.z)*.3){cc.computeColliderMovement(P.col,{x:mv.x,y:0,z:mv.z},undefined,F,free);const q=cc.computedMovement();if(Math.hypot(q.x,q.z)>Math.hypot(m.x,m.z))m=q;}if(P.v.y>1)g=false;
  // Who stands still stays there: the push downwards would let the player creep down every slope
  if(g&&nm&&!l&&P.gr&&!swim&&Math.hypot(P.v.x,P.v.z)<.05){const h=Math.hypot(m.x,m.z),n=Math.hypot(nm.x,nm.z);if(n>.01&&h<.012&&nm.x*m.x+nm.z*m.z>.9*h*n)m={x:0,y:m.y,z:0};}
  overlaps(P,performance.now()-c0);
  const fall=P.v.y;let wall=0;for(let i=0;i<W.phys.cc.numComputedCollisions();i++){const q=W.phys.cc.computedCollision(i);if(!q?.collider)continue;if(q.normal1.y>.55){if(!P.nm||q.normal1.y<P.nm.y)P.nm={...q.normal1};}if(Math.abs(q.normal1.y)>.6)continue;wall=1;const e=W.phys.map.get(q.collider.handle);if(!e||e.t==='ground')continue;const key=e.p?.grp||e;const now=W.t;if(W.tch.size>60)W.tch.clear();if((W.tch.get(key)||-9)<now-.9){const v=Math.hypot(P.v.x,P.v.z);if(v>.5){bump(e,e.t!=='debris'?arr(q.witness1.x,q.witness1.y,q.witness1.z):arr(P.p.x,P.p.y+1,P.p.z),v);P.noise=Math.max(P.noise,.25);}}W.tch.set(key,now);}
  P.p.x+=m.x;P.p.y+=m.y;P.p.z+=m.z;const gh=W.ter.h(P.p.x,P.p.z);if(P.p.y<gh-.4)P.p.y=gh+.05;P.body.setNextKinematicTranslation({x:P.p.x,y:P.p.y+.9,z:P.p.z});
  if(dt>0){const ax=m.x/dt,az=m.z/dt;if(Math.hypot(ax,az)<Math.hypot(P.v.x,P.v.z)*(wall&&dry&&H.flying?.97:.3))H.wall(ax,az);}
  if(swim){const w=Math.hypot(mv.x,mv.z);P.edge=w>.006&&Math.hypot(m.x,m.z)<w*.55?.3:Math.max(0,(P.edge||0)-dt);}
  if(m.y<mv.y*.2&&P.v.y>0&&!g&&m.y<=0)P.v.y=0;
  if(!swim&&deep>.08&&!(P.wd>.08)){P.wt=W.t;W.splash(arr(P.p.x,P.p.y+deep,P.p.z),clamp(-fall*.12+P.sp*.04,.05,1));}P.wd=deep;if(g&&!P.gr){const h=-fall*(1-.7*wade);if(P.air>.18){H.land();const sf=floorOf();sfx.step(sf,{land:clamp((h-3)/8)});P.dip=clamp(h*.02,0,.16);W.log.push(['land',sf]);if(h>10.5&&!W.soft&&!(W.high?.fall<1))W.hurt((h-10.5)*.12);W.soft=0;}P.air=0;}P.gr=g;if(!g)P.air+=dt;
  const v=Math.hypot(m.x,m.z)/dt;P.sp=v;if(swim){P.stroke=(P.stroke||0)+v*dt;if(P.stroke>1.15){P.stroke=0;if(sfx.meta?.has?.('swim_stroke'))sfx.play('swim_stroke',{v:W.sea?.under?.6:.9});else{sfx.play('step_water',{v:.8,rate:.8});if(!W.sea?.under)sfx.splash(0,{v:.35});}if(!W.sea?.under)W.sea?.ripple(P.p.x-Math.sin(P.yaw)*.6,P.p.z-Math.cos(P.yaw)*.6,.55);else if(Math.random()<.5)W.sea.bubbles(P,2);W.log.push(['step','swim']);P.noise=Math.max(P.noise,.4);}}else if(g&&v>.4){P.dist+=v*dt;const st=cr?.72:run?1.42:.82;if(P.dist>st){P.dist=0;if(deep>.04)W.sea?.ripple(P.p.x+Math.sin(P.bob)*.12,P.p.z,.2+Math.min(.5,v*.1));const sf=floorOf();sfx.step(sf,{run,crouch:cr});W.log.push(['step',sf]);P.noise=Math.max(P.noise,cr?.1:run?.8:.4);brush(v);}}
  P.bob+=v*dt*(run?2.05:3.1);P.tired=clamp((P.tired||0)+(run?dt*.09:-dt*.14));if(P.tired>.45&&W.t>(P.nb||0)){sfx.breath(run);P.nb=W.t+lerp(1.5,.72,P.tired);}
}
// Walking into something, v in m/s
const hear=W.hear=new Hear(W,sfx,occ);
const bump=W.bump=(e,p,v)=>{hear.brushIvy(e,p,clamp(v*.35,.4,1.2));W.sfx.touchPiece(e.t==='car'?{snd:'metal',kind:carPart(e.v,p)}:e.p||{snd:e.snd||'wood',kind:e.t==='tree'?e.k:e.t==='door'?'door':undefined},{p,v:clamp(v*.3,.25,1.2)});};
// Which part of a car a point is on: tyre, window or the bodywork
function carPart(v,p){v.group.updateMatrixWorld();const l=v.group.worldToLocal(new V3(p.x,p.y,p.z)),R=v.wheelRadii||[];for(let i=0;i<v.wheelPos.length;i++){const w=v.wheelPos[i],r=(R[i]||v.wheelR)+.05;if(Math.hypot(l.y-w[1],l.z-w[2])<r&&Math.abs(l.x-w[0])<.35)return'tyre';}const n=v.nearestPane?.(l)??-1;if(n>=0){const c=v.panes[n],s=c.size;if(Math.abs(l.x-c.center.x)<s.x/2+.12&&Math.abs(l.y-c.center.y)<s.y/2+.05&&Math.abs(l.z-c.center.z)<s.z/2+.12)return'window';}return'car';}
function floorOf(){const P=W.player;if(P.wet>.05)return'water';const h=W.phys.ray(arr(P.p.x,P.p.y+.35,P.p.z),{x:0,y:-1,z:0},1,null);if(h?.e){if(h.e.t==='piece')return h.e.p.m||h.e.p.snd;if(h.e.m)return h.e.m;if(h.e.t==='debris')return h.e.snd;if(h.e.t==='car')return'metal';}return W.ter.surface(P.p.x,P.p.z,W.snow);}
const floorAt=p=>W.ter.surface(p.x,p.z,W.snow);
function brush(v){const P=W.player,a=W.underGrid.get((P.p.x>>3)+','+(P.p.z>>3));if(!a)return;for(const u of a){if(Math.hypot(u.x-P.p.x,u.z-P.p.z)<(u.r||.6)*u.s+.25){W.log.push(['brush',u.k]);if(u.snd==='foliage'||!u.snd)sfx.thing(['corn','bush','reed','flower','fern','wheat','grass','shrub','hedge'].includes(u.k)?u.k:'bush',{p:[u.x,u.y+.4,u.z],v:clamp(.35+v*.2)});else if(u.k==='deadBranch')sfx.play('branch_snap',{p:[u.x,u.y,u.z],v:.6});P.noise=Math.max(P.noise,.5);break;}}}

// ------------------------------------------------------------------ hands, shooting
function setView(it){W.item=it&&it.tab==='weapons'?it:null;W.reload=0;W.rtk=null;const g=W.item&&GUNS[W.item.id];W.vm=W.arms.select(g&&!W.drive?W.item.id:'hands');if(!g||W.drive){ui?.setAmmo(null);return;}
  sfx.play('cloth');sfx.play('draw_'+(SWORDS[W.item.id]?'sword':W.item.id==='wand'||W.item.id==='star'?'tool':g.odd?'cell':W.item.id==='saber'?'grenade':{pistol:'pistol',revolver:'pistol',smg:'pistol',rifle:'long',shotgun:'long',launcher:'launcher',grenade:'grenade',crowbar:'crowbar',flashlight:'torch',magnum:'pistol',glauncher:'launcher',minigun:'launcher',flamer:'launcher',sniper:'long',assault:'long',lmg:'long',double:'long',lever:'long'}[W.item.id]||'tool'));const am=W.am[W.item.id]||(W.am[W.item.id]={c:g.mag,s:g.spare});ui.setAmmo(g.melee||g.free?null:am.c,am.s);}
// A tool or a fist arrives: viewmodel.js calls this on the frame of contact and shakes the view when it returns true
function contact(kind,reach){const g=GUNS[kind],o=cam.getWorldPosition(new V3()),d=cam.getWorldDirection(new V3()),h=W.phys.ray(o,d,reach,null),w=d.y<0&&waterHit(o,d,h?h.t:reach);if(w){W.splash(w,g?.5:.2);return false;}const lf=hear.leaf(o,d,h?Math.min(h.t,reach):reach);if(lf)hear.rustle(lf,g||kind==='heavy'?1.3:.9);const e=h?.e;if(!e)return false;if(kind==='saber')W.bonk.cut(h,d);const big=kind==='heavy',dmg=(g?g.dmg:big?24:9)*(W.high?.punch??1),P=W.player;
  if(e.hurt){if(g)W.sfx.tool(kind,'fabric',{p:h.p,v:.8});e.hurt(dmg,h.p,d,undefined,{kind:g?kind:big?'heavy':'fist',dist:h.t});if(!g){if(e.t!=='person')W.sfx.play(big?'punch_heavy':'punch_light',{p:h.p});}else if(big||GUNS[kind].heavy)W.sfx.play('body_fall',{p:h.p,v:.6});ui.hitMarker();W.shake(big||g?.1:.04);return true;}
  if(g){strike(h,d,dmg,g.heavy?2.4:1.3,kind);W.shake(kind==='hammer'?.2:g.heavy?.14:.07);P.noise=.8;return true;}
  P.noise=Math.max(P.noise,big?.6:.4);W.shake(big?.09:.03);if(e.t==='ground'||e.t==='tree'||e.t==='car'&&!big||e.p?.sup&&!e.p.g)knock(h,d,big?1.6:1.3);else strike(h,d,dmg,big?1.1:.5,big?'heavy':'fist');return true;}
const nearest=()=>{const h=W.phys.ray(cam.getWorldPosition(new V3()),cam.getWorldDirection(new V3()),3,null);return h?h.t:3;};
// Where a line first meets water before it has gone max metres
function waterHit(o,d,max){for(let t=.4;t<=max+.3;t+=t<12?.4:1.5){const q=Math.min(t,max),y=o.y+d.y*q;if(wet(o.x+d.x*q,y,o.z+d.z*q)>0){const s=town.waterY(o.x+d.x*q,o.z+d.z*q),k=(s-o.y)/d.y;return arr(o.x+d.x*k,s+.01,o.z+d.z*k);}if(q===max)break;}return null;}
// A fist on something that will not break: the sound of it, and a shove
function knock(h,d,v){const e=h.e,at={p:h.p,v};if(e.t==='person')return W.people.touch(e,d);if(e.t==='creature'||e.t==='limb'||e.t==='desert'){W.sfx.touch(e.snd||'fabric',{p:h.p,v:.8});e.hurt(4,h.p,d);return;}hear.brushIvy(e,h.p,v);
  if(e.t==='door'){W.sfx.touchPiece({snd:e.snd,kind:'door'},at);return;}if(e.t==='car'){W.wakeCar(e.v);W.sfx.thing(carPart(e.v,h.p),at);e.v.body3.applyImpulseAtPoint({x:d.x*60,y:0,z:d.z*60},h.p,true);return;}if(e.t==='tree'){W.sfx.thing(e.k||'tree',at);return;}if(e.t==='ground'){sfx.step(floorAt(h.p),{p:A(h.p),crouch:1});return;}
  if(e.t==='debris'){if(e.body)W.des.free(e);e.body?.applyImpulseAtPoint({x:d.x*Math.min(28,e.mass*2.4),y:Math.min(12,e.mass*.8),z:d.z*Math.min(28,e.mass*2.4)},h.p,true);}W.sfx.touchPiece(e.p||{snd:e.snd},at);}
W.knock=knock;
function fire(){
  const it=W.item,g=it&&GUNS[it.id];if(W.t<W.next||W.reload>0||W.drive)return;if(!g||g.melee){W.arms.swing(W.held);if(W.net)W.net.swings++;return;}if(g.shot==='arrow'&&!W.shots.loose&&W.am[it.id].c>0||g.hold&&!W.bonk.loose&&(g.free||W.am[it.id].c>0)||g.spin&&W.arms.spin<.8&&W.am[it.id].c>0)return;const P=W.player,o=cam.getWorldPosition(new V3()),d=cam.getWorldDirection(new V3());W.next=W.t+60/g.rpm;W.arms.fired();
  const am=W.am[it.id];if(am.c<=0){sfx.play('gun_dry');reload();W.trig=0;return;}if(!g.free){am.c--;ui.setAmmo(am.c,am.s);}P.noise=1;W.net?.shot(it.id,o,d);
  const mz=W.third.muzzle()||(W.vm?.m?.muzzle?W.vm.m.group.localToWorld(new V3(...W.vm.m.muzzle)):o.clone().addScaledVector(d,.6));
  if(g.odd)W.bonk.fire(it.id,g,o,d,mz);
  else if(g.shot&&g.shot!=='bullet'){if(g.shot==='shell')sfx.gun('glauncher',{});if(g.shot==='arrow')sfx.play('bow_shot');W.shots.fire(g,o,d,mz);if(g.shot==='shell')W.fx.p(mz,{x:d.x*2,y:.5,z:d.z*2},{size:.2,grow:3,life:1.1,col:[.6,.6,.6],a:.3});}
  else if(g.proj){throwIt(g.proj,o,d,mz);if(g.proj==='rocket'){sfx.gun('launcher',{});W.fx.dust(o.clone().addScaledVector(d,-1),10,.6,[.6,.6,.6],2);}else sfx.play('swing_light');}
  else{sfx.gun(it.id,{});W.flash(mz,[1,.78,.45],46*g.fl,14,.05);W.fx.p(mz,{x:d.x*2,y:d.y*2,z:d.z*2},{size:.16*g.fl,grow:.6,life:.05,col:[1,.72,.35],a:.9,k:1});W.fx.p(mz,{x:d.x*1.4,y:.4,z:d.z*1.4},{size:.12,grow:3,life:.9,col:[.6,.6,.6],a:.16});
    if(g.brass)W.delay.push([g.brass+.18,()=>sfx.play('shell_casing',{p:A(P.p),v:g.auto?.5:1})]);if(g.cock)W.delay.push([g.cock[0],()=>sfx.play(g.cock[1])]);if(g.trace&&am.c%g.trace===0)W.fx.p(mz,{x:d.x*190,y:d.y*190,z:d.z*190},{size:.045,grow:0,life:.35,col:[1.6,.9,.3],a:.9,k:1,drag:0});if(g.scope)W.scope.shot();if(!GUNS2[it.id])W.delay.push([it.id==='rifle'?.55:it.id==='shotgun'?.4:.28,()=>sfx.play(it.id==='shotgun'?'shotshell':'shell_casing',{p:A(P.p)})]);if(it.id==='rifle')W.delay.push([.3,()=>sfx.reload('rifle',{step:0})]);if(it.id==='shotgun')W.delay.push([.25,()=>sfx.reload('shotgun',{step:2})]);
    if(g.shot==='bullet')W.shots.fire(g,o,d,mz);else{const sp=g.spread*(W.in.aim?.35:1)*(1+P.sp*.25);for(let i=0;i<(g.pel||1);i++){const dd=d.clone().add(tv.set((Math.random()-.5)*2*sp,(Math.random()-.5)*2*sp,(Math.random()-.5)*2*sp)).normalize();let h=W.phys.ray(o,dd,320,null);W.birds?.shot(o,dd,h?h.t:320);if(dd.y<0){const w=waterHit(o,dd,h?h.t:320);if(w){W.splash(w,.25);continue;}}for(let n=0;h&&n<2;n++){const gl=h.e?.p?.g||h.e?.p?.snd==='glass';if(!n&&!i){const lf=hear.leaf(o,dd,Math.min(h.t,24),.6);if(lf)hear.rustle(lf);}strike(h,dd,g.dmg,g.pow||(g.pel?.7:1.1));if(!gl)break;h=W.phys.ray(h.p.clone().addScaledVector(dd,.05),dd,100,h.e);}}}}
  P.pitch=clamp(P.pitch+g.rec*(W.in.aim?.6:1),-1.5,1.5);P.yaw+=(Math.random()-.5)*g.rec*.5;W.shake(g.rec*2.2);if(am.c<=0&&am.s>0)W.delay.push([.35,()=>{if(W.item===it)reload();}]);
}
function reload(){const it=W.item,g=it&&GUNS[it.id];if(!g||g.melee||W.reload>0)return;const am=W.am[it.id];if(!am||am.c>=g.mag||am.s<=0)return; /* none yet: chosen for the first time inside a car */const tk=W.rtk={};W.reload=g.re||(it.id==='shotgun'?1.9:1.5);W.arms.reload(W.reload);if(g.rs)for(const[t,n]of g.rs)W.delay.push([t,()=>{if(W.rtk===tk)sfx.play(n);}]);else[0,.55,1.05].forEach((t,i)=>W.delay.push([t+.1,()=>sfx.reload(it.id,{step:i})]));W.delay.push([W.reload,()=>{if(W.item!==it||W.rtk!==tk)return;const n=Math.min(g.mag-am.c,am.s);am.c+=n;am.s-=n;ui.setAmmo(am.c,am.s);}]);}
function strike(h,d,dmg,pow,melee){const e=h.e,p=h.p,n=h.n;if(!e){return;}if(e.t==='ball'){W.ball.push(d,pow*(melee?2.4:5));W.sfx.play('ball_bounce',{p});return;}if(e.t==='story'){if(melee)W.sfx.tool(melee,'concrete',{p});e.hit(dmg,p);return;}if(e.t==='limb'||e.t==='desert'){if(melee)W.sfx.tool(melee,e.snd||'fabric',{p,v:.8});e.hurt(dmg,p,d);return;}if(e.t==='creature'){if(melee)W.sfx.tool(melee,'fabric',{p,v:.9});e.hurt(dmg*(melee?.9:1),p,d,undefined,{kind:melee||W.item?.id,dist:h.t});ui.hitMarker(e.c.dead);return;}if(e.t==='person'){if(melee)W.sfx.tool(melee,'fabric',{p,v:.8});e.hurt(dmg*(melee?.8:1),p,d,undefined,{kind:melee||W.item?.id,dist:h.t,force:h.force});ui.hitMarker(e.person.dead);return;}const m=e.t==='car'?{tyre:'rubber',window:'glass'}[carPart(e.v,p)]||'metal':e.p?.snd||e.snd||(e.t==='tree'?'wood':'dirt');hear.brushIvy(e,p);if(melee&&e.t!=='ground')W.sfx.tool(melee,m,{p});if(!melee&&!h.hush&&e.t!=='ground')W.sfx.play('bullet_'+(sfx.meta?.has('bullet_'+m)?m:'dirt'),{p});
  if(e.t==='ground'){const s=W.ter.surface(p.x,p.z,W.snow);const c=s==='asphalt'||s==='concrete'?[.3,.3,.3]:W.snow>.4?[.8,.85,.9]:[.24,.17,.1];W.fx.chips(p,6,c,.025,3,n);W.fx.dust(p,3,.18,c.map(v=>v*1.3),.7);if(!h.hush)hear.ground(s,melee||'shot',p);if(!h.hush&&melee!=='saber')W.fx.decal(p,n,.09);return;}
  if(e.t==='tree'){const w=m==='wood';if((melee==='axe'||melee==='saber')&&W.chop?.hit(e,p,n,d,melee==='saber')){ui.hitMarker(true);return;}W.fx.chips(p,7,w?[.4,.29,.18]:[.45,.44,.42],.035,3,n);if(melee){W.sfx.impact(m,.9,{p});if(w)W.sfx.thing(e.k,{p,v:.8});else W.fx.sparks(p,4,4,n);}W.fx.decal(p,n,.1);return;}
  if(e.t==='car'){const c=carPart(e.v,p),tyre=c==='tyre';if(!tyre)W.fx.sparks(p,8,5,n);W.sfx.impact(tyre?'rubber':c==='window'?'glass':'metal',.7,{p});W.sfx.thing(c,{p,v:.7});W.wakeCar(e.v);W.hurtCar(e.v,dmg*(melee?.8:.45),p,d);e.v.body3.applyImpulseAtPoint({x:d.x*pow*90,y:0,z:d.z*pow*90},p,true);ui.hitMarker();return;}
  if(e.t==='door'){W.fx.chips(p,6,[.42,.3,.2],.03,2.5,n);hitDoor(e,dmg*(melee?1.2:.7),p,d,pow);ui.hitMarker(e.dead);return;}
  if(e.t==='train'){W.rail?.hit(e,p,n);ui.hitMarker();return;}if(e.t==='gate'){e.hit(dmg,p,d);ui.hitMarker();return;}
  if(e.t==='ramp'){W.sfx.impact('wood',.6,{p});return;}
  if(e.t==='nade'){const q=W.projs.find(q=>q.b===e);if(q&&!melee)q.t=0;else e.body?.applyImpulse({x:d.x*3,y:1,z:d.z*3},true);W.sfx.impact('metal',.6,{p});return;} // a shot sets a grenade off
  if(e.t==='metro'||e.t==='train'){W.sfx.impact(m,.6,{p});if(e.lamp!=null){W.metro.dark(e,p);ui.hitMarker(true);return;}if(m==='metal'||m==='glass')W.fx.sparks(p,7,5,n);else W.fx.chips(p,6,m==='wood'?[.42,.3,.2]:m==='ceramic'?[.8,.79,.75]:[.4,.4,.39],.025,3,n);if(e.t==='metro')W.fx.decal(p,n,melee?.09:.075);return;} // down in the metro; a train moves on, so no mark on it
  if(!e.p){W.sfx.impact(m,.6,{p});return;}
  if(m==='metal')W.fx.sparks(p,7,5,n);const st=W.des.hit(e,dmg,p,d,pow);if(!st&&!melee&&e.t==='piece'&&!e.p.g)W.fx.decal(p,n,.075,0,e);ui.hitMarker(st);}
function throwIt(k,o,d,mz,v){const m=k==='rocket'?new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,.4,10).rotateX(Math.PI/2),W.mDark):new THREE.Mesh(new THREE.SphereGeometry(.05,12,8),W.mDark);scene.add(m);const p={k,m,t:k==='rocket'?6:2.6,p:mz.clone(),v:d.clone().multiplyScalar(k==='rocket'?46:14).add(tv.set(0,k==='rocket'?0:2.6,0))};if(v)p.v.copy(v);
  if(k==='grenade'){const e={t:'nade',snd:'metal'};e.body=W.phys.dynamic(o.clone().addScaledVector(d,.5),{x:0,y:0,z:0,w:1},[{k:'sph',s:[.1,.1,.1]}],.45,e,{vel:p.v,ang:{x:6,y:3,z:1},ccd:true,bounce:.45});p.b=e;}else{p.loop=sfx.loop('rocket',{p:A(mz)});p.l=new Light({c:'#ffb060',i:40,r:16,prio:20,fast:1});W.lights.push(p.l);}W.projs.push(p);}
function stepProj(dt){for(let i=W.projs.length-1;i>=0;i--){const p=W.projs[i];p.t-=dt;let boom=p.t<=0;if(p.k==='rocket'){const L=p.v.length()*dt,dn=p.v.clone().normalize(),h=W.phys.ray(p.p,dn,L+.1,null),wa=dn.y<0&&waterHit(p.p,dn,h?h.t:L+.1);if(wa){p.p.copy(wa);W.splash(wa,1);boom=true;}else if(h){p.p.copy(h.p).addScaledVector(h.n,.15);boom=true;}else p.p.addScaledVector(p.v,dt);p.m.lookAt(tv.copy(p.p).add(p.v));Object.assign(p.l,{x:p.p.x,y:p.p.y,z:p.p.z});p.loop.set({p:A(p.p)});W.fx.p(p.p,{x:0,y:.2,z:0},{size:.22,grow:2,life:1.4,col:[.5,.5,.5],a:.3});}
    else{const t=p.b.body.translation();p.p.set(t.x,t.y,t.z);if(!p.w&&wet(t.x,t.y,t.z)>0){p.w=1;W.splash(p.p,.35);p.b.body.setLinearDamping(3);}const v=p.b.body.linvel(),s=Math.hypot(v.x,v.y,v.z);if((p.s||0)-s>1.2)sfx.play('grenade_bounce',{p:A(p.p)});p.s=s;}
    p.m.position.copy(p.p);if(boom){scene.remove(p.m);if(p.b)W.phys.kill(p.b);if(p.loop){p.loop.stop();p.l.on=0;p.l.gone=1;W.lights.splice(W.lights.indexOf(p.l),1);}W.projs.splice(i,1);W.des.blast(p.p.clone(),p.k==='rocket'?5.4:4.8);}}}

// ------------------------------------------------------------------ using things
const LAB={tv:'TV',radio:'Radio',fridge:'Fridge',tap:'Tap',toilet:'Flush',drawer:'Drawer',stove:'Stove',piano:'Play piano',register:'Cash register',phone:'Phone',clock:'Clock',bell:'Ring bell',jukebox:'Jukebox',washer:'Washing machine'};
function findUse(){
  const o=cam.getWorldPosition(tv).clone(),d=cam.getWorldDirection(new V3());let b=null,bs=1e9;const h=W.phys.ray(o,d,2.6,null),lim=(h?h.t:2.4)+.35;
  const c=(p,label,act,rad=.35,bias=0)=>{const x=p.x-o.x,y=p.y-o.y,z=p.z-o.z,t=x*d.x+y*d.y+z*d.z;if(t<0||t>lim+rad*.5||t>2.8)return;const off=Math.sqrt(Math.max(0,x*x+y*y+z*z-t*t));if(off>rad+.12)return;const s=off/rad+t*.25+bias;if(s<bs){bs=s;b={label,act};}};
  if(h?.e?.t==='door'&&h.t<2.3){const D=h.e;b={label:D.locked?'Locked':D.to?'Close door':'Open door',act:()=>setDoor(D,!D.to)};bs=.35;}
  if(h?.e?.t==='car'&&h.t<2.6&&!h.e.v.wreck&&!h.e.v.remote){const v=h.e.v,di=v.doorAt?v.doorAt(h.p):-1;b=di>0?{label:v.doors[di].to?'Close door':'Open door',act:()=>{W.wakeCar(v);v.useDoor(di);}}:{label:v.auto?v.rec.man?'Throw the driver out':'Get in, it drives itself':`${v.rotor||v.own==='air'?'Fly':'Drive'} ${lowName(v.kind)}`,act:()=>enterCar(v)};bs=.1;}
  if(h?.e?.t==='person'&&!h.e.person.rag){const e=h.e;b=W.story?.uses(c,h)||W.audience?.past()||(W.talk.q===e.person||W.royale?.on?null:{label:'Talk',act:()=>W.talk.hello(e.person)});bs=.1;}else{W.story?.uses(c,h);W.favors?.uses(c);W.home?.uses(c);W.cookout?.uses(c);W.stone?.uses(c);W.fish?.uses(c);W.garden?.uses(c);W.ladder?.uses(c);W.paper?.uses(c);W.animals?.uses(c);W.flat?.uses(c);W.royale?.uses(c);W.dial?.uses(c,h);W.lost?.uses(c);W.ball?.uses(c);W.sled?.uses(c);W.horses?.uses(c);W.bikes?.uses(c);W.rail?.uses(c);W.metro?.uses(c);W.planes?.uses(c);W.audience?.uses(c);}
  for(const B of W.near){for(const u of B.uses)if(!u.dead&&u.t!=='staff'&&!(u.grp&&(u.t==='drawer'||u.t==='fridge')&&W.store.has(B,u.grp)))c(u.wp,u.label&&u.t!=='tv'?u.label+(u.on?' (stop)':''):(u.on?'Turn off ':'')+(LAB[u.t]||'Use'),()=>W.store.till(u)||useIt(u),u.r?Math.min(.55,u.r):.4);
    for(const l of B.lights)if(!l.dead&&l.sw)c(l.sw,l.on?'Light off':'Light on',()=>toggleLight(l),.22,-.1);
    for(const D of B.doors)if(!D.dead&&D.to){const w=D.wc();c(w,'Close door',()=>setDoor(D,0),.5,.4);}}
  if(h?.e?.t!=='door'&&h?.e?.t!=='car'){const s=W.store.find(o,d,h);if(s)b=s;}if(h?.e?.item&&h.t<2.6)b=W.store.loose(h.e);else if(!b)for(const e of W.des.live)if(e.item&&e.body){const t=e.body.translation();c(t,'Take',W.store.loose(e).act,.13,.3);if(b?.label==='Take')b=W.store.loose(e);}
  if(!b&&h?.e?.t==='debris'&&h.e.thing)b=W.store.still(h);
  if(!b&&h?.e?.p&&h.t<2.1){const e=h.e;b={label:null,act:()=>{W.sfx.touchPiece(e.p,{p:h.p,v:1.2});}};}else if(!b&&h?.e?.t==='tree'&&h.t<2)b={label:null,act:()=>W.sfx.thing(h.e.k,{p:h.p})};
  return b;}
function toggleLight(l){const same=l.B.lights.filter(x=>!x.dead&&x.sw&&x.sw.distanceTo(l.sw)<.05),on=!l.on;for(const x of same){x.on=on?1:0;if(x.B.L)x.B.L.sv.lt[x.k]=x.on;glow(x);}W.log.push(['switch',on]);sfx.play('light_switch',{p:A(l.sw)});}
// The lift of a tower: a short dark, a bell, and one stands somewhere else in the same building
function ride(u){const p=A(u.wp);if(W.riding)return;if(W.royale?.on){sfx.play('door_latch',{p,v:.6});return ui.toast?.('The elevator is out of order. Take the stairs.');}sfx.play('bell',{p,v:.5});const q=u.B.world(u.to);fade(()=>{const v=u.B.world([u.to[0],u.to[1],u.to[2]+4]);teleport(q.x,q.z,Math.atan2(-(v.x-q.x),-(v.z-q.z)),q.y);sfx.play('bell',{p:[q.x,q.y+1.5,q.z],v:.5});});}
// Dark for a moment, in which go() puts the player somewhere else. It may give a promise: light again when that is done
function fade(go){W.riding=1;const D=document.createElement('div');D.style.cssText='position:fixed;inset:0;background:#000;opacity:0;transition:opacity .35s;pointer-events:none;z-index:5';document.body.appendChild(D);requestAnimationFrame(()=>{D.style.opacity=1;});
  setTimeout(async()=>{try{await go();}finally{D.style.opacity=0;W.riding=0;setTimeout(()=>D.remove?.(),500);}},700);}
function useIt(u){if(u.t==='lift')return ride(u);const p=A(u.wp),t=u.t;W.log.push(['use',t]);if(sfx.thing(u.label,{p}))return;u.on=!u.on;const loop=(n,v=1)=>{if(u.on)u.lp=sfx.loop(n,{p,v});else{u.lp?.stop(.2);u.lp=null;}};
  if(t==='tv'){sfx.play('tv_on',{p});loop('tv',.22);if(!u.l){u.l=new Light({x:p[0],y:p[1],z:p[2],c:'#9fc0ff',i:3.4,r:5,kind:0,tv:1,B:u.B});const rm=u.B.b.rooms?.find(r=>u.p[0]>r.min[0]&&u.p[0]<r.max[0]&&u.p[2]>r.min[2]&&u.p[2]<r.max[2]&&u.p[1]>r.min[1]&&u.p[1]<r.max[1]);if(rm)Object.assign(u.l,{kind:1,yaw:u.B.yaw,bmin:rm.min.map((v,i)=>v-u.p[i]),bmax:rm.max.map((v,i)=>v-u.p[i])});W.lights.push(u.l);}u.l.on=u.on?1:0;for(const e of u.B.grpEnts(u.grp))if(e.p.scr||/screen/.test(e.p.n||''))if(!e.dead)W.prims.setEmissive(e.h,u.on?.4:0);W.homeguy.set(u);}
  else if(t==='radio'||t==='jukebox'||t==='washer')loop(t);else if(t==='tap'){sfx.play('tap_squeak',{p});loop('tap');}else if(t==='stove'){sfx.play('stove_click',{p});loop('stove_gas');}
  else if(t==='fridge'){sfx.play(u.on?'fridge_open':'fridge_close',{p});}else if(t==='drawer')sfx.play(u.on?'drawer_open':'drawer_close',{p});
  else if(t==='piano'){u.on=0;W.score.key(p);}
  else if(t==='phone'){u.on=0;sfx.play(Math.random()<.4?'phone_ring':'phone_pickup',{p});}else{u.on=0;sfx.play({toilet:'toilet',register:'register',bell:'bell',clock:'clock_tick'}[t]||'pickup',{p});}
  if(u.lp){W.uloops.add(u);}}

// ------------------------------------------------------------------ spawning from the menu
function aimPoint(max=14){const o=cam.getWorldPosition(new V3()),d=cam.getWorldDirection(new V3()),h=W.phys.ray(o,d,max,W.drive?{}:null);return h?{p:h.p,n:h.n}:(()=>{const p=o.addScaledVector(d,6);p.y=W.ter.h(p.x,p.z);return{p,n:UP};})();}
function spawn(it){const P=W.player;if(it.tab==='vehicles'){if(W.inB){ui.toast('Go outside to place a vehicle');return;}if(PLANES[it.car]){const v=W.planes.put(it.car,it.color||null,addCar);if(v)sfx.play('ui_place');return v||undefined;}
    let p=null;for(const[d,o]of[[7,0],[9,0],[8,.5],[8,-.5],[11,0],[9,1],[9,-1],[13,0]]){const a=P.yaw+o,x=P.p.x-Math.sin(a)*d,z=P.p.z-Math.cos(a)*d,y=W.ter.h(x,z);let bad=Math.abs(x)>town.SIZE/2-12||Math.abs(z)>town.SIZE/2-12;tq.setFromAxisAngle(UP,P.yaw+Math.PI/2);if(!bad)W.phys.obb({x,y:y+1.3,z},{x:tq.x,y:tq.y,z:tq.z,w:tq.w},[1.15,.75,2.7],e=>{if(e.t!=='ground'&&e.t!=='player'&&!e.low&&e.p?.sup!=='found')bad=true;});if(!bad){p=arr(x,y,z);break;}}
    if(!p){ui.toast('No room for it here');return;}
    const v=addCar(it.car||it.id,it.color||null,p.x,p.z,P.yaw+Math.PI/2,p.y+.35);sfx.play('ui_place');W.sfx.impact('metal',.5,{p});if(W.cars.length>(W.q.low?16:34)){const c=W.cars.find(c=>c!==W.drive&&c!==v);if(c)W.fleet.remove(c);}return v;}
  if(it.tab==='props'&&it.make){const{p}=aimPoint(9),o=it.make(),ps=o.ps||o.pieces;const id='sp'+(W.sn=(W.sn||0)+1);for(const q of ps){q.grp=id;q.in=0;}
    const B=W.stream.prop({x:p.x,y:p.y+.01,z:p.z,yaw:P.yaw+Math.PI,i:id},{pieces:ps,lights:(o.lights||[]).map(l=>({...l,r:l.r||7,grp:id})),use:o.use||[]},1);W.stream.solid([{x:p.x,y:p.y,z:p.z,r:3}],2000);sfx.play('ui_place');W.sfx.impact(ps[0].snd||'wood',.5,{p});if(!it.still)W.des.loose(B.ent(0),B.ent(0).wp,{x:0,y:0,z:0},.05);return B;}}

// ------------------------------------------------------------------ what is near: visibility and colliders
const ahead=[],spots=[];
function nearby(dt){const v=W.drive,P=v?v.pos:W.player.p;ahead.length=spots.length=0;const lv=v?v.body3.linvel():W.creative?.aloft?W.creative.vel:null,sp=lv?Math.hypot(lv.x,lv.z):0;if(sp>7)for(const k of sp>45?[.5,1.2]:[.8,1.7])ahead.push({x:P.x+lv.x*k,z:P.z+lv.z*k});W.stream.budget=!v&&sp>14?4.5:W.q.low?1.6:2;if(W.des.todo.length||W.des.wave.length||W.des.pend.size)W.stream.budget*=.35; /* while things break, new houses can wait */
  if(W.jumped){W.jumped=0;W.phys.ground([P],1);}
  tick('stream',()=>W.stream.update(cam,P,W.fx_,W.fz_,W.hf,dt,ahead));
  tick('fleet',()=>W.fleet.update(cam.position,W.fx_,W.fz_,W.stream.cone,ahead));
  spots.push({x:P.x,y:P.y,z:P.z,r:v?6.5:W.q.low?8:10});if(sp>3){spots.push({x:P.x+lv.x*.35,y:P.y,z:P.z+lv.z*.35,r:6});if(sp>12)spots.push({x:P.x+lv.x*.75,y:P.y,z:P.z+lv.z*.75,r:6});}
  const gr=[P,...ahead];for(const c of W.cars){if(!c.near||c.frozen)continue;gr.push(c.pos);if(c!==v&&!c.body3.isSleeping()){const l=c.body3.linvel();if(Math.hypot(l.x,l.z)>1.5)spots.push({x:c.pos.x+l.x*.3,y:c.pos.y,z:c.pos.z+l.z*.3,r:4.5});}}
  if(v?.own==='air'&&v.A.h<40){const k=v.span*.4,c=v.group.matrixWorld.elements;if(k>4)for(const s of[-1,1])spots.push({x:P.x+c[0]*k*s,y:P.y,z:P.z+c[2]*k*s,r:5.5});spots.push({x:P.x-c[8]*v.size[2]*.5,y:P.y,z:P.z-c[10]*v.size[2]*.5,r:6});} /* wings reach further than a car does */
  for(let i=W.hot.length-1;i>=0;i--){if(W.t>W.hot[i].till)W.hot.splice(i,1);else{spots.push(W.hot[i]);gr.push(W.hot[i]);}}
  W.creatures?.spots(spots);W.inside?.spots(spots);
  tick('ground',()=>W.phys.ground(gr));tick('solid',()=>{W.stream.solid(spots,W.q.low?90:170);trunks(P,ahead);});}
// Trunks, rocks and stumps block the way too
function trunks(P,ah){const cx=P.x>>4,cz=P.z>>4,a0=ah[0],k0=cx+','+cz+(a0?'|'+(a0.x>>4)+','+(a0.z>>4):'');if(W.tcell===k0)return;W.tcell=k0;const want=new Set();for(const[x,z,r]of[[cx,cz,1],...ah.map(a=>[a.x>>4,a.z>>4,1])])for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)want.add((x+a)+','+(z+b));
  for(const[k,cs]of W.tcols)if(!want.has(k)){for(const c of cs)W.phys.drop(c);W.tcols.delete(k);}
  for(const k of want){if(W.tcols.has(k))continue;const cs=[];for(const t of W.solidGrid.get(k)||[])cs.push(W.phys.fixed(t.shape||'cyl',t.sz,[t.x,t.y+t.sz[1]/2,t.z],null,{t:'tree',src:t,k:t.k||'tree',snd:t.snd||'wood',wp:arr(t.x,t.y+1,t.z)},t.yaw));W.tcols.set(k,cs);}}

// ------------------------------------------------------------------ weather and time of day
function mood(dt,snap){const k=snap?1:1-Math.exp(-dt*.7),fl=W.weather==='snow'?1:0,sn=fl||LAND?.snow&&W.time!=='realm'?1:0,ra=W.weather==='rain'?1:0;W.snow=lerp(W.snow,sn,snap?1:k*.35);/* W.snow: how much lies; W.fall: how much is coming down */W.fall=lerp(W.fall||0,fl,snap?1:k*.35);W.rain=lerp(W.rain,ra,k);
  if(dl.time!==W.time&&!dl.dr||snap)dl.set(W.time,W.weather,snap);U.uSnow.value=W.snow;U.uWet.value=lerp(U.uWet.value,ra?1:(W.time==='realm'?0:W.time==='night'?.24:.02)*(1-W.snow),k);U.uWind.value.z=lerp(U.uWind.value.z,.3+W.rain*.6+W.snow*.3,k);{const g=U.uWind.value,q=(W.air||(W.air=[0,0,0])),s=(1-(W.indoor||0))*g.z*(3.2+2.6*Math.sin(W.t*.7)+1.8*Math.sin(W.t*2.3+1));q[0]=g.x*s;q[2]=g.y*s;} /* the air that moves hair */
  W.ter.setSun(U.uSunD.value);dl.update(dt,cam,W.inB,W.buildings.filter(B=>!B.isProp&&B.gI.vis),{snow:W.fall,cover:W.snow,rain:W.rain,fog:W.fog});
  const w=W.fx.wm,on=W.weather!=='clear';w.visible=on&&(W.fall>.02||W.rain>.05);W.fx.wu.uRain.value=ra;w.geometry.instanceCount=w.visible?W.fx.wn*(ra?1:.55)*clamp(Math.max(W.fall,W.rain)*2)|0:0;}
// What is near enough to hear. Looked up twice a second.
const scape=W.scape=new Soundscape(sfx,{h:(x,z)=>W.ter.h(x,z),trees:(x,z)=>clamp(town.forestAt(x,z)*.8+.25)});let earT=0,ear={};
function around(dt){const c=cam.position;if(W.metro?.on){ear={};earT=0;}else if((earT-=dt)<0){earT=.5;const n=ear={},T=W.town;let trees=town.forestAt(c.x,c.z)*.8,k=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(const t of W.solidGrid.get(((c.x>>4)+a)+','+((c.z>>4)+b))||[])if(t.tree!==undefined)k++;n.trees=clamp(Math.max(trees,k*.05));
    const r=town.roadAt(c.x,c.z);if(r)n.road={p:[r.x,c.y,r.z],r:60};if(T.water){let b=1e9,q=null,kind;for(const w of T.water.creeks)for(const p of w.pts){const d=(p[0]-c.x)**2+(p[2]-c.z)**2;if(d<b){b=d;q=p;kind='creek';}}const L=T.water.lake,d=Math.max(0,L.d(c.x,c.z));if(!L.ice&&d*d<b){b=d*d;const l=Math.hypot(L.x-c.x,L.z-c.z)||1;q=[c.x+(L.x-c.x)/l*d,L.y,c.z+(L.z-c.z)/l*d];kind=undefined;}for(const l of T.water.lagoons||[]){const d=Math.max(0,l.d(c.x,c.z));if(d*d<b){b=d*d;const q0=Math.hypot(l.x-c.x,l.z-c.z)||1;q=l.fall?[l.fall.q[0],l.y,l.fall.q[1]]:[c.x+(l.x-c.x)/q0*d,l.y,c.z+(l.z-c.z)/q0*d];kind=l.fall?'creek':undefined;}}if(b<90*90)n.water={p:q,r:45,kind};}
    for(const l of town.lotsNear(c.x,c.z,130)){const d=Math.hypot(l.x-c.x,l.z-c.z),w=(k,r=120)=>{if(!n[k]||n[k].d>d)n[k]={p:[l.x,l.y+2,l.z],r,d};};const K=l.tag||l.kind;if(K==='church'||K==='school')w(K);if(l.kind==='barn')w('farm');if(l.kind==='house'&&d<30){n.porch=[l.x,l.y+2.4,l.z];n.lawn=[l.x+8,l.y,l.z+8];}if(!/house|row|barn/.test(l.kind))n.shop=Math.max(n.shop||0,clamp(1-d/60));}
    if(W.inB&&W.inB.L)n.shop=/house|row|barn/.test(W.inB.L.l.kind)?0:1;}
  if(W.realm?.on)return;scape.update(dt,{pos:[c.x,c.y,c.z],indoors:W.drive&&W.camMode?.6:W.indoor,time:W.metro?.on?'day':W.time,weather:W.metro?.on?'clear':W.weather,near:ear,ownRoom:true});}
function setWorld(k,v){if(W.realm?.keep(k,v))return;if(k==='time'){W.want=v;dl.dr=null;(v==='night'?nightReady():Promise.resolve()).then(()=>{if(W.want===v){W.time=v;relight();}});}else if(k==='weather')W.weather=v;else if(k==='fog')W.fog=v;else if(k==='slowmo')W.slow=v?.25:1;else if(k==='repair'){ui.toast('Putting the town back together');setTimeout(repair,50);}}
function repair(){W.bonk?.reset();W.magic?.reset();W.creative?.stash();W.store.reset();W.des.clear();W.fuel.reset();W.fleet.repair();W.chop?.reset();W.army.repair();W.planes.repair();W.stream.repair();W.scenery?.repair();W.desert?.repair();W.signs.all(1);W.home?.signs();W.worn?.reset();W.hot.length=0;W.blood?.clear();W.creative?.restore();relight();W.sfx.play('ui_place');}

// ------------------------------------------------------------------ frame
const FD=W.fdir=new V3(0,0,-1);let acc=0,last=0,scale=1;const cpu={};const tick=(n,f)=>{const t=performance.now();f();cpu[n]=lerp(cpu[n]||0,W.cpuT=performance.now()-t,.1);if(W.rec)W.rec[n]=(W.rec[n]||0)+W.cpuT;};
function fixed(dt){W.t+=dt;W.worlds?.update(dt);W.perf?.lead();for(const v of W.cars){v.pp.copy(v.pos);v.pq.copy(v.q);}
  tick('trains',()=>{W.rail?.step(dt);W.metro?.step(dt);});tick('player',()=>{if(!W.drive)stepPlayer(dt);W.rail?.after();});tick('cars',()=>{W.taxis?.step(dt);for(const v of W.cars)stepCar(v,dt);});
  W.doorsOn=0;for(const D of W.doors){if(D.dead)continue;if(D.ang===D.to&&!D.gh)continue;if(D.col){const q=atDoor(D,W.player.p,D.ang*D.sw),y=W.player.p.y-D.wp[1],in_=D.to>0&&!W.drive||(D.gh||D.ang!==D.to)&&!W.drive&&q[0]>-.32&&q[0]<D.d.w+.32&&Math.abs(q[1])<.34&&y>-1.7&&y<D.d.h;if(in_!==!!D.gh){D.gh=in_;D.col.setCollisionGroups((G.DOOR<<16)|(in_?G.ALL&~G.PLAYER:G.ALL));}}else D.gh=0;if(D.ang===D.to)continue;W.doorsOn=1;const s=(D.fast?7:2.7)*dt,o=D.ang;D.ang+=clamp(D.to-D.ang,-s,s);D.sync();if(!D.to&&D.ang<.02&&o>=.02){D.ang=0;const c=D.wc();sfx.door(D.d.glass?'glass':D.snd==='metal'?'metal':'wood',D.fast?'slam':'close',{p:A(c),occl:occ(c)});D.sync();}}
  tick('physics',()=>W.phys.w.step());for(const v of W.cars){const t=v.body3.translation(),r=v.body3.rotation();v.pos.set(t.x,t.y,t.z);v.q.set(r.x,r.y,r.z,r.w);}
  tick('people',()=>{W.people?.update(dt);W.wizards?.update(dt);W.warriors?.update(dt);W.scenes?.update(dt);W.blood?.update(dt);});tick('creatures',()=>W.creatures?.update(dt));W.tracks?.update();tick('desert',()=>W.desert?.update(dt));W.army.update(dt);W.planes.update(dt);W.ball?.update(dt);W.pals?.update(dt);W.witness?.update(dt);tick('destruct',()=>W.des.update(dt));tick('fuel',()=>W.fuel.update(dt));stepProj(dt);W.shots.update(dt);W.bonk.update(dt);W.magic.update(dt);for(let i=W.delay.length-1;i>=0;i--)if((W.delay[i][0]-=dt)<=0)W.delay.splice(i,1)[0][1]();
  if(W.reload>0)W.reload-=dt;if(W.trig&&W.band.on)W.band.stop('Bandage put away');if(W.trig&&W.fish?.click())W.trig=0;if(W.trig&&W.ball?.throw()){W.trig=0;W.held=0;W.next=W.t+.4;}if(W.trig){W.arms.wait=false;if(W.player.swim&&!W.drive)W.trig=0;else fire();if(!GUNS[W.item?.id]?.auto&&!W.arms.wait)W.trig=0;}
}
// The arms and what they hold; returns how the view itself moves with a swing
function hold(dt){const I=W.in;return W.arms.update(W.play&&!W.paused?dt*W.slow:0,{P:W.player,aim:I.aim,held:W.held,run:I.sprint&&I.my>.2&&!W.horses?.on,ammo:W.am?.[W.item?.id]?.c,drive:W.drive||W.rail?.cab,wheel:W.camMode||!!W.rail?.cab,turn:W.rail?.cab?0:W.views.turn,zoom:W.views.k,kfov:W.views.kfov(),feet:W.player.ey,noBody:W.noBody||!!W.horses?.on||!!W.bikes?.on||!!W.audience?.seat});}
// Behind the main menu: the street from a little above, drifting slowly
function tour(dt){W.tourT=(W.tourT||0)+dt;const t=W.tourT,s=W.town.spawn,y=s.yaw+.2*Math.sin(t*.045)+.44, /* the arch stands beside the title, not under it */q=W.tourP||(W.tourP=[s.x,W.ter.h(s.x,s.z),s.z]);cam.position.set(q[0]+Math.cos(s.yaw)*Math.sin(t*.06)*1.6,q[1]+2.5+.35*Math.sin(t*.09),q[2]-Math.sin(s.yaw)*Math.sin(t*.06)*1.6);te.set(-.035+.02*Math.sin(t*.07),y,0,'YXZ');cam.quaternion.setFromEuler(te);W.views.lens(dt,58,3);}
function view(a,dt){const P=W.player,I=W.in;W.shakeV=Math.max(0,W.shakeV-dt*2.4);const k=W.shakeV*W.shakeV,sh=()=>(Math.random()-.5)*k;
  if(W.wardrobe?.on)hold(dt);else if(W.tour){tour(dt);hold(dt);W.arms.rig.visible=false;}else if(W.drive){W.views.car(dt,a);
  }else{P.yaw+=I.lx;P.pitch=clamp(P.pitch+I.ly,-1.52,1.52);I.lx=I.ly=0;P.dip=damp(P.dip,0,8,dt);const bob=P.gr?clamp(P.sp/3):0,bx=Math.sin(P.bob)*.018*bob,by=-Math.abs(Math.cos(P.bob))*.032*bob;
    cam.position.lerpVectors(P.pp,P.p,a);P.ey=damp(P.ey??cam.position.y,cam.position.y,cam.position.y>(P.ey??0)?14:18,dt);if(Math.abs(P.ey-cam.position.y)>.6)P.ey=cam.position.y;cam.position.y=P.ey+P.eye+by+(W.horses?.bob||0)+(W.bikes?.bob||0)-P.dip;cam.position.x+=Math.cos(P.yaw)*bx;cam.position.z-=Math.sin(P.yaw)*bx;W.scope.update(dt,!!(W.item&&GUNS[W.item.id]?.scope&&I.aim&&!W.reload>0&&W.arms.aim>.9&&W.play&&!W.paused));if(W.scope.on)W.views.lens(dt,W.scope.fov(),60);else W.views.lens(dt,(W.fov||75)*(W.trip?.sway.fov||1)*(W.item&&I.aim&&!GUNS[W.item.id]?.melee&&!GUNS[W.item.id]?.noAim?GUNS[W.item.id]?.zoom||.78:1),12);const vc=hold(dt);if(W.scope.on)W.arms.rig.visible=false;W.arms.swim?.(P,dt);te.set(P.pitch+sh()*.05+vc.x*(W.scope.on?.15:1)+W.scope.sy,P.yaw+sh()*.05+vc.y*(W.scope.on?.15:1)+W.scope.sx,Math.sin(P.bob)*.0035*bob+sh()*.03+vc.z+(W.sled?.roll||0)+(W.horses?.lean||0),'YXZ');W.trip?.lean(te);cam.quaternion.setFromEuler(te);}if(W.drive&&!W.tour&&!W.wardrobe?.on)hold(dt);
  cam.position.y=Math.max(cam.position.y,W.ter.h(cam.position.x,cam.position.z)+.15);cam.updateProjectionMatrix();cam.updateMatrixWorld();if(W.wardrobe?.on)W.wardrobe.view(dt);else W.third.view(dt,a);riders(W);const e=cam.matrixWorld.elements;W.fx_=-e[8];W.fz_=-e[10];const l=Math.hypot(W.fx_,W.fz_)||1;W.fx_/=l;W.fz_/=l;W.hf=2*Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect);if(Math.abs(e[9])>.75)W.hf=Math.min(6.3,W.hf+1.6);if(W.wardrobe?.on)W.hf=Math.min(6.3,W.hf*1.7);
}
// on Low the nearest lamp throws no shadow, and fewer lamps are lit: each costs the graphics card time on every pixel
const LOW_LAMPS=6,lampMap=()=>!W.q.dim;
function lightsUpdate(dt){
  for(let i=W.flashes.length-1;i>=0;i--){const l=W.flashes[i];l.life-=dt;l.i=l.i0*clamp(l.life/l.L)**1.5;if(l.life<=0){l.on=0;l.gone=1;W.lights.splice(W.lights.indexOf(l),1);W.flashes.splice(i,1);}}
  // nearest lamp gets the shadow map; hand over with a fade
  let best=null,bd=1e9;for(const l of W.lamps){if(!l.on)continue;const d=Math.hypot(l.x-cam.position.x-W.fx_*5,l.z-cam.position.z-W.fz_*5);if(d<bd){bd=d;best=l;}}if(bd>40||!lampMap())best=null;if(best!==W.sl&&W.sl&&best&&bd>Math.hypot(W.sl.x-cam.position.x-W.fx_*5,W.sl.z-cam.position.z-W.fz_*5)-2.5&&W.sl.on)best=W.sl;
  if(best!==W.sl){if(W.sl){W.sl.sh=Math.max(0,W.sl.sh-dt*4);if(W.sl.sh<=0||!W.sl.on)W.sl.sh=0,W.sl=null;}if(!W.sl&&best){W.sl=best;lampS.position.set(best.x,best.y-.05,best.z);lampS.target.position.set(best.x,best.y-5,best.z+.001);lampS.target.updateMatrixWorld();lampS.color.copy(best.col);lampS.distance=best.r*1.15;lampS.shadow.needsUpdate=true;}}else if(W.sl)W.sl.sh=Math.min(1,W.sl.sh+dt*4);
  lampS.intensity=W.sl?W.sl.i*W.sl.sh*W.sl.f:0;W.sf=(W.sf||0)+1;if(W.sl&&W.sf%(W.q.low?4:2)===0)lampS.shadow.needsUpdate=true;
  pool(dt,cam.position,W.fx_,W.fz_);
  const on=W.torch&&!W.drive;const tp=W.third.shown,e=(tp?W.third.em:cam.matrixWorld).elements;tv.set(-e[8],-e[9],-e[10]);FD.lerp(tv,1-Math.exp(-14*dt)).normalize();if(W.snapF){FD.copy(tv);W.snapF=0;}flash.position.copy(tp?W.third.p:cam.position).addScaledVector(tv,tp?.45:0).add(tv2.set(e[0]*.17+e[4]*-.16,e[1]*.17+e[5]*-.16,e[2]*.17+e[6]*-.16));flash.target.position.copy(flash.position).add(FD);flash.target.updateMatrixWorld();flash.visible=!dl.isDay;lampS.visible=!dl.isDay&&lampMap();W.fi=damp(W.fi||0,on?W.store?.light()??1:0,24,dt);if(W.sf%5===0||W.fd==null){const h=W.phys.ray(flash.position,FD,9,null);W.fdT=h?h.t:9;W.fd??=W.fdT;}W.fd=damp(W.fd,W.fdT,5,dt);flash.intensity=W.fi*(1-(W.creatures?.dim||0))*330*(1-.4*W.snow)*lerp(.07,1,clamp((W.fd-.5)/7)**1.15);flash.castShadow=true;flash.shadow.autoUpdate=W.fi>.01;
  U.uTorP.value.set(flash.position.x,flash.position.y,flash.position.z,dl.isDay?W.fi*9:0);U.uTorD.value.set(FD.x,FD.y,FD.z,Math.cos(.5));
  const v=post.volU;v.uFlP.value.copy(flash.position);v.uFlD.value.copy(FD);if(W.realm?.on){flash.intensity*=1.7;flash.color.setRGB(1,.90,.74);}else flash.color.setRGB(...FC);v.uFlC.value.set(flash.intensity*.95*flash.color.r/FC[0],flash.intensity*.98*flash.color.g/FC[1],flash.intensity*flash.color.b/FC[2],on?Math.cos(flash.angle):0);
  const w=W.fx.wu;let j=0;for(const l of slots){if(!l||l.kind===1||j>3)continue;w.uL.value[j].set(l.x,l.y,l.z,l.r);w.uLC.value[j].set(l.col.r*l.i*l.f,l.col.g*l.i*l.f,l.col.b*l.i*l.f);j++;}for(;j<4;j++)w.uLC.value[j].set(0,0,0);w.uFP.value.copy(flash.position);w.uFD.value.set(FD.x,FD.y,FD.z,on?Math.cos(flash.angle):2);const B=W.inB;if(B)w.uRoof.value.set(B.x,B.z,B.c,B.s),w.uRoofS.value.set(B.box[0],B.box[2]),w.uRoofY.value=B.y+B.box[1];else w.uRoofS.value.set(0,0);
}
// Sun shadows are kept from frame to frame: say what moves or changed since
dl.cast=(i,k)=>{W.prims.cascade(i,k,W.inB);W.scat.cascade(i,k);W.fleet.cascade(i,k);};
function shades(){let m=0;for(const v of W.cars)if(v.near&&!v.frozen&&(v===W.drive?(Math.abs(v.fs||0)>.03&&(m=Math.max(m,1)),0):!v.body3.isSleeping()&&v.pos.distanceToSquared(v.pp)+Math.abs(1-Math.abs(v.q.dot(v.pq)))>1e-7))m=2;if(W.creatures?.moving)m=Math.max(m,W.creatures.moving);if(m<2&&(W.doorsOn||W.projs.length||W.people?.moving||W.des.live.some(d=>d.body&&!d.fix&&!d.body.isSleeping())))m=1;if(W.people?.moving===2)m=2;dl.moving=m;if(W.prims.fresh){W.prims.fresh=0;dl.stale=1;}}
// True when this frame has had its share of work, so that what can wait does
let f0=0;const late=()=>performance.now()-f0>(W.q.low?2.2:3.2);dl.late=late;
let stepMs=1;
function frame(dt,render=true){
  const P=W.player;f0=performance.now();if(W.play&&!W.paused){acc=Math.min(acc+dt*W.slow,.09);
    // After a slow frame there is more to catch up with. While steps are dear (a house coming down) only as many are made as
    // fit in, and the rest is let go: a breath of slow motion and not a row of slower and slower frames.
    const most=Math.max(2,Math.min(6,Math.floor(10/(stepMs+.01))));let n=0;while(acc>=1/60&&n<most){const s0=performance.now();W.left=Math.min(most-n,Math.floor(acc*60+1e-6));fixed(1/60);stepMs+=(Math.min(20,performance.now()-s0)-stepMs)*.25;acc-=1/60;n++;}if(acc>=1/60)acc%=1/60;W.steps=n;}const a=acc*60;
  tick('view',()=>{W.rail?.draw(a);W.metro?.draw(a);W.sled?.draw(a);W.horses?.draw(a,W.play&&!W.paused?dt*W.slow:0);W.bikes?.draw(a);view(a,dt);});W.realm?.update(W.paused?0:dt);if(!W.paused){W.dial?.update(dt);W.shade?.update(dt);W.lost?.update(dt);W.ball?.draw(dt);W.rail?.update(dt);W.metro?.update(dt);W.fish?.update(W.play?dt*W.slow:0);W.garden?.update(W.play?dt*W.slow:0);W.high?.update(W.play?dt:0);}W.trip?.update(W.paused?0:dt);tick('cars',()=>{for(const v of W.cars)drawCar(v,a,dt);W.army.bolts();W.stand?.update();W.scenery?.update();});tick('crowd',()=>{W.people?.draw();W.pals?.draw();});tick('monsters',()=>W.creatures?.draw(a,W.play&&!W.paused?dt*W.slow:0));tick('inside',()=>{W.inB=insideOf(cam.position);if(W.inB!==inWas)walls(inWas=W.inB);if(W.inB)dl.home=W.inB;W.rooms.update(dt);W.vol?.update(dt);});W.indoor=damp(W.indoor||0,W.inB||W.metro?.on?1:0,5,dt);U.uIndoor.value=W.indoor;if(U.uDay.value>.5)U.uLampK.value=Math.max(U.uLampK.base||0,.27*W.indoor);U.uTime.value=W.t;
  nearby(dt);tick('plants',()=>{W.tubs?.update();W.petals?.update(dt,cam.position);W.scat.update(cam.position,W.fx_,W.fz_,W.hf);W.ter.update(cam.position,W.fx_,W.fz_,W.hf);W.kerbs?.update(cam.position,W.q.low||W.q.lite?70:190);W.worn?.update(cam.position);});tick('upload',()=>{W.prims.step=W.drive?2:.75;W.prims.flush(cam,dl.isDay?0:26);});shades();
  W.third.as(()=>{W.creative?.tick(dt);W.console?.tick(dt);});if(W.play&&!W.paused){W.posts?.update(dt);W.story?.update(dt);if(W.flat?.on)W.flat.update();else if(W.royale?.on)W.royale.update(dt*W.slow);else{W.guide?.update(dt);W.favors?.update(dt);W.shops?.update(dt);W.guests?.update(dt);W.thief?.update(dt);W.law?.update(dt);W.home?.update(dt);W.cookout?.update(dt);W.stone?.update(dt);W.ladder?.update(dt);W.clock?.update(dt);W.paper?.update(dt);W.roxy?.update(dt);W.audience?.update(dt);W.notes?.update(dt);W.animals?.update(dt);}W.horses?.update(dt);}W.score?.update(dt);if(W.play)W.net?.update(dt);const pu=W.ter.push;pu[0].set(P.p.x,P.p.z,.75,W.drive?0:1);W.cars.filter(c=>c.near).slice(0,3).forEach((c,i)=>{pu[i+1].set(c.pos.x,c.pos.z,2.2,2);const q=c.group.quaternion,S=c.size;W.ter.carB[i].set(1-2*(q.y*q.y+q.z*q.z),2*(q.w*q.y-q.x*q.z),S?S[0]*.47:0,S?S[2]*.46:0);});
  tick('lights',()=>lightsUpdate(dt));tick('fx',()=>W.fx.update(dt*(W.paused?0:W.slow),(x,z)=>W.ter.h(x,z)));tick('sun',()=>{mood(dt);W.metro?.light(dt);});
  P.noise=Math.max(0,P.noise-dt*1.1);P.hurtT+=dt;if(P.hurtT>4)P.hp=W.royale?.on?(P.hp<.5&&!W.royale.down?Math.min(.5,P.hp+dt*.06):P.hp):Math.max(P.hp,Math.min(touch?1:.5,P.hp+dt*.2));P.black=Math.max(0,(P.black||0)-dt*.8);post.fu.uFade.value=1-(P.black||0);post.fu.uHurt.value=damp(post.fu.uHurt.value,(1-P.hp)*.55,5,dt);post.fu.uFlash.value=damp(post.fu.uFlash.value,0,5,dt);
  if(ui){ui.setNoise(P.noise);if(W.play){W.band.update(dt*W.slow);W.store.update(dt);W.chop.update(dt);}W.bars.update(dt);W.homeguy.update(dt);if(W.play)W.talk.update(dt);tick('map',()=>W.map.update(dt));if(W.drive){const v=W.drive;ui.setSpeed(Math.abs(v.fs||0)*2.237,v.gear,v.rpm);ui.setPrompt((v.own==='air'?v.A.h<2.5&&v.vel<4:Math.abs(v.fs||0)<4)?{key:'F',label:'Get out'}:null);W.cand=null;}else if((W.uf=(W.uf||0)+1)%4===0){tick('use',()=>{W.cand=W.play?W.third.as(findUse):null;});ui.setPrompt(W.cand?.label?{key:'F',label:W.cand.label}:null);}}
  const e=cam.matrixWorld.elements;sfx.listener([cam.position.x,cam.position.y,cam.position.z],[-e[8],-e[9],-e[10]],[e[4],e[5],e[6]],W.indoor);tick('hear',()=>{around(dt);ambientLoops(dt);hear.tick(dt);});
  W.sea?.swim(W.play&&!W.paused?dt*W.slow:0,P);
  W.wizards?.draw();W.warriors?.draw();W.scenes?.draw();tick('birds',()=>{W.birds?.update(W.paused?0:dt*W.slow);if(!W.paused)W.bikes?.update(dt*W.slow);});W.bonk.draw(dt*W.slow);
  if(render){R.info.reset();W.perf?.begin();W.roxy?.dim(post.fu);tick('render',()=>post.render(scene,cam));W.perf?.end();W.bonk.photo();if(W.paper?.due)W.paper.shoot(canvas);if(W.cookout?.due)W.cookout.shoot(canvas);if(W.roxy?.due)W.roxy.take(canvas);}
  W.third.eyes();
}
let alT=0;function ambientLoops(dt){if((alT-=dt)>0)return;alT=.4;const l=W.sl;if(!sfx.ready)return;if(!W.buzz)W.buzz=sfx.loop('lamp_buzz',{v:0});if(l)W.buzz.set({p:[l.x,l.y,l.z],v:1});else W.buzz.set({v:0});
  let f=null,c=null,fd=9,cd=7;for(const B of W.near||[])for(const u of B.uses){if(u.dead)continue;const d=u.wp.distanceTo(cam.position);if(u.t==='fridge'&&d<fd){fd=d;f=u;}if(u.t==='clock'&&d<cd){cd=d;c=u;}}if(!W.hum)W.hum=sfx.loop('fridge_hum',{v:0});W.hum.set(f?{p:A(f.wp),v:1,occl:occ(f.wp)}:{v:0});if(c&&W.t>(W.ck||0)){W.ck=W.t+.98;sfx.play('clock_tick',{p:A(c.wp)});}
  for(const u of W.uloops){if(!u.lp){W.uloops.delete(u);continue;}if(u.dead){u.lp.stop();u.lp=null;if(u.l)u.l.on=0;continue;}u.lp.set({occl:occ(u.wp)});}}
function resize(){const w=innerWidth,h=innerHeight;if(!w||!h)return;const dpr=Math.min(devicePixelRatio||1,W.q.low?1.6:1.5)*(W.q.res||1);cam.aspect=w/h;cam.updateProjectionMatrix();if(!touch)return resizePC(w,h);const s=dpr*scale;R.setPixelRatio(1);R.setSize(Math.round(w*s),Math.round(h*s),false);post.size(Math.round(w*s),Math.round(h*s));}
// On a PC the canvas always has every pixel of the window (up to 1440p) and only the picture inside it is drawn smaller or finer, so a change of scale never blanks the screen
const winSize=[1,1];function resizePC(w,h){const d=devicePixelRatio||1,k=Math.min(d,1.5,Math.sqrt(3.7e6/(w*h))),cw=Math.round(w*k),ch=Math.round(h*k);if(winSize[0]!==cw||winSize[1]!==ch||canvas.width!==cw||canvas.height!==ch){winSize[0]=cw;winSize[1]=ch;R.setPixelRatio(1);R.setSize(cw,ch,false);}
  let s=(W.q.res||1)*scale;if(W.auto&&!ui.settings.gScale)s=Math.min(s,Math.sqrt(2.2e6*scale*scale/(cw*ch)));U.uBias.value=Math.max(-1,Math.min(0,Math.log2(s)*.9));post.size(Math.round(cw*s),Math.round(ch*s));}
// What each picture setting switches (graphics.js). Tiny triangles cost the card most of all, as each is worked out for four pixels at least
const been={};function sharp(n){const e=R.extensions.get('EXT_texture_filter_anisotropic'),gl=R.getContext(),T=gl.TEXTURE_2D_ARRAY;if(!e||been.aniso===n)return;for(const t of[U.tC.value,U.tN.value]){const h=t&&R.properties.get(t).__webglTexture;if(!h)return;R.state.bindTexture(T,h);gl.texParameterf(T,e.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(n,R.capabilities.getMaxAnisotropy()));}been.aniso=n;} // surfaces seen at a slant
function set1(k,v,f){if(been[k]!==v){been[k]=v;f(v);}}
function effects(n,fx){
  if(touch){U.uFast.value=n==='low'||fx>2?1:0;post.ao=n==='high'&&fx<1;post.samples=n==='high'?[4,4,2,0][fx]:n==='medium'?2:fx<3?2:0;return;}
  const g=W.gfx=picture(n,fx,W.ui?.settings),re=()=>{dl.jump=1;};if(W.auto&&!W.ui?.settings?.gHold)g.gHold='on';
  dl.off=g.gShadow==='off';U.uSoft.value=g.gShadow==='ultra'?1:0;if(!dl.off)dl.detail(MAP[g.gShadow]);set1('shadow',g.gShadow,re);dl.lazy=g.gShadow==='off'||g.gShadow==='low';
  post.samples=+g.gSmooth>1?+g.gSmooth:0;post.quick=g.gSmooth==='1'||g.gSmooth==='2';U.uCut.value=post.samples&&post.maxS?.03:.5;post.ao=g.gShade==='on';post.bare=g.gGlow==='off';post.mirror=g.gMirror==='on';U.uFast.value=g.gFine==='off'?1:0;
  set1('plants',g.gPlants,v=>{const on=v!=='high';W.scat?.light(on);W.ter?.light(on);if(W.ter?.rings?.[1])W.ter.rings[1].off=v==='min';if(W.fx)W.fx.low=v==='min';re();});sharp(g.gFine==='off'?4:8);
  set1('far',g.gFar,v=>{const on=v==='low';W.q.thin=on;W.stream?.light(on);W.prims.lean=on;if(W.worn)W.worn.lite=on;re();});
  set1('people',g.gPeople,v=>{const on=v==='low';W.q.lite=on;if(W.fleet)Object.assign(W.fleet,on?{R:36,far:130,mid:30}:{R:58,far:300,mid:95});if(W.des)W.des.max=on?50:88;re();});}
const auto=W.adapt=new(touch?Adapt:Scaler)(q=>{scale=touch||!ui.settings.gScale?q.s:1;effects(W.qn,q.fx);resize();});
function quality(n){W.auto=n==='auto';if(n==='auto')n=touch?'low':'high';W.qn=n;scale=1;const dim=W.q.dim;W.q.dim=n==='low'||n==='min';effects(n,0);if(dim!==W.q.dim){W.nightOK=0;W.clock?.again();}W.q.res=touch?(n==='low'?.8:n==='medium'?.85:1):W.gfx.gScale;if(!touch){auto.fxTop=W.auto?FX_TOP:0;auto.low=W.auto?.64:Math.min(1,Math.max(.64,.56/W.q.res));}W.steady=touch?W.auto:W.gfx.gHold==='on'&&(W.auto||!ui.settings.gScale);auto.reset();resize();W.perf?.tell();W.ui?.syncControls();}
let shown=0;
function loop(t){requestAnimationFrame(loop);if(W.hold)return;const ms=t-last,dt=Math.min(.1,ms/1000||.016);last=t;if(document.hidden||W.tour&&!W.wardrobe?.on&&t-shown<1000)return;shown=t;/* the table covers the town while the menu is up: one frame a second keeps it warm */const c0=performance.now();W.perf.fresh=0;frame(dt);const cpu=performance.now()-c0;W.perf.frame(ms,cpu);if(W.steady&&W.play&&!W.paused&&!ui.menuOpen&&!W.perf.costs.on)auto.frame(ms,cpu,W.perf.fresh);}

// ------------------------------------------------------------------ getting every shader ready before play
// First they are handed to the driver a few at a time and compile side by side, then each is drawn once into a corner two
// pixels wide, because Apple's driver finishes the work at the first draw. on(share) moves the bar.
// What nobody can have in front of them at the start (userData.later: tanks, planes, wizards, the metro) waits until the menu is up, one after another.
async function warmLater(L){const T0=performance.now();for(const o of L){await new Promise(r=>setTimeout(r,60));const n=R.info.programs.length,t=R.getRenderTarget();R.setRenderTarget(post.rS);R.compile(o,cam,scene);R.setRenderTarget(t);
  for(let q=0;q<600&&R.info.programs.slice(n).some(p=>!p.isReady());q++)await new Promise(r=>setTimeout(r,50));}W.log.push(['warm later',performance.now()-T0|0,L.length,R.info.programs.length]);}
async function warmUp(on){
  const P0=performance.now(),L=[],seen=new Set(),pend=[],rest=[],held=['pistol','hammer','sniper'].map(i=>W.arms.weapon(i).g);for(const g of held)cam.add(g);const body=W.people?.crowd?.first();await nap();scene.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;L.push([o,o.visible]);const m=[].concat(o.material)[0],k=m.uuid+Object.keys(o.geometry.attributes)+!!o.isInstancedMesh+!!o.instanceColor+(o===body);if(!seen.has(k)&&o.layers.test(cam.layers)){seen.add(k);let p=o;while(p&&!p.userData.later)p=p.parent;(p?rest:pend).push(o);}});
  const lap=async()=>{if(performance.now()-lap.t>14){await nap();lap.t=performance.now();}};lap.t=performance.now();
  let i=0;for(const o of pend){R.setRenderTarget(post.rS);R.compile(o,cam,scene);R.setRenderTarget(null);on(++i/pend.length*.3);await lap();}
  for(let q=0;q<3000;q++){const n=R.info.programs.filter(p=>!p.isReady()).length;on(.3+.4*(1-n/R.info.programs.length));if(!n)break;await new Promise(r=>setTimeout(r,16));}
  const rt=post.rS,sh=R.shadowMap.autoUpdate,ac=R.autoClear;for(const e of L)e[0].visible=false;R.shadowMap.autoUpdate=false;R.autoClear=false;
  try{for(i=0;i<pend.length;i++){const o=pend[i],g=o.geometry,c=o.count,fc=o.frustumCulled,ic=g.instanceCount;o.visible=true;o.frustumCulled=false;if(o.isInstancedMesh)o.count=Math.max(1,c);if(g.isInstancedBufferGeometry&&!ic)g.instanceCount=1;const up=[];for(let p=o.parent;p&&p!==scene;p=p.parent){up.push([p,p.visible]);p.visible=true;}
      rt.viewport.set(0,0,2,2);R.setRenderTarget(rt);R.render(scene,cam);o.visible=false;o.frustumCulled=fc;if(o.isInstancedMesh)o.count=c;g.instanceCount=ic;for(const[p,v]of up)p.visible=v;on(.7+.3*(i+1)/pend.length);await lap();}}
  finally{rt.viewport.set(0,0,rt.width,rt.height);R.setRenderTarget(null);R.shadowMap.autoUpdate=sh;R.autoClear=ac;for(const[o,v]of L)o.visible=v;for(const g of held)cam.remove(g);}
  if(!touch){W.sea?.warm(R,cam,post.pool());for(const m of[post.volD,post.volDAO,post.finL])post.pass(m,post.rV);R.setRenderTarget(null);} // the lighter effects too, so that a change of quality does not stop to compile
  W.log.push(['warm',performance.now()-P0|0,pend.length,R.info.programs.length]);return rest;}
// Night brings lamps and a flashlight with shadows of their own, so everything needs a second version. Ask before the switch.
async function nightReady(quiet){if(W.nightOK||TEST&&!globalThis.__NIGHT)return;if(W.nightP)return W.nightP;return W.nightP=nightMake(quiet).finally(()=>{W.nightP=null;});}
// the shaders one thing needs once lamps and the flashlight throw shadows; the lights are put back before anything is drawn
function nightOf(o){const a=flash.visible,b=lampS.visible;flash.visible=true;lampS.visible=lampMap();R.setRenderTarget(post.rS);R.compile(o,cam,scene);R.setRenderTarget(null);flash.visible=a;lampS.visible=b;}
// bodies that nothing in the world wears yet (creatures): by day, by night and in the shadow maps
async function wear(g){if(TEST&&!globalThis.__NIGHT)return;for(const o of g.children){if(!o.isMesh)continue;R.setRenderTarget(post.rS);R.compile(o,cam,scene);R.setRenderTarget(null);nightOf(o);await nap();}for(let q=0;q<600&&R.info.programs.some(p=>!p.isReady());q++)await new Promise(r=>setTimeout(r,16));}
async function nightMake(quiet){if(quiet!==true)ui.toast('Night is falling');const pend=[],seen=new Set();scene.traverse(o=>{if(!o.isMesh&&!o.isPoints)return;const m=[].concat(o.material)[0],k=m.uuid+Object.keys(o.geometry.attributes)+!!o.isInstancedMesh+!!o.instanceColor;if(!seen.has(k)){seen.add(k);pend.push(o);}});
  let t=performance.now();for(const o of pend){nightOf(o);if(performance.now()-t>3){await nap();t=performance.now();}}
  for(let q=0;q<600&&R.info.programs.some(p=>!p.isReady());q++)await new Promise(r=>setTimeout(r,16));if(!touch)for(const m of[post.vol,post.volAO])post.pass(m,post.rV);R.setRenderTarget(null);W.nightOK=1;}

// ------------------------------------------------------------------ start
let ui=null;
function pieceAt(o,p){te.set(...(p.r||[0,0,0]),'YXZ');const m=new THREE.Matrix4().makeRotationFromEuler(te).setPosition(...p.p);return m.premultiply(tm.makeRotationY(o.yaw).setPosition(o.x,o.y,o.z));}
async function boot(){
  ui=W.ui=new UI(document.getElementById('ui'),{canvas,touch,friends:!touch,onTitle(on){W.tour=on;if(on){W.tourT=0;const s=W.town?.spawn;if(W.toured&&s){teleport(s.x,s.z,s.yaw,s.y);dl.jump=1;}W.toured=1;}},onQuit(){W.high?.clear();W.worlds?.leave();W.royale?.leave();W.flat?.leave();W.story?.stop();W.favors?.drop();W.net?.leave();W.play=false;W.paused=false;if(W.drive)exitCar();if(W.realm?.on)W.realm.die();W.trig=0;sfx.suspend?.();},onPlay(mode,arg){W.play=true;W.paused=false;W.player.hp=1;dl.jump=1;if(mode==='friends'){const q=W.town.spawn;teleport(q.x,q.z+.8+Math.random()*3.4,q.yaw);}/* not all on one spot */if(mode==='world')W.worlds.enter();if(mode==='flat')W.flat.enter();if(mode==='royale')W.royale.enter();if(mode==='story')W.story.start(arg||0).catch(e=>console.error('story',e));sfx.init().then(()=>{sfx.setVolume(ui.settings.volume);sfx.resume?.();}).catch(()=>{});},onPause(p){W.paused=p;if(p)W.worlds?.keep();if(p)sfx.suspend?.();else sfx.resume?.();},onMenu(o){sfx.play(o?'ui_open':'ui_close');},onKey:e=>W.story?.key(e)||W.talk?.key(e)||W.net?.key(e)||W.perf?.key(e)||W.console?.key(e)||W.creative?.key(e)||W.horses?.key(e)||W.high?.key(e),onBtn:(n,d)=>W.creative?.btn(n,d),onTake:id=>W.high?.use(id,1),onWheel:e=>W.scope?.wheel(e)||W.magic?.wheel(e)||W.creative?.wheel(e),onSelect(it){W.trig=0;setView(W.creative?.spec?null:it);W.creative?.select(it);sfx.play('ui_tick');},onSpawn:it=>W.creative?.held?W.creative.place():W.creative?.spawn(it),onWorld(k,v){setWorld(k,v);if(k==='time'||k==='weather'||k==='fog')W.net?.world(k,v);},
    gun:id=>{const g=GUNS[id];return g&&{...g,far:320,re:g.re||(id==='shotgun'?1.9:1.5)};},ammo:id=>W.am[id], /* for the pictures in the hotbar and the toolbox */
    picture:()=>W.gfx||picture('high',0),onCosts:()=>W.perf?.costs.start(),onSetting(k,v){if(k==='quality'||k in BLANK)quality(ui.settings.quality);if(k==='volume')sfx.setVolume(v);if(k==='fov')W.fov=v;if(k==='steer')W.steerK=v;if(k==='trip'&&W.trip)W.trip.k=v;if(k==='minimap')W.map?.mini(v);if(k==='fps')W.perf?.show(v);if(k==='blood')W.blood?.set(v);if(k==='creatures')W.creatures?.set(v);},onMap(o){W.map?.toggle(o);},onNotes:()=>W.notes?.toggle(),onPocket(){W.store?.list();},onWardrobe(m){if(m)W.fit?.open(m);else W.fit?.shut(false);},onCraft(o){if(!W.drive)W.craft?.toggle(o);},onMove(x,y){W.in.mx=x;W.in.my=y;if(ui.touch)W.in.sprint=Math.hypot(x,y)>.93;},onLook(x,y){const k=W.views?.sens()??1;W.in.lx-=x*k;W.in.ly-=y*k;},onZoom(s){W.views?.wheel(s);},
    onButton(n,d){const I=W.in;if(n==='use'){if(d){if(W.drive)exitCar();else if(W.sled?.on)W.sled.off();else if(W.horses?.on)W.horses.off();else if(W.bikes?.on)W.bikes.off();else if(W.audience?.on)W.audience.off();else if(W.ball?.held)W.ball.drop();else(W.cand=findUse())?.act();}}else if(n==='fire'){W.trig=d||W.arms?.wait?1:0;W.held=d;}else if(n==='light'){if(d){if(W.drive){W.drive.on=!W.drive.on;sfx.play('light_switch');}else if(W.store.torch()){W.torch=!W.torch;sfx.play('flashlight');}}}else if(n==='reload'){if(d){if(W.item?.id==='saber'&&!W.drive)W.bonk.tone(1);else if(W.item?.id==='wand'&&!W.drive)W.magic.pick(1);else reload();}}else if(n==='horn'){const v=W.drive;if(!v&&W.rail?.horn(d)){}else if(!v&&d)W.band.start();if(v){if(d&&!v.hn)v.hn=sfx.loop('horn',{p:A(v.pos)});if(!d&&v.hn){v.hn.stop();v.hn=null;}}}else if(n==='camera'){if(d){if(W.drive)W.views.next();else W.third.next();}}else I[n]=d;}});
  const S=touch?256:512;early([...['world_g.png','world_h.png','lod.png'].map(f=>mapFile(f)),'smalls.png','models.png','street.png','city.png','sniper.png','hands.png','army.png','craft.png','people.png']);ui.setProgress(.03,'Unpacking bricks, bark and asphalt');const tex=loadArrays(R,S,p=>ui.setProgress(.03+p*.5));const[ta,w,lods]=await Promise.all([tex,loadWorld(),loadLods(),smalls()]);U.tC.value=ta.tC;U.tN.value=ta.tN;W.missing=ta.missing;
  ui.setProgress(.56,'Giving everything its weight');await Physics.init();ui.setProgress(.6,'Growing the forest');await nap();
  const lap=(from,to,n)=>{let t=performance.now(),i=0;return async()=>{i++;if(performance.now()-t>24){ui.setProgress(from+(to-from)*Math.min(1,i/n));await nap();t=performance.now();}};};
  const fk=await inSteps(floraSteps(),lap(.6,.63,10));
  if(!touch)try{(W.models=await loadModels()).into(fk);}catch(e){console.warn('models',e);}
  CLIMATE.cold=GLOVES.value=LAND?.snow?1:0;ERA.now=LAND?.era||'';
  if(LAND?.snow)for(const t of fk.trees)if(!/pine|spruce|columnar/.test(t.name))t.leaves=t.leavesMid=t.leavesLod=t.leafMid=null; // winter: broad-leaved trees are bare
  // Blender models; without them the older shapes stay
  try{addWeapon('sniper',await loadSniper());}catch(e){console.warn('sniper',e);}try{W.handModel=await loadHands();}catch(e){console.warn('hands',e);}
  W.town=await town.load(lap(.63,.68,130));await nap();if(W.models)W.town.under.push(...weeds(town));W.town.under.push(...growTubs());W.tubs=new Tubs(W);if(!W.q.low)W.town.under.push(...tufts(town,W.models));
  // ---- made by other files: keep these calls together
  if(LAND?.piste)groom(w,LAND.piste,town.SIZE);const T=W.ter=new Terrain(scene,w,town.SIZE,town,fk,W.q,R);
  // ----
  W.phys=new Physics(T,W.q.low);W.prims=new Prims(scene,W.q.low);W.fx=new Effects(scene,W.q,litAt);W.des=new Destruct(W);W.fuel=new Fuel(W,{glow,light:o=>{const l=new Light(o);W.lights.push(l);return l;},exitCar:()=>exitCar(),toast:t=>ui.toast(t)});W.signs=new Signs(scene);
  Object.assign(W,{delay:[],next:0,wm:{},am:{},tch:new Map(),uloops:new Set(),tcols:new Map(),solidGrid:new Map(),underGrid:new Map(),up:0,near:[],hot:[]});W.mDark=patch(new THREE.MeshStandardMaterial({color:0x2c3026,roughness:.5}),'plain');
  ui.setProgress(.69,'Putting up the buildings');await nap();
  const S2=W.stream=W.phys.stream=new Stream(W,scene,lods,{door:makeDoor,light:makeLight,undoor,unlight});W.vol=dl.vol=new RoomLight(W);W.move=MOVE;if(WORLD)W.worlds=new Worlds(W,{addCar,setWorld,teleport});
  // lettering of the whole town is one mesh, so far signs stay readable
  W.pieceAt=pieceAt;for(const L of S2.lots)for(const[i,p]of L.hd.sg)W.signs.add('L'+L.i+':'+i,p,pieceAt(L,p));for(const r of S2.props)for(const[i,p]of r.sh?.sg||[])W.signs.add('P'+r.i+':'+i,p,pieceAt(r,p));
  for(const l of W.town.lamps){const on=l.on===0?0:1,L=new Light({x:l.p[0],y:l.p[1],z:l.p[2],c:l.c,i:l.i,r:l.r,kind:2,co:Math.cos(1.22),ci:Math.cos(.8),lamp:1,on:on&&dark()?1:0,on0:on,flick:l.on===2,d:{}});W.lamps.push(L);W.lights.push(L);const r=S2.props[l.B];if(r)(r.lamps||(r.lamps=[])).push(L);}
  let AM=null;try{AM=await loadModels('army.png');}catch(e){console.warn('army',e);}prepare(AM);W.hulls=await loadCraft();if(W.hulls)preparePlanes();W.army=new Army(W,{strike,RAPIER});W.planes=new Planes(W,{strike,RAPIER,enterCar});
  W.fleet=new Cars(W,scene,[...W.town.vehicles,...Taxis.start(W)].map(v=>({...v,y:v.y??T.h(v.x,v.z)+.12})),adopt,bodyOf,dropCar);W.planes.settle();if(W.models)(W.stand=new Stand(W,scene,W.models)).cars(W.fleet);{let k=0;for(const _ of W.fleet.warm())if(++k%2===0){ui.setProgress(Math.min(.82,.7+k*.004));await nap();}W.fleet.dent=wreckCar;W.fleet.bend();}
  W.band=new FirstAid(W);W.hop=new Hop(W);W.climb=new Climb(W,{hit:(h,d)=>W.des.hit(h.e,60,h.p,d,2.2),floor:floorOf});W.store=new Storage(W,{say:t=>ui.toast(t),addAmmo(id,n){const g=GUNS[id],a=W.am[id]||(W.am[id]={c:g.mag,s:g.spare});a.s+=n;if(W.item?.id===id)ui.setAmmo(a.c,a.s);}});W.chop=new Chop(W);W.homeguy=new HomeGuy(W);W.talk=new Talk(W);W.bars=new Bars(W);W.craft=new Craft(W,{say:t=>ui.toast(t),ammo(id,n){const g=GUNS[id],a=W.am[id]||(W.am[id]={c:g.mag,s:0});a.s+=n;if(W.item?.id===id)ui.setAmmo(a.c,a.s);},
    gun(id){const it=ui.items?.find(i=>i.id===id);if(!it)return;let i=ui.slots.findIndex(s=>s?.id===id);if(i<0)i=ui.slots.findIndex(s=>!s);if(i<0)i=ui.sel;ui.slots[i]=it;ui.drawSlots();ui.selectSlot(i,true);}});W.map=new TownMap(W,{teleport,TOWN:town.MAP,forestAt:town.forestAt});await W.map.build(nap);
  await nap();W.inside=new Inside(W);W.home=new Home(W);W.signs.build();wires(scene,W.town.wires);await nap();if(W.town.water){if(touch)water(scene,W.town.water,W.ter);else{if(LAND?.ice)W.ter.ice=W.ice=new Ice(scene,W.town.water.lake,W.ter);W.tracks=new Tracks(W,scene);W.sea=new Water(W,scene,W.town.water,W.ter,post);W.sea.over(W.fx.m);}}await nap();if(W.town.kerbs)W.kerbs=kerbs(scene,W.town.kerbs,W.ter);await nap();W.ter.slabs(scene);await nap();if(W.town.exits){beyond(scene,W.town,W.ter);horizon(scene,W.town,W.ter);W.phys.walls(town.SIZE/2+34);}ui.setProgress(.84,'Planting trees');await nap();await plant(fk);await loadFigure();W.blood=new Blood(W,scene);W.people=new People(W,scene);W.wizards=new Wizards(W,scene);W.creatures=new Creatures(W,{wear,hitDoor,light:o=>new Light(o)});await nap();
  W.shade=new Shade(W);W.realm=new Realm(W,scene,{night:nightReady,mood:()=>mood(0,true),relight,glow,light:o=>{const l=new Light({...o,rift:1});W.lights.push(l);return l;}});if(W.stand){W.scenery=new Scenery(W,scene,W.stand);W.dial=new Dial(W);W.lost=new Lost(W);}W.desert=new Desert(W,scene);if(W.hulls){W.railLib={Track,Train};W.aboard=new Aboard(W);if(MAP_ID==='town')W.rail=new Rail(W,scene,{teleport,strike,bump,light:o=>{const l=new Light(o);W.lights.push(l);return l;}});if(MAP_ID==='city')W.metro=new Metro(W,scene,{teleport,fade,dl,post,cam,patch,light:o=>{const l=new Light(o);W.lights.push(l);return l;}});}
  const P=W.player={p:arr(0,0,0),pp:arr(0,0,0),v:arr(0,0,0),yaw:0,pitch:0,eye:1.66,gr:true,air:0,dist:0,bob:0,noise:0,hp:1,hurtT:9,dip:0,sp:0};const pb=W.phys.makePlayer(P.p);P.body=pb.b;P.col=pb.c;W.views=new Views(W,cam);W.third=new Third(W,cam);W.wardrobe=new Wardrobe(W,{sun:()=>U.uSunD.value,light:o=>{const l=new Light(o);W.lights.push(l);return l;}});W.arms=new ViewModel(W,{hands:W.handModel,cam,scene,adopt:g=>adopt(g,true),impact:contact,near:nearest,sound:n=>sfx.play(n)});W.arms.select('hands');W.scope=new Scope(W);W.shots=new Shots(W,{scene,strike,waterHit,mat:W.mDark,fire});W.bonk=new Bonkers(W,{scene,R,strike,fire,teleport,light:o=>{const l=new Light(o);W.lights.push(l);return l;}});W.magic=new Magic(W,W.bonk);W.fx_=0;W.fz_=-1;W.hf=1.5;
  const s=W.town.spawn;teleport(s.x,s.z,s.yaw,s.y);view(0,.016);{let k=0;for(const _ of S2.warm())if(++k%8===0){ui.setProgress(.9+Math.min(.03,k*.0004));await nap();}}await S2.settle(cam,P.p,9000);W.phys.w.step();for(const k of['sedan','wagon','pickup']){const v=W.fleet.get(k);if(v?.ownPart)for(let i=0;i<32;i++){v.dent(new V3((i%3-1)*.5,.7,-v.size[2]/2),new V3(0,-.1,1),.12);if(i%4===3){v.fix();await nap();}}(W.fleet.pool[k]||=[]).push(v);} /* the first dent of the first crash should not be the first ever */for(const _ of W.des.warm(W.buildings.filter(b=>!b.isProp&&b.ready&&b.G&&b.n>60).slice(0,6)))await nap();
  const items=[{id:'hands',name:'Empty hands',tab:'weapons',icon:HAND},...Object.entries(GUNS).map(([id,g])=>({id,name:g.n,aka:g.aka,tab:'weapons',icon:makeWeapon(id)?.icon?.()||''})),...Object.entries(CARS).filter(([id])=>!ARMY[id]&&!PLANES[id]).map(([id,name])=>({id,name,tab:'vehicles',icon:carIcon(id)})),...armyItems(),...planeItems(),...drugItems(),...W.creatures.items,...(W.creative=new Creative(W,{addCar,exitCar,setView,carName:k=>CARS[k]||'Car'})).items];W.creative.items=items;for(const it of items)if(it.tab==='vehicles'&&W.fleet.kinds[it.car||it.id]){const g=W.fleet.kinds[it.car||it.id].m[1].geometry;let c;Object.defineProperty(it,'icon',{get:()=>c||(c=carPic(g,it.color))});}ui.setItems(items,['hands','hammer','axe','flashlight','pistol','shotgun','sport','crate']);W.items=items;W.anims=animations();W.console=new Console(W,{addCar,enterCar,exitCar,teleport,setView,repair,relight,reload,GUNS,sfx,strike:()=>{W.next=0;fire();}});
  W.patch=(m,o)=>patch(m,'plain',o);W.story=new Story(W,scene,{addCar,exitCar,teleport,setWorld,light:o=>{const l=new Light(o);W.lights.push(l);return l;}});W.guide=new Guide(W);W.favors=new Favors(W,{addCar,light:o=>{const l=new Light(o);W.lights.push(l);return l;}});W.shops=new Shops(W);W.fit=new WardrobeUI(W);W.guests=new Guests(W);W.posts=new Posts(W);W.warriors=new Warriors(W,scene,{adopt});W.scenes=new Scenes(W,scene,{adopt});W.birds=new Birds(W,scene);W.bikes=new Bikes(W,scene);W.thief=new Thief(W);W.home.begin({setWorld,addCar});W.worlds?.begin();W.clock=new Clock(W,{night:nightReady,relight});W.paper=new Paper(W);if(LAND?.old)W.paper.update=W.paper.uses=()=>{}; /* no newspaper yet */W.notes=new Notes(W);W.cookout=new Cookout(W,scene);W.stone=new Stone(W,scene);W.roxy=new Roxy(W,scene,{glow,light:o=>{const l=new Light(o);W.lights.push(l);return l;}});W.audience=new Audience(W,scene);W.fish=new Fish(W,scene);W.ladder=new Ladder(W);W.score=new Score(W);W.pals=new Company(W,scene);W.witness=new Witness(W);W.ball=new Ball(W,scene,town.MAP.props.filter(p=>p.k==='hoop'));if(LAND?.piste)W.sled=new Sled(W,scene,{line:LAND.piste,end:'the lodge',also:[[LAND.lake.x+20,LAND.lake.z-LAND.lake.rz-9,.4]],teleport,hit:(h,d,v)=>W.des.hit(h.e,d,h.p,v,2)});W.flat=new Flat(W,scene,{teleport,exitCar,makeWeapon,adopt});W.royale=new Royale(W,scene,{throwIt,teleport,exitCar,makeWeapon,adopt,GUNS});W.animals=new Animals(W);W.horses=new Horses(W);W.dark=dark;W.taxis=new Taxis(W);if(!LAND?.old)W.law=new Law(W,{addCar,exitCar,teleport});W.net=new Net(W,scene,{setWorld,repair,GUNS,adopt,kinematic(v,on){v.body3.setBodyType(on?RAPIER.RigidBodyType.KinematicPositionBased:RAPIER.RigidBodyType.Dynamic,true);}});W.perf=new Perf(W,{addCar,enterCar,exitCar,teleport,setView,size:()=>touch?[post.w,post.h]:winSize,mood(t,w,f){W.want=null;W.time=t;W.weather=w;W.fog=f;mood(0,true);relight();}});W.perf.show(ui.settings.fps);if(ui.settings.blood===false)W.blood.set(false);if(ui.settings.creatures===false)W.creatures.set(false);W.torch=false;W.time=TEST?'day':ui.world.time;W.weather=ui.world.weather;W.fog=ui.world.fog;W.fov=ui.settings.fov;quality(ui.settings.quality);mood(0,true);relight();addEventListener('resize',resize);
  W.trip=new Trip(W,post);W.trip.k=ui.settings.trip??1;W.garden=new Garden(W,scene);W.high=new High(W,{teleport});W.snapF=1;frame(.016,false);dl.jump=1;ui.setProgress(.93,'Getting the light right');await all();await nap();let rest=[];if((!globalThis.__LITE||globalThis.__WARM)&&R.info.programs){W.army.warm(1);W.planes.warm(1);rest=await warmUp(p=>ui.setProgress(.93+p*.06));W.army.warm(0);W.planes.warm(0);}dl.jump=1;{let q=null;try{q=TEST?null:W.people.spawn(s.x+3,s.z+3);}catch{/* nobody then */}frame(.016);if(q&&W.people.list.includes(q))W.people.remove(q);} /* one person for one frame: the shadow of people gets ready too */await nap();ui.setProgress(1,'Ready');ui.showTitle();sfx.onThunder=()=>{post.fu.uFlash.value=.05;};W.ready=true;if(!TEST){last=performance.now();requestAnimationFrame(loop);go(R,()=>W.play&&!W.paused);}warmLater(rest);
}
const nap=()=>new Promise(r=>setTimeout(r,0));
async function inSteps(g,lap){for(;;){const r=g.next();if(r.done)return r.value;await lap();}}
const HAND='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"><path d="M7.500 13V6.200a1.300 1.300 0 0 1 2.600 0V11m0-6.300a1.300 1.300 0 0 1 2.600 0V11m0-5.300a1.300 1.300 0 0 1 2.600 0V12m0-3.500a1.300 1.300 0 0 1 2.600 0V15c0 3.300-2.200 5.500-5.400 5.500-2.700 0-4-1.200-5.200-3.300l-2.500-4c-.8-1.500 1-2.600 2.200-1.300l1.100 1.300"/></svg>';
function carIcon(k){const s={bus:'M2 16V5h20v11M2 11h20M8 5v6M14 5v6',hatchback:'M4 15v-3l3-1 3-4h7l2 4v4',offroader:'M3 15v-4h4l2-5h10v9M20 8v5',boxtruck:'M2 15v-4l3-4h4v8M10 15V5h12v10',plow:'M2 18V9M2 14h3v-2l3-4h4v7M13 14V8h9v7',snowmobile:'M2 18h20M5 18l3-5 5-1 2-4M8 13h12l1 3H8',sedan:'M3 15v-3l3-1 3-4h6l3 4 3 1v3',taxi:'M3 15v-3l3-1 3-4h6l3 4 3 1v3M10 7V4h4v3',wagon:'M3 15v-3l3-1 2-4h11l2 4v4',pickup:'M2 15v-4h9V7h5l3 4h3v4',van:'M2 15V6h14l4 5 2 1v3',sport:'M2 15v-2l5-2 4-3h4l3 3 4 1v3',p964:'M2 15v-2l1-2 4-1 4-3h3l4 3 1-1h3M21 10l1 5',countach:'M2 15v-1l9-6h4l5 2 2 1v4M18 7h4M20 7v3',police:'M3 15v-3l3-1 3-4h6l3 4 3 1v3M11 7V5h3v2',tractor:'M5 12h8V5h6v9M3 12v2'}[k]||KNOWN[k]?.icon;return`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.500">${`<path d="${s}"/>`}<circle cx="7" cy="16" r="2.200"/><circle cx="17" cy="16" r="2.200"/></svg>`;}
async function plant(fk){
  const sc=W.scat=new Scatter(scene,W.q,R);sc.late=late;const h=(x,z)=>W.ter.h(x,z);await sc.load(fk,n=>loadLeaf(n,R));ui.setProgress(.86);await nap();
  sc.trees(W.town.trees,h);if(LAND?.cherry)W.petals=new Petals(W,scene);ui.setProgress(.87);await nap();sc.under(W.town.under,h);ui.setProgress(.88);await nap();sc.bake();ui.setProgress(.89);await nap();W.ter.setCanopy(sc.canopy(town.SIZE),U.uSunD.value);await nap();if(!W.q.low){W.worn=new Worn(scene,W);for(const _ of W.worn.grow())await nap();}plantCells(sc,W.solidGrid,W.underGrid);W.worlds?.grown();W.town.under=null;}
// Every movement of the hands and tools, for the preview page of the tinker menu
function animations(){const o={},show=(id,f)=>k=>{setView(W.items.find(i=>i.id===id));W.animK=k;W.arms.draw=0;f();},H=n=>show('hands',n);o['light punch']=H(()=>W.arms.punch(false));o['heavy punch']=H(()=>W.arms.punch(true));
  for(const[id,g]of Object.entries(GUNS)){const n=g.n.toLowerCase();if(g.melee)o[n+' swing']=show(id,()=>W.arms.swing(false));else{o[n+' shot']=show(id,()=>{W.am[id].c=Math.max(1,W.am[id].c);W.next=0;fire();});if(!g.proj)o[n+' reload']=show(id,()=>{const a=W.am[id];a.c=0;a.s=Math.max(a.s,g.mag);W.reload=0;reload();});}o[n+' take out']=k=>{setView(W.items.find(i=>i.id===id));W.animK=k;};}
  Object.assign(o,W.creatures?.anims());return o;}
globalThis.GAME={W,RAPIER,run(){last=performance.now();requestAnimationFrame(loop);},SIZE:town.SIZE,roads:town.ROADS,step(dt=1/60,n=1,render=false){for(let i=0;i<n;i++)frame(dt,render&&i===n-1);},start(){ui.start?.();W.play=true;},teleport,look(y,p=0){dl.jump=2;W.player.yaw=y;W.player.pitch=p;W.snapF=1;},setTime(t){W.time=t;mood(0,true);relight();},settleWorld:ms=>W.stream.settle(cam,W.player.p,ms),async go(x,z,yaw=0,y){teleport(x,z,yaw,y);view(0,.016);W.phys.w.step();const t=await W.stream.settle(cam,W.player.p,20000);for(let i=0;i<40;i++)W.fleet.update(cam.position,W.fx_,W.fz_,W.stream.cone,[]);W.phys.w.step();return t;},addCar,setWeather(t){W.weather=t;mood(0,true);U.uWet.value=t==='rain'?1:(W.time==='night'?.24:.02)*(1-W.snow);},torch(b){W.torch=b;W.fi=b?1:0;},spawn(id){return spawn(W.items.find(i=>i.id===id));},make(id,n){return W.creative.spawn(W.items.find(i=>i.id===id),n);},select(id){setView(W.items.find(i=>i.id===id));W.arms.draw=0;},fire(){W.next=0;fire();},enterCar,exitCar,setDoor,toggleLight,useIt,repair,findUse,strike,quality,
  settle(n=40){for(const l of W.lights)if(l.on)l.f=Math.max(l.f,0);for(let i=0;i<n;i++)lightsUpdate(.1);},render(){frame(.0001,true);},stats(){return{calls:post.info?.calls,tris:post.info?.tris,cpu:Object.fromEntries(Object.entries(cpu).map(([k,v])=>[k,+v.toFixed(2)])),pieces:W.prims.stats(),near:W.buildings.filter(b=>!b.isProp).length,rooms:W.buildings.filter(b=>b.gI.vis).length,props:W.buildings.filter(b=>b.isProp).length,mid:W.stream.stat.midN,far:W.stream.stat.farN,cars:W.cars.length,jobs:W.stream.jobs.length,colliders:W.phys.w.colliders.len(),bodies:W.phys.w.bodies.len(),debris:W.des.live.length,lights:slots.filter(Boolean).length,scale,size:[post.w,post.h],missing:W.missing};}};
const stop=t=>{W.hold=1;W.error=W.error||t;try{sfx.suspend?.();}catch{/* no sound yet */}globalThis.__fail?.(t);};
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(!W.hold)stop('The phone took back its graphics memory, so the picture is gone.');});
boot().catch(e=>{console.error('boot',e.stack||e);W.error=String(e.stack||e);stop(/load|fetch|network/i.test(e.message||'')?'A part of the game did not arrive. Check the connection.':'Something went wrong while starting: '+(e.message||e));});
// Phones silence a page that was in the background: any touch brings the sound back
for(const n of['touchend','click','keydown'])addEventListener(n,()=>{if(W.play&&!W.paused&&sfx.ctx&&sfx.ctx.state!=='running')sfx.resume();},{passive:true,capture:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){W.worlds?.keep();ui?.releaseAll?.();sfx.suspend?.();}else{last=performance.now();if(W.play&&!W.paused)sfx.resume?.();}});
