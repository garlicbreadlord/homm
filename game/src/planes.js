// Things that fly by wings or by gas: a small propeller plane, a fighter jet, a passenger jet and a blimp. The shapes come from hulls.js.
//   preparePlanes()        before the fleet is made: tells vehicles.js about them (only when craft.png is there)
//   new Planes(W,api)      W.planes: flying, crashing, shooting, their sounds, views and display. Hooks in main.js, cars.js, views.js, fuel.js
// Steering: the plane goes where one looks (mouse) and banks by itself to get there; A and D hold a turn, Space and Z lift and lower the nose,
// W and S move the throttle, which stays where it is put. Below, lift, drag and weight decide whether it really gets there.
// Every step works out one change of speed and one turning speed from the angle of the body to the air, so it stays calm at any speed.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {G} from './physics.js';
import {FAR,MID} from './flat.js';
import {MAP_ID,SPEC as LANDS} from './maps/index.js';
import {EXTRA,VEHICLE_KINDS} from './vehicles.js';
import {canopy} from './jumpers.js';
import {has,info,geo,skin,glass,wake,HUE} from './hulls.js';
const V3=THREE.Vector3,Qn=THREE.Quaternion,PI=Math.PI,{abs,min,max,sin,cos,sign,hypot,sqrt,atan2,asin,tan}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)),wrap=a=>atan2(sin(a),cos(a)),A=p=>[p.x,p.y,p.z],rnd=(a=1)=>(Math.random()-.5)*2*a;
const UP=new V3(0,1,0),g0=9.81,ZERO={x:0,y:0,z:0},t1=new V3(),t2=new V3(),t3=new V3(),q1=new Qn(),q2=new Qn(),m1=new THREE.Matrix4(),e1=new THREE.Euler();
const F=new V3(),S=new V3(),U=new V3(),D=new V3(),R=new V3(),N=new V3(),L=new V3(),W3=new V3();
export const PLANES={plane:'Propeller plane',jet:'Fighter jet',airliner:'Passenger jet',blimp:'Blimp'};
export const planeItems=()=>Object.entries(PLANES).filter(([k])=>has(k)).map(([k,name])=>({id:k,car:k,name,color:HUE[k],tab:'vehicles'}));

// Speeds in m/s. vs: slowest it can stay up; up: leaves the ground; vm: fastest on the engine alone; acc: what the engine gives, burn: more with the
// burner; drag: what lift costs when slow; bank, load: steepest turn; wide: turns are this much tighter than real ones, as the town is small;
// roll, pitch: how quickly it turns over. as: the angle at which the air lets go. sink: a landing harder than this breaks the wheels, hard: a crash.
// box: what it takes with it when it runs into something: name, middle, half size
const SPEC={
  plane:{mass:1100,armor:1,vs:18,up:20.5,vm:55,acc:3.7,drag:1.3,bank:1.02,load:3.2,wide:1.2,roll:2,pitch:1.25,as:.27,sink:5.5,hard:10,wing:45,soft:11,fuel:90,eye:[4.4,1.5],spool:2.2,
    wheels:[[-1.2,.24,.64],[1.2,.24,.64],[0,.2,-2.02]],radii:[.24,.24,.2],seat:[-.27,1.9,.04,.945,1.44],door:.1,head:[[-.3,1.1,-2.5],[.3,1.1,-2.5]],tail:[[0,2.8,5.4],[0,2.8,5.4]],ends:[[-5.5,2.25,.2],[5.5,2.25,.2],[0,2.94,5.2]],
    box:[['B',0,1.4,-.2,.55,.68,2.5],['B',0,1.5,3.6,.3,.5,1.7],['W0',-3.05,2.2,.2,2.45,.14,.8],['W1',3.05,2.2,.2,2.45,.14,.8],['T',0,2.1,4.8,1.72,.75,.5]],
    hull:R=>[[.5,.5,1.9,0,1.38,-.35,860],[.24,.28,1.7,0,1.5,3.4,40],[2.7,.1,.75,-2.8,2.2,.2,45],[2.7,.1,.75,2.8,2.2,.2,45],[1.7,.05,.45,0,1.6,4.8,10],[.05,.6,.4,0,2.2,5,5]]},
  jet:{mass:9000,armor:1.8,vs:33,up:38,vm:80,acc:3.7,burn:4,drag:1.9,bank:1.33,load:6.5,wide:1,roll:3.6,pitch:1.9,as:.34,sink:6.5,hard:11,wing:80,soft:13,fuel:600,eye:[8.4,2],spool:.9,fold:1,
    wheels:[[-1.22,.34,1.25],[1.22,.34,1.25],[0,.28,-4.1]],radii:[.34,.34,.28],seat:[0,2.66,-3.0,1.69,1.95],door:-3,head:[[-.3,1.3,-5.4],[.3,1.3,-5.4]],tail:[[0,4.8,6.1],[0,4.8,6.1]],ends:[[-4.68,1.9,1.4],[4.68,1.9,1.4],[0,4.95,6]],
    box:[['B',0,1.95,-3.4,.7,.7,4],['B',0,1.95,3.2,.9,.75,3.2],['W0',-2.9,1.92,1.2,1.9,.14,2],['W1',2.9,1.92,1.2,1.9,.14,2],['T',0,3,5.3,2.5,1.6,1]],
    hull:R=>[[.68,.6,2.6,0,1.95,-.1,7600],[.4,.42,2,0,1.9,-4.9,300],[.7,.55,1.9,0,1.95,4.2,300],[1.85,.1,1.6,-2.85,1.93,1.2,300],[1.85,.1,1.6,2.85,1.93,1.2,300],[2.5,.07,.9,0,1.88,5.6,150],[.07,1,1.1,0,3.7,5,50]]},
  airliner:{mass:38000,armor:5,vs:30,up:36,vm:66,acc:4,drag:.85,bank:.76,load:1.9,wide:1.9,roll:.85,pitch:.6,as:.23,sink:6,hard:9.5,wing:240,soft:9,fuel:4000,eye:[17,4.5],spool:.55,fold:1,
    wheels:[[-2.7,.5,1.4],[-2.1,.5,1.4],[2.1,.5,1.4],[2.7,.5,1.4],[-.18,.38,-11],[.18,.38,-11]],radii:[.5,.5,.5,.5,.38,.38],seat:[-.62,3.6,-11.86,2.35,2.89],door:-8.6,head:[[-1,1.7,-3.4],[1,1.7,-3.4]],tail:[[0,9.6,14.8],[0,9.6,14.8]],ends:[[-13.3,3.2,4.2],[13.3,3.2,4.2],[0,4.2,14.5]],
    box:[['B',0,3.15,0,1.6,1.6,14],['W0',-7.2,2.5,1.4,5.9,.6,2.4],['W1',7.2,2.5,1.4,5.9,.6,2.4],['T',0,6,12.2,4.9,3.4,2.2]],
    hull:R=>[[1.45,1.4,11.5,0,3.15,-1.2,33500],[.9,1,2,0,3.6,12.2,300],[2.9,.25,2.2,-4.1,2.35,.6,1500],[2.9,.25,2.2,4.1,2.35,.6,1500],[3.1,.15,1.1,-10,2.9,3.2,400],[3.1,.15,1.1,10,2.9,3.2,400],[4.8,.1,1.2,0,4.25,12.6,200],[.12,2.3,1.6,0,7.2,12.6,200]]},
  blimp:{mass:4200,armor:6,top:13,vs:1,up:1,vm:14,sink:99,hard:99,soft:99,wing:1e9,fuel:200,eye:[24,4.5],spool:1,gas:1,
    wheels:[[0,.28,.4]],radii:[.28],seat:[-.5,1.96,-2.96,.84,1.36],door:-2.6,head:[[-.3,.9,-4.4],[.3,.9,-4.4]],tail:[[0,8.4,19.6],[0,8.4,19.6]],ends:[[-1.15,1.2,0],[1.15,1.2,0],[0,8.4,19.6]],
    box:[['B',0,8.35,0,4.6,4.6,17],['B',0,1.9,-.2,1.1,1.3,4.3]],
    hull:R=>[R.ColliderDesc.capsule(13.6,5.15).setRotation(new Qn().setFromAxisAngle(new V3(1,0,0),PI/2)).setTranslation(0,8.35,0).setMass(1200),[1.05,1.2,4.2,0,1.86,-.2,1700],[.25,.25,.4,0,.3,.4,100]]}};
export const box=k=>{const s=has(k)&&info(k).size,b=SPEC[k];if(!s)return null;const w=k==='blimp'?5.4:abs(b.ends[1][0])+.1;return[-w,0,-s[2]/2,w,s[1],s[2]/2];};
export const roomOf=k=>{const b=SPEC[k]&&box(k);return b&&[b[3]-b[0],b[4],b[5]-b[2]];}; // for others who must go round it

// ================================================================ the vehicles
// The body is one mesh. Its loose pieces are sorted once by where they are, so that wheels can fold, sticks can move and wings can come off
const PART={},SORT={
  plane:([x0,y0,z0,x1,y1,z1],x)=>y0<.36?'G':y0>1.4&&z0>-.9&&z1<-.5&&y1<1.6?x<0?'Y0':'Y1':z0>3.7?'T':(y1>1.9&&(x1-x0>1.8||max(abs(x0),abs(x1))>1.85)&&z1<1.5&&z0>-.7)?x<0?'W0':'W1':'B',
  jet:([x0,y0,z0,x1,y1,z1],x)=>y0<.85?'G':z0>-3.7&&z1<-3.55&&x1<.04?'Y0':z0>2.3&&(y1>3||x1>2||x0<-2)?'T':max(x1,-x0)>2?x<0?'W0':'W1':'B',
  airliner:([x0,y0,z0,x1,y1,z1],x)=>y0<.6||y1<1.8&&z1<-10?'G':abs(x)>.3&&y0>2.95&&y1<3.3&&z0>-12.6&&z1<-12.4?x<0?'Y0':'Y1':z0>8?'T':max(x1,-x0)>3?x<0?'W0':'W1':'B',
  blimp:([x0,y0,z0,x1,y1,z1])=>y1<.75?'G':y0>1.3&&y1<1.9&&z0>-3.8&&z1<-3.38?'Y0':'B'};
const HOLD={plane:{Y0:[-.27,1.495,-.555],Y1:[.27,1.495,-.555],r:.155,z:.7},jet:{Y0:[0,1.79,-3.61],stick:1},airliner:{Y0:[-.62,3.12,-12.465],Y1:[.62,3.12,-12.465],r:.19,z:.7},blimp:{Y0:[-.5,1.57,-3.42],r:.245,z:1.6}};
function parts(k){if(PART[k])return PART[k];const g=geo(k),P=g.attributes.position,ix=g.index.array,n=P.count,par=new Int32Array(n),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i;},at=new Map();for(let i=0;i<n;i++){par[i]=i;const q=Math.round(P.getX(i)*500)+','+Math.round(P.getY(i)*500)+','+Math.round(P.getZ(i)*500),j=at.get(q);if(j===undefined)at.set(q,i);else par[find(i)]=find(j);}
  for(let i=0;i<ix.length;i+=3){par[find(ix[i])]=find(ix[i+1]);par[find(ix[i+1])]=find(ix[i+2]);}const B=new Map();for(const i of ix){const r=find(i);let b=B.get(r);if(!b)B.set(r,b=[1e9,1e9,1e9,-1e9,-1e9,-1e9]);const p=[P.getX(i),P.getY(i),P.getZ(i)];for(let a=0;a<3;a++){b[a]=min(b[a],p[a]);b[a+3]=max(b[a+3],p[a]);}}
  const I={B:[],W0:[],W1:[],T:[],G:[],Y0:[],Y1:[],whole:[]},f=SORT[k];for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2],to=f(B.get(find(a)),(P.getX(a)+P.getX(b)+P.getX(c))/3);I[to].push(a,b,c);if(to!=='G'&&to[0]!=='Y')I.whole.push(a,b,c);}
  const o=PART[k]={};for(const p in I){if(!I[p].length)continue;const q=new THREE.BufferGeometry();for(const a in g.attributes)q.setAttribute(a,g.attributes[a]);q.setIndex(new THREE.BufferAttribute(new ix.constructor(I[p]),1));const s=new THREE.Box3(),v=new V3();for(const i of I[p])s.expandByPoint(v.fromBufferAttribute(P,i));q.boundingBox=s;q.boundingSphere=s.getBoundingSphere(new THREE.Sphere());o[p]=q;}return o;}
