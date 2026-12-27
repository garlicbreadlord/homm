# The saddle horse. One body carries every coat: the colour picture holds a pale coat, and the red of the glow picture says how much of a
# spot is coat (creatures.js multiplies the coat colour in there). Mane, forelock, tail and straps are sheets laid on the finished surface.
from kinds_d import *
HAIR=lambda:Mat((.42,.42,.42),(.60,.60,.60),.62,D(fibre=(.0012,55)),cav=(.25,.25,.25))
LEATHER=lambda:Mat((.115,.050,.022),(.075,.031,.014),.46,D(pore=(.0005,300),fold=(.0009,30)),cav=(.02,.009,.005))
STEEL=lambda:Mat((.42,.41,.39),(.33,.32,.31),.30,D(),cav=(.10,.09,.08))
WOOL=lambda:Mat((.075,.028,.030),(.060,.022,.025),.94,D(fibre=(.0008,190)),cav=(.02,.008,.008))
M_COAT,M_HAIR,M_HOOF,M_SKIN,M_LEATHER,M_STEEL,M_WOOL,M_EYE=range(8)
unit=lambda v:v/(np.linalg.norm(v)+1e-9)
# a table (where, value, ...) read at x
def tab(x,T):T=np.array(T,float);return np.array([np.interp(x,T[:,0],T[:,i]) for i in range(1,T.shape[1])])
class Skin: # the surface of the blended parts, asked before the body is built
    def __init__(s,o):
        s.o=o;s.PR=np.array(o.pr,dtype=np.float32);s.PA=np.array([o.ix[p] if p else -1 for _,p in o.B],dtype=np.int32);s.DT=np.array([m.detail for m in o.mats],dtype=np.float32);L.setup(fp(s.PR),len(s.PR),ip(s.PA),len(s.PA),fp(s.DT),len(s.DT))
    def on(s,P,off):
        P=np.array(P,float);v=np.ascontiguousarray(P.reshape(-1,3),np.float32)
        for _ in range(6):L.project(fp(v),len(v),F(.12),0)
        n=np.zeros_like(v);L.normals(fp(v),len(v),F(.006),0,fp(n));return (v+n*np.reshape(off,(-1,1))).reshape(P.shape).astype(float),n.reshape(P.shape).astype(float)
    def bones(s,P):
        v=np.ascontiguousarray(np.reshape(P,(-1,3)),np.float32);bi=np.zeros((len(v),4),np.int32);bw=np.zeros((len(v),4),np.float32);L.skin(fp(v),len(v),F(.055),ip(bi),fp(bw));return [[(int(b),float(w)) for b,w in zip(a,c) if w>.02] or [(int(a[0]),1.)] for a,c in zip(bi,bw)]
    def sheet(s,P,m,b=None,zoom=1):
        P=np.array(P,float);s.o.sheet(P,[[(0,1)]]*len(P),m);e=s.o.ex[-1];e['b']=b or s.bones(P);e['zoom']=zoom;return e
    # a strap along points on the skin: w wide, lying off above it
    # parts with a mesh of their own, cut into one piece per material
    def solid(s,prs,n,b,vox=.004):
        PR=np.array([[*p[:15],0,-1,*p[17:]] for p in prs],dtype=np.float32);L.setup(fp(PR),len(PR),ip(s.PA),len(s.PA),fp(s.DT),len(s.DT));lo=np.minimum(PR[:,1:4],np.where(PR[:,:1]>.5,PR[:,1:4],PR[:,5:8])).min(0)-.25;hi=np.maximum(PR[:,1:4],np.where(PR[:,:1]>.5,PR[:,1:4],PR[:,5:8])).max(0)+.25
        nv=ctypes.c_int();ni=L.nets(fp(lo),fp(hi),F(vox),0,ctypes.byref(nv));V=np.zeros((nv.value,3),np.float32);I=np.zeros(ni,np.int32);L.take(fp(V),ip(I));import fast_simplification as fs;v,f=fs.simplify(V,I.reshape(-1,3),target_count=n,agg=5);v=np.ascontiguousarray(v,np.float32);f=np.asarray(f,int);L.project(fp(v),len(v),F(vox*2),0);nn=np.zeros_like(v);L.normals(fp(v),len(v),F(.003),0,fp(nn));q=v[f];fn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);bad=(fn*nn[f].sum(1)).sum(1)<0;f[bad]=f[bad][:,::-1]
        m=np.zeros((len(f),8),np.float32);h=np.zeros(len(f),np.float32);x=np.zeros((len(f),3),np.float32);c=np.ascontiguousarray(v[f].mean(1),np.float32);L.info(fp(c),len(c),fp(m),fp(h),fp(x));k=m.argmax(1)
        for i in np.unique(k):u,j=np.unique(f[k==i],return_inverse=True);s.o.ex.append(dict(V=v[u].astype(float),T=j.reshape(-1,3),b=[[(b,1)]]*len(u),m=int(i),t=np.zeros(len(u)),cloth=0,near=1,zoom=1.2))
        L.setup(fp(s.PR),len(s.PR),ip(s.PA),len(s.PA),fp(s.DT),len(s.DT))
    def strap(s,P,w,off,m=M_LEATHER,steps=3,zoom=2.):
        P=np.array(P,float);Q=[]
        for a,b in zip(P,P[1:]):Q+=[a+(b-a)*i/steps for i in range(steps)]
        Q,N=s.on(Q+[P[-1]],off);T=np.gradient(Q,axis=0);S=np.cross(N,T);S/=np.linalg.norm(S,axis=1)[:,None]+1e-9;return s.sheet(np.stack([Q-S*w/2,Q+S*w/2],1),m,s.bones(np.repeat(Q,2,0)),zoom)
