"""Real people's movement for body.js, out of the CMU Graphics Lab motion capture database (mocap.cs.cmu.edu, free for any use).
  python3 -I tools/people/moves.py cmu.h5 src/moves.js
cmu.h5 is DeepMind's copy, already as joint positions: storage.googleapis.com/dm_control/cmu_2020_dfe3e9e0.h5 (476 MB, needs h5py, scipy).
Walks and runs become one average double step; standing and talking become clips. Directions are the game's: x right, y up, -z ahead."""
import sys,json,base64,h5py,numpy as np
from scipy.signal import find_peaks
from scipy.ndimage import gaussian_filter1d
F=h5py.File(sys.argv[1]);DT=.03;N=32;K=.825 # the length of our legs, thigh and shin
WALK=[('007_01',0,None),('008_02',0,None),('016_31',30,120),('035_33',0,None),('002_01',0,None),('038_01',20,95),('010_04',55,150),('016_32',45,158),('005_01',5,145),('015_14',645,765)]
RUN=[(k,0,None)for k in('002_03','009_09','016_36','035_17','035_22')]
# standing about, and talking with the hands
IDLE=[('015_04',0,272),('015_05',0,282),('132_39',6,169),('082_08',0,215),('075_06',224,330),('075_15',245,427),('040_10',0,198),('075_15',618,745),('041_10',465,700)]
TALK=[('026_02',1406,1590),('031_03',585,815),('026_07',240,420),('029_12',4040,4125),('040_12',593,705),('076_10',150,340)]
def load(k):return F['CMU_'+k]['walkers/walker_0/body_positions'][:].reshape(31,3,-1).transpose(2,0,1).astype(float)
nz=lambda a:a/np.maximum(1e-9,np.linalg.norm(a,axis=-1,keepdims=True))
def smooth(a,n):
    w=np.hanning(n+2)[1:-1];w/=w.sum();p=np.pad(a,[(n//2,n-1-n//2)]+[(0,0)]*(a.ndim-1),'edge');return np.apply_along_axis(lambda v:np.convolve(v,w,'valid'),0,p)
def frame(right,up):x=nz(right);y=nz(up-(up*x).sum(-1,keepdims=True)*x);return np.stack([x,y,np.cross(x,y)],-1)
def euler(R):return np.stack([np.arcsin(np.clip(-R[...,1,2],-1,1)),np.arctan2(R[...,0,2],R[...,2,2]),np.arctan2(R[...,1,0],R[...,1,1])],-1) # YXZ, as three.js
def mat(e): # of YXZ angles
    x,y,z=e;cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
def channels(P,o,head,straight=1):
    """angles of hips, chest, head and arms, and the feet seen from o (a point that goes along evenly)"""
    c,s=np.cos(head),np.sin(head);z0=0*c;ahead=np.stack([c,s,z0],-1);lf=np.stack([-s,c,z0],-1)
    Q=np.stack([-((P-o[:,None])*lf[:,None]).sum(-1),P[...,2],-((P-o[:,None])*ahead[:,None]).sum(-1)],-1)
    H=frame(Q[:,6]-Q[:,1],Q[:,11]-Q[:,0]);C=frame(Q[:,25]-Q[:,18],Q[:,13]-Q[:,11])
    # markers sit a little differently on everybody: whoever stands or walks is straight on the average
    m=euler(H).mean(0)*straight;H=H@mat(m).T;rel=np.einsum('tji,tjk->tik',H,C);m=euler(rel).mean(0)*straight;C=C@mat(m).T;C_=np.einsum('tji,tjk->tik',H,C)
    hd=nz(Q[:,16]-Q[:,15]);hy=np.arctan2(-hd[:,0],-hd[:,2]);hx=np.arcsin(np.clip(hd[:,1],-1,1));up=[]
    for sh,el,wr,sd in((18,19,20,-1),(25,26,27,1)):
        d=np.einsum('tji,tj->ti',C,nz(Q[:,el]-Q[:,sh]));e=np.einsum('tji,tj->ti',C,nz(Q[:,wr]-Q[:,el]));th=np.arcsin(np.clip(d[:,0],-1,1));a=np.unwrap(np.arctan2(-d[:,2],-d[:,1]))
        ca,sa,ct,st=np.cos(a),np.sin(a),np.cos(th),np.sin(th);o1=z0+1
        Rx=np.stack([np.stack([o1,z0,z0],-1),np.stack([z0,ca,-sa],-1),np.stack([z0,sa,ca],-1)],-2);Rz=np.stack([np.stack([ct,-st,z0],-1),np.stack([st,ct,z0],-1),np.stack([z0,z0,o1],-1)],-2)
        f=np.einsum('tji,tj->ti',Rx@Rz,e);bend=np.arccos(np.clip(-f[:,1],-1,1));w=np.sin(bend)**2+1e-4;v=smooth(np.stack([-f[:,0],-f[:,2]],-1)*w[:,None],7)
        # the turn of the arm: +tw brings the hand in before the belly, on either side
        up+=[a,sd*th,-sd*np.unwrap(np.arctan2(v[:,0],v[:,1]))*-1*-1,bend]
    feet=[]
    for an,to in((3,4),(8,9)):t=nz(Q[:,to]-Q[:,an]);feet+=[-Q[:,an,2],Q[:,an,1],np.arcsin(np.clip(t[:,1],-1,1)),-Q[:,to,2],Q[:,to,1]]
    hip=(Q[:,1]+Q[:,6])/2;leg=np.mean([np.linalg.norm(Q[:,a]-Q[:,b],axis=-1).mean()+np.linalg.norm(Q[:,b]-Q[:,c],axis=-1).mean()for a,b,c in((1,2,3),(6,7,8))])
    # an arm that hangs: the markers put the left one closer in, turn both out, and never see it straight
    up[1]+=.09;up[5]-=.07;up[2]-=.27;up[6]-=.50;up[3]=np.maximum(.08,up[3]-.22*np.exp(-up[3]));up[7]=np.maximum(.08,up[7]-.22*np.exp(-up[7]));up[0]+=.10;up[4]+=.10
    return np.column_stack([euler(H),euler(C_),hx-hx.mean(),hy,*up,hip]),np.column_stack(feet),leg
def gait(k,a,b,run):
    P=load(k)[a:b];o=(P[:,1]+P[:,6])/2;q=np.arange(len(P));line=np.stack([np.polyval(np.polyfit(q,o[:,i],2),q)for i in(0,1)]+[0*q],-1);g=np.gradient(line,axis=0);h=np.unwrap(np.arctan2(g[:,1],g[:,0]))
    X,Y,leg=channels(P,line,h);sc=K/leg;pk,_=find_peaks(Y[:,0],distance=int((.4 if run else .55)/DT),prominence=.15)
    Z=np.column_stack([X,Y]);cy=np.array([[np.interp(np.linspace(i,j,240,endpoint=False),q,Z[:,m])for m in range(Z.shape[1])]for i,j in zip(pk[:-1],pk[1:])]).mean(0).T
    T=(pk[-1]-pk[0])/(len(pk)-1)*DT;v=np.linalg.norm(np.diff(line[pk[0]:pk[-1]+1],axis=0),axis=1).sum()/((pk[-1]-pk[0])*DT);S=v*T
    cy=gaussian_filter1d(cy,2.,axis=0,mode='wrap');n=240;y=cy[:,19:];hs=[];D=[]
    ft=[]
    for s in(0,5):
        f,hh,pi,tf,th=y[:,s:s+5].T;vel=lambda x:np.gradient(np.r_[x[-3:],x,x[:3]])[3:-3]*n/S # -1: stands still on the ground
        w=np.abs(vel(f)+1)<.42;pk0=int(np.argmax(f))
        if run:on=(w&(hh<hh.min()+.05))|((np.abs(vel(tf)+1)<.42)&(th<th.min()+.03));on=np.convolve(np.r_[on[-6:],on,on[:6]].astype(float),np.ones(13)/13,'valid')>.5;i=next(i for i in range(pk0,pk0+n)if on[i%n]and on[(i+4)%n]);off=next(m for m in range(4,n)if not on[(i+m)%n])
        else:i=next(i for i in range(pk0,pk0+n)if w[i%n]and w[(i+4)%n]);off=max(range(int(.45*n),int(.75*n)),key=lambda m:-pi[(i+m)%n])-1 # down when the heel has stopped, up again when the foot points down the most
        hs.append(i);D.append(off/n)
    cy=np.roll(cy,-hs[0],axis=0);y=cy[:,19:]
    for i,s in enumerate((0,5)):
        r=np.roll(y,-((hs[i]-hs[0])%n),axis=0)[:,s:s+5];L=round(np.mean(D)*n);st=np.linspace(0,L,13)
        flat=np.median(r[int(L*.3):int(L*.55),2]);p=r[:,2]-flat;sw=np.linspace(L,n,13);Q=lambda c,x:np.interp(x,np.arange(n+1),np.r_[c,c[0]])
        fs=Q(r[:,0],sw);hh=Q(r[:,1],sw);e=(fs-fs[0])/(fs[-1]-fs[0]);lift=(hh-np.linspace(hh[0],hh[-1],13))*sc;mid=Q(r[:,0],[0])[0]
        ft.append((Q(p,st),Q(p,sw),e,lift,mid/S,hh.min()))
    ft=[np.mean([a[i]for a in ft],0)for i in range(5)];X=cy[np.arange(N)*n//N,:19].copy()
    an=np.percentile(y[:,[1,6]],8);hy=(X[:,17]-an)*sc;X[:,16]*=sc;X[:,18]*=sc;X[:,17]=hy-hy.mean();X[:,7]-=X[:,7].mean()
    print(k,'v %.2f stride %.2f D %.2f (%.2f %.2f) other foot %.2f front %.2f hip %.3f'%(v*sc,S*sc,np.mean(D),*D,((hs[1]-hs[0])%n)/n,ft[4]/np.mean(D),hy.mean()+.085),'pit',ft[0][[0,6,12]].round(2),'lift',ft[3].max().round(3),'arms',X[:,8:16].mean(0).round(2),np.ptp(X[:,8:16],0).round(2))
    return dict(v=v*sc,L=S*sc,D=float(np.mean(D)),c=float(ft[4]/np.mean(D)),h=float(hy.mean()+.085),X=X,F=np.stack(ft[:4],-1))
def clip(k,a,b,talk):
    P=load(k)[a:b];o=(P[:,1]+P[:,6])/2;fe=(P[:,3]+P[:,8])/2;f=np.median((P[:,1]-P[:,6])[:,:2],0);h=np.full(len(P),np.arctan2(-f[0],f[1]));c=np.repeat(fe.mean(0)[None],len(P),0);X,_,leg=channels(P,c,h);sc=K/leg
    X=gaussian_filter1d(X,1.2 if talk else 2.5,axis=0);X[:,16:19]=(X[:,16:19]-X[:,16:19].mean(0))*sc;X[:,7]-=np.median(X[:,7])
    t=np.arange(0,(len(P)-1)*DT,1/12);X=np.stack([np.interp(t,np.arange(len(P))*DT,X[:,m])for m in range(19)],-1);print(k,a,b,len(X),'arms',X[:,8:16].mean(0).round(2),'max',X[:,8:16].max(0).round(2),'min',X[:,8:16].min(0).round(2));return X
# with the fists up: the guard, and blows from .27 s before the fist is out to .75 s after. Who was recorded leads with the right; the game shows them mirrored
FIGHT='015_04';GUARD=(5770,5876);BLOWS=(5910,6000,6150,6191)
def fight():
    P=load(FIGHT);h=np.arctan2(*sum((P[t,20]-P[t,[18,25]].mean(0))[:2]/np.linalg.norm((P[t,20]-P[t,[18,25]].mean(0))[:2])for t in BLOWS)[::-1]);out=[]
    for a,b,hz in[(*GUARD,12)]+[(t-24,t+40,30)for t in BLOWS]:
        Q=P[a:b];n=len(Q);fe=((Q[:,3]+Q[:,8])/2).mean(0);X,_,leg=channels(Q,np.repeat(fe[None],n,0),np.full(n,h),0);sc=K/leg;X=gaussian_filter1d(X,2.5 if hz<20 else .7,axis=0);X[:,16:19]*=sc;X[:,17]-=X[:,17].mean()
        if hz>20:
            sh,wr=Q[:,18],Q[:,20];r=((wr-sh)*np.array([np.cos(h),np.sin(h),0])).sum(1);pk=16+int(np.argmax(r[16:34]));X=X[pk-8:pk+23]
        else:X=X[::3]
        out.append(X);print('fists',a,len(X),'hips',X[:,0:3].mean(0).round(2),'chest',X[:,3:6].mean(0).round(2),'lead',Q[:,8]@np.array([np.cos(h),np.sin(h),0])@np.ones(n)/n>Q[:,3]@np.array([np.cos(h),np.sin(h),0])@np.ones(n)/n,'arms',X[:,8:16].min(0).round(2),X[:,8:16].max(0).round(2),'at',X[:,16:19].mean(0).round(2))
    for X in out:X[:,[16,18]]-=out[0][:,[16,18]].mean(0)
    return out
if __name__=='__main__':
    W=[gait(*g,0)for g in WALK];R=[gait(*g,1)for g in RUN];I=[clip(*c,0)for c in IDLE];T=[clip(*c,1)for c in TALK]
    allx=np.concatenate([g['X']for g in W+R]+I+T);sc=np.maximum(np.abs(allx).max(0),1e-3)/127;b=lambda a:base64.b64encode(np.round(a).astype('i1').tobytes()).decode()
    out={'sc':[round(float(s),6)for s in sc],'gaits':[{k:round(g[k],3)for k in'vLDch'}|{'run':int(i>=len(W)),'X':b(g['X']/sc),'F':b(g['F']/np.array([.012,.012,.012,.003]))}for i,g in enumerate(W+R)],'idle':[b(x/sc)for x in I],'talk':[b(x/sc)for x in T]};B=fight();bs=np.maximum(np.abs(np.concatenate(B)).max(0),1e-3)/127;out['fsc']=[round(float(s),6)for s in bs];out['fists']=[b(x/bs)for x in B]
    s='// Made by tools/people/moves.py from the CMU motion capture database (mocap.cs.cmu.edu). Do not edit by hand.\nexport default '+json.dumps(out,separators=(',',':'))+';\n';open(sys.argv[2],'w').write(s);print(len(s))
