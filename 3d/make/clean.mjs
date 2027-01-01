// Turns and moves every figure and looks for faults: black specks inside a figure, and holes where a side is missing.
// GODOT=/path/to/godot node make/clean.mjs [folder for pictures of the faults] [only,these]
import { execFile } from 'node:child_process'
import { cpus, tmpdir } from 'node:os'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { kinds } from '../../phase-shift/foes.js'

const root = fileURLToPath(new URL('..',import.meta.url)), [,,folder,only] = process.argv
const heroes = ['hunter','bulwark','weaver','dancer','swarm','time'].map(h => 'hero:'+h)
const ids = only ? only.split(',') : [...heroes,...Object.keys(kinds)]
const small = 24 // a black place inside with fewer points than this is a speck, a larger one is a real gap between two parts
// Small gaps that belong there: a bow and its string, a ring on a sword, an arm away from the body. More than that is a fault.
// The six figures are looked at in 64 moments each, everyone else in 8.
const known = {'pet:queen':6,'pet:loco':1,'pet:wreck':2,'hero:hunter':22,'hero:bulwark':14,'hero:dancer':12,'hero:weaver':10,'hero:swarm':18,'hero:time':19,'doll':4,'shadow':1,'echo':1,'kraken':2,'puppeteer':1,'zero':2,'crown':1,'warden':3,'grabber':1}
const place = mkdtempSync(tmpdir()+'/clean-')

const godot = list => new Promise((done, no) => execFile(process.env.GODOT ?? 'godot',['--path',root,'--rendering-driver','opengl3','--audio-driver','Dummy','--resolution','1920x360','res://tools/clean.tscn','--',place,list.join()],{maxBuffer:1e8},(e, out, err) => e ? no(e) : done(out+err)))

// All places of one colour that hang together, and whether they touch the green around the figure
function spots(w, h, kind, color) {
  const seen = new Uint8Array(w*h), out = [], todo = []
  for (let s = 0; s<w*h; s++) {
    if (kind[s]!==color || seen[s]) continue
    let n = 0, open = false, sx = 0, sy = 0
    todo.push(s); seen[s] = 1
    while (todo.length) {
      const p = todo.pop(), x = p%w, y = (p-x)/w
      n++; sx += x; sy += y
      for (let dy = -1; dy<=1; dy++) for (let dx = -1; dx<=1; dx++) {
        const u = x+dx, v = y+dy, q = u+v*w
        if (u<0 || v<0 || u>=w || v>=h) { open = true; continue }
        if (kind[q]===0) open = true
        if (kind[q]===color && !seen[q]) { seen[q] = 1; todo.push(q) }
      }
    }
    out.push({n,open,x:Math.round(sx/n),y:Math.round(sy/n)})
  }
  return out
}
const crc = b => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k<8; k++) c = c&1 ? c>>>1^0xedb88320 : c>>>1 } return ~c>>>0 }
function png(w, h, rgb) {
  const rows = Buffer.alloc((w*3+1)*h), piece = (name, data) => { const b = Buffer.concat([Buffer.from(name),data]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(data.length); c.writeUInt32BE(crc(b)); return Buffer.concat([n,b,c]) }
  for (let y = 0; y<h; y++) rgb.copy(rows,y*(w*3+1)+1,y*w*3,(y+1)*w*3)
  const head = Buffer.alloc(13); head.writeUInt32BE(w,0); head.writeUInt32BE(h,4); head[8] = 8; head[9] = 2
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),piece('IHDR',head),piece('IDAT',deflateSync(rows)),piece('IEND',Buffer.alloc(0))])
}

// The faults from close by, in one row
function close(w, h, rgb, list) {
  const r = 60, big = 3, wide = r*big, out = Buffer.alloc(wide*8*wide*3)
  list.forEach((s, i) => { for (let y = 0; y<wide; y++) for (let x = 0; x<wide; x++) { const u = Math.max(0,Math.min(w-1,s.x-r/2+Math.floor(x/big))), v = Math.max(0,Math.min(h-1,s.y-r/2+Math.floor(y/big))); rgb.copy(out,(i*wide+x+y*wide*8)*3,(u+v*w)*3,(u+v*w)*3+3) } })
  return png(wide*8,wide,out)
}

const parts = Math.min(3,cpus().length,ids.length)
const said = await Promise.all(Array.from({length:parts},(_, k) => godot(ids.filter((_, i) => i%parts===k))))
for (const text of said) for (const l of text.split('\n')) if (/ERROR/.test(l) && !/vsync|V-Sync/i.test(l)) console.log(l)
let bad = 0
for (const id of ids) {
  const raw = readFileSync(`${place}/${id.replace(':','_')}.raw`), w = raw.readUInt32LE(0), h = raw.readUInt32LE(4), rgb = raw.subarray(8), kind = new Uint8Array(w*h)
  for (let i = 0; i<w*h; i++) { const r = rgb[i*3], g = rgb[i*3+1], b = rgb[i*3+2]; kind[i] = g>200 && r<60 ? 0 : r>200 && g<60 ? 2 : b>200 && r<60 ? 3 : 1 }
  const specks = spots(w,h,kind,2).filter(s => !s.open && s.n>5 && s.n<small), holes = spots(w,h,kind,3).filter(s => s.n>5), gaps = spots(w,h,kind,2).filter(s => !s.open && s.n>=small).length
  if (specks.length+holes.length<=(known[id] ?? 0)) continue
  bad++
  console.log(id.padEnd(14),`specks ${specks.length} (${specks.map(s => s.n).sort((a, b) => b-a).slice(0,6)})  holes ${holes.length} (${holes.map(s => s.n).sort((a, b) => b-a).slice(0,6)})  open gaps ${gaps}`)
  if (folder) { mkdirSync(folder,{recursive:true}); writeFileSync(`${folder}/${id.replace(':','_')}.png`,close(w,h,rgb,[...specks,...holes].sort((a, b) => b.n-a.n).slice(0,8))) }
}
rmSync(place,{recursive:true})
console.log(bad ? `${bad} of ${ids.length} figures have faults` : `all ${ids.length} figures are clean`)
process.exitCode = bad ? 1 : 0
