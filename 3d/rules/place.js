// Finds the place and the size of everything on a page, the way a browser does it: text, boxes in a row (flex),
// boxes in columns (grid) and boxes that lie on top. All sizes go from edge to edge, with padding and border.
import { Text, world } from './page.js'
import { pseudoOf, real, size, start, styleOf, wayNow, within } from './style.js'
import { letters } from './texts.js'

const sum = list => list.reduce((a, b) => a+b,0)
const none = [0,0,0,0]

// --- Letters ---------------------------------------------------------------------------------------------------

const wide = {400:new Map(),500:new Map(),600:new Map(),700:new Map()}
export const heavy = w => w>=700 ? 700 : w>=600 ? 600 : w>=500 ? 500 : 400
export function textWidth(text, s) {
  const w = heavy(s.weight), known = wide[w]
  let n = known.get(text)
  if (n===undefined) {
    const {one,pairs} = letters[w]
    n = 0
    let last = ''
    for (const c of text) { n += (one[c] ?? 600)+(last && pairs[last+c] || 0); last = c }
    if (known.size>6000) known.clear()
    known.set(text,n)
  }
  return n*s.size/1000+(s.spacing ? s.spacing*[...text].length : 0)
}
// How far a line with these letters goes up and down from where the letters stand
function reach(s) {
  const up = Math.round(letters.up/1000*s.size), low = Math.round(letters.down/1000*s.size), high = s.line*s.size, a = up+Math.floor((high-up-low)/2)
  return [a,high-a]
}

// --- The boxes ----------------------------------------------------------------------------------------------------

const solid = new Set(['svg','img','canvas','input'])
const isText = o => o instanceof Text
class Box {
  constructor(o, s, kids) { this.o = o; this.s = s; this.kids = kids; this.x = this.y = this.w = this.h = 0; this.key = ''; this.solid = solid.has(o?.tag) }
  get out() { return this.s.position==='absolute' || this.s.position==='fixed' }
  get inline() { return this.s.display==='inline' || this.s.display==='inline-block' }
}
export function build(o, parent) {
  if (o.at3!==world.looked || o.over3!==parent) { o.style3 = styleOf(o,parent); o.at3 = world.looked; o.over3 = parent }
  const s = o.style3
  if (s.display==='none' || o.attrs.has('hidden')) return null
  // Nothing in it and nothing around it is different: then it keeps its box, with everything that has been worked out
  const old = o.box3, now = wayNow()
  if (old && old.s===s && old.way===now && old.stamp===o.stamp3 && old.size===size) { old.item = false; return old }
  const box = o.box3 = new Box(o,s,[])
  if (old) for (const k of [...old.kids,...old.cells ?? []]) if (k.text===undefined) k.up2 = k.up = null // nothing may hold on to the old box, or it stays in memory
  box.way = now; box.stamp = o.stamp3; box.size = size
  if (!box.solid) box.kids = within(o,() => kidsOf(o,s))
  return box
}
function kidsOf(o, s) {
  const out = []
  const extra = which => // before and after stand inside, but their rules look at the element itself
  { if (o.at4!==world.looked || o.over4!==s) { o.at4 = world.looked; o.over4 = s; o.before3 = pseudoOf(o,'before',s); o.after3 = pseudoOf(o,'after',s) }
    const p = which==='before' ? o.before3 : o.after3; if (p) { const b = new Box(null,p,p.content ? [{text:p.content,s:p}] : []); b.owner = o; out.push(b) } }
  extra('before')
  for (const c of o.childNodes) {
    if (isText(c)) { if (c.text) out.push({text:c.text,s}); continue }
    const b = build(c,s)
    if (!b) continue
    if (b.s.display==='contents') out.push(...b.kids); else out.push(b)
  }
  extra('after')
  return out
}
const share = list => list.some(p => typeof p==='function')
const padsOf = s => s.pads ??= share(s.padding) ? null : s.padding.map((p, i) => p+s.border[i]), padsBy = (s, base) => padsOf(s) ?? s.padding.map((p, i) => real(p,base ?? 0)+s.border[i])
const margins = (s, base) => (s.edges ??= share(s.margin) ? null : s.margin.map(m => m==='auto' ? 0 : m)) ?? s.margin.map(m => m==='auto' ? 0 : real(m,base ?? 0))
const rolls = v => v!=='visible' && v!=='clip' // can be scrolled, so it may be smaller than what is in it
const known = (v, base) => typeof v==='number' ? v : typeof v==='function' && base!==null && base!==undefined ? v(base) : null
const clampW = (s, w, base) => { const most = known(s.maxWidth,base), least = known(s.minWidth,base); if (most!==null) w = Math.min(w,most); if (least!==null) w = Math.max(w,least); return Math.max(0,w) }
const clampH = (s, h, base) => { const most = known(s.maxHeight,base), least = known(s.minHeight,base); if (most!==null) h = Math.min(h,most); if (least!==null) h = Math.max(h,least); return Math.max(0,h) }

// A picture knows how wide it is compared to its height
function shape(box) {
  const {o,s} = box
  if (s.ratio) return s.ratio
  if (o?.tag==='svg') { const v = o.get('viewBox')?.split(/[ ,]+/).map(Number); return v ? v[2]/v[3] : null }
  if (o?.tag==='img') return 1
  return null
}
function natural(box) {
  const {o} = box, n = k => parseFloat(o.get(k)) || null
  if (o.tag==='img') return [n('width') ?? 128,n('height') ?? 128]
  if (o.tag==='canvas') return [n('width') ?? 300,n('height') ?? 150]
  if (o.tag==='input') return o.get('type')==='checkbox' ? [13,13] : [170,21]
  return [n('width') ?? 300,n('height') ?? 150]
}

