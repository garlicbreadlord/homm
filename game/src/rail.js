// The railway round Hollow Pine: two trains that keep a timetable, crossings with gates and bells, stations with a clock and a board.
//   W.rail = new Rail(W, scene, {light(o), teleport, strike, bump})
//   step(dt)   the trains and the gates; before the player moves      after()   when the player has moved
//   draw(a)    between two steps       update(dt)   what need not be exact: signs, sounds, track
//   uses(c)    what E does near a train and in it        horn(down)   true when the player has the cab
//   mine: {t, pow, br} while the player drives      movers(list): the cars as things that can hit people (people.js)
// Free play only: in the story, in another realm or in a match there are no trains.
import * as THREE from 'three';
import {RAPIER,G} from './physics.js';
import {Track,Train} from './railcar.js';
import {patch} from './shaders.js';
import {TOWN,RAIL as L} from './town.js';
import {track,solids,deepSolids,PIECE} from './railtrack.js';
const V3=THREE.Vector3,{hypot,atan2,sin,cos,PI,min,max,abs,floor,sqrt,random,sign}=Math,cl=(v,a,b)=>min(b,max(a,v)),A=new V3(),B=new V3(),D=new V3(),E=new V3(),M=new THREE.Matrix4(),Q=new THREE.Quaternion(),UP=new V3(0,1,0),wrap=a=>atan2(sin(a),cos(a));
const DWELL=14,SIDE=L?L.len/4:1,STR=L?(L.R-L.C)*2:1,HEAR=420,on=s=>L.wrap(s);
if(L)L.wrap=s=>((s%L.len)+L.len)%L.len;
const PASS={name:'Passenger train',cars:[{k:'loco'},{k:'coach'},{k:'coach'},{k:'coach'}],top:19,bend:14,acc:.75,brk:.85,stops:1},FREIGHT={name:'Freight train',cars:[{k:'loco',hue:'#2b4a63'},{k:'boxcar'},{k:'tanker'},{k:'boxcar',hue:'#6b5a3a'},{k:'tanker'},{k:'tanker'},{k:'boxcar',hue:'#3f5a4a'},{k:'boxcar'}],top:16.5,bend:12.5,acc:.4,brk:.6,stops:0};
const SEAT={x:.97,z:-3.75,yaw:0,dy:0,eye:1.56,at:.85},ROW=i=>-8.2+.98*i,DOORS=[-9.85,10.02],HALTS=L?L.halts.map(h=>({...h,at:h.s+47.5})):[]; // at: where the nose stands so that the coaches are at the platform

export class Rail{
  constructor(W,scene,api={}){
    this.W=W;this.api=api;this.scene=scene;this.off=0;this.mine=null;this.n=0;this.t=0;this.ride=null;this.cv=new V3();this.L=L;
    // the line as the cars run on it: the same metres as in railline.js
    const T=this.track=new Track([[0,0,0],[1,0,0],[1,0,1]]);T.len=L.len;T.n=Math.round(L.len);T.d=L.len/T.n;T.P=new Float32Array(T.n*3);for(let i=0;i<T.n;i++){const p=L.at(i*T.d);T.P.set([p.x,L.y(i*T.d),p.z],i*3);}
    this.trains=[PASS,FREIGHT].map((o,i)=>{const t=new Train(W,scene,T,o.cars,{s:0,far:950});Object.assign(t,{K:o,top:o.top,dwell:0,next:0,em:0,wait:0,snd:{},loud:0,hornT:0,clack:0,see:0,i});for(const c of t.cars){c.ent.m='metal';c.mv={v:{pos:c.p},x:0,z:0,vx:0,vz:0,s:0,w:1.5,l:c.I.size[2]/2,r:(c.I.size[2]/2+1.5)**2,c:1,n:0};}return t;});
    this.table();const[p,f]=this.trains,k=HALTS.findIndex(h=>h.id==='pine');p.s=on(HALTS[k].at);p.next=k;p.dwell=DWELL;f.s=on(p.s+L.len*.52);for(const t of this.trains)t.settle();
    this.show=track(scene,L,(x,z)=>W.ter.h(x,z),W.ter.uni&&(u=>({tCan:u.tCan,uCanO:u.uCanO,uCanD:u.uCanD,uSize:u.uSize}))(W.ter.uni));this.solid=new Map();this.gates();this.boards();
    this.lamps=this.trains.map(()=>api.light?.({kind:2,i:0,r:90,co:.86,ci:.97,on:0,c:'#fff0d0',prio:0}));
  }
  get free(){const W=this.W;return!W.realm?.on&&!W.flat?.on&&!W.royale?.on&&!W.story?.on;}
  // the seconds a passenger train needs from the start of the line to any place, for the boards
  table(){const g={s:on(HALTS[0].at),v:0,len:this.trains[0].len,K:PASS,top:PASS.top,next:0,dwell:DWELL,em:0},N=this.TT=new Float32Array(Math.ceil(L.len/10)+1).fill(-1),dt=.1;let t=0,s0=g.s,far=0;while(far<L.len&&t<2000){const a=g.s;N[floor(g.s/10)]<0&&(N[floor(g.s/10)]=t);this.run(g,dt,1);far+=on(g.s-a);t+=dt;}this.lap=t;let l=0;for(let i=0;i<N.length*2;i++){const j=(i+floor(s0/10))%N.length;if(N[j]<0)N[j]=l;else l=N[j];}this.t0=s0;}
  // how long until the passenger train stands at stop i; 0 while it does
  eta(i){const t=this.trains[0],h=HALTS[i];if(t===this.mine?.t)return null;if(t.dwell>0&&t.next===i)return 0;const at=s=>this.TT[floor(on(s)/10)],s=t.s;let d=at(h.at-6)-at(s);if(d<=0||on(h.at-s)>L.len-30)d+=this.lap;return d-(t.dwell>0?DWELL-t.dwell:0);}

