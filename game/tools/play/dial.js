// Turning a sundial: the black sun, the shadows, the dials themselves and what hunts the player.
const S=W.shade,M=W.creatures,D=W.dial,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f)=>{for(let i=0;i<n;i++){step(1);if(f?.()===true)return i;if(i%15===0)await sleep(1);}return n;};
W.ui.playing=true;W.ui.seen={guide:9,rift:1,start:1};W.god=true;W.animals.hold=1e9;M.max=0;const q=W.scenery.recs.find(q=>q.k==='sundial'),spot=async(l,s=0)=>{const d=S.dir;await GAME.go(q.x-d.x*l+d.z*s,q.z-d.z*l-d.x*s,Math.atan2(-d.x,-d.z));await run(40);};
await W.realm.go(true);await run(80);W.realm.cool=1e9;M.clear();await spot(2.2);GAME.look(P.yaw,-.05);await run(12);
const use=()=>{const c=W.cand;return c?.label==='Turn the sundial'?c:null;};ok('prompt',use(),[W.cand?.label,P.p.x-q.x,P.p.z-q.z]);
const at=(l,d)=>{const x=q.x-d.x*l,z=q.z-d.z*l;return S.at(x,W.ter.h(x,z)+.5,z);},a={...S.dir};ok('path before',at(9,a)&&at(14,a));
const c=M.spawn('hound',q.x+9,q.z+9,{one:1,mine:1});for(let i=0;i<200&&!c.L;i++)await sleep(10);W.god=false;await run(90,()=>{P.hp=1;});c.alert=W.t;const y0=q.yaw;
(use()||{act:()=>D.turn(q)}).act();ok('turning',D.on);const dp=c.dp;let hunted=0,hit=0;await run(330,()=>{if(c.state==='attack')hunted=1;if(P.hp<1)hit=1;P.hp=1;});ok('hunts nobody meanwhile',!hunted||c.alert==null,[hunted,c.alert,c.state]);ok('still turning',D.on);
let n=await run(120,()=>{P.hp=1;return !D.on;});ok('ends',!D.on,n);W.god=true;M.remove?.(c);
const b=S.dir;ok('a quarter of the sky',Math.abs(a.x*b.x+a.z*b.z)<.02,[a,b]);ok('the path went with it',at(9,b)&&at(14,b));{let was=0,now=0,n=0;for(const q of D.all)for(const l of[9,14]){const g=v=>{const x=q.x-v.x*l,z=q.z-v.z*l;return S.at(x,W.ter.h(x,z)+.5,z);};n++;was+=g(a);now+=g(b);}out.push(`of ${n} places, dark on the new side ${now}, on the old ${was}`);ok('all paths went',now/n>.9&&was/n<.5,[n,now,was]);}ok('blade turned',Math.abs(Math.cos(q.yaw-y0))<.01,[y0,q.yaw]);
await run(10);ok('solid again',q.B&&!q.B.dead,!!q.B);ok('not at once again',!use());const o={x:P.p.x,z:P.p.z};input({my:-1});await run(60);input({my:0});ok('player is not stuck',hyp(P.p.x-o.x,P.p.z-o.z)>1.2,[P.p.x-o.x,P.p.z-o.z]);
// it holds after the way back, and the town's own sun is as it was
await W.realm.go(false);await run(120);const s=GAME.U?.uSunD?.value;await W.realm.go(true);await run(90);W.realm.cool=1e9;const e=S.dir;ok('stays where it was put',Math.abs(e.x-b.x)+Math.abs(e.z-b.z)<.02,[b,e]);
// four quarters are a whole round; leaving in the middle finishes it
for(let i=0;i<3;i++){D.rest=0;D.turn(q);if(i<2)await run(380);}await run(60);W.realm.die();await run(10);ok('left in the middle',!D.on&&D.at===0,[D.on,D.at]);await W.realm.go(true);await run(90);const f=S.dir;ok('round',Math.abs(f.x-a.x)+Math.abs(f.z-a.z)<.02,[a,f]);
return{bad,out};
