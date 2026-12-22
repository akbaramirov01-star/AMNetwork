"""python3 sheet.py workdir name ids: contact sheet only (4 frames a clip)"""
import sys,subprocess,os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
W,name,ids=sys.argv[1],sys.argv[2],sys.argv[3:]
def fr(i):
    o=f"{W}/t_{i}.jpg"
    n=subprocess.run(['ffprobe','-v','error','-count_packets','-select_streams','v','-show_entries','stream=nb_read_packets','-of','csv=p=0',f"{W}/v/{i}.mp4"],capture_output=True,text=True).stdout.strip().strip(',')
    n=int(n);k=[int(n*p) for p in (.04,.35,.65,.96)]
    subprocess.run(['ffmpeg','-v','error','-y','-i',f"{W}/v/{i}.mp4",'-vf',"select='"+'+'.join(f'eq(n\\,{x})' for x in k)+"',scale=400:225,tile=4x1",'-frames:v','1','-vsync','0',o])
    im=Image.open(o).copy();os.remove(o);return i,im
with ThreadPoolExecutor(4) as e: R=list(e.map(fr,ids))
c=Image.new('RGB',(1600,225*len(ids)));d=ImageDraw.Draw(c)
for y,(i,im) in enumerate(R): c.paste(im,(0,y*225));d.text((6,y*225+4),str(i),fill=(255,255,0))
c.save(f"{W}/{name}.jpg",quality=80)
