# Eight heads with neck and upper chest, all from the same corners, and how their lids close and their mouths open.
import numpy as np,human as h,os
from PIL import Image
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Z=np.load(os.environ.get('MHT','/tmp/mh/m/makehuman/data/targets.npz'))
def unit(n):
    k='targets/expression/units/caucasian/'+n;d=np.zeros_like(h.V0);d[Z[k+'.index'].astype(int)]=Z[k+'.vector']
    return d*(1e-3 if np.abs(d).max()>30 else 1)
T=h.target
W=[ # sex, race (caucasian, african, asian), age, weight, and what makes them themselves
 ('male',(.9,0,.1),.22,.5,[('nose/nose-hump-incr',.35),('chin/chin-width-incr',.4),('head/head-rectangular',.45),('eyebrows/eyebrows-trans-down',.45)]),
 ('male',(.1,.85,.05),.25,.5,[('head/head-oval',.5),('chin/chin-prominent-incr',.25),('cheek/*-cheek-bones-incr',.4)]),
 ('male',(.15,0,.85),.30,.55,[('head/head-round',.35),('nose/nose-scale-horiz-decr',.2),('chin/chin-height-decr',.2)]),
 ('male',(.95,.05,0),.88,.62,[('head/head-square',.4),('nose/nose-scale-vert-incr',.45),('head/head-age-incr',.35),('head/head-fat-incr',.25)]),
 ('female',(.95,0,.05),.20,.45,[('head/head-oval',.45),('nose/nose-hump-decr',.4),('cheek/*-cheek-bones-incr',.3)]),
 ('female',(.05,.9,.05),.25,.5,[('head/head-diamond',.3),('cheek/*-cheek-volume-incr',.25)]),
 ('female',(.35,.1,.55),.30,.5,[('head/head-round',.3),('nose/nose-width1-decr',.3)]),
 ('female',(.9,0,.1),.85,.55,[('head/head-square',.2),('head/head-age-incr',.3),('nose/nose-trans-down',.2)])]
def shape(i):s,r,o,w,x=W[i];return h.shape(s,r,o,.5,w,[(n,k) for n,k in x])
G=h.G;eyeL,eyeR=[np.unique(h.F[G['helper-'+s+'-eye']]) for s in'lr']
def line(t): # how high the hair begins, going round the head from the forehead (0) to the nape (pi)
    return np.interp(t,[0,.35,.62,.85,1.12,1.30,1.45,1.75,2.0,2.3,3.15],[1.705,1.707,1.716,1.706,1.668,1.632,1.655,1.660,1.622,1.592,1.578])
CZ=-.062
def scalp(p):
    """metres above the line where hair begins (below 0: bare skin)"""
    t=np.arctan2(np.abs(p[:,0]),-(p[:,2]-CZ));return (p[:,1]-line(t))
def make(bodies):
    """points of the whole body in the rest pose for each head, then what blink and speech add, then the two eyes"""
    R=[];rest_=[.08,.08,.0,.06,.13,.12,.05,.08];lid=unit('eye-left-closure')+unit('eye-right-closure');jaw=unit('mouth-open');smile=unit('mouth-corner-puller')
    for i in range(8):
        v=shape(i)+lid*rest_[i]+smile*[.10,.16,.12,.05,.20,.20,.18,.14][i];A,q,k=h.poser(v);p=h.pose(A,q,h.W);M=A[2][0]@np.diag(h.flip);b=bodies[1 if W[i][0]=='female' else 0];std=h.pose(b.A,b.q,h.W)
        t=ss(1.475,1.40,p[:,1])[:,None];p=p*(1-t)+std*t;n=h.normals(p[:13380],h.tri(h.body));p[:13380]-=n*(.007+.013*np.maximum(ss(.06,.10,np.abs(p[:13380,:1])),ss(-.01,.03,p[:13380,2:3])*.6))*ss(1.49,1.45,p[:13380,1:2]-.02*ss(-.02,.02,p[:13380,2:3]))
        E=[]
        for ix in(eyeR,eyeL):
            e=p[ix];lo,hi=e.min(0),e.max(0);E.append((*( (lo+hi)/2),(hi-lo)[:2].mean()/2)) # centre and size of the ball
        R.append(dict(p=p,blink=lid@M.T,jaw=jaw@M.T,eye=np.array(E),sex=W[i][0],old=W[i][2]))
    m=np.mean([r['p'] for r in R],0);k=ss(-.012,.018,scalp(m))[:,None]*(m[:,1:2]>1.56) # one skull for all, so that any hair fits any head
    for r in R:
        e=r['p']-m;y=e[(scalp(m)>-.01)&(scalp(m)<.02)&(m[:,1]>1.56)].mean(0);r['p']=r['p']-(e)*k
    return R
if __name__=='__main__':
    import garments,json,sys;B=garments.bodies();R=make(B);T3=h.tri(h.body);m=[]
    def dump(f,v,t):np.array([len(v),len(t)],'<i4').tofile(f);open(f,'ab').write(v.astype('<f4').tobytes()+t.astype('<i4').tobytes())
    print([np.abs(r['blink']).max().round(4) for r in R][:2],[np.abs(r['jaw']).max().round(4) for r in R][:2],R[0]['eye'].round(4))
    for i,r in enumerate(R):
        p=r['p'];k=p[T3].mean(1)[:,1]>1.36;ey=h.tri(h.F[np.array(G['helper-l-eye']+G['helper-r-eye'])]);f=f'/tmp/f12/w/h{i}'
        dump(f,p+(r['blink'] if i==1 else 0)+(r['jaw']*.6 if i in(2,5) else 0),T3[k]);dump(f+'e',p,ey);x=dict(x=(i%4-1.5)*.42,yaw=.35)
        m+= [dict(file=f,color='#c9a088',y=-.42*(i//4),**x),dict(file=f+'e',color='#e8e6e0',y=-.42*(i//4),**x)]
    json.dump(dict(m=m,cam=[0,1.42,-6],at=[0,1.42,0],fov=8.4,w=1700,h=860),open('/tmp/f12/w/h.json','w'))
