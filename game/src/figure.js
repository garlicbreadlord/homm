// The figure every person of the town is made of: parts modelled in Blender (tools/pack_people.py packs them), joined here into one body
// whose joints bend, with a skirt, a straw hat and glasses added in code, and the shader that dresses it.
import * as THREE from 'three';
import {loadBytes,unstep} from './blob.js';
const {sin,cos,abs,min,max,PI,exp,floor,sign}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),mixf=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);},gs=(x,c,w)=>exp(-(((x-c)/w)**2));
const url=p=>(globalThis.__EMBED&&globalThis.__EMBED[p])||p;
export const PART=['hips','chest','head','upperArmL','upperArmR','foreArmL','foreArmR','handL','handR','thighL','thighR','shinL','shinR','footL','footR'],NB=PART.length;
export const [HIPS,CHEST,HEAD,UAL,UAR,FAL,FAR,HAL,HAR,THL,THR,SHL,SHR,FTL,FTR]=PART.map((_,i)=>i);
// where the joints are in the rest pose. Left is -x
export const JOINT=[[0,.93,0],[0,1.05,0],[0,1.46,.005],[-.182,1.372,.008],[.182,1.372,.008],[-.182,1.1,.008],[.182,1.1,.008],[-.182,.838,.004],[.182,.838,.004],[-.092,.91,0],[.092,.91,0],[-.092,.485,-.004],[.092,.485,-.004],[-.092,.085,.004],[.092,.085,.004]];
export const PARENT=[-1,0,1,1,1,3,4,5,6,0,0,9,10,11,12];
// what a person can wear. A corner with one of these bits is drawn only when the person has it (tee, shorts and beard change the look only)
export const BIT={tee:1,shorts:8,skirt:16,headA:32,headB:64,headC:128,beard:256,shirt:512,sunhat:1024,glasses:2048};
// zones for the shader; .16 and .22 more on upper and lower arm, .3, .38 and .45 on thigh, shin and foot
const Z={body:0,head:1,hand:2,skirt:3,straw:4,frame:5};
let DATA=null,TEX=null;
export async function loadFigure(){if(DATA)return;const b=await loadBytes('people.png'),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),d=b.subarray(4+n),P={};
  for(const k in h.parts){const p=h.parts[k],v=unstep(d.subarray(p.v,p.v+p.n*16),16),D=new DataView(v.buffer),o={P:new Float32Array(p.n*3),N:new Float32Array(p.n*3),T:new Float32Array(p.n*2),I:new Uint16Array(unstep(d.subarray(p.x,p.x+p.i*2),2).buffer)};
    for(let i=0;i<p.n;i++){const a=i*16;for(let c=0;c<3;c++){o.P[i*3+c]=D.getInt16(a+c*2,true)/32767*p.p;o.N[i*3+c]=D.getInt8(a+10+c)/127;}o.T[i*2]=D.getUint16(a+6,true)/65535;o.T[i*2+1]=D.getUint16(a+8,true)/65535;}P[k]=o;}
  DATA=P;}
export function textures(){if(TEX)return TEX;const t=(f,cs)=>{const t=new THREE.TextureLoader().load(url('models/people_'+f+'.webp'));t.colorSpace=cs?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=8;return t;};return TEX={pC:{value:t('c',1)},pN:{value:t('n')},pM:{value:t('m')}};}

