# python3 -I tools/people/costume.py private   After kit.py, before close.py. What people wear on the maps of another time. Every part has a
# `set`, medieval or japan, and takes the place of the work clothes and the fighter's helmet with the same bit there (ERA in
# src/figure.js), so it needs no bit, no picture and no file of its own. Made like kit.py: laid on the clothes by rays, zone 14.
# uv.x is below 0: -(material + .5) / 16; uv.y is 1 at a rim.
import sys,json,struct,numpy as np
o=sys.argv[1];S=32;b=open(f'{o}/people.bin','rb').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);d=b[4+n:];blob=d;pi=np.pi
POLICE,FIRE,APRON,HELMET,HOOD,COWL,JACKET,SHORTS=1<<18,1<<22,1<<23,2048,1<<17,1<<20,2,8
STEEL,MAIL,WOOL,TABARD,LEATHER,LAME,GOLD,WRAP,HOODING,CLAY,KNOT,CORD,STRAW=range(13)
if any(p.get('set') for p in h['parts']):sys.exit('the costumes are in already: run private.sh')
def unstep(b,s):a=np.frombuffer(b,np.uint8);k=len(a)//s;return np.stack([np.cumsum(a[i*k:(i+1)*k],dtype=np.uint8) for i in range(s)],1)
step=lambda a:np.concatenate([np.diff(a[:,k].astype(np.int16),prepend=0).astype(np.uint8) for k in range(a.shape[1])]).tobytes()
smooth=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(v,float)-a)/(b-a),0,1));A=lambda *v:np.array(v,float);unit=lambda v:v/max(1e-12,np.linalg.norm(v))
def part(k,q):
    p=[p for p in h['parts'] if p['k']==k and p['q']==q and (p.get('l') or 1)==1][0];r=unstep(d[p['v']:p['v']+p['n']*S],S);x=unstep(d[p['x']:p['x']+p['i']*2],2).copy().view('<u2').reshape(-1,3).astype(int)
    return r[:,:6].copy().view('<i2')/16000,x,r[:,22:28].copy().view('<i2')/50000,r[:,28:31].astype(float)
class Cloth: # garments as one surface. arms: None all of it, 0 without the sleeves, 1 only the sleeves
    def __init__(s,names,q,arms=None):
        V,X,H,W=[],[],[],[];o=0
        for k in names:v,x,e,w=part(k,q);keep=(np.isin(w[x,0],(3,4,5,6,7,8))|(np.isin(w[x,1],(3,4,5,6,7,8))&(w[x,2]>60))).any(1);x=x if arms is None else x[keep==bool(arms)];V.append(v);X.append(x+o);H.append(e);W.append(w);o+=len(v)
        s.V,s.X,s.H,s.W=map(np.concatenate,(V,X,H,W));s.T=s.V[s.X]
    def ray(s,O,D,near=0,lim=9.):
        a,e1,e2=s.T[:,0],s.T[:,1]-s.T[:,0],s.T[:,2]-s.T[:,0];p=np.cross(D,e2);t=(e1*p).sum(1);t=np.where(abs(t)<1e-14,1e-14,t);g=O-a;u=(g*p).sum(1)/t;q=np.cross(g,e1);v=(q@D)/t;l=(e2*q).sum(1)/t
        ok=np.where((u>-1e-4)&(v>-1e-4)&(u+v<1.0002)&(l>0)&(l<lim))[0]
        if not len(ok):return None
        i=ok[l[ok].argmin() if near else l[ok].argmax()];w=np.array([1-u[i]-v[i],u[i],v[i]]);c=s.X[i];return O+D*l[i],w@s.H[c],s.W[c[w.argmax()]],l[i]
Q=lambda a,s:np.round(np.asarray(a)*s).astype('<i2').view(np.uint8).reshape(len(a),-1)
def edges(n,k,rows=(0,-1),cols=(0,-1)):
    v=np.zeros((n,k))
    for i in rows:v[i]=1
    for j in cols:v[:,j]=1
    return v
