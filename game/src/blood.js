// Blood: a short spray in the direction of the blow, marks where it lands, pools under those who lie still, drips, smears and
// footprints, and what stays on hands and tools for a while. Everything that lies on a surface is one instanced draw of flat
// squares whose shape comes from the shader, so no two are alike; a mark costs nothing once it is there. W.blood.set(false) hides it all.
import * as THREE from 'three';
import {patch,U} from './shaders.js';
import {lotAt,waterD} from './town.js';
const {random,min,max,hypot,abs,sin,cos,PI,floor}=Math,V3=THREE.Vector3,cl=(v,a=0,b=1)=>min(b,max(a,v)),R=(a,b)=>a+random()*(b-a);
const SPLAT=0,DROP=1,STREAK=2,POOL=3,SMEAR=4,SOLE=5,RUN=6;
const VP='attribute vec4 aB;attribute float aS;varying vec2 vQ;varying vec4 vB;varying float vS;\n',VERT='vQ=position.xy*2.;vB=aB;vS=aS;\n';
const FP='uniform vec4 uB;varying vec2 vQ;varying vec4 vB;varying float vS;\nfloat h1_(float n){return fract(sin(n*12.9898)*43758.5453);}\nfloat h2_(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n';
// vB: kind + seed, when it was made, how long it grows, rain that had fallen by then (-1 under a roof). vS: how much blood
const NRM=`{vec2 p=vQ;float kd=floor(vB.x+.0001),sd=fract(vB.x)*91.,age=max(0.,uB.x-vB.y),r=length(p),g=vB.z>0.?1.-exp(-3.*age/vB.z):1.,a=0.,th=.6;vec2 dr=r>1e-4?p/r:vec2(1.,0.);
 float n1=vn(dr*1.6+sd),n2=vn(dr*5.5+sd*1.7),px=max(fwidth(p.x)+fwidth(p.y),.004);
 // a splat: a thick uneven middle that throws thin spines, each with a bead at its end; a drop: round, with a scalloped rim and a few specks round it
 float so=step(1.5,vS),S=vS-2.*so;
 if(kd<1.5){bool sp=kd<.5;float ks=floor(sd*7.+.5),N=sp?14.:13.,fk=(atan(p.y,p.x)/6.28318+.5+.035*(n1-.5))*N,ci=floor(fk),hh=h1_(ci+ks),h3=h1_(ci*3.+ks+40.),q=sp?.13+.24*n1+.05*n2:.50+.07*n1+.035*n2;a=smoothstep(px,-px,r-q);th=smoothstep(q,q*.55,r)*.75+.2;
  float lat=abs(fract(fk)-.5-(h3-.5)*.5)*6.28318/N*r,len=sp?q+.03+.66*hh*hh*hh:q+.05+.40*hh*hh,w=(sp?.022+.03*(1.-hh):.016)*(.4+h3)*(1.-smoothstep(q*.8,len,r));
  if(sp||h3>.72){float b=smoothstep(px,-px,lat-w)*step(r,len);if(b>a){a=b;th=.45;}}
  if(sp?h3>.35:h3<.5){float rr=len+(sp?.02+.12*h3*h3:.10*h3),bd=(sp?.008:.012)+.026*h3*h3,b=smoothstep(px,-px,length(vec2((r-rr)*(sp?.55:.85),lat))-bd)*step(rr,.98);if(b>a){a=b;th=.4;}}}
 else if(kd<2.5){float y=p.y*(1.+.1*n1),w=y<-.45?sqrt(max(0.,.09-(y+.45)*(y+.45))):.30*pow(max(0.,1.-(y+.45)/(1.2+.2*h1_(sd))),1.7);w*=.8+.5*vn(vec2(y*4.,sd));a=smoothstep(px,-px,abs(p.x+.05*sin(y*3.+sd))-w)*step(-.75,y);th=y<-.1?.7:.4;}
 else if(kd<3.5){float q=g*(.58+.32*n1+.03*n2+.012*vn(dr*17.+sd));a=smoothstep(px*1.5+.012,-px,r-q);th=smoothstep(0.,.10,q-r)*.75+.25;}
 else if(kd<4.5){float n=vn(vec2(p.x*7.+sd,p.y*1.3+sd))*.65+vn(vec2(p.x*26.+sd,p.y*3.))*.35,e=(1.-p.x*p.x)*smoothstep(1.,.65,abs(p.y));a=smoothstep(.74-.42*S,.9-.42*S,n+e*.36-.18)*smoothstep(0.,.35,e);th=.25;}
 else if(kd<5.5){float s=h1_(sd)>.5?1.:-1.;vec2 q=vec2(p.x*s*2.35+.1*p.y,p.y);float a1=length((q-vec2(.05,.34))/vec2(.86,.60)),a2=length((q-vec2(-.02,-.62))/vec2(.62,.33)),d=min(a1,a2);float tr=step(.32,fract(p.y*8.5+q.x*.5));a=smoothstep(1.03,.9,d)*mix(1.,.25,tr*.8)*smoothstep(.95-S,1.3-S,vn(p*6.+sd)+.55);th=.2;}
 else{float q=.13+.12*n1+.22*pow(n2,3.);vec2 c=p-vec2(0.,.62);float l=length(c);a=smoothstep(px,-px,l-q);th=.6;for(int k=0;k<5;k++){float f=float(k),x=(h1_(sd+f*3.1)-.5)*.46,len=(.25+1.35*h1_(sd+f*7.7))*g,w=.022+.02*h1_(sd+f),y=.62-p.y;float d=abs(p.x-x-.012*sin(p.y*9.+f))-w*(.75+.5*smoothstep(len-.12,len-.02,y));float b=smoothstep(px,-px,d)*step(0.,y)*smoothstep(len+.01,len-.01,y);if(b>a){a=b;th=.7;}}}
 // grass and soil drink it: it breaks up among the blades and keeps no shine
 if(so>.5){float gn=vn(vWP.xz*vec2(70.,150.))*.5+vn(vWP.xz*vec2(190.,80.)+7.)*.5;a*=smoothstep(.36,.66,gn+.42*(th-.5)+(kd>2.5&&kd<3.5?.10:.04))*.88;th*=.7;}
 if(a<.02)discard;bool big=kd>2.5&&kd<3.5;float dry=big?smoothstep(90.,420.,age+(1.-th)*150.):smoothstep(18.,95.,age+(1.-th)*30.);
 float wash=vB.w<0.?0.:clamp((uB.y-vB.w)/38.,0.,1.);{float w=vn(p*7.+sd)*.7;a*=1.-smoothstep(w,w+.3,wash);}
 vec3 fresh=mix(vec3(.120,.0060,.0036),vec3(.044,.0022,.0014),th),old=mix(vec3(.055,.013,.007),vec3(.020,.0062,.0042),th);
 diffuseColor=vec4(mix(fresh,old,dry),a*mix(.80,.97,th)*mix(1.,.55,wash)*min(1.,.45+S));gRough=mix(mix(mix(.22,.07,th),.86,dry),.93,so*.85);
}
`;
export class Blood{
  constructor(W,scene){this.W=W;this.on=true;this.pools=W.q.low?12:26;this.N=W.q.low?120:300;const N=this.N,pg=new THREE.PlaneGeometry(1,1),g=new THREE.InstancedBufferGeometry();for(const k in pg.attributes)g.setAttribute(k,pg.attributes[k]);g.index=pg.index;
    this.aB=new THREE.InstancedBufferAttribute(new Float32Array(N*4),4);this.aS=new THREE.InstancedBufferAttribute(new Float32Array(N),1);g.setAttribute('aB',this.aB);g.setAttribute('aS',this.aS);this.u={uB:{value:new THREE.Vector4()}};
    const m=patch(new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,depthWrite:false,roughness:.5,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),'plain',{BLOOD:1},this.u,{key:'blood',vp:VP,vert:VERT,fp:FP,nrm:NRM});
    this.m=new THREE.InstancedMesh(g,m,N);this.m.count=0;this.m.instanceMatrix.array.fill(0);this.m.frustumCulled=false;this.m.receiveShadow=true;this.m.castShadow=false;this.m.renderOrder=3;this.m.name='blood';this.m.visible=false;scene.add(this.m);
    this.pi=0;this.mi=this.pools;this.own=[];this.info=[];this.todo=[];this.tool={};this.rain=0;this.feet=0;this.step_=0;this.pd=0;
    const un=W.fx.undecal.bind(W.fx);W.fx.undecal=o=>{un(o);this.undecal(o);}; // a wall that breaks takes its marks along
  }
  set(on){this.on=!!on;if(!on){this.clear();this.tool={};this.feet=0;}for(const q of this.W.people?.list||[])q.stains?.(1);}
  clear(){this.m.instanceMatrix.array.fill(0);this.m.instanceMatrix.needsUpdate=true;this.m.count=0;this.m.visible=false;this.own.length=this.info.length=0;this.todo.length=0;this.pi=0;this.mi=this.pools;}
  undecal(o){if(!o)return;let c=0;for(let i=0;i<this.own.length;i++)if(this.own[i]===o){this.gone(i);c=1;}if(c)this.m.instanceMatrix.needsUpdate=true;}
  gone(i){this.own[i]=null;this.info[i]=null;this.m.instanceMatrix.array.fill(0,i*16,i*16+16);}
  // Put a mark on a surface: p on it, n its normal, w and l metres wide and long, up the direction of its length
  put(kind,p,n,w,l,up,{own=null,grow=0,s=1}={}){if(!this.on)return-1;const big=kind===POOL,i=big?this.pi:this.mi;if(big)this.pi=(i+1)%this.pools;else this.mi=i+1>=this.N?this.pools:i+1;
    Y.copy(up||(abs(n.y)>.8?A.set(sin(this.r=random()*6.3),0,cos(this.r)):A.set(0,1,0)));Y.addScaledVector(n,-Y.dot(n));if(Y.lengthSq()<1e-6)Y.set(n.y,n.z,n.x).addScaledVector(n,-(n.y*n.x+n.z*n.y+n.x*n.z));Y.normalize();X.crossVectors(Y,n);const a=this.m.instanceMatrix.array,o=i*16,e=.003+(i%7)*.0004;
    a[o]=X.x*w;a[o+1]=X.y*w;a[o+2]=X.z*w;a[o+3]=0;a[o+4]=Y.x*l;a[o+5]=Y.y*l;a[o+6]=Y.z*l;a[o+7]=0;a[o+8]=n.x;a[o+9]=n.y;a[o+10]=n.z;a[o+11]=0;a[o+12]=p.x+n.x*e;a[o+13]=p.y+n.y*e;a[o+14]=p.z+n.z*e;a[o+15]=1;
    this.aB.setXYZW(i,kind+random()*.98+.005,this.W.t,grow,lotAt(p.x,p.z,0)?-1:this.rain);this.aS.setX(i,!own&&n.y>.7&&/grass|dirt|soil|leaf|mud|sand/.test(this.W.ter.surface?.(p.x,p.z,this.W.snow)||'')&&!(this.W.people&&this.W.people.floor(p.x,p.z)>this.W.ter.h(p.x,p.z)+.06)?s+2:s);this.own[i]=own;this.info[i]={k:kind,x:p.x,y:p.y,z:p.z,r:max(w,l)/2,t:this.W.t,grow};this.m.count=max(this.m.count,i+1);this.m.visible=true;for(const b of[this.aB,this.aS,this.m.instanceMatrix])b.needsUpdate=true;return i;}
  // the ground or floor under a point: where, which way it faces, whose it is
  under(x,y,z,d=1.6,skip){const h=this.W.phys.ray(P0.set(x,y,z),DN,d,skip),M=this.W.people,g=M?M.floor(x,z)-.012:this.W.ter.h(x,z);if(h&&h.e?.t!=='ground'&&h.p.y>g+.03){return this.takes(h.e)&&h.n.y>.6?{p:h.p,n:h.n,own:h.e}:null;}
    if(y-g>d+.05||waterD(x,z)<0&&!this.W.ice)return null;const k=.12,f=M?(a,b)=>M.floor(a,b):(a,b)=>this.W.ter.h(a,b),n=new V3(f(x-k,z)-f(x+k,z),2*k,f(x,z-k)-f(x,z+k)).normalize();return n.y<.75?null:{p:new V3(x,g+.004,z),n,own:null,g:1};}
  takes(e){return!e||!(e.t==='car'||e.t==='person'||e.t==='door'||e.t==='player'||e.body||e.t==='debris'||e.p?.g||e.p?.snd==='glass');}
  // as large as the surface behind it allows: nothing hangs in the air at the edge of a wall
  room(p,n,r,up){for(let k=0;k<3;k++){let ok=1;const a=A.copy(up||(abs(n.y)>.8?EX:UP)).addScaledVector(n,-n.dot(up||(abs(n.y)>.8?EX:UP))).normalize(),b=B.crossVectors(a,n);for(let i=0;i<4&&ok;i++){const s=i<2?1:-1,q=i%2?a:b;P1.copy(p).addScaledVector(q,s*r*.72).addScaledVector(n,.1);D1.copy(n).negate();const h=this.W.phys.ray(P1,D1,.16);if(!h||h.n.dot(n)<.9)ok=0;}if(ok)return r;r*=.55;if(r<.04)return 0;}return r;}
  // ---- somebody is hit: p where, d which way, amt how much, wide: a blunt blow sprays wide. skip: that person
  spray(p,d,amt=1,{wide=.35,skip=null,back=.25}={}){if(!this.on||amt<=0)return;const fx=this.W.fx,n=Math.round(7+amt*9);
    for(let i=0;i<n;i++){const v=R(1.2,5.5)*(.6+amt*.4),b=random()<back?-.35:1;fx.p(p,{x:d.x*v*b+R(-1,1)*wide*3,y:d.y*v*b+R(-.4,1.3)*wide*3+.4,z:d.z*v*b+R(-1,1)*wide*3},{size:R(.006,.017),grow:0,life:R(.25,.6),col:[.20,.010,.008],a:1,k:2,g:9.8,drag:.6});}
    for(let i=0;i<2+amt*2;i++)fx.p({x:p.x+d.x*.05,y:p.y,z:p.z+d.z*.05},{x:d.x*R(.6,2.6)+R(-.4,.4),y:d.y+R(-.1,.5),z:d.z*R(.6,2.6)+R(-.4,.4)},{size:R(.05,.11),grow:2.2,life:R(.14,.3),col:[.20,.012,.010],a:.36,k:0,g:2,drag:4});
    const m=Math.round(3+amt*7);for(let i=0;i<m&&this.todo.length<90;i++){const w=i?wide:.08,q=new V3(d.x+R(-w,w),d.y+R(-w,w)*.8-(i?.05:0),d.z+R(-w,w)).normalize();this.todo.push({p:p.clone(),d:q,m:i?R(.8,3.4)*(.6+amt*.4):3.2,s:i?R(.035,.12):R(.16,.30)*(.6+amt*.45),t:i?R(.05,.22):.06,skip,big:!i});}}
  land(o){const W=this.W,h=W.phys.ray(o.p,o.d,o.m,o.skip);if(h&&h.e?.t!=='ground'){if(!this.takes(h.e)||h.e?.t==='tree'&&o.big)return;const wall=abs(h.n.y)<.5,co=max(.25,-h.n.dot(o.d)),r=o.big?this.room(h.p,h.n,o.s):o.s*.5;if(r<.015)return;
      if(o.big)this.put(wall&&o.s>.2?RUN:SPLAT,h.p,h.n,r*2,r*2,null,{own:h.e,grow:wall?7:0});else if(co<.62)this.put(STREAK,h.p,h.n,o.s*.55,min(.3,o.s*.6/co),o.d,{own:h.e});else this.put(random()<.35?SPLAT:DROP,h.p,h.n,o.s*(random()<.35?1.2:.55),o.s*.6,null,{own:h.e});return;}
    const l=h?h.t:o.m*R(.35,1),x=o.p.x+o.d.x*l,z=o.p.z+o.d.z*l,g=this.under(x,h?h.p.y+.4:o.p.y+o.d.y*l,z,3,o.skip);if(!g)return;D1.set(o.d.x,0,o.d.z);const lo=l>.7&&!o.big;
    if(o.big)this.put(SPLAT,g.p,g.n,o.s*1.5,o.s*1.9,D1,{own:g.own});else this.put(lo&&random()<.55?STREAK:random()<.3?SPLAT:DROP,g.p,g.n,o.s*(lo?.45:.6),o.s*(lo?.95:.6),D1,{own:g.own});}
  // a pool under a body: r metres, in about half a minute; on a slope it creeps downhill, at an edge it stops
  pool(x,y,z,r,skip){if(!this.on)return;const g=this.under(x,y+.5,z,1.6,skip);if(!g)return;if(this.info.some((q,i)=>q&&q.k===POOL&&this.W.t-q.t<200&&hypot(q.x-x,q.z-z)<q.r*.6))return;const sl=hypot(g.n.x,g.n.z),dn=sl>.015?D1.set(g.n.x/sl,0,g.n.z/sl):D1.set(sin(r*99),0,cos(r*99)),lg=1+min(1.1,sl*7),q=g.p.clone().addScaledVector(dn,sl>.015?r*(lg-1)*.7:0);
    if(g.own){r=this.room(g.p,g.n,r);if(r<.05)return;q.copy(g.p);}else{for(let k=0;k<3;k++){let e=0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const X1=q.x+a*r,Z1=q.z+b*r,F=this.W.people.floor(X1,Z1),f=q.y-(g.n.x*a*r+g.n.z*b*r)/g.n.y;e=max(e,abs(F-f));}if(e<.03)break;r*=.7;}q.y=this.W.people.floor(q.x,q.z)-.008;}
    this.put(POOL,q,g.n,r*2/Math.sqrt(lg),r*2*Math.sqrt(lg),dn,{own:g.own,grow:26+r*20});}
  drip(x,y,z,s=.05){const g=this.on&&this.under(x+R(-.08,.08),y,z+R(-.08,.08),1.7);if(g){const k=s*R(.6,1.4);this.put(random()<.2?SPLAT:DROP,g.p,g.n,k*(random()<.2?2:1),k,null,{own:g.own});}}
  smear(x,y,z,dx,dz,w=.3,l=.55,s=.6){const g=this.on&&this.under(x,y,z,1);if(g)this.put(SMEAR,g.p,g.n,w,l,D1.set(dx,0,dz),{own:g.own,s});}
  // is there wet blood here? feet carry it on
  wet(x,y,z){for(const q of this.info)if(q&&(q.k===POOL||q.k===SPLAT&&q.r>.12)&&this.W.t-q.t<(q.k===POOL?150:30)&&abs(q.y-y)<.4){const r=q.r*(q.k===POOL?.62*(1-Math.exp(-3*(this.W.t-q.t)/q.grow)):.5)+.06;if((q.x-x)**2+(q.z-z)**2<r*r)return 1;}return 0;}
  // a step at x,z: o keeps how much is on the soles (o.gore 1..0)
  tread(o,x,y,z,yaw,side){if(!this.on)return;if(this.wet(x,y,z)){o.gore=1;return;}if(!(o.gore>.08))return;const c=cos(yaw),s=sin(yaw),g=this.under(x+c*side*.09,y+.3,z-s*side*.09,.7);if(g){this.put(SOLE,g.p,g.n,.30,.30,D1.set(-s,0,-c),{own:g.own,s:o.gore*.85});}o.gore*=.74;}
  stain(id,a){if(this.on&&id)this.tool[id]=min(1,(this.tool[id]||0)+a);}
  update(dt){const W=this.W,P=W.player;if(W.weather==='rain'&&W.rain>.2)this.rain+=dt*W.rain;this.u.uB.value.set(W.t,this.rain,0,0);
    for(let i=this.todo.length-1,n=0;i>=0;i--){const o=this.todo[i];if((o.t-=dt)>0||n>=14)continue;n++;this.todo.splice(i,1);this.land(o);}
    const f=dt/(W.weather==='rain'&&!W.inB?14:55);for(const k in this.tool)if((this.tool[k]-=f)<=0)delete this.tool[k];U.uGore.value.set(this.tool[W.item?.id]||0,this.tool.hands||0,0,0);
    if(!P)return;if(P.dist<this.pd-.3&&P.gr&&!W.drive){this.step_^=1;this.tread(P,P.p.x,P.p.y,P.p.z,Math.atan2(-P.v.x,-P.v.z),this.step_?1:-1);}this.pd=P.dist;}
}
const X=new V3(),Y=new V3(),A=new V3(),B=new V3(),P0=new V3(),P1=new V3(),D1=new V3(),DN={x:0,y:-1,z:0},UP=new V3(0,1,0),EX=new V3(1,0,0);
