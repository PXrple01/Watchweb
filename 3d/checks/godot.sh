#!/bin/sh
# Starts Godot on a screen that is not there: GODOT=/path/to/godot checks/godot.sh 1783x868 arguments…
size=$1; shift
exec xvfb-run -a -s "-screen 0 ${size}x24" "${GODOT:-godot}" --path "$(dirname "$0")/.." --rendering-driver opengl3 --audio-driver Dummy --resolution "$size" "$@"
