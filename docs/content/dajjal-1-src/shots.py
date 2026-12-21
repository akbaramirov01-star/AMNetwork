# Shot plan, Dajjal long #1. F = seedance_2_6_flash (12 cr / 8 s), W = seedance_2_6 (56 cr / 8 s), FAM = flash family.
import json, sys
STYLE = (" Photoreal cinematic documentary footage, 24fps, natural light, slow steady camera movement, rich detail, "
         "no people in close-up, no faces, no text, no captions, no logos, no crosses, no statues, no pictures of people.")
S = [
# ch0 cold open
("W1", "W", "A vast desert at dawn. The sun hangs low above the horizon and does not move, while clouds race across the sky in fast time-lapse around it and the dune shadows stay frozen. Slow push-in toward the motionless sun. Awe, silence, dread."),
("F01", "F", "A dark quiet bedroom at night. A smartphone lying face up on a wooden bedside table suddenly lights up, its screen only a soft blank white glow lighting the dark room. Static camera, slow focus pull."),
("F02", "F", "A single line of footprints across smooth desert sand leading toward a hazy horizon, strong wind blowing sand over the footprints and slowly erasing them. Low angle tracking shot."),
("F03", "F", "Ancient ruined stone city of a lost civilisation at dusk, broken columns and empty doorways, dust blowing through in the wind. Slow dolly forward."),
("F04", "F", "Dark storm clouds gathering over a vast empty plain, distant silent lightning flashing inside the clouds. Wide shot, slow tilt up."),
# ch1 palm trees
("F05", "F", "Early morning in an old date palm grove on the edge of an ancient Arabian town, soft sunlight through the fronds, mist on the ground. Slow dolly forward between the trunks."),
("F06", "F", "The same date palm grove at dusk, wind moving the fronds, long shadows growing between the trunks, the feeling that something is hidden there, but nothing is seen. Slow handheld push."),
("F07", "F", "Narrow empty mud-brick lanes of an ancient Arabian town in the evening, small oil lamps flickering in wall niches, dust in the air. Slow walk forward."),
("F08", "F", "Silhouettes of palm fronds rustling in strong wind against a deep orange sunset sky. Close shot, slight slow motion."),
# ch2 one eye
("F09", "F", "A long dark empty corridor of mirrors, a single bare lightbulb swinging slowly, reflections repeating endlessly into the dark. Slow push-in, eerie."),
("F10", "F", "Rain streaking down a window at night, a big city's lights blurred behind the glass, a single drop running down. Macro shot, shallow focus."),
("FAM1", "FAM", "eve|Keep the exact two characters and rooftop from the start image. The boy slowly turns his head toward his father as if asking a question; the father keeps looking at the city, then turns to the boy. String lights sway gently, city lights twinkle. Camera static. 3D animated feature film style."),
("FAM2", "FAM", "eve|Keep the exact two characters and rooftop from the start image. Slow push-in from behind the bench toward the city lights and the distant minaret; the father puts his arm around the boy's shoulders. Gentle wind, steam rising from the tea glasses. 3D animated feature film style."),
# ch3 forty days
("W2", "W", "A modern city skyline seen from a hill. Extreme time-lapse: traffic streams, crowds of tiny lights and clouds rush by day after day, but the sun stays fixed at exactly the same point high in the sky and the building shadows never move. Slow push-in. Unsettling, epic."),
("F11", "F", "A simple wall clock in a quiet sunlit room, its hands spinning extremely fast while the window light on the wall stays exactly the same. Static shot."),
("F12", "F", "The midnight sun circling low over a frozen arctic landscape of ice and snow, never setting, long golden light. Wide time-lapse."),
("F13", "F", "An empty prayer mat laid on a carpet in a quiet room, a patch of sunlight on it that does not move, a curtain moving softly in the breeze. Slow dolly in."),
("FAM3", "FAM", "eve|Keep the exact two characters and rooftop from the start image. The boy turns to his father with a worried, curious face; the father looks down at him kindly and nods. Camera slowly moves closer. 3D animated feature film style."),
("F14", "F", "Clear water pouring from an old brass jug into a stone basin at dawn, droplets catching the light. Slow motion close-up."),
# ch4 clouds
("W3", "W", "High aerial shot above the clouds: enormous dark rain clouds driven by a fierce wind sweep at incredible speed across a continent, rivers, mountains and city lights rushing past below. Epic, fast, ominous."),
("F15", "F", "A huge dark stadium seen from very far away, thousands of tiny phone screens lighting up one after another like a wave, only tiny silhouettes, no faces. Wide aerial shot."),
("F16", "F", "Glowing fibre optic cables in the dark, pulses of white light racing along them at great speed. Macro shot."),
("F17", "F", "An empty desert highway at dawn leading toward a distant city glowing with soft white light between dark mountains, calm and protected. Slow drone push forward."),
("F18", "F", "An empty mountain pass road at first light, mist rolling over the road, soft beams of light falling across it, peaceful and guarded. Slow drone shot."),
# ch5 rain and drought
("F19", "F", "Heavy rain falling on dark earth, then green crops sprouting and growing fast in time-lapse into a lush field. Low angle."),
("F20", "F", "A flock of fat sheep and cows walking home along a village dirt path at golden evening light, dust glowing. Wide shot from behind the herd, no people."),
("F21", "F", "Cracked dry earth under a white sun, a dead leafless tree, heat haze and dust blowing. Slow push-in."),
("F22", "F", "A lush green field that ends abruptly at a sharp line where cracked dry desert begins, aerial top-down drone shot slowly moving along the border."),
("FAM4", "FAM", "eve|Keep the exact two characters and rooftop from the start image. Night has fallen a little more. The boy sits forward with elbows on his knees and looks up at his father, puzzled; the father raises one finger gently as he begins to explain. Camera static, medium wide. 3D animated feature film style."),
# ch6 fire and garden
("W4", "W", "A dark valley at night with two rivers flowing side by side: one of calm clear blue water, the other flowing with roaring orange flames. Slow aerial descent between them, reflections, heat shimmer. Mysterious and awe-inspiring."),
("F23", "F", "A lush glowing paradise-like garden with fountains and flowers in shimmering light, slowly turning into glowing burning embers and smoke. One continuous slow dolly."),
("F24", "F", "Orange flames reflected in perfectly still dark water, then the reflection calms into cool blue water. Close shot, slow motion."),
("F25", "F", "An empty luxurious shopping mall at night, glowing shop windows and marble floors reflecting cold light, completely deserted, no brand names. Slow glide forward."),
("F26", "F", "A dim office at night, a laptop glowing on a desk, city lights outside the window, and a small folded prayer mat waiting on a chair in the corner. Slow push-in toward the prayer mat."),
# ch7 protection
("F27", "F", "The mouth of a mountain cave at dawn, golden light streaming in, soft mist drifting at the entrance. Slow push from inside the cave toward the light."),
("F28", "F", "View from deep inside a quiet cave looking out at the sky: clouds, sun and stars rush past in fast time-lapse outside, while inside everything stays still and calm. Static shot."),
# ch8 end
("W5", "W", "A tall white stone minaret on the eastern side of an old Middle Eastern city at dawn, the first rays of sunlight touching its top, mist over the rooftops. Slow majestic crane up. No people. Hopeful, triumphant."),
("F29", "F", "An ancient massive stone city gate standing empty in morning light, dust settling, birds flying past. Slow dolly toward the gate."),
("F30", "F", "Sunrise over the earth: the sun finally moves and rises, clouds parting, light spreading across hills and a sleeping city. Wide time-lapse."),
# ch9 morning rooftop
("FAM5", "FAM", "morn|Keep the exact two characters, outfits and rooftop from the start image. The boy looks up at his father and asks something; the father smiles and looks down at the closed Quran in his hands. Pigeons move on the wall. Camera static. 3D animated feature film style."),
("FAM6", "FAM", "morn|Keep the exact two characters, outfits and rooftop from the start image. The father opens the Quran on his lap and the boy leans in to look at it together with him; morning sun rises behind the minaret. Slow push-in. 3D animated feature film style."),
("FAM7", "FAM", "morn|Keep the exact two characters, outfits and rooftop from the start image. Wide shot slowly pulling back and rising above the rooftop: father and son sit together reading, pigeons take off, the old city glows in morning sun. 3D animated feature film style."),
]

if __name__ == "__main__":
    MED = {"eve": None, "morn": None}
    if len(sys.argv) > 2:
        MED.update(json.loads(sys.argv[2]))
    reqs = []
    for i, (k, kind, p) in enumerate(S):
        if kind == "FAM":
            st, p = p.split("|", 1)
            prm = {"model": "seedance_2_6_flash", "duration": 8, "resolution": "720p", "aspect_ratio": "16:9",
                   "prompt": p + " No text.", "medias": [{"role": "start_image", "value": MED[st]}]}
        else:
            prm = {"model": "seedance_2_6_flash" if kind == "F" else "seedance_2_6", "duration": 8,
                   "resolution": "720p", "aspect_ratio": "16:9", "prompt": p + STYLE}
        reqs.append({"index": i, "key": k, "params": prm})
    json.dump(reqs, open(sys.argv[1], "w"))
    n = {"F": 0, "W": 0, "FAM": 0}
    for _, kind, _ in S: n[kind] += 1
    print(n, "credits:", n["F"] * 12 + n["W"] * 56 + n["FAM"] * 12)
