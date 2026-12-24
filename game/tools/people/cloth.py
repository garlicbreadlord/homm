# Clothes: cut from a second skin round the body (MakeHuman "tights"), made a size larger and let fall until they hang (a plain cloth
# simulation). They hang on the body as MakeHuman holds it, arms out, and go into the rest pose of the game with it.
import numpy as np,human as h
from scipy.spatial import cKDTree
class Body:
    def __init__(s,v):
        s.A,s.q,s.k=h.poser(v);k=s.k;s.y0=s.q[h.body.ravel(),1].min();s.J={b:h.joint(v,b)*h.flip*k-[0,s.y0*k,0] for b in h.RIG}
        s.X=s.q*k-[0,s.y0*k,0];f=h.F[h.G['helper-tights']];s.T=h.pick(s.X,f,slice(None),h.W);p,qf,pw=h.split(s.X[:13380],h.body,h.W[:13380]);q=soft(p,qf,80,.5);m=pw[:,[0,1]].sum(1,keepdims=True);p=p+(q+h.normals(q,h.tri(qf))*.004-p)*m;s.w=pw;s.P=p;s.N=h.normals(p,h.tri(qf));s.tree=cKDTree(p)
    def down(s,X,w):return h.pose(s.A,(X+[0,s.y0*s.k,0])/s.k,w) # into the game's rest pose
    def fall(s,w): # which way is down for each corner once the arms hang
        M=np.stack([a[0].T@np.array([0,-1,0.]) for a in s.A]);d=w@M;return d/np.linalg.norm(d,axis=1,keepdims=True)
    def over(s,*G): # the same body with clothes on: what comes next lies on top of them
        import copy;o=copy.copy(s);P=[];N=[]
        for v,f in G:
            if P:t=cKDTree(v);k=t.query(np.concatenate(P))[0]>.035;P=[np.concatenate(P)[k]];N=[np.concatenate(N)[k]]
            P.append(v);N.append(h.normals(v,h.tri(f)))
        t=cKDTree(np.concatenate(P));k=t.query(s.P)[0]>.035;o.P=np.concatenate(P+[s.P[k]]);o.N=np.concatenate(N+[s.N[k]]);o.tree=cKDTree(o.P);return o
    def arm(s,p): # how far along the arm: 0 shoulder, 1 elbow, 2 wrist; and the leg: 0 hip, 1 knee, 2 ankle
        o=[]
        for a,b,c in(('upperarm','lowerarm','hand'),('thigh','calf','foot')):
            r=np.zeros(len(p))
            for sd,m in(('_l',p[:,0]<0),('_r',p[:,0]>=0)):
                A,B,C=s.J[a+sd],s.J[b+sd],s.J[c+sd];t=((p-A)@(B-A))/((B-A)@(B-A));u=((p-B)@(C-B))/((C-B)@(C-B));r[m]=np.where(t<1,t,1+np.maximum(u,0))[m]
            o.append(r)
        return o
def loops(f):
    e={}
    for q in f:
        n=len(q)
        for i in range(n):
            a,b=q[i],q[(i+1)%n]
            if a!=b:e[(a,b)]=1
    nx={a:b for a,b in e if (b,a) not in e};out=[]
    while nx:
        a=next(iter(nx));l=[];
        while a in nx:l.append(a);a=nx.pop(a)
        out.append(np.array(l))
    return out
def even(v,f,n=14):
    for l in loops(f):
        if len(l)<8:continue
        for _ in range(n):v[l]=.5*v[l]+.25*(v[np.roll(l,1)]+v[np.roll(l,-1)])
    return v
def part(v,f,w):
    import scipy.sparse as sp;from scipy.sparse.csgraph import connected_components as cc
    e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);_,l=cc(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(v),)*2));return l[f[:,0]]==np.bincount(l).argmax()
def cut(Bs,field,times=1,whole=False):
    """the part of the second skin where field(body,points,W)>0, the same faces for every body of Bs, the edge exactly where the field is 0"""
    R=[]
    for B in Bs:
        v,f,w=B.T
        for _ in range(times):v,f,w=h.split(v,f,w)
        R.append(v)
    k=field(Bs[0],R[0],w);k=k[f].mean(1)>0;u,i=np.unique(f[k],return_inverse=True);f=i.reshape(-1,4);w=w[u];R=[v[u] for v in R]
    if not whole:
        k=part(R[0],f,w);u,i=np.unique(f[k],return_inverse=True);f=i.reshape(-1,4);w=w[u];R=[v[u] for v in R]
    ls=[l for l in loops(f) if len(l)>7];on=np.concatenate(ls);e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);e=np.concatenate([e,e[:,::-1]])
    for B,v in zip(Bs,R):
        for it in range(8):
            d=field(B,v,w);g=np.zeros((len(v),3));df=d[e[:,1]]-d[e[:,0]];dx=v[e[:,1]]-v[e[:,0]];ln=(dx**2).sum(1)+1e-12;np.add.at(g,e[:,0],dx*(df/ln)[:,None]);g/=np.maximum(np.bincount(e[:,0],minlength=len(v)),1)[:,None]*.5
            st=-d[:,None]*g/np.maximum((g**2).sum(1),.15)[:,None];l=np.linalg.norm(st,axis=1,keepdims=True);st*=np.minimum(1,.012/np.maximum(l,1e-9));v[on]+=st[on]*.7
            for l in ls:v[l]=.6*v[l]+.2*(v[np.roll(l,1)]+v[np.roll(l,-1)])
            q=soft(v,f,1,.5);q[on]=v[on];v[:]=q
    return R,f,w
