# python3 -I tools/creatures/zombie.py <unzipped blender_people3> <out>
# The dead of the shadow realm, out of the made-up heads and the clothes of the first townspeople (never the friends' heads):
# skin gone grey, eyes sunk, clothes torn and dirty. Two of them. Then: KINDS=zombie,zombie2 python3 tools/creatures/pack.py <out>
import sys,json,os
import numpy as np
from PIL import Image,ImageFilter
src,out=sys.argv[1:3];os.makedirs(out,exist_ok=True);rng=np.random.default_rng(7)
J=json.load(open(f'{src}/person_near.json'));F=json.load(open(f'{src}/person_far.json'))
S=['R','L'];W,H,T=2048,1536,1024
im=lambda n,t,mode='RGB',size=(T,T):np.asarray(Image.open(f'{src}/person_{n}_{t}.webp').convert(mode).resize(size,Image.LANCZOS)).astype(np.float32)/255
BONES=[('root',None,'hips'),('chest','root','chest'),('head','chest','head')]+[(a+s,b+(s if b!='chest' and b!='root' else ''),a+s) for s in S for a,b in(('upperArm','chest'),('forearm','upperArm'),('hand','forearm'),('thigh','root'),('shin','thigh'),('foot','shin'))]
off={b:J['rig'][r]['offset'] for b,_,r in BONES};par={b:p for b,p,_ in BONES};ids={b:i for i,(b,_,_) in enumerate(BONES)}
def at(b):
    p=np.zeros(3)
    while b:p=p+off[b];b=par[b]
    return p
def look(head,hair,arms,legs):
    L=[('hips','root'),('chest','chest'),(head,'head'),(hair,'head')]
    for s in S:
        L+=[(('upperArmShort' if arms else 'upperArm')+s,'upperArm'+s),(('forearmBare' if arms else 'forearm')+s,'forearm'+s),('hand'+s,'hand'+s),(('thighShort' if legs else 'thigh')+s,'thigh'+s),(('shinBare' if legs else 'shin')+s,'shin'+s),(('footLow' if legs else 'foot')+s,'foot'+s)]
    return L
def sheet(p):return 2 if p.startswith('hair') else 1 if p.startswith(('head','hand')) else 0
def uv(p,t):
    t=np.reshape(t,(-1,2)).copy();s=sheet(p);x=t[:,0]*.5+(.5 if s==1 else 0);y=t[:,1]
    return np.stack([x,1-(1-y)*T/H if s<2 else y*512/H],1)
def mesh(M,L):
    P,N,U,C,I,B=[],[],[],[],[],[];n=0
    for p,b in L:
        m=M['parts'].get(p)
        if not m:continue
        q=np.reshape(m['position'],(-1,3));k=len(q);P.append(q+at(b));N.append(np.reshape(m['normal'],(-1,3)));U.append(uv(p,m['uv']));C.append(np.reshape(m['color'],(k,-1))[:,:1]);I.append(np.array(m['index'])+n);B+=[ids[b]]*k;n+=k
    return[np.concatenate(a) for a in(P,N,U,C,I)]+[np.array(B)]
def noise(P,f,seed): # smooth noise in space
    r=np.random.default_rng(seed);g=r.random((32,32,32)).astype(np.float32);q=P*f;i=np.floor(q).astype(int);t=q-i;t=t*t*(3-2*t);s=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):s=s+g[(i[...,0]+a)%32,(i[...,1]+b)%32,(i[...,2]+c)%32]*(t[...,0] if a else 1-t[...,0])*(t[...,1] if b else 1-t[...,1])*(t[...,2] if c else 1-t[...,2])
    return s
def where(P,U,I): # which point of the body each texel lies on
    m=np.full((H,W,3),np.nan,np.float32);px=np.stack([U[:,0]*W,(1-U[:,1])*H],1)
    for a,b,c in I.reshape(-1,3):
        t=px[[a,b,c]];x0,y0=np.floor(t.min(0)).astype(int)-1;x1,y1=np.ceil(t.max(0)).astype(int)+2;x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,W),min(y1,H);d=(t[1,0]-t[0,0])*(t[2,1]-t[0,1])-(t[2,0]-t[0,0])*(t[1,1]-t[0,1])
        if abs(d)<1e-6 or x1<=x0 or y1<=y0:continue
        y,x=np.mgrid[y0:y1,x0:x1]+.5;u=((x-t[0,0])*(t[2,1]-t[0,1])-(t[2,0]-t[0,0])*(y-t[0,1]))/d;v=((t[1,0]-t[0,0])*(y-t[0,1])-(x-t[0,0])*(t[1,1]-t[0,1]))/d;e=.12;k=(u>=-e)&(v>=-e)&(u+v<=1+e)
        m[y0:y1,x0:x1][k]=(P[a]+u[...,None]*(P[b]-P[a])+v[...,None]*(P[c]-P[a]))[k]
    return m
