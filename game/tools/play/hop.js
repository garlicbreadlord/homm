// Bunny hopping, on a wide flat slab over the town: what well-timed jumps and turning in the air gain, at 60, 30 and 20 pictures a second,
// what a late jump costs, that walls and climbing still do what they should, and that walking and plain jumps feel as before.
const R=GAME.RAPIER,X0=600,Y0=300,bad=[],out={},ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},I=W.in,D=Math.PI/180,v=()=>hyp(P.v.x,P.v.z);
const slabs=[],slab=(x,y,z,a,b,c,t='ground')=>{const s=W.phys.w.createCollider(R.ColliderDesc.cuboid(a,b,c).setTranslation(x,y,z).setCollisionGroups(((1<<16)|0xffff)>>>0));W.phys.map.set(s.handle,{t,snd:'concrete',p:t==='ground'?undefined:{s:[a*2,b*2,c*2],m:'concrete',snd:'concrete'},wp:new P.p.constructor(x,y,z)});slabs.push(s);return s;};
const drop=s=>{W.phys.w.removeCollider(s,true);W.phys.map.delete(s.handle);};
slab(X0,Y0-1,0,400,1,400);W.god=true;W.creatures.max=0;W.thief.t=1e9;W.favors.hail=1e9;W.ui.menuOpen=false;if(W.drive)GAME.exitCar();
const put=(z=0,sp=0)=>{input({mx:0,my:0,lx:0,ly:0,jump:false,sprint:false,crouch:false});GAME.teleport(X0,z,0,Y0+.02);step(20);P.v.set(0,0,-sp);};
// frames of 1/f s; k(i, t) sets the keys before each
const fly=(f,s,k)=>{for(let i=0;i<s*f;i++){k(i,i/f);GAME.step(1/f,1);}};
// a player who turns `turn` degrees a second towards the key they hold, changes sides at every landing, and presses Space `late` seconds after it
const hop=(f,s,turn,late=0)=>{put(0);let side=1,gr=true,at=0,n=0;const tops=[];fly(f,s,(i,t)=>{
  if(Math.abs(P.p.x-X0)>350||Math.abs(P.p.z)>350){P.p.x=X0;P.p.z=0;P.pp.copy(P.p);}if(P.gr&&!gr)at=t;if(!P.gr&&P.v.y>3.2&&t-(tops.t||0)>.3){tops.t=t;side=-side;n++;tops.push(+v().toFixed(1));}gr=P.gr;I.sprint=true;
  // first a run-up; then Space again on the way down, or `late` seconds after the landing
  I.jump=t>.6&&(P.gr?t-at>=late:late===0&&P.v.y<-1);const strafe=turn&&!P.gr;I.mx=strafe?side:0;I.my=strafe?0:1;I.lx=strafe?-side*turn*D/f:0;});return{v:+v().toFixed(2),n,tops:tops.join(' ')};};
out.straight=hop(60,8,0);ok('straight ahead the speed stays',Math.abs(out.straight.v-5.2)<.25&&out.straight.n>8,out.straight);
for(const f of[60,30,20]){const r=out['turning at '+f]=hop(f,8,120);ok('turning gains at '+f,r.v>7.5&&r.v<13,r);}
ok('a slow computer hops as well',out['turning at 20'].v>out['turning at 60'].v*.8,[out['turning at 20'].v,out['turning at 60'].v]);
out.best=hop(60,40,230);ok('there is a top',out.best.v>11&&out.best.v<=14.05,out.best.v);
out.late=hop(60,8,120,.25);ok('late jumps lose it',out.late.v<out['turning at 60'].v-1.5,out.late);
// Space held down from the ground: one jump, not a row of them
{put(0,5.2);let n=0,g=0;fly(60,3,()=>{I.jump=true;I.my=1;I.sprint=true;const u=P.v.y>3;if(u&&!g)n++;g=u;});out.held=n;ok('one press is one jump',n===1,n);}
// S brakes in the air, letting go does not; on the ground both do
{put(0,9);P.v.y=4.4;P.gr=false;fly(60,.4,()=>{});const a=v();put(0,9);P.v.y=4.4;P.gr=false;fly(60,.4,()=>{I.my=-1;});out.air=[a,v()].map(q=>+q.toFixed(1));ok('S brakes in the air',a>8.8&&v()<4,out.air);put(0,9);fly(60,.6,()=>{});ok('the ground brakes',v()<.6,v());}
// walking as before: speeds, how soon one stops, how high and far a jump goes
{put();fly(60,1,()=>{I.my=1;});const w=v();fly(60,1,()=>{I.my=1;I.sprint=true;});const r=v();I.my=0;const z=P.p.z;fly(60,.6,()=>{});out.walk=[w,r,z-P.p.z].map(q=>+q.toFixed(2));ok('walk, run, stop',Math.abs(w-2.7)<.05&&Math.abs(r-5.2)<.05&&z-P.p.z<.55,out.walk);
 let m=0;put();fly(60,1,()=>{I.jump=true;m=Math.max(m,P.p.y-Y0);});out.high=+m.toFixed(2);ok('height of a jump',m>.75&&m<.95,m);}
// a wall: square on it stops, at a slant what goes along it stays, and hopping past with W down does not climb it
{const w=slab(X0+3,Y0+.8,-60,.2,.8,80,'piece');step(1);put(0,9);P.p.x=X0+2.4;const a=W.log.length;P.v.set(3,4.4,-9);P.gr=false;P.yaw=-.35;fly(60,.5,()=>{I.my=1;I.sprint=true;I.jump=true;});out.slant=+v().toFixed(1);ok('slides along',v()>7.5&&v()<9.6&&P.p.x<X0+2.75,[v(),P.p.x-X0]);ok('no climbing past',!W.log.slice(a).some(e=>e[0]==='climb'),0);drop(w);slabs.pop();}
{const w=slab(X0,Y0+.7,-6,4,.7,.2,'piece');step(1);put(0,9);P.v.set(0,4.4,-9);P.gr=false;const a=W.log.length;fly(60,1.6,(i,t)=>{I.my=1;I.sprint=true;I.jump=t>.1;});const c=W.log.slice(a).some(e=>e[0]==='climbed');ok('head on it still climbs',c&&P.p.z<-6,[c,P.p.z]);drop(w);slabs.pop();}
{const w=slab(X0,Y0+3,-6,4,3,.2,'piece');step(1);put(0,14);P.v.set(0,4.4,-14);P.gr=false;fly(60,.8,()=>{I.my=1;});ok('not through a wall',P.p.z>-5.8&&v()<1.5,[P.p.z,v()]);drop(w);slabs.pop();}
ok('sounds',SND.filter(s=>s.n==='jump').length>20,0);
slabs.forEach(drop);const s=W.town.spawn;GAME.teleport(s.x,s.z,s.yaw);
return JSON.stringify({bad})+'\n'+Object.entries(out).map(([k,o])=>k+' '+JSON.stringify(o)).join('\n');
