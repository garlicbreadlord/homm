// A person: the figure (built here in code), how it is dressed, how it moves, and how a whole crowd is drawn at once.
// The figure stands in a rest pose, 1.75 m tall, facing -z, arms down. Parts turn about their JOINT. Every vertex follows one or two
// parts, so elbows and knees bend smoothly. All people share one mesh: a small data texture holds each person's parts and colours.
// To use parts modelled elsewhere: setParts({hips:geometry,chest:...}), each with its origin at its joint (see partsToBody).
import * as THREE from 'three';
import {patch} from './shaders.js';
const {sin,cos,abs,min,max,PI,exp,hypot,sqrt,sign,floor}=Math,cl=(v,a=0,b=1)=>min(b,max(a,v)),mixf=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{const t=cl((x-a)/(b-a));return t*t*(3-2*t);},damp=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt));
export const PART=['hips','chest','head','upperArmL','upperArmR','foreArmL','foreArmR','handL','handR','thighL','thighR','shinL','shinR','footL','footR'],NB=PART.length;
export const [HIPS,CHEST,HEAD,UAL,UAR,FAL,FAR,HAL,HAR,THL,THR,SHL,SHR,FTL,FTR]=PART.map((_,i)=>i);
// where the joints are in the rest pose. Left is -x
export const JOINT=[[0,.95,0],[0,1.08,.004],[0,1.488,.012],[-.178,1.408,.016],[.178,1.408,.016],[-.196,1.128,.02],[.196,1.128,.02],[-.2,.868,.012],[.2,.868,.012],[-.088,.92,0],[.088,.92,0],[-.092,.492,-.002],[.092,.492,-.002],[-.095,.082,.012],[.095,.082,.012]];
export const PARENT=[-1,0,1,1,1,3,4,5,6,0,0,9,10,11,12];
const L1=.428,L2=.41;
// what a person can wear. A vertex with one of these bits is drawn only when the person has it
export const BIT={tee:1,sleeves:2,trousers:4,shorts:8,skirt:16,shortHair:32,fullHair:64,longHair:128,tail:256,cap:512,sunhat:1024,bareArm:2048,bareLeg:4096,collar:8192,fingers:16384};
const Z={skin:0,face:1,top:2,bottom:3,hair:4,shoe:5,hat:6,collar:7};

// ------------------------------------------------------------------ building the figure
class Mold{
  constructor(q){this.q=q;this.P=[];this.N=[];this.S=[];this.V=[];this.F=[];this.H=[];this.I=[];}
  // a grid of (n+1) x (m+1) points; f(i/n,j/m,out,kind) gives the position; kind 0 plain, 1 womanly, 2 stout
  grid(n,m,f,zone,bit,bones,side=0){const o=this.P.length/3,p=[0,0,0],p1=[0,0,0],p2=[0,0,0];
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){f(i/n,j/m,p,0);f(i/n,j/m,p1,1);f(i/n,j/m,p2,2);this.P.push(...p);this.F.push(p1[0]-p[0],p1[1]-p[1],p1[2]-p[2]);this.H.push(p2[0]-p[0],p2[1]-p[1],p2[2]-p[2]);const b=bones(p[0],p[1],p[2]);this.S.push(b[0],b[1],b[2],zone);this.V.push(bit);}
    const w=m+1,T=[];for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=o+i*w+j,b=a+1,c=a+w,d=c+1;T.push(a,b,c,b,d,c);}
    // side: 0 faces away from the middle, 1 towards it, 2 up, 3 down
    const P=this.P,k=P.length/3-o,mid=[0,0,0];for(let i=o;i<o+k;i++)for(let j=0;j<3;j++)mid[j]+=P[i*3+j]/k;let w0=0;for(let i=0;i<T.length;i+=3){const[A,B,C]=[T[i]*3,T[i+1]*3,T[i+2]*3],g=j=>P[B+j]-P[A+j],h=j=>P[C+j]-P[A+j],x=g(1)*h(2)-g(2)*h(1),y=g(2)*h(0)-g(0)*h(2),z=g(0)*h(1)-g(1)*h(0);w0+=side>1?y:x*(P[A]-mid[0])+y*(P[A+1]-mid[1])+z*(P[A+2]-mid[2]);}
    if(side===1||side===3)w0=-w0;for(let i=0;i<T.length;i+=3)w0<0?this.I.push(T[i],T[i+2],T[i+1]):this.I.push(T[i],T[i+1],T[i+2]);
    return this;}
  geo(){const g=new THREE.BufferGeometry(),n=this.P.length/3;g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));
    // drop slivers at the poles, then smooth normals, joined across seams
    const I=[],P=this.P,d=(a,b)=>abs(P[a*3]-P[b*3])+abs(P[a*3+1]-P[b*3+1])+abs(P[a*3+2]-P[b*3+2])<1e-6;for(let i=0;i<this.I.length;i+=3){const[a,b,c]=[this.I[i],this.I[i+1],this.I[i+2]];if(!d(a,b)&&!d(b,c)&&!d(a,c))I.push(a,b,c);}
    g.setIndex(I);g.computeVertexNormals();const N=g.attributes.normal.array,M=new Map();for(let i=0;i<n;i++){const k=this.S[i*4+3]+'|'+this.V[i]+'|'+[0,1,2].map(j=>Math.round(P[i*3+j]*5e3)).join();const s=M.get(k);if(s){s[0]+=N[i*3];s[1]+=N[i*3+1];s[2]+=N[i*3+2];s.push(i);}else M.set(k,[N[i*3],N[i*3+1],N[i*3+2],i]);}
    for(const s of M.values()){const l=hypot(s[0],s[1],s[2])||1;for(let i=3;i<s.length;i++){N[s[i]*3]=s[0]/l;N[s[i]*3+1]=s[1]/l;N[s[i]*3+2]=s[2]/l;}}
    g.setAttribute('aS',new THREE.Float32BufferAttribute(this.S,4));g.setAttribute('aV',new THREE.Float32BufferAttribute(this.V,1));g.setAttribute('aF',new THREE.Float32BufferAttribute(this.F,3));g.setAttribute('aH',new THREE.Float32BufferAttribute(this.H,3));return g;}
}
const cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
// smooth curve through rows of numbers; the first column is the running coordinate only for reading
const curve=R=>t=>{const n=R.length-1,x=cl(t)*n,i=min(n-1,floor(x)),u=x-i,g=k=>R[cl(k,0,n)];return R[0].map((_,c)=>cr(g(i-1)[c],g(i)[c],g(i+1)[c],g(i+2)[c],u));};
// rows [y,cx,cz,rx,rzFront,rzBack,squareness] -> tube round the y axis. j=0 is the front (-z)
const tube=(R,R1=R,R2=R)=>{const C=[curve(R),curve(R1),curve(R2)];return(u,v,o,k)=>{const[y,cx,cz,rx,rf,rb,q]=C[k](u),a=(v-.5)*2*PI,s=sin(a),c=cos(a),e=2/(q||2),X=sign(s)*abs(s)**e,Zz=sign(c)*abs(c)**e;o[0]=cx+X*rx;o[1]=y;o[2]=cz-Zz*(c>0?rf:rb);};};
const chain=(a,b,y,r)=>(yy)=>[a,b,ss(y+r,y-r,yy)];

