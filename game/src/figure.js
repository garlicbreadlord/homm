// The figure every person of the town is made of: shapes from MakeHuman and clothes hung on them (tools/people makes and packs them),
// joined here into one body whose joints bend, with a straw hat and glasses added in code, and the shader that paints it.
import * as THREE from 'three';
import {loadBytes,unstep} from './blob.js';
const {sin,cos,abs,min,max,PI,exp,sign}=Math,mixf=(a,b,t)=>a+(b-a)*t;
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p;
export const PART=['hips','chest','head','upperArmL','upperArmR','foreArmL','foreArmR','handL','handR','thighL','thighR','shinL','shinR','footL','footR'],NB=PART.length;
export const [HIPS,CHEST,HEAD,UAL,UAR,FAL,FAR,HAL,HAR,THL,THR,SHL,SHR,FTL,FTR]=PART.map((_,i)=>i);
// where the joints are in the rest pose. Left is -x
export const JOINT=[[0,.93,0],[0,1.05,0],[0,1.495,-.002],[-.172,1.398,.004],[.172,1.398,.004],[-.172,1.126,.004],[.172,1.126,.004],[-.172,.864,0],[.172,.864,0],[-.092,.91,0],[.092,.91,0],[-.092,.485,-.004],[.092,.485,-.004],[-.092,.085,.004],[.092,.085,.004]];
export const PARENT=[-1,0,1,1,1,3,4,5,6,0,0,9,10,11,12];
// what a person can wear. One top, one bottom, one head. The first 24 also reach the shader
export const BIT={tee:1,jacket:2,sweater:4,shorts:8,skirt:16,head0:32,head1:64,head2:128,beard:256,shirt:512,sunhat:1024,glasses:2048,head3:4096,short:8192,messy:1<<14,long:1<<15,bob:1<<16,pony:1<<17,cap:1<<19,blouse:1<<20,trousers:1<<21,head4:1<<24,head5:1<<25,head6:1<<26,head7:1<<27};
const HEADS=[0,1,2,3,4,5,6,7].reduce((a,i)=>a|BIT['head'+i],0),TOPS=BIT.tee|BIT.jacket|BIT.sweater|BIT.shirt|BIT.blouse;
// Other heads may lie in people.bin (tools/people/friends.py): then everybody has one of those, and the hair that belongs to it
export let FRIENDS=null;const FACE=[32,64,128,4096,8192,1<<14,1<<15,1<<16],OWN=BIT.beard|BIT.glasses|BIT.sunhat|BIT.cap|BIT.short|BIT.messy|BIT.long|BIT.bob|BIT.pony;
export const wears=L=>{let b=L.bits;if(FRIENDS){b=b&~(HEADS|OWN|BIT.skirt|BIT.blouse);if(!(b&TOPS))b|=BIT.shirt;if(!(b&BIT.shorts))b|=BIT.trousers;return(b|FACE[(L.who||0)%FACE.length])>>>0;}if(!(b&HEADS))b|=L.f?BIT.head4:BIT.head0;if(!(b&TOPS))b|=BIT.shirt;if(!(b&(BIT.shorts|BIT.skirt)))b|=BIT.trousers;return b>>>0;};
// what is painted how: 0 shirt, 1 head, 2 skin, 3 trousers and skirts, 4 straw, 5 frame of glasses, 6 hair, 7 shoes, 8 jacket, 9 eyes, 10 lashes, 11 cap
let DATA=null,TEX=null;
export async function loadFigure(){if(DATA)return;const b=await loadBytes('people.png'),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),d=b.subarray(4+n),S=32;FRIENDS=h.friends||null;
  DATA=h.parts.map(p=>{const v=unstep(d.subarray(p.v,p.v+p.n*S),S),D=new DataView(v.buffer),N=p.n,o={...p,P:new Float32Array(N*3),N:new Float32Array(N*3),M:new Float32Array(N*3),F:new Float32Array(N*3),H:new Float32Array(N*3),T:new Float32Array(N*2),B:new Float32Array(N*3),C:new Float32Array(N),I:new Uint16Array(unstep(d.subarray(p.x,p.x+p.i*2),2).buffer)};
    for(let i=0;i<N;i++){const a=i*S;for(let c=0;c<3;c++){o.P[i*3+c]=D.getInt16(a+c*2,true)/16000;o.N[i*3+c]=D.getInt8(a+10+c)/127;o.M[i*3+c]=D.getInt8(a+13+c)/127;o.F[i*3+c]=D.getInt16(a+16+c*2,true)/50000;o.H[i*3+c]=D.getInt16(a+22+c*2,true)/50000;}for(let c=0;c<2;c++){o.T[i*2+c]=D.getInt16(a+6+c*2,true)/32000;o.B[i*3+c]=D.getUint8(a+28+c);}o.B[i*3+2]=D.getUint8(a+30)/255;o.C[i]=D.getUint8(a+31)/200;}return o;});}
