"""python3 build.py workdir [plan|audio|video|all] : assembles the Dajjal film (1080p, 24 fps)."""
import sys,os,re,json,subprocess,hashlib,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw,ImageFont,ImageFilter
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from script import ALL,ORDER
W=sys.argv[1];MODE=sys.argv[2] if len(sys.argv)>2 else "plan"
FPS=24;SR=48000;OW,OH=1920,1080
FD=W+"/../sg/fonts/Montserrat-%d.ttf";font=lambda w,s:ImageFont.truetype(FD%w,s)
WD={}
for f in ("w1.json","w2.json","w3.json"): 
    if os.path.exists(f"{W}/{f}"): WD.update(json.load(open(f"{W}/{f}")))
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
    t=min(max(on[-1]+0.02,w[-1][1]+0.2),w[-1][2]+0.5)
    return s,t
# lines whose first word is cut away
SKIP={4:"that man",34:"there are"}
# story picture while the voice goes on: line -> (shot, start phrase, seconds or None = to the end of the line, tail after the voice)
OVER={7:(3007,"no lights",None,0,"and i"),9:(1009,"every single one",None,1.2,None),11:(1011,"hiding among",None,2.6,None),104:(3104,"nobody asks",None,1.6,None),
105:(1105,"between syria",5.2,0,None),107:(1107,"and if i",None,1.0,None),17:(1017,"and people",None,2.6,None),19:(1019,"and his garden",None,3.0,None),
110:(1110,"one looks",6.4,0,None),112:(3112,"more than",None,2.4,None),21:(3021,"the great",None,2.8,None),23:(1023,"but the first",5.4,0,None),
25:(3025,"they asked",None,2.0,None),26:(3026,"even on",None,1.0,None),28:(1028,"town after",None,3.0,None),37:(1037,"and those",None,1.6,None),
39:(1039,"dry up",3.6,0,None),113:(1113,"and the treasures",None,2.2,None),50:(3050,"a man",4.6,0,None),57:(1057,"angels stand",None,2.6,None),
65:(1065,"taught us",None,0.6,None),69:(1069,"the lights are",None,3.0,None),71:(3071,"one day",4.4,0,None)}
# shots after a line, full native sound: line -> [(shot, start, seconds)]
AFTER={2:[(1002,0,9)],4:[(1004,0,9)],101:[(1101,0.2,9)],6:[(1006,0,9)],102:[(2102,1.0,9)],24:[(1024,0,9)],30:[(1030,0,9),(2030,0,9)],
41:[(1041,0.5,9)],42:[(2042,0,9)],43:[(1043,0,9)],50:[(1050,0,9)],54:[(1054,0,9)]}
CITY={1002,1004,1101,1006,2102,1030,2030,1041,2042,1043,3104}
TITLE={1009:"EVERY PROPHET WARNED HIS PEOPLE",1105:"“STAY FIRM”",1017:"HIS GARDEN…",1019:"…IS FIRE",1110:"TWO RIVERS",1023:"A DAY LIKE A YEAR",1028:"LIKE A CLOUD DRIVEN BY WIND",
1037:"HE BRINGS RAIN…",1039:"…AND DROUGHT",1113:"THE TREASURES FOLLOW HIM",3050:"STAY FAR AWAY",1057:"MAKKAH & MADINAH ARE GUARDED",3025:"HOW DO WE PRAY?",1068:"ISA, PEACE BE UPON HIM",3021:"THE GREAT DECEIVER"}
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
    if i==4: txt=txt.replace("Baba... that","That")
    if i==34: txt="There are old people on this street. There are children. Sell it at the real price."
    P=[];cur=""
    for w in txt.split():
        if cur and (len(cur)+len(w)>72 or (len(cur)>28 and cur[-1] in ".?!:")): P.append(cur);cur=w
        else: cur=(cur+" "+w).strip()
    P.append(cur);tot=sum(map(len,P));c=0
    for q in P: SUB.append((t+(b-a)*c/tot,t+(b-a)*(c+len(q))/tot,q));c+=len(q)
def srcshot(s,ss,d,cap,first=True):
    seg(VP(s),ss,d,1.0,cap,TITLE.get(s,"") if first else "",True)