// the head: an egg pushed and pulled into a face. Returns the surface point for a direction
const HC=[0,1.632,-.006];
function headAt(th,ph,o,grow=0){ // th 0 top .. PI under the chin; ph 0 front, +-PI back
  const st=sin(th),ct=cos(th),sp=sin(ph),cp=cos(ph),front=max(0,cp);let rx=.0745,ry=ct>0?.112:.119,rz=cp>0?.092:.102;const v=ct;
  const S=ct>0?st**.80:st**.93;let x=S*sp*rx,y=ct*ry,z=-S*cp*rz;
  const lo=ss(.1,-1,v);x*=1-.22*lo*lo-.08*ss(-.45,-.85,v);x*=1+.035*exp(-(((v-.3)/.35)**2)); // jaw, temples
  if(cp<0){z*=1-.42*ss(.0,-.9,v);x*=1-.12*ss(-.1,-.9,v);}else z*=1-.05*exp(-(((v-.2)/.3)**2));
  if(cp>0){const X=x/.0735,g=(a,b,c,d)=>exp(-(((x-a)/c)**2)-(((y-b)/d)**2));
    const face=ss(.15,.75,cp);z=mixf(z,max(z,-.0925+.028*X*X),face*.75);
    let k=0;k+=.0045*g(0,.044,.05,.012);k-=.0105*exp(-(((abs(x)-.0315)/.0165)**2)-(((y-.021)/.0135)**2));k+=.0035*exp(-(((abs(x)-.0315)/.0125)**2)-(((y-.019)/.0085)**2));
    const n=cl((.036-y)/.056);if(y>-.034&&y<.05){const w=mixf(.0075,.0125,n)+(n>.85?.002:0);k+=mixf(.004,.0235,n**1.15)*ss(-.031,-.0195,y)*ss(.05,.02,y)*exp(-((x/w)**2));}
    k+=.0045*exp(-(((abs(x)-.0125)/.006)**2)-(((y+.019)/.0075)**2));
    k+=.0052*exp(-(((abs(x)-.047)/.02)**2)-(((y+.012)/.02)**2));
    k+=.0055*g(0,-.049,.021,.0055)+.0058*g(0,-.0605,.018,.0058)-.0042*g(0,-.0548,.023,.0022)+.002*g(0,-.043,.03,.012)-.0022*g(0,-.0725,.02,.005);
    k+=.0085*g(0,-.094,.021,.014);z-=k*face;}
  const l=hypot(x/rx,y/ry,z/rz)||1;if(grow){x+=x/rx/l*grow;y+=y/ry/l*grow;z+=z/rz/l*grow;}
  o[0]=x+HC[0];o[1]=y+HC[1];o[2]=z+HC[2];return o;}
const front=t=>sign(t)*PI*(.42*abs(t)+.58*abs(t)**2.1),rowsOf=u=>PI*(u+.055*sin(u*2*PI)); // more lines where the face is
const headB=()=>[HEAD,HEAD,0];

