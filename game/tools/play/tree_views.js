// Finds a clear look at a maple, an oak and an elm from 5, 30, 80 and 200 m, and at rows of parked wagons. Writes views for tools/shot.mjs.
const V=[],L=W.scat.T.list,T=W.scat.fk.trees,TN=W.scat.sets,LT=W.stream.lots;
for(const n of['maple','oak','elm']){let best=null;const own=L.filter(t=>T[t.k].name===n&&Math.abs(t.x)<560&&Math.abs(t.z)<560);
  for(let i=0;i<own.length;i+=Math.ceil(own.length/500)){const t=own[i];for(let a=0;a<24;a++){const dx=Math.sin(a*Math.PI/12),dz=Math.cos(a*Math.PI/12);let c=0;const D=205;if(Math.abs(t.x+dx*D)>690||Math.abs(t.z+dz*D)>690)continue;
      const hit=(o,r)=>{const u=(o.x-t.x)*dx+(o.z-t.z)*dz,w=Math.abs((o.x-t.x)*dz-(o.z-t.z)*dx);return u>-3&&u<D+4&&w<r+1.5+u*.01;};for(const o of L)if(o!==t&&hit(o,2.5))if(++c>(best?.c??1e9))break;if(c>(best?.c??1e9))continue;for(const l of LT)if(hit(l,9))c+=2;
      if(!best||c<best.c)best={c,t,dx,dz};}}
  const{t,dx,dz}=best;for(const d of[5,30,80,200])V.push({name:n+'_'+d,at:[+(t.x+dx*d).toFixed(1),+(t.z+dz*d).toFixed(1)],yaw:+Math.atan2(dx,dz).toFixed(3),pitch:d<9?.55:d<40?.12:.03,time:'day',item:'hands'});V[V.length-1].c=best.c;}
const w=W.fleet.recs.filter(r=>r.bl);let b=null;for(const r of w){const c=w.filter(q=>hyp(q.x-r.x,q.z-r.z)<16).length;if(!b||c>b.c)b={c,r};}V.push({row:[b.r.x,b.r.z,b.c,b.r.yaw]});
return JSON.stringify(V);