  // ---- driving by the timetable: how fast a train may go here so that it can still stop or slow down in time
  run(t,dt,dry){
    const K=t.K,b=K.brk;if(t.dwell>0){t.v=0;const w=t.dwell;t.dwell-=dt;if(!dry&&w>1.6&&t.dwell<=1.6)this.say(t,'train_bell',.8);if(t.dwell<=0){t.dwell=0;t.next=(t.next+1)%HALTS.length;if(!dry)this.say(t,'train_couple',.7);}return;}
    let v=t.top;const u=t.s%SIDE,ahead=(d,to=0)=>{v=min(v,sqrt(to*to+1.7*b*max(0,d)));};if(u>STR||u<t.len&&t.s>0)v=min(v,K.bend);else ahead(STR-u,K.bend);
    let stop=1e9;if(K.stops&&!t.lost){stop=on(HALTS[t.next].at-t.s);if(stop>L.len-3)stop=0;ahead(stop);}
    if(!dry){const o=this.trains[1-t.i],gap=on(o.s-o.len-t.s)-(o===this.mine?.t?60:45);if(gap<L.len-900)ahead(gap);if(t.em>0){v=0;}}
    if(v<.35&&stop<1e8&&stop>.12&&!(t.em>0))v=min(.35,v+.3);
    const hard=t.em>0?t.K.stops?1.9:1.45:b*1.35;t.pull=v>t.v+.05;t.brake=t.v-v>.12;if(t.v<v)t.v=min(v,t.v+K.acc*(1-.55*(t.v/22)**2)*dt);else t.v=max(v,t.v-hard*dt);t.s=on(t.s+t.v*dt);
    if(stop<.15&&t.v<=.4){t.v=0;t.dwell=DWELL;}
  }
  // ---- driven by the player
  drive(t,dt){const m=this.mine,I=this.W.in,y=I.my;if(y>.15){m.br=0;m.pow=min(1,m.pow+dt*.45);}else if(y<-.15){m.pow=0;m.br=min(1,m.br+dt*1.1);}else m.br=max(0,m.br-dt*1.4);
    const f=m.pow*.95*(1-(t.v/31)**2)-m.br*1.7-.012-t.v*.0012;t.v=max(0,t.v+f*dt);t.pull=m.pow>.05;t.brake=m.br>.1&&t.v>.3;t.s=on(t.s+t.v*dt);
    const o=this.trains[1-t.i],g=on(o.s-o.len-t.s);if(g<1.2||g>L.len-t.len-o.len){const dv=t.v-o.v;t.s=on(o.s-o.len-1.2);if(dv>.3){this.say(t,'train_couple',1);if(dv>4)this.W.sfx.play('craft_crash',{p:this.nose(t),v:cl(dv/12,.3,1)});this.W.shake(cl(dv*.06,.1,.9),t.cars[0].p);if(dv>7)this.W.hurt((dv-6)*.05,this.nose(t),'train');}t.v=min(t.v,o.v);}}
  nose(t){const c=t.cars[0],p=t.world(0,A.set(0,1.6,-c.I.size[2]/2));return[p.x,p.y,p.z];}
  say(t,n,v=1,at){if(t.nd<HEAR*(n==='train_horn'?1.6:1))this.W.sfx.play(n,{p:at||this.nose(t),v});}

  step(dt){
    const W=this.W,[p_,f_]=this.trains;f_.top=cl(16.5+(on(p_.s-f_.s)-L.len/2)*.003,12,18); /* the two keep to opposite sides of the ring */if(this.off!==(this.free?0:1)){this.off=this.free?0:1;if(this.off){this.leave();for(const t of this.trains){for(const c of t.cars)t.body(c,false);this.hush(t);}for(const l of this.lamps)if(l)l.on=0;}for(const t of this.trains)t.group.visible=!this.off;this.arms.visible=this.lit.visible=!this.off;for(const p of this.posts)if(p.l)p.l.on=0;}
    if(this.off)return;this.t+=dt;this.n++;const O=W.aboard?.on,E_=W.drive?.pos||W.player.p;if(this.mine&&!(O&&O.t===this.mine.t&&O.i===0))this.leave();
    // whoever stands on a wagon goes with it: found before the wagons move
    const P=W.player;let on_=null;if(!O&&!W.drive&&P.hp>0)for(const t of this.trains)if(t.nd<90){const n=t.near_;if(n&&n.d<18){const h=W.phys.ray(A.set(P.p.x,P.p.y+.35,P.p.z),B.set(0,-1,0),P.gr?.8:.42,null);if(h?.e?.t==='train'){on_=h.e;t.local(t.cars.indexOf(h.e.car),P.p,D);}}}
    for(const t of this.trains){t.near_=t.near(E_.x,E_.z);t.nd=t.near_.d;if(this.mine?.t===t)this.drive(t,dt);else{if((this.n+t.i*7)%15===0)this.look(t);this.run(t,dt);}t.step(dt);}
    if(on_){const t=on_.train,c=on_.car;t.world(t.cars.indexOf(c),D,B);this.cv.subVectors(B,P.p);P.p.copy(B);P.yaw+=c.dyaw;this.ride={t,c};}else{if(this.ride&&!O&&!W.drive){const c=this.ride.c;if(!P.gr){P.v.x+=(c.p.x-c.pp.x)/dt*.9;P.v.z+=(c.p.z-c.pp.z)/dt*.9;}}this.ride=null;}
    this.hits(dt);this.crossings(dt);
  }
  // the view goes from where the player was before the wagon took them along
  after(){if(this.ride){this.W.player.pp.sub(this.cv);}}

  // ---- what is on the line ahead: brake for it if there is room, but nothing stops a train by magic
  look(t){
    const W=this.W;t.em=max(0,t.em-.25);if(t.near_.d>420||t.v<.1&&!t.block&&t.dwell>0)return;const see=170;let s=null;const chk=(x,z,y,r)=>{const o=L.near(x,z);if(!o||abs(o.d)>r)return;const g=on(o.s-t.s);if(g<see&&g>0&&(s===null||g<s)&&abs(y-L.y(o.s))<3.5)s=g;};
    for(const v of W.cars)if(v.pos)chk(v.pos.x,v.pos.z,v.pos.y,2.9);if(!W.drive&&!W.aboard?.on&&W.player.hp>0&&!this.ride)chk(W.player.p.x,W.player.p.z,W.player.p.y,1.9);
    t.see=s===null?0:t.see+1;const was=t.block;t.block=t.see>=3?s:null; // three looks: whoever only crosses is gone by then
    if(t.block!==null){const need=t.v*t.v/(t.K.stops?3.8:2.9);if(t.block-9<need||t.v<.3){if(!t.em&&t.v>5){this.say(t,'train_brake',1);}t.em=.6;}if(t.v>2&&t.hornT<=0){t.hornT=2.6;this.say(t,'train_horn',1);}}
    else if(was)t.wait=1;
  }

