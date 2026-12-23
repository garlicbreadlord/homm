// Shared lighting patch. Every material in the world goes through patch(), so lamps, room lights,
// snow, rain and fog behave the same on a wall, a blade of grass or a car.
import * as THREE from 'three';
import {LI} from './texlist.js';

export const NL=navigator.maxTouchPoints>1&&Math.min(screen.width,screen.height)<900?6:10;
export const NW=NL<10?4:8;
// Set by main.js: phones whose driver cannot take flat values from the first corner get smooth ones, which are the same here
// (every corner holds the same value) and much faster on Apple's chips.
export const GLX={smooth:0};
const v4=n=>Array.from({length:n},()=>new THREE.Vector4());
// One set of uniform objects, shared by reference between all programs.
export const U={
  tC:{value:null},tN:{value:null},
  uL0:{value:v4(NL)}, // world position, range
  uL1:{value:v4(NL)}, // colour x intensity, kind: 0 point, 1 room, 2 spot, 3 drawn by three itself (halo only), -1 off
  uL2:{value:v4(NL)}, // spot direction + cos outer, or room: cos yaw, sin yaw
  uL3:{value:v4(NL)}, // room box min relative to the light, cos inner
  uL4:{value:v4(NL)}, // room box max
  uFogC:{value:new THREE.Color(.004,.005,.007)},uFogD:{value:.02},
  uSnow:{value:0},uWet:{value:.15},uTime:{value:0},uWind:{value:new THREE.Vector3(.8,.6,.35)},
  uAmb:{value:new THREE.Color(.012,.015,.02)},uAmbIn:{value:new THREE.Color(.006,.006,.007)},
  uIndoor:{value:0},
  // daylight, filled in by sky.js. Sky terms are irradiance / pi for surfaces facing up, sideways and down.
  uSunD:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Vector3()},uSkyU:{value:new THREE.Vector3()},uSkyS:{value:new THREE.Vector3()},uGnd:{value:new THREE.Vector3()},uFogS:{value:new THREE.Vector3()},
  uCldR:{value:new THREE.Vector3()},uSkyT:{value:null},uNoiT:{value:null},uCsm:{value:[0,1,2].map(()=>new THREE.Matrix4())},uCsmR:{value:new THREE.Vector3(1,1,1)},
  uCld:{value:new THREE.Vector4(.13,.42,.4,1)}, // clouds: drift x, z, amount, opacity
  uCsh:{value:0},uLampK:{value:1},uDay:{value:0},uWinC:{value:new THREE.Vector3()},
  uW0:{value:v4(NW)}, // window centre, area
  uW1:{value:v4(NW)}, // direction into the room, weight
  uW2:{value:v4(NW)}, // room box min relative to the window, cos yaw
  uW3:{value:v4(NW)}, // room box max, sin yaw
  uTorP:{value:new THREE.Vector4()},uTorD:{value:new THREE.Vector4()} // flashlight by day: position + strength, direction + cos
};

