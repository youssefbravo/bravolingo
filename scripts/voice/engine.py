"""Bravolingo voice: Chatterbox speaks, Whisper checks and cuts after the last word."""
import os, sys, glob, re, time, unicodedata
from pathlib import Path
ROOT=Path(__file__).parent
os.environ["HF_HOME"]=str(ROOT/"models"); os.environ["HF_HUB_OFFLINE"]="1"; os.environ["TRANSFORMERS_VERBOSITY"]="error"
sys.stdout.reconfigure(encoding="utf8")
import warnings; warnings.filterwarnings("ignore")
import numpy as np, torch, librosa
torch.cuda.set_per_process_memory_fraction(0.8)  # never spill into slow shared memory
import torch.nn.functional as F
from safetensors.torch import load_file
from chatterbox.mtl_tts import ChatterboxMultilingualTTS as M, punc_norm, drop_invalid_tokens
from transformers import WhisperForConditionalGeneration, WhisperProcessor

snap=Path(glob.glob(str(ROOT/"models/hub/models--ResembleAI--chatterbox/snapshots/*"))[0])
def load_voice(v="v3"):
    m=M.from_local(snap,"cuda")
    if v=="v3": m.t3.load_state_dict(load_file(snap/"t3_mtl23ls_v3.safetensors")); m.t3.to("cuda").eval()
    r=m.t3.tfmr.rotary_emb; keep={k:v.clone() for k,v in r.named_buffers()}
    m.t3.tfmr.to(torch.bfloat16)
    for k,v in keep.items(): setattr(r,k,v)   # positions need full precision
    if hasattr(r,"original_inv_freq"): r.original_inv_freq=r.inv_freq
    torch.cuda.empty_cache()
    return m
def speak(m,text,cfg=0.5,temp=0.6,lang="de",seed=1,ex=0.5):
    torch.manual_seed(seed)
    t=m.tokenizer.text_to_tokens(punc_norm(text),language_id=lang).to("cuda")
    t=torch.cat([t,t]); t=F.pad(t,(1,0),value=m.t3.hp.start_text_token); t=F.pad(t,(0,1),value=m.t3.hp.stop_text_token)
    cap=min(1000,60+int(len(text)*3.2))   # 25 tokens a second: stops runaway speech
    with torch.inference_mode():
        s=m.t3.inference(t3_cond=m.conds.t3,text_tokens=t,max_new_tokens=cap,temperature=temp,cfg_weight=cfg,repetition_penalty=2.0,min_p=0.05,top_p=1.0)[0]
        s=drop_invalid_tokens(s).to("cuda"); s=s[s<6561]
        w,_=m.s3gen.inference(speech_tokens=s,ref_dict=m.conds.gen)
    return m.watermarker.apply_watermark(w.squeeze(0).cpu().numpy(),sample_rate=m.sr)
class Ear:
    def __init__(s):
        n="openai/whisper-large-v3-turbo"
        s.p=WhisperProcessor.from_pretrained(n); s.m=WhisperForConditionalGeneration.from_pretrained(n,dtype=torch.float16).to("cuda").eval()
        g=s.m.generation_config; s.langs=g.lang_to_id
    def hear(s,wavs,lang="de",limit=60):
        """[(text, end second of last word, P(German))] for 24 kHz clips"""
        x=[librosa.resample(w,orig_sr=24000,target_sr=16000) for w in wavs]
        f=s.p.feature_extractor(x,sampling_rate=16000,return_tensors="pt").input_features.to("cuda",torch.float16)
        with torch.inference_mode():
            enc=s.m.model.encoder(f)   # used twice: which language, and what was said
            lo=s.m(encoder_outputs=enc,decoder_input_ids=torch.full((len(x),1),50258,device="cuda")).logits[:,-1]
            ids=list(s.langs.values()); pr=lo[:,ids].float().softmax(-1); pd=pr[:,list(s.langs).index("<|de|>")].tolist()
            o=s.m.generate(encoder_outputs=enc,language=lang,task="transcribe",return_timestamps=False,max_new_tokens=limit)
        return [(t.strip(),p) for t,p in zip(s.p.batch_decode(o,skip_special_tokens=True),pd)]
def norm(t):
    t=unicodedata.normalize("NFC",t).lower().replace("ß","ss")
    return re.sub(r"[^a-zäöü0-9]+"," ",t).strip()
def cer(a,b):
    a,b=norm(a).replace(" ",""),norm(b).replace(" ","")
    p=list(range(len(b)+1))
    for i,c in enumerate(a,1):
        q=[i]
        for j,d in enumerate(b,1): q.append(min(p[j]+1,q[-1]+1,p[j-1]+(c!=d)))
        p=q
    return p[-1]/max(1,len(a))