// A propeller in two pieces: the hub stays, the blades fade into the disc when they turn fast
const BLADE={};function blades(k,r){if(BLADE[k])return BLADE[k];const g=geo(k,'prop'),P=g.attributes.position,ix=g.index.array,H=[],B=[];for(let i=0;i<ix.length;i+=3){let d=0;for(let j=0;j<3;j++)d+=hypot(P.getX(ix[i+j]),P.getY(ix[i+j]))/3;(d>r*.21?B:H).push(ix[i],ix[i+1],ix[i+2]);}return BLADE[k]=[H,B].map(l=>{const q=new THREE.BufferGeometry();for(const a in g.attributes)q.setAttribute(a,g.attributes[a]);q.setIndex(l);q.boundingSphere=new THREE.Sphere(new V3(),r+.3);return q;});}
const discMat=()=>discMat.m||=keep(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;void main(){float r=length(p)/.95,a=atan(p.y,p.x),s=.5+.5*sin(a*2.+.6);float k=(.13+.16*s*s*s)*smoothstep(1.,.97,r);vec3 c=mix(vec3(.045),vec3(.55,.40,.04),smoothstep(.86,.89,r));gl_FragColor=vec4(c,k*(r>.86?1.15:1.));}'})),keep=m=>{m.userData.keep=1;return m;};
const flameMat=()=>flameMat.m||=keep(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{k:{value:0},t:{value:0}},vertexShader:'varying vec3 p;varying vec3 n;varying vec3 e;void main(){p=position;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform float k,t;varying vec3 p;varying vec3 n;varying vec3 e;void main(){float z=p.z,f=pow(abs(dot(normalize(n),normalize(e))),1.6),d=.65+.35*sin(z*34.-t*60.);vec3 c=mix(vec3(.55,.75,1.6),vec3(2.4,.9,.35),smoothstep(0.,.5,z));gl_FragColor=vec4(c*f*k*(1.-z)*(1.-z)*(z<.5?d:1.)*2.2,1.);}'}));
const LAMPS={};function lampGeo(k){if(LAMPS[k])return LAMPS[k];const P=[],C=[],I=[],s=new THREE.SphereGeometry(k==='airliner'?.09:.055,8,6),c=[[6,.25,.15],[.2,5,.6],[5,5,5]];SPEC[k].ends.forEach((e,j)=>{const o=P.length/3,p=s.attributes.position;for(let i=0;i<p.count;i++){P.push(p.getX(i)+e[0],p.getY(i)+e[1],p.getZ(i)+e[2]);C.push(...c[j]);}for(const i of s.index.array)I.push(i+o);});
  const g=LAMPS[k]=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);return g;}
const lampMat=()=>lampMat.m||=keep(new THREE.MeshBasicMaterial({vertexColors:true}));
function make(k,hex){const s=SPEC[k],[w,h,l]=info(k).size,P=parts(k),g=new THREE.Group(),sk=skin(k,hex||HUE[k],null,1),mesh=(q,n,m=sk)=>{const x=new THREE.Mesh(q,m);x.name=n;x.castShadow=x.receiveShadow=m===sk;return x;},paints=[];g.name=k;
  const body=mesh(P.whole,'body');g.add(body);paints.push(body);const cut={};for(const n of['W0','W1','T'])if(P[n]){const m=cut[n]=mesh(P[n],n);m.visible=false;g.add(m);paints.push(m);}
  const gear=mesh(P.G,'gear');g.add(gear);paints.push(gear);
  const H=HOLD[k],hold=[];for(const n of['Y0','Y1'])if(P[n]){const c=new THREE.Group(),m=mesh(P[n],'steer');m.position.set(...H[n]).negate();c.add(m);c.position.set(...H[n]);g.add(c);hold.push(c);paints.push(m);}
  const gl=mesh(geo(k,'glass'),'glass',glass(k==='jet'?.26:.34));gl.renderOrder=2;g.add(gl);
  const props=[];if(has(k+'.prop')||k==='plane'||k==='blimp')for(const p of k==='plane'?[[0,1.36,-2.52]]:[[-2.05,1.97,2.9],[2.05,1.97,2.9]]){const r=k==='plane'?.95:.92,[hub,bl]=blades(k,r),m=mesh(hub,'prop'),b=mesh(bl,'blades'),d=new THREE.Mesh(new THREE.RingGeometry(r*.12,r,40),discMat());m.add(b);paints.push(m,b);m.position.set(...p);d.position.set(p[0],p[1],p[2]+(k==='plane'?-.07:.05));d.visible=false;d.renderOrder=3;d.name='disc';g.add(m,d);props.push({m,b,d,r,p});}
  let flame=null;if(k==='jet'){flame=new THREE.Mesh(new THREE.CylinderGeometry(.34,.06,1,20,6,true).rotateX(-PI/2).translate(0,0,.5),flameMat());flame.position.set(0,1.95,6.3);flame.visible=false;flame.frustumCulled=false;flame.renderOrder=3;flame.name='flame';g.add(flame);}
  const mis=[];if(k==='jet')for(const x of[-2.2,2.2,-1.75,1.75]){const m=mesh(geo(k,'missile'),'missile');m.position.set(x,abs(x)>2?1.5:1.62,abs(x)>2?1.6:1.9);g.add(m);mis.push(m);paints.push(m);}
  const lamps=new THREE.Mesh(lampGeo(k),lampMat());lamps.visible=false;lamps.name='lamps';g.add(lamps);
  const span=abs(s.ends[1][0])*2,v={own:'air',kind:k,fly:s,span:k==='blimp'?10.4:span,mass:s.mass,armor:s.armor,fuel:s.fuel,group:g,body,wheels:[],meshes:{paint:body},hex0:hex||HUE[k],size:[k==='blimp'?2.4:k==='airliner'?3.3:k==='jet'?2.2:1.3,k==='blimp'?3.2:h,l],wheelR:s.radii[0],wheelRadii:[...s.radii],wheelPos:s.wheels.map(p=>[...p]),rest:.3,
    susp:{rest:.3,stiff:k==='airliner'?24:40,comp:3.4,relax:4.4,travel:.27,force:14},seat:[...s.seat],door:s.door,exhaust:[.3,.8,-1.8],lights:{head:s.head,tail:s.tail},glass:[gl],panes:[],beacons:[],parts:0,cut,legs:gear,hold,props,flame,mis,lamps,P,
    hull:R=>s.hull(R).map(b=>Array.isArray(b)?R.ColliderDesc.roundCuboid(max(.02,b[0]-.03),max(.02,b[1]-.03),max(.02,b[2]-.03),.03).setTranslation(b[3],b[4],b[5]).setMass(b[6]*.75):b),
    setLights(on){lamps.visible=!!on;},setSiren(){},breakGlass(){return false;},nearestPane(){return-1;},stats(){return{total:0};},dispose(){},
    tint(q){wake(k);for(const m of paints)m.material=skin(k,q,null,1);},fix(){v.off={};body.geometry=P.whole;for(const n in cut)cut[n].visible=false;gear.visible=true;for(const p of props)p.m.visible=true;v.wing=[0,0,0];v.gas=1;v.leaks=0;v.nogear=0;},far:()=>farOf(k),wake:()=>wake(k)};
  if(H.r){v.steerR=H.r;v.steerAt=H.Y0;v.steerM=new THREE.Matrix4().makeTranslation(...H.Y0);v.turnK=H.z;}
  if(H.stick){v.steerR=.02;v.steerM=new THREE.Matrix4().makeTranslation(0,2.12,-3.62);v.grips=(d,turn,o)=>d>0?o.set(0,.3,0).applyQuaternion(hold[0].quaternion).add(hold[0].position):o.set(-.40,2.0,-3.24-.1*(v.A?.thr||0));} // right hand on the stick, left on the throttle
  v.fix();return v;}
// Seen from afar. Which part is painted is in the picture; for the small pictures of the toolbox the colours are given by corner
const AFAR={};function farOf(k){if(AFAR[k])return AFAR[k];const g=geo(k,'far').clone(),P=g.attributes.position,N=g.attributes.normal,n=P.count,C=new Float32Array(n*4).fill(1),dark=[.07,.08,.09];
  for(let i=0;i<n;i++){const x=abs(P.getX(i)),y=P.getY(i),z=P.getZ(i);let c=null;if(k==='plane')c=y<.5?dark:y>1.5&&y<2.1&&z>-1.05&&z<1.9&&x<.6&&N.getY(i)<.7?dark:z<-2.4?dark:x<1.2||z>3.5&&y>2.3?null:[.86,.85,.80];else if(k==='jet')c=y<.6?dark:y>2.3&&z>-5&&z<-1.75&&x<.5?dark:z>6.1&&y<2.6?dark:null;
    else if(k==='airliner')c=y<1&&x<3?dark:z>8&&y>5||x>3.4&&x<5.3&&y<2.6&&z<.7&&z>-3.1||x>13?null:y>3.1&&y<4&&z<-11.7&&x>.4?dark:[.93,.93,.92];else c=y<.6?dark:y<3.1&&x<1.3?[.5,.1,.08]:null;if(c)C.set([...c,0],i*4);}
  g.setAttribute('aCol',new THREE.BufferAttribute(C,4));const m=skin(k,'#ffffff',null,2);return AFAR[k]={geo:g,mat:m};}
export function preparePlanes(){for(const k in PLANES){if(!has(k))continue;EXTRA[k]=hex=>make(k,hex);if(!VEHICLE_KINDS.includes(k))VEHICLE_KINDS.push(k);}}

