#!/usr/bin/env python3
# python3 -I tools/sound_tone.py [name part] [all]   How pitched is each sudden sound, synthesized before and recorded now? Nobody can listen here, so:
# tone = share of the sound (above 120 Hz) in its six strongest narrow lines, ring = seconds until 20 dB below its loudest moment, cen = centre
# of the spectrum. A marimba has a high tone and a long ring. Lists the sounds that still have both, and the averages.
import sys,os,re,json,subprocess,tempfile
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter,sosfilt
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');SR=48000;part=[a for a in sys.argv[1:] if a!='all'];HP=butter(2,120,'highpass',fs=SR,output='sos')
def m(x):
    x=sosfilt(HP,x);e=np.convolve(x*x,np.ones(480)/480,'same');pk=int(e.argmax());ring=np.where(e[pk:]>e.max()*.01)[0][-1]/SR;s=max(0,pk-480);w=x[s:s+SR//2];w=w*np.hanning(2*len(w))[len(w):]
    X=np.abs(np.fft.rfft(w,SR))**2;t=X.sum()+1e-12;c=(X*np.arange(len(X))).sum()/t;s=0
    for _ in range(6):i=int(X.argmax());s+=X[max(0,i-10):i+11].sum();X[max(0,i-10):i+11]=0
    return s/t,ring,c
REC=json.loads(re.search(r'REC=(\{.*?\});',open(os.path.join(R,'src/recorded.js')).read())[1]);B=open(os.path.join(R,'assets/sounds/sounds.bin'),'rb').read();tmp=tempfile.mktemp()
js="import('"+os.path.abspath(os.path.join(R,'src/audio.js'))+"').then(({Sfx})=>{const s=Sfx.synth(),fs=require('fs'),o=[];for(const m of s.meta){if(m.loop||/^(amb_|bird|eng_)/.test(m.name))continue;for(let i=0;i<Math.min(2,m.n);i++){const d=s.render(m.name,i,48000),n=Math.min(d.length,m.sr*2);fs.appendFileSync("+json.dumps(tmp)+",Buffer.from(d.buffer,d.byteOffset,n*4));o.push([m.name,m.sr,n])}}console.log(JSON.stringify(o))})"
L=json.loads(subprocess.run(['node','-e',js],capture_output=True,text=True,check=True).stdout);d=np.fromfile(tmp,np.float32);os.remove(tmp);old={};at=0
for k,sr,n in L:x=d[at:at+n].astype(float);at+=n;old.setdefault(k,[]).append(m(np.interp(np.arange(int(n*SR/sr))*sr/SR,np.arange(n),x)))
def dec(k):
    v=REC[k];r=[]
    for a,n in list(zip(v[::2],v[1::2]))[:4]:x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','-','-ar',str(SR),'-ac','1','-f','f32le','-'],input=B[a:a+n],capture_output=True,check=True).stdout,np.float32).astype(float);r.append(m(x))
    return k,r
with ThreadPoolExecutor(4) as t:new=dict(t.map(dec,[k for k in REC if not k.startswith('scrape') and k not in('fire','gas_hiss','gas_jet','flame_jet','underwater','rift_loop','realm_amb')]))
f=lambda v:np.mean(v,0) if v else None;w=lambda v:'   -             ' if v is None else '%.2f %4.2fs %5d'%tuple(v)
rows=[(k,f(old.get(k)),f(new.get(k))) for k in sorted({*old,*new})]
bad=lambda v:v is not None and v[0]>.55 and v[1]>.09
for k,o,n in rows:
    if (part and any(p in k for p in part)) or 'all' in sys.argv:print(k.ljust(22),'old',w(o),' new',w(n))
q=[(o,n) for _,o,n in rows if o is not None and n is not None];print('replaced',len(q),'| tone %.2f -> %.2f | ring %.2f -> %.2f s | pitched and ringing'%(np.mean([o[0] for o,n in q]),np.mean([n[0] for o,n in q]),np.mean([o[1] for o,n in q]),np.mean([n[1] for o,n in q])),sum(bad(o) for o,n in q),'->',sum(bad(n) for o,n in q))
print('recorded, still pitched:',', '.join('%s %.2f/%.2f'%(k,n[0],n[1]) for k,o,n in rows if bad(n)));print('still synthesized and pitched:',', '.join(k for k,o,n in rows if n is None and bad(o)));print('still synthesized:',', '.join(k for k,o,n in rows if n is None))