PRE,POST=0.14,0.46
def line(i):
    global T
    _,who,pl,_,cap=ALL[i];t0=T;a,b=window(i);a=max(0,a-PRE);b2=min(vdur(VP(i))-0.04,b+POST)
    voice(T,VP(i),a,b2-a,who);subs(i,T+PRE,a+PRE,b)
    if i in OVER:
        s,ph,d,tail,back=OVER[i];p=at(i,ph)-0.05
        if d is None: d=(at(i,back)-0.05 if back else b)+(tail+0.7 if tail>1.5 else tail)-p
        L=vdur(VP(s))-0.05
        d=min(d,L)
        if p>a+0.3: talk(i,a,p,cap); bed(pl,t0,T)
        else: d+=max(0,p-a); d=min(d,L); p=a
        t1=T; srcshot(s,L-d if s in(1019,) and d<L else 0,d,cap); sound(t1,VP(s),S[-1]["ss"],d)
        bed(pl,t1,T,s in CITY)
        r=p+d
        if r<b-0.25: t1=T; talk(i,r,b2,cap); bed(pl,t1,T)
    else: talk(i,a,b2,cap); bed(pl,t0,T)
    for s,ss,d in AFTER.get(i,[]):
        t1=T; seg(VP(s),ss,min(d,vdur(VP(s))-ss-0.04),1.0,cap if s<2000 else "",TITLE.get(s,""),s not in(1002,2030)); sound(t1,VP(s),ss,T-t1)
        pl2={2:"dark",30:"shop",41:"well"}.get(i,pl) if s!=1030 else pl
        bed(pl2,t1,T,s in CITY)
adur=lambda p:len(pcm(p,16000,1))/16000
def plan():
    global T
    for i in ORDER:
        if i==68:   # clean voice while the story is on screen, face for the last words
            v=f"{W}/vo/68.mp3";e=json.load(open(f"{W}/vo68.json"));cap=ALL[68][4];t1=T
            voice(T,v,0,e["cut"],"H");seg(VP(9068),0,e["cut"],1.0,cap,TITLE[1068],True);sound(t1,VP(9068),0,T-t1);bed("roof",t1,T,False)
            a=at(68,"he will catch")-0.06;_,b=window(68);b2=min(vdur(VP(68))-0.04,b+0.6);t2=T
            SUB.append((t1,t1+3.4,"Isa, the son of Maryam, peace be upon him."));SUB.append((t1+3.5,T-0.2,"Allah will send him down by the white minaret, east of Damascus."))
            voice(T,VP(68),a,b2-a,"H");SUB.append((T,T+b-a,"He will catch the Dajjal at the gate of Ludd. And it will be over."))
            talk(68,a,b2,cap);bed("roof",t2,T);continue
        if i==63:
            a,_=window(63);a=max(0,a-PRE);p=at(63,"surah")-0.08;t0=T
            voice(T,VP(63),a,p-a,"Y");SUB.append((T+PRE,T+p-a,"I saved it! On amnetwork.io, in the Quran."));talk(63,a,p,"")
            e=json.load(open(f"{W}/vo63.json"));voice(T,f"{W}/vo/63.mp3",e["ss"],e["dur"],"Y");SUB.append((T,T+e["dur"],"Surah Al-Kahf, offline. Look… it opens!"))
            seg(VP(9001),0,4.4,soft=True);bed("roof",t0,T);continue
        line(i)
        if i==64:
            t0=T;d=adur(f"{W}/vo/201.mp3");voice(T+0.3,f"{W}/vo/201.mp3",0,d,"Y")
            SUB.append((T+0.3,T+0.3+d*0.62,"All praise is due to Allah, who has sent down upon His servant the Book,"));SUB.append((T+0.3+d*0.62,T+0.3+d,"and has not made therein any deviance."))
            seg(VP(9001),4.4,d+1.2,soft=True);bed("roof",t0,T)
    t0=T;d=adur(f"{W}/vo/202.mp3");voice(T+0.5,f"{W}/vo/202.mp3",0,d,"H");subs(202,T+0.5,0,d,"Start tonight. Surah Al-Kahf, with audio, word by word. Free, at amnetwork.io/quran.")
    seg(VP(9002),0,d+2.2,soft=True);bed("dawn",t0,T)
