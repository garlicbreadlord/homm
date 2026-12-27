// Where the railway round Hollow Pine lies: a square with round corners, just inside the edge of the map. Data and functions only; town.js
// lays the ground to it, rail.js runs on it. s: metres along it, clockwise from the end of the north-west corner. d: metres beside it, + outside.
//   line = layLine({land, along, byId, creekAt, creekLevel})   line.near(x,z) -> {s,d} or null far inside   line.at(s) -> {x,z,dx,dz}
//   line.y(s)  top of the rail    line.pass  level crossings    line.spans  bridges    line.halts  stations    line.shape(...) the ground beside it
const {min,max,abs,hypot,floor,sin,cos,atan2,PI,sqrt}=Math,R=724,C=120,F=R-C,L=2*F,Q=PI/2*C,SIDE=L+Q;
export const LEN=4*SIDE,BED=.28; // the ground lies that far under the top of the rail
const wrap=s=>((s%LEN)+LEN)%LEN,sm=(a,b,x)=>{const t=min(1,max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
export function at(s){s=wrap(s);const k=floor(s/SIDE),u=s-k*SIDE;let x,z,dx=1,dz=0;if(u<L){x=u-F;z=-R}else{const a=(u-L)/C;x=F+C*sin(a);z=-F-C*cos(a);dx=cos(a);dz=sin(a)}for(let i=0;i<k;i++){[x,z]=[-z,x];[dx,dz]=[-dz,dx]}return{x,z,dx,dz}}
export function near(x,z){if(max(abs(x),abs(z))<R-C)return null;let k=0;for(;k<4;k++){if(-z>=abs(x)&&x<=F&&x>=-F||x>F&&z<-F)break;[x,z]=[z,-x]}if(x<=F)return{s:k*SIDE+x+F,d:-z-R};const u=x-F,v=-z-F;return{s:k*SIDE+L+atan2(u,v)*C,d:hypot(u,v)-C}}
export function layLine({land,byId,creekAt,creekLevel}){
  const step=2,n=Math.round(LEN/step),h=LEN/n,Y=new Float64Array(n),pin=new Uint8Array(n),W=s=>((Math.round(s/h)%n)+n)%n,pass=[],spans=[],halts=[];
  for(let i=0;i<n;i++){const p=at(i*h);Y[i]=land(p.x,p.z)}
  // roads keep their height: there the rail lies in the road, which is as flat across as the land under it
  for(const id of['north','main','mill']){const r=byId[id];for(let i=1;i<r.pts.length;i++){const a=near(...r.pts[i-1]),b=near(...r.pts[i]);if(!a||!b||a.d>0===b.d>0||abs(a.d-b.d)>9)continue;const t=a.d/(a.d-b.d),x=r.pts[i-1][0]+(r.pts[i][0]-r.pts[i-1][0])*t,z=r.pts[i-1][1]+(r.pts[i][1]-r.pts[i-1][1])*t,l=hypot(r.pts[i][0]-r.pts[i-1][0],r.pts[i][1]-r.pts[i-1][1]),o=near(x,z),w=r.w+(r.walk?2*(r.walk[0]+r.walk[1]):0),built=!r.built||x>r.built[0]&&x<r.built[1];
    pass.push({road:id,s:o.s,x,z,rx:(r.pts[i][0]-r.pts[i-1][0])/l,rz:(r.pts[i][1]-r.pts[i-1][1])/l,rw:r.w,w:built?w:r.w+1.6,walk:built&&r.walk?r.walk[0]+r.walk[1]:0})}}
  const S0=Y.slice(),mean=(i,m)=>{let a=0;for(let k=-m;k<=m;k++)a+=S0[(i+k+n)%n];return a/(2*m+1)};
  for(const c of pass){const i=W(c.s),g=(S0[(i+4)%n]-S0[(i-4+n)%n])/8;for(let k=-5;k<=5;k++){const j=(i+k+n)%n;Y[j]=S0[i]+g*k;pin[j]=1}}
  {let a=null;for(let s=0;s<LEN;s+=.5){const p=at(s),c=creekAt(p.x,p.z);if(c&&c.d<1.2){a??={s0:s,c};a.s1=s;if(c.d<a.c.d)a.c=c}else if(a){const m=(a.s0+a.s1)/2,l=a.s1-a.s0,w=creekLevel(a.c);const i=W(m),y=max(mean(i,10),w+2.1),out=min(9.5,max(2.2,(y-w)*.72));/* so far from the water the valley stays open */spans.push({s:m,l:l+out*2.3+9,w,out});for(let k=-6;k<=6;k++){Y[(i+k+n)%n]=y;pin[(i+k+n)%n]=1}a=null}}}
  // stations: on the straight, beside a road. in: the side of the town, where every platform is. s0..s1 the platform
  const stop=(id,name,road,way,off)=>{const c=pass.find(road),a=c.s+way*(c.w/2+off),b=a+way*76;halts.push({id,name,road:c.road,way,c,s0:min(a,b),s1:max(a,b),s:(a+b)/2})};
  stop('pine','HOLLOW PINE',c=>c.road==='main'&&c.x>0,1,13);stop('mill','MILL ROAD',c=>c.road==='mill',-1,13);stop('north','NORTH ROAD',c=>c.road==='north',-1,13);halts.sort((a,b)=>a.s-b.s);
  for(const o of halts){const y=S0[W(o.c.s)]+.1;for(let i=W(o.s0-9);i<=W(o.s1+9);i++){Y[i]=y;pin[i]=1}} // a platform is level
  const T=new Float64Array(n);for(let k=0;k<9070;k++){if(k===9000)pin.fill(0);/* at the end no kink is left at a road */for(let i=0;i<n;i++)T[i]=pin[i]?Y[i]:(Y[(i-1+n)%n]+2*Y[i]+Y[(i+1)%n])/4;Y.set(T)}
  const y=s=>{const q=wrap(s)/h,i=floor(q)%n,u=q-floor(q);return Y[i]+(Y[(i+1)%n]-Y[i])*u};
  const gap=(a,b)=>abs(((a-b+LEN*1.5)%LEN)-LEN/2),passAt=(s,m=0)=>{for(const c of pass)if(gap(s,c.s)<c.w/2+m)return c;return null},spanAt=(s,m=0)=>{for(const c of spans)if(gap(s,c.s)<c.l/2+m)return c;return null};
  const haltAt=(s,m=0)=>{for(const c of halts)if(gap(s,c.s)<(c.s1-c.s0)/2+m)return c;return null};
  const shape=(x,z,h0,road,creek)=>{const o=near(x,z);if(!o||abs(o.d)>75)return h0;let f=max(0,abs(o.d)-4.7);const u=abs(o.d),top=y(o.s),bed=top-BED,sp=spanAt(o.s,2),fill=!sp?1:creek==null?1:sm(sp.out,sp.out+4,creek),ha=o.d<0&&haltAt(o.s,12);if(ha){const e=6.5*sm(12,2,max(0,ha.s0-o.s,o.s-ha.s1));f=max(0,u-4.7-e)}
    const S=.52*f*f/(f+2.4);
    // a cutting or a bank with soft shoulders; over a creek the ground stays what it is, and lies clear of the girders
    let lo=bed-S,hi=bed+S;if(fill<1){lo=lo-(1-fill)*30;if(u<4)hi=min(hi,top-1.25+fill*(1.25-BED))}
    const k=min(.9,S*.5),soft=(a,b)=>{if(k<.01)return max(a,b);const t=max(0,1-abs(a-b)/k);return max(a,b)+t*t*k/4};let v=soft(h0,lo);v=-soft(-v,-hi);
    if(road<9){const w=1-sm(u<3?.3:1,2.2+4.8*sm(2.6,8,u),road),r=h0+(top-.012-h0)*(1-sm(1.9,13,u));v+=(r-v)*w}return v};
  // gravel: the track, and the yard of a station with its way to the road
  const gravel=(x,z)=>{const o=near(x,z);if(!o)return false;if(abs(o.d)<2.7)return true;if(o.d>0||o.d<-8.6)return false;for(const h of halts){const e=h.c.s+h.way*h.c.w/2,a=min(e,h.s0,h.s1),b=max(e,h.s0,h.s1);if(o.s>a&&o.s<b)return true}return false};
  return{gravel,len:LEN,at,near,y,pass,spans,halts,gap,passAt,spanAt,haltAt,shape,R,C};
}
