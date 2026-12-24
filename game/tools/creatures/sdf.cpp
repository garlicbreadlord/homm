// Bodies as blended round cones and ellipsoids: distance, bones, materials, surface nets and shade. Built and called by gen.py
#include <cmath>
#include <vector>
#include <algorithm>
#include <unordered_map>
#include <cstdint>
using namespace std;
struct V{float x,y,z;};
static inline V operator+(V a,V b){return{a.x+b.x,a.y+b.y,a.z+b.z};}
static inline V operator-(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}
static inline V operator*(V a,float s){return{a.x*s,a.y*s,a.z*s};}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline float len(V a){return sqrtf(dot(a,a));}
static inline float cl(float v,float a=0,float b=1){return v<a?a:v>b?b:v;}
// type 0 round cone a ra b rb, 1 ellipsoid centre a radii b with rotation m; op 0 add, 1 cut, 2 add after the cuts
struct P{float type;V a;float ra;V b;float rb;V n;float f;float k;float mat;float b0,b1;float op;float m[9];};
static const P*G;static int N,NB_;static const int*PAR;static const float*DT;static int NM;static vector<float>BR;static vector<V>BC;
static inline float h3(int x,int y,int z){uint32_t h=x*374761393u+y*668265263u+z*2147483647u*3u;h=(h^(h>>13))*1274126177u;h^=h>>16;return(h&0xffffff)/16777215.f;}
static float vn(V p){float fx=floorf(p.x),fy=floorf(p.y),fz=floorf(p.z);int x=fx,y=fy,z=fz;float u=p.x-fx,v=p.y-fy,w=p.z-fz;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);w=w*w*w*(w*(w*6-15)+10);
 auto L=[](float a,float b,float t){return a+(b-a)*t;};return L(L(L(h3(x,y,z),h3(x+1,y,z),u),L(h3(x,y+1,z),h3(x+1,y+1,z),u),v),L(L(h3(x,y,z+1),h3(x+1,y,z+1),u),L(h3(x,y+1,z+1),h3(x+1,y+1,z+1),u),v),w)*2-1;}
// two lattices, both askew, laid over each other: one alone shows as a chequer on large smooth skin
static float vq(V p){V a={p.x*.36f+p.y*.48f-p.z*.80f,-p.x*.80f+p.y*.60f,p.x*.48f+p.y*.64f+p.z*.60f},b={p.x*0.66f+p.y*-0.14f+p.z*0.74f+31.7f,p.x*0.55f+p.y*0.76f+p.z*-0.34f+5.3f,p.x*-0.52f+p.y*0.63f+p.z*0.57f+12.9f};return(vn(a)+vn(b))*.74f;}
static float fbm(V p,int o){float s=0,a=.5;for(int i=0;i<o;i++){s+=a*vq(p);p={(p.x*.8f-p.z*.6f)*2.03f+17.1f,p.y*2.03f+3.7f,(p.x*.6f+p.z*.8f)*2.03f+9.2f};a*=.5;}return s;}
static float cell(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);float a=9,b=9;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){int x=X+i,y=Y+j,z=Z+k;V c={x+h3(x,y,z),y+h3(x+91,y,z),z+h3(x,y+57,z)};V q=c-p;float d=dot(q,q);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrtf(b)-sqrtf(a);}
static float prim(const P&g,V p,float*t){
 if(g.type>.5){V q=p-g.a;V l={q.x*g.m[0]+q.y*g.m[3]+q.z*g.m[6],q.x*g.m[1]+q.y*g.m[4]+q.z*g.m[7],q.x*g.m[2]+q.y*g.m[5]+q.z*g.m[8]};V a={l.x/g.b.x,l.y/g.b.y,l.z/g.b.z},b={a.x/g.b.x,a.y/g.b.y,a.z/g.b.z};float k0=len(a),k1=len(b);*t=.5;return k1<1e-6?-min(g.b.x,min(g.b.y,g.b.z)):k0*(k0-1)/k1;}
 V q=p-g.a,B=g.b-g.a;float sc=1;if(g.f!=1){float c=dot(q,g.n);q=q+g.n*(c/g.f-c);float cb=dot(B,g.n);B=B+g.n*(cb/g.f-cb);sc=min(g.f,1.f);}
 float l2=dot(B,B),rr=g.ra-g.rb,a2=l2-rr*rr,il=1/max(l2,1e-9f);float y=dot(q,B),z=y-l2;V x=q*l2-B*y;float x2=dot(x,x),y2=y*y*l2,z2=z*z*l2;*t=cl(y*il);float s=rr>0?1:rr<0?-1:0,k=s*rr*rr*x2,d;
 if((z>0?1:-1)*a2*z2>k)d=sqrtf(x2+z2)*il-g.rb;else if((y>0?1:-1)*a2*y2<k)d=sqrtf(x2+y2)*il-g.ra;else d=(sqrtf(x2*a2*il)+y*rr)*il-g.ra;
 if(sc<1){V gq=q*1.f;float m=len(gq);if(m>1e-6){float c=dot(gq,g.n)/m;d*=sqrtf(1/(1+c*c*(1/(g.f*g.f)-1)));}}return d;}
