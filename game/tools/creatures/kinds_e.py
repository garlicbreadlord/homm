# Things from the hunt for the home, and a hot meal: mounted deer and boar heads, a rolled hide, a casserole under a checked cloth.
# One bone and no clips. The mounts hang on a wall: origin at the middle of the plaque's back, looking along -z.
from core import *
from kinds_a import lerp,c_,s_,pi,TAU
from kinds_d import deer as deer_,boar as boar_,FUR,sm,mix,coat
WOOD=lambda:Mat((.15,.070,.030),(.095,.042,.018),.42,D(),cav=(.02,.01,.005))
def part(o,V,T,m,t=None):o.ex.append(dict(V=np.array(V,float),T=np.array(T),b=[[('root',1)]]*len(V),m=m,t=np.zeros(len(V)) if t is None else np.array(t,float),cloth=0))
def one(o,k,far):o.B=[('root',None)];o.pos['root']=A(0,0,0);o.ix={'root':0};o.clips={};o.caps=[];o.ground=[];o.whole=1;return o
# a shield with a stepped, bevelled rim: every step has points of its own, so that its edges stay sharp
def plaque(o,c,w,h,z0,z1,m):
    n=22;P=[]
    for i in range(n):
        a=TAU*(i+.5)/n;x,y=s_(a),c_(a);r=(abs(x)**3.4+abs(y)**3.4)**(-1/3.4);x*=r;y*=r
        if y<0:x*=1-.42*(-y)**1.7 # narrows to the foot
        P.append((x,y))
    P=np.array(P);R=[(1,z0),(1,lerp0(z0,z1,.45)),(.955,lerp0(z0,z1,.62)),(.90,lerp0(z0,z1,.62)),(.865,z1)];ring=lambda q,z:[(c[0]+x*(w-(1-q)*.8*w),c[1]+y*(h-(1-q)*.8*w),z) for x,y in P]
    for (q0,za),(q1,zb) in zip(R,R[1:]):
        V=ring(q0,za)+ring(q1,zb);T=[]
        for i in range(n):j=(i+1)%n;T+=[(i,n+i,n+j),(i,n+j,j)]
        part(o,V,T,m,[1]*len(V))
    V=ring(*R[-1])+[(c[0],c[1],z1)];part(o,V,[(i,n,(i+1)%n) for i in range(n)],m,[1]*len(V))
def lerp0(a,b,t):return a+(b-a)*t
def wood(P,ex,col,ro,N,nz,on,f=1.):
    x,y,z=P[on].T;q=np.stack([x*9,y*.9,z*9],1)*f;g=nz(q,3.);h=nz(q,14.);r=np.abs(np.modf((x*22+g*2.2)*f)[0]);c=A(.150,.068,.028)*(1+g*.5+h*.45)[:,None]*(1-.35*sm(.75,.98,r))[:,None];col[on]=c;ro[on]=.38+h*.15
def mount(src,keep,c,w,h,z0,k,tris,name,brass=1):
    o,_=src();o.ex=[];ids={o.ix[n] for n in o.ix if n.startswith(keep)};L=[]
    for p in o.pr:
        if int(p[15]) in ids or int(p[16]) in ids:p[15]=0;p[16]=-1;L.append(p)
    o.pr=L;o.name=name;o.mats=o.mats+[WOOD(),Mat((.62,.42,.14),(.50,.33,.10),.28,D(),cav=(.05,.03,.01))];one(o,1,0);plaque(o,c,w,h,z0,z0-.034,5);old=o.paint
    x0,y0,z=.052,c[1]-h*.80,z0-.036;part(o,[(-x0,y0-.014,z),(x0,y0-.014,z),(x0,y0+.014,z),(-x0,y0+.014,z)],[(0,2,1),(0,3,2)],6)
    def paint(P,N,MT,ao,tt,ex,col,ro,gl,nz):
        old(P,N,MT,ao,tt,ex,col,ro,gl,nz);on=(MT[:,5]>.5);wood(P,ex,col,ro,N,nz,on)
        b=MT[:,6]>.5;x,y=P[b,0],P[b,1]-y0;q=nz(P[b],40.);cb=A(.55,.37,.13)*(1+q*.4)[:,None];ln=(np.abs(np.abs(y-.001)-.0042)<.0016)*(np.abs(x)<np.where(y>0,.034,.024))*(np.sin(x*900+np.sin(x*310)*2)>-.45);mix(cb,(.05,.03,.012),ln*.9);col[b]=cb;ro[b]=.30+q*.2;ao[on|b]=np.maximum(ao[on|b],.35)
    o.paint=paint;o.focus=[];o.fit=(A(c[0],c[1],z0),k,z0);o.meta=dict(eye=0,speed=0,runSpeed=0,frame=dict(c=[0,.12,-.2],d=2.4,hc=[0,.25,-.25],hd=1.5));return o,dict(tris=tris,tex=512,far=160,wd=.02)
