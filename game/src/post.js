// Post chain: scene (HDR, MSAA) -> half-res light haze + SSAO -> bloom -> tone map, grade, grain.
import * as THREE from 'three';
import {U,NL} from './shaders.js';

const VS='varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const COMMON=`precision highp float; varying vec2 vUv; uniform sampler2D tDepth; uniform mat4 uPI; uniform mat4 uCW; uniform vec3 uCam;
vec3 vpos(vec2 uv,float d){vec4 p=uPI*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}`;
const VOL=`${COMMON}
#define NL ${NL}
uniform vec4 uL0[NL]; uniform vec4 uL1[NL]; uniform vec4 uL2[NL]; uniform vec4 uL3[NL]; uniform vec4 uL4[NL];
uniform vec3 uFlP; uniform vec3 uFlD; uniform vec4 uFlC; uniform float uHaze; uniform float uTime; uniform vec2 uRes; uniform mat4 uP; uniform float uHazeIn;
float hs(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=vec4(0,57,113,170)+dot(i,vec3(1,57,113));vec4 s=fract(sin(a)*43758.5453),t=fract(sin(a+1.)*43758.5453);vec4 m=mix(s,t,f.x);vec2 n=mix(m.xz,m.yw,f.y);return mix(n.x,n.y,f.z);}
#define ST 5
void main(){
  float dz=texture2D(tDepth,vUv).r; vec3 vp=vpos(vUv,dz); float tm=min(length(vp),140.); vec3 rd=normalize((uCW*vec4(normalize(vp),0.)).xyz);
  vec3 sum=vec3(0.); float dj=hs(gl_FragCoord.xy);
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
  float ao=1.;
  #ifdef AO
  { float z=-vp.z; if(dz<1.){ vec3 dx=dFdx(vp),dy=dFdy(vp);
    vec2 px=1./uRes; vec3 r=vpos(vUv+vec2(px.x,0),texture2D(tDepth,vUv+vec2(px.x,0)).r)-vp,l=vp-vpos(vUv-vec2(px.x,0),texture2D(tDepth,vUv-vec2(px.x,0)).r),u=vpos(vUv+vec2(0,px.y),texture2D(tDepth,vUv+vec2(0,px.y)).r)-vp,d=vp-vpos(vUv-vec2(0,px.y),texture2D(tDepth,vUv-vec2(0,px.y)).r);
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d)); float rad=.55,occ=0.; float a0=dj*6.2832;
    for(int i=0;i<9;i++){ float fi=(float(i)+.5)/9.,a=a0+float(i)*2.39996,rr=rad*sqrt(fi); vec2 uv=vUv+vec2(cos(a),sin(a))*rr/z*vec2(uP[0][0],uP[1][1])*.5; float sd=texture2D(tDepth,uv).r; vec3 v=vpos(uv,sd)-vp; float vv=dot(v,v); occ+=max(0.,dot(v,n)-.012*z*.25-.008)/(vv+.02)*smoothstep(rad*rad*2.,0.,vv); }
    ao=clamp(1.-occ/9.*1.15,0.,1.); } }
  #endif
  gl_FragColor=vec4(sum,ao);
}`;
const DOWN=`precision highp float; varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float first;
void main(){ vec3 a=texture2D(t,vUv+px*vec2(-1,-1)).rgb,b=texture2D(t,vUv+px*vec2(1,-1)).rgb,c=texture2D(t,vUv+px*vec2(-1,1)).rgb,d=texture2D(t,vUv+px).rgb;
 if(first>.5){ // Karis weighting stops single bright pixels from flickering
  float wa=1./(1.+max(a.r,max(a.g,a.b))),wb=1./(1.+max(b.r,max(b.g,b.b))),wc=1./(1.+max(c.r,max(c.g,c.b))),wd=1./(1.+max(d.r,max(d.g,d.b)));
  gl_FragColor=vec4(min((a*wa+b*wb+c*wc+d*wd)/(wa+wb+wc+wd),vec3(40.)),1.); } else gl_FragColor=vec4((a+b+c+d)*.25,1.); }`;
const UP=`precision highp float; varying vec2 vUv; uniform sampler2D t; uniform sampler2D t2; uniform vec2 px; uniform float k;
void main(){ vec3 s=texture2D(t,vUv).rgb*4.; s+=(texture2D(t,vUv+vec2(px.x,0)).rgb+texture2D(t,vUv-vec2(px.x,0)).rgb+texture2D(t,vUv+vec2(0,px.y)).rgb+texture2D(t,vUv-vec2(0,px.y)).rgb)*2.;
 s+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+vec2(px.x,-px.y)).rgb+texture2D(t,vUv+vec2(-px.x,px.y)).rgb; gl_FragColor=vec4(s/16.*k+texture2D(t2,vUv).rgb,1.); }`;
const FIN=`${COMMON}
uniform sampler2D tS; uniform sampler2D tV; uniform sampler2D tB; uniform vec2 uHalf; uniform float uTime; uniform float uExp; uniform vec3 uFogC; uniform vec3 uTint; uniform float uSat; uniform float uGrain; uniform float uVig; uniform float uHurt; uniform float uFade; uniform float uMoon; uniform float uFlash; uniform float uLift;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 aces(vec3 v){ v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v; vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
void main(){
  vec2 c=vUv-.5; float r2=dot(c,c); vec2 ca=c*r2*.004;
  vec3 s=vec3(texture2D(tS,vUv+ca).r,texture2D(tS,vUv).g,texture2D(tS,vUv-ca).b);
  float dz=texture2D(tDepth,vUv).r;
  if(dz>=1.){ vec3 rd=normalize((uCW*vec4(vpos(vUv,1.),0.)).xyz); float hz=exp(-max(rd.y,0.)*5.); s=uFogC*(.35+.65*hz);
    vec2 g=rd.xz/(rd.y+.25)*90.; vec2 id=floor(g); float st=h(id); if(rd.y>.05&&st>.992) s+=uMoon*vec3(.8,.9,1.)*smoothstep(.3,.0,length(fract(g)-.5))*(st-.992)*9.*smoothstep(.05,.4,rd.y); }
  vec4 v=texture2D(tV,vUv); float ao=v.a,wt=1.; float z0=-vpos(vUv,dz).z;
  for(int i=0;i<8;i++){ vec2 o=vec2(float(i%3)-1.,float(i/3)-1.)*1.3; vec2 uv=vUv+o/uHalf; float z=-vpos(uv,texture2D(tDepth,uv).r).z; float w=exp(-abs(z-z0)*8.); vec4 q=texture2D(tV,uv); ao+=q.a*w; wt+=w; v.rgb+=q.rgb; }
  v.rgb/=9.; ao/=wt;
  s*=mix(1.,ao,.85); s+=v.rgb; s=mix(s,texture2D(tB,vUv).rgb*.2,.085);
  s*=uExp*(1.-uVig*smoothstep(.08,.62,r2)); s+=uFlash*vec3(1.,.97,.9);
  float l=dot(s,vec3(.2126,.7152,.0722)); s=mix(vec3(l),s,uSat)*uTint;
  s=aces(s); s+=uLift*vec3(.6,.75,1.)*(1.-s);
  s=mix(s,vec3(dot(s,vec3(.33)))*vec3(1.,.12,.08),uHurt*smoothstep(.0,.5,r2+.12));
  s=pow(max(s,0.),vec3(1./2.2)); s+=(h(gl_FragCoord.xy+fract(uTime)*311.)-.5)*uGrain*(1.-.75*min(l,1.));
  gl_FragColor=vec4(s*uFade,1.); }`;

export class Post{
  constructor(R){
    this.R=R; this.sc=new THREE.Scene(); this.cam=new THREE.Camera();
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
    this.q=new THREE.Mesh(g); this.q.frustumCulled=false; this.sc.add(this.q);
    const cam={tDepth:{value:null},uPI:{value:new THREE.Matrix4()},uCW:{value:new THREE.Matrix4()},uCam:{value:new THREE.Vector3()},uP:{value:new THREE.Matrix4()}}; this.c=cam;
    const M=(fs,u,defines={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:u,depthTest:false,depthWrite:false,defines,toneMapped:false});
    this.volU={...cam,uL0:U.uL0,uL1:U.uL1,uL2:U.uL2,uL3:U.uL3,uL4:U.uL4,uTime:U.uTime,uFlP:{value:new THREE.Vector3()},uFlD:{value:new THREE.Vector3()},uFlC:{value:new THREE.Vector4()},uHaze:{value:.02},uHazeIn:{value:.004},uRes:{value:new THREE.Vector2()}};
    this.vol=M(VOL,this.volU); this.volAO=M(VOL,this.volU,{AO:1});
    this.down=M(DOWN,{t:{value:null},px:{value:new THREE.Vector2()},first:{value:0}});
    this.up=M(UP,{t:{value:null},t2:{value:null},px:{value:new THREE.Vector2()},k:{value:1}});
    this.fu={...cam,tS:{value:null},tV:{value:null},tB:{value:null},uHalf:{value:new THREE.Vector2()},uTime:U.uTime,uExp:{value:1},uFogC:U.uFogC,uTint:{value:new THREE.Vector3(.98,1,1.05)},uSat:{value:.94},uGrain:{value:.028},uVig:{value:.55},uHurt:{value:0},uFade:{value:1},uMoon:{value:1},uFlash:{value:0},uLift:{value:0}};
    this.fin=M(FIN,this.fu); this.ao=true; this.samples=4; this.levels=5;
  }
  size(w,h){ w=Math.max(16,w|0);h=Math.max(16,h|0); if(this.w===w&&this.h===h&&this.s===this.samples)return; this.w=w;this.h=h;this.s=this.samples; this.dispose();
    const HF=THREE.HalfFloatType,o={type:HF,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false};
    const dt=new THREE.DepthTexture(w,h,THREE.UnsignedIntType); dt.minFilter=dt.magFilter=THREE.NearestFilter;
    this.rS=new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:true,depthTexture:dt,samples:this.samples});
    this.rV=new THREE.WebGLRenderTarget(w>>1,h>>1,o); this.rB=[];this.rU=[];
    let a=w>>1,b=h>>1; for(let i=0;i<this.levels&&Math.min(a,b)>8;i++){this.rB.push(new THREE.WebGLRenderTarget(a,b,o));this.rU.push(new THREE.WebGLRenderTarget(a,b,o));a>>=1;b>>=1;}
  }
  dispose(){for(const r of[this.rS,this.rV,...(this.rB||[]),...(this.rU||[])])if(r){r.depthTexture?.dispose();r.dispose();}}
  pass(m,rt){this.q.material=m;this.R.setRenderTarget(rt);this.R.render(this.sc,this.cam);}
  render(scene,camera){
    const R=this.R,c=this.c; R.setRenderTarget(this.rS);R.setClearColor(0,1);R.clear();R.render(scene,camera); this.info={calls:R.info.render.calls,tris:R.info.render.triangles};
    c.tDepth.value=this.rS.depthTexture;c.uPI.value.copy(camera.projectionMatrixInverse);c.uP.value.copy(camera.projectionMatrix);c.uCW.value.copy(camera.matrixWorld);c.uCam.value.setFromMatrixPosition(camera.matrixWorld);
    this.volU.uRes.value.set(this.w,this.h); this.pass(this.ao?this.volAO:this.vol,this.rV);
    let src=this.rS,sw=this.w,sh=this.h; this.rB.forEach((t,i)=>{const u=this.down.uniforms;u.t.value=src.texture;u.px.value.set(.75/sw,.75/sh);u.first.value=i?0:1;this.pass(this.down,t);src=t;sw=t.width;sh=t.height;});
    let up=this.rB[this.rB.length-1]; for(let i=this.rB.length-2;i>=0;i--){const u=this.up.uniforms;u.t.value=up.texture;u.t2.value=this.rB[i].texture;u.px.value.set(1/up.width,1/up.height);this.pass(this.up,this.rU[i]);up=this.rU[i];}
    const f=this.fu;f.tS.value=this.rS.texture;f.tV.value=this.rV.texture;f.tB.value=up.texture;f.uHalf.value.set(this.w>>1,this.h>>1);this.pass(this.fin,null);
  }
}
