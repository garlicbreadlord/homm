// PAGE=1 node tools/play.mjs drugs   Drugs out of the toolbox: in a slot, in the hand, a click takes one, and the stash is left alone
const H=W.high,S=W.store.pocket,u=W.ui,bad=[],ok=(n,c,x='')=>{if(!c)bad.push(n+' '+JSON.stringify(x));},run=async n=>{for(let i=0;i<n;i++){GAME.step(1/60,1);if(i%30===29)await sleep(1);}};
u.start("free");W.play=true;W.paused=false;W.god=true;W.creatures.max=0;W.people.max=0;await run(20);
for(const id of['joint','shrooms','lsd','meth','coke','dust']){const it=u.items.find(i=>i.id==='d_'+id);ok('in the toolbox '+id,it?.tab==='drugs');S.clear();H.clear();H.act=null;u.slots[8]=it;u.selectSlot(8,true);await run(40);
 ok('held '+id,H.m?.visible&&!H.act&&!W.creative.held);u.btn('fire',true);u.btn('fire',false);ok('begun '+id,H.act?.id===id,[u.live,u.playing]);await run(60*5);ok('taken '+id,H.on[id]>0&&!S.size,H.on);}
H.clear();u.slots[8]=null;u.selectSlot(0,true);await run(60);ok('put away',!H.m?.visible);
return{bad};
