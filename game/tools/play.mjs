// node tools/play.mjs name...     Runs tools/play/<name>.js against the game without a browser (tools/node_game.mjs), after tools/play/lib.js.
// PAGE=1 runs it in the built game in a real page instead, drawn for real. ARG='{...}' is handed to the test, LOW=1 plays as a phone.
import fs from'node:fs';import path from'node:path';import{fileURLToPath}from'node:url';
const d=path.join(path.dirname(fileURLToPath(import.meta.url)),'play'),AF=Object.getPrototypeOf(async()=>{}).constructor,codeOf=n=>'const ARG='+(process.env.ARG||'{}')+';\n'+fs.readFileSync(path.join(d,'lib.js'),'utf8')+fs.readFileSync(path.join(d,n+'.js'),'utf8'),code=process.env.PAGE&&codeOf(process.argv[2]);
const say=s=>console.log(s),show=r=>{if(r!==undefined)console.log(typeof r==='string'?r:JSON.stringify(r,null,1));};
if(process.env.PAGE){const{open}=await import('./shot.mjs'),g=await open({w:+process.argv[3]||640,h:+process.argv[4]||360,mobile:!!process.env.LOW});await g.p.exposeFunction('snap',f=>g.shot(f));await g.p.exposeFunction('page',f=>g.p.screenshot({path:f,type:'jpeg',quality:92}));await g.p.exposeFunction('say',say);
  await g.p.evaluate(c=>(new (Object.getPrototypeOf(async()=>{}).constructor)(c))(),code).then(show,e=>console.log('ERR '+(e.stack||e).slice(0,2500)));console.log([...new Set(g.log)].slice(0,16).join('\n'));await g.close();}
else{const{boot}=await import('./node_game.mjs');const t=Date.now();globalThis.say=say;globalThis.snap=()=>{};await boot({low:!!process.env.LOW});console.error('ready in',((Date.now()-t)/1e3).toFixed(1),'s');for(const n of process.argv.slice(2)){console.log('== '+n);const t=Date.now();try{show(await new AF(codeOf(n))());}catch(e){console.log('ERR',e.stack.slice(0,2000));}console.log('== '+n+' took '+((Date.now()-t)/1e3).toFixed(0)+' s');}}
process.exit(0);
