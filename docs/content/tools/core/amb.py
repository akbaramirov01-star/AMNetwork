# Scene ambience bed (founder, 1 Dec 2026: "every scene needs its own sounds — city: cars, traffic lights,
# construction; old times: camels... sounds and voices, no music").
# Lays a real ambience recording under every scene of a finished video, using the scene timings in segs.json.
# usage: python core/amb.py WORKDIR IN.mp4 OUT.mp4
#   WORKDIR holds segs.json (written by build.py) and amb.json:
#   {"sfx": "/path/to/sfx/dir",              # files <name>.mp3 — Epidemic Sound SFX, one download per video
#    "bed": {"01": "rain", "04": ["room", "fire"], ..., "card": "rain"},   # every scene incl. "card"; a list layers sounds
#    "solo": ["02"],                          # scenes with no speech: bed is louder there
#    "gain": {"fire": 3}}                     # optional per-sound trim in dB
# Levels: under speech -30 LUFS, solo scenes -23 LUFS; the card fades the bed out. Video stream is copied.
# QA gate: fails if any 0.5 s window before the card is quieter than -42 dB RMS ("silent scene").
import os, sys, json, re, subprocess
SR = 48000; X = 0.35
os.chdir(sys.argv[1]); IN, OUT = os.path.abspath(sys.argv[2]), os.path.abspath(sys.argv[3])
A = json.load(open("amb.json")); SEG = json.load(open("segs.json"))
def sh(c):
    r = subprocess.run(c, shell=True, capture_output=True, text=True)
    if r.returncode: raise SystemExit(c[:300] + "\n" + r.stderr[-1500:])
    return r.stdout + r.stderr
def lufs(f):
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", sh(f"ffmpeg -nostats -i {f} -vn -af ebur128 -f null -"))
    return float(m[-1]) if m else -70.0
missing = [s["k"] for s in SEG if s["k"] not in A["bed"]]
if missing: raise SystemExit(f"AMB: no bed for scenes {missing} — every scene needs its own sound")
os.makedirs("amb", exist_ok=True); pos = {}; parts = []
for i, s in enumerate(SEG):
    k = s["k"]; names = A["bed"][k]; names = names if isinstance(names, list) else [names]  # several beds may share a scene
    d = s["dur"] + (X if i + 1 < len(SEG) else 0)
    fo = f"afade=t=out:st=0:d={d:.3f}" if k == "card" else f"afade=t=out:st={d - X:.3f}:d={X}"
    for j, name in enumerate(names):
        src = os.path.join(A["sfx"], name + ".mp3")
        if not os.path.exists(src): raise SystemExit(f"AMB: missing sound {src}")
        off = pos.get(name, 2.0); pos[name] = off + d
        tgt = (-23.0 if k in A.get("solo", []) else -30.0) + A.get("gain", {}).get(name, 0)
        raw = f"amb/r{k}_{j}.wav"
        sh(f"ffmpeg -v error -y -stream_loop -1 -ss {off:.3f} -i {src} -t {d:.3f} -ac 2 -ar {SR} {raw}")
        g = max(-30, min(30, tgt - lufs(raw)))
        sh(f"ffmpeg -v error -y -i {raw} -af volume={g:.2f}dB,afade=t=in:d={X if i else 0.05},{fo},adelay={int(s['start']*1000)}:all=1 amb/p{k}_{j}.wav")
        parts.append(f"amb/p{k}_{j}.wav")
ins = " ".join(f"-i {p}" for p in parts)
sh(f"ffmpeg -v error -y {ins} -filter_complex amix=inputs={len(parts)}:normalize=0:duration=longest -ac 2 amb/bed.wav")
sh(f"ffmpeg -v error -y -i {IN} -i amb/bed.wav -filter_complex \"[0:a]aresample={SR}[v];[1:a]aresample={SR}[b];[v][b]amix=inputs=2:normalize=0:duration=first[o]\" -map 0:v -map '[o]' -c:v copy -c:a pcm_s16le amb/mix.mov")
g = -16.0 - lufs("amb/mix.mov")
sh(f"ffmpeg -v error -y -i amb/mix.mov -c:v copy -af volume={g:.2f}dB,alimiter=limit=0.95 -c:a aac -b:a 192k -movflags +faststart {OUT}")
card = next(s["start"] for s in SEG if s["k"] == "card")
o = sh(f"ffmpeg -nostats -t {card:.2f} -i {OUT} -af asetnsamples={SR//2},astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level -f null -")
rms = [float(v) if v != "-inf" else -120 for v in re.findall(r"RMS_level=(-?[\w.]+)", o)]
quiet = [round(i * 0.5, 1) for i, v in enumerate(rms) if v < -42]
print("AMB OK" if not quiet else "AMB SILENT at", quiet or "", "| min window", round(min(rms), 1), "dB | LUFS", round(lufs(OUT), 1))
if quiet: raise SystemExit(1)
