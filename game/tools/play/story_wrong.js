// The story, played wrong on purpose: in every step the player does what the step does not expect (kills whoever talks, dies, dies in the
// middle of a talk, walks through an arch, blows the place up, wrecks the wagon, drives off, picks a chapter again), then goes on as asked.
// Every step must still be able to end, in the right world. ARG {"seed":1}
let sd=(ARG.seed||1)*7919+17;const R=()=>(sd=sd*16807%2147483647)/2147483647,pk=a=>a[R()*a.length|0],S=W.story,u=W.ui,o={bad:[],out:[]},V=P.p.constructor;Math.random=R;
let last='';const bad=x=>o.bad.push(x+' after '+last);console.error=(...a)=>bad('console '+a.map(x=>x?.stack||String(x)).join(' ').slice(0,400));process.on('unhandledRejection',e=>bad('rejected '+(e?.stack||e).toString().slice(0,400)));
const go=(x,z)=>{GAME.teleport(x,z);W.stream.solid([{x:P.p.x,y:P.p.y+1,z:P.p.z,r:6}],1e6);},run=async(n)=>{for(let i=0;i<n;i+=3){step(3);if(i%15===0)await sleep(2);}},wait=async(f,n=400)=>{for(let i=0;i<n&&!f();i++){step(2);await sleep(3);}return f();};
const say=()=>{let n=0;while((S.lines||S.reading)&&n++<40){S.t0=0;S.next();}},ripe=()=>S.on&&S.step&&S.steps;
const WRONG={
 none:()=>0,
 kill:async()=>{const f=Object.values(S.folk)[0];if(!f?.p||f.p.gone)return'nobody';go(f.p.pup.x+2,f.p.pup.z);await run(6);W.des.blast(new V(f.p.pup.x,f.p.pup.y+1,f.p.pup.z),3);P.hp=1;await run(330);return Object.keys(S.folk).join();},
 die:async()=>{W.hurt(5);await sleep(30);await run(20);},
 dieTalk:async()=>{const n=S.step.talk?.[0];if(!n||!S.folk[n])return'nobody';S.meet(n);await run(6);W.hurt(5);await sleep(30);await run(10);if(!S.on)bad('over');},
 arch:async()=>{const n=W.realm.nearest(P.p.x,P.p.z);if(!n)return'all shut';const was=W.realm.on;go(n.r.x,n.r.z);W.realm.cool=-1;if(!W.realm.tr)W.realm.toggle();await wait(()=>W.realm.on!==was&&!W.realm.tr,300);return n.r.name;},
 bang:async()=>{const m=S.step.mark;if(m)go(m[0]+7,m[1]+7);await run(6);if(m)for(let i=0;i<3;i++)W.des.blast(new V(m[0],W.ter.h(m[0],m[1])+1,m[1]),5,1.5);P.hp=1;await run(60);},
 wagon:async()=>{const v=S.car?.v;if(!v)return'none';W.des.blast(new V(v.pos.x,v.pos.y+.5,v.pos.z),6,4);P.hp=1;await run(200);go(P.p.x+120,P.p.z);await run(60);return String(!!v.wreck);},
 off:async()=>{go(P.p.x+(R()<.5?-300:300),P.p.z+200);await run(150);},
 again:async()=>{const c=S.ch;S.stop();if(W.lights.some(l=>l.gone)||W.realm.on)bad('left behind');await S.start(c);await wait(ripe);},
 title:async()=>{const c=S.ch;u.toTitle?.();await run(30);if(S.on)bad('still on');u.start('story',c);await sleep(200);await wait(ripe);},
 chapters:async()=>{const c=S.ch;S.chapter(Math.max(0,c-1));await sleep(5);await S.chapter(c);await wait(ripe);}};
u.playing=true;u.menuOpen=false;u.held=new Set();u.start('story',ARG.ch||0);await sleep(200);await wait(ripe);
const T0=performance.now();for(let k=0;k<170&&performance.now()-T0<(ARG.sec||400)*1e3&&S.on&&!S.save.done;k++){if(!await wait(ripe)){bad('no step');break;}const c=S.ch,i=S.i,s=S.step,t=typeof s.do==='function'?s.do():s.do;const mv=()=>S.ch!==c||S.i!==i||!S.on||S.save.done||!S.step;
 const w=[pk(Object.keys(WRONG)),pk(Object.keys(WRONG))];for(const q of w){if(mv())break;last=(c+1)+'.'+(i+1)+' '+w.join('+');try{const r=await WRONG[q]();o.out.push(last+': '+q+' '+(r??''));}catch(e){bad('error '+q+' '+e.stack.split('\n').slice(0,4).join(' | '));}}
 for(let n=0;n<900&&!mv();n++){try{step(3);}catch(e){bad('error '+e.stack.split('\n').slice(0,4).join(' | '));break;}if(n%5===0)await sleep(2);say();if(mv())break;const s=S.step;
  if(n%60===10&&s.mark&&!S.foes.some(f=>!f.dead)&&!(c===4&&i===2||c===2&&i===3))go(s.mark[0]+.6,s.mark[1]+.6);
  if(n===9&&(c===3||c===4&&i<2)&&!W.realm.on&&!W.realm.tr){bad('wrong world, still by day');break;}
  if(c===5&&i>0&&n===60&&W.realm.on){bad('wrong world, still on the other side');break;}
  if(c===4&&i===0&&n===8&&(!S.folk.Wren||!S.folk.Wren.follow))bad('Wren does not follow');
  const q=S.things.find(q=>q.act&&!q.used);if(q&&n>12){q.used=1;q.act(q);}for(const q of S.things)if(q.hp>0&&n>40)S.hurtStone(q,40,q.g.position);
  if(s.talk&&n>12&&S.folk[s.talk[0]])S.meet(s.talk[0]);if(n>20)for(const f of S.foes)if(!f.dead)f.hurt(200,f.pos.clone(),new V(0,0,1),{kind:'blast'});
  P.hp=1;if(/arch/.test(t)&&s.mark&&!s.near&&W.realm.cool<0&&!W.realm.tr)go(s.mark[0],s.mark[1]);}
 if(!mv()){bad('stuck in '+t+' '+JSON.stringify({foes:S.foes.map(f=>[f.kind,f.hp,f.dead,f.gone]),realm:W.realm.on,folk:Object.keys(S.folk),things:S.things.map(q=>[q.kind,q.used,q.broken])}));break;}say();}
if(!S.save.done)bad('not finished, '+(performance.now()-T0|0)+' ms');return o;
