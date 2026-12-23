// node tools/bench.mjs [drive|town|fly|walk|visit ...]  CPU cost per frame of game logic and streaming (nothing drawn except a few sample frames).
// drive: 33 m/s on the longest road, town: 25 m/s through the streets round the start, visit: walks into house after house. NODE=1 runs without a browser.
import{open}from'./shot.mjs';
import fs from'node:fs';
const only=process.argv.slice(2),g=await open({w:320,h:180,mobile:!!process.env.MOBILE});
// On a busy machine other programs show up as slow frames: start it with  chrt -r 10  to keep them out.
const run=kind=>g.p.evaluate(async kind=>{const drive=kind==='drive'||kind==='town',V=kind==='town'?25:33.3;
  const W=W_,rows=[],nap=ms=>new Promise(r=>setTimeout(r,ms)),R=W.town.spawn,H=GAME.SIZE/2;let car=null,tri=[],peak={slots:0,near:0,props:0,cars:0,colliders:0};
  let road=GAME.roads.filter(r=>r.pts.length>40).map(r=>r.pts).sort((a,b)=>b.length-a.length)[0];
  if(kind==='town'){let b=0;const L=W.stream.lots;for(const r of GAME.roads){const s=r.pts.reduce((a,p,i)=>a+(i%4?0:L.filter(l=>Math.hypot(l.x-p[0],l.z-p[1])<60).length),0);if(s>b){b=s;road=r.pts;}}}
  if(kind==='visit'){const L=W.stream.lots.filter(l=>/house|shop|store/.test(l.l.kind)).sort((a,b)=>Math.hypot(a.x-R.x,a.z-R.z)-Math.hypot(b.x-R.x,b.z-R.z)).slice(0,9);road=[];for(const l of L){const q=l.l.e.z1+7,f=[l.x+Math.sin(l.yaw)*q,l.z+Math.cos(l.yaw)*q];road.push(f,[l.x,l.z],[f[0]+.1,f[1]]);}}
  const at=s=>{let i=0;while(i<road.length-2){const l=Math.hypot(road[i+1][0]-road[i][0],road[i+1][1]-road[i][1]);if(s<l)break;s-=l;i++;}const a=road[i],b=road[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[a[0]+(b[0]-a[0])*s/l,a[1]+(b[1]-a[1])*s/l,Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]))];};
  let SP=0;const spin=()=>{let x=1;for(let i=0;i<SPN;i++)x=Math.sin(x+i);SP+=x;};let SPN=20000;{for(let i=0;i<40;i++)spin();const b=[];for(let i=0;i<60;i++){const t=performance.now();spin();b.push(performance.now()-t);}b.sort((a,b)=>a-b);SPN=SPN/Math.max(.05,b[10])|0;}
  let len=0;for(let i=1;i<road.length;i++)len+=Math.hypot(road[i][0]-road[i-1][0],road[i][1]-road[i-1][1]);
  const n=drive?Math.min(1900,(len-60)/V*60|0):kind==='visit'?Math.min(3000,(len-30)/4.5*60|0):kind==='fly'?1500:900,s0=at(20);await GAME.go(s0[0],s0[1],s0[2]);
  if(drive){car=GAME.addCar('sedan',null,s0[0],s0[1],s0[2]);GAME.enterCar(car);}
  for(let f=0;f<n;f++){const t=f/60,t0=performance.now();W.rec={};
    if(drive){const p=car.body3.translation(),q=at(20+t*V+6),dx=q[0]-p.x,dz=q[1]-p.z,l=Math.hypot(dx,dz)||1,v=car.body3.linvel(),y=Math.atan2(-dx,-dz);car.body3.setLinvel({x:dx/l*V,y:Math.min(v.y,2),z:dz/l*V},true);car.body3.setRotation({x:0,y:Math.sin(y/2),z:0,w:Math.cos(y/2)},true);car.body3.setAngvel({x:0,y:0,z:0},true);}
    else if(kind==='fly'){const u=f/n,P=W.player;P.p.set(-H*.92+u*H*1.84,60,Math.sin(u*9)*H*.8);P.pp.copy(P.p);P.v.set(0,0,0);P.yaw=-Math.PI/2+Math.sin(u*14)*.8;P.pitch=-.35;P.body.setTranslation({x:P.p.x,y:P.p.y,z:P.p.z},true);}
    else if(kind==='visit'){const q=at(t*4.5),P=W.player;P.p.x=q[0];P.p.z=q[1];P.p.y=Math.max(P.p.y,W.ter.h(q[0],q[1]));P.yaw=q[2];}
    else{const q=at(20+t*5),P=W.player;P.p.x=q[0]+5;P.p.z=q[1]+6;P.yaw=q[2]+Math.sin(t*1.4)*1.6;}
    const n0=performance.now();spin();const jit=performance.now()-n0,c0=performance.now();GAME.step(1/60,1,false);const rec=W.rec;W.rec=null;rec['(fixed 1 ms job)']=jit;rec.step=performance.now()-c0;
    if(f%150===149){GAME.render();const s=GAME.stats();tri.push([s.calls,s.tris]);}
    if(f%20===0){const s=GAME.stats();peak.slots=Math.max(peak.slots,s.pieces.slots);for(const k of['near','props','cars','colliders'])peak[k]=Math.max(peak[k],s[k]);}
    W.rec=rec;const left=16.6-(performance.now()-t0);await nap(Math.max(1,left));rec.all=rec.step+(rec.msg||0);rows.push(rec);W.rec=null;}
  if(car)GAME.exitCar();
  if(globalThis.ROWS)ROWS[kind]=rows;
  const ks=[...new Set(rows.flatMap(r=>Object.keys(r)))],o={};for(const k of ks){const v=rows.map(r=>r[k]||0).sort((a,b)=>a-b);o[k]=[v.reduce((a,b)=>a+b)/v.length,v[v.length*.95|0],v[v.length*.99|0],v[v.length-1]].map(x=>+x.toFixed(2));}
  const worst=rows.map((r,i)=>[i,r]).sort((a,b)=>b[1].all-a[1].all).slice(0,5).map(([i,r])=>i+': '+Object.entries(r).filter(([,v])=>v>.4).map(([k,v])=>k+' '+v.toFixed(1)).join(' '));
  return{kind,frames:rows.length,'mean p95 p99 worst':o,peak,callsMax:Math.max(...tri.map(t=>t[0])),trisMax:Math.max(...tri.map(t=>t[1])),worst,mem:performance.memory&&Math.round(performance.memory.usedJSHeapSize/1e6)};},kind).catch(e=>String(e.stack||e).slice(0,1500));
globalThis.ROWS=process.env.ROWS&&process.env.NODE?{}:null;
for(const k of only.length?only:['drive','fly'])console.log(JSON.stringify(await run(k),null,0).replace(/("[a-z ]+":\[)/g,'\n  $1').replace(/,"(peak|worst|calls)/g,'\n "$1'));
if(globalThis.ROWS)fs.writeFileSync(process.env.ROWS,JSON.stringify(ROWS));
console.log([...new Set(g.log)].slice(0,12).join('\n'));await g.close();