// --- How narrow and how wide a box can be --------------------------------------------------------------------------

function range(box) {
  if (box.range) return box.range
  const {s} = box, p = sum([1,3].map(i => padsBy(s,0)[i]))
  let r
  if (box.solid) {
    const h = known(s.height,null), k = shape(box), w = typeof s.width==='number' ? s.width : h!==null && k ? h*k : natural(box)[0]
    r = [typeof s.width==='function' ? 0 : w,w]
  } else if (typeof s.width==='number') r = [s.width,s.width]
  else {
    const h = known(s.height,null)
    if (s.ratio && h!==null) r = [h*s.ratio,h*s.ratio]
    else { r = inner(box); r = [r[0]+p,r[1]+p] }
  }
  return box.range = r.map(w => clampW(s,w,null))
}
const outer = (box, i) => { const m = margins(box.s,0); return range(box)[i]+m[1]+m[3] }
function inner(box) {
  const {s} = box
  if (s.display==='flex' && !s.column) { const list = items(box), gap = known(s.columnGap,0) ?? 0, r = list.map(k => { const b = typeof k.s.basis==='number' ? k.s.basis : null, m = margins(k.s,0), least = outer(k,0), most = outer(k,1); return [least,Math.max(least,b===null ? most : k.s.grow ? Math.max(most,b) : b+m[1]+m[3])] }); return [s.wrap ? Math.max(0,...r.map(q => q[0])) : sum(r.map(q => q[0]))+gap*Math.max(0,list.length-1),sum(r.map(q => q[1]))+gap*Math.max(0,list.length-1)] }
  if (s.display==='flex') { const list = items(box); return [0,1].map(i => Math.max(0,...list.map(k => outer(k,i)))) }
  if (s.display==='grid') { const g = seat(box,null); return ['min','max'].map(mode => { const t = widths(g,null,mode); return sum(t)+g.gapX*Math.max(0,t.length-1) }) }
  let least = 0, most = 0
  for (const row of rowsOf(box)) {
    if (row.block) { if (!row.block.out) { least = Math.max(least,outer(row.block,0)); most = Math.max(most,outer(row.block,1)) } continue }
    const {units,floats} = pieces(row.list,s), side = sum(floats.map(f => outer(f,1)))
    let line = 0, gap = 0
    for (const u of units) { least = Math.max(least,u.w+(u.least ?? 0)); if (u.stop) { most = Math.max(most,line+side); line = 0; gap = 0; continue } line += gap+u.w; gap = u.space }
    most = Math.max(most,line+side)
    if (s.white==='nowrap') least = Math.max(least,most)
  }
  return [least,most]
}
const fitting = (box, room) => Math.min(Math.max(range(box)[0],room),range(box)[1])

// --- Text ------------------------------------------------------------------------------------------------------------

