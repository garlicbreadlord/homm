# Fish on the line: largemouth bass, northern pike and an old channel catfish. One bone, no clips, 1 long from mouth to tail tip.
# They hang by the mouth: head up along +y, mouth at the origin, belly towards +x, tail a little bent to the belly.
from core import *
from kinds_a import c_,s_,pi,TAU
from kinds_d import sm,mix
from kinds_e import one,part
bend=lambda s:.10*np.maximum(0,s-.25)**1.7
class Fish:
    # O: outline as rows of (way from the mouth, back, belly, half as thick), all in lengths of the fish
    def __init__(f,name,O,mats,seed):
        f.O=np.array(O,float);f.o=Body(name,1.,mats,seed);f.o.bone('root',None,(0,0,0));f.fins=[]
        S=np.linspace(f.O[0,0],f.O[-1,0],30)
        for a,b in zip(S,S[1:]): # slices: flat across for a high body, flat the other way for a broad head
            for s in((a+b)/2,):
                k,l,w=f.at(s);r=(k+l)/2;f.o.ell('root',f.p(s,(l-k)/2),(r,(b-a)*2.6,w),(0,0,0),.020)
    def at(f,s):return tuple(np.interp(s,f.O[:,0],f.O[:,i]) for i in(1,2,3))
    def p(f,s,h,z=0):return(float(h+bend(np.float64(s))),-float(s),float(z))
    # a fin: root and tip as rows of (s, h, z), rays running from one to the other; cols points across
    def fin(f,root,tip,cols,rays,col,m=2,rows=3,cup=0,notch=None):
        if notch is None and cols<=6:notch=lambda u:1-.34*abs(2*u-1)**2.4
        R=np.array(root,float);T=np.array(tip,float);u=np.linspace(0,1,cols);g=lambda Q:np.stack([np.interp(u,np.linspace(0,1,len(Q)),Q[:,i]) for i in range(3)],1);a,b=g(R),g(T);P=[]
        if notch is not None:b=a+(b-a)*np.array([notch(x) for x in u])[:,None]
        for i in range(rows):
            t=i/(rows-1);q=a+(b-a)*t;q[:,2]+=cup*s_(pi*t)*np.sin(u*pi);P.append([f.p(*x) for x in q])
        f.fins.append(dict(k=len(f.o.ex),P=np.array(P),rays=rays,col=col));f.o.sheet(P,[[('root',1)]]*rows,m)
    def uv(f,fn,P): # where on the fin a point lies, 0..1 across and 0..1 out
        G=fn['P'];n,c=G.shape[:2];U=np.linspace(0,1,c);W=np.linspace(0,1,n);uu=np.linspace(0,1,60);tt=np.linspace(0,1,24);X=np.stack([[np.interp(uu,U,G[i,:,k]) for k in range(3)] for i in range(n)],0);Y=np.stack([[np.interp(tt,W,X[:,k,j]) for k in range(3)] for j in range(60)],0)
        from scipy.spatial import cKDTree
        q=np.moveaxis(Y,1,2).reshape(-1,3);d,i=cKDTree(q).query(P,k=4);w=1/(d+1e-5);w/=w.sum(1)[:,None];return (uu[i//24]*w).sum(1),(tt[i%24]*w).sum(1)
    def eye(f,s,h,z,r):
        f.eyes=(s,h,z,r)
        for q in(-1,1):f.o.ell('root',f.p(s,h,q*z),(r,r,r*.62),(0,0,0),.003,1)
    # skin(s,v,th,P,nz) -> colour, roughness; v: -1 back .. 1 belly
    def paint(f,skin,size,relief,iris,cloud=0):
        o=f.o
        def go(P,N,MT,ao,tt,ex,col,ro,gl,nz):
            s=-P[:,1];h=P[:,0]-bend(s);k,l,w=f.at(s);c=(l-k)/2;r=np.maximum((k+l)/2,.004);v=np.clip((h-c)/r,-1,1);th=np.arctan2(np.abs(P[:,2])/np.maximum(w,.004),v);B=ex<0
            C,R=skin(s,v,th,P,nz);n2=nz(P,70.);n3=nz(P,260.)
            if size: # scales: rows that lap like tiles, every second one shifted by half
                a=s/size;b=th*np.maximum(r,.03)/size*1.25;on=sm(.17,.25,s)*sm(.90,.80,s)*B*(MT[:,1]<.4)
                best=np.full(len(s),9.);e=np.zeros(len(s));gx=np.zeros(len(s));gy=np.zeros(len(s)) # round tiles, each over the one behind it: the foremost that reaches a point is the one seen
                for q in(0,1,2):
                    i=np.floor(a*2)-q;fa=a-i/2;fb=np.modf(b+.5*(i%2)+50)[0]-.5;d=np.hypot(fa,fb*1.12);z=(d<.80)&(best>8);best[z]=d[z];e[z]=sm(.56,.80,d)[z];gx[z]=fa[z];gy[z]=fb[z]
                k_=on*(1-.6*sm(.3,.7,v));C=C*(1-.42*e*k_+.10*(1-e)*k_)[:,None];ds=A(0,-1,0)-N*(-N[:,1])[:,None];ds/=np.linalg.norm(ds,axis=1)[:,None]+1e-6;da=np.cross(N,ds);sg=np.where(P[:,2]>0,1.,-1.);N+=relief*on[:,None]*(ds*(gx*1.2-.2)[:,None]+da*(gy*sg)[:,None]);N/=np.linalg.norm(N,axis=1)[:,None]
            C=C*(1+n2*.22+n3*.14)[:,None];col[B]=C[B];ro[B]=np.clip(R+n2*.10,.12,.8)[B]
            es,eh,ez,er=f.eyes;jw=B*sm(.6,1.4,(h-c)/r)*sm(.16,.10,s);col*=(1-jw*.42*A(.8,.75,1.)[:,None]).T;d=np.hypot(s-es,h-eh)/er;e=B&(np.abs(P[:,2])>ez*.6)
            I=A(*iris)*(1+nz(P,220.)*.7)[:,None];I=I*(1-.75*sm(.60,.92,d))[:,None];bad=cloud*(P[:,2]>0);I=I+(A(.004,.004,.005)-I)*sm(.50,.44,d)[:,None];I=I+(A(.34,.36,.37)-I)*(bad*sm(.9,.6,d)*.8)[:,None]
            z=e*sm(1.02,.92,d);col[:]=col*(1-z)[:,None]+I*z[:,None];ro[:]=ro*(1-z)+.09*z;q=e*sm(1.30,1.08,d)*(1-z);col*=(1-.55*q)[:,None]
            for fn in f.fins:
                m=ex==fn['k']
                if not m.any():continue
                u,t=f.uv(fn,P[m]);ry=np.cos((u*fn['rays'])*TAU);cc=fn['col'](u,t,P[m],nz);cc=cc*(.80+.34*sm(-.2,.8,ry)*(1-.4*t)+nz(P[m],50.)*.25)[:,None];col[m]=cc;ro[m]=.34+.12*(ry<0);ao[m]=np.maximum(ao[m],.6)
                sl=-np.sin(u*fn['rays']*TAU);G=fn['P'];d_=G[0,-1]-G[0,0];d_/=np.linalg.norm(d_)+1e-9;N[m]+=.35*sl[:,None]*d_;N[m]/=np.linalg.norm(N[m],axis=1)[:,None]
        o.paint=go;one(o,1,0);o.focus=[((.03,-.07,0),.12,1.5)];o.meta=dict(eye=0,speed=0,runSpeed=0,frame=dict(c=[.03,-.5,0],d=2.2,hc=[.03,-.17,0],hd=.95));return o
SKIN=lambda c,r=.25:Mat(c,c,r,D(lump=(.0010,22)),cav=(.03,.03,.02))
EYE=lambda:Mat((.3,.2,.05),(.3,.2,.05),.1,D());FIN=lambda:Mat((.2,.2,.1),(.2,.2,.1),.4,D());MOUTH=lambda:Mat((.62,.40,.36),(.52,.30,.27),.3,D(lump=(.002,40)),cav=(.25,.08,.07))
arr=lambda s,c:np.array(c,float)*np.ones((len(s),3))
def jaw(f,a,b,ra,rb,flat,open_): # the lower jaw hangs open towards the belly; what lies between is mouth
    f.o.cone('root',f.p(*a),f.p(*b),ra,rb,.010,0,(1,0,0) if flat<1 else (0,0,1),flat if flat<1 else 1/flat);d=(a[0]-b[0],a[1]-b[1]);f.o.ell('root',f.p(b[0]+d[0]*.02,b[1]+d[1]*.02),(rb*(flat if flat<1 else 1)*.95,rb*1.25,rb*(1 if flat<1 else flat*.72)),(0,0,0),.012,0);s,h,rs,rh,rz=open_;f.o.ell('root',f.p(s,h),(rh,rs,rz),(0,0,0),.006,3,1)
def gill(s,h,s0,r,wd=.006): # the edge of the gill cover: a dark line, light just before it
    d=np.hypot((s-s0+r)*1.0,h*.82)-r;on=(s>s0-r*.55);return sm(wd,wd*.2,np.abs(d))*on,sm(wd*3,wd,np.abs(d+wd*2.2))*on
def bass():
    f=Fish('fish_bass',[(.012,.022,.012,.026),(.05,.050,.030,.040),(.10,.076,.062,.052),(.17,.106,.100,.064),(.26,.134,.128,.071),(.36,.146,.136,.071),(.48,.136,.120,.062),(.60,.104,.086,.046),(.70,.070,.056,.030),(.78,.049,.041,.019),(.85,.045,.041,.012),(.875,.046,.042,.008)],[SKIN((.2,.25,.1)),EYE(),FIN(),MOUTH()],91)
    jaw(f,(.155,.070),(.035,.092),.040,.020,1.35,(.050,.046,.062,.024,.030));f.eye(.098,-.034,.046,.0155)
    g=lambda u,t,P,nz:arr(u,(.155,.165,.070))*(1-.25*t)[:,None]+arr(u,(.10,.09,.03))*sm(.1,.4,nz(P,30.))[:,None]
    pale=lambda u,t,P,nz:arr(u,(.36,.33,.20))*(1-.35*t)[:,None]
    f.fin([(.30,-.130,0),(.42,-.136,0),(.535,-.112,0)],[(.345,-.185,0),(.40,-.212,0),(.475,-.196,0),(.555,-.128,0)],9,9,g,notch=lambda u:1-.10*abs(s_(u*8*pi)))
    f.fin([(.54,-.112,0),(.70,-.062,0)],[(.60,-.205,.0),(.68,-.196,.0),(.755,-.110,.0)],6,12,g)
    f.fin([(.60,.078,0),(.72,.048,0)],[(.665,.165,0),(.72,.160,0),(.775,.092,0)],5,10,g)
    f.fin([(.855,-.040,0),(.870,0,0),(.855,.036,0)],[(1.,-.135,.006),(.975,-.075,.012),(.950,0,.015),(.975,.075,.012),(1.,.130,.006)],9,18,g)
    for q in(-1,1):
        f.fin([(.255,.030,q*.054),(.262,.070,q*.048)],[(.375,-.010,q*.105),(.395,.045,q*.115),(.350,.095,q*.105)],5,10,pale,cup=q*.01)
        f.fin([(.30,.118,q*.022),(.335,.124,q*.014)],[(.395,.170,q*.045),(.425,.150,q*.030)],4,7,pale)
    def skin(s,v,th,P,nz):
        n1=nz(P,14.);n2=nz(P*A(1,.55,1),34.);c=arr(s,(.115,.150,.048));mix(c,(.225,.250,.090),sm(-.75,-.15,v+n1*.25));mix(c,(.36,.365,.185),sm(.08,.48,v+n1*.2));mix(c,(.58,.55,.43),sm(.55,.92,v+n1*.15))
        b=sm(.26,.10,np.abs(v-.02+.05*np.sin(s*21)+n1*.25+n2*.25))*sm(-.42,-.05,n2+.20*np.sin(s*58));mix(c,(.030,.038,.016),b*sm(.12,.24,s)*.9) # the dark band of blotches along the side
        mix(c,(.07,.09,.03),sm(.18,.38,n2)*(v<-.12)*.55);h=P[:,0]-bend(s);d,l=gill(s,h-.005,.232,.108);mix(c,(.03,.035,.02),d*.85);mix(c,(.50,.49,.30),l*.35);mix(c,(.05,.03,.02),sm(.004,.0015,np.abs(h-(.018+.36*s)))*(s<.125)*(s>.03)*.7)
        return c,np.full(len(s),.24)
    return f.paint(skin,.0190,.22,(.42,.24,.05)),dict(tris=820,tex=512,far=130,vox=.0042,wd=.02)
def pike():
    f=Fish('fish_pike',[(.010,.012,.006,.030),(.05,.018,.013,.032),(.10,.027,.022,.032),(.15,.042,.036,.036),(.22,.058,.054,.043),(.32,.068,.066,.047),(.45,.071,.068,.048),(.58,.067,.063,.043),(.70,.054,.050,.032),(.79,.035,.033,.019),(.87,.028,.026,.011),(.895,.029,.027,.008)],[SKIN((.2,.25,.1)),EYE(),FIN(),MOUTH()],92)
    jaw(f,(.145,.024),(.012,.058),.026,.014,.62,(.045,.027,.066,.013,.026));f.eye(.112,-.018,.031,.0105)
    def g(u,t,P,nz):c=arr(u,(.40,.225,.075))*(1-.2*t)[:,None];mix(c,(.075,.070,.030),sm(.02,.16,nz(P,34.))*.85);return c
    f.fin([(.680,-.052,0),(.800,-.030,0)],[(.730,-.125,0),(.780,-.128,0),(.845,-.070,0)],6,13,g);f.fin([(.700,.048,0),(.805,.028,0)],[(.750,.112,0),(.800,.114,0),(.850,.064,0)],6,12,g)
    f.fin([(.880,-.026,0),(.892,0,0),(.880,.024,0)],[(1.,-.098,.006),(.965,-.052,.010),(.938,0,.012),(.965,.052,.010),(1.,.094,.006)],9,18,g)
    for q in(-1,1):
        f.fin([(.232,.030,q*.028),(.245,.050,q*.020)],[(.315,.040,q*.082),(.322,.075,q*.074)],4,9,g);f.fin([(.500,.060,q*.022),(.525,.062,q*.014)],[(.575,.098,q*.044),(.592,.084,q*.034)],4,8,g)
    def skin(s,v,th,P,nz):
        n1=nz(P,16.);c=arr(s,(.075,.105,.038));mix(c,(.150,.190,.062),sm(-.7,-.1,v+n1*.2));mix(c,(.36,.37,.17),sm(.25,.65,v+n1*.15));mix(c,(.60,.57,.44),sm(.62,.95,v+n1*.1))
        a=s/.034;b=(v+1)*3.3;j=np.floor(b);x=a+.5*(j%2)+.22*np.sin(j*7+np.floor(a)*3.1)+n1*.7;y=b-j-.5+n1*.5;d=np.hypot((np.modf(x+50)[0]-.5)*1.05,y*1.35);sp=sm(.36,.24,d)*sm(.62,.40,v)*sm(-1.,-.72,v)*sm(.17,.24,s);mix(c,(.60,.58,.29),sp*.85) # rows of pale beans
        h=P[:,0]-bend(s);dk,l=gill(s,h,.222,.062,.005);mix(c,(.03,.04,.02),dk*.8);mix(c,(.45,.45,.22),l*.3);k=(s<.2)*sm(.02,.10,nz(P*A(1,.4,1),30.))*(v<.5);mix(c,(.42,.42,.19),k*.6);mix(c,(.04,.03,.02),sm(.0035,.0012,np.abs(h-(.007+.13*s)))*(s<.115)*.75)
        return c,np.full(len(s),.22)
    return f.paint(skin,.0125,.16,(.55,.40,.10)),dict(tris=820,tex=512,far=130,vox=.0036,wd=.02)
def cat(old=1): # old=0: an ordinary one, without the scars
    f=Fish('fish_cat' if old else 'fish_catfish',[(.010,.018,.010,.052),(.04,.034,.024,.072),(.09,.052,.044,.084),(.15,.070,.066,.088),(.22,.088,.092,.084),(.31,.096,.112,.074),(.42,.088,.104,.060),(.55,.072,.076,.044),(.68,.054,.050,.028),(.78,.040,.036,.017),(.85,.036,.032,.011),(.872,.037,.033,.008)],[SKIN((.2,.2,.2)),EYE(),FIN(),MOUTH(),Mat((.10,.095,.085),(.14,.13,.11),.35,D())],93)
    jaw(f,(.12,.052),(.030,.066),.048,.034,.45,(.034,.038,.046,.014,.052));f.eye(.098,-.030,.076,.0095)
    def g(u,t,P,nz):c=arr(u,(.150,.150,.135))*(1-.35*t)[:,None];mix(c,(.30,.20,.17),sm(.72,1.,t+nz(P,30.)*.3)*.6*old);return c
    torn=lambda u:1-.42*max(0,1-abs(u-.62)/.10)
    f.fin([(.275,-.092,0),(.350,-.090,0)],[(.325,-.205,0),(.372,-.180,0),(.400,-.110,0)],7,7,g,notch=torn if old else None);f.fin([(.655,-.055,0),(.700,-.048,0)],[(.712,-.092,0),(.745,-.070,0)],3,1,g)
    f.fin([(.500,.084,0),(.755,.036,0)],[(.560,.158,0),(.660,.150,0),(.785,.082,0)],9,24,g)
    f.fin([(.858,-.033,0),(.872,0,0),(.858,.030,0)],[(1.,-.120,.006),(.950,-.052,.010),(.915,0,.012),(.950,.052,.010),(.985,.108,.006)],11,18,g,notch=(lambda u:1-.30*max(0,1-abs(u-.86)/.08)) if old else None)
    for q in(-1,1):
        f.fin([(.215,.050,q*.060),(.240,.070,q*.052)],[(.290,.052,q*.165),(.325,.080,q*.145)],4,8,g);f.fin([(.455,.094,q*.026),(.480,.092,q*.018)],[(.530,.140,q*.052),(.548,.122,q*.040)],4,7,g)
        # whiskers: a long pair at the corners of the mouth, two under the chin, one by the nose
        for a,b,r,k in(((.045,.024,.064),(.245,.115,.175),.0058,(.05,.10,.10*q)),((.060,.076,.030),(.205,.150,.062),.0040,(.10,.05,0)),((.066,.078,.012),(.170,.146,.018),.0036,(.12,.05,0)),((.040,-.032,.030),(-.030,-.085,.066),.0034,(-.05,-.12,0))):f.o.spike('root',f.p(a[0],a[1],q*a[2]),f.p(b[0],b[1],q*b[2]),r,4,k,3,4 if r>.005 else 3)
    def skin(s,v,th,P,nz):
        n1=nz(P,10.);n2=nz(P,38.);c=arr(s,(.085,.088,.078));mix(c,(.205,.205,.180),sm(-.6,.15,v+n1*.3));mix(c,(.36,.345,.30),sm(.25,.65,v+n1*.25));mix(c,(.58,.54,.47),sm(.60,.95,v+n1*.15));mix(c,(.04,.042,.038),sm(.20,.34,n2)*sm(.45,.0,v)*.55)
        h=P[:,0]-bend(s);dk,l=gill(s,h-.012,.205,.085);mix(c,(.03,.03,.03),dk*.75);mix(c,(.035,.025,.02),sm(.004,.0012,np.abs(h-(.013+.12*s)))*(s<.075)*.8)
        # sixty years of fights: pale slashes, a torn lip and old round sores
        if not old: # dark spots of a younger channel catfish, a warmer back
            c=c*A(1.10,1.02,.78);d=nz(P*A(1,1,.6),60.);mix(c,(.035,.035,.025),sm(.30,.40,d)*sm(.45,.0,v)*sm(.15,.25,s)*.8);return c,np.full(len(s),.20)
        z=P[:,2]
        for s0,h0,s1,h1,wd,q in((.115,-.062,.235,-.010,.0034,1),(.140,-.070,.262,-.028,.0024,1),(.170,-.072,.285,-.046,.0026,1),(.340,.030,.450,-.040,.0030,1),(.050,-.020,.085,.030,.0030,1),(.30,-.05,.40,.045,.0032,-1),(.33,-.06,.43,.030,.0024,-1),(.075,-.045,.16,.005,.0036,-1),(.56,-.03,.63,.03,.0026,-1)):
            d=A(s1-s0,h1-h0);L_=np.linalg.norm(d);d/=L_;t=(s-s0)*d[0]+(h-h0)*d[1];e=np.abs((s-s0)*d[1]-(h-h0)*d[0]+.004*np.sin(t*70)+n2*.006);on=(z*q>0)*sm(0,.012,t)*sm(L_,L_-.02,t);mix(c,(.10,.055,.05),sm(wd*2.4,wd*1.2,e)*on*.55);mix(c,(.66,.56,.51),sm(wd*1.2,wd*.4,e)*on*.9)
        for s0,h0,r,q in((.40,.045,.013,1),(.50,-.022,.010,-1),(.255,.055,.011,-1)):d=np.hypot(s-s0,h-h0)/r+n2*.6;mix(c,(.42,.24,.21),sm(1.1,.7,d)*(z*q>0)*.7);mix(c,(.62,.54,.48),sm(.7,.4,d)*(z*q>0)*.7)
        return c,np.full(len(s),.20)
    return f.paint(skin,0,0,(.30,.27,.18),cloud=old),dict(tris=900,tex=512,far=140,vox=.0040,wd=.02)
fish_bass,fish_pike,fish_cat,fish_catfish=bass,pike,cat,lambda:cat(0)
