// a plain robot player: runs from thing to thing, shoots at whom it can see, keeps inside the ring
const Y=W.royale,out=[];W.ui.playing=true;
for(let k=0;k<1;k++){Y.enter();if(!k)out.push('joined '+Y.nav.length+' of '+W.people.nav.N.filter(n=>!n.off).length);const curve=[],ev=[],log0=W.log.length;let lost=0,n=0,cd=0,hp=1,meet=0,last=0,tgt=null,fights=0,quiet=0,maxq=0,qa=0,lone=0,inn=0,hun=0,late=0,kk=0;
 while(!Y.over&&n<60*460){step(1);n++;{const h=P.hp+Y.vest/100;if(h<hp-.001)lost+=hp-h;hp=h;}if(n%15===0)await sleep(0);if(n%3600===0)curve.push(Y.alive);if(Y.phase==='air')continue;const pos=P.p;
  const gun=W.ui.slots.map(s=>s?.id).filter(i=>i&&W.am[i]).sort((a,b)=>({pistol:1,revolver:1,smg:2,shotgun:2,double:2,magnum:3,rifle:4,lever:4,assault:6,lmg:7,sniper:7}[b]||0)-({pistol:1,revolver:1,smg:2,shotgun:2,double:2,magnum:3,rifle:4,lever:4,assault:6,lmg:7,sniper:7}[a]||0))[0];
  const near=Y.all.filter(f=>!f.dead&&f.q&&!f.q.rag).map(f=>[Math.hypot(f.q.x-pos.x,f.q.z-pos.z),f]).sort((a,b)=>a[0]-b[0]),see=near.find(([d,f])=>d<60&&Y.clear(f));
  if(Y.alive>6)kk=Y.kills;late=Y.kills-kk;if(near.length)meet++;if(see){quiet=0;fights++;}else{quiet++;if(quiet>maxq){maxq=quiet;qa=Math.round(Y.t);}if(quiet>1200){lone++;if(W.inB)inn++;hun+=Y.all.filter(f=>!f.dead&&f.hunt>Y.t).length;}}
  if(see&&gun&&(cd-=1/60)<=0){const[d,f]=see;cd=.35;if(Math.random()<.55*Math.exp(-d/50))f.q.hurt(30,f.q.pos.clone().setY(f.q.y+1.2),new f.q.pos.constructor(0,0,-1),undefined,{kind:gun,dist:d});else Y.wake(f);}
  if(n%30===0){const Z=Y.next,out_=Math.hypot(pos.x-Z.x,pos.z-Z.z)>Z.r*.8;const l=!out_&&Y.loot.filter(l=>!l.no&&(Y.api.GUNS[l.id]?!W.ui.slots.some(s=>s?.id===l.id):l.id==='vest'?Y.vest<60:l.id==='bandage')).sort((a,b)=>Math.hypot(a.x-pos.x,a.z-pos.z)-Math.hypot(b.x-pos.x,b.z-pos.z))[0];tgt=out_?Z:l;
   if(l&&Math.hypot(l.x-pos.x,l.z-pos.z)<2.5){if(!l.g)Y.show(l);Y.take(l);l.no=1;}}
  if(tgt&&n%6===0){const dx=tgt.x-pos.x,dz=tgt.z-pos.z,d=Math.hypot(dx,dz)||1,v=Math.min(d,.5);const x=pos.x+dx/d*v,z=pos.z+dz/d*v;GAME.teleport(x,z,0,Math.max(W.ter.h(x,z),W.people.floor(x,z)));P.sp=5;}
 }
 out.push('left at 60 120 180 240 300 360 s: '+curve.join(' '));out.push('place '+Y.place+' at '+Math.round(Y.t)+' s, beat '+Y.kills+', guns '+W.ui.slots.map(s=>s?.id).filter(Boolean).slice(1).join('+')+', lost '+lost.toFixed(1)+' health, by '+(Y.hurtBy?.gun||'dust')+', somebody near '+Math.round(meet/n*100)+'%, in sight '+Math.round(fights/n*100)+'%, longest quiet '+Math.round(maxq/60)+' s until '+qa+'; of the quiet '+Math.round(inn/(lone||1)*100)+'% indoors, looking for me '+(hun/(lone||1)).toFixed(1)+', beat '+late+' of the last six');Y.leave();step(5);}
return{out,bad:[]};