// Blocks stand below each other, everything between them runs in lines
function rowsOf(box) {
  if (box.rows) return box.rows
  const out = []
  let list = []
  const close = () => { if (list.some(k => k.text===undefined || k.text.trim())) out.push({list}); list = [] }
  for (const k of box.kids) if (k.text!==undefined || (k.inline || k.s.float) && !k.out) list.push(k); else if (k.out && list.length) { list.push(k) } else { close(); out.push({block:k}) }
  close()
  return box.rows = out
}
// The words of a text, with null for the space between. A word can also break after a dash.
const cutUp = new Map()
function bitsOf(text, whole) {
  const key = (whole ? '1' : '0')+text
  let out = cutUp.get(key)
  if (!out) {
    out = text.split(/([ \n\t\r]+)/).filter(Boolean).map(b => ' \n\t\r'.includes(b[0]) ? null : whole || !/[-–—]/.test(b) ? [b] : b.split(/(?<=[^\s\d+-][-–—])(?=[^\s\d])/))
    if (cutUp.size>3000) cutUp.clear()
    cutUp.set(key,out)
  }
  return out
}
// Pieces that stay together: {parts, w, space: how wide the gap after it is, stop: a new line comes after it}
function pieces(list, own, cw = null) {
  const units = [], floats = [], loose = []
  let unit = {parts:[],w:0,space:0}, blank = true // blank: a space here would be at the start or after another one
  const cut = (space = 0) => { if (unit.parts.length) { unit.space = space; units.push(unit); unit = {parts:[],w:0,space:0} } else if (space && units.length) units.at(-1).space = Math.max(units.at(-1).space,space) }
  const put = part => { unit.parts.push(part); unit.w += part.w; blank = false }
  function walk(k, mark) {
    if (k.text!==undefined) {
      const {s} = k, text = s.upper ? k.text.toUpperCase() : k.text
      for (const halves of bitsOf(text,s.white==='nowrap')) {
        if (!halves) { if (blank) continue; blank = true; const w = textWidth(' ',s); if (s.white==='nowrap') { unit.parts.push({text:' ',s,w,mark}); unit.w += w } else cut(w); continue }
        halves.forEach((t, i) => { put({text:t,s,w:textWidth(t,s),mark}); if (i<halves.length-1) cut() })
      }
      return
    }
    if (k.out) { loose.push(k); unit.parts.push({w:0,loose:k}); return }
    if (k.s.float) { floats.push(k); return }
    if (k.o?.tag==='br') { unit.parts.push({w:0,s:k.s}); unit.stop = true; cut(); blank = true; return }
    if (k.solid || k.s.display!=='inline') {
      const m = margins(k.s,0), around = m[1]+m[3], own = typeof k.s.width==='function' && cw!==null ? widthIn(k,cw,cw-around,true) : cw===null || k.solid ? range(k)[1] : fitting(k,cw-around), w = own+around
      if (k.s.white!=='nowrap' && own.white!=='nowrap') cut()
      put({box:k,w,m,own})
      unit.least = (unit.least ?? 0)+range(k)[0]+around-w
      if (k.s.white!=='nowrap' && own.white!=='nowrap') cut()
      blank = false
      return
    }
    // an element inside of the line, perhaps with some room next to it and a colour behind it
    const m = margins(k.s,0), p = padsBy(k.s,0), at = {box:k,up:mark}
    if (m[3]+p[3]) put({w:m[3]+p[3],mark:at,skip:m[3],s:k.s})
    for (const c of k.kids) walk(c,at)
    if (m[1]+p[1]) { unit.parts.push({w:m[1]+p[1],mark:at,last:m[1],s:k.s}); unit.w += m[1]+p[1] }
  }
  for (const k of list) walk(k,null)
  cut()
  if (units.length) units.at(-1).space = 0
  return {units,floats,loose}
}
// Breaks the pieces into lines. room(y): how much space there is at that height
function wrap(units, room) {
  const lines = []
  let line = null, gap = 0, most = 0
  for (const u of units) {
    if (line && line.w+gap+u.w>most+.02) line = null
    if (!line) { most = room(lines.length); lines.push(line = {units:[],w:0}); gap = 0 }
    line.units.push(u); line.w += gap+u.w; gap = u.space
    if (u.stop) line = null
  }
  return lines
}
function flowText(box, list, cw, y0, ch) {
  const {s} = box, {units,floats,loose} = pieces(list,s,cw)
  let lines = wrap(units,() => cw), side = 0, down = 0
  if (floats.length) { // stands at the end of the last line, or below it when there is no room
    const last = lines.at(-1), base = reach(s), high = base[0]+base[1]
    for (const f of floats) {
      const m = margins(f.s,cw), w = widthIn(f,cw,cw-m[1]-m[3],true)
      lay(f,w,null,ch)
      side += w+m[1]+m[3]
      f.x = cw-side+m[3]; f.y = y0+m[0]+Math.max(0,lines.length-1)*high
      if (last && last.w+side>cw) f.y += high
      down = Math.max(down,f.y+f.h+m[2]-y0)
    }
  }
  if (s.balance && lines.length>1 && lines.length<7 && !side) {
    let low = cw/lines.length*.5, high = cw
    for (let i = 0; i<12; i++) { const mid = (low+high)/2; if (wrap(units,() => mid).length<=lines.length && !units.some(u => u.w>mid)) high = mid; else low = mid }
    lines = wrap(units,() => high)
  }
  let y = y0
  const base = reach(s)
  lines.forEach((line, i) => {
    let [up,low] = base
    const free = cw-line.w
    let x = s.align==='center' ? Math.max(0,free/2) : s.align==='right' ? Math.max(0,free) : 0
    for (const u of line.units) for (const p of u.parts) if (p.box) {
      const k = p.box
      lay(k,p.own,null,ch)
      const own = baseOf(k,true), a = (own ?? k.h+p.m[2])+p.m[0]+k.s.lift, b = k.h+p.m[0]+p.m[2]-a
      p.rise = a
      up = Math.max(up,a); low = Math.max(low,b)
    } else if (p.s) { const [a,b] = reach(p.s); up = Math.max(up,a); low = Math.max(low,b) }
    line.y = y; line.base = y+up; line.h = up+low
    line.units.forEach((u, n) => {
      for (const p of u.parts) {
        if (p.loose) { p.loose.still = [x,y]; continue }
        if (p.box) { p.box.x = x+p.m[3]; p.box.y = line.base-p.rise+p.m[0] }
        else if (p.text!==undefined && p.text!==' ') box.lines.push({x,y:line.base,w:p.w,text:p.text,s:p.s,mark:p.mark,line})
        else if (p.mark && p.text===undefined) box.lines.push({x:p.skip===undefined ? x : x+p.skip,y:line.base,w:p.w-(p.skip ?? p.last ?? 0),s:p.s,mark:p.mark,line})
        x += p.w
      }
      if (n<line.units.length-1) x += u.space
    })
    y += line.h
  })
  for (const k of loose) k.still ??= [0,y0]
  box.floor = Math.max(box.floor,y0+down); box.side = side
  return y-y0
}

// --- One box --------------------------------------------------------------------------------------------------------------

