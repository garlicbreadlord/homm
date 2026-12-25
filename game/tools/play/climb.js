// Climbing: over fences and hedges, onto cars and crates, in through windows, and not through walls or into trees
const bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));},I=W.in,C=W.climb;W.creatures.max=0;W.thief.t=1e9;W.favors.hail=1e9;W.home.save.at=null;W.ui.menuOpen=false;
const sec=async n=>{for(let i=0;i<n*60;i++){step(1);if(i%10===0)await sleep(0);}},tryIt=async(x,z,yaw,y)=>{GAME.teleport(x,z,yaw,y);I.mx=I.my=0;I.jump=false;await sec(.3);const a={...P.p};a.x=P.p.x;a.y=P.p.y;a.z=P.p.z;I.my=1;await sec(.25);const seen=C.look();I.jump=true;let on=0,most=0;for(let i=0;i<110;i++){step(1);if(C.on)on=1;most=Math.max(most,P.p.y);if(i%10===0)await sleep(0);if(on&&!C.on)break;}I.jump=false;I.my=0;await sec(.5);return{on,seen,d:Math.hypot(P.p.x-a.x,P.p.z-a.z),up:P.p.y-a.y,most:most-a.y,in:!!W.inB};};
// everything round some houses that a ray at waist height meets: does one get over it, and never into something solid?
const kinds={},stuck=[];let n=0,over=0,win=0,wins=0;const T=W.stream.lots.filter(l=>l.l?.kind==='house').slice(5,60);
for(const L of T.filter((_,i)=>i%(ARG?.every||9)===0)){await GAME.go(L.x+L.r+6,L.z);await sec(.5);
 for(let k=0;k<14;k++){const a=k/14*6.283,r=L.r+[1,4,7][k%3],x=L.x+Math.cos(a)*r,z=L.z+Math.sin(a)*r;if(W.inB||W.wet(x,W.ter.h(x,z),z)>0)continue;const o={x,y:W.ter.h(x,z)+.9,z};for(let j=0;j<8;j++){const b=j*.785,h=W.phys.ray(o,{x:-Math.sin(b),y:0,z:-Math.cos(b)},5,null);if(!h||h.t<1||!h.e||h.e.t==='ground')continue;const sx=x-Math.sin(b)*(h.t-.75),sz=z-Math.cos(b)*(h.t-.75),r=await tryIt(sx,sz,b);const key=h.e.t+':'+(h.e.p?.grp?.kind||h.e.p?.sup||h.e.k||h.e.p?.snd||'');const q=kinds[key]||(kinds[key]=[0,0,0]);q[0]++;if(r.on){q[1]++;over++;if(r.in){win++;}q[2]=Math.max(q[2],+r.most.toFixed(1));}n++;
   // afterwards one can walk away in some direction
   if(r.on){let free=0;const at=[P.p.x,P.p.y,P.p.z];for(let m=0;m<4&&!free;m++){P.yaw=b+m*1.57;I.my=1;await sec(.5);if(Math.hypot(P.p.x-at[0],P.p.z-at[2])>.5)free=1;}I.my=0;if(!free)stuck.push([key,at.map(v=>+v.toFixed(1)),r.seen&&[r.seen.h,r.seen.over]]);}break;}}
}
out.push(n+' tries, '+over+' climbed, '+win+' ended indoors',JSON.stringify(kinds));ok('climbs something',over>5,over);ok('never stuck',stuck.length<=over*.03,stuck.slice(0,6));
// a car
{const v=W.cars.filter(v=>v.body3&&!v.wreck).sort((a,b)=>Math.hypot(a.pos.x-P.p.x,a.pos.z-P.p.z)-Math.hypot(b.pos.x-P.p.x,b.pos.z-P.p.z))[0];await GAME.go(v.pos.x+6,v.pos.z);await sec(.5);const f=new P.p.constructor(0,0,1).applyQuaternion(v.group.quaternion),r=await tryIt(v.pos.x+f.x*(v.size[2]/2+.55),v.pos.z+f.z*(v.size[2]/2+.55),Math.atan2(f.x,f.z));out.push('car: '+JSON.stringify([r.on,+r.up.toFixed(2)]));ok('onto a car',r.on&&r.up>.4,r);}
return{out,bad};
