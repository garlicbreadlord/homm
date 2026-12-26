// Cover for matches (any map with a cover list): each kind stops who walks into it, and holds who stands on it.
const bad=[],out=[],TOP={cov_barrier:.8,cov_pallets:.94,cov_dumpster:.97,cov_wreck:1.32};W.ui.playing=true;
for(const k in TOP){const all=W.scenery.recs.filter(r=>r.k===k);if(!all.length)bad.push('no '+k);let i=0;for(const q of [all[0],all[all.length>>1],all[all.length-1]].filter((q,i,a)=>q&&a.indexOf(q)===i)){const c=Math.cos(q.yaw),s=Math.sin(q.yaw),at=(a,b)=>({x:q.x+a*c+b*s,z:q.z-a*s+b*c});
  await GAME.go(q.x,q.z,0,q.y+TOP[k]+.35);step(60);const up=P.p.y-q.y;if(Math.abs(up-TOP[k])>.15)bad.push(`${k} ${q.x.toFixed()},${q.z.toFixed()} stood at ${up.toFixed(2)}`);
  // across it from the side; the end that comes out nearest to free ground counts
  const a=at(2.6,0);P.p.x=a.x;P.p.z=a.z;P.p.y=W.ter.h(a.x,a.z)+.1;P.v.x=P.v.y=P.v.z=0;step(20);GAME.look(Math.atan2(a.x-q.x,a.z-q.z),0);for(let n=0;n<90;n++){input({my:1});step(1)}input({my:0});const d=(P.p.x-q.x)*c-(P.p.z-q.z)*s;if(d<.3)bad.push(`${k} ${q.x.toFixed()},${q.z.toFixed()} walked through, ${d.toFixed(2)}`);out.push(k+' top '+up.toFixed(2)+' stopped at '+d.toFixed(2));}}
return{bad,out};