static inline float smin(float a,float b,float k,float*h){if(k<=1e-6){*h=b<a?1:0;return min(a,b);}float q=cl(.5f+.5f*(a-b)/k);*h=q;return a+(b-a)*q-k*q*(1-q);}
struct R{float d;float mat[8];V ax;float dt;};
// full: also materials and the direction of the nearest part
static float detail(V p,const float*mw,V ax){float s=0;for(int m=0;m<NM;m++){float w=mw[m];if(w<.02)continue;const float*D=DT+m*14;float q=0;float al=dot(p,ax);
  if(D[0]!=0){V a=p-ax*(al*.88f);q+=D[0]*fbm(a*D[1],3);}            // fibres along the limb
  if(D[2]!=0){float wa=fbm(p*(D[3]*.31f),2)*1.5f;V a=ax*(al*D[3]+wa)+(p-ax*al)*(D[3]*.30f)+V{5.3f+wa,1.7f,9.1f};a={a.x*.8f+a.y*.6f,a.y*.8f-a.x*.6f+a.z*.35f,a.z};float n=vq(a);q-=D[2]*powf(1-fabsf(n),4);} // folds across it
  if(D[4]!=0)q+=D[4]*fbm(p*D[5],4);
  if(D[6]!=0){float n=vn(p*D[7]);q-=D[6]*max(0.f,n)*n;}
  if(D[8]!=0){V a=p*D[9];a=a+V{fbm(a*.7f,2),fbm(a*.7f+V{9,1,3},2),fbm(a*.7f+V{2,8,5},2)}*1.2f;float n=1-fabsf(vn(a));q+=D[8]*powf(n,9);} // veins
  if(D[10]!=0){float c=cell(p*D[11]);q-=D[10]*(1-cl(c*D[12]));}       // scales, cracks
  s+=w*q;}return s;}
static R ev(V p,bool full,float cull=1e9){R r;float d=1e3;for(float&m:r.mat)m=0;V ax={0,0,0};float aw=0;for(int o=0;o<3;o++)for(int i=0;i<N;i++){const P&g=G[i];if((int)g.op!=o)continue;V q=p-BC[i];float lb=len(q)-BR[i];if(o!=1){if(lb>d+g.k)continue;}else if(-lb<d-g.k)continue;float t,e=prim(g,p,&t),h;
   if(o==1){d=-smin(-d,e,g.k,&h);if(full){for(int m=0;m<8;m++)r.mat[m]*=1-h;r.mat[(int)g.mat]+=h;}}
   else{d=smin(d,e,g.k,&h);if(full){for(int m=0;m<8;m++)r.mat[m]*=1-h;r.mat[(int)g.mat]+=h;V b=g.type>.5?V{g.m[1],g.m[4],g.m[7]}:g.b-g.a;float l=len(b);if(l>1e-6)b=b*(1/l);if(dot(b,ax)<0)b=b*-1.f;ax=ax*(1-h)+b*h;}}}
 r.d=d;r.dt=0;if(full){float l=len(ax);r.ax=l>1e-5?ax*(1/l):V{0,1,0};}return r;}
