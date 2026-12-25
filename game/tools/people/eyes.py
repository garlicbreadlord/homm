# python3 -I tools/people/eyes.py private [picture]   After friends.py. Where the irises of those heads are and what colour they
# have, written into people.bin (friends[i].eyes = [x,y,x,y] in the rest pose, friends[i].eye), so that the shader can draw sharp
# eyes that move, over the painted ones.
import sys,json,struct,numpy as np
from PIL import Image
o=sys.argv[1];S=32;b=open(f'{o}/people.bin','rb').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);d=b[4+n:]
C=np.asarray(Image.open(f'{o}/people_c.webp').convert('RGB'))/255.;R=np.asarray(Image.open(f'{o}/people_n.webp').convert('RGB'))[...,2]/255.;H,W=R.shape
def unstep(b,s):a=np.frombuffer(b,np.uint8);k=len(a)//s;return np.stack([np.cumsum(a[i*k:(i+1)*k],dtype=np.uint8) for i in range(s)],1)
rows=[]
for i,f in enumerate(h['friends']):
    p=next(p for p in h['parts'] if p['k']==f'head_{i+1}' and p['q']);r=unstep(d[p['v']:p['v']+p['n']*S],S);t=unstep(d[p['x']:p['x']+p['i']*2],2).copy().view('<u2').reshape(-1,3)
    P=r[:,:6].copy().view('<i2').reshape(-1,3)/16000;T=r[:,6:10].copy().view('<i2').reshape(-1,2)/32000*[W,-H]+[0,H];eyes=[];col=[]
    for s in(-1,1):
        q=P[t].mean(1);k=t[(q[:,0]*s>.01)&(q[:,0]*s<.055)&(abs(q[:,1]-1.64)<.03)&(q[:,2]<-.05)];X=[];Y=[];L=[];G=[]
        for a in k: # every texel of the triangles round the eye, with its place on the head
            u=T[a];lo=np.floor(u.min(0)).astype(int);hi=np.ceil(u.max(0)).astype(int);x,y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5);M=np.linalg.det(np.c_[u,np.ones(3)])
            if abs(M)<1e-6:continue
            w=np.stack([((u[(j+1)%3,0]-x)*(u[(j+2)%3,1]-y)-(u[(j+2)%3,0]-x)*(u[(j+1)%3,1]-y))/M for j in range(3)],-1);m=(w>-1e-3).all(-1)&(x<W)&(y<H);xi=x[m].astype(int);yi=y[m].astype(int);e=R[yi,xi]<.33;X.append((w[m]@P[a])[e]);G.append(C[yi,xi][e])
        X=np.concatenate(X);G=np.concatenate(G);l=G@[.3,.6,.1];v=np.clip(np.percentile(l,60)-l,0,None)**2;c=np.average(X,axis=0,weights=v)
        for _ in range(12):g=np.exp(-((X[:,:2]-c[:2])**2).sum(1)/(2*.0045**2));c=np.average(X,axis=0,weights=v*g+1e-12)
        D=np.hypot(*(X[:,:2]-c[:2]).T);ring=(D>.0028)&(D<.0050);eyes+=[float(c[0]),float(c[1])];col.append(np.median(G[ring],0));f.setdefault('lid',[]);rows.append((i,s,c.round(4),len(X),np.ptp(X[:,0]).round(4),np.ptp(X[:,1]).round(4),D.min().round(4)))
    f.pop('lid',0);f['eyes']=[round(v,5) for v in eyes];f['eye']='#'+''.join('%02x'%int(np.clip(v,0,1)*255) for v in (lambda c:np.array([1.32,.92,.56])*max(.17,c@[.3,.6,.1]) if c[0]>c[1]*1.1 else c)(np.mean(col,0)*1.15))
for r in rows:print(*r)
print([f['eye'] for f in h['friends']])
js=json.dumps(h,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(f'{o}/people.bin','wb').write(struct.pack('<I',len(js))+js+d)
