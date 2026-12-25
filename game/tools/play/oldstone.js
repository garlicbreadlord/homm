// The story's stones: the cracks run on with the damage, the hum stops with the stone, and the last one falls into pieces that come to rest on the ground.
const o={bad:[]},ok=(t,c,x)=>{if(!c)o.bad.push(t+(x!==undefined?' '+JSON.stringify(x):''));},S=W.story,u=W.ui;W.creatures.max=0;W.animals.hold=1e9;
const loops=[],raw=W.sfxRaw,was=raw.loop.bind(raw);raw.loop=(n,p)=>{const l=was(n,p)||{set(){},stop(){}},stop=l.stop?.bind(l);if(n==='stone_hum'){l.live=1;l.stop=t=>{l.live=0;stop?.(t);};loops.push(l);}return l;};
u.start('story',5);for(let i=0;i<80&&!(S.ch===5&&S.step&&S.things.length);i++){step(4);await sleep(40);}S.wt=1e9;
const q=S.things.find(t=>t.kind==='heart'),r=q.rock,shown=()=>r.lines.geometry.drawRange.count,hit=d=>S.hurtStone(q,d,q.g.position.clone().setY(q.y+1.5));step(20);
ok('cracks were laid',r.n>200,r.n);ok('hums',loops.filter(l=>l.live).length===1,loops.length);const a=shown();hit(160);step(60);const b=shown();ok('cracks run on',b>a*1.4,[a,b]);ok('still there',!q.broken&&r.b.visible);
hit(200);step(1);ok('falls apart',q.broken&&r.bits&&!r.b.visible);ok('quiet',!loops.some(l=>l.live));for(let i=0;i<30;i++){S.lines=null;r.update(1/20,0);}for(let i=0;i<60;i++)r.update(1/20,0);
const w=q.g.rotation.y;for(const p of r.list){const f=W.ter.h(q.x+p.x*Math.cos(w)+p.z*Math.sin(w),q.z-p.x*Math.sin(w)+p.z*Math.cos(w))-q.y;ok('a piece lies on the ground',Math.abs(p.y-f-p.r)<.06&&hyp(p.x,p.z)<7,[p.y,f,p.r]);}
const n=W.scene.children.length;S.stop();step(5);ok('gone with the story',!S.things.length&&W.scene.children.length<n);
// Wren's splinter in the woods uses the same rock and is cleared away again
W.stone.got=0;S.save.done=true;W.stone.show(true);ok('the splinter lies there',W.stone.g?.parent);W.stone.show(false);ok('and goes',!W.stone.g&&!W.stone.rock);S.save.done=false;
return o;
