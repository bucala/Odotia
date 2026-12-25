"""Slovenská syntéza (Supertonic 3) a kontrola rozpoznávačom (Whisper small), oboje cez sherpa-onnx. Modely: github.com/k2-fsa/sherpa-onnx, vydania tts-models a asr-models."""
import sherpa_onnx as s,numpy as np,re,unicodedata,glob
D=glob.glob('sherpa-onnx-super*')[0]+'/'
def tts(th=1):
    m=s.OfflineTtsSupertonicModelConfig(duration_predictor=D+'duration_predictor.int8.onnx',text_encoder=D+'text_encoder.int8.onnx',vector_estimator=D+'vector_estimator.int8.onnx',vocoder=D+'vocoder.int8.onnx',tts_json=D+'tts.json',unicode_indexer=D+'unicode_indexer.bin',voice_style=D+'voice.bin')
    return s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(supertonic=m,num_threads=th)))
def say(t,text,sid,speed=1.0,steps=10):
    g=s.GenerationConfig(); g.sid=sid; g.speed=speed; g.num_steps=steps; g.extra={'lang':'sk'}
    o=t.generate(text,g); return np.array(o.samples,dtype=np.float32),o.sample_rate
def asr(th=1): return s.OfflineRecognizer.from_whisper(encoder='wh/sherpa-onnx-whisper-small/small-encoder.int8.onnx',decoder='wh/sherpa-onnx-whisper-small/small-decoder.int8.onnx',tokens='wh/sherpa-onnx-whisper-small/small-tokens.txt',language='sk',task='transcribe',num_threads=th)
def hear(r,x,sr): st=r.create_stream(); st.accept_waveform(sr,x); r.decode_stream(st); return st.result.text.strip()
def norm(t): return re.sub(r'[^a-z0-9]','',''.join(c for c in unicodedata.normalize('NFD',t.lower()) if not unicodedata.combining(c)))
def cer(a,b):
    a,b=norm(a),norm(b); p=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        q=[i]
        for j,y in enumerate(b,1): q.append(min(p[j]+1,q[-1]+1,p[j-1]+(x!=y)))
        p=q
    return p[-1]/max(1,len(a))
def f0(x,sr):
    v=[];n=int(sr*.04)
    for i in range(0,len(x)-n,n):
        w=x[i:i+n]
        if np.sqrt((w**2).mean())<.03: continue
        a=np.correlate(w,w,'full')[n-1:]; lo,hi=int(sr/400),int(sr/60); k=lo+a[lo:hi].argmax()
        if a[k]>.4*a[0]: v.append(sr/k)
    return float(np.median(v)) if v else 0
