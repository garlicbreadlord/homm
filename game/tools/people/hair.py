# Hair: narrow strips that start on the scalp, follow a comb and fall under their weight, kept off skull and shoulders.
import numpy as np,human as h,heads as H
from scipy.spatial import cKDTree
ss=H.ss;U=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
class Skull:
    def __init__(s,p,body):
        k=h.W[:,2]>.0;f=h.body[(p[h.body].mean(1)[:,1]>1.30)];q,f=h.split(p[:13380],f);u,i=np.unique(f,return_inverse=True);s.p=q[u];s.f=i.reshape(-1,4);s.n=h.normals(s.p,h.tri(s.f));s.t=cKDTree(s.p)
        s.root=np.where((H.scalp(s.p)>.0)&(s.p[:,1]>1.57)&(np.abs(s.p[:,0])<.10))[0];s.top=s.p[s.root,1].max()
def pickroots(S,n,rng,k): # evenly spread
    c=S.root[k(S.p[S.root])];P=S.p[c];o=[int(rng.integers(len(c)))];d=np.linalg.norm(P-P[o[0]],axis=1)
    for _ in range(min(n,len(c))-1):i=int(d.argmax());o.append(i);d=np.minimum(d,np.linalg.norm(P-P[i],axis=1))
    return c[o]
def flow(S,r,comb,length,steps,lift,g,rng,free=0.,face=None):
    """r: roots. Returns points [strand,step,3] and the way out from the head at each"""
    p=S.p[r].copy();n=S.n[r];L=length(p);st=(L/steps)[:,None];d=U(comb(p,n));lf=lift(p);Q=[p-n*.001];N=[n];j=rng.normal(size=(len(r),3))*.10
    for i in range(steps):
        u=(i+1)/steps;c=comb(p,n);d=U(d*.55+c*.45*(1-free*u)+j*.25+np.array([0,-1,0])*g*(.3+u));_,q=S.t.query(p+d*st);m=S.n[q];hgt=lf*np.minimum(1,(i+1)/2.2)*(1-.25*u);z=p+d*st;o=((z-S.p[q])*m).sum(1);near=o<hgt
        z[near]+=(m*(hgt-o)[:,None])[near];away=(~near)&(o<.03)&(H.scalp(z)>-.0);z[away]+=(m*(hgt-o)[:,None]*.6)[away];
        if face is not None: # not over the face: round it
            a=np.arctan2(z[:,0],-(z[:,2]-H.CZ));lim=face*ss(1.725,1.675,z[:,1]);b=np.sign(np.where(np.abs(a)<.02,np.sign(z[:,0]-.028)*.03,a))*np.maximum(np.abs(a),lim);R_=np.hypot(z[:,0],z[:,2]-H.CZ);z=np.stack([np.sin(b)*R_,z[:,1],H.CZ-np.cos(b)*R_],1);_,q=S.t.query(z);m=S.n[q];o=((z-S.p[q])*m).sum(1);k=o<hgt;z[k]+=(m*(hgt-o)[:,None])[k]
        p=z;n=m;Q.append(p);N.append(m)
    Q,N=np.stack(Q,1),np.stack(N,1)
    far=S.t.query(Q.reshape(-1,3))[0].reshape(Q.shape[:2]);t=np.arctan2(np.abs(Q[...,0]),-(Q[...,2]-H.CZ));brow=((t<.85)&(H.scalp(Q.reshape(-1,3)).reshape(t.shape)<-.002)&(Q[...,1]>1.665)).any(1)
    if face is not None:k=~brow&~((np.abs(Q[...,0])<.05)&(Q[...,2]<H.CZ+.02)&(Q[...,1]<1.63)).any(1);Q,N=Q[k],N[k];flow.keep=k
    else:k=~brow&(far.max(1)<.028);Q,N=Q[k],N[k];flow.keep=k
    return Q,N
