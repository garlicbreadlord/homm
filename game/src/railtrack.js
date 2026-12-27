// What one sees of the railway's line: ballast, sleepers, rails, bridges, planks at the crossings. Everything lies on the line of railline.js.
//   track(scene, L, h, uni) -> {update(c)}   L: TOWN's RAIL. h(x,z): the ground. uni: the terrain's uniforms, for the shade of the crowns. Near the player pieces of 40 m with sleepers, further off a plain band with stripes
//   solids(L, i) -> [[half sizes], [x,y,z], yaw, pitch, material]   what one can stand on in piece i
import * as THREE from 'three';
import {patch} from './shaders.js';
import {LI} from './texlist.js';
import {handOver} from './blob.js';
const {max,min,abs,floor,ceil,sin,cos,atan2,hypot,PI}=Math,SL=.17,BA=.2,G=.755,NEAR=135,FAR=1100; // top of sleepers, of ballast below the rail; rail beside the middle
export const PIECE=40;
// kinds of surface, told to the shader by the first number of color2
const K={ballast:0,wood:1,rust:2,steel:3,concrete:4,girder:5,plank:6,far:7,green:8};
// The shade of the woods and the flecks of sun in it are the ground's (terrain.js): without them the track lay blue and even between two dappled banks
const WOODS='uniform sampler2D tCan;uniform vec2 uCanO;uniform vec2 uCanD;uniform float uSize;uniform float uTime;float fleck(vec2 w,float c){ float f=vn(w*2.3+11.)*.55+vn(w*5.3)*.45; return smoothstep(.60,.76,f)*mix(.0,.62,smoothstep(.1,.5,c))*(1.-.35*smoothstep(.6,.9,c)); }\n';
const mat=(far,uni={})=>{const m=patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide,...(far?{polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}:{})}),'layer',{},uni,{key:'rail'+(far?1:0),fp:uni.tCan?WOODS:'',map:`{ ${far?'if(distance(vWP.xz,cameraPosition.xz)<104.) discard;':''} float k=floor(vCol.x+.5),L=${LI.gravel}.; if(k==1.||k==6.) L=${LI.wood_worn}.; else if(k==2.) L=${LI.rust}.; else if(k==3.) L=${LI.metal_brushed}.; else if(k==4.) L=${LI.concrete}.; else if(k==5.||k==8.) L=${LI.metal_painted}.;
  gUv=k==0.||k==7.?vWP.xz/1.5:vQ; vec4 c=texture(tC,vec3(gUv,L)),n=texture(tN,vec3(gUv,L)); float l=dot(c.rgb,vec3(.2126,.7152,.0722)),q=vn(vWP.xz*.9+vWP.y); gNm=(n.xy*2.-1.); gRough=n.b; gMetal=0.; gAO=vCol.y;
  if(k==0.||k==7.){ diffuseColor.rgb=mix(vec3(.245,.215,.180),c.rgb,.35)*(.55+1.5*l)*(.85+.3*q); float x=abs(vQ.y); diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.74,.62,.52),diffuseColor.rgb,smoothstep(.75,1.35,x)); if(k==7.&&x<1.3){ float w=fwidth(vQ.x)/.56,s=abs(fract(vQ.x/.56)-.5),a=mix(clamp((.21-s)/max(w,.01)+.5,0.,1.),.41,clamp(w*1.6-.3,0.,1.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.062,.05),a); } }
  else if(k==1.) diffuseColor.rgb=mix(vec3(.085,.068,.054),vec3(.17,.145,.12),l*1.6)*(.8+.4*vn(vWP.xz*2.3));
  else if(k==6.) diffuseColor.rgb=mix(vec3(.12,.095,.075),vec3(.27,.23,.19),l*1.6)*(.8+.4*vn(vWP.xz*2.3));
  else if(k==2.) diffuseColor.rgb=vec3(.105,.060,.040)*(.6+1.2*l+.2*q);
  else if(k==3.){ diffuseColor.rgb=vec3(.56,.55,.53); gMetal=1.; gRough=.24+.18*l; }
  else if(k==4.) diffuseColor.rgb=vec3(.34,.325,.295)*(.55+.9*l)*(.8+.35*q);
  else if(k==5.) diffuseColor.rgb=mix(vec3(.070,.078,.082),vec3(.15,.075,.045),smoothstep(.62,.86,vn(vWP.xz*1.3+vWP.yy*.7)));
  else if(k==8.) diffuseColor.rgb=vec3(.045,.105,.075);
  ${uni.tCan?`vec2 st_=vWP.xz/uSize+.5; float ca=texture2D(tCan,st_).r,cs=texture2D(tCan,st_+uCanO).r,ds=length(vWP-cameraPosition); gAO*=mix(1.,.62,smoothstep(.1,.85,ca))*mix(1.,.42,smoothstep(.15,.8,cs)*smoothstep(uCanD.x,uCanD.y,ds)); if(cs>.1) gFleck=fleck(vWP.xz+vec2(sin(uTime*.7+vWP.z*.4),cos(uTime*.6+vWP.x*.5))*.05,cs)*smoothstep(70.,25.,ds);`:''} }`});if(!far)return m;
  // far off the ground has fewer triangles and lies a little higher or lower: only the depth of the band is moved towards the eye, as terrain.js does for paint
  const was=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{was.call(m,s,r);s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    {float d=length(mvPosition.xyz),b=min(d*.13/max(abs(cameraPosition.y-transformed.y),.5),d*.12);vec4 q=projectionMatrix*vec4(mvPosition.xyz*(1.-b/d),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`);};return m;};

// Quads in the line's own directions: along s, x beside it (+ to the town), y above the top of the rail
class Mesh{
  constructor(L){this.L=L;this.P=[];this.N=[];this.U=[];this.C=[];this.I=[];}
  at(s,x,y){const p=this.L.at(s);return[p.x-p.dz*x,this.L.y(s)+y,p.z+p.dx*x];}
  // n: the way it looks, as [along, beside, up]
  quad(s,A,n,k,uv,ao=1){const o=this.P.length/3,p=this.L.at(s),X=n[0]*p.dx-n[1]*p.dz,Z=n[0]*p.dz+n[1]*p.dx,l=hypot(X,n[2],Z);for(let i=0;i<4;i++){this.P.push(...A[i]);this.N.push(X/l,n[2]/l,Z/l);this.U.push(uv[i][0],uv[i][1]);this.C.push(k,ao,0,1);}
    const e=(a,b)=>[A[b][0]-A[a][0],A[b][1]-A[a][1],A[b][2]-A[a][2]],u=e(0,1),v=e(0,2),c=(u[1]*v[2]-u[2]*v[1])*X+(u[2]*v[0]-u[0]*v[2])*n[2]+(u[0]*v[1]-u[1]*v[0])*Z;this.I.push(...(c>0?[o,o+1,o+2,o,o+2,o+3]:[o,o+2,o+1,o,o+3,o+2]));}
  // a profile [[x,y],...] drawn along from a to b in steps; ks: the kind of each part, uv in metres * m
  run(a,b,step,F,ks,m=1,aos){const n=max(1,ceil((b-a)/step));for(let i=0;i<n;i++){const s0=a+(b-a)*i/n,s1=a+(b-a)*(i+1)/n;let q=0;for(let j=0;j<F.length-1;j++){const[x0,y0]=F[j],[x1,y1]=F[j+1],l=hypot(x1-x0,y1-y0),k=ks[j]??ks[0],band=k===0||k===7;this.quad((s0+s1)/2,[this.at(s0,x0,y0),this.at(s1,x0,y0),this.at(s1,x1,y1),this.at(s0,x1,y1)],[0,(y0-y1)/l,(x1-x0)/l],k,band?[[s0,x0],[s1,x0],[s1,x1],[s0,x1]]:[[s0*m,q*m],[s1*m,q*m],[s1*m,(q+l)*m],[s0*m,(q+l)*m]],aos?.[j]??1);q+=l;}}}
  // a box: middle and size as along, beside, up
  box(s,x,y,[l,w,h],k,o={}){const a=s-l/2,b=s+l/2,x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,m=o.m||1,r=o.seed||0,t=(...q)=>q.map(([u,v])=>[(u+r)*m,(v+r*.37)*m]),P=(s,x,y)=>this.at(s,x,y),w0=l>w;
    this.quad(s,[P(a,x0,y1),P(b,x0,y1),P(b,x1,y1),P(a,x1,y1)],[0,0,1],k,w0?t([0,0],[l,0],[l,w],[0,w]):t([0,0],[0,l],[w,l],[w,0]));if(o.top)return;for(const[X,n]of[[x0,-1],[x1,1]])this.quad(s,[P(a,X,y0),P(b,X,y0),P(b,X,y1),P(a,X,y1)],[0,n,0],k,t([0,0],[l,0],[l,h],[0,h]),o.ao??.7);for(const[S,n]of[[a,-1],[b,1]])this.quad(s,[P(S,x0,y0),P(S,x1,y0),P(S,x1,y1),P(S,x0,y1)],[n,0,0],k,t([0,0],[w,0],[w,h],[0,h]),o.ao??.7);if(o.low)this.quad(s,[P(a,x0,y0),P(b,x0,y0),P(b,x1,y0),P(a,x1,y0)],[0,0,-1],k,t([0,0],[l,0],[l,w],[0,w]),.5);}
  mesh(m){const g=new THREE.BufferGeometry(),A=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));A('position',this.P,3);A('normal',this.N,3);A('uv',this.U,2);A('color2',this.C,4);g.setIndex(this.I);const o=new THREE.Mesh(handOver(g),m);o.receiveShadow=true;o.matrixAutoUpdate=false;return o;}
}
const RAIL=(e=>e.map(([x,y])=>[x,y]))([[-.07,-SL],[-.07,-.155],[-.012,-.138],[-.012,-.05],[-.036,-.036],[-.036,-.004],[-.03,0],[.03,0],[.036,-.004],[.036,-.036],[.012,-.05],[.012,-.138],[.07,-.155],[.07,-SL]]),RK=[2,2,2,2,2,2,3,2,2,2,2,2,2],RA=[.6,.6,.55,.6,.9,1,1,1,.9,.6,.55,.6,.6];
// where the ballast lies in a piece: not in a road, not over a creek
const lying=(L,a,b,f)=>{const cuts=[...L.pass.map(c=>[c.s-c.w/2,c.s+c.w/2]),...L.spans.map(c=>[c.s-c.l/2+.4,c.s+c.l/2-.4])].sort((p,q)=>p[0]-q[0]);let s=a;for(const[u,v]of cuts){if(v<=s||u>=b)continue;if(u>s)f(s,u);s=max(s,v);}if(s<b)f(s,b);};
const bends=(L,a,b)=>{const S=L.len/4,F=(L.R-L.C)*2;for(const s of[a,b]){const u=((s%S)+S)%S;if(u>F-1)return true;}return false;};
function piece(L,a,b){const M=new Mesh(L),st=bends(L,a,b)?2.5:5;lying(L,a,b,(u,v)=>M.run(u,v,st,[[-2.35,-.38],[-1.45,-BA],[1.45,-BA],[2.35,-.38]],[0],1,[.9,1,.9]));for(const e of[-G,G])M.run(a,b,st,RAIL.map(([x,y])=>[x+e,y]),RK,1,RA);
  const d=.56;for(let i=ceil(a/d);i*d<b;i++){const s=i*d;if(L.passAt(s,.1))continue;const r=((i*73)%97)/97,br=L.spanAt(s,.4);M.box(s+(r-.5)*.03,(((i*31)%53)/53-.5)*.06,br?-SL-.12:-SL-.03,[.23,br?3.3:2.6,br?.24:.06],K.wood,{seed:r*9});}return M;}
function band(L,a,b){const M=new Mesh(L),st=bends(L,a,b)?5:10;lying(L,a,b,(u,v)=>M.run(u,v,st,[[-2.35,-.38],[-1.45,-BA+.02],[1.45,-BA+.02],[2.35,-.38]],[K.far]));for(const c of L.spans)if(c.s>=a&&c.s<b)M.run(c.s-c.l/2+.4,c.s+c.l/2-.4,st,[[-1.6,-SL],[1.6,-SL]],[K.far]);for(const e of[-G,G])M.run(a,b,st,[[e-.036,-.15],[e-.036,0],[e+.036,0],[e+.036,-.15]],[2,3,2]);return M;}
// a girder bridge: two plate girders under the sleepers, a path with a rail on both sides, piers where it is long
export const bridgeParts=(L,c,h)=>{const big=c.out>6,H=big?1.5:.75,out=[],a=c.s-c.l/2,b=c.s+c.l/2;for(const s of[a+.5,b-.5])out.push([s,0,-SL-.24-1.9,[1.3,4.9,3.8],K.concrete]);
  if(big)for(const u of[-5.2,5.2]){const p=L.at(c.s+u),y=h(p.x,p.z)-L.y(c.s+u)-1.2,t=-.41-H;out.push([c.s+u,0,t-.25,[1.5,3.6,.5],K.concrete],[c.s+u,0,(t-.5+y)/2,[1,2.7,t-.5-y],K.concrete]);}return{H,out,a,b};};
function bridge(L,c,h){const M=new Mesh(L),{H,out,a,b}=bridgeParts(L,c,h),t=-SL-.24,st=2.5;for(const o of out)M.box(...o,{m:.4,low:1});
  for(const x of[-.95,.95]){M.run(a,b,st,[[x-.01,t-H],[x-.01,t]],[5],.5);M.run(a,b,st,[[x+.01,t],[x+.01,t-H]],[5],.5);for(const y of[t-.02,t-H])for(const f of[0,.03])M.run(a,b,st,f?[[x+.2,y-f],[x-.2,y-f]]:[[x-.2,y],[x+.2,y]],[5],.5,[f?.6:1]);}
  for(let s=a+1;s<b-.5;s+=1.55){for(const x of[-.95,.95])M.box(s,x,t-H/2,[.03,.24,H-.06],5,{m:.5});}for(let s=a+1;s<b-.5;s+=3.1)for(const y of[t-.15,t-H+.12])M.box(s,0,y,[.08,1.9,.09],5,{low:1});
  // the path, on brackets
  for(const e of[-1,1]){const n=ceil((b-a)/.3);for(let i=0;i<n;i++)M.box(a+(i+.5)*(b-a)/n,e*2.0,-SL-.03,[(b-a)/n-.015,.78,.05],K.plank,{seed:i*.71,low:1});M.run(a,b,st,[[e*2.36-.03,-.08],[e*2.36+.03,-.08]],[8]);const m=Math.round((b-a)/2);for(let i=0;i<=m;i++){const s=a+(b-a)*i/m;M.box(s,e*2.4,.42,[.05,.05,1.25],K.green);if(i<m)M.box(s+.3,e*1.75,-SL-.15,[.08,1.3,.1],5,{low:1});}for(const y of[.5,1.03])M.run(a,b,st,[[e*2.4-.025,y-.025],[e*2.4-.025,y+.025],[e*2.4+.025,y+.025],[e*2.4+.025,y-.025],[e*2.4-.025,y-.025]],[8]);}
  return M;}
function planks(L,c){const M=new Mesh(L),a=c.s-c.w/2,b=c.s+c.w/2,n=ceil((b-a)/2.6);let i=0;for(const[x0,x1,k]of[[-1.62,-.81,3],[-.70,.70,5],[.81,1.62,3]])for(let j=0;j<k;j++)for(let q=0;q<n;q++){const w=(x1-x0)/k,l=(b-a)/n;M.box(a+(q+.5)*l,x0+(j+.5)*w,-.079,[l-.012,w-.012,.15],K.plank,{seed:i++*.83});}
  M.box(c.s,-.755,-.07,[b-a,.11,.06],5,{top:1});M.box(c.s,.755,-.07,[b-a,.11,.06],5,{top:1});return M;}

export function solids(L,i){const a=i*PIECE,b=min(L.len,a+PIECE),out=[],st=5,slab=(u,v,x,w,y,h,m)=>{for(let s=u;s<v-.01;){const e=min(v,s+st),c=(s+e)/2,p=L.at(c),dy=L.y(e)-L.y(s),n=hypot(e-s,dy);out.push([[w/2,h/2,n/2+.02],[p.x-p.dz*x,L.y(c)+y-h/2,p.z+p.dx*x],atan2(-p.dx,-p.dz),atan2(dy,e-s),m]);s=e;}};
  lying(L,a,b,(u,v)=>slab(u,v,0,3.1,-BA,.5,'gravel'));for(const c of L.spans)if(c.s>=a&&c.s<b){const A=c.s-c.l/2-.4,B=c.s+c.l/2+.4;slab(A,B,0,4.8,-SL,.3,'wood_worn');for(const e of[-1,1])slab(A,B,e*2.4,.08,1.05,1.2,'metal');slab(A,B,0,2.1,-.41,c.out>6?1.5:.8,'metal');}return out;}
export function deepSolids(L,c,h){return bridgeParts(L,c,h).out.map(([s,x,y,[l,w,t]])=>{const p=L.at(s);return[[w/2,t/2,l/2],[p.x-p.dz*x,L.y(s)+y,p.z+p.dx*x],atan2(-p.dx,-p.dz),0,'concrete'];});}

export function track(scene,L,h,uni){
  const near=mat(0,uni),far=mat(1,uni),n=ceil(L.len/PIECE),A=[],B=[],X=[];let last=-1;for(let i=0;i<n;i++){const p=L.at((i+.5)*PIECE);A.push({x:p.x,z:p.z,m:null,use:0});}
  const add=(M,m,s,cast,r)=>{const o=M.mesh(m),p=L.at(s);o.castShadow=!!cast;scene.add(o);const q={x:p.x,z:p.z,m:o,r};return q;};
  for(let a=0;a<L.len;a+=160){const b=min(L.len,a+160);B.push(add(band(L,a,b),far,(a+b)/2,0,FAR));}
  for(const c of L.spans)X.push(add(bridge(L,c,h),near,c.s,1,700));for(const c of L.pass)X.push(add(planks(L,c),near,c.s,0,260));
  return{near:A,far:B,extra:X,update(c){last++;let made=0;for(let i=0;i<n;i++){const q=A[i],d=hypot(q.x-c.x,q.z-c.z);if(d<NEAR&&!q.m&&made<(d<70?4:1)){made++;q.m=piece(L,i*PIECE,min(L.len,(i+1)*PIECE)).mesh(near);scene.add(q.m);}if(q.m){q.m.visible=d<NEAR;if(d>400){q.m.removeFromParent();q.m.geometry.dispose();q.m=null;}}}
    for(const q of[B,X])for(const o of q)o.m.visible=hypot(o.x-c.x,o.z-c.z)<o.r;return made;}};}
