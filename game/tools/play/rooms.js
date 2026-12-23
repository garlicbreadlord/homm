// Shade under furniture (contact.js): it is there when you stand in a room and goes when the furniture is knocked loose.
const out={};
for(const pl of['craft_bung','diner']){const L=lots().find(l=>l.plan===pl),B=await visit(L);const q=B.b.rooms.find(r=>/living|dining/.test(r.n))||B.b.rooms[0],w=B.world([(q.min[0]+q.max[0])/2,q.min[1]+.05,(q.min[2]+q.max[2])/2]);GAME.teleport(w.x,w.z,0,w.y);step(30);
  const S=B.b.pieces||B.ps,shade=()=>globalThis.CONTACT.filter(e=>e.B===B);const a=shade();out[pl]={shaded:a.length};if(a.length){const e=B.ent(a[0].o[7][0]);W.des.loose(e,e.wp,new (P.p.constructor)(0,1,0),2);step(40);out[pl].same_after_break=shade().some(x=>x.o===a[0].o);}
  const k={};for(const p of B.ps)if(/shoes|slippers|pile|basket$|toys|condiments|meal|mail/.test(p.fk||''))k[p.fk]=(k[p.fk]||0)+1;out[pl].clutter=k;out[pl].solid_clutter=B.ps.filter(p=>/^(shoes|slippers|pile|basket|toys|condiments|meal)$/.test(p.fk||'')&&!p.nocol).length;}
return out;
