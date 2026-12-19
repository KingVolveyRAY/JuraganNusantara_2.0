"""Instrumen stereo untuk kedua lagu. Pusat nada D, lima nada per oktaf."""
import re
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
from tempfile import NamedTemporaryFile

SR = 32000
rng = np.random.default_rng(48)
sin = np.sin
tau = 2*np.pi
def prepare(tempo,bars):
    global beat,size,mix
    beat=60/tempo
    size=round(bars*4*beat*SR)
    mix=np.zeros((size+6*SR,2),np.float32)

def axis(d):
    return np.arange(round(d*SR))/SR
def freq(k):
    octaves,index=divmod(k,5)
    return [146.83,164.81,185.00,220.0,246.94][index]*2.0**octaves
def add(pos,x,vol,pan=0,delay=0):
    i=round((pos*beat+delay)*SR)
    if i<0:i+=size
    pan=(pan+1)*np.pi/4
    mix[i:i+len(x)] += x[:,None]*np.array([np.cos(pan),np.sin(pan)])*vol
def noise(t,f,kind='lowpass'):
    return sosfilt(butter(2,f,fs=SR,btype=kind,output='sos'),rng.normal(size=len(t)))
def bronze(k,length=1.2,kind='saron',fine=1):
    t=axis(length)
    root=freq(k)*fine
    modes={'saron':[(1,1,4.4),(2.73,.34,12),(4.12,.19,19),(5.86,.14,35),(8.06,.08,46)],
       'bonang':[(1,1,2.9),(1.006,.17,4.6),(1.62,.14,6),(2.86,.26,9),(3.91,.16,14),(5.24,.09,27)],
       'gong':[(.5,.22,1.5),(1,1,.9),(1.025,.46,1.1),(1.52,.36,1.34),(1.93,.22,1.6),(2.72,.2,1.88),(4.6,.14,2.4),(6.73,.08,3.5)]}
    v=sum(amp*sin(tau*root*ratio*t)*np.exp(-d*t) for ratio,amp,d in modes[kind])
    if kind=='gong': return v*(1-np.exp(-t*18))*np.minimum(1,(length-t)*3)
    return (v+.35*noise(t,4400)*np.exp(-140*t))*(1-np.exp(-900*t))*np.minimum(1,(length-t)*42)
def pluck(k):
    t=axis(1.25)
    f=freq(k)
    y=sum(sin(tau*f*n*t*(1+.000028*n*n))*np.sin(n*.62)*np.exp(-(3.6+n*1.75)*t)/n**.82 for n in range(1,11))
    return (y+noise(t,3600)*np.exp(-97*t)*.24)*(1-np.exp(-t*620))
def flute(k,d,ornament=False):
    t=axis(d*beat+.12)
    pitch=freq(k)*(1-.038*np.exp(-32*t)+.003*sin(tau*5.6*t)*np.minimum(1,t*4))
    if ornament:pitch*=1+.065*np.exp(-((t-.069)/.026)**2)
    phi=tau*np.cumsum(pitch)/SR
    breath=noise(t,[1250,4700],'bandpass')
    note=sin(phi)+.15*sin(2*phi+.03*sin(phi))+.087*sin(3*phi)+.024*sin(4*phi)+.09*breath*(.35+np.exp(-21*t))
    return note*np.minimum(1,t/.045)*np.minimum(1,(t[-1]-t)/.14)*(1+.045*sin(t*34))*np.exp(-.26*t)
def drum(kind):
    t=axis(.5)
    fundamental,depth,decay,hiss=[(80,82,9,.09),(198,115,22,.22),(309,48,32,.66),(138,110,16,.25)][kind]
    p=tau*(fundamental*t+depth*(1-np.exp(-35*t))/35)
    sound=sin(p)+.36*sin(p*1.52)*np.exp(-18*t)+.15*sin(p*2.44)*np.exp(-35*t)
    return (sound*np.exp(-decay*t)+hiss*noise(t,[450,4800],'bandpass')*np.exp(-38*t))*(1-np.exp(-t*1900))
def ceng():
    t=axis(.43)
    return noise(t,6300,'highpass')*np.exp(-18*t)
def pad(k,d):
    t=axis(beat*d+.4)
    return sum(sin(tau*(freq(k)+h)*t+.03*sin(11*t)) for h in [-.83,0,.72])*(1-np.exp(-6*t))*np.minimum(1,(t[-1]-t)/.65)

def render(name, title):
    # Ruang akustik pendek. Ekor bunyi berputar ke awal agar loop tidak tersendat.
    for channel in range(2):
        t=axis(1.5)
        ir=noise(t,4600)*np.exp(-5.2*t)
        ir[t<.026]=0
        ir/=np.linalg.norm(ir)
        ir[1400+channel*500]+=.4
        mix[:,channel]+=fftconvolve(mix[:,channel],ir)[:len(mix)]*.17
        mix[:,channel]=sosfilt(butter(2,[46,7200],fs=SR,btype='bandpass',output='sos'),mix[:,channel])
    mix[:len(mix)-size]+=mix[size:]
    master=np.tanh(mix[:size]*1.08)
    with NamedTemporaryFile(suffix='.wav') as file:
        wavfile.write(file.name,SR,(master/abs(master).max()*30500).astype('int16'))
        cmd=['ffmpeg','-hide_banner','-i',file.name]
        stats=subprocess.run(cmd+['-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,check=True).stderr
        loudness=float(re.findall(r'I:\s+(-?[0-9.]+) LUFS',stats)[-1])
        peak=float(re.findall(r'Peak:\s+(-?[0-9.]+) dBFS',stats)[-1])
        gain=min(-20.5-loudness,-3.0-peak)
        subprocess.run(cmd+['-loglevel','error','-y','-af',f'volume={gain}dB',
            '-codec:a','libmp3lame','-b:a','128k','-metadata','title='+title,
            '-metadata','artist=Juragan Nusantara','assets/'+name+'.mp3'],check=True)
        print(title, size/SR, 'detik')
