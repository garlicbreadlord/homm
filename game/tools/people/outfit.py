# python3 -I tools/people/outfit.py private   The last step, after friends.py and eyes.py. Puts the realistic clothes and hands of
# outfits/ (body_outfit_N as the makers send them) into people.bin, in place of the older ones of the same kind, and their pictures
# in a picture twice as high, where the older clothes had theirs and below. A zone .2 above its number tells the shader that the picture is one of these.
import sys,os,json,struct,numpy as np
from PIL import Image
o=sys.argv[1];here=os.path.join(os.path.dirname(os.path.abspath(__file__)),'outfits');S=32
b=open(f'{o}/people.bin','rb').read();n=struct.unpack('<I',b[:4])[0];h=json.loads(b[4:4+n]);d=b[4+n:]
C=Image.open(f'{o}/people_c.webp').convert('RGB')
if C.size[1]!=2048:sys.exit('the outfits are in already: run private.sh')
TEE,JACKET,SWEATER,SHORTS,SHIRT,BLOUSE,TROUSERS=1,2,4,8,512,1<<20,1<<21
#  outfit, where its picture goes, and its parts: name, zone, what shows it
OUTFITS=[(1,(0,2048),[('shirt',0,SHIRT),('collar',0,SHIRT),('trousers',3,TROUSERS),('shoes',7,TROUSERS|SHORTS),('hands',2,SHIRT|JACKET|SWEATER)]),
 (2,(2048,2048),[('tee',0,TEE),('shorts',3,SHORTS),('arms',2,TEE),('legs',2,SHORTS),('undertee',0,JACKET)]),
 (3,(0,0),[('sweater',0,SWEATER),('jacket',8,JACKET),('jacketcollar',8.08,JACKET)])] # .28: the same cloth in the shade
GONE={('shirt',SHIRT),('trousers',TROUSERS),('shoe',TROUSERS),('shoe',SHORTS|16),('tee',TEE),('tee',TEE|JACKET),('shorts',SHORTS),('arms',TEE|BLOUSE),('shins',SHORTS|16),('hands',0),('blouse',BLOUSE),('waist',BLOUSE),('skirt',16),('jacket',JACKET),('sweater',SWEATER),('under',JACKET)}
def slope(P): # the shoulders of this body are high and square: they fall a little more from the neck, whatever is worn on them
    x=abs(P[:,0]);f=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1));P=P.copy();w=f(1.20,1.40,P[:,1]);P[:,1]-=.026*f(.055,.19,x)*w;P[:,0]*=1-.045*f(.10,.20,x)*w;return P
def ankle(P): # the instep goes down inside the shoe and not over its tongue, where it ended in torn points
    P=P.copy();w=np.clip((.150-P[:,1])/.03,0,1);z=P[:,2];P[:,2]=np.where(z<-.040,z*(1-w)+(-.040+(z+.040)*.12)*w,z);return P
def armpit(P,I): # a bare arm ends 4 cm inside its sleeve and gets thin there: higher up it came out through the back of the sleeve when the hands were behind the back
    P=P.copy();y=P[:,1].copy();I=np.array(I).reshape(-1,3);I=I[(y[I]<1.255).any(1)]
    for s in(-1,1):
        k=P[:,0]*s>0;c=k&(y>1.225)&(y<1.30);m=P[c].mean(0);w=(.35*np.clip((y-1.226)/.035,0,1))[:,None];P[k]=np.where(w[k]>0,P[k]*(1-w[k])+np.stack([np.full(k.sum(),m[0]),y[k],np.full(k.sum(),m[2])],1)*w[k],P[k])
    u,j=np.unique(I,return_inverse=True);return P,u,j.reshape(-1)
