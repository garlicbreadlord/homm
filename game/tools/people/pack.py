# python3 tools/people/pack.py garments.pkl old-blender-people-folder
# Makes everything the people of the town are drawn from: assets/models/people.bin (shapes, read by src/figure.js) and
# people_c (how much lighter or darker, half grey = as usual), people_n (r,g relief, b beard), people_m (r brows or buttons, g lips or leather, b where hair grows), people_h (hair).
import sys,os,json,struct,pickle,time,numpy as np,xatlas
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt,gaussian_filter,map_coordinates
import human as h,cloth as c,garments as g,heads as H,hair
ss=H.ss;U=hair.U;S=2048;T0=time.time();out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets','models')
say=lambda *a:print(round(time.time()-T0),*a,flush=True)
rng=np.random.default_rng(1);_v=[gaussian_filter(rng.random((32,)*3),.8,mode='wrap') for _ in range(2)];_v=[(v-v.mean())/v.std() for v in _v]
def noise(p,f,k=0):return map_coordinates(_v[k],(p*f).T%32,order=1,mode='grid-wrap')
G=pickle.load(open(sys.argv[1],'rb'));B=g.bodies();HD=H.make(B);MEAN=np.mean([r['p'] for r in HD],0)
BIT=dict(tee=1,jacket=2,sweater=4,shorts=8,skirt=16,beard=256,shirt=512,short=8192,messy=1<<14,long=1<<15,bob=1<<16,pony=1<<17,cap=1<<19,blouse=1<<20,trousers=1<<21);HB=[32,64,128,4096,1<<24,1<<25,1<<26,1<<27]
Z=dict(top=0,head=1,skin=2,bottom=3,hair=6,shoe=7,outer=8,eye=9,lash=10,cap=11)
def two(w):
    o=np.argsort(-w,1)[:,:2];a=np.take_along_axis(w,o,1);s=a.sum(1);b=a[:,1]/np.maximum(s,1e-9);f=o[:,0]>o[:,1];r=o.copy();r[f]=r[f][:,::-1];b[f]=1-b[f];return r,b
def cavity(v,t,scale): # how deep each point lies below its surroundings
    n=h.normals(v,t);tr=cKDTree(v);_,i=tr.query(v,k=scale,workers=-1);return ((v[i].mean(1)-v)*n).sum(1)
import ctypes,subprocess,tempfile
_d=tempfile.mkdtemp();subprocess.check_call(['g++','-O2','-shared','-fPIC','-o',_d+'/thin.so',os.path.join(os.path.dirname(os.path.abspath(h.__file__)),'thin.cpp')]);_thin=ctypes.CDLL(_d+'/thin.so').thin
def dec(v,t,n,weight=None,lock=None): # fewer triangles, the corners taken from those there are
    v=np.ascontiguousarray(v,float);F=np.ascontiguousarray(t,np.int32).copy();w=np.ones(len(v)) if weight is None else np.ascontiguousarray(weight,float);l=np.zeros(len(v),np.uint8) if lock is None else lock.astype(np.uint8);p=lambda a:a.ctypes.data_as(ctypes.c_void_p);k=_thin(len(v),p(v),p(w),p(l),len(F),p(F),int(n));return F[:k].astype(int)
def deckeep(v,t,n,loops,anchors):
    """as dec, but the edges stay: along each loop only the anchors are kept, and those never move"""
    m=np.arange(len(v));lk=np.zeros(len(v),bool)
    for l,a in zip(loops,anchors):
        s=np.arange(len(l));A=np.sort(a);k=np.searchsorted(A,s);lo=A[k-1];hi=A[k%len(A)];dl=(s-lo)%len(l);dh=(hi-s)%len(l);m[l]=l[np.where(dl<dh,lo,hi)];lk[l]=1
    f=m[t];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])];return dec(v,f,n,None,lk)
def spread(p,n): # n places along a closed line, evenly, more where it turns
    d=np.linalg.norm(np.roll(p,-1,0)-p,axis=1);t=U(np.roll(p,-3,0)-p);tn=np.linalg.norm(np.roll(t,-1,0)-t,axis=1);c=np.cumsum(d/d.sum()+.35*tn/max(tn.sum(),1e-9));return np.unique(np.searchsorted(c,(np.arange(n)+.5)/n*c[-1]).clip(0,len(p)-1))
class High: # a fine shape in three bodies
    def __init__(s,V,t,w,**k):s.V=V;s.t=t;s.w=w;s.N=[h.normals(v,t) for v in V];s.__dict__.update(k)
SKIN=[]
for i in range(3):
    q=h.pose(B[i].A,B[i].q,h.W)[:13380];SKIN.append([(cKDTree(x[u]),x[u],n[u],h.W[u][:,3:9].sum(1)) for x,n,u in((q,h.normals(q,h.tri(h.body)),np.unique(h.body)),(MEAN[:13380],h.normals(MEAN[:13380],h.tri(h.body)),np.unique(h.body[(MEAN[h.body][...,1].min(1)>1.40)&(np.abs(MEAN[h.body][...,0]).max(1)<.115)])))])
def clear(i,v,m,arm=None): # nothing lies nearer to the skin than m
    v=v.copy();m=np.broadcast_to(m,(len(v),))
    for T_,P_,N_,A_ in SKIN[i]:d,q=T_.query(v,k=5);n=N_[q].mean(1);n/=np.linalg.norm(n,axis=1)[:,None];o=((v[:,None]-P_[q])*N_[q]).sum(2).mean(1);v+=n*(np.clip(m-o,0,.03)*(d[:,0]<.05)*(1. if arm is None else np.abs(A_[q[:,0]]-arm)<.5))[:,None]
    return v