// How wide a box is that stands in room, or as narrow as it can be with tight
function widthIn(box, base, room, tight) {
  const {s} = box, own = known(s.width,base)
  let w = own
  if (w===null) {
    const h = known(s.height,null), k = shape(box)
    if (typeof s.width==='string' && s.width!=='auto') w = range(box)[s.width==='min-content' ? 0 : 1]
    else if (h!==null && k) w = h*k
    else if (box.solid) w = box.o.tag==='svg' && s.display!=='inline' && !tight ? room : Math.min(natural(box)[0],Infinity)
    else w = tight || box.o?.tag==='button' ? fitting(box,room) : room
  }
  return clampW(s,w,base)
}
// Margins of the first and the last block go through the edge of a plain box
const open = box => !box.item && !box.solid && box.s.display==='block' && box.s.overY==='visible' && !box.out && box.o?.tag!=='button'
function edge(box, i, base) {
  const own = margins(box.s,base)[i], p = padsBy(box.s,base)
  if (!open(box) || p[i] || i===2 && box.s.height!=='auto') return own
  const rows = rowsOf(box).filter(r => !r.block?.out), k = i ? rows.at(-1) : rows[0]
  return k?.block ? Math.max(own,edge(k.block,i,base)) : own
}
const flexible = s => typeof s.height==='function' || typeof s.minHeight==='function' || typeof s.maxHeight==='function'
// Lays out everything in a box that is w wide. h: how high it is, if that is already clear. bh: the height that 100% means
export function lay(box, w, h, bh) {
  const {s} = box
  if (!flexible(s)) bh = null
  const key = w+'|'+(h ?? '')+'|'+bh, free = h===null || h===undefined
  if (box.key===key) return
  // Often asked twice: how high it wants to be, and then with the height it gets. Both answers stay.
  if (free && box.nat?.[0]===w && box.nat[2]===bh) { box.key = key; box.w = w; box.h = box.nat[1]; box.wait = box.laid!==key; return }
  if (box.laid===key) { box.key = key; box.h = box.laidH; box.wait = false; return }
  const old = box.laid && box.w===w && !box.solid && !free && !box.deep && s.display!=='grid' && s.display!=='flex' && box.o?.tag!=='button'
  box.key = box.laid = key; box.wait = false
  if (old) { box.h = box.laidH = h; return } // only the box gets higher
  work(box,w,h,bh)
  box.laidH = box.h
  if (free) box.nat = [w,box.h,bh]
}
function work(box, w, h, bh) {
  const {s} = box
  box.fresh = true; box.joined = false
  box.w = w
  if (h===null || h===undefined) { h = known(s.height,bh); const k = shape(box); if (h===null && k) h = w/k; if (h!==null) h = clampH(s,h,bh) }
  if (box.solid) { box.h = h ?? clampH(s,natural(box)[1],bh); return }
  const p = padsBy(s,w), cw = Math.max(0,w-p[1]-p[3])
  box.deep = box.kids.some(k => k.text===undefined && flexible(k.s))
  let ch = h===null ? null : Math.max(0,h-p[0]-p[2])
  const run = () => { box.lines = []; return s.display==='grid' ? grid(box,cw,ch) : s.display==='flex' ? flex(box,cw,ch) : flow(box,cw,ch) }
  let high = run()
  if (h===null) {
    h = clampH(s,high+p[0]+p[2],bh)
    if (h>high+p[0]+p[2]+.01 && (s.display==='grid' || s.display==='flex')) { ch = h-p[0]-p[2]; run() }
  }
  box.h = h
  box.inside = high
  // The words on a button stand in its middle
  const drop = box.o?.tag==='button' && s.display!=='grid' && s.display!=='flex' ? Math.max(0,(h-p[0]-p[2]-high)/2) : 0
  for (const k of box.kids) if (k.s && !k.out && k.text===undefined) { k.x += p[3]; k.y += p[0]+drop }
  for (const k of box.cells ?? []) if (!box.kids.includes(k)) { k.x += p[3]; k.y += p[0]+drop }
  for (const l of box.lines) { l.x += p[3]; l.y += p[0]+drop }
  for (const l of new Set(box.lines.map(l => l.line))) l.y += p[0]+drop
}
function flow(box, cw, ch) {
  let y = 0, last = 0, first = true
  box.floor = 0
  const through = open(box), p = padsBy(box.s,cw)
  for (const row of rowsOf(box)) {
    if (!row.block) { y += last; last = 0; first = false; y += flowText(box,row.list,cw,y,ch); continue }
    const k = row.block
    if (k.out) { k.still = [0,y+last]; continue }
    const m = margins(k.s,cw), top = edge(k,0,cw)
    y += first && through && !p[0] ? 0 : Math.max(last,top)
    const beside = y<box.floor && k.s.overX!=='visible' ? Math.max(m[1],box.side) : m[1], w = widthIn(k,cw,cw-beside-m[3],false) // next to something at the right edge
    lay(k,w,null,ch)
    const free = cw-w-m[1]-m[3], [,r,,l] = k.s.margin
    k.x = m[3]+(l==='auto' ? Math.max(0,r==='auto' ? free/2 : free) : 0); k.y = y
    y += k.h; last = edge(k,2,cw); first = false
  }
  return Math.max(box.floor,y+(through && !p[2] ? 0 : last))
}
// Where the letters of a box stand, seen from its upper edge
function baseOf(box, end) {
  if (box.solid) return null
  if (box.lines?.length) { const l = end ? box.lines.at(-1) : box.lines[0]; return l.y }
  const list = (box.cells ?? box.kids).filter(k => k.s && k.text===undefined && !k.out)
  for (const k of end ? [...list].reverse() : list) { const b = baseOf(k,end); if (b!==null) return b+k.y }
  return null
}
// The boxes of a flex or a grid: text without a box of its own gets one
function items(box) {
  if (box.cells) return box.cells
  const out = []
  let words = []
  const close = () => { if (words.some(k => k.text.trim())) { const s = {...box.s,...bare,parent:box.s}; out.push(new Box(null,s,words)) } words = [] }
  for (const k of box.kids) if (k.text!==undefined) words.push(k); else { close(); if (k.out) k.still = [0,0]; else out.push(k) }
  close()
  for (const k of out) k.item = true
  return box.cells = out.map((k, i) => [k,i]).sort((a, b) => a[0].s.order-b[0].s.order || a[1]-b[1]).map(([k]) => k)
}
const bare = {pads:undefined,edges:undefined,kept:undefined,display:'block',position:'static',width:'auto',height:'auto',minWidth:'auto',minHeight:'auto',maxWidth:null,maxHeight:null,margin:none,padding:none,border:none,back:null,backImage:null,shadow:null,outline:null,opacity:1,z:null,overX:'visible',overY:'visible',ratio:null,turn:null,shift:null,order:0,grow:0,shrink:1,basis:'auto',alignSelf:'auto',justifySelf:'auto',row:null,col:null,radius:null,ease:null,play:null,isolate:false,clip:null}

// --- In a row -----------------------------------------------------------------------------------------------------------------

