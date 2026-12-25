// Shared lighting patch. Every material in the world goes through patch(), so lamps, room lights,
// snow, rain and fog behave the same on a wall, a blade of grass or a car.
import * as THREE from 'three';
import {LI} from './texlist.js';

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
  uShd:{value:1}, // 0: no sun shadows
  uFast:{value:0}, // 1: leave out what is only seen up close (quality low and ultra low)
  uL0:{value:v4(NL)}, // world position, range
  uL1:{value:v4(NL)}, // colour x intensity, kind: 0 point, 1 room, 2 spot, 3 drawn by three itself (halo only), -1 off
  uL2:{value:v4(NL)}, // spot direction + cos outer, or room: cos yaw, sin yaw
  uL3:{value:v4(NL)}, // room box min relative to the light, cos inner
  uL4:{value:v4(NL)}, // room box max
  uFogC:{value:new THREE.Color(.004,.005,.007)},uFogD:{value:.02},
  uSnow:{value:0},uGore:{value:new THREE.Vector4()},uWet:{value:.15},uTime:{value:0},uWind:{value:new THREE.Vector3(.8,.6,.35)},
  uAmb:{value:new THREE.Color(.012,.015,.02)},uAmbIn:{value:new THREE.Color(.006,.006,.007)},
  uVoid:{value:0},uBolt:{value:0},uIndoor:{value:0},uRealm:{value:new THREE.Vector4(0,0,.075,0)}, // the Shadow Realm (realm.js): growth, ground height, ground fog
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
  uTorP:{value:new THREE.Vector4()},uTorD:{value:new THREE.Vector4()} // flashlight by day: position + strength, direction + cos
};