def hang(B,v,f,off=.012,ease=(1.05,1.02),steps=200,pin=None,g=1.2,bend=.12,inner=14,sag=.05,stiff=1.,snug=None,th=.004,seed=1,down=None):
    """off: how far from the skin to begin, ease: how much larger round and along"""
    t=h.tri(f);n=h.normals(v,t);off=off(B,v) if callable(off) else off;x=v+n*np.reshape(off,(-1,1) if np.ndim(off) else (1,))
    e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);e=np.unique(np.sort(e,1),axis=0);d=np.concatenate([f[:,[0,2]],f[:,[1,3]]])
    down=np.array([0,-1.,0]) if down is None else down
    # bending: corners two apart
    nb={};import scipy.sparse as sp
    M=sp.coo_matrix((np.ones(len(d)*2),(np.r_[d[:,0],d[:,1]],np.r_[d[:,1],d[:,0]])),shape=(len(v),)*2).tocsr();A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v),)*2).tocsr();S=(A@A).tocoo();m=(S.row<S.col)&(S.data==1);b=np.stack([S.row[m],S.col[m]],1)
    sn=None if snug is None else snug(B,v)
    def L(p):
        q=x[p[:,1]]-x[p[:,0]];l=np.linalg.norm(q,axis=1);up=np.abs(q[:,1])/np.maximum(l,1e-9);return l*(ease[0]*(1-up)+ease[1]*up)*(1 if sn is None else sn[p].mean(1))
    P=np.concatenate([e,d,b]);R=np.concatenate([L(e),L(d),L(b)]);K=np.concatenate([np.ones(len(e)),np.full(len(d),.35),np.full(len(b),bend)])*stiff
    cnt=np.maximum(np.bincount(P.ravel(),weights=np.repeat(K,2),minlength=len(v)),1e-9);rng=np.random.default_rng(seed);x=x+rng.normal(size=x.shape)*.0007;y=x.copy();dt=1/90;fix=pin(B,v) if pin else None;x0=x.copy()
    for it in range(steps):
        damp=.96 if it<steps*.6 else .90;z=x+(x-y)*damp;z=z+down*g*dt*dt;y=x
        if it%3==0:_,near=B.tree.query(z,k=1,workers=-1)
        for j in range(inner):
            a=z[P[:,1]]-z[P[:,0]];l=np.linalg.norm(a,axis=1);c=(a*((l-R)/np.maximum(l,1e-9)*.5*K)[:,None])
            for i in range(3):z[:,i]+=(np.bincount(P[:,0],c[:,i],len(v))-np.bincount(P[:,1],c[:,i],len(v)))/cnt*1.7
            if j%4==3:o=np.einsum('ij,ij->i',z-B.P[near],B.N[near]);h_=o<th;z[h_]+=B.N[near][h_]*(th-o[h_])[:,None]
        z[:,1]=np.maximum(z[:,1],.035);q=B.P[near];m=B.N[near];o=np.einsum('ij,ij->i',z-q,m);h_=o<th;z[h_]+=m[h_]*(th-o[h_])[:,None];z[h_]=y[h_]+(z[h_]-y[h_])*.55        # friction
        if fix is not None:z=z*(1-fix[:,None])+x0*fix[:,None]
        x=z
    q=B.P[near];o=np.einsum('ij,ij->i',x-q,B.N[near]);h_=o<th;x[h_]+=B.N[near][h_]*(th-o[h_])[:,None]
    return x
def fit(Bs,field,whole=False,**o):
    """cut, hang roughly, then again with twice as fine a cloth, which wrinkles: one shape for each body"""
    V,f,w=cut(Bs,field,1,whole);return finish(Bs,V,f,w,**o)
def finish(Bs,V,f,w,fine=(1.03,1.015),end=70,**o):
    R=[]
    for B,v in zip(Bs,V):
        x=hang(B,v,f,down=B.fall(w),**o);x,g,W=h.split(x,f,w);p={**o,'down':B.fall(W),'steps':end,'off':0.,'ease':fine,'snug':None,'inner':10}
        if o.get('pin') is not None:p['pin']=o['pin']
        R.append(soft(hang(B,x,g,**p),g,1,.35))
    return R,g,W
def soft(v,f,n,k=.5):
    import scipy.sparse as sp
    e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);A=sp.coo_matrix((np.ones(len(e)*2),(np.r_[e[:,0],e[:,1]],np.r_[e[:,1],e[:,0]])),shape=(len(v),)*2).tocsr();A.data[:]=1;dg=np.asarray(A.sum(1)).ravel()
    for _ in range(n):v=v+(A@v/np.maximum(dg,1)[:,None]-v)*k
    return v
