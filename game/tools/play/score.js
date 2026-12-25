// The town's tune: seldom, whole, in time, cut off by danger and noise, wrong in the Shadow Realm, off in the settings, and found at a piano
const o={bad:[],out:[]},ok=(t,c,x)=>{if(!c)o.bad.push(t+(x!==undefined?' '+JSON.stringify(x):''));},M=W.score,s=W.town.spawn;W.animals.hold=1e9;W.creatures.max=0;W.thief.t=1e9;W.favors.hail=1e9;W.home.save.at=null;W.ui.menuOpen=false;
const notes=()=>SND.filter(e=>e.n==='felt'),clear=()=>{SND.length=0;},sec=n=>step(n*60);
await GAME.go(s.x,s.z,0);step(30);clear();sec(60);ok('silence at the start',notes().length===0);
M.next=0;M.calm=0;sec(15);ok('waits for a calm minute',!M.on);let t=0;while(!M.on&&t++<30)sec(1);ok('comes by itself',M.on);const k=M.on?.k,n=M.on?.p.L.length;clear();M.on&&(M.on.i=0,M.on.t=-.4);sec(50);ok('every note once',notes().length===n,[k,notes().length,n]);ok('over',!M.on);ok('minutes until the next',M.next>300,M.next);
{const T=notes(),L=T.map(e=>e.t);ok('in order',L.every((v,i)=>!i||v>=L[i-1]-1e-6));o.out.push(`${k}: ${n} notes in ${(L.at(-1)-L[0]).toFixed(1)} s, loudest ${Math.max(...T.map(e=>e.v)).toFixed(2)}`);}
clear();sec(120);ok('not twice in a row',!notes().length);
// danger and noise
M.rest=0;M.play('long');sec(4);W.sfxRaw.quiet=1;sec(1);ok('a shot ends it',!M.on);W.sfxRaw.quiet=0;M.rest=0;M.play('long');sec(3);W.creatures.max=5;const c=W.creatures.spawn('zombie',P.p.x+20,P.p.z,{mine:1,one:1});sec(1);ok('a monster ends it',!M.on);c.dead||W.creatures.remove(c);W.creatures.max=0;
// what earns it
W.sfxRaw.quiet=0;P.hurtT=99;for(const[e,p]of[['favor done','thanks'],['bought','long'],['lost','found'],['story end','long']]){M.on=null;M.rest=0;W.log.push([e]);sec(3.4);const was=SND.length&&W.log.filter(l=>l[0]==='score').at(-1)?.[1];ok(e+' is heard',was===p,was);sec(1);}
// off
M.on=null;W.ui.settings.music=false;clear();M.next=0;M.rest=0;M.calm=99;sec(40);W.log.push(['bought']);sec(4);ok('off is off',!notes().length&&!M.on);W.ui.settings.music=true;
// at the piano, with somebody listening
clear();const p=[P.p.x,P.p.y+.8,P.p.z],q=W.people.spawn(P.p.x+2,P.p.z,{still:1});for(let i=0;i<13;i++){M.key(p);step(20);}ok('thirteen keys',M.i===0&&W.log.some(l=>l[0]==='tune'),M.i);M.key(p);step(700);M.key(p);ok('starts again',M.i===1,M.i);M.stop();
// the other side
await W.realm.go(true);step(60);M.on=null;M.rest=0;M.still=0;clear();sec(8);ok('not in the open',W.shade.hid||!notes().length);const S=W.shade,at=S.at;S.at=()=>1;W.torch=false;M.rest=0;let w=0;while(!M.on&&w++<25)sec(1);ok('hidden and still',M.on?.k==='wrong',[M.on?.k,S.hid,M.still,M.danger()]);clear();sec(20);o.out.push(`wrong: ${notes().length} notes, rate ${notes().map(e=>e.rate?.toFixed(2)).join(' ')}`);S.at=at;M.play('wrong');sec(1);await W.realm.go(false);sec(2);ok('stays over there',M.on?.k!=='wrong');
return o;
