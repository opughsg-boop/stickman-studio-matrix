import json, math, random, numpy as np, soundfile as sf, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H,FPS=1080,1920,30; S=2  # supersample for lines
TL=json.load(open('xmas/tl.json')); voice,sr=sf.read('xmas/voice.wav')
DUR=len(voice)/sr; N=int(DUR*FPS)
INK=(20,20,20); GR=(150,148,142); BG=(216,213,205)
FONT=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf',78)
rng=np.random.default_rng(3)
# paper background
bg=np.full((H,W,3),BG,np.float32)
blot=Image.fromarray((rng.random((H//40,W//40))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(30))
bg+= (np.asarray(blot,np.float32)[...,None]-128)*.06
bg+= rng.normal(0,10,(H,W,1))*.4
BGI=Image.fromarray(np.clip(bg,0,255).astype(np.uint8))
def env(t):
    i=int(t*sr); a=voice[max(0,i-400):i+400]; return min(1,float(np.sqrt((a**2).mean()))*9) if len(a) else 0
def ease(x): x=max(0,min(1,x)); return x*x*(3-2*x)
def speaker(t):
    for L in TL:
        if L['s']-.1<=t<=L['e']+.15: return L['who']
    return None
FLOOR=1500
GUY_X,SAN_X=300,660
def room(d):
    for y in (FLOOR,): d.line([(-200,y),(W+200,y)],fill=GR,width=5)
    d.line([(-200,FLOOR-760),(W+200,FLOOR-760)],fill=GR,width=3)  # wall trim
    # window
    d.rectangle([90,560,380,820],outline=GR,width=4); d.line([(235,560),(235,820)],fill=GR,width=3); d.line([(90,690),(380,690)],fill=GR,width=3)
    # tree (green, coloured prop)
    tx=950;
    for k,(w,y) in enumerate([(130,1000),(170,1150),(210,1310)]):
        d.polygon([(tx,y-200),(tx-w,y),(tx+w,y)],fill=(62,128,74),outline=INK)
    d.rectangle([tx-22,1310,tx+22,FLOOR],fill=(120,80,50),outline=INK)
    d.polygon([(tx,770),(tx+14,800),(tx+44,802),(tx+20,822),(tx+28,852),(tx,834),(tx-28,852),(tx-20,822),(tx-44,802),(tx-14,800)],fill=(240,196,40),outline=INK)
    for bx,by,c in [(900,980,(210,40,40)),(990,1100,(40,90,200)),(910,1250,(240,196,40)),(1010,1270,(210,40,40))]:
        d.ellipse([bx-14,by-14,bx+14,by+14],fill=c,outline=INK,width=2)
def limb(d,p,q,c,w=9):
    # curved limb through bend point c
    pts=[];
    for i in range(13):
        s=i/12; x=(1-s)**2*p[0]+2*(1-s)*s*c[0]+s*s*q[0]; y=(1-s)**2*p[1]+2*(1-s)*s*c[1]+s*s*q[1]; pts.append((x,y))
    d.line(pts,fill=INK,width=w,joint='curve')
    for e in (p,q): d.ellipse([e[0]-w/2,e[1]-w/2,e[0]+w/2,e[1]+w/2],fill=INK)
def stick(d,x,t,who,talk,look,pose,blown=0):
    h=1.0; hip=(x,FLOOR-300); sh=(x,FLOOR-560)
    br=math.sin(t*2.2+(0 if who=='guy' else 1))*4  # breathing
    sh=(x,sh[1]+br)
    hy=sh[1]-95
    # legs
    limb(d,hip,(x-60,FLOOR),(x-30,FLOOR-150)); limb(d,hip,(x+60,FLOOR),(x+32,FLOOR-150))
    limb(d,hip,sh,(x+3,(hip[1]+sh[1])/2))
    # arms per pose
    if pose=='hold':      # santa holding gift in front
        la=(x-100,sh[1]+200) if who=='guy' else (x-150,sh[1]+150); ra=(x-150,sh[1]+150) if who=='santa' else (x+100,sh[1]+200)
        limb(d,sh,(x-150,sh[1]+150),(x-90,sh[1]+120)); limb(d,sh,(x-160,sh[1]+120),(x-60,sh[1]+150))
    elif pose=='pray':    # guy hands together
        limb(d,sh,(x+110,sh[1]+60),(x+40,sh[1]+150)); limb(d,sh,(x+110,sh[1]+40),(x+70,sh[1]+130))
    elif pose=='readbill':
        limb(d,sh,(x+150,sh[1]+30),(x+70,sh[1]+130)); limb(d,sh,(x+150,sh[1]+90),(x+40,sh[1]+170))
    elif pose=='belly':   # santa hand on belly, other waving
        w=math.sin(t*9)*25
        limb(d,sh,(x+20,sh[1]+210),(x-55,sh[1]+130)); limb(d,sh,(x+130+w,sh[1]-110),(x+110,sh[1]+20))
    elif pose=='headhands':
        limb(d,sh,(x-55,hy-20),(x-120,sh[1]-10)); limb(d,sh,(x+55,hy-20),(x+120,sh[1]-10))
    else:
        sw=math.sin(t*1.7)*6
        limb(d,sh,(x-80,sh[1]+230+sw),(x-60,sh[1]+110)); limb(d,sh,(x+80,sh[1]+230-sw),(x+60,sh[1]+110))
    if blown>0: return hy
    # head
    R=78; d.ellipse([x-R,hy-R,x+R,hy+R],fill=(244,242,236),outline=INK,width=9)
    ex=x+look*24
    blink=(t*1.0+(.5 if who=='santa' else 0))%3.7<.12
    for o in (-26,26):
        if blink: d.line([(ex+o-11,hy-10),(ex+o+11,hy-10)],fill=INK,width=6)
        else: d.ellipse([ex+o-9,hy-20,ex+o+9,hy],fill=INK)
    my=hy+32; mw=26
    if talk>0.05: d.ellipse([ex-mw*.8,my-6-22*talk,ex+mw*.8,my+10+18*talk],fill=INK)
    else: d.arc([ex-mw,my-18,ex+mw,my+8],20,160,fill=INK,width=6)
    if who=='santa':
        # beard + hat (coloured props)
        d.chord([x-R-6,hy-10,x+R+6,hy+R+70],0,180,fill=(250,250,250),outline=INK,width=5)
        if talk>0.05: d.ellipse([ex-mw*.8,my-6-22*talk+14,ex+mw*.8,my+10+18*talk+14],fill=INK)
        else: d.arc([ex-mw,my-4,ex+mw,my+22],20,160,fill=INK,width=6)
        d.polygon([(x-R-4,hy-30),(x+R+4,hy-30),(x+120,hy-170)],fill=(200,35,35),outline=INK)
        d.rounded_rectangle([x-R-14,hy-52,x+R+14,hy-18],radius=16,fill=(250,250,250),outline=INK,width=4)
        d.ellipse([x+100,hy-195,x+144,hy-151],fill=(250,250,250),outline=INK,width=4)
    return hy
def gift(d,cx,cy,openp):
    d.rectangle([cx-80,cy-70,cx+80,cy+70],fill=(200,35,35),outline=INK,width=6)
    d.rectangle([cx-12,cy-70,cx+12,cy+70],fill=(240,196,40))
    lid=cy-70-openp*180; rot=openp*30
    d.rectangle([cx-92+openp*60,lid-30,cx+92+openp*60,lid],fill=(200,35,35),outline=INK,width=6)
    d.ellipse([cx-40+openp*60,lid-70,cx+40+openp*60,lid-25],outline=(240,196,40),width=10)
def bill(d,x0,y0,p):  # long receipt unrolling down
    L=int(70+p*700)
    d.rectangle([x0,y0,x0+150,y0+L],fill=(255,255,255),outline=INK,width=4)
    for k in range(int(L/34)):
        yy=y0+24+k*34; w=50+ (k*37)%80
        d.line([(x0+16,yy),(x0+16+w,yy)],fill=(170,170,170),width=6)
    d.rectangle([x0+12,y0+10,x0+80,y0+28],fill=(46,110,220))  # card stripe icon
def words(line):
    ws=line['text'].split(); n=sum(len(w)+2 for w in ws); t=line['s']; out=[]
    for w in ws:
        dt=(line['e']-line['s'])*(len(w)+2)/n; out.append((w,t,t+dt)); t+=dt
    return out
WORDS=[(w,a,b,L['who']) for L in TL for (w,a,b) in words(L)]
def caption(img,t,cx):
    cur=[x for x in WORDS if x[1]-.05<=t<x[2]+.25]
    if not cur: return
    w,a,b,who=cur[-1]; s=1+.25*max(0,1-(t-a)/.12)
    d=ImageDraw.Draw(img); txt=w.upper()
    f=ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf',int(96*s))
    bb=d.textbbox((0,0),txt,font=f); tw=bb[2]-bb[0]
    col=(255,255,255) if who=='guy' else (255,214,60)
    d.text((W/2-tw/2,1640),txt,font=f,fill=col,stroke_width=10,stroke_fill=INK)
# timeline keys
L=TL; T_OPEN=L[1]['e']+.25; T_BLOW=L[4]['e']-.15
os.makedirs('xmas/frames',exist_ok=True)
camx,camz=W/2,1.0
part=[(rng.uniform(-1,1),rng.uniform(-1.6,-.4),tuple(int(c) for c in rng.choice([[210,40,40],[40,90,200],[240,196,40],[62,128,74]]))) for _ in range(40)]
for fi in range(N):
    t=fi/FPS; sp=speaker(t)
    img=Image.new('RGB',(W,H)); img.paste(BGI)
    d=ImageDraw.Draw(img); room(d)
    tg=env(t)
    gt=tg if sp=='guy' else 0; st=tg if sp=='santa' else 0
    openp=ease((t-T_OPEN)/.5); billp=ease((t-T_OPEN-.35)/.9)
    if t<L[1]['s']: gp,spz='pray','hold'
    elif t<T_OPEN+.3: gp,spz='idle','hold'
    elif t<L[4]['s']: gp,spz='readbill','belly' if t>L[3]['s'] else 'idle'
    else: gp,spz='headhands','belly'
    blown=1 if t>T_BLOW else 0
    # anticipation shake before blow
    sx=GUY_X+(math.sin(t*70)*6*ease((t-L[4]['s'])/1.0) if L[4]['s']<t<T_BLOW else 0)
    stick(d,SAN_X,t,'santa',st,-1,spz)
    if spz=='hold' or t<T_OPEN+.6: gift(d,SAN_X-150 if spz=='hold' else 560,FLOOR-430 if spz=='hold' else FLOOR-70,openp)
    hy=stick(d,sx,t,'guy',gt,1,gp,blown)
    if t>T_OPEN+.3: bill(d,sx+150,FLOOR-560,billp)
    if blown:
        k=t-T_BLOW
        for i,(vx,vy,c) in enumerate(part):  # confetti + smoke
            px=sx+vx*500*k; py=hy+vy*700*k+900*k*k
            d.rectangle([px-9,py-5,px+9,py+5],fill=c)
        for j in range(6):
            r=60+k*160+j*12; a=j*1.05+k
            ox,oy=sx+math.cos(a)*r*.6,hy-k*120+math.sin(a)*r*.4
            g=int(120+min(1,k)*90); d.ellipse([ox-55-k*30,oy-55-k*30,ox+55+k*30,oy+55+k*30],fill=(g,g,g),outline=INK,width=4)
        d.line([(sx,hy+95-9),(sx,hy+60)],fill=INK,width=9)  # neck stub
    # camera: follow speaker, punch in at blow
    tx={'guy':GUY_X+120,'santa':SAN_X-120}.get(sp,W/2)
    tz=1.18 if sp else 1.05
    if t>T_OPEN and t<T_OPEN+1.3: tx,tz=W/2+150,1.12
    if blown: tx,tz=GUY_X+100,1.30-0.12*ease((t-T_BLOW)/.6)
    camx+=(tx-camx)*.08; camz+=(tz-camz)*.08
    shake=(rng.normal(0,10) if blown and t-T_BLOW<.35 else 0)
    cw,ch=W/camz,H/camz; cy=FLOOR-480
    x0=min(max(camx-cw/2+shake,0),W-cw); y0=min(max(cy-ch*.5+shake,0),H-ch)
    img=img.crop((int(x0),int(y0),int(x0+cw),int(y0+ch))).resize((W,H),Image.BICUBIC)
    caption(img,t,W/2)
    img.save(f'xmas/frames/{fi:05d}.jpg',quality=90)
print('frames',N,'blow',T_BLOW,'open',T_OPEN)
