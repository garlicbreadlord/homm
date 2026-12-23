// node tools/page_check.mjs out-dir [hands|views|session]   Drives the built game in a real page with real keys and mouse, and takes pictures with the HUD on.
import fs from'node:fs';globalThis.SHOWUI=1;const{open}=await import('./shot.mjs');const out=process.argv[2]||'/tmp/page',part=process.argv[3]||'menu',W=+process.env.W||960,H=+process.env.H||540;fs.mkdirSync(out,{recursive:true});
const g=await open({w:W,h:H}),p=g.p,t0=Date.now(),say=s=>console.log(((Date.now()-t0)/1e3).toFixed(0)+'s',s),k=p.keyboard,m=p.mouse;
const pic=async n=>{await p.evaluate(()=>GAME.render());await p.screenshot({path:out+'/'+n+'.jpg',type:'jpeg',quality:88,timeout:60000});say('picture '+n);},step=(n,dt=1/60)=>p.evaluate(([n,dt])=>GAME.step(dt,n),[n,dt]),state=()=>p.evaluate(()=>{const P=GAME.W.player;return{x:+P.p.x.toFixed(1),y:+P.p.y.toFixed(1),z:+P.p.z.toFixed(1),hp:P.hp,car:GAME.W.player.car?.kind||GAME.W.car?.kind||null,vis:[...document.querySelectorAll('[data-r]')].filter(e=>!e.hidden&&e.offsetParent&&/title|menu|hud|dash|prompt|pause/.test(e.dataset.r)).map(e=>e.dataset.r)};});
const click=async s=>{const b=await p.locator(s).first().boundingBox();await m.click(b.x+b.width/2,b.y+b.height/2);};if(part!=='menu')await p.evaluate(()=>GAME.start());
await p.evaluate(()=>{document.getElementById('ui').style.visibility='';});
try{
if(part==='menu'){await pic('title');await click('[data-r=play]');await step(3);await p.evaluate(()=>GAME.settleWorld(20000));await step(20);say(JSON.stringify(await state()));await pic('start');
  await k.press('Tab');await step(2);say(JSON.stringify(await state()));await pic('menu');const tabs=await p.$$eval('[data-r=menu] [data-tab]',e=>e.filter(x=>x.offsetParent).map(x=>x.dataset.tab));say('tabs '+tabs);
  for(const t of[...new Set(tabs)]){await click(`[data-r=menu] [data-tab="${t}"]`);await pic('tab_'+t);}
  await k.press('Tab');await step(2);say(JSON.stringify(await state()));}
if(part==='hands'){await p.evaluate(()=>{const s=W_.town.spawn;GAME.teleport(s.x,s.z,s.yaw);GAME.look(s.yaw,0);GAME.step(1/60,1);return GAME.settleWorld(20000);});
  for(const id of(process.argv[4]||'hands,pistol,revolver,rifle,shotgun,smg,launcher,grenade,hammer,axe,crowbar,flashlight').split(',')){await p.evaluate(id=>{GAME.select(id);GAME.step(1/60,40);},id);await pic('v_'+id);await p.evaluate(()=>{GAME.fire();GAME.step(1/60,/hammer|axe|crowbar|hands/.test(GAME.W.item?.id||'')?9:3);});await pic('f_'+id);await step(40);}}
}catch(e){say('ERR '+(e.stack||e).slice(0,1500));}
console.log('LOG',[...new Set(g.log)].slice(0,16).join('\n'));await g.close();process.exit(0);
