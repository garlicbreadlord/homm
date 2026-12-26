// Officer Hale: comes for people hurt and things stolen, not for walls. Paid, served, broken out of, run from, left behind an arch, knocked down.
const A=W.law,F=W.favors,T=W.talk,bad=[],out=[],toasts=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f,hp=1)=>{for(let i=0;i<n;i++){step(1);if(hp)P.hp=1;if(f?.()===true)return i;if(i%15===0)await sleep(1);}return n;};
{const m={};Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=String(v);}}});}const t0=W.ui.toast.bind(W.ui);W.ui.toast=(t,...a)=>{toasts.push(t);return t0(t,...a);};
W.ui.playing=true;W.ui.menuOpen=false;W.ui.touch=false;W.ui.seen={guide:9,rift:1,start:1};W.creatures.max=0;W.animals.hold=1e9;W.thief.t=1e9;F.save={n:0};F.hail=1e9;W.store.cash=500;const s=W.town.spawn;
const zero=()=>{if(A.on)A.end();A.save={hurt:0,dead:0,stole:0,broke:0};A.heat=A.wait=A.down=0;},home=async()=>{await GAME.go(s.x,s.z,0);await run(90);},say=k=>{const o=T.list?.find(l=>l[1]===k);ok('can say '+k,o&&T.q,T.list?.map(l=>l[1]));if(o)T.say(o);};
const hit=q=>{q.hurt(8,q.pos.clone().setY(q.y+1.2),new P.p.constructor(0,0,1),1,{kind:'fist'});},victims=async n=>{for(let i=0;i<n;i++){const q=W.people.spawn(P.p.x+3+i*2,P.p.z+4,{still:1});step(2);hit(q);await run(5);W.people.remove(q);}};
const come=async()=>{A.wait=.1;const i=await run(300,()=>!!A.on);ok('he comes',A.on,[A.heat,A.wait,A.free]);return i;},meet=async()=>{const i=await run(60*40,()=>A.on?.step==='talk');ok('he gets here',A.on?.step==='talk',[A.on?.step,A.on&&hyp(A.on.q.x-P.p.x,A.on.q.z-P.p.z),A.on?.q.state]);return i;};
await home();
// walls are free
W.des.blast(new P.p.constructor(P.p.x+30,P.p.y+1,P.p.z-20),6,2);await run(60);const n0=A.heat;ok('walls are free',n0===0||A.save.hurt+A.save.dead>0,[n0,A.save]);zero();
// two people: a warning's worth. Three: he comes
await victims(2);ok('two are not enough',A.heat>=1.9&&!(A.wait>0),[A.heat,A.save]);await victims(1);ok('three are',A.wait>0&&A.save.hurt===3,[A.heat,A.wait,A.save]);
await come();const d0=hyp(A.on.q.x-P.p.x,A.on.q.z-P.p.z),i=await meet();out.push(`came from ${d0.toFixed(0)} m in ${(i/60).toFixed(0)} s, car ${!!A.on?.car}, "${W.log.filter(l=>l[0]==='say').at(-1)?.[1]}"`);ok('fine',A.owed===45,A.owed);
say('law:pay');ok('paid',W.store.cash===455&&A.owed===0&&!A.on,[W.store.cash,A.owed,!!A.on]);await run(30);ok('news',W.paper.day.paid,Object.keys(W.paper.day));
// the cell, sat out
await home();A.save.dead=1;A.heat=3;await come();await meet();say('law:no');ok('still talking',A.on?.step==='talk');say('law:cell');const w=await run(1200,()=>A.on?.step==='cell'||!A.on);ok('in the cell',A.on?.step==='cell',[A.on?.step]);const e=A.on;
if(e?.step==='cell'){const B=e.B,r=e.r,l=B.local(P.p);out.push(`cell after ${(w/60).toFixed(1)} s, at ${l.map(v=>v.toFixed(1))}, door ${!!e.door}, stands in ${blocked(P.p.x,P.p.y+.05,P.p.z)?.p?.fk||'nothing'}`);ok('a door with a lock',e.door?.locked&&!e.door.to);W.setDoor(e.door,1);ok('it is locked',!e.door.to);
 for(const k of[0,1,2,3]){P.yaw=k*1.57;input({my:1,sprint:1});await run(80);}input({my:0,sprint:0});ok('cannot walk out',A.on===e&&e.step==='cell');const q=W.people.list.filter(q=>q.law).length;ok('he is not in there twice',q===0,q);
 const n=await run(60*50,()=>!A.on);out.push(`out after ${(n/60).toFixed(0)} more s`);ok('served',!A.on&&A.owed===0&&!e.door.locked&&e.door.to>0,[A.owed,e.door.locked,e.door.to]);}
