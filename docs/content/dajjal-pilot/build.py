import subprocess, os, json, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H, FPS = 1280, 720, 24
FB = "../sg/fonts/Montserrat-800.ttf"; FT = "../sg/fonts/Montserrat-900.ttf"
os.makedirs("b", exist_ok=True)
def sh(c): subprocess.run(c, shell=True, check=True)
def font(p, s): return ImageFont.truetype(p, s)
def overlay(path, src=None, big=None):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = font(FB, 15); t = "Not a fatwa · AI-animated"; d.text((W - d.textlength(t, font=f) - 22, 18), t, font=f, fill=(255, 255, 255, 160))
    if src:
        f = font(FB, 21); w = d.textlength(src, font=f)
        d.rounded_rectangle([34, H - 72, 34 + w + 32, H - 30], 10, fill=(0, 0, 0, 170)); d.rectangle([34, H - 72, 38, H - 30], fill=(214, 172, 80, 255))
        d.text((52, H - 64), src, font=f, fill=(255, 255, 255, 240))
    if big:
        f = font(FT, 54); w = d.textlength(big, font=f)
        sh_ = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh_); ds.text(((W - w) / 2 + 3, 93), big, font=f, fill=(0, 0, 0, 200)); sh_ = sh_.filter(ImageFilter.GaussianBlur(4))
        im = Image.alpha_composite(sh_, im); d = ImageDraw.Draw(im); d.text(((W - w) / 2, 90), big, font=f, fill=(244, 206, 120, 255))
    im.save(path)
M = "Sahih Muslim · Book 54, Hadith 134"
VO = lambda i: f"vo/{i}.mp3"
# (video src, ss, dur, speed, audio list [(file, ss, gain, at)], src caption, big text)
A1 = json.load(open("a1.json"))  # clip-1 speech window
SEG = [
 ("v/1.mp4", A1["ss"], A1["dur"], 1.0, [("v/1.mp4", A1["ss"], 1.0, 0)], None, None),
 ("v/2.mp4", 0.0, 2.3, 1.0, [("v/2.mp4", 0.0, 1.0, 0)], None, None),
 ("v/3.mp4", 0.3, 3.3, 1.0, [("v/2.mp4", 4.3, 1.0, 0), ("v/3.mp4", 0.3, 0.45, 0)], M, "A DAY LIKE A YEAR"),
 ("v/2.mp4", 7.7, 3.1, 1.0, [("v/2.mp4", 7.7, 1.0, 0)], M, None),
 ("v/4.mp4", 0.0, 7.8, 1.28, [(VO(3), 0.0, 1.0, 0.2), ("v/4.mp4", 0.0, 0.4, 0)], M, "HE BRINGS RAIN"),
 ("v/5.mp4", 0.0, 6.0, 1.18, [(VO(4), 0.0, 1.0, 0.3), ("v/5.mp4", 0.0, 0.45, 0)], M, "...AND DROUGHT"),
 ("v/6.mp4", 2.0, 2.8, 1.0, [("v/6.mp4", 2.0, 1.0, 0)], None, None),
 ("v/7.mp4", 0.0, 4.4, 1.0, [("v/7.mp4", 0.0, 1.0, 0)], None, None),
]
outs = []
for k, (v, ss, dur, sp, auds, cap, big) in enumerate(SEG):
    ov = f"b/ov{k}.png"; overlay(ov, cap, big)
    srcdur = dur / sp
    ins = f"-ss {ss} -t {srcdur+0.05} -i {v} -i {ov} "; fl = f"[0:v]setpts={sp}*(PTS-STARTPTS),fps={FPS},scale={W}:{H},trim=duration={dur}[bv];[bv][1:v]overlay=0:0[vo]"
    amix = []
    for j, (af, ass, g, at) in enumerate(auds):
        ins += f"-ss {ass} -i {af} "; n = 2 + j
        fl += f";[{n}:a]aresample=48000,aformat=channel_layouts=mono,volume={g},adelay={int(at*1000)}|{int(at*1000)},apad,atrim=duration={dur}[a{j}]"; amix.append(f"[a{j}]")
    fl += f";{''.join(amix)}amix=inputs={len(amix)}:normalize=0,afade=t=in:d=0.05,afade=t=out:st={dur-0.08}:d=0.08[ao]"
    o = f"b/s{k}.mp4"; outs.append(o)
    sh(f"ffmpeg -v error -y {ins} -filter_complex \"{fl}\" -map '[vo]' -map '[ao]' -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -ac 2 -t {dur} {o}")
