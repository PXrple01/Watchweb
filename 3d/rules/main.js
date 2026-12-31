// What Godot talks to. ask(name, values) answers with JSON, numbers holds the strokes of the picture.
// The page of the browser version runs behind it without a change: index.js and everything it needs.
import { openArena } from '../../phase-shift/index.js'
import { places } from '../../phase-shift/places.js'
import { beat, body, document, fillStore, fire, list, moving, window, world } from './page.js'
import { loudness } from './noise.js'
import { main, shown, tilt } from './picture.js'

const field = () => world.width>=world.height ? [960,570] : [570,960] // a phone that stands upright gets an upright field
// Only what the game measures
world.sizes = o => {
  const c = o.classes()
  if (o.tag==='canvas') return o.closest('.phase-field') ? field() : o.closest('.phase-life') ? [400,34] : [400,225]
  if (c.includes('phase-road')) return [world.width,world.height-64]
  if (c.includes('phase-hint')) return [264,96]
  if (c.includes('phase-pot')) return [520,200]
  if (o.tag==='footer') return [world.width,84]
  if (o.tag==='article' || o.tag==='aside' || c.includes('phase-ties')) return [0,0]
}
// The frame of the game never changes, so everything in it has to be found only once
const kept = new Map()
const find = s => { let o = kept.get(s); if (!o?.isConnected) kept.set(s,o = body.querySelector(s)); return o }
const round = n => Math.round(n*1000)/1000
const scale = (o, axis) => Number(/\(([\d.]+)/.exec(o?.styles.transform ?? '')?.[1] ?? 1)
let over = null, buttons = null

// Everything around the fight that is not a menu: the same words as in the browser
function hud() {
  const g = shown.g, wrap = find('.phase-wrap')
  if (!g || !wrap) return null
  const text = s => find(s)?.textContent ?? '', note = find('.phase-note'), film = find('.phase-film'), strip = find('.phase-strip')
  return {away:wrap.has('data-away'),drill:body.children[0].has('data-drill'),calm:!!g.calm,wave:text('[data-hud=wave]'),pace:scale(find('.phase-pace u')),fast:text('[data-hud=pace]'),rank:find('.phase-rank').firstChild?.textContent ?? '',score:text('[data-hud=score]'),
    life:text('[data-hud=life]'),level:g.hero.level,part:round(g.xp()%1),
    note:note.has('data-on') ? note.textContent : '',gift:note.has('data-gift'),
    film:film.has('data-on') ? film.querySelectorAll('small,b,em').map(o => o.textContent) : null,foe:film.has('data-foe'),two:film.has('data-two'),
    strip:strip.has('data-on'),low:strip.has('data-low'),hero:g.kit.id,colour:g.kit.c,
    keys:(buttons ??= body.querySelectorAll('[data-skill]').map(o => [o,o.dataset.skill,o.querySelector('i'),o.querySelector('span')])).map(([o,k,rest,span]) => o.hidden ? {k,hidden:true} : {k,hidden:false,image:/items\/([\w-]+)\.webp/.exec(o.styles.backgroundImage ?? '')?.[1] ?? '',rest:scale(rest),text:span.textContent,rank:o.get('data-rank') ?? ''})}
}
// The pages that Godot builds, and only what has changed on them
function changes() {
  const list3 = [...world.dirty].filter(o => o.isConnected && o.closest('.phase-cover,.phase-shop,.phase-bag'))
  world.dirty.clear()
  const top = list3.filter(o => !list3.some(p => p!==o && p.contains(o))), drawing = o => o.closest('svg') ?? o
  return [...new Set(top.map(drawing))].map(o => list(o))
}

const acts = {
  // The first call: what has been saved, the language and how large the window is
  open({store = {}, lang = 'de', ...more}) {
    fillStore(store)
    Object.assign(world,more)
    openArena(lang)
    return {tilt,places:places.map(({id,glow,edge}) => ({id,glow,edge}))}
  },
  frame() {
    const old = shown.now
    shown.now = null
    beat()
    const scene = shown.now, small = {}
    if (!scene) shown.now = old
    else for (const k of ['ground','air']) rows[k] = main[k].row.subarray(0,cap(main[k].n)*20)
    for (const [o,s] of [...shown.small]) {
      if (!o.isConnected) { shown.small.delete(o); delete rows[o.id3+'ground']; delete rows[o.id3+'air']; continue }
      if (!s.now) continue
      small[o.id3] = {...s.now,ground:s.ground.n,air:s.air.n}
      s.now = null
      for (const k of ['ground','air']) rows[o.id3+k] = s[k].row.subarray(0,cap(s[k].n)*20)
    }
    const orders = world.orders.splice(0)
    return {scene:scene && {...scene,ground:main.ground.n,air:main.air.n,size:main.size},small,hud:hud(),pages:changes(),moves:moving(),orders,loud:loudness(),mode:mode()}
  },
  size({width, height, touch, calm}) {
    Object.assign(world,{width,height,touch,calm})
    fire('resize',window)
  },
  // --- The field: places are in the units of the rules ---
  aim({x, y}) { fire('pointermove',canvas(),{clientX:x,clientY:y}) },
  down({x, y, button, touch}) { fire('pointerdown',canvas(),{clientX:x,clientY:y,button,pointerType:touch ? 'touch' : 'mouse'}) },
  up({x, y, button, touch}) { fire('pointerup',canvas(),{clientX:x,clientY:y,button,pointerType:touch ? 'touch' : 'mouse'}) },
  key({key, code, down}) { fire(down ? 'keydown' : 'keyup',body.children[0],{key,code}) },
  // --- Pages ---
  over({id}) {
    const next = world.byId.get(id) ?? null
    if (next===over) return
    if (over?.isConnected) fire('pointerout',over,{relatedTarget:next})
    if (over?.isConnected && !next) for (let o = over; o; o = o.parentElement) o.onpointerleave?.({pointerType:'mouse',target:o})
    over = next
    if (next) fire('pointerover',next,{})
  },
  click({id, touch}) {
    const o = world.byId.get(id)
    if (!o?.isConnected || o.closest('[inert]')) return
    const more = {pointerType:touch ? 'touch' : 'mouse'}
    fire('pointerdown',o,more); fire('pointerup',o,more)
    if (o.isConnected && !o.closest('button')?.has('disabled')) fire('click',o,more)
  },
  skill({key, down, x, y, dx, dy}) { // the buttons for fingers: a tap, or pull to aim
    const o = find(`[data-skill=${key}]`), at = {clientX:x,clientY:y,pointerType:'touch',pointerId:7}
    fire(down ? 'pointerdown' : 'pointerup',o,at)
  },
  pull({key, x, y}) { fire('pointermove',find(`[data-skill=${key}]`),{clientX:x,clientY:y,pointerType:'touch',pointerId:7}) },
  input({id, value, done}) {
    const o = world.byId.get(id)
    if (!o?.isConnected) return
    if (o.get('type')==='checkbox') o.checked = value
    else o.attrs.set('value',String(value))
    fire('input',o)
    if (done) fire('change',o)
  },
  scroll({id, value}) { const o = world.byId.get(id); if (o) o.scrolled = value },
  // For checks: clicks the first one of these that is there
  press({find}) { for (const f of find) for (const o of body.querySelectorAll(f)) if (!o.closest('[hidden]') && !o.closest('[inert]') && !o.has('disabled')) { acts.click({id:o.id3}); return f } return '' },
  pause() { find('[data-act=pause]')?.click() },
  blur() { fire('blur',window) },
  leave() { fire('pagehide',window) }
}
const canvas = () => find('.phase-field canvas')
const cap = n => { let c = 64; while (c<n) c *= 2; return Math.min(c,4096) }
const mode = () => find('.phase-shop')?.hidden===false && find('.phase-cover')?.hidden!==false ? 'shop' : find('.phase-cover')?.hidden===false ? find('.phase-cover').dataset.stage : 'play'
const rows = {ground:new Float32Array(0),air:new Float32Array(0)}

globalThis.phase3d = {numbers:rows,
  bytes(name) { const r = rows[name]; return new Uint8Array(r.buffer,r.byteOffset,r.byteLength) }, // for a web page
  ask(name, values) { return JSON.stringify(acts[name](JSON.parse(values || '{}')) ?? null) }}
