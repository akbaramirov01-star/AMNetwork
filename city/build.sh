#!/bin/sh
# Rebuild /city/city.js from city/src. Usage: sh city/build.sh <folder with node_modules/three@0.187.0 and esbuild@0.25.0> <version>
set -e
D=$(cd "$(dirname "$0")" && pwd); M=$1; V=${2:-$(date +%Y%m%d)}
# the hash of every picture, model and map goes into the program (src/asset.js)
(cd "$D" && python3 - <<'P'
import hashlib,json,os
o={}
for d in ('m','tex','img','data','snd'):
    for r,_,fs in os.walk(d):
        for f in fs:
            p=os.path.join(r,f)
            if not f.startswith('.'): o[p]=hashlib.sha1(open(p,'rb').read()).hexdigest()[:7]
open('src/assets.gen.js','w').write('export default '+json.dumps(dict(sorted(o.items())),separators=(',',':'))+';\n')
json.dump(o,open('/tmp/amn-city-hash.json','w'))
P
)
NODE_PATH="$M/node_modules" "$M/node_modules/.bin/esbuild" "$D/src/main.js" --bundle --minify --target=es2020 --alias:three/addons="$M/node_modules/three/examples/jsm" --define:VER="\"$V\"" --legal-comments=none --banner:js="/* Amanah City, AM Network. Uses three.js r187 (MIT, threejs.org). Source: city/src */" --outfile="$D/city.js" --log-level=warning
sed -i "s/\(city\.\(css\|js\)?v=\)[A-Za-z0-9]*/\1$V/g" "$D/index.html"
# list of everything the game needs without a network (the page keeps it in the "amn-game-v1" cache)
(cd "$(dirname "$0")" && python3 - "$V" <<'P'
import json,os,sys
H=json.load(open('/tmp/amn-city-hash.json')); A=lambda p:'/city/'+p+'?h='+H[p]
v=sys.argv[1]; f=['/city/','/city/city.js?v='+v,'/city/city.css?v='+v,'/city/manifest.json','/city/icon-192.png','/icons/icon-192.png']
f+=[A('tex/'+n) for n in sorted(os.listdir('tex')) if os.path.isfile('tex/'+n)]
f+=[A('img/capital.webp'),A('img/rule.webp'),A('data/airports.json')]
json.dump({'v':v,'files':f},open('files.json','w'))
P
)