static float fd(V p,bool dt){R r=ev(p,dt);if(dt){r.dt=detail(p,r.mat,r.ax);return r.d-r.dt;}return r.d;}
static V grad(V p,float e,bool dt){float a=fd({p.x+e,p.y-e,p.z-e},dt),b=fd({p.x-e,p.y-e,p.z+e},dt),c=fd({p.x-e,p.y+e,p.z-e},dt),d=fd({p.x+e,p.y+e,p.z+e},dt);return{(a-b-c+d)/(4*e),(-a-b+c+d)/(4*e),(-a+b-c+d)/(4*e)};}
static vector<V>vs;static vector<int>ix;
extern "C"{
void setup(const float*prims,int n,const int*par,int nb,const float*dt,int nm){static vector<P>S;S.assign((const P*)prims,(const P*)prims+n);G=S.data();N=n;static vector<int>pp;pp.assign(par,par+nb);PAR=pp.data();NB_=nb;static vector<float>dd;dd.assign(dt,dt+nm*14);DT=dd.data();NM=nm;BC.resize(n);BR.resize(n);
 for(int i=0;i<n;i++){const P&g=G[i];if(g.type>.5){BC[i]=g.a;BR[i]=max(g.b.x,max(g.b.y,g.b.z));}else{BC[i]=(g.a+g.b)*.5f;BR[i]=len(g.b-g.a)*.5f+max(g.ra,g.rb)*max(1.f,g.f);}}}
// surface nets over a box, only where the surface is near
int nets(const float*lo,const float*hi,float h,int det,int*nv){const int B=8;int nx=ceil((hi[0]-lo[0])/h/B),ny=ceil((hi[1]-lo[1])/h/B),nz=ceil((hi[2]-lo[2])/h/B);int X=nx*B+1,Y=ny*B+1,Z=nz*B+1;vector<float>F((size_t)X*Y*Z,1);auto id=[&](int x,int y,int z){return((size_t)z*Y+y)*X+x;};
 #pragma omp parallel for schedule(dynamic) collapse(3)
 for(int a=0;a<nz;a++)for(int b=0;b<ny;b++)for(int c=0;c<nx;c++){V m={lo[0]+(c+.5f)*B*h,lo[1]+(b+.5f)*B*h,lo[2]+(a+.5f)*B*h};float d=fd(m,false);if(fabsf(d)>B*h*2.2f+.05f){if(d<0)for(int k=0;k<=B;k++)for(int j=0;j<=B;j++)for(int i=0;i<=B;i++)F[id(c*B+i,b*B+j,a*B+k)]=-1;continue;}
   for(int k=0;k<=B;k++)for(int j=0;j<=B;j++)for(int i=0;i<=B;i++)F[id(c*B+i,b*B+j,a*B+k)]=fd({lo[0]+(c*B+i)*h,lo[1]+(b*B+j)*h,lo[2]+(a*B+k)*h},det);}
 vs.clear();ix.clear();unordered_map<size_t,int>M;
 for(int z=0;z<Z-1;z++)for(int y=0;y<Y-1;y++)for(int x=0;x<X-1;x++){float c[8];int s=0;for(int i=0;i<8;i++){c[i]=F[id(x+(i&1),y+(i>>1&1),z+(i>>2))];s+=c[i]<0;}if(!s||s==8)continue;V q={0,0,0};int n=0;static const int E[12][2]={{0,1},{2,3},{4,5},{6,7},{0,2},{1,3},{4,6},{5,7},{0,4},{1,5},{2,6},{3,7}};for(auto&e:E){float a=c[e[0]],b=c[e[1]];if((a<0)==(b<0))continue;float t=a/(a-b);V A={float(e[0]&1),float(e[0]>>1&1),float(e[0]>>2)},C={float(e[1]&1),float(e[1]>>1&1),float(e[1]>>2)};q=q+A+(C-A)*t;n++;}
   M[id(x,y,z)]=vs.size();vs.push_back({lo[0]+(x+q.x/n)*h,lo[1]+(y+q.y/n)*h,lo[2]+(z+q.z/n)*h});}
 auto quad=[&](size_t a,size_t b,size_t c,size_t d,bool f){int A=M[a],Bq=M[b],C=M[c],D=M[d];if(f){swap(Bq,D);}ix.insert(ix.end(),{A,Bq,C,A,C,D});};
 for(int z=1;z<Z-1;z++)for(int y=1;y<Y-1;y++)for(int x=1;x<X-1;x++){float o=F[id(x,y,z)];float a=F[id(x+1,y,z)],b=F[id(x,y+1,z)],c=F[id(x,y,z+1)];
   if((o<0)!=(a<0))quad(id(x,y-1,z-1),id(x,y,z-1),id(x,y,z),id(x,y-1,z),!(o<0));
   if((o<0)!=(b<0))quad(id(x-1,y,z-1),id(x-1,y,z),id(x,y,z),id(x,y,z-1),!(o<0));
   if((o<0)!=(c<0))quad(id(x-1,y-1,z),id(x,y-1,z),id(x,y,z),id(x-1,y,z),!(o<0));}
 *nv=vs.size();return ix.size();}
void take(float*v,int*i){copy((float*)vs.data(),(float*)vs.data()+vs.size()*3,v);copy(ix.begin(),ix.end(),i);}
// pull points on to the surface; at most mx metres
void project(float*p,int n,float mx,int det){
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<n;i++){V o={p[i*3],p[i*3+1],p[i*3+2]},q=o;for(int k=0;k<5;k++){float d=fd(q,det);V g=grad(q,.002f,det);float l=dot(g,g);if(l<1e-6)break;V s=g*(-d/max(l,.25f));q=q+s;V t=q-o;float m=len(t);if(m>mx)q=o+t*(mx/m);if(fabsf(d)<2e-4)break;}p[i*3]=q.x;p[i*3+1]=q.y;p[i*3+2]=q.z;}}
void normals(const float*p,int n,float e,int det,float*o){
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<n;i++){V g=grad({p[i*3],p[i*3+1],p[i*3+2]},e,det);float l=len(g);if(l<1e-6)l=1;o[i*3]=g.x/l;o[i*3+1]=g.y/l;o[i*3+2]=g.z/l;}}
// materials (8), detail height, axis
void info(const float*p,int n,float*mat,float*ht,float*axis){
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<n;i++){V q={p[i*3],p[i*3+1],p[i*3+2]};R r=ev(q,true);for(int m=0;m<8;m++)mat[i*8+m]=r.mat[m];ht[i]=detail(q,r.mat,r.ax);axis[i*3]=r.ax.x;axis[i*3+1]=r.ax.y;axis[i*3+2]=r.ax.z;}}
void ao(const float*p,const float*nr,int n,float rad,float*o){
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<n;i++){V q={p[i*3],p[i*3+1],p[i*3+2]},m={nr[i*3],nr[i*3+1],nr[i*3+2]};float s=0,w=0;for(int k=1;k<=5;k++){float h=rad*k*k/25;float d=fd(q+m*h,false),c=1.f/(1+k*.35f);s+=c*cl((h-d)/h);w+=c;}V a=fabsf(m.y)<.9?V{0,1,0}:V{1,0,0};V t={a.y*m.z-a.z*m.y,a.z*m.x-a.x*m.z,a.x*m.y-a.y*m.x};t=t*(1/len(t));V b={m.y*t.z-m.z*t.y,m.z*t.x-m.x*t.z,m.x*t.y-m.y*t.x};float s2=0;for(int k=0;k<6;k++){float an=k*1.0472f;V d=t*(cosf(an)*.8f)+b*(sinf(an)*.8f)+m*.6f;for(float h:{rad*.25f,rad*.7f})s2+=cl((h*.6f-fd(q+d*h,false))/(h*.6f))/12;}
  o[i]=cl(1-.75f*s/w)*cl(1-.8f*s2);}}
