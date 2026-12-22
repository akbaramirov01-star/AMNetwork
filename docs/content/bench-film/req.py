"""python3 req.py outdir voices : voice requests, 12 per batch"""
import json,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from script import ALL,ORDER
V={"M":("preset","d0374db1-44b9-4f05-939e-0a9ae9dbbe6a"),"Y":("element","b2d57a9e-d801-4b58-9e7c-5ede83d8533f"),"H":("element","b85e6fca-cab6-481c-b3da-21255d613a93"),
"K":("element","b1db31e6-1a51-4b7e-9467-6ef9c50a2ff4"),"A":("preset","fa64fba4-ad02-405e-99d0-1f085d87c706"),"I":("preset","6f98d3dd-324f-4845-8c28-c1d1647a06cd"),
"O":("preset","30fc8796-ceb6-4a66-b3a7-4a145ef7f346"),"S":("preset","d603a8cd-3fe1-55e0-9245-617a2589131e")}
os.makedirs(sys.argv[1],exist_ok=True)
for b in range(0,len(ORDER),12):
    r=[{"index":i,"params":{"model":"elevenlabs_v4","prompt":"line","stability":0.35,"dialogue":[{"text":ALL[i][3],"voice_type":V[ALL[i][1]][0],"voice_id":V[ALL[i][1]][1]}]}} for i in ORDER[b:b+12]]
    json.dump({"requests":r},open(f"{sys.argv[1]}/v{b//12+1}.json","w"))
