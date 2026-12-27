// Room light, worked out ahead of time (in a worker, see roomlight.js): how much light reaches every place in the rooms of a building,
// from the sky and the sun through its windows, and from there on from wall to wall, past the furniture that stands in the way.
//   bake({pieces, rooms, doors, sun, sunC, up, side, gnd, h, rays}) -> {n:[x,y,z], lo, h, a, b, mean}
// a, b: half floats, four to a point of the grid. a = light from all around (rgb) and whether the point is in the open (0 inside a
// wall); b = where it comes from (a direction, its length how one-sided it is) and how open the place is. All but the last number of a
// are multiplied by it, so the graphics card can blend between points and leave out those that lie in a wall.
import {lin,rot} from './lod.js';
const {min,max,abs,sqrt,floor,ceil,PI,cos,sin}=Math,cl=(v,a=0,b=1)=>v<a?a:v>b?b:v;
const F32=new Float32Array(1),I32=new Int32Array(F32.buffer);
export function half(v){if(!(v>6e-5||v<-6e-5))return 0;F32[0]=v;const x=I32[0];return(x>>16&0x8000)|min(0x7bff,((x&0x7fffffff)>>13)-0x1c000);}

// what stops light, in blocks of v metres: 0 air, else a number in the list of colours
function solid(o,v){
  const R=o.rooms,lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const r of R)for(let k=0;k<3;k++){lo[k]=min(lo[k],r.min[k]);hi[k]=max(hi[k],r.max[k]);}
  const A=lo.map((q,k)=>q-(k===1?.5:1.6)),Z=hi.map((q,k)=>q+(k===1?.7:1.6)),n=A.map((a,k)=>ceil((Z[k]-a)/v)),G=new Uint8Array(n[0]*n[1]*n[2]),C=[[0,0,0,0]],by=new Map();
  const id=(c,t)=>{const k=c+t;let i=by.get(k);if(i===undefined){if(C.length>250)return 1;i=C.length;C.push([...lin(c).map(q=>min(.82,q*.9)),t]);by.set(k,i);}return i;};
  const put=(p,s,r,ci,co)=>{const m=rot(r),h=s.map(q=>max(q/2,v*.5001)),e=[0,1,2].map(k=>abs(m[k])*h[0]+abs(m[k+3])*h[1]+abs(m[k+6])*h[2]),a=[0,1,2].map(k=>max(0,floor((p[k]-e[k]-A[k])/v))),b=[0,1,2].map(k=>min(n[k]-1,floor((p[k]+e[k]-A[k])/v)));
    for(let z=a[2];z<=b[2];z++)for(let y=a[1];y<=b[1];y++)for(let x=a[0];x<=b[0];x++){const dx=A[0]+(x+.5)*v-p[0],dy=A[1]+(y+.5)*v-p[1],dz=A[2]+(z+.5)*v-p[2];if(abs(dx*m[0]+dy*m[1]+dz*m[2])>h[0]||abs(dx*m[3]+dy*m[4]+dz*m[5])>h[1]||abs(dx*m[6]+dy*m[7]+dz*m[8])>h[2])continue;const i=(z*n[1]+y)*n[0]+x;G[i]=ci;}};
  o.pieces.forEach(p=>{if(p.g)return;const s=p.s.slice().sort((a,b)=>b-a);if(s[1]<.2||s[0]*s[1]<.07||p.p.some((q,k)=>q+s[0]<A[k]||q-s[0]>Z[k]))return;
    const lb=(p.lb||0)&15,t=lb===5?.35:lb===4&&s[2]<.09?.12:0,k=p.k==='cyl'||p.k==='cone'||p.k==='sph'?.84:1;put(p.p,[p.s[0]*k,p.s[1],p.s[2]*k],p.r,id(p.c||'#b0a898',t));});
  for(const d of o.doors||[]){const y=d.yaw||0;put([d.p[0]+cos(y)*d.w/2,d.p[1]+d.h/2,d.p[2]-sin(y)*d.w/2],[d.w,d.h,.05],[0,y,0],id(d.c||'#6b4a33',0));}
  return{G,C,n,A,v,lo,hi};}

// n even directions in each of 27 sets that lie between one another: a block of 3 x 3 x 3 points looks in 27 n different ones, and blur() lets
// each point have a share of them all
function directions(n,sets){const o=[];for(let s=0;s<sets;s++){const d=new Float32Array(n*3),j=s/sets,t=s*2.399963*.37;for(let i=0;i<n;i++){const y=1-2*(i+(j*7.13%1))/n,r=sqrt(max(0,1-y*y)),a=i*2.399963+t+j*6.283;d[i*3]=r*cos(a);d[i*3+1]=y;d[i*3+2]=r*sin(a);}o.push(d);}return o;}

