// The birds one can see (src/birds.js): they come out, stand on the ground and not in a house, walk, fly up when approached or shot at, and settle again.
const bad=[],ok=(c,t)=>{if(!c)bad.push(t);return say((c?'ok   ':'BAD  ')+t)},X=W.birds;
const go=(n,f)=>{for(let i=0;i<n;i++){GAME.step(1/60,1,false);if(i%30===0)W.stream.work(8);f?.(i)}};
W.ui.playing=true;W.play=true;P.hp=1;W.hurt=()=>{};GAME.setTime('day');GAME.setWeather('clear');W.people.max=0;
let nan=0,low=0,house=0,jump=0,most=0,ms=0,n=0,top=0;const last=new Map(),walls=new Set();
const look=()=>{most=Math.max(most,X.count);for(const f of X.flocks)for(const b of f.b){
  if(![b.x,b.y,b.z,b.yaw,b.pitch,b.roll,b.f,b.ph,b.amp,b.peck,b.look,b.bob,b.leg,b.hop].every(Number.isFinite))nan++;
  if(f.st!=='soar'&&b.y<W.people.floor(b.x,b.z)-.06)low++;
  if(b.st==='ground'&&!f.roost){for(const L of W.stream.lots){if(Math.hypot(L.x-b.x,L.z-b.z)>L.r+2)continue;const c=Math.cos(L.yaw),s=Math.sin(L.yaw),dx=b.x-L.x,dz=b.z-L.z,u=dx*c-dz*s,v=dx*s+dz*c,e=L.l.e;if(u>e.x0&&u<e.x1&&v>e.z0&&v<e.z1)house++;}}
  if(b.st==='air'&&!f.gone&&b.u>0){const B=W.stream.lots.find(L=>{if(Math.hypot(L.x-b.x,L.z-b.z)>L.r+2)return false;const c=Math.cos(L.yaw),s=Math.sin(L.yaw),dx=b.x-L.x,dz=b.z-L.z,u=dx*c-dz*s,v=dx*s+dz*c,e=L.l.e;return u>e.x0+.5&&u<e.x1-.5&&v>e.z0+.5&&v<e.z1-.5&&b.y<L.y+2.4});if(B)walls.add(b);}
  const o=last.get(b);if(o&&Math.hypot(o[0]-b.x,o[1]-b.y,o[2]-b.z)>.5)jump++;last.set(b,[b.x,b.y,b.z]);}};
