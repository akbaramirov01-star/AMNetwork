# Dajjal long #1 — editor. 1280x720, 30 fps. Voice lines vo/NN.mp3, clips v/NAME.mp4, stills st/*.png.
import os, sys, json, subprocess, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
os.chdir(os.path.dirname(os.path.abspath(__file__)))
W, H, FPS, SR = 1280, 720, 30, 48000
FB = "../sg/fonts/Montserrat-800.ttf"; FT = "../sg/fonts/Montserrat-900.ttf"
X = 0.4            # crossfade between pieces
os.makedirs("b", exist_ok=True)

def sh(c):
    r = subprocess.run(c, shell=True, capture_output=True, text=True)
    if r.returncode: raise SystemExit(c[:400] + "\n" + r.stderr[-1500:])
    return r.stdout
def dur(f): return float(sh(f"ffprobe -v error -show_entries format=duration -of csv=p=0 {f}"))

M54_134 = "Sahih Muslim · Book 54, Hadith 134"
# Timeline: (kind, payload). kinds: card(title, sub, secs, sfx) | line(idx, clips, caption, pad, extra)
T = [
 ("line", 0, ["W1"], None, 0.6, {}),
 ("line", 1, ["F01", "W1"], None, 0.5, {}),
 ("line", 2, ["F02", "F04"], "Sahih al-Bukhari 7131", 0.5, {}),
 ("line", 3, ["F04", "F02", "W1"], None, 0.6, {}),
 ("line", 4, ["W3", "F04"], None, 0.4, {}),
 ("card", "THE DAJJAL", "40 DAYS THAT WILL TEST THE WORLD", 3.2, "boom"),
 ("card", "1", "THE PALM TREES", 2.2, "soft"),
 ("line", 5, ["F08", "F06", "F08"], M54_134, 0.5, {}),
 ("line", 6, ["F07", "F06"], M54_134, 0.4, {}),
 ("line", 7, ["F08", "F07", "F06", "F08"], M54_134, 0.6, {}),
 ("line", 8, ["F01", "F09"], None, 0.6, {}),
 ("card", "2", "ONE WORD ON HIS FOREHEAD", 2.2, "soft"),
 ("line", 9, ["F09", "F01"], "Sahih al-Bukhari 7131", 0.5, {}),
 ("line", 10, ["F09"], "Sahih Muslim · Book 54, Hadith 129", 0.4, {}),
 ("line", 11, ["F01", "F01", "F09"], None, 0.7, {}),
 ("line", 12, ["FAM1"], None, 0.3, {}),
 ("line", 13, ["FAM1", "img:eve"], None, 0.5, {}),
 ("card", "3", "FORTY DAYS", 2.2, "soft"),
 ("line", 14, ["W2"], M54_134, 0.3, {}),
 ("line", 15, ["black"], None, 1.2, {"big": "40 DAYS", "sfx": "heart"}),
 ("line", 16, ["W2", "F12", "F11", "W2"], M54_134, 0.6, {"count": ["ONE DAY  =  A YEAR", "ONE DAY  =  A MONTH", "ONE DAY  =  A WEEK", "THE REST  =  LIKE YOUR DAYS"]}),
 ("line", 17, ["F11", "F12", "W2"], None, 0.5, {}),
 ("line", 18, ["F13"], None, 0.2, {}),
 ("line", 19, ["FAM3"], None, 0.4, {}),
 ("line", 20, ["F13", "F14"], M54_134, 0.6, {}),
 ("line", 21, ["F14", "F12", "F13"], None, 0.6, {}),
 ("card", "4", "LIKE CLOUDS DRIVEN BY THE WIND", 2.2, "soft"),
 ("line", 22, ["W3"], M54_134, 0.4, {}),
 ("line", 23, ["F15", "F15", "W3"], "Interpretation · Allah knows best", 0.5, {}),
 ("line", 24, ["W3"], None, 0.1, {}),
 ("line", 25, ["black"], None, 1.0, {"sfx": "boom"}),
 ("line", 26, ["F18", "F18"], "Sahih al-Bukhari 1881", 0.5, {}),
 ("line", 27, ["F18", "F15"], None, 0.6, {}),
 ("card", "5", "RAIN AND DROUGHT", 2.2, "soft"),
 ("line", 28, ["F19", "F20"], M54_134, 0.4, {}),
 ("line", 29, ["F21", "F02"], M54_134, 0.5, {}),
 ("line", 30, ["F02", "F21"], None, 0.5, {}),
 ("line", 31, ["F20", "F19", "F21"], None, 0.8, {}),
 ("line", 32, ["FAM4"], None, 0.3, {}),
 ("line", 33, ["FAM4", "img:eve"], None, 0.6, {}),
 ("card", "6", "HIS FIRE IS A GARDEN", 2.2, "soft"),
 ("line", 34, ["W4", "F24"], "Sahih Muslim · Book 54, Hadith 128", 0.5, {}),
 ("line", 35, ["W4", "F24"], "Sahih Muslim · Book 54, Hadith 129", 0.5, {}),
 ("line", 36, ["F24", "W4"], None, 0.6, {}),
 ("line", 37, ["F09", "F11", "F26t"], "Interpretation · Allah knows best", 0.5, {}),
 ("line", 38, ["F26t", "F13"], None, 0.6, {}),
 ("card", "7", "THE PROTECTION", 2.2, "boom"),
 ("line", 39, ["F27"], "Sahih Muslim · Book 6, Hadith 311", 0.5, {}),
 ("line", 40, ["F28", "F27"], "Quran · Surah Al-Kahf 18:1-10", 0.5, {}),
 ("line", 41, ["F27", "F28"], M54_134, 0.7, {}),
 ("card", "8", "THE END OF THE LIAR", 2.2, "soft"),
 ("line", 42, ["F18"], None, 0.4, {}),
 ("line", 43, ["W5", "F18"], M54_134, 0.6, {}),
 ("line", 44, ["F30", "W5"], None, 0.8, {}),
 ("line", 45, ["FAM5"], None, 0.3, {}),
 ("line", 46, ["FAM5", "FAM6"], None, 0.3, {}),
 ("line", 47, ["FAM6"], None, 0.5, {}),
 ("line", 48, ["FAM7", "img:morn"], None, 1.0, {}),
 ("card", "LEARN THE FIRST 10 VERSES OF AL-KAHF", "Sources in the description · Not a fatwa · AI-animated", 4.5, "soft"),
]

