# Hollow Walker, Shade Hound, Dragger, Maw Brute, Antlered Warden: the ones on legs and arms.
from core import *
s_,c_,pi=math.sin,math.cos,math.pi
TAU=2*pi
def lerp(a,b,t):return A(*a)*(1-t)+A(*b)*t
# flesh, taken from by each kind with its own colours
SK=dict(fibre=(.006,28),fold=(.003,30),lump=(.006,9),pore=(.0012,190),vein=(.0022,13))
def flesh(a,b,s=1,**o):
    k={x:(v[0]*s,v[1]) for x,v in SK.items()};k.update(o.pop('d',{}));o.setdefault('rough',.5);return Mat(a,b,detail=D(**k),**o)
BONE=lambda s=1:Mat((.42,.35,.23),(.24,.17,.095),.45,D(lump=(.004*s,14),pore=(.002*s,90),crack=(.002*s,16,9)),cav=(.05,.025,.012))
MEAT=lambda s=1:Mat((.17,.018,.012),(.06,.006,.006),.22,D(fibre=(.006*s,60),lump=(.006*s,24),vein=(.002*s,30)),cav=(.015,.001,.001),wet=.7)
DARK=lambda s=1:Mat((.016,.013,.013),(.035,.026,.024),.38,D(fibre=(.005*s,40),fold=(.003*s,40),pore=(.001*s,180)),cav=(.004,.003,.003),wet=.6)
def finger(o,b,bones,pts,r,k=.008,m=1,claw=.05,cm=3,cr=None,curl=(0,0,0),kn=1.25):
    # bones by segment; knuckles stand out
    for i in range(len(pts)-1):
        a,c=A(*pts[i]),A(*pts[i+1]);mid=(a+c)/2;ra,rc=r*(1-.13*i),r*(1-.13*(i+1));o.cone(bones[min(i,len(bones)-1)],a,mid,ra*kn,ra*.8,k,m);o.cone(bones[min(i,len(bones)-1)],mid,c,ra*.8,rc*kn,k,m)
    d=A(*pts[-1])-A(*pts[-2]);d/=np.linalg.norm(d);e=A(*pts[-1]);o.spike(bones[-1],e-d*r*1.2,e+d*claw+A(*curl)*claw,cr or r*.72,m=cm,bend=A(*curl)*-.1,n=6,rings=3)
def teeth(o,b,pts,out,ln,r,m=3,jit=.35,bend=(0,0,0),n=5):
    for i,p in enumerate(pts):
        d=A(*(out[i] if hasattr(out[0],'__len__') else out));d=d/np.linalg.norm(d)+o.r.normal(0,.16,3)*jit*2;l=ln*(1+o.r.uniform(-jit,jit)*1.5);p=A(*p)+o.r.normal(0,1,3)*r*.25;o.spike(b,p-d*l*.25,p+d*l,r*(1+o.r.uniform(-.2,.2)),m=m,bend=bend,n=n,rings=2)

