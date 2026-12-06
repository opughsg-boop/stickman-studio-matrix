import json, math, random, numpy as np, soundfile as sf, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H,FPS=1080,1920,30; FLOOR=1500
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
yy=np.linspace(0,1,H)[:,None,None]
bg=bg*(1.06-0.12*yy)+np.array([10,4,-8])*(1-yy)  # warm wall gradient
bg[FLOOR:]=bg[FLOOR:]*.9+np.array([150,118,86])*.1
BGI=Image.fromarray(np.clip(bg,0,255).astype(np.uint8)); BGB=BGI.resize((W*2,H*2)); T=0
VIG=np.clip(1-0.38*(((np.linspace(-1,1,W)[None,:])**2+(np.linspace(-1,1,H)[:,None])**2*.6)),0,1)[...,None]
def env(t):
    i=int(t*sr); a=voice[max(0,i-400):i+400]; return min(1,float(np.sqrt((a**2).mean()))*9) if len(a) else 0
def ease(x): x=max(0,min(1,x)); return x*x*(3-2*x)
def speaker(t):
    for L in TL:
        if L['s']-.1<=t<=L['e']+.15: return L['who']
    return None

GUY_X,SAN_X=260,680
SS=2
class SD:
    def __init__(s,img): s.d=ImageDraw.Draw(img)
    def _p(s,a):
        if isinstance(a,(list,tuple)) and a and isinstance(a[0],(list,tuple)): return [(x*SS,y*SS) for x,y in a]
        return [v*SS for v in a]
    def __getattr__(s,n):
        f=getattr(s.d,n)
        def g(xy,*a,**k):
            if 'width' in k: k['width']=int(k['width']*SS)
            if 'radius' in k: k['radius']=k['radius']*SS
            return f(s._p(xy),*a,**k)
        return g
WALL_TOP=FLOOR-760
def walk_x(t):  # guy walks in during first 1.1 s
    return GUY_X-420*(1-ease(t/1.1))
def room(d):
    d.line([(-200,FLOOR),(W+200,FLOOR)],fill=GR,width=5)
    for k in range(-6,8): d.line([(W/2+k*90,FLOOR),(W/2+k*260,H)],fill=(176,160,138),width=2)  # floor planks
    d.line([(-200,FLOOR-760),(W+200,FLOOR-760)],fill=GR,width=3)
    # fireplace + stockings
    d.rectangle([420,1150,700,FLOOR],fill=(178,98,78),outline=GR,width=4)
    for yy in range(1180,FLOOR,40): d.line([(420,yy),(700,yy)],fill=(150,80,64),width=2)
    d.rectangle([465,1260,655,FLOOR],fill=(40,30,28))
    d.rectangle([395,1125,725,1155],fill=(120,84,60),outline=GR,width=4)
    for sx_,c in [(470,(200,40,40)),(560,(62,128,74)),(650,(200,40,40))]:
        d.polygon([(sx_-18,1155),(sx_+18,1155),(sx_+18,1215),(sx_+36,1230),(sx_+30,1250),(sx_-18,1245)],fill=c,outline=GR)
        d.rectangle([sx_-22,1155,sx_+22,1172],fill=(245,245,245))
    # window
    d.rectangle([90,560,380,820],fill=(44,58,96),outline=GR,width=6)
    for i in range(28):
        sx_=90+(i*53)%290; sy_=560+((i*97+T*60*(1+i%3))%260); d.ellipse([sx_-4,sy_-4,sx_+4,sy_+4],fill=(240,244,255)); d.line([(235,560),(235,820)],fill=GR,width=3); d.line([(90,690),(380,690)],fill=GR,width=3)
    # tree (green, coloured prop)
    tx=935;
    for k,(w,y) in enumerate([(130,1000),(170,1150),(210,1310)]):
        d.polygon([(tx,y-200),(tx-w,y),(tx+w,y)],fill=(62,128,74),outline=INK)
    d.rectangle([tx-22,1310,tx+22,FLOOR],fill=(120,80,50),outline=INK)
    for gx,gw,gh,c,rb in [(tx-120,90,70,(200,35,35),(240,196,40)),(tx+60,110,90,(40,90,200),(250,250,250)),(tx-30,70,55,(240,196,40),(200,35,35)),(tx+140,60,50,(62,128,74),(240,196,40))]:
        d.rectangle([gx-gw/2,FLOOR-gh,gx+gw/2,FLOOR],fill=c,outline=INK,width=4)
        d.rectangle([gx-7,FLOOR-gh,gx+7,FLOOR],fill=rb); d.rectangle([gx-gw/2,FLOOR-gh*.6-6,gx+gw/2,FLOOR-gh*.6+6],fill=rb)
        d.ellipse([gx-22,FLOOR-gh-20,gx-2,FLOOR-gh],outline=rb,width=6); d.ellipse([gx+2,FLOOR-gh-20,gx+22,FLOOR-gh],outline=rb,width=6)
    d.polygon([(tx,770),(tx+14,800),(tx+44,802),(tx+20,822),(tx+28,852),(tx,834),(tx-28,852),(tx-20,822),(tx-44,802),(tx-14,800)],fill=(240,196,40),outline=INK)
    for bx,by,c in [(tx-40,980,(210,40,40)),(tx+50,1100,(40,90,200)),(tx-30,1250,(240,196,40)),(tx+70,1270,(210,40,40))]:
        d.ellipse([bx-14,by-14,bx+14,by+14],fill=c,outline=INK,width=2)