// how the body differs for a woman (F) and for somebody stout (H): moves of a corner in the rest pose
const seat=(R,y)=>{let i=0;while(i<R.length-2&&y>R[i+1][0])i++;const a=R[i],b=R[i+1],t=cl((y-a[0])/(b[0]-a[0]));return a.map((v,k)=>mixf(v,b[k],t));};
const SHF=[[.78,1.0,1.0],[.9,1.03,1.05],[.98,.98,1.0],[1.08,.85,.93],[1.17,.87,.94],[1.27,.91,1.0],[1.36,.93,.95],[1.42,.92,.93],[1.5,.92,.92]],SHH=[[.78,1.06,1.05],[.9,1.14,1.1],[1.0,1.24,1.18],[1.08,1.26,1.2],[1.18,1.18,1.14],[1.3,1.09,1.08],[1.4,1.05,1.05],[1.5,1.05,1.05]];
function shapes(b,x,y,z,f,h){f[0]=f[1]=f[2]=h[0]=h[1]=h[2]=0;const s=sign(x);
  if(b===HIPS||b===CHEST){const a=seat(SHF,y),c=seat(SHH,y);f[0]=x*(a[1]-1);f[2]=z*(a[2]-1)-(z<0?.022*gs(y,1.255,.055)*max(gs(abs(x),.07,.05),.55*gs(x,0,.05)):0)+(z>0?.008*gs(y,.9,.07):0);h[0]=x*(c[1]-1);h[2]=z*(c[2]-1)-(z<-.02?.062*gs(y,1.03,.13)*gs(x,0,.17):0);}
  else if(b>=UAL&&b<=HAR){const cx=s*.182,k=b>=HAL?.9:.87;f[0]=-s*.013+(x-cx)*(k-1);f[2]=(z-.006)*(k-1);const g=b>=HAL?.04:.13;h[0]=s*.012+(x-cx)*g;h[2]=(z-.006)*g;}
  else if(b>=THL){const cx=s*.092,k=b>=FTL?.9:b>=SHL?.92:.99,g=b>=FTL?.03:b>=SHL?.08:.14;f[0]=(x-cx)*(k-1);f[2]=(z-(b>=FTL?.004:0))*(k-1);h[0]=(x-cx)*g+s*.004;h[2]=z*g;}
  else if(b===HEAD){const j=ss(1.56,1.42,y);f[0]=x*(-.03-.1*j);f[2]=-z*.05*j;const q=ss(1.64,1.5,y);h[0]=x*.14*q;h[2]=z*.08*q;}}
// Which two parts a corner follows and how much the second. Both parts at a joint use the same rule, so nothing opens there
function bones(b,x,y){const L=x<0;if(b===HIPS||b===CHEST)return[HIPS,CHEST,ss(.93,1.13,y)];if(b===HEAD)return[CHEST,HEAD,ss(1.40,1.505,y)];
  if(b>=UAL&&b<=HAR){const u=L?UAL:UAR,f=L?FAL:FAR,h=L?HAL:HAR;return b===UAL||b===UAR||y>1.0?y>1.26?[u,CHEST,.22*ss(1.34,1.42,y)]:[u,f,ss(1.145,1.055,y)]:[f,h,ss(.868,.808,y)];}
  const t=L?THL:THR,s=L?SHL:SHR,f=L?FTL:FTR;return b===THL||b===THR||y>.3?y>.7?[t,HIPS,.3*ss(.86,.97,y)]:[t,s,ss(.545,.425,y)]:[s,f,b===FTL||b===FTR?ss(.15,.09,y):ss(.12,.05,y)];}
// the chest is made of loose pieces: 1 button strip, buttons and pocket, 2 collar points, 3 the band of the collar, 0 the rest
function loose(d){const n=d.P.length/3,U=Array.from({length:n},(_,i)=>i),f=i=>{while(U[i]!==i)i=U[i]=U[U[i]];return i;},m=new Map(),B={};for(let i=0;i<n;i++){const k=[0,1,2].map(a=>Math.round(d.P[i*3+a]*2e3)).join();m.has(k)?U[f(i)]=f(m.get(k)):m.set(k,i);}for(let i=0;i<d.I.length;i+=3){U[f(d.I[i+1])]=f(d.I[i]);U[f(d.I[i+2])]=f(d.I[i]);}
  for(let i=0;i<n;i++){const b=B[f(i)]||(B[f(i)]=[9,9,-9,-9]),x=d.P[i*3],y=d.P[i*3+1];b[0]=min(b[0],x);b[1]=min(b[1],y);b[2]=max(b[2],x);b[3]=max(b[3],y);}
  return U.map((_,i)=>{const b=B[f(i)];return b[2]<.02&&b[0]>-.02||b[2]<-.03&&b[3]<.3?1:(b[0]>0||b[2]<0)&&b[1]>.35?2:b[1]>.385&&b[3]>.43?3:0;});}
