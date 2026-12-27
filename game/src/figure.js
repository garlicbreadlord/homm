// The figure every person of the town is made of: shapes from MakeHuman and clothes hung on them (tools/people makes and packs them),
// joined here into one body whose joints bend, with a straw hat and glasses added in code, and the shader that paints it.
import * as THREE from 'three';
import {soon} from './late.js';
import {loadBytes,unstep} from './blob.js';
const {sin,cos,abs,min,max,PI,exp,sign}=Math,mixf=(a,b,t)=>a+(b-a)*t;
export const PART=['hips','chest','head','upperArmL','upperArmR','foreArmL','foreArmR','handL','handR','thighL','thighR','shinL','shinR','footL','footR'],NB=PART.length;
export const [HIPS,CHEST,HEAD,UAL,UAR,FAL,FAR,HAL,HAR,THL,THR,SHL,SHR,FTL,FTR]=PART.map((_,i)=>i);
// where the joints are in the rest pose. Left is -x
export const JOINT=[[0,.93,0],[0,1.05,0],[0,1.495,-.002],[-.172,1.398,.004],[.172,1.398,.004],[-.172,1.126,.004],[.172,1.126,.004],[-.172,.864,0],[.172,.864,0],[-.092,.91,0],[.092,.91,0],[-.092,.485,-.004],[.092,.485,-.004],[-.092,.085,.004],[.092,.085,.004]];
export const PARENT=[-1,0,1,1,1,3,4,5,6,0,0,9,10,11,12];
// what a person can wear. One top, one bottom, one head. The first 24 also reach the shader
export const BIT={tee:1,jacket:2,sweater:4,shorts:8,skirt:16,head0:32,head1:64,head2:128,beard:256,shirt:512,sunhat:1024,glasses:2048,head3:4096,short:8192,messy:1<<14,long:1<<15,bob:1<<16,pony:1<<17,cap:1<<19,blouse:1<<20,trousers:1<<21,head4:1<<24,head5:1<<25,head6:1<<26,head7:1<<27,police:1<<18,fire:1<<22,apron:1<<23}; // the last three: things worn for work (tools/people/kit.py), over a shirt or a T-shirt
const TUCK=BIT.police|BIT.fire,WORK=TUCK|BIT.apron,HEADS=[0,1,2,3,4,5,6,7].reduce((a,i)=>a|BIT['head'+i],0),TOPS=BIT.tee|BIT.jacket|BIT.sweater|BIT.shirt|BIT.blouse;
// Other heads may lie in people.bin (tools/people/friends.py): then everybody has one of those, and the hair that belongs to it
// What a fighter has on, over any clothes (tools/people/kit.py); L.vest, L.pack, L.helmet, all in the colour L.gear. They take the bits of beard, sun hat and glasses, which nobody with a friend's face wears.
export const GEAR={vest:256,pack:1024,helmet:2048};export const WARM={hat:1<<17,scarf:1<<20}; // for the cold: a knitted hat and a scarf in the colour L.hat, gloves with either. L.warm: 1 hat, 2 scarf, 4 a padded jacket. They take the bits of the pony tail and the blouse
const FWD=1<<14|1<<15; // the two heads that are carried further forward
export const gear=L=>FRIENDS?(L.vest?GEAR.vest:0)|(L.pack?GEAR.pack:0)|(L.helmet?GEAR.helmet:0):0;
const warm=L=>FRIENDS&&L.warm?(L.warm&1&&!L.helmet?WARM.hat:0)|(L.warm&2&&!L.vest?WARM.scarf:0):0;
export const covered=L=>L.straw?2:L.helmet||FRIENDS&&L.warm&1?1:0; // the hair above the rim is under something
// the hair above a helmet's rim is under the helmet: the same rim as in kit.py. p: a point of the head, s: how the head is carried
export const HAT='bool hat(vec3 p,float s){float z=(p.z+.004+s*.036)/.12;z=clamp(z,-1.,1.);return p.y>1.6365+(z<0.?.048:-.036)*z*z;}\n';
export const CURL=BIT.cap; // hands closed round something: a bit of the older heads too, set only in the picture of the person (Crowd.grip)
export const carried=w=>FACE[(w||0)%FACE.length]&FWD?1:0;
export let FRIENDS=null,FINE=0;const FACE=[32,64,128,4096,8192,1<<14,1<<15,1<<16,BIT.skirt], /* nobody wears a skirt with those heads, so the ninth has its bit */
  OWN=BIT.beard|BIT.glasses|BIT.sunhat|BIT.cap|BIT.short|BIT.messy|BIT.long|BIT.bob|BIT.pony;
// Maps of another time (tools/people/costume.py): '' | 'medieval' | 'japan'. Set before the first Crowd is made. The parts of that set take the place
// of the work clothes, the fighter's helmet and the knitted things with the same bits, and lookOf({costume}) puts them on
export const ERA={now:''};
// A haircut of another head (L.cut: 0 their own, 1.. that of face n, BUZZ none at all), how much of its length is left (L.trim 1 .. .3) and
// what the hair is dyed with (L.dye). The heads are alike, so another's hair only has to be moved and stretched a little: scale and shift
export const BUZZ=99;let BOX=null;
const boxes=()=>BOX||=FRIENDS.map((_,i)=>{const p=DATA.find(d=>d.z===12&&d.q&&d.b===FACE[i]),a=[9,1.62,9],b=[-9,-9,-9];for(let k=0;k<p.n;k++){if(p.P[k*3+1]<1.655)continue;for(const c of[0,1,2]){if(c!==1)a[c]=min(a[c],p.P[k*3+c]);b[c]=max(b[c],p.P[k*3+c]);}}return{a,b};});
export const fitHair=(from,to)=>{const A=boxes()[from],B=boxes()[to],s=[0,1,2].map(c=>(B.b[c]-B.a[c])/(A.b[c]-A.a[c])*1.008);return{s,o:s.map((v,c)=>(B.a[c]+B.b[c])/2-v*(A.a[c]+A.b[c])/2)};};
export const cutOf=L=>!FRIENDS||!L.cut||L.cut===(L.who||0)%FRIENDS.length+1?0:L.cut>FRIENDS.length?BUZZ:L.cut;
// the two texels: scale and cut + brightness of the hair the head was painted with, shift and trim
export const haircut=L=>{const c=cutOf(L),n=(L.who||0)%FACE.length,f=c&&c<BUZZ?fitHair(c-1,n):{s:[1,1,1],o:[0,0,0]};return[...f.s,c+(L.dye?.01+.98*Math.sqrt(lumOf(FRIENDS[n].hair)):0),...f.o,1-(L.trim||1)];};
const _k=new THREE.Color(),lumOf=c=>{_k.set(c);return _k.r*.3+_k.g*.6+_k.b*.1;};
export const headbits=()=>FRIENDS?FACE.reduce((a,b)=>a|b):FACE.slice(0,8).reduce((a,b)=>a|b);
export const skirts=s=>{if(FRIENDS)s=s.replaceAll('(has&16)','0');if(!ERA.now)return s;for(const[a,b]of eras())s=s.replaceAll(a,b);return s;}; // the ninth head's bit is no skirt to the shader
export const wears=L=>{let b=L.bits;if(FRIENDS){b=b&~(HEADS|OWN|BIT.skirt|BIT.blouse);if(ERA.now==='japan'&&!L.costume){if(b&BIT.jacket)b|=BIT.shirt;b&=~(BIT.jacket|BIT.shorts);} /* there they are the kimono and the straw hat */if(b&WORK&&!ERA.now)b=b&~(BIT.jacket|BIT.sweater|BIT.shorts|(b&BIT.police?BIT.tee:0));if(!(b&TOPS))b|=BIT.shirt;if(!(b&BIT.shorts))b|=BIT.trousers;if(FINE){if(!(b&TOPS&FINE))b=b&~TOPS|BIT.shirt;if(b&BIT.shorts&~FINE)b=b&~BIT.shorts|BIT.trousers;} /* only clothes of the newer, finer kind (tools/people/outfit.py), as far as there are any */return(b|gear(L)|warm(L)|FACE[(L.who||0)%FACE.length])>>>0;}if(!(b&HEADS))b|=L.f?BIT.head4:BIT.head0;if(!(b&TOPS))b|=BIT.shirt;if(!(b&(BIT.shorts|BIT.skirt)))b|=BIT.trousers;return b>>>0;};
// what is painted how: 0 shirt, 1 head, 2 skin, 3 trousers and skirts, 4 straw, 5 frame of glasses, 6 hair, 7 shoes, 8 jacket, 9 eyes, 10 lashes, 11 cap
let DATA=null,TEX=null;
export async function loadFigure(){if(DATA)return;const b=await loadBytes('people.png'),n=new DataView(b.buffer,b.byteOffset).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+n))),d=b.subarray(4+n),S=32;FRIENDS=h.friends||null;FINE=h.fine||0;
  DATA=h.parts.map(p=>{const v=unstep(d.subarray(p.v,p.v+p.n*S),S),D=new DataView(v.buffer),N=p.n,o={...p,P:new Float32Array(N*3),N:new Float32Array(N*3),M:new Float32Array(N*3),F:new Float32Array(N*3),H:new Float32Array(N*3),T:new Float32Array(N*2),B:new Float32Array(N*3),C:new Float32Array(N),I:new Uint16Array(unstep(d.subarray(p.x,p.x+p.i*2),2).buffer)};
    for(let i=0;i<N;i++){const a=i*S;for(let c=0;c<3;c++){o.P[i*3+c]=D.getInt16(a+c*2,true)/16000;o.N[i*3+c]=D.getInt8(a+10+c)/127;o.M[i*3+c]=D.getInt8(a+13+c)/127;o.F[i*3+c]=D.getInt16(a+16+c*2,true)/50000;o.H[i*3+c]=D.getInt16(a+22+c*2,true)/50000;}for(let c=0;c<2;c++){o.T[i*2+c]=D.getInt16(a+6+c*2,true)/32000;o.B[i*3+c]=D.getUint8(a+28+c);}o.B[i*3+2]=D.getUint8(a+30)/255;o.C[i]=D.getUint8(a+31)/200;}return o;});}
