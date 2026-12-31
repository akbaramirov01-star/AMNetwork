#!/usr/bin/env python3
"""Puts our native code, widgets, icons and permissions into the generated project app/android (git-ignored).
Run after `npx cap add android` and `npm run sounds`; safe to run again. Needs Pillow."""
import pathlib, re, shutil
from PIL import Image

APP = pathlib.Path(__file__).resolve().parent.parent
MAIN = APP / 'android/app/src/main'
SRC = APP / 'native/android'
assert MAIN.is_dir(), 'first: npx cap add android'

java = MAIN / 'java/io/amnetwork/app'
for f in (SRC / 'java').glob('*.java'):
    shutil.copy(f, java / f.name)
shutil.copytree(SRC / 'res', MAIN / 'res', dirs_exist_ok=True)

# ── tests of the widgets on the computer (Robolectric): cd android && ./gradlew :app:testDebugUnitTest; pictures in app/build/widget-shots ──
T = APP / 'android/app/src/test'
(T / 'java/io/amnetwork/app').mkdir(parents=True, exist_ok=True); (T / 'resources').mkdir(parents=True, exist_ok=True)
shutil.copy(SRC / 'test/WidgetTest.java', T / 'java/io/amnetwork/app/WidgetTest.java')
for f in (SRC / 'test').glob('set_*.json'):
    shutil.copy(f, T / 'resources' / f.name)
g = APP / 'android/app/build.gradle'
t = g.read_text()
if 'robolectric' not in t:
    t = t.replace('    testImplementation "junit:junit:$junitVersion"', '    testImplementation "junit:junit:$junitVersion"\n    testImplementation "org.robolectric:robolectric:4.16"')
    t = t.replace('    buildTypes {', '    testOptions { unitTests { includeAndroidResources = true; all { systemProperty "amn.shots", "$buildDir/widget-shots"; maxHeapSize = "3g" } } }\n    buildTypes {', 1)
    g.write_text(t)

# ── manifest ──
RECEIVERS = ''.join(f'''
        <receiver android:name=".AmnWidgets${cls}" android:exported="false" android:label="@string/w_{res}">
            <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/w_{res}_info" />
        </receiver>''' for cls, res in (('Prayer', 'prayer'), ('Hijri', 'hijri'), ('Dhikr', 'dhikr'), ('Ayah', 'ayah'))) + '''
        <receiver android:name=".AmnWidgets$Tick" android:exported="false">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
                <action android:name="android.intent.action.MY_PACKAGE_REPLACED" />
                <action android:name="android.intent.action.TIME_SET" />
                <action android:name="android.intent.action.TIMEZONE_CHANGED" />
            </intent-filter>
        </receiver>'''
LINKS = '''
            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="https" android:host="amnetwork.io" />
            </intent-filter>'''
PERMS = ''.join(f'\n    <uses-permission android:name="android.permission.{p}" />' for p in ('ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION'))
B, E = '<!-- amn:begin -->', '<!-- amn:end -->'
m = MAIN / 'AndroidManifest.xml'
t = re.sub(re.escape(B) + '.*?' + re.escape(E), '', m.read_text(), flags=re.S)
wrap = lambda s: B + s + E
t = t.replace('</activity>', wrap(LINKS) + '</activity>', 1)
t = t.replace('</application>', wrap(RECEIVERS) + '</application>', 1)
t = t.replace('</manifest>', wrap(PERMS) + '</manifest>', 1)
# login tokens and the visitor's place stay out of Google's cloud backup
t = t.replace('android:allowBackup="true"', 'android:allowBackup="false"')
m.write_text(t)

# ── launcher icon: our full green square; the launcher shows the middle 72 of 108 units ──
full = Image.open(APP / 'assets/icon-only.png').convert('RGB')
mask = Image.open(APP.parent / 'icons/app-maskable-512.png').convert('RGB')
mask = mask.crop((33, 33, 479, 479))                               # the sign 15% larger: it still fits a round launcher icon
white = Image.open(APP / 'assets/icon-foreground-white.png').convert('RGBA')
for name, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    d = MAIN / f'res/mipmap-{name}'
    n, inner, edge = int(108 * k), int(72 * k), int(18 * k)
    pic = mask.resize((inner, inner), Image.LANCZOS)
    canvas = Image.new('RGB', (n, n))
    for x in range(n):                                            # repeat the border pixels outwards
        sx = min(max(x - edge, 0), inner - 1)
        canvas.paste(pic.crop((sx, 0, sx + 1, inner)), (x, edge))
    canvas.paste(canvas.crop((0, edge, n, edge + 1)).resize((n, edge)), (0, 0))
    canvas.paste(canvas.crop((0, edge + inner - 1, n, edge + inner)).resize((n, n - edge - inner)), (0, edge + inner))
    canvas.save(d / 'ic_launcher_background.png')
    Image.new('RGBA', (n, n), (0, 0, 0, 0)).save(d / 'ic_launcher_foreground.png')
    mono = Image.new('RGBA', (n, n), (0, 0, 0, 0)); s = white.resize((inner, inner), Image.LANCZOS); mono.paste(s, (edge, edge), s)
    mono.save(d / 'ic_launcher_mono.png')
    size = int(48 * k)
    full.resize((size, size), Image.LANCZOS).save(d / 'ic_launcher.png')
    full.resize((size, size), Image.LANCZOS).save(d / 'ic_launcher_round.png')
for f in ('ic_launcher', 'ic_launcher_round'):
    (MAIN / f'res/mipmap-anydpi-v26/{f}.xml').write_text('''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
    <monochrome android:drawable="@mipmap/ic_launcher_mono" />
</adaptive-icon>
''')
for old in ('drawable/ic_launcher_background.xml', 'drawable-v24/ic_launcher_foreground.xml', 'values/ic_launcher_background.xml'):
    (MAIN / 'res' / old).unlink(missing_ok=True)
# splash screen: the sign on our dark green, in every density folder of the template
for f in (MAIN / 'res').glob('drawable*/splash.png'):
    w, h = Image.open(f).size
    s = Image.new('RGB', (w, h), (10, 26, 17)); q = int(min(w, h) * .34)
    i = full.resize((q, q), Image.LANCZOS); a = Image.new('L', (q * 4, q * 4), 0)
    from PIL import ImageDraw
    ImageDraw.Draw(a).rounded_rectangle((0, 0, q * 4 - 1, q * 4 - 1), q * 4 * .23, fill=255)
    s.paste(i, ((w - q) // 2, (h - q) // 2), a.resize((q, q), Image.LANCZOS)); s.save(f)
print('android project ready')
