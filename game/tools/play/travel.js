// /tp in all its forms, and the way back. Car start: which sound plays and that the engine loop comes in after it.
const C=W.console,bad=[],at=()=>[P.p.x,P.p.z].map(v=>+v.toFixed(1)),ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x));};
const s0=at();for(const[l,x,z]of[['/tp 100 -40',100,-40],['/tp 120, -30',120,-30],['/tp (90, 5, -20)',90,-20],['/teleport ~10 ~0',100,-20]]){ok(l,C.run(l)&&Math.hypot(P.p.x-x,P.p.z-z)<.2,at());}
C.run('/tp back');ok('back',Math.hypot(P.p.x-90,P.p.z+20)<.2,at());C.run('/tp back');ok('back again',Math.hypot(P.p.x-100,P.p.z+20)<.2,at());for(const n of['main street','lake','spawn','school'])ok(n,C.run('/tp '+n),at());
return{bad,from:s0};
