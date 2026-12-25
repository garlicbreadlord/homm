# The Long Stranger: three metres of black cloth pulled over somebody too thin, a hood with glass for eyes and red rubber lips.
from core import *
from kinds_a import s_,c_,TAU,pi,lerp,SS
def stalker():
    cloth=dict(fibre=(.0006,420),fold=(.0035,16),lump=(.002,7))
    o=Body('stalker',3.05,[Mat((.0075,.0075,.009),(.013,.013,.015),.34,D(**cloth),cav=(.002,.002,.002)),          # 0 stretched satin
        Mat((.022,.022,.025),(.030,.030,.034),.55,D(fibre=(.0012,300)),cav=(.003,.003,.003)),                       # 1 seams and piping
        Mat((.004,.005,.006),(.007,.008,.010),.02,D()),                                                              # 2 glass
        Mat((.66,.040,.014),(.54,.026,.010),.16,D(lump=(.0012,26)),cav=(.10,.004,.002)),                             # 3 rubber
        Mat((.010,.010,.011),(.017,.017,.018),.5,D(fibre=(.0010,300),fold=(.004,30),lump=(.002,12)),cav=(.002,.002,.002))],23) # 4 looser cloth
    J=dict(root=(0,1.63,.02),spine1=(0,1.82,.03),spine2=(0,2.02,.035),chest=(0,2.20,.02),neck=(0,2.43,.0),head=(0,2.60,-.02));p=None
    for n in J:o.bone(n,p,J[n]);p=n
    o.path(['root','spine1','spine2','chest'],[(0,1.60,.02),(0,1.82,.03),(0,2.02,.03),(0,2.24,.02)],[.095,.072,.085,.10],.06)
    o.ell('root',(0,1.60,.02),(.135,.10,.092),(0,0,0),.06);o.ell('chest',(0,2.20,.01),(.155,.19,.105),(-.08,0,0),.07)
    for s in(-1,1):
        o.cone('chest',(s*.05,2.36,.02),(s*.20,2.335,.01),.050,.046,.07);o.path('chest',[(s*.03,2.375,-.055),(s*.11,2.385,-.055),(s*.19,2.36,-.02)],[.011,.012,.011],.03) # collarbones under the cloth
        for i in range(5):o.path('chest' if i<3 else 'spine2',[(s*.035,2.27-i*.055,-.088+.006*i),(s*.10,2.255-i*.055,-.066+.006*i),(s*.135,2.265-i*.055,.0)],[.007,.008,.006],.028) # a hint of ribs
    # neck, and the open hem of the hood standing off from it
    o.path(['chest','neck','head'],[(0,2.34,.02),(0,2.46,.005),(0,2.62,-.005)],[.062,.050,.052],.04)
    for s in(-1,1):o.path(['chest','neck','head'],[(s*.03,2.36,-.05),(s*.040,2.47,-.040),(s*.045,2.60,-.03)],[.009,.010,.010],.018)
    H=A(0,2.815,-.012);rx,ry,rz=.128,.225,.158
    o.ell('head',H,(rx,ry*.94,rz),(0,0,0),.05,0);o.ell('head',H+A(0,-.10,-.028),(.092,.135,.112),(0,0,0),.09,0);o.ell('head',H+A(0,.05,.035),(.118,.155,.130),(0,0,0),.09,0)
    o.path('head',[H+A(0,-.15,.0),H+A(0,-.245,.004),H+A(0,-.285,.006)],[.092,.080,.088],.03,0)
    ring=[H+A(.089*s_(a),-.288+.012*s_(2*a+.4),.006+.093*c_(a)) for a in np.linspace(0,TAU,17)];o.path('head',ring,[.0055]*17,.006,1)
    for a,r_ in((.5,.010),(1.5,.008),(2.6,.011),(3.7,.009),(4.9,.010),(5.7,.007)):o.path('head',[H+A(.07*s_(a),-.13,.07*c_(a)),H+A(.086*s_(a+.12),-.21,.086*c_(a+.12)),H+A(.092*s_(a+.05),-.28,.096*c_(a+.05))],[.004,r_,r_*.8],.020,0) # folds down the throat
    # where the surface is, looking from the front
    def face(x,y,out=0.):
        q=max(.02,1-(x/rx)**2-(y/(ry*.94))**2);z=-rz*math.sqrt(q)
        if y<0:q2=max(0,1-(x/.092)**2-((y+.10)/.135)**2);z=min(z,-.028-.112*math.sqrt(q2) if q2>0 else z)
        return H+A(x,y,z-out)
    o.ell('head',face(0,-.012,-.012),(.022,.055,.022),(.12,0,0),.035,0) # the nose, flattened
    # seam over the crown, and down the middle of the brow
    o.path('head',[H+A(0,.05+.0,-.152),H+A(0,.115,-.133),H+A(0,.175,-.088),H+A(0,.210,-.02),H+A(0,.200,.06),H+A(0,.14,.125),H+A(0,.03,.160),H+A(0,-.08,.145)],[.0036]*8,.006,1)
    for s in(-1,1):
        # eyes: wide glass almonds, tipped down at the nose, with a stitched rim
        def eye(a,k=1.):
            u,v=.053*k*c_(a),(.034*k*s_(a))*(1-.22*c_(a));t=.16;return(.060+u*c_(t)-v*s_(t),.040+u*s_(t)+v*c_(t))
        e0=face(s*.060,.040);yaw=-s*.46
        o.ell('head',e0+A(-s*.002,0,.006),(.058,.037,.024),(.05,yaw,s*.16),.003,2)
        rim=[]
        for a in np.linspace(0,TAU,21):x,y=eye(a,1.1);rim.append(face(s*x,y,.0035))
        o.path('head',rim,[.0058]*21,.007,1);rim=[face(s*x,y,.001) for x,y in(eye(a,1.32) for a in np.linspace(0,TAU,21))];o.path('head',rim,[.0026]*21,.006,1)
    # lips: shut, thick, a little crooked, standing out from the cloth
    def lip(xs,ys,out,r):
        P=[face(x,-.118+y,q) for x,y,q in zip(xs,ys,out)];o.path('head',P,r,.009,3)
    X=np.linspace(-.066,.066,9)
    lip(X,[-.006,.010,.021,.026,.021,.027,.022,.012,-.002],[.006,.018,.030,.037,.036,.037,.031,.019,.007],[.007,.0125,.0165,.0185,.0165,.0185,.0165,.0125,.007])
    lip(X,[-.008,-.014,-.021,-.025,-.027,-.025,-.021,-.013,-.005],[.006,.015,.026,.033,.036,.033,.026,.016,.007],[.007,.013,.0185,.0215,.0225,.0215,.0185,.013,.007])
    o.path('head',[face(x,-.118+y,q) for x,y,q in((-.058,-.007,.024),(-.03,-.005,.046),(0,-.006,.054),(.03,-.004,.046),(.058,-.003,.024))],[.002,.0028,.003,.0028,.002],.002,3,1) # the line where they meet
    for S,s in SS:
        sh=o.bone('upperArm'+S,'chest',(s*.205,2.325,.012));el=o.bone('forearm'+S,'upperArm'+S,(s*.255,1.745,.045));wr=o.bone('hand'+S,'forearm'+S,(s*.265,1.165,-.01));u,f,h='upperArm'+S,'forearm'+S,'hand'+S
        o.ell(u,sh,(.050,.056,.052),(0,0,0),.04);o.cone(u,sh,el,.036,.026,.03);o.ell(u,lerp(sh,el,.4),(.036,.20,.038),(0,0,s*.09),.03);o.ell(u,el+A(0,0,.012),(.029,.040,.031),(0,0,0),.02);o.cone(f,el,wr,.027,.018,.02);o.ell(f,lerp(el,wr,.24),(.031,.16,.033),(0,0,0),.03)
        for t in(.90,.96,1.05,1.1):q=lerp(sh,el,t) if t<=1 else lerp(el,wr,t-1);o.path(u if t<=1 else f,[q+A(.03*s_(a),.010*s_(a*2+t*9),.031*c_(a)) for a in np.linspace(-1.6,1.6,6)],[.003,.005,.0055,.0055,.005,.003],.010,4) # cloth bunched at the elbow
        o.ell(h,wr+A(0,-.075,-.004),(.018,.085,.040),(0,0,0),.02);o.path(h,[wr+A(.021*s_(a),.012,.024*c_(a)) for a in np.linspace(0,TAU,11)],[.0032]*11,.006,1)
        for i in range(4):
            z=-.048+.030*i;a=wr+A(0,-.145+.012*abs(i-1.3),z);n=o.bone(f'f{i}{S}',h,a);L_=[.115,.14,.135,.105][i];n2=o.bone(f'g{i}{S}',f'f{i}{S}',a+A(s*.006,-L_,(i-1.5)*.010));b=n2+A(-s*.004,-L_*.78,(i-1.5)*.004);c=b+A(-s*.014,-L_*.62,0)
            o.cone(h,wr+A(0,-.05,z*.5),a,.013,.0125,.014);r=.0115
            for bn,p0,p1,r0,r1 in((f'f{i}{S}',a,n2,r,r*.92),(f'g{i}{S}',n2,b,r*.92,r*.82),(f'g{i}{S}',b,c,r*.82,r*.34)):o.cone(bn,p0,p1,r0,r1,.006);o.ell(bn,p0,(r*1.12,)*3,(0,0,0),.006)
        a=wr+A(-s*.004,-.05,-.040);o.bone('thumb'+S,h,a);o.path('thumb'+S,[a,a+A(-s*.010,-.075,-.040),a+A(-s*.018,-.155,-.055)],[.0135,.0115,.005],.012)
        hp=o.bone('thigh'+S,'root',(s*.088,1.57,.02));kn=o.bone('shin'+S,'thigh'+S,(s*.105,.845,-.015));an=o.bone('foot'+S,'shin'+S,(s*.112,.095,.045));o.bone('toe'+S,'foot'+S,(s*.116,.035,-.12));t,c,q='thigh'+S,'shin'+S,'foot'+S
        o.cone(t,hp,kn,.066,.037,.05);o.ell(t,lerp(hp,kn,.32),(.060,.27,.066),(0,0,0),.04);o.ell(t,kn+A(0,.0,-.008),(.040,.055,.042),(0,0,0),.02);o.cone(c,kn,an,.036,.022,.03);o.ell(c,lerp(kn,an,.25)+A(0,0,.016),(.038,.20,.042),(.05,0,0),.03)
        for k,(y,r_) in enumerate(((.965,.045),(.90,.044),(.80,.041),(.20,.029),(.16,.030),(.125,.031))):x=s*(.105 if y>.7 else .111);z0=-.012 if y>.7 else .035;o.path(t if y>.845 else c,[(x+r_*s_(a),y+.012*s_(a*2+k*2.1),z0+r_*c_(a)) for a in np.linspace(.3+k,3.9+k,8)],[.002,.005,.006,.0065,.0065,.006,.005,.002],.012,4) # folds at the knee and over the foot
        o.ell(q,an+A(0,-.045,.025),(.034,.045,.050),(0,0,0),.03);o.cone(q,an+A(0,-.015,-.01),(s*.116,.036,-.12),.034,.029,.03,0,(0,1,0),.9);o.cone('toe'+S,(s*.116,.034,-.12),(s*.118,.028,-.225),.030,.018,.02,0,(0,1,0),.8)
    for b,a,c,r,k in(('chest',(0,2.12,.02),(0,2.30,.02),.14,1),('spine1',(0,1.80,.03),(0,2.0,.03),.09,1),('root',(0,1.55,.02),(0,1.70,.02),.12,1),('head',(0,2.68,-.02),(0,2.92,-.01),.125,2.4)):o.cap(b,a,c,r,k)
    for S,s in SS:
        for a,b,r in(('upperArm','forearm',.05),('forearm','hand',.045),('thigh','shin',.07),('shin','foot',.055)):o.cap(a+S,o.pos[a+S],o.pos[b+S],r,.6)
        o.cap('hand'+S,o.pos['hand'+S],o.pos['hand'+S]+A(0,-.35,0),.05,.4)
    o.ground=[('foot'+S,(s*.112,.0,.07)) for S,s in SS]+[('toe'+S,(s*.117,.0,-.215)) for S,s in SS]+[('shin'+S,(s*.105,.80,-.05)) for S,s in SS]+[('chest',(0,2.2,-.10)),('head',(0,2.8,-.17)),('root',(0,1.6,-.08))]
    def curl(S,k,q,t=0):
        s=1 if S=='R' else -1
        for i in range(4):q[f'f{i}{S}']=(0,0,-s*k*(.7+.14*i)+.035*s_(TAU*(t*2+i*.21)));q[f'g{i}{S}']=(0,0,-s*k*.9)
        q['thumb'+S]=(-k*.2,0,-s*k*.4)
    # it hardly moves; only the head goes slowly over to one side, and one hand works
    def idle(t):
        w=s_(TAU*t);e=.5-.5*c_(TAU*t);q={'root.p':(.006*w,-.01,0),'spine1':(-.02,0,0),'spine2':(-.03+.008*s_(2*TAU*t),0,0),'chest':(-.05+.010*s_(2*TAU*t+1),0,0),'neck':(-.16,0,.05*e),'head':(-.20,0,.30*e)}
        for S,s in SS:q['thigh'+S]=(.03,0,s*.015);q['shin'+S]=(-.06,0,0);q['foot'+S]=(.03,0,0);q['upperArm'+S]=(.02,0,s*.02);q['forearm'+S]=(.10,0,0);curl(S,.10+(.22*max(0,s_(3*TAU*t)) if s>0 else 0),q,t)
        return q
    # walks: a stiff trunk, arms that hardly swing, very long steps. The quick one is still a walk
    def gait(st,lean,arm,kn):
        def f(t):
            q={'root.p':(.012*c_(TAU*t),0,0),'root':(-lean*.4,.10*s_(TAU*t),.02*c_(TAU*t)),'spine1':(-lean*.3,-.05*s_(TAU*t),0),'spine2':(-lean*.2,-.05*s_(TAU*t),0),'chest':(-.03,-.03*s_(TAU*t),0),'neck':(-.10+lean*.4,0,0),'head':(-.12+lean*.4,.0,.06)}
            for S,s,p in(('R',1,0),('L',-1,.5)):
                a=TAU*(t+p);sw=s_(a);lift=max(0,c_(a))**1.2;q['thigh'+S]=(.04+st*sw+.18*lift*st,0,s*.012);q['shin'+S]=(-.05-kn*lift-.10*max(0,-sw),0,0);q['foot'+S]=(.03+.30*max(0,sw)*st-.25*max(0,-sw)*st+.25*lift*st,0,0);q['toe'+S]=(.35*st*max(0,-sw),0,0);q['upperArm'+S]=(.02-arm*sw,0,s*.02);q['forearm'+S]=(.12+arm*.4*max(0,-sw),0,0);curl(S,.12,q,t)
            return q
        return f
    # bends right down to look somebody in the face, and stays there
    def lean(t):
        k=min(1,t/.62);k=k*k*(3-2*k);q=idle(0);q['root.p']=(0,-.02-.16*k,.20*k);q['root']=(-.38*k,0,0);q['spine1']=(-.02-.30*k,0,0);q['spine2']=(-.03-.30*k,0,0);q['chest']=(-.05-.22*k,0,0);q['neck']=(-.16+.45*k,0,.10*k);q['head']=(-.20+.78*k,0,.42*k*(1 if t<.8 else 1))
        for S,s in SS:q['thigh'+S]=(.03+.62*k,0,s*.02);q['shin'+S]=(-.06-.52*k,0,0);q['foot'+S]=(.03+.28*k,0,0);q['upperArm'+S]=(.02+.95*k,0,s*(.02+.06*k));q['forearm'+S]=(.10+.30*k,0,0);curl(S,.10+.12*k,q)
        return q
    def hurt(t):
        k=s_(pi*min(1,t))*(1-t*.3);q=idle(0);q['spine2']=(.18*k,.22*k,0);q['chest']=(.14*k,.18*k,0);q['head']=(-.2+.3*k,-.3*k,.5*k);q['upperArmR']=(-.2*k,0,.18*k);return q
    # the knees give, and it folds up like a coat falling off its hook
    def die(t):
        a=np.clip(t/.5,0,1);a=a*a*(3-2*a);b=np.clip((t-.42)/.45,0,1);b=b*b;q=idle(0);q['root.p']=(0,-.70*a-.72*b,-.05-.2*b);q['root']=(-1.40*b,.1*b,.08*b);q['spine1']=(-.25*a+.2*b,0,0);q['spine2']=(-.35*a+.3*b,0,0);q['chest']=(-.25*a+.15*b,0,0);q['neck']=(-.3*a+.1*b,0,0);q['head']=(-.45*a+.35*b,.5*b,.35*a)
        for S,s in SS:q['thigh'+S]=(1.10*a-1.05*b,0,s*.10*a);q['shin'+S]=(-2.15*a+1.85*b,0,0);q['foot'+S]=(-.7*a,0,0);q['upperArm'+S]=(.02+.25*a+(1.4 if s>0 else .4)*b,0,s*(.15*a+.3*b));q['forearm'+S]=(.10+.3*a,0,0);curl(S,.15+.35*b,q)
        return q
    o.clip('idle',7,idle);o.clip('walk',1.25,gait(.40,.03,.10,.62),stride=2.35);o.clip('run',.80,gait(.56,.09,.16,.92),stride=3.35);o.clip('lean',2.6,lean,0,14);o.clip('attack',2.6,lean,0,14,hitTime=0);o.clip('hurt',.55,hurt,0,20);o.clip('die',2.3,die,0,18)
    def paint(PP,ND,MT,ao,tt,ex,col,ro,gl,nz): # stitches along the seams
        w=MT[:,1]>.5;k=(np.sin(PP@A(900,1100,800))>.2);col[w&k]*=2.2
    o.paint=paint;o.focus=[((0,2.80,-.04),.26,1.6)];o.meta=dict(eye=2.85,speed=1.9,runSpeed=4.2);return o,dict(tris=10500,vox=.0085)
