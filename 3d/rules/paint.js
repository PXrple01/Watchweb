// Turns a page that has been laid out into a list of simple things to draw. Everything that can move, fade or scroll
// by itself is a group of its own, so Godot only has to draw again what is different.
import { rank, tiers } from '../../phase-shift/game.js'
import { kinds as foes } from '../../phase-shift/foes.js'
import { heroes } from '../../phase-shift/heroes.js'
import { places } from '../../phase-shift/places.js'
import { emblem, tint } from '../../phase-shift/ranks.js'
import { Move, Text, turn, world } from './page.js'
import { heavy, rolled, textWidth } from './place.js'
import { colour, extraRules, kinds, length, real, start, within } from './style.js'

const near = n => Math.round(n*100)/100, clear = c => c.endsWith('00') && c.length===9
export const shapes = {box:0,blend:1,ring:2,haze:3,text:4,image:5,drawing:6,area:7,clip:8,spot:9,line:10,clay:11,portrait:12,rope:13}

// --- Drawings ------------------------------------------------------------------------------------------------

// The ways on the map: a drawing out of nothing but lines. Each one can fade in by itself.
function ways(box, x, y, put, solo) {
  const {o,s} = box
  start(o)
  within(o,() => {
    for (const l of o.children) {
      const all = {...Object.fromEntries(l.attrs)}
      for (const [k,v] of extraRules(l)) all[k] = v
      const n = k => near(+all[k]), c = colour((all.stroke ?? 'none').replace(/^var\((.+)\)$/,(_, k) => s.vars[k] ?? 'none'),s.color)
      if (!clear(c)) (l.moved3 ? solo(l,x,y) : put)([globalThis.plain3 ? shapes.line : shapes.rope,near((l.moved3 ? 0 : x)+n('x1')),near((l.moved3 ? 0 : y)+n('y1')),near((l.moved3 ? 0 : x)+n('x2')),near((l.moved3 ? 0 : y)+n('y2')),n('stroke-width'),c.slice(0,7)])
    }
  })
}
export const art = {all:new Map(),fresh:[]} // every drawing once: its text and its number
const attrOf = {fill:'fill',stroke:'stroke','stroke-width':'stroke-width',opacity:'opacity','paint-order':'paint-order','stroke-linejoin':'stroke-linejoin','stroke-linecap':'stroke-linecap'}
const safe = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')
const plainColour = c => c==='none' ? c : c.slice(0,7)
function write(o, s, words) {
  const own = s.color
  if (o instanceof Text) return ''
  if (o.tag==='text') { words.push(o); return '' }
  const all = new Map(o.attrs)
  for (const [k,v] of extraRules(o)) if (attrOf[k]) all.set(attrOf[k],v)
  for (const [k,v] of Object.entries(o.styles)) if (attrOf[k]) all.set(attrOf[k],v)
  let out = '<'+o.tag
  for (let [k,v] of all) if (k!=='class' && k!=='style' && !k.startsWith('data-') && !k.startsWith('aria-')) {
    if (v.startsWith('var(')) v = s.vars[v.slice(4,-1).trim()] ?? v
    let n = v==='currentColor' ? plainColour(own) : /^(color-mix|rgb)/.test(v) ? colour(v,own).slice(0,7) : v
    if (/^#[\da-f]{8}$/i.test(n) && (k==='fill' || k==='stroke' || k==='stop-color')) { out += ` ${k==='stop-color' ? 'stop' : k}-opacity="${near(parseInt(n.slice(7),16)/255)}"`; n = n.slice(0,7) }
    if (/^#[\da-f]{4}$/i.test(n)) { out += ` ${k}-opacity="${near(parseInt(n[4],16)/15)}"`; n = n.slice(0,4) }
    out += ` ${k}="${safe(n)}"`
  }
  return out+'>'+(o.childNodes.length ? within(o,() => o.childNodes.map(c => write(c,s,words)).join('')) : '')+`</${o.tag}>`
}
// How loud it is: a row of small rolls of clay
function bars({o,w,h}, x, y, put) {
  const [,,vw,vh] = o.get('viewBox').split(/[ ,]+/).map(Number), kx = w/vw, ky = h/vh
  for (const r of o.querySelectorAll('rect')) { const n = k => +r.get(k); put([shapes.clay,near(x+n('x')*kx),near(y+n('y')*ky),near(n('width')*kx),near(n('height')*ky),3,r.has('data-on') ? '#ffb83d' : '#4a3d87',0,0,2,1]) }
}
// Where a drawing goes: it may be larger than its box, because lines can stand over the edge
// bare: something of real clay stands there. Of the tape only the words are left, of the ring only the lightning
function drawing(box, x, y, put, bare) {
  const {o,s} = box, view = (o.get('viewBox') ?? `0 0 ${o.get('width') ?? 24} ${o.get('height') ?? 24}`).split(/[ ,]+/).map(Number), flat = o.get('preserveAspectRatio')==='none'
  const [,,vw,vh] = view, k = flat ? null : Math.min(box.w/vw,box.h/vh), kx = k ?? box.w/vw, ky = k ?? box.h/vh, x0 = x+(box.w-vw*kx)/2, y0 = y+(box.h-vh*ky)/2
  const over = s.overX==='visible' && !flat ? Math.max(vw,vh)*.22 : 0, words = []
  const key = o.stamp3+'|'+box.way+'|'+s.color+s.fill+s.stroke+s.strokeWidth+(s.play ? 1 : 0)
  if (o.drawn3!==key) {
    o.drawn3 = key
    start(o)
    const inner = within(o,() => (bare==='ring' ? o.childNodes.slice(1) : o.childNodes).map(c => write(c,s,words)).join('')), n = v => v==='none' ? v : plainColour(v)
    const text = `<svg xmlns="http://www.w3.org/2000/svg" width="${near(vw+2*over)}" height="${near(vh+2*over)}" viewBox="${near(view[0]-over)} ${near(view[1]-over)} ${near(vw+2*over)} ${near(vh+2*over)}"><g fill="${n(s.fill)}" stroke="${n(s.stroke)}" stroke-width="${s.strokeWidth}" stroke-linejoin="${s.strokeJoin}" stroke-linecap="${s.strokeCap}"${s.paintOrder==='normal' ? '' : ` paint-order="${s.paintOrder}"`}>${inner}</g></svg>`
    let id = art.all.get(text)
    if (!id) { art.all.set(text,id = art.all.size+1); art.fresh.push([id,text,near(vw+2*over),near(vh+2*over)]) }
    o.art3 = id; o.words3 = words
  }
  if (bare!=='tape') put([shapes.drawing,near(x0-over*kx),near(y0-over*ky),near((vw+2*over)*kx),near((vh+2*over)*ky),o.art3])
  for (const w of o.words3) {
    const size = parseFloat(w.get('font-size') ?? 16)*ky, weight = +(w.get('font-weight') ?? 700), c = w.get('fill')==='currentColor' ? s.color : colour(w.get('fill') ?? '#fff'), text = w.textContent, style = {size,weight,spacing:0}
    const wide = textWidth(text,style), at = w.get('text-anchor')
    put([shapes.text,near(x0+(parseFloat(w.get('x'))-view[0])*kx-(at==='middle' ? wide/2 : at==='end' ? wide : 0)),near(y0+(parseFloat(w.get('y'))-view[1])*ky),text,near(size),heavy(weight),0,c,0])
  }
}

// --- Things of real clay -------------------------------------------------------------------------------------

// Which body a drawing of the browser version shows, or nothing. Figures and enemies have their name in it,
// the signs of the ranks have a colour that no other one has.
const lastFill = text => [...text.matchAll(/fill="(#[^"]+)"/g)].at(-1)?.[1], ranked = new Map(tiers.map(([,name]) => [lastFill(emblem(name)),name]))
const named = new Map([...heroes.map(h => 'hero:'+h.id),...Object.keys(foes)].map(id => [id.replace(':','-'),id]))
const bosses = new Map(Object.entries(foes).flatMap(([id,k]) => [[k.de,id],[k.en,id]]))
function bodyOf(o) {
  if (o.body3!==undefined && o.bodyStamp3===o.stamp3) return o.body3
  o.bodyStamp3 = o.stamp3
  const pot = o.parentElement?.classes().includes('phase-pot') && o.parentElement
  if (pot) return o.body3 = 'pot:'+(pot.has('data-one') ? 1 : 0)+(pot.has('data-two') ? 1 : 0)
  if (o.classes().includes('phase-moon')) return o.body3 = 'moon:'+(o.querySelectorAll('path').length ? 'half' : o.querySelectorAll('circle')[1].get('fill')==='#ffe7ae' ? 'full' : 'new')
  const room = o.parentElement?.classes()
  if (room?.includes('boss') && !room.includes('strange')) return o.body3 = bosses.get(/: (.+), \S+ \d+/.exec(o.parentElement.get('aria-label') ?? '')?.[1]) ?? null
  const name = o.querySelector('linearGradient')?.get('id')?.replace(/-[ab]$/,'').replace(/^scar-/,'')
  if (name) return o.body3 = o.closest('.phase-strip') ? 'eyes:'+named.get(name).slice(5) : named.get(name) ?? null
  if (o.get('viewBox')==='0 0 100 100' && !o.closest('.phase-ring')) return o.body3 = 'rank:'+(ranked.get([...o.querySelectorAll('path')].at(-1)?.get('fill')) ?? '')
  return o.body3 = null
}
// What grows beside the ways of the map: small bodies of the land you are in, away from everything you can press.
// Each place has its own colour of the ground and its own things: [name, how large]
const lands = {
  dusk:['#2a2157',['blossom1',92],['blossom2',84],['bush1',50],['blossom4',88],['stone1',44],['lantern',60],['bush2',48]],
  frost:['#1f3560',['fir1',92],['fir2',84],['ice1',58],['fir3',88],['cliff1',62],['heap1',46],['hut',74]],
  moss:['#1c3f4a',['mushroom1',80],['fern1',56],['mushroom2',72],['pillar1',74],['mossrock1',50],['mushroom3',66],['root1',58]],
  ember:['#45233f',['columns1',74],['burnt1',84],['lavarock1',54],['columns2',68],['brazier',56],['burnt2',78],['vent',56]],
  reef:['#30205f',['crystal1',72],['coral',64],['starstone',58],['crystal2',68],['arch',82],['crystal3',62],['beacon',62]]}
const placeAt = o => places.find(p => p.map===o.styles['--ground'])?.id ?? 'dusk'
function scenery(plan) {
  if (plan.land3 && plan.landStamp3===plan.stamp3) return plan.land3
  const spots = plan.children.filter(b => b.tag==='button').map(b => [parseFloat(b.styles.left),parseFloat(b.styles.top)]), out = [], [,...kinds] = lands[placeAt(plan.closest('.phase-chart'))]
  const ways = plan.querySelectorAll('line').map(l => ['x1','y1','x2','y2'].map(k => +l.get(k)))
  const free = (x, y) => { let far = 1e9; for (const [a,b] of spots) far = Math.min(far,Math.hypot(x-a,y-b)-26); for (const [a,b,c,d] of ways) { const u = c-a, v = d-b, t = Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v || 1))); far = Math.min(far,Math.hypot(x-a-u*t,y-b-v*t)) } return far }
  let seed = 11
  const chance = () => (seed = seed*16807%2147483647)/2147483647
  if (spots.length) {
    const [l,r,o,u] = [Math.min(...spots.map(p => p[0]))-420,Math.max(...spots.map(p => p[0]))+420,Math.min(...spots.map(p => p[1]))-300,Math.max(...spots.map(p => p[1]))+300]
    for (let y = o; y<u; y += 96) for (let x = l; x<r; x += 118) {
      const px = x+chance()*80, py = y+chance()*60, [name,size] = kinds[Math.floor(chance()*chance()*kinds.length)], large = size*(.85+chance()*.3)
      if (chance()<.62 || free(px,py)<large*.62+8 || out.some(([,a,b]) => Math.hypot(a-px,b-py)<88)) continue
      out.push([name,px,py,large])
    }
  }
  plan.landStamp3 = plan.stamp3
  return plan.land3 = out.sort((a, b) => a[2]-b[2])
}
// What takes the place of a whole part of a page: the name of the game, the sign of your rank and the tape of the pause
function prop(o) {
  const c = o.classes()
  if (o.tag==='h1' && o.querySelector('em')) return ['title',[0]]
  if (c.includes('phase-crest')) {
    const name = o.parentElement.querySelector('h2').textContent, at = tiers.findIndex(([,n]) => n===name), arcs = o.querySelectorAll('circle').map(q => parseFloat(q.get('stroke-dasharray')))
    return ['medal',[name,at===tiers.length-1 ? 1 : arcs[2] ? near(arcs[2]/arcs[0]) : 0,tiers[at+1]?.[1] ?? '',tint(name)]]
  }
  if (o.tag==='svg' && o.parentElement?.classes().includes('phase-ring')) return ['ring',[o.box3.s.raw.slice(0,7)]]
  if (c.includes('phase-tape')) return ['tape',[near(1-(parseFloat(o.querySelector('circle').get('r'))**2-225)/864)]]
  return null
}

