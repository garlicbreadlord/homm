# Turns a body made of blended parts (sdf.cpp) into a skinned, unwrapped, baked model.
import numpy as np,ctypes,json,os,subprocess,sys,math
from PIL import Image
from scipy import ndimage
HERE=os.path.dirname(os.path.abspath(__file__));SO=os.environ.get('SDF_SO','/tmp/cr/sdf.so')
if not os.path.exists(SO) or os.path.getmtime(SO)<os.path.getmtime(HERE+'/sdf.cpp'):
    os.makedirs(os.path.dirname(SO),exist_ok=True);subprocess.check_call(['g++','-O3','-march=native','-ffast-math','-fopenmp','-shared','-fPIC',HERE+'/sdf.cpp','-o',SO])
L=ctypes.CDLL(SO);F=ctypes.c_float
def fp(a):return a.ctypes.data_as(ctypes.POINTER(ctypes.c_float))
def ip(a):return a.ctypes.data_as(ctypes.POINTER(ctypes.c_int))
A=lambda *v:np.array(v,dtype=float)
def rot(e):
    x,y,z=e;cx,sx,cy,sy,cz,sz=math.cos(x),math.sin(x),math.cos(y),math.sin(y),math.cos(z),math.sin(z)
    return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
def quat(e): # order YXZ like rot
    x,y,z=[v/2 for v in e];q=lambda a,s:(a[0]*s,a[1]*s,a[2]*s)
    def m(a,b):return(a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2])
    return m(m((0,math.sin(y),0,math.cos(y)),(math.sin(x),0,0,math.cos(x))),(0,0,math.sin(z),math.cos(z)))
# detail: fibre amp/freq, fold amp/freq, lump amp/freq, pore amp/freq, vein amp/freq, crack amp/freq/width, spare
def D(fibre=(0,1),fold=(0,1),lump=(0,1),pore=(0,1),vein=(0,1),crack=(0,1,1)):return[*fibre,*fold,*lump,*pore,*vein,*crack,0]
class Mat:
    def __init__(s,a,b,rough=.6,detail=None,cav=(.05,.02,.02),glow=0,wet=0,edge=None,metal=0,vein=None):s.a,s.b,s.rough,s.detail,s.cav,s.glow,s.wet,s.edge,s.vein=A(*a),A(*b),rough,detail or D(),A(*cav),glow,wet,edge,vein
