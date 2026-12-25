// The town's tune: seldom, whole, in time, cut off by danger and noise, a choir of its own in the Shadow Realm, off in the settings, and found at a piano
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
const dark=()=>SND.filter(e=>e.n==='black_sun').length,K=W.sfxRaw._kill;let faded=0;W.sfxRaw._kill=function(v,f){if(v.m?.name==='black_sun')faded=f;return K.call(this,v,f);};
W.sfxRaw.quiet=0;P.hurtT=99;P.hp=1;M.stop();M.rest=0;const S=W.shade,at=S.at;S.at=()=>0;clear();await W.realm.go(true);step(60);let w=0;while(!M.on&&w++<25)sec(1);ok('a moment after arriving',M.on?.k==='dark'&&dark()===1&&w>3,[M.on?.k,w,dark(),M.danger()]);
sec(20);ok('one recording, no piano',dark()===1&&!notes().length,[dark(),notes().length]);W.sfxRaw.quiet=1;sec(1);ok('noise fades it',!M.on&&faded>1,faded);W.sfxRaw.quiet=0;
M.rest=0;M.still=0;clear();sec(12);ok('not again in the open',!dark());S.at=()=>1;W.torch=false;w=0;while(!M.on&&w++<25)sec(1);ok('hidden and still',M.on?.k==='dark',[M.on?.k,S.hid,M.still,M.danger()]);sec(43);ok('ends by itself',!M.on&&M.rest>50,M.rest);
faded=0;M.rest=0;M.play('dark');sec(3);const z=W.creatures.spawn('zombie',P.p.x+10,P.p.z,{mine:1,one:1});if(z){z.alert=W.t;sec(1);}ok('a monster fades it',z&&!M.on&&faded>1,[!!z,M.on?.k,faded]);if(z&&!z.dead)W.creatures.remove(z);
P.hurtT=99;P.hp=1;faded=0;M.rest=0;M.play('dark');W.ui.settings.music=false;sec(1);ok('off ends it',!M.on&&faded>1,faded);clear();M.rest=0;M.still=9;sec(12);ok('off is off there',!dark());W.ui.settings.music=true;
S.at=at;M.play('dark');sec(1);await W.realm.go(false);sec(2);ok('stays over there',M.on?.k!=='dark');W.sfxRaw._kill=K;
return o;
