// node tools/room_scan.mjs   Pieces of the outside (roofs, dormers, gables) that reach into a room through its ceiling. Only barns, open to their roof, may be listed.
import{makeBuilding}from'../src/buildings.js';import*as T from'../src/town.js';import*as THREE from'three';
const lots=T.TOWN.lots||T.PLANS||[];const seen={};let n=0,bad=0;
for(const L of lots){let b;try{b=T.buildLot(L);}catch(e){if(!seen.e){seen.e=1;console.log('ERR',e.message);}continue;}n++;let hit=0;
 for(const p of b.pieces||b.ps||[]){if(p.in||p.sup!=='roof'&&!/roof/.test(p.m))continue;const M=new THREE.Matrix4().compose(new THREE.Vector3(...p.p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(p.r||[0,0,0]),'YXZ')),new THREE.Vector3(1,1,1)),v=new THREE.Vector3();
  let deep=null;for(let i=0;i<=8&&!deep;i++)for(const j of[-.5,.5])for(const k of[-.5,.5]){for(const ax of[0,1,2]){const c=[j,k,0];const t=i/8-.5,q=ax===0?[t,j,k]:ax===1?[j,t,k]:[j,k,t];v.set(q[0]*p.s[0],q[1]*p.s[1],q[2]*p.s[2]).applyMatrix4(M);const r=b.rooms.find(r=>v.x>r.min[0]+.04&&v.x<r.max[0]-.04&&v.y>r.min[1]+.1&&v.y<r.max[1]-.012&&v.z>r.min[2]+.04&&v.z<r.max[2]-.04);if(r){deep=[r.k,+(r.max[1]-v.y).toFixed(2)];break;}}if(deep)break;}
  if(deep){hit++;const key=(L.type||L.k||'')+' '+p.k+' '+p.m+' '+deep[0]+' '+(deep[1]>.3?'deep':'');seen[key]=(seen[key]||0)+1;if(seen[key]===1)console.log(key,deep[1],JSON.stringify(L).slice(0,120),p.p.map(v=>+v.toFixed(2)),p.s.map(v=>+v.toFixed(2)));}}
 if(hit)bad++;}
console.log(n,'buildings,',bad,'with something in a room');console.log(Object.entries(seen).sort((a,b)=>b[1]-a[1]).slice(0,25));
