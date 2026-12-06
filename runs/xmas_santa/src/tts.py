import soundfile as sf, numpy as np, json
from kokoro_onnx import Kokoro
k=Kokoro("tts/kokoro-v1.0.onnx","tts/voices-v1.0.bin")
L=[("guy","am_michael","Dear Santa... this year, I want something that'll blow my mind."),
   ("santa","bm_george","Say less."),
   ("guy","am_michael","Wait... is this... my credit card bill?"),
   ("santa","bm_george","From Black Friday. Ho, ho, ho."),
   ("guy","am_michael","Mind... blown.")]
sr=24000;out=[];t=0.4;tl=[];out.append(np.zeros(int(.4*sr)))
for who,v,txt in L:
    a,sr=k.create(txt,voice=v,speed=1.0 if who=="guy" else 0.9,lang="en-us")
    tl.append(dict(who=who,text=txt,s=t,e=t+len(a)/sr));p=1.6 if txt=="Say less." else .55; out+= [a,np.zeros(int(p*sr))];t+=len(a)/sr+p
gap=1.8 # space for gift unwrap after line 2
out.append(np.zeros(int(1.5*sr)));t+=1.5
sf.write("xmas/voice.wav",np.concatenate(out),sr);json.dump(tl,open("xmas/tl.json","w"),indent=1);print(t,tl)