def garment(k,tris):
    """the hung cloth with turned-in hems, collar or neckband; and the same with few triangles"""
    V,f,w=G[k][:3];n0=len(V[0]);V=[v.copy() for v in V]
    if k in('shirt','tee','sweater','jacket','blouse'):V=[clear(i,v,.014 if k=='jacket' else .004,w[:,3:9].sum(1)) for i,v in enumerate(V)]
    if k=='skirt': # the waistband lies on the back too, where the hips stand out below it
        for i in range(3):
            T_,P_,N_,_=SKIN[i][0];d,q=T_.query(V[i],k=8);n=N_[q].mean(1)*[1,.2,1];n/=np.linalg.norm(n,axis=1)[:,None];o=((V[i][:,None]-P_[q])*n[:,None]).sum(2).mean(1);y1=V[i][:,1].max();a=ss(y1-.075,y1-.012,V[i][:,1]);V[i]=V[i]-n*(np.clip(o-.009,0,.06)*a)[:,None]
    if k=='blouse': # tucked in: close to the body where the skirt lies over it
        for i in range(3):
            sk_=G['skirt'][0][i];y1=sk_[:,1].max()-B[i].J['thigh_l'][1];T_,P_,N_,_=SKIN[i][0];d,q=T_.query(V[i],k=8);n=N_[q].mean(1);n/=np.linalg.norm(n,axis=1)[:,None];o=((V[i][:,None]-P_[q])*n[:,None]).sum(2).mean(1);a=ss(y1+.105,y1+.004,V[i][:,1]-B[i].J['thigh_l'][1])*(w[:,3:9].sum(1)<.4);V[i]=V[i]-n*(np.clip(o-.002,0,.06)*a)[:,None]
    NN=[h.normals(v,h.tri(f)) for v in V];L=[l for l in c.loops(f) if len(l)>30];F=[f];cnt=n0;add=[[] for _ in V];wn=[];ao=[];AN=[];LF=[]
    isb=np.zeros(n0,bool);isb[np.concatenate(L)]=1;fe=set(map(tuple,np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]).tolist()));up=np.array([0,1.,0])
    for l in L:
        In=[]
        for v,N in zip(V,NN):
            for _ in range(14):v[l]=.5*v[l]+.25*(v[np.roll(l,1)]+v[np.roll(l,-1)])
            tg=U(np.roll(v[l],-2,0)-np.roll(v[l],2,0));N_=N[l]
            for _ in range(24):N_=U(N_+np.roll(N_,1,0)+np.roll(N_,-1,0))
            d=np.cross(tg,N_)
            for _ in range(24):d=U(d+np.roll(d,1,0)+np.roll(d,-1,0))
            d=U(d);_,q=cKDTree(v[~isb]).query(v[l],k=6);d=d*np.sign(((v[~isb][q].mean(1)-v[l])*d).sum(1).mean());In.append((d,N_))
        y=V[0][l][:,1];ax=np.abs(V[0][l][:,0]);neck=ss(1.22,1.33,y)*(ax<.16)*(w[l,3:9].sum(1)<.6);isneck=neck.max()>0;size=np.linalg.norm(np.roll(V[0][l],-1,0)-V[0][l],axis=1).sum()
        an=spread(V[0][l],int(np.clip(size/(.026 if isneck else .034),9,52)));AN.append(an);fwd=(int(l[0]),int(l[1])) in fe;k_=(neck*(ss(1.425,1.468,y) if k=='shirt' else 1))[:,None]
        if isneck and k in('tee','sweater'): # an even round, down on the skin
            OUT=[]
            for i,v in enumerate(V):
                q=v[l].copy()
                for _ in range(4):
                    for _ in range(25):q=.5*q+.25*(np.roll(q,1,0)+np.roll(q,-1,0))
                    for T_,P_,N_,A_ in SKIN[i][:1]:dd,qq=T_.query(q,k=6);n_=N_[qq].mean(1);n_/=np.linalg.norm(n_,axis=1)[:,None];o=((q[:,None]-P_[qq])*n_[:,None]).sum(2).mean(1);q-=n_*(np.clip(o-.006,0,.05))[:,None]
                    q=clear(i,q,.005)
                # the cloth next to it had rolled over in places: laid out again in straight lines from that edge to what lies well away from it
                R_=.055
                if i==0:
                    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import dijkstra
                    ed=np.concatenate([f[:,[a_,(a_+1)%4]] for a_ in range(4)]);ed=np.unique(np.sort(ed,1),axis=0);W_=coo_matrix((np.ones(len(ed)),(ed[:,0],ed[:,1])),shape=(n0,n0));W_=(W_+W_.T).tocsr();E_=W_.tocoo();E_.data=np.linalg.norm(v[E_.row]-v[E_.col],axis=1);far_,_,src=dijkstra(E_.tocsr(),indices=l,min_only=True,return_predecessors=True);at_=-np.ones(n0,int);at_[l]=np.arange(len(l));at_=at_[src];fi=np.nonzero((far_<R_)&(far_>0))[0];sh=(far_>=R_)&(far_<R_+.012);deg=np.asarray(W_.sum(1)).ravel()
                u_=np.arange(len(l));B_=np.zeros((len(l),3))
                for a_ in u_:g_=np.abs((at_-a_+len(l)//2)%len(l)-len(l)//2)/len(l)*size;k_w=np.exp(-(g_[sh]/.016)**2)+1e-9;B_[a_]=(v[:n0][sh]*k_w[:,None]).sum(0)/k_w.sum()
                OUT.append(B_-q);t_=(far_[fi]/R_)[:,None];v[l]=q;v[fi]=q[at_[fi]]*(1-t_)+B_[at_[fi]]*t_
                for _ in range(12):v[fi]=.5*v[fi]+.5*(W_[fi]@v[:n0])/deg[fi][:,None]
                v[:]=clear(i,v,.004,w[:n0,3:9].sum(1))
                for T_,P_,N_,A_ in SKIN[i][:1]:dd,qq=T_.query(v[fi],k=6);n_=N_[qq].mean(1);n_/=np.linalg.norm(n_,axis=1)[:,None];o=((v[fi][:,None]-P_[qq])*n_[:,None]).sum(2).mean(1);v[fi]-=n_*(np.clip(o-.006,0,.05)*(1-t_[:,0]))[:,None]
                NN[i]=h.normals(v,h.tri(f))
            In=[]
            for v,N,o_ in zip(V,NN,OUT):
                tg=U(np.roll(v[l],-2,0)-np.roll(v[l],2,0));N_=N[l]
                for _ in range(24):N_=U(N_+np.roll(N_,1,0)+np.roll(N_,-1,0))
                d=np.cross(tg,N_);d=U(d*np.sign((o_*d).sum(1).mean()))
                for _ in range(24):d=U(d+np.roll(d,1,0)+np.roll(d,-1,0))
                In.append((d,N_))
        def row(fn,a,m=None):
            nonlocal cnt
            for i,v in enumerate(V):
                q=fn(v[l],*In[i])
                if m is not None:
                    for _ in range(3):
                        q=clear(i,q,m)
                        for _ in range(5):q=.5*q+.25*(np.roll(q,1,0)+np.roll(q,-1,0))
                    q=clear(i,q,m)
                add[i].append(q)
            wn.append(w[l]);ao.append(np.full(len(l),a));r=np.arange(cnt,cnt+len(l));cnt+=len(l);return r
        def band(a,b,out):
            for S_,D in((np.arange(len(l)),F),(an,LF)):q=np.stack([a[S_],a[np.roll(S_,-1)],b[np.roll(S_,-1)],b[S_]],1);D.append(q[:,::-1] if out else q)
        if isneck and k in('shirt','jacket'):
            b=1.3 if k=='jacket' else 1.;r1=row(lambda p,d,n:p+n*.003+(up*.7-d*.4)*.024*b*k_,1.);r2=row(lambda p,d,n:p+n*(.011*k_+.002)+d*.026*b*k_+up*.004*k_,1.02);r3=row(lambda p,d,n:p+n*(.004*k_)+d*.022*b*k_,.45);band(l,r1,not fwd);band(r1,r2,not fwd);band(r2,r3,not fwd)
        elif isneck and k in('tee','sweater'):
            b=.016 if k=='tee' else .026;r2=row(lambda p,d,n:p+n*.0035+(up*.35-d*.85)*b*k_,1.,.0055);r3=row(lambda p,d,n:p-n*.003+(up*.5-d*.4)*b*k_,.55,.0005);band(l,r2,fwd);band(r2,r3,fwd)
    for i in range(3):V[i]=np.concatenate([V[i]]+add[i])
    w=np.concatenate([w]+wn);t=h.tri(np.concatenate(F));cav=cavity(V[0][:n0],h.tri(f),60);A=np.concatenate([np.clip(1-cav*42,.45,1.12)]+ao);strip=h.tri(np.concatenate(LF)) if LF else np.zeros((0,3),int);lowf=np.concatenate([deckeep(V[0],h.tri(f),tris-len(strip),L,AN),strip])
    return High(V,t,w,ao=A,edge=np.concatenate([V[0][l] for l in L]),n0=n0,kind=k),lowf
def body(keep,shrink=None,which=(0,1,2)):
    V=[h.pose(B[i].A,B[i].q,h.W)[:13380] for i in which];f=h.body[keep(V[0],h.W[:13380])[h.body].mean(1)>.5];w=h.W[:13380]
    if shrink:V=[v-h.normals(v,h.tri(h.body))*shrink(V[0])[:,None] for v in V]
    u,i=np.unique(f,return_inverse=True);f=i.reshape(-1,4);V=[v[u] for v in V];R=[h.split(v,f,w[u]) for v in V];f=R[0][1];V=[r[0] for r in R];t=h.tri(f);cav=cavity(V[0],t,40);return High(V,t,R[0][2],ao=np.clip(1-cav*70,.5,1.1),kind='skin')
PIECES=[] # name, zone, bit, near?, corners...
BAKE=[]   # what gets a place in the picture
def piece(name,zone,bit,near,hi,f,scale=1.,extra=None,bake=None):
    u,i=np.unique(f,return_inverse=True);f=i.reshape(-1,3);r,b=two(hi.w[u]);V=[v[u] for v in hi.V];N=[n[u] for n in hi.N];p=dict(name=name,zone=zone,bit=bit,near=near,p=V[0],n=N[0],n2=N[1],dF=V[1]-V[0],dH=V[2]-V[0],r=r,b=b,f=f,tone=np.full(len(u),.5))
    if extra:p.update(extra(u))
    if bake is not False:BAKE.append((p,hi,scale))
    PIECES.append(p);return p
say('start')
NEAR=dict(shirt=1500,tee=1150,sweater=1350,jacket=1500,blouse=1000,trousers=950,shorts=520,skirt=640);FAR=dict(shirt=230,tee=190,sweater=210,jacket=240,blouse=160,trousers=170,shorts=110,skirt=120)
zone=lambda k:Z['outer'] if k=='jacket' else Z['bottom'] if k in('trousers','shorts','skirt') else Z['top']
for k in NEAR:
    hi,f=garment(k,NEAR[k]);piece(k,zone(k),BIT[k],1,hi,f,.8)
    if k=='tee': # the part of it that shows under an open jacket
        q=hi.V[0][f].mean(1);a=(np.abs(q[:,0])<np.where(q[:,2]<-.055,.15,np.where(q[:,1]>1.36,.115,.09)))&(q[:,2]<np.where(q[:,1]>1.36,.03,-.01));p0=PIECES[-1];p0['sub']=a
    f=dec(hi.V[0],hi.t[(hi.t<hi.n0).all(1)],FAR[k]);piece(k,zone(k),BIT[k],0,hi,f,.25)
    say(k,len(PIECES[-2]['f']),len(PIECES[-1]['f']))
fing=np.zeros(13380,bool);arms=body(lambda p,w:((w[:,3:9].sum(1)>.5)&(p[:,1]<1.27)&(p[:,1]>.862))*1.,lambda p:.012*ss(1.165,1.19,p[:,1]));hands=body(lambda p,w:((w[:,3:9].sum(1)>.5)&(p[:,1]<=.93))*1.,lambda p:.009*ss(.880,.905,p[:,1]));shins=body(lambda p,w:((w[:,9:].sum(1)>.6)&(p[:,1]<.66)&(p[:,1]>.055))*1.,lambda p:.004*ss(.50,.56,p[:,1]))
waist=body(lambda p,w:((w[:,3:9].sum(1)<.3)&(p[:,1]<1.12)&(p[:,1]>.93))*1.,lambda p:0*p[:,1]-.0015);piece('waist',0,BIT['blouse'],1,waist,dec(waist.V[0],waist.t,110),.4) # the blouse where it is tucked in
piece('arms',2,BIT['tee']|BIT['blouse'],1,arms,dec(arms.V[0],arms.t,420));piece('arms',2,BIT['tee']|BIT['blouse'],0,arms,dec(arms.V[0],arms.t,90),.4)
piece('hands',2,0,1,hands,dec(hands.V[0],hands.t,860),1.9);piece('hands',2,0,0,hands,dec(hands.V[0],hands.t,90),.4)
piece('shins',2,BIT['shorts']|BIT['skirt'],1,shins,dec(shins.V[0],shins.t,420));piece('shins',2,BIT['shorts']|BIT['skirt'],0,shins,dec(shins.V[0],shins.t,90),.4)
say('limbs')
# heads
def headfaces():
    q=MEAN[h.body];x=np.abs(q[...,0]).max(1);y=q[...,1].min(1);return (y>1.34)&(h.W[h.body][:,:,3:9].sum(2).max(1)<.6)&(x<.14)
hf=h.body[headfaces()];w0=h.W[:13380];X=[r['p'][:13380] for r in HD];mask={}
for n in('lips','eyelids','face','ears','inside-mouth'):
    a=np.asarray(Image.open(h.D+f'textures/mpfb_{n}.jpg').convert('L')).astype(float)/255;u0=np.zeros((13380,2));u0[h.body.ravel()]=h.UV[h.bodyU.ravel()];mask[n]=map_coordinates(a,[(1-u0[:,1])*a.shape[0],u0[:,0]*a.shape[1]],order=1,mode='nearest')
cols=np.concatenate([w0]+[mask[n][:,None] for n in mask]+[r['blink'][:13380] for r in HD]+[r['jaw'][:13380] for r in HD],1)
u,i=np.unique(hf,return_inverse=True);hq=i.reshape(-1,4);R=[h.split(x[u],hq,cols[u]) for x in X];hq=R[0][1];C=R[0][2];HV=[r[0] for r in R];HV=[v-h.normals(v,h.tri(hq))*(.014*ss(.075,.110,np.abs(v[:,0]))*ss(1.54,1.48,v[:,1])+.007*ss(1.44,1.40,v[:,1]))[:,None] for v in HV];HT=h.tri(hq);HM=np.mean(HV,0);mk={n:C[:,15+j] for j,n in enumerate(mask)};BL=[C[:,20+3*j:23+3*j] for j in range(8)];JW=[C[:,44+3*j:47+3*j] for j in range(8)]
eyes=np.mean([r['eye'] for r in HD],0);mouth=HM[mk['lips']>.5].mean(0);say('mouth',mouth.round(3),'eyes',eyes.round(3).tolist())
# eyes, nose and mouth keep more of their corners
wt=np.ones(len(HM))
for cc,r,k in[(eyes[0,:3],.026,14),(eyes[1,:3],.026,14),(mouth,.034,9),(np.array([0,mouth[1]+.033,mouth[2]-.004]),.024,5)]:wt=np.maximum(wt,1+(k-1)*ss(r*1.35,r*.8,np.linalg.norm(HM-cc,axis=1)))
wt*=np.where(HM[:,1]<1.47,.25,1.)*np.where((H.scalp(HM)>.01)&(HM[:,1]>1.6),.4,1.)
hn=dec(HM,HT,2000,wt);hl=dec(HM,HT,260);say('head',len(hn),len(hl))
Hi=[High([HV[j]]*3,HT,C[:,:15],kind='head') for j in range(8)];hm=High([HM]*3,HT,C[:,:15],kind='head');cav=cavity(HM,HT,40);cav2=cavity(HM,HT,260);hm.ao=np.clip(1-cav*95-cav2*14,.35,1.10)*(1-.8*mk['inside-mouth'])
first=None
for j in range(8):
    p=piece('head'+str(j),1,HB[j],1,Hi[j],hn,3.2,lambda u,j=j:dict(dF=BL[j][u],dH=JW[j][u]),bake=None if j==0 else False)
    if j==0:first=p;BAKE[-1]=(p,hm,3.2);p['bakep']=HM[np.unique(hn)]
    else:p['uvof']=first
mm=[np.mean([HV[j] for j in q],0) for q in((0,1,2,3),(4,5,6,7))];fh=High([mm[0],mm[1],mm[0]],HT,C[:,:15],kind='head',ao=hm.ao);piece('head',1,0,0,fh,hl,.6)
say('heads')
# eyes: the front of the ball; u,v tell how far from its middle. Lashes: a strip on the upper lid
def eyes_of(j):
    E=HD[j]['eye'];P_=[];N_=[];U_=[];F_=[];o=0
    for s in(0,1):
        c0,r=E[s][:3],E[s][3];r*=.955;rings=[0,.35,.62,.86,1.08];m=12;P_.append(c0+[0,0,-r]);N_.append([0,0,-1.]);U_.append([.5,.5])
        for a in rings[1:]:
            for k in range(m):t=k/m*2*np.pi;d=np.array([np.sin(a)*np.cos(t),np.sin(a)*np.sin(t),-np.cos(a)]);P_.append(c0+d*r);N_.append(d);U_.append([.5+d[0]*r/.04,.5+d[1]*r/.04])
        for k in range(m):F_.append([o,o+1+k,o+1+(k+1)%m])
        for q in range(len(rings)-2):
            for k in range(m):a_,b_=o+1+q*m+k,o+1+q*m+(k+1)%m;F_+=[[a_,b_,a_+m],[b_,b_+m,a_+m]]
        o=len(P_)
    P_=np.array(P_);F_=np.array(F_);N_=np.array(N_);n=np.cross(P_[F_[:,1]]-P_[F_[:,0]],P_[F_[:,2]]-P_[F_[:,0]]);b=(n*N_[F_].mean(1)).sum(1)<0;F_[b]=F_[b][:,::-1];return P_,N_,np.array(U_),F_
def plain(name,zone,bit,near,p,n,uv,f,r,b_,**k):
    z=np.zeros_like(p);PIECES.append({**dict(name=name,zone=zone,bit=bit,near=near,p=p,n=n,n2=n,dF=z,dH=z,r=np.tile(r,(len(p),1)),b=np.full(len(p),b_),f=f,uv=uv,tone=np.full(len(p),.5)),**k})
hx=np.unique(h.F[np.array(h.G['helper-l-eyelashes-1']+h.G['helper-r-eyelashes-1'])]);hx_f=np.searchsorted(hx,h.F[np.array(h.G['helper-l-eyelashes-1']+h.G['helper-r-eyelashes-1'])])
for j in range(8):
    p,n,uv,f=eyes_of(j);plain('eye'+str(j),9,HB[j],1,p,n,uv,f,[1,2],1.)
    r=HD[j];p=r['p'][hx];bl=r['blink'][hx];t=h.tri(hx_f);n=h.normals(p,t);root=cKDTree(HV[j]).query(p)[0];uv=np.stack([np.full(len(p),.5),np.clip(root/.008,0,1)],1);t2=np.where((n[t].sum(1)[:,2:]<0),t,t[:,::-1]);plain('lash'+str(j),10,HB[j],1,p,n*0+[0,.3,-.95],uv,t2,[1,2],1.,dF=bl)
    q=HV[j][mk['lips']>.5].mean(0)+[0,-.003,.013];a_=np.arange(10)/10*2*np.pi;pp=np.concatenate([[q],q+np.stack([np.cos(a_)*.021,np.sin(a_)*.013,.006*np.cos(a_)**2],1)]);plain('mouth'+str(j),5,HB[j],1,pp,pp*0+[0,0,-1.],(pp[:,:2]-q[:2])/.05+.5,np.array([[0,1+(i+1)%10,1+i] for i in range(10)]),[1,2],1.)
say('eyes',len(f),'lashes',len(t2))
# hair
SK=hair.Skull(MEAN,None);O=hair.styles(SK)
for k,s in O.items():
    for near,q in((1,s),(0,hair.hull(s,SK))):
        y=q['p'][:,1];b=1-.55*ss(1.52,1.42,y);f=q['f'];plain(k,6,BIT[k],near,q['p'],q['n'],q['uv'],f,[1,2],1.,b=b,tone=(.86+.14*q['depth'] if k in('short','messy') else .25+.75*q['depth']**.6)*(.93+.12*q['tone'] if k in('short','messy') else .72+.5*q['tone']) if near else q['tone']*0+.72)
say('hair')
# shoes and cap: from the figure made in Blender before
old=sys.argv[2];OD={q:json.load(open(f'{old}/person_{q}.json'))['parts'] for q in('near','far')};im=lambda n:np.asarray(Image.open(f'{old}/person_{n}.webp').convert('RGB')).astype(float)/255
OT={'b':(im('body_c'),im('body_n'),im('body_m')),'h':(im('heads_c'),im('heads_n'),im('heads_m'))}
def oldpart(k,q,J,fit=lambda p:p):
    d=OD[q][k];p=fit(np.array(d['position']).reshape(-1,3)+J);u=np.array(d['uv']).reshape(-1,2);t=np.array(d['index']).reshape(-1,3);return p,u,t
def legbones(L):return[11 if L else 12,13 if L else 14]
SHOE=0
for nm,bit in(('foot',BIT['trousers']),('footLow',BIT['shorts']|BIT['skirt'])):
    for q,near,n in(('near',1,999),('far',0,44)):
        for s,x in(('L',-1),('R',1)):
            p,u,t=oldpart(nm+s,q,h.JOINT[13 if s=='L' else 14]);k=p[:,1]<9
            # the leather goes with the trouser leg above it a little
            f=t;uu,i=np.unique(f,return_inverse=True);f=i.reshape(-1,3);n_=h.normals(p,t)
            hi=High([p,p,p],t,np.zeros((len(p),15)),kind='old');hi.w[:,13 if s=='L' else 14]=1;hi.src=('b',u);pc=piece('shoe',7,bit,near,hi,np.arange(len(uu))[f] if False else uu[f],1. if near else .4);bb=ss(.15,.09,pc['p'][:,1]);pc['r']=np.tile(legbones(s=='L'),(len(uu),1));pc['b']=bb;cx=x*.092;pc['dF']=(pc['p']-[cx,0,0])*[-.10,0,-.08]
top=MEAN[:13380][:,1].max()
def capfit(p):
    q=p.copy();yy=p[:,1];s=np.array([1.10,1.05,1.08]);q=(p-[0,1.62,.0])*s+[0,1.628,H.CZ+.012];return q
for q,near in(('near',1),('far',0)):
    p,u,t=oldpart('cap',q,np.array([0,1.46,.005]),capfit);hi=High([p,p,p],t,np.zeros((len(p),15)),kind='old');hi.w[:,2]=1;hi.src=('h',u);piece('cap',11,BIT['cap'],near,hi,dec(p,t,420) if near else t,.8 if near else .4)
say('old parts')
# ---- one picture for all
at=xatlas.Atlas()
for p,hi,s in BAKE:q=p.get('bakep',p['p'])*s;at.add_mesh(q.astype(np.float32),p['f'].astype(np.uint32))
co=xatlas.ChartOptions();co.max_cost=14.;co.normal_seam_weight=1.;po=xatlas.PackOptions();po.resolution=S;po.padding=4;po.bilinear=True;po.rotate_charts=False;lo,hi_=150.,900.
def pack(tpu):
    a=xatlas.Atlas()
    for p,hi,s in BAKE:q=p.get('bakep',p['p'])*s;a.add_mesh(q.astype(np.float32),p['f'].astype(np.uint32))
    po.texels_per_unit=tpu;a.generate(co,po);return a
for _ in range(8):
    m_=(lo+hi_)/2;a=pack(m_)
    if a.atlas_count==1 and a.width<=S and a.height<=S:lo=m_
    else:hi_=m_
at=pack(lo);say('atlas',at.width,at.height,'texels per metre',round(lo),'charts',at.chart_count,'use',round(float(np.ravel(at.utilization)[0]),2))
def raster(uv,f): # which triangle and where in it, for every point of the picture
    I=np.full((S,S),-1,np.int32);W=np.zeros((S,S,3),np.float32)
    for k,(a,b,d) in enumerate(uv[f]*S):
        x0,y0=np.floor(np.minimum(np.minimum(a,b),d)-1).astype(int).clip(0);x1,y1=np.ceil(np.maximum(np.maximum(a,b),d)+1).astype(int).clip(None,S);den=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1])
        if abs(den)<1e-9 or x1<=x0 or y1<=y0:continue
        xx,yy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);u=((b[1]-d[1])*(xx-d[0])+(d[0]-b[0])*(yy-d[1]))/den;v=((d[1]-a[1])*(xx-d[0])+(a[0]-d[0])*(yy-d[1]))/den;w=1-u-v;m=np.minimum(np.minimum(u,v),w);e=.7/np.sqrt(abs(den));K=(m>=-e)&((I[y0:y1,x0:x1]<0)|(m>=0));I[y0:y1,x0:x1][K]=k;W[y0:y1,x0:x1][K]=np.stack([u,v,w],-1)[K]
    return I,W
