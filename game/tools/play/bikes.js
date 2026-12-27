// Bicycles: one that stands about is offered, ridden, steered, stopped, ridden into a wall and left; people on the rounds go along without standing still
const K=W.bikes,I=W.in,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},wr=a=>Math.atan2(Math.sin(a),Math.cos(a));
W.ui.playing=true;W.ui.menuOpen=false;W.ui.touch=false;W.ui.seen={guide:9,rift:1,start:1};
const run=async(n,f)=>{for(let i=0;i<n;i++){step(1);if(f?.(i)===true)return i;if(i%10===0)await sleep(0);}return n;},free=()=>{I.mx=I.my=0;I.sprint=I.jump=false;},uses=()=>{const l=[];K.uses((p,t,a)=>l.push([t,a,p]));return l;};
const T={roads:GAME.roads,lots:lots()},B0=W.stream.props.filter(p=>p.p?.src?.k==='bike').map(p=>({p:[p.x,p.y,p.z]}));out.push(B0.length+' stand about');
const near=async p=>{GAME.teleport(p.p[0]+.9,p.p[2]+.9,0);await run(90);await sleep(300);await run(30);return uses();};
if(W.people)W.people.max=0;let got=null;for(const p of B0.slice(0,60)){const u=await near(p);if(u.length){got=u[0];break;}}ok('one is offered',got);if(!got)return{out,bad};
const y0=P.p.y;got[1]();ok('on',K.on);await run(40);ok('height',Math.abs(P.p.y-y0)<.6,[P.p.y,y0]);
// a straight street with nothing on it
const main=T.roads.find(r=>r.id==='av3_1')||T.roads[0],a=main.pts[2],z=main.pts[8];const set=(x,zz,yaw)=>{const r=K.on;r.x=r.px=x;r.z=r.pz=zz;r.yaw=r.pyaw=yaw;r.v=0;r.y=r.py=W.people.floor(x,zz);r.up=1;P.p.set(x,r.y,zz);P.pp.copy(P.p);P.yaw=yaw;};const yaw=Math.atan2(a[0]-z[0],a[1]-z[1]);
W.fleet.recs.filter(r=>r.auto||r.man).forEach(r=>{});set(a[0]+1,a[1],yaw);await run(30);let r=K.on;I.my=1;await run(240);out.push('cruises at '+r.v.toFixed(1));ok('rolls',r.v>4.3&&r.v<6.5,r.v);const y1=r.yaw;I.mx=1;await run(30);ok('turns right',wr(r.yaw-y1)<-.2,wr(r.yaw-y1));ok('leans',Math.abs(r.lean)>.05,r.lean);free();
const v0=r.v;I.my=-1;const n=await run(200,()=>r.v<=.05);out.push('stops in '+n+' steps from '+v0.toFixed(1));ok('stops',n<70,n);free();
set(a[0]+1,a[1],yaw);I.my=1;I.sprint=1;await run(300);out.push('fast '+r.v.toFixed(1));ok('fast',K.on&&r.v>7.5,r.v);I.jump=1;await run(3);I.jump=0;let top=0;await run(80,()=>{top=Math.max(top,r.y-W.people.floor(r.x,r.z));});ok('hops',top>.3,top);free();
K.off();ok('waits until it is slow',K.on);await run(200,()=>!K.on);ok('off',!K.on);await run(40);ok('stands again',uses().some(u=>u[0]==='Ride the bicycle'),uses().length);const u=uses()[0];if(u){u[1]();ok('on again',K.on);await run(20);}
// into a house front
if(K.on){const L=T.lots.find(l=>/^(lf|bs|md)/.test(l.plan));if(L){const s=Math.sin(L.yaw),c=Math.cos(L.yaw),d=L.l.e.z1+9,x=L.x+s*d+c*3,zz=L.z+c*d-s*3;GAME.teleport(x,zz,0);await run(60);const w=uses();K.on||w[0]?.[1]();if(!K.on)K.sit({x,y:W.people.floor(x,zz),z:zz,yaw:L.yaw,look:['#8a2a24',false]});set(x,zz,L.yaw);P.hp=1;I.my=1;I.sprint=1;await run(300);const q=K.on||P.p,f=(P.p.x-L.x)*s+(P.p.z-L.z)*c;ok('a wall stops it',f>L.l.e.z1-1.5,[f,L.l.e.z1]);out.push('at the wall hp '+P.hp.toFixed(2)+(K.on?'':', thrown off'));free();K.on&&(K.on.v=0,K.off());}}
// the others
W.people.max=24;W.people.on=true;out.push(K.rounds.length+' rounds, '+K.rounds.map(w=>w.length).join(' '));for(const w of K.rounds)for(let i=0;i<w.length;i++){const p=w[i],q=w[(i+1)%w.length];if(Math.hypot(p[0]-q[0],p[1]-q[1])>3.2)bad.push('gap in a round '+JSON.stringify([p,q]));}
for(const[x,zz]of[[-85,20],[25,40],[135,-60]]){GAME.teleport(x,zz,0);let most=0,held=0,k=0,go=0;await run(60*25,()=>{most=Math.max(most,K.list.length);for(const o of K.list){k++;if(o.v<.3)held++;go+=o.v;const b=W.people.floor(o.x,o.z);if(Math.abs(o.y-b)>.5)bad.push('floats');}});out.push([x,zz,'riders '+most,'standing '+(k?Math.round(held/k*100):0)+'%','mean '+(k?go/k:0).toFixed(1)].join(' '));ok('riders',most>0,[x,zz]);ok('they get along',k&&held/k<.45,[x,zz,held/k]);}
return{out,bad:[...new Set(bad)].slice(0,12)};