// ================================================================ flying
export const AIR_VIEWS=[['near','Behind'],['far','Far behind'],['driver','Cockpit'],['orbit','Around it']];
const GEAR=/^(near|far)$/;
export class Planes{
  constructor(W,api){Object.assign(this,{W,api,mode:0,ay:0,ap:0,bits:[],mis:[],jump:null,orb:.6,orp:.15,said:-99});this.hud();}
  // Two of them belong to Hollow Pine: a plane at the head of a meadow by the north road with 190 m of grass before it, and a blimp at its mast.
  // They are the last of the parked cars, so that saved towns keep the numbers of the others
  // Other maps give theirs in their SPEC: air=[{kind,x,z,yaw}] (nose to -z at yaw 0), and sock=[x,z,yaw]: a wind sock, yaw the way of the runway. A blimp brings its mast
  settle(){const W=this.W,own=MAP_ID==='town'?[['plane',293.5,-503.6,4.97],['blimp',272.1,-549.6,2.62]]:(LANDS.air||[]).filter(q=>has(q.kind)).map(q=>[q.kind,q.x,q.z,q.yaw||0]),sock=MAP_ID==='town'?[268.6,-505.5,4.97]:LANDS.sock;if(!own.length||!W.hulls)return;const H=(x,z)=>W.ter.h(x,z);this.town=own.map(([kind,x,z,yaw],i)=>({kind,x,y:H(x,z)+.02,z,yaw,hex:undefined,color:null,i:'air_'+kind+(own.findIndex(o=>o[0]===kind)<i?'_'+i:''),v:null,air:1}));W.fleet.recs.push(...this.town);this.shown=true;const bl=own.find(o=>o[0]==='blimp');if(!bl&&!sock)return;
    const P=[],[mx,mz]=bl?[bl[1]-sin(bl[3])*20.2,bl[2]-cos(bl[3])*20.2]:sock,my=H(mx,mz),[sx,sz,sw]=sock||[0,0,0],sy=H(sx,sz),put=(g,c,x=0,y=0,z=0,r)=>{g=g.toNonIndexed();if(r)g.applyQuaternion(r);g.translate(x,y,z);const n=g.attributes.position.count,q=new THREE.Color(c),C=new Float32Array(n*3);for(let i=0;i<n;i++)q.toArray(C,i*3);g.setAttribute('color',new THREE.BufferAttribute(C,3));g.deleteAttribute('uv');P.push(g);},cyl=(a,b,l,n=10,open=false)=>new THREE.CylinderGeometry(a,b,l,n,1,open);
    // the mast: a steel pole on three legs, red and white at the top, with the cup that holds the nose
    const u=new V3(),qn=new Qn(),leg=(x0,y0,z0,x1,y1,z1,r)=>{u.set(x1-x0,y1-y0,z1-z0);const l=u.length();put(cyl(r,r,l,8),'#8b9094',(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,qn.setFromUnitVectors(UP,u.normalize()).clone());};
    if(bl){put(cyl(.09,.14,7.4),'#8b9094',0,3.7);for(let i=0;i<4;i++)put(cyl(.095,.095,.36),i%2?'#d9d6cc':'#a5281f',0,6.1+i*.36);put(cyl(.30,.16,.3,14),'#6d7276',0,7.95);put(cyl(.05,.05,.5),'#6d7276',0,7.6);
    for(let i=0;i<3;i++){const a=i*PI*2/3+.4,x=sin(a),z=cos(a),g=H(mx+x*1.9,mz+z*1.9)-my;leg(x*1.9,g-.05,z*1.9,0,4.2,0,.05);put(cyl(.2,.24,.12,10),'#7d7a72',x*1.9,g+.04,z*1.9);}}
    // and a wind sock where the run begins
    if(sock){const dx=sx-mx,dy=sy-my,dz=sz-mz;put(cyl(.035,.05,5.2,8),'#d9d6cc',dx,dy+2.6,dz);{const w=sw+PI,p=new V3(dx,dy+5.05,dz),d=new V3();for(let i=0;i<5;i++){const r0=.27-i*.035,l=.46,k=.16+i*.12;/* it droops towards its end */d.set(-sin(w)*cos(k),-sin(k),-cos(w)*cos(k));put(cyl(r0-.035,r0,l*1.03,12,true),i%2?'#e7e3d8':'#d9641c',p.x+d.x*l/2,p.y+d.y*l/2,p.z+d.z*l/2,qn.setFromUnitVectors(UP,d).clone());p.addScaledVector(d,l);}}}
    const at=['position','normal','color'],geo=new THREE.BufferGeometry();for(const k of at){let n=0;for(const g of P)n+=g.attributes[k].array.length;const A=new Float32Array(n);n=0;for(const g of P){A.set(g.attributes[k].array,n);n+=g.attributes[k].array.length;}geo.setAttribute(k,new THREE.BufferAttribute(A,3));}
    const m=this.mast=new THREE.Mesh(geo,patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.15,side:THREE.DoubleSide}),'plain'));m.position.set(mx,my,mz);m.castShadow=m.receiveShadow=true;W.scene.add(m);
    const R=this.api.RAPIER,E={t:'mast',snd:'metal',m:'metal'};for(const[x,y,z,h,r]of[bl&&[mx,my,mz,8,.16],sock&&[sx,sy,sz,5.2,.07]].filter(Boolean)){const c=W.phys.w.createCollider(R.ColliderDesc.cylinder(h/2,r).setTranslation(x,y+h/2,z).setCollisionGroups((G.STATIC<<16|G.ALL)>>>0));W.phys.map.set(c.handle,E);}}
  // where the town's own stand now, on the full map
  map(g,X,Z,k){if(!this.town||!this.shown||k<.45)return;g.save();g.setLineDash([]);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.font='700 12px "Nunito Sans",Arial,sans-serif';for(const r of this.town){if(!this.W.fleet.recs.includes(r)||r.v&&r.v===this.W.drive||(r.v||r.v0)?.wreck)continue;const p=r.v?.pos||r,x=X(p.x),y=Z(p.z),n={blimp:'Blimp',jet:'Jet',airliner:'Airliner'}[r.kind]||'Plane';g.fillStyle='#b3201c';g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();
      if(r.kind==='blimp')g.ellipse(x,y,9,4,0,0,7);else{g.moveTo(x,y-8);for(const[a,b]of[[1.5,-3],[9,1],[9,3],[1.5,1.6],[1.2,5],[4,7],[4,8.4],[-4,8.4],[-4,7],[-1.2,5],[-1.5,1.6],[-9,3],[-9,1],[-1.5,-3]])g.lineTo(x+a,y+b);g.closePath();}g.stroke();g.fill();g.strokeStyle='rgba(250,245,230,.92)';g.lineWidth=3.4;g.strokeText(n,x,y+17);g.fillStyle='#3a352b';g.fillText(n,x,y+17);}g.restore();}
  get free(){const W=this.W;return !W.realm?.on&&!W.royale?.on&&!W.story?.on;}
  // so that the first plane does not wait for its shaders
  warm(on){const v=this.W.fleet.pool.plane?.[0],j=this.W.fleet.pool.jet?.[0];for(const x of[v,j]){if(!x)continue;if(on){x.group.visible=false;x.group.userData.later=1;this.W.scene.add(x.group);}else{this.W.scene.remove(x.group);x.group.visible=true;}}}
  adopt(v,r){const W=this.W;v.ent=W.phys.map.get(v.cols[0].handle);v.wheelPos.forEach((p,i)=>v.ctl.setWheelRadius(i,v.wheelRadii[i]));v.A={thr:0,rpm:0,air:0,down:1,set:null,stall:0,ht:0,x:0,y:0,burn:0,gun:0,load:4,re:0,rounds:600,spin:0,fold:0,late:0,n:1};v.aloft=0;v.gone=0;v.rpm=0;if(v.nogear)this.sag(v);v.body3.setLinearDamping(0);v.body3.setGravityScale(v.fly.gas?.12:1,true);}
  now(v){const q=v.q;return atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y));} // the way its nose points
  enter(v){this.v=v;this.ay=this.now(v);this.ap=0;this.cy=null;this.D=null;v.aloft=0;v.A.late=0;const ui=this.W.ui;if(v.kind==='plane')this.W.delay.push([.9,()=>{if(this.W.drive===v&&!v.wreck)this.W.sfxRaw.play('prop_start',{p:A(v.pos)});}]);
    if(v.fly.gas)ui.tip?.('blimp',[['W S','forward, back'],['A D','turn'],['Space','up'],['Z','down'],['V','next view'],['F','get out']]);
    else{if(!ui.tip?.('plane',[['W S','throttle'],['Mouse','where to fly'],['A D','turn'],['Space Z','nose up, down'],['V','next view'],['F','get out']])&&v.kind==='jet')ui.tip?.('jet',[['Left click','guns'],['Right click','missile'],['Shift','afterburner'],['W S','throttle'],['F','get out']]);}}
  // Getting out in the air: a parachute, and the plane goes on without anybody
  leave(v){this.v=null;this.show(0);if(this.W.camMode)this.W.camMode=false;const h=v.A?.h||0;v.aloft=!v.wreck&&!v.fly.gas&&v.A.air>.3&&h>3?1:v.fly.gas&&h>2.2?1:0;if(h>7&&!this.W.royale?.on)this.jump=1;}
  // main.js has put the player beside it by now
  out(v){if(!this.jump)return;const P=this.W.player,l=v.body3?.linvel()||ZERO;this.jump={vx:l.x*.6,vz:l.z*.6,v:-l.y,open:0,t:0};if(!this.chute){const m=patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide,color:'#d8503a'}),'plain');this.chute=new THREE.Mesh(canopy(1),m);this.chute.castShadow=true;this.chute.visible=false;this.chute.frustumCulled=false;this.W.scene.add(this.chute);}P.p.y=max(P.p.y-1.5,this.W.ter.h(P.p.x,P.p.z)+.1);P.pp.copy(P.p);P.ey=P.p.y;}
  fall(dt){const J=this.jump;if(!J||J===1)return false;const W=this.W,P=W.player,I=W.in,c=cos(P.yaw),s=sin(P.yaw),up=P.p.y-W.ter.h(P.p.x,P.p.z);if(W.drive||W.creative?.aloft){this.land();return false;}P.pp.copy(P.p);P.eye+=(1.66-P.eye)*min(1,10*dt);J.t+=dt;
    if(!J.open&&(J.t>.9||I.jump&&J.t>.3||up<30)){J.open=.01;W.sfxRaw.play('cloth',{v:1.6});W.shake(.4);this.chute.visible=true;}if(J.open)J.open=min(1,J.open+dt*1.7);
    const k=J.open?9:16,l=max(1,hypot(I.mx,I.my)),vx=(I.mx*c-I.my*s)/l*k,vz=(-I.mx*s-I.my*c)/l*k,q=min(1,dt*(J.open?1.7:.5));J.vx+=(vx-J.vx)*q;J.vz+=(vz-J.vz)*q;J.v+=((J.open?5.5-1.2*clamp(1-up/12):38)-J.v)*min(1,dt*(J.open?2.8:.55));
    let mx=J.vx*dt,mz=J.vz*dt;const h=hypot(mx,mz);if(h>1e-4){const w=W.phys.ray(t1.set(P.p.x,P.p.y+.9,P.p.z),t2.set(mx/h,0,mz/h),h+.4,null);if(w){mx=mz=0;J.vx*=-.2;J.vz*=-.2;}}const E=W.size/2+24;{const m=P.p.x>FAR?MID:0;P.p.x=clamp(P.p.x+mx,m-E,m+E);}P.p.z=clamp(P.p.z+mz,-E,E);
    const dy=J.v*dt,w=W.phys.ray(t1.set(P.p.x,P.p.y+1,P.p.z),t2.set(0,-1,0),1.05+max(0,dy),null),gy=W.ter.h(P.p.x,P.p.z),y=P.p.y-dy,to=w&&w.p.y>gy?w.p.y:gy;P.p.y=max(y,to);P.body.setNextKinematicTranslation({x:P.p.x,y:P.p.y+.9,z:P.p.z});P.v.set(J.vx*.5,0,J.vz*.5);P.sp=0;P.gr=false;P.air=0;P.swim=false;
    const m=this.chute;m.position.set(P.p.x,P.p.y+2.06-.62*(.3+.7*J.open),P.p.z);m.rotation.set(-J.vz*.012,P.yaw,J.vx*.012);m.scale.set(.25+.75*J.open,.3+.7*J.open,.25+.75*J.open);this.wind||=W.sfxRaw.loop('amb_wind',{v:.8});this.wind.set({v:clamp(J.v/30,.15,1)});
    if(y<=to+.01||W.wet(P.p.x,P.p.y,P.p.z)>.2){this.land();P.gr=true;W.sfx.step?.('grass',{run:1});if(J.v>14)W.hurt((J.v-12)*.04,null,'The ground');}return true;}
  land(){this.jump=null;if(this.chute)this.chute.visible=false;this.wind?.stop(.4);this.wind=null;}

  // ---- sound. Everything comes from one call per frame
  engine(v){const S=this.W.sfxRaw,k=v.kind,n=k==='plane'?'prop_run':k==='blimp'?'blimp_run':'jet_run',a=S.loop(n,{v:0}),w=S.loop('air_rush',{v:0}),b=k==='jet'?S.loop('jet_burn',{v:0}):null,W=this.W;
    return{set:({p,occl=0,inside=0})=>{const A=v.A,V=v.vel||0,c=W.cam.position,d=max(1,hypot(p[0]-c.x,p[1]-c.y,p[2]-c.z)),l=v.lv||ZERO,at=W.drive===v?0:((p[0]-c.x)*l.x+(p[1]-c.y)*l.y+(p[2]-c.z)*l.z)/d,dop=clamp(343/(343+at),.72,1.45),r=A.rpm,q=clamp(V/v.fly.vm,0,1.4);
        a.set({p,v:r<.03?0:(k==='blimp'?.35+.5*r:.4+.7*r)*(inside?.7:1),rate:(k==='plane'?.55+.62*r+.12*q:k==='blimp'?.7+.4*r:.6+.55*r)*dop,occl});w.set({p:W.drive===v?undefined:p,v:v.fly.gas?q*.15:q*q*(inside?.55:.75)*(W.drive===v?.8:1),rate:.75+.4*q});b?.set({p,v:A.burn*1.1,rate:(.9+.15*q)*dop,occl});},stop:()=>{a.stop(1.4);w.stop(.5);b&&b.stop(.4);}};}

  // ---- a step of its own for every aircraft that is awake
  step(v,dt){const W=this.W,s=v.fly,b=v.body3,c=v.ctl,I=W.in,a=v.A,dr=v===W.drive;if(b.isSleeping()&&(dr||v.aloft))b.wakeUp();
    if(s.gas)v.hp=v.hp>299||v.hp<240?300:v.hp; /* fire does nothing to the blimp */const q=q1.copy(b.rotation()),l=b.linvel(),w=b.angvel(),p=b.translation();F.set(0,0,-1).applyQuaternion(q);S.set(1,0,0).applyQuaternion(q);U.set(0,1,0).applyQuaternion(q);let V=hypot(l.x,l.y,l.z);if(!(V<400)){b.setLinvel(ZERO,true);b.setAngvel(ZERO,true);return;}
    const fs=l.x*F.x+l.y*F.y+l.z*F.z,ls=l.x*S.x+l.y*S.y+l.z*S.z;v.fs=fs;v.vel=V;let wh=0;for(let i=0;i<v.wheelPos.length;i++)if(!v.nogear&&c.wheelIsInContact(i))wh++;
    // how high it is, measured from what is under it
    const gy=W.ter.h(p.x,p.z);let h=p.y-gy;if(h<40||dr){const r=W.phys.w.castRay(new this.api.RAPIER.Ray({x:p.x,y:p.y+.5,z:p.z},{x:0,y:-1,z:0}),60,true,undefined,undefined,undefined,b);if(r)h=min(h,r.timeOfImpact-.5);}a.h=h;
    this.blow(v,l,V,wh,p,dt);if(!v.body3)return;l.x=b.linvel().x;l.y=b.linvel().y;l.z=b.linvel().z;V=hypot(l.x,l.y,l.z);
    // keys. The arrows are read for themselves: they move the nose and leave the throttle alone
    const K=W.ui?.keys||{},ar=dr&&(K.ArrowUp||K.ArrowDown||K.ArrowLeft||K.ArrowRight),my=!dr?0:ar?(K.KeyW?1:0)-(K.KeyS?1:0):I.my,mx=!dr?0:clamp(I.mx,-1,1),nose=!dr?0:clamp(((I.handbrake||I.jump)?1:0)-(I.crouch?1:0)+(ar?(K.ArrowUp?1:0)-(K.ArrowDown?1:0):0),-1,1);
    if(dr)a.late+=dt;const sound=!v.wreck&&!v.flood,run=sound&&(dr?a.late>1.25:v.aloft)&&(s.gas||v.hp>45)?1:0;
    if(s.gas)this.float(v,dt,{dr,my,mx,nose,run,l,w,p,h,q,V});else this.wings(v,dt,{dr,my,mx,nose,run,l,w,p,h,q,V,wh,fs,ls});
    this.wash(v,dt);if(!v.body3)return;c.updateVehicle(dt,undefined,((G.CAR<<16)|(G.STATIC|G.LOW|G.DEBRIS))>>>0,k=>W.phys.map.get(k.handle)?.v!==v);
    const n=b.linvel();if(!a.set)a.set=new V3();a.set.set(n.x,n.y,n.z);v.lv=a.set;v.th=a.thr;v.rpm=a.rpm;v.gear='';v.skid=0;v.sp=V;
    if(dr||v.aloft)v.settled=v.calm=0;else if(!v.settled){v.calm=hypot(n.x,n.y,n.z)<.08?(v.calm||0)+dt:0;if(v.calm>.8){v.settled=1;}}
    this.sweep(v,V,dt);this.people(v,V);if(dr&&v.kind==='jet'&&!v.wreck)this.arms(v,dt);
    if(v.aloft){v.age=(v.age||0)+dt;if(wh&&V<2||V<.6&&h<4||v.wreck&&V<2){v.aloft=0;v.age=0;v.eng?.stop();v.eng=null;}}}
  // What the last step of the world did to it that the air did not: it ran into something
  blow(v,l,V,wh,p,dt){const a=v.A,W=this.W,s=v.fly,o=a.set;if(!o)return;const dx=l.x-o.x,dy=l.y-o.y+(s.gas?0:g0*dt),dz=l.z-o.z,d=hypot(dx,dy,dz),V0=hypot(o.x,o.y,o.z);a.wait=max(0,(a.wait||0)-dt);
    // wheels to the ground after a while in the air
    if(wh&&!a.was&&a.high>.5&&!s.gas){const sink=max(0,-(a.vy||0));W.log.push(['touch',+sink.toFixed(1)]);W.sfxRaw.play('gear_touch',{p:A(p),v:clamp(.4+sink*.2,.4,1.4),rate:v.kind==='airliner'?.8:1});if(V0>12)for(const w of v.wheelPos){if(w[2]<-1)continue;t1.set(w[0],.1,w[2]).applyQuaternion(v.q).add(v.pos);for(let i=0;i<3;i++)W.fx.p(t1,{x:o.x*.3+rnd(.4),y:.6+Math.random(),z:o.z*.3+rnd(.4)},{size:.3,grow:3,life:.9,col:[.75,.75,.76],a:.3,drag:1});}
      W.shake(clamp(sink*.07,.05,.5),v.pos);if(sink>s.hard)return this.crash(v,V0,new V3(o.x,o.y,o.z).normalize());if(sink>s.sink){this.sag(v);this.harm(v,90,p);}}
    a.high=wh?0:(a.high||0)+dt;a.was=wh;a.vy=l.y;if(d<(wh&&V0<10?3.2:1.8)||a.wait>0)return;/* a rut in the grass while it rolls is nothing */a.wait=.12;const at=v.pos.clone().addScaledVector(t1.set(o.x,o.y,o.z).normalize(),s.gas?v.span*.5:v.size[2]*.3);if(!s.gas)at.y+=1.2;
    if(s.gas){W.sfx.impact('fabric',clamp(d*.12,.2,1),{p:at,size:3});W.sfxRaw.play('tent_flap',{p:A(at),v:clamp(d*.2,.3,1)});if(v===W.drive)W.shake(clamp(d*.05),at);return;}
    if(!v.wreck&&d>s.hard*1.15&&V0>s.soft)return this.crash(v,V0,t1.set(o.x,o.y,o.z).normalize().clone());W.sfxRaw.crash(d*1.3,{p:A(at)});W.fx.sparks(at,min(20,d*2.5|0),5);if(v===W.drive){W.shake(clamp(d*.07),at);if(d>6)W.hurt((d-6)*.035,null,'The crash');}this.harm(v,(d-1.2)**1.55*7,at);}
  float(v,dt,{dr,my,mx,nose,run,l,w,p,h,q,V}){const a=v.A,W=this.W,b=v.body3,s=v.fly,go=run,low=h<.5;a.rpm=damp(a.rpm,go?.25+.75*max(abs(my),abs(nose)*.5,abs(mx)*.4):0,1.4,dt);a.thr=a.rpm*go;a.air=low?0:a.air+dt;
    if(v.leaks>0){v.gas=max(0,v.gas-v.leaks*dt*.0011);if(!v.hiss&&v.gas>.02)v.hiss=W.sfxRaw.loop('gas_hiss',{p:A(v.pos),v:.5});v.hiss?.set({p:A(v.pos),v:clamp(v.leaks*.06,.15,1)*(v.gas>.02?1:0)});}
    const live=dr||v.aloft;if(!live&&low){b.setGravityScale(.3,true);b.setLinvel({x:l.x*.96,y:l.y,z:l.z*.96},true);b.setAngvel({x:w.x*.94-q.x*q.w*dt*8,y:w.y*.96,z:w.z*.94-q.z*q.w*dt*8},true);return;}b.setGravityScale(0,true);
    const thin=clamp((.8-v.gas)/.8),roof=clamp((s.roof??240)-p.y,0,14)/14,vy=(nose>0?3.3*roof:nose<0?-3.1:v.aloft?-.45:0)*go*(nose<0?clamp(h/6,.12,1):1)-thin*3*(low?0:1),yaw=atan2(-F.x,-F.z),cy=cos(yaw),sy=sin(yaw),fw=-l.x*sy-l.z*cy,sd=l.x*cy-l.z*sy,to=go*(my>0?my*s.top:my*4.5);
    // slow to get going, slower to stop, and it slides on through a turn
    let ax=clamp((to-fw)*.35,-1.5,1.5)*(my||low?1:.35),as=-sd*(low?1.2:.22);const t=W.t;const gust=low?0:.12;const nx=l.x+(-sy*ax+cy*as+sin(t*.31)*gust)*dt,nz=l.z+(-cy*ax-sy*as+cos(t*.23)*gust)*dt;a.yr=damp(a.yr||0,-mx*go*.36*(low?.3:1),.9,dt);
    const e=this.edge(v,nx,nz,p,0);b.setLinvel({x:e.x,y:l.y+clamp((vy-l.y)*1.1,-1.6,1.6)*dt,z:e.z},true);
    a.p=damp(a.p||0,clamp((l.y)*.045+ax*.05,-.2,.2),.7,dt);a.r=damp(a.r||0,clamp(a.yr*fw*.02,-.12,.12),.8,dt);const want=q2.setFromEuler(e1.set(a.p+sin(t*.55)*.014,yaw,a.r+sin(t*.43+1)*.022,'YXZ')),r=want.multiply(q.clone().invert());if(r.w<0){r.x*=-1;r.y*=-1;r.z*=-1;}
    b.setAngvel({x:w.x+(r.x*3.2-w.x*1.7)*dt,y:w.y+(a.yr-w.y)*min(1,dt*3),z:w.z+(r.z*3.2-w.z*1.7)*dt},true);this.water(v,dt,p);}
  // Near the last hill it turns round by itself; nothing ever reaches the wall behind it
  edge(v,x,z,p,r){const E=this.W.size/2+22-v.span*.5,o=L.set(x,0,z);p=here(p);for(const k of['x','z']){const d=E-abs(p[k]),out=o[k]*sign(p[k]);if(out>0&&d<14)o[k]*=clamp(d/14);if(d<0)o[k]=-sign(p[k])*min(6,-d);}return o;}
  home(v,V,p,turn){p=here(p);const a=v.A,E=this.W.size/2+22-v.span*.5,hs=hypot(D.x,D.z)*V,R=hs*hs/max(1,turn),W=this.W;if(!a.back){for(const k of['x','z']){const o=D[k]*V*sign(p[k]);if(o>1&&E-abs(p[k])<R*clamp(o/hs+.25,.35,1.2)+hs*.7)a.back=1;}if(a.back&&v===W.drive&&W.t-this.said>12){this.said=W.t;W.ui.toast('This is the edge of the map. Turning back',3500);}}
    if(a.back){const d=max(1,hypot(p.x,p.z));if((-D.x*p.x-D.z*p.z)/d>.72*hypot(D.x,D.z)&&E-abs(p.x)>hs*.8&&E-abs(p.z)>hs*.8||hypot(p.x,p.z)<E*.4)a.back=0;else return atan2(p.x,p.z);}return null;}
  wings(v,dt,{dr,my,mx,nose,run,l,w,p,h,q,V,wh,fs,ls}){const a=v.A,W=this.W,b=v.body3,s=v.fly,off=v.off,I=W.in,wn=(off.W0?0:.5)+(off.W1?0:.5),lame=wn<1||off.T||v.wreck,belly=!wh&&h<(v.nogear?1.2:.3)&&abs(l.y)<1.5&&(v.nogear||U.y<.85||V<6);
    // throttle and engine
    if(dr&&!v.wreck){const burn=v.kind==='jet'&&I.sprint&&run;if(burn)a.thr=1;else a.thr=clamp(a.thr+my*dt*(my>0?.6:.85));a.on=burn;}else if(v.aloft){a.on=0;a.thr=damp(a.thr,.45,.2,dt);}else{a.thr=0;a.on=0;}
    const weak=v.hp<150?.55+.45*v.hp/150:1,goal=run?(.2+.8*a.thr)*(v.hp<110&&sin(W.t*9)*sin(W.t*2.3)>.55?.6:1):0;a.rpm+=clamp(goal-a.rpm,-s.spool*.5*dt,s.spool*.5*dt);a.burn=damp(a.burn,a.on&&a.rpm>.7?1:0,4,dt);const pw=clamp((a.rpm-.2)/.8)*weak,brk=dr&&my<0&&a.thr<.02;
    const gnd=wh>0||belly;a.air=gnd?0:a.air+dt;a.n=1;let nx=l.x,ny=l.y,nz=l.z;
    // the air: which way it comes from, and what lift it gives
    if(V>.5)D.set(l.x/V,l.y/V,l.z/V);else D.copy(F);const yv=atan2(-D.x,-D.z),gam=asin(clamp(D.y,-1,1)),k2=(V/s.vs)**2,av=g0*k2*wn,am=min(s.load*g0,av);
    const al=atan2(-(l.x*U.x+l.y*U.y+l.z*U.z),max(.5,fs)),cl=abs(al)<s.as?al/s.as:sign(al)*max(.35,1-(abs(al)-s.as)*2.4),lift=clamp(av*cl,-am,am);
    if(V>4){N.copy(U).addScaledVector(D,-U.dot(D)).normalize();R.crossVectors(D,UP);if(R.lengthSq()<.02)R.copy(S);R.y=0;R.normalize();const side=N.dot(R),n=lift/g0;a.n=n;let x=N.x*lift,y=N.y*lift,z=N.z*lift;const more=side*lift*(s.wide-1)*(gnd?0:1);x+=R.x*more;z+=R.z*more;
      const slip=-ls*(gnd?.3:1.7)*(off.T?.1:1)*clamp(V/s.vs);x+=S.x*slip;y+=S.y*slip;z+=S.z*slip;const drag=s.acc*(V/s.vm)**2*(1+(off.W0?1:0)+(brk&&!gnd?1.6:0)+(v.nogear?0:s.fold?.5*(1-a.fold):0))+s.drag*n*n/max(.15,k2)+(abs(al)>s.as?6*(abs(al)-s.as):0)*k2;x-=D.x*drag;y-=D.y*drag;z-=D.z*drag;nx+=x*dt;ny+=y*dt;nz+=z*dt;}
    const push=(s.acc*pw+(s.burn||0)*a.burn)*dt*(off.W0&&off.W1?.4:1);nx+=F.x*push;ny+=F.y*push;nz+=F.z*push;
    // where it should go
    const yb=atan2(-F.x,-F.z);if(dr&&nose){this.ap=clamp(this.ap+nose*dt*.75,-1.1,1.1);a.auto=0;}let ay=dr?this.ay:a.ay??(a.ay=yv),ap=dr?this.ap:-.05;if(dr)a.ay=yv;
    if(gnd){this.roll(v,dt,{b,w,mx,nose,brk,my,dr,fs:nx*F.x+ny*F.y+nz*F.z,ls:nx*S.x+ny*S.y+nz*S.z,V,ay,ap,yb,wh,belly,nx,ny,nz,p});this.water(v,dt,p);return;}
    if(a.auto&&dr){if(h>45)this.ap=damp(this.ap,0,.5,dt);if(abs(this.ap)<.012||h<2&&V<s.vs)a.auto=0;}
    const wl=lame?.3:1,room=clamp((h+1)/(v.span*.55),.12,1),lim=min(s.bank*room,Math.acos(clamp(1/max(1.03,min(s.load,k2*.92)),0,1))),most=g0*tan(lim)*s.wide*max(.2,min(1,k2)),back=this.home(v,V,p,most);if(back!==null){ay=back;if(dr)this.ay=wrap(this.ay+clamp(wrap(back-this.ay),-1.6*dt,1.6*dt));}
    let aR;a.x=damp(a.x,back===null?mx:0,5,dt);if(back===null&&abs(a.x)>.04){aR=a.x*most;if(dr){this.ay=yv-a.x*.3;}}else aR=clamp(-V*1.5*wrap(ay-yv),-most,most);
    // left alone and slow it lets the nose down in time; only who pulls up stalls it
    const slow=V/s.vs;if(ap<.16)ap=min(ap,lerp(-.16,.3,clamp((slow-1.1)/.4)));ap=min(ap,((s.roof??330)-p.y)*.012);if(h<26&&!a.stall&&ap<gam+.05&&ap>-.5&&V>s.vs*.95&&!lame){const c=(1.1+max(0,h-.4)*.42)/V;ap=max(ap,-asin(min(.9,c)));}
    // while it turns back by itself it also climbs over the hills out there
    if(back!==null&&!lame&&V>s.vs)for(const t of[1,2.4,4]){const g=W.ter.h(p.x+l.x*t,p.z+l.z*t)+9+v.span*.3;ap=max(ap,min(.24,(g-p.y)/(V*t)));}
    if(a.stall){ap=-.42;if(slow>1.32||h<4){a.stall=0;if(dr)this.ap=min(this.ap,.08);}}
    let aV=g0*cos(gam)+clamp(V*2.1*(ap-gam),-1.1*g0,(s.load-1)*g0);const need=hypot(aR/s.wide,aV);if(need>am){const k=am/max(.01,need);if(slow<1.35&&need>av*1.03&&!a.stall){a.ht+=dt;if(a.ht>.35&&h>4&&!lame){a.stall=1;a.ht=0;a.side=Math.random()<.5?-1:1;W.log.push(['stall',v.kind]);}}aR*=k;aV*=k;}else a.ht=max(0,a.ht-dt);
    a.warn=!v.wreck&&dr&&h>2&&(a.stall||slow<1.13&&al>s.as*.62);if(a.warn&&W.t>(a.horn||0)){a.horn=W.t+.85;W.sfxRaw.play('stall_horn',{v:W.camMode?.9:.6});}
    const ph=a.stall?a.side*.35:atan2(aR/s.wide,max(aV,.3*g0));R.crossVectors(D,UP);if(R.lengthSq()<.004)R.copy(S);R.normalize();N.crossVectors(R,D).normalize();const ub=t1.copy(N).multiplyScalar(cos(ph)).addScaledVector(R,sin(ph)),lm=aV*cos(ph)+aR/s.wide*sin(ph),at=clamp(lm/max(.5,av)*s.as,-s.as*.7,s.as*1.02);
    const f2=t2.copy(D).multiplyScalar(cos(at)).addScaledVector(ub,sin(at)),u2=t3.copy(ub).multiplyScalar(cos(at)).addScaledVector(D,-sin(at)),r2=W3.crossVectors(f2,u2);m1.makeBasis(r2,u2,f2.negate());const e=q2.setFromRotationMatrix(m1).multiply(q.clone().invert());if(e.w<0){e.x*=-1;e.y*=-1;e.z*=-1;}
    const kk=v.kind==='airliner'?3.2:5,au=clamp(k2*.9,.08,1);let ex=e.x*2*kk,ey=e.y*2*kk,ez=e.z*2*kk;const rl=clamp(ex*F.x+ey*F.y+ez*F.z,-s.roll,s.roll)*au,rx=ex*F.x+ey*F.y+ez*F.z;ex-=F.x*rx;ey-=F.y*rx;ez-=F.z*rx;const ln=hypot(ex,ey,ez),kp=ln>s.pitch?s.pitch/ln:1;ex=ex*kp*au+F.x*rl;ey=ey*kp*au+F.y*rl-(V>6?aR/V:0)*.9;ez=ez*kp*au+F.z*rl;
    if(lame){ // a wing gone: over that side it goes. The tail gone: end over end. Burning without anybody: it only falls
      const o=off.W0&&!off.W1?-1:off.W1&&!off.W0?1:0,k=off.T?1.6*sin(W.t*1.3):0;ex=ex*wl+F.x*o*2.4+S.x*(k-.25);ey=ey*wl+F.y*o*2.4+S.y*k;ez=ez*wl+F.z*o*2.4+S.z*(k-.25);}
    const j=v.kind==='airliner'?.12:.2;b.setAngvel({x:lerp(w.x,ex,j),y:lerp(w.y,ey,j),z:lerp(w.z,ez,j)},true);const g=this.edge(v,nx,nz,p,1);b.setLinvel({x:g.x,y:ny,z:g.z},true);if(p.y<W.ter.h(p.x,p.z)-1)this.crash(v,V,D.clone());this.water(v,dt,p);
    if(a.n>s.load*.62&&V>s.vm*.7&&(a.vt=(a.vt||0)-dt)<0){a.vt=.05;for(const c of[0,1]){t1.set(...s.ends[c]).applyQuaternion(q).add(t2.set(p.x,p.y,p.z));W.fx.p(t1,{x:0,y:0,z:0},{size:.12,grow:1.6,life:.8,col:[.95,.96,.98],a:.16});}}}
  // On its wheels, or on its belly
  roll(v,dt,{b,w,mx,nose,brk,my,dr,fs,ls,V,ay,ap,yb,wh,belly,nx,ny,nz,p}){const a=v.A,W=this.W,s=v.fly,still=!dr&&!v.aloft,m=wh?1:.7,stop=brk||still;a.stall=0;a.warn=0;let to=null;if(wh){if(stop)to=0;if(brk&&abs(fs)<.6&&my<0)a.rev=(a.rev||0)+dt;else if(!brk)a.rev=0;if(a.rev>.35)to=-2.4;}
    const sl=F.y*g0*dt,df=to!==null?clamp(to-fs,-5.2*dt,5.2*dt)+(abs(fs)<3?sl:0):-clamp(fs,-1,1)*(wh?.28:3.4)*dt,dl=clamp(-ls,-10*dt,10*dt)*m+S.y*g0*dt*clamp(1-V/20);
    const x=nx+F.x*df+S.x*dl,z=nz+F.z*df+S.z*dl,y=ny+F.y*df+S.y*dl,g=this.edge(v,x,z,p,0);b.setLinvel({x:g.x,y,z:g.z},true);
    if(dr&&mx)this.ay=yb-mx*.05;const rt=min(.85,11/(V+4)),wy=w.x*U.x+w.y*U.y+w.z*U.z,want=(mx?-mx*rt:dr?clamp(wrap(ay-yb)*1.5,-rt,rt):0)*clamp(fs/3,-1,1)*(wh?1:.3),dw=(a.gy=clamp(want,(a.gy||0)-3*dt,(a.gy||0)+3*dt))-wy;let wx=w.x*.985+U.x*dw,wyy=w.y*.99+U.y*dw,wz=w.z*.985+U.z*dw;
    // fast enough: the nose comes up, and full throttle takes it off without being asked
    if(wh&&dr&&!v.wreck&&V>s.up*.92&&fs>0){if(a.thr>.65&&this.ap<.1&&this.ap>-.2&&nose>=0){this.ap=min(.11,max(0,this.ap)+dt*.3);a.auto=1;}const th=asin(clamp(F.y,-1,1)),goal=ap>.02||nose>0?clamp(s.as/max(.3,(V/s.vs)**2)*1.12,.04,.2):0;if(goal>th){const c=wx*S.x+wyy*S.y+wz*S.z,k=clamp((goal-th)*3,-.45,.45)-c;wx+=S.x*k;wyy+=S.y*k;wz+=S.z*k;}}
    b.setAngvel({x:wx,y:wyy,z:wz},true);
    if(!wh&&V>2){a.scr=(a.scr||0)-dt;if(a.scr<0){a.scr=.16;t1.set(rnd(.4),.6,rnd(2)).applyQuaternion(v.q).add(v.pos);t1.y=W.ter.h(t1.x,t1.z)+.05;W.sfxRaw.play('scrape_metal',{p:A(t1),v:clamp(V*.06,.3,1.5),rate:v.kind==='airliner'?.6:.85});W.fx.sparks(t1,6,4);W.fx.dust(t1,2,.7,[.5,.44,.36],1);this.harm(v,V*.12,null);}}}
  water(v,dt,p){const W=this.W,b=v.body3,d=W.wet(p.x,p.y+(v.fly.gas?.6:.7),p.z);if(d>.05){const l=b.linvel(),V=hypot(l.x,l.y,l.z);if(!v.inw){v.inw=1;if(V>3)W.splash(new V3(p.x,p.y+d+.7,p.z),clamp(V*.06,.4,1));if(V>v.fly.vs*1.5&&!v.fly.gas)return this.crash(v,V,D.clone());if(!v.fly.gas&&V>12)this.harm(v,(V-10)*5,null);}
      const k=clamp(d/1.4);b.setLinvel({x:l.x*(1-1.6*k*dt),y:l.y*(1-2.4*k*dt)+(g0*k*(v.fly.gas?.3:1.02))*dt,z:l.z*(1-1.6*k*dt)},true);if(d>.8&&!v.fly.gas&&!v.flood){v.flood=1;if(v===W.drive){W.ui.toast('The engine is flooded');v.eng?.stop();v.eng=null;}v.on=false;}}else v.inw=0;}
  // Dust and grass that the wind of the propeller or the jet stirs up
  wash(v,dt){const a=v.A,W=this.W,h=a.h;if(a.rpm<.3||h>5||v.fly.gas||(a.dT=(a.dT||0)-dt)>0)return;a.dT=.09;t1.set(rnd(1),.25,v.size[2]*.5+1+Math.random()*2).applyQuaternion(v.q).add(v.pos);const g=W.ter.surface(t1.x,t1.z,W.snow),hd=g==='asphalt'||g==='concrete';t1.y=W.ter.h(t1.x,t1.z)+.2;W.fx.p(t1,{x:-F.x*7+rnd(2),y:.8,z:-F.z*7+rnd(2)},{size:.5,grow:2.6,life:1.1,col:W.snow>.4?[.85,.87,.9]:[.55,.49,.4],a:(hd?.04:.13)*a.rpm,drag:1.5});}

  // ---- running into things
  // Looks a step ahead along the way of the whole shape: light things are swept aside, a wing that meets a wall or a trunk is torn off, the body goes in
  sweep(v,V,dt){const W=this.W,s=v.fly;if(V<4||!v.body3)return;const p=v.body3.translation(),l=v.body3.linvel(),q=q1.copy(v.body3.rotation()),k=dt*1.6,ox=p.x+l.x*k,oy=p.y+l.y*k,oz=p.z+l.z*k,reach=hypot(v.span,v.size[2])*.5+1,fast=V>s.soft,dir=new V3(l.x/V,l.y/V,l.z/V),hits=[],off=v.off,inv=q.clone().invert(),M=m1.makeRotationFromQuaternion(inv).elements,top=v.fly.gas?3:v.size[1];
    const test=(x,y,z,r)=>{for(const b of s.box)if(!off[b[0]]&&abs(x-b[1])<b[4]+r&&abs(y-b[2])<b[5]+r&&abs(z-b[3])<b[6]+r)return b[0];return null;},loc=(x,y,z,o)=>{x-=ox;y-=oy;z-=oz;o[0]=M[0]*x+M[4]*y+M[8]*z;o[1]=M[1]*x+M[5]*y+M[9]*z;o[2]=M[2]*x+M[6]*y+M[10]*z;return o;},o=LOC;
    for(const B of W.buildings){const d=hypot(B.x-ox,B.z-oz);if(d>B.r+reach||!B.G||oy-9>B.y+(B.box?.[1]||20)+3)continue;const b=B.G.bb;for(let i=0;i<B.n;i++){if(B.isDead(i))continue;const j=i*6,cx=(b[j]+b[j+3])/2,cy=(b[j+1]+b[j+4])/2,cz=(b[j+2]+b[j+5])/2;loc(B.x+cx*B.c+cz*B.s,B.y+cy,B.z-cx*B.s+cz*B.c,o);if(abs(o[2])>reach||abs(o[0])>reach)continue;const n=test(o[0],o[1],o[2],min(.65,max(b[j+3]-b[j],b[j+4]-b[j+1],b[j+5]-b[j+2])*.4));if(n&&hits.length<70){const e=B.ent(i);if(!e.dead&&!e.wq)hits.push([n,e]);}}}
    let body=0,light=0,m=0,w=[0,0,0],done=0,first=null;for(const[n,e]of hits){const u=e.p.sup,heavy=u==='wall'||u==='floor'||u==='roof'||u==='found'||e.hp>=70&&!e.p.g;if(heavy&&!fast)continue;if(u==='found'){if(n==='B'&&!e.low)body+=120;continue;}if(e.low&&!heavy&&e.wp.y<p.y+.4)continue;
      if(done<26){W.des.soon(e,e.wp,dir,clamp(V*.09,.5,3),done>5);done++;first||=e;}if(!heavy)light+=min(20,e.hp);else if(n==='B')body+=min(80,e.hp);else w[n==='T'?2:+n[1]]+=min(80,e.hp);if(heavy)m++;}
    // trunks
    const trees=[],cx=ox>>4,cz=oz>>4,rc=Math.ceil(reach/16);if(oy-W.ter.h(ox,oz)<16)for(let a=-rc;a<=rc;a++)for(let c=-rc;c<=rc;c++)for(const t of W.solidGrid.get((cx+a)+','+(cz+c))||[]){if(hypot(t.x-ox,t.z-oz)>reach)continue;const r=t.sz[0]*.5;for(let y=.6;y<=t.sz[1];y+=1){loc(t.x,t.y+y,t.z,o);const n=test(o[0],o[1],o[2],r);if(n){trees.push([n,t]);break;}}}
    for(const[n,t]of trees){if(!fast)break;const e=this.trunk(t);if(t.tree===undefined){if(n==='B'&&V>s.soft*1.4)body+=160;continue;}if(v.kind==='airliner'||v.wreck){W.army.fell(e,dir,V*.4);if(n==='B')body+=60;else w[n==='T'?2:+n[1]]+=55;}else if(n==='B')body+=240;else{w[n==='T'?2:+n[1]]+=130;W.fx.splinters(new V3(t.x,t.y+2,t.z),12,[.45,.33,.2],.5,5,dir);W.fx.chips(new V3(t.x,t.y+3,t.z),16,[.2,.3,.12],.06,4,dir);W.sfxRaw.crash(V*.6,{p:[t.x,t.y+2,t.z],mat:'tree'});}}
    // the cacti of Dry Wash go over; its rocks do not
    if(W.desert&&oy-W.ter.h(ox,oz)<8)for(const t of W.desert.things)if(!t.down&&t.n!=='rock'&&hypot(t.x-ox,t.z-oz)<reach){loc(t.x,t.y+min(1.2,t.h*.6),t.z,o);if(test(o[0],o[1],o[2],t.r+.2)){W.desert.topple(t,{x:dir.x,z:dir.z});light+=t.n==='bush'?1:18;}}
    // a house that is still only a picture stands in the way all the same
    if(!v.wreck&&fast)for(const x of W.stream.lots){if(x.off||x.gone||x.B?.ready||abs(x.x-ox)>x.r+4||abs(x.z-oz)>x.r+4||oy+1>x.y+x.h*.8)continue;const e=x.l.e,c=cos(x.yaw),a=sin(x.yaw),dx=ox-x.x,dz=oz-x.z,X=dx*c-dz*a,Z=dx*a+dz*c;if(e&&X>e.x0&&X<e.x1&&Z>e.z0&&Z<e.z1){body+=600;break;}}
    if(!body&&!light&&!w[0]&&!w[1]&&!w[2])return;const at=first?first.wp.clone():v.pos.clone();if(W.t-(v.lc||0)>.22){v.lc=W.t;W.sfxRaw.crash(m?V*.5:'s',{p:A(at),mat:m?first?.p.snd:null});if(m){W.fx.dust(at,10,1.8,[.56,.52,.46],1+V*.06);W.fx.splinters(at,10,[.42,.3,.18],1.4,3+V*.15,dir);W.shake(clamp(V*.02),at);}}
    const slow=clamp(1-(body*.0011+(w[0]+w[1])*.0006+light*.0004)/sqrt(v.armor),.55,1);v.body3.setLinvel({x:l.x*slow,y:l.y,z:l.z*slow},true);if(v.A.set)v.A.set.set(l.x*slow,l.y,l.z*slow);if(v.fly.gas)return;
    for(const i of[0,1,2])if(w[i]&&V>s.soft){v.wing[i]+=w[i]*clamp(V/30,.5,1.6);if(v.wing[i]>s.wing)this.snap(v,['W0','W1','T'][i],dir,V);}if(v.wreck){if(v.wreck!==2&&body>90&&V>s.soft*1.3)this.crash(v,V,dir);return;}const dmg=(body*(V/26)**1.4*2.2+light*.35)/v.armor;if(dmg>.5)this.harm(v,dmg,at,dir);if(v.hp<=0&&body)this.crash(v,V,dir);}
  trunk(t){for(const cs of this.W.tcols.values())for(const c of cs){const e=this.W.phys.map.get(c.handle);if(e?.src===t)return e;}return{t:'tree',src:t,k:'tree',snd:'wood',wp:new V3(t.x,t.y+1,t.z)};}
  // Who stands in its way, and who walks into a turning propeller
  // Somebody whom the size spell made as tall as a house stands in the way: that ends the flight, and hurts
  giant(v,V,q){const s=v.fly,B=q.big,dy=v.pos.y+1.5-q.y,dx=q.x-v.pos.x,dz=q.z-v.pos.z,l=hypot(dx,dz);if(dy<-1||dy>1.85*B||l>.24*B+min(v.span,14)*.3+1.5)return;const o=v.lv||ZERO;if(o.x*dx+o.z*dz<=0)return;q.airT=this.W.t+1.2;const at=v.pos.clone(),n=new V3(o.x,.2,o.z).normalize();this.W.log.push(['hit giant',v.kind]);this.W.sfxRaw.play('body_fall',{p:A(at),v:1.4,rate:.6});q.hurt(clamp(V*4*sqrt(s.mass/1100),20,2000),at,n,undefined,{force:6});if(s.gas)return void v.body3.setLinvel({x:-o.x*.5,y:o.y,z:-o.z*.5},true);if(V>s.soft)this.crash(v,V,n);}
  people(v,V){const W=this.W,a=v.A,spin=v.props.length&&a.rpm>.12,hot=V>3.5;if(!hot&&!spin||a.h>24)return;const tall=a.h>9;const inv=q2.copy(v.q).invert(),R0=v.span*.5+3,p=v.pos,s=v.fly,hit=(x,y,z)=>{const dx=x-p.x,dz=z-p.z;if(abs(dx)>max(R0,v.size[2]*.5+2)||abs(dz)>max(R0,v.size[2]*.5+2))return 0;for(const u of[.3,1,1.65]){t1.set(dx,y+u-p.y,dz).applyQuaternion(inv);if(spin)for(const o of v.props)if(abs(t1.z-o.p[2])<.38&&hypot(t1.x-o.p[0],t1.y-o.p[1])<o.r+.12)return 2;if(hot)for(const b of s.box)if(!v.off[b[0]]&&abs(t1.x-b[1])<b[4]+.2&&abs(t1.y-b[2])<b[5]+.05&&abs(t1.z-b[3])<b[6]+.2)return 1;}return 0;};
    const l=v.lv||ZERO,d=t2.set(l.x,1,l.z);for(const q of W.people?.list||[]){if(q.gone||q.dead||q.me||(q.airT||0)>W.t)continue;if(q.big>3){if(hot)this.giant(v,V,q);if(!v.body3)return;continue;}if(tall)continue;const k=hit(q.x,q.y,q.z);if(!k)continue;q.airT=W.t+.6;const at=new V3(q.x,q.y+1.1,q.z),n=d.clone().normalize();if(k===2)n.set(rnd(1),.4,rnd(1)).normalize();W.sfxRaw.play('body_fall',{p:A(at),v:1});q.hurt(k===2?240:clamp(V*V*.45,10,300),at,n,undefined,{force:k===2?5:clamp(V*.5,2,14)});W.log.push(['hit person',v.kind]);}
    const P=W.player;if(!tall&&!W.drive&&!W.creative?.aloft&&W.t>(this.ouch||0)){const k=hit(P.p.x,P.p.y,P.p.z);if(k){this.ouch=W.t+.7;W.hurt(k===2?.8:clamp(V*.035),p,k===2?'A propeller':'A plane');}}}

  // ---- damage
  // Everything that hits it from outside comes through here (W.hurtCar)
  hurt(v,dmg,p,dir){if(v.fly.gas){if(v.gas<=0)return;const n=dmg>60?dmg*.0011:.004;v.gas=max(0,v.gas-n);v.leaks=(v.leaks||0)+(dmg>60?5:1);v.hp=299-(v.gas<.97?8:0);this.W.sfx.impact('fabric',.6,{p:p||v.pos});if(v.gas<.8&&!v.told&&v===this.W.drive){v.told=1;this.W.ui.toast('It is losing gas');}return;}this.harm(v,dmg*.5/v.armor,p,dir);}
  harm(v,d,p,dir){if(v.wreck||!(d>0))return;const was=v.hp,W=this.W;v.hp-=d;const mine=v===W.drive;if(mine&&was>=150&&v.hp<150)W.ui.toast('The engine is hit');if(mine&&was>=45&&v.hp<45&&v.hp>0)W.ui.toast('The engine has stopped',3500);if(v.hp<=0)W.fuel.wreck(v);}
  sag(v){v.nogear=1;v.legs.visible=false;for(let i=0;i<v.wheelPos.length;i++){v.ctl.setWheelRadius(i,.02);v.ctl.setWheelSuspensionRestLength(i,.02);}this.W.sfx.breakSnd('metal',1,{p:v.pos});}
  // A wing or the tail comes off and flies on by itself
  snap(v,n,dir,V){if(v.off[n]||!v.cut[n]||!v.body3)return;const W=this.W;v.off[n]=1;v.body.geometry=v.P.B;for(const k in v.cut)v.cut[k].visible=!v.off[k];const g=v.P[n],c=g.boundingBox.getCenter(new V3()),z=g.boundingBox.getSize(new V3()),at=c.clone().applyQuaternion(v.q).add(v.pos),l=v.body3.linvel();
    // what others bumped into goes with it
    const mine=v.cols.filter(o=>{const t=o.translationWrtParent?.();return t&&(n==='T'?t.z>v.size[2]*.3:(n==='W0'?-t.x:t.x)>1.5);});for(const o of mine){W.phys.map.delete(o.handle);W.phys.w.removeCollider(o,true);v.cols.splice(v.cols.indexOf(o),1);}
    const m=new THREE.Mesh(g,v.burnt?W.fuel.char:v.body.material),o=new THREE.Group();m.position.copy(c).negate();m.castShadow=m.receiveShadow=true;o.add(m);W.scene.add(o);const e={t:'part',snd:'metal',m:'metal'};e.body=W.phys.dynamic(at,v.q,[{k:'box',s:[max(.3,z.x*.92),max(.16,n==='T'?z.y*.6:.3),max(.3,z.z*.7)]}],v.mass*.06,e,{vel:{x:l.x*.6+rnd(2),y:l.y*.5+2+Math.random()*3,z:l.z*.6+rnd(2)},ang:{x:rnd(3),y:rnd(3),z:rnd(3)},ccd:true});this.bits.push({o,e,t:0});if(this.bits.length>9)this.lose(0);
    W.sfxRaw.play('craft_crash',{p:A(at),v:.7,rate:1.2});W.sfx.breakSnd('metal',2,{p:at});W.fx.sparks(at,24,7);W.fx.chips(at,18,[.5,.5,.52],.08,6,dir);W.shake(.5,at);W.log.push(['snap',v.kind,n]);this.harm(v,70,at,dir);}
  lose(i){const b=this.bits.splice(i,1)[0];if(!b)return;this.W.scene.remove(b.o);this.W.phys.kill(b.e);}
  crash(v,V,dir){if(v.wreck===2||!v.body3)return;if(v.fly.gas)return;const W=this.W,mine=v===W.drive,nose=v.pos.clone().addScaledVector(dir,v.size[2]*.32);nose.y=max(nose.y+.8,W.ter.h(nose.x,nose.z)+.4);v.hp=0;W.fuel.wreck(v,1);v.wreck=2;v.aloft=0;W.log.push(['crash',v.kind,V|0]);W.sfxRaw.play('craft_crash',{p:A(nose),v:1.3,rate:{plane:1.1,jet:.95,airliner:.75}[v.kind]});W.fx.sparks(nose,40,9);W.fx.dust(nose,16,2.6,[.5,.45,.38],2);
    if(V>16){for(const n of['W0','W1','T'])if(Math.random()<(n==='T'?.4:.75))this.snap(v,n,dir,V);v.fuse=v.fuse0=.12;const big={plane:1,jet:2,airliner:4}[v.kind];for(let i=1;i<big;i++)W.fuel.later(.16*i,()=>W.fuel.boom('fuel',(v.body3?v.pos:nose).clone().addScaledVector(dir,(i-big*.5)*4),big>3?8.5:6.5,1.35));}else v.fuse=v.fuse0=1.8;
    if(mine)W.hurt(clamp((V-7)*.04,.1,2)*(v.armor>1?v.armor*2:1),null,'The crash');}/* its armour is against shells, not against the ground */
  repair(){while(this.bits.length)this.lose(0);for(const r of this.W.fleet.recs){const v=r.v;if(v?.A){v.A.rounds=600;v.A.load=4;}}}

  // ---- the jet's guns and missiles
  arms(v,dt){const W=this.W,a=v.A,I=W.in;a.gun-=dt;if(a.load<4&&(a.re+=dt)>6){a.re=0;a.load++;W.sfxRaw.play('breech_close',{v:.5});}if(a.rounds<=0&&(a.dry=(a.dry||0)+dt)>7){a.dry=0;a.rounds=600;}
    if(W.held&&a.gun<=0){a.gun=1/18;if(a.rounds>0)this.fire(v);else W.sfxRaw.play('gun_dry'),a.gun=.5;}if(I.aim&&!a.trig&&a.load>0&&W.t>(a.next||0)){a.next=W.t+.45;this.launch(v);}a.trig=I.aim;}
  aimAt(v){const d=t1.set(0,0,-1).applyQuaternion(v.q),o=t2.set(0,1.95,-8).applyQuaternion(v.q).add(v.pos);return{o:o.clone(),d:d.clone()};}
  fire(v){const W=this.W,a=v.A,{o,d}=this.aimAt(v);a.rounds--;const sd=a.rounds%2?.42:-.42;o.addScaledVector(t1.set(1,0,0).applyQuaternion(v.q),sd);d.x+=rnd(.005);d.y+=rnd(.005);d.z+=rnd(.005);d.normalize();W.player.noise=1;if(a.rounds%2)W.sfxRaw.gun('heavy',{});W.flash(o,[1,.78,.45],70,16,.04);W.fx.p(o,{x:v.lv.x+d.x*4,y:v.lv.y,z:v.lv.z+d.z*4},{size:.3,grow:.6,life:.05,col:[1,.72,.35],a:.9,k:1});W.shake(.05);
    const h=W.phys.ray(o,d,600,v.ent),l=h?h.t:600;W.army.sh.push({p:o.clone(),d:d.clone(),v:d.clone().multiplyScalar(560),t:l/560,mg:1});if(h){this.api.strike(h,d,40,1.8);if(h.e?.t==='tree'||h.e?.t==='ground')W.fx.dust(h.p,2,.5,[.5,.44,.36],1.4);}}
  launch(v){const W=this.W,a=v.A,i=4-a.load,m=v.mis[i%4];a.load--;a.re=0;const o=v.group.localToWorld(m.position.clone()),x=new THREE.Mesh(geo('jet','missile'),m.material);x.castShadow=true;x.position.copy(o);x.quaternion.copy(v.q);W.scene.add(x);const d=new V3(0,0,-1).applyQuaternion(v.q);this.mis.push({m:x,p:o,d,by:v,s:max(30,v.vel)+6,t:0,lp:W.sfxRaw.loop('rocket',{p:A(o)})});W.sfxRaw.play('gas_burst',{p:A(o),v:1});W.log.push(['missile']);W.player.noise=1;}
  // It follows the ring in front of the jet for as long as somebody points it
  guide(dt){const W=this.W;for(let i=this.mis.length-1;i>=0;i--){const s=this.mis[i];s.t+=dt;s.s=min(210,s.s+140*dt);if(W.drive===s.by&&s.t>.25&&s.t<6){const g=this.pt;if(g){const w=t1.copy(g).sub(s.p),l=w.length();if(l>8&&w.dot(s.d)>0)s.d.lerp(w.divideScalar(l),1-Math.exp(-3.2*dt)).normalize();}}const L=s.s*dt,h=W.phys.ray(s.p,s.d,L+.3,s.by.ent),gy=W.ter.h(s.p.x+s.d.x*L,s.p.z+s.d.z*L);let end=s.t>7;
      if(h||s.p.y+s.d.y*L<gy){if(h)s.p.copy(h.p);else s.p.y=gy+.2;end=true;}else s.p.addScaledVector(s.d,L);if(end){s.lp.stop(.05);W.scene.remove(s.m);this.mis.splice(i,1);W.army.boom({v:null,r:6.8,pow:2,big:1},s.p.clone(),s.d,h);continue;}
      s.m.position.copy(s.p);s.m.quaternion.setFromUnitVectors(t2.set(0,0,-1),s.d);s.lp.set({p:A(s.p)});for(let k=0;k<2;k++){t2.copy(s.p).addScaledVector(s.d,-1.4-k*L*.5);W.fx.p(t2,{x:rnd(.3),y:.2,z:rnd(.3)},{size:.3,grow:2.6,life:1.9,col:[.86,.86,.86],a:.3});}W.fx.p(t2,{x:0,y:0,z:0},{size:.4,grow:0,life:.05,col:[1,.7,.3],a:.9,k:1});}}
  update(dt){this.guide(dt);const W=this.W;for(let i=this.bits.length-1;i>=0;i--){const b=this.bits[i];b.t+=dt;const t=b.e.body.translation(),r=b.e.body.rotation();b.o.position.set(t.x,t.y,t.z);b.o.quaternion.set(r.x,r.y,r.z,r.w);if(b.t>90||t.y<-60)this.lose(i);}
    // Parked ones of the town are put away while a story or a match is on
    const on=this.free&&!W.flat?.on;if(this.town&&on!==this.shown){this.shown=on;const Fl=W.fleet;for(const r of this.town){const i=Fl.recs.indexOf(r);if(on&&i<0&&r.hid){r.hid=0;Fl.recs.push(r);}else if(!on&&i>=0&&!(r.v&&r.v===W.drive)){r.hid=1;Fl.remove(r);}}}}

  // ---- drawn every frame
  draw(v,dt){const a=v.A,g=v.group,W=this.W;if(!a)return;const live=!v.burnt;a.spin+=dt*(a.rpm*a.rpm*46+a.rpm*8);const wind=!a.rpm&&v.vel>14&&!v.fly.gas?v.vel*.12:0;a.spin+=wind*dt;v.props.forEach((o,i)=>{o.m.rotation.z=(i?-1:1)*a.spin;o.d.visible=live&&a.rpm>.16;o.b.visible=!live||a.rpm<.42;});
    if(v.fly.fold&&live&&!v.nogear){const up=a.h>16&&a.air>1.5&&!v.wreck?1:0;a.fold=clamp(a.fold+(up?dt:-dt)*.8);const k=a.fold,o=v.kind==='jet'?1.35:1.9;v.legs.visible=k<1;v.legs.scale.y=1-k*.92;v.legs.position.y=k*o*.96;}
    // stick and wheel follow what it does
    const w=v.body3?.angvel()||ZERO,q=g.quaternion,tx=t1.set(w.x,w.y,w.z).applyQuaternion(q2.copy(q).invert());a.sx=damp(a.sx||0,clamp(-tx.z*(v.kind==='airliner'?1.1:.55)+(a.air?0:W.drive===v?W.in.mx*.5:0),-1,1),9,dt);a.sy=damp(a.sy||0,clamp(tx.x*.9+(a.n-1)*.12,-1,1),9,dt);if(v.fly.gas){a.sx=damp(a.sx,W.drive===v?W.in.mx:0,3,dt);}
    const sx=a.sx,sy=a.sy;if(v.kind==='jet')v.hold[0]?.rotation.set(sy*.22,0,-sx*.24);else for(const [i,c]of v.hold.entries()){const y=v.fly.gas?0:sy*.05;c.position.z=(i?HOLD[v.kind].Y1:HOLD[v.kind].Y0)[2]+y;c.rotation.z=-sx*v.turnK;if(!i)v.steerM.makeTranslation(c.position.x,c.position.y,c.position.z);}
    if(v.flame){const k=a.burn*(live?1:0)+clamp(a.rpm-.75)*.25;v.flame.visible=k>.02;if(k>.02){const m=v.flame.material.uniforms;m.k.value=k;m.t.value=W.t;v.flame.scale.set(1,1,(1.1+a.burn*2.3)*(1+rnd(.05)));}v.mis.forEach((m,i)=>{m.visible=i>=4-a.load;});}}
  next(n=1){const v=this.W.drive;if(v?.own!=='air')return false;this.mode=(this.mode+n+4)%4;this.D=null;this.W.ui.toast(AIR_VIEWS[this.mode][1],1200);return true;}
  camera(X,dt,al){const W=this.W,v=W.drive;if(v?.own!=='air')return false;const I=W.in,cam=W.cam,g=v.group,m=AIR_VIEWS[this.mode][0],s=v.fly,a=v.A;g.position.lerpVectors(v.pp,v.pos,al);g.quaternion.slerpQuaternions(v.pq,v.q,al);g.updateMatrixWorld();W.camMode=m==='driver';X.turn=-(a.sx||0)*(v.turnK||0);
    if(m==='orbit'){this.orb+=I.lx;this.orp=clamp(this.orp-I.ly,-.35,1.3);}else{this.ay=wrap(this.ay+I.lx);if(s.gas)this.ap=clamp(this.ap+I.ly,-1.2,.9);else{this.ap=clamp(this.ap+I.ly,-1.25,1.25);if(I.ly)a.auto=0;}}I.lx=I.ly=0;const k=W.shakeV*W.shakeV*.02+(a.stall?.006:0)+clamp(a.burn)*.0015,fast=clamp(v.vel/s.vm,0,1.4);let tf=(W.fov||75)+(s.gas?0:fast*8+a.burn*4);
    if(m==='driver'){const p=v.seat;cam.position.set(p[0],p[1],p[2]).applyMatrix4(g.matrixWorld);const d=t1.set(-sin(this.ay)*cos(this.ap),sin(this.ap),-cos(this.ay)*cos(this.ap)).applyQuaternion(q1.copy(g.quaternion).invert());let ly=atan2(-d.x,-d.z),lp=asin(clamp(d.y,-1,1));if(s.gas||a.air<.2){ly=clamp(ly,-2.4,2.4);}else{ly=clamp(ly*.65,-1.5,1.5);lp*=.65;}this.ly=damp(this.ly||0,ly,12,dt);this.lp=damp(this.lp||0,clamp(lp,-1.1,1.1),12,dt);cam.quaternion.copy(g.quaternion).multiply(q2.setFromEuler(e1.set(this.lp+rnd(k),this.ly+rnd(k),0,'YXZ')));}
    else{const far=m==='far',orbit=m==='orbit',L0=v.size[2]*.5,e=s.eye,by=this.now(v);this.cy=this.cy==null?this.ay:this.cy+wrap(this.ay-this.cy)*(1-Math.exp(-11*dt));this.cp=damp(this.cp??this.ap,this.ap,11,dt);const yy=orbit?by+PI*.0+this.orb:this.cy,pp=orbit?-this.orp:s.gas?this.cp-.12:this.cp-.1,cp=cos(pp),d=new V3(sin(yy)*cp,-sin(pp),cos(yy)*cp),o=g.position.clone();o.y+=s.gas?5.5:v.size[1]*.35+e[1]*.6;
      const D0=(L0+e[0])*(far?1.75:orbit?1.1:1)*(1+.12*fast),f=X.free(o,d,D0,v.body3);this.D=this.D==null||f<this.D?f:damp(this.D,f,4,dt);cam.position.copy(o).addScaledVector(d,this.D);cam.position.y=max(cam.position.y,W.ter.h(cam.position.x,cam.position.z)+.6);cam.quaternion.setFromEuler(e1.set(pp+(orbit?0:.04)+rnd(k),yy+rnd(k),0,'YXZ'));}
    if(this.am!==m){this.am=m;X.f=tf;}X.lens(dt,tf,4);cam.updateProjectionMatrix();cam.updateMatrixWorld();this.marks(v,m);return true;}

  // ---- the display: height and throttle beside the speed, where the nose points, what the jet has left
  hud(){const $=this.W.ui?.$,r=$?.hud||this.W.ui?.root;if(!r?.nodeType||!$.dash?.nodeType)return;const d=document.createElement('div');d.className='army air';d.hidden=true;d.innerHTML='<i class="aimp"></i><i class="gunp"></i><b class="warn"></b><div class="shells ready"><p class="sh"><svg viewBox="0 0 14 34"><path d="M7 0C9 4 9.500 7 9.500 11V25L13 30V33H1V30L4.500 25V11C4.500 7 5 4 7 0Z"/></svg><b></b></p><u><s></s></u><p class="mg"><svg viewBox="0 0 14 34"><path d="M7 3C9 6 9.6 9 9.6 13H4.4C4.4 9 5 6 7 3ZM4 14.5H10V31H4Z"/></svg><b></b></p></div>';r.append(d);
    const h=document.createElement('div');h.className='alt';h.innerHTML='<b>0</b><span>ft</span>';$.dash.append(h);const q=x=>d.querySelector(x);this.el={d,dash:$.dash,h:h.firstChild,a:q('.aimp'),g:q('.gunp'),warn:q('.warn'),box:q('.shells'),sh:q('.sh b'),bar:q('s'),mg:q('.mg b')};}
  show(on){const E=this.el;if(!E)return;if(E.d.hidden===!!on)E.d.hidden=!on;E.dash.classList.toggle('flying',!!on);}
  marks(v,m){const E=this.el,W=this.W,a=v.A,s=v.fly;const d=t1.set(0,0,-1).applyQuaternion(v.group.quaternion);if(v.kind==='jet'&&(this.rf=(this.rf||0)+1)%3===0||!this.pt){const o=t2.set(0,1.95,-8).applyQuaternion(v.group.quaternion).add(v.group.position),h=W.phys.ray(o,d,900,v.ent);this.pt=(this.pt||new V3()).copy(o).addScaledVector(d,h?h.t:900);}if(!E)return;
    this.show(1);const set=(e,k,x)=>{if(e['_'+k]!==x){e['_'+k]=x;if(k==='t')e.textContent=x;else if(k==='h')e.style.visibility=x?'hidden':'';else e.style.transform=x;}};const c=t3.copy(v.group.position).addScaledVector(d,500);if(m==='driver')c.copy(W.cam.position).addScaledVector(d,500);c.project(W.cam);const pt=!s.gas&&m!=='orbit'&&!v.wreck;
    set(E.g,'h',!pt||c.z>1||m==='driver'&&v.kind!=='jet');if(pt&&c.z<1)set(E.g,'x',`translate(${(c.x*.5*innerWidth).toFixed(1)}px,${(-c.y*.5*innerHeight).toFixed(1)}px)`);set(E.a,'h',!pt||a.air<.2||m==='driver');if(pt&&m!=='driver'){const o=t3.copy(v.group.position).add(t2.set(-sin(this.ay)*cos(this.ap),sin(this.ap),-cos(this.ay)*cos(this.ap)).multiplyScalar(500)).project(W.cam);set(E.a,'x',`translate(${(o.x*.5*innerWidth).toFixed(1)}px,${(-o.y*.5*innerHeight).toFixed(1)}px)`);}
    set(E.h,'t',String(max(0,Math.round(a.h*3.281/5)*5)));set(E.warn,'t',a.stall?'Stall. Nose down':a.warn?'Too slow':'');const j=v.kind==='jet';if(E.box.hidden===j)E.box.hidden=!j;if(j){set(E.sh,'t',a.load?String(a.load):'Empty');set(E.mg,'t',a.rounds>0?String(a.rounds):'Empty');set(E.bar,'x',`scaleX(${(a.load<4?a.re/6:1).toFixed(2)})`);}}
  // The label at F, for those whose doors are high up
  uses(c){const W=this.W;if(W.drive)return;for(const v of W.cars){if(v.own!=='air'||v.wreck||v.remote||v.kind==='plane'||v.kind==='jet'||hypot(v.pos.x-W.player.p.x,v.pos.z-W.player.p.z)>16)continue;for(const s of[-1,1]){const p=t1.set(s*v.size[0]*.52,v.kind==='airliner'?1.75:1.5,v.door).applyQuaternion(v.q).add(v.pos);c(p,'Fly the '+PLANES[v.kind].toLowerCase(),()=>this.api.enterCar(v),.9);}}}

  // ---- a place to stand. Looks round from x,z for flat free ground as wide as the wings; null when there is none within far metres
  spot(kind,x,z,yaw,far=95,own=null,first=0){const W=this.W,b=box(kind),w=b[3]+.8,l=b[5]+1,lim=W.size/2-6,P=W.player.p,low=kind==='plane'?1.9:kind==='blimp'?.5:1.6,body=kind==='airliner'?2.9:1.4,H=(a,c)=>W.ter.h(a,c);
    const lots=W.stream.lots.filter(o=>!o.off&&!o.gone&&hypot(o.x-x,o.z-z)<far+o.r+w+l),recs=W.fleet.recs.filter(r=>r!==own&&hypot((r.v?.pos||r).x-x,(r.v?.pos||r).z-z)<far+40),R1=hypot(w,l);
    const ok=(cx,cz,y)=>{if(abs(cx)>lim-R1||abs(cz)>lim-R1)return null;const c=cos(y),s=sin(y),h0=H(cx,cz);if(W.wet(cx,h0+.1,cz)>0)return null;const to=(a,b)=>[cx+a*c+b*s,cz-a*s+b*c];
      for(const[a,b]of[[0,-l*.85],[0,l*.5],[-body,l*.1],[body,l*.1],[0,-l*.4]]){const[u,v]=to(a,b);if(abs(H(u,v)-h0)>.22+l*.018)return null;}
      for(const r of recs){const p=r.v?.pos||r,o=box(r.kind),q=o?o[3]*.8+1.5:3.4,dx=p.x-cx,dz=p.z-cz,a=dx*c-dz*s,b=dx*s+dz*c;if(abs(a)<w+q&&abs(b)<l+q)return null;}
      {const dx=P.x-cx,dz=P.z-cz;if(abs(dx*c-dz*s)<w+.6&&abs(dx*s+dz*c)<l+.6)return null;}
      const cells=new Map(),near=(X,Z,r)=>{const dx=X-cx,dz=Z-cz,a=abs(dx*c-dz*s),b=abs(dx*s+dz*c);return a<w+r&&b<l+r;};
      for(let i=(cx-R1-2)>>4;i<=(cx+R1+2)>>4;i++)for(let j=(cz-R1-2)>>4;j<=(cz+R1+2)>>4;j++){for(const t of W.solidGrid.get(i+','+j)||[])if(near(t.x,t.z,t.tree!==undefined?1.2:t.sz[0]*.6))return null;for(const p of W.stream.pg.get(i*4096+j)||[])if(!p.gone&&near(p.x,p.z,min(5,p.sh?.r||1)*.7))return null;}
      for(const o of lots){const e=o.l.e,q=max(abs(e.x0),abs(e.x1),abs(e.z0),abs(e.z1));if(hypot(o.x-cx,o.z-cz)>R1+q*1.5)continue;const c2=cos(o.yaw),s2=sin(o.yaw);for(let a=-w;a<=w+.01;a+=w/6)for(let b=-l;b<=l+.01;b+=l/7){const[u,v]=to(a,b),dx=u-o.x,dz=v-o.z,X=dx*c2-dz*s2,Z=dx*s2+dz*c2;if(X>e.x0-.6&&X<e.x1+.6&&Z>e.z0-.6&&Z<e.z1+.6)return null;}}
      for(let a=-w;a<=w+.01;a+=w/5)for(let b=-l;b<=l+.01;b+=l/6){const[u,v]=to(a,b),y2=H(u,v);if(y2>h0+(abs(a)>body?low-.4:.5)||W.wet(u,y2+.05,v)>.1)return null;}
      let hit=0;W.phys.obb({x:cx,y:h0+b[4]*.5+.6,z:cz},q2.setFromAxisAngle(UP,y),[w,b[4]*.5,l],e=>{if(e.t!=='ground'&&e.t!=='player'&&!e.low&&e.t!=='debris')hit=1;});return hit?null:{x:cx,y:h0,z:cz,yaw:y};};
    for(let d=0;d<=far;d+=d<20?2.5:4)for(let i=0,n=d?max(6,min(20,d*.6|0)):1;i<n;i++){const u=yaw+(i%2?-1:1)*Math.ceil(i/2)*2*PI/n,cx=x-sin(u)*d,cz=z-cos(u)*d;for(const t of first?[yaw,yaw+PI/2,yaw+PI/4,yaw-PI/4]:[yaw+PI/2,yaw,yaw+PI/4,yaw-PI/4]){const r=ok(cx,cz,t);if(r)return{...r,d};}}return null;}
  // From the toolbox: beside the player where there is room, otherwise a word about it
  put(kind,color,add){const W=this.W,P=W.player,b=box(kind),r=b[5]+3,s=this.spot(kind,P.p.x-sin(P.yaw)*r,P.p.z-cos(P.yaw)*r,P.yaw);if(!s){W.ui.toast(`No room for the ${PLANES[kind].toLowerCase()} here. Try an open field or a wide road`,4200);return null;}const v=add(kind,color,s.x,s.z,s.yaw,s.y+.15),d=hypot(s.x-P.p.x,s.z-P.p.z);if(d>b[5]+16){const a=wrap(atan2(-(s.x-P.p.x),-(s.z-P.p.z))-P.yaw),w=abs(a)<.6?'ahead':abs(a)>2.4?'behind you':a>0?'to your left':'to your right';W.ui.toast(`It stands ${Math.round(d*3.281/10)*10} ft ${w}, where there is room`,4200);}return v;}
}
const LOC=[0,0,0],AT={x:0,y:0,z:0};
// a place counted from the middle of the world it lies in: the town, or the flat world far east of it
const here=p=>{AT.x=p.x>FAR?p.x-MID:p.x;AT.y=p.y;AT.z=p.z;return AT;};
