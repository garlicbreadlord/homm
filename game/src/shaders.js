// Shared lighting patch. Every material in the world goes through patch(), so lamps, room lights,
// snow, rain and fog behave the same on a wall, a blade of grass or a car.
import * as THREE from 'three';
import {LI} from './texlist.js';
import {SPEC} from './maps/index.js';
const CLEAN=SPEC?.era==='japan'||SPEC?.id==='city'; // whitewash is renewed every spring there

export const NL=navigator.maxTouchPoints>1&&Math.min(screen.width,screen.height)<900?6:10;
export const NW=NL<10?4:8;
export const OUTDIM='.2';
// Set by main.js: phones whose driver cannot take flat values from the first corner get smooth ones, which are the same here
// (every corner holds the same value) and much faster on Apple's chips.
export const GLX={smooth:0};
// Smooth noise is read from a small picture of random numbers, one look instead of four sines: walls and ground ask for it dozens of times a pixel.
// The place between two numbers is eased before the look, so the card's own blending does the rest.
const VN=256,tVn=(()=>{const d=new Uint16Array(VN*VN);let a=0x2545F491;for(let i=0;i<d.length;i++){a^=a<<13;a^=a>>>17;a^=a<<5;d[i]=THREE.DataUtils.toHalfFloat((a>>>0)/4294967296);}
  const t=new THREE.DataTexture(d,VN,VN,THREE.RedFormat,THREE.HalfFloatType);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;})();
const v4=n=>Array.from({length:n},()=>new THREE.Vector4());
// One set of uniform objects, shared by reference between all programs.
export const U={
  tC:{value:null},tN:{value:null},tVn:{value:tVn},
  uNL:{value:NL}, // how many lamps may be lit
  uRm:{value:Array.from({length:12},()=>new THREE.Vector4())},uRmN:{value:0}, // the rooms near by (rooms.js)
  uShd:{value:1}, // 0: no sun shadows
  uSoft:{value:0}, // 1: shadows grow softer with the distance from what throws them
  uCut:{value:.03}, // a leaf's edge: soft where edges are smoothed as they are drawn, else cut in its middle, or every leaf comes out too fat
  uBias:{value:0}, // below 0 when the picture is drawn smaller than the screen: surfaces keep the detail the screen could show
  uFast:{value:0}, // 1: leave out what is only seen up close (quality low and ultra low)
  uL0:{value:v4(NL)}, // world position, range
  uL1:{value:v4(NL)}, // colour x intensity, kind: 0 point, 1 room, 2 spot, 3 drawn by three itself (halo only), -1 off
  uL2:{value:v4(NL)}, // spot direction + cos outer, or room: cos yaw, sin yaw
  uL3:{value:v4(NL)}, // room box min relative to the light, cos inner
  uL4:{value:v4(NL)}, // room box max
  uInH:{value:new THREE.Vector4(0,0,1,0)},uInE:{value:new THREE.Vector4(0,0,0,0)}, // the house one is in: middle and turn, and its walls
  uFogC:{value:new THREE.Color(.004,.005,.007)},uFogD:{value:.02},
  uSnow:{value:0},uGore:{value:new THREE.Vector4()},uWet:{value:.15},uTime:{value:0},uWind:{value:new THREE.Vector3(.8,.6,.35)},
  uAmb:{value:new THREE.Color(.012,.015,.02)},uAmbIn:{value:new THREE.Color(.006,.006,.007)},
  uVoid:{value:0},uIndoor:{value:0},uPane:{value:0},uRealm:{value:new THREE.Vector4(0,0,0,0)}, // the Shadow Realm (realm.js): how far it has come, -, how deep the player stands in a shadow, time
  uF0:{value:v4(16)},uF1:{value:v4(16)}, // furniture near the player, for the shade under and behind it (contact.js): centre x, floor, z, strength; half width, half depth, turn, height
  // daylight, filled in by sky.js. Sky terms are irradiance / pi for surfaces facing up, sideways and down.
  uSunD:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Vector3()},uSkyU:{value:new THREE.Vector3()},uSkyS:{value:new THREE.Vector3()},uGnd:{value:new THREE.Vector3()},uFogS:{value:new THREE.Vector3()},
  uCldR:{value:new THREE.Vector3()},uSkyT:{value:null},uNoiT:{value:null},uCsm:{value:[0,1,2].map(()=>new THREE.Matrix4())},uCsmR:{value:new THREE.Vector3(1,1,1)},
  uCld:{value:new THREE.Vector4(.13,.42,.4,1)}, // clouds: drift x, z, amount, opacity
  uCsh:{value:0},uLampK:{value:1},uDay:{value:0},uWinC:{value:new THREE.Vector3()},
  uW0:{value:v4(NW)}, // window centre, area
  uW1:{value:v4(NW)}, // direction into the room, weight
  uW2:{value:v4(NW)}, // room box min relative to the window, cos yaw
  uW3:{value:v4(NW)}, // room box max, sin yaw
  uW4:{value:v4(NW)}, // light sent on by the room's floor and walls: tint, strength
  tVol:{value:null},uVk:{value:0},uVa:{value:new THREE.Vector4()},uVb:{value:new THREE.Vector4()},uVc:{value:new THREE.Vector4()},uVn:{value:new THREE.Vector3(2,2,2)},uVs:{value:new THREE.Vector3(1,1,1)}, // light worked out for the rooms of one building (roomlight.js): how far in use; place, 1/spacing; first point, spacing; turn; points; brighter by now
  uTorP:{value:new THREE.Vector4()},uTorD:{value:new THREE.Vector4()} // flashlight by day: position + strength, direction + cos
};

