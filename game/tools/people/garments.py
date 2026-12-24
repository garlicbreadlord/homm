# Every piece of clothing, hung on a man, a woman and a stout man: the same corners in each, so that the game can go between them.
import sys,time,numpy as np,human as h,cloth as c
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
RACE=(.6,.2,.2)
def bodies():return[c.Body(h.shape('male',RACE,.3,.55,.5)),c.Body(h.shape('female',RACE,.25,.45,.45)),c.Body(h.shape('male',RACE,.45,.5,1.))]
def top(hem,sleeve,vee=0,neck=.078,open_=0):
    """hem: height in the man's measure; sleeve: 0..2 along the arm; vee: how deep the front opens; neck: how far out round the neck; open_: half the gap of an open front"""
    def F(B,p,w):
        a,_=B.arm(p);N=B.J['neck_01'];arm=w[:,3:9].sum(1);t0=B.J['thigh_l'][1];hm=t0+(hem-.94)*N[1]/1.52;d=p[:,1]-hm
        d=np.minimum(d,np.where(arm>.45,(sleeve-a)*.27,1.));k=N[1]/1.516;C=N+[0,.002,-.006]
        q=p-C;q[:,1]-=.035*ss(-.02,.05,q[:,2]);r=np.sqrt(q[:,0]**2+q[:,2]**2+(np.minimum(q[:,1],0)*.85)**2);d=np.minimum(d,np.where(arm<.7,r-neck*k,1.))
        f=ss(.0,-.05,q[:,2])*(arm<.5)
        if vee:x=np.abs(p[:,0]);y=p[:,1]-(N[1]-vee);d=np.minimum(d,x*.88-y*.47+(1-f)*.3)
        if open_:d=np.minimum(d,np.abs(p[:,0])-open_+(1-f)*.3)
        return d
    return F
def cuffs(k,at=1.72,hem=1.):
    def S(B,v):a=B.arm(v)[0];o=np.abs(v[:,0])>.3;return np.where(o,1-(1-k)*ss(at,at+.08,a),1.)
    return S
def lapel(B,v):N=B.J['neck_01'];return .10*ss(.16,.09,np.hypot(v[:,0],v[:,1]-N[1]))
def legs(waist,to):
    def F(B,p,w):
        _,l=B.arm(p);t=B.J['thigh_l'][1];return np.minimum(np.minimum(np.minimum(t+waist-p[:,1],(to-l)*.42),p[:,1]-np.where(to>1.5,.15,-9)),np.where(w[:,3:9].sum(1)>.3,-1.,1.))
    return F
def thick(body,arm):
    def S(B,v):a=B.arm(v)[0]*(np.abs(v[:,0])>.17);return body+(arm-body)*ss(.05,.7,a)
    return S
def belt(at):return lambda B,v:ss(at-.012,at,v[:,1]-B.J['thigh_l'][1])
def skirt(B,to,flare,folds,n=84,m=26):
    """a tube from the waist to below the knee; its corners follow hips and legs"""
    t=B.J['thigh_l'][1];y0=t+.115;R=[]
    P=B.P;a=np.arange(n)/n*2*np.pi;d=np.stack([np.sin(a),-np.cos(a)],1)
    def hull(y):
        s=P[(np.abs(P[:,1]-y)<.012)&(np.abs(P[:,0])<.24)][:,[0,2]];s=s-[0,.0];return (d@s.T).max(1)
    ys=np.linspace(y0,to*t/.94,m);prev=None
    for i,y in enumerate(ys):
        r=hull(y);u=i/(m-1);rr=r+.003 if i==0 else np.maximum(r+.004+.01*min(1,u*3),(prev if y<t else r)+0*u);prev=rr
        rr=rr*(1+flare*u*u*.5+flare*.25*u)*(1+folds*u**.6*np.cos(a*13+np.sin(a*3)*1.2));R.append(np.stack([d[:,0]*rr,np.full(n,y),d[:,1]*rr],1))
    v=np.concatenate(R);f=[]
    for i in range(m-1):
        for j in range(n):k=(j+1)%n;f.append([i*n+j,i*n+k,(i+1)*n+k,(i+1)*n+j])
    f=np.array(f);w=np.zeros((len(v),15));y=v[:,1]/t*.91;leg=ss(.95,.66,y)*(.35+.6*ss(.0,.12,np.abs(v[:,0])))*1.;L=ss(.05,-.05,v[:,0]);w[:,0]=1-leg;w[:,9]=leg*L;w[:,10]=leg*(1-L)
    n0=h.normals(v,h.tri(f));
    if (n0[:,[0,2]]*v[:,[0,2]]).sum()<0:f=f[:,::-1]
    return v,f,w
def follow(B,v,w,k):
    """cloth that has come down moves with what it hangs on now, not with what it was cut from"""
    if k in('trousers','shorts','skirt'):return w
    y=v[:,1]-B.J['thigh_l'][1];a=(ss(.16,.06,y)*(w[:,3:9].sum(1)<.3))[:,None];d,i=B.tree.query(v,k=12);n=B.w[i].mean(1);n[:,3:9]=0;c0=ss(.0,.075,np.abs(v[:,0]))[:,None];n[:,0:1]+=(n[:,9:].sum(1,keepdims=True))*(1-c0);n[:,9:]*=c0;n/=np.maximum(n.sum(1,keepdims=True),1e-6);return w*(1-a)+n*a