const VPARS=`
centroid varying vec3 vWP;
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
uniform sampler2D tHgt; uniform sampler2D tSpB; uniform vec4 uGrid; uniform float uTime; uniform vec3 uWind; uniform float uSize; uniform vec2 uFade; uniform vec4 uPush[4]; uniform float uSnow;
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
uniform highp sampler2DArray tC; uniform highp sampler2DArray tN;
uniform vec4 uL0[NL]; uniform vec4 uL1[NL]; uniform vec4 uL2[NL]; uniform vec4 uL3[NL]; uniform vec4 uL4[NL];
uniform vec3 uFogC; uniform float uFogD; uniform float uSnow; uniform float uWet; uniform vec3 uAmb; uniform vec3 uAmbIn; uniform float uIndoor;
uniform vec3 uSunD; uniform vec3 uSunC; uniform vec3 uSkyU; uniform vec3 uSkyS; uniform vec3 uGnd; uniform vec3 uFogS; uniform vec3 uCldR; uniform sampler2D uSkyT; uniform sampler2D uNoiT; uniform mat4 uCsm[3]; uniform vec3 uCsmR; uniform vec4 uCld; uniform float uCsh; uniform float uLampK; uniform float uDay; uniform vec3 uWinC;
uniform vec4 uW0[NW]; uniform vec4 uW1[NW]; uniform vec4 uW2[NW]; uniform vec4 uW3[NW]; uniform vec4 uW4[NW]; uniform vec4 uTorP; uniform vec4 uTorD; uniform vec4 uF0[16]; uniform vec4 uF1[16]; uniform vec4 uRealm;
#ifdef M_PRIM
centroid varying vec3 vOP; centroid varying vec3 vON; varying vec3 vOS; centroid varying vec2 vQ;
flat varying vec4 fT; flat varying vec4 fI; flat varying vec4 fL; flat varying vec4 fO; flat varying vec3 fZ;
#endif
#if defined(M_LAYER)||defined(M_LEAF)
varying vec2 vQ; varying vec3 vCol; varying float vRnd; uniform float uLayer; uniform vec3 uTint;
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
float gIn=0.; float gRough=.8; float gMetal=0.; vec2 gNm=vec2(0.); vec2 gUv=vec2(0.); float gEm=0.; float gAO=1.; float gShade=0.; float gSpec=1.; float gFleck=0.; float gLip=0.; float gWetA=0.; float gThin=0.; float gFlat=0.; vec3 gGlow=vec3(0.);
float mTile(float l){return TILES;}
mat3 tbnOf(vec3 p,vec3 N,vec2 uv){vec3 q0=dFdx(p),q1=dFdy(p);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,N),b=cross(N,q0);vec3 T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float d=max(dot(T,T),dot(B,B));float s=d<1e-18?0.:inversesqrt(d);return mat3(T*s,B*s,N);}
uniform sampler2D tVn; uniform float uFast; uniform float uShd; uniform int uNL;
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
vec3 gCol;
vec3 hueOf(float h){return h<.17?vec3(.55,.05,.04):h<.34?vec3(.04,.12,.38):h<.48?vec3(.80,.48,.05):h<.62?vec3(.05,.24,.10):h<.75?vec3(.80,.76,.64):h<.88?vec3(.60,.18,.03):vec3(.20,.07,.24);}
void packet(vec2 q,vec2 fw,float s,inout vec3 c){ // front of a packet: name panel, picture, small print
  float l=dot(c,vec3(.3,.6,.1)),t=h1(s+2.3); vec3 a=l>.28?c*.16:vec3(.82,.79,.70),b=hueOf(h1(s+7.7)); vec3 o=c;
  if(t<.34){ o=mix(o,a,bnd(q.y,.60,.86,fw.y)); o=mix(o,c,bnd(q.y,.66,.80,fw.y)*words(vec2(q.x*4.6,.5),fw*4.6,s)*bnd(q.x,.12,.88,fw.x)); o=mix(o,b,1.-smoothstep(.9,1.05,length((q-vec2(.5,.32))/vec2(.32,.17)))); }
  else if(t<.67){ float d=q.y+q.x*.35; o=mix(o,b,bnd(d,.42,.74,fw.y*1.4)); o=mix(o,a,bnd(q.y,.74,.88,fw.y)*words(vec2(q.x*3.8,.5),fw*3.8,s)*bnd(q.x,.1,.9,fw.x)); }
  else { o=mix(o,vec3(.80,.78,.72),bnd(q.y,.10,.52,fw.y)*bnd(q.x,.10,.90,fw.x)); o=mix(o,b,(1.-smoothstep(.9,1.05,length((q-vec2(.5,.72))/vec2(.36,.15))))); o=mix(o,vec3(.85),bnd(q.y,.68,.76,fw.y)*words(vec2(q.x*7.,.5),fw*7.,s)*bnd(q.x,.24,.76,fw.x)); }
  o=mix(o,a,.75*bnd(q.y,.06,.24,fw.y)*words(vec2(q.x*8.,q.y*26.),vec2(fw.x*8.,fw.y*26.),s)*bnd(q.x,.12,.88,fw.x)); c=o; }
void deco(int lb,vec3 an){
  int k=lb&15; float n=float(lb>>4),s=h1(floor(fO.x*7.3)+floor(fO.z*5.1)*3.7+fO.y*2.1)*37.; vec3 lp=vOP-fO.xyz,d3=fwidth(vOP); vec3 c=gCol;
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
      else if(v==4){ vec2 g=floor(p*vec2(3.,4.)+vec2(h1(s)*.7,0.)); o=mix(vec3(.78,.74,.64),hueOf(h1(g.x*3.7+g.y*9.1+s)),step(.45,h1(g.x*7.+g.y*3.+s))); }
      else if(v==5){ o=c*.6+.25; for(int i=0;i<5;i++){ float fi=float(i); vec2 z=(p-vec2(.5+.17*sin(fi*2.4+s),.60+.13*cos(fi*2.4+s)))*ap; float r=length(z),an_=atan(z.y,z.x); o=mix(o,vec3(.12,.22,.07),bnd(p.x,.485+.03*sin(fi+p.y*6.),.50+.03*sin(fi+p.y*6.),.006)*step(p.y,.6)); o=mix(o,hueOf(h1(fi+s)),1.-smoothstep(.09,.10,r*(1.+.25*sin(an_*6.)))); } o=mix(o,b*.6,1.-smoothstep(.97,1.03,length((p-vec2(.5,.2))*ap/vec2(.13,.17)))); }
      else if(v==6){ o=mix(vec3(.52,.62,.66),vec3(.76,.72,.62),p.y); o=mix(o,vec3(.10,.22,.28)*(.8+.5*vn(p*vec2(9.,60.))),step(p.y,.4)); vec2 z=(p-vec2(.52,.4))*ap; o=mix(o,vec3(.86,.84,.78),step(0.,z.y)*step(abs(z.x-.02)+z.y*.36,.13)); o=mix(o,vec3(.20,.08,.05),bnd(z.y,-.05,.005,.004)*step(abs(z.x),.16+z.y)); }
      else { o=mix(vec3(.80,.76,.66),b,.0); vec2 z=p*vec2(6.,7.); o=mix(o,b,words(z,fw*vec2(6.,7.),s)*bnd(p.x,.12,.88,.01)*bnd(p.y,.16,.86,.01)); }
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
  else if(k==13){ if(top){ vec2 p=lp.xz,e2=vOS.xz*.5-abs(p); float e=min(e2.x,e2.y); vec3 a=hueOf(h1(n+3.)),b=vec3(.62,.54,.40),o=c; o=mix(o,b,bnd(e,.07,.10,.006)); o=mix(o,a*.7,bnd(e,.12,.24,.006)); o=mix(o,b,bnd(e,.13,.23,.006)*(1.-smoothstep(.30,.36,abs(fract((e2.x<e2.y?p.y:p.x)/.14)-.5)+abs(e-.18)*4.))); o=mix(o,b*.9,bnd(e,.26,.28,.005));
      if(e>.3){ vec2 g=abs(fract(p/vec2(.34,.34)+.5)-.5); float z=g.x+g.y; o=mix(o,a*.8,1.-smoothstep(.20,.22,z)); o=mix(o,b,1.-smoothstep(.08,.10,z)); float M=length(p/vOS.xz); o=mix(o,a*.6,1.-smoothstep(.20,.21,M)); o=mix(o,b,bnd(M,.18,.2,.004)); } o=mix(vec3(dot(o,vec3(.3,.55,.15))),o,.46)*(.86+.3*vn(p*2.3+s))+.022; gCol=o*(.8+.35*vn(p*90.)*(1.-smoothstep(.004,.012,d3.x))); } }
  else if(k==15){ if(an.z>.6){ vec3 r=reflect(normalize(vWP-cameraPosition),normalize((vec4(fZ,0.)*viewMatrix).xyz)); float w=smoothstep(.10,.0,abs(fract(atan(r.z,r.x)*.8)-.5)-.16)*bnd(r.y,-.05,.34,.05); gCol=mix(mix(vec3(.13,.10,.07),vec3(.36,.35,.33),smoothstep(-.42,-.30,r.y)),vec3(.95,1.,1.),w*uDay*.8); gMetal=0.; gRough=.12; gNm=vec2(0.); } } // a mirror: a plain room with a window, seen the way it would turn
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
  float dz_=vOP.z-fO.z; if(fO.w<.0005&&an.z<.5&&vOS.z*.5-abs(dz_)<.002+2.5*fwidth(vOP.z)){gLip=dot(vViewPosition,fZ)<0.?-1.:1.;on=an=vec3(0.,0.,1.);on.z*=gLip;}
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
  vec4 c=texture(tC,vec3(gUv,lay)); vec4 n=texture(tN,vec3(gUv,lay));
  if(lay==float(L_BRICK))tnt.rgb=mix(vec3(.88)*(.35+.65*dot(tnt.rgb,vec3(.3,.59,.11))),tnt.rgb,smoothstep(.015,.07,c.r-c.b)); // paint the bricks, not the mortar
  diffuseColor.rgb=c.rgb*tnt.rgb*(lay==float(L_BROKEN)?1.:1.18); gNm=n.xy*2.-1.; gRough=n.b;
  if(hall_){ if(wood_){ float l_=dot(c.rgb,vec3(.3,.6,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,tnt.rgb*mix(vec3(l_),textureLod(tC,vec3(gUv,lay),9.).rgb,.8)*1.18,.45); gNm*=.55; gRough=mix(gRough,.42,.6); } else if(lay==float(L_PLASTIC))gNm*=.35;
    if(uFast<.5&&(lay==float(L_FABRIC)||lay==float(L_LEATHER)||lay==float(L_LINEN))&&fO.w>.018){ vec2 w_=q+fO.zx*3.1,e_=vec2(.012,0.); float a_=vn(w_*5.)*.7+vn(w_*vec2(11.,8.))*.3; vec2 g_=vec2(vn((w_+e_)*5.)*.7+vn((w_+e_)*vec2(11.,8.))*.3,vn((w_+e_.yx)*5.)*.7+vn((w_+e_.yx)*vec2(11.,8.))*.3)-a_; gNm-=clamp(g_*2.2,-.26,.26); diffuseColor.rgb*=.90+.2*a_; } } // cloth is never flat
  if(lay==float(L_TILE)&&gIn>.5)diffuseColor.rgb=mix(diffuseColor.rgb,tnt.rgb*.80,.35);
  if(lay==float(L_WPAPER))diffuseColor.rgb=mix(diffuseColor.rgb,tnt.rgb*textureLod(tC,vec3(gUv,lay),9.).rgb*1.18,.42);
  if(lay==float(L_BRUSH))gMetal=.75; if(lay==float(L_CORR)||lay==float(L_RMET))gMetal=.35; if(lay==float(L_PAINT))gMetal=.12;
  if(fL.w>.5){gCol=diffuseColor.rgb;deco(int(fL.w+.5),an);diffuseColor.rgb=gCol;}
  if(lay==float(L_BRICK)&&gIn<.5&&uFast<.5){ float mj=1.-smoothstep(.015,.07,c.r-c.b),nr_=smoothstep(26.,5.,length(vWP-cameraPosition)); // joints lie back in their own shade, no two bricks fired alike, chips and pits
    vec2 bq=q*vec2(4.4,13.3); float bv=vn(floor(bq)*3.7+.5)*.6+vn(q*vec2(9.,27.)+13.)*.4,pit=smoothstep(.70,.84,vn(q*57.)*.55+vn(q*131.)*.45); diffuseColor.rgb*=mix(1.,.70+.62*bv,1.-mj); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.62,.62),(1.-mj)*smoothstep(.62,.80,vn((floor(bq)+.5)*vec2(.83,.71)+90.)));
    diffuseColor.rgb*=1.-nr_*(mj*(.34+.22*vn(q*21.))+pit*(1.-mj)*.45); gNm*=1.+.9*nr_; gNm=clamp(gNm,-.92,.92); gNm+=nr_*(1.-mj)*(vec2(vn(q*83.),vn(q*83.+40.))-.5)*.42; gRough=mix(gRough,.93,.6); }
  // Dirt: broad stains outside, next to nothing in a home, splash-back near the ground outside.
  float st=vn(q*.7+fO.xz*.13)*.6+vn(q*2.7)*.4;
  // cloth left out for years: bleached on top, streaked by rain, a dark hem, specks of dirt
  if(uFast<.5&&gIn<.25&&lay==float(L_FABRIC)&&fO.w>.0005){ vec2 w_=an.y>.35?vOP.xz:vOP.xy; float rn=vn(vec2(w_.x*7.3+fO.x,w_.y*.8))*.6+vn(vec2(w_.x*23.,w_.y*1.7))*.4,bl=vn(vOP.xz*.8+fO.xy)*.6+vn(vOP.xz*3.7)*.4; float L_=dot(diffuseColor.rgb,vec3(.3,.6,.1));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(L_*1.25+.035)*vec3(1.04,1.,.92),.26+.26*bl*smoothstep(.2,.8,on.y)); diffuseColor.rgb*=1.-.46*smoothstep(.45,.80,rn); diffuseColor.rgb*=mix(1.,.62,smoothstep(.50,.74,vn(vOP.xz*1.7+vOP.y*2.+31.)*.7+bl*.3)); if(an.z>.6)diffuseColor.rgb*=.62+.38*smoothstep(-.11,-.03,vOP.y-fO.y); }
  // trim and boards low on a front catch splashes and scuffs
  if(uFast<.5&&gIn<.25&&fO.w>.0005&&an.y<.6&&lay==float(L_PWOOD)){ float lo=smoothstep(1.0,.05,vOP.y+(st-.5)*.9),k_=smoothstep(.42,.70,vn(vWP.xz*vec2(5.,5.)+vOP.y*3.)*.5+st*.5); diffuseColor.rgb*=mix(vec3(1.),vec3(.52,.47,.39),lo*.75); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.175,.145),k_*lo*.45); }
  diffuseColor.rgb*=mix(1.,.62+.55*st,gIn>.25?.10:fO.w<.0005?.75:.35);
  if(gIn<.5&&fO.w<.0005){float g=smoothstep(1.1,.0,vOP.y+st*.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.38,.3),g*.8);
    if(an.y<.5&&uFast>.5)diffuseColor.rgb*=1.-(lay==float(L_BRICK)?.07:.24)*smoothstep(.45,.85,vn(vec2((an.x>an.z?vOP.z:vOP.x)*5.3,vOP.y*.28+fO.x*.1)));
    else if(an.y<.5){ float u_=an.x>an.z?vOP.z:vOP.x,rn=smoothstep(.52,.86,vn(vec2(u_*5.3,vOP.y*.28+fO.x*.1))*.7+vn(vec2(u_*17.,vOP.y*.9))*.3),sb=smoothstep(.50,.74,vn(vec2(u_,vOP.y)*.37+40.)*.65+vn(vec2(u_,vOP.y)*1.9)*.35); // rain runs down, sun bleaches: years of weather on brick and paint
      diffuseColor.rgb*=1.-(lay==float(L_BRICK)?.13:.34)*rn; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1)))*1.12,sb*.24);
      vec2 w_=vec2(u_,vOP.y); float hs=smoothstep(.35,.75,vn(vWP.xz*.021+5.)),n6=vn(w_*vec2(6.3,9.1)+3.)*.6+vn(w_*23.)*.4,fall=smoothstep(3.4,.2,vOP.y); bool lapw=lay==float(L_CLAP)||lay==float(L_BATTEN)||lay==float(L_PWOOD)||lay==float(L_SHW);
      if(lapw){ float fk=smoothstep(.665,.690,vn(w_*vec2(1.1,1.7)+9.)*.40+n6*.32+vn(w_*vec2(38.,61.))*.12+.10*fall-.10+.15*hs); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.205,.170)*(.65+.6*vn(w_*vec2(3.,60.))),fk*.85); gRough=mix(gRough,.9,fk); } // paint has come off in flakes, grey wood below
      if(lay==float(L_BRICK)){ float ef=smoothstep(.60,.82,vn(w_*vec2(.9,.6)+60.)*.7+n6*.3); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.37,.33)*(.7+.5*n6),ef*.28); diffuseColor.rgb*=1.-.30*smoothstep(.52,.76,vn(w_*vec2(.5,.8)+21.)*.75+n6*.25); }
      float ms=smoothstep(.95,.05,vOP.y+(n6-.5)*1.1)*smoothstep(.42,.66,vn(w_*.9+77.)*.7+n6*.3); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.078,.028)*(.6+.8*n6),ms*.60); } }
  
}
#endif
#ifdef M_LAYER
{ gUv=vQ; vec4 c=texture(tC,vec3(gUv,uLayer)); vec4 n=texture(tN,vec3(gUv,uLayer)); diffuseColor.rgb=c.rgb*uTint*(.75+.5*vRnd); gAO=vCol.r; gNm=n.xy*2.-1.; gRough=n.b;
  #ifdef MOSSY
  vec3 fN=normalize(cross(dFdx(vWP),dFdy(vWP))); float mk=smoothstep(.25,.75,vCol.b*.75+vn(vWP.xz*2.3+vWP.y)*.5-.1+fN.y*.12)*MOSSY; vec2 mu=vWP.xz/1.2; vec4 mc=texture(tC,vec3(mu,float(L_MOSS)));
  diffuseColor.rgb=mix(diffuseColor.rgb,mc.rgb*vec3(.85,1.,.7),mk*(1.-uSnow)); gRough=mix(gRough,.95,mk);
  #endif
}
#endif
#ifdef M_LEAF
{ vec4 c=texture2D(tLeaf,vQ); 
  float aa=(c.a-.42)/max(fwidth(c.a),.0001)+.5; if(aa<.03)discard; diffuseColor=vec4(c.rgb*uTint*(1.05+.7*vRnd),clamp(aa,0.,1.)); gAO=vCol.r; gRough=.62; gUv=vQ; }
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
  vec2 px_=dFdx(p),py_=dFdy(p);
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
#endif
#ifdef VIEWMODEL
  gIn=uIndoor*.5;
#endif
`;
// The Shadow Realm on every surface. Only programs of the night know it (they are the ones with a flashlight), so the day pays nothing.
const REALM_P=`
#if NUM_SPOT_LIGHTS>0
float rh1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
// One root to a lane S wide, winding along q.y, thin at both ends. Gives the distance to its middle as a share of its width (0 on its back, 1 at its side) and the width
vec2 strand(vec2 q,float S,float W,float se,float few){ float id=floor(q.x/S),r=rh1(vec2(id,se)),L=S*(3.2+3.*r),v=q.y/L+r*7.,sg=floor(v),t=fract(v),r2=rh1(vec2(id*3.+sg,se+5.));
  float x=q.x-(id+.5+(r2-.5)*.24)*S-S*(.42*(vx(vec2(q.y*1.15/S,id*7.+se))-.5)+.13*(vx(vec2(q.y*4.3/S,id*3.+se))-.5)); float w=W*(.35+.9*r2)*pow(max(0.,4.*t*(1.-t)),.55)*(.75+.5*vx(vec2(q.y*3.1/S,id+se)))*step(few,r2)*smoothstep(few,.75,vx(vec2(id*5.+se,q.y*.23/S))+.25); return vec2(abs(x)/max(w,.0004),w); }
float rootH(vec2 q,out float a){ vec2 A=strand(q,1.55,.085,3.,.22),B=strand(mat2(.80,.60,-.60,.80)*q,.66,.032,19.,.42),C=strand(mat2(.72,-.69,.69,.72)*q,.31,.013,37.,.58); a=min(A.x,min(B.x,C.x)); float h=sqrt(max(0.,1.-A.x*A.x))*A.y; h=max(h,sqrt(max(0.,1.-B.x*B.x))*B.y); return max(h,sqrt(max(0.,1.-C.x*C.x))*C.y); }
// dry ground breaks into plates: distance to the nearest crack, and a number for the plate
vec2 plate(vec2 p){ vec2 n=floor(p),f=p-n; float a=8.,b=8.,id=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),c=n+g; vec2 r=g+vec2(rh1(c),rh1(c+31.))-f; float d=dot(r,r); if(d<a){b=a;a=d;id=rh1(c+7.);}else b=min(b,d); } return vec2(sqrt(b)-sqrt(a),id); }
#endif
`;
const REALM=`
#if NUM_SPOT_LIGHTS>0
if(uRealm.x>0.){ float K=uRealm.x,L_=dot(diffuseColor.rgb,vec3(.3,.6,.1)),D_=distance(vWP,cameraPosition);
  #if defined(M_LEAF)
  { bool leafy=true;
    #ifdef KN
    leafy=diffuseColor.g>max(diffuseColor.r,diffuseColor.b)*1.06;
    #endif
    if(leafy){ float n_=vn(vWP.xz*1.5+vWP.y*1.7)*.42+vn(vWP.zy*9.+vWP.x*7.)*.58; if(n_<.30+.24*K)discard; float hz_=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))); if(D_<2.4&&hz_>smoothstep(.7,2.4,D_))discard; /* a spray right before the eyes thins out */ diffuseColor.rgb=vec3(L_*1.9+.022)*vec3(.62,.54,.46)*(.55+.9*vRnd); gRough=.8; } else diffuseColor.rgb*=.55; }
  #elif defined(M_GRASS)
  { float a_=vn(vWP.xz*.6),t_=smoothstep(.35,.75,vn(vWP.xz*.17+5.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(L_)*mix(vec3(1.75,1.62,1.38),vec3(.62,.54,.50),t_)*(.65+.6*a_),K*.94); }
  #elif defined(CREATURE)
  { vec3 v_=normalize(cameraPosition-vWP),n_=normalize((vec4(normal,0.)*viewMatrix).xyz); float f_=pow(1.-clamp(abs(dot(v_,n_)),0.,1.),3.2),u_=.35+.65*clamp(n_.y*.6+.5,0.,1.); gGlow+=vec3(.20,.245,.25)*f_*u_*(.75+.9*smoothstep(2.,22.,D_))+diffuseColor.rgb*vec3(.052,.062,.064)*(.4+.6*clamp(n_.y*.5+.5,0.,1.)); } // the pale sky catches their outline
  #elif !defined(VIEWMODEL)&&!defined(IS_GLASS)&&!defined(PEOPLE)&&!defined(WATER)
  { vec3 gn=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz),ag=abs(gn); float in_=step(.25,gIn);
    #ifdef M_TERRAIN
    float ds=.90;
    #else
    float ds=.62;
    #endif
    float m1=vn(vWP.xz*.33+vWP.y*.4),m2=vn(vWP.xz*1.9+vWP.y*2.3);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(L_)*vec3(.98,1.,1.02),ds*K)*mix(1.,.62+.40*m1,K); // colour has drained out, damp has come in
    #if defined(M_PRIM)&&!defined(DECAL)
    // nobody has painted here for a hundred years: the coat has flaked off in sheets, rain has drawn soot down the walls, rot climbs from the ground
    if(ag.y<.5&&in_<.5&&gMetal<.5&&D_<70.){ float al=ag.x>ag.z?vWP.z:vWP.x,fd_=smoothstep(70.,40.,D_)*K; float pe=vn(vec2(al*.9,vWP.y*1.1)+5.)*.30+vn(vec2(al*4.1,vWP.y*7.3))*.24+vn(vec2(al*17.,vWP.y*31.))*.26+vn(vec2(al*61.,vWP.y*83.))*.20; float e_=smoothstep(.50,.53,pe),rim_=smoothstep(.44,.50,pe)*(1.-e_);
      float gr=vn(vec2(al*3.,vWP.y*41.)); diffuseColor.rgb=mix(diffuseColor.rgb*(1.+.35*rim_),vec3(.120,.106,.092)*(.45+.9*gr),e_*.88*fd_); gRough=mix(gRough,.93,e_*fd_); gNm*=1.-.5*e_*fd_;
      float st=smoothstep(.40,.86,vn(vec2(al*6.5,vWP.y*.33))*.65+vn(vec2(al*21.,vWP.y*.9))*.35); diffuseColor.rgb*=1.-.62*st*fd_; }
    #endif
    float ash=smoothstep(.55,.9,gn.y)*(1.-.75*in_)*smoothstep(.30,.72,m1*.6+m2*.4); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.195,.19)*(.7+.6*m2),ash*.62*K); gRough=mix(gRough,.95,ash*.62*K);
    gGlow+=diffuseColor.rgb*vec3(.062,.082,.084)*(.40+.60*clamp(gn.y,0.,1.))*K*(1.-in_); // the pale sky reaches under trees and porches, so shade can be read
    #ifdef M_TERRAIN
    if(D_<55.){ vec2 q_=vWP.xz+(vec2(vn(vWP.xz*.9),vn(vWP.xz*.9+31.))-.5)*1.7; float rg=smoothstep(.50,.68,vn(vWP.xz*.09+3.)*.7+m1*.3)*smoothstep(55.,30.,D_)*K; if(rg>.01){ vec2 pq=plate(q_*1.9),pb=plate(q_*.62+4.); float c1=pb.x,ck=max(1.-smoothstep(.015,.085,c1),(1.-smoothstep(.02,.10,pq.x))*.6),pl=pq.y; diffuseColor.rgb*=mix(1.,.80+.35*pl,rg); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.010,.008,.010),ck*rg*.92); gRough=mix(gRough,.5,ck*rg); gGlow+=vec3(.16,.018,.07)*(1.-smoothstep(.0,.022+.5*fwidth(c1),c1))*rg*smoothstep(.42,.72,vn(vWP.xz*.21+uRealm.w*.05))*1.1+vec3(.10,.014,.045)*exp(-c1*7.)*rg*smoothstep(.42,.72,vn(vWP.xz*.21+uRealm.w*.05))*.22; } } // the ground has cracked, and something glows below
    #endif
    #ifndef DECAL
    if(D_<62.){ vec2 q=ag.y>.6?vWP.xz:ag.x>ag.z?vWP.zy+vec2(0.,vWP.x*.13):vWP.xy+vec2(0.,vWP.z*.13); float far=smoothstep(62.,34.,D_);
      float reg=vn(vWP.xz*.075+vWP.y*.05+11.)*.62+vn(vWP.xz*.31+vWP.y*.22)*.38; float grow=smoothstep(.66-.27*K,.80-.27*K,reg+(ag.y>.6?.05:0.)-.10*in_)*(1.-.45*in_);
      #ifdef M_PLAIN
      grow=smoothstep(.45,1.,grow)*.8; // cars and fittings: only where it is thickest
      #endif
      if(grow>.01){ float a_; float h_=rootH(q,a_)*grow; float aw_=fwidth(a_)/max(grow,.05),on_=smoothstep(1.+max(.12,aw_*.8),1.-max(.12,aw_*.8),a_/max(grow,.05)),near_=smoothstep(3.4,1.,a_)*grow;
        // the skin round a root is slick and dark
        diffuseColor.rgb*=1.-.55*near_*far; { float mo=smoothstep(.40,.78,vn(q*2.3+5.)*.5+vn(q*9.1)*.3+vn(q*31.)*.2+.22*(grow-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.030,.026,.027)*(.6+.9*m2),mo*grow*.80*far); gRough=mix(gRough,.75,mo*grow*far*.6); } gRough=mix(gRough,.6,near_*.6*far); gMetal*=1.-near_*far;
        if(on_>.0){ float gr_=vn(q*vec2(23.,23.)+vWP.y*3.); { float fb_=vn(q*vec2(95.,11.)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.020,.017,.016),vec3(.105,.072,.058),gr_*.5+fb_*.5)*(.6+.7*m2),on_*far); } gRough=mix(gRough,.62+.25*gr_,on_*far); gMetal*=1.-on_; h_+=gr_*.0022*on_; }
        { vec3 sx=dFdx(vWP),sy=dFdy(vWP),r1=cross(sy,wN),r2=cross(wN,sx); float dt_=dot(sx,r1); vec3 g_=sign(dt_)*(dFdx(h_)*r1+dFdy(h_)*r2); vec3 n2=abs(dt_)*wN-g_*far*2.3*smoothstep(1.3,.35,aw_); float l2=dot(n2,n2); if(l2>1e-16){wN=normalize(mix(wN,n2*inversesqrt(l2),.92)); normal=normalize((viewMatrix*vec4(wN,0.)).xyz);} }
        // pods that glow, a few to a wall
        vec2 c_=q*1.15,id=floor(c_); float r_=vn(id*7.7+.5); vec2 o_=(c_-id-.5-(vec2(vn(id+.5),vn(id*3.+9.5))-.5)*.5)/1.15; float R_=.035+.055*vn(id*5.+2.5),e_=length(o_)/R_; if(r_>.79&&grow>.55){ float b_=1.-smoothstep(.55,1.,e_),p_=.75+.25*sin(uRealm.w*1.3+id.x*3.+id.y*5.); gGlow+=vec3(.72,.22,.62)*(b_*b_*.55*(.35+.65*vn(o_*90.+id))+exp(-e_*1.5)*.030)*p_*far*(K*K); diffuseColor.rgb*=1.-.6*b_; } } }
    #endif
  }
  #endif
}
#endif
`;
const FNORM=`
#ifdef M_PRIM
if(gLip!=0.)normal=nonPerturbedNormal=normalize(fZ)*gLip;
#endif
#if defined(M_PRIM)||defined(M_LAYER)||defined(M_TERRAIN)
{ vec3 mn=vec3(gNm*NSCALE,sqrt(max(0.,1.-dot(gNm,gNm)))); mat3 tb=tbnOf(-vViewPosition,normal,gUv); normal=normalize(tb*mn);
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
  // Rain and damp: darker, shinier. Snow: settles on what faces up.
  #ifndef M_GRASS
  float w=uWet*outd*(.35+.65*clamp(wN.y,0.,1.)); diffuseColor.rgb*=1.-.42*w; gRough=mix(gRough,gRough*.42,w);
  #endif
  if(uSnow>0.){ float sn=uSnow*outd*smoothstep(.25,.75,wN.y+(vn(vWP.xz*1.7+vWP.y)*.5+vn(vWP.xz*9.)*.2-.35)*(1.6-uSnow));
  #ifdef M_GRASS
  sn=uSnow*smoothstep(.1,.9,vH)*.8; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.21,.15),uSnow*.8);
  #endif
  #ifdef M_LEAF
  sn*=.35+.5*smoothstep(.35,.6,vn(vQ*9.+vWP.xz*6.));
  #endif
  #ifdef M_TERRAIN
  { sn*=1.-.75*smoothstep(.4,.7,(gSpec-.1)/.9)*smoothstep(.3,.7,vn(vWP.xz*.9)); }
  #endif
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.86),sn); gRough=mix(gRough,.72,sn); gMetal*=1.-sn; }
}
`+REALM;
const SHADE=`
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
    if(max(nl,ng)>0.) sunV=max(sunSh(wp,gN),gFleck)*cloudSh(wp)*smoothstep(-.02,.06,ng);
    #endif
    float lit=1.,thr=.85,sunT=sunV;
    #if defined(CARD)&&!defined(LOWQ)
    { // each leaf by the way it is turned: bright where its lit side shows, glowing where the sun comes through from behind, and a little sun trickles through the whole crown
      vec3 cn=normalize(cross(dFdx(vWP),dFdy(vWP))); cn*=dot(cn,cameraPosition-vWP)<0.?-1.:1.; float cl=dot(cn,uSunD),k=.85-.5*smoothstep(15.,60.,vLod);
      lit=mix(1.,cl>0.?.5+1.4*cl:.42,k); thr=.95*mix(1.,cl<0.?.55-2.1*cl:.35,k); sunT=max(sunV,.3*gAO*cloudSh(wp)); }
    #endif
    if(sunT>.001){
      #if defined(M_GRASS)||defined(M_LEAF)
      // thin leaves: part of the sun comes out on the far side, yellower and more saturated
      float th=mix(1.,gAO,.6); vec3 thin=diffuseColor.rgb*vec3(1.15,1.2,.55);
      float tl=saturate(-nl*.8+.30)*(.75+1.1*pow(saturate(dot(-geometryViewDir,vm*uSunD)),4.));
      reflectedLight.directDiffuse+=thin*sunIn*sunT*tl*th*.3183*thr;
      #endif
      directLight.color=sunIn*sunV*lit; directLight.direction=vm*uSunD; directLight.visible=true;
      RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } }
  #endif
  vec3 am,V_=(vec4(geometryViewDir,0.)*viewMatrix).xyz; float fr=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),5.);
  if(ins){
    am=uAmbIn*(1.-.18*wN.y);
    // Daylight through the windows, each treated as a soft panel that lights its own room.
    for(int i=0;i<NW;i++){ float wt=uW1[i].w; if(wt<=0.)continue; vec3 lv=uW0[i].xyz-wp; vec2 cs=vec2(uW2[i].w,uW3[i].w); vec3 q=of-lv; q=vec3(cs.x*q.x-cs.y*q.z,q.y,cs.y*q.x+cs.x*q.z);
      vec3 e=min(q-uW2[i].xyz,uW3[i].xyz-q); float in_=smoothstep(-.14,-.05,min(e.x,min(e.y,e.z))); if(in_<=0.)continue;
      if(in_>cb){cb=in_;vec3 rn=vec3(cs.x*gN.x-cs.y*gN.z,gN.y,cs.y*gN.x+cs.x*gN.z);ct=mix(1.,cnr(q,uW2[i].xyz,uW3[i].xyz,rn),in_);}
      float A=uW0[i].w,d2=dot(lv,lv); vec3 l=lv*inversesqrt(d2+1e-4); float cw=saturate(dot(-l,uW1[i].xyz)*.92+.08),ct=saturate(dot(wN,l)*.90+.10);
      vec3 E=uWinC*(A*cw*ct/(3.1416*d2+A)*in_*wt); am+=E;
      // the same light keeps bouncing round the room
      am+=uWinC*uW4[i].rgb*(A*in_*wt*uW4[i].w)*(1.-.30*wN.y)*.92/(1.+d2*.055);
      if(gThin>0.)am+=uWinC*diffuseColor.rgb*(gThin*wt*in_*.62*A/(A+d2*1.6)*smoothstep(-.2,.5,dot(gN,uW1[i].xyz)));
      vec3 hv=normalize(l+V_); float sp=pow(saturate(dot(wN,hv)),mix(90.,6.,gRough)); reflectedLight.directSpecular+=uWinC*(A/(d2+A)*sp*in_*wt*(1.-gRough)*(.10+fr));
    }
    #ifndef VIEWMODEL
    ct*=under(wp,gN);
    #endif
    #ifndef NOSUN
    if(gThin>0.){ float bl=saturate(-dot(gN,uSunD)*1.4); if(bl>0.)am+=uSunC*diffuseColor.rgb*(bl*.10*sunSh(wp-gN*.09,-gN)*cloudSh(wp)); } // sun behind a curtain
    #endif
    irradiance=irradiance*ct+am*3.14159*ct;
    reflectedLight.indirectSpecular+=ct*am*(1.-gRough)*(1.-gRough)*(.06+fr*.6)*1.5;
  } else {
    float ny=wN.y; am=ny>0.?mix(uSkyS,uSkyU,ny):mix(uSkyS,uGnd,-ny);
    am*=1.+.35*dot(wN.xz,uSunD.xz)*(1.-abs(ny)*.5)*uDay;
    #ifdef M_TERRAIN
    am*=mix(1.,.62,gShade);
    #endif
    irradiance+=am*3.14159;
    #if defined(M_GRASS)||defined(M_LEAF)
    irradiance+=mix(uSkyU,uSkyS,.4)*vec3(.9,1.,.5)*.5;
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
    if(eb>0.){ b.z-=bz; r=mix(r,s9(directionalShadowMap[1],b,directionalLightShadows[1].shadowMapSize.x),eb); } }
  if(ea>0.){ a.z-=bz*.5; r=mix(r,s9(directionalShadowMap[0],a,directionalLightShadows[0].shadowMapSize.x),ea); }
  #endif
  return r; }
#else
float sunSh(vec3 p,vec3 n){return 1.;}
#endif
float cloudSh(vec3 p){ if(uCsh<=0.)return 1.; vec2 q=(p.xz+uSunD.xz/max(uSunD.y,.12)*1500.)/9000.+uCld.xy; float a=textureLod(uNoiT,q,1.).r; if(uFast<.5)a-=(textureLod(uNoiT,q*3.7+.31,1.).g-.5)*.2; return 1.-uCsh*smoothstep(1.-uCld.z,1.-uCld.z+.2,a); }
vec3 skyR(vec3 d,float r){ vec4 s=textureLod(uSkyT,vec2(atan(d.z,d.x)*.15915494+.5,.5+.5*sign(d.y)*sqrt(abs(d.y))),r*4.5); return mix(s.rgb,uCldR,s.a); }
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
      #ifdef M_TERRAIN
      vSt=vWP.xz/uSize+.5;
      #endif`);
    s.fragmentShader=s.fragmentShader
      .replace('#include <normal_pars_fragment>',CH.normal_pars_fragment.replace('varying vec3 vNormal','centroid varying vec3 vNormal'))
      .replace('#include <common>','#include <common>\n'+D+HEAD+FPARS.replace('TILES',TILES())+(defs.VIEWMODEL?'varying vec3 vGo;uniform vec4 uGore;\n':'')+(ext.fp||''))
      .replace('#include <map_fragment>',mode==='plain'?'#include <map_fragment>\n'+FMAP:ext.map||FMAP)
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
        #if NUM_SPOT_LIGHTS>0
        // panes of the realm: nailed up, smashed, or blind with dirt
        if(uRealm.x>0.&&max(vOS.x,vOS.z)>.22&&vOS.y>.22){ vec3 lp=vOP-fO.xyz; bool ax=vOS.x>vOS.z; vec2 hs=vec2(ax?vOS.x:vOS.z,vOS.y)*.5,u=vec2(ax?lp.x:lp.z,lp.y); float r_=rh1(floor(fO.xz*2.7+.5)+floor(fO.y*1.3)*5.); vec3 li=reflectedLight.directDiffuse+reflectedLight.indirectDiffuse;
          if(r_<.30&&hs.y>.3){ float n_=floor((u.y+hs.y)/.25),hh=rh1(vec2(n_,r_*91.)),v_=fract((u.y+hs.y+(hh-.5)*.16*u.x/hs.x)/.25); float in2=step(.10,v_)*step(v_,.95)*step(.20,hh); vec3 wc=vec3(.115,.098,.080)*(.4+.7*vn(vec2(u.x*3.+n_*9.,u.y*70.))+.35*hh)*(1.-.5*smoothstep(.2,.1,v_)); vec2 nl=vec2(abs(abs(u.x)-hs.x+.07),(v_-.5)*.25); wc*=1.-.7*smoothstep(.014,.007,length(nl)); gl_FragColor=mix(vec4(vec3(.003),.80),vec4(wc*li,1.),in2); }
          else if(r_<.68){ vec2 c_=(vec2(rh1(vec2(r_,2.)),rh1(vec2(r_,3.)))-.5)*hs,d_=u-c_; float an=atan(d_.y,d_.x)*1.5915,i_=floor(an),f_=fract(an),ra=mix(rh1(vec2(mod(i_+10.,10.),r_*37.)),rh1(vec2(mod(i_+11.,10.),r_*37.)),f_); float R_=min(hs.x,hs.y)*(.30+1.15*ra)+.02,dl=length(d_),w_=fwidth(dl); if(dl<R_)discard; float ck_=(1.-smoothstep(.0,.006/max(dl,.05)+.02,min(f_,1.-f_)))+(1.-smoothstep(.004,.004+w_*1.5,dl-R_)); gl_FragColor.rgb+=li*.35*min(ck_,1.); gl_FragColor.a=min(1.,gl_FragColor.a+.30*min(ck_,1.)); }
          { float du=smoothstep(.30,.80,vn(u*5.+r_*30.)*.6+vn(u*vec2(31.,9.))*.4)*step(.30,r_); gl_FragColor=vec4(mix(gl_FragColor.rgb,vec3(.055,.052,.046)*li,du*.7),mix(gl_FragColor.a,1.,du*.55)); } }
        #endif
        #if NUM_SPOT_LIGHTS>0
        if(gIn<.25){ vec3 wg=winGlow(vWP); float wk=max(wg.r,wg.g)>0.?smoothstep(20.,30.,length(vWP-cameraPosition)):0.; if(wk>0.){ float a2=max(a,.9*wk); gl_FragColor=vec4((gl_FragColor.rgb*a+wg*wk)/a2,a2); } }
        #endif
      }
      #endif
      vec3 fv=vWP-cameraPosition;float fd=length(fv);float ff=exp(-uFogD*fd*fd/(fd+40.));float fs=pow(max(dot(fv/fd,uSunD),0.),6.);
      #if NUM_SPOT_LIGHTS>0
      if(uRealm.x>0.){ float a_=cameraPosition.y-uRealm.y,b_=vWP.y-uRealm.y,s_=b_-a_; const float H_=1.5; float A_=exp(-clamp(a_,-2.,20.)/H_),B_=exp(-clamp(b_,-2.,20.)/H_),m_=abs(s_)<.05?A_:H_*(A_-B_)/s_; float fdn=fd*(.55+.9*vn(vWP.xz*.09+uRealm.w*.05)); ff*=exp(-uRealm.z*max(m_,0.)*fdn*(1.-.93*step(.25,gIn))); } // it lies on the ground, thickest in the hollows
      #endif
gl_FragColor.rgb=mix(uFogC+uFogS*fs,min(gl_FragColor.rgb,vec3(48.)),ff);
      #ifndef VIEWMODEL
      if(gIn<.25)gl_FragColor.rgb*=1.-OUTDIM*uIndoor*uDay; // from inside, the eye takes the street a little darker than it is
      #endif
      #ifdef M_TERRAIN
      gl_FragColor.a=1.+gWetA; // tells post.js where wet ground mirrors the street
      #endif
      }`);
    if(GLX.smooth){s.vertexShader=s.vertexShader.replaceAll('flat varying','varying');s.fragmentShader=s.fragmentShader.replaceAll('flat varying','varying');}
  };
  return mat;
}