export function textures(){if(TEX)return TEX;const t=(f,cs)=>{const t=new THREE.TextureLoader().load(url('models/people_'+f+'.webp'));t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t;};return TEX={pC:{value:t('c',1)},pN:{value:t('n')},pM:{value:t('m')},pH:{value:t('h')}};}

export function buildFigure(q){ // q: 1 near by, 0 far off
  const P=[],N=[],M=[],T=[],S=[],V=[],F=[],H=[],I=[],W=[],need=[],lv=[];let LV=0;
  const add=(x,y,z,n,m,u,v,b0,b1,w,zone,bit,f,h)=>{P.push(x,y,z);N.push(...n);M.push(...m);T.push(u,v);S.push(b0,b1,w,zone);need.push(bit>>>0);lv.push(LV);V.push(q?0:bit);F.push(...f);H.push(...h);W.push(w>.5?b1:b0);}; // near by, only what is worn is in the index (Crowd.worn), so the shader need not look
  for(const d of DATA){if(!!d.q!==!!q)continue;LV=d.l||0;const o=P.length/3,t=(a,i)=>a.subarray(i*3,i*3+3);
    for(let i=0;i<d.n;i++)add(...t(d.P,i),t(d.N,i),t(d.M,i),d.T[i*2],d.T[i*2+1],d.B[i*3],d.B[i*3+1],d.B[i*3+2],d.z+(d.z===6||d.z===13?min(1,d.C[i])*.4-.2:d.z===1&&!q?.25:0),d.b,t(d.F,i),t(d.H,i));for(const i of d.I)I.push(o+i);}
  LV=0;
  // things made here: a grid of points, smooth normals
  const O=[0,0,0],grid=(n,m,g,zone,bit,flip)=>{const o=P.length/3,p=[0,0,0],Q=[],w=m+1,X=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){g(i/n,j/m,p);Q.push(...p);}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*w+j,c=a+w;X.push(a,a+1,c,a+1,c+1,c);}if(flip)for(let i=0;i<X.length;i+=3)[X[i+1],X[i+2]]=[X[i+2],X[i+1]];
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(Q,3));G.setIndex(X);G.computeVertexNormals();const K=G.attributes.normal;for(let i=0;i<=n;i++){const a=i*w,c=a+m;if(abs(Q[a*3]-Q[c*3])+abs(Q[a*3+2]-Q[c*3+2])<1e-6){const s=[0,1,2].map(k=>K.array[a*3+k]+K.array[c*3+k]),l=Math.hypot(...s)||1;for(const e of[a,c])K.setXYZ(e,s[0]/l,s[1]/l,s[2]/l);}}
    for(let i=0;i<Q.length/3;i++){const n=[K.getX(i),K.getY(i),K.getZ(i)];add(Q[i*3],Q[i*3+1],Q[i*3+2],n,n,.25,.5,HEAD,HEAD,0,zone,bit,O,O);}for(const i of X)I.push(o+i);};
  const n=(a,b)=>q?a:b;
  const hat=k=>(u,v,o)=>{const a=(v-.5)*2*PI,b=u>.5?(u-.5)*2:0,r=u<.36?.098*(u/.36)**.6:u<.5?.104:.104+b*.1;o[0]=sin(a)*r;o[2]=-.066-cos(a)*r*1.16;o[1]=(u<.36?1.800-.015*(u/.36)**3-.012*exp(-((o[0]/.03)**2)):u<.5?mixf(1.782,1.712,(u-.36)/.14):1.712-.016*b+.014*b*b+.014*b*sin(a)**2)+k;};
  grid(n(12,6),n(24,12),hat(0),4,BIT.sunhat,1);grid(n(12,6),n(24,12),hat(-.003),4,BIT.sunhat,0);
  if(q)for(const s of[-1,1]){ // glasses: two rims, a bridge and arms
    const wire=(m,g,r)=>grid(m,4,(u,v,o)=>{const e=1e-3,a=g(u),b=g(u+e),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,t=d.map(x=>x/l),up=abs(t[1])>.9?[0,0,1]:[0,1,0],x=[t[1]*up[2]-t[2]*up[1],t[2]*up[0]-t[0]*up[2],t[0]*up[1]-t[1]*up[0]],k=Math.hypot(...x),X=x.map(c=>c/k),Y=[t[1]*X[2]-t[2]*X[1],t[2]*X[0]-t[0]*X[2],t[0]*X[1]-t[1]*X[0]],w=v*2*PI;for(let i=0;i<3;i++)o[i]=a[i]+(X[i]*cos(w)+Y[i]*sin(w))*r;},5,BIT.glasses,0);
    const R=u=>{const a=u*2*PI,c=cos(a),d=sin(a),x=.0335+sign(c)*abs(c)**.8*.0245;return[s*x,1.6355+sign(d)*abs(d)**.8*.0190,-.1555+max(0,x-.022)**2*10];};wire(18,R,.0014);
    wire(3,u=>[s*.0095*(1-u),1.6395+.002*sin(u*PI*.5),-.1555-.004*u],.0013);wire(5,u=>[s*mixf(.0585,.0800,min(1,u*2.2)),1.643-.012*max(0,u-.75)*4,mixf(-.143,-.035,u)],.0014);}
  const g=new THREE.BufferGeometry(),at=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));at('position',P,3);at('normal',N,3);at('uv',T,2);at('aS',S,4);at('aV',V,1);at('aF',F,3);at('aH',H,3);at('aM',M,3);g.setIndex(I);g.userData.part=W;g.userData.need=need;g.userData.lv=lv;return g;}

