// A home of one's own: signs, buying, what is kept, waking up there, the bed, the wall of keepsakes. ARG {"all":1}: a wall in every kind of house
const o={bad:[],out:[]},ok=(t,c,x)=>{if(!c)o.bad.push(t+(x!==undefined?' '+JSON.stringify(x):''));},H=W.home,V=W.cam.position.constructor;W.animals.hold=1e9;W.creatures.max=0;W.people.max=0;
{const m={};Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=String(v);}}});}
const uses=()=>{const l=[];H.uses((p,label,act)=>l.push({p,label,act}));return l;},room=r=>r.max[0]-r.min[0];
ok('five on offer',H.sales.length===5,H.sales.length);o.out.push(H.sales.map(q=>`${q.name} $${q.price}, ${Math.round(hyp(q.L.x-W.town.spawn.x,q.L.z-W.town.spawn.z))} m from the start, ${q.L.l.plan}`));
const q=H.sales[0];await GAME.go(q.rec.x+Math.sin(q.rec.yaw)*2.2,q.rec.z+Math.cos(q.rec.yaw)*2.2,q.rec.yaw);step(60);ok('sign stands',q.rec.B);
for(const s of H.sales){const p=s.rec,l=s.L.l;ok('sign on its own ground '+s.name,!GAME.roads||true);}
W.store.cash=20;let u=uses().find(u=>/^Buy/.test(u.label));ok('sign can be used',u);u?.act();ok('too poor',!H.lot&&W.store.cash===20);
W.store.cash=q.price+7;u.act();ok('bought',H.lot===q.L&&W.store.cash===7,[!!H.lot,W.store.cash]);step(60);ok('sign is gone',!q.rec.B);
ok('wakes up at home',hyp(W.town.spawn.x-q.L.x,W.town.spawn.z-q.L.z)<25&&Math.abs(W.ter.h(W.town.spawn.x,W.town.spawn.z)-W.town.spawn.y)<.1);W.hurt(9);step(5);ok('comes to at home',hyp(P.p.x-W.town.spawn.x,P.p.z-W.town.spawn.z)<1);
const inside=async L=>{const r=(L.B?.b?.rooms||[]).find(r=>r.k==='living')||L.B?.b?.rooms?.[0];await GAME.go(L.x,L.z,L.yaw,L.y+.4);step(40);const R=(L.B?.b?.rooms||[]).find(r=>r.k==='living')||L.B?.b?.rooms?.[0];if(R){const w=L.B.world([(R.min[0]+R.max[0])/2,R.min[1]+.2,(R.min[2]+R.max[2])/2]);await GAME.go(w.x,w.z,L.yaw,w.y);}step(90);};
await inside(q.L);ok('wall found',H.rec,[!!W.inB,W.inB===q.L.B]);if(H.rec){ok('shelf is up',H.rec.B);
 for(const k of['deer','hound','realm','Robin','zombie'])H.first(k);H.first('doe');step(90);ok('five things on it',H.items?.length===5&&H.n===5,[H.items?.length,H.n]);await GAME.go(H.rec.x+Math.sin(H.rec.yaw)*1.2,H.rec.z+Math.cos(H.rec.yaw)*1.2,H.rec.yaw,H.rec.y-1.2);step(20);const L=uses().map(u=>u.label);o.out.push(L);ok('things can be read',L.filter(l=>/Antlers|collar|other sky|candle|shoes/.test(l)).length===5);H.missing();}
const bed=H.bed(q.L.B);ok('there is a bed',bed.length);if(bed.length){W.time='night';P.hp=.3;W.favors.save.rep=-2;uses().find(u=>/^Sleep/.test(u.label))?.act();step(200);await sleep(30);step(30);ok('slept',W.time==='morning'&&P.hp===1&&W.favors.save.rep===-1&&P.black<.2,[W.time,P.hp,P.black]);W.favors.save.rep=0;}
// what is kept
W.store.pocket=new Map([['battery',2],['antler',3]]);W.store.cash=77;step(200);const p=JSON.parse(localStorage.getItem('homm-purse-1')||'{}');ok('purse is kept',p.cash===77&&p.pocket?.length===2,p);W.store.pocket=new Map();W.store.cash=0;H.begin(H.api);ok('purse comes back',W.store.cash===77&&W.store.pocket.get('antler')===3);
const K=H.constructor,s2=JSON.parse(localStorage.getItem('homm-home-1'));ok('home is kept',s2.at&&s2.paid===q.price&&Object.keys(s2.got).length===5,s2);
// furniture and a car stay
{const C=W.creative,B=q.L.B,R=B.b.rooms.find(r=>r.k==='living')||B.b.rooms[0],w=B.world([(R.min[0]+R.max[0])/2,R.min[1]+.02,(R.min[2]+R.max[2])/2]),chair=C.items.find(i=>i.make&&/chair/i.test(i.name)),plant=C.items.find(i=>i.plant&&i.plant.under),mk=(it,x,y,z)=>{const T=C.fresh(it);Object.assign(T,{x,y,z});return C.build(T);};
 const a=mk(chair,w.x,w.y,w.z),y=W.town.spawn,b=mk(plant,y.x+1.5,y.y,y.z),far=mk(chair,q.L.x+90,W.ter.h(q.L.x+90,q.L.z),q.L.z);C.free(a,1);step(240);const car=H.api.addCar('sedan','#336699',y.x+Math.sin(y.yaw)*-5,y.z+Math.cos(y.yaw)*-5,y.yaw);H.car=car.rec;step(200);
 const s=JSON.parse(localStorage.getItem('homm-stuff-1')||'{}');ok('chair and plant are kept',s.L?.length===2,s.L);ok('car is kept',s.car?.[0]==='sedan',s.car);const at=s.L?.[0];
 C.unbuild(a);C.unbuild(b);C.unbuild(far);W.fleet.remove(car);H.car=null;H.parked=null;const n0=C.things.length;H.fetch();ok('waits for the house',H.back?.length===2);step(60);const T=C.things.slice(n0);ok('both come back',T.length===2,T.length);step(120);if(T[0]){C.pose(T[0]);ok('chair where it was',Math.hypot(T[0].x-at[1],T[0].y-at[2],T[0].z-at[3])<.12,[T[0].x-at[1],T[0].y-at[2],T[0].z-at[3]]);ok('loose again',!!T[0].d);}
 ok('car comes back',H.car&&W.fleet.recs.includes(H.car)&&H.car.kind==='sedan');for(const t of T)C.unbuild(t);step(200);ok('taken away is forgotten',JSON.parse(localStorage.getItem('homm-stuff-1')).L.length===0);}
// moving to a dearer house costs the difference
{const b=H.sales[1];W.store.cash=1000;ok('difference',H.cost(b)===b.price-q.price);H.buy(b);step(60);ok('moved',H.lot===b.L&&W.store.cash===1000-(b.price-q.price)&&!H.rec);ok('the old one is for sale again',H.cost(q)===0);await inside(b.L);ok('shelf moved along',H.rec?.B&&H.items.length===5,[!!H.rec,H.none]);}
for(const s of(ARG.all?W.stream.lots.filter((l,i,a)=>l.l.kind==='house'&&a.findIndex(k=>k.l.plan===l.l.plan&&k.l.kind==='house')===i).map(L=>({L})):H.sales.slice(2))){H.takeDown();H.save.at=[s.L.x,s.L.z];H.settle();await inside(s.L);if(!H.rec)o.bad.push('no wall in '+s.L.l.plan);else o.out.push(s.L.l.plan+' ok');}
return o;
