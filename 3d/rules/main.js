// What Godot talks to. ask(name, values) answers with JSON, numbers holds the strokes of the picture.
// The page of the browser version runs behind it without a change: index.js and everything it needs.
import { openArena } from '../../phase-shift/index.js'
import { placeOf, places } from '../../phase-shift/places.js'
import { symbol } from '../../phase-shift/view.js'
import { board } from '../../phase-shift/board.js'
import { beat, body, document, fillStore, fire, localStorage, peek, window, world } from './page.js'
import { locker, lockerOpen, lockerKey } from './locker.js'
import { loudness } from './noise.js'
import { main, shown, tilt } from './picture.js'
import { click, hit, pointer, press, see, soon, update, wheel } from './view.js'

const field = () => world.width>=world.height ? [960,570] : [570,960] // a phone that stands upright gets an upright field
world.sizes = o => o.tag==='canvas' && o.closest('.phase-field') ? field() : null
// The frame of the game never changes, so everything in it has to be found only once
const kept = new Map()
const find = s => { let o = kept.get(s); if (!o?.isConnected) kept.set(s,o = body.querySelector(s)); return o }
// The life bar below the field: a list of boxes, and only when it is different
function gauge() {
  const o = find('.phase-life canvas'), pen = o?.pen
  if (!pen?.fresh) return null
  pen.fresh = false
  return {id:o.id3,rects:pen.rects.map(r => r.map(n => typeof n==='number' ? Math.round(n*100)/100 : n))}
}

// The installed game needs a way out, because there is no window around it in fullscreen
let own = false
function leaving() {
  const bar = own && body.querySelector('.phase-home .phase-more,.phase-halt .phase-tools')
  if (!bar || bar.querySelector('[data-act=leave]')) return
  const o = document.createElement('button')
  o.setAttribute('data-act','leave')
  o.setAttribute('class','phase-word')
  o.innerHTML = `${symbol('close')}<span>${world.lang==='de' ? 'Schließen' : 'Close'}</span>`
  o.onclick = () => { world.orders.push(['quit']) }
  bar.append(o)
}
// How many pictures a second there are, in the bar above the fight. A switch in the settings hides it.
const COUNT = 'phase-shift.fps', counts = () => localStorage.getItem(COUNT)!=='off'
function counter() {
  const head = body.querySelector('.phase-pace')
  if (head && !body.querySelector('.phase-fps')) {
    const o = document.createElement('small')
    o.setAttribute('class','phase-fps')
    o.hidden = !counts()
    const row = head.parentElement
    row.append(...row.childNodes.flatMap(c => c===head ? [c,o] : [c]))
  }
  const box = body.querySelector('.phase-more')
  if (!box || box.querySelector('[data-act=fps]')) return
  const b = document.createElement('button')
  b.setAttribute('data-act','fps')
  b.setAttribute('class','phase-word phase-flip')
  b.setAttribute('aria-pressed',String(counts()))
  b.innerHTML = `<i><u></u></i><span>${world.lang==='de' ? 'FPS anzeigen' : 'Show FPS'}</span>`
  b.onclick = () => {
    localStorage.setItem(COUNT,counts() ? 'off' : 'on')
    b.setAttribute('aria-pressed',String(counts()))
    body.querySelector('.phase-fps').hidden = !counts()
  }
  box.append(b)
}

