# Veil Wraith, Mire Lurker, Weaver, Watcher, Lagoon Leviathan.
from kinds_a import *
CLOTH=lambda s=1:Mat((.030,.028,.034),(.012,.011,.014),.82,D(fibre=(.011*s,20),lump=(.004*s,9)),cav=(.004,.004,.005),edge=(.075,.07,.08))
def wraith():
    o=Body('wraith',2.3,[CLOTH(),flesh((.27,.27,.29),(.12,.11,.15),.7,wet=.3,vein=(.06,.05,.14),edge=(.40,.40,.42)),Mat((.004,.004,.006),(.002,.002,.003),.9),BONE(.7),Mat((.30,.27,.20),(.14,.10,.07),.3,D()),Mat((.55,.8,1),(.35,.65,1),.1,D(),glow=1),Mat((.038,.035,.043),(.014,.013,.017),.88,D(fibre=(.006,50)))],51)
    B=o.bone;B('root',None,(0,1.15,.04));B('spine1','root',(0,1.45,.05));B('chest','spine1',(0,1.72,.03));B('neck','chest',(0,1.90,-.04));B('head','neck',(0,2.02,-.10));B('jaw','head',(0,2.0,-.13))
    # hood: a shell with nothing in it but a face far back
    o.ell('head',(0,2.10,-.06),(.145,.175,.165),(-.25,0,0),.05);o.path(['chest','neck','head'],[(0,1.78,.03),(0,1.93,.03),(0,2.05,.02)],[.17,.13,.12],.07);o.ell('head',(0,2.20,.06),(.08,.09,.11),(.6,0,0),.06)
    o.ell('head',(0,2.055,-.185),(.092,.142,.15),(-.10,0,0),.02,2,1);o.path('head',[(.105*s_(a),2.065+.155*c_(a),-.205+.035*c_(a)) for a in np.linspace(-2.05,2.05,15)],[.017]*15,.03)
    o.ell('head',(0,2.075,-.105),(.062,.082,.058),(0,0,0),.015,1,2);o.ell('head',(0,2.02,-.13),(.038,.045,.036),(0,0,0),.02,1,2)
    for s in(-1,1):o.ell('head',(s*.026,2.082,-.158),(.018,.014,.012),(0,0,s*.35),.005,2,2);o.ell('head',(s*.026,2.081,-.168),(.0095,.007,.0075),(0,0,s*.3),.001,5,2);o.path('head',[(s*.048,2.075,-.14),(s*.05,2.04,-.135),(s*.03,2.0,-.14)],[.008,.009,.007],.012,1,2);o.path(['head','jaw'],[(s*.022,2.025,-.16),(s*.024,1.965,-.155)],[.004,.004],.004,1,2)
    o.ell('head',(0,2.0,-.165),(.020,.034,.015),(0,0,0),.008,2,2);o.path('jaw',[(-.032,1.99,-.12),(0,1.955,-.155),(.032,1.99,-.12)],[.011,.012,.011],.012,1,2)
    # shoulders and the empty robe, folds running down
    o.path(['chest','spine1','root','root'],[(0,1.74,.03),(0,1.45,.05),(0,1.12,.06),(0,.86,.09)],[.165,.135,.165,.215],.10)
    for s in(-1,1):o.cone('chest',(s*.05,1.83,.02),(s*.20,1.76,.02),.10,.075,.07)
    for i in range(17):a=TAU*i/17+o.r.normal(0,.06);x,z=s_(a),c_(a);o.path(['chest','spine1','root','root'],[(.15*x,1.74,.03+.14*z),(.125*x,1.45,.05+.12*z),(.168*x,1.12,.06+.165*z),(.225*x,.84,.09+.225*z)],[.012,.016,.022,.014],.028)
    # one side torn open on ribs
    o.ell('spine1',(.10,1.52,-.10),(.075,.15,.10),(0,.3,.25),.015,2,1)
    for i in range(6):y=1.64-i*.045;o.path('spine1',[(-.02,y+.02,-.085),(.06,y+.01,-.115),(.125,y-.005,-.07),(.145,y-.01,.0)],[.0085]*4,.004,3,2)
    N=10
    for i in range(N):
        a=TAU*i/N;x,z=s_(a),c_(a);B(f'h{i}','root',(.20*x,.92,.08+.20*z));B(f'k{i}',f'h{i}',(.25*x,.55,.12+.27*z));q=f'h{i}',f'k{i}'
        for j in range(3):
            b=a+(j-1)*.24+o.r.normal(0,.04);X,Z=s_(b),c_(b);t_=A(Z,0,-X);out=A(X,0,Z);L_=o.r.uniform(.45,.88);w=o.r.uniform(.045,.075);y0=.96+o.r.uniform(0,.12);R0=[]
            for k in range(6):t=k/5;r=.178+.13*t**1.1+.018*s_(5*t+i+j)+(j%2)*.014;c=A(0,y0-L_*t,.08+.10*t*t)+out*r+t_*.04*s_(4*t+j*2+i);W_=w*(1+.25*t)*(1 if k<4 else .72 if k==4 else .08)*(1+o.r.uniform(-.18,.18));R0.append([c-t_*W_,c-t_*W_*.33+out*.012,c+t_*W_*.33-out*.006,c+t_*W_])
            o.sheet(R0,[[('root',1)],[('root',.5),(q[0],.5)],[(q[0],1)],[(q[0],.5),(q[1],.5)],[(q[1],1)],[(q[1],1)]],6)
    for S,s in SS:
        u,f,h=('upperArm'+S,'forearm'+S,'hand'+S);sh=B(u,'chest',(s*.20,1.76,.02));el=B(f,u,(s*.30,1.40,.02));wr=B(h,f,(s*.30,1.10,-.22));o.path([u,f],[sh,el],[.075,.055],.05);o.path([f,f],[el,lerp(el,wr,.62)],[.058,.072],.04);d=wr-el;o.path(f,[lerp(el,wr,.45),lerp(el,wr,.75)],[.03,.055],.01,2,1);o.path([f,f,h],[lerp(el,wr,.25),lerp(el,wr,.7),wr],[.018,.015,.017],.01,1,2);o.ell(h,wr+A(0,-.035,-.045),(.028,.022,.05),(.7,0,0),.018,1,2)
        for i in range(4):
            x=(i-1.5)*.018;a=wr+A(x*1.2,-.065+.006*abs(i-1.5),-.085);n=B(f'f{i}{S}',h,a);n2=B(f'g{i}{S}',f'f{i}{S}',a+A(x*.7,-.085,-.045));L_=[.10,.12,.115,.095][i]
            c=n2+A(x*.4,-L_*.9,.0);e=c+A(0,-L_*.7,.03);o.cone(h,wr+A(x*.5,-.01,-.02),a,.009,.0095,.01,1,op=2)
            for p_,q_,b_,r_ in((a,n2,f'f{i}{S}',.0088),(n2,c,f'g{i}{S}',.008),(c,e,f'g{i}{S}',.0068)):m_=(p_+q_)/2;o.cone(b_,p_,m_,r_*1.25,r_*.75,.005,1,op=2);o.cone(b_,m_,q_,r_*.75,r_*1.15,.005,1,op=2)
            o.spike(f'g{i}{S}',e+A(0,.006,0),e+A(0,-.075,.03),.006,m=2,bend=(0,0,-.06),n=5)
        n=B('thumb'+S,h,wr+A(-s*.028,-.03,-.03));o.path('thumb'+S,[n,n+A(-s*.03,-.05,-.03),n+A(-s*.035,-.12,-.03)],[.0095,.008,.006],.006,1,2);o.spike('thumb'+S,n+A(-s*.035,-.115,-.03),n+A(-s*.035,-.175,-.015),.006,m=2,n=5)
        for i in range(8):
            t=.05+.12*i;q=lerp(el,wr,min(.8,t));l=o.r.uniform(.18,.5)*(1.1-abs(t-.55));w=.042;t_=d/np.linalg.norm(d);sd=A(s*(.02 if i%2 else -.02),0,0);o.sheet([[q-t_*w+sd-A(0,.05,0),q+t_*w+sd-A(0,.05,0)],[q-t_*w+sd*1.5+A(0,-.05-l*.5,.03),q+t_*w+sd*1.5+A(0,-.05-l*.5,.03)],[q+sd+A(0,-.05-l,.02)-t_*.004,q+sd+A(0,-.05-l,.02)+t_*.004]],[[(f,1)]]*3,6)
    o.cap('chest',(0,1.55,.04),(0,1.78,.03),.19,1);o.cap('root',(0,.95,.07),(0,1.35,.05),.19,.7);o.cap('head',(0,2.06,-.08),(0,2.14,-.06),.14,2.4)
    for S,_ in SS:o.cap('upperArm'+S,o.pos['upperArm'+S],o.pos['forearm'+S],.07,.5);o.cap('forearm'+S,o.pos['forearm'+S],o.pos['hand'+S],.06,.5)
    def hem(q,t,am=.12,tr=0,sp=1):
        for i in range(N):a=TAU*i/N;w=s_(TAU*(t*sp)-i*1.9);x=tr+am*w;q[f'h{i}']=(-x*.8-am*.4*c_(a)*w,0,am*.4*s_(a)*w);q[f'k{i}']=(-x*1.1+am*1.2*s_(TAU*t*sp-i*1.9-1.1),0,.3*am*c_(TAU*t*sp-i))
        return q
    def fing(q,k,t):
        for S,s in SS:
            for i in range(4):q[f'f{i}{S}']=(k+.10*s_(TAU*t+i*.9+s),0,0);q[f'g{i}{S}']=(k*1.3+.12*s_(TAU*t+i*.9-.7+s),0,0)
            q['thumb'+S]=(k*.6,0,0)
        return q
    def idle(t):
        w=s_(TAU*t);q={'root.p':(.02*w,.18+.06*w,0),'root':(-.05,0,.02*w),'spine1':(-.05+.02*w,0,0),'chest':(-.08,.05*w,0),'neck':(-.15,0,0),'head':(-.05+.05*w,.18*s_(TAU*t+1),.12*s_(TAU*t+.3)),'jaw':(-.1-.1*max(0,w),0,0)}
        for S,s in SS:q['upperArm'+S]=(.05+.06*s_(TAU*t+s),0,s*(.10+.04*w));q['forearm'+S]=(.12+.08*w,0,0);q['hand'+S]=(-.15+.1*s_(TAU*t-1),0,0)
        return fing(hem(q,t),.12,t)
    def move(ln,tr,rc,sp):
        def f(t):
            q=idle(t);q['root.p']=(.04*s_(TAU*t),.15+.05*s_(TAU*t),0);q['root']=(-ln,0,.05*s_(TAU*t));q['spine1']=(-ln*.2,0,0);q['neck']=(ln*.4,0,0);q['head']=(ln*.5,.06*s_(TAU*t),.08*s_(TAU*t+1))
            for S,s in SS:q['upperArm'+S]=(rc+.06*s_(TAU*t+s),0,s*.22);q['forearm'+S]=(.1+rc*.3,0,0);q['hand'+S]=(-.3-rc*.2,0,0)
            return fing(hem(q,t,.14,tr,sp),.15,t)
        return f
    def attack(t):
        c=ease(t,0,.42)*(1-ease(t,.44,.55));h=ease(t,.44,.56)*(1-ease(t,.7,1));q=idle(0);q['root.p']=(0,.18+.28*c-.05*h,.1*c-.45*h);q['root']=(.25*c-.45*h,0,0);q['chest']=(.25*c-.2*h,0,0);q['head']=(.15*c+.4*h,0,.12*(1-c-h));q['jaw']=(-.1-.8*max(c,h),0,0)
        for S,s in SS:q['upperArm'+S]=(.05+2.0*c+1.25*h,0,s*(.1+.75*c-.10*h));q['forearm'+S]=(.12-.3*c+.1*h,0,0);q['hand'+S]=(-.4*c-.1*h,0,0)
        return fing(hem(q,t,.16,.2*c+.6*h,2),.12-.35*c+.5*h,t)
    def hurt(t):k=s_(pi*t);q=idle(0);q['root']=(.4*k,.4*k,0);q['chest']=(.25*k,0,.2*k);q['head']=(.4*k,-.4*k,.3*k);q['jaw']=(-.9*k,0,0);return fing(hem(q,t,.3,-.3*k,2),.0,t)
    def die(t):
        a=ease(t,0,.35);b=ease(t,.3,1);q=idle(0);q['root.p']=(0,.18+.2*a-1.05*b,0);q['root']=(.3*a-.75*b,.9*b,.2*b);q['chest']=(.3*a-.8*b,0,0);q['neck']=(.2*a-.5*b,0,0);q['head']=(.5*a-.6*b,0,.4*b);q['jaw']=(-1.*a,0,0)
        for S,s in SS:q['upperArm'+S]=(.05+1.4*a-.9*b,0,s*(.1+.9*a-.5*b));q['forearm'+S]=(.12+.3*b,0,0)
        q=hem(q,t,.2,-.2*a)
        for i in range(N):an=TAU*i/N;q[f'h{i}']=(-1.25*b*c_(an)+q[f'h{i}'][0],0,1.25*b*s_(an))
        return fing(q,.3*b,t)
    o.clip('idle',4,idle);o.clip('walk',2.4,move(.22,.35,.15,2),stride=3);o.clip('run',1.2,move(.55,.8,1.15,2),stride=5);o.clip('attack',1.3,attack,0,20,hitTime=.72);o.clip('hurt',.5,hurt,0,20);o.clip('die',1.9,die,0,16)
    o.meta=dict(eye=2.05,speed=1.3,runSpeed=4.4,floats=True,double=True,glow=[.45,.75,1],frame=dict(c=[0,1.3,0],d=4.6,hd=1.15,bc=[0,1.6,0],bd=1.9));return o,dict(tris=9200,vox=.0058,wd=.06)

