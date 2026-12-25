// Open water: the lake, the creeks and the lagoons. It is drawn after everything solid into a copy of the picture, so it can
// look at what lies behind it: the bed bends and takes on colour with depth, the shore and the trees are found in the picture
// for the mirror image, and what stands in front hides it. From below the same surface shows the world above through a round
// window. swim() keeps breath, bubbles and the dull sound under water; ripple(x,z,s) lets a ring run out from a point.
import * as THREE from 'three';
import {U,patch,STARS} from './shaders.js';
const {sin,cos,abs,min,max,PI,hypot,random,exp}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),V3=THREE.Vector3;
export // the open sea beyond the map: four big sheets round the one with the shore in it
const plate=(x,y,q)=>{const P=[],I=[],H=q.half,F=q.far,z=q.z,b=(x0,x1,z0,z1)=>{const n=8,o=P.length/3;for(let i=0;i<=n;i++)for(let j=0;j<=n;j++)P.push(x0+(x1-x0)*i/n,y,z0+(z1-z0)*j/n);for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=o+i*(n+1)+j;I.push(a,a+1,a+n+1,a+n+1,a+1,a+n+2);}};b(-F,F,z+H,z+F);b(-F,-H,q.shore,z+H);b(H,F,q.shore,z+H);return[P,I];};
const NRIP=14;
// what the water takes away per metre (r,g,b), the colour it gives back, how high waves go, tree tops mirrored at the shore
const LOOK={
  lake:{sig:[.62,.34,.44],sca:[.030,.062,.050],wave:1,top:[12,.95]},
  sea:{sig:[.52,.22,.20],sca:[.018,.058,.066],wave:1.35,top:[.01,-1]}, // no wood on the far shore to mirror
  creek:{sig:[.55,.36,.50],sca:[.034,.050,.034],wave:.75,top:[12,.9]},
  blue:{sig:[.150,.052,.042],sca:[.014,.082,.108],wave:.5,top:[11,.95]},
  black:{sig:[.55,.74,1.25],sca:[.012,.014,.007],wave:.22,top:[14,1]},
  falls:{sig:[.46,.17,.20],sca:[.014,.050,.042],wave:.6,top:[12,.85]}};
