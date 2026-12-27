// What being high does to the picture: one more full-screen pass over the finished one (fictional effects, a game).
//   W.trip = new Trip(W, post)          Post draws through it by itself (post.trip)
//   trip.want = {weed,shroom,lsd,meth,coke,dust,down,out}   wished levels 0..1, set at any time; they may be mixed. down: a comedown, out: a blackout
//   trip.now     the levels as they are: they walk to `want` in about 2 s, back in about 4 s, and never jump
//   trip.k       0..1 strength from the settings: scales everything but `out`
//   trip.update(dt)   once a frame; dt 0 while paused holds the picture still
//   trip.on      true while something shows. Otherwise there is no pass and no render target, and the game costs what it always did
//   trip.sway    {x,y,z,fov}: camera offsets in radians and a factor for the field of view; lean(euler) adds the angles
//   trip.look(name)   only that one, at full strength at once: for tests and pictures
// Rules: nothing flashes (whole-picture brightness moves slower than .4 Hz, what is fast moves shapes by a pixel or two at the rim),
// and the middle of the picture stays readable: every distortion grows from the crosshair outwards.
// Cost: 8 to 16 texture reads a pixel, and 2 in a quarter-size picture that remembers the last moments (trails).
import * as THREE from 'three';

export const HIGHS=['weed','shroom','lsd','meth','coke','dust','down','out'];
const VS='varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}';
const HIST='precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform sampler2D tH; uniform float uK; void main(){ gl_FragColor=vec4(mix(textureLod(tC,vUv,1.).rgb,textureLod(tH,vUv,0.).rgb,uK),1.); }';
const FS=`precision highp float; varying vec2 vUv; uniform sampler2D tC; uniform sampler2D tH; uniform vec4 uA; uniform vec4 uB; uniform float uT; uniform vec2 uPx; uniform vec2 uLook; uniform float uL; uniform float uBeat; uniform vec2 uJit;
#define S(q,l) textureLod(tC,q,l).rgb
const vec3 Y=vec3(.2126,.7152,.0722);
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 pal(float a){return .5+.5*cos(a+vec3(0.,2.094,4.189));}
vec3 hue(vec3 c,float a){ const vec3 k=vec3(.57735); float s=sin(a),o=cos(a); vec3 r=c*o+cross(k,c)*s+k*dot(k,c)*(1.-o); return r+dot(c-r,Y); } // turned round the grey axis, as bright as before
// Threads: distance to the borders between wandering cells
float web(vec2 p){ vec2 i=floor(p),f=fract(p); float a=8.,b=8.; for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){ vec2 g=vec2(float(x),float(y)),o=h2(i+g); o=.5+.42*sin(uT*.22+6.2832*o); float d=length(g+o-f); if(d<a){b=a;a=d;}else b=min(b,d); } return b-a; }
float stars(vec2 p,float z){ vec2 i=floor(p),r=h2(i+z); float d=length(p-i-.2-.6*r),m=h1(i*1.7+z); return step(.62,m)*(.55+.45*sin(uT*(.7+r.x)+r.y*6.3))*(exp(-d*d*340.)+.22*exp(-d*d*36.))*(m-.4)*1.7; }
void main(){
  float W=uA.x,M=uA.y,L=uA.z,I=uA.w,K=uB.x,D=uB.y,G=uB.z,O=uB.w,t=uT,as=uPx.y/uPx.x;
  vec2 c=vUv-.5,p=vec2(c.x*as,c.y); float r=length(c*vec2(1.12,.92)),E=smoothstep(.10,.60,r),near=.22+.78*smoothstep(.02,.30,r); vec2 w=p+uLook; // w: a place that stays put when the head turns
  // ---- where to look
  vec2 v=c,q=vec2(0.);
  v*=1.-W*(.014+.010*sin(t*.55)+.035*E*sin(t*.4+1.)*.5);
  if(M+L>.003){ float ph=dot(S(vUv,uL+1.),Y)*2.2; // light and dark things breathe at different times
    vec2 a=w*vec2(5.2,4.6); a+=1.3*sin(a.yx*.63+vec2(t*.31,-t*.27)); q+=vec2(sin(a.y*1.3+t*.62+ph),cos(a.x*1.2-t*.53+ph))*(.0185*M+.0125*L);
    q+=vec2(sin(w.y*19.+t*.9+a.x),cos(w.x*17.-t*.8+a.y))*.0042*M; v*=1.-(.018+.012*sin(t*.7+ph*.4))*(M+L); }
  if(L>.003){ float z=.10*L*E*sin(t*.27); v=mat2(cos(z),sin(z),-sin(z),cos(z))*v; q+=normalize(p+1e-4)*sin(r*30.-t*1.5)*.0046*L; }
  if(D>.003){ vec2 a=w*3.1; q+=(vec2(vn(a+vec2(t*.16,4.)),vn(a.yx+vec2(9.,-t*.14)))-.5)*.030*D; v*=1.-.03*D*E; }
  v*=1.+I*.16*r*r*E-(.03*E+.006)*I-K*E*(.012+.020*uBeat);
  v+=q*near*(.35+.65*E)*vec2(1./as,1.)*1.25+uJit*uPx*(I*(.15+2.1*E)); 
  vec2 V=v+.5;
  // ---- the picture, its colours a little apart, and a wide soft copy of it
  vec2 ca=c*E*(.008*M+.016*L+.011*D+.0035*K+.006*G+.003*W); float lo=E*(1.1*W+.9*G+.5*L)+O*(uL-.6);
  vec3 s=vec3(S(V+ca,lo).r,S(V,lo).g,S(V-ca,lo).b),s0=s; vec2 o=uPx*exp2(uL)*.75;
  float lb=uL+O*1.2; vec3 b=(S(V+o*vec2(.4,1.),lb)+S(V+o*vec2(-1.,.4),lb)+S(V+o*vec2(-.4,-1.),lb)+S(V+o*vec2(1.,-.4),lb))*.25;
  if(G>.003){ vec2 d=vec2(.0085+.0035*sin(t*.55),.0035*sin(t*.41+1.))*G*(.3+.9*E); s=mix(s,S(V+d,lo+.6),.42*min(1.,G*2.)); } // seeing double
  if(I+K>.003){ vec3 n=(S(V+vec2(uPx.x,0.),0.)+S(V-vec2(uPx.x,0.),0.)+S(V+vec2(0.,uPx.y),0.)+S(V-vec2(0.,uPx.y),0.))*.25; s=max(s+clamp(s-n,-.16,.16)*(1.7*I+.75*K)+(s-b)*(.20*I+.08*K),0.); }
  s=mix(s,b,clamp(W*(.10+.45*E)+D*.12*E+O*1.3,0.,1.));
  float an=t*.32+w.x*2.1+sin(w.y*2.7+t*.21)*1.1; // the colour wheel over the picture
  if(L>.003){ // the rim folds into a slow kaleidoscope
    float a=atan(p.y,p.x)+t*.05,n=.7854,R=length(p),f=abs(mod(a,n*2.)-n)-t*.05+.55; vec2 k=vec2(cos(f),sin(f))*(.07+.36*abs(fract(R*1.7+.11*cos(a*8.)-t*.018)*2.-1.)); k.x/=as;
    vec3 m=S(.5+k,1.2); float e=smoothstep(.27,.60,r+.055*cos(a*8.)*smoothstep(.1,.35,r)); s=mix(s,m*1.12,e*.82*L);
    float g=log(R+.05)*7.5,l1=abs(sin(g+t*.33+sin(a*4.)*.8)),l2=abs(sin(a*8.+g*.5-t*.2)); float ln=smoothstep(.16,.0,l1)+smoothstep(.16,.0,l2)*.8,l3=abs(sin(g*2.+t*.33-sin(a*8.)*1.1)); ln+=smoothstep(.14,.0,l3)*.6; s+=(pal(g*.8+a*2.+t*.4)*1.25-.25)*ln*smoothstep(.20,.58,r)*.46*L*(.40+.8*dot(b,Y)); }
  // ---- what moved leaves light behind (a still picture leaves nothing)
  vec3 T=textureLod(tH,V,0.).rgb-s0; float far=.30+.70*smoothstep(.03,.35,r);
  s+=max(T,0.)*far*(.85*W+.25*M)*vec3(1.,.86,.62); s+=T*far*(.30*G+.22*D);
  if(L>.003){ float d=dot(T,Y); s+=(max(hue(T,an*2.),0.)*.7+pal(an*3.+r*9.)*abs(d)*.8)*far*L; }
  // ---- colours
  float l=dot(s,Y),bl=dot(b,Y); s=max(s,0.);
  if(W>.003){ vec3 g=mix(vec3(l),s,1.08)*vec3(1.13,1.,.74)+vec3(.040,.022,.004); g=mix(g,g*g*(3.-2.*g),.18); g+=(1.-g)*max(b-.40,0.)*vec3(1.05,.62,.26)*.80; g+=(1.-g)*vec3(1.,.55,.18)*(.03+.12*min(bl,.6))*E; s=mix(s,g,W); }
  if(M>.003){ float hi=max(s.r,max(s.g,s.b)),lw=min(s.r,min(s.g,s.b)),sa=hi-lw,gr=clamp((s.g-max(s.r*.94,s.b))*7.,0.,1.),re=clamp((s.r-max(s.g,s.b))*5.,0.,1.);
    vec3 g=mix(vec3(l),s,1.30+.55*gr+.45*re); g*=mix(vec3(1.),vec3(.86,1.10,.80),gr)*mix(vec3(1.),vec3(1.14,.93,.92),re); g+=vec3(.012,.020,.024);
    float d=l-bl; g+=(pal(an*1.6+l*7.)-.42)*min(abs(d)*2.6,.30)*(.35+.65*E); // soft rainbows where light meets dark
    float mid=smoothstep(.10,.30,l)*smoothstep(.86,.56,l); vec2 a=w*4.2+vec2(t*.02,-t*.014); a+=.34*sin(a.yx*2.3+t*.17)+.12*sin(a.yx*6.1-t*.13);
    float x=web(a),y=web(a*2.6+7.),th=smoothstep(.095,.0,x)+.55*smoothstep(.13,.0,y)*smoothstep(.75,.05,x); g+=(mix(vec3(.55,.95,.62),vec3(1.,.72,.86),.5+.5*sin(an*1.3))*th*.20-.05*smoothstep(.0,.5,x))*mid*(.35+.65*E); s=mix(s,max(g,0.),M); }
  if(L>.003){ float k=dot(s,Y); vec3 g=hue(mix(vec3(k),s,1.75),(an+k*3.4)*1.15); g+=(pal(an*1.7+k*8.+r*3.)-.5)*(.12+.62*k*(1.12-k)); s=mix(s,max(g,0.),L*(.52+.44*E)); }
  if(K>.003){ vec3 g=1.-pow(max(1.-s,0.),vec3(1.45)); float k=dot(g,Y); g=mix(vec3(k),g,1.16); g=mix(g,g*g*(3.-2.*g),.35); g=mix(g*vec3(.95,1.,1.07),vec3(.84,.96,1.12)*k,.30+.45*smoothstep(.45,.9,k)); g+=(1.-g)*(max(b-.55,0.)*vec3(.45,.65,.9)*.55+vec3(.42,.72,1.)*(.07+.40*min(bl,.6)+.03*sin(t*1.9))*smoothstep(.26,.66,r)); s=mix(s,g,K); }
  if(I>.003){ float k=dot(s,Y); vec3 g=mix(vec3(k),s,.42)*vec3(.88,1.01,1.13); float pv=clamp(dot(S(vec2(.5),12.),Y),.07,.42); g=max((g-pv)*1.42+pv*.97,g*.42); g=mix(g,vec3(.82,.95,1.)*k,.22); float R=length(c*vec2(1.,1.12)); g*=1.-.88*smoothstep(.22,.64,R+.012*sin(atan(p.y,p.x)*9.+t*.6)); g+=vec3(.0,.012,.022)*E; s=mix(s,g,I); }
  if(D>.003){ // the other world: bright turns to dusk, colours to their opposites, outlines glow, stars where it is dark
    float k=dot(s,Y),x=smoothstep(.40,.82,mix(k,bl,.5)),y=k*(1.-.74*x); vec3 g=max(2.*k-s,0.); g=mix(vec3(k),g,.55)/max(k,.02)*y; float ink=vn(w*3.+vec2(t*.07,vn(w*5.-t*.05)*1.6)); y*=.72+.5*ink;
    vec3 v3=mix(mix(vec3(.030,.010,.085),vec3(.30,.13,.62),smoothstep(.0,.34,y)),vec3(.86,.74,1.),smoothstep(.26,.80,y)); g=mix(g*1.15,v3,.68)+abs(k-bl)*vec3(.55,.34,1.)*.75; g+=vec3(.05,.10,.20)*smoothstep(.55,.85,ink)*.6;
    float dk=smoothstep(.40,.10,y); g+=(stars(w*13.,0.)*vec3(.95,.90,1.)+stars(w*24.+5.,3.)*vec3(.70,.78,1.)*.8)*dk*(.35+.65*smoothstep(.02,.12,r)); g*=1.-.45*smoothstep(.32,.70,r); s=mix(s,max(g,0.),D*.92); }
  if(G>.003){ float k=dot(s,Y); vec3 g=mix(vec3(k),s,.24)*vec3(.90,.97,.84); g=mix(g,vec3(.30,.33,.28),.16)*.90; g*=1.-.72*smoothstep(.22,.70,r+.012*sin(t*.5)); s=mix(s,g,G); }
  if(O>.003){ // the lids come down
    float a=.86*(1.-smoothstep(.10,.96,O))+.012*sin(t*.6)*(1.-O),y=abs(c.y+.05*O)/max(a*sqrt(max(1.-c.x*c.x*1.9,.02)),1e-3); s*=1.-smoothstep(.45,1.12,y)*smoothstep(.0,.35,O); s*=1.-smoothstep(.15,1.,O); }
  float any=min(1.,(W+M+L+I+K+D+G+O)*4.); s+=(h1(gl_FragCoord.xy)-.5)*any*.0078*(1.-O); gl_FragColor=vec4(s,1.); }`;

