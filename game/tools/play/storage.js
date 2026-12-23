// Opens, empties, breaks and revisits every kind of drawer and cupboard. ARG {"n":8,"of":1,"k":0} picks how many houses of each plan share.
const {of=1,k=0}=ARG,S=W.store,seen={},bad=[],plans=new Map();for(const L of lots())if(!plans.has(L.plan))plans.set(L.plan,L);let i=0,fronts=0,items=0,maxP=0,ms=0;W.near=[];const c0=W.prims.live;
for(const[pl,L]of plans){if(i++%of!==k)continue;const B=await visit(L);if(!B||B.inner!==2){bad.push(pl+' not loaded');continue;}W.near=[B];
  let have=0;for(const u of B.uses)if((u.t==='drawer'||u.t==='fridge'&&u.label==='Fridge')&&u.grp){have++;if(!S.has(B,u.grp))(seen['no front: '+u.label]||=0),seen['no front: '+u.label]++;}
  const F=S.fronts(B),live0=W.prims.live,groups=new Set(B.ps.filter(p=>p.st).map(p=>p.grp+p.st));if(groups.size!==F.length)bad.push(pl+' fronts without a body '+(groups.size-F.length));
  for(const a of F){fronts++;(seen[a.kd]||(seen[a.kd]=[0,0]));seen[a.kd][0]++;const t=performance.now();const u=S.open(B,a);ms=Math.max(ms,performance.now()-t);for(let q=0;q<60;q++)S.update(.02);maxP=Math.max(maxP,u.list.length);items+=u.items.length;seen[a.kd][1]+=u.items.length;if(!u.items.length)(seen.empty||=0),seen.empty++;
    // things stay inside the front
    for(const it of u.items){const e=it.at.elements;if(Math.abs(e[12])>a.s[0]/2||Math.abs(e[13])>a.s[1]/2||e[14]>a.zf+.01||e[14]<a.zf-a.D-.01)bad.push(pl+' '+a.kd+' '+it.id+' outside '+[e[12],e[13],e[14]].map(v=>v.toFixed(2)));}
    // look at the front straight on and see it offered; look at a thing in it and see that offered
    const M=u.M0.clone(),o=P.p.clone().set(0,.0,1.1).applyMatrix4(M),d=P.p.clone().set(0,0,-1).transformDirection(M),r=S.find(o,d,null);if(!r)bad.push(pl+' '+a.kd+' not offered');
    const it=u.items[0];if(it){const T=(it.rides?u.M:u.M0).clone(),e=it.at.elements,p=P.p.clone().set(e[12],e[13]+it.s[1]/2,e[14]).applyMatrix4(T),q=a.mv==='drawer'?P.p.clone().set(e[12],.9,e[14]+.35).applyMatrix4(T):P.p.clone().set(e[12]*.5,e[13]+.12,1.2).applyMatrix4(T),dd=p.clone().sub(q).normalize(),f=S.find(q,dd,null);if(!f?.item)bad.push(pl+' '+a.kd+' thing not offered '+it.id+' '+f?.label);}
    S.toggle(B,a);for(let q=0;q<60;q++)S.update(.02);if(B.sto?.has(a.k))bad.push('still open '+a.kd);}
  if(W.prims.live!==live0)bad.push(pl+' pieces left '+(W.prims.live-live0));}
// memory, breaking, giving
const L=[...plans.values()].find(l=>l.l.kind==='house'),o={};let B=await visit(L);W.near=[B];let a=S.fronts(B).find(f=>f.kd==='dresser')||S.fronts(B)[0],u=S.open(B,a,1);const n0=u.items.length;S.take(u,u.items[0]);const far=lots().find(l=>hyp(l.x-L.x,l.z-L.z)>300);await visit(far);step(30);o.dropped=!L.B||L.B!==B;B=await visit(L);step(60);S.t=0;W.near=[B];S.update(.4);u=B.sto?.get(a.k);o.remembered=[n0,u?.items.length];
const e=B.ent(a.body);W.phys.w.step();const d0=W.des.live.length;W.des.break(e,e.wp.clone(),{x:0,y:0,z:1},1);o.spilled=W.des.live.filter(d=>d.item).length;o.closed=!B.sto?.size;step(60);const it=W.des.live.find(d=>d.item);if(it){const n=W.log.length;S.loose(it).act();o.tookLoose=W.log.slice(n);}
for(const id of['ammo_shotgun','battery','bandage','cash','keys'])S.give(id,[0,0,0]);o.shells=W.am.shotgun;o.pocket=[...S.pocket];o.toasts=W.ui.toasts.slice(-6);
W.torch=true;W.bat=1;S.pocket.delete('battery');const t0=W.t;let m=0;for(;m<16*60&&W.torch;m++){S.gauge(1);}o.minutes=+(m/60).toFixed(2);o.again=S.torch();W.creative=1;W.torch=true;S.gauge(60);o.creative=W.bat;W.creative=0;
return{fronts,items,maxPieces:maxP,openMs:+ms.toFixed(2),seen,bad:bad.slice(0,30),badN:bad.length,...o};
