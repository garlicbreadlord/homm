// Hair that moves. A detailed head (closehead.js) has some strands of a few joints, its guides, which hang from the skull, lag behind,
// swing and settle, in the world and at an even pace of 1/60 s; every lock of the drawn hair goes with the two guides next to it.
// A few steps away the hair of a head is one soft thing that lags behind as a whole (Sway).
const {sqrt,min,max,sin,abs}=Math,STEP=1/60,G=9.81;
// the affine matrix of a head as the crowd's table holds it: three rows of four
const lerpM=(o,a,b,t)=>{for(let i=0;i<12;i++)o[i]=a[i]+(b[i]-a[i])*t;return o;};

// d: {n strands, m joints each, rest: Float32Array(n*m*3) in the space of the resting body, stiff[n] 0..1, skull [[x,y,z,r]..], floor[n*m*4]: for each joint a direction and how little it may move along it, which keeps it out of the skin}
export function guides(d){const{n,m,rest}=d,seg=new Float32Array(n*m),room=new Float32Array(n*m*d.skull.length),pull=new Float32Array(n*m),reach=new Float32Array(n);
  for(let g=0;g<n;g++){let L=0;for(let i=1;i<m;i++){const a=(g*m+i)*3;L+=seg[g*m+i]=Math.hypot(rest[a]-rest[a-3],rest[a+1]-rest[a-2],rest[a+2]-rest[a-1]);}
    reach[g]=(L*.28)**2;const s=d.stiff[g],free=min(1,L/.16);for(let i=1;i<m;i++)pull[g*m+i]=min(.6,(.017+.16*s*s+.05*(1-free))*(1.9-1.3*i/(m-1))*2.2);
    for(let i=0;i<m;i++)d.skull.forEach((c,k)=>{const a=(g*m+i)*3,l=Math.hypot(rest[a]-c[0],rest[a+1]-c[1],rest[a+2]-c[2]);room[(g*m+i)*d.skull.length+k]=min(c[3],l*.985);});} // where the hair lies closer than the ball, the ball is smaller
  return{...d,seg,room,pull,reach};}

export class HairSim{
  constructor(d){this.d=d;const N=d.n*d.m*3;this.x=new Float32Array(N);this.p=new Float32Array(N);this.out=new Float32Array(N);this.A=new Float32Array(12);this.B=new Float32Array(12);this.M=new Float32Array(12);this.t=-1;this.left=0;}
  rest(M){const r=this.d.rest,x=this.x;for(let i=0;i<r.length;i+=3)for(let c=0;c<3;c++)x[i+c]=this.p[i+c]=M[c*4]*r[i]+M[c*4+1]*r[i+1]+M[c*4+2]*r[i+2]+M[c*4+3];}
  // M at o: where the head is now; t: the time; air: how the air moves; ride: 1 when the air goes along with the head, as in a car
  to(src,o,t,air,ride){const B=this.B,A=this.A;let dt=t-this.t;A.set(B);for(let i=0;i<12;i++)B[i]=src[o+i];const at=c=>B[c*4+1]*1.6+B[c*4+3]-(A[c*4+1]*1.6+A[c*4+3]),jump=abs(at(0))+abs(at(1))+abs(at(2));this.t=t;
    if(dt<0||dt>.4||jump>(ride?6:1.1)){this.rest(B);this.out.fill(0);this.left=0;return this.out;}
    if(dt<=0)return this.out;const all=this.left+dt,k=min(4,Math.floor(all/STEP+1e-6));this.left=min(STEP,all-k*STEP);for(let i=1;i<=k;i++)this.step(lerpM(this.M,A,B,i/k),t,air,ride);if(k)this.read(B);return this.out;}
  step(M,t,air,ride){const{n,m,rest,seg,room,pull,skull,floor,reach}=this.d,x=this.x,p=this.p,S=sqrt(M[0]*M[0]+M[4]*M[4]+M[8]*M[8]),K=skull.length,C=this.C||(this.C=new Float32Array(K*3));
    for(let k=0;k<K;k++)for(let c=0;c<3;c++)C[k*3+c]=M[c*4]*skull[k][0]+M[c*4+1]*skull[k][1]+M[c*4+2]*skull[k][2]+M[c*4+3];
    // the weight of the hair is in the way it rests already: what counts is how far down has turned on the head
    const gx=M[1]/S*G,gy=(M[5]/S-1)*G,gz=M[9]/S*G,h=STEP*STEP,mv=ride?1:0,hx=(M[1]-(this.l1??M[1]))*1.6+M[3]-(this.l3??M[3]),hy=(M[5]-(this.l5??M[5]))*1.6+M[7]-(this.l7??M[7]),hz=(M[9]-(this.l9??M[9]))*1.6+M[11]-(this.l11??M[11]);this.l1=M[1];this.l3=M[3];this.l5=M[5];this.l7=M[7];this.l9=M[9];this.l11=M[11];
    for(let g=0;g<n;g++){const w=.75+.5*((g*.618)%1);for(let i=0;i<m;i++){const j=g*m+i,a=j*3,rx=M[0]*rest[a]+M[1]*rest[a+1]+M[2]*rest[a+2]+M[3],ry=M[4]*rest[a]+M[5]*rest[a+1]+M[6]*rest[a+2]+M[7],rz=M[8]*rest[a]+M[9]*rest[a+1]+M[10]*rest[a+2]+M[11];
        if(!i){x[a]=rx;x[a+1]=ry;x[a+2]=rz;continue;}
        if(mv){x[a]+=hx;x[a+1]+=hy;x[a+2]+=hz;p[a]+=hx;p[a+1]+=hy;p[a+2]+=hz;}
        const f=.05*w,gu=1+.5*sin(t*5.1+g*1.7+i*.5),vx=x[a]-p[a],vy=x[a+1]-p[a+1],vz=x[a+2]-p[a+2];p[a]=x[a];p[a+1]=x[a+1];p[a+2]=x[a+2];const q=mv?0:STEP*f*gu;
        let X=x[a]+vx*(1-f)+air[0]*q+gx*h,Y=x[a+1]+vy*(1-f)+air[1]*q+gy*h,Z=x[a+2]+vz*(1-f)+air[2]*q+gz*h;
        const ex_=X-rx,ey_=Y-ry,ez_=Z-rz,s=min(.8,pull[j]*(1+(ex_*ex_+ey_*ey_+ez_*ez_)/(reach[g]*S*S)));X+=(rx-X)*s;Y+=(ry-Y)*s;Z+=(rz-Z)*s;
        for(let r=0;r<2;r++){const ex=X-x[a-3],ey=Y-x[a-2],ez=Z-x[a-1],l=sqrt(ex*ex+ey*ey+ez*ez)||1e-6,u=seg[j]*S/l;X=x[a-3]+ex*u;Y=x[a-2]+ey*u;Z=x[a-1]+ez*u;
          if(!r)for(let k=0;k<K;k++){const dx=X-C[k*3],dy=Y-C[k*3+1],dz=Z-C[k*3+2],R=room[j*K+k]*S,e=dx*dx+dy*dy+dz*dz;if(e<R*R){const z=R/(sqrt(e)||1e-6);X=C[k*3]+dx*z;Y=C[k*3+1]+dy*z;Z=C[k*3+2]+dz*z;}}}
        if(floor){const o=j*4,nx=(M[0]*floor[o]+M[1]*floor[o+1]+M[2]*floor[o+2])/S,ny=(M[4]*floor[o]+M[5]*floor[o+1]+M[6]*floor[o+2])/S,nz=(M[8]*floor[o]+M[9]*floor[o+1]+M[10]*floor[o+2])/S,e=floor[o+3]*S-((X-rx)*nx+(Y-ry)*ny+(Z-rz)*nz);if(e>0){X+=nx*e;Y+=ny*e;Z+=nz*e;}}
        x[a]=X;x[a+1]=Y;x[a+2]=Z;}}}
  // how far every joint is from its rest, on the head
  read(M){const r=this.d.rest,x=this.x,o=this.out,S2=M[0]*M[0]+M[4]*M[4]+M[8]*M[8];for(let i=0;i<r.length;i+=3){const X=x[i]-(M[0]*r[i]+M[1]*r[i+1]+M[2]*r[i+2]+M[3]),Y=x[i+1]-(M[4]*r[i]+M[5]*r[i+1]+M[6]*r[i+2]+M[7]),Z=x[i+2]-(M[8]*r[i]+M[9]*r[i+1]+M[10]*r[i+2]+M[11]);
      o[i]=(M[0]*X+M[4]*Y+M[8]*Z)/S2;o[i+1]=(M[1]*X+M[5]*Y+M[9]*Z)/S2;o[i+2]=(M[2]*X+M[6]*Y+M[10]*Z)/S2;}}
}

