// creatures come apart: every kind loses limbs, walks on, dies, and leaves nothing behind when it is taken away
const C=W.creatures,out={bad:[]},nap=()=>sleep(1);GAME.teleport(0,8,0);step(5);await C.preload();C.max=0;W.god=true;const y=P.yaw;let n=0;
  for(const k of C.KINDS?Object.keys(C.KINDS):[]){C.clear();const c=C.spawn(k,P.p.x-Math.sin(y)*7,P.p.z-Math.cos(y)*7,{one:1,y:k==='leviathan'?P.p.y:undefined});for(let i=0;i<400&&!c.L;i++)await nap();if(!c.L){out.bad.push(k+' has no body');continue;}
    step(10);const D={x:-Math.sin(y),y:.1,z:-Math.cos(y)},hit=(m,d,kind)=>{const L=c.caps.filter(q=>C.sever.can(c,q.bone)&&q.bone!=='head');if(!L.length)return;const q=L[m%L.length];c.ent(c.caps.indexOf(q)).hurt(d,q.A.clone(),D,0,{kind});};
    hit(1,c.K.hp*.4,'axe');step(60);const alive=C.sever.list.length;hit(3,c.K.hp*.3,'axe');step(60);c.hurt(9999,c.pos.clone(),D,{kind:'blast'});step(120);const all=C.sever.list.length;for(const e of C.sever.list)if(!Number.isFinite(e.p1.x)||e.p1.y<P.p.y-25)out.bad.push(k+' part fell away');
    out[k]=[alive,all,[...(c.cut||[])].join(' ')];n+=all;if(C.err){out.bad.push(k+': '+C.err.stack);C.err=null;}C.remove(c);if(C.sever.list.length)out.bad.push(k+' left parts');}
  // the dead get up once, unless the head is off
  for(const off of[0,1]){const c=C.spawn('zombie',P.p.x-Math.sin(y)*6,P.p.z-Math.cos(y)*6,{one:1,still:1});for(let i=0;i<400&&!c.L;i++)await nap();step(5);const i=c.caps.findIndex(q=>q.bone===(off?'head':'chest'));c.ent(i).hurt(300,c.caps[i].A.clone(),{x:0,y:0,z:-1},0,{kind:'rifle'});step(420);if(off?!c.dead&&!c.gone:c.dead)out.bad.push(off?'rose without a head':'did not rise');C.remove(c);}
  if(!n)out.bad.push('nothing came apart');return out;