  // ---- blows
  hits(dt){
    const W=this.W,P=W.player;for(const t of this.trains){t.hornT-=dt;if(t.near_.d>75)continue;const c=t.cars[0],hl=c.I.size[2]/2,v=t.v,f=E.set(0,0,-1).applyQuaternion(c.q);
      if(v>1.2){for(const o of W.cars){if(!o.body3||o.trT>W.t||abs(o.pos.x-c.p.x)>18||abs(o.pos.z-c.p.z)>18)continue;const l=t.local(0,o.pos,B),y=wrap((o.yaw=atan2(2*(o.q.x*o.q.z+o.q.w*o.q.y),1-2*(o.q.x*o.q.x+o.q.y*o.q.y)))-c.yaw),ex=(abs(cos(y))*o.size[0]+abs(sin(y))*o.size[2])/2,ez=(abs(cos(y))*o.size[2]+abs(sin(y))*o.size[0])/2;if(abs(l.y)>3.2||abs(l.x)>1.45+ex||l.z<-hl-ez-v*dt-.08||l.z>-hl+2)continue;this.ram(t,o,l,f,ez);}
        const C=W.creatures?.list;if(C)for(const o of C){if(o.dead||o.sub||o.trT>W.t||abs(o.x-c.p.x)>14||abs(o.z-c.p.z)>14)continue;const l=t.local(0,A.set(o.x,o.y,o.z),B);if(abs(l.y)>2.6||abs(l.x)>1.5+o.K.r*.7||l.z<-hl-o.K.r-v*dt||l.z>-hl+1.5)continue;o.trT=W.t+.7;D.set(f.x,.3,f.z);o.hurt(v*v*1.6+v*8,o.pos.clone(),D.clone(),{kind:'car'});W.sfx.play('body_fall',{p:o.pos,v:cl(v/9,.2,1)});if(!o.dead){const s=sign(l.x)||1,rx=cos(c.yaw)*s,rz=-sin(c.yaw)*s;o.vx=(o.vx||0)+f.x*v*.5+rx*5;o.vz=(o.vz||0)+f.z*v*.5+rz*5;}}}
      if(W.drive||W.aboard?.on||this.ride||P.hp<=0||t.near_.d>16)continue;
      // the player: struck by the front, pushed aside by the rest
      for(let i=0;i<t.cars.length;i++){const k=t.cars[i];if(hypot(k.p.x-P.p.x,k.p.z-P.p.z)>k.I.size[2]/2+2)continue;const l=t.local(i,P.p,B),h=k.I.size[2]/2;if(l.y<-1.4||l.y>(k.k==='loco'?1.2:k.I.size[1]-.6))continue;const r=.3;
        if(i===0&&abs(l.x)<1.5+r&&l.z>-h-r-v*dt&&l.z<-h+1.1&&v>1.2){if(this.hitT>W.t)break;this.hitT=W.t+.6;const s=sign(l.x)||1;l.x=s*2.15;l.y+=.15;l.z=-h-.1;t.world(0,l,P.p);const rx=cos(k.yaw)*s,rz=-sin(k.yaw)*s;P.v.set(f.x*v*.55+rx*(2+v*.25),2.4+v*.14,f.z*v*.55+rz*(2+v*.25));P.gr=false;P.air=0;P.body.setTranslation({x:P.p.x,y:P.p.y+.9,z:P.p.z},true);W.sfx.play('flesh_thud',{v:cl(v/9,.4,1)});W.sfx.impact('metal',cl(v/12,.3,1),{p:this.nose(t)});W.shake(cl(v*.06,.1,1),P.p);W.log.push(['train hit',+v.toFixed(1)]);W.hurt(max(0,v-1)*.075,c.p,'train');break;}
        if(abs(l.x)<1.5+r&&abs(l.z)<h){const s=l.x<0?-1:1;l.x=s*(1.5+r+.02);t.world(i,l,D);P.p.x=D.x;P.p.z=D.z;if(v>4&&!(this.rubT>W.t)){this.rubT=W.t+.5;W.sfx.impact('metal',.4,{p:[P.p.x,P.p.y+1,P.p.z]});W.hurt(min(.12,v*.006),k.p,'train');}break;}}}
  }
  ram(t,o,l,f,ez){const W=this.W,v=t.v,c=t.cars[0];o.trT=W.t+.45;W.wakeCar(o);if(o.frozen){o.frozen=0;o.body3.setBodyType(RAPIER.RigidBodyType.Dynamic,true);}const s=l.x>=0?1:-1,rx=cos(c.yaw)*s,rz=-sin(c.yaw)*s,sd=1.5+v*.32,at=t.world(0,A.set(cl(l.x,-1.3,1.3),1,-c.I.size[2]/2-.1)).clone();
    // so that they do not lie in each other in the next step
    const p=o.body3.translation(),z=l.z+(c.I.size[2]/2+ez);if(z>0)o.body3.setTranslation({x:p.x+f.x*(z+.05),y:p.y+.08,z:p.z+f.z*(z+.05)},true);
    o.body3.setLinvel({x:f.x*v*1.06+rx*sd,y:min(5,.8+v*.2),z:f.z*v*1.06+rz*sd},true);o.body3.setAngvel({x:(random()-.5)*v*.25,y:-s*v*.16*sign(l.z||1),z:(random()-.5)*v*.35},true);
    const k=cl(v/16,.15,1);W.sfx.play('craft_crash',{p:[at.x,at.y,at.z],v:k});W.sfx.crash?.(v,{p:[at.x,at.y,at.z],mat:'metal'});W.fx.sparks(at,floor(10+30*k),6+v*.5,f);W.fx.dust(at,10,1.6,[.5,.47,.42],2);W.fx.chips(at,24,[.7,.8,.82],.035,4+v*.3,f);if(t.near_.d<60)W.shake(cl(v*.05,.1,1),at);
    W.log.push(['train ram',+v.toFixed(1)]);W.hurtCar(o,v>8?700:v*30,at,f.clone());if(o===W.drive)W.hurt(max(0,v-3)*.055,c.p,'train');t.v*=.985;if(this.mine?.t!==t&&v>3){if(!(t.em>0))this.say(t,'train_brake',1);t.em=v/1.5+5;}}
  // for people.js: it knows what a car does to a person
  movers(list){if(this.off)return;for(const t of this.trains){if(t.near_&&t.near_.d>140)continue;for(const c of t.cars){const m=c.mv;m.x=c.p.x;m.z=c.p.z;m.vx=(c.p.x-c.pp.x)*60;m.vz=(c.p.z-c.pp.z)*60;m.s=hypot(m.vx,m.vz);m.c=cos(c.yaw);m.n=sin(c.yaw);list.push(m);}}}
  // a shot or a blow
  hit(e,p,n){const W=this.W;W.fx.sparks(p,8,5,n);W.sfx.impact('metal',.8,{p});}

