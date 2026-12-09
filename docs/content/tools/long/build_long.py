# Long-form 16:9 compilation of finished vertical episodes (founder, 1 Dec + 9 Dec 2026: long-form is the main format).
# usage: python build_long.py CONFIG.json WORKDIR OUT.mp4
# CONFIG: {"fonts": dir, "sfx": dir, "intro": {...}, "chapters": [...], "end": {...}}  — see long1.json / long2.json.
# Each vertical episode sits in the centre of a 1280x720 frame over a blurred, darkened copy of itself. The left side shows
# the chapter and the prophet's name, the right side the sources (taken from the episode's own end card). The episode's end
# card ("Part N tomorrow") is cut off at "cut". Under every episode lies a real ambience bed at -34 LUFS so no pause is
# silent (rule of 1 Dec). Intro: a native 16:9 clip stretched to the narration + title. Final mix -16 LUFS.
import json, os, re, subprocess, sys, textwrap
from PIL import Image, ImageDraw, ImageFont

C = json.load(open(sys.argv[1])); W = os.path.abspath(sys.argv[2]); OUT = os.path.abspath(sys.argv[3])
os.makedirs(W, exist_ok=True); FD = C["fonts"]; SFX = C["sfx"]
GOLD = (236, 196, 96); WHITE = (255, 255, 255); SOFT = (214, 214, 222)

def sh(c):
    r = subprocess.run(c, shell=True, capture_output=True, text=True)
    if r.returncode: raise SystemExit(c[:400] + "\n" + r.stderr[-2000:])
    return r.stdout + r.stderr
def dur(f): return float(sh(f"ffprobe -v error -show_entries format=duration -of csv=p=0 '{f}'").strip())
def lufs(f, t=None):
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", sh(f"ffmpeg -nostats {f'-t {t}' if t else ''} -i '{f}' -vn -af ebur128 -f null -"))
    return float(m[-1]) if m else -70.0
def font(w, s): return ImageFont.truetype(os.path.join(FD, {800: "Montserrat-800.ttf", 900: "Montserrat-900.ttf"}.get(w, f"Montserrat-{w}.woff")), s)

def text_block(d, x, y, w, txt, f, fill, gap=6):
    for para in txt.split("\n"):
        line = ""
        for word in para.split():
            t = (line + " " + word).strip()
            if d.textlength(t, font=f) > w and line:
                d.text((x, y), line, font=f, fill=fill); y += f.size + gap; line = word
            else: line = t
        if line: d.text((x, y), line, font=f, fill=fill); y += f.size + gap
    return y

