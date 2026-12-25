// The rules of the Shadow Realm: where shadows lie, hiding in them, slipping along them, and the flashlight that burns.
const S=W.shade,M=W.creatures,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},run=async(n,f)=>{for(let i=0;i<n;i++){step(1);if(f?.()===true)return i;if(i%15===0)await sleep(1);}return n;};
W.ui.playing=true;W.ui.seen={guide:9,rift:1,start:1};W.god=false;W.animals.hold=1e9;const s=W.town.spawn;await GAME.go(s.x,s.z,s.yaw);step(30);ok('no rules in the town',!S.hid&&S.k===0);
await W.realm.go(true);await run(80);ok('there',W.realm.on);M.max=0;M.calm=0;M.clear();W.realm.cool=1e9;
// both sides of houses: the far side from the sun is dark, the near side is lit unless something else stands there
let dark=0,lit=0,n=0;const H=W.stream.lots.filter(L=>L.l.kind==='house').slice(0,120);
const ux=S.dir.x,uz=S.dir.z;for(const L of H){const r=9.5+(L.l.e.z1-L.l.e.z0)*.12,a=S.at(L.x-ux*r,W.ter.h(L.x-ux*r,L.z-uz*r)+.5,L.z-uz*r),b=S.at(L.x+ux*r,W.ter.h(L.x+ux*r,L.z+uz*r)+.5,L.z+uz*r);n++;dark+=a;lit+=1-b;}out.push(`${n} houses: ${dark} dark behind, ${lit} lit in front`);ok('dark behind houses',dark/n>.9,dark/n);ok('light in front of some',lit/n>.25,lit/n);
{const t=performance.now();for(let i=0;i<300;i++)S.at(H[i%H.length].x+12,H[i%H.length].y+.5,H[i%H.length].z+9);out.push('one look '+((performance.now()-t)/300).toFixed(3)+' ms');}
// a long stretch of shadow and a lit place, both on open ground
const free=(x,z)=>!W.people.hitOb?.(x,z,.6);let sh=null,li=null;for(let i=0;i<9000&&!(sh&&li);i++){const x=s.x+Math.cos(i*2.4)*Math.sqrt(i)*1.1,z=s.z+Math.sin(i*2.4)*Math.sqrt(i)*1.1,y=W.ter.h(x,z);if(W.inB||!free(x,z)||W.stream.lots.some(L=>hyp(L.x-x,L.z-z)<12))continue;let a=0;for(let k=0;k<6;k++)a+=S.at(x,W.ter.h(x,z-k)+.5,z-k)&&free(x,z-k)?1:0;if(!sh&&a===6)sh=[x,z];if(!li&&a===0)li=[x,z];}ok('places',sh&&li,[sh,li]);
if(sh&&li){W.torch=false;GAME.teleport(li[0],li[1],0);await run(60);ok('seen in the light',!S.hid&&S.k<.1,[S.hid,S.k]);GAME.teleport(sh[0],sh[1],0);await run(60);ok('hidden in shadow',S.hid&&S.k>.9,[S.hid,S.k]);
 W.torch=true;await run(5);ok('a flashlight gives you away',!S.hid);W.torch=false;await run(20);
 const x0=P.p.z;input({my:1,sprint:1,crouch:1});let top=0;await run(36,()=>{top=Math.max(top,hyp(P.v.x,P.v.z));});ok('slips',top>6.5&&S.slip,[top,S.slip,S.to]);out.push('slip '+top.toFixed(1)+' m/s, '+Math.abs(P.p.z-x0).toFixed(1)+' m');input({my:0,sprint:0,crouch:0});await run(20);ok('stops',!S.slip);
 const put=async(k,d)=>{M.clear();const c=M.spawn(k,P.p.x,P.p.z-d,{one:1,mine:1});for(let i=0;i<200&&!c.L;i++)await sleep(10);return c;};
 GAME.teleport(sh[0],sh[1],0);W.torch=false;await run(100);let c=await put('dragger',14);await run(200);ok('walks past somebody hidden',!c.sees&&c.alert==null,[c.sees,c.alert,c.dp]);
 GAME.teleport(li[0],li[1],0);await run(20);c=await put('dragger',12);await run(60);{const l=M.los(c,P.p);if(l)ok('sees somebody in the light',c.sees,[c.dp,c.state]);else{c=await put('dragger',6);await run(60);ok('sees somebody in the light',c.sees,[c.dp,c.state,'near']);}}
 c=await put('hound',8);c.still=true;W.torch=true;GAME.look(0,-.05);const h0=c.hp;await run(120,()=>{P.hp=1;GAME.look(Math.atan2(-(c.x-P.p.x),-(c.z-P.p.z)),-.1);});ok('the flashlight burns',c.hp<h0-15,[h0,c.hp,c.sees,c.dp]);out.push(`hound ${h0} -> ${c.hp.toFixed(0)} in 2 s of light`);}
W.torch=false;W.god=false;const shades=W.people.list.length;W.people.draw();ok('townspeople are only shadows',W.people.near.length+W.people.far.length===0);out.push(shades+' shadows walking');
await W.realm.go(false);await run(90);ok('back',!W.realm.on&&!S.hid&&S.k===0);return{bad,out};