def unstep(b,s):a=np.frombuffer(b,np.uint8);k=len(a)//s;return np.stack([np.cumsum(a[i*k:(i+1)*k],dtype=np.uint8) for i in range(s)],1)
step=lambda a:np.concatenate([np.diff(a[:,k].astype(np.int16),prepend=0).astype(np.uint8) for k in range(a.shape[1])]).tobytes()
parts=[];blob=b''
def put(r,x,**k):
    global blob;v=step(r);x=step(np.asarray(x).astype('<u2').view(np.uint8).reshape(-1,2));parts.append(dict(**k,v=len(blob),n=len(r),x=len(blob)+len(v),i=len(x)//2));blob+=v+x
for p in h['parts']:
    if (p['k'],p['b']) in GONE:continue
    r=unstep(d[p['v']:p['v']+p['n']*S],S).copy();x=unstep(d[p['x']:p['x']+p['i']*2],2).copy().view('<u2').ravel()
    if p['z'] not in(6,13):u=r[:,8:10].copy().view('<i2').astype(float);r[:,8:10]=np.round(u/2+16000).astype('<i2').view(np.uint8).reshape(-1,2) # hair has a picture of its own
    if p['z']<9 and p['z']!=6:r[:,:6]=np.round(slope(r[:,:6].copy().view('<i2')/16000)*16000).astype('<i2').view(np.uint8).reshape(-1,6)
    if p['k']=='neck':H=r[:,22:28].copy().view('<i2');r[:,22:28]=(H//5).astype('<i2').view(np.uint8).reshape(-1,6);P=r[:,:6].copy().view('<i2')/16000;t=r[:,29]==2;f=lambda a,b,v:np.clip((v-a)/(b-a),0,1);lo=f(1.492,1.452,P[:,1]);w=r[:,30]*(1-lo+lo*f(1.415,1.475,P[:,1])*f(.092,.066,np.hypot(P[:,0],P[:,2]+.012)));k=t&(P[:,1]<1.492);r[k,30]=np.round(w[k]).astype(np.uint8);P[:,2]-=.008*f(0,.02,P[:,2])*f(1.40,1.44,P[:,1])*f(1.495,1.475,P[:,1]);r[:,:6]=np.round(P*16000).astype('<i2').view(np.uint8).reshape(-1,6) # a stout neck came through the back of the shirt, and so did its foot when the head turned
    put(r,x,**{k:p[k] for k in p if k not in('v','x','n','i')})
q=lambda a,s:np.round(a*s).astype('<i2').view(np.uint8).reshape(len(a),-1)
W={k:Image.new('RGB',(4096,4096)) for k in 'cnm'}
for k in W:W[k].paste((C if k=='c' else Image.open(f'{o}/people_{k}.webp').convert('RGB').resize((4096,2048))),(0,0))
for num,(X,Y),L in OUTFITS:
    for near,f,lv in((1,'near',1),(1,'mid',2),(0,'far',0)): # near ones up to 4.5 m, middle ones to 15 m
        J=json.load(open(f'{here}/{num}/outfit_{num}_{f}.json'))['parts']
        for name,z,bit in L:
            m=J.get(name+{'near':'','mid':'Mid','far':'Far'}[f]) or J[name]
            g=lambda a,c:np.array(m[a],float).reshape(-1,c);P=g('position',3);P=ankle(P) if name=='legs' else P;ix=np.array(m['index']);keep=np.arange(len(P))
            if name=='arms':P,keep,ix=armpit(P,ix)
            N=g('normal',3);N=np.clip(np.round(N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)*127),-127,127).astype(np.int8).view(np.uint8);u=g('uv',2);u=np.stack([(X+u[:,0]*2048)/4096,1-(Y+u[:,1]*2048)/4096],1)
            G=N;D=np.zeros((len(P),6),np.uint8)
            if 'grip' in m:D=q(g('grip',3),50000);G=np.clip(np.round(g('gripNormal',3)*127),-127,127).astype(np.int8).view(np.uint8) # the hand closed round a gun, in the place of a woman's shape
            R=np.concatenate([q(P,16000),q(u,32000),N,G,D,q(g('heavy',3),50000),g('boneA',1).astype(np.uint8),g('boneB',1).astype(np.uint8),np.round(g('weightB',1)*255).astype(np.uint8),np.full((len(P),1),200,np.uint8)],1);put(R[keep],ix,k=name,q=near,z=z+.2,b=bit,**({'l':lv} if lv else {}))
    for k in W:W[k].paste(Image.open(f'{here}/{num}/outfit_{num}_{k}.webp').convert('RGB'),(X,Y))
js=json.dumps(dict(h,parts=parts,fine=SHIRT|TROUSERS|TEE|SHORTS|JACKET|SWEATER),separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(f'{o}/people.bin','wb').write(struct.pack('<I',len(js))+js+blob)
W['m']=W['m'].resize((2048,2048),Image.BOX)
for k,v in(('c',93),('n',90),('m',86)):W[k].save(f'{o}/people_{k}.webp',quality=v,method=4)
print(sum(p['n'] for p in parts if p['q']),'points near by;',{k:os.path.getsize(f'{o}/people_{k}.webp') for k in W})
