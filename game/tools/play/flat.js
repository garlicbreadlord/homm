// The flat world: everything from the toolbox stands there, on the slab and free of its neighbours; it can be used, broken and left.
const F=W.flat,C=W.creative,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async n=>{for(let i=0;i<n;i++){step(1);if(i%10===0)await sleep(1);}};
W.ui.playing=true;const town=C.things.length,cars=W.fleet.recs.length,ppl=W.people.on;ok('goes in',F.enter());for(let i=0;i<4000&&F.job;i++)await run(1);await run(60);
const want=C.items.filter(i=>i.tab&&i.id!=='hands'&&i.person!=='walk'&&!/^p_/.test(i.id));out.push(want.length+' things, slab '+Math.round(F.deep)+' m deep');
for(const i of want){const t=i.tab==='weapons'?F.guns.find(g=>g.T.it===i)?.T:F.made.find(T=>T.it===i);if(!t){bad.push('missing '+i.id);continue;}if(Math.abs(t.x-4000)>68||t.z>9||t.z<9-F.deep)bad.push('off the slab '+i.id);}
ok('player stands',Math.abs(P.p.y-60)<.1&&P.p.x>3990,[P.p.x,P.p.y,P.p.z]);
// every creature keeps still until it is hurt
const cr=[...W.creatures.list],at=cr.map(c=>[c.x,c.z]);await run(240);cr.forEach((c,i)=>{if(Math.hypot(c.x-at[i][0],c.z-at[i][1])>.6)bad.push(c.kind+' walks off '+Math.hypot(c.x-at[i][0],c.z-at[i][1]).toFixed(1));if(Math.abs(c.y-60)>1.6)bad.push(c.kind+' height '+(c.y-60).toFixed(1));});
W.people.list.forEach(p=>ok('person stands',Math.abs(p.y-60)<.1,p.y));
// a car can be driven, and off the edge
const T=F.made.find(t=>t.car==='sedan');GAME.teleport(T.v.pos.x-1.6,T.v.pos.z,0,60.1);await run(30);ok('car on the slab',Math.abs(T.v.pos.y-60)<1.2,T.v.pos.y);
const q=F.guns.find(g=>g.T.gun==='shotgun').T;GAME.teleport(q.x,q.z+1.1,0,60.1);GAME.look(0,-.5);await run(12);let use=null;F.uses((p,l,a)=>{if(/shotgun/.test(l))use=a;});ok('take gun',use);
// falling
C.setMode('survival');GAME.teleport(4000,40,0,60);let low=99;for(let i=0;i<600;i++){step(1);low=Math.min(low,P.p.y);if(low<30&&P.p.y>59)break;}ok('falls and comes back',low<20&&P.p.y>59,[low,P.p.y]);
GAME.teleport(0,0,0);await run(60);ok('left by going to town',!F.on&&!F.group.parent);ok('all put away',C.things.length===town&&W.fleet.recs.length===cars,[C.things.length,town,W.fleet.recs.length,cars,W.fleet.recs.slice(-2).map(r=>[r.kind,r.x,r.z,r.i])]);ok('people as before',W.people.on===ppl);ok('ground is back',W.ter.flat===null&&W.ter.surface(0,0)!=='');
ok('goes in again',F.enter());for(let i=0;i<4000&&F.job;i++)await run(1);ok('second time as many',F.made.length>400,F.made.length);F.leave();return{out,bad};
