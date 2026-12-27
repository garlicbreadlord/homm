// Everything that can burn or blow up: cars, pumps and their tank, propane, gas, cans, drums, paint, transformers, hydrants, fireworks,
// and the fire that spreads from them. A thing is known by its pieces (kindOf); it becomes a source when something happens to it.
// Sources go 1 leaking (hiss, spray) -> 2 burning (flames, the warning) -> 3 done. Blasts wait in this.q and go off one at a time.
//   W.fuel.hit(e,dmg,point,dir)  loosed(e,d,power)  shock(e,f)  wreck(v)  ignite(p,{e,s,life})  boom(type,p,r,power)  reset()
import * as THREE from 'three';
import {ownGeo} from './dent.js';
import {patch} from './shaders.js';
const V3=THREE.Vector3,R=(a,b)=>a+Math.random()*(b-a),cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,hyp=Math.hypot,A=new V3(),B0=new V3(),Q=new THREE.Quaternion(),Q1=new THREE.Quaternion(),UP=new V3(0,1,0),ZERO={x:0,y:0,z:0};
// hp: what it takes before it leaks. leak, burn: seconds. type, r, k: the blast. fire: seconds the place burns on. hose: how the leak looks
export const KINDS={
  pump:{hp:42,leak:[1.4,2.4],burn:[2,3.4],type:'fuel',r:5.4,k:1,fire:18,hose:'fuel',s:1.1},
  tank:{hp:1e9,leak:[.1,.1],burn:[1.7,2.4],type:'fuel',r:13,k:1.5,fire:30,s:1.7},
  propane:{hp:60,leak:[1.2,2.4],burn:[4,6.5],type:'propane',r:9.5,k:1.35,fire:12,hose:'jet',s:1.3},
  cylinder:{hp:16,leak:[.5,1.3],burn:[1.6,3.2],type:'propane',r:4.6,k:.95,fire:4,hose:'jet',s:.7},
  cage:{hp:24,leak:[.7,1.4],burn:[1.8,3],type:'propane',r:4.6,k:.95,fire:6,hose:'jet',s:.9,again:6},
  grill:{hp:28,leak:[.7,1.6],burn:[1.6,3],type:'propane',r:3.8,k:.8,fire:7,hose:'jet',s:.7},
  kettle:{hp:40,leak:[.1,.2],burn:[2,4],type:'ember',r:0,k:0,fire:5,s:.5},
  can:{hp:9,leak:[.8,1.8],burn:[1.2,2.8],type:'fuel',r:3.2,k:.7,fire:12,hose:'fuel',s:.6},
  mower:{hp:30,leak:[1,2],burn:[2,4],type:'fuel',r:2.4,k:.5,fire:8,hose:'fuel',s:.5},
  drum:{hp:34,leak:[1,2.2],burn:[1.8,3.4],type:'fuel',r:4.6,k:.95,fire:16,hose:'fuel',s:.9},
  meter:{hp:18,leak:[1.4,2.6],burn:[3.5,6],type:'gas',r:4,k:.85,fire:6,hose:'jet',s:.8},
  stove:{hp:38,leak:[2.6,4.6],burn:[0,0],type:'gas',r:5.2,k:1,fire:9,hose:'gas',s:.8},
  paint:{hp:5,leak:[0,.1],burn:[.5,1.8],type:'paint',r:1.5,k:.32,fire:5,s:.35},
  aerosol:{hp:5,leak:[.2,.5],burn:[.3,1.4],type:'aerosol',r:2,k:.4,fire:3,hose:'puff',s:.35,again:3},
  transformer:{hp:14,leak:[0,0],burn:[1.1,1.9],type:'electric',r:2.4,k:.35,fire:6,s:.6},
  extinguisher:{hp:12,leak:[.5,1.4],burn:[0,0],type:'powder',r:0,k:0,hose:'puff'},
  hydrant:{hp:95,leak:[16,20],burn:[0,0],type:'water',r:0,k:0,hose:'water'},
  fireworks:{hp:8,leak:[.1,.3],burn:[3.6,5],type:'crackle',r:2.6,k:.35,fire:5,s:.5}};
const FK={pump:'pump',tanklid:'tank',stove:'stove',grill:'grill',gascan:'can',barrel:'drum',cylinder:'cylinder',cage:'cage',extinguisher:'extinguisher',gasmeter:'meter',fireworks:'fireworks',spraypaint:'aerosol',mower:'mower'},PK={propane:'propane',hydrant:'hydrant',grill:'kettle',mower:'mower'};
export const kindOf=p=>p.fu||(p.fk?FK[p.fk]:p.kind==='pole'?(p.m==='metal_painted'?'transformer':null):PK[p.kind])||null;
const BURNS=/^(wood|fabric|paper|foliage)$/,FEED={wood:1,fabric:1.6,paper:1.5,foliage:1.3};
// One dark material for every burnt car: soot, rust where the paint went, pale ash on top
const CHAR=()=>patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.94,metalness:.12,side:THREE.DoubleSide}),'plain',{},{},{key:'charred',vp:'varying vec3 vCh;varying float vCu;\n',vert:'vCh=position;vCu=normal.y;\n',fp:'varying vec3 vCh;varying float vCu;\nfloat chn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=vec4(0.,1.,57.,58.)+dot(i,vec3(1.,57.,113.));vec4 h=fract(sin(a)*43758.5),g=fract(sin(a+113.)*43758.5);vec4 m=mix(h,g,f.z);vec2 q=mix(m.xz,m.yw,f.x);return mix(q.x,q.y,f.y);}\n',
  nrm:'{float a_=chn(vCh*3.1)*.6+chn(vCh*9.7)*.4,b_=chn(vCh*23.)*.6+chn(vCh*51.)*.4;vec3 c_=mix(vec3(.012,.011,.010),vec3(.032,.029,.027),b_);c_=mix(c_,vec3(.105,.046,.020)*(.5+b_),smoothstep(.52,.70,a_)*.85);c_=mix(c_,vec3(.17,.165,.155),smoothstep(.55,.95,vCu)*smoothstep(.48,.72,b_*.5+a_*.5)*.6);diffuseColor.rgb=c_;gMetal*=smoothstep(.6,.4,a_);}\n'});