export function buildFigure(q){
  const P=[],N=[],T=[],S=[],V=[],F=[],H=[],I=[],f=[0,0,0],h=[0,0,0],W=[];
  const add=(x,y,z,n,u,v,b,zone,bit,B=bones(b,x,y))=>{P.push(x,y,z);N.push(...n);T.push(u,v);S.push(B[0],B[1],B[2],zone);V.push(bit);shapes(b,x,y,z,f,h);F.push(...f);H.push(...h);W.push(b);};
  for(const k in DATA){const[lv,nm]=k.split('.');if(lv!==(q?'near':'far'))continue;const d=DATA[k],hd=nm.startsWith('head_'),b=hd?HEAD:PART.indexOf(nm.replace('forearm','foreArm')),J=JOINT[b],o=P.length/3,zone=hd?Z.head:b===HAL||b===HAR?Z.hand:Z.body+(b>=FTL?.45:b>=SHL?.38:b>=THL?.3:b>=FAL?.22:b>=UAL?.16:0),bit=hd?BIT['head'+nm[5].toUpperCase()]:0,own=b===CHEST?loose(d):null;
    for(let i=0;i<d.P.length/3;i++){let x=d.P[i*3]+J[0],y=d.P[i*3+1]+J[1],z=d.P[i*3+2]+J[2],N=d.N.subarray(i*3,i*3+3),w=bit;
      if(own){const k=own[i];if(k)w=BIT.shirt;if(k===2){const a=abs(x);x*=.8;y-=(a-.012)*.55-.004;z+=.004;}} // collar points hang down
      if(b===HIPS&&y<.9){const k=1-.16*ss(.9,.82,y);x*=k;z*=k;y=.9+(y-.9)*.8;}
      if((b===UAL||b===UAR)&&y>1.33){const s=sign(J[0]),t=ss(1.33,1.40,y);x-=s*.013*t;if(y>1.36)y=1.36+(y-1.36)*.62;const q=.55*t,a=[mixf(N[0],s*.5,q),mixf(N[1],.86,q),mixf(N[2],N[2]*.5,q)],l=Math.hypot(...a)||1;N=a.map(v=>v/l);} // a sloping shoulder, not a puffed sleeve
      add(x,y,z,N,(d.T[i*2]+(zone>.5?1:0))/2,d.T[i*2+1],b,zone,w);}
    for(const i of d.I)I.push(o+i);}
  // things made here: a grid of points, smooth normals. inside: 1 when seen from within
  const grid=(n,m,g,zone,bit,b,B,flip)=>{const o=P.length/3,p=[0,0,0],Q=[],w=m+1,X=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){g(i/n,j/m,p);Q.push(...p);}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*w+j,c=a+w;X.push(a,a+1,c,a+1,c+1,c);}if(flip)for(let i=0;i<X.length;i+=3)[X[i+1],X[i+2]]=[X[i+2],X[i+1]];
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(Q,3));G.setIndex(X);G.computeVertexNormals();const M=G.attributes.normal;for(let i=0;i<=n;i++){const a=i*w,c=a+m;if(abs(Q[a*3]-Q[c*3])+abs(Q[a*3+2]-Q[c*3+2])<1e-6){const s=[0,1,2].map(k=>M.array[a*3+k]+M.array[c*3+k]),l=Math.hypot(...s)||1;for(const e of[a,c])M.setXYZ(e,s[0]/l,s[1]/l,s[2]/l);}}
    for(let i=0;i<Q.length/3;i++)add(Q[i*3],Q[i*3+1],Q[i*3+2],[M.getX(i),M.getY(i),M.getZ(i)],.25,.5,b,zone,bit,B(Q[i*3],Q[i*3+1]));for(const i of X)I.push(o+i);};
  const n=(a,b)=>q?a:b,hB=()=>[HEAD,HEAD,0];
  const SK=[[1.045,.158,.112,.112],[.95,.183,.125,.137],[.85,.196,.137,.15],[.72,.205,.15,.157],[.6,.217,.163,.166],[.5,.23,.176,.177]],sk=(x,y)=>[HIPS,x<0?THL:THR,ss(.95,.70,y)*mixf(.45,.9,ss(.02,.14,abs(x)))];
  for(const inn of[0,1])grid(n(12,5),n(40,16),(u,v,o)=>{const a=(v-.5)*2*PI,r=seat(SK.map(r=>[-r[0],...r.slice(1)]),-(1.045-.545*u)),w=(1+.05*u*sin(a*11))*(inn?.975:1),e=.92,sx=sin(a),c=cos(a);o[0]=sign(sx)*abs(sx)**e*r[1]*w;o[1]=1.045-.545*u;o[2]=-sign(c)*abs(c)**e*(c>0?r[2]:r[3])*w;},Z.skirt,BIT.skirt,HIPS,sk,!inn);
  const hat=k=>(u,v,o)=>{const a=(v-.5)*2*PI,b=u>.5?(u-.5)*2:0,r=u<.36?.094*(u/.36)**.6:u<.5?.1:.1+b*.1;o[0]=sin(a)*r;o[2]=-.004-cos(a)*r*1.2;o[1]=(u<.36?1.806-.015*(u/.36)**3-.012*exp(-((o[0]/.03)**2)):u<.5?mixf(1.788,1.70,(u-.36)/.14):1.70-.016*b+.014*b*b+.014*b*sin(a)**2)+k;};
  grid(n(12,6),n(24,12),hat(0),Z.straw,BIT.sunhat,-1,hB,1);grid(n(12,6),n(24,12),hat(-.003),Z.straw,BIT.sunhat,-1,hB,0);
  if(q)for(const s of[-1,1]){ // glasses: two rims, a bridge and arms
    const wire=(m,g,r)=>grid(m,4,(u,v,o)=>{const e=1e-3,a=g(u),b=g(u+e),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,t=d.map(x=>x/l),up=abs(t[1])>.9?[0,0,1]:[0,1,0],x=[t[1]*up[2]-t[2]*up[1],t[2]*up[0]-t[0]*up[2],t[0]*up[1]-t[1]*up[0]],k=Math.hypot(...x),X=x.map(c=>c/k),Y=[t[1]*X[2]-t[2]*X[1],t[2]*X[0]-t[0]*X[2],t[0]*X[1]-t[1]*X[0]],w=v*2*PI;for(let i=0;i<3;i++)o[i]=a[i]+(X[i]*cos(w)+Y[i]*sin(w))*r;},Z.frame,BIT.glasses,-1,hB,0);
    const R=u=>{const a=u*2*PI,c=cos(a),d=sin(a),x=.0345+sign(c)*abs(c)**.8*.0255;return[s*x,1.6345+sign(d)*abs(d)**.8*.0195,-.1135+max(0,x-.03)**2*9];};wire(18,R,.0014);
    wire(3,u=>[s*.0095*(1-u),1.6385+.002*sin(u*PI*.5),-.1125-.004*u],.0013);wire(5,u=>[s*mixf(.0605,.0835,min(1,u*2.2)),1.641-.012*max(0,u-.75)*4,mixf(-.106,.012,u)],.0014);}
  const g=new THREE.BufferGeometry(),at=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));at('position',P,3);at('normal',N,3);at('uv',T,2);at('aS',S,4);at('aV',V,1);at('aF',F,3);at('aH',H,3);g.setIndex(I);g.userData.part=W;return g;}