IC=np.zeros((S,S,3));IN=np.zeros((S,S,3));IN[...,:2]=.5;IM=np.zeros((S,S,3));DONE=np.zeros((S,S),bool)
def relief(kind,p,edge,arm):
    """seams, hems and pockets: height in metres, and where buttons are"""
    r=np.zeros(len(p));x,y,z=p.T;ax=np.abs(x);line=lambda d,w=.0013,k=.0012:-k*np.exp(-(d/w)**2);bt=np.zeros(len(p));front=z<-.02;body=arm<.5
    if edge is not None:
        d=edge.query(p,workers=-1)[0];hem=.022 if kind in('trousers','jacket','skirt') else .017
        if kind=='sweater':r+=np.where(d<np.where(np.abs(y-1.4)<.15,.026,.05),.0009*np.sin(np.arctan2(x-np.where(body,0,np.sign(x)*.172),z)*np.where(body,190,70)),0)
        else:r+=line(d-hem)+np.where(d<hem,.0007,0)
    if kind in('shirt','tee','jacket','sweater','blouse'):r+=line((arm-.5)*.05)
    if kind=='shirt':
        fr=front&body&(y<1.36);r+=np.where(fr,line(ax-.016)+np.where(ax<.016,.0010,0),0);yy=(y-.02)%.088-.044;b=np.hypot(x,yy);r+=np.where(fr,.0016*ss(.0062,.0048,b),0);bt=np.where(fr,ss(.0062,.0050,b),0)
        q=np.maximum(np.abs(x+.075)-.045,np.abs(y-1.235)-.055);r+=np.where(front&body,line(q)+.0008*(q<0),0)
    if kind=='jacket':
        for s in(-1,1):q=np.maximum(np.abs(x*s-.105)-.055,np.abs(y-1.03)-.07);r+=np.where(front&body,line(q)+.0014*ss(.001,-.001,q),0);r+=np.where(front&body&(q<0),line(y-1.075),0)
        r+=np.where(body&~front,line(y-1.33),0)
    if kind in('trousers','shorts'):
        r+=np.where(np.abs(z-.0)<.05,line((z-.005)*1.),0);r+=np.where(front&(y>.84)&(y<.99),line(ax-.105+(y-.90)*.45),0);r+=np.where(front&(y>.86),line(ax*1.),0)
        q=np.maximum(np.abs(ax-.082)-.062,np.abs(y-.865)-.068);r+=np.where(z>.03,line(q)+.0010*(q<0),0);r+=np.where(y>.985,.0010,0)
    if kind=='skirt':r+=np.where(y>1.0,.0010,0)+line(y-1.0)
    return r,bt
