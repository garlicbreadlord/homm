// A friend made of data: walks, shoots, breaks, drives, talks and leaves. Also: what this player does must come out of the other end.
const N=W.net,bad=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));};let mine=null,cb=null;const me={peer:'me',sameTab:true,isMe:true,kind:'viewer',presence:{}};let others=[];
const room={presence(o){mine=JSON.parse(JSON.stringify(o));return Promise.resolve();},onPeers(f){cb=f;return()=>{cb=null;};},onConnection(){return()=>{};},peers:()=>[me,...others],leave:()=>Promise.resolve()};
GAME.teleport(-191,-128,0);step(5);N.enter(room,'t');let n=0;const ev=[];
const say=(o={},...e)=>{if(e.length)ev.push([++n,...e]);while(ev.length>30)ev.shift();const p={v:1,n:'Sam<b>',g:Date.now()+500,p:[P.p.x+2,P.p.y,P.p.z-3,0,0,0],s:0,i:'pistol',k:0,a:0,w:['day','clear',0],c:null,e:ev.map(q=>q),...o};others=[{peer:'sam',kind:'viewer',presence:p}];cb({peers:room.peers()});};
const go=async(k=14)=>{for(let i=0;i<k;i++){step(1);await sleep(9);}};
say();await go(30);const p=N.peers.get('sam');ok('body',p?.body&&hyp(p.body.x-P.p.x-2,p.body.z-P.p.z+3)<.4,[p?.body?.x,p?.body?.z]);ok('gun',!!p?.gun);
for(let i=0;i<20;i++){say({p:[P.p.x+2+i*.1,P.p.y,P.p.z-3,0,0,1.4]});await go(2);}ok('walks',p.body.v>.3,p.body.v);
// pieces: theirs here, mine there
const B=W.buildings.find(b=>/^L/.test(b.key)&&b.ready&&b.n>60),i0=[...Array(B.n).keys()].filter(i=>!B.isDead(i)&&B.ps[i].sup!=='found').slice(5,8);say({},'b',B.key,i0);await go(20);ok('their holes',i0.every(i=>B.isDead(i)),i0.map(i=>B.isDead(i)));ok('no echo',!mine.e.some(e=>e[1]==='b'&&e[3].some(i=>i0.includes(i))),mine.e);
const j=[...Array(B.n).keys()].find(i=>!B.isDead(i)&&B.ps[i].sup!=='found');W.des.break(B.ent(j),B.ent(j).wp,{x:0,y:0,z:1},1);await go(20);ok('my hole sent',mine.e.some(e=>e[1]==='b'&&e[2]===B.key&&e[3].includes(j)),mine.e);
// hits both ways
p.body.hurt(30,p.body.pos.clone(),{x:0,y:0,z:1},1,{});await go(12);ok('my hit sent',mine.e.some(e=>e[1]==='h'&&e[2]==='sam'&&e[3]===30),mine.e);ok('they stand',!p.body.rag&&p.body.hp===100);const h0=P.hp;say({},'h','me',26);await go(3);ok('their hit',P.hp<h0-.1,P.hp);say({},'s','pistol',P.p.x,P.p.y+1.5,P.p.z,0,0,1);say({},'x',P.p.x+40,P.p.y,P.p.z+30,3,1,'gas');say({},'d',B.key,0,1);
// a car that stands here, driven by them
const r=W.fleet.recs.find(q=>q.v&&!q.wreck);if(r){const v=r.v,y0=v.pos.y;for(let i=0;i<25;i++){say({c:[r.i,r.kind,'',r.v.pos.x*0+v.pos.x,y0,v.pos.z+.3,0,0,0,1,3,0,1]});await go(2);}ok('car remote',r.v?.remote===1&&N.peers.get('sam').body?.pup.car===r.v&&Math.hypot(N.peers.get('sam').body.pose.P[0].x-r.v.pos.x,N.peers.get('sam').body.pose.P[0].z-r.v.pos.z)<1.2,[r.v?.remote,!!N.peers.get('sam').body]);say();await go(12);ok('car let go',!r.v?.remote,r.v?.remote);}else bad.push('no car near');
// bad data must do no harm
for(const x of[{p:null},{p:[NaN,1e99,'x']},{e:[[1e99]]},{c:['a','b']},{c:[{},{},{}]},{n:{}},{e:'x'},{w:5}]){say(x);await go(1);}say({},'b','L1',['x',-4,1e9]);say({},'o','a','nope');say({},'zz');await go(4);ev.length=0;n=2e12;
{const q=N.peers.get('sam');q.last=0;n=1;say({},'o','q.1','sofa',P.p.x+3,P.p.y,P.p.z+3,0,0,0,1,1,0);await go(4);const it=W.items.filter(i=>i.tab==='props')[3];say({},'o','q.2',it.id,P.p.x+3,P.p.y,P.p.z+3,0,0,0,1,1,0);await go(4);ok('their thing',N.made.get('q.2')&&!N.made.get('q.2').gone,it.id);say({},'u','q.2');await go(3);ok('taken away',N.made.get('q.2')?.gone);}
ok('small',JSON.stringify(mine).length<3900,JSON.stringify(mine).length);others=[];cb({peers:room.peers()});step(2);ok('gone',!N.peers.size&&!W.people.list.some(q=>q.net));N.leave();
return{bad,sent:JSON.stringify(mine).slice(0,300)};
