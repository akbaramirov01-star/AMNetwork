"""python3 build.py filmdir workdir [plan|audio|video|all] : assembles a dialogue film (1080p, 24 fps).
filmdir holds script.py (lines) and edit.py (which shot goes where, titles, ambience per place)."""
import sys,os,re,json,subprocess,hashlib,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw,ImageFont,ImageFilter
sys.path.insert(0,os.path.abspath(sys.argv[1]))
from script import ALL,ORDER
from edit import *
W=sys.argv[2];MODE=sys.argv[3] if len(sys.argv)>3 else "plan"
FPS=24;SR=48000;OW,OH=1920,1080
FD=W+"/../sg/fonts/Montserrat-%d.ttf";font=lambda w,s:ImageFont.truetype(FD%w,s)
WD={}
for k in range(1,10):
    if os.path.exists(f"{W}/w{k}.json"): WD.update(json.load(open(f"{W}/w{k}.json")))
sh=lambda c:subprocess.run(c,check=True)
def pcm(p,sr=SR,ch=2,af=None):
    c=["ffmpeg","-v","error","-i",p]+(["-af",af] if af else [])+["-ac",str(ch),"-ar",str(sr),"-f","f32le","-"]
    return np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout,np.float32).reshape(-1,ch).copy()
def vdur(p): return float(subprocess.run(["ffprobe","-v","error","-select_streams","v","-show_entries","stream=duration","-of","csv=p=0",p],capture_output=True,text=True).stdout.strip().strip(','))
VP=lambda i:f"{W}/v/{i}.mp4"
norm=lambda s:re.sub(r"[^a-z0-9]","",s.lower())
def at(i,phrase):
    """start time of a phrase in the spoken line"""
    w=[norm(x[0]) for x in WD[str(i)]];p=[norm(x) for x in phrase.split()]
    for k in range(len(w)-len(p)+1):
        if w[k:k+len(p)]==p: return WD[str(i)][k][1]
    raise SystemExit(f"phrase not heard: {i} {phrase} in {w}")