// ------------------------------------------------------------------ drawing
// A person's row in the table: NB x 3 texels of pose, then skin+blink, top+pattern, bottom+kind, hair+womanly, shoe+stout, hat+bits, face, 4 marks
export const ROW=NB*3,TW=ROW+11;
const PT='uniform highp sampler2D tP;\n';
export const VDEF=PT+`attribute vec4 aS;attribute float aV;attribute vec3 aF;attribute vec3 aH;attribute float aId;
vec4 pt(int x){return texelFetch(tP,ivec2(x,int(aId+.5)),0);}
vec3 bone(float b,vec3 p,float w){int i=int(b+.5)*3;vec4 q=vec4(p,w);return vec3(dot(pt(i),q),dot(pt(i+1),q),dot(pt(i+2),q));}
`;
export const VP=VDEF+'flat varying float vI;varying vec3 vR;flat varying float vZ;varying vec2 vT;\n';
export const POSE=(a,n)=>`{vec4 h_=pt(${ROW+3}),e_=pt(${ROW+4}),m_=pt(${ROW+5}),f_=pt(${ROW+6});int need=int(aV+.5),has=int(m_.w+.5);
vec3 no_=normal,q_=position+aF*h_.w+aH*e_.w;float sx_=position.x<0.?-1.:1.,y_=position.y;
if(aS.w<.5){bool arm_=aS.w>.1&&aS.w<.25,leg_=aS.w>.25; // bare arms and legs: the same shape, as thin as the limb inside the cloth
 if((has&1)!=0&&arm_&&y_<1.185){vec2 c_=vec2(sx_*.182+(aF.x>0.?.013:-.013)*h_.w,.004),o_=q_.xz-c_;float l_=length(o_),R=mix(.0212,.038,smoothstep(.87,1.03,y_));if(y_>1.0)R*=(aS.w>.19?smoothstep(1.13,1.105,y_):smoothstep(1.07,1.095,y_))*.14+.86;
  q_.xz=c_+(l_>.03&&y_>.845?o_/l_*vec2(1.,1.18)*R*(1.+.12*e_.w-.1*h_.w):o_*(y_<.845?.8:y_<1.0?.62:.72));if(y_<1.13)no_=normalize(vec3(normal.x,normal.y*.12,normal.z)+vec3(o_.x,0.,o_.y)*.01);} // smooth skin: no cuff, no cap at the elbow
 if((has&24)!=0&&leg_&&aS.w<.42){float h=(has&16)!=0?.9:.575;if(y_<h){vec2 c_=vec2(sx_*.092,.003+.011*smoothstep(.14,.32,y_)*smoothstep(.47,.38,y_)),o_=q_.xz-c_;float l_=length(o_),R=mix(mix(.030,.053,smoothstep(.13,.33,y_)),.048,smoothstep(.36,.47,y_));R=mix(R,.058,smoothstep(.49,.58,y_));R=mix(R,.074,smoothstep(.58,.9,y_));if(y_>.42&&y_<.56)R*=(aS.w>.34?smoothstep(.508,.484,y_):smoothstep(.458,.488,y_))*.28+.72;
  q_.xz=c_+(l_>.037?o_/l_*R*(1.+.1*e_.w-.06*h_.w):o_*.68);no_=normalize(vec3(normal.x,normal.y*.12,normal.z)+vec3(o_.x,0.,o_.y)*.01);}}
 if((has&16)!=0&&y_<1.055&&aS.y<1.5)q_.xz*=mix(.80,1.,smoothstep(1.005,1.055,y_)); // the shirt is tucked into the skirt
}else if(aS.w<1.5||aS.w>3.5){ // every face a little different: jaw, nose, length
 float hy=y_-1.46;q_.x*=1.+f_.x*smoothstep(.15,.05,hy)*step(-.02,hy);q_.z-=f_.y*exp(-pow(q_.x/.016,2.)-pow((hy-.135)/.022,2.))*step(q_.z,-.07)*step(aS.w,1.5);q_.y+=f_.z*(hy-.177)*smoothstep(-.02,.06,hy);}
${a}=bone(aS.x,q_,1.)*(1.-aS.z)+bone(aS.y,q_,1.)*aS.z;${n}
if(need!=0&&(has&need)==0)${a}=vec3(0.,-500.,0.);}`;
export const VERT=POSE('transformed',`vec3 n_=bone(aS.x,no_,0.)*(1.-aS.z)+bone(aS.y,no_,0.)*aS.z;vNormal=normalize(normalMatrix*n_);vR=position;vZ=aS.w;vI=aId;vT=uv;`)+'\n';
export const FP=PT+`uniform sampler2D pC;uniform sampler2D pN;uniform sampler2D pM;flat varying float vI;varying vec3 vR;flat varying float vZ;varying vec2 vT;
vec4 pt(int x){return texelFetch(tP,ivec2(x,int(vI+.5)),0);}
vec3 upk(float f){vec3 c=vec3(mod(f,16.),mod(floor(f/16.),16.),floor(f/256.))/15.;return c*c;}
`;
export const NRM=`{ float zn=floor(vZ+.5),r1=.85,ns=1.,dist=length(vViewPosition),fine=smoothstep(7.,2.,dist),bump=0.;vec3 p=vR;float side=abs(p.x);
 vec4 pSkin=pt(${ROW})*vec4(.86,.80,.78,1.),pTop=pt(${ROW+1}),pBot=pt(${ROW+2}),pHair=pt(${ROW+3}),pHat=pt(${ROW+5});int has=int(pHat.w+.5);
 vec3 c=texture2D(pC,vT).rgb*2.,k=texture2D(pM,vT).rgb;vec2 nm=texture2D(pN,vT).xy*2.-1.;
 if(zn<.5||zn>2.5&&zn<3.5){
  float shoe=clamp(min(k.r,k.g)*2.-1.,0.,1.),sh=max(0.,k.r-shoe),tr=max(0.,k.g-shoe),sk=k.b;float lm=vZ-zn;bool arm=lm>.1&&lm<.25&&p.y<1.185,leg=lm>.25;
  if(zn>1.){c=vec3(.95+.1*vn(p.xy*23.));sh=shoe=sk=0.;tr=1.;nm=vec2(0.);}
  if((has&1)!=0&&arm){if(p.y>1.176)c*=.72;else{sk=1.;sh=tr=shoe=0.;c=vec3(.95+.1*vn(p.xy*60.));ns=.12;c*=1.-.22*smoothstep(1.15,1.176,p.y);}}
  if((has&24)!=0&&leg&&p.y<((has&16)!=0?.9:.566)&&tr>.2){sk=1.;sh=tr=shoe=0.;c=vec3(.95+.1*vn(p.xy*60.));ns=.12;}
  // patterns
  vec3 top=pTop.rgb,bot=pBot.rgb;float pat=mod(pTop.w,8.),kd=pBot.w;vec2 u=vec2(abs(p.x)>.15?p.z+.31:p.x,p.y);
  vec3 dots=vec3(.88,.85,.8);vec2 dg=fract(u*24.+vec2(step(.5,fract(u.y*12.))*.5,0.))-.5;float dt=smoothstep(.24,.2,length(dg));
  if(pat>.5&&pat<1.5)top=mix(top,vec3(.86,.85,.82),smoothstep(.46,.5,abs(fract(p.y*20.)-.5)+.25)*.85);
  else if(pat>1.5&&pat<2.5){vec2 g=abs(fract(u*15.)-.5);float a=smoothstep(.27,.23,g.x),b=smoothstep(.27,.23,g.y);top=mix(top,top*.3,(a+b)*.42);top=mix(top,vec3(.8,.77,.7),(smoothstep(.46,.485,g.x)+smoothstep(.46,.485,g.y))*.4);}
  else if(pat>2.5&&pat<3.5)top=mix(top,vec3(.82,.8,.76),smoothstep(1.27,1.275,p.y)*smoothstep(1.33,1.325,p.y));
  else if(pat>3.5)top=mix(top,dots,dt);
  if(mod(floor(kd/4.),2.)>.5)bot=mix(bot,dots,dt);
  if(mod(kd,2.)>.5&&zn<1.){c*=.86+.26*vn(u*vec2(700.,160.));bot=mix(bot,vec3(.42,.5,.6),.26*exp(-pow((p.y-.64)/.14,2.))*smoothstep(.0,-.05,p.z));} // denim, worn at the thigh
  float w=sin((u.x+u.y*.5)*3300.)*sin((u.y-u.x*.4)*3300.);c*=1.+.05*w*fine*(sh+tr);
  c=mix(c,vec3(dot(c,vec3(.33))*.35+.62),shoe*.8); // leather, evenly dyed
  c*=max(0.,1.-sh-tr-sk-shoe)+top*sh+bot*tr+pSkin.rgb*sk+pt(${ROW+4}).rgb*shoe;r1=mix(mix(.88,.52,sk),.42,shoe);
  if(zn<1.&&(has&16)!=0)gAO*=mix(.55,1.,smoothstep(.62,.4,p.y));
 }else if(zn<2.5){ // head and hands
  float hr=k.g,cp=k.b,hy=p.y-1.46;c*=max(0.,1.-k.r-hr-cp)+pSkin.rgb*k.r+pHair.rgb*hr+pHat.rgb*cp;r1=.5*k.r+.74*hr+.88*cp;r1=mix(.5,r1,min(1.,k.r+hr+cp));
  if(hr>.5)ns=.6;if(k.r>.5){c*=.96+.08*vn(p.xy*420.+p.z*300.);ns=.8;}
  if(zn<1.5&&p.z<-.045&&hy>.14&&hy<.22&&side<.062){ // eyes, drawn sharp whatever the distance
   float ex=side-.0325,ey=hy-.1770-ex*.05,ww=.0146,op=.0058*(1.-pSkin.w),up=op*(1.-pow(abs(ex+.001)/ww,2.)),lo=-op*.66*(1.-pow(abs(ex)/ww,2.));float px=fwidth(p.y)+.00015;
   float around=step(abs(ex),.0175)*smoothstep(.0085,.006,abs(ey));c=mix(c,pSkin.rgb*.88,around);
   float in_=smoothstep(-px,px,min(up-ey,ey-lo))*step(abs(ex),ww);float ix=ex,ir=length(vec2(ix,ey-.0011));
   vec3 iris=upk(floor(pTop.w/8.));iris=mix(vec3(dot(iris,vec3(.3,.6,.1))),iris,.65)*.7;vec3 ec=mix(vec3(.80,.77,.74),iris,smoothstep(.0060+px*.5,.0053-px*.5,ir));ec*=.62+.38*smoothstep(up+.0004,up-.003,ey);ec=mix(ec,vec3(.01),smoothstep(.0027+px*.5,.0021-px*.5,ir));ec*=mix(1.,.45,smoothstep(.0046,.0056,ir)*smoothstep(.0066,.0058,ir));ec*=1.-.35*smoothstep(.009,.0146,abs(ex));
   c=mix(c,ec,in_);r1=mix(r1,.12,in_);ns*=1.-in_;
   float lash=smoothstep(.0012+px,.0002,abs(ey-up-.0002))*smoothstep(ww,ww-.0015,abs(ex));c=mix(c,vec3(.03,.02,.018),lash*mix(.7,.92,pHair.w));}
  if((has&256)!=0&&zn<1.5&&hr<.5&&hy<.16){float x=side,ly=hy-.0935;float lip=smoothstep(.025,.021,x)*smoothstep(.0085,.0065,abs(ly));float bd=smoothstep(.028,.006,hy-.087-smoothstep(.040,.066,x)*.075+x*.05)*smoothstep(.02,-.015,p.z)*(1.-lip)*smoothstep(-.03,.0,hy+max(0.,-p.z)*.5-.01);c=mix(c,pHair.rgb*(.6+.7*vn(p.xy*vec2(900.,350.))),bd*.86);r1=mix(r1,.8,bd);bump=vn(p.xy*vec2(900.,350.))*.0006*bd*fine;}
 }else if(zn<4.5){float w=sin(atan(p.x,p.z)*150.)*sin(length(p.xz)*900.+p.y*900.);c=vec3(.62,.49,.29)*(.9+.14*vn(p.xz*60.)+w*.1*fine);bump=w*.0003*fine;nm=vec2(0.);if(p.y>1.703&&p.y<1.728&&side*side+(p.z+.004)*(p.z+.004)*.7<.0112)c=pHat.rgb*.7;}
 else{c=mix(vec3(.02),pHat.rgb*.25,.3);r1=.25;nm=vec2(0.);}
 // where a shot went in: a small dark hole with a frayed, dusty edge
 for(int i=0;i<4;i++){vec4 m=pt(${ROW+7}+i);if(m.w<=0.)continue;float d=length(p-m.xyz)/m.w;if(d<4.){d*=.8+.4*vn((p.xy+p.zz)*900.);c=mix(c,c*.5+vec3(.05,.045,.04),smoothstep(3.6,1.,d)*.75);c=mix(c,vec3(.012,.01,.01),smoothstep(1.1,.8,d));r1=mix(r1,.95,smoothstep(3.,1.,d));}}
 diffuseColor.rgb=c;gRough=r1;
 nm*=ns*smoothstep(40.,12.,dist);normal=normalize(tbnOf(-vViewPosition,normal,vT)*vec3(nm,sqrt(max(.05,1.-dot(nm,nm)))));
 if(bump!=0.){vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float bxx=dFdx(bump),byy=dFdy(bump);vec3 R1=cross(dpy,normal),R2=cross(normal,dpx);float det=dot(dpx,R1);normal=normalize(abs(det)*normal-sign(det)*(bxx*R1+byy*R2));}
}
`;
