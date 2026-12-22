// One sticker for every finished arc, stuck to the back of the tape.
// Nothing is stored. Stickers follow from the watched episodes, on every device.
import { completed } from './ratings.js'

let art = {glyphs:{},motifs:{}}
export const loadStickers = data => { art = data }

// Base, ink and light. Neighbouring arcs never share a colour.
const colors = [
  ['#e4372a','#2b0b12','#ffe9c9'],['#1c6fd6','#071631','#e2f3ff'],['#fbbb35','#3b1a08','#fffbe8'],
  ['#7a45c8','#1b0a37','#f4e8ff'],['#129e8c','#04282a','#e4ffee'],['#22222d','#ffcf4d','#22222d'],
  ['#f5711f','#341005','#fff1da'],['#ee5c8c','#3c0a21','#ffecf2'],['#fff1d2','#c22d1c','#ffc95c']
]
const polygon = (corners, outer, inner = outer) => 'M'+Array.from({length:corners},(_,i) => {
  const angle = i*2*Math.PI/corners-Math.PI/2, r = i%2 ? inner : outer
  return (r*Math.cos(angle)).toFixed(2)+' '+(r*Math.sin(angle)).toFixed(2)
}).join('L')+'z'
const shapes = [
  'M-10 0a10 10 0 1 0 20 0 10 10 0 1 0-20 0z', polygon(28,10.6,9.1), 'M-5-9H5a4 4 0 0 1 4 4V5a4 4 0 0 1-4 4H-5a4 4 0 0 1-4-4V-5a4 4 0 0 1 4-4z',
  polygon(6,10.8), 'M0-10.4Q5-7.500 9.300-7.800 10 6 0 10.800-10 6-9.300-7.800-5-7.500 0-10.400z', polygon(8,10.4)
]
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;')

function draw(show, arc, name) {
  const index = show.arcs.indexOf(arc)
  const [base,ink,light] = colors[index*4%colors.length]
  const glyph = art.glyphs[art.motifs[show.source.slug]?.[arc.id]] ?? art.glyphs.star ?? ''
  // Short names become printed labels, the others a picture.
  const label = name.length<=9 && index%3===0
  const shape = label ? 'M-13.500-6h27a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-27a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z' : shapes[index*5%shapes.length]
  const picture = (x,scale) => `<g transform="translate(${x} 0) scale(${scale}) translate(-12 -12)" fill="${light}" stroke="${ink}" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round">${glyph}</g>`
  return `<path d="${shape}" transform="translate(.5 .8)" fill="#0006" stroke="#0006" stroke-width="2.600"/>
    <path d="${shape}" fill="${base}" stroke="#fffdf6" stroke-width="2.200" stroke-linejoin="round"/>` + (label ? picture(-10,.36) +
    `<text x="4" y="2.700" text-anchor="middle" font-family="Barlow Condensed" font-weight="800" font-size="7.600" textLength="${Math.min(20,name.length*3.4)}" lengthAdjust="spacingAndGlyphs" fill="${['#fff1d2','#fbbb35','#22222d'].includes(base) ? ink : light}">${escape(name.toUpperCase())}</text>` : picture(0,.56))
}

export const collectable = show => show.arcs.filter(arc=>!arc.ongoing)
export const earned = show => collectable(show).filter(arc=>completed(show,arc))

export function sticker(show, arc, name) {
  return `<svg class="sticker" viewBox="-17 -12.500 34 25" aria-hidden="true">${draw(show,arc,name)}</svg>`
}

// Every arc has its own place, so a new sticker never moves the old ones.
const width = 94, height = 46
export function sheet(show, nameOf) {
  const all = collectable(show), done = earned(show)
  if (!done.length) return ''
  const columns = Math.ceil(Math.sqrt(all.length*width/height))
  const rows = Math.ceil(all.length/columns)
  const cell = [width/columns,height/rows]
  const size = Math.min(11,Math.min(...cell)*.63)
  let step = Math.max(1,Math.round(all.length*.382))
  const shared = (a,b) => b ? shared(b,a%b) : a
  // Reach every place once, and never fill one column from top to bottom.
  const stacked = step => all.length>columns*2 && [0,1,columns-1].includes(step%columns)
  while (shared(step,all.length)>1 || stacked(step) && step<all.length) step++
  const random = seed => { const n = Math.sin(seed*127.1)*43758.5453; return n-Math.floor(n)-.5 }
  return `<svg class="kt-stickers" viewBox="0 0 ${width} ${height}" aria-hidden="true">${done.map(arc => {
    const place = all.indexOf(arc)*step%all.length
    const row = Math.floor(place/columns)
    const inRow = Math.min(columns,all.length-row*columns)
    const inside = (value, end) => Math.max(size*.9,Math.min(end-size*.9,value))
    const x = inside((place%columns+.5+(row%2 ? .16 : -.16))*width/inRow + random(arc.id)*cell[0]*.3,width)
    const y = inside((row+.5)*cell[1] + random(arc.id+.4)*cell[1]*.3,height)
    return `<g data-arc="${arc.id}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(random(arc.id+.7)*34).toFixed(0)}) scale(${(size/10).toFixed(3)})"><g>${draw(show,arc,nameOf(arc))}</g></g>`
  }).join('')}</svg>`
}
