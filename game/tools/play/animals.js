// The hunt: every kind grazes, notices, runs, bleeds, dies, is taken; the boar fights back; they turn up in the woods by themselves.
const M=W.creatures,A=W.animals,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f)=>{for(let i=0;i<n;i++){step(1);if(f?.()===true)return i;if(i%10===0)await sleep(1);}return n;};
W.ui.playing=true;W.ui.seen={guide:9,rift:1};W.god=false;W.people.max=0;M.max=0;A.hold=1e9;step(60);const V=P.p.constructor;
let wood=null;for(let i=0;i<4000&&!wood;i++){const x=(i*137.5)%1000-500,z=(i*61.7)%900-450;if(A.fits('deer',x,z)&&A.fits('deer',x+20,z)&&A.fits('deer',x,z+20)&&A.fits('deer',x-20,z-15))wood=[x,z];}ok('woods',wood);
const at=async(k,d)=>{for(const c of[...M.list])M.remove(c);GAME.teleport(wood[0],wood[1],0);P.noise=0;W.in.crouch=1;const c=A.put(k,wood[0],wood[1]-d,{pack:[]});c.pack.push(c);c.wait=20;for(let i=0;i<200&&!c.L;i++)await sleep(10);ok(k+' body',c.L);await run(20);return c;};
for(const k of['deer','doe','rabbit','turkey','boar']){if(ARG.only&&ARG.only!==k)continue;const K=M.KINDS[k];let c=await at(k,K.see*.42);
  W.in.crouch=1;P.sp=0;await run(200,()=>{P.sp=0;});ok(k+' lets a crouching hunter near',c.state==='idle',[c.state,c.dp]);W.in.crouch=0;ok(k+' eats',c.an==='graze'||c.an==='idle',c.an);
  const y0=c.y-W.ter.h(c.x,c.z);ok(k+' on the ground',Math.abs(y0)<.2,y0);
  c.hurt(K.hp*.4,c.pos.clone(),new V(0,0,-1),{kind:'rifle'},c.caps[0],false);await run(90);const from=[c.x,c.z];ok(k+' runs or fights',/flee|fight|attack/.test(c.state),c.state);
  if(k==='boar'){const h=P.hp;P.hurtT=0;let low=1;await run(500,()=>{low=Math.min(low,P.hp);return low<h;});ok('boar strikes',low<h,[low,c.state,c.dp]);}
  else{let top=0;await run(150,()=>{top=Math.max(top,hyp(c.x-c.px,c.z-c.pz)*60);});out.push(k+' '+top.toFixed(1)+' m/s, '+c.an+', '+hyp(c.x-from[0],c.z-from[1]).toFixed(0)+' m in 2.5 s');ok(k+' gets away',hyp(c.x-from[0],c.z-from[1])>K.run*1.2&&c.state==='flee',[hyp(c.x-from[0],c.z-from[1]),c.state]);}
  if(!c.dead)c.hurt(400,c.pos.clone(),new V(0,0,-1),{kind:'rifle'},c.caps[0],false);await run(200);ok(k+' lies there',c.dead&&!c.gone&&c.an==='die'&&c.ash===0,[c.dead,c.gone,c.an,c.ash]);const flat=Math.max(...c.caps.map(q=>Math.max(q.A.y,q.Z.y)-W.ter.h(q.A.x,q.A.z)));ok(k+' flat',flat<(k==='deer'?.9:.75),flat);
  GAME.teleport(c.x+1,c.z+.6,0);await run(5);let use=null;W.store.pocket.clear();A.uses((p,l,a)=>{use=[l,a];});ok(k+' can be taken',use,use);use?.[1]();out.push(k+': '+use?.[0]+' -> '+[...W.store.pocket].join(' '));ok(k+' meat',W.store.pocket.get('meat')>0);ok(k+' gone',!M.list.includes(c));}
if(!ARG.only||ARG.only==='herd'){// the herd goes together, walking up is noticed, a shot is heard
  const c=await at('deer',20),q=A.put('doe',c.x+4,c.z+2,{pack:c.pack});c.pack.push(q);for(let i=0;i<200&&!q.L;i++)await sleep(10);W.in.crouch=0;await run(300,()=>{P.sp=1.6;return c.state!=='idle';});ok('notices a walker',c.state==='alert'||c.state==='flee',c.state);await run(500,()=>c.state==='flee');ok('then leaves',c.state==='flee',c.state);ok('all of them',q.state==='flee',q.state);await run(60*28,()=>{P.sp=0;P.noise=0;return c.state==='idle';});ok('calms down',c.state==='idle',[c.state,c.dp]);
  P.noise=1;if(c.dp<90){await run(30);ok('hears a shot',c.state==='flee',[c.state,c.dp]);}
  // food and crafting
  W.store.pocket.clear();W.store.add('meat',2);W.store.add('matches',1);const n=W.craft.stock();ok('meat is food',n.food===6,n);W.craft.make({id:'roast',need:{food:6,fire:1},do:(W,c)=>{P.tough=W.t+120;}});ok('eaten',!W.store.pocket.get('meat'));P.hp=1;W.hurt(.4);ok('tough',Math.abs(P.hp-.8)<.01,P.hp);P.tough=0;
  ok('sells',W.shops.worth({buy:{food:1.5}},'meat')===7.5);}
if(!ARG.only||ARG.only==='wild'){for(const c of[...M.list])M.remove(c);GAME.teleport(wood[0],wood[1],0);A.hold=0;P.noise=0;const near=[];await run(60*50,()=>{P.noise=0;P.sp=0;for(const c of A.list)if(!near.includes(c)){near.push(c);c.d0=hyp(c.x-P.p.x,c.z-P.p.z);}});out.push('by themselves: '+near.map(c=>c.kind+' '+c.d0.toFixed(0)+' m').join(', '));ok('they come',near.length>1,near.length);ok('not too many',A.list.length<=A.most+1,A.list.length);
  W.realm.on=true;await run(60);W.realm.on=false;ok('none in the realm',!A.list.length,A.list.length);}
if(M.err)bad.push('error '+M.err.stack.slice(0,300));A.hold=0;return{bad,out};