def panel(ch, path):
    im = Image.new("RGBA", (1280, 720), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for x0 in (24, 865):
        d.rounded_rectangle((x0, 150, x0 + 391, 570), 22, fill=(8, 14, 30, 150))
    y = 190
    d.text((52, y), ch["label"], font=font(800, 22), fill=GOLD); y += 44
    y = text_block(d, 52, y, 340, ch["name"], font(900, 40), WHITE, 4) + 6
    y = text_block(d, 52, y, 340, ch["pbuh"], font(600, 20), SOFT) + 18
    d.line((52, y, 132, y), fill=GOLD, width=3); y += 22
    if ch.get("theme"): text_block(d, 52, y, 340, ch["theme"], font(800, 24), GOLD)
    y = 190
    d.text((893, y), "SOURCES", font=font(800, 22), fill=GOLD); y += 40
    y = text_block(d, 893, y, 345, ch["sources"], font(600, 21), WHITE) + 16
    if ch.get("credit"): y = text_block(d, 893, y, 345, ch["credit"], font(500, 17), SOFT) + 10
    text_block(d, 893, 520, 345, "Retelling, not a fatwa · AI-animated", font(500, 16), SOFT)
    im.save(path)

REUSE = os.environ.get("REUSE") == "1"  # keep already rendered segments, re-render only deleted ones
def bed_part(name, t0, d, out, target=-34.0, fade=0.4):
    src = os.path.join(SFX, name + ".mp3"); raw = out + ".raw.wav"
    sh(f"ffmpeg -v error -y -stream_loop -1 -ss {t0:.2f} -i '{src}' -t {d:.3f} -ac 2 -ar 48000 '{raw}'")
    g = max(-30, min(30, target - lufs(raw)))
    sh(f"ffmpeg -v error -y -i '{raw}' -af volume={g:.2f}dB,afade=t=in:d={fade},afade=t=out:st={max(0, d - fade):.3f}:d={fade} '{out}'")

ENC = "-c:v libx264 -preset veryfast -crf 19 -r 30 -pix_fmt yuv420p -c:a pcm_s16le -ar 48000 -ac 2"
segs = []; bedpos = {}

# ---------- intro ----------
I = C["intro"]; n_d = dur(I["narration"]); L = n_d + I.get("tail", 2.6); vd = dur(I["video"])
tp = os.path.join(W, "intro_title.png"); im = Image.new("RGBA", (1280, 720), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
d.rectangle((0, 470, 1280, 720), fill=(0, 0, 0, 120))
f1 = font(900, 58); t = I["title"]; d.text(((1280 - d.textlength(t, font=f1)) / 2, 500), t, font=f1, fill=GOLD)
f2 = font(800, 30); t = I["subtitle"]; d.text(((1280 - d.textlength(t, font=f2)) / 2, 578), t, font=f2, fill=WHITE)
f3 = font(600, 20); t = I["small"]; d.text(((1280 - d.textlength(t, font=f3)) / 2, 626), t, font=f3, fill=SOFT)
im.save(tp)
lp = os.path.join(W, "intro_label.png"); im = Image.new("RGBA", (1280, 720), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
t = "Retelling, not a fatwa · AI-animated"; f = font(600, 18); d.text((1280 - 24 - d.textlength(t, font=f), 22), t, font=f, fill=SOFT); im.save(lp)
q = L / len(I["beds"]); parts = []
for k, b in enumerate(I["beds"]):
    p = os.path.join(W, f"ib{k}.wav"); bed_part(b, 3 + bedpos.get(b, 0), q + 0.8, p, -27, 0.8); bedpos[b] = bedpos.get(b, 0) + q
    parts.append((p, k * q))
bins = " ".join(f"-i '{p}'" for p, _ in parts)
bmix = ";".join(f"[{i+3}:a]adelay={int(s*1000)}:all=1[b{i}]" for i, (_, s) in enumerate(parts))
blab = "".join(f"[b{i}]" for i in range(len(parts)))
nar_delay = 600
seg = os.path.join(W, "s00.mov")
if not (REUSE and os.path.exists(seg)): sh(f"ffmpeg -v error -y -i '{I['video']}' -i '{tp}' -i '{I['narration']}' {bins} -i '{lp}' -filter_complex "
   f"\"[0:v]setpts={L/vd:.5f}*PTS,fps=30,scale=1280:720,trim=0:{L:.3f}[v0];"
   f"[v0][{len(parts)+3}:v]overlay=0:0[v1];"
   f"[1:v]format=rgba,fade=in:st={n_d+0.3:.2f}:d=0.8:alpha=1[t];[v1][t]overlay=0:0:enable='gte(t,{n_d+0.3:.2f})',"
   f"fade=in:0:12,fade=out:st={L-0.4:.3f}:d=0.4[v];"
   f"[2:a]adelay={nar_delay}:all=1,aresample=48000[n];{bmix};"
   f"[n]{blab}amix=inputs={len(parts)+1}:normalize=0:duration=longest,atrim=0:{L:.3f},afade=t=out:st={L-0.5:.3f}:d=0.5[a]\" "
   f"-map [v] -map [a] {ENC} -t {L:.3f} '{seg}'")
segs.append(seg); print("intro", round(L, 2))

# ---------- chapters ----------
for i, ch in enumerate(C["chapters"], 1):
    pp = os.path.join(W, f"panel{i:02d}.png"); panel(ch, pp)
    cut = ch["cut"]; seg = os.path.join(W, f"s{i:02d}.mov")
    bed = ch.get("bed"); bi = ""; bm = "[0:a]aresample=48000[a0];[a0]"; nb = 1
    if bed:
        bp = os.path.join(W, f"bed{i:02d}.wav"); bed_part(bed, 2 + bedpos.get(bed, 0), cut, bp, ch.get("bed_lufs", -34.0)); bedpos[bed] = bedpos.get(bed, 0) + cut
        bi = f"-i '{bp}'"; bm = "[0:a]aresample=48000[a0];[a0][2:a]"; nb = 2
    if REUSE and os.path.exists(seg): segs.append(seg); continue
    sh(f"ffmpeg -v error -y -i '{ch['video']}' -i '{pp}' {bi} -filter_complex "
       f"\"[0:v]trim=0:{cut},setpts=PTS-STARTPTS,fps=30,split[a][b];"
       f"[a]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,boxblur=26:3,eq=brightness=-0.20:saturation=0.75[bg];"
       f"[b]scale=-2:720[fg];[bg][fg]overlay=(W-w)/2:0[c];[c][1:v]overlay=0:0,"
       f"fade=in:0:8,fade=out:st={cut-0.3:.3f}:d=0.3[v];"
       f"{bm}amix=inputs={nb}:normalize=0:duration=first,atrim=0:{cut},asetpts=PTS-STARTPTS,"
       f"afade=t=in:d=0.2,afade=t=out:st={cut-0.3:.3f}:d=0.3[aout]\" "
       f"-map [v] -map [aout] {ENC} '{seg}'")
    segs.append(seg); print("chapter", i, ch["name"].replace("\n", " "), round(cut, 2))

# ---------- end card ----------
E = C["end"]; L = E.get("dur", 6.0); ep = os.path.join(W, "end.png")
im = Image.new("RGB", (1280, 720), (10, 22, 40)); d = ImageDraw.Draw(im); y = 210
for txt, f, col in ((E["line1"], font(900, 50), GOLD), (E["line2"], font(800, 30), WHITE), (E["line3"], font(600, 22), SOFT),
                    ("Retelling, not a fatwa · AI-animated · AM Academy · amnetwork.io", font(500, 18), SOFT)):
    for ln in textwrap.wrap(txt, 46):
        d.text(((1280 - d.textlength(ln, font=f)) / 2, y), ln, font=f, fill=col); y += f.size + 10
    y += 26
im.save(ep); bp = os.path.join(W, "endbed.wav"); bed_part(E["bed"], 5, L, bp, -28, 1.5)
seg = os.path.join(W, "s99.mov")
sh(f"ffmpeg -v error -y -loop 1 -t {L} -i '{ep}' -i '{bp}' -filter_complex \"[0:v]fps=30,format=yuv420p,fade=in:0:12,"
   f"fade=out:st={L-0.8}:d=0.8[v];[1:a]aresample=48000,afade=t=out:st={L-1.5}:d=1.5[a]\" -map [v] -map [a] {ENC} -t {L} '{seg}'")
segs.append(seg)

# ---------- join + loudness ----------
lst = os.path.join(W, "list.txt"); open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
mix = os.path.join(W, "joined.mov"); sh(f"ffmpeg -v error -y -f concat -safe 0 -i '{lst}' -c copy '{mix}'")
g = -16.0 - lufs(mix)
sh(f"ffmpeg -v error -y -i '{mix}' -c:v copy -af volume={g:.2f}dB,alimiter=limit=0.95 -c:a aac -b:a 192k -movflags +faststart '{OUT}'")
t = 0.0; chap = []
for s, name in zip(segs, ["Intro"] + [c["name"].replace("\n", " ") + (" — " + c["label"].split("·")[-1].strip().title() if "PART" in c["label"] else "") for c in C["chapters"]] + ["End"]):
    chap.append(f"{int(t // 60)}:{int(t % 60):02d} {name}"); t += dur(s)
open(OUT + ".chapters.txt", "w").write("\n".join(chap) + "\n"); print("\n".join(chap)); print("TOTAL", round(dur(OUT), 1), "s, LUFS", round(lufs(OUT), 1))
