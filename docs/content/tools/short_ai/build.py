# Short A "Replaced by AI" — 9:16 720x1280 assembler. Run from fam/a.
import os, json, subprocess, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
S = os.path.dirname(os.path.abspath(__file__)); os.chdir(S)
W, H, FPS, SR = 720, 1280, 30, 48000
FD = "/tmp/claude-0/-home-user-AMNetwork/5a54353c-5638-5e28-af38-5ec0d6ccca98/scratchpad/sg/fonts"
FM = f"{FD}/Montserrat-800.ttf"; FI = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"; FIR = "/usr/share/fonts/opentype/inter/Inter-Regular.otf"
WJ = json.load(open("c/words.json")); os.makedirs("seg", exist_ok=True); os.makedirs("png", exist_ok=True)
def sh(c):
    r = subprocess.run(c, shell=True, capture_output=True, text=True)
    if r.returncode: raise SystemExit(c[:3000] + "\n" + r.stderr[-1500:])
    return r.stdout
def dur(f): return float(sh(f"ffprobe -v error -show_entries format=duration -of csv=p=0 {f}"))
BEDS = {"office": "sfx/office_rain.mp3", "rain": "sfx/street_rain.mp3", "home": "sfx/living.mp3", "dinner": "sfx/cutlery.mp3",
        "night": "sfx/bedroom.mp3", "park": "sfx/park.mp3", "bakery": "sfx/bakery.mp3"}
BEDLUFS = {"office": -43.1, "rain": -27.5, "home": -52.0, "dinner": -41.5, "night": -45.2, "park": -28.3, "bakery": -32.6}  # measured 60 s from 3 s
BEDT = {"office": -33, "rain": -29, "home": -31, "dinner": -30, "night": -36, "park": -32, "bakery": -32}
BEDVOL = {k: round(BEDT[k] - BEDLUFS[k], 1) for k in BEDT}
bedpos = {}
# ---------- overlays ----------
def sub_png(path, text, big=None):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if text:
        f = ImageFont.truetype(FI, 30); words = text.split(); lines = []; cur = ""
        for w in words:
            t = (cur + " " + w).strip()
            if d.textlength(t, font=f) > W - 120: lines.append(cur); cur = w
            else: cur = t
        lines.append(cur); y = 1000 - (len(lines) - 1) * 42
        for ln in lines:
            w = d.textlength(ln, font=f); x = (W - w) / 2
            d.rounded_rectangle([x - 14, y - 6, x + w + 14, y + 40], 10, fill=(0, 0, 0, 150)); d.text((x, y), ln, font=f, fill=(255, 255, 255, 255)); y += 46
    if big:
        f = ImageFont.truetype(FM, 64); lines = big.split("\n"); y = 200
        for ln in lines:
            w = d.textlength(ln, font=f); x = (W - w) / 2
            d.text((x + 3, y + 4), ln, font=f, fill=(0, 0, 0, 160)); d.text((x, y), ln, font=f, fill=(255, 214, 60, 255)); y += 80
    im.save(path)
# ---------- segment builders ----------
def finish(k, vsrc_filter_inputs, vf, a_inputs, af, D, text=None, big=None, bed=None, label=None):
    """vsrc: ffmpeg inputs producing [v]; a: inputs producing [a] (voice). bed mixed under."""
    sub_png(f"png/s{k}.png", text, big)
    pos = bedpos.get(bed, 3.0); bedpos[bed] = pos + D
    cmd = (f"ffmpeg -v error -y {vsrc_filter_inputs} {a_inputs} -i png/s{k}.png -ss {pos} -i {BEDS[bed]} "
           f"-filter_complex \"{vf};{af};[v][SUB]overlay=0:0,fps={FPS},format=yuv420p[vo];"
           f"[BED]atrim=0:{D},asetpts=PTS-STARTPTS,aresample={SR},volume={BEDVOL[bed]}dB,afade=t=in:d=0.08,afade=t=out:st={D-0.08}:d=0.08[bd];"
           f"[a][bd]amix=inputs=2:normalize=0:duration=first,afade=t=in:d=0.03,afade=t=out:st={D-0.04}:d=0.04[ao]\" "
           f"-map '[vo]' -map '[ao]' -t {D} -c:v libx264 -preset veryfast -crf 17 -c:a pcm_s16le -ar {SR} -ac 2 seg/{k}.mov")
    return cmd
