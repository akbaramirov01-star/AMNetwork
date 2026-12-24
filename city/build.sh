#!/bin/sh
# Rebuild /city/city.js from city/src. Usage: sh city/build.sh <folder with node_modules/three@0.187.0 and esbuild@0.25.0> <version>
set -e
D=$(cd "$(dirname "$0")" && pwd); M=$1; V=${2:-$(date +%Y%m%d)}
NODE_PATH="$M/node_modules" "$M/node_modules/.bin/esbuild" "$D/src/main.js" --bundle --minify --target=es2020 --alias:three/addons="$M/node_modules/three/examples/jsm" --define:VER="\"$V\"" --legal-comments=none --banner:js="/* Amanah City, AM Network. Uses three.js r187 (MIT, threejs.org). Source: city/src */" --outfile="$D/city.js" --log-level=warning
sed -i "s/\(city\.\(css\|js\)?v=\)[A-Za-z0-9]*/\1$V/g" "$D/index.html"