def window(i):
    a=pcm(VP(i),16000,1)[:,0];n=320;e=20*np.log10(np.sqrt((a[:len(a)//n*n].reshape(-1,n)**2).mean(1))+1e-6)
    on=np.where(e>np.percentile(e,95)-26)[0]*0.02;w=WD[str(i)]
    s=max(on[0],w[0][2]-1.2);
    if i in SKIP: s=max(0,at(i,SKIP[i])-0.02)
    if i in START: s=START[i]
    t=min(max(on[-1]+0.02,w[-1][1]+0.2),w[-1][2]+0.5)
    return s,t
def speech(p):
    """start and end of the voice in a clean voice file"""
    a=pcm(p,16000,1)[:,0];n=320;e=20*np.log10(np.sqrt((a[:len(a)//n*n].reshape(-1,n)**2).mean(1))+1e-6);on=np.where(e>np.percentile(e,95)-30)[0]*0.02;return max(0,on[0]-0.04),on[-1]+0.08
PLACE={l:ALL[l][2] for l in ALL}
S=[];A=[];SUB=[];BED=[];T=0.0   # video segments, audio events, subtitles, bed blocks
fr=lambda t:round(t*FPS)
def seg(src,ss,dur,zoom=1.0,cap="",title="",soft=False):
    global T
    n=fr(T+dur)-fr(T)
    if n<=0: return
    S.append(dict(src=src,ss=round(ss,3),n=n,z=zoom,cap=cap,title=title,soft=soft));T=T+dur
def bed(place,t0,t1,on=True):
    if BED and BED[-1][0]==(place if on else None): BED[-1][2]=t1
    else: BED.append([place if on else None,t0,t1])
def cuts(i,a,b):
    """cut points inside a talking window: word gaps, pieces of 2-4.4 s"""
    w=[x for x in WD[str(i)] if a<x[1]<b];out=[a]
    while b-out[-1]>4.6:
        c=[(x[1]-p[2]+(0.25 if p[0][-1:] in ".,?!" else 0),x[1]-0.04) for p,x in zip(w,w[1:]) if 1.9<x[1]-out[-1]<4.4 and b-x[1]>1.3]
        if not c: break
        out.append(max(c)[1])
    return out+[b]
def talk(i,a,b,cap):
    p=cuts(i,a,b)
    for k,(x,y) in enumerate(zip(p,p[1:])): 
        talk.k+=1; seg(VP(i),x,y-x,(1.0,1.17)[talk.k%2] if len(p)>2 else 1.0,cap)
talk.k=0
def voice(t,p,ss,dur,who): A.append(dict(kind="voice",t=t,p=p,ss=ss,dur=dur,who=who))
def sound(t,p,ss,dur): A.append(dict(kind="shot",t=t,p=p,ss=ss,dur=dur))
def subs(i,t,a,b,txt=None,words=None):
    txt=re.sub(r"\s+"," ",re.sub(r"\[.*?\]\s*","",txt or ALL[i][3])).replace("A M network dot I O, slash Quran","amnetwork.io/quran").replace("A M network dot I O","amnetwork.io")
    txt=txt.replace("In... shaa... Allah","In shaa Allah")
    P=[];cur=""
    for w in txt.split():
        if cur and (len(cur)+len(w)>72 or (len(cur)>28 and cur[-1] in ".?!:")): P.append(cur);cur=w
        else: cur=(cur+" "+w).strip()
    P.append(cur);tot=sum(map(len,P));c=0
    for q in P: SUB.append((t+(b-a)*c/tot,t+(b-a)*(c+len(q))/tot,q));c+=len(q)
def srcshot(s,ss,d,cap,first=True):
    seg(VP(s),ss,d,1.0,cap,TITLE.get(s,"") if first else "",True)
PRE,POST=0.14,0.46
def after(L,pl,cap):
    for s,ss,d in L:
        t1=T; seg(VP(s),ss,min(d,vdur(VP(s))-ss-0.04),1.0,cap if s<2000 else "",TITLE.get(s,""),s not in HARD); sound(t1,VP(s),ss,T-t1)
        bed(SHOTBED.get(s,pl),t1,T,s not in NOBED)
def line(i):
    global T
    _,who,pl,_,cap=ALL[i];after(BEFORE.get(i,[]),pl,"");t0=T
    if i in CARD:   # voice over the site screen
        c,ss,lead,tail,pl=CARD[i];v=f"{W}/vo/{i}.mp3";x,y=speech(v);voice(T+lead,v,x,y-x,who);subs(i,T+lead,0,y-x);seg(VP(c),ss,lead+y-x+tail,soft=True);bed(pl,t0,T);after(AFTER.get(i,[]),pl,cap);return
    a,b=window(i);a0=a;a=max(0,a-PRE);b2=min(vdur(VP(i))-0.04,b+POST)
    if i in CLEAN:  # a name or a word came out wrong in the clip: same line from the clean voice file
        v=f"{W}/vo/{i}.mp3";x,y=speech(v);b=a0+y-x;b2=min(vdur(VP(i))-0.04,b+POST);voice(T+a0-a,v,x,y-x,who)
    else: voice(T,VP(i),a,b2-a,who)
    subs(i,T+PRE,a+PRE,b)
    if i in OVER:
        s,ph,d,tail,back=OVER[i];p=at(i,ph)-0.05
        if d is None: d=(at(i,back)-0.05 if back else b)+(tail+0.7 if tail>1.5 else tail)-p
        L=vdur(VP(s))-0.05
        d=min(d,L)
        if p>a+0.3: talk(i,a,p,cap); bed(pl,t0,T)
        else: d+=max(0,p-a); d=min(d,L); p=a
        t1=T; srcshot(s,0,d,cap); sound(t1,VP(s),S[-1]["ss"],d)
        bed(SHOTBED.get(s,pl),t1,T,s not in NOBED)
        r=p+d
        if r<b-0.25: t1=T; talk(i,r,b2,cap); bed(pl,t1,T)
    else: talk(i,a,b2,cap); bed(pl,t0,T)
    after(AFTER.get(i,[]),pl,cap)
def plan():
    for i in ORDER: line(i)
# ---------- sound ----------
def level(x,target,amount=0.6,win=0.25):
    """evens out a sound so it never drops to silence, then sets its average level (dBFS)"""
    n=int(win*SR);m=(x**2).mean(1);c=np.convolve(m,np.ones(n)/n,"same") if len(m)<n*3 else np.concatenate([[0],np.cumsum(m)])
    if len(m)>=n*3:
        i0=np.clip(np.arange(len(m))-n//2,0,len(m));i1=np.clip(i0+n,0,len(m));c=(c[i1]-c[i0])/np.maximum(1,i1-i0)
    e=np.sqrt(np.maximum(c,1e-9));r=np.sqrt(m.mean()+1e-12);g=np.clip((r/e)**amount,0.25,12)
    y=x*g[:,None];y*=10**(target/20)/np.sqrt((y**2).mean()+1e-12);return np.tanh(y*1.1)/1.1
def ramp(x,i,o):
    i=min(int(i*SR),len(x)//2);o=min(int(o*SR),len(x)//2)
    if i: x[:i]*=np.sin(np.linspace(0,np.pi/2,i))[:,None]
    if o: x[-o:]*=np.cos(np.linspace(0,np.pi/2,o))[:,None]
    return x
def audio():
    N=int((T+0.1)*SR);voc=np.zeros((N,2),np.float32);sho=voc.copy();bd=voc.copy();act=np.zeros(N,np.float32)
    def put(buf,t,x):
        k=int(t*SR);x=x[:N-k];buf[k:k+len(x)]+=x
    def load(a):
        af="rubberband=pitch=1.1225:formant=preserved" if a["who"]=="M" else None
        x=pcm(a["p"],SR,2,af)[int(a["ss"]*SR):int((a["ss"]+a["dur"])*SR)];m=x.mean(1);n=960;e=np.sqrt((m[:len(m)//n*n].reshape(-1,n)**2).mean(1));on=e>np.percentile(e,95)*0.12
        g=10**(-18.5/20)/np.sqrt((e[on]**2).mean());y=np.stack([m,m],1)*g;return ramp(np.tanh(y*1.05)/1.05,0.04,0.12)
    v=[a for a in A if a["kind"]=="voice"];s=[a for a in A if a["kind"]=="shot" and int(os.path.basename(a["p"])[:-4]) not in MUTE]
    with ThreadPoolExecutor(4) as e:
        for a,x in zip(v,e.map(load,v)): put(voc,a["t"],x);k=int(a["t"]*SR);act[k:k+len(x)]=1
        def ls(a):
            i=int(os.path.basename(a["p"])[:-4]);p={k:f"{W}/amb/{v}.mp3" for k,v in REPL.items()}.get(i,a["p"])
            x=pcm(p,af="highpass=f=150,highpass=f=150" if i in HP else None)[int(a["ss"]*SR):int((a["ss"]+a["dur"]+0.3)*SR)];return ramp(level(x,-18.5),0.12,0.3)
        for a,x in zip(s,e.map(ls,s)): put(sho,a["t"]-0.06 if a["t"]>0.1 else 0,x)
    lib={k:level(pcm(f"{W}/amb/{k}.mp3",af="highpass=f=150,highpass=f=150"),-20,0.7,0.4)[int(.3*SR):int(19.6*SR)] for v_ in BEDS.values() for k in v_}
    cnt={k:0 for k in BEDS};X=1.5
    for pl,t0,t1 in BED:
        if not pl: continue
        t=max(0,t0-0.25);end=t1+0.35
        while t<end-0.05:
            k=BEDS[pl][cnt[pl]%len(BEDS[pl])];cnt[pl]+=1;x=lib[k];off=0 if end-t>8 else (cnt[pl]*4*SR)%max(1,len(x)-int(8.5*SR))
            x=x[off:off+int((end-t)*SR)].copy();last=t+len(x)/SR>=end-0.05
            put(bd,t,10**(BOOST.get(pl,0)/20)*ramp(x,0.35 if t<=t0 else X,0.35 if last else X));t+=len(x)/SR-(0 if last else X)
    n=int(0.3*SR);c=np.concatenate([[0],np.cumsum(act,dtype=np.float64)]);i0=np.clip(np.arange(N)-n//2,0,N);i1=np.clip(i0+n,0,N);d=(c[i1]-c[i0])/np.maximum(1,i1-i0)
    mix=voc+bd*(10**((-(2+9.5*d)+(3-1.5*d)*np.clip((10-np.arange(N)/SR)/4,0,1))/20))[:,None]+sho*(10**(-(0+12*d)/20))[:,None]
    if os.environ.get('STEMS'): np.savez(W+'/b/stems.npz',**{k:q[::3].mean(1).astype(np.float16) for k,q in dict(voc=voc,bd=bd,sho=sho).items()},d=d[::3].astype(np.float16))
    fo=int(1.2*SR);mix[-fo:]*=np.linspace(1,0.0,fo)[:,None]**0.5
    p=subprocess.Popen(["ffmpeg","-v","error","-y","-f","f32le","-ar",str(SR),"-ac","2","-i","-","-af","highpass=f=45,loudnorm=I=-15.5:TP=-1.5:LRA=9,aresample=48000","-c:a","pcm_s16le",W+"/b/mix.wav"],stdin=subprocess.PIPE)
    p.communicate(mix.astype(np.float32).tobytes())
    y=pcm(W+"/b/mix.wav",16000,1)[:,0];k=8000;e=20*np.log10(np.sqrt((y[:len(y)//k*k].reshape(-1,k)**2).mean(1))+1e-7)
    print("quietest half seconds:",[(round(j/2,1),round(float(e[j]),1)) for j in np.argsort(e)[:8]],"below -38:",int((e[:-3]<-38).sum()))
# ---------- picture ----------
def overlay(cap,title,label=True):
    p=f"{W}/b/ov_{hashlib.md5((cap+'|'+title+str(label)).encode()).hexdigest()[:10]}.png"
    if os.path.exists(p): return p
    im=Image.new("RGBA",(OW,OH),(0,0,0,0));d=ImageDraw.Draw(im)
    if label:
        f=font(800,22);t="Not a fatwa · AI-animated";d.text((OW-d.textlength(t,font=f)-34,26),t,font=f,fill=(255,255,255,165))
    if cap:
        f=font(800,31);w=d.textlength(cap,font=f);d.rounded_rectangle([52,OH-108,52+w+48,OH-46],14,fill=(0,0,0,170));d.rectangle([52,OH-108,58,OH-46],fill=(214,172,80,255));d.text((78,OH-97),cap,font=f,fill=(255,255,255,240))
    if title:
        z=84
        while d.textlength(title,font=font(900,z))>OW-240: z-=4
        f=font(900,z);w=d.textlength(title,font=f);s=Image.new("RGBA",(OW,OH),(0,0,0,0));ImageDraw.Draw(s).text(((OW-w)/2+4,134),title,font=f,fill=(0,0,0,230));s=s.filter(ImageFilter.GaussianBlur(7))
        im=Image.alpha_composite(s,im);ImageDraw.Draw(im).text(((OW-w)/2,130),title,font=f,fill=(246,208,122,255))
    im.save(p);return p
def crop(z): return "" if z==1 else f"crop=iw/{z}:ih/{z}:(iw-iw/{z})/2:(ih-ih/{z})*0.3,"
def render(k):
    s=S[k];o=f"{W}/b/s{k:03d}.mp4";key=json.dumps([s,S[k-1] if s["soft"] and k else 0]);kp=o+".key"
    if os.path.exists(o) and os.path.exists(kp) and open(kp).read()==key: return
    base=overlay(s["cap"],"",s["src"] not in [VP(c) for c in NOLABEL]);sc=f"scale={OW}:{OH}:flags=lanczos,unsharp=5:5:0.5:3:3:0"
    c=["ffmpeg","-v","error","-y","-threads","2","-ss",str(s["ss"]),"-i",s["src"],"-loop","1","-framerate","24","-i",base]
    fl=f"[0:v]fps={FPS},{crop(s['z'])}{sc},tpad=stop_mode=clone:stop=-1,format=yuv420p,setpts=N/{FPS}/TB[v]";cur="[v]";n=2
    if s["soft"] and k:
        q=S[k-1];c+=["-ss",str(max(0,min(q["ss"]+q["n"]/FPS,vdur(q["src"])-0.12))),"-i",q["src"]]
        fl+=f";[{n}:v]fps={FPS},{crop(q['z'])}{sc},tpad=stop_mode=clone:stop=-1,format=yuv420p,setpts=N/{FPS}/TB[p];[v]format=yuva420p,fade=t=in:st=0:d=0.3:alpha=1[vf];[p][vf]overlay=0:0:format=yuv420[v2]";cur="[v2]";n+=1
    fl+=f";{cur}[1:v]overlay=0:0:format=yuv420[v3]";cur="[v3]"
    if s["title"]:
        c+=["-loop","1","-framerate","24","-i",overlay("",s["title"],False)];D=s["n"]/FPS
        fl+=f";[{n}:v]format=rgba,fade=t=in:st=0.35:d=0.3:alpha=1,fade=t=out:st={max(1,D-0.45):.2f}:d=0.35:alpha=1[t];{cur}[t]overlay=0:'max(0,18-60*(t-0.35))':format=yuv420[v4]";cur="[v4]"
    c+=["-filter_complex",fl,"-map",cur,"-frames:v",str(s["n"]),"-r",str(FPS),"-c:v","libx264","-preset","veryfast","-crf","18","-pix_fmt","yuv420p","-g","48","-video_track_timescale","12288",o]
    sh(c);open(kp,"w").write(key)
def srt():
    f=lambda t:"%02d:%02d:%02d,%03d"%(t//3600,t//60%60,t%60,round(t%1*1000)%1000)
    open(W+"/b/film.srt","w").write("\n".join(f"{k}\n{f(a)} --> {f(b)}\n{q}\n" for k,(a,b,q) in enumerate(SUB,1)))
if __name__=="__main__":
    os.makedirs(W+"/b",exist_ok=True);plan();srt()
    used=[(s["src"],s["ss"]) for s in S];print("length %d:%02d"%(T//60,T%60),"segments",len(S),"longest shot %.1f s"%max(s["n"]/FPS for s in S),"average %.1f s"%(T/len(S)))
    json.dump(dict(S=S,A=A,BED=BED,T=T),open(W+"/b/plan.json","w"))
    if MODE in("audio","all"): audio()
    if MODE in("video","all"):
        with ThreadPoolExecutor(4) as e: list(e.map(render,range(len(S))))
        open(W+"/b/list.txt","w").write("".join(f"file 's{k:03d}.mp4'\n" for k in range(len(S))))
        sh(["ffmpeg","-v","error","-y","-f","concat","-safe","0","-i",W+"/b/list.txt","-i",W+"/b/mix.wav","-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","256k","-shortest","-movflags","+faststart",W+f"/b/{NAME}.mp4"])