class Suit:
    def __init__(s,set_,bit,q):s.set,s.bit,s.q=set_,bit,q;s.P,s.N,s.U,s.H,s.W,s.X=[],[],[],[],[],[]
    # P[i,j]: a grid of points; H how a heavy body moves them, W their joints; mid: what the faces look away from
    def sheet(s,P,W,m,H=None,v=None,mid=None,hard=0):
        n,k=P.shape[:2];H=np.zeros_like(P) if H is None else H;W=np.tile(np.array(W,float),(n,k,1)) if np.ndim(W)==1 else W;wrap=np.allclose(P[:,0],P[:,-1],atol=1e-5);o=len(s.P);i=np.arange(n*k).reshape(n,k);F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,3);v=np.zeros((n,k)) if v is None else np.asarray(v,float);P,H,W,v=P.reshape(-1,3),H.reshape(-1,3),W.reshape(-1,3),v.ravel()
        g=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);ok=np.linalg.norm(g,axis=1)>1e-9;F,g=F[ok],g[ok];c=np.array([0,P[:,1].mean(),-.02]) if mid is None else np.asarray(mid,float)
        if (g*(P[F].mean(1)-c)).sum()<0:F,g=F[:,::-1],-g
        if hard:P,H,W,v=P[F].reshape(-1,3),H[F].reshape(-1,3),W[F].reshape(-1,3),v[F].ravel();N=np.repeat(g,3,0);F=np.arange(len(P)).reshape(-1,3)
        else:
            N=np.zeros_like(P)
            for a in range(3):np.add.at(N,F[:,a],g)
            if wrap:N[i[:,0]]=N[i[:,-1]]=N[i[:,0]]+N[i[:,-1]]
        s.P+=list(P);s.N+=list(N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12));s.H+=list(H);s.W+=list(W);s.U+=[(-(m+.5)/16,a if s.q else 0) for a in v];s.X+=list(F+o)
    def save(s):
        global blob;P=np.array(s.P);N=np.round(np.array(s.N)*127).astype(np.int8).view(np.uint8);v=step(np.concatenate([Q(P,16000),Q(s.U,32000),N,N,np.zeros((len(P),6),np.uint8),Q(s.H,50000),np.array(s.W).astype(np.uint8),np.full((len(P),1),200,np.uint8)],1));x=step(np.array(s.X).astype('<u2').view(np.uint8).reshape(-1,2))
        h['parts'].append(dict(k='costume',set=s.set,q=s.q,z=14,b=s.bit,v=len(blob),n=len(P),x=len(blob)+len(v),i=len(s.X)*3));blob+=v+x;print(s.set,s.bit,'near' if s.q else 'far',len(s.X),'triangles')
    # ---- round the trunk: rows at the heights ys, k steps from angle a0 to a1 (0 is the front, pi/2 the wearer's right). fall: it hangs, so no row
    # is narrower than the one above; flare(a, y): added width; pull: how far hollows are bridged
    def trunk(s,C,ys,k,m,t,a0=0,a1=2*pi,fall=0,flare=None,pull=1,v=None,cz=-.03,legs=0,tilt=0,min_=None,narrow=None):
        n=len(ys);full=a1-a0>6.28;R=np.zeros((n,k+1));H=np.zeros((n,k+1,3));W=np.zeros((n,k+1,3));An=np.linspace(a0,a1,k+1);O=lambda y:A(0,y,cz)
        for i,y in enumerate(ys):
            for j,a in enumerate(An if narrow is None else (a0+a1)/2+(An-(a0+a1)/2)*narrow(y)):
                r=C.ray(O(y),A(np.sin(a),0,-np.cos(a)));R[i,j]=r[3] if r else np.nan
                if r:H[i,j],W[i,j]=r[1],r[2]
                elif i:H[i,j],W[i,j]=H[i-1,j],W[i-1,j]
        for i in range(n):
            if np.isnan(R[i]).all():R[i]=R[i-1]
            R[i]=np.where(np.isnan(R[i]),np.nanmean(R[i]),R[i])
        for _ in range(pull):
            r=np.concatenate([R[:,-2:-1],R,R[:,1:2]],1) if full else np.pad(R,((0,0),(1,1)),'edge');R=np.maximum(R,(r[:,:-2]+r[:,2:])/2);r=np.concatenate([R[:,-2:-1],R,R[:,1:2]],1) if full else np.pad(R,((0,0),(1,1)),'edge');R=np.maximum(R,(r[:,:-2]+r[:,1:-1]*2+r[:,2:])/4)
        if min_ is not None:R=np.maximum(R,min_)
        P=np.zeros((n,k+1,3))
        for i,y in enumerate(ys):
            if fall and i:R[i]=np.maximum(R[i],R[i-1])
            for j,a in enumerate(An if narrow is None else (a0+a1)/2+(An-(a0+a1)/2)*narrow(y)):
                e=R[i,j]+(t(i/(n-1),j/k) if callable(t) else t)+(flare(a,y) if flare else 0);P[i,j]=O(y)+A(np.sin(a),0,-np.cos(a))*e+A(0,tilt*np.cos(a),0)
                if legs==2 and y<.99: # down to the shins: from the hips to the thighs, then both legs share what is between them
                    x=P[i,j,0];l=round(float(smooth(-.10,.10,x))*255);W[i,j]=(0,9 if x<0 else 10,round(float(smooth(.96,.82,y)*smooth(0,.06,abs(x))*.95)*255)) if y>.80 else (9,10,l) if y>.50 else (11,12,l)
                elif legs and y<.99:x=P[i,j,0];g=smooth(.96,.80,y)*smooth(0,.06,abs(x))*.95;W[i,j]=(0,9 if x<0 else 10,round(float(g)*255))
        s.sheet(P,W,m,H,v);return P
    # ---- round an arm or a leg, from the joint a to the joint b. arc: only a part of the way round, about the direction `out`
    def limb(s,C,a,b,ts,k,m,t,out=None,arc=2*pi,w=None,v=None,lim=.13,off=0):
        a,b=A(*a),A(*b);d_=unit(b-a);out=unit(A(0,0,-1.) if out is None else A(*out));out=unit(out-d_*(out@d_));sd=np.cross(d_,out);n=len(ts);P=np.zeros((n,k+1,3));H=np.zeros((n,k+1,3));W=np.zeros((n,k+1,3));R=np.zeros((n,k+1))
        for i,u in enumerate(ts):
            for j in range(k+1):
                q=off+(j/k-.5)*arc;D=out*np.cos(q)+sd*np.sin(q);r=C.ray(a+(b-a)*u,D,0,lim);P[i,j]=D;R[i,j]=r[3] if r else np.nan
                if r:H[i,j],W[i,j]=r[1],r[2]
            if lim<.1: # a ray between the legs can find the other one: take the joints of the front instead
                f=C.ray(a+(b-a)*u,out,0,lim)
                for j in range(k+1):
                    if W[i,j,0]<9 or W[i,j,0]%2!=(a[0]<0) or (W[i,j,1]>8 and W[i,j,1]%2!=(a[0]<0)) or np.isnan(R[i,j]):H[i,j],W[i,j]=f[1],f[2]
        R=np.where(np.isnan(R),np.nanmean(R),R)
        if lim<.1:R=np.minimum(R,np.median(R,1,keepdims=True)*1.18) # a ray between the legs finds the other one
        if arc>6.28:e=np.concatenate([R[:,-2:-1],R,R[:,1:2]],1);R=np.maximum(R,(e[:,:-2]+e[:,2:])/2)
        for i,u in enumerate(ts):
            for j in range(k+1):P[i,j]=a+(b-a)*u+P[i,j]*(R[i,j]+(t(i/(n-1),j/k) if callable(t) else t))
        s.sheet(P,W if w is None else w,m,H,v,(a+b)/2);return P
    # ---- over the shoulder on the side z, between x0 and x1 from the middle; t0 towards the front, pi/2 is up
    def over(s,C,z,x0,x1,t0,t1,n,k,m,t,rim):
        O=lambda x:A(z*x,1.27,-.018);R=np.full((n,k+1),np.nan);P=np.zeros((n,k+1,3));H=np.zeros_like(P);ts=np.linspace(t0,t1,n);xs=np.linspace(x0,x1,k+1)
        for i,a in enumerate(ts):
            for j,x in enumerate(xs):r=C.ray(O(x),A(0,np.sin(a),-np.cos(a)));P[i,j]=(0,np.sin(a),-np.cos(a));R[i,j]=r[3] if r else np.nan;H[i,j]=r[1] if r else 0
            g=np.isnan(R[i]);R[i]=np.nan if g.all() else np.interp(xs,xs[~g],R[i][~g])
        g=np.isnan(R[:,0])
        for j in range(k+1):R[g,j]=np.interp(ts[g],ts[~g],R[~g,j])
        for i in range(n):
            for j in range(k+1):P[i,j]=O(xs[j])+P[i,j]*(R[i,j]+(t if 0<j<k or not s.q else rim))
        s.sheet(P,(1,1,0),m,H,edges(n,k+1,()),(z*(x0+x1)/2,1.2,-.018))
    # ---- something that hangs round the neck and lies on the shoulders: el: how steep each row's rays go up from the middle of the chest
    def cape(s,C,el,k,m,t,v=None,top=None,a0=0):
        O=A(0,1.27,-.018);n=len(el);P=np.zeros((n,k+1,3));H=np.zeros((n,k+1,3));W=np.tile(A(1,1,0),(n,k+1,1));R=np.zeros((n,k+1))
        for i,e in enumerate(el):
            for j in range(k+1):
                a=a0+(2*pi-2*a0)*j/k;D=A(np.sin(a)*np.cos(e),np.sin(e),-np.cos(a)*np.cos(e));r=C.ray(O,D);P[i,j]=D;R[i,j]=r[3] if r else np.nan
                if r:H[i,j]=r[1];W[i,j]=r[2] if r[2][0] in(1,3,4) else (1,1,0)
            R[i]=np.where(np.isnan(R[i]),np.nanmean(R[i]) if not np.isnan(R[i]).all() else .2,R[i])
        for _ in range(2):r=np.concatenate([R[:,-2:-1],R,R[:,1:2]],1);R=np.maximum(R,(r[:,:-2]+r[:,1:-1]+r[:,2:])/3)
        for i in range(n):
            for j in range(k+1):P[i,j]=O+P[i,j]*(R[i,j]+(t(i/(n-1),j/k) if callable(t) else t))
        if top is not None:P=np.concatenate([top,P]);H=np.concatenate([np.zeros_like(top),H]);W=np.concatenate([np.stack([np.full(top.shape[:2],1.),np.full(top.shape[:2],2.),smooth(1.44,1.52,top[...,1])*255],-1),W]);v=None if v is None else v
        s.sheet(P,W,m,H,v);return P
    # ---- round the head: rows (height, how far off the head, half the opening in front). The nine heads are taken as one
    def head(s,rows,k,m,v=None,w=(2,2,0),only=None):
        P=np.zeros((len(rows),k+1,3))
        for i,(y,t,a0) in enumerate(rows):
            for j in range(k+1):a=a0+(2*pi-2*a0)*j/k;P[i,j]=skull(s.q,y,a,t)
        W=np.tile(A(*w),(len(rows),k+1,1));y=P[...,1];W=np.stack([np.ones_like(y),np.full_like(y,2.),smooth(1.44,1.52,y)*255],-1) if w==(2,2,0) else W;s.sheet(P,W,m,None,v);return P
