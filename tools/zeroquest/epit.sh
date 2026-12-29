#!/bin/bash
# Zero Quest – kiadási csomag építése.  Futtatás:  tools/zeroquest/epit.sh  (Node kell hozzá)
# A src/ forrásaiból egyetlen jatekok/zeroquest/jatek.js készül, a verzió az adat/ tartalmából képzett ujjlenyomat.
set -e
cd "$(dirname "$0")"; KI=../../jatekok/zeroquest
[ -d node_modules/three ] || npm i --no-save --silent three@0.188.0 three-mesh-bvh@0.10.1 esbuild@0.28.2
VER=$(cd $KI/adat && find . -type f | LC_ALL=C sort | xargs sha1sum | sha1sum | cut -c1-10)
npx esbuild src/jatek.js --bundle --minify --format=esm --target=es2022 --charset=utf8 --define:ADATVER="\"$VER\"" --banner:js="/* Zero Quest – A Nulladik. Forrás: tools/zeroquest/src · three.js (MIT), three-mesh-bvh (MIT) */" --outfile=$KI/jatek.js
echo "adatverzió: $VER"
