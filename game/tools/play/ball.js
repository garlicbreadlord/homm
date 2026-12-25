// The basketball: it lies at the hoop, can be picked up, is dribbled, goes in when thrown at the ring and misses when thrown past it.
const bad=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async n=>{for(let i=0;i<n;i++){step(1);if(i%10===0)await sleep(1);}};
W.ui.playing=true;W.ui.seen={guide:9,rift:1};W.god=true;W.creatures?.set?.(false);const B=W.ball,P=W.player,out=[];ok('hoops',B.hoops.length>8,B.hoops.length);
const shots=async(h,D,off,pit)=>{const s=(h.x-h.px)/.94,c=(h.z-h.pz)/.94,x=h.x+s*D,z=h.z+c*D;GAME.teleport(x,z,Math.atan2(x-h.x,z-h.z)+off);await run(20);B.take();await run(10);P.yaw=Math.atan2(P.p.x-h.x,P.p.z-h.z)+off;const o=W.cam.getWorldPosition(new W.cam.position.constructor());P.pitch=Math.atan2(h.y-o.y,Math.hypot(h.x-o.x,h.z-o.z))+pit;await run(4);const n=W.log.filter(l=>l[0]==='ball'&&l[1]==='score').length;W.trig=1;await run(2);ok('thrown',!B.held);await run(170);return W.log.filter(l=>l[0]==='ball'&&l[1]==='score').length>n;};
const H=B.hoops.find(h=>h.px>50&&h.px<60&&h.pz>290)||B.hoops[0];GAME.teleport(H.bx,H.bz+1,0);await GAME.settleWorld();await run(90);ok('a ball waits',!!B.b);if(B.b){const p=B.b.translation();ok('on the ground',Math.abs(p.y-W.ter.h(p.x,p.z)-.12)<.08,[p.y,W.ter.h(p.x,p.z)]);}
let n=0;for(const D of[2,3,4.2,5.5,7,8.5]){const r=await shots(H,D,0,0);out.push([D,r]);n+=r?1:0;}ok('looking at the ring scores',n>=5,out);const row=B.row;ok('counts',row>=1,row);
for(const[o,p]of[[.09,0],[0,.3],[0,-.3]]){const r=await shots(H,4.2,o,p);out.push(['off',o,p,r]);ok('a bad throw misses',!r,[o,p]);}
B.take();await run(5);W.in.f=1;P.v.z=0;await run(5);B.drop();await run(60);ok('put down',!!B.b&&!B.held);GAME.teleport(-190,-128,0);await GAME.settleWorld();await run(60);
return{bad,out,hoops:B.hoops.length};
