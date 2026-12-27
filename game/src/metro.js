// The metro under Harrow: a ring with four stations and two trains that go one way round on a timetable. railcar.js has the cars, metroplace.js
// what stations and tunnels are built of.
//   W.metro = new Metro(W, scene, {teleport, fade, light, dl, post, cam})   .below: the player is down there   .free: open (free play only)
//   .stations [{i,name,x,z,yaw,stairs}]   .entr: the entrances in the street   .trains   .waiting[i]: places on platform i [{x,y,z,yaw}]
//   .go(e,down)   through entrance e with a short dark, down or up      .home(): in the street at the entrance one belongs to (saving, waking up)
//   .plan(t): the timetable: how far, how fast, doors      .due(i): seconds until the next trains are at station i
// It has a space of its own, the city's x and z moved 3000 m east and 45 m down (OX, Y). Terrain asks deep() there how high the floor is, the way it asks
// the flat world, which begins at 3900. Above ground nothing of it is drawn and nothing moves but a clock: trains are where the timetable says.
import * as THREE from 'three';
import {Track,Train} from './railcar.js';
import {RAPIER,G} from './physics.js';
import {U} from './shaders.js';
import {SPEC} from './maps/index.js';
import {has,DOWN} from './hulls.js';
import {Bag,stationParts,tunnelPiece,placeMat,ROWS,NAMES,HUES,LINE,LINEC,PL,BED,HALF,BOX,EDGE,WALL,FAR_W,HALL,FLIGHT,STEPS,RISE} from './metroplace.js';
const V3=THREE.Vector3,{hypot,sin,cos,PI,min,max,abs,floor,ceil,sqrt,round,random}=Math,A=new V3(),B=new V3(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),ONE=new V3(1,1,1),cl=(v,a=0,b=1)=>min(b,max(a,v)),damp=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const OX=3000,Y=-45;
// Where the stations lie under the city, and which way the trains go through them. hz: where the hall opens on the platform; way: which sign hangs over the stairs
const PLACES=[{x:80,z:37,yaw:0,hz:3.1,ways:[0,1]},{x:-45,z:-236,yaw:PI/2,hz:-9.3,ways:[2]},{x:-115,z:0,yaw:PI,hz:3.1,ways:[3]},{x:-45,z:232,yaw:-PI/2,hz:9.3,ways:[4]}];
const RAD=35,X0=-115,X1=80,Z0=-236,Z1=232,TOP=17,BEND=10.5,ACC=1.05,BRK=1,STAY=20.6,EASE=1.6,SWING=1,DOORZ=.4,CARS=3;
const MAT={tile:{t:'metro',m:'tile_white',snd:'ceramic'},concrete:{t:'metro',m:'concrete',snd:'concrete'},metal:{t:'metro',m:'metal_painted',snd:'metal'},wood:{t:'metro',m:'wood_grain',snd:'wood'}};

export class Metro{
  constructor(W,scene,api){Object.assign(this,{W,scene,api,clock:0,on:false,lp:{},folk:[],k:1,cool:0,shut:false,spun:[0,0,0,0],spin:-1});
    // the line, starting at Park Square
    const p=[],arc=(cx,cz,a)=>{for(let i=0;i<=40;i++){const w=a+i/40*PI/2;p.push([OX+cx+RAD*cos(w),Y,cz-RAD*sin(w)]);}};p.push([OX+X1,Y,37]);arc(X1-RAD,Z0+RAD,0);arc(X0+RAD,Z0+RAD,PI/2);arc(X0+RAD,Z1-RAD,PI);arc(X1-RAD,Z1-RAD,PI*1.5);this.track=new Track(p);
    const own=(W.scenery?.recs||[]).filter(r=>r.k==='subway'),st=SPEC.stands.filter(s=>s.k==='subway');this.entr=st.map(s=>{const r=own.find(r=>r.x===s.x&&r.z===s.z);return{x:s.x,z:s.z,yaw:s.yaw,y:r?r.y:W.ter.h(s.x+cos(s.yaw)*3.5,s.z-sin(s.yaw)*3.5),st:s.st};});
    this.stations=PLACES.map((q,i)=>{const e=this.entr.filter(e=>e.st===i),n=e.length||1;return{...q,i,name:NAMES[i],s:this.track.near(OX+q.x,q.z).s,boards:[-13.2,13.2],stairs:Array.from({length:n},(_,k)=>({z:q.hz+(n>1?(k-.5)*4.4:0),w:2.4,way:q.ways[k]??5,e:e[k]})),c:cos(q.yaw),n:sin(q.yaw)};});for(const s of this.stations)for(const f of s.stairs)if(f.e){f.e.s=s;f.e.f=f;}
    this.waiting=this.stations.map(s=>[[-3.1,-19.5],[-4.2,-6.8],[-2.9,1.2],[-4.9,14.2],[-3.0,21.6]].map(([x,z])=>{this.at(s,x,PL,z,A);return{x:A.x,y:A.y,z:A.z,yaw:s.yaw-PI/2};}));
    // pieces of tunnel between the halls, and the rails through the halls
    this.pieces=[];this.segs=[];for(let i=0;i<4;i++){const a=this.stations[i],b=this.stations[(i+1)%4],s0=a.s+BOX,s1=(b.s<a.s?b.s+this.track.len:b.s)-BOX,n=ceil((s1-s0)/46),m=ceil((s1-s0)/6),L=(s1-s0)/m;this.pieces.push({s0:a.s-BOX,s1:a.s+BOX,inside:1});for(let k=0;k<n;k++)this.pieces.push({s0:s0+(s1-s0)*k/n,s1:s0+(s1-s0)*(k+1)/n});for(let k=0;k<m;k++){const s=s0+(k+.5)*L;this.track.at(s,A);this.segs.push({x:A.x,z:A.z,yaw:this.track.yaw(s),L:L+.25,on:null});}}
    for(const q of this.pieces){this.track.at((q.s0+q.s1)/2,A);q.x=A.x;q.z=A.z;}
    W.ter.deep=(x,z)=>this.deep(x,z);this.table();
    const mat=this.mat=placeMat(ROWS),seed=new Bag();seed.box(-.01,-.01,-.01,.01,.01,.01,104,[0,0,0]);const s=this.seed=new THREE.Mesh(seed.geo(),mat);s.position.set(OX,Y,0);s.visible=false;s.userData.later=1;scene.add(s); // one speck, so that the shader is ready before anybody comes down
    this.tun=placeMat([0,0,0,0]);const s2=new THREE.Mesh(s.geometry,this.tun);s2.position.copy(s.position);s2.visible=false;s2.userData.later=1;scene.add(s2);
    this.trains=[];if(has('metro'))for(const k of[0,1]){const t=new Train(W,scene,this.track,Array.from({length:CARS},(_,i)=>({k:'metro',flip:i===CARS-1})),{far:330});t.k=k;t.group.visible=false;t.shown=1;this.trains.push(t);}
    this.half=(this.trains[0]?.len||50.8)/2;
    this.doors=this.portals();this.arms=this.gates();this.board=this.boards();this.eyes=this.lamps();this.beam=api.light({kind:2,c:'#fff1d6',i:150,r:52,co:cos(.62),ci:cos(.2),on:0});}
  get free(){const W=this.W;return!this.shut&&!W.realm?.on&&!W.flat?.on&&!W.royale?.on&&!W.story?.on&&!W.net?.on;}
  get below(){const p=this.W.player?.p;return!!p&&p.x>2000&&p.x<3500&&!this.W.flat?.on;}

