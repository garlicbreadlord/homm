// Blender scenery: arches round the rifts, swamp trees and cattails in the shallows, the realm's own things only there; solid, breakable, repaired; toolbox.
const Q=W.scenery,R=W.realm,o={bad:[]},no=(c,t)=>{if(!c)o.bad.push(t);},wait=()=>new Promise(r=>setTimeout(r,0)),cnt=k=>Q.sets[k].near.count+Q.sets[k].far.count,V=W.cam.position.constructor;
o.places={};for(const q of Q.recs)o.places[q.k]=(o.places[q.k]||0)+1;o.wet=Q.recs.filter(q=>q.k==='swamptree').map(q=>+(q.y-W.ter.h(q.x,q.z)).toFixed(2));
o.rifts=[];for(const f of R.rifts){const a=Q.recs.find(q=>q.k==='riftarch'&&q.x===f.x);no(a,'no arch at '+f.name);
  await GAME.go(f.x+Math.sin(a.yaw)*4,f.z+Math.cos(a.yaw)*4,a.yaw);step(12);no(a.B,'arch is not solid at '+f.name);no(cnt('riftarch')>0,'arch not drawn at '+f.name);const was=R.on;input({my:1});let n=0;while(R.on===was&&n++<220){step(2);await wait();}no(R.on!==was,'cannot walk in at '+f.name);
  // straight on, through the arch and out behind it
  n=0;const s=[P.p.x,P.p.z];step(150);input({my:0});await wait();o.rifts.push([f.name,Math.round(f.x),Math.round(f.z),+hyp(P.p.x-s[0],P.p.z-s[1]).toFixed(1)]);no(hyp(P.p.x-s[0],P.p.z-s[1])>3,'stuck in the arch at '+f.name);if(R.on===was){}step(160);await wait();}
if(R.on){R.toggle();await wait();step(90);}no(!R.on,'back');
{const t=Q.recs.find(q=>q.k==='standstone');await GAME.go(t.x+5,t.z,Math.PI/2);step(20);no(!t.B&&cnt('standstone')===0,'standing stones in daylight');
 R.toggle();await wait();step(100);await GAME.go(t.x+5,t.z,Math.PI/2);step(20);no(t.B,'standing stone not solid');no(cnt('standstone')>0,'standing stone not drawn');input({my:1});step(200);input({my:0});no(hyp(P.p.x-t.x,P.p.z-t.z)>.45,'walked through a standing stone');
 for(const k of['standstone','bonepile']){const q=Q.recs.filter(q=>q.k===k)[k==='bonepile'?1:7];await GAME.go(q.x+3,q.z,Math.PI/2);step(20);const n0=cnt(k),B=q.B;no(B,'no '+k);if(!B)continue;const l=W.log.length;let i=0;for(;i<60&&!(B.dead&&B.dead.some(v=>v));i++)W.des.hit(B.ent(0),60,B.world([0,.3,0]),new V(-1,0,0),2);step(10);o[k]=[i+1+' hits',W.log.slice(l).map(e=>e[0]).filter((v,i,a)=>a.indexOf(v)===i).join()];no(cnt(k)<=n0,'broken '+k+' still stands');}
 o.calls=GAME.stats().props;const T=Q.recs.filter(q=>q.k==='standstone')[7];no(T.dead||T.B?.dead,'forgot the broken tree');GAME.repair?GAME.repair():(W.stream.repair(),Q.repair());step(10);await GAME.go(T.x+3,T.z,Math.PI/2);step(20);no(T.B&&!T.B.dead,'not repaired');
 R.toggle();await wait();step(100);no(!T.B,'realm things stay in the day');}
{const q=Q.recs.find(q=>q.k==='swamptree');await GAME.go(q.x+6,q.z,0);step(20);no(q.B,'swamp tree');no(cnt('swamptree')>0&&cnt('cattails')>0,'lagoon is bare');const r=Q.recs.find(q=>q.k==='cattails');await GAME.go(r.x+2.5,r.z,Math.PI/2);step(10);const l=W.log.length;input({my:1});step(120);input({my:0});o.brush=W.log.slice(l).some(e=>e[0]==='brush');}
{const F=W.creative;o.box=['deadtree','swamptree','standstone','bonepile','eggsacs','riftarch','cattails'].map(k=>W.items.some(i=>i.id==='s_'+k||i.id==='o_'+k||new RegExp('_?'+k+'$').test(i.id))?1:0).join('');}
return o;
