#!/usr/bin/env python3
"""Builds academy/quran-course/examples.json for the "Learn to read the Quran" course.

Nothing here is authored by hand: every example is a real word taken from
Quran.com (text_uthmani + word-by-word audio_url) and checked mechanically
for the letter or mark the lesson teaches. Whole ayat use the everyayah.com
Husary "Muallim" (teaching) recitation.

    python3 academy/quran-course/tools/build_examples.py [cache_dir]

The API responses are cached in cache_dir (default: a temp folder) and the
result is written next to this script's parent folder as examples.json.
Every audio URL is then checked with a HEAD request (must be 200 audio/*).
"""
import json, glob, collections, sys, os, tempfile, urllib.request, subprocess, concurrent.futures, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(tempfile.gettempdir(), 'amn-qc-cache')
os.makedirs(CACHE, exist_ok=True)
def _get(u):
    req = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'})
    return json.load(urllib.request.urlopen(req))
CH_URL = 'https://api.quran.com/api/v4/verses/by_chapter/%d?words=true&word_fields=text_uthmani,audio_url&fields=text_uthmani&per_page=50&page=%d'
KEY_URL = 'https://api.quran.com/api/v4/verses/by_key/%s?words=true&word_fields=text_uthmani,audio_url&fields=text_uthmani'
def fetch_chapter(c, prefix=''):
    fn = os.path.join(CACHE, '%s%03d.json' % (prefix, c))
    if not os.path.exists(fn):
        out, p = [], 1
        while True:
            d = _get(CH_URL % (c, p)); out += d['verses']
            if not d['pagination']['next_page']: break
            p += 1
        json.dump(out, open(fn, 'w'), ensure_ascii=False)
    return fn
for c in [1] + list(range(78, 115)): fetch_chapter(c)
for c in (2, 36): fetch_chapter(c, 'x')       # only searched for the rarer waqf signs
KEYS = ['2:1','7:1','10:1','13:1','19:1','20:1','26:1','27:1','36:1','38:1','40:1','42:1','42:2','50:1','68:1']
kfn = os.path.join(CACHE, 'keys.json')
if not os.path.exists(kfn):
    json.dump([_get(KEY_URL % k)['verse'] for k in KEYS], open(kfn, 'w'), ensure_ascii=False)
FATHA, DAMMA, KASRA = 'َ', 'ُ', 'ِ'
FATHATAN, DAMMATAN, KASRATAN = 'ً', 'ٌ', 'ٍ'
SHADDA, SUKUN, MADDAH, SUPALEF = 'ّ', 'ْ', 'ٓ', 'ٰ'
WASLA = 'ٱ'
VOWELS = {FATHA, DAMMA, KASRA}
TANWIN = {FATHATAN, DAMMATAN, KASRATAN}
WAQF = {'ۖ','ۗ','ۘ','ۙ','ۚ','ۛ'}
RARE = {'۟','۠','ۢ','ۭ','ۥ','ۦ','ٔ','ۜ','۩','۞'}
def is_base(c):
    o = ord(c); return (0x621 <= o <= 0x63A) or (0x641 <= o <= 0x64A) or c in (WASLA, 'ـ')
ORDER = [1,112,113,114,111,110,109,108,107,106,105,104,103,102,101,100,99,98,97,96,95,94,93,92,91,90,89,88,87,86,85,84,83,82,81,80,79,78]
verses = {}
for f in glob.glob(os.path.join(CACHE, '[0-9]*.json')):
    for v in json.load(open(f)): verses[v['verse_key']] = v
for v in json.load(open(kfn)): verses[v['verse_key']] = v
def vkey(k): s,a = k.split(':'); return (int(s), int(a))
WORDS = []   # (rank, key, pos, text, audio, ayah_word_index, is_last)
for k, v in verses.items():
    s = vkey(k)[0]
    if s not in ORDER: continue
    ws = [w for w in v['words'] if w['char_type_name'] == 'word']
    for i, w in enumerate(ws):
        nx = ws[i+1]['text_uthmani'] if i+1 < len(ws) else ''
        WORDS.append(dict(rank=ORDER.index(s), k=k, p=w['position'], t=w['text_uthmani'], a=w['audio_url'], last=(i == len(ws)-1), idx=i, nx=nx))
