#!/usr/bin/env python3
"""Cuts the 28 letter names out of one recording into abc/01.mp3 … abc/28.mp3.

Source: The Open University, "Introduction to Arabic" (OpenLearn, LGXA001), written by Dr Ahmed Halil,
Week 1, section 1 "Arabic alphabet", Audio 1 — CC BY-NC-SA 4.0. Our cuts are shared under the same licence (abc/LICENSE.txt).
    python3 cut_letters.py recording.m4a
"""
import concurrent.futures as c, os, re, subprocess as s, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
def err(*a): return s.run(['ffmpeg', '-hide_banner', *a, '-f', 'null', '-'], capture_output=True, text=True).stderr
ev = [(k, float(v)) for k, v in re.findall(r'silence_(start|end): ([0-9.]+)', err('-i', SRC, '-ac', '1', '-af', 'silencedetect=noise=-42dB:d=0.35'))]
seg, cur = [], None
for k, v in ev:
    if k == 'end': cur = v
    elif cur is not None and v - cur > .12: seg.append((cur, v)); cur = None
if cur and 47.7 - cur > .12: seg.append((cur, 47.8))
assert len(seg) == 28, len(seg)
def cut(i):
    a, b = max(0, seg[i][0] - .14), min(47.82, seg[i][1] + .30); d = b - a
    f = f'highpass=f=70,afftdn=nr=10:nf=-50,afade=t=in:d=0.03,afade=t=out:st={d - .12:.3f}:d=0.12'
    m = float(re.findall(r'max_volume: ([-\d.]+)', err('-ss', str(a), '-t', str(d), '-i', SRC, '-ac', '1', '-af', f + ',volumedetect'))[-1])
    s.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(a), '-t', str(d), '-i', SRC, '-af', f + f',volume={-2.5 - m}dB,apad=pad_dur=0.12',
           '-ac', '1', '-ar', '44100', '-b:a', '80k', '-map_metadata', '-1', f'{HERE}/abc/{i + 1:02d}.mp3'], check=True)
    return round(m, 1)
with c.ThreadPoolExecutor(8) as p: print(list(p.map(cut, range(28))))
