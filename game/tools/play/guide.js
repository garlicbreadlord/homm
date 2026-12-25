// What a first-time player is told, the hands after /spawn, and what a blow and a death show.
const u=W.ui,bad=[],s=W.town.spawn,said=[],card=[];W.god=false;u.touch=false;const sg=u.setGoal,sc=u.card,dm=u.damage;u.setGoal=(t,h)=>{if(t)said.push(t);};u.card=(...a)=>card.push(a);let ang;u.damage=(v,a)=>{ang=a;};
u.playing=true;u.seen={};await GAME.go(s.x,s.z,s.yaw);step(5);if(!/Break/.test(said[0]))bad.push('first hint '+said[0]);const hint=W.guide.up.h(W);W.guide.broken=3;step(2);if(!/drive/.test(said.at(-1)))bad.push('second '+said.at(-1));
const it=W.items.find(i=>i.id==='rifle');u.slots[2]=it;u.sel=2;u.h?.onSelect?.(it,2);step(3);const run=q=>W.console.run?W.console.run(q):null,a=W.item?.id,r=run('/spawn chair');step(3);if(W.item?.id!=='rifle')bad.push('hands '+a+' > '+W.item?.id);
const f=W.console.find('car');if(f?.tab!=='vehicles')bad.push('car is '+f?.name);const f2=W.console.find('truck');if(f2?.tab!=='vehicles')bad.push('truck is '+f2?.name);
// a blow from the left of somebody who looks north, from behind, from the front
P.yaw=0;for(const[x,z,w]of[[-3,0,-1.57],[3,0,1.57],[0,-3,0]]){P.hp=1;W.hurt(.05,{x:P.p.x+x,z:P.p.z+z},'The Test');if(Math.abs(ang-w)>.02)bad.push('from '+ang+' not '+w);}
W.hurt(5,null,'The Test');if(!card.some(c=>c[1]==='You died'&&/The Test/.test(c[0])))bad.push('no word of death');step(3);if(P.hp<.9)bad.push('still dead');
u.setGoal=sg;u.card=sc;u.damage=dm;return{bad,hint,said,card,truck:f2?.name,car:f?.name,r};
