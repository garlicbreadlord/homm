// How the cars steer, on a wide flat slab over the town: full lock at several speeds, a tap, letting go, a lane change, the handbrake.
// yr: turning, degrees a second. t90: seconds until it turns that fast. slip: how far the car points away from where it goes. stop: seconds until it runs
// straight again after the key is up, over: how far it swings back the other way. tap: degrees for a tap of a tenth of a second. `ARG='{"kinds":["sedan"]}'`
const R=GAME.RAPIER,X0=2600,Y0=300,out={},bad=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x));},D=180/Math.PI,dt=1/60;
const slab=W.phys.w.createCollider(R.ColliderDesc.cuboid(900,1,900).setTranslation(X0,Y0-1,0).setFriction(1).setCollisionGroups(((1<<16)|0xffff)>>>0));W.phys.map.set(slab.handle,{t:'ground'});
let v=null;const yaw=()=>{const f={x:-2*(v.q.x*v.q.z+v.q.w*v.q.y),z:-(1-2*(v.q.x*v.q.x+v.q.y*v.q.y))};return Math.atan2(-f.x,-f.z);},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),up=()=>1-2*(v.q.x*v.q.x+v.q.z*v.q.z);
const slip=()=>{const l=v.body3.linvel(),s=hyp(l.x,l.z);return s<1?0:Math.abs(wrap(Math.atan2(-l.x,-l.z)-yaw()))*D;},speed=()=>{const l=v.body3.linvel();return hyp(l.x,l.z);};
const put=sp=>{input({mx:0,my:0,handbrake:0});const z0=sp>1?300:0;v.pos.set(X0,Y0+.15,z0);v.pp.copy(v.pos);P.p.set(X0,Y0+1,z0);W.cam.position.set(X0,Y0+3,z0+6);v.body3.setTranslation({x:X0,y:Y0+.15,z:sp>1?300:0},true);v.body3.setRotation({x:0,y:0,z:0,w:1},true);v.body3.setAngvel({x:0,y:0,z:0},true);v.body3.setLinvel({x:0,y:0,z:-sp},true);v.steer=0;v.hv=sp;v.lv={x:0,y:0,z:-sp};v.hp=300;step(20);v.body3.setLinvel({x:0,y:v.body3.linvel().y,z:-sp},true);step(1);};
// n steps with the keys down; the turning speed in degrees a second at every step
const run=(n,k)=>{const o=[];for(let i=0;i<n;i++){input(typeof k==='function'?k(i):k);const a=yaw();step(1);o.push({w:wrap(yaw()-a)/dt*D,s:slip(),v:speed(),u:up(),y:yaw()*D,x:v.pos.x-X0});}return o;};
W.god=true;if(W.drive)GAME.exitCar();if(ARG.rain!=null)Object.defineProperty(W,'rain',{get:()=>ARG.rain,set(){},configurable:true});if(ARG.snow!=null)Object.defineProperty(W,'snow',{get:()=>ARG.snow,set(){},configurable:true});
for(const k of ARG.kinds||['sedan','wagon','pickup','van','sport','p964','countach','police','hatchback','offroader','boxtruck','bus','plow','tractor','jeep','cargo','snowmobile']){v=GAME.addCar(k,null,W.town.spawn.x,W.town.spawn.z,0);step(2);GAME.enterCar(v);step(4);const o=out[k]={},top=GAME.topOf?.(v);
  for(const sp of ARG.speeds||[6,14,25]){if(/tractor|bus|plow|boxtruck|cargo/.test(k)&&sp>14)continue;if(k==='tractor'&&sp>8)continue;
    put(sp);const a=run(120,{mx:1,my:.35}),w=a.slice(70).reduce((s,q)=>s-q.w,0)/50,t90=a.findIndex(q=>-q.w>w*.9)/60,b=run(90,{mx:0,my:.35}),st=b.findIndex(q=>Math.abs(q.w)<Math.max(2,w*.1))/60,over=Math.max(0,...b.map(q=>q.w));
    put(sp);const c=run(60,i=>({mx:i<6?1:0,my:.35})),tap=-c.at(-1).y;
    const L=o[sp]={yr:w,g:w/D*a[95].v/9.81,t90,slip:Math.max(...a.map(q=>q.s)),v:a.at(-1).v,stop:st,over,tap,up:Math.min(...a.map(q=>q.u))};for(const q in L)L[q]=+L[q].toFixed(2);
    ok(k+' stays on its wheels at '+sp,L.up>.8,L.up);ok(k+' does not spin at '+sp,L.slip<35,L.slip);ok(k+' straightens at '+sp,L.stop>=0&&L.stop<.75&&L.over<w*.45+3,[L.stop,L.over]);}
  put(12);{const a=run(100,i=>({mx:1,my:.3,handbrake:i<45?1:0}));o.hand={turn:+(-a.at(-1).y).toFixed(0),raw:+Math.max(...a.map(q=>q.s)).toFixed(0)};}
  // weaving at speed: right, left, right, then hands off
  if(!/tractor|bus|plow|boxtruck|cargo/.test(k)){put(25);const a=run(210,i=>({mx:i<30?1:i<60?-1:i<90?1:0,my:.4}));o.weave={slip:+Math.max(...a.map(q=>q.s)).toFixed(1),end:+Math.abs(a.at(-1).w).toFixed(1),up:+Math.min(...a.map(q=>q.u)).toFixed(2)};ok(k+' weaves',o.weave.slip<35&&o.weave.end<3&&o.weave.up>.8,o.weave);}
  {const s=W.town.spawn,u=v;GAME.exitCar();W.fleet.remove(u);GAME.teleport(s.x,s.z,s.yaw);}step(2);}
W.phys.w.removeCollider(slab,true);W.phys.map.delete(slab.handle);
return JSON.stringify({bad})+'\n'+Object.entries(out).map(([k,o])=>k+'\n'+Object.entries(o).map(([s,q])=>'   '+s+' '+JSON.stringify(q).replace(/"/g,'')).join('\n')).join('\n');
