// Creative and spectator mode, flying, and taking things out of the toolbox: ghost, placing, picking, deleting, undo.
// A "thing" is anything placed or picked up here. It is a normal site of the stream (or a loose body, car, plant or lot),
// so it breaks, falls and sounds like the rest of the town; this file only remembers how to build it again.
import{PICS}from'./peoplepics.js';
import{WIZ}from'./wizards.js';
import * as THREE from 'three';
import {F,LAYERS_,pack,packOne,boxes,floats,lin,hex} from './lod.js';
import {ren} from './scatter.js';
import {patch} from './shaders.js';
import {G,RAPIER} from './physics.js';
import {box as wingBox,PLANES} from './planes.js';
import {FRIENDS} from './figure.js';import {NAMES,FACES} from './names.js';
import {toolboxItems,nameFor} from './toolbox.js';
const V3=THREE.Vector3,Q=THREE.Quaternion,UP=new V3(0,1,0),ONE=new V3(1,1,1),PI=Math.PI,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),STRUCT={found:1,wall:1,floor:1,roof:1};
const v1=new V3(),v2=new V3(),q1=new Q(),e1=new THREE.Euler(),m1=new THREE.Matrix4(),m2=new THREE.Matrix4(),PL=lin('#b4b4b4')[0];
const yawOf=q=>2*Math.atan2(q.y,q.w),level=q=>Math.abs(q.x)<2e-3&&Math.abs(q.z)<2e-3,yq=a=>new Q().setFromAxisAngle(UP,a),copyPs=ps=>ps.map(p=>({...p,p:[...p.p],s:[...p.s],r:p.r&&[...p.r]}));

// ---- plants placed by hand: their own small lists, drawn with the materials of the town's plants
class Plants{
  constructor(W){this.W=W;this.sets=new Map();this.t=0;}
  set(k){const key=k.under?k.under+k.i:'t'+k.tree;let S=this.sets.get(key);if(S)return S;const sc=this.W.scat,fk=sc.fk,D=sc.D,C=48;S={l:[],near:[],far:[]};
    if(k.under){const d=[].concat(fk[k.under])[k.i],ld=sc.lod(null,[150,180]),solid=/rocks|logs|stumps/.test(k.under);S.h=d.h||.8;S.r=d.r||.5;S.snd=d.snd;S.len=d.len;S.end=182;S.near=d.parts.map(p=>sc.mesh(ren(p.geo),p.leaf?sc.leaf(p.leaf,p.tint,ld,'made'):sc.bark(p.layer,p.tint,solid?1:0,ld,'made'),C,{cast:true,leaf:p.leaf,layers:15}));}
    else{const t=fk.trees[k.tree],B=t.leafMid?D.b0:D.near,q=t.leafMid?'b':'',nl=sc.lod(null,B),ml=sc.lod(B,[1e6,1e6+1]),L=t.leaves?.attributes.position.count;S.h=t.h;S.r=t.spread||2;S.tr=(t.r||.2)*1.7;S.end=B[1]+1.5;S.start=B[0]-1.5;
      S.near=[sc.mesh(ren(t.trunk),sc.bark(t.layer,null,.8,nl,q+'made0'),C,{cast:true,layers:15})];S.far=[sc.mesh(ren(t.trunkMid||t.trunkLod),sc.bark(t.layer,null,.8,ml,q+'made'),C)];
      if(L){S.near.push(sc.mesh(ren(t.leaves),sc.leaf(t.leaf,null,nl,q+'made0',.5),C,{cast:true,leaf:t.leaf,layers:15}));const fl=sc.farLeaf(t);S.far.push(sc.mesh(ren(t.leavesMid||t.leavesLod),sc.leaf(fl,null,ml,q+'made',.5),C));}}
    this.sets.set(key,S);return S;}
  add(T){const S=T.S=this.set(T.plant);S.l.push(T);this.t=0;if(!T.ghost)this.solid(T,1);}
  drop(T){if(T.solid)this.W.chop?.forget(T.solid);const l=T.S.l,i=l.indexOf(T);if(i>=0)l.splice(i,1);this.t=0;if(!T.ghost)this.solid(T,0);}
  solid(T,on){const W=this.W,S=T.S,k=T.plant,key=(T.x>>4)+','+(T.z>>4),g=W.solidGrid;if(on){let sz,shape,snd,yaw=0;const s=T.sc;if(k.tree!=null)sz=[S.tr*s,7*s,S.tr*s];else if(k.under==='rocks'){sz=[1.5*S.r*s,S.h*1.1*s,1.5*S.r*s];shape='sph';snd='concrete';}else if(k.under==='stumps')sz=[.7*s,.5*s,.7*s];else if(k.under==='logs'){sz=[(S.len||4)*.92*s,S.h*.9*s,S.h*.8*s];shape='box';yaw=yawOf(T.q);}
      if(sz){T.solid={x:T.x,y:T.y,z:T.z,sz,shape,snd,yaw,k:k.tree!=null?'tree':k.under.replace(/s$/,''),thing:T};let a=g.get(key);if(!a)g.set(key,a=[]);a.push(T.solid);}else{const u=T.leaf={k:{deadBranches:'deadBranch',flowers:'flower',reeds:'reed',tallGrass:'grass',hedgeTall:'hedge',ivyWall:'bush',mushroom:'mushroom'}[k.under]||k.under,x:T.x,y:T.y,z:T.z,r:S.r,h:S.h,s:T.sc,snd:S.snd||'foliage'},K=(T.x>>3)+','+(T.z>>3),m=W.underGrid;(m.get(K)||m.set(K,[]).get(K)).push(u);}}
    else if(T.leaf){for(const a of W.underGrid.values()){const i=a.indexOf(T.leaf);if(i>=0)a.splice(i,1);}T.leaf=null;}
    else if(T.solid){for(const a of g.values()){const i=a.indexOf(T.solid);if(i>=0)a.splice(i,1);}T.solid=null;}
    this.W.creative.recol(T.x,T.z);}
  update(dt){if((this.t-=dt)>0)return;this.t=.35;const c=this.W.cam.position;for(const S of this.sets.values()){let a=0,b=0;for(const T of S.l){const d=Math.hypot(T.x-c.x,T.y-c.y,T.z-c.z);m1.compose(v1.set(T.x,T.y,T.z),T.q,v2.set(T.sc,T.sc,T.sc));if(d<S.end&&a<48){for(const m of S.near)m.setMatrixAt(a,m1);a++;}if(S.far.length&&d>S.start&&b<48){for(const m of S.far)m.setMatrixAt(b,m1);b++;}}
      for(const[l,n]of[[S.near,a],[S.far,b]])for(const m of l){m.count=n;m.visible=n>0;m.instanceMatrix.clearUpdateRanges();m.instanceMatrix.needsUpdate=true;}}}
}

