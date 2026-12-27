// Daylight: sun, sky, clouds, shadows, haze, window light and exposure for every time of day.
// Daylight(renderer, scene, {low, post}); set(time, weather); update(dt, camera, building, near).
// Colours come from a small single-scattering model of the air, worked out on the CPU into one
// lat-long picture (uSkyT) that serves the sky, reflections (its mips) and the bounce light.
import {contact} from './contact.js';
import * as THREE from 'three';
import {U,NW,OUTDIM} from './shaders.js';
import {pixels,small} from './assets.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),D2R=Math.PI/180;
// el: sun height, az: direction it stands in (0 = south, 90 = west). cover: cloud amount. d: haze per metre.
// ex: exposure of the open air at this hour, ad: how far the eye follows the picture away from it (0 not at all, 1 fully),
// key: brightness it aims for; lo, hi: its limits outdoors. lamp: strength of lamps against the sun.
// height and direction of the black sun over the Shadow Realm; sundials are turned to it
export const REALM_SUN=[21,-52];
const T={
  day:    {el:29,az:58,cover:.40,d:.0011,turb:1.55,key:.2,ex:.37,ad:.42,lo:.27,hi:.95,lamp:.10,moon:0,sat:1.0,tint:[1.045,1,.94],vig:0,grain:.006},
  morning:{el:14,az:-74,cover:.34,d:.0011,turb:1.9,key:.2,ex:.52,ad:.45,lo:.34,hi:1.25,lamp:.12,moon:0,sat:1.0,tint:[1.045,1,.925],vig:0,grain:.006},
  dusk:   {el:6.5,az:78,cover:.40,d:.0015,turb:1.8,key:.17,ex:1.15,ad:.6,lo:.5,hi:2.6,lamp:.7,moon:0,sat:1.02,tint:[1.045,1,.94],vig:.15,grain:.012},
  dawn:   {el:5,az:-82,cover:.30,d:.0019,turb:2.2,key:.19,ex:1.15,ad:.6,lo:.5,hi:2.6,lamp:.6,moon:0,sat:.96,tint:[1.01,1,1],vig:.12,grain:.012},
  night:  {el:-14,az:60,cover:.35,d:.0085,turb:1,  key:.1, ex:2.35,ad:0,lo:1,hi:1,lamp:1,moon:1,sat:.95,tint:[.98,1,1.05],vig:.26,grain:.026},
  // the Shadow Realm (realm.js): a black sun that bleaches what it reaches. A night to the lamps and the flashlight, but bright
  realm:  {el:-14,az:60,cover:0,d:.0040,turb:1,  key:.1, ex:1.45,ad:0,lo:1,hi:1,lamp:1,moon:1,sat:1,tint:[1,1,1],vig:.16,grain:.012,rl:1}
};
const SUN=20,NU=96,NV=64;
// SHARE: part of the daylight in a house that all its rooms have in common. INK: indoors the eye is set for that light, and follows the single
// view only a little.
const SHARE=.6,INK=.62,EYE=1.06;

// ---- the air: Rayleigh and Mie single scattering on a round planet
const RG=6360e3,RA=6420e3,HRy=8000,HM=1200,BR=[5.8e-6,13.5e-6,33.1e-6],BO=[.6e-6,1.2e-6,.06e-6];
const hit=(y0,mu,R)=>{const b=y0*mu,c=y0*y0-R*R,d=b*b-c;return d<0?-1:-b+Math.sqrt(d);};
function depth(r,mu,out){const L=hit(r,mu,RA),n=6;let a=0,b=0;for(let i=0;i<n;i++){const t=(i+.5)/n,s=L*t*t,ds=L*2*t/n,h=Math.sqrt(r*r+s*s+2*r*s*mu)-RG;if(h<-3000){out[0]=out[1]=1e9;return;}a+=Math.exp(-h/HRy)*ds;b+=Math.exp(-h/HM)*ds;}out[0]=a;out[1]=b;}
const dO=[0,0];
export function sunColour(el,turb){depth(RG+40,Math.sin(Math.max(el,-1.5)*D2R),dO);const BM=6e-6*turb;return BR.map((b,i)=>SUN*Math.exp(-(b*dO[0]+BO[i]*dO[0]+BM*1.1*dO[1])));}
function scatter(dir,sun,turb,out){
  const r0=RG+40,mu=Math.max(dir.y,.004),L=hit(r0,mu,RA),n=14,cs=dir.x*sun.x+dir.y*sun.y+dir.z*sun.z,BM=6e-6*turb,g=.76,pR=3/(16*Math.PI)*(1+cs*cs),pM=3/(8*Math.PI)*(1-g*g)*(1+cs*cs)/((2+g*g)*Math.pow(1+g*g-2*g*cs,1.5));
  let oR=0,oM=0;const R=[0,0,0],M=[0,0,0];for(let i=0;i<n;i++){const t=(i+.5)/n,s=L*t*t,ds=L*2*t/n,y=r0+mu*s,x=Math.sqrt(1-mu*mu)*s,r=Math.sqrt(x*x+y*y),h=r-RG,hr=Math.exp(-h/HRy)*ds,hm=Math.exp(-h/HM)*ds;oR+=hr;oM+=hm;
    const hx=Math.hypot(dir.x,dir.z)||1,ms=(x*(dir.x*sun.x+dir.z*sun.z)/hx+y*sun.y)/r;depth(r,ms,dO);for(let c=0;c<3;c++){const a=Math.exp(-((BR[c]+BO[c])*(oR+dO[0])+BM*1.1*(oM+dO[1])));R[c]+=a*hr;M[c]+=a*hm;}}
  // the second term stands in for light scattered more than once
  for(let c=0;c<3;c++)out[c]=SUN*(R[c]*BR[c]*(pR+.036)+M[c]*BM*(pM+.03));}