  // ---- places. A station has axes of its own: x across (the platform at -x), z against the way of the trains
  at(s,x,y,z,out=new V3()){return out.set(OX+s.x+x*s.c+z*s.n,Y+y,s.z-x*s.n+z*s.c);}
  loc(s,p,out=A){const x=p.x-OX-s.x,z=p.z-s.z;return out.set(x*s.c-z*s.n,p.y-Y,x*s.n+z*s.c);}
  hallAt(x,z){for(const s of this.stations){const a=x-OX-s.x,b=z-s.z,u=a*s.c-b*s.n,v=a*s.n+b*s.c;if(abs(v)<=BOX&&u>=HALL-FLIGHT-2&&u<=FAR_W+.3)return s;}return null;}
  deep(x,z){const s=this.hallAt(x,z);if(!s)return Y+BED;const a=x-OX-s.x,b=z-s.z,u=a*s.c-b*s.n,v=a*s.n+b*s.c;if(u>EDGE)return Y+BED;if(u>=WALL)return Y+(abs(v)<=HALF?PL:BED);if(u>=HALL)return Y+(abs(v-s.hz)<=4.1?PL:BED);return Y+PL+min(STEPS*RISE,(HALL-u)/FLIGHT*STEPS*RISE)-.05;}
  // how far along the track from the nearest hall, 0 inside
  near(s){let b=1e9;const L=this.track.len;for(const t of this.stations){let d=abs(this.track.wrap(s)-t.s);d=min(d,L-d);b=min(b,max(0,d-BOX));}return b;}
  station(p){let b=null,bd=1e9;for(const s of this.stations){const d=hypot(p.x-OX-s.x,p.z-s.z);if(d<bd){bd=d;b=s;}}this.sd=bd;return b;}

