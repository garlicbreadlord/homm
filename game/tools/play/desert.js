// Dry Wash: walking is safe, running is not, worms stay in, cacti fall to an axe and to a car, all of it comes back
const D=W.desert,C=W.creatures,out={bad:[]},nap=()=>sleep(1);await C.preload();W.god=false;const S={x:-285,z:-465};GAME.teleport(S.x+30,S.z,Math.PI/2);step(10);for(let i=0;i<14;i++){step(60);await nap();}
out.things=D.things.length;out.worms=D.worms.length;if(D.worms.length!==4||D.worms.filter(c=>c.K.queen).length!==1)out.bad.push('worms '+D.worms.length);
let hurt=0;const hh=W.hurt;W.hurt=v=>{hurt+=v;};
for(let i=0;i<40;i++){P.yaw+=.4;input({my:i%2});step(60);if(i%5===0)await nap();}out.walking=+hurt.toFixed(2);if(hurt>.3)out.bad.push('hurt while walking');
// people on the sand are swallowed whole, and leave nothing
const ate=()=>W.log.filter(l=>l[0]==='eaten');let n0=ate().length;for(const c of D.worms){c.full=0;c.rest=0;}const q=W.people.spawn(S.x+6,S.z+4,{still:1});for(let i=0;i<60&&!q.gone;i++){step(60);await nap();}out.eaten=ate().length-n0;if(!q.gone||W.people.list.includes(q))out.bad.push('nobody was eaten');
// running wakes them, and they swallow the player too
W.hurt=hh;hurt=0;W.calm=C.calm=0;P.hp=1;n0=ate().length;let me=null;for(let i=0;i<120&&!me;i++){if(Math.hypot(P.p.x-S.x,P.p.z-S.z)>42)GAME.teleport(S.x,S.z,P.yaw);input({my:1,sprint:1});step(30);if(i%4===0)await nap();me=ate().find(l=>l[1]==='player');}input({my:0});out.player=me?[+P.hp.toFixed(2),Math.round(P.p.x),Math.round(P.p.z)]:null;if(!me)out.bad.push('running is safe');else if(Math.hypot(P.p.x-S.x,P.p.z-S.z)<100)out.bad.push('swallowed but still there');GAME.teleport(S.x+30,S.z,0);for(let i=0;i<5;i++)step(60);
for(const c of D.worms)if(Math.hypot(c.x-S.x,c.z-S.z)>75)out.bad.push('a worm got out');
const t=D.things.find(t=>t.n==='cactus');t.hurt(100,null,{x:1,y:0,z:0});step(180);if(!t.down||t.a<1.4)out.bad.push('cactus stands');
W.god=true;const u=D.things.find(q=>q.n==='cactus'&&!q.down);GAME.teleport(u.x+9,u.z+3,0);step(5);const v=GAME.addCar('sedan',null,u.x+8,u.z,Math.PI/2);step(30);v.body3.setLinvel({x:-13,y:0,z:0},true);for(let i=0;i<90&&!u.down;i++){step(1);}if(!u.down)out.bad.push('car did not knock it over');
D.repair();if(D.things.some(t=>t.down||t.n!=='bush'&&!t.col))out.bad.push('not repaired');GAME.teleport(0,8,0);for(let i=0;i<5;i++)step(60);if(D.worms.length||C.list.length||D.folk.length)out.bad.push('worms stay '+C.list.length);if(C.err)out.bad.push(String(C.err.stack).slice(0,300));return out;
