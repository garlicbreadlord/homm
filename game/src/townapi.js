// One door to the town, whoever made it. Engine, worker and build tool only read this file.
//   SIZE, heightAt(x,z), groundAt(x,z), ROADS            ground
//   PLAN   roads, drives, lots, areas and painted lines  for the ground renderer
//   LOTS   [{id,plan,pal,x,y,z,yaw,e}]                   buildings; plan is a key of PLANS (plans.js)
//   PROPS  [{x,y,z,yaw,...}] + propPieces(prop)          street furniture, pieces made on demand, same result every time
//   town() {trees,under,lamps,wires,water,kerbs,vehicles,spawn} the rest; lamps[].B is an index into PROPS
import * as world from './world.js';
import * as synth from './synth.js';
import {extras} from './clutterplan.js';
const T=world.TOWN,ok=(T?.lots?.length||0)>=200&&!!T.lots[0].plan;
export const SYNTH=!ok;
const src=ok?world:synth;
export const SIZE=src.SIZE,heightAt=src.heightAt,groundAt=src.groundAt,ROADS=src.ROADS;
export const LOTS=ok?T.lots:synth.lots;
// Fence panels come in steps of size and slope, so that thousands of them share a few hundred shapes.
const step=p=>p.k==='fence'?{...p,tilt:Math.round((p.tilt||0)/.025)*.025}:p;
const real=ok?T.props.filter(p=>world.PROP_KINDS.includes(p.k)).map(step):[],at=(p,o)=>({x:p.p[0],y:p.p[1],z:p.p[2],yaw:p.yaw||0,...o});
export const PROPS=ok?[...real.map(p=>at(p,{src:p})),...T.lamps.map(l=>at(l,{lamp:l})),...extras(world,real).map(p=>at(p,{src:p}))]:synth.props;
export const PLAN=ok?{roads:T.roads,drives:T.drives,decals:T.decals,lots:T.lots,areas:[...T.areas,...T.parking],get marks(){return world.marks();}}:undefined;
export function propPieces(p){if(!ok)return synth.propPieces(p);const o=p.lamp?world.lampPieces(p.lamp,'o'):world.propPieces(p.src,'o'),th=p.lamp?'lamppost':p.src.k;for(const q of o.pieces)q.kind??=th;return o;}
// Everything the drawn map needs: the town as data
export const MAP=ok?T:null;
export const forestAt=ok?world.forestAt:()=>.5,waterD=ok?world.waterD:()=>99,waterY=ok?world.waterTop:()=>null,areaAt=ok?world.areaAt:()=>null,roadAt=ok?world.roadAt:()=>null,lotsNear=ok?world.lotsNear:()=>[];
function*whole(){
  const trees=[],under=[],n=world.CHUNKS;for(let i=0;i<n;i++)for(let j=0;j<n;j++){trees.push(...world.chunkTrees(i,j));under.push(...world.chunkUnder(i,j),...world.chunkCorn(i,j));yield;}
  trees.push(...world.outerTrees());yield;const s=T.spawn;world.wireLines();yield;if(world.kerbSteps)yield*world.kerbSteps();
  return{trees,under,wires:world.wireLines(),kerbs:world.kerbs(),water:T.water,exits:world.exits.map(e=>({w:e.w,pts:Array.from({length:43},(_,i)=>world.beyond(e,i*4.5-1))})),spawn:{x:s.p[0],y:s.p[1]+.05,z:s.p[2],yaw:s.yaw},
    lamps:T.lamps.map((l,i)=>({p:world.lampPieces(l).head,c:l.c,i:l.i*2.3,r:l.r*1.35,on:l.on,B:real.length+i})),
    vehicles:T.cars.map(c=>({kind:c.kind,color:c.color,x:c.p[0],y:c.p[1]+.12,z:c.p[2],yaw:c.yaw,wreck:c.wreck}))};}
let all=null,run=null;export const town=()=>{while(!all)step1();return all;};
function step1(){run??=ok?whole():(function*(){return{trees:synth.trees,under:synth.under,lamps:synth.lamps,wires:synth.wires,vehicles:synth.vehicles,spawn:synth.spawn};})();const r=run.next();if(r.done)all=r.value;}
// The same, a little at a time, so that the page stays alive
export async function load(lap){while(!all){step1();await lap();}return all;}
