// The cars of the trains and the player walking in one that moves (src/railcar.js)
{const {Track,Train}=W.railLib,out=[],Y=W.ter.h(P.p.x,P.p.z)+2,pts=[];for(let i=0;i<360;i++){const a=i/360*2*Math.PI;pts.push([P.p.x+90*Math.cos(a),Y,P.p.z+90*Math.sin(a)]);}
  const T=new Track(pts);if(Math.abs(T.len-2*Math.PI*90)>1)out.push('length '+T.len);const t=new Train(W,W.scene,T,[{k:'loco'},{k:'coach'},{k:'coach'},{k:'metro'},{k:'boxcar'},{k:'tanker'}],{s:200});
  const run=n=>{for(let i=0;i<n;i++){t.s+=t.v/60;t.step(1/60);W.aboard.step(1/60);W.phys.w.step();}t.draw(1);};t.v=12;run(30);
  const c=t.cars[1],w=t.world(1,{x:0,y:0,z:0}),d=Math.hypot(w.x-pts[0][0]+90,w.z-pts[0][2]);if(Math.abs(d-90)>1.2)out.push('off the track by '+(d-90).toFixed(2));
  W.aboard.board(t,1,0,0);P.yaw=c.yaw;W.in.my=1;run(120);W.in.my=0;const o=W.aboard.on;if(!o||o.z>-3)out.push('did not walk forward: '+o?.z);if(Math.abs(o.x)>.3)out.push('through the seats');const l=t.local(o.i,P.p);if(Math.hypot(l.x-o.x,l.z-o.z)>.02)out.push('left behind');if(!t.cars.some(c=>c.b))out.push('no bodies');
  W.in.my=1;run(600);W.in.my=0;if(W.aboard.on.i!==1||W.aboard.on.z<-10.7)out.push('walked out in front');P.yaw+=Math.PI;W.in.my=1;run(900);W.in.my=0;if(W.aboard.on.i!==2)out.push('did not get to the next coach: '+W.aboard.on.i+' '+W.aboard.on.z);
  W.aboard.leave();t.dispose();return out.length?'WRONG '+out.join('; '):'fine';}
