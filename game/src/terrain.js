// The ground: height mesh, roads and paths with smooth edges, lane paint, and grass that follows the camera.
//
// Roads, drives, paths and lawns are drawn once as strips into "distance maps": every texel holds the signed distance in
// metres to the nearest edge, so an edge stays a clean curve however close you stand. One map covers the whole town, a
// second one (16 cm a texel) follows the camera. Where roads meet, their distances are blended, which rounds the corners.
import {SPEC} from './maps/index.js';
import * as THREE from 'three';
import {patch} from './shaders.js';
import {LI} from './texlist.js';
import {GroundMesh,tiles} from './groundmesh.js';
import {handOver} from './blob.js';

// Blend sharpness, reach outside and reach inside in metres: roads round their corners widely, slabs meet square.
// The road pair is repeated in town.js (RK, RF), so that kerbs follow the painted edge.
const KV=[.42,8,8,2.5],FV=[10,1.25,1.25,3.5],MV=[4,1.15,1.15,3.4],gv=a=>`vec4(${a.map(v=>v.toFixed(5)).join(',')})`;
export const LIFT=.1,LIFTW=1.05;            // height of a kerb, and how far behind it the ground is raised to meet it
const NEAR=160;                            // side of the close-up map in metres

// Colours shared by the ground and the blades, so grass has no visible ring where it ends.
const GREEN=`
float gvh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float gvn(vec2 p){vec2 i=floor(p),f=p-i;return textureLod(tVn,(i+f*f*(3.-2.*f)+vec2(37.5,91.5))*0.00390625,0.).r;} // read from a small picture of random numbers, not worked out
float fleck(vec2 w,float c){ float f=gvn(w*2.3+11.)*.55+gvn(w*5.3)*.45; return smoothstep(.60,.76,f)*mix(.0,.62,smoothstep(.1,.5,c))*(1.-.35*smoothstep(.6,.9,c)); }
vec3 lawnMix(vec2 p){ float w=gvn(p*.9+5.)*.15+gvn(p*3.3+41.)*.09; return vec3(smoothstep(.56,.66,gvn(p*.47+131.)*.78+w),smoothstep(.60,.76,gvn(p*.21+171.)*.78+w),smoothstep(.52,.72,gvn(p*.26+211.)*.78+w)); }
vec3 grassCol(vec2 p,float mown,float wheat){
  float a=gvn(p*.017+3.),b=gvn(p*.09+7.),c=gvn(p*.55+13.);
  vec3 lawn=mix(vec3(.088,.150,.030),vec3(.150,.205,.050),b*.55+c*.45); lawn=mix(lawn,vec3(.215,.205,.082),smoothstep(.62,.95,a*.5+c*.5)*.55);
  float st=sin(dot(p,vec2(.955,.296))*5.7); lawn*=1.+.05*clamp(st*3.,-1.,1.); float cv=gvn(p*.31+51.)*.65+gvn(p*2.3+17.)*.35; lawn=mix(lawn,vec3(.070,.140,.040),smoothstep(.55,.78,cv)*.6); lawn*=.74+.52*gvn(p*3.1+5.); float un=gvn(p*.12+91.)*.6+gvn(p*.43+23.)*.4; lawn=mix(lawn,vec3(.200,.170,.080),smoothstep(.58,.80,un)*.55); lawn=mix(lawn,lawn*vec3(.62,.80,.70),smoothstep(.45,.25,un)*.6);
  vec3 lm=lawnMix(p); lawn=mix(lawn,vec3(.066,.136,.034)*(.8+.4*c),lm.x*.6); lawn=mix(lawn,vec3(.255,.218,.105)*(.75+.5*c),lm.y*.72); lawn=mix(lawn,lawn*vec3(.86,1.02,.80),lm.z*.8);
  float d=gvn(p*1.7+29.); vec3 wild=mix(vec3(.070,.118,.026),vec3(.135,.165,.045),d*.6+b*.4); wild=mix(wild,vec3(.235,.200,.095),smoothstep(.45,.9,a*.4+b*.25+c*.35)*.6);
  return mix(mix(wild,lawn,mown),vec3(.46,.34,.135)*(.85+.3*c),wheat);
}`;
const HARD=`
uniform sampler2D tHardW; uniform sampler2D tHardN; uniform sampler2D tZone; uniform vec4 uNear;
// signed distances: roads, other asphalt, concrete, bare ground (positive inside)
vec4 hardAt(vec2 p,vec2 st){ vec4 w=(texture2D(tHardW,st)-.5)*8.; vec2 q=(p-uNear.xy)/uNear.z; float k=smoothstep(.49,.46,max(abs(q.x),abs(q.y)))*uNear.w; if(k>0.)w=mix(w,(texture2D(tHardN,q+.5)-.5)*8.,k); return w; }
`;
// distance to the nearest edge of an irregular net, and a random number that stays the same along that edge
const CRK=`vec2 crk(vec2 p){ vec2 n=floor(p),f=fract(p),mr=vec2(0.),mg=vec2(0.); float md=8.,id=0.; for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){ vec2 g=vec2(i,j),r=g+vec2(gvh(n+g),gvh(n+g+47.))-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;} }
  float a=gvh(n+mg+11.); md=8.; for(int j=-2;j<3;j++)for(int i=-2;i<3;i++){ vec2 g=mg+vec2(i,j),r=g+vec2(gvh(n+g),gvh(n+g+47.))-f; if(dot(r-mr,r-mr)>.0001){ float d=dot(.5*(mr+r),normalize(r-mr)); if(d<md){md=d;id=gvh(n+g+11.);} } } return vec2(md,fract((a+id)*3.7)); }`;