WORDS.sort(key=lambda w: (w['rank'], vkey(w['k']), w['p']))
def word_part(t): return t.split(' ')[0]
def clusters(t):
    """[(start, end, base, marks)] for the word part (waqf sign excluded)."""
    t = word_part(t); out = []; i = 0
    while i < len(t):
        j = i + 1
        while j < len(t) and not is_base(t[j]): j += 1
        out.append((i, j, t[i], t[i+1:j])); i = j
    return out
def ok_audio(w):
    # Quran.com's file number must equal the word position: after a waqf sign
    # some ayat are numbered differently (found in 98:6), so those are skipped.
    return bool(w['a']) and int(w['a'].split('_')[-1].split('.')[0]) == w['p']
def clean(w, allow=()):
    t = w['t']
    if any(c in RARE and c not in allow for c in t): return False
    cs = clusters(t)
    if SHADDA in cs[0][3]: return False          # shadda from joining with the previous word
    if w['nx'].startswith(WASLA) and cs[-1][3] in VOWELS and (len(cs) <= 2 or (cs[-1][2] == 'م' and cs[-1][3] == DAMMA)):
        return False   # helping vowel that exists only for joining (مِنَ، عَنِ، هُمُ ...)
    return True
def skel(t): return ''.join(c for c in word_part(t) if is_base(c))
def plain(w):  # no small/long marks, no tanwin, no alif maqsura
    t = word_part(w['t'])
    if any(c[3] == '' and c[2] not in 'اوىي' for c in clusters(t)): return False   # bare consonant = idgham/ikhfa
    return clean(w) and not any(c in t for c in (MADDAH, SUPALEF, '\u0649', '\u0640')) and not any(T in t for T in TANWIN)
def ex(w, hi=None, **extra):
    d = dict(k=w['k'], p=w['p'], t=w['t'], a='https://audio.qurancdn.com/' + w['a'])
    if hi: d['hi'] = hi
    d.update(extra); return d
def pick(pred, n, score=lambda w: 0, uniq=True, exclude=()):
    seen = set(exclude); res = []
    cands = [w for w in WORDS if ok_audio(w) and pred(w)]
    cands.sort(key=lambda w: (score(w), w['rank'], len(word_part(w['t']))))
    for w in cands:
        tw = word_part(w['t'])
        if uniq and tw in seen: continue
        seen.add(tw); res.append(w)
        if len(res) >= n: break
    return res
nletters = lambda w: sum(1 for c in clusters(w['t']) if c[2] != 'ـ')
PREF = {'ب':'بِسْمِ', 'ي':'يَوْمِ', 'ن':'نَعْبُدُ', 'م':'مَلِكِ', 'ر':'رَبِّ', 'ه':'هُوَ', 'غ':'غَيْرِ', 'ط':'طَعَامِ', 'ص':'صِرَٰطَ'}
LETTERS = 'ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي'.split()
problems = []
OUT = {}
# ── L1/L2/L3: one example word per letter, letter first and carrying a short vowel
letter_ex = {}
for L in LETTERS:
    if L == 'ا':
        # bare alif after fatha (madd), e.g. مَا
        def pr(w):
            cs = clusters(w['t'])
            return clean(w) and any(c[2] == 'ا' and c[3] == '' and k > 0 and FATHA in cs[k-1][3] for k, c in enumerate(cs))
        got = pick(pr, 1, score=lambda w: nletters(w))
        if got:
            w = got[0]; cs = clusters(w['t']); c = next(c for k, c in enumerate(cs) if c[2] == 'ا' and c[3] == '' and k > 0)
            letter_ex[L] = ex(w, hi=[c[0], c[1]])
        continue
    def pr(w, L=L):
        cs = clusters(w['t'])
        return plain(w) and cs and cs[0][2] == L and any(v in cs[0][3] for v in VOWELS) and nletters(w) <= 5
    got = pick(pr, 1, score=lambda w: (PREF.get(L) != word_part(w['t']), nletters(w)))
    if not got:
        def pr2(w, L=L):
            return plain(w) and any(c[2] == L and any(v in c[3] for v in VOWELS) for c in clusters(w['t']))
        got = pick(pr2, 1, score=lambda w: nletters(w))
    if got:
        w = got[0]; c = next(c for c in clusters(w['t']) if c[2] == L)
        letter_ex[L] = ex(w, hi=[c[0], c[1]])
    else: problems.append('no example for letter ' + L)
OUT['letters'] = letter_ex
# ── L4 joined letters: short words, list of their letters
def joined(w):
    cs = clusters(w['t'])
    return plain(w) and 2 <= nletters(w) <= 4 and 'لله' not in skel(w['t']) and not any(c[2] in (WASLA, '\u0640') or c[2] in 'أإآؤئءة' for c in cs)
