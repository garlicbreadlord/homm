# python3 -I tools/people/kit.py private   After outfit.py, before close.py. Adds what people wear for their work to people.bin: the
# tie, badge, belt and radio of the police, the braces of the fire brigade, an apron. Every point is laid on the clothes by a ray and takes
# its joints and the shape of a heavy body from where it lands, so the things move with the cloth. They need no picture: zone 14, and
# uv.x says what it is made of (KIT in src/figure.js).
import sys,json,struct,numpy as np
o=sys.argv[1];S=32;b=open(f'{o}/people.bin','rb').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);d=b[4+n:]
POLICE,FIRE,APRON=1<<18,1<<22,1<<23;VEST,PACK,HELMET=256,1024,2048;BEANIE,SCARF=1<<17,1<<20 # the last three: bits of the older heads' hats and beards, which the friends' heads do not have
LEATHER,GOLD,SILVER,TIE,PLASTIC,BRACES,CLOTH,STRAP,PATCH,GEAR,WEB,SHELL,BAG,KNIT,POM=range(15)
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
        n,k=P.shape[:2];wrap=np.allclose(P[:,0],P[:,-1],atol=1e-5);o=len(s.P);i=np.arange(n*k).reshape(n,k);F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,3);P=P.reshape(-1,3);H=H.reshape(-1,3);W=W.reshape(-1,3);v=np.zeros(len(P)) if v is None else np.asarray(v).ravel()
        g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);ok=np.linalg.norm(g,axis=1)>1e-9;F=F[ok];g=g[ok]
        if (g*(P[F].mean(1)-[0,1.15 if P[:,1].mean()>1 else P[:,1].mean(),-.03])).sum()<0:F=F[:,::-1];g=-g
        if hard:P,H,W,v=P[F].reshape(-1,3),H[F].reshape(-1,3),W[F].reshape(-1,3),v[F].ravel();N=np.repeat(g,3,0);F=np.arange(len(P)).reshape(-1,3)
        else:
            N=np.zeros_like(P)
            for c in range(3):np.add.at(N,F[:,c],g)
            if wrap:N[i[:,0]]=N[i[:,-1]]=N[i[:,0]]+N[i[:,-1]] # it closes round something: no seam in the light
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
        h['parts'].append(dict(k='kit',q=s.q,z=14,b=bit,v=len(blob),n=len(P),x=len(blob)+len(v),i=len(s.X)*3));blob+=v+x;print({POLICE:'police',FIRE:'fire',APRON:'apron',VEST:'vest',PACK:'backpack',HELMET:'helmet',BEANIE:'knitted hat',SCARF:'scarf'}[bit],'near' if s.q else 'far',len(s.X))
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
    # ---- what fighters pick up: a vest, a backpack and a helmet, over any top. All in the colour `gear` (pHat)
    any_=Cloth(TOPS+['jacket','sweater'],q);both=Cloth(TOPS+['jacket','sweater'],q,None)
    def panel(f,us,vs,t,m,edge=-.004,lim=.02,band=0): # a stiff plate: a smooth surface that clears the cloth by t, its rim let down onto it. band: it goes all the way round
        n,k=len(us)-1,len(vs)-1;R=[[any_.ray(*(np.array(a,float) for a in f(u,v))) for v in vs] for u in us];O=np.array([[f(u,v)[0] for v in vs] for u in us],float);D=np.array([[f(u,v)[1] for v in vs] for u in us],float);D/=np.linalg.norm(D,axis=-1,keepdims=True)
        c=[r for w in R for r in w if r];L0=np.array([[np.linalg.norm(r[0]-O[i,j]) if r else np.nan for j,r in enumerate(w)] for i,w in enumerate(R)]);L0=np.where(np.isnan(L0),np.nanmean(L0),L0);A=np.stack([np.ones(L0.size)]+[g.ravel() for g in (lambda a,b:(a,b*b,a*a,a*b*b))(*np.meshgrid(us,np.array(vs)-.5,indexing='ij'))],1);fit=(A@np.linalg.lstsq(A,L0.ravel(),rcond=None)[0]).reshape(L0.shape);fit+=np.clip((L0-fit)[1:-1,1:-1].max() if n>1 and k>1 else 0,0,lim)
        if band: # stretched over the hollows, as wide above as below
            r=L0[:,:-1].max(0);w=max(1,k//14);r=np.max([np.roll(r,a) for a in range(-w,w+1)],0) if q else r;r=np.mean([np.roll(r,a) for a in range(-w,w+1)],0) if q else r;fit=np.tile(np.append(r,r[0]),(n+1,1))
        L=np.maximum(fit,L0-.004)+t
        if band:edge=None
        for i in range(n+1):
            for j in range(k+1):
                if edge is None:L[i,j]=L0[i,j]-.004 if i in(0,n) else L[i,j]
                elif i in(0,n) or j in(0,k):L[i,j]=L0[i,j]+edge
        z=lambda i,j,b:R[i][j][b] if R[i][j] else min(c,key=lambda r:((r[0]-O[i,j]-D[i,j]*L[i,j])**2).sum())[b]
        P=O+D*L[...,None];K.sheet(P,np.array([[z(i,j,1) for j in range(k+1)] for i in range(n+1)]),np.array([[z(i,j,2) for j in range(k+1)] for i in range(n+1)]),m,[[1. if i in(0,n) or j in(0,k) else 0. for j in range(k+1)] for i in range(n+1)]);return L
    K=Kit(q);w_=lambda u:np.interp(u,[0,.45,.75,1],[.142,.142,.120,.098]);y_=lambda u:1.080+.315*u;E=[0,.012,.09,.35,.65,.91,.988,1] # the rim of a plate: two rows close together
    if q:
        fr=lambda u,v:((( v-.5)*2*w_(u),y_(u),0),(0,0,-1));bk=lambda u,v:(((v-.5)*2*w_(u),y_(u)+.012,-.03),(0,0,1));Lf=panel(fr,E,E,.020,GEAR);panel(bk,E,E,.020,GEAR)
        panel(lambda u,v:ring(v*2*np.pi,1.090+.140*u),[0,.03,.5,.97,1],[j/28 for j in range(29)],.007,GEAR,band=1)
        for s in(-1,1):K.lay(both,lambda u,v:over(s*(.076+.004*np.sin(u*np.pi))+(v-.5)*.056*(1-.12*np.sin(u*np.pi)),.86+(np.pi-1.72)*u),12,4,GEAR,lambda u,v:.026-.012*np.sin(u*np.pi) if .1<v<.9 else .002,v=[[abs(j-2)/2 for j in range(5)]]*13)
        h0=any_.ray(np.array([0,1.15,0.]),np.array([0,0,-1.])) # three pouches in front, with flaps
        def box(x,y0,y1,w,t,z,m,sg=-1,h=h0,j_=(1,1,0)): # a pouch or pocket with rounded rims, on the plane z
            a=[0,.02,.16,.84,.98,1];G=np.array([[(x+(v-.5)*w*(1 if 0<i<5 else 1),y0+(y1-y0)*u,z+sg*(-.004 if i in(0,5) or j in(0,5) else t*(.80 if i in(1,4) or j in(1,4) else 1))) for j,v in enumerate(a)] for i,u in enumerate(a)]);K.sheet(G,np.tile(h[1],(6,6,1)),np.tile(np.array(j_,float),(6,6,1)),m,[[1. if i in(0,1,4,5) or j in(0,1,4,5) else 0. for j in range(6)] for i in range(6)])
        for x in(-.079,0,.079):
            z=lambda x:-(np.interp(abs(x)/(2*.142)+.5,E,Lf[2]));box(x,1.098,1.222,.070,.030,z(x),GEAR);box(x,1.186,1.230,.072,.034,z(x),WEB)
        K.lay(any_,lambda u,v:front((v-.5)*.12,1.315+(u-.5)*.05),2,4,WEB,lambda u,v:.026 if 0<v<1 and 0<u<1 else .016,near=1)
    else:
        panel(lambda u,v:ring(v*2*np.pi,1.085+.20*u),[0,.05,.95,1],[j/10 for j in range(11)],.026,GEAR,band=1)
        for s in(-1,1):K.lay(both,lambda u,v:over(s*.080+(v-.5)*.06,.80+(np.pi-1.6)*u),3,1,GEAR,lambda u,v:.026)
        for s in(1,-1):panel((lambda u,v:(((v-.5)*.24,1.24+.155*u,-.03),(0,0,-1))) if s>0 else (lambda u,v:(((v-.5)*.24,1.24+.165*u,-.03),(0,0,1))),[0,.06,.94,1],[0,.10,.90,1],.030,GEAR,-.004,.03)
    K.save(VEST)
    # the backpack hangs from the chest as one stiff thing
    K=Kit(q);hs=[r for x in(.003,-.083,.081) for y in(1.28,1.1,1.2,1.38) for r in[any_.ray(np.array([x,y,-.03]),np.array([0,0,1.]))] if r];hb=hs[0];zb=max(r[0][2] for r in hs)
    def bag(rows,k,m,x0=0,p=3.2): # rows: y, half width, z in front, z behind, edge
        G=[];V=[];mid=lambda r:(r[0],.0004,(r[2]+r[3])/2,(r[2]+r[3])/2+.0004,r[4]);rows=[mid(rows[0])]+list(rows[1:-1])+[mid(rows[-1])]
        for y,w,a,b,e in rows:
            t=np.arange(k+1)/k*2*np.pi+np.pi/k;c,s_=np.cos(t),np.sin(t);r=(abs(c)**p+abs(s_)**p)**(-1/p);G.append(np.stack([x0+w*c*r,np.full(k+1,y),(a+b)/2+(b-a)/2*s_*r],1));V.append([e]*(k+1))
        G=np.array(G);n=len(G);o=len(K.P);K.sheet(G,np.tile(hb[1],(n,k+1,1)),np.tile(np.array((1,1,0.)),(n,k+1,1)),m,V)
    if q:
        bag([(1.012,.02,zb+.03,zb+.05,1),(1.014,.112,zb+.004,zb+.120,1),(1.030,.138,zb-.012,zb+.148,.3),(1.10,.148,zb-.018,zb+.165,0),(1.22,.148,zb-.018,zb+.160,0),(1.33,.142,zb-.018,zb+.146,0),(1.405,.128,zb-.016,zb+.128,0),(1.440,.104,zb-.004,zb+.104,.3),(1.452,.02,zb+.03,zb+.06,1)],20,BAG)
        bag([(1.322,.143,zb+.03,zb+.158,1),(1.330,.149,zb+.022,zb+.166,1),(1.400,.140,zb+.0,zb+.148,0),(1.448,.114,zb+.0,zb+.118,.2),(1.463,.02,zb+.04,zb+.06,.6)],20,WEB)
        bag([(1.046,.03,zb+.15,zb+.17,1),(1.050,.100,zb+.13,zb+.190,1),(1.068,.112,zb+.12,zb+.208,.2),(1.20,.110,zb+.12,zb+.204,0),(1.226,.098,zb+.12,zb+.186,.8),(1.230,.03,zb+.14,zb+.165,1)],14,BAG)
        for s in(-1,1):
            bag([(1.040,.008,zb+.06,zb+.08,1),(1.044,.024,zb+.034,zb+.108,1),(1.06,.031,zb+.022,zb+.118,.2),(1.17,.031,zb+.022,zb+.118,.2),(1.186,.026,zb+.030,zb+.110,1),(1.188,.008,zb+.06,zb+.08,1)],10,BAG,s*.156)
            bag([(1.10,.0115,zb+.15,zb+.171,0),(1.33,.0115,zb+.13,zb+.170,0)],4,WEB,s*.123)
    else:bag([(1.015,.015,zb+.05,zb+.08,1),(1.02,.135,zb-.01,zb+.15,.5),(1.22,.150,zb-.018,zb+.19,0),(1.41,.130,zb-.016,zb+.135,0),(1.455,.015,zb+.03,zb+.07,.5)],6,BAG,p=4)
    for s in(-1,1): # the straps: over the shoulder, then under the arm and back to the bag
        n=16 if q else 4;X=lambda u:s*np.interp(u,[0,.35,.7,1],[.088,.112,.128,.140]);K.lay(both if q else any_,lambda u,v:over(X(u)+(v-.5)*.052,np.pi-1.02-(np.pi-1.02+.42)*u),n,4 if q else 1,WEB,lambda u,v:(.034-.010*u if .1<v<.9 else .006) if q else .034,v=[[abs(j/(4 if q else 1)-.5)*2 for j in range(5 if q else 2)]]*(n+1))
        if q:K.lay(any_,lambda u,v:ring(s*np.interp(u,[0,1],[.86,2.35]),1.135-.075*u+(v-.5)*.024),10,2,WEB,lambda u,v:.012 if v==.5 else .008,v=[[1.,0.,1.]]*11)
    K.save(PACK)
    # the helmet: an egg with a rim that is high over the brow and low in the neck. HAT in src/figure.js cuts the hair along the same rim
    K=Kit(q);C=np.array([0,1.648,-.004]);R_=np.array([.116,.140,.129]);k=28 if q else 8;rows=[0,.16,.34,.52,.70,.86,1] if q else [0,.45,.8,1]
    def rim(cz):return 1.640+(.048 if cz<0 else -.036)*cz*cz # cz: -1 at the front, 1 at the back
    def dome(grow,rows,a0=0,a1=2*np.pi,k=k):
        G=np.zeros((len(rows),k+1,3))
        for j in range(k+1):
            a=a0+(a1-a0)*j/k;x,z=np.sin(a),-np.cos(a);end=np.arccos(np.clip((rim(z)-C[1])/R_[1],-1,1))
            for i,u in enumerate(rows):e=end*u;f=1+.035*u**3*(z>0)*z;G[i,j]=C+(R_+grow)*[np.sin(e)*x*f,np.cos(e),np.sin(e)*z*f]
        return G
    def hard(G,m,v):K.sheet(G,np.zeros_like(G),np.tile(np.array((2,2,0.)),G.shape[:2]+(1,)),m,v)
    G=dome(0,rows);
    if q:
        e_=G[-1]-C;L=[G]+[(C+e_*[f,1,f]+[0,d,0])[None] for f,d in((1.035,-.002),(1.030,-.009),(.93,-.007),(.86,.012))];G=np.concatenate(L);hard(G,SHELL,[[0.]*(k+1)]*len(rows)+[[1.]*(k+1)]*4)
        a=.30;M=dome(.006,[.60,.63,.80,.83],-a,a,5);M[0]=dome(-.002,[.60],-a,a,5)[0];M[-1]=dome(-.002,[.83],-a,a,5)[0];M[:,0]=dome(-.002,[.60,.63,.80,.83],-a*1.03,a,5)[:,0];M[:,-1]=dome(-.002,[.60,.63,.80,.83],-a,a*1.03,5)[:,-1];hard(M,WEB,[[1.]*6]*4)
        for s in(-1,1):
            r=[.74,.755,.86,.875];M=dome(.009,r,s*1.0,s*2.2,8);N=dome(-.002,r,s*1.0,s*2.2,8);M[0],M[-1],M[:,0],M[:,-1]=N[0],N[-1],N[:,0],N[:,-1];hard(M,WEB,[[1.]*9]*4)
    else:hard(G,SHELL,[[0.]*(k+1)]*len(rows))
    K.save(HELMET)
    # ---- for the cold: a knitted hat with a turned-up brim, on the same rim as the helmet, and a scarf. Both in the colour of L.hat
    K=Kit(q);R_=np.array([.1115,.126,.122])
    if q:
        G=dome(0,[0,.14,.30,.48,.66,.84],k=24);G[:3]+=np.array([0,.004,.006]);a=np.arange(25)/24*2*np.pi;hard(G,KNIT,[[0.]*25]*6)
        B=dome(.0065,[.70,.72,.86,.985,1.0],k=24);B[0]=dome(-.001,[.71],k=24)[0];B[-1]=dome(-.004,[.985],k=24)[0];B[2]+=(B[2]-C)*[.018,0,.018];hard(B,KNIT,[[.75]*25,[.6]*25,[.6]*25,[.6]*25,[1.]*25])
        t=np.linspace(0,np.pi,7);b=np.linspace(0,2*np.pi,11);rr=.0290*(1+.07*np.sin(5*b[None]+np.arange(7)[:,None]*2.1)*np.sin(t)[:,None]);rr[:,-1]=rr[:,0]
        hard(np.stack([rr*np.sin(t)[:,None]*np.sin(b)[None],C[1]+R_[1]+.022+rr*np.cos(t)[:,None]*np.ones(11),.006-rr*np.sin(t)[:,None]*np.cos(b)[None]],-1),POM,[[0.]*11]*7)
    else:
        hard(dome(.002,[0,.45,.76]),KNIT,[[0.]*9]*3);hard(dome(.008,[.74,1.]),KNIT,[[.6]*9]*2);r=.028;y=C[1]+R_[1]+.020;hard(np.array([[(r*s*np.sin(i*np.pi/2),y+r*c,.006-r*s*np.cos(i*np.pi/2)) for i in range(5)] for c,s in((1,0),(0,1),(-1,0))]),POM,[[0.]*5]*3)
    K.save(BEANIE)
    K=Kit(q);h1=any_.ray(np.array([0,1.36,-.6]),np.array([0,0,1.]),1)[1]
    def wrap(y,ax,z0,z1,th,hi,tilt,ph): # once round the neck: a soft roll, flatter than it is high
        m,k=(9,26) if q else (4,8);G=np.zeros((m+1,k+1,3))
        for j in range(k+1):
            a=(j%k)/k*2*np.pi;x,z=np.sin(a),-np.cos(a);c=np.array([ax*x,y+.016*z+tilt*x,(z0+z1)/2+(z1-z0)/2*z])
            for i in range(m+1):
                b=(i%m)/m*2*np.pi;f=1+(.13*np.sin(3*b+a*2+ph)+.07*np.sin(5*a+b+ph) if q else 0);G[i,j]=c+np.array([x*np.cos(b)*th*f,np.sin(b)*hi*f,z*np.cos(b)*th*f])
        K.sheet(G,np.tile(h1*.5,(m+1,k+1,1)),np.tile(np.array((1,2,46.)),(m+1,k+1,1)),KNIT,[[.30+.25*(np.sin((i%m)/m*2*np.pi)<-.5)]*(k+1) for i in range(m+1)])
    if q:wrap(1.462,.092,-.112,.062,.021,.027,.006,0.);wrap(1.492,.080,-.098,.052,.018,.022,-.007,2.)
    else:wrap(1.474,.088,-.108,.058,.022,.038,0,0.)
    for x,y0,y1,w,lf in((-.034,1.452,1.150,.074,.013),(.030,1.448,1.235,.070,.018)): # the two ends hang down in front
        n,k=(12,4) if q else (3,1);K.lay(any_,lambda u,v:front(x*(1+.35*u)+(v-.5)*w*(.72+.28*min(1,u*3)),y0+(y1-y0)*u),n,k,KNIT,lambda u,v:(lf+.006*np.sin(v*7+u*5) if .1<v<.9 and u<1 else lf-.010) if q else lf+.008,near=1,v=[[.30 if i<n else 1.]*(k+1) for i in range(n+1)])
    K.save(SCARF)
js=json.dumps(h,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(f'{o}/people.bin','wb').write(struct.pack('<I',len(js))+js+blob)
