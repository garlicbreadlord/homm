// The groups in the streets (src/scenes.js): every kind this map has is found room for, comes out, does its thing without anything sinking, floating or breaking, and runs when frightened.
const bad=[],ok=(c,t)=>{if(!c)bad.push(t);return say((c?'ok   ':'BAD  ')+t)},X=W.scenes,go=(n,f)=>{for(let i=0;i<n;i++){GAME.step(1/60,1,false);if(i%30===0)W.stream.work(8);f?.(i)}};
W.ui.playing=true;W.play=true;W.people.max=null;P.hp=1;W.hurt=()=>{};
const kinds={};for(const S of X.list)(kinds[S.k]||=[]).push(S);await say(X.list.length+' places: '+Object.entries(kinds).map(([k,l])=>k+' '+l.length).join(', '));
let opened=0,tried=0;const seen=new Set();
for(const S of [...X.list.filter(s=>s.sure),...Object.values(kinds).flatMap(l=>l.filter(s=>!s.sure).slice(0,3))]){
  tried++;const k0=S.k;for(const o of X.list)if(o.on)X.close(o,1);X.fly.length=0;S.sure??=0;
  // stand a little way off, where there is room
  let at=null;for(let r=12;r<34&&!at;r+=4)for(let i=0;i<12&&!at;i++){const x=S.x0+Math.sin(i*.52)*r,z=S.z0+Math.cos(i*.52)*r;if(X.free(x,z,null,.5))at=[x,z]}if(!at)at=[S.x0+14,S.z0];
  GAME.teleport(at[0],at[1],Math.atan2(S.x0-at[0],S.z0-at[1]));/* looking away: nobody appears before one's eyes */go(20);await sleep(30);S.wait=0;let t=0;while(!S.on&&t++<14)go(40);
  if(!S.on){(S.sure?ok(false,`${k0} at ${S.x0|0},${S.z0|0}: ${S.x===false?'no room':'did not come out, d '+(S.d|0)}`):0);continue}
  opened++;const n=S.who.length,A=S.who.map(q=>q.act?.k);let nan=0;go(300,()=>{for(const q of S.who)if(q.pose.P.some(p=>!Number.isFinite(p.x+p.y+p.z)))nan++});
  if(!S.on){await ok(false,`${S.k}: broke up by itself (${A})`);continue}
  const moved=S.who.filter(q=>q.act?.k!=='carry'&&!q.led&&Math.hypot(q.x-q.home_.x,q.z-q.home_.z)>.6).length,wet=S.who.filter(q=>W.wet(q.x,q.y+.3,q.z)>0).length,off=S.who.filter(q=>Math.abs(q.y-(q.y0??W.people.floor(q.x,q.z)))>.15).length;
  if(!seen.has(S.k)||nan||moved||off||wet)await ok(!nan&&!moved&&!off&&!wet,`${S.k}${S.k!==k0?' for '+k0:''} at ${S.x.toFixed(1)},${S.z.toFixed(1)} (${Math.hypot(S.x-S.x0,S.z-S.z0).toFixed(1)} m from its place): ${n} people [${A}]${nan?' NaN':''}${moved?' '+moved+' moved':''}${wet?' '+wet+' under water':''}${off?' '+off+' off the ground':''}`);seen.add(S.k);
}
await ok(opened>=tried*.75,`${opened} of ${tried} came out`);
const S=X.list.find(s=>s.on);if(S){const who=[...S.who];who[0].scare({x:P.p.x,z:P.p.z},8);go(20);await ok(!S.on&&who.every(q=>q.gone||!q.act),'they stop when frightened')}
return{bad};