// four strongest bones: nearness of each bone's flesh, only relatives of the nearest
void skin(const float*p,int n,float wd,int*bi,float*bw){
 #pragma omp parallel for schedule(dynamic,256)
 for(int i=0;i<n;i++){V q={p[i*3],p[i*3+1],p[i*3+2]};vector<float>D(NB_,1e3);for(int j=0;j<N;j++){const P&g=G[j];if(g.op==1)continue;float t,d=prim(g,q,&t);int a=g.b0,b=g.b1;if(b<0||b==a)D[a]=min(D[a],d);else{D[a]=min(D[a],d+wd*cl(t*2-1)*1.f);D[b]=min(D[b],d+wd*cl(1-t*2)*1.f);}}
  int m=min_element(D.begin(),D.end())-D.begin();vector<pair<float,int>>W;for(int b=0;b<NB_;b++){bool rel=b==m||PAR[b]==m||PAR[m]==b||(PAR[m]>=0&&PAR[PAR[m]]==b)||(PAR[b]>=0&&PAR[PAR[b]]==m);if(!rel)continue;float w=cl(1-(D[b]-D[m])/wd);if(w>0)W.push_back({-w*w,b});}sort(W.begin(),W.end());float s=0;for(int k=0;k<4;k++){bi[i*4+k]=k<(int)W.size()?W[k].second:0;bw[i*4+k]=k<(int)W.size()?-W[k].first:0;s+=bw[i*4+k];}for(int k=0;k<4;k++)bw[i*4+k]/=s;}}
void noise(const float*p,int n,float f,int oct,float*o){
 #pragma omp parallel for
 for(int i=0;i<n;i++)o[i]=fbm(V{p[i*3],p[i*3+1],p[i*3+2]}*f,oct);}
}
