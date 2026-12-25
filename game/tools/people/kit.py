# python3 -I tools/people/kit.py private   After outfit.py, before close.py. Adds what people wear for their work to people.bin: the
# tie, badge, belt and radio of the police, the braces of the fire brigade, an apron. Every point is laid on the clothes by a ray and takes
# its joints and the shape of a heavy body from where it lands, so the things move with the cloth. They need no picture: zone 14, and
# uv.x says what it is made of (KIT in src/figure.js).
import sys,json,struct,numpy as np
o=sys.argv[1];S=32;b=open(f'{o}/people.bin','rb').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);d=b[4+n:]
POLICE,FIRE,APRON=1<<18,1<<22,1<<23
LEATHER,GOLD,SILVER,TIE,PLASTIC,BRACES,CLOTH,STRAP,PATCH=range(9)
if any(p['z']==14 for p in h['parts']):sys.exit('the work clothes are in already: run private.sh')
def unstep(b,s):a=np.frombuffer(b,np.uint8);k=len(a)//s;return np.stack([np.cumsum(a[i*k:(i+1)*k],dtype=np.uint8) for i in range(s)],1)
step=lambda a:np.concatenate([np.diff(a[:,k].astype(np.int16),prepend=0).astype(np.uint8) for k in range(a.shape[1])]).tobytes()
smooth=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def part(k,q):
    p=[p for p in h['parts'] if p['k']==k and p['q']==q and p.get('l',1)==1][0];r=unstep(d[p['v']:p['v']+p['n']*S],S);x=unstep(d[p['x']:p['x']+p['i']*2],2).copy().view('<u2').reshape(-1,3).astype(int)
    return r[:,:6].copy().view('<i2')/16000,x,r[:,22:28].copy().view('<i2')/50000,r[:,28:31].astype(float)
class Cloth: # several garments as one surface; arms: with the sleeves, or without
    def __init__(s,names,q,arms=0):
        V,X,H,W=[],[],[],[];o=0
        for k in names:v,x,e,w=part(k,q);keep=(np.isin(w[x,0],(3,4,5,6,7,8))|(np.isin(w[x,1],(3,4,5,6,7,8))&(w[x,2]>60))).any(1);x=x if arms is None else x[keep==bool(arms)];V.append(v);X.append(x+o);H.append(e);W.append(w);o+=len(v)
        s.V,s.X,s.H,s.W=map(np.concatenate,(V,X,H,W));s.T=s.V[s.X]
    def ray(s,O,D,near=0): # the outermost place where a ray from O along D meets the cloth (near: the first), its joints, weights and heavy offset
        a,e1,e2=s.T[:,0],s.T[:,1]-s.T[:,0],s.T[:,2]-s.T[:,0];p=np.cross(D,e2);t=(e1*p).sum(1);t=np.where(abs(t)<1e-14,1e-14,t);g=O-a;u=(g*p).sum(1)/t;q=np.cross(g,e1);v=(q@D)/t;l=(e2*q).sum(1)/t
        ok=np.where((u>-1e-4)&(v>-1e-4)&(u+v<1.0002)&(l>0))[0]
        if not len(ok):return None
        i=ok[l[ok].argmin() if near else l[ok].argmax()];w=np.array([1-u[i]-v[i],u[i],v[i]]);c=s.X[i]
        return O+D*l[i],w@s.H[c],s.W[c[w.argmax()]]
