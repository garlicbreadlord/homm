// Building plans that lots share. Same key, same geometry, always. The palette only changes colours.
import {makeBuilding,STYLES,ROWS,KINDS} from './buildings.js';
const mul=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const PLANS={};
for(const s of Object.keys(STYLES)){PLANS[s]={type:'house',style:s,seed:11};PLANS[s+'_m']={type:'house',style:s,mirror:true,seed:29};}
for(const s of Object.keys(ROWS))PLANS['row_'+s]={type:'row',style:s,seed:5};
for(const k of KINDS)if(k!=='house'&&k!=='row')PLANS[k]={type:k,seed:3};
export function buildPlan(key,pal,id=key){const sp=PLANS[key],b=makeBuilding({...sp,id,rng:mul(sp.seed*7919+key.length)}),S=sp.type==='house'?STYLES[sp.style]:null;
  if(S)for(const p of b.pieces){if(p.in||p.g)continue;if(!p.ck){if(p.c===S.c&&p.m===S.m)p.ck='wall';else if(p.c===S.t&&/trim|wall/.test(p.sup||''))p.ck='trim';else if(p.c===S.rc&&p.m===S.rk)p.ck='roof';}if(p.ck&&pal?.[p.ck])p.c=pal[p.ck];}
  if(S)for(const d of b.doors)if(d.ext&&d.c===S.d){d.ck='door';if(pal?.door)d.c=pal.door;}
  return b;}
