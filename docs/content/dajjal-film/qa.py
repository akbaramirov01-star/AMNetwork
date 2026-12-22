"""python3 qa.py workdir sheetname id id ... : speech vs script, background level, 4-frame contact sheet."""
import sys,subprocess,re,difflib,os,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from script import ALL
W,name,ids=sys.argv[1],sys.argv[2],sys.argv[3:]
n=lambda s:re.sub(r"[^a-z0-9 ]","",re.sub(r"\[.*?\]","",s.lower())).split()
def dur(f): return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
def frames(i):
    f=f"{W}/v/{i}.mp4";d=dur(f);r=[]
    for k,p in enumerate((.04,.35,.65,.96)):
        o=f"{W}/t_{i}_{k}.jpg";subprocess.run(['ffmpeg','-v','error','-y','-ss',str(d*p),'-i',f,'-frames:v','1','-vf','scale=400:-1',o]);r.append(Image.open(o).copy());os.remove(o)
    return i,r
with ThreadPoolExecutor(4) as e: R=list(e.map(frames,ids))
c=Image.new('RGB',(1600,225*len(ids)));d=ImageDraw.Draw(c)
for y,(i,r) in enumerate(R):
    for x,im in enumerate(r): c.paste(im,(x*400,y*225))
    d.text((6,y*225+4),str(i),fill=(255,255,0))
c.save(f"{W}/{name}.jpg",quality=82)
from faster_whisper import WhisperModel
m=WhisperModel('base.en',compute_type='int8',cpu_threads=4)
for i in ids:
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f"{W}/v/{i}.mp4",'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    w=a[:len(a)//4000*4000].reshape(-1,4000);db=20*np.log10(np.sqrt((w**2).mean(1))+1e-6)
    s=list(m.transcribe(a,language='en',beam_size=2,word_timestamps=True)[0]);t=' '.join(x.text.strip() for x in s)
    ws=[q for x in s for q in (x.words or [])]
    r=difflib.SequenceMatcher(None,n(ALL[int(i)][3]),n(t)).ratio() if int(i) in ALL else -1
    print(f"{i:>5} match {r:.2f} floor {np.percentile(db,5):.0f} dB max {db.max():.0f} speech {ws[0].start if ws else 0:.1f}-{ws[-1].end if ws else 0:.1f}/{len(a)/16000:.1f} {'' if r>.93 else '<< '+t}")