const ROOMY='defined(M_PLAIN)&&!defined(PEOPLE)&&!defined(VIEWMODEL)&&!defined(WATER)'; // things that may stand in a room or outside
const VPARS=`
centroid varying vec3 vWP;
#if ${ROOMY}
uniform vec4 uRm[12]; uniform int uRmN; centroid varying float vRm;
#endif
#ifdef M_PRIM
attribute vec3 bev; attribute vec4 aO; attribute vec4 aT; attribute vec4 aI; attribute vec4 aL;
centroid varying vec3 vOP; centroid varying vec3 vON; varying vec3 vOS; centroid varying vec2 vQ;
flat varying vec4 fT; flat varying vec4 fI; flat varying vec4 fL; flat varying vec4 fO; flat varying vec3 fZ;
#endif
#if defined(M_LAYER)||defined(M_LEAF)
attribute vec4 color2; varying vec2 vQ; varying vec3 vCol; varying float vRnd;
uniform float uTime; uniform vec3 uWind;
#endif
#ifdef M_GRASS
attribute vec2 aCell; varying vec3 vCol; varying float vH;
uniform sampler2D tHgt; uniform sampler2D tSpB; uniform vec4 uGrid; uniform float uTime; uniform vec3 uWind; uniform float uSize; uniform vec2 uFade; uniform vec4 uPush[4]; uniform vec4 uCarB[3]; uniform float uSnow;
float gh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
#endif
#ifdef M_TERRAIN
varying vec2 vSt; uniform float uSize;
#endif
`;
const VMAIN=`
#ifdef M_PRIM
  vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
  float bv=min(aO.w,.45*min(sc.x,min(sc.y,sc.z)));
  transformed-=sign(position)*bev*bv/sc;
  if(aO.w<.0005)transformed+=sign(position)*.0012/sc; // neighbours overlap a hair, so no light shows through the seams
  vOP=aO.xyz+transformed*sc; vON=normal; vOS=sc; fT=aT; fI=aI; fL=aL; fO=aO; fZ=(viewMatrix*vec4(instanceMatrix[2].xyz,0.)).xyz;
  #ifdef PRIM_ROUND
  vQ=abs(normal.y)>.95?position.xz*sc.xz:vec2(uv.x*3.1416*max(sc.x,sc.z),position.y*sc.y);
  #else
  vQ=vec2(0.);
  #endif
#endif
#if defined(M_LAYER)||defined(M_LEAF)
  vQ=uv; vCol=vec3(color2.rgb); vRnd=0.;
  #ifdef USE_INSTANCING
  vec3 ip=instanceMatrix[3].xyz; vRnd=fract(sin(dot(ip.xz,vec2(12.9898,78.233)))*43758.5453);
  float ww=color2.g*uWind.z;
  float ph=uTime*1.7+dot(ip.xz,vec2(.21,.17))+position.y*.35;
  transformed.xz+=uWind.xy*ww*(sin(ph)*.12+sin(ph*2.7+position.x*3.)*.05);
  #endif
#endif
`;
const VGRASS=`
#ifdef M_GRASS
  vec2 cell=uGrid.xy+aCell; vec2 j=vec2(gh(cell),gh(cell+17.3))-.5; vec2 gp=(cell+.5+j*.95)*uGrid.z;
  vec2 tuv=gp/uSize+.5; float dens=texture2D(tSpB,tuv).b; float r1=gh(cell+5.1),r2=gh(cell+9.7);
  float dc=distance(gp,cameraPosition.xz);
  float fade=smoothstep(uFade.x,uFade.x*.82,dc)*(uFade.y>0.?smoothstep(uFade.y*.78,uFade.y,dc):1.);
  float patchy=.55+.75*gh(floor(gp*.33))*gh(floor(gp*.11)+3.);
  float gs=step(r1,dens*1.15*(1.-uSnow*.72))*fade*(.55+.75*r2)*(.55+.6*patchy)*smoothstep(0.,.35,dens)*uGrid.w;
  float a=r1*6.2831*3.; mat2 rm=mat2(cos(a),sin(a),-sin(a),cos(a));
  transformed.xz=rm*transformed.xz; objectNormal.xz=rm*objectNormal.xz;
  vH=uv.y; float h2=color2.g;
  vec2 wv=uWind.xy*uWind.z*(sin(uTime*1.6+gp.x*.35+gp.y*.27)*.5+.5+.35*sin(uTime*4.3+gp.x*1.9+r1*6.))*.32;
  transformed*=gs; transformed.xz+=wv*h2*gs;
  for(int i=0;i<4;i++){vec2 dv=gp+transformed.xz-uPush[i].xy;float dl=length(dv);float k=smoothstep(uPush[i].z,0.,dl)*uPush[i].w;transformed.xz+=dv/max(dl,.05)*k*.35*vH;transformed.y*=1.-k*.65;}
  transformed.y*=1.-uSnow*.45;
  float gy=texture2D(tHgt,(gp+uGrid.z*0.)/uSize*(1.-1./TH)+.5).r;
  transformed+=vec3(gp.x,gy-.02,gp.y);
  float yl=gh(cell+31.); vCol=mix(vec3(.085,.165,.036),vec3(.19,.215,.070),yl*yl)*(.75+.5*r2)*mix(.22,1.15,vH);
#endif
`;
const FPARS=`
centroid varying vec3 vWP;
#if ${ROOMY}
centroid varying float vRm;
#endif
uniform highp sampler2DArray tC; uniform highp sampler2DArray tN;
uniform vec4 uL0[NL]; uniform vec4 uL1[NL]; uniform vec4 uL2[NL]; uniform vec4 uL3[NL]; uniform vec4 uL4[NL];
uniform vec4 uInH; uniform vec4 uInE;
// no tree reaches through the wall into the room one is in
#define INROOM if(uInE.y>uInE.x){ vec2 d=vWP.xz-uInH.xy,q=vec2(d.x*uInH.z-d.y*uInH.w,d.x*uInH.w+d.y*uInH.z); if(q.x>uInE.x&&q.x<uInE.y&&q.y>uInE.z&&q.y<uInE.w)discard; }
 uniform vec3 uFogC; uniform float uFogD; uniform float uSnow; uniform float uWet; uniform vec3 uAmb; uniform vec3 uAmbIn; uniform float uIndoor; uniform float uPane;
uniform vec3 uSunD; uniform vec3 uSunC; uniform vec3 uSkyU; uniform vec3 uSkyS; uniform vec3 uGnd; uniform vec3 uFogS; uniform vec3 uCldR; uniform sampler2D uSkyT; uniform sampler2D uNoiT; uniform mat4 uCsm[3]; uniform vec3 uCsmR; uniform vec4 uCld; uniform float uCsh; uniform float uLampK; uniform float uDay; uniform vec3 uWinC;
uniform vec4 uW0[NW]; uniform vec4 uW1[NW]; uniform vec4 uW2[NW]; uniform vec4 uW3[NW]; uniform vec4 uW4[NW]; uniform vec4 uTorP; uniform vec4 uTorD; uniform vec4 uF0[16]; uniform vec4 uF1[16]; uniform vec4 uRealm;
uniform highp sampler3D tVol; uniform float uVk; uniform vec4 uVa; uniform vec4 uVb; uniform vec4 uVc; uniform vec3 uVn; uniform vec3 uVs;
#ifdef M_PRIM
centroid varying vec3 vOP; centroid varying vec3 vON; varying vec3 vOS; centroid varying vec2 vQ;
flat varying vec4 fT; flat varying vec4 fI; flat varying vec4 fL; flat varying vec4 fO; flat varying vec3 fZ;
#endif
#if defined(M_LAYER)||defined(M_LEAF)
varying vec2 vQ; varying vec3 vCol; varying float vRnd; uniform float uLayer,uMossy; uniform vec3 uTint;
#endif
#ifdef M_LEAF
uniform sampler2D tLeaf;
#endif
#ifdef M_GRASS
varying vec3 vCol; varying float vH;
#endif
#ifdef M_TERRAIN
varying vec2 vSt; uniform sampler2D tSpA; uniform sampler2D tSpB;
#endif
float gIn=0.; float gRough=.8; float gMetal=0.; vec2 gNm=vec2(0.); vec2 gUv=vec2(0.); float gEm=0.; float gAO=1.; float gShade=0.; float gSpec=1.; float gSoft=0.; float gFleck=0.; float gLip=0.; float gWetA=0.; float gThin=0.; float gFlat=0.; float gSnL=1.,gSn=1.; vec3 gGlow=vec3(0.);
float mTile(float l){return TILES;}
mat3 tbnOf(vec3 p,vec3 N,vec2 uv){vec3 q0=dFdx(p),q1=dFdy(p);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,N),b=cross(N,q0);vec3 T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float d=max(dot(T,T),dot(B,B));float s=d<1e-18?0.:inversesqrt(d);return mat3(T*s,B*s,N);}
uniform sampler2D tVn; uniform float uFast; uniform float uBias; uniform float uCut; uniform float uShd; uniform float uSoft; uniform int uNL;
float vn(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(tVn,(i+f*f*(3.-2.*f)+.5)*0.00390625,0.).r;}
#if NUM_SPOT_LIGHTS>0
float vx(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);} // the same worked out in full, for shapes that are measured from pixel to pixel
#endif
#if NUM_SPOT_LIGHTS>0
// Lamps on behind curtains at night, where the rooms themselves are too far away to be lit. The place decides, so a window stays the same up close and far off
vec3 winGlow(vec3 p){ if(uRealm.x>0.||uDay>.5)return vec3(0.); float fl=floor(p.y/2.7),k=smoothstep(.50,.60,vn(p.xz*.21+fl*17.3)); if(k<.01)return vec3(0.);
  float t=vn(p.xz*.13+fl*5.1+40.),cu=.72+.28*sin((p.x+p.z)*46.),y=fract(p.y/2.7); return mix(vec3(1.,.58,.24),vec3(1.,.74,.46),t)*cu*(.55+.6*smoothstep(.15,.75,y))*k*(1.-2.*uDay)*.42; }
#endif
#ifdef M_PRIM
// Print, folds and joints drawn on single pieces (piece field lb: kind + 16 x variant). u, v run 0..1 over the face.
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}
float bnd(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
float words(vec2 p,vec2 fw,float s){float r=floor(p.y),f=fract(p.y),o=h1(r+s);float k=step(h1(floor(p.x*(1.2+o)+o*9.)+r*13.+s),.76)*bnd(f,.28,.70,fw.y);return mix(k,.32,smoothstep(.3,.8,max(fw.x,fw.y)));}
vec3 gCol; float gStain=0.;
vec3 hueOf(float h){return h<.17?vec3(.55,.05,.04):h<.34?vec3(.04,.12,.38):h<.48?vec3(.80,.48,.05):h<.62?vec3(.05,.24,.10):h<.75?vec3(.80,.76,.64):h<.88?vec3(.60,.18,.03):vec3(.20,.07,.24);}
void packet(vec2 q,vec2 fw,float s,inout vec3 c){ // front of a packet: name panel, picture, small print
  float l=dot(c,vec3(.3,.6,.1)),t=h1(s+2.3); vec3 a=l>.28?c*.16:vec3(.82,.79,.70),b=hueOf(h1(s+7.7)); vec3 o=c;
  if(t<.34){ o=mix(o,a,bnd(q.y,.60,.86,fw.y)); o=mix(o,c,bnd(q.y,.66,.80,fw.y)*words(vec2(q.x*4.6,.5),fw*4.6,s)*bnd(q.x,.12,.88,fw.x)); o=mix(o,b,1.-smoothstep(.9,1.05,length((q-vec2(.5,.32))/vec2(.32,.17)))); }
  else if(t<.67){ float d=q.y+q.x*.35; o=mix(o,b,bnd(d,.42,.74,fw.y*1.4)); o=mix(o,a,bnd(q.y,.74,.88,fw.y)*words(vec2(q.x*3.8,.5),fw*3.8,s)*bnd(q.x,.1,.9,fw.x)); }
  else { o=mix(o,vec3(.80,.78,.72),bnd(q.y,.10,.52,fw.y)*bnd(q.x,.10,.90,fw.x)); o=mix(o,b,(1.-smoothstep(.9,1.05,length((q-vec2(.5,.72))/vec2(.36,.15))))); o=mix(o,vec3(.85),bnd(q.y,.68,.76,fw.y)*words(vec2(q.x*7.,.5),fw*7.,s)*bnd(q.x,.24,.76,fw.x)); }
  o=mix(o,a,.75*bnd(q.y,.06,.24,fw.y)*words(vec2(q.x*8.,q.y*26.),vec2(fw.x*8.,fw.y*26.),s)*bnd(q.x,.12,.88,fw.x)); c=o; }
#if defined(M_PRIM)&&!defined(LODMESH)&&!defined(IS_GLASS)
// Something to eat. n: 1 bread and rolls, 2 an apple, 3 an orange, 4 a sandwich, 5 a cake; its own colour stays the main one
void food(float n,float s,vec3 lp){ vec3 c=gCol,o=c; float up=lp.y/vOS.y*2.,r=length(lp.xz/vOS.xz)*2.,a=atan(lp.z,lp.x),f1=vn(lp.xz*70.+lp.y*50.+s),f2=vn(lp.xz*230.+lp.y*190.+s),w=length(fwidth(lp));
  if(n<1.5){ float bk=smoothstep(-.9,.9,up+(f1-.5)*.9); o=c*mix(vec3(1.45,1.40,1.25),vec3(.62,.46,.32),bk); float u=(lp.x+lp.z*.4)/.042+s,cut=(1.-smoothstep(.10,.17+w*20.,abs(fract(u)-.5)))*smoothstep(.15,.5,up); o=mix(o,vec3(.78,.58,.34),cut*.75); o=mix(o,vec3(.80,.76,.68),smoothstep(.62,.85,f1*.6+f2*.4)*smoothstep(.1,.8,up)*.6); gRough=.66; gNm+=vec2(f2-.5,f1-.5)*.35; }
  else if(n<2.5){ o*=.70+.60*vn(vec2(a*8.,up*1.4+s)); o=mix(o,vec3(.50,.42,.10),.75*smoothstep(.62,.12,r)*step(0.,up)*(.5+f1)); o=mix(o,vec3(.75,.62,.36),smoothstep(.80,.90,f2)*.5); o=mix(o,vec3(.05,.03,.015),(1.-smoothstep(.08,.13,r))*step(0.,up)); gRough=.20; gNm=vec2(0.); }
  else if(n<3.5){ o*=.92+.2*f1; gNm+=(vec2(vn(lp.xy*520.+s),vn(lp.zy*520.+s))-.5)*.5*smoothstep(.004,.001,w); o=mix(o,vec3(.10,.13,.03),(1.-smoothstep(.09,.14,r))*step(0.,up)); gRough=.40; }
  else if(n<4.5){ float y=up*.5+.5+(vn(lp.xz*60.+s)-.5)*.10; vec3 br=vec3(.74,.60,.40)*(.82+.3*f2); if(abs(up)>.93)o=mix(vec3(.55,.33,.13),vec3(.30,.14,.045),f1*.8)*(.85+.3*f2); else o=y<.32||y>.66?mix(br,vec3(.42,.22,.08),smoothstep(.40,.47,abs(up*.5))):y<.44?vec3(.62,.24,.20):y<.51?vec3(.86,.58,.10):vec3(.16,.36,.06)*(.6+.9*f1); gRough=.7; gNm+=vec2(f2-.5,f1-.5)*.4; }
  else { float dr=.30+.45*vn(vec2(a*3.4+s,3.)); vec3 sp=vec3(.58,.36,.15)*(.75+.5*f2); sp=mix(sp,vec3(.84,.76,.62),1.-smoothstep(.10,.14,abs(up+.25))); bool ic=up>1.-dr*1.5||up>.9; o=ic?c*(.94+.12*f1):sp; if(up>.9){ o=mix(o,c*.72,.6*(1.-smoothstep(.25,.4,abs(fract(a*1.91)-.5)))*step(.62,r)); o=mix(o,vec3(.52,.02,.03),1.-smoothstep(.20,.24,r)); } gRough=ic?.38:.8; }
  gCol=o; }
#endif
#if defined(M_PRIM)&&!defined(LODMESH)&&!defined(PRIM_ROUND)&&!defined(IS_GLASS)
vec3 gRn=vec3(0.); // a normal in view space that takes the place of the surface's own
// A row of n tins (k 2) or bottles (12) looked at from near by: the ray goes on into the block and finds them round, one by one
void rowOf(int k,float n,float s,vec3 c){ vec3 Z=normalize(fZ),Y=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz),X=cross(Y,Z),v=normalize(-vViewPosition),d=vec3(dot(v,X),dot(v,Y),dot(v,Z)),o=vOP-fO.xyz; o.y+=vOS.y*.5; float H=vOS.y,D=length(vViewPosition),px=length(fwidth(v))*D*.55,M=max(1.,floor(vOS.z*n/vOS.x+.35)); vec2 P=vec2(vOS.x/n,vOS.z/M),hs=vOS.xz*.5; float R=min(P.x,P.y)*(k==2?.47:.43); d.xz+=vec2(1e-5);
  vec3 b=hueOf(h1(s+7.7)),q=o+d*.0005; float best=1e9; vec3 N=vec3(0.),hp=vec3(0.); vec2 bc=vec2(0.); float cap=0.; vec2 st=sign(d.xz),cell=clamp(floor((q.xz+hs)/P),vec2(0.),vec2(n,M)-1.);
  for(int i=0;i<4;i++){ float id=h1(cell.x*3.7+cell.y*9.1+s*1.3); vec2 ce=(cell+.5)*P-hs+(vec2(id,h1(id*91.))-.5)*(P-2.*R)*.9; vec2 e=o.xz-ce; float A=dot(d.xz,d.xz),B=dot(e,d.xz),t,y,q2;
    float h_=k==2?H*.985:H*(.94+.05*h1(s*3.1)),kd=h1(s*2.3+n),y1=k==2?h_:h_*(kd<.4?.60:kd<.7?.52:.68),y2=h_*(kd<.4?.76:kd<.7?.80:.79),rn=R*(kd<.7?.34:.42);
    q2=B*B-A*(dot(e,e)-R*R); if(q2>0.){ t=(-B-sqrt(q2))/A; y=o.y+d.y*t; if(y>0.&&y<=y1+.0006&&t>-.002&&t<best){best=t;hp=vec3(e+d.xz*t,y);N=vec3(hp.x,0.,hp.y)/R;bc=ce;cap=0.;} }
    if(k==2){ t=(h_-o.y)/d.y; vec2 z=e+d.xz*t; if(t>-.002&&t<best&&dot(z,z)<R*R){best=t;hp=vec3(z,h_);N=vec3(0.,1.,0.);bc=ce;cap=1.;} }
    else { q2=B*B-A*(dot(e,e)-rn*rn); if(q2>0.){ t=(-B-sqrt(q2))/A; y=o.y+d.y*t; if(y>=y2&&y<h_&&t>-.002&&t<best){best=t;hp=vec3(e+d.xz*t,y);N=vec3(hp.x,0.,hp.y)/rn;bc=ce;cap=0.;} t=(h_-o.y)/d.y; vec2 z=e+d.xz*t; if(t>-.002&&t<best&&dot(z,z)<rn*rn){best=t;hp=vec3(z,h_);N=vec3(0.,1.,0.);bc=ce;cap=1.;} }
      float kk=(R-rn)/(y2-y1),r0=R-kk*(o.y-y1),dr=-kk*d.y,a_=A-dr*dr,b_=B-r0*dr,c_=dot(e,e)-r0*r0; q2=b_*b_-a_*c_; if(q2>0.&&abs(a_)>1e-5){ t=(-b_-sqrt(q2))/a_; if(a_<0.)t=(-b_+sqrt(q2))/a_; y=o.y+d.y*t; if(y>=y1-.0004&&y<y2+.0006&&t>-.002&&t<best){best=t;hp=vec3(e+d.xz*t,y);vec2 u=normalize(hp.xy);N=normalize(vec3(u.x,kk*1.5*sin(3.1416*clamp((y-y1)/(y2-y1),0.,1.)),u.y));bc=ce;cap=0.;} } }
    if(best<1e8)break; vec2 nx=((cell+.5+.5*st)*P-hs-o.xz)/d.xz; if(nx.x<nx.y)cell.x+=st.x; else cell.y+=st.y; if(cell.x<0.||cell.y<0.||cell.x>=n||cell.y>=M)break; }
  vec3 bk=vec3(.40,.375,.32); // as the board behind looks from here
  if(best>1e8){ vec3 e3=(sign(d)*vec3(hs.x,H*.5,hs.y)+vec3(0.,H*.5,0.)-o)/d; float t=min(e3.x,min(e3.y,e3.z)); vec3 w=o+d*t; bool fl=e3.y<=min(e3.x,e3.z)&&d.y<0.; vec2 g=abs(fract((w.xz+hs)/P)-.5)*P; // nobody there: the shelf below and the board behind, in the shade of the row
    gCol=fl?vec3(.50,.48,.42)*(.42+.58*smoothstep(R*.7,R*1.5,length(g))):bk*(.55+.45*smoothstep(.05,.95,w.y/H)); gRn=fl?Y:-Z*sign(d.z); gRough=.6; gNm=vec2(0.); return; }
  float a=hp.z/H,id=h1(floor((bc.x+hs.x)/P.x)*5.3+floor((bc.y+hs.y)/P.y)*2.9+s),u=(atan(hp.x,hp.y*(vON.z<-.5?-1.:1.))+(id-.5)*.7)/3.1416+.5,fu=px/(R*3.1416),fy=px/H; vec3 O=c; float rl=length(hp.xy)/R;
  if(k==2){ if(cap>.5){ O=vec3(.50)*(.75+.25*smoothstep(.82,.9,rl)-.35*bnd(rl,.90,.96,px/R)-.12*bnd(rl,.55,.60,px/R)); gMetal=.7; gRough=.34; }
    else { O=mix(O,b,bnd(a,.56,.84,fy)); O=mix(O,vec3(.86,.84,.78),bnd(a,.62,.78,fy)*words(vec2(u*5.,.5),vec2(fu*5.,.1),s)*bnd(u,.06,.94,fu)); O=mix(O,vec3(.82,.79,.70),.8*(1.-smoothstep(.95-fu*3.,1.05+fu*3.,length((vec2(u,a)-vec2(.5,.33))/vec2(.24,.17))))); float rim=1.-bnd(a,.045,.955,fy); O=mix(O,vec3(.5),rim); gMetal=rim*.7; gRough=mix(.38,.3,rim); N.y+=rim*(a>.5?.4:-.4); } }
  else { float cr=step(.905,a),l=bnd(a,.14,.47,fy)*bnd(u,-.12,1.12,fu); O=c*(.42+.5*pow(1.-abs(dot(N,vec3(d.x,0.,d.z))),2.)); O*=mix(1.,.72,bnd(a,.0,.50+.08*h1(s),fy)); vec3 lb=mix(vec3(.80,.77,.68),b,bnd(a,.31,.40,fy)); lb=mix(lb,vec3(.12),.75*words(vec2(u*8.,a*22.),vec2(fu*8.,fy*22.),s)*bnd(u,.08,.92,fu)*(1.-bnd(a,.29,.42,fy))); O=mix(O,lb,l); O=mix(O,b*(.85+.15*step(.5,fract(u*14.))),cr); gRough=mix(mix(.07,.55,l),.45,cr); gSpec=1.; }
  gRn=normalize(X*N.x+Y*N.y+Z*N.z); float in_=min(hs.y-abs(hp.y+bc.y),.2),gap=1.-abs(dot(N.xz,vec2(0.,1.))); gAO*=mix(1.,.45,smoothstep(.0,.16,best))*(1.-.45*gap*gap*(1.-cap)*.5)*mix(.62,1.,smoothstep(0.,.12,a)); O*=mix(1.,.55,smoothstep(.02,.2,best)); gNm=vec2(0.); float g_=dot(N.xz,normalize(d.xz)),cv=clamp((k==2?R:length(hp.xy))*(1.-sqrt(max(0.,1.-g_*g_)))/px,0.,1.); if(cap<.5)O=mix(bk*.6,O,.35+.65*cv); gCol=O; } // the last pixel of a round side is half the board behind
#endif
void deco(int lb,vec3 an){
  int k=lb&15; float n=float(lb>>4),s=h1(floor(fO.x*7.3)+floor(fO.z*5.1)*3.7+fO.y*2.1)*37.; vec3 lp=vOP-fO.xyz,d3=fwidth(vOP); vec3 c=gCol;
  if(k==0){
  #if !defined(LODMESH)&&!defined(IS_GLASS)
  food(n,h1(floor(fO.x*31.)+floor(fO.z*37.)*3.7)*37.,lp);
  #endif
  return; }
  bool top=an.y>.6,side=an.x>.6; vec2 q=side?vec2(lp.z/vOS.z,lp.y/vOS.y)+.5:vec2(lp.x/vOS.x,lp.y/vOS.y)+.5,m=side?vOS.zy:vOS.xy,fw=(side?d3.zy:d3.xy)/m; if(!side&&vON.z<0.)q.x=1.-q.x;
  #ifdef PRIM_ROUND
  { float a=vQ.y/vOS.y+.5; fw=vec2(fwidth(vQ.x)/max(vOS.x,.01),d3.y/vOS.y);
    if(k==2){ float tn=step(.5,n); vec3 L=c; // a tin with a paper label (n 0), or a bottle or jar with a band (n 1)
      if(top){ if(tn<.5){float r=length(lp.xz)/vOS.x*2.;c=vec3(.42)*(.7+.3*smoothstep(.75,.85,r)-.3*bnd(r,.86,.94,.03));gMetal=.6;gRough=.35;} }
      else{ float u=vQ.x/(vOS.x*3.1416)*2.; vec3 b=hueOf(h1(s+7.7)),w=dot(c,vec3(.3,.6,.1))>.28?c*.16:vec3(.82,.79,.70); float f=fract(u);
        if(tn>.5){ float in2=bnd(a,.22,.62,fw.y); c=mix(c,vec3(.80,.77,.68),in2); c=mix(c,b,bnd(a,.42,.56,fw.y)); c=mix(c,vec3(.1),in2*bnd(a,.26,.40,fw.y)*words(vec2(f*7.,a*16.),vec2(fw.x*7.,fw.y*16.),s)*.8); }
        else { c=mix(c,b,bnd(a,.56,.84,fw.y)); c=mix(c,vec3(.86,.84,.78),bnd(a,.62,.78,fw.y)*words(vec2(f*4.,.5),fw*4.,s)*bnd(f,.12,.88,fw.x)); c=mix(c,w,.0+.8*(1.-smoothstep(.9,1.1,length((vec2(f,a)-vec2(.5,.33))/vec2(.2,.15))))); float rim=1.-bnd(a,.05,.95,fw.y); c=mix(c,vec3(.45),rim); gMetal=rim*.6; } }
      gCol=c; }
    return; }
  #endif
  if(k==1||k==3){ if(top){gCol=c*.8;return;} float N=k==3&&!side?max(n,1.):1.; vec2 p=vec2(q.x*N,q.y); float e=fract(p.x),w=fw.x*N; packet(vec2(e,p.y),vec2(w,fw.y),s,c);
    if(N>1.5)c*=1.-.75*(1.-bnd(e,.03,.97,.015+w*.6)); c*=1.-.35*(1.-bnd(q.y,.012,.985,fw.y)); gCol=c; }
  #if defined(M_PRIM)&&!defined(LODMESH)&&!defined(PRIM_ROUND)&&!defined(IS_GLASS)
  else if((k==2||k==12)&&n>.5&&uFast<.5&&vOS.x>=vOS.z*.5&&dot(vViewPosition,vViewPosition)<30.){ rowOf(k,n,s,c); return; }
  #endif
  else if(k==2||k==12){ // a row of n tins (2) or bottles (12) on one block, each shaded round, the gaps dark
    if(top){ vec2 z=fract(vec2(lp.x/vOS.x+.5,0.)*n)-.5; gCol=k==2?vec3(.36)*(1.-smoothstep(.4,.5,abs(z.x))*.7):c*.12; return; }
    float N=side?1.:max(n,1.),x=q.x*N,e=fract(x)*2.-1.,w=fw.x*N*2.,hw=k==2?.95:mix(mix(.86,.30,smoothstep(.62,.76,q.y)),.36,step(.90,q.y)); float rd=e/hw,in3=1.-smoothstep(1.-w/hw,1.,abs(rd)); vec3 b=hueOf(h1(s+7.7)),o=c; vec2 p=vec2(rd*.35+.5,q.y);
    if(k==2){ o=mix(o,b,bnd(q.y,.56,.84,fw.y)); o=mix(o,vec3(.86,.84,.78),bnd(q.y,.62,.78,fw.y)*words(vec2(p.x*5.,.5),fw*vec2(N*2.,1.),s)); o=mix(o,vec3(.82,.79,.70),.8*(1.-smoothstep(.9,1.1,length((p-vec2(.5,.33))/vec2(.17,.15))))); float rim=1.-bnd(q.y,.05,.95,fw.y); o=mix(o,vec3(.42),rim); gMetal=rim*.5; }
    else { o*=.75; float l=bnd(q.y,.16,.50,fw.y); o=mix(o,vec3(.80,.77,.68),l); o=mix(o,b,bnd(q.y,.32,.45,fw.y)); o=mix(o,vec3(.12),l*.7*words(vec2(p.x*8.,q.y*22.),vec2(fw.x*N*3.,fw.y*22.),s)); o=mix(o,b,step(.90,q.y)); gRough=mix(.12,.5,l); }
    float cv=sqrt(max(0.,1.-rd*rd)); o*=.35+.7*cv; if(an.z>.6)gNm.x+=clamp(rd,-1.,1.)*.75*sign(vON.z); gCol=mix(c*.05+.008,o,in3); }
  else if(k==4){ if(vOS.y>.9){gThin=1.; gCol=c*(1.-.2*bnd(.5+lp.y/vOS.y,.03,.045,fw.y)); return;} float x=lp.x+.012*sin(lp.y*2.3+s),f=sin(x*78.+sin(x*31.+s)*1.3),g=smoothstep(.10,.03,d3.x); float up=.5+lp.y/vOS.y; gCol=c*(1.-.30*g*(.5-.5*f)); if(an.z>.4)gNm.x+=cos(x*78.+sin(x*31.+s)*1.3)*.55*g; gCol*=1.-.25*bnd(up,.955,.975,fw.y); }
  else if(k==5){ float f=fract(lp.y/.048),g=1.-smoothstep(.2,.6,d3.y/.048); gCol=c*mix(.9,mix(.58,1.04,smoothstep(0.,.55,f))*(1.-.3*bnd(f,.93,1.1,.03)),g); gNm.y+=(.5-f)*.5*g; float t=abs(abs(q.x-.5)-.32)*m.x; gCol*=1.-.25*(1.-smoothstep(.004,.008,t)); gRough=.5; }
  else if(k==6){ if(an.z>.6){ vec2 e2=min(q,1.-q)*m; float w=max(d3.x,d3.y),e=min(e2.x,e2.y),st=min(.062,.22*min(m.x,m.y)); float gv=bnd(e,st,st+.008,max(w,.0015)); gCol=c*(1.-.42*gv)*(1.-.05*step(st,e)); float edge=1.-smoothstep(.0,.004+w,e); gCol*=1.-.35*edge; } }
  else if(k==7){ if(an.z>.6){ vec2 T=n<.5?vec2(.15,.075):vec2(.108,.108); vec2 p=vec2(vOP.x,lp.y)/T; if(n<.5)p.x+=.5*mod(floor(p.y),2.); vec2 id=floor(p),f=fract(p),w=vec2(d3.x,d3.y)/T; float g=bnd(f.x,.018,.982,.012+w.x*.6)*bnd(f.y,.03,.97,.02+w.y*.6); gCol=mix(vec3(.46,.45,.42),c*(.93+.12*h1(id.x*3.1+id.y*17.)),g); gRough=mix(.8,.16,g); gNm*=.3; } }
  else if(k==8){ if(an.z>.6){ float mt=n<8.?min(.05,.16*min(m.x,m.y)):0.; vec2 e2=min(q,1.-q)*m; float w=max(d3.x,d3.y),inn=smoothstep(mt-w,mt+w,min(e2.x,e2.y)); vec2 p=q,ap=vec2(m.x/m.y,1.); vec3 b=hueOf(h1(s+n)); int v=int(n)&7; vec3 o;
      if(v<3){ float hz=.42+.12*h1(s),hl=hz+.16*(vn(vec2(p.x*3.+s,2.))-.35),h2=hz*.72+.10*(vn(vec2(p.x*6.+s,7.))-.4); o=mix(vec3(.62,.66,.62),mix(vec3(.20,.34,.50),vec3(.78,.50,.26),step(.6,h1(s+4.))),smoothstep(hz,1.,p.y)); o=mix(o,vec3(.18,.24,.24),smoothstep(hl+.01,hl-.01,p.y)); o=mix(o,c*.5+vec3(.05,.08,.02),smoothstep(h2+.01,h2-.01,p.y)); if(v==1)o=mix(o,vec3(.36,.46,.52)*(.8+.4*vn(p*vec2(6.,50.))),step(p.y,hz*.55)); o*=.85+.3*vn(p*vec2(30.,22.)); }
      else if(v==3){ vec2 z=(p-vec2(.5,.56))*ap; o=c*(.35+.35*p.y); float bd=length((p-vec2(.5,.08))*ap/vec2(.34,.32)); o=mix(o,b*.5,1.-smoothstep(.97,1.03,bd)); o=mix(o,vec3(.10,.06,.04),1.-smoothstep(.97,1.05,length((z-vec2(0.,.03))/vec2(.165,.215)))); o=mix(o,vec3(.62,.38,.27),1.-smoothstep(.97,1.05,length((z+vec2(0.,.02))/vec2(.12,.165)))); }
      else if(v==4){ vec2 z=p*vec2(floor(3.*max(ap.x,.67)+.5),3.),g=floor(z),f=fract(z); float t=h1(g.x*7.+g.y*3.+s); if(t>.5)f.x=1.-f.x; if(fract(t*7.)>.5)f.y=1.-f.y; float d=length(f),w1=fw.y*3.; // quarter circles in a few colours
        vec3 b2=hueOf(h1(s+n+2.)),pa=vec3(.80,.75,.64); if(dot(abs(b-pa),vec3(1.))<.6)b=vec3(.55,.24,.14); o=mix(pa,fract(t*13.)>.6?b2:b,1.-smoothstep(.94-w1,.94+w1,d)); o=mix(o,pa,1.-smoothstep(.62-w1,.62+w1,d)); o=mix(o,fract(t*29.)>.5?vec3(.10,.10,.11):b2,1.-smoothstep(.31-w1,.31+w1,d)); }
      else if(v==5){ o=c*.6+.25; for(int i=0;i<5;i++){ float fi=float(i); vec2 z=(p-vec2(.5+.17*sin(fi*2.4+s),.60+.13*cos(fi*2.4+s)))*ap; float r=length(z),an_=atan(z.y,z.x); o=mix(o,vec3(.12,.22,.07),bnd(p.x,.485+.03*sin(fi+p.y*6.),.50+.03*sin(fi+p.y*6.),.006)*step(p.y,.6)); o=mix(o,hueOf(h1(fi+s)),1.-smoothstep(.09,.10,r*(1.+.25*sin(an_*6.)))); } o=mix(o,b*.6,1.-smoothstep(.97,1.03,length((p-vec2(.5,.2))*ap/vec2(.13,.17)))); }
      else if(v==6){ o=mix(vec3(.52,.62,.66),vec3(.76,.72,.62),p.y); o=mix(o,vec3(.10,.22,.28)*(.8+.5*vn(p*vec2(9.,60.))),step(p.y,.4)); vec2 z=(p-vec2(.52,.4))*ap; o=mix(o,vec3(.86,.84,.78),step(0.,z.y)*step(abs(z.x-.02)+z.y*.36,.13)); o=mix(o,vec3(.20,.08,.05),bnd(z.y,-.05,.005,.004)*step(abs(z.x),.16+z.y)); }
      else { o=vec3(.80,.77,.67)*(.95+.08*vn(p*vec2(9.,7.))); vec2 z=(p-vec2(.5,.0))*ap; z.x-=.03*sin(p.y*4.+s); vec3 g=mix(vec3(.10,.17,.07),b*.45,.35); // a pressed plant
        o=mix(o,g*.7,bnd(z.x,-.004,.004,fw.x*ap.x+.002)*bnd(p.y,.10,.80,.01)); for(int i=0;i<7;i++){ float fi=float(i),l=.20*(1.-.09*fi)*min(1.,ap.x*1.25); vec2 a=vec2(abs(z.x),p.y-.20-.088*fi)*mat2(.80,-.60,.60,.80); a.x/=l; float e=a.x*(1.-a.x)*4.,h_=.030*sqrt(max(e,0.))*step(0.,a.x)*step(a.x,1.);
          o=mix(o,g*(.75+.5*h1(fi+s)+.35*smoothstep(.0,.03,abs(a.y))),1.-smoothstep(h_-.004,h_+.002,abs(a.y)+step(h_,.0005))); } }
      gCol=mix(vec3(.80,.78,.72),o,inn); gRough=.32; gNm*=.3; } }
  else if(k==9){ if(an.z>.6){ float R=max(5.,floor(m.y/.075)); vec3 w=dot(c,vec3(.3,.6,.1))>.28?c*.12:vec3(.84,.81,.72),b=hueOf(h1(s+1.)); float cl=n>1.?n:1.,x=q.x*cl,f=fract(x); vec3 o=c; // printed board or poster, n columns
      o=mix(o,b,bnd(q.y,.80,.96,fw.y)*bnd(q.x,.03,.97,fw.x)); o=mix(o,vec3(.86,.83,.75),bnd(q.y,.83,.93,fw.y)*words(vec2(q.x*5.,.5),fw*5.,s)*bnd(q.x,.12,.88,fw.x)); vec2 z=vec2(f*m.x/cl/.045,q.y*R); vec2 fz=vec2(fw.x*m.x/.045,fw.y*R);
      if(n<.5){ vec2 z2=(q-vec2(.5,.49))*vec2(m.x/m.y,1.); float in5=bnd(q.x,.08,.92,.004)*bnd(q.y,.24,.76,.004),t=h1(s+9.); vec3 h=hueOf(h1(s+5.)); // a sun with rays, a hill at dusk, a bottle, or a jar and fruit
        if(t<.25){ float an_=atan(z2.y+.14,z2.x); o=mix(o,mix(h,vec3(.85,.72,.40),step(.5,fract(an_*2.86))),in5); o=mix(o,vec3(.86,.80,.62),1.-smoothstep(.13,.135,length(z2+vec2(0.,.05)))); }
        else if(t<.5){ o=mix(o,mix(vec3(.85,.45,.18),vec3(.30,.42,.55),(q.y-.24)/.52),in5); o=mix(o,vec3(.90,.80,.50),in5*(1.-smoothstep(.07,.075,length(z2-vec2(.08,.05))))); o=mix(o,h*.5,in5*step(q.y,.40+.10*sin(q.x*5.+s))); o=mix(o,h*.22,in5*step(q.y,.32+.05*sin(q.x*11.+s))); }
        else if(t<.75){ o=mix(o,h,in5); float bw=mix(.075,.028,smoothstep(.06,.12,z2.y)); o=mix(o,vec3(.10,.16,.09),step(abs(z2.x),bw)*bnd(z2.y,-.21,.20,.004)); o=mix(o,vec3(.84,.80,.68),step(abs(z2.x),.075)*bnd(z2.y,-.13,.0,.004)); }
        else { o=mix(o,vec3(.80,.74,.58),in5); for(int i=0;i<3;i++){vec2 c2=z2-vec2(float(i-1)*.13,-.09+.05*float(i&1));o=mix(o,hueOf(h1(float(i)+s))*(1.1-length(c2)*3.),1.-smoothstep(.078,.082,length(c2)));} o=mix(o,h,in5*step(q.y,.31)); } o=mix(o,w,bnd(q.y,.06,.2,.01)*words(z,fz,s)*bnd(q.x,.1,.9,.01)); } else o=mix(o,w,words(z,fz,s)*bnd(q.y,.05,.76,.01)*(bnd(f,.07,.66,.01)+bnd(f,.80,.93,.01)));
      gCol=o; gRough=.5; } }
  else if(k==10){ if(!top){ float x=(side?lp.z:lp.x)/.036+40.,i=floor(x),f=fract(x),w=d3.x/.036,h=.80+.2*h1(i*3.3+s); vec3 o=hueOf(h1(i*7.1+s))*(.45+.7*h1(i+s))+.02; o=mix(o,vec3(.74,.66,.42),.8*(bnd(q.y,.14,.17,fw.y)+bnd(q.y,.72,.75,fw.y))); o=mix(o,vec3(.78,.72,.56),step(.35,h1(i*5.+s))*bnd(q.y,.28,.62,fw.y)*bnd(f,.36,.62,.05+w)*step(.3,fract(q.y*17.+i*.3))); o*=.45+.55*bnd(f,.08,.92,.08+w); o*=step(q.y,h); gCol=mix(o,vec3(.12,.09,.07),smoothstep(.5,1.4,w)*.6); } }
  else if(k==13){ if(top){ vec2 p=lp.xz,e2=vOS.xz*.5-abs(p); float e=min(e2.x,e2.y); vec3 a=hueOf(h1(n+3.)),b=vec3(.62,.54,.40),o=c; float rk=h1(s*1.7+5.);
    if(rk<.52){ o=mix(o,b,bnd(e,.07,.10,.006)); o=mix(o,a*.7,bnd(e,.12,.24,.006)); o=mix(o,b,bnd(e,.13,.23,.006)*(1.-smoothstep(.30,.36,abs(fract((e2.x<e2.y?p.y:p.x)/.14)-.5)+abs(e-.18)*4.))); o=mix(o,b*.9,bnd(e,.26,.28,.005));
      if(e>.3){ vec2 g=abs(fract(p/vec2(.34,.34)+.5)-.5); float z=g.x+g.y; o=mix(o,a*.8,1.-smoothstep(.20,.22,z)); o=mix(o,b,1.-smoothstep(.08,.10,z)); float M=length(p/vOS.xz); o=mix(o,a*.6,1.-smoothstep(.20,.21,M)); o=mix(o,b,bnd(M,.18,.2,.004)); } }
    else { bool zz=rk>.76; float u=zz?p.y/.19+abs(fract(p.x/.34)-.5)*1.5+40.:p.x/.15+40.,t=h1(floor(u)*2.7+floor(s*50.)),f=fract(u); vec3 a2=hueOf(h1(n+8.)); o=t<.34?c:t<.58?b:t<.8?a*.75:a2*.75; o=mix(o,b*.55,zz?1.-bnd(f,.07,.93,.03):0.); o=mix(o,b*(.8+.2*step(.5,fract((e2.x<e2.y?p.y:p.x)*60.))),1.-smoothstep(.030,.036,e)); } // broad stripes, or zigzags: woven, with a fringe
      o=mix(vec3(dot(o,vec3(.3,.55,.15))),o,.46)*(.86+.3*vn(p*2.3+s))+.022; gCol=o*(.8+.35*vn(p*90.)*(1.-smoothstep(.004,.012,d3.x))); } }
  else if(k==11){ if(an.z>.6){ // a church window: strips of ruby and blue, small diamonds, three roses, all held by lead
    vec2 p=(q-.5)*m,e2=.5*m-abs(p); float e=min(e2.x,e2.y),aa=.0025+d3.y*.7,u=p.x/.13+p.y/.2,v=p.x/.13-p.y/.2,h=h1(floor(u)*7.1+floor(v)*3.3+n); vec3 o=mix(vec3(.95,.72,.34),vec3(.62,.78,.52),step(.45,h)); o=mix(o,vec3(.93,.88,.70),step(.7,h)); float ld=min(min(fract(u),1.-fract(u)),min(fract(v),1.-fract(v)))*.10;
    float by=e2.x<e2.y?p.y:p.x,bi=floor(by/.17); if(e<.075){ o=mix(vec3(.72,.05,.06),vec3(.06,.16,.62),step(.5,fract(bi*.5+n*.25))); ld=min(abs(e-.075),min(fract(by/.17),1.-fract(by/.17))*.17); } else ld=min(ld,e-.075);
    float cy=(floor((p.y+m.y*.5)/m.y*3.)+.5)/3.*m.y-m.y*.5; vec2 r2=p-vec2(0.,cy); float r=length(r2),R=min(m.x*.5-.10,m.y/6.-.04),t=atan(r2.y,r2.x)/6.28318+.5; if(r<R){ float pt=n<1.5?8.:12.,f=fract(t*pt),w=r*6.28/pt; vec3 A=mod(n+floor(cy*2.+9.),2.)<.5?vec3(.05,.14,.60):vec3(.70,.05,.07),B=vec3(.96,.66,.16);
      float pe=R*(.60+.24*sin(f*3.14159)); o=r<R*.24?B:r<pe?mix(A,A.zyx,step(.5,fract(floor(t*pt)*.5))):r<R*.88?vec3(.90,.86,.72):B; ld=min(min(abs(r-R*.24),abs(r-pe)),min(abs(r-R*.88),abs(r-R))); if(r>R*.24&&r<pe)ld=min(ld,min(f,1.-f)*w); } else ld=min(ld,abs(r-R));
    o*=.72+.5*vn(p*9.+n*4.)+.12*vn(p*41.); gCol=o*smoothstep(.0045,.0045+aa,ld); gStain=vON.z<0.?1.:2.; } }
  else if(k==15){ if(an.z>.6){ vec3 r=reflect(normalize(vWP-cameraPosition),normalize((vec4(fZ,0.)*viewMatrix).xyz)); float w=smoothstep(.10,.0,abs(fract(atan(r.z,r.x)*.8)-.5)-.16)*bnd(r.y,-.05,.34,.05); gCol=mix(mix(vec3(.13,.10,.07),vec3(.36,.35,.33),smoothstep(-.42,-.30,r.y)),vec3(.95,1.,1.),w*uDay*.8); gMetal=0.; gRough=.12; gNm=vec2(0.); } } // a mirror: a plain room with a window, seen the way it would turn
  else if(k==14&&n>.5){ if(an.z>.6){ // the back of shop shelving: pegboard between slotted posts, a coloured band along the top
    float w=max(d3.x,d3.y),t=(.5-lp.y/vOS.y)*vOS.y; vec2 g=(fract(vec2(lp.x,t)/.05)-.5)*.05; float hole=1.-smoothstep(.0045-w*.5,.0045+w*.5,length(g)); hole=mix(hole,.025,smoothstep(.008,.022,w));
    float px=abs(abs(fract(lp.x/.6+.5)-.5)*.6),post=1.-smoothstep(.014,.014+w,px); vec3 o=c*(1.-.72*hole*(1.-post)); o=mix(o,c*(.80-.35*bnd(fract(t/.03),.2,.75,.05+w/.03)*(1.-smoothstep(.003,.003+w,px))),post);
    vec3 b=n<1.5?vec3(.05,.22,.11):n<2.5?vec3(.05,.15,.38):n<3.5?vec3(.55,.09,.04):n<4.5?vec3(.04,.27,.25):vec3(.24,.10,.05); o=mix(o,b,1.-smoothstep(.085,.085+w,t)); o=mix(o,vec3(.80,.78,.70),bnd(t,.094,.104,w)); gCol=o; gNm*=.3; gRough=.42; } }
  else if(k==14){ if(an.z>.6){ float x=lp.x/.19+s,f=fract(x); gCol=mix(c,vec3(.84,.82,.74),bnd(f,.12,.52,.02+d3.x/.19)); gCol=mix(gCol,vec3(.5,.05,.04),bnd(f,.2,.42,.02)*bnd(q.y,.3,.7,.1)); } }
}
#endif
`;
// Runs in place of map_fragment: sets diffuseColor, gRough, gNm, gUv, gIn.
const FMAP=`
#ifdef M_PRIM
{
  vec3 on=vON,an=abs(on); vec4 tnt=vec4(fT.rgb,fL.x); gIn=fL.y; gEm=fT.w;
  // Where two panels meet, a sample or two lands on the end of one of them, right at its front edge, and drew a dotted line along every joint: take the front's look there
  float dz_=vOP.z-fO.z; if(fO.w<.0005&&an.z<.5&&vOS.z<.6&&vOS.z*.5-abs(dz_)<.002+2.5*fwidth(vOP.z)){gLip=dot(vViewPosition,fZ)<0.?-1.:1.;on=an=vec3(0.,0.,1.);on.z*=gLip;}
  bool back=on.z<-.5&&fI.w>=0.;
  if(back){tnt=vec4(fI.rgb,fI.w);gIn=1.;}
  else if(fI.w>=0.&&an.z<.5&&vOP.z-fO.z<0.){gIn=1.;if(fO.w>.0005)tnt=vec4(fI.rgb,fI.w);} // the room half of a wall's end faces belongs to the room
  else if(fL.z>.5&&an.z<.5&&fO.w<.0005) tnt=vec4(vec3(1.),float(L_BROKEN));
  #ifdef PRIM_ROUND
  vec2 q=vQ;
  #else
  vec2 q; vec2 fs;
  if(an.x>an.y&&an.x>an.z){q=vec2(vOP.z,vOP.y);fs=vOS.zy;}
  else if(an.y>an.z){q=vec2(vOP.x,vOP.z);fs=vOS.xz;}
  else {q=vec2(vOP.x,vOP.y);fs=vOS.xy;}
  if(fO.w>.0005){ if(fs.y>fs.x*1.05)q=q.yx; q+=fract(fO.xz*.731)*3.; }
  #endif
  float lay=floor(tnt.w+.5); gUv=q/mTile(lay);
  bool wood_=lay==float(L_WGRAIN)||lay==float(L_WWORN),hall_=gIn>.5&&fO.w>.0005; if(hall_)gUv*=wood_?1.9:lay==float(L_PLASTIC)||lay==float(L_LEATHER)?2.6:1.; // on furniture the grain is finer than on a wall
  vec4 c=texture(tC,vec3(gUv,lay),uBias); vec4 n=texture(tN,vec3(gUv,lay),uBias);
  if(lay==float(L_BRICK))tnt.rgb=mix(vec3(.88)*(.35+.65*dot(tnt.rgb,vec3(.3,.59,.11))),tnt.rgb,smoothstep(.015,.07,c.r-c.b)); // paint the bricks, not the mortar
  diffuseColor.rgb=c.rgb*tnt.rgb*(lay==float(L_BROKEN)?1.:1.18); gNm=n.xy*2.-1.; gRough=n.b;
  if(hall_){ if(wood_){ float l_=dot(c.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,tnt.rgb*mix(vec3(l_),textureLod(tC,vec3(gUv,lay),9.).rgb,.8)*1.18,.45); gNm*=.55; gRough=mix(gRough,.42,.6); } else if(lay==float(L_PLASTIC))gNm*=.35;
    if(uFast<.5&&(lay==float(L_FABRIC)||lay==float(L_LEATHER)||lay==float(L_LINEN))&&fO.w>.018){ vec2 w_=q+fO.zx*3.1,e_=vec2(.012,0.); float a_=vn(w_*5.)*.7+vn(w_*vec2(11.,8.))*.3; vec2 g_=vec2(vn((w_+e_)*5.)*.7+vn((w_+e_)*vec2(11.,8.))*.3,vn((w_+e_.yx)*5.)*.7+vn((w_+e_.yx)*vec2(11.,8.))*.3)-a_; gNm-=clamp(g_*2.2,-.26,.26); diffuseColor.rgb*=.90+.2*a_; } } // cloth is never flat
  if(hall_&&uFast<.5){ float nr_=smoothstep(9.,3.,length(vWP-cameraPosition)); if(nr_>0.){ // years of use: edges rubbed pale, tops not equally smooth everywhere
    #ifndef PRIM_ROUND
    if(vOS.x+vOS.y+vOS.z<9.){ vec3 ed_=max(vOS*.5-abs(vOP-fO.xyz),0.); float md_=max(min(ed_.x,ed_.y),min(max(ed_.x,ed_.y),ed_.z)),n_=vn(q*31.+fO.xz)*.6+vn(q*113.)*.4,we_=nr_*smoothstep(.016*smoothstep(.36,.80,n_)+.0015,.0,md_);
      if(wood_)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.55+vec3(.030,.021,.012),we_*.62); else if(lay==float(L_PAINT)||lay==float(L_PLASTIC))diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb,vec3(.20,.19,.18),.55),we_*.55); }
    #else
    if(lay==float(L_PLASTIC)&&vOS.y>.008&&vOS.y<.0165&&on.y>.5&&vOS.x>.15&&vOS.x<.32&&min(tnt.r,tnt.b)>.42&&abs(normalize(cross(dFdx(vWP),dFdy(vWP))).y)>.95){ vec2 l_=(vOP.xz-fO.xz)/(vOS.x*.5); float r_=length(l_),h_=h1(floor(fO.x*9.)+floor(fO.z*7.)*3.7),w_=fwidth(r_)+.01; // a plate: a flat middle and a rim that rises, some with a coloured line
      gNm=-l_/max(r_,.01)*.42*(smoothstep(.60,.68,r_)-smoothstep(.90,.98,r_)); gRough=.16; gAO*=1.-.22*smoothstep(.10,.0,abs(r_-.63)); if(h_>.4)diffuseColor.rgb=mix(diffuseColor.rgb,h_>.7?vec3(.10,.17,.34):vec3(.36,.12,.09),bnd(r_,.86,.90,w_)*.85); }
    #endif
    if(wood_&&on.y>.7)gRough=clamp(gRough+nr_*(vn(q*4.3)*.6+vn(q*13.)*.4-.5)*.34,.12,1.); } }
  if(lay==float(L_TILE)&&gIn>.5)diffuseColor.rgb=mix(diffuseColor.rgb,tnt.rgb*.80,.35);
  if(lay==float(L_WPAPER)){ vec3 av_=textureLod(tC,vec3(gUv,lay),9.).rgb; float b_=tnt.b<=.0031308?tnt.b*12.92:1.055*pow(tnt.b,1./2.4)-.055; int pr_=int(b_*255.+.5)&3; // three prints
    if(pr_==0)diffuseColor.rgb=mix(diffuseColor.rgb,tnt.rgb*av_*1.18,.42);
    else{ vec3 o_=tnt.rgb*av_*1.18; float w_=max(fwidth(q.x),fwidth(q.y));
      if(pr_==1){ float x_=fract(q.x/.17); o_*=mix(1.,.80,bnd(x_,.0,.42,w_/.17)); o_*=mix(1.,.72,bnd(x_,.60,.64,w_/.17)+bnd(x_,.78,.82,w_/.17)); }
      else{ vec2 g_=q/vec2(.21,.25); float r_=floor(g_.x); g_.y+=mod(r_,2.)*.5; vec2 c_=(fract(g_)-.5)*vec2(.21,.25); float a_=atan(c_.y,c_.x),l_=length(c_),h_=h1(floor(g_.y)*3.1+r_*7.7); vec3 f_=mix(vec3(.42,.14,.13),vec3(.16,.22,.38),step(.5,h_));
        o_=mix(o_,mix(o_,vec3(.13,.24,.12),.62),(1.-smoothstep(.0035,.0035+w_,abs(c_.x+.012*sin(c_.y*40.))))*step(c_.y,0.)*step(-.075,c_.y)); for(int i=0;i<2;i++){ vec2 e_=c_-vec2(float(i)*.05-.025,-.042); o_=mix(o_,mix(o_,vec3(.13,.24,.12),.62),1.-smoothstep(.9,.9+w_*70.,length(e_/vec2(.021,.009)))); }
        o_=mix(o_,mix(o_,f_,.66),1.-smoothstep(0.,w_+.001,l_-.024*(1.+.28*cos(a_*5.+h_*6.)))); o_=mix(o_,vec3(.72,.55,.20),1.-smoothstep(.006,.007+w_,l_)); }
      diffuseColor.rgb=mix(o_,diffuseColor.rgb,.12); } }
  if(lay==float(L_BRUSH))gMetal=.75; if(lay==float(L_CORR)||lay==float(L_RMET))gMetal=.35; if(lay==float(L_PAINT))gMetal=.12;
  if(fL.w>.5){gCol=diffuseColor.rgb;deco(int(fL.w+.5),an);diffuseColor.rgb=gCol;}
  if(lay==float(L_BRICK)&&gIn<.5&&uFast<.5){ float mj=1.-smoothstep(.015,.07,c.r-c.b),nr_=smoothstep(26.,5.,length(vWP-cameraPosition)); // joints lie back in their own shade, no two bricks fired alike, chips and pits
    vec2 bq=q*vec2(4.4,13.3); float bv=vn(floor(bq)*3.7+.5)*.6+vn(q*vec2(9.,27.)+13.)*.4,pit=smoothstep(.70,.84,vn(q*57.)*.55+vn(q*131.)*.45); diffuseColor.rgb*=mix(1.,.70+.62*bv,1.-mj); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.62,.62),(1.-mj)*smoothstep(.62,.80,vn((floor(bq)+.5)*vec2(.83,.71)+90.)));
    diffuseColor.rgb*=1.-nr_*(mj*(.34+.22*vn(q*21.))+pit*(1.-mj)*.45); gNm*=(1.+.9*nr_)*mix(.25,1.,smoothstep(.93,.99,max(max(abs(vON.x),abs(vON.y)),abs(vON.z)))); /* a rounded corner has its own light */ gNm=clamp(gNm,-.92,.92); gNm+=nr_*(1.-mj)*(vec2(vn(q*83.),vn(q*83.+40.))-.5)*.42; gRough=mix(gRough,.93,.6); }
  // Dirt: broad stains outside, next to nothing in a home, splash-back near the ground outside.
  float st=vn(q*.7+fO.xz*.13)*.6+vn(q*2.7)*.4;
  // cloth left out for years: bleached on top, streaked by rain, a dark hem, specks of dirt
  if(uFast<.5&&gIn<.25&&lay==float(L_FABRIC)&&fO.w>.0005){ vec2 w_=an.y>.35?vOP.xz:vOP.xy; float rn=vn(vec2(w_.x*7.3+fO.x,w_.y*.8))*.6+vn(vec2(w_.x*23.,w_.y*1.7))*.4,bl=vn(vOP.xz*.8+fO.xy)*.6+vn(vOP.xz*3.7)*.4; float L_=dot(diffuseColor.rgb,vec3(.3,.6,.1));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(L_*1.25+.035)*vec3(1.04,1.,.92),.26+.26*bl*smoothstep(.2,.8,on.y)); diffuseColor.rgb*=1.-.46*smoothstep(.45,.80,rn); diffuseColor.rgb*=mix(1.,.62,smoothstep(.50,.74,vn(vOP.xz*1.7+vOP.y*2.+31.)*.7+bl*.3)); if(an.z>.6)diffuseColor.rgb*=.62+.38*smoothstep(-.11,-.03,vOP.y-fO.y); }
  // trim and boards low on a front catch splashes and scuffs
  if(uFast<.5&&gIn<.25&&fO.w>.0005&&an.y<.6&&lay==float(L_PWOOD)){ float lo=smoothstep(1.0,.05,vOP.y+(st-.5)*.9),k_=smoothstep(.42,.70,vn(vWP.xz*vec2(5.,5.)+vOP.y*3.)*.5+st*.5); diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.47,.39),lo*.75); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.175,.145),k_*lo*.45); }
  diffuseColor.rgb*=mix(1.,.62+.55*st,gIn>.25?.10:fO.w<.0005?.75:.35);
  if(gIn<.5&&fO.w<.0005){float g=smoothstep(1.1,.0,vOP.y+st*.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.38,.3),g*.8);
    if(an.y<.5&&uFast>.5)diffuseColor.rgb*=1.-(lay==float(L_BRICK)?.07:${CLEAN?'.08':'.24'})*smoothstep(.45,.85,vn(vec2((an.x>an.z?vOP.z:vOP.x)*5.3,vOP.y*.28+fO.x*.1)));
    else if(an.y<.5){ float u_=an.x>an.z?vOP.z:vOP.x,rn=smoothstep(.52,.86,vn(vec2(u_*5.3,vOP.y*.28+fO.x*.1))*.7+vn(vec2(u_*17.,vOP.y*.9))*.3),sb=smoothstep(.50,.74,vn(vec2(u_,vOP.y)*.37+40.)*.65+vn(vec2(u_,vOP.y)*1.9)*.35); // rain runs down, sun bleaches: years of weather on brick and paint
      diffuseColor.rgb*=1.-(lay==float(L_BRICK)?.13:${CLEAN?'.10':'.34'})*rn; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*1.12,sb*.24);
      vec2 w_=vec2(u_,vOP.y); float hs=smoothstep(.35,.75,vn(vWP.xz*.021+5.)),n6=vn(w_*vec2(6.3,9.1)+3.)*.6+vn(w_*23.)*.4,fall=smoothstep(3.4,.2,vOP.y); bool lapw=lay==float(L_CLAP)||lay==float(L_BATTEN)||lay==float(L_PWOOD)||lay==float(L_SHW);
      if(lapw){ float fk=smoothstep(.665,.690,vn(w_*vec2(1.1,1.7)+9.)*.40+n6*.32+vn(w_*vec2(38.,61.))*.12+.10*fall-.10+.15*hs); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.205,.170)*(.65+.6*vn(w_*vec2(3.,60.))),fk*.85); gRough=mix(gRough,.9,fk); } // paint has come off in flakes, grey wood below
      if(lay==float(L_BRICK)){ float ef=smoothstep(.60,.82,vn(w_*vec2(.9,.6)+60.)*.7+n6*.3); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.37,.33)*(.7+.5*n6),ef*.28); diffuseColor.rgb*=1.-.30*smoothstep(.52,.76,vn(w_*vec2(.5,.8)+21.)*.75+n6*.25); }
      float ms=smoothstep(.95,.05,vOP.y+(n6-.5)*1.1)*smoothstep(.42,.66,vn(w_*.9+77.)*.7+n6*.3); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.078,.028)*(.6+.8*n6),ms*.60); } }
  
}
#endif
#ifdef M_LAYER
{ gUv=vQ; vec4 c=texture(tC,vec3(gUv,uLayer),uBias); vec4 n=texture(tN,vec3(gUv,uLayer),uBias); diffuseColor.rgb=c.rgb*uTint*(.75+.5*vRnd); gAO=vCol.r; gNm=n.xy*2.-1.; gRough=n.b;
  #ifdef MOSSY
  vec3 fN=normalize(cross(dFdx(vWP),dFdy(vWP))); float mk=smoothstep(.25,.75,vCol.b*.75+vn(vWP.xz*2.3+vWP.y)*.5-.1+fN.y*.12)*uMossy; vec2 mu=vWP.xz/1.2; vec4 mc=texture(tC,vec3(mu,float(L_MOSS)));
  diffuseColor.rgb=mix(diffuseColor.rgb,mc.rgb*vec3(.85,1.,.7),mk*(1.-uSnow)); gRough=mix(gRough,.95,mk);
  #endif
}
#endif
#ifdef M_LEAF
{ INROOM
  vec4 c=texture2D(tLeaf,vQ); 
  float aa=(c.a-.42)/max(fwidth(c.a),.0001)+.5; if(aa<uCut)discard; diffuseColor=vec4(c.rgb*uTint*(1.05+.7*vRnd),clamp(aa,0.,1.)); gAO=vCol.r; gRough=.62; gUv=vQ; }
#endif
#ifdef M_GRASS
  diffuseColor.rgb=vCol; gRough=.55; gAO=mix(.35,1.,vH); gUv=vWP.xz;
#endif
#ifdef M_TERRAIN
{
  vec4 A=texture2D(tSpA,vSt),B=texture2D(tSpB,vSt); vec2 p=vWP.xz;
  float n1=vn(p*.21),n2=vn(p*1.9),n3=vn(p*7.);
  float nz=(n2*.5+n3*.5-.5);
  float wa=smoothstep(.38,.62,B.r+nz*.22),ws=smoothstep(.45,.55,B.g+nz*.03),wr=smoothstep(.3,.7,A.g+nz*.7),wd=smoothstep(.3,.75,A.r+nz*.7),wf=smoothstep(.25,.75,A.b+nz*.7);
  // with slopes worked out beforehand a card can really skip the layers that do not show; otherwise it reads them all
  float bs_=exp2(uBias); vec2 px_=dFdx(p)*bs_,py_=dFdy(p)*bs_;
  #define GL(l,s) {float k_=s/mTile(l); vec2 u=p*k_; cc=textureGrad(tC,vec3(u,l),px_*k_,py_*k_).rgb; nn=textureGrad(tN,vec3(u,l),px_*k_,py_*k_);}
  vec3 cc,C=vec3(0.); vec4 nn,N_=vec4(.5,.5,.8,1.);
  if(max(max(wa,ws),max(wr,wd))<.999){GL(float(L_GRASS),1.) C=cc*vec3(.75,.82,.6); N_=nn;}
  if(wf>.001){GL(float(L_FOREST),1.) C=mix(C,cc,wf);N_=mix(N_,nn,wf);}
  if(wd>.001){GL(float(L_DIRT),1.) C=mix(C,cc,wd);N_=mix(N_,nn,wd);}
  if(wr>.001){GL(float(L_GRAVEL),1.) cc=mix(vec3(dot(cc,vec3(.333))),cc,.8)*vec3(.62,.56,.47)*(.6+.6*n1); nn.xy=mix(vec2(.5),nn.xy,.6); C=mix(C,cc,wr);N_=mix(N_,nn,wr);}
  if(wa>.001){GL(float(L_ASPH),1.) cc*=.72+.45*n1; C=mix(C,cc,wa);N_=mix(N_,nn,wa);}
  if(ws>.001){GL(float(L_WALK),1.) C=mix(C,cc*(.8+.3*n1),ws);N_=mix(N_,nn,ws);}
  C*=.72+.5*n1;
  diffuseColor.rgb=C; gNm=N_.xy*2.-1.; gRough=N_.b; gUv=p;
  float hard=max(wa,ws); gShade=wf; float pud=0.; if(uWet>.25)pud=smoothstep(.62,.78,vn(p*.45)*.65+vn(p*1.3)*.35)*hard*smoothstep(.25,.9,uWet);
  gRough=mix(gRough,.06,pud); gNm*=1.-pud*.92; diffuseColor.rgb*=1.-pud*.55;
}
#endif
#ifdef M_PLAIN
  gIn=INFLAG; gUv=vWP.xz;
#if ${ROOMY}
  gIn=max(gIn,vRm);
#endif
#endif
#ifdef VIEWMODEL
  gIn=uIndoor*.5;
#endif
`;
// The Shadow Realm on every surface. Only programs of the night know it (they are the ones with a flashlight), so the day pays nothing.
// What the black sun or a flashlight reaches is bleached like paper. What it does not reach is not dark but deep: a window full of stars.
// the starry night behind every shadow of the realm, by the direction of the look; also what its water mirrors. Needs vn() and uRealm
export const STARS=`float rh1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float star(vec2 g,float few){ vec2 i=floor(g); float r=rh1(i); vec2 o=fract(g)-.5-(vec2(rh1(i+7.),rh1(i+19.))-.5)*.5; return step(few,r)*smoothstep(.15,.05,length(o))*(.35+.65*fract(r*91.7))*(.8+.2*sin(uRealm.w*(1.+2.*fract(r*37.))+r*90.)); }
// the night that lies behind every shadow, by direction, so it stays where it is while the shadow moves over it
vec3 deep(vec3 d){ vec2 p=d.xz/(1.+abs(d.y)); float b=vn(p*2.3+3.)*.65+vn(p*6.1)*.35,m=smoothstep(.42,.80,b); return vec3(.020,.011,.046)+vec3(.085,.030,.135)*m*m+vec3(.012,.050,.075)*smoothstep(.55,.9,vn(p*3.1+17.))+vec3(1.,.90,.70)*star(p*46.,.90)*2.2+vec3(.80,.86,1.)*star(p*103.+31.,.91)*1.1*(1.+2.*m); }`;
const REALM_P=`
#if NUM_SPOT_LIGHTS>0
${STARS}
vec3 realm(vec3 col,vec3 alb,vec3 sun,vec3 n,float inn){ vec3 d=normalize(vWP-cameraPosition); float L=dot(alb,vec3(.3,.6,.1));
  #ifdef CREATURE
  // shadows with nobody to throw them
  float f=pow(1.-clamp(abs(dot(d,n)),0.,1.),3.); return deep(d)*.75+alb*vec3(.10,.07,.16)*(.6+.4*n.y)+vec3(.50,.30,.72)*f*.55+gGlow*1.6;
  #else
  float lit=smoothstep(.02,.15,dot(sun,vec3(.3,.6,.1))/(L+.03)); vec3 pap=mix(vec3(L)*1.05,alb,.16),day=vec3(1.,.925,.79)*(.36+.86*sqrt(clamp(dot(pap,vec3(.3,.6,.1)),0.,1.)))*(.86+.14*n.y)*mix(vec3(1.),alb/(L+.02),.10);
  float up=smoothstep(.55,.95,n.y); vec3 form=vec3(.070,.046,.125)*(.35+1.5*L)*(.72+.28*n.y)*(1.+.7*inn); vec3 nig=mix(deep(d)*mix(.42,.16,inn)+form,deep(d)+form*.35,up*(1.-.55*inn));
  float e=lit*(1.-lit)*4.; return mix(nig,day,lit)+vec3(.95,.36,.16)*e*e*.30+gGlow; // the edge of a shadow smoulders
  #endif
}
#endif
`;
const FNORM=`
#ifdef M_PRIM
if(gLip!=0.)normal=nonPerturbedNormal=normalize(fZ)*gLip;
#if defined(M_PRIM)&&!defined(LODMESH)&&!defined(PRIM_ROUND)&&!defined(IS_GLASS)
if(dot(gRn,gRn)>.5)normal=nonPerturbedNormal=gRn;
#endif
#endif
#if defined(M_PRIM)||defined(M_LAYER)||defined(M_TERRAIN)
{ vec3 mn=vec3(gNm*NSCALE,sqrt(max(.10,1.-dot(gNm,gNm)))); mat3 tb=tbnOf(-vViewPosition,normal,gUv); normal=normalize(tb*mn);
  #ifdef M_PRIM
  if(gIn>.25)gRough=mix(gRough,1.,smoothstep(.12,.55,length(fwidth(nonPerturbedNormal)))); // an edge thinner than a pixel does not glint
  #endif
}
#endif
#if defined(M_GRASS)||defined(M_LEAF)
{ vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz); 
#ifdef M_GRASS
normal=normalize(mix(normal,up,.78));
#else
normal=normalize(mix(normal*faceDirection,up,.4));
#endif
}
#endif
vec3 wN=normalize((vec4(normal,0.)*viewMatrix).xyz);
{ float outd=1.-step(.25,gIn);
  #ifdef CABIN
  outd=0.; // the inside of a car stays dry
  #endif
  // Rain and damp: darker, shinier. Snow: settles on what faces up.
  #ifndef M_GRASS
  float w=uWet*outd*(.35+.65*clamp(wN.y,0.,1.)); diffuseColor.rgb*=1.-.42*w; gRough=mix(gRough,gRough*.42,w);
  #endif
  if(uSnow>0.){
  #ifdef VIEWMODEL
  outd=0.; // no snow settles on what is in the hand
  #endif
  float sn=uSnow*outd*smoothstep(.25,.75,wN.y+(vn(vWP.xz*1.7+vWP.y)*.5+vn(vWP.xz*9.)*.2-.35)*(1.6-uSnow));
  #ifdef M_GRASS
  sn=uSnow*smoothstep(.1,.9,vH)*.8; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.21,.15),uSnow*.8);
  #endif
  #ifdef TRACK
  sn=0.;
  #endif
  sn*=gSn;
  #if defined(PEOPLE)||defined(CREATURE)
  sn*=.35*smoothstep(.55,.95,wN.y); // who moves shakes it off: a little stays on hats and shoulders
  #elif defined(M_PLAIN)||defined(M_PRIM)
  sn*=smoothstep(.8,1.15,length(vWP-cameraPosition)); // the player's own hands and what they hold
  #endif
  #ifdef ICE
  sn=uSnow*smoothstep(.47,.60,vn(vWP.xz*.052+3.)*.62+vn(vWP.xz*vec2(.21,.33)+8.)*.26+vn(vWP.xz*1.9)*.12);
  #endif
  #ifdef M_LEAF
  // lies on the outer boughs in lumps; the needles under them stay green. A far tree is one flat card: there the lumps go by height too
  #ifdef KN
  { float lu=(vWP.x+vWP.z)*.8; sn=uSnow*.80*smoothstep(.47,.66,vn(vec2(lu*1.5+vWP.y*.5,vWP.y*1.5-lu*.4))*.55+vn(vec2(lu*3.9+4.,vWP.y*4.3))*.45+(gAO-.6)*.25); }
  #else
  { vec3 gn=normalize(cross(dFdx(vWP),dFdy(vWP))),tc=cameraPosition-vWP; gn*=sign(dot(gn,tc)); // the side one sees: snow lies on top, from below the twig stays green
    float l=clamp(dot(diffuseColor.rgb,vec3(.30,.55,.15))*9.,0.,1.),m=vn(vQ*vec2(6.,5.)+floor(vRnd*9.)*3.7)*.5+vn(vQ*17.)*.22+vn(vec2(vWP.x+vWP.z,vWP.y*1.3+vWP.x-vWP.z)*.8)*.28;
    gSnL=.55+.45*l; sn=uSnow*outd*(.06+.84*smoothstep(.43,.65,m+(gAO-.6)*.25+(l-.45)*.38))*mix(mix(.22,.62,smoothstep(5.,24.,length(tc))),1.,smoothstep(-.45,.25,gn.y)); }
  #endif
  #endif
  #ifdef M_TERRAIN
  { sn*=1.-.75*smoothstep(.4,.7,(gSpec-.1)/.9)*smoothstep(.3,.7,vn(vWP.xz*.9)); }
  #endif
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.86)*gSnL,sn); gRough=mix(gRough,.72,sn); gMetal*=1.-sn; }
}
`;
const SHADE=`
#ifdef VIEWMODEL
#define VUNDER 1.
#else
#define VUNDER mix(1.,under(wp,gN),.75)
#endif
// Light worked out ahead of time for the building one is in (roomlight.js). n: the way the surface looks, m: the same with its fine relief.
// Gives what comes in from all around; d gets where most of it comes from and how one-sided it is, o how open the place is.
float volIn(vec3 p,out vec3 q){ vec3 d=p-uVa.xyz; d=vec3(uVc.x*d.x-uVc.y*d.z,d.y,uVc.y*d.x+uVc.x*d.z); q=(d-uVb.xyz)*uVa.w; vec3 e=min(q,uVn-1.-q); return smoothstep(-.5,.3,min(e.x,min(e.y,e.z))); }
vec3 vol(vec3 q,vec3 n,vec3 m,out vec3 d,out float o){ vec3 r=vec3(uVc.x*n.x-uVc.y*n.z,n.y,uVc.y*n.x+uVc.x*n.z); q=clamp(q+r*.72,vec3(0.),uVn-1.); vec3 u=(q+.5)/vec3(uVn.xy,uVn.z*2.);
  vec4 a=textureLod(tVol,u,0.),b=textureLod(tVol,u+vec3(0.,0.,.5),0.); float w=1./max(a.w,1e-3); b*=w; d=vec3(uVc.x*b.x+uVc.y*b.z,b.y,uVc.x*b.z-uVc.y*b.x); o=b.w; float x=dot(d,m); return a.rgb*w*uVs*(x>0.?1.+2.*x:1./(1.-2.4*x)); }
// Corners of a room and the foot of the walls get less light. q: place in the room, n: which way the surface looks
float cnr(vec3 q,vec3 lo,vec3 hi,vec3 n){ vec3 m=max(min(q-lo,hi-q),0.),o=(.30*exp(-m*4.5)+.16*exp(-m*1.3))*(1.-n*n); return (1.-o.x)*(1.-o.y)*(1.-o.z); }
// Furniture keeps light from the floor below it and the wall behind it
float under(vec3 p,vec3 n){ float r=1.;
  #ifndef LOWQ
  if(uFast>.5)return 1.; bool up=n.y>.6; if(!up&&abs(n.y)>.4)return 1.;
  for(int i=0;i<16;i++){ vec4 a=uF0[i],b=uF1[i]; if(a.w<=0.)break; float h=p.y-a.y; if(h<-.08||h>(up?.10:b.w+.3))continue; vec2 v=p.xz-a.xz; float R=b.x+b.y+.5; if(dot(v,v)>R*R)continue;
    float c=cos(b.z),s=sin(b.z); v=vec2(c*v.x-s*v.y,s*v.x+c*v.y); vec2 e=abs(v)-b.xy; float d=length(max(e,0.))+min(max(e.x,e.y),0.);
    if(up)r*=1.-a.w*(1.-smoothstep(-.16,.30,d)); else if(d>.008)r*=1.-.5*a.w*(1.-smoothstep(.0,.26,d))*(1.-smoothstep(b.w-.30,b.w+.22,h)); }
  #endif
  return r; }
`+REALM_P;
const FLIGHTS=`
#ifdef VIEWMODEL
{ vec3 dd=reflectedLight.directDiffuse*.03,ds=reflectedLight.directSpecular*.004; reflectedLight.directDiffuse=dd/(1.+5.*max(dd.r,max(dd.g,dd.b))); reflectedLight.directSpecular=ds/(1.+2.5*max(ds.r,max(ds.g,ds.b))); }
#endif
{
  vec3 wp=vWP; mat3 vm=mat3(viewMatrix); vec3 gN=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz),of=gN*.1; // rooms are told apart a little in front of a surface, so light stays on its own side of a wall
  for(int i=0;i<NL;i++){
    if(i>=uNL)break; float kind=uL1[i].w; if(kind<-.5||kind>2.5||kind>.5&&kind<1.5&&gIn<.25)continue;
    vec3 lv=uL0[i].xyz-wp; float d2=dot(lv,lv),rg=uL0[i].w; if(d2>rg*rg)continue;
    float d=sqrt(d2); vec3 l=lv/d; float at=1./max(d2,.04); float wn=1.-d2*d2/(rg*rg*rg*rg); at*=wn*wn*uLampK;
    if(kind>.5&&kind<1.5){ at*=d2/(d2+.30)*1.06; // a shade or a tube is no point: no glare on the ceiling next to it
      vec2 cs=uL2[i].xy; vec3 q=of-lv; q=vec3(cs.x*q.x-cs.y*q.z,q.y,cs.y*q.x+cs.x*q.z);
      vec3 e=min(q-uL3[i].xyz,uL4[i].xyz-q); float in1=wn*smoothstep(-.10,-.03,min(e.x,min(e.y,e.z))); at*=in1/max(wn,1e-4);
      if(in1>0.){ vec3 b_=uL4[i].xyz-uL3[i].xyz; irradiance+=uL1[i].rgb*uLampK*in1*vec3(1.,.95,.88)*(mix(2.2,4.,uDay)/(b_.x*b_.y+b_.y*b_.z+b_.z*b_.x+12.)); } /* what walls and ceiling send on */ }
    else { at*=(1.-smoothstep(.2,.9,gIn));
      if(kind>1.5)at*=smoothstep(uL2[i].w,uL3[i].w,dot(-l,uL2[i].xyz)); }
    if(at<=.00001)continue;
    directLight.color=uL1[i].rgb*at*(1.-uL4[i].w); directLight.direction=vm*l; directLight.visible=true;
    #if defined(M_GRASS)||defined(M_LEAF)
    reflectedLight.directDiffuse+=uL1[i].rgb*at*diffuseColor.rgb*.13;
    #endif
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
  bool ins=gIn>.25; float ct=1.,cb=0.;
  // Flashlight by day (no shadow map of its own)
  if(uTorP.w>0.){ vec3 lv=uTorP.xyz-wp; float d2=dot(lv,lv); vec3 l=lv/sqrt(d2); float c=smoothstep(uTorD.w,mix(uTorD.w,1.,.8),dot(-l,uTorD.xyz)); if(c>0.){directLight.color=vec3(.97,.98,1.)*uTorP.w*c/max(d2,.3);directLight.direction=vm*l;directLight.visible=true;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);} }
  // Sun
  float sunV=0.; vec3 sunIn=uSunC;
  #ifndef NOSUN
  { float nl=dot(wN,uSunD),ng=dot(gN,uSunD);
    #ifdef M_LEAF
    // looked up a little nearer the sun: the outer leaves share the light evenly instead of whole sprays going dark or bright
    sunV=sunSh(wp+uSunD*uLayer,uSunD)*cloudSh(wp);
    #elif defined(M_GRASS)
    sunV=max(sunSh(wp,uSunD),gFleck)*cloudSh(wp);
    #else
    if(max(nl,ng)>-.35*gSoft) sunV=max(sunSh(wp,gN),gFleck)*cloudSh(wp)*smoothstep(-.02-.33*gSoft,.06+.34*gSoft,ng); // round skin and hair (gSoft) the sun fades slowly; cut off sharply it left grey blotches on faces
    #endif
    float lit=1.,thr=.85,sunT=sunV;
    #if defined(CARD)&&!defined(LOWQ)
    { // each leaf by the way it is turned: bright where its lit side shows, glowing where the sun comes through from behind, and a little sun trickles through the whole crown
      vec3 cn=normalize(cross(dFdx(vWP),dFdy(vWP))); cn*=dot(cn,cameraPosition-vWP)<0.?-1.:1.; float cl=dot(cn,uSunD),k=.80-.56*smoothstep(5.,34.,vLod);
      lit=mix(1.,cl>0.?.5+1.4*cl:.42,k); thr=.95*mix(1.,cl<0.?.55-2.1*cl:.35,k); sunT=max(sunV,.3*gAO*cloudSh(wp)); }
    #endif
    if(sunT>.001){
      #if defined(M_GRASS)||defined(M_LEAF)
      // thin leaves: part of the sun comes out on the far side, yellower and more saturated
      float th=mix(1.,gAO,.6); vec3 thin=diffuseColor.rgb*${CLEAN?'mix(vec3(1.15,1.2,.55),vec3(1.15,1.,1.05),smoothstep(.95,1.05,diffuseColor.b/max(diffuseColor.g,.001)))':'vec3(1.15,1.2,.55)'}; /* blossom lets pink light through */
      float tl=saturate(-nl*.8+.30)*(.75+1.1*pow(saturate(dot(-geometryViewDir,vm*uSunD)),4.));
      reflectedLight.directDiffuse+=thin*sunIn*sunT*tl*th*.3183*thr;
      #endif
      directLight.color=sunIn*sunV*lit; directLight.direction=vm*uSunD; directLight.visible=true;
      RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } }
  #endif
  vec3 am,V_=(vec4(geometryViewDir,0.)*viewMatrix).xyz; float fr=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),5.); if(gSoft>.5)fr=min(fr,.16); /* no white line round a face */
  if(ins){
    vec3 vq; float vw=uVk>0.?uVk*volIn(wp,vq):0.; am=vec3(0.);
    if(vw<1.){ am=uAmbIn*(1.-.18*wN.y);
    // Daylight through the windows, each treated as a soft panel that lights its own room.
    for(int i=0;i<NW;i++){ float wt=uW1[i].w; if(wt<=0.)continue; vec3 lv=uW0[i].xyz-wp; vec2 cs=vec2(uW2[i].w,uW3[i].w); vec3 q=of-lv; q=vec3(cs.x*q.x-cs.y*q.z,q.y,cs.y*q.x+cs.x*q.z);
      vec3 e=min(q-uW2[i].xyz,uW3[i].xyz-q); float in_=smoothstep(-.14,-.05,min(e.x,min(e.y,e.z))); if(in_<=0.)continue;
      if(in_>cb){cb=in_;vec3 rn=vec3(cs.x*gN.x-cs.y*gN.z,gN.y,cs.y*gN.x+cs.x*gN.z);ct=mix(1.,cnr(q,uW2[i].xyz,uW3[i].xyz,rn),in_);}
      float A=uW0[i].w,d2=dot(lv,lv); vec3 l=lv*inversesqrt(d2+1e-4); float cw=saturate(dot(-l,uW1[i].xyz)*.92+.08),ct=saturate(dot(wN,l)*.90+.10);
      vec3 E=uWinC*(A*cw*ct/(3.1416*d2+A)*in_*wt); am+=E;
      // the same light keeps bouncing round the room
      am+=uWinC*uW4[i].rgb*(A*in_*wt*uW4[i].w)*(1.-.30*wN.y)*.92/(1.+d2*.055);
      if(gThin>0.)am+=uWinC*diffuseColor.rgb*(gThin*wt*in_*.62*A/(A+d2*1.6)*smoothstep(-.2,.5,dot(gN,uW1[i].xyz)));
      vec3 hv=l+V_; float hl=length(hv),sp=1.; hv/=max(hl,1e-3);
      #ifdef PEOPLE
      sp=smoothstep(.55,1.2,hl); /* a window right behind somebody drew a dotted white line along the jaw */
      #endif
      sp*=pow(saturate(dot(wN,hv)),mix(90.,6.,gRough)); reflectedLight.directSpecular+=uWinC*(A/(d2+A)*sp*in_*wt*(1.-gRough)*(.10+fr));
    }
    #ifndef VIEWMODEL
    ct*=under(wp,gN);
    #endif
    }
    if(vw>0.){ vec3 vd; float vo; vec3 e=vol(vq,gN,wN,vd,vo)*mix(.50,1.06,smoothstep(.12,.72,vo))*VUNDER; float vl=length(vd); if(gSoft>.5){ float s_=smoothstep(-.75,.9,dot(vd,wN)/max(vl,1e-4)); e*=mix(vec3(1.),mix(vec3(.72,.63,.57),vec3(1.24),s_),saturate(vl*3.2)); } /* a head stands free in the room: a bright side and a warm shaded one */ float vo2=mix(.35,1.,smoothstep(.10,.85,vo)); vec3 hv=vd/max(vl,1e-4)+V_; float hk=1.;
      #ifdef PEOPLE
      hk=smoothstep(.55,1.2,length(hv));
      #endif
      hv/=max(length(hv),1e-3);
      reflectedLight.directSpecular+=e*vw*(pow(saturate(dot(wN,hv)),mix(90.,6.,gRough))*(1.-gRough)*(.10+(gSoft>.5?min(fr,.12):fr))*saturate(vl*2.2)*2.*hk);
      if(gThin>0.)e+=e*diffuseColor.rgb*gThin*.8;
      // am is multiplied by ct further down: the light of the grid has its corners in it already
      float c2=mix(ct,vo2,vw); am=mix(am*ct,e,vw)/max(c2,.01); ct=c2; }
    #ifndef NOSUN
    if(gThin>0.){ float bl=saturate(-dot(gN,uSunD)*1.4); if(bl>0.)am+=uSunC*diffuseColor.rgb*(bl*.10*sunSh(wp-gN*.09,-gN)*cloudSh(wp)); } // sun behind a curtain
    #endif
    irradiance=irradiance*ct+am*3.14159*ct;
    #ifdef CREATURE
    fr*=.4; // wet hide shines at its edges, it is not grey all over
    #endif
    reflectedLight.indirectSpecular+=ct*am*(1.-gRough)*(1.-gRough)*(ROOMSH+fr*.6)*1.5;
  } else {
    float ny=wN.y; am=ny>0.?mix(uSkyS,uSkyU,ny):mix(uSkyS,uGnd,-ny);
    am*=1.+.35*dot(wN.xz,uSunD.xz)*(1.-abs(ny)*.5)*uDay;
    #ifdef M_TERRAIN
    am*=mix(1.,.62,gShade);
    #endif
    irradiance+=am*3.14159;
    #if defined(M_GRASS)||defined(M_LEAF)
    irradiance+=mix(uSkyU,uSkyS,.4)*${CLEAN?'mix(vec3(.9,1.,.5),vec3(1.1,.95,.9),smoothstep(.95,1.05,diffuseColor.b/max(diffuseColor.g,.001)))':'vec3(.9,1.,.5)'}*.5;
    #endif
    #if !defined(M_GRASS)&&!defined(M_LEAF)
    vec3 r_=reflect(-V_,wN); float rr=gRough*gRough; vec3 F=mix(vec3(.04),diffuseColor.rgb,gMetal); F+=(max(vec3(1.-gRough),F)-F)*fr;
    // things round about hide the sky near the horizon
    vec3 sr=skyR(normalize(r_+vec3(0.,gRough*.15,0.)),sqrt(gRough))*mix(
    #ifdef M_TERRAIN
    mix(.42,.92,uWet)
    #else
    .42
    #endif
    ,1.,smoothstep(.02,.32+rr*.3,r_.y)); 
    reflectedLight.indirectSpecular+=sr*F*(1.-.75*rr)*gSpec;
    #endif
  }
}
#if defined(M_GRASS)||defined(M_LEAF)
{ // Light passing through leaves when the lamp or flashlight is behind them.
  reflectedLight.directSpecular*=.07; reflectedLight.indirectSpecular*=.12; }
#endif
`;
const LOW=NL<10;
// Sun shadows: smooth tent filter (nine hardware taps near, four far or on phones), cascades blended at their edges.
const SHADOW=`
#if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>1
#define S4(m,c,t) (texture(m,vec3(c.xy+vec2(-.75,-.35)*t,c.z))+texture(m,vec3(c.xy+vec2(.35,-.75)*t,c.z))+texture(m,vec3(c.xy+vec2(.75,.35)*t,c.z))+texture(m,vec3(c.xy+vec2(-.35,.75)*t,c.z)))*.25
float s9(sampler2DShadow m,vec3 c,float N){ if(uFast>.5)return S4(m,c,1.15/N); vec2 q=c.xy*N,b=floor(q+.5)-.5,f=q-b; vec2 w0=4.-3.*f,w1=vec2(7.),w2=1.+3.*f; vec2 u0=(3.-2.*f)/w0-2.,u1=(3.+f)/w1,u2=f/w2+2.; b/=N; float r=0.;
  #define T9(U,W,Y,X) r+=(W)*(X)*texture(m,vec3(b+vec2(U,Y)/N,c.z));
  T9(u0.x,w0.x,u0.y,w0.y)T9(u1.x,w1.x,u0.y,w0.y)T9(u2.x,w2.x,u0.y,w0.y)T9(u0.x,w0.x,u1.y,w1.y)T9(u1.x,w1.x,u1.y,w1.y)T9(u2.x,w2.x,u1.y,w1.y)T9(u0.x,w0.x,u2.y,w2.y)T9(u1.x,w1.x,u2.y,w2.y)T9(u2.x,w2.x,u2.y,w2.y) return r/144.; }
float edge(vec3 c){ vec2 a=abs(c.xy-.5); return smoothstep(.5,.43,max(a.x,a.y))*step(c.z,1.); }
#if !defined(LOWQ)&&(defined(M_TERRAIN)||defined(M_LAYER)||defined(M_PRIM))
#define SOFTSUN
// A shadow is sharp where it touches what throws it and soft far from it. Four looks towards the sun, each from further up, tell how far that is; then a ring as wide as the sun makes it
float sFar(sampler2DShadow m,mat4 M,vec3 c,vec3 n,float N,float wide){ vec3 X=vec3(M[0].x,M[1].x,M[2].x),Z=vec3(M[0].z,M[1].z,M[2].z); float W=1./length(X),D=length(Z); vec3 t1=normalize(cross(n,abs(n.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.))),t2=cross(n,t1),a=mat3(M)*t1,b=mat3(M)*t2; float e=a.x*b.y-a.y*b.x; vec2 g=abs(e)*W*W>.12?vec2(a.z*b.y-b.z*a.y,b.z*a.x-a.z*b.x)/e:vec2(0.); // g: how the surface itself falls away on the map
  float an=6.2832*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),h=0.,l0=0.; vec2 r0=vec2(cos(an),sin(an));
  for(int i=0;i<4;i++){ float l=i==0?.35:i==1?1.6:i==2?5.:13.,o=0.; for(int j=0;j<4;j++){ vec2 q=(j==0?r0:j==1?-r0:j==2?vec2(-r0.y,r0.x):vec2(r0.y,-r0.x))*max(l*.007,1.5*W/N)*(j<2?1.:.5)/W; o+=1.-textureLod(m,vec3(c.xy+q,c.z+dot(g,q)-l*D),0.); } h+=(l-l0)*o*.25; l0=l; }
  float R=clamp(h*.011/W,wide/N,.16/W),s=0.; mat2 ro=mat2(r0.x,r0.y,-r0.y,r0.x); for(int i=0;i<20;i++){ float k=sqrt((float(i)+.5)/20.)*R,u=float(i)*2.39996; vec2 q=vec2(cos(u),sin(u))*k; if(R*N>5.)q=ro*q; s+=textureLod(m,vec3(c.xy+q,c.z+dot(g,q)-R*W*D*.25),0.); } return s*.05; }
#endif
float sunSh(vec3 p,vec3 n){ if(uShd<.5)return gIn>.25?0.:
  #ifdef M_PLAIN
  1.-uIndoor*step(distance(p,cameraPosition),7.)*.9;
  #else
  1.;
  #endif
  float sl=1.-abs(dot(n,uSunD))*.75; float bz=.0002;
  vec3 a=(uCsm[0]*vec4(p+n*uCsmR.x*(1.6+3.*sl),1.)).xyz; float ea=edge(a),r=1.;
  #ifdef LOWQ
  if(ea<1.){ vec3 b=(uCsm[1]*vec4(p+n*uCsmR.y*(1.2+1.5*sl),1.)).xyz; float eb=edge(b); if(eb>0.){b.z-=bz*2.;r=mix(1.,S4(directionalShadowMap[1],b,1./directionalLightShadows[1].shadowMapSize.x),eb);} }
  if(ea>0.){ a.z-=bz; r=mix(r,S4(directionalShadowMap[0],a,1.3/directionalLightShadows[0].shadowMapSize.x),ea); }
  #else
  if(ea<1.){ vec3 b=(uCsm[1]*vec4(p+n*uCsmR.y*(1.3+2.*sl),1.)).xyz; float eb=edge(b);
    #if NUM_DIR_LIGHT_SHADOWS>2
    if(eb<1.){ vec3 c=(uCsm[2]*vec4(p+n*uCsmR.z*(1.+1.2*sl),1.)).xyz; float ec=edge(c); if(ec>0.){c.z-=bz*2.;r=mix(1.,S4(directionalShadowMap[2],c,1./directionalLightShadows[2].shadowMapSize.x),ec);} }
    #endif
    if(eb>0.){ b.z-=bz; float t_;
    #ifdef SOFTSUN
    if(uSoft>.5)t_=sFar(directionalShadowMap[1],uCsm[1],b,n,directionalLightShadows[1].shadowMapSize.x,1.4); else
    #endif
    t_=s9(directionalShadowMap[1],b,directionalLightShadows[1].shadowMapSize.x); r=mix(r,t_,eb); } }
  #ifdef SOFTSUN
  if(uSoft>.5){ if(ea>0.){ a.z-=bz*.5; r=mix(r,sFar(directionalShadowMap[0],uCsm[0],a,n,directionalLightShadows[0].shadowMapSize.x,1.4),ea); } return r; }
  #endif
  #ifdef CLOSE
  // the detailed heads: the nose's shadow is a texel or two of the map, so its edge is spread wide enough not to show steps
  if(ea>0.){ a.z-=bz; float q=0.; int M=uFast>.5?8:16; for(int i=0;i<M;i++){ float k=sqrt((float(i)+.5)/float(M))*2.6,g=float(i)*2.39996; q+=texture(directionalShadowMap[0],vec3(a.xy+vec2(cos(g),sin(g))*k/directionalLightShadows[0].shadowMapSize.x,a.z)); } r=mix(r,q/float(M),ea); }
  #else
  if(ea>0.){ a.z-=bz*.5; r=mix(r,s9(directionalShadowMap[0],a,directionalLightShadows[0].shadowMapSize.x),ea); }
  #endif
  #endif
  return r; }
#else
float sunSh(vec3 p,vec3 n){return 1.;}
#endif
float cloudSh(vec3 p){ if(uCsh<=0.)return 1.; vec2 q=(p.xz+uSunD.xz/max(uSunD.y,.12)*1500.)/9000.+uCld.xy; float a=textureLod(uNoiT,q,1.).r; if(uFast<.5)a-=(textureLod(uNoiT,q*3.7+.31,1.).g-.5)*.2; return 1.-uCsh*smoothstep(1.-uCld.z,1.-uCld.z+.2,a); }
// on a rough surface the sky passes into the ground over a wide band; at the sharp horizon of the picture satin cloth showed hard dark patches
vec3 skyR(vec3 d,float r){ float b=r*r,y=mix(d.y,sqrt(d.y*d.y+b*b*.25),step(.2,b)); vec4 s=textureLod(uSkyT,vec2(atan(d.z,d.x)*.15915494+.5,.5+.5*sign(y)*sqrt(abs(y))),r*4.5); vec3 c=mix(s.rgb,uCldR,s.a); return b<.2?c:mix(uGnd,c,smoothstep(-b,b,d.y)); }
`;
const TILES=()=>{ // metres per tile, as a constant array lookup
  return 'TILE_M[int(l)]';
};
import {LAYERS} from './texlist.js';
const CH=THREE.ShaderChunk,SV0=CH.shadowmap_pars_vertex.replaceAll('NUM_DIR_LIGHT_SHADOWS > 0','0 > 1'),SV1=CH.shadowmap_vertex.replace('#if NUM_DIR_LIGHT_SHADOWS > 0','#if 0 > 1'),
  SF=CH.shadowmap_pars_fragment.replace('varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];',''),LB=`#if defined(M_GRASS)||defined(M_LEAF)
#undef RE_Direct
#define RE_Direct(L,a,N,b,c,M,R) R.directDiffuse+=L.color*(saturate(dot(N,L.direction))*.3056)*M.diffuseContribution
#endif
`+CH.lights_fragment_begin.replace('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )','#if 0 > 1');
const HEAD=`
#ifdef CREATURE
#define ROOMSH .015
#else
#define ROOMSH .06
#endif
#define NL ${NL}
#define NW ${NW}
#define OUTDIM ${OUTDIM}
${NL<10?'#define LOWQ':''}
#define L_BROKEN ${LI.broken_wood}
#define L_BRICK ${LI.brick}
#define L_FABRIC ${LI.fabric}
#define L_CLAP ${LI.clapboard}
#define L_BATTEN ${LI.board_batten}
#define L_PWOOD ${LI.painted_wood}
#define L_SHW ${LI.shingle_wall}
#define L_BRUSH ${LI.metal_brushed}
#define L_CORR ${LI.corrugated}
#define L_RMET ${LI.roof_metal}
#define L_PAINT ${LI.metal_painted}
#define L_MOSS ${LI.moss}
#define L_WGRAIN ${LI.wood_grain}
#define L_WWORN ${LI.wood_worn}
#define L_PLASTIC ${LI.plastic}
#define L_LEATHER ${LI.leather}
#define L_FABRIC ${LI.fabric}
#define L_LINEN ${LI.linen}
#define L_TILE ${LI.tile_white}
#define L_WPAPER ${LI.wallpaper}
#define L_GRASS ${LI.grass_ground}
#define L_FOREST ${LI.forest_floor}
#define L_DIRT ${LI.dirt}
#define L_GRAVEL ${LI.gravel}
#define L_ASPH ${LI.asphalt}
#define L_WALK ${LI.sidewalk}
const float TILE_M[${LAYERS.length}]=float[${LAYERS.length}](${LAYERS.map(l=>l.m.toFixed(3)).join(',')});
`;

