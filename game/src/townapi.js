// One door to the town, whoever made it. Engine, worker and build tool only read this file.
//   SIZE, heightAt(x,z), groundAt(x,z), ROADS            ground
//   LOTS   [{id,plan,pal,x,y,z,yaw,e}]                   buildings; plan is a key of PLANS (plans.js)
//   PROPS  [{x,y,z,yaw,...}] + propPieces(prop)          street furniture, pieces made on demand, same result every time
//   town() {trees,under,lamps,wires,pond,vehicles,spawn} the rest; lamps[].B is an index into PROPS
import * as world from './world.js';
import * as real from './town.js';
import * as synth from './synth.js';
const has=(m,k)=>m[k]; // exports that may not exist yet
const ok=(real.TOWN?.lots?.length||0)>=200&&!!real.TOWN.lots[0].plan;
export const SYNTH=!ok;
const src=ok?world:synth;
export const SIZE=ok?world.SIZE:synth.SIZE,heightAt=src.heightAt,groundAt=src.groundAt,ROADS=src.ROADS;
export const LOTS=ok?real.TOWN.lots:synth.lots;
let T=null;export const town=()=>T||(T=ok?world.makeTown():{trees:synth.trees,under:synth.under,lamps:synth.lamps,wires:synth.wires,vehicles:synth.vehicles,spawn:synth.spawn,props:synth.props});
export const PROPS=ok?(has(world,'PROPS')||real.TOWN.props&&(has(world,'propPieces')||has(real,'propPieces'))&&real.TOWN.props||town().props):synth.props;
const pp=ok?has(world,'propPieces')||has(real,'propPieces'):synth.propPieces;
export const propPieces=p=>{if(p.pieces)return{pieces:p.pieces,lights:p.lights||[],use:p.use||[]};const o=pp(p);return{pieces:o.pieces||o.ps,lights:o.lights||o.L||[],use:o.use||[]};};