const LIB=`
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
vec3 vpos(vec2 uv,float d){vec4 p=uPI*vec4(uv*2.-1.,d*2.-1.,1.);return p.xyz/p.w;}
vec3 skyR(vec3 d,float r){vec4 s=textureLod(uSkyT,vec2(atan(d.z,d.x)*.15915494+.5,.5+.5*sign(d.y)*sqrt(abs(d.y))),r*4.5);return mix(s.rgb,uCldR,s.a);}
// net of light that waves throw on the bed
float caus(vec2 q,float t){vec2 w=q*.62+vec2(vn(q*.21+t*.05),vn(q*.21+9.-t*.04))*2.6,p=mod(w,6.28318)-250.,i=p;float c=1.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(p.x/(sin(i.x+k)/.005),p.y/(cos(i.y+k)/.005)));}c=1.17-pow(c*.25,1.4);return pow(abs(c),8.);}
vec3 lit(){return uSkyU*.85+uSunC*(.16+.34*max(uSunD.y,0.))+uAmb;}
`;
const UNI=`precision highp float;uniform sampler2D tCol;uniform highp sampler2D tDepth;uniform mat4 uPI;uniform mat4 uCW;uniform mat4 uP;uniform vec3 uCam;uniform vec4 uRealm;uniform sampler2D uSkyT;uniform vec3 uCldR;uniform vec3 uSunD;uniform vec3 uSunC;uniform vec3 uSkyU;uniform vec3 uAmb;uniform vec3 uFogC;uniform vec3 uFogS;uniform float uFogD;uniform float uTime;uniform vec3 uSig;uniform vec3 uSca;uniform float uLvl;uniform vec2 uRes;`;
const FS=`${UNI}
uniform vec4 uRip[${NRIP}];uniform vec4 uLk;uniform vec2 uTop;uniform float uWave;uniform float uRain;uniform float uUnder;uniform vec4 uFoam;uniform vec3 uWind;uniform float uSnow;
varying vec3 vWP;varying vec2 vFl;
${LIB}
${STARS}
float W1(vec2 p,float t,float k1,float k2){return vn(p*.55+t*.35)*.46*k2+vn(p*1.45-t*.62+3.7)*.24*k2+vn(p*4.1+vec2(t,-t)*1.05)*.052*k1+vn(p*11.-vec2(t,t*.7)*1.8)*.012*k1;}
float HT(vec2 p,float t,float k1,float k2){
  #ifdef FLOW
  float a=fract(t*.31),b=fract(t*.31+.5);return mix(W1(p-vFl*a*3.2,t*.6,k1,k2),W1(p-vFl*b*3.2+31.,t*.6,k1,k2),abs(a*2.-1.));
  #else
  return W1(p,t,k1,k2);
  #endif
}
vec3 waves(vec2 p,float fd,out float ring){
  float t=uTime,k1=1.-smoothstep(10.,55.,fd),k2=1.-.72*smoothstep(35.,220.,fd),e=.045+.0016*fd,h=HT(p,t,k1,k2),calm=(.42+.8*smoothstep(.3,.75,vn(p*.045+t*.02)))*uWave;
  vec2 g=vec2(h-HT(p+vec2(e,0.),t,k1,k2),h-HT(p+vec2(0.,e),t,k1,k2))/e*.115*calm;ring=0.;
  for(int i=0;i<${NRIP};i++){vec4 r=uRip[i];float a=uTime-r.z;if(r.w<=0.||a<0.||a>5.)continue;vec2 d=p-r.xy;float l=length(d);if(l>a*1.5+1.2)continue;float f=l-a*1.15,q=r.w*exp(-a*.95)*exp(-f*f*(3.2/(.35+a*.5)))/(1.+l*.35);g+=d/max(l,.02)*cos(f*13.)*q*.55;ring+=q;}
  if(uRain>.02&&fd<40.)for(int k=0;k<2;k++){vec2 u=p*(k==0?2.6:3.7)+float(k)*5.3,id=floor(u);float s=h1(id+float(k)*17.),a=fract(uTime*1.3+s),z=floor(uTime*1.3+s);vec2 c=vec2(h1(id+z),h1(id+z*1.7+4.))*.6+.2,d=fract(u)-c;float l=length(d),f=l-a*.42;g+=d/max(l,.02)*cos(f*60.)*exp(-f*f*900.)*(1.-a)*.38*uRain*(1.-smoothstep(15.,40.,fd));}
  return normalize(vec3(g.x,1.,g.y));}
void main(){
  vec3 SC=uSca*(1.-.95*uRealm.x);
  vec2 uv=gl_FragCoord.xy/uRes;vec3 tv=vWP-uCam;float fd=length(tv);vec3 V=-tv/fd;float ring;vec3 n=waves(vWP.xz,fd,ring);
  float d0=texture2D(tDepth,uv).r;vec3 s0=(uCW*vec4(vpos(uv,d0),1.)).xyz;
  vec3 nv=mat3(transpose(uCW))*vec3(n.x,0.,n.z);vec3 L=lit();
  if(uUnder>.5){ // seen from below: a bright window straight up, the dark water mirrored round it
    vec3 R=refract(-V,-n,1.33);float c=max(dot(-V,n),0.),r0=.02,F=dot(R,R)<.01?1.:r0+(1.-r0)*pow(1.-clamp(sqrt(max(0.,1.-1.77*(1.-c*c))),0.,1.),5.);
    vec2 u=clamp(uv+nv.xy*.16,.002,.998);if(texture2D(tDepth,u).r<gl_FragCoord.z)u=uv;vec3 up=texture2D(tCol,u).rgb;up=mix(up,min(up,vec3(9.))*1.15,.5);
    vec3 back=SC*L*(.55+.6*caus(vWP.xz*.8,uTime*.6));vec3 T=exp(-uSig*fd);vec3 S=mix(SC,vec3(dot(SC,vec3(.33))),.22)*L*.26*mix(.35,1.5,smoothstep(-.7,.8,-V.y));float sh_=caus(vWP.xz*.55+n.xz*.6,uTime*.7);vec3 col=mix(up,back*(.5+1.6*sh_),F)*T+S*(1.-exp(-uSig*fd*1.2-fd*.05))+L*vec3(.10,.17,.17)*sh_*exp(-fd*.16)*c;gl_FragColor=vec4(col,1.);return;}
  float p0=length(s0-vWP);vec2 off=nv.xy*min(p0,1.6)*.42/max(fd,1.)*vec2(uRes.y/uRes.x,1.);vec2 u=clamp(uv+off,.001,.999);float d1=texture2D(tDepth,u).r;vec3 s1=(uCW*vec4(vpos(u,d1),1.)).xyz;
  if(d1<gl_FragCoord.z||s1.y>vWP.y+.02){u=uv;d1=d0;s1=s0;}
  float path=d1>=.99999?60.:length(s1-vWP),dp=clamp(vWP.y-s1.y,0.,30.);vec3 bed=texture2D(tCol,u).rgb;
  float day=clamp(dot(uSunC,vec3(.33))*max(uSunD.y,0.)*2.,0.,1.);if(dp>.04&&dp<9.&&fd<90.)bed*=1.+(caus(s1.xz+uSunD.xz/max(uSunD.y,.3)*dp*.7,uTime*.9)-.14)*2.4*day*smoothstep(.04,.6,dp)*exp(-dp*.22)*(1.-smoothstep(50.,90.,fd));
  vec3 T=exp(-uSig*(path+dp*.75)*1.);vec3 col=bed*T+SC*L*(1.-exp(-(uSig+.05)*(path+dp*.5)*1.15));
  // mirror image
  vec3 R=reflect(-V,n);R.y=abs(R.y)+.004;R=normalize(R);float F=.02+.98*pow(1.-clamp(dot(V,n),0.,1.),5.);F*=1.-.25*smoothstep(30.,160.,fd);
  vec3 sky=skyR(R,.04+.10*uWave*smoothstep(10.,120.,fd));vec2 q=(vWP.xz-uLk.xy)/uLk.zw,dv=R.xz/uLk.zw;float A=dot(dv,dv),B=dot(q,dv),C=dot(q,q)-1.3,TT=C<0.?(-B+sqrt(max(0.,B*B-A*C)))/max(A,1e-5):8.;
  vec2 hp=vWP.xz+R.xz*TT;float top=uTop.x*(.72+.75*vn(hp*.07)+.4*vn(hp*.31)),y=R.y/max(length(R.xz),.05)*TT,tr=(1.-smoothstep(top-2.5,top+1.5,y))*mix(1.,smoothstep(.35,.6,vn(hp*.05+3.)+uTop.y-.5),step(uTop.y,.8));
  vec3 leaf=mix(vec3(.026,.038,.014),vec3(.070,.092,.034),vn(vec2((hp.x+hp.y)*.4,y*.35)))*(uSkyU*.8+uSunC*.22+uAmb);vec3 env=mix(sky,leaf,tr*.96);float shut=tr;
  if(F>.03){vec3 p=(viewMatrix*vec4(vWP,1.)).xyz,r=mat3(viewMatrix)*R;float st=.10+.035*-p.z,t=st*(.7+.6*h1(gl_FragCoord.xy)),pt=0.;for(int i=0;i<26;i++){vec3 k=p+r*t;vec4 c4=uP*vec4(k,1.);vec2 w=c4.xy/c4.w*.5+.5;if(c4.w<=0.||w.x<0.||w.x>1.||w.y>1.||w.y<0.)break;float dd=texture2D(tDepth,w).r,z=vpos(w,dd).z;
      if(dd<1.&&z<-1.1&&k.z<z-.02&&k.z>z-max(1.4,st*2.8)){float lo=pt,hi=t;for(int j=0;j<5;j++){float m=(lo+hi)*.5;k=p+r*m;c4=uP*vec4(k,1.);w=c4.xy/c4.w*.5+.5;if(k.z<vpos(w,texture2D(tDepth,w).r).z)hi=m;else lo=m;}
        vec3 hw=(uCW*vec4(vpos(w,texture2D(tDepth,w).r),1.)).xyz;if(hw.y<vWP.y-.05)break;float e=smoothstep(0.,.07,min(w.x,1.-w.x))*smoothstep(0.,.08,1.-w.y);vec3 c=min(texture2D(tCol,w).rgb,vec3(7.));c=c*.5+min(texture2D(tCol,w+vec2(0.,2.5)/uRes).rgb,vec3(7.))*.25+min(texture2D(tCol,w-vec2(0.,2.5)/uRes).rgb,vec3(7.))*.25;env=mix(env,c,e);shut=mix(shut,1.,e);break;}
      pt=t;st*=1.23;t+=st;}}
  col=mix(col,env,F);
  if(uRealm.x>0.)col=mix(col,mix(deep(vec3(R.x,R.y+.25,R.z)),env,F*.45*shut),uRealm.x*smoothstep(.0,.35,dp)); // the other town's water is one deep shadow: it mirrors a night that is not overhead
  float gl=pow(max(dot(R,uSunD),0.),mix(900.,140.,smoothstep(5.,120.,fd)));col+=uSunC*gl*mix(7.,1.6,smoothstep(5.,120.,fd))*(1.-shut)*step(.01,uSunD.y);
  // foam where the fall comes down, a thin bright rim at the shore, crests of splashes
  if(uFoam.z>0.){float l=length((vWP.xz-uFoam.xy)*vec2(1.,1.)),a=smoothstep(uFoam.z,uFoam.z*.15,l),f=vn(vWP.xz*7.+vec2(uTime*1.7,-uTime))*.55+vn(vWP.xz*17.-uTime*2.1)*.45;col=mix(col,L*.62,smoothstep(.62,.30,f+ (1.-a)*.62)*a*.9);}
  col+=L*.10*min(ring,1.)*smoothstep(.985,.90,n.y);float ed=smoothstep(.07,.015,dp)*smoothstep(.0,.012,dp)*smoothstep(.45,.62,vn(vWP.xz*3.+uTime*.25));col=mix(col,L*.5,ed*.09*uWave*(1.-smoothstep(20.,50.,fd)));
  col=mix(texture2D(tCol,uv).rgb,col,smoothstep(.0,.045,min(p0,dp+.01)));
  float ff=exp(-uFogD*fd*fd/(fd+40.)),fs=pow(max(dot(-V,uSunD),0.),6.);col=mix(uFogC+uFogS*fs,min(col,vec3(48.)),ff);gl_FragColor=vec4(col,1.);}`;
