// The sold out cinema: every chair taken but the middle one, sitting down and getting up, what a shot does, and that it is over outside.
const A=W.audience,R=W.roxy,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f)=>{for(let i=0;i<n;i++){step(1);if(f?.()===true)return i;if(i%20===0)await sleep(1);}return n;};
W.ui.playing=true;W.ui.menuOpen=false;W.ui.seen={guide:9,rift:1,start:1};W.god=true;W.creatures.max=0;W.animals.hold=1e9;
const L=W.stream.lots.find(l=>l.l.plan==='cinema');const at=async(x,z)=>{const s=Math.sin(L.yaw),c=Math.cos(L.yaw);await GAME.go(L.x+c*x+s*z,L.z-s*x+c*z,L.yaw,L.y+.3);};
await at(3.2,4.6);await run(400,()=>A.list.length>100&&!A.queue.length);const S=A.chairs(A.B),o=A.open;ok('chairs',S.length===152,S.length);ok('sold out',A.list.length===151,A.list.length);ok('one is free',!A.list.some(q=>q.s===o)&&Math.abs(o.lx)<.01,[o.lx,o.lz]);ok('they sit',A.list.every(({q})=>q.state==='sit'&&q.extra&&!q.gone));
let same=0;for(const a of A.list)for(const b of A.list)if(a!==b&&a.s.lz===b.s.lz&&Math.abs(a.s.lx-b.s.lx)<.6&&a.q.L.who%9===b.q.L.who%9)same++;ok('no twins side by side',!same,same);
await run(120,()=>!!R.on);ok('the film',R.on);
let t=performance.now();for(let i=0;i<120;i++)W.people.update(1/60);const full=(performance.now()-t)/120;out.push(`people a step: ${full.toFixed(2)} ms`);W.people.draw();out.push(`drawn near ${W.people.near.length}, far ${W.people.far.length}`);
// in from the aisle
await at(3.2,o.lz-.4);await run(30);const l=()=>A.B.local(P.p);GAME.look(Math.atan2(-(o.x-P.p.x),-(o.z-P.p.z)),-.1);step(5);const u=W.cand;ok('prompt',(u?.label||'')==='Take your seat',u?.label);A.sit();await run(400,()=>!!A.seat);ok('sits',A.seat&&Math.hypot(P.p.x-o.x,P.p.z-o.z)<.1,l());ok('looks at the screen',Math.abs(Math.sin(P.yaw-o.yaw))<.3,P.yaw-o.yaw);ok('the camera is there too',Math.hypot(W.cam.position.x-o.x,W.cam.position.z-o.z)<.25,W.cam.position.toArray());ok('eye',Math.abs(P.eye-1.28)<.02,P.eye);await run(120);ok('stays',!!A.seat);
W.in.my=1;await run(10);W.in.my=0;await run(400,()=>!A.on);ok('up again in the aisle',!A.on&&Math.abs(Math.abs(l()[0])-3.2)<.1&&P.eye>1.6,[l(),P.eye]);W.in.my=1;await run(40);W.in.my=0;ok('can walk',!A.on);
// a shot: they duck and scream, and sit down again
W.people.alarm(P.p,40);await run(60);const c=A.list.filter(({q})=>q.fear>0).length;ok('fright',c>120,c);await run(60*16);ok('calm again',A.list.filter(({q})=>q.state==='sit').length>140,A.list.reduce((a,{q})=>(a[q.state]=(a[q.state]||0)+1,a),{}));
await at(3.2,40);await run(40);ok('not drawn from outside',!W.people.extras);await at(3.2,70);await run(60);ok('gone',A.list.length===0&&!W.people.list.some(q=>q.extra),A.list.length);
await at(3.2,4.6);await run(400,()=>A.list.length>100&&!A.queue.length);ok('there again',A.list.length===151,A.list.length);
return{bad,out};
