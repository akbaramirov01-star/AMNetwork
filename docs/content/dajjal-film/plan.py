"""Clip plan. python3 plan.py outdir durations.json -> request batches of 8 for seedance_2_0_mini."""
import json,sys,os,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from script import ALL,ORDER,A,AX
R={"M":"69e91473-f7d5-454f-9ed8-f5d9fb896798","Y":"33a401b6-12ed-4a58-9cc6-791854288fdc","H":"3a520437-5bfb-4ec6-8f92-305a438b8043",
"K":"6362254a-92b2-4a1d-a3cb-6d8f0c5ebf6b","A":"eadf09aa-e7d2-4441-8b90-f0b30c066584","I":"47ec19ba-867c-4671-8e83-e96d8dc3d155","V":"cbb7bb4b-e3b0-4abe-946f-29fb08785eb3"}
WHO={"M":"the 14-year-old girl from the first reference (round thin glasses, cream hijab fully covering hair and neck, dark teal long coat)",
"Y":"the boy from the first reference (curly dark hair, olive green jacket)","H":"the bearded father from the first reference (dark green overshirt)",
"K":"the mother from the first reference (sand-beige hijab, dusty-rose abaya, bare natural face)","A":"the grandmother from the first reference (white hijab, grey wool shawl)",
"I":"the uncle from the first reference (white cap, white beard, mustard-brown sweater)","V":"the stout shop owner from the first reference (black moustache, brown vest)"}
P={"street":("87d44458-5730-4d95-ac83-f01a5662ad1d","a crowded old-town street at night, warm shop lights, cars and food stalls behind, blurred","busy street: car engines, horns, motorbikes, voices of a crowd, sizzling food"),
"dark":("14a8831b-75c1-4c52-8351-91993ecffce0","the same street in a total blackout, only car headlights cutting through dust","blackout street: car horns, idling engines, distant shouting, dogs barking"),
"roof":("6288ef5f-d2af-43bd-8339-9c6f8b8f183f","a flat rooftop during a city blackout, one glowing lantern, dark city silhouettes and stars","rooftop above a city: horns and engines from the street below, distant voices, dogs, gusts of wind"),
"shop":("7218197b-d7e0-43b5-98f3-c7d211704d87","a dark street by one shop lit by hard white generator light, blurred men far behind","loud generator, shouting crowd of men, car horns"),
"well":("5456cab8-ec6c-4eb7-a5d9-b6cc5df3e000","a stone well in a courtyard behind an old masjid at night, lantern light","splashing water, creaking rope and bucket, wind in leaves, distant street"),
"dawn":("ad3e17c6-503d-4924-97f3-7f33cd0ae15e","the rooftop at sunrise, golden light over the old city","morning city: birds, rooster, first cars, voices from the street")}
CAM=["Close-up, slow push-in","Medium close-up, slight handheld movement","Tight close-up, light flickering on the face","Three-quarter close-up, camera arcs slowly","Low-angle close-up, wind moving the clothes"]
ACT={1:"walks fast, eyes wide, points up out of frame",2:"walks beside, turns to the camera excited",3:"spins around, startled, headlights sweep across the face",4:"backs away, frightened, breathing fast",
101:"leans out of the darkness with the flashlight, shouting over the horns",5:"steps in, protective, looks left and right",6:"crouches to a child's eye level, serious and calm",
102:"looks up with relief",103:"looks up from a phone glow, worried",104:"shakes her head knowingly",7:"leans toward the lantern like telling a secret",8:"tilts her head, doubtful",9:"raises her eyes, very serious",
10:"leans in, whispers",11:"looks into the dark, remembering",12:"looks over the shoulder into the dark",105:"voice rises, looks straight ahead",106:"freezes, whispers",107:"leans forward, intense",108:"lowers her eyes",109:"warm, steady look",
13:"bursts through the rooftop door with the flashlight, panting",14:"jumps, hand to chest",15:"laughs nervously, looks around",16:"smiles, nods to the side",17:"speaks slowly, lantern light from below",18:"leans in, eyes wide",19:"narrows his eyes, whisper-like intensity",
110:"tells it like a scene happening in front of him",111:"pulls back in fear",112:"calm and firm",20:"sudden understanding",21:"slow, grave",22:"nervous, wipes forehead with a sleeve",23:"counts slowly, grave",24:"mouth falls open, then speaks",25:"leans forward, moved",26:"firm, quiet strength",27:"curious, chin up",28:"looks across the dark horizon, wind in his shirt",
29:"looks up, worried",30:"stands up, decided",31:"stares in fear at the crowd out of frame",32:"moves forward, looks back over the shoulder",33:"shouts over the counter, waving a plain water bottle",34:"stands tall, calm but strong",35:"laughs with greed under the white lamp",36:"watches, very quiet",
37:"walks, speaks low and serious",38:"walks, looks up worried",39:"stops walking, grave",113:"walks, headlights pass behind",114:"looks down thinking",40:"stops, looks up",41:"looks down at him, then points ahead with his chin",42:"laughs, water drops on his face",43:"smiles warmly",44:"looks at the water, thoughtful",115:"calls out loudly, smiling",
45:"runs in with a phone glow on her face, triumphant",116:"raises his eyebrows",117:"tired smile",46:"shakes his head, amazed",47:"one eyebrow up, serious",48:"looks down, ashamed",49:"tender smile",50:"raises her eyes, grave",51:"determined",52:"exhales, relieved, comic",53:"thinks, curious",54:"slow, intense",55:"soft laugh, wet eyes",56:"hopeful",57:"certain, eyes shine",58:"starts to get up, comic hurry",59:"laughs softly, shakes her head",60:"warm and certain",61:"surprised, big eyes",62:"worried",63:"proud, phone glow on his face",64:"moved, gentle",65:"calm, sincere",66:"quiet, touched",67:"looks up, needs to know",68:"voice full of hope",69:"jumps up, warm light suddenly on her face",70:"sleepy happy smile, sunrise light",71:"looks straight into the camera, sincere"}
VOX=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"voices.json")))
RULES=" No music, no score. No text, no subtitles, no signs, no pictures or posters. Modest clothes, no makeup, no jewellery."
def line(i,dur):
    _,s,pl,txt,_=ALL[i]; loc,desc,snd=P[pl]
    import re; t=re.sub(r"\[.*?\]\s*","",txt)
    med=[{"role":"image_references","value":R[s]},{"role":"image_references","value":loc},{"role":"audio_references","value":VOX[str(i)][1]}]
    pr=(f"Stylized 3D animated film, cinematic, high detail. {CAM[i%5]} of {WHO[s]} on location: {desc}. Action: {ACT[i]}. "
        f"Speaks with natural emotion, lip-syncing exactly to the reference audio, every word said once: \"{t}\" "
        f"Only this one person is in focus in the frame, hands mostly out of frame, same face and outfit as the reference. Background sound clearly audible: {snd}."+RULES)
    return {"index":i,"params":{"model":"seedance_2_0_mini","prompt":pr,"duration":max(4,min(15,math.ceil(dur+0.5))),"resolution":"720p","bitrate_mode":"high","generate_audio":True,"genre":"drama","aspect_ratio":"16:9","medias":med}}
