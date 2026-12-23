// node tools/shot.mjs out-dir [name...]  Renders fixed viewpoints with the draw loop stopped.
import{createRequire}from'node:module';import http from'node:http';import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const require=createRequire(import.meta.url);let pw;try{pw=require('playwright');}catch{pw=createRequire('/opt/node22/lib/node_modules/')('playwright');}
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),dist=path.join(root,process.env.DIST||'dist');
const MT={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png'};
export async function open({w=960,h=540,mobile=false}={}){
  const srv=http.createServer((q,r)=>{const f=path.join(dist,decodeURIComponent(q.url.split(/[?#]/)[0]).replace(/\/$/,'/index.html'));if(!f.startsWith(dist)||!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200,{'content-type':MT[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});await new Promise(r=>srv.listen(0,r));
  const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile}),p=await c.newPage(),log=[];
  p.on('console',m=>{const t=m.text();if(!/GPU stall|GL Driver/.test(t))log.push(m.type()+': '+t.slice(0,1500));});p.on('pageerror',e=>log.push('pageerror: '+e.stack));
  await p.goto(`http://localhost:${srv.address().port}/index.html#test`);const t0=Date.now();
  while(Date.now()-t0<240000){const s=await p.evaluate(()=>globalThis.W_?.ready?1:globalThis.W_?.error||0);if(s===1)break;if(s){log.push('boot failed: '+s);break;}await new Promise(r=>setTimeout(r,400));}
  console.error('ready in',((Date.now()-t0)/1000).toFixed(1),'s');await p.evaluate(()=>{GAME.start();document.getElementById('ui').style.visibility=globalThis.SHOWUI?'':'hidden';}).catch(()=>{});
  const shot=async f=>{const d=await p.evaluate(()=>{GAME.render();return document.getElementById('view').toDataURL('image/jpeg',.93);});fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'));};
  return{p,log,shot,close:async()=>{await b.close();srv.close();}};}
if(process.argv[1]===fileURLToPath(import.meta.url)){const out=process.argv[2]||path.join(root,'.shots');fs.mkdirSync(out,{recursive:true});const views=JSON.parse(fs.readFileSync(process.env.VIEWS||path.join(root,'tools','views.json'))),only=process.argv.slice(3),g=await open({w:+process.env.W||960,h:+process.env.H||540});
  for(const v of views){if(only.length&&!only.includes(v.name))continue;const t=Date.now();const st=await g.p.evaluate(async v=>{GAME.setTime(v.time||'day');GAME.setWeather(v.weather||'clear');GAME.torch(!!v.torch);if(v.js)eval(v.js);if(v.at)GAME.teleport(v.at[0],v.at[1],0,v.at[2]);GAME.look(v.yaw||0,v.pitch||0);GAME.step(1/60,1);await GAME.settleWorld();GAME.select(v.item||'none');GAME.step(1/60,v.steps||12);GAME.look(v.yaw??0,v.pitch||0);GAME.step(1/60,2);GAME.settle();return GAME.stats();},v).catch(e=>String(e));await g.shot(path.join(out,v.name+'.jpg')).catch(e=>g.log.push(String(e)));console.log(v.name,((Date.now()-t)/1000).toFixed(1)+'s',JSON.stringify(st));}
  console.log([...new Set(g.log)].slice(0,20).join('\n'));await g.close();}
