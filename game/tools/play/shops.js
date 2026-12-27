// Goes to every kind of shop: somebody is there, stands free of the furniture, talks, sells and buys. Then what a thief gets.
const S=W.shops,T=W.talk,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async n=>{for(let i=0;i<n;i++){step(1);if(i%10===0)await sleep(1);}};
W.ui.playing=true;W.ui.seen={guide:9,rift:1};W.god=true;W.creatures?.set?.(false);W.favors.save={n:0};const seen=new Set();
const opt=k=>T.list.find(l=>l[1]===k);let last;
for(const L of W.stream.lots){const p=L.l.plan;if(L.l.kind==='house'||/^row|barn|church|townhall|school/.test(p)||seen.has(p)&&!ARG.all)continue;if(ARG.only&&!RegExp('^('+ARG.only+')$').test(p))continue;seen.add(p);
  const B=await visit(L,0,9);for(let i=0;i<60&&!S.out.has(L);i++)await run(10);const o=S.out.get(L);if(!o){bad.push(p+' nobody here '+JSON.stringify([B?.inner,!!S.spot(B||{uses:[]})]));continue;}
  const q=o.q,V=q.pos.constructor,R=(y,x,yy,z,m)=>W.phys.ray(new V(q.x,q.y+y,q.z),new V(x,yy,z),m,q),dn=R(1,0,-1,0,2),hit=[];ok(p+' on the floor',dn&&Math.abs(dn.t-1)<.07,dn?.t);for(const y of[.4,.8,1.3])for(let k=0;k<12;k++){const h=R(y,Math.sin(k*.5236),0,Math.cos(k*.5236),.2);if(h)hit.push((h.e?.p?.m||h.e?.t)+'@'+y+' '+h.t.toFixed(2)+' '+k*30);}
  ok(p+' in the way',!hit.length,hit);
  T.hello(q);ok(p+' talks',T.q===q&&T.list.length>3&&T.list.length<10,T.list?.map(l=>l[0]));W.store.cash=100;
  const s=opt('shop:sell');if(s){T.say(s);ok(p+' menu',T.list.length<10&&T.list.length>1);const g=T.list[0],c=W.store.cash;T.say(g);ok(p+' sold',W.store.cash===c-S.price(g[2]),[g[0],W.store.cash]);}
  out.push([p,s?T.list.map(l=>l[0]).join('; '):'-'].join(': '));T.close();last=[L,B,o];}
{const all=Object.entries(S.constructor.ALL);for(const[a,A]of all)for(const g of A.sell)if(g.id&&g.p)for(const[b,B]of all){const w=S.worth(B,g.id);if(w>=S.price(g)*.8)bad.push('money for nothing: '+g.id+' from '+a+' to '+b+' '+w);}out.push('shops compared '+all.length);}
if(!ARG.only||ARG.only==='thief'){const q0=[...S.out.values()][0]||last?.[2];
  const L=W.stream.lots.find(l=>l.l.plan==='hardware'),B=await visit(L,0,9);for(let i=0;i<60&&!S.out.has(L);i++)await run(10);const o=S.out.get(L);if(!o)return{bad:[...bad,'no hardware clerk'],out};const q=o.q,st=W.store;
  st.pocket.clear();st.add('wood',3);st.add('claw',2);st.cash=0;T.hello(q);T.say(opt('shop:sell'));T.say(T.list[0]);ok('too poor',st.cash===0&&/short/.test(W.log.at(-1)[1]),W.log.at(-1));T.say(opt('back'));T.say(opt('shop:buy'));ok('buys wood only',T.list.length===2,T.list);T.say(T.list[0]);ok('paid',st.cash===12&&!st.pocket.get('wood')&&st.pocket.get('claw')===2,st.cash);T.close();
  W.alarm;q.scare({x:q.x+2,z:q.z});ok('ducks',q.duck>0&&!(q.fear>0));await run(150);ok('up again',!(q.duck>0),q.duck);
  const u=B.uses.find(u=>u.t==='register');st.till(u);ok('theft seen',W.log.some(l=>l[0]==='theft'));T.hello(q);ok('serves the thief all the same',T.q===q);T.close();
  q.x+=1;await run(600);ok('back to the till',Math.hypot(q.x-o.s.x,q.z-o.s.z)<.1,[q.x-o.s.x,q.z-o.s.z,q.state]);
  q.hurt(400,q.pos.clone(),q.pos.clone().set(1,0,0),2,{kind:'pistol'});await run(60);ok('closed after a killing',!S.out.has(L)&&S.shut.get(L)>W.t);
  W.story.on=true;W.story.step=null;await run(40);ok('nobody in the story',S.out.size===0,S.out.size);W.story.on=false;}
return{bad,out};
