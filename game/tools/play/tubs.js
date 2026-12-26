// Plants in the street tubs: they stand in their tub, go when it breaks and come back when it is mended.
const bad=[],T=W.tubs,S=T.sets(),B0=()=>W.buildings.filter(b=>b.isProp&&b.ready&&b.rec?.p?.src?.k==='planter'),n=S.reduce((a,q)=>a+q.l.length,0),near=B=>{let k=0;for(const{S:s,l}of S)for(const i of l)if(Math.hypot(s.M[i*16+12]-B.x,s.M[i*16+14]-B.z)<.6&&s.M[i*16]*s.M[i*16]+s.M[i*16+2]*s.M[i*16+2]>1e-6)k++;return k;};
if(!n)bad.push('no plants');const p=S[0].S.list[S[0].l[0]];await GAME.go(p.x+3,p.z,0);step(60);const B=B0().sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0],out=[n+' plants, at the first tub '+(B&&near(B))];if(!B||!near(B))bad.push('tub without plants');
else{for(let i=0;i<B.n;i++)B.kill(i);step(40);out.push('broken: '+near(B));if(near(B))bad.push('plants float');B.dead=null;step(40);out.push('mended: '+near(B));if(!near(B))bad.push('plants did not come back');}
return{bad,out};