def lurker():
    sk=flesh((.050,.062,.040),(.020,.030,.026),1.1,rough=.5,wet=.55,vein=(.10,.12,.04),edge=(.13,.14,.085),d=dict(lump=(.007,9),crack=(.0012,34,6),fold=(.004,14),pore=(.002,70),vein=(.002,9)))
    o=Body('lurker',1.5,[sk,flesh((.21,.20,.135),(.12,.10,.07),.9,wet=.6,rough=.35),MEAT(1),BONE(.8),Mat((.40,.38,.26),(.18,.17,.09),.12,D(),wet=.4),Mat((.5,1,.75),(.3,1,.6),.1,D(),glow=1),Mat((.035,.045,.028),(.10,.075,.035),.3,D(fibre=(.006,60)),wet=.6)],61)
    B=o.bone;B('root',None,(0,.42,.55));B('spine1','root',(0,.47,.20));B('chest','spine1',(0,.48,-.15));B('head','chest',(0,.50,-.42));B('jaw','head',(0,.40,-.44));p='root'
    for i in range(4):B(f'tail{i}',p,(0,.40-.05*i,.78+.28*i));p=f'tail{i}'
    p='head'
    for i,q in enumerate(((0,.74,-.62),(.02,.98,-.80),(.03,1.06,-1.06))):B(f'lure{i}',p,q);p=f'lure{i}'
    o.path(['root','spine1','chest','head'],[(0,.40,.62),(0,.42,.25),(0,.44,-.12),(0,.48,-.42)],[.17,.23,.29,.28],.10,0,0,.82,(0,1,0));o.ell('chest',(0,.34,-.05),(.25,.15,.42),(0,0,0),.10,1)
    # a head that is mostly mouth
    o.ell('head',(0,.55,-.60),(.33,.155,.33),(.12,0,0),.07);o.path('head',[(-.30,.50,-.52),(-.25,.50,-.80),(0,.515,-.95),(.25,.50,-.80),(.30,.50,-.52)],[.055,.05,.045,.05,.055],.05)
    o.ell('head',(0,.435,-.66),(.275,.085,.36),(.10,0,0),.03,2,1);o.ell('head',(0,.43,-.36),(.15,.075,.20),(0,0,0),.05,2,1)
    aa=np.linspace(-1.75,1.75,19);o.path('jaw',[(.315*s_(a),.355+.05*abs(s_(a))**3,-.56-.41*c_(a)) for a in aa],[.048]*19,.04);o.ell('jaw',(0,.30,-.60),(.27,.055,.34),(-.05,0,0),.06,1);o.ell('jaw',(0,.375,-.62),(.17,.035,.22),(0,0,0),.04,2);o.ell('jaw',(0,.27,-.38),(.24,.11,.18),(0,0,0),.08,1)
    aa=np.linspace(-1.5,1.5,21);teeth(o,'jaw',[(.305*s_(a),.375+.04*abs(s_(a))**3,-.56-.40*c_(a)) for a in aa],(0,1,.12),.135,.0125,4,.6,(0,0,-.10),5);aa=np.linspace(-1.45,1.45,18);teeth(o,'head',[(.275*s_(a),.485,-.555-.375*c_(a)) for a in aa],(0,-1,.10),.115,.0115,4,.6,(0,0,-.10),5)
    for s in(-1,1):
        o.ell('head',(s*.19,.655,-.66),(.062,.055,.07),(0,0,0),.03);o.ell('head',(s*.213,.672,-.712),(.029,.029,.029),(0,0,0),.002,5,2);o.path('head',[(s*.15,.70,-.70),(s*.20,.722,-.70),(s*.25,.695,-.68)],[.013,.016,.012],.012);o.ell('head',(s*.05,.60,-.915),(.012,.014,.02),(0,0,0),.008,2,1)
        for i in range(4):o.path('chest',[(s*(.27-.008*i),.56,-.24+.07*i),(s*(.305-.01*i),.45,-.27+.07*i),(s*(.26-.01*i),.33,-.25+.07*i)],[.008,.012,.008],.012);o.ell('chest',(s*(.295-.01*i),.45,-.235+.07*i),(.03,.085,.011),(0,0,s*.0),.008,2,1)
        # feathered gills
        for i,(y,z,l) in enumerate(((.60,-.24,.34),(.50,-.20,.40),(.39,-.18,.30))):
            a=A(s*.27,y,z);m_=a+A(s*l*.45,.10-.05*i,.10);e=a+A(s*l*.75,.10-.14*i,.32);o.path('chest',[a,m_,e],[.024,.016,.006],.02,2)
            for q in range(13):
                t=.12+.07*q;p=lerp(a,m_,t*2) if t<.5 else lerp(m_,e,t*2-1);w=.10*(1-.6*abs(t-.4));o.sheet([[p-A(0,0,.012),p+A(0,0,.012)],[p+A(s*.01,-w*.6,.02),p+A(s*.012,-w*.6,.035)],[p+A(s*.012,-w,.05),p+A(s*.012,-w,.053)]],[[('chest',1)]]*3,2);o.sheet([[p-A(0,0,.012),p+A(0,0,.012)],[p+A(s*.02,w*.5,.02),p+A(s*.02,w*.5,.035)],[p+A(s*.03,w*.8,.05),p+A(s*.03,w*.8,.053)]],[[('chest',1)]]*3,2)
    # lure
    o.path(['head','lure0','lure1','lure2'],[(0,.67,-.52),o.pos['lure0'],o.pos['lure1'],o.pos['lure2']],[.026,.018,.014,.013],.02,0);o.path('lure2',[o.pos['lure2'],(.03,1.05,-1.09),(.03,1.02,-1.10)],[.013,.014,.018],.01,0);o.ell('lure2',(.03,1.02,-1.10),(.036,.046,.036),(0,0,0),.012,5);[o.path('lure2',[(.03,.99,-1.10),(.03+.03*c_(a),.93,-1.10+.03*s_(a)),(.03+.05*c_(a),.86+.02*c_(a*3),-1.10+.05*s_(a))],[.007,.005,.0025],.006,5 if i%2 else 0) for i,a in enumerate(np.linspace(0,5.2,6))]
    # sail along the back and tail: rays with skin between
    R0=[];bs=[];zz=np.linspace(-.18,1.55,16)
    for i,z in enumerate(zz):
        t=i/15;b='chest' if z<.0 else 'spine1' if z<.35 else 'root' if z<.7 else f'tail{min(3,int((z-.66)/.28))}';y0=.66-.05*max(0,z)-.13*max(0,z-.3)*(z<1.0)-(.13*.7+.1*(z-1) if z>=1 else 0);y0=np.interp(z,[-.2,.2,.6,.9,1.2,1.6],[.69,.63,.555,.47,.39,.30]);h=.20*s_(pi*min(1,t*1.02+.02))**.7*(1 if i%2 else .72)+.02;top=A(o.r.normal(0,.008),y0+h,z+h*.55);R0.append([A(0,y0-.04,z),lerp((0,y0-.03,z),top,.55),top]);bs.append([(b,1)])
        if i%2:o.spike(b,(0,y0-.03,z),top+A(0,.03,.02),.011,m=0,n=4,rings=2)
    o.sheet(R0,bs,6)
    for i in range(4):a=o.pos[f'tail{i}'];c=o.pos[f'tail{i+1}'] if i<3 else a+A(0,-.02,.30);o.cone('root' if i==0 else f'tail{i-1}',o.pos['root'] if i==0 else o.pos[f'tail{i-1}'],a,.17-.035*i,.14-.035*i,.06,0,(1,0,0),.8);(i==3) and o.cone('tail3',a,c,.045,.012,.04,0,(1,0,0),.6)
    o.sheet([[(0,.22,1.0),(0,.16,1.05)],[(0,.20,1.35),(0,.06,1.40)],[(0,.22,1.65),(0,.02,1.72)],[(0,.24,1.95),(0,.16,1.98)]],[[('tail1',1)],[('tail2',1)],[('tail3',1)],[('tail3',1)]],6)
    for S,s in SS:
        for fr,par,sh,el,wr,r in((1,'chest',(s*.24,.40,-.10),(s*.48,.34,.06),(s*.50,.07,-.18),.058),(0,'root',(s*.16,.36,.52),(s*.40,.32,.44),(s*.42,.08,.72),.055)):
            pre='' if fr else 'b_';u,f,h=arm_(o,S,s,par,sh,el,wr,r,0,pre);T=o.pos[h];R1=[];tips=[]
            for i in range(4):x=(i-1.5);a=T+A(x*.028,-.015,-.06);n=B(f'{pre}f{i}{S}',h,a) if fr else a;b=f'{pre}f{i}{S}' if fr else h;m_=a+A(x*.045,.004,-.09);e=a+A(x*.085,-.03,-.175+abs(x)*.02);o.path(b,[T+A(x*.012,-.005,-.01),a,m_,e],[.022,.017,.014,.009],.015);o.spike(b,e+A(0,.004,.01),e+A(x*.02,-.022,-.06),.0095,m=3,n=5,rings=2,bend=(0,.1,0));tips.append((a,m_,e,b))
            o.sheet([[q[k]+A(0,-.004,0) for q in tips] for k in range(3)],[[(h,1)]]*3,6)
    o.ground=[('hand'+S,o.pos['hand'+S]+A(0,-.07,-.2)) for S,_ in SS]+[('b_hand'+S,o.pos['b_hand'+S]+A(0,-.08,-.2)) for S,_ in SS]+[('spine1',(0,.20,.2)),('jaw',(0,.24,-.6)),('chest',(0,.19,-.1)),('tail3',(0,.0,1.7))]
    o.cap('chest',(0,.44,-.2),(0,.43,.1),.26,1);o.cap('spine1',(0,.42,.1),(0,.41,.5),.21,1);o.cap('head',(-.12,.55,-.6),(.12,.55,-.6),.17,1.8);o.cap('jaw',(-.1,.34,-.65),(.1,.34,-.65),.12,1);o.cap('lure2',(.03,1.0,-1.1),(.03,1.04,-1.1),.06,3,'lure');o.cap('tail0',(0,.40,.78),(0,.30,1.3),.11,.6)
    for S,_ in SS:
        for p in('','b_'):o.cap(p+'upperArm'+S,o.pos[p+'upperArm'+S],o.pos[p+'forearm'+S],.07,.5);o.cap(p+'forearm'+S,o.pos[p+'forearm'+S],o.pos[p+'hand'+S],.055,.5)
    def tl(q,t,a,l=0):
        for i in range(4):q[f'tail{i}']=(.0,a*s_(TAU*t-i*.8),0)
        q['lure0']=(.10*s_(TAU*t)+l,.15*s_(TAU*t+.4),0);q['lure1']=(.12*s_(TAU*t-.8)+l,.2*s_(TAU*t-.4),0);q['lure2']=(-.1+.25*s_(TAU*t-1.5),.2*s_(TAU*t-1.2),0);return q
    def idle(t):
        w=s_(TAU*t);q=tl({'root':(.02,0,0),'spine1':(.01*w,0,0),'chest':(-.03+.02*w,.03*w,0),'head':(.08+.03*w,.05*s_(TAU*t+1),0),'jaw':(-.14-.10*(.5+.5*w),0,0)},t,.10)
        for S,s in SS:q['upperArm'+S]=(0,0,s*.03*w)
        return q
    def crawl(am,jw):
        def f(t):
            q=tl({'root':(0,.12*am*s_(TAU*t),.05*s_(TAU*t)),'spine1':(0,-.18*am*s_(TAU*t),0),'chest':(0,.16*am*s_(TAU*t),-.05*s_(TAU*t)),'head':(.10,-.10*am*s_(TAU*t),.04*s_(TAU*t)),'jaw':(-jw-.08*s_(2*TAU*t),0,0)},t,.25)
            for S,s,p in(('R',1,0),('L',-1,.5)):
                for pre,ph in(('',p),('b_',p+.5)):a=TAU*(t+ph);w=s_(a);l=max(0,c_(a));q[pre+'upperArm'+S]=(0,s*.50*am*w,s*.32*l*am);q[pre+'forearm'+S]=(.30*am*w+.45*l*am,0,0);q[pre+'hand'+S]=(-.3*am*w-.55*l,-s*.3*am*w,0)
            return q
        return f
    def swim(t):
        q=tl({'root.p':(0,-.62+.03*s_(TAU*t),0),'root':(0,.12*s_(TAU*t),0),'spine1':(0,.10*s_(TAU*t-.6),0),'chest':(0,-.10*s_(TAU*t),0),'head':(.05,-.08*s_(TAU*t+.4),0),'jaw':(-.08,0,0)},t,.40,.05)
        for S,s in SS:
            for pre in('','b_'):q[pre+'upperArm'+S]=(0,-s*(.7+.15*s_(TAU*t)),-s*.2);q[pre+'forearm'+S]=(-.9,0,0);q[pre+'hand'+S]=(-.7,0,0)
        return q
    def attack(t):
        c=ease(t,0,.36)*(1-ease(t,.38,.48));h=ease(t,.38,.5)*(1-ease(t,.62,1));q=tl({'root':(-.03*c+.22*h,0,0),'root.p':(0,-.02*c+.18*h,.22*c-.75*h),'spine1':(.05*h,0,0),'chest':(.10*c+.12*h,0,0),'head':(.35*c+.30*h,0,0),'jaw':(-.14-.55*c-.75*h*(1-ease(t,.5,.58)*.9),0,0)},t,.2,.4*h)
        for S,s in SS:q['upperArm'+S]=(-.1*c+.6*h,-s*.35*c+s*.6*h,s*.2*h);q['forearm'+S]=(.5*c+.8*h,0,0);q['b_forearm'+S]=(.35*c-.5*h,0,0)
        return q
    def hurt(t):k=s_(pi*t);q=idle(0);q['head']=(.35*k,.4*k,.25*k);q['jaw']=(-.7*k-.1,0,0);q['chest']=(.1*k,.25*k,0);return q
    def die(t):
        a=ease(t,.05,.6);q=tl(idle(0),0,.1);q['root']=(0,0,2.6*a);q['root.p']=(0,.25*s_(pi*a),0);q['head']=(.25*a,.1*a,0);q['jaw']=(-.8*a,0,0)
        for S,s in SS:
            for pre in('','b_'):q[pre+'upperArm'+S]=(0,0,-s*.35*a);q[pre+'forearm'+S]=(.7*a,0,0);q[pre+'hand'+S]=(.6*a,0,0)
        return q
    o.ground+=[('chest',(0,.72,.0)),('chest',(.28,.45,0)),('chest',(-.28,.45,0)),('head',(0,.70,-.6)),('spine1',(0,.8,.4))]
    o.clip('idle',4,idle);o.clip('walk',1.3,crawl(.8,.2),stride=.95);o.clip('run',.55,crawl(1.15,.45),stride=1.9);o.clip('swim',2.2,swim,ground=0,stride=2.2);o.clip('attack',1.05,attack,0,22,hitTime=.5,ground=0);o.clip('hurt',.4,hurt,0,20);o.clip('die',1.8,die,0,18)
    eyes(o,(.213,.672,-.712),.033,(.62,.22,-.75),slit=.40,pup=.70,iris=(.25,.95,.50),rim=(.05,.09,.05))
    o.focus=[((0,.53,-.66),.42,1.25)]+[((s*.21,.67,-.70),.085,1.5) for s in(-1,1)]
    o.meta=dict(eye=.7,speed=.8,runSpeed=3.6,swimSpeed=2.4,double=True,glow=[.35,1,.6],lure='lure2',frame=dict(c=[0,.45,.2],d=4.6,hd=1.7,bc=[0,.5,.1],bd=2.2));return o,dict(tris=9000,vox=.0078,wd=.06)

