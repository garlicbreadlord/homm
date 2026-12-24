// Fewer triangles: corners move onto a neighbour, cheapest first (quadric error), never flipping a face nor folding the surface.
// g++ -O2 -shared -fPIC -o thin.so thin.cpp
#include <vector>
#include <queue>
#include <cmath>
#include <algorithm>
#include <set>
using namespace std;typedef double D;
struct V{D x,y,z;};static V sub(V a,V b){return{a.x-b.x,a.y-b.y,a.z-b.z};}static V cr(V a,V b){return{a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}static D dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static D ln(V a){return sqrt(dt(a,a));}
struct Q{D a[10]={0};void pl(V n,D d,D w){D v[4]={n.x,n.y,n.z,d};int k=0;for(int i=0;i<4;i++)for(int j=i;j<4;j++)a[k++]+=w*v[i]*v[j];}void add(const Q&o){for(int i=0;i<10;i++)a[i]+=o.a[i];}D at(V p){return a[0]*p.x*p.x+2*a[1]*p.x*p.y+2*a[2]*p.x*p.z+2*a[3]*p.x+a[4]*p.y*p.y+2*a[5]*p.y*p.z+2*a[6]*p.y+a[7]*p.z*p.z+2*a[8]*p.z+a[9];}};
extern "C" int thin(int nv,const D*vp,const D*wt,const unsigned char*lock,int nf,int*F,int target){
 vector<V>P(nv);for(int i=0;i<nv;i++)P[i]={vp[i*3],vp[i*3+1],vp[i*3+2]};vector<Q>q(nv);vector<vector<int>>T(nv);vector<char>dead(nf,0);vector<int>ver(nv,0);int live=nf;
 auto N=[&](int a,int b,int c){return cr(sub(P[b],P[a]),sub(P[c],P[a]));};
 for(int f=0;f<nf;f++){int*t=F+f*3;V n=N(t[0],t[1],t[2]);D l=ln(n);if(l>1e-14){n={n.x/l,n.y/l,n.z/l};for(int k=0;k<3;k++)q[t[k]].pl(n,-dt(n,P[t[0]]),l*wt[t[k]]);}for(int k=0;k<3;k++)T[t[k]].push_back(f);}
 auto has=[&](int f,int v){return F[f*3]==v||F[f*3+1]==v||F[f*3+2]==v;};
 vector<char>edge(nv,0);for(int v=0;v<nv;v++)for(int f:T[v])for(int k=0;k<3;k++){int u=F[f*3+k];if(u==v)continue;int c=0;for(int g:T[v])if(has(g,u))c++;if(c==1){edge[v]=1;V e=sub(P[u],P[v]),n=N(F[f*3],F[f*3+1],F[f*3+2]);V m=cr(e,n);D l=ln(m);if(l>1e-16){m={m.x/l,m.y/l,m.z/l};q[v].pl(m,-dt(m,P[v]),dt(e,e)*6*wt[v]);}}}
 struct E{D c;int a,b,va,vb;bool operator<(const E&o)const{return c>o.c;}};priority_queue<E>H;
 auto push=[&](int a,int b){if(lock[a]||(edge[a]&&!edge[b]))return;Q s=q[a];s.add(q[b]);V d=sub(P[a],P[b]);H.push({max(0.,s.at(P[b]))+1e-9*dt(d,d)*(wt[a]),a,b,ver[a],ver[b]});};
 auto ring=[&](int v){set<int>r;for(int f:T[v])if(!dead[f])for(int k=0;k<3;k++)if(F[f*3+k]!=v)r.insert(F[f*3+k]);return r;};
 for(int v=0;v<nv;v++)for(int u:ring(v))push(v,u);
 while(live>target&&!H.empty()){E e=H.top();H.pop();int a=e.a,b=e.b;if(e.va!=ver[a]||e.vb!=ver[b])continue;auto ra=ring(a),rb=ring(b);if(!ra.count(b))continue;int com=0;for(int u:ra)if(rb.count(u))com++;int sh=0;for(int f:T[a])if(!dead[f]&&has(f,b))sh++;if(com!=sh||(edge[a]&&sh!=1))continue;
  bool ok=true;for(int f:T[a]){if(dead[f]||has(f,b))continue;int t[3]={F[f*3],F[f*3+1],F[f*3+2]};V n0=N(t[0],t[1],t[2]);for(int k=0;k<3;k++)if(t[k]==a)t[k]=b;V n1=N(t[0],t[1],t[2]);D l0=ln(n0),l1=ln(n1);if(l1<1e-10||dt(n0,n1)<.35*l0*l1){ok=false;break;}D m=0;for(int k=0;k<3;k++){V s=sub(P[t[k]],P[t[(k+1)%3]]);m=max(m,dt(s,s));}if(l1/m<.02){ok=false;break;}}
  if(!ok)continue;for(int f:T[a]){if(dead[f])continue;if(has(f,b)){dead[f]=1;live--;}else{for(int k=0;k<3;k++)if(F[f*3+k]==a)F[f*3+k]=b;T[b].push_back(f);}}T[a].clear();q[b].add(q[a]);ver[a]++;ver[b]++;vector<int>k;for(int f:T[b])if(!dead[f])k.push_back(f);T[b]=k;for(int u:ring(b)){push(u,b);push(b,u);}}
 int o=0;for(int f=0;f<nf;f++)if(!dead[f]){for(int k=0;k<3;k++)F[o*3+k]=F[f*3+k];o++;}return o;}
