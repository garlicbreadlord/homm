// A tank flattens a car: the car burns and blows up, and no fire or sound of it is ever nowhere.
const s=W.town.spawn,bad=[];await GAME.go(s.x,s.z,s.yaw);const at=(d)=>[s.x-Math.sin(s.yaw)*d,s.z-Math.cos(s.yaw)*d],a=at(9),b=at(16);
const t=GAME.addCar('tank',null,a[0],a[1],s.yaw),c=GAME.addCar('sedan',null,b[0],b[1],s.yaw+1.57);step(60);W.army.crush(c,t,c.pos.clone().set(0,0,-1),6);SND.length=0;let fires=0;
for(let i=0;i<60;i++){step(10);for(const f of c.fires||[])if(f){fires++;for(const p of[f.at,f.p])if(p&&!isFinite(p.x+p.y+p.z))bad.push('fire nowhere');}}
if(!fires)bad.push('no fire');if(!c.burnt)bad.push('did not blow up');for(const q of SND)if(q.p&&!isFinite(q.p[0]+q.p[1]+q.p[2]))bad.push(q.n);
return{bad:[...new Set(bad)],fires,flat:c.flat};
