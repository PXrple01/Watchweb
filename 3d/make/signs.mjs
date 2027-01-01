// Draws the few signs that the normal letters do not have (star, dice, tick, pause, diamond) and saves them as a tiny font.
// node make/signs.mjs
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const EM = 1000, TAU = Math.PI*2
const ring = (x, y, r, hole = false, n = 20) => Array.from({length:n},(_, i) => { const a = (hole ? 1 : -1)*i/n*TAU; return [x+Math.cos(a)*r,y+Math.sin(a)*r] })
const plate = (x, y, w, h, r) => [[x+w-r,y+r,0],[x+r,y+r,-1],[x+r,y+h-r,-2],[x+w-r,y+h-r,-3]].flatMap(([a, b, q]) => Array.from({length:6},(_, i) => { const t = (q-i/5)*TAU/4; return [a+Math.cos(t)*r,b+Math.sin(t)*r] }))
const star = Array.from({length:10},(_, i) => { const a = TAU/4-i/10*TAU, r = i%2 ? 215 : 450; return [450+Math.cos(a)*r,345+Math.sin(a)*r] })
const eyes = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]]
const die = at => [plate(40,-40,800,800,170),...at.map(i => ring(230+i%3*210,150+Math.floor(i/3)*210,88,true))]

// letter: how wide it is, and its shapes
const signs = {
  '◆':[760,[[[380,720],[730,350],[380,-20],[30,350]]]],
  'Ⅱ':[700,[plate(110,0,170,700,60),plate(420,0,170,700,60)]],
  '★':[900,[star]],
  '✓':[840,[[[50,330],[150,430],[330,250],[690,620],[790,520],[330,50]]]],
}
eyes.forEach((e, i) => signs[String.fromCodePoint(0x2680+i)] = [880,die(e)])

const u16 = n => [n>>8&255,n&255], u32 = n => [...u16(n>>>16),...u16(n)], flat = l => l.flat(Infinity)
const list = Object.entries(signs).map(([k, v]) => [k.codePointAt(0),...v]).sort((a, b) => a[0]-b[0])
const box = shapes => { const p = shapes.flat().map(q => q.map(Math.round)); return [Math.min(...p.map(q => q[0])),Math.min(...p.map(q => q[1])),Math.max(...p.map(q => q[0])),Math.max(...p.map(q => q[1]))] }
function glyph(shapes) {
  let n = -1, last = [0,0]
  const ends = shapes.map(s => u16(n += s.length)), p = shapes.flat().map(q => q.map(Math.round))
  const go = k => p.map((q, i) => u16(q[k]-(i ? p[i-1][k] : last[k])))
  const out = flat([u16(shapes.length),box(shapes).map(u16),ends,u16(0),p.map(() => 1),go(0),go(1)])
  while (out.length%4) out.push(0)
  return out
}
const drawn = [[],...list.map(l => glyph(l[2]))], count = drawn.length
let far = 0
const loca = flat([0,...drawn.map(g => far += g.length)].map(u32))
const points = Math.max(...list.map(l => l[2].flat().length)), lines = Math.max(...list.map(l => l[2].length))
const segs = [...list.map((l, i) => [l[0],l[0],i+1-l[0]]),[0xffff,0xffff,1]], half = 2**Math.floor(Math.log2(segs.length))
const map = flat([u16(4),u16(16+segs.length*8),u16(0),u16(segs.length*2),u16(half*2),u16(Math.log2(half)),u16(segs.length*2-half*2),segs.map(s => u16(s[1])),u16(0),segs.map(s => u16(s[0])),segs.map(s => u16(s[2])),segs.map(() => u16(0))])
const tables = {
  cmap:flat([u16(0),u16(1),u16(3),u16(1),u32(12),map]),
  glyf:drawn.flat(),
  head:flat([u32(0x10000),u32(0x10000),u32(0),u32(0x5f0f3cf5),u16(3),u16(EM),u32(0),u32(0),u32(0),u32(0),[0,-40,900,800].map(u16),u16(0),u16(8),u16(2),u16(1),u16(0)]),
  hhea:flat([u32(0x10000),u16(1066),u16(-300),u16(0),u16(900),Array(11).fill(u16(0)),u16(count)]),
  hmtx:flat([u16(500),u16(0),list.map(l => [u16(l[1]),u16(box(l[2])[0])])]),
  loca,
  maxp:flat([u32(0x10000),u16(count),u16(points),u16(lines),Array(11).fill(u16(0))]),
}
const sum = b => { let n = 0; for (let i = 0; i<b.length; i += 4) n = (n+((b[i]<<24|(b[i+1] ?? 0)<<16|(b[i+2] ?? 0)<<8|(b[i+3] ?? 0))>>>0))>>>0; return n }
const names = Object.keys(tables), wide = 2**Math.floor(Math.log2(names.length))*16
let at = 12+names.length*16
const heads = [], body = []
for (const n of names) {
  const b = tables[n], size = b.length
  heads.push([...n].map(c => c.charCodeAt(0)),u32(sum(b)),u32(at),u32(size))
  while (b.length%4) b.push(0)
  body.push(b); at += b.length
}
const file = flat([u32(0x10000),u16(names.length),u16(wide),u16(Math.log2(wide/16)),u16(names.length*16-wide),heads,body])
writeFileSync(fileURLToPath(new URL('../fonts/signs.ttf',import.meta.url)),Uint8Array.from(file))
console.log(`signs.ttf: ${list.length} signs, ${file.length} bytes`)