def strips(Q,N,w,rng,centre,round_=.35):
    """a strip along every strand, w wide; shaded like the whole head of hair, not like single strips"""
    n,m=Q.shape[:2];T=U(np.gradient(Q,axis=1));out=U(Q-centre);nn=U(N*.55+out*.75);X=U(np.cross(T,nn));tw=rng.normal(size=(n,1,1))*.16;X=U(X+nn*tw);taper=np.interp(np.linspace(0,1,m),[0,.12,.7,1],[.8,1,1,.55])[None,:,None];W=w[:,None,None]*taper
    A=Q-X*W/2-nn*.0015;B=Q+X*W/2-nn*.0015;V=np.stack([A,B],2).reshape(-1,3);nr=U(np.stack([nn-X*round_,nn+X*round_],2)).reshape(-1,3);c=rng.integers(0,8,n)
    uv=np.zeros((n,m,2,2));uv[...,0]=(c[:,None,None]+np.array([.04,.96]))/8;uv[...,1]=1-np.linspace(0,1,m)[None,:,None];tone=np.repeat(rng.random(n),m*2);f=[]
    for i in range(n):
        for j in range(m-1):a=(i*m+j)*2;f+=[[a,a+1,a+2],[a+1,a+3,a+2]]
    f=np.array(f);fn=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]]);bad=(fn*nr[f[:,0]]).sum(1)<0;f[bad]=f[bad][:,::-1]
    return dict(p=V,n=nr,uv=uv.reshape(-1,2),f=f,tone=tone,depth=np.tile(np.repeat(np.linspace(0,1,m),2),n))
def styles(S):
    rng=np.random.default_rng(4);O={};C=np.array([0,1.655,H.CZ]);part=.028
    def join(L):
        k=0;o={a:[] for a in('p','n','uv','f','tone','depth')}
        for s in L:
            for a in o:o[a].append(s[a]+k if a=='f' else s[a])
            k+=len(s['p'])
        return{a:np.concatenate(v) for a,v in o.items()}
    top=lambda p:ss(1.70,1.745,p[:,1]);back=lambda p:ss(-.03,.06,p[:,2]-H.CZ)
    def tang(d,n):return U(d-n*(d*n).sum(1,keepdims=True))
    # short, parted at the side, combed over
    def cs(p,n):s=np.where(p[:,0]>part,1.,-1.)[:,None];a=np.concatenate([s,np.full((len(p),1),-.2),np.full((len(p),1),.45)],1);b=np.tile([0,-1.,.55],(len(p),1));t=top(p)[:,None];return tang(a*t+b*(1-t),n)
    a=lambda n,k,comb,L,st,li,g,w,rd=.35,**o:(lambda r:strips(*flow(S,r,comb,L,st,li,g,rng,**o),w(S.p[r])[flow.keep],rng,C,rd))(pickroots(S,n,rng,k))
    ang=lambda p:np.arctan2(np.abs(p[:,0]),-(p[:,2]-H.CZ));al=lambda p:~((ang(p)>1.05)&(ang(p)<1.85)&(H.scalp(p)<.014));fr=lambda p:al(p)&~((ang(p)<.75)&(H.scalp(p)<.016))
    O['short']=join([a(150,al,cs,lambda p:(.036+.040*top(p))*(.45+.55*ss(1.59,1.65,p[:,1])),3,lambda p:.0025+.009*top(p),.05,lambda p:.022+.008*top(p),.10)])
    def cm(p,n):f=np.stack([np.sin(p[:,0]*70+p[:,2]*30),0*p[:,0]-.25,-.7+.9*back(p)+.5*np.sin(p[:,0]*90)],1);b=np.tile([0,-1.,.35],(len(p),1));t=top(p)[:,None];return tang(f*t+b*(1-t),n)
    O['messy']=join([a(120,al,cm,lambda p:.045+.035*top(p),3,lambda p:.007+.015*top(p),.12,lambda p:.022+.007*top(p),.16)])
    def cl(p,n):s=np.where(p[:,0]>part,1.,-1.)[:,None];a=np.concatenate([s*1.0,np.full((len(p),1),-.35),np.full((len(p),1),.30)],1);f=np.concatenate([s*.3,np.full((len(p),1),-1.),np.full((len(p),1),.40)],1);t=top(p)[:,None];return tang(a*t+f*(1-t),n)
    O['bob']=join([a(66,fr,cl,lambda p:.11+np.clip(p[:,1]-1.585,0,1)*.95,5,lambda p:.008+.010*top(p),.75,lambda p:.040+0*p[:,0],free=.8,face=.98)])
    near=lambda p:(np.abs(p[:,0]-part)<.03)&(p[:,1]>1.73)
    crown=lambda L:a(34,near,cl,L,6,lambda p:.013+0*p[:,0],.75,lambda p:.040+0*p[:,0],free=.8,face=.98)
    O['bob']=join([O['bob'],crown(lambda p:.24+0*p[:,0])])
    O['long']=join([crown(lambda p:.34+0*p[:,0]),a(74,fr,cl,lambda p:.21+np.clip(p[:,1]-1.585,0,1)*1.0+.03*rng.random(len(p)),6,lambda p:.008+.010*top(p),.75,lambda p:.044+0*p[:,0],free=.8,face=.98)])
    K=np.array([0,1.688,H.CZ+.118])
    def cp(p,n):return tang(K-p,n)
    tied=a(70,lambda p:(np.arctan2(np.abs(p[:,0]),-(p[:,2]-H.CZ))>.95)&(p[:,1]<1.752)|(p[:,2]>H.CZ+.03),cp,lambda p:np.minimum(.17,np.linalg.norm(K-p,axis=1)*1.03),4,lambda p:.004+0*p[:,0],0,lambda p:.024+0*p[:,0]);m=16;t=np.linspace(0,1,7);th=np.arange(m)/m*2*np.pi;r0=rng.random(m)*.5+.5
    Q=np.stack([np.stack([np.cos(b)*r*(.012+.016*np.sin(np.pi*np.minimum(t*1.15,1))),0*t+K[1]+.022*np.sin(t*2.6)-.20*t**1.5+np.sin(b)*r*.012*(1-t),K[2]+.012+.050*np.sin(np.minimum(t*2.4,1.57))-.012*t+np.sin(b)*r*.016*np.minimum(1,t*3+.3)],1) for b,r in zip(th,r0)]);N=U(Q-Q.mean(0,keepdims=True)+[0,0,.004])
    O['pony']=join([tied,strips(Q,N,np.full(m,.022),rng,Q.mean((0,1)))])
    return O