function noiseTex(){ // tileable: r clouds, g fine detail
  const n=256,d=new Uint8Array(n*n*4);let s=91;const rn=()=>(s=s*16807%2147483647)/2147483647;const lay=(f,seed)=>{s=seed;const g=new Float32Array(f*f).map(rn);return(x,y)=>{const u=x*f,v=y*f,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,p=a*a*(3-2*a),q=b*b*(3-2*b),G=(i,j)=>g[((j%f+f)%f)*f+(i%f+f)%f];return lerp(lerp(G(i,j),G(i+1,j),p),lerp(G(i,j+1),G(i+1,j+1),p),q);};};
  const A=[4,8,16,32,64,128].map((f,i)=>lay(f,11+i*37)),B=[8,16,32,64,128].map((f,i)=>lay(f,301+i*53));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let v=0,w=0,a=.5;for(const l of A){v+=l(x/n,y/n)*a;a*=.52;}a=.5;for(const l of B){w+=(1-Math.abs(l(x/n,y/n)*2-1))*a;a*=.55;}const o=(y*n+x)*4;d[o]=cl(v/1.02)*255;d[o+1]=cl(w/1.05)*255;d[o+3]=255;}
  const t=new THREE.DataTexture(d,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}

const SKYF=`
precision highp float; varying vec3 vD;
uniform sampler2D uSkyT; uniform sampler2D uNoiT; uniform vec3 uSunD; uniform vec3 uSunC; uniform vec4 uCld; uniform vec3 uCldL; uniform vec3 uCldS; uniform vec3 uFogC; uniform float uStar; uniform float uDisc; uniform vec3 uCam; uniform float uIndoor; uniform float uDay;
uniform float uRl; uniform float uVoid; uniform float uTime; uniform sampler2D tClA; uniform sampler2D tClB; uniform vec4 uCb; // baked clouds: opacity, turn (cos, sin, in turns)
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float dens(vec2 p){ float a=texture2D(uNoiT,p).r; float b=texture2D(uNoiT,p*3.7+.31).g; float c=texture2D(uNoiT,p*11.3+.7).g; float v=a-(b-.5)*.20-(c-.5)*.07; return smoothstep(1.-uCld.z,1.-uCld.z+.17,v); }
void main(){
  vec3 rd=normalize(vD); float y=rd.y; vec2 uv=vec2(atan(rd.z,rd.x)*.15915494+.5,.5+.5*sign(y)*sqrt(abs(y)));
  vec3 s=textureLod(uSkyT,uv,0.).rgb; float cs=dot(rd,uSunD);
  float T=1.;
  if(uRl>0.){ // the Shadow Realm: a sky like old paper round a black sun, with rings in it as if something had been dropped there
    float ang=acos(clamp(cs,-1.,1.)); vec3 su=normalize(cross(uSunD,vec3(0.,1.,0.))),sv=cross(su,uSunD); float a_=atan(dot(rd,sv),dot(rd,su)); const float R=.088;
    float wob=texture2D(uNoiT,vec2(cos(a_),sin(a_))*.11+ang*.05+uTime*.0008).r-.5,r=ang+wob*.10*smoothstep(R,.6,ang),q=r*15.-uTime*.05,w=fwidth(r)*15.; float ln=1.-smoothstep(.030,.030+w*1.5,abs(fract(q)-.5)); float grain=texture2D(uNoiT,rd.xz/(abs(y)+.4)*.7).g-.5;
    s=mix(vec3(1.08,.88,.60),vec3(.80,.64,.62),smoothstep(0.,.85,y)); s=mix(s,vec3(1.12,1.02,.86),exp(-ang*1.9)*.8); s*=1.+grain*.05; s*=1.-.20*ln*smoothstep(R*1.4,R*2.4,ang)*exp(-ang*.55)*smoothstep(.02,.16,y);
    s+=vec3(1.,.42,.16)*exp(-max(ang-R,0.)*46.)*.9; vec2 g=vec2(dot(rd,su),dot(rd,sv))*150.,id=floor(g); float st=h(id); vec3 in_=vec3(.012,.007,.030)+vec3(1.,.9,.7)*step(.93,st)*smoothstep(.26,.05,length(fract(g)-.5)); s=mix(s,in_,1.-smoothstep(R-.0015,R+.0015,ang));
    s=mix(uFogC,s,smoothstep(-.02,.16,y)); gl_FragColor=vec4(s,1.); return; }
  if(uCb.x>0.&&y>.06){ // high ice cloud, combed out by the wind
    vec2 p=rd.xz/(y+.22); p=vec2(p.x*.82+p.y*.57,p.y*.82-p.x*.57); float w=texture2D(uNoiT,p*vec2(.045,.030)+.17).r; vec2 q=vec2(p.x*.050+w*.10,p.y*.30+w*.35); float f=texture2D(uNoiT,q).r*.6+texture2D(uNoiT,q*vec2(2.3,3.1)+.4).g*.4;
    float a=smoothstep(.40,.95,f)*smoothstep(.42,.66,w)*smoothstep(.06,.30,y)*.42*uCb.x; s=mix(s,uCldS*.55+uCldL*(.55+.35*pow(max(cs,0.),6.)),a); }
  if(uCb.x>0.&&y>.018){ // fair-weather clouds: real volumes baked with light from five sides (tools/bake_clouds.py), mixed here for the present sun
    vec2 q=vec2(uv.x+uCb.w,sqrt(y)); vec2 wob=texture2D(uNoiT,q*vec2(17.,5.)).rg-.5; q+=wob*vec2(.0009,.0032);
    vec4 A=texture2D(tClA,q); float a=smoothstep(.03,.97,A.r-(texture2D(uNoiT,q*vec2(31.,9.)).g-.5)*.55*(1.-A.r)*smoothstep(0.,.25,A.r))*uCb.x*.92*smoothstep(.02,.085,y);
    if(a>.002){ vec2 B=texture2D(tClB,q).rg; vec3 l=vec3(uCb.y*uSunD.x-uCb.z*uSunD.z,uSunD.y,uCb.z*uSunD.x+uCb.y*uSunD.z); l*=l*sign(l);
      float lit=max(l.x,0.)*A.g+max(-l.x,0.)*A.b+l.y*A.a+max(l.z,0.)*B.r+max(-l.z,0.)*B.g; lit=lit*(.75+.5*(wob.x+.5)); lit=lit*lit*.95+lit*.42;
      float sil=pow(max(cs,0.),12.)*(1.-a)*.5; vec3 c=uCldS*(.62+.55*A.a)+uCldL*(lit+sil); c=mix(s,c,smoothstep(.03,.30,y)*.45+.55); T=1.-a; s=mix(c,s,T)*1.; } }
  if(y>.012&&uCld.w>0.){ // closed grey cover for rain and snow
    vec2 p=(uCam.xz+rd.xz/(y+.045)*1500.)/9000.+uCld.xy; float a=dens(p);
    if(a>.002){ float t1=dens(p+vec2(.006,.006)); float lid=smoothstep(.75,.9,uCld.w); vec3 c=(uCldS+uCldL*.3)*mix(1.12-.34*a*t1,1.02+.16*y-.10*t1+.10*(texture2D(uNoiT,p*.7).r-.5),lid); float k=1.-a*uCld.w*smoothstep(.012,.10,y); s=mix(c,s,k); T*=k; } }
  s+=uSunC*(smoothstep(.99985,.99994,cs)*60.*uDisc+.0)*T*T;
  if(uStar>0.&&y>.04){ vec2 g=rd.xz/(y+.25)*90.,id=floor(g); float st=h(id); s+=uStar*T*vec3(.8,.9,1.)*step(.992,st)*smoothstep(.3,.0,length(fract(g)-.5))*(st-.992)*9.*smoothstep(.05,.4,y); }
  s=mix(uFogC,s,smoothstep(-.02,.05+uCld.w*.0,y)); if(uVoid>0.){ s=mix(s,vec3(.0025,.0035,.008),smoothstep(.01,-.24,y)); vec2 g=rd.xz/(abs(y)+.25)*70.,id=floor(g); float st=h(id+31.); s+=vec3(.8,.9,1.)*step(.985,st)*smoothstep(.22,.0,length(fract(g)-.5))*(st-.985)*9.*smoothstep(-.18,-.5,y); } gl_FragColor=vec4(min(s,vec3(60.))*(1.-${OUTDIM}*uIndoor*uDay),1.);
}`;