def walker():
    o=Body('walker',2.6,[flesh((.30,.255,.215),(.165,.125,.115),1,d=dict(crack=(.0011,34,7)),vein=(.10,.055,.085),wet=.25,edge=(.42,.36,.29)),DARK(),MEAT(),BONE(),Mat((.34,.27,.14),(.20,.12,.05),.22,D(),wet=.3),Mat((.02,.002,.002),(.01,0,0),.18,D(lump=(.004,30)),wet=.8)],7)
    J=dict(root=(0,1.36,.06),spine1=(0,1.55,.075),spine2=(0,1.78,.09),chest=(0,1.98,.06),neck=(0,2.17,-.04),head=(.01,2.31,-.11))
    p=None
    for n in J:o.bone(n,p,J[n]);p=n
    o.bone('petalR','head',(.035,2.34,-.13));o.bone('petalL','head',(-.035,2.34,-.13));o.bone('jaw','head',(.0,2.33,-.12))
    # trunk: a sack over ribs
    o.path(['root','spine1','spine2','chest'],[(0,1.38,.05),(0,1.55,.07),(0,1.76,.085),(0,1.95,.05)],[.085,.062,.075,.10],.05,0)
    o.ell('root',(0,1.37,.045),(.135,.085,.085),(.15,0,0),.05)
    for s in(-1,1):o.path('root',[(s*.03,1.43,.10),(s*.10,1.475,.06),(s*.135,1.45,-.015),(s*.12,1.38,-.045)],[.018,.02,.022,.014],.022);o.cone('root',(s*.10,1.42,.03),(s*.115,1.24,.035),.05,.04,.05)
    o.ell('chest',(0,1.93,.04),(.155,.165,.115),(-.2,0,0),.05);o.ell('spine1',(0,1.6,-.02),(.085,.10,.05),(0,0,0),.05,0,1) # hollow belly
    for i in range(8):
        y=2.045-i*.048;w=(.115+.05*s_(pi*min(1,(i+1)/7)))*(1-.02*i);b='chest' if i<4 else 'spine2'
        for s in(-1,1):
            j=o.r.uniform(-.006,.006);P=[(s*.02,y+.02,.145-.012*i*.3)]+[(s*(w+.006)*s_(a),y+.02-.075*(a/pi)-.012*i*(a/pi)+j,.045+.105*c_(a)*(1.08 if c_(a)>0 else 1)) for a in np.linspace(.35,2.55 if i<6 else 1.9,8)]
            br=i==4 and s==1;o.path(b,P[:5] if br else P,[.0105]*9 if not br else [.0105]*5,.009,0)
            if br:o.cone(b,P[4],A(*P[5])+A(.02,.02,-.01),.009,.006,.004,3)
    for i in range(15):
        t=i/14;q=A(0,1.42+.72*t,.128+.045*s_(pi*t*.9)-.035*t);b=['root','spine1','spine2','chest'][min(3,int(t*4))];o.ell(b,q,(.012,.016,.028),(.5,0,0),.016)
    # a wound in the side down to meat
    o.ell('spine2',(.115,1.74,-.035),(.05,.075,.06),(0,.4,.2),.012,2,1);o.path('spine2',[(.02,1.80,-.02),(.08,1.78,-.045),(.125,1.76,-.01)],[.008]*3,.006,3,2);o.path('spine2',[(.02,1.745,-.02),(.08,1.72,-.04),(.12,1.70,-.0)],[.008]*3,.006,3,2)
    o.path('chest',[(0,2.05,-.075),(0,1.95,-.085),(0,1.86,-.085)],[.014,.016,.01],.02)
    for s in(-1,1):o.path('chest',[(s*.02,2.07,-.07),(s*.10,2.095,-.055),(s*.20,2.10,.0)],[.012,.013,.02],.018);o.cone('chest',(s*.07,2.03,.12),(s*.17,2.09,.06),.04,.03,.05);o.cone('chest',(s*.08,1.9,.13),(s*.15,2.04,.10),.018,.03,.03,0,(0,0,1),.5)
    # neck: cords
    o.path(['chest','neck','head'],[(0,2.04,.03),(0,2.17,-.03),(0,2.30,-.09)],[.06,.042,.045],.035)
    for s in(-1,1):o.path(['chest','neck','head'],[(s*.03,2.07,-.06),(s*.045,2.18,-.075),(s*.05,2.31,-.085)],[.009,.011,.012],.012);o.path(['chest','head'],[(s*.09,2.09,.07),(s*.05,2.29,-.03)],[.013,.012],.05)
    # head: long, eyeless, cleft from the brow to the throat, each half a jaw
    hy,hz=2.42,-.15
    o.ell('head',(0,hy+.05,hz+.035),(.082,.125,.10),(-.25,0,0),.03);o.ell('head',(0,hy-.02,hz+.06),(.07,.10,.07),(0,0,0),.03)
    for s,b in((1,'petalR'),(-1,'petalL')):
        o.ell(b,(s*.04,hy-.02,hz-.035),(.05,.15,.075),(-.1,0,s*.06),.022);o.cone(b,(s*.03,hy-.14,hz-.03),(s*.052,hy+.03,hz-.055),.028,.034,.03)
        o.ell('head',(s*.047,hy+.045,hz-.085),(.028,.02,.02),(0,0,s*.3),.014,0,1) # sockets grown over
        o.path(b,[(s*.075,hy+.0,hz-.03),(s*.066,hy-.07,hz-.05),(s*.04,hy-.13,hz-.05)],[.01,.012,.008],.018)
    o.ell('head',(0,hy-.03,hz-.055),(.017,.15,.13),(-.12,0,0),.012,5,1);o.ell('head',(0,hy-.02,hz-.01),(.045,.115,.05),(-.1,0,0),.012,2,1)
    for s,b in((1,'petalR'),(-1,'petalL')):
        ys=np.linspace(-.125,.085,12);teeth(o,b,[(s*.026,hy+y,hz-.105+.9*(y+.0)**2*1.6+(.012 if y>.05 else 0)) for y in ys],(-s*1.,0,-.12),.034,.0065,4,.5)
        ys=np.linspace(-.10,.06,8);teeth(o,b,[(s*.034,hy+y,hz-.06) for y in ys],(-s*1.,0,-.35),.026,.006,4,.5)
    o.path('jaw',[(0,hy-.10,hz+.01),(.0,hy-.085,hz-.05),(.004,hy-.11,hz-.10),(.0,hy-.16,hz-.12)],[.018,.016,.012,.006],.008,2,2)
    # arms to the knees
    for s,S in((1,'R'),(-1,'L')):
        k=1 if s>0 else 1.04;sh=o.bone('upperArm'+S,'chest',(s*.215,2.085,.015));el=o.bone('forearm'+S,'upperArm'+S,(s*.275,1.60,.055));wr=o.bone('hand'+S,'forearm'+S,(s*.285,1.10*(2-k),-.03))
        u,f,h='upperArm'+S,'forearm'+S,'hand'+S
        o.ell(u,sh,(.05,.055,.052),(0,0,0),.03);o.cone(u,sh,el,.027,.019,.02);o.ell(u,lerp(sh,el,.35)+A(0,0,-.018),(.027,.12,.03),(0,0,s*.1),.022);o.ell(u,lerp(sh,el,.42)+A(0,0,.022),(.024,.13,.026),(0,0,s*.1),.022);o.ell(u,el+A(0,.0,.018),(.028,.034,.03),(0,0,0),.012)
        o.cone(f,el,wr,.021,.014,.018);o.ell(f,lerp(el,wr,.25)+A(s*.012,0,-.008),(.026,.13,.027),(.1,0,0),.022);o.path([f,f,h],[lerp(el,wr,.3)+A(0,0,-.026),lerp(el,wr,.75)+A(0,0,-.021),wr+A(0,-.02,-.018)],[.006,.007,.006],.009);o.ell(f,wr+A(s*.018,.025,.008),(.012,.016,.012),(0,0,0),.008)
        o.ell(h,wr+A(0,-.055,-.012),(.022,.06,.04),(.1,0,0),.02,0)
        for i in range(4):
            z=-.052+.03*i;a=wr+A(s*.004,-.105+.012*abs(i-1.2),z);n=o.bone(f'f{i}{S}',h,a);n2=o.bone(f'g{i}{S}',f'f{i}{S}',a+A(s*.008,-.095+.012*abs(i-1),(i-1.5)*.012));L_=[.09,.105,.10,.08][i];b=n2+A(-s*.004,-L_*.85,(i-1.5)*.006);c=b+A(-s*.018,-L_*.62,0)
            o.cone(h,wr+A(0,-.03,z*.5),a,.010,.0125,.012);finger(o,h,[f'f{i}{S}',f'g{i}{S}',f'g{i}{S}'],[a,n2,b,c],.0105,.006,1,.06,3,None,(-s*.35,0,0))
        a=wr+A(-s*.006,-.045,-.05);o.bone('thumb'+S,h,a);finger(o,h,['thumb'+S],[a,a+A(-s*.012,-.055,-.035),a+A(-s*.02,-.115,-.05)],.0115,.008,1,.05,3,None,(-s*.3,0,0))
        # legs
        hp=o.bone('thigh'+S,'root',(s*.105,1.33,.03));kn=o.bone('shin'+S,'thigh'+S,(s*.125,.735,-.035));an=o.bone('foot'+S,'shin'+S,(s*.13,.10,.075));o.bone('toe'+S,'foot'+S,(s*.135,.035,-.07));t,c,q='thigh'+S,'shin'+S,'foot'+S
        o.cone(t,hp,kn,.040,.024,.03);o.ell(t,lerp(hp,kn,.35)+A(0,0,-.025),(.04,.19,.035),(-.1,0,0),.025);o.ell(t,lerp(hp,kn,.4)+A(0,0,.032),(.034,.17,.03),(-.1,0,0),.02);o.ell(t,kn+A(0,.0,-.014),(.033,.042,.033),(0,0,0),.014)
        o.cone(c,kn,an,.024,.015,.022);o.ell(c,lerp(kn,an,.24)+A(0,0,.028),(.03,.13,.03),(.17,0,0),.02);o.path(c,[lerp(kn,an,.05)+A(0,0,-.026),lerp(kn,an,.5)+A(0,0,-.021),lerp(kn,an,.95)+A(0,0,-.012)],[.011,.009,.009],.010);o.path([c,q],[lerp(kn,an,.55)+A(0,0,.032),an+A(0,-.03,.05)],[.01,.012],.012)
        o.ell(q,an+A(0,-.045,.04),(.027,.035,.035),(0,0,0),.02,1);o.cone(q,an,(s*.135,.045,-.07),.032,.026,.025,1,(0,1,0),.8)
        for i in range(4):x=(i-1.5)*.024;a=(s*.135+x*.9,.032,-.07);finger(o,q,['toe'+S],[a,(s*.135+x*1.25,.034,-.125),(s*.135+x*1.4,.018,-.165+abs(i-1.3)*.008)],.0135,.012,1,.03,3,None,(0,-.4,0))
    # strips of skin that hang
    for a,b,l in(((.10,1.66,-.03),'spine1',.16),((-.12,1.88,-.06),'chest',.13),((.05,1.33,-.05),'root',.2),((-.06,1.33,-.04),'root',.26)):
        a=A(*a);o.path(b,[a,a+A(.004,-l*.5,-.006),a+A(-.006,-l,.004)],[.009,.006,.003],.012,2,2,.45,(0,0,1))
    for b,c,r,k in(('chest',(0,1.93,.03),.16,1),('spine1',(0,1.6,.05),.10,1),('root',(0,1.38,.04),.13,1)):o.cap(b,A(*c)+A(0,-.08,0),A(*c)+A(0,.08,0),r,k)
    o.cap('head',(0,2.33,-.10),(0,2.5,-.13),.11,2.5)
    for S,s in(('R',1),('L',-1)):
        for a,b,r in(('upperArm','forearm',.055),('forearm','hand',.05),('thigh','shin',.075),('shin','foot',.055)):o.cap(a+S,o.pos[a+S],o.pos[b+S],r,.6)
        o.cap('hand'+S,o.pos['hand'+S],o.pos['hand'+S]+A(0,-.25,0),.05,.4)
    o.ground=[('foot'+S,(s*.13,.0,.10)) for S,s in(('R',1),('L',-1))]+[('toe'+S,(s*.14,.0,-.16)) for S,s in(('R',1),('L',-1))]+[('shinR',(.125,.66,-.07)),('shinL',(-.125,.66,-.07)),('chest',(0,1.95,-.10)),('head',(0,2.45,-.30)),('root',(0,1.38,-.06))]
    def curl(S,k,q,t=0):
        s=1 if S=='R' else -1
        for i in range(4):q[f'f{i}{S}']=(0,0,-s*k*(.7+.12*i)+.05*s_(TAU*(t+i*.13)));q[f'g{i}{S}']=(0,0,-s*k*1.1)
        q['thumb'+S]=(-k*.3,0,-s*k*.5)
    def idle(t):
        w=s_(TAU*t);q={'root.p':(.012*w,-.03+.008*s_(2*TAU*t),0),'spine1':(-.12,0,.03*w),'spine2':(-.16+.02*w,.05*w,0),'chest':(-.10+.02*s_(TAU*t+1),0,-.02*w),'neck':(-.15,0,.06),'head':(.35+.05*s_(TAU*t+.6),.12*s_(TAU*t),.22+.05*w),'petalR':(0,-.05-.04*max(0,s_(3*TAU*t)),0),'petalL':(0,.05+.04*max(0,s_(3*TAU*t)),0)}
        for S,s in(('R',1),('L',-1)):q['thigh'+S]=(.12,0,s*.05);q['shin'+S]=(-.24,0,0);q['foot'+S]=(.12,0,0);q['upperArm'+S]=(.12+.04*s_(TAU*t+s),0,s*.05);q['forearm'+S]=(.32,0,0);q['hand'+S]=(.1,0,0);curl(S,.32+.08*s_(TAU*t+s),q,t)
        return q
    def gait(st,lean,arm,op,dip):
        def f(t):
            q={'root.p':(.02*c_(TAU*t),-.06-dip*abs(s_(TAU*t)),0),'root':(-lean*.4,.12*s_(TAU*t),.04*c_(TAU*t)),'spine1':(-lean*.3,-.08*s_(TAU*t),0),'spine2':(-lean*.3,-.08*s_(TAU*t),0),'chest':(-lean*.2,-.10*s_(TAU*t),0),'neck':(-.1+lean*.4,0,.03),'head':(.25+lean*.6+.04*s_(2*TAU*t),0,.14*s_(TAU*t+.5)),'petalR':(0,-op,0),'petalL':(0,op,0)}
            for S,s,p in(('R',1,0),('L',-1,.5)):
                a=TAU*(t+p);sw=s_(a);lift=max(0,c_(a));q['thigh'+S]=(.10+st*sw+.25*lift*st,0,s*.03);q['shin'+S]=(-.18-1.5*st*lift-.12*max(0,-sw),0,0);q['foot'+S]=(.08+.35*st*max(0,-sw)*-1+.4*st*lift,0,0);q['toe'+S]=(.5*st*max(0,-sw),0,0);q['upperArm'+S]=(.15-arm*sw+lean*.5,0,s*.06);q['forearm'+S]=(.35+arm*.5*max(0,-sw),0,0);q['hand'+S]=(.15,0,0);curl(S,.4,q,t)
            return q
        return f
    def attack(t):
        a=min(1,t/.38);e=a*a*(3-2*a);b=np.clip((t-.38)/.16,0,1);r=np.clip((t-.62)/.38,0,1);r=r*r*(3-2*r);k=e*(1-b);h=b*(1-r);q=idle(0);q['root.p']=(0,-.05-.10*h,-.22*h);q['spine1']=(.15*k-.35*h,0,0);q['spine2']=(.2*k-.35*h,0,0);q['chest']=(.2*k-.3*h,0,0);q['neck']=(.1*k-.2*h,0,0);q['head']=(.35*(1-e)+.55*h,0,.2*(1-e));o_=(e*(1-r))*.95;q['petalR']=(0,-.05-o_,.12*o_);q['petalL']=(0,.05+o_,-.12*o_);q['jaw']=(.3*h,0,0)
        for S,s in(('R',1),('L',-1)):q['upperArm'+S]=(.12+2.1*k+1.45*h,0,s*(.5*k-.12*h+.05));q['forearm'+S]=(.32+.9*k+.25*h,0,0);q['hand'+S]=(-.4*k+.4*h,0,0);curl(S,-.1*k+.55*h+.3*(1-e),q)
        q['thighR']=(.12+.5*h,0,0);q['shinR']=(-.24-.45*h,0,0);q['thighL']=(.12-.35*h,0,0);return q
    def hurt(t):
        k=s_(pi*min(1,t*1.0))*(1-t*.3);q=idle(0);q['root.p']=(0,-.03-.05*k,.10*k);q['spine2']=(.35*k-.16,.35*k,0);q['chest']=(.25*k-.1,.3*k,0);q['head']=(.7*k+.35*(1-k),-.4*k,.3);q['petalR']=(0,-.5*k,0);q['petalL']=(0,.5*k,0);q['upperArmR']=(.12-.5*k,0,.5*k);q['upperArmL']=(.12+.6*k,0,-.3*k);q['thighL']=(.12-.3*k,0,0);return q
    def die(t):
        a=np.clip(t/.45,0,1);a=a*a*(3-2*a);b=np.clip((t-.42)/.4,0,1);b=b*b;q=idle(0);q['root.p']=(0,-.03-.60*a-.62*b,-.05-.25*b);q['root']=(-1.45*b,.15*b,.1*b);q['spine1']=(-.2*a+.15*b,0,0);q['spine2']=(-.35*a+.3*b,0,0);q['chest']=(-.2*a+.1*b,0,0);q['head']=(.35+.35*a-.3*b,.5*b,.3);q['petalR']=(0,-.9*a*(1-b*.4),0);q['petalL']=(0,.9*a*(1-b*.4),0)
        for S,s in(('R',1),('L',-1)):q['thigh'+S]=(1.15*a-1.1*b+.0,0,s*.12*a);q['shin'+S]=(-2.2*a+1.9*b,0,0);q['foot'+S]=(.12-.9*a,0,0);q['upperArm'+S]=(.12+.2*a+(1.6 if s>0 else .5)*b,0,s*(.25*a+.3*b));q['forearm'+S]=(.32+.3*a,0,0);curl(S,.4+.3*b,q)
        return q
    o.clip('idle',5,idle);o.clip('walk',1.55,gait(.42,.25,.35,.06,.025),stride=1.75);o.clip('run',.72,gait(.72,.7,.8,.5,.06),stride=2.9);o.clip('attack',1.25,attack,0,20,hitTime=.6);o.clip('hurt',.5,hurt,0,20);o.clip('die',2.1,die,0,18)
    o.focus=[((0,2.37,-.13),.22,1.55)]
    o.meta=dict(eye=2.4,speed=1.15,runSpeed=4.1);return o,dict(tris=8600)
SS=(('R',1),('L',-1))
def ease(t,a,b):x=min(1,max(0,(t-a)/(b-a)));return x*x*(3-2*x)
def muscles(o,b,a,c,L_):
    # (where along, offset, width, share of the length, depth)
    a,c=A(*a),A(*c);d=c-a;l=np.linalg.norm(d);d/=l;x=math.asin(max(-1,min(1,d[2])));e=(-math.asin(max(-1,min(1,-d[2])))-0,0,math.asin(max(-1,min(1,-d[0]))))
    for t,of,w,sh,dp in L_:o.ell(b,a+(c-a)*t+A(*of),(w,l*sh,dp),(math.atan2(d[2],d[1]) if d[1]>0 else math.atan2(-d[2],-d[1]),0,-math.atan2(d[0],abs(d[1])) if d[1]>0 else math.atan2(d[0],abs(d[1]))),w*.7)