export function buildFigure(q){ // q 1 near, 0 far
  const M=new Mold(q),n=(a,b)=>q?a:b;
  // --- head and neck
  M.grid(n(38,13),n(38,13),(u,v,o,k)=>{headAt(rowsOf(u),front(v*2-1),o);if(k===2){const j=ss(1.66,1.56,o[1]);o[0]*=1+.13*j;o[2]=HC[2]+(o[2]-HC[2])*(1+.05*j);}if(k===1){const j=ss(1.64,1.53,o[1]);o[0]*=1-.09*j;}},Z.face,0,headB);
  M.grid(n(6,3),n(16,8),tube([[1.415,0,.024,.075,.058,.05,2],[1.448,0,.022,.058,.052,.05,2],[1.485,0,.016,.0535,.052,.05,2],[1.53,0,.008,.0525,.05,.052,2],[1.575,0,.004,.054,.045,.056,2]],[[1.415,0,.024,.068,.05,.045,2],[1.448,0,.022,.05,.044,.044,2],[1.485,0,.016,.0455,.044,.044,2],[1.53,0,.008,.045,.043,.046,2],[1.575,0,.004,.047,.04,.05,2]],[[1.415,0,.024,.088,.07,.056,2],[1.448,0,.022,.072,.066,.058,2],[1.485,0,.016,.067,.066,.06,2],[1.53,0,.008,.065,.064,.06,2],[1.575,0,.004,.064,.055,.06,2]]),Z.skin,0,(x,y)=>[CHEST,HEAD,ss(1.44,1.54,y)]);
  for(const s of[-1,1])M.grid(n(7,3),n(10,5),(u,v,o)=>{const a=u*PI,b=v*2*PI,r=sin(a),rim=exp(-(((u-.62)/.2)**2));const y=cos(b)*r,z=sin(b)*r;o[0]=s*(.0725-.009*cos(a)+.002*rim+z*.005);o[1]=1.627+y*.028+z*.003;o[2]=.012+z*.0155-y*.005;if(cos(b)<0)o[2]-=.004*r;},Z.skin,0,headB);
  // --- hair, a shell over the head that dips under the skin where no hair grows
  const hairline=(th,ph,low,over)=>{const a=abs(ph),y=cos(th);const line=a<.75?mixf(over?.92:.70,over?.40:.52,(a/.75)**(over?.8:2)):a<1.35?mixf(over?.40:.52,over?low:low+.3,(a-.75)/.6):a<1.85?mixf(low+.3,over?low:.12,ss(1.35,1.6,a)):low;return ss(line-.05,line+.10,y);};
  const shell=(bit,th0,low,over,part)=>M.grid(n(17,9),n(28,12),(u,v,o,k)=>{const th=mixf(.0,2.35,u),ph=front(v*2-1),h=hairline(th,ph,low,over),lock=sin(ph*7+th*3)*.0014+sin(ph*13+cos(th*5)*2)*.0008;let t=mixf(-.009,th0+lock*(q?1:0)+(part?part(th,ph):0),h);headAt(th,ph,o,t);if(k===2)o[0]*=1+.05*ss(1.64,1.58,o[1]);},Z.hair,bit,headB);
  shell(BIT.shortHair,.009,-.62,0,(th,ph)=>.010*ss(1.25,.35,th)*(.6+.4*cos(ph-.5)));
  shell(BIT.fullHair,.016,-.7,0,(th,ph)=>.012*ss(1.3,.4,th)*(1+.25*sin(ph*4)));
  shell(BIT.longHair,.015,-.9,1,(th,ph)=>.006*ss(1.2,.4,th)+.008*ss(.9,1.5,th)*ss(.9,1.5,abs(ph)));
  shell(BIT.tail,.006,-.72,0,(th,ph)=>.004*ss(1.2,.4,th));
  // long hair hangs behind the ears to the shoulders
  M.grid(n(11,4),n(20,8),(u,v,o)=>{const a=(v*2-1)*1.95,y=mixf(1.66,1.395,u),w=mixf(.086,.106,ss(0,.6,u))-.02*ss(.75,1,u),d=mixf(.108,.082,ss(0,.55,u))+.03*ss(.6,1,u),k=(1+.03*sin(a*11+u*2)*u);o[0]=sin(a)*w*k;o[1]=y-.012*cos(a*5)*u;o[2]=.01+cos(a)*d*k;},Z.hair,BIT.longHair,(x,y)=>[CHEST,HEAD,ss(1.40,1.56,y)]);
  M.grid(n(11,4),n(20,8),(u,v,o)=>{const a=(v*2-1)*1.95,y=mixf(1.66,1.395,u),w=mixf(.08,.1,ss(0,.6,u))-.02*ss(.75,1,u),d=mixf(.09,.066,ss(0,.55,u))+.03*ss(.6,1,u);o[0]=sin(a)*w;o[1]=y-.012*cos(a*5)*u;o[2]=.01+cos(a)*d;},Z.hair,BIT.longHair,(x,y)=>[CHEST,HEAD,ss(1.40,1.56,y)],1);
  M.grid(n(12,5),n(10,5),(u,v,o)=>{const a=v*2*PI,r=(.012+.024*sin(min(1,u*1.25)*PI*.85+.1))*(u>.96?.2:1)*(1+.1*sin(a*3+u*9)),y=1.70-.21*u+.03*sin(u*PI),z=.095+.055*sin(u*PI*.75);o[0]=sin(a)*r;o[1]=y+cos(a)*r*.45;o[2]=z+cos(a)*r;},Z.hair,BIT.tail,headB);
  // --- hats
  M.grid(n(7,4),n(22,10),(u,v,o)=>{const ph=(v*2-1)*PI,th=u*mixf(1.55,1.17,.5+.5*cos(ph));headAt(th,ph,o,.034);o[1]+=.004;},Z.hat,BIT.cap,headB);
  M.grid(n(5,2),n(14,6),(u,v,o)=>{const a=(v*2-1)*1.2,r=u*.105;o[0]=sin(a)*(.096+r*.10);o[1]=1.698-.020*u*u-.024*(sin(a)**2);o[2]=-.006-cos(a)*(.090+r);},Z.hat,BIT.cap,headB,2);
  M.grid(n(5,2),n(14,6),(u,v,o)=>{const a=(v*2-1)*1.2,r=u*.105;o[0]=sin(a)*(.096+r*.10);o[1]=1.694-.020*u*u-.024*(sin(a)**2);o[2]=-.006-cos(a)*(.090+r);},Z.hat,BIT.cap,headB,3);
  M.grid(n(10,6),n(20,10),(u,v,o)=>{const ph=(v*2-1)*PI,R=u<.5?u*2:1,b=u>.5?(u-.5)*2:0,r=u<.38?mixf(.0,.088,(u/.38)**.6):u<.5?.093:.095+b*.105;o[0]=sin(ph)*r*.93;o[2]=-.004-cos(ph)*r*1.12;o[1]=u<.38?1.792-.016*(R/.76)**3-.012*exp(-((o[0]/.03)**2)):u<.5?mixf(1.774,1.70,(u-.38)/.12):1.70-.014*b+.012*b*b+.012*b*sin(ph)**2;},Z.hat,BIT.sunhat,headB);
  M.grid(n(3,1),n(20,10),(u,v,o)=>{const ph=(v*2-1)*PI,r=.08+u*.12;o[0]=sin(ph)*r*.93;o[2]=-.004-cos(ph)*r*1.12;o[1]=1.697-.014*u+.012*u*u+.012*u*sin(ph)**2;},Z.hat,BIT.sunhat,headB,3);
  // --- torso: shirt over trousers
  const torso=(x,y)=>y>1.30?[CHEST,x<0?UAL:UAR,.45*ss(.10,.185,abs(x))*ss(1.30,1.40,y)]:[HIPS,CHEST,ss(.98,1.16,y)];
  const T0=[[.862,0,.004,.187,.108,.128,2.5],[.93,0,.002,.182,.106,.124,2.5],[1.0,0,0,.167,.103,.108,2.5],[1.08,0,0,.158,.103,.095,2.5],[1.17,0,0,.164,.109,.1,2.5],[1.26,0,.003,.173,.115,.11,2.5],[1.34,0,.008,.178,.110,.113,2.5],[1.39,0,.014,.180,.092,.1,2.3],[1.424,0,.02,.152,.074,.082,2.1],[1.452,0,.022,.105,.063,.066,2],[1.474,0,.021,.069,.058,.057,2]],
    T1=[[.862,0,.004,.190,.106,.135,2.4],[.93,0,.002,.180,.1,.125,2.4],[1.0,0,0,.156,.093,.098,2.3],[1.08,0,0,.137,.091,.084,2.3],[1.17,0,0,.144,.105,.087,2.3],[1.26,0,.003,.151,.130,.094,2.3],[1.34,0,.008,.156,.112,.098,2.3],[1.39,0,.014,.153,.084,.09,2.3],[1.424,0,.02,.131,.066,.074,2.1],[1.452,0,.022,.093,.056,.059,2],[1.474,0,.021,.062,.051,.052,2]],
    T2=[[.862,0,.004,.206,.14,.15,2.4],[.93,0,.002,.208,.172,.145,2.3],[1.0,0,0,.205,.192,.128,2.2],[1.08,0,0,.2,.192,.12,2.2],[1.17,0,0,.198,.172,.123,2.3],[1.26,0,.003,.196,.146,.128,2.4],[1.34,0,.008,.193,.128,.128,2.4],[1.39,0,.014,.182,.106,.112,2.3],[1.424,0,.02,.155,.086,.094,2.1],[1.452,0,.022,.116,.076,.078,2],[1.474,0,.021,.082,.071,.066,2]];
  M.grid(n(22,10),n(28,14),tube(T0,T1,T2),Z.top,0,torso);
  M.grid(1,n(28,14),(u,v,o,k)=>{tube(T0,T1,T2)(0,v,o,k);o[0]*=1-.1*u;o[2]*=1-.1*u;o[1]+=.03*u;},Z.top,0,torso,1); // hem turned in
  const sh=(R,d)=>R.map(r=>[r[0],r[1],r[2],r[3]-d,r[4]-d,r[5]-d,r[6]]);
  M.grid(n(5,3),n(28,12),tube([[.80,0,.004,.12,.075,.095,2.2],...sh(T0.slice(0,4),.007)],[[.80,0,.004,.12,.075,.1,2.2],...sh(T1.slice(0,4),.007)],[[.80,0,.004,.14,.1,.12,2.2],...sh(T2.slice(0,4),.007)]),Z.bottom,0,()=>[HIPS,HIPS,0]);
  if(q)M.grid(3,24,(u,v,o,k)=>{const a=(v*2-1)*PI*.93,s=[1,.9,1.2][k],r=.0605*s+.012*sin(u*PI*.8)+u*.005;o[0]=sin(a)*r*1.04;o[1]=1.499-.036*u-.022*cos(a)-(u>.9?.004:0);o[2]=.017-cos(a)*(r-.004);},Z.collar,BIT.collar,(x,y)=>[CHEST,HEAD,.25]);
  for(const s of[-1,1]){const L=s<0,UA=L?UAL:UAR,FA=L?FAL:FAR,HA=L?HAL:HAR,TH=L?THL:THR,SH=L?SHL:SHR,FT=L?FTL:FTR;
    // --- arms
    const arm=(x,y)=>y>1.26?[UA,CHEST,.5*ss(1.33,1.42,y)*ss(.225,.14,abs(x))]:y>.99?[UA,FA,ss(1.128+.05,1.128-.05,y)]:[FA,HA,ss(.868+.03,.868-.02,y)];
    const A=(d,f=1)=>[[1.428+d*.3,s*.140,.018,.0002,.0002,.0002,2],[1.422+d*.3,s*.147,.017,.024+d*.4,.027+d*.4,.027+d*.4,2],[1.405+d*.2,s*.158,.016,.036*f+d*.6,.042*f+d*.7,.041*f+d*.7,2],[1.375,s*.170,.016,.042*f+d*.9,.049*f+d,.049*f+d,2],[1.315,s*.181,.016,.043*f+d*.9,.052*f+d,.05*f+d,2],[1.26,s*.192,.017,.041*f+d,.046*f+d,.046*f+d,2],[1.18,s*.194,.019,.037*f+d,.04*f+d,.041*f+d,2],[1.128,s*.196,.021,.035*f+d,.037*f+d,.040*f+d,2],[1.07,s*.197,.018,.037*f+d,.040*f+d,.038*f+d,2],[.99,s*.199,.015,.031*f+d,.035*f+d,.033*f+d,2],[.90,s*.2,.012,.0225*f+d,.029*f+d,.027*f+d,2],[.862,s*.2,.011,.0205*f+d,.028*f+d,.026*f+d,2]];
    M.grid(n(18,7),n(14,7),tube(A(0),A(-.003,.86),A(.004,1.14)),Z.skin,BIT.bareArm,arm);
    M.grid(n(20,8),n(18,8),tube(A(.0095),A(.0065,.86),A(.015,1.14)),Z.top,BIT.sleeves,arm);
    const tee=(d,f)=>[...A(d,f).slice(0,6),[1.215,s*.1935,.018,.043*f+d,.048*f+d,.048*f+d,2]];
    M.grid(n(9,4),n(18,8),tube(tee(.011,1),tee(.008,.86),tee(.016,1.14)),Z.top,BIT.tee,arm);
    M.grid(1,n(18,8),(u,v,o,k)=>{tube(tee(.011,1),tee(.008,.86),tee(.016,1.14))(1,v,o,k);o[0]=s*.1935+(o[0]-s*.1935)*(1-.14*u);o[2]=.018+(o[2]-.018)*(1-.14*u);o[1]+=.02*u;},Z.top,BIT.tee,arm,1);
    // --- hand: thumb to the front, palm towards the leg, fingers a little curled
    const hb=(x,y)=>[FA,HA,ss(.868+.03,.868-.02,y)],hs=[1,.88,1.06],hand=R=>{const t=tube(R);return(u,v,o,k)=>{t(u,v,o,0);const f=hs[k];o[0]=s*.2+(o[0]-s*.2)*f;o[2]=.01+(o[2]-.01)*f;};};
    M.grid(n(6,3),n(14,6),hand([[.885,s*.2,.012,.0205,.028,.026,2],[.862,s*.2,.012,.0195,.027,.026,2.1],[.835,s*.199,.008,.0175,.034,.031,2.4],[.80,s*.197,.004,.0165,.041,.036,2.6],[.77,s*.195,.004,.015,.040,.037,2.6],[.752,s*.194,.004,.012,.036,.033,2.4],[.747,s*.193,.004,.004,.02,.018,2]]),Z.skin,0,hb);
    if(q){for(let i=0;i<4;i++){const z=-.0265+i*.0195,l=[.072,.082,.077,.06][i],r=[.0085,.0088,.0085,.0075][i],w=.194,R=[];for(let k=0;k<=5;k++){const t=k/5,a=t*(.55+i*.09);R.push([.762-l*sin(a)/max(.01,.55+i*.09)*1.0,s*(w-l*(1-cos(a))*.9),z*(1-.12*t)+.003,r*(1-.22*t)*(k===5?.35:1),r*(1-.22*t)*(k===5?.35:1),r*(1-.22*t)*(k===5?.35:1),2]);}M.grid(6,7,hand(R),Z.skin,0,hb);}
      const R=[[.838,s*.194,-.018,.011,.013,.014,2],[.815,s*.189,-.034,.0115,.0115,.012,2],[.79,s*.184,-.045,.010,.0095,.010,2],[.768,s*.180,-.049,.0085,.0085,.0085,2],[.757,s*.178,-.049,.003,.003,.003,2]];M.grid(6,8,hand(R),Z.skin,0,hb);}
    else M.grid(2,5,hand([[.765,s*.194,.003,.011,.034,.032,2.4],[.72,s*.187,.003,.0095,.031,.029,2.4],[.688,s*.176,.003,.004,.02,.02,2]]),Z.skin,0,hb);
    // --- legs
    const leg=(x,y)=>y>.70?[TH,HIPS,.5*ss(.80,.95,y)]:y>.28?[TH,SH,ss(.492+.055,.492-.055,y)]:[SH,FT,ss(.125,.075,y)];
    const G=(d,f=1)=>[[.955,s*.082,.006,.066*f+d,.078*f+d,.088*f+d,2.1],[.88,s*.0865,.005,.081*f+d,.085*f+d,.094*f+d,2.1],[.80,s*.0885,.002,.079*f+d,.083*f+d,.086*f+d,2],[.68,s*.0905,-.002,.069*f+d,.075*f+d,.072*f+d,2],[.57,s*.0915,-.003,.056*f+d,.061*f+d,.058*f+d,2],[.492,s*.092,-.004,.051*f+d,.054*f+d,.053*f+d,2],[.40,s*.093,.004,.05*f+d,.048*f+d,.062*f+d,2],[.32,s*.094,.008,.0475*f+d,.044*f+d,.061*f+d,2],[.20,s*.0945,.011,.036*f+d,.035*f+d,.043*f+d,2],[.115,s*.095,.012,.031*f+d,.032*f+d,.037*f+d,2],[.06,s*.095,.012,.031*f+d,.034*f+d,.036*f+d,2]];
    M.grid(n(20,8),n(16,7),tube(G(0),G(0,.97),G(.004,1.12)),Z.skin,BIT.bareLeg,leg);
    const pant=(a,f=1)=>G(.009,f).map((r,i)=>i<5?r:[i===10?.052:r[0],r[1],r[2]+.002,max(r[3],a-.004),max(r[4],a-.004),max(r[5],a+.008),2.15]);
    M.grid(n(22,9),n(20,8),tube(pant(.062),pant(.050,.99),pant(.074,1.14)),Z.bottom,BIT.trousers,leg);
    const sho=(d,f=1)=>[...G(d,f).slice(0,4),[.60,s*.093,-.002,.078*f,.083*f,.082*f,2.1],[.535,s*.094,-.002,.079*f,.084*f,.083*f,2.1]];
    M.grid(n(12,5),n(20,8),tube(sho(.011),sho(.008,.96),sho(.013,1.14)),Z.bottom,BIT.shorts,leg);
    M.grid(1,n(20,8),(u,v,o,k)=>{tube(sho(.011),sho(.008,.96),sho(.013,1.14))(1,v,o,k);o[0]=s*.094+(o[0]-s*.094)*(1-.12*u);o[2]*=1-.12*u;o[1]+=.04*u;},Z.bottom,BIT.shorts,leg,1);
    // --- shoe
    const F=curve([[.074,.004,.004,.012,.05],[.066,.026,.0,.03,.082],[.04,.034,0,.038,.105],[.005,.036,0,.038,.112],[-.035,.038,0,.040,.095],[-.08,.043,0,.044,.071],[-.12,.0455,0,.047,.057],[-.155,.041,0,.043,.049],[-.18,.028,.002,.030,.038],[-.19,.006,.008,.012,.022]]);
    M.grid(n(15,8),n(14,8),(u,v,o,k)=>{const[z,wl,yb,wr,h]=F(u),a=v*2*PI,x=sin(a),y=cos(a),f=[1,.88,1.04][k],in_=x*s<0?.92:1.04;o[0]=s*(.097+.006*u)+sign(x)*abs(x)**.75*(x*s<0?wl:wr)*in_*f;o[1]=yb+(h-yb)*(y>0?.42+.58*y**.8:.42*(1-abs(y)**.45));o[2]=.012+z*(k===1?.94:1);},Z.shoe,0,(x,y)=>[SH,FT,ss(.125,.075,y)]);
  }
  // --- skirt: each side follows its own leg, the middle stays between them
  const S0=[[1.035,0,0,.150,.099,.097,2.3],[.95,0,.002,.172,.106,.122,2.3],[.85,0,.003,.187,.128,.142,2.2],[.72,0,.002,.200,.150,.155,2.1],[.60,0,.0,.215,.168,.166,2],[.50,0,-.002,.232,.182,.178,2]],S1=S0.map((r,i)=>[r[0],0,r[2],r[3]*(i<1?.92:1.0),r[4]*(i<1?.92:1),r[5],r[6]]),S2=S0.map(r=>[r[0],0,r[2],r[3]*1.16,r[4]*1.4,r[5]*1.14,r[6]]),flare=f=>(u,v,o,k)=>{f(u,v,o,k);const w=1+.05*u*sin(v*2*PI*11);o[0]*=w;o[2]*=w;};
  const sk=(x,y)=>[HIPS,x<0?THL:THR,ss(.97,.72,y)*mixf(.45,.88,ss(.02,.14,abs(x)))];
  M.grid(n(14,5),n(44,16),flare(tube(S0,S1,S2)),Z.bottom,BIT.skirt,sk);M.grid(n(3,1),n(44,16),(u,v,o,k)=>{flare(tube(S0,S1,S2))(1-u*.4,v,o,k);o[0]*=.975;o[2]*=.975;},Z.bottom,BIT.skirt,sk,1);
  return M.geo();
}
// Parts from a modelling program: {name: BufferGeometry}, origin at the joint, optional vertex colour .r = zone/8 and attribute `bit`.
// Near a joint the vertices are shared with the parent part, so that the seam bends.
export function partsToBody(parts){const P=[],N=[],S=[],V=[],I=[];for(const name in parts){const b=PART.indexOf(name);if(b<0)continue;const g=parts[name],o=P.length/3,p=g.attributes.position,nn=g.attributes.normal,c=g.attributes.color,v=g.attributes.bit,J=JOINT[b],pa=PARENT[b];
    for(let i=0;i<p.count;i++){const y=p.getY(i);P.push(p.getX(i)+J[0],y+J[1],p.getZ(i)+J[2]);N.push(nn.getX(i),nn.getY(i),nn.getZ(i));const up=b===HEAD||b===CHEST?ss(-.04,.05,y):ss(.05,-.05,y);S.push(pa<0?b:pa,b,pa<0?0:up,c?Math.round(c.getX(i)*8):b===HEAD?1:b<HEAD?2:0);V.push(v?v.getX(i):0);}
    if(g.index)for(const i of g.index.array)I.push(o+i);else for(let i=0;i<p.count;i++)I.push(o+i);}
  const g=new THREE.BufferGeometry(),z=new Float32Array(P.length);g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aS',new THREE.Float32BufferAttribute(S,4));g.setAttribute('aV',new THREE.Float32BufferAttribute(V,1));g.setAttribute('aF',new THREE.BufferAttribute(z,3));g.setAttribute('aH',new THREE.BufferAttribute(z,3));g.setIndex(I);return g;}

// ------------------------------------------------------------------ looks
const SKIN=['#f0c8ae','#e8b596','#d9a07e','#c68a64','#a86f4b','#87543a','#643c2a','#4a2c20'],HAIR=['#17120f','#2a1c14','#3f2a1c','#5a3a22','#7a4f2c','#a87c46','#c9a56a','#7d2f1a','#8c8884','#c9c6c0'],TOP=['#e9e6de','#2d3a52','#7b2e2c','#4a6a55','#c9b48a','#5f7fa3','#22252a','#a8432f','#d9a441','#8a8f94','#6b5877','#b9d0d8','#d98e86','#3d5b3a'],BOT=['#2b3a55','#3a4a68','#1f2530','#6b6250','#a3916d','#4a4a48','#2a2a2c','#54627a'],SKI=['#8c3a3a','#2f4460','#5b6d4e','#b9a27a','#26262a','#a9607a','#3f6f7c'],SHOE=['#2a1d14','#1a1a1c','#e6e3dc','#5a3b22','#7d7f82','#8c2f2a'],HATC=['#24314a','#7b2a26','#2f4a34','#d9cba6','#26262a','#c9b083'];
const EYE=['#3a2414','#4a321c','#55708c','#5f7a5a','#6b5b3a'];
export function randomLook(r=Math.random,sex){const pick=a=>a[floor(r()*a.length)],f=sex??(r()<.5?1:0),old=r()<.2,dark=r(),sk=SKIN[min(7,floor(dark*dark*8.2))],di=SKIN.indexOf(sk);let bits=BIT.fingers;const L={f,skin:sk,old};
  L.hair=old?pick(HAIR.slice(8)):di>3?pick(HAIR.slice(0,3)):pick(HAIR.slice(0,8));L.eye=di>3?EYE[floor(r()*2)]:pick(EYE);
  bits|=f?pick([BIT.longHair,BIT.longHair,BIT.tail,BIT.tail,BIT.fullHair]):r()<.13?0:pick([BIT.shortHair,BIT.shortHair,BIT.fullHair]);
  const skirt=f&&r()<.42,shorts=!skirt&&r()<(f?.25:.2),dress=skirt&&r()<.5;bits|=skirt?BIT.skirt|BIT.bareLeg:shorts?BIT.shorts|BIT.bareLeg:BIT.trousers;
  bits|=r()<(old?.4:.68)?BIT.tee|BIT.bareArm:BIT.sleeves;if(!dress&&r()<(f?.25:.5))bits|=BIT.collar;if(r()<(f?.14:.24))bits|=f||r()<.3?BIT.sunhat:BIT.cap;
  L.top=pick(TOP);L.bottom=dress?L.top:skirt?pick(SKI):pick(BOT);L.pattern=dress?pick([0,4,4]):pick([0,0,0,0,1,2,2,3]);L.denim=!skirt&&(L.bottom===BOT[0]||L.bottom===BOT[1]||L.bottom===BOT[7])?1:0;L.shoe=pick(SHOE);L.hat=pick(HATC);L.beard=!f&&r()<.28?1:0;
  L.tall=(f?.935:1.01)+(r()+r()-1)*.055;L.heavy=max(0,(r()+r()*.7-.65)*.95);L.bits=bits;L.voice=(f?196:112)*(.9+r()*.25);return L;}
// Fill in what a caller left out: {sex:'man'|'woman',skin,hair,top,bottom,shoe,hat colours,tall,heavy,bits}
export function lookOf(o={},r){const L=randomLook(r,o.sex==='woman'?1:o.sex==='man'?0:o.f);for(const k in L)if(o[k]!=null)L[k]=o[k];if(o.bottom!=null||o.bits!=null)L.denim=!(L.bits&BIT.skirt)&&[BOT[0],BOT[1],BOT[7]].includes(L.bottom)?1:0;return L;}

// ------------------------------------------------------------------ drawing: one mesh for everybody near, one for everybody far, one for shadows
const TW=NB*3+6,PEOPLE=64;
const VP=`attribute vec4 aS;attribute float aV;attribute vec3 aF;attribute vec3 aH;attribute float aId;uniform highp sampler2D tP;
flat varying vec4 pSkin;flat varying vec4 pTop;flat varying vec4 pBot;flat varying vec4 pHair;flat varying vec4 pShoe;flat varying vec4 pHat;varying vec3 vR;varying vec3 vRN;flat varying float vZ;
vec4 pt(float x){return texelFetch(tP,ivec2(int(x),int(aId+.5)),0);}
vec3 bone(float b,vec3 p,float w){b*=3.;vec4 q=vec4(p,w);return vec3(dot(pt(b),q),dot(pt(b+1.),q),dot(pt(b+2.),q));}
`;
const POSE=(a,n)=>`{vec4 h_=pt(${NB*3+3}.),e_=pt(${NB*3+4}.),m_=pt(${NB*3+5}.);int need=int(aV+.5);
vec3 q_=position+aF*h_.w+aH*e_.w;if(need==0&&aS.w>1.5&&aS.w<2.5&&(int(m_.w+.5)&16)!=0)q_.xz*=1.-.2*smoothstep(1.045,.94,position.y); // tucked into the skirt

${a}=bone(aS.x,q_,1.)*(1.-aS.z)+bone(aS.y,q_,1.)*aS.z;${n}
if(need!=0&&(int(m_.w+.5)&need)==0)${a}=vec3(0.,-500.,0.);}`;
const VERT=POSE('transformed',`vec3 n_=bone(aS.x,normal,0.)*(1.-aS.z)+bone(aS.y,normal,0.)*aS.z;vNormal=normalize(normalMatrix*n_);vR=position;vRN=normal;vZ=aS.w;pSkin=pt(${NB*3}.);pTop=pt(${NB*3+1}.);pBot=pt(${NB*3+2}.);pHair=h_;pShoe=e_;pHat=m_;`)+'\n';
const FP=`flat varying vec4 pSkin;flat varying vec4 pTop;flat varying vec4 pBot;flat varying vec4 pHair;flat varying vec4 pShoe;flat varying vec4 pHat;varying vec3 vR;varying vec3 vRN;flat varying float vZ;
float bx(float a,float b,float x){return smoothstep(a,b,x);}
vec3 upk(float f){vec3 c=vec3(mod(f,16.),mod(floor(f/16.),16.),floor(f/256.))/15.;return c*c;}
`;
const NRM=`{ float zn=floor(vZ+.5),r1=.8,bump=0.,ao=1.;vec3 c,p=vR;float dist=length(vViewPosition),fine=smoothstep(9.,2.,dist),side=abs(p.x);
 if(zn<1.5){ // skin
  c=pSkin.rgb;float n=vn(p.xy*90.+p.z*70.)*.5+vn(p.xy*31.+p.zx*27.)*.5;c*=.94+.12*n;r1=.52;bump=vn(vec2(p.x*900.+p.z*700.,p.y*900.))*.00012*fine;
  if(zn>.5){ float x=side,y=p.y-1.632,ft=smoothstep(-.02,-.05,p.z);vec3 red=c*vec3(1.05,.70,.66);
   c=mix(c,red,.42*exp(-pow((x-.045)/.018,2.)-pow((y+.018)/.018,2.))*ft);c=mix(c,red,.35*exp(-pow(x/.013,2.)-pow((y+.018)/.012,2.))*ft);
   if(p.z<-.03){
    // eyes: an almond with white, iris, pupil and lashes
    float ex=x-.0315,ey=y-.0195-ex*.06,w=.0152,op=.0062*(1.-pSkin.w),up=op*(1.-pow(abs(ex+.001)/w,2.)),lo=-op*.62*(1.-pow(abs(ex)/w,2.));float px=fwidth(p.y)+.0002;
    float shade=exp(-pow(ex/.02,2.)-pow((ey-.004)/.011,2.));c=mix(c,c*vec3(.72,.62,.6),.45*shade);
    float in_=smoothstep(-px,px,min(up-ey,ey-lo))*step(abs(ex),w)*ft;
    float ix=p.x-sign(p.x)*.0315;float ir=length(vec2(ix,ey-.0004));vec3 ec=mix(vec3(.72,.69,.66),upk(floor(pTop.w/8.)),smoothstep(.0062,.0054,ir));ec*=.55+.45*smoothstep(up+.0004,up-.0035,ey);ec=mix(ec,vec3(.012),smoothstep(.0028,.0022,ir));ec*=mix(1.,.45,smoothstep(.0050,.0060,ir)*smoothstep(.0068,.0060,ir));
    c=mix(c,ec,in_);r1=mix(r1,.10,in_);
    float lash=smoothstep(.0013+px,.0003,abs(ey-up-.0003))*step(abs(ex),w+.001)*ft;c=mix(c,vec3(.03,.02,.018),lash*.88);float cr_=smoothstep(.0012+px,.0,abs(ey-up*1.05-.0045))*step(abs(ex),w)*ft;c*=1.-.25*cr_*(1.-in_);
    // brows
    float by=y-.0405+ex*ex*9.-ex*.10,bw=mix(.0048,.0022,smoothstep(-.012,.022,ex))*mix(1.,.62,pHair.w);float br=smoothstep(bw+.001,bw-.0016,abs(by))*smoothstep(-.0215,-.0165,ex)*smoothstep(.026,.018,ex);c=mix(c,pHair.rgb*.55,br*(.6+.3*vn(vec2(p.x*1500.,p.y*420.)))*.9*ft);
    // lips and nostrils
    float ly=y+.0552,m=.0245-ly*ly*30.,lw=smoothstep(m,m-.006,x),ul=.0072*(1.-pow(x/.025,2.))-.0018*exp(-pow(x/.004,2.)),ll=-.0092*(1.-pow(x/.0235,2.));float lip=lw*smoothstep(ul+.001,ul-.001,ly)*smoothstep(ll-.0015,ll+.0015,ly)*ft;
    c=mix(c,mix(c*vec3(.86,.55,.54),vec3(.46,.12,.11),.22*pHair.w),lip*.8);r1=mix(r1,.36,lip);c*=1.-.62*smoothstep(.0011+px,.0002,abs(ly-.0004-x*x*2.))*step(x,.0245)*ft;
    float no=exp(-pow((x-.0072)/.0038,2.)-pow((y+.0275)/.0024,2.));c*=1.-.62*no*ft;
    // stubble or beard
    if(pBot.w>7.5){float bd=smoothstep(-.028,-.052,y+x*.05-smoothstep(.045,.066,x)*.085)*(1.-lip)*smoothstep(.018,-.02,p.z);bd*=1.-.6*exp(-pow(x/.016,2.)-pow((y+.071)/.005,2.));c=mix(c,pHair.rgb*(.55+.7*vn(p.xy*vec2(900.,350.))),bd*.88);r1=mix(r1,.8,bd);}
   }
   ao*=mix(.55,1.,smoothstep(1.505,1.56,p.y+max(0.,-p.z)*.25));
  }else{ao*=mix(1.,.62,smoothstep(1.50,1.545,p.y)*step(1.4,p.y)*step(p.y,1.58)*step(side,.062));if(p.y>1.59)c*=vec3(1.03,.86,.82);if(p.y<.80&&p.y>.6&&side>.15)c*=mix(vec3(1.),vec3(1.03,.88,.85),.6);}
 }else if(zn<3.5||zn>6.5){ // cloth
  bool top=zn<2.5||zn>6.5;c=top?pTop.rgb:pBot.rgb;float pat=top?mod(pTop.w,8.):0.,an=atan(p.x,-p.z);
  vec2 u=side>.15&&top&&p.y<1.40?vec2(atan(p.x-sign(p.x)*.196,-p.z)*.05,p.y):vec2(abs(vRN.x)>.78?p.z+.31:p.x,p.y);
  if(pat>.5&&pat<1.5)c=mix(c,vec3(.86,.85,.82),step(.5,fract(u.y*22.))*.9);
  else if(pat>1.5&&pat<2.5){vec2 g=abs(fract(u*15.)-.5);float a=smoothstep(.26,.24,g.x),b=smoothstep(.26,.24,g.y);c=mix(c,c*.28,(a+b)*.42);c=mix(c,vec3(.85,.82,.74),(smoothstep(.47,.48,g.x)+smoothstep(.47,.48,g.y))*.5);}
  else if(pat>2.5&&pat<3.5)c=mix(c,vec3(.82,.8,.76),smoothstep(1.27,1.275,p.y)*smoothstep(1.33,1.325,p.y));
  else if(pat>3.5){vec2 g=fract(u*24.+vec2(step(.5,fract(u.y*12.))*.5,0.))-.5;c=mix(c,vec3(.88,.85,.8),smoothstep(.24,.2,length(g)));}
  if(!top&&mod(pBot.w,8.)>3.5&&pat<.5&&mod(pBot.w,2.)<.5){vec2 g=fract(u*24.+vec2(step(.5,fract(u.y*12.))*.5,0.))-.5;c=mix(c,vec3(.88,.85,.8),smoothstep(.24,.2,length(g)));}
  float w=sin((u.x+u.y*.5)*3300.)*sin((u.y-u.x*.4)*3300.);
  if(!top&&mod(pBot.w,2.)>.5){c*=.86+.2*vn(u*vec2(700.,160.));c=mix(c,vec3(.42,.5,.6),.30*exp(-pow((p.y-.62)/.13,2.))*smoothstep(.0,-.05,p.z));float sm=smoothstep(.003,.0015,abs(abs(p.x)-.158));c*=1.-.2*sm;}
  // folds: fine ones round elbows, knees and waist, long soft ones elsewhere
  float kn=exp(-pow((p.y-.5)/.09,2.))+exp(-pow((p.y-.85)/.07,2.))+exp(-pow((p.y-.12)/.06,2.)),wa=exp(-pow((p.y-.95)/.06,2.))*.6+exp(-pow((p.y-1.13)/.06,2.))*step(.15,side)+.8*exp(-pow((p.y-1.32)/.07,2.))*smoothstep(.09,.16,side);float k=top?wa:kn;
  float f1=vn(vec2(an*2.2+p.y*3.,p.y*17.+side*20.)),f2=vn(vec2(an*5.+p.y*7.,p.y*46.+an*3.));bump=(f1*.0085+f2*.0026)*(.28+.9*k)+vn(vec2(an*4.,p.y*4.))*.004+w*.00006*fine;
  c*=.86+.22*mix(f1,.5,.4)+.04*w*fine;r1=.86;
  if(top){ao*=mix(1.,.6,exp(-pow((side-.158)/.022,2.))*smoothstep(1.36,1.25,p.y)*smoothstep(1.05,1.2,p.y));if(zn<2.5){float hem=smoothstep(.0022,.001,abs(p.y-.88));c*=1.-.22*hem;if(mod(pHat.w,16384.)>8191.5&&p.z<0.){float pl=smoothstep(.0135,.0125,side);c*=1.-.18*smoothstep(.0015,.0005,abs(side-.013));float bt=length(vec2(p.x,fract((p.y-.9)/.085)*.085-.04));c=mix(c,vec3(.8,.78,.72),smoothstep(.0052,.0044,bt)*pl);}}}
  else{ao*=mix(1.,.55,smoothstep(.055,.0,side)*smoothstep(.62,.8,p.y));}
 }else if(zn<4.5){ // hair: streaks along the strands
  float a=atan(p.x,-p.z),s1=vn(vec2(a*26.+p.y*9.,p.y*7.)),s2=vn(vec2(a*80.+p.y*6.,p.y*14.));c=pHair.rgb*(.58+.6*s1+.4*s2);bump=s1*.0016+s2*.0006*fine;r1=.5;ao*=mix(.6,1.,smoothstep(1.45,1.68,p.y));
 }else if(zn<5.5){ // shoes with a sole
  c=pShoe.rgb*(.9+.2*vn(p.xz*160.));float so=smoothstep(.0235,.0215,p.y);bool sport=pShoe.r>.55||pShoe.r-pShoe.b>.35;c=mix(c,sport?vec3(.75,.74,.7):vec3(.05,.045,.04),so);r1=mix(sport?.7:.38,.85,so);if(sport&&p.y>.05&&side<.12&&side>.075&&p.z<-.02&&p.z>-.1)c=mix(c,vec3(.8),step(.55,fract(p.z*75.))*.6);bump=smoothstep(.002,.0,abs(p.y-.0235))*-.0015;ao*=mix(.6,1.,smoothstep(.0,.05,p.y));
 }else{c=pHat.rgb;bool straw=pHat.r>.6;float w=straw?sin(atan(p.x,p.z)*150.)*sin(length(p.xz)*900.+p.y*900.):0.;c*=.92+.12*vn(p.xz*60.)+w*.09*fine;bump=w*.0003;if(!gl_FrontFacing||vRN.y<-.4)ao*=.5;if(mod(floor(pHat.w/1024.),2.)>.5&&p.y>1.703&&p.y<1.728)c=vec3(.09,.07,.06);r1=.85;}
 diffuseColor.rgb=c;gRough=r1;gAO*=ao;
 vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float bxx=dFdx(bump),byy=dFdy(bump);vec3 R1=cross(dpy,normal),R2=cross(normal,dpx);float det=dot(dpx,R1);normal=normalize(abs(det)*normal-sign(det)*(bxx*R1+byy*R2)*smoothstep(26.,5.,dist));
}
`;
const _c=new THREE.Color();
export const PARTS_GL={VP,VERT,FP,NRM}; // for tools/figure.mjs
export class Crowd{
  constructor(scene,low){this.tex=new THREE.DataTexture(this.d=new Float32Array(TW*PEOPLE*4),TW,PEOPLE,THREE.RGBAFormat,THREE.FloatType);this.tex.needsUpdate=true;this.free=Array.from({length:PEOPLE},(_,i)=>PEOPLE-1-i);const uni={tP:{value:this.tex}};
    this.mat=patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8,metalness:0,side:THREE.FrontSide}),'plain',{PEOPLE:1},uni,{key:'people',vp:VP,vert:VERT,fp:FP,nrm:NRM});
    this.depth=new THREE.MeshDepthMaterial();this.depth.onBeforeCompile=s=>{s.uniforms.tP=uni.tP;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aS;attribute float aV;attribute vec3 aF;attribute vec3 aH;attribute float aId;uniform highp sampler2D tP;vec4 pt(float x){return texelFetch(tP,ivec2(int(x),int(aId+.5)),0);}vec3 bone(float b,vec3 p,float w){b*=3.;vec4 q=vec4(p,w);return vec3(dot(pt(b),q),dot(pt(b+1.),q),dot(pt(b+2.),q));}').replace('#include <begin_vertex>','#include <begin_vertex>\n'+POSE('transformed',''));};this.depth.customProgramCacheKey=()=>'peopleDepth';
    const far=buildFigure(0),near=low?far:buildFigure(1);this.tris=[near.index.count/3,far.index.count/3];this.scene=scene;
    this.near=this.mesh(near,0);this.far=this.mesh(far,0);this.shadow=this.mesh(far,1);}
  mesh(src,cast){const g=new THREE.InstancedBufferGeometry();g.index=src.index;for(const k in src.attributes)g.setAttribute(k,src.attributes[k]);g.setAttribute('aId',new THREE.InstancedBufferAttribute(new Float32Array(PEOPLE),1).setUsage(THREE.DynamicDrawUsage));g.instanceCount=0;const m=new THREE.Mesh(g,this.mat);m.frustumCulled=false;m.receiveShadow=true;m.customDepthMaterial=this.depth;m.castShadow=!!cast;if(cast)m.layers.mask=2|4;m.visible=false;m.name='people';this.scene.add(m);return m;}
  // Swap in parts modelled elsewhere, for the near or the far figure
  setParts(parts,far){const g=partsToBody(parts);for(const m of far?[this.far,this.shadow]:[this.near]){const o=m.geometry;for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(g.index);}}
  take(L){const i=this.free.pop();if(i===undefined)return-1;this.dress(i,L);return i;}
  drop(i){if(i>=0)this.free.push(i);}
  dress(i,L){const d=this.d,o=(i*TW+NB*3)*4,put=(k,c,w)=>{_c.set(c);d[o+k*4]=_c.r;d[o+k*4+1]=_c.g;d[o+k*4+2]=_c.b;d[o+k*4+3]=w;};_c.set(L.eye||'#3a2414');_c.convertLinearToSRGB();const eye=Math.round(_c.r*15)+Math.round(_c.g*15)*16+Math.round(_c.b*15)*256;
    put(0,L.skin,0);put(1,L.top,(L.pattern||0)+8*eye);put(2,L.bottom,(L.denim?1:0)+(L.pattern===4&&L.bottom===L.top?4:0)+(L.beard?8:0));put(3,L.hair,L.f?1:0);put(4,L.shoe,L.heavy||0);put(5,L.hat,L.bits);}
  blink(i,v){this.d[(i*TW+NB*3)*4+3]=v;}
  // near and far: lists of slots to draw; sh: slots that throw a shadow
  show(near,far,sh){for(const[m,l]of[[this.near,near],[this.far,far],[this.shadow,sh]]){const a=m.geometry.attributes.aId;for(let i=0;i<l.length;i++)a.array[i]=l[i];a.needsUpdate=true;m.geometry.instanceCount=l.length;m.visible=l.length>0;}this.tex.needsUpdate=true;}
}