  // ---- the timetable: worked out once, as places at even steps of time
  table(){const T=this.track,len=T.len,ds=.5,n=round(len/ds),d=len/n,L=50.8,v=new Float32Array(n+1),bend=new Uint8Array(n);for(let i=0;i<n;i++){const a=T.yaw(i*d-1.5),b=T.yaw(i*d+1.5);bend[i]=abs(Math.atan2(sin(a-b),cos(a-b)))>.02?1:0;}
    for(let i=0;i<n;i++){v[i]=TOP;for(let k=0;k<L;k+=4)if(bend[((round(i-k/d)%n)+n)%n]){v[i]=BEND;break;}}
    const stop=this.stations.map(s=>round(T.wrap(s.s+L/2)/d)%n);for(const i of stop)v[i]=0;const seq=[];for(let r=0;r<2;r++)for(let i=0;i<n;i++){const j=(i+1)%n;v[j]=min(v[j],sqrt(v[i]*v[i]+2*ACC*d));}for(let r=0;r<2;r++)for(let i=n-1;i>=0;i--){const j=(i+1)%n;v[i]=min(v[i],sqrt(v[j]*v[j]+2*BRK*d));}
    // from stop to stop, beginning at Park Square
    let t=0;const pts=[];this.calls=[];for(let k=0;k<4;k++){const a=stop[k],m=((stop[(k+1)%4]-a)+n)%n;let s=a*d+(k?0:0);const base=pts.length?pts[pts.length-1][1]:a*d;pts.push([t,base]);this.calls.push([t+EASE/2,t+STAY-EASE/2]);t+=STAY;pts.push([t,base]);for(let i=0;i<m;i++){const p=v[(a+i)%n],q=v[(a+i+1)%n];t+=2*d/max(.05,p+q);pts.push([t,base+(i+1)*d]);}}
    this.T=t;const N=this.N=round(t/.05),raw=new Float64Array(N),h=t/N;for(let i=0,j=0;i<N;i++){const u=i*h;while(pts[j+1][0]<u)j++;const a=pts[j],b=pts[j+1];raw[i]=a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]||1);}
    const w=round(EASE/2/h),S=this.S=new Float64Array(N),get=i=>i<0?raw[i+N]-len:i>=N?raw[i-N]+len:raw[i];let sum=0;for(let i=-w;i<=w;i++)sum+=get(i);for(let i=0;i<N;i++){S[i]=sum/(2*w+1);sum+=get(i+w+1)-get(i-w);} /* the mean over a moment: starts and stops come softly, the places stay */this.h=h;
    this.shift=this.half?0:0;}
  phase(k,t=this.clock){const T=this.T,u=(t+k*T/2)%T;return u<0?u+T:u;}
  place(u){const q=u/this.h,i=floor(q)%this.N,f=q-floor(q),a=this.S[i],b=i+1<this.N?this.S[i+1]:this.S[0]+this.track.len;return a+(b-a)*f;}
  // u: seconds into the round. -> {s, i: the station it stands at or null, open 0..1, shutting}
  plan(u,out={}){out.s=this.place(u);out.i=null;out.open=0;out.shutting=false;for(let i=0;i<4;i++){const[a,b]=this.calls[i];if(u>=a-.001&&u<=b+.001){out.i=i;out.left=b-u;const k=cl((u-a-.6)/SWING),c=cl((u-(b-2.4))/SWING);out.open=k*(1-c);out.shutting=c>0;out.t=u-a;}}return out;}
  due(i){const T=this.T,L=[];for(const k of[0,1]){const u=this.phase(k),[a,b]=this.calls[i];let d=a-u;if(d<0)d=u<b-2.4?0:d+T;L.push(d);}return L.sort((a,b)=>a-b);}
  next(u){for(let i=0;i<4;i++)if(this.calls[i][0]>u)return i;return 0;}

  // ---- small things that move
  gates(){const b=new Bag(),ax=[0,-Math.SQRT1_2,Math.SQRT1_2];for(let i=0;i<3;i++){const v=new V3(0,0,1).applyAxisAngle(A.set(...ax),i*2*PI/3);b.rod([0,0,0],[v.x*.66,v.y*.66,v.z*.66],.02,53,[.7,.72,.74]);}b.rod([0,.05,-.05],[0,-.05,.05],.05,104,[.05,.05,.05]);for(let i=0;i<b.L.length;i+=4)b.L[i]=b.L[i+1]=b.L[i+2]=.75;this.axis=new V3(...ax);const m=new THREE.InstancedMesh(b.geo(),this.tun,4);m.frustumCulled=false;m.visible=false;this.scene.add(m);return m;}
  boards(){const c=document.createElement('canvas');c.width=640;c.height=128;this.pen=c.getContext('2d');const t=this.pic=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const P=[],u=[],I=[],x0=-4.86,x1=-2.54,y0=PL+2.355,y1=PL+2.825;for(const z of[-13.2,13.2])for(const d of[-1,1]){const i=P.length/3,a=d>0?x0:x1,b=d>0?x1:x0,q=z+d*.094;P.push(a,y0,q,b,y0,q,b,y1,q,a,y1,q);u.push(0,0,1,0,1,1,0,1);I.push(i,i+1,i+2,i,i+2,i+3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(I);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(1.5,1.5,1.5)}));m.visible=false;this.scene.add(m);return m;}
  write(s){const d=this.due(s.i).map(v=>v<20?'now':ceil(v/60)+' min'),key=s.i+d.join();if(key===this.said)return;this.said=key;const g=this.pen,n=NAMES[(s.i+1)%4];g.fillStyle='#0a0b0b';g.fillRect(0,0,640,128);g.font='700 46px "Courier New",monospace';g.textBaseline='middle';d.forEach((t,i)=>{g.fillStyle='#ffa52a';g.textAlign='left';g.fillText(`${i+1} (${LINE}) ${n}`,18,36+i*58,440);g.textAlign='right';g.fillText(t,622,36+i*58,180);});this.pic.needsUpdate=true;}
  // At the foot of the stairs in the street: a lit way in, with the name of the station, in place of the grille that hangs there while the metro is shut
  portals(){const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');g.fillStyle='#111315';g.fillRect(0,0,512,512);g.textAlign='center';g.textBaseline='middle';NAMES.forEach((n,i)=>{const y=i*112;g.fillStyle='#fff';g.fillRect(0,y+10,512,3);g.font='700 60px "Helvetica Neue",Arial,sans-serif';g.fillText(n,292,y+64,390);g.fillStyle=LINEC;g.beginPath();g.arc(56,y+62,38,0,7);g.fill();g.fillStyle='#fff';g.font='700 54px "Helvetica Neue",Arial,sans-serif';g.fillText(LINE,56,y+65);});
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const mat=this.api.patch(new THREE.MeshStandardMaterial({map:t,roughness:.45}),'plain'),out=[];
    for(const e of this.entr){const i=e.st,U4=[0,1-(i+1)*112/512,1,1-i*112/512],P=[],N=[],V=[],I=[],box=(x0,y0,z0,x1,y1,z1,uv,ub)=>{const f=(a,b,c,d,n,q)=>{const k=P.length/3;P.push(...a,...b,...c,...d);for(let j=0;j<4;j++)N.push(...n);const[u0,v0,u1,v1]=q||[.02,.02,.04,.04];V.push(u0,v0,u1,v0,u1,v1,u0,v1);I.push(k,k+1,k+2,k,k+2,k+3);};f([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],uv);f([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0]);f([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0]);f([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],ub);f([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0]);f([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0]);};
      box(-.88,-2,2.07,-.80,-.56,2.3);box(.80,-2,2.07,.88,-.56,2.3);box(-.80,-.64,2.07,.80,-.56,2.3);box(-.52,-.545,2.13,.52,-.315,2.3,U4);box(-.28,1.99,-2.212,.28,2.112,-2.148,U4,U4); // over the door below, and under SUBWAY on the sign above the stairs
      const q=new THREE.BufferGeometry();for(const[k,a,n]of[['position',P,3],['normal',N,3],['uv',V,2]])q.setAttribute(k,new THREE.Float32BufferAttribute(a,n));q.setIndex(I);const G=new THREE.Group(),m=new THREE.Mesh(q,mat);m.receiveShadow=true;G.add(m);
      // the way in is not there: a pixel works out what of a passage one would see through it
      const w=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.36).rotateY(PI).translate(0,-1.32,2.11),new THREE.ShaderMaterial({uniforms:{uH:{value:new THREE.Color(HUES[i]||'#2f6b4a')},uK:this.lit||={value:1}},vertexShader:'varying vec3 vP;varying vec3 vE;void main(){vP=position;vE=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:`varying vec3 vP;varying vec3 vE;uniform vec3 uH;uniform float uK;float ln(float a,float w){float f=abs(fract(a)-.5)*2.,d=fwidth(a)*2.;return smoothstep(1.-w-d,1.-w+d,f)*clamp(1.4-d*1.6,0.,1.);}
void main(){vec3 d=normalize(vP-vE),p=vP;const float W=.8,B=-2.,T=-.64,D=4.2;float tx=((d.x>0.?W:-W)-p.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=((d.y>0.?T:B)-p.y)/(abs(d.y)<1e-4?1e-4:d.y),tz=D/max(d.z,1e-4),t=min(tz,min(abs(tx),abs(ty)));vec3 h=p+d*t;float z=h.z-2.11;vec3 c;
 if(t==abs(ty)){if(d.y>0.){c=vec3(.42,.42,.40)*(1.-.5*ln(z/.6,.03));c+=vec3(3.,3.1,3.)*step(abs(h.x),.09)*step(abs(fract(z/1.6)-.5),.38);}else c=vec3(.17,.165,.155)*(1.-.45*max(ln(z/.4,.03),ln(h.x/.4,.03)));}
 else{float u=t==tz?h.x:z,y=(h.y+2.)/.09;c=vec3(.66,.65,.60);if(y>10.&&y<12.)c=uH*.8;if(y<2.)c=vec3(.05);float r=floor(y);c*=1.-.45*max(ln(y,.07),ln(u/.18+.5*mod(r,2.),.04));if(t==tz){float b=step(abs(h.x),.52)*step(abs(h.y+.98),.1);c=mix(c*.75,vec3(.03),b);}}
 float k=.32+.68*smoothstep(0.,1.4,z);k*=.72+.28*cos((z/1.6-.5)*6.2832);gl_FragColor=vec4(c*k*uK,1.);}`}));
      G.add(w);G.position.set(e.x,e.y,e.z);G.rotation.y=e.yaw;G.visible=false;this.scene.add(G);out.push(G);}return out;}
  // head and tail lamps of both trains
  lamps(){const m=new THREE.InstancedMesh(new THREE.CircleGeometry(.075,14),new THREE.MeshBasicMaterial({color:0xffffff}),8);for(let i=0;i<8;i++)m.setColorAt(i,new THREE.Color(...(i%4<2?[9,8.2,6.6]:[3.2,.12,.06])));m.frustumCulled=false;m.visible=false;this.scene.add(m);return m;}

  // ---- building: the hall one is in at once, tunnels as they come near, one a frame
  build(p,all){let n=0;for(const s of this.stations){const d=hypot(p.x-OX-s.x,p.z-s.z);if(!s.mesh&&d<(all?90:200)&&(all||!n)){n++;const P=stationParts(s),m=s.mesh=new THREE.Mesh(P.geo,this.mat);s.parts=P;m.position.set(OX+s.x,Y,s.z);m.rotation.y=s.yaw;m.updateMatrixWorld(true);m.matrixAutoUpdate=false;this.scene.add(m);}}
    for(const q of this.pieces){if(q.mesh||!all&&n)continue;const d=hypot(q.x-p.x,q.z-p.z);if(d>(all?120:380))continue;n++;const o=new V3(q.x,Y,q.z),m=q.mesh=new THREE.Mesh(tunnelPiece(this.track,q.s0,q.s1,o,q.inside,s=>this.near(s)),this.tun);m.position.copy(o);m.updateMatrixWorld(true);m.matrixAutoUpdate=false;this.scene.add(m);}return n;}
  // what one stands on, near the player only
  solid(p){const F=this.W.phys;for(const s of this.stations){const d=hypot(p.x-OX-s.x,p.z-s.z);if(s.cols?d>100:d<75&&s.parts){if(s.cols){for(const c of s.cols)F.drop(c);s.cols=null;continue;}s.cols=s.parts.boxes.map(b=>{this.at(s,...b.p,A);return F.fixed('box',b.s,[A.x,A.y,A.z],b.r,MAT[b.m],s.yaw);});
        s.parts.lamps.forEach((l,i)=>{if(!l.tube||l.off)return;this.at(s,l.x,ROWS[2],l.z,A);const c=F.fixed('box',[.28,.14,1.6],[A.x,A.y,A.z],null,{t:'metro',m:'glass',snd:'glass',lamp:i,s},s.yaw);s.cols.push(c);l.col=c;});}}
    for(const g of this.segs){const d=hypot(p.x-g.x,p.z-g.z);if(g.on?d>60:d<48){if(g.on){for(const c of g.on)F.drop(c);g.on=null;continue;}const c=cos(g.yaw),n=sin(g.yaw),q=(w,h,x,y)=>F.fixed('box',[w,h,g.L],[g.x+x*c,Y+y,g.z-x*n],null,MAT.concrete,g.yaw);g.on=[q(5,.4,0,BED-.2),q(.4,5.2,-2.4,2),q(.4,5.2,2.4,2),q(5,.4,0,4.6)];}}}
  clear(){const F=this.W.phys;for(const o of[...this.stations,...this.segs])for(const k of['cols','on'])if(o[k]){for(const c of o[k])F.drop(c);o[k]=null;}}
  // a tube is shot out: that part of the hall goes dim
  dark(e,p){const l=e.s.parts.lamps[e.lamp];if(l.off)return;l.off=1;e.s.parts.bake();const W=this.W;W.sfx.breakSnd?.('glass','m',{p:[p.x,p.y,p.z]});W.fx.chips(p,14,[.8,.85,.88],.02,2.5);W.fx.sparks(p,10,4);const i=e.s.cols?.indexOf(l.col);if(i>=0){W.phys.drop(l.col);e.s.cols.splice(i,1);}l.col=null;}
  repair(){for(const s of this.stations)if(s.parts?.lamps.some(l=>l.off)){for(const l of s.parts.lamps)l.off=0;s.parts.bake();if(s.cols){for(const c of s.cols)this.W.phys.drop(c);s.cols=null;}}}

  // ---- down and up
  street(e,u,v){const c=cos(e.yaw),n=sin(e.yaw);return[e.x+u*c+v*n,e.z-u*n+v*c];}
  home(){const p=this.W.player.p,s=this.station(p),L=this.entr.filter(e=>e.s===s),e=L.includes(this.last)?this.last:L[0]||this.entr[0],[x,z]=this.street(e,0,-4.6);return{x,z,yaw:e.yaw,name:s.name};}
  front(i){const e=this.entr.find(e=>e.st===i),[x,z]=this.street(e,0,-6.5);return[x,z,e.yaw+PI];}
  go(e,down){const W=this.W,P=W.player;if(W.riding||!e?.s)return false;if(!this.free){if(!down&&this.below){const h=this.home();this.api.teleport(h.x,h.z,h.yaw);}else W.ui.toast('The metro is closed',2200);return false;}
    if(W.aboard?.on)W.aboard.leave();this.last=e;const f=e.f,s=e.s;for(let i=0;i<3;i++)setTimeout(()=>W.sfx.step('concrete',{}),120+i*230);
    this.api.fade(async()=>{if(down){this.at(s,HALL+.9,PL,f.z,B);this.build(B,1);this.api.teleport(B.x,B.z,s.yaw-PI/2,B.y);this.wake();this.solid(P.p);W.phys.w.step();W.log.push(['metro','down',s.name]);}
      else{const[x,z]=this.street(e,0,1.15);this.api.teleport(x,z,e.yaw,e.y-2);W.scenery?.update();W.stream.solid([{x,y:e.y-1,z,r:7}],1e6);W.phys.w.step();this.api.teleport(x,z,e.yaw,e.y-2);this.sleep();W.log.push(['metro','up',s.name]);const c=this.api.cam;for(let i=0;i<26;i++)W.ter.update(c.position,W.fx_,W.fz_,6.3);await W.stream.settle(c,P.p,1300);}});return true;}
  wake(){if(this.on)return;this.on=true;for(const t of this.trains){this.move(t,0);t.settle();t.group.visible=true;}const d=this.api.dl;this.sky=U.uSkyT.value;U.uSkyT.value=this.grey||=grey();d.still=true;if(d.dome)d.dome.visible=false;}
  sleep(){if(!this.on)return;this.on=false;this.clear();for(const t of this.trains){for(const c of t.cars)t.body(c,false);t.group.visible=false;}for(const o of[...this.stations,...this.pieces])if(o.mesh)o.mesh.visible=false;this.arms.visible=this.board.visible=this.eyes.visible=false;this.beam.on=0;DOWN.value=0;for(const k in this.lp)this.lp[k]?.set({v:0});this.crowd(null);
    const d=this.api.dl;U.uSkyT.value=this.sky;d.still=false;if(d.dome)d.dome.visible=true;d.dirty=1;d.jump=1;} // the sky works its light out again

  // ---- sixty times a second
  move(t,dt){const p=this.plan(this.phase(t.k),t.now||={}),s=this.track.wrap(p.s);let d=s-t.s;if(d<-this.track.len/2)d+=this.track.len;t.v=dt?max(0,d)/dt:0;t.s=s;for(const c of t.cars){const k=c.flip?1:0;c.open[k]=p.open;c.open[1-k]=0;}return p;}
  step(dt){this.clock+=dt;const W=this.W,P=W.player;if(!P)return;
    if(!this.below){if(this.on)this.sleep();if(W.riding||W.drive||W.horses?.on||W.bikes?.on||W.creative?.flying||W.play===false)return;
      for(const e of this.entr){const a=P.p.x-e.x,b=P.p.z-e.z;if(a*a+b*b>16||P.p.y>e.y-1.6)continue;const c=cos(e.yaw),n=sin(e.yaw),u=a*c-b*n,v=a*n+b*c;if(abs(u)<1&&v>1.7&&v<2.4&&this.free)this.go(e,true);}return;}
    if(!this.on){this.build(P.p,1);this.wake();this.solid(P.p);}if(!this.free&&!W.riding){const h=this.home();this.api.teleport(h.x,h.z,h.yaw);this.sleep();return;}
    this.solid(P.p);const s=this.station(P.p);for(const t of this.trains){const was=t.now?.open||0,sh=t.now?.shutting,at=t.now?.i,p=this.move(t,dt);t.step(dt);this.noise(t,p,was,sh,at);}
    const L=this.loc(s,P.p,A),x=L.x,y=L.y,z=L.z;
    if(!W.riding&&x<HALL-FLIGHT-.15&&y>PL+STEPS*RISE-.4)for(const f of s.stairs)if(abs(z-f.z)<f.w/2+.3&&f.e)this.go(f.e,false);
    this.walk(dt,s);this.crowd(s);this.gate(dt,x,y,z);if(W.animals)W.animals.hold=3;
    // whoever gets out through a wall (flying) is put back
    if(!W.aboard?.on&&!W.riding){const T=this.track.near(P.p.x,P.p.z);this.ts=T.s;const ok=T.d<2.5&&y>BED-1&&y<4.9||x>HALL-FLIGHT-1.8&&x<FAR_W+.2&&abs(z)<BOX+.5&&y>BED-1&&y<6.3&&(x>WALL-.1||abs(z-s.hz)<4.4);if(ok)(this.good||=new V3()).copy(P.p);else if(this.good){P.p.copy(this.good);P.v.set(0,0,0);P.body.setTranslation({x:P.p.x,y:P.p.y+.9,z:P.p.z},true);}}}
  // in and out of a train that stands with open doors: one walks, nothing else. And what a moving one does to who is on the track
  walk(dt,s){const W=this.W,P=W.player,O=W.aboard,o=O?.on,I=W.in;this.cool-=dt;if(!O)return;
    if(o){if(!this.trains.includes(o.t))return;if(W.creative?.flying){O.leave();return;}const c=o.t.cars[o.i],g=c.flip?1:-1,k=c.open[g>0?1:0],door=c.I.doors.some(d=>abs(d-o.z)<DOORZ+.02);
      if(o.sit){if(hypot(I.mx,I.my)>.6)O.sit(null);return;}if(o.x*g<.96||!door)return;
      // in the doorway: the step over the gap is made here, neither the car's floor nor the platform's knows of it
      const w=this.wish(c)*g,x=o.x*g;if(k<.8){if(x>1.05){if(x<1.3)o.x-=g*min(dt*1.8,x-1.05);else this.off(o,c,g,0);}return;}if(o.y>.05)return;
      if(x>1.05||w>.25){o.x+=g*w*dt*(I.sprint?3.4:2.3);P.bob+=abs(w)*dt*7;if(o.x*g>1.5||o.x*g>1.4&&w>-.2&&hypot(I.mx,I.my)>.3){this.off(o,c,g,max(0,w)*2.3);W.log.push(['metro','off',s.name]);}}return;}
    if(W.creative?.flying||W.riding)return;
    for(const t of this.trains){const n=t.near(P.p.x,P.p.z);if(!n||n.d>12)continue;for(let i=0;i<t.cars.length;i++){const c=t.cars[i],l=t.local(i,P.p,B);if(abs(l.z)>c.I.size[2]/2+.4||abs(l.x)>1.75||l.y>3.7||l.y<-1)continue;
        const g=c.flip?1:-1,k=c.open[g>0?1:0],high=l.y>c.I.floor-.3&&this.near(this.ts??0)<=0,d=high?c.I.doors.find(d=>abs(d-l.z)<.72):undefined,shut=t.now.shutting&&k<.85;
        if(high&&l.y<c.I.floor+.6&&d!==undefined&&(k>=.8&&l.x*g<1.46&&this.wish(c)*g<-.25||shut&&l.x*g<1.3)&&l.x*g>-.6){const cc=cos(c.yaw),cs=sin(c.yaw),vx=P.v.x,vz=P.v.z,eye=P.eye;O.board(t,i,l.x,cl(l.z,d-DOORZ,d+DOORZ));O.on.y=max(0,l.y-c.I.floor);P.eye=eye;P.v.set(vx*cc-vz*cs,0,vx*cs+vz*cc);W.log.push(['metro','on',s.name]);return;}
        // on the platform the side of a train is a wall, its closed doors too
        if(high&&l.x*g>.95){if(l.x*g<1.62&&(k<=0||shut||d===undefined)&&abs(l.z)<c.I.size[2]/2){if(t.v>4&&this.cool<0){this.cool=.8;W.sfx.impact('metal',.5,{p:[P.p.x,P.p.y+1,P.p.z]});W.shake(.12);}t.world(i,B.set(1.62*g,l.y,l.z),B);P.p.x=B.x;P.p.z=B.z;P.body.setTranslation({x:B.x,y:P.p.y+.9,z:B.z},true);}continue;}
        if(t.v>.6&&abs(l.x)<1.58&&this.cool<0)this.hit(t,i,l,s);}}}
  // how much the player wants to go to +x of a car, -1..1
  wish(c){const I=this.W.in,l=hypot(I.mx,I.my),k=l>1?1/l:1,y=this.W.player.yaw-c.yaw;return(I.mx*cos(y)-I.my*sin(y))*k;}
  off(o,c,g,v){const W=this.W,P=W.player,eye=P.eye;o.t.world(o.i,B.set(o.x,c.I.floor,o.z),B);W.aboard.leave(B);P.eye=eye;P.v.set(cos(c.yaw)*g*v,0,-sin(c.yaw)*g*v);}
  hit(t,i,l,s){const W=this.W,P=W.player,v=t.v;this.cool=.9;W.sfx.impact('metal',.9,{p:[P.p.x,P.p.y+1,P.p.z]});W.sfx.play('body_fall',{v:1});W.shake(.8);W.log.push(['metro','hit',+v.toFixed(1)]);
    // thrown to the side where there is room: never into the platform
    const c=t.cars[i],g=c.flip?1:-1,hall=this.near(this.ts??0)<=0;let side=l.x>0?1:-1;if(hall)side=-g;t.world(i,B.set(side*1.9,l.y,l.z),B);P.p.set(B.x,max(Y+BED+.05,P.p.y),B.z);P.pp.copy(P.p);P.v.set(0,0,0);P.body.setTranslation({x:P.p.x,y:P.p.y+.9,z:P.p.z},true);W.hurt(v*.22,t.cars[0].p.clone(),'A train');}
  gate(dt,x,y,z){const s=this.station(this.W.player.p);let g=-1;if(x>-11.1&&x<-9.7)for(const[i,q]of(s.parts?.arms||[]).entries())if(z>q[2]&&z<q[3])g=i;if(g>=0&&abs(x+10.4)<.32&&this.spin!==g){this.spin=g;this.turn=[g,0,x<-10.4?1:-1];this.at(s,-10.4,PL+.9,z,B);this.W.sfx.play('door_latch',{p:B,v:.7});}if(g<0)this.spin=-1;if(this.turn){const t=this.turn;t[1]=min(1,t[1]+dt*2.6);if(t[1]>=1){this.turn=null;this.spun[t[0]]=0;this.at(s,-10.4,PL+.9,z,B);this.W.sfx.play('light_switch',{p:B,v:.5});}else this.spun[t[0]]=t[2]*t[1]*2*PI/3;}}
  // people who wait. They stay on the platform whatever frightens them, and go when the player is far away
  crowd(s){const W=this.W,M=W.people;if(!M)return;const i=s&&this.sd<60&&M.on&&M.max!==0?s.i:-1;if(i!==this.crowdAt){for(const q of this.folk)if(!q.gone)M.remove(q);this.folk=[];this.crowdAt=i;if(i>=0)for(const w of this.waiting[i])if(random()<.8){const q=M.spawn(w.x,w.z,{still:true,yaw:w.yaw+(random()-.5)*1.1,y:w.y});if(q){q.away=0;this.folk.push(q);}}}
    if(!s)return;for(const q of this.folk){if(q.gone||q.rag||q.hp<=0)continue;const x=q.x-OX-s.x,z=q.z-s.z,u=x*s.c-z*s.n,v=x*s.n+z*s.c,a=cl(u,WALL+.8,EDGE-.55),b=cl(v,-HALF+.6,HALF-.6);if(a!==u||b!==v){q.x=OX+s.x+a*s.c+b*s.n;q.z=s.z-a*s.n+b*s.c;}}}

  // ---- sound
  loop(n,o){const s=this.W.sfxRaw;if(!s?.ready)return;let L=this.lp[n];if(L===undefined){if(!(o.v>.01))return;L=this.lp[n]=s.meta.has(n)?s.loop(n,{...o}):null;}L?.set(o);}
  noise(t,p,was,sh,at){const W=this.W,c=t.cars[1],P=W.player.p,d=hypot(c.p.x-P.x,c.p.z-P.z);if(d>140)return;const q=[c.p.x,c.p.y+2.4,c.p.z],on=W.aboard?.on?.t===t;
    if(p.open>0&&was===0){W.sfx.play('metro_chime',{p:q,v:.9});W.sfx.play('metro_doors',{p:q,v:.9});}if(p.shutting&&!sh){W.sfx.play('metro_chime',{p:q,v:.9});W.sfx.play('metro_doors',{p:q,v:.9});}
    if(p.i!=null&&at==null&&t.v<.4&&!(t.said===p.i)){t.said=p.i;if(on)W.ui.toast('This is '+NAMES[p.i],2600);}if(p.i==null&&at!=null){t.said=null;if(on)W.ui.toast(`This is a Loop bound ${LINE} local train. The next stop is ${NAMES[(at+1)%4]}`,4200);}
    if(!(t.brk>W.t)&&t.v<9&&t.v>5&&t.v<t.v0-.004&&this.stopping(t)){t.brk=W.t+20;W.sfx.play('train_brake',{p:q,v:on?.5:.8});}t.v0=t.v;}
  stopping(t){const u=this.phase(t.k),i=this.next(u);let d=this.calls[i][0]-u;if(d<0)d+=this.T;return d<11;}
  hum(dt){const W=this.W,P=W.player.p,o=W.aboard?.on;let t=null,b=1e9,c=null;for(const q of this.trains){const n=q.near(P.x,P.z);if(n&&n.d<b){b=n.d;t=q;c=n.c;}}this.loop('metro_amb',{v:o?.25:.8,rate:1});if(!t)return;const on=o?.t===t,k=t.v/TOP,p=[c.p.x,c.p.y+.6,c.p.z];
    this.loop('metro_run',{p:on?undefined:p,v:cl(k*1.1)*(on?.8:1),rate:.55+.6*k});this.loop('rail_roll',{p:on?undefined:p,v:cl(k*1.3)*(on?.3:.8),rate:.6+.5*k,lp:on?1400:20000});this.loop('rail_squeal',{p,v:c.dyaw&&abs(c.dyaw)*60>.12?cl(k*1.2)*(on?.25:.5):0,rate:.9+.2*k});
    const f=t.cars[0].p,df=hypot(f.x-P.x,f.z-P.z);this.loop('air_rush',{v:on?0:cl(1-df/70)*k*.7,rate:.8+.3*k});
    if(on&&t.v>2){this.joint=(this.joint||0)+t.v*dt;if(this.joint>18){this.joint=0;W.sfx.play('rail_clack',{v:.35});}}}

  // ---- once a frame
  update(dt){this.lit.value=/day|morning/.test(this.W.time)?1.7:.62; /* by day the eye is used to the sun: the way in has to be brighter to look lit */{const c=this.api.cam.position,f=this.free&&!this.on;for(let i=0;i<this.entr.length;i++){const e=this.entr[i];this.doors[i].visible=f&&hypot(c.x-e.x,c.z-e.z)<45;}}if(!this.on||!this.below)return;this.build(this.api.cam.position);this.hum(dt);const s=this.station(this.W.player.p);this.write(s);}
  draw(a){if(!this.on)return;const C=this.api.cam.position,s=this.station(C);for(const q of this.stations)if(q.mesh)q.mesh.visible=hypot(q.x+OX-C.x,q.z-C.z)<260;for(const q of this.pieces)if(q.mesh)q.mesh.visible=hypot(q.x-C.x,q.z-C.z)<360;
    let n=0,near=null,nd=1e9;for(const t of this.trains){t.draw(a);for(const[i,z,y]of[[0,-1,0],[CARS-1,-1,1]]){const c=t.cars[i];for(const x of y?[-.82,.82]:[-1,1]){A.set(x,1.22,-8.075).applyQuaternion(c.g.quaternion).add(c.g.position);M.compose(A,Q.copy(c.g.quaternion).multiply(TURN),ONE);if(y)M.scale(B.set(.7,.7,.7));this.eyes.setMatrixAt(n++,M);}}const f=t.cars[0],d=hypot(f.p.x-C.x,f.p.z-C.z);if(d<nd){nd=d;near=f;}}this.eyes.count=n;this.eyes.visible=n>0;this.eyes.instanceMatrix.needsUpdate=true;
    const b=this.beam;if(near&&nd<95){const q=near.g;A.set(0,0,-1).applyQuaternion(q.quaternion);b.x=q.position.x+A.x*8.6;b.y=q.position.y+1.3;b.z=q.position.z+A.z*8.6;b.dx=A.x;b.dy=-.03;b.dz=A.z;b.on=1;}else b.on=0;
    const m=this.arms,r=this.board;m.visible=r.visible=!!s.mesh&&this.sd<70;if(!m.visible)return;r.position.set(OX+s.x,Y,s.z);r.rotation.y=s.yaw;Q.setFromAxisAngle(UP,s.yaw);s.parts.arms.forEach((q,i)=>{this.at(s,q[0],q[1],q[2]+.03,A);M.compose(A,Q2.setFromAxisAngle(this.axis,this.spun[i]).premultiply(Q),ONE);m.setMatrixAt(i,M);});m.instanceMatrix.needsUpdate=true;}
  // After the sky has had its say. Down there its light, haze, rain and snow do not count: what moves is lit by an even light from above, bright in the
  // halls and in the cars, dim in the tunnel. What stands still has its light worked out already (metroplace.js)
  light(dt){if(!this.on||!this.below)return;const W=this.W,P=W.player.p,hall=this.near(this.ts??0)<=0||this.hallAt(P.x,P.z),k=this.k=damp(this.k,W.aboard?.on?.85:hall?1:.13,W.riding?60:5,dt),F=this.api.post,f=F.fu;
    /* the tubes come from above, so faces and folds get a side that is brighter: one even beam without a shadow */U.uShd.value=0;U.uSunD.value.copy(LAMPD);U.uSunC.value.set(2.1,2.08,1.98).multiplyScalar(k);U.uSkyU.value.set(.80,.82,.81).multiplyScalar(k);U.uSkyS.value.set(.60,.60,.58).multiplyScalar(k);U.uGnd.value.set(.44,.43,.40).multiplyScalar(k);DOWN.value=1;U.uAmb.value.setRGB(.2*k,.2*k,.2*k);U.uAmbIn.value.setRGB(.42*k,.42*k,.4*k);U.uCldR.value.set(.3*k,.3*k,.3*k);U.uFogS.value.set(0,0,0);U.uFogC.value.setRGB(.004,.0045,.005);U.uFogD.value=.004;
    U.uSnow.value=U.uWet.value=U.uIndoor.value=U.uDay.value=U.uCsh.value=0;U.uLampK.value=1;U.uWinC.value.set(0,0,0);const w=W.fx.wm;w.visible=false;w.geometry.instanceCount=0;
    f.uDay.value=0;f.uExp.value=1.12;f.uSat.value=1;f.uVig.value=.16;f.uGrain.value=.01;f.uTint.value.set(1,1,1);const v=F.volU;v.uHaze.value=v.uHazeIn.value=0;v.uShaft.value.w=0;v.uGod.value.w=0;}

  // ---- E
  uses(c){const W=this.W,P=W.player.p,o=W.aboard?.on;if(!this.below){for(const e of this.entr){if(abs(e.x-P.x)>5||abs(e.z-P.z)>5||P.y>e.y-.9)continue;const[x,z]=this.street(e,0,2.1);c(A.set(x,e.y-.9,z),'Go down to '+(e.s?.name||'the metro'),()=>this.go(e,true),.7);}return;}
    if(o&&this.trains.includes(o.t)){if(o.sit){const m=this.api.cam;m.getWorldDirection(B);c(B.multiplyScalar(.8).add(m.getWorldPosition(A)),'Stand up',()=>W.aboard.sit(null),.5,-.2);return;}const car=o.t.cars[o.i];for(const q of SEATS){if(hypot(q.x-o.x,q.z-o.z)>1.5)continue;o.t.world(o.i,A.set(q.x,car.I.floor+.6,q.z),A);c(A,'Sit down',()=>W.aboard.sit({...q,dy:0,eye:1.17}),.75);}return;}
    const s=this.station(P);for(const f of s.stairs)if(f.e){this.at(s,HALL-FLIGHT-1.5,PL+STEPS*RISE+1.2,f.z,A);if(hypot(A.x-P.x,A.z-P.z)<3.2)c(A.clone(),'Up to the street',()=>this.go(f.e,false),.8);}}
}
const LAMPD=new V3(.42,.86,.29).normalize()
// the seats of a car, as tools/craft/rail.py puts them: along the walls, and in two of the bays two by the door that look along the car
,SEATS=[-1,1].flatMap(g=>[[-3.7,-.95],[.95,3.7],[-7,-5.6],[5.6,7]].flatMap(([a,b])=>{const pair=g*a>0&&abs(a)<5,e=a>0?1:-1,a1=pair&&e>0?a+1.37:a,b1=pair&&e<0?b-1.37:b,m=round((b1-a1)/.46);return[...Array.from({length:m},(_,i)=>({x:g*.98,z:a1+(b1-a1)*(i+.5)/m,yaw:g*PI/2})),...(pair?[1.03,.57].map(x=>({x:g*x,z:e*1.24,yaw:e>0?PI:0})):[])];})),UP=new V3(0,1,0),Q2=new THREE.Quaternion(),TURN=new THREE.Quaternion().setFromAxisAngle(new V3(0,1,0),PI);
// what shiny things mirror down there in place of the sky: pale above, dark below
function grey(){const w=8,h=16,d=new Uint16Array(w*h*4),H=THREE.DataUtils.toHalfFloat;for(let j=0;j<h;j++)for(let i=0;i<w;i++){const y=(j+.5)/h*2-1,k=y>0?.30+.42*y:.16+.1*y,o=(j*w+i)*4;d[o]=d[o+1]=H(k);d[o+2]=H(k*.98);d[o+3]=0;}const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.HalfFloatType);t.wrapS=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
