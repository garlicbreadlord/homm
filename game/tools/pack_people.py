# python3 tools/pack_people.py <folder with person_near.json person_far.json person_*.webp>
# Packs the Blender people: shapes into assets/models/people.bin (read by src/figure.js), pictures into people_c/n/m.webp.
# The two pictures go side by side: left the body, right heads and hands. Colours are kept as "how much lighter or darker than
# usual here" (half grey = as usual), so that any skin, hair or cloth colour can be put on. people_m says what is what:
#   left  half: red shirt, green trousers, blue skin, red+green shoes      right half: red skin, green hair, blue cap      black: as painted
import sys,os,json,struct,numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt,gaussian_filter
src=sys.argv[1];out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','models');S=1024
D={q:json.load(open(f'{src}/person_{q}.json')) for q in('near','far')}
img=lambda n:np.asarray(Image.open(f'{src}/person_{n}.webp').convert('RGB')).astype(float)
lin=lambda c:np.where(c<=10.31475,c/255/12.92,((c/255+.055)/1.055)**2.4)
srgb=lambda l:np.clip(np.where(l<=.0031308,l*12.92,1.055*np.maximum(l,1e-9)**(1/2.4)-.055),0,1)*255
def places(parts): # which point of the figure each pixel shows
    M=np.full((S,S,3),np.nan)
    for p in parts:
        P=np.array(p['position']).reshape(-1,3);U=np.array(p['uv']).reshape(-1,2).copy();U[:,1]=1-U[:,1]
        for t in np.array(p['index']).reshape(-1,3):
            a,b,c=U[t]*S;x0,y0=np.floor(np.min([a,b,c],0)).astype(int);x1,y1=np.ceil(np.max([a,b,c],0)).astype(int)
            X,Y=np.meshgrid(np.arange(max(0,x0),min(S,x1+1)),np.arange(max(0,y0),min(S,y1+1)));den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
            if abs(den)<1e-9:continue
            w0=((b[1]-c[1])*(X+.5-c[0])+(c[0]-b[0])*(Y+.5-c[1]))/den;w1=((c[1]-a[1])*(X+.5-c[0])+(a[0]-c[0])*(Y+.5-c[1]))/den;k=(w0>=-.02)&(w1>=-.02)&(w0+w1<=1.02)
            if k.any():M[Y[k],X[k]]=w0[k][:,None]*P[t[0]]+w1[k][:,None]*P[t[1]]+(1-w0-w1)[k][:,None]*P[t[2]]
    return M
def fill(a,ok):i=distance_transform_edt(~ok,return_distances=False,return_indices=True);return a[i[0],i[1]]
def tone(c,m,o,mk,ch): # lay a class into o as its difference from the usual
    k=m>.6;ref=np.median(lin(c[k]),0) if k.any() else np.ones(3);print('usual',np.round(srgb(ref)),k.sum());r=lin(c)/np.maximum(ref,.004)*.5;o[:]=o*(1-m[...,None])+r*m[...,None];mk[:]=mk*(1-m[...,None])+np.array(ch)*m[...,None]
def heads():
    c=img('heads_c');used=c.sum(2)>14;O=lin(c)*.5;K=np.zeros_like(c);P=D['near']['parts'];cov=np.zeros((S,S),bool)
    for h in('head_a','head_b','head_c','hand'):
        M=places([P[h]] if h!='hand' else [P['handR'],P['handL']]);ok=~np.isnan(M[...,0]);cov|=ok;R,G,B=c[...,0],c[...,1],c[...,2]
        cap=ok&(B>R+4)&(B-R<70)&(R<110) if h=='head_c' else ok&False;rest=ok&~cap
        face=rest&(M[...,1]>.05)&(M[...,1]<.17)&(M[...,2]<-.04);skin=np.median(c[face],0) if h!='hand' else np.median(c[ok],0);hair={'head_c':(152,146,138),'head_a':(88,62,42),'head_b':(66,40,27),'hand':(0,0,0)}[h];d=np.array(hair)-skin
        m=np.clip(((c-skin)@d/(d@d)-.25)/.5,0,1)
        if h=='head_c':m=np.clip((np.where((M[...,1]<.13)&(M[...,2]<0),58,38)-(R-B))/14,0,1)
        if h=='hand':m=m*0
        m=m if h=='head_c' else np.where(M[...,1]<.165,np.where(M[...,2]<-.055,0,m),m);m=np.where((M[...,2]<-.06)&(M[...,1]<.187)&((h!='head_c')|(M[...,1]>.13)),0,m);m=np.nan_to_num(m)
        if h!='hand':hm=np.median(lin(c[rest&(m>.8)]),0);sm=np.median(lin(c[rest&(m<.2)]),0);both=lin(c)/(sm*(1-m[...,None])+hm*m[...,None])*.5
        tone(c,rest*(1-m),O,K,(1,0,0));
        if h!='hand':tone(c,rest*m,O,K,(0,1,0));grey=np.repeat((both@np.array([.3,.6,.1]))[...,None],3,2);mm=m[...,None];O=np.where(rest[...,None],both*(1-mm)+grey*mm,O)
        if h=='head_c':tone(c,cap*1.,O,K,(0,0,1))
    return O,K,used&cov,img('heads_n')
