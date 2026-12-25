// People near enough speak up about what the player has just done; not too often, not the same line again at once, not from afar and not in the story.
const o={bad:[],out:[]},ok=(t,c,x)=>{if(!c)o.bad.push(t+(x!==undefined?' '+JSON.stringify(x):''));},I=W.witness,S=I.constructor;W.animals.hold=1e9;W.creatures.max=0;W.ui.seen={guide:9,rift:1};W.thief.t=1e9;W.favors.hail=1e9;
const said=()=>W.log.filter(l=>l[0]==='witness').map(l=>l[1]),lines=()=>W.log.filter(l=>l[0]==='say').map(l=>l[1]);W.people.max=0;
for(const q of[...W.people.list])W.people.remove(q);const put=(dx,dz,opt={})=>{const q=W.people.spawn(P.p.x+dx,P.p.z+dz,{still:1,...opt});q.mine=1;return q;};
I.saw('beast',0);step(4);ok('nobody there, nothing said',!said().length);const a=put(3,2),b=put(5,3);step(30);W.talk.cool.night=W.talk.cool.gun=1e9;
const seen=new Set();for(let n=0;n<12;n++){I.next=0;I.cool={};I.saw('beast',0);const k=lines().length;step(3);ok('somebody speaks '+n,lines().length>k);step(60*9);for(const l of lines().slice(k))seen.add(l);}
ok('different lines',seen.size>6,[...seen]);o.out.push([...seen].slice(0,9));
I.next=0;I.cool={};const n0=said().length;I.saw('wreck',0);step(3);I.saw('wreck',0);step(3);I.saw('tank',0);step(3);ok('not all at once',said().length===n0+1,said().slice(n0));
// a house that comes down is heard of through the newspaper, an arch through the realm
I.next=0;I.cool={};W.paper.note('razed','the house on Maple Street');step(60*4);ok('the house',said().at(-1)==='razed',said().slice(-2));
step(60*20);I.next=0;W.log.push(['realm',false]);step(60*4);ok('the arch',said().at(-1)==='arch',said().slice(-2));
step(60*20);I.next=0;I.cool={};W.pals.list.push({q:a,test:1});const m=said().length;for(let i=0;i<3;i++)I.update(1);W.pals.list.pop();step(30);ok('company',said().length===m+1&&said().at(-1)==='pal',said().slice(m));
step(60*20);I.next=0;I.cool={};a.x+=60;b.x+=60;const z=said().length;I.saw('hunt',0);step(30);ok('too far away',said().length===z);
return o;
