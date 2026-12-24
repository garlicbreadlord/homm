// Army vehicles: each drives, steers and stops; the tank and carrier fire; the helicopter climbs.
const s=W.town.spawn,o={};for(const k of['jeep','cargo','tank','apc','heli']){const r=o[k]={};await GAME.go(s.x,s.z,s.yaw);const v=GAME.addCar(k,null,s.x-Math.sin(s.yaw)*8+Math.cos(s.yaw)*5,s.z-Math.cos(s.yaw)*8-Math.sin(s.yaw)*5,s.yaw);step(60);r.model=!!v.nodes;r.y=+(v.pos.y-W.ter.h(v.pos.x,v.pos.z)).toFixed(2);GAME.enterCar(v);step(5);const a=v.pos.clone();SND.length=0;
  if(k==='heli'){input({jump:1});step(420);input({jump:0});r.up=+(v.pos.y-a.y).toFixed(1);}else{input({my:1});step(200);r.go=+v.pos.distanceTo(a).toFixed(1);input({my:0});}
  if(v.tur){W.held=1;step(3);W.held=0;step(60);r.left=v.arms.shells;}r.snd=[...new Set(SND.map(q=>q.n))].slice(0,14).join();r.finite=isFinite(v.pos.x+v.pos.y+v.pos.z);r.upright=+(1-2*(v.q.x**2+v.q.z**2)).toFixed(2);GAME.exitCar();step(5);v.body3?.setLinvel({x:0,y:0,z:0},true);}
return o;
