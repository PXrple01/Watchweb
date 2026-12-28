// One sticker for every finished arc, stuck to the back of the tape. The special
// stickers of the member card and the eggs come from the same printing press.
// Nothing is stored. Stickers follow from the watched episodes, on every device.
import { completed } from './ratings.js'

let art = {glyphs:{},motifs:{}}
export const loadStickers = data => { art = data }
export const glyph = name => art.glyphs[name] ?? ''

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

const motifName = (show, arc) => art.motifs[show.source.slug]?.[arc?.first]
export const motifOf = (show, arc) => glyph(motifName(show,arc))
const draw = (show, arc, name) => print(show.arcs.indexOf(arc),motifName(show,arc),name)
function print(index, motif, name = '') {
  const [base,ink,light] = colors[index*4%colors.length]
  const glyph = art.glyphs[motif] ?? art.glyphs.star ?? ''
  // Short names become printed labels, the others a picture.
  const label = name && name.length<=9 && index%3===0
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

// A special sticker belongs to all series together. Until it is earned, only its
// shape waits in the album.
export const special = (index, motif) => `<svg class="sticker" viewBox="-12.500 -12.500 25 25" aria-hidden="true">${print(index,motif)}</svg>`
// An empty place. Its outline fills up on the way to the sticker.
export const vacant = (index, part = 0) => {
  const d = shapes[index*5%shapes.length]
  return `<svg class="sticker vacant" viewBox="-12.500 -12.500 25 25" aria-hidden="true"><path d="${d}"/>${part>0 ? `<path class="way" pathLength="100" stroke-dasharray="${Math.min(100,part*100)} 100" d="${d}"/>` : ''}</svg>`
}

// Loosely pasted into a field. Every sticker keeps its own place.
export function pasted(items, {x, y, width, height, columns, rows, size}) {
  const random = seed => { const n = Math.sin(seed*91.7)*43758.5453; return n-Math.floor(n)-.5 }
  return items.map(({index,motif}) => {
    const place = (index*7+3)%(columns*rows), column = place%columns, row = Math.floor(place/columns)
    const at = [x+(column+.5+random(index+1)*.34)*width/columns,y+(row+.5+random(index+9)*.34)*height/rows]
    return `<g transform="translate(${at.map(v=>v.toFixed(1)).join(' ')}) rotate(${(random(index+5)*44).toFixed(0)}) scale(${size})">${print(index,motif)}</g>`
  }).join('')
}

// Painted eggs for the finds. Hidden ones only show a question mark.
const shell = 'M0-11.600C4.900-11.600 9-3.300 9 2.300 9 7.700 5.200 11.200 0 11.200S-9 7.700-9 2.300C-9-3.300-4.900-11.600 0-11.600Z'
export function egg(index, motif) {
  const box = body => `<svg class="egg" viewBox="-12 -13 24 26" aria-hidden="true">${body}</svg>`
  if (!motif) return box(`<path class="shell" d="${shell}"/><text y="4.200" text-anchor="middle">?</text>`)
  const [base,ink,light] = colors[index*4%colors.length], [second] = colors[(index*4+3)%colors.length]
  const zigzag = (y,half) => `M${-half} ${y}`+Array.from({length:8},(_,i)=>`L${(-half+half*(i+1)/4).toFixed(2)} ${y+(i%2 ? 0 : 2.4)}`).join('')
  const band = index%3===0 ? `<path d="${zigzag(-7.6,5.6)}M-7 8.100h14" fill="none" stroke="${second}" stroke-width="1.900" stroke-linejoin="round"/>` :
    index%3===1 ? `<path d="M-5.400-7.400h10.800M-7.400 7.200h14.800" stroke="${second}" stroke-width="2.200" stroke-dasharray="0 3.600" stroke-linecap="round" fill="none"/>` :
    `<path d="M-6-6.900Q0-4.200 6-6.900M-7.700 6.700Q0 10 7.700 6.700" stroke="${second}" stroke-width="2" fill="none"/>`
  return box(`<path d="${shell}" transform="translate(.5 .8)" fill="#0005"/><path d="${shell}" fill="${base}"/>${band}
    <g transform="translate(0 .3) scale(.46) translate(-12 -12)" fill="${light}" stroke="${ink}" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round">${art.glyphs[motif] ?? ''}</g>
    <path d="${shell}" fill="none" stroke="#fffdf6" stroke-width="1.500"/>`)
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

// Draws the simple shapes of a sticker sheet on a canvas. An image made from the same
// markup could not use the fonts of the page.
function paint(context, node, inherited = {}) {
  const look = {...inherited}
  for (const {name,value} of node.attributes) look[name] = value
  const n = name => Number(node.getAttribute(name)), matrix = node.transform?.baseVal.consolidate()?.matrix
  context.save()
  if (matrix) context.transform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f)
  context.fillStyle = look.fill ?? '#000'
  context.strokeStyle = look.stroke ?? '#000'
  context.lineWidth = look['stroke-width'] ?? 1
  context.lineCap = look['stroke-linecap'] ?? 'butt'
  context.lineJoin = look['stroke-linejoin'] ?? 'miter'
  if (node.tagName==='text') {
    context.font = `${look['font-weight']} ${look['font-size']}px "${look['font-family']}"`
    context.textAlign = 'center'
    context.translate(n('x'),n('y'))
    context.scale(n('textLength')/context.measureText(node.textContent).width,1)
    context.fillText(node.textContent,0,0)
  } else {
    const path = new Path2D(node.getAttribute('d') ?? undefined)
    if (node.tagName==='circle') path.arc(n('cx'),n('cy'),n('r'),0,2*Math.PI)
    if (node.tagName==='line') { path.moveTo(n('x1'),n('y1')); path.lineTo(n('x2'),n('y2')) }
    if (node.tagName==='rect') path.roundRect ? path.roundRect(n('x'),n('y'),n('width'),n('height'),n('rx')) : path.rect(n('x'),n('y'),n('width'),n('height'))
    if (look.fill!=='none') context.fill(path)
    if (look.stroke && look.stroke!=='none') context.stroke(path)
  }
  delete look.transform
  for (const child of node.children) paint(context,child,look)
  context.restore()
}

// One picture per series. It stays until a sticker is added. Stickers may stick out
// of the sheet, so the picture has an edge (see .kt-stickers in style.css).
const photos = new Map(), edge = 6
export function photograph(id, markup) {
  const last = photos.get(id)
  if (last?.markup===markup) return last.url
  last?.url.then(URL.revokeObjectURL,()=>{})
  const url = (async () => {
    await document.fonts.load('800 8px "Barlow Condensed"').catch(()=>{})
    const box = document.createElement('div'), canvas = document.createElement('canvas'), scale = 7
    box.innerHTML = markup
    canvas.width = (width+2*edge)*scale
    canvas.height = (height+2*edge)*scale
    const context = canvas.getContext('2d')
    context.scale(scale,scale)
    context.translate(edge,edge)
    paint(context,box.firstChild)
    const blob = await new Promise(done => canvas.toBlob(done))
    canvas.width = 0
    return URL.createObjectURL(blob)
  })()
  photos.set(id,{markup,url})
  return url
}