export function bake(o){
  let v=.1;const S0=[0,1,2].map(k=>max(...o.rooms.map(r=>r.max[k]))-min(...o.rooms.map(r=>r.min[k])));v=max(v,Math.cbrt((S0[0]+3.2)*(S0[1]+1.2)*(S0[2]+3.2)/1.6e6));
  const{G,C,n:N,A,lo,hi}=solid(o,v),nx=N[0],ny=N[1],nz=N[2],iv=1/v,nxy=nx*ny,sun=o.sun,sunOn=sun[1]>.03&&o.sunC[0]>0;
  const alb=new Float32Array(C.length*3),thr=new Float32Array(C.length);C.forEach((c,i)=>{alb.set(c.slice(0,3),i*3);thr[i]=c[3];});
  const side=sunOn?new Uint8Array(G.length):null; // does the sun reach this block? 1 no, 2 yes
  let hx=0,hy=0,hz=0,hn=0,hs=0,hi_=0,seed=1; // where the last ray ended: the block before the wall, which way the wall looks, what it is
  const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
  // how many blocks one can go from here in any direction before anything can be met
  const free=new Uint8Array(G.length);{for(let i=0;i<G.length;i++)free[i]=G[i]?0:255;const go=(z0,z1,d)=>{for(let z=z0;z!==z1;z+=d)for(let y=d>0?0:ny-1;y>=0&&y<ny;y+=d)for(let x=d>0?0:nx-1;x>=0&&x<nx;x+=d){const i=z*nxy+y*nx+x;let m=free[i];if(!m)continue;
    const X0=x>0,X1=x<nx-1;const at=j=>{let q=free[j];if(q<m)m=q;if(X0&&(q=free[j-1])<m)m=q;if(X1&&(q=free[j+1])<m)m=q;};m--;if(d>0?X0:X1){const q=free[i-d];if(q<m)m=q;}const py=y-d>=0&&y-d<ny,pz=z-d>=0&&z-d<nz;if(py)at(i-d*nx);if(pz){const k=i-d*nxy;at(k);if(y>0)at(k-nx);if(y<ny-1)at(k+nx);}free[i]=min(free[i],m+1);}};go(0,nz,1);go(nz-1,-1,-1);}
  // walks through the blocks; true when something was hit
  function cast(px,py,pz,dx,dy,dz){let x=floor(px),y=floor(py),z=floor(pz);const sx=dx>0?1:-1,sy=dy>0?1:-1,sz=dz>0?1:-1,tx=dx?abs(1/dx):1e9,ty=dy?abs(1/dy):1e9,tz=dz?abs(1/dz):1e9,big=min(tx,ty,tz);let ax=dx?(dx>0?x+1-px:px-x)*tx:1e9,ay=dy?(dy>0?y+1-py:py-y)*ty:1e9,az=dz?(dz>0?z+1-pz:pz-z)*tz:1e9,skip=0;
    for(;;){let a,t;if(ax<ay&&ax<az){x+=sx;if(x<0||x>=nx)return false;t=ax;ax+=tx;a=0;}else if(ay<az){y+=sy;if(y<0||y>=ny)return false;t=ay;ay+=ty;a=1;}else{z+=sz;if(z<0||z>=nz)return false;t=az;az+=tz;a=2;}
      const j=(z*ny+y)*nx+x,g=G[j];if(!g){skip=0;const f=free[j];if(f>3){t+=(f-1.01)*big;const X=px+dx*t,Y=py+dy*t,Z=pz+dz*t;x=floor(X);y=floor(Y);z=floor(Z);if(x<0||y<0||z<0||x>=nx||y>=ny||z>=nz)return false;ax=dx?t+(dx>0?x+1-X:X-x)*tx:1e9;ay=dy?t+(dy>0?y+1-Y:Y-y)*ty:1e9;az=dz?t+(dz>0?z+1-Z:Z-z)*tz:1e9;}continue;}if(g===skip)continue;if(thr[g]>0&&rnd()<thr[g]){skip=g;continue;}
      hi_=g;hn=a;hs=a===0?-sx:a===1?-sy:-sz;hx=x;hy=y;hz=z;return true;}}
  const sees=()=>{const x=hx+(hn===0?hs:0),y=hy+(hn===1?hs:0),z=hz+(hn===2?hs:0);if(x<0||y<0||z<0||x>=nx||y>=ny||z>=nz)return 0;const i=z*nxy+y*nx+x;if(!side[i]){const a=hx,b=hy,c=hz,d=hn,e=hs,g=hi_;let s=0;for(let k=0;k<4;k++)if(!cast(x+.3+.4*(k&1),y+.5,z+.3+.4*(k>>1),sun[0],sun[1],sun[2]))s++;side[i]=1+s*32;hx=a;hy=b;hz=c;hn=d;hs=e;hi_=g;}return(side[i]-1)/128;};
  const inRoom=(x,y,z)=>{for(const r of o.rooms)if(x>r.min[0]-.03&&x<r.max[0]+.03&&y>r.min[1]-.03&&y<r.max[1]+.03&&z>r.min[2]-.03&&z<r.max[2]+.03)return 1;return 0;};
  const make=h=>{const n=[0,1,2].map(k=>max(2,ceil((hi[k]-lo[k])/h)+1)),o0=[0,1,2].map(k=>(lo[k]+hi[k])/2-(n[k]-1)*h/2),m=n[0]*n[1]*n[2],q={h,n,o:o0,m,D:new Float32Array(m*7),ok:new Uint8Array(m)};
    for(let z=0,i=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++,i++){const X=o0[0]+x*h,Y=o0[1]+y*h,Z=o0[2]+z*h;if(!inRoom(X,Y,Z))continue;const g=(floor((Z-A[2])*iv)*ny+floor((Y-A[1])*iv))*nx+floor((X-A[0])*iv);if(!G[g]||thr[G[g]]>0)q.ok[i]=1;}return q;};
  const up=o.up,sd=o.side,gd=o.gnd,sc=o.sunC;
  // light from everywhere at each point of q; from: the field that says how bright the walls are already
  function gather(q,from,rays){const D=directions(rays,27),{n,o:o0,h}=q;const fn=from?.n,fo=from?.o,fh=from&&1/from.h,fD=from?.D;
    for(let z=0,i=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++,i++){if(!q.ok[i]||q.near&&!q.near[i])continue;const px=(o0[0]+x*h-A[0])*iv,py=(o0[1]+y*h-A[1])*iv,pz=(o0[2]+z*h-A[2])*iv,d=D[x%3+y%3*3+z%3*9];seed=i%2147480000+1;
      let r=0,g=0,b=0,lx=0,ly=0,lz=0,open=0;
      for(let k=0;k<rays;k++){const dx=d[k*3],dy=d[k*3+1],dz=d[k*3+2];let R,Gr,B;
        if(!cast(px,py,pz,dx,dy,dz)){if(dy>0){const t=sqrt(dy),f=dy<.25?.55+1.8*dy:1;R=(sd[0]+(up[0]-sd[0])*t)*f;Gr=(sd[1]+(up[1]-sd[1])*t)*f;B=(sd[2]+(up[2]-sd[2])*t)*f;}else{R=gd[0];Gr=gd[1];B=gd[2];}open++;}
        else{const c=hi_*3,far=abs(hx+.5-px)+abs(hy+.5-py)+abs(hz+.5-pz);open+=min(1,far*v/1.1);let e0=0,e1=0,e2=0;
          if(from){const nxn=hn===0?hs:0,nyn=hn===1?hs:0,nzn=hn===2?hs:0,qx=cl(((hx+.5+nxn*1.6)*v+A[0]-fo[0])*fh+.5,0,fn[0]-.01)|0,qy=cl(((hy+.5+nyn*1.6)*v+A[1]-fo[1])*fh+.5,0,fn[1]-.01)|0,qz=cl(((hz+.5+nzn*1.6)*v+A[2]-fo[2])*fh+.5,0,fn[2]-.01)|0,j=((qz*fn[1]+qy)*fn[0]+qx)*7,l=max(.15,1+2*(fD[j+3]*nxn+fD[j+4]*nyn+fD[j+5]*nzn));e0=fD[j]*l;e1=fD[j+1]*l;e2=fD[j+2]*l;}
          if(sunOn){const nl=sun[hn]*hs;if(nl>0){const s=sees()*nl;if(s>0){e0+=sc[0]*s;e1+=sc[1]*s;e2+=sc[2]*s;}}}
          R=alb[c]*e0;Gr=alb[c+1]*e1;B=alb[c+2]*e2;}
        r+=R;g+=Gr;b+=B;const L=R*.3+Gr*.6+B*.1;lx+=L*dx;ly+=L*dy;lz+=L*dz;}
      const w=1/rays,j=i*7,L=max(1e-9,r*.3+g*.6+b*.1);q.D[j]=r*w;q.D[j+1]=g*w;q.D[j+2]=b*w;q.D[j+3]=lx/L;q.D[j+4]=ly/L;q.D[j+5]=lz/L;q.D[j+6]=open*w;}
    }
  // smooths between neighbours in the open, k times; full: fill the points in walls from beside them
  function blur(q,k){const{n,ok,m}=q,st=[1,n[0],n[0]*n[1]];for(let t=0;t<k;t++)for(let a=0;a<3;a++){const s=st[a],E=new Float32Array(q.D);for(let i=0;i<m;i++){if(!ok[i])continue;const c=a===0?i%n[0]:a===1?floor(i/n[0])%n[1]:floor(i/st[2]),l=c>0&&ok[i-s],r=c<n[a]-1&&ok[i+s];if(!l&&!r)continue;const o=t?2:1,w=1/(o+(l?1:0)+(r?1:0));for(let e=0;e<7;e++){const j=i*7+e;E[j]=(q.D[j]*o+(l?q.D[j-s*7]:0)+(r?q.D[j+s*7]:0))*w;}}q.D=E;}}
  function fill(q,steps){const{n,m}=q,st=[1,n[0],n[0]*n[1]],has=q.ok.slice();for(let t=0;t<steps;t++){const now=[];for(let i=0;i<m;i++){if(has[i])continue;let c=0;const s=[0,0,0,0,0,0,0];for(let a=0;a<3;a++){const p=a===0?i%n[0]:a===1?floor(i/n[0])%n[1]:floor(i/st[2]);for(const g of[-1,1]){if(g<0?p<1:p>=n[a]-1)continue;const j=i+g*st[a];if(!has[j])continue;c++;for(let e=0;e<7;e++)s[e]+=q.D[j*7+e];}}if(c){for(let e=0;e<7;e++)q.D[i*7+e]=s[e]/c;now.push(i);}}for(const i of now)has[i]=1;if(!now.length)break;}}
  const vol=(hi[0]-lo[0])*(hi[1]-lo[1])*(hi[2]-lo[2]),h=o.h||max(.125,Math.cbrt(vol/(o.most||15e4)));
  const c0=make(h*2.2);let last=null;const R=o.rays||48;
  for(let k=0;k<3;k++){const q=k?{...c0,D:new Float32Array(c0.m*7)}:c0;gather(q,last,k===2?128:k?48:96);blur(q,k===2?2:1);fill(q,2);last=q;}
  // in the middle of a room light changes slowly: only points close to something are worked out for themselves, the others are taken from the coarse grid
  const q=make(h);{q.near=new Uint8Array(q.m);const n=q.n,E=last.D,m=last.n,k=1/last.h,r=min(3,ceil(h*1.6*iv));for(let z=0,i=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++,i++){if(!q.ok[i])continue;const X=q.o[0]+x*h,Y=q.o[1]+y*h,Z=q.o[2]+z*h;if(free[(floor((Z-A[2])*iv)*ny+floor((Y-A[1])*iv))*nx+floor((X-A[0])*iv)]<=r){q.near[i]=1;continue;}
    const u=cl((X-last.o[0])*k,0,m[0]-1.001),w=cl((Y-last.o[1])*k,0,m[1]-1.001),t=cl((Z-last.o[2])*k,0,m[2]-1.001),a=u|0,b=w|0,c=t|0,fu=u-a,fw=w-b,ft=t-c;for(let e=0;e<8;e++){const g=((c+(e>>2))*m[1]+b+(e>>1&1))*m[0]+a+(e&1),f=(e&1?fu:1-fu)*(e>>1&1?fw:1-fw)*(e>>2?ft:1-ft);for(let l=0;l<7;l++)q.D[i*7+l]+=E[g*7+l]*f;}}}
  gather(q,last,R);blur(q,2);fill(q,2);
  // Film and eyes even out what real rooms are like, where a corner gets a hundredth of what the window sill does: the range is
  // narrowed round the average, and a dark house comes out only somewhat darker than a bright one
  let s=0,c=0;const lum=(D,j)=>D[j]*.21+D[j+1]*.72+D[j+2]*.07;for(let i=0;i<q.m;i++)if(q.ok[i]){s+=Math.log(lum(q.D,i*7)+1e-6);c++;}const mid=c?Math.exp(s/c):1,ref=lum(sd,0),to=.8*ref*Math.pow(max(1e-3,mid/ref)/.02,.3),pw=o.soft??.5;
  for(let i=0;i<q.m;i++){const j=i*7,l=lum(q.D,j)+1e-6,k=to/mid*Math.pow(l/mid,pw-1);for(let e=0;e<3;e++)q.D[j+e]=(q.D[j+e]*.62+l*.38)*k;}s=c=0; // white walls look white to the eye, even in light that came off a wooden floor
  const a=new Uint16Array(q.m*4),b=new Uint16Array(q.m*4);for(let i=0;i<q.m;i++){const w=q.ok[i]?1:.015,j=i*7,k=i*4,D=q.D;if(q.ok[i]){s+=lum(D,j);c++;}for(let e=0;e<3;e++){a[k+e]=half(D[j+e]*w);b[k+e]=half(D[j+3+e]*w);}a[k+3]=half(w);b[k+3]=half(D[j+6]*w);}
  return{n:q.n,lo:q.o,h,a,b,mean:c?s/c:0};}