# eyes with something in them: an iris with rays and a dark pupil that takes the glow away. at: middle of the right eye, r: its size, look: where the right one points
def eyes(o,at,r,look,m=5,slit=.35,pup=.42,iris=(1,.3,.05),rim=(.10,.02,.01),pglow=.0,white=None):
    # a round shell of its own over the ball in the body, which the far version keeps
    for s in(-1,1):
        c=A(s*at[0],at[1],at[2]);d=A(s*look[0],look[1],look[2]);d/=np.linalg.norm(d);u=np.cross(A(0,1,0),d);u/=np.linalg.norm(u);v=np.cross(d,u);n=9;V=[c+d*r*1.07];T=[]
        for k,w in enumerate((.42,.86,1.32,1.75)):
            V+=[c+(d*c_(w)+(u*c_(TAU*i/n+k*.35)+v*s_(TAU*i/n+k*.35))*s_(w))*r*1.07 for i in range(n)]
            for i in range(n):
                a,b=1+k*n+i,1+k*n+(i+1)%n
                T+=[(0,a,b)] if k==0 else [(a-n,a,b),(a-n,b,b-n)]
        o.ex.append(dict(V=np.array(V),T=np.array(T),b=[[('head',1)]]*len(V),m=m,t=np.zeros(len(V)),cloth=0,zoom=max(1.,.055/r)))
    old=getattr(o,'paint',None)
    def paint(P,N,MT,ao,tt,ex,col,ro,gl,nz):
        if old:old(P,N,MT,ao,tt,ex,col,ro,gl,nz)
        for s in(-1,1):
            c=A(s*at[0],at[1],at[2]);q=P-c;l=np.linalg.norm(q,axis=1);on=(l<r*1.25)&(MT[:,m]>.45)
            if not on.any():continue
            d=A(s*look[0],look[1],look[2]);d/=np.linalg.norm(d);u=np.cross(A(0,1,0),d);u/=np.linalg.norm(u);v=np.cross(d,u);n=q[on]/l[on][:,None];f=n@d;x,y=n@u,n@v;a=np.arctan2(y,x);R_=np.where(f>0,np.hypot(x,y),1.5-f*.5);t=lambda e0,e1,w:np.clip((w-e0)/(e1-e0),0,1)
            ry=nz(np.stack([np.cos(a)*3,np.sin(a)*3,R_*.6+s*7],1),1.6);k=A(*iris)*(1+ry*1.5)[:,None]*(.45+.75*t(.1,.6,R_))[:,None];e=t(.62,.80,R_+ry*.05)
            out=A(*(white or rim))*(1+nz(P[on],6/r)*.5)[:,None];k=k*(1-e)[:,None]+out*e[:,None];b=t(.56,.66,R_)*(1-t(.70,.80,R_));k=k*(1-b*.75)[:,None];p=1-t(pup*.85,pup*1.1,np.hypot(x/slit,y)+ry*.03);k=k*(1-p)[:,None]+.004*p[:,None]
            gl[(ex<0)&(l<r*2)]=0 # the ball under the shell stays dark: its light would run into its neighbours on the picture
            col[on]=k;gl[on]*=np.clip((1-e*(.93 if white is None else .3))*(1-p*(1-pglow))*(1-b*.6)*(.55+ry*.8),0,1);ro[on]=.06
    o.paint=paint
def hound():
    o=Body('hound',1.3,[flesh((.105,.085,.085),(.045,.036,.042),.62,wet=.45,vein=(.12,.03,.035),edge=(.18,.14,.13),d=dict(crack=(.0007,70,7))),DARK(.6),MEAT(.6),BONE(.6),Mat((.40,.33,.19),(.24,.13,.06),.2,D()),Mat((1,.35,.1),(1,.2,.05),.1,D(),glow=1)],11)
    B=o.bone;B('root',None,(0,.93,.42));B('spine1','root',(0,.99,.14));B('chest','spine1',(0,.95,-.16));B('neck','chest',(0,1.0,-.42));B('neck2','neck',(0,1.10,-.58));B('head','neck2',(0,1.17,-.72));B('jawR','head',(.02,1.135,-.76));B('jawL','head',(-.02,1.135,-.76))
    p='root'
    for i in range(4):B(f'tail{i}',p,(0,.93-.06*i-.03*i*i*.4,.55+.17*i));p=f'tail{i}'
    o.path(['root','spine1','spine1','chest','chest'],[(0,.90,.42),(0,.93,.25),(0,.905,.08),(0,.84,-.12),(0,.86,-.32)],[.095,.066,.08,.135,.105],.05);o.ell('chest',(0,.77,-.20),(.075,.13,.20),(.25,0,0),.05);o.ell('spine1',(0,.80,.2),(.10,.07,.16),(0,0,0),.05,0,1)
    o.path(['root','spine1','chest','neck'],[(0,1.0,.50),(0,1.035,.15),(0,1.02,-.2),(0,1.06,-.42)],[.022,.02,.024,.03],.03)
    for i in range(11):
        z=-.36+i*.062;b='chest' if i<5 else 'spine1'
        for s in(-1,1):
            w=.105+.045*s_(pi*min(1,(i+1.5)/8));dn=(.27 if i<7 else .27-.05*(i-6));o.path(b,[(s*(.015+(w)*s_(a)),1.0-dn*(1-c_(a))/1.7,z+.05*a/pi+.02) for a in np.linspace(.25,2.6 if i<7 else 1.8,7)],[.0085]*7,.0075)
    for i in range(17):
        t=i/16;z=-.52+t*1.08;y=1.085-.05*t+.02*s_(pi*t)-.03*(t>.93);b='neck' if z<-.36 else 'chest' if z<0 else 'spine1' if z<.3 else 'root';o.ell(b,(0,y-.025,z),(.012,.03,.016),(.5,0,0),.016)
        l=(.07+.13*s_(pi*min(1,t*1.25))**1.3)*o.r.uniform(.8,1.2);o.spike(b,(o.r.normal(0,.004),y-.01,z),(o.r.normal(0,.02),y+l*.8,z+l*.75),.0115,m=3,bend=(0,.12,-.05),n=5)
        if i%2:
            for s in(-1,1):o.spike(b,(s*.035,y-.03,z+.02),(s*(.035+l*.33),y+l*.3,z+l*.45),.008,m=3,bend=(0,.12,0),n=4,rings=2)
    # neck and skull
    o.path(['chest','neck','neck2','head'],[(0,.92,-.30),(0,.985,-.44),(0,1.08,-.58),(0,1.165,-.70)],[.095,.068,.05,.046],.04)
    for s in(-1,1):o.path(['chest','neck','neck2','head'],[(s*.06,.86,-.34),(s*.052,.95,-.47),(s*.045,1.05,-.59),(s*.04,1.15,-.70)],[.016,.014,.012,.012],.014)
    o.ell('head',(0,1.195,-.76),(.052,.052,.085),(.1,0,0),.03);o.path('head',[(0,1.205,-.80),(0,1.18,-.93),(0,1.155,-1.05)],[.040,.026,.019],.02);o.ell('head',(0,1.15,-1.05),(.022,.016,.022),(0,0,0),.012)
    for s in(-1,1):
        o.path('head',[(s*.03,1.225,-.83),(s*.052,1.205,-.79),(s*.054,1.175,-.735)],[.010,.013,.011],.012);o.path('head',[(s*.05,1.17,-.75),(s*.036,1.158,-.85),(s*.02,1.14,-1.03)],[.012,.012,.009],.012)
        o.ell('head',(s*.040,1.196,-.832),(.016,.013,.019),(0,s*.3,0),.008,1,1);o.ell('head',(s*.042,1.197,-.834),(.0082,.0082,.0082),(0,0,0),.001,5,2);o.ell('head',(s*.010,1.165,-1.065),(.005,.006,.010),(0,0,0),.004,1,1)
        # each side of the jaw on its own bone
        b='jawR' if s>0 else 'jawL';o.path(b,[(s*.045,1.15,-.745),(s*.036,1.095,-.80),(s*.022,1.092,-.92),(s*.012,1.10,-1.03)],[.013,.014,.011,.009],.012);o.path(b,[(s*.03,1.10,-.80),(s*.01,1.105,-.95)],[.010,.007],.008,2)
        z=np.linspace(-.83,-1.045,9);teeth(o,'head',[(s*(.030-.013*i/8),1.150-.002*i,q) for i,q in enumerate(z)],(s*.12,-1,.1),.034,.0048,4,.4);z=np.linspace(-.83,-1.02,8);teeth(o,b,[(s*(.030-.017*i/7),1.10,q) for i,q in enumerate(z)],(s*.15,1,.1),.030,.0045,4,.4)
        o.spike('head',(s*.018,1.145,-1.03),(s*.024,1.085,-1.035),.0065,m=4,n=5);o.spike(b,(s*.012,1.10,-1.02),(s*.022,1.165,-1.055),.006,m=4,n=5)
        o.path('head',[(s*.04,1.225,-.71),(s*.065,1.27,-.67),(s*.06,1.29,-.60)],[.014,.011,.003],.012,0,0,.4,(.6,0,-.8))
    o.path('head',[(0,1.12,-.78),(0,1.128,-.90),(.006,1.118,-1.0)],[.018,.014,.006],.01,2,2,.5,(0,1,0))
    for i in range(4):
        z=.55+.17*i;o.cone(f'tail{i}',o.pos[f'tail{i}'],o.pos[f'tail{i+1}'] if i<3 else (0,.60,1.24),.026-.005*i,.021-.0055*i,.012);o.spike(f'tail{i}',o.pos[f'tail{i}']+A(0,.01,.04),o.pos[f'tail{i}']+A(0,.07,.10),.007,n=4,rings=2)
    for S,s in SS:
        sh=B('scap'+S,'chest',(s*.085,.99,-.22));el=B('upper'+S,'scap'+S,(s*.125,.80,-.36));e2=B('fore'+S,'upper'+S,(s*.125,.565,-.215));wr=B('paw'+S,'fore'+S,(s*.12,.15,-.27));B('claw'+S,'paw'+S,(s*.12,.05,-.315))
        o.path('scap'+S,[(s*.05,1.03,-.16),(s*.095,.92,-.28),el],[.02,.034,.036],.03,0,0,.7,(1,0,0));o.cone('upper'+S,el,e2,.034,.024,.025);muscles(o,'upper'+S,el,e2,[(.4,(0,0,.035),.026,.42,.035),(.35,(s*.012,0,-.02),.022,.35,.022)]);o.ell('upper'+S,e2+A(0,.02,.022),(.016,.025,.018),(0,0,0),.012)
        o.cone('fore'+S,e2,wr,.021,.013,.02);muscles(o,'fore'+S,e2,wr,[(.22,(s*.004,0,-.012),.02,.24,.024)]);o.path('fore'+S,[(s*.122,.45,-.205),(s*.12,.18,-.245)],[.006,.007],.008);o.ell('fore'+S,wr+A(0,.0,-.004),(.019,.022,.018),(0,0,0),.012)
        def paw(b,cl,w,k):
            o.cone(b,w,(w[0],.055,w[2]-.045*k),.015,.02,.02,1,(1,0,0),1)
            for i in range(4):x=(i-1.5)*.019;finger(o,b,[cl],[(w[0]+x*.8,.048,w[2]-.05*k),(w[0]+x*1.25,.046,w[2]-.085*k),(w[0]+x*1.5,.022,w[2]-.115*k)],.0105,.010,1,.045,3,None,(0,-.45,0))
        paw('paw'+S,'claw'+S,wr,1)
        hp=B('thigh'+S,'root',(s*.075,.92,.44));kn=B('shin'+S,'thigh'+S,(s*.115,.62,.24));hk=B('hock'+S,'shin'+S,(s*.105,.37,.56));an=B('hpaw'+S,'hock'+S,(s*.105,.11,.49));B('hclaw'+S,'hpaw'+S,(s*.105,.05,.45))
        o.cone('thigh'+S,hp,kn,.055,.03,.03);muscles(o,'thigh'+S,hp,kn,[(.42,(s*.01,0,.05),.034,.40,.05),(.4,(s*.012,0,-.03),.03,.42,.03)]);o.ell('thigh'+S,(s*.075,.965,.42),(.04,.04,.06),(0,0,0),.03);o.ell('thigh'+S,kn+A(0,.005,-.012),(.022,.03,.022),(0,0,0),.014)
        o.cone('shin'+S,kn,hk,.024,.014,.02);muscles(o,'shin'+S,kn,hk,[(.3,(0,.015,.03),.024,.32,.03)]);o.path('shin'+S,[(s*.108,.52,.46),hk+A(0,.02,.018)],[.006,.007],.02);o.ell('hock'+S,hk+A(0,.008,.012),(.015,.022,.02),(0,0,0),.01);o.cone('hock'+S,hk,an,.0135,.0125,.012);paw('hpaw'+S,'hclaw'+S,an,1)
    o.ground=[(f'claw{S}',(s*.12,.0,-.36)) for S,s in SS]+[(f'hclaw{S}',(s*.105,.0,.40)) for S,s in SS]+[('chest',(s*.16,.82,-.1)) for s in(-1,1)]+[('head',(0,1.10,-1.05)),('root',(.12,.9,.42)),('root',(-.12,.9,.42)),('chest',(0,.66,-.2))]
    o.cap('chest',(0,.9,-.36),(0,.92,.0),.15,1);o.cap('spine1',(0,.93,.05),(0,.95,.35),.1,1);o.cap('root',(0,.93,.36),(0,.93,.5),.11,.9);o.cap('neck',(0,.98,-.4),(0,1.12,-.62),.07,1.6);o.cap('head',(0,1.18,-.72),(0,1.13,-1.04),.062,2.6)
    for S,s in SS:o.cap('upper'+S,o.pos['upper'+S],o.pos['fore'+S],.05,.6);o.cap('fore'+S,o.pos['fore'+S],o.pos['paw'+S],.035,.5);o.cap('thigh'+S,o.pos['thigh'+S],o.pos['shin'+S],.065,.6);o.cap('shin'+S,o.pos['shin'+S],o.pos['hock'+S],.04,.5)
    def base(t,cr=0,jw=.1,hd=0):
        w=s_(TAU*t);q={'root.p':(0,-.04-cr*.16,0),'spine1':(-.05,0,0),'chest':(.02*w-cr*.12,0,0),'neck':(-.15-cr*.5+hd,.1*w,0),'neck2':(-.25+hd*.5,.05*w,0),'head':(.15+cr*.5-hd,.1*w,.05*w),'jawR':(-jw,jw*.4,0),'jawL':(-jw,-jw*.4,0)}
        for i in range(4):q[f'tail{i}']=(.05+.03*w,.16*s_(TAU*t-i*.8),0)
        for S,s in SS:q['upper'+S]=(-.1-cr*.45,0,0);q['fore'+S]=(.12+cr*.95,0,0);q['paw'+S]=(-.02-cr*.5,0,0);q['thigh'+S]=(.05+cr*.35,0,0);q['shin'+S]=(-.08-cr*.6,0,0);q['hock'+S]=(.05+cr*.35,0,0)
        return q
    def legs(q,ph,st,lf):
        for (S,s),(f,h) in zip(SS,ph):
            a=TAU*f;w=s_(a);l=max(0,c_(a));q['scap'+S]=(.25*st*w,0,0);q['upper'+S]=(-.05+st*.75*w+.25*l*lf,0,0);q['fore'+S]=(.10+1.15*l*lf,0,0) if 0 else (.05-0*w-1.25*l*lf*-1*-1,0,0);q['paw'+S]=(-.02+.9*l*lf*-1-.3*max(0,-w)*st,0,0)
            a=TAU*h;w=s_(a);l=max(0,c_(a));q['thigh'+S]=(.02+st*.85*w+.35*l*lf,0,0);q['shin'+S]=(-.05-.95*l*lf+.25*st*max(0,-w),0,0);q['hock'+S]=(.05+.85*l*lf-.35*st*max(0,-w),0,0);q['hpaw'+S]=(-.5*l*lf-.3*st*max(0,-w),0,0)
        return q
    def walk(t):q=base(t,.12,.12);q=legs(q,((t+.25,t),(t+.75,t+.5)),.42,.5);q['spine1']=(0,.06*s_(TAU*t),.03*c_(TAU*t));q['chest']=(.0,-.07*s_(TAU*t),0);return q
    def run(t):
        q=base(t,.1,.35);q=legs(q,((t,t+.50),(t+.12,t+.40)),.95,.9);u=s_(TAU*t+.5);q['root']=(.16*u,0,0);q['spine1']=(-.26*u,0,0);q['chest']=(-.05*u,0,0);q['neck']=(-.35-.1*u,0,0);q['neck2']=(-.1,0,0);q['head']=(.35+.12*u,0,0)
        for i in range(4):q[f'tail{i}']=(.18+.12*s_(TAU*t-i*.6),0,0)
        return q
    def attack(t):
        c=ease(t,0,.32)*(1-ease(t,.34,.46));h=ease(t,.34,.48)*(1-ease(t,.62,1));q=base(0,.8*c,.12+.75*c+.2*h,0);q['root']=(.30*h,0,0);q['root.p']=(0,-.04-.12*c+.22*h,.12*c-.45*h);q['neck']=(-.3*c+.25*h-.1,0,.25*h);q['neck2']=(-.1+.1*h,0,.3*h);q['head']=(.3*c+.25*h,0,.4*h);j=.12+.85*c*(1)+.1*h;q['jawR']=(-j,.35*c,0);q['jawL']=(-j,-.35*c,0)
        for S,s in SS:q['upper'+S]=(-.1-.35*c+1.25*h,0,s*.15*h);q['fore'+S]=(.12+.8*c-.3*h,0,0);q['thigh'+S]=(.05+.4*c-.75*h,0,0);q['shin'+S]=(-.08-.65*c+.45*h,0,0);q['hock'+S]=(.05+.4*c-.5*h,0,0)
        return q
    def hurt(t):k=s_(pi*t);q=base(0,.35*k,.5*k);q['spine1']=(0,.5*k,.2*k);q['chest']=(0,.45*k,0);q['neck']=(.2*k,-.6*k,.3*k);q['head']=(.4*k,-.3*k,.4*k);return q
    def die(t):
        a=ease(t,.05,.55);b=ease(t,.35,.8);q=base(0,.7*a*(1-b),.5*a);q['root']=(0,.1*a,1.42*b);q['neck']=(.1*a,.2*a,.35*a);q['neck2']=(.3*b,0,.2*b);q['head']=(.2*b,0,.25*b)
        for (S,s),k in zip(SS,(.8,1.2)):q['upper'+S]=(-.1+.5*b*k,0,-.1*b);q['fore'+S]=(.1+.7*a*k,0,0);q['paw'+S]=(-.9*b,0,0);q['thigh'+S]=(.3*a+.35*b*k,0,0);q['shin'+S]=(-.5*a-.4*b*k,0,0);q['hock'+S]=(.5*a,0,0)
        return q
    o.clip('idle',3.2,lambda t:base(t,.25,.12+.06*s_(TAU*2*t)));o.clip('walk',.95,walk,stride=1.15);o.clip('run',.44,run,stride=3.6,ground=.85);o.clip('attack',.85,attack,0,22,hitTime=.42,ground=.0);o.clip('hurt',.4,hurt,0,20);o.clip('die',1.5,die,0,18)
    eyes(o,(.042,1.197,-.834),.0100,(.88,.12,-.45),slit=.46,pup=.66)
    o.focus=[((0,1.165,-.89),.23,1.55)]+[((s*.043,1.197,-.834),.022,1.5) for s in(-1,1)]
    o.meta=dict(eye=1.15,speed=1.6,runSpeed=7.4,glow=[1,.32,.08],frame=dict(c=[0,.65,0],d=3.4,hd=.95));return o,dict(tris=8200,vox=.0052,wd=.045)