const NIGHT=new THREE.Vector3(.042,.056,.082);
export class Daylight{
  constructor(R,scene,{low=false,post=null}={}){
    this.R=R;this.scene=scene;this.low=low;this.post=post;this.now=null;this.frame=0;this.wx={snow:0,cover:0,rain:0,fog:0};
    // half extent, refresh interval in frames
    this.cas=(low?[[15,1],[75,4]]:[[13,1],[48,3],[210,9]]).map(([r,every],i)=>{const l=new THREE.DirectionalLight(0xffffff,1),c=l.shadow.camera;l.castShadow=true;l.shadow.mapSize.setScalar(low?1024:2048);c.left=c.bottom=-r;c.right=c.top=r;c.near=1;c.far=460;l.shadow.autoUpdate=false;l.shadow.needsUpdate=true;l.shadow.bias=0;scene.add(l,l.target);c.layers.set(i+1);U.uCsm.value[i]=l.shadow.matrix;const k={l,r,every,tx:r*2/(low?1024:2048),c:V(1e9),o:V(),rt:V(1),up:V(0,0,1),age:99,x:1e9,y:1e9,hit:(x,y,z,q)=>{x-=k.o.x;y-=k.o.y;z-=k.o.z;const a=x*k.rt.x+y*k.rt.y+z*k.rt.z,b=x*k.up.x+y*k.up.y+z*k.up.z;return Math.abs(a)<r+q&&Math.abs(b)<r+q;}};return k;});this.moving=0;
    U.uCsmR.value.set(...[0,1,2].map(i=>this.cas[Math.min(i,this.cas.length-1)].tx));
    this.px=new Uint16Array(NU*NV*4);const t=this.tex=new THREE.DataTexture(this.px,NU,NV,THREE.RGBAFormat,THREE.HalfFloatType);t.wrapS=THREE.RepeatWrapping;t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;U.uSkyT.value=t;U.uNoiT.value=noiseTex();
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
    this.su={uSkyT:U.uSkyT,uNoiT:U.uNoiT,uSunD:U.uSunD,uSunC:U.uSunC,uCld:U.uCld,uFogC:U.uFogC,uCldL:{value:V()},uCldS:{value:V()},uStar:{value:0},uDisc:{value:1},uCam:{value:V()},uIndoor:U.uIndoor,uDay:U.uDay,tClA:{value:null},tClB:{value:null},uCb:{value:new THREE.Vector4(0,1,0,0)},uRl:{value:0},uVoid:U.uVoid,uTime:U.uTime,uPI:{value:new THREE.Matrix4()},uCW:{value:new THREE.Matrix4()}};
    this.dome=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.su,vertexShader:'varying vec3 vD;uniform mat4 uPI;uniform mat4 uCW;void main(){vec4 p=uPI*vec4(position.xy,1.,1.);vD=mat3(uCW)*(p.xyz/p.w);gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:SKYF,depthWrite:false,depthFunc:THREE.LessEqualDepth,toneMapped:false}));
    this.dome.frustumCulled=false;this.dome.renderOrder=4;scene.add(this.dome);
    this.wins=new WeakMap();this.clouds(low);
  }
  // Unpacks the baked clouds into two small textures and keeps a coarse cover map for reflections.
  async clouds(low){let im;try{im=low?await pixels(small('tex/lo_clouds.webp')?'tex/lo_clouds.webp':'tex/sky_clouds.webp',1280,448*3):await pixels('tex/sky_clouds.webp');}catch{return;}const w=im.width,h=im.height/6,d=im.data,A=new Uint8Array(w*h*4),B=new Uint8Array(w*h*4),pl=[[A,0],[A,1],[A,2],[A,3],[B,0],[B,1]];
    pl.forEach(([o,c],k)=>{for(let y=0;y<h;y++){let i=((k*h+h-1-y)*w)*4,j=(y*w)*4+c;for(let x=0;x<w;x++,i+=4,j+=4)o[j]=d[i];}});const C=this.cov=new Float32Array(NU*NV/2),bx=w/NU|0,by=h/(NV/2)|0;for(let j=0;j<NV/2;j++)for(let i=0;i<NU;i++){let v=0;const x0=i*w/NU|0,y0=j*by;for(let y=0;y<by;y+=2)for(let x=0;x<bx;x+=2)v+=A[((y0+y)*w+x0+x)*4];C[j*NU+i]=v/255/Math.ceil(by/2)/Math.ceil(bx/2);}
    const mk=a=>{const t=new THREE.DataTexture(a,w,h);t.wrapS=THREE.RepeatWrapping;t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;};this.su.tClA.value=mk(A);this.su.tClB.value=mk(B);this.dirty=1;}
  // how much of the haze is left: a battle royale, where people shoot across the town, takes some away
  clear=1;air_(k){this.clear=k;if(this.haze)U.uFogD.value=this.haze*k;}
  get isDay(){return this.now?this.now.moon<.5:true;}
  // Pass snap to jump there; otherwise it drifts over a few seconds.
  // Goes over to another time so slowly that nobody sees it move. One step takes a second: the air is worked out two rows a frame, and
  // only then everything moves on together
  drift(time,secs){if(!this.now)return this.set(time,this.weather,1);const f=this.from={...this.now,tint:[...this.now.tint]};this.to={...(T[time]||T.day)};this.time=time;if(this.to.moon)this.to.az=f.az;else if(f.moon)f.az=this.to.az;this.dr={t:0,T:secs,u:0,next:0,s:null};}
  creep(dt){const D=this.dr,n=this.now,f=this.from,t=this.to;D.t+=dt;if(!D.s&&D.t>=D.next){const u=cl(D.t/D.T),k=u*u*(3-2*u),v={};for(const q in t)v[q]=q==='tint'?f.tint.map((a,i)=>lerp(a,t.tint[i],k)):q==='moon'?n.moon:lerp(f[q]??0,t[q],k);D.s={u,v,air:{el:v.el,az:v.az,turb:v.turb,j:0,d:new Float32Array(NU*NV/2*3)}};}
    const s=D.s;if(!s)return;if(this.rows(s.air,2))return;Object.assign(n,s.v);n.moon=t.el<-8?(n.el<-4?1:n.moon):(n.el>-6?0:n.moon);this.air=s.air;this.build();this.pend=0;D.u=s.u;D.s=null;D.next=D.t+1;if(D.u>=1)this.dr=null;}
  // the light of the air for a stand of the sun, some rows at a time. True while there is more to do
  rows(A,n){const sun=V(Math.cos(A.el*D2R)*-Math.sin(A.az*D2R),Math.sin(A.el*D2R),Math.cos(A.el*D2R)*Math.cos(A.az*D2R)),d=V(),o=[0,0,0];for(;n>0&&A.j<NV/2;n--,A.j++){if(A.el<=-13)continue;const v=(A.j+NV/2+.5)/NV*2-1,y=v*v,c=Math.sqrt(1-y*y);for(let i=0;i<NU;i++){const a=((i+.5)/NU-.5)*2*Math.PI;d.set(Math.cos(a)*c,y,Math.sin(a)*c);scatter(d,sun,A.turb,o);A.d.set(o,(A.j*NU+i)*3);}}return A.j<NV/2;}
  set(time,weather,snap){this.dr=null;this.to=T[time]||T.day;this.time=time;this.weather=weather;if(snap||!this.now){this.now={...this.to,tint:[...this.to.tint]};this.dirty=1;}else if(Math.sign(this.to.az)!==Math.sign(this.now.az))this.now.az=this.to.az;this.jump=1;}
  // Works the sky out again for the present sun and weather.
  build(){
    const n=this.now,w=this.wx,ov=cl(Math.max(w.rain,w.snow*.97)),S=V(),tb=n.turb;const dirOf=(el,az)=>V(Math.cos(el*D2R)*-Math.sin(az*D2R),Math.sin(el*D2R),Math.cos(el*D2R)*Math.cos(az*D2R));
    const sun=dirOf(n.el,n.az),night=n.moon,rl=n.rl||0,key=night>.5?(rl?dirOf(...REALM_SUN):dirOf(47,-38)):sun;this.su.uRl.value=rl;U.uSunD.value.copy(key);
    const sc=n.el>-2?sunColour(n.el,tb):[0,0,0],fade=cl((n.el+1.5)/2.5);const sunK=(1-ov*(night>.5?.94:.985))*fade;{const L=sc[0]*.3+sc[1]*.6+sc[2]*.1,k=.62*(1-cl((n.el-4)/44));for(let q=0;q<3;q++)sc[q]=lerp(sc[q],L*[1.25,.95,.8][q],k);}const C=sc.map(v=>v*sunK);if(night>.5){const m=.52*(1-ov*.45);C[0]=.62*m;C[1]=.74*m;C[2]=1*m;if(rl){C[0]=2.6;C[1]=2.4;C[2]=2.1;}}U.uSunC.value.set(...C);
    // sky picture; an overcast sky turns to an even grey a little brighter overhead
    const d=V(),o=[0,0,0],gE=[0,0,0],up=[0,0,0],side=[0,0,0];let wu=0,ws=0;const HF=THREE.DataUtils.toHalfFloat,row=[];
    const nb=[.0038,.0052,.0080];const grey=Math.max(.04,Math.sin(Math.max(n.el,1)*D2R))*SUN*.105*(1-.35*w.rain)*fade+.004*night;
    let A=this.air;if(!A||A.el!==n.el||A.az!==n.az||A.turb!==tb||A.j<NV/2){A=this.air={el:n.el,az:n.az,turb:tb,j:0,d:new Float32Array(NU*NV/2*3)};this.rows(A,NV);}
    const HZ=[0,0,0],lw_=cl((n.el-2)/16);
    for(let j=NV/2;j<NV;j++){const v=(j+.5)/NV*2-1,y=v*v,c=Math.sqrt(1-y*y);for(let i=0;i<NU;i++){const a=((i+.5)/NU-.5)*2*Math.PI;d.set(Math.cos(a)*c,y,Math.sin(a)*c);if(n.el>-13){const e=((j-NV/2)*NU+i)*3;o[0]=A.d[e];o[1]=A.d[e+1];o[2]=A.d[e+2];const L=o[0]*.21+o[1]*.72+o[2]*.07,lw=cl((n.el-2)/16),sa=lerp(.72,1.04,lw),br=lerp(1.12,1.95*Math.pow(1/Math.max(L,.05),.32),lw);for(let q=0;q<3;q++)o[q]=Math.max(0,L+(o[q]-L)*sa)*br+(1-lw)*L*[.02,-.02,.16][q];}else o[0]=o[1]=o[2]=0;
      {const L=o[0]*.21+o[1]*.72+o[2]*.07,k=.75*lw_*cl(1-y/.22);for(let q=0;q<3;q++)o[q]=lerp(o[q],L*[.90,1,1.16][q],k);} // the long low path through the air comes out yellow-green in this model; real haze is a pale blue
      const gr=grey*(.62+.5*y);for(let q=0;q<3;q++){o[q]=lerp(o[q],gr*[.955,1.,1.035][q],ov*.96)+nb[q]*(.7+.5*(1-y))*(1+ov*.9);}
      if(rl)for(let q=0;q<3;q++)o[q]=[.10,.085,.08][q];
      const dw=2*v*(2/NV)*(2*Math.PI/NU);for(let q=0;q<3;q++){up[q]+=o[q]*y*dw;side[q]+=o[q]*c*dw*.5;}if(j===NV/2+4)for(let q=0;q<3;q++)HZ[q]+=o[q]/NU;row.push([j*NU+i,...o]);}}
    // clouds add some white to the light from above
    const cv=n.cover*(1-ov);const cm=sc.map((v,q)=>(v*.09*Math.max(.12,sun.y)+up[q]/Math.PI*.55)*fade);for(let q=0;q<3;q++){up[q]=lerp(up[q],cm[q]*Math.PI,cv*.38);side[q]=lerp(side[q],cm[q]*Math.PI*.5,cv*.2);}
    // the eye, like a camera set for daylight, takes most of the blue out of the shade
    for(const e of[up,side]){const L=e[0]*.21+e[1]*.72+e[2]*.07,k=.42*cl((n.el-2)/16);for(let q=0;q<3;q++)e[q]=lerp(e[q],L*[1.04,1,.98][q],k);}
    const alb=[.17,.165,.115].map((v,q)=>lerp(v,[.66,.70,.76][q],w.cover||0));for(let q=0;q<3;q++)gE[q]=alb[q]*(up[q]+C[q]*Math.max(0,key.y)*.72)/Math.PI;
    for(const[k,a,b,c]of row){const y=((k/NU|0)+.5)/NV*2-1,m=cv*.42*cl(y*2);const p=[a,b,c];for(let q=0;q<3;q++)this.px[k*4+q]=HF(lerp(p[q],cm[q]*1.25,m*.6*0+m*.12));this.px[k*4+3]=HF(this.cov&&night<.5?this.cov[k-NU*NV/2]*(1-ov)*.8:0);}
    for(let j=0;j<NV/2;j++)for(let i=0;i<NU;i++){const k=(j*NU+i)*4;for(let q=0;q<3;q++)this.px[k+q]=HF(gE[q]);this.px[k+3]=HF(0);}
    this.tex.needsUpdate=true;
    // irradiance over pi for three facings, plus how much stronger it is towards the sun
    const f=1/Math.PI;U.uSkyU.value.set(up[0]*f,up[1]*f,up[2]*f);U.uSkyS.value.set((side[0]*f+gE[0]*.5),(side[1]*f+gE[1]*.5),(side[2]*f+gE[2]*.5));U.uGnd.value.set(...gE);
    const out=[0,1,2].map(q=>(up[q]+C[q]*Math.max(0,key.y)*.6)*f);U.uAmbIn.value.setRGB(...out.map((v,q)=>v*[.19,.182,.170][q]*(1-night)+v*[.050,.048,.045][q]*night+[.0035,.0037,.0044][q]*night));U.uWinC.value.set(...[0,1,2].map(q=>(side[q]*f*1.1+gE[q]*.5)*lerp(4.4,1.9,night)));
    if(night>.5&&!rl)for(const[u,k]of[[U.uSkyU,1],[U.uSkyS,.85],[U.uGnd,.4]])u.value.addScaledVector(NIGHT,k*(1-.35*ov)); // an eye that is used to the dark sees more than the sky alone would light
    U.uAmb.value.setRGB(...[0,1,2].map(q=>(up[q]*f*.6+C[q]*f*.5)*.5+(rl?[.004,.005,.008]:[.014,.018,.026])[q]*night));
    // haze: colour of the air at the horizon
    const dsc=1+w.rain*16+w.snow*19+w.fog*w.fog*72;this.haze=n.d*(rl?1:night>.5?.35+w.fog*2.2+w.snow*1.2+w.rain*.8:dsc);U.uFogD.value=this.haze*(rl?1:this.clear);const fg=rl?[.98,.85,.66]:night>.5?[.0026+w.snow*.012,.0033+w.snow*.019,.0048+w.snow*.029]:HZ.map((v,q)=>lerp(v,(up[q]*f*.75+C[q]*.03),cl(w.fog*.8)));U.uFogC.value.setRGB(...fg);U.uFogS.value.set(...C.map(v=>v*f*(.045+.04*cl(n.el/30)+.05*cl((24-n.el)/14))*(1-ov)));if(rl){U.uFogS.value.set(.10,.08,.05);this.su.uStar.value=0;}(this.amb0||(this.amb0=new THREE.Color())).copy(U.uAmbIn.value);
    U.uCld.value.z=lerp(n.cover,1.75,ov)*.36+.33;U.uCld.value.w=night>.5?0:.9*cl(ov*1.6);this.su.uCb.value.x=(1-cl(ov*1.3))*(night>.5?.75:1);U.uCsh.value=night>.5?0:.35*(1-ov);
    this.su.uCldL.value.set(...C.map(v=>v*f*(night>.5?.5:.80)));this.su.uCldS.value.set(...[0,1,2].map(q=>(up[q]*f*.62+gE[q]*.5)*(1+.85*ov)));U.uCldR.value.copy(this.su.uCldS.value).addScaledVector(this.su.uCldL.value,.55);this.su.uStar.value=night>.5&&!rl?1-ov:0;this.su.uDisc.value=night>.5?0:1-ov;
    U.uLampK.value=U.uLampK.base=night>.5?1:lerp(n.lamp,.4,ov*(n.lamp<.4?1:0));U.uDay.value=1-night;
  }
  // Openings that let daylight into a building: centre, inward direction, area and the room they light.
  windowsOf(B){
    let L=this.wins.get(B);if(L)return L;L=[];const m=new THREE.Matrix4(),e=new THREE.Euler(),c=V(),ax=V(),b=B.b||B;
    for(const p of b.pieces||[]){if(!p.g||p.in||p.grp&&!p.sup)continue;const s=p.s,a=[[s[1]*s[2],0],[s[0]*s[2],1],[s[0]*s[1],2]].sort((x,y)=>y[0]-x[0])[0];if(a[0]<.18)continue;m.makeRotationFromEuler(e.set(...(p.r||[0,0,0]),'YXZ'));ax.setFromMatrixColumn(m,a[1]);if(Math.abs(ax.y)>.6)continue;
      for(const k of[1,-1]){c.set(...p.p).addScaledVector(ax,.35*k);const q=(b.rooms||[]).find(r=>c.x>r.min[0]&&c.x<r.max[0]&&c.y>r.min[1]&&c.y<r.max[1]&&c.z>r.min[2]&&c.z<r.max[2]);if(q){L.push({p:V(...p.p),n:ax.clone().multiplyScalar(k),a:a[0],q});break;}}}
    // join panes of one window
    const J=[];for(const w of L){const o=J.find(o=>o.q===w.q&&o.n.dot(w.n)>.9&&o.p.distanceTo(w.p)<1.5+Math.sqrt(o.a)*.4);if(o){const t=w.a/(o.a+w.a);o.p.lerp(w.p,t);o.a+=w.a;}else J.push(w);}
    for(const w of J){const h=(w.q.min[1]+w.q.max[1])/2;w.w=w.p.clone().applyMatrix4(B.xf);w.nw=w.n.clone().transformDirection(B.xf);{const s=[0,1,2].map(i=>w.q.max[i]-w.q.min[i]),a=(q,k)=>lerp(1,q[k]*1.5,.5),f=w.q.fc||[.6,.55,.5],l=w.q.wc||[.7,.7,.7];w.b=[0,1,2].map(k=>a(f,k)*.4+a(l,k)*.6);w.bk=1/(2*(s[0]*s[1]+s[1]*s[2]+s[2]*s[0])*.30);}w.lo=V(...w.q.min).sub(w.p);w.hi=V(...w.q.max).sub(w.p);w.c=B.c??Math.cos(B.yaw||0);w.s=B.s??Math.sin(B.yaw||0);}
    this.wins.set(B,J);return J;}
  windows(cam,near){const c=[];const p=cam.position;for(const B of near||[]){if(B.isProp)continue;for(const w of this.windowsOf(B))c.push([w.a/(w.w.distanceToSquared(p)+4),w]);}
    c.sort((a,b)=>b[0]-a[0]);const cut=c[NW]?.[0]||0;for(let i=0;i<NW;i++){const e=c[i],a=U.uW0.value[i],b=U.uW1.value[i],m=U.uW2.value[i],x=U.uW3.value[i];if(!e){b.w=0;continue;}const w=e[1];a.set(w.w.x,w.w.y,w.w.z,w.a);b.set(w.nw.x,w.nw.y,w.nw.z,cut?cl((1-cut/e[0])*3):1);m.set(w.lo.x,w.lo.y,w.lo.z,w.c);x.set(w.hi.x,w.hi.y,w.hi.z,w.s);U.uW4.value[i].set(...w.b,w.bk*(1-SHARE*U.uDay.value)*(1+1.3*U.uDay.value*Math.max(0,-w.nw.dot(U.uSunD.value))));}}
  // Doors stand open and walls pass light on: by day a good part of what comes in through all the windows of a house reaches every room
  // of it alike, so that walking from one room to the next is no jump from bright to dark. home: the building one is in, or was in last.
  shared(dt,cam){const B=this.home,h=this.ho||(this.ho=[.09,.085,.075]),a=U.uAmbIn.value,b=this.amb0,d=U.uDay.value;let t=[.09,.085,.075];if(!b)return;
    if(B){t=B.dayl;if(!t){const n=Math.max(1,(B.b.rooms||[]).length);t=[0,0,0];for(const w of this.windowsOf(B))for(let q=0;q<3;q++)t[q]+=w.b[q]*Math.min(.9,w.a*w.bk)*.69*SHARE/n;const l=t[0]*.3+t[1]*.6+t[2]*.1,k=l>0?cl(l*.42,.055,.12)/l:0;B.dayl=t=k?t.map((v,q)=>lerp(v,l,.35)*k*[1.07,1,.90][q]):[.06,.055,.05];}}
    const k=this.jump?1:1-Math.exp(-dt*2.2),c=U.uWinC.value;for(let q=0;q<3;q++)h[q]=lerp(h[q],t[q],k);a.setRGB(b.r+c.x*h[0]*d,b.g+c.y*h[1]*d,b.b+c.z*h[2]*d);this.inl=a.r*.21+a.g*.72+a.b*.07;const V=this.vol;if(V?.now&&V.k>0){const m=V.now.mean*V.scale,q=V.at(cam.position.x,cam.position.y,cam.position.z)??m,t=EYE*m**.75*Math.max(m*.3,q)**.25;this.vl=this.jump||!this.vl?t:lerp(this.vl,t,1-Math.exp(-dt*1.6));this.inl=lerp(this.inl,this.vl,V.k);}else this.vl=0;}
  set stale(v){for(const k of this.cas)k.stale=v;}
  // Each cascade is drawn again only when the view has moved away from where it was drawn, or when something that
  // throws a shadow into it moves (moving: 1 near, 2 wide) or changed (stale). At most one wide cascade a frame.
  // cast(i,cascade) is told before a cascade is drawn, so that every module can list what belongs in it.
  cascades(cam){const off=this.off&&!U.uRealm.value.x;U.uShd.value=off?0:1;if(this.still||off){this.gone=off;return;}if(this.gone){this.gone=false;this.jump=1;}
    const S=U.uSunD.value,f=V();cam.getWorldDirection(f);f.y*=.3;f.normalize();const turned=!this.sd||this.sd.distanceToSquared(S)>1e-7;if(turned){this.sd=(this.sd||V()).copy(S);const rt=V(0,1,0).cross(S).normalize(),up=S.clone().cross(rt);for(const k of this.cas){k.rt.copy(rt);k.up.copy(up);k.turn=1;if(k.x<1e8){k.x=k.o.dot(rt);k.y=k.o.dot(up);}}}
    let near0=0,wide=0;this.cas.forEach((k,i)=>{k.age++;const busy=wide||(near0||this.late?.())&&k.age<k.every*(this.lazy?3:1)+4;const ce=cam.position.clone().addScaledVector(f,k.r*(i?.55:.62)),x=ce.dot(k.rt),y=ce.dot(k.up),off=Math.max(Math.abs(x-k.x),Math.abs(y-k.y)),lim=k.r*(i?.045:.05)*(this.lazy?2:1),every=k.every*(this.lazy?3:1);
      let due=this.jump||k.turn&&k.age>=every&&!busy||off>lim*3||!i&&off>lim||i&&off>lim&&k.age>=every&&!busy;if(!due&&this.moving>i&&k.age>=every&&!(i&&busy))due=1;if(!due&&k.stale&&k.age>[3,14,45][i]&&!busy)due=1;if(!due)return;if(i)wide=1;else near0=1;k.age=0;k.x=x;k.y=y;k.stale=k.turn=0;
      const a=Math.round(x/k.tx)*k.tx,b=Math.round(y/k.tx)*k.tx,z=Math.round(ce.dot(S)/4)*4,o=k.o.set(0,0,0).addScaledVector(k.rt,a).addScaledVector(k.up,b).addScaledVector(S,z);k.l.target.position.copy(o);k.l.position.copy(o).addScaledVector(S,230);k.l.updateMatrixWorld();k.l.target.updateMatrixWorld();k.eye=cam.position;this.cast?.(i,k);k.l.shadow.needsUpdate=true;});}
  // Finer or coarser shadow maps, for the quality setting
  detail(n){if(this.cas[0].l.shadow.mapSize.x===n)return;for(const k of this.cas){const s=k.l.shadow;s.mapSize.setScalar(n);k.tx=k.r*2/n;if(s.map){s.map.depthTexture?.dispose();s.map.dispose();s.map=null;}k.x=1e9;}U.uCsmR.value.set(...[0,1,2].map(i=>this.cas[Math.min(i,this.cas.length-1)].tx));this.jump=1;}
  // wx: {snow, rain, fog} 0..1; near: buildings whose windows matter
  update(dt,cam,indoors,near,wx){
    if(!this.now)this.set('day','clear',1);const n=this.now,t=this.to,k=this.jump===1&&this.dirty?1:1-Math.exp(-dt*.8);let ch=0;if(this.dr)this.creep(dt);else for(const q in t){if(q==='tint'){n.tint=n.tint.map((v,i)=>lerp(v,t.tint[i],k));continue;}if(q==='moon'){const v=t.el<-8?(n.el<-4?1:n.moon):(n.el>-6?0:n.moon);if(v!==n.moon)ch=1;n.moon=v;continue;}const v=Math.abs(t[q]-n[q])<1e-4*(1+Math.abs(t[q]))?t[q]:lerp(n[q],t[q],k);if(v!==n[q])ch=1;n[q]=v;}
    if(wx)for(const q in wx){if(Math.abs(wx[q]-this.wx[q])>.004||wx[q]!==this.wx[q]&&(wx[q]===0||wx[q]===1)){this.wx[q]=wx[q];ch=1;}}
    this.pend=this.pend||ch;if(this.dirty||this.pend&&this.frame%5===0){this.build();this.dirty=0;this.pend=0;}
    const cz=U.uCld.value;cz.x=(cz.x+dt*.00062*(1+this.wx.rain*2))%1;cz.y=(cz.y+dt*.00027)%1;{const b=this.su.uCb.value;b.w=(b.w+dt*.00005)%1;b.y=Math.cos(b.w*2*Math.PI);b.z=Math.sin(b.w*2*Math.PI);}
    this.cascades(cam);this.windows(cam,near);this.shared(dt,cam);contact(cam,near);const s=this.su;s.uCam.value.copy(cam.position);s.uPI.value.copy(cam.projectionMatrixInverse);s.uCW.value.copy(cam.matrixWorld);
    const P=this.post;if(P){const F=P.fu;{const o=cl(Math.max(this.wx.rain,this.wx.snow));F.uTint.value.set(...n.tint.map((v,q)=>lerp(v,[.93,1.01,1.03][q],o*(1-n.moon))));}F.uSat.value=n.sat*(1-this.wx.snow*.12)*(1-.75*(this.eye||0));F.uVig.value=n.vig+.55*(this.eye||0);F.uGrain.value=n.grain;F.uDay.value=1-n.moon;F.uExp.value=n.moon>.5?n.ex:1;P.ex.key=n.key*(1+this.wx.snow*.7);{const i=n.moon>.5?0:U.uIndoor.value;P.ex.key*=1+1.05*i;P.ex.cap=lerp(3.2,.9,i);P.ex.at=lerp(n.ex,cl(INK/(this.inl||.1),n.ex,9),i);P.ex.ad=lerp(n.ad,.4,i);P.ex.lo=n.lo;P.ex.hi=lerp(U.uVoid.value?Math.min(n.hi,n.ex*1.2):n.hi,13,i) ;}P.ex.dt=dt;if(this.jump)P.ex.snap=1;const w=this.wx;P.volU.uHaze.value=n.moon>.5?(.0026+w.snow*.003+w.rain*.002)*(.3+w.fog*1.4):0;P.volU.uHazeIn.value=n.moon>.5?.0035*(.4+w.fog*1.2):0;P.day=n.moon<.5;
      // where the sun stands in the picture, for the glow and the shafts of light through haze when it is low (post.js)
      const S=U.uSunD.value,q=this.sp||(this.sp=V());cam.getWorldDirection(q);const fr=q.dot(S),lw=cl((38-n.el)/12)*cl(fr*3)*(n.moon>.5?0:1)*(1-cl(Math.max(w.rain,w.snow)*1.2))*(1-.75*U.uIndoor.value);if(lw>0){q.copy(cam.position).addScaledVector(S,900).project(cam);P.volU.uShaft.value.set(q.x*.5+.5,q.y*.5+.5,0,lw);P.volU.uShaftC.value.copy(U.uSunC.value).multiplyScalar(.055);P.volU.uShaftC.value.y*=.90;P.volU.uShaftC.value.z*=.68;}else P.volU.uShaft.value.w=0;
      const k1=this.cas[1],sm=k1.l.shadow.map?.depthTexture,g=P.volU.uGod.value,gw=sm&&U.uShd.value&&n.moon<.5&&!this.low?(1-cl(Math.max(w.rain,w.snow)*1.2))*(1-.8*U.uIndoor.value)*cl((44-n.el)/12):0;if(gw>0){const c=U.uSunC.value;g.set(c.x*.100,c.y*.088,c.z*.066,gw);P.volU.tSh.value=sm;P.volU.uShM.value.copy(k1.l.shadow.matrix);}else g.w=0;}
    this.jump=0;this.frame++;}
}
