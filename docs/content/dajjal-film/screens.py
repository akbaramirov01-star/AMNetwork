"""python3 screens.py workdir : the real /quran page on a phone (9001) and the end card (9002), 1080p"""
import sys,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
W=sys.argv[1];O=(1920,1080);FPS=24
F=lambda w,s:ImageFont.truetype(W+"/../sg/fonts/Montserrat-%d.ttf"%w,s)
G=(246,208,122);ease=lambda x:(lambda x:x*x*(3-2*x))(min(1,max(0,x)))
PX,PY,PW=250,60,444;PH=960;K=PW/780
def rr(w,h,r):
    m=Image.new("L",(w*2,h*2),0);ImageDraw.Draw(m).rounded_rectangle([0,0,w*2-1,h*2-1],r*2,fill=255);return m.resize((w,h))
lst=Image.open(W+"/ph/list.png").convert("RGB");top=Image.open(W+"/ph/top.png").convert("RGB");full=Image.open(W+"/ph/full.png").convert("RGB")
rs=lambda im:im.resize((PW,round(im.height*K)),Image.LANCZOS)
lst,top,full=rs(lst),rs(top),rs(full);MASK=rr(PW,PH,44)
def pad(im):
    c=Image.new("RGB",(PW,PH),im.getpixel((3,im.height-3)));c.paste(im,(0,0));return c
lst,top=pad(lst),pad(top)
def frame_bg(clip,ss,dark):
    subprocess.run(["ffmpeg","-v","error","-y","-ss",str(ss),"-i",f"{W}/v/{clip}.mp4","-frames:v","1",W+"/ph/bg.png"],check=True)
    im=Image.open(W+"/ph/bg.png").convert("RGB").resize((2040,1148)).filter(ImageFilter.GaussianBlur(16));return Image.blend(im,Image.new("RGB",im.size,(8,20,14)),dark)
def phone(cv,scr,dy=0):
    d=ImageDraw.Draw(cv);d.rounded_rectangle([PX-15,PY-15+dy,PX+PW+15,PY+PH+15+dy],58,fill=(10,10,10),outline=(120,120,120),width=3);cv.paste(scr,(PX,PY+dy),MASK)
def enc(name):
    return subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s","1920x1080","-r","24","-i","-","-c:v","libx264","-preset","fast","-crf","14","-pix_fmt","yuv420p",f"{W}/v/{name}.mp4"],stdin=subprocess.PIPE)
def text(d,xy,t,f,c): d.text(xy,t,font=f,fill=c)
# 9001: list -> tap Al-Kahf -> saved offline -> verses roll
bg=frame_bg(63,1.0,0.55);p=enc(9001);N=round(15.2*FPS);TAP=1.2;OPEN=1.6;ROLL=4.6;y0=round(200*K)
hdr=top.crop((0,0,PW,round(128*K)))
for n in range(N):
    t=n/FPS;cv=bg.crop((int(t*7),int(t*4),int(t*7)+1920,int(t*4)+1080));scr=lst.copy()
    if t<OPEN:
        if t>TAP-0.35:
            q=(t-TAP+0.35)/0.6;d=ImageDraw.Draw(scr,"RGBA");x,y=int(195*2*K),int(420*2*K);r=int(18+46*q);d.rounded_rectangle([int(40*K),int(742*K),int(742*K),int(934*K)],16,outline=G+(230,),width=3);d.ellipse([x-r,y-r,x+r,y+r],fill=(255,255,255,int(110*max(0,1-q))))
    else:
        if t<ROLL: b=top.copy()
        else:
            off=int((t-ROLL)*118*ease((t-ROLL)/1.2));b=full.crop((0,off,PW,off+PH));b.paste(hdr,(0,0))
        if t<ROLL:
            d=ImageDraw.Draw(b);w=3+int(2*(1+np.sin(t*9)));d.rounded_rectangle([int(452*K),int(510*K),int(716*K),int(604*K)],14,outline=G,width=w)
        e=ease((t-OPEN)/0.35);scr.paste(b,(int(PW*(1-e)),0))
    phone(cv,scr);d=ImageDraw.Draw(cv);X=800
    if t<ROLL:
        text(d,(X,330),"SURAH AL-KAHF",F(900,84),G);text(d,(X,450),"Saved offline.",F(800,50),(255,255,255));text(d,(X,520),"Opens with no internet.",F(800,50),(255,255,255))
    else:
        text(d,(X,300),"THE FIRST 10 VERSES",F(900,68),G)
        for k,l in enumerate(["[All] praise is [due] to Allah, who has sent down","upon His Servant the Book and has not made","therein any deviance."]): text(d,(X,425+k*58),l,F(800,36),(255,255,255))
        text(d,(X,620),"Meaning of Quran 18:1 · Saheeh International",F(800,28),(210,210,210))
    d.rounded_rectangle([X,760,X+640,850],45,fill=(214,172,80));text(d,(X+42,776),"amnetwork.io/quran",F(900,50),(14,26,20))
    p.stdin.write(cv.tobytes())
p.stdin.close();p.wait()
# 9002: end card over the sunrise
bg=frame_bg(71,3.0,0.45);p=enc(9002);N=round(12*FPS)
for n in range(N):
    t=n/FPS;cv=bg.crop((int(t*7),int(t*4),int(t*7)+1920,int(t*4)+1080));off=int(300+t*52);b=full.crop((0,off,PW,off+PH));b.paste(hdr,(0,0));phone(cv,b,int(60*(1-ease(t/0.6))));d=ImageDraw.Draw(cv);X=800
    text(d,(X,235),"LEARN THE FIRST 10 VERSES",F(900,58),G);text(d,(X,312),"OF SURAH AL-KAHF",F(900,58),G)
    for k,l in enumerate(["Free. Audio. Word by word.","Saves offline."]):
        if t>1.0+k*0.8: text(d,(X,430+k*66),l,F(800,44),(255,255,255))
    s=1+0.03*np.sin(t*4);w,h=int(660*s),int(100*s);cx,cy=X+330,660;d.rounded_rectangle([cx-w//2,cy-h//2,cx+w//2,cy+h//2],50,fill=(226,184,90));f=F(900,52);text(d,(cx-d.textlength("amnetwork.io/quran",font=f)/2,cy-34),"amnetwork.io/quran",f,(14,26,20))
    text(d,(X,790),"Sahih Muslim · Book 6, Hadith 311",F(800,30),(235,235,235));text(d,(X,840),"Not a fatwa · AI-animated",F(800,24),(200,200,200))
    p.stdin.write(cv.tobytes())
p.stdin.close();p.wait()
