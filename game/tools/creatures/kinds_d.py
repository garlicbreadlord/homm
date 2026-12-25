# Deer (buck and doe), rabbit, wild turkey and boar: the animals of the woods. Legs are placed by their feet (stand, leg).
from core import *
from kinds_a import muscles,ease,lerp,SS,s_,c_,pi,TAU
FUR=lambda a,b,f=(.0006,95):Mat(a,b,.86,D(fibre=f,lump=(.004,9)),cav=(.05,.035,.025))
HORN=lambda a,b:Mat(a,b,.42,D(fibre=(.0012,60),crack=(.0008,40,8)),cav=(.02,.014,.01))
EYE=lambda:Mat((.010,.006,.004),(.016,.009,.005),.07,D())
SKIN=lambda a,b:Mat(a,b,.34,D(pore=(.0008,260),fold=(.0008,70)),cav=(.006,.004,.004),wet=.5)
def sm(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def mix(col,c,w):col+=(A(*c)-col)*np.clip(w,0,1)[:,None]
# hair that lies along d (one direction a point): streaks in the colour and in the slope of the surface
def coat(P,N,nz,d,w,col,wide=95,amp=.5,tone=.5):
    d=d-(d*N).sum(1)[:,None]*N;d/=np.linalg.norm(d,axis=1)[:,None]+1e-6;t=np.cross(N,d)
    def H(p,f,o=2):return nz(p-(p*d).sum(1)[:,None]*d*.9,f,o)
    e=.25/wide;h0=H(P,wide);g=(H(P+t*e,wide)-h0);h1=H(P,wide*2.6);N-=t*(g*amp*4*w)[:,None];N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
    col*=np.clip(1+(h0*tone*1.5+h1*tone)*w,.35,1.9)[:,None]
# ---------------------------------------------------------------- legs placed by their feet
def world(o,q):
    R={};T={}
    for n,p in o.B:
        r=rot(q[n]) if n in q else np.eye(3);d=o.pos[n]-(o.pos[p] if p else 0)+(A(*q[n+'.p']) if n+'.p' in q else 0);T[n]=T[p]+R[p]@d if p else d;R[n]=R[p]@r if p else r
    return R,T
def leg(o,q,L,to,pitch,toe=None):
    # L: hip, knee, ankle, foot. to: where the foot joint goes in the world; pitch: lean of the last long bone; toe: lean of the hoof
    a,b,c,f=[o.pos[x] for x in L];par=dict(o.B)[L[0]];q.pop(L[0],0);R,T=world(o,{k:v for k,v in q.items() if k not in L});Rp=R[par];t=Rp.T@(A(*to)-(T[par]+Rp@(a-o.pos[par])));up=Rp.T@A(0,1,0);lean=math.atan2(up[2],up[1]);pl=pitch+lean
    ph=lambda v:math.atan2(v[2],v[1]);ln=lambda v:math.hypot(v[1],v[2]);tw=lambda v,g:A(0,v[1]*c_(g)-v[2]*s_(g),v[1]*s_(g)+v[2]*c_(g));k=t-tw(f-c,pl);l1,l2=ln(b-a),ln(c-b);D_=ln(k);m=(l1+l2)*.9985
    if D_>m: # out of reach: the ankle opens as far as it must
        for _ in range(12):
            g=ph(t)-ph(tw(f-c,pl));g=(g+pi)%TAU-pi;pl+=g*.25;k=t-tw(f-c,pl);D_=ln(k)
            if D_<=m:break
    D_=min(max(D_,abs(l1-l2)*1.02,q.get('_m',0)*ln(c-a)*(L[0][:5]=='thigh')),m);w=math.acos(np.clip((l1*l1+D_*D_-l2*l2)/(2*l1*D_),-1,1));s=1 if ((ph(b-a)-ph(c-a)+pi)%TAU-pi)>0 else -1;p1=ph(k)+s*w;e=A(0,l1*c_(p1),l1*s_(p1));p2=ph(k/max(1e-6,ln(k))*D_-e);W=lambda x:(x+pi)%TAU-pi
    r1=W(p1-ph(b-a));r2=W(p2-ph(c-b));q[L[0]]=(r1,0,q.get('_z'+L[0],0));q[L[1]]=(W(r2-r1),0,0);q[L[2]]=(W(pl-r2),0,0);q[L[3]]=(W((lean+(toe or 0))-pl),0,0)
F4=[(('upper','fore','paw','claw'),1),(('thigh','shin','hock','hpaw'),0)]
def stand(o,q,off={}):
    q['_m']=getattr(o,'tuck',0)
    for S,s in SS:
        for L,fr in F4:
            n=L[3]+S;d=off.get(n,(0,0,0));leg(o,q,[x+S for x in L],o.pos[n]+A(*d[:3]),d[3] if len(d)>3 else 0,d[4] if len(d)>4 else 0)
    return {k:v for k,v in q.items() if k[0]!='_'}
# phase: where in the step each foot is (LF RF LH RH as frontR, frontL, hindR, hindL); duty: share of it on the ground
def gait(o,q,t,phase,duty,stride,lift,fold=1.,back=0.,hk=1.,hl=1.):
    off={}
    for i,(S,s) in enumerate(SS):
        for L,fr in F4:
            u=(t+phase[(0 if fr else 2)+i])%1;half=stride*duty/2;k=.75 if fr else .85
            if u<duty:v=u/duty;z=-half+2*half*v;y=0;p=(.10-.42*v)*(hk if v>.24 else 1) if not fr else .12-.40*v;e=-.75*max(0,v-.75)*2
            else:
                v=(u-duty)/(1-duty);h=v*v*(3-2*v);z=half-2*half*h;y=lift*(1 if fr else hl)*s_(pi*v**.8);b=s_(pi*min(1,v*1.15))if v<.87 else 0;p=(-.28*(1-h)+.12*h)-b*fold*(1.25 if fr else .75);e=p*1.1-.5*b
            if not fr:p*=hk
            off[L[3]+S]=(0,y,z*(1 if fr else 1-back*4)+(0 if fr else back),p,e)
    return stand(o,q,off)

# ---------------------------------------------------------------- deer
def deer(buck=True):
    o=Body('deer' if buck else 'doe',1.45,[FUR((.30,.175,.095),(.20,.112,.060)),HORN((.36,.25,.15),(.20,.125,.07)),SKIN((.012,.010,.010),(.02,.016,.015)),HORN((.022,.017,.014),(.04,.03,.024)),EYE()],31);B=o.bone
    nk=1.18 if buck else .92
    B('root',None,(0,.88,.42));B('spine1','root',(0,.92,.16));B('chest','spine1',(0,.90,-.12));B('neck','chest',(0,.93,-.33));B('neck2','neck',(0,1.13,-.475));B('head','neck2',(0,1.335,-.575));B('jaw','head',(0,1.325,-.635));B('tail','root',(0,.95,.60))
    # trunk
    o.ell('chest',(0,.755,-.13),(.128,.200,.235),(-.10,0,0),.08);o.ell('spine1',(0,.770,.10),(.142,.178,.28),(.06,0,0),.08);o.ell('root',(0,.835,.38),(.120,.145,.21),(-.06,0,0),.08)
    o.path(['chest','spine1','spine1','root','root'],[(0,.935,-.20),(0,.925,0),(0,.922,.18),(0,.938,.36),(0,.895,.53)],[.045,.036,.036,.040,.036],.07);o.ell('chest',(0,.755,-.31),(.070,.12,.075),(.35,0,0),.07)
    # neck and head
    o.path(['chest','neck','neck2','head'],[(0,.84,-.29),(0,.985,-.375),(0,1.155,-.485),(0,1.31,-.565)],[.128,.090*nk,.068*nk,.056],.05);o.path(['chest','neck'],[(0,.95,-.22),(0,1.07,-.38)],[.05,.045],.05)
    o.ell('head',(0,1.352,-.60),(.050,.052,.078),(.35,0,0),.02);o.path('head',[(0,1.345,-.645),(0,1.300,-.745),(0,1.262,-.825)],[.043,.030,.0235],.02);o.ell('head',(0,1.268,-.842),(.0245,.021,.020),(.4,0,0),.012);o.ell('head',(0,1.276,-.858),(.0195,.013,.010),(.5,0,0),.004,2)
    o.path('jaw',[(0,1.292,-.635),(0,1.262,-.72),(0,1.238,-.81)],[.026,.020,.0145],.010)
    for s in(-1,1):
        o.ell('head',(s*.026,1.305,-.625),(.022,.040,.045),(.5,0,0),.02);o.ell('head',(s*.036,1.372,-.655),(.016,.012,.026),(.4,0,0),.012);o.ell('head',(s*.043,1.350,-.658),(.0135,.0155,.0175),(0,0,0),.002,4);o.ell('head',(s*.010,1.279,-.8655),(.0048,.0035,.006),(0,0,0),.003,2,1)
    for S,s in SS:
        e=B('ear'+S,'head',(s*.038,1.385,-.565));d=A(s*.80,.56,.16);d/=np.linalg.norm(d);m=e+d*.095;f=A(s*.25,-.1,-.96)
        o.path('ear'+S,[e,e+d*.045,e+d*.105,e+d*.155,e+d*.178],[.016,.036,.042,.025,.008],.012,0,0,.32,f);o.path('ear'+S,[e+d*.045+f*.016,e+d*.105+f*.017,e+d*.150+f*.011],[.020,.028,.013],.006,0,1,.5,f)
    o.path('tail',[(0,.945,.59),(0,.885,.665),(0,.79,.695)],[.026,.036,.013],.02,0,0,.6,(0,.4,1))
    if buck:
        for S,s in SS:
            P=[(s*.028,1.395,-.605),(s*.045,1.45,-.585),(s*.105,1.52,-.545),(s*.175,1.60,-.56),(s*.215,1.68,-.63),(s*.205,1.735,-.72),(s*.165,1.76,-.79)];o.path('head',P,[.0165,.0145,.0135,.0125,.0112,.0092,.0045],.006,1);o.ell('head',(s*.030,1.405,-.602),(.021,.010,.021),(0,0,0),.006,1)
            for a,c in(((s*.055,1.465,-.578),(s*.045,1.535,-.655)),(P[3],(s*.150,1.755,-.565)),(P[4],(s*.195,1.835,-.645)),(P[5],(s*.195,1.845,-.745))):o.path('head',[a,lerp(a,c,.55)+A(0,0,.006),c],[.0105,.0085,.0038],.007,1)
    # legs
    for S,s in SS:
        sc=B('scap'+S,'chest',(s*.07,.90,-.19));sh=B('upper'+S,'scap'+S,(s*.092,.70,-.325));el=B('fore'+S,'upper'+S,(s*.092,.565,-.195));ca=B('paw'+S,'fore'+S,(s*.082,.325,-.215));fe=B('claw'+S,'paw'+S,(s*.082,.092,-.212))
        o.ell('scap'+S,(s*.080,.80,-.24),(.043,.16,.085),(-.45,0,0),.06);o.ell('upper'+S,lerp(sh,el,.62)+A(-s*.004,.03,.012),(.040,.085,.052),(.55,0,0),.055);o.path(['fore'+S,'fore'+S,'paw'+S],[el,lerp(el,ca,.45),ca],[.040,.027,.0205],.03);o.ell('fore'+S,el+A(0,-.045,.004),(.030,.075,.040),(0,0,0),.03);o.ell('fore'+S,ca,(.0215,.030,.024),(0,0,0),.012)
        o.path('paw'+S,[ca,lerp(ca,fe,.5),fe],[.018,.0135,.0165],.012)
        hp=B('thigh'+S,'root',(s*.075,.83,.41));kn=B('shin'+S,'thigh'+S,(s*.098,.60,.245));hk=B('hock'+S,'shin'+S,(s*.082,.425,.535));hf=B('hpaw'+S,'hock'+S,(s*.082,.098,.475))
        o.ell('thigh'+S,(s*.074,.735,.385),(.056,.185,.135),(.35,0,0),.055);o.ell('thigh'+S,(s*.072,.70,.49),(.040,.115,.056),(-.35,0,0),.06);o.ell('thigh'+S,kn+A(0,.03,.02),(.040,.07,.055),(0,0,0),.04);o.path(['shin'+S,'shin'+S,'hock'+S],[kn,lerp(kn,hk,.5),hk],[.046,.031,.0205],.035);o.path('shin'+S,[lerp(kn,hk,.45)+A(0,.055,.03),hk+A(0,.045,.022)],[.017,.0085],.022)
        o.ell('hock'+S,hk+A(0,.004,.008),(.0195,.034,.027),(-.3,0,0),.012);o.path('hock'+S,[hk,lerp(hk,hf,.5),hf],[.0195,.0145,.0170],.012)
        for b,f in(('claw'+S,fe),('hpaw'+S,hf)):
            o.path(b,[f,f+A(0,-.045,-.026)],[.0165,.0165],.010);o.ell(b,f+A(0,-.022,.018),(.011,.010,.008),(0,0,0),.006,3)
            for k in(-1,1):o.path(b,[f+A(k*.0095,-.045,-.026),f+A(k*.0115,-.078,-.050)],[.0125,.0135],.004,3);o.cone(b,f+A(k*.0095,-.078,-.050),f+A(k*.005,-.085,-.075),.0125,.0055,.004,3)
    def paint(P,N,MT,ao,tt,ex,col,ro,gl,nz):
        x,y,z=P.T;ax=np.abs(x);w=MT[:,0];n1=nz(P,6.);n2=nz(P,22.)
        c=A(.285,.165,.088)*np.ones_like(P);mix(c,(.185,.105,.058),sm(.86,.99,y+n1*.05)*(z>-.35)*.75);mix(c,(.36,.225,.125),sm(.78,.60,y+n1*.08)*(y>.45)*.55)
        legs=sm(.60,.46,y+n2*.02);mix(c,(.33,.205,.115),legs*.8);mix(c,(.17,.10,.06),legs*sm(-.01,-.03,z-np.where(z<0,-.215,.49))*.45)
        W=(.74,.69,.60);belly=sm(.63,.575,y+n2*.02)*sm(.105,.06,ax)*(z>-.22)*(z<.36)*(y>.5);mix(c,W,belly);mix(c,W,sm(.090,.045,ax+n2*.02)*sm(.44,.52,z)*sm(.90,.84,y)*(y>.42)) # belly, inside of the thighs, rump
        inn=sm(.076,.060,ax)*(y<.62)*(y>.34)*((z>.2)|(z<-.12));mix(c,W,inn*.75)
        th=(z<-.55)*(y<1.31)*sm(1.315,1.285,y+(z+.6)*.45);G=o.smooth;mix(c,W,sm(-.36,-.50,z+n2*.03+(1.18-y)*-.55)*sm(1.02,1.12,y+n2*.03)*sm(1.30,1.24,y)*sm(.060,.022,ax+n2*.015)*sm(-.05,-.45,G[:,2])*.9) # throat patch
        hd=(z<-.60)&(y>1.2)&(y<1.42);mix(c,(.235,.145,.085),hd*.7);mix(c,(.07,.05,.04),hd*sm(-.828,-.838,z));mix(c,(.10,.062,.042),hd*sm(.022,.010,ax)*sm(-.66,-.72,z)*.75);mix(c,W,hd*sm(-.785,-.815,z+n2*.006)*sm(-.842,-.826,z)*.7);mix(c,W,hd*sm(-.15,-.60,G[:,1]+n2*.15)*.85)
        for s in(-1,1):e=np.linalg.norm(P-A(s*.044,1.350,-.658),axis=1);mix(c,W,sm(.029,.024,e)*.6);mix(c,(.02,.014,.01),sm(.0225,.0195,e))
        for S,s in SS:
            e=o.pos['ear'+S];d=A(s*.80,.56,.16);d/=np.linalg.norm(d);u=(P-e)@d;r=np.linalg.norm(P-e-u[:,None]*d,axis=1);on=(u>.03)*(u<.19)*(r<.05);fr=(G@A(s*.25,-.1,-.96))>.1;mix(c,(.66,.56,.48),on*fr*.85);mix(c,(.07,.045,.032),on*(~fr)*sm(.13,.17,u)*.8);mix(c,(.05,.035,.025),on*fr*sm(.036,.042,r+u*.03)*.4)
        tl=(z>.615)*(ax<.05);mix(c,W,tl*sm(.0,.3,N[:,2]*-1+.2*0)*.9);mix(c,(.20,.112,.06),tl*(N[:,2]>.0)*.9);mix(c,W,tl*sm(.030,.034,ax)*.9)
        c*=(1+n1*.22+n2*.12)[:,None]
        d=np.zeros_like(P);d[:]=(0,-.30,1.);L=sm(.66,.56,y)[:,None]*(np.abs(z)>.1)[:,None];d=d*(1-L)+A(0,-1,.12)*L;K=(sm(-.30,-.40,z)*(y>.85))[:,None];d=d*(1-K)+A(0,-.85,.55)*K;K=((z<-.60)&(y>1.2)&(y<1.42))[:,None]*1.;d=d*(1-K)+A(0,.35,.93)*K
        f=np.where(hd,.55,1.)*w;coat(P,N,nz,d,f,c,100,.40,.34);col[:]=col*(1-w)[:,None]+c*w[:,None];ro+=(.84-ro)*w
        an=MT[:,1]>.5;tip=sm(.030,.012,np.min([np.linalg.norm(P-A(s*a,b,c_z),axis=1) for s in(-1,1) for a,b,c_z in((.045,1.535,-.655),(.150,1.755,-.565),(.195,1.835,-.645),(.195,1.845,-.745),(.165,1.76,-.79))],0)*.45);mix(col,(.60,.50,.37),an*tip*.8);mix(col,(.13,.08,.045),an*sm(1.50,1.41,y)*.7)
    o.focus=[((0,1.33,-.68),.24,1.7)];o.paint=paint
    o.ground=[('claw'+S,o.pos['claw'+S]+A(0,-.092,-.03)) for S,s in SS]+[('hpaw'+S,o.pos['hpaw'+S]+A(0,-.098,-.03)) for S,s in SS]+[('chest',(s*.125,.74,-.17)) for s in(-1,1)]+[('spine1',(s*.138,.76,.1)) for s in(-1,1)]+[('root',(s*.12,.75,.4)) for s in(-1,1)]+[('head',(s*.05,1.33,-.62)) for s in(-1,1)]+[('neck2',(s*.06,1.15,-.48)) for s in(-1,1)]
    o.cap('chest',(0,.76,-.26),(0,.77,-.02),.165,1);o.cap('spine1',(0,.77,.02),(0,.77,.22),.165,1);o.cap('root',(0,.82,.32),(0,.82,.46),.15,1);o.cap('neck',(0,.92,-.34),(0,1.13,-.475),.09,1.5);o.cap('neck2',(0,1.13,-.475),(0,1.31,-.565),.07,1.5);o.cap('head',(0,1.35,-.60),(0,1.275,-.82),.05,3)
    for S,s in SS:
        for L,_ in F4:
            for a,b,r in zip(L,L[1:],(.06,.035,.024)):o.cap(a+S,o.pos[a+S],o.pos[b+S],r,.5)
    clips4(o,dict(walk=(1.10,1.10),run=(.46,3.9),gz=(-.055,-.24,-1.42,-.20,.42),graze=1));o.meta=dict(eye=1.35,speed=1.0,runSpeed=8.5,frame=dict(c=[0,.85,-.08],d=3.6,hd=1.15));return o,dict(tris=3300 if buck else 2500,tex=512,far=300,vox=.0062,wd=.04)
def doe():return deer(False)

def clips4(o,c):
    k0=c.get('k',1);sc_=lambda q:q.update({'root.p':tuple(v*k0 for v in q['root.p'])});G=c.get('gait',((.75,.25,0,.5),.62,(.42,.52,.92,.0),.21));hk=c.get('hk',1.);nk=c.get('nk',1.);hop=c.get('hop',0)
    ears=lambda q,t,k=1,b=0:q.update(earR=(0,(.25*s_(TAU*t)*k)-b,-b*.6),earL=(0,(.25*s_(TAU*t+2.)*k)+b,b*.6))
    def idle(t):
        u=s_(TAU*t);v=s_(TAU*2*t);lk=ease(t,.12,.22)*(1-ease(t,.42,.52));l2=ease(t,.58,.68)*(1-ease(t,.86,.97));q={'root.p':(.006*u,-.004+.003*v,0),'chest':(.008*v,0,0),'neck':(-.03+.02*v,.22*lk-.2*l2,0),'neck2':(-.02,.25*lk-.22*l2,0),'head':(.04-.03*v,.25*lk-.25*l2,.05*lk),'tail':(.05,.0,.35*s_(TAU*6*t)*l2)};ears(q,2*t);sc_(q);return stand(o,q)
    def alert(t):u=s_(TAU*t);q={'root.p':(0,.004,0),'chest':(.04+.006*u,0,0),'neck':(.16,0,0),'neck2':(.12,0,0),'head':(-.22,.05*u,0),'tail':(.75,0,0)};ears(q,t,.12,.35);sc_(q);return stand(o,q)
    def graze(t):
        u=s_(TAU*t);b=s_(TAU*5*t);sw=.22*s_(TAU*t);q={'root.p':(0,c['gz'][0],-.03),'root':(-.07,0,0),'spine1':(-.06,0,0),'chest':(c['gz'][1],0,0),'neck':(c['gz'][2]+.02*b,sw*.6,0),'neck2':(c['gz'][3],sw*.5,0),'head':(c['gz'][4]+.05*b,0,0),'jaw':(-.10-.08*b,0,0),'tail':(.05,0,.3*s_(TAU*7*t)*max(0,u))};ears(q,2*t,.7);q['root.p']=(0,c['gz'][0],-.03*k0);return stand(o,q,{'clawR':(0,0,-.17*k0,.24*nk,0),'clawL':(0,0,.05*k0,-.08*nk,0),'hpawR':(0,0,.05*k0,-.05*nk,0)})
    def walk(t):
        w=s_(TAU*2*t);v=s_(TAU*t);q={'root.p':(.010*v,-.022+.008*w,0),'root':(0,.03*v,.025*v),'spine1':(0,-.03*v,-.01*v),'chest':(.015*w,-.03*v,-.02*v),'neck':(-.22+.035*w,0,0),'neck2':(-.10+.02*w,0,0),'head':(.24-.04*w,0,0),'tail':(.05,0,.10*v)};ears(q,t,.4);sc_(q)
        if hop:u=s_(TAU*t-.9);v=c_(TAU*t-.9);q.update({'root.p':(0,.018*u+.008,0),'root':(-.16*v,0,0),'spine1':(.10*v,0,0),'chest':(.08*v,0,0),'neck':(-.05-.05*v,0,0),'neck2':(0,0,0),'head':(.05+.03*v,0,0),'tail':(.2,0,0)})
        return gait(o,q,t,G[0],G[1],c['walk'][1],.085*k0,.75*nk,c.get('back',0),hk,c.get('hl',1.))
    def run(t):
        a=TAU*t;u=s_(a);v=c_(a);q={'root.p':(0,.02+.075*u,0),'root':(.13*v,0,0),'spine1':(-.12*v,0,0),'chest':(-.10*v,0,0),'neck':(-.30+.10*v,0,0),'neck2':(-.12+.05*v,0,0),'head':(.36-.05*v,0,0),'tail':(1.25+.15*u,0,0)};ears(q,t,.05,c.get('earb',.55));sc_(q)
        if hop:q['root.p']=(0,.012+.030*u,0)
        if 'rn' in c:q.update({k:tuple(A(*q[k])+A(d,0,0)) for k,d in c['rn'].items()})
        return gait(o,q,t,G[2],G[3],c['run'][1],.24*k0,1.0*nk,c.get('back',0),hk,c.get('hl',1.))
    def hurt(t):k=s_(pi*t);q={'root.p':(.03*k,-.07*k,0),'root':(0,.05*k,.10*k),'chest':(.06*k,.12*k,0),'neck':(.18*k,.30*k,0),'neck2':(.1*k,.2*k,0),'head':(-.2*k,.1*k,.2*k),'jaw':(-.25*k,0,0),'tail':(.6*k,0,0)};ears(q,0,0,.5*k);sc_(q);return stand(o,q)
    def die(t):
        a=ease(t,.0,.34);b=ease(t,.22,.60);z=ease(t,.55,.82);h=o.pos['root'][1];q={'root.p':(-.10*b,0,0),'root':(-.10*a*(1-b),.06*b,1.50*b),'chest':(-.18*a*(1-b),.08*b,0),'neck':(-.55*a+.35*b,.0,.30*b*(1-z)),'neck2':(-.1*a,0,.22*b*(1-z)),'head':(.25*a-.1*b,0,.15*b*(1-z)),'jaw':(-.16*b,0,0),'tail':(.3*a*(1-b),0,0)}
        for (S,s),k in zip(SS,(1.,.55)):
            f=a*(1-b);q['upper'+S]=(-.55*f+.25*b*k,0,-s*.05*b);q['fore'+S]=(1.0*f*-1*-1+.20*b*k,0,0);q['paw'+S]=(-1.25*f-.55*b*k,0,0);q['claw'+S]=(-.4*b,0,0);q['thigh'+S]=(.55*f+.22*b*k,0,0);q['shin'+S]=(-.9*f-.30*b*k,0,0);q['hock'+S]=(.8*f+.10*b,0,0);q['hpaw'+S]=(-.45*b,0,0)
        ears(q,0,0,.25*b);sc_(q);return q
    if c.get('attack'):
        def attack(t):
            a=ease(t,0,.35)*(1-ease(t,.38,.55));b=ease(t,.38,.52)*(1-ease(t,.62,1));q={'root.p':(0,-.05*a+.02*b,.05*a-.08*b),'root':(.10*b,0,0),'chest':(-.10*a+.12*b,0,0),'neck':(-.34*a+.10*b,0,.08*b),'neck2':(-.16*a+.10*b,0,.10*b),'head':(-.06*a+.26*b,0,.28*b),'jaw':(-.25*b,0,0),'tail':(.4*b,0,0)};ears(q,0,0,.3);return stand(o,q)
        o.clip('attack',.75,attack,0,22,ground=0,hitTime=.34)
    o.clip('idle',6.,idle,ground=0,fr=8);o.clip('alert',2.4,alert,ground=0,fr=8)
    if c.get('graze'):o.clip('graze',4.8,graze,ground=0,fr=10)
    o.clip('walk',c['walk'][0],walk,ground=0,fr=20,stride=c['walk'][1]);o.clip('run',c['run'][0],run,ground=0,fr=30,stride=c['run'][1]);o.clip('hurt',.4,hurt,0,20,ground=0);o.clip('die',1.35,die,0,20)

# ---------------------------------------------------------------- cottontail rabbit
def rabbit():
    o=Body('rabbit',.30,[Mat((.23,.17,.11),(.15,.11,.075),.88,D(fibre=(.00016,420),lump=(.0010,40)),cav=(.05,.035,.025)),SKIN((.10,.045,.04),(.07,.03,.03)),Mat((.74,.71,.66),(.64,.60,.54),.92,D(fibre=(.0005,300),lump=(.0008,120)),cav=(.50,.46,.40)),HORN((.05,.04,.03),(.07,.05,.04)),EYE()],41);B=o.bone
    B('root',None,(0,.128,.085));B('spine1','root',(0,.142,.025));B('chest','spine1',(0,.118,-.055));B('neck','chest',(0,.140,-.100));B('neck2','neck',(0,.158,-.120));B('head','neck2',(0,.176,-.138));B('jaw','head',(0,.160,-.165));B('tail','root',(0,.125,.150))
    o.ell('root',(0,.108,.082),(.056,.068,.070),(-.1,0,0),.03);o.ell('spine1',(0,.110,.015),(.052,.060,.080),(.12,0,0),.03);o.ell('chest',(0,.100,-.055),(.041,.049,.055),(.1,0,0),.03);o.path(['chest','neck','neck2','head'],[(0,.110,-.085),(0,.138,-.108),(0,.158,-.128),(0,.172,-.145)],[.041,.038,.034,.029],.022)
    o.ell('head',(0,.182,-.160),(.0265,.0285,.036),(.2,0,0),.01);o.path('head',[(0,.177,-.175),(0,.170,-.197)],[.0220,.0160],.012);o.ell('head',(0,.1735,-.2118),(.0056,.0038,.003),(.3,0,0),.002,1);o.path('jaw',[(0,.160,-.168),(0,.159,-.194)],[.016,.0095],.006)
    for s in(-1,1):o.ell('head',(s*.0115,.166,-.198),(.0110,.0100,.0130),(0,0,0),.016);o.ell('head',(s*.0238,.1875,-.172),(.0072,.0086,.0095),(0,0,0),.001,4)
    for S,s in SS:
        e=B('ear'+S,'head',(s*.011,.204,-.142));d=A(s*.22,.93,.34);d/=np.linalg.norm(d);f=A(s*.62,.12,-.75);o.path('ear'+S,[e-d*.006,e+d*.022,e+d*.052,e+d*.074,e+d*.084],[.0080,.0135,.0150,.0115,.0050],.005,0,0,.32,f);o.path('ear'+S,[e+d*.018+f*.0052,e+d*.050+f*.0056,e+d*.070+f*.004],[.0075,.0085,.0045],.002,0,1,.45,f)
    for s in(-1,1):o.ell('head',(s*.015,.172,-.166),(.0140,.0165,.020),(0,0,0),.018)
    o.path('tail',[(0,.120,.148),(0,.131,.163),(0,.145,.169)],[.0165,.0200,.0125],.010,2)
    for S,s in SS:
        sc=B('scap'+S,'chest',(s*.026,.118,-.068));sh=B('upper'+S,'scap'+S,(s*.030,.092,-.092));el=B('fore'+S,'upper'+S,(s*.031,.070,-.062));ca=B('paw'+S,'fore'+S,(s*.025,.030,-.080));fe=B('claw'+S,'paw'+S,(s*.024,.011,-.088))
        o.ell('upper'+S,lerp(sh,el,.5),(.016,.030,.020),(.7,0,0),.014);o.path(['fore'+S,'paw'+S,'claw'+S],[el,ca,fe],[.0125,.0085,.0082],.008);o.path('claw'+S,[fe,fe+A(0,-.003,-.014)],[.0085,.0072],.004)
        hp=B('thigh'+S,'root',(s*.034,.118,.092));kn=B('shin'+S,'thigh'+S,(s*.048,.072,.032));hk=B('hock'+S,'shin'+S,(s*.040,.021,.118));hf=B('hpaw'+S,'hock'+S,(s*.040,.0105,.046))
        o.ell('thigh'+S,(s*.041,.092,.072),(.024,.048,.045),(.35,0,0),.016);o.path(['shin'+S,'shin'+S],[kn,hk],[.020,.0095],.012);o.path(['hock'+S,'hpaw'+S],[hk,hf],[.0098,.0092],.006);o.path('hpaw'+S,[hf,hf+A(0,0,-.018)],[.0095,.0075],.004)
    def paint(P,N,MT,ao,tt,ex,col,ro,gl,nz):
        x,y,z=P.T;ax=np.abs(x);w=MT[:,0];n1=nz(P,28.);n2=nz(P,120.);W=(.72,.68,.61)
        c=A(.215,.155,.100)*np.ones_like(P);G=o.smooth;mix(c,(.105,.078,.055),sm(.10,.165,y+n1*.015)*sm(.1,.9,G[:,1])*.7);mix(c,(.25,.20,.145),sm(.12,.07,y+n1*.02)*.6);mix(c,(.30,.155,.065),sm(-.140,-.122,z)*sm(-.076,-.100,z)*sm(.130,.152,y)*sm(-.2,.6,G[:,1])*.6)
        mix(c,W,sm(.066,.050,y+n2*.004)*sm(.030,.018,ax)*(z>-.09));G=o.smooth;mix(c,W,sm(-.2,-.6,G[:,1])*sm(.080,.066,y)*.5);mix(c,(.30,.215,.14),sm(.055,.035,y)*.55);mix(c,W,sm(-.146,-.160,z)*sm(.170,.156,y+n2*.004)*.8);mz=sm(-.186,-.200,z+n2*.003);mix(c,W,mz*sm(.176,.166,y)*.75);mix(c,(.50,.42,.33),mz*sm(.186,.176,y)*.35);nd=np.hypot(ax*.85,y-.1735);mix(c,(.20,.085,.075),sm(-.2055,-.2085,z)*sm(.0064,.0048,nd));mix(c,(.06,.035,.03),(z<-.196)*sm(.0011,.0004,np.where(y>.1645,ax,np.abs(y-.1645+ax*.35)))*(y<.171)*(ax<.010)*.85)
        for s in(-1,1):e=np.linalg.norm(P-A(s*.0238,.1875,-.172),axis=1);mix(c,(.55,.47,.37),sm(.0150,.0110,e)*.45);mix(c,(.02,.014,.01),sm(.0112,.0098,e))
        for S,s in SS:
            e=o.pos['ear'+S];d=A(s*.22,.93,.34);d/=np.linalg.norm(d);u=(P-e)@d;on=(u>.008)*(y>.2);fr=(G@A(s*.62,.12,-.75))>.1;mix(c,(.44,.29,.235),on*fr*.8);mix(c,(.06,.045,.035),on*sm(.068,.080,u)*.8)
        c*=(1+n1*.18+n2*.22)[:,None];d=np.zeros_like(P);d[:]=(0,-.25,1.);coat(P,N,nz,d,w,c,330,.34,.36);col[:]=col*(1-w)[:,None]+c*w[:,None];ro+=(.88-ro)*w
        for s in(-1,1):e=sm(.0098,.0086,np.linalg.norm((P-A(s*.0238,.1875,-.172))*A(.9,1,.95),axis=1));mix(col,(.010,.007,.005),e);ro+=(.13-ro)*e
        t=MT[:,2];mix(col,(.20,.145,.095),t*sm(.35,-.25,(P[:,2]-.158)*40-(P[:,1]-.131)*18+n2*.35)*.9)
    o.focus=[((0,.185,-.172),.052,1.7),((0,.262,-.118),.050,1.35),((0,.134,.162),.030,1.5)];o.paint=paint
    o.ground=[('claw'+S,o.pos['claw'+S]+A(0,-.011,-.01)) for S,s in SS]+[('hpaw'+S,o.pos['hpaw'+S]+A(0,-.0105,-.01)) for S,s in SS]+[('chest',(s*.040,.10,-.055)) for s in(-1,1)]+[('spine1',(s*.050,.11,.015)) for s in(-1,1)]+[('root',(s*.060,.10,.08)) for s in(-1,1)]+[('head',(s*.026,.18,-.16)) for s in(-1,1)]
    o.cap('chest',(0,.105,-.07),(0,.11,-.03),.05,1);o.cap('spine1',(0,.11,-.02),(0,.11,.05),.062,1);o.cap('root',(0,.11,.06),(0,.11,.11),.066,1);o.cap('head',(0,.180,-.150),(0,.172,-.198),.032,3)
    o.tuck=.80
    clips4(o,dict(walk=(.50,.34),run=(.29,1.9),k=.16,nk=.6,hk=.8,hl=.4,back=.045,hop=1,earb=.9,gait=((.42,.48,.0,.0),.46,(.44,.52,.0,.0),.125),gz=(-.001,-.05,-.46,-.28,.15),rn={'neck':.22,'head':-.18},graze=1));o.meta=dict(eye=.19,speed=.68,runSpeed=6.5,frame=dict(c=[0,.12,-.02],d=.95,hd=.42));return o,dict(tris=1500,tex=512,far=150,vox=.0017,wd=.017)

# ---------------------------------------------------------------- wild boar
def boar():
    o=Body('boar',.95,[Mat((.085,.065,.050),(.05,.038,.030),.84,D(fibre=(.0014,70),lump=(.005,10)),cav=(.02,.014,.01)),HORN((.78,.70,.52),(.52,.42,.26)),SKIN((.085,.055,.050),(.055,.036,.034)),HORN((.022,.017,.014),(.04,.03,.024)),EYE()],51);B=o.bone
    B('root',None,(0,.63,.36));B('spine1','root',(0,.67,.12));B('chest','spine1',(0,.65,-.12));B('neck','chest',(0,.65,-.32));B('neck2','neck',(0,.635,-.41));B('head','neck2',(0,.62,-.49));B('jaw','head',(0,.535,-.545));B('tail','root',(0,.70,.575))
    o.ell('chest',(0,.585,-.15),(.165,.245,.235),(-.1,0,0),.08);o.ell('spine1',(0,.575,.10),(.170,.205,.27),(.05,0,0),.08);o.ell('root',(0,.590,.36),(.140,.175,.205),(-.1,0,0),.08);o.path(['chest','spine1','root','root'],[(0,.80,-.18),(0,.775,.05),(0,.74,.30),(0,.68,.50)],[.040,.034,.036,.05],.07)
    o.path(['chest','neck','neck2','head'],[(0,.63,-.25),(0,.635,-.36),(0,.62,-.44),(0,.60,-.53)],[.185,.160,.138,.115],.07);o.path(['chest','neck','neck2'],[(0,.80,-.20),(0,.79,-.34),(0,.735,-.46)],[.036,.034,.026],.05);o.path(['neck2','neck','chest','chest','spine1'],[(0,.755,-.47),(0,.815,-.36),(0,.845,-.22),(0,.835,-.06),(0,.800,.10)],[.018,.030,.034,.028,.014],.014,0,0,.42,(1,0,0))
    o.path('head',[(0,.625,-.55),(0,.552,-.65),(0,.500,-.75),(0,.462,-.835)],[.098,.072,.053,.045],.035);o.ell('head',(0,.452,-.862),(.048,.046,.013),(.40,0,0),.006,2);o.path('jaw',[(0,.525,-.56),(0,.468,-.67),(0,.420,-.785)],[.072,.048,.030],.03)
    for s in(-1,1):
        o.ell('head',(s*.018,.450,-.876),(.0095,.012,.010),(0,0,0),.004,2,1);o.ell('head',(s*.086,.606,-.628),(.0125,.0135,.0145),(0,0,0),.002,4);o.ell('head',(s*.072,.632,-.622),(.024,.011,.030),(.5,0,0),.010);o.ell('head',(s*.065,.54,-.60),(.035,.06,.06),(.4,0,0),.04)
        o.path('jaw',[(s*.034,.440,-.745),(s*.068,.452,-.772),(s*.090,.494,-.776),(s*.086,.548,-.748)],[.0140,.0130,.0100,.0035],.004,1);o.path('head',[(s*.038,.480,-.760),(s*.060,.482,-.775),(s*.066,.504,-.780)],[.012,.010,.005],.005,1)
    for S,s in SS:
        e=B('ear'+S,'head',(s*.072,.695,-.515));d=A(s*.55,.80,.18);d/=np.linalg.norm(d);f=A(s*.45,.05,-.9);o.path('ear'+S,[e-d*.02,e+d*.045,e+d*.095,e+d*.130],[.026,.040,.028,.007],.014,0,0,.32,f);o.path('ear'+S,[e+d*.035+f*.015,e+d*.090+f*.013],[.024,.015],.006,0,1,.5,f)
    # a crest of stiff bristles from the brow to the small of the back, longest over the shoulders
    top=[(0,.722,-.50,'neck2'),(0,.785,-.40,'neck'),(0,.835,-.28,'chest'),(0,.855,-.18,'chest'),(0,.845,-.06,'chest'),(0,.812,.08,'spine1'),(0,.775,.22,'root')];T=np.array([t[:3] for t in top])
    for k in range(34):
        t=k/33*6;a=min(int(t),5);p=lerp(T[a],T[a+1],t-a);h=.075+.050*np.sin(np.pi*min(1,k/26))**1.2-.030*(k>27);x=o.r.uniform(-.022,.022);q=p+A(x,-.010-abs(x)*.5,0);o.spike(top[a+(t-a>.5)][3],q,q+A(x*1.1,h*.80,h*.62+.01),.019,m=0,n=3,rings=1,bend=(0,-.010,.012))
    o.path('tail',[(0,.70,.555),(0,.60,.600),(0,.47,.605)],[.020,.011,.009],.02);o.ell('tail',(0,.44,.605),(.014,.045,.014),(0,0,0),.012)
    for S,s in SS:
        sc=B('scap'+S,'chest',(s*.10,.68,-.15));sh=B('upper'+S,'scap'+S,(s*.115,.50,-.27));el=B('fore'+S,'upper'+S,(s*.115,.395,-.15));ca=B('paw'+S,'fore'+S,(s*.100,.215,-.170));fe=B('claw'+S,'paw'+S,(s*.100,.078,-.168))
        o.ell('scap'+S,(s*.105,.60,-.19),(.058,.18,.11),(-.4,0,0),.07);o.ell('upper'+S,lerp(sh,el,.6)+A(0,.02,.01),(.052,.10,.075),(.5,0,0),.06);o.path(['fore'+S,'fore'+S,'paw'+S,'claw'+S],[el,lerp(el,ca,.5),ca,fe],[.054,.038,.030,.026],.03)
        hp=B('thigh'+S,'root',(s*.09,.60,.36));kn=B('shin'+S,'thigh'+S,(s*.118,.40,.245));hk=B('hock'+S,'shin'+S,(s*.100,.275,.435));hf=B('hpaw'+S,'hock'+S,(s*.100,.080,.392))
        o.ell('thigh'+S,(s*.092,.495,.345),(.066,.180,.135),(.30,0,0),.07);o.path(['shin'+S,'shin'+S,'hock'+S],[kn,lerp(kn,hk,.5),hk],[.058,.042,.030],.04);o.path(['hock'+S,'hpaw'+S],[hk,hf],[.0295,.0255],.016)
        for b,f in(('claw'+S,fe),('hpaw'+S,hf)):
            o.path(b,[f,f+A(0,-.030,-.018)],[.025,.024],.012);[o.ell(b,f+A(k*.020,-.030,.024),(.009,.014,.010),(0,0,0),.006,3) for k in(-1,1)]
            for k in(-1,1):o.path(b,[f+A(k*.014,-.036,-.018),f+A(k*.016,-.062,-.034)],[.017,.0175],.005,3);o.cone(b,f+A(k*.014,-.062,-.034),f+A(k*.008,-.070,-.062),.0165,.007,.005,3)
    def paint(P,N,MT,ao,tt,ex,col,ro,gl,nz):
        x,y,z=P.T;ax=np.abs(x);w=MT[:,0];n1=nz(P,7.);n2=nz(P,30.);c=A(.088,.066,.048)*np.ones_like(P);mix(c,(.135,.100,.070),sm(.72,.52,y+n1*.1)*.7);mix(c,(.022,.018,.015),sm(.105,.030,ax+n2*.03)*sm(.62,.74,y)*.95);mix(c,(.024,.019,.016),sm(.36,.24,y+n2*.03)*.85);mix(c,(.16,.125,.092),sm(-.60,-.72,z)*(y<.62)*.6);mix(c,(.05,.036,.030),sm(-.84,-.88,z)*.8)
        for s in(-1,1):mix(c,(.17,.13,.095),sm(.040,.028,np.linalg.norm(P-A(s*.086,.606,-.628),axis=1))*.7);mix(c,(.02,.015,.012),sm(.020,.016,np.linalg.norm(P-A(s*.086,.606,-.628),axis=1)))
        g=nz(P*A(1.,1.,.16),95.);h=nz(P*A(1.,1.,.22),210.);mix(c,(.34,.27,.185),sm(.18,.62,g*.6+h*.55)*sm(.30,.46,y)*sm(.035,.11,ax)*.62) # grey and straw-coloured bristles between the dark ones
        mix(c,(.21,.165,.12),sm(.03,.0,np.abs(np.linalg.norm(P-A(0,.50,-.60),axis=1)-.135))*(y<.62)*.6)
        c*=A(1.16,1.0,.80)*(1+n1*.25+n2*.18)[:,None];d=np.zeros_like(P);d[:]=(0,-.45,1.);L=sm(.42,.32,y)[:,None];d=d*(1-L)+A(0,-1,.1)*L;coat(P,N,nz,d,np.where(z<-.70,.4,1.)*w,c,72,.55,.55);col[:]=col*(1-w)[:,None]+c*w[:,None];ro+=(.80-ro)*w
    o.focus=[((0,.52,-.72),.24,1.45)];o.paint=paint
    o.ground=[('claw'+S,o.pos['claw'+S]+A(0,-.078,-.03)) for S,s in SS]+[('hpaw'+S,o.pos['hpaw'+S]+A(0,-.080,-.03)) for S,s in SS]+[('chest',(s*.162,.58,-.15)) for s in(-1,1)]+[('spine1',(s*.168,.57,.1)) for s in(-1,1)]+[('root',(s*.145,.56,.36)) for s in(-1,1)]+[('head',(s*.10,.58,-.58)) for s in(-1,1)]+[('jaw',(s*.078,.48,-.795)) for s in(-1,1)]
    o.cap('chest',(0,.60,-.22),(0,.59,-.02),.20,1);o.cap('spine1',(0,.585,.02),(0,.58,.20),.19,1);o.cap('root',(0,.60,.30),(0,.60,.43),.17,1);o.cap('neck',(0,.635,-.33),(0,.62,-.44),.15,1.3);o.cap('head',(0,.61,-.55),(0,.47,-.82),.075,2.6)
    for S,s in SS:
        for L,_ in F4:
            for a,b,r in zip(L,L[1:],(.07,.045,.032)):o.cap(a+S,o.pos[a+S],o.pos[b+S],r,.5)
    clips4(o,dict(walk=(.95,.85),run=(.42,2.7),k=.75,earb=.4,attack=1,gz=(-.03,-.10,-.42,-.20,.10),rn={'neck':.22,'head':-.30,'tail':-.5},graze=1));o.meta=dict(eye=.65,speed=.9,runSpeed=6.4,frame=dict(c=[0,.50,-.10],d=2.9,hc=[0,.58,-.60],hd=1.15));return o,dict(tris=2380,tex=512,far=300,vox=.0050,wd=.045)

# ---------------------------------------------------------------- wild turkey
def turkey():
    o=Body('turkey',.95,[Mat((.09,.055,.03),(.05,.03,.02),.42,D(lump=(.002,30)),cav=(.01,.008,.006)),SKIN((.42,.045,.035),(.30,.03,.03)),HORN((.36,.27,.17),(.25,.18,.11)),HORN((.34,.17,.13),(.24,.115,.09)),EYE()],61);B=o.bone
    B('root',None,(0,.47,.05));B('chest','root',(0,.50,-.06));B('neck','chest',(0,.565,-.155));B('neck2','neck',(0,.68,-.205));B('head','neck2',(0,.795,-.225));B('jaw','head',(0,.800,-.250));B('tail','root',(0,.52,.23));B('beard','chest',(0,.46,-.200))
    o.ell('root',(0,.455,.05),(.112,.120,.175),(-.10,0,0),.05);o.ell('chest',(0,.455,-.075),(.105,.120,.125),(.35,0,0),.05);o.path(['chest','neck','neck2','head'],[(0,.52,-.12),(0,.590,-.186),(0,.69,-.206),(0,.79,-.222)],[.072,.039,.0225,.0165],.035);o.ell('root',(0,.505,.17),(.080,.060,.11),(-.05,0,0),.04)
    o.ell('head',(0,.813,-.236),(.0195,.0235,.032),(.12,0,0),.008);o.path('head',[(0,.809,-.258),(0,.805,-.280),(0,.797,-.298)],[.0115,.0085,.003],.004,2);o.path('jaw',[(0,.799,-.256),(0,.794,-.284)],[.0075,.003],.003,2);o.path('head',[(0,.819,-.262),(.009,.805,-.278),(.012,.775,-.280)],[.0045,.0055,.0045],.003,1);o.path('head',[(0,.792,-.246),(0,.760,-.246),(0,.735,-.235)],[.009,.013,.008],.008,1)
    for i in range(9):a=o.r.uniform(-1,1);y=.655+.012*i;o.ell('neck2',(a*.015,y,-.222-.10*(y-.655)+abs(a)*.006),(.0085,.0080,.0075),(0,0,0),.003,1)
    for s in(-1,1):o.ell('head',(s*.0185,.818,-.246),(.0068,.0072,.0075),(0,0,0),.001,4)
    # folded tail: a narrow stack of long feathers, wider at the end
    for i in range(7):a=(i-3)/3;o.path('tail',[(a*.030,.530-.006*abs(a),.20),(a*.062,.490-.010*abs(a),.35),(a*.090,.440-.014*abs(a),.505)],[.026,.032,.022],.010,0,0,.30,(0,1,.33))
    o.path('beard',[(0,.465,-.190),(0,.40,-.222),(0,.315,-.225)],[.007,.0095,.003],.004,4)
    for S,s in SS:
        wi=B('wing'+S,'chest',(s*.088,.54,-.075));o.ell('wing'+S,(s*.103,.475,.045),(.022,.080,.165),(-.22,0,0),.012);o.path('wing'+S,[(s*.100,.46,.10),(s*.088,.425,.22),(s*.070,.400,.315)],[.050,.036,.012],.02,0,0,.28,(1,0,0))
        hp=B('thigh'+S,'root',(s*.058,.42,.045));kn=B('shin'+S,'thigh'+S,(s*.070,.335,-.030));an=B('foot'+S,'shin'+S,(s*.062,.195,.060));t=B('toe'+S,'foot'+S,(s*.062,.022,.022))
        o.ell('thigh'+S,(s*.064,.385,.010),(.040,.075,.055),(.45,0,0),.03);o.path(['shin'+S,'shin'+S,'foot'+S],[kn,lerp(kn,an,.55),an+A(0,.012,-.004)],[.040,.024,.0135],.02);o.path(['foot'+S,'toe'+S],[an,t],[.0105,.0095],.006,3);o.ell('foot'+S,an,(.013,.015,.014),(0,0,0),.006,3);o.spike('foot'+S,lerp(an,t,.62)+A(0,0,.004),lerp(an,t,.66)+A(0,.004,.028),.005,m=2,n=4,rings=2)
        for a,l in((-.42,.075),(0,.092),(.42,.075)):d=A(s_(a),0,-c_(a));o.path('toe'+S,[t+A(0,-.004,0),t+d*l*.55+A(0,-.010,0),t+d*l+A(0,-.016,0)],[.0095,.0080,.0055],.004,3)
        o.path('toe'+S,[t,t+A(0,-.012,.034)],[.0075,.005],.004,3)
    def paint(P,N,MT,ao,tt,ex,col,ro,gl,nz):
        x,y,z=P.T;ax=np.abs(x);w=MT[:,0];n1=nz(P,14.);n2=nz(P,60.);wing=(ax>.094)&(z>-.12)&(z<.36)&(y>.36)&(y<.57)|((z>.18)&(z<.36)&(y<.455)&(ax>.055));tail=(z>.235)&~wing
        # body: overlapping scales, bronze in the middle, black at the edge, a glint of copper and green
        def scales(u,v):
            r=np.floor(v);f=v-r;h=(u+.5*(r%2))%1-.5;e=np.hypot(h*1.05,np.maximum(0,f-.45)*1.0);return f,e
        th=np.arctan2(x,y-.45)*.115;f,e=scales((th+n1*.004)/.026,(z+n1*.006)/.024);c=A(.120,.066,.030)*np.ones_like(P);mix(c,(.055,.085,.045),sm(-.1,.35,n1)*.55);mix(c,(.20,.085,.030),sm(.0,.45,nz(P+3,11.))*.6);mix(c,(.014,.012,.010),sm(.32,.48,e+n2*.05)*.85);mix(c,(.05,.03,.02),sm(.35,.0,f)*.45);sc=sm(.36,.46,e)
        nk=(z<-.13)&(y>.56);mix(c,(.05,.034,.024),nk*.6)
        # wings: black and white bars on the long feathers
        k=z*.93-(y-.45)*.36;bar=sm(-.25,.25,np.sin(k/.019*2*np.pi+n2*1.2));lo=sm(.478,.455,y+k*.10);wc=A(.115,.070,.038)*np.ones_like(P);mix(wc,(.018,.013,.011),sm(.30,.42,e)*.9);lb=A(.045,.036,.030)*np.ones_like(P);mix(lb,(.50,.45,.37),bar*.85);fl=np.abs(np.sin((y*1.0+z*.30)/.017*np.pi));lb*=(.55+.45*sm(.05,.35,fl))[:,None];wc=wc*(1-lo)[:,None]+lb*lo[:,None];c[wing]=wc[wing]
        # tail: fine bars, a black band and a chestnut tip
        g=sm(-.3,.3,np.sin(z/.013*2*np.pi+n2*1.6));tc=A(.135,.070,.032)*np.ones_like(P);mix(tc,(.030,.020,.014),g*.8);mix(tc,(.012,.010,.009),sm(.425,.435,z)*sm(.485,.475,z));mix(tc,(.30,.160,.075),sm(.478,.488,z));tc*=(.6+.4*sm(.05,.4,np.abs(np.sin(x/(.013+.02*np.clip(z-.2,0,.3))*np.pi))))[:,None];c[tail]=tc[tail]
        c*=(1+n1*.15+n2*.12)[:,None]
        yn=y+n2*.022+n1*.012;bald=w*sm(.680,.735,yn)*sm(-.165,-.185,z);mix(c,(.21,.040,.036),sm(.680,.735,yn));mix(c,(.24,.17,.20),sm(.735,.785,yn)*.6);mix(c,(.17,.215,.29),sm(.765,.815,yn)*.8);mix(c,(.10,.05,.055),bald*sm(.0,-.35,n2)*.35)
        d=np.zeros_like(P);d[:]=(0,-.25,1.);d[nk]=(0,-1,.3);coat(P,N,nz,d,w*(1-bald)*.6,c,230,.22,.35);col[:]=col*(1-w)[:,None]+c*w[:,None];ro+=((.66-.08*(1-sc))*(1-bald)+.58*bald-ro)*w
        for s in(-1,1):e=sm(.0086,.0074,np.linalg.norm(P-A(s*.0185,.818,-.246),axis=1));mix(col,(.012,.008,.006),e);ro+=(.13-ro)*e
        col[(MT[:,4]>.5)&(y<.6)]=(.016,.013,.012);ro[(MT[:,4]>.5)&(y<.6)]=.8
    o.focus=[((0,.775,-.24),.085,1.75),((0,.815,-.24),.05,1.4)];o.paint=paint;L4=('thigh','shin','foot','toe')
    o.ground=[('toe'+S,o.pos['toe'+S]+A(0,-.022,dz)) for S,s in SS for dz in(-.08,.03)]+[('chest',(s*.105,.46,-.07)) for s in(-1,1)]+[('wing'+S,(s*.122,.47,.05)) for S,s in SS]+[('head',(s*.02,.81,-.235)) for s in(-1,1)]+[('tail',(s*.10,.44,.49)) for s in(-1,1)]
    o.cap('root',(0,.46,-.04),(0,.47,.15),.125,1);o.cap('chest',(0,.47,-.12),(0,.47,-.04),.12,1);o.cap('neck',(0,.57,-.16),(0,.68,-.205),.045,2);o.cap('neck2',(0,.68,-.205),(0,.79,-.225),.03,2.5);o.cap('head',(0,.812,-.225),(0,.805,-.275),.032,4)
    for S,s in SS:o.cap('shin'+S,o.pos['shin'+S],o.pos['foot'+S],.028,.4)
    def two(q,off={}):
        for S,s in SS:
            n='toe'+S;d=off.get(n,(0,0,0,0,0));leg(o,q,[b+S for b in L4],o.pos[n]+A(*d[:3]),d[3],d[4])
        return q
    def step(q,t,duty,stride,lift,x=0):
        off={}
        for (S,s),ph in zip(SS,(0,.5)):
            u=(t+ph)%1;h2=stride*duty/2
            if u<duty:v=u/duty;e=-max(0,v-.65)*1.5;off['toe'+S]=(-s*x,.085*s_(-e),-h2+2*h2*v,.30-.75*v,e)
            else:v=(u-duty)/(1-duty);h=v*v*(3-2*v);e=-.525*(1-v)**2-.8*s_(pi*v);off['toe'+S]=(-s*x,.085*s_(.525)*(1-v)**2+lift*s_(pi*v),h2-2*h2*h,-.45*(1-h)+.30*h-.55*s_(pi*v),e)
        return two(q,off)
    def idle(t):
        u=s_(TAU*t);v=s_(TAU*2*t);lk=ease(t,.10,.16)*(1-ease(t,.38,.43));l2=ease(t,.52,.57)*(1-ease(t,.85,.90));return two({'root.p':(0,.002*v,0),'neck':(.02*v,.35*lk-.3*l2,0),'neck2':(.02,.35*lk-.35*l2,0),'head':(-.03,.45*lk-.5*l2,.15*l2),'tail':(.02*u,0,0),'beard':(.04*v,0,.05*u)})
    def alert(t):u=s_(TAU*t);return two({'root.p':(0,.012,0),'root':(.10,0,0),'neck':(.05,0,0),'neck2':(-.02,0,0),'head':(-.12,.3*u,0),'tail':(-.10,0,0)})
    def graze(t):
        p=s_(TAU*4*t);p=max(0,p);k=ease(t,0,.08)*(1-ease(t,.92,1));return two({'root.p':(0,-.05*k,.02*k),'root':(-.38*k,0,0),'chest':(-.24*k,0,0),'neck':(-(.98+.08*p)*k,.12*s_(TAU*t),0),'neck2':(-(.42+.08*p)*k,0,0),'head':((.62+.12*p)*k,0,0),'jaw':(-.25*p*k,0,0),'tail':(.18*k,0,0),'beard':(.6*k,0,0)})
    def walk(t):
        w=s_(TAU*2*t);v=s_(TAU*t);return step({'root.p':(.012*v,-.012+.006*w,0),'root':(-.04,.04*v,.04*v),'neck':(-.14-.12*w,0,0),'neck2':(.02+.05*w,0,0),'head':(.12+.08*w,0,0),'tail':(.03*w,.05*v,0),'beard':(.12*w,0,0)},t,.60,.52,.075)
    def run(t):
        w=s_(TAU*2*t);v=s_(TAU*t);q={'root.p':(.010*v,-.015+.022*w,0),'root':(-.20,.05*v,.05*v),'chest':(.05,0,0),'neck':(-.45+.05*w,0,0),'neck2':(.05,0,0),'head':(.55,0,0),'tail':(.12,0,0),'beard':(-.5+.2*w,0,0)}
        for S,s in SS:q['wing'+S]=(0,s*-.10,s*(.12+.06*w))
        return step(q,t,.34,1.75,.13)
    def hurt(t):
        k=s_(pi*t);q={'root.p':(0,-.05*k,0),'root':(.10*k,0,.15*k),'neck':(.35*k,.3*k,0),'neck2':(-.5*k,0,0),'head':(.2*k,0,.3*k),'jaw':(-.4*k,0,0),'tail':(-.2*k,0,0)}
        for S,s in SS:q['wing'+S]=(0,-s*.35*k,s*.75*k)
        return two(q)
    def die(t):
        a=ease(t,0,.35);b=ease(t,.25,.62);z=ease(t,.5,.85);fl=s_(TAU*4*t)*a*(1-z);q={'root.p':(-.04*b,0,0),'root':(-.20*a*(1-b),0,1.42*b),'neck':(-.5*a-.35*b,0,.30*b*(1-z)),'neck2':(-.3*a+.1*b,0,.15*b*(1-z)),'head':(.35*a,0,.1*b),'jaw':(-.2*b,0,0),'tail':(-.1*a,0,0)}
        for (S,s),k in zip(SS,(1.,.6)):q['wing'+S]=(0,-s*(.12*b+.3*abs(fl)),s*(.55*abs(fl)+(.28*b if s<0 else 0)));q['thigh'+S]=(.5*a*(1-b)+.25*b*k,0,0);q['shin'+S]=(-.9*a*(1-b)-.5*b*k,0,0);q['foot'+S]=(.5*a*(1-b)-.25*b,0,0);q['toe'+S]=(-.7*b,0,0)
        return q
    o.clip('idle',5.,idle,ground=0,fr=10);o.clip('alert',2.,alert,ground=0,fr=8);o.clip('graze',3.2,graze,ground=0,fr=14);o.clip('walk',.90,walk,ground=0,fr=20,stride=.52);o.clip('run',.36,run,ground=0,fr=30,stride=1.75);o.clip('hurt',.4,hurt,0,20,ground=0);o.clip('die',1.5,die,0,22)
    o.meta=dict(eye=.81,speed=.58,runSpeed=4.9,frame=dict(c=[0,.46,.03],d=2.0,hd=.62));return o,dict(tris=1700,tex=512,far=150,vox=.0032,wd=.022)

# ---------------------------------------------------------------- what they leave: one bone, no clips, lying on the ground
def meat():
    o=Body('meat',.20,[Mat((.30,.030,.026),(.17,.014,.014),.30,D(fibre=(.0009,170),lump=(.003,45)),cav=(.06,.004,.004),wet=.6),Mat((.72,.60,.48),(.60,.44,.34),.42,D(lump=(.0016,80)),cav=(.35,.12,.09)),Mat((.70,.62,.48),(.50,.38,.28),.5,D(pore=(.0008,300)),cav=(.20,.05,.04))],71);o.bone('root',None,(0,0,0))
    o.ell('root',(0,.026,0),(.080,.027,.058),(0,.2,0),.02);o.ell('root',(.045,.024,.022),(.050,.024,.044),(0,0,0),.02);o.ell('root',(-.055,.024,-.018),(.046,.023,.040),(0,0,0),.02)
    o.path('root',[(-.098,.026,.006),(-.080,.030,.045),(-.030,.030,.064),(.030,.030,.069),(.080,.028,.050),(.098,.026,.010)],[.010,.015,.014,.013,.014,.009],.008,1)
    o.path('root',[(-.012,.030,-.035),(-.020,.033,-.066),(-.026,.034,-.098)],[.013,.0115,.0125],.006,2);o.ell('root',(-.026,.034,-.112),(.007,.007,.009),(0,0,0),.003,0,1)
    def paint(P,N,MT,ao,tt,ex,col,ro,gl,nz):
        m=1-np.abs(nz(P*A(1,2,1),30.,3));mix(col,(.66,.42,.34),MT[:,0]*sm(.90,.985,m)*.75)
    o.paint=paint;o.cap('root',(-.05,.026,0),(.05,.026,0),.05);o.meta=dict(eye=.05,speed=0,runSpeed=0,frame=dict(c=[0,.03,0],d=.5,hc=[0,.03,0],hd=.38));return o,dict(tris=420,tex=256,far=60,vox=.0011,wd=.01)
def antler():
    o=Body('antler',.50,[HORN((.36,.25,.15),(.20,.125,.07))],72);o.bone('root',None,(0,0,0))
    P=[(-.20,.022,.06),(-.14,.026,.035),(-.05,.036,.035),(.05,.040,.010),(.13,.034,-.045),(.19,.024,-.115),(.21,.012,-.185)];o.path('root',P,[.0165,.0145,.0135,.0125,.0112,.0092,.0045],.006);o.ell('root',P[0],(.010,.020,.020),(0,0,0),.006)
    for a,c in(((-.125,.028,.034),(-.105,.060,-.040)),(P[2],(-.045,.045,-.120)),(P[3],(.035,.030,-.155)),(P[4],(.105,.012,-.190))):o.path('root',[a,lerp(a,c,.55)+A(.006,0,0),c],[.0105,.0085,.0036],.007)
    def paint(P_,N,MT,ao,tt,ex,col,ro,gl,nz):
        t=np.min([np.linalg.norm(P_-A(*c),axis=1) for c in((-.105,.060,-.040),(-.045,.045,-.120),(.035,.030,-.155),(.105,.012,-.190),P[6])],0);mix(col,(.60,.50,.37),sm(.075,.02,t)*.8);mix(col,(.13,.08,.045),sm(-.10,-.19,P_[:,0])*.6);mix(col,(.62,.56,.45),sm(-.207,-.211,P_[:,0]))
    o.paint=paint;o.cap('root',(-.15,.03,.04),(.13,.03,-.05),.05);o.meta=dict(eye=.05,speed=0,runSpeed=0,frame=dict(c=[0,.03,-.05],d=.85,hc=[0,.03,-.05],hd=.65));return o,dict(tris=560,tex=256,far=70,vox=.0021,wd=.01)