def n_inputs(cmd_inputs): return cmd_inputs.count("-i ")
def clip(k, f, a=None, b=None, text=None, big=None, bed=None, audio="clip", voice_gain=0.0):
    w = WJ.get(f, {}).get("w"); D0 = dur(f"c/{f}.mp4")
    if a is None: a = max(0.0, w[0][1] - 0.25) if w and w[0][1] > 0.3 else 0.0
    if b is None: b = min(D0, w[-1][2] + 0.6) if w else D0
    D = round((b - a) * FPS) / FPS
    vin = f"-ss {a} -t {D} -i c/{f}.mp4"
    vf = f"[0:v]scale={W}:{H},setsar=1,setpts=PTS-STARTPTS[v]"
    if audio == "clip": ain = ""; af = f"[0:a]aresample={SR},volume={voice_gain}dB,apad=whole_dur={D}[a]"
    else:  # silent voice track
        ain = f"-f lavfi -t {D} -i anullsrc=r={SR}:cl=stereo"; af = "[1:a]anull[a]"
    n = 1 + (1 if ain else 0)
    cmd = finish(k, vin, vf, ain, af, D, text, big, bed).replace("[v][SUB]", f"[v][{n}:v]").replace("[BED]", f"[{n+1}:a]")
    sh(cmd); return D
def custom(k, inputs, vf, af, D, text=None, big=None, bed=None):
    n = inputs.count("-i ")
    cmd = finish(k, inputs, vf, "", af, D, text, big, bed).replace("[v][SUB]", f"[v][{n}:v]").replace("[BED]", f"[{n+1}:a]")
    sh(cmd); return D
