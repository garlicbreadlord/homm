// Creative mode without a browser: fly, place, loosen, copy, delete, undo, commands.
const C=W.creative,K=W.console,o={items:C.items.length},cnt={};for(const i of C.items)cnt[i.tab]=(cnt[i.tab]||0)+1;o.tabs=cnt;const errs=o.errs=[];const T_=(n,f)=>{try{return f();}catch(e){errs.push(n+': '+e.stack.split('\n').slice(0,3).join(' | '));}};
await GAME.go(W.town.spawn.x,W.town.spawn.z,W.town.spawn.yaw);step(10);C.setMode('creative');C.toggleFly(true);
const y0=P.p.y;input({jump:true});step(60);input({jump:false});o.up=+(P.p.y-y0).toFixed(1);C.speed=30;input({my:1});step(60);input({my:0});o.fwd=+C.vel.length().toFixed(1);
// every item can be held, placed and taken away
await GAME.go(60,250,0);step(5);P.pitch=-.35;let n=0,t0=performance.now();for(const it of C.items){if(it.tab==='weapons'||it.tab==='people'||it.tab==='houses')continue;T_(it.id,()=>{C.hold(it);C.tick(.016);const T=C.place();if(!T)throw new Error('not placed');if(T.ps){C.free(T,1);step(1);if(!T.d)throw new Error('not loose');C.free(T,0);if(!T.B)throw new Error('not fixed');}C.unbuild(T);n++;});step(1);}C.drop();o.placed=n;o.ms=+(performance.now()-t0).toFixed(0);o.left=C.things.length;
// physics: a barrel dropped from above comes to rest
{const[T]=C.spawn(K.find('oil barrel'));step(120);C.pose(T);o.barrel=[+(T.y-W.ter.h(T.x,T.z)).toFixed(2),!!T.d];}
// adopt something of the town, change it, delete, undo
{const pr=W.buildings.find(B=>B.isProp&&!B.thing&&B.n>2);const e=pr.ent(0),T=T_('adopt',()=>C.adopt({e}));o.adopt=T&&[T.name,T.ps.length,!!T.B];const k=C.things.length;T_('dup',()=>C.duplicate(T));C.remove({T});C.undoLast();o.undo=[k,C.things.length];T.sc=2;T.ps[0].c='#ff0000';T_('rebuild',()=>C.rebuild(T));T_('launch',()=>C.launch(T));step(60);T_('smash',()=>C.smash(T));o.debris=W.des.live.length;}
// a wall that loses its foot falls
{const[T]=C.spawn(K.find('brick wall'));step(2);const B=T.B;for(let i=0;i<B.n;i++)if(B.ps[i].p[1]<.6)W.des.break(B.ent(i),B.ent(i).wp,{x:0,y:0,z:-1},1);step(120);let l=0;for(let i=0;i<B.n;i++)if(!B.isDead(i))l++;o.wallLeft=l;}
// a car, a tree, a house
{const[c]=C.spawn(K.find('van'));o.car=!!c?.v;const[t]=C.spawn(K.find('oak tree'));o.tree=!!t?.solid;C.remove({T:t});C.undoLast();await GAME.go(-600,300,0);const a=W.stream.lots.length,[h]=C.spawn(K.find('log cabin'));o.house=[a,W.stream.lots.length,h&&[h.x|0,h.y,h.z|0]];if(h){P.p.set(h.x,P.p.y,h.z+12);for(let i=0;i<500&&!h.L.B?.ready;i++){step(1);await sleep(4);}o.houseReady=!!h.L.B?.ready;GAME.repair();step(5);o.afterRepair=C.things.length;C.unbuild(h);for(let i=0;i<30;i++)step(1);o.houseGone=!W.buildings.some(B=>B.L?.thing);}}
o.cmds=['/tp lake','/pos','/tp 0 0','/spawn chair 5','/speed 40','/gravity 0.16','/slowmo 0.5','/slowmo 1','/gravity 1','/god','/fli','/tp nowhereland','/give shotgun','/heal','/noclip','/clear','/time night','/people 5','/survival'].map(c=>[c,T_(c,()=>K.run(c)),K.last]);
// fast flight through the town keeps up
await GAME.go(-300,20,-Math.PI/2);C.setMode('spectator');C.speed=60;input({my:1});let mx=0,late=0;for(let i=0;i<480;i++){const t=performance.now();step(1);mx=Math.max(mx,performance.now()-t);await sleep(4);if(i>60&&i%20===0)late+=W.stream.lots.filter(L=>!L.B&&hyp(L.x-P.p.x,L.z-P.p.z)-L.r<8).length;}input({my:0});o.flight={x:P.p.x|0,worstStep:+mx.toFixed(0),missingClose:late};C.setMode('survival');step(60);o.ground=+(P.p.y-W.ter.h(P.p.x,P.p.z)).toFixed(2);return o;