def shot(k,sec,desc,loc=None,people=False):
    pr=(f"Cinematic, dramatic, fast energetic camera movement, highly detailed realistic image. {desc[0].upper()+desc[1:]}. Strong motion in every second. "
        f"Audio: loud real natural sound of exactly this place. {'' if people else 'No people, no human figures.'}"+RULES)
    p={"model":"seedance_2_0_mini","prompt":pr,"duration":max(4,sec),"resolution":"720p","bitrate_mode":"high","generate_audio":True,"genre":"epic","aspect_ratio":"16:9"}
    if loc: p["medias"]=[{"role":"image_references","value":loc}]
    return {"index":k,"params":p}
# family establishing shots (after line, seconds, text, frame)
F=[(102,5,"Stylized 3D animated film. Family of five from the reference sits around the lantern on the dark rooftop, same faces and outfits, camera glides in from above the dark city, tea steams, wind moves the clothes, they talk quietly","200dc2da-0684-415e-bb07-c1db8861a343"),
(30,5,"Stylized 3D animated film. The shop from the reference in the blackout: the crowd of men pushes toward the light waving money, camera rushes over their heads to the shop, dust in headlights, nobody touches anybody","7218197b-d7e0-43b5-98f3-c7d211704d87"),
(42,5,"Stylized 3D animated film. Father and boy from the reference pull the bucket from the well and pour water into plastic cans, water splashes in lantern light, camera circles the well, same faces and outfits","5456cab8-ec6c-4eb7-a5d9-b6cc5df3e000")]
def shots():
    out=[]
    for a in A+AX:
        if a[2].startswith(("SCREEN","CARD")): continue
        loc="14a8831b-75c1-4c52-8351-91993ecffce0" if a[0] in (4,101,41) else None
        out.append(shot(1000+a[0],a[1],a[2],loc))
    return out+[shot(2000+f[0],f[1],f[2],f[3],True) for f in F]
if __name__=="__main__":
    out,D=sys.argv[1],json.load(open(sys.argv[2])); os.makedirs(out,exist_ok=True)
    q=[line(i,D[str(i)]) for i in ORDER]+shots()
    assert set(ACT)==set(ALL)
    for b in range(0,len(q),8): json.dump({"requests":q[b:b+8]},open(f"{out}/c{b//8+1}.json","w"))
    print(len(q),"clips",(len(q)+7)//8,"batches",sum(r["params"]["duration"] for r in q),"seconds",max(len(r["params"]["prompt"]) for r in q),"max prompt")