def arm_(o,S,s,par,sh,el,wr,r,m=0,pre=''):
    u,f,h=pre+'upperArm'+S,pre+'forearm'+S,pre+'hand'+S;sh=o.bone(u,par,sh);el=o.bone(f,u,el);wr=o.bone(h,f,wr);l=np.linalg.norm(el-sh)
    o.ell(u,sh,(r*1.7,r*1.8,r*1.7),(0,0,0),r);o.cone(u,sh,el,r*.95,r*.7,r*.8,m);muscles(o,u,sh,el,[(.42,(0,0,-r*.6),r*.95,.30,r*1.0),(.45,(0,0,r*.7),r*.9,.34,r*.9)]);o.ell(u,el+A(0,0,r*.6),(r*.9,r*1.15,r),(0,0,0),r*.45);o.cone(f,el,wr,r*.75,r*.5,r*.7,m);muscles(o,f,el,wr,[(.26,(s*r*.4,0,-r*.3),r*.95,.28,r)]);o.path([f,f,h],[lerp(el,wr,.35)+A(0,0,-r*.8),lerp(el,wr,.8)+A(0,0,-r*.62),wr],[r*.2,r*.22,r*.2],r*.35);return u,f,h
def dragger():
    o=Body('dragger',1.5,[flesh((.34,.235,.20),(.19,.085,.075),.7,wet=.45,vein=(.12,.03,.07),edge=(.42,.33,.27)),flesh((.12,.05,.045),(.05,.022,.022),.8,wet=.6),MEAT(.8),BONE(.7),Mat((.36,.29,.16),(.20,.11,.05),.2,D()),Mat((.70,.69,.62),(.50,.47,.40),.06,D(),glow=.12),Mat((.012,.009,.008),(.03,.018,.014),.35,D(fibre=(.004,90)),wet=.4)],23)
    B=o.bone;B('root',None,(0,.34,.30));B('spine1','root',(0,.40,.10));B('chest','spine1',(0,.50,-.14));B('neck','chest',(0,.60,-.32));B('head','neck',(0,.68,-.45));B('jaw','head',(0,.645,-.47))
    p='root'
    for i in range(5):B(f'tail{i}',p,((.01,-.02,.03,-.01,.04)[i],.24-.05*i if i<4 else .05,.42+.13*i));p=f'tail{i}'
    B('gutR','root',(.06,.24,.36));B('gutR2','gutR',(.12,.06,.62));B('gutL','root',(-.05,.22,.36));B('gutL2','gutL',(-.10,.05,.58))
    o.path(['root','spine1','spine1','chest','chest'],[(0,.33,.30),(0,.36,.16),(0,.41,.03),(0,.45,-.12),(0,.50,-.23)],[.075,.075,.095,.12,.085],.05);o.ell('chest',(0,.44,-.10),(.165,.10,.16),(.35,0,0),.05)
    o.path(['root','spine1','chest','neck'],[(0,.41,.32),(0,.47,.10),(0,.555,-.12),(0,.61,-.28)],[.018,.018,.022,.03],.03)
    for i in range(14):t=i/13;q=lerp((0,.40,.36),(0,.62,-.27),t)+A(0,.03*s_(pi*t)+.015,0);o.ell('root' if t<.25 else 'spine1' if t<.55 else 'chest',q,(.010,.022,.014),(-.4,0,0),.014)
    for i in range(8):
        z=-.24+i*.05;y=.575-i*.021
        for s in(-1,1):o.path('chest' if i<4 else 'spine1',[(s*(.012+(.125+.03*s_(pi*i/7))*s_(a)),y-.185*(1-c_(a))/1.8,z+.03*a) for a in np.linspace(.3,2.5,7)],[.0085]*7,.008,0)
    # torn off below the ribs: meat, ends of ribs, the spine dragging behind
    o.ell('root',(0,.32,.385),(.10,.085,.07),(0,0,0),.03,2);o.ell('root',(.01,.30,.44),(.06,.05,.05),(0,0,0),.02,2,1)
    for i in range(9):a=TAU*i/9;p_=A(.088*c_(a),.32+.075*s_(a),.38);l=o.r.uniform(.05,.14);o.path('root',[p_,p_+A(.02*c_(a),-.02,l*.5),p_+A(.02*c_(a),-.05-l*.3,l)],[.02,.012,.003],.014,2,0,.5,(c_(a),s_(a),0))
    for i in range(5):
        a=o.pos[f'tail{i}'];c=o.pos[f'tail{i+1}'] if i<4 else a+A(.02,.0,.11)
        for k in(0,.5):q=a+(c-a)*k;o.ell(f'tail{i}',q,(.020-.002*i,.018-.002*i,.022),(0,0,0),.006,3);o.path(f'tail{i}',[q,q+A(0,.035-.004*i,.012)],[.009,.004],.006,3);[o.path(f'tail{i}',[q,q+A(s*(.038-.005*i),.006,.008)],[.008,.004],.006,3) for s in(-1,1)]
        o.path(f'tail{i}',[a+A(.012,-.01,0),c+A(-.01,-.008,0)],[.011-.0015*i]*2,.012,2)
    for S,s in SS:o.path(['root','gut'+S,'gut'+S,'gut'+S+'2','gut'+S+'2'],[(s*.04,.28,.40),o.pos['gut'+S]+A(0,-.03,.06),lerp(o.pos['gut'+S],o.pos['gut'+S+'2'],.6)+A(s*.05,-.02,0),o.pos['gut'+S+'2'],o.pos['gut'+S+'2']+A(-s*.06,-.015,.20)],[.022,.020,.022,.019,.013],.012,2)
    # neck and a face that is nearly a person's
    o.path(['chest','neck','head'],[(0,.52,-.24),(0,.595,-.34),(0,.67,-.44)],[.062,.043,.045],.03)
    for s in(-1,1):o.path(['chest','neck','head'],[(s*.03,.50,-.28),(s*.04,.575,-.37),(s*.045,.65,-.455)],[.010,.010,.010],.010);o.path('chest',[(s*.02,.50,-.27),(s*.09,.545,-.25),(s*.165,.555,-.19)],[.011,.011,.016],.014)
    o.ell('head',(0,.735,-.485),(.073,.082,.095),(.1,0,0),.03);o.ell('head',(0,.685,-.535),(.052,.055,.05),(0,0,0),.03);o.path('head',[(0,.735,-.575),(0,.712,-.592)],[.009,.013],.012)
    for s in(-1,1):o.path('head',[(s*.018,.752,-.575),(s*.045,.755,-.562),(s*.066,.74,-.525)],[.010,.011,.009],.012);o.path('head',[(s*.055,.70,-.545),(s*.066,.70,-.50)],[.014,.012],.016);o.ell('head',(s*.032,.730,-.572),(.022,.017,.026),(0,0,s*.15),.010,1,1);o.ell('head',(s*.031,.729,-.556),(.0115,.0115,.0115),(0,0,0),.001,5,2);o.ell('head',(s*.006,.700,-.603),(.004,.005,.009),(0,0,0),.003,1,1);o.ell('head',(s*.074,.71,-.47),(.008,.026,.016),(.2,0,0),.008)
    # the mouth goes from ear to ear and hangs
    o.ell('head',(0,.655,-.555),(.058,.030,.085),(.2,0,0),.010,2,1)
    o.path('jaw',[(-.062,.665,-.475),(-.055,.612,-.525),(-.028,.590,-.575),(0,.586,-.588),(.028,.590,-.575),(.055,.612,-.525),(.062,.665,-.475)],[.014,.015,.013,.014,.013,.015,.014],.014);o.path('jaw',[(0,.600,-.50),(0,.612,-.56),(.01,.60,-.60),(.014,.56,-.612)],[.022,.018,.013,.006],.010,2,2,.55,(0,1,0))
    for s in(-1,1):o.path(['head','jaw'],[(s*.058,.69,-.525),(s*.054,.63,-.532)],[.006,.006],.008,2,2);o.path(['head','jaw'],[(s*.05,.685,-.545),(s*.046,.625,-.555)],[.004,.0035],.006,2,2)
    aa=np.linspace(-1.35,1.35,15);teeth(o,'head',[(.053*s_(a),.682,-.515-.068*c_(a)) for a in aa],(0,-1,-.15),.026,.0055,4,.35);teeth(o,'jaw',[(.050*s_(a),.612,-.505-.072*c_(a)) for a in aa],(0,1,-.15),.024,.0052,4,.35)
    # wet hair: thin strands that start all over the crown, matted at the ends
    for i in range(58):
        a=-2.35+4.7*((i*.618)%1);f=o.r.uniform(.12,1)**.6;x,z=s_(a),c_(a);top=lambda g:A(.066*x*g,.735+.083*np.sqrt(max(0,1-.80*g*g)),-.485+.080*z*g);p0=top(f*.75);p1=top(min(1,f*.75+.3))+A(.004*x,.003,.004*z);l=o.r.uniform(.10,.27)*(.45 if abs(a)>2.05 else 1);w=o.r.uniform(.003,.0075);n1=o.r.normal(0,.008);n2=o.r.normal(0,.014)
        z=-z if 0 else z;pts=[p0,p1,p1+A(.016*x+n1*.4,-.05,.014*z),p1+A(.012*x+n1,-.06-l*.5,.012*z+n2*.4),p1+A(.010*x+n1*1.6,-.06-l,.012*z+n2)]
        tn=A(z,0,-x);o.sheet([[q-tn*w*k,q+A(x,.6,z)*.0018,q+tn*w*k] for q,k in zip(pts,(.7,1.2,1.1,.8,.12))],[[('head',1)]]*5,6)
    for S,s in SS:
        u,f,h=arm_(o,S,s,'chest',(s*.19,.545,-.15),(s*.40,.62,.02) if 0 else (s*.42,.56,-.02),(s*.40,.10,-.26),.027);wr=o.pos[h]
        for i in range(4):x=(i-1.5)*.023;a=wr+A(x,-.03,-.075+abs(i-1.4)*.008);n=o.bone(f'f{i}{S}',h,a);o.cone(h,wr+A(x*.5,-.015,-.01),a,.014,.012,.012,1);finger(o,h,[f'f{i}{S}'],[a,a+A(x*.35,.012,-.055),a+A(x*.5,-.022,-.105),a+A(x*.55,-.055,-.135)],.0115,.007,1,.045,3,None,(0,-.6,.1))
        n=o.bone('thumb'+S,h,wr+A(-s*.03,-.015,-.02));finger(o,h,['thumb'+S],[n,n+A(-s*.035,-.01,-.03),n+A(-s*.05,-.04,-.06)],.0125,.008,1,.035,3,None,(0,-.6,0))
    o.ground=[(f'f{i}{S}',o.pos[f'f{i}{S}']+A(0,-.07,-.14)) for i in(0,3) for S,_ in SS]+[('hand'+S,o.pos['hand'+S]+A(0,-.05,0)) for S,_ in SS]
    o.cap('chest',(0,.48,-.2),(0,.44,.0),.145,1);o.cap('spine1',(0,.42,.04),(0,.34,.28),.10,1);o.cap('neck',(0,.56,-.28),(0,.64,-.42),.055,1.5);o.cap('head',(0,.74,-.48),(0,.66,-.54),.085,2.6)
    for S,_ in SS:o.cap('upperArm'+S,o.pos['upperArm'+S],o.pos['forearm'+S],.045,.6);o.cap('forearm'+S,o.pos['forearm'+S],o.pos['hand'+S],.04,.5)
    def trail(q,t,a=.1,p=1):
        for i in range(5):q[f'tail{i}']=(.03,a*s_(TAU*(t*p)-i*.9),0)
        for S,s in SS:q['gut'+S]=(0,a*1.2*s_(TAU*t*p-1+s),0);q['gut'+S+'2']=(0,a*1.6*s_(TAU*t*p-2+s),0)
        return q
    def idle(t):
        w=s_(TAU*t);q=trail({'root.p':(0,0,0),'root':(.05,0,0),'spine1':(.10+.02*w,0,0),'chest':(.18+.03*w,.06*w,0),'neck':(.15,.1*w,0),'head':(-.42+.05*w,.25*s_(TAU*t+1),.35+.1*s_(2*TAU*t)),'jaw':(-.10-.07*max(0,s_(3*TAU*t)),0,0)},t,.03)
        for S,s in SS:q['upperArm'+S]=(.05,0,s*.05*w);q['forearm'+S]=(0,0,0)
        return q
    def pull(amp,bob,hd):
        def f(t):
            q=trail({'root.p':(0,0,0),'root':(.05,.10*s_(TAU*t),0),'spine1':(.1,.13*s_(TAU*t),0),'chest':(.12+bob*abs(s_(TAU*t)),.22*s_(TAU*t),.16*s_(TAU*t)),'neck':(.18,-.2*s_(TAU*t),0),'head':(.05+hd,-.15*s_(TAU*t),.2*s_(TAU*t*2)),'jaw':(-.15-hd-.1*s_(2*TAU*t),0,0)},t,.22)
            for S,s,p in(('R',1,0),('L',-1,.5)):a=TAU*(t+p);w=s_(a);l=max(0,c_(a));q['upperArm'+S]=(.1+amp*.55*w,s*(amp*.55*w),s*.55*l*amp);q['forearm'+S]=(amp*.55*w+.2*l,0,-s*.1*l);q['hand'+S]=(-amp*.7*w-.7*l,0,0);[q.__setitem__(f'f{i}{S}',(.3*l-.25*max(0,-w),0,0)) for i in range(4)]
            return q
        return f
    def attack(t):
        c=ease(t,0,.35)*(1-ease(t,.36,.48));h=ease(t,.36,.5)*(1-ease(t,.65,1));q=idle(0);q['root']=(.55*c+.5*h,0,0);q['spine1']=(.2*c+.15*h+.1,0,0);q['chest']=(.35*c+.1*h+.1,0,0);q['neck']=(.2*c-.1*h,0,0);q['head']=(-.1+.3*c,0,.35*(1-c-h));q['jaw']=(-.1-.75*c-.55*h,0,0);q['root.p']=(0,.1*c+.18*h,.1*c-.55*h)
        for S,s in SS:q['upperArm'+S]=(.05+.5*c+1.3*h,s*.35*h,s*.35*c);q['forearm'+S]=(.6*c+.3*h,0,0);q['hand'+S]=(-.2*c+.5*h,0,0)
        return q
    def hurt(t):k=s_(pi*t);q=idle(0);q['chest']=(.18-.35*k,.35*k,.25*k);q['neck']=(.3*k,-.4*k,0);q['head']=(.3*k,-.3*k,.7*k);q['jaw']=(-.7*k-.1,0,0);return q
    def die(t):
        a=ease(t,0,.5);q=idle(0);q['chest']=(.18-.35*a,.2*a,.45*a);q['spine1']=(.1-.2*a,0,.1*a);q['neck']=(-.35*a,.3*a,.2*a);q['head']=(-.3*a,.3*a,.6*a);q['jaw']=(-.1-.6*a,0,0);q['root.p']=(0,-.13*a,0)
        for S,s in SS:q['upperArm'+S]=(.05*a,s*.35*a,s*.42*a);q['forearm'+S]=(.25*a,0,s*.75*a);q['hand'+S]=(-.2*a,0,-s*.3*a)
        return q
    o.clip('idle',4,idle);o.clip('walk',1.3,pull(.75,.08,0),stride=.85);o.clip('run',.42,pull(1.15,.2,.25),stride=2.6);o.clip('attack',.9,attack,0,22,hitTime=.44,ground=0);o.clip('hurt',.4,hurt,0,20);o.clip('die',1.4,die,0,18,ground=0)
    eyes(o,(.031,.729,-.556),.0135,(.12,.0,-1),slit=1,pup=.30,iris=(.52,.52,.46),white=(.66,.57,.48),pglow=.0)
    o.focus=[((0,.69,-.525),.16,1.6)]
    o.meta=dict(eye=.72,speed=.8,runSpeed=6.6,glow=[.8,.85,.7],frame=dict(c=[0,.38,.05],d=2.6,hd=.62,hy=.03));return o,dict(tris=9000,vox=.0046,wd=.04)
