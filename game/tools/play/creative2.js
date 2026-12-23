// Creative mode, second part: indoors, on tables and walls, undo chains, physics far away, saving frames.
const C=W.creative,K=W.console,o={errs:[]},T_=(n,f)=>{try{return f();}catch(e){o.errs.push(n+': '+e.stack.split('\n').slice(0,3).join(' | '));}};C.setMode('creative');
const L=lots().find(l=>/ranch_long/.test(l.plan)),B=await visit(L);solidAll(B);const rm=B.b.rooms.filter(r=>r.min[1]<1).sort((a,b)=>(b.max[0]-b.min[0])*(b.max[2]-b.min[2])-(a.max[0]-a.min[0])*(a.max[2]-a.min[2]))[0],c=B.world([(rm.min[0]+rm.max[0])/2,rm.min[1]+.05,(rm.min[2]+rm.max[2])/2]);GAME.teleport(c.x,c.z,L.yaw,c.y);step(20);
// aim at each wall, the floor and the ceiling with a picture, a chair and a lamp: nothing may end in a wall
const res=[];for(const n of['photo frame','chair','ceiling lamp','table lamp'])for(const[yaw,pitch]of[[0,0],[1.57,0],[3.14,.1],[0,-1],[0,1.4]]){P.yaw=L.yaw+yaw;P.pitch=pitch;step(1);T_(n,()=>{C.hold(K.find(n));C.tick(.016);const T=C.held.T,l=B.local({x:T.x,y:T.y,z:T.z});res.push([n,yaw,pitch,...l.map(v=>+v.toFixed(2))].join(' '));C.drop();});}o.aim=res;o.room=[rm.min,rm.max].map(a=>a.map(v=>+v.toFixed(1)));
// every kind of thing in this house can be taken over and put back
let n=0,bad=0;const seen=new Set();for(let i=0;i<B.n;i++){const e=B.ent(i),g=e.p.grp;if(e.dead||!g||seen.has(g)||e.p.sup)continue;seen.add(g);T_('adopt '+(e.p.fk||e.p.m),()=>{const T=C.adopt({e});if(!T?.B)bad++;else{const x=T.B.world(T.B.ps[0].p),y=e.wp;C.rebuild(T);n++;}});}o.adopted=[n,bad];step(5);o.clear=C.clear();
// loose things left far behind are still there
GAME.teleport(60,250,0);step(10);{const[T]=C.spawn(K.find('wooden crate'));step(90);const y=T.d.body.translation().y;GAME.teleport(-300,300,0);step(120);GAME.teleport(60,250,0);step(90);o.far=[+y.toFixed(2),+T.d.body.translation().y.toFixed(2),W.des.live.includes(T.d)];}
// frame cost with 60 things placed and one in hand
C.spawn(K.find('bookshelf'),60);C.hold(K.find('shop shelf'));step(10);let t=performance.now();step(120);o.ms60=+((performance.now()-t)/120).toFixed(2);C.drop();t=performance.now();step(120);o.msNoGhost=+((performance.now()-t)/120).toFixed(2);C.clear();step(5);t=performance.now();step(120);o.msEmpty=+((performance.now()-t)/120).toFixed(2);
// adopted loose piece keeps its look; driving with the menu keys is untouched
{const[T]=C.spawn(K.find('oil barrel'));C.free(T,1);step(30);const d=T.d;d.thing=null;C.things.splice(C.things.indexOf(T),1);const N=T_('loose',()=>C.adopt({d}));o.loose=N&&[N.name,N.ps.length,N.ps[0].m,N.ps[0].c,!!N.d];}
// two presses of Space within 350 ms start flying, slow ones do not, two more stop it
{const E=globalThis.event,at=(...ts)=>{for(const t of ts){globalThis.event={timeStamp:t};C.btn('jump',true);C.btn('jump',false);}return C.flying;};C.setMode('creative');if(C.flying)C.toggleFly();C.jt=0;o.fly=[at(5000,5600),at(7000,7200),at(9000,9200)];C.setMode('survival');o.flySurvival=at(11000,11200);globalThis.event=E;}
return o;
