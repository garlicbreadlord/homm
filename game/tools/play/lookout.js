// Up the stairs of a fire lookout on foot, flight by flight (MAP=snow).
const bad=[],out=[],L=W.stream.lots.find(l=>l.l.plan==='lookout'),B=await visit(L,0,6),at=(x,y,z)=>B.world([x,y,z]);W.ui.playing=true;
for(let f=0;f<4;f++){const s=at(-1.98,.05+3.2*f+.3,2.8),e=at(-1.98,0,-3);await GAME.go(s.x,s.z,0,s.y);P.p.y=s.y;step(20);const y0=P.p.y;GAME.look(Math.atan2(-(e.x-s.x),-(e.z-s.z)),0);for(let i=0;i<200;i++){input({my:1});step(1);}input({my:0});const up=P.p.y-y0;out.push(`flight ${f+1}: from ${(y0-L.y).toFixed(2)} up ${up.toFixed(2)}`);if(Math.abs(up-3.2)>.3)bad.push('flight '+(f+1)+' '+up.toFixed(2));}
return{bad,out};
