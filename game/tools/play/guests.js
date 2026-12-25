// Customers in the shops: they sit on their chairs, talk about the place, stay calm, and leave with the player.
const G=W.guests,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async n=>{for(let i=0;i<n;i++){step(1);if(i%10===0)await sleep(1);}};
W.ui.playing=true;W.ui.seen={guide:9,rift:1};W.god=true;W.creatures?.set?.(false);W.favors.save={n:0,rep:0,who:{}};W.q.dim=0;const seen=new Set();let last;
for(const L of W.stream.lots){const p=L.l.plan;if(seen.has(p)||!/^(diner|cafe|bar|library|bakery|barber|clinic|pharmacy|police)$/.test(p))continue;seen.add(p);const B=await visit(L,0,9);for(let i=0;i<30&&!G.list.some(o=>o.L===L);i++)await run(10);
 const l=G.list.filter(o=>o.L===L);out.push(`${p}: ${G.seats(B).length} seats, ${l.length} guests`);if(!l.length){bad.push(p+' nobody sits');continue;}await run(60);
 for(const{q,s}of l){ok(p+' sits',q.state==='sit'&&q.pose.sit>.9,[q.state,q.pose.sit]);const hip=q.pose.hy;const c=B.world(B.ps[s.i].p);ok(p+' on the chair',hyp(q.pose.P[0].x-c.x,q.pose.P[0].z-c.z)<.7,[q.pose.P[0].x-c.x,q.pose.P[0].z-c.z]);ok(p+' stays',hyp(q.x-s.x,q.z-s.z)<.02);}
 last=l;}
const o=last[0],q=o.q;W.talk.hello(q);ok('talks about the place',W.log.some(l=>l[0]==='say'&&l[1]===q.about));ok('does not come along',!W.talk.list.some(l=>l[1]==='come'||l[1]==='favor'),W.talk.list);W.talk.close();
q.scare({x:q.x+2,z:q.z});await run(200);ok('calm',q.state==='sit'&&!(q.fear>0),[q.state,q.fear]);q.hurt(10,q.pos.clone(),q.pos.clone().set(1,0,0),1,{kind:'fist'});await run(30);ok('does not run through walls',q.state!=='run'&&hyp(q.x-o.s.x,q.z-o.s.z)<1.5,[q.state,q.x-o.s.x]);
await GAME.go(W.town.spawn.x+200,W.town.spawn.z,0);await run(60);ok('gone with the player',!G.list.some(p=>p===o));W.q.dim=1;ok('one on a slow computer',G.most===1);
return{bad,out};