export class Trip{
  constructor(W,post){ this.W=W;this.post=post;post.trip=this;this.k=1;this.t=0;this.on=false;this.want={};this.now={};for(const n of HIGHS)this.want[n]=this.now[n]=0;
    this.sway={x:0,y:0,z:0,fov:1};this.off=0;this.dt=0;this.wait=0;this.beat=0;this.jt=0;this.yaw=null;this.i=0;this.sz=new THREE.Vector2(); }
  // The shaders are asked for when the first level is wished for; until the driver has them the levels stay at 0
  ready(dt){ if(this.ok)return true; const P=this.post,R=P.R;
    if(!this.m){ const M=(f,u)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:f,uniforms:u,depthTest:false,depthWrite:false,toneMapped:false}),v=x=>({value:x}),C=v(null),H=v(null);
      this.u={tC:C,tH:H,uA:v(new THREE.Vector4()),uB:v(new THREE.Vector4()),uT:v(0),uPx:v(new THREE.Vector2()),uLook:v(new THREE.Vector2()),uL:v(4),uBeat:v(0),uJit:v(new THREE.Vector2())};this.m=M(FS,this.u);this.hu={tC:C,tH:v(null),uK:v(0)};this.mh=M(HIST,this.hu);
      const q=P.q,m=q.material,rt=R.getRenderTarget();R.setRenderTarget(null);for(const x of[this.m,this.mh]){q.material=x;R.compile(P.sc,P.cam);}q.material=m;R.setRenderTarget(rt);return false; }
    this.wait+=dt; if(this.wait<4&&![this.m,this.mh].every(m=>R.properties.get(m).currentProgram?.isReady()))return false; return this.ok=true; }
  update(dt){ dt=Math.min(dt,.1);const w=this.want,n=this.now,s=this.sway;let any=0,go=0;for(const k of HIGHS)if(w[k]>.003||n[k]){any=1;break;}
    if(!any){ if(this.on||s.fov!==1){this.on=false;s.x=s.y=s.z=0;s.fov=1;}if(this.rC&&(this.off+=dt)>6)this.free();return; }
    if(!this.ready(dt))return;
    for(const k of HIGHS){ const to=Math.max(0,Math.min(1,+w[k]||0)),d=to-n[k],a=Math.abs(d),v=Math.max(.06,d>0?Math.min(.75,a*3):Math.min(.38,a*1.5))*dt; n[k]=a<=v?to:n[k]+Math.sign(d)*v; if(n[k]*(k==='out'?1:this.k)>.003)go=1; }
    this.on=!!go;this.off=0;this.dt+=dt;const t=this.t+=dt,K=this.k,N=k=>n[k]*K,{sin,exp}=Math,we=N('weed'),sh=N('shroom'),ls=N('lsd'),me=N('meth'),co=N('coke'),du=N('dust'),dn=N('down'),ou=n.out;
    this.beat=(this.beat+dt*1.55)%1;const b=this.beat;this.bv=exp(-((b-.12)**2)*160)+.6*exp(-((b-.36)**2)*160); // heart: 93 a minute, felt as a small pull at the rim
    if((this.jt+=dt)>.045){this.jt%=.045;const j=this.j||(this.j=[0,0,0,0]);j[0]=j[2];j[1]=j[3];j[2]=Math.random()*2-1;j[3]=Math.random()*2-1;}
    const f=we*.6+sh+ls*1.2+du*.9+dn*1.1+ou*2.2;
    s.x=(sin(t*.61)+.5*sin(t*.37+2))*.0062*f+sin(t*9.1)*.0007*me-.10*ou*ou; s.y=(sin(t*.47+1)+.5*sin(t*.29))*.0075*f+sin(t*7.7+1)*.0007*me; s.z=sin(t*.39+.5)*(.010*we+.018*sh+.034*ls+.020*du+.024*dn+.05*ou)+.05*ou*ou;
    s.fov=1+sin(t*.45)*(.010*we+.018*sh+.026*ls+.012*du)+.06*me+.035*co-.03*dn-.05*ou; }
  lean(e){ const s=this.sway;e.x+=s.x;e.y+=s.y;e.z+=s.z; }
  look(n,v=1){ for(const k of HIGHS)this.want[k]=this.now[k]=k===n?v:0;this.ready(0);this.ok=true;this.on=n!=null&&v>0; }
  free(){ for(const r of[this.rC,...(this.rH||[])])r?.dispose();this.rC=this.rH=null;this.off=0; }
  // Where the finished picture goes: null is the screen, as ever
  rt(){ if(!this.on)return null; const s=this.post.R.getDrawingBufferSize(this.sz),w=s.x,h=s.y,F={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false};
    if(this.rC?.width!==w||this.rC.height!==h){ this.free();this.fresh=1; // the small copies of the picture (mip levels) stand in for wide blurs
      this.rC=new THREE.WebGLRenderTarget(w,h,{...F,minFilter:THREE.LinearMipmapLinearFilter,generateMipmaps:true,wrapS:THREE.MirroredRepeatWrapping,wrapT:THREE.MirroredRepeatWrapping});this.rH=[0,1].map(()=>new THREE.WebGLRenderTarget(Math.max(1,w>>1),Math.max(1,h>>1),{...F,type:this.post.type}));this.u.uPx.value.set(1/w,1/h);this.u.uL.value=Math.max(1,Math.log2(h/72)); }
    return this.rC; }
  draw(){ if(!this.on||!this.rC)return; const P=this.post,u=this.u,n=this.now,K=this.k,N=k=>n[k]*K,j=this.j||[0,0,0,0],f=this.jt/.045,{exp,max,min}=Math;
    u.uA.value.set(N('weed'),N('shroom'),N('lsd'),N('meth'));u.uB.value.set(N('coke'),N('dust'),N('down'),n.out);u.uT.value=this.t;u.uBeat.value=this.bv||0;u.uJit.value.set(j[0]+(j[2]-j[0])*f,j[1]+(j[3]-j[1])*f);
    { const e=P.c.uCW.value.elements,y=Math.atan2(e[8],e[10]),p=Math.asin(max(-1,min(1,-e[9]))),z=P.c.uP.value.elements[5]*.5;let d=this.yaw==null?0:y-this.yaw;d-=Math.round(d/6.28318531)*6.28318531;this.yaw=y;this.ya=((this.ya||0)+d)%60;u.uLook.value.set(-this.ya*z,p*z); }
    const tau=max(.04,.20*N('weed'),.22*N('shroom'),.50*N('lsd'),.22*N('dust'),.20*N('down')),a=this.rH[this.i],b=this.rH[this.i^=1];
    u.tC.value=this.rC.texture;this.hu.tH.value=a.texture;this.hu.uK.value=this.fresh?0:exp(-this.dt/tau);this.fresh=0;this.dt=0;P.pass(this.mh,b);u.tH.value=b.texture;P.pass(this.m,null); }
}
