// Wizards, the ten spells, swords and throwing stars: `node tools/play.mjs magic`
const o={bad:[]},S=W_.town.spawn,M=W.magic,B=W.bonk,Z=W.wizards;GAME.teleport(S.x,S.z,S.yaw);await GAME.settleWorld();const err=console.error;console.error=(...a)=>{o.bad.push('error '+a.map(x=>x?.stack||String(x)).join(' ').slice(0,300));err(...a);};
const names=n=>[...new Set(SND.slice(n).map(s=>s.n))].filter(x=>/^mg_|sword|katana|star|tool_|thunder/.test(x)).join(' '),f=[-Math.sin(S.yaw),-Math.cos(S.yaw)],at=(d,s=0,y=0)=>({x:P.p.x+f[0]*d-f[1]*s,y:P.p.y+y,z:P.p.z+f[1]*d+f[0]*s}),dir={x:f[0],y:0,z:f[1]};
const aim=p=>{const c=P.p.y+P.eye,dx=p.x-P.p.x,dz=p.z-P.p.z;GAME.look(Math.atan2(-dx,-dz),Math.atan2(p.y-c,hyp(dx,dz)));step(1);},click=(n=1)=>{W.next=0;W.trig=1;W.held=true;step(n);W.trig=0;W.held=false;},spell=id=>{while(M.spell.id!==id)M.pick(1);};
const person=(d,s=0,u={})=>{const p=at(d,s),q=W.people.spawn(p.x,p.z,{still:1,...u});step(2);return q;},gone=q=>{if(q&&!q.gone)W.people.remove(q);},need=(c,t)=>{if(!c)o.bad.push(t);};
W.god=true;
// two wander about by themselves, dressed and drawn
step(400);o.town=Z.list.length;need(o.town>=1,'no wizard about');for(const q of[...W.people.list])gone(q);W.people.on=false;W.creatures.clear();
GAME.select('wand');step(40);
{const n=SND.length;for(let i=0;i<10;i++)M.pick(1);need(M.spell.id==='fire','spells do not go round');W.in.aim=1;step(1);W.in.aim=0;step(1);need(M.spell.id==='grow','right click');}
const run=(id,make,check,wait=30)=>{spell(id);const q=make?.(),n=SND.length;if(q)aim(B.mid(q));click();step(wait);const r=check(q);o[id]={r,s:names(n)};need(SND.length>n,id+' silent');gone(q);M.reset();step(5);};
run('fire',()=>person(8),q=>{need(q.hp<70,'fireball harmless');return Math.round(q.hp);});
run('bolt',()=>person(14),q=>{need(q.hp<70,'lightning harmless');return Math.round(q.hp);});
run('frost',()=>person(6),q=>{need(q.ice,'not frozen');const x=q.x;step(120);need(q.x===x&&q.ice,'frozen but moves');q.hurt(10,B.mid(q),dir);need(!q.ice,'ice stays');step(5);return Math.round(q.hp);});
run('frost',()=>person(6),q=>{step(520);need(!q.ice&&!q.rag,'does not thaw');return q.state;});
run('lift',()=>person(6),q=>{const y=B.mid(q).y-P.p.y;need(y>1.6,'not lifted '+y);step(420);const z=B.mid(q).y-P.p.y;need(z<1.4,'stays up '+z);return[y,z];},140);
run('hex',()=>person(6),q=>{need(q.toad,'no animal');const c=q.toad?.c,k=c?.kind;step(60*20+40);need(!q.toad&&!q.gone&&c?.gone!==0,'not back');need(W.people.list.includes(q),'lost');return k;});
run('hex',()=>person(6),q=>{q.toad?.c.hurt(999,q.pos,dir);step(3);need(q.gone&&!W.people.list.includes(q),'dead animal leaves a person');return'eaten';});
{spell('hex');const p=at(8),c=W.creatures.spawn('boar',p.x,p.z,{one:1});for(let i=0;i<40;i++){await new Promise(r=>setTimeout(r,20));step(1);}aim(c.pos);click();step(20);o.beast=[M.hexed.length,W.creatures.list.map(c=>c.kind)];need(M.hexed.length===1,'boar not turned');M.reset();step(2);need(W.creatures.list.some(c=>c.kind==='boar'),'boar not back');W.creatures.clear();}
run('grow',()=>person(7),q=>{step(20);const a=q.s;const l=[a/q.s0];for(let i=0;i<2;i++){aim(B.mid(q));click();step(50);l.push(q.s/q.s0);}need(Math.abs(l[0]-1.9)<.01&&Math.abs(l[1]-.45)<.01&&Math.abs(l[2]-1)<.01,'sizes '+l);return l;},40);
{spell('blink');const a={...P.p};GAME.look(S.yaw,-.12);click();step(20);const d=hyp(P.p.x-a.x,P.p.z-a.z);o.blink=[d,P.p.y-a.y];need(d>5,'did not blink');let deep=0,n=0;for(let i=0;i<60;i++){GAME.look(i*1.9,.3*Math.sin(i*2.3));click();step(12);n++;if(P.p.y<W.ter.h(P.p.x,P.p.z)-.4)deep++;if(!Number.isFinite(P.p.x))o.bad.push('NaN');}o.blink.push(n,deep);need(!deep,'blink into the ground');GAME.teleport(S.x,S.z,S.yaw);await GAME.settleWorld();step(30);}
{W.god=false;P.hp=1;spell('ward');click();step(5);W.hurt(.3,{...at(5),y:P.p.y},'x');o.ward=P.hp;need(P.hp===1,'shield lets through');step(490);W.hurt(.1,{...at(5),y:P.p.y},'x');need(P.hp<1,'shield never ends');P.hp=1;W.god=true;}
run('gust',()=>person(5),q=>{const d=hyp(q.pos.x-P.p.x,q.pos.z-P.p.z);need(d>6.5,'gust weak '+d);return d;},50);
{spell('meteor');aim(at(28));const n=SND.length,l=W.des.live.length;click();step(130);o.meteor=[names(n),W.fuel.fires.length];need(!M.rocks.length,'meteor hangs');M.reset();GAME.repair?.();step(20);}
// a wizard who is struck fights back, and forgets it
{W.god=false;P.hp=1;const n=SND.length,q=person(9,0,{wizard:1});step(20);q.hurt(20,B.mid(q),dir);const rec=new Set();let low=1;for(let i=0;i<900;i++){step(1);for(const b of M.bolts)rec.add(b.S.id);if(M.marks.length)rec.add('bolt');low=Math.min(low,P.hp);if(P.hp<.5)P.hp=1;}o.fight={spells:[...rec],low,foe:q.wiz.foe,s:names(n)};need(rec.size,'wizard does not cast');step(600);need(!q.wiz.foe,'wizard never forgets');W.god=true;
 W.talk.hello(q);o.talk=W.talk.list?.map(l=>l[1]);const it=W.talk.list?.find(l=>l[1]==='wz_teach');need(it,'no talk');if(it)W.talk.say(it);step(60);Z.trick(q,'rabbit');step(60);Z.trick(q,'hop');step(60);Z.trick(q,'rings');step(60);q.hurt(999,B.mid(q),dir);step(120);need(q.dead,'immortal');gone(q);W.creatures.clear();}