SK={}
def skull(q,y,a,t): # the outside of all the heads at one height, as a smooth ring; above 1.70 it closes to a crown
    if 'g' not in SK:
        C=Cloth([f'head_{i}' for i in range(1,10)],0);ys=np.arange(1.44,1.7801,.02);an=np.arange(24)/24*2*pi;R=np.zeros((len(ys),24))
        for i,Y in enumerate(ys):
            for j,e in enumerate(an):r=C.ray(A(0,Y,-.02),A(np.sin(e),0,-np.cos(e)));R[i,j]=r[3] if r else np.nan
        for i in range(len(ys)):R[i]=np.where(np.isnan(R[i]),np.nanmean(R[i]) if not np.isnan(R[i]).all() else R[i-1],R[i])
        for _ in range(2):R=np.maximum(R,(np.roll(R,1,1)+np.roll(R,-1,1))/2)
        SK['g']=(ys,R)
    ys,R=SK['g'];Y=np.clip(y,ys[0],1.70);f=np.clip((Y-ys[0])/.02,0,len(ys)-1.001);i=int(f);f-=i;g=(a/(2*pi)*24)%24;j=int(g);g-=j;r=(R[i,j]*(1-g)+R[i,(j+1)%24]*g)*(1-f)+(R[i+1,j]*(1-g)+R[i+1,(j+1)%24]*g)*f
    if y>1.70:u=np.clip((y-1.70)/(TOP-1.70),0,1);r=(r+t)*np.sqrt(max(0,1-u*u))-0*t
    else:r+=t
    return A(np.sin(a)*r,y,-.02-np.cos(a)*r)