for (p,hi,s),mi in zip(BAKE,range(len(BAKE))):
    vm,f,uv=at[mi];lp=p.get('bakep',p['p'])[vm];ln=(hm.N[0][np.unique(hn)] if 'bakep' in p else p['n'])[vm]
    I,W=raster(uv,f);yy,xx=np.nonzero(I>=0);k=I[yy,xx];w=W[yy,xx];t=f[k];pos=(lp[t]*w[...,None]).sum(1);nl=U((ln[t]*w[...,None]).sum(1));e1=lp[t[:,1]]-lp[t[:,0]];e2=lp[t[:,2]]-lp[t[:,0]];d1=uv[t[:,1]]-uv[t[:,0]];d2=uv[t[:,2]]-uv[t[:,0]];det=d1[:,0]*d2[:,1]-d2[:,0]*d1[:,1];det=np.where(np.abs(det)<1e-12,1e-12,det)[:,None]
    Tx=(e1*d2[:,1:]-e2*d1[:,1:])/det;Ty=(e2*d1[:,:1]-e1*d2[:,:1])/det # pictures count downwards, the game upwards
    Ty=-Ty;Tx=U(Tx-nl*(Tx*nl).sum(1,keepdims=True));Ty=U(Ty-nl*(Ty*nl).sum(1,keepdims=True))
    if hi.kind=='old':
        q=cKDTree(hi.V[0]);TR=hi.t;ct=hi.V[0][TR].mean(1);_,ti=cKDTree(ct).query(pos,k=6,workers=-1);best=np.full(len(pos),1e9);ou=np.zeros((len(pos),2));tex,un=hi.src
        for a in range(6):
            v0,v1,v2=[hi.V[0][TR[ti[:,a],b]] for b in range(3)];A,B_=v1-v0,v2-v0;D=pos-v0;aa,ab,bb=(A*A).sum(1),(A*B_).sum(1),(B_*B_).sum(1);da,db=(D*A).sum(1),(D*B_).sum(1);dn=np.maximum(aa*bb-ab*ab,1e-18);u_=((bb*da-ab*db)/dn).clip(0,1);v_=((aa*db-ab*da)/dn).clip(0,1);sm=np.maximum(u_+v_,1);u_/=sm;v_/=sm;q=v0+A*u_[:,None]+B_*v_[:,None];dd=((q-pos)**2).sum(1);m=dd<best;best[m]=dd[m];n0,n1,n2_=[un[TR[ti[:,a],b]] for b in range(3)];ou[m]=(n0+(n1-n0)*u_[:,None]+(n2_-n0)*v_[:,None])[m]
        Cc,Nn,Mm=OT[tex];sm=lambda I_:np.stack([map_coordinates(I_[...,b],[(1-ou[:,1])*I_.shape[0]-.5,ou[:,0]*I_.shape[1]-.5],order=1,mode='nearest') for b in range(3)],1);l=(sm(Cc)**2.2)@np.array([.3,.6,.1]);l=(l/np.median(l))**.45;col=np.repeat(np.clip(l,.12,2.2)[:,None],3,1);ms=np.zeros((len(pos),3));nxy=(sm(Nn)[:,:2]*2-1)*.7;bd=np.zeros(len(pos))
    else:
        base=HM if 'bakep' in p else hi.V[0];HN=hm.N[0] if 'bakep' in p else hi.N[0];_,q=cKDTree(base).query(pos,k=6,workers=-1);same=(HN[q]*nl[:,None]).sum(2)>.1;d_=np.linalg.norm(base[q]-pos[:,None],axis=2);ww=np.where(same,1/(d_+.0015)**2,1e-6);ww/=ww.sum(1,keepdims=True);mix=lambda a:(a[q]*(ww[...,None] if a.ndim>1 else ww)).sum(1);nh=U(mix(HN));ao=mix(hi.ao);bd=np.zeros(len(pos));ms=np.zeros((len(pos),3))
        if hi.kind in('skin','head'):
            pr=noise(pos,900)*.5+noise(pos,1900,1)*.5;bl=noise(pos,85)*.6+noise(pos,190,1)*.4;red=.09*bl
            if hi.kind=='head':
                x,y,z=pos.T;ax=np.abs(x);fr=ss(-.05,-.09,z);gs=lambda a,b,c_,d,k:k*np.exp(-((a-b)/c_)**2)*d;e=eyes[0];my=mouth[1]
                ck=np.exp(-((ax-.042)/.017)**2-((y-(my+.045))/.017)**2)*fr;no=np.exp(-(ax/.013)**2-((y-(my+.034))/.013)**2)*fr;er=mix(mk['ears']);lid=mix(mk['eyelids']);sock=np.exp(-((ax-e[0]*1.)/.017)**2-((y-(e[1]-.010))/.0085)**2)*fr;ins=np.exp(-((ax-.0125)/.006)**2-((y-e[1])/.010)**2)*fr
                red+=.45*ck+.45*no+.40*er+.22*sock+.25*ins+.15*np.exp(-(ax/.02)**2-((y-(my-.028))/.012)**2)*fr;ao=ao*(1-.13*sock-.10*lid*fr-.10*ins)
                lp_=ss(.35,.75,mix(mk['lips']));sc=H.scalp(pos);hx_=noise(pos,170)*.0015+noise(pos*[1,.35,1],650,1)*.0025;hr=ss(-.004,.007,sc+hx_)*(y>1.57)*(1-ss(.3,.6,er))
                bt=np.clip((ax-.012)/.044,0,1);by=e[1]+.0225+.006*np.sin(bt*2.3)-.006*bt**2;wd=np.interp(bt,[0,.15,.6,1],[.0042,.0052,.0040,.0012]);hs=noise(np.stack([ax*2600-(y-by)*2200*(1.1-bt),y*160,z*0],1)/32,32,1);br=ss(1.25,.55,np.abs(y-by)/wd+hs*.16)*ss(.0085,.014,ax)*ss(.062,.054,ax)*fr
                jl=ss(my+.030,my+.012,y-.55*(ax-.035).clip(0));mo=np.exp(-((y-(my+.013))/.007)**2)*(ax<.034);bd=np.maximum(jl*ss(1.50,1.535,y+.25*(z+.06)),mo)*ss(-.055,-.080,z-.0*y)*(1-lp_)*(1-ss(.5,.9,ck));sb=ss(.066,.072,ax)*ss(1.555,1.575,y)*ss(e[1]+.0,e[1]-.02,y)*ss(-.045,-.06,z)*ss(-.095,-.082,z);bd=np.clip(np.maximum(bd,sb)*(1+.25*pr),0,1)
                ms=np.stack([br,lp_,hr],1);ao=ao*(1-.0*lp_)
            col=ao[:,None]*(1+.035*pr[:,None]+.03*bl[:,None])*(1-red[:,None]*np.array([.02,.42,.46]))
            if hi.kind=='skin':
                kn=np.exp(-((pos[:,1]-.84+.02)/.05)**2)*(pos[:,1]<.93);col*=1-kn[:,None]*.10*np.array([.2,1,1.])
            bump=pr*.00004
            nxy=np.stack([(nh*Tx).sum(1),(nh*Ty).sum(1)],1)/np.maximum((nh*nl).sum(1),.35)[:,None];e_=4e-4
            fn=lambda q_:(noise(q_,900)*.5+noise(q_,1900,1)*.5)*.000045
            nxy[:,0]-=(fn(pos+Tx*e_)-fn(pos-Tx*e_))/(2*e_);nxy[:,1]-=(fn(pos+Ty*e_)-fn(pos-Ty*e_))/(2*e_)
        else:
            arm=mix(hi.w[:,3:9].sum(1));edge=cKDTree(hi.edge) if hasattr(hi,'edge') else None;w_=hi.w[:,3:9].sum(1);e_=7e-4;fn=lambda q_:relief(hi.kind,q_,edge,arm+((q_-pos)*np.sign(pos[:,:1])*[1,0,0]).sum(1)*18)
            r0,bt=fn(pos);nxy=np.stack([(nh*Tx).sum(1),(nh*Ty).sum(1)],1)/np.maximum((nh*nl).sum(1),.35)[:,None];crease=lambda q_:.0011*(noise(q_*[1,.6,1],55)*.6+noise(q_,120,1)*.25)
            for a,T_ in enumerate((Tx,Ty)):nxy[:,a]-=(fn(pos+T_*e_)[0]-fn(pos-T_*e_)[0])/(2*e_)+(crease(pos+T_*.002)-crease(pos-T_*.002))/.004
            col=np.repeat((ao*(1+.05*noise(pos,40))*(1-.28*ss(-.0003,-.0011,r0)))[:,None],3,1);ms[:,0]=bt
    l=np.maximum(1,np.linalg.norm(nxy,axis=1,keepdims=True)/.92);nxy/=np.sqrt(1+(nxy**2).sum(1,keepdims=True))*1.;IC[yy,xx]=col*.5;IN[yy,xx,:2]=nxy*.5+.5;IN[yy,xx,2]=bd;IM[yy,xx]=ms;DONE[yy,xx]=1
    p['vm']=vm;p['uv']=np.stack([uv[:,0],1-uv[:,1]],1);p['f']=f.astype(int)
