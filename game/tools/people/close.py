# python3 -I tools/people/close.py folder private n   After friends.py and eyes.py. Packs the detailed head of person n (from 1)
# for people right before the player: private/close_n.bin with its pictures close_n_{c,n,m,e}.webp (e: the eyes) and close_hair.webp,
# and notes in people.bin that this friend has one (friends[n-1].close). See src/closehead.js for the layout.
import sys,os,json,struct,numpy as np
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import neck
src,out,n=sys.argv[1],sys.argv[2],int(sys.argv[3]);D=json.load(open(f'{src}/person_close_{n}.json'));J=D['parts']
K,O=1.07,np.array([0,1.452,-.010]);Q=80000 # the tallest hair is .37 m above the joint, and has to fit 16 bits
mv=f'{src}/hair_move_{n}.json';mv=json.load(open(mv)) if os.path.exists(mv) else None # the guides that move the hair, see src/hair.js
KIND=[(f'head_{n}',0),(f'eyeR_{n}',1),(f'eyeL_{n}',2),(f'hair_{n}',3),(f'lash_{n}',4),(f'brow_{n}',5),(f'tear_{n}',6),(f'metal_{n}',7)]
step=lambda a:np.concatenate([np.diff(a[:,k].astype(np.int16),prepend=0).astype(np.uint8) for k in range(a.shape[1])]).tobytes()
R=np.array([-1,1,-1]);V=[];I=[];base=0;piv=[] # it looks along +z, the town's people along -z
for name,kind in KIND:
    m=J.get(name)
    if not m:continue
    g=lambda a,c,d=0:np.array(m[a],float).reshape(-1,c) if a in m else np.full((len(m['position'])//3,c),float(d))
    p=(g('position',3)+m.get('pivot',[0,0,0]))*R*K;assert abs(p).max()*Q<32767;nn=g('normal',3)*R;t=g('tangent',3)*R;b=g('blink',3)*R*K;j=g('mouth',3)*R*K
    if 'pivot' in m:piv.append([round(float(v),5) for v in np.array(m['pivot'])*R*K+O])
    uv=g('uv',2);co=g('color',3,1);T=np.array(m['index'])
    if kind==0:p,A,T=neck.join(p+O,np.concatenate([nn,uv,b,j,t,co],1),T.reshape(-1,3),neck.piece(),.085);p=p-O;nn,uv,b,j,t,co=[A[:,a:c] for a,c in((0,3),(3,5),(5,8),(8,11),(11,14),(14,17))]
    B=lambda a,ty:np.ascontiguousarray(a.astype(ty)).view(np.uint8).reshape(len(p),-1);s8=lambda a:B(np.clip(np.round(a/np.maximum(np.linalg.norm(a,axis=1,keepdims=True),1e-9)*127),-127,127),np.int8)
    V.append(np.concatenate([B(np.round(p*Q),'<i2'),B(np.round(np.clip(uv,0,1)*65535),'<u2'),B(np.round(b*Q),'<i2'),B(np.round(j*Q),'<i2'),s8(nn),s8(t),B(np.clip(co*255,0,255),np.uint8),np.full((len(p),1),kind,np.uint8),np.stack([np.array(mv['guideA']),np.array(mv['guideB']),np.round(np.array(mv['mix'])*255),np.round(np.clip(mv['along'],0,5)*50)],1).astype(np.uint8) if mv and kind==3 else np.zeros((len(p),4),np.uint8)],1));I.append(T.ravel()+base);base+=len(p)
V=np.concatenate(V);I=np.concatenate(I).astype('<u2');assert base<65536
# the colour the body's neck has: the head runs over into it
b=open(f'{out}/people.bin','rb').read();k=struct.unpack('<I',b[:4])[0];H=json.loads(b[4:4+k]);lin=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);c=H['friends'][n-1]['skin'];neck=lin(np.array([int(c[i:i+2],16)/255 for i in(1,3,5)]))*[1.056,1.09,1.08]
if mv: # its strands, balls and floors, turned and scaled like the head
    gd=np.array(mv['guides'],float).reshape(-1,3)*R*K+O;fl=np.array(mv['floor'],float).reshape(-1,4)*[-1,1,-1,K];rd=lambda a:[round(float(q),5) for q in np.ravel(a)]
    mv=dict(n=len(mv['stiff']),m=mv['nodes'],rest=rd(gd),stiff=mv['stiff'],floor=rd(fl),skull=[rd([*(np.array(c[:3])*R*K+O),c[3]*K]) for c in mv['skull']])
v=step(V);h=json.dumps(dict(**(dict(move=mv) if mv else {}),hair=D['hair'],brow=D['brow'],neck=[round(float(q),4) for q in neck],n=len(V),i=int(I.size),s=V.shape[1],q=Q,o=O.tolist(),eyes=piv)).encode();h+=b' '*(-len(h)%4)
open(f'{out}/close_{n}.bin','wb').write(struct.pack('<I',len(h))+h+v+step(I.view(np.uint8).reshape(-1,2)))
for a in 'cnm':open(f'{out}/close_{n}_{a}.webp','wb').write(open(f'{src}/person_close_{n}_{a}.webp','rb').read())
open(f'{out}/close_hair.webp','wb').write(open(f'{src}/person_close_hair.webp','rb').read())
Image.open(f"{src}/{D['eye']}").convert('RGB').resize((512,512),Image.LANCZOS).save(f'{out}/close_{n}_e.webp',quality=92)
H['friends'][n-1]['close']=n;js=json.dumps(H,separators=(',',':')).encode();js+=b' '*(-len(js)%4);new=struct.pack('<I',len(js))+js+b[4+k:];open(f'{out}/people.bin','wb').write(new)
print(len(V),I.size//3,piv)