const up0=X.update.bind(X);X.update=dt=>{const t=performance.now();up0(dt);const e=performance.now()-t;ms+=e;n++;top=Math.max(top,e)};
const s=W.town.spawn;await GAME.go(s.x,s.z,s.yaw,s.y);go(1500,look);
const kinds={};for(const f of X.flocks)(kinds[f.k+' '+f.st+(f.roost?' on a roof or lamp':'')]||=[]).push(f.b.length);await say('birds: '+X.count+' of at most '+X.max+'  '+JSON.stringify(kinds)+'  tris '+Object.entries(X.kinds).map(([k,D])=>k+' '+D.m.geometry.index.count/3));
await ok(X.count>=Math.min(8,X.max*.4),'they come out: '+X.count);await ok(X.count<=X.max,'not more than '+X.max);
const sit=()=>X.flocks.filter(f=>f.st==='ground'&&!f.roost&&f.b.length>1).sort((a,b)=>Math.hypot(a.x-P.p.x,a.z-P.p.z)-Math.hypot(b.x-P.p.x,b.z-P.p.z))[0];
let f=sit();for(let i=0;i<20&&!f;i++){go(120,look);f=sit()}await ok(!!f,'a flock sits on the ground');
if(f){
  const acts=new Set(),b0=f.b.map(b=>[b.x,b.z]);go(600,()=>{look();for(const b of f.b)acts.add(b.act)});await ok(acts.has('walk')&&acts.has('peck')&&acts.has('look'),`${f.k}: they ${[...acts].join(', ')}`);await ok(f.st!=='ground'||f.b.some((b,i)=>Math.hypot(b.x-b0[i][0],b.z-b0[i][1])>.2),'they get about');
  // walk up to them
  let settled=0,flown=0,far=[];
  for(let k=0;k<4;k++){f=sit();for(let i=0;i<30&&!f;i++){go(60,look);f=sit()}if(!f)break;let i=0;while(!f.next&&i++<600&&f.st==='ground')go(1,look);const a=Math.atan2(P.p.x-f.x,P.p.z-f.z);let d=12,x=0,z=0;const to=f.next&&{...f.next};
    for(;d>.5&&f.st==='ground';d-=1.4/60){x=f.x+Math.sin(a)*d;z=f.z+Math.cos(a)*d;P.body.setTranslation({x,y:W.ter.h(x,z)+.9,z},true);P.p.set(x,W.ter.h(x,z)+.05,z);go(1,look)}
    if(f.st==='air')flown++;far.push(+d.toFixed(1));const all=f.b.length;go(40,look);const air=f.b.filter(b=>b.st==='air'&&!(b.wait>0)).length;if(air<all)await ok(false,`only ${air} of ${all} flew up`);
    const px=f.x,pz=f.z;go(900,look);if(f.st==='ground'&&!f.gone&&X.flocks.includes(f)){settled++;await say(`     ${f.k}: flew up at ${far.at(-1)} m, settled ${Math.hypot(f.x-x,f.z-z).toFixed(0)} m away${to?'':' (no place known)'}`)}else await say(`     ${f.k}: flew up at ${far.at(-1)} m and ${f.gone?'left over the roofs':'is '+f.st}`);}
  await ok(flown>=3&&far.filter(d=>d<11&&d>1).length>=3,'they fly up when somebody comes close: '+far.join(', ')+' m');await ok(settled>0,settled+' of '+flown+' settled again');
  // a shot from far away
  go(300,look);f=sit();for(let i=0;i<30&&!f;i++){go(60,look);f=sit()}if(f){W.people.alarm({x:f.x+30,y:0,z:f.z},48);go(50,look);await ok(f.st==='air'&&f.gone,'a gunshot 30 m away sends them off')}
  go(1500,look);f=sit();for(let i=0;i<40&&!f;i++){go(60,look);f=sit()}if(f){const b=f.b[0],y=X.kinds[f.k].K.ring[2][1],hit=X.shot({x:b.x+5,y:b.y+y,z:b.z},{x:-1,y:0,z:0},50);go(120,look);await ok(hit&&hit.dead===2,'who is hit falls')}
}
await ok(!nan,'no NaN'+(nan?': '+nan:''));await ok(!low,'nobody under the ground'+(low?': '+low:''));await ok(!house,'nobody inside a house'+(house?': '+house:''));await ok(walls.size<1,'nobody flies through a wall: '+walls.size);await ok(!jump,'nobody jumps from place to place'+(jump?': '+jump:''));
await say(`cpu ${(ms/n).toFixed(3)} ms a frame, at worst ${top.toFixed(1)}, most birds ${most}`);
GAME.setTime('night');go(1900);await ok(X.count===0,'at night they are gone: '+X.count);GAME.setTime('day');go(1800);await ok(X.count>0,'back by day: '+X.count+(X.count?'':'  off '+X.off+' quiet '+X.quiet+' '+W.time+' '+W.weather+' play '+W.play+' paused '+W.paused+' slow '+W.slow+' hp '+P.hp+' pop '+X.pop+' first '+X.first+' at '+P.p.x.toFixed(0)+','+P.p.y.toFixed(0)+','+P.p.z.toFixed(0)));W.realm.on=1;const h=X.hidden;X.update(1/60);await ok(h&&Object.values(X.kinds).every(D=>!D.m.visible),'hidden in the realm');W.realm.on=0;
return{bad};
