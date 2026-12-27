// node tools/ui_pics.mjs out-dir [name...]   Pictures of every screen of the interface in the built game, the ones while it loads included. W=1600 H=900
import fs from'node:fs';globalThis.SHOWUI=1;const{open}=await import('./shot.mjs');const out=process.argv[2]||'/tmp/ui',only=process.argv.slice(3);fs.mkdirSync(out,{recursive:true});
const early=async p=>{const s=async n=>p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:88,timeout:120000}).catch(e=>console.log('no '+n,String(e).slice(0,120)));await p.waitForSelector('.p-free',{timeout:60000});await p.waitForTimeout(700);await s('title_loading');
  await p.evaluate(()=>document.querySelector('[data-r=play]').click());await p.waitForTimeout(1500);await s('loading');await p.evaluate(()=>{document.querySelector('.load').style.setProperty('--dev','.6');});await p.waitForTimeout(1500);await s('loading_60');};
const g=await open({w:+process.env.W||1600,h:+process.env.H||900,early:only.length&&!only.includes('early')?null:early}),p=g.p,ev=(f,a)=>p.evaluate(f,a),pic=async n=>{if(only.length&&!only.includes(n))return;if(await ev(()=>W_.ui.playing))await ev(()=>GAME.render());await p.waitForTimeout(500);await p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:88,timeout:150000});console.log(n);};
try{
await ev(()=>{W_.ui.toTitle();W_.ui.ready({mode:'story'});});await pic('ready');await ev(()=>{W_.ui.$.ready.hidden=true;W_.ui.setStory({chapters:['The empty bed','A wet road','Two suns','The other side'],open:3,at:2});});await pic('title');
for(const n of['story','worlds','maps','friends','controls','credits']){await ev(n=>W_.ui.page(n),n);await p.waitForTimeout(200);await pic('page_'+n);await ev(n=>W_.ui.page(n),n);}
await ev(()=>W_.ui.openMenu('settings'));await pic('title_settings');await ev(()=>W_.ui.closeMenu());
await ev(async()=>{const s=W_.town.spawn;W_.ui.start();GAME.teleport(s.x,s.z,s.yaw);GAME.step(1/60,4);await GAME.settleWorld(20000);W_.ui.selectSlot(5);GAME.step(1/60,40);});await pic('game');
await ev(()=>{const u=W_.ui;u.setGoal('Find out where Wren went','Look for her bicycle by the lake');u.toast('You found 3 pieces of wood');u.subtitle('Morning. You look like you slept in a hedge.');u.setPrompt({key:'F',label:'Open the door'});W_.store.list?.();});await pic('game_words');console.log(await ev(()=>['.sub','.toasts','.ammo','.myhp'].map(s=>{const e=document.querySelector(s),r=e.getBoundingClientRect();return s+' '+[r.x,r.y,r.right,r.bottom].map(v=>v|0)+' '+getComputedStyle(e).bottom+' '+e.className;}).join(' | ')));
await ev(()=>{W_.ui.setGoal(null);W_.ui.openMenu('weapons');});await pic('toolbox');for(const t of['vehicles','props','drugs','world','graphics','settings']){await ev(t=>W_.ui.setTab(t),t);await p.waitForTimeout(700);await pic('toolbox_'+t);}await ev(()=>W_.ui.closeMenu(true));
for(const d of['joint','lsd','meth']){await ev(d=>{const u=W_.ui;u.slots[8]=u.items.find(i=>i.id==='d_'+d);u.selectSlot(8);GAME.step(1/60,40);},d);await pic('held_'+d);}await ev(()=>{const u=W_.ui;u.slots[8]=null;u.selectSlot(5);GAME.step(1/60,40);});
await ev(()=>W_.ui.setPaused(true));await pic('pause');await ev(()=>W_.ui.setPaused(false));
await ev(()=>W_.craft.toggle(true));await pic('craft');await ev(()=>W_.craft.toggle(false));
await ev(()=>{W_.ui.setTalk('Hale','Keep it under thirty on this street, and we will get along fine.');});await pic('talk');await ev(()=>W_.ui.setTalk());
await ev(()=>{const P=W_.player,v=GAME.addCar('sedan',null,P.p.x-Math.sin(P.yaw)*5,P.p.z-Math.cos(P.yaw)*5,P.yaw);GAME.step(1/60,60);GAME.enterCar(v);GAME.step(1/60,40);});await pic('drive');
}catch(e){console.log('ERR',String(e.stack||e).slice(0,800));}
console.log([...new Set(g.log)].slice(0,12).join('\n'));await g.close();process.exit(0);
