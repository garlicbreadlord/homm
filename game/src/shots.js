// The second rack of guns at work: their numbers, and everything that leaves a barrel and takes time to arrive
// (sniper bullets, arrows, launcher grenades, flame). main.js calls these from fire(), the frame step and setView().
import * as THREE from 'three';
const V3=THREE.Vector3,v=new V3(),n=new V3(),q=new V3(),cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
// speed: metres a second; cock: seconds until the action is worked, and its sound; re: reload seconds; rs: its sounds [when, name]
export const GUNS2={
  sniper:{n:'Sniper rifle',dmg:240,rpm:46,mag:5,spare:25,spread:.0004,rec:.05,fl:1.9,scope:1,zoom:.5,shot:'bullet',speed:760,pow:4.2,brass:.62,cock:[.3,'bolt'],re:2.4,rs:[[.28,'mag_out'],[1.1,'mag_in'],[1.6,'bolt']]},
  assault:{n:'Assault rifle',dmg:34,rpm:660,mag:30,spare:150,spread:.012,rec:.015,auto:1,fl:1.1,zoom:.62,pow:1.3,brass:.2,re:1.8,rs:[[.24,'mag_out'],[.92,'mag_in'],[1.3,'slide']]},
  lmg:{n:'Light machine gun',dmg:38,rpm:740,mag:100,spare:300,spread:.02,rec:.014,auto:1,fl:1.3,pow:1.5,trace:3,brass:.2,re:3.5,rs:[[.4,'cylinder'],[.95,'mag_out'],[1.8,'mag_in'],[2.75,'cylinder'],[3.08,'slide']]},
  magnum:{n:'Heavy pistol',dmg:74,rpm:190,mag:7,spare:35,spread:.009,rec:.055,fl:1.6,pow:2.2,brass:.28,re:1.6,rs:[[.22,'mag_out'],[.8,'mag_in'],[1.15,'slide']]},
  double:{n:'Double-barrel shotgun',dmg:21,rpm:230,mag:2,spare:30,spread:.062,pel:12,rec:.1,fl:2.1,pow:1,re:2,rs:[[.2,'latch_gun'],[.45,'shotshell'],[1.25,'shell_in'],[1.72,'latch_gun']]},
  lever:{n:'Lever-action rifle',dmg:84,rpm:112,mag:8,spare:32,spread:.004,rec:.045,fl:1.4,zoom:.62,pow:1.9,brass:.35,cock:[.1,'lever'],re:2.4,rs:[[.5,'shell_in'],[1.04,'shell_in'],[1.58,'shell_in'],[1.96,'lever']]},
  glauncher:{n:'Grenade launcher',dmg:0,rpm:75,mag:6,spare:18,spread:.004,rec:.05,shot:'shell',speed:58,re:2.35,rs:[[.6,'shell_in'],[1.24,'shell_in'],[1.88,'shell_in']]},
  minigun:{n:'Minigun',dmg:26,rpm:2100,mag:600,spare:1200,spread:.026,rec:.0035,auto:1,fl:1.2,pow:1.2,trace:4,spin:1,brass:.15,re:2.3,rs:[[.35,'mag_out'],[1.6,'mag_in'],[1.9,'cylinder']]},
  flamer:{n:'Flamethrower',dmg:9,rpm:780,mag:200,spare:600,spread:0,rec:0,auto:1,shot:'flame',re:2.2,rs:[[.4,'gas_twist'],[.9,'mag_out'],[1.5,'mag_in'],[1.8,'gas_twist']]},
  bow:{n:'Compound bow',dmg:88,rpm:80,mag:1,spare:30,spread:0,rec:0,shot:'arrow',speed:62,zoom:.7,re:1,rs:[[.45,'cloth'],[.8,'nock']]}};