export function textures(){if(TEX)return TEX;const t=(f,cs)=>{return soon('models/people_'+f+'.webp',cs);};return TEX={pC:{value:t('c',1)},pN:{value:t('n')},pM:{value:t('m')},pH:{value:t('h')}};}

export function buildFigure(q){ // q: 1 near by, 0 far off
  const P=[],N=[],M=[],T=[],S=[],V=[],F=[],H=[],I=[],W=[],need=[],lv=[],hr=[];let LV=0,OF=0; // OF: whose hair it is, from 1
  const add=(x,y,z,n,m,u,v,b0,b1,w,zone,bit,f,h)=>{P.push(x,y,z);N.push(...n);M.push(...m);T.push(u,v);S.push(b0,b1,w,zone);need.push(bit>>>0);lv.push(LV);hr.push(OF);V.push(q?0:bit);F.push(...f);H.push(...h);W.push(w>.5?b1:b0);}; // near by, only what is worn is in the index (Crowd.worn), so the shader need not look
  const mine=new Set(ERA.now?DATA.filter(d=>d.set===ERA.now).map(d=>d.b):[]);
  for(const d of DATA){if(!!d.q!==!!q||(d.set?d.set!==ERA.now:(d.z===14||d.b===BIT.jacket||d.b===BIT.shorts)&&mine.has(d.b)))continue;LV=d.l||0;OF=d.z===13?FACE.indexOf(d.b)+1:0;const o=P.length/3,t=(a,i)=>a.subarray(i*3,i*3+3);
    for(let i=0;i<d.n;i++)add(...t(d.P,i),t(d.N,i),t(d.M,i),d.T[i*2],d.T[i*2+1],d.B[i*3],d.B[i*3+1],d.B[i*3+2],d.z+(d.z===6||d.z===13?min(1,d.C[i])*.4-.2:d.z===1&&!q?.25:0),d.b,t(d.F,i),t(d.H,i));for(const i of d.I)I.push(o+i);}
  LV=OF=0;
  // things made here: a grid of points, smooth normals
  const O=[0,0,0],grid=(n,m,g,zone,bit,flip)=>{const o=P.length/3,p=[0,0,0],Q=[],w=m+1,X=[];for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){g(i/n,j/m,p);Q.push(...p);}for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*w+j,c=a+w;X.push(a,a+1,c,a+1,c+1,c);}if(flip)for(let i=0;i<X.length;i+=3)[X[i+1],X[i+2]]=[X[i+2],X[i+1]];
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(Q,3));G.setIndex(X);G.computeVertexNormals();const K=G.attributes.normal;for(let i=0;i<=n;i++){const a=i*w,c=a+m;if(abs(Q[a*3]-Q[c*3])+abs(Q[a*3+2]-Q[c*3+2])<1e-6){const s=[0,1,2].map(k=>K.array[a*3+k]+K.array[c*3+k]),l=Math.hypot(...s)||1;for(const e of[a,c])K.setXYZ(e,s[0]/l,s[1]/l,s[2]/l);}}
    for(let i=0;i<Q.length/3;i++){const n=[K.getX(i),K.getY(i),K.getZ(i)];add(Q[i*3],Q[i*3+1],Q[i*3+2],n,n,.25,.5,HEAD,HEAD,0,zone,bit,O,O);}for(const i of X)I.push(o+i);};
  const n=(a,b)=>q?a:b;
  const hat=k=>(u,v,o)=>{const a=(v-.5)*2*PI,b=u>.5?(u-.5)*2:0,r=u<.36?.098*(u/.36)**.6:u<.5?.104:.104+b*.1;o[0]=sin(a)*r;o[2]=-.066-cos(a)*r*1.16;o[1]=(u<.36?1.800-.015*(u/.36)**3-.012*exp(-((o[0]/.03)**2)):u<.5?mixf(1.782,1.712,(u-.36)/.14):1.712-.016*b+.014*b*b+.014*b*sin(a)**2)+k;};
  if(!FRIENDS)grid(n(12,6),n(24,12),hat(0),4,BIT.sunhat,1);if(!FRIENDS)grid(n(12,6),n(24,12),hat(-.003),4,BIT.sunhat,0);
  if(q&&!FRIENDS)for(const s of[-1,1]){ // glasses: two rims, a bridge and arms
    const wire=(m,g,r)=>grid(m,4,(u,v,o)=>{const e=1e-3,a=g(u),b=g(u+e),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,t=d.map(x=>x/l),up=abs(t[1])>.9?[0,0,1]:[0,1,0],x=[t[1]*up[2]-t[2]*up[1],t[2]*up[0]-t[0]*up[2],t[0]*up[1]-t[1]*up[0]],k=Math.hypot(...x),X=x.map(c=>c/k),Y=[t[1]*X[2]-t[2]*X[1],t[2]*X[0]-t[0]*X[2],t[0]*X[1]-t[1]*X[0]],w=v*2*PI;for(let i=0;i<3;i++)o[i]=a[i]+(X[i]*cos(w)+Y[i]*sin(w))*r;},5,BIT.glasses,0);
    const R=u=>{const a=u*2*PI,c=cos(a),d=sin(a),x=.0335+sign(c)*abs(c)**.8*.0245;return[s*x,1.6355+sign(d)*abs(d)**.8*.0190,-.1555+max(0,x-.022)**2*10];};wire(18,R,.0014);
    wire(3,u=>[s*.0095*(1-u),1.6395+.002*sin(u*PI*.5),-.1555-.004*u],.0013);wire(5,u=>[s*mixf(.0585,.0800,min(1,u*2.2)),1.643-.012*max(0,u-.75)*4,mixf(-.143,-.035,u)],.0014);}
  const g=new THREE.BufferGeometry(),at=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));at('position',P,3);at('normal',N,3);at('uv',T,2);at('aS',S,4);at('aV',V,1);at('aF',F,3);at('aH',H,3);at('aM',M,3);g.setIndex(I);g.userData.part=W;g.userData.need=need;g.userData.lv=lv;g.userData.hr=hr;return g;}