export class Creative{
  // api: addCar, setView, spark(sound name,opts), toast, sfx
  constructor(W,api){Object.assign(this,{W,api,on:false,spec:false,flying:false,noclip:false,speed:9,things:[],undo:[],n:0,held:null,plants:new Plants(W),trash:[]});this.vel=new V3();
    this.items=toolboxItems(W);const g=new THREE.BufferGeometry().setFromPoints([[0,0],[1,0],[1,1],[0,1]].flatMap(([a,b],i,l)=>{const[c,d]=l[(i+1)%4];return[[a,0,b],[c,0,d],[a,1,b],[c,1,d],[a,0,b],[a,1,b]].map(p=>new V3(p[0]-.5,p[1]-.5,p[2]-.5));}));
    const line=this.line=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:new THREE.Color(1.2,1.25,1.3),transparent:true,opacity:.75,depthWrite:false}));line.visible=false;line.frustumCulled=false;line.renderOrder=9;line.matrixAutoUpdate=false;W.scene.add(line);}
  // The people of the town, once whoever makes them has said so: W.people.spawn(x,z,{y,yaw,sex,still}) and remove(person); W.people.kinds [{id,name,icon,opt}] if it wants a list of its own
  addPeople(){this.ppl=1;FRIENDS?.forEach((f,i)=>{const F=FACES[i];this.items.push({id:'face_'+(i+1),person:'still',opt:{who:i,still:1},name:NAMES[i],tab:'people',still:1,icon:F?`<img alt="" style="width:100%;height:100%;object-fit:cover" src="${F}">`:''},{id:'facew_'+(i+1),person:'walk',opt:{who:i},name:NAMES[i]+', walking',tab:'people',still:1,icon:F?`<img alt="" style="width:100%;height:100%;object-fit:cover" src="${F}">`:''});});const ic=k=>`<img alt="" style="width:100%;height:100%" src="data:image/webp;base64,${PICS[k]||PICS.walk}">`;for(const k of this.W.people?.kinds||[{id:'walk',name:'Person out walking'},{id:'woman',name:'Woman',opt:{sex:'woman'}},{id:'man',name:'Man',opt:{sex:'man'}},{id:'still',name:'Person standing still',opt:{still:1}},WIZ[0],WIZ[1]]){const o=typeof k==='string'?{id:k,name:k.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase())}:k;if(!this.items.some(i=>i.id==='p_'+o.id))this.items.push({id:'p_'+o.id,person:o.id,opt:o.opt,name:o.name,tab:'people',still:1,icon:o.icon||ic(o.id)});}}
  toast(s,ms){this.W.ui.toast(s,ms);}
  get aloft(){return this.spec||this.flying;}

  // ---- modes
  setMode(m,quiet){const W=this.W,P=W.player;if(W.drive&&m==='spectator')this.api.exitCar();const was=this.spec;if(!was&&m==='spectator')this.back=this.on?'creative':'survival';this.on=m==='creative';this.spec=m==='spectator';W.god=m!=='survival'||!!this.godKeep;if(!this.on){if(this.flying)W.soft=1;this.flying=false;}if(this.spec){this.drop();this.api.setView(null);}
    if(!W.drive)P.col.setEnabled(!this.spec);this.snap();P.v.set(0,0,0);
    if(was&&!this.spec){const f=this.floorBelow(P.p);if(!this.on)this.jumpTo(P.p.x,f,P.p.z);else this.flying=P.p.y>f+1;const it=W.ui.slots?.[W.ui.sel];if(it){this.api.setView(it);this.select(it);}}
    const tip=m==='creative'?W.ui.tip?.('creative',[['Space twice','fly'],['E','toolbox'],['X','delete'],['Middle click','copy'],['U','undo'],['G','back to normal']]):m==='spectator'?W.ui.tip?.('spectator',[['W A S D','fly where you look'],['Space, Ctrl','up, down'],['Wheel','speed'],['B','back']]):W.ui.endTip?.();
    if(!quiet)this.toast(tip?{creative:'Creative mode',spectator:'Spectator mode'}[m]:{creative:'Creative mode. Double Space to fly, E for the toolbox',spectator:'Spectator mode. Fly anywhere, walls let you through',survival:'Back to normal play'}[m],2600);W.ui.setMode?.(m);this.hint();}
  toggleFly(v=!this.flying){this.flying=v;this.snap();this.W.player.v.y=0;if(v&&!this.spec)this.W.ui.tip?.('fly',[['Space','up'],['Ctrl','down'],['Shift','faster'],['Wheel','speed'],['Space twice','stop flying']]);this.hint();}
  snap(){const c=this.W.phys.cc;if(this.aloft)c.disableSnapToGround();else c.enableSnapToGround(.32);}
  floorBelow(p){const h=this.W.phys.ray(new V3(p.x,p.y+.5,p.z),{x:0,y:-1,z:0},400,null);return h?h.p.y+.05:this.W.ter.h(p.x,p.z)+.05;}
  jumpTo(x,y,z){const P=this.W.player;P.p.set(x,y,z);P.pp.copy(P.p);P.ey=y;P.body.setTranslation({x,y:y+.9,z},true);P.body.setNextKinematicTranslation({x,y:y+.9,z});}
  // Moves the player while flying. True when it did, so that walking is left out.
  step(dt){if(!this.aloft){this.vel.set(0,0,0);return false;}const W=this.W,P=W.player,I=W.in,cy=Math.cos(P.yaw),sy=Math.sin(P.yaw),free=this.spec||this.noclip,k=this.speed*(I.sprint?2.6:1);P.pp.copy(P.p);P.eye+=(1.66-P.eye)*Math.min(1,10*dt);
    let fx=-sy,fz=-cy,fy=0;if(this.spec){const c=Math.cos(P.pitch);fx*=c;fz*=c;fy=Math.sin(P.pitch);}const w=v1.set(I.mx*cy+I.my*fx,I.my*fy,-I.mx*sy+I.my*fz),l=w.length();if(l>1)w.divideScalar(l);w.y+=(I.jump?1:0)-(I.crouch?1:0);w.multiplyScalar(k);w.y*=.85+.15;
    this.vel.lerp(w,1-Math.exp(-(l||I.jump||I.crouch?7:10)*dt));const m=v2.copy(this.vel).multiplyScalar(dt);
    if(!free){const cc=W.phys.cc;cc.computeColliderMovement(P.col,{x:m.x,y:m.y,z:m.z},undefined,((G.PLAYER<<16)|(G.ALL&~G.PLAYER))>>>0);const q=cc.computedMovement();if(this.vel.y<0&&I.crouch&&q.y>m.y*.3&&!this.spec){this.toggleFly(false);}m.set(q.x,q.y,q.z);}
    const R=W.size/2+30;P.p.add(m);if(!W.flat?.on){if(!W.metro?.below)P.p.x=clamp(P.p.x,-R,R);}else P.p.y=Math.max(P.p.y,-20);P.p.z=clamp(P.p.z,-R,R);P.p.y=clamp(P.p.y,W.ter.h(P.p.x,P.p.z)+(this.spec?-1.2:.02),420);P.body.setNextKinematicTranslation({x:P.p.x,y:P.p.y+.9,z:P.p.z});P.v.set(0,0,0);P.sp=0;P.gr=false;P.air=0;P.swim=false;P.tired=0;return true;}

  // ---- things
  size(ps){const b=boxes(ps,0),o=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<b.length;i+=6)for(let a=0;a<3;a++){o[a]=Math.min(o[a],b[i+a]);o[a+3]=Math.max(o[a+3],b[i+a+3]);}return o;}
  fresh(it){const T={it,name:it.name,sc:1,x:0,y:0,z:0,q:new Q()};if(it.plant){T.plant=it.plant;const S=this.plants.set(it.plant),r=Math.min(S.r||.5,1.5);T.bb=[-r,0,-r,r,S.h||1,r];}else if(it.plan){T.plan=it.plan;T.pal=it.pal;const h=this.W.stream.lods.plans[it.plan],r=h.r*.68;T.bb=[-r,0,-r,r,h.h||6,r];}
    else if(it.tab==='vehicles'){T.car=it.car||it.id;if(it.color)T.color=it.color;T.bb={tank:[-1.8,0,-3.6,1.8,2.6,3.6],apc:[-1.4,0,-3.5,1.4,2.6,3.5],cargo:[-1.2,0,-3.4,1.2,2.9,3.4],heli:[-1.2,0,-1.8,1.2,2.7,5.8]}[T.car]||wingBox(T.car)||[-.95,0,-2.4,.95,1.5,2.4];}else if(it.creature){T.mon=it.creature;const r={warden:1,brute:1,weaver:1.6,lurker:1.4,leviathan:1.4,watcher:.8}[it.creature]||.6;T.bb=[-r,0,-r,r,{warden:3.5,leviathan:4,hound:1.3,lurker:1.2,dragger:1.2}[it.creature]||2.4,r];}else if(it.tab==='people'){T.person=it.person||it.id;T.bb=[-.3,0,-.3,.3,1.8,.3];}
    else{const o=it.make();T.ps=copyPs(o.ps||o.pieces);T.lights=o.lights||[];T.use=o.use||[];T.doors=o.doors||[];T.bb=this.size(T.ps);}return T;}
  massOf(T){if(T.mass)return T.mass;let m=0;for(const p of T.ps||[])m+=this.W.des.massOf({...p,mass:0,s:p.s.map(v=>v*T.sc)});return m;}
  bake(T,id,whole){const k=T.sc,tilt=!level(T.q),st=!whole&&T.ps.some(p=>STRUCT[p.sup]);let tot=0;const ms=T.ps.map(p=>{const m=this.W.des.massOf({...p,mass:0,s:p.s.map(v=>v*k)});tot+=m;return m;});
    return T.ps.map((p,i)=>{const o={...p,p:p.p.map(v=>v*k),s:p.s.map(v=>v*k),grp:st&&!STRUCT[p.sup]?id+'.'+i:id};if(whole)delete o.sup;if(T.mass)o.mass=ms[i]/tot*T.mass;if(k!==1&&p.b!==0)o.b=(p.b??.008)*k;if(tilt){v1.set(...o.p).applyQuaternion(T.q);o.p=[v1.x,v1.y,v1.z];const r=p.r||[0,0,0];e1.set(r[0],r[1],r[2],'YXZ');e1.setFromQuaternion(q1.setFromEuler(e1).premultiply(T.q),'YXZ');o.r=[e1.x,e1.y,e1.z];}return o;});}
  build(T,whole){const W=this.W;T.gone=0;if(!this.things.includes(T))this.things.push(T);
    if(T.car){const v=this.api.addCar(T.car,T.color||null,T.x,T.z,yawOf(T.q),T.y+.3);v.thing=T;T.v=v;return T;}
    if(T.person){T.o=W.people?.spawn(T.x,T.z,{...T.it?.opt,y:T.y,yaw:yawOf(T.q)+PI});if(!T.o){T.gone=1;this.things.splice(this.things.indexOf(T),1);}return T;}
    if(T.mon){T.o=W.creatures?.spawn(T.mon,T.x,T.z,{y:T.y,yaw:yawOf(T.q)+PI});if(!T.o){T.gone=1;this.things.splice(this.things.indexOf(T),1);this.toast('Creatures are switched off in Settings');}return T;}
    if(T.plant){this.plants.add(T);return T;}
    if(T.plan){this.lot(T);return T;}
    const id='made'+(++this.n),yaw=level(T.q)?yawOf(T.q):0,S=W.stream,B=S.prop({x:T.x,y:T.y,z:T.z,yaw,i:id},{pieces:this.bake(T,id,whole),lights:T.lights.map(l=>({...l,p:l.p.map(v=>v*T.sc),i:l.i||5,r:l.r||7,grp:id})),use:T.use.map(u=>({...u,p:u.p.map(v=>v*T.sc),grp:id}))},1);B.thing=T;T.B=B;T.d=null;
    (T.doors||[]).forEach((d,i)=>S.hooks.door(B,{...d,p:d.p.map(v=>v*T.sc),w:d.w*T.sc,h:d.h*T.sc},i));for(const D of B.doors)D.show(1);this.letters(T);S.solid([{x:T.x,y:T.y+1,z:T.z,r:4}],2000);return T;}
  // Lettering on signs taken out of the box: a small picture of its own for each word
  letters(T){this.unletter(T);if(!T.B)return;T.txt=[];for(let i=0;i<T.B.n;i++){const p=T.B.ps[i];if(!p.txt)continue;const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.font='600 64px Georgia, serif';g.textAlign='center';g.textBaseline='middle';const w=Math.min(500,g.measureText(p.txt).width||200);g.fillStyle=p.tc||'#fff';g.fillText(p.txt,256,50,500);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
      const W_=p.tw||p.s[0]*.9,h=Math.min(p.th||p.s[1]*.8,W_/w*80),cy=p.k==='cyl',mat=patch(new THREE.MeshStandardMaterial({map:t,transparent:true,depthWrite:false,roughness:.6,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),'plain',{SIGN:1});
      for(const f of cy?[1]:[1,-1]){const m=new THREE.Mesh(new THREE.PlaneGeometry(h*512/80,h*96/80),mat);m.matrixAutoUpdate=false;m.renderOrder=2;m.userData.o=cy?new THREE.Matrix4().makeRotationX(-PI/2).setPosition(0,p.s[1]/2+.004,0):new THREE.Matrix4().makeRotationY(f>0?0:PI).setPosition(0,0,f*(p.s[2]/2+.004));m.userData.i=i;m.matrix.multiplyMatrices(T.B.ent(i).wm,m.userData.o);this.W.scene.add(m);T.txt.push(m);}}}
  unletter(T){for(const m of T.txt||[]){this.W.scene.remove(m);m.geometry.dispose();m.material.map.dispose();m.material.dispose();}T.txt=null;}
  // Takes a thing out of the world but keeps what is needed to build it again
  unbuild(T){const W=this.W;if(T.nid)W.net?.taken(T);this.pose(T);this.unletter(T);T.gone=1;const i=this.things.indexOf(T);if(i>=0)this.things.splice(i,1);
    if(T.B){this.leave(T.B);T.B=null;}if(T.d){const k=W.des.live.indexOf(T.d);if(k>=0)W.des.drop(k);T.d=null;}
    if(T.v){if(T.v===W.drive)this.api.exitCar();if(W.fleet.recs.includes(T.v.rec))W.fleet.remove(T.v);T.v=null;}if(T.o){if(!T.o.gone)(T.mon?W.creatures:W.people).remove(T.o);T.o=null;}if(T.plant)this.plants.drop(T);if(T.L)this.unlot(T);}
  leave(B){const W=this.W,i=W.buildings.indexOf(B);if(i>=0)W.buildings.splice(i,1);W.stream.clear(B);B.lights.length=0;B.thing=null;W.near=(W.near||[]).filter(b=>b!==B);}
  pose(T){if(T.d?.body){const t=T.d.body.translation(),r=T.d.body.rotation();m1.compose(v1.set(t.x,t.y,t.z),q1.set(r.x,r.y,r.z,r.w),ONE).multiply(T.rel);m1.decompose(v1,q1,v2);T.x=v1.x;T.y=v1.y;T.z=v1.z;T.q.copy(T.tilt?q1.multiply(T.tilt):q1);}else if(T.v){const p=T.v.pos;T.x=p.x;T.y=p.y;T.z=p.z;T.q.copy(yq(yawOf(T.v.q)));}return T;}
  // destruct.js tells when the site of a thing became one loose body
  loosed(d,rel){const T=d.B.thing;if(!T)return;T.d=d;T.rel=rel;T.tilt=level(T.q)?null:T.q.clone();d.thing=T;d.keep=1;d.name=T.name;for(const D of d.B.doors)this.W.stream.hooks.undoor(D);d.B.doors=[];if(T.B)this.trash.push(T.B);T.B=null;}
  // Physics on, or fixed in place
  free(T,on){if(!T.ps)return;if(on){if(T.d)return;const B=T.B;if(!B)return;if(B.dead||T.ps.some(p=>STRUCT[p.sup])){this.leave(B);T.B=null;this.build(T,1);}const e=T.B.ent([...Array(T.B.n).keys()].find(i=>!T.B.isDead(i))||0);const S=this.W.store;if(S)S.quiet=1;/* what is in the drawers stays there */this.W.des.loose(e,e.wp,{x:0,y:0,z:0},.02);if(S)S.quiet=0;T.d?.body.setLinvel({x:0,y:0,z:0},true);T.d?.body.setAngvel({x:0,y:0,z:0},true);}
    else if(T.d){this.pose(T);const k=this.W.des.live.indexOf(T.d);if(k>=0)this.W.des.drop(k);T.d=null;this.build(T);}}
  rebuild(T){const loose=!!T.d;this.unbuild(T);T.bb=T.ps?this.size(T.ps):T.bb;this.build(T);if(loose)this.free(T,1);return T;}
  // Whole houses use the rows left free at the end of the stream's list of lots
  lot(T){const S=this.W.stream;let L=S.lots.find(l=>l.off);const y=yawOf(T.q),l={plan:T.plan,pal:T.pal,x:T.x,y:T.y,z:T.z,yaw:y};const i=L?L.i:S.lots.length;if(i>=S.table.image.width){this.toast('That is as many houses as fit');T.gone=1;this.things.splice(this.things.indexOf(T),1);return;}const N=S.lot(l,i);N.thing=T;S.lots[i]=N;T.L=N;return N;}
  unlot(T){const S=this.W.stream,L=T.L;T.L=null;if(L.B?.ready){L.sv.dead=null;L.B.hurts=0;L.gone=1;S.fell(L);}else if(L.B||L.q)L.gone=1;S.unmesh(L);const o=L.i*4,tb=S.table.image.data;L.off=1;L.thing=null;L.x=1e6;L.z=1e6;L.mf=L.ff=0;L.up=0;tb.fill(0,o,o+4);S.table.needsUpdate=true;S.plan(L.plan).mid.key=0;}

  // ---- looking at things
  ray(max=60){const c=this.W.cam,o=c.getWorldPosition(new V3()),d=this.ptr?new V3(this.ptr.x,this.ptr.y,.5).unproject(c).sub(o).normalize():c.getWorldDirection(new V3()),h=this.W.phys.ray(o,d,max,null);if(this.W.drive&&h?.e?.v===this.W.drive)return{o,d,h:null};
    let b=h?h.t:max,P=null;for(const T of this.things)if(T.plant&&!T.ghost){const S=T.S,s=T.sc,tree=T.plant.tree!=null,r=(tree?S.r*.6:Math.max(.25,S.r*.8))*s,y=T.y+(tree?S.h*.65:S.h*.5)*s;v1.set(T.x-o.x,y-o.y,T.z-o.z);const t=v1.dot(d);if(t<.2||t>b)continue;const off=v1.addScaledVector(d,-t).length();if(off<Math.max(r,tree?S.h*.22*s:0)){b=t;P=T;}}
    return{o,d,h,plant:P};}
  // What the crosshair is on: {T} a thing, or something of the town that can become one
  look(max=60){const{h,plant}=this.ray(max);if(plant)return{T:plant,h};const e=h?.e;if(!e)return null;if(e.t==='piece')return e.B.thing?{T:e.B.thing,h,i:e.i}:e.B.L?.thing?{T:e.B.L.thing,h,e}:{e,h};if(e.t==='debris')return e.thing?{T:e.thing,h}:{d:e,h};if(e.t==='car')return e.v.thing&&!e.v.thing.gone?{T:e.v.thing,h}:{v:e.v,h};if(e.t==='door')return e.B.thing?{T:e.B.thing,h}:{D:e,h};if(e.t==='tree')return e.src?.thing?{T:e.src.thing,h}:{tree:e.src,h};if(e.t==='person')return{person:e.person||e,h};if(e.t==='creature')return{creature:e.c,h};return null;}
  // Turns something of the town into a thing that can be changed, copied and moved
  adopt(k){if(!k)return null;if(k.T)return k.T;const W=this.W;if(k.v){const v=k.v,T={it:this.items.find(i=>i.id===v.kind)||{id:v.kind,tab:'vehicles'},name:this.api.carName(v.kind),car:v.kind,color:v.rec.hex,v,sc:1,q:v.q.clone(),bb:[-v.size[0]/2,0,-v.size[2]/2,v.size[0]/2,v.size[1],v.size[2]/2]};v.thing=T;this.things.push(T);return this.pose(T);}
    if(k.e){const e=k.e,B=e.B,ms=(e.p.grp&&!STRUCT[e.p.sup]?B.grpEnts(e.p.grp):[e]).filter(x=>!x.dead),ps0=ms.map(m=>m.p),b=this.size(ps0),o=[(b[0]+b[3])/2,b[1],(b[2]+b[5])/2],pal=B.pal,w=B.world(o),g=e.p.grp,sub=p=>p.map((v,i)=>v-o[i]);
      const ps=copyPs(ps0).map(p=>{if(p.ck&&pal?.[p.ck]){const t=lin(pal[p.ck]);p.c=hex(lin(p.c).map((v,i)=>v/PL*t[i]));}delete p.ck;p.uo=o.map((v,i)=>v+(p.uo?.[i]||0));p.p=sub(p.p);delete p.grp;return p;}),lights=g?B.lights.filter(l=>l.d?.grp===g&&!l.lamp).map(l=>({c:'#'+l.col.getHexString(THREE.SRGBColorSpace),i:l.i,r:l.r,p:sub(l.d.p)})):[],use=g?B.uses.filter(u=>u.grp===g&&!u.dead).map(u=>({t:u.t,label:u.label,r:u.r,p:sub(u.p)})):[];
      for(const u of B.uses)if(g&&u.grp===g)u.dead=1;for(const m of ms)W.des.remove(m);for(const l of B.lights)if(g&&l.d?.grp===g){l.on=0;l.dead=1;}B.hold=null;
      const T={it:null,name:nameOf(e.p,ms.length),ps,lights,use,doors:[],sc:1,x:w.x,y:w.y,z:w.z,q:yq(B.yaw)};T.bb=this.size(ps);return this.build(T);}
    if(k.d){const d=k.d;if(!d.body)return null;const t=d.body.translation(),r=d.body.rotation(),ps=d.parts.map(q=>{const a=q.h.b.d,o=q.h.i*F,k=q.h.b.k;q.o.decompose(v1,q1,v2);e1.setFromQuaternion(q1,'YXZ');return{k:k==='panel'||k==='glass'?'box':k,...(k==='glass'?{g:1}:{}),b:k==='panel'?0:a[o+19],m:LAYERS_[a[o+28]]||'plastic',c:hex([a[o+20],a[o+21],a[o+22]]),e:a[o+23],in:a[o+29],lb:a[o+31],s:[...q.s],p:v1.toArray(),r:[e1.x,e1.y,e1.z],snd:d.snd,hp:40};});
      const i=W.des.live.indexOf(d);if(i>=0)W.des.drop(i);const T={it:null,name:nameOf(d.p,ps.length),ps,lights:[],use:[],doors:[],sc:1,x:t.x,y:t.y,z:t.z,q:new Q(r.x,r.y,r.z,r.w)};T.bb=this.size(ps);this.build(T);this.free(T,1);return T;}
    return null;}
  remove(k=this.look()){if(!k){this.toast('Look at something to delete it',1400);return false;}const W=this.W;if(k.tree){const t=k.tree;for(const a of W.solidGrid.values()){const i=a.indexOf(t);if(i>=0)a.splice(i,1);}if(t.tree===undefined){this.toast('This rock is part of the ground');return false;}W.chop?.forget(t);W.scat.remove(t.tree);const w=W.scat.T.list[t.tree];this.recol(t.x,t.z);const T={it:null,name:'Tree',plant:{tree:w.k},sc:w.s,x:w.x,y:w.y,z:w.z,q:yq(w.yaw||0),bb:[-1,0,-1,1,6,1]};this.undo.push(()=>this.build(T));W.sfx.play('branch_snap',{p:k.h.p,v:.8});return true;}
    if(k.D){const D=k.D;W.stream.hooks.undoor(D);D.B.doors=D.B.doors.filter(d=>d!==D);if(D.B.L)D.B.L.sv.doors[D.di]=1;W.sfx.play('ui_tick');return true;}
    if(k.person){const T=this.things.find(t=>t.o===k.person);if(T)this.unbuild(T);else W.people?.remove?.(k.person);W.sfx.play('ui_tick');return true;}
    if(k.creature){const T=this.things.find(t=>t.o===k.creature);if(T)this.unbuild(T);else W.creatures.remove(k.creature);W.sfx.play('ui_tick');return true;}if(k.e&&k.e.p.sup==='found'){this.toast('Foundations stay in the ground');return false;}const T=this.adopt(k);if(!T)return false;this.say(T,2);this.unbuild(T);this.undo.push(()=>{this.build(T);});W.sfx.play('ui_tick');this.mark=null;return true;}
  recol(x,z){const W=this.W;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const k=((x>>4)+a)+','+((z>>4)+b),c=W.tcols.get(k);if(c){for(const q of c)W.phys.drop(q);W.tcols.delete(k);}}W.tcell=null;}
  undoLast(){const f=this.undo.pop();if(!f){this.toast('Nothing to undo',1200);return;}f();this.W.sfx.play('ui_tick');}
  clone(T){this.pose(T);return{...T,ps:T.ps&&copyPs(T.ps),q:T.q.clone(),B:null,d:null,v:null,L:null,o:null,S:null,solid:null,txt:null,box:null,bk:null,ghost:0,gone:1,gid:0,grow:T.grow&&{...T.grow}};}
  duplicate(T){const C=this.clone(T),w=(T.bb[3]-T.bb[0])*T.sc+.15,y=this.W.player.yaw;C.x+=Math.cos(y)*w;C.z-=Math.sin(y)*w;this.build(C);this.W.sfx.play('ui_place');this.say(C);if(T.d)this.free(C,1);this.undo.push(()=>this.unbuild(C));return C;}
  pick(){const k=this.look();if(!k)return;if(k.tree?.tree!==undefined){const w=this.W.scat.T.list[k.tree.tree],n=this.W.scat.fk.trees[w.k].name;this.hold(this.items.find(i=>i.id==='t_'+n));return;}const T=k.T||k.e||k.d||k.v?this.peek(k):null;if(!T)return;this.hold(T.it||{id:'copy',name:T.name,tab:'props'},T);this.toast('Holding a copy: '+T.name,1500);}
  // A copy of what is looked at, leaving the original alone
  peek(k){if(k.T)return this.clone(k.T);const T=this.adopt(k);if(!T)return null;const C=this.clone(T);if(T.v)this.things.splice(this.things.indexOf(T),1),T.v.thing=null;return C;}
  launch(T,pow=14){this.W.sfx.play('swing_heavy',{p:new V3(T.x,T.y+.5,T.z),v:1.5});this.say(T);if(T.v){const b=T.v.body3;this.W.wakeCar(T.v);b.applyImpulse({x:0,y:T.v.mass*9,z:0},true);return;}if(!T.ps)return;this.free(T,1);const d=this.W.cam.getWorldDirection(new V3());T.d?.body.setLinvel({x:d.x*pow,y:d.y*pow+6,z:d.z*pow},true);T.d?.body.setAngvel({x:Math.random()*6-3,y:Math.random()*4-2,z:Math.random()*6-3},true);}
  smash(T){const W=this.W,n=v=>v.clone().add(new V3((Math.random()-.5)*.3,-.2,(Math.random()-.5)*.3));if(T.v){W.hurtCar(T.v,120,T.v.pos,new V3(0,-1,0));return;}if(!T.ps)return;this.pose(T);if(T.d)this.free(T,0);const B=T.B;if(!B)return;let k=0;for(let i=0;i<B.n;i++){const e=B.ent(i);if(e.dead)continue;const at=n(e.wp);if(k++<26&&Math.max(...e.p.s)>.06){W.des.remove(e);if(e.p.g)W.des.shatter(e,at);else W.des.spawnDebris({...e.p,mass:0},e,[0,0,0],at,new V3(Math.random()-.5,.3,Math.random()-.5),.8);}else W.des.remove(e);}W.sfx.breakSnd(T.ps[0].snd||'wood',1.5,{p:new V3(T.x,T.y+.5,T.z)});W.fx.dust(new V3(T.x,T.y+.4,T.z),6,.8);const C=this.clone(T);this.unbuild(T);this.undo.push(()=>this.build(C));}
  clear(){let n=0;for(const T of[...this.things]){this.unbuild(T);n++;}this.undo.length=0;return n;}
  // Around a repair of the town, which clears every loose and placed thing
  stash(){this.kept=[...this.things].filter(T=>!T.v&&!T.L);for(const T of this.kept){this.unbuild(T);T.box=null;}}
  restore(){for(const T of this.kept||[])this.build(T);this.kept=null;}

  // ---- the ghost in front of the crosshair
  select(it){this.drop();if(this.spec)return;if(it&&it.tab!=='weapons'&&it.tab&&!it.drug)this.hold(it);}
  hold(it,T){this.drop();if(this.spec)this.setMode('creative');if(!it)return;T=T||this.fresh(it);this.W.trig=0;T.ghost=1;this.held={it,T,rot:0,up:0,phys:!it.still&&!T.car&&!T.plan&&!T.plant&&it.id!=='copy',h:[]};this.api.setView(null);const W=this.W;
    if(T.ps){const ps=T.ps,P=pack(ps.map(p=>({...p,in:W.inB?1:0,grp:undefined}))),bl=P.blocks.map(q=>W.prims.block(q.k,P.D.slice(q.o*F,(q.o+q.n)*F),1));this.held.h=ps.map((p,i)=>{e1.set(...(p.r||[0,0,0]),'YXZ');return{h:{b:bl[P.blk[i]],i:P.slot[i]},m:new THREE.Matrix4().makeRotationFromEuler(e1).setPosition(...p.p),s:new V3(...p.s)};});this.held.bl=bl;}
    else if(T.plant)this.plants.add(T);else if(T.car){const v=this.held.v=W.fleet.get(T.car,T.color);v.group.visible=true;v.group.traverse(o=>{if(o.isMesh)o.layers.mask=3;});W.scene.add(v.group);T.bb=wingBox(T.car)||[-v.size[0]/2,0,-v.size[2]/2,v.size[0]/2,v.size[1],v.size[2]/2];}
    else if(T.plan){const L=this.lot(T);if(L)L.ghost=1;}this.aim();this.hint();}
  drop(){const H=this.held;if(!H)return;const T=H.T,W=this.W;this.held=null;for(const b of H.bl||[])W.prims.show(b,0);if(T.plant)this.plants.drop(T);if(T.L){T.L.ghost=0;this.unlot(T);}if(H.v){W.scene.remove(H.v.group);(W.fleet.pool[T.car]||(W.fleet.pool[T.car]=[])).push(H.v);}T.ghost=0;this.line.visible=false;this.hint();}
  aim(){const H=this.held,T=H.T,W=this.W,P=W.player,k=T.sc,b=T.bb.map(v=>v*k),{o,d,h}=this.ray(T.plan?80:T.bb[5]>4&&T.car?60:this.aloft?45:14),big=T.plan||T.car,snap=H.it.snap;let yaw=(snap?Math.round(P.yaw/(PI/2))*PI/2:T.plan||T.plant?0:P.yaw)+H.rot,n=h?.n||UP;const p=v1;
    if(h)p.copy(h.p);else{p.copy(o).addScaledVector(d,T.plan?26:Math.max(5,(b[5]-b[2])+2));const f=W.phys.ray(new V3(p.x,p.y+.3,p.z),{x:0,y:-1,z:0},60,null);p.y=f?f.p.y:W.ter.h(p.x,p.z);n=UP;}
    let y=p.y-(b[1]>0?b[1]:0);const hung=T.ps&&T.bb[1]>.6;H.bad=0;
    if(Math.abs(n.y)<.5&&!big&&!T.plant){const a=Math.atan2(n.x,n.z);if(!snap)yaw=a+H.rot;const c=Math.cos(yaw-a),s=Math.sin(yaw-a),ext=snap?0:Math.max(...[[b[0],b[2]],[b[0],b[5]],[b[3],b[2]],[b[3],b[5]]].map(([x,z])=>-(z*c-x*s)));p.x+=n.x*(ext+.004);p.z+=n.z*(ext+.004);if(hung||b[4]-b[1]<.6)y=p.y-(b[1]+b[4])/2;else{const f=W.phys.ray(new V3(p.x+n.x*.05,p.y+.02,p.z+n.z*.05),{x:0,y:-1,z:0},6,null);if(f)y=f.p.y-(b[1]>0?b[1]:0);}}
    else if(n.y<-.5&&!big)y=p.y-b[4];
    if(snap){p.x=Math.round(p.x*4)/4;p.z=Math.round(p.z*4)/4;y=Math.round(y*100)/100;}if(T.plan){let hi=-1e9;for(const[x,z]of[[b[0],b[2]],[b[3],b[2]],[b[0],b[5]],[b[3],b[5]],[0,0]])hi=Math.max(hi,W.ter.h(p.x+x*.8,p.z+z*.8));y=hi+.02;}
    if(T.plant&&n.y<.5)y=W.ter.h(p.x,p.z);if(PLANES[T.car]&&H.v){const l=b[5]+3,a=Math.hypot(p.x-P.p.x,p.z-P.p.z);if(a<l){p.x=P.p.x-Math.sin(P.yaw)*l;p.z=P.p.z-Math.cos(P.yaw)*l;}y=W.ter.h(p.x,p.z);} /* not on one's own head */T.x=p.x;T.y=y+H.up;T.z=p.z;T.q.setFromAxisAngle(UP,yaw);H.dist=h?h.t:0;return T;}
  ghost(){const H=this.held,T=H.T,W=this.W;this.aim();m1.compose(v1.set(T.x,T.y,T.z),T.q,v2.set(1,1,1));const k=T.sc;for(const g of H.h){m2.copy(g.m);const e=m2.elements;e[12]*=k;e[13]*=k;e[14]*=k;m2.premultiply(m1).scale(v2.copy(g.s).multiplyScalar(k));W.prims.setMatrix(g.h,m2);}
    if(T.plant)this.plants.t=0;if(H.v){H.v.group.position.set(T.x,T.y+.02,T.z);H.v.group.quaternion.copy(T.q);}
    if(T.L){const L=T.L,y=yawOf(T.q),c=Math.cos(y),s=Math.sin(y);Object.assign(L,{x:T.x,y:T.y,z:T.z,yaw:y,mat:[c,0,-s,0,0,1,0,0,s,0,c,0,T.x,T.y,T.z,1]});Object.assign(L.l,{x:T.x,y:T.y,z:T.z,yaw:y});W.stream.plan(L.plan).mid.key=0;}
    this.outline(T);}
  outline(T){const l=this.line,b=T.bb,k=T.sc;l.visible=true;m1.compose(v1.set(T.x,T.y,T.z),T.q,v2.set(k,k,k));m2.makeScale(b[3]-b[0]+.02,b[4]-b[1]+.02,b[5]-b[2]+.02).setPosition((b[0]+b[3])/2,(b[1]+b[4])/2,(b[2]+b[5])/2);l.matrix.multiplyMatrices(m1,m2);l.matrixWorldNeedsUpdate=true;}
  place(){const H=this.held;if(!H)return null;this.aim();const T=this.clone(H.T);if(PLANES[T.car]&&!this.W.flat?.on){const s=this.W.planes.spot(T.car,T.x,T.z,yawOf(T.q),45,null,1);if(!s){this.toast(`No room for the ${PLANES[T.car].toLowerCase()} here. Try an open field or a wide road`);return null;}T.x=s.x;T.y=s.y;T.z=s.z;T.q.copy(yq(s.yaw));}T.it=H.it.id==='copy'?null:H.it;if(H.it.tab==='people'&&!this.W.people?.spawn){this.toast('People are not ready yet');return null;}this.build(T);if(T.gone)return null;if(H.phys&&T.ps){this.free(T,1);T.d?.body.setLinvel({x:0,y:-.2,z:0},true);}this.W.net?.placed(T,H.phys&&T.ps?1:0);
    this.undo.push(()=>{if(!T.gone)this.unbuild(T);});this.W.sfx.play('ui_place');this.say(T);return T;}
  // what a thing is made of, heard when it is put down, copied or taken away
  say(T,v){const s=T.ps?.[0]?.snd||(T.car?'metal':T.person||T.mon?'fabric':T.plant&&T.plant.tree==null?T.S?.snd||'foliage':'wood'),p=new V3(T.x,T.y+.2,T.z);if(v)this.W.sfx.touch(s,{p,v});else this.W.sfx.impact(s,.5,{p,size:T.bb?Math.max(...[0,1,2].map(i=>T.bb[i+3]-T.bb[i]))*T.sc:undefined});}
  // Put n of something in front of the player without holding it
  spawn(it,n=1){const out=[],was=this.held;if(it.tab==='weapons'||it.drug)return out;this.drop();this.hold(it);if(!this.held)return out;const b=this.held.T.bb,w=Math.max(b[3]-b[0],.4)+(it.plan?4:.25),P=this.W.player,c=Math.cos(P.yaw),s=Math.sin(P.yaw);this.ghost();const x=this.held.T.x,z=this.held.T.z,y0=this.held.T.y,aim=this.aim,per=Math.ceil(Math.sqrt(n));
    for(let i=0;i<n;i++){const a=(i%per-(per-1)/2)*w,f=(i/per|0)*w;this.aim=()=>{const T=this.held.T;T.x=x+c*a-s*f;T.z=z-s*a-c*f;T.y=n>1&&!this.W.inB?this.W.ter.h(T.x,T.z)-(b[1]>0?b[1]:0)+(Math.abs(y0-this.W.ter.h(x,z))<.3?0:y0-this.W.ter.h(x,z)):y0;return T;};const T=this.place();if(T)out.push(T);}delete this.aim;if(aim!==Creative.prototype.aim)this.aim=aim;this.drop();if(was)this.hold(was.it);return out;}

  // ---- keys and mouse. True when the press was used up here
  key(e){const W=this.W,c=e.code,H=this.held;if(W.ui.over||e.ctrlKey&&/^Key[XU]$/.test(c))return false;if(W.drive&&!/^Key[GB]$/.test(c))return false;if(e.repeat&&/^Key[GBTXFZ]$/.test(c))return true;
    if(/^Key[GB]$/.test(c)&&W.worlds?.survival){this.toast('This is a survival world');return true;}if(c==='KeyG'){this.setMode(this.on?'survival':'creative');return true;}if(c==='KeyB'){this.setMode(this.spec?this.back||'survival':'spectator');return true;}if(W.drive)return false;
    if(H&&c==='KeyR'){H.rot+=e.shiftKey?PI/36:H.it.snap?PI/2:PI/4;return true;}if(H&&c==='KeyQ'){if(!H.T.ps)return true;H.phys=!H.phys;this.hint();this.toast(H.phys?'It will fall and roll':'It will stay where you put it',1300);return true;}
    if(!this.on)return false;if(c==='KeyX'){H?this.empty():this.remove();return true;}if(c==='KeyU'){this.undoLast();return true;}
    if(c==='KeyQ'){const k=this.look(8);if(k&&(k.T?.ps||k.d)){const T=this.adopt(k);if(!T)return false;const on=k.d?false:!T.d;this.free(T,on);this.toast(on?T.name+': physics on':T.name+': fixed in place',1300);return true;}}
    return false;}
  empty(){this.drop();const u=this.W.ui,i=u.slots?.findIndex(s=>s?.id==='hands')??-1;if(i>=0)u.selectSlot(i,true);}
  btn(n,down){if(!down)return false;/* a button let go is let go in every mode */if(n==='jump'&&down&&this.on&&!this.W.drive){const t=globalThis.event?.timeStamp||performance.now();if(t-(this.jt||-1e4)<350){this.jt=0;this.toggleFly();return false;}this.jt=t;}
    if(this.W.drive)return false;if(this.spec)return/fire|aim|use|reload|camera|light/.test(n)&&n!=='light';if(n==='camera'&&this.on){if(down)this.pick();return true;}
    if(this.held){if(n==='fire'){if(down)this.place();return true;}if(n==='aim'){if(down)this.empty();return true;}}return false;}
  wheel(e){const H=this.held,s=-Math.sign(e.deltaY||e.deltaX||0);if(this.W.drive||this.W.ui.held?.has('zoom'))return false;if(H){if(e.altKey){H.T.sc=clamp(H.T.sc*(s>0?1.1:1/1.1),H.T.plan||H.T.car?1:.15,H.T.plan||H.T.car?1:6);this.hint();}else H.up=clamp(H.up+s*(e.shiftKey?.02:.1),-4,30);return true;}if(this.aloft){this.speed=clamp(this.speed*(s>0?1.2:1/1.2),1.5,60);this.hint();return true;}return false;}
  hint(){const H=this.held,a=[];if(this.spec)a.push('Spectator · '+this.speed.toFixed(0)+' m/s');else if(this.on)a.push(this.flying?'Creative · flying '+this.speed.toFixed(0)+' m/s':'Creative');
    this.W.ui.setCreative?.(a.join(''),H?[H.T.name+(H.T.sc!==1?' ×'+H.T.sc.toFixed(2):''),[['Click','place'],['R','turn'],['Wheel','height'],['Alt+wheel','size'],...(H.T.ps?[['Q',H.phys?'physics on':'fixed']]:[]),['Right click','put away']]]:null);}

  // ---- each frame
  tick(dt){const W=this.W;for(const B of this.trash)this.leave(B);this.trash.length=0;if(this.held){if(W.drive)this.drop();else this.ghost();}else if(this.mark&&!this.mark.gone){this.pose(this.mark);this.outline(this.mark);}else this.line.visible=false;this.plants.update(dt);if(!this.ppl&&W.people?.spawn)this.addPeople();
    if(this.things.length){const P=W.player.p;for(const T of this.things){if(T.txt&&T.d){this.pose(T);const Bm=m1.compose(v1.set(T.x,T.y,T.z),T.tilt?q1.copy(T.q).multiply(T.tilt.clone().invert()):T.q,ONE).clone();for(const m of T.txt){const p=T.ps[m.userData.i];e1.set(...(p.r||[0,0,0]),'YXZ');m2.makeRotationFromEuler(e1).setPosition(...p.p.map(v=>v*T.sc)).premultiply(Bm);m.matrix.multiplyMatrices(m2,m.userData.o);m.matrixWorldNeedsUpdate=true;}}
        // loose things far away wait asleep, because the ground under them is not there
        const d=T.d;if(d?.body){const t=d.body.translation(),far=Math.hypot(t.x-P.x,t.z-P.z);if(far>70&&!d.wait){d.wait=1;d.body.setBodyType(RAPIER.RigidBodyType.Fixed,false);}else if(far<60&&d.wait){d.wait=0;d.body.setBodyType(RAPIER.RigidBodyType.Dynamic,true);}}
        // walls that lost what they stood on come down
        const B=T.B;if(B&&B.hurts&&B.hurts!==T.seen){T.seen=B.hurts;if(T.txt)for(const m of T.txt)m.visible=!B.isDead(m.userData.i);if(T.ps.some(p=>STRUCT[p.sup])){const f=floats(B.G,B.ps.map(p=>({...p,grp:null})),B.dead);let n=0;for(let i=0;i<B.n&&n<14;i++)if(f[i]&&!B.isDead(i)){const e=B.ent(i),dir=new V3(Math.random()*.4-.2,-.4,Math.random()*.4-.2);if(STRUCT[e.p.sup]||e.p.g)W.des.break(e,e.wp,dir,.3,n>1);else W.des.loose(e,e.wp,dir,.2);n++;}if(n)T.seen=-1;}}}}}
}
const FKN={found:'Foundation',wall:'Wall panel',floor:'Floor panel',roof:'Roof panel',trim:'Trim'};
export function nameOf(p,n=1){const k=(p.kind?nameFor(p.kind,'s_'):p.fk?nameFor(p.fk):'')||FKN[p.sup]||(p.g?'Glass':String(p.m||'Piece').replace(/_/g,' '));return k.replace(/^./,c=>c.toUpperCase());}
