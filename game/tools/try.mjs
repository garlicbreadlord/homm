// node tools/try.mjs file.js [w h]  Boots the built game headless and runs the file's async body in the page (d = shot helper).
import fs from'node:fs';import{open}from'./shot.mjs';
const g=await open({w:+process.argv[3]||480,h:+process.argv[4]||270,mobile:!!process.env.MOBILE});const code=fs.readFileSync(process.argv[2],'utf8');
const r=await g.p.evaluate(c=>(new (Object.getPrototypeOf(async()=>{}).constructor)(c))(),code).catch(e=>'ERR '+(e.stack||e).slice(0,2500));console.log(typeof r==='string'?r:JSON.stringify(r,null,1));
if(process.env.SHOT)await g.shot(process.env.SHOT);console.log([...new Set(g.log)].slice(0,16).join('\n'));await g.close();
