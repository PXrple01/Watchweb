// The pages in Godot: finds out what has changed, lays it out, paints it, and brings mouse, wheel, fingers and keys
// to the right element. Godot only gets the parts that look different now.
import { body, document, fire, looks, moving, touch, world } from './page.js'
import { page, rolled } from './place.js'
import { art, paint, soften } from './paint.js'
import { forget, real, styleUp } from './style.js'

const names = ['.phase-wrap','.phase-shop','.phase-cover']
const roots = names.map((name, i) => ({name,id:'r'+i,o:null,box:null,groups:new Map(),texts:new Map(),old:true,paint:true}))
const at = r => r.o?.isConnected ? r.o : (r.o = body.querySelector(r.name))
const open = r => { const o = at(r); return !!o && !o.has('hidden') && !(r.id==='r0' && o.has('data-away')) }
let size = '', gone = []

// Lays out what is different. everything: also the bars around a field that nobody sees right now
function flush(everything) {
  const now = world.width+'x'+world.height+world.calm
  if (now!==size) { size = now; forget(); for (const r of roots) r.old = true }
  for (const o of world.dirty) for (const r of roots) if (at(r)?.contains(o) || o.contains(r.o)) r.old = true
  world.dirty.clear()
  for (const r of roots) if (r.old && at(r) && !r.o.has('hidden') && (everything || open(r))) {
    r.box = page(r.o,styleUp(r.o.parentElement))
    r.old = false
    r.paint = true
  }
}

// --- What Godot has to draw ------------------------------------------------------------------------------------

let last = 0
export function update(fight) {
  const now = performance.now(), set = {}, rolls = []
  const rest = () => ({on:roots.filter(open).map(r => r.id),set,gone:[],moves:moving(),rolls,art:[],full:false})
  if (fight && !hurry) { // the bars around the fight do not need every picture, and their work is spread over two: first every place, then the colours
    if (now-last<30 && !half) return rest()
    if (!half) { last = now; flush(); half = true; return rest() }
  } else last = now
  hurry = half = false
  flush()
  for (const o of world.repaint) for (const r of roots) if (r.o?.contains(o)) r.paint = true
  world.repaint.clear()
  const on = []
  for (const r of roots) {
    if (!open(r)) { if (r.groups.size) { gone.push(...r.groups.keys()); for (const k of r.groups.keys()) looks.delete(k); r.groups = new Map(); r.texts.clear(); r.paint = true } continue }
    on.push(r.id)
    if (!r.paint || !r.box) continue
    r.paint = false
    const old = r.groups
    r.groups = paint(r.box,r.id)
    soften(r.groups,old)
    for (const [id,g] of r.groups) {
      const {box,spots,o,t,parts,...more} = g, text = JSON.stringify([more,o,t,parts])
      looks.set(id,g)
      if (r.texts.get(id)!==text) { r.texts.set(id,text); set[id] = {...more,o,t,parts} }
    }
    for (const id of old.keys()) if (!r.groups.has(id)) { gone.push(id); looks.delete(id); r.texts.delete(id) }
    r.sticky = [...r.groups.values()].filter(g => g.box?.s.position==='sticky' && typeof g.id==='number')
    r.scrolled = ''
    if (world.over) seek()
  }
  for (const r of roots) if (r.groups.size) {
    glide(r)
    const list = [...r.groups.values()].filter(g => g.long!==undefined), state = list.map(g => g.box.o?.scrolled || 0).join()
    if (state!==r.scrolled) {
      r.scrolled = state
      for (const g of list) { g.roll = rolled(g.box); rolls.push([g.id,g.roll,0]) }
      for (const g of r.sticky) { g.dy = stick(g.box); rolls.push([g.id,-1,Math.round(g.dy*100)/100]) }
    }
  }
  const out = {on,set,gone,moves:moving(),rolls,art:art.fresh.splice(0)}
  gone = []
  return out
}
let hurry = false, half = false
export const soon = () => { hurry = true }

// Things that stay in sight while the page scrolls: how far they are away from their place
export function stick(box) {
  const {s} = box, hold = box.up2
  let roll = hold, y = box.ay
  while (roll && !['auto','scroll'].includes(roll.s.overY)) roll = roll.up2
  if (!roll) return 0
  const inner = b => b.s.padding.map((n, i) => real(n,b.w)+b.s.border[i]), gap = inner(roll), p = inner(hold), see = roll.h-roll.s.border[0]-roll.s.border[2], from = roll.ay+rolled(roll)
  const up = s.top==='auto' ? null : real(s.top,see), low = s.bottom==='auto' ? null : real(s.bottom,see), m = s.margin.map(v => v==='auto' ? 0 : real(v,hold.w))
  let to = y
  if (low!==null) to = Math.min(to,from+see-gap[2]-low-box.h)
  if (up!==null) to = Math.max(to,from+gap[0]+up)
  const least = hold.ay+p[0]+m[0], most = hold.ay+Math.max(hold.h,roll===hold ? hold.low+p[2] : 0)-p[2]-m[2]-box.h
  return Math.max(Math.min(least,y),Math.min(to,Math.max(y,most)))-y
}