const VPARS=`
centroid varying vec3 vWP;
#ifdef M_PRIM
attribute vec3 bev; attribute vec4 aO; attribute vec4 aT; attribute vec4 aI; attribute vec4 aL;
centroid varying vec3 vOP; varying vec3 vON; varying vec3 vOS; varying vec2 vQ;
flat varying vec4 fT; flat varying vec4 fI; flat varying vec4 fL; flat varying vec4 fO;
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
  vOP=aO.xyz+transformed*sc; vON=normal; vOS=sc; fT=aT; fI=aI; fL=aL; fO=aO;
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
uniform vec4 uW0[NW]; uniform vec4 uW1[NW]; uniform vec4 uW2[NW]; uniform vec4 uW3[NW]; uniform vec4 uTorP; uniform vec4 uTorD;
#ifdef M_PRIM
centroid varying vec3 vOP; varying vec3 vON; varying vec3 vOS; varying vec2 vQ;
flat varying vec4 fT; flat varying vec4 fI; flat varying vec4 fL; flat varying vec4 fO;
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
float gIn=0.; float gRough=.8; float gMetal=0.; vec2 gNm=vec2(0.); vec2 gUv=vec2(0.); float gEm=0.; float gAO=1.; float gShade=0.; float gSpec=1.; float gFleck=0.;
float mTile(float l){return TILES;}
mat3 tbnOf(vec3 p,vec3 N,vec2 uv){vec3 q0=dFdx(p),q1=dFdy(p);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,N),b=cross(N,q0);vec3 T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float d=max(dot(T,T),dot(B,B));float s=d<1e-18?0.:inversesqrt(d);return mat3(T*s,B*s,N);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
`;
// Runs in place of map_fragment: sets diffuseColor, gRough, gNm, gUv, gIn.
const FMAP=`
#ifdef M_PRIM
{
  vec3 an=abs(vON); vec4 tnt=vec4(fT.rgb,fL.x); gIn=fL.y; gEm=fT.w;
  bool back=vON.z<-.5&&fI.w>=0.;
  if(back){tnt=vec4(fI.rgb,fI.w);gIn=1.;}
  else if(fI.w>=0.&&an.z<.5&&vOP.z-fO.z<0.)gIn=1.; // the room half of a wall's end faces belongs to the room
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
  vec4 c=texture(tC,vec3(gUv,lay)); vec4 n=texture(tN,vec3(gUv,lay));
  if(lay==float(L_BRICK))tnt.rgb=mix(vec3(.88)*(.35+.65*dot(tnt.rgb,vec3(.3,.59,.11))),tnt.rgb,smoothstep(.015,.07,c.r-c.b)); // paint the bricks, not the mortar
  diffuseColor.rgb=c.rgb*tnt.rgb*(lay==float(L_BROKEN)?1.:1.18); gNm=n.xy*2.-1.; gRough=n.b;
  if(lay==float(L_BRUSH))gMetal=.75; if(lay==float(L_CORR)||lay==float(L_RMET))gMetal=.35; if(lay==float(L_PAINT))gMetal=.12;
  // Dirt: broad stains everywhere, splash-back near the ground outside.
  float st=vn(q*.7+fO.xz*.13)*.6+vn(q*2.7)*.4;
  diffuseColor.rgb*=mix(1.,.62+.55*st,fO.w<.0005?.75:.35);
  if(gIn<.5&&fO.w<.0005){float g=smoothstep(1.1,.0,vOP.y+st*.5);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.38,.3),g*.8);}
  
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
  #define GL(l,s) {vec2 u=p/mTile(l)*s; vec4 c=texture(tC,vec3(u,l)),n=texture(tN,vec3(u,l)); cc=c.rgb; nn=n;}
  vec3 cc,C; vec4 nn,N_;
  GL(float(L_GRASS),1.) C=cc*vec3(.75,.82,.6); N_=nn;
  if(wf>.001){GL(float(L_FOREST),1.) C=mix(C,cc,wf);N_=mix(N_,nn,wf);}
  if(wd>.001){GL(float(L_DIRT),1.) C=mix(C,cc,wd);N_=mix(N_,nn,wd);}
  if(wr>.001){GL(float(L_GRAVEL),1.) cc=mix(vec3(dot(cc,vec3(.333))),cc,.8)*vec3(.62,.56,.47)*(.6+.6*n1); nn.xy=mix(vec2(.5),nn.xy,.6); C=mix(C,cc,wr);N_=mix(N_,nn,wr);}
  if(wa>.001){GL(float(L_ASPH),1.) cc*=.72+.45*n1; C=mix(C,cc,wa);N_=mix(N_,nn,wa);}
  if(ws>.001){GL(float(L_WALK),1.) C=mix(C,cc*(.8+.3*n1),ws);N_=mix(N_,nn,ws);}
  C*=.72+.5*n1;
  diffuseColor.rgb=C; gNm=N_.xy*2.-1.; gRough=N_.b; gUv=p;
  float hard=max(wa,ws); gShade=wf; float pud=smoothstep(.62,.78,vn(p*.45)*.65+vn(p*1.3)*.35)*hard*smoothstep(.25,.9,uWet);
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
const FNORM=`
#if defined(M_PRIM)||defined(M_LAYER)||defined(M_TERRAIN)
{ vec3 mn=vec3(gNm*NSCALE,sqrt(max(0.,1.-dot(gNm,gNm)))); mat3 tb=tbnOf(-vViewPosition,normal,gUv); normal=normalize(tb*mn); }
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
  float sn=uSnow*outd*smoothstep(.25,.75,wN.y+(vn(vWP.xz*1.7+vWP.y)*.5+vn(vWP.xz*9.)*.2-.35)*(1.6-uSnow));
  #ifdef M_GRASS
  sn=uSnow*smoothstep(.1,.9,vH)*.8; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.21,.15),uSnow*.8);
  #endif
  #ifdef M_LEAF
  sn*=.35+.5*smoothstep(.35,.6,vn(vQ*9.+vWP.xz*6.));
  #endif
  #ifdef M_TERRAIN
  { sn*=1.-.75*smoothstep(.4,.7,(gSpec-.1)/.9)*smoothstep(.3,.7,vn(vWP.xz*.9)); }
  #endif
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.79,.86),sn); gRough=mix(gRough,.72,sn); gMetal*=1.-sn;
}
`;
const FLIGHTS=`
#ifdef VIEWMODEL
{ vec3 dd=reflectedLight.directDiffuse*.03,ds=reflectedLight.directSpecular*.004; reflectedLight.directDiffuse=dd/(1.+5.*max(dd.r,max(dd.g,dd.b))); reflectedLight.directSpecular=ds/(1.+2.5*max(ds.r,max(ds.g,ds.b))); }
#endif
{
  vec3 wp=vWP; mat3 vm=mat3(viewMatrix);
  for(int i=0;i<NL;i++){
    float kind=uL1[i].w; if(kind<-.5||kind>2.5)continue;
    vec3 lv=uL0[i].xyz-wp; float d2=dot(lv,lv),rg=uL0[i].w; if(d2>rg*rg)continue;
    float d=sqrt(d2); vec3 l=lv/d; float at=1./max(d2,.04); float wn=1.-d2*d2/(rg*rg*rg*rg); at*=wn*wn*uLampK;
    if(kind>.5&&kind<1.5){ if(gIn<.25)continue; vec2 cs=uL2[i].xy; vec3 q=-lv; q=vec3(cs.x*q.x-cs.y*q.z,q.y,cs.y*q.x+cs.x*q.z);
      vec3 e=min(q-uL3[i].xyz,uL4[i].xyz-q); at*=smoothstep(-.16,-.06,min(e.x,min(e.y,e.z))); }
    else { at*=(1.-smoothstep(.2,.9,gIn));
      if(kind>1.5)at*=smoothstep(uL2[i].w,uL3[i].w,dot(-l,uL2[i].xyz)); }
    if(at<=.00001)continue;
    directLight.color=uL1[i].rgb*at*(1.-uL4[i].w); directLight.direction=vm*l; directLight.visible=true;
    #if defined(M_GRASS)||defined(M_LEAF)
    reflectedLight.directDiffuse+=uL1[i].rgb*at*diffuseColor.rgb*.13;
    #endif
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
  bool ins=gIn>.25; vec3 gN=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz);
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
    if(sunV>.001){
      #if defined(M_GRASS)||defined(M_LEAF)
      // thin leaves: part of the sun comes out on the far side, yellower and more saturated
      float th=mix(1.,gAO,.6); vec3 thin=diffuseColor.rgb*vec3(1.15,1.2,.55);
      float tl=saturate(-nl*.8+.30)*(.75+1.1*pow(saturate(dot(-geometryViewDir,vm*uSunD)),4.));
      reflectedLight.directDiffuse+=thin*sunIn*sunV*tl*th*.3183*.85;
      #endif
      directLight.color=sunIn*sunV; directLight.direction=vm*uSunD; directLight.visible=true;
      RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); } }
  #endif
  vec3 am,V_=(vec4(geometryViewDir,0.)*viewMatrix).xyz; float fr=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),5.);
  if(ins){
    am=uAmbIn*(1.-.18*wN.y);
    // Daylight through the windows, each treated as a soft panel that lights its own room.
    for(int i=0;i<NW;i++){ float wt=uW1[i].w; if(wt<=0.)continue; vec3 lv=uW0[i].xyz-wp; vec2 cs=vec2(uW2[i].w,uW3[i].w); vec3 q=-lv; q=vec3(cs.x*q.x-cs.y*q.z,q.y,cs.y*q.x+cs.x*q.z);
      vec3 e=min(q-uW2[i].xyz,uW3[i].xyz-q); float in_=smoothstep(-.2,-.08,min(e.x,min(e.y,e.z))); if(in_<=0.)continue;
      float A=uW0[i].w,d2=dot(lv,lv); vec3 l=lv*inversesqrt(d2+1e-4); float cw=saturate(dot(-l,uW1[i].xyz)*.92+.08),ct=saturate(dot(wN,l)*.78+.22);
      vec3 E=uWinC*(A*cw*ct/(3.1416*d2+A)*in_*wt); am+=E;
      // the same light keeps bouncing round the room
      am+=uWinC*(A*in_*wt)*vec3(.0098,.0092,.0082)/(1.+d2*.03);
      vec3 hv=normalize(l+V_); float sp=pow(saturate(dot(wN,hv)),mix(90.,6.,gRough)); reflectedLight.directSpecular+=uWinC*(A/(d2+A)*sp*in_*wt*(1.-gRough)*(.10+fr));
    }
    irradiance+=am*3.14159;
    reflectedLight.indirectSpecular+=am*(1.-gRough)*(1.-gRough)*(.06+fr*.6)*1.5;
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
    #ifndef M_GRASS
    vec3 r_=reflect(-V_,wN); float rr=gRough*gRough; vec3 F=mix(vec3(.04),diffuseColor.rgb,gMetal); F+=(max(vec3(1.-gRough),F)-F)*fr;
    // things round about hide the sky near the horizon
    vec3 sr=skyR(normalize(r_+vec3(0.,gRough*.15,0.)),sqrt(gRough))*mix(.42,1.,smoothstep(.02,.32+rr*.3,r_.y)); 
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
float s9(sampler2DShadow m,vec3 c,float N){ vec2 q=c.xy*N,b=floor(q+.5)-.5,f=q-b; vec2 w0=4.-3.*f,w1=vec2(7.),w2=1.+3.*f; vec2 u0=(3.-2.*f)/w0-2.,u1=(3.+f)/w1,u2=f/w2+2.; b/=N; float r=0.;
  #define T9(U,W,Y,X) r+=(W)*(X)*texture(m,vec3(b+vec2(U,Y)/N,c.z));
  T9(u0.x,w0.x,u0.y,w0.y)T9(u1.x,w1.x,u0.y,w0.y)T9(u2.x,w2.x,u0.y,w0.y)T9(u0.x,w0.x,u1.y,w1.y)T9(u1.x,w1.x,u1.y,w1.y)T9(u2.x,w2.x,u1.y,w1.y)T9(u0.x,w0.x,u2.y,w2.y)T9(u1.x,w1.x,u2.y,w2.y)T9(u2.x,w2.x,u2.y,w2.y) return r/144.; }
float edge(vec3 c){ vec2 a=abs(c.xy-.5); return smoothstep(.5,.43,max(a.x,a.y))*step(c.z,1.); }
float sunSh(vec3 p,vec3 n){ float sl=1.-abs(dot(n,uSunD))*.75; float bz=.0002;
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
float cloudSh(vec3 p){ if(uCsh<=0.)return 1.; vec2 q=(p.xz+uSunD.xz/max(uSunD.y,.12)*1500.)/9000.+uCld.xy; float a=textureLod(uNoiT,q,1.).r-(textureLod(uNoiT,q*3.7+.31,1.).g-.5)*.2; return 1.-uCsh*smoothstep(1.-uCld.z,1.-uCld.z+.2,a); }
vec3 skyR(vec3 d,float r){ vec4 s=textureLod(uSkyT,vec2(atan(d.z,d.x)*.15915494+.5,.5+.5*sign(d.y)*sqrt(abs(d.y))),r*4.5); return mix(s.rgb,uCldR,s.a); }
`;
const TILES=()=>{ // metres per tile, as a constant array lookup
  return 'TILE_M[int(l)]';
};
import {LAYERS} from './texlist.js';
const CH=THREE.ShaderChunk,SV0=CH.shadowmap_pars_vertex.replaceAll('NUM_DIR_LIGHT_SHADOWS > 0','0 > 1'),SV1=CH.shadowmap_vertex.replace('#if NUM_DIR_LIGHT_SHADOWS > 0','#if 0 > 1'),
  SF=CH.shadowmap_pars_fragment.replace('varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];',''),LB=CH.lights_fragment_begin.replace('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )','#if 0 > 1');
const HEAD=`
#define NL ${NL}
#define NW ${NW}
${NL<10?'#define LOWQ':''}
#define L_BROKEN ${LI.broken_wood}
#define L_BRICK ${LI.brick}
#define L_BRUSH ${LI.metal_brushed}
#define L_CORR ${LI.corrugated}
#define L_RMET ${LI.roof_metal}
#define L_PAINT ${LI.metal_painted}
#define L_MOSS ${LI.moss}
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
export function patch(mat,mode,defs={},uni={},ext={}){
  const D=`#define M_${mode.toUpperCase()}\n`+Object.entries({NSCALE:'1.0',INFLAG:'0.0',...defs}).map(([k,v])=>`#define ${k} ${v}`).join('\n')+'\n';
  mat.shadowSide=mat.side===THREE.DoubleSide?THREE.DoubleSide:THREE.FrontSide; // back faces let light through at corners
  mat.customProgramCacheKey=()=>mode+(ext.key||'')+JSON.stringify(defs);
  mat.userData.uni=uni;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U,uni);
    s.vertexShader=s.vertexShader.replace('#include <shadowmap_pars_vertex>',SV0).replace('#include <shadowmap_vertex>',SV1);
    s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>',SF+SHADOW);
    const c2=/layer|leaf|grass/.test(mode);
    s.vertexShader=s.vertexShader
      .replace('#include <common>','#include <common>\n'+D+HEAD+VPARS+(ext.vp||'')+(mode==='grass'?'attribute vec4 color2;':''))
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>'+(mode==='grass'?'\n#include <begin_vertex>\n'+(ext.grass||VGRASS):''))
      .replace(/#include <begin_vertex>(?![\s\S]*#include <begin_vertex>)/,mode==='grass'?'':'#include <begin_vertex>\n'+VMAIN+(ext.vert||''))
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
      .replace('#include <common>','#include <common>\n'+D+HEAD+FPARS.replace('TILES',TILES())+(ext.fp||''))
      .replace('#include <map_fragment>',mode==='plain'?'#include <map_fragment>\n'+FMAP:ext.map||FMAP)
      .replace('#include <roughnessmap_fragment>',mode==='plain'?'#include <roughnessmap_fragment>\ngRough=roughnessFactor;':'float roughnessFactor=gRough;')
      .replace('#include <metalnessmap_fragment>',mode==='plain'?'#include <metalnessmap_fragment>\ngMetal=metalnessFactor;':'float metalnessFactor=gMetal;')
      .replace('#include <normal_fragment_maps>',(mode==='plain'?'#include <normal_fragment_maps>\n':'')+(ext.nrm||'')+FNORM+'roughnessFactor=gRough; metalnessFactor=gMetal;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef M_PRIM\ntotalEmissiveRadiance+=diffuseColor.rgb*gEm*mix(uLampK,1.,.12);\n#endif')
      .replace('#include <lights_fragment_begin>',LB+'\n'+FLIGHTS)
      .replace('#include <aomap_fragment>','reflectedLight.directDiffuse*=mix(1.,gAO,.8);reflectedLight.indirectDiffuse*=gAO;reflectedLight.directSpecular*=gAO;')
      .replace('#include <fog_fragment>',`{
      #ifdef IS_GLASS
      { float a=clamp(.07+.93*pow(1.-abs(dot(normal,normalize(vViewPosition))),5.),0.,1.)*1.6; vec3 sp=reflectedLight.indirectSpecular*1.9+reflectedLight.directSpecular; a=min(1.,max(a,.10)); gl_FragColor=vec4(sp/a+reflectedLight.indirectDiffuse*.02,a); }
      #endif
      vec3 fv=vWP-cameraPosition;float fd=length(fv);float ff=exp(-uFogD*fd*fd/(fd+40.));float fs=pow(max(dot(fv/fd,uSunD),0.),6.);gl_FragColor.rgb=mix(uFogC+uFogS*fs,min(gl_FragColor.rgb,vec3(48.)),ff);}`);
    if(GLX.smooth){s.vertexShader=s.vertexShader.replaceAll('flat varying','varying');s.fragmentShader=s.fragmentShader.replaceAll('flat varying','varying');}
  };
  return mat;
}
