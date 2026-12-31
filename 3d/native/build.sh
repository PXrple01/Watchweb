#!/bin/sh
# Builds bin/phase_rules.* again. Only needed after a change in src/rules.cpp or for a new QuickJS.
# Needs git, Python with "pip install scons", gcc, and mingw-w64 for the Windows library.
set -e
cd "$(dirname "$0")"
source=${1:-../../../native-source}
mkdir -p "$source"
[ -d "$source/godot-cpp" ] || git clone -q --depth 1 -b godot-4.5-stable https://github.com/godotengine/godot-cpp "$source/godot-cpp"
[ -d "$source/quickjs" ] || git clone -q --depth 1 -b v0.19.0 https://github.com/quickjs-ng/quickjs "$source/quickjs"
for platform in linux windows; do
  scons -Q platform=$platform arch=x86_64 target=template_release source="$source" -j4 use_mingw=yes
done
strip ../bin/phase_rules.linux.x86_64.so
x86_64-w64-mingw32-strip ../bin/phase_rules.windows.x86_64.dll