export class Shots{
  // h: {scene, strike, blast, blastRadius, waterHit, adopt, mat}
  constructor(W,h){this.W=W;this.h=h;this.list=[];this.stuck=[];this.jet=null;this.pull=0;}
  static arrow(mats){const g=new THREE.Group(),m=(geo,mat)=>{const x=new THREE.Mesh(geo,mat);x.castShadow=true;g.add(x);return x;};m(new THREE.CylinderGeometry(.0035,.0035,.72,8).rotateX(Math.PI/2),mats[0]);m(new THREE.ConeGeometry(.007,.035,8).rotateX(-Math.PI/2).translate(0,0,-.375),mats[1]);for(let i=0;i<3;i++)m(new THREE.BoxGeometry(.0012,.026,.07).translate(0,.014,.31).rotateZ(i*2.094),mats[i?2:3]);return g;}
  fire(g,o,d,mz){const W=this.W;if(g.shot==='flame')return this.flame(g,o,d,mz);
    const p={k:g.shot,g,p:o.clone(),v:d.clone().multiplyScalar(g.speed*(g.shot==='arrow'?.35+.65*this.pull:1)),t:g.shot==='bullet'?2.5:9,far:0,dmg:g.dmg*(g.shot==='arrow'?.3+.7*this.pull:1)};
    if(p.k==='arrow'){this.mats||(this.mats=['#26282b','#b7bcc0','#e8e4da','#c8402c'].map((c,i)=>new THREE.MeshStandardMaterial({color:c,roughness:i===1?.35:.7,metalness:i===1?.8:0})));p.m=Shots.arrow(this.mats);}
    if(p.k==='shell'){p.m=new THREE.Mesh(this.sg||(this.sg=new THREE.CapsuleGeometry(.02,.05,4,10).rotateX(Math.PI/2)),this.h.mat);p.off=mz.clone().sub(o);}
    if(p.m){p.m.position.copy(mz);p.m.lookAt(v.copy(mz).sub(d));this.h.scene.add(p.m);p.off=mz.clone().sub(o);}
    this.list.push(p);}
  // Rays go through one pane of glass and on
  hit(p,L){const W=this.W,d=n.copy(p.v).normalize().clone();let h=W.phys.ray(p.p,d,L,null);if(d.y<0){const w=this.h.waterHit(p.p,d,h?h.t:L);if(w){W.splash(w,p.k==='shell'?1:.4);return{w};}}
    if(h&&(h.e?.p?.g||h.e?.p?.snd==='glass')&&p.k!=='shell'){this.h.strike(h,d,p.dmg,1.4);h=W.phys.ray(h.p.clone().addScaledVector(d,.05),d,Math.max(.1,L-h.t),h.e);}return h&&{h,d};}
  update(dt){const W=this.W;
    for(let i=this.list.length-1;i>=0;i--){const p=this.list[i];p.t-=dt;p.v.y-=9.81*dt*(p.k==='bullet'?1:1.05);const L=p.v.length()*dt,x=this.hit(p,L);let end=p.t<=0;
      if(x){end=true;if(x.h){const{h,d}=x;if(p.k==='shell'){W.des.blast(h.p.clone().addScaledVector(h.n,.12),4.2,.85);}else{this.h.strike(h,d,p.dmg,p.k==='arrow'?1.2:p.g.pow);if(p.k==='arrow')this.stick(p,h,d);}}}
      else{p.p.addScaledVector(p.v,dt);p.far+=L;if(p.k==='shell'&&(p.s=(p.s||0)+dt)>.02){p.s=0;W.fx.p(p.p,{x:0,y:.1,z:0},{size:.07,grow:2,life:.5,col:[.6,.6,.6],a:.2});}if(p.k==='shell'&&p.far>420)end=true;}
      if(p.m&&!p.kept){const k=cl(1-p.far/6);p.m.position.copy(p.p).addScaledVector(p.off,k);p.m.lookAt(v.copy(p.m.position).sub(p.v));}
      if(end){this.list.splice(i,1);if(p.m&&!p.kept)this.h.scene.remove(p.m);}}
    for(let i=this.stuck.length-1;i>=0;i--){const s=this.stuck[i];s.t-=dt;if(s.t<=0||s.e?.dead||s.e?.gone){this.h.scene.remove(s.m);this.stuck.splice(i,1);}else if(s.b){const t=s.b.translation?.(),r=s.b.rotation?.();if(t&&r){s.m.quaternion.set(r.x,r.y,r.z,r.w).multiply(s.q);s.m.position.copy(s.o).applyQuaternion(this.qq.set(r.x,r.y,r.z,r.w)).add(v.set(t.x,t.y,t.z));}}}
    const a=W.arms,id=W.item?.id,held=W.held&&!W.drive&&W.play&&!W.paused,am=W.am?.[id];
    a.spin=(a.spin||0)+((id==='minigun'&&held&&am?.c>0&&!(W.reload>0)?1:0)-(a.spin||0))*(1-Math.exp(-dt*(held?4:2)));
    if(id==='minigun'&&a.spin>.04){this.whir||(this.whir=W.sfxRaw.loop('minigun_spin',{v:0}));this.whir?.set?.({v:a.spin,rate:.55+.5*a.spin});}else if(this.whir){this.whir.stop?.(.1);this.whir=null;}
    if(id==='bow'){const ok=held&&am?.c>0&&!(W.reload>0)&&W.t>=W.next;if(ok&&!this.drawn){this.drawn=1;W.sfxRaw.play('bow_draw');}if(ok)this.pull=cl(this.pull+dt/.62);else if(this.drawn){this.drawn=0;if(this.pull>.28&&am?.c>0){this.loose=1;this.h.fire();this.loose=0;}this.pull=0;}a.pull=ok?this.ease(this.pull):Math.max(0,(a.pull||0)-dt*14);}else{this.pull=this.drawn=0;a.pull=0;}
    // the stream: burning fuel that leaves thin and bright, and opens into rolling fire and then smoke
    if(this.jet?.d&&W.t<=this.jet.till){const J=this.jet,R=Math.random,n=W.q.low?1:2,d=J.d;for(let i=0;i<n;i++){const s=17+R()*5,u=s*dt*(i+R())/n;
        W.fx.puff(v.copy(J.m).addScaledVector(d,.05+u),{x:d.x*s+(R()-.5)*1.7+J.vx,y:d.y*s+(R()-.4)*1.5,z:d.z*s+(R()-.5)*1.7+J.vz},{size:.085+R()*.05,grow:9+R()*5,life:Math.min(.85,J.L/s+.2+R()*.22),heat:.62+R()*.38,cool:.5+R()*.3,a:.5,tone:.1,drag:1.25,rise:3.5}).o=1;
        W.fx.p(v,{x:d.x*s*1.15+J.vx,y:d.y*s*1.15,z:d.z*s*1.15+J.vz},{size:.05+R()*.03,grow:3,life:.13,col:[1,.42,.1],a:.3,k:1,drag:.5});}}
    if(this.jet&&(W.t>this.jet.till||id!=='flamer')){this.jet.lp?.stop?.(.15);this.jet=null;W.sfxRaw.play('flame_out');}}
  ease(x){return x*x*(3-2*x);}
  stick(p,h,d){const m=p.m;m.position.copy(h.p).addScaledVector(d,-.26);m.lookAt(v.copy(m.position).sub(d));p.kept=1;const e=h.e,s={m,t:90,e:e?.t==='person'?null:e};if(e?.t==='person'){this.h.scene.remove(m);return;}
    const b=e?.body||(e?.t==='car'&&e.v.body3);if(b){this.qq||(this.qq=new THREE.Quaternion());const t=b.translation(),r=b.rotation(),i=new THREE.Quaternion(r.x,r.y,r.z,r.w).invert();s.b=b;s.e=e;s.o=m.position.clone().sub(v.set(t.x,t.y,t.z)).applyQuaternion(i);s.q=i.multiply(m.quaternion);}
    this.stuck.push(s);if(this.stuck.length>24)this.h.scene.remove(this.stuck.shift().m);W_sound(this.W,h.p);}
  // Burning fuel: a stream of sprites, one ray a shot, and fire where it lands
  flame(g,o,d,mz){const W=this.W,R=Math.random;if(!this.jet){this.jet={lp:W.sfxRaw.loop('flame_jet',{v:1})};W.sfxRaw.play('flame_out',{v:.8});}this.jet.till=W.t+.14;
    const h=W.phys.ray(o,d,11,null),L=h?h.t:11,V=W.player.v;Object.assign(this.jet,{L,d:d.clone(),m:mz.clone(),vx:V?.x||0,vz:V?.z||0});
    q.copy(o).addScaledVector(d,Math.min(L*.7,4));W.flash(q.clone(),[1,.5,.18],34,13,.09);
    if(!h)return;const e=h.e;if(!e)return;const k=1-L/16;if(e.t==='person')e.hurt(g.dmg*k,h.p,d,undefined,{fire:1});else if(e.t==='car'){W.wakeCar(e.v);W.hurtCar(e.v,g.dmg*.5*k,h.p,d);}else if(e.p&&e.t!=='ground')W.des.hit(e,g.dmg*.5*k,h.p,d,.1);
    if(W.fuel?.ignite&&W.t>(this.lit||0)){this.lit=W.t+.22;W.fuel.ignite(h.p,{e:e.p&&e.t==='piece'?e:undefined,s:.5,life:7});}}
}
const W_sound=(W,p)=>W.sfxRaw.play('arrow_hit',{p:[p.x,p.y,p.z]});