// --- Boxes -------------------------------------------------------------------------------------------------------

function corners(s, w, h) {
  if (!s.radius) return 0
  const r = s.radius.map(v => real(v,Math.min(w,h))), k = Math.min(1,w/Math.max(.01,r[0]+r[1]),w/Math.max(.01,r[2]+r[3]),h/Math.max(.01,r[0]+r[3]),h/Math.max(.01,r[1]+r[2]))
  const list = r.map(v => near(v*k))
  return list.every(v => v===list[0]) ? list[0] : list
}
const wider = (r, n) => typeof r==='number' ? r ? near(Math.max(0,r+n)) : 0 : r.map(v => v ? near(Math.max(0,v+n)) : 0)
// A gradient with everything worked out: [round, x0, y0, x1, y1, stops], places are shares of the box
function blend(g, w, h) {
  let line
  if (g.round) {
    const head = (g.head ?? '').trim(), [size,at = 'center'] = head.includes('at ') ? head.split('at ').map(t => t.trim()) : [head,'center']
    const spot = at==='center' ? ['50%','50%'] : at.split(' '), place = (t, all) => t==='center' ? all/2 : t==='top' || t==='left' ? 0 : t==='bottom' || t==='right' ? all : length(t).f(g.em,all)
    const cx = place(spot[0],w), cy = place(spot[1] ?? '50%',h), own = size.replace('ellipse','').replace('circle','').trim()
    let rx, ry
    if (own==='closest-side') { rx = Math.min(cx,w-cx); ry = Math.min(cy,h-cy) }
    else if (own) { const [a,b = a] = own.split(' '); rx = length(a).f(g.em,w); ry = length(b).f(g.em,h) }
    else { rx = Math.max(cx,w-cx)*Math.SQRT2; ry = Math.max(cy,h-cy)*Math.SQRT2 }
    if (size.includes('circle')) rx = ry = Math.min(rx,ry)
    line = [cx/w,cy/h,rx/w,ry/h]
  } else {
    let a = Math.PI
    const to = /^to (\w+) ?(\w+)?/.exec(g.head ?? '')
    if (to) a = to[2] ? Math.atan2(to.includes('right') ? h : -h,to.includes('bottom') ? -w : w) : {top:0,right:Math.PI/2,bottom:Math.PI,left:Math.PI*1.5}[to[1]]
    else if (g.head) a = parseFloat(g.head)*Math.PI/180
    const sin = Math.sin(a), cos = Math.cos(a), long = Math.abs(w*sin)+Math.abs(h*cos), dx = sin*long/2, dy = -cos*long/2
    line = [.5-dx/w,.5-dy/h,.5+dx/w,.5+dy/h]
  }
  const long = g.round ? Math.max(line[2]*w,line[3]*h) : Math.hypot((line[2]-line[0])*w,(line[3]-line[1])*h), stops = []
  // Colours that fade away keep their tone, otherwise they would get dark on the way
  g.stops.forEach(([c,at], i) => {
    const p = near(typeof at==='object' ? at.px/long : at)
    if (!clear(c)) { stops.push([p,c]); return }
    const before = g.stops[i-1]?.[0], after = g.stops[i+1]?.[0]
    if (before && !clear(before)) stops.push([p,before.slice(0,7)+'00'])
    if (after && !clear(after)) stops.push([p,after.slice(0,7)+'00'])
    if (!(before && !clear(before)) && !(after && !clear(after))) stops.push([p,c])
  })
  return [g.round ? 1 : 0,...line.map(n => Math.round(n*1e4)/1e4),stops]
}
const ink = '#05050cff', deep = c => parseInt(c.slice(1,3),16)*.3+parseInt(c.slice(3,5),16)*.55+parseInt(c.slice(5,7),16)*.15<38
// Everything with a thick black line around it is a piece of clay in the 3D version. Answers if it was one.
// [11, x, y, w, h, corners, colour, line, how thick, kind (0 on top, 1 pressed in, 2 a roll), which one]
function knead(box, x, y, w, h, put) {
  const {s,o} = box, list = s.shadow ?? [], rings = list.filter(([dx,dy,blur,,,inside]) => !inside && !dx && !dy && !blur).sort((a, b) => a[3]-b[3]), line = rings.at(-1)
  if (s.clay==='flat') return false
  if (s.clay==='table' && s.back) { put([shapes.clay,Math.round(x),Math.round(y),Math.round(w),Math.round(h),0,o?.styles['--ground'] ? lands[placeAt(o)][0] : s.back.slice(0,7),0,0,3,0]); return true }
  const own = s.back?.endsWith('ff') ? s.back : null, seed = (o?.id3 ?? 5)*7%31
  const lay = (x, y, w, h, r, c, line, thick, kind) => put([shapes.clay,Math.round(x),Math.round(y),Math.round(x+w)-Math.round(x),Math.round(y+h)-Math.round(y),near(Math.min(127,Array.isArray(r) ? Math.max(...r) : r)),c.slice(0,7),line,thick,kind,seed])
  if (s.clay==='roll' && own) { lay(x,y,w,h,corners(s,w,h),own,0,0,2); return true }
  if (line?.[4]!==ink || line[3]<2) return false
  const r = corners(s,w,h), bands = rings.slice(0,-1).filter(([,,,wide,c]) => c!==ink && wide>.5), frame = bands.at(-1), inner = frame?.[3] ?? 0, wide = Math.min(7.5,line[3]-inner)
  const thick = Math.min(15,Math.max(0,...list.filter(([dx,dy,blur,,c,inside]) => !inside && !blur && !dx && dy>0 && c===ink).map(([,dy]) => dy))), chosen = list.find(([dx,dy,blur,wide,,inside]) => inside && !blur && !dx && !dy && wide)
  if (!own && !frame) return false
  const kind = s.clay==='dent' || own && !frame && deep(own) ? 1 : 0
  if (frame) lay(x-inner,y-inner,w+2*inner,h+2*inner,wider(r,inner),frame[4],wide,thick,0)
  if (own && chosen) { lay(x,y,w,h,r,chosen[4],frame ? 0 : wide,thick,0); const n = chosen[3]+.5; lay(x+n,y+n,w-2*n,h-2*n,wider(r,-n),own,0,0,1) }
  else if (own) lay(x,y,w,h,r,own,frame ? 0 : wide,frame ? 0 : thick,kind)
  return true
}
function decorate(box, x, y, w, h, put) {
  const {s} = box, r = corners(s,w,h), solid = !!(s.back || s.backImage)
  if (!globalThis.plain3 && knead(box,x,y,w,h,put)) {
    if (s.outline?.[0]) { const [wide,off,c] = s.outline, n = wide+off; put([shapes.ring,near(x-n),near(y-n),near(w+2*n),near(h+2*n),wider(r,n),near(wide),c]) }
    return
  }
  for (const [dx,dy,blur,wide,c,inside] of [...s.shadow ?? []].reverse()) {
    if (inside || clear(c)) continue
    if (blur) put([shapes.haze,near(x+dx-wide),near(y+dy-wide),near(w+2*wide),near(h+2*wide),wider(r,wide),near(blur),c,0])
    else if (solid || dx || dy) put([shapes.box,near(x+dx-wide),near(y+dy-wide),near(w+2*wide),near(h+2*wide),wider(r,wide),c])
    else put([shapes.ring,near(x-wide),near(y-wide),near(w+2*wide),near(h+2*wide),wider(r,wide),near(wide),c])
  }
  if (s.back) put([shapes.box,near(x),near(y),near(w),near(h),r,s.back])
  for (const g of [...s.backImage ?? []].reverse()) put([shapes.blend,near(x),near(y),near(w),near(h),r,blend(g,w,h)])
  for (const [dx,dy,blur,wide,c,inside] of s.shadow ?? []) if (inside && !clear(c)) put(blur ? [shapes.haze,near(x),near(y),near(w),near(h),r,near(blur),c,near(wide)] : [shapes.ring,near(x),near(y),near(w),near(h),r,near(wide),c])
  const b = s.border
  if (s.borderColor && b.some(Boolean)) {
    if (b.every(n => n===b[0])) { if (!clear(s.borderColor[0])) put([shapes.ring,near(x),near(y),near(w),near(h),r,near(b[0]),s.borderColor[0]]) }
    else [[x,y,w,b[0]],[x+w-b[1],y,b[1],h],[x,y+h-b[2],w,b[2]],[x,y,b[3],h]].forEach((q, i) => { if (b[i] && !clear(s.borderColor[i])) put([shapes.box,...q.map(near),0,s.borderColor[i]]) })
  }
  if (s.outline?.[0]) { const [wide,off,c] = s.outline, n = wide+off; put([shapes.ring,near(x-n),near(y-n),near(w+2*n),near(h+2*n),wider(r,n),near(wide),c]) }
}