function flex(box, cw, ch) {
  const {s} = box, list = items(box), gapX = real(s.columnGap,cw), gapY = real(s.rowGap,ch ?? 0)
  if (s.column) {
    let y = 0
    const rows = list.map(k => {
      const m = margins(k.s,cw), how = k.s.alignSelf==='auto' ? s.alignItems : k.s.alignSelf, wideOne = how==='normal' || how==='stretch', w = widthIn(k,cw,cw-m[1]-m[3],!wideOne)
      lay(k,w,null,ch)
      const free = cw-w-m[1]-m[3]
      k.x = m[3]+(how==='center' || k.s.margin[1]==='auto' && k.s.margin[3]==='auto' ? free/2 : how==='end' ? free : 0)
      k.y = y+m[0]
      y += k.h+m[0]+m[2]+gapY
      return k
    })
    let high = Math.max(0,y-(rows.length ? gapY : 0))
    if (ch===null) return high
    // Who may grow gets the room that is left
    const all = sum(rows.map(k => k.s.grow)), left = ch-high
    if (all>0 && left>0) {
      let more = 0
      for (const k of rows) { k.y += more; if (k.s.grow>0) { const n = left*k.s.grow/Math.max(1,all); lay(k,k.w,k.h+n,ch); more += n } }
      high += more
    }
    const free = ch-high, how = s.justifyContent
    if (how==='center') for (const k of rows) k.y += Math.max(0,free/2)
    else if (how==='end') for (const k of rows) k.y += free
    else if (how==='space-between' && rows.length>1) rows.forEach((k, i) => { k.y += Math.max(0,free)*i/(rows.length-1) })
    return high
  }
  const all = list.map(k => {
    const m = margins(k.s,cw), base = k.s.basis==='auto' ? known(k.s.width,cw) ?? (known(k.s.height,ch)!==null && shape(k) ? known(k.s.height,ch)*shape(k) : range(k)[1]) : k.s.basis==='max-content' ? range(k)[1] : real(k.s.basis,cw)
    const set = known(k.s.width,cw), least = k.s.minWidth==='auto' ? !rolls(k.s.overX) ? Math.min(range(k)[0],set ?? Infinity) : 0 : real(k.s.minWidth,cw), most = known(k.s.maxWidth,cw) ?? Infinity
    return {k,m,base,least,most,w:Math.max(least,Math.min(most,base)),around:m[1]+m[3]}
  })
  const lines = []
  let line = null, used = 0
  for (const i of all) { const n = i.w+i.around; if (!line || s.wrap && used+gapX+n>cw+.01) { lines.push(line = []); used = n } else used += gapX+n; line.push(i) }
  for (const l of lines) {
    const room = cw-gapX*(l.length-1)-sum(l.map(i => i.around)), grows = sum(l.map(i => i.w))<room
    const live = new Set(l.filter(i => { i.now = i.w; return grows ? i.k.s.grow>0 && i.base<=i.w : i.k.s.shrink>0 && i.base>=i.w }))
    for (const i of live) i.now = i.base
    while (live.size) {
      const free = room-sum(l.map(i => live.has(i) ? i.base : i.now)), weight = i => grows ? i.k.s.grow : i.k.s.shrink*i.base, part = sum([...live].map(weight))
      let over = 0
      for (const i of live) { const want = i.base+(part ? (grows && sum([...live].map(q => q.k.s.grow))<1 ? free*weight(i) : free*weight(i)/part) : 0), n = Math.max(i.least,Math.min(i.most,want)); i.now = n; i.off = n-want; over += i.off }
      const fixed = [...live].filter(i => over>1e-6 ? i.off>1e-6 : over<-1e-6 ? i.off<-1e-6 : true)
      if (!fixed.length) break
      for (const i of fixed) live.delete(i)
    }
  }
  const how = i => i.k.s.alignSelf==='auto' ? s.alignItems : i.k.s.alignSelf
  let highs = lines.map(l => {
    let up = 0, low = 0, high = 0
    for (const i of l) {
      lay(i.k,i.now,null,ch)
      i.h = i.k.h
      if (how(i)==='baseline') { i.up = (baseOf(i.k) ?? i.k.h)+i.m[0]; up = Math.max(up,i.up); low = Math.max(low,i.h+i.m[0]+i.m[2]-i.up) } else high = Math.max(high,i.h+i.m[0]+i.m[2])
    }
    l.up = up
    return Math.max(high,up+low)
  })
  const total = sum(highs)+gapY*Math.max(0,lines.length-1)
  let y = 0
  if (ch!==null) {
    const free = ch-total
    if (!s.wrap) highs = [ch]
    else if (free>0) { if (s.alignContent==='normal' || s.alignContent==='stretch') highs = highs.map(h => h+free/lines.length); else if (s.alignContent==='center') y = free/2; else if (s.alignContent==='end') y = free }
  }
  lines.forEach((l, n) => {
    const high = highs[n], autos = sum(l.map(i => (i.k.s.margin[3]==='auto')+(i.k.s.margin[1]==='auto')))
    let free = cw-gapX*(l.length-1)-sum(l.map(i => i.now+i.around)), x = 0, more = 0
    const extra = autos && free>0 ? free/autos : 0
    if (autos && free>0) free = 0
    if (s.justifyContent==='center') x = free/2
    else if (s.justifyContent==='end') x = free
    else if (s.justifyContent==='space-between' && l.length>1) more = Math.max(0,free/(l.length-1))
    for (const i of l) {
      const {k,m} = i, a = how(i), room = high-m[0]-m[2]
      if ((a==='normal' || a==='stretch') && k.s.height==='auto' && !shape(k) && k.s.margin[0]!=='auto' && k.s.margin[2]!=='auto') lay(k,i.now,clampH(k.s,room,ch),ch)
      if (k.s.margin[3]==='auto') x += extra
      k.x = x+m[3]
      const top = k.s.margin[0]==='auto', bottom = k.s.margin[2]==='auto'
      k.y = y+m[0]+(top || bottom ? (top && bottom ? (room-k.h)/2 : top ? room-k.h : 0) : a==='center' ? (room-k.h)/2 : a==='end' ? room-k.h : a==='baseline' ? l.up-i.up : 0)
      x += i.now+i.around+gapX+more+(k.s.margin[1]==='auto' ? extra : 0)
    }
    y += high+gapY
  })
  return total
}

