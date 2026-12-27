// Growth on what people built: ivy on walls, fences and poles, and tufts along their feet.
//   const w=new Worn(scene,W)              grows everything once, as a few merged meshes
//   w.broke(e)                             a piece is gone: the ivy on it goes too
//   w.reset()                              after a repair
//   tufts(town)                            more plants for Scatter.under
// Ivy knows the walls: each plan's outside faces are drawn into a small depth picture per side, and the plant climbs from
// the ground through cells that are wall, round windows and doors. More of it on old houses, backs and sides; little in front.
import * as THREE from 'three';
import {patch} from './shaders.js';
import {expand} from './lod.js';
import {leafMips} from './scatter.js';
import {SPEC} from './maps/index.js';

const rng=s=>()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const h2=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s);},sm=t=>t*t*(3-2*t);
const vn=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),a=sm(x-i),b=sm(z-j);return(h2(i,j)*(1-a)+h2(i+1,j)*a)*(1-b)+(h2(i,j+1)*(1-a)+h2(i+1,j+1)*a)*b;};
const PI=Math.PI,C=.2,TILE=130,FAR=125;
// how likely a plan carries ivy, and how high it gets
const AGE={row_brown:.95,row_greek:.7,row_ital:.9,row_federal:.9,vic_ell:.8,vic_gable:.8,vic_tower:1,tudor:.9,col_brick:.85,foursq:.55,barn:.7,farm_classic:.6,farm_gable:.6,farm_long:.5,log_cabin:.6,church:.7,library:1,townhall:.6,school:.8,police:.7,bank:.8,workshop:.9,folk:.5,cot_story:.6,cot_tiny:.45,cape:.4,dutch:.4,craft_bung:.4};
const SIDES=[[0,1],[0,-1],[1,1],[-1,1]]; // front +z, back -z, right +x, left -x
// depth picture of one side: how far out the wall stands in each cell, NaN where there is none or where it is glass or a door
function face(x,k){const ax=k<2?2:0,ua=k<2?0:2,sg=k===0||k===2?1:-1,P=x.P;let u0=1e9,u1=-1e9,y1=0;for(let i=0;i<P.length;i+=3){u0=Math.min(u0,P[i+ua]);u1=Math.max(u1,P[i+ua]);y1=Math.max(y1,P[i+1]);}
  const w=Math.ceil((u1-u0)/C)+1,h=Math.ceil(Math.min(y1,11)/C)+1,D=new Float32Array(w*h).fill(-99),B=new Uint8Array(w*h);
  for(let t=0;t<x.I.length;t+=3){const a=x.I[t],b=x.I[t+1],c=x.I[t+2],n=x.N[a*4+ax]*sg;if(n<4)continue; // everything that faces this way hides what lies behind
    const U=[a,b,c].map(i=>(P[i*3+ua]-u0)/C),Y=[a,b,c].map(i=>P[i*3+1]/C),Z=[a,b,c].map(i=>P[i*3+ax]*sg),ar=(U[1]-U[0])*(Y[2]-Y[0])-(U[2]-U[0])*(Y[1]-Y[0]);if(Math.abs(ar)<1e-4)continue;const bad=x.L[a*4+2]<0||x.L[a*4+3]===3||n<110;
    for(let j=Math.max(0,Math.floor(Math.min(...Y)-.5));j<=Math.min(h-1,Math.max(...Y));j++)for(let i=Math.max(0,Math.floor(Math.min(...U)-.5));i<=Math.min(w-1,Math.max(...U));i++){const p=i+.5,q=j+.5,e=((U[1]-p)*(Y[2]-q)-(U[2]-p)*(Y[1]-q))/ar,f=((U[2]-p)*(Y[0]-q)-(U[0]-p)*(Y[2]-q))/ar,g=1-e-f;if(e<-.001||f<-.001||g<-.001)continue;const z=e*Z[0]+f*Z[1]+g*Z[2],o=j*w+i;if(z>D[o]+.001){D[o]=z;B[o]=bad?1:0;}}}
  // distance to the next cell that is no wall, so that leaves stay off the panes
  const R=new Uint8Array(w*h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=j*w+i;if(B[o]||D[o]<-90)continue;let r=1;for(;r<4;r++){let ok=1;for(let b=-r;b<=r&&ok;b++)for(let a=-r;a<=r;a++){const X=i+a,Y=j+b;if(Y<0)continue;if(X<0||X>=w||Y>=h){ok=0;break;}const q=Y*w+X;if(B[q]||Math.abs(D[q]-D[o])>.22){ok=0;break;}}if(!ok)break;}R[o]=r;}
  return{w,h,u0,D,R,ax,ua,sg};}

