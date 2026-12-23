// The shade under and behind furniture: hands the shaders the footprints of the pieces of furniture nearest to the player.
import {U} from './shaders.js';
const N=16,R=8.5,hyp=Math.hypot;
// Objects of a building that stand on a floor: [x, floor, z, half width, half depth, height, how much light they take, pieces]
function standing(B){const G=B.G?.bb,ps=B.ps,out=[];if(!G||!ps||!B.grp)return out;const rooms=B.b.rooms||[];
  for(const g in B.grp){const L=B.grp[g];let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;for(const i of L){if(!ps[i].in)continue;const o=i*6;x0=Math.min(x0,G[o]);y0=Math.min(y0,G[o+1]);z0=Math.min(z0,G[o+2]);x1=Math.max(x1,G[o+3]);y1=Math.max(y1,G[o+4]);z1=Math.max(z1,G[o+5]);}
    const w=x1-x0,d=z1-z0;if(!(w>.12&&d>.12)||w*d>9||y1-y0<.16)continue;const cx=(x0+x1)/2,cz=(z0+z1)/2,q=rooms.find(r=>cx>r.min[0]&&cx<r.max[0]&&cz>r.min[2]&&cz<r.max[2]&&y0>r.min[1]-.1&&y0<r.max[1]-.5);if(!q||y0>q.min[1]+.16)continue;
    let gap=.7;for(const i of L){const o=i*6;if((G[o+3]-G[o])*(G[o+5]-G[o+2])>w*d*.3)gap=Math.min(gap,Math.max(0,G[o+1]-q.min[1]-.02));}
    out.push([cx,q.min[1]+.02,cz,w/2,d/2,y1-q.min[1],.72-.62*Math.min(1,gap/.8),L]);}
  return out;}
let t=0,lx=1e9,lz=1e9;const got=new WeakMap(),now=[]; // now: what is shaded, for tests
globalThis.CONTACT=now;
export function contact(cam,near){const p=cam.position;if(--t>0&&hyp(p.x-lx,p.z-lz)<.25)return;t=20;lx=p.x;lz=p.z;const c=[];
  for(const B of near||[]){if(B.isProp||B.inner!==2||hyp(B.x-p.x,B.z-p.z)>(B.r||20)+R)continue;let L=got.get(B);if(!L)got.set(B,L=standing(B));if(!L.length)continue;const l=B.local(p);
    for(const o of L){const dy=l[1]-o[1];if(dy<-.5||dy>4.2)continue;const d=hyp(Math.max(0,Math.abs(l[0]-o[0])-o[3]),Math.max(0,Math.abs(l[2]-o[2])-o[4]));if(d<R&&!(B.dead&&B.dead[o[7][0]]))c.push([d-Math.sqrt(o[3]*o[4])*1.5,d,o,B]);}}
  c.sort((a,b)=>a[0]-b[0]);const lim=c[N]?.[1]??R;now.length=0;
  for(let i=0;i<N;i++){const e=c[i],a=U.uF0.value[i],b=U.uF1.value[i];if(!e){a.w=0;continue;}const[,d,o,B]=e;now.push({o,B});const w=B.world([o[0],o[1],o[2]]);a.set(w.x,w.y,w.z,o[6]*Math.max(.02,Math.min(1,(lim-d)/1.2)));b.set(o[3],o[4],B.yaw,o[5]);}}