// ------------------------------------------------------------------ drawing
// A person's row in the table: NB x 3 texels of pose, then skin+blink, top+pattern, bottom+kind, hair+womanly, shoe+stout, hat+bits, face+number of marks, jacket+open mouth, where the eyes look (metres)+eye colour+age, marks (place, size of the hole), 4 stains (size, how fresh, how far it ran, seed), where the irises of a painted head are
export const ROW=NB*3,MARKS=6,MK=ROW+9,EY=MK+MARKS*2,HR=EY+1,CUT=HR+1,TW=CUT+2; // HR: how far the hair of a head is behind (hair.js). CUT: whose haircut it is, see haircut()
const PT='uniform highp sampler2D tP;\n';
export const VDEF=PT+`attribute vec4 aS;attribute float aV;attribute vec3 aF;attribute vec3 aH;attribute vec3 aM;attribute float aId;
vec4 pt(int x){return texelFetch(tP,ivec2(x,int(aId+.5)),0);}
vec3 bone(float b,vec3 p,float w){int i=int(b+.5)*3;vec4 q=vec4(p,w);return vec3(dot(pt(i),q),dot(pt(i+1),q),dot(pt(i+2),q));}
`;
export const VP=VDEF+'flat varying float vI;varying vec3 vR;flat varying float vZ;varying vec2 vT;\n';
export const POSE=(a,n)=>`{float wm_=pt(${ROW+3}).w,hv_=pt(${ROW+4}).w;vec4 f_=pt(${ROW+6});int need=int(aV+.5),has=int(pt(${ROW+5}).w+.5);
vec3 q_=position,no_=normal;float y_=position.y;if(aS.w>12.5&&aS.w<13.5&&pt(${CUT}).w>=1.)q_=q_*pt(${CUT}).xyz+pt(${CUT+1}).xyz;if(aS.w>13.5&&aS.x>${HEAD-.5}&&aS.x<${HEAD+.5}&&(has&${FWD})!=0)q_+=vec3(-.012,0.,-.036);
if(aS.w>.9&&aS.w<1.1||aS.w>9.5&&aS.w<10.5){ // a head near by: lids and jaw move, and every face is a little different
 q_+=aF*pt(${ROW}).w+aH*pt(${ROW+7}).w;float lo=smoothstep(1.625,1.560,y_)*smoothstep(1.485,1.535,y_);q_.x*=1.+f_.x*lo;q_.y+=f_.z*(y_-1.625)*lo;
 q_.z-=f_.y*exp(-pow(q_.x/.016,2.)-pow((y_-1.602)/.020,2.))*step(q_.z,-.11);
}else{bool hd_=aS.w>1.5&&aS.w<2.5&&y_<.860&&(aS.x>${HAL-.5}&&aS.x<${HAR+.5}||aS.y>${HAL-.5}&&aS.y<${HAR+.5});if(hd_)wm_=(has&${CURL})!=0?1.:0.; // a hand has its grip where the others have a woman's shape
 q_+=aF*wm_+aH*hv_;no_=normalize(mix(normal,aM,wm_));
 if(aS.w>1.5&&aS.w<2.5&&y_<.790&&(aS.x>${HAL-.5}&&aS.x<${HAR+.5}||aS.y>${HAL-.5}&&aS.y<${HAR+.5})){ // the hand closes half way when running: the fingers bend at the knuckles and once more; the thumb, in front, less
  float cu_=(has&${CURL})!=0?0.:fract(pt(${ROW+8}).w);if(cu_>.01){float sg=q_.x>0.?-1.:1.,th=q_.z<-.032&&y_>.7515&&abs(q_.x)<.137?1.:0.;vec2 f_=vec2(.786-y_,(q_.x+sg*.170)*sg),m_=vec2(-no_.y,no_.x*sg);float x_=f_.x;for(int i=1;i>=0;i--){float k_=i==1?.036:0.,a_=smoothstep(k_-.004,k_+.010,x_)*(i==1?.70:.95)*(1.-.6*th)*cu_*(1.+.75*smoothstep(.75,.95,cu_)),c_=cos(a_),s_=sin(a_);f_.x-=k_;f_=vec2(f_.x*c_-f_.y*s_,f_.x*s_+f_.y*c_);f_.x+=k_;m_=vec2(m_.x*c_-m_.y*s_,m_.x*s_+m_.y*c_);}
  q_.y=.786-f_.x;q_.x=f_.y*sg-sg*.170;no_.y=-m_.x;no_.x=m_.y*sg;}}
if(aS.w>12.5&&aS.w<13.5){vec4 h_=pt(${HR});vec3 e_=q_-vec3(0.,1.64,-.01);float l_=clamp((length(e_)-.105)*9.,0.,1.)*smoothstep(1.86,1.66,y_);q_+=l_*(h_.xyz+h_.w*vec3(e_.z,0.,-e_.x));}
 if(aS.w>2.5&&aS.w<3.5&&(has&16)==0&&aS.w<3.1)q_.xz*=1.-.05*smoothstep(.76,.83,y_); // the waistband stays under the shirt
 if(aS.w<.5&&(has&16)!=0)q_.xz*=1.-.05*smoothstep(1.03,.99,y_);
 if(aS.w<.1&&(has&2)!=0)q_.xz*=1.-.05*smoothstep(1.34,1.28,y_);}
${a}=bone(aS.x,q_,1.)*(1.-aS.z)+bone(aS.y,q_,1.)*aS.z;${n}
if(need!=0){if(aS.w>12.5&&aS.w<13.5){int cu_=int(pt(${CUT}).w);if(cu_>0)has=cu_>9?0:${FACE.reduceRight((a,b,i)=>`cu_==${i+1}?${b}:${a}`,'0')};}if((has&need)==0)${a}=vec3(0.,-500.,0.);}}`;
export const VERT=POSE('transformed',`if(aS.w>12.5&&aS.w<13.5||aS.w>5.5&&aS.w<6.5)no_=normalize(mix(no_,normalize(position-vec3(0.,1.64,-.01)),.72)); // locks take the light as one head of hair
vec3 n_=bone(aS.x,no_,0.)*(1.-aS.z)+bone(aS.y,no_,0.)*aS.z;vNormal=normalize(normalMatrix*n_);vR=position;vZ=aS.w;vI=aId+(abs((aS.z<.5?aS.x:aS.y)-${FAL}.)<.1||abs((aS.z<.5?aS.x:aS.y)-${HAL}.)<.1?.25:0.);vT=uv; // the quarter: this belongs to the left forearm
`)+'\n';
// pores and fine lines close by: height in metres; x the pores, y the grain between them
export const GLOB='float gSk=0.,gHr=0.,gWet=0.,gSkT=0.;vec3 gNs=vec3(0.,0.,1.),gHt=vec3(0.,1.,0.);\n'; // skin, hair, wet eye, thin skin; the smooth normal; which way the hair runs
export const PORES=`vec2 pores(vec3 p,float dist,inout float bump){float n=smoothstep(3.2,1.1,dist);if(n<=0.)return vec2(0.);vec2 q=vec2(atan(p.x,-p.z)*.085+p.z*.25,p.y);n*=smoothstep(.0011,.00035,max(length(dFdx(q)),length(dFdy(q))));float a=smoothstep(.56,.86,vn(q*1050.))*n,b=vn(q*vec2(640.,900.)+7.)*n;bump+=b*.00003-a*.000045;return vec2(a,b);}
`;
export const FP=PT+HAT+`uniform sampler2D pC;uniform sampler2D pN;uniform sampler2D pM;uniform sampler2D pH;flat varying float vI;varying vec3 vR;flat varying float vZ;varying vec2 vT;
${GLOB}vec4 pt(int x){return texelFetch(tP,ivec2(x,int(vI+.5)),0);}
${PORES}vec3 upk(float f){vec3 c=vec3(mod(f,64.),mod(floor(f/64.),64.),floor(f/4096.))/63.;return c*c;}
`;
// How light meets skin, hair and eyes. Light goes a little way into skin and comes out redder, so its shade is soft and warm;
// over that lies a thin oily shine. Hair shines in two bands across the strands: one white, one in its own colour.
export const LIT=`
void RE_People(const in IncidentLight dl,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 gc,const in PhysicalMaterial m,inout ReflectedLight r){
 float nl=dot(gn,dl.direction);
 if(gHr>.5){vec3 h=normalize(dl.direction+gv);float a1=dot(normalize(gHt-gn*.10),h),a2=dot(normalize(gHt+gn*.16),h),w=clamp(nl*.7+.3,0.,1.);
  r.directDiffuse+=dl.color*RECIPROCAL_PI*m.diffuseContribution*clamp(nl*.6+.4,0.,1.);
  r.directSpecular+=dl.color*w*((vec3(.004)+m.diffuseContribution*.22)*pow(max(0.,1.-a1*a1),60.)+m.diffuseContribution*.20*pow(max(0.,1.-a2*a2),16.));return;}
 RE_Direct_Physical(dl,gp,gn,gv,gc,m,r);
 if(gSk>0.){float a=clamp(nl,0.,1.),b=dot(gNs,dl.direction);vec3 q=mix(vec3(b),vec3(nl),vec3(.25,.6,.8)),k=vec3(.21,.09,.05),s=clamp((q+k)/(1.+k),0.,1.);
  r.directDiffuse+=dl.color*RECIPROCAL_PI*m.diffuseContribution*(s*mix(vec3(1.),s,.25)-a)*gSk;
  if(gSkT>0.)r.directDiffuse+=dl.color*RECIPROCAL_PI*m.diffuseContribution*vec3(.9,.22,.1)*gSkT*pow(clamp(dot(gv,-normalize(dl.direction+gn*.35)),0.,1.),3.);vec3 h=normalize(dl.direction+gv);float nh=clamp(dot(gn,h),0.,1.),f=.028+.97*pow(1.-clamp(dot(gv,h),0.,1.),5.);r.directSpecular+=dl.color*a*f*pow(nh,60.)*1.1*gSk;}
}
#undef RE_Direct
#define RE_Direct RE_People
`;
// what the wet of the eye throws back of the light around it: a bright window above the middle, whatever the place is lit by
export const FIN=`if(gIn>.25){float u_=(vec4(gSk>0.?gNs:normal,0.)*viewMatrix).y;reflectedLight.indirectDiffuse*=mix(.60,.98,smoothstep(-.85,.75,u_));reflectedLight.indirectSpecular*=mix(.14,1.,smoothstep(.15,.45,gRough));} // a room sends more light from its lamps and windows than from the floor, which gives a face its shape; an eye mirrors one window, not a pale film all over
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.05,.055,.066)*(1.-uDay)*smoothstep(5.,1.5,length(vViewPosition))*saturate(dot(normal,normalize(vViewPosition))); // whoever stands close can be made out at night
if(gHr>.5)reflectedLight.indirectDiffuse*=vec3(1.45,1.32,1.20); // light wanders from hair to hair, so hair in the shade is dark but not black
if(gSk>0.){vec3 a=diffuseColor.rgb;reflectedLight.indirectDiffuse*=mix(vec3(1.),pow(a/max(dot(a,vec3(.2126,.7152,.0722)),.01),vec3(mix(.04,.28,smoothstep(.2,-.35,(vec4(gNs,0.)*viewMatrix).y)))),gSk);} // the light of the sky wanders through skin and from skin to skin, so its shade is warm, most of all under the chin
if(gSoft>.5){vec3 m_=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse)/max(diffuseColor.rgb,vec3(.03));reflectedLight.directSpecular=min(reflectedLight.directSpecular,m_*.40);reflectedLight.indirectSpecular=min(reflectedLight.indirectSpecular,m_*.12);} // skin never shines much brighter than the light on it: single white dots ran along the edge of a jaw
if(gWet>0.)reflectedLight.directSpecular+=gWet*(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse*.35)/max(diffuseColor.rgb,vec3(.02));`;
export const NRM=`{ float zn=floor(vZ+.5),r1=.85,ns=1.,dist=length(vViewPosition),fine=smoothstep(7.,2.,dist),bump=0.;vec2 eb=vec2(0.);vec3 p=vR;float side=abs(p.x);
 vec4 pSkin=pt(${ROW})*vec4(.845,.92,.926,1.),pTop=pt(${ROW+1}),pBot=pt(${ROW+2}),pHair=pt(${ROW+3}),pHat=pt(${ROW+5}),pOut=pt(${ROW+7}),pEye=pt(${ROW+8});int has=int(pHat.w+.5);gIn=step(.004+.99*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))),pEye.z); // 1 in a room: lit by its lamps and windows, not by the sky; between the two for a moment in a doorway
 vec3 c=texture2D(pC,vT).rgb*2.,k=texture2D(pM,vT).rgb,nt=texture2D(pN,vT).xyz;vec2 nm=nt.xy*2.-1.;vec4 st=texture2D(pH,vT);bool nw=abs(vZ-zn-.2)<.1&&zn<8.5;float rk=k.g;if(nw){if(abs(zn-2.)<.3)rk=.46+.54*rk;/* bare arms and legs are duller than their picture: they shone like plastic in the sun */gAO*=mix(1.,k.r,.85);k=vec3(0.);} // the newer clothes: shade in their folds and roughness from their picture

if(zn>2.5&&zn<3.5&&(has&16)==0&&p.y>(nw?(has&${TUCK})!=0?.985:.93:.79)||zn<.5&&((has&${TUCK})!=0&&p.y<.972||(has&16)!=0&&(p.y<.78||!gl_FrontFacing&&p.y<1.12)||!nw&&(has&2)!=0&&(side>.14||p.z>-.01&&p.y<1.36)))discard; // hidden under what hangs over it
 if(zn<.5||zn>2.5&&zn<3.5||zn>7.5&&zn<8.5||zn>10.5&&zn<11.5){ // cloth
  gSn*=smoothstep(1.26,1.36,p.y); // snow stays on the shoulders: it lay as white slits behind the knees and in patches on bent arms
  vec3 dy=zn<.5?pTop.rgb:zn<3.5?pBot.rgb:zn<9.?pOut.rgb:pHat.rgb;float pat=zn<.5?mod(pTop.w,8.):0.,kd=pBot.w;if((has&2)!=0)pat=pat==3.?0.:pat;vec2 u=nw?vT*4.24:vec2(side>.15?p.z+.31:p.x,p.y);
  vec3 dots=vec3(.88,.85,.8);float dt=0.;
  if(pat>3.5||zn>2.5&&zn<3.5&&mod(floor(kd/4.),2.)>.5){ // rows of dots round the body, a whole number in each; measured on the cloth as it hangs, so they stay round
   float iy=floor(p.y*24.),k2,n_,t_,sl=side>.15&&zn<.5?1.:0.;vec2 e=sl>.5?vec2(p.z+.31,1.):vec2(p.x,-(p.z-.005)*1.35),ex=dFdx(e),ey=dFdy(e);vec3 Px=dFdx(-vViewPosition),Py=dFdy(-vViewPosition);float vx=dFdx(p.y),vy=dFdy(p.y);
   if(sl>.5){k2=1.;n_=24.;t_=e.x*n_;}else{k2=dot(e,e);n_=floor(131.*(.165+max(0.,1.-(iy+.5)/24.)*.16)+.5)/6.28318;t_=atan(e.x,e.y)*n_;}
   float ux=(e.y*ex.x-e.x*ex.y)/k2,uy=(e.y*ey.x-e.x*ey.y)/k2,D=ux*vy-uy*vx;D=abs(D)<1e-12?1e-12:D;vec3 off=(Px*vy-Py*vx)/D*((fract(t_+mod(iy,2.)*.5)-.5)/n_)+(Py*ux-Px*uy)/D*((fract(p.y*24.)-.5)/24.);dt=smoothstep(.0100,.0084,length(off));}

  if(pat>.5&&pat<1.5)dy=mix(dy,vec3(.86,.85,.82),mix(smoothstep(.23-max(.02,fwidth(p.y*20.)*.6),.23+max(.02,fwidth(p.y*20.)*.6),abs(fract(p.y*20.)-.5)),.5,smoothstep(.4,.8,fwidth(p.y*20.)))*.85);
  else if(pat>1.5&&pat<2.5){vec2 v=u*(nw?21.:15.)+vec2(0.,.2),g=abs(fract(v)-.5),w=max(abs(dFdx(v)),abs(dFdy(v)))*.6,sb=max(vec2(.02),w),sl=max(vec2(.0125),w); // checks: from further off a line gets wider and fainter, it does not break into dashes
   vec2 ab=mix(smoothstep(.25+sb,.25-sb,g),vec2(.5),smoothstep(.35,.7,w)),ln=smoothstep(.4725-sl,.4725+sl,g)*.0675/(.0275+sl*3.2);ln=mix(ln,vec2(.055),smoothstep(.35,.7,w));dy=mix(dy,dy*.3,(ab.x+ab.y)*.42);dy=mix(dy,vec3(.8,.77,.7),min(ln.x+ln.y,2.)*.4);}
  else if(pat>2.5&&pat<3.5)dy=mix(dy,vec3(.82,.8,.76),smoothstep(1.27,1.275,p.y)*smoothstep(1.33,1.325,p.y));
  else if(pat>3.5)dy=mix(dy,dots,dt);
  if(zn>2.5&&zn<3.5){if(mod(floor(kd/4.),2.)>.5)dy=mix(dy,dots,dt);
   if(mod(kd,2.)>.5&&nw){dy=mix(dy,vec3(.42,.5,.6),.55*smoothstep(.55,1.1,c.g));}else if(mod(kd,2.)>.5){c*=.84+.30*vn(u*vec2(700.,160.));float fade=.20*exp(-pow((p.y-.66)/.17,2.))*smoothstep(.0,-.06,p.z)+.12*exp(-pow((p.y-.86)/.07,2.))*smoothstep(.04,.09,p.z);dy=mix(dy,vec3(.42,.5,.6),fade*(.7+.6*vn(p.xy*60.)));dy=mix(dy,vec3(.42,.5,.6),.35*smoothstep(.95,.62,c.g)*fine);}} // denim, worn at the thigh and along its creases
  if(nw&&zn<.5&&(has&4)!=0){vec2 t=u*vec2(330.,250.);float px=max(length(dFdx(t)),length(dFdy(t))),f=smoothstep(1.2,.3,px),a=fract(t.x)-.5,y=fract(t.y+abs(a)*1.3)-.5,k_=(1.-a*a*3.2)*(1.-y*y*2.6);c*=mix(1.,mix(.62,1.14,k_),f*.8);bump+=(k_-.6)*.00022*f;c*=1.+(vn(u*vec2(900.,900.))-.5)*.14*fine;} // knitted
  else if(nw){float dn=zn>2.5&&zn<3.5?mod(kd,2.):0.;vec2 t=u*mix(1500.,1150.,dn);float px=max(length(dFdx(t)),length(dFdy(t))),f=smoothstep(1.3,.35,px),wv; // threads going over and under, three quarters of a millimetre apart
   vec2 a=fract(t)-.5,i=floor(t);float ov=dn>.5?step(.5,fract((i.x+i.y)/3.)*1.5):mod(i.x+i.y,2.);wv=ov>.5?1.-a.x*a.x*4.:1.-a.y*a.y*4.;float sl=.8+.4*vn(vec2(ov>.5?i.x:i.y,(ov>.5?t.y:t.x)*.03));
   c*=mix(1.,mix(.72,1.16,wv)*sl,f*.75);if(dn>.5)dy=mix(dy,mix(dy,vec3(.42,.48,.56),.42),(1.-ov)*f);bump+=(wv-.6)*.00007*f;
   float sg=vn(t*vec2(.013,.25))*.5+vn(t*vec2(.25,.013))*.5;c*=1.+(sg-.5)*mix(.10,.26,dn)*smoothstep(9.,2.,dist);}
  else{float w=sin((u.x+u.y*.5)*3300.)*sin((u.y-u.x*.4)*3300.);c*=1.+.05*w*fine;}
  if(!nw&&zn<.5&&(has&4)!=0)c*=1.+.16*(abs(fract(u.x*170.+.25*sin(u.y*900.))-.5)-.25)*2.*fine; // knitted
  if(zn>7.5&&zn<8.5&&mod(floor(kd/2.),2.)>.5&&vZ-zn<.24){ // a padded jacket: rolls of down with a seam between
   float s_=abs(fract(p.y*15.5+.012*sin(u.x*60.))-.5)*2.,q_=pow(clamp(1.-s_,0.,1.),.45),g=smoothstep(1.2,.3,fwidth(p.y*15.5)*2.),pk=vn(vec2(u.x*170.,p.y*42.));bump+=(q_*.0050+(1.-q_)*pk*.0024)*g*smoothstep(26.,9.,dist);c*=mix(1.,(.62+.46*q_)*(1.-.16*(1.-q_)*pk),g);rk=.52;}
  if(nw&&p.y>.84&&p.y<1.40&&(zn<.5||zn>7.5)&&dist<14.){ // how the cloth hangs on the trunk: long folds down to the hem, some across where it lies on the belt, and a fan of them from the armpit; everybody's own
   float id=fract(vI*.377)*23.,a_=atan(p.x,-p.z)*.15,on=smoothstep(14.,6.,dist)*smoothstep(.185,.145,side)*smoothstep(1.40,1.30,p.y);vec2 ap=vec2(side-.155,p.y-1.30);
   float r1_=smoothstep(.18,.85,vn(vec2(a_*44.+id+1.1*vn(vec2(p.y*4.,a_*9.+id)),p.y*2.7+id))),r2_=smoothstep(.2,.85,vn(vec2(p.y*34.+id+2.6*vn(vec2(a_*15.+id,p.y*4.)),a_*9.+id))),r3_=(.5+.5*sin(atan(ap.y,-ap.x+.03)*8.+id+3.*vn(ap*12.+id)))*smoothstep(.02,.075,length(ap));
   float h1_=r1_*smoothstep(1.36,1.0,p.y),h2_f=r2_*smoothstep(.13,.0,abs(p.y-1.0)),h3_=r3_*exp(-dot(ap,ap)/.0085),kn=(has&4)!=0?.75:1.;
   float px_=length(vec2(length(dFdx(p)),length(dFdy(p))));bump+=on*kn*smoothstep(.009,.003,px_)*(h1_*.0085+h2_f*.0050*smoothstep(.006,.002,px_)+h3_*.0060);/* a bump finer than the pixels breaks into steps */c*=1.+on*kn*((h1_-.5*smoothstep(1.36,1.0,p.y))*.30+(h2_f-.5*smoothstep(.13,.0,abs(p.y-1.0)))*.16+(h3_-.5*exp(-dot(ap,ap)/.0085))*.20);}
  if(nw&&vZ-zn>.24)c*=.6;c*=dy;c=mix(c,dot(dy,vec3(.33))>.35?vec3(.30,.27,.23):vec3(.62,.59,.53),k.r);r1=nw?rk:mix(.88,.4,k.r);
  if((has&${BIT.fire})!=0&&zn>2.5&&zn<3.5){float b=abs(p.y-.30);if(b<.040){float t=smoothstep(.0205,.0195,b);c=mix(vec3(.62,.66,.05),vec3(.60,.62,.62),t)*(.85+.2*dot(c,vec3(.33)));r1=mix(.7,.38,t);}} // the bright bands of a fireman's trousers
  if((has&16)!=0&&zn>2.5&&zn<3.5)gAO*=mix(.72,1.,smoothstep(1.0,.8,p.y));
 }else if(zn<2.5){ // skin
  float lum=dot(pSkin.rgb,vec3(.33)),pale=smoothstep(.10,.50,lum),wm=pHair.w,age=mod(floor(pEye.w+.01),2.),sd=fract(pTop.r*7.3+pBot.g*13.7+pSkin.g*5.1);
  float br=0.,lp=0.,hr=0.;if(zn<1.5){br=k.r;lp=k.g;hr=k.b;}
  float l0=dot(c,vec3(.3,.6,.1));c=mix(vec3(l0),c,mix(.55,1.05,pale));c=mix(c,vec3(l0),lp*.8);
  c*=pSkin.rgb;float mot=vn(p.xy*70.+p.zz*50.)*.6+vn(p.xy*190.+p.zz*90.)*.4;c*=mix(vec3(1.),mix(vec3(.98,.93,.93),vec3(1.03,.88,.85),pale),mot*.55);if(nw)c*=vec3(1.,.90,.85);r1=nw?rk*.55+.10*mot+.12:.50+.10*mot;ns=.95;gSk=1.;gSoft=1.;
  vec2 po=pores(p,dist,bump);if(zn>1.5)bump*=.3;r1+=po.x*.16-po.y*.05;c*=1.-po.x*.07;
  if(nw&&p.y<.172){float an=atan(p.x-(p.x>0.?.092:-.092),p.z-.008),rb=.5+.5*sin(an*46.),cf=smoothstep(.150,.153,p.y);c=(sd<.55?vec3(.60,.59,.57):sd<.78?vec3(.17,.175,.185):vec3(.028,.029,.033))*mix(.93+.14*vn(vec2(an*90.,p.y*2600.)),.74+.34*rb,cf*fine)*mix(1.,.55,smoothstep(.1705,.172,p.y))*mix(.55,1.,smoothstep(.088,.125,p.y));r1=.95;gSk=0.;gSkT=0.;bump=(rb*cf*.0004)*fine;} // socks
  if((has&${WARM.hat|WARM.scarf})!=0&&zn>1.5&&(side>.15||p.y<.86&&p.y>.3)){ // gloves
   vec3 g_=mix(vec3(.022,.021,.021),pHat.rgb*.55,step(.6,sd));vec2 t=p.xy*vec2(330.,300.)+p.zz*vec2(330.,0.);float f=smoothstep(1.1,.35,max(length(dFdx(t)),length(dFdy(t)))),a=fract(t.x)-.5,y=fract(t.y+abs(a)*1.2)-.5,k_=(1.-a*a*3.)*(1.-y*y*2.4);
   c=g_*mix(1.,mix(.6,1.2,k_),f)*(.85+.3*vn(p.xy*60.+p.zz*40.));bump=(k_-.6)*.0003*f;nm=vec2(0.);r1=.93;gSk=0.;gSkT=0.;gSoft=0.;}
  if(zn<1.5){
   float oil=smoothstep(.034,.010,side)*step(p.z,-.04)*smoothstep(1.585,1.61,p.y);r1=mix(r1,.36,oil*.6);c*=mix(vec3(1.),vec3(1.05,.95,.94),pale*exp(-pow((p.y-1.612)/.018,2.))*smoothstep(.075,.03,side));
   c*=1.-.22*pale*step(.70,sd)*smoothstep(.62,.74,vn(p.xy*410.+3.))*smoothstep(1.63,1.61,p.y)*smoothstep(1.57,1.59,p.y); // freckles
   if(age>.5)c*=1.-.10*smoothstep(.55,.8,vn(p.xy*120.+p.zz*60.));
   vec3 lc=pSkin.rgb*mix(vec3(.86,.60,.60),vec3(.96,.56,.54),pale)*l0;c=mix(c,lc,lp*mix(.50,.80,wm));r1=mix(r1,.27,lp*.8);bump+=lp*smoothstep(1.8,.8,dist)*(vn(vec2(p.x*1500.,p.y*160.))-.5)*.00005;
   vec3 hc=pHair.rgb;float bd=nt.z*(1.-wm);if((has&256)!=0){float hs=vn(vec2(p.x*900.,p.y*260.+p.z*500.));c=mix(c,hc*(.45+.9*hs),smoothstep(.15,.55,bd+hs*.25-.12)*.92);r1=mix(r1,.7,bd);}else c=mix(c,c*.70+hc*.04,bd*mix(.12,.55,sd)*(.7+.6*vn(p.xy*900.)));
   vec3 bc=mix(hc*.75,pSkin.rgb*.42,step(.38,dot(hc,vec3(.33))));c=mix(c,bc,br*mix(.86,.78,wm));r1=mix(r1,.7,br);
   if((has&${BIT.short|BIT.messy|BIT.long|BIT.bob|BIT.pony})!=0)c=mix(c,hc*(.55+.5*vn(p.xz*400.)),hr*.95);else c=mix(c,c*.62+hc*.10,hr*.62*(.8+.4*vn(p.xz*700.))); // skin of the head under hair, or shaved
  }
 }else if(zn<4.5){float w=sin(atan(p.x,p.z+.066)*150.)*sin(length(p.xz+vec2(0.,.066))*900.+p.y*900.);c=vec3(.62,.49,.29)*(.9+.14*vn(p.xz*60.)+w*.1*fine);bump=w*.0003*fine;nm=vec2(0.);if(p.y>1.713&&p.y<1.738&&side*side+(p.z+.066)*(p.z+.066)*.74<.0122)c=pHat.rgb*.7;}
 else if(zn<5.5){nm=vec2(0.);r1=.25;if(p.y>1.60)c=pHat.rgb*.075+.014;else{ // inside the mouth: upper teeth, the tongue below
  vec2 m=(vT-.5)*.05;float tx=abs(m.x)/.0062,yb=.0032-m.x*m.x*5.+.0012*step(1.,tx)*step(tx,2.);c=vec3(.035,.010,.009);float tg=length((m-vec2(0.,-.0115))/vec2(.013,.0075));c=mix(c,vec3(.23,.075,.065)*(.75+.25*smoothstep(.0,.0015,abs(m.x))),smoothstep(1.,.75,tg));
  float th=smoothstep(yb-.0006,yb,m.y)*smoothstep(.0175,.0155,abs(m.x));c=mix(c,vec3(.50,.45,.37)*(1.-.45*smoothstep(.42,.5,abs(fract(tx)-.5)))*(1.-.55*smoothstep(.006,.017,abs(m.x))),th);}}
 else if(zn<6.5){if(st.a<.42||(has&${BIT.sunhat|BIT.cap})!=0&&p.y>1.70)discard;float g=pow(st.r,1.5);c=pHair.rgb*(.22+1.7*g)*clamp((vZ-5.8)*2.5,0.,1.);r1=.95;gHr=1.;gSoft=1.;nm=vec2((st.r-.4)*.5,0.);if(!gl_FrontFacing)normal=-normal;}
 else if(zn>13.5&&vT.x>.8125){ // knitted wool; uv.y: 0 the hat, .3 the scarf, .6 the brim, 1 where it is turned in
  float an=p.y>1.54?atan(p.x,-p.z)*.118:p.x,e_=smoothstep(.62,1.,vT.y),sd=fract(pHat.r*7.3+pBot.g*13.7+pSkin.g*5.1);nm=vec2(0.);c=pHat.rgb;r1=.95;
  if(vT.x>.875){if(sd<.45)discard;float f_=vn(p.xy*260.+p.zz*190.)*.6+vn(p.xz*620.+p.yy*300.)*.4;c=mix(c,vec3(.72,.70,.65),step(.72,sd))*(.45+.95*f_);bump=f_*.0022*fine;}
  else{bool sc=vT.y<.58&&p.y<1.54;float st_=sc?(p.y<1.42?p.y*17.:an*13.):p.y*20.;if(sd>.5)c=mix(c,sd>.75?vec3(.70,.67,.60):c*.32,smoothstep(.30,.27,abs(fract(st_)-.5))*(vT.y>.45&&!sc?0.:1.)); // half of them have stripes
   vec2 t=vec2(an,p.y)*vec2(210.,170.);float px=max(length(dFdx(t)),length(dFdy(t))),f=smoothstep(1.1,.3,px),a=fract(t.x)-.5,y=fract(t.y+abs(a)*1.3)-.5,k_=(1.-a*a*3.2)*(1.-y*y*2.4);c*=mix(1.,mix(.55,1.14,k_),f*.85);bump=(k_-.6)*.0005*f;
   if(vT.y>.45&&!sc){float rb=abs(fract(an*95.)-.5)*2.,g=smoothstep(.9,.25,fwidth(an*95.));c*=mix(1.,.58+.55*rb,g);bump+=rb*.0011*g;}
   if(sc&&p.y<1.42)c*=mix(1.,.55+.45*step(.35,fract(p.x*190.)),smoothstep(.75,.95,vT.y));
   c*=(.88+.24*vn((p.xy+p.zz)*38.))*mix(1.,.55,e_);}}
 else if(zn>13.5&&vT.x>.5625){ // a fighter's things; uv.y: 1 at a rim
  float m=floor(vT.x*16.),e_=smoothstep(.55,.95,vT.y),gr=vn(p.xy*420.+p.zz*330.),wv=.90+.20*vn(vec2((p.x+p.z)*1500.,p.y*1500.))*fine;nm=vec2(0.);c=pHat.rgb;
  float row=abs(fract(p.y*26.3)-.5),fw=max(fwidth(p.y)*26.3,.02),band=smoothstep(.30-fw,.30+fw,row)*smoothstep(6.,2.5,dist);
  if(m<9.5){c*=wv*(.90+.22*gr)*mix(1.,.74,band)*mix(1.,.80,e_);bump=-band*.0008*fine;r1=.92;}else if(m<10.5){c*=.62*wv*mix(1.,.80,e_);r1=.85;}
  else if(m<11.5){c*=(.92+.16*gr)*mix(1.,.55,vT.y);c=mix(c,c*1.5+.02,smoothstep(.80,.92,vn(p.xy*70.+p.zz*55.))*.35);r1=.62;}
  else{c*=wv*(.86+.26*vn((p.xy+p.zz)*30.))*mix(1.,.74,e_);r1=.9;}}
 else if(zn>13.5){ // things worn for work; uv.x: leather, gold, silver, tie, plastic, braces, apron, strap, patch
  float m=floor(vT.x*16.);nm=vec2(0.);float gr=vn(p.xy*900.+p.z*700.),wv=.86+.28*vn(vec2((p.x+p.z)*1400.,p.y*260.))*fine;
  if(m<.5){c=vec3(.017,.015,.014)*(.8+.4*gr);r1=.56;}else if(m<1.5){c=vec3(.46,.29,.07)*mix(1.,.35,smoothstep(.05,.0,abs(vT.y-.47))+smoothstep(.04,.0,abs(vT.y-.90))*.8)*(1.-.35*smoothstep(.1,.0,abs(fract(atan(p.y-1.303,p.x+.079)*3.82)-.5)-.1)*step(.55,vT.y)*step(vT.y,.84));r1=.22;}else if(m<2.5){c=vec3(.55,.55,.54);r1=.24;}else if(m<3.5){c=pBot.rgb*.7*wv;r1=.7;}else if(m<4.5){c=vec3(.014,.015,.016);r1=.5;}
  else if(m<5.5){c=mix(vec3(.42,.022,.018),vec3(.34,.018,.015),smoothstep(.08,.0,abs(abs(vT.y-.5)-.38)))*wv;r1=.8;}else if(m<7.5){c=pOut.rgb*(.88+.20*vn((p.xy+p.zz)*26.))*wv*mix(1.,.80,smoothstep(.55,.95,vT.y)*smoothstep(1.,.93,vT.y));r1=.9;}
  else{c=mix(vec3(.60,.42,.12),pBot.rgb*.8,smoothstep(.05,.22,vT.y));c=mix(c,vec3(.60,.42,.12),smoothstep(.0085,.0075,length(p.yz-vec2(1.296,.004)))*step(.9,vT.y));r1=.75;}}
 else if(zn>12.5){if((has&${GEAR.helmet|WARM.hat})!=0&&hat(p,(has&${FWD})!=0?1.:0.))discard;st=texture2D(pH,vT,-1.4);/* a small picture closes the gaps between the strands: take a larger one, and let the tips run out thin */float tp=vT.x<.83?smoothstep(.62,.12,vT.y):0.;st.a-=tp*.30*(.35+.65*fract(sin(floor(vT.x*150.)*12.99)*437.5));{float tr_=pt(${CUT+1}).w;if(tr_>0.&&vT.x<.83)st.a-=smoothstep(.03,-.05,vT.y-tr_*(.72+.5*fract(sin(floor(vT.x*150.)*78.23)*437.5)));}diffuseColor.a=clamp((st.a-.42)/max(fwidth(st.a),.02)+.5,0.,1.);if(diffuseColor.a<.1)discard;c=pHair.rgb*pow(st.r,2.)*1.25*clamp((vZ-12.8)*2.5,.15,1.);r1=.95;gHr=1.;gSoft=1.;gSn=.22;nm=vec2((st.r-.4)*.4,0.);if(!gl_FrontFacing)normal=-normal;}
 else if(zn>11.5){if((has&${GEAR.helmet|WARM.hat})!=0&&hat(p-vec3(0.,.022,0.),(has&${FWD})!=0?1.:0.))discard;r1=clamp(nt.z,.35,.95);gSk=smoothstep(.72,.58,nt.z);{float dy_=fract(pt(${CUT}).w);if(dy_>.005&&(p.y>1.60||p.z>.015&&p.y>1.5)){float l_=(dy_-.01)/.98;l_*=l_;float q_=dot(c,vec3(.3,.6,.1))/max(l_,.004);c=mix(c,pHair.rgb*clamp(q_*1.3,.25,1.5),(1.-gSk)*.8);}} /* dyed: the painted roots too */gSoft=1.;float nk=smoothstep(1.545,1.503,p.y)*smoothstep(-.085,-.06,p.z);if(nk>0.&&dist<9.){float lu=dot(pSkin.rgb,vec3(.33));c=mix(c,pSkin.rgb*vec3(1.07,.92,.87)*mix(vec3(.99,.98,.98),vec3(1.,.965,.955),smoothstep(.10,.5,lu)),nk);r1=mix(r1,.55,nk);gSk=mix(gSk,1.,nk);} // a head whose picture holds its own colours
  vec2 po=pores(p,dist,bump);bump*=gSk;float oil=smoothstep(.034,.010,side)*step(p.z,-.06)*smoothstep(1.57,1.60,p.y),lp=smoothstep(.36,.52,(c.r-c.g)/max(c.r,.01))*smoothstep(.034,.026,side)*smoothstep(1.525,1.535,p.y)*smoothstep(1.572,1.562,p.y)*step(p.z,-.07);
  r1=mix(r1,mix(r1-.03,.36,oil*.5)+po.x*.16-po.y*.05,gSk);c*=1.-po.x*.07*gSk;r1=mix(r1,.33,lp*.7);bump+=lp*smoothstep(1.8,.8,dist)*(vn(vec2(p.x*1500.,p.y*160.))-.5)*.00005;
  vec4 E=pt(${EY});float ey=smoothstep(20.,11.,dist),ef=smoothstep(3.6,7.,dist)*smoothstep(60.,30.,dist);if(ef>0.&&E.x!=0.&&p.y>1.60&&p.z<-.045){vec2 e=p.xy-(p.x<0.?E.xy:E.zw);c*=1.-ef*(.50*exp(-dot(e/vec2(.0125,.0042),e/vec2(.0125,.0042)))+.22*exp(-pow(e.x/.019,2.)-pow((e.y-.006)/.008,2.)));} // from a few steps away the lashes and the shade of the brow are all one sees of an eye: too thin for the pixels, so they are laid on
  if(E.x!=0.&&ey>0.&&p.y>1.60&&p.z<-.045){ // the eyes, drawn anew over the painted ones
   vec2 e=p.xy-(p.x<0.?E.xy:E.zw),g=e-pEye.xy;ey*=smoothstep(.42,.36,textureLod(pN,vT,1.5).z)*smoothstep(1.,.86,length(e/vec2(.0185,.0098)));float l=length(g),l0=length(e),px=length(fwidth(p.xy))*.6+.0001;vec3 ir=upk(floor(pTop.w/8.));float an=atan(g.y,g.x),fi=.62+.76*vn(vec2(an*11.,l*700.))*(.6+.8*vn(vec2(an*27.,2.)));
   vec3 w=vec3(.41,.37,.35)*mix(.45,1.,smoothstep(.0062,.0005,e.y))*mix(.62,1.,smoothstep(.0145,.0075,abs(e.x)));vec3 q=mix(mix(c,w,.6),w,smoothstep(.0085,.0068,l0));
   float il=smoothstep(.0059+px,.0059-px,l);ir*=fi*mix(1.5,.45,smoothstep(.0036,.0058,l))*mix(.55,1.,smoothstep(.0052,.0005,e.y));ir*=1.+.9*smoothstep(.001,-.004,g.y)*smoothstep(.0022,.0032,l);q=mix(q,ir,il);q=mix(q,vec3(.004),smoothstep(.0021+px,.0021-px,l));
   c=mix(c,q,ey);c*=1.-.62*smoothstep(.0,.5,ey)*smoothstep(1.,.55,ey)*smoothstep(-.001,.003,e.y);r1=mix(r1,.07,ey);gSk*=1.-ey;ns=1.-ey;bump*=1.-ey;eb=-72.*ey*vec2(dot(e,dFdx(p.xy)),dot(e,dFdy(p.xy)));
   vec2 w1=(g-vec2(-.0020,.0022))/vec2(.0012,.0014);gWet=ey*(smoothstep(1.2,.8,max(abs(w1.x),abs(w1.y)))*.30+smoothstep(.0011,.0004,length(g-vec2(.0024,-.0021)))*.03);
   float lid=E.y+.0085-pSkin.w*.0165+e.x*e.x*-14.;if(pSkin.w>.05){float b=smoothstep(lid-px,lid+px,p.y)*ey;vec3 ld=mix(pSkin.rgb*.62,textureLod(pC,vT,5.).rgb*2.,.7)*mix(1.12,.82,smoothstep(.001,.008,e.y));c=mix(c,ld*mix(.25,1.,smoothstep(0.,.0012,abs(p.y-lid))),b);/* the lid has the colour of the face round the eye, darker towards its fold */r1=mix(r1,.5,b);gWet*=1.-b;gSk=mix(gSk,1.,b);float el=length(e/vec2(.0185,.0098));c*=1.-.75*smoothstep(.5,1.,pSkin.w)*smoothstep(.68,.84,el)*smoothstep(1.06,.92,el)*smoothstep(0.,-.003,e.y);}}}
 else if(zn<7.5){vec3 sh=pt(${ROW+4}).rgb;float l=dot(c,vec3(.33)),w=smoothstep(.70,1.05,l);bool dk=(has&${BIT.police|BIT.fire})!=0||sh.r>sh.b*2.&&dot(sh,vec3(.33))<.08; // leather shoes; all others are sneakers
  vec3 ow=dk?(p.y<.034?vec3(.020,.015,.011):sh*1.2):vec3(.56,.545,.50);c=mix(sh*c,ow*l/1.34,w);r1=nw?rk:.42;} // soles and laces have their own colour
 else if(zn<9.5){ // the eye
  vec2 e=(vT-.5)*.04,g=e-pEye.xy;float l=length(g),px=fwidth(e.y)+.00012,yl=e.y;vec3 iris=upk(floor(pTop.w/8.));float an=atan(g.y,g.x),fi=.75+.5*vn(vec2(an*9.,l*900.));iris=mix(vec3(dot(iris,vec3(.3,.6,.1))),iris,.7)*fi*mix(.9,.45,smoothstep(.0040,.0060,l));
  c=mix(vec3(.60,.555,.53),vec3(.62,.40,.36),smoothstep(.0085,.0135,abs(e.x))*.7);c=mix(c,iris*.75,smoothstep(.0060+px,.0055-px,l));c=mix(c,vec3(.006),smoothstep(.0024+px,.0020-px,l));c*=mix(.42,1.,smoothstep(.0052,.0006,yl))*mix(.7,1.,smoothstep(.0135,.008,abs(e.x)));r1=.06;nm=vec2(0.);ns=0.;
  float il=1.-smoothstep(.0055,.0062,l);c+=iris*il*smoothstep(.0024,.0034,l)*.55*smoothstep(.002,-.004,g.y); // light gathers at the far side of the iris
  vec2 w1=(g-vec2(-.0021,.0024))/vec2(.00125,.0015);gWet=smoothstep(1.15,.75,max(abs(w1.x),abs(w1.y)))*.55*smoothstep(5.,2.,dist);gWet+=smoothstep(.0009,.0003,abs(yl+.0052-e.x*e.x*18.))*.10*smoothstep(3.,1.,dist);
 }else{ // lashes
  float w=fract(p.x*mix(900.,1300.,pHair.w)+vT.y*.6);if(vT.y>.04&&(w>mix(.62,.18,vT.y)||vT.y>mix(.45,.95,pHair.w)))discard;c=vec3(.022,.016,.013);r1=.6;nm=vec2(0.);}
 if(pEye.w>1.99&&fract(vI)>.1&&p.y>.890&&p.y<1.045&&gl_FrontFacing&&(zn<.5||zn>1.5&&zn<2.5||zn>7.5&&zn<8.5)){ // a bandage on the left forearm (Crowd.wrap): three turns, each over the edge of the one before
  float a_=atan(p.z-.004,-(p.x+.172))/6.2832+.5,b_=(p.y-.900)/.031-a_,t_=b_-1.,on=floor(pEye.w/2.+.005)*3./8.;if(b_>0.&&b_<on+.6&&p.y<1.035){float f_=fract(b_),w_=fwidth(b_)+.02,e_=smoothstep(w_+.10,0.,f_)*step(1.,b_);c=vec3(.66,.64,.575)*(1.-.40*e_)*(.93+.07*sin(p.y*2600.)*sin(a_*280.)*smoothstep(1.,.4,fwidth(p.y)*2600.));r1=.95;nm=vec2(0.,e_*.5);}}
 if(!gl_FrontFacing&&(zn<5.5||zn>6.5)&&zn<12.5)c*=p.y>1.03&&p.y<1.33&&side<.23?.92:p.y>1.33&&side<.16?.8:.45; // the inside of a sleeve or a collar
 // where a shot went in: a small dark hole with a frayed edge, and the blood round it, which spreads, runs down and dries
 int mk=int(pt(${ROW+6}).w+.5);for(int i=0;i<6;i++){if(i>=mk||zn>11.5)break;vec4 m=pt(${MK}+i);vec3 e=p-m.xyz;vec4 b=pt(${MK+MARKS}+i);
  if(b.x>0.&&dot(e,e)<b.x*b.x*9.){vec3 q=e;q.y*=q.y<0.?1./(1.+b.z*(.6+.9*vn(vec2(atan(p.x,p.z)*22.,b.w)))):1.1;float n_=vn(p.xy*34.+vec2(p.z*30.,b.w))*.6+vn(p.xy*120.+p.zx*90.)*.4,l=length(q)/b.x+(n_-.5)*.75,a=smoothstep(1.,.74,l),core=smoothstep(.9,.2,l);
   vec3 bl=mix(vec3(.030,.0055,.004),vec3(.105,.0045,.004),b.y)*(1.15-.5*core);c=mix(c,bl+c*.05*(1.-core),a*.95);r1=mix(r1,mix(.8,.24,b.y*(.45+.55*core)),a);ns*=1.-.5*a*b.y;}
  if(m.w>0.){float d=length(e)/m.w;if(d<4.){d*=.8+.4*vn((p.xy+p.zz)*900.);c=mix(c,c*.45,smoothstep(3.,1.,d)*.7);c=mix(c,vec3(.012,.004,.004),smoothstep(1.1,.8,d));}}}
 diffuseColor.rgb=c;gRough=r1;
 if(zn>1.5&&zn<2.5)nm*=.2; // the neck
 nm*=ns*smoothstep(40.,12.,dist);normal=normalize(tbnOf(-vViewPosition,normal,vT)*vec3(nm,sqrt(max(.05,1.-dot(nm,nm)))));
 gNs=normalize(mix(normal,nonPerturbedNormal,.6));if(gHr>.5){vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);gHt=normalize(up-normal*dot(up,normal)+normal*(st.r-.45)*.22);}
 if(bump!=0.||eb!=vec2(0.)){vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float bxx=dFdx(bump)+eb.x,byy=dFdy(bump)+eb.y;vec3 R1=cross(dpy,normal),R2=cross(normal,dpx);float det=dot(dpx,R1);normal=normalize(abs(det)*normal-sign(det)*(bxx*R1+byy*R2));}
}
`;