// Two loose sprays of ivy side by side, painted leaf by leaf: old dark ones below, young bright ones on top
function spray(){const S=512,c=document.createElement('canvas');c.width=S*2;c.height=S;const g=c.getContext('2d'),r=rng(77);
  const leaf=(x,y,z,a,k)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(z,z*(.75+.3*r()));const h=78+r()*34-k*4,l=9+k*17+r()*7,L=[[0,-1.05],[.20,-.52],[.80,-.62],[.52,-.12],[.86,.38],[.34,.36],[.10,.56],[0,.42],[-.10,.56],[-.34,.36],[-.86,.38],[-.52,-.12],[-.80,-.62],[-.20,-.52]];
    const path=()=>{g.beginPath();L.forEach(([u,v],i)=>{const[p,q]=L[(i+1)%L.length],m=[(u+p)/2,(v+q)/2];i?g.quadraticCurveTo(u,v,m[0],m[1]):g.moveTo(m[0],m[1]);});g.quadraticCurveTo(L[0][0],L[0][1],(L[0][0]+L[1][0])/2,(L[0][1]+L[1][1])/2);g.closePath();};
    g.save();g.translate(.05,.08);path();g.fillStyle='rgba(20,30,12,.9)';g.fill();g.restore();
    path();const G=g.createLinearGradient(-.8,-.6,.8,.6);G.addColorStop(0,`hsl(${h},${38+r()*12}%,${l+6}%)`);G.addColorStop(1,`hsl(${h+8},${36+r()*10}%,${l-3}%)`);g.fillStyle=G;g.fill();
    g.strokeStyle=`hsla(${h-14},34%,${l+17}%,.55)`;g.lineWidth=.055;g.beginPath();for(const[u,v]of[[0,-.9],[.62,-.48],[-.62,-.48],[.6,.26],[-.6,.26]]){g.moveTo(0,.30);g.lineTo(u,v);}g.stroke();g.restore();};
  for(let q=0;q<2;q++){g.save();g.beginPath();g.rect(q*S,0,S,S);g.clip();const ox=q*S+S/2,oy=S/2,tips=[];g.lineCap='round';
    for(let i=0;i<9+q*3;i++){let a=i/(9+q*3)*6.283+r()*.6,x=ox+(r()-.5)*60,y=oy+(r()-.5)*60;const n=5+r()*4;for(let j=0;j<n;j++){const X=x+Math.cos(a)*30,Y=y+Math.sin(a)*30;if(Math.abs(X-ox)>S/2-34||Math.abs(Y-oy)>S/2-34)break;g.strokeStyle='#3a2f1e';g.lineWidth=5-j*.45;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke();x=X;y=Y;a+=(r()-.5)*.9;tips.push([x,y,j/n]);}}
    const N=[];for(let i=0;i<46-q*18;i++){const a=r()*6.283,d=Math.sqrt(r())*S*(.27-q*.06);N.push([ox+Math.cos(a)*d,oy+Math.sin(a)*d,r()*.5]);}for(const[x,y,t]of tips)for(let i=0;i<2;i++)N.push([x+(r()-.5)*38,y+(r()-.5)*38,.35+t*.5+r()*.25]);N.sort((a,b)=>a[2]-b[2]);
    for(const[x,y,k]of N){const z=(17+r()*13)*(1.12-k*.3);if(Math.abs(x-ox)>S/2-z-3||Math.abs(y-oy)>S/2-z-3)continue;leaf(x,y,z,r()*6.283,k);}g.restore();}
  const im=g.getImageData(0,0,S*2,S),d=new Uint8Array(im.data.length),w=S*2*4;for(let y=0;y<S;y++)d.set(im.data.subarray((S-1-y)*w,(S-y)*w),y*w);const t=new THREE.DataTexture(d,S*2,S);t.colorSpace=THREE.SRGBColorSpace;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return leafMips(t);}

