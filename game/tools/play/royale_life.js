// Battle royale: how the others behave without the player: they pick up what lies there, run for a crate, use their fists, bandage themselves; and what one learns when beaten
const Y=W.royale,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));};W.ui.playing=true;Y.goal=0;Y.past=[];Y.enter();
const sec=async(n,f)=>{for(let i=0;i<n*60;i++){step(1);P.hp=1;if(f?.())return true;if(i%20===0)await sleep(0);}return false;};
await sec(50);ok('landed',Y.phase==='ground');out.push('50 s: '+Y.alive+' left, '+Y.all.filter(f=>!f.dead&&f.gun).length+' with a gun, '+Y.loot.length+' things');
// everybody out of the way but two
const N=Y.nav,far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);for(const f of Y.all)Y.bare(f);const L=Y.all.filter(f=>!f.dead),[a,b]=L;for(const f of L.slice(2)){f.x=900;f.z=900;f.dead=1;}const bodies=Y.bodies,draw=Y.draw_in;Y.bodies=()=>{};Y.draw_in=(me,dt)=>{Y.camp=W.inB?Y.camp+dt:0;};
const c=N.find((n,i)=>i%5===0&&far(n,Y.zone)<90&&[...Array(12)].every((_,i)=>!W.people.wall(n.x,n.z,n.x+Math.cos(i*.52)*9,n.z+Math.sin(i*.52)*9)));await GAME.go(c.x+Math.min(40,60),c.z);step(5);Y.zone.r=300;
const put=(f,x,z,o)=>{Y.bare(f);Object.assign(f,{x,z,gun:null,rank:0,vest:0,kit:0,hp:100,foe:null,goal:null,crate:null,find:1e9,hit:-99,air:0},o);ok('body',Y.dress(f));f.q.place?.();};
Y.mind=()=>{};for(const l of Y.loot)Y.lift(l);Y.loot.length=0;
put(a,c.x,c.z);Y.lay({id:'pistol',t:0},c.x+5,null,c.z);ok('picks up a gun',await sec(9,()=>a.gun==='pistol'),[a.gun,a.goal?.id,far(a.q,Y.loot[0]||c)]);Y.lay({id:'rifle',t:2},a.q.x-4,null,a.q.z);ok('takes the better one',await sec(9,()=>a.gun==='rifle'),a.gun);ok('leaves the worse one',Y.loot.some(l=>l.id==='pistol'),Y.loot.map(l=>l.id));
Y.lay({id:'bandage',t:1},a.q.x+3,null,a.q.z);ok('takes a bandage',await sec(9,()=>a.kit>0),a.kit);a.q.hp=30;ok('bandages itself',await sec(9,()=>a.q.hp>70),[a.q.hp,a.wrap]);
// a crate
{Y.supply();const q=Y.crates.at(-1);Object.assign(q,{x:a.q.x+9,z:a.q.z,g0:W.people.floor(a.q.x+9,a.q.z)});q.y=q.g0+6;Y.rush(q);ok('runs for the crate',a.crate===q);ok('opens it',await sec(14,()=>q.up),[far(a.q,q),q.y-q.g0]);a.rank=0;ok('and takes what is in it',await sec(9,()=>['sniper','lmg','assault'].includes(a.gun)),[a.gun,Y.loot.map(l=>l.id)]);}
// fists
put(b,a.q.x+4,a.q.z);a.gun=null;a.rank=0;for(const l of Y.loot)Y.lift(l);Y.loot.length=0;a.q.hp=b.q.hp=100;let blows=0;ok('they fight',await sec(12,()=>{a.foe=b;b.foe=a;return a.q.hp<90||b.q.hp<90;}),[a.q.hp,b.q.hp,far(a.q,b.q)]);
put(b,a.q.x+7,a.q.z);b.gun='pistol';b.rank=1;const d0=far(a.q,b.q);b.q.led.v=0;Y.shoot=()=>{};a.q.hp=100;await sec(5,()=>{if(a.q.hp<50)a.q.hp=100;a.foe=b;b.foe=null;b.rest=9;});out.push('from a gun: '+d0.toFixed(1)+' to '+far(a.q,b.q).toFixed(1)+' m');ok('runs from a gun',far(a.q,b.q)>d0+4||d0>12,[d0,far(a.q,b.q)]);
// somebody hides in a house: they come round to it and throw something at the wall
{const H=W.stream.lots.filter(l=>l.l?.kind==='house').sort((u,v)=>far(u,c)-far(v,c)).find(l=>far(l,Y.zone)<250);await GAME.go(H.x,H.z);for(let i=0;i<40&&!W.inB;i++){step(5);await sleep(30);}ok('in a house',W.inB);const n=N.filter(n=>far(n,H)>30&&far(n,H)<48).sort((u,v)=>far(v,H)-far(u,H))[0];put(b,n.x,n.z);b.gun='pistol';b.rank=1;b.hunt=Y.t+99;const l0=W.log.length;Y.nade=0;let near=99;b.asked=0;
 const got=await sec(45,()=>{P.hp=1;b.foe=null;if(!b.path?.length&&Y.t-b.asked>4&&!b.goal){b.asked=Y.t;Y.cut(b,P.p.x,P.p.z);b.rest=0;}near=Math.min(near,far(b.q,P.p));return W.log.slice(l0).some(e=>e[0]==='royale'&&e[1]==='grenade');});ok('throws a grenade',got,[near,Y.camp,!!W.inB,b.path?.length]);out.push('came as near as '+near.toFixed(1)+' m');let h=1;await sec(4,()=>{h=Math.min(h,P.hp);});await GAME.go(c.x,c.z);step(10);put(b,c.x+6,c.z);b.gun='pistol';}
// the player: beaten by one with a gun
P.hp=1;Y.vest=0;b.q.hp=61;Y.struck(b,33.4);const yaw=P.yaw;Y.fell(b.name);ok('over',Y.over);for(let i=0;i<150;i++){step(1);if(i%20===0)await sleep(0);}const w=Math.atan2(-(b.q.x-P.p.x),-(b.q.z-P.p.z)),e=Y.el?.end?.innerHTML||'';ok('looks at whoever it was',Math.abs(Math.atan2(Math.sin(P.yaw-w),Math.cos(P.yaw-w)))<.12,[P.yaw,w,yaw]);ok('lies down',P.eye<.8,P.eye);ok('says how',/33 m away, 61 health left/.test(e),e.slice(0,300));ok('a goal',/Next goal/.test(e));
// goals follow each other
Y.over=0;Y.down=0;Y.goal=0;Y.kills=1;Y.goals();ok('goal by goal',Y.goal===2,Y.goal);Y.stat.crates=1;Y.stat.far=70;Y.goals();ok('two at once',Y.goal>=4,Y.goal);
delete Y.shoot;delete Y.mind;Y.bodies=bodies;Y.draw_in=draw;Y.goal=0;Y.keep();Y.leave();ok('nothing left',!Y.loot.length&&!Y.all.length);step(60);ok('stands up again',P.eye>1.5,P.eye);return{out,bad};
