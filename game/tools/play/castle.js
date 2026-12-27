// The castle of Aldermoor (MAP=medieval): from the ward on foot, through every door and up every stair. Says how high one gets in each part, and that a walk
// all the way round on top of the walls is possible.
const bad=[],L=lots().filter(l=>/^cas_|barracks|stable_m/.test(l.plan)&&Math.hypot(l.x-40,l.z+190)<60),K=L.find(l=>l.plan==='cas_keep');W.ui.playing=true;P.hp=1;
await visit(K,0,16);GAME.teleport(40,-180,0);for(let i=0;i<200;i++){GAME.step(1/60,1,false);W.stream.work(12);if(i%20===0)await sleep(1);}
W.stream.solid([{x:40,y:P.p.y+1,z:-190,r:70}],1e6);W.phys.w.step();DOORS=0;const y0=P.p.y;await say('stands at '+y0.toFixed(2)+' '+touching(P.p));const c=flood({yaw:0,box:[38,9,36],local:q=>[q.x-40,q.y,q.z+190]},.16,1,900000);
const HIGH={cas_corner:14,cas_wall_n:7,cas_wall_s:7,cas_wall_e:7,cas_gate:10.5,cas_keep:13};
for(const l of L){const co=Math.cos(l.yaw),s=Math.sin(l.yaw),e=l.l.e,ys=c.filter(q=>{const a=q.x-l.x,b=q.z-l.z,X=a*co-b*s,Z=a*s+b*co;return X>e.x0+.6&&X<e.x1-.6&&Z>e.z0+.6&&Z<e.z1-.6}).map(q=>q.y-y0),hi=Math.max(-9,...ys);
 await say(`${l.plan.padEnd(11)} ${l.x.toFixed()},${l.z.toFixed()}  ${ys.length} places, up to ${hi.toFixed(1)} m`);if(hi<(HIGH[l.plan]??-1))bad.push(`${l.plan} at ${l.x.toFixed()},${l.z.toFixed()}: only ${hi.toFixed(1)} m up`);}
const top=c.filter(q=>Math.abs(q.y-y0-7.2)<.5&&(Math.abs(Math.abs(q.x-40)-31.65)<1||Math.abs(Math.abs(q.z+190)-26.65)<1)),ang=new Set(top.map(q=>Math.floor((Math.atan2(q.x-40,q.z+190)+Math.PI)/(Math.PI/18))));await say(`${c.length} places, walls walked in ${ang.size} of 36 directions`);if(ang.size<35)bad.push(`the walk on the walls has gaps: ${36-ang.size} of 36 directions missing`);
return{bad};