def deer_mount():o,k=mount(deer_,('head','jaw','ear','neck'),(0,.885),.185,.265,-.315,.80,800,'deer_mount');return o,dict(k,vox=.0052)
def boar_mount():o,k=mount(boar_,('head','jaw','ear','neck'),(0,.63),.235,.29,-.345,.95,800,'boar_mount');return o,dict(k,vox=.0046,tris=1010)
def hide():
    o=Body('hide',.60,[FUR((.30,.175,.095),(.20,.112,.060),(.0012,80)),Mat((.62,.47,.34),(.50,.36,.25),.72,D(lump=(.002,30))),Mat((.34,.25,.14),(.24,.17,.09),.8,D(fibre=(.0012,150)))],77);o.bone('root',None,(0,0,0))
    H=.068 # half its height: it sags, wider than it is high
    for x0,x1,q in((-.262,.262,1.),(-.290,.284,.70),(-.312,.300,.40)):
        n=5 if q==1 else 2
        for x in np.linspace(x0,x1,n):o.ell('root',(x,H+.004*s_(x*14),.004*c_(x*11)),(.105 if q==1 else .02,H*q*(1+.05*s_(x*23)),.104*q),(0,.05*s_(x*9),0),.02 if q==1 else .006,0 if q==1 else 1)
        if q<1:o.cone('root',(x0,H,0),(x1,H,0),H*q,H*q,.006,1)
    for s in(-1,1):o.ell('root',(s*.345,H,0),(.075,.16,.18),(0,0,0),.008,1,1)
    for i,x in enumerate(np.linspace(-.24,.24,6)):o.ell('root',(x,.016+.004*(i%2),.108+.020*s_(i*2.3)),(.062,.0135,.040),(.16,.2*s_(i),0),.022) # the loose edge on the ground
    for x in(-.135,.14):
        o.path('root',[(x+.004*s_(a*2),H+(H-.001)*s_(a),.1015*c_(a)) for a in np.linspace(0,TAU,13)],[.0065]*13,.006,2)
    def paint(P,N,MT,ao,tt,ex,col,ro,gl,nz):
        x,y,z=P.T;w=MT[:,0]+MT[:,1];n1=nz(P,8.);n2=nz(P,26.);c=A(.33,.195,.105)*np.ones_like(P);th=np.arctan2((y-H)/H,z/.104);mix(c,(.20,.118,.066),sm(1.1,.1,np.abs(th-1.5)+n1*.35)*.6);mix(c,(.72,.66,.57),sm(.080,.112,z+n1*.03)*(y<.045)*.9);mix(c,(.60,.50,.40),sm(.225,.262,np.abs(x)+n1*.05)*.6)
        c*=(1+n1*.22+n2*.12)[:,None];d=np.stack([.012+.03*n1,-(z)/.104*.09,(y-H)/H*.09],1);d/=np.linalg.norm(d,axis=1)[:,None]+1e-6;coat(P,N,nz,d,w,c,120,.42,.26);col[:]=col*(1-w)[:,None]+c*w[:,None];ro+=(.88-ro)*w
        # the ends: raw skin, hair showing dark between the turns
        e=(np.abs(o.smooth[:,0])>.62)&(np.abs(x)>.24)&(MT[:,2]<.4)&(y>.018);r=np.hypot((y-H)/H,z/.104);u=np.modf(r*4.6-th/TAU+9+n2*.22+n1*.25)[0];k=np.clip(1-np.abs(u-.5)/.26,0,1)**.7;cc=A(.80,.64,.50)*(1+n2*.3+n1*.2)[:,None];k=np.clip(1.75-np.abs(u-.5)/.22,0,1);k=np.maximum(k,sm(.84,.90,r+n2*.06));f=A(.235,.140,.080)*(1+n2*.9+nz(P,90.)*.8)[:,None];cc=cc*(1-k)[:,None]+f*k[:,None];col[e]=cc[e];ro[e]=.75
    o.paint=paint;one(o,1,0);o.meta=dict(eye=.05,speed=0,runSpeed=0,frame=dict(c=[0,.09,0],d=1.35,hc=[0,.09,0],hd=1.0));return o,dict(tris=300,tex=512,far=80,vox=.0030,wd=.02)