Q=lambda a,s:np.round(np.asarray(a)*s).astype('<i2').view(np.uint8).reshape(len(a),-1)
class Kit:
    def __init__(s,q):s.q=q;s.P,s.N,s.U,s.H,s.W,s.X=[],[],[],[],[],[]
    def sheet(s,P,H,W,m,v=None,hard=0): # P[i,j]: a grid of points, its joints; m: the material; hard: every face its own normal
        n,k=P.shape[:2];o=len(s.P);i=np.arange(n*k).reshape(n,k);F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,3);P=P.reshape(-1,3);H=H.reshape(-1,3);W=W.reshape(-1,3);v=np.zeros(len(P)) if v is None else np.asarray(v).ravel()
        g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);ok=np.linalg.norm(g,axis=1)>1e-9;F=F[ok];g=g[ok]
        if (g*(P[F].mean(1)-[0,1.15 if P[:,1].mean()>1 else P[:,1].mean(),-.03])).sum()<0:F=F[:,::-1];g=-g
        if hard:P,H,W,v=P[F].reshape(-1,3),H[F].reshape(-1,3),W[F].reshape(-1,3),v[F].ravel();N=np.repeat(g,3,0);F=np.arange(len(P)).reshape(-1,3)
        else:
            N=np.zeros_like(P)
            for c in range(3):np.add.at(N,F[:,c],g)
        N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12);s.P+=list(P);s.N+=list(N);s.H+=list(H);s.W+=list(W);s.U+=[((m+.5)/16,a) for a in v];s.X+=list((F+o))
    def lay(s,C,f,n,k,m,lift,hard=0,near=0,fix=None,v=None): # f(u,v): where a ray starts and goes; lift(u,v): how far off the cloth it lies
        P,H,W=np.zeros((n+1,k+1,3)),np.zeros((n+1,k+1,3)),np.zeros((n+1,k+1,3))
        for i in range(n+1):
            for j in range(k+1):
                O,D=map(np.array,f(i/n,j/k));D=D/np.linalg.norm(D);r=C.ray(O.astype(float),D,near)
                if r is None:r=(P[i,j-1],H[i,j-1],W[i,j-1]) if j else (P[i-1,j],H[i-1,j],W[i-1,j])
                P[i,j]=r[0]+D*(lift(i/n,j/k)*(-1 if near else 1));H[i,j]=r[1];W[i,j]=r[2] if fix is None else fix
        s.sheet(P,H,W,m,v,hard)
    def save(s,bit):
        global blob;P=np.array(s.P);v=step(np.concatenate([Q(P,16000),Q(s.U,32000),np.round(np.array(s.N)*127).astype(np.int8).view(np.uint8),np.round(np.array(s.N)*127).astype(np.int8).view(np.uint8),np.zeros((len(P),6),np.uint8),Q(s.H,50000),np.array(s.W).astype(np.uint8),np.full((len(P),1),200,np.uint8)],1));x=step(np.array(s.X).astype('<u2').view(np.uint8).reshape(-1,2))
        h['parts'].append(dict(k='kit',q=s.q,z=14,b=bit,v=len(blob),n=len(P),x=len(blob)+len(v),i=len(s.X)*3));blob+=v+x;print({POLICE:'police',FIRE:'fire',APRON:'apron'}[bit],'near' if s.q else 'far',len(s.X))
blob=d;front=lambda x,y:((x,y,-.6),(0,0,1));ring=lambda a,y:((0,y,-.03),(np.sin(a),0,-np.cos(a)));over=lambda x,t:((x,1.2,-.03),(0,np.sin(t),-np.cos(t))) # t: 0 to the front, pi/2 up, pi to the back
plate=lambda h,e=.2:lambda u,v:h if e<u<1-e and e<v<1-e else -.002 # a flat thing with sloping sides
def belt(K,q,m,y0=.952,y1=1.004): # its lower edge lies on the trousers, the upper one on the shirt
    a=lambda v:v*2*np.pi;k=36 if q else 12;n=4 if q else 1;T,B=Cloth(TOPS,q),Cloth(['trousers'],q);P,H,W=np.zeros((n+1,k+1,3)),np.zeros((n+1,k+1,3)),np.zeros((n+1,k+1,3))
    for j in range(k+1):
        R=[T.ray(*map(np.array,ring(a(j/k),y))) or B.ray(*map(np.array,ring(a(j/k),y))) for y in(.968,.985,1.0)];D=np.array(ring(a(j/k),0)[1]);r=max(np.hypot(p[0][0],p[0][2]+.03) for p in R);bo=B.ray(*map(np.array,ring(a(j/k),y0)));rb=np.hypot(bo[0][0],bo[0][2]+.03)
        for i in range(n+1):u=i/n;y=y0+(y1-y0)*u;e=r+(.0065 if 0<i<n or n==1 else -.001);e=max(rb+.003,e-.008) if i==0 else e;P[i,j]=np.array([0,y,-.03])+D*e;H[i,j]=R[1][1];W[i,j]=(0,0,0)
    K.sheet(P,H,W,m);return P
