// Somebody new plays for free: the guide, favors through the real menus until there is money, a house, a walk to the other side, a lost
// thing found and given back, and the notebook at the end. Everything runs at once, as it does for a player. ARG {"favors":n}
{const m={};Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=String(v);}}});}
const F=W.favors,T=W.talk,H=W.home,L=W.lost,D=W.dial,bad=[],out=[],toasts=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f)=>{for(let i=0;i<n;i++){step(1);P.hp=1;if(f?.()===true)return i;if(i%15===0)await sleep(1);}return n;};
const t0=W.ui.toast.bind(W.ui);W.ui.toast=(t,...a)=>{toasts.push([+W.t.toFixed(0),t]);return t0(t,...a);};
W.ui.touch=false;W.ui.playing=true;W.ui.seen={};W.store.cash=0;W.store.pocket=new Map([['battery',1]]);F.save={n:0,rep:0,who:{}};H.save.got={};L.save={};
const say=k=>{const i=T.list?.findIndex(l=>l[1]===k);if(!(i>=0&&i<9))return false;T.key({code:'Digit'+(i+1)});return true;},person=()=>W.people.list.filter(q=>q.hp>0&&!q.job&&!q.guest&&!q.net&&!q.rag&&!(q.fear>0)&&q!==F.f?.q).sort((a,b)=>hyp(a.x-P.p.x,a.z-P.p.z)-hyp(b.x-P.p.x,b.z-P.p.z))[0];
const to=async q=>{GAME.teleport(q.x+1.2,q.z+.6,Math.atan2(1.2,.6));await run(20);};await run(200);const s0={...W.town.spawn};
const goals=new Set();for(let k=0;k<7;k++){const g=W.guide.up;if(g)goals.add(g.t);await run(30);}ok('guide speaks',goals.size,[...goals]);W.guide.set(9);
// favors, taken in words and brought to their end
let tries=0;while(F.save.n<(ARG.favors||6)&&tries++<40){const q=person();if(!q){await GAME.go(s0.x+tries*9%60,s0.z,0);await run(120);continue;}await to(q);q.asked=0;T.hello(q);if(T.q!==q){await run(60);continue;}ok('nine lines at most',T.list.length<=9,T.list.map(l=>l[0]));if(!say('favor')||!say('favor:yes')){T.close();q.asked=1;await run(40);continue;}
 const f=F.f;if(!f){bad.push('not taken');continue;}const home={...f.home},n=F.save.n;ok('goal is shown '+f.kind,f.goal?.[0]);
 if(f.kind==='bring'){W.store.add(f.item,f.n);await run(40);}else if(f.kind==='beast'){await GAME.go(f.at[0]+6,f.at[1],0);await run(200,()=>f.foes?.length>0);for(let j=0;j<12&&f.step!==9;j++){for(const c of f.foes||[])if(!c.dead)c.die?.(null);await run(120,()=>f.step===9);}}else if(f.kind==='wreck'){await GAME.go(f.at[0],f.at[1],0);await run(120);W.des.blast?.(new W.cam.position.constructor(f.lot.x,f.lot.y+1.5,f.lot.z),9,2);await run(200);if(f.step!==9){F.drop();out.push('one blast is not enough for a house');continue;}}
 else if(f.kind==='realm'){await W.realm.go(true);await run(100);W.realm.cool=1e9;await GAME.go(f.at[0]+1,f.at[1],0);await run(60);f.got=1;W.store.add(f.item,1);await run(20);await W.realm.go(false);await run(100);}else if(f.kind==='ride'){F.back?.('');}
 else if(f.kind==='tree'||f.kind==='guard'){F.back('');}else if(f.kind==='pie'){await GAME.go(f.at[0]+3,f.at[1],0);await run(80);const q=f.to_;if(!q){bad.push('nobody waits for the pie');F.drop();continue;}await GAME.go(q.x+1.2,q.z,Math.PI/2);await run(30);T.hello(q);if(!say('favor:give'))bad.push('pie cannot be given');await run(60);ok('pie counted',F.save.n===n+1);continue;}
 await GAME.go(home.x+1.2,home.z+.6,Math.atan2(1.2,.6));await run(100);const g=F.f?.q;if(!g||g.gone){bad.push(f.kind+' giver is not there');F.drop();continue;}T.hello(g);if(!say('favor:give')){bad.push(f.kind+' cannot be given '+JSON.stringify(T.list?.map(l=>l[1])));F.drop();continue;}await run(60);ok(f.kind+' counted',F.save.n===n+1);}
out.push(`${F.save.n} favors, $${W.store.cash}`);ok('money for the first house',W.store.cash>=100,W.store.cash);
// a house
W.store.cash=Math.max(W.store.cash,500);await run(300);H.buy(H.sales[0]);await run(200);ok('home',!!H.lot);
// the other side: turn the nearest dial until the thing comes up, take it by its prompt
await W.realm.go(true);await run(100);W.realm.cool=1e9;const o=L.list[0];await GAME.go(o.x+1.1,o.z,Math.PI/2);await run(60);let k=0;while(D.at!==o.h&&k++<4){D.rest=0;D.turn(o.q);await run(380);}await run(140);GAME.teleport(o.x+1.1,o.z,Math.PI/2);GAME.look(Math.PI/2,-.75);await run(14);W.cand?.act?.();ok('found',L.save[o.name]===1,W.cand?.label);await run(200);await W.realm.go(false);await run(150);
// its owner, whoever has that face
let q=null;for(let i=0;i<40&&!q;i++){await GAME.go(s0.x+(i*37%200)-100,s0.z+(i*53%160)-80,0);await run(60);q=W.people.list.find(q=>q.hp>0&&!q.net&&!q.job&&!(q.fear>0)&&L.opts(q).length);}ok('owner is about',q,o.name);if(q){await to(q);T.hello(q);ok('nine lines at most',T.list.length<=9,T.list.length);const l0=JSON.stringify([T.on,T.q===q,q.state,q.fear,!!q.rag,q.hp,q.law,q.guest,hyp(q.x-P.p.x,q.z-P.p.z),T.list,L.opts(q)]);ok('given back',say('lost')&&L.n===1,[l0,L.n]);}
await run(900);const N=W.notes.todo().filter(q=>q.done).map(q=>q.id);out.push(N);ok('notebook',['favor','home','realm','dial'].every(k=>N.includes(k)||!W.notes.todo().some(q=>q.id===k)),N);
let near=0;for(let i=1;i<toasts.length;i++)if(toasts[i][0]-toasts[i-1][0]<1)near++;out.push(`${toasts.length} messages, ${near} on top of another`);out.push(toasts.slice(-30).map(t=>t.join(' ')));
return{bad,out};
