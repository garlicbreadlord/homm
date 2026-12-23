// People in the street: minutes of walking checked for stuck, walls, roads and NaN; then shots, cars, a blast and falling.
const M=W.people,out={};const s=W.town.spawn;
const spots=ARG.at?[ARG.at]:[[0,8],[-120,0],[150,-10],[-300,-150],[280,-250],[60,260]];const bad=(k,q)=>{(out[k]||(out[k]=[])).length<6&&out[k].push([q.state,q.x.toFixed(1),q.z.toFixed(1),q.stuck,q.v.toFixed(1)].join('/'));out['n_'+k]=(out['n_'+k]||0)+1;};
out.nav={nodes:M.nav.N.filter(n=>!n.off).length,off:M.nav.N.filter(n=>n.off).length,cross:M.nav.N.reduce((a,n)=>a+n.adj.filter(e=>e.cross).length,0)/2,doors:M.nav.N.filter(n=>n.door!=null).length};
const SEC=ARG.sec||60;let samples=0,cpu=0,cn=0;out.seen={};const still=new Map();
for(const[x,z]of spots){GAME.teleport(x,z,0);M.clear();M.goal=null;M.first=null;step(30);let maxn=0;for(let i=0;i<SEC*2;i++){step(30);maxn=Math.max(maxn,M.list.length);
    for(const q of M.list){samples++;out.seen[q.state]=(out.seen[q.state]||0)+1;if(!Number.isFinite(q.x+q.y+q.z+q.yaw+q.v+q.pose.P[2].y+q.pose.R[5].w))bad('nan',q);const g=GAMEQ.lotAt(q.x,q.z,.05);if(g)bad('wall',q);const e=GAMEQ.roadE(q.x,q.z);if(e<-.3&&!q.cross&&q.state!=='run'&&!(q.dodge>0))bad('road',q);if(M.hitOb(q.x,q.z,.02)&&q.state!=='sit'&&q.state!=='toSeat')bad('post',q);
      const h=still.get(q)||{x:q.x,z:q.z,t:0};if((q.state==='walk'||q.state==='run')&&Math.hypot(q.x-h.x,q.z-h.z)<.5){h.t+=.5;if(h.t===12)bad('stuck',q);}else{h.x=q.x;h.z=q.z;h.t=0;}still.set(q,h);if(Math.abs(q.y-W.ter.h(q.x,q.z))>.6)bad('height',q);}}
  (out.count||(out.count=[])).push([x,z,'want '+M.want(),'max '+maxn,'now '+M.list.length].join(' '));}
out.samples=samples;out.cpu={step:+GAME.stats().cpu.people,draw:+GAME.stats().cpu.crowd};
// shoot
GAME.teleport(0,8,0);M.clear();M.max=0;step(20);const P0=P.p,at=(d,o=0)=>[P.p.x-Math.sin(P.yaw)*d+Math.cos(P.yaw)*o,P.p.z-Math.cos(P.yaw)*d-Math.sin(P.yaw)*o];
const mk=(d,o,k={})=>{const[x,z]=at(d,o);return M.spawn(x,z,{still:1,yaw:P.yaw+Math.PI,...k});};P.pitch=0;let a=mk(5);step(30);GAME.select('pistol');step(5);const aim=(q,y=1.2)=>{const c=W.cam.position,dx=q.x-c.x,dz=q.z-c.z;P.yaw=Math.atan2(-dx,-dz);P.pitch=Math.atan2(q.y+y*q.s-c.y,Math.hypot(dx,dz));step(2);};
aim(a);GAME.fire();step(3);out.pistol={hp:a.hp,state:a.state,flinch:+a.pose.fx.toFixed(2)};for(let i=0;i<4&&!a.rag;i++){aim(a);GAME.fire();step(20);}out.shot={hp:a.hp,rag:!!a.rag};
let hist=[];for(let i=0;i<40;i++){step(15);if(i%6===0)hist.push(a.pose.P.map(p=>p.y-a.M.floor(p.x,p.z)).reduce((m,v)=>Math.max(m,v),0).toFixed(2));}out.fall={top:hist,settled:!a.rag?.b,t:a.rag?.t,low:Math.min(...a.pose.P.map(p=>p.y-a.M.floor(p.x,p.z))).toFixed(2)};
const joints=q=>Math.max(...q.pose.P.map((p,i)=>{const j=GAMEQ.PARENT[i];if(j<0)return 0;const A=GAMEQ.JOINT[i],B=GAMEQ.JOINT[j];return Math.abs(p.distanceTo(q.pose.P[j])-Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2])*q.s);}));out.jointGap=joints(a).toFixed(3);
// hammer, greet, blast, car
const b=mk(1.8,.2);step(20);GAME.select('hammer');step(5);aim(b);GAME.fire();step(40);out.hammer={hp:b.hp,rag:!!b.rag};
const c=mk(2,-1);step(20);aim(c);const u=GAME.findUse();u?.act();step(20);out.greet=[u?.label,c.state,c.pose.wave.toFixed(2),W.log.filter(l=>l[0]==='say').at(-1)];
const g=mk(9,0),g2=mk(20,2,{still:0});step(10);W.des.blast(g.pos.clone().add({x:1.5,y:.3,z:0}),4.8);step(60);out.blast={hp:g.hp,rag:!!g.rag,other:g2.state};
M.clear();const r=W.town;const car=GAME.addCar('sedan',null,P.p.x-20,P.p.z-3,-Math.PI/2);step(60);const v=W.cars.find(c=>c.kind==='sedan'&&Math.hypot(c.pos.x-P.p.x+20,c.pos.z-P.p.z+3)<3);if(v){GAME.enterCar(v);const f=new v.pos.constructor(0,0,-1).applyQuaternion(v.q),k=M.spawn(v.pos.x+f.x*22,v.pos.z+f.z*22,{still:1});k.mind=1;input({my:1});let hit=0;for(let i=0;i<360&&!hit;i++){step(1);if(k.rag)hit=v.fs;}input({my:0});out.car={hitAt:+hit,hp:k.hp,state:k.state,dodged:Math.hypot(k.x-v.pos.x,k.z-v.pos.z).toFixed(1)};
  const k2=M.spawn(v.pos.x+f.x*9,v.pos.z+f.z*9,{still:1});v.body3.setLinvel({x:f.x*12,y:0,z:f.z*12},true);M.step=M.step;const mm=M.mind;M.mind=()=>{};let h2=0;for(let i=0;i<120&&!h2;i++){step(1);if(k2.rag)h2=v.fs;}M.mind=mm;step(240);out.car2={hit:+h2,hp:k2.hp,gap:joints(k2).toFixed(3),rest:!k2.rag?.b};GAME.exitCar();}
const snd={};for(const s of SND)if(/voice|rustle|body_fall/.test(s.n))snd[s.n]=(snd[s.n]||0)+1;out.snd=snd;out.steps=SND.filter(s=>/^step/.test(s.n)&&s.p).length;out.bodies=GAME.stats().bodies;M.max=null;
return out;
