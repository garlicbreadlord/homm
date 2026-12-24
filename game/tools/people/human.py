# The human body from MakeHuman (base mesh, shapes and bone weights, all CC0; unpacked from the Python package "anny"), put into the
# rest pose of the game: 1.77 m, facing -z, arms down, joints where src/figure.js has them.
import gzip,json,os,re,numpy as np,scipy.sparse as sp
D=os.environ.get('ANNY','/tmp/mh/a/anny/data')+'/mpfb2/'
V0=[];G={};F=[];UV=[];FU=[];g=''
for l in open(D+'3dobjs/base.obj'):
    a=l.split()
    if not a:continue
    if a[0]=='v':V0.append([float(x) for x in a[1:4]])
    elif a[0]=='vt':UV.append([float(x) for x in a[1:3]])
    elif a[0]=='g':g=a[1]
    elif a[0]=='f':
        q=[x.split('/') for x in a[1:]];G.setdefault(g,[]).append(len(F));F.append([int(x[0])-1 for x in q]);FU.append([int(x[1])-1 if len(x)>1 and x[1] else 0 for x in q])
V0=np.array(V0);UV=np.array(UV);F=np.array([f if len(f)==4 else f+[f[2]] for f in F]);FU=np.array([f if len(f)==4 else f+[f[2]] for f in FU])
_t={}
def target(n):
    if n not in _t:
        d=np.zeros_like(V0)
        for l in gzip.open(D+'targets/'+n+'.target.gz','rt'):
            a=l.split()
            if len(a)==4 and a[0][0]!='#':d[int(a[0])]=[float(x) for x in a[1:]]
        _t[n]=d
    return _t[n]
def both(n):return target(n.replace('*','l'))+target(n.replace('*','r'))
def shape(sex='male',race=(1,0,0),old=0.,muscle=.5,weight=.5,extra=()):
    # muscle, weight 0..1 with .5 average
    v=V0.copy()
    for r,w in zip(('caucasian','african','asian'),race):
        for a,k in(('young',1-old),('old',old)):
            if w*k:v+=target(f'macrodetails/{r}-{sex}-{a}')*w*k
    for a,k in(('young',1-old),('old',old)):
        for m,mk in(('min',max(0,1-2*muscle)),('average',1-abs(2*muscle-1)),('max',max(0,2*muscle-1))):
            for q,qk in(('min',max(0,1-2*weight)),('average',1-abs(2*weight-1)),('max',max(0,2*weight-1))):
                if k*mk*qk:v+=target(f'macrodetails/universal-{sex}-{a}-{m}muscle-{q}weight')*k*mk*qk
    for n,w in extra:v+=(both(n) if '*' in n else target(n))*w
    return v
# ---- bones
RIG=json.load(open(D+'rigs/standard/rig.game_engine.json'));WT=json.load(open(D+'rigs/standard/weights.game_engine.json'))['weights']
JG={k[len('joint-'):]:sorted({i for f in v for i in F[f]}) for k,v in G.items() if k.startswith('joint-')}
def joint(v,b,e='head'):
    s=RIG[b][e]
    if s['strategy']=='CUBE':return v[JG[s['cube_name'][len('joint-'):]]].mean(0)
    ix=s.get('vertex_indices') or [s['vertex_index']];return v[ix].mean(0)
PART=['hips','chest','head','upperArmL','upperArmR','foreArmL','foreArmR','handL','handR','thighL','thighR','shinL','shinR','footL','footR']
JOINT=np.array([[0,.93,0],[0,1.05,0],[0,1.495,-.002],[-.172,1.398,.004],[.172,1.398,.004],[-.172,1.126,.004],[.172,1.126,.004],[-.172,.864,0],[.172,.864,0],[-.092,.91,0],[.092,.91,0],[-.092,.485,-.004],[.092,.485,-.004],[-.092,.085,.004],[.092,.085,.004]])
OF={'Root':0,'pelvis':0,'spine_01':0,'spine_02':1,'spine_03':1,'clavicle_l':1,'clavicle_r':1,'neck_01':2,'head':2}
for s,i in(('_l',0),('_r',1)):
    OF['upperarm'+s]=3+i;OF['lowerarm'+s]=5+i;OF['hand'+s]=7+i;OF['thigh'+s]=9+i;OF['calf'+s]=11+i;OF['foot'+s]=13+i;OF['ball'+s]=13+i
    for f in('index','middle','ring','pinky','thumb'):
        for k in'123':OF[f'{f}_0{k}{s}']=7+i
W=np.zeros((len(V0),15));WF={}
for b,l in WT.items():
    l=np.array(l).reshape(-1,2)
    if not len(l):continue
    np.add.at(W[:,OF[b]],l[:,0].astype(int),l[:,1])
    if re.match('(index|middle|ring|pinky|thumb)_',b):w=np.zeros(len(V0));w[l[:,0].astype(int)]=l[:,1];WF[b]=w
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
flip=np.array([-.1,.1,-.1]) # decimetres to metres, and round to face -z
def rot(a,b): # turns a into b
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c)
def axis(a,t):
    a=a/np.linalg.norm(a);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
