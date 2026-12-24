# python3 -I adapt.py <zip or folder> <out-dir>     A creature made in Blender (see docs/ENGINE_API.md) in the form gen.py writes.
import sys,os,json,zipfile,io,re
import numpy as np
from PIL import Image
KIND={'hollow_walker':'walker','shade_hound':'hound','veil_wraith':'wraith','mire_lurker':'lurker','antlered_warden':'warden','maw_brute':'brute','lagoon_leviathan':'leviathan'}
def part(b):
    b=b.lower()
    if re.search('head|jaw|skull|eye',b):return'head',2.4
    if 'neck' in b:return'neck',1.6
    if re.search('arm|hand|claw|finger|leg|thigh|shin|foot|paw|toe|tail|tent|lure|fin|cloth|hair|antler|horn',b):return'limb',.6
    return'body',1.
def adapt(src,out):
    z=zipfile.ZipFile(src) if zipfile.is_zipfile(src) else None
    names=z.namelist() if z else os.listdir(src);rd=lambda n:z.read(n) if z else open(os.path.join(src,n),'rb').read()
    f=next(n for n in names if n.endswith('.json') and not n.endswith('_far.json'));j=json.loads(rd(f));src_=os.path.basename(f)[:-5];kind=KIND.get(src_,src_);D=os.path.dirname(f);p=lambda n:os.path.join(D,n) if D else n
    im=lambda n:Image.open(io.BytesIO(rd(p(n))))
    o={'name':kind,'height':j['height'],'bones':[{'name':b['name'],'parent':b['parent'],'offset':b['offset']} for b in j['bones']],'clips':{},'capsules':[],'eye':j['eye'],'speed':j['speed'],'runSpeed':j.get('runSpeed',j.get('swimSpeed',j['speed']*2)),'glow':[round((int(j.get('glow','#000000')[i:i+2],16)/255)**2.2,3) for i in(1,3,5)],'radius':j.get('radius',.5),'src':'blender'}
    for k in('swimSpeed','light'):
        if k in j:o[k]=j[k]
    if 'light' in j:o['lure']=j['light']['bone']
    root=j['bones'][0]['name'];r0=j['bones'][0]['offset']
    for n,c in j['clips'].items():
        K=len(c['times']);q={b:np.reshape(v,(K,4)).tolist() for b,v in c['quaternions'].items()};R=np.reshape(c['rootPosition'],(K,3)).astype(float)
        if np.abs(R[0]-r0).max()<np.abs(R[0]).max():R=R-r0
        e={'duration':c['duration'],'loop':bool(c['loop']),'times':c['times'],'quaternions':q,'positions':{root:np.round(R,4).tolist()}}
        if 'metres' in c:e['stride']=c['metres']
        if 'hitTime' in c:e['hitTime']=c['hitTime']
        o['clips'][n]=e
    for h in j['hit']:
        a,k=part(h['bone']);o['capsules'].append({**h,'part':a,'k':k})
    P=np.reshape(j['body']['position'],(-1,3));lo,hi=P.min(0),P.max(0);o['frame']={'c':((lo+hi)/2).round(3).tolist(),'d':round(float(max(hi-lo))*1.75,2),'hc':[0,j['eye'],round(float(lo[2]*.7),3)],'hd':round(float(j['height'])*.45,2)}
    a=j['body'];V=len(P);col=np.reshape(a['color'],(V,-1));o.update({k:a[k] for k in('position','normal','uv','index','skinIndex','skinWeight')});o['color']=np.repeat(col[:,:1],3,1).round(3).ravel().tolist()
    t=j['texture'];im(t+'_c.webp').convert('RGB').save(f'{out}/{kind}_c.webp',quality=90,method=6);im(t+'_n.webp').convert('RGB').save(f'{out}/{kind}_n.webp',quality=90,method=6);m=im(t+'_m.webp').convert('RGB');m.resize((m.width//2,m.height//2) if m.width>512 else m.size).save(f'{out}/{kind}_m.webp',quality=90)
    json.dump(o,open(f'{out}/{kind}.json','w'))
    # far away the colour sits in the corners of the mesh, so no pictures are needed
    F=json.loads(rd(p(src_+'_far.json')));a=F['body'];V=len(a['position'])//3;uv=np.reshape(a['uv'],(V,2));t=F['texture'];C=np.asarray(im(t+'_c.webp').convert('RGB').reduce(4),float)/255;M=np.asarray(im(t+'_m.webp').convert('RGB').reduce(4),float)/255
    at=lambda A:A[np.clip(((1-uv[:,1])*A.shape[0]).astype(int),0,A.shape[0]-1),np.clip((uv[:,0]*A.shape[1]).astype(int),0,A.shape[1]-1)]
    c=at(C);c=np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)*np.reshape(a['color'],(V,-1))[:,:1];u=np.zeros((V,2));u[:,0]=at(M)[:,0]
    json.dump({**{k:a[k] for k in('position','normal','index','skinIndex','skinWeight')},'uv':u.round(3).ravel().tolist(),'color':c.round(4).ravel().tolist(),'vertexColor':1},open(f'{out}/{kind}_far.json','w'))
    print(kind,'from Blender:',len(o['index'])//3,'tris, far',len(a['index'])//3,'bones',len(o['bones']),'clips',' '.join(o['clips']))
    return kind
if __name__=='__main__':
    os.makedirs(sys.argv[2],exist_ok=True);adapt(sys.argv[1],sys.argv[2])