LIE=dict(blouse=.006,tee=.007,shirt=.007,sweater=.010,jacket=.019)
def neckband(B,v,f,lie):
    """the edge round the neck lies on the shoulders and does not stand up or fold"""
    N=B.J['neck_01'];l=[l for l in c.loops(f) if len(l)>20 and np.hypot(*(v[l].mean(0)-N)[[0,1]])<.16 or len(l)>20 and lie>.015]
    e=np.concatenate(l);e=e[(np.abs(v[e,0])<.13)&(v[e,1]>N[1]-.10)]
    if not len(e):return v
    from scipy.spatial import cKDTree
    d=cKDTree(v[e]).query(v)[0];a=ss(.05,.012,d);v=v.copy()
    fix=np.zeros(len(v),bool);b=ss(.075,.02,d)
    if lie<.015: # a round, even edge, the same on both sides; the cloth round it is laid out again
        for q in l:
            g=v[q]
            for _ in range(80):g=.5*g+.25*(np.roll(g,1,0)+np.roll(g,-1,0))
            m=g*[-1,1,1];g=.5*g+.5*m[cKDTree(m).query(g)[1]]
            for _ in range(10):g=.5*g+.25*(np.roll(g,1,0)+np.roll(g,-1,0))
            v[q]=g;fix[q]=True
        for _ in range(40):s=c.soft(v,f,1,.6);v+=(s-v)*(b*~fix)[:,None]
    for _ in range(6):
        s=c.soft(v,f,1,.5);v+=(s-v)*(a*~fix*.6)[:,None];q,i=B.tree.query(v,k=6);o=np.einsum('ijk,ijk->ij',v[:,None]-B.P[i],B.N[i]).mean(1);n=B.N[i].mean(1);n/=np.linalg.norm(n,axis=1,keepdims=True);t=np.clip(o,lie*.8,lie*1.25);v+=n*((t-o)*a)[:,None]
    return v
def make(Bs,only=None,G=None):
    G=G or {};K={};T=time.time()
    def put(k,F):
        V,f,w=F() if not only or k in only or k not in G else (G[k][3],G[k][1],G[k][2]);U=V;V=[neckband(B,v,f,LIE[k]) for B,v in zip(Bs,V)] if k in LIE else V;w=follow(Bs[0],V[0],w,k);K[k]=V;G[k]=([B.down(v,w) for B,v in zip(Bs,V)],f,w,U);print(k,len(f),'faces',round(time.time()-T),'s',flush=True)
    on=lambda *n:[B.over(*[(K[k][i],G[k][1]) for k in n]) for i,B in enumerate(Bs)]
    leg=dict(off=lambda B,v:.004+.016*ss(.0,-.5,v[:,1]-B.J['thigh_l'][1]),pin=belt(.075))
    put('trousers',lambda:c.fit(Bs,legs(.10,1.88),ease=(1.02,1.0),bend=.2,fine=(1.02,1.02),**leg))
    put('shorts',lambda:c.fit(Bs,legs(.10,.80),ease=(1.05,1.0),bend=.2,fine=(1.02,1.0),**leg))
    put('blouse',lambda:c.fit(Bs,top(.94,.50,.060,.078),ease=(1.03,1.0),off=thick(.007,.008)))
    O=on('trousers')
    put('shirt',lambda:c.fit(O,top(.955,1.84,.060,.066),snug=cuffs(.92),ease=(1.06,1.0),off=thick(.016,.006),fine=(1.03,1.01)))
    put('tee',lambda:c.fit(O,top(.965,.62,0,.070),ease=(1.06,1.0),off=thick(.014,.010),fine=(1.03,1.005)))
    put('sweater',lambda:c.fit(O,top(.97,1.86,0,.070),snug=cuffs(.86),ease=(1.09,1.02),off=thick(.02,.010),bend=.3,fine=(1.02,1.02)))
    O=on('trousers','tee')
    put('jacket',lambda:c.fit(O,top(.95,1.85,0,.080,.05),pin=lapel,snug=cuffs(.92),ease=(1.06,1.0),off=thick(.022,.014),bend=.5,fine=(1.015,1.01)))
    def sk():s=[skirt(B,.44,.30,.03) for B in Bs];return c.finish(on('blouse'),[x[0] for x in s],s[0][1],s[0][2],ease=(1.,1.),off=0.,pin=belt(.105),bend=.08,fine=(1.0,1.0),steps=120)
    put('skirt',sk)
    return G
if __name__=='__main__':
    import pickle,os;p=sys.argv[1];G=pickle.load(open(p,'rb')) if len(sys.argv)>2 else None;pickle.dump(make(bodies(),sys.argv[2:],G),open(p,'wb'))
