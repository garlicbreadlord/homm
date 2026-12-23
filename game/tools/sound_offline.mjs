// node tools/sound_offline.mjs   The real audio graph (panners, filters, reverbs, limiter) in an empty browser page, rendered offline and measured:
// peak, level, brightness, tail, clipped samples, and the share of one CPU core it takes.
import * as esbuild from 'esbuild';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';let pw;try{pw=createRequire(import.meta.url)('playwright');}catch{pw=createRequire('/opt/node22/lib/node_modules/')('playwright');}const browser=await pw.chromium.launch();
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),js=(await esbuild.build({entryPoints:[process.env.SRC||path.join(root,'src/audio.js')],bundle:true,format:'iife',globalName:'A',write:false})).outputFiles[0].text;
const page=await browser.newPage();await page.addScriptTag({content:js});
const r=await page.evaluate(async()=>{const S=A.Sfx,out={};
 const one=async(name,sec,setup)=>{const ctx=new OfflineAudioContext(2,48000*sec,48000),s=new S();await s._setup(ctx);await new Promise(r=>setTimeout(r,900));s.lp=[0,0,0];s.quiet=0;for(let k=0;k<3;k++){setup(s,k===0);await new Promise(r=>setTimeout(r,350));if(k<2){for(const v of[...s.voices])s._drop(v),v.s.disconnect();s._burst=new Map();s._next={};for(const L of s.loops)L.voice=null,L.off=true;s.loops.clear();s.amb={};}}
  const nv=s.voices.length,hr=s.voices.filter(v=>v.hr).length,t=performance.now(),b=await ctx.startRendering(),ms=performance.now()-t,L=b.getChannelData(0),R=b.getChannelData(1);let pk=0,e=0,hi=0,p=0,tail=0,bal=0,clip=0;for(let i=0;i<L.length;i++){const x=(L[i]+R[i])/2;pk=Math.max(pk,Math.abs(L[i]),Math.abs(R[i]));e+=x*x;const d=x-p;p=x;hi+=d*d;if(Math.abs(L[i])>.995)clip++;if(i>.5*48000)tail+=x*x;bal+=R[i]*R[i]-L[i]*L[i];}
  out[name]={voices:nv,hrtf:hr,peak:+pk.toFixed(3),rmsdB:+(10*Math.log10(e/L.length+1e-12)).toFixed(1),bright:+(Math.sqrt(hi/(e+1e-12))*48000/6.283).toFixed(0),tailShare:+(tail/(e+1e-12)).toFixed(3),clip,cpu:+(ms/sec/10).toFixed(2)+'%'};s.worker?.terminate();};
 const p=[4,0,-4];
 await one('brick outdoors',3,s=>s.breakSnd('brick','m',{p}));
 await one('brick far 60 m',3,s=>s.breakSnd('brick','m',{p:[60,0,-20]}));
 await one('brick next house',3,s=>s.breakSnd('brick','m',{p,occl:.75}));
 await one('brick next room',3,s=>{s.indoors=1;s.sendOut.gain.value=.03;s.vol=40;s._rooms?.(0);s.breakSnd('brick','m',{p,occl:.4});});
 await one('hit in closet',3,s=>{s.indoors=1;s.vol=8;s.sendOut.gain.value=.03;s._rooms?.(0);s.impact('wood',1,{p,size:1});});
 await one('hit in living room',3,s=>{s.indoors=1;s.vol=70;s.sendOut.gain.value=.03;s._rooms?.(0);s.impact('wood',1,{p,size:1});});
 await one('hit in church',3,s=>{s.indoors=1;s.vol=1800;s.sendOut.gain.value=.03;s._rooms?.(0);s.impact('wood',1,{p,size:1});});
 await one('rain outside',3,s=>s.ambience({rain:1,indoors:0,trees:0,town:0,wind:0,meadow:0}));
 await one('rain under roof',3,s=>{s.indoors=1;s.ambience({rain:1,indoors:1,trees:0,town:0,wind:0,meadow:0});});
 await one('everything at once',4,s=>{let i=0;for(const m of S.materials)for(const z of['s','m','l'])s.play('break_'+m+'_'+z,{p:[Math.sin(i)*6,0,Math.cos(i++)*6]});});
 return out;});
console.log(Object.entries(r).map(([k,v])=>k.padEnd(20)+JSON.stringify(v)).join('\n'));
await browser.close();
