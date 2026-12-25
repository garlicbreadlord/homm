// The graphics settings, in a real page: node tools/graphics_check.mjs
import{open}from'./shot.mjs';
const g=await open({w:960,h:540});console.log(await g.p.evaluate(async()=>{const W=W_,step=n=>GAME.step(1/60,n);GAME.setTime('day');step(2);
const bad=[],ui=W.ui,S=(k,v)=>{ui.setVal('settings.'+k,v);step(3);},ok=(c,t)=>{if(!c)bad.push(t);};
const real=!!ui.root.querySelector,pressed=k=>ui.root.querySelector(`[data-set="settings.${k}"][aria-pressed=true]`)?.dataset.v;
S('quality','low');const low={...W.gfx};ok(low.gShadow==='low'&&low.gScale===.7,'low');if(real)ok(pressed('gShadow')==='low','shown low');
S('gShadow','off');ok(W.dl.off,'off');W.dl.moving=2;const a=W.dl.cas.map(k=>k.age);step(20);ok(W.dl.cas.every((k,i)=>k.age===a[i]),'still redrawn');ok((!real||pressed('gShadow')==='off')&&W.gfx.gScale===.7,'others kept');
S('gScale',.5);ok(W.post.w<(globalThis.innerWidth||1280)*.6,'scale '+W.post.w);S('gPlants','min');ok(W.ter.rings[1].off,'grass');S('gGlow','off');ok(W.post.bare,'glow');
S('quality','high');ok(!W.dl.off&&!W.ter.rings[1].off&&!W.post.bare&&W.gfx.gScale===1&&W.gfx.gPlants==='high','level resets all');step(10);ok(W.dl.cas[0].age<20,'shadows back');
S('quality','auto');ok(W.auto,'auto');S('gShadow','off');ok(W.auto&&W.dl.off,'auto keeps own choice');W.adapt.to(.8,2);ok(W.dl.off,'after a step of auto');
S('quality','medium');return JSON.stringify({bad,low});
}),g.log.slice(0,5));await g.close();