class Body:
    def __init__(s,name,h,mats,seed=1):s.name=name;s.h=h;s.mats=mats;s.B=[];s.ix={};s.pos={};s.pr=[];s.ex=[];s.r=np.random.default_rng(seed);s.clips={};s.caps=[];s.meta={};s.ground=[]
    def bone(s,n,par,p):s.ix[n]=len(s.B);s.B.append((n,par));s.pos[n]=A(*p);return s.pos[n]
    def cone(s,b,a,c,ra,rb,k=.02,m=0,n=None,f=1,b1=None,op=0):
        n=A(0,0,1) if n is None else A(*n)/np.linalg.norm(n);s.pr.append([0,*a,ra,*c,rb,*n,f,k,m,s.ix[b],s.ix[b1] if b1 else -1,op,*np.eye(3).ravel()])
    def ell(s,b,c,r,e=(0,0,0),k=.02,m=0,op=0):s.pr.append([1,*c,0,*r,0,0,0,1,1,k,m,s.ix[b],-1,op,*rot(e).ravel()])
    def path(s,b,pts,rad,k=.01,m=0,op=0,f=1,n=None): # b: one bone or one for every point
        for i in range(len(pts)-1):
            q=b if isinstance(b,str) else b[i];q1=None if isinstance(b,str) else b[i+1]
            s.cone(q,pts[i],pts[i+1],rad[i],rad[i+1],k,m,n,f,q1 if q1!=q else None,op)
    # ---- parts with a mesh of their own: teeth, claws, spines, cloth
    def spike(s,b,a,c,r,m=3,bend=(0,0,0),n=6,rings=3,flat=1,side=None):
        a,c,bend=A(*a),A(*c),A(*bend);V=[];T=[];d=c-a;l=np.linalg.norm(d)
        for i in range(rings+1):
            t=i/rings;p=a+d*t+bend*(4*t*(1-t))*l;q=min(1,t+.05);dr=(a+d*q+bend*(4*q*(1-q))*l)-p if t<1 else d+bend*-4*l;dr=dr/np.linalg.norm(dr);u=np.cross(dr,A(0,1,0) if abs(dr[1])<.8 else A(1,0,0)) if side is None else np.cross(dr,A(*side));u/=np.linalg.norm(u);w=np.cross(dr,u)
            if i==rings:V.append(p);break
            for j in range(n):
                x=2*math.pi*j/n;V.append(p+(u*math.cos(x)*flat+w*math.sin(x))*r*(1-t)**.75)
        for i in range(rings-1):
            for j in range(n):A0=i*n+j;B0=i*n+(j+1)%n;T+=[(A0,B0,B0+n),(A0,B0+n,A0+n)]
        o=(rings-1)*n;T+=[(o+j,o+(j+1)%n,rings*n) for j in range(n)]
        V=np.array(V);T=np.array(T);c0=V.mean(0);v=V[T];nn=np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]);ax=a+d*.3
        if ((v.mean(1)-ax)*nn).sum()<0:T=T[:,::-1]
        s.ex.append(dict(V=V,T=T,b=[[(s.ix[b],1)]]*len(V),m=m,t=np.linspace(0,1,len(V)) if 0 else np.array([i/rings for i in range(rings) for _ in range(n)]+[1.]),cloth=0))
    # rows of points (rows x cols x 3) with bone weights per row; drawn from both sides
    def sheet(s,P,bones,m=6,thick=.004):
        P=np.array(P,float);R,C=P.shape[:2];V=P.reshape(-1,3);T=[]
        for i in range(R-1):
            for j in range(C-1):a=i*C+j;T+=[(a,a+1,a+C+1),(a,a+C+1,a+C)]
        s.ex.append(dict(V=V,T=np.array(T),b=[bones[i] for i in range(R) for _ in range(C)],m=m,t=np.repeat(np.linspace(0,1,R),C),cloth=1))
    def cap(s,b,a,c,r,k=1,part=None):s.caps.append(dict(bone=b,a=[*map(float,A(*a)-s.pos[b])],b=[*map(float,A(*c)-s.pos[b])],r=r,k=k,part=part or b))
    # lowest of the points that may touch the ground, for a pose {bone: turn, 'root.p': shift}
    def low(s,q):
        R={};T={}
        for n,p in s.B:
            r=rot(q[n]) if n in q else np.eye(3);d=s.pos[n]-(s.pos[p] if p else 0)+(A(*q[n+'.p']) if n+'.p' in q else 0)
            if p:T[n]=T[p]+R[p]@d;R[n]=R[p]@r
            else:T[n]=d;R[n]=r
        return min((T[b]+R[b]@(A(*p)-s.pos[b]))[1] for b,p in s.ground)
    def clip(s,n,dur,f,loop=1,fr=16,ground=1,**o):
        K=max(5,int(round(dur*fr))+1);T=np.linspace(0,dur,K);Q={};P={}
        for t in T:
            u=t/dur;q=f(u if not(loop and u>=1) else 0.)
            if s.ground and ground:q=dict(q);p=q.get('root.p',(0,0,0));q['root.p']=(p[0],p[1]-s.low(q)*ground,p[2])
            for b,e in q.items():
                if b.endswith('.p'):P.setdefault(b[:-2],[]).append([round(float(v),4) for v in e])
                else:Q.setdefault(b,[]).append([round(float(v),4) for v in quat(e)])
        for b in Q:
            for i in range(1,len(Q[b])):
                if sum(x*y for x,y in zip(Q[b][i],Q[b][i-1]))<0:Q[b][i]=[-v for v in Q[b][i]]
        s.clips[n]=dict(duration=dur,loop=bool(loop),times=[round(float(t),4) for t in T],quaternions=Q,positions=P,**o)
    # ---- make it
    def build(s,out,tris=7000,vox=None,tex=1024,far=500,wd=None,prev=False,dcol=1.):
        import time;t0=time.time();PR=np.array(s.pr,dtype=np.float32);PA=np.array([s.ix[p] if p else -1 for _,p in s.B],dtype=np.int32);DT=np.array([m.detail for m in s.mats],dtype=np.float32);L.setup(fp(PR),len(PR),ip(PA),len(PA),fp(DT),len(DT))
        pts=np.concatenate([PR[:,1:4],np.where(PR[:,:1]>.5,PR[:,1:4],PR[:,5:8])]);r=np.where(PR[:,0]>.5,PR[:,5:8].max(1),np.maximum(PR[:,4],PR[:,8]));r=np.concatenate([r,r])[:,None];lo=(pts-r).min(0)-.06;hi=(pts+r).max(0)+.06
        vox=vox or s.h/300;nv=ctypes.c_int();ni=L.nets(fp(lo.astype(np.float32)),fp(hi.astype(np.float32)),F(vox),1,ctypes.byref(nv));V=np.zeros((nv.value,3),np.float32);I=np.zeros(ni,np.int32);L.take(fp(V),ip(I));I=I.reshape(-1,3)
        # crumbs that float free are dropped
        from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components
        g=coo_matrix((np.ones(len(I)*2),(np.r_[I[:,0],I[:,1]],np.r_[I[:,1],I[:,2]])),shape=(len(V),)*2);_,lab=connected_components(g,directed=False);cnt=np.bincount(lab);ok=cnt[lab[I[:,0]]]>max(60,.002*len(V));I=I[ok]
        import fast_simplification as fs
        ne=sum(len(e['T']) for e in s.ex);want=max(min(1500,tris),tris-ne)
        # places that need more triangles than their size earns (focus: centre, radius, times larger) are blown up while the net is thinned out
        def zoom(v,back=0):
            v=np.array(v,dtype=np.float64)
            for c,R0,k in (reversed(s.focus) if back else s.focus) if hasattr(s,'focus') else ():
                d=v-A(*c);l=np.linalg.norm(d,axis=1)+1e-12;q=np.where(l<R0*k,l/k,l-R0*(k-1)) if back else np.where(l<R0,l*k,l+R0*(k-1));v=A(*c)+d*(q/l)[:,None]
            return v
        def low(n,det):
            v,f=fs.simplify(zoom(V).astype(np.float32),I.astype(np.int32),target_count=n,agg=5 if n>2000 else 7);v=zoom(v,1);v=np.ascontiguousarray(v,np.float32);f=np.asarray(f,np.int32);L.project(fp(v),len(v),F(vox*2),det);u,inv=np.unique(f,return_inverse=True);return v[u].copy(),inv.reshape(-1,3).astype(np.int32)
        v,f=low(want,1);W=wd or s.h*.03
        def mesh(v,f,ex):
            n=np.zeros_like(v);L.normals(fp(v),len(v),F(s.h*.0025),0,fp(n));bi=np.zeros((len(v),4),np.int32);bw=np.zeros((len(v),4),np.float32);L.skin(fp(v),len(v),F(W),ip(bi),fp(bw))
            # faces turned the wrong way after thinning out
            q=v[f];fn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);bad=(fn*n[f].sum(1)).sum(1)<0
            if bad.mean()>.5:f=f[:,::-1]
            VV,NN,BI,BW,FF=[v],[n],[bi],[bw],[f];EX=[np.full(len(f),-1)];TT=[np.zeros(len(v))];o=len(v)
            for k,e in enumerate(ex):
                ev=e['V'].astype(np.float32);et=e['T'];q=ev[et];fn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);en=np.zeros_like(ev)
                for c in range(3):np.add.at(en,et[:,c],fn)
                en/=np.maximum(1e-9,np.linalg.norm(en,axis=1))[:,None];i4=np.zeros((len(ev),4),np.int32);w4=np.zeros((len(ev),4),np.float32)
                for a,bs in enumerate(e['b']):
                    for c,(b,w) in enumerate(bs[:4]):i4[a,c]=s.ix[b] if isinstance(b,str) else b;w4[a,c]=w
                w4/=w4.sum(1)[:,None];VV.append(ev);NN.append(en);BI.append(i4);BW.append(w4);FF.append(et+o);EX.append(np.full(len(et),k));TT.append(e['t']);o+=len(ev)
            return np.concatenate(VV),np.concatenate(NN),np.concatenate(BI),np.concatenate(BW),np.concatenate(FF).astype(np.int32),np.concatenate(EX),np.concatenate(TT)
        V0,N0,BI,BW,FC,EX,TT=mesh(v,f,s.ex);t1=time.time()
        import xatlas
        VA=V0.copy() # parts with a zoom get that much more of the picture
        for k,e in enumerate(s.ex):
            if 'zoom' in e:i=np.unique(FC[EX==k]);c=V0[i].mean(0);VA[i]=c+(V0[i]-c)*e['zoom']
        at=xatlas.Atlas();at.add_mesh(VA,FC.astype(np.uint32),N0);co=xatlas.ChartOptions();co.max_iterations=2;co.normal_seam_weight=1.;po=xatlas.PackOptions();po.resolution=tex;po.padding=3;po.bruteForce=False;po.create_image=False
        # texel size so that all fits on one page
        ar=np.linalg.norm(np.cross(VA[FC[:,1]]-VA[FC[:,0]],VA[FC[:,2]]-VA[FC[:,0]]),axis=1).sum()/2;k=.72
        while 1:
            po.texels_per_unit=tex*math.sqrt(k/ar);at.generate(co,po)
            if at.atlas_count<=1 and max(at.width,at.height)<=tex:break
            k*=.93
        vm,fc,uv=at[0];uv=uv*np.array([at.width,at.height])/tex;fc=fc.astype(np.int64);V1,N1=V0[vm],N0[vm];t2=time.time()
        # ---- bake
        S=tex;TI=np.full((S,S),-1,np.int32);BA=np.zeros((S,S,3),np.float32);U=uv[fc]*S
        for i in range(len(fc)):
            a,b,c=U[i];x0,y0=np.floor(np.minimum(np.minimum(a,b),c)-1).astype(int);x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)+1).astype(int);x0,y0=max(0,x0),max(0,y0);x1,y1=min(S,x1),min(S,y1)
            de=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
            if abs(de)<1e-9 or x1<=x0 or y1<=y0:continue
            X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);w1=((X-a[0])*(c[1]-a[1])-(c[0]-a[0])*(Y-a[1]))/de;w2=((b[0]-a[0])*(Y-a[1])-(X-a[0])*(b[1]-a[1]))/de;w0=1-w1-w2;e=-.001;o=(w0>=e)&(w1>=e)&(w2>=e)
            # a rim of a texel round every triangle, where nothing lies yet
            m2=np.minimum(np.minimum(w0,w1),w2);sz=max(1.,abs(de)**.5);rim=(m2>-1.2/sz)&(TI[y0:y1,x0:x1]<0);z=o|rim
            TI[y0:y1,x0:x1][z]=i;BA[y0:y1,x0:x1][z]=np.stack([w0,w1,w2],-1)[z]
        yx=np.argwhere(TI>=0);ti=TI[yx[:,0],yx[:,1]];w=BA[yx[:,0],yx[:,1]];tri=fc[ti];P=(V1[tri]*w[:,:,None]).sum(1).astype(np.float32);Nn=(N1[tri]*w[:,:,None]).sum(1);Nn/=np.linalg.norm(Nn,axis=1)[:,None]+1e-9;Nn=Nn.astype(np.float32);ex=EX[ti];body=ex<0
        Q=np.ascontiguousarray(P[body]);L.project(fp(Q),len(Q),F(s.h*.012),1);n=np.zeros_like(Q);L.normals(fp(Q),len(Q),F(s.h*.0009),1,fp(n));MT=np.zeros((len(P),8),np.float32);HT=np.zeros(len(P),np.float32);AX=np.zeros_like(P);m=np.zeros((len(Q),8),np.float32);h=np.zeros(len(Q),np.float32);x=np.zeros_like(Q);L.info(fp(Q),len(Q),fp(m),fp(h),fp(x));MT[body]=m;HT[body]=h;AX[body]=x
        PP=P.copy();PP[body]=Q;ND=Nn.copy();ok=(n*Nn[body]).sum(1)>.05;nb=Nn[body];nb[ok]=n[ok];ND[body]=nb;ao=np.zeros(len(P),np.float32);L.ao(fp(np.ascontiguousarray(PP)),fp(np.ascontiguousarray(Nn)),len(P),F(s.h*.045),fp(ao))
        def nz(p,f,o=4):
            r=np.zeros(len(p),np.float32);L.noise(fp(np.ascontiguousarray(p.astype(np.float32))),len(p),F(f),o,fp(r));return r
        if hasattr(s,'air'):ao[ex>=0]=np.maximum(ao[ex>=0],s.air) # hair and straps lie outside the body that shades them
        tt=(TT[vm][tri]*w).sum(1)
        for k,e in enumerate(s.ex):MT[ex==k,e['m']]=1
        # cloth, hair and fins: streaks that run the way the sheet hangs
        stk=np.zeros(len(P),np.float32)
        for k,e in enumerate(s.ex):
            if not e['cloth']:continue
            o_=ex==k
            if not o_.any():continue
            C_=len(e['t'])//len(set(np.round(e['t'],4)));VV=e['V'].reshape(-1,C_,3);d=(VV[-1]-VV[0]).mean(0);d/=np.linalg.norm(d)+1e-9;p_=PP[o_];p_=p_-(p_@d)[:,None]*d*.93;stk[o_]=nz(p_,150/s.h,3)*1.5+nz(p_,45/s.h,2)
        col=np.zeros((len(P),3));ro=np.zeros(len(P));gl=np.zeros(len(P));q1=nz(PP,9/s.h*1.6);q2=nz(PP,60/s.h*1.6);q3=nz(PP,220/s.h);cavn=np.clip(-HT/(s.h*.0022),0,1);top=np.clip(HT/(s.h*.0022),0,1)
        for i,M in enumerate(s.mats):
            wt=MT[:,i]
            if wt.max()<.01:continue
            mx=np.clip(.5+q1*1.5+q2*.55,0,1)[:,None];c=M.a*(1-mx)+M.b*mx;c=c*(1+q3[:,None]*.45)*np.clip(1+stk[:,None]*1.1,.15,2.2);c=c*(1-cavn[:,None]*.75)+M.cav*cavn[:,None]*.75
            if M.edge is not None:c=c+(A(*M.edge)-c)*(top*.6)[:,None]
            if M.vein is not None:
                a=PP*(26/s.h*1.6);vn_=1-np.abs(nz(a+q1[:,None]*.9,1.,1));vv=np.clip((vn_-.93)*16,0,1)*np.clip(.5+q1*2,0,1);c=c+(A(*M.vein)-c)*(vv*.55)[:,None]
            r=M.rough+stk*.3+q2*.22-M.wet*np.clip(.35+q1*1.6,0,1)*.45+cavn*.06;col+=c*wt[:,None];ro+=r*wt;gl+=M.glow*wt
        s.smooth=Nn;s.paint(PP,ND,MT,ao,tt,ex,col,ro,gl,nz) if hasattr(s,'paint') else None
        col*=(.30+.70*ao)[:,None]**.8
        # into the frame three.js builds from the picture's own slope
        e1=V1[fc[:,1]]-V1[fc[:,0]];e2=V1[fc[:,2]]-V1[fc[:,0]];s1=uv[fc[:,1]]-uv[fc[:,0]];s2=uv[fc[:,2]]-uv[fc[:,0]]
        q0,q1_,st0,st1=e1[ti],e2[ti],s1[ti],s2[ti];pp=np.cross(q1_,Nn);qp=np.cross(Nn,q0);T=pp*st0[:,:1]+qp*st1[:,:1];Bt=pp*st0[:,1:]+qp*st1[:,1:];sc=1/np.sqrt(np.maximum(1e-20,np.maximum((T*T).sum(1),(Bt*Bt).sum(1))))[:,None];T*=sc;Bt*=sc
        # solve T a + B b + N c = nd
        MM=np.stack([T,Bt,Nn],-1);dt=np.linalg.det(MM);bad=np.abs(dt)<.05;MM[bad]=np.eye(3);ts=np.linalg.solve(MM,ND[:,:,None])[:,:,0];ts[bad]=[0,0,1];ts[:,2]=np.maximum(ts[:,2],.12);ts/=np.linalg.norm(ts,axis=1)[:,None]
        _,near=ndimage.distance_transform_edt(TI<0,return_indices=True)
        def img(v,fill):
            v=np.asarray(v);im=np.zeros((S,S,v.shape[1]),np.float32);im[yx[:,0],yx[:,1]]=v;return (im if fill is None else im[near[0],near[1]])[::-1]
        srgb=lambda c:np.where(c<.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055);u8=lambda a:(np.clip(a,0,1)*255+.5).astype(np.uint8)
        os.makedirs(out,exist_ok=True);b=os.path.join(out,s.name)
        Image.fromarray(u8(srgb(np.clip(img(col*dcol,0),0,1)))).save(b+'_c.webp',quality=88,method=4);Image.fromarray(u8(img(np.c_[ts[:,:2]*.5+.5,np.clip(ro,.08,1)],0))).save(b+'_n.webp',quality=90,method=4);Image.fromarray(u8(img(s.mask,0) if hasattr(s,'mask') else img(np.c_[gl,gl,gl],None))).resize((S//2,S//2)).save(b+'_m.webp',quality=85,method=4)
        # colour at the corners: shade only (r); the far version carries all of its colour there
        va=np.zeros(len(V1),np.float32);L.ao(fp(np.ascontiguousarray(V1.astype(np.float32))),fp(np.ascontiguousarray(N1.astype(np.float32))),len(V1),F(s.h*.06),fp(va))
        if hasattr(s,'air'):i=np.unique(fc[EX>=0]);va[i]=np.maximum(va[i],s.air)
        head=dict(name=s.name,height=s.h,bones=[dict(name=n,parent=p,offset=[*map(float,np.round(s.pos[n]-(s.pos[p] if p else 0),4))]) for n,p in s.B],clips=s.clips,capsules=s.caps,**s.meta);nt=sum(len(e['T']) for e in s.ex if e.get('tack'))
        if nt:head['tack']=(len(fc)-nt)*3 # the corners from here on are tack: draw fewer to leave it off
        def js(V,N,uv,C,F_,bi,bw,extra):
            # things that hang on a wall: cut off behind it, moved to their origin and scaled (fit: origin, scale, where the wall is)
            if hasattr(s,'fit'):
                c,k,zw=s.fit;F_=np.asarray(F_);F_=F_[~(V[F_][:,:,2]>=zw-1e-6).all(1)];V=V.copy();V[:,2]=np.minimum(V[:,2],zw);u,i=np.unique(F_,return_inverse=True);F_=i.reshape(-1,3);V,N,uv,C,bi,bw=[np.asarray(a)[u] for a in(V,N,uv,C,bi,bw)];V=(V-c)*k
            R=lambda a,d:[round(float(x),d) for x in np.asarray(a).ravel()];return dict(extra,position=R(V,4),normal=R(N,3),uv=R(uv,5),color=R(C,3),index=[int(x) for x in np.asarray(F_).ravel()],skinIndex=[int(x) for x in np.asarray(bi).ravel()],skinWeight=R(bw,3))
        json.dump(js(V1,N1,uv,np.repeat(va[:,None],3,1),fc,BI[vm],BW[vm],head),open(b+'.json','w'))
        # far: thinner again, spikes as single pyramids
        big=sorted([e for e in s.ex if not e.get('near')],key=lambda e:(bool(e.get('tack')),-np.ptp(e['V'],0).max()));fx=[];room=far//3
        for e in big:
            if e['cloth']:
                R0=len(set(np.round(e['t'],4)));C0=len(e['V'])//R0;rs=e.get('rs') or [0,R0//2,R0-1];cs=e.get('cs') or [0,C0-1];n_=len(cs);X=[r*C0+c for r in rs for c in cs];T=[]
                for i in range(len(rs)-1):
                    for c in range(n_-1):a=i*n_+c;T+=[(a,a+1,a+n_+1),(a,a+n_+1,a+n_)]
                q=dict(e,V=e['V'][X],T=np.array(T),b=[e['b'][x] for x in X],t=e['t'][X])
            else:
                k=int(sum(e['t']==0));X=[0,k//3,2*k//3,len(e['V'])-1];q=dict(e,V=e['V'][X],T=np.array([(0,1,3),(1,2,3),(2,0,3)]),b=[e['b'][x] for x in X],t=e['t'][X])
                if np.ptp(e['V'],0).max()<s.h*.03:continue
            if room-len(q['T'])<0:break
            room-=len(q['T']);fx.append(q)
        if hasattr(s,'whole'): # small things: all of it thinned out as one
            u,i=np.unique(np.round(V0,5),axis=0,return_inverse=True);i=np.asarray(i).reshape(-1);q=i[FC];q=q[(q[:,0]!=q[:,1])&(q[:,1]!=q[:,2])&(q[:,0]!=q[:,2])];Vf,Ff=fs.simplify(u.astype(np.float32),q.astype(np.int32),target_count=far,agg=7);w=Vf[Ff];n=np.cross(w[:,1]-w[:,0],w[:,2]-w[:,0]);Nf=np.zeros_like(Vf)
            for c in range(3):np.add.at(Nf,Ff[:,c],n)
            Nf/=np.linalg.norm(Nf,axis=1)[:,None]+1e-12;Bi=np.zeros((len(Vf),4),np.int32);Bw=np.tile(np.float32([1,0,0,0]),(len(Vf),1))
        else:fv,ff=low(far-(far//3-room),0);Vf,Nf,Bi,Bw,Ff,_,_=mesh(fv,ff,fx)
        from scipy.spatial import cKDTree
        _,j=cKDTree(PP[::3]).query(Vf,k=24);e3=ex[::3]
        if any('tack' in e for e in fx): # each piece takes its colour from itself
            n0=len(Vf)-sum(len(q['V']) for q in fx)
            for q in fx:
                n1=n0+len(q['V']);on=np.flatnonzero(e3==next(i for i,e in enumerate(s.ex) if e['T'].shape and len(e['V'])and np.allclose(e['V'][0],q['V'][0])))
                if len(on)>24:j[n0:n1]=on[cKDTree(PP[::3][on]).query(Vf[n0:n1],k=24)[1]]
                n0=n1
        cf=np.clip(col[::3][j].mean(1),0,1);gf=gl[::3][j].mean(1);m_=getattr(s,'mask',None);gf=gf if m_ is None else np.clip(m_[::3,0][j].mean(1)*1.+m_[::3,1:].max(1)[j].mean(1)*.5,0,1);t_=[len(q['T']) for q in fx if q.get('tack')];head_f=dict(tack=(len(Ff)-sum(t_))*3) if t_ else {}
        json.dump(js(Vf,Nf,np.c_[gf,gf*0],cf,Ff,Bi,Bw,dict(name=s.name+'_far',vertexColor=1,**head_f)),open(b+'_far.json','w'))
        print(s.name,'net',len(I),'tris',len(fc),'far',len(Ff),'bones',len(s.B),'parts',len(s.pr),'extra',ne,'fill %.2f'%((TI>=0).mean()),'bytes',sum(os.path.getsize(b+x) for x in('_c.webp','_n.webp','_m.webp'))//1024,'KB  %.1f+%.1f+%.1f s'%(t1-t0,t2-t1,time.time()-t2),flush=True)