const VS=`varying vec3 vWP;varying vec2 vFl;
#ifdef FLOW
attribute vec2 flow;
#endif
void main(){vec4 w=modelMatrix*vec4(position,1.);vWP=w.xyz;
#ifdef FLOW
vFl=flow;
#else
vFl=vec2(0.);
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;
// The picture so far with its depth. With the eye under water: colour lost with distance, light on the bed, shafts from above
const COPY=`${UNI}varying vec2 vUv;${LIB}
void main(){float d=texture2D(tDepth,vUv).r;gl_FragDepth=d;vec4 c=texture2D(tCol,vUv);
#ifdef UNDER
 vec2 u=vUv+vec2(sin(vUv.y*17.+uTime*1.1),cos(vUv.x*15.+uTime*.9))*.0014;c=texture2D(tCol,clamp(u,.001,.999));
 vec3 w=(uCW*vec4(vpos(vUv,d),1.)).xyz,r=w-uCam;float l=length(r);r/=l;vec3 L=lit();float dp=uLvl-w.y;
 {if(d>=1.)l=80.;else if(dp>0.)c.rgb*=1.+(caus(w.xz+uSunD.xz/max(uSunD.y,.3)*dp*.7,uTime*.9)-.12)*4.6*clamp(dot(uSunC,vec3(.33))*2.,0.,1.)*exp(-dp*.09)*exp(-l*.04);
  float dn=max(uLvl-uCam.y,0.);vec3 T=exp(-uSig*(l*.8+max(dp,0.)*.15));vec3 S=mix(uSca,vec3(dot(uSca,vec3(.33))),.22)*L*.26*mix(.35,1.5,smoothstep(-.7,.8,r.y))*exp(-uSig*dn*.35);c.rgb=c.rgb*T+S*(1.-exp(-uSig*l*1.2-l*.05));}
 { // shafts: the net of light followed down along the sun
  float m=min(min(l,16.),r.y>.01?(uLvl-uCam.y)/r.y:16.),a=0.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 sl=uSunD.xz/max(uSunD.y,.35);for(int i=0;i<11;i++){float t=m*(float(i)+j)/11.;vec3 p=uCam+r*t;float q=uLvl-p.y;vec2 g=p.xz+sl*q;float k=vn(g*1.7+uTime*.22)*vn(g*3.1-uTime*.30+7.);a+=smoothstep(.22,.62,k)*exp(-t*.10-q*.16);}
  c.rgb+=(uSca*2.2+.012)*uSunC*a/11.*m*.085*(.35+.9*pow(max(dot(r,uSunD),0.),3.));}
#endif
 gl_FragColor=c;}`;
const MISTF=`${UNI}varying vec2 vU;varying vec4 vC;varying vec3 vWP;${LIB}
void main(){vec2 uv=gl_FragCoord.xy/uRes;float z=-vpos(uv,texture2D(tDepth,uv).r).z,me=-(viewMatrix*vec4(vWP,1.)).z;vec2 q=vU*vec2(1.,.55);float n=vn(q*2.1+vC.xy+vec2(uTime*vC.z,0.))*.6+vn(q*4.7+vC.yx-vec2(uTime*vC.z*.6,uTime*.03))*.4;float a=smoothstep(1.,.15,dot(vU,vU)+(.5-n)*.9)*vC.w*(.35+n)*smoothstep(0.,1.6,z-me)*smoothstep(1.,5.,me)*smoothstep(0.,.55,vWP.y-uLvl);if(a<.004)discard;vec3 L=uSkyU*.62+uSunC*.05+uAmb;gl_FragColor=vec4(mix(uFogC,L,exp(-uFogD*me)),a);}`;
const FALLF=`${UNI}varying vec2 vU;varying vec3 vWP;${LIB}
void main(){float y=vU.y,x=vU.x*4.4;float v=y*2.6-uTime*2.4;float a=vn(vec2(x*2.3,v*.8))*.45+vn(vec2(x*6.1+3.,v*1.9))*.35+vn(vec2(x*15.,v*4.))*.2,e=smoothstep(1.,.62,abs(vU.x)+.35*vn(vec2(y*3.-uTime,vU.x>0.?1.:9.)));float k=smoothstep(.34,.72,a+y*.10);
 vec3 L=lit(),b=mix(uSca*L*1.2+texture2D(tCol,gl_FragCoord.xy/uRes+vec2(a-.5,0.)*.01).rgb*.45,L*.72,k*.85+.08);float o=e*mix(.55,.96,k)*smoothstep(0.,.05,y);gl_FragColor=vec4(b,o);}`;

export class Water{
  constructor(W,scene,T,ter,post){this.post0=post;
    this.W=W;this.T=T;this.scene=new THREE.Scene();this.scene.matrixWorldAutoUpdate=false;this.on=false;this.bodies=[];this.ri=0;this.low=0;this.t=0;
    this.rip=Array.from({length:NRIP},()=>new THREE.Vector4(0,0,-99,0));this.u={tCol:{value:null},tDepth:post.c.tDepth,uPI:post.c.uPI,uCW:post.c.uCW,uP:post.c.uP,uCam:post.c.uCam,uRes:{value:new THREE.Vector2()},uRip:{value:this.rip},uRain:{value:0},uUnder:{value:0},uSnow:U.uSnow,
      ...Object.fromEntries(['uSkyT','uCldR','uSunD','uSunC','uSkyU','uAmb','uFogC','uFogS','uFogD','uTime','uWind','uRealm'].map(k=>[k,U[k]]))};
    const vec=a=>({value:new V3(...a)}),mat=(look,lk,lvl,o={})=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,side:THREE.DoubleSide,depthWrite:true,toneMapped:false,defines:o.flow?{FLOW:1}:{},uniforms:{...this.u,uSig:vec(look.sig),uSca:vec(look.sca),uWave:{value:look.wave},uTop:{value:new THREE.Vector2(...look.top)},uLk:{value:new THREE.Vector4(...lk)},uLvl:{value:lvl},uFoam:{value:new THREE.Vector4(...(o.foam||[0,0,0,0]))}}});
    const add=(P,I,m,look,o={})=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));if(o.flow)g.setAttribute('flow',new THREE.Float32BufferAttribute(o.flow,2));g.setIndex(I);g.computeBoundingSphere();const e=new THREE.Mesh(g,m);this.scene.add(e);const b={m:e,look,...o,far:0};this.bodies.push(b);this.ask(scene,b,g);return e;};
    const sheet=(L,S,n,far)=>{const P=[],I=[],id=new Map(),v=(i,j)=>{const k=i*4096+j;let q=id.get(k);if(q===undefined){id.set(k,q=P.length/3);P.push(L.x+(i-n/2)*S,L.y,L.z+(j-n/2)*S);}return q;};for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(L.d(L.x+(i-n/2+.5)*S,L.z+(j-n/2+.5)*S)<far){const a=v(i,j),b=v(i+1,j),c=v(i,j+1),d=v(i+1,j+1);I.push(a,c,b,b,c,d);}return[P,I];};
    const L=T.lake,S=L.sea?LOOK.sea:LOOK.lake;if(L.sea){L.look=S;const q=L.sea;add(...sheet({...L,x:0,z:q.z},8,2*Math.ceil(q.half/8),8),mat(S,[L.x,L.z,L.rx,L.rz],L.y),S,{y:L.y});add(...plate(0,L.y,q),mat(S,[L.x,L.z,L.rx,L.rz],L.y),S,{y:L.y});}else if(!L.ice)add(...sheet(L,6,128,8),mat(LOOK.lake,[L.x,L.z,L.rx,L.rz],L.y),LOOK.lake,{y:L.y});
    const cm=mat(LOOK.creek,[0,0,30,30],0,{flow:1});for(const c of T.creeks){const P=[],I=[],F=[],n=c.pts.length;for(let i=0;i<n;i++){const a=c.pts[max(0,i-1)],b=c.pts[min(n-1,i+1)],p=c.pts[i],l=hypot(b[0]-a[0],b[2]-a[2])||1,w=c.w[i]/2+3.4,dx=(b[0]-a[0])/l,dz=(b[2]-a[2])/l;for(const k of[-1,-.5,0,.5,1]){P.push(p[0]+dz*w*k,p[1],p[2]-dx*w*k);const s=.55*(1-k*k*.8);F.push(dx*s,dz*s);}if(i<n-1)for(let j=0;j<4;j++){const k=i*5+j;I.push(k,k+1,k+5,k+1,k+6,k+5);}}add(P,I,cm.clone(),LOOK.creek,{flow:F,creek:1,pts:c.pts});const m=this.bodies.at(-1).m.material;for(const k in this.u)m.uniforms[k]=this.u[k];}
    for(const l of T.lagoons||[]){const f=l.fall,K=LOOK[l.id]||LOOK.falls;add(...sheet({...l},2,Math.ceil(l.r*1.35+4)&~1,2.6),mat(K,[l.x,l.z,l.r+3,l.r+3],l.y,{foam:f&&[f.q[0],f.q[1],3.1,0]}),K,{y:l.y,id:l.id});if(l.pads?.length)this.pads(scene,l);if(f)this.fall(l,f,ter,K);if(l.id!=='blue')this.mist(l,f);}
    const F=mat(LOOK.lake,[0,0,1,1],0).uniforms;this.cu={...this.u,uSig:F.uSig,uSca:F.uSca,uLvl:F.uLvl};const cp=d=>new THREE.ShaderMaterial({vertexShader:'varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:COPY,uniforms:this.cu,defines:d,depthFunc:THREE.AlwaysDepth,depthTest:true,depthWrite:true,toneMapped:false});this.copy=cp({});this.copyU=cp({UNDER:1});
    this.scene.updateMatrixWorld(true);this.fr=new THREE.Frustum();this.pm=new THREE.Matrix4();post.water=this;this.post=post;
  }
  // particles are drawn once more over the water, or they would seem to lie on the bed
  over(m){const o=new THREE.Mesh(m.geometry,m.material);o.frustumCulled=false;o.renderOrder=9;this.scene.add(o);}
  sprites(list,fs,o={}){const P=[],U2=[],C=[],I=[];for(const s of list){const k=P.length/3;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(s.x,s.y,s.z);U2.push(a,b);C.push(s.w,s.h,s.v??.03,s.a);}I.push(k,k+1,k+2,k,k+2,k+3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U2,2));g.setAttribute('aC',new THREE.Float32BufferAttribute(C,4));g.setIndex(I);g.computeBoundingSphere();g.boundingSphere.radius+=8;
    const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...this.u,uSig:{value:new V3()},uSca:{value:new V3()},uLvl:{value:o.y||0}},vertexShader:'attribute vec4 aC;varying vec2 vU;varying vec4 vC;varying vec3 vWP;void main(){vU=uv;vC=vec4(position.xz*.37,aC.z,aC.w);vec3 r=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]);r/=max(length(r),.01);vWP=position+r*uv.x*aC.x+vec3(0.,uv.y*aC.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.);}',fragmentShader:fs}));m.renderOrder=5;this.scene.add(m);return m;}
  mist(l,f){const L=[];if(f){for(let i=0;i<7;i++)L.push({x:f.q[0]+(random()-.5)*2.6,y:l.y+.5+random()*.9,z:f.q[1]+(random()-.5)*2.6,w:1.5+random()*1.2,h:.7+random()*.9,v:.25,a:.20});}else for(let i=0;i<20;i++){const a=i*2.4,q=l.r*Math.sqrt((i+.5)/20)*1.02;L.push({x:l.x+cos(a)*q,y:l.y+.42+random()*.35,z:l.z+sin(a)*q,w:5+random()*4,h:.7+random()*.9,v:.03+random()*.03,a:.075});}this.fog=this.sprites(L,MISTF,{y:l.y});(this.fogs||=[]).push(this.fog);}
  // the sheet of falling water, thrown a little outwards, and the runnel that feeds it
  fall(l,f,ter,K){const P=[],U2=[],I=[],n=14,px=-sin(f.a),pz=cos(f.a),dx=f.q[0]-f.p[0],dz=f.q[1]-f.p[1],top=ter.h(f.p[0]+cos(f.a)*.8,f.p[1]+sin(f.a)*.8)+.14;for(let i=0;i<=n;i++){const t=i/n,o=t,y=top+(l.y-.05-top)*Math.pow(t,1.9);for(let j=0;j<=6;j++){const k=j/3-1,w=f.w/2*(1-.16*sin(t*PI))*(1+.1*sin(t*9+j));P.push(f.p[0]+dx*o+px*k*w,y,f.p[1]+dz*o+pz*k*w);U2.push(k,t);if(i<n&&j<6){const q=i*7+j;I.push(q,q+1,q+7,q+1,q+8,q+7);}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U2,2));g.setIndex(I);const m=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...this.u,uSig:{value:new V3(...K.sig)},uSca:{value:new V3(...K.sca)},uLvl:{value:l.y}},vertexShader:'varying vec2 vU;varying vec3 vWP;void main(){vU=uv;vWP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:FALLF}));m.renderOrder=4;this.scene.add(m);this.fallAt=new V3(f.q[0],l.y+.4,f.q[1]);}
  pads(scene,l){const P=[],N=[],C=[],I=[],c=new THREE.Color(),put=(x,y,z,k,n=[0,1,0])=>{P.push(x,y,z);N.push(...n);C.push(k.r,k.g,k.b);return P.length/3-1;};for(const[x,z,s,yaw,fl]of l.pads){const y=l.y+.022+((x*7.3+z*3.1)%1)*.012,h=((x*3.7+z*9.1)%1+1)%1;c.setRGB(.095+.10*h*h,.150+.05*h,.018+.012*h);const m=put(x,y-.004,z,c.clone().multiplyScalar(1.25)),n=13;let q=-1;for(let i=0;i<=n;i++){const a=yaw+.16+i/n*(2*PI-.32),r=s*(1+.04*sin(i*2.3+yaw)),e=put(x+cos(a)*r,y+.006*sin(i*1.7),z+sin(a)*r,c.clone().multiplyScalar(i%2?.8:.95));if(q>=0)I.push(m,e,q);q=e;}
      if(fl)for(let k=0;k<3;k++)for(let i=0;i<8;i++){const a=yaw+i/8*2*PI+k*.4,r=.085-.022*k,u=y+.03+k*.012,w=c.clone().setRGB(.74,.62+.06*k,.66),A=put(x+cos(a)*.012,u,z+sin(a)*.012,w),B=put(x+cos(a-.3)*r*.7,u+.016+k*.014,z+sin(a-.3)*r*.7,w),D=put(x+cos(a)*r,u+.034+k*.022,z+sin(a)*r,w),E=put(x+cos(a+.3)*r*.7,u+.016+k*.014,z+sin(a+.3)*r*.7,w);I.push(A,D,B,A,E,D);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);const m=new THREE.Mesh(g,patch(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,side:THREE.DoubleSide}),'plain'));m.receiveShadow=true;scene.add(m);return m;}
  ripple(x,z,s=.5){const r=this.rip[this.ri=(this.ri+1)%NRIP];r.set(x,z,this.W.t,s);}
  // the water the point is in: {y, look} or null
  at(x,z){for(const b of this.T.lagoons||[])if(b.d(x,z)<.4)return{y:b.y,look:LOOK[b.id]||LOOK.falls};const L=this.T.lake;return L.d(x,z)<0?{y:L.y,look:L.look||LOOK.lake}:null;}
  // the water over the eye, if any
  eye(c){const k=this.W.wet(c.x,c.y,c.z);if(!(k>0))return this.under=null;const q=this.at(c.x,c.z);return this.under=q&&c.y<q.y?q:{y:c.y+k,look:LOOK.creek};}
  // Is any of it to be seen past the houses and trees? The card counts while it draws the town: a plain sheet, no colour, no depth
  ask(scene,b,g){const W=this.W,gl=this.post0.R.getContext?.();if(!gl?.createQuery||globalThis.__LITE)return;const m=b.q=new THREE.Mesh(g,this.blank||=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:THREE.DoubleSide}));m.position.y=b.id?2.2:.14;m.updateMatrixWorld();m.renderOrder=3.9;m.layers.mask=1;m.name='water count';scene.add(m);b.busy=[];b.free=[];b.none=0;b.fresh=6;let cur=null;
    m.onBeforeRender=R=>{if(!W.ready||b.busy.length>5||R.getRenderTarget()!==this.post0.rS)return;cur=b.free.pop()||gl.createQuery();gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE,cur);};
    m.onAfterRender=()=>{if(cur){gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE);b.busy.push(cur);cur=null;}};}
  hid(b,near){const gl=this.post0.R.getContext();while(b.busy.length&&gl.getQueryParameter(b.busy[0],gl.QUERY_RESULT_AVAILABLE)){const q=b.busy.shift();b.none=gl.getQueryParameter(q,gl.QUERY_RESULT)?0:b.none+1;b.free.push(q);}
    if(!near){b.fresh=6;b.none=0;return false;}if(b.fresh>0){b.fresh--;return false;}return b.none>7&&b.far>12;}
  // before drawing: which waters are in view, and is the eye below one
  prepare(cam){this.u.uRain.value=this.W.rain||0;this.pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.fr.setFromProjectionMatrix(this.pm);const c=cam.position;let on=0;const un=this.eye(c);
    const look=!this.lc||c.distanceToSquared(this.lc)>36;if(look)(this.lc||=new V3()).copy(c);for(const b of this.bodies){const s=b.m.geometry.boundingSphere;if(look){if(b.pts){let m=1e9;for(const p of b.pts)m=min(m,(p[0]-c.x)**2+(p[2]-c.z)**2);b.far=Math.sqrt(m);}else b.far=hypot(s.center.x-c.x,s.center.z-c.z)-s.radius;}b.m.visible=b.far<(b.pts?170:b.id?260:420)+max(0,c.y-10)*6&&this.fr.intersectsSphere(s);if(b.q&&this.hid(b,b.m.visible)&&!un)b.m.visible=false;if(b.m.visible){on=1;if(b.creek)b.m.material.uniforms.uLk.value.set(c.x,c.z,34,34);}}
    if(this.fog)for(const m of this.fogs)m.visible=!un;this.u.uUnder.value=un?1:0;if(un){this.cu.uLvl.value=un.y;this.cu.uSig.value.set(...un.look.sig);this.cu.uSca.value.set(...un.look.sca);on=1;}this.on=!!on;return this.on;}
  draw(R,cam,src,rF){this.u.tCol.value=src.texture;this.u.uRes.value.set(src.width,src.height);this.post.pass(this.under?this.copyU:this.copy,rF);const ac=R.autoClear,sh=R.shadowMap.autoUpdate;R.autoClear=false;R.shadowMap.autoUpdate=false;R.render(this.scene,cam);R.autoClear=ac;R.shadowMap.autoUpdate=sh;}
  warm(R,cam,rF){for(const m of[this.copy,this.copyU])this.post.pass(m,rF);R.setRenderTarget(rF);R.compile(this.scene,cam);R.setRenderTarget(null);}
  // breath, bubbles, sound; called every frame with the player
  swim(dt,P){const W=this.W,sfx=W.sfxRaw,un=!!this.eye(W.cam.position),say=(n,o)=>{if(sfx.meta?.has?.(n)){sfx.play(n,o);return 1;}return 0;};
    if(un!==!!this.was){this.was=un;if(!W.creative?.spec){if(un){if(!say('water_in',{v:1}))sfx.splash(0,{v:.8});}else if(!say('water_out',{v:.8}))sfx.play('step_water',{v:.9});}sfx.dull?.(un);if(un&&!this.lp&&sfx.meta?.has?.('underwater'))this.lp=sfx.loop('underwater',{v:1});if(!un&&this.lp){this.lp.stop(.2);this.lp=null;}}
    if(this.fallAt&&sfx.ready&&(this.ft=(this.ft||0)-dt)<=0){this.ft=.5;const c=W.cam.position,f=this.fallAt,near=hypot(f.x-c.x,f.z-c.z)<55;if(near&&!this.fl)this.fl=sfx.loop('fountain',{p:[f.x,f.y,f.z],v:1.3});else if(!near&&this.fl){this.fl.stop?.();this.fl=null;}}
    if(dt<=0)return;P.breath=P.breath??1;const br=un&&!W.creative?.on&&!W.creative?.spec&&!W.god;if(br){P.breath=max(0,P.breath-dt/(P.sp>2?32:42));if(P.breath<=0&&(P.choke=(P.choke||0)-dt)<=0){P.choke=1.1;W.hurt(.13);}if((this.bt=(this.bt||0)-dt)<0){this.bt=1.3+random()*1.8;this.bubbles(P,5);}}else{if(P.breath<.3&&this.last)sfx.breath?.(1);P.breath=min(1,P.breath+dt*.35);}this.last=br;
    const e=this.bar||(this.bar=this.mkBar());if(e){const show=P.breath<.995;if(e.hidden===show)e.hidden=!show;if(show){const w=Math.round(P.breath*100);if(w!==this.bw){this.bw=w;e.firstChild.style.width=w+'%';e.classList.toggle('low',w<28);}}}}
  mkBar(){const h=this.W.ui?.$?.hud;if(!h)return null;const b=document.createElement('div');b.className='breath';b.hidden=true;b.innerHTML='<i></i><span>Breath</span>';h.append(b);return b;}
  bubbles(P,n){const W=this.W,c=W.cam.position;for(let i=0;i<n;i++)W.fx.p({x:c.x+W.fx_*.45+(random()-.5)*.2,y:c.y-.18-random()*.1,z:c.z+W.fz_*.45+(random()-.5)*.2},{x:(random()-.5)*.25,y:.55+random()*.5,z:(random()-.5)*.25},{size:.012+random()*.022,grow:.4,life:.9+random()*.9,col:[.8,.92,.95],a:.55,g:0,drag:.3});}
}