ARM=None
def limb(d,p,q,c,w=9):
    # curved limb through bend point c
    pts=[];
    for i in range(13):
        s=i/12; x=(1-s)**2*p[0]+2*(1-s)*s*c[0]+s*s*q[0]; y=(1-s)**2*p[1]+2*(1-s)*s*c[1]+s*s*q[1]; pts.append((x,y))
    if ARM:  # sleeve: outlined thick coloured limb + cuff
        col,ww=ARM
        d.line(pts,fill=INK,width=ww+8,joint='curve'); d.line(pts,fill=col,width=ww,joint='curve')
        for e in (pts[0],pts[-1]): d.ellipse([e[0]-ww/2,e[1]-ww/2,e[0]+ww/2,e[1]+ww/2],fill=col)
        cx_,cy_=pts[-2]; d.ellipse([cx_-ww/2-2,cy_-ww/2-2,cx_+ww/2+2,cy_+ww/2+2],fill=(250,250,250) if col==(200,35,35) else (220,60,52),outline=INK,width=3)
        q=pts[-1]; d.ellipse([q[0]-17,q[1]-17,q[0]+17,q[1]+17],fill=(244,242,236),outline=INK,width=5); return
    d.line(pts,fill=INK,width=w,joint='curve')
    for e in (p,q): d.ellipse([e[0]-w/2,e[1]-w/2,e[0]+w/2,e[1]+w/2],fill=INK)
    if q[1]<FLOOR-5: d.ellipse([q[0]-15,q[1]-15,q[0]+15,q[1]+15],fill=(244,242,236),outline=INK,width=5)
