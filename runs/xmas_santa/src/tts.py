import soundfile as sf, numpy as np, json
from kokoro_onnx import Kokoro
k=Kokoro("tts/kokoro-v1.0.onnx","tts/voices-v1.0.bin")
G,S="am_puck","am_santa"
L=[("guy","Dear Santa... this year, I want something that'll blow my mind.",.5),
   ("santa","Say less.",1.6),
   ("guy","Wait... is this... my credit card bill?",.5),
   ("santa","From Black Friday.",1.7),   # laugh SFX here
   ("guy","Twelve hundred dollars... on socks?!",.45),
   ("santa","You said they were a steal.",.6),
   ("guy","Okay... can I at least return it?",.45),
   ("santa","Sure. Fifteen percent restocking fee.",.6),
   ("guy","Mind... blown.",2.6)]
sr=24000;out=[np.zeros(int(.4*sr))];t=.4;tl=[]
for who,txt,p in L:
    a,sr=k.create(txt,voice=G if who=="guy" else S,speed=1.05 if who=="guy" else .92,lang="en-us")
    tl.append(dict(who=who,text=txt,s=t,e=t+len(a)/sr,pause=p));out+=[a,np.zeros(int(p*sr))];t+=len(a)/sr+p
sf.write("xmas/voice.wav",np.concatenate(out),sr);json.dump(tl,open("xmas/tl.json","w"),indent=1)
for l in tl: print(round(l['s'],2),round(l['e'],2),l['text'])
print(t)