def poser(v,curl=1.):
    """what takes each part into the rest pose of the game: matrices A for points q (= v*flip, fingers bent), and the scale k"""
    q=v*flip;J=lambda b,e='head':joint(v,b,e)*flip
    # fingers bend a little, as in a hand that hangs
    for s in'lr':
        hand=J('hand_'+s);palm=np.cross(J('index_01_'+s)-hand,J('pinky_01_'+s)-hand)*(1 if s=='r' else -1);palm/=np.linalg.norm(palm)
        for f,A in(('index',(.20,.34,.24)),('middle',(.28,.40,.28)),('ring',(.34,.46,.32)),('pinky',(.36,.48,.34)),('thumb',(.10,.16,.22))):
            Q=[J(f'{f}_0{k}_{s}') for k in'123']+[J(f'{f}_03_{s}','tail')];R=np.eye(3);T=np.zeros(3)
            for k in range(3):
                d=Q[k+1]-Q[k];ax=np.cross(d,palm)
                if f=='thumb':ax=np.cross(d,(J('index_01_'+s)-Q[0]))
                r=axis(ax,A[k]*curl*SGN);c=Q[k]
                w=sum(WF.get(f'{f}_0{m}_{s}',0) for m in range(k+1,4))
                w=np.clip(w,0,1)[:,None];c0=c.copy();q=q*(1-w)+((q-c0)@r.T+c0)*w;Q=[c0+r@(x-c0) if i>k else x for i,x in enumerate(Q)]
    top=q[F[G['body']].ravel(),1];H=top.max()-top.min();k=1.765/H
    A=[None]*15;src=np.array([J('pelvis'),J('spine_02'),J('neck_01')]+[J(b+s) for b in('upperarm','lowerarm','hand','thigh','calf','foot') for s in('_l','_r')])
    end={3:5,4:6,5:7,6:8,9:11,10:12,11:13,12:14}
    for i in range(15):
        R=np.eye(3);S=k
        if i in end:
            a=src[end[i]]-src[i];b=JOINT[end[i]]-JOINT[i];R=rot(a,b);al=b/np.linalg.norm(b);L=np.linalg.norm(b)/np.linalg.norm(a);M=(np.eye(3)*k+(L-k)*np.outer(al,al))@R # as long as the bone, as thick as it was
        elif i in(7,8):
            tip=(J('middle_01_'+('l' if i==7 else 'r')))-src[i];R=rot(tip,np.array([0,-1,-.10]));M=R*k*.97
        else:M=np.eye(3)*k
        A[i]=(M,JOINT[i]-M@src[i])
    # trunk: stretched to fit between hip, waist and neck
    def fit(i,y0,y1,t0,t1,x,z):
        s=(t1-t0)/(y1-y0);M=np.diag([k,s,k]);return(M,np.array([0,t0-s*y0,z]))
    hy=(src[9][1]+src[10][1])/2;ny=src[2][1];hz=(src[9][2]+src[10][2])/2
    A[0]=A[1]=fit(0,hy,ny,.91,1.495,0,-k*hz);zn=.005-(k*src[2][2]-k*hz)
    M=np.eye(3)*k;A[2]=(M,JOINT[2]-M@src[2]+np.array([0,0,0]));A[2]=(M,np.array([0,1.495-k*ny,-k*hz]))
    return A,q,k
def pose(A,q,w):
    out=np.zeros_like(q)
    for i,(M,t) in enumerate(A):out+=w[:,i:i+1]*(q@M.T+t)
    return out
def rest(v):A,q,k=poser(v);return pose(A,q,W)
SGN=1
body=F[G['body']];bodyU=FU[G['body']]
def tri(f):return np.concatenate([f[:,[0,1,2]],f[f[:,2]!=f[:,3]][:,[0,2,3]]])
def normals(v,t):
    n=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);o=np.zeros_like(v)
    for i in range(3):np.add.at(o,t[:,i],n)
    return o/np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-12)

def split(v,f,w=None):
    """each four-sided face into four, smoothly (Catmull-Clark; open edges stay). f: faces of v; more columns w are carried along"""
    X=np.concatenate([v,w],1) if w is not None else v;n=len(X);c=X[f].mean(1)
    e=np.concatenate([f[:,[i,(i+1)%4]] for i in range(4)]);es=np.sort(e,1);u,inv,cnt=np.unique(es,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel();m=len(f)
    fs=np.zeros((len(u),X.shape[1]));np.add.at(fs,inv,np.tile(c,(4,1)));mid=X[u].mean(1);ep=np.where((cnt==2)[:,None],(mid*2+fs)/4,mid)
    val=np.bincount(f.ravel(),minlength=n).astype(float);Fa=np.zeros_like(X);np.add.at(Fa,f.ravel(),np.repeat(c,4,0));Fa/=np.maximum(val,1)[:,None]
    R=np.zeros_like(X);ev=np.bincount(u.ravel(),minlength=n);np.add.at(R,u.ravel(),np.repeat(mid,2,0));R/=np.maximum(ev,1)[:,None]
    P=(Fa+2*R+(val-3)[:,None]*X)/np.maximum(val,1)[:,None];b=u[cnt==1];B=np.zeros(n,bool);B[b.ravel()]=1;S=np.zeros_like(X);np.add.at(S,b[:,0],X[b[:,1]]);np.add.at(S,b[:,1],X[b[:,0]]);bc=np.bincount(b.ravel(),minlength=n)
    P[B]=.75*X[B]+.25*S[B]/np.maximum(bc[B],1)[:,None];P[val==0]=X[val==0]
    if w is not None:P[:,3:]=X[:,3:]
    o=np.concatenate([P,ep,c]);E=(n+inv).reshape(4,m).T;C=n+len(u)+np.arange(m);q=np.stack([np.stack([f[:,i],E[:,i],C,E[:,i-1]],1) for i in range(4)],1).reshape(-1,4)
    return (o[:,:3],q,o[:,3:]) if w is not None else (o,q)
def pick(v,f,keep,*more):
    f=f[keep];u,i=np.unique(f,return_inverse=True);return (v[u],i.reshape(f.shape))+tuple(m[u] for m in more)
def rest_y(b):return pose(b.A,b.q,W)[:,1]