// Where a menu takes place: the land of the run that waits, and the moon in the sky.
// scene: what stands behind a page that covers the fight. soft: only the land, far away and out of focus. Without it nothing is drawn there.
// still: the fight you have left, far out of focus.
// map: the board with the rooms, see table()
// shop: you beside the six stands. The page says where they are, as parts of the window: x and y of the middle of the plate, how wide.
// foot: on the start menu, where the figure stands and how high it is · night: where the moon is and how large, behind your rank
let seen = null, before = null, at = 0, stamp = 0 // before: the page it was for · at: how far it was rolled · stamp: grows with everything that changes on it
let stood = 0 // for how many pictures a boss has been entering
function stage(now, dirty) {
  if (now==='play') return seen = null
  const page = now==='shop' ? find('.phase-shop').children[0] : null, down = page ? page.parentElement.scrollTop : 0
  const fresh = (page ?? find('.phase-cover')).stamp3
  if (seen && !dirty && before===page && at===down && stamp===fresh) { if (seen.map) seen.map = table(page,seen.map); return seen }
  before = page
  at = down
  stamp = fresh
  const o = find('.phase-cover'), lobby = o.dataset.stage==='start' && (!page || page.matches('.phase-book'))
  const scene = !page ? o.dataset.stage==='start' ? 'menu' : 'still' : page.matches('.phase-shelf') ? 'shop' : page.matches('.phase-chart') ? 'map' : page.matches('.phase-scene') ? 'soft' : ''
  if (scene==='menu') land()
  const on = [...o.querySelectorAll('[data-moon]')].findIndex(b => b.get('aria-pressed')==='true'), {sky,wave} = o.dataset
  return seen = {scene,shelf:scene==='shop' ? shelf(page) : null,map:scene==='map' ? table(page) : null,foot,night,moon:on>=0 ? on : +sky || 0,place:lobby ? +wave ? placeOf(+wave).id : 'dusk' : page && find('.phase-shop').dataset.place || null}
}
let foot = [.7,.41], night = [.784,.2,.2] // they stay where they are while the locker is open
function land() {
  const W = world.width, H = world.height, me = find('.phase-cover .phase-stand').getBoundingClientRect(), o = find('.phase-cover .phase-medal').getBoundingClientRect()
  if (lockerOpen()) { if (W>H) night = [.655,.235,.125]; return } // in the locker it moves out from behind the pane
  if (!o.width || !me.width) return
  foot = [me.bottom/H,me.height/H]
  night = [(o.x+o.width/2)/W,(o.y+o.height*.34)/H,Math.max(o.height*.47,o.width*.5)/H]
}
function shelf(page) {
  const W = world.width, H = world.height, me = page.querySelector('.phase-body'), {x,y,width,height} = me.getBoundingClientRect()
  return {me:[me.get('data-hero'),(x+width/2)/W,(y+height)/H,height/H,+me.get('data-size')],
    stands:page.querySelectorAll('.phase-block').map(o => { const r = o.getBoundingClientRect(); return [(r.x+r.width/2)/W,(r.y+r.height*.38)/H,r.width/W,o.closest('[data-on]') ? 1 : 0] })}
}
// The board of the map. What stands on it is written on the page: where on the ground, what it is and how it looks.
// size: of the field · look: for the camera, see lens() in board.js · me: who you are, and where on the ground
// old: what it was a moment ago, if the page is still the same · rooms: [x, z, look, large, picked, who stands there, how far it has come up, the sign on it, its colour, looked at] · ways: [x, z, x, z, look, how far]
function table(page, old) {
  const road = page.querySelector('.phase-road'), plan = road.children[0], r = road.getBoundingClientRect(), tall = world.height>world.width, one = board(r.width,r.height,tall)
  const shift = peek(plan)[1], walker = plan.children.at(-1), step = peek(walker)[1], me = one.under(step[0],step[1]), up = o => Math.round(peek(o)[0]*100)/100, moved = page.has('data-flight')
  const look = one.lens([r.x,r.y,world.width,world.height],[shift[0],shift[1],shift[4]])
  if (old && !moved && !old.moved) return {...old,look,me:[old.me[0],...me]}
  const rooms = plan.children.filter(o => o.has('data-spot')).map(o => [...o.dataset.spot.split(',').map(Number),o.dataset.look,o.has('data-big') ? 1 : 0,o.get('aria-pressed')==='true' ? 1 : 0,o.classes().includes('strange') ? '?' : o.dataset.who ?? '',moved ? up(o) : 1,o.dataset.icon ?? '',o.classes()[0] ?? '',o.has('data-told') ? 1 : 0])
  const ways = plan.querySelectorAll('line').filter(o => o.has('data-road')).map(o => [...o.dataset.road.split(',').map(Number),o.has('data-on') ? 'on' : o.dataset.look,moved ? up(o) : 1])
  return {size:field(),look,me:[walker.dataset.hero,...me],rooms,ways,moved}
}
// The time of the game
let steered = false // only in checks
function pass(by) { const at = (performance.now3 ?? performance.now())+by; performance.now3 = at; performance.now = () => performance.now3 }
const acts = {
  // The first call: what has been saved, the language and how large the window is
  open({store = {}, lang = 'de', ...more}) {
    fillStore(store)
    Object.assign(world,more,{lang})
    openArena(lang)
    own = !!more.own
    return {tilt,places:places.map(({id,glow,edge}) => ({id,glow,edge}))}
  },
  // by: how long the last picture was, in milliseconds. Godot evens it out to fit the screen, so every move has the same size.
  frame({by} = {}) {
    if (by && !steered) pass(by)
    const old = shown.now
    shown.now = null
    beat()
    // Everything else steps aside for the entrance of a boss. Bars and name wait until the page stands, so that they can come in softly.
    const film = find('.phase-film')?.has('data-on') ?? false, page = body.children[0]
    stood = film && mode()==='play' ? stood+1 : 0
    for (const [k,on] of [['data-film',film],['data-title',stood>2],['data-entry',find('.phase-entry')?.has('data-on') ?? false]]) if (on!==page.has(k)) page.toggleAttribute(k,on)
    const scene = shown.now, small = {}
    if (!scene) shown.now = old
    else for (const k of ['ground','air']) rows[k] = main[k].row.subarray(0,cap(main[k].n)*20)
    for (const [o,s] of [...shown.small]) {
      if (!o.isConnected) { shown.small.delete(o); delete rows[o.id3+'ground']; delete rows[o.id3+'air']; continue }
      if (!s.now) continue
      small[o.id3] = {...s.now,ground:s.ground.n,air:s.air.n,size:s.size}
      s.now = null
      for (const k of ['ground','air']) rows[o.id3+k] = s[k].row.subarray(0,cap(s[k].n)*20)
    }
    if (world.dirty.size) { counter(); leaving() }
    const now = mode(), team = now==='start' ? locker() : locker() && null, dirty = world.dirty.size, pages = update(now==='play'), behind = stage(now,dirty), orders = world.orders.splice(0)
    return {scene:scene && {...scene,ground:main.ground.n,air:main.air.n,size:main.size},small,pages,gauge:gauge(),orders,loud:loudness(),mode:now,stage:behind,team}
  },
  size({width, height, touch, calm, sharp}) {
    Object.assign(world,{width,height,touch,calm,sharp})
    fire('resize',window)
  },
  // Twice a second Godot says how many pictures there are
  fps({n}) { const o = find('.phase-fps'); if (o && !o.hidden && mode()==='play') o.textContent = n+' FPS' },
  // Only for checks: from now on time passes in steps, no matter how fast the pictures are
  clock({by}) { steered = true; pass(by) },
  // --- Mouse and fingers. x, y: on the window · fx, fy: on the field, in the units of the rules ---
  aim({fx, fy}) { fire('pointermove',canvas(),{clientX:fx,clientY:fy}) },
  point(e) {
    if (mode()==='play' && e.kind!=='leave') {
      const o = grab ? grab : hit(e.x,e.y)
      if (e.kind==='down') grab = o && o.closest('button') ? o : canvas()
      const on = grab ?? canvas(), more = {clientX:e.fx,clientY:e.fy,button:e.button ?? 0,pointerType:e.touch ? 'touch' : 'mouse',pointerId:e.touch ? 7 : 1}
      if (on===canvas()) { fire({down:'pointerdown',up:'pointerup',move:'pointermove'}[e.kind],on,more); if (e.kind==='up') grab = null; return }
      if (e.kind==='up') grab = null
      if (on.closest('[data-skill]')) { soon(); fire({down:'pointerdown',up:'pointerup',move:'pointermove'}[e.kind],on,{...more,clientX:e.touch ? e.x : e.fx,clientY:e.touch ? e.y : e.fy}); return }
    }
    pointer(e)
  },
  wheel({x, y, by}) { wheel(x,y,by) },
  key({key, code, down, back}) {
    if (down && lockerKey(key)) return
    if (down && press(key,back)) return
    fire(down ? 'keydown' : 'keyup',world.focus?.isConnected ? world.focus : body.children[0],{key,code})
  },
  input({id, value}) {
    const o = find3(id)
    if (!o) return
    o.attrs.set('value',String(value))
    fire('input',o)
  },
  // For checks: clicks the first one of these that is there
  press({find}) { for (const f of find) for (const o of body.querySelectorAll(f)) if (!o.closest('[hidden]') && !o.closest('[inert]') && !o.has('disabled')) { click(o); return f } return '' },
  full() { world.full ? document.exitFullscreen() : body.children[0].requestFullscreen() },
  pause() { find('[data-act=pause]')?.click() },
  blur() { fire('blur',window) },
  leave() { fire('pagehide',window) }
}
let grab = null // what a finger or the mouse holds on to while you fight
const find3 = id => body.querySelectorAll('input').find(o => o.id3===id)
const canvas = () => find('.phase-field canvas')
const cap = n => { let c = 64; while (c<n) c *= 2; return Math.min(c,4096) }
const mode = () => find('.phase-shop')?.hidden===false && find('.phase-cover')?.hidden!==false ? 'shop' : find('.phase-cover')?.hidden===false ? find('.phase-cover').dataset.stage : 'play'
const rows = {ground:new Float32Array(0),air:new Float32Array(0)}

globalThis.phase3d = {numbers:rows,
  bytes(name) { const r = rows[name]; return new Uint8Array(r.buffer,r.byteOffset,r.byteLength) }, // for a web page
  ask(name, values) { return JSON.stringify(acts[name](JSON.parse(values || '{}')) ?? null) }}