const TMAP=`
{
  vec2 p=vWP.xz,gx=dFdx(p),gy=dFdy(p); float dist=length(vWP-cameraPosition),px=max(length(gx),length(gy));
  vec4 A=texture2D(tSpA,vSt),Z=texture2D(tZone,vSt),H=hardAt(p,vSt); float can_=texture2D(tCan,vSt).r,canS_=texture2D(tCan,vSt+uCanO).r;
  // Deep snow away from anything paved hides the ground: only its small bumps and the shade on it are worked out
  if(uSnow>.99&&max(max(H.r,H.g),H.b)<-1.&&abs(normalize(cross(dFdx(vWP),dFdy(vWP))).y)>.8){
    float md_=smoothstep(-.25,.25,(Z.r-.5)*8.),m_=mTile(float(L_GRASS))*(md_>.5?.42:1.); vec4 nn=textureGrad(tN,vec3(p/m_,float(L_GRASS)),gx/m_,gy/m_);
    gNm=(nn.xy*2.-1.)*(md_>.5?.45:.8); diffuseColor.rgb=vec3(.62,.66,.72); gRough=nn.b; gUv=p; gSpec=.10;
    gAO*=mix(1.,.42,smoothstep(.15,.8,canS_)*smoothstep(uCanD.x,uCanD.y,dist)); gShade=max(smoothstep(.42,.86,max(A.b,Z.a))*(1.-md_)*.6,smoothstep(.1,.85,can_));
    if(canS_>.1){ vec2 w=p+vec2(sin(uTime*.7+p.y*.4),cos(uTime*.6+p.x*.5))*.05; gFleck=fleck(w,canS_)*smoothstep(70.,25.,dist); }
  }else{
  float n0=vn(p*.043+9.),n1=vn(p*.21),n2=vn(p*1.9),n3=vn(p*7.),nz=n2*.5+n3*.5-.5;
  // two samples at different scale and turn, swapped by a soft noise, so no layer shows its tiling
  float ab=smoothstep(.35,.65,vn(p*.33+20.)); mat2 rt=mat2(.829,.559,-.559,.829);
  float ts_=1.;
  bool lean_=uFast>.5; // slower cards take one sample
  #define SMP(l,cc,nn) if(lean_){ float m_=mTile(l)*ts_; vec3 ua_=vec3(p/m_,l); cc=textureGrad(tC,ua_,gx/m_,gy/m_).rgb; nn=textureGrad(tN,ua_,gx/m_,gy/m_); } else { float m_=mTile(l)*ts_; vec3 ua_=vec3(p/m_,l),ub_=vec3(rt*p/(m_*1.37)+.37,l); vec4 sa_=textureGrad(tC,ua_,gx/m_,gy/m_),sb_=textureGrad(tC,ub_,rt*gx/(m_*1.37),rt*gy/(m_*1.37)); cc=mix(sa_.rgb,sb_.rgb,ab); vec4 na_=textureGrad(tN,ua_,gx/m_,gy/m_),nb_=textureGrad(tN,ub_,rt*gx/(m_*1.37),rt*gy/(m_*1.37)); nb_.xy=(nb_.xy-.5)*rt+.5; nn=mix(na_,nb_,ab); }
  // what is paved, first of all: under asphalt or a slab nothing else has to be worked out, which is most of the picture in a city
  float aa=max(px*.7,.012),kerb=step(.5,Z.b),rd=max(H.r,H.g),ws=smoothstep(-aa,aa,H.b+nz*.03)*step(H.r,.02),wa=smoothstep(-aa,aa,rd+nz*mix(.16,.02,kerb)*step(H.g,H.r+.01)+nz*.05);
  float sho=(1.-kerb)*smoothstep(-.75,-.1,H.r+nz*.7);
  vec3 C=vec3(0.),cc; vec4 N_=vec4(.5,.5,.85,1.),nn; const vec3 LW=vec3(.2126,.7152,.0722);
  float mown=smoothstep(-.25,.25,(Z.r-.5)*8.+nz*.5),wheat=smoothstep(-.3,.3,(Z.g-.5)*8.+nz);
  float wf=smoothstep(.42,.86,max(A.b,Z.a)+nz*.6)*(1.-mown),wd=smoothstep(.35,.8,A.r+nz*.7);
  if(max(wa,ws)<.999){
  ts_=mown>.5?.42:1.; SMP(float(L_GRASS),cc,nn) ts_=1.; vec3 gc=grassCol(p,mown,wheat); float gl=dot(cc,LW)/.062;
  C=gc*mix(mix(.62,.50,mown),1.,smoothstep(10.,44.,dist))*mix(1.,clamp(.45+.55*gl,.25,2.2),.8); N_=nn; N_.xy=mix(vec2(.5),N_.xy,mown>.5?.45:.8);
  { float bz=lawnMix(p).y*mown*smoothstep(.46,.70,vn(p*1.6+33.)*.6+n3*.4),bc=smoothstep(.45,.95,can_)*mown*smoothstep(.35,.75,n1*.5+n2*.5)*.8,bb=max(bz*.85,bc); if(bb>.02){ SMP(float(L_DIRT),cc,nn) C=mix(C,cc*vec3(1.35,1.2,1.0),bb); N_=mix(N_,nn,bb); } }
  if(wf>.001){ SMP(float(L_FOREST),cc,nn) cc=mix(cc*1.7,gc*.8,smoothstep(.45,.8,vn(p*.27+50.)*.7+n2*.3)*.5); C=mix(C,cc,wf); N_=mix(N_,nn,wf); }
  if(wd>.001){ SMP(float(L_DIRT),cc,nn) C=mix(C,cc*1.5,wd); N_=mix(N_,nn,wd); }
  // shores: pale sand at the clear lagoon, mud and leaves at the dark one, pebbles under the fall; wet and dark just above the water
  if(wd>.001)for(int i=0;i<4;i++){ vec4 q=uLag[i]; vec2 g=p-q.xy; float R=abs(q.z); if(dot(g,g)>R*R)continue; float h=vWP.y-q.w+nz*.07,below=smoothstep(.02,-.10,h),k=wd*smoothstep(3.2,1.4,h); vec4 m3; vec3 sd;
    if(i==0){ SMP(float(L_DIRT),cc,nn) float gr_=vn(p*46.)*.5+vn(p*93.)*.5,rp=sin((p.x*.8+p.y*.5+vn(p*.9)*1.6)*9.)*.5+.5; sd=vec3(.46,.385,.270)*(.80+.22*n1+.20*(gr_-.5)*smoothstep(.012,.003,px)+.10*n3); sd*=mix(1.,.86+.22*rp,below*(1.-smoothstep(.02,.08,px))); sd=mix(sd,cc*1.6,.10+.25*smoothstep(.55,.8,n2)*(1.-below)); m3=mix(nn,vec4(.5,.5,.86,1.),.72); C=mix(C,sd,smoothstep(.25,.75,k)); N_=mix(N_,m3,k); }
    else if(i==1){ sd=mix(vec3(.060,.046,.030),vec3(.095,.070,.038),n2)*(.7+.6*n3); C=mix(C,sd,k*.8); }
    else if(i==2){ SMP(float(L_GRAVEL),cc,nn) cc=mix(cc,vec3(dot(cc,LW)),.45)*mix(vec3(1.),vec3(.62,.82,.42),smoothstep(.40,.68,vn(p*.8+14.)*.7+n3*.3)); k*=smoothstep(1.0,.35,h); C=mix(C,cc*1.15,k*.9); N_=mix(N_,nn,k); }
    float wet_=smoothstep(.34,.05,h)*k; C*=1.-.42*wet_; N_.b=mix(N_.b,.30,wet_*(1.-below)); }
  // the desert: warm sand with wind ripples, finer and paler on the backs of the dunes, gravel in the hollows
  { vec2 g=p-uDes.xy; float R=uDes.z*1.35; if(R>0.&&dot(g,g)<R*R){ float k=smoothstep(.3,.72,wd+nz*.15); if(k>.001){ SMP(float(L_DIRT),cc,nn) float gr_=vn(p*46.)*.5+vn(p*93.)*.5,far=smoothstep(.015,.09,px),ph=(p.x*.94+p.y*.34+vn(p*.55)*1.5+vn(p*.13)*3.)*33.,rs=.35+.65*smoothstep(.3,.7,vn(p*.09+70.)),rp=sin(ph)*.5+.5;
    vec3 sd=mix(vec3(.400,.255,.128),vec3(.490,.335,.185),n1*.6+vn(p*.05+5.)*.4)*(.90+.12*n2+.22*(gr_-.5)*smoothstep(.012,.003,px)); sd*=mix(1.,.88+.18*rp,rs*(1.-far)); float peb=smoothstep(.66,.80,vn(p*.16+90.)*.7+n2*.3); sd=mix(sd,cc*vec3(2.4,1.8,1.25),peb*.55); C=mix(C,sd,k);
    vec2 sl=vec2(.94,.34)*cos(ph)*.17*rs*(1.-far); N_=mix(N_,mix(vec4(.5+sl,.90,1.),nn,peb*.5),k); } } }
  // bare earth, mulch and gravel; also the dusty strip where asphalt has no kerb
  float wb=smoothstep(-.06-aa,.06+aa,H.a+nz*.22); float gr=max(smoothstep(.3,.6,A.g+nz*.4)*(1.-mown),sho);
  if(max(wb,gr)>.001){ vec3 c2; vec4 m2; SMP(float(L_GRAVEL),cc,nn) cc=mix(vec3(dot(cc,LW)),cc,.7)*vec3(1.06,.97,.82)*(.62+.6*n1); SMP(float(L_DIRT),c2,m2) c2*=vec3(1.05,.92,.8);
    float gv=max(smoothstep(.3,.6,A.g+.02),sho); cc=mix(c2,cc,gv); nn=mix(m2,nn,gv); float w=max(wb,gr*.92); C=mix(C,cc,w); N_=mix(N_,nn,w); }
  // concrete: slab joints come from the texture, each area a slightly different grey
  }
  float lip=smoothstep(.10,.0,abs(H.b+.03))*step(H.r,-.05)*(1.-smoothstep(12.,30.,dist)); C*=1.-.45*lip; // soil line along the slab
  if(ws>.001&&wa<.999){ SMP(float(L_CONC),cc,nn) cc=mix(vec3(dot(cc,LW)),cc,.6); cc=cc/max(dot(cc,LW),.02)*mix(.30,dot(cc,LW),.7)*vec3(1.05,1.01,.94)*(.52+.16*n1)*(.90+.2*n2); cc*=1.-.35*smoothstep(.16,.0,H.b)*n2; cc*=1.-.30*smoothstep(.48,.78,vn(p*.8+61.)*.7+n3*.3); cc*=mix(1.,.80,smoothstep(.45,.7,vn(p*.31+160.)*.65+n2*.35)); cc=mix(cc,vec3(.120,.098,.062)*(.6+.8*n3),smoothstep(.30,.0,H.b+n2*.10)*(.35+.4*n2)); cc=mix(cc,vec3(.060,.085,.028)*(.7+.6*n3),smoothstep(.17,.02,H.b)*smoothstep(.46,.70,vn(p*.63+210.)*.7+n3*.3)*.85); C=mix(C,cc,ws); N_=mix(N_,nn,ws); }
  //COBBLE
  // asphalt: sun-bleached, darker where it was patched, polished along the wheel tracks, dusty at the edge
  if(wa>.001){ SMP(float(L_ASPH),cc,nn) float l=dot(cc,LW)/.036; float old=smoothstep(.25,.8,n0*.7+vn(p*.12+33.)*.3);
    cc=mix(vec3(.062,.063,.066),vec3(.118,.115,.109),old)*clamp(.55+.45*l,.45,1.4); cc*=.9+.2*n1;
    float trk=exp(-pow((H.r-1.05)/.33,2.))+exp(-pow((H.r-2.75)/.4,2.)); cc*=1.-.17*trk*step(.4,H.r);
    // worn lanes: rubber and drips darken where the wheels run, more on the wide roads; a tarred joint wanders along the lane
    float lan=(exp(-pow((H.r-3.12)/.42,2.))+smoothstep(3.72,3.96,H.r)*.8)*kerb; if(lan>.002)cc*=1.-.30*lan*(.55+.6*vn(p*vec2(.21,.21)+31.));
    if(kerb>.5&&abs(H.r-3.66)<.12+px*.5){ float jx=H.r-3.66-(vn(p*.45+7.)-.5)*.10-(n3-.5)*.02,jw=.018+.012*n2,q2=max(px,.004),jl=clamp((jw-abs(jx))/q2+.5,0.,1.)*min(1.,2.*jw/q2)*kerb*smoothstep(.36,.46,vn(p*.10+66.)); cc=mix(cc,vec3(.026,.026,.028),jl*.85); }
    if(H.r>1.3&&H.r<2.7){ float oil=smoothstep(.55,.85,vn(p*vec2(.9,.9)+70.)*.6+n2*.4)*smoothstep(1.3,1.9,H.r)*(1.-smoothstep(2.1,2.7,H.r)); cc*=1.-.28*oil; }
    // weather cracks: a net of thin broken lines in worn stretches, some of them sealed with tar
    if(dist<(lean_?14.:55.)){ float wk=smoothstep(.50,.72,vn(p*.055+80.)*.75+n1*.25),fa=1.-smoothstep(lean_?8.:28.,lean_?14.:55.,dist); if(wk>.01){ vec2 cp=p*.42+vec2(vn(p*1.3),vn(p*1.3+40.))*.30+vec2(n3,vn(p*7.+9.))*.05; vec2 ce=crk(cp); float w_=(.0016+.0032*n2)*step(.32,ce.y+n2*.25),q_=px*.42;
      float ln=clamp((w_-ce.x)/max(q_,.0006)+.5,0.,1.)*min(1.,2.4*w_/max(q_,.0006)); float tar=step(.80,ce.y); cc=mix(cc,cc*.30,ln*wk*fa*(1.-tar)); float tl=clamp((.011+.006*n3-ce.x)/max(q_,.0012)+.5,0.,1.)*min(1.,.035/max(q_,.0012)); cc=mix(cc,vec3(.030,.030,.032),tl*tar*wk*fa*.8); } }
    float dst=vn(p*.38+17.)*.6+vn(p*1.7+3.)*.4; cc*=mix(1.,.70,smoothstep(.55,.75,vn(p*.27+140.)*.7+n2*.3)); cc=mix(cc,vec3(.150,.137,.115)*(.75+.5*n3),smoothstep(.46,.84,dst)*.24*(1.-.5*trk)); float edge=smoothstep(.95,.0,rd)*(.45+.75*n2); cc=mix(cc,vec3(.150,.118,.075)*(.55+.75*n3),clamp(edge,0.,1.)*.72);
    if(rd<.34){ float mos=smoothstep(.34,.02,rd)*smoothstep(.50,.72,vn(p*.7+200.)*.7+n3*.3); cc=mix(cc,vec3(.070,.090,.030)*(.7+.6*n3),mos*.75); }
    C=mix(C,cc,wa); N_=mix(N_,nn,wa); gRough=mix(N_.b,.8,.3); }
  // kerb stone: a pale band just outside the road edge, its face darker, with a grey gutter inside
  float kn=0.; { float kz=kerb*step(H.g,-.18)*step(H.b,.0+step(H.r,-.02)); float top=smoothstep(-.155-aa,-.155+aa,H.r)*smoothstep(-.03+aa,-.03-aa,H.r),face=smoothstep(-.03-aa,-.03+aa,H.r)*smoothstep(.01+aa,.01-aa,H.r),gut=smoothstep(.42,.36,H.r)*smoothstep(.0,.02,H.r);
    float jn=1.; kz=kerb*step(H.g,-.15); vec3 st=vec3(.30,.29,.268)*(.82+.3*n2)*(.9+.2*n1);
    C=mix(C,st*.70,gut*kz*.9); C*=1.-.45*kz*smoothstep(.012+aa,.0,abs(H.r-.40))*step(px,.05); C=mix(C,st*.42,face*kz); C=mix(C,st,top*kz); kn=face*kz; float bl=(top+face)*kz; N_=mix(N_,vec4(.5,.5,.85,1.),bl); }
  // silt and soot settle in the gutter and against the kerb
  if(kerb>.5&&H.r>-.03&&H.r<.8)C=mix(C,vec3(.052,.043,.031)*(.6+.8*n3),kerb*smoothstep(.52,.03,H.r+(n2-.5)*.34)*step(-.02,H.r)*(.42+.45*vn(p*.8+15.)));
  float hard=max(wa,ws);
  // far away the shadows of the trees are painted on, because the sun's shadow maps stop earlier
  gAO*=mix(1.,.42,smoothstep(.15,.8,canS_)*smoothstep(uCanD.x,uCanD.y,dist)); gShade=max(wf*.6,0.);
  // small round spots of sun that find their way through the leaves; the shadow map is too coarse to show them
  float cs_=canS_; if(cs_>.1){ vec2 w=p+vec2(sin(uTime*.7+p.y*.4),cos(uTime*.6+p.x*.5))*.05; gFleck=fleck(w,cs_)*smoothstep(70.,25.,dist); }
  diffuseColor.rgb=C; gNm=N_.xy*2.-1.; gRough=N_.b; gUv=p; gSpec=mix(.10,1.,hard);
  gShade=max(gShade,smoothstep(.1,.85,can_)); // crowns overhead take away part of the sky
  if(kerb<.5||H.r>-.04&&H.r<.76){ float cn_=can_,lm_=smoothstep(.46,.72,vn(p*.31+90.)*.7+n3*.32)*max(kerb*smoothstep(.75,.10,abs(H.r-.10))*step(-.03,H.r),(1.-kerb)*smoothstep(1.5+n2,.0,H.r)*step(-.6,H.r)*(.35+.65*smoothstep(.1,.5,cn_)))*max(wa,sho); lm_=max(lm_,wa*(1.-kerb)*smoothstep(.12,.5,cn_)*smoothstep(.42,.62,vn(p*.22+61.)*.55+vn(p*1.1+9.)*.3+n3*.2)*.9); lm_=max(lm_,wa*(1.-kerb)*(.30+.30*n2)*(.12+.88*smoothstep(1.9+n2,.25,H.r))); diffuseColor.rgb=C=mix(C,vec3(.088,.058,.028)*(.45+1.1*vn(p*31.)),lm_*.80); gSpec*=1.-lm_*.8; }
  // fallen leaves and grit, thickest in the gutter and along the foot of a kerb
  if(dist<(lean_?16.:26.)){ float near_=max(smoothstep(1.5,.05,abs(H.r-.12))*step(-.5,H.r),smoothstep(.6,.0,abs(H.b))*.7),cn_=can_; near_=max(near_,(1.-kerb)*smoothstep(1.7,.1,abs(H.r-.1))*.9); near_=max(near_,max(.12*hard,.85*smoothstep(.12,.6,cn_)));
    #if NUM_SPOT_LIGHTS>0
    near_=max(near_,.55*uRealm.x);
    #endif
    float dr=smoothstep(.24,.62,vn(p*.31+90.)*.7+n2*.3)*near_; if(dr>.02)for(int k=0;k<2;k++){ vec2 u=(k==0?p:rt*p+7.3)/.115,id=floor(u); float a=gvh(id+3.),b=gvh(id+19.),c=gvh(id+41.); if(a>dr*.95+.05*near_)continue;
      float t=b*6.283; vec2 q=fract(u)-.5-(vec2(b,c)-.5)*.35; q=mat2(cos(t),sin(t),-sin(t),cos(t))*q*mix(1.15,2.,c); float d=length(q*vec2(1.,1.7+1.2*abs(q.x)))*1.-.36+.05*sin(atan(q.y,q.x)*5.),w_=max(px/.115,.03),m=smoothstep(w_,-w_,d)*smoothstep(lean_?16.:26.,lean_?9.:14.,dist);
      vec3 lc=c<.4?vec3(.21,.125,.035):c<.7?vec3(.13,.075,.030):c<.9?vec3(.235,.17,.045):vec3(.10,.125,.030); C=mix(C,lc*(.75+.5*b)*(1.-.35*smoothstep(.04,.0,abs(q.y))),m*.92); N_=mix(N_,vec4(.5,.5,.8,1.),m); diffuseColor.rgb=C; gRough=N_.b; gNm*=1.-m; }
    // now and then a scrap of paper that the wind has left at the kerb in town: a receipt, a page, a flattened cup
    if(!lean_&&kerb>.5&&H.r>-.5&&H.r<1.2){ vec2 u=p/.95,id=floor(u); float a=gvh(id+71.),b=gvh(id+83.),c=gvh(id+97.); if(a<.24*smoothstep(1.1,.1,abs(H.r-.18))){ float t=b*6.283; vec2 q=(fract(u)-.5-(vec2(b,c)-.5)*.6)*.95; q=mat2(cos(t),sin(t),-sin(t),cos(t))*q; q+=(vn(p*9.)-.5)*.025;
      vec2 hs=c<.35?vec2(.030,.075):c<.75?vec2(.075,.105):vec2(.045,.055); vec2 e2=hs-abs(q); float e=min(e2.x,e2.y),w_=max(px,.002),m=smoothstep(-w_,w_,e)*smoothstep(26.,16.,dist); C*=1.-.45*smoothstep(-.022,.0,e)*(1.-m);
      vec3 pc=(c<.35?vec3(.50,.49,.45):c<.75?vec3(.40,.375,.31):vec3(.36,.25,.14))*(.62+.5*vn(q*34.+b*9.)); pc*=1.-.40*step(.35,c)*step(c,.75)*step(.5,fract(q.y*70.))*step(.3,vn(q*vec2(60.,190.)))*step(.012,e)*smoothstep(.010,.004,px); C=mix(C,pc,m); diffuseColor.rgb=C; gNm*=1.-m; } } }
  float pw_=smoothstep(.25,.9,uWet),pn_=pw_>0.?vn(p*.45)*.65+vn(p*1.3)*.35:0.; float pud=max(smoothstep(.50,.68,pn_+.05*smoothstep(.5,.0,abs(H.r-2.9))*kerb),smoothstep(.95,.15,H.r)*step(.0,H.r)*kerb*smoothstep(.36,.52,pn_))*hard*pw_;
  gWetA=hard*pw_*(.50+.50*pud);
  gNm*=mix(1.,mix(.34,1.,smoothstep(.08,.55,uSunD.y)),hard); // grain of the paving would look like cobbles in a low sun
  gRough=mix(gRough,.06,pud); gNm*=(1.-.72*pw_*hard)*(1.-pud*.92); diffuseColor.rgb*=(1.-pud*.55)*(1.-.34*pw_*hard);
  if(kn>.01){ vec2 g=vec2(dFdx(H.r),dFdy(H.r)); gNm*=1.-kn; }
}}
`;
const VGR=`
  vec2 cell=uGrid.xy+aCell; vec2 j=vec2(gvh(cell),gvh(cell+17.3))-.5; vec2 gp=(cell+.5+j*.95)*uGrid.z;
  vec2 tuv=gp/uSize+.5; float dens=texture2D(tSpA,tuv).a; float r1=gvh(cell+5.1),r2=gvh(cell+9.7);
  float dc=distance(gp,cameraPosition.xz); vec4 HD=hardAt(gp,tuv),ZN=texture2D(tZone,tuv);
  float mown=smoothstep(-.3,.3,(ZN.r-.5)*8.),wheat=smoothstep(-.3,.3,(ZN.g-.5)*8.);
  float edge=-max(max(HD.r,HD.g),max(HD.b,HD.a)); dens=max(max(dens,.62*step(.12,dens)),max(mown,wheat))*(1.-.75*ZN.a*(1.-mown));
  dens*=1.-smoothstep(.88,.97,texture2D(tSpA,tuv).r)*(1.-wheat); // none on the bed of a lake or creek
  float fade=smoothstep(uFade.x,uFade.x*.72,dc)*(uFade.y>0.?smoothstep(uFade.y*.8,uFade.y*1.02,dc):1.);
  float cl=gvn(gp*.7+3.),cl2=gvn(gp*.13+8.);
  float tus=smoothstep(.35,.8,gvn(gp*1.15+77.)); float wild=(.16+.30*cl*cl2+.12*r2+.34*tus*(.4+.6*cl2))*mix(.45,1.,smoothstep(.2,2.2,edge)); float hgt=mix(mix(wild,mix(.078,.125,cl)+.045*step(.90,r2)*r1+.05*smoothstep(.12,.0,edge),mown),.80+.12*r2,wheat);
  float crp=smoothstep(.40,.66,gvn(gp*.55+31.)*.7+gvn(gp*2.1)*.3); hgt=mix(hgt,hgt*(1.+1.1*smoothstep(.55,.8,gvn(gp*.23+44.))*mown)+.17*mown*crp*(.5+r2)*smoothstep(.40,-.05,edge),1.-wheat); float kj=step(.5,ZN.b)*smoothstep(.13,.05,abs(HD.r-.06))*smoothstep(.42,.58,gvn(gp*.8+13.)*.65+gvn(gp*3.1)*.35); hgt=mix(hgt,.07+.20*r2*r2+.05*cl,kj); float gs=step(r1,max(dens*1.2,.75*crp*step(edge,.1)*step(-.16,edge))*(1.-uSnow*.72))*fade*smoothstep(-.02-.12*crp,.10-.12*crp,edge); gs=max(gs,kj*step(r1,.85*(1.-uSnow*.8))*fade*step(dc,uFade.x*.7));
  vec3 lm=lawnMix(gp)*mown*(1.-wheat); float cn_=texture2D(tCan,tuv).r; hgt*=1.+lm.z*(.9+1.3*step(.72,r2)*r1)-.35*max(lm.x,lm.y); gs*=step(fract(r1*7.13+r2),1.-.62*lm.y*smoothstep(.35,.6,cl)-.45*mown*smoothstep(.35,.9,cn_));
  float a=r1*18.85; mat2 rm=mat2(cos(a),sin(a),-sin(a),cos(a)); transformed.xz=rm*transformed.xz; objectNormal.xz=rm*objectNormal.xz;
  vH=uv.y; float h2=color2.g; vec3 q0=transformed;
  // the tuft is modelled 1 m tall and spreads over one cell; blades keep their width however short they are
  float wl=(1.-mown)*(1.-wheat); vec2 root=rm*aRoot; vec2 off=q0.xz-root; root*=1.-.38*wl*tus; float wd=uGrid.w*(1.+.95*wl)*(1.+dc*uWid);
  vec3 b=vec3(aBend.x,0.,aBend.y); b.xz=rm*b.xz; vec2 sd=off-b.xz;
  transformed=vec3(root.x,0.,root.y)+vec3(sd.x*wd,q0.y*hgt,sd.y*wd)+b*hgt*(mix(1.,.8,mown)+.75*wl*r2);
  vec2 wv=uWind.xy*uWind.z*(sin(uTime*1.6+gp.x*.35+gp.y*.27)*.5+.5+.35*sin(uTime*4.3+gp.x*1.9+r1*6.))*.55;
  transformed.xz+=wv*h2*hgt;
  for(int i=0;i<4;i++){vec2 dv=gp+transformed.xz-uPush[i].xy;float dl=length(dv);float k=smoothstep(uPush[i].z,0.,dl)*uPush[i].w;transformed.xz+=dv/max(dl,.05)*k*.35*vH*min(1.,hgt*3.);transformed.y*=1.-k*.65;
    if(i>0){vec4 cb=uCarB[i-1];vec2 r_=gp+transformed.xz-uPush[i].xy;r_=abs(vec2(r_.x*cb.x-r_.y*cb.y,r_.x*cb.y+r_.y*cb.x));if(r_.x<cb.z&&r_.y<cb.w)transformed.y=clamp(transformed.y,-.1,.13);}} // none of it comes up through the floor of a car
  transformed.y*=(1.-uSnow*.66); transformed*=gs;
  vec2 wp=gp+transformed.xz; float gy=texture2D(tHgt,wp/uSize*(1.-1./TH)+.5).r; transformed.y+=gy-.012; transformed.xz=wp;
  transformed.y+=LIFT_H*step(.5,ZN.b)*clamp((HD.r+LIFT_W)/(LIFT_W-.15),0.,1.)*(1.-step(-.03,HD.r)); // the verge rises to the top of the kerb
  vec3 gc=grassCol(gp,mown,wheat); float br=color2.r,b2=color2.b;
  float far_=smoothstep(4.,20.,dc); gc*=mix(mix(.66,1.40,br),1.02,far_*.75)*mix(1.,.82+.4*gvh(cell+3.7),wl); gc=mix(gc,gc*vec3(1.55,1.18,.75),step(.86-.35*lm.y,b2)*(1.-wheat)*.8*(1.-.6*far_)); // a few dry blades
  float shd=mix(mix(.30,mix(.62,.92,far_),mown),1.18,smoothstep(0.,.85,vH)); vCol=gc*mix(shd*mix(1.,1.55+.15*far_,mown*(1.-wheat)),1.,smoothstep(uFade.y>0.?uFade.x*.45:uFade.x*2.,uFade.x*.95+step(uFade.y,0.)*uFade.x*2.,dc));
  // clover heads, dandelions and daisies
  float fl=gvh(floor(gp*.5)+61.)*gvn(gp*.11+40.); float bloom=step(.965-.10*lm.x-.03*lm.z,fract(br*7.3+r2*3.1))*step(.30-.3*lm.x,fl)*(1.-wheat); vCol=mix(vCol,mix(vec3(.75,.74,.66),vec3(.78,.55,.03),step(.62+.38*lm.x,fract(r1*9.7))),bloom*smoothstep(.72,.8,vH)*(1.-uSnow));
  vWh=wheat; float cs_=texture2D(tCan,tuv+uCanO).r; vFl=cs_>.1?fleck(gp+vec2(sin(uTime*.7+gp.y*.4),cos(uTime*.6+gp.x*.5))*.05,cs_):0.;
`;

