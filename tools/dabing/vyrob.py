"""Vyrobí nahrávky: python vyrob.py 0 1 (časť, počet častí). Potrebuje repliky.json a modely v aktuálnom priečinku.
Každú repliku skúsi najviac štyrikrát a nechá tú, ktorej rozpoznávač rozumie najlepšie."""
import sys,json,os; from lib import *; import soundfile as sf; from kasel import KHE, speak
P,N=int(sys.argv[1]),int(sys.argv[2]); L=json.load(open('repliky.json')); C=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'obsadenie.json'))); os.makedirs('raw',exist_ok=True)
FIX={'Dr.':'doktor','HRUNGAR… UŽ… NESPÍ!':'Hrungar... už... nespí!','MOJA':'moja'}
t=tts(1); r=asr(1)
for i,l in enumerate(L):
    if i%N!=P or os.path.exists(f"raw/{l['k']}.json"): continue
    x=l['text']
    for a,b in FIX.items(): x=x.replace(a,b)
    sid,p=C[l['who']][:2]; best=None
    for n in range(4):
        w,sr=speak(x,44100,lambda q: say(t,q,sid,1.06/p,12))
        if len(w)/sr>29 or not KHE.sub('',x).strip(): h=KHE.sub('',x)
        else: h=hear(r,w,sr)
        c=cer(KHE.sub('',x),h) if h else 0.
        if best is None or c<best[0]: best=(c,h,w)
        if c<=.07: break
    sf.write(f"raw/{l['k']}.wav",best[2],sr); json.dump({'cer':best[0],'h':best[1],'n':n+1,**l},open(f"raw/{l['k']}.json",'w'),ensure_ascii=False)
