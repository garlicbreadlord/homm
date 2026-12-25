// Wren's small stone: only after the story, found by ear, and what it does in the Shadow Realm.
const o={bad:[],out:[]},ok=(t,c,x)=>{if(!c)o.bad.push(t+(x!==undefined?' '+JSON.stringify(x):''));},T=W.stone;W.animals.hold=1e9;W.creatures.max=0;W.ui.seen={guide:9,rift:1};
{const m={};Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=String(v);}}});}
const todo=()=>W.notes.todo().find(q=>q.id==='stone'),uses=()=>{const l=[];T.uses((p,label,act)=>l.push({label,act}));return l;};
T.got=0;W.story.save.done=false;ok('not in the notebook yet',!todo());const s=T.at();o.out.push(`at ${Math.round(s.x)}, ${Math.round(s.z)}, ${Math.round(hyp(s.x-37,s.z-403))} m from the lagoon`);ok('a long throw',hyp(s.x-37,s.z-403)>70);
await GAME.go(s.x+8,s.z,0);step(30);ok('silent before the end',!T.lp&&!T.g);W.story.save.done=true;ok('in the notebook',todo()&&!todo().done);step(30);ok('hums',T.lp&&T.g);const near=T.source().v;
GAME.teleport(s.x+50,s.z,0);step(20);ok('softer farther off',T.source()?.v<near*.5,[near,T.source()?.v]);GAME.teleport(s.x+90,s.z,0);step(20);ok('silent far off',!T.lp&&!T.g);
await GAME.go(s.x+1.2,s.z,Math.PI/2);step(30);const u=uses()[0];ok('can be taken',u);u?.act();step(20);ok('taken',T.got&&!T.g&&!T.lp&&localStorage.getItem('homm-stone-1')==='1');ok('crossed out',todo().done);
W.lost.save={};const l=W.lost.list[0];await GAME.go(l.x+30,l.z,0);step(20);ok('quiet in town',!T.lp);W.realm.swap(true);W.realm.cool=99;step(20);ok('hums for what is lost',T.lp&&hyp(T.source().p[0]-l.x,T.source().p[2]-l.z)<.1);W.lost.save[l.name]=1;step(20);ok('not for what is found',!T.source()||hyp(T.source().p[0]-l.x,T.source().p[2]-l.z)>1);W.realm.swap(false);W.lost.save={};T.got=0;W.story.save.done=false;
return o;
