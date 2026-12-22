"""Clip plan. python3 plan.py outdir -> request batches of 8 for seedance_2_0_mini."""
import json,sys,os,math,re
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
from script import ALL,ORDER,SH
J=lambda f:json.load(open(os.path.join(HERE,f)))
IMG={k:v[1] for k,v in J("images.json").items()};VOX=J("voices.json");DUR=J("durations.json")
R={"M":"69e91473-f7d5-454f-9ed8-f5d9fb896798","Y":"33a401b6-12ed-4a58-9cc6-791854288fdc","H":"3a520437-5bfb-4ec6-8f92-305a438b8043","HS":IMG["1"],
"K":"6362254a-92b2-4a1d-a3cb-6d8f0c5ebf6b","A":"eadf09aa-e7d2-4441-8b90-f0b30c066584","I":"47ec19ba-867c-4671-8e83-e96d8dc3d155","O":IMG["2"],"S":IMG["3"]}
WHO={"M":"the 14-year-old girl from the first reference (round thin glasses, cream hijab fully covering hair and neck, dark teal long coat)",
"Y":"the boy from the first reference (curly dark hair, olive green jacket)","H":"the bearded father from the first reference (dark green overshirt, white t-shirt)",
"HS":"the bearded father from the first reference (charcoal grey suit, white shirt, dark tie)",
"K":"the mother from the first reference (sand-beige hijab, dusty-rose abaya, bare natural face)","A":"the grandmother from the first reference (white hijab, grey wool shawl)",
"I":"the uncle from the first reference (white cap, white beard, mustard-brown sweater)","O":"the old bald company director from the first reference (navy suit)","S":"the big baker from the first reference (white skullcap, grey-black beard, floured cream apron)"}
P={"bus":("11","inside a city bus, park passing in the window, sun flicker","bus engine, brakes hiss, street traffic, passengers murmur"),
"bench":("12","a bench under a big plane tree in a park next to a busy street, leaves falling","birds, wind in leaves, passing cars, a bus, children far away"),
"office":("13","a closing office with cardboard boxes, rain on the window","heavy rain on glass, boxes sliding, distant thunder, office hum"),
"car":("14","driver's seat of a parked old car at night in heavy rain, red and amber lights","rain drumming on the car roof, wipers, passing cars on wet road"),
"kitchen":("15","a warm family kitchen in the morning, steam from the kettle","boiling kettle, spoons and cups, birds and street through the window"),
"masjid":("16","an old masjid hall in rays of afternoon sun with dust","birds outside, footsteps on carpet, wind in the shutters, distant street"),
"dinner":("17","a cosy dining room in the evening, soup and bread on the table, warm lamp","spoons and plates, pouring tea, evening street outside"),
"home":("17","a cosy dining room in the evening, warm lamp","door closing, plates, evening street outside, kettle"),
"night":("18","a dark home hallway beside a half-open door with warm light","night crickets, clock ticking, wind in the window, a dog far away"),
"hall":("18","a dark home hallway, stripe of warm light from the half-open door on the face","clock ticking, wind in the window, crickets, floor creaks"),
"kids":("19","a boy's bedroom at night in moonlight","crickets, wind in the curtain, clock ticking, blanket rustle"),
"grandma":("20","grandmother's sunny room, lace curtain moving in the wind","birds, wind in the curtain, tea glasses, voices of the street outside"),
"bakery":("21","a small street bakery, stone oven burning, flour in sun rays","roaring oven fire, dough slaps, bread trays, street outside"),
"table":("17","a cosy dining room in the evening, food on the table, warm lamp","family dinner: spoons, plates, tea pouring, laughter in the next room")}
CAM=["Close-up, slow push-in","Medium close-up, slight handheld movement","Tight close-up, moving light on the face","Three-quarter close-up, camera arcs slowly","Low-angle close-up, hair or fabric moving in the air"]
ACT={1:"presses close to the bus window, looks out, eyes wide, bus shakes",2:"wipes the fogged window with a sleeve, stares out",3:"sits on the bench, loosens his tie, looks at the street",4:"turns from the window to the camera, eyes wet",
5:"stands behind the desk, cannot hold the look, shakes his head",6:"freezes, blinks, looks around",7:"pushes a cardboard box forward, lowers his eyes",8:"grips the steering wheel, red light sweeps across his face",9:"wipes his face with a sleeve, lifts his chin",
10:"runs in holding a dark tie, laughing",11:"ties the tie, smiles with worried eyes",12:"puts bread on the table, looks at him carefully",13:"grabs a leather briefcase, backs toward the door",14:"waves an old plain phone, rolls her eyes",15:"bends slightly, soft smile",16:"turns away, shoulders drop",
17:"holds a phone to his ear, smile slowly disappears, midday sun",18:"holds a phone to his ear, stands up offended, strong wind, orange evening light",19:"kneels on the carpet, palms raised, eyes down",20:"sits upright at the table, laughs, looks down under the table and points down with one finger",21:"laughs and wags a finger",22:"reaches for bread, booming",23:"stirs soup, avoids eyes",24:"puts down a glass, looks steadily",25:"coughs, looks down",
26:"hand on the window glass, light of passing cars runs over her face",27:"jumps up from the seat as the bus jerks forward",28:"comes in, drops into a chair, forces a smile",29:"pours tea, watches him",30:"rubs his neck, looks away",31:"looks down fast, blinks",
32:"kneels in the warm lamp light, palms raised, shoulders shake",33:"stands in the dark, hand over her mouth, then whispers",34:"leans over, shakes the blanket, urgent",35:"sits up in bed, messy hair, rubs an eye",36:"sits on the edge, moonlight on her face",37:"stops, eyes fill with tears",38:"hides her face for a second, then looks up",39:"shakes coins out of a glass jar, excited",40:"laughs, wipes her cheek",
41:"climbs onto the sofa, frowning",42:"straightens up, very firm",43:"leans forward, hurt",44:"looks at the window, remembering",45:"moves closer",46:"looks at her hands, soft",47:"lifts her eyes, calm and strong, sunlight on the face",48:"looks around the room, searching",49:"laughs, shakes her head",50:"stands in the doorway, comes into the light",51:"spins around",52:"voice breaks, half smile",53:"stands up fast",
54:"stops in front of the bench, brave little smile, morning wind",55:"jumps up, papers fly",56:"salutes, grinning, backpack bouncing",57:"covers his eyes for a second, looks up",58:"steps closer, tears and a smile",59:"shakes her head, sincere",60:"holds out an open palm with coins and one blue button",61:"laughs with tears, looks at the button",62:"steps from behind the tree, warm",63:"looks down, ashamed",64:"kind and firm, wind in the hijab",65:"raises a finger, guilty grin",66:"turns sharply, comic shock",67:"runs in, out of breath, waves an arm",68:"catches his breath, serious, hand on his own chest",
69:"slides loaves with a wooden peel, turns, flour dust flies",70:"wipes flour off his sleeve, honest smile",71:"stops, raises an eyebrow, laughs",72:"counts on his fingers, happy",73:"pops up from behind the counter, nose over the bread",74:"laughs loudly, points at the sink",75:"holds a warm loaf, looks at it, thoughtful",
76:"laughs, turns to the camera, steam and warm light",77:"raises a tea glass, eyes shine",78:"looks straight into the camera, sincere, slow push-in",79:"looks straight into the camera, warm, slow push-in"}
SUIT={"bus","bench","office","car","kitchen","masjid","home","bakery"}
SHORT={45,66,71}   # under 2 s, too short for an audio reference: the clean voice goes on in the edit
RULES=" No music, no score. No text, no subtitles, no signs, no pictures, photos or posters. Modest clothes, no makeup, no jewellery."
who=lambda i:"HS" if ALL[i][1]=="H" and ALL[i][2] in SUIT else ALL[i][1]
# notes for retakes (what went wrong in the first take)
BARE="The wall behind is completely bare plaster, no frames, the camera stays on the face and does not turn."
GL="She wears her round thin glasses in every single frame, the whole face is visible from the first frame."
NB="No backpack and no straps, only the olive green jacket and white t-shirt."
FIX={5:"Head, shoulders and suit are fully visible from the very first frame.",13:"He stays in front of the kitchen window. "+BARE,16:GL,20:"No feet and no shoes in the frame, only head, shoulders and hands. "+NB+" "+BARE,22:"No flashlight, no torch, only bread in his hand. "+BARE,34:"She already leans over the bed in the first frame. "+GL+" "+BARE,
35:NB+" "+BARE,38:GL+" "+BARE,39:NB+" "+BARE,43:GL,73:"Behind him only the oven and shelves with bread, no frames on the wall.",77:"Nobody else in the background. "+BARE,78:"Nobody else in the background. "+BARE,79:"She sits alone in front of a plain wall, the background is empty: no other people, no table behind her. "+BARE}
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
LOC={1004:"12",1007:"13",1009:"14",1018:"12",1025:"17",1027:"12",1033:"15",1039:"19",1068:"21",1074:"21"}
def shot(k,sec,desc,flag):
    pr=("Stylized 3D animated film, cinematic, dramatic, fast energetic camera movement, high detail. "+desc[0].upper()+desc[1:]+(". The place is exactly the one from the reference image" if k in LOC else "")+". Strong motion in every second. "
        "Audio: loud real natural sound of exactly this place. "+("" if flag else "No people, no human figures.")+RULES)
    return clip(k,sec,pr,[{"role":"image_references","value":IMG[LOC[k]]}] if k in LOC else None,"epic")