TOP=1.815
TW=['sweater','trousers'];J={3:(-.172,1.398,.004),4:(.172,1.398,.004),5:(-.172,1.126,.004),6:(.172,1.126,.004),7:(-.172,.864,0),8:(.172,.864,0),11:(-.092,.485,-.004),12:(.092,.485,-.004),13:(-.092,.085,.004),14:(.092,.085,.004)}
for q in(1,0):
    trunk,trou,whole,sleeve=Cloth(['sweater'],q,0),Cloth(['trousers'],q),Cloth(['sweater'],q),Cloth(['sweater'],q,1);both=Cloth(TW,q,0);K=30 if q else 10;lin=np.linspace
    def belt(s,m,y0,y1,t=.010,tail=0,buckle=GOLD): # a strap round the waist
        P=s.trunk(both,[y0-.004,y0,y1,y1+.004] if q else [y0,y1],K,m,(lambda u,v:t if .1<u<.9 else t-.016) if q else t+.012,v=edges(4,K+1,(0,3),()) if q else None)
        if q:
            z=P[1][0][2];hv=both.ray(A(0,(y0+y1)/2,-.03),A(0,0,-1.))[1]
            if buckle is not None:e=np.array([[(x*.028,(y0+y1)/2+yy*(y1-y0)*.72,z-(.012 if abs(x)<1 and abs(yy)<1 else -.004)) for x in(-1,-.8,.8,1)] for yy in(-1,-.8,.8,1)]);s.sheet(e,(0,0,0),buckle,np.tile(hv,(4,5,1)),mid=(0,1,0),hard=1)
            if tail:e=np.array([[(.035+w*.016+u*.010,(y0+y1)/2-u*.19,z-.012-.010*np.sin(u*3)+(.0 if abs(w)<1 else .003)) for w in(-1,0,1)] for u in lin(0,1,5)]);s.sheet(e,(0,0,0),m,np.tile(hv,(5,3,1)),mid=(0,1,0),v=edges(5,3,(4,),()))
        return P
    def skirt(s,y1,m,t,fl,n=9,m2=None,fold=5,amp=.012,y0=.985,a0=0,a1=2*pi,k=None,v=None): # cloth from the waist down, with folds
        k=k or (40 if q else 10);ys=lin(y0,y1,n if q else 3);v=edges(len(ys),k+1,(-1,),()) if v is None else v
        return s.trunk(both,ys,k,m,t if q else t+.012,a0,a1,1,lambda a,y:(fl+amp*np.cos(a*fold*2+.6)*(1 if q else 0))*smooth(y0,y1,y),2,v,legs=1)
    # ================================================================ medieval
    # a belted wool tunic; the hose are the trousers, the sleeves the sweater, both of plain weave there
    s=Suit('medieval',APRON,q);skirt(s,.60,WOOL,.010,.060);belt(s,LEATHER,.968,1.006,.014,1)
    if q: # a purse on the belt, and a hem at the neck
        z=both.ray(A(-.10,.93,0),A(0,0,-1.));y=.925;G=np.array([[(-.115+x*.045*w,y+yy*.055,z[0][2]-.018-e) for x,e in zip((-1,-.8,0,.8,1),(-.02,.018,.026,.018,-.02))] for yy,w in((1.05,.75),(.8,.95),(0,1.06),(-.7,1.),(-1.,.6))]);s.sheet(G,(0,9,60),LEATHER,np.tile(z[1],(5,5,1)),mid=(-.11,y,0),v=edges(5,5))
    s.save()
    # the hood: a pointed cap with a cape on the shoulders, open round the face
    s=Suit('medieval',HOOD,q);k=26 if q else 10;rows=[(1.8149,.022,.0),(1.80,.022,.35),(1.77,.022,.60),(1.73,.024,.72),(1.68,.026,.78),(1.62,.026,.80),(1.57,.026,.74),(1.525,.022,.50),(1.495,.018,.12),(1.47,.016,0)] if q else [(1.8149,.03,0),(1.75,.03,.6),(1.64,.03,.8),(1.55,.03,.7),(1.48,.03,0)]
    T=np.array([[skull(q,y,a0+(2*pi-2*a0)*j/k,t) for j in range(k+1)] for y,t,a0 in rows]);T[:,:,2]+=.0;tip=smooth(1.70,1.815,T[...,1]);T[...,2]+=tip*.035;T[...,1]+=tip*.012
    if q:T+=(np.sin(np.arange(k+1)*1.7)*.002)[None,:,None]*(T-A(0,1.63,-.02))/.1
    el=np.radians([54,44,33,22,12,5] if q else [48,24,6]);v=np.zeros((len(rows)+len(el),k+1));v[-1]=1;v[1:len(rows)-2,0]=v[1:len(rows)-2,-1]=1;s.cape(whole,el,k,HOODING,lambda u,v:.016+.010*u+(.006*u*np.sin(v*2*pi*7) if q else .012),v,T);s.save()
    # a guard: mail to the elbows of the thighs, a tabard over it, a sword belt
    s=Suit('medieval',FIRE,q);skirt(s,.665,MAIL,.008,.030,8,amp=.004)
    for a0,a1 in((-1.02,1.02),(pi-1.02,pi+1.02)):
        ys=lin(1.395,.58,16 if q else 5);s.trunk(both,ys,14 if q else 4,TABARD,.022 if q else .03,a0,a1,1,lambda a,y:(.040+.012*np.cos(a*9))*smooth(.98,.58,y),2,edges(len(ys),(14 if q else 4)+1,(-1,)),legs=1,narrow=lambda y:1-.20*smooth(1.12,1.36,y))
    for z in(-1,1): # over the shoulders it is one piece
        s.over(whole,z,.052,.128,.62,pi-.62,14 if q else 4,3,TABARD,.017 if q else .042,.015)
    belt(s,LEATHER,.955,1.000,.040 if q else .045,1)
    if q:
        for z in(-1,1):s.limb(sleeve,J[5 if z<0 else 6],J[7 if z<0 else 8],[.42,.44,.86,.90],12,LEATHER,lambda u,v:.010 if 0<u<1 else .002,v=edges(4,13,cols=()))
    s.save()
    # his helmet: a wide iron brim over a mail hood that lies on the shoulders
    s=Suit('medieval',HELMET,q);k=26 if q else 10;rows=[(1.75,.012,.30),(1.70,.013,.70),(1.65,.013,.80),(1.60,.013,.80),(1.56,.014,.72),(1.527,.014,.46),(1.500,.014,.10),(1.475,.013,0)] if q else [(1.74,.02,.6),(1.64,.02,.8),(1.55,.02,.7),(1.48,.025,0)]
    T=np.array([[skull(q,y,a0+(2*pi-2*a0)*j/k,t) for j in range(k+1)] for y,t,a0 in rows]);el=np.radians([54,44,34,25,17] if q else [46,20]);v=np.zeros((len(rows)+len(el),k+1));v[-1]=.8;s.cape(whole,el,k,MAIL,.012 if q else .022,v,T)
    k=28 if q else 10;R_=A(.118,.150,.134);C=A(0,1.682,-.006);G=[]
    for u,y,f in([(0,1,0),(.25,.965,.28),(.5,.86,.55),(.75,.66,.80),(.93,.36,.965),(1,.10,1.),(1,0,1.02),(1.03,-.03,1.06),(1.3,-.13,1.40),(1.5,-.23,1.58),(1.5,-.27,1.58)] if q else [(0,1,0),(0,.75,.70),(0,.1,1.02),(0,-.22,1.58)]):G.append([C+A(np.sin(a)*R_[0]*f,R_[1]*y,-np.cos(a)*R_[2]*f) for a in lin(0,2*pi,k+1)])
    v=np.zeros((len(G),k+1));v[-1]=v[-2]=1
    if q:v[6]=.7
    s.sheet(np.array(G),(2,2,0),STEEL,None,v,C-A(0,.2,0))
    if q:s.sheet(np.array([[C+A(x*.011,R_[1]*np.sin(t)*1.0+.004*np.sin(t)*(abs(x)<1),-np.cos(t)*R_[2])*A(1,1,1)+A(0,0,-.004*np.cos(t)*(abs(x)<1)) for x in(-1,-.5,.5,1)] for t in lin(.10,pi-.10,13)]),(2,2,0),STEEL,None,edges(13,4,()),C-A(0,.2,0))
    s.save()
    # ================================================================ japan
    # samurai: a cuirass of laced rows, plates on the shoulders and thighs, guards on the forearms and shins
    s=Suit('japan',POLICE,q);ys=[1.340,1.345,1.29,1.23,1.17,1.11,1.05,.992,.985] if q else [1.34,1.16,.985];s.trunk(trunk,ys,K,LAME,(lambda u,v:.024 if 0<u<1 else .004) if q else .048,pull=5,v=edges(len(ys),K+1,(0,-1),()))
    for z in(-1,1):
        s.over(whole,z,.068,.122,.52,pi-.52,12 if q else 4,3,LAME,.022 if q else .03,.006)
        a,b=(3,5) if z<0 else (4,6);n=6 if q else 2;ts=lin(-.10,.80,n);s.limb(sleeve,J[a],J[b],ts,6 if q else 2,LAME,(lambda u,v:.030+.022*u-.010*abs(v-.5)*2) if q else .05,(z,0,-.05),2.3,(a,a,0),edges(n,(6 if q else 2)+1),lim=.12) # sode
        if q:
            s.limb(sleeve,J[b],J[7 if z<0 else 8],[.16,.18,.5,.88,.92],12,STEEL,lambda u,v:.012 if 0<u<1 else .002,v=edges(5,13,cols=()))
        s.limb(trou,J[11 if z<0 else 12],J[13 if z<0 else 14],[.04,.07,.4,.80,.84] if q else [.05,.8],12 if q else 5,STEEL,(lambda u,v:.016 if 0<u<1 else .002) if q else .022,v=edges(5,13,cols=()) if q else None,lim=.088)
    N=7 if q else 4
    for i in range(N): # seven boards that hang from it
        a=2*pi*(i+.5)/N+(pi/N if 0 else 0);w=pi/N*.93;ys=[.978,.90,.82,.74,.665] if q else [.978,.67];s.trunk(both,ys,5 if q else 2,LAME,(lambda u,v:.016+.022*u) if q else .035,a-w,a+w,1,lambda a,y:.028*smooth(.97,.66,y),2,edges(len(ys),(5 if q else 2)+1,(-1,)),legs=1)
    belt(s,CORD,.972,.998,.032 if q else .036,1,None);s.save()
    # his helmet: a ribbed bowl with a peak, a neck guard of four rows, wings, and two gold horns
    s=Suit('japan',HELMET,q);k=32 if q else 10;C=A(0,1.672,-.010);R_=A(.124,.150,.140);G=[]
    for u in(lin(0,1,8) if q else lin(0,1,4)):e=u*pi/2;G.append([C+A(np.sin(a)*R_[0]*np.sin(e),R_[1]*np.cos(e),-np.cos(a)*R_[2]*np.sin(e))*(1+(.018*np.sin(e)*(j%2) if q else 0)) for j,a in enumerate(lin(0,2*pi,k+1))])
    v=np.zeros((len(G),k+1));v[-1]=1;s.sheet(np.array(G),(2,2,0),STEEL,None,v,C)
    s.sheet(np.array([[C+A(np.sin(a)*R_[0]*f,-.004-g*(1-.5*abs(a)),-np.cos(a)*R_[2]*f) for a in lin(-1.05,1.05,9 if q else 4)] for f,g in((1.0,-.012),(1.04,0),(1.34,.022),(1.33,.028))]),(2,2,0),STEEL,None,edges(4,9 if q else 4,(-1,),()),C-A(0,.2,0)) # peak
    n=4 if q else 1
    for i in range(n): # each row hangs from under the one above and stands off it
        f0,f1=1.0+.13*i,1.20+.15*i;y0,y1=-.004-.036*i,-.052-.036*i
        if not q:f0,f1,y0,y1=1.0,1.65,-.004,-.16
        s.sheet(np.array([[C+A(np.sin(a)*R_[0]*f,y,-np.cos(a)*R_[2]*f) for a in lin(1.02,2*pi-1.02,(18 if q else 7)+1)] for f,y in((f0,y0),((f0+f1)/2+.02,(y0+y1)/2),(f1,y1))]),(2,2,0),LAME,None,edges(3,(18 if q else 7)+1,(-1,)),C)
    if q:
        for z in(-1,1):
            B=C+A(z*np.sin(1.02)*R_[0]*1.12,-.028,-np.cos(1.02)*R_[2]*1.12);s.sheet(np.array([[B+A(z*(.012+.040*u),yy*(.034-.008*u)+.010*u,-.020*u+.004) for u in(0,.5,1)] for yy in(-1,0,1)]),(2,2,0),LAME,None,edges(3,3),C)
            E=C+A(0,.020,-R_[2]*1.03);p=[];ts=lin(0,1,9)
            for t in ts:c=E+A(z*(.010+.105*np.sin(t*1.75)),.018+.175*t**1.25,-.012-.018*np.sin(t*3));w=.0115*(1-.25*t)*(1.45 if .72<t<.93 else 1 if t<.95 else .25);dr=unit(A(z*.105*1.75*np.cos(t*1.75),.175*1.25*max(t,.02)**.25,0));sd=A(-dr[1],dr[0],0);p.append([c-sd*w,c+A(0,0,-.003),c+sd*w])
            s.sheet(np.array(p),(2,2,0),GOLD,None,None,C)
        s.sheet(np.array([[C+A(x*.020*(1.1-abs(y_)*.5),.030+y_*.020,-R_[2]*1.03-.012-(.006 if x==0 and y_==0 else 0)) for x in(-1,0,1)] for y_ in(-1,0,1)]),(2,2,0),GOLD,None,None,C)
    s.save()
    # ninja: a jacket that crosses over, a sash, wrapped forearms and shins
    s=Suit('japan',FIRE,q);skirt(s,.80,WOOL,.010,.030,6,amp=.006)
    if q:
        for z in(-1,1): # the band of the collar runs from the neck across the chest into the sash; the wearer's left lies on top
            t0=.017 if z>0 else .012;n=16;P=np.zeros((n,4,3));H=np.zeros_like(P)
            for i,u in enumerate(lin(0,1,n)):
                y=1.445-.46*u;x=-z*.070+z*.150*smooth(0,1,u)*1.0;sl=A(z*.80,-1,0)/1.28;pr=A(-sl[1],sl[0],0)
                for j,w in enumerate((-1,-.7,.7,1)):p=A(x,y,0)+pr*w*.024;r=whole.ray(A(p[0],p[1],-.6),A(0,0,1.),1);P[i,j]=r[0]+A(0,0,-(t0 if abs(w)<1 else .003));H[i,j]=r[1]
            s.sheet(P,(1,1,0),WRAP,H,edges(n,4,()),(0,1.2,0))
        belt(s,WRAP,.958,1.022,.016,1,None);e=np.array([[(x*.030,.990+y*.022,both.ray(A(0,.985,-.03),A(0,0,-1.))[0][2]-.016-.016*(1-x*x*.8)*(1-y*y*.8)) for x in(-1,-.5,0,.5,1)] for y in(-1,-.4,.4,1)]);s.sheet(e,(0,0,0),WRAP,np.tile(both.ray(A(0,.985,-.03),A(0,0,-1.))[1],(4,5,1)),edges(4,5),(0,1,0))
    else:belt(s,WRAP,.958,1.022,.022)
    for z in(-1,1):
        if q:s.limb(sleeve,J[5 if z<0 else 6],J[7 if z<0 else 8],lin(.14,.94,7),12,WRAP,lambda u,v:.006 if 0<u<1 else .001,v=edges(7,13,cols=()))
        s.limb(trou,J[11 if z<0 else 12],J[13 if z<0 else 14],lin(-.02,.88,8) if q else [0,.86],12 if q else 5,WRAP,(lambda u,v:.007-.012*u if 0<u<1 else -.004) if q else .012,v=edges(8,13,cols=()) if q else None,lim=.088)
    s.save()
    # townspeople: a kimono, the wearer's left side over the right, a wide sash with a knot behind, wide sleeves
    s=Suit('japan',JACKET,q);ys=[1.395,1.385,1.32,1.25,1.18,1.11,1.05] if q else [1.39,1.22,1.05];s.trunk(trunk,ys,K,WOOL,(lambda u,v:.001+.012*smooth(0,.30,u)) if q else .024,pull=3)
    ys=lin(1.0,.30,13) if q else [1.0,.82,.56,.44,.30];k=44 if q else 12;v=edges(len(ys),k+1,(-1,),(-1,));s.trunk(both,ys,k,WOOL,(lambda u,v:.012+.012*smooth(.80,.93,v)) if q else .024,.42-2*pi-.75,.42,1,lambda a,y:(.030+.006*np.cos(a*8))*smooth(1.0,.6,y)-.012*smooth(.5,.30,y),2,v,legs=2)
    for z in((-1,1) if q else ()): # the crossed collar; the paler cloth under it is painted (figure.js)
        for m,sh,wd,t0 in((WOOL,0,.025,.023),):
            t0+=.004*(z>0);n=14;P=np.zeros((n,4,3));H=np.zeros_like(P)
            for i,u in enumerate(lin(0,.82 if m==WOOL else .56,n)):
                wd_=wd*(1 if m==WOOL else 1-smooth(.40,.56,u));y=1.436-.385*u;x=-z*(.066-sh*.8)+z*.135*smooth(-.1,1,u);sl=unit(A(z*.36,-1,0));pr=A(-sl[1],sl[0],0)
                for j,w in enumerate((-1,-.75,.75,1)):p=A(x,y+sh*.6,0)+pr*w*wd_;r=next(r for r in(whole.ray(A(p[0]*(1+.05*c),p[1]-.004*c,-.6),A(0,0,1.),1) for c in range(40)) if r);P[i,j]=A(p[0],p[1],r[0][2])+A(0,0,-(t0 if abs(w)<1 else .006));H[i,j]=r[1]
            s.sheet(P,(1,1,0),m,H,edges(n,4,()),(0,1.2,0))
    P=s.trunk(both,[.985,.990,1.045,1.10,1.105] if q else [.985,1.105],K,CORD if 0 else HOODING if 0 else CORD,(lambda u,v:.030 if .05<u<.95 else .012) if q else .040,v=edges(5,K+1,(0,4),()) if q else None)
    if q: # the knot
        r=both.ray(A(0,1.045,-.03),A(0,0,1.));e=np.array([[(x*.075,1.055+y*.045,r[0][2]+.022+.040*(1-x*x*.7)*(1-y*y*.8)*(.55+.45*abs(x))) for x in(-1,-.6,-.15,0,.15,.6,1)] for y in(-1,-.5,0,.5,1)]);s.sheet(e,(0,0,0),CORD,np.tile(r[1],(5,7,1)),edges(5,7),(0,1.05,0))
    for z in(-1,1): # the sleeves hang down behind the forearm
        a,b=J[3 if z<0 else 4],J[7 if z<0 else 8];ts=[.0,.08,.2,.34,.48,.60,.72,.84,.93,.95] if q else [.05,.5,.94];k=16 if q else 6
        s.limb(sleeve,a,b,ts,k,WOOL,lambda u,v:(.0005+.014*smooth(0,.45,u) if q else .022)+.085*smooth(.25,1,u)*max(0,-np.cos((v-.5)*2*pi))**1.5,v=edges(len(ts),k+1,(-1,),()))
    s.save()
    # the straw hat, a flat cone
    s=Suit('japan',SHORTS,q);k=28 if q else 10;C=A(0,1.6,-.02);f=lambda r:1.885-.62*r
    G=[[A(np.sin(a)*r,y,-.02-np.cos(a)*r) for a in lin(0,2*pi,k+1)] for r,y in([(0,1.882),(.012,1.880),(.05,f(.05)),(.11,f(.11)),(.17,f(.17)),(.222,f(.222)),(.232,f(.236)),(.228,f(.236)-.008)] if q else [(0,1.885),(.232,f(.232))])];s.sheet(np.array(G),(2,2,0),STRAW,None,edges(len(G),k+1,(-1,),()) if q else None,C)
    G=[[A(np.sin(a)*r,y,-.02-np.cos(a)*r) for a in lin(0,2*pi,k+1)] for r,y in((.228,f(.236)-.008),(.10,f(.10)-.012))];s.sheet(np.array(G),(2,2,0),STRAW,None,np.ones((2,k+1)),A(0,2.6,-.02));s.save()
    # the hood leaves only the eyes free
    s=Suit('japan',HOOD,q);k=28 if q else 10
    s.head([(1.8149,.014,0),(1.805,.014,0),(1.78,.014,0),(1.74,.014,0),(1.70,.013,0),(1.676,.012,0),(1.664,.008,0)] if q else [(1.8149,.022,0),(1.76,.022,0),(1.668,.022,0)],k,HOODING,edges(7,k+1,(-1,),()) if q else None)
    s.head([(1.668,.011,1.0),(1.64,.012,1.05),(1.614,.012,1.0)] if q else [(1.668,.02,1.),(1.614,.02,1.)],14 if q else 6,HOODING)
    T=np.array([[skull(q,y,2*pi*j/k,t) for j in range(k+1)] for y,t in([(1.616,.006),(1.608,.010),(1.58,.012),(1.55,.012),(1.52,.012),(1.495,.014),(1.47,.014)] if q else [(1.616,.02),(1.54,.02),(1.48,.024)])]);el=np.radians([56,47,38,31] if q else [48,34]);v=np.zeros((len(T)+len(el),k+1));v[0]=v[-1]=1;s.cape(whole,el,k,HOODING,.012 if q else .024,v,T);s.save()
    # terracotta soldier: a long robe, armour of square plates with cords, broad shoulder pieces
    s=Suit('japan',APRON,q);skirt(s,.50,WOOL,.010,.075,10);ys=[1.375,1.372,1.30,1.22,1.14,1.06,.98,.90,.835,.828] if q else [1.36,1.10,.83]
    s.trunk(both,ys,K,CLAY,(lambda u,v:.026 if 0<u<1 else .004) if q else .036,pull=4,fall=0,flare=lambda a,y:.048*smooth(1.02,.86,y),v=edges(len(ys),K+1,(0,-1),()),legs=1)
    for z in(-1,1):
        s.over(whole,z,.066,.140,.55,pi-.55,12 if q else 4,3,CLAY,.024 if q else .03,.016)
        a,b=(3,5) if z<0 else (4,6);n=6 if q else 2;s.limb(sleeve,J[a],J[b],lin(-.12,.66,n),8 if q else 3,CLAY,(lambda u,v:.026+.014*u) if q else .045,(z,0,0),3.4,(a,a,0),edges(n,(8 if q else 3)+1),lim=.12)
        s.limb(trou,J[11 if z<0 else 12],J[13 if z<0 else 14],lin(0,.86,7) if q else [0,.86],12 if q else 5,WRAP,(lambda u,v:.007-.010*u if 0<u<1 else -.004) if q else .012,v=edges(7,13,cols=()) if q else None,lim=.088)
    if q: # a rolled cloth at the neck, cords on the chest
        G=[]
        for i in range(8):
            b_=i/7*2*pi;G.append([A(np.sin(a)*(.083+.021*np.cos(b_)),1.462+.016*np.cos(a+pi)*1.0+.020*np.sin(b_),-.022-np.cos(a)*(.083+.021*np.cos(b_))) for a in lin(0,2*pi,23)])
        s.sheet(np.array(G),(1,2,50),HOODING,None,None,(0,1.462,-.022))
        # outward is away from the middle of the roll, not of the neck: turn the inner half
        for z in(-1,1):s.trunk(trunk,[1.30,1.285],2,CORD,.032,z*.35-.10,z*.35+.10)
    s.save()
    # his hair: a knot on the right of the crown with a band
    s=Suit('japan',COWL,q)
    k=10 if q else 6;B=A(.026,1.734,.026);ax=unit(A(.25,1,.18));u_=unit(np.cross(ax,A(0,0,1.)));w_=np.cross(ax,u_)
    for m,rows in((KNOT,[(0,.034),(.018,.036),(.030,.022),(.036,.022),(.050,.037),(.072,.040),(.092,.026),(.097,0)] if q else [(0,.034),(.05,.038),(.095,0)]),)+(((CORD,[(.026,.026),(.030,.029),(.037,.029),(.041,.026)]),) if q else ()):s.sheet(np.array([[B+ax*t+(u_*np.cos(a)+w_*np.sin(a))*r for a in lin(0,2*pi,k+1)] for t,r in rows]),(2,2,0),m,None,None,B+ax*.04)
    s.save()
js=json.dumps(h,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(f'{o}/people.bin','wb').write(struct.pack('<I',len(js))+js+blob);print('people.bin',len(blob)//1024,'KB, of that',(len(blob)-len(d))//1024,'for costumes')
