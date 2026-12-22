"""Vertical 9:16 cuts from a finished film. python3 shorts.py <scratch> [name ...]
Re-renders every segment from the source clip: 4:5 crop that follows the face, hook line on top, big captions, exact source, label.
Needs <scratch>/<work>/b/plan.json, film.srt, mix.wav and the YuNet face model in <scratch>/sh/yn.onnx."""
import sys,os,json,subprocess,re,numpy as np,cv2
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw,ImageFont
B=sys.argv[1];O=B+"/sh";FPS=24;VW,VH,VY=1080,1350,270
F=lambda w,s:ImageFont.truetype(f"{B}/sg/fonts/Montserrat-{w}.ttf",s)
# name: (work folder, [(from, to)], hook lines)
CUTS={
"dajjal-1-fire":("film",[(200.9,238.0)],["HIS GARDEN","IS FIRE"]),
"dajjal-2-day":("film",[(267.3,311.9)],["ONE DAY","LIKE A YEAR"]),
"dajjal-3-check":("film",[(481.0,525.4)],["40 MILLION","BELIEVED HIM"]),
"family-1-window":("bench",[(0,33.0)],["“HE’S AT WORK”","…IS HE?"]),
"family-2-button":("bench",[(364.2,415.9)],["THE BEST BUTTON","IN THE WORLD"]),
"family-3-coins":("bench",[(251.0,284.0)],["“IS THAT ENOUGH","FOR A JOB?”"]),
"wall-1-dig":("gog",[(196.0,237.6)],["THEY DIG","EVERY DAY"]),
"wall-2-hole":("gog",[(150.0,190.6)],["A HOLE","IN THE WALL"]),
"wall-3-today":("gog",[(420.3,448.0)],["SMALL HOLES","YOU CAN CLOSE"]),
}
run=lambda c:subprocess.run(c,check=True)
def frame(src,t):
    r=subprocess.run(["ffmpeg","-v","error","-ss",f"{max(0,t):.3f}","-i",src,"-frames:v","1","-f","rawvideo","-pix_fmt","bgr24","-s","1280x720","-"],capture_output=True).stdout
    return np.frombuffer(r,np.uint8).reshape(720,1280,3).copy() if len(r)==1280*720*3 else None
def faces(src,ss,d):
    det=cv2.FaceDetectorYN.create(O+"/yn.onnx","",(1280,720),0.85);X=[]
    for q in (.1,.5,.9):
        im=frame(src,ss+d*q)
        if im is None: continue
        r=det.detect(im)[1]
        if r is not None: X.append([(x,x+w,w*h) for x,y,w,h in r[:,:4]])
    return X
def seg(a):
    k,src,ss,n,z,name=a;o=f"{O}/{name}_{k:02d}.mp4";d=n/FPS;w=576/z;h=720/z;wide=int(os.path.basename(src)[:-4])>=9000;cx=640
    if not wide:
        X=faces(src,ss,d);big=[]
        for f in X:
            m=max(q[2] for q in f);big+=[q for q in f if q[2]>m*0.35]
        if big:
            l,r=min(q[0] for q in big),max(q[1] for q in big)
            if r-l>w*1.15: wide=len(X)>0 and max(len([q for q in f if q[2]>max(p[2] for p in f)*0.35]) for f in X)>1
            cx=float(np.median([(q[0]+q[1])/2 for q in big]))
    x=min(max(cx-w/2,0),1280-w)
    if wide: fg=f"scale={VW}:-2:flags=lanczos";y=VY+(VH-608)//2
    else: fg=f"scale=1280:720,crop={w:.0f}:{h:.0f}:{x:.0f}:{(720-h)*0.3:.0f},scale={VW}:{VH}:flags=lanczos,unsharp=5:5:0.6:3:3:0";y=VY
    fl=f"[0:v]fps={FPS},tpad=stop_mode=clone:stop=-1,split[a][b];[a]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,gblur=12,eq=brightness=-0.22,scale=1080:1920[bg];[b]{fg}[fg];[bg][fg]overlay=0:{y},format=yuv420p[v]"
    run(["ffmpeg","-v","error","-y","-threads","2","-ss",f"{ss:.3f}","-i",src,"-filter_complex",fl,"-map","[v]","-frames:v",str(n),"-r",str(FPS),"-c:v","libx264","-preset","veryfast","-crf","16",o])
    return o,("wide" if wide else round(cx))
def png(name,hook,caps):
    im=Image.new("RGBA",(1080,1920),(0,0,0,0));d=ImageDraw.Draw(im);z=92
    while max(d.textlength(t,font=F(900,z)) for t in hook)>980: z-=3
    f=F(900,z);y=int(VY-22-2*z*1.06)
    for i,t in enumerate(hook): d.text((540,y+i*z*1.06),t,font=f,anchor="ma",fill=(255,255,255) if i==0 else (255,214,92),stroke_width=5,stroke_fill=(0,0,0))
    d.text((540,VY+VH+34),"Full film on YouTube · AM Academy",font=F(800,38),anchor="ma",fill=(255,214,92),stroke_width=3,stroke_fill=(0,0,0))
    d.text((540,VY+VH+92),"Not a fatwa · AI-animated",font=F(800,26),anchor="ma",fill=(255,255,255,190));p=f"{O}/{name}.png";im.save(p);return p