j = pick(joined, 10, score=lambda w: (abs(nletters(w) - 3), 0))
OUT['joined'] = [ex(w, letters=[c[2] for c in clusters(w['t'])]) for w in j]
# ── L5–7: first letter carries the vowel (no shadda), prefer words where most letters carry it
def nowasl(w): return not w['nx'].startswith(WASLA)
def first_vowel(w):
    cs = clusters(w['t'])
    if not cs or cs[0][2] in (WASLA,): return None
    m = cs[0][3]
    if SHADDA in m: return None
    for v in VOWELS:
        if m == v: return v
    return None
def share(w, v):
    cs = clusters(w['t']); return sum(1 for c in cs if c[3] == v) / max(1, len(cs))
for name, V in (('fatha', FATHA), ('kasra', KASRA), ('damma', DAMMA)):
    got = pick(lambda w, V=V: plain(w) and nowasl(w) and first_vowel(w) == V and nletters(w) <= 5, 8,
               score=lambda w, V=V: (-round(share(w, V), 1), nletters(w)))
    OUT[name] = [ex(w, hi=[clusters(w['t'])[0][0], clusters(w['t'])[0][1]], first=name) for w in got]
# ── L8 practice: only short vowels on every letter
def only_short(w):
    cs = clusters(w['t'])
    return plain(w) and nowasl(w) and len(cs) >= 2 and all(c[3] in VOWELS and is_base(c[2]) and c[2] not in (WASLA, 'ـ') for c in cs)
got = pick(only_short, 12, score=lambda w: nletters(w))
OUT['shortonly'] = [ex(w, first={FATHA:'fatha', KASRA:'kasra', DAMMA:'damma'}[clusters(w['t'])[0][3]]) for w in got]
# ── L9 tanwin: last letter carries plain tanwin; no tajweed marks anywhere in the word
def tanwin_kind(w):
    cs = clusters(w['t'])
    if not clean(w): return None
    for c in reversed(cs):
        for T, nm in ((FATHATAN, 'an'), (DAMMATAN, 'un'), (KASRATAN, 'in')):
            if T in c[3]: return nm
        if c[2] in 'اى' and c[3] == '': continue   # alif after fathatan
        return None
    return None
tan = {}
for nm in ('an', 'un', 'in'):
    got = pick(lambda w, nm=nm: tanwin_kind(w) == nm and not w['last'], 4, score=lambda w: nletters(w))
    tan[nm] = []
    for w in got:
        cs = clusters(w['t']); c = next(c for c in reversed(cs) if any(T in c[3] for T in TANWIN))
        tan[nm].append(ex(w, hi=[c[0], c[1]], tan=nm))
OUT['tanwin'] = tan
# ── L10 sukun: a letter with sukun that is not the last letter
def has_inner_sukun(w):
    cs = clusters(w['t'])
    return plain(w) and cs[0][2] != WASLA and any(SUKUN in c[3] for c in cs) and nletters(w) <= 5
got = pick(has_inner_sukun, 8, score=lambda w: nletters(w))
OUT['sukun'] = []
for w in got:
    c = next(c for c in clusters(w['t']) if SUKUN in c[3])
    OUT['sukun'].append(ex(w, hi=[c[0], c[1]]))
# ── L11 shadda (not after ٱل, not the Name of Allah)
def shadda_ok(w):
    t = word_part(w['t']); cs = clusters(t)
    if not plain(w) or cs[0][2] == WASLA or 'لله' in skel(t): return False
    return any(SHADDA in c[3] for c in cs) and nletters(w) <= 5
got = pick(shadda_ok, 8, score=lambda w: nletters(w))
OUT['shadda'] = []
for w in got:
    c = next(c for c in clusters(w['t']) if SHADDA in c[3])
    OUT['shadda'].append(ex(w, hi=[c[0], c[1]]))
# ── L12/13 madd letters: bare ا after fatha, bare و after damma, bare ي/ى after kasra
def madd_kind(w):
    cs = clusters(w['t']); found = []
    for k in range(1, len(cs)):
        b, m, pm = cs[k][2], cs[k][3], cs[k-1][3]
        if m != '': continue
        if b == 'ا' and pm.endswith(FATHA): found.append(('a', k))
        if b == 'و' and pm.endswith(DAMMA): found.append(('u', k))
        if b in 'يى' and pm.endswith(KASRA): found.append(('i', k))
    return found