def weaver():
    sac=Mat((.20,.115,.085),(.055,.028,.028),.42,D(lump=(.010,7),fold=(.006,9),vein=(.004,6),pore=(.0015,90)),cav=(.02,.004,.004),vein=(.05,.008,.012),wet=.45,edge=(.30,.20,.15))
    ch=Mat((.034,.024,.022),(.012,.010,.012),.42,D(lump=(.006,16),pore=(.0025,60),crack=(.0014,30,8)),cav=(.004,.003,.003),edge=(.12,.07,.05),wet=.3)
    o=Body('weaver',2.3,[flesh((.33,.27,.235),(.17,.115,.105),.85,wet=.3,vein=(.09,.04,.08),edge=(.42,.36,.29)),ch,MEAT(1),BONE(.8),Mat((.05,.035,.03),(.02,.015,.014),.25,D(),wet=.3),Mat((1,.12,.06),(1,.05,.03),.06,D(),glow=1),Mat((.020,.016,.015),(.045,.034,.028),.72,D(fibre=(.006,60))),sac],71)
    B=o.bone;B('root',None,(0,.95,.10));B('abdomen','root',(0,1.02,.42));B('torso','root',(0,1.10,-.22));B('chest','torso',(0,1.52,-.27));B('neck','chest',(0,1.78,-.34));B('head','neck',(0,1.90,-.41));B('jaw','head',(0,1.87,-.43));B('fangR','head',(.03,1.875,-.49));B('fangL','head',(-.03,1.875,-.49))
    o.ell('root',(0,.95,.05),(.25,.135,.33),(0,0,0),.05,1);o.ell('abdomen',(0,1.10,.86),(.38,.34,.52),(.22,0,0),.06,7);o.path('abdomen',[(0,1.40,.62),(0,1.45,.95),(0,1.30,1.28)],[.05,.06,.04],.05,1);o.cone('abdomen',(0,.99,.30),(0,1.03,.5),.09,.13,.06,1);o.path('abdomen',[(0,.95,1.28),(0,.90,1.42)],[.06,.025],.03,1)
    # the sack is thin: faces press from inside
    for x,y,z,e in((.27,1.20,.72,.9),(-.30,1.10,.95,-1.1),(.10,1.38,1.02,.3)):
        n=A(x*.9,(y-1.10),(z-.86)*.6);n/=np.linalg.norm(n);c=A(x,y,z);u=np.cross(n,A(0,1,0));u/=np.linalg.norm(u);v=np.cross(u,n);o.ell('abdomen',c,(.10,.125,.10),(0,0,0),.05,7)
        for k in(-1,1):o.ell('abdomen',c+n*.10+u*k*.036+v*.03,(.024,.018,.024),(0,0,0),.012,1,1)
        o.ell('abdomen',c+n*.10-v*.045,(.026,.038,.026),(0,0,0),.012,2,1)
    for i in range(34):a,b=o.r.uniform(-1.2,1.2),o.r.uniform(-1.0,1.3);d=A(s_(a)*c_(b),c_(a)*c_(b),s_(b));p=A(0,1.10,.86)+d*A(.37,.33,.51);o.spike('abdomen',p,p+d*o.r.uniform(.05,.14)+A(0,0,.05),.0055,m=4,n=3,rings=1)
    # the person it grew out of
    o.path(['root','torso','chest'],[(0,.98,-.12),(0,1.20,-.21),(0,1.50,-.24)],[.13,.072,.115],.06,0);o.ell('chest',(0,1.55,-.25),(.145,.155,.105),(.1,0,0),.05);o.ell('torso',(0,1.28,-.30),(.075,.09,.045),(0,0,0),.05,0,1)
    for i in range(9):y=1.665-i*.045;b='chest' if i<6 else 'torso';w=.115+.035*s_(pi*i/8);[o.path(b,[(s*(.015+w*s_(a)),y-.055*a/pi*2+.015,-.25+.115*c_(a)) for a in np.linspace(.25,2.8 if i<6 else 1.8,8)],[.0095]*8,.007) for s in(-1,1)]
    # chest open down the middle, red inside
    o.ell('chest',(.0,1.50,-.36),(.035,.13,.07),(0,0,.08),.015,2,1);o.ell('chest',(0,1.49,-.29),(.03,.09,.03),(0,0,0),.015,2,2)
    for i in range(12):t=i/11;o.ell('torso' if t<.5 else 'chest',(0,1.12+.62*t,-.135-.02*t+.04*s_(pi*t)*-1),(.011,.017,.028),(-.4,0,0),.014)
    o.path(['chest','neck','head'],[(0,1.66,-.26),(0,1.78,-.32),(0,1.90,-.39)],[.06,.038,.04],.03)
    for s in(-1,1):o.path(['chest','neck','head'],[(s*.03,1.67,-.31),(s*.035,1.78,-.35),(s*.04,1.88,-.40)],[.009]*3,.009);o.path('chest',[(s*.015,1.67,-.335),(s*.09,1.695,-.31),(s*.18,1.69,-.25)],[.011,.011,.016],.014)
    # head: a woman's skull with too many eyes and fangs where the mouth was
    o.ell('head',(0,1.985,-.425),(.074,.09,.092),(0,0,0),.03);o.ell('head',(0,1.92,-.475),(.05,.05,.045),(0,0,0),.03)
    for s in(-1,1):
        for x,y,z,r in((.030,1.972,-.507,.0125),(.055,1.985,-.485,.009),(.018,2.004,-.512,.007),(.040,2.012,-.498,.006),(.060,2.008,-.474,.005)):o.ell('head',(s*x,y,z-.004),(r*1.35,r*1.2,r*1.2),(0,0,0),.006,1,1);o.ell('head',(s*x,y,z+.004),(r,r,r),(0,0,0),.0005,5 if r>.008 else 4,2)
        o.path('head',[(s*.066,1.945,-.47),(s*.055,1.91,-.485)],[.015,.012],.016);b='fangR' if s>0 else 'fangL';o.path(b,[(s*.028,1.895,-.485),(s*.045,1.86,-.52),(s*.042,1.82,-.535)],[.022,.02,.013],.008,1,2);o.spike(b,(s*.042,1.828,-.533),(s*.016,1.755,-.515),.011,m=4,n=6,bend=(s*.12,0,-.05))
        o.path('head',[(s*.05,1.885,-.47),(s*.07,1.84,-.50),(s*.055,1.79,-.53)],[.008,.007,.004],.006,1,2)
    o.ell('head',(0,1.885,-.515),(.036,.028,.05),(0,0,0),.01,2,1);teeth(o,'head',[(.030*s_(a),1.905,-.478-.03*c_(a)) for a in np.linspace(-1.1,1.1,7)],(0,-1,0),.02,.004,3,.3)
    o.ell('head',(0,2.015,-.405),(.078,.072,.088),(0,0,0),.02,6)
    for i in range(30):
        a=(-2.5+5*i/29)+pi+o.r.normal(0,.09) if i<24 else o.r.uniform(-1.1,1.1);x,z=s_(a),-c_(a)*-1;x,z=s_(a),c_(a)*-1;p0=A(.058*x,2.055-.02*abs(x)+o.r.uniform(-.02,.012),-.405+.066*z);l=o.r.uniform(.12,.52) if i<24 else o.r.uniform(.18,.34);t_=A(-z,0,x);w=o.r.uniform(.006,.015);q=o.r.normal(0,.022,3);f=1.35 if i>=24 else 1.12;cs=[p0,A(.072*x*f,1.99,-.41+.082*z*f),A(.078*x*f+q[0]*.5,1.97-l*.5,-.40+.085*z*f+.02),A(.07*x*f+q[0],1.95-l,-.38+.08*z*f+q[2]+.03)]
        o.sheet([[c-t_*w*k,c+A(x,0,z)*.003,c+t_*w*k] for c,k in zip(cs,(1.2,1.1,.8,.12))],[[('head',1)]]*2+[[('head',.8),('chest',.2)],[('head',.45),('chest',.55)]],6)
    for S,s in SS:
        u,f,h=arm_(o,S,s,'chest',(s*.195,1.675,-.24),(s*.30,1.36,-.20),(s*.27,1.10,-.42),.025);wr=o.pos[h]
        for i in range(4):x=(i-1.5)*.017;a=wr+A(x,-.055,-.05);n=B(f'f{i}{S}',h,a);o.cone(h,wr,a,.011,.0095,.01);finger(o,h,[f'f{i}{S}'],[a,a+A(x*.5,-.05,-.03),a+A(x*.6,-.10,-.035),a+A(x*.5,-.14,-.015)],.0082,.005,0,.05,4,None,(0,0,.4))
        o.path(h,[wr+A(-s*.02,-.02,-.02),wr+A(-s*.045,-.05,-.05),wr+A(-s*.05,-.09,-.06)],[.010,.008,.006],.006)
        for i,(an,ln,hh) in enumerate(((.62,1.15,1),(1.25,1.0,.95),(1.85,1.05,.95),(2.5,1.35,1.05))):
            dx,dz=s_(an)*s,-c_(an);c0=A(s*.20*s_(an)+s*.03,.95,.05+.26*dz);j=c0+A(dx*ln*.42,.62*hh,dz*ln*.42);k=c0+A(dx*ln*.95,-.10,dz*ln*.95);e=A(c0[0]+dx*ln*1.12,.0,c0[2]+dz*ln*1.12);a,b,c=f'legA{i}{S}',f'legB{i}{S}',f'legC{i}{S}';B(a,'root',c0);B(b,a,j);B(c,b,k)
            o.ell('root',c0,(.055,.055,.055),(0,0,0),.03,1);o.path(a,[c0,lerp(c0,j,.4),j],[.036,.045,.030],.02,1);o.ell(a,j,(.036,.036,.036),(0,0,0),.012,1);o.path(b,[j,lerp(j,k,.35),k],[.030,.034,.020],.016,1);o.ell(b,k,(.025,.025,.025),(0,0,0),.01,1);o.path(c,[k,lerp(k,e,.6)],[.019,.013],.01,1);o.spike(c,lerp(k,e,.5),e,.014,m=4,n=6);o.ground.append((c,e))
            for q in range(6):t=(q+.5)/6;p=lerp(j,k,t);d=A(-dz,0,dx)*(1 if q%2 else -1);o.spike(b,p,p+d*.075+A(dx*.03,.02,dz*.03),.006,m=4,n=3,rings=1)
    o.cap('root',(0,.95,-.12),(0,.95,.25),.20,.8);o.cap('abdomen',(0,1.10,.62),(0,1.10,1.1),.33,1.3);o.cap('chest',(0,1.42,-.25),(0,1.62,-.25),.13,1);o.cap('torso',(0,1.05,-.18),(0,1.35,-.22),.10,1);o.cap('head',(0,1.93,-.44),(0,2.0,-.43),.095,2.6)
    for S,_ in SS:
        o.cap('upperArm'+S,o.pos['upperArm'+S],o.pos['forearm'+S],.04,.5)
        for i in range(4):o.cap(f'legA{i}{S}',o.pos[f'legA{i}{S}'],o.pos[f'legB{i}{S}'],.055,.35,'leg');o.cap(f'legB{i}{S}',o.pos[f'legB{i}{S}'],o.pos[f'legC{i}{S}'],.045,.35,'leg')
    LA=(.62,1.25,1.85,2.5)
    def leg(q,i,S,s,sw,li): # sw: round the vertical, li: lift, about the axis across the leg
        an=LA[i];ax=(c_(an)*1,0,s*s_(an)*1);ax=(-c_(an)*0+0,0,0);d=(s_(an)*s,0,-c_(an));n=(d[2],0,-d[0]) # turning about n by -k lifts
        def tw(k):return(-n[0]*k,0,-n[2]*k)
        a=tw(li);q[f'legA{i}{S}']=(a[0],sw,a[2]);b=tw(-li*1.1);q[f'legB{i}{S}']=(b[0],0,b[2])
    def body(t,br=.03):
        w=s_(TAU*t);q={'root':(0,0,0),'abdomen':(.05*w,.04*s_(TAU*t+1),0),'torso':(-.08+.02*w,.04*w,0),'chest':(-.05+.02*w,.06*w,0),'neck':(-.1,0,0),'head':(.05,.15*s_(TAU*t+.8),.25+.12*s_(TAU*t)),'fangR':(-.15*max(0,s_(3*TAU*t)),0,.12*s_(2*TAU*t)),'fangL':(-.15*max(0,s_(3*TAU*t)),0,-.12*s_(2*TAU*t))}
        for S,s in SS:q['upperArm'+S]=(.15+.06*s_(TAU*t+s),0,s*.12);q['forearm'+S]=(.35+.1*w,0,0);[q.__setitem__(f'f{i}{S}',(.25+.2*s_(TAU*t*2+i),0,0)) for i in range(4)]
        return q
    def idle(t):
        q=body(t)
        for S,s in SS:
            for i in range(4):leg(q,i,S,s,0,.03*s_(TAU*t+i+s))
        return q
    def gait(am,li,ln):
        def f(t):
            q=body(t);q['root']=(-ln,.04*s_(TAU*t),.03*s_(TAU*t));q['torso']=(-.08-ln,0,0);q['head']=(.05+ln,.1*s_(TAU*t),.2)
            for S,s in SS:
                for i in range(4):a=TAU*(t+(0 if(i+(s>0))%2 else .5)+i*.03);leg(q,i,S,s,s*am*s_(a)*(1 if i<2 else 1),li*max(0,c_(a)))
            return q
        return f
    def attack(t):
        c=ease(t,0,.4)*(1-ease(t,.42,.54));h=ease(t,.42,.54)*(1-ease(t,.68,1));q=body(0);q['root']=(.30*c-.18*h,0,0);q['root.p']=(0,.10*c,.10*c-.30*h);q['torso']=(.15*c-.45*h,0,0);q['chest']=(.25*c-.3*h,0,0);q['head']=(.2*c+.5*h,0,.25*(1-c-h));q['fangR']=(.2*c,0,.5*c);q['fangL']=(.2*c,0,-.5*c)
        for S,s in SS:
            q['upperArm'+S]=(.15+.9*c+1.3*h,0,s*(.7*c+.1));q['forearm'+S]=(.35+.3*c-.1*h,0,0)
            for i in range(4):leg(q,i,S,s,0,(1.0*c-.25*h) if i==0 else(.35*c if i==1 else -.05*c))
        return q
    def hurt(t):
        k=s_(pi*t);q=body(0);q['root']=(.12*k,.2*k,.08*k);q['chest']=(.35*k,.3*k,0);q['head']=(.3*k,-.5*k,.3)
        for S,s in SS:
            for i in range(4):leg(q,i,S,s,0,.3*k*(i%2))
        return q
    def die(t):
        a=ease(t,.0,.35);b=ease(t,.3,.85);q=body(0);q['root']=(.1*a,.2*b,2.75*b);q['root.p']=(0,.35*s_(pi*b),0);q['torso']=(.3*a-.2*b,0,0);q['chest']=(.4*b,0,0);q['head']=(.7*b,0,.3)
        for S,s in SS:
            q['upperArm'+S]=(.2,0,s*.6*b)
            for i in range(4):an=LA[i];n=(-c_(an),0,-s_(an)*s);k=.5*b;q[f'legA{i}{S}']=(-n[0]*k,0,-n[2]*k);k=-1.35*b+.1*i*b;q[f'legB{i}{S}']=(-n[0]*k,0,-n[2]*k);k=-1.0*b;q[f'legC{i}{S}']=(-n[0]*k,0,-n[2]*k)
        return q
    o.ground+=[('abdomen',(0,1.44,.86)),('chest',(0,1.55,-.12)),('head',(0,2.08,-.42)),('root',(0,1.1,.1)),('abdomen',(.38,1.1,.86)),('abdomen',(-.38,1.1,.86)),('abdomen',(0,.76,.86))]
    o.clip('idle',3.6,idle);o.clip('walk',.9,gait(.24,.38,.02),stride=1.25);o.clip('run',.46,gait(.36,.5,.08),stride=2.3);o.clip('attack',1.0,attack,0,22,hitTime=.54);o.clip('hurt',.4,hurt,0,20);o.clip('die',1.7,die,0,20)
    o.meta=dict(eye=1.98,speed=1.35,runSpeed=5.2,climbs=True,double=True,glow=[1,.12,.06],frame=dict(c=[0,1.0,.2],d=4.9,hd=1.0,bc=[0,1.35,-.2],bd=2.2));return o,dict(tris=9200,vox=.0068,wd=.05)

