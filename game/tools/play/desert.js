// Dry Wash: walking is safe, running is not, worms stay in, cacti fall to an axe and to a car, all of it comes back
const D=W.desert,C=W.creatures,out={bad:[]},nap=()=>sleep(1);await C.preload();W.god=false;const S={x:-285,z:-465};GAME.teleport(S.x+30,S.z,Math.PI/2);step(10);for(let i=0;i<14;i++){step(60);await nap();}
out.things=D.things.length;out.worms=D.worms.length;if(D.worms.length!==3)out.bad.push('worms '+D.worms.length);
let hurt=0;const hh=W.hurt;W.hurt=v=>{hurt+=v;};
for(let i=0;i<40;i++){P.yaw+=.4;input({my:i%2});step(60);if(i%5===0)await nap();}out.walking=+hurt.toFixed(2);if(hurt>.3)out.bad.push('hurt while walking');
hurt=0;let powers=0;for(let i=0;i<45;i++){P.yaw+=.35;input({my:1,sprint:1});step(60);if(Math.hypot(P.p.x-S.x,P.p.z-S.z)>45)GAME.teleport(S.x,S.z,P.yaw);if(D.worms.some(c=>c.state==='power'))powers++;if(i%5===0)await nap();}input({my:0});out.running=[+hurt.toFixed(2),powers];if(!hurt)out.bad.push('running is safe');W.hurt=hh;
for(const c of D.worms)if(Math.hypot(c.x-S.x,c.z-S.z)>75)out.bad.push('a worm got out');
const t=D.things.find(t=>t.n==='cactus');t.hurt(100,null,{x:1,y:0,z:0});step(180);if(!t.down||t.a<1.4)out.bad.push('cactus stands');
W.god=true;const u=D.things.find(q=>q.n==='cactus'&&!q.down);GAME.teleport(u.x+9,u.z+3,0);step(5);const v=GAME.addCar('sedan',null,u.x+8,u.z,Math.PI/2);step(30);v.body3.setLinvel({x:-13,y:0,z:0},true);for(let i=0;i<90&&!u.down;i++){step(1);}if(!u.down)out.bad.push('car did not knock it over');
D.repair();if(D.things.some(t=>t.down||t.n!=='bush'&&!t.col))out.bad.push('not repaired');GAME.teleport(0,8,0);for(let i=0;i<5;i++)step(60);if(D.worms.length||C.list.length)out.bad.push('worms stay '+C.list.length);if(C.err)out.bad.push(String(C.err.stack).slice(0,300));return out;
