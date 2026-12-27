#!/usr/bin/env python3
# python3 -I tools/pack_sounds.py <folder with the sources> [name part ...]
# Cuts, pitches, filters and layers the recordings named in tools/sound_manifest.py, brings every sound to the level of the synthesized one it
# replaces, and writes assets/sounds/sounds.bin (Ogg Opus clips one after the other) and src/recorded.js (where each clip lies).
# With name parts only those sounds are made anew; the other clips are kept. Needs ffmpeg with libopus, numpy, scipy and node.
import sys,os,re,json,glob,subprocess,struct,hashlib,tempfile
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter,sosfilt,resample_poly
from fractions import Fraction
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE);SR=48000
ns={};exec(open(os.path.join(HERE,'sound_manifest.py')).read(),ns);POOL,M=ns['POOL'],ns['M']
SRC=sys.argv[1];only=[a for a in sys.argv[2:]]
OUT=os.path.join(ROOT,'assets','sounds');os.makedirs(OUT,exist_ok=True)
files={}
def pool(p):
    if p not in files:
        fs=[]
        for g in POOL[p]:
            g,bar,at=g.partition('|');f=[q+bar+at for q in sorted(glob.glob(os.path.join(SRC,g),recursive=True))]   # file|12.5: from second 12.5 on
            if not f:raise SystemExit(f'pool {p}: nothing matches {g}')
            fs+=f if '*' in os.path.basename(g) else f[:1]
        files[p]=fs
    return files[p]
raw={};used=set()
def flt(x,kind,f,o=2):return sosfilt(butter(o,min(f,SR*.45),kind,fs=SR,output='sos'),x)
def loud(x):   # the loudest 50 ms, without the deep end that small speakers and ears hardly notice
    y=flt(np.concatenate([x,np.zeros(2400)]),'highpass',150);c=np.cumsum(np.concatenate([[0],y*y]));return float(np.sqrt(max(1e-12,(c[2400:]-c[:-2400]).max()/2400)))
def load(f):
    if f not in raw:
        f_,bar,at=f.partition('|');x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f_,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).astype(np.float64)
        x=flt(x,'highpass',28)
        if bar:x=x[int(float(at)*SR):][:60*SR].copy();x[:96]*=np.linspace(0,1,96)
        else:e=np.convolve(np.abs(x),np.ones(96)/96,'same');on=max(0,int(np.argmax(e>e.max()*.04))-96);x=x[on:]
        raw[f]=x
    used.add(f);return raw[f]
TOK=re.compile(r'([@*><,~|#^!])([\d.]+)|(R)')
def layer(s,i,rnd,vary,loop):
    m=re.match(r'[a-z]+\d*[a-z]*',s);p=m[0]
    while p not in POOL and p:p=p[:-1]
    if not p:raise SystemExit('unknown pool in '+s)
    o=dict((a,float(b)) for a,b,r in TOK.findall(s[len(p):]) if a);rev='R' in s[len(p):]
    fs=pool(p);f=fs[(int(o.get('#',0))+i)%len(fs)];x=load(f)
    if '|' in o:x=x[int(o['|']*SR):]
    if '!' in o:e=np.convolve(x*x,np.ones(240)/240,'same');n=max(0,int(e.argmax()-o['!']*SR));x=x[n:].copy();k=min(len(x),144);x[:k]*=np.linspace(0,1,k)   # from just before its loudest moment
    rate=o.get('@',1)*(1 if loop else 1+vary*(rnd.random()*2-1))
    if '~' in o:x=x[:int((o['~']*rate+.02)*SR)]
    if len(x)>40*SR:x=x[:40*SR]
    if rev:x=x[::-1]
    q=Fraction(rate).limit_denominator(40);x=resample_poly(x,q.denominator,q.numerator)
    if '~' in o:n=min(len(x),int(o['~']*SR));x=x[:n].copy();k=max(48,int(n*.35));x[-k:]*=np.cos(np.linspace(0,np.pi/2,k))**2
    if '>' in o:x=flt(x,'highpass',o['>'])
    if '<' in o:x=flt(x,'lowpass',o['<'])
    x=x/loud(x)*o.get('*',1)
    if '^' in o:k=min(len(x),int(o['^']*SR));x[:k]*=np.linspace(0,1,k)**2
    return int(o.get(',',0)*SR),x
