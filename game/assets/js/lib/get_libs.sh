#!/bin/sh
# Скачивает библиотеки в эту папку (нужен интернет один раз)
B=https://cdn.jsdelivr.net/npm/three@0.128.0
cd "$(dirname "$0")"
curl -L -o three.min.js $B/build/three.min.js
curl -L -o fflate.min.js $B/examples/js/libs/fflate.min.js
curl -L -o FBXLoader.js $B/examples/js/loaders/FBXLoader.js
curl -L -o GLTFLoader.js $B/examples/js/loaders/GLTFLoader.js
curl -L -o DRACOLoader.js $B/examples/js/loaders/DRACOLoader.js