def hull(s,S,C=np.array([0,1.655,H.CZ]),nu=8,nv=12):
    """the same hair as one rough shell, for far away"""
    q=s['p']-C;r=np.linalg.norm(q,axis=1);el=np.arcsin(np.clip(q[:,1]/r,-1,1));az=np.arctan2(q[:,0],-q[:,2]);E=np.linspace(np.pi/2-.02,max(-1.35,el.min()+.05),nu);A=np.linspace(-np.pi,np.pi,nv+1)[:-1]
    P=[];ok=[]
    for e in E:
        for a in A:
            D=np.array([np.cos(e)*np.sin(a),np.sin(e),-np.cos(e)*np.cos(a)]);c=(q@D)/r;k=c>np.cos(.30);ok.append(k.sum()>3);P.append(C+D*(np.percentile(r[k],70) if k.sum()>3 else .09))
    P=np.array(P);ok=np.array(ok);f=[]
    for i in range(nu-1):
        for j in range(nv):
            a,b=i*nv+j,i*nv+(j+1)%nv;c,d=a+nv,b+nv
            for t in((a,b,c),(b,d,c)):
                if ok[list(t)].all():f.append(t)
    f=np.array(f);u,i=np.unique(f,return_inverse=True);P=P[u];f=i.reshape(-1,3);n=h.normals(P,f)
    if (n*(P-C)).sum()<0:f=f[:,::-1];n=-n
    return dict(p=P,n=n,uv=np.tile([.99,.93],(len(P),1)),f=f,tone=np.full(len(P),.5),depth=np.full(len(P),.4))
def texture(w=1024,hh=512,seed=3):
    """eight locks side by side, root at the top: grey strands, and in alpha where there is hair"""
    from scipy.ndimage import gaussian_filter1d as g1,gaussian_filter as gf
    rng=np.random.default_rng(seed);n=w//8;out=np.zeros((hh,w,2))
    for i in range(8):
        a=np.zeros((hh,n));c=np.full((hh,n),.30);y=np.arange(hh)/hh
        for k in range(230):
            x0=rng.uniform(.06,.94);bend=rng.normal()*.10;l=1-rng.random()**2.5*.32;t0=rng.uniform(-.1,.02);s=.5+rng.random()*.75;x=(x0+(.5-x0)*.35*y**2+bend*y*(1-y)*1.2+.012*np.sin(y*9+k))*n;wd=1.5*(1-.6*np.clip(y/l,0,1))
            for dx in range(-2,3):
                xi=np.round(x+dx).astype(int);m=(xi>=0)&(xi<n)&(y<l)&(y>t0);e=np.clip(wd-np.abs(xi-x),0,1)*m;yy=np.nonzero(m)[0];xx=xi[m];ev=e[m];a[yy,xx]=np.maximum(a[yy,xx],ev);c[yy,xx]=c[yy,xx]*(1-ev)+s*(.75+.25*np.sin(y[m]*7+k))*ev
        out[:,i*n:(i+1)*n,0]=c;out[:,i*n:(i+1)*n,1]=a
    return out
