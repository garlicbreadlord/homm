const o={};const S=W.town.spawn;ARG.at=ARG.at||[['main',-60,2,0],['maple_ave',-250,-125,0]];
for(const[n,x,z,y]of[['spawn',S.x,S.z,S.yaw],...(ARG.at||[])]){for(const d of[0,1.57,3.14,4.71]){await GAME.go(x,z,y+d);step(3);GAME.render();const s=GAME.stats();o[n+' '+d]=[s.calls,s.tris];}}
const T={};for(const t of W.scat.T.list){const n=W.scat.fk.trees[t.k].name;T[n]=(T[n]||0)+1;}o.count=T;o.spawn=S;
for(const k of W.scat.fk.trees)o['t_'+k.name]=['trunk','leaves','trunkMid','leavesMid','trunkLod','leavesLod'].map(a=>k[a]&&(k[a].index.count/3|0));
const L=W.scat.T.list,best={};for(const n of['maple','oak','elm','spruce','pine_tall','birch']){let b=0;for(const t of L){if(W.scat.fk.trees[t.k].name!==n)continue;const c=L.filter(u=>u.k===t.k&&hyp(u.x-t.x,u.z-t.z)<60).length;if(c>b){b=c;best[n]=[+t.x.toFixed(1),+t.z.toFixed(1),c,t.s];}}}o.best=best;
o.wag=W.fleet.recs.filter(r=>r.kind==='wagon').map(r=>[r.x|0,r.z|0,r.bl||0,r.color]);
return JSON.stringify(o);
