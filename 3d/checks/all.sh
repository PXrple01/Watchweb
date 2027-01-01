#!/bin/bash
# The big test with real pictures, 1685 cases: GODOT=/path/to/godot checks/all.sh folder [parts] [sink=1] [group=items] [only=name,name]
# It takes some minutes. sink=1 also says how deep things go into the ground. "loose:" has to be 0, only thrown copies of figures may have a little.
here=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1"; to=$(cd "$1" && pwd); parts=${2:-4}; shift 2
rm -f "$to"/all?.txt "$to"/log?.txt; node "$here/../make/check.mjs" write "$to/test.js"
for p in $(seq 0 $((parts-1))); do "$here/godot.sh" 640x380 --fixed-fps 60 res://tools/all.tscn -- rules="$to/test.js" out="$to" part=$p parts=$parts "$@" > "$to/log$p.txt" 2>&1 & done; wait
grep -h "SCRIPT ERROR\|SHADER ERROR" "$to"/log?.txt | sort | uniq -c
grep -h "^sink" "$to"/log?.txt | sort -k2,2 -k3,3nr | awk '!s[$2]++' | sort -k3,3nr | head -20
node -e '
const fs = require("fs"), [to] = process.argv.slice(1), by = {}
for (const f of fs.readdirSync(to).filter(f => /^all\d+\.txt$/.test(f))) for (const l of fs.readFileSync(to+"/"+f,"utf8").split("\n").filter(Boolean)) { const r = JSON.parse(l), b = by[r.group] ??= {cases:0,bad:0}; b.cases++; if (r.faults.length) { b.bad++; console.log(r.group,r.id,r.faults.join()) } }
console.table(by); console.log("cases",Object.values(by).reduce((a, b) => a+b.cases,0))' "$to"
