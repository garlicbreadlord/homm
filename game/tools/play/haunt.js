// Writing on the walls of realm houses (haunt.js): how often a bare place is found, and that no picture, shelf or clock is under it.
const out={};await W.realm.enter();W.creatures.max=0;const H=W.realm.haunt;
for(const pl of[...new Set(lots().map(l=>l.plan))].slice(0,6)){const L=lots().find(l=>l.plan===pl);if(!L)continue;const B=await visit(L);let n=0,ok=0,over=[];
  for(const q of B.b.rooms.slice(0,8)){const w=B.world([(q.min[0]+q.max[0])/2,q.min[1]+.05,(q.min[2]+q.max[2])/2]);GAME.teleport(w.x,w.z,n,w.y);step(6);if(W.inB!==B)continue;n++;H.clear();const m=H.write();if(!m)continue;ok++;const c=m.position,ry=m.rotation.y,nx=Math.sin(ry),nz=Math.cos(ry);
    for(const p of B.ps){const x=p.p&&B.world(p.p);if(!x)continue;const dx=x.x-c.x,dy=x.y-c.y,dz=x.z-c.z,d=dx*nx+dz*nz,s=dx*nz-dz*nx;if(d>.004&&d<.3&&Math.abs(s)<.7&&Math.abs(dy)<.3)over.push(p.fk||p.t||p.k);}}
  out[pl]={rooms:n,written:ok,over:[...new Set(over)].slice(0,8)};}
return out;