# phone end card
card = Image.new("RGB", (W, H), (14, 26, 20)); d = ImageDraw.Draw(card)
for r in range(380, 0, -4):
    a = int(40 * (1 - r / 380)); d.ellipse([360 - r, 360 - r, 360 + r, 360 + r], fill=(14 + a // 2, 26 + a // 2, 20 + a // 3))
px, py, pw, ph = 230, 40, 300, 640
d.rounded_rectangle([px - 12, py - 12, px + pw + 12, py + ph + 12], 46, fill=(8, 8, 8)); d.rounded_rectangle([px - 12, py - 12, px + pw + 12, py + ph + 12], 46, outline=(90, 90, 90), width=2)
f1 = font(FT, 40); f2 = font(FB, 24); f3 = font(FT, 34)
tx = 610
d.text((tx, 200), "THE FIRST 10 VERSES", font=f1, fill=(244, 206, 120)); d.text((tx, 250), "OF SURAH AL-KAHF", font=f1, fill=(244, 206, 120))
d.text((tx, 318), "Learn them by heart. Free, with audio,", font=f2, fill=(235, 235, 235)); d.text((tx, 350), "word by word.", font=f2, fill=(235, 235, 235))
d.rounded_rectangle([tx, 420, tx + 420, 480], 30, fill=(214, 172, 80)); d.text((tx + 30, 430), "amnetwork.io/quran", font=f3, fill=(14, 26, 20))
d.text((tx, 515), "Sahih Muslim · Book 6, Hadith 311", font=font(FB, 20), fill=(200, 200, 200))
card.save("b/card.png")
m = Image.new("L", (pw, ph), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, pw - 1, ph - 1], 36, fill=255); m.save("b/mask.png")
ov = "b/ovc.png"; overlay(ov, None, None)
rec = [x for x in os.listdir("ph/rec") if x.endswith(".webm")][0]
CD = 6.0
sh(f"ffmpeg -v error -y -loop 1 -i b/card.png -ss 7.4 -i ph/rec/{rec} -loop 1 -i b/mask.png -i {ov} -ss 3 -i ../dj/amb/eve.mp3 -filter_complex \"[1:v]crop=iw/2:ih/2:0:0,fps={FPS},scale={pw}:{ph},format=rgba[p];[2:v]format=gray,scale={pw}:{ph}[m];[p][m]alphamerge[pm];[0:v][pm]overlay={px}:{py}:shortest=0[c1];[c1][3:v]overlay=0:0,trim=duration={CD},fade=t=in:d=0.3,fade=t=out:st={CD-0.6}:d=0.6[vo];[4:a]aresample=48000,volume=0.5,atrim=duration={CD},afade=t=in:d=0.4,afade=t=out:st={CD-0.8}:d=0.8[ao]\" -map '[vo]' -map '[ao]' -t {CD} -r {FPS} -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -ac 2 b/s9.mp4")
outs.append("b/s9.mp4")
open("b/list.txt", "w").write("".join(f"file '{os.path.basename(o)}'\n" for o in outs))
sh("cd b && ffmpeg -v error -y -f concat -safe 0 -i list.txt -c copy cat.mp4")
sh("ffmpeg -v error -y -i b/cat.mp4 -c:v copy -af loudnorm=I=-16:TP=-1.5:LRA=11 -c:a aac -b:a 192k -ar 48000 b/pilot.mp4")
print(subprocess.run("ffprobe -v error -show_entries format=duration -of csv=p=0 b/pilot.mp4", shell=True, capture_output=True, text=True).stdout)
