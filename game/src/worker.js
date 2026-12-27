// Generates building plans off the main thread, and rebuilds the distant mesh of a damaged building.
import {PROBE,pack,graph,shell,farShell,encode} from './lod.js';
import {buildPlan} from './plans.js';
import {bake} from './bake.js';
import {floorplan} from './inside.js';
const C=new Map();
function plan(key){let b=C.get(key);if(b){C.delete(key);C.set(key,b);return b;}b=buildPlan(key,PROBE,key);
  // Upper stair flights hang low over the flight below them: trim the risers so a person fits under
  for(const p of b.pieces)if(p.sup==='floor'&&p.m==='painted_wood'&&p.s[1]>.32&&p.s[2]<.3&&p.p[1]>2.2){const top=p.p[1]+p.s[1]/2;p.s=[p.s[0],.3,p.s[2]];p.p=[p.p[0],top-.15,p.p[2]];}
  C.set(key,b);if(C.size>8)C.delete(C.keys().next().value);return b;}
export function template(key,send){const b=plan(key),ps=b.pieces,P=pack(ps),G=graph(ps),grp={},tx=[];let r=0;
  ps.forEach((p,i)=>{if(p.grp)(grp[p.grp]||(grp[p.grp]=[])).push(i);if(p.txt)tx.push(i);r=Math.max(r,Math.hypot(p.p[0],p.p[2])+Math.max(p.s[0],p.s[2])*.6);});
  const{pieces,...m}=b,meta={};for(const k of['id','kind','w','d','h','rooms','lights','extLights','doors','use','solidRamps','ext','front','ridgeH','name'])if(m[k]!==undefined)meta[k]=m[k];
  const N=150,parts=Math.ceil(ps.length/N);send({t:'tpl',key,n:ps.length,parts,meta,grp,tx,r:r+1.5,P,G},[P.D.buffer,P.role.buffer,P.blk.buffer,P.slot.buffer,P.order.buffer,G.bb.buffer,G.st.buffer,G.no.buffer,G.N.buffer,G.ro.buffer,G.R.buffer,G.base.buffer]);
  for(let i=0;i<parts;i++)send({t:'ps',key,i,ps:ps.slice(i*N,i*N+N)},[]);}
export function hurt(m){const b=plan(m.key),ps=b.pieces.filter((p,i)=>!m.dead[i]),q=shell(ps,{inside:1,doors:(b.doors||[]).map((d,i)=>({...d,dead:m.doors[i]}))}),mid=encode(q),far=encode(b.h>30?farShell(q,280,.36):farShell(q));return{t:'mesh',id:m.id,v:m.v,mid,far};}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)onmessage=e=>{const m=e.data;try{if(m.t==='plan')template(m.key,(o,t)=>postMessage(o,t));else if(m.t==='light'){const o=bake(m);postMessage({t:'light',id:m.id,...o},[o.a.buffer,o.b.buffer]);}else if(m.t==='nav'){const t=performance.now();try{const nav=floorplan(plan(m.key).pieces,m.ramps,m.dead,m.ext,m.top);postMessage({t:'nav',id:m.id,key:m.key,nav,ms:performance.now()-t});}catch(x){postMessage({t:'nav',id:m.id,key:m.key,e:String(x.stack||x)});}}else if(m.t==='mesh'){const o=hurt(m);postMessage(o,[o.mid.buffer,o.far.buffer]);}}catch(x){postMessage({t:'err',key:m.key,id:m.id,e:String(x.stack||x)});}};
