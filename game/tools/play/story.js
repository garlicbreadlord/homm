// Plays the whole story: goes to every mark, talks, reads, fights and walks through the arches. Lists what each step looked like.
const S=W.story,u=W.ui,bad=[],out=[],slots0=u.slots.map(i=>i?.id).join();if(!S)return'no story';
const wait=async(f,n=900)=>{for(let i=0;i<n&&!f();i++){step(1);if(i%20===0)await sleep(2);}return f();};
const say=()=>{let n=0;while((S.lines||S.reading)&&n++<40){S.t0=0;S.next();}return n;};
u.start('story',0);await sleep(200);await wait(()=>S.steps);
// a fall in the first chapter must bring the step back
{const i=S.i;W.hurt(5);await sleep(30);step(3);if(S.i!==i||P.hp<.9)bad.push('fall');}
for(let k=0;k<60&&S.on&&!S.save.done;k++){await wait(()=>S.step);const s=S.step,c=S.ch,i=S.i;if(!s){bad.push('no step');break;}const t=typeof s.do==='function'?s.do():s.do;out.push(`${c+1}.${i+1} ${t} [${S.things.map(q=>q.kind)}|${Object.keys(S.folk)}|${W.time}|${W.realm.on?'realm':'day'}]`);const moved=()=>S.step!==s||S.ch!==c||!S.on||S.save.done;
  if(s.mark){GAME.teleport(s.mark[0]+.6,s.mark[1]+.6);W.stream.solid([{x:P.p.x,y:P.p.y+1,z:P.p.z,r:6}],1e6);}
  for(let n=0;n<700&&!moved();n++){step(3);if(n%5===0)await sleep(2);say();if(moved())break;
    const q=S.things.find(q=>q.act&&!q.used);if(q&&n>3){q.used=1;q.act(q);}
    for(const q of S.things)if(q.hp>0&&n>40)S.hurtStone(q,40,q.g.position);
    if(s.talk&&n>5){if(!S.folk[s.talk[0]]){bad.push('nobody at '+t);break;}S.meet(s.talk[0]);}
    if(n>20)for(const f of S.foes)if(!f.dead)f.hurt(200,f.pos.clone(),f.pos.clone().set(0,0,1),{kind:'blast'});
    P.hp=1;if(/arch/.test(t)&&s.mark&&!s.near&&W.realm.cool<0&&!W.realm.tr)GAME.teleport(s.mark[0],s.mark[1]);}
  if(!moved()){bad.push('stuck '+t+' '+JSON.stringify({foes:S.foes.map(f=>[f.kind,f.hp,f.dead]),realm:W.realm.on,cool:W.realm.cool}));break;}say();}
if(!S.save.done)bad.push('not finished');u.toTitle?.();step?.(1);if(S.on)bad.push('still on');if(u.slots.map(i=>i?.id).join()!==slots0)bad.push('slots '+u.slots.map(i=>i?.id));if(W.creatures.list.length||W.lights.some(l=>l.gone)||W.realm.on)bad.push('left behind');
return{bad,out};
