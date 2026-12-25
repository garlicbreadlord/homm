// The cinema: a film about nothing, a film about the player, the lights, and leaving in the middle.
const R=W.roxy,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f)=>{for(let i=0;i<n;i++){step(1);if(f?.()===true)return i;if(i%20===0)await sleep(1);}return n;};
W.ui.playing=true;W.ui.menuOpen=false;W.ui.seen={guide:9,rift:1,start:1};W.god=true;W.creatures.max=0;W.animals.hold=1e9;
const L=W.stream.lots.find(l=>l.l.plan==='cinema');ok('a cinema',L);const at=async z=>{const s=Math.sin(L.yaw),c=Math.cos(L.yaw);await GAME.go(L.x+s*z,L.z+c*z,L.yaw,L.y+.3);};
await at(0);await run(200,()=>!!R.on);ok('starts by itself',R.on,[!!R.find(),R.room&&R.inside()]);ok('film about nothing',R.reel.length===0&&R.on?.cut.length===6,R.on?.cut.length);await run(200);ok('dark',R.dk>.95,R.dk);const n0=W.lights.length;let s=0;await run(60*40,()=>{s++;return !R.on;});ok('ends',!R.on);out.push(`nothing: ${(s/60).toFixed(0)} s`);await run(240);ok('light again',R.dk<.01||R.on,R.dk);
// things happen, and are filmed; the canvas stands in for the picture
const cv={width:1280,height:720};await at(40);await run(60);for(const[k,d]of[['fell'],['hole','the bakery'],['fish','Sunfish'],['beast','hound']]){W.paper.note(k,d);await run(60*4,()=>{if(R.due)R.take(cv);return !R.rec;});await run(60*9);}
ok('four pieces',R.reel.length===4&&R.reel.every(q=>q.n===12),R.reel.map(q=>[q.k,q.n]));W.paper.note('fell');ok('not the same at once',!R.rec||R.rec.k!=='fell'||W.t-R.last<1);R.rec=null;W.paper.note('killed');ok('nobody dies on film',R.rec?.k!=='killed');R.rec=null;
R.rest=0;await at(0);await run(200,()=>!!R.on);ok('film about the player',R.on?.cut.length===13,R.on?.cut.length);out.push(`seconds: ${R.on?.cut.reduce((a,c)=>a+c[0],0).toFixed(0)}`);ok('notebook',W.notes.todo().find(q=>q.id==='film')?.done);await run(60*8);const k=R.on?.i;await at(40);await run(60);ok('left in the middle',!R.on&&!R.dark.length,k);ok('no light left behind',W.lights.indexOf(R.lamp)<0);
// the screen is shot while the film runs
R.rest=0;await at(0);await run(200,()=>!!R.on);ok('again',R.on);W.des.hit(R.e,9999,R.e.wm?new P.p.constructor(R.e.wm.elements[12],R.e.wm.elements[13],R.e.wm.elements[14]):P.p,{x:0,y:0,z:1},1);await run(90);ok('no screen, no film',!R.on||!R.e.dead,[R.e.dead]);out.push('screen dead '+!!R.e.dead);await run(300);
return{bad,out};
