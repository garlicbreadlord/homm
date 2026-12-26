// node tools/map_hash.mjs [map]   One number for everything a map consists of. Hollow Pine must keep its number when only another map changes.
import crypto from 'node:crypto';
if(process.argv[2])globalThis.__MAP=process.argv[2];
const T=await import('../src/world.js'),A=await import('../src/townapi.js'),h=crypto.createHash('md5'),put=(n,v)=>{const s=JSON.stringify(v,(k,x)=>k==='_p'||typeof x==='function'?undefined:x);h.update(s);if(process.env.V)console.log(n,crypto.createHash('md5').update(s).digest('hex').slice(0,8),s.length)};
const W=T.TOWN;for(const k of Object.keys(W))if(!/^(_p|id|match|paved|crowd)$/.test(k))put(k,k==='roads'?W.roads.map(r=>({...r,nodes:r.nodes.map(n=>({s:n.s,to:n.to,ts:n.ts,by:n.by}))})):k==='crossings'?W.crossings.map(c=>[c.r.id,c.s]):W[k]);
put('props all',W.props);put('marks',T.marks());put('kerbs',T.kerbs());put('outer',T.outerTrees());put('exits',T.exits);put('api',A.PROPS.length);const t=A.town();put('trees',t.trees);put('under',t.under);put('vehicles',t.vehicles);put('lamps',t.lamps);
const g=[];for(let i=0;i<=150;i++)for(let j=0;j<=150;j++){const x=(i/150-.5)*T.SIZE+.37,z=(j/150-.5)*T.SIZE+.21;g.push(T.heightAt(x,z),T.groundAt(x,z),T.forestAt(x,z),T.waterD(x,z))}put('ground',g);
console.log(process.argv[2]||'town',h.digest('hex'),'lots',W.lots.length,'props',A.PROPS.length,'cars',W.cars.length,'trees',t.trees.length);