export class Worn{
  constructor(scene,W){this.W=W;this.cards=[];this.by=new Map();this.mesh=[];this.pic=spray();this.scene=scene;}
  *grow(){const S=this.W.stream,xs={},lots=S.lots;let k=0;
    const sp=this.W.town.spawn;if(SPEC?.era!=='japan')for(const L of lots){let p=AGE[L.plan]??(L.l.kind==='house'?.24:.6);if(Math.hypot(L.x-sp.x,L.z-sp.z)<110)p=Math.max(p,.75);const r=rng(L.i*7919+13);if(r()>p)continue;const old=p*(.6+.6*r()),x=xs[L.plan]||(xs[L.plan]={g:expand(S.lods.at(L.hd.m)),f:[]});
      for(const s of[1,2,3,0]){const chance=[.10,.75,.6,.6][s]*(.55+old*.6);if(r()>chance)continue;const f=x.f[s]||(x.f[s]=face(x.g,s)),n=s?1+(r()<.45)+(r()<.25):1;for(let i=0;i<n;i++)this.climb(L,f,r,s?old:old*.45);}
      if(++k%4===0)yield;}
    yield*this.props();this.build();}
  free(L,x,z){for(const o of this.near(x,z)){if(o===L)continue;const dx=x-o.x,dz=z-o.z,c=o.mat[0],s=o.mat[8],u=dx*c-dz*s,v=dx*s+dz*c,e=o.l.e;if(e&&u>e.x0&&u<e.x1&&v>e.z0&&v<e.z1)return false;}return true;}
  near(x,z){if(!this.g){this.g=new Map();for(const L of this.W.stream.lots){const k=Math.floor(L.x/40)+','+Math.floor(L.z/40);(this.g.get(k)||this.g.set(k,[]).get(k)).push(L);}}const o=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)o.push(...this.g.get((Math.floor(x/40)+i)+','+(Math.floor(z/40)+j))||[]);return o;}
  // from a spot at the foot of the wall upwards: the cheapest paths first, until the strength is used up
  climb(L,f,r,old){let st=-1;for(let t=0;t<14&&st<0;t++){const corner=r()<.5,i=corner?(r()<.5?0:f.w-1)+Math.round((r()-.5)*8):Math.floor(r()*f.w),j=1+(r()*2|0);if(i<0||i>=f.w)continue;const o=j*f.w+i;if(f.R[o]>1)st=o;}if(st<0)return;
    const at=(i,j,d)=>{const u=f.u0+(i+.5)*C,z=d*f.sg,x=f.ax===2?u:z,q=f.ax===2?z:u,c=L.mat[0],s=L.mat[8];return[L.x+x*c+q*s,L.y+(j+.5)*C,L.z-x*s+q*c];};{const a=at(st%f.w,1,f.D[st]+.7);if(!this.free(L,a[0],a[2]))return;}
    const H=(6+old*21*(.35+.85*r())),sd=r()*99,cost=new Float32Array(f.w*f.h).fill(1e9),q=[[0,st]];cost[st]=0;const pick=[];
    while(q.length){let b=0;for(let i=1;i<q.length;i++)if(q[i][0]<q[b][0])b=i;const[c,o]=q[b];q[b]=q[q.length-1];q.pop();if(c>cost[o]+1e-6)continue;pick.push([o,c]);const i=o%f.w,j=o/f.w|0;
      for(const[a,b2,w]of[[0,1,.95],[1,0,1.35],[-1,0,1.35],[0,-1,1.1]]){const X=i+a,Y=j+b2;if(X<0||X>=f.w||Y<0||Y>=f.h)continue;const n=Y*f.w+X;if(!f.R[n]||Math.abs(f.D[n]-f.D[o])>.16)continue;const m_=vn(X*.42+sd,Y*.15+sd),v=c+w*(.22+3.4*m_*m_);if(v<H&&v<cost[n]){cost[n]=v;q.push([v,n]);}}}
    // leaves: large mats where the plant is old and the wall is free, small sprays at its rim
    const used=new Uint8Array(f.w*f.h),nx=f.ax===2?0:f.sg,nz=f.ax===2?f.sg:0,cs=L.mat[0],sn=L.mat[8],N=[nx*cs+nz*sn,0,-nx*sn+nz*cs],T=[N[2],0,-N[0]];
    for(const[o,c]of pick){const age=1-c/H,room=f.R[o],i=o%f.w,j=o/f.w|0;let z=Math.min([0,.36,.62,.84,.95][room],.40+age*.8)*(.8+.4*r());const g=Math.max(1,Math.round(z/C*.24));if(used[o]||age<.22&&r()<.45)continue;for(let b=-g;b<=g;b++)for(let a=-g;a<=g;a++){const X=i+a,Y=j+b;if(X>=0&&X<f.w&&Y>=0&&Y<f.h)used[Y*f.w+X]=1;}
      const out=.03+.24*r()*r()*Math.min(1,age+.35)+age*.05,p=at(i,j,f.D[o]+out);this.card(L,p,N,T,z,r,(r()-.5)*2.4,.12+.42*r()*r(),out,j*C<.7);
      // loose ends hang out of it or feel their way on
      if(j>5&&r()<(age<.35?.34:.13)){const y=at(i,j,f.D[o]+.10+.16*r());y[1]-=.12+.2*r();this.card(L,y,N,T,.30+.22*r(),r,PI+(r()-.5)*.9,.34+.3*r(),.2,0);}}
    // a skirt of leaves on the ground hides where it comes from
  }
  // p middle, N away from the wall, T along it, z size
  card(own,p,N,T,z,r,roll,tilt,out,low){const c=Math.cos(roll),s=Math.sin(roll),U=[0,1,0],a=[],b=[];for(let i=0;i<3;i++){a[i]=T[i]*c+U[i]*s;b[i]=-T[i]*s+U[i]*c;}const yw=(r()-.5)*.36;const m=(own.l?out+.09:9)*1.78/z,k=Math.min(1,m/(Math.abs(yw)+tilt)); /* on a house no leaf reaches through the wall into the room */ for(let i=0;i<3;i++){a[i]+=N[i]*yw*k;b[i]+=N[i]*tilt*k*(b[1]>0?-1:1);}
    this.cards.push({own,p,a,b,z:z*1.12,N,t:r(),ao:low?.62:.72+.28*Math.min(1,out*8),v:low||z>.72?0:1});}
  *props(){const S=this.W.stream;let k=0;for(const q of S.props){const src=q.p.src;if(++k%900===0)yield;if(!src)continue;if(src.k==='fence'&&src.sty!=='iron'){const v=vn(q.x*.045+7,q.z*.045+3)*.65+vn(q.x*.21,q.z*.21)*.35,y=src.sty==='board'?1.6:.95;if(v<.57)continue;const r=rng(q.i*31+5),w=src.w||2.2,c=Math.cos(q.yaw),s=Math.sin(q.yaw),n=Math.round((v-.55)*46*y/1.2);
        for(let i=0;i<n;i++){const u=(r()-.5)*w,h=Math.pow(r(),1.25)*y+.02,sd=r()<.5?1:-1,o=.05+r()*.05;this.card(q,[q.x+u*c+s*o*sd,q.y+h+Math.tan(src.tilt||0)*u,q.z-u*s+c*o*sd],[s*sd,0,c*sd],[c*sd,0,-s*sd],.34+r()*.42,r,(r()-.5)*3,.25*r(),.05+r()*.08,h<.3);}}
      else if(src.k==='pole'){const r=rng(q.i*17+3);if(r()>.34)continue;const H=1.6+r()*r()*4.4;for(let y=.1;y<H;y+=.17){const a=r()*6.283,n=[Math.sin(a),0,Math.cos(a)],o=.15;this.card(q,[q.x+n[0]*o,q.y+y,q.z+n[2]*o],n,[n[2],0,-n[0]],(.62-.26*y/H)*(.8+.4*r()),r,(r()-.5)*1.6,.3*r(),.08,y<.4);}}}}
  build(){const by=new Map();for(const c of this.cards){const k=Math.floor(c.p[0]/TILE)+','+Math.floor(c.p[2]/TILE);(by.get(k)||by.set(k,[]).get(k)).push(c);}
    const m=patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,alphaToCoverage:true}),'leaf',{},{tLeaf:{value:this.pic},uLayer:{value:.10},uTint:{value:new THREE.Color(.80,.74,.62)}},{key:'worn',map:`{ vec4 c=texture2D(tLeaf,vQ); float d=distance(vWP,cameraPosition); float aa=(c.a-.42)/max(fwidth(c.a),.0001)+.5; aa*=smoothstep(${FAR}.,${FAR-35}.,d); if(aa<uCut)discard; vec3 t=mix(vec3(.80,.95,.75),vec3(1.30,1.16,.72),vCol.b); diffuseColor=vec4(c.rgb*uTint*t*1.15,clamp(aa,0.,1.)); gAO=vCol.r; gRough=.7; gUv=vQ; }`});
    const lo=[-1,-1,1,-1,1,1,-1,1];
    for(const l of by.values()){const n=l.length,P=new Float32Array(n*12),N=new Float32Array(n*12),T=new Float32Array(n*8),K=new Float32Array(n*16),I=new Uint16Array(n*6);const g=new THREE.BufferGeometry(),me=new THREE.Mesh(g,m);
      l.forEach((c,i)=>{c.m=me;c.i=i;const a=(this.by.get(c.own)||this.by.set(c.own,[]).get(c.own));a.push(c);for(let v=0;v<4;v++){const x=lo[v*2]*c.z/2,y=lo[v*2+1]*c.z/2,o=(i*4+v)*3;for(let q=0;q<3;q++){P[o+q]=c.p[q]+c.a[q]*x+c.b[q]*y;N[o+q]=c.N[q]*.8+c.a[q]*lo[v*2]*.38+c.b[q]*lo[v*2+1]*.38;}T[(i*4+v)*2]=(lo[v*2]*.5+.5+c.v)/2;T[(i*4+v)*2+1]=lo[v*2+1]*.5+.5;const e=(i*4+v)*4;K[e]=c.ao*(lo[v*2+1]>0?1:.72);K[e+1]=0;K[e+2]=c.t;K[e+3]=1;}I.set([0,1,2,0,2,3].map(q=>q+i*4),i*6);});
      const A=THREE.BufferAttribute;g.setAttribute('position',new A(P,3));g.setAttribute('normal',new A(N,3));g.setAttribute('uv',new A(T,2));g.setAttribute('color2',new A(K,4));g.setIndex(new A(I.length>65535?new Uint32Array(I):I,1));g.computeBoundingSphere();me.p0=P.slice();me.receiveShadow=true;this.scene.add(me);this.mesh.push(me);}
    this.count=this.cards.length;this.cards=null;}
  // nothing is drawn of tiles that are out of reach
  update(c){const far=this.lite?12:FAR;for(const m of this.mesh){const s=m.geometry.boundingSphere;m.visible=Math.hypot(s.center.x-c.x,s.center.z-c.z)-s.radius<far;}}
  broke(e){const B=e.B,own=B.L||B.rec,l=own&&this.by.get(own);if(!l)return;const p=e.p,r=p.r||[0,0,0],m=e.wm,V=this.v||(this.v=new THREE.Vector3()),M=this.M||(this.M=new THREE.Matrix4());M.copy(m).invert();const pole=own.p?.src?.k==='pole';
    for(const c of l){if(c.off)continue;V.set(...c.p).applyMatrix4(M);if(!pole&&(Math.abs(V.x)>p.s[0]/2+.14||Math.abs(V.y)>p.s[1]/2+.14||Math.abs(V.z)>p.s[2]/2+.30))continue;this.put(c,0);}}
  put(c,on){const a=c.m.geometry.attributes.position,o=c.i*12;c.off=!on;for(let i=0;i<12;i++)a.array[o+i]=on?c.m.p0[o+i]:c.m.p0[o+i%3];a.addUpdateRange(o,12);a.needsUpdate=true;}
  reset(){for(const l of this.by.values())for(const c of l)if(c.off)this.put(c,1);}
}