# ---------- sound ----------
def level(x,target,amount=0.6,win=0.25):
    """evens out a sound so it never drops to silence, then sets its average level (dBFS)"""
    n=int(win*SR);m=(x**2).mean(1);c=np.convolve(m,np.ones(n)/n,"same") if len(m)<n*3 else np.concatenate([[0],np.cumsum(m)])
    if len(m)>=n*3:
        i0=np.clip(np.arange(len(m))-n//2,0,len(m));i1=np.clip(i0+n,0,len(m));c=(c[i1]-c[i0])/np.maximum(1,i1-i0)
    e=np.sqrt(np.maximum(c,1e-9));r=np.sqrt(m.mean()+1e-12);g=np.clip((r/e)**amount,0.25,12)
    y=x*g[:,None];y*=10**(target/20)/np.sqrt((y**2).mean()+1e-12);return np.tanh(y*1.1)/1.1
BEDS={"street":["street"],"dark":["dark2","dark"],"roof":["roof7","roof8","roof1","roof6"],"shop":["shop"],"well":["well"],"dawn":["dawn"]}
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
    v=[a for a in A if a["kind"]=="voice"];s=[a for a in A if a["kind"]=="shot" and "/2102." not in a["p"]]   # 2102: murmur in no language, the roof bed is enough
    with ThreadPoolExecutor(4) as e:
        for a,x in zip(v,e.map(load,v)): put(voc,a["t"],x);k=int(a["t"]*SR);act[k:k+len(x)]=1
        def ls(a):
            i=int(os.path.basename(a["p"])[:-4]);p={1017:f"{W}/amb/garden.mp3",1069:f"{W}/amb/cheer.mp3",1023:f"{W}/amb/desert.mp3",9068:f"{W}/amb/stormend.mp3",1004:f"{W}/amb/dark.mp3"}.get(i,a["p"])
            x=pcm(p,af="highpass=f=150,highpass=f=150" if i in(1002,3104,3021,1024) else None)[int(a["ss"]*SR):int((a["ss"]+a["dur"]+0.3)*SR)];return ramp(level(x,-18.5),0.12,0.3)
        for a,x in zip(s,e.map(ls,s)): put(sho,a["t"]-0.06 if a["t"]>0.1 else 0,x)
    lib={k:level(pcm(f"{W}/amb/{k}.mp3",af="highpass=f=150,highpass=f=150"),-20,0.7,0.4)[int(.3*SR):int(19.6*SR)] for v_ in BEDS.values() for k in v_}
    cnt={k:0 for k in BEDS};X=1.5
    for pl,t0,t1 in BED:
        if not pl: continue
        t=max(0,t0-0.25);end=t1+0.35
        while t<end-0.05:
            k=BEDS[pl][cnt[pl]%len(BEDS[pl])];cnt[pl]+=1;x=lib[k];off=0 if end-t>8 else (cnt[pl]*4*SR)%max(1,len(x)-int(8.5*SR))
            x=x[off:off+int((end-t)*SR)].copy();last=t+len(x)/SR>=end-0.05
            put(bd,t,ramp(x,0.35 if t<=t0 else X,0.35 if last else X));t+=len(x)/SR-(0 if last else X)
    n=int(0.3*SR);c=np.concatenate([[0],np.cumsum(act,dtype=np.float64)]);i0=np.clip(np.arange(N)-n//2,0,N);i1=np.clip(i0+n,0,N);d=(c[i1]-c[i0])/np.maximum(1,i1-i0)
    mix=voc+bd*(10**(-(2.5+9*d)/20))[:,None]+sho*(10**(-(0+12*d)/20))[:,None]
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
    base=overlay(s["cap"],"",s["src"]!=VP(9002));sc=f"scale={OW}:{OH}:flags=lanczos,unsharp=5:5:0.5:3:3:0"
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
        sh(["ffmpeg","-v","error","-y","-f","concat","-safe","0","-i",W+"/b/list.txt","-i",W+"/b/mix.wav","-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","256k","-shortest","-movflags","+faststart",W+"/b/dajjal-film.mp4"])