// --- In columns -----------------------------------------------------------------------------------------------------------------

// Gives every box its columns and rows
function seat(box, cw) {
  const {s} = box, list = items(box), gapX = real(s.columnGap,cw ?? 0), gapY = real(s.rowGap,0)
  const open3 = (template, room, gap) => (template ?? []).flatMap(t => {
    if (!t.times) return [t]
    const one = sum(t.inner.map(([a,b]) => typeof b==='number' ? b : typeof a==='number' ? a : typeof a==='function' ? a(room ?? 0) : 0)), n = room===null ? 1 : Math.max(1,Math.floor((room+gap)/(one+gap)+1e-6))
    return Array.from({length:n},() => t.inner.map(q => Object.assign([...q],{fit:t.times==='auto-fit'}))).flat()
  })
  let cols = open3(s.columns,cw,gapX)
  const rows = open3(s.rows,null,gapY), taken = new Set(), used = (r, c, h, w) => { for (let i = 0; i<h; i++) for (let j = 0; j<w; j++) if (taken.has((r+i)*1000+c+j)) return true; return false }
  const fill = (k, r, c, h, w) => { k.at = [r,c,h,w]; for (let i = 0; i<h; i++) for (let j = 0; j<w; j++) taken.add((r+i)*1000+c+j) }
  const line = (v, n) => typeof v==='number' ? v<0 ? n+1+v : v-1 : null, want = (pair, n) => {
    if (!pair) return [null,1]
    const [a,b] = pair, from = line(a,n), to = line(b,n), span = a?.span ?? b?.span ?? 1
    return from!==null ? [from,to!==null ? to-from : span] : to!==null ? [to-span,span] : [null,span]
  }
  const wish = list.map(k => ({k,c:want(k.s.col,Math.max(1,cols.length)),r:want(k.s.row,Math.max(1,rows.length))})), n = Math.max(1,cols.length,...wish.map(w => (w.c[0] ?? 0)+w.c[1]))
  for (const w of wish) if (w.r[0]!==null && w.c[0]!==null) fill(w.k,w.r[0],w.c[0],w.r[1],w.c[1])
  for (const w of wish) if (w.r[0]!==null && w.c[0]===null) { let c = 0; while (used(w.r[0],c,w.r[1],w.c[1])) c++; fill(w.k,w.r[0],c,w.r[1],w.c[1]) }
  let r = 0, c = 0
  for (const w of wish) {
    if (w.r[0]!==null) continue
    if (w.c[0]!==null) { if (w.c[0]<c) r++; c = w.c[0]; while (used(r,c,w.r[1],w.c[1])) r++ }
    else for (;;) { if (c+w.c[1]>n) { c = 0; r++; continue } if (!used(r,c,w.r[1],w.c[1])) break; c++ }
    fill(w.k,r,c,w.r[1],w.c[1])
    c += w.c[1]
  }
  const width = Math.max(1,cols.length,...list.map(k => k.at[1]+k.at[3])), high = Math.max(rows.length,...list.map(k => k.at[0]+k.at[2]),0), auto = ['auto','auto']
  while (cols.length<width) cols.push(auto)
  while (rows.length<high) rows.push(auto)
  cols = cols.filter((q, i) => !q.fit || i===0 || list.some(k => k.at[1]<=i && k.at[1]+k.at[3]>i))
  return {box,list,cols,rows,gapX,gapY}
}
// The size of every column or row. of(k): [least, most] of a box, part: which numbers of k.at count
function measure(list, tracks, part, of, room, gap, mode, stretch) {
  const flat = v => typeof v==='function' ? v(room ?? 0) : v, soft = v => typeof v==='string' || v?.fr!==undefined
  const t = tracks.map(([a,b]) => ({a:flat(a),b:flat(b),n:0,most:0}))
  for (const q of t) { if (typeof q.a==='number') q.n = q.a; q.fr = q.b?.fr ?? 0; q.most = typeof q.b==='number' ? Math.max(q.n,q.b) : q.n }
  for (const k of list) { // everything that lies in one track
    const [at,span] = part(k)
    if (span!==1) continue
    const q = t[at], [least,most] = of(k)
    if (soft(q.a)) q.n = Math.max(q.n,q.a==='max-content' ? most : least)
    if (typeof q.b==='string') q.most = Math.max(q.most,q.n,q.b==='min-content' ? least : most)
    if (q.fr) q.want = Math.max(q.want ?? 0,most)
  }
  for (const k of list) { // and what goes over more than one
    const [at,span] = part(k)
    if (span<2) continue
    const mine = t.slice(at,at+span), [least,most] = of(k), gaps = gap*(span-1)
    if (mine.some(q => q.fr)) { if (room===null) { const frs = mine.filter(q => q.fr), left = most-gaps-sum(mine.filter(q => !q.fr).map(q => q.n)), all = sum(frs.map(q => q.fr)); for (const q of frs) q.want = Math.max(q.want ?? 0,left*q.fr/all) } continue }
    for (const [size,key] of [[least,'n'],[most,'most']]) { const can = mine.filter(q => soft(key==='n' ? q.a : q.b)), more = size-gaps-sum(mine.map(q => q[key])); if (more>0 && can.length) for (const q of can) q[key] += more/can.length }
  }
  for (const q of t) q.most = Math.max(q.most,q.n)
  const gaps = gap*Math.max(0,t.length-1)
  if (room===null) { if (mode==='max') for (const q of t) if (!q.fr) q.n = q.most }
  else for (let guard = 0; guard<20; guard++) { const can = t.filter(q => !q.fr && q.n<q.most-1e-6), free = room-gaps-sum(t.map(q => q.n)); if (!can.length || free<1e-6) break; const step = Math.min(free/can.length,...can.map(q => q.most-q.n)); for (const q of can) q.n += step }
  const frs = t.filter(q => q.fr)
  if (frs.length) {
    if (room===null) { const f = Math.max(...frs.map(q => (mode==='min' ? q.n : Math.max(q.n,q.want ?? 0))/q.fr)); for (const q of frs) q.n = Math.max(q.n,f*q.fr) }
    else { const live = new Set(frs); for (;;) { const left = room-gaps-sum(t.filter(q => !live.has(q)).map(q => q.n)), f = Math.max(0,left)/Math.max(1,sum([...live].map(q => q.fr))), big = [...live].filter(q => q.n>f*q.fr+1e-6); if (!big.length) { for (const q of live) q.n = f*q.fr; break } for (const q of big) live.delete(q); if (!live.size) break } }
  } else if (room!==null && stretch) { const can = t.filter(q => q.b==='auto'), free = room-gaps-sum(t.map(q => q.n)); if (free>0) for (const q of can) q.n += free/can.length }
  return t.map(q => q.n)
}
const widths = (g, cw, mode) => measure(g.list,g.cols,k => [k.at[1],k.at[3]],k => { const m = margins(k.s,0), least = k.s.minWidth==='auto' ? !rolls(k.s.overX) ? range(k)[0] : 0 : typeof k.s.width==='number' ? range(k)[0] : clampW(k.s,0,0)+0; return [least+m[1]+m[3],outer(k,1)] },cw,g.gapX,mode,['normal','stretch'].includes(g.box.s.justifyContent))
const starts = (sizes, gap, from) => { let n = from; return sizes.map(v => { const at = n; n += v+gap; return at }) }
function grid(box, cw, ch) {
  const {s} = box, g = seat(box,cw), cols = widths(g,cw), {gapX,gapY} = g
  const spread = (sizes, gap, room, how) => { const free = room-sum(sizes)-gap*Math.max(0,sizes.length-1); return how==='center' ? free/2 : how==='end' ? free : 0 }
  const xs = starts(cols,gapX,Math.max(0,spread(cols,gapX,cw,s.justifyContent)))
  const over = (sizes, at, span, gap) => sum(sizes.slice(at,at+span))+gap*(span-1)
  for (const k of g.list) {
    const m = margins(k.s,cw), area = over(cols,k.at[1],k.at[3],gapX), room = area-m[1]-m[3], how = k.s.justifySelf==='auto' ? s.justifyItems : k.s.justifySelf, full = how==='normal' || how==='stretch'
    let w = known(k.s.width,area)
    if (w===null) w = typeof k.s.width==='string' && k.s.width!=='auto' ? range(k)[1] : k.solid ? widthIn(k,area,room,true) : full && k.s.margin[1]!=='auto' && k.s.margin[3]!=='auto' ? room : fitting(k,room)
    w = clampW(k.s,w,area)
    lay(k,w,null,null)
    const free = room-w, l = k.s.margin[3]==='auto', r = k.s.margin[1]==='auto'
    k.x = xs[k.at[1]]+m[3]+(l || r ? Math.max(0,l && r ? free/2 : l ? free : 0) : how==='center' ? free/2 : how==='end' ? free : 0)
  }
  const high = k => { const m = margins(k.s,cw); return k.h+m[0]+m[2] }, hows = k => k.s.alignSelf==='auto' ? s.alignItems : k.s.alignSelf
  const least = k => { const m = margins(k.s,cw); return !rolls(k.s.overY) && k.s.minHeight!==0 ? high(k) : typeof k.s.height==='number' ? high(k) : typeof k.s.minHeight==='number' ? k.s.minHeight+m[0]+m[2] : 0 }
  // letters in one row that stand on the same line
  const lines = {}
  for (const k of g.list) if (hows(k)==='baseline') { k.up = (baseOf(k) ?? k.h)+margins(k.s,cw)[0]; lines[k.at[0]] = Math.max(lines[k.at[0]] ?? 0,k.up) }
  const tall = k => high(k)+(hows(k)==='baseline' ? lines[k.at[0]]-k.up : 0)
  const rows = measure(g.list,g.rows,k => [k.at[0],k.at[2]],k => [Math.min(least(k),tall(k)) || (least(k) ? tall(k) : 0),tall(k)],ch,gapY,'max',['normal','stretch'].includes(s.alignContent))
  const ys = starts(rows,gapY,ch===null ? 0 : Math.max(s.alignContent==='center' ? -Infinity : 0,spread(rows,gapY,ch,s.alignContent)))
  for (const k of g.list) {
    const m = margins(k.s,cw), area = over(rows,k.at[0],k.at[2],gapY), room = area-m[0]-m[2], how = hows(k), top = k.s.margin[0]==='auto', bottom = k.s.margin[2]==='auto'
    const set = known(k.s.height,area)
    if (set!==null) lay(k,k.w,clampH(k.s,set,area),area)
    else if ((how==='normal' || how==='stretch') && !shape(k) && !top && !bottom && k.s.height==='auto') lay(k,k.w,clampH(k.s,room,area),area)
    else if (known(k.s.maxHeight,area)!==null && typeof k.s.maxHeight==='function') lay(k,k.w,clampH(k.s,k.h,area),area)
    const free = room-k.h
    k.y = ys[k.at[0]]+m[0]+(top || bottom ? Math.max(0,top && bottom ? free/2 : top ? free : 0) : how==='center' ? (s.safe || free>0 ? Math.max(0,free/2) : free/2) : how==='end' ? free : how==='baseline' ? lines[k.at[0]]-k.up : 0)
  }
  return sum(rows)+gapY*Math.max(0,rows.length-1)
}

