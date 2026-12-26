// What grows in the concrete tubs of the streets: a low bush and real flowers from flora.js, drawn with all other low plants.
//   grow()          more plants for Scatter.under; under snow only a small evergreen stays
//   new Tubs(W)     a broken tub takes its plants with it, and they are back when it is mended
import {PROPS} from './townapi.js';
import {SPEC} from './maps/index.js';
const {sin,cos,hypot}=Math,COL=[2,3,1]; // red, yellow, violet
export function grow(){const L=[],put=(p,k,a,q,s,v,o)=>L.push({k,x:p.x+sin(a)*q,z:p.z+cos(a)*q,s,v,yaw:a*3.7,up:.45,tub:1,...o});
  for(const p of PROPS){if(p.src?.k!=='planter')continue;const t=(p.x*3.1+p.z*7.7)%6.28;
    if(SPEC?.snow){put(p,'boxwood',t,.05,.62,0,{sy:1.15});continue;}
    for(let i=0;i<2;i++)put(p,'boxwood',t+i*3.14,.2,.46+.06*i,0,{sy:.7});
    for(let i=0;i<5;i++)put(p,'flower',t+.8+i*1.2566,.27+.06*(i%2),.78+.08*(i%3),i===4?0:COL[(p.src.v||0)%3]);}
  return L;}
export class Tubs{
  constructor(W){this.W=W;this.k=0;this.off=new Map();}
  sets(){return this.S||(this.S=this.W.scat.sets.map(S=>({S,l:S.list.flatMap((u,i)=>u.tub?[i]:[])})).filter(q=>q.l.length));}
  update(){if(++this.k%15)return;for(const B of this.W.buildings){if(!B.isProp||!B.ready||B.rec?.p?.src?.k!=='planter')continue;const bad=!!(B.out||B.dead&&B.dead.some(v=>v)),key=B.x+','+B.z;if(bad===this.off.has(key))continue;if(bad)this.hide(B,key);else this.back(key);}}
  hide(B,key){const was=[];for(const{S,l}of this.sets())for(const i of l){const o=i*16;if(hypot(S.M[o+12]-B.x,S.M[o+14]-B.z)>.6)continue;was.push([S.M,o,S.M.slice(o,o+12)]);S.M.fill(0,o,o+12);}this.off.set(key,was);this.W.scat.last[0]=1e9;}
  back(key){for(const[M,o,a]of this.off.get(key))M.set(a,o);this.off.delete(key);this.W.scat.last[0]=1e9;}
}