// mode: prim | layer | leaf | grass | terrain | plain. defs: extra #defines. uni: extra uniforms.
// ext swaps in a module's own GLSL: vp/fp extra declarations, vert after the vertex code, grass or map in place of ours,
// nrm just before the shared normal code. key must be unique per variant.
// blood on tools (at the head) and hands, see blood.js
const GORE=`
#ifdef HANDS
{float g=uGore.y,n=vn(vGo.xy*46.+vGo.z*31.)*.6+vn(vGo.zy*120.+3.)*.4;
#else
{float g=uGore.x*smoothstep(.26,.46,length(vGo)),n=vn(vGo.xy*26.+vGo.z*19.)*.6+vn(vGo.zy*85.+vGo.x*40.)*.4;
#endif
if(g>.004){float a=smoothstep(.80-.55*g,.92-.55*g,n);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.030,.008,.005),vec3(.085,.0035,.003),smoothstep(.2,.8,g)),a*.94);gRough=mix(gRough,mix(.7,.16,smoothstep(.2,.8,g)),a);}}
`;
export function patch(mat,mode,defs={},uni={},ext={}){
  const D=`#define M_${mode.toUpperCase()}\n`+Object.entries({NSCALE:'1.0',INFLAG:'0.0',...defs}).map(([k,v])=>`#define ${k} ${v}`).join('\n')+'\n';
  mat.shadowSide=mat.side===THREE.DoubleSide?THREE.DoubleSide:THREE.FrontSide; // back faces let light through at corners
  mat.customProgramCacheKey=()=>mode+(ext.key||'')+JSON.stringify(defs);
  mat.userData.uni=uni;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U,uni);
    s.vertexShader=s.vertexShader.replace('#include <shadowmap_pars_vertex>',SV0).replace('#include <shadowmap_vertex>',SV1);
    s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>',SF+SHADOW+SHADE);
    const c2=/layer|leaf|grass/.test(mode);
    s.vertexShader=s.vertexShader
      .replace('#include <normal_pars_vertex>',CH.normal_pars_vertex.replace('varying vec3 vNormal','centroid varying vec3 vNormal')) // thin bevels cover less than a pixel: taken at its middle their normals run wild
      .replace('#include <common>','#include <common>\n'+D+HEAD+VPARS+(defs.VIEWMODEL?'varying vec3 vGo;\n':'')+(ext.vp||'')+(mode==='grass'?'attribute vec4 color2;':''))
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>'+(mode==='prim'?'\n#if !defined(PRIM_ROUND)&&!defined(LODMESH)\nif(uv.x>1.5)objectNormal*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#endif\n':'')+(mode==='grass'?'\n#include <begin_vertex>\n'+(ext.grass||VGRASS):''))
      .replace(/#include <begin_vertex>(?![\s\S]*#include <begin_vertex>)/,mode==='grass'?'':'#include <begin_vertex>\n'+VMAIN+(defs.VIEWMODEL?'vGo=position;\n':'')+(ext.vert||''))
      .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
      { vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w=instanceMatrix*w;
      #endif
      vWP=(modelMatrix*w).xyz; }
      #if ${ROOMY}
      vRm=0.; for(int i=0;i<4;i++){ if(i>=uRmN)break; vec4 a=uRm[i*3],b=uRm[i*3+1],h=uRm[i*3+2]; vec2 e=vWP.xz-a.xy; e=vec2(e.x*a.z-e.y*a.w,e.x*a.w+e.y*a.z);
        if(e.x>b.x&&e.x<b.y&&e.y>b.z&&e.y<b.w&&vWP.y>h.x&&vWP.y<h.y){vRm=1.;break;} }
      #endif
      #ifdef M_TERRAIN
      vSt=vWP.xz/uSize+.5;
      #endif`);
    s.fragmentShader=s.fragmentShader
      .replace('#include <normal_pars_fragment>',CH.normal_pars_fragment.replace('varying vec3 vNormal','centroid varying vec3 vNormal'))
      .replace('#include <common>','#include <common>\n'+D+HEAD+FPARS.replace('TILES',TILES())+(defs.VIEWMODEL?'varying vec3 vGo;uniform vec4 uGore;\n':'')+(ext.fp||''))
      .replace('#include <map_fragment>',mode==='plain'?'#ifdef USE_MAP\ndiffuseColor*=texture2D(map,vMapUv,uBias);\n#endif\n'+FMAP:ext.map||FMAP)
      .replace('#include <roughnessmap_fragment>',mode==='plain'?'#include <roughnessmap_fragment>\ngRough=roughnessFactor;'+(defs.VIEWMODEL?GORE:''):'float roughnessFactor=gRough;')
      .replace('#include <metalnessmap_fragment>',mode==='plain'?'#include <metalnessmap_fragment>\ngMetal=metalnessFactor;':'float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>',(mode==='plain'?'#include <normal_fragment_maps>\n':'')+(ext.nrm||'')+FNORM+'roughnessFactor=gRough; metalnessFactor=gMetal;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef M_PRIM\ntotalEmissiveRadiance+=diffuseColor.rgb*gEm*mix(uLampK,1.,.12);\n#endif\n#if NUM_SPOT_LIGHTS>0\ntotalEmissiveRadiance+=gGlow;\n#endif')
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+(ext.lit||''))
      .replace('#include <lights_fragment_begin>',LB+'\n'+FLIGHTS)
      .replace('#include <aomap_fragment>','reflectedLight.directDiffuse*=mix(1.,gAO,.8);reflectedLight.indirectDiffuse*=gAO;reflectedLight.directSpecular*=gAO;'+(ext.fin||''))
      .replace('#include <fog_fragment>',`{
      #ifdef IS_GLASS
      { float a=clamp(mix(.07,.165,step(gIn,.25)*uDay)+.93*pow(1.-abs(dot(normal,normalize(vViewPosition))),mix(5.,3.6,step(gIn,.25)*uDay)),0.,1.)*1.6; vec3 sp=reflectedLight.indirectSpecular*1.9;
        if(gIn<.25&&uDay>.5){ // the other side of the street in the pane: roof lines, dark windows, trees; the sky only above them. Old panes are a little wavy and dusty
          vec3 gv=normalize(vWP-cameraPosition),gn=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz),gr=reflect(gv,gn); gr.xy+=(vec2(vn(vWP.xy*1.3+vWP.z),vn(vWP.zy*1.1))-.5)*.035; float ga=atan(gr.z,gr.x)*9.+dot(vWP.xz,vec2(.23,.19)),gi=floor(ga),gh_=fract(sin(gi*12.9898)*43758.5),el=gr.y/max(length(gr.xz),.05);
          float top=.08+.13*gh_; top=mix(top,.08+.24*vn(vec2(ga*3.1,1.)),step(.62,fract(gh_*7.3))); float m=smoothstep(top+.03,top-.03,el),wnd=step(.35,fract(ga*3.))*step(.4,fract(el*9.+.2));
          vec3 fc=mix(vec3(.39,.375,.36),vec3(.55,.58,.60),fract(gh_*3.7)); if(fract(gh_*7.3)>.62)fc=vec3(.09,.14,.05)*(.6+.9*vn(vec2(ga*9.,el*30.))); else fc*=1.-.65*wnd; fc=mix(fc,vec3(.15,.155,.16),smoothstep(.02,-.06,el)); float fr_=a/1.6;
          sp=mix(max(sp,mix(uSkyS*1.15,vec3(dot(uSkyS,vec3(.4)))*1.5,smoothstep(.55,.0,el)*.6)*fr_*1.7),fc*(uSkyS*.95+uSunC*.036)*fr_*1.9,m*.92); sp*=mix(.22,1.,smoothstep(1.5,9.,length(vWP-cameraPosition))); float du=smoothstep(.45,.8,vn(vWP.xy*vec2(1.3,1.7)+vWP.z*1.3)*.7+vn(vWP.xy*9.+vWP.z*9.)*.3); sp+=(uSkyS*.5+uSunC*.012)*du*.016; }
        sp+=reflectedLight.directSpecular; a=min(1.,max(a,.10)); gl_FragColor=vec4(sp/a+reflectedLight.indirectDiffuse*.02,a);
        if(uPane>0.&&gIn<.25&&uDay>.5){ // a city of towers: seen from the street the rooms behind the upper panes are dark, as in the simpler picture of the same house further off. What is level with the eye and near stays clear
          float pd=length(vWP-cameraPosition),pk=uPane*(1.-uIndoor)*(1.-smoothstep(3.4,1.7,abs(vWP.y-cameraPosition.y))*smoothstep(46.,30.,pd)),a2=mix(a,max(a,.86),pk); gl_FragColor=vec4((gl_FragColor.rgb*a*(1.-.62*pk)+uSkyS*vec3(.035,.042,.05)*(a2-a))/a2,a2); }
        if(gStain>.5)gl_FragColor=vec4(gStain<1.5?gCol*(uSkyS*.62+uSunC*.035)+reflectedLight.indirectDiffuse*.15:reflectedLight.indirectDiffuse*.35+sp,.93); // from inside the day shines through, from outside it is dark
        #if NUM_SPOT_LIGHTS>0
        if(uRealm.x>0.)gl_FragColor=vec4(deep(reflect(normalize(vWP-cameraPosition),normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz)))*1.2,mix(.78,.14,step(.25,gIn))); // a pane holds the night too
        #endif
        #if NUM_SPOT_LIGHTS>0
        if(gIn<.25){ vec3 wg=winGlow(vWP); float wk=max(wg.r,wg.g)>0.?smoothstep(20.,30.,length(vWP-cameraPosition)):0.; if(wk>0.){ float a2=max(a,.9*wk); gl_FragColor=vec4((gl_FragColor.rgb*a+wg*wk)/a2,a2); } }
        #endif
      }
      #endif
      vec3 fv=vWP-cameraPosition;float fd=length(fv);float ff=exp(-uFogD*fd*fd/(fd+40.));float fs=pow(max(dot(fv/fd,uSunD),0.),6.);
      #if NUM_SPOT_LIGHTS>0&&defined(VIEWMODEL)
      // the player's own hands keep their colour, the only colour there is; standing in a shadow they go into it
      if(uRealm.x>0.&&uRealm.z>.01){ vec3 d=normalize(vWP-cameraPosition),q=(vec4(normalize(vNormal),0.)*viewMatrix).xyz; float f=pow(1.-clamp(abs(dot(d,q)),0.,1.),2.5); gl_FragColor.rgb=mix(gl_FragColor.rgb,deep(d)+vec3(.55,.36,.80)*f*.5+gl_FragColor.rgb*.18,uRealm.z*.9); }
      #endif
      #if NUM_SPOT_LIGHTS>0&&!defined(VIEWMODEL)&&!defined(IS_GLASS)&&!defined(PEOPLE)
      #ifndef KEEP
      if(uRealm.x>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,realm(gl_FragColor.rgb,diffuseColor.rgb,reflectedLight.directDiffuse,wN,step(.25,gIn)),uRealm.x);
      #endif
      #endif
gl_FragColor.rgb=mix(uFogC+uFogS*fs,min(gl_FragColor.rgb,vec3(48.)),ff);
      #ifndef VIEWMODEL
      if(gIn<.25)gl_FragColor.rgb*=1.-OUTDIM*uIndoor*uDay; // from inside, the eye takes the street a little darker than it is
      #endif
      #ifdef M_TERRAIN
      gl_FragColor.a=1.+gWetA; // tells post.js where wet ground mirrors the street
      #endif
      #if defined(M_PRIM)&&!defined(IS_GLASS)&&!defined(LODMESH)
      gl_FragColor.a=1.+step(.5,gIn)*smoothstep(.93,.99,wN.y)*smoothstep(.72,.30,gRough)*(1.-gMetal); // and where a polished floor or table mirrors the room
      #endif
      }`);
    if(GLX.smooth){s.vertexShader=s.vertexShader.replaceAll('flat varying','varying');s.fragmentShader=s.fragmentShader.replaceAll('flat varying','varying');}
  };
  return mat;
}