  // ---- crossings
  gates(){
    const W=this.W,P=[],C=new THREE.Color(),box=(w,h,d,x,y,z,c)=>{const g=new THREE.BoxGeometry(w,h,d).translate(x,y,z).toNonIndexed();g.deleteAttribute('uv');const n=g.attributes.position.count,a=new Float32Array(n*3);C.set(c);for(let i=0;i<n;i++)C.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));P.push(g);};
    for(let i=0;i<9;i++)box(1/9,.11-.05*i/9,.035,-(i+.5)/9,0,0,i%2?'#e9e6dc':'#b3231c');box(.1,.34,.06,.05,0,0,'#2a2c2e');box(.05,.44,.2,.12,0,0,'#3c3f41'); // the weight behind the pivot; the arm is 1 long, scaled to the road
    const g=mergeAll(P);this.armM=patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}),'plain');this.posts=L.posts.map(p=>{const[x,y,z]=p.o.p,q={...p,x,y,z,yaw:p.o.yaw,cr:p.c,broken:0,rec:null,m0:new THREE.Matrix4()};q.l_=null;return q;});
    this.arms=new THREE.InstancedMesh(g,this.armM,this.posts.length);this.arms.castShadow=true;this.arms.frustumCulled=false;this.scene.add(this.arms);
    this.lit=new THREE.InstancedMesh(new THREE.CircleGeometry(.115,18),new THREE.MeshBasicMaterial({color:0xffffff}),this.posts.length*4);this.lit.frustumCulled=false;this.scene.add(this.lit);
    this.posts.forEach((p,i)=>{for(let j=0;j<4;j++){const s=j%2?1:-1,b=j>1;M.compose(A.set(s*.46,2.52,b?-.075:.142).applyAxisAngle(UP,p.yaw).add(B.set(p.x,p.y,p.z)),Q.setFromAxisAngle(UP,p.yaw+(b?PI:0)),D.set(1,1,1));this.lit.setMatrixAt(i*4+j,M);this.lit.setColorAt(i*4+j,C.setRGB(.05,.004,.003));}p.lamp=this.api.light?.({x:p.x+sin(p.yaw)*.5,y:p.y+2.5,z:p.z+cos(p.yaw)*.5,c:'#ff2a14',i:14,r:9,on:0});});
    this.cross=L.pass.map(c=>({c,on:0,u:1,t:0,bell:0,was:-1,posts:this.posts.filter(p=>p.cr===c)}));this.lamp(1);for(const c of this.cross)this.pose(c);}
  // does a train come, or stand on it?
  due(c){for(const t of this.trains){const r=on(t.s-c.c.s),h=c.c.w/2;if(r<t.len+h+2||r>L.len-h-3)return true;const d=L.len-r-h,own=this.mine?.t===t;if(!own&&t.K.stops){const st=on(HALTS[t.next].at-t.s);if(t.dwell>0){if(d<60&&t.dwell<9)return true;continue;}if(st<d&&!t.lost)continue;}if(t.v>.6&&d<max(45,t.v*(own?15:17)))return true;}return false;}
  crossings(dt){const W=this.W,E_=W.drive?.pos||W.player.p;for(const c of this.cross){const due=this.due(c);if(due&&!c.on){c.on=1;c.t=0;}else if(!due&&c.on&&c.t>3)c.on=0;c.t+=dt;const to=c.on&&c.t>2.6?0:1;if(c.u!==to){c.u=cl(c.u+sign(to-c.u)*dt/(to?4:5),0,1);this.pose(c);}
      const d=hypot(c.c.x-E_.x,c.c.z-E_.z);if(c.on&&d<170){if((c.bell-=dt)<=0){c.bell=.52;W.sfx.play('crossing_bell',{p:[c.posts[0].x,c.posts[0].y+4,c.posts[0].z],v:.75});}}
      if(d<70){for(const p of c.posts)if(!p.broken)this.arm(c,p);}else{for(const p of c.posts)this.unsolid(p);if(d>260)for(const p of c.posts)if(p.broken&&!this.felled(p)){p.broken=0;this.pose(c);}}}}
  felled(p){p.rec||=this.W.stream?.props?.find(q=>q.p.src===p.o||q.x===p.x&&q.z===p.z&&q.p.k===undefined);const r=p.rec;return!!(r&&(r.hurt||r.dead||r.B?.dead));}
  // an arm that is down: one can walk round it, a car breaks it
  arm(c,p){const W=this.W;if(c.u<.05){if(!p.b){const w=W.phys.w;p.b=w.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(p.x,p.y+1.05,p.z).setRotation(Q.setFromAxisAngle(UP,p.yaw)));const x=w.createCollider(RAPIER.ColliderDesc.cuboid(p.l/2,.06,.03).setTranslation(-p.l/2,0,.24).setCollisionGroups((G.STATIC<<16)|(G.ALL&~G.CAR&~G.DEBRIS)),p.b);p.h=x.handle;W.phys.map.set(p.h,p.ent||={t:'gate',snd:'wood',m:'wood',hp:50,hit:(dmg,at,d)=>{W.fx.splinters(at,5,[.8,.78,.7],.1,2,d);W.sfx.impact('wood',.7,{p:at});if((p.ent.hp-=dmg)<=0)this.snap(c,p,d,5);}});}}else this.unsolid(p);
    if(c.u<.75)for(const v of W.cars){if(v.frozen||abs(v.pos.x-p.x)>12||abs(v.pos.z-p.z)>12)continue;const lv=v.body3.linvel(),s=hypot(lv.x,lv.z);if(s<.7)continue;const dx=v.pos.x-p.x,dz=v.pos.z-p.z,cs=cos(p.yaw),sn=sin(p.yaw),x=dx*cs-dz*sn,z=dx*sn+dz*cs-.24,q=2*(v.q.x*v.q.z+v.q.w*v.q.y),y=atan2(q,1-2*(v.q.x*v.q.x+v.q.y*v.q.y))-p.yaw,ex=(abs(cos(y))*v.size[0]+abs(sin(y))*v.size[2])/2,ez=(abs(cos(y))*v.size[2]+abs(sin(y))*v.size[0])/2,reach=p.l*cos(c.u*1.45);if(abs(z)<ez&&x-ex<-.1&&x+ex>-reach){this.snap(c,p,D.set(lv.x/s,.2,lv.z/s).clone(),s);W.hurtCar(v,6+s,A.set(p.x-cs*p.l*.4,p.y+1,p.z+sn*p.l*.4).clone(),D.clone().negate());}}}
  snap(c,p,d,s){const W=this.W;p.broken=1;if(p.ent)p.ent.hp=50;this.unsolid(p);this.pose(c);W.log.push(['gate broken']);for(const u of[.25,.55,.85]){A.set(p.x-cos(p.yaw)*p.l*u,p.y+1.05,p.z+sin(p.yaw)*p.l*u);W.fx.splinters(A.clone(),7,[.85,.82,.75],.5,2+s*.4,d);W.fx.chips(A.clone(),5,[.65,.1,.08],.06,2+s*.4,d);}W.sfx.breakSnd('wood',1.1,{p:[A.x,A.y,A.z]});}
  unsolid(p){if(!p.b)return;this.W.phys.map.delete(p.h);this.W.phys.w.removeRigidBody(p.b);p.b=null;}
  pose(c){for(const p of c.posts){const i=this.posts.indexOf(p);if(p.broken)M.makeScale(0,0,0);else{const e=c.u*c.u*(3-2*c.u);M.makeRotationY(p.yaw).setPosition(p.x,p.y+1.05,p.z);M.multiply(p.m0.makeTranslation(0,0,.24));M.multiply(p.m0.makeRotationZ(-e*1.45));M.multiply(p.m0.makeScale(p.l,1,1));}this.arms.setMatrixAt(i,M);}this.arms.instanceMatrix.needsUpdate=true;}
  // the red lights: one, then the other
  lamp(force){const f=floor(this.t*1.9)&1,C=this.cc||=[new THREE.Color(9,.5,.25),new THREE.Color(.05,.004,.003)];for(const c of this.cross){const k=c.on?1+f:0,gone=c.posts.reduce((a,p,i)=>a|(p.gone?1<<i:0),0),w=k+gone*8;if(w===c.was&&!force)continue;c.was=w;for(const p of c.posts){const i=this.posts.indexOf(p);for(let j=0;j<4;j++)this.lit.setColorAt(i*4+j,k&&!p.gone&&((j%2)^(j>1?1:0))===f?C[0]:C[1]);if(p.gone){M.makeScale(0,0,0);for(let j=0;j<4;j++)this.lit.setMatrixAt(i*4+j,M);this.lit.instanceMatrix.needsUpdate=true;}if(p.lamp)p.lamp.on=k&&!p.gone?1:0;}this.lit.instanceColor.needsUpdate=true;}}

  // ---- the boards at the stations and their clocks
  boards(){
    if(typeof document==='undefined'||!document.createElement)return;const W=this.W,mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return{c,t,g:c.getContext('2d')};};this.face=mk(256,256);const m=t=>patch(new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.35,roughness:.5}),'plain');const fm=m(this.face.t);
    this.st=HALTS.map((h,i)=>{const find=k=>TOWN.props.filter(p=>p.k===k).sort((a,b)=>hypot(a.p[0]-L.at(h.s).x,a.p[2]-L.at(h.s).z)-hypot(b.p[0]-L.at(h.s).x,b.p[2]-L.at(h.s).z))[0],o=mk(512,360),sh=find('stationshed'),ck=find('stationclock'),grp=new THREE.Group();const at=(p,mesh,x,y,z,turn=0)=>{mesh.position.set(x,y,z).applyAxisAngle(UP,p.yaw).add(A.set(...p.p));mesh.rotation.y=p.yaw+turn;grp.add(mesh);return mesh;};
      const bd=at(sh,new THREE.Mesh(new THREE.PlaneGeometry(1.4,.985),m(o.t)),-1.35,1.55,-.92);const f=[at(ck,new THREE.Mesh(new THREE.CircleGeometry(.33,32),fm),0,3.15,.106),at(ck,new THREE.Mesh(new THREE.CircleGeometry(.33,32),fm),0,3.15,-.106,PI)];grp.visible=false;this.scene.add(grp);const p=L.at(h.s);return{h,i,o,grp,bd,f,sh,ck,x:p.x,z:p.z,said:''};});}
  hour(){const H={morning:[7,10,380],day:[10,18,690],dusk:[18,21,210],night:[21,29,275],dawn:[29,31,105]}[this.W.time]||[12,13,600];return(H[0]+(H[1]-H[0])*min(1,(this.W.clock?.t||0)/H[2]))%24;}
  paint(s){const g=s.o.g,t=this.trains[0],e=this.eta(s.i),others=HALTS.map((_,k)=>HALTS[(s.i+1+k)%HALTS.length].name).slice(0,-1),h=this.hour(),mm=floor(h%1*60),say=e===null?'NO SERVICE':e===0?t.dwell<4?'LEAVING':'NOW BOARDING':e<45?'ARRIVING':floor(e/60+.5)<=1?'IN 1 MINUTE':`IN ${floor(e/60+.5)} MINUTES`,key=say+floor(h)+mm;
    if(key===s.said)return;s.said=key;g.fillStyle='#efe6cb';g.fillRect(0,0,512,360);g.fillStyle='#24443a';g.fillRect(0,0,512,74);g.fillStyle='#f3e7c4';g.textAlign='center';g.textBaseline='middle';const F='Georgia,"Times New Roman",serif';g.font=`700 40px ${F}`;g.fillText(s.h.name,256,39);g.fillStyle='#2a2620';g.font=`italic 600 25px ${F}`;g.fillText('Passenger train to',256,104);g.font=`700 30px ${F}`;g.fillText(others.join('  and  '),256,142,480);g.fillStyle='#8c2418';g.font=`700 52px ${F}`;g.fillText(say,256,214,480);g.strokeStyle='#b8a888';g.lineWidth=2;g.beginPath();g.moveTo(30,262);g.lineTo(482,262);g.stroke();g.fillStyle='#4a4337';g.font=`600 22px ${F}`;g.fillText('Stand behind the yellow line',256,292,480);g.fillText('Freight trains pass without stopping',256,325,480);s.o.t.needsUpdate=true;}
  clock(){const h=this.hour(),k=floor(h*60);if(k===this.ck)return;this.ck=k;const g=this.face.g;g.fillStyle='#f6f1df';g.fillRect(0,0,256,256);g.translate(128,128);g.strokeStyle=g.fillStyle='#1d1c1a';for(let i=0;i<60;i++){g.save();g.rotate(i*PI/30);g.fillRect(i%5?-1.5:-4,-122,i%5?3:8,i%5?9:24);g.restore();}for(const[a,l,w]of[[h/12*2*PI,62,12],[h%1*2*PI,96,8]]){g.save();g.rotate(a);g.fillRect(-w/2,-l,w,l+16);g.restore();}g.beginPath();g.arc(0,0,10,0,7);g.fill();g.setTransform(1,0,0,1,0,0);this.face.t.needsUpdate=true;}

  // ---- what need not be exact
  update(dt){
    const W=this.W,C=W.cam.position,E_=W.drive?.pos||W.player.p;if((this.un=(this.un||0)+1)%6===0||this.un<3){const near=L.near(C.x,C.z);this.far=!near||near.d<-1200;this.show.update(C);this.ground(E_);if(this.un%30===0)for(const p of this.posts){const g=hypot(p.x-C.x,p.z-C.z)<120?this.felled(p):p.gone;if(!!g!==!!p.gone){p.gone=g?1:0;if(g){p.broken=1;const c=this.cross.find(c=>c.c===p.cr);this.pose(c);}}}}
    if(this.off)return;this.lamp();
    if(this.st&&this.un%20===0){let any=0;for(const s of this.st){const d=hypot(s.x-C.x,s.z-C.z),v=s.grp.visible=d<110;if(!v)continue;any=1;if(d<60)this.paint(s);if(this.un%60===0){const S=W.stream?.props;if(S){s.r1||=S.find(q=>q.p.src===s.sh);s.r2||=S.find(q=>q.p.src===s.ck);s.bd.visible=!(s.r1?.hurt||s.r1?.B?.dead);for(const f of s.f)f.visible=!(s.r2?.hurt||s.r2?.B?.dead);}}}if(any)this.clock();}
    for(const t of this.trains)this.sound(t,dt);
    const m=this.mine;if(m){this.dials(dt);W.ui?.setSpeed(m.t.v*2.237,m.br>.1?'B':m.pow>.02?String(Math.ceil(m.pow*8)):'N',m.pow);}
  }
  // what one stands on: the ballast, the bridges
  ground(E){const W=this.W,w=W.phys.w,o=L.near(E.x,E.z),n=Math.ceil(L.len/PIECE),want=new Set();if(o&&abs(o.d)<70){const i=floor(o.s/PIECE);for(let k=-2;k<=2;k++)want.add((i+k+n)%n);}for(const[i,b]of this.solid)if(!want.has(i)){for(const h of b.hs)W.phys.map.delete(h);w.removeRigidBody(b.b);this.solid.delete(i);}
    for(const i of want){if(this.solid.has(i))continue;const b=w.createRigidBody(RAPIER.RigidBodyDesc.fixed()),hs=[],S=solids(L,i);for(const c of L.spans)if(floor(c.s/PIECE)===i)S.push(...deepSolids(L,c,(x,z)=>W.ter.h(x,z)));for(const[s,p,y,k,m]of S){Q.setFromAxisAngle(UP,y).multiply(QX.setFromAxisAngle(XA,k));const x=w.createCollider(RAPIER.ColliderDesc.cuboid(...s).setTranslation(...p).setRotation(Q).setFriction(.9).setCollisionGroups((G.STATIC<<16)|G.ALL),b);W.phys.map.set(x.handle,ENT[m]);hs.push(x.handle);}this.solid.set(i,{b,hs});}}
  hush(t){for(const k in t.snd)t.snd[k].stop?.(.4);t.snd={};}
  sound(t,dt){const W=this.W,S=t.snd,d=t.near_?.d??1e9,v=t.v;if(d>HEAR){if(S.run)this.hush(t);return;}const lp=W.sfxRaw?.loop;if(!lp)return;
    if(!S.run){const n=t.cars[0].p,o=x=>W.sfxRaw.loop(x,{p:[n.x,n.y+2,n.z],v:.0001,rate:1});S.run=o('loco_run');S.roll=o('rail_roll');S.sq=o('rail_squeal');}
    const a=t.cars[0].p,c=t.near_.c.p,k=cl(v/18,0,1.3),u=t.s%SIDE,bend=u>STR||u<t.len;t.loud+=((t.pull?1:.25)-t.loud)*min(1,dt*1.5);const inn=W.aboard?.on?.t===t?.55:1;S.run?.set?.({p:[a.x,a.y+2.2,a.z],v:(.45+.55*t.loud)*inn,rate:.85+.3*t.loud+.12*k});S.roll?.set?.({p:[c.x,c.y+.5,c.z],v:min(1,k*1.1)*inn,rate:.7+.38*k});const q=(bend&&v>5?cl((v-5)/12,.12,.8):0)+(t.brake&&v>.4&&v<7?.35:0);t.sq=(t.sq||0)+(q-(t.sq||0))*min(1,dt*2);S.sq?.set?.({p:[c.x,c.y+.4,c.z],v:max(.0001,t.sq*inn),rate:.85+.25*k});
    // the joints of the rails, 12 m apart, under the nearest car: once for each bogie
    if(d<60&&v>.8){const n=t.near_,s=on(t.s-n.c.mid),b=n.c.I.base;for(const e of[-1,1]){const j=floor((s+e*b)/12);n.c.j||=[];if(n.c.j[e+1]!==j){const w=n.c.j[e+1];n.c.j[e+1]=j;if(w!==undefined&&t.near_.i===t.cl)W.sfx.play('rail_clack',{p:[c.x,c.y+.4,c.z],v:cl(.25+k*.6,0,.9)*inn,rate:.92+random()*.14});}}t.cl=n.i;}
    if(t.brake&&v>6&&(t.em>0||this.mine?.t===t&&this.mine.br>.8)&&d<160){const c=t.cars[floor(random()*t.cars.length)],s=random()<.5?-1:1;t.world(t.cars.indexOf(c),A.set(s*.76,.1,(random()<.5?-1:1)*c.I.base+(random()-.5)*2),B);W.fx.sparks(B,5,4);}
    // horn: before a crossing, bell when it comes to a stop
    if(this.mine?.t!==t){if(v>4)for(const c of L.pass){const g=on(c.s-c.w/2-t.s);if(g>L.len/2)continue;if(t.K.stops&&on(HALTS[t.next].at-t.s)<g)continue;for(const[m,x]of[[v*9.5,1],[v*3,2]]){const id=c.s*4+x;if(g<m&&g>m-v*1.5&&t.tooted!==id){t.tooted=id;this.say(t,'train_horn',.95);}}}if(t.K.stops){const g=on(HALTS[t.next].at-t.s);if(g<70&&g>20&&t.rung!==t.next&&t.dwell<=0){t.rung=t.next;this.say(t,'train_bell',.8);}if(t.dwell>0)t.rung=-1;}}}
  // headlamps, burning day and night as on any railway. Far off they are drawn a little larger, or a train that comes would show none
  eyes_(){const m=this.eyes=new THREE.InstancedMesh(new THREE.CircleGeometry(.09,14),new THREE.MeshBasicMaterial({color:new THREE.Color(9,8.2,6.6)}),this.trains.length*4);m.frustumCulled=false;this.scene.add(m);return m;}
  draw(a){const W=this.W;if(this.eyes)this.eyes.visible=!this.off;if(this.off)return;const eye=this.eyes||this.eyes_();{const C=W.cam.position;let n=0;for(const t of this.trains){const c=t.cars[0];if(hypot(c.p.x-C.x,c.p.z-C.z)>940)continue;t.lit=n;n+=4;}eye.count=n;}
    const night=!/day|morning/.test(W.time);for(const t of this.trains){t.draw(a);{const c=t.cars[0],g=c.g,C=W.cam.position,d=hypot(c.p.x-C.x,c.p.z-C.z);if(d<=940){const s=max(1,d/110);Q.setFromAxisAngle(UP,PI).premultiply(g.quaternion);for(let j=0;j<4;j++){const e=j%2?1:-1;A.set(j<2?e*.15:e*.55,j<2?4.02:1.75,j<2?-5.31:-7.57).applyQuaternion(g.quaternion).add(g.position);M.compose(A,Q,D.set(s*(j<2?1:.8),s*(j<2?1:.8),1));eye.setMatrixAt(t.lit+j,M);}}}const l=this.lamps[t.i];if(l){const c=t.cars[0],n=night&&t.near_?.d<260;l.on=n?1:0;if(n){A.set(0,3.2,-c.I.size[2]/2-.15).applyQuaternion(c.g.quaternion).add(c.g.position);B.set(0,-.07,-1).applyQuaternion(c.g.quaternion);l.x=A.x;l.y=A.y;l.z=A.z;l.dx=B.x;l.dy=B.y;l.dz=B.z;l.i=620;}}}eye.instanceMatrix.needsUpdate=true;this.seatPose(a);}

  // ---- the player in it
  board(t,i,x,z,cab){const W=this.W,P=W.player;if(W.drive||!W.aboard)return;W.sfx.play('door_glass_open',{v:.5});if(cab){W.ui?.selectSlot?.(0,true);W.aboard.board(t,0,SEAT.x,SEAT.z);W.aboard.sit(SEAT);W.aboard.on.back=[SEAT.x,SEAT.z];P.pitch=-.06;t.dwell=0;t.em=0;this.mine={t,pow:0,br:0};W.ui?.setDriving?.(true,1);this.desk();W.ui?.tip?.('train',[['W','more power'],['S','brake'],['H','horn'],['V','next view'],['E','get off']]);}
    else{W.aboard.board(t,i,x,z);P.yaw=t.cars[i].yaw+(x>0?PI/2:-PI/2);}}
  // what the driver has before them: four dials that tell the truth, and a lever for each hand
  get cab(){const m=this.mine,W=this.W;return m&&W.aboard?.on?.sit&&!W.third?.on&&W.play&&!W.tour?this.hold(m.t.cars[0]):null;} // for viewmodel.js: arms and legs of whoever sits here
  hold(c){const h=this.hand||={seat:[.85,2.75,SEAT.z,c.I.floor,c.I.floor+.6],steerM:new THREE.Matrix4(),steerR:.1,grips:(d,_,o)=>this.knob(d,o)};h.group=c.g;return h;}
  knob(d,o){const a=this.lean[d>0?1:0];return o.set(d>0?1.35:.35,2.52+.36*cos(a),-4.42+.36*sin(a));}
  desk(){const c=this.mine.t.cars[0];this.lean=[.1,.42];if(!this.dash&&typeof document!=='undefined'&&document.createElement){
      const G_=this.dash=new THREE.Group(),v=document.createElement('canvas');v.width=720;v.height=400;const g=v.getContext('2d');g.fillStyle='#7f8583';g.fillRect(0,0,720,400);g.textAlign='center';g.textBaseline='middle';
      [['SPEED','mph',80,20],['POWER','notch',8,2],['BRAKE','psi',80,20],['AIR','psi',160,40]].forEach(([n,u,m,st],i)=>{const x=112+i*165.3,y=142;g.fillStyle='#2b2e30';g.beginPath();g.arc(x,y,76,0,7);g.fill();g.fillStyle='#efede2';g.beginPath();g.arc(x,y,68,0,7);g.fill();g.fillStyle='#17191a';for(let k=0;k<=20;k++){const a=(k/20-.5)*1.5*PI;g.save();g.translate(x,y);g.rotate(a);g.fillRect(k%5?-1:-2.5,-65,k%5?2:5,k%5?8:14);g.restore();if(k%5===0){g.font='700 15px Arial,sans-serif';g.fillText(String(m*k/20),x+sin(a)*40,y-cos(a)*40);}}g.font='700 12px Arial,sans-serif';g.fillText(u,x,y+22);g.fillStyle='#22282b';g.fillRect(x-46,28,92,24);g.fillStyle='#f1efe6';g.font='700 17px Arial,sans-serif';g.fillText(n,x,41);});
      ['#a3140f','#3fae6a','#d9801a','#d8d4c8','#d8d4c8','#a3140f'].forEach((q,i)=>{const x=110+i*100;g.fillStyle='#2b2e30';g.beginPath();g.arc(x,320,20,0,7);g.fill();g.fillStyle=q;g.beginPath();g.arc(x,320,14,0,7);g.fill();});
      const t=new THREE.CanvasTexture(v);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const f=new THREE.Mesh(new THREE.PlaneGeometry(.9,.5),patch(new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.12,roughness:.5}),'plain'));f.receiveShadow=true;
      // the slope of the desk as tools/craft/rail.py makes it
      const p=new THREE.Group();p.position.set(.85,2.6,-4.62);p.rotation.x=-.6;f.position.z=.053;p.add(f);const need=new THREE.BoxGeometry(.0055,.082,.003).translate(0,.028,0),nm=new THREE.MeshStandardMaterial({color:0xb3231c,roughness:.5});patch(nm,'plain');this.need=[0,1,2,3].map(i=>{const q=new THREE.Mesh(need,nm);q.position.set(-.31+i*.2066,.0725,.0565);p.add(q);return q;});G_.add(p);
      const dark=patch(new THREE.MeshStandardMaterial({color:0x2a2d2f,roughness:.5,metalness:.4}),'plain'),red=patch(new THREE.MeshStandardMaterial({color:0x8f1d1a,roughness:.35}),'plain'),blk=patch(new THREE.MeshStandardMaterial({color:0x141516,roughness:.35}),'plain');this.lever=[.35,1.35].map((x,i)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(.075,.94,.24),dark);b.position.set(x,2.05,-4.46);const l=new THREE.Group();l.position.set(x,2.52,-4.42);const r=new THREE.Mesh(new THREE.CylinderGeometry(.009,.012,.33,8).translate(0,.165,0),dark),k=new THREE.Mesh(new THREE.CapsuleGeometry(.0155,.075,4,10).translate(0,.36,0),i?blk:red);r.castShadow=k.castShadow=true;l.add(r,k);G_.add(b,l);return l;});}
    if(this.dash){c.g.add(this.dash);this.dash.visible=true;}}
  dials(dt){const m=this.mine,k=min(1,dt*7),L_=this.lean;L_[0]+=(.1+.5*m.br-L_[0])*k;L_[1]+=(.42-.75*m.pow-L_[1])*k;if(!this.dash)return;const N=this.need,set=(i,v)=>{N[i].rotation.z=-(cl(v,0,1)-.5)*1.5*PI;};set(0,m.t.v*2.237/80);set(1,m.pow);this.air=(this.air??.8)+((m.br>.05?.68:.82)-(this.air??.8))*min(1,dt*.4);this.psi=(this.psi||0)+(m.br*.9-(this.psi||0))*k;set(2,this.psi);set(3,this.air);for(let i=0;i<2;i++)this.lever[i].rotation.x=L_[i];}
  leave(){const m=this.mine;if(!m)return;this.mine=null;if(this.dash){this.dash.visible=false;}m.t.lost=0;this.plan(m.t);this.W.ui?.setDriving?.(false);}
  // back to the timetable: the next station it can still stop at
  plan(t){if(!t.K.stops)return;let b=1e9;HALTS.forEach((h,i)=>{let d=on(h.at-t.s);if(d>L.len-4&&t.v<1)d=0;if(d<b&&(d>t.v*t.v/1.5||t.v<.5)){b=d;t.next=i;}});}
  // where one comes down beside car i, on side sd (+1 the town)
  beside(t,i,z,sd,out=new V3()){const c=t.cars[i],s=on(t.s-c.mid-z*(c.flip?-1:1)),h=L.haltAt(s,-.3),br=L.spanAt(s,1),y=L.y(s),d=(c.flip?-1:1)*sd;t.world(i,A.set(d*(h&&sd>0?2.45:br?1.98:2.3),0,z),out);out.y=h&&sd>0?y+1.27:br?y-.15:max(this.W.ter.h(out.x,out.z),y-.6)+.04;return out;}
  getOff(z,sd){const W=this.W,P=W.player,o=W.aboard.on;if(!o)return;const t=o.t,v=t.v,c=t.cars[o.i],f=E.set(0,0,-1).applyQuaternion(c.q).multiplyScalar(c.flip?-1:1).clone(),at=this.beside(t,o.i,z,sd,new V3());this.leave();W.aboard.leave(at);W.phys.ground?.([P.p],1);W.sfx.play('door_metal_close',{v:.5});if(v>.5){P.v.set(f.x*v*.8,1.2,f.z*v*.8);P.gr=false;}W.log.push(['off train',+v.toFixed(1)]);if(v>4.5){W.shake(cl(v*.04,.1,.8),P.p);W.hurt((v-4)*.062,null,'train');}}
  uses(c){
    if(this.off)return;const W=this.W,P=W.player,O=W.aboard?.on;if(!W.aboard||W.drive||W.sled?.on||W.horses?.on)return;const look=W.cam.getWorldDirection(D),ahead=B.copy(W.cam.position).addScaledVector(look,1).clone();
    if(O){if(!this.trains.includes(O.t))return;const t=O.t,k=t.cars[O.i],v=t.v,yes=v>4.5?'Jump off (fast)':v>1.2?'Jump off':'Get off';
      if(O.sit){if(this.mine)c(ahead,yes,()=>this.getOff(SEAT.z,this.side(t,0,SEAT.z)),.3,.5);else c(ahead,'Stand up',()=>W.aboard.sit(null),.3,.5);return;}
      const h=v<1.2&&L.haltAt(on(t.s-k.mid-O.z));for(const z of DOORS)if(abs(O.z-z)<1.3)for(const sd of[-1,1]){if(h&&sd*(k.flip?-1:1)<0)continue;c(t.world(O.i,A.set(sd*1.35,k.I.floor+1.35,z),new V3()),yes,()=>this.getOff(z,sd*(k.flip?-1:1)),.75,-.2);}
      let b=null;for(let i=0;i<18;i++){const z=ROW(i);if(b===null||abs(O.z-.35-z)<abs(O.z-.35-b))b=z;}if(abs(O.z)<9)for(const z of[b,b-.98,b+.98])if(z>-8.3&&z<8.6)for(const s of[-1,1])c(t.world(O.i,A.set(s*.88,k.I.floor+.55,z),new V3()),'Sit down',()=>{const from=[O.x,O.z];W.aboard.sit({x:s*.88,z:z+.02,yaw:-s*.5/* half to the window, not at the back of the next seat */,dy:0,eye:1.13,floor:0});O.back=from;W.sfx.step?.('fabric',{});},.42);
      return;}
    if(this.ride&&this.ride.c.k!=='loco'||P.hp<=0)return;for(const t of this.trains){if((t.near_?.d??99)>16||t.v>1.6&&this.ride?.t!==t)continue;for(let i=0;i<t.cars.length;i++){const k=t.cars[i];if(abs(k.p.x-P.p.x)>14||abs(k.p.z-P.p.z)>14)continue;const l=t.local(i,P.p,new V3()),s=l.x<0?-1:1;
        if(k.k==='coach')for(const z of DOORS)c(t.world(i,A.set(s*1.5,k.I.floor+1.2,z),new V3()),'Board the train',()=>this.board(t,i,s*.75,z),.85,-.1);
        else if(k.k==='loco'&&!W.net?.on)c(t.world(i,A.set(s*1.5,l.y>1?3:2.2,SEAT.z-.2),new V3()),'Drive the train',()=>this.board(t,i,0,0,1),1,-.1);}}}
  // to the platform if there is one, else to the side of the town, on which the roads and the paths are
  side(){return 1;}
  horn(d){if(!this.mine)return false;if(d)this.say(this.mine.t,'train_horn',1);return true;}
  // for third.js: how one sits, in a car's own space
  seatPose(){const O=this.W.aboard?.on;if(!O?.sit||!this.trains.includes(O.t)){this.sat=null;return;}const c=O.t.cars[O.i],s=this.sat||={seat:[0,0,0,0,0],group:null,cab:0};s.group=c.g;s.cab=this.mine?1:0;s.yaw=c.yaw;s.seat[0]=O.sit.at??O.sit.x;s.seat[2]=O.sit.z;s.seat[3]=c.I.floor+(O.sit.dy||0);s.seat[4]=s.seat[3]+(s.cab?.62:.53);s.seat[1]=s.seat[4]+.7;if(s.cab){const h=this.hold(c);s.steerM=h.steerM;s.steerR=h.steerR;s.grips=h.grips;}else s.steerM=null;}
  // the line, the stations and the trains on the town's map
  map(g,X,Z,k,w){const F='"Nunito Sans",Arial,sans-serif',run=()=>{g.beginPath();for(let s=0;s<=L.len+1;s+=s%SIDE>STR?12:60){const p=L.at(s);g.lineTo(X(p.x),Z(p.z));}g.closePath();};g.save();g.setLineDash([]);g.strokeStyle='#4a4438';g.lineWidth=cl(3*k,3,7);run();g.stroke();g.strokeStyle='#efe7d2';g.lineWidth=cl(1.6*k,1.4,4);g.setLineDash([cl(9*k,5,14),cl(9*k,5,14)]);run();g.stroke();g.setLineDash([]);
    if(!this.off)for(const t of this.trains){g.strokeStyle=t.K.stops?'#a8261c':'#2b4a63';g.lineWidth=cl(5*k,5,11);g.beginPath();for(let s=0;s<=t.len;s+=6){const p=L.at(t.s-s);g[s?'lineTo':'moveTo'](X(p.x),Z(p.z));}g.stroke();}
    g.textAlign='center';g.textBaseline='middle';for(const h of HALTS){const p=L.at(h.s),a=X(p.x),c=Z(p.z);g.fillStyle='#fff';g.strokeStyle='#4a4438';g.lineWidth=2;g.beginPath();g.arc(a,c,cl(5*k,4,8),0,7);g.fill();g.stroke();if(k<.2)continue;const n=h.name[0]+h.name.slice(1).toLowerCase().replace(/ ./g,s=>s.toUpperCase())+' Station',q=L.at(h.s),x=a-(-q.dz)*0+(-q.dz)*78*(abs(q.dz)>.5?1:0),y=c+q.dx*17*(abs(q.dx)>.5?1:0);g.font=`700 12px ${F}`;g.strokeStyle='rgba(250,245,230,.92)';g.lineWidth=3.4;g.lineJoin='round';g.strokeText(n,x,y);g.fillStyle='#3a352b';g.fillText(n,x,y);}g.restore();}
}
const XA=new V3(1,0,0),QX=new THREE.Quaternion(),ENT={gravel:{t:'track',snd:'dirt',m:'gravel'},wood_worn:{t:'track',snd:'wood',m:'wood_worn'},metal:{t:'track',snd:'metal',m:'metal'},concrete:{t:'track',snd:'concrete',m:'concrete'}};
function mergeAll(P){let n=0;for(const g of P)n+=g.attributes.position.count;const o=new THREE.BufferGeometry();for(const k of['position','normal','color']){const a=new Float32Array(n*3);let i=0;for(const g of P){a.set(g.attributes[k].array,i);i+=g.attributes[k].array.length;}o.setAttribute(k,new THREE.BufferAttribute(a,3));}return o;}