# ---------- phone screen inserts (real AM Network pages) ----------
def screen_video(out, D, states, tap=None, scale_from=780):
    """states: list of (t, png). tap: (t, x_css, y_css). Full-bleed screen, slight vignette, frames piped to ffmpeg."""
    cache = {}
    def base(p):
        if p not in cache:
            im = Image.open(p).convert("RGB"); im = im.resize((W, int(im.height * W / im.width)), Image.LANCZOS); cache[p] = im.crop((0, 0, W, H))
        return cache[p]
    pr = subprocess.Popen(f"ffmpeg -v error -y -f rawvideo -pix_fmt rgb24 -s {W}x{H} -r {FPS} -i - -c:v libx264 -preset veryfast -crf 16 -pix_fmt yuv420p {out}", shell=True, stdin=subprocess.PIPE)
    for i in range(int(round(D * FPS))):
        t = i / FPS; p = [s for s in states if s[0] <= t][-1][1]; im = base(p).copy(); z = 1 + 0.035 * t / D; cw, ch = int(W / z), int(H / z); im = im.crop(((W - cw) // 2, (H - ch) // 4, (W - cw) // 2 + cw, (H - ch) // 4 + ch)).resize((W, H), Image.BILINEAR)
        if tap and tap[0] <= t < tap[0] + 0.55:
            u = (t - tap[0]) / 0.55; x, y = tap[1] * W / 390, tap[2] * W / 390
            ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov); r = 26 + 40 * u; al = int(200 * (1 - u))
            d.ellipse([x - r, y - r, x + r, y + r], outline=(255, 255, 255, al), width=4); d.ellipse([x - 22, y - 22, x + 22, y + 22], fill=(255, 255, 255, int(110 * (1 - u))))
            im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
        pr.stdin.write(im.tobytes())
    pr.stdin.close(); pr.wait()
def email_png(n, path):
    im = Image.new("RGB", (W, H), (17, 19, 24)); d = ImageDraw.Draw(im)
    fb, fr, fh = ImageFont.truetype(FI, 30), ImageFont.truetype(FIR, 26), ImageFont.truetype(FM, 44)
    d.text((40, 70), "9:41", font=ImageFont.truetype(FI, 26), fill=(230, 230, 230)); d.text((40, 150), "Inbox", font=fh, fill=(240, 240, 240))
    mails = [("Northline Logistics", "Your application — Operations Analyst"), ("Brightpath Finance", "Re: Senior Accountant role"), ("Corelane Systems", "Application update")]
    y = 250
    for i, (snd, subj) in enumerate(mails[:n][::-1]):
        d.rounded_rectangle([24, y, W - 24, y + 190], 22, fill=(30, 33, 40)); d.ellipse([48, y + 30, 108, y + 90], fill=(70, 80, 100))
        d.text((66, y + 42), snd[0], font=fb, fill=(240, 240, 240)); d.text((130, y + 28), snd, font=fb, fill=(245, 245, 245))
        d.text((W - 110, y + 30), "now", font=fr, fill=(150, 150, 160)); d.text((130, y + 70), subj, font=fr, fill=(210, 210, 215))
        d.text((130, y + 112), "Unfortunately, we have decided to", font=fr, fill=(150, 150, 160)); d.text((130, y + 146), "move forward with other candidates…", font=fr, fill=(150, 150, 160))
        y += 214
    im.save(path)
def ping(path):  # soft two-tone notification blip (sound effect, not music)
    sh(f"ffmpeg -v error -y -f lavfi -i \"sine=f=1320:d=0.09\" -f lavfi -i \"sine=f=1760:d=0.12\" -filter_complex \"[0][1]concat=n=2:v=0:a=1,afade=t=out:st=0.12:d=0.09,volume=-14dB,aresample={SR}\" -ac 2 {path}")
# ================= TIMELINE =================
segs = []
def add(k, D): segs.append((k, D))
# 1 — manager: "Hamza, | (cutaway to Hamza) from Monday, | your department runs on AI. I'm sorry."  (drops the repeated "from Monday")
D1 = 1.2 + 5.15
add("01", custom("01", "-i c/C01_v2.mp4 -loop 1 -t 0.8 -i f/S02.png",
    f"[0:v]split=2[v0][v1];[v0]trim=0:1.2,setpts=PTS-STARTPTS,scale={W}:{H},setsar=1[va];[1:v]scale=760:-1,crop={W}:{H},setsar=1,fps={FPS},trim=0:0.8,setpts=PTS-STARTPTS,setsar=1[vb];"
    f"[v1]trim=3.35:7.7,setpts=PTS-STARTPTS,scale={W}:{H},setsar=1[vc];[va][vb][vc]concat=n=3:v=1:a=0[v]",
    f"[0:a]asplit=2[x0][x1];[x0]atrim=0:1.2,asetpts=PTS-STARTPTS[a1];[x1]atrim=2.55:7.7,asetpts=PTS-STARTPTS[a2];[a1][a2]concat=n=2:v=0:a=1,aresample={SR}[a]",
    D1, "Hamza… from Monday, your department runs on AI. I'm sorry.", "REPLACED.", "office"))
add("02", clip("02", "C02", 0.0, None, "Fourteen years… and a program takes my desk?", None, "office"))
add("03", clip("03", "C03", 0.3, 4.3, None, None, "rain", audio="none"))
add("04", clip("04", "C04", None, None, "Baba, look! AI wrote my whole essay in ten seconds!", None, "home"))
add("05", clip("05", "C05", 1.3, None, "Baba… the school trip money is due on Friday.", None, "dinner"))
add("06", clip("06", "C06", None, None, "In shaa Allah… I'll handle it.", None, "home"))
add("07", clip("07", "C07", None, None, "Have a good day at work, Baba.", None, "home"))
add("08", clip("08", "CBENCH", 0.5, 5.0, None, "THERE WAS\nNO WORK.", "park", audio="none"))
# 9 — rejection emails on his phone
for n in (1, 2, 3): email_png(n, f"png/mail{n}.png")
ping("png/ping.wav")
screen_video("seg/mail.mp4", 3.6, [(0, "png/mail1.png"), (1.2, "png/mail2.png"), (2.3, "png/mail3.png")])
sh(f"ffmpeg -v error -y -i png/ping.wav -af aresample={SR} -ac 2 -f f32le png/ping.raw")
import numpy as np
pg = np.fromfile("png/ping.raw", np.float32).reshape(-1, 2); tr = np.zeros((int(3.6 * SR), 2), np.float32)
for t0 in (0.05, 1.2, 2.3): i = int(t0 * SR); tr[i:i + len(pg)] += pg
tr.tofile("png/pings.raw"); sh(f"ffmpeg -v error -y -f f32le -ar {SR} -ac 2 -i png/pings.raw png/pings.wav")
add("09", custom("09", "-i seg/mail.mp4 -i png/pings.wav", "[0:v]setpts=PTS-STARTPTS[v]", f"[1:a]aresample={SR}[a]", 3.6, None, None, "park"))
add("10", clip("10", "C10", 0.2, 3.0, None, None, "night", audio="none"))
# 11 — real /dua/ screen, words light up with his whisper (L07)
L07 = [(0, 0.00), (1, 0.42), (2, 1.36), (3, 1.48), (4, 1.74), (5, 2.20), (6, 2.48), (7, 2.62), (8, 2.88), (9, 3.46), (10, 3.80), (None, 4.30), (37, 4.94), (38, 5.06), (39, 5.30), (40, 5.96), (41, 6.28), (None, 6.90)]
off = 0.5; st = [(0, "ds/d_none.png")] + [(t + off, f"ds/d_{k}.png" if k is not None else "ds/d_none.png") for k, t in L07]
screen_video("seg/dua.mp4", 7.7, st)
add("11", custom("11", "-i seg/dua.mp4 -i v/L07.mp3", "[0:v]setpts=PTS-STARTPTS[v]", f"[1:a]adelay=500:all=1,aresample={SR},volume=1.5dB,apad=whole_dur=7.7[a]", 7.7,
    "O Allah, I seek refuge in You from anxiety and grief… and from being overpowered by debt.", None, "night"))
add("12", clip("12", "C08", None, None, "O Allah… I am not asking for much. Just let me feed them… with my own hands.", None, "night"))
add("13", clip("13", "C12", 0.5, 4.0, None, None, "night", audio="none"))
add("14", clip("14", "C13", None, None, "Yusuf… wake up. Baba lost his job. To an AI.", None, "night"))
add("15", clip("15", "C14", 0.0, None, "…To an AI?", None, "night"))
add("16", clip("16", "C15", 0.0, None, "Baba… you don't have to pretend for us.", None, "park"))
add("17", clip("17", "C16", None, None, "Baba… will AI take my job too, one day?", None, "park"))
add("18", clip("18", "C17", 0.0, None, "A machine can take a desk. It can't take your rizq. Your rizq is written by Allah.", None, "park"))
# 19 — Khadija taps play on the real /quran/ page: recitation 65:2 (end)–65:3 with word highlight
add("19", clip("19", "C18", 0.0, 1.2, None, None, "park", audio="none"))
QW = [("qs/q_a.png", .20), ("qs/q_b.png", .87), ("qs/q_c.png", 2.29), ("qs/q_d.png", 3.17), ("qs/q_e.png", 4.15), ("qs/q_f.png", 5.05)] + \
     [(f"qs/q_s{i}.png", 7.39 + i * 0.045) for i in range(1, 9)] + \
     [("qs/q_g.png", 7.80), ("qs/q_h.png", 9.21), ("qs/q_i.png", 9.71), ("qs/q_j.png", 10.49), ("qs/q_k.png", 10.99)]
o = 0.8; st = [(0, "qs/q_none.png"), (o - 0.05, "qs/q_p2.png")] + [(t + o, p) for p, t in QW]
screen_video("seg/quran.mp4", 14.0, st, tap=(0.3, 70.5, 149.3))
add("20", custom("20", "-i seg/quran.mp4 -i q/q65.mp3", "[0:v]setpts=PTS-STARTPTS[v]", f"[1:a]adelay={int(o*1000)}:all=1,aresample={SR},apad=whole_dur=14.0[a]", 14.0,
    "Quran 65:2–3 · recitation: Atcovi (CC0)", None, "park"))
add("21", clip("21", "C18", 0.0, None, "“And whoever fears Allah, He will make for him a way out… and will provide for him from where he does not expect.”", None, "park"))
add("22", clip("22", "C19", 0.0, None, "Do employees get free bread?", "WEEKS LATER", "bakery"))
add("23", clip("23", "C20", 0.0, 3.6, "Only the burnt ones!", None, "bakery"))
# 24 — end card
def card(path):
    im = Image.new("RGB", (W, H), (12, 22, 19)); d = ImageDraw.Draw(im)
    lg = Image.open(os.path.expanduser(LOGO)).convert("RGBA").crop((48, 48, 464, 464)); mk = Image.new("L", lg.size, 0); ImageDraw.Draw(mk).ellipse([2, 2, lg.size[0] - 3, lg.size[1] - 3], fill=255); lg.putalpha(mk); lg = lg.resize((200, 200), Image.LANCZOS); im.paste(lg, ((W - 200) // 2, 210), lg)
    def ctr(y, t, f, c):
        w = d.textlength(t, font=f); d.text(((W - w) / 2, y), t, font=f, fill=c)
    fM = ImageFont.truetype(FM, 46); fB = ImageFont.truetype(FI, 34); fS = ImageFont.truetype(FIR, 24)
    ctr(450, "AM NETWORK", fM, (236, 200, 110)); ctr(560, "Duas for every situation", fB, (245, 245, 238)); ctr(606, "free · no ads", fB, (245, 245, 238))
    ctr(690, "amnetwork.io/dua", ImageFont.truetype(FM, 40), (236, 200, 110))
    y = 900
    for t in ["Dua: Sahih al-Bukhari 6369", "Quran 65:2–3 · 11:6 (Saheeh International)", "Recitation: Atcovi, Wikimedia Commons (CC0)", "Not a fatwa · AI-animated"]:
        ctr(y, t, fS, (175, 190, 182)); y += 40
    im.save(path)
LOGO = "/tmp/claude-0/-home-user-AMNetwork/5a54353c-5638-5e28-af38-5ec0d6ccca98/scratchpad/site/icons/icon-512.png"
card("png/card.png")
add("24", custom("24", f"-loop 1 -t 4.5 -i png/card.png -f lavfi -t 4.5 -i anullsrc=r={SR}:cl=stereo", f"[0:v]fps={FPS},fade=t=in:d=0.4,setsar=1[v]", "[1:a]anull[a]", 4.5, None, None, "bakery"))
# ---- transitions: dissolve inside a scene, dip to black between days, zoom into phone screens ----
TR = {"02": ("fade", .25), "03": ("fade", .5), "04": ("fadeblack", .6), "05": ("fade", .3), "06": ("fade", .3),
      "07": ("fadeblack", .55), "08": ("fade", .5), "09": ("slideup", .4), "10": ("fadeblack", .6), "11": ("zoomin", .45),
      "12": ("fade", .4), "13": ("fade", .4), "14": ("fade", .35), "15": ("fade", .3), "16": ("fadeblack", .55),
      "17": ("fade", .3), "18": ("fade", .3), "19": ("fade", .3), "20": ("zoomin", .4), "21": ("fade", .35),
      "22": ("fadeblack", .6), "23": ("fade", .25), "24": ("fade", .6)}
ks = [k for k, _ in segs]; ds = [dur(f"seg/{k}.mov") for k in ks]
inp = " ".join(f"-i seg/{k}.mov" for k in ks); fc = ""; lv, la_, acc = "[0:v]", "[0:a]", ds[0]
for i in range(1, len(ks)):
    t, d = TR.get(ks[i], ("fade", .3)); off = acc - d
    fc += f"{lv}[{i}:v]xfade=transition={t}:duration={d}:offset={off:.3f}[xv{i}];{la_}[{i}:a]acrossfade=d={d}:c1=tri:c2=tri[xa{i}];"
    lv, la_, acc = f"[xv{i}]", f"[xa{i}]", acc + ds[i] - d
fc += f"{lv}format=yuv420p[vo];{la_}anull[ao]"
open("seg/xf.txt", "w").write(fc)
sh(f"ffmpeg -v error -y {inp} -filter_complex_script seg/xf.txt -map '[vo]' -map '[ao]' -c:v libx264 -preset veryfast -crf 16 -c:a pcm_s16le seg/all.mov")
import re
m = sh("ffmpeg -v info -i seg/all.mov -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 || true") if False else subprocess.run("ffmpeg -i seg/all.mov -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null -", shell=True, capture_output=True, text=True).stderr
j = json.loads(m[m.rindex("{"):m.rindex("}") + 1])
la = f"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
sh(f"ffmpeg -v error -y -i seg/all.mov -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -af {la},aresample={SR} -c:a aac -b:a 192k -movflags +faststart replaced_by_ai_short.mp4")
json.dump(segs, open("seg/plan.json", "w"))
print("partial ok", segs)
