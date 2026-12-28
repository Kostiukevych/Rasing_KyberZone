@echo off
cd /d "%~dp0"
set B=https://cdn.jsdelivr.net/npm/three@0.128.0
curl -L -o three.min.js %B%/build/three.min.js
curl -L -o fflate.min.js %B%/examples/js/libs/fflate.min.js
curl -L -o FBXLoader.js %B%/examples/js/loaders/FBXLoader.js
pause
curl -L -o GLTFLoader.js https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js
curl -L -o DRACOLoader.js https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js