def casserole():
    o=Body('casserole',.36,[Mat((.80,.76,.66),(.76,.71,.60),.16,D(),cav=(.40,.30,.20)),Mat((.8,.8,.8),(.8,.8,.8),.85,D())],78);o.bone('root',None,(0,0,0))
    o.ell('root',(0,.080,0),(.158,.086,.112),(0,0,0),.02);o.ell('root',(0,-.090,0),(.42,.106,.42),(0,0,0),.008,0,1);o.ell('root',(0,.224,0),(.30,.100,.30),(0,0,0),.006,0,1)
    for s in(-1,1):o.path('root',[(s*.140,.078,-.042),(s*.176,.080,-.036),(s*.186,.081,0),(s*.176,.080,.036),(s*.140,.078,.042)],[.0095,.0095,.0100,.0095,.0095],.008)
    n=11;V=[];U=[]
    for i in range(n):
        for j in range(n):
            u,v=(i/(n-1)*2-1),(j/(n-1)*2-1);x,z=u*.222,v*.185;rx,rz=.163,.117;r=math.hypot(x/rx,z/rz);a=math.atan2(z/rz,x/rx)
            if r<=1:y=.128+.020*(1-r*r)+.003*s_(x*60+1)*c_(z*55)
            else:
                e=math.hypot(x,z)*(1-1/r);f=.5+.5*s_(a*8+.6);g=min(e,.012);dn=max(0,e-.010);q=1+.07*min(1,e/.02)+dn*(.6+1.8*f);x,z=rx*c_(a)*q,rz*s_(a)*q;y=.128-g*.25-dn*(.95-.10*f)
            V.append((x,y,z));U.append((u,v))
    T=[]
    for i in range(n-1):
        for j in range(n-1):
            a=i*n+j
            if (i<n//2)==(j<n//2):T+=[(a,a+1,a+n+1),(a,a+n+1,a+n)]
            else:T+=[(a,a+1,a+n),(a+1,a+n+1,a+n)]
    U=np.array(U);part(o,V,T,1)
    from scipy.interpolate import LinearNDInterpolator
    Vx=np.array(V);tri=Vx[np.array(T)]
    def paint(P,N,MT,ao,tt,ex,col,ro,gl,nz):
        on=ex==0;p=P[on];c0=tri.mean(1);from_=np.zeros((len(p),2));best=np.full(len(p),1e9)
        from scipy.spatial import cKDTree
        _,near=cKDTree(c0).query(p,k=10)
        for k in range(10): # which square of the cloth a point lies on
            t=np.array(T)[near[:,k]];a,b,c=Vx[t[:,0]],Vx[t[:,1]],Vx[t[:,2]];e0,e1,e2=b-a,c-a,p-a;d00,d01,d11,d20,d21=[(i*j).sum(1) for i,j in((e0,e0),(e0,e1),(e1,e1),(e2,e0),(e2,e1))];dn=d00*d11-d01*d01+1e-18;v=(d11*d20-d01*d21)/dn;w=(d00*d21-d01*d20)/dn;out=np.maximum(0,np.maximum(-np.minimum(np.minimum(v,w),1-v-w),0))+np.abs((np.cross(e0,e1)*e2).sum(1))/np.sqrt(dn)*30;m=out<best;best[m]=out[m];uv=U[t[:,0]]*(1-v-w)[:,None]+U[t[:,1]]*v[:,None]+U[t[:,2]]*w[:,None];from_[m]=uv[m]
        u,v=from_[:,0]*.222,from_[:,1]*.185;s=.0165;st=lambda q:np.clip(.5+(s/2-np.abs(np.modf(q/(2*s)+50)[0]*2*s-s))/.0014,0,1);k=(st(u)+st(v))/2;W=A(.80,.76,.68);c=W*(1-k)[:,None]+A(.42,.030,.028)*k[:,None];th=np.sin(u*TAU/.0021)*np.sin(v*TAU/.0021);n2=nz(p,60.);hem=sm(.945,.955,np.max(np.abs(from_),1))
        c*=(1+th*.10+n2*.16)[:,None];mix(c,W*.92,hem*.0);c*=(1-.18*hem*(np.max(np.abs(from_),1)<.965))[:,None];col[on]=c;ro[on]=.86
        n1=nz(P[~on],30.);b=P[~on];cc=col[~on];mix(cc,(.10,.16,.30),sm(.004,.002,np.abs(b[:,1]-.052))*.85);mix(cc,(.10,.16,.30),sm(.0022,.001,np.abs(b[:,1]-.043))*.85);mix(cc,(.33,.18,.08),sm(.35,.6,n1)*sm(.09,.12,b[:,1])*.5);col[~on]=cc
    o.paint=paint;one(o,1,0);o.meta=dict(eye=.05,speed=0,runSpeed=0,frame=dict(c=[0,.07,0],d=.85,hc=[0,.08,0],hd=.62));return o,dict(tris=196,tex=512,far=90,vox=.0020,wd=.02)
