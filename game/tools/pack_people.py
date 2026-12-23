# python3 tools/pack_people.py <folder with person_near.json person_far.json person_*.webp>
# Packs the Blender people: shapes into assets/models/people.bin (read by src/figure.js), pictures into people_c/n/m.webp.
# The two pictures go side by side: left the body, right heads and hands. Colours are kept as "how much lighter or darker than
# usual here" (half grey = as usual), so that any skin, hair or cloth colour can be put on. people_m says what is what:
#   left  half: red shirt, green trousers, blue skin, red+green shoes      right half: red skin, green hair, blue cap      black: as painted
# people_h.webp: strands of hair, grey, with their outline in the alpha channel.
import sys,os,json,struct,shutil,numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
src=sys.argv[1];out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','models');S=1536
D={q:json.load(open(f'{src}/person_{q}.json')) for q in('near','far')};PN=D['near']['parts']
img=lambda n,f=Image.BICUBIC:np.asarray(Image.open(f'{src}/person_{n}.webp').convert('RGB').resize((S,S),f)).astype(float)
lin=lambda c:np.where(c<=10.31475,c/255/12.92,((c/255+.055)/1.055)**2.4)
srgb=lambda l:np.clip(np.where(l<=.0031308,l*12.92,1.055*np.maximum(l,1e-9)**(1/2.4)-.055),0,1)*255
def cover(parts): # the pixels these parts show
    M=np.zeros((S,S),bool)
    for p in parts:
        U=np.array(p['uv']).reshape(-1,2).copy();U[:,1]=1-U[:,1]
        for t in np.array(p['index']).reshape(-1,3):
            a,b,c=U[t]*S;x0,y0=np.floor(np.min([a,b,c],0)).astype(int);x1,y1=np.ceil(np.max([a,b,c],0)).astype(int)
            X,Y=np.meshgrid(np.arange(max(0,x0),min(S,x1+1)),np.arange(max(0,y0),min(S,y1+1)));den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(den)<1e-9:continue
            w0=((b[1]-c[1])*(X+.5-c[0])+(c[0]-b[0])*(Y+.5-c[1]))/den;w1=((c[1]-a[1])*(X+.5-c[0])+(a[0]-c[0])*(Y+.5-c[1]))/den;k=(w0>=-.02)&(w1>=-.02)&(w0+w1<=1.02);M[Y[k],X[k]]=True
    return M
def fill(a,ok):i=distance_transform_edt(~ok,return_distances=False,return_indices=True);return a[i[0],i[1]]
def even(c,W,ok): # W: weight of each class. What is left when the usual colour of each class is taken away
    r=lin(c);ref=np.zeros_like(c);left=np.ones(c.shape[:2])
    for w in W:
        k=(w>.7)&ok
        if k.sum()<9:continue
        m=np.median(r[k],0);print('  usual',np.round(srgb(m)),k.sum());ref+=m*w[...,None];left=left-w
    return r/np.maximum(ref+np.clip(left,0,1)[...,None],.004)*.5
def heads():
    c=img('heads_c');K=img('heads_m')/255;K/=np.maximum(1,K.sum(2,keepdims=True));O=lin(c)*.5;used=np.zeros((S,S),bool)
    for h in(['head_a'],['head_b'],['head_c'],['head_d'],['handR','handL'],['cap']):
        ok=cover([PN[k] for k in h]);print(h);e=even(c,[K[...,i] for i in range(3)],ok);g=K[...,1:2];grey=np.repeat((e@np.array([.3,.6,.1]))[...,None],3,2);O=np.where(ok[...,None],e*(1-g)+grey*g,O);used|=ok
    return O,K*255,used,img('heads_n')
def body():
    c=img('body_c');k=(img('body_m',Image.NEAREST)>127)*1.;used=cover([v for n,v in PN.items() if not n.startswith(('head','hand','hair','cap','beard'))]);foot=cover([v for n,v in PN.items() if n.startswith('foot')]);R,G,B=c[...,0],c[...,1],c[...,2];no=(k.sum(2)<.5)&used&foot
    boot=no&(R-B>18)&(R<125)&(R>38);low=no&~boot&(B>=54)&(c.max(2)<130);O=even(c,[k[...,0],k[...,1],k[...,2],boot*1.,low*1.],used);sh=(boot|low)[...,None];k=np.where(sh,np.array([1.,1,0]),k);O=np.where(k[...,:1]>.5,np.maximum(O,.4),O);return O,k*255,used,img('body_n')
C,K,N=[],[],[]
for O,k,used,n in(body(),heads()):C.append(fill(O,used));K.append(fill(k,used));N.append(fill(n,used))
for n,a,size,q in(('c',srgb(np.concatenate(C,1)),(2*S,S),86),('n',np.concatenate(N,1),(2*S,S),84),('m',np.concatenate(K,1),(S,S//2),84)):
    i=Image.fromarray(np.clip(np.round(a),0,255).astype(np.uint8)).resize(size,Image.LANCZOS);i.save(f'{out}/people_{n}.webp',quality=q,method=6);print(n,os.path.getsize(f'{out}/people_{n}.webp')//1024,'KB')
shutil.copy(f'{src}/person_hair.webp',f'{out}/people_h.webp')
# ---- shapes: 16 bytes a corner (place, picture place, normal, shade), column by column as steps (unstep in src/blob.js)
H={'parts':{},'rig':{k:{'parent':v['parent'],'offset':v['offset']} for k,v in D['near']['rig'].items()}};bl=[];at=0
def put(b,sz):
    global at;a=np.frombuffer(b,np.uint8).reshape(-1,sz);s=np.diff(a.astype(int),axis=0,prepend=np.zeros((1,sz),int))%256;o=s.astype(np.uint8).T.tobytes();bl.append(o);at+=len(o);return at-len(o)
for q in D:
    for n,p in D[q]['parts'].items():
        P=np.array(p['position']).reshape(-1,3);U=np.array(p['uv']).reshape(-1,2);V=np.array(p['normal']).reshape(-1,3);ps=np.abs(P).max();r=np.zeros((len(P),16),np.uint8)
        r[:,:6]=np.round(P/ps*32767).astype('<i2').view(np.uint8).reshape(-1,6);r[:,6:10]=np.round(np.clip(U,0,1)*65535).astype('<u2').view(np.uint8).reshape(-1,4);r[:,13]=np.round(np.clip(np.array(p['color']).reshape(-1,3)[:,0],0,1)*255) if n.startswith(('hair','beard')) else 255;r[:,10:13]=np.round(np.clip(V,-1,1)*127).astype(np.int8).view(np.uint8)
        H['parts'][q+'.'+n]={'n':len(P),'i':len(p['index']),'p':float(ps),'v':put(r.tobytes(),16),'x':put(np.array(p['index'],'<u2').tobytes(),2)}
js=json.dumps(H,separators=(',',':')).encode();open(f'{out}/people.bin','wb').write(struct.pack('<I',len(js))+js+b''.join(bl));print('people.bin',os.path.getsize(f'{out}/people.bin')//1024,'KB')