// vU: metres across and along, vS: width, length, a random number, kind. The result darkens or lightens what lies below.
const SLAB=`{ float fd=length(vWP-cameraPosition); vec2 q=vU,S=vS.xy; float px=max(length(vec2(dFdx(q.x),dFdy(q.x))),length(vec2(dFdx(q.y),dFdy(q.y)))),r=vS.z,e=min(min(q.x,S.x-q.x),min(q.y,S.y-q.y)),K=vS.w; vec3 c=vec3(.02); float a=0.; gRough=.86;
  if(K<.5){ float lw=.0065+.002*vn(vWP.xz*9.),ln=clamp((lw-e)/px+.5,0.,1.)*min(1.,2.*lw/px); float k=-ln*.72; k+=smoothstep(.052,.040,e)*(1.-ln)*.07*smoothstep(.02,.01,px); k-=(fract(r*17.3)-.35)*.17; k-=.10*smoothstep(.10,.0,e)*vn(vWP.xz*3.1);
    if(fract(r*7.7)>.84){ float cx=S.x*(.25+.5*fract(r*31.))+(vn(q.yy*2.3+r*90.)-.5)*.45+(vn(q.yy*13.+r*50.)-.5)*.05,w=.0028; k-=.62*clamp((w-abs(q.x-cx))/px+.5,0.,1.)*min(1.,2.*w/px); }
    k-=.30*smoothstep(.86,.90,vn(vWP.xz*11.+7.))*smoothstep(.5,.8,vn(vWP.xz*.6)); k*=1.-smoothstep(45.,80.,fd); c=k<0.?vec3(.018,.016,.012):vec3(.42); a=abs(k); }
  else if(K<1.5){ float n=vn(vWP.xz*31.)*.5+vn(vWP.xz*83.)*.5; float ew=e-.10*vn(vWP.xz*1.6+r*9.)-.05*vn(vWP.xz*6.)-.02*vn(vWP.xz*23.),b=smoothstep(.055,.025,ew)*smoothstep(.30,.55,vn(vWP.xz*1.1+r*31.)); vec3 pt_=mix(vec3(.040,.041,.044),vec3(.088,.086,.082),fract(r*13.7)); c=mix(pt_*(.62+.55*n+.25*vn(vWP.xz*1.4)),vec3(.020),b*.8); a=mix(.80,.92,b)*smoothstep(-.004,.014,ew)*(1.-smoothstep(60.,110.,fd)*.4); }
  else if(K<2.5){ vec2 g=q-S*.5; float d=length(g)/(S.x*.5); vec2 h=abs(fract(g*14.)-.5); float bump=smoothstep(.30,.36,max(h.x,h.y))*step(d,.80); c=mix(vec3(.085,.080,.074),vec3(.040,.037,.034),max(bump,smoothstep(.03,.015,abs(d-.86))))*(.8+.4*vn(vWP.xz*7.)); c=mix(c,vec3(.02),smoothstep(.96,.99,d)*.8); a=smoothstep(1.,.985,d); gRough=.5; }
  else if(K<3.5){ float s=smoothstep(.22,.30,abs(fract(q.y*9.)-.5))*step(.07,q.x)*step(q.x,S.x-.07)*step(.05,e); c=mix(vec3(.075,.070,.064)*(.8+.4*vn(vWP.xz*9.)),vec3(.004),s); a=smoothstep(.0,.008,e); gRough=.6; }
  else if(K<4.5){ vec2 h=fract(q*16.)-.5; float d=length(h); c=vec3(.30,.085,.045)*(.75+.4*vn(vWP.xz*5.)); c*=mix(1.,mix(.75,1.35,smoothstep(.25,-.25,h.x+h.y)),smoothstep(.36,.30,d)*(1.-smoothstep(.012,.03,px))); a=smoothstep(.0,.01,e); }
  else if(K<5.5){ vec2 g=abs(q-S*.5); float d=max(g.x,g.y)/(S.x*.5),s=smoothstep(.20,.30,abs(fract(max(g.x,g.y)*16.)-.5)); c=mix(vec3(.060,.050,.042),vec3(.012,.010,.007),s*step(.26,d)); c=mix(c,vec3(.030,.021,.013),step(d,.26)); a=smoothstep(.0,.008,e); gRough=.8; }
  else { float d=length((q-S*.5)/(S*.5)); a=.55*smoothstep(1.,.35,d+(vn(vWP.xz*3.)-.5)*.7); c=vec3(.016); gRough=.5; }
  a*=1.-uSnow; if(a<.004)discard; diffuseColor=vec4(c,a); }`;
