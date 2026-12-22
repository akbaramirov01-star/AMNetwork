"""Writes voice requests as batches of 8: python3 req_voice.py outdir"""
import json,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from script import ALL,ORDER
V={"M":("preset","d0374db1-44b9-4f05-939e-0a9ae9dbbe6a"),"Y":("element","b2d57a9e-d801-4b58-9e7c-5ede83d8533f"),
"H":("element","b85e6fca-cab6-481c-b3da-21255d613a93"),"K":("element","b1db31e6-1a51-4b7e-9467-6ef9c50a2ff4"),
"A":("preset","fa64fba4-ad02-405e-99d0-1f085d87c706"),"I":("preset","6f98d3dd-324f-4845-8c28-c1d1647a06cd"),
"V":("preset","e5666b9c-99a2-4fac-8b4e-abee078b186d")}
DONE={1,2,3,4,7,13,25,33}
todo=[i for i in ORDER if i not in DONE]
os.makedirs(sys.argv[1],exist_ok=True)
for b in range(0,len(todo),8):
    r=[{"index":i,"params":{"model":"elevenlabs_v4","prompt":"line","stability":0.35,
        "dialogue":[{"text":ALL[i][3],"voice_type":V[ALL[i][1]][0],"voice_id":V[ALL[i][1]][1]}]}} for i in todo[b:b+8]]
    json.dump({"requests":r},open(f"{sys.argv[1]}/v{b//8+1}.json","w"))
print(len(todo),"lines",(len(todo)+7)//8,"batches")