def segments(w,sr=24000,gap=0.28,floor=-38):
    """spoken stretches (start,end) in seconds, split at pauses longer than gap"""
    h=240; e=np.sqrt(np.convolve(w**2,np.ones(480)/480,"same")[::h]+1e-12); db=20*np.log10(e/e.max()); on=db>floor
    out=[]; 
    for i,v in enumerate(on):
        if not v: continue
        t=i*h/sr
        if out and t-out[-1][1]<gap: out[-1][1]=t
        else: out.append([t,t])
    return [s for s in out if s[1]-s[0]>0.05]

@torch.inference_mode()
def tokens_batch(m,texts,cfg=0.2,temp=0.6,min_p=0.05,rep=2.0,seed=1,lang="de"):
    """Chatterbox's own sampling recipe, for many texts at once (left-padded)."""
    t3=m.t3; hp=t3.hp; dev="cuda"; torch.manual_seed(seed)
    t3.tfmr.config._attn_implementation="sdpa"
    cond=t3.prepare_conditioning(m.conds.t3); sos=torch.tensor([[hp.start_speech_token]],device=dev)
    bos=t3.speech_emb(sos)+t3.speech_pos_emb.get_fixed_embedding(0)
    rows=[]
    for t in texts:
        k=m.tokenizer.text_to_tokens(punc_norm(t),language_id=lang).to(dev)
        k=F.pad(F.pad(k,(1,0),value=hp.start_text_token),(0,1),value=hp.stop_text_token).long()
        e=t3.text_emb(k); pos=t3.text_pos_emb(k)
        init=t3.speech_emb(sos)+t3.speech_pos_emb(sos)
        for x in (e,torch.zeros_like(e)): rows.append(torch.cat([cond,x+pos,init,bos],1)[0])
    L=max(r.size(0) for r in rows); n=len(rows)
    emb=torch.stack([F.pad(r,(0,0,L-r.size(0),0)) for r in rows]); mask=torch.stack([torch.arange(L,device=dev)>=L-r.size(0) for r in rows]).long()
    pos=(mask.cumsum(-1)-1).clamp(min=0); B=len(texts)
    caps=torch.tensor([min(900,28+int(len(t)*2.4)) for t in texts],device=dev)
    gen=sos.expand(B,1).clone(); done=torch.zeros(B,dtype=torch.bool,device=dev)
    past=None
    for i in range(int(caps.max())):
        o=t3.tfmr(inputs_embeds=emb.to(torch.bfloat16),attention_mask=mask,position_ids=pos,past_key_values=past,use_cache=True,return_dict=True)
        past=o.past_key_values; lo=t3.speech_head(o.last_hidden_state[:,-1].float())
        c,u=lo[0::2],lo[1::2]; lo=c+cfg*(c-u)
        s=lo.gather(1,gen); lo=lo.scatter(1,gen,torch.where(s<0,s*rep,s/rep))/temp
        p=lo.softmax(-1); p=p.masked_fill(p<min_p*p.max(-1,keepdim=True).values,0)
        nx=torch.multinomial(p,1); done|=(caps<=i); nx=torch.where(done[:,None],hp.stop_speech_token,nx)
        gen=torch.cat([gen,nx],1); done|=nx[:,0]==hp.stop_speech_token
        if bool(done.all()): break
        emb=(t3.speech_emb(nx)+t3.speech_pos_emb.get_fixed_embedding(i+1)).repeat_interleave(2,0)
        mask=torch.cat([mask,mask.new_ones(n,1)],1); pos=mask.sum(-1,keepdim=True)-1
        if i%30==29: torch.cuda.empty_cache()   # the growing buffer fragments memory
    r=[]
    for g in gen[:,1:]:
        e=(g==hp.stop_speech_token).nonzero(); g=g[:int(e[0])] if len(e) else g
        r.append(g[g<6561])
    return r
@torch.inference_mode()
def wave(m,s):
    if len(s)<4: return np.zeros(2400,np.float32)
    w,_=m.s3gen.inference(speech_tokens=s,ref_dict=m.conds.gen); return w.squeeze(0).cpu().numpy()

def waves(m,toks,limit=420):
    """Many clips per pass: codes are joined, turned into sound once and split again (960 samples a code)."""
    out=[None]*len(toks); grp=[]; n=0
    def flush():
        nonlocal grp,n
        if not grp: return
        w=wave(m,torch.cat([toks[i] for i in grp])); at=0; per=len(w)/n
        for i in grp: k=len(toks[i]); out[i]=w[int(at*per):int((at+k)*per)]; at+=k
        grp=[]; n=0
    for i,t in enumerate(toks):
        if len(t)<4: out[i]=np.zeros(2400,np.float32); continue
        if n+len(t)>limit: flush()
        grp.append(i); n+=len(t)
    flush(); return out