def cappng(name,k,t,src=False):
    im=Image.new("RGBA",(1080,170),(0,0,0,0));d=ImageDraw.Draw(im);z=30 if src else 66;f=F(800 if src else 900,z)
    while d.textlength(t,font=f)>1000: z-=2;f=F(800 if src else 900,z)
    w=d.textlength(t,font=f)
    if src: d.rounded_rectangle([540-w/2-20,10,540+w/2+20,10+z+24],12,fill=(0,0,0,175))
    d.text((540,20 if src else 30),t,font=f,anchor="ma",fill=(255,255,255),stroke_width=0 if src else 7,stroke_fill=(0,0,0));p=f"{O}/{name}_c{k}.png";im.save(p);return p
def make(name):
    w,rng,hook=CUTS[name];W=f"{B}/{w}";S=json.load(open(W+"/b/plan.json"))["S"];J=[];C=[];T=0;t=0;au=[];sub=[]
    ts=lambda s:sum(float(q)*m for q,m in zip(s.replace(",",".").split(":"),(3600,60,1)))
    SR=[(ts(l[1].split(" --> ")[0]),ts(l[1].split(" --> ")[1])," ".join(l[2:])) for l in (b.split("\n") for b in open(W+"/b/film.srt").read().strip().split("\n\n"))]
    for a,b in rng:
        t=0;T0=T
        for s in S:
            d=s["n"]/FPS;x,y=max(a,t),min(b,t+d)
            if y-x>0.12:
                n=round(y*FPS)-round(x*FPS);J.append((len(J),s["src"],s["ss"]+x-t,n,s["z"],name))
                if s["cap"]:
                    if C and C[-1][2]==s["cap"] and abs(C[-1][1]-T)<.1: C[-1][1]=T+n/FPS
                    else: C.append([T,T+n/FPS,s["cap"]])
                T+=n/FPS
            t+=d
        au.append((a,T-T0))
        for p,q,l in SR:
            if q>a+.2 and p<b-.2:
                W_=l.split();g=[];c=[]
                for x in W_:
                    c.append(x)
                    if len(" ".join(c))>=17 or re.search(r"[.!?…]$|\.\.\.$|[:,]$",x) and len(" ".join(c))>5: g.append(" ".join(c));c=[]
                if c:
                    if g and len(g[-1]+" "+" ".join(c))<=23: g[-1]+=" "+" ".join(c)
                    else: g.append(" ".join(c))
                tot=sum(len(x)+2 for x in g);u=p
                for x in g: v=u+(q-p)*(len(x)+2)/tot;sub.append((max(0,u-a)+T0,min(v,b)-a+T0,x));u=v
    with ThreadPoolExecutor(3) as e: R=list(e.map(seg,J))
    open(f"{O}/{name}.txt","w").write("".join(f"file '{r[0]}'\n" for r in R))
    c=["ffmpeg","-v","error","-y","-f","concat","-safe","0","-i",f"{O}/{name}.txt"]
    for a,d in au: c+=["-ss",str(a),"-t",f"{d:.3f}","-i",W+"/b/mix.wav"]
    fl="";n=1+len(au)
    for k,(a,d) in enumerate(au): fl+=f"[{k+1}:a]afade=t=in:d=0.12,afade=t=out:st={d-0.45:.2f}:d=0.45[a{k}];"
    fl+="".join(f"[a{k}]" for k in range(len(au)))+f"concat=n={len(au)}:v=0:a=1[au];"
    # captions on one transparent track made of concatenated pictures
    c+=["-i",png(name,hook,C)];fl+=f"[0:v][{n}:v]overlay=0:0[v0]";cur="v0";n+=1
    blank=f"{O}/blank.png";Image.new("RGBA",(1080,170),(0,0,0,0)).save(blank)
    def track(items,tag,src,y):
        nonlocal c,fl,n,cur
        L=[];u=0
        for k,(a,b,t) in enumerate(items):
            if a>u+.02: L.append((blank,a-u))
            L.append((cappng(name,tag+str(k),t,src),b-max(a,u)));u=b
        L.append((blank,max(.5,T-u+.5)));p=f"{O}/{name}_{tag}.txt"
        open(p,"w").write("ffconcat version 1.0\n"+"".join(f"file '{f}'\nduration {max(.04,d):.3f}\n" for f,d in L)+f"file '{blank}'\n")
        c+=["-f","concat","-safe","0","-i",p];fl+=f";[{n}:v]fps={FPS},format=rgba[{tag}];[{cur}][{tag}]overlay=0:{y}:eof_action=pass[v{tag}]";cur="v"+tag;n+=1
    track(sub,"s",False,VY+VH-250)
    if C: track([tuple(x) for x in C],"q",True,VY+VH-82)
    run(c+["-filter_complex",fl,"-map",f"[{cur}]","-map","[au]","-t",f"{T:.3f}","-c:v","libx264","-preset","veryfast","-crf","20","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-movflags","+faststart",f"{O}/short-{name}.mp4"])
    for r in R: os.remove(r[0])
    print(name,"%.1f s"%T,[r[1] for r in R],flush=True)
for x in sys.argv[2:] or CUTS: make(x)
