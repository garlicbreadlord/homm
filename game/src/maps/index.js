// Which map is running. Hollow Pine, the first map, is written out in town.js; every other map is a file in this folder that
// town.js asks for its roads, lots, water, land and street furniture. The page sets globalThis.__MAP before app.js loads
// (index.html), the build tool and the node tests use the MAP variable. A map is chosen once: changing it loads the page again.
import {city} from './city.js';
import {snow} from './snow.js';
import {harbor} from './harbor.js';
import {medieval} from './medieval.js';
import {japan} from './japan.js';
const LIST={town:{id:'town',name:'Hollow Pine',about:'A small town with a lake, farms and woods'},city,snow,harbor,medieval,japan};
export const MAPS=Object.values(LIST);
const want=globalThis.__MAP||globalThis.process?.env?.MAP||'town';
export const MAP_ID=LIST[want]?want:'town';
export const SPEC=MAP_ID==='town'?null:LIST[MAP_ID];
// Files baked per map: world_h.png, world_g.png and lod.png belong to Hollow Pine, city_world_h.png to the city, and so on
export const mapFile=(f,id=MAP_ID)=>id==='town'?f:id+'_'+f;
// Saves: Hollow Pine keeps the names it always had
// A world of the player's own (worlds.js) keeps everything under its id
export const WORLD=globalThis.__WORLD||(globalThis.process?.env?.WORLD?JSON.parse(globalThis.process.env.WORLD):null);
export const saveKey=k=>WORLD?k+'#'+WORLD.id:k;
export const mapKey=k=>WORLD||MAP_ID==='town'?saveKey(k):k+'@'+MAP_ID;
export const chooseMap=id=>{try{localStorage.setItem('homm-map',id);return true;}catch{return false;}};