// Granite setts in place of the slabs, in the quarters that the map names (SPEC.cobble: x0, x1, z0, z1): darker and mossy where nobody walks, polished on the way
const COBBLE=`if(ws>.001){ float cb_=0.; for(int i=0;i<6;i++){ vec4 q=uCob[i]; vec2 e=min(p-q.xz,q.yw-p); cb_=max(cb_,smoothstep(-aa,aa,min(e.x,e.y))); }
    if(cb_>.001){ vec3 uc_=vec3(p/1.8,${LI.cobble}.); cc=textureGrad(tC,uc_,gx/1.8,gy/1.8).rgb; nn=textureGrad(tN,uc_,gx/1.8,gy/1.8); float wy=smoothstep(.35,.65,vn(p*.09+12.)*.6+n1*.4); cc*=mix(vec3(.66,.63,.58),vec3(1.02,.96,.87),wy)*(.82+.36*n2); cc=mix(cc,vec3(.050,.068,.028)*(.7+.6*n3),smoothstep(.56,.80,vn(p*.37+210.)*.65+n3*.35)*.42*(1.-wy)); C=mix(C,cc,ws*cb_); N_=mix(N_,vec4(nn.xy,nn.z*mix(1.,.80,wy),1.),ws*cb_); } }`;
// Strips, rectangles and discs with a distance to their edge in every fragment
function shapes(list){const P=[],A=[],C=[],I=[];const v=(x,z,a,b,hu,hv,c)=>{P.push(x,z,0);A.push(a,b,hu,hv);C.push(...c);return P.length/3-1};
  for(const s of list){const c=[0,0,0,0],m=FV[s.ch]+.2;c[s.ch]=1;
    if(s.pts){const p=s.pts,n=p.length,hw=s.w/2,e=hw+m;let L=0,q=null;const len=p.reduce((t,a,i)=>i?t+Math.hypot(a[0]-p[i-1][0],a[1]-p[i-1][1]):0,0);
      const add=(x,z,dx,dz,l)=>{const a=v(x+dz*e,z-dx*e,e,l,hw,s.open?1e3:len/2,c),b=v(x-dz*e,z+dx*e,-e,l,hw,s.open?1e3:len/2,c);if(q)I.push(q[0],q[1],a,a,q[1],b);q=[a,b];};
      for(let i=0;i<n;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/d,dz=(b[1]-a[1])/d;if(i)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
        if(!i)add(p[0][0]-dx*m,p[0][1]-dz*m,dx,dz,-len/2-m);add(p[i][0],p[i][1],dx,dz,L-len/2);if(i===n-1)add(p[i][0]+dx*m,p[i][1]+dz*m,dx,dz,len/2+m);}}
    else if(s.r){const e=s.r+m,i=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>v(s.x+a*e,s.z+b*e,a*e,b*e,s.r,-(s.ri||.001),c));I.push(i[0],i[1],i[2],i[0],i[2],i[3]);}
    else{const co=Math.cos(s.yaw||0),si=Math.sin(s.yaw||0),i=[[s.x0-m,s.z0-m],[s.x1+m,s.z0-m],[s.x1+m,s.z1+m],[s.x0-m,s.z1+m]].map(([a,b])=>v(s.x+a*co+b*si,s.z-a*si+b*co,a-(s.x0+s.x1)/2,b-(s.z0+s.z1)/2,(s.x1-s.x0)/2,(s.z1-s.z0)/2,c));I.push(i[0],i[1],i[2],i[0],i[2],i[3]);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aA',new THREE.Float32BufferAttribute(A,4));g.setAttribute('aC',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);return g;}

// Reads the town plan (roads, drives, lots, areas) into shapes. Missing parts are skipped, so older plans still work.
export function groundPlan(T){const hard=[],zone=[],mt={asphalt:1,sidewalk:2,concrete:2,stone:2,gravel:3,dirt:3,brick:2};
  for(const r of T.roads||[]){const tr=r.kind==='track'||r.dirt;const ds=r.disc,rp=ds?r.pts.filter(p=>Math.hypot(p[0]-ds.x,p[1]-ds.z)>ds.R-1.5):r.pts,wp=r.built?rp.filter(p=>p[0]>r.built[0]&&p[0]<r.built[1]):rp;hard.push({pts:rp,w:r.w,ch:tr?3:r.pave?2:0});if(ds)hard.push({x:ds.x,z:ds.z,r:ds.R,ri:3.1,ch:0});
    if(r.walk){const[g,w]=r.walk;for(const s of[-1,1])hard.push({pts:offset(wp,s*(r.w/2+g+w/2)),w:w+(g?0:.3),ch:2,joint:1});if(ds){const c=[];for(let i=0;i<=40;i++){const a=i/40*Math.PI*2,R=ds.R+g+w/2;c.push([ds.x+Math.cos(a)*R,ds.z+Math.sin(a)*R]);}hard.push({pts:c,w,ch:2,joint:1});}zone.push({pts:wp,w:r.w+10,ch:0});}
    if(r.kerb??(r.kind==='main')){zone.push({pts:wp,w:r.w+5,ch:2});if(r.disc)zone.push({x:r.disc.x,z:r.disc.z,r:r.disc.R+2.5,ch:2});}}
  for(const d of T.drives||[])hard.push({pts:d.pts,w:d.w,ch:mt[d.m]??1,...(d.ap||(mt[d.m]!==2)?{}:{joint:d.path?2:3})});
  for(const q of T.paved||[])hard.push({...q,ch:mt[q.m]});
  for(const l of T.lots||[]){if(l.e)hard.push({x:l.x,z:l.z,yaw:l.yaw,x0:l.e.x0-.45,x1:l.e.x1+.45,z0:l.e.z0-.45,z1:l.e.z1+.45,ch:3});const p=l.pz||(l.e&&{x0:l.e.x0-7,x1:l.e.x1+7,z0:l.e.z0-12,z1:l.e.z1+9});if(p&&l.kind!=='barn')zone.push({x:l.x,z:l.z,yaw:l.yaw,...p,ch:0});}
  for(const a of T.areas||T._areas||[]){const b={x:a.x,z:a.z,yaw:a.yaw,...a.e};if(a.k==='parking'){hard.push({...b,ch:1});zone.push({...b,x0:b.x0-3,x1:b.x1+3,z0:b.z0-7,z1:b.z1+4,ch:0});}else if(a.k==='playground')hard.push({...b,ch:3});else if(a.k==='field'){if(a.crop==='wheat')zone.push({...b,ch:1});}else zone.push({...b,ch:0});}
  return{hard,zone,roads:T.roads||[],marks:T.marks,decals:T.decals};}
const offset=(p,o)=>p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],d=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[q[0]-(b[1]-a[1])/d*o,q[1]+(b[0]-a[0])/d*o];});

