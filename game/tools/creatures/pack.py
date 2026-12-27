# python3 tools/creatures/pack.py [made-dir=/tmp/cr/out] [blender zips...]
# Packs every creature into assets/creatures/<kind>.bin (mesh, far mesh, bones, clips) and assets/models/cr_<kind>_{c,n,m}.webp.
# A Blender zip is used in place of the generated body, except for the kinds in OURS, whose generated body looks better.
# OURS= (empty) takes every Blender model there is.
import sys,os,json,glob,shutil,struct
import numpy as np
from PIL import Image
here=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,here);from adapt import adapt
G=os.path.join(here,'..','..','assets');src=sys.argv[1] if len(sys.argv)>1 else '/tmp/cr/out';zips=sys.argv[2:]
OURS=os.environ.get('OURS','walker,hound,lurker,dragger,brute,leviathan,zombie,zombie2,stalker,deer,doe,rabbit,turkey,boar,meat,antler,deer_mount,boar_mount,hide,casserole,horse').split(',')
KINDS='walker hound wraith lurker weaver warden dragger watcher brute leviathan zombie zombie2 sandworm stalker deer doe rabbit turkey boar meat antler deer_mount boar_mount hide casserole horse'.split()
DO=os.environ.get('KINDS',' '.join(KINDS)).replace(',',' ').split() # KINDS=brute,hound packs only those
work='/tmp/cr/work';shutil.rmtree(work,ignore_errors=True);os.makedirs(work);os.makedirs(os.path.join(G,'creatures'),exist_ok=True)
for z in zips:
    k=adapt(z,work)
    if k in OURS or k not in KINDS:[os.remove(f) for f in glob.glob(f'{work}/{k}*')];print('  kept our own',k)
step=lambda a:np.diff(np.concatenate([np.zeros((1,a.shape[1]),np.uint8),a]).astype(np.int16),axis=0).astype(np.uint8).T.tobytes()
def u8(a):return np.clip(np.round(a),0,255).astype(np.uint8)
def by(a,t):a=np.ascontiguousarray(np.asarray(a).astype(t));return a.view(np.uint8).reshape(len(a),-1)
tot=0
for k in DO:
    d=work if os.path.exists(f'{work}/{k}.json') else src;j=json.load(open(f'{d}/{k}.json'));F=json.load(open(f'{d}/{k}_far.json'));blob=[];at=0;own=json.load(open(f'{src}/{k}.json')) if d==work and os.path.exists(f'{src}/{k}.json') else {}
    for x in('floats','double','climbs','water'):
        if x in own:j.setdefault(x,own[x])
    if k=='weaver' and d==work:j.update(speed=1.1,runSpeed=4.8) # as quick as the body it replaced
    if k=='weaver' and d==work:
        for h in j['capsules']:
            if h['bone']=='abdomen':h['part']='abdomen' # its weak spot
    def add(b):
        global at;o=at;blob.append(b);at+=len(b);return o
    H={x:j[x] for x in j if x not in('position','normal','uv','color','index','skinIndex','skinWeight','clips','frame')};mesh={}
    for n,m in(('near',j),('far',F)):
        P=np.reshape(m['position'],(-1,3));V=len(P);s=float(np.abs(P).max());N=np.reshape(m['normal'],(V,3));N=N/np.maximum(1e-6,np.linalg.norm(N,axis=1,keepdims=True));W=np.reshape(m['skinWeight'],(V,4));W=W/np.maximum(1e-6,W.sum(1,keepdims=True));w=u8(W*255);w[np.arange(V),w.argmax(1)]+=(255-w.astype(int).sum(1)).astype(np.uint8)
        C=np.reshape(m['color'],(V,-1));T=np.reshape(m['uv'],(V,2))
        cols=[by(P/s*32767,'<i2'),by(N*127,'i1'),u8(np.reshape(m['skinIndex'],(V,4))),w]
        cols+=[by(np.clip(T,0,1)*65535,'<u2'),u8(C[:,:1]*255)] if n=='near' else [u8(np.sqrt(np.clip(C[:,:3],0,1))*255),u8(np.clip(T[:,:1],0,1)*255)]
        R=np.concatenate(cols,1);I=np.reshape(m['index'],(-1,1));assert I.max()<65536
        mesh[n]={'n':V,'s':round(s,5),'v':add(step(R)),'z':R.shape[1],'i':len(I),'x':add(step(by(I,'<u2')))}
    if 'tack' in F:mesh['far']['tack']=F['tack']
    H['mesh']=mesh;cl=H['clips']={}
    for c,q in j['clips'].items():
        e={x:q[x] for x in q if x not in('times','quaternions','positions')};K=e['k']=len(q['times']);e['duration']=q['duration'];bs=list(q['quaternions']);e['b']=bs
        Q=np.stack([np.reshape(q['quaternions'][b],(K,4)) for b in bs]) if bs else np.zeros((0,K,4))
        for a in Q:
            for i in range(1,K):
                if (a[i]*a[i-1]).sum()<0:a[i]*=-1
        e['q']=add(step(by(Q.reshape(-1,4)*32767,'<i2')));e['p']={b:np.round(np.reshape(v,(K,3)),3).ravel().tolist() for b,v in q.get('positions',{}).items() if np.abs(v).max()>5e-4}
        cl[c]=e
    h=json.dumps(H,separators=(',',':')).encode();h+=b' '*(-len(h)%4);b=struct.pack('<I',len(h))+h+b''.join(blob);open(f'{G}/creatures/{k}.bin','wb').write(b);n=len(b)
    for t in'cnm':
        o=f'{G}/models/cr_{k}_{t}.webp';im=Image.open(f'{d}/{k}_{t}.webp')
        if im.width>1024 and t=='n':im.resize((1024,1024),Image.LANCZOS).save(o,quality=86,method=6)
        elif t=='m' and j.get('coats'):im.convert('RGB').save(o,quality=90,method=6) # three masks: coat, its points, mane
        elif t=='m':im.getchannel('R').convert('RGB').save(o,quality=88,method=6) # the glow colour comes from the material
        else:shutil.copyfile(f'{d}/{k}_{t}.webp',o)
        n+=os.path.getsize(o)
    tot+=n;print(k,'near',mesh['near']['i']//3,'far',mesh['far']['i']//3,round(n/1e6,2),'MB',list(cl))
print('all',round(tot/1e6,2),'MB')