madd = {}
for nm in ('a', 'u', 'i'):
    def pr(w, nm=nm):
        f = madd_kind(w); return clean(w) and MADDAH not in w['t'] and SUPALEF not in w['t'] and len(f) == 1 and f[0][0] == nm and nletters(w) <= 6
    got = pick(pr, 5, score=lambda w: nletters(w))
    madd[nm] = []
    for w in got:
        k = madd_kind(w)[0][1]; cs = clusters(w['t'])
        madd[nm].append(ex(w, hi=[cs[k-1][0], cs[k][1]], madd=nm))
OUT['madd'] = madd
# superscript (small) alif, read as a long ā
got = pick(lambda w: SUPALEF in w['t'] and clean(w) and MADDAH not in w['t'], 3, score=lambda w: nletters(w))
OUT['smallalif'] = []
for w in got:
    t = word_part(w['t']); i = t.index(SUPALEF)
    cs = clusters(t); c = next(c for c in cs if c[0] <= i < c[1])
    OUT['smallalif'].append(ex(w, hi=[c[0], c[1]]))
got = pick(lambda w: MADDAH in word_part(w['t']) and clean(w), 2, score=lambda w: nletters(w))
OUT['maddah'] = [ex(w) for w in got]
# ── L14 hamza forms and alif wasla
hz = []
for H in 'ءأإؤئ':
    got = pick(lambda w, H=H: H in word_part(w['t']) and clean(w) and SUPALEF not in w['t'] and (H == 'ء' or MADDAH not in w['t']) and not any(T in w['t'] for T in TANWIN) and nletters(w) <= 6, 2, score=lambda w: nletters(w))
    for w in got:
        t = word_part(w['t']); i = t.index(H); c = next(c for c in clusters(t) if c[0] == i)
        hz.append(ex(w, hi=[c[0], c[1]], hamza=H))
OUT['hamza'] = hz
# ── L15 lam: sun (no sukun on lam, shadda on next) / moon (sukun on lam)
SUN = set('ت ث د ذ ر ز س ش ص ض ط ظ ل ن'.split()); MOON = set('ا ب ج ح خ ع غ ف ق ك م ه و ي'.split())
def lam_kind(w):
    t = word_part(w['t']); cs = clusters(t)
    if len(cs) < 3 or cs[0][2] != WASLA or cs[1][2] != 'ل' or not clean(w): return None
    if skel(t).startswith('ٱلله'): return None
    nxt = cs[2]
    if cs[1][3] == '' and SHADDA in nxt[3] and nxt[2] in SUN: return ('sun', nxt[2])
    if cs[1][3] == SUKUN and nxt[2] in MOON: return ('moon', nxt[2])
    return None
lam = {'sun': [], 'moon': []}
for kind in ('sun', 'moon'):
    have = set()
    for w in sorted([w for w in WORDS if ok_audio(w) and lam_kind(w) and lam_kind(w)[0] == kind], key=lambda w: (w['rank'], nletters(w))):
        L = lam_kind(w)[1]
        if L in have or L == 'ل': continue
        have.add(L); cs = clusters(w['t'])
        lam[kind].append(ex(w, hi=[cs[1][0], cs[2][1]], lam=kind, next=L))
    lam[kind].sort(key=lambda e: LETTERS.index(e['next']) if e['next'] in LETTERS else 99)
OUT['lam'] = lam
# ── L16 stopping at the end of an ayah: Husary ayah audio (real stop)
EA = 'https://everyayah.com/data/Husary_Muallim_128kbps/%03d%03d.mp3'
def eaudio(k): s, a = vkey(k); return EA % (s, a)
stops = []
def last_kind(w):
    t = word_part(w['t']); cs = clusters(t); lc = cs[-1]
    if not clean(w): return None
    if lc[2] == 'ة' and lc[3] in VOWELS | TANWIN: return 'ta'
    if lc[2] in 'ا' and lc[3] == '' and len(cs) > 1 and FATHATAN in cs[-2][3]: return 'an'
    if lc[3] in (DAMMATAN, KASRATAN): return 'tanwin'
    if lc[3] in VOWELS and lc[2] not in 'اوىي': return 'vowel'
    return None
for kind in ('vowel', 'tanwin', 'an', 'ta'):
    got = pick(lambda w, kind=kind: w['last'] and last_kind(w) == kind, 2, score=lambda w: nletters(w))
    for w in got:
        cs = clusters(w['t']); c = cs[-2] if kind == 'an' else cs[-1]
        stops.append(dict(k=w['k'], p=w['p'], t=w['t'], a=eaudio(w['k']), hi=[c[0], cs[-1][1]], stop=kind))
