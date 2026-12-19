"""Jejak Pendekar. Musik laga orisinal, 48 birama, 120 BPM, 96 detik."""
from orkes import prepare, render, rng, add, bronze, pad, pluck, flute, ceng, drum
prepare(120,48)

# Saron menjawab kecapi, bagian tengah menyisakan ruang untuk suling.
# Satu tanda = setengah ketuk. Titik adalah jeda, strip memperpanjang nada.
a=['0.3.5-63','215-3-..','3.61.532','1-3.0-..',
   '505.6.85','3-6-532.','13562.31','0---..13']
b=['5-8.9-86','53.6.531','3-56.853','1---3-..',
   '568.9.86','53-6.535','63.51-32','0---..01']
c=['3---.5-3','1-..0-..','1-3-6--5','3---....',
   '5..3.531','0---1.3.','63-1.531','0---....']
intro=['0...3...','..01..35','3.1.3-21','0-..013.']
outro=['8-6.5-32','1-3-5-31','0---....','......13']
phrases=intro+a+b+c+a+b+outro
bass=[0,-2,-1,0]+[0,-2,-1,0,0,-2,-4,0]*5+[0,-2,0,0]
assert all(len(p)==8 for p in phrases) and len(bass)==len(phrases)==48

for bar,(melody,root) in enumerate(zip(phrases,bass)):
    base=bar*4
    soft=bar<3 or 20<=bar<28 or bar>=46
    chorus=12<=bar<20 or 36<=bar<44
    if bar%4==0 or bar==46:
        add(base,bronze(-5,4.7,'gong'),.26)
    if bar==47:
        add(base+3,pluck(6),.12,.16)
        add(base+3.5,pluck(8),.12,-.16)
        continue
    for off in [0,2]:
        add(base+off,pad(root+3,2),.012,.18)
        add(base+off,pluck(root-5 if off==0 else root-2),.33)
    if not soft:
        for off,k in [(1.5,0),(2.75,3),(3.5,0)]:
            add(base+off,pluck(root+k),.19,-.21)
    # Petikan bersahutan dan aksen bonang.
    for i,n in enumerate([5,8,10,8,5,8,7,8]):
        if soft and i%2: continue
        pos=base+i/2
        add(pos,pluck(root+n),.15 if not soft else .1,-.43,rng.uniform(-.006,.006))
        if i in (1,4,7):
            add(pos,bronze(root+n-2,1.08,'bonang'),.057,.26,.009)
        if chorus and i in (1,3,5,6):
            add(pos+.25,bronze(root+n+2,.64),.035,.44)
        if i%2 and not soft:add(pos,ceng(),.011,.45)
    for i,symbol in enumerate(melody):
        if not symbol.isdigit():continue
        k=int(symbol)+5
        pos=base+i*.5
        length=1
        while i+length<8 and melody[i+length]=='-':length+=1
        if soft or (chorus and length>=2):
            add(pos,flute(k,.5*length,i==0 and bar%4==0),.11,-.08)
        else:
            add(pos,bronze(k,1.2),.12,-.12)
            add(pos,pluck(k),.22,.17,.008)
        if chorus and length>=2:
            add(pos+.25,bronze(k-5,.9,'bonang'),.08,.19)
    rhythm=['0..2..13..0.2.1.','0..1.2..03..21.2','0..2..13.0.2..1.','0.2.1..20..1.32.'][bar%4]
    if soft: rhythm='0.....2...0.1...'
    if bar in (3,11,19,27,35,43): rhythm='0..3..120.3.1123'
    for j,symbol in enumerate(rhythm):
        if symbol=='.':continue
        kind=int(symbol)
        add(base+j*.25,drum(kind),[.32,.125,.085,.17][kind]*rng.uniform(.91,1.04),-.12+.07*kind)
render("jejak","Jejak Pendekar")