// ------------------------------------------------------------------ posing
const Q=()=>new THREE.Quaternion(),V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),AX=V(1,0,0),AY=V(0,1,0),AZ=V(0,0,1),q1=Q(),q2=Q(),q3=Q(),v1=V(),v2=V(),v3=V(),v4=V(),m1=new THREE.Matrix4(),e1=new THREE.Euler();
const eul=(q,x,y,z)=>q.setFromEuler(e1.set(x,y,z,'YXZ'));
export class Pose{ // where every part is: P joint positions, R rotations (rest = no turn), both in world space
  constructor(){this.P=PART.map((_,i)=>V(...JOINT[i]));this.R=PART.map(Q);this.phase=Math.random();this.t=Math.random()*50;this.spd=0;this.hy=0;this.look=0;this.lookY=0;this.lean=0;this.turn=0;this.sit=0;this.wave=0;this.talk=0;this.fx=0;this.fz=0;this.fr=0;this.style=[.9+Math.random()*.25,Math.random()*.06,Math.random(),Math.random()];this.fear=0;this.foot=[V(),V()];this.step=0;}
  // One step of the animation. o: {x,y,z,yaw,s:scale,v:speed,look:[yaw,pitch] of the head relative to the body, sit, talk, wave, fear, ground:(x,z)=>y}
  animate(dt,o){const s=o.s,v=o.v/s;this.t+=dt;this.spd=damp(this.spd,v,12,dt);const sp=this.spd,t=this.t,run=ss(2.0,2.9,sp),mv=ss(.04,.45,sp);
    const L=mixf(1.36*sqrt(max(.25,sp)/1.3),1.75+.26*sp,run),D=mixf(.62,.38,run);const p0=this.phase;this.phase=(p0+v*dt/L)%1;this.step=(p0<.02&&this.phase>=.02||p0>this.phase&&this.phase>=.02)?1:p0<.52&&this.phase>=.52?2:0;
    this.sit=damp(this.sit,o.sit?1:0,4.5,dt);this.wave=damp(this.wave,o.wave?1:0,7,dt);this.talk=damp(this.talk,o.talk||0,4,dt);this.fear=damp(this.fear,o.fear||0,4,dt);this.look=damp(this.look,cl(o.look?.[0]||0,-1.25,1.25),5,dt);this.lookY=damp(this.lookY,cl(o.look?.[1]||0,-.5,.5),5,dt);this.lean=damp(this.lean,cl((o.v-(this.v0??o.v))/max(dt,.001)*.02,-.12,.16),5,dt);this.v0=o.v;this.turn=damp(this.turn,cl((o.turn||0)*.05*mv,-.12,.12),6,dt);
    const dk=exp(-6*dt);this.fx*=dk;this.fz*=dk;this.fr*=dk;
    const ph=this.phase*2*PI,sit=this.sit,idle=(1-mv)*(1-sit),sw=sin(t*.47+this.style[2]*9)*sin(t*.19)*idle,P=this.P,R=this.R;
    // feet: on the ground they move back exactly as fast as the body goes forward, so they stand still on the pavement
    const F=this.foot,pit=[0,0];let hip=1e9;
    for(let k=0;k<2;k++){const sd=k?1:-1,p=(this.phase+(k?.5:0))%1,half=D*L;let f,y=0,a=0,piv=0;
      if(p<D){const u=p/D;f=half*mixf(.42,.52,run*.2)-half*u;const hs=ss(.16,0,u)*(1-run*.8),to=ss(.62,1,u);a=hs*.34-to*mixf(.85,1.0,run);piv=hs>0&&to<=0?1:0;}
      else{const u=(p-D)/(1-D),e=u*u*(3-2*u)*.75+u*.25,f0=half*(.42+run*.02),lift=mixf(.055,.24,run)*sin(PI*min(1,u*1.25)**.8)+mixf(.012,.03,run)*sin(PI*u);f=mixf(f0-half,f0,e);y=max(0,lift);a=mixf(-mixf(.85,1.,run),.34*(1-run*.8),ss(0,.85,u))-run*.6*sin(PI*min(1,u*1.6))*ss(1,.5,u);piv=u>.6?1:0;}
      // turn about the ball of the foot, or the heel
      const bz=piv?.045:-.125,ca=cos(a),sa=sin(a),oy=.082,oz=-bz;/* ankle above and behind the pivot */const ay=oy*ca-oz*sa,az=bz+oy*sa+oz*ca;
      const x=sd*mixf(.093,mixf(.062,.045,run),mv)+(k?.02:-.02)*this.style[3]*idle,sf=(k?-.05:.05)*(this.style[2]-.5)*2*idle;
      let fy=mixf(.082,ay+y,mv),fz=mixf(sf,-f+az,mv);pit[k]=a*mv;
      if(sit>.01){fy=mixf(fy,.085,sit);fz=mixf(fz,-.01-(k?.07:0),sit);pit[k]*=1-sit;}
      F[k].set(mixf(x,sd*.11,sit),fy,fz);if(o.ground&&sit<.5){const c=cos(o.yaw),q=sin(o.yaw),wx=o.x+(F[k].x*c+F[k].z*q)*s,wz=o.z+(-F[k].x*q+F[k].z*c)*s;F[k].y+=(o.ground(wx,wz)-o.y)/s;}
      const reach=(L1+L2)*mixf(.992,.985,mv),dx=F[k].x-sd*.088,dz=F[k].z-sit*.49,air=p>=D&&mv>.3;const h=F[k].y+sqrt(max(.04,reach*reach-dx*dx-dz*dz))+.03;if(!air||run>.5)hip=min(hip,air?h+.2:h);}
    hip=min(hip,.945);if(run>.01)hip=mixf(hip,min(hip,.9+.035*sin(ph*2+1.1)),run);hip=mixf(hip-.004*idle,.535,sit);this.hy=this.hy?damp(this.hy,hip,mixf(26,20,run),dt):hip;
    const cross=cos(ph)*mv;// 1 when the left foot is ahead
    P[0].set(sw*.028-sin(ph)*.012*mv*(1-run),this.hy+.0,sit*.49);eul(R[0],-.03*run-this.lean*.4+this.fx*.25+sit*.08,-cross*.10+sw*.05,sin(ph)*.035*mv*(1-run*.5)+sw*.05+this.turn+this.fz*.2);
    const br=sin(t*1.45)*.008;eul(q1,-(.015+.17*run+this.fear*.22*(1-run)+this.lean)+br+this.fx+this.talk*.03+sit*-.02,cross*.20+this.look*.16+this.fr,-sw*.08-sin(ph)*.03*mv+this.fz);
    const at=(c,p)=>{const a=JOINT[c],b=JOINT[p];P[c].set(a[0]-b[0],a[1]-b[1],a[2]-b[2]).applyQuaternion(R[p]).add(P[p]);};
    at(1,0);R[1].copy(R[0]).multiply(q1);at(2,1);P[2].y-=.014;
    // the head stays level and looks where it wants to
    const nod=this.talk*sin(t*5.3)*.05;eul(q2,this.lookY+.02+nod+this.fx*.7-this.fear*.15,this.look+.03*sin(t*.6)*idle,sw*.05);R[2].copy(R[1]).slerp(q3.identity(),.75).multiply(q2);
    for(let k=0;k<2;k++){const sd=k?1:-1,ua=3+k,fa=5+k,ha=7+k,c=k?-cross:cross;at(ua,1);
      // a: swing forward (+), b: away from the body, e: elbow
      let a=-c*mixf(.34*this.style[0],.72,run)+.02,b=.055+.03*run,e=mixf(.18+max(0,-c)*.22,1.55+max(0,-c)*.3,run),tw=.0;a=mixf(a,.05+sw*.05,(1-mv)*(1-run));
      if(sit>.01){a=mixf(a,.48,sit);b=mixf(b,.10,sit);e=mixf(e,.55,sit);tw=mixf(tw,-.35,sit);}
      if(this.talk>.01){const g=.5+.5*sin(t*(1.9+k*.7)+k*2)*sin(t*.83+k);a=mixf(a,.32+.22*g,this.talk*(k?1:.65));e=mixf(e,1.25+.45*g,this.talk*(k?1:.65));tw-=.4*this.talk*g;}
      if(this.fear>.01){a=mixf(a,1.0,this.fear*(1-run));e=mixf(e,2.1,this.fear*(1-run));b+=.12*this.fear;}
      a+=this.fx*.8;b+=abs(this.fz)*.6;
      if(k&&this.wave>.01){a=mixf(a,.55,this.wave);b=mixf(b,1.15,this.wave);e=mixf(e,1.75,this.wave);}
      eul(q1,a,0,sd*b);if(k&&this.wave>.01)q1.multiply(q2.setFromAxisAngle(AY,-1.35*this.wave));else if(tw)q1.multiply(q2.setFromAxisAngle(AY,-sd*tw));R[ua].copy(R[1]).multiply(q1);at(fa,ua);
      R[fa].copy(R[ua]).multiply(q2.setFromAxisAngle(AX,e));if(k&&this.wave>.01)R[fa].multiply(q2.setFromAxisAngle(AZ,sin(t*9)*.42*this.wave));at(ha,fa);R[ha].copy(R[fa]).multiply(eul(q2,-.05-.1*run,0,sd*-.04));
      // leg: two bones from hip to ankle
      const th=9+k,shn=11+k,ft=13+k;at(th,0);const A=P[th],B=F[k];v1.subVectors(B,A);let d=v1.length();const dm=(L1+L2)*.9985;if(d>dm){v1.multiplyScalar(dm/d);d=dm;}
      const ca=cl((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1),h=L1*ca,w=L1*sqrt(max(0,1-ca*ca));v2.copy(v1).multiplyScalar(1/d);v3.set(sd*.06+sit*sd*.05,0,-1);v3.addScaledVector(v2,-v3.dot(v2)).normalize();
      v4.copy(A).addScaledVector(v2,h).addScaledVector(v3,w);P[shn].copy(v4);
      const bone=(q,top,bot)=>{const y=v2.subVectors(top,bot).normalize(),X=v4.crossVectors(y,v3).multiplyScalar(-1).normalize();const zx=X.y*y.z-X.z*y.y,zy=X.z*y.x-X.x*y.z,zz=X.x*y.y-X.y*y.x;m1.set(X.x,y.x,zx,0,X.y,y.y,zy,0,X.z,y.z,zz,0,0,0,0,1);q.setFromRotationMatrix(m1);}; // y up the bone, x the knee's axis
      v2.copy(A).add(v1);P[ft].copy(v2);BA.copy(P[shn]);BB.copy(P[ft]);bone(R[th],A,BA);bone(R[shn],BA,BB);eul(R[ft],pit[k],-sd*.10,0);}
    // into the world
    const c=cos(o.yaw),n=sin(o.yaw);q3.setFromAxisAngle(AY,o.yaw);for(let i=0;i<NB;i++){const p=P[i],x=p.x*s,z=p.z*s;p.set(o.x+x*c+z*n,o.y+p.y*s,o.z-x*n+z*c);R[i].premultiply(q3);}
  }
  // into the crowd's texture: rest pose -> world
  write(d,slot,s){let o=slot*TW*4;for(let i=0;i<NB;i++){const q=this.R[i],p=this.P[i],j=JOINT[i],x=q.x,y=q.y,z=q.z,w=q.w;const a=(1-2*(y*y+z*z))*s,b=2*(x*y-z*w)*s,c=2*(x*z+y*w)*s,e=2*(x*y+z*w)*s,f=(1-2*(x*x+z*z))*s,g=2*(y*z-x*w)*s,h=2*(x*z-y*w)*s,k=2*(y*z+x*w)*s,l=(1-2*(x*x+y*y))*s;
      d[o]=a;d[o+1]=b;d[o+2]=c;d[o+3]=p.x-a*j[0]-b*j[1]-c*j[2];d[o+4]=e;d[o+5]=f;d[o+6]=g;d[o+7]=p.y-e*j[0]-f*j[1]-g*j[2];d[o+8]=h;d[o+9]=k;d[o+10]=l;d[o+11]=p.z-h*j[0]-k*j[1]-l*j[2];o+=12;}}
}
const BA=V(),BB=V();
// What a bullet or a car can hit: [part, from, to, radius] in the rest pose
export const HITS=[[HEAD,[0,1.60,-.01],[0,1.66,-.005],.105],[HIPS,[-.06,.93,0],[.06,.93,0],.135],[CHEST,[0,1.14,0],[0,1.33,.005],.155],[UAL,JOINT[UAL],JOINT[FAL],.055],[UAR,JOINT[UAR],JOINT[FAR],.055],[FAL,JOINT[FAL],[-.198,.74,.005],.048],[FAR,JOINT[FAR],[.198,.74,.005],.048],[THL,JOINT[THL],JOINT[SHL],.085],[THR,JOINT[THR],JOINT[SHR],.085],[SHL,JOINT[SHL],JOINT[FTL],.062],[SHR,JOINT[SHR],JOINT[FTR],.062]];
