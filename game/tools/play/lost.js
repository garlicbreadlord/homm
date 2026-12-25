// The eight lost things: where they lie, how they come up, taking one and giving it back, and what all eight are good for.
{const m={};Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=String(v);}}});}
const L=W.lost,D=W.dial,S=W.shade,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f)=>{for(let i=0;i<n;i++){step(1);if(f?.()===true)return i;if(i%15===0)await sleep(1);}return n;};
W.ui.playing=true;W.ui.seen={guide:9,rift:1,start:1};W.god=true;W.animals.hold=1e9;W.creatures.max=0;L.save={};W.favors.hail=1e9;
ok('eight of them',L.list.length===8,L.list.length);const r=W.realm.rifts[0];out.push(L.list.map(o=>`${o.name}: ${Math.round(hyp(o.x-r.x,o.z-r.z))} m from the first arch, turn ${o.h}`));
// somebody in town who misses theirs
await GAME.go(W.town.spawn.x,W.town.spawn.z,W.town.spawn.yaw);await run(200);const q=W.people.list.find(q=>q.hp>0&&!q.job&&!q.net&&!q.rag&&L.mine(q));ok('somebody is there',q);const o=L.mine(q);
W.map.mark=null;ok('says what is missing',/mark it on your map/.test(L.clue(q)||'')&&W.map.mark?.x===o.q.x);ok('nothing to give yet',!L.opts(q).length);
await W.realm.go(true);await run(90);W.realm.cool=1e9;let dark=0;
for(const o of L.list){const a=(D.at-o.h+4)%4;await GAME.go(o.x+2,o.z,Math.PI/2);await run(30);if(a===0){D.rest=0;D.turn(o.q);await run(380);}ok('stays down '+o.name,o.up===0&&!W.lost.g);let g=0;while(D.at!==o.h&&g++<4){D.rest=0;D.turn(o.q);await run(375);}await run(120);const s=S.at(o.x,W.ter.h(o.x,o.z)+.5,o.z);dark+=s;ok('comes up '+o.name,o.up===1&&L.g,[o.up,D.at,o.h]);ok('something to look at '+o.name,L.g?.children.length>0);
 GAME.teleport(o.x+1.1,o.z,Math.PI/2);GAME.look(Math.PI/2,-.75);await run(12);ok('can be taken '+o.name,W.cand?.label===`Take ${L.what(o)}`,[W.cand?.label,L.what(o)]);const n=L.found;W.cand?.act();ok('taken '+o.name,L.found===n+1);await run(30);ok('gone '+o.name,!L.g);}
ok('in the shadow',dark===8,dark);ok('kept',Object.keys(JSON.parse(localStorage.getItem('homm-lost-1'))).length===8);
W.creatures.clear();await W.realm.go(false);await run(120);await GAME.go(W.town.spawn.x,W.town.spawn.z,W.town.spawn.yaw);await run(200);
const p=W.people.list.find(q=>q.hp>0&&!q.job&&!q.net&&!q.rag&&L.mine(q)),c0=W.store.cash,l=p&&L.opts(p);ok('can be given back',l?.length===1,l);W.talk.open(p);ok('first line',W.talk.list[0][1]==='lost');W.talk.say(W.talk.list[0]);ok('is back',L.n===1&&W.store.cash===c0+40&&!L.opts(p).length,[L.n,W.store.cash]);out.push(W.log.filter(l=>l[0]==='say').at(-1)[1]);
ok('in the paper',W.paper.day.lost?.n===1);ok('one more on the wall',W.home.save.got[W.favors.name(p)]);
// all of them back: hidden with the light on
for(const k in L.save)L.save[k]=2;ok('all',L.all);const d=L.list[0];await W.realm.go(true);await run(90);W.realm.cool=1e9;let g=0;while(D.at!==d.h&&g++<4){D.rest=0;D.turn(d.q);await run(375);}await GAME.go(d.x,d.z,0);W.torch=true;await run(150);ok('hidden with the light on',S.hid,[S.to,S.k]);L.save.Lou=1;await run(20);ok('not before',!S.hid);
return{bad,out};