// the cell, through the wall
await home();A.save.hurt=3;A.heat=3;await come();await meet();say('law:cell');await run(1200,()=>A.on?.step==='cell'||!A.on);{const e=A.on;ok('in again',e?.step==='cell');if(e){W.god=false;const c=e.B.world([(e.r.min[0]+e.r.max[0])/2,e.r.min[1]+1.2,e.r.min[2]]);W.des.blast(c,2.2,3);await run(60);const o=e.B.world([(e.r.min[0]+e.r.max[0])/2,0,e.r.min[2]-2.5]);let k=0;for(;k<400&&A.on===e;k++){P.yaw=Math.atan2(-(o.x-P.p.x),-(o.z-P.p.z));input({my:1,jump:k%40===0});await run(3);}input({my:0,jump:0});out.push(`through the wall after ${(k/20).toFixed(1)} s`);ok('broken out',!A.on&&A.save.broke===1&&A.wait>0&&W.notes.flags.cell,[A.save,A.wait]);await run(3);ok('news of it',W.paper.day.broke);}}
// run
await home();zero();A.save.hurt=3;A.heat=3;await come();await meet();say('law:run');let RT=null,RP=null;const r0=await run(60*60,()=>{const q=A.on?.q;if(!q)return true;if(!RT||hyp(RT.x-P.p.x,RT.z-P.p.z)<1.2){const c=RT?RT.adj.map(e=>e.n):W.people.nav.N.filter(n=>!n.off&&hyp(n.x-P.p.x,n.z-P.p.z)<60).sort((a,b)=>hyp(a.x-P.p.x,a.z-P.p.z)-hyp(b.x-P.p.x,b.z-P.p.z)).slice(0,3);RT=c.sort((a,b)=>hyp(b.x-q.x,b.z-q.z)-hyp(a.x-q.x,a.z-q.z)-(b.x===RP?.x?0:0))[0];RP=RT;}P.yaw=Math.atan2(-(RT.x-P.p.x),-(RT.z-P.p.z));input({my:1,sprint:1});});input({my:0,sprint:0});out.push(`running took ${(r0/60).toFixed(0)} s, ${toasts.at(-1)}`);if(globalThis.process?.env.MAP)out.push('the run: '+(!A.owed?'he gave up':'caught, this runner knows no way round a wall'));else ok('he gives up and forgets it',!A.on&&A.owed===0&&A.heat===0,[A.on?.step,A.owed,A.save]);
// standing still when he comes back means a talk; walking off ends it
await home();zero();A.save.stole=2;A.heat=3;await come();await meet();GAME.teleport(P.p.x+7,P.p.z,0);await run(5);ok('walked off',A.on?.step==='come',A.on?.step);
// the arch
await W.realm.go(true);await run(120,()=>!A.on);ok('not through an arch',!A.on&&A.owed===0,[A.on?.step,A.owed]);await run(30);for(let i=0;i<9&&W.realm.on;i++){await W.realm.go(false);await run(120);}ok('back',!W.realm.on);
// down
await home();zero();A.save.stole=2;A.heat=3;await come();if(A.on){const q=A.on.q;q.hurt(500,q.pos.clone(),new P.p.constructor(0,0,1),1,{kind:'rifle'});await run(5);ok('down',!A.on&&A.down>W.t,[!!A.on,A.save]);out.push(A.what()+', $'+A.owed);}
// a till, the desk, and the switch
await home();zero();for(const q of W.people.list)q.wronged=1;{const L=W.stream.lots.find(l=>l.l.plan==='diner');await visit(L,0,9);await run(300);const o=W.shops.out.get(L);if(o){W.shops.theft(o.B);await run(5);ok('one theft',A.save.stole===1&&A.save.hurt===0&&!(A.wait>0),[A.save,A.heat]);}else out.push('nobody at the diner');}
{const L=A.lot();A.save.hurt=2;W.store.cash=100;await visit(L,0,9);await run(300);const o=W.shops.out.get(L);ok('desk',o);if(o){GAME.teleport(o.q.x+Math.sin(o.q.yaw)*-1.6,o.q.z+Math.cos(o.q.yaw)*-1.6,0,o.q.y);o.angry=0;T.hello(o.q);say('law:desk');ok('paid there',A.owed===0&&W.store.cash<100,[A.owed,W.store.cash]);T.close();}}
await home();zero();W.ui.settings.law=false;await victims(3);ok('switched off',A.heat===0&&!(A.wait>0),[A.heat]);W.ui.settings.law=true;await run(1300);out.push('cars left '+(A.cars?.length||0));ok('nothing left',!W.people.list.some(q=>q.law&&q.mine));
return{bad,out,said:W.log.filter(l=>l[0]==='law').map(l=>l[1]).join(' ')};
