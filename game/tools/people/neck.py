# Joins a head to the neck and shoulders of the body (neck/neck_piece.json): both end in the same ring.
import os,json,numpy as np
CUT,CZ,SMO=1.5,.008,lambda t:(lambda x:x*x*(3-2*x))(np.clip(t,0,1)) # height of the ring; the axis of the neck
unit=lambda a:a/np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-9)
def normals(P,T):
    n=np.zeros_like(P);f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    for k in range(3):np.add.at(n,T[:,k],f)
    return n
def piece():
    # The piece with its uppermost rows evened out: at the back they stood out like a collar.
    m=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'neck','neck_piece.json')));g={k:np.array(m[k],float).reshape(-1,c) for k,c in dict(position=3,normal=3,uv=2,stout=3,boneA=1,boneB=1,weightB=1).items()};T=np.array(m['index']).reshape(-1,3)
    P=g['position'];G=P.reshape(16,49,3)
    for i,top in enumerate((.056,.053,.050,.048)):
        z=G[i,:,2];b=np.maximum(z,0);G[i,:,2]=np.where(z>0,b*min(1,top/max(z.max(),1e-6)),z)
    n=normals(P,T);w=P[:,1:2]>1.465;s=np.sign((n*g['normal']).sum(1,keepdims=True));N=n*s;R=N.reshape(16,49,3);e=R[:,0]+R[:,48];R[:,0]=e;R[:,48]=e;g['normal']=np.where(w,unit(N),g['normal']);P-=g['normal']*.0035*np.clip((1.475-P[:,1:2])/.015,0,1);g['index']=T;return g
def ring(g):
    p=g['position'][:49];a=np.arctan2(p[:,0],p[:,2]-CZ);r=np.hypot(p[:,0],p[:,2]-CZ);o=np.argsort(a);a,r,n=a[o],r[o],g['normal'][:49][o]
    a=np.concatenate([a-2*np.pi,a,a+2*np.pi]);r=np.tile(r,3);n=np.tile(n,(3,1));return lambda q:np.interp(q,a,r),lambda q:np.stack([np.interp(q,a,n[:,k]) for k in range(3)],1)
def join(P,A,T,g,high=.06):
    """P points in the body's metres, A everything else per point (normals first), T triangles. Cuts the neck at the ring and leads it there."""
    R,Rn=ring(g);rel=lambda p:np.hypot(p[:,0],p[:,2]-CZ)/R(np.arctan2(p[:,0],p[:,2]-CZ));near=rel(P)<1.45;y=P[:,1]
    P=list(P);A=list(A);out=[];cut={};ok=lambda t:all(near[t] | (y[t]>=CUT))
    def mid(i,j):
        k=(min(i,j),max(i,j))
        if k not in cut:t=(CUT-P[k[0]][1])/(P[k[1]][1]-P[k[0]][1]);cut[k]=len(P);P.append(P[k[0]]*(1-t)+P[k[1]]*t);A.append(A[k[0]]*(1-t)+A[k[1]]*t)
        return cut[k]
    for t in T:
        up=y[t]>=CUT
        if up.all() or not ok(t):out.append(t);continue
        poly=[]
        for a in range(3):
            i,j=t[a],t[(a+1)%3]
            if up[a]:poly.append(i)
            if up[a]!=up[(a+1)%3]:poly.append(mid(i,j))
        for a in range(1,len(poly)-1):out.append([poly[0],poly[a],poly[a+1]])
    P,A,out=np.array(P),np.array(A),np.array(out);u,i=np.unique(out.ravel(),return_inverse=True);P,A,T=P[u],A[u],i.reshape(-1,3)
    q=np.arctan2(P[:,0],P[:,2]-CZ);r=np.hypot(P[:,0],P[:,2]-CZ);k=rel(P);w=SMO(1-(P[:,1]-CUT)/high)*SMO((1.5-k)/.3)*(P[:,1]>CUT-1e-6);w=np.where(abs(P[:,1]-CUT)<1e-6,np.where(k<1.6,1,w),w)
    f=(r+(R(q)-r)*w)/np.maximum(r,1e-6);P[:,0]*=f;P[:,2]=CZ+(P[:,2]-CZ)*f;v=(SMO(1-(P[:,1]-CUT)/(high*.6))*w)[:,None];A[:,:3]=unit(unit(A[:,:3])*(1-v)+Rn(q)*v)
    # a narrow hem that hangs just inside the neck piece, so that no light shows where the two rings differ by a hair
    on=(abs(P[:,1]-CUT)<1e-6)&(k<1.6);E={}
    for t in T:
        for a in range(3):i,j=int(t[a]),int(t[(a+1)%3]);E[(i,j)]=1
    e=np.array([x for x in E if (x[1],x[0]) not in E and on[x[0]] and on[x[1]]]).reshape(-1,2)
    if len(e):
        u,i=np.unique(e.ravel(),return_inverse=True);i=i.reshape(-1,2);H=P[u].copy();d=H[:,[0,2]]-[0,CZ];H[:,[0,2]]-=d/np.maximum(np.linalg.norm(d,axis=1,keepdims=True),1e-6)*.0012;H[:,1]-=.007;b=len(P)+i
        T=np.concatenate([T,np.stack([e[:,1],e[:,0],b[:,0]],1),np.stack([e[:,1],b[:,0],b[:,1]],1)]);P=np.concatenate([P,H]);A=np.concatenate([A,A[u]])
    return P,A,T