# people together: id -> (cast, place, text)
G={2007:(["HS"],"13","Night, pouring rain: the man in the charcoal suit from the first reference walks out of an office building into the storm carrying a cardboard box, wind tears papers out of the box, headlights sweep past, camera circles him"),
2013:(["HS","Y"],"15","The father in the charcoal suit hurries through the kitchen with a leather briefcase to the door, the boy runs after him waving, chair wobbles, steam, camera follows fast"),
2017:(["HS"],"12","The man in the charcoal suit sits alone on the park bench with a briefcase, only men in suits with briefcases hurry past in both directions blurred, no women at all, pigeons burst into the air, camera pushes in"),
2020:(["H","K","Y","M","A","I"],"17","Exactly six different people around the round table: one father, one mother in beige hijab, one boy, one girl with glasses and cream hijab, one grandmother, one white-bearded uncle, bowls passed around, steam, laughing, bare walls without frames, slow camera push-in from one side"),
2055:(["HS","M","Y"],"12","The girl in an ankle-length teal coat over a long wide dark skirt and the boy from the references run across the park toward the father in the charcoal suit on the bench, he jumps to his feet, leaves whirl, camera runs beside them, they stop in front of him"),
2062:(["HS","K","M","Y"],"12","The family from the references sits side by side on the park bench, the girl in an ankle-length teal coat over a long wide dark skirt: boy next to father, girl next to mother, sharing bread from a paper bag, laughing, pigeons, golden light, a bus passes, camera pulls back and up"),
2072:(["HS","S","Y"],"21","The father in the charcoal suit writes in the account book at the wooden counter, the big baker slides hot loaves out of the oven, the boy smells the bread, flour flies, camera moves fast through the bakery"),
2076:(["H","K","Y","M","A","I"],"17","The family from the references around the evening table listens to the father telling a story with big gestures, everyone bursts out laughing, bread, steam, warm lamp, camera pushes in over the table")}
def group(k):
    c,loc,t=G[k];return clip(k,5,"Stylized 3D animated film, cinematic, high detail, energetic. "+t+". Same faces and outfits as the references, exactly these people, nobody twice, men and women do not touch. Audio: loud real natural sound of this place, no understandable words."+RULES,
        [{"role":"image_references","value":R[x]} for x in c]+[{"role":"image_references","value":IMG[loc]}],"drama")
def jobs(): return [line(i) for i in ORDER if i!=80]+[shot(*s) for s in SH]+[group(k) for k in G]
if __name__=="__main__":
    out=sys.argv[1];os.makedirs(out,exist_ok=True);q=jobs();assert set(ACT)==set(ALL)-{80}
    if len(sys.argv)>2: q=[r for r in q if str(r["index"]) in sys.argv[2].split(",")]
    for b in range(0,len(q),12): json.dump({"requests":q[b:b+12]},open(f"{out}/c{b//12+1}.json","w"))
    print(len(q),"clips",(len(q)+11)//12,"batches",sum(r["params"]["duration"] for r in q),"seconds",max(len(r["params"]["prompt"]) for r in q),"max prompt")
