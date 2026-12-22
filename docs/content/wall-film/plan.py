"""Clip plan. python3 plan.py outdir -> request batches of 8 for seedance_2_0_mini."""
import json,sys,os,math,re
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from script import ALL,ORDER,SH
J=lambda f:json.load(open(os.path.join(HERE,f)))
IMG={k:v[1] for k,v in J("images.json").items()};VOX=J("voices.json");DUR=J("durations.json")
R={"M":"69e91473-f7d5-454f-9ed8-f5d9fb896798","Y":"33a401b6-12ed-4a58-9cc6-791854288fdc","H":"3a520437-5bfb-4ec6-8f92-305a438b8043",
"K":"6362254a-92b2-4a1d-a3cb-6d8f0c5ebf6b","A":"eadf09aa-e7d2-4441-8b90-f0b30c066584","I":"47ec19ba-867c-4671-8e83-e96d8dc3d155","R":IMG["1"]}
WHO={"M":"the 14-year-old girl from the first reference (round thin glasses, cream hijab fully covering hair and neck, dark teal long coat)",
"Y":"the boy from the first reference (curly dark hair, olive green jacket)","H":"the bearded father from the first reference (dark green overshirt, white t-shirt)",
"K":"the mother from the first reference (sand-beige hijab, dusty-rose abaya, bare natural face)","A":"the grandmother from the first reference (white hijab, grey wool shawl)",
"I":"the uncle from the first reference (white cap, white beard, mustard-brown sweater)","R":"the rescue worker from the first reference (orange helmet with head lamp, dusty orange jacket)"}
P={"van":("11","inside an old white minibus on a mountain road in a storm, everything shakes, lightning outside","roaring old engine, heavy rain, thunder, rattling windows"),
"tunnel":("12","a dark mountain tunnel sealed by rocks, an old white minibus with headlights, warm lantern light, dust in the beams","dripping water, wind howling through cracks, small stones falling, echo"),
"wall":("13","in front of a wall of fallen rocks in a dark tunnel, flashlight beam in dust","heavy dull knocks from behind the rocks, pebbles rolling, dripping water"),
"dark":("14","a pitch dark tunnel, only cold blue phone glow on the face, side of an old minibus behind","water drops with echo, wind moaning through gaps, rocks creaking"),
"hole":("15","a hole broken through a wall of rocks, golden sunrise light and dust pour in","shovels, stones thrown aside, excavator engine, distant shouting"),
"out":("16","a mountain road at sunrise after the storm, waterfalls and fog behind","waterfall, many birds, wind, dripping leaves")}
CAM=["Close-up, slow push-in","Medium close-up, slight handheld movement","Tight close-up, moving light on the face","Three-quarter close-up, camera arcs slowly","Low-angle close-up, hair or fabric moving in the air"]
ACT={1:"points at the window, terrified, thrown from side to side",2:"turns the steering wheel hard, leans forward",3:"coughs in the dust, looks behind and back",4:"steps through the dust, looks from side to side, protective",5:"presses an ear toward the rocks, raises a finger to his lips",6:"stares at the rocks, step back",7:"slowly turns his head to the camera, eyes huge",
8:"sits down on a blanket, lantern light from below",9:"throws up his arms",10:"calmly sits down, wraps her hands in the sleeves",11:"leans toward the lantern like opening a secret",12:"draws in the dust with a finger, looks up",13:"leans in, whispers",14:"narrows his eyes, lantern flickers",15:"tells it with intensity",16:"raises his eyebrows",17:"smiles",18:"stacks one fist on the other like blocks, intense",19:"voice rises, fire-colored lantern light on his face",20:"slowly shakes her head",
21:"backs away from the rocks",22:"wipes sweat from his forehead with the sleeve, forced grin",23:"hugs her knees, looks up",24:"looks straight and serious",25:"looks over the shoulder into the dark",26:"makes a small ring with thumb and forefinger, grave",27:"looks at the ring of her own fingers, shocked",28:"leans in, moved",29:"pauses, nods slowly, grave",30:"speaks slowly, drops his voice",31:"freezes, whispers",32:"shakes his head slowly",33:"slow, every word heavy, leans to the camera",34:"covers her mouth, then whispers",35:"calm and clear",
36:"turns around in panic, arms searching",37:"face appears in the dark, calm",38:"lifts a phone, blue light hits her face, smile",40:"looks up from the glow, quiet",41:"grave, looks into the dark",42:"slow, describing it",43:"mouth open",44:"leans in, worried",45:"calm, strong",46:"looks around at the dark rocks",47:"lifts one finger, eyes shine",48:"soft, sudden understanding",49:"smiles with wet eyes, strong",50:"amazed laugh",51:"leans forward, intense",52:"looks up as if seeing the rain",53:"smiles, eyes closed for a moment",
54:"stands in front of the rocks from the first frame, jumps back, screams, stones roll",55:"turns, waves an arm to the side, shouts",56:"eyes closed, palms raised, trembling",57:"pushes his head and shoulders through the hole, dust falling, light behind",58:"laughs and wipes tears with his sleeve",59:"laughs, wipes dust off his face",60:"runs into the light, laughing",61:"looks at the valley, wind in the hijab",62:"turns to the side, gentle",63:"looks into the camera, serious",64:"crouches a little, warm",65:"tilts his head",66:"laughs softly, shakes his head",67:"drops his shoulders, comic exhaustion",68:"looks straight into the camera, sincere, slow push-in"}
SHORT={7,13,16,31,48,62,65}   # under 2 s, too short for an audio reference: the clean voice goes on in the edit
CARD={39,69}   # voice over the site screen
RULES=" No music, no score. No text, no subtitles, no signs, no pictures, photos or posters. Modest clothes, no makeup, no jewellery."
who=lambda i:ALL[i][1]
GL="She wears her round thin glasses in every single frame."
FIX={i:GL for i in ALL if ALL[i][1]=="M"};FIX.update({i:"No flashlight in his hands." for i in ALL if ALL[i][1]=="I"});FIX.update({i:"No backpack." for i in ALL if ALL[i][1]=="Y"})
def line(i):
    _,_,pl,txt,_=ALL[i];s=who(i);loc,desc,snd=P[pl];t=re.sub(r"\[.*?\]\s*","",txt)
    med=[{"role":"image_references","value":R[s]},{"role":"image_references","value":IMG[loc]}]+([] if i in SHORT else [{"role":"audio_references","value":VOX[str(i)][1]}])
    pr=(f"Stylized 3D animated film, cinematic, high detail. {CAM[i%5]} of {WHO[s]} on location: {desc}. Action: {ACT[i]}. "
        f"Speaks with natural emotion, {'' if i in SHORT else 'lip-syncing exactly to the reference audio, '}every word said once: \"{t}\" "
        f"Only this one person is in focus in the frame, same face and outfit as the reference. Background sound clearly audible: {snd}. {FIX.get(i,'')}"+RULES)
    return clip(i,math.ceil(DUR[str(i)]+0.5),pr,med,"drama")