// The hair a few steps away: one weight on a spring at the back of the head, and how far the hair is behind when the head turns.
// Writes x, y, z (metres on the head) and an angle to d at to
export function sway(q,d,o,t,to,air,ride){let s=q.sway;const X=d[o+1]*1.60+d[o+3],Y=d[o+5]*1.60+d[o+7],Z=d[o+9]*1.60+d[o+11],yaw=Math.atan2(d[o+2],d[o+10]);
  if(!s)s=q.sway={x:X,y:Y,z:Z,vx:0,vy:0,vz:0,a:yaw,w:0,t};let dt=t-s.t;s.t=t;const S2=d[o]*d[o]+d[o+4]*d[o+4]+d[o+8]*d[o+8];
  if(dt<0||dt>.3||abs(X-s.x)+abs(Z-s.z)+abs(Y-s.y)>.8||ride){Object.assign(s,{x:X,y:Y,z:Z,vx:0,vy:0,vz:0,a:yaw,w:0});d[to]=d[to+1]=d[to+2]=d[to+3]=0;return;}
  for(let k=0,n=min(4,Math.ceil(dt/.017));k<n;k++){const h=dt/n,K=190,D=10;s.vx+=((X-s.x)*K-s.vx*D*.5+(air[0])*1.6+d[o+1]*G)*h;s.vy+=((Y-s.y)*K-s.vy*D*.5+(d[o+5]-1)*G)*h;s.vz+=((Z-s.z)*K-s.vz*D*.5+(air[2])*1.6+d[o+9]*G)*h;s.x+=s.vx*h;s.y+=s.vy*h;s.z+=s.vz*h;
    let e=yaw-s.a;e-=Math.round(e/6.28318)*6.28318;s.w+=(e*230-s.w*13)*h;s.a+=s.w*h;}
  let x=s.x-X,y=s.y-Y,z=s.z-Z;const l=sqrt(x*x+y*y+z*z),c=l>.035?.035/l:1;x*=c;y*=c;z*=c;let e=s.a-yaw;e-=Math.round(e/6.28318)*6.28318;
  d[to]=(d[o]*x+d[o+4]*y+d[o+8]*z)/S2;d[to+1]=(d[o+1]*x+d[o+5]*y+d[o+9]*z)/S2;d[to+2]=(d[o+2]*x+d[o+6]*y+d[o+10]*z)/S2;d[to+3]=max(-.45,min(.45,e));}
