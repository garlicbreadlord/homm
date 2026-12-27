// Post chain (phones by day keep only the first and last step and the exposure): scene (HDR, MSAA) -> half-res light haze + SSAO -> bloom -> tone map, grade, grain.
import * as THREE from 'three';
import {U,NL} from './shaders.js';

const VS='varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const COMMON=`precision highp float; varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uPI; uniform mat4 uCW; uniform vec3 uCam;
vec3 vpos(vec2 uv,float d){vec4 p=uPI*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}`;
const VOL=`${COMMON}
#define NL ${NL}
uniform vec4 uL0[NL]; uniform vec4 uL1[NL]; uniform vec4 uL2[NL]; uniform vec4 uL3[NL]; uniform vec4 uL4[NL];
uniform vec3 uFlP; uniform vec3 uFlD; uniform vec4 uFlC; uniform float uHaze; uniform float uTime; uniform vec2 uRes; uniform mat4 uP; uniform float uHazeIn; uniform vec4 uShaft; uniform vec3 uShaftC; uniform highp sampler2DShadow tSh; uniform mat4 uShM; uniform vec3 uShS; uniform vec4 uGod;
float hs(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=vec4(0,57,113,170)+dot(i,vec3(1,57,113));vec4 s=fract(sin(a)*43758.5453),t=fract(sin(a+1.)*43758.5453);vec4 m=mix(s,t,f.x);vec2 n=mix(m.xz,m.yw,f.y);return mix(n.x,n.y,f.z);}
#define ST 5
void main(){
  vec2 sz=vec2(textureSize(tDepth,0)),uv0=(floor(vUv*sz)+.5)/sz; float dz=texture2D(tDepth,uv0).r; vec3 vp=vpos(uv0,dz); float tm=min(length(vp),140.); vec3 rd=normalize((uCW*vec4(normalize(vp),0.)).xyz);
  vec3 sum=vec3(0.); float dj=hs(gl_FragCoord.xy);
  #ifndef DAY
  for(int i=0;i<NL;i++){
    float k=uL1[i].w; if(k<-.5)continue;
    vec3 q=uCam-uL0[i].xyz; float b=dot(rd,q),c=dot(q,q),h2=max(c-b*b,.0009),R=uL0[i].w*1.35; if(h2>R*R)continue;
    float hw=sqrt(R*R-h2),t0=max(0.,-b-hw),t1=min(tm,-b+hw); if(t1<=t0)continue;
    if(k>.5&&k<1.5){ vec2 cs=uL2[i].xy; vec3 o=vec3(cs.x*q.x-cs.y*q.z,q.y,cs.y*q.x+cs.x*q.z),d=vec3(cs.x*rd.x-cs.y*rd.z,rd.y,cs.y*rd.x+cs.x*rd.z);
      vec3 iv=1./(d+vec3(1e-5)),a0=(uL3[i].xyz-o)*iv,a1=(uL4[i].xyz-o)*iv,mn=min(a0,a1),mx=max(a0,a1); t0=max(t0,max(mn.x,max(mn.y,mn.z)));t1=min(t1,min(mx.x,min(mx.y,mx.z))); if(t1<=t0)continue; }
    float h=sqrt(h2),s=1./h,A=atan((t0+b)*s),B=atan((t1+b)*s); float win=1.-h2/(R*R); win*=win; float w=1.;
    if(k>1.5){ w=0.; for(int j=0;j<ST;j++){ float th=mix(A,B,(float(j)+dj)/float(ST)); vec3 p=q+rd*(tan(th)*h-b); w+=smoothstep(uL2[i].w-.12,uL3[i].w,dot(normalize(p),uL2[i].xyz)); } w=w/float(ST)*(.3+.5*exp(-h*.55))+.55*exp(-h*1.1); }
    sum+=uL1[i].rgb*(B-A)*s*w*win*(k>.5&&k<1.5?uHazeIn:uHaze)*(k<1.5?.55:1.);
  }
  // Flashlight: the beam seen from just beside the lens.
  if(uFlC.a>0.){ vec3 q=uCam-uFlP; float b=dot(rd,q),h=sqrt(max(dot(q,q)-b*b,.0016)); float t1=min(tm,34.); float A=atan(b/h),B=atan((t1+b)/h),w=0.;
    for(int j=0;j<ST;j++){float th=mix(A,B,(float(j)+dj)/float(ST));vec3 p=q+rd*(tan(th)*h-b);w+=smoothstep(uFlC.a,mix(uFlC.a,1.,.75),dot(normalize(p),uFlD))*smoothstep(.0,2.5,length(p));}
    float far=t1/(t1+9.); sum+=uFlC.rgb*w/float(ST)*uHaze*far*.034; }
  vec3 mid=uCam+rd*min(tm,14.)*.6; sum*=.62+.76*vn(mid*.32+vec3(uTime*.13,uTime*.03,uTime*.09));
  #endif
  #ifdef DAY
  if(uShaft.w>.001){ // low sun in the haze: a glow round it, cut into shafts by whatever stands in front
    vec2 as_=vec2(uRes.x/uRes.y,1.),dv=uShaft.xy-vUv; float d0=length(dv*as_); vec2 st_=dv*min(1.,.62/max(d0,1e-3))/18.; float lit=0.,wt_=0.; for(int i=0;i<18;i++){ vec2 u=vUv+st_*(float(i)+dj); float w=.02+exp(-length((uShaft.xy-u)*as_)*7.); float o=step(.99999,texture2D(tDepth,clamp(u,.001,.999)).r); lit+=o*w; wt_+=w; }
    lit/=wt_; float air=1.-exp(-min(length(vp),160.)*.022); if(dz>=1.)air=1.; sum+=uShaftC*uShaft.w*lit*lit*air*(.42*exp(-d0*d0*4.)+.55*exp(-d0*5.5)+.6*exp(-d0*17.)); }
  if(uGod.w>.001){ // sun through the crowns: walks along the line of sight and asks the sun's shadow map where the air is lit
    float L=min(length(vp),40.),li=0.; for(int i=0;i<14;i++){ float f=(float(i)+dj)/14.; f*=.35+.65*f; vec3 c=(uShM*vec4(uCam+rd*(L*f),1.)).xyz; vec2 a=abs(c.xy-.5); float in_=step(max(a.x,a.y),.495)*step(c.z,1.); li+=mix(.7,texture(tSh,vec3(c.xy,c.z-.0008)),in_); }
    float cs=max(dot(rd,uShS),0.); li/=14.; sum+=uGod.rgb*uGod.w*li*(.15+.85*li)*(1.-exp(-L*.045))*(.03+.22*cs*cs+.75*pow(cs,6.)); }
  #endif
  float ao=1.;
  #ifdef AO
  { float z=-vp.z; if(dz<1.){ vec3 dx=dFdx(vp),dy=dFdy(vp);
    vec2 px=1./uRes; vec3 r=vpos(uv0+vec2(px.x,0),texture2D(tDepth,uv0+vec2(px.x,0)).r)-vp,l=vp-vpos(uv0-vec2(px.x,0),texture2D(tDepth,uv0-vec2(px.x,0)).r),u=vpos(uv0+vec2(0,px.y),texture2D(tDepth,uv0+vec2(0,px.y)).r)-vp,d=vp-vpos(uv0-vec2(0,px.y),texture2D(tDepth,uv0-vec2(0,px.y)).r);
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d)); float a0=dj*6.2832; ao=1.;
    // two reaches: small for contact under furniture and trim, wide for eaves, porches and cars
    for(int k=0;k<2;k++){ float rad=k==0?.42:1.9,occ=0.; int N=k==0?8:9; float pr=min(rad/z*uP[1][1]*.5,.22); if(pr*uRes.y<1.5)continue;
      for(int i=0;i<N;i++){ float fi=(float(i)+.5)/float(N),a=a0+float(i)*2.39996+float(k)*1.3,rr=pr*sqrt(fi); vec2 uv=(floor((uv0+vec2(cos(a)*uRes.y/uRes.x,sin(a))*rr)*sz)+.5)/sz; float sd=texture2D(tDepth,uv).r; vec3 v=vpos(uv,sd)-vp; float vv=dot(v,v); if(uv.y>0.&&uv.y<1.&&uv.x>0.&&uv.x<1.)occ+=max(0.,dot(v,n)*inversesqrt(vv+1e-4)-.09-z*.0008)*smoothstep(rad*rad*1.7,rad*rad*.2,vv); }
      ao*=1.-min(.8,occ/float(N)*(k==0?1.5:1.25)); } } }
  #endif
  gl_FragColor=vec4(sum,ao);
}`;
const DOWN=`precision highp float; varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first; uniform float uCap;
void main(){ vec3 a=texture2D(t,vUv+px*vec2(-1,-1)).rgb,b=texture2D(t,vUv+px*vec2(1,-1)).rgb,c=texture2D(t,vUv+px*vec2(-1,1)).rgb,d=texture2D(t,vUv+px).rgb;
 if(first>.5){ // Karis weighting stops single bright pixels from flickering
  float wa=1./(1.+max(a.r,max(a.g,a.b))),wb=1./(1.+max(b.r,max(b.g,b.b))),wc=1./(1.+max(c.r,max(c.g,c.b))),wd=1./(1.+max(d.r,max(d.g,d.b)));
  gl_FragColor=vec4(min((a*wa+b*wb+c*wc+d*wd)/(wa+wb+wc+wd),vec3(uCap)),1.); } else gl_FragColor=vec4((a+b+c+d)*.25,1.); }`;
// One-pixel exposure: centre-weighted log average of the smallest bloom picture, eased over time.
const EXPO=`precision highp float; varying vec2 vUv; uniform sampler2D t; uniform sampler2D tP; uniform vec4 uE; uniform vec2 uF; uniform float uK;
void main(){ float a=0.,w=0.; for(int i=0;i<12;i++)for(int j=0;j<8;j++){ vec2 p=(vec2(float(i),float(j))+.5)/vec2(12.,8.); float q=exp(-dot(p-vec2(.5,.45),p-vec2(.5,.45))*4.); a+=q*log(clamp(dot(texture2D(t,p).rgb,vec3(.2126,.7152,.0722)),.004,max(uE.w,.5))+.002); w+=q; }
 float e=clamp(uF.x*pow(uE.x/exp(a/w)/uF.x,uF.y),uE.y,uE.z),o=texture2D(tP,vec2(.5)).r; gl_FragColor=vec4(o<=0.?e:mix(o,e,uK),0.,0.,1.); }`;
const UP=`precision highp float; varying vec2 vUv; uniform sampler2D t; uniform sampler2D t2; uniform vec2 px; uniform float k;
void main(){ vec3 s=texture2D(t,vUv).rgb*4.; s+=(texture2D(t,vUv+vec2(px.x,0)).rgb+texture2D(t,vUv-vec2(px.x,0)).rgb+texture2D(t,vUv+vec2(0,px.y)).rgb+texture2D(t,vUv-vec2(0,px.y)).rgb)*2.;
 s+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(s/16.*k+texture2D(t2,vUv).rgb,1.); }`;
const FIN=`${COMMON}
uniform sampler2D tS; uniform sampler2D tV; uniform sampler2D tB; uniform vec2 uHalf; uniform float uTime; uniform float uFlr; uniform float uExp; uniform vec3 uFogC; uniform vec3 uTint; uniform float uSat; uniform float uGrain; uniform float uVig; uniform float uHurt; uniform float uFade; uniform float uMoon; uniform float uFlash; uniform float uLift; uniform float uDay; uniform sampler2D tE; uniform vec2 uPx; uniform sampler2D tR; uniform mat4 uP; uniform float uMir; uniform vec4 uRif; uniform float uTr; uniform float uQk;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
// Neutral film curve: straight middle, soft shoulder, toe that keeps detail in the shadows.
vec3 film(vec3 x){ const float P=1.,a=1.02,m=.20,l=.38,c=1.32,b=0.; float l0=(P-m)*l/a,S0=m+l0,S1=m+a*l0,C2=a*P/(P-S1),CP=-C2/P; vec3 w0=1.-smoothstep(vec3(0.),vec3(m),x),w2=step(vec3(m+l0),x),w1=1.-w0-w2; return m*pow(max(x,0.)/m,vec3(c))*w0+(m+a*(x-m))*w1+(P-(P-S1)*exp(CP*(x-S0)))*w2; }
vec3 sq(vec3 c,float e){c=max(c,0.)*e;return c/(1.+max(c.r,max(c.g,c.b)));}
void main(){
  vec2 V=vUv,c=V-.5; float r2=dot(c,c);
  if(uRif.w>0.){ vec2 d=(V-uRif.xy)*vec2(uPx.y/uPx.x,1.); d.x*=1.9; float r=length(d)/uRif.z; if(r<1.){ float k=smoothstep(1.,.62,r)*smoothstep(.34,.55,r); V+=(V-uRif.xy)*-k*(uRif.w*6.)*(.85+.15*sin(r*22.-uTime*5.)); } } // the air is bent round a rift
  if(uTr>0.){ float r=length(c),a=uTr*uTr*(.9-r)*1.6; vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*c*(1.-.45*uTr*uTr)*(1.+.03*uTr*sin(r*42.-uTime*14.)); V=.5+q; }
  #ifdef LITE
  vec3 s=texture2D(tS,V).rgb;
  #else
  vec2 ca=c*r2*.004*(1.-uDay); vec3 s=vec3(texture2D(tS,V+ca).r,texture2D(tS,V).g,texture2D(tS,V-ca).b);
  #endif
  float dz=texture2D(tDepth,V).r;
  if(uQk>.5){ // quick smoothing: finds the direction of an edge from four corners and blends along it
    vec3 r_=vec3(.2126,.7152,.0722); float xe=mix(1.,texture2D(tE,vec2(.5)).r,uDay)*uExp; vec2 o=uPx*.5;
    #define TQ(q) sq(texture2D(tS,q).rgb,xe)
    vec3 m=sq(s,xe),a=TQ(V-o),b=TQ(V+vec2(o.x,-o.y)),c_=TQ(V+vec2(-o.x,o.y)),d=TQ(V+o); float lm=dot(m,r_),la=dot(a,r_),lb=dot(b,r_),lc=dot(c_,r_),ld=dot(d,r_),mn=min(lm,min(min(la,lb),min(lc,ld))),mx=max(lm,max(max(la,lb),max(lc,ld)));
    if(mx-mn>max(.045,mx*.15)){ vec2 g=vec2((lc+ld)-(la+lb),(la+lc)-(lb+ld)); g=clamp(g/(min(abs(g.x),abs(g.y))+max((la+lb+lc+ld)*.03125,.0078)),-6.,6.)*uPx;
      vec3 A=.5*(TQ(V-g*.16667)+TQ(V+g*.16667)),B=A*.5+.25*(TQ(V-g*.5)+TQ(V+g*.5)); float l=dot(B,r_); m=l<mn||l>mx?A:B; }
    else { // no edge here: the picture is drawn smaller than the screen, so it is stretched with a curve that keeps detail (not the soft built-in one), then sharpened
      vec2 z=1./uPx,p=V*z,t0=floor(p-.5)+.5,f=p-t0,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),wc=w1+w2,pc=(t0+w2/wc)*uPx,p0=(t0-1.)*uPx,p3=(t0+2.)*uPx;
      vec3 k=TQ(vec2(pc.x,p0.y))*wc.x*w0.y+TQ(vec2(p0.x,pc.y))*w0.x*wc.y+TQ(pc)*wc.x*wc.y+TQ(vec2(p3.x,pc.y))*w3.x*wc.y+TQ(vec2(pc.x,p3.y))*wc.x*w3.y; k/=wc.x*w0.y+w0.x*wc.y+wc.x*wc.y+w3.x*wc.y+wc.x*w3.y;
      vec3 lo=min(m,min(min(a,b),min(c_,d))),hi=max(m,max(max(a,b),max(c_,d))),e=(hi-lo)*.35; m=clamp(k+(k-(a+b+c_+d)*.25)*.9,max(lo-e,vec3(0.)),min(hi+e,vec3(.999))); }
    s=m/max(1.-max(m.r,max(m.g,m.b)),.004)/xe; }
  else { // sharpen, held between the neighbours so edges don't ring
    vec3 n1=texture2D(tS,V+vec2(uPx.x,0)).rgb,n2=texture2D(tS,V-vec2(uPx.x,0)).rgb,n3=texture2D(tS,V+vec2(0,uPx.y)).rgb,n4=texture2D(tS,V-vec2(0,uPx.y)).rgb; vec3 mn=min(min(n1,n2),min(n3,n4)),mx=max(max(n1,n2),max(n3,n4)); s=clamp(s+(s-(n1+n2+n3+n4)*.25)*.22,min(mn,s),max(mx,s)); }
  #ifndef LITE
  if(uMir+uFlr>.02&&dz<1.){ float wa=(texture2D(tS,V).a-1.)*max(uMir,uFlr); if(wa>.02){ // wet ground mirrors the street: a short search through the depth picture
    vec3 p=vpos(V,dz),V=normalize(p),w=(uCW*vec4(p,1.)).xyz; float k=min(1.,6./-p.z); vec2 a=w.xz*7.; k*=k*(1.-uFlr); vec3 n=normalize(vec3(.007*sin(a.x*1.3+a.y+uTime*3.)*k*wa,1.,.007*sin(a.y*1.7-a.x+uTime*2.6)*k*wa)); n=transpose(mat3(uCW))*n;
    vec3 r=reflect(V,n); float F=.04+.96*pow(1.-max(dot(-V,n),0.),5.),t=.12+.04*-p.z,st=t,pt=0.; vec2 hu=vec2(-1.); st*=.94+.12*h(gl_FragCoord.xy);
    for(int i=0;i<34;i++){ vec3 q=p+r*t; vec4 c4=uP*vec4(q,1.); vec2 u=c4.xy/c4.w*.5+.5; if(c4.w<=0.||u.x<0.||u.x>1.||u.y>1.||u.y<0.)break; float d=texture2D(tDepth,u).r,z=vpos(u,d).z; if(d<1.&&q.z<z-.02&&q.z>z-max(1.1,st*2.6)){ float lo=pt,hi=t; for(int j=0;j<5;j++){ float m=(lo+hi)*.5; q=p+r*m; c4=uP*vec4(q,1.); u=c4.xy/c4.w*.5+.5; if(q.z<vpos(u,texture2D(tDepth,u).r).z)hi=m; else lo=m; } hu=u; break; } pt=t; st*=1.18; t+=st; }
    { // what the picture does not show is taken as the grey sky, so the mirror has no edges
      float hit=step(0.,hu.x),e=hit*smoothstep(0.,.18,min(hu.x,1.-hu.x))*smoothstep(0.,.30,1.-hu.y)*(1.-.6*smoothstep(25.,60.,t)),f=min(.94,F*2.3+.06)*wa; vec3 c=vec3(0.);
      if(e>.01){ float sp_=(.010+.050*(1.-wa))*(1.+.4*h(gl_FragCoord.yx)); for(int j=0;j<7;j++){float o=float(j)-3.; c+=min(texture2D(tR,clamp(hu+vec2(0.,o*sp_*.5),.002,.998)).rgb,vec3(6.));} c/=7.; }
      if(uFlr>.5){s=s*(1.-.6*f*e)+c*f*e;}else{c=mix(uFogC*.86,c,e); s=max(s-uFogC*f*.85,s*(1.-.75*f))+c*f;} } } }
  #endif
  #ifdef LITE
  float ao=1.; vec4 v=vec4(0.);
  #else
  vec4 v=texture2D(tV,V); float ao=v.a,wt=1.; float z0=-vpos(V,dz).z;
  for(int i=0;i<8;i++){ vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*1.3; vec2 uv=V+o/uHalf; float z=-vpos(uv,texture2D(tDepth,uv).r).z; float w=exp(-abs(z-z0)*8./(1.+z0*.12)); vec4 q=texture2D(tV,uv); ao+=q.a*w; wt+=w; v.rgb+=q.rgb; }
  v.rgb/=9.; ao/=wt;
  #endif
  float ex=mix(1.,texture2D(tE,vec2(.5)).r,uDay); float lm=dot(s,vec3(.2126,.7152,.0722))*ex; if(dz>=1.)ao=1.;
  s*=mix(vec3(1.),mix(vec3(ao),vec3(1.),vec3(.10,.07,.05)*(1.-ao)),mix(.85,.95*(1.-.55*smoothstep(.25,.9,lm)),uDay)); s+=v.rgb; 
  #ifndef LITE
  s=mix(s,texture2D(tB,V).rgb*.2,mix(.085,.014,uDay));
  #endif
 
  s*=ex*uExp*(1.-uVig*smoothstep(.08,.62,r2)); s+=uFlash*vec3(1.,.97,.9);
  float l=dot(s,vec3(.2126,.7152,.0722)); s=mix(vec3(l),s,uSat)*uTint;
  if(uDay>.5){ // leaves are more olive than the light alone makes them, and shade is deep
    float gk=clamp((s.g-max(s.r,s.b))/max(s.g,1e-4)*2.4,0.,1.); s=mix(s,l*vec3(1.08,1.03,.66),gk*.58); s=.22*pow(max(s,0.)/.22,vec3(1.12)); }
  s=uDay>.5?film(s):aces(s); s+=uLift*vec3(.6,.75,1.)*(1.-s);
  s=mix(s,vec3(dot(s,vec3(.33)))*vec3(1.,.12,.08),uHurt*smoothstep(.0,.5,r2+.12));
  s=pow(max(s,0.),vec3(1./2.2)); s+=(h(gl_FragCoord.xy+fract(uTime)*311.)-.5)*uGrain*(1.-.75*min(l,1.));
  if(uTr>0.)s=mix(s,vec3(.93,.86,1.),smoothstep(.55,1.,uTr-.55*r2*(1.-uTr)));
  gl_FragColor=vec4(s*uFade,1.); }`;

export class Post{
  constructor(R,low){
    this.R=R; this.low=low; this.type=THREE.HalfFloatType; this.maxS=4; this.n=0; this.sc=new THREE.Scene(); this.cam=new THREE.Camera();
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
    this.q=new THREE.Mesh(g); this.q.frustumCulled=false; this.sc.add(this.q);
    const cam={tDepth:{value:null},uPI:{value:new THREE.Matrix4()},uCW:{value:new THREE.Matrix4()},uCam:{value:new THREE.Vector3()},uP:{value:new THREE.Matrix4()}}; this.c=cam;
    const M=(fs,u,defines={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,defines,toneMapped:false});
    this.volU={...cam,uL0:U.uL0,uL1:U.uL1,uL2:U.uL2,uL3:U.uL3,uL4:U.uL4,uTime:U.uTime,uFlP:{value:new THREE.Vector3()},uFlD:{value:new THREE.Vector3()},uFlC:{value:new THREE.Vector4()},uHaze:{value:.02},uHazeIn:{value:.004},uRes:{value:new THREE.Vector2()},uShaft:{value:new THREE.Vector4()},uShaftC:{value:new THREE.Vector3()},tSh:{value:null},uShM:{value:new THREE.Matrix4()},uShS:U.uSunD,uGod:{value:new THREE.Vector4()}};
    this.vol=M(VOL,this.volU); this.volAO=M(VOL,this.volU,{AO:1}); this.volD=M(VOL,this.volU,{DAY:1}); this.volDAO=M(VOL,this.volU,{AO:1,DAY:1});
    this.down=M(DOWN,{t:{value:null},px:{value:new THREE.Vector2()},first:{value:0},uCap:{value:40}});
    this.ex={at:1,ad:1,key:.2,lo:1,hi:1,dt:0,snap:1}; this.expo=M(EXPO,{t:{value:null},tP:{value:null},uE:{value:new THREE.Vector4()},uF:{value:new THREE.Vector2(1,1)},uK:{value:1}}); const eo={type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false}; this.rE=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,eo)); this.ei=0; this.day=false;
    this.up=M(UP,{t:{value:null},t2:{value:null},px:{value:new THREE.Vector2()},k:{value:1}});
    this.fu={...cam,tS:{value:null},tV:{value:null},tB:{value:null},uHalf:{value:new THREE.Vector2()},uTime:U.uTime,uExp:{value:1},uFlr:{value:0},uFogC:U.uFogC,uTint:{value:new THREE.Vector3(.98,1,1.05)},uSat:{value:.94},uGrain:{value:.028},uVig:{value:.55},uHurt:{value:0},uFade:{value:1},uMoon:{value:1},uFlash:{value:0},uLift:{value:0},uDay:{value:0},tE:{value:null},uPx:{value:new THREE.Vector2()},tR:{value:null},uMir:{value:0},uRif:{value:new THREE.Vector4()},uTr:{value:0},uQk:{value:0}};
    this.fin=M(FIN,this.fu); this.finL=M(FIN,this.fu,{LITE:1}); this.ao=true; this.samples=4; this.levels=5;
  }
  size(w,h){ w=Math.max(16,w|0);h=Math.max(16,h|0); if(this.w===w&&this.h===h&&this.s===this.samples)return; this.w=w;this.h=h;this.s=this.samples; this.dispose();
    const HF=this.type,o={type:HF,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false};
    const dt=new THREE.DepthTexture(w,h,THREE.UnsignedIntType); dt.minFilter=dt.magFilter=THREE.NearestFilter;
    this.rS=new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:true,depthTexture:dt,samples:Math.min(this.maxS,this.samples)});
    this.rV=new THREE.WebGLRenderTarget(w>>1,h>>1,o); this.rB=[];this.rU=[];
    let a=w>>1,b=h>>1; for(let i=0;i<this.levels&&Math.min(a,b)>8;i++){this.rB.push(new THREE.WebGLRenderTarget(a,b,o));this.rU.push(new THREE.WebGLRenderTarget(a,b,o));a>>=1;b>>=1;}
  }
  // Draws a known colour at a known depth the way the picture is drawn and reads it back. Some browsers accept smoothed
  // or half-float buffers and then draw nothing into them: step down until it works. Returns what was given up.
  check(){
    const R=this.R,out=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false}),u={t:{value:null},d:{value:null}},px=new Uint8Array(64),
      A=new THREE.ShaderMaterial({vertexShader:'void main(){gl_Position=vec4(position.xy,.2,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(2.,.5,.25,1.);}',depthFunc:THREE.AlwaysDepth,toneMapped:false}),
      B=new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:'varying vec2 vUv;uniform sampler2D t;uniform highp sampler2D d;void main(){vec4 c=texture2D(t,vUv);gl_FragColor=vec4(c.r*.25,c.g,texture2D(d,vUv).r,1.);}',uniforms:u,depthTest:false,depthWrite:false,toneMapped:false}),near=(a,b)=>Math.abs(a-b)<14;
    const go=(type,samples)=>{const dt=new THREE.DepthTexture(16,16,THREE.UnsignedIntType);dt.minFilter=dt.magFilter=THREE.NearestFilter;const rt=new THREE.WebGLRenderTarget(16,16,{type,samples,depthTexture:dt,depthBuffer:true});R.setRenderTarget(rt);R.setClearColor(0,1);R.clear();this.pass(A,rt);u.t.value=rt.texture;u.d.value=dt;this.pass(B,out);px.fill(0);R.readRenderTargetPixels(out,0,0,4,4,px);dt.dispose();rt.dispose();return near(px[20],type===THREE.HalfFloatType?127:64)&&near(px[21],127)&&near(px[22],153);};
    let r='';try{if(!go(this.type,this.low?2:4)){this.maxS=0;r='smoothing';if(!go(this.type,0)){this.type=THREE.UnsignedByteType;r='bright colours';}}}catch(e){this.maxS=0;r=String(e.message||e);}
    R.setRenderTarget(null);out.dispose();A.dispose();B.dispose();return r;}
  // the picture with the water in it, only while some is in view
  pool(){return this.rF?.width===this.w&&this.rF.height===this.h?this.rF:(this.rF?.depthTexture?.dispose(),this.rF?.dispose(),this.rF=new THREE.WebGLRenderTarget(this.w,this.h,{type:this.type,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthTexture:Object.assign(new THREE.DepthTexture(this.w,this.h,THREE.UnsignedIntType),{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter}),depthBuffer:true}));}
  dispose(){for(const r of[this.rS,this.rV,...(this.rB||[]),...(this.rU||[])])if(r){r.depthTexture?.dispose();r.dispose();}}
  pass(m,rt){this.q.material=m;this.R.setRenderTarget(rt);this.R.render(this.sc,this.cam);}
  render(scene,camera){
    const R=this.R,c=this.c; R.setRenderTarget(this.rS);R.setClearColor(0,1); // cleared by three after the shadows are drawn: a phone would otherwise put the picture aside and fetch it back
    const ac=R.autoClear;R.autoClear=true;R.render(scene,camera);R.autoClear=ac; this.info={calls:R.info.render.calls,tris:R.info.render.triangles};const lite=(this.low||this.bare)&&this.day&&!this.ao;
    c.tDepth.value=this.rS.depthTexture;c.uPI.value.copy(camera.projectionMatrixInverse);c.uP.value.copy(camera.projectionMatrix);c.uCW.value.copy(camera.matrixWorld);c.uCam.value.setFromMatrixPosition(camera.matrixWorld);
    let S=this.rS;if(this.water?.prepare(camera)){S=this.pool();this.water.draw(R,camera,this.rS,S);c.tDepth.value=S.depthTexture;} // haze and shade then end at the water, not on its bed
    this.volU.uRes.value.set(this.w,this.h); if(!lite)this.pass(this.day?(this.ao?this.volDAO:this.volD):this.ao?this.volAO:this.vol,this.rV);
    this.ex.wait=(this.ex.wait||0)+this.ex.dt; const meter=!lite||this.ex.snap||this.n++%4===0; // the eye adapts slowly: phones look at the brightness every 4th frame
    let src=S,sw=this.w,sh=this.h; if(meter)this.rB.forEach((t,i)=>{if(lite&&!(i&1)||lite&&i>3)return;const u=this.down.uniforms;u.t.value=src.texture;u.px.value.set(.75/sw,.75/sh);u.first.value=i?0:1;u.uCap.value=this.day?14:40;this.pass(this.down,t);src=t;sw=t.width;sh=t.height;});
    if(meter){ const e=this.ex,u=this.expo.uniforms,a=this.rE[this.ei],b=this.rE[this.ei^=1]; u.t.value=this.rB[Math.min(3,this.rB.length-1)].texture; u.tP.value=a.texture; u.uE.value.set(e.key,e.lo,e.hi,e.cap||3.2); u.uF.value.set(e.at,e.ad); u.uK.value=e.snap?1:1-Math.exp(-e.wait*1.6); e.snap=e.wait=0; this.pass(this.expo,b); this.fu.tE.value=b.texture; }
    let up=this.rB[this.rB.length-1]; if(!lite)for(let i=this.rB.length-2;i>=0;i--){const u=this.up.uniforms;u.t.value=up.texture;u.t2.value=this.rB[i].texture;u.px.value.set(1/up.width,1/up.height);this.pass(this.up,this.rU[i]);up=this.rU[i];}
    const f=this.fu;f.uQk.value=this.quick?1:0;f.tS.value=S.texture;f.tV.value=this.rV.texture;f.tB.value=up.texture;f.tR.value=this.rB[0].texture;f.uMir.value=(this.day||U.uRealm.value.x>0)&&U.uWet.value>.3&&this.type===THREE.HalfFloatType?Math.min(1,(U.uWet.value-.3)*2):0;f.uFlr.value=this.mirror&&U.uIndoor.value>.5&&this.type===THREE.HalfFloatType?1:0;f.uPx.value.set(1/this.w,1/this.h);f.uHalf.value.set(this.w>>1,this.h>>1);this.pass(lite?this.finL:this.fin,this.trip?.rt()||null);this.trip?.draw();
  }
}
