// node tools/wallspots.mjs    Writes src/wallspots.js: where a gas meter can stand against a wall and a window can carry an air
// conditioner, for every plan, in the plan's own space, and where its outside doors are. Run it again when plans change shape.
import * as esbuild from'esbuild';import fs from'node:fs';import os from'node:os';import path from'node:path';import{fileURLToPath,pathToFileURL}from'node:url';
const src=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','src'),tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ws-')),'p.mjs');
await esbuild.build({stdin:{contents:"export * from './plans.js';export {PROBE} from './lod.js'",resolveDir:src},bundle:true,outfile:tmp,format:'esm',platform:'neutral'});
const M=await import(pathToFileURL(tmp).href),out={},f=v=>+v.toFixed(3);let ng=0,na=0;
for(const k of Object.keys(M.PLANS)){if(/shed|bandstand/.test(k))continue;const b=M.buildPlan(k,M.PROBE,k),e=M.PLANS[k].e,doors=(b.doors||[]).filter(d=>d.ext&&d.p[1]<1.4).map(d=>[d.p[0]+Math.cos(d.yaw||0)*d.w/2,d.p[2]-Math.sin(d.yaw||0)*d.w/2]);
  const B=b.pieces.map(p=>{const[a,y,c]=p.r||[0,0,0],A=Math.cos(a),U=Math.sin(a),C=Math.cos(y),S=Math.sin(y),E=Math.cos(c),Z=Math.sin(c),m=[[C*E+S*U*Z,S*U*E-C*Z,A*S],[A*Z,A*E,-U],[C*U*Z-S*E,S*Z+C*U*E,A*C]],h=m.map(r=>r.reduce((t,v,i)=>t+Math.abs(v)*p.s[i]/2,0));return{p,lo:p.p.map((v,i)=>v-h[i]),hi:p.p.map((v,i)=>v+h[i])};});
  const free=(lo,hi,skip)=>!B.some(q=>q!==skip&&lo.every((v,i)=>v<q.hi[i]&&hi[i]>q.lo[i]));
  // from outside towards the wall: the first thing met
  const cast=(ax,sg,u,y)=>{let best=-1e9,g=null;for(const q of B){const o=ax?0:2;if(u<q.lo[o]||u>q.hi[o]||y<q.lo[1]||y>q.hi[1])continue;const v=sg>0?q.hi[ax?2:0]:-q.lo[ax?2:0];if(v>best){best=v;g=q.p;}}return[best,g];};
  const R={g:[],a:[],d:doors.map(d=>d.map(f))};
  for(const[ax,sg,yaw]of[[0,1,Math.PI/2],[0,-1,-Math.PI/2],[1,-1,Math.PI]]){const a=ax?e.x0:e.z0,c=ax?e.x1:e.z1,got=[];for(let u=a+.7;u<c-.7;u+=.35){let lo=1e9,hi=-1e9,ok=1;for(const y of[.3,.6,.95,1.25])for(const d of[-.27,0,.27]){const[v,g]=cast(ax,sg,u+d,y);if(!g||g.g||/door|glass/.test(g.snd+g.ck))ok=0;lo=Math.min(lo,v);hi=Math.max(hi,v);}
      if(!ok||hi-lo>.1||ax===0&&hi<2||ax&&hi<2)continue;const at=ax?[u,sg*hi]:[sg*hi,u];if(doors.some(d=>Math.hypot(d[0]-at[0],d[1]-at[1])<1.6))continue;const o=hi+.02,box=ax?[[u-.4,.05,Math.min(sg*o,sg*(o+.9))],[u+.4,1.4,Math.max(sg*o,sg*(o+.9))]]:[[Math.min(sg*o,sg*(o+.9)),.05,u-.4],[Math.max(sg*o,sg*(o+.9)),1.4,u+.4]];if(!free(...box))continue;got.push([f(at[0]),f(at[1]),f(yaw)]);}
    if(got.length){R.g.push(got[got.length*.2|0]);if(got.length>8)R.g.push(got[got.length*.75|0]);}}
  for(const q of B){const p=q.p,s=[q.hi[0]-q.lo[0],q.hi[1]-q.lo[1],q.hi[2]-q.lo[2]];if(!p.g||s[1]<.8||p.r&&(Math.abs(p.r[0])>.05||Math.abs(p.r[2])>.05))continue;const ax=s[2]<s[0]?1:0,w=ax?s[0]:s[2];if(w<.62||w>1.3||q.lo[1]<.95)continue;
    for(const sg of ax?[-1]:[1,-1]){const u=ax?p.p[0]:p.p[2],v=(ax?p.p[2]:p.p[0])*sg+.02,y=q.lo[1]+.01,bx=(o0,o1)=>ax?[[u-.31,y+.06,Math.min(sg*o0,sg*o1)],[u+.31,y+.62,Math.max(sg*o0,sg*o1)]]:[[Math.min(sg*o0,sg*o1),y+.06,u-.31],[Math.max(sg*o0,sg*o1),y+.62,u+.31]];
      if(!free(...bx(v+.13,v+.75)))continue;let yes=0;for(let d=.8;d<3;d+=.4){const[z]=[cast(ax,sg,u,y+.3)[0]];if(z<v+.3)yes=1;}if(!yes)continue;R.a.push(ax?[f(u),f(y),f(sg*v),f(Math.PI)]:[f(sg*v),f(y),f(u),f(sg*Math.PI/2)]);break;}}
  ng+=R.g.length;na+=R.a.length;out[k]=R;}
fs.writeFileSync(path.join(src,'wallspots.js'),'// Made by tools/wallspots.mjs. g: gas meters [x,z,yaw], a: air conditioners [x,sill,z,yaw], d: outside doors [x,z]\nexport const SPOTS='+JSON.stringify(out)+';\n');
console.log(Object.keys(out).length,'plans',ng,'places for a meter',na,'windows');