def room(x,wet,rnd):   # a dark, roomy echo
    n=int(2.2*SR);t=np.arange(n)/SR;ir=flt(rnd.standard_normal(n)*np.exp(-t*3.2),'lowpass',2600);ir[:int(.012*SR)]=0;ir/=np.sqrt((ir**2).sum());L=len(x)+n;N=1<<(L-1).bit_length()
    w=np.fft.irfft(np.fft.rfft(x,N)*np.fft.rfft(ir,N),N)[:L];y=np.concatenate([x,np.zeros(n)]);return y+w*wet
def make(name,i):
    k,ls,o=M[name];rnd=np.random.default_rng(int(hashlib.md5(f'{name}{i}'.encode()).hexdigest()[:8],16));loop=o.get('loop');parts=[layer(s,i,rnd,o.get('vary',.05),loop) for s in ls.split(' + ')]
    if loop:
        n=int(loop*SR);fade=int(min(.6,loop*.25)*SR);T=n+fade;y=np.zeros(T)
        for at,x in parts:
            if len(x)>=T-at and at==0:y+=x[:T];continue
            if at:e=min(T,at+len(x));y[at:e]+=x[:e-at];continue      # single events inside a long loop
            h=min(len(x)//4,int(.25*SR));w=np.sqrt(np.linspace(0,1,h));p=-h      # repeat with overlaps until it is long enough
            while p<T:
                a=x.copy();a[:h]*=w;a[-h:]*=w[::-1];s=max(0,-p);e=min(len(a),T-p);y[p+s:p+e]+=a[s:e];p+=len(a)-h
        if o.get('wet'):y=room(y,o['wet'],rnd)[:T]
        w=np.linspace(0,np.pi/2,fade);z=y[:n].copy();z[:fade]=z[:fade]*np.sin(w)+y[n:n+fade]*np.cos(w);return z
    L=max(at+len(x) for at,x in parts);y=np.zeros(L)
    for at,x in parts:y[at:at+len(x)]+=x
    if o.get('wet'):y=room(y,o['wet'],rnd)
    e=np.convolve(np.abs(y),np.ones(480)/480,'same');end=np.where(e>e.max()*(.012 if o.get('wet') else .0055))[0][-1]+240;y=y[:min(len(y),end,int((4.2 if name.startswith('mon_') else 6)*SR))].copy();k=min(len(y)//3,int((.5 if o.get('wet') else .03)*SR));y[-k:]*=np.linspace(1,0,k);y[:24]*=np.linspace(0,1,24);return y
def limit(x,top=.9):   # peaks above the ceiling are pressed, not cut
    a=np.abs(x);
    if a.max()<=top:return x
    n=240;g=np.minimum(1,top/np.maximum(a,1e-9));from scipy.ndimage import minimum_filter1d,uniform_filter1d
    return np.clip(x*uniform_filter1d(minimum_filter1d(g,2*n+1),n),-top,top)
def main():
    # level of the synthesized sounds, measured the same way
    js="import('"+os.path.join(ROOT,'src','audio.js')+"').then(({Sfx})=>{const s=Sfx.synth(),fs=require('fs'),o=[];for(const m of s.meta)if(NAMES.has(m.name.replace(/$/,'')))for(let i=0;i<Math.min(2,m.n);i++){const d=s.render(m.name,i,48000);fs.appendFileSync(OUT,Buffer.from(d.buffer,d.byteOffset,d.byteLength));o.push([m.name,m.sr,d.length]);}console.log(JSON.stringify(o));})"
    tmp=tempfile.mktemp();base=lambda k:k if not k.endswith('_f') else k[:-2]
    r=subprocess.run(['node','-e',js.replace('NAMES','new Set('+json.dumps([base(k) for k in M])+')').replace('OUT',json.dumps(tmp))],capture_output=True,text=True)
    if r.returncode:raise SystemExit(r.stderr)
    old={};d=np.fromfile(tmp,np.float32);os.remove(tmp);at=0
    for nme,sr,ln in json.loads(r.stdout):x=resample_poly(d[at:at+ln].astype(float),SR,sr);at+=ln;old.setdefault(nme,[]).append((loud(x),float(np.sqrt(np.mean(flt(x,'highpass',150)**2)))))
    index,blob={},{}
    ix=os.path.join(ROOT,'src','recorded.js');bf=os.path.join(OUT,'sounds.bin')
    if only and os.path.exists(bf):
        t=open(ix).read();index=json.loads(re.search(r'REC=(\{.*?\});',t)[1]);B=open(bf,'rb').read();blob={k:[B[a:a+n] for a,n in zip(v[::2],v[1::2])] for k,v in index.items() if k in M}
    todo=[k for k in M if not only or any(s in k for s in only) or k not in blob];clips={}
    for k in todo:
        c=[]
        for i in range(M[k][0]):
            x=make(k,i);o=M[k][2];O=old.get(base(k));lp=o.get('loop')
            if o.get('lvl'):t=o['lvl']
            elif O:t=np.mean([a[1 if lp else 0] for a in O])
            else:raise SystemExit(k+': no level')
            now=float(np.sqrt(np.mean(flt(x,'highpass',150)**2))) if lp else loud(x);x=x*(t/now*10**(o.get('up',0)/20));pk=np.abs(x).max()
            if pk>3.4:x*=3.4/pk
            c.append(limit(x))
        clips[k]=c
    def enc(j):
        k,i,x=j;return k,i,subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libopus','-b:a',M[k][2]['kb'] if 'kb' in M[k][2] else '28k' if re.match('mon_|tail_|realm|under|explosion_far',k) else '38k','-vbr','on','-frame_duration','20','-map_metadata','-1','-fflags','+bitexact','-flags:a','+bitexact','-f','ogg','-'],input=x.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
    with ThreadPoolExecutor(4) as ex:
        for k,i,b in ex.map(enc,[(k,i,x) for k in clips for i,x in enumerate(clips[k])]):blob.setdefault(k,[None]*len(clips[k])) if i or k not in blob or k not in todo else blob.__setitem__(k,[None]*len(clips[k]));blob[k][i]=b
    out=bytearray();REC={}
    for k in M:
        REC[k]=[]
        for b in blob[k]:REC[k]+=[len(out),len(b)];out+=b
    open(bf,'wb').write(out)
    new={k:[o['g'],o['ref'],1 if o.get('loop') else 0] for k,(n,l,o) in M.items() if 'g' in o}
    open(ix,'w').write('// Written by tools/pack_sounds.py. REC: sound -> start and length of each recorded clip in sounds.png. NEW: sounds without a synthesized\n// counterpart -> [gain, reference distance, loop].\nexport const REC='+json.dumps(REC,separators=(',',':'))+';\nexport const NEW='+json.dumps(new,separators=(',',':'))+';\n')
    if not only:
        cr=['# Sound credits','','The sudden sounds of the town are made from real recordings out of the open game and sound collections below. They were cut, pitched, filtered','and layered by `tools/pack_sounds.py`; `tools/sound_manifest.py` names the files behind each sound. The finished clips are shared under CC BY-SA 3.0.','']
        for t,who,lic,url,keys in ns['CREDITS']:
            fs=sorted({os.path.basename(f.partition('|')[0]) for f in used if any(os.path.relpath(f,SRC).startswith(q) for q in keys)})
            if fs:cr+=[f'## {t}',f'{who}. {lic}. {url}','','Files: '+', '.join(fs),'']
        open(os.path.join(ROOT,'docs','CREDITS.md'),'w').write('\n'.join(cr)+'\n')
        open(os.path.join(OUT,'credits.txt'),'w').write('Sounds made from recordings by:\n'+'\n'.join(f'- {t}, {w}: {l}, {u}' for t,w,l,u,q in ns['CREDITS'])+'\nChanged: cut, pitched, filtered and layered. The finished clips are shared under CC BY-SA 3.0.\nLicences: https://creativecommons.org/licenses/by-sa/3.0/ https://creativecommons.org/licenses/by/3.0/ https://creativecommons.org/licenses/by/4.0/ https://creativecommons.org/publicdomain/zero/1.0/\n')
    print(len(REC),'sounds,',sum(len(v)//2 for v in REC.values()),'clips,',round(len(out)/1e6,2),'MB')
main()
subprocess.run(['node',os.path.join(HERE,'add_music.mjs')],check=True)