def horse():
    o=Body('horse',1.70,[FUR((.60,.60,.60),(.53,.53,.53),(.0004,150)),HAIR(),HORN((.105,.080,.060),(.065,.050,.040)),SKIN((.030,.024,.023),(.045,.036,.034)),LEATHER(),STEEL(),WOOL(),EYE()],47);B=o.bone;r=o.r
    B('root',None,(0,1.36,.44));B('spine1','root',(0,1.38,.10));B('chest','spine1',(0,1.36,-.26));B('neck','chest',(0,1.30,-.60));B('neck2','neck',(0,1.60,-.84));B('head','neck2',(0,1.86,-1.04));B('jaw','head',(0,1.77,-1.09));B('tail','root',(0,1.45,.71));B('tail2','tail',(0,1.22,.83));B('tail3','tail2',(0,.90,.85));B('seat','spine1',(0,1.555,-.13))
    # trunk: ribs, belly, back, withers, croup
    o.ell('chest',(0,1.150,-.26),(.205,.315,.36),(-.06,0,0),.12);o.ell('spine1',(0,1.165,.10),(.262,.300,.40),(.05,0,0),.12);o.ell('root',(0,1.250,.42),(.240,.262,.32),(-.08,0,0),.14)
    o.path(['chest','chest','spine1','spine1','root','root'],[(0,1.42,-.50),(0,1.468,-.34),(0,1.405,-.10),(0,1.405,.16),(0,1.450,.42),(0,1.385,.66)],[.070,.058,.070,.078,.086,.070],.10)
    o.ell('chest',(0,1.10,-.56),(.150,.21,.12),(.25,0,0),.09)
    for s in(-1,1):o.ell('chest',(s*.085,1.06,-.635),(.085,.115,.070),(.1,0,0),.05);o.ell('root',(s*.105,1.375,.46),(.140,.130,.27),(-.10,0,0),.10)
    # neck, with a crest and a windpipe
    o.path(['chest','neck','neck2','head'],[(0,1.20,-.47),(0,1.400,-.665),(0,1.605,-.835),(0,1.79,-.985)],[.205,.140,.104,.088],.08)
    o.path(['chest','neck','neck2','head'],[(0,1.44,-.38),(0,1.565,-.600),(0,1.735,-.790),(0,1.888,-.985)],[.060,.054,.048,.044],.075)
    for s in(-1,1):o.path(['neck','neck2'],[(s*.050,1.36,-.60),(s*.040,1.68,-.90)],[.10,.062],.05)
    # head: wedge with flat cheeks, a straight nose and soft lips
    hd=[(0,1.858,-1.055),(0,1.775,-1.175),(0,1.640,-1.310),(0,1.520,-1.415)];o.path('head',hd,[.078,.070,.054,.046],.04);o.path('head',[(0,1.895,-1.080),(0,1.815,-1.205),(0,1.665,-1.345),(0,1.560,-1.440)],[.050,.040,.028,.026],.035)
    o.path('jaw',[(0,1.745,-1.095),(0,1.655,-1.200),(0,1.540,-1.330),(0,1.480,-1.385)],[.055,.040,.030,.026],.03);o.ell('head',(0,1.505,-1.445),(.050,.050,.042),(.75,0,0),.03);o.ell('head',(0,1.468,-1.440),(.037,.022,.030),(.7,0,0),.018);o.ell('jaw',(0,1.452,-1.405),(.034,.024,.030),(.6,0,0),.012)
    for s in(-1,1):
        o.ell('head',(s*.050,1.755,-1.105),(.028,.092,.080),(.55,0,0),.035);o.path('head',[(s*.068,1.790,-1.200),(s*.052,1.690,-1.285)],[.012,.009],.03);o.ell('head',(s*.066,1.850,-1.160),(.022,.016,.040),(.75,0,0),.022)
        o.ell('head',(s*.0735,1.826,-1.166),(.0215,.0225,.0265),(0,0,0),.002,M_EYE)
        for q in(1,-1):
            T=[A(s*(.0805+.0135*math.sin(pi*i/4)),1.826+q*(.0165+(.004 if q>0 else 0))*math.sin(pi*i/4)-.012*(i/4-.5),-1.140-.052*i/4) for i in range(5)];o.path('head',T,[.004,.0055,.006,.0055,.004],.004,M_SKIN)
        o.ell('head',(s*.036,1.530,-1.470),(.022,.032,.022),(.7,0,s*.3),.018);o.ell('head',(s*.044,1.524,-1.488),(.010,.021,.012),(.7,s*-.5,s*.35),.006,M_SKIN,1)
    for S,s in SS:
        e=B('ear'+S,'head',(s*.046,1.925,-1.045));d=unit(A(s*.30,.94,-.10));f=unit(A(s*.45,.05,-.9));o.path('ear'+S,[e-d*.01,e+d*.045,e+d*.095,e+d*.140,e+d*.160],[.022,.030,.030,.017,.006],.014,0,0,.36,f);o.path('ear'+S,[e+d*.040+f*.012,e+d*.095+f*.013,e+d*.135+f*.009],[.017,.019,.008],.005,M_SKIN,1,.5,f)
    # legs
    for S,s in SS:
        B('scap'+S,'chest',(s*.10,1.40,-.36));sh=B('upper'+S,'scap'+S,(s*.150,1.09,-.63));el=B('fore'+S,'upper'+S,(s*.150,.900,-.44));ca=B('paw'+S,'fore'+S,(s*.135,.500,-.475));fe=B('claw'+S,'paw'+S,(s*.135,.205,-.470))
        o.ell('scap'+S,(s*.118,1.225,-.475),(.075,.24,.125),(-.52,0,0),.08);o.ell('upper'+S,lerp(sh,el,.55)+A(-s*.004,.045,.03),(.072,.130,.105),(.7,0,0),.07);o.path(['fore'+S,'fore'+S,'paw'+S],[el+A(0,.02,-.01),lerp(el,ca,.42),ca+A(0,.03,0)],[.074,.050,.037],.05);o.ell('fore'+S,el+A(s*.006,-.085,-.018),(.054,.115,.066),(0,0,0),.04);o.ell('fore'+S,el+A(0,.035,.050),(.032,.040,.035),(0,0,0),.035)
        o.ell('paw'+S,ca+A(0,.004,-.006),(.040,.056,.043),(0,0,0),.022);o.ell('paw'+S,ca+A(0,.022,.030),(.022,.028,.020),(0,0,0),.016);o.path('paw'+S,[ca,lerp(ca,fe,.5),fe],[.032,.0245,.0275],.02);o.path('paw'+S,[ca+A(0,-.02,.026),fe+A(0,.03,.030)],[.013,.013],.012)
        hp=B('thigh'+S,'root',(s*.125,1.22,.42));kn=B('shin'+S,'thigh'+S,(s*.170,.925,.235));hk=B('hock'+S,'shin'+S,(s*.140,.600,.665));hf=B('hpaw'+S,'hock'+S,(s*.140,.215,.610))
        o.ell('thigh'+S,(s*.135,1.130,.400),(.115,.290,.225),(.35,0,0),.11);o.ell('thigh'+S,(s*.120,1.14,.575),(.098,.23,.105),(-.12,0,0),.10);o.path(['thigh'+S,'shin'+S],[(s*.130,1.03,.555),hk+A(0,.13,-.005)],[.072,.024],.07);o.ell('thigh'+S,kn+A(-s*.006,.045,.035),(.070,.110,.088),(0,0,0),.06);o.path(['shin'+S,'shin'+S,'hock'+S],[kn+A(0,-.01,.02),lerp(kn,hk,.5),hk+A(0,.03,0)],[.086,.060,.036],.055);o.path('shin'+S,[lerp(kn,hk,.40)+A(0,.10,.075),hk+A(0,.075,.040)],[.034,.013],.045)
        o.ell('hock'+S,hk+A(0,.004,.004),(.036,.060,.050),(-.35,0,0),.022);o.ell('hock'+S,hk+A(0,.045,.045),(.017,.028,.020),(-.4,0,0),.016);o.path('hock'+S,[hk,lerp(hk,hf,.5),hf],[.036,.0265,.0295],.02);o.path('hock'+S,[hk+A(0,-.02,.034),hf+A(0,.03,.030)],[.014,.013],.012)
        for b,f in(('claw'+S,fe),('hpaw'+S,hf)):
            y=f[1];o.ell(b,f+A(0,-.004,.004),(.034,.038,.040),(0,0,0),.014);o.ell(b,f+A(0,-.012,.034),(.018,.022,.016),(0,0,0),.012);o.path(b,[f,f+A(0,-y+.092,-.062)],[.0290,.036],.018)
            for a,q0,q1 in((0,.040,.050),(1,.034,.044),(-1,.034,.044)):o.cone(b,f+A(a*.010,-y+.082,-.066+abs(a)*.026),f+A(a*.012,-y+.020,-.098+abs(a)*.042),q0,q1,.010,M_HOOF)
            o.cone(b,f+A(0,-y-.075,-.06),f+A(0,-y-.074,-.06),.075,.075,.002,M_HOOF,op=1)
    # tail: a solid switch of hair with loose locks round it
    o.path(['tail','tail'],[(0,1.435,.68),(0,1.375,.765)],[.040,.040],.03);TL=[(0,1.41,.735),(0,1.29,.805),(0,1.10,.850),(0,.88,.862),(0,.66,.845),(0,.52,.825)];o.path(['tail','tail','tail2','tail3','tail3','tail3'],TL,[.032,.040,.052,.052,.036,.010],.03,M_HAIR)
    # saddle: tree, seat, pommel, cantle, and the stirrups below
    y=1.500
    o.ell('spine1',(0,y+.012,-.130),(.110,.030,.200),(0,0,0),.02,M_LEATHER);o.ell('spine1',(0,y+.058,-.318),(.070,.040,.034),(-.35,0,0),.03,M_LEATHER);o.path('spine1',[(-.115,y+.035,.040),(-.070,y+.078,.070),(0,y+.092,.080),(.070,y+.078,.070),(.115,y+.035,.040)],[.020,.022,.023,.022,.020],.025,M_LEATHER)
    o.ell('spine1',(0,y+.045,.058),(.105,.050,.026),(.15,0,0),.02,M_LEATHER)
    for s in(-1,1):
        o.ell('spine1',(s*.100,y-.005,-.12),(.055,.030,.17),(0,0,s*-.6),.03,M_LEATHER);o.path('spine1',[(s*.045,y+.050,-.325),(s*.100,y-.005,-.300)],[.022,.022],.025,M_LEATHER)
        c=A(s*.335,.835,-.165);P=[c+A(0,.115,0),c+A(0,.070,-.048),c+A(0,-.010,-.062),c+A(0,-.030,-.05)];Q=[c+A(0,.115,0),c+A(0,.070,.048),c+A(0,-.010,.062),c+A(0,-.030,.05)];o.path('spine1',P,[.0085]*4,.004,M_STEEL);o.path('spine1',Q,[.0085]*4,.004,M_STEEL);o.path('spine1',[P[-1],Q[-1]],[.012,.012],.004,M_STEEL,f=2.0,n=(1,0,0))
    # bit rings
    for s in(-1,1):
        b=A(s*.056,1.520,-1.388)
        for i in range(6):a,c=[b+A(0,.026*math.sin(q),.026*math.cos(q)) for q in(i*pi/3,(i+1)*pi/3)];o.cone('jaw',a,c,.0055,.0055,.002,M_STEEL)
    # ---- laid on the skin (asked of the body without the saddle)
    tk=[p for p in o.pr if int(p[14]) in(M_LEATHER,M_STEEL)];o.pr=[p for p in o.pr if int(p[14]) not in(M_LEATHER,M_STEEL)];S_=Skin(o)
    ring=lambda z,a,rx=.30,ry=.32,cy=1.20:(np.sin(a)*rx,cy+np.cos(a)*ry,z) # a: from the top of the back down the side
    def drape(z0,z1,a1,nz_,na,off,m,cut=0.,zoom=1.,both=1):
        a=np.linspace(-a1,a1,na);G=[]
        for i,z in enumerate(np.linspace(z0,z1,nz_)):
            e=abs(i/(nz_-1)*2-1)**4*cut;G.append([ring(z,x*(1-e)) for x in a])
        P,N=S_.on(G,off);P[:,:,1]=np.where(np.abs(a)<.25,np.maximum(P[:,:,1],1.47),P[:,:,1]);return S_.sheet(P,m,zoom=zoom)
    # mane: locks from the crest that fall to the right, two layers, and a few that stand up along the top
    crest=[(0,1.500,-.42),(.2,1.565,-.545),(.45,1.668,-.690),(.75,1.812,-.862),(1,1.930,-.990)]
    def lock(top,side,ln,w,out,m=M_HAIR,rows=4,lean=0.,jit=.05,b=None):
        P=[]
        for i in range(rows+1):
            t=i/rows;P.append(top+A(side*(.035*min(1,t*3)),(.012 if t==0 else 0)-ln*t,lean*t*ln+r.normal()*jit*t*ln))
        Q,N=S_.on(P,[out+.004*(1-abs(2*i/rows-1)) for i in range(rows+1)]);Q[0]=P[0];N=np.array(N);ww=[w*.8,w,w*.95,w*.66,w*.10] if rows==4 else np.linspace(w,.1*w,rows+1)
        ax=unit(tab(.5,[(0,0,.62,-.78),(1,0,.62,-.78)]));S_.sheet(np.stack([Q-ax*np.reshape(ww,(-1,1))/2-N*.006,Q+ax*np.reshape(ww,(-1,1))/2+N*.008],1),m,b or S_.bones(np.repeat([q*.5+top*.5 for q in Q],2,0)),1.2)
    for layer,(n,ln,out) in enumerate(((18,.33,.016),(16,.27,.034))):
        for i in range(n):
            t=(i+.5*layer+.3)/n;yy,zz=tab(min(t,.985),crest);lock(A(0,yy+.004,zz),1,ln*(.86+.28*r.random())*(1-.30*abs(2*t-1)**3),.088,out,lean=-.10)
    for i in range(7): # forelock
        x=(i-3)*.013;P,N=S_.on([(x*.6,1.955,-1.050),(x*1.1,1.925,-1.130),(x*1.5,1.86,-1.185),(x*1.4,1.80-.02*(i%3),-1.235)],[.006,.012,.012,.008]);w=np.array([.020,.026,.020,.002])[:,None]*A(1,0,0);S_.sheet(np.stack([P-w,P+w],1),M_HAIR,[[('head',1)]]*8,1.2)
    for i in range(16): # tail
        a=TAU*i/16+r.normal()*.12;d=A(math.sin(a),0,math.cos(a));sd=A(math.cos(a),0,-math.sin(a));e=1.02+.10*r.random();rad=[.030,.050,.062,.058,.040,.012];P=[A(*p)*A(1,1,1)+d*q*1.08+A(0,(p[1]-1.41)*(e-1),0) for p,q in zip(TL,rad)];w=np.array([.016,.022,.026,.024,.017,.002])[:,None]*sd;bn=['tail','tail','tail2','tail3','tail3','tail3'];bb=[[('tail',1)],[('tail',.7),('tail2',.3)],[('tail2',.7),('tail3',.3)],[('tail3',1)],[('tail3',1)],[('tail3',1)]];S_.sheet(np.stack([P-w,P+w],1),M_HAIR,[b for b in bb for _ in(0,1)],1.)
    for e in o.ex:e['near']=1
    own=len(o.ex)
    drape(-.39,.16,1.62,7,15,.016,M_WOOL,.10)                                                          # blanket
    for s in(-1,1): # flaps: under one, then the big one, cut round at the bottom
        G=[];n=7
        for i in range(n):
            t=i/(n-1);w=tab(t,[(0,.13),(.3,.150),(.7,.150),(.9,.115),(1,.060)])[0];c=-.15-.055*t;G.append([ring(c+w*u,s*(.42+1.17*t)) for u in(-1,-.5,0,.5,1)])
        P,N=S_.on(G,.030);S_.sheet(P,M_LEATHER,zoom=1.3)
        a=ring(-.155,s*.55);T=[ring(-.150-.015*i/6,s*(.55+.86*i/6)) for i in range(7)];P,N=S_.on(T,.041);P=list(P)+[A(s*.337,.955,-.165)];P=np.array(P);S_.sheet(np.stack([P-A(0,0,.016),P+A(0,0,.016)],1),M_LEATHER,[[('spine1',1)]]*(2*len(P)),2.) # stirrup leather
    S_.strap([ring(-.235,q) for q in np.linspace(1.35,2*pi-1.35,9)],.080,.012,M_WOOL,2,1.)                # girth
    hs=lambda s:[(s*.10,1.905,-1.050),(s*.105,1.80,-1.115),(s*.080,1.640,-1.270),(s*.060,1.525,-1.380)]
    for s in(-1,1):S_.strap(hs(s),.018,.0045,steps=3)                                                    # cheek pieces
    S_.strap([(-.10,1.905,-1.05),(-.05,1.965,-1.02),(.05,1.965,-1.02),(.10,1.905,-1.05)],.022,.0045)       # behind the ears
    S_.strap([(-.104,1.875,-1.075),(-.055,1.93,-1.13),(0,1.94,-1.145),(.055,1.93,-1.13),(.104,1.875,-1.075)],.020,.0045) # brow
    q=[(np.sin(a)*.09,1.665+np.cos(a)*.088,-1.282-np.cos(a)*.074) for a in np.linspace(0,TAU,9)];S_.strap(q,.020,.0045,steps=2) # nose
    S_.strap([(-.104,1.88,-1.06),(-.075,1.745,-1.04),(0,1.70,-1.05),(.075,1.745,-1.04),(.104,1.88,-1.06)],.013,.0045)     # throat
    # reins: from the bit along the neck to the hands, over the withers
    for s in(-1,1):
        R=[A(s*.058,1.520,-1.375),A(s*.115,1.530,-1.19),A(s*.165,1.545,-.98),A(s*.180,1.570,-.77),A(s*.145,1.615,-.58),A(s*.055,1.655,-.44),A(0,1.660,-.40)];w=[('jaw',),('head','neck2'),('neck2','neck'),('neck',),('neck','chest'),('chest','spine1'),('spine1',)];S_.sheet(np.array([[p-A(0,.009,0),p+A(0,.009,0)] for p in R]),M_LEATHER,[[(b,1/len(x)) for b in x] for x in w for _ in(0,1)],2.)
    for e in o.ex[own:]:e['near']=1
    e=o.ex[own];e['near']=0;e['rs']=[0,6];e['cs']=[0,2,5,7,9,12,14];e=o.ex[own+1];e['near']=0;e=o.ex[own+3];e['near']=0
    S_.solid([p for p in tk if o.B[int(p[15])][0]=='spine1' and not(int(p[14])==M_STEEL)],520,'spine1');S_.solid([p for p in tk if o.B[int(p[15])][0]=='spine1' and int(p[14])==M_STEEL],260,'spine1',.003);S_.solid([p for p in tk if o.B[int(p[15])][0]=='jaw'],120,'jaw',.0022)
    for e in o.ex[own:]:e['tack']=1
    def paint(P,N,MT,ao,tt,ex,col,ro,gl,nz):
        x,y,z=P.T;ax=np.abs(x);w=MT[:,M_COAT].copy();n1=nz(P,3.2);n2=nz(P,12.);G=o.smooth
        c=A(.56,.56,.56)*np.ones_like(P);c*=(1+n1*.20+n2*.10)[:,None];c*=(1-.22*sm(1.30,1.50,y)*(z>-.5))[:,None];c*=(1+.12*sm(1.02,.90,y)*(np.abs(z)<.35))[:,None]
        mz=sm(-1.36,-1.45,z+n2*.02)*(y>1.4)*(y<1.68);k=np.zeros(len(P))        # soft dark muzzle, skin round the eyes
        k=np.maximum(k,mz)
        for s in(-1,1):k=np.maximum(k,sm(.055,.034,np.linalg.norm(P-A(s*.074,1.826,-1.166),axis=1)))
        for S,s in SS:
            for b in('claw','hpaw'):f=o.pos[b+S];q=(np.hypot(x-f[0],z-f[2])<.16);k=np.maximum(k,q*sm(.135,.108,y))
        mix(c,(.035,.028,.026),k)
        # hair lies back along the body, down on legs and shoulders
        d=np.zeros_like(P);d[:]=(0,-.35,1.);l=sm(.98,.80,y)[:,None];d=d*(1-l)+A(0,-1,.05)*l;q=sm(-.62,-.78,z)[:,None]*(y>1.2)[:,None];d=d*(1-q)+A(0,-.75,.66)*q;q=((z<-1.06)&(y>1.4))[:,None]*1.;d=d*(1-q)+A(0,.75,.66)*q;coat(P,N,nz,d,w,c,120,.18,.17)
        col[:]=col*(1-w)[:,None]+c*w[:,None];ro+=(.52+n2*.06-ro)*w
        # the mask picture: red coat, green its points (lower legs, muzzle rim, ear tips), blue mane and tail
        k=sm(.92,1.,k);yc=np.interp(-z,[.40,.545,.690,.862,1.02],[1.500,1.565,1.668,1.812,1.95]);bed=w*(z<-.44)*(z>-1.03)*sm(yc-.25,yc-.17,y+n2*.03+.02*np.sin(z*90))*((x>-.012)+0.)*(ex<0);bed=np.maximum(bed,w*(ex<0)*sm(.03,.018,ax)*sm(-1.04,-1.06,z)*sm(1.90,1.915,y)*(z>-1.13))
        leg=sm(.68,.46,y+n2*.03)*(z>-1.);ear=(y>1.93)*sm(2.00,2.06,y);pt=w*(1-k)*(1-bed)*np.maximum(leg,ear);h=MT[:,M_HAIR];B_=np.maximum(h,bed);mix(col,(.50,.50,.50),bed);mix(col,(.52,.52,.52),h*.55);o.mask=np.c_[w*(1-k)*(1-bed)*(1-np.maximum(leg,ear)),pt,B_]
        h=MT[:,M_HAIR]>.5;col[h]*=(.92+.16*np.clip(tt[h],0,1))[:,None];hf=MT[:,M_HOOF]>.5;col[hf]*=(1+.35*np.sin(y[hf]*420)*.3)[:,None]
        le=MT[:,M_LEATHER];ed=sm(.25,.9,np.abs(nz(P,9.)));col*=(1-.18*ed*le)[:,None]
        e=MT[:,M_EYE]>.5;ro[e]=.06
    o.focus=[((0,1.68,-1.24),.36,1.75)];o.paint=paint;o.air=.82
    o.ground=[(b+S,o.pos[b+S]*A(1,0,1)+A(0,0,-.10)) for S,s in SS for b in('claw','hpaw')]+[('chest',(s*.20,1.10,-.30)) for s in(-1,1)]+[('spine1',(s*.262,1.15,.1)) for s in(-1,1)]+[('root',(s*.235,1.2,.42)) for s in(-1,1)]+[('head',(s*.075,1.75,-1.1)) for s in(-1,1)]+[('neck2',(s*.10,1.6,-.83)) for s in(-1,1)]
    o.cap('chest',(0,1.15,-.45),(0,1.15,-.12),.26,1);o.cap('spine1',(0,1.16,-.05),(0,1.17,.25),.28,1);o.cap('root',(0,1.24,.34),(0,1.24,.50),.25,1);o.cap('neck',(0,1.33,-.56),(0,1.60,-.84),.13,1.5);o.cap('neck2',(0,1.60,-.84),(0,1.82,-1.02),.10,1.5);o.cap('head',(0,1.84,-1.09),(0,1.53,-1.42),.075,3)
    for S,s in SS:
        for L_,_ in F4:
            for a,b,q in zip(L_,L_[1:],(.10,.06,.038)):o.cap(a+S,o.pos[a+S],o.pos[b+S],q,.5)
    clips(o);o.meta=dict(eye=1.8,speed=1.7,runSpeed=11,double=1,frame=dict(c=[0,1.05,-.25],d=5.2,hd=1.6),seat=[0,1.555,-.13],stirrup=[.335,.815,-.165],reins=[.06,1.66,-.42],coats=1);return o,dict(tris=6000,tex=1024,far=420,vox=.0085,wd=.055)