// --- Where things are, for the game ----------------------------------------------------------------------------------

export function rect(o) {
  flush(true)
  const box = o.box3
  if (!box || !o.isConnected || !box.key) return {x:0,y:0,w:0,h:0}
  let x = box.ax, y = box.ay
  for (let b = box; b; b = b.up2) { if (b!==box) y -= rolled(b); if (b.s.position==='sticky') y += stick(b) }
  return {x,y,w:box.w,h:box.h}
}

// --- What is below a point ---------------------------------------------------------------------------------------------

function inside(c, x, y) {
  if (Array.isArray(c[0])) { let on = false; for (let i = 0, j = c.length-1; i<c.length; j = i++) if ((c[i][1]>y)!==(c[j][1]>y) && x<(c[j][0]-c[i][0])*(y-c[i][1])/(c[j][1]-c[i][1])+c[i][0]) on = !on; return on }
  return x>=c[0] && y>=c[1] && x<=c[0]+c[2] && y<=c[1]+c[3]
}
function find(g, x, y) {
  x -= g.x; y -= g.y+(g.dy ?? 0)
  const m = world.shown.get(g.id) ?? g
  if (g.t) { // the way back through what turns and moves it
    const t = m.t ?? g.t
    if ((m.o ?? 1)<.02 && g.o<.02) return null
    x -= t[0]+t[2]*g.w+g.ox; y -= t[1]+t[3]*g.h+g.oy
    const sin = Math.sin(-t[6]), cos = Math.cos(t[6]), a = x*cos-y*sin, b = x*sin+y*cos
    if (Math.abs(t[4])<.001 || Math.abs(t[5])<.001) return null
    x = a/t[4]+g.ox; y = b/t[5]+g.oy
  }
  if (g.clip) { if (x<0 || y<0 || x>g.w || y>g.h) return null; y += g.roll }
  for (let i = g.spots.length-1; i>=0; i--) {
    const s = g.spots[i]
    if (s.group) { const o = find(s.group,x,y); if (o) return o } else if (x>=s.x && y>=s.y && x<=s.x+s.w && y<=s.y+s.h && s.clips.every(c => inside(c,x,y))) return s.o
  }
  return null
}
export function hit(x, y) {
  for (const r of [...roots].reverse()) if (open(r) && r.groups.size) { const o = find(r.groups.get(r.id),x,y); return o?.closest('[inert]') ? null : o }
  return null
}

// --- Mouse, wheel, fingers -------------------------------------------------------------------------------------------------