export class Fuel{
  constructor(W,h){this.W=W;this.h=h;this.src=new Map();this.q=[];this.fires=[];this.jets=[];this.spots=[];this.dark=[];this.t=0;this.gap=0;this.scan=0;this.flames=0;this.maxF=W.q.low?6:14;this.booms=[];this.tarred=0;
    this.char=CHAR();const g=new THREE.BoxGeometry(1,1,1),m=this.warm=new THREE.Mesh(g,this.char);m.scale.setScalar(.01);m.position.y=-80;m.castShadow=true;W.scene.add(m);/* so that the shader is ready before the first car burns */
    this.eng=new THREE.BoxGeometry(.62,.42,.66);W.fx.cam=W.cam;}
  // ---- sources
  find(e){const p=e.p;if(!p||!this.on())return null;if(e.t==='debris')return e.spent||!e.obj?null:e.src||this.make(kindOf(p),e.B,p.grp,null,e);const k=kindOf(p);if(!k||e.B?.out)return null;const key=e.B.key+':'+(p.fu||!p.grp?e.i:p.grp),s=this.src.get(key);return s||this.make(k,e.B,p.fu?null:p.grp,e,null,key);}
  on(){return!(this.W.creative?.on&&this.W.creative.calm);}
  make(k,B,g,e,d,key){if(!k)return null;const K=KINDS[k];const s={k,K,B,g,e,d,key:key||'d'+(this.n=(this.n||0)+1),hp:K.hp,st:0,t:0,left:K.again||0,at:new V3(),dir:null};if(d)d.src=s;this.src.set(s.key,s);this.where(s);return s;}
  // the middle of the thing, wherever it is by now
  where(s){if(s.d?.body){const t=s.d.body.translation();return s.at.set(t.x,t.y,t.z);}if(s.e&&!s.fix){s.fix=1;const es=s.g&&s.k!=='transformer'?s.B.grpEnts(s.g):[s.e];s.at.set(0,0,0);let w=0;for(const e of es){const v=Math.max(1e-4,e.p.s[0]*e.p.s[1]*e.p.s[2]);s.at.addScaledVector(e.wp,v);w+=v;}s.at.multiplyScalar(1/w);}return s.at;}
  hit(e,dmg,p,d){const s=this.find(e);if(!s||s.st===3)return;s.hp-=dmg;if(s.st===1&&dmg>=12&&s.K.hose&&!/water|puff/.test(s.K.hose)&&s.age>.25){s.t=Math.min(s.t,.08);return;}if(s.hp<=0&&!s.st)this.leak(s,p,d);}
  // it came loose as a whole: something heavy ran into it, or it is only being carried
  loosed(e,d,power){const s=this.src.get(e.B.key+':'+e.p.grp);if(s){if(s.k==='transformer'){return;}s.d=d;d.src=s;if(s.st===3)d.spent=1;}if(power>1&&!d.spent&&kindOf(d.p)){const q=s||this.find(d);if(q&&!q.st){q.hp-=power*34;if(q.hp<=0)this.leak(q,this.where(q));}}}
  // f 0..1: how hard a blast reaches it
  shock(e,f){const s=this.find(e);if(!s||s.st===3)return;s.hp-=f*260;if(s.hp>0)return;if(s.k==='hydrant'||s.k==='extinguisher'){if(!s.st)this.leak(s,this.where(s));return;}if(!s.st){s.age=0;s.st=2;s.t=R(.18,1.1);s.short=1;this.sound(s);}else s.t=Math.min(s.t,R(.12,.7));}
  heat(s,k){if(s.st||s.k==='hydrant')return;s.heat=(s.heat||0)+k;if(s.heat>2.6)this.burn(s);}
  leak(s,p,d){s.st=1;s.age=0;s.t=R(...s.K.leak);const c=this.where(s);if(p){s.off=new V3().subVectors(p,c);if(s.off.length()>1.6)s.off.setLength(.4);}else s.off=new V3(0,.2,0);
    const n=B0.set(s.off.x,0,s.off.z);if(n.lengthSq()<.004)n.set(d?-d.x:R(-1,1),0,d?-d.z:R(-1,1));s.dir=n.normalize().clone();s.dir.y=s.k==='propane'||s.k==='hydrant'?1.6:.35;s.dir.normalize();s.W0=s.K.hose;this.sound(s);
    if(s.k==='transformer'){this.burn(s);this.blackout(c,72);}
    if(s.k==='hydrant'){const w=this.W;w.sfx.breakSnd('metal',1,{p:c});s.at.y=w.ter.h(c.x,c.z)+.12;s.fix=1;s.water=1;if(s.e&&!s.e.dead)w.des.loose(s.e,c,{x:R(-.3,.3),y:1.4,z:R(-.3,.3)},2.4);s.d=null;}
    if(s.K.hose==='fuel')this.W.fx.decal(A.set(c.x+s.dir.x*.7,this.W.ter.h(c.x,c.z)+.014,c.z+s.dir.z*.7).clone(),UP,1.5,1);}
  burn(s){if(s.st===3)return;s.st=2;s.age=0;if(!s.dir){const a=R(0,6.283);s.dir=new V3(Math.cos(a),1.6,Math.sin(a)).normalize();} /* lit by a fire beside it, so there is no hole to point the flame */s.t=R(...s.K.burn);if(s.t>.2)this.W.sfx.play('whoosh',{p:this.where(s),v:cl(s.K.s,.4,1.4)});this.sound(s);if(s.t>1)this.W.people?.alarm(s.at,14);}
  sound(s){const n=s.st===3?null:s.st===1?{jet:'gas_hiss',gas:'gas_hiss',puff:'gas_hiss',fuel:'fuel_spray',water:'water_jet'}[s.K.hose]:s.k==='transformer'?'arc_loop':s.short?null:s.K.hose==='jet'?'gas_jet':'fire';if(s.ln===n)return;s.lp?.stop(.1);s.lp=n?this.W.sfxRaw.loop(n,{p:this.arr(s.at),v:cl(s.K.s||1,.5,1.6)}):null;s.ln=n;}
  arr(p){return[p.x,p.y,p.z];}
  step(s,dt){const W=this.W,fx=W.fx,c=this.where(s);s.age+=dt;s.t-=dt;const o=A.copy(c);if(s.off)o.add(s.off);const near=this.near(c,90),k=this.W.t*60|0;
    if(near&&s.st===1){const h=s.K.hose,d=s.dir;
      if(h==='fuel'&&k%2===0)fx.p(o,{x:d.x*R(2,3.4)+R(-.3,.3),y:d.y*R(2,4),z:d.z*R(2,3.4)+R(-.3,.3)},{size:R(.05,.1),grow:.8,life:R(.4,.7),col:[.62,.5,.24],a:.5,g:9,drag:.3});
      else if(h==='jet'&&k%2===0)fx.p(o,{x:d.x*R(4,6)+R(-.4,.4),y:d.y*R(4,6),z:d.z*R(4,6)+R(-.4,.4)},{size:.07,grow:5,life:R(.35,.6),col:[.85,.88,.9],a:.2,drag:3});
      else if(h==='gas'&&k%9===0)fx.p(o,{x:R(-.4,.4),y:R(.3,.9),z:R(-.4,.4)},{size:.3,grow:2,life:1.2,col:[.8,.84,.86],a:.07,drag:1});
      else if(h==='puff')fx.p(o,{x:d.x*R(3,6)+R(-1.2,1.2),y:R(.4,2.4),z:d.z*R(3,6)+R(-1.2,1.2)},{size:R(.12,.2),grow:5,life:R(.8,1.9),col:s.k==='aerosol'?[.4,.55,.8]:[.92,.92,.9],a:.4,drag:2.4});
      else if(h==='water'){const l=cl(s.t/4);for(let i=0;i<3;i++)fx.p(c,{x:R(-.7,.7),y:R(6.5,10.5)*(.35+.65*l),z:R(-.7,.7)},{size:R(.09,.17),grow:2.2,life:R(1.1,1.8),col:[.72,.8,.84],a:.4,g:9.8,drag:.25});if(k%4===0){const a=R(0,6.3);fx.p({x:c.x+Math.cos(a)*R(.4,1.8),y:c.y+.05,z:c.z+Math.sin(a)*R(.4,1.8)},{x:0,y:R(.4,1),z:0},{size:.3,grow:2,life:.5,col:[.8,.86,.88],a:.2,g:4});}if(k%20===0)this.douse(c,4.5);}
      if(s.d?.body&&/jet|puff/.test(h)&&k%3===0){W.des.free(s.d);const m=Math.min(30,s.d.mass)*.5;s.d.body.applyImpulseAtPoint({x:-d.x*m,y:Math.abs(d.y)*m*.6,z:-d.z*m},o,true);}
      if(h==='puff'&&k%10===0)this.douse(c,3);}
    if(near&&s.st===2&&!s.short){
      if(s.k==='transformer'){if(k%2===0)fx.arc(o,.5);if(k%6===0){W.flash(o,[.45,.65,1],R(120,420),22,.07);if(Math.random()<.4)W.sfx.play('arc',{p:o});}}
      else if(s.k==='fireworks'){if(k%5===0)this.rocket(o);}
      else if(s.K.hose==='jet'){const d=s.dir;this.flames+=.4;if(k%2===0)fx.jet(o,d,s.K.s,s.k==='meter'||s.k==='grill'?.5:.15);if(s.d?.body&&k%3===0){W.des.free(s.d);const m=Math.min(26,s.d.mass)*.7;s.d.body.applyImpulseAtPoint({x:-d.x*m,y:m*.35,z:-d.z*m},o,true);}}
      if(!s.fr&&s.k!=='transformer'){s.fr=this.ignite(c,{s:s.K.s,life:s.t+.3,src:s,gen:3});}}
    if(s.lp&&k%6===0)s.lp.set({p:this.arr(c)});
    if(s.t>0)return;if(s.st===1){if(s.k==='hydrant')this.done(s);else if(s.k==='extinguisher'){W.sfx.play('gas_burst',{p:c,v:.7});this.done(s);}else if(s.k==='stove')this.blow(s);else this.burn(s);}else this.blow(s);}
  done(s){s.st=3;this.sound(s);if(s.d)s.d.spent=1;if(s.fr)s.fr.src=null;this.src.set(s.key,s);}
  blow(s){if(s.queued)return;s.queued=1;s.st=2;s.t=9;this.later(0,()=>{s.queued=0;const c=this.where(s).clone(),K=s.K,W=this.W;if(K.r){let p=c.clone();if(s.k==='tank')p.y+=.5;if(s.k==='stove')p.y=Math.max(p.y+.5,c.y);this.boom(K.type,p,K.r*R(.94,1.08),K.k);}
      if(s.left>0){s.left--;s.t=R(.25,1);s.short=1;s.fr=null;if(s.left===0)s.short=0;else{s.off=new V3(R(-.4,.4),R(-.2,.4),R(-.2,.2));return;}}
      if(s.k==='kettle'){W.fx.sparks(c,26,5);W.sfx.play('whoosh',{p:c,v:.6});}if(s.k==='fireworks')for(let i=0;i<5;i++)this.later(R(.05,.7),()=>this.rocket(c));
      if(s.k==='transformer'&&s.e){W.fx.sparks(c,30,9);for(const e of s.B.grpEnts(s.g))if(!e.dead&&kindOf(e.p)==='transformer'){W.des.remove(e);W.des.spawnDebris({...e.p},e,[0,0,0],c,{x:R(-.3,.3),y:.1,z:R(-.3,.3)},1.2);}}
      this.done(s);if(K.fire)this.spill(c,K.fire,K.s,/fuel/.test(K.type)?3:1);if(s.k==='pump')this.chain(s,c);if(s.k==='tank')this.canopy(s);});}
  // burning fuel on the ground round the place
  spill(c,life,s,n){const g=this.W.ter.h(c.x,c.z),low=c.y-g<2.2;for(let i=0;i<n;i++){const a=i*2.2+R(0,1),r=i?R(.8,1.9)*s:0;this.later(.12+i*.13,()=>this.ignite({x:c.x+Math.cos(a)*r,y:low?g:c.y-.3,z:c.z+Math.sin(a)*r},{s:s*(i?.75:1.1),life:life*R(.6,1),gen:0}));}}
  // ---- the gas station: the next pump, and when two are gone the tanks below
  chain(s,c){const B=s.B;if(!B||s.d&&!B.grp)return;const seen=new Set(),L=[];B.ps?.forEach((p,i)=>{if(p.fk==='pump'&&!seen.has(p.grp)){seen.add(p.grp);const e=B.ent(i),q=this.find(e);if(q&&q!==s&&q.st!==3)L.push([hyp(e.wp.x-c.x,e.wp.z-c.z),q]);}});L.sort((a,b)=>a[0]-b[0]);
    if(L.length){const q=L[0][1];this.later(R(.45,1.1),()=>{if(q.st===3)return;if(q.st!==2)this.burn(q);q.t=Math.min(q.t,R(.5,1.3));});}
    B.pumpsGone=(B.pumpsGone||0)+1;if(B.pumpsGone<2||B.tankLit||B.L?.sv.tank)return;const i=B.ps.findIndex(p=>p.fk==='tanklid');if(i<0)return;B.tankLit=1;const t=this.find(B.ent(i));this.later(R(1.4,2.2)+L.length*.5,()=>{if(t.st)return;this.burn(t);this.W.shake(.5,t.at);this.W.sfx.play('explosion_far',{p:t.at,v:1});});}
  canopy(s){const B=s.B,W=this.W;if(B.L)B.L.sv.tank=1;const L=[];B.ps.forEach((p,i)=>{if((p.sup==='wall'&&p.p[2]>9&&p.s[1]>3||p.sup==='roof'&&p.p[2]>7.5)&&!B.isDead(i))L.push(B.ent(i));});L.sort((a,b)=>a.p.p[1]-b.p.p[1]);L.forEach((e,i)=>this.later(.25+i*.05+R(0,.1),()=>{if(!e.dead&&!e.B.out)W.des.break(e,e.wp,{x:R(-.3,.3),y:R(-.4,.3),z:R(-.3,.3)},1.2,i%4>0);}));}
  // ---- blasts wait their turn
  later(t,f){const q=this.q,x={at:this.t+t,f};let i=q.length;while(i>0&&q[i-1].at>x.at)i--;q.splice(i,0,x);}
  boom(type,p,r,k=1){const W=this.W;this.booms.push({t:this.t,type,x:p.x,z:p.z});if(this.booms.length>60)this.booms.shift();W.des.kind=type;W.des.blast(p,r,k);W.des.kind=null;this.gap=this.t+R(.07,.15);}
  rocket(c){const W=this.W,fx=W.fx,h=R(2.5,9),a=R(0,6.3),d=R(0,4),p={x:c.x+Math.cos(a)*d,y:c.y+h,z:c.z+Math.sin(a)*d},C=[[1,.25,.15],[.3,1,.35],[.35,.5,1],[1,.8,.3],[1,.4,.9]][Math.random()*5|0];for(let i=0;i<5;i++)fx.p({x:c.x+(p.x-c.x)*i/5,y:c.y+h*i/5,z:c.z+(p.z-c.z)*i/5},{x:0,y:1,z:0},{size:.08,grow:0,life:.3,col:[1,.8,.4],a:.8,k:1});this.later(.12,()=>{for(let i=0;i<20;i++){const u=R(0,6.3),v=R(-1,1),q=Math.sqrt(1-v*v)*5.5;fx.p(p,{x:Math.cos(u)*q,y:v*5.5,z:Math.sin(u)*q},{size:R(.07,.12),grow:0,life:R(.5,1.1),col:C,a:1,k:1,g:3,drag:1.8});}W.flash(p,C,160,18,.12);W.sfx.play('firework',{p,v:R(.6,1.1)});});}
  // ---- power cut round a transformer
  blackout(c,r){const W=this.W,L=[];for(const l of W.lamps)if(!l.dead&&hyp(l.x-c.x,l.z-c.z)<r)L.push(l);for(const B of W.buildings)if(!B.isProp)for(const l of B.lights)if(!l.dead&&!l.d.fire&&hyp(l.x-c.x,l.z-c.z)<r)L.push(l);for(const l of L){this.later(R(.1,.35),()=>this.power(l,0));this.later(R(.4,.55),()=>this.power(l,1));this.later(R(.6,1.1),()=>{this.power(l,0);if(!l.dead){l.dead=1;l.cut=1;this.dark.push(l);if(l.B?.L&&l.k)l.B.L.sv.lt[l.k]=0;}});l.was??=l.on;}
    for(const B of W.near||[])for(const u of B.uses)if(u.on&&/tv|radio|washer|jukebox/.test(u.t)&&hyp(u.wp.x-c.x,u.wp.z-c.z)<r){u.on=0;u.lp?.stop();u.lp=null;if(u.l)u.l.on=0;}this.W.sfx.play('power_down',{p:c,v:1});}
  power(l,on){if(l.gone)return;l.on=on?l.was:0;const B=l.B;if(l.lamp){if(B&&!B.out)for(let i=0;i<B.n;i++)if(B.ps[i].e>0&&!B.isDead(i))this.W.prims.setEmissive(B.ent(i).h,l.on?B.ps[i].e:0);}else this.h.glow(l);}
  // ---- fire
  near(p,r){const c=this.W.cam.position;return hyp(p.x-c.x,p.z-c.z)<r;}
  ignite(p,{e,s=.6,life=9,src,v,gen=0,at}={}){if(this.wetAt(p))return null;if(this.fires.length>=this.maxF){let o=null;for(const f of this.fires)if(!f.src&&!f.v&&(!o||f.life-f.t<o.life-o.t))o=f;if(!o||src==null&&!v&&gen>0)return null;this.out(o);}
    const W=this.W;if(W.rain>.4&&!v){const u=W.phys.ray({x:p.x,y:p.y+.4,z:p.z},{x:0,y:1,z:0},9,null);if(!u){life*=.35;gen+=2;}}
    const f={p:new V3(p.x,p.y,p.z),e,s,life,t:0,src,v,gen,at,em:Math.random(),sm:Math.random(),next:R(1.6,3.4),lp:null,l:null,base:null};if(e){e.lit=1;const h=e.h;if(h)f.base=h.b.d.slice(h.i*32+20,h.i*32+27);}this.fires.push(f);return f;}
  wetAt(p){return this.W.wet(p.x,p.y,p.z)>.1;}
  douse(c,r){for(let i=this.fires.length-1;i>=0;i--){const f=this.fires[i];if(f.p.distanceTo(c)<r){f.life=Math.min(f.life,f.t+.5);if(f.v)f.v.fire=Math.min(f.v.fire,.5);}}}
  out(f){const i=this.fires.indexOf(f);if(i<0)return;this.fires.splice(i,1);f.lp?.stop(.5);f.bl?.stop();f.bl=null;if(f.l){f.l.on=0;f.l.gone=1;const L=this.W.lights,j=L.indexOf(f.l);if(j>=0)L.splice(j,1);}if(f.src)f.src.fr=null;if(f.e)f.e.lit=0;}
  soot(f,k){const h=f.e?.h;if(!h||!f.base||f.e.dead)return;const o=h.i*32+20,d=h.b.d,m=1-.9*k;for(let i=0;i<3;i++){d[o+i]=f.base[i]*m;d[o+4+i]=f.base[4+i]*m;}this.W.prims.put(h,20,7);}
  burnStep(f,dt,i){const W=this.W,fx=W.fx;f.t+=dt;if(f.src)f.p.copy(this.where(f.src));if(f.v){if(!f.v.body3)return this.out(f);f.p.copy(f.at).applyQuaternion(f.v.q).add(f.v.pos);}if(f.e&&(f.e.dead||f.e.B.out)){if(f.e.B.out)return this.out(f);f.e.lit=0;f.e=null;f.life=Math.min(f.life,f.t+1.2);}
    const left=f.life-f.t;if(left<=0){this.spent(f);return this.out(f);}const k=Math.min(1,f.t/.7,left/2.2),s=f.s*(.45+.55*k),d=f.p.distanceTo(W.cam.position);if(d>120)return this.out(f);
    if(!f.bl){f.bl=fx.blaze(W.q.low?1:s*f.s>.2?3:2);f.wide=f.v?1.15:f.e?1:1.25;if(!f.v&&!f.e&&f.gen<9){const g=W.ter.h(f.p.x,f.p.z);if(Math.abs(g-f.p.y)<.3)fx.decal(B0.set(f.p.x,g+.012,f.p.z).clone(),UP,f.s*R(2.6,3.4),1);}}
    f.bl.set(f.p,f.s*1.25*(.4+.6*k),k,f.wide);
    f.em-=dt*(d>45?.8:2.4)*this.share;if(f.em<0&&k>.25){f.em+=1;fx.flame({x:f.p.x+R(-.35,.35)*s,y:f.p.y+s*R(1.1,2),z:f.p.z+R(-.35,.35)*s},s*R(.2,.36));}
    f.sm-=dt*(d>60?1:2.2)*Math.min(1,this.share+.2);if(f.sm<0){f.sm+=1;const dark=f.v||!f.e?.12:.3;fx.puff({x:f.p.x+R(-.2,.2)*s,y:f.p.y+s*R(1.7,2.3),z:f.p.z+R(-.2,.2)*s},{x:.35+R(-.2,.2),y:R(1.4,2.3),z:R(-.2,.2)},{size:s*R(.5,.8),grow:2.9,life:R(2.6,4.6),heat:R(.12,.3),cool:.5,a:.42*k,tone:dark});if(Math.random()<.35)fx.p({x:f.p.x,y:f.p.y+s,z:f.p.z},{x:R(-.6,.6),y:R(1.5,3),z:R(-.6,.6)},{size:.03,grow:0,life:R(.6,1.3),col:[1,.55,.15],a:.9,k:1,g:-1,drag:1});}
    const n=(W.t*60|0)+i*7;if(f.e&&n%30===0)this.soot(f,cl(f.t/f.life*1.25));
    if(n%8===0){const loud=i<4;if(loud&&!f.lp)f.lp=W.sfxRaw.loop('fire',{p:this.arr(f.p),v:0});f.lp?.set({p:this.arr(f.p),v:loud?cl(k*s*1.3,.05,1.6):0});if(i<4&&!f.l&&d<60){f.l=this.h.light({x:f.p.x,y:f.p.y+1,z:f.p.z,c:'#ff8a3a',i:0,r:11,flick:1});}}
    if(f.l){f.l.x=f.p.x;f.l.y=f.p.y+s*1.1;f.l.z=f.p.z;f.l.i=26*k*s;}
    if(n%30===0){const P=W.player.p,q=hyp(P.x-f.p.x,P.z-f.p.z);if(!W.drive&&q<.55+s*.45&&Math.abs(P.y-f.p.y)<1.4&&k>.4)W.hurt(.07);}}
  // what a fire sets alight. Looked up for one fire a step
  spread(f){const W=this.W,p=f.p,r=.75+f.s*.75;f.next=f.t+R(2,4.6)*(W.rain>.4?1.8:1);let best=null,b=0;W.stream.within(p,r,e=>{if(e.dead||e.lit||e.burnt)return;if(kindOf(e.p)&&!e.B.out){const s=this.find(e);if(s&&s!==f.src&&!s.st)this.heat(s,.9);return;}if(e.p.sup==='found'||e.p.g||!BURNS.test(e.p.snd)||f.gen>5)return;const y=e.wp.y-p.y,v=e.p.s[0]*e.p.s[1]*e.p.s[2];if(v<2e-5)return;const w=Math.random()*FEED[e.p.snd]*(1+cl(y,-.5,1));if(w>b){b=w;best=e;}});
    for(const d of W.des.live)if(d.obj&&d.body&&!d.spent&&d.p&&kindOf(d.p)&&hyp(d.px-p.x,d.py-p.y,d.pz-p.z)<r+.4){const s=this.find(d);if(s&&s!==f.src)this.heat(s,.9);}
    for(const v of W.cars)if(v!==f.v&&!v.wreck&&hyp(v.pos.x-p.x,v.pos.z-p.z)<v.size[2]*.4+r)v.hp-=28;
    if(!best||f.gen>5||Math.random()>.8*(W.rain>.4?.35:1)||this.burnt>40)return;this.burnt=(this.burnt||0)+1;const big=Math.max(...best.p.s),q=A.copy(best.wp);if(big>1){q.x+=cl(p.x-q.x,-.6,.6);q.y+=cl(p.y+.3-q.y,-.7,.7);q.z+=cl(p.z-q.z,-.6,.6);}this.ignite(q,{e:best,s:cl(big*.6,.3,.85),life:{fabric:R(3.5,6),paper:R(3,5),foliage:R(3,5)}[best.p.snd]||R(8,15),gen:f.gen+1});}
  spent(f){const e=f.e,W=this.W;if(!e||e.dead||e.B.out)return;e.burnt=1;this.soot(f,1);const st=/wall|floor|roof/.test(e.p.sup||'');if(st&&(e.p.sup==='floor'||Math.random()<.55))return;W.des.job(()=>{if(!e.dead&&!e.B.out){const g=e.p.grp&&!st?W.des.loose(e,e.wp,ZERO,.2):W.des.break(e,e.wp,{x:0,y:-.2,z:0},.2,true);W.fx.sparks(e.wp,5,2);return g;}});}
  // ---- cars. hp under 150 smokes, under 70 burns and gets worse by itself, at 0 it is a wreck on fire with seconds to go
  carHit(v,dmg,p){if(v.wreck||!p||v.rec?.wreck)return;const l=A.set(p.x-v.pos.x,p.y-v.pos.y,p.z-v.pos.z).applyQuaternion(Q.copy(v.q).invert());if(l.z<v.size[2]*.1||l.z>v.size[2]*.46||l.y>v.size[1]*.58||dmg<3)return;v.tank=(v.tank??30)-dmg;if(v.tank<=0&&!v.leak){v.leak={t:R(1.6,3),p:new V3(Math.sign(l.x||1)*v.size[0]*.47,.34,cl(l.z,v.size[2]*.2,v.size[2]*.36))};v.leak.lp=this.W.sfxRaw.loop('fuel_spray',{p:this.arr(p),v:.7});}}
  wreck(v,fast){v.wreck=1;v.fuse=v.fuse0=this.jolt||fast?R(.45,1.7):R(3.4,6);v.from=v.leak?1:-1;this.stopLeak(v);if(v===this.W.drive)this.h.toast(v.own==='air'?'The plane is on fire: get out!':'The car is on fire: get out!');}
  stopLeak(v){v.leak?.lp?.stop(.2);v.leak=null;}
  carFire(v,x,y,z,s,life){const f=this.ignite(v.pos,{v,s,life,gen:4,at:new V3(x*v.size[0],y*v.size[1],z*v.size[2])});if(f)(v.fires||(v.fires=[])).push(f);return f;}
  car(v,dt){const W=this.W,k=(W.t*60|0)+(v.mass|0),near=this.near(v.pos,95);if(v.leak){const L=v.leak;if((L.t-=dt)<=0){v.hp=0;this.wreck(v);W.sfx.play('whoosh',{p:v.pos,v:1});}else if(k%2===0){A.copy(L.p).applyQuaternion(v.q).add(v.pos);W.fx.p(A,{x:R(-.5,.5),y:R(0,.6),z:R(-.5,.5)},{size:.06,grow:.7,life:.45,col:[.6,.48,.24],a:.5,g:9});if(k%40===0)W.fx.decal(B0.set(A.x+R(-.3,.3),W.ter.h(A.x,A.z)+.014,A.z+R(-.3,.3)).clone(),UP,R(.7,1.3),1);}if(v.leak&&k%6===0)L.lp.set({p:this.arr(v.pos)});}
    if(v.burnt){if(v.sunk!==v.body3)this.sink(v);if(v.fire>0)v.fire-=dt;else if(v.fire<0)v.fire=0;else if(near&&(v.ash=(v.ash??26)-dt)>0&&k%24===0)W.fx.puff({x:v.pos.x+R(-.5,.5),y:v.pos.y+1,z:v.pos.z+R(-.8,.8)},{x:.3,y:R(.8,1.3),z:0},{size:.5,grow:3,life:4,a:.2*cl(v.ash/10),tone:.35});return;}
    if(v.rec?.wreck&&!v.wreck||v.hp>=150)return;
    if(v.wreck){if(!(v.fuse>0))v.fuse=v.fuse0=2;const u=1-v.fuse/v.fuse0,S=v.from||-1,T=[[0,.62,.36*S,1],[-.3,.5,.28*S,.8],[.28,.72,.16*S,.8],[0,.8,-.05*S,1],[.05,.7,-.3*S,.9]],n=(v.fires||(v.fires=[])).length;if(n<T.length&&u>=n*.2)if(!this.carFire(v,...T[n],v.fuse+.2))v.fires.push(null);if(u>.55&&!v.crack){v.crack=1;v.panes?.forEach((p,i)=>{if(i%2===0)v.breakGlass?.(i);});W.sfx.breakSnd('glass',.8,{p:v.pos});}
      if(v.fuse<1.1&&!v.hiss){v.hiss=1;W.sfx.play('gas_burst',{p:v.pos,v:.9});}if((v.fuse-=dt)<=0){v.fuse=1e-3;if(!v.queued){v.queued=1;this.later(0,()=>{v.queued=0;if(v.body3)this.carBoom(v);});}}return;}
    if(!near)return;const bad=v.hp<70;if(k%(bad?7:14)===0){A.set(R(-.3,.3),v.size[1]*.6,-v.size[2]*.36).applyQuaternion(v.q).add(v.pos);const l=v.lv||ZERO;W.fx.puff(A,{x:l.x*.6+.2,y:R(1,1.6),z:l.z*.6},{size:.3,grow:2.6,life:R(1.2,2),a:bad?.36:.2,tone:bad?.18:.75});}
    if(bad){v.hp-=dt*7*(W.rain>.4?.5:1);if(!v.fires?.length)this.carFire(v,0,.6,-.36,.6,12);if(v.hp<=0)this.wreck(v);}}
  sink(v){v.sunk=v.body3;v.wheels.forEach((w,i)=>{if(w.visible===false){v.ctl.setWheelSuspensionRestLength(i,.02);v.ctl.setWheelRadius(i,.07);}});}
  carBoom(v){const W=this.W,p=v.pos.clone();p.y+=.55;if(v===W.drive)this.h.exitCar();for(const f of v.fires||[])if(f)this.out(f);v.fires=[];v.fuse=0;v.on=false;v.burnt=1;v.fire=R(17,24);v.eng?.stop?.();v.eng=null;W.wakeCar(v);const tint=v.meshes?.paint?.material?.color?.clone()||new THREE.Color('#777');
    this.boom('fuel',p,6.3,1.05);v.body3.applyImpulse({x:R(-.7,.7)*v.mass,y:v.mass*R(3,4.4),z:R(-.7,.7)*v.mass},true);v.body3.applyTorqueImpulse({x:R(-1,1)*v.mass*.9,y:R(-.4,.4)*v.mass,z:R(-1,1)*v.mass*.7},true);
    // what comes off: bonnet, doors, boot lid, wheels. One a step
    const[w,h,l]=v.size,J=f=>W.des.job(()=>{if(v.body3)f();}),dk='#'+tint.multiplyScalar(.28).getHexString(),bl='#141312',box=(s,c,p=[0,0,0],o={})=>({k:'box',m:'metal_painted',c,s,p,b:.012,snd:'metal',...o}),plain=l<5.6&&v.kind!=='tractor'&&v.wheels.length===4&&!v.armour&&!v.bars;
    J(()=>{const m=this.char;v.group.traverse(o=>{if(o.isMesh)o.material=m;});for(const g of v.glass||[])g.visible=false;v.panes?.forEach(p=>{p.broken=true;});});
    if(plain){J(()=>this.cut(v,(x,y,z)=>z<-l*.2&&z>-l*.47&&y>h*.42&&Math.abs(x)<w*.41));J(()=>{for(const s of[-1,1])if(s>0||Math.random()<.7)this.cut(v,(x,y,z)=>s*x>w*.3&&z>-l*.14&&z<l*.055&&y>h*.2);const e=new THREE.Mesh(this.eng,this.char);e.position.set(0,h*.36,-l*.32);e.castShadow=true;v.body.add(e);});
      J(()=>this.fling(v,[box([w*.8,.03,l*.25],dk),box([w*.7,.03,.06],bl,[0,-.03,0])],[0,h*.75,-l*.33],[R(-2,2),R(9,13),R(-4,-1)],22));for(const s of[-1,1])J(()=>this.fling(v,[box([.05,h*.36,l*.2],dk),box([.035,h*.3,.04],bl,[-s*.06,h*.32,l*.08]),box([.035,.04,l*.18],bl,[-s*.09,h*.46,0]),box([.03,h*.26,l*.17],bl,[-s*.03,0,0])],[s*w*.55,h*.42,-l*.04],[s*R(6,10),R(3,6),R(-2,2)],24));
      if(Math.random()<.6)J(()=>this.fling(v,[box([w*.78,.03,l*.17],dk)],[0,h*.7,l*.38],[R(-2,2),R(6,9),R(2,5)],16));}
    const off=[0,1,2,3].filter(()=>Math.random()<.62);if(!off.length)off.push(1);for(const i of off.slice(0,3))J(()=>{const q=v.wheels[i];if(!q||!q.visible)return;q.visible=false;const r=(v.wheelRadii?.[i]||v.wheelR),s=Math.sign(v.wheelPos[i][0])||1;this.fling(v,[{k:'cyl',m:'rubber',c:'#121211',s:[r*2,.2,r*2],p:[0,0,0],r:[0,0,Math.PI/2],snd:'rubber',b:.02},{k:'cyl',m:'rust',c:'#4a4440',s:[r*1.2,.212,r*1.2],p:[0,0,0],r:[0,0,Math.PI/2],snd:'metal',b:.01}],[v.wheelPos[i][0]+s*.2,r,v.wheelPos[i][2]],[s*R(4,8),R(4,8),R(-3,3)],17);});J(()=>this.sink(v));
    J(()=>v.dent?.(new V3(0,h,0),UP,.16,1.1,0));this.later(.25,()=>{if(!v.body3)return;for(const[x,y,z,s]of[[0,.45,-.3,1.1],[0,.6,.02,1.25],[.1,.5,.3,1]])this.carFire(v,x,y,z,s,v.fire*R(.75,1));this.spill(v.pos,10,.7,2);});}
  // take the triangles of one region out of the bodywork
  cut(v,f){for(const n of['paint','trim']){const m=v.meshes?.[n];if(!m)continue;if(v.wagon&&!m.geometry.userData.tpl)m.geometry=ownGeo(m.geometry);const g=m.geometry,P=g.attributes.position.array,ix=g.index,a=ix.array;let c=0;for(let i=0;i<a.length;i+=3){const A=a[i]*3,B=a[i+1]*3,C=a[i+2]*3;if(A===B)continue;if(f((P[A]+P[B]+P[C])/3,(P[A+1]+P[B+1]+P[C+1])/3,(P[A+2]+P[B+2]+P[C+2])/3)){a[i+1]=a[i+2]=a[i];c++;}}if(c)ix.needsUpdate=true;}}
  // a loose thing made of pieces, thrown from a place on the car
  fling(v,ps,at,vel,mass){const W=this.W,D=W.des;if(D.live.length>=D.max&&!D.reclaim())return;const q=Q.copy(v.q).clone(),c=new V3(...at).applyQuaternion(q).add(v.pos),u=new V3(...vel).applyQuaternion(q),parts=ps.map(p=>{const o=new THREE.Matrix4();if(p.r)o.makeRotationZ(p.r[2]);o.setPosition(...p.p);return{h:W.prims.one(p),s:p.s,o};}),d={t:'debris',p:ps[0],parts,mass,snd:ps[0].snd,age:0,size:Math.max(...ps[0].s),obj:1,spent:1};
    d.body=W.phys.dynamic(c,q,[{k:ps[0].k,s:ps[0].s,q:ps[0].r?Q1.setFromAxisAngle(new V3(0,0,1),ps[0].r[2]).clone():undefined}],mass,d,{vel:u,ang:{x:R(-9,9),y:R(-5,5),z:R(-9,9)}});D.live.push(d);D.sync(d);return d;}
  // ---- every step
  update(dt){this.t+=dt;const W=this.W;this.burnt=Math.max(0,(this.burnt||0)-dt*.5);if(this.q.length&&this.q[0].at<=this.t&&this.gap<=this.t){let n=0;while(this.q.length&&this.q[0].at<=this.t&&this.gap<=this.t&&n++<6)this.q.shift().f();}
    for(const s of this.src.values()){if(s.st===1||s.st===2)this.step(s,dt);else if((!s.d&&s.B?.out)||s.d&&!s.d.body){this.sound(s);if(s.st!==3||s.d||s.B?.out)this.src.delete(s.key);}}
    for(const v of W.cars)if(v.hp<150||v.leak||v.burnt)this.car(v,dt);
    const F=this.fires,n=F.length;this.share=n>6?6/n+.25:1;for(let i=n-1;i>=0;i--)this.burnStep(F[i],dt,i);
    this.hearths();
    if(F.length&&(this.scan=(this.scan+1)%Math.max(1,F.length))>=0){const f=F[this.scan];if(f&&f.t>f.next&&f.life-f.t>.8)this.spread(f);}}
  // fires that belong to the place: grates and campfires burn as long as their light is on
  hearths(){const W=this.W,H=this.hs||(this.hs=new Map());if((this.hn=(this.hn||0)+1)%20===0){for(const l of W.lights)if(l.d?.fire&&l.on&&!l.gone&&!H.has(l)&&H.size<8&&this.near(l,26)){const e=(l.idx||[]).map(i=>l.B.ent(i)).find(e=>e.p.m==='rust'),p=e?{x:e.wp.x,y:e.wp.y+.03,z:e.wp.z}:{x:l.x,y:l.y-.52,z:l.z};H.set(l,{p,s:e?.27:.42,b:W.fx.blaze(e?2:3),t:0});}}
    for(const[l,h]of H){if(!l.on||l.gone||!this.near(l,30)){h.b.stop();H.delete(l);continue;}h.b.set(h.p,h.s,1,h.s<.3?1.25:1.1);if(!((h.t=h.t+1)%(h.s<.3?50:16))&&Math.random()<.6)W.fx.p({x:h.p.x+R(-.1,.1),y:h.p.y+.3,z:h.p.z+R(-.1,.1)},{x:R(-.2,.2),y:R(.6,1.4),z:R(-.2,.2)},{size:.016,grow:0,life:R(.4,1),col:[1,.5,.13],a:.9,k:1,g:-.6,drag:1});}}
  // everything out and whole again
  reset(){for(const f of[...this.fires])this.out(f);for(const s of this.src.values())s.lp?.stop();this.src.clear();this.q.length=0;this.burnt=0;for(const v of this.W.cars){this.stopLeak(v);v.fires=[];}for(const r of this.W.fleet.recs){const v=r.v||r.v0;if(v){v.tank=30;v.leak=null;v.fires=[];v.crack=v.hiss=0;}}
    for(const L of this.W.stream.lots){delete L.sv.tank;if(L.B)L.B.pumpsGone=L.B.tankLit=0;}for(const l of this.dark){if(l.gone)continue;l.dead=0;l.on=l.was;l.cut=0;this.power(l,l.was);}this.dark.length=0;for(const l of this.W.lamps)delete l.was;}
}
