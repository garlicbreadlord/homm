// One door to the town, whoever made it. Engine, worker and build tool only read this file.
//   SIZE, heightAt(x,z), groundAt(x,z), ROADS            ground
//   PLAN   roads, drives, lots, areas and painted lines  for the ground renderer
//   LOTS   [{id,plan,pal,x,y,z,yaw,e}]                   buildings; plan is a key of PLANS (plans.js)
//   PROPS  [{x,y,z,yaw,...}] + propPieces(prop)          street furniture, pieces made on demand, same result every time
//   town() {trees,under,lamps,wires,water,kerbs,vehicles,spawn} the rest; lamps[].B is an index into PROPS
import * as world from './world.js';
import {SPEC} from './maps/index.js';
import * as synth from './synth.js';
import {bridgeAt,deckAt} from './town.js';
import {extras} from './clutterplan.js';
const PI=Math.PI,H2=PI/2;const T=world.TOWN,ok=(T?.lots?.length||0)>=(SPEC?1:200)&&!!T.lots[0].plan;
export const SYNTH=!ok;
const src=ok?world:synth;
export const SIZE=src.SIZE,heightAt=src.heightAt,ROADS=src.ROADS;
// Army camp on open ground beside the road to the dairy. It is laid over the finished town, so nothing else moves. [kind, right, back, turn]
export const CAMP=ok&&!SPEC?{x:-90,z:-556,w:27,d:19,name:'Army Camp',cars:[['tank',-19,-6,PI],['tank',-12.5,-6,PI,1],['apc',-6,-6,PI],['cargo',0,-6,PI],['jeep',5,-6.6,PI],['jeep',9,-6.6,PI,1],['heli',17,2,2.6]],
  props:[['armytent',-17,11,PI],['armytent',-10,11,PI],['armytent',-3,11,PI],['flagpole',4,10,0],['ammocrates',8,11,.1],['ammocrates',-22,4,H2],['sandbags',-5,-17.5,0],['sandbags',-8.4,-17.3,.1],['sandbags',5,-17.5,0],['sandbags',8.4,-17.3,-.1],['sandbags',25,-14,H2],['barrier',3.6,-19.5,.5],['campfire',-6.5,5.4,0],['logseat',-8.6,5.6,H2],['logseat',-4.4,5.6,H2]]}:null;
const inCamp=(x,z,m=0)=>CAMP&&(Math.abs(x-CAMP.x)<CAMP.w+m&&Math.abs(z-CAMP.z)<CAMP.d+m||Math.abs(x-CAMP.x)<3.4+m&&z<CAMP.z&&z>CAMP.z-37);
export const groundAt=ok?(x,z)=>{const g=src.groundAt(x,z);if(!inCamp(x,z)||g.a>.3)return g;const n=.5+.5*Math.sin(x*.7+Math.sin(z*.9)*2)*Math.sin(z*.8+1.3);return{...g,r:.45+.45*n,d:.55-.4*n,f:0,g:.12*n,l:0,w:0};}:src.groundAt;
export const LOTS=ok?T.lots:synth.lots;
// Fence panels come in steps of size and slope, so that thousands of them share a few hundred shapes.
const step=p=>p.k==='fence'?{...p,tilt:Math.round((p.tilt||0)/.025)*.025}:p;
const real=ok?T.props.filter(p=>world.PROP_KINDS.includes(p.k)).map(step):[],at=(p,o)=>({x:p.p[0],y:p.p[1],z:p.p[2],yaw:p.yaw||0,...o});
export const PROPS=ok?[...real.map(p=>at(p,{src:p})),...T.lamps.map(l=>at(l,{lamp:l})),...extras(world,real).map(p=>at(p,{src:p})),...(CAMP?.props||[]).filter(p=>world.PROP_KINDS.includes(p[0])).map(([k,x,z,yaw])=>{const X=CAMP.x+x,Z=CAMP.z+z,p=[X,heightAt(X,Z),Z];return at({p,yaw},{src:{k,p,yaw}});})]:synth.props;
export const PLAN=ok?{roads:T.roads,drives:T.drives,decals:T.decals,lots:T.lots,paved:T.paved,areas:[...T.areas,...T.parking],get marks(){return world.marks();}}:undefined;
export function propPieces(p){if(!ok)return synth.propPieces(p);const o=p.lamp?world.lampPieces(p.lamp,'o'):world.propPieces(p.src,'o'),th=p.lamp?'lamppost':p.src.k;for(const q of o.pieces)q.kind??=th;return o;}
// Everything the drawn map needs: the town as data
export const DESERT=ok?world.DESERT:{x:0,z:0,r:0},desertD=ok?world.desertD:()=>99;
export const MAP=ok?Object.assign(T,{camp:CAMP,desert:DESERT}):null;
export const deckY=ok?(x,z)=>bridgeAt(x,z,-.3)?deckAt(x,z):-1e9:()=>-1e9; // the road over a creek, not the creek
export const forestAt=ok?world.forestAt:()=>.5,waterD=ok?world.waterD:()=>99,waterY=ok?world.waterTop:()=>null,areaAt=ok?world.areaAt:()=>null,roadAt=ok?world.roadAt:()=>null,lotsNear=ok?world.lotsNear:()=>[];
function*whole(){
  const trees=[],under=[],n=world.CHUNKS;for(let i=0;i<n;i++)for(let j=0;j<n;j++){trees.push(...world.chunkTrees(i,j));under.push(...world.chunkUnder(i,j),...world.chunkCorn(i,j));yield;}
  trees.push(...world.outerTrees());yield;const s=T.spawn;world.wireLines();yield;if(world.kerbSteps)yield*world.kerbSteps();
  if(CAMP){const o=q=>!inCamp(q.x,q.z,3);for(const l of[trees,under]){let n=0;for(const q of l)if(o(q))l[n++]=q;l.length=n;}}
  if(SPEC?.snow){let n=0;for(const q of under)if(/rock|log|stump|deadBranch|reed/.test(q.k)||/bush|shrub|hedge|yew|box/.test(q.k)&&(q.x*7.3+q.z*3.1)%1>.35)under[n++]=q;under.length=n;} // what is green and low lies under the snow
  return{trees,under,wires:world.wireLines(),kerbs:world.kerbs(),water:T.water,exits:world.exits.map(e=>({w:e.w,pts:Array.from({length:43},(_,i)=>world.beyond(e,i*4.5-1))})),spawn:{x:s.p[0],y:s.p[1]+.05,z:s.p[2],yaw:s.yaw},
    lamps:T.lamps.map((l,i)=>({p:world.lampPieces(l).head,c:l.c,i:l.i*2.3,r:l.r*1.35,on:l.on,B:real.length+i})),
    vehicles:T.cars.map(c=>({kind:c.kind,color:c.color,own:c.own,x:c.p[0],y:c.p[1]+.12,z:c.p[2],yaw:c.yaw,wreck:c.wreck})).concat((CAMP?.cars||[]).map(([kind,x,z,yaw,sand])=>({kind,color:sand?'#a08a62':'#4d5138',x:CAMP.x+x,y:heightAt(CAMP.x+x,CAMP.z+z)+.12,z:CAMP.z+z,yaw})))};}
let all=null,run=null;export const town=()=>{while(!all)step1();return all;};
function step1(){run??=ok?whole():(function*(){return{trees:synth.trees,under:synth.under,lamps:synth.lamps,wires:synth.wires,vehicles:synth.vehicles,spawn:synth.spawn};})();const r=run.next();if(r.done)all=r.value;}
// The same, a little at a time, so that the page stays alive
export async function load(lap){while(!all){step1();await lap();}return all;}