def stick(d,x,t,who,talk,look,pose,blown=0,bounce=0,worry=0):
    h=1.0; hip=(x,FLOOR-300); sh=(x,FLOOR-560)
    br=math.sin(t*2.2+(0 if who=='guy' else 1))*4  # breathing
    sh=(x,sh[1]+br-bounce)
    hy=sh[1]-95
    # legs
    ph=WALK.get(who,0)
    if ph:
        a=math.sin(ph)*70; lift=max(0,math.sin(ph))*40; lift2=max(0,-math.sin(ph))*40
        limb(d,hip,(x+a,FLOOR-lift),(x+a*.4+20,FLOOR-150)); limb(d,hip,(x-a,FLOOR-lift2),(x-a*.4+20,FLOOR-150))
    else:
        limb(d,hip,(x-60,FLOOR),(x-30,FLOOR-150)); limb(d,hip,(x+60,FLOOR),(x+32,FLOOR-150))
    if who=='santa':
        for fx in (-1,1):
            d.line([hip,(x+fx*60,FLOOR-40)],fill=INK,width=30)
            d.rounded_rectangle([x+fx*60-26,FLOOR-70,x+fx*60+38,FLOOR+6],radius=14,fill=(30,26,24))
            d.rectangle([x+fx*60-28,FLOOR-78,x+fx*60+28,FLOOR-62],fill=(250,250,250))
    for fx in (-1,1):
        lx=x+fx*60 if not WALK.get(who) else x+fx*math.sin(WALK[who])*70
        d.ellipse([lx-10,FLOOR-20,lx+44,FLOOR+8],fill=(40,34,30),outline=INK,width=4)
    if who=='santa':
        d.polygon([(x-62,sh[1]+5),(x+62,sh[1]+5),(x+95,hip[1]+25),(x-95,hip[1]+25)],fill=(200,35,35),outline=INK)
        d.line([(x,sh[1]+10),(x,hip[1]+22)],fill=(250,250,250),width=14)
        d.rectangle([x-92,hip[1]-55,x+92,hip[1]-25],fill=(30,26,24))
        d.rectangle([x-22,hip[1]-60,x+22,hip[1]-20],outline=(240,196,40),width=6)
        d.rounded_rectangle([x-100,hip[1]+12,x+100,hip[1]+40],radius=12,fill=(250,250,250),outline=INK,width=3)
    else:
        d.rounded_rectangle([x-58,sh[1]-5,x+58,hip[1]+15],radius=26,fill=(46,104,74),outline=INK,width=5)
        d.rectangle([x-58,sh[1]+110,x+58,sh[1]+140],fill=(220,60,52))
        for k in range(5): d.polygon([(x-48+k*24,sh[1]+140),(x-36+k*24,sh[1]+160),(x-24+k*24,sh[1]+140)],fill=(245,245,245))
        d.ellipse([x-12,sh[1]+40,x+12,sh[1]+64],fill=(245,245,245))
        d.rounded_rectangle([x-62,hip[1]-5,x+62,hip[1]+25],radius=12,fill=(220,60,52),outline=INK,width=3)
    globals()['ARM']=((200,35,35),26) if who=='santa' else ((46,104,74),22)
    # arms per pose
    if pose=='hold':      # santa holding gift in front
        la=(x-100,sh[1]+200) if who=='guy' else (x-150,sh[1]+150); ra=(x-150,sh[1]+150) if who=='santa' else (x+100,sh[1]+200)
        limb(d,sh,(x-150,sh[1]+150),(x-90,sh[1]+120)); limb(d,sh,(x-160,sh[1]+120),(x-60,sh[1]+150))
    elif pose=='pray':    # guy hands together
        limb(d,sh,(x+110,sh[1]+60),(x+40,sh[1]+150)); limb(d,sh,(x+110,sh[1]+40),(x+70,sh[1]+130))
    elif pose=='readbill':
        limb(d,sh,(x+150,sh[1]+30),(x+70,sh[1]+130)); limb(d,sh,(x+150,sh[1]+90),(x+40,sh[1]+170))
    elif pose=='offer':
        limb(d,sh,(x+210,sh[1]-10),(x+100,sh[1]+70)); limb(d,sh,(x+200,sh[1]+60),(x+80,sh[1]+140))
    elif pose=='belly':   # santa hand on belly, other waving
        w=math.sin(t*9)*25
        limb(d,sh,(x+20,sh[1]+210),(x-55,sh[1]+130)); limb(d,sh,(x+130+w,sh[1]-110),(x+110,sh[1]+20))
    elif pose=='headhands':
        limb(d,sh,(x-55,hy-20),(x-120,sh[1]-10)); limb(d,sh,(x+55,hy-20),(x+120,sh[1]-10))
    else:
        sw=math.sin(t*1.7)*6
        limb(d,sh,(x-80,sh[1]+230+sw),(x-60,sh[1]+110)); limb(d,sh,(x+80,sh[1]+230-sw),(x+60,sh[1]+110))
    globals()['ARM']=None
    if blown>0: return hy
    # head
    R=78; d.ellipse([x-R,hy-R,x+R,hy+R],fill=(244,242,236),outline=INK,width=9)
    ex=x+look*24
    blink=(t*1.0+(.5 if who=='santa' else 0))%3.7<.12
    for o in (-26,26):
        if blink: d.line([(ex+o-11,hy-10),(ex+o+11,hy-10)],fill=INK,width=6)
        else:
            d.ellipse([ex+o-11,hy-23,ex+o+11,hy+1],fill=INK); d.ellipse([ex+o-5,hy-19,ex+o+1,hy-13],fill=(255,255,255))
        tilt=10*worry
        d.line([(ex+o-14,hy-40-(tilt if o<0 else 0)),(ex+o+14,hy-40-(0 if o<0 else tilt))],fill=INK,width=6)
    for o in (-46,46): d.ellipse([ex+o-14,hy+8,ex+o+14,hy+22],fill=(240,170,160))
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
def socks(d,cx,cy,sc):
    for ox in (-40,40):
        pts=[(-22,-70),(22,-70),(22,20),(50,40),(46,64),(-22,60)]
        d.polygon([(cx+ox+px*sc,cy+py*sc) for px,py in pts],fill=(220,60,52),outline=INK)
        for j in range(3):
            yy=cy+(-50+j*32)*sc; d.rectangle([cx+ox-22*sc,yy,cx+ox+22*sc,yy+12*sc],fill=(250,250,250))
