// Which parts of the town lie under a roof, for whatever is not part of a building: monsters, animals, dropped things, signs.
// The rooms of the four nearest buildings go to the shaders as one box each (uRm: x z cos sin, then the sides, then floor and
// ceiling); a point in one of them is lit by lamps and windows and not by the sky (vRm in shaders.js). People carry a flag of
// their own, see people.js, because they need it at any distance.
import {U} from './shaders.js';
const N=4,FAR=45,M=.03;
export class Rooms{
  constructor(W){this.W=W;this.t=0;}
  // the box round all rooms of a building, in its own axes
  static box(B){if(B.roomBox!==undefined)return B.roomBox;const r=B.b?.rooms;if(!r?.length)return B.roomBox=null;const o=[1e9,-1e9,1e9,-1e9,1e9,-1e9];for(const q of r){o[0]=Math.min(o[0],q.min[0]);o[1]=Math.max(o[1],q.max[0]);o[2]=Math.min(o[2],q.min[2]);o[3]=Math.max(o[3],q.max[2]);o[4]=Math.min(o[4],q.min[1]);o[5]=Math.max(o[5],q.max[1]);}return B.roomBox=o;}
  update(dt){if((this.t-=dt)>0)return;this.t=.2;const W=this.W,c=W.cam.position,L=[],v=U.uRm.value;
    for(const B of W.near||[]){if(!B.box||!Rooms.box(B))continue;const d=Math.hypot(B.x-c.x,B.z-c.z)-B.r;if(d<FAR)L.push([B===W.inB?-99:d,B]);}L.sort((a,b)=>a[0]-b[0]);
    const n=U.uRmN.value=Math.min(N,L.length);for(let i=0;i<n;i++){const B=L[i][1],o=Rooms.box(B);v[i*3].set(B.x,B.z,B.c,B.s);v[i*3+1].set(o[0]-M,o[1]+M,o[2]-M,o[3]+M);v[i*3+2].set(B.y+o[4]-.12,B.y+o[5]+M,0,0);}}
}
