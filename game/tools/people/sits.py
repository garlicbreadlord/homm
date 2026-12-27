"""How somebody sits down and gets up, for body.js, out of Quaternius's Universal Animation Library (CC0).
  python3 -I tools/people/sits.py AnimationLibrary_Godot_Standard.glb src/sits.js
The pack: store.godotengine.org/asset/quaternius/universal-animation-library (Standard, free).
A frame (30 a second) has 3 numbers: how far down the hips are (0 stands, 1 sits), how far back they are (the same), and how far the body leans forward beyond what it does before and after (radians)."""
import sys,json,struct,numpy as np
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];g=json.loads(b[20:20+n]);B=b[28+n:];N=g['nodes']
par={c:i for i,x in enumerate(N)for c in x.get('children',[])};ID={x.get('name'):i for i,x in enumerate(N)};FPS=30
def acc(i):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
    return np.frombuffer(B,np.float32,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c).astype(float)
def rot(q):
    x,y,z,w=q/np.linalg.norm(q);return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def joints(name,want):
    a=next(a for a in g['animations']if a['name']==name);t=np.arange(int(max(acc(s['input'])[-1,0]for s in a['samplers'])*FPS+1.01))/FPS;tr={}
    for c in a['channels']:
        s=a['samplers'][c['sampler']];k=acc(s['input'])[:,0];v=acc(s['output']).copy()
        if c['target']['path']=='rotation':
            for i in range(1,len(v)):v[i]*=1 if v[i]@v[i-1]>=0 else -1
        tr[c['target']['node'],c['target']['path']]=np.column_stack([np.interp(t,k,v[:,j])for j in range(v.shape[1])])
    def world(i,f):
        x=N[i];get=lambda p,d:tr[i,p][f]if(i,p)in tr else np.array(x.get(p,d),float)
        m=np.eye(4);m[:3,:3]=rot(get('rotation',[0,0,0,1]))*get('scale',[1,1,1]);m[:3,3]=get('translation',[0,0,0]);return world(par[i],f)@m if i in par else m
    return[np.array([world(ID['DEF-'+w],f)[:3,3]for f in range(len(t))])for w in want]
def clip(name,down):
    hip,neck=joints(name,['hips','neck']);i,j=(0,-1)if down else(-1,0) # i stands, j sits
    y=(hip[:,1]-hip[i,1])/(hip[j,1]-hip[i,1]);z=(hip[:,2]-hip[i,2])/(hip[j,2]-hip[i,2]);d=neck-hip;lean=np.arctan2(d[:,2],d[:,1]);lean-=lean[i]+(lean[j]-lean[i])*np.clip(y,0,1)
    return np.round(np.column_stack([y,z,lean]),3).ravel().tolist()
out={'down':clip('Sitting_Enter',1),'up':clip('Sitting_Exit',0)}
open(sys.argv[2],'w').write("// Made by tools/people/sits.py from Quaternius's Universal Animation Library (CC0). Do not edit by hand.\nexport default "+json.dumps(out,separators=(',',':'))+';\n')
for k,v in out.items():print(k,np.array(v).reshape(-1,3)[::3].tolist())
