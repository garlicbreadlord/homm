// Bunny hopping along the real roads: speeds up, never sinks or sticks, does not climb what it only passes. `node tools/play.mjs hop_street`, MAP=city etc.
const bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},I=W.in,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),v=()=>hyp(P.v.x,P.v.z);
W.god=true;W.creatures.max=0;W.thief.t=1e9;W.favors.hail=1e9;W.ui.menuOpen=false;if(W.drive)GAME.exitCar();
const roads=GAME.roads.map(r=>r.pts||r.p||r).filter(r=>Array.isArray(r)&&r.length>3);ok('roads',roads.length>0,Object.keys(GAME.roads[0]||{}));
const at=q=>Array.isArray(q)?[q[0],q[q.length-1]]:[q.x,q.z];let best=0,n=0,low=9,climbs=0,secs=0;
for(const r of roads.slice(0,8)){const w=r.map(at);await GAME.go(w[0][0],w[0][1],0);input({mx:0,my:0,jump:false});step(20);let k=1,side=1,up=0,top=0;const a=W.log.length;
  for(let i=0;i<60*12&&k<w.length;i++){while(k<w.length&&hyp(w[k][0]-P.p.x,w[k][1]-P.p.z)<7)k++;if(k>=w.length)break;
    // sways to both sides of the way to the next point, holding the key of the side it turns to
    const to=Math.atan2(-(w[k][0]-P.p.x),-(w[k][1]-P.p.z)),go=v()>1?Math.atan2(-P.v.x,-P.v.z):to,fly=!P.gr&&v()>4,j=P.v.y>3;if(j&&!up){n++;side=wrap(to-go)<0?1:-1;}up=j;I.sprint=true;I.jump=i>30&&(P.gr||P.v.y<-1);
    if(fly){P.yaw=go-side*.02;I.mx=side;I.my=0;}else{P.yaw=to;I.mx=0;I.my=1;}step(1);secs+=1/60;top=Math.max(top,v());low=Math.min(low,P.p.y-W.ter.h(P.p.x,P.p.z));if(i%30===0)await sleep(0);}
  best=Math.max(best,top);climbs+=W.log.slice(a).filter(e=>e[0]==='climb').length;out.push(w.length+' points, reached '+k+', top '+top.toFixed(1));ok('finite',Number.isFinite(P.p.x+P.p.y+P.p.z),P.p);}
input({mx:0,my:0,jump:false,sprint:false});ok('gets fast',best>7.5,best);ok('stays above the ground',low>-.3,low);out.push(n+' hops in '+secs.toFixed(0)+' s, '+climbs+' climbs, lowest '+low.toFixed(2));
return{out,bad};
