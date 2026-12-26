// Battle royale on the roofs of the city (MAP=city): somebody on a roof can be seen and shot at from the street, the others come up the
// fire escape after them, stand on the roof, fall off it, and go down again when the dust comes
const Y=W.royale,H=Y.heights,bad=[],out=[],ok=(n,c,x)=>{if(!c)bad.push(n+' '+JSON.stringify(x??''));};W.ui.playing=true;Y.goal=0;Y.enter();
const sec=async(n,f)=>{for(let i=0;i<n*60;i++){step(1);P.hp=1;if(f?.())return true;if(i%20===0)await sleep(0);}return false;},far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
await sec(45);const Z=Y.zone,L=W.stream.lots.filter(l=>/^wu_/.test(l.plan)).sort((a,b)=>far(a,Z)-far(b,Z));if(!L.length)return 'no walk-ups on this map';
const [f,g]=Y.all.filter(f=>!f.dead);for(const o of Y.all){Y.bare(o);if(o!==f&&o!==g){o.x=o.z=900;o.dead=1;}}const keep=Y.bodies,draw=Y.draw_in,mind=Y.mind;Y.bodies=()=>{};Y.draw_in=()=>{};Y.zone.r=Y.next.r=900;Y.shrink=0;
const put=(f,x,z,o)=>{if(f.q)Y.bare(f);Object.assign(f,{x,z,gun:'rifle',rank:4,vest:0,kit:0,hp:100,foe:null,goal:null,crate:null,find:1e9,air:0,dead:0,up:null,climb:null},o);ok('body',Y.dress(f));};
// a way up on every kind of walk-up, both ways round
const seen=new Set();for(const l of L){if(seen.has(l.plan))continue;seen.add(l.plan);await GAME.go(l.x+Math.sin(l.yaw)*13,l.z+Math.cos(l.yaw)*13);for(let i=0;i<80&&l.B?.inner!==2;i++){step(5);await sleep(20);}const w=H.way(l);if(!w){bad.push('no way up '+l.plan);continue;}
 let off=0,n=0;for(let i=2;i<w.P.length;i++){const a=w.P[i-1],b=w.P[i],d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);for(let k=.25;k<=1;k+=.25){const p={x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k},h=W.phys.ray({x:p.x,y:p.y+.8,z:p.z},{x:0,y:-1,z:0},1.4,null);n++;if(!h||Math.abs(h.p.y-p.y)>.3){off++;if(off<4)out.push(l.plan+' point '+i+' of '+w.P.length+' '+(h?(h.p.y-p.y).toFixed(2):'nothing')+' at '+B2(l,p));}}}ok('feet on something '+l.plan,off<n*.04,[off,n]);
 for(let i=2;i<w.P.length;i++){const a=w.P[i-1],b=w.P[i],d=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);if(d<.3)continue;const h=W.phys.ray({x:a.x,y:a.y+1.1,z:a.z},{x:(b.x-a.x)/d,y:(b.y-a.y)/d,z:(b.z-a.z)/d},d,null);if(h&&h.e?.t!=='door')bad.push('something in the way '+l.plan+' point '+i+' '+h.e?.t+' '+(h.e?.p?.sup||'')+' '+B2(l,h.p));}}
function B2(l,p){return l.B.local(p).map(v=>v.toFixed(1)).join()}
// the player on a roof
let l,w,me,s=null;const stand=()=>{GAME.teleport(me.x,me.z,0,w.y+.05);step(40);};
// the nearest roof that can be seen from some place in the street: between tall houses not every one can
for(l of L.filter(l=>H.way(l)).slice(0,8)){await GAME.go(l.x+Math.sin(l.yaw)*13,l.z+Math.cos(l.yaw)*13);for(let i=0;i<80&&l.B?.inner!==2;i++){step(5);await sleep(20);}w=H.way(l);me=l.B.world([(w.x[0]+w.x[1])/2,0,w.z[1]]);stand();
 s=null;for(let r=16;r<60&&!s;r+=3)for(let a=0;a<24&&!s;a++){const x=P.p.x+Math.cos(a*.26)*r,z=P.p.z+Math.sin(a*.26)*r,y=W.people.floor(x,z);if(W.people.hitOb(x,z,.4)||W.phys.ray({x,y:y+40,z},{x:0,y:-1,z:0},39,null))continue;const v={x:P.p.x-x,y:P.p.y+1.5-y-1.55,z:P.p.z-z},d=Math.hypot(v.x,v.y,v.z);if(!W.phys.ray({x,y:y+1.55,z},{x:v.x/d,y:v.y/d,z:v.z/d},d-.4,null))s={x,z,r};}if(s)break;}