ss=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def paint(L,P,U,I,shirt,trousers,hairc,seed):
    c=np.zeros((H,W,3),np.float32);n=np.full((H,W,3),(.5,.5,.7),np.float32);skin=np.zeros((H,W),np.float32);cloth=skin.copy();scalp=skin.copy()
    for s,nm in((0,'body'),(1,'heads')):
        o=slice(s*T,s*T+T);a=im(nm,'c');m=im(nm,'m');n[:T,o]=im(nm,'n');g=a.mean(2,keepdims=True)
        if s==0:a=np.where(m[...,:1]>.5,g*np.array(shirt)*1.15,a);a=np.where(m[...,1:2]>.5,g*np.array(trousers)*1.15,a);skin[:T,o]=m[...,2];cloth[:T,o]=np.maximum(m[...,0],m[...,1])
        else:skin[:T,o]=m[...,0];scalp[:T,o]=m[...,1];a=np.where(m[...,1:2]>.5,g*np.array(hairc)*1.6,a)
        c[:T,o]=a
    X=where(P,U,I);on=~np.isnan(X[...,0]);X=np.nan_to_num(X)
    q=c.mean(2,keepdims=True)*(.62+.38*c[...,1:2]/np.maximum(.05,c[...,:1]));n1=noise(X,9,seed)[...,None];n2=noise(X,38,seed+1)[...,None];n3=noise(X,120,seed+2)[...,None];fine=n2*.6+n3*.4
    dead=q*np.array([.86,.93,.72])*(.62+.42*n1)+np.array([.03,.02,.03])*n2;vein=ss(.06,.0,np.abs(noise(X,30,seed+3)-.5))[...,None]*ss(.45,.7,n1);dead=dead*(1-vein*np.array([.45,.38,.2]))
    c=c*(1-skin[...,None])+dead*skin[...,None]
    # face: eyes sunk, mouth and chin bloody
    hd=at('head');h=X-hd;front=ss(-.03,-.07,h[...,2]);ys=EY[1]
    for e in EY[0]:c*=1-(front*np.exp(-(((h[...,0]-e)/.023)**2+((h[...,1]-ys)/.021)**2))*.62*(skin+0*scalp))[...,None]
    my=ys-.066;blood=front*np.exp(-((h[...,0]/.036)**2+((h[...,1]-my)/np.where(h[...,1]<my,.055,.016))**2))*skin
    ch=X-at('chest');drip=ss(-.06,-.09,ch[...,2])*np.exp(-(ch[...,0]/.10)**2)*ss(-.05,.33,ch[...,1])*cloth*.9
    blood=ss(.32,.62,(blood*1.25+drip*.95)*(.55+.9*fine[...,0]))
    # hands and forearms that have been in something
    for s in S:
        d=X-at('hand'+s);blood=np.maximum(blood,ss(.45,.7,np.exp(-np.maximum(0,d[...,1]+.02)*9)*ss(.2,-.02,d[...,1])*(.4+.9*fine[...,0]))*(np.hypot(d[...,0],d[...,2]*.6)<.075)*(d[...,1]>-.24)*(skin+cloth)*(d[...,1]<.2)*.85)
    # rents in the cloth with grey skin and wounds under them, mud to the knees, stains
    rent=ss(.655,.675,noise(X,11,seed+5)*.75+fine[...,0]*.25)*cloth;edge=ss(.60,.66,noise(X,11,seed+5)*.75+fine[...,0]*.25)*cloth
    c=c*(1-edge[...,None]*.45);flesh=np.array([.15,.03,.025])*(.5+.9*n3)+np.array([.11,.12,.085])*n1;c=c*(1-rent[...,None])+flesh*rent[...,None]
    mud=(ss(.55,.05,X[...,1])*.75+.38*ss(.45,.75,n1[...,0]))*(cloth+.4*skin)*(.6+.6*fine[...,0]);mud=np.clip(mud,0,.85)[...,None];c=c*(1-mud)+np.array([.125,.10,.07])*(.7+.5*n2)*mud
    c*=1-.25*ss(.5,.8,n2)*cloth[...,None];w=ss(.69,.71,noise(X,17,seed+8)*.8+fine[...,0]*.2)*skin;c=c*(1-w[...,None])+np.array([.2,.03,.025])*(.5+n3)*w[...,None]
    b=blood[...,None];c=c*(1-b)+np.array([.17,.018,.014])*(.55+.8*n3)*b;n[...,2]=np.clip(n[...,2]*(1-b[...,0]*.55)*(1-w*.4),.18,1)
    ha=np.asarray(Image.open(f'{src}/person_hair.webp').convert('RGBA').resize((1024,512),Image.LANCZOS)).astype(np.float32)/255
    A=np.ones((H,W),np.float32);c[T:,:T]=ha[...,:3]*np.array(hairc)*1.35;A[T:]=0;A[T:,:T]=ha[...,3]
    # colour runs a little over the edges of each patch
    C=Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8));K=Image.fromarray((on|(np.arange(H)[:,None]>=T)).astype(np.uint8)*255)
    a=np.asarray(C).astype(np.float32);k=np.asarray(K).astype(np.float32)[...,None]/255
    for r in(2,6):
        bl=np.asarray(Image.fromarray((a*k).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32);kb=np.asarray(Image.fromarray((k[...,0]*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32)[...,None]/255;a=np.where((k<.5)&(kb>.02),bl/np.maximum(kb,.02),a);k=np.maximum(k,(kb>.02))
    return np.clip(a,0,255).astype(np.uint8),(A*255).astype(np.uint8),(np.clip(n,0,1)*255).astype(np.uint8)
# ---------------------------------------------------------------- movement. Faces -z: +x turns lift an arm or a thigh forward
def quat(x=0,y=0,z=0):
    q=np.array([0,0,0,1.])
    for ax,a in((1,y),(0,x),(2,z)):
        r=np.zeros(4);r[ax]=np.sin(a/2);r[3]=np.cos(a/2);x1,y1,z1,w1=q;x2,y2,z2,w2=r;q=np.array([w1*x2+x1*w2+y1*z2-z1*y2,w1*y2-x1*z2+y1*w2+z1*x2,w1*z2+x1*y2-y1*x2+z1*w2,w1*w2-x1*x2-y1*y2-z1*z2])
    return[round(float(v),5) for v in q]
sin,pi=np.sin,np.pi;TAU=2*pi
mix=lambda A,B,k:{b:tuple(np.array(A.get(b,(0,0,0)))*(1-k)+np.array(B.get(b,(0,0,0)))*k) for b in set(A)|set(B)}
e=lambda x:(lambda x:x*x*(3-2*x))(min(1,max(0,x)))
def stand(t=0,k=1):
    a=sin(t)*k
    return{'root':(-.10,0,.05*a),'chest':(-.16+.03*a,.10,-.06*a),'head':(.12+.05*sin(t*2+1),.12*sin(t),.22),'upperArmR':(.42+.05*a,0,.10),'forearmR':(.55+.06*sin(t+1),0,0),'handR':(-.35,0,0),'upperArmL':(.20-.05*a,0,-.12),'forearmL':(.30,0,0),'handL':(-.45,0,0),
      'thighR':(.18,0,.05),'shinR':(-.20,0,0),'footR':(.12,0,0),'thighL':(.05,0,-.06),'shinL':(-.10,0,0),'footL':(.15,-.0,0),'_':(0,-.012,0)}
def step(t,run=0): # one leg steps, the other is dragged
    s,c=sin(t),np.cos(t);p=stand();A=.62 if run else .34;up=max(0,c);dn=max(0,-c)
    p.update({'root':(-.20 if run else -.12,.10*s,.07*c),'chest':(-.24 if run else -.18,-.14*s,-.10*c),'head':(.20,.05*s,.20+.07*c),
      'thighR':(.12+A*s,0,.04),'shinR':(-.18-(.95 if run else .55)*up,0,0),'footR':(.08-.2*s,0,0),'thighL':(.04-A*.8*s,0,-.07),'shinL':(-.10-(.6 if run else .16)*dn,0,0),'footL':(.10+.25*s,.25,0),
      'upperArmR':((1.25 if run else .95)+.12*s,0,.06),'forearmR':(.30+.10*c,0,0),'handR':(-.5+.1*s,0,0),'upperArmL':((1.05 if run else .55)-.14*s,0,-.10),'forearmL':(.35-.1*c,0,0),'handL':(-.55,0,0),'_':(.02*c,-.03+(.035 if run else .018)*abs(s),0)});return p
FLAT={'root':(-1.46,0,.03),'chest':(.12,.1,0),'head':(.45,.2,0),'upperArmR':(2.75,0,.25),'forearmR':(.45,0,0),'handR':(.1,0,0),'upperArmL':(2.3,0,-.4),'forearmL':(.9,0,0),'handL':(.1,0,0),'thighR':(-.05,0,.12),'shinR':(-.05,0,0),'footR':(-.9,0,0),'thighL':(-.05,0,-.14),'shinL':(-.12,0,0),'footL':(-.9,0,0),'_':(0,-.80,0)}
def crawl(t):
    p=dict(FLAT);s,c=sin(t),np.cos(t);p.update({'root':(-1.42,.0,.10*s),'chest':(.30,.14*s,.06*s),'head':(.62,-.12*s,.1),'upperArmR':(2.45+.55*s,0,.30),'forearmR':(.65-.5*s,0,0),'upperArmL':(2.45-.55*s,0,-.30),'forearmL':(.65+.5*s,0,0),'thighR':(-.02+.05*s,0,.12),'thighL':(-.02-.05*s,0,-.12),'_':(.02*s,-.775,0)});return p
BACK={'root':(1.50,.0,.06),'chest':(.06,.05,.05),'head':(.10,.5,.05),'upperArmR':(.05,0,.95),'forearmR':(.35,0,0),'handR':(0,0,0),'upperArmL':(-.1,0,-.65),'forearmL':(.55,0,0),'handL':(0,0,0),'thighR':(.12,0,.16),'shinR':(-.30,0,0),'footR':(-.5,.4,0),'thighL':(.02,0,-.2),'shinL':(-.05,0,0),'footL':(-.6,-.4,0),'_':(0,-.80,.35)}
KNEEL={'root':(.35,0,.1),'chest':(-.1,.1,.1),'head':(-.3,.2,.2),'upperArmR':(.3,0,.3),'forearmR':(.6,0,0),'upperArmL':(.1,0,-.3),'forearmL':(.4,0,0),'thighR':(.75,0,.05),'shinR':(-1.7,0,0),'footR':(-.4,0,0),'thighL':(.45,0,-.1),'shinL':(-1.5,0,0),'footL':(-.4,0,0),'_':(0,-.36,.12)}
REACH={'root':(.06,0,0),'chest':(.12,0,0),'head':(-.1,0,.1),'upperArmR':(2.25,0,.15),'forearmR':(.5,0,0),'handR':(.3,0,0),'upperArmL':(2.05,0,-.2),'forearmL':(.6,0,0),'handL':(.3,0,0),'thighR':(.1,0,.05),'shinR':(-.15,0,0),'thighL':(-.05,0,-.06),'shinL':(-.1,0,0),'_':(0,-.01,.02)}
GRAB={'root':(-.35,0,0),'chest':(-.42,0,0),'head':(.55,0,-.15),'upperArmR':(1.25,0,-.15),'forearmR':(.35,0,0),'handR':(-.5,0,0),'upperArmL':(1.2,0,.15),'forearmL':(.4,0,0),'handL':(-.5,0,0),'thighR':(.75,0,.05),'shinR':(-.55,0,0),'footR':(.15,0,0),'thighL':(-.05,0,-.06),'shinL':(-.35,0,0),'footL':(.1,0,0),'_':(0,-.07,-.1)}
def keys(*ks):
    def f(t):
        for(a,A),(b,B) in zip(ks,ks[1:]):
            if t<=b:return mix(A,B,e((t-a)/(b-a)))
        return ks[-1][1]
    return f
OW=mix(stand(),{'root':(.18,.35,.1),'chest':(.25,.4,.1),'head':(-.35,-.2,.3),'upperArmR':(.1,0,.5),'forearmR':(.9,0,0),'upperArmL':(.5,0,-.5),'forearmL':(.8,0,0),'thighL':(-.35,0,-.06),'shinL':(-.15,0,0),'_':(0,-.03,.06)},.9)
clip=lambda D,f,loop,**k:{'duration':D,'loop':loop,'f':f,**k}
CL={'idle':clip(4.2,lambda t:stand(TAU*t/4.2),True),'walk':clip(1.9,lambda t:step(TAU*t/1.9),True,stride=1.05),'run':clip(.86,lambda t:step(TAU*t/.86,1),True,stride=1.95),
 'attack':clip(1.25,keys((0,stand()),(.34,REACH),(.56,GRAB),(.82,GRAB),(1.25,stand())),False,hitTime=.54),'hurt':clip(.5,keys((0,stand()),(.12,OW),(.5,stand())),False),
 'die':clip(1.5,keys((0,OW),(.45,KNEEL),(1.0,BACK),(1.12,mix(BACK,{**BACK,'_':(0,-.74,.35)},1)),(1.25,BACK),(1.5,BACK)),False),
 'rise':clip(2.3,keys((0,BACK),(.5,mix(BACK,{**BACK,'chest':(-.5,0,0),'head':(-.5,0,0)},1)),(1.25,KNEEL),(1.7,mix(KNEEL,stand(),.4)),(2.3,stand())),False),
 'crawl':clip(1.5,lambda t:crawl(TAU*t/1.5),True,stride=.75),'bite':clip(1.0,keys((0,crawl(0)),(.25,{**crawl(0),'chest':(.62,0,0),'head':(.75,0,0),'upperArmR':(2.0,0,.4),'_':(0,-.75,.05)}),(.45,{**crawl(0),'chest':(.35,0,0),'head':(.25,0,0),'upperArmR':(2.95,0,.1),'forearmR':(.1,0,0),'_':(0,-.78,-.12)}),(1.0,crawl(0))),False,hitTime=.42),
 'flat':clip(.7,keys((0,crawl(0)),(.4,FLAT),(.7,{**FLAT,'head':(.05,.5,0),'chest':(0,0,0)})),False)}
clips={}
for n,c in CL.items():
    k=max(6,int(c['duration']*18));ts=[c['duration']*i/(k-1) for i in range(k)];P=[c['f'](t) for t in ts]
    clips[n]={**{x:c[x] for x in c if x!='f'},'times':ts,'quaternions':{b:[quat(*p.get(b,(0,0,0))) for p in P] for b in ids},'positions':{'root':[[round(float(v),4) for v in p.get('_',(0,0,0))] for p in P]}}
cap=lambda b,a,z,r,k=1:{'bone':b,'part':b,'a':a,'b':z,'r':r,'k':k}
CAPS=[cap('chest',[0,.05,0],[0,.25,0],.165),cap('root',[0,-.05,0],[0,.08,0],.15),cap('head',[0,.09,-.01],[0,.15,-.01],.115,2.6)]
for s in S:CAPS+=[cap('upperArm'+s,[0,-.03,0],[0,-.24,0],.062,.7),cap('forearm'+s,[0,-.02,0],[0,-.32,0],.052,.6),cap('thigh'+s,[0,-.06,0],[0,-.38,0],.085,.75),cap('shin'+s,[0,-.03,0],[0,-.38,-.02],.066,.65)]
# where the eyes are: the made-up heads all share them
hp=np.reshape(J['parts']['head_a']['position'],(-1,3));print('head box',hp.min(0).round(3),hp.max(0).round(3));EY=((-.032,.032),float(os.environ.get('EYE',.175)))
for name,L,sh,tr,hc,seed in(('zombie',look('head_a','hair_messy',0,0),(.42,.46,.50),(.30,.31,.36),(.22,.17,.12),11),('zombie2',look('head_d','hair_long',1,1),(.56,.42,.38),(.33,.36,.44),(.38,.33,.25),23)):
    P,N,U,C,I,B=mesh(J,L);c,a,n=paint(L,P,U,I,sh,tr,hc,seed)
    Image.fromarray(np.dstack([c,a]),'RGBA').save(f'{out}/{name}_c.webp',quality=84,method=6);Image.fromarray(n).save(f'{out}/{name}_n.webp',quality=86);Image.new('RGB',(64,64)).save(f'{out}/{name}_m.webp')
    sk=lambda B:{'skinIndex':[v for b in B for v in(int(b),0,0,0)],'skinWeight':[v for _ in B for v in(1,0,0,0)]};ls=lambda x,d=4:np.round(np.asarray(x,float),d).ravel().tolist()
    j={'name':name,'height':1.75,'eye':1.6,'speed':.62,'runSpeed':2.5,'double':1,'alpha':1,'bones':[{'name':b,'parent':p,'offset':off[b]} for b,p,_ in BONES],'capsules':CAPS,'clips':clips,'position':ls(P),'normal':ls(N),'uv':ls(U,5),'color':ls(np.repeat(C,3,1)),'index':I.tolist(),**sk(B)}
    json.dump(j,open(f'{out}/{name}.json','w'));FL=[x for x in L];P,N,U,C,I,B=mesh(F,FL);blur=np.asarray(Image.fromarray(c).filter(ImageFilter.GaussianBlur(5))).astype(np.float32)/255;px=blur[np.clip(((1-U[:,1])*H).astype(int),0,H-1),np.clip((U[:,0]*W).astype(int),0,W-1)]
    json.dump({'position':ls(P),'normal':ls(N),'uv':[0.]*(2*len(P)),'color':ls(px**2.2*np.clip(C,.4,1)),'index':I.tolist(),**sk(B)},open(f'{out}/{name}_far.json','w'));print(name,len(J and j['index'])//3,len(I)//3)
