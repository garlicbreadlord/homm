# python3 -I tools/people/friends.py folder-with-the-heads out-folder
# Puts another set of heads and hair on the town's bodies. What it writes is meant for game/private, which git ignores: the build
# prefers what lies there. Without it the town keeps its own faces.
import sys,os,json,struct,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import neck
src,out=sys.argv[1:3];md=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','assets','models');os.makedirs(out,exist_ok=True)
nd=os.path.join(os.path.dirname(os.path.abspath(__file__)),'neck');NX,NY,NS=3200,96,512 # the neck and shoulders of everybody near by (neck/), and where its picture goes in the wide one
raw=open(f'{md}/people.bin','rb').read();n=struct.unpack('<I',raw[:4])[0];h=json.loads(raw[4:4+n]);raw=raw[4+n:]
S=32;BITS=[32,64,128,4096,8192,1<<14,1<<15,1<<16,16];Y0,Z0=float(os.environ.get('Y0',1.452)),float(os.environ.get('Z0',-.010));K=1.07 # a little larger, and low enough that the neck is no longer than it should be
def unstep(b,s):a=np.frombuffer(b,np.uint8).reshape(s//2,-1) if 0 else np.frombuffer(b,np.uint8);k=len(a)//s;return np.stack([np.cumsum(a[i*k:(i+1)*k].astype(np.uint8),dtype=np.uint8) for i in range(s)],1)
step=lambda a:np.concatenate([np.diff(a[:,k].astype(np.int16),prepend=0).astype(np.uint8) for k in range(a.shape[1])]).tobytes()
heads=[];blob=b''
def put(rec,idx,**k):
    global blob;v=step(rec);x=step(idx.astype('<u2').view(np.uint8).reshape(-1,2));heads.append(dict(**k,v=len(blob),n=len(rec),x=len(blob)+len(v),i=idx.size));blob+=v+x
for p in h['parts']: # the bodies and clothes, their pictures now in the left half
    r=unstep(raw[p['v']:p['v']+p['n']*S],S);x=unstep(raw[p['x']:p['x']+p['i']*2],2)
    if p['z']==1 and p['q']==1 and p['k']=='head0':P=r[:,:6].copy().view('<i2')/16000;print('old head',P.min(0),P.max(0))
    x=x.copy().view('<u2').ravel();r=r.copy()
    if p['k']=='under': # the shirt under a jacket came through at the back of its collar
        P=r[:,:6].copy().view('<i2').reshape(-1,3).astype(float);P[:,2]-=np.where((P[:,2]>0)&(P[:,1]>1.30*16000),.009*16000,0);r[:,:6]=np.round(P).astype('<i2').view(np.uint8).reshape(-1,6)
    if p['k'] in('head0','head') and p['q']:
        m=neck.piece();g=lambda a,c:m[a];P=g('position',3);q=lambda a,s:np.round(a*s).astype('<i2').view(np.uint8).reshape(len(P),-1);N=np.clip(np.round(g('normal',3)*127),-127,127).astype(np.int8).view(np.uint8);u=g('uv',2);u=np.ascontiguousarray(np.stack([(NX+u[:,0]*NS)/4096,1-(NY+(1-u[:,1])*NS)/2048],1))
        put(np.concatenate([q(P,16000),q(u,32000),N,N,np.zeros((len(P),6),np.uint8),q(g('stout',3),50000),g('boneA',1).astype(np.uint8),g('boneB',1).astype(np.uint8),np.round(g('weightB',1)*255).astype(np.uint8),np.zeros((len(P),1),np.uint8)],1),m['index'],k='neck',q=1,z=2,b=0);continue
    if p['k'] in('head0','head'): # of the town's own heads only the foot of the neck stays: it fills the collar, and its rim goes into the new neck
        P=r[:,:6].copy().view('<i2').reshape(-1,3)/16000;t=x.reshape(-1,3);t=t[(P[t][...,1]<1.53).all(1)&(P[t][...,1].max(1)>(0 if p['q'] else 1.41))];u,i=np.unique(t.ravel(),return_inverse=True);r=r[u];P=P[u];x=i.astype('<u2');a=np.clip((P[:,1]-(1.415 if p['q'] else 1.380))/.055,0,1)[:,None];ax=np.array([0,0,-.012]);P[:,[0,2]]=(P*(1-.42*a)+ax*.42*a)[:,[0,2]]
        r[:,:6]=np.round(P*16000).astype('<i2').view(np.uint8).reshape(-1,6);r[:,16:28]=0;p=dict(p,z=2,b=0,k='neck')
    elif p['z'] in(1,5,6,9,10,11):continue
    elif p['k']=='tee' and not p['q']:p=dict(p,b=3) # far off it is also what shows in an open jacket
    u=r[:,6:8].copy().view('<i2').ravel();r[:,6:8]=np.round(u/2).astype('<i2').view(np.uint8).reshape(-1,2);put(r,x,k=p['k'],q=p['q'],z=p['z'],b=p['b'])
U=lambda a:a/np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-9)
COUNT=0
for near,f in((1,'near'),(0,'far')):
    J=json.load(open(f'{src}/person_{f}.json'));COUNT=len(J['looks']);mid=f'{src}/person_hair_mid.json';mid=json.load(open(mid))['parts'] if near and os.path.exists(mid) else None
    for i in range(COUNT):
        for z,k,lv in((12,f'head_{i+1}',0),(13,f'hair_{i+1}',1 if mid else 0),*([(13,f'hair_{i+1}',2)] if mid else [])): # lv: 1 hair right before the eyes, 2 a few steps away
            m=(mid if lv==2 else J['parts'])[k];g=lambda a,c:np.array(m[a],float).reshape(-1,c);p=g('position',3)*K+[0,Y0,Z0];uv=g('uv',2);
            if z==12:a_=np.clip((1.432-p[:,1])/.045,0,1)*.55*(not near);p[:,0]*=1-a_;p[:,2]=p[:,2]*(1-a_)-.022*a_ # its foot narrows, inside the neck of the body
            c=g('color',len(m['color'])//len(p))
            if z==12:uv=uv*[.5,1]+[.5,0]
            nr=g('normal',3);T=np.array(m['index'])
            if z==12 and near:p,A,T=neck.join(p,np.concatenate([nr,uv,c],1),T.reshape(-1,3),neck.piece());nr,uv,c=A[:,:3],A[:,3:5],A[:,5:]
            N=np.clip(np.round(U(nr)*127),-127,127).astype(np.int8).view(np.uint8);q=lambda a,s:np.round(a*s).astype('<i2').view(np.uint8).reshape(len(p),-1);O=np.zeros((len(p),6),np.uint8)
            put(np.concatenate([q(p,16000),q(uv,32000),N,N,O,O,np.full((len(p),2),2,np.uint8),np.zeros((len(p),1),np.uint8),np.clip(c[:,:1]*200,0,255).astype(np.uint8)],1),T.ravel(),k=k,q=near,z=z,b=BITS[i],l=lv)
J=json.load(open(f'{src}/person_near.json'));lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);srgb=lambda l:np.where(l<=.0031308,l*12.92,1.055*np.maximum(l,1e-9)**(1/2.4)-.055)
C=np.asarray(Image.open(f'{src}/person_heads_c.webp').convert('RGB'));look=[]
for i in range(COUNT): # the colour of the neck and jaw, for hands and arms; the pictures were lit by the sky, so it gets back the red of living skin
    m=J['parts'][f'head_{i+1}'];p=np.array(m['position']).reshape(-1,3);u=np.array(m['uv']).reshape(-1,2)[(p[:,1]<.02)&(p[:,1]>-.07)];px=C[np.clip(((1-u[:,1])*2048).astype(int),0,2047),np.clip((u[:,0]*2048).astype(int),0,2047)]/255.;s=np.median(lin(px),0);L=s@[.2126,.7152,.0722];s=np.array([s[0]*1.16,s[1],min(s[2],s[1]*.79)]);s*=L/(s@[.2126,.7152,.0722]);e=np.clip(srgb(np.clip(s/[.80,.68,.64]*.74,0,1)),0,1)
    look.append(dict(skin='#'+''.join('%02x'%round(v*255) for v in e),hair=J['looks'][i]['hairColour'],top=J['looks'][i]['shirt']))
