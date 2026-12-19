"""Layar Khatulistiwa. Partitur orisinal dan perender stereo untuk Juragan Nusantara.
Jalankan dari akar repo dengan Python, NumPy, SciPy dan FFmpeg. Tidak perlu sampel eksternal.
"""
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
from tempfile import NamedTemporaryFile

SR = 32000
rng = np.random.default_rng(48)
sin = np.sin
tau = 2*np.pi
# 48 birama, motif utama, jawaban, peralihan dan koda. Durasi tepat 108 dtk.
beat = 60/(106+2/3)
size = round(48*beat*4*SR)
mix = np.zeros((size+6*SR,2),np.float32)
def axis(d):
    return np.arange(round(d*SR))/SR
def freq(k):
    octaves,index=divmod(k,5)
    return [146.83,164.81,174.61,220.0,246.94][index]*2.0**octaves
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
       'bonang':[(1,1,2.9),(1.013,.25,4.6),(1.62,.14,6),(2.86,.26,9),(3.91,.16,14),(5.24,.09,27)],
       'gong':[(.51,.25,1.5),(1,1,.9),(1.025,.46,1.1),(1.52,.36,1.34),(1.93,.22,1.6),(2.72,.2,1.88),(4.6,.14,2.4),(6.73,.08,3.5)]}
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
    pitch=freq(k)*(1-.038*np.exp(-32*t)+.006*sin(tau*5.6*t)*np.minimum(1,t*4))
    if ornament:pitch*=1+.12*np.exp(-((t-.069)/.026)**2)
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
# Nada suling. Satu simbol setengah ketuk, - memperpanjang nada.
A=['355-6-53','2-3-5---','6-875-32','1-2-0---','23556-78','7-6-5-3-','2-351-2-','0---..01']
B=['568-9-87','8-653---','5-6-8-97','6-5-3-..','356-8756','8-975-32','353-2-1-','0-----..']
C=['0-235-32','3-12..01','23-5-656','3-2-1---','5---6321','0-12-35-','8-7-6-53','21-2-0..']
phrases=['........','....53..','..3-2-1-','0---....']+A+B+C+A+B+['8---6-53','5-3-2-12','0-------','........']
roots=[0,-2,-3,0]+[0,-2,-3,0,-3,-2,-4,0]*5+[0,-2,-3,0]
assert len(phrases)==len(roots)==48
for bar,(tune,root) in enumerate(zip(phrases,roots)):
    base=4*bar
    chorus=12<=bar<20 or 36<=bar<44
    soft=bar<4 or 20<=bar<24 or bar>=46
    fill=bar in (3,11,19,27,35,43,45)
    if bar%4==0 or bar==46: add(base,bronze(-5,5,'gong'),.239)
    if bar==47:continue
    if bar!=46:
        add(base+2,bronze(root+5,1.85,'bonang'),.082,.12)
    for step in (0,2):
        if not soft: add(base+step,pluck(root-5 if step==0 else root-2),.34,.04)
        for k in (0,3):add(base+step,pad(root+k,2),.018,-.15+k*.13)
    # Staggered saron pair and higher interlocking bonang.
    for j in range(8):
        if bar==46 and j>1:continue
        pos=base+j/2
        wiggle=rng.uniform(-.008,.008)
        n=root+[5,8,7,8,5,9,8,7][j]
        if j%2==0:
            add(pos,bronze(n,.97),.103 if not soft else .064,-.28,wiggle)
            add(pos,bronze(n,.94,fine=1.004),.068,.27,wiggle+.008)
        if j%2 and (not soft or bar<3):
            add(pos,bronze(root+[10,12,13,10][j//2],.9,'bonang'),.039 if not chorus else .06,.47,wiggle)
        if chorus and j in (1,3,4,6):add(pos+.25,bronze(n+5,.47),.033,-.55,wiggle)
        if not soft or bar==20 or j in (0,2,5):
            add(pos,pluck(root+[5,7,8,10,7,8,10,8][j]),.17,-.47,wiggle)
        if not soft and j%2:add(pos,ceng(),.022,.45,.006)
        if chorus and j==0:add(pos,ceng(),.05,-.37)
    for i,c in enumerate(tune):
        if not c.isnumeric():continue
        length=1
        while i+length<len(tune) and tune[i+length]=='-':length+=1
        k=int(c)+5
        if 20<=bar<24:
            add(base+i*.5,pluck(k),.4,.26)
            add(base+i*.5,bronze(k,1.6,'bonang'),.11,-.18)
        else:
            add(base+i*.5,flute(k,length/2,i in (0,4) and bar%3==0),.187 if not chorus else .214,.03,rng.uniform(-.01,.018))
        if length>2:
            add(base+i*.5+.53,pluck(k+3),.15,.34)
            add(base+i*.5+.77,pluck(k),.16,.28)
    drums='0..2..1.3.2..10.' if bar%2==0 else '0..21.3...2.01.2'
    if soft:drums='0.......2...1...'
    if fill:drums='0.213.120.321132'
    if bar==46:drums='0...............'
    for i,ch in enumerate(drums):
        if ch=='.':continue
        j=int(ch)
        add(base+i/4,drum(j),[.27,.115,.097,.16][j]*rng.uniform(.88,1.1),-.19+.09*j,rng.uniform(-.005,.005))
# Stereo early reflections and chamber tail, wrapped for seamless playback.
for channel in range(2):
    t=axis(1.6)
    ir=noise(t,5100)*np.exp(-5.2*t)
    ir[t<.026]=0
    ir/=np.linalg.norm(ir)
    ir[1400+channel*500]+=.4
    rev=fftconvolve(mix[:,channel],ir)[:len(mix)]
    mix[:,channel]+=rev*.21
mix[:len(mix)-size]+=mix[size:]
mix=mix[:size]
mix=np.tanh(mix*1.2)
with NamedTemporaryFile(suffix='.wav') as file:
    wavfile.write(file.name,SR,(mix/abs(mix).max()*30400).astype('int16'))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',file.name,'-codec:a','libmp3lame','-b:a','128k','-metadata','title=Layar Khatulistiwa','-metadata','artist=Juragan Nusantara','assets/layar.mp3'],check=True)
