// Fires every gun of shots.js at a target car, a wall and a person, empties and reloads it: `node tools/play.mjs guns`
const o={bad:[]},S=W_.town.spawn;GAME.teleport(S.x,S.z,S.yaw);await GAME.settleWorld();
for(const id of['sniper','assault','lmg','magnum','double','lever','glauncher','minigun','flamer','bow']){GAME.select(id);GAME.look(S.yaw,-.05);step(40);const am=W.am[id],c0=am.c,n0=SND.length;let hits=0;const h0=W.des.hit;W.des.hit=(...a)=>{hits++;return h0.apply(W.des,a);};
  if(id==='sniper'){W.in.aim=1;step(40);if(!W.scope.on)o.bad.push('scope never opens');o.scopeFov=+W.scope.fov().toFixed(1);}
  for(let k=0;k<4;k++){W.trig=1;W.held=true;step(id==='minigun'?70:45);W.held=false;W.trig=0;step(id==='sniper'?90:45);}W.in.aim=0;
  const used=c0-am.c+0;am.c=0;W.reload=0;GAME.select(id);const s0=am.s;W.trig=1;step(1);W.trig=0;step(260);W.des.hit=h0;const names=[...new Set(SND.slice(n0).map(s=>s.n))].filter(n=>/^(gun|tail|bow|flame|minigun|arrow|explosion)/.test(n));o[id]={used,ammoAfterReload:am.c,took:s0-am.s,hits,names:names.join(' ')};if(!names.length)o.bad.push(id+' silent');if(am.c<1)o.bad.push(id+' no reload');if(!used&&id!=='bow')o.bad.push(id+' did not fire');}
// a sniper bullet drops and a person far off is hit
GAME.select('sniper');step(30);const f=[-Math.sin(S.yaw),-Math.cos(S.yaw)],q=W.people.spawn(P.p.x+f[0]*30,P.p.z+f[1]*30,{still:1,yaw:S.yaw});step(4);if(q){const e=W.cam.position,y=q.pos.y+1.2-e.y,d=Math.hypot(q.x-e.x,q.z-e.z);GAME.look(Math.atan2(e.x-q.x,e.z-q.z),Math.atan2(y,d));W.in.aim=1;step(60);const hp=q.hp;W.trig=1;W.held=true;step(3);W.held=false;W.trig=0;step(30);o.person={before:hp,after:q.hp,dead:q.dead};W.in.aim=0;}
o.left={shots:W.shots.list.length,stuck:W.shots.stuck.length};return o;