def watcher():
    o=Body('watcher',2.4,[flesh((.24,.12,.13),(.10,.045,.065),1.1,wet=.55,rough=.42,vein=(.05,.01,.05),edge=(.36,.22,.20),d=dict(lump=(.012,10),fold=(.005,18))),flesh((.10,.05,.07),(.035,.02,.035),1,wet=.7,rough=.35),MEAT(1),BONE(.8),Mat((.55,.50,.42),(.44,.36,.30),.05,D(),wet=0,vein=(.42,.03,.03)),Mat((1,.6,.2),(1,.5,.1),.05,D(),glow=1),Mat((.05,.02,.03),(.02,.01,.02),.3,D()),flesh((.15,.02,.02),(.06,.008,.012),1.3,wet=.7,rough=.3)],83)
    B=o.bone;C=A(0,1.55,0);B('root',None,C);B('head','root',C+A(0,0,-.05));B('lidU','head',C+A(0,.02,-.22));B('lidD','head',C+A(0,-.02,-.22));B('core','root',C+A(0,.05,.12))
    o.ell('root',C+A(0,.02,.10),(.44,.42,.42),(0,0,0),.08);o.ell('root',C+A(.14,.30,.16),(.27,.27,.28),(0,0,.3),.05);o.ell('root',C+A(-.24,.20,.10),(.22,.27,.26),(0,0,.4),.05);o.ell('root',C+A(.30,-.06,.18),(.22,.26,.26),(0,0,.4),.05);o.ell('root',C+A(-.16,-.16,.16),(.30,.28,.32),(0,0,0),.08);o.ell('root',C+A(0,-.36,.12),(.26,.20,.24),(0,0,0),.08,1)
    for i in range(18):a,b=o.r.uniform(-pi,pi),o.r.uniform(-1.1,1.2);d=A(s_(a)*c_(b),s_(b),c_(a)*c_(b));
    EY=[] # centre, radius, gaze
    ce=C+A(0,.02,-.20);R0=.245;o.ell('head',ce,(R0+.055,R0+.05,R0*.95),(0,0,0),.05);o.ell('head',ce+A(0,0,-.16),(R0*.93,R0*.80,.20),(0,0,0),.03,2,1);o.ell('head',ce,(R0,)*3,(0,0,0),.002,4,2);EY.append((ce,R0,A(0,0,-1)))
    for s,b in((1,'lidU'),(-1,'lidD')):o.path(b,[ce+A((R0+.02)*s_(a),s*(.075+.115*c_(a)*1.05),-(R0+.012)*c_(a)*.93-.01) for a in np.linspace(-1.35,1.35,11)],[.022+.018*c_(a) for a in np.linspace(-1.35,1.35,11)],.03,0,2)
    for s,b in((1,'lidU'),(-1,'lidD')):
        for a in np.linspace(-1.15,1.15,13):p=ce+A((R0+.03)*s_(a),s*(.085+.10*c_(a)),-(R0+.03)*c_(a)*.93);o.spike(b,p,p+A(.05*s_(a),s*o.r.uniform(.05,.10),-.055),.007,m=3,n=4,rings=2)
    # many lesser eyes all over it
    k=0;L0=[]
    while k<24:
        a,b=o.r.uniform(-pi,pi),o.r.uniform(-.9,1.25);d=A(s_(a)*c_(b),s_(b),-c_(a)*c_(b));p=C+A(0,.03,.10)+d*A(.45,.46,.43)
        if np.linalg.norm(p-ce)<.36 or any(np.linalg.norm(p-q)<.155 for q in L0):continue
        L0.append(p);r=o.r.uniform(.028,.066)*(1.5 if k in(2,9) else 1);g=d+A(0,0,-.35);g/=np.linalg.norm(g);k+=1;b_='root';o.ell(b_,p,(r*1.55,)*3,(0,0,0),.045);o.ell(b_,p+d*r*.75,(r*1.12,)*3,(0,0,0),.012,2,1);c=p+d*r*.48;o.ell(b_,c,(r,)*3,(0,0,0),.002,4,2);EY.append((c,r,g))
    # two large ones that crowd the first
    for c,r in((C+A(.27,.31,-.17),.125),(C+A(-.30,.22,-.18),.10)):
        g=A(c[0]-C[0],(c[1]-C[1])*.6,-.75);g/=np.linalg.norm(g);o.ell('root',c-g*r*.35,(r*1.5,)*3,(0,0,0),.05);o.ell('root',c+g*r*.75,(r*1.05,r*.92,r*1.05),(0,0,0),.015,2,1);o.ell('root',c,(r,)*3,(0,0,0),.002,4,2);EY.append((c,r,g))
    # torn cords that rise from the top like roots
    for i,(x,z,l) in enumerate(((.05,.10,.55),(-.16,.02,.42),(.22,.16,.48),(-.04,.26,.62),(.32,.02,.30))):
        b0=C+A(x,.44,z);n=B(f's{i}','root',b0);m_=b0+A(x*.3+.04*(-1)**i,l*.55,.05);n2=B(f'e{i}',f's{i}',m_);e=b0+A(x*.9-.06*(-1)**i,l,.02+.15*(i%2));o.path([f's{i}',f's{i}',f'e{i}',f'e{i}'],[b0-A(0,.06,0),b0+A(0,.08,0),m_,e],[.055,.034,.018,.004],.04,7)
        for q in(-1,1):o.path(f'e{i}',[m_,m_+A(q*.05,l*.22,.03),m_+A(q*.04,l*.36,-.03)],[.011,.008,.002],.012,7)
    # mouths underneath, tentacles
    o.ell('root',C+A(.02,-.33,-.17),(.12,.055,.10),(0,0,.25),.02,2,1);teeth(o,'root',[C+A(.02+.10*s_(a),-.30+.035*c_(a)+.025*s_(a),-.20-.05*abs(c_(a))) for a in np.linspace(-1.4,1.4,9)],(0,-1,-.2),.05,.008,3,.4);teeth(o,'root',[C+A(.02+.10*s_(a),-.36-.03*c_(a)+.025*s_(a),-.19-.05*abs(c_(a))) for a in np.linspace(-1.4,1.4,9)],(0,1,-.2),.05,.008,3,.4)
    N=7
    for i in range(N):
        a=TAU*i/N+.3;x,z=s_(a),c_(a);L_=[1.25,.85,1.05,1.32,.8,1.0,1.15][i];pts=[C+A(.20*x,-.36,.10+.18*z)];par='root'
        for j in range(1,5):t=j/4;pts.append(C+A((.20+.16*s_(t*2.4))*x+.05*s_(5*t+i),-.36-L_*t,.10+(.18+.16*s_(t*2.4))*z+.05*c_(4*t+i)))
        for j in range(4):B(f't{i}{j}',par,pts[j]);par=f't{i}{j}'
        bs=[f't{i}{min(3,j)}' for j in range(5)];r=[.075,.048,.032,.019,.005];o.path(bs,pts,r,.03,1)
        for j in range(4):
            for q in np.linspace(.1,.9,4 if j<3 else 2):p=lerp(pts[j],pts[j+1],q);rr=r[j]*(1-q)+r[j+1]*q;d=A(-x,.0,-z);o.ell(bs[j],p+d*rr*.85,(rr*.42,rr*.42,rr*.42),(0,0,0),.006,0);o.ell(bs[j],p+d*rr*1.22,(rr*.22,)*3,(0,0,0),.004,2,1)
    def paint(P,ND,MT,ao,tt,ex,col,ro,gl,nz):
        for c,r,g in EY:
            d=P-c;l=np.linalg.norm(d,axis=1);on=(np.abs(l-r)<r*.10+.002)&(MT[:,4]>.5);v=d[on]/l[on][:,None];ca=(v*g).sum(1);an=np.arccos(np.clip(ca,-1,1));big=r>.2;ir=.50 if big else .62;pu=.055 if big else .12
            # a slit pupil in a ring of fibres
            u=np.cross(g,A(0,1,0));u/=np.linalg.norm(u)+1e-9;w=np.cross(u,g);x=(v*u).sum(1);y=(v*w).sum(1);th=np.arctan2(y,x);fib=.5+.5*np.sin(th*46+4*np.sin(th*7))*np.sin(th*17+1);iris=np.clip((ir-an)/.035,0,1);slit=np.clip(1.4-np.sqrt((x/(pu if big else .16))**2+(y/(.40 if big else .45))**2),0,.4)/.4;slit=np.clip(slit,0,1);lim=np.exp(-((an-ir)/.05)**2)
            ic=(A(.62,.20,.02)*(1-fib[:,None]*.65)+A(.35,.06,.01)*fib[:,None]*.5)*(1.25-an[:,None]/ir*.75);c0=col[on];c0=c0*(1-iris[:,None])+ic*iris[:,None];c0=c0*(1-slit[:,None])+A(.002,.001,.001)*slit[:,None];c0*=(1-.75*lim)[:,None];blood=np.clip((an-ir)/.6,0,1)*np.clip((an-ir)*5,0,1);c0=c0*(1-blood[:,None]*.45)+A(.30,.02,.015)*blood[:,None]*.45;col[on]=c0;gl[on]=iris*(1-slit)*(.06+.12*(1-fib))*(1 if big else .8);ro[on]=.05
    o.paint=paint
    o.cap('head',ce+A(0,0,-.02),ce+A(0,0,.02),.27,2.6,'eye');o.cap('root',C+A(0,-.1,.14),C+A(0,.2,.14),.42,.9)
    for i in range(N):o.cap(f't{i}0',o.pos[f't{i}0'],o.pos[f't{i}2'],.07,.3,'tentacle')
    def tent(q,t,am,tr=0,gr=0):
        for i in range(N):
            a=TAU*i/N+.3
            for j in range(4):w=s_(TAU*t-j*.9-i*1.3);q[f't{i}{j}']=(am*w*c_(a)+tr*(.5+.2*j)*-1+gr*(1.1 if j==0 else -.35),0,am*c_(TAU*t-j*.9-i*1.3)*.7)
        for i in range(5):q[f's{i}']=(.12*s_(TAU*t+i),0,.12*s_(TAU*t+i*2.1));q[f'e{i}']=(.2*s_(TAU*t*2+i*1.7),.4*s_(TAU*t+i*2.3),0)
        return q
    def base(t,lid=0):
        w=s_(TAU*t);bl=max(0,1-abs((t-.62)/.03)) ;return{'root.p':(.05*s_(TAU*t+1),.10*w,0),'root':(.04*w,.06*s_(TAU*t+.4),.05*w),'head':(.05*s_(TAU*t*2),.10*s_(TAU*t+2),0),'lidU':(-.55*bl+lid,0,0),'lidD':(.55*bl-lid,0,0)}
    def attack(t):
        c=ease(t,0,.45)*(1-ease(t,.47,.58));h=ease(t,.47,.6)*(1-ease(t,.72,1));q=tent(base(0),t,.12,-.5*c,1.3*h);q['root']=(.35*c-.15*h,0,0);q['root.p']=(0,.15*c,.2*c-.5*h);q['lidU']=(.30*max(c,h),0,0);q['lidD']=(-.30*max(c,h),0,0);return q
    def hurt(t):k=s_(pi*t);q=tent(base(0),t,.3);q['root']=(.3*k,.4*k,.3*k);q['lidU']=(-.6*k,0,0);q['lidD']=(.6*k,0,0);return q
    def die(t):
        a=ease(t,0,.3);b=ease(t,.25,.8)**2;q=tent(base(0),t*.5,.3*(1-b));q['root']=(.3*a*(1-b),.5*b,.9*b);q['root.p']=(0,.1*a-1.10*b,0);q['lidU']=(-.25*b,0,0);q['lidD']=(.2*b,0,0)
        for i in range(N):a=TAU*i/N+.3;q[f't{i}0']=(-1.45*b*c_(a)*1,0,1.45*b*s_(a))
        return q
    o.clip('idle',5,lambda t:tent(base(t),t,.16));o.clip('walk',3,lambda t:tent(dict(base(t),root=(-.18,0,.06*s_(TAU*t))),t,.16,.35),stride=2.4);o.clip('run',1.6,lambda t:tent(dict(base(t,.1),root=(-.35,0,.08*s_(TAU*t))),t,.18,.7),stride=3.2);o.clip('attack',1.5,attack,0,18,hitTime=.88);o.clip('hurt',.5,hurt,0,20);o.clip('die',2.2,die,0,18)
    o.meta=dict(eye=1.55,speed=.9,runSpeed=2.6,floats=True,glow=[1,.55,.15],frame=dict(c=[0,1.25,0],d=4.6,hc=[0,1.6,0],hd=1.9,bc=[0,.9,0],bd=2.2));return o,dict(tris=9400,vox=.0082,wd=.06)

