#!/usr/bin/env python3
# python3 -I tools/make_starter.py <opensfx.cat> <folder>
# Builds engine starts and stops from real recordings in OpenSFX: an aeroplane's piston engine being started, an old bus starting,
# an electric lift motor and a circular saw running up (for the whirr of the starter motor). Writes start_*.wav and stop_*.wav.
import sys,io,os,struct,wave
import numpy as np
from scipy.signal import butter,sosfilt
SR=44100;B=open(sys.argv[1],'rb').read();OUT=sys.argv[2];os.makedirs(OUT,exist_ok=True)
def rec(i):
    o=struct.unpack('<I',B[i*8:i*8+4])[0]&0x7fffffff;r=B.find(b'RIFF',o,o+300);n=struct.unpack('<I',B[r+4:r+8])[0]+8
    w=wave.open(io.BytesIO(B[r:r+n]));return np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float).reshape(-1,w.getnchannels()).mean(1)/32768
PLANE,LIFT,BUS,SAW=(rec(i) for i in(8,11,28,40))
def flt(x,k,f,o=2):return sosfilt(butter(o,f,k,fs=SR,output='sos'),x)
def rms(x):return np.sqrt((x**2).mean())
def warp(x,rate,at=0):   # play x with a speed that changes over time, starting at a given second
    p=at*SR+np.cumsum(rate);p=np.minimum(p,len(x)-1);return np.interp(p,np.arange(len(x)),x)
def curve(T,pts):t=np.arange(int(T*SR))/SR;return np.interp(t,[a for a,_ in pts],[b for _,b in pts])
def crank(T,hz,pitch,rnd):
    # The starter labours against each compression and speeds up between them, which gives the familiar rr-rr-rr
    n=int(T*SR);t=np.arange(n)/SR;f=hz*np.interp(t,[0,.12,T],[.55,1,1.06])*(1+.05*np.interp(t,np.linspace(0,T,9),rnd.standard_normal(9)));ph=np.cumsum(f)/SR;s=.5+.5*np.cos(2*np.pi*ph)
    sp=np.interp(t,[0,.07],[.3,1])*(1-.13*s)
    lift=flt(warp(LIFT,sp*pitch*1.9,.25+rnd.random()*.2),'highpass',260);saw=flt(flt(warp(SAW,sp*pitch*.42,1.2+rnd.random()*.3),'highpass',300),'lowpass',2600)
    x=(lift/rms(lift)+.55*saw/rms(saw))*(.45+.55*(1-s)**1.3);y=np.zeros(n)
    grain=flt(PLANE[int(.09*SR):int(.19*SR)],'lowpass',900);grain=grain/np.abs(grain).max()*np.hanning(2*len(grain))[len(grain):]
    for k in range(int(ph[-1])+1):
        i=int(np.searchsorted(ph,k+.5));m=min(len(grain),n-i)
        if m>0:y[i:i+m]+=grain[:m]*rnd.uniform(.8,1.1)
    x=x*.13+y*.55;k=int(.01*SR);x[:k]*=np.linspace(0,1,k);k=int(.09*SR);x[-k:]*=np.linspace(1,0,k)**.7;return x
def save(name,x):
    x=x/np.abs(x).max()*.9;k=int(.004*SR);x[:k]*=np.linspace(0,1,k);w=wave.open(os.path.join(OUT,name),'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x*32767).astype('<i2').tobytes());w.close()
def join(a,b,at):
    n=int(at*SR);y=np.zeros(max(len(a),n+len(b)));y[:len(a)]+=a;y[n:n+len(b)]+=b;return y
rnd=np.random.default_rng(5)
for i,(T,hz,p,flare,idle) in enumerate([(.62,8.6,1,1.08,.62),(.48,9.4,1.08,1.18,.64),(.78,8.1,.95,1,.6)],1):
    # It catches, flares up and settles at the pulse rate of the idle loop
    L=1.75;run=warp(PLANE,curve(L,[(0,.7),(.32,flare),(.7,flare*.9),(1.25,idle),(L,idle)]),.42)*curve(L,[(0,.4),(.05,1.5),(.25,1.25),(.5,.8),(.9,.8),(1.2,.75),(1.45,.4),(L,0)]);c=crank(T,hz,p,rnd);save(f'start_car{i}.wav',join(c*rms(run)/rms(c)*.8,run,T-.1))
for i,(T,hz,p) in enumerate([(.8,6.4,.72),(.95,5.9,.68)],1):
    L=1.9;run=warp(BUS,curve(L,[(0,.8),(.35,1.12),(.9,1.0),(L,.98)]),.16)*curve(L,[(0,.5),(.07,1.35),(.4,1.1),(.9,.75),(L,0)]);c=crank(T,hz,p,rnd);save(f'start_diesel{i}.wav',join(c*rms(run)/rms(c)*.75,run,T-.1))
for n,src,at,r0 in(('car1',PLANE,1.05,.62),('car2',PLANE,.8,.6),('diesel',BUS,1.2,.95)):
    # Ignition off: it runs down within half a second and shudders once as it stops
    L=.85;x=warp(src,curve(L,[(0,r0),(.18,r0*.85),(.5,r0*.32),(L,r0*.12)]),at)*curve(L,[(0,.8),(.05,1),(.3,.75),(.46,.3),(.54,.42),(.62,.1),(L,0)]);save(f'stop_{n}.wav',x)
