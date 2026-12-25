// Battle royale: the way down, loot, the others fighting, the closing dust, the end, and everything as it was afterwards.
const Y=W.royale,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f)=>{for(let i=0;i<n;i++){step(1);f?.(i);if(!f&&!Y.down)P.hp=1;if(i%20===0)await sleep(0);if(Y.over)break;}};
W.ui.playing=true;const was={slots:W.ui.slots.map(s=>s?.id).join(),on:W.people.on};ok('starts',Y.enter());ok('a hundred',Y.alive===100,Y.alive);ok('high up',P.p.y>250,P.p.y);
await run(60*45);out.push('down in '+Math.round(Y.t)+' s');ok('lands',Y.phase==='ground',P.p.y);ok('on the ground',Math.abs(P.p.y-W.ter.h(P.p.x,P.p.z))<14,P.p.y);ok('all down',!Y.up,Y.up);out.push('after landing: '+Y.alive+' left, '+Y.loot.length+' things');
Y.supply();await sleep(500);{const q=Y.crates[0];q.x=P.p.x+1.5;q.z=P.p.z;q.g0=P.p.y;q.y=q.g0+4;await run(80);ok('crate down',q.y===q.g0);let use=null;Y.uses((p,l,a)=>{if(/crate/.test(l))use=a;});ok('crate opens',use);use?.();ok('five things',Y.loot.filter(l=>Math.hypot(l.x-q.x,l.z-q.z)<1.5).length>=5);await run(60);}
// take one of everything
for(const id of ['pistol','ammo','bandage','vest','assault']){const l=Y.lay({id,t:1},P.p.x,P.p.y,P.p.z);Y.show(l);Y.take(l);}ok('has guns',W.ui.slots.some(s=>s?.id==='pistol')&&W.ui.slots.some(s=>s?.id==='assault'),W.ui.slots.map(s=>s?.id));ok('vest',Y.vest===100);
// one of the others close by sees, aims and shoots; and can be beaten
const N=Y.nav,far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);for(const[gun,dist]of[['pistol',12],['assault',30],['shotgun',8],['sniper',55]]){
  const c=N.find((n,i)=>i%7===0&&far(n,Y.zone)<Y.zone.r*.5&&N.some(m=>Math.abs(far(m,n)-dist)<2&&!W.people.wall(m.x,m.z,n.x,n.z)));if(!c){bad.push('no place '+dist);continue;}const e=N.find(m=>Math.abs(far(m,c)-dist)<2&&!W.people.wall(m.x,m.z,c.x,c.z));GAME.teleport(c.x,c.z,Math.atan2(c.x-e.x,c.z-e.z));await sleep(400);step(5);
  const f=Y.all.find(q=>!q.dead&&!q.q);f.gun=gun;f.rank=7;f.skill=.7;f.x=e.x;f.z=e.z;ok('gets a body',Y.dress(f));f.think=0;f.foe='me';f.seenT=W.t;let shots=0,hurt=0,h=1,first=0;P.hp=1;Y.vest=0;const g0=Y.shoot,t0=W.t;Y.shoot=function(a,...r){if(a===f){shots++;first||=W.t-t0;}return g0.call(this,a,...r);};
  await run(60*10,()=>{f.foe='me';const v=P.hp;if(v<h)hurt+=h-v;P.hp=h=1;});Y.shoot=g0;out.push(gun+' at '+dist+' m, 10 s: '+shots+' shots, first after '+first.toFixed(1)+' s, takes '+hurt.toFixed(2)+' health, now '+(f.foe==='me'?'me':f.foe?.name)+' clear '+(f.q&&Y.clear(f)));if(gun!=='sniper'){f.hp=0;Y.bare(f);Y.out(f,null);}else globalThis.F_=f;}
const f=globalThis.F_;
if(!f.dead&&f.q){f.q.hurt(500,f.q.pose.P[5]?.clone?.()||f.q.pos.clone(),new f.q.pos.constructor(0,0,-1),undefined,{kind:'pistol',dist:5});await run(30);}ok('beaten',f.dead||f.q?.gone,f.hp);
// the rest of the match with the player out of harm's way
const t0=performance.now();let n=0,most=0,curve=[];await run(60*60*9,i=>{n++;if(!Y.down){P.hp=1;}most=Math.max(most,Y.all.filter(q=>q.q).length);if(i%1800===0)curve.push(Math.round(Y.t)+'s:'+Y.alive+' r'+Math.round(Y.zone.r));if(Y.alive>1&&Y.outside){const z=Y.zone,a=Math.atan2(P.p.z-z.z,P.p.x-z.x),r=z.r*.5;if(r>1)GAME.tp?.(z.x+Math.cos(a)*r,z.z+Math.sin(a)*r);}});
out.push(curve.join(' '),'most bodies '+most,'ms a step '+((performance.now()-t0)/n).toFixed(2),'over '+Y.over+' place '+Y.place+' kills '+Y.kills+' t '+Math.round(Y.t));ok('ends',Y.over);
Y.leave();ok('slots back',W.ui.slots.map(s=>s?.id).join()===was.slots);ok('people back',W.people.on===was.on);ok('nothing left',!Y.all.length&&!Y.loot.length);await run(60);return{out,bad};
