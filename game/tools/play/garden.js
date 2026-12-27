// Drugs: wild plants, a grow box from seed to harvest, the lab table (too early, right, too late), crafting, the stash, what each one does,
// the comedown, too much of it, and that all of it ends with a death or on leaving.
const G=W.garden,H=W.high,S=W.store.pocket,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f)=>{for(let i=0;i<n;i++){step(1);if(f?.()===true)return i;if(i%15===0)await sleep(1);}return n;};
W.ui.playing=true;W.ui.menuOpen=false;W.ui.seen={guide:9,rift:1,start:1};W.god=true;W.animals.hold=1e9;W.creatures.max=0;W.people.max=0;W.creative.on=false;S.clear();G.save={n:0,off:{}};
const uses=()=>{const L=[];G.uses((p,l,a)=>L.push([l,a,p]));return L;},find=re=>uses().find(u=>re.test(u[0]));
try{await run(20);
// wild
const cnt={};for(const o of G.wild)cnt[o.k]=(cnt[o.k]||0)+1;out.push('wild '+JSON.stringify(cnt));ok('all five grow wild',Object.keys(cnt).length===5&&Object.values(cnt).every(n=>n>=5),cnt);
for(const k of['weed','shroom','moon','snow','frost']){const o=G.wild.find(q=>q.k===k);if(!o)continue;await GAME.go(o.x+1.1,o.z,0);await run(40);const u=find(/^Pick/);ok('pick '+k,u,[uses().map(q=>q[0]),hyp(P.p.x-o.x,P.p.z-o.z)]);u?.[1]();await run(20);ok('gone '+k,!G.live.has('w'+o.i)&&!find(/^Pick/));ok('seed '+k,S.get('seed_'+k)>0,[...S]);}
out.push('pocket '+[...S].map(a=>a.join(' ')).join(', '));ok('counted',G.save.n===5);ok('notebook',W.notes.todo().find(q=>q.id==='grow')?.done);
// crafting a box and a table
const sp=W.town.spawn;await GAME.go(sp.x,sp.z,sp.yaw,sp.y);await run(60);
const things=W.creative.items;for(const id of['growbox','labtable'])ok('in the toolbox '+id,things.find(i=>i.id===id));
const st=W.craft.stock();ok('weed is material',st.weed===S.get('weed'),st);
// open ground near a road
const o0=G.wild[0];await GAME.go(o0.x+3,o0.z,0);await run(30);const put=(id,dx,dz)=>{const T=W.creative.fresh(things.find(i=>i.id===id));T.x=P.p.x+dx;T.z=P.p.z+dz;T.y=W.ter.h(T.x,T.z);W.creative.build(T);return T;};
const T=put('growbox',0,-1.3),L=put('labtable',1.9,-.6);await run(40);ok('box known',G.boxes.includes(T),G.boxes.length);ok('lab known',G.labs.length===1,G.labs.length);
let u=find(/^Plant/);ok('plant offered',u,uses().map(q=>q[0]));const pk=u?.[0].split(' ')[1];const n0=[...S].filter(a=>/^seed/.test(a[0])).reduce((a,b)=>a+b[1],0);find(/^Other seeds/)?.[1]();ok('other seeds',find(/^Plant/)?.[0]!==u[0],find(/^Plant/)?.[0]);find(/^Plant/)?.[1]();await run(20);ok('planted',T.grow?.g>0,T.grow);ok('seed used',[...S].filter(a=>/^seed/.test(a[0])).reduce((a,b)=>a+b[1],0)===n0-1);ok('seen',[...G.live.keys()].some(k=>k.startsWith(T.gid+':')));
await run(60*10);const g1=T.grow.g;ok('grows',g1>.02,T.grow);T.grow.w=0;await run(120);ok('dry waits',T.grow.g-g1<.01&&T.grow.g<1,T.grow);out.push('stands '+[P.p.x-T.x,P.p.z-T.z,P.p.y-T.y,T.y-W.ter.h(T.x,T.z)].map(v=>v.toFixed(2)));u=find(/it is dry/);ok('water offered',u,uses().map(q=>q[0]));u?.[1]();ok('watered',T.grow.w===1);
const c=W.creative.clone(T);ok('a copy has its own plant',c.grow!==T.grow&&c.grow.g===T.grow.g);T.grow.g=.97;T.grow.w=1;await run(60*16,()=>T.grow.g>=1);u=find(/^Harvest/);ok('harvest offered',u,[T.grow,uses().map(q=>q[0])]);const k0=S.size;u?.[1]();ok('empty again',!T.grow);
{const w=W.worlds,s=w?.things?.();out.push('worlds.things '+(s?'rows '+s.length:'-'));}
// the lab
const back=()=>GAME.go(L.x-.2,L.z+1.1,0); // on a slope a standing player creeps slowly downhill, so go back each time
for(const[k,need,n]of[['lsd','petal',3],['coke','snowleaf',4],['meth','frost',3]]){for(const[when,want]of[[.8,1],[1.08,2]]){S.set(need,n);S.delete(k);await back();await run(20);u=uses().find(q=>q[0].startsWith({lsd:'Soak',coke:'Press',meth:'Cook'}[k]));ok('offered '+k,u,uses().map(q=>q[0]));u?.[1]();ok('used up '+k,!S.get(need));const l=G.labs[0],a={meth:13,lsd:10,coke:9}[k];await run(9999,()=>!l.on[k]||l.on[k].t>=a*when);u=find(/^Take it off/);u?.[1]();ok(k+' at '+when,(S.get(k)||0)===want,S.get(k));}}
await back();await run(20);S.set('petal',3);find(/^Soak/)?.[1]();await run(60*22,()=>!G.labs[0]?.on.lsd);ok('left too long',S.get('lsd')===2&&!G.labs[0].on.lsd);u=find(/^Soak/);ok('too little says so',/ \d\/3/.test(u?.[0]),u?.[0]);
// using
S.clear();ok('nothing to use',H.use('lsd')===false);const base={};const go=async(id)=>{H.clear();S.set(id,2);ok('use '+id,H.use(id)===true);ok('one less '+id,S.get(id)===1);await run(60);const seen=H.m?.visible;await run(60*4.6);ok('in the hand '+id,seen);ok('works '+id,H.on[id]>0&&W.trip.want[{joint:'weed',shrooms:'shroom'}[id]||id]>.5,[H.on,W.trip.want]);};
P.hp=.5;await go('joint');ok('heals',P.hp>.52,P.hp);ok('slower',H.run<1);await go('shrooms');ok('light',H.fall<.5);await go('lsd');await run(120);ok('slow time',W.slow<.6,W.slow);H.clear();ok('time is back',W.slow===1,W.slow);await go('meth');ok('fast',H.run===1.5&&H.punch===2);
H.on.meth=.1;await run(30);ok('comedown',H.low?.id==='meth'&&W.trip.want.down>.5&&H.run<1,[H.low,W.trip.want]);await go('coke');ok('tough',P.tough>W.t);await go('dust');ok('hidden',W.creatures.calm>W.t,W.creatures.calm);
// too much
H.clear();S.set('meth',9);let i=0;for(;i<9&&!H.out;i++){if(H.act)await run(150);H.use('meth');await run(60*6,()=>H.out>0);}out.push('blackout after '+i+' meth');ok('blackout',H.out>0&&i>=2,[i,H.load]);await run(60*6,()=>!H.out);ok('wakes up at home',!H.out&&hyp(P.p.x-sp.x,P.p.z-sp.z)<4&&!Object.keys(H.on).length,[P.p.x-sp.x,P.p.z-sp.z,H.on]);
// a death ends it, the setting turns the picture down
await run(60*42);await go('lsd');W.god=false;W.hurt(9,'test');await run(4);ok('a death ends it',!Object.keys(H.on).length&&W.slow===1&&!W.trip.want.lsd,[H.on,W.slow]);W.god=true;
// creative: no end of it
W.creative.on=true;S.clear();ok('creative',H.use('joint')===true&&!S.size);await run(200);H.clear();H.act=null;W.creative.on=false;
}catch(e){bad.push('threw '+e.stack.slice(0,500));}
return{bad,out};
