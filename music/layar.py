"""Layar Khatulistiwa. Partitur orisinal dan perender stereo untuk Juragan Nusantara.
Jalankan dari akar repo dengan Python, NumPy, SciPy dan FFmpeg. Tidak perlu sampel eksternal.
"""
from orkes import prepare, render, rng, add, bronze, pad, pluck, flute, ceng, drum

prepare(106+2/3, 48)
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
    if bar%4==0 or bar==46: add(base,bronze(-5,5,'gong'),.164)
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
            add(pos,bronze(n,.97),.066 if not soft else .048,-.28,wiggle)
            add(pos,bronze(n,.94,fine=1.004),.047,.27,wiggle+.008)
        if j%2 and (not soft or bar<3):
            add(pos,bronze(root+[10,12,13,10][j//2],.9,'bonang'),.026 if not chorus else .04,.47,wiggle)
        if chorus and j in (1,3,4,6):add(pos+.25,bronze(n+5,.47),.019,-.55,wiggle)
        if not soft or bar==20 or j in (0,2,5):
            add(pos,pluck(root+[5,7,8,10,7,8,10,8][j]),.17,-.47,wiggle)
        if not soft and j%2:add(pos,ceng(),.011,.45,.006)
        if chorus and j==0:add(pos,ceng(),.02,-.37)
    for i,c in enumerate(tune):
        if not c.isnumeric():continue
        length=1
        while i+length<len(tune) and tune[i+length]=='-':length+=1
        k=int(c)+5
        if 20<=bar<24:
            add(base+i*.5,pluck(k),.25,.26)
            add(base+i*.5,bronze(k,1.6,'bonang'),.11,-.18)
        else:
            add(base+i*.5,flute(k,length/2,i in (0,4) and bar%3==0),.115 if not chorus else .132,.03,rng.uniform(-.01,.018))
        if length>2:
            add(base+i*.5+.53,pluck(k+3),.15,.34)
            add(base+i*.5+.77,pluck(k),.16,.28)
    drums='0..2..1.3.2..10.' if bar%2==0 else '0..21.3...2.01.2'
    if soft:drums='0.......2...1...'
    if fill:drums='0...3.12..3.11.2'
    if bar==46:drums='0...............'
    for i,ch in enumerate(drums):
        if ch=='.':continue
        j=int(ch)
        add(base+i/4,drum(j),[.19,.099,.065,.11][j]*rng.uniform(.88,1.1),-.19+.09*j,rng.uniform(-.005,.005))

render("layar","Layar Khatulistiwa")