export class Terrain{
  constructor(scene,W,SIZE,town,flora,q,R){
    this.W=W;this.SIZE=SIZE;this.q=q;this.half=SIZE/2;this.R=R;this.scene=scene;const plan=this.plan=groundPlan(town.PLAN||town.TOWN||{roads:town.ROADS});
    this.maps(plan);
    const none=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1);none.needsUpdate=true;
    this.uni={tSpA:{value:W.tA},uSize:{value:SIZE},tHardW:{value:this.rtW.texture},tHardN:{value:this.rtN.texture},tZone:{value:this.rtZ.texture},uNear:{value:new THREE.Vector4(0,0,NEAR,0)},tCan:{value:none},uLag:{value:[0,1,2,3].map(i=>{const w=(town.MAP?.water||{}),l=w.lagoons?.[i],L=w.lake;return l?new THREE.Vector4(l.x,l.z,l.r*1.3+9,l.y):i===3&&L?new THREE.Vector4(L.x,L.z,L.rx*1.3+8,L.y):new THREE.Vector4(0,0,0,0);})},uCob:{value:[0,1,2,3,4,5].map(i=>new THREE.Vector4(...(SPEC?.cobble?.[i]||[1e5,1e5,1e5,1e5])))},uDes:{value:town.MAP?.desert?new THREE.Vector4(town.MAP.desert.x,town.MAP.desert.z,town.MAP.desert.r,0):new THREE.Vector4()},uCanO:{value:new THREE.Vector2()},uCanD:{value:new THREE.Vector2(q.low?60:120,q.low?90:170)}};
    this.mat=patch(new THREE.MeshStandardMaterial(),'terrain',{NSCALE:'1.0'},this.uni,{key:'v2',fp:HARD+GREEN+'uniform sampler2D tCan;uniform vec4 uLag[4];uniform vec4 uDes;uniform vec4 uCob[6];uniform vec2 uCanO;uniform vec2 uCanD;uniform float uTime;\n'+CRK+'\n#ifndef HAS_SHADE\n#endif\n',map:TMAP.replace('//COBBLE',SPEC?.cobble?COBBLE:'').replaceAll('L_CONC',(SPEC?.old?LI.stone:LI.concrete)+'')});
    this.index(plan);this.mesh(scene,W,q);this.lines(scene,plan.roads);if(flora){this.grass(scene,flora,q);this.lawns();}
  }
  // ---- distance maps
  maps(plan){
    const R=this.R,mk=(n,t)=>{const r=new THREE.WebGLRenderTarget(n,n,{type:t,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});r.texture.anisotropy=4;return r;};
    const HF=THREE.HalfFloatType,U8=THREE.UnsignedByteType,low=this.q.low;this.nN=low?512:1024;this.rtN=mk(this.nN,HF);this.rtW=mk(low?1536:2048,U8);this.rtZ=mk(1024,U8);
    const sum=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,transparent:true,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,uniforms:{uV:{value:new THREE.Vector4()}},
      vertexShader:'precision highp float;in vec3 position;in vec4 aA;in vec4 aC;uniform vec4 uV;out vec4 a;flat out vec4 c;void main(){a=aA;c=aC;gl_Position=vec4((position.xy-uV.xy)*uV.z,0.,1.);}',
      fragmentShader:`precision highp float;in vec4 a;flat in vec4 c;out vec4 o;void main(){float d=a.w<0.?min(a.z-length(a.xy),length(a.xy)+a.w+.001):min(a.z-abs(a.x),a.w-abs(a.y));if(a.w>0.){vec2 e=max(abs(a.xy)-a.zw,0.);if(e.x>0.&&e.y>0.)d=-length(e);}const vec4 K=${gv(KV)},F=${gv(FV)},X=${gv(MV)};o=c*max(vec4(0.),exp(K*min(vec4(d),X))-exp(-K*F));}`});
    const res=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,depthTest:false,depthWrite:false,uniforms:{t:{value:null}},vertexShader:'in vec3 position;out vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`precision highp float;in vec2 u;out vec4 o;uniform sampler2D t;void main(){vec4 s=texture(t,u);const vec4 K=${gv(KV)},F=${gv(FV)};o=clamp(log(s+exp(-K*F))/K/8.+.5,0.,1.);}`});
    this.sum=sum;this.res=res;this.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),res);this.quad.frustumCulled=false;
    this.mH=new THREE.Mesh(shapes(plan.hard),sum);this.mZ=new THREE.Mesh(shapes(plan.zone),sum);this.mH.frustumCulled=this.mZ.frustumCulled=false;this.cam0=new THREE.Camera();
    this.tmp={};this.draw(this.mH,this.rtW,0,0,this.SIZE);this.draw(this.mZ,this.rtZ,0,0,this.SIZE);for(const k in this.tmp)if(+k!==this.nN){this.tmp[k].dispose();delete this.tmp[k];}
  }
  draw(m,rt,x,z,size){const R=this.R,n=rt.width,t=this.tmp[n]||(this.tmp[n]=new THREE.WebGLRenderTarget(n,n,{type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter})),o=R.getRenderTarget(),c=R.getClearColor(new THREE.Color()),a=R.getClearAlpha(),sh=R.shadowMap.autoUpdate,ac=R.autoClear;
    R.shadowMap.autoUpdate=false;R.autoClear=false;this.sum.uniforms.uV.value.set(x,z,2/size,0);R.setClearColor(0,0);R.setRenderTarget(t);R.clear(true,false,false);R.render(m,this.cam0);this.res.uniforms.t.value=t.texture;R.setRenderTarget(rt);R.render(this.quad,this.cam0);R.setRenderTarget(o);R.setClearColor(c,a);R.shadowMap.autoUpdate=sh;R.autoClear=ac;}
  // ---- height mesh: chunks at four levels of detail, with skirts to hide the joints
  mesh(scene,W,q){this.gm=new GroundMesh(scene,W,this.SIZE,this.mat,q.low);}
  h(x,z){if(this.deep&&x>2000&&x<3500)return this.deep(x,z); /* the metro (metro.js) */if(this.flat&&x>2000)return this.flat(x,z); /* the flat world, far out (flat.js) */const b=Math.max(Math.abs(x),Math.abs(z))-this.half;if(b>75){const t=Math.min(1,(b-75)/90);return this.h0(x,z)+t*t*(3-2*t)*14;}return this.h0(x,z);}
  h0(x,z){const n=this.W.n,H=this.W.H,f=(x/this.SIZE+.5)*(n-1),g=(z/this.SIZE+.5)*(n-1),i=Math.max(0,Math.min(n-2,f|0)),j=Math.max(0,Math.min(n-2,g|0)),u=Math.min(1,Math.max(0,f-i)),v=Math.min(1,Math.max(0,g-j)),o=j*n+i;return(H[o]*(1-u)+H[o+1]*u)*(1-v)+(H[o+n]*(1-u)+H[o+n+1]*u)*v;}
  px(im,x,z){const n=im.width,i=Math.max(0,Math.min(n-1,((x/this.SIZE+.5)*n)|0)),j=Math.max(0,Math.min(n-1,((z/this.SIZE+.5)*n)|0)),o=(j*n+i)*4;return im.data.subarray(o,o+3);}
  // Same shapes on the processor, for footsteps and tyres
  index(plan){const g=this.grid=new Map(),C=12,put=(x0,x1,z0,z1,o)=>{for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++){const k=i*4096+j;let a=g.get(k);if(!a)g.set(k,a=[]);a.push(o);}};
    for(const s of plan.hard){if(s.pts)for(let i=1;i<s.pts.length;i++){const a=s.pts[i-1],b=s.pts[i],m=s.w/2+.5;put(Math.min(a[0],b[0])-m,Math.max(a[0],b[0])+m,Math.min(a[1],b[1])-m,Math.max(a[1],b[1])+m,{a,b,h:s.w/2,ch:s.ch,j:s.joint});}else if(s.r)put(s.x-s.r,s.x+s.r,s.z-s.r,s.z+s.r,s);else{const r=Math.hypot(s.x1-s.x0,s.z1-s.z0)+Math.hypot(s.x0,s.z0)*0;put(s.x-r,s.x+r,s.z-r,s.z+r,{...s,c:Math.cos(s.yaw||0),n:Math.sin(s.yaw||0)});}}}
  hard(x,z){let b=9;for(const s of this.grid.get(Math.floor(x/12)*4096+Math.floor(z/12))||[]){let o;if(s.a){const vx=s.b[0]-s.a[0],vz=s.b[1]-s.a[1],t=Math.min(1,Math.max(0,((x-s.a[0])*vx+(z-s.a[1])*vz)/(vx*vx+vz*vz||1)));o=Math.hypot(x-s.a[0]-vx*t,z-s.a[1]-vz*t)<=s.h;}else if(s.r)o=Math.hypot(x-s.x,z-s.z)<=s.r;else{const dx=x-s.x,dz=z-s.z,u=dx*s.c-dz*s.n,v=dx*s.n+dz*s.c;o=u>=s.x0&&u<=s.x1&&v>=s.z0&&v<=s.z1;}if(o&&s.ch<b)b=s.ch;}return b;}
  surface(x,z,snow){if((this.flat||this.deep)&&x>2000)return'concrete';if(this.ice?.at(x,z))return'ice';const c=this.hard(x,z);if(c<2)return'asphalt';if(c===2)return'concrete';if(snow>.4)return'snow';const a=this.px(this.W.A,x,z);if(a[1]>110)return'gravel';if(c===3||a[0]>120)return'dirt';if(a[2]>120)return'leaves';return'grass';}
  // ---- lane paint, laid a little above the asphalt and worn by noise
  lines(scene,roads){
    const P=[],I=[],C=[],Y=[.60,.40,.07],Wt=[.62,.62,.58];const strip=(p,w,c,on)=>{let pr=-1,d=0;for(let i=0;i<p.length;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*w/2,nz=(b[0]-a[0])/l*w/2;if(i)d+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);const i0=P.length/3;for(const s of[-1,1]){const x=p[i][0]+nx*s,z=p[i][1]+nz*s;P.push(x,(p[i][2]>this.h(x,z)+.12?p[i][2]:this.h(x,z))+.022,z);C.push(...c);}if(i&&pr>=0&&on(d,p[i]))I.push(pr,pr+1,i0,i0,pr+1,i0+1);pr=i0;}};
    const fine=p=>{const o=[];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])));for(let j=0;j<n;j++)o.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n,a[2]+(b[2]-a[2])*j/n]);}o.push(p[p.length-1]);return o;};
    if(this.plan.marks){for(const m of this.plan.marks)strip(fine(m.pts.map(q=>[q[0],q[2],q[1]])),m.w,m.c==='yellow'?Y:m.c==='red'?[.27,.075,.05]:Wt,()=>true);roads=[];}
    const segs=[];for(const r of roads)for(let i=1;i<r.pts.length;i++)segs.push([r,r.pts[i-1],r.pts[i]]);const G=new Map();for(const s of segs){const k=Math.floor(s[1][0]/20)*4096+Math.floor(s[1][1]/20);let a=G.get(k);if(!a)G.set(k,a=[]);a.push(s);}
    const cross=(r,p)=>{const u=Math.floor(p[0]/20),v=Math.floor(p[1]/20);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const[o,a,b]of G.get((u+i)*4096+v+j)||[]){if(o===r)continue;const vx=b[0]-a[0],vz=b[1]-a[1],t=Math.min(1,Math.max(0,((p[0]-a[0])*vx+(p[1]-a[1])*vz)/(vx*vx+vz*vz||1)));if(Math.hypot(p[0]-a[0]-vx*t,p[1]-a[1]-vz*t)<o.w/2+3)return true;}return false;};
    for(const r of roads){const mk=r.mark||(r.kind==='main'?'double':r.kind==='asphalt'||r.kind==='lane'?'none':r.kind==='track'?'none':'dash');if(mk==='none')continue;const p=fine(r.pts),bad=p.map(q=>cross(r,q)),key=new Map(p.map((q,i)=>[q,bad[i]]));
      const off=o=>{const q=offset(p,o);q.forEach((a,i)=>key.set(a,bad[i]));return q;},clear=(d,q)=>!key.get(q);
      if(mk==='double'||mk==='edge'){strip(off(-.12),.11,Y,clear);strip(off(.12),.11,Y,clear);}else strip(p,.12,Y,(d,q)=>clear(d,q)&&d%9<4);
      if(mk!=='dash')for(const s of[-1,1])strip(off(s*(r.w/2-(mk==='double'?2.35:.4))),.1,Wt,clear);
      // stop bars and crossings where this road is met by another
      let was=false;for(let i=1;i<p.length;i++)was=bad[i];}
    if(!P.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,i)=>i%3===1?1:0),3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
    const m=patch(new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:1,roughness:.7,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,depthWrite:false,side:THREE.DoubleSide}),'plain',{ROADLINE:1},{},{key:'line',nrm:'gIn=0.;{float fd=length(vWP-cameraPosition);vec2 wq=mat2(.8,.6,-.6,.8)*vWP.xz;diffuseColor.a*=mix(smoothstep(.20,.46,vn(wq*.7)*.16+vn(wq*17.)*.32+vn(vWP.xz*53.)*.30+vn(wq*131.)*.22),.80,smoothstep(12.,45.,fd))*.80;diffuseColor.rgb*=.74+.36*vn(wq*2.3+9.);}'});
    // Far off the ground is drawn with fewer triangles and lies a few centimetres higher or lower, which cut the paint into steps. Only its depth is
    // moved towards the eye, as far as such a bump could hide it: the flatter the view, the more.
    {const was=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{was.call(m,s,r);s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      {float d=length(mvPosition.xyz),b=min(d*(.01+.0009*min(d,130.))/max(abs(cameraPosition.y-transformed.y),.5),d*.3);vec4 q=projectionMatrix*vec4(mvPosition.xyz*(1.-b/d),1.);gl_Position.z=q.z/q.w*gl_Position.w;}`);};}
    const me=new THREE.Mesh(g,m);me.receiveShadow=true;me.renderOrder=1;m.forceSinglePass=true;const joint=a=>C[a*3+1]<.09;this.paint=[...tiles(me,this.q.low?250:190,a=>!joint(a)),...tiles(me,this.q.low?90:60,joint,42)];for(const o of this.paint)scene.add(o);g.dispose();
  }
  // How much a kerb raises the ground right behind it (only drawn: feet and tyres stay on the plain ground)
  lift(x,z){const G=this.kg;if(!G)return 0;let b=9,h=0;for(const[a,c]of G.get(Math.floor(x/4)*4096+Math.floor(z/4))||[]){const vx=c[0]-a[0],vz=c[2]-a[2],t=Math.min(1,Math.max(0,((x-a[0])*vx+(z-a[2])*vz)/(vx*vx+vz*vz||1))),d=Math.hypot(x-a[0]-vx*t,z-a[2]-vz*t);if(d<b){b=d;h=a[4]+(c[4]-a[4])*t;}}return b<LIFTW?h*Math.min(1,(LIFTW-b)/(LIFTW-.15)):0;}
  setKerbs(list){const G=this.kg=new Map();for(const{pts}of list)for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];a[4]=a[3]?.016:LIFT;if(Math.hypot(a[0]-b[0],a[2]-b[2])>1.7)continue;const m=1.2;for(let u=Math.floor((Math.min(a[0],b[0])-m)/4);u<=Math.floor((Math.max(a[0],b[0])+m)/4);u++)for(let v=Math.floor((Math.min(a[2],b[2])-m)/4);v<=Math.floor((Math.max(a[2],b[2])+m)/4);v++){const k=u*4096+v;let c=G.get(k);if(!c)G.set(k,c=[]);c.push([a,b]);}}}
  // ---- what lies flat on the ground: concrete slabs with their joints, road patches, manhole covers, drains
  slabs(scene){
    const P=[],U=[],S=[],I=[],rnd=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s);};
    const quad=(cx,cz,dx,dz,w,l,kind,na,r=rnd(cx,cz))=>{const o=P.length/3,nx=-dz,nz=dx,nl=l>1.8?2:1;for(let j=0;j<=nl;j++)for(let i=0;i<=na;i++){const u=w*i/na,v=l*j/nl,x=cx+nx*(u-w/2)+dx*(v-l/2),z=cz+nz*(u-w/2)+dz*(v-l/2);P.push(x,this.h(x,z)+this.lift(x,z)+.012,z);U.push(u,v);S.push(w,l,r,kind);}for(let j=0;j<nl;j++)for(let i=0;i<na;i++){const a=o+j*(na+1)+i;I.push(a,a+1,a+na+1,a+1,a+na+2,a+na+1);}};
    for(const s of this.plan.hard)if(s.joint){const p=s.pts,main=s.joint===1&&s.w>3,n=s.joint===3&&s.w>3.4?2:main?2:1,len=p.reduce((t,a,i)=>i?t+Math.hypot(a[0]-p[i-1][0],a[1]-p[i-1][1]):0,0),L0=s.joint===3?3:s.joint===2?Math.max(1.2,Math.min(1.8,s.w)):1.5,N=Math.max(1,Math.round(len/L0)),L=len/N;let k=0,q=0;
      for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;while(k<N&&(k+.5)*L<=q+l){const d=(k+.5)*L-q,x=a[0]+dx*d,z=a[1]+dz*d;k++;if(this.hard(x,z)!==2)continue;const w=s.w/n;for(let j=0;j<n;j++){const o=w*(j+.5)-s.w/2,X=x-dz*o,Z=z+dx*o;if(this.hard(X,Z)!==2||s.joint>1&&this.walk(X,Z))continue;quad(X,Z,dx,dz,w-.004,L+.002,0,main?3:1);}}q+=l;}}
    for(const d of this.plan.decals||[])quad(d.x,d.z,Math.sin(d.yaw),Math.cos(d.yaw),d.w,d.l,d.k,d.w>1.6?2:1);
    if(!P.length)return;const T=120,tiles=new Map();for(let i=0;i<I.length;i+=3){const a=I[i]*3,k=Math.floor(P[a]/T)+','+Math.floor(P[a+2]/T);let t=tiles.get(k);if(!t)tiles.set(k,t=[]);t.push(I[i],I[i+1],I[i+2]);}
    const m=patch(new THREE.MeshStandardMaterial({transparent:true,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,depthWrite:false}),'plain',{SLAB:1},{},{key:'slab',vp:'attribute vec4 aS;varying vec4 vS;varying vec2 vU;\n',vert:'vS=aS;vU=uv;\n',fp:'varying vec4 vS;varying vec2 vU;\n',nrm:SLAB});
    this.sl=[];for(const id of tiles.values()){const map=new Map(),p=[],u=[],s=[],n=[],ix=id.map(i=>{let j=map.get(i);if(j===undefined){map.set(i,j=p.length/3);p.push(P[i*3],P[i*3+1],P[i*3+2]);u.push(U[i*2],U[i*2+1]);s.push(S[i*4],S[i*4+1],S[i*4+2],S[i*4+3]);n.push(0,1,0);}return j;}),g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('aS',new THREE.Float32BufferAttribute(s,4));g.setIndex(ix);const o=new THREE.Mesh(handOver(g),m);o.receiveShadow=true;o.renderOrder=.9;scene.add(o);this.sl.push(o);}
  }
  walk(x,z){for(const s of this.grid.get(Math.floor(x/12)*4096+Math.floor(z/12))||[]){if(!s.a||s.j!==1)continue;const vx=s.b[0]-s.a[0],vz=s.b[1]-s.a[1],t=Math.min(1,Math.max(0,((x-s.a[0])*vx+(z-s.a[1])*vz)/(vx*vx+vz*vz||1)));if(Math.hypot(x-s.a[0]-vx*t,z-s.a[1]-vz*t)<=s.h+.2)return true;}return false;}
  // ---- grass: two rings of tufts, placed and shaped in the vertex shader
  grass(scene,flora,q){
    const push=[0,1,2,3].map(()=>new THREE.Vector4(0,0,1,0));this.push=push;this.carB=[0,1,2].map(()=>new THREE.Vector4(1,0,0,0));this.rings=[];
    const ring=(o,cell,rad,inner,wid)=>{
      const src=flora.grassBlades({...o,h:1,spread:cell*.7,seed:7+o.blades}),g=new THREE.InstancedBufferGeometry();g.index=this.shuffle(src.index,o.blades);for(const k of['position','normal','uv'])g.setAttribute(k,src.attributes[k]);g.setAttribute('color2',src.attributes.color);g.setAttribute('aRoot',src.attributes.aRoot);g.setAttribute('aBend',src.attributes.aBend);
      const N=Math.ceil(rad/cell),cap=(2*N+1)**2,a=new THREE.InstancedBufferAttribute(new Int8Array(cap*4),4); /* 4 bytes each: Apple's chips cannot read 2 */a.gpuType=THREE.FloatType;a.setUsage(THREE.DynamicDrawUsage);g.setAttribute('aCell',a);g.instanceCount=0;
      const u={...this.uni,tHgt:{value:this.W.tH},uGrid:{value:new THREE.Vector4(0,0,cell,1)},uFade:{value:new THREE.Vector2(rad,inner)},uWid:{value:wid},uPush:{value:push},uCarB:{value:this.carB}};
      const m=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({side:THREE.DoubleSide}),'grass',{TH:this.W.n+'.',LIFT_H:LIFT.toFixed(3),LIFT_W:LIFTW.toFixed(3)},u,{key:'v2',vp:'uniform sampler2D tVn;\n'+HARD+GREEN+'uniform sampler2D tSpA;attribute vec2 aRoot;attribute vec2 aBend;uniform float uWid;varying float vWh;varying float vFl;uniform sampler2D tCan;uniform vec2 uCanO;\n',grass:VGR,fp:'varying float vWh;varying float vFl;\n',map:'gFleck=vFl;diffuseColor.rgb=vCol;gRough=mix(.5,.7,vWh);gAO=mix(.55,1.,vH);gUv=vWP.xz;'}));
      m.frustumCulled=false;m.renderOrder=.5;m.receiveShadow=true;m.castShadow=false;scene.add(m);this.rings.push({m,g,a,u,cell,N,rad,inner,blades:o.blades});};
    if(q.low){ring({blades:20,segs:2,w:.012},.5,9,0,.05);ring({blades:14,segs:1,w:.017},1,24,8,.05);}else{ring({blades:28,segs:3,w:.011},.42,12,0,.045);ring({blades:20,segs:2,w:.0145},.95,44,11,.038);}
  }
  // Blades are made from the middle of a tuft outwards; mixed up, so that the first half of them still covers all of it
  shuffle(x,n){const a=x.array,k=a.length/n,b=new a.constructor(a.length);for(let i=0;i<n;i++){const j=i*2<n?i*2:(i*2-n)|1;b.set(a.subarray(j*k,j*k+k),i*k);}x.array.set(b);return x;}
  // For slower cards: fewer and wider blades in each tuft, not so far out
  light(on){(this.rings||[]).forEach((r,i)=>{r.full=r.full||{rad:r.rad,wid:r.u.uWid.value,n:r.g.index.count};const F=r.full;r.rad=on?F.rad*(i?.72:.8):F.rad;r.inner=i?this.rings[0].rad-1:0;r.u.uFade.value.set(r.rad,r.inner);r.u.uWid.value=F.wid*(on?1.45:1);const b=on?.52:1;r.g.setDrawRange(0,b<1?Math.round(r.blades*b)*F.n/r.blades:Infinity);r.fx=r.fz=0;});}
  // Where grass can stand at all, read back once from the drawn map of paved ground: tufts on streets and under houses are
  // folded away in the shader, but the card still has to work out every corner of them.
  async lawns(){const n=this.rtW.width,b=new Uint8Array(n*n*4),R=this.R;try{await R.readRenderTargetPixelsAsync(this.rtW,0,0,n,n,b)}catch{return}
    const m=n>>1,G=new Uint8Array(m*m),far=Math.round((1.05/8+.5)*255);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=(j*n+i)*4;if(b[k]<far&&b[k+1]<far&&b[k+2]<far&&b[k+3]<far)G[(j>>1)*m+(i>>1)]=1}
    this.lawn={G,m};for(const r of this.rings||[])r.fx=r.fz=0}
  // Keep only the tufts in front of the camera, refresh the close-up map and pick chunk detail.
  update(cam,fx,fz,fov){
    const u=this.uni.uNear.value;if(!u.w||Math.max(Math.abs(cam.x-u.x),Math.abs(cam.z-u.y))>14){const s=NEAR/this.nN,x=Math.round(cam.x/s)*s,z=Math.round(cam.z/s)*s;this.draw(this.mH,this.rtN,x,z,NEAR);u.set(x,z,NEAR,1);}
    for(const o of this.paint||[])if(o.far<1e9){const s=o.geometry.boundingSphere;o.visible=Math.hypot(s.center.x-cam.x,s.center.z-cam.z)<o.far+s.radius;}
    const up=cam.y-this.h(cam.x,cam.z);this.gm.update(cam.x,cam.z,up);for(const r of this.rings||[]){r.m.visible=up<r.rad&&!r.off&&cam.x<2000;if(!r.m.visible)continue;const cx=Math.floor(cam.x/r.cell),cz=Math.floor(cam.z/r.cell);if(r.n>=0&&cx===r.u.uGrid.value.x&&cz===r.u.uGrid.value.y&&fx*r.fx+fz*r.fz>.99985&&Math.abs(fov-r.fv)<.02)continue;r.fx=fx;r.fz=fz;r.fv=fov;r.u.uGrid.value.x=cx;r.u.uGrid.value.y=cz;const A=r.a.array,N=r.N,c=Math.cos(Math.min(3.1,fov*.5+.14));let j=0;const M=this.lawn,S1=M?M.m/this.SIZE:0,R2=(r.rad/r.cell+1)**2,I2=Math.max(0,r.inner*.75/r.cell)**2;
      for(let z=-N;z<=N;z++)for(let x=-N;x<=N;x++){const d2=x*x+z*z;if(d2>R2||d2<I2)continue;if(d2>9){const d=Math.sqrt(d2);if((x*fx+z*fz)/d<c-1.6/d)continue;}if(M){const u=((cx+x+.5)*r.cell*S1+M.m/2)|0,v=((cz+z+.5)*r.cell*S1+M.m/2)|0;if(u>=0&&v>=0&&u<M.m&&v<M.m&&!M.G[v*M.m+u])continue}A[j]=x;A[j+1]=z;j+=4;}
      r.n=r.g.instanceCount=j/4;r.a.clearUpdateRanges();r.a.addUpdateRange(0,j);r.a.needsUpdate=true;}
  }
  // painted tree shade for the distance: tex holds crown cover, sun is the direction to the sun
  setCanopy(tex,sun){this.uni.tCan.value=tex;if(sun)this.setSun(sun);}
  setSun(s){const k=9/Math.max(.25,s.y)/this.SIZE;this.uni.uCanO.value.set(s.x*k,s.z*k);}
}
