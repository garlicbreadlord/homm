# python3 tools/music/black_sun.py out.wav   The music of the Shadow Realm, made of nothing but arithmetic. Then:
#   ffmpeg -i out.wav -af volume=-3dB,alimiter=limit=0.84:level=0 -ar 48000 -c:a libopus -b:a 96k assets/music/black_sun.ogg && node tools/add_music.mjs
import sys
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile
SR=44100; R=np.random.default_rng(7); OUT=sys.argv[1]
hz=lambda n:440*2**((n-69)/12)
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x,axis=-1)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,axis=-1)
def room(sec,dark=3500,pre=.02):  # a large empty place, different on each side
    n=int(sec*SR*1.3); t=np.arange(n)/SR; ir=R.standard_normal((2,n))*10**(-3*t/sec); ir=hp(lp(ir,dark,1),160); a=int(.03*SR); ir[:,:a]*=np.linspace(0,1,a); ir=np.pad(ir,((0,0),(int(pre*SR),0))); return ir/np.sqrt((ir**2).sum(1,keepdims=True))
class Mix:
    def __init__(s,sec): s.n=int(sec*SR); s.dry=np.zeros((2,s.n)); s.wet=np.zeros((2,s.n))
    def add(s,x,t,g=1.,pan=0.,wet=.5):
        i=int(t*SR); 
        if i<0: x=x[-i:]; i=0
        x=x[:max(0,s.n-i)]; l,r=np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)
        for c,q in((0,l),(1,r)): s.dry[c,i:i+len(x)]+=x*g*q*(1-wet*.5); s.wet[c,i:i+len(x)]+=x*g*q*wet
    def out(s,ir): return s.dry+np.stack([fftconvolve(s.wet[c],ir[c])[:s.n] for c in(0,1)])
def env(n,a,r): 
    e=np.ones(n); a=int(a*SR); r=int(r*SR); e[:a]=np.sin(np.linspace(0,np.pi/2,a))**2; e[-r:]*=np.cos(np.linspace(0,np.pi/2,r))**2; return e
def master(x,name,fin=.5,fout=3.):
    x=hp(x,30); n=x.shape[1]; a,b=int(fin*SR),int(fout*SR); x[:,:a]*=np.linspace(0,1,a); x[:,-b:]*=np.cos(np.linspace(0,np.pi/2,b))**2
    x=x/np.abs(x).max()*.7; wavfile.write(OUT,SR,(x.T*32767).astype(np.int16)); print(name,round(n/SR,1),'s, side/mid',round(float(np.std(x[0]-x[1])/np.std(x[0]+x[1])),2))
def voices(n,sec,v,seed):  # many quiet throats on one note, mouths almost shut
    q=np.random.default_rng(seed); N=int(sec*SR); t=np.arange(N)/SR; o=np.zeros((2,N)); f0=hz(n)
    for k in range(7):
        det=2**(q.normal(0,7)/1200); vib=1+.0035*np.sin(2*np.pi*(4.3+q.random())*t+q.random()*6)*np.clip(t/2,0,1); drift=1+.0018*np.sin(2*np.pi*.17*t+q.random()*6); ph=2*np.pi*np.cumsum(f0*det*vib*drift)/SR+q.random()*6; x=np.zeros(N)
        for h in range(1,16):
            f=f0*h
            if f>4200: break
            a=(1/h)*(np.exp(-((f-380)/190)**2)+.42*np.exp(-((f-800)/230)**2)+.07*np.exp(-((f-2500)/420)**2)+.05); x+=a*np.sin(h*ph+q.random()*6)
        p=(k/6*2-1)*.8; o[0]+=x*np.cos((p+1)*np.pi/4); o[1]+=x*np.sin((p+1)*np.pi/4)
    return o*v*env(N,min(3.,sec*.4),min(3.4,sec*.45))/3
def black_sun(): # a black sun: a slow choir over a very low note, a great drum far away, three notes of the tune left
    m=Mix(41); far=room(7,2300,.04); N=m.n; t=np.arange(N)/SR
    low=sum(a*np.sin(2*np.pi*f*t+p) for f,a,p in((hz(31),.5,0),(hz(31)*1.0035,.5,1),(hz(38),.24,2),(hz(43),.2,.5),(hz(43)*1.004,.2,1.5),(hz(50),.1,2.2))); low*=.5*(1+.22*np.sin(2*np.pi*.11*t)); m.dry+=low*env(N,5,6)*.75
    chords=[(0,[43,50,58,62]),(8,[44,51,60,63]),(16,[43,50,58,65]),(24,[41,48,56,63]),(31,[43,50,55,62])]
    for i,(s,c) in enumerate(chords):
        d=(chords[i+1][0] if i<4 else 40)-s+2.6
        for j,n in enumerate(c): y=voices(n+(12 if j==0 else 0),d,[.7,.8,.95,.9][j]*(.7+.12*min(i,3)),i*10+j)[:,:N-int(s*SR)]; k=int(s*SR); m.dry[:,k:k+y.shape[1]]+=y*.35; m.wet[:,k:k+y.shape[1]]+=y*.6
        T=np.arange(int(3.4*SR))/SR; boom=np.sin(2*np.pi*(44*T+16*(1-np.exp(-T*16))/16))*np.exp(-T*1.7)+.18*lp(R.standard_normal(len(T)),240)*np.exp(-T*14); boom[:260]*=np.linspace(0,1,260); m.add(boom,s+.05,1.25,0,.55)
    for s,L in((10.5,[(0,62),(1.7,67),(3.3,70)]),(26.5,[(0,62),(1.7,67),(3.3,70),(5.6,68)])):  # the first notes of the town, whistled a long way off
        for u,n in L:
            T=np.arange(int(2.7*SR))/SR; f=hz(n+24)*(1+.004*np.sin(2*np.pi*4.7*T)*np.clip(T-.5,0,1)); x=np.sin(2*np.pi*np.cumsum(f)/SR)+.05*np.sin(4*np.pi*np.cumsum(f)/SR); m.add(x*env(len(T),.28,1.5),s+u,.16,.3,.95)
    br=lp(hp(R.standard_normal((2,N)),900),4200)*(.45+.55*np.sin(2*np.pi*.125*t-1.2+np.array([[0],[.5]])))**2*env(N,4,6)*.05; m.dry+=br; m.wet+=br*.5
    master(m.out(far),'2-black-sun',1.,4.)
black_sun()
