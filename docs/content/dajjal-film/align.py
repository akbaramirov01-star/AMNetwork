"""Offset of the clean voice inside a clip (seconds), checked separately on both halves."""
import numpy as np,subprocess,sys
def pcm(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
def env(a):
    w=a[:len(a)//160*160].reshape(-1,160); e=np.log10((w**2).mean(1)+1e-5); return e
def off(v,c):
    best=(-9,0)
    for l in range(-60,len(c)-len(v)+60):
        s=max(0,l);e=min(len(c),l+len(v))
        if e-s<len(v)*.7: continue
        x=v[s-l:e-l];y=c[s:e]
        r=np.corrcoef(x,y)[0,1]
        if r>best[0]: best=(r,l)
    return best
def align(vo,clip):
    v,c=env(pcm(vo)),env(pcm(clip)); r,l=off(v,c); h=len(v)//2
    r1,l1=off(v[:h],c[:max(h+l+60,h+60)]); r2,l2=off(v[h:],c); return l/100,r,l1/100,(l2-h)/100
if __name__=="__main__":
    S=sys.argv[1]
    for i in sys.argv[2:]:
        o,r,a,b=align(f"{S}/vo/{i}.mp3",f"{S}/v/{i}.mp4"); print(f"{i:>4} offset {o:+.2f}s corr {r:.2f} halves {a:+.2f} {b:+.2f}")
