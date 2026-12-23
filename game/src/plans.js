// TEMPORARY stand-in with the agreed interface; the house worker's version replaces it.
import {makeBuilding,STYLES,ROWS,KINDS} from './buildings.js';
const mul=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const AREA={trad:['suburb','colonial'],midcentury:['modern','ranch'],ranch:['ranch'],craftsman:['bungalow','old'],cape:['colonial','lake','bungalow'],colonial:['colonial','old'],dutchc:['colonial','old'],victorian:['old'],tudor:['old','suburb'],spanish:['suburb','ranch'],medit:['suburb','modern'],farm:['farm','suburb'],prairie:['bungalow','modern'],intl:['modern'],contemp:['modern'],log:['lake'],french:['colonial','suburb'],cottage:['lake','bungalow']};
export const PLANS={};
const pal=(w,s)=>({wall:w,trim:s.tc,door:s.dc,roof:s.rc||'#4b4c50',accent:s.dc});
const TINT=['#c9c4b5','#f2f0ea','#8d9aa3','#d8cdb5','#6f7d63','#a65a48','#e6cf86','#5d7386'];
const put=(key,spec,area,pals,w=1)=>{const b=makeBuilding({...spec,rng:mul(key.length*7919+key.charCodeAt(1)*131+key.charCodeAt(key.length-1))});PLANS[key]={spec,e:b.ext,front:b.front??0,gar:b.gar,area,w,pals}};
let q=0;
for(const k in STYLES)for(const m of[0,1])put(k+(m?'_m':''),{type:'house',style:k,mirror:!!m},AREA[k]||['suburb'],[pal(STYLES[k].fc,STYLES[k]),...[0,1,2].map(()=>pal(TINT[q++%TINT.length],STYLES[k]))]);
for(const k in ROWS)put('row_'+k,{type:'row',style:k},['row'],[pal(ROWS[k].fc,ROWS[k])]);
for(const k of KINDS)if(k!=='house'&&k!=='row')put(k,{type:k},[k,...(/church|barn|police|workshop|gas/.test(k)?[]:['shop'])],[{}]);
export const buildPlan=(key,pal,id)=>{const P=PLANS[key],b=makeBuilding({...P.spec,id,rng:mul(key.length*7919+key.charCodeAt(1)*131+key.charCodeAt(key.length-1))});b.id=id;return b};
