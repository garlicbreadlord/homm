// Real people's movement, for Pose in body.js: average double steps of ten walkers and five runners, and clips of standing and of talking with the hands.
// A frame has 19 numbers: hips turn xyz, chest turn xyz (seen from the hips), head pitch and yaw, per arm (left, right) forward, out, turn, elbow, and where the hips are: side, up, back.
import D from './moves.js';
export const MOVE={on:true,arms:1,body:1}; // on:false gives the old, calculated movement; the others are how strong the recording is
const raw=s=>{const b=atob(s),a=new Int8Array(b.length);for(let i=0;i<a.length;i++)a[i]=b.charCodeAt(i);return a;},NC=19;
const clip=s=>{const r=raw(s),X=new Float32Array(r.length);for(let i=0;i<X.length;i++)X[i]=r[i]*D.sc[i%NC];return{X,n:X.length/NC};};
const step=g=>{const f=raw(g.F),F=new Float32Array(f.length);for(let i=0;i<F.length;i++)F[i]=f[i]*(i%4===3?.003:.012);return{...g,...clip(g.X),F};};
const gaits=D.gaits.map(step);
export const WALKS=gaits.filter(g=>!g.run),RUNS=gaits.filter(g=>g.run),IDLES=D.idle.map(clip),TALKS=D.talk.map(clip);
// one frame; mir: seen in a mirror, which makes another person of it
const MIR=[0,1,2,3,4,5,6,7,12,13,14,15,8,9,10,11,16,17,18],SGN=[1,-1,-1,1,-1,-1,1,-1,1,1,1,1,1,1,1,1,-1,1,1];
export function frame(out,c,f,mir,loop){const i=Math.floor(f),u=f-i,n=c.n,a=(loop?(i%n+n)%n:Math.min(i,n-1))*NC,b=(loop?((i+1)%n+n)%n:Math.min(i+1,n-1))*NC,X=c.X;for(let k=0;k<NC;k++){const j=mir?MIR[k]:k,v=X[a+j]+(X[b+j]-X[a+j])*u;out[k]=mir?v*SGN[k]:v;}return out;}
// the foot: col 0 pitch on the ground, 1 pitch in the air, 2 how far through the swing, 3 how high above the straight line
export const foot=(g,col,u)=>{const x=Math.max(0,Math.min(.9999,u))*12,i=x|0;return g.F[i*4+col]+(g.F[i*4+4+col]-g.F[i*4+col])*(x-i);};
// Standing and talking: clips one after the other, each going over softly into the next
export class Stander{
  constructor(){this.c=null;this.f=0;this.mir=0;this.x=new Float32Array(NC);this.off=new Float32Array(NC);this.kind='';}
  next(kind){const L=kind==='talk'?TALKS:IDLES,old=this.x.slice(),had=!!this.c;let c;do c=L[Math.random()*L.length|0];while(L.length>1&&c===this.c);this.c=c;this.kind=kind;this.mir=Math.random()<.5;this.f=Math.random()*(c.n-20)*(had?.3:.8);frame(this.x,c,this.f,this.mir);if(had)for(let i=0;i<NC;i++)this.off[i]=old[i]-this.x[i];}
  update(dt,kind){if(!this.c||kind!==this.kind||this.f>=this.c.n-1.5)this.next(kind);this.f+=dt*12;frame(this.x,this.c,this.f,this.mir);const k=Math.exp(-3.2*dt);for(let i=0;i<NC;i++){this.off[i]*=k;this.x[i]+=this.off[i];}return this.x;}
}