// ------------------------------------------------------------------ drawing
// A person's row in the table: NB x 3 texels of pose, then skin+blink, top+pattern, bottom+kind, hair+womanly, shoe+stout, hat+bits, face+number of marks, jacket+open mouth, where the eyes look (metres)+eye colour+age, marks (place, size of the hole), 4 stains (size, how fresh, how far it ran, seed)
export const ROW=NB*3,MARKS=6,MK=ROW+9,TW=MK+MARKS*2;
const PT='uniform highp sampler2D tP;\n';
export const VDEF=PT+`attribute vec4 aS;attribute float aV;attribute vec3 aF;attribute vec3 aH;attribute vec3 aM;attribute float aId;
vec4 pt(int x){return texelFetch(tP,ivec2(x,int(aId+.5)),0);}
vec3 bone(float b,vec3 p,float w){int i=int(b+.5)*3;vec4 q=vec4(p,w);return vec3(dot(pt(i),q),dot(pt(i+1),q),dot(pt(i+2),q));}
`;
export const VP=VDEF+'flat varying float vI;varying vec3 vR;flat varying float vZ;varying vec2 vT;\n';
export const POSE=(a,n)=>`{float wm_=pt(${ROW+3}).w,hv_=pt(${ROW+4}).w;vec4 f_=pt(${ROW+6});int need=int(aV+.5),has=int(pt(${ROW+5}).w+.5);
vec3 q_=position,no_=normal;float y_=position.y;
if(aS.w>.9&&aS.w<1.1||aS.w>9.5&&aS.w<10.5){ // a head near by: lids and jaw move, and every face is a little different
 q_+=aF*pt(${ROW}).w+aH*pt(${ROW+7}).w;float lo=smoothstep(1.625,1.560,y_)*smoothstep(1.485,1.535,y_);q_.x*=1.+f_.x*lo;q_.y+=f_.z*(y_-1.625)*lo;
 q_.z-=f_.y*exp(-pow(q_.x/.016,2.)-pow((y_-1.602)/.020,2.))*step(q_.z,-.11);
}else{q_+=aF*wm_+aH*hv_;no_=normalize(mix(normal,aM,wm_));
 if(aS.w>2.5&&aS.w<3.5&&(has&16)==0)q_.xz*=1.-.05*smoothstep(.76,.83,y_); // the waistband stays under the shirt
 if(aS.w<.5&&(has&16)!=0)q_.xz*=1.-.05*smoothstep(1.03,.99,y_);
 if(aS.w<.5&&(has&2)!=0)q_.xz*=1.-.05*smoothstep(1.34,1.28,y_);}
${a}=bone(aS.x,q_,1.)*(1.-aS.z)+bone(aS.y,q_,1.)*aS.z;${n}
if(need!=0&&(has&need)==0)${a}=vec3(0.,-500.,0.);}`;
export const VERT=POSE('transformed',`vec3 n_=bone(aS.x,no_,0.)*(1.-aS.z)+bone(aS.y,no_,0.)*aS.z;vNormal=normalize(normalMatrix*n_);vR=position;vZ=aS.w;vI=aId;vT=uv;`)+'\n';
export const FP=PT+`uniform sampler2D pC;uniform sampler2D pN;uniform sampler2D pM;uniform sampler2D pH;flat varying float vI;varying vec3 vR;flat varying float vZ;varying vec2 vT;
vec4 pt(int x){return texelFetch(tP,ivec2(x,int(vI+.5)),0);}
vec3 upk(float f){vec3 c=vec3(mod(f,16.),mod(floor(f/16.),16.),floor(f/256.))/15.;return c*c;}
`;
export const NRM=`{ float zn=floor(vZ+.5),r1=.85,ns=1.,dist=length(vViewPosition),fine=smoothstep(7.,2.,dist),bump=0.;vec3 p=vR;float side=abs(p.x);
 vec4 pSkin=pt(${ROW})*vec4(.80,.70,.66,1.),pTop=pt(${ROW+1}),pBot=pt(${ROW+2}),pHair=pt(${ROW+3}),pHat=pt(${ROW+5}),pOut=pt(${ROW+7}),pEye=pt(${ROW+8});int has=int(pHat.w+.5);
 vec3 c=texture2D(pC,vT).rgb*2.,k=texture2D(pM,vT).rgb,nt=texture2D(pN,vT).xyz;vec2 nm=nt.xy*2.-1.;vec4 st=texture2D(pH,vT);
if(zn>2.5&&zn<3.5&&(has&16)==0&&p.y>.79||zn<.5&&((has&16)!=0&&(p.y<.78||!gl_FrontFacing&&p.y<1.12)||(has&2)!=0&&(side>.14||p.z>-.01&&p.y<1.36)))discard; // hidden under what hangs over it
 if(zn<.5||zn>2.5&&zn<3.5||zn>7.5&&zn<8.5||zn>10.5&&zn<11.5){ // cloth
  vec3 dy=zn<.5?pTop.rgb:zn<3.5?pBot.rgb:zn<9.?pOut.rgb:pHat.rgb;float pat=zn<.5?mod(pTop.w,8.):0.,kd=pBot.w;if((has&2)!=0)pat=pat==3.?0.:pat;vec2 u=vec2(side>.15?p.z+.31:p.x,p.y);
  vec3 dots=vec3(.88,.85,.8);float dt=0.;
  if(pat>3.5||zn>2.5&&zn<3.5&&mod(floor(kd/4.),2.)>.5){ // rows of dots round the body, a whole number in each; measured on the cloth as it hangs, so they stay round
   float iy=floor(p.y*24.),k2,n_,t_,sl=side>.15&&zn<.5?1.:0.;vec2 e=sl>.5?vec2(p.z+.31,1.):vec2(p.x,-(p.z-.005)*1.35),ex=dFdx(e),ey=dFdy(e);vec3 Px=dFdx(-vViewPosition),Py=dFdy(-vViewPosition);float vx=dFdx(p.y),vy=dFdy(p.y);
   if(sl>.5){k2=1.;n_=24.;t_=e.x*n_;}else{k2=dot(e,e);n_=floor(131.*(.165+max(0.,1.-(iy+.5)/24.)*.16)+.5)/6.28318;t_=atan(e.x,e.y)*n_;}
   float ux=(e.y*ex.x-e.x*ex.y)/k2,uy=(e.y*ey.x-e.x*ey.y)/k2,D=ux*vy-uy*vx;D=abs(D)<1e-12?1e-12:D;vec3 off=(Px*vy-Py*vx)/D*((fract(t_+mod(iy,2.)*.5)-.5)/n_)+(Py*ux-Px*uy)/D*((fract(p.y*24.)-.5)/24.);dt=smoothstep(.0100,.0084,length(off));}

  if(pat>.5&&pat<1.5)dy=mix(dy,vec3(.86,.85,.82),smoothstep(.46,.5,abs(fract(p.y*20.)-.5)+.25)*.85);
  else if(pat>1.5&&pat<2.5){vec2 g=abs(fract(u*15.)-.5);float a=smoothstep(.27,.23,g.x),b=smoothstep(.27,.23,g.y);dy=mix(dy,dy*.3,(a+b)*.42);dy=mix(dy,vec3(.8,.77,.7),(smoothstep(.46,.485,g.x)+smoothstep(.46,.485,g.y))*.4);}
  else if(pat>2.5&&pat<3.5)dy=mix(dy,vec3(.82,.8,.76),smoothstep(1.27,1.275,p.y)*smoothstep(1.33,1.325,p.y));
  else if(pat>3.5)dy=mix(dy,dots,dt);
  if(zn>2.5&&zn<3.5){if(mod(floor(kd/4.),2.)>.5)dy=mix(dy,dots,dt);
   if(mod(kd,2.)>.5){c*=.84+.30*vn(u*vec2(700.,160.));float fade=.20*exp(-pow((p.y-.66)/.17,2.))*smoothstep(.0,-.06,p.z)+.12*exp(-pow((p.y-.86)/.07,2.))*smoothstep(.04,.09,p.z);dy=mix(dy,vec3(.42,.5,.6),fade*(.7+.6*vn(p.xy*60.)));dy=mix(dy,vec3(.42,.5,.6),.35*smoothstep(.95,.62,c.g)*fine);}} // denim, worn at the thigh and along its creases
  float w=sin((u.x+u.y*.5)*3300.)*sin((u.y-u.x*.4)*3300.);c*=1.+.05*w*fine;
  if(zn<.5&&(has&4)!=0)c*=1.+.16*(abs(fract(u.x*170.+.25*sin(u.y*900.))-.5)-.25)*2.*fine; // knitted
  c*=dy;c=mix(c,dot(dy,vec3(.33))>.35?vec3(.30,.27,.23):vec3(.62,.59,.53),k.r);r1=mix(.88,.4,k.r);
  if((has&16)!=0&&zn>2.5&&zn<3.5)gAO*=mix(.72,1.,smoothstep(1.0,.8,p.y));
 }else if(zn<2.5){ // skin
  float lum=dot(pSkin.rgb,vec3(.33)),pale=smoothstep(.10,.50,lum),wm=pHair.w,age=pEye.w,sd=fract(pTop.r*7.3+pBot.g*13.7+pSkin.g*5.1);
  float br=0.,lp=0.,hr=0.;if(zn<1.5){br=k.r;lp=k.g;hr=k.b;}
  float l0=dot(c,vec3(.3,.6,.1));c=mix(vec3(l0),c,mix(.55,1.05,pale));c=mix(c,vec3(l0),lp*.8);
  c*=pSkin.rgb*mix(vec3(.86,1.,1.10),vec3(1.),smoothstep(.05,.32,lum));float mot=vn(p.xy*70.+p.zz*50.)*.6+vn(p.xy*190.+p.zz*90.)*.4;c*=mix(vec3(1.),mix(vec3(.98,.93,.93),vec3(1.03,.88,.85),pale),mot*.55);r1=.50+.10*mot;ns=.95;
  if(zn<1.5){
   c*=1.-.22*pale*step(.70,sd)*smoothstep(.62,.74,vn(p.xy*410.+3.))*smoothstep(1.63,1.61,p.y)*smoothstep(1.57,1.59,p.y); // freckles
   if(age>.5)c*=1.-.10*smoothstep(.55,.8,vn(p.xy*120.+p.zz*60.));
   vec3 lc=pSkin.rgb*mix(vec3(.86,.60,.60),vec3(.96,.56,.54),pale)*l0;c=mix(c,lc,lp*mix(.50,.80,wm));r1=mix(r1,.36,lp*.7);
   vec3 hc=pHair.rgb;float bd=nt.z*(1.-wm);if((has&256)!=0){float hs=vn(vec2(p.x*900.,p.y*260.+p.z*500.));c=mix(c,hc*(.45+.9*hs),smoothstep(.15,.55,bd+hs*.25-.12)*.92);r1=mix(r1,.7,bd);}else c=mix(c,c*.70+hc*.04,bd*mix(.12,.55,sd)*(.7+.6*vn(p.xy*900.)));
   vec3 bc=mix(hc*.75,pSkin.rgb*.42,step(.38,dot(hc,vec3(.33))));c=mix(c,bc,br*mix(.86,.78,wm));r1=mix(r1,.7,br);
   if((has&${BIT.short|BIT.messy|BIT.long|BIT.bob|BIT.pony})!=0)c=mix(c,hc*(.55+.5*vn(p.xz*400.)),hr*.95);else c=mix(c,c*.62+hc*.10,hr*.62*(.8+.4*vn(p.xz*700.))); // skin of the head under hair, or shaved
  }
 }else if(zn<4.5){float w=sin(atan(p.x,p.z+.066)*150.)*sin(length(p.xz+vec2(0.,.066))*900.+p.y*900.);c=vec3(.62,.49,.29)*(.9+.14*vn(p.xz*60.)+w*.1*fine);bump=w*.0003*fine;nm=vec2(0.);if(p.y>1.713&&p.y<1.738&&side*side+(p.z+.066)*(p.z+.066)*.74<.0122)c=pHat.rgb*.7;}
 else if(zn<5.5){nm=vec2(0.);r1=.25;if(p.y>1.60)c=pHat.rgb*.075+.014;else{ // inside the mouth: upper teeth, the tongue below
  vec2 m=(vT-.5)*.05;float tx=abs(m.x)/.0062,yb=.0032-m.x*m.x*5.+.0012*step(1.,tx)*step(tx,2.);c=vec3(.035,.010,.009);float tg=length((m-vec2(0.,-.0115))/vec2(.013,.0075));c=mix(c,vec3(.23,.075,.065)*(.75+.25*smoothstep(.0,.0015,abs(m.x))),smoothstep(1.,.75,tg));
  float th=smoothstep(yb-.0006,yb,m.y)*smoothstep(.0175,.0155,abs(m.x));c=mix(c,vec3(.50,.45,.37)*(1.-.45*smoothstep(.42,.5,abs(fract(tx)-.5)))*(1.-.55*smoothstep(.006,.017,abs(m.x))),th);}}
 else if(zn<6.5){if(st.a<.42||(has&${BIT.sunhat|BIT.cap})!=0&&p.y>1.70)discard;float g=pow(st.r,1.5);c=pHair.rgb*(.30+1.9*g)*clamp((vZ-5.8)*2.5,0.,1.);r1=.62;nm=vec2((st.r-.4)*.5,0.);if(!gl_FrontFacing)normal=-normal;}
 else if(zn>12.5){if(st.a<.4)discard;c=pHair.rgb*pow(st.r,2.2)*1.8*clamp((vZ-12.8)*2.5,.15,1.);r1=.6;nm=vec2((st.r-.4)*.4,0.);if(!gl_FrontFacing)normal=-normal;}
 else if(zn>11.5){c*=.5;r1=clamp(nt.z,.35,.95);} // a head whose picture holds its own colours
 else if(zn<7.5){c=pt(${ROW+4}).rgb*c;r1=.42;}
 else if(zn<9.5){ // the eye
  vec2 e=(vT-.5)*.04,g=e-pEye.xy;float l=length(g),px=fwidth(e.y)+.00012,yl=e.y;vec3 iris=upk(floor(pTop.w/8.));float an=atan(g.y,g.x),fi=.75+.5*vn(vec2(an*9.,l*900.));iris=mix(vec3(dot(iris,vec3(.3,.6,.1))),iris,.7)*fi*mix(.9,.45,smoothstep(.0040,.0060,l));
  c=mix(vec3(.60,.555,.53),vec3(.62,.40,.36),smoothstep(.0085,.0135,abs(e.x))*.7);c=mix(c,iris*.75,smoothstep(.0060+px,.0055-px,l));c=mix(c,vec3(.006),smoothstep(.0024+px,.0020-px,l));c*=mix(.42,1.,smoothstep(.0052,.0006,yl))*mix(.7,1.,smoothstep(.0135,.008,abs(e.x)));r1=.10;nm=vec2(0.);ns=0.;
 }else{ // lashes
  float w=fract(p.x*mix(900.,1300.,pHair.w)+vT.y*.6);if(vT.y>.04&&(w>mix(.62,.18,vT.y)||vT.y>mix(.45,.95,pHair.w)))discard;c=vec3(.022,.016,.013);r1=.6;nm=vec2(0.);}
 if(!gl_FrontFacing&&(zn<5.5||zn>6.5)&&zn<12.5)c*=p.y>1.03&&p.y<1.33&&side<.23?.92:p.y>1.33&&side<.16?.8:.45; // the inside of a sleeve or a collar
 // where a shot went in: a small dark hole with a frayed edge, and the blood round it, which spreads, runs down and dries
 int mk=int(pt(${ROW+6}).w+.5);for(int i=0;i<6;i++){if(i>=mk||zn>11.5)break;vec4 m=pt(${MK}+i);vec3 e=p-m.xyz;vec4 b=pt(${MK+MARKS}+i);
  if(b.x>0.&&dot(e,e)<b.x*b.x*9.){vec3 q=e;q.y*=q.y<0.?1./(1.+b.z*(.6+.9*vn(vec2(atan(p.x,p.z)*22.,b.w)))):1.1;float n_=vn(p.xy*34.+vec2(p.z*30.,b.w))*.6+vn(p.xy*120.+p.zx*90.)*.4,l=length(q)/b.x+(n_-.5)*.75,a=smoothstep(1.,.74,l),core=smoothstep(.9,.2,l);
   vec3 bl=mix(vec3(.030,.0055,.004),vec3(.105,.0045,.004),b.y)*(1.15-.5*core);c=mix(c,bl+c*.05*(1.-core),a*.95);r1=mix(r1,mix(.8,.24,b.y*(.45+.55*core)),a);ns*=1.-.5*a*b.y;}
  if(m.w>0.){float d=length(e)/m.w;if(d<4.){d*=.8+.4*vn((p.xy+p.zz)*900.);c=mix(c,c*.45,smoothstep(3.,1.,d)*.7);c=mix(c,vec3(.012,.004,.004),smoothstep(1.1,.8,d));}}}
 diffuseColor.rgb=c;gRough=r1;
 nm*=ns*smoothstep(40.,12.,dist);normal=normalize(tbnOf(-vViewPosition,normal,vT)*vec3(nm,sqrt(max(.05,1.-dot(nm,nm)))));
 if(bump!=0.){vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float bxx=dFdx(bump),byy=dFdy(bump);vec3 R1=cross(dpy,normal),R2=cross(normal,dpx);float det=dot(dpx,R1);normal=normalize(abs(det)*normal-sign(det)*(bxx*R1+byy*R2));}
}
`;