def font(p, s): return ImageFont.truetype(p, s)
def png_overlay(path, caption=None, big=None, label=True):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if label:
        f = font(FB, 15); t = "Not a fatwa · AI-animated"; w = d.textlength(t, font=f)
        d.text((W - w - 22, 18), t, font=f, fill=(255, 255, 255, 150))
    if caption:
        f = font(FB, 22); w = d.textlength(caption, font=f)
        d.rounded_rectangle([34, H - 74, 34 + w + 32, H - 30], 10, fill=(0, 0, 0, 165))
        d.rectangle([34, H - 74, 38, H - 30], fill=(214, 172, 80, 255))
        d.text((52, H - 66), caption, font=f, fill=(240, 214, 150, 255))
    if big:
        sz = 64
        while d.textlength(big, font=font(FT, sz)) > W - 140: sz -= 2
        f = font(FT, sz); w = d.textlength(big, font=f)
        d.text(((W - w) / 2 + 3, H / 2 - sz / 2 + 3), big, font=f, fill=(0, 0, 0, 170))
        d.text(((W - w) / 2, H / 2 - sz / 2), big, font=f, fill=(255, 226, 150, 255))
    im.save(path)

def card_png(path, title, sub):
    im = Image.new("RGB", (W, H), (0, 0, 0)); d = ImageDraw.Draw(im)
    if title.isdigit():
        f = font(FT, 120); w = d.textlength(title, font=f); d.text(((W - w) / 2, 200), title, font=f, fill=(214, 172, 80))
        f2 = font(FB, 40); w = d.textlength(sub, font=f2); d.text(((W - w) / 2, 380), sub, font=f2, fill=(235, 235, 235))
    else:
        sz = 72
        while d.textlength(title, font=font(FT, sz)) > W - 120: sz -= 2
        f = font(FT, sz); w = d.textlength(title, font=f); d.text(((W - w) / 2, 270), title, font=f, fill=(214, 172, 80))
        f2 = font(FB, 26 if len(sub) > 40 else 32); w = d.textlength(sub, font=f2); d.text(((W - w) / 2, 290 + sz), sub, font=f2, fill=(225, 225, 225))
    im.save(path)