TOPS=['shirt','tee'];HI=(0,0,0)
for q in(1,0):
    top,trou=Cloth(TOPS,q),Cloth(['trousers'],q);all_=Cloth(TOPS+['trousers'],q);sleeve=Cloth(['shirt'],q,1);chest=Cloth(['shirt'],q);whole=Cloth(['shirt'],q,None);neck=Cloth(['shirt','collar'],q)
    # ---- police
    K=Kit(q);P=belt(K,q,LEATHER);R=lambda a:np.hypot(*(lambda p:(p[0],p[2]+.03))(P[len(P)//2][int(round(a/(2*np.pi)*(P.shape[1]-1)))%(P.shape[1]-1)]))
    def on(a,y,w,hh,t,m,hard=1,n=3,k=3,e=.2): # a box on the belt
        G,Hh=np.zeros((n+1,k+1,3)),np.zeros((n+1,k+1,3));r=R(a%(2*np.pi));f=plate(1,e);h0=top.ray(*map(np.array,ring(a,.99)))[1]
        for i in range(n+1):
            for j in range(k+1):b=a+((j/k-.5)*w)/r;s=f(i/n,j/k);G[i,j]=np.array([0,y+(i/n-.5)*hh,-.03])+np.array(ring(b,0)[1])*(R(b%(2*np.pi))*.0+r+(t if s>0 else -.004));Hh[i,j]=h0
        K.sheet(G,Hh,np.tile(np.array(HI,float),(n+1,k+1,1)),m,None,hard)
    tie=lambda u:np.interp(u,[0,.05,.09,.86,1],[.020,.026,.018,.036,.001]);ys=lambda u:1.449-.436*u
    K.lay(neck,lambda u,v:front((v-.5)*2*tie(u),ys(u)+(.008*abs(v-.5)*2 if u<.05 else 0)),14 if q else 4,2,TIE,lambda u,v:(.011 if u<.07 else .007 if q else .018) if abs(v-.5)<.3 else .002 if q else .010,near=1)
    if q:
        on(0,.978,.058,.046,.009,SILVER);on(0,.978,.036,.026,.0105,LEATHER)
        on(1.45,.905,.060,.17,.034,LEATHER,0,5,4,.12);on(1.45,.985,.030,.060,.040,PLASTIC) # the holster on the right side, and what sticks out of it
        on(-.75,.972,.040,.062,.024,LEATHER);on(-1.05,.972,.040,.062,.024,LEATHER);on(-1.75,.968,.056,.075,.030,LEATHER);on(1.0,.972,.05,.055,.026,LEATHER);on(-1.75,1.015,.05,.05,.026,PLASTIC)
        # the badge: a shield, domed, with a ring in the middle; on the wearer's left
        def rigid(x,y,G,m,v=None,hard=0): # metal does not follow the folds: G[i,j] is x, y and height on the plane of the cloth round x, y
            f=lambda a,b:chest.ray(np.array([a,b,-.6]),np.array([0,0,1.]),1);o=f(x,y);A=f(x+.022,y)[0]-f(x-.022,y)[0];B=f(x,y+.022)[0]-f(x,y-.022)[0];A/=np.linalg.norm(A);N=np.cross(B,A);N/=np.linalg.norm(N);N*=-1 if N[2]>0 else 1;B=B-A*(A@B);B/=np.linalg.norm(B)
            P=o[0]+G[...,:1]*A+G[...,1:2]*B+(G[...,2:]+.0025)*N;K.sheet(P,np.tile(o[1],P.shape[:2]+(1,)),np.tile(o[2],P.shape[:2]+(1,)),m,v,hard)
        t=np.linspace(0,2*np.pi,17);edge=np.stack([np.sin(t)*np.interp(np.cos(t),[-1,-.3,.6,1],[.9,1,1.02,1.1]),np.where(np.cos(t)>0,np.cos(t)*.92+.10*abs(np.sin(2*t)),np.cos(t)*1.18)],1)*.0235 # a shield: broad shoulders, a point below
        u=[0,.42,.50,.86,1.,1.04];z=[.0052,.0048,.0034,.0026,.0008,-.004];rigid(-.079,1.303,np.array([[(*(edge[j]*u[i]),z[i]) for j in range(17)] for i in range(6)]),GOLD,[[a]*17 for a in(0,.42,.50,.86,1.,1.)])
        rigid(.085,1.303,np.array([[(x*.030,y*.0068,.0028 if abs(x)<1 and abs(y)<1 else -.003) for x in(-1,-.95,.95,1)] for y in(-1,-.8,.8,1)]),GOLD,None,1)
        for s in(-1,1):
            K.lay(whole,lambda u,v:((s*(.090+.080*u),1.7,-.008+(v-.5)*.040*(1-.25*smooth(.0,1,1-u))),(0,-1,0)),4,3,TIE,lambda u,v:.005 if .1<v<.9 and 0<u<1 else .001,near=1)
            K.lay(whole,lambda u,v:((s*(.105+.012*(u-.5)),1.7,-.008+(v-.5)*.012),(0,-1,0)),2,2,GOLD,lambda u,v:.0095 if u==v==.5 else .005,near=1)
            K.lay(sleeve,lambda u,v:((s*.6,1.325-.062*u,.004+(v-.5)*.052*(1 if u<.6 else 1.6-u)),(-s,0,0)),4,4,PATCH,lambda u,v:.0025 if 0<u<1 and 0<v<1 else .0005,near=1,v=[[1. if 0<i<4 and 0<j<4 else 0. for j in range(5)] for i in range(5)])
        # the shoulder microphone with its cord down to the radio
        K.lay(whole,lambda u,v:front(-.122+(v-.5)*.036,1.392+(u-.5)*.052),4,4,PLASTIC,lambda u,v:.020 if .2<u<.8 and .2<v<.8 else -.002,1,1)
        K.lay(whole,lambda u,v:front(-.122-.018*np.sin(u*1.57)+(v-.5)*.008,1.368-.375*u),16,2,PLASTIC,lambda u,v:.0055 if v==.5 else .0005,near=1)
    K.save(POLICE)
    # ---- fire brigade: braces that cross at the back
    K=Kit(q)
    for s in(-1,1):
        X=lambda u:s*np.interp(u,[0,.42,.58,1],[.082,.092,.088,.030]);t0,t1=-.98,np.pi+1.00
        K.lay(top,lambda u,v:over(X(u)+(v-.5)*.036,t0+(t1-t0)*u),26 if q else 8,2 if q else 1,BRACES,lambda u,v:.018 if not q else .0075 if v==.5 else .0055,v=[[j/2 for j in range(3)] for i in range(27)] if q else None)
        if q:K.lay(top,lambda u,v:front(s*.0845+(v-.5)*.036,1.045+(u-.5)*.028),3,3,SILVER,plate(.009),1,1)
    belt(K,q,LEATHER)
    if q:K.lay(all_,lambda u,v:front((v-.5)*.05,.978+(u-.5)*.044),3,3,SILVER,plate(.011),1,1)
    K.save(FIRE)
    # ---- an apron: hangs from the widest place above it
    K=Kit(q);n,k=(16,14) if q else (5,5);y=lambda u:1.300-.70*u;half=lambda y:.62+(1.62-.62)*smooth(1.12,1.0,y)
    P,H,W=np.zeros((n+1,k+1,3)),np.zeros((n+1,k+1,3)),np.zeros((n+1,k+1,3))
    for j in range(k+1):
        r0=0
        for i in range(n+1):
            Y=y(i/n);a=(j/k-.5)*2*half(Y);O,D=map(np.array,ring(a,Y));r=all_.ray(O,D);e=np.linalg.norm(r[0]-O)+(.012 if q else .026) if r else r0;e=max(e,r0-(.0015 if Y<1.0 else .006));e+=.006*smooth(.95,.62,Y)*np.cos(j*2.1);r0=e if Y>.97 or i==0 else max(r0-.0015,e);P[i,j]=O+D*e
            H[i,j]=r[1] if r and Y>.93 else H[i-1,j]*.985;x=P[i,j,0];leg=smooth(.95,.70,Y)*smooth(.0,.09,abs(x))*.62;W[i,j]=(0,9 if x<0 else 10,round(leg*255)) if Y<.99 else r[2]
    K.sheet(P,H,W,CLOTH,[[1. if i in(0,n) or j in(0,k) else 0. for j in range(k+1)] for i in range(n+1)])
    if q: # a pocket, ties round the waist with a bow, and the loop round the neck
        def near(p):i=((P-p)**2).sum(-1).argmin();return np.unravel_index(i,P.shape[:2])
        G,Hh,Wh=np.zeros((4,7,3)),np.zeros((4,7,3)),np.zeros((4,7,3))
        import itertools
        for i,j in itertools.product(range(4),range(7)):
            u=(.885-.03*i*1.6-1.300)/-.70*n;v=k/2+(j-3)*.62;a,b=int(u),int(v);f,g=u-a,v-b;bl=lambda M:(M[a,b]*(1-f)+M[a+1,b]*f)*(1-g)+(M[a,b+1]*(1-f)+M[a+1,b+1]*f)*g
            G[i,j]=bl(P)+np.array([0,0,-.005 if 0<j<6 and i<3 else -.0015]);Hh[i,j]=bl(H);w=bl(W);Wh[i,j]=(0,9 if G[i,j,0]<0 else 10,round(min(255,w[2])))
        K.sheet(G,Hh,Wh,CLOTH,[[1. if i in(0,3) or j in(0,6) else .35 for j in range(7)] for i in range(4)])
        K.lay(top,lambda u,v:ring(1.45+v*(2*np.pi-2.9),1.020-.026*u),2,20,CLOTH,lambda u,v:.005 if u==.5 else .002,v=[[.5]*21]*3)
        for s in(-1,1):
            K.lay(top,lambda u,v:((s*.004+s*.060*u,1.007-.030*np.sin(u*np.pi)*(v-.5)*1.6-.012*u,.6),(0,0,-1)),5,2,CLOTH,lambda u,v:.006+.014*np.sin(u*np.pi),near=1,v=[[.5]*3]*6)
            K.lay(top,lambda u,v:((s*(.006+.030*u)+(v-.5)*.022,1.0-.15*u,.6),(0,0,-1)),5,1,CLOTH,lambda u,v:.007,near=1,v=[[.5]*2]*6)
            X=lambda u:s*np.interp(u,[0,.6,1],[.083,.080,.052]);K.lay(whole,lambda u,v:over(X(u)+(v-.5)*.020,.62+(1.90-.62)*u),12,1,CLOTH,lambda u,v:.0065-.006*smooth(.9,1.,u),v=[[.5]*2]*13)
    K.save(APRON)
js=json.dumps(h,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(f'{o}/people.bin','wb').write(struct.pack('<I',len(js))+js+blob)
