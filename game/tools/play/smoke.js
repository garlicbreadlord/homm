// Quick: does the basic game run? knock, water, splash, car into water, repair.
step(30);const o={spawn:[P.p.x,P.p.y,P.p.z],sounds:0};GAME.select('hands');P.pitch=-1.2;GAME.fire();o.knock=SND.slice(-3).map(s=>s.n);
const lk=W.town.water.lake;const a=[lk.x+lk.rx+14,lk.z];GAME.teleport(a[0],a[1],Math.PI/2);step(20);SND.length=0;const tr=[];for(let i=0;i<60;i++){input({my:1});step(20);tr.push([+(P.p.x-lk.x).toFixed(1),+P.p.y.toFixed(2),+P.wet.toFixed(2),P.swim?1:0].join('/'));}input({my:0});o.lake=tr.filter((_,i)=>i%5===0);o.lakeY=lk.y;const c={};for(const s of SND)c[s.n]=(c[s.n]||0)+1;o.water=c;
P.yaw+=Math.PI;const tr2=[];for(let i=0;i<90;i++){input({my:1,jump:P.swim});step(20);tr2.push([+(P.p.x-lk.x).toFixed(1),+P.p.y.toFixed(2),+P.wet.toFixed(2)].join('/'));}input({my:0,jump:false});o.back=tr2.filter((_,i)=>i%9===0);
return o;