// Tall grass, seedlings and low wild shrubs where nobody mows: along fences, round poles and behind old buildings
export function tufts(town,models){const out=[],r=rng(4242),A=models?'weeds':'tallGrass',PV=town.PLAN?.paved||[],add=(k,x,z,s)=>{if(town.waterD(x,z)<.5||PV.some(q=>Math.abs(x-q.x-(q.x0+q.x1)/2)<(q.x1-q.x0)/2&&Math.abs(z-q.z-(q.z0+q.z1)/2)<(q.z1-q.z0)/2))return;out.push({k,v:r()*97|0,x,z,y:town.heightAt(x,z),s,yaw:r()*6.28});};
  const G=new Set();for(const p of town.PROPS){const k=p.src?.k;if(k&&!/fence|pole/.test(k))for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)G.add(Math.round(p.x+a*.6)+','+Math.round(p.z+b*.6));}const near=(x,z)=>G.has(Math.round(x)+','+Math.round(z));
  for(const p of town.PROPS){const q=p.src;if(!q)continue;const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    if(q.k==='fence'){const v=vn(p.x*.045+7,p.z*.045+3)*.65+vn(p.x*.21,p.z*.21)*.35,w=q.w||2.2,n=v>.62?3:v>.5?2:r()<.35?1:0;for(let i=0;i<n;i++){const u=(r()-.5)*w,o=(r()-.5)*.36;add(A,p.x+u*c+o*s,p.z-u*s+o*c,.22+r()*.30+(v>.62?.12:0));}if(v>.66&&r()<.04)add(models?'wild':'bush',p.x+s*.5,p.z+c*.5,.45+r()*.35);}
    else if(q.k==='pole'||q.k==='hydrant'||q.k==='mailbox'){for(let i=0,n=q.k==='pole'?4:2;i<n;i++){const a=r()*6.28,o=.12+r()*.22;add(A,p.x+Math.cos(a)*o,p.z+Math.sin(a)*o,.20+r()*.24);}}}
  for(const l of town.LOTS){if(!l.e||SPEC?.era==='japan')continue;const c=Math.cos(l.yaw),n=Math.sin(l.yaw),e=l.e,old=AGE[l.plan]??(l.kind==='house'?.22:.6);if(r()>old*.9)continue;for(let k=0,m=4+old*8*r()|0;k<m;k++){const sd=r()<.5,X=sd?(r()<.5?e.x0-.3:e.x1+.3):e.x0+(e.x1-e.x0)*r(),Z=sd?e.z0+(e.z1-e.z0)*.75*r():e.z0-.3,j=r()*.3,x=l.x+X*c+Z*n,z=l.z-X*n+Z*c;add(A,x+j,z-j,.24+r()*.34);if(!sd&&r()<.03&&old>.5)add(models?'wild':'bush',l.x+X*c+(Z-.5)*n,l.z-X*n+(Z-.5)*c,.4+r()*.4);}}
  // the corner of a yard nobody gets round to, and the strip along its back fence
  for(const l of town.LOTS){if(l.kind!=='house'||!l.pz||!l.e)continue;const p=l.pz,c=Math.cos(l.yaw),n=Math.sin(l.yaw),D=l.e.z0-p.z0;if(D<4)continue;const put=(X,Z,k,s)=>{const x=l.x+X*c+Z*n,z=l.z-X*n+Z*c;if(!near(x,z))add(k,x,z,s);};
    const lz=r(),sd=r()<.5?-1:1,R=1.2+lz*2.6;for(let i=0,m=5+lz*16|0;i<m;i++){const a=r()*1.57,q=Math.sqrt(r())*R;put((sd<0?p.x0:p.x1)-sd*(.3+Math.cos(a)*q),p.z0+.3+Math.sin(a)*q,A,(.26+r()*.34)*(1.25-.5*q/R));}
    if(lz>.45)put((sd<0?p.x0:p.x1)-sd*(.7+r()*.6),p.z0+.8+r()*.6,models?'wild':'bush',.45+r()*.4);for(let i=0,m=4+r()*8|0;i<m;i++)put(p.x0+.4+(p.x1-p.x0-.8)*r(),p.z0+.22+r()*.35,A,.18+r()*.26);}
  return out;}
