// Fishing: rods on every jetty, a cast into water and onto land, a missed bite, a fight won and lost, what is caught and what it is good for.
const F=W.fish,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f)=>{for(let i=0;i<n;i++){step(1);if(f?.()===true)return i;if(i%15===0)await sleep(1);}return n;};
W.ui.playing=true;W.ui.menuOpen=false;W.ui.seen={guide:9,rift:1,start:1};W.god=true;W.animals.hold=1e9;W.creatures.max=0;W.people.max=0;F.save={n:0,best:0,kind:'',old:0};
const salt=F.place(F.spots[0].x,F.spots[0].z).in==='sea';ok('jetties',F.spots.length>=(salt?3:4),F.spots.length);let spot;const onto=s=>{const dx=s.p.p[0]-s.x,dz=s.p.p[2]-s.z,l=hyp(dx,dz);return GAME.go(s.x+dx/l,s.z+dz/l,0,s.y+.1);};
for(const s of F.spots){await onto(s);await run(70);const d=hyp(P.p.x-s.x,P.p.z-s.z);ok('stands on the jetty',!!s.g&&!P.swim&&d<2.4,[!!s.g,P.swim,d,s.x,s.z,s.y,P.p.y]);out.push(`rod at ${s.x.toFixed(0)}, ${s.z.toFixed(0)}: water ${F.place(s.x,s.z).in}`);if(!spot&&/lake|sea/.test(F.place(s.x,s.z).in))spot=s;}
const face=(x,z)=>{GAME.look(Math.atan2(-(x-P.p.x),-(z-P.p.z)),0);};
await onto(spot);await run(70);let use=null;const uses=()=>{const L=[];F.uses((p,l,a)=>L.push([l,a]));return L;};use=uses()[0];ok('take it',use?.[0]==='Take the fishing rod',use);use?.[1]();await run(5);ok('in hand',F.held&&F.g.visible);ok('gone from the bucket',!spot.r.visible);ok('can go back',uses()[0]?.[0]==='Put the rod back');
const cast=async(n=40)=>{W.trig=1;W.held=true;await run(n);const p=F.on?.p;W.held=false;await run(1);const s=F.on?.step;await run(240,()=>F.on?.step!=='fly');return[p,s,F.on?.step];};
// onto land first: back towards the shore
const lk=salt?[...Array(24)].map((_,i)=>({x:spot.x+Math.sin(i*.262)*30,z:spot.z+Math.cos(i*.262)*30})).sort((a,b)=>F.place(b.x,b.z).d-F.place(a.x,a.z).d)[0]:W.town.water.lake;face(2*P.p.x-lk.x,2*P.p.z-lk.z);let c=await cast(5);out.push('onto land: '+c);ok('land is not water',c[1]==='fly'&&(F.on===null||F.place(F.on.x,F.on.z).d>0),c);F.stop();
const again=async()=>{face(lk.x,lk.z);for(let k=0;k<5;k++){const c=await cast(50);if(F.on?.step==='wait')return c;}return null;};
c=await again();ok('float lies in the lake',c,F.on);const o=F.on,L=hyp(o.x-P.p.x,o.z-P.p.z);out.push(`cast ${L.toFixed(1)} m`);ok('far enough',L>8,L);ok('float seen',F.fl.visible&&F.ln.visible);
// too early brings it in; waiting too long loses it
W.trig=1;W.held=true;await run(2);ok('too early',!F.on||F.on.step==='wind',F.on?.step);W.held=false;F.stop();await again();let n=await run(60*30,()=>F.on?.bite>0);out.push(`bite after ${(n/60).toFixed(1)} s`);ok('bites',F.on?.bite>0,F.on);await run(90);ok('missed',F.on?.step==='wait'&&!(F.on.bite>0),F.on);
// fights: a careful hand and a heavy one
const fight=async(smart,q)=>{F.stop();if(!await again())return'no cast';await run(60*30,()=>F.on?.bite>0);const ch=F.choose;if(q)F.choose=()=>({...q});W.trig=1;W.held=true;await run(1);F.choose=ch;if(F.on?.step!=='fight')return'no fight '+F.on?.step;const t0=W.t;await run(60*120,()=>{const o=F.on;if(!o||o.step!=='fight')return true;W.held=smart?!(o.run&&o.ten>.35||o.ten>.72):true;return false;});W.held=false;const r=[F.on?.step||'lost',+(W.t-t0).toFixed(1),q?.n];await run(400);return r;};
W.store.pocket.clear();const won=[];for(const q of[{n:'Sunfish',lb:.5,k:.35},{n:'Largemouth bass',lb:5,k:.7},{n:'Northern pike',lb:14,k:.95,m:'fish_pike'}]){const r=await fight(true,q);won.push(r);ok('careful wins '+q.n,r[0]==='show',r);}out.push('careful: '+won.join(' | '));
ok('fish in the pocket',W.store.pocket.get('fish')===6,[...W.store.pocket]);ok('counted',F.save.n===3&&F.save.best===14,F.save);ok('trophy',W.home.save.got.fish);
const hard=[];for(let i=0;i<3;i++)hard.push(await fight(false,{n:'Northern pike',lb:14,k:.95,m:'fish_pike'}));out.push('only pulling: '+hard.join(' | '));ok('only pulling breaks it',hard.filter(r=>r[0]==='lost').length>=2,hard);
{const r=await fight(true,{n:'Old Walter',lb:61,k:.95,m:'fish_cat',old:1});out.push('Old Walter: '+r);if(r[0]==='show'){ok('Walter',!!F.met);ok('let go',W.store.pocket.get('fish')===6);}}
// what it is good for
ok('food',W.craft.stock().food===12,W.craft.stock());ok('sells',W.shops.worth({buy:{food:1.5}},'fish')===7.5);const T=W.notes.todo().find(q=>q.id==='fish');ok('notebook',T?.done,T);ok('in the news',W.paper.day.fish?.n>0,W.paper.day);
// what is chosen where
const cnt={};for(let i=0;i<600;i++){const q=F.choose(lk.x,lk.z);const k=q.junk?'junk':q.n;cnt[k]=(cnt[k]||0)+1;}out.push(JSON.stringify(cnt));
// another tool, a car and the deep put the rod away without trouble
await again();W.ui.selectSlot?.(1);W.item={id:'hammer'};await run(3);ok('another tool',!F.on&&!F.g.visible);W.item=null;await run(3);ok('back in hand',F.g.visible);await again();GAME.teleport(lk.x,lk.z,0,W.town.water.y-1.2);await run(90);ok('swimming',P.swim&&!F.on&&!F.g.visible,[P.swim,F.on?.step]);
await onto(spot);await run(70);use=uses()[0];use?.[1]();await run(3);ok('put back',!F.rod&&spot.r.visible&&!F.g.visible,use?.[0]);
// the other side of the arches: the rod comes along, and what bites there is not a fish
use=uses()[0];use?.[1]();ok('taken again',F.rod);await W.realm.go(true);await run(80);W.realm.cool=1e9;await onto(spot);await run(70);ok('rod came along',F.held&&F.g.visible,[!!F.rod,P.swim]);W.store.pocket.clear();{const r=await fight(true);out.push('realm: '+r);ok('shadow essence',r[0]!=='show'||W.store.pocket.get('essence')===1,[...W.store.pocket]);}W.creatures.clear?.();await W.realm.go(false);await run(60);ok('and back',!!F.rod);
return{bad,out};