def fist(o,h,S,s,wr,r,d,m=1,claw=.06):
    # a broad hand hanging down, palm backwards; d is how far the fingers reach
    o.ell(h,wr+A(0,-r*1.6,-r*.3),(r*1.6,r*1.7,r*.85),(0,0,0),r*.8,m)
    for i in range(4):
        x=(i-1.5)*r*.82;a=wr+A(x,-r*2.9+abs(i-1.4)*r*.2,-r*.4);o.bone(f'f{i}{S}',h,a);o.cone(h,wr+A(x*.6,-r*.8,-r*.7),a,r*.36,r*.46,r*.5,m);finger(o,h,[f'f{i}{S}'],[a,a+A(x*.10,-d*.5,-r*.25),a+A(x*.12,-d*.95,r*.1)],r*.44,r*.25,m,claw,3,None,(0,0,.7))
    a=wr+A(-s*r*1.2,-r*1.0,-r*.4);o.bone('thumb'+S,h,a);finger(o,h,['thumb'+S],[a,a+A(-s*r*.7,-d*.35,-r*.4),a+A(-s*r*.7,-d*.75,-r*.4)],r*.46,r*.3,m,claw*.8,3,None,(s*.3,0,0))
def brute():
    o=Body('brute',2.5,[flesh((.27,.175,.15),(.13,.065,.062),1.5,wet=.3,vein=(.10,.035,.07),edge=(.36,.27,.22),d=dict(fold=(.0065,11),lump=(.014,6),crack=(.0011,34,5))),flesh((.12,.06,.05),(.05,.028,.028),1.2),MEAT(1.3),BONE(1.2),Mat((.38,.29,.15),(.20,.11,.045),.24,D(lump=(.003,30)),wet=.4),Mat((1,.55,.12),(1,.35,.05),.1,D(),glow=.8)],31)
    B=o.bone;B('root',None,(0,.98,.12));B('spine1','root',(0,1.25,.16));B('chest','spine1',(0,1.68,.08));B('neck','chest',(0,2.02,-.22));B('head','neck',(0,2.05,-.36));B('jaw','head',(0,1.99,-.38));B('maw','spine1',(0,1.16,-.14));B('tongue','maw',(0,1.13,-.30));B('tongue2','tongue',(.02,1.0,-.52))
    o.path(['root','spine1','chest'],[(0,.98,.06),(0,1.25,.04),(0,1.68,.04)],[.27,.36,.36],.12);o.ell('spine1',(0,1.22,-.10),(.40,.34,.33),(0,0,0),.12);o.ell('chest',(0,1.86,.12),(.50,.28,.33),(-.35,0,0),.12);o.ell('chest',(0,2.0,.26),(.33,.24,.22),(-.3,0,0),.10)
    for s in(-1,1):o.ell('chest',(s*.20,1.80,-.17),(.26,.17,.13),(-.35,0,s*.35),.12);o.path('chest',[(s*.30,1.95,-.20),(s*.10,1.60,-.33)],[.02,.02],.04);o.ell('chest',(s*.36,1.72,.24),(.17,.28,.14),(0,0,s*.2),.08);o.ell('root',(s*.17,.92,.20),(.17,.19,.17),(0,0,0),.08)
    # growths on the back, one shoulder heavier than the other
    for i in range(16):a=o.r.uniform(-1.2,1.2);y=o.r.uniform(1.45,2.12);o.ell('chest',(.36*s_(a),y,.10+.32*c_(a)),[o.r.uniform(.035,.085)]*3,(0,0,0),.03)
    for i in range(9):t=i/8;q=lerp((0,1.25,.42),(0,2.13,.32),t)+A(0,0,.07*s_(pi*t));o.ell('spine1' if t<.35 else 'chest',q,(.03,.05,.045),(.4,0,0),.04);l=.10+.12*s_(pi*t);o.spike('spine1' if t<.35 else 'chest',q,q+A(o.r.normal(0,.02),l*.6,l),.024,m=3,n=5)
    # the belly opens: rim, throat, two rows of tusks, a long tongue
    o.ell('spine1',(0,1.13,-.33),(.27,.155,.30),(.05,0,0),.05,2,1);o.ell('spine1',(0,1.13,-.12),(.17,.10,.20),(0,0,0),.05,5,1) if 0 else None
    aa=np.linspace(-1.45,1.45,13)
    o.path('spine1',[(.29*s_(a),1.29-.09*s_(a)**2,-.15-.29*c_(a)) for a in aa],[.034]*13,.035,2);o.path('maw',[(.285*s_(a),.975+.10*s_(a)**2,-.17-.29*c_(a)) for a in aa],[.045]*13,.04,2);o.path('maw',[(.24*s_(a),.90+.1*s_(a)**2,-.13-.27*c_(a)) for a in aa],[.07]*13,.07)
    aa=np.linspace(-1.35,1.35,13);teeth(o,'spine1',[(.275*s_(a),1.275-.08*s_(a)**2,-.17-.27*c_(a)) for a in aa],(0,-1,-.22),.12,.02,4,.35,(0,0,-.1),6);teeth(o,'maw',[(.27*s_(a),.985+.09*s_(a)**2,-.18-.265*c_(a)) for a in aa+.06],(0,1,-.25),.13,.021,4,.35,(0,0,-.1),6)
    aa=np.linspace(-1.1,1.1,9);teeth(o,'spine1',[(.20*s_(a),1.255,-.13-.21*c_(a)) for a in aa],(0,-1,0),.07,.013,4,.4);teeth(o,'maw',[(.19*s_(a),1.0,-.12-.20*c_(a)) for a in aa],(0,1,0),.07,.013,4,.4)
    o.path(['maw','tongue','tongue','tongue2','tongue2'],[(0,1.06,-.05),(0,1.10,-.30),(.01,1.03,-.47),(.03,.90,-.55),(.05,.74,-.53)],[.075,.07,.058,.042,.014],.02,2,2,.55,(0,.8,-.6))
    # small head pushed down between the shoulders
    o.path(['chest','neck','head'],[(0,1.93,-.05),(0,2.02,-.20),(0,2.06,-.320)],[.22,.17,.10],.07);o.ell('head',(0,2.09,-.380),(.092,.10,.115),(.2,0,0),.03);o.path('head',[(-.075,2.115,-.455),(0,2.12,-.485),(.075,2.115,-.455)],[.026,.024,.026],.025)
    for s in(-1,1):o.ell('head',(s*.042,2.085,-.485),(.026,.018,.026),(0,0,-s*.25),.012,1,1);o.ell('head',(s*.040,2.084,-.472),(.011,.011,.011),(0,0,0),.001,5,2);o.path('head',[(s*.09,2.06,-.440),(s*.095,2.03,-.360)],[.025,.022],.03)
    o.ell('head',(0,2.055,-.505),(.022,.02,.02),(0,0,0),.012,2,1);o.ell('head',(0,1.995,-.445),(.06,.02,.08),(0,0,0),.01,2,1);o.path('jaw',[(-.085,2.01,-.370),(-.07,1.965,-.450),(0,1.955,-.495),(.07,1.965,-.450),(.085,2.01,-.370)],[.03,.032,.03,.032,.03],.03);aa=np.linspace(-1.1,1.1,8);teeth(o,'jaw',[(.062*s_(a),1.975,-.41-.075*c_(a)) for a in aa],(0,1,-.2),.045,.009,4,.4);teeth(o,'head',[(.058*s_(a),2.02,-.415-.075*c_(a)) for a in aa],(0,-1,-.1),.03,.007,4,.4)
    o.ell('chest',(0,2.10,-.12),(.24,.12,.16),(-.5,0,0),.08);o.path('chest',[(-.20,2.02,-.22),(-.12,2.13,-.27),(0,2.165,-.29),(.12,2.13,-.27),(.20,2.02,-.22)],[.05,.045,.04,.045,.05],.05)
    for S,s in SS:
        k=1.16 if s>0 else 1;r=.115*k;u,f,h=arm_(o,S,s,'chest',(s*.50,1.86,.0),(s*.70,1.30,.02),(s*.66,.72,-.18),r);el,wr=o.pos[f],o.pos[h];o.ell(u,o.pos[u]+A(s*.03,.05,0),(.20*k,.20*k,.20*k),(0,0,0),.08);o.ell(f,lerp(el,wr,.4),(.15*k,.26,.15*k),(.25,0,0),.08);fist(o,h,S,s,wr,.085*k,.20,1,.10)
        for i in range(3):o.spike(f,lerp(el,wr,.05+.2*i)+A(s*.09,0,.08),lerp(el,wr,.0+.2*i)+A(s*.17,.05,.22),.028,m=3)
        hp=B('thigh'+S,'root',(s*.20,.93,.08));kn=B('shin'+S,'thigh'+S,(s*.27,.52,-.06));an=B('foot'+S,'shin'+S,(s*.27,.12,.10));B('toe'+S,'foot'+S,(s*.28,.05,-.08));o.cone('thigh'+S,hp,kn,.17,.11,.08);muscles(o,'thigh'+S,hp,kn,[(.4,(s*.03,0,-.05),.12,.45,.10)]);o.cone('shin'+S,kn,an,.105,.075,.06);muscles(o,'shin'+S,kn,an,[(.3,(0,0,.05),.09,.4,.08)]);o.ell('shin'+S,kn+A(0,0,-.03),(.085,.09,.07),(0,0,0),.03);o.ell('foot'+S,an+A(0,-.04,-.02),(.10,.075,.14),(0,0,0),.05,1)
        for i in range(3):x=(i-1)*.075;finger(o,'foot'+S,['toe'+S],[(s*.27+x*.8,.06,-.08),(s*.27+x*1.2,.06,-.17),(s*.27+x*1.3,.035,-.23)],.045,.03,1,.07,3,None,(0,-.3,0))
    o.ground=[('foot'+S,(s*.27,0,.18)) for S,s in SS]+[('toe'+S,(s*.27,0,-.26)) for S,s in SS]+[('head',(0,2.05,-.54)),('chest',(0,1.8,-.40)),('spine1',(0,1.15,-.45)),('chest',(.3,1.9,.42)),('chest',(-.3,1.9,.42)),('root',(0,.95,.38))]
    o.cap('spine1',(-.18,1.2,.0),(.18,1.2,.0),.36,1);o.cap('chest',(-.28,1.84,.08),(.28,1.84,.08),.30,.9);o.cap('maw',(0,1.12,-.25),(0,1.12,-.42),.20,2.2,'mouth');o.cap('head',(0,2.05,-.32),(0,2.05,-.46),.13,2.4)
    for S,_ in SS:o.cap('upperArm'+S,o.pos['upperArm'+S],o.pos['forearm'+S],.17,.5);o.cap('forearm'+S,o.pos['forearm'+S],o.pos['hand'+S]+A(0,-.2,0),.16,.4);o.cap('thigh'+S,o.pos['thigh'+S],o.pos['shin'+S],.17,.6);o.cap('shin'+S,o.pos['shin'+S],o.pos['foot'+S],.11,.5)
    def hands(q,k):
        for S,s in SS:
            for i in range(4):q[f'f{i}{S}']=(-k,0,0) if 0 else (k,0,0)
            q['thumb'+S]=(k*.5,0,-s*k*.3)
        return q
    def tng(q,t,k=1):q['tongue']=(.10*s_(TAU*t),.2*s_(TAU*t+.5)*k,0);q['tongue2']=(.2*s_(TAU*t+1),.35*s_(TAU*t-.6)*k,0);return q
    def idle(t):
        w=s_(TAU*t);q={'root.p':(.02*w,-.02,0),'root':(-.05,0,.02*w),'spine1':(-.06+.03*w,0,0),'chest':(-.08+.03*s_(TAU*t+.6),.04*w,0),'neck':(.05,.1*w,0),'head':(.05,.15*s_(TAU*t+1),.05*w),'jaw':(-.12-.08*w,0,0),'maw':(-.10-.12*(.5+.5*w),0,0)}
        for S,s in SS:q['upperArm'+S]=(.10+.04*w,0,s*.03);q['forearm'+S]=(.25,0,0);q['thigh'+S]=(.12,0,s*.05);q['shin'+S]=(-.2,0,0);q['foot'+S]=(.10,0,0)
        return hands(tng(q,t),.5)
    def gait(st,ln,arm,mw):
        def f(t):
            q=idle(t);q['root']=(-.05-ln*.5,.14*s_(TAU*t),.07*c_(TAU*t));q['root.p']=(.05*c_(TAU*t),0,0);q['spine1']=(-ln*.4,-.08*s_(TAU*t),0);q['chest']=(-ln*.3,-.16*s_(TAU*t),-.05*c_(TAU*t));q['neck']=(ln*.6,0,0);q['head']=(ln*.4,0,0);q['maw']=(-mw-.1*s_(2*TAU*t),0,0);q['jaw']=(-.3,0,0)
            for S,s,p in(('R',1,0),('L',-1,.5)):a=TAU*(t+p);w=s_(a);l=max(0,c_(a));q['thigh'+S]=(.10+st*w+.3*l*st,0,s*.05);q['shin'+S]=(-.2-1.3*st*l,0,0);q['foot'+S]=(.1+.4*st*l,0,0);q['toe'+S]=(.5*st*max(0,-w),0,0);q['upperArm'+S]=(.1+ln*.8-arm*w,0,s*.10);q['forearm'+S]=(.35+arm*.6*max(0,-w),0,0)
            return hands(tng(q,t),.9)
        return f
    def attack(t):
        c=ease(t,0,.4)*(1-ease(t,.42,.55));h=ease(t,.42,.56)*(1-ease(t,.68,1));q=idle(0);q['spine1']=(.22*c-.35*h,0,0);q['chest']=(.25*c-.30*h,0,0);q['maw']=(-.1-.55*c-.25*h,0,0);q['tongue']=(.5*c+.9*h,0,0);q['tongue2']=(.4*c+1.0*h,0,0);q['head']=(.2*c+.2*h,0,0);q['jaw']=(-.12-.5*c-.3*h,0,0);q['root.p']=(0,0,.1*c-.35*h)
        for S,s in SS:q['upperArm'+S]=(.1+2.3*c+1.2*h,0,s*(.35*c-.05*h));q['forearm'+S]=(.25+.5*c+.2*h,0,0)
        q['thighR']=(.12+.35*h,0,.05);q['shinR']=(-.2-.3*h,0,0);q['thighL']=(.12-.25*h,0,-.05);return hands(q,.2+.7*h)
    def hurt(t):k=s_(pi*t);q=idle(0);q['chest']=(.2*k-.08,.25*k,0);q['spine1']=(.15*k,.12*k,0);q['maw']=(-.1-.45*k,0,0);q['head']=(.4*k,.3*k,0);q['jaw']=(-.6*k,0,0);q['upperArmR']=(-.3*k,0,.3*k);return hands(q,.7)
    def die(t):
        a=ease(t,0,.4);b=ease(t,.4,.78)**1.5;q=idle(0);q['root']=(-.15*a-1.25*b,.08*b,.06*b);q['spine1']=(-.25*a+.18*b,0,0);q['chest']=(-.2*a+.15*b,0,0);q['maw']=(-.1-.6*a+.45*b,0,0);q['jaw']=(-.7*a,0,0);q['head']=(.3*b,.4*b,0)
        for S,s in SS:q['thigh'+S]=(.12+1.0*a-.95*b,0,s*.1);q['shin'+S]=(-.2-1.8*a+1.6*b,0,0);q['foot'+S]=(.1-.8*a,0,0);q['upperArm'+S]=(.1+.4*a+1.1*b,0,s*(.1*a+.45*b));q['forearm'+S]=(.25+.5*a,0,0)
        return hands(q,.5)
    o.clip('idle',4,idle);o.clip('walk',1.5,gait(.36,.3,.3,.15),stride=1.3);o.clip('run',.66,gait(.62,.62,.6,.55),stride=2.6);o.clip('attack',1.4,attack,0,18,hitTime=.76);o.clip('hurt',.45,hurt,0,20);o.clip('die',2.4,die,0,16)
    o.focus=[((0,2.10,-.42),.20,1.7),((0,1.18,-.22),.36,1.15)]
    o.meta=dict(eye=2.05,speed=1.2,runSpeed=6.2,glow=[1,.45,.1],frame=dict(hc=[0,1.35,-.2],hd=2.0,d=4.8));return o,dict(tris=9000,vox=.0092,wd=.11)