def clip(k,d,pr,med,g):
    p={"model":"seedance_2_0_mini","prompt":pr,"duration":max(4,min(15,d)),"resolution":"720p","bitrate_mode":"high","generate_audio":True,"genre":g,"aspect_ratio":"16:9"}
    if med: p["medias"]=med
    return {"index":k,"params":p}
LOC={1002:"12",1005:"13",1035:"12",1056:"13",1060:"16",1067:"16"}
def shot(k,sec,desc,flag=None):
    pr=("Stylized 3D animated film, cinematic, dramatic, fast energetic camera movement, high detail. "+desc[0].upper()+desc[1:]+(". The place is exactly the one from the reference image" if k in LOC else "")+". Strong motion in every second. "
        "Audio: loud real natural sound of exactly this place. "+("" if flag else "No people, no human figures.")+RULES)
    return clip(k,sec,pr,[{"role":"image_references","value":IMG[LOC[k]]}] if k in LOC else None,"epic")
# people together: id -> (cast, place, text)
G={2004:(["H","Y","M"],"12","Dust everywhere: the father, the boy and the girl from the references climb out of the old white minibus in the sealed dark tunnel, coughing, stones still falling, headlights cut through the dust, handheld camera"),
2010:(["H","K","Y","M","A","I"],"12","Exactly six different people from the references sit in a circle around the lantern on blankets in front of the minibus: one father, one mother in beige hijab, one boy, one girl with glasses, one grandmother, one white-bearded uncle, dust in headlights, shadows on the rocks, camera glides in"),
2022:(["Y","I"],"13","The boy and the white-bearded uncle from the references in front of the wall of rocks: a heavy blow, stones roll down, both jump back, dust falls from the ceiling, camera shakes"),
2038:(["M","Y","K"],"14","The girl from the references holds a glowing phone in total darkness, the boy and the mother lean in from both sides, blue light on their faces, breath visible in the cold air, camera circles slowly"),
2055:(["H","Y","I"],"12","The father, the boy and the uncle from the references run and duck behind the old white minibus, stay crouched behind it on their feet, covering their heads with their arms, stones crash from the ceiling, a cloud of dust rolls over them, the tunnel is completely sealed by rocks, no opening, no sky, no moon, camera shakes"),
2060:(["H","Y","I"],"15","The father, the boy and the white-bearded uncle from the references climb out through the hole in the rocks into golden sunrise light, dust, laughing, camera moves backward in front of them")}
def group(k):
    c,loc,t=G[k];return clip(k,5,"Stylized 3D animated film, cinematic, high detail, energetic. "+t+". Same faces and outfits as the references, exactly these people, nobody twice, men and women do not touch. Audio: loud real natural sound of this place, no understandable words."+RULES,
        [{"role":"image_references","value":R[x]} for x in c]+[{"role":"image_references","value":IMG[loc]}],"drama")
def jobs(): return [line(i) for i in ORDER if i not in CARD]+[shot(*s) for s in SH]+[group(k) for k in G]
if __name__=="__main__":
    out=sys.argv[1];os.makedirs(out,exist_ok=True);q=jobs();assert set(ACT)==set(ALL)-CARD
    if len(sys.argv)>2: q=[r for r in q if str(r["index"]) in sys.argv[2].split(",")]
    for b in range(0,len(q),12): json.dump({"requests":q[b:b+12]},open(f"{out}/c{b//12+1}.json","w"))
    print(len(q),"clips",(len(q)+11)//12,"batches",sum(r["params"]["duration"] for r in q),"seconds",max(len(r["params"]["prompt"]) for r in q),"max prompt")