say('baked',DONE.mean().round(2))
for p in PIECES: # corners doubled where the picture has a cut
    v=p.pop('vm',None)
    if v is None and 'uvof' in p:continue
    if v is not None:
        for k in('p','n','n2','dF','dH','r','b','tone'):p[k]=p[k][v]
        p['_vm']=v
for p in PIECES:
    if 'uvof' in p:
        q=p['uvof'];v=q['_vm'];p['uv']=q['uv'];p['f']=q['f']
        for k in('p','n','n2','dF','dH','r','b','tone'):p[k]=p[k][v]
for p in list(PIECES):
    if 'sub' in p:a=p['sub'];u,i=np.unique(p['f'][a],return_inverse=True);PIECES.append({**{k:(p[k][u] if k in('p','n','n2','dF','dH','r','b','tone','uv') else p[k]) for k in p if k!='sub'},'f':i.reshape(-1,3),'name':'under','bit':BIT['jacket']})
i=distance_transform_edt(~DONE,return_distances=False,return_indices=True);srgb=lambda l:np.clip(np.where(l<=.0031308,l*12.92,1.055*np.maximum(l,1e-9)**(1/2.4)-.055),0,1)
fill=lambda a:a[i[0],i[1]];sv=lambda a,n,**k:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{out}/people_{n}.webp',**k)
sv(srgb(fill(IC)),'c',quality=88,method=6);sv(fill(IN),'n',quality=90,method=6);sv(fill(IM),'m',quality=82,method=6);t=hair.texture();sv(np.concatenate([np.repeat(t[...,:1],3,2),t[...,1:]],2),'h',quality=86,method=6,exact=True)
# ---- shapes
head=[];blob=b''
step=lambda a:np.concatenate([np.diff(a[:,k].astype(np.int16),prepend=0).astype(np.uint8) for k in range(a.shape[1])]).tobytes()
for p in PIECES:
    f=p['f'];o=-np.ones(len(p['p']),int);k=0 # corners in the order they are used: packs smaller
    u,first_=np.unique(f.ravel(),return_index=True);order=u[np.argsort(first_)];o[order]=np.arange(len(order));f=o[f]
    q=lambda a,s:np.clip(np.round(a[order]*s),-32767,32767).astype('<i2').view(np.uint8).reshape(len(order),-1);b8=lambda a:np.clip(np.round(U(a[order])*127),-127,127).astype(np.int8).view(np.uint8)
    rec=np.concatenate([q(p['p'],16000),q(p['uv'],32000),b8(p['n']),b8(p['n2']),q(p['dF'],50000),q(p['dH'],50000),p['r'][order].astype(np.uint8),np.clip(np.round(p['b'][order]*255),0,255).astype(np.uint8)[:,None],np.clip(p['tone'][order]*200,0,255).astype(np.uint8)[:,None]],1)
    v=step(rec);x=step(f.ravel().astype('<u2').view(np.uint8).reshape(-1,2));head.append(dict(k=p['name'],q=p['near'],z=p['zone'],b=int(p['bit']),v=len(blob),n=len(order),x=len(blob)+len(v),i=f.size));blob+=v+x
e=eyes[0];js=json.dumps(dict(parts=head,eye=[round(float(a),4) for a in e]),separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(f'{out}/people.bin','wb').write(struct.pack('<I',len(js))+js+blob)
import zlib;say('done',len(blob),'bytes, packed',len(zlib.compress(blob,9)),'corners near',sum(p['n'] for p in head if p['q']),{n:os.path.getsize(f'{out}/people_{n}.webp') for n in'cnmh'})
T_={(p['k'],p['q']):p['i']//3 for p in head};print(T_)