def leviathan():
    sk=Mat((.030,.045,.050),(.012,.018,.024),.44,D(lump=(.030,2.2),fold=(.016,5),pore=(.005,26),crack=(.004,13,6),fibre=(.012,5)),cav=(.003,.005,.006),edge=(.10,.13,.12),wet=.7,vein=(.02,.07,.07))
    o=Body('leviathan',4.2,[sk,Mat((.30,.31,.26),(.17,.19,.17),.3,D(lump=(.012,5),fold=(.020,5)),cav=(.05,.05,.045),wet=.6),MEAT(2.6),BONE(2),Mat((.50,.47,.36),(.26,.23,.14),.15,D(lump=(.004,20)),wet=.4),Mat((.2,1,.85),(.1,.8,1),.1,D(),glow=1),Mat((.035,.055,.058),(.10,.045,.035),.25,D(fibre=(.012,18)),wet=.6)],91)
    B=o.bone;n=13;Z=lambda i:-3.2+i*.92;P=[A(0,0,Z(i)) for i in range(n+1)];B('root',None,P[6]);names={6:'root'}
    for i in range(5,0,-1):B(f'n{i}',names[i+1],P[i]);names[i]=f'n{i}'
    for i in range(7,n+1):B(f't{i}',names[i-1],P[i]);names[i]=f't{i}'
    B('head','n1',(0,.02,-3.05));B('jaw','head',(0,-.10,-3.0))
    rad=[.40,.46,.50,.53,.55,.55,.53,.50,.45,.39,.32,.25,.17,.07]
    # a cone from the joint i to i+1 belongs to the bone that starts at i counted from the root outwards
    def owner(i):return names[i+1] if i<6 else names[i]
    for i in range(1,n):o.cone(owner(i),P[i],P[i+1],rad[i],rad[i+1],.05,0,(1,0,0),.80,None)
    o.cone('n1',P[1],(0,0,-3.0),rad[1],.40,.08,0,(1,0,0),.85)
    for i in range(1,12):o.cone(owner(i),P[i]+A(0,-rad[i]*.42,0),P[i+1]+A(0,-rad[i+1]*.42,0),rad[i]*.68,rad[i+1]*.68,.06,1,(1,0,0),.85)
    # head: long, flat, jaws like a gulper with hooked teeth
    o.path('head',[(0,.10,-3.0),(0,.14,-3.45),(0,.05,-3.95),(0,-.02,-4.38)],[.38,.31,.22,.13],.12,0,0,1.1,(1,0,0));o.path('head',[(-.30,.0,-3.1),(-.25,-.03,-3.7),(-.10,-.05,-4.38),(.10,-.05,-4.38),(.25,-.03,-3.7),(.30,.0,-3.1)],[.10,.075,.06,.06,.075,.10],.08)
    o.path('jaw',[(-.31,-.13,-3.0),(-.27,-.26,-3.6),(-.13,-.24,-4.22),(0,-.23,-4.32),(.13,-.24,-4.22),(.27,-.26,-3.6),(.31,-.13,-3.0)],[.12,.095,.07,.065,.07,.095,.12],.07);o.ell('jaw',(0,-.32,-3.5),(.24,.10,.62),(.08,0,0),.10,1);o.ell('jaw',(0,-.21,-3.55),(.13,.05,.45),(.05,0,0),.05,2)
    o.ell('head',(0,-.115,-3.75),(.215,.075,.72),(.02,0,0),.03,2,1);o.ell('head',(0,-.10,-3.05),(.17,.12,.35),(0,0,0),.05,2,1)
    for s in(-1,1):
        z=np.linspace(-3.3,-4.36,14);teeth(o,'head',[(s*np.interp(q,[-4.4,-3.7,-3.2],[.085,.225,.27]),-.085,q) for q in z],(s*.10,-1,.25),.19,.026,4,.5,(0,0,-.12),6);z=np.linspace(-3.35,-4.26,13);teeth(o,'jaw',[(s*np.interp(q,[-4.3,-3.6,-3.2],[.08,.255,.29]),-.20,q) for q in z],(s*.05,1,.30),.21,.027,4,.5,(0,0,-.12),6)
        o.ell('head',(s*.235,.22,-3.62),(.085,.075,.12),(0,s*.25,0),.05);o.ell('head',(s*.265,.215,-3.66),(.052,.048,.07),(0,s*.3,0),.02,2,1);o.ell('head',(s*.247,.215,-3.655),(.046,.046,.046),(0,0,0),.003,5,2);o.path('head',[(s*.18,.30,-3.80),(s*.27,.305,-3.64),(s*.25,.25,-3.45)],[.028,.04,.03],.03)
        o.ell('head',(s*.05,.095,-4.36),(.018,.02,.05),(0,0,0),.012,2,1)
        for i in range(5):z=-2.72+i*.13;o.path('n1',[(s*.24,.24,z),(s*.37,.02,z-.06),(s*.26,-.26,z)],[.02,.034,.02],.03);o.ell('n1',(s*.37,.0,z+.055),(.07,.22,.022),(0,0,0),.02,2,1)
        # whiskers, a frill of rays with skin, lights along the side
        for i,(y,z) in enumerate(((-.18,-3.95),(-.24,-3.5))):o.spike('jaw',(s*.2,y+.02,z),(s*.46,y-.55,z+.42),.024,m=0,n=5,rings=6,bend=(s*.12,-.02,-.05))
        R=[];
        for i in range(7):a=1.35-i*.42;d=A(s*c_(a),s_(a),.0);b0=A(0,.0,-2.95)+d*.36;e=b0+d*(.55-.05*abs(i-2))+A(0,0,.62);R.append([b0,lerp(b0,e,.5)+d*.05,e-(e-b0)*(.0 if 1 else 0)]);o.spike('head',b0-d*.05,e+(e-b0)*.12,.026,m=0,n=5,rings=3,bend=tuple(d*.08))
        R2=[]
        for i in range(13):
            j=i//2;R2.append(R[j] if i%2==0 else [lerp(R[j][k],R[j+1][k],.5)*1.0-(A(0,0,.10*k) if k==2 else A(0,0,.0))-(A(0,0,0)) for k in range(3)])
        o.sheet(R2,[[('head',1)]]*13,6)
        for i in range(24):z=-2.2+i*.36;r=np.interp(z,[Z(k) for k in range(n+1)],rad);b=owner(int(np.clip((z+3.2)/.92,1,n-1)));o.ell(b,(s*r*.80*.985,.06+.05*s_(i*1.3),z),(.018,.030+.012*(i%3==0),.040),(0,0,0),.008,5)
        o.sheet([[(s*.40,-.08,-1.95),(s*.40,-.10,-1.55)],[(s*.75,-.25,-1.72),(s*.66,-.24,-1.25)],[(s*1.05,-.38,-1.35),(s*.80,-.34,-1.0)],[(s*1.18,-.44,-.98),(s*1.1,-.42,-.90)]],[[(names[2],1)]]*4,6)
    # crest down the whole back and a fin round the tail
    R=[];bs=[]
    for i in range(44):z=-2.5+i*.255;r=np.interp(z,[Z(k) for k in range(n+1)],rad);h=(.30 if i%2==0 else .19)*min(1,(i+2)/6)*(1+.25*(z>5));k=int(np.clip((z+3.2)/.92,1,n));b=owner(min(k,n-1)) if z<Z(n) else names[n];R.append([A(0,r*.92,z),A(0,r+h*.55,z+h*.35),A(0,r+h,z+h*.8)]);bs.append([(b,1)]);(i%2==0) and o.spike(b,(0,r*.9,z),(0,r+h*1.12,z+h*.9),.022,m=0,n=4,rings=2)
    o.sheet(R,bs,6);R=[];bs=[]
    for i in range(12):z=5.6+i*.30;r=np.interp(z,[Z(k) for k in range(n+1)],rad);h=.26+.05*(i%2);k=int(np.clip((z+3.2)/.92,1,n));R.append([A(0,-r*.9,z),A(0,-r-h*(1 if i<10 else .5),z+.12)]);bs.append([(owner(min(k,n-1)),1)])
    o.sheet(R,bs,6)
    for i in range(1,n):o.cap(owner(i),P[i],P[i+1],max(.12,rad[i]*.9),1 if i<7 else .6,'body')
    o.cap('head',(0,.10,-3.1),(0,.03,-4.2),.27,2.4);o.cap('jaw',(0,-.26,-3.1),(0,-.25,-4.1),.17,1.2)
    NK=['n5','n4','n3','n2','n1'];TL=[f't{i}' for i in range(7,n+1)]
    def wave(q,t,am,k=.75):
        for i,b in enumerate(NK):q[b]=(q.get(b,(0,0,0))[0],q.get(b,(0,0,0))[1]+am*.6*s_(TAU*t+i*k),0)
        for i,b in enumerate(TL):q[b]=(0,am*s_(TAU*t-i*k-.4)*(1+.06*i),0)
        return q
    def swim(am):
        def f(t):return wave({'root.p':(0,-.30+.06*s_(TAU*t),0),'root':(0,am*.5*s_(TAU*t),0),'head':(0,-am*.8*s_(TAU*t+3.4),0),'jaw':(-.08-.05*s_(TAU*t),0,0)},t,am)
        return f
    # raised: the neck stands out of the water, the rest lies under it
    def up(k,t,hd=0,jw=.12,lean=0,sw=.10):
        w=s_(TAU*t);q={'root.p':(0,-.45-.55*k,1.6*k),'root':(.30*k,0,0),'n5':(.42*k,.0,0),'n4':(.45*k,sw*w*k,0),'n3':(.32*k-lean*.3,sw*s_(TAU*t-.5)*k,0),'n2':(-.10*k-lean*.6,sw*s_(TAU*t-1)*k,0),'n1':(-.55*k-lean*.5,sw*s_(TAU*t-1.5)*k,0),'head':(-.85*k+hd,.12*s_(TAU*t+1),.06*w),'jaw':(-jw-.06*w,0,0)}
        for i,b in enumerate(TL):q[b]=((-.30*k if i==0 else -.03*k),.22*s_(TAU*t-i*.7),0)
        return q
    def attack(t):
        c=ease(t,0,.42)*(1-ease(t,.44,.54));h=ease(t,.44,.55)*(1-ease(t,.68,1));q=up(1,0,.25*c+.25*h,.12+.55*c+.75*h*(1-ease(t,.55,.62)*.8),-.35*c+1.0*h);q['root.p']=(0,-1.0+.15*c-.1*h,1.6+.5*c-1.7*h);return q
    def hurt(t):k=s_(pi*t);q=up(1,0,.4*k,.12+.7*k,-.3*k);q['n3']=(q['n3'][0],.35*k,0);q['n1']=(q['n1'][0],-.4*k,0);return q
    def die(t):
        a=ease(t,0,.3);b=ease(t,.28,.75)**1.4;d=ease(t,.7,1);q=up(1-b,0,.5*a*(1-b),.12+.8*a*(1-.5*b),-.4*a+.3*b);q['root']=(q['root'][0],0,2.2*b);p=q['root.p'];q['root.p']=(0,p[1]+.35*b-1.6*d,p[2]);return q
    o.clip('swim',2.6,swim(.20),stride=5);o.clip('walk',2.6,swim(.20),stride=5);o.clip('run',1.3,swim(.26),stride=6);o.clip('idle',4.5,lambda t:up(1,t));o.clip('rise',1.6,lambda t:up(ease(t,.1,.8),t*.5,.35*s_(pi*ease(t,.2,1)),.12+.6*s_(pi*ease(t,.45,1)),-.3*s_(pi*ease(t,.4,1))),0,18);o.clip('attack',1.6,attack,0,20,hitTime=.85);o.clip('hurt',.6,hurt,0,18);o.clip('die',3.4,die,0,14)
    o.meta=dict(eye=3.4,speed=2.4,runSpeed=5.5,swimSpeed=4.5,water=True,double=True,glow=[.15,1,.85],frame=dict(c=[0,1.5,0],d=11,hd=3.4,bc=[0,1.5,0],bd=5));return o,dict(tris=9600,vox=.021,tex=2048,wd=.30,far=650)
