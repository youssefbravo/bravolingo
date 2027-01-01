"""Records texts.json with Chatterbox. Whisper checks each take: a clip is kept only
if it is heard as exactly the right text. Can be stopped and started again.
Usage: python record.py [--until BUNDLE_PREFIX] [--seconds N]   (needs engine.py next to it)"""
import argparse, json, subprocess
from concurrent.futures import ThreadPoolExecutor
from engine import *

ap=argparse.ArgumentParser(); ap.add_argument("--until"); ap.add_argument("--seconds",type=float,default=1e9); A=ap.parse_args()
OUT=ROOT/"clips"; OUT.mkdir(exist_ok=True); FAIL=ROOT/"failed.json"; t0=time.time()
E1="null ein zwei drei vier fünf sechs sieben acht neun zehn elf zwölf dreizehn vierzehn fünfzehn sechzehn siebzehn achtzehn neunzehn".split()
E10="- - zwanzig dreißig vierzig fünfzig sechzig siebzig achtzig neunzig".split()
def num(n,end=True):
    if n==1 and end: return "eins"
    if n<20: return E1[n]
    if n<100: return (E1[n%10]+"und" if n%10 else "")+E10[n//10]
    if 1100<=n<2000: return E1[n//100]+"hundert"+(num(n%100) if n%100 else "")
    if n<1000: return E1[n//100]+"hundert"+(num(n%100) if n%100 else "")
    if n<1000000: return num(n//1000,False)+"tausend"+(num(n%1000) if n%1000 else "")
    return str(n)
def ordinal(n):
    return {1:"erst",3:"dritt",7:"siebt",8:"acht"}.get(n) or num(n)+("t" if n<20 else "st")
def words(t):
    t=re.sub(r"\b(\d{1,2})\. ?(?=[A-ZÄÖÜ][a-zäöü])",lambda m:ordinal(int(m[1]))+"en ",t)   # "am 20. Juni"
    t=re.sub(r"(\d{1,2})[:.](\d\d)(?= Uhr)",lambda m:num(int(m[1]),False)+" Uhr "+(num(int(m[2])) if int(m[2]) else ""),t)
    t=re.sub(r"(\d)\.(\d{3})\b",r"\1\2",t).replace("Uhr  Uhr","Uhr")
    t=re.sub(r" Uhr (\S+) Uhr\b",r" Uhr \1",t).replace("%"," Prozent").replace("€"," Euro")
    return re.sub(r"\d+",lambda m:num(int(m[0])),t)
def say_text(t):
    t=words(t).replace("...",",").replace("…",",").replace("(","").replace(")","").replace("/",", ").replace("„","").replace("“","").replace('"',"")
    t=re.sub(r"[,:]\s*([.!?])",r"\1",re.sub(r"\s+"," ",t)).strip(" ,:")
    return t if t[-1] in ".!?" else t+"."
key=lambda t: re.sub(r"(.)\1",r"\1",norm(words(t)).replace(" ",""))
def dist(a,b):
    a,b=key(a),key(b); p=list(range(len(b)+1))
    for i,c in enumerate(a,1):
        q=[i]
        for j,d in enumerate(b,1): q.append(min(p[j]+1,q[-1]+1,p[j-1]+(c!=d)))
        p=q
    return p[-1]/max(1,len(a))
def save(job):
    k,w=job; n=len(w); w=w.copy(); a,b=min(240,n),min(960,n)
    w[:a]*=np.linspace(0,1,a); w[-b:]*=np.linspace(1,0,b)
    act=w[np.abs(w)>0.05*np.abs(w).max()]; w=w*(0.12/(np.sqrt((act**2).mean())+1e-9)); w=np.clip(w/max(1,np.abs(w).max()/0.95),-1,1)
    w=np.concatenate([np.zeros(720),w,np.zeros(1200)]).astype(np.float32); tmp=OUT/f"{k}.part"
    subprocess.run(["ffmpeg","-v","error","-y","-f","f32le","-ar","24000","-ac","1","-i","-","-c:a","libmp3lame","-b:a","32k","-f","mp3",str(tmp)],input=w.tobytes(),check=True)
    os.replace(tmp,OUT/f"{k}.mp3")

T=json.load(open(ROOT/"texts.json",encoding="utf8"))
if A.until: T=T[:max(i for i,t in enumerate(T) if t["bundle"].startswith(A.until))+1]
fail=json.load(open(FAIL)) if FAIL.exists() else {}
todo=[t for t in T if not (OUT/f"{t['key']}.mp3").exists() and fail.get(t["key"],0)<8]
print(f"{len(T)} texts, {len(todo)} to record",flush=True)
m=load_voice(); ear=Ear(); pool=ThreadPoolExecutor(4); done=0; ds=0.0
def batches(x,n): return [x[i:i+n] for i in range(0,len(x),n)]
def by_length(x,room=1400):
    """Sorted texts in batches that fit the graphics memory: long sentences in smaller ones"""
    out=[]
    for t in x:
        if out and len(out[-1])<24 and (len(out[-1])+1)*max(len(t["text"]),len(out[-1][-1]["text"]))<=room: out[-1].append(t)
        else: out.append([t])
    return out
def attempt(ts,round):
    """best checked take per key"""
    ts=sorted(ts,key=lambda t:len(t["text"])); best={}
    for b in by_length(ts):
        tk=tokens_batch(m,[say_text(t["text"]) for t in b],cfg=0.2 if round%2==0 else 0.35,temp=0.6 if round<4 else 0.75,seed=1000*round+len(b[0]["text"])+sum(map(ord,b[0]["key"])))
        cand=[]
        for t,w in zip(b,waves(m,tk)):
            seg=segments(w,gap=0.13 if len(t["text"])<25 else 0.2)[:16]
            if not seg: continue
            st=[0]+([1] if len(seg)>1 and seg[0][1]-seg[0][0]<0.35 else [])
            for i in st:
                for j in range(i,len(seg)):
                    d=seg[j][1]-seg[i][0]; n=len(key(t["text"]))
                    if n/24-0.1<=d<=n/6+0.9: cand.append((t,w[max(0,int((seg[i][0]-0.05)*24000)):int((seg[j][1]+0.13)*24000)],d))
        for cb in batches(cand,24):
            for (t,w,d),(txt,pde) in zip(cb,ear.hear([c[1] for c in cb],limit=10+max(len(c[0]["text"]) for c in cb)//2)):
                e=dist(t["text"],txt); L=len(t["text"])
                if e>(0.0 if L<25 else 0.05 if round>1 else 0.02 if L>=80 else 0.0): continue
                if L>=20 and pde<0.8: continue
                sc=e*10+(1-pde)*(1 if L>=12 else 0.2)+d*0.05   # exact, German, no tail
                if t["key"] not in best or sc<best[t["key"]][0]: best[t["key"]]=(sc,w)
    return best
for group in batches(todo,96):
    left=group
    for r in range(3):  # what is left goes to retry.py
        if not left or time.time()-t0>A.seconds: break
        got=attempt(left,r+(fail.get(left[0]["key"],0)))
        jobs=[(k,m.watermarker.apply_watermark(w,sample_rate=24000)) for k,(_,w) in got.items()]
        list(pool.map(save,jobs)); done+=len(jobs); ds+=sum(len(j[1]) for j in jobs)/24000
        left=[t for t in left if t["key"] not in got]
        print(f"{time.time()-t0:.0f}s done {done}/{len(todo)} ({ds/60:.0f} min audio), round {r}: {len(got)} ok, {len(left)} left {[t['text'][:30] for t in left[:5]]}",flush=True)
    if time.time()-t0>A.seconds: break
    for t in left: fail[t["key"]]=fail.get(t["key"],0)+8
    json.dump(fail,open(FAIL,"w"))
print("paused" if time.time()-t0>A.seconds else "finished",flush=True)
