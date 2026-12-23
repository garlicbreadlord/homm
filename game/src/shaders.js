// Shared lighting patch. Every material in the world goes through patch(), so lamps, room lights,
// snow, rain and fog behave the same on a wall, a blade of grass or a car.
import * as THREE from 'three';
import {LI} from './texlist.js';

export const NL=navigator.maxTouchPoints>1&&Math.min(screen.width,screen.height)<900?6:10;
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
  uIndoor:{value:0}
};

const VPARS=`
varying vec3 vWP;
#ifdef M_PRIM
attribute vec3 bev; attribute vec4 aO; attribute vec4 aT; attribute vec4 aI; attribute vec4 aL;
varying vec3 vOP; varying vec3 vON; varying vec3 vOS; varying vec2 vQ;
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
  float yl=gh(cell+31.); vCol=mix(vec3(.15,.25,.055),vec3(.27,.30,.09),yl*yl)*(.75+.5*r2)*mix(.22,1.15,vH);
#endif
`;
const FPARS=`
varying vec3 vWP;
uniform highp sampler2DArray tC; uniform highp sampler2DArray tN;
uniform vec4 uL0[NL]; uniform vec4 uL1[NL]; uniform vec4 uL2[NL]; uniform vec4 uL3[NL]; uniform vec4 uL4[NL];
uniform vec3 uFogC; uniform float uFogD; uniform float uSnow; uniform float uWet; uniform vec3 uAmb; uniform vec3 uAmbIn; uniform float uIndoor;
uniform vec3 uFlashP;
#ifdef M_PRIM
varying vec3 vOP; varying vec3 vON; varying vec3 vOS; varying vec2 vQ;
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
float gIn=0.; float gRough=.8; float gMetal=0.; vec2 gNm=vec2(0.); vec2 gUv=vec2(0.); float gEm=0.; float gAO=1.;
float mTile(float l){return TILES;}
mat3 tbnOf(vec3 p,vec3 N,vec2 uv){vec3 q0=dFdx(p),q1=dFdy(p);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,N),b=cross(N,q0);vec3 T=a*s0.x+b*s1.x,B=a*s0.y+b*s1.y;float d=max(dot(T,T),dot(B,B));float s=d==0.?0.:inversesqrt(d);return mat3(T*s,B*s,N);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+vec2(1,1),vec2(127.1,311.7))))*43758.5453);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
`;
// Runs in place of map_fragment: sets diffuseColor, gRough, gNm, gUv, gIn.
const FMAP=`
#ifdef M_PRIM
{
  vec3 an=abs(vON); vec4 tnt=vec4(fT.rgb,fL.x); gIn=fL.y; gEm=fT.w;
  bool back=vON.z<-.5&&fI.w>=0.;
  if(back){tnt=vec4(fI.rgb,fI.w);gIn=1.;}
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
  float hard=max(wa,ws); float pud=smoothstep(.62,.78,vn(p*.45)*.65+vn(p*1.3)*.35)*hard*smoothstep(.25,.9,uWet);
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
  { vec4 B=texture2D(tSpB,vSt); sn*=1.-.75*smoothstep(.4,.7,B.r)*smoothstep(.3,.7,vn(vWP.xz*.9)); }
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
    float d=sqrt(d2); vec3 l=lv/d; float at=1./max(d2,.04); float wn=1.-d2*d2/(rg*rg*rg*rg); at*=wn*wn;
    if(kind>.5&&kind<1.5){ if(gIn<.25)continue; vec2 cs=uL2[i].xy; vec3 q=-lv; q=vec3(cs.x*q.x-cs.y*q.z,q.y,cs.y*q.x+cs.x*q.z);
      vec3 e=min(q-uL3[i].xyz,uL4[i].xyz-q); at*=smoothstep(-.16,-.06,min(e.x,min(e.y,e.z))); }
    else { at*=1.-smoothstep(.2,.9,gIn);
      if(kind>1.5)at*=smoothstep(uL2[i].w,uL3[i].w,dot(-l,uL2[i].xyz)); }
    if(at<=.00001)continue;
    directLight.color=uL1[i].rgb*at*(1.-uL4[i].w); directLight.direction=vm*l; directLight.visible=true;
    #if defined(M_GRASS)||defined(M_LEAF)
    reflectedLight.directDiffuse+=uL1[i].rgb*at*diffuseColor.rgb*.13;
    #endif
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
  float outd=1.-step(.25,gIn);
  vec3 am=mix(uAmbIn,uAmb*(.55+.45*wN.y),outd);
  irradiance+=am*3.14159;
  // Soft sky reflection so wet roads, glass and paint are never dead black.
  float fr=pow(1.-saturate(dot(geometryNormal,geometryViewDir)),5.);
  reflectedLight.indirectSpecular+=am*(1.-gRough)*(1.-gRough)*(.08+fr)*2.;
}
#if defined(M_GRASS)||defined(M_LEAF)
{ // Light passing through leaves when the lamp or flashlight is behind them.
  reflectedLight.directDiffuse*=1.12; reflectedLight.directSpecular*=.45; }
#endif
`;
const TILES=()=>{ // metres per tile, as a constant array lookup
  return 'TILE_M[int(l)]';
};
import {LAYERS} from './texlist.js';
const HEAD=`
#define NL ${NL}
#define L_BROKEN ${LI.broken_wood}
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
  mat.customProgramCacheKey=()=>mode+(ext.key||'')+JSON.stringify(defs);
  mat.userData.uni=uni;
  mat.onBeforeCompile=s=>{
    Object.assign(s.uniforms,U,uni);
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
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n#ifdef M_PRIM\ntotalEmissiveRadiance+=diffuseColor.rgb*gEm;\n#endif')
      .replace('#include <lights_fragment_begin>','#include <lights_fragment_begin>\n'+FLIGHTS)
      .replace('#include <aomap_fragment>','reflectedLight.directDiffuse*=mix(1.,gAO,.8);reflectedLight.indirectDiffuse*=gAO;reflectedLight.directSpecular*=gAO;')
      .replace('#include <fog_fragment>',`{float fd=length(vWP-cameraPosition);float ff=exp(-uFogD*fd);gl_FragColor.rgb=mix(uFogC,gl_FragColor.rgb,ff);}`);
  };
  return mat;
}