def gift(d,cx,cy,openp):
    d.rectangle([cx-80,cy-70,cx+80,cy+70],fill=(200,35,35),outline=INK,width=6)
    d.rectangle([cx-12,cy-70,cx+12,cy+70],fill=(240,196,40))
    lid=cy-70-openp*180; rot=openp*30
    d.rectangle([cx-92+openp*60,lid-30,cx+92+openp*60,lid],fill=(200,35,35),outline=INK,width=6)
    d.ellipse([cx-40+openp*60,lid-70,cx+40+openp*60,lid-25],outline=(240,196,40),width=10)
def bill(d,x0,y0,p):  # long receipt unrolling down
    L=int(70+p*700)
    d.rectangle([x0,y0,x0+125,y0+L],fill=(255,255,255),outline=INK,width=4)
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
L=TL; T_OPEN=L[1]['e']+.25; T_BLOW=L[8]['e']-.15
LAUGH=[(L[3]['e']+.1,L[4]['s']-.1),(T_BLOW+.4,DUR)]
os.makedirs('xmas/frames',exist_ok=True); WALK={}
camx,camz=W/2,1.0
part=[(rng.uniform(-1,1),rng.uniform(-1.6,-.4),tuple(int(c) for c in rng.choice([[210,40,40],[40,90,200],[240,196,40],[62,128,74]]))) for _ in range(40)]
for fi in (range(N) if len(sys.argv)<2 else [int(float(x)*FPS) for x in sys.argv[1:]]):
    t=fi/FPS; sp=speaker(t); WALK['guy']=t*11 if t<1.1 else 0
    T=t; globals()['T']=t
    big=BGB.copy(); d=SD(big); room(d)
    tg=env(t)
    gt=tg if sp=='guy' else 0; st=tg if sp=='santa' else 0
    lau=any(a<t<b for a,b in LAUGH)
    if lau: st=.45+.45*abs(math.sin(t*15))
    openp=ease((t-T_OPEN)/.5); billp=ease((t-T_OPEN-.35)/.9)
    if t<L[1]['s']: gp,spz='pray','hold'
    elif t<T_OPEN+.3: gp,spz='idle','hold'
    elif t<L[8]['s']: gp,spz=('readbill' if t<L[6]['s'] else 'offer'),('belly' if any(a<t<b for a,b in LAUGH) else 'idle')
    else: gp,spz='headhands','belly'
    blown=1 if t>T_BLOW else 0
    # anticipation shake before blow
    sx=walk_x(t)+(math.sin(t*70)*6*ease((t-L[8]['s'])/1.0) if L[8]['s']<t<T_BLOW else 0)
    stick(d,SAN_X,t,'santa',st,-1,spz,bounce=(abs(math.sin(t*15))*10 if lau else 0))
    if spz=='hold' or t<T_OPEN+.6: gift(d,SAN_X-150 if spz=='hold' else 560,FLOOR-430 if spz=='hold' else FLOOR-70,openp)
    brow=1 if t>L[2]['s'] else 0
    hy=stick(d,sx,t,'guy',gt,1,gp,blown,worry=brow)
    if L[4]['s']<t<L[6]['s']+.3:
        p=(t-L[4]['s']); sc=min(1.15,p*5) if p<.25 else 1+.15*math.exp(-(p-.25)*8)*math.cos((p-.25)*25)
        socks(d,sx+120,FLOOR-940+math.sin(t*3)*8,sc)
    if t>T_OPEN+.3:
        if gp=='offer': bill(d,sx+150+60*ease((t-L[6]['s'])/.4),FLOOR-600,billp)
        else: bill(d,sx+120,FLOOR-560,billp)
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
    img=big.resize((W,H),Image.LANCZOS)
    # contact shadows (multiply)
    sh=Image.new('L',(W,H),0); sd=ImageDraw.Draw(sh)
    for cx in (sx,SAN_X): sd.ellipse([cx-110,FLOOR-14,cx+110,FLOOR+18],fill=90)
    sd.ellipse([855,FLOOR-14,1015,FLOOR+18],fill=90)
    sh=sh.filter(ImageFilter.GaussianBlur(14)); a=np.asarray(img,np.float32)*(1-np.asarray(sh,np.float32)[...,None]/255*.55)
    # glow: fire + tree lights, flicker
    gl=Image.new('RGB',(W,H)); gd=ImageDraw.Draw(gl)
    tx2=935
    fl=.75+.25*math.sin(t*13)*math.sin(t*7.3)
    for j in range(5):
        fx=490+j*35; fh=(60+25*math.sin(t*9+j*2))*fl
        gd.polygon([(fx-20,FLOOR),(fx+20,FLOOR),(fx+4,FLOOR-fh)],fill=(255,150,40))
    flame=np.asarray(gl,np.float32)
    gd.ellipse([400,1200,720,1560],fill=(int(150*fl),70,10))
    for i,(bx,by) in enumerate([(tx2+bx,by) for bx,by in [(-40,990),(45,1060),(-50,1150),(70,1200),(-80,1280),(20,1300),(-20,1100)]]):
        on=.5+.5*math.sin(t*3+i*1.7); c=[(255,80,60),(80,160,255),(255,210,80)][i%3]
        gd.ellipse([bx-9,by-9,bx+9,by+9],fill=tuple(int(v*on) for v in c))
    g=np.asarray(gl.filter(ImageFilter.GaussianBlur(28)),np.float32)
    a=a+g*.55+flame*.9; a=a*(.92+.08*np.asarray(VIG)) ; a=a*np.asarray(VIG)**.5
    img=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
    # camera: follow speaker, punch in at blow
    tx={'guy':GUY_X+120,'santa':SAN_X-120}.get(sp,W/2)
    tz=1.18 if sp else 1.05
    if t>T_OPEN and t<T_OPEN+1.3: tx,tz=W/2+150,1.12
    if blown: tx,tz=GUY_X+100,1.30-0.12*ease((t-T_BLOW)/.6)
    camx+=(tx-camx)*.08; camz+=(tz-camz)*.08
    shake=(rng.normal(0,10) if blown and t-T_BLOW<.35 else 0)
    cw,ch=W/camz,H/camz; cy=FLOOR-480
    x0=min(max(camx-cw/2+shake,0),W-cw); y0=min(max(cy-ch*.5+shake,0),H-ch)
    img=img.crop((int(x0),int(y0),int(x0+cw),int(y0+ch))).resize((W,H),Image.LANCZOS)
    caption(img,t,W/2)
    img.save((f'xmas/test/{fi:05d}.jpg' if len(sys.argv)>1 else f'xmas/frames/{fi:05d}.jpg'),quality=90)
print('frames',N,'blow',T_BLOW,'open',T_OPEN)
