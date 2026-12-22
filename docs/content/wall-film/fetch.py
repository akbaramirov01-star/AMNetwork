"""python3 fetch.py jobs.json outdir ext — downloads finished jobs; tries +-4 s around the noted time."""
import json,sys,subprocess,os
from concurrent.futures import ThreadPoolExecutor
B="https://d8j0ntlcm91z4.cloudfront.net/user_3EkfyAdwC1v8WM8AwCLFBGF9HDQ/hf_%s_%s_%s.%s"
J=json.load(open(sys.argv[1]));out,ext=sys.argv[2:4];day=sys.argv[4] if len(sys.argv)>4 else "20261222"
def g(kv):
    i,(t,j)=kv; p=f"{out}/{i}.{ext}"
    if os.path.exists(p): return None
    s=int(t[:2])*3600+int(t[2:4])*60+int(t[4:])
    for d in (0,*[x for k in range(1,int(sys.argv[5]) if len(sys.argv)>5 else 15) for x in (k,-k)]):
        x=s+d;tt="%02d%02d%02d"%(x//3600,x//60%60,x%60)
        if subprocess.run(["curl","-sf","-o",p,B%(day,tt,j,ext)]).returncode==0: return None
    return i
with ThreadPoolExecutor(8) as e: miss=[x for x in e.map(g,J.items()) if x]
print("missing",miss)