print(look);js=json.dumps(dict(parts=heads,eye=h['eye'],friends=look),separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(f'{out}/people.bin','wb').write(struct.pack('<I',len(js))+js+blob)
def wide(a,b,name,**k):
    W=Image.new('RGB',(4096,2048));W.paste(a,(0,0));W.paste(b,(2048,0));t=op(f'{nd}/neck_piece_{name}.webp').resize((NS,NS));t=t.point([min(255,int(round(float(srgb(lin(np.array(v/255.))*f))*255))) for f in(1.08,.92,.865) for v in range(256)]) if name=='c' else Image.merge('RGB',(*t.split()[:2],Image.new('L',t.size,0)));W.paste(t.resize((1,1),Image.BOX).resize((NS+48,NS+48)),(NX-24,NY-24));W.paste(t,(NX,NY));W.save(f'{out}/people_{name}.webp',**k);return W
op=lambda x:Image.open(x).convert('RGB')
lut=[int(round(float(srgb(lin(np.array(v/255.))/2))*255)) for v in range(256)] # body pictures hold half brightness, so the heads do too
wide(op(f'{md}/people_c.webp'),op(f'{src}/person_heads_c.webp').point(lut*3),'c',quality=93,method=5);wide(op(f'{md}/people_n.webp'),op(f'{src}/person_heads_n.webp').resize((2048,2048)),'n',quality=90,method=5)
m=Image.new('RGB',(4096,2048));m.paste(op(f'{md}/people_m.webp').resize((2048,2048)),(0,0));m.resize((2048,1024),Image.BOX).save(f'{out}/people_m.webp',quality=85,method=5);open(f'{out}/people_h.webp','wb').write(open(f'{src}/person_hair.webp','rb').read())
print({f:os.path.getsize(f'{out}/{f}') for f in os.listdir(out)})
