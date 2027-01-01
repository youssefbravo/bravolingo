"""Second chance for texts record.py gave up on. Usage: python retry.py [ROUNDS]
Short words are spoken at the end of a German sentence and cut out at the pause.
Whisper must still hear the right text; only spellings that sound the same are allowed."""
import sys
rounds=int(sys.argv[1]) if len(sys.argv)>1 else 6
sys.argv=[sys.argv[0]]
src=open(__file__.replace("retry.py","record.py"),encoding="utf8").read()
exec(src[:src.index("for group in batches(todo,96):")])

SAME=[("einhundert","hundert"),("eintausend","tausend"),("co₂","co2"),("tōkyōter","tokioter"),("tōkyō","tokio"),("photo","foto"),
      ("studier'","studiere"),("ich hab ","ich habe "),("seh ich","sehe ich"),("versteh ich","verstehe ich"),("hat grad ","hat gerade "),("ich komm'","ich komme"),
      ("den zeh ","den c "),("mary","marie"),("würgt","würkt"),("sophia","sofia")]
WORD={"A, B, C, D, E, F, G":["abcdefg"],"H, I, J, K, L, M, N":["hijklmn"],"O, P, Q, R, S, T, U":["opqrstu"],"V, W, X, Y, Z":["vwxyz"],"der Zeh":["der c"],"leihen":["laien"],"nah":["na"],"ob":["opp"],"sie":["sieh"],"Seh ich anders.":["sehe ich anders"]}
def plain(t):
    t=words(t.lower())
    for a,b in SAME: t=t.replace(a,b)
    return t
def gap(t,heard): return min(dist(plain(x),plain(heard)) for x in [t]+WORD.get(t,[]))
LEAD=["Auf Deutsch sagt man: ","Das Wort heißt: ","Und jetzt noch einmal: ","Sprechen Sie bitte nach: "]
x=[t for t in T if not (OUT/f"{t['key']}.mp3").exists()]; n0=len(x); print(n0,"to retry",flush=True)
for r in range(rounds):
    best={}
    for b in by_length(sorted(x,key=lambda t:len(t["text"]))):
        lead=[LEAD[r%4] if len(t["text"])<16 else "" for t in b]
        ws=waves(m,tokens_batch(m,[l+say_text(t["text"]) for l,t in zip(lead,b)],cfg=[0.2,0.5,0.35][r%3],temp=0.6 if r<8 else 0.75,seed=9000+r))
        cand=[]
        for t,l,w in zip(b,lead,ws):
            seg=segments(w,gap=0.13 if l else 0.2)[:16]; L=len(key(t["text"])); ok=lambda d: L/24-0.1<=d<=L/6+0.9
            for i in (range(1,len(seg)) if l else range(min(1,len(seg)))):
                for j in range(i,min(len(seg),i+(2 if l else 16))):
                    if ok(seg[j][1]-seg[i][0]): cand.append((t,w[max(0,int((seg[i][0]-0.05)*24000)):int((seg[j][1]+0.13)*24000)]))
        for cb in batches(cand,24):
            for (t,w),(h,p) in zip(cb,ear.hear([c[1] for c in cb],limit=12+max(len(c[0]["text"]) for c in cb)//2)):
                L=len(t["text"])
                if gap(t["text"],h)>(0 if L<25 else 0.05) or p<(0.8 if L>=20 else 0.5): continue
                if t["key"] not in best or p>best[t["key"]][0]: best[t["key"]]=(p,w,h)
    for t in x:
        if t["key"] in best:
            _,w,h=best[t["key"]]; save((t["key"],m.watermarker.apply_watermark(w,sample_rate=24000))); print("ok",repr(t["text"]),"heard as",repr(h),flush=True)
    x=[t for t in x if t["key"] not in best]; print(f"{time.time()-t0:.0f}s round {r}: {len(x)} left",flush=True)
    if not x or time.time()-t0>480: break
print("still missing:"," | ".join(t["text"] for t in x))
