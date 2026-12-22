"""python3 phone.py family|wall workdir : site screens for the family film (9001) and the wall film (9001 = verse 18:98, 9002 = end card), 1080p"""
import sys,subprocess,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
MODE,W=sys.argv[1:3];FPS=24
F=lambda w,s:ImageFont.truetype(W+"/../sg/fonts/Montserrat-%d.ttf"%w,s)
G=(246,208,122);WH=(255,255,255);ease=lambda x:(lambda x:x*x*(3-2*x))(min(1,max(0,x)))
PX,PY,PW,PH=250,60,444,960;K=PW/780
m=Image.new("L",(PW*2,PH*2),0);ImageDraw.Draw(m).rounded_rectangle([0,0,PW*2-1,PH*2-1],88,fill=255);MASK=m.resize((PW,PH))
def ph(n):
    im=Image.open(f"{W}/ph/{n}.png").convert("RGB");im=im.resize((PW,round(im.height*K)),Image.LANCZOS)
    if im.height<PH: c=Image.new("RGB",(PW,PH),im.getpixel((3,im.height-3)));c.paste(im,(0,0));im=c
    return im
def back(clip,ss,dark):
    subprocess.run(["ffmpeg","-v","error","-y","-ss",str(ss),"-i",f"{W}/v/{clip}.mp4","-frames:v","1",W+"/ph/bg.png"],check=True)
    im=Image.open(W+"/ph/bg.png").convert("RGB").resize((2100,1181)).filter(ImageFilter.GaussianBlur(16));return Image.blend(im,Image.new("RGB",im.size,(8,20,14)),dark)
def make(name,sec,bg,fn):
    p=subprocess.Popen(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s","1920x1080","-r","24","-i","-","-c:v","libx264","-preset","fast","-crf","14","-pix_fmt","yuv420p",f"{W}/v/{name}.mp4"],stdin=subprocess.PIPE)
    for n in range(round(sec*FPS)):
        t=n/FPS;x,y=int(t*7),int(t*4);cv=bg.crop((x,y,x+1920,y+1080));scr=fn(t,None)
        d=ImageDraw.Draw(cv);d.rounded_rectangle([PX-15,PY-15,PX+PW+15,PY+PH+15],58,fill=(10,10,10),outline=(120,120,120),width=3);cv.paste(scr,(PX,PY),MASK);fn(t,ImageDraw.Draw(cv));p.stdin.write(cv.tobytes())
    p.stdin.close();p.wait()
X=800
def pill(d,t,y,txt):
    s=1+0.03*np.sin(t*4);f=F(900,52);w,h=int((d.textlength(txt,font=f)+110)*s),int(100*s);cx=X+330;d.rounded_rectangle([cx-w//2,y-h//2,cx+w//2,y+h//2],50,fill=(226,184,90));d.text((cx-d.textlength(txt,font=f)/2,y-34),txt,font=f,fill=(14,26,20))
def tap(scr,t,T0,box):
    if T0-0.6<t<T0+0.3:
        d=ImageDraw.Draw(scr,"RGBA");b=[int(v*2*K) for v in box];q=(t-T0+0.6)/0.9;d.rounded_rectangle(b,14,outline=(255,240,190,255),width=4)
        x,y,r=(b[0]+b[2])//2,(b[1]+b[3])//2,int(16+50*q);d.ellipse([x-r,y-r,x+r,y+r],fill=(255,255,255,int(120*(1-q))))
if MODE=="family":
    home,app=ph("home_top"),ph("apply_top")
    def fn(t,d):
        if d is None:
            s=home.crop((0,0,PW,PH));tap(s,t,2.6,(20,561,371,612))
            e=ease((t-2.8)/0.35)
            if e>0 and t<5.6: s.paste(app.crop((0,0,PW,PH)),(int(PW*(1-e)),0))
            if t>=5.6: e=ease((t-5.6)/0.35);s2=app.crop((0,0,PW,PH));s2.paste(home.crop((0,0,PW,PH)),(int(PW*(1-e)) if e<1 else 0,0));s=s2;tap(s,t,7.0,(20,497,371,548))
            return s
        d.text((X,190),"NEED HELP? ASK.",font=F(900,68),fill=G);d.text((X,282),"Any country. Any language.",font=F(800,42),fill=WH)
        if t>4.6: d.text((X,400),"GIVE ZAKAT? HELP DIRECTLY.",font=F(900,58),fill=G);d.text((X,482),"You check the request yourself.",font=F(800,42),fill=WH);d.text((X,540),"The money never passes through us.",font=F(800,42),fill=WH)
        pill(d,t,720,"amnetwork.io");d.text((X,850),"Requests are not verified by AM Network.",font=F(800,28),fill=(225,225,225));d.text((X,892),"Applying does not guarantee help.",font=F(800,28),fill=(225,225,225))
    make("9001",14,back(2076,3,0.5),fn)
else:
    full=ph("v98full");top=ph("top");hdr=top.crop((0,0,PW,round(128*K)))
    def at(y): b=full.crop((0,y,PW,y+PH));b.paste(hdr,(0,0));return b
    Y=round((1500-330)*2*K)
    def f1(t,d):
        if d is None:
            s=at(int(Y-620*(1-ease(t/1.3))))
            if t>1.3: ImageDraw.Draw(s).rounded_rectangle([10,round(188*2*K),PW-10,round(474*2*K)],14,outline=G,width=3)
            return s
        d.text((X,300),"SURAH AL-KAHF, VERSE 98",font=F(900,60),fill=G)
        for k,l in enumerate(["“This is a mercy from my Lord; but when","the promise of my Lord comes,","He will make it level…”"]): d.text((X,420+k*62),l,font=F(800,40),fill=WH)
        d.text((X,640),"Saheeh International",font=F(800,28),fill=(210,210,210));d.text((X,690),"Saved offline. Opens with no signal.",font=F(800,34),fill=WH);pill(d,t,810,"amnetwork.io/quran")
    make("9001",14,back(2038,2,0.55),f1)
    al=full
    def f2(t,d):
        if d is None: y=int(60+t*52);b=al.crop((0,y,PW,y+PH));b.paste(hdr,(0,0));return b
        d.text((X,235),"THE STORY OF THE WALL",font=F(900,58),fill=G);d.text((X,312),"IS IN SURAH AL-KAHF",font=F(900,58),fill=G)
        for k,l in enumerate(["Verses 83–98.","Free. Audio. Word by word."]):
            if t>0.8+k*0.8: d.text((X,430+k*66),l,font=F(800,44),fill=WH)
        pill(d,t,660,"amnetwork.io/quran");d.text((X,800),"Read it tonight.",font=F(800,34),fill=WH);d.text((X,860),"Not a fatwa · AI-animated",font=F(800,24),fill=(200,200,200))
    make("9002",12,back(1060,3,0.45),f2)
