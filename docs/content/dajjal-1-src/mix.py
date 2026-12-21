# Ambience + sfx bed under the voice; then final mux. No music anywhere.
import json, subprocess, numpy as np
SR = 48000
tl = json.load(open("b/timeline.json")); T = tl["total"]; N = int((T + 1) * SR)
def load(f, af=""):
    b = subprocess.run(f"ffmpeg -v error -i {f} {('-af ' + af) if af else ''} -ac 1 -ar {SR} -f f32le -", shell=True, capture_output=True).stdout
    return np.frombuffer(b, np.float32).copy()
def rms(x): return float(np.sqrt((x ** 2).mean()) + 1e-9)
# ambience per voice line index
AMB = {}
for i in range(0, 5): AMB[i] = "drought"
for i in range(5, 9): AMB[i] = "eve"
for i in range(9, 12): AMB[i] = "cave"
for i in (12, 13): AMB[i] = "eve"
for i in range(14, 22): AMB[i] = "drought"
AMB[19] = "eve"
for i in range(22, 28): AMB[i] = "rain"
AMB[28] = "rain"
for i in (29, 30, 31): AMB[i] = "drought"
for i in (32, 33): AMB[i] = "eve"
for i in (34, 36): AMB[i] = "fire"
AMB[35] = "river"
for i in (37, 38): AMB[i] = "room"
for i in (39, 40, 41): AMB[i] = "cave"
for i in range(42, 49): AMB[i] = "morn"
beds = {}
for n in set(AMB.values()):
    x = load(f"amb/{n}.mp3", "highpass=f=60"); x = x / rms(x) * 0.05; beds[n] = x  # equal loudness
va = sorted(tl["voice_at"], key=lambda v: v[1])
# segment boundaries: each line's bed runs from its start until the next line's start
segs = []
for k, (idx, at) in enumerate(va):
    st = 0.0 if k == 0 else at - 0.6
    en = T if k == len(va) - 1 else va[k + 1][1] - 0.6
    segs.append((AMB[idx], st, en))
# merge consecutive same beds
m = []
for s in segs:
    if m and m[-1][0] == s[0]: m[-1] = (s[0], m[-1][1], s[2])
    else: m.append(s)
amb = np.zeros(N, np.float32); F = int(1.5 * SR); off = {}
for name, st, en in m:
    a, b = int(st * SR), min(N, int(en * SR) + F)
    src = beds[name]; L = b - a
    o = off.get(name, 0); idxs = (np.arange(L) + o) % len(src); off[name] = (o + L) % len(src)
    seg = src[idxs].copy()
    ramp = np.ones(L, np.float32); f = min(F, L // 2)
    ramp[:f] = np.linspace(0, 1, f); ramp[-f:] = np.linspace(1, 0, f)
    amb[a:b] += seg * ramp
# cards: no voice -> ambience swells slightly there; add sfx
sfx = {"boom": load("amb/boom.mp3", "lowpass=f=220") , "heart": load("amb/heart.mp3"),
       "soft": None}
w = load("amb/drought.mp3", "highpass=f=400"); n = int(1.6 * SR); s = w[:n] * np.hanning(n) ; sfx["soft"] = s / rms(s) * 0.05
sfx["boom"] = sfx["boom"] / np.abs(sfx["boom"]).max() * 0.55
sfx["heart"] = sfx["heart"] / np.abs(sfx["heart"]).max() * 0.45
for name, at in tl["sfx_at"]:
    x = sfx[name]; a = int(at * SR); amb[a:a + len(x)] += x[:N - a]
voice = np.fromfile("b/voice.f32", np.float32); voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
# duck ambience under voice (envelope of voice)
env = np.convolve(np.abs(voice), np.ones(SR // 10) / (SR // 10), mode="same")
duck = np.where(env > 0.01, 0.45, 1.0).astype(np.float32)
duck = np.convolve(duck, np.ones(SR // 4) / (SR // 4), mode="same")
out = voice + amb * duck
out.astype(np.float32).tofile("b/mix.f32")
print("beds:", [(a, round(b, 1), round(c, 1)) for a, b, c in m])
