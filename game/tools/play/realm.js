// The Shadow Realm: rifts stand free, walking and driving through them swaps the town and back, death wakes you in daylight,
// lamps, people, weather and time come back as they were.
const Q=W.realm,o={bad:[]},no=(c,t)=>{if(!c)o.bad.push(t);},wait=()=>new Promise(r=>setTimeout(r,0));
o.rifts=Q.rifts.map(r=>r.name+' '+Math.round(r.x)+','+Math.round(r.z));const s=W.town.spawn;o.near=Math.round(Q.nearest(s.x,s.z).d);no(o.near<30,'no rift near the start');
await GAME.go(s.x,s.z,s.yaw);step(200);const lamps=()=>W.lamps.filter(l=>l.on).length,cols=()=>W.lamps.slice(0,60).map(l=>l.col.getHexString()+l.flick).join(),rooms=()=>W.lights.filter(l=>l.B&&!l.lamp&&l.on).length;
const before=[lamps(),cols(),W.time,W.weather],r0=rooms();
for(const r of Q.rifts){const was=Q.on;await GAME.go(r.x+Math.sin(r.yaw||0)*3,r.z+Math.cos(r.yaw||0)*3,r.yaw||0);step(30);no(Q.on===was,'swapped too early at '+r.name);input({my:1});let n=0;while(Q.on===was&&n++<200){step(2);await wait();}input({my:0});no(Q.on!==was,'could not walk into '+r.name);step(90);await wait();no(Q.on!==was,'came straight back at '+r.name);
  if(Q.on){no(W.time==='realm','time');no(lamps()===0,'a lamp burns');}}
if(!Q.on){Q.toggle();await wait();step(80);}no(Q.on,'toggle in');step(300);no(Q.k===1,'growth '+Q.k);{const f=W.people,n=f.near.length+f.far.length;W.people.draw();no(f.near.length+f.far.length===0,'people are seen, not only their shadows');}
o.rooms=[r0,rooms()];Q.keep('time','dusk');W.hurt(5);step(5);no(!Q.on,'death did not wake us');no(W.time==='dusk','kept time '+W.time);no(Math.hypot(P.p.x-s.x,P.p.z-s.z)<3,'not at the start');GAME.setTime('day');step(100);
no(lamps()===before[0],'lamps '+lamps()+' were '+before[0]);no(cols()===before[1],'lamp colours');no(W.people.on!==false,'people stay away');step(600);o.people=W.people.list.length;
{const r=Q.rifts[1];const a=W.scenery?.recs.find(q=>q.k==='riftarch'&&q.x===r.x),y=a?a.yaw:Math.PI/2,x=r.x+Math.sin(y)*9,z=r.z+Math.cos(y)*9,v=GAME.addCar('sedan',null,x,z,y);await GAME.go(x+Math.cos(y)*2.5,z-Math.sin(y)*2.5,0);step(30);GAME.enterCar(v);input({my:1});let n=0;while(!Q.on&&n++<300){step(2);await wait();}input({my:0});no(Q.on,'could not drive in');no(W.drive===v,'lost the car');step(60);Q.leave();await wait();step(80);no(!Q.on,'leave');}
W.console.run('/rift');step(5);o.at=Math.round(Q.nearest(P.p.x,P.p.z).d);W.console.run('/realm');await wait();step(80);no(Q.on,'/realm');W.console.run('/realm');await wait();step(80);no(!Q.on,'/realm back');
return o;