OUT['stops'] = stops
# waqf signs inside ayat (shown as written in the Mushaf text); shortest ayah, juz 30 first
signs = {}
allv = dict(verses)
for f in glob.glob(os.path.join(CACHE, 'x*.json')):
    for v in json.load(open(f)): allv[v['verse_key']] = v
for S in ['\u06D8', '\u06D9', '\u06DA', '\u06D6', '\u06D7', '\u06DB']:
    best = None
    for k, v in allv.items():
        if k in ('10:1', '13:1', '27:1', '38:1', '50:1', '68:1'): continue
        ws = [w for w in v['words'] if w['char_type_name'] == 'word']
        hit = [w for w in ws if S in w['text_uthmani']]
        if not hit: continue
        sc = (vkey(k)[0] not in ORDER, len(ws))
        if best is None or sc < best[0]:
            best = (sc, dict(k=k, p=hit[0]['position'], t=hit[0]['text_uthmani'], a=eaudio(k), words=[w['text_uthmani'] for w in hit], n=len(ws)))
    if best: signs['%04X' % ord(S)] = best[1]
    else: problems.append('no example for waqf sign U+%04X' % ord(S))
OUT['waqf'] = signs
# ── muqatta'at (letters recited by name)
muq = []
for k in ['2:1','7:1','10:1','13:1','19:1','20:1','26:1','27:1','36:1','38:1','40:1','42:2','50:1','68:1']:
    v = verses[k]; ws = [w for w in v['words'] if w['char_type_name'] == 'word']
    w0 = ws[0]; t = word_part(w0['text_uthmani'])
    letters = [c[2] for c in clusters(t)]
    if len(ws) == 1: a, src = eaudio(k), 'husary'
    else: a, src = 'https://audio.qurancdn.com/' + w0['audio_url'], 'wbw'
    muq.append(dict(k=k, p=w0['position'], t=w0['text_uthmani'], letters=letters, a=a, src=src))
OUT['muqattaat'] = muq
# ── whole surahs (lesson 17/18)
def surah(n):
    res = []
    for a in range(1, 200):
        k = '%d:%d' % (n, a)
        if k not in verses: break
        v = verses[k]
        res.append(dict(k=k, a=eaudio(k), w=[dict(p=w['position'], t=w['text_uthmani'], a='https://audio.qurancdn.com/' + w['audio_url']) for w in v['words'] if w['char_type_name'] == 'word']))
    return res
OUT['surahs'] = {str(n): surah(n) for n in (1, 112, 113, 114)}
OUT['_problems'] = problems
letters_list = [dict(l=L, ex=OUT['letters'][L]) for L in LETTERS if L in OUT['letters']]
OUT['letters'] = letters_list
# every audio URL must answer 200 with an audio type
urls = set()
def walk(x):
    if isinstance(x, dict):
        for k, v in x.items():
            if k == 'a' and isinstance(v, str): urls.add(v)
            else: walk(v)
    elif isinstance(x, list):
        for v in x: walk(v)
walk(OUT)
def head(u):
    r = subprocess.run(['curl', '-s', '-o', '/dev/null', '-w', '%{http_code} %{content_type}', '-I', u], capture_output=True, text=True)
    return u, r.stdout
with concurrent.futures.ThreadPoolExecutor(16) as pool:
    for u, st in pool.map(head, sorted(urls)):
        if not st.startswith('200') or 'audio' not in st: problems.append('audio not reachable: ' + u + ' (' + st + ')')
problems = [p for p in problems if p]
res = dict(
    generated=datetime.date.today().isoformat(),
    sources=dict(text='Quran.com API v4, text_uthmani', words='Quran.com word-by-word audio (audio.qurancdn.com)',
                 ayat='Mahmoud Khalil al-Husary, teaching recitation (Muallim), everyayah.com'),
    note='Generated by tools/build_examples.py. Do not edit by hand.',
    unvalidated=problems, audio_checked=len(urls))
res.update({k: v for k, v in OUT.items() if k != '_problems'})
dst = os.path.join(os.path.dirname(HERE), 'examples.json')
json.dump(res, open(dst, 'w'), ensure_ascii=False, separators=(',', ':'))
print('wrote', dst, '-', len(urls), 'audio URLs checked;', 'problems:', problems or 'none')
