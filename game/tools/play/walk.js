// Every plan: from the street to the front door, inside, into every room and back out, with the real player and real doors.
const byPlan={};for(const L of lots())(byPlan[L.plan]??=[]).push(L);let plans=Object.keys(byPlan);if(ARG.plans)plans=plans.filter(p=>ARG.plans.includes(p));if(ARG.of)plans=plans.filter((_,i)=>i%ARG.of===ARG.n);if(ARG.from)plans=plans.slice(plans.indexOf(ARG.from));
const inRoom=(l,r,m=0)=>l[0]>r.min[0]+m&&l[0]<r.max[0]-m&&l[2]>r.min[2]+m&&l[2]<r.max[2]-m&&l[1]>r.min[1]-.35&&l[1]<r.max[1]-1;let tot=0,bad=0;
for(const pl of plans){const L=byPlan[pl][ARG.k||0],t0=performance.now(),out=[];try{
  const e=L.l.e||{},B=await visit(L,0,(e.z1||8)+3);if(!B||B.inner!==2){await say(pl+' NOT LOADED');continue;}
  const rooms=B.b.rooms,F=B.doors.filter(d=>d.d.ext).sort((a,b)=>b.d.p[2]-a.d.p[2])[0],fx=F?F.d.p[0]+Math.cos(F.d.yaw||0)*F.d.w/2:0,fz=(F?F.d.p[2]:e.z1)+4;
  const place=()=>{for(const[ax,az]of[[0,0],[0,1],[1,0],[-1,0],[0,2],[2,0],[-2,0],[0,-1],[0,3],[3,1],[-3,1]]){const w=B.world([fx+ax,0,fz+az]),y=down(w.x,B.y+2.5,w.z,6);if(y!=null&&!blocked(w.x,y,w.z)){GAME.teleport(w.x,w.z,L.yaw,y+.03);return;}}};
  let w=B.world([fx,0,fz]);GAME.teleport(w.x,w.z,L.yaw);solidAll(B);place();solidAll(B);
  if(rooms.some(r=>r.n!=='porch'&&!/garage|carport|canopy|shed|bay|barn|hay|aisle|stall/.test(r.n))&&F){DOORS=1;const f=flood(B);const n=f.find(c=>rooms.some(r=>inRoom(B.local(c),r,.45)));if(n){let q=n;while(q.from&&!rooms.some(r=>0)&&Math.abs(B.local(q.from)[0])<B.box[0]&&Math.abs(B.local(q.from)[2])<B.box[2])q=q.from;out.push('open without a door at '+B.local(q).map(v=>v.toFixed(1)));}}
  DOORS=0;let q=flood(B);const reach=q=>rooms.map(r=>{const c=[(r.min[0]+r.max[0])/2,(r.min[2]+r.max[2])/2];let b=null,bd=1e9;for(const n of q){const l=B.local(n);if(!inRoom(l,r))continue;const d=hyp(l[0]-c[0],l[2]-c[1]);if(d<bd){bd=d;b=n;}}return b;});
  let R=reach(q);if(R.some(b=>!b)){const q2=flood(B,.1,5,90000,.28),R2=reach(q2);const g=rooms.filter((r,i)=>!R[i]&&R2[i]);if(g.length){out.push('tight way into '+g.map(r=>r.n));q=q2;R=R2;}}
  DOORS=1;const un=rooms.filter((r,i)=>!R[i]);if(un.length)out.push('UNREACHABLE '+un.map(r=>r.n+' '+r.min.map(v=>v.toFixed(1))+'..'+r.max.map(v=>v.toFixed(1))).join(' | '));
  let opened=0,re=0,dist=0,stuck=0;
  const walk=async(t,name)=>{let path=null,k=0,still=0,lx=P.p.x,lz=P.p.z,n=0,plans_=0,first=1;
    const plan=free=>{DOORS=free?0:1;const f=flood(B,.12,5,90000,plans_>2?.28:.31);DOORS=1;let b=null,bd=.45;for(const c of f){const d=hyp(c.x-t.x,c.z-t.z);if(d<bd&&Math.abs(c.y-t.y)<.5){bd=d;b=c;}}if(!b)return null;const o=[];for(;b;b=b.from)o.push(b);return o.reverse();};
    path=plan(1);if(!path){out.push('no path to '+name+' from '+B.local(P.p).map(v=>v.toFixed(1)));return 0;}
    while(n<4200){while(k<path.length-1&&hyp(path[k].x-P.p.x,path[k].z-P.p.z)<.3)k++;const g=path[k];if(k===path.length-1&&hyp(g.x-P.p.x,g.z-P.p.z)<.25)break;P.yaw=Math.atan2(-(g.x-P.p.x),-(g.z-P.p.z));P.pitch=-.15;input({my:1});step(2);n+=2;const mv=hyp(P.p.x-lx,P.p.z-lz);dist+=mv;still=mv<.012?still+2:0;lx=P.p.x;lz=P.p.z;
      if(P.p.y<g.y-1.4&&P.gr){out.push('FELL near '+name+' at '+B.local(P.p).map(v=>v.toFixed(2)));return 0;}
      if(still>12){if(ARG.trace)await say('  still '+name+' '+B.local(P.p).map(v=>v.toFixed(2))+' k '+k+'/'+path.length+' '+' v '+[P.v.x,P.v.z].map(v=>v.toFixed(2))+'  '+' PROBE '+doorProbe(P.yaw)+' || '+touching(P.p).join(' ; '));still=0;let did=0;for(const d of B.doors)if(!d.dead&&!d.to){const c=d.wc();if(hyp(c.x-P.p.x,c.z-P.p.z)<1.2&&Math.abs(c.y-P.p.y-1)<1.2){P.yaw=Math.atan2(-(c.x-P.p.x),-(c.z-P.p.z));P.pitch=-.1;input({my:0});step(3);const u=GAME.findUse();if(u&&/Open door/.test(u.label))u.act();else{out.push('no "Open door" prompt at '+name+' but '+(u&&u.label));d.to=1.65;}opened++;did=1;step(45);break;}}
        if(!did){stuck++;if(++plans_>5){const f=W.phys.ray({x:P.p.x,y:P.p.y+.3,z:P.p.z},{x:-Math.sin(P.yaw),y:0,z:-Math.cos(P.yaw)},1,null);out.push('STUCK near '+name+' '+B.local(P.p).map(v=>v.toFixed(2))+' heading '+(P.yaw-B.yaw).toFixed(2)+' to '+B.local(path[k]).map(v=>v.toFixed(2))+' touching: '+touching(P.p).join(' ; ')+' '+ccHits()+' ahead '+(f?f.t.toFixed(2)+' '+(f.e?.t||''):'-')+' gr '+P.gr);return 0;}
          path=plan(0)||plan(1);k=0;if(!path){out.push('shut in by a door near '+name+' at '+B.local(P.p).map(v=>v.toFixed(1)));return 0;}re++;}}
      if(n%400===0)await sleep(0);}
    input({my:0});if(n>=4200)out.push('TIMEOUT '+name);return n<4200;};
  let ok=0;const home={...q[0]};for(let i=0;i<rooms.length;i++)if(R[i]){if(await walk(R[i],rooms[i].n))ok++;else GAME.teleport(R[i].x,R[i].z,0,R[i].y+.03);}
  if(R.some(Boolean))await walk(home,'the way out');const st={};for(const e of W.log)if(e[0]==='step')st[e[1]]=(st[e[1]]||0)+1;W.log.length=0;tot++;if(out.length)bad++;
  await say(pl.padEnd(14)+' rooms '+ok+'/'+rooms.length+' doors '+opened+' detours '+re+' '+dist.toFixed(0)+' m '+JSON.stringify(st)+' '+((performance.now()-t0)/1000).toFixed(0)+'s'+(out.length?'\n    '+out.join('\n    '):''));
 }catch(e){input({my:0});await say(pl+' EXC '+e.stack.slice(0,300));}}
return tot+' plans, '+bad+' with something to look at';
