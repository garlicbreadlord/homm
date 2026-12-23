// Somebody is shot and falls: writes the poses on the way as a picture script for tools/figure.mjs (/tmp/fall.js)
const M=W.people,fs=await import('node:fs'),views=[];GAME.teleport(0,8,0);M.clear();M.max=0;step(20);
const say2=[];for(const[name,part,dy,dmg,n,v]of[['chest',1,.15,26,4,0],['leg',9,-.2,95,1,0],['rifle',1,.2,95,2,0],['walking',1,.15,95,2,1.4]]){const K=M.spawn(0,8,{still:!v,yaw:0,f:0,bits:32+512,tall:1,heavy:.1,hp:100}),fl=M.floor(0,8);step(30);const ps=[],rec=()=>ps.push({x:0,P:K.pose.P.map(p=>[p.x-K.x0,p.y-fl,p.z-K.z0]),R:K.pose.R.map(q=>[q.x,q.y,q.z,q.w])});K.x0=K.x;K.z0=K.z;if(v)K.v=K.pose.spd=v;
  for(let i=0;i<n;i++){if(i)step(12);K.hurt(dmg,K.pose.P[part].clone().add({x:0,y:dy,z:-.12}),new (K.pos.constructor)(.15,0,1).normalize(),part);}
  let t=0;for(const w of[4,10,18,28,42,70,200]){step(w-t);t=w;rec();}say2.push([name,K.hp,K.state,K.rag?.t?.toFixed(1)]);
  views.push([name,{cam:[5.6,1.5,1.2],at:[0,.75,.4],fov:58,people:ps.map((p,i)=>({x:0,z:0,k:i,look:{f:0,bits:32+512,tall:1,heavy:.1,skin:'#e8b596',hair:'#3f2a1c',top:'#5f7fa3',bottom:'#6b6250',pattern:0},pose:{P:p.P.map(q=>[q[0],q[1],q[2]-3.6+i*1.0]),R:p.R}}))}]);M.remove(K);step(10);}
fs.writeFileSync('/tmp/fall.js',JSON.stringify(views));return say2;
