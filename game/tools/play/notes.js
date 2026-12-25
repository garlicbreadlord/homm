// The notebook: what it lists for somebody new and for somebody who has done a lot, and that it speaks up once.
{const m={};Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=String(v);}}});}
const N=W.notes,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async n=>{for(let i=0;i<n;i++){step(1);if(i%10===0)await sleep(1);}};
W.ui.playing=true;W.ui.seen={guide:9,rift:1,start:1};W.god=true;W.creatures.max=0;W.favors.save={n:0,rep:0,who:{}};W.home.save.got={};W.lost.save={};N.seen.clear();N.flags={};N.fresh=1;N.t=0;await run(5);
let T=N.todo();ok('seventeen things',T.length===17);ok('nothing done',T.every(q=>!q.done||q.id==='paper'),T.filter(q=>q.done).map(q=>q.id));ok('all have a hint',T.every(q=>q.h&&q.t));out.push(T.map(q=>`${q.t}${q.n?' ('+q.n+')':''}: ${q.h}`));ok('eight people',N.people().length===8&&N.people().every(p=>!p.know));
W.favors.save={n:1,rep:2,who:{0:'ride',2:'hurt'}};W.lost.save={Lou:1,Alex:2};W.lost.told.add('Casey');W.log.push(['dial',1]);W.home.save.got.deer=1;
T=N.todo();const d=T.filter(q=>q.done).map(q=>q.id);ok('three done',['favor','hunt','dial'].every(k=>d.includes(k)),d);const Q=Object.fromEntries(N.people().map(p=>[p.name,p.t]));out.push(Q);ok('people',/thanks to you/.test(Q.Robin)&&/hand on the door/.test(Q.Sam)&&/You have/.test(Q.Lou)&&/back/.test(Q.Alex)&&/Misses/.test(Q.Casey),Q);
await run(2400);const c=W.log.filter(l=>l[0]==='crossed out').map(l=>l[1]);ok('said once each',c.length===new Set(c).size&&['favor','hunt','dial'].every(k=>c.includes(k)),c);ok('kept',JSON.parse(localStorage.getItem('homm-notes-1')).flags.dial===1);
W.story.on=true;let t='';const o=W.ui.toast;W.ui.toast=s=>{t=s;};N.toggle();W.ui.toast=o;W.story.on=false;ok('not in the story',/free play/.test(t),t);
return{bad,out};