cursor = {}
def piece(src, p, out):
    """Render p seconds (+X overlap) of src to out, 1280x720 30fps, no audio."""
    q = p + X
    if src == "black":
        sh(f"ffmpeg -v error -y -f lavfi -i color=c=black:s={W}x{H}:r={FPS} -t {q:.3f} -pix_fmt yuv420p -c:v libx264 -crf 18 {out}"); return
    if src.startswith("img:"):
        img = f"st/{src[4:]}.png"; n = int(q * FPS)
        sh(f"ffmpeg -v error -y -loop 1 -i {img} -vf \"scale=2560:-1,zoompan=z='1.0+0.06*on/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s={W}x{H}:fps={FPS}\" -frames:v {n} -pix_fmt yuv420p -c:v libx264 -crf 18 {out}"); return
    f = f"v/{src}.mp4"; L = dur(f) - 0.1; c = cursor.get(src, 0.0)
    if L - c >= q: a, b = c, c + q; cursor[src] = b
    elif L - c >= q * 0.62: a, b = c, L; cursor[src] = 0.0
    else:
        a, b = 0.0, min(L, q); cursor[src] = b if b < L else 0.0
    speed = (b - a) / q
    sh(f"ffmpeg -v error -y -ss {a:.3f} -t {b - a:.3f} -i {f} -an -vf \"setpts=PTS/{speed:.4f},fps={FPS},scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},trim=duration={q:.3f}\" -pix_fmt yuv420p -c:v libx264 -crf 18 {out}")

def chain(files, durs, out, overlays):
    """xfade-chain pieces (each durs[i]+X long) then lay overlays [(png, t0, t1)]."""
    ins = "".join(f"-i {f} " for f in files); fl = []; last = "[0:v]"; off = 0.0
    for i in range(1, len(files)):
        off += durs[i - 1]
        fl.append(f"{last}[{i}:v]xfade=transition=fade:duration={X}:offset={off:.3f}[x{i}]"); last = f"[x{i}]"
    n = len(files); total = sum(durs)
    for j, (png, t0, t1) in enumerate(overlays):
        ins += f"-i {png} "
        fl.append(f"{last}[{n + j}:v]overlay=0:0:enable='between(t,{t0:.3f},{t1:.3f})'[o{j}]"); last = f"[o{j}]"
    fl.append(f"{last}trim=duration={total:.3f},format=yuv420p[vout]")
    sh(f"ffmpeg -v error -y {ins} -filter_complex \"{';'.join(fl)}\" -map '[vout]' -r {FPS} -c:v libx264 -crf 18 -preset veryfast {out}")
    return total

# ---- build
if os.environ.get('LIMIT'): T = T[:int(os.environ['LIMIT'])]
segs, voice_at, sfx_at, t = [], [], [], 0.0
for si, item in enumerate(T):
    kind = item[0]
    if kind == "card":
        _, title, sub, secs, sx = item
        p = f"b/card{si}.png"; card_png(p, title, sub)
        out = f"b/s{si:02d}.mp4"
        sh(f"ffmpeg -v error -y -loop 1 -i {p} -vf \"fade=in:st=0:d=0.5,fade=out:st={secs - 0.5}:d=0.5,fps={FPS}\" -t {secs} -pix_fmt yuv420p -c:v libx264 -crf 18 {out}")
        sfx_at.append((sx, t)); segs.append(out); t += secs; continue
    _, idx, clips, cap, pad, ex = item
    vd = dur(f"vo/{idx:02d}.mp3"); lead = 0.25
    D = lead + vd + pad
    k = len(clips); durs = [D / k] * k; files = []
    for j, c in enumerate(clips):
        o = f"b/p{si:02d}_{j}.mp4"; piece(c, durs[j], o); files.append(o)
    ovs = []
    base = f"b/o{si:02d}.png"; png_overlay(base, caption=cap, big=ex.get("big")); ovs.append((base, 0, D))
    if "count" in ex:
        q = len(ex["count"])
        for j, txt in enumerate(ex["count"]):
            pp = f"b/c{si:02d}_{j}.png"; png_overlay(pp, big=txt, label=False)
            ovs.append((pp, lead + vd * j / q + 0.1, lead + vd * (j + 1) / q))
    out = f"b/s{si:02d}.mp4"; chain(files, durs, out, ovs)
    voice_at.append((idx, t + lead))
    if "sfx" in ex: sfx_at.append((ex["sfx"], t))
    segs.append(out); t += D

open("b/list.txt", "w").write("".join(f"file '{os.path.basename(s)}'\n" for s in segs))
sh("cd b && ffmpeg -v error -y -f concat -safe 0 -i list.txt -c copy video_only.mp4")
json.dump({"voice_at": voice_at, "sfx_at": sfx_at, "total": t}, open("b/timeline.json", "w"), indent=1)

# ---- voice track
tot = int((t + 1) * SR); mix = np.zeros(tot, np.float32)
def load(f):
    b = subprocess.run(f"ffmpeg -v error -i {f} -ac 1 -ar {SR} -f f32le -", shell=True, capture_output=True).stdout
    return np.frombuffer(b, np.float32).copy()
for idx, at in voice_at:
    x = load(f"vo/{idx:02d}.mp3"); s = int(at * SR); mix[s:s + len(x)] += x[:tot - s]
mix.tofile("b/voice.f32")
print("total", round(t, 1), "s;", len(segs), "segments")