ok('stands on the roof',Math.abs(P.p.y-w.y)<.3,[P.p.y,w.y]);await sec(1);ok('is known to be up there',H.perch===l,H.perch?.plan);
{
 ok('a place in the street that sees the roof',s);if(s){put(f,s.x,s.z);f.foe='me';Y.t=200;Y.safe=0;let n=0;const sh=Y.shoot;Y.shoot=(...a)=>{n++;return sh.apply(Y,a);};await sec(9,()=>{f.q&&(f.q.hp=100);});delete Y.shoot;out.push('shot at '+n+' times from '+s.r+' m');ok('is shot at from the street',n>1,[n,H.hid(f.q,P.p),Y.clear(f)]);}}
// they come up
{const s=l.B.world([l.B.local(w.foot)[0],0,l.B.local(w.foot)[2]-2]);put(f,s.x,s.z,{gun:'pistol',rank:1});Y.mind=()=>{};f.foe=null;f.hunt=Y.t+99;ok('goes',H.send(f,l));let top=-9;const t0=Y.t,up=await sec(60,()=>{f.foe=null;if(f.q)top=Math.max(top,f.q.y);return f.up&&!f.up.go;});ok('comes up the fire escape',up,[top-l.y,f.up?.i,!!f.climb,f.q&&far(f.q,s)]);out.push('up in '+(Y.t-t0).toFixed(0)+' s');delete Y.mind;f.foe='me';let n=0;const sh=Y.shoot;Y.shoot=(...a)=>{n++;return sh.apply(Y,a);};await sec(8,()=>{f.q&&(f.q.hp=100);});delete Y.shoot;ok('fights on the roof',n>0,[n,far(f.q,P.p),Y.clear(f)]);ok('stays on it',Math.abs(f.q.y-w.y)<.1&&H.on(f.up,f.q),[f.q.y-w.y,B2(l,f.q)]);}
// knocked over, and up again on the roof
Y.mind=()=>{};f.foe=null;f.q.hp=100;f.q.fall({x:0,y:0,z:0},null,null,0,{tone:.2});ok('lies there',await sec(1,()=>!!f.q.rag),0);await sec(14,()=>!f.q.rag&&f.q.pup);ok('gets up where they lay',f.q.pup&&Math.abs(f.q.y-w.y)<.3,[f.q.y-w.y,f.q.state,!!f.up]);
// down
if(f.up){H.down(f);const dn=await sec(70,()=>{f.foe=null;return !f.up;});ok('goes down again',dn&&f.q.y-w.foot.y<.6,[f.up?.i,f.q.y-w.foot.y]);await sec(2);ok('and walks on',!f.q.pup&&Math.abs(f.q.y-W.people.floor(f.q.x,f.q.z))<.2,[f.q.y]);}
// two people, one on a roof
put(g,w.foot.x,w.foot.z);{const p=l.B.world([w.x[1],0,w.z[1]]),s=l.B.world([w.x[1],0,w.z[1]+16]);ok('walls count',W.people.wall(...[l.B.world([0,0,-22]),l.B.world([0,0,22])].flatMap(v=>[v.x,v.z])));ok('sees down over the edge',!H.hid({x:p.x,y:w.y,z:p.z},{x:s.x,y:l.y,z:s.z}));const t=l.B.world([w.x[1],0,w.z[0]-1.5]);ok('not through the roof',H.hid({x:p.x,y:w.y,z:p.z},{x:t.x,y:l.y,z:t.z}));}
// who loses the body up there is in the yard afterwards
put(f,w.foot.x+1,w.foot.z);H.send(f,l);await sec(4,()=>f.up);ok('up again',!!f.up);Y.bare(f);ok('back in the yard',!f.up&&far(f,w.foot)<1.5,[f.x-w.foot.x]);
delete Y.mind;Y.bodies=keep;Y.draw_in=draw;Y.leave();step(30);ok('nothing left',!Y.all.length);return{out,bad};
