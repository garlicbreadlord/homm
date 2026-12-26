// A thief on Main Street: runs, can be caught on foot, and the money goes back or stays.
const E=W.thief,F=W.favors,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f)=>{for(let i=0;i<n;i++){step(1);P.hp=1;if(f?.()===true)return i;if(i%15===0)await sleep(1);}return n;};
W.ui.playing=true;W.ui.touch=false;W.ui.seen={guide:9,rift:1,start:1};W.creatures.max=0;W.animals.hold=1e9;F.save={n:0};F.hail=1e9;W.store.cash=0;
const L=W.stream.lots.find(l=>l.l.plan==='diner'),go=async d=>{const[x,z]=E.front(L);await GAME.go(x+Math.sin(L.yaw)*d,z+Math.cos(L.yaw)*d,L.yaw);await run(60);};
await go(22);E.t=0;let n=await run(1200,()=>!!E.on);ok('one turns up',E.on,[n,!!E.shop(),E.busy]);out.push(E.on?.L.l.plan);if(E.on){W.people.remove(E.on.q);await run(3);}ok('gone, all clear',!E.on&&E.t>200);
const chase=async()=>{const e=E.start(L);ok('starts',e&&e.q.state==='run');const q=e.q,x0=q.x,z0=q.z;let far=0;const i=await run(60*60,()=>{const a=Math.atan2(-(q.x-P.p.x),-(q.z-P.p.z));GAME.look(a,0);input({my:1,sprint:1});far=Math.max(far,hyp(q.x-P.p.x,q.z-P.p.z));return e.step!=='run'||!E.on;});input({my:0,sprint:0});out.push(`caught after ${(i/60).toFixed(0)} s, ${hyp(q.x-x0,q.z-z0).toFixed(0)} m away, lead up to ${far.toFixed(0)} m`);ok('caught',E.on===e&&e.step==='mine',[e.step,!!E.on]);ok('unhurt',q.hp>0,q.hp);return e;};
await go(14);await chase();ok('not paid yet',W.store.cash===0);await visit(L,0,9);await run(200);const o=W.shops.out.get(L);ok('somebody at the counter',o);if(o){W.talk.hello(o.q);ok('first line',W.talk.list[0]?.[1]==='thief:back',W.talk.list);W.talk.say(W.talk.list[0]);ok('reward',W.store.cash===22&&!E.on,W.store.cash);ok('in the paper',W.paper.day.caught);}
await go(14);await chase();await run(60*180,()=>!E.on);ok('kept',W.store.cash===77&&W.paper.day.kept,W.store.cash);
{const e=E.start(L);await GAME.go(-300,-300,0);await run(60);ok('gets away',!E.on);}
{E.start(L);W.story.on=true;W.story.step=null;await run(20);ok('not in the story',!E.on&&!W.people.list.some(q=>q.thief&&q.mine));W.story.on=false;}
return{bad,out};