// ------------------------------------------------------------------ costumes: what the shader does differently on a map of another time
const CLOTHS=`else if(zn>13.5&&vT.x<0.){ // -uv.x*16: iron, mail, wool, tabard, leather, laced rows, gold, wrapped cloth, hood, clay plates, a knot of hair, cord; uv.y: 1 at a rim
  float m=floor(-vT.x*16.),e_=smoothstep(.55,.95,vT.y),gr=vn(p.xy*420.+p.zz*330.),sp=vn(p.xy*34.+p.zz*29.),an=atan(p.x,-p.z-.03);nm=vec2(0.);vec2 u=vec2(side>.17&&p.y<1.45?p.z:p.x,p.y);
  if(p.y>1.5)u.x=atan(p.x,-p.z)*.12;else if(p.y<.98&&p.y>.5)u.x=an*.2;
  if(m<.5){c=pHat.rgb*(.80+.18*gr)*mix(.72,1.15,sp)*mix(1.,.7,e_);r1=mix(.24,.42,sp);}
  else if(m<1.5)c=mail(u,p,bump,r1,dist);
  else if(m<3.5||m>6.5&&m<8.5){vec3 q=m<2.5?((has&2)!=0&&p.z<0.&&abs(p.x)<.44*(p.y-1.30)-.024?pBot.rgb*1.05:pTop.rgb):m<3.5?pOut.rgb:m<7.5?pBot.rgb:pHat.rgb;vec2 t=u*vec2(900.,820.);float f=smoothstep(1.3,.35,max(length(dFdx(t)),length(dFdy(t)))),w_=.5+.5*sin(t.x*6.2832)*sin(t.y*6.2832);
   if(m>2.5&&m<3.5){vec2 g=abs(vec2(p.x,p.y-1.205));bool on=p.z<0.&&(max(g.x/.017,g.y/.095)<1.||max(g.x/.062,abs(p.y-1.235)/.017)<1.);if(p.x*(p.z<0.?1.:-1.)>0.)q=mix(q,vec3(.62,.58,.48),.88);if(on)q=vec3(.50,.33,.07);else if(max(g.x/.021,g.y/.099)<1.&&p.z<0.||max(g.x/.066,abs(p.y-1.235)/.021)<1.&&p.z<0.)q*=.3;}
   c=q*.70*mix(1.,.72+.5*w_,f)*(.82+.32*sp)*(.93+.14*gr)*mix(1.,.66,e_);bump=w_*.00016*f+gr*.0002*fine;r1=.94;
   if(m>6.5&&m<7.5&&(p.y<.6||side>.13)){float t_=fract(p.y*26.+u.x*3.+.25*sp),l=smoothstep(.0,.16,t_)*smoothstep(1.02,.86,t_);c*=mix(.5,1.,l);bump+=l*.0012*fine;}}
  else if(m<4.5){c=vec3(.105,.052,.024)*(.7+.6*sp)*(.85+.3*gr)*mix(1.,.6,e_);r1=.55;}
  else if(m<5.5){float y_=p.y*38.,r_=fract(y_),px=fwidth(y_),g=smoothstep(.9,.2,px),l=smoothstep(.0,.10,r_)*smoothstep(1.,.90,r_),x_=abs(fract(u.x*125.)-.5),k_=smoothstep(.62,.54,r_)*mix(.8,smoothstep(.02,.14,x_),smoothstep(.9,.3,fwidth(u.x*125.))); // lacquered rows, one over the other, tied with cords
   vec3 la=pHat.rgb*(.75+.4*sp);c=mix(la,pOut.rgb*(.62+.30*gr+.25*x_),k_*.94);c*=mix(1.,mix(.35,1.,l),g);c=mix(c,vec3(.42,.27,.06),e_*.75);bump=(l*.0016+k_*.0010)*smoothstep(12.,3.,dist);r1=mix(.30,.85,k_);}
  else if(m<6.5){c=vec3(.62,.40,.10)*(.8+.3*gr)*mix(1.,.8,e_);r1=.22;}
  else if(m<9.5){vec2 g_=vec2(u.x*24.,p.y*20.),i=floor(g_),f_=abs(fract(g_)-.5);float px=max(fwidth(g_.x),fwidth(g_.y)),g=smoothstep(.9,.2,px),d_=max(f_.x,f_.y),l=smoothstep(.49,.43,d_),t_=vn(i*3.7+7.); // square plates with rivets and red cords
   c=mix(vec3(.115,.082,.058),vec3(.20,.155,.115),t_)*(.72+.5*sp)*(.88+.24*gr);c*=mix(1.,mix(.30,1.,l),g);float rv=smoothstep(.10,.07,length(vec2(f_.x-.27,f_.y-.27)));c=mix(c,vec3(.30,.045,.030),rv*g);bump=(l*.0020+rv*.0010)*smoothstep(12.,3.,dist);c*=mix(1.,.6,e_);r1=.78;}
  else if(m<10.5){c=pHair.rgb*(.55+.8*vn(vec2(an*60.,p.y*40.)+gr));r1=.6;}
  else if(m>11.5){float a_=atan(p.x,p.z+.02),r_=length(p.xz+vec2(0.,.02)),w=sin(a_*150.)*sin(r_*900.);c=vec3(.50,.37,.19)*(.78+.3*vn(vec2(a_*40.,r_*30.))+w*.10*fine)*mix(1.,.6,smoothstep(.93,1.,abs(sin(r_*62.))))*mix(1.,.7,e_);bump=w*.0003*fine;r1=.9;}
  else{c=pOut.rgb*(.7+.45*step(.5,fract((u.x+p.y)*260.)))*mix(1.,.7,e_);r1=.85;}}
 `,MAIL=`vec3 mail(vec2 u,vec3 p,inout float bump,inout float r1,float dist){vec2 t=u*vec2(118.,150.);t.x+=mod(floor(t.y),2.)*.5;vec2 f=fract(t)-.5;float px=max(fwidth(t.y),fwidth(u.x*118.)),g=smoothstep(1.,.3,px),r=abs(length(f*vec2(1.,1.1))-.34),k=smoothstep(.17,.05,r),s=vn(p.xy*30.+p.zz*25.);bump+=k*.0011*g*smoothstep(9.,2.,dist);r1=mix(.52,.36,k*g);return mix(vec3(.105),mix(vec3(.018),vec3(.30,.30,.31),k),g)*(.7+.55*s);}
`;
const FB='(has&'+BIT.fire+')!=0',eras=()=>[
  ['(has&2)!=0','false'],['if((has&4)!=0)','if(false)'],['if(nw&&zn<.5&&(has&4)!=0)','if(false)'], // the sweater is woven, not knitted
  ['bool dk=(has&'+TUCK+')!=0','bool dk=true'],['(has&'+TUCK+')!=0','false'],[FB+'&&zn>2.5','false&&zn>2.5'],['if((has&'+(WARM.hat|WARM.scarf)+')!=0&&zn>1.5','if(false&&zn>1.5'],
  ['&&hat(p-vec3(0.,.022,0.),','&&false&&hat(p-vec3(0.,.022,0.),'],['else if(zn>12.5){if(','else if(zn>12.5){if((has&'+(GEAR.helmet|WARM.hat)+')!=0||(has&'+BIT.shorts+')!=0&&p.y>1.862-.62*length(p.xz+vec2(0.,.02)))discard;if('], // no hair under a hood or a helmet with a neck guard
  [' else if(zn>13.5&&vT.x>.8125){',' '+CLOTHS+'else if(zn>13.5&&vT.x>.8125){'],['bool hat(vec3 p,float s){',MAIL+'bool hat(vec3 p,float s){'],
  ['if(nw&&vZ-zn>.24)c*=.6;c*=dy;','if(nw&&vZ-zn>.24)c*=.6;c*=dy;'+'if(zn<.5)nm*=.35;'+(ERA.now==='japan'?'if((has&2)!=0&&zn<.5){float s_=vn(p.xy*34.+p.zz*29.),g_=vn(p.xy*420.+p.zz*330.);c=(p.z<0.&&abs(p.x)<.44*(p.y-1.30)-.024?pBot.rgb*.8:pTop.rgb*.76)*(.82+.32*s_)*(.93+.14*g_);r1=.94;}':'')+(ERA.now==='medieval'?'if('+FB+'&&zn<.5){bump=0.;nm=vec2(0.);c=mail(vec2(side>.14?p.z:p.x,p.y),p,bump,r1,dist);}':'')]]; // a guard's sleeves are mail