def clips(o):
    ears=lambda q,t,k=1,b=0:q.update(earR=(-b*.5,(.25*s_(TAU*t)*k)-b*.6,0),earL=(-b*.5,(.25*s_(TAU*t+2.)*k)+b*.6,0))
    def tl(q,up,sw,t,la=.6):q['tail']=(up,0,sw*s_(TAU*t));q['tail2']=(up*.35,0,sw*.8*s_(TAU*t-la));q['tail3']=(up*.2,0,sw*.7*s_(TAU*t-2*la))
    def idle(t):
        u=s_(TAU*t);v=s_(TAU*2*t);lk=ease(t,.12,.20)*(1-ease(t,.42,.50));l2=ease(t,.58,.66)*(1-ease(t,.86,.95));q={'root.p':(.008*u,-.004+.003*v,0),'chest':(.005*v,0,0),'neck':(-.06+.02*v,.16*lk-.14*l2,0),'neck2':(-.03,.18*lk-.16*l2,0),'head':(.05-.03*v,.18*lk-.18*l2,.04*lk)};ears(q,2*t);tl(q,.02,.05+.22*l2,3*t);return stand(o,q)
    def alert(t):u=s_(TAU*t);q={'root.p':(0,.004,0),'neck':(.12,0,0),'neck2':(.08,0,0),'head':(-.10,.05*u,0)};ears(q,t,.12,-.15);tl(q,.25,.05,t);return stand(o,q)
    def graze(t):
        u=s_(TAU*t);b=s_(TAU*5*t);sw=.10*s_(TAU*t);q={'root.p':(0,-.030,-.02),'root':(-.05,0,0),'spine1':(-.04,0,0),'chest':(-.20,0,0),'neck':(-1.36+.012*b,sw,0),'neck2':(-.36,sw*.6,0),'head':(.62+.03*b,0,0),'jaw':(-.05-.05*b,0,0)};ears(q,2*t,.7);tl(q,.02,.22*max(0,u),4*t);return stand(o,q,{'clawR':(0,0,-.26,.26,0),'clawL':(0,0,.10,-.10,0),'hpawR':(0,0,.08,-.05,0)})
    def sc(q,t,ph,k):
        for i,(S,s) in enumerate(SS):q['scap'+S]=(k*c_(TAU*(t+ph[i]-.12)),0,0)
    def walk(t):
        w=s_(TAU*2*t+.6);v=s_(TAU*t);G=(.25,.75,0,.5);q={'root.p':(.012*v,-.020+.010*w,0),'root':(.008*w,.03*v,.030*v),'spine1':(-.006*w,-.02*v,-.012*v),'chest':(0,-.02*v,-.018*v),'neck':(-.12+.045*w,0,0),'neck2':(-.05+.025*w,0,0),'head':(.10-.05*w,0,0)};ears(q,t,.4);tl(q,.04,.12,t);sc(q,t,G,.10);return gait(o,q,t,G,.62,1.75,.11,.72,0,.9,.75)
    def trot(t):
        w=c_(TAU*2*t-.7);G=(0,.5,.5,0);q={'root.p':(0,-.018-.034*w,0),'root':(.012*w,0,0),'neck':(.03+.02*w,0,0),'neck2':(.0,0,0),'head':(-.06-.03*w,0,0)};ears(q,t,.2,.1);tl(q,.38,.05,2*t);sc(q,t,G,.17);return gait(o,q,t,G,.40,2.8,.20,1.05,0,.95,.72)
    def run(t):
        a=TAU*t;u=s_(a-.5);v=c_(a-.5);G=(.55,.70,.90,0);q={'root.p':(0,-.035+.055*u,0),'root':(.085*v,0,0),'spine1':(-.055*v,0,0),'chest':(-.05*v,0,0),'neck':(-.32+.10*v,0,0),'neck2':(-.13+.05*v,0,0),'head':(.24-.07*v,0,0)};ears(q,t,.05,.6);tl(q,.85+.10*u,.05,t);sc(q,t,G,.26);return gait(o,q,t,G,.19,5.5,.30,1.15,0,.95,.85)
    def jump(t): # the game carries the horse over; the clip only gathers, tucks and reaches
        g=ease(t,0,.16)*(1-ease(t,.16,.30));up=ease(t,.12,.32)*(1-ease(t,.46,.74));dn=ease(t,.52,.78)*(1-ease(t,.84,1));f=ease(t,.12,.34)*(1-ease(t,.62,.80));h=ease(t,.30,.50)*(1-ease(t,.80,.98));q={'root.p':(0,-.09*g-.05*dn,0),'root':(.26*up-.20*dn,0,0),'spine1':(-.05*up,0,0),'chest':(-.06*up,0,0),'neck':(-.10*g-.34*up+.05*dn,0,0),'neck2':(-.10*up,0,0),'head':(.22*up+.05*dn,0,0)};ears(q,0,0,.2);tl(q,.6*(f+h)*.6,0,0)
        return stand(o,q,{**{'claw'+S:(0,.62*f,-.06*f,-1.25*f,-1.7*f) for S,s in SS},**{'hpaw'+S:(0,.40*h,.42*h-.10*g,-.75*h,-1.1*h) for S,s in SS}})
    def rear(t):
        a=ease(t,.04,.36)*(1-ease(t,.66,.96));w=s_(TAU*2.5*t)*a;x=.92*a;h=o.pos['root'];fz=.50;ry=h[1]-.10*a;q={'root.p':(0,ry-h[1],.22*a),'root':(x,0,0),'spine1':(.06*a,0,0),'neck':(-.30*a+.04*w,0,0),'neck2':(-.22*a,0,0),'head':(-.10*a,0,0),'jaw':(-.12*a,0,0)};ears(q,0,0,.5*a);tl(q,-.45*a,.1*a,2*t);q=stand(o,q,{'hpaw'+S:(0,0,-.02*a,.10*a,0) for S,s in SS})
        for i,(S,s) in enumerate(SS):
            k=w*(1 if i else -1)
            for b,v in(('upper',.35+.30*k),('fore',.75+.35*k),('paw',-1.65+.35*k),('claw',-.65)):q[b+S]=tuple(A(*q[b+S])*(1-a)+A(v*a,0,0))
        return q
    def hurt(t):k=s_(pi*t);q={'root.p':(.03*k,-.05*k,0),'root':(0,.03*k,.05*k),'chest':(.04*k,.06*k,0),'neck':(.20*k,.20*k,0),'neck2':(.12*k,.10*k,0),'head':(-.2*k,.05*k,.1*k),'jaw':(-.18*k,0,0)};ears(q,0,0,.6*k);tl(q,.3*k,0,0);return stand(o,q)
    def die(t):
        a=ease(t,.0,.34);b=ease(t,.20,.62);z=ease(t,.55,.85);q={'root.p':(-.25*b,0,0),'root':(-.08*a*(1-b),.05*b,1.50*b),'chest':(-.14*a*(1-b),.06*b,0),'neck':(-.45*a+.25*b,0,.20*b*(1-z)-.10*z),'neck2':(-.1*a,0,.16*b*(1-z)-.06*z),'head':(.2*a-.1*b,0,.1*b*(1-z)),'jaw':(-.10*b,0,0)};tl(q,.15*a,0,0)
        for (S,s),k in zip(SS,(1.,.55)):
            f=a*(1-b);q['upper'+S]=(-.50*f+.20*b*k,0,-s*.05*b);q['fore'+S]=(.95*f+.20*b*k,0,0);q['paw'+S]=(-1.25*f-.50*b*k,0,0);q['claw'+S]=(-.4*b,0,0);q['thigh'+S]=(.50*f+.20*b*k,0,0);q['shin'+S]=(-.85*f-.25*b*k,0,0);q['hock'+S]=(.75*f+.10*b,0,0);q['hpaw'+S]=(-.4*b,0,0)
        ears(q,0,0,.25*b);return q
    o.clip('idle',7.,idle,ground=0,fr=8);o.clip('alert',2.4,alert,ground=0,fr=8);o.clip('graze',5.,graze,ground=0,fr=10);o.clip('walk',1.03,walk,ground=0,fr=24,stride=1.75);o.clip('trot',.70,trot,ground=0,fr=30,stride=2.8);o.clip('run',.50,run,ground=0,fr=40,stride=5.5)
    o.clip('jump',.90,jump,0,24,ground=0);o.clip('rear',2.0,rear,0,20,ground=0);o.clip('hurt',.45,hurt,0,20,ground=0);o.clip('die',1.6,die,0,20)
