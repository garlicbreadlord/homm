// Photographs of everything in the toolbox, taken of the real models in the game's own light (tools/pics.mjs, tools/pack_pics.py).
//   pic(id)   a new <i class="pic"> that shows it at 4:3 in whatever size its box has, or null when there is no photograph
//   has(id)   whether there is one
// There are four sheets in all, and the browser only fetches a sheet when something out of it is first on the page.
import{SHEETS}from'./piclist.js';
const AT=new Map();for(const[tab,S]of Object.entries(SHEETS))S.ids.forEach((id,i)=>{if(!AT.has(id))AT.set(id,[tab,S,i]);});
const url=tab=>{const f=`models/icons_${tab}.webp`;return globalThis.__EMBED?.[f]||f;};
export const has=id=>AT.has(id);
export function pic(id){const a=AT.get(id);if(!a||typeof document==='undefined')return null;const[tab,S,i]=a,e=document.createElement('i');e.className='pic';const c=i%S.cols,r=i/S.cols|0,s=e.style;
  s.backgroundImage=`url("${url(tab)}")`;s.backgroundSize=`${S.cols*100}% ${S.rows*100}%`;s.backgroundPosition=`${S.cols>1?c/(S.cols-1)*100:0}% ${S.rows>1?r/(S.rows-1)*100:0}%`;return e;}
