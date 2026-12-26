// One house of every tall kind in the city (MAP=city): the elevator up to the roof, a walk over the roof, the elevator down, a middle floor, and the stairs up two floors.
// PAGE=1 only, because the ride needs a page. ARG='{"plans":["hr_deco"]}' plays some kinds alone.
const bad=[],by={};for(const L of lots())if(/^hr_/.test(L.plan))(by[L.plan]??=[]).push(L);W.ui.playing=true;P.hp=1;
const look=(x,z)=>GAME.look(Math.atan2(-(x-P.p.x),-(z-P.p.z)),0),load=async n=>{for(let i=0;i<n;i++){GAME.step(1/60,1,false);W.stream.work(12);if(i%20===0)await sleep(1);}};
const wait=async f=>{for(let i=0;i<60&&!f();i++)await sleep(50);await load(150);};
for(const k of ARG.plans||Object.keys(by)){const L=by[k][0],o=[],no=s=>bad.push(k+': '+s);
 const B=await visit(L,0,(L.l.e.z1||9)+3),U=B.uses.filter(u=>u.t==='lift'),up=U.find(u=>/roof/.test(u.label)),dn=U.filter(u=>u!==up),g=B.world(dn[0].to);
 GAME.teleport(g.x,g.z,L.yaw,g.y+.05);await load(90);if(Math.abs(P.p.y-g.y)>.3||Math.hypot(P.p.x-g.x,P.p.z-g.z)>.3)no(`the lobby pushes one away (${[P.p.x-g.x,P.p.y-g.y,P.p.z-g.z].map(v=>v.toFixed(2))})`);look(up.wp.x,up.wp.z);step(2);
 const r=B.world(up.to);GAME.useIt(up);await wait(()=>P.p.y>r.y-2);o.push('roof '+(P.p.y-L.y).toFixed(1)+' m');if(Math.abs(P.p.y-r.y)>.35)no(`roof at ${(r.y-L.y).toFixed(1)}, stands at ${(P.p.y-L.y).toFixed(1)}`);
 let far=0;for(let q=0;q<4;q++){GAME.teleport(r.x,r.z,q*Math.PI/2,r.y+.1);await load(5);input({my:1});await load(70);input({my:0});far=Math.max(far,Math.hypot(P.p.x-r.x,P.p.z-r.z));if(P.p.y<r.y-.6)no('falls off or through the roof, way '+q+' to '+(P.p.y-L.y).toFixed(1));}
 o.push('walks '+far.toFixed(1)+' m there');if(far<1.5)no('cannot walk on the roof');
 GAME.teleport(r.x,r.z,0,r.y+.1);await load(10);GAME.useIt(dn.at(-1));await wait(()=>P.p.y<g.y+1);if(Math.abs(P.p.y-g.y)>.35)no('elevator down ends at '+(P.p.y-L.y).toFixed(1));
 const m=dn[Math.floor(dn.length/2)],mw=B.world([m.p[0],m.p[1]-1.1,m.p[2]+.8]);GAME.teleport(mw.x,mw.z,L.yaw,mw.y+.05);await load(90);o.push('middle floor '+(P.p.y-L.y).toFixed(1));if(Math.abs(P.p.y-mw.y)>.4)no('middle floor at '+(mw.y-L.y).toFixed(1)+', stands at '+(P.p.y-L.y).toFixed(1));
 DOORS=0;W.stream.solid([{x:P.p.x,y:P.p.y+1,z:P.p.z,r:26}],1e6);W.phys.w.step();const fl=flood(B,.12,0,60000),ys=fl.map(c=>c.y-P.p.y),hi=Math.max(...ys),lo=Math.min(...ys);if(ARG.dbg){const l=fl.map(c=>B.local(c));await say('cells '+fl.length+' x '+Math.min(...l.map(v=>v[0])).toFixed(1)+' '+Math.max(...l.map(v=>v[0])).toFixed(1)+' z '+Math.min(...l.map(v=>v[2])).toFixed(1)+' '+Math.max(...l.map(v=>v[2])).toFixed(1)+' touching '+touching(P.p));}o.push('by the stairs from there '+hi.toFixed(1)+' up, '+lo.toFixed(1)+' down');if(hi<6||lo>-6)no('stairs reach only '+hi.toFixed(1)+' / '+lo.toFixed(1));
 await say(k.padEnd(10)+o.join(', '));}
return{bad};