// --- The whole page ---------------------------------------------------------------------------------------------------

const only = /^scale[XY]\(([-\d.e]+)\)$/
const stretch = o => { const t = o?.styles.transform; return t && !o.moved3 && !o.childNodes.length ? only.exec(t) : null }
const moves = s => s.ease && (s.ease.opacity || s.ease.transform || s.ease.all)
// The name of a picture in 3d/items, see build.mjs
const file = path => { const m = /(items|ults)\/([\w-]+)\.webp/.exec(path ?? ''); return m && (m[1]==='ults' ? 'ult-' : '')+m[2] }
const alone = ({o,s}) => !!(s.turn && !stretch(o) || o?.styles.transform && !stretch(o) || s.opacity!==1 || moves(s) || s.play || s.position==='sticky' || o?.moved3)
const scrolls = s => s.overY==='auto' || s.overY==='scroll'

// Answers with all groups: {id, x, y, w, h, o, t, ox, oy, parts} and more for the ones that scroll. parts holds rows of
// things to draw and the numbers of other groups, in the right order.
export function paint(root, first) {
  const groups = new Map()
  function group(id, x, y, w, h, more) { const g = {id,x:near(x),y:near(y),w:near(w),h:near(h),...more,parts:[],spots:[]}; groups.set(id,g); return g }
  function draw(box, at) {
    const {o,s} = box
    let {g} = at, x0 = at.x0, y0 = at.y0, {clips} = at, later = at.later
    const layer = alone(box)
    if (layer) {
      const id = o ? o.id3 : 'x'+box.owner.id3, t = o?.styles.transform ? turn(o.styles.transform) : s.turn ? turn(s.turn) : [0,0,0,0,1,1,0]
      const [ox,oy] = s.origin ? [real(s.origin[0]==='center' ? box.w/2 : s.origin[0],box.w),real(s.origin[1]==='center' ? box.h/2 : s.origin[1] ?? box.h/2,box.h)] : [box.w/2,box.h/2]
      const inner = group(id,box.ax-x0,box.ay-y0,box.w,box.h,{o:s.opacity,t,ox:near(ox),oy:near(oy),box})
      g.parts.push(id); g.spots.push({group:inner})
      const dx = box.ax-x0, dy = box.ay-y0
      clips = clips.map(c => typeof c[4]==='number' || Array.isArray(c[4]) ? [c[0]-dx,c[1]-dy,...c.slice(2)] : c.map(([x,y]) => [x-dx,y-dy]))
      if (s.turn || o?.styles.transform) clips = []
      g = inner; x0 = box.ax; y0 = box.ay
    }
    const own = layer || s.z!==null || s.isolate || s.position!=='static'
    if (own) later = []
    const x = box.ax-x0, y = box.ay-y0
    let now = '[]', set = JSON.stringify(clips)
    const run = () => { let r = g.parts.at(-1); if (!Array.isArray(r) || r.at(-1)?.[0]===shapes.spot && r.at(-1)[5]!=='figure') { // what comes after something of clay lies on top of it
      g.parts.push(r = []); r.clip = '[]' } return r }
    const put = c => { const r = run(), want = JSON.stringify(clips); if (r.clip!==want && c[0]!==shapes.text) { r.clip = want; r.push([shapes.clip,clips]) } r.push(c) }
    if (s.clip) clips = [...clips,Array.isArray(s.clip) ? s.clip.map(([px,py]) => [near(x+px*box.w),near(y+py*box.h)]) : [near(x+s.clip.inset.at(3 % s.clip.inset.length)*box.w),near(y+s.clip.inset[0]*box.h),near(box.w*(1-s.clip.inset.at(3 % s.clip.inset.length)-s.clip.inset.at(1 % s.clip.inset.length))),near(box.h*(1-s.clip.inset[0]-s.clip.inset.at(2 % s.clip.inset.length))),0]]
    if (s.seen) {
      const m = stretch(o)
      let {w,h} = box, sx = x, sy = y
      if (m) { const k = +m[1], [ox,oy] = s.origin ? s.origin.map((v, i) => real(v,i ? h : w)) : [w/2,h/2]; if (o.styles.transform.startsWith('scaleX')) { sx += ox*(1-k); w *= k } else { sy += oy*(1-k); h *= k } }
      if (w>.01 && h>.01) decorate(box,sx,sy,w,h,put)
      if (o && s.pointer) g.spots.push({o,x,y,w:box.w,h:box.h,clips})
      const large = o?.tag==='svg' && !o.has('class') && o.closest('.phase-stand') && !o.closest('.phase-ring') // the large figure of the menus is a real body
      if (!globalThis.plain3 && o?.classes().includes('phase-plan')) for (const [name,px,py,size] of scenery(o)) {
        put([shapes.blend,near(px-size*.4),near(py-size*.13),near(size*.8),near(size*.24),0,[1,.5,.5,.5,.5,[[0,'#0d082a90'],[.45,'#0d082a58'],[1,'#0d082a00']]]])
        put([shapes.portrait,near(px-size/2),near(py-size*.88),near(size),near(size),'world:'+name,0,'#ffffff'])
      }
      const real3 = o && !globalThis.plain3 ? prop(o) : null, body = o?.tag==='svg' && !large && !globalThis.plain3 ? bodyOf(o) : null
      if (large && !globalThis.plain3 && o.closest('[data-stage=start]')) ; // it flies outside of the page, see locker.js
      else if (large) put([shapes.spot,near(x),near(y),near(box.w),near(box.h),'figure',o.closest('[data-figure]')?.get('data-figure') ?? '',o.closest('[data-dim]') ? 1 : 0,s.raw.slice(0,7)])
      else if (real3) { put([shapes.spot,near(x),near(y),near(box.w),near(box.h),real3[0],0,real3[1]]); if (real3[0]==='tape' || real3[0]==='ring') drawing(box,x,y,put,real3[0]); else return }
      else if (body?.startsWith('pot')) { const k = box.w*.777; put([shapes.portrait,near(x+(box.w-k)/2),near(y+box.h*.62-k/2),near(k),near(k),body,0,'#ffffff']) }
      else if (body?.startsWith('eyes')) put([shapes.portrait,near(x),near(y),near(box.w),near(box.h),body,0,'#ffffff'])
      else if (body) { const k = Math.min(box.w,box.h)*(body.startsWith('moon') ? 1.12 : body.startsWith('rank') ? 1.1 : 1.16); put([shapes.portrait,near(x+(box.w-k)/2),near(y+(box.h-k)/2),near(k),near(k),body,o.closest('[data-locked]') ? 1 : 0,o.parentElement.get('data-state')==='off' ? '#b7aed6' : '#ffffff']) }
      else if (o?.tag==='svg' && !o.has('viewBox')) ways(box,x,y,put,(l, x, y) => { const solo = group(l.id3,x,y,0,0,{o:1,t:[0,0,0,0,1,1,0],ox:0,oy:0}); g.parts.push(l.id3); return c => solo.parts.push([c]) })
      else if (o?.tag==='svg' && !globalThis.plain3 && o.parentElement.classes().includes('volume-bars')) bars(box,x,y,put)
      else if (o?.tag==='svg') drawing(box,x,y,put)
      else if (o?.tag==='img') { const name = file(o.get('src')); if (name) put([shapes.image,near(x),near(y),near(box.w),near(box.h),name,corners(s,box.w,box.h)]) }
      else if (o?.styles.backgroundImage) { const name = file(o.styles.backgroundImage); if (name) put([shapes.image,near(x),near(y),near(box.w),near(box.h),name,corners(s,box.w,box.h)]) }
      else if (o?.tag==='canvas') put([shapes.spot,near(x),near(y),near(box.w),near(box.h),'canvas',o.id3])
      else if (o?.tag==='input') input(o,s,x,y,box,put)
    }
    if (box.solid) return
    // What is inside
    let inner = {g,x0,y0,clips,later}
    if (scrolls(s) || s.overX==='hidden' && (!s.radius || real(s.radius[0],100)===0) && (s.overY==='hidden' || s.overY==='clip')) {
      const b = s.border, high = Math.max(box.h,box.low+padBottom(box)), w = box.w-b[1]-b[3], h = box.h-b[0]-b[2]
      const win = group('s'+(o?.id3 ?? box.owner.id3),x+b[3],y+b[0],w,h,{clip:true,roll:scrolls(s) ? rolled(box) : 0,long:near(high),o:1,box})
      if (o) { o.long3 = Math.max(0,high-b[0]-b[2]-h); if (o.scrolled>o.long3) { o.scrolled = o.long3; win.roll = o.long3 } }
      g.parts.push(win.id); g.spots.push({group:win})
      inner = {g:win,x0:box.ax+b[3],y0:box.ay+b[0],clips:[],later}
    } else if ((s.overX==='hidden' || s.overX==='clip') && s.overX!=='visible') inner = {...inner,clips:[...clips,[near(x),near(y),near(box.w),near(box.h),corners(s,box.w,box.h)]]}
    const top = inner.g!==g ? {...inner,later:[]} : inner
    lines(box,top,put)
    const list = box.cells ? [...box.cells,...box.kids.filter(k => k.out)] : box.kids
    if (own || top!==inner) for (const k of list) under(k,top)
    for (const k of list) each(k,top)
    const last = top.later
    if (own || top!==inner) { last.sort((a, b) => (a[0].s.z ?? 0)-(b[0].s.z ?? 0)); for (const [k,to] of last) draw(k,to) }
  }
  // Things that lie behind everything else in their page
  function under(k, at) { if (k.text!==undefined || !k.s) return; if (k.s.z<0 && k.s.z!==null) draw(k,at) }
  function each(k, at) {
    if (k.text!==undefined) return
    if (k.s.z!==null && k.s.z<0) return
    if (k.s.display==='inline' && !k.solid && !k.out && !k.item) { for (const c of k.kids) each(c,at); return }
    if (k.s.position!=='static' || k.s.z!==null) at.later.push([k,at]); else draw(k,at)
  }
  function lines(box, at, _) {
    if (!box.lines?.length) return
    const {g,x0,y0} = at, put = c => { let r = g.parts.at(-1); if (!Array.isArray(r)) { g.parts.push(r = []); r.clip = '[]' } r.push(c) }
    let word = null
    const close = () => { if (word) put(word); word = null }
    for (const l of box.lines) {
      const sharp = world.sharp ?? 1, x = box.ax+l.x-x0, y = Math.round((box.ay+l.y)*sharp)/sharp-y0 // letters stand on whole points, that is sharper
      if (l.text===undefined || !l.s.seen) { close(); continue }
      const {s} = l
      if (s.spacing) { close(); put(spread(l.text,s,x,y)); if (s.strike) put([shapes.box,near(x),near(y-s.size*.32),near(l.w),near(Math.max(1,s.size*.075)),0,s.color]); continue }
      const joined = word && word[2]===near(y) && word.s===s && Math.abs(x-word.end-textWidth(' ',s))<.6
      if (joined) { word[3] += ' '+l.text; word.end = x+l.w } else if (word && word.s===s && word[2]===near(y) && Math.abs(x-word.end)<.05) { word[3] += l.text; word.end = x+l.w }
      else { close(); word = [shapes.text,near(x),near(y),l.text,near(s.size),heavy(s.weight),s.italic ? 1 : 0,s.color,s.bold ? 1 : 0]; word.s = s; word.end = x+l.w }
      if (s.strike) put([shapes.box,near(x),near(y-s.size*.32),near(l.w),near(Math.max(1,s.size*.075)),0,s.color])
    }
    close()
  }
  const spread = (text, s, x, y) => { const at = [], list = [...text]; let part = ''; for (const c of list) { at.push(near(textWidth(part,s))); part += c } return [shapes.text,near(x),near(y),text,near(s.size),heavy(s.weight),s.italic ? 1 : 0,s.color,s.bold ? 1 : 0,at] }
  const main = group(first,root.ax,root.ay,root.w,root.h,{o:1})
  draw(root,{g:main,x0:root.ax,y0:root.ay,clips:[],later:[]})
  return groups
}
const padBottom = box => real(box.s.padding[2],box.w)
function input(o, s, x, y, box, put) {
  const type = o.get('type')
  if (type==='checkbox') {
    const on = o.checked
    if (!globalThis.plain3) {
      put([shapes.clay,Math.round(x-1),Math.round(y-1),20,20,7,on ? '#78e9cd' : '#1d173e',2.5,0,on ? 0 : 1,3])
      if (on) put([shapes.area,[[4,9.2],[6,7.2],[8,9.3],[12.3,4.8],[14.2,6.7],[8,13.2]].map(([a,b]) => [near(x+a),near(y+b)]),'#0d2422ff'])
      return
    }
    put([shapes.box,near(x),near(y),18,18,4,on ? '#c9affeff' : '#8f86bdff'])
    if (!on) put([shapes.box,near(x+1.5),near(y+1.5),15,15,3,'#17152fff'])
    else put([shapes.area,[[4,9.2],[6,7.2],[8,9.3],[12.3,4.8],[14.2,6.7],[8,13.2]].map(([a,b]) => [near(x+a),near(y+b)]),'#17152fff'])
  } else if (type==='search') put([shapes.spot,near(x),near(y),near(box.w),near(box.h),'search',o.id3,o.get('value') ?? '',o.get('placeholder') ?? '',near(s.size),heavy(s.weight),near(real(s.padding[3],box.w)),s.color])
}