// --- What lies on top ----------------------------------------------------------------------------------------------------------

// Gives every box its place on the page. hold: the box that things with a place of their own hold on to
function settle(box, x, y, hold) {
  if (box.wait) { box.wait = false; box.laid = box.key; work(box,box.w,null,box.nat[2]); box.laidH = box.h }
  const {s} = box, was = box.stood
  // It holds on to everything inside of it, and nothing about it is different: then everything in it already has its place
  if (was && !box.fresh && was[0]===x && was[1]===y && was[2]===box.w && was[3]===box.h && was[4]===hold.w && was[5]===hold.h) return
  const now = [x,y,box.w,box.h,hold.w,hold.h], before = pinned
  box.fresh = false
  box.ax = x; box.ay = y
  if (s.position==='relative') { box.ax = x += (known(s.left,hold.w) ?? -(known(s.right,hold.w) ?? 0)); box.ay = y += (known(s.top,hold.h) ?? -(known(s.bottom,hold.h) ?? 0)) }
  if (s.shift && !globalThis.still3) { box.ax = x += real(s.shift[0],box.w); box.ay = y += real(s.shift[1] ?? 0,box.h) }
  const mine = s.position!=='static' || s.turn || s.shift ? box : hold
  if (mine===box) box.free = []
  box.low = box.h; box.right = box.w
  const p = padsBy(s,box.w)
  const each = k => {
    if (k.out) { if (k.s.position==='fixed') pinned++; k.up = box; k.pad = p; (k.s.position==='fixed' ? top : mine).free.push(k); return }
    settle(k,x+k.x,y+k.y,mine)
    if (k.s.overY==='visible') { box.low = Math.max(box.low,k.ay-y+k.low); box.right = Math.max(box.right,k.ax-x+k.right) } else { box.low = Math.max(box.low,k.ay-y+k.h); box.right = Math.max(box.right,k.ax-x+k.w) }
  }
  if (box.cells) { for (const k of box.cells) each(k); for (const k of box.kids) if (k.out) each(k) }
  else for (const k of box.kids) if (k.text===undefined) spill(k,each)
  if (mine===box) for (const k of box.free) loose(k,box)
  box.stood = mine===box && pinned===before ? now : null
}
let pinned = 0 // how many boxes hold on to the window
// Boxes inside of a line can hold more boxes
function spill(k, each) { if (k.s.display==='inline' && !k.solid && !k.out) { for (const c of k.kids) if (c.text===undefined) spill(c,each) } else each(k) }
let top = null
function loose(k, hold) {
  const {s} = k, b = hold.s.border, W = hold.w-b[1]-b[3], H = hold.h-b[0]-b[2], m = margins(s,W), l = known(s.left,W), r = known(s.right,W), t = known(s.top,H), u = known(s.bottom,H), ratio = shape(k)
  let w = known(s.width,W), h = known(s.height,H)
  if (h===null && t!==null && u!==null && !k.solid && s.height==='auto' && !(s.ratio && (w!==null || l!==null && r!==null))) h = H-t-u-m[0]-m[2]
  if (h!==null) h = clampH(s,h,H)
  if (w===null) w = typeof s.width==='string' && s.width!=='auto' ? range(k)[s.width==='min-content' ? 0 : 1] : l!==null && r!==null && !k.solid ? W-l-r-m[1]-m[3] : h!==null && ratio ? h*ratio : k.solid ? natural(k)[0] : fitting(k,W-(l ?? 0)-(r ?? 0)-m[1]-m[3])
  w = clampW(s,w,W)
  lay(k,w,h,H)
  const still = k.still ?? [0,0], x0 = hold.ax+b[3], y0 = hold.ay+b[0], [mt,mr,mb,ml] = s.margin, freeX = W-(l ?? 0)-(r ?? 0)-w, freeY = H-(t ?? 0)-(u ?? 0)-k.h
  const x = l!==null ? x0+l+(l!==null && r!==null && ml==='auto' ? mr==='auto' ? freeX/2 : freeX-m[1] : m[3]) : r!==null ? x0+W-r-m[1]-w : k.up.ax+k.pad[3]+still[0]+m[3]
  const y = t!==null ? y0+t+(t!==null && u!==null && mt==='auto' ? mb==='auto' ? freeY/2 : freeY-m[2] : m[0]) : u!==null ? y0+H-u-m[2]-k.h : k.up.ay+k.pad[0]+still[1]+m[0]
  settle(k,x,y,hold)
  if (s.position==='absolute') for (let q = k.up; q; q = q.up2) { q.low = Math.max(q.low,k.ay-q.ay+(s.overY==='visible' ? k.low : k.h)); if (q===hold) break }
}
export const rolled = box => box.o?.scrollTop || 0
// A whole page, as large as the window
export function page(o, parent) {
  start(o)
  const box = build(o,parent)
  if (!box) return null
  top = box
  lay(box,world.width,world.height,world.height)
  link(box,null)
  settle(box,0,0,box)
  return box
}
function link(box, up) { box.up2 = up; if (box.joined) return; box.joined = true; for (const k of box.cells ?? box.kids) if (k.text===undefined) link(k,box); if (box.cells) for (const k of box.kids) if (k.out) link(k,box) }