def body():
    c=img('body_c');used=(c.sum(2)>14)&~np.isnan(places([v for k,v in D['near']['parts'].items() if k[:4] not in('head','hand')])[...,0]);O=lin(c)*.5;K=np.zeros_like(c);k=np.asarray(Image.open(f'{src}/person_body_m.webp').convert('RGB').resize((S,S),Image.NEAREST)).astype(float)/255
    R,G,B=c[...,0],c[...,1],c[...,2];sh=(k[...,0]>.5)*1.;tr=(k[...,1]>.5)*1.;no=(1-sh)*(1-tr)*used;skin=no*((R-B>60)&(R>165));shoe=no*(R-B>18)*(1-skin)*(R<150)
    tone(c,sh,O,K,(1,0,0));tone(c,tr,O,K,(0,1,0));tone(c,skin,O,K,(0,0,1));tone(c,shoe,O,K,(1,1,0));O=np.where((sh>.5)[...,None],np.maximum(O,.465),O);return O,K,used,img('body_n') # no dark patch behind the pocket
C,K,N=[],[],[]
for O,k,used,n in(body(),heads()):C.append(fill(O,used));K.append(fill(k,used));N.append(fill(n,used))
for n,a,size,q in(('c',srgb(np.concatenate(C,1)),(2048,1024),90),('n',np.concatenate(N,1),(2048,1024),88),('m',np.concatenate(K,1)*255,(2048,1024),80)):
    i=Image.fromarray(np.clip(np.round(a),0,255).astype(np.uint8)).resize(size,Image.LANCZOS);i.save(f'{out}/people_{n}.webp',quality=q,method=6);print(n,os.path.getsize(f'{out}/people_{n}.webp')//1024,'KB')
# ---- shapes: 16 bytes a corner (place, picture place, normal), column by column as steps (unstep in src/blob.js)
H={'parts':{},'rig':{k:{'parent':v['parent'],'offset':v['offset']} for k,v in D['near']['rig'].items()}};bl=[];at=0
def put(b,sz):
    global at;a=np.frombuffer(b,np.uint8).reshape(-1,sz);s=np.diff(a.astype(int),axis=0,prepend=np.zeros((1,sz),int))%256;o=s.astype(np.uint8).T.tobytes();bl.append(o);at+=len(o);return at-len(o)
for q in D:
    for n,p in D[q]['parts'].items():
        P=np.array(p['position']).reshape(-1,3);U=np.array(p['uv']).reshape(-1,2);V=np.array(p['normal']).reshape(-1,3);ps=np.abs(P).max();r=np.zeros((len(P),16),np.uint8)
        r[:,:6]=np.round(P/ps*32767).astype('<i2').view(np.uint8).reshape(-1,6);r[:,6:10]=np.round(np.clip(U,0,1)*65535).astype('<u2').view(np.uint8).reshape(-1,4);r[:,10:13]=np.round(np.clip(V,-1,1)*127).astype(np.int8).view(np.uint8)
        H['parts'][q+'.'+n]={'n':len(P),'i':len(p['index']),'p':float(ps),'v':put(r.tobytes(),16),'x':put(np.array(p['index'],'<u2').tobytes(),2)}
js=json.dumps(H,separators=(',',':')).encode();open(f'{out}/people.bin','wb').write(struct.pack('<I',len(js))+js+b''.join(bl));print('people.bin',os.path.getsize(f'{out}/people.bin')//1024,'KB')