// --- Changes that happen softly -----------------------------------------------------------------------------------------------

// Starts what the style sheet moves by itself: endless movements, and soft ways from the old to the new look
export function soften(groups, old) {
  for (const g of groups.values()) {
    const {box} = g, o = box?.o, s = box?.s
    if (!o || typeof g.id==='string') continue
    if (s.play && o.play3!==s.play[0]+s.play[1]) { o.play3 = s.play[0]+s.play[1]; new Move(o,(kinds[s.play[0]] ?? []).map(f => ({...f})),{duration:s.play[1]*1000,delay:s.play[2]*1000,iterations:Infinity,alternate:s.play[0]==='phase-breathe',easing:s.play[0]==='phase-breathe' ? 'ease-in-out' : 'linear',fill:'backwards'}) }
    const was = old?.get(g.id)
    if (!was || !s.ease) continue
    for (const k of ['opacity','transform']) {
      const e = s.ease[k] ?? s.ease.all, a = k==='opacity' ? was.o : was.t, b = k==='opacity' ? g.o : g.t
      if (!e || !e[0] || String(a)===String(b)) continue
      new Move(o,[k==='opacity' ? {opacity:a} : {turn:a},k==='opacity' ? {opacity:b} : {turn:b}],{duration:e[0]*1000,delay:e[1]*1000,easing:e[2] ?? 'ease',fill:'backwards',soft:k})
    }
  }
}
