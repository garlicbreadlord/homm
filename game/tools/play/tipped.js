// A car that lies on its side without a dent, and "Repair town": afterwards it is one car, not two that share a body.
const bad=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},F=W.fleet;W.creatures.max=0;W.people.max=0;const s=W.town.spawn;await GAME.go(s.x,s.z,s.yaw);for(let i=0;i<60;i++)step(1);
const v=W.cars.find(c=>!c.wreck&&c.hp===300);ok('a car',v);const b=v.body3;b.setRotation({x:0,y:0,z:.7071,w:.7071},true);b.setTranslation({x:v.pos.x,y:v.pos.y+1,z:v.pos.z},true);step(20);v.hp=300;ok('lies on its side',1-2*(v.q.x**2+v.q.z**2)<.8);
W.console.run('repair');await sleep(120);step(5);for(const k in F.pool)ok('once in the pool '+k,new Set(F.pool[k]).size===F.pool[k].length);const kind=v.kind;for(let i=0;i<4;i++)GAME.addCar?.(kind,'#aa3333',P.p.x+6+i*5,P.p.z,0);step(40);ok('every car has its own body',new Set(W.cars.map(c=>c.body3)).size===W.cars.length&&W.cars.every(c=>c.body3));
GAME.teleport(s.x+200,s.z,0);for(let i=0;i<120;i++)step(1);return{bad};