let mouse = null, drag = null, over = null
// These elements look different now, because the mouse is on them or not any more
function change(key, next) {
  const old = world[key], chain = o => { const list = []; for (; o; o = o.parentElement) list.push(o); return list }, a = chain(old), b = chain(next)
  world[key] = next
  for (const o of [...a.filter(o => !b.includes(o)),...b.filter(o => !a.includes(o))]) if (o.isConnected && !names.some(n => o.matches(n))) { touch(o); world.dirty.add(o) }
}
function enter(next, more) {
  if (over===next) return
  const was = over
  over = next
  if (was?.isConnected) fire('pointerout',was,{relatedTarget:next,...more})
  for (let o = was; o; o = o.parentElement) if (!next || !o.contains(next)) o.onpointerleave?.({pointerType:'mouse',target:o,...more})
  change('over',next)
  if (next) fire('pointerover',next,{relatedTarget:was,...more})
}
function seek() { if (mouse && !drag) enter(hit(mouse[0],mouse[1]),{clientX:mouse[0],clientY:mouse[1]}) }
const roller = (o, dy) => { for (; o; o = o.parentElement) if (o.long3>1 && (!dy || (dy<0 ? (o.goal3 ?? o.scrolled)>.5 : (o.goal3 ?? o.scrolled)<o.long3-.5)) && ['auto','scroll'].includes(o.box3?.s.overY)) return o; return null }
export function wheel(x, y, dy) {
  const o = roller(hit(x,y),dy)
  if (o) o.goal3 = Math.max(0,Math.min(o.long3,(o.goal3 ?? o.scrolled)+dy))
}
// The wheel moves a page softly to where it should be
function glide(r) {
  for (const g of r.groups.values()) {
    const o = g.long===undefined ? null : g.box.o
    if (!o || o.goal3===undefined) continue
    const way = o.goal3-o.scrolled
    o.scrolled = Math.abs(way)<.6 || world.calm ? o.goal3 : o.scrolled+way*.32
    if (o.scrolled===o.goal3) o.goal3 = undefined
  }
}
export function pointer({kind, x, y, button = 0, touch: finger = false}) {
  const more = {clientX:x,clientY:y,button,pointerType:finger ? 'touch' : 'mouse',pointerId:finger ? 7 : 1}
  mouse = finger ? null : [x,y]
  if (kind==='leave') { mouse = null; enter(null,more); return }
  const o = hit(x,y)
  if (kind==='move') {
    if (drag) {
      const far = drag.y-y
      if (finger && !drag.taken && (drag.rolls || Math.abs(far)>8)) {
        if (!drag.rolls) { drag.rolls = roller(drag.o,far); if (!drag.rolls) { drag.y = y; return } drag.from = drag.rolls.scrolled+0; drag.y = y; fire('pointercancel',drag.o,more) }
        drag.rolls.goal3 = undefined
        drag.speed = (drag.speed ?? 0)*.5+(drag.at-y)*.5
        drag.at = y
        drag.rolls.scrolled = Math.max(0,Math.min(drag.rolls.long3,drag.from+drag.y-y))
        return
      }
      fire('pointermove',drag.taken ?? o ?? drag.o,more)
      return
    }
    enter(o,more)
    if (o) fire('pointermove',o,more)
  } else if (kind==='down') {
    if (!o) return
    if (!finger) enter(o,more)
    drag = {o,x,y,at:y}
    change('held',o)
    let f = o
    while (f && !canFocus(f)) f = f.parentElement
    focus(f,false)
    fire('pointerdown',o,more)
    for (let q = o; q; q = q.parentElement) if (q.holds!==undefined) { drag.taken = q; break }
  } else if (kind==='up') {
    const d = drag
    drag = null
    change('held',null)
    if (!d) return
    const to = d.taken ?? o ?? d.o
    fire('pointerup',to,more)
    if (d.taken) { d.taken.holds = undefined; fire('lostpointercapture',d.taken,more) }
    if (d.rolls) { d.rolls.goal3 = Math.max(0,Math.min(d.rolls.long3,d.rolls.scrolled+(d.speed ?? 0)*9)); return }
    let both = d.o
    while (both && !(o && both.contains(o))) both = both.parentElement
    if (both && !button) click(d.o.isConnected && d.o===o ? o : both,more)
    seek()
  }
}
export function click(o, more = {}) {
  if (!o.isConnected || o.closest('[inert]') || o.closest('button')?.has('disabled')) return
  fire('click',o,more)
  const box = o.get('type')==='checkbox' ? o : o.closest('label')?.querySelector('input')
  if (box?.isConnected && box.get('type')==='checkbox') { box.toggleAttribute('checked'); fire('input',box); fire('change',box) }
}

// --- Keys ----------------------------------------------------------------------------------------------------------------------

const canFocus = o => ['button','input'].includes(o.tag) && !o.has('disabled') || o.has('tabindex')
export function focus(o, keys) { world.keys = keys; if (world.focus!==o) { change('focus',o ?? null); if (o) fire('focusin',o) } else if (o) { touch(o); world.dirty.add(o) } }
// Answers if a page has used the key
export function press(key, back) {
  const r = [...roots].reverse().find(open), root = r?.o
  if (!root || r.id==='r0') return false
  const now = world.focus && root.contains(world.focus) ? world.focus : null
  if (key==='Tab') {
    const list = root.querySelectorAll('button,input,[tabindex]').filter(o => canFocus(o) && o.get('tabindex')!=='-1' && !o.closest('[hidden]') && !o.closest('[inert]') && o.box3?.s.seen && o.box3.w), i = list.indexOf(now)
    const next = list[(i+(back ? -1 : 1)+list.length)%list.length] ?? list[0]
    if (next) { focus(next,true); see(next) }
    return true
  }
  if ((key==='Enter' || key===' ') && now?.tag==='button') { click(now); return true }
  if (key===' ' && now?.get('type')==='checkbox') { click(now); return true }
  const dy = {ArrowDown:90,ArrowUp:-90,PageDown:world.height*.8,PageUp:-world.height*.8,Home:-1e6,End:1e6}[key]
  if (dy && now?.get('type')==='range') { const n = Math.max(0,Math.min(100,+now.get('value')+(dy<0 ? 1 : -1)*+(now.get('step') ?? 1))); now.attrs.set('value',String(n)); fire('input',now); return true }
  if (dy) { const o = roller(now ?? hit(world.width/2,world.height/2) ?? root,dy) ?? roller(root,dy); if (o) o.goal3 = Math.max(0,Math.min(o.long3,(o.goal3 ?? o.scrolled)+dy)); return true }
  return false
}
// Scrolls just as far as needed to see it
export function see(o) {
  const q = rect(o)
  for (let p = o.parentElement; p; p = p.parentElement) if (p.box3 && ['auto','scroll'].includes(p.box3.s.overY)) {
    const w = rect(p), low = q.y+q.h-(w.y+w.h)+14, high = q.y-w.y-14, move = low>0 ? Math.min(low,Math.max(high,0)) : high<0 ? high : 0
    if (move) p.goal3 = Math.max(0,p.scrolled+move)
    return
  }
}

// The rest of the page asks for these
Object.assign(world,{rect,see,look:o => focus(o,world.keys)})
