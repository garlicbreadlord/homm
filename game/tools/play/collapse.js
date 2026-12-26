// Takes the ground floor walls away, by hand and by rocket, and looks for anything left hanging in the air.
const some=ARG.plans||['cot_tiny','craft_bung','col_brick','farm_gable','modern_box','row_brown','grocery','diner','church','barn','townhall','motel'];let bad=0;
const island=B=>{const G=B.G,b=G.bb,n=B.n,ok=new Uint8Array(n),q=[];const al=[];for(let i=0;i<n;i++)if(!B.isDead(i))al.push(i);for(const i of al)if(b[i*6+1]<.35||B.ps[i].sup==='found'){ok[i]=1;q.push(i);}
 while(q.length){const i=q.pop();for(const j of al){if(ok[j])continue;let t=1;for(let k=0;k<3&&t;k++)if(b[i*6+k]>b[j*6+3+k]+.07||b[j*6+k]>b[i*6+3+k]+.07)t=0;if(t){ok[j]=1;q.push(j);}}}
 return al.filter(i=>!ok[i]);};
const top=B=>{let h=0,n=0;for(let i=0;i<B.n;i++)if(!B.isDead(i)){n++;h=Math.max(h,B.G.bb[i*6+4]);}return h.toFixed(1)+' m, '+n+'/'+B.n;};
for(const pl of some){const L=lots().find(l=>l.plan===pl);if(!L)continue;const e=L.l.e||{z1:8};
 for(const how of['walls','side','rocket']){P.hp=1;W.des.live.slice().forEach(()=>W.des.drop(0));const B=await visit(L,0,e.z1+9);GAME.repair();step(2);if(!L.B)continue;const C=L.B,b0=top(C),fl=C.b.rooms?.length?Math.min(...C.b.rooms.filter(r=>r.max[1]>2.5).map(r=>r.max[1])):3,t0=performance.now();let mx=0;
  if(how==='rocket')for(const x of[-.5,0,.5]){const w=C.world([x*C.box[0]*1.6,1.2,C.box[2]-.4]);W.des.blast(new P.p.constructor(w.x,w.y,w.z),5.5,1.1);for(let i=0;i<40;i++){const t=performance.now();step(1);mx=Math.max(mx,performance.now()-t);}}
  else for(let i=0;i<C.n;i++){const p=C.ps[i];if(p.sup!=='wall'||p.p[1]>fl||C.isDead(i)||how==='side'&&p.p[2]<C.box[2]-1.2)continue;const en=C.ent(i);if(!en.dead)W.des.break(en,en.wp,{x:0,y:0,z:0},.5,true);}
  let mxl=0;for(let i=0;i<(ARG.steps||900);i++){const t=performance.now();step(1);mx=Math.max(mx,performance.now()-t);mxl=Math.max(mxl,W.des.live.length);}
  if(ARG.up){const u={};for(let i=0;i<C.n;i++)if(!C.isDead(i)&&C.ps[i].p[1]>fl+.5){const q=(C.ps[i].fk||C.ps[i].sup)+' '+C.ps[i].m;(u[q]||=[]).push(C.ps[i].p.map(v=>+v.toFixed(1)).join());}for(const q in u)await say('     up '+q+' x'+u[q].length+' '+u[q].slice(0,3).join(' | '));}
  const isl=island(C),k={};for(const i of isl)k[(C.ps[i].fk||C.ps[i].sup||C.ps[i].kind||'?')+' '+C.ps[i].m]=(k[(C.ps[i].fk||C.ps[i].sup||C.ps[i].kind||'?')+' '+C.ps[i].m]||0)+1;if(isl.length>4)bad++;
  let below=0;for(const d of W.des.live){const t=d.body.translation();if(t.y<W.ter.h(t.x,t.z)-.7)below++;}
  await say((pl+' '+how).padEnd(22)+' from '+b0+' to '+top(C)+', left in the air '+isl.length+' '+JSON.stringify(k).slice(0,170)+' below ground '+below+' debris '+mxl+' slowest step '+mx.toFixed(0)+' ms');}
 GAME.repair();}
return bad+' with something in the air';