def warden():
    fur=Mat((.030,.024,.018),(.060,.045,.030),.75,D(fibre=(.022,22),fold=(0,1)),cav=(.006,.005,.004),edge=(.10,.08,.055))
    o=Body('warden',3.5,[flesh((.12,.085,.06),(.05,.04,.032),1.7,rough=.7,wet=.15,edge=(.24,.19,.13),d=dict(fibre=(.016,20),fold=(.005,20),crack=(.0035,16,6))),fur,MEAT(1.5),Mat((.52,.46,.34),(.31,.24,.14),.5,D(lump=(.006,9),pore=(.002,70),crack=(.004,9,12)),cav=(.045,.03,.015),edge=(.62,.57,.46)),Mat((.23,.17,.10),(.10,.07,.04),.5,D(fibre=(.006,40),lump=(.006,20)),edge=(.45,.38,.26)),Mat((.4,.9,1),(.2,.7,1),.1,D(),glow=1),Mat((.095,.075,.052),(.045,.036,.026),.85,D(fibre=(.01,60)))],41)
    B=o.bone;B('root',None,(0,1.78,.05));B('spine1','root',(0,2.06,.08));B('chest','spine1',(0,2.45,.04));B('neck','chest',(0,2.82,-.12));B('head','neck',(0,3.0,-.26));B('jaw','head',(0,2.955,-.30))
    o.path(['root','spine1','chest'],[(0,1.80,.05),(0,2.08,.07),(0,2.50,.04)],[.15,.125,.21],.10);o.ell('chest',(0,2.52,.05),(.29,.27,.20),(-.2,0,0),.08);o.ell('spine1',(0,2.12,-.08),(.11,.12,.08),(0,0,0),.08,0,1)
    for i in range(8):
        y=2.62-i*.066;w=.20+.05*s_(pi*i/7)
        for s in(-1,1):
            br=(i,s) in((3,1),(5,-1));P=[(s*(.02+w*s_(a)),y-.05*a/pi*2+.02,.05+.19*c_(a)) for a in np.linspace(.3,2.75 if i<6 else 1.9,8)];P=P[:5] if br else P;o.path('chest' if i<5 else 'spine1',P,[.018]*len(P),.014)
    o.ell('chest',(.09,2.42,-.14),(.07,.11,.09),(0,0,.2),.02,2,1);o.ell('chest',(.07,2.42,-.05),(.055,.065,.055),(0,0,.3),.01,5,2) # something shines behind the ribs
    for y,x in((2.49,.02),(2.42,.03),(2.35,.02)):o.path('chest',[(-.02+x,y+.01,-.165),(.08+x,y,-.18),(.17,y-.01,-.12)],[.013,.014,.013],.008,0,2)
    # fur cape over the shoulders, moss and roots down the back
    o.ell('chest',(0,2.70,.10),(.36,.17,.24),(-.25,0,0),.08,1)
    for s in(-1,1):o.ell('chest',(s*.30,2.66,.06),(.16,.15,.17),(0,0,s*.4),.08,1)
    for i in range(26):
        a=-2.5+5*i/25;x,z=s_(a),c_(a);p0=A(.36*x,2.66-.05*abs(x)+.04*max(0,z),.10+.26*z);l=o.r.uniform(.35,.75)*(1.35 if z>.2 else .75);t_=A(z,0,-x);out=A(x*.10,0,z*.12);pts=[p0,p0+A(0,-l*.33,0)+out,p0+A(0,-l*.68,0)+out*1.2,p0+A(o.r.normal(0,.03),-l,0)+out];b='chest' if l<.55 else 'spine1';o.sheet([[q-t_*w,q+out*.25,q+t_*w] for q,w in zip(pts,(.055,.07,.05,.012))],[[('chest',1)],[('chest',.8),('spine1',.2)],[('chest',.4),('spine1',.6)],[('spine1',1)]],6)
    for i in range(9):s=1 if i%2 else -1;a=A(s*o.r.uniform(.05,.25),2.6-.05*i,.24);o.path(['chest','spine1','spine1','root'],[a,a+A(-s*.08,-.18,.035),a+A(s*.02,-.36,-.02),a+A(-s*.04,-.58,-.05)],[.016,.02,.015,.006],.02,4)
    # hips and a ragged loincloth of hide
    o.ell('root',(0,1.80,.04),(.20,.13,.14),(0,0,0),.06)
    for i in range(16):a=TAU*i/16;x,z=s_(a),c_(a);p0=A(.20*x,1.84,.045+.15*z);l=o.r.uniform(.3,.62);t_=A(z,0,-x);o.sheet([[q-t_*w,q+t_*w] for q,w in((p0,.05),(p0+A(.05*x,-l*.5,.06*z),.055),(p0+A(.06*x,-l,.08*z),.012))],[[('root',1)]]*2+[[('root',.6),('thighR' if x>0 else 'thighL',.4)]],6) if 0 else None
    # neck and stag skull
    o.path(['chest','neck','head'],[(0,2.68,-.04),(0,2.84,-.13),(0,3.0,-.25)],[.13,.085,.07],.06);o.ell('neck',(0,2.80,-.02),(.15,.16,.13),(0,0,0),.06,1)
    H=lambda x,y,z:A(x,3.02+y,-.30+z)
    o.ell('head',H(0,.045,-.02),(.088,.085,.125),(.25,0,0),.03,3);o.path('head',[H(0,.055,-.10),H(0,.01,-.26),H(0,-.035,-.42)],[.066,.046,.033],.03,3);o.path('head',[H(-.018,-.045,-.41),H(0,-.05,-.47),H(.018,-.045,-.41)],[.022,.018,.022],.015,3)
    for s in(-1,1):
        o.path('head',[H(s*.045,.095,-.12),H(s*.088,.07,-.085),H(s*.092,.02,-.045),H(s*.075,-.01,.01)],[.020,.024,.022,.018],.018,3);o.path('head',[H(s*.085,.01,-.07),H(s*.055,-.02,-.19),H(s*.03,-.05,-.34)],[.02,.018,.014],.018,3)
        o.ell('head',H(s*.066,.045,-.125),(.034,.030,.042),(0,s*.45,0),.008,6,1);o.ell('head',H(s*.050,.042,-.115),(.010,.010,.010),(0,0,0),.001,5,2);o.ell('head',H(s*.014,-.012,-.425),(.011,.014,.055),(.25,0,0),.006,6,1);o.ell('head',H(s*.055,-.01,-.20),(.012,.02,.05),(.3,0,0),.01,6,1)
        z=np.linspace(-.13,-.34,9);teeth(o,'head',[H(s*(.048-.022*i/8),-.045-.012*i/8,q) for i,q in enumerate(z)],(0,-1,0),.030,.010,4,.2)
        o.path('jaw',[H(s*.07,-.05,-.0),H(s*.056,-.11,-.09),H(s*.034,-.105,-.24),H(s*.012,-.10,-.40)],[.022,.022,.016,.013],.014,3);z=np.linspace(-.12,-.38,9);teeth(o,'jaw',[H(s*(.046-.030*i/8),-.09,q) for i,q in enumerate(z)],(0,1,0),.034,.010,4,.3)
        # antlers: uneven, one broken
        k=1 if s>0 else .92;b0=H(s*.045,.115,-.02);P=[b0,H(s*.13,.24,.06),H(s*.30*k,.40,.11),H(s*.43*k,.62,.06),H(s*.40*k,.86*k,-.06)];
        if s<0:P=P[:4]+[H(-.41,.70,.02)]
        o.path('head',P,[.032,.028,.025,.02,.007 if s>0 else .014],.012,4)
        for i,(t0,e) in enumerate(((0,(s*.10,.22,-.22)),(1,(s*.20,.42,-.12)),(1.6,(s*.42,.44,-.10)),(2.2,(s*.54,.62,.20)),(2.7,(s*.55,.80,.02)),(3.3,(s*.30,.88,.02)))):
            if s<0 and i==5:continue
            j=int(t0);a=lerp(P[j],P[j+1],t0-j);e=H(*e);m_=lerp(a,e,.5)+A(s*.02,-.025,0);o.path('head',[a,m_,e],[.02,.015,.005],.012,4)
        for q in(P[1],P[2]):o.sheet([[q+A(-.012,0,0),q+A(.012,0,0)],[q+A(-.014,-.10,.01),q+A(.012,-.10,0)],[q+A(0,-.22,0),q+A(.004,-.22,0)]],[[('head',1)]]*3,6)
    for S,s in SS:
        u,f,h=arm_(o,S,s,'chest',(s*.37,2.62,.03),(s*.47,1.98,.07),(s*.47,1.34,-.06),.062);fist(o,h,S,s,o.pos[h],.048,.19,0,.12)
        o.path([u,f],[lerp(o.pos[u],o.pos[f],.3)+A(s*.05,0,.02),lerp(o.pos[u],o.pos[f],.8)+A(s*.04,0,-.03)],[.014,.016],.02,4)
        for i in range(5):t=i/5;q=lerp(o.pos[f],o.pos[h],t)+A(0,0,.05);w=.035;l=o.r.uniform(.15,.3);o.sheet([[q-A(w,0,0),q+A(w,0,0)],[q+A(-w,-l*.5,.05),q+A(w,-l*.5,.05)],[q+A(-.005,-l,.03),q+A(.005,-l,.03)]],[[(f,1)]]*3,6)
        hp=B('thigh'+S,'root',(s*.15,1.72,.04));kn=B('shin'+S,'thigh'+S,(s*.18,1.10,-.09));hk=B('hock'+S,'shin'+S,(s*.18,.56,.20));an=B('foot'+S,'hock'+S,(s*.18,.12,.08))
        o.cone('thigh'+S,hp,kn,.115,.06,.06);muscles(o,'thigh'+S,hp,kn,[(.35,(s*.015,0,-.03),.085,.4,.09),(.35,(0,0,.06),.08,.38,.08)]);o.cone('shin'+S,kn,hk,.058,.036,.04);muscles(o,'shin'+S,kn,hk,[(.28,(0,0,.035),.055,.32,.06)]);o.cone('hock'+S,hk,an,.038,.034,.03);o.ell('hock'+S,hk+A(0,.02,.02),(.036,.055,.045),(0,0,0),.025);o.ell('foot'+S,an,(.046,.05,.05),(0,0,0),.03)
        for q in(-1,1):o.cone('foot'+S,an+A(q*.022,-.01,-.01),an+A(q*.034,-.095,-.075),.034,.042,.008,4)
        for i in range(8):a=TAU*i/8;x,z=s_(a),c_(a);q=lerp(kn,hk,.1+.08*(i%3))+A(.055*x,0,.055*z);t_=A(z,0,-x);o.sheet([[q-t_*.03,q+t_*.03],[q+A(.03*x,-.13,.03*z)-t_*.03,q+A(.03*x,-.13,.03*z)+t_*.03],[q+A(.02*x,-.28,.03*z)-t_*.004,q+A(.02*x,-.28,.03*z)+t_*.004]],[[('shin'+S,1)]]*3,6)
        for i in range(8):a=TAU*i/8;x,z=s_(a),c_(a);q=A(s*.10+.13*x,1.86,.04+.15*z);l=o.r.uniform(.35,.7);t_=A(z,0,-x);o.sheet([[q-t_*.055,q+t_*.055],[q+A(.05*x,-l*.5,.06*z)-t_*.055,q+A(.05*x,-l*.5,.06*z)+t_*.055],[q+A(.05*x,-l,.07*z)-t_*.01,q+A(.05*x,-l,.07*z)+t_*.01]],[[('root',1)],[('root',.6),('thigh'+S,.4)],[('root',.4),('thigh'+S,.6)]],6)
    o.ground=[('foot'+S,(s*.18,0,.0)) for S,s in SS]+[('foot'+S,(s*.18,.07,.13)) for S,s in SS]+[('shinR',(.18,1.05,-.15)),('shinL',(-.18,1.05,-.15)),('chest',(0,2.5,-.22)),('chest',(0,2.6,.33)),('head',(0,2.92,-.75)),('root',(0,1.8,.2))]
    o.cap('chest',(0,2.35,.03),(0,2.68,.05),.27,1);o.cap('spine1',(0,2.0,.06),(0,2.3,.06),.16,1);o.cap('root',(0,1.8,.04),(0,1.95,.05),.18,1);o.cap('head',(0,3.05,-.28),(0,3.0,-.70),.10,2.2)
    for S,_ in SS:o.cap('upperArm'+S,o.pos['upperArm'+S],o.pos['forearm'+S],.085,.5);o.cap('forearm'+S,o.pos['forearm'+S],o.pos['hand'+S]+A(0,-.2,0),.075,.4);o.cap('thigh'+S,o.pos['thigh'+S],o.pos['shin'+S],.12,.6);o.cap('shin'+S,o.pos['shin'+S],o.pos['hock'+S],.07,.5);o.cap('hock'+S,o.pos['hock'+S],o.pos['foot'+S],.06,.5)
    def grip(q,k):
        for S,s in SS:
            for i in range(4):q[f'f{i}{S}']=(k,0,0)
            q['thumb'+S]=(k*.4,0,-s*k*.3)
        return q
    def idle(t):
        w=s_(TAU*t);q={'root.p':(.015*w,-.03,0),'spine1':(-.08+.015*w,0,0),'chest':(-.10+.02*s_(TAU*t+.5),.03*w,0),'neck':(-.12,.05*w,0),'head':(.22+.03*w,.10*s_(TAU*t+1),.03*w),'jaw':(-.05-.05*max(0,w),0,0)}
        for S,s in SS:q['upperArm'+S]=(.05+.03*w,0,s*.06);q['forearm'+S]=(.2,0,0);q['thigh'+S]=(.05,0,s*.02);q['shin'+S]=(-.08,0,0);q['hock'+S]=(.05,0,0)
        return grip(q,.35)
    def gait(st,ln,arm):
        def f(t):
            q=idle(t);q['root']=(-ln*.4,.10*s_(TAU*t),.04*c_(TAU*t));q['chest']=(-.1-ln*.3,-.16*s_(TAU*t),0);q['spine1']=(-ln*.3,-.05*s_(TAU*t),0);q['head']=(.22+ln*.8,-.04*s_(TAU*t),.05*c_(TAU*t))
            for S,s,p in(('R',1,0),('L',-1,.5)):a=TAU*(t+p);w=s_(a);l=max(0,c_(a));q['thigh'+S]=(.06+st*w+.35*l*st,0,s*.02);q['shin'+S]=(-.08-1.35*st*l-.1*st*max(0,w),0,0);q['hock'+S]=(.05+.9*st*l-.35*st*max(0,-w),0,0);q['foot'+S]=(-.4*st*l+.35*st*max(0,-w)*0-.6*st*max(0,-w),0,0);q['upperArm'+S]=(.08+ln*.5-arm*w,0,s*.08);q['forearm'+S]=(.25+arm*.5*max(0,-w),0,0)
            return grip(q,.5)
        return f
    def attack(t):
        c=ease(t,0,.42)*(1-ease(t,.44,.57));h=ease(t,.44,.57)*(1-ease(t,.7,1));q=idle(0);q['root']=(0,-.35*c+.3*h,0);q['spine1']=(.1*c-.3*h,-.2*c+.2*h,0);q['chest']=(.15*c-.35*h,-.3*c+.35*h,0);q['head']=(.22+.15*c+.5*h,.3*c-.3*h,0);q['jaw']=(-.05-.5*c-.3*h,0,0);q['upperArmR']=(.05+2.7*c+1.0*h,0,.5*c-.25*h);q['forearmR']=(.2+.8*c,0,0);q['upperArmL']=(.05-.4*c+.4*h,0,-.35*c);q['thighL']=(.05+.45*h,0,0);q['shinL']=(-.08-.35*h,0,0);q['thighR']=(.05-.3*h,0,0);q['root.p']=(0,0,-.35*h);return grip(q,.1+.6*h)
    def hurt(t):k=s_(pi*t);q=idle(0);q['chest']=(.2*k,.3*k,0);q['head']=(.5*k,-.4*k,.2*k);q['jaw']=(-.5*k,0,0);q['upperArmR']=(-.3*k,0,.3*k);return grip(q,.5)
    def die(t):
        a=ease(t,0,.45);b=ease(t,.45,.85)**1.6;q=idle(0);q['root']=(-.1*a-1.25*b,.12*b,.1*b);q['spine1']=(-.25*a+.2*b,0,0);q['chest']=(-.3*a+.25*b,0,0);q['neck']=(-.3*a+.45*b,0,0);q['head']=(.3*b,.35*b,.3*b);q['jaw']=(-.5*a,0,0)
        for S,s in SS:q['thigh'+S]=(1.15*a-1.0*b,0,s*.1);q['shin'+S]=(-2.0*a+1.6*b,0,0);q['hock'+S]=(1.0*a-.8*b,0,0);q['foot'+S]=(-.5*a,0,0);q['upperArm'+S]=(.05+.35*a+(1.5 if s>0 else .4)*b,0,s*(.1*a+.35*b));q['forearm'+S]=(.2+.3*a,0,0)
        return grip(q,.6)
    o.clip('idle',5.5,idle);o.clip('walk',2.2,gait(.36,.25,.22),stride=2.3);o.clip('run',1.15,gait(.55,.6,.5),stride=3.8);o.clip('attack',1.7,attack,0,18,hitTime=.92);o.clip('hurt',.5,hurt,0,20);o.clip('die',3.2,die,0,14)
    o.meta=dict(eye=3.05,speed=1.05,runSpeed=3.3,glow=[.25,.75,1],frame=dict(c=[0,1.95,0],d=7.2,hd=2.2,hy=.25,bc=[0,2.5,0],bd=2.4));return o,dict(tris=9000,vox=.0105,tex=2048,wd=.10)