// swords
for(const id of['sword','greatsword','katana','rapier']){const q=person(1.7);GAME.select(id);step(50);aim(B.mid(q));const n=SND.length;click();step(60);o[id]={hp:Math.round(q.hp),s:names(n)};need(q.hp<60,id+' misses');gone(q);W.god=false;P.hp=1;GAME.look(S.yaw,0);W.in.aim=1;step(20);W.hurt(.2,{...at(1.5),y:P.p.y},'x');need(P.hp===1,id+' does not block');W.hurt(.2,{...at(20),y:P.p.y},'x');need(P.hp<1,id+' blocks bullets');W.in.aim=0;P.hp=1;W.god=true;}
{const q=person(8);GAME.select('star');step(40);aim(B.mid(q));const n=SND.length,c=W.am.star.c;click();step(30);o.star={hp:Math.round(q.hp),used:c-W.am.star.c,s:names(n)};need(q.hp<90,'star misses');gone(q);const w=at(3);GAME.look(S.yaw,-.5);click();step(30);o.star.stuck=W.shots.stuck.length;need(o.star.stuck,'star does not stick');}
// what it costs
{for(let i=0;i<12;i++)person(6+i,(i%4)-2,{wizard:1});step(30);let t=performance.now();for(let i=0;i<300;i++)Z.draw();o.draw12=(performance.now()-t)/300;t=performance.now();for(let i=0;i<300;i++)Z.update(1/60);o.think12=(performance.now()-t)/300;}
o.bad=o.bad.slice(0,20);console.log('BAD '+JSON.stringify(o.bad));return{...o,bad:o.bad};
