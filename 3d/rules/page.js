// A tiny page without a browser. The menus of the browser version write their HTML into it, exactly as they
// do online, and Godot builds its own pages out of what stands here. So both versions always say the same.
// Only what the game really uses is in here.
const TAU = Math.PI*2 // nothing may be imported here, because everything else starts after this file

const still = [0,0,0,0,1,1,0]
const single = new Set(['img','input','br','hr'])
const words = {nbsp:'\u00a0',amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"}
const plain = s => s.includes('&') ? s.replace(/&(\w+|#39);/g,(all, k) => words[k] ?? all) : s
const camel = k => k.replace(/-(\w)/g,(_, c) => c.toUpperCase()), snake = k => k.replace(/[A-Z]/g,c => '-'+c.toLowerCase())

let last = 0
export const world = {
  width:1600,height:780,density:1,touch:false,calm:false,lang:'de',full:false, // Godot says how large the window is
  orders:[], // what Godot should do next: sounds, saving, scrolling
  dirty:new Set(), // pages that have changed
  moves:new Set(), // everything that moves by itself right now
  byId:new Map(),
  rested:new Set(), // what has just come to rest
  over:null,held:null,focus:null,keys:false // the element below the mouse, the one that is pressed, the one that the keyboard is on
}
let version = 0 // goes up when elements come, go or change. Until then every search has the same answer.
const mark = (o, words) => { if (!words) version++; if (o.isConnected) world.dirty.add(o) }

// --- What a selector means -------------------------------------------------------------------------------

const known = new Map()
const nth = (text, n) => { if (text==='odd') return n%2===1; if (text==='even') return n%2===0; const m = /^([+-]?\d*)n\s*([+-]\s*\d+)?$/.exec(text); if (!m) return n===+text; const a = m[1]==='' || m[1]==='+' ? 1 : m[1]==='-' ? -1 : +m[1], b = +(m[2] ?? '0').replace(/\s/g,''), k = (n-b)/a; return Number.isInteger(k) && k>=0 }
const same = o => o.parentElement?.children.filter(c => c.tag===o.tag) ?? [o]
const states = {
  disabled:o => o.has('disabled'),empty:o => !o.childNodes.length,
  'last-child':o => o.parentElement?.children.at(-1)===o,'first-child':o => o.parentElement?.children[0]===o,'only-child':o => o.parentElement?.children.length===1,
  'first-of-type':o => same(o)[0]===o,'last-of-type':o => same(o).at(-1)===o,
  hover:o => !!world.over && o.contains(world.over),active:o => !!world.held && o.contains(world.held),'focus-visible':o => world.focus===o && world.keys,
  fullscreen:o => world.full && o.parentElement===body
}
const more = (a, b) => [0,1,2].map(i => a[i]+b[i]), most = list => list.reduce((a, b) => (a[0]-b[0] || a[1]-b[1] || a[2]-b[2])>=0 ? a : b,[0,0,0])
// Answers with one row of steps for every part between commas. A row also knows how strong it is (weight),
// if it means a thing before or after the element (pseudo), and what the element must have at least (keys).
export function parse(text) {
  if (known.has(text)) return known.get(text)
  let i = 0
  const list = []
  const inner = () => { let deep = 1, from = i; while (deep) { const c = text[i++]; if (c==='(') deep++; if (c===')') deep-- } return text.slice(from,i-1) }
  let steps, tests, link, keys
  const fresh = () => { steps = []; steps.weight = [0,0,0]; tests = []; link = ' '; keys = ['*'] }
  const close = () => { if (tests.length) { steps.push({link,tests}); steps.keys = keys } tests = []; keys = ['*'] }
  const add = (test, w, key) => { tests.push(test); steps.weight = more(steps.weight,w); if (key && keys[0]==='*') keys = key }
  fresh()
  while (text[i]===' ') i++
  while (i<text.length) {
    const c = text[i]
    if (c===',') { close(); list.push(steps); fresh(); i++; while (text[i]===' ') i++; continue }
    if (' >+~'.includes(c)) { close(); link = ' '; while (i<text.length && ' >+~'.includes(text[i])) { if (text[i]!==' ') link = text[i]; i++ } continue }
    if (c==='*') { tests.push(() => true); i++; continue }
    if (c==='[') { const end = text.indexOf(']',i), [k,v] = text.slice(i+1,end).split('='), want = v?.replace(/^["']|["']$/g,''); add(o => want===undefined ? o.has(k) : o.get(k)===want,[0,1,0],['['+k]); i = end+1; continue }
    const [, sign, name] = /^(\.|#|::?|)([\w-]+)/.exec(text.slice(i))
    i += sign.length+name.length
    if (sign==='.') add(o => o.classes().includes(name),[0,1,0],['.'+name])
    else if (sign==='#') add(o => o.get('id')===name,[1,0,0],['#'+name])
    else if (sign && ['before','after','placeholder'].includes(name)) { steps.pseudo = name; steps.weight = more(steps.weight,[0,0,1]); if (!tests.length) tests.push(() => true) }
    else if (sign && text[i]==='(') {
      i++
      const arg = inner()
      if (name==='nth-child') add(o => nth(arg,(o.parentElement?.children.indexOf(o) ?? 0)+1),[0,1,0])
      else if (name==='nth-of-type') add(o => nth(arg,same(o).indexOf(o)+1),[0,1,0])
      else if (name==='has') { const parts = parse(arg.replace(/^\s*>/,'')), direct = /^\s*>/.test(arg); add(o => direct ? o.children.some(k => fits(k,parts)) : inside(o,parts),most(parts.map(p => p.weight))) }
      else { const parts = parse(arg), is = name!=='not'; add(o => fits(o,parts)===is,most(parts.map(p => p.weight)),is && parts.every(p => p.keys[0]!=='*') ? parts.flatMap(p => p.keys) : undefined) }
    } else if (sign) add(states[name] ?? (() => false),[0,1,0])
    else add(o => o.tag===name,[0,0,1],[name])
  }
  close()
  list.push(steps)
  known.set(text,list)
  return list
}
const inside = (o, parts) => o.children.some(k => fits(k,parts) || inside(k,parts))
function chain(o, steps, at) {
  for (const t of steps[at].tests) if (!t(o)) return false
  if (!at) return true
  const {link} = steps[at], p = o.parentElement
  if (!p) return false
  if (link==='>') return chain(p,steps,at-1)
  if (link===' ') { for (let q = p; q; q = q.parentElement) if (chain(q,steps,at-1)) return true; return false }
  const row = p.children, i = row.indexOf(o)
  if (link==='+') return i>0 && chain(row[i-1],steps,at-1)
  return row.slice(0,i).some(q => chain(q,steps,at-1))
}
export const fitsOne = (o, steps) => steps.length>0 && chain(o,steps,steps.length-1)
export const fits = (o, list) => list.some(steps => fitsOne(o,steps))

// --- Elements ----------------------------------------------------------------------------------------------

export class Text {
  constructor(text) { this.text = text }
  get textContent() { return this.text }
  remove() { this.parentElement?.drop(this) }
}
export class Element {
  constructor(tag) {
    this.tag = tag
    this.id3 = ++last
    this.attrs = new Map()
    this.childNodes = []
    this.parentElement = null
    this.ears = {}
    this.scrolled = 0
    this.dataset = new Proxy({},{
      get:(_, k) => typeof k==='string' ? this.attrs.get('data-'+snake(k)) : undefined,
      set:(_, k, v) => { this.setAttribute('data-'+snake(k),v); return true },
      has:(_, k) => this.attrs.has('data-'+snake(k)),
      deleteProperty:(_, k) => { this.removeAttribute('data-'+snake(k)); return true }
    })
    const own = this, styles = {}
    this.styles = styles
    this.style = new Proxy(styles,{
      get:(_, k) => k==='setProperty' ? (n, v) => { if (styles[n]!==String(v)) { styles[n] = String(v); mark(own) } } : styles[k] ?? '',
      set:(_, k, v) => { if (styles[k]!==String(v)) { styles[k] = String(v); k==='transform' ? world.rested.add(own.id3) : mark(own) } return true }
    })
  }
  get tagName() { return this.tag.toUpperCase() }
  get isConnected() { let o = this; while (o.parentElement) o = o.parentElement; return o===body }
  get children() { return this.childNodes.filter(o => o instanceof Element) }
  get childElementCount() { return this.children.length }
  get firstChild() { return this.childNodes[0] ?? null }
  get lastChild() { return this.childNodes.at(-1) ?? null }
  // attributes
  has(k) { return this.attrs.has(k) }
  get(k) { return this.attrs.get(k) }
  classes() { const c = this.attrs.get('class'); return c ? c.split(/\s+/) : [] }
  getAttribute(k) { return this.attrs.get(k) ?? null }
  hasAttribute(k) { return this.attrs.has(k) }
  setAttribute(k, v) {
    v = String(v)
    if (k==='style') for (const s of v.split(';')) { const at = s.indexOf(':'); if (at>0) { const n = s.slice(0,at).trim(); this.styles[n.startsWith('--') ? n : camel(n)] = s.slice(at+1).trim() } }
    if (this.attrs.get(k)===v) return
    this.attrs.set(k,v)
    mark(this)
  }
  removeAttribute(k) { if (this.attrs.delete(k)) mark(this) }
  toggleAttribute(k, on = !this.attrs.has(k)) { if (on!==this.attrs.has(k)) on ? this.setAttribute(k,'') : this.removeAttribute(k); return on }
  get className() { return this.get('class') ?? '' }
  set className(v) { this.setAttribute('class',v) }
  // what stands in it
  drop(o) { const i = this.childNodes.indexOf(o); if (i>=0) { this.childNodes.splice(i,1); o.parentElement = null; mark(this) } }
  append(...list) { for (const o of list) { const n = typeof o==='string' ? new Text(o) : o; n.parentElement?.drop(n); n.parentElement = this; this.childNodes.push(n) } mark(this) }
  replaceChildren(...list) { for (const o of this.childNodes) o.parentElement = null; this.childNodes = []; this.append(...list) }
  remove() { this.parentElement?.drop(this) }
  get textContent() { return this.childNodes.map(o => o.textContent).join('') }
  set textContent(v) {
    v = String(v)
    if (this.childNodes.some(o => o instanceof Element)) return this.replaceChildren(...v ? [new Text(v)] : [])
    this.childNodes = v ? [new Text(v)] : []
    for (const o of this.childNodes) o.parentElement = this
    mark(this,true)
  }
  get innerHTML() { return this.childNodes.map(write).join('') }
  set innerHTML(v) { this.replaceChildren(...read(String(v))) }
  get outerHTML() { return write(this) }
  set outerHTML(v) { const p = this.parentElement, i = p.childNodes.indexOf(this), list = read(String(v)); this.parentElement = null; for (const o of list) o.parentElement = p; p.childNodes.splice(i,1,...list); mark(p) }
  insertAdjacentHTML(where, html) {
    const inside = where==='afterbegin' || where==='beforeend', p = inside ? this : this.parentElement, list = read(html)
    const at = where==='afterbegin' ? 0 : where==='beforeend' ? p.childNodes.length : p.childNodes.indexOf(this)+(where==='afterend')
    for (const o of list) o.parentElement = p
    p.childNodes.splice(at,0,...list)
    mark(p)
  }
  // looking for something
  matches(s) { return fits(this,parse(s)) }
  closest(s) { const list = parse(s); for (let o = this; o; o = o.parentElement) if (fits(o,list)) return o; return null }
  contains(o) { for (; o; o = o.parentElement) if (o===this) return true; return false }
  // Remembers what it has found until something changes
  seek(s, run) {
    const box = this.found ??= new Map(), old = box.get(s)
    if (old?.version===version) return old.answer
    const answer = run()
    if (box.size>60) box.clear()
    box.set(s,{version,answer})
    return answer
  }
  querySelectorAll(s) { return [...this.seek('all '+s,() => this.every(s))] }
  querySelector(s) { return this.seek(s,() => this.first(s)) }
  every(s) { const list = parse(s), out = []; (function walk(o) { for (const c of o.childNodes) if (c instanceof Element) { if (fits(c,list)) out.push(c); walk(c) } })(this); return out }
  first(s) { const list = parse(s); return (function walk(o) { for (const c of o.childNodes) if (c instanceof Element) { if (fits(c,list)) return c; const q = walk(c); if (q) return q } return null })(this) }
  // events
  addEventListener(type, run) { (this.ears[type] ??= []).push(run) }
  click() { fire('click',this) }
  focus() { world.orders.push(['focus',this.id3]) }
  setPointerCapture(id) { this.holds = id }
  hasPointerCapture(id) { return this.holds===id }
  // sizes: Godot lays out its pages by itself, so only the field and the map have one
  get box() { const own = world.sizes?.(this); return own ?? [world.width,world.height] }
  get clientWidth() { return this.box[0] }
  get clientHeight() { return this.box[1] }
  get offsetWidth() { return this.box[0] }
  get offsetHeight() { return this.box[1] }
  getBoundingClientRect() { const [width,height] = this.box; return {left:0,top:0,width,height,right:width,bottom:height} }
  get scrollTop() { return this.scrolled }
  set scrollTop(v) { if (v===this.scrolled) return; this.scrolled = v; world.orders.push(['scroll',this.id3,v]) }
  set scrollLeft(v) {}
  scrollIntoView() { world.orders.push(['see',this.id3]) }
  getContext() { return this.pen ??= {canvas:this,setTransform() {},clearRect() {},fillRect() {},strokeRect() {},fillText() {},beginPath() {},stroke() {},fill() {},moveTo() {},lineTo() {}} }
  requestFullscreen() { world.full = true; world.orders.push(['full',true]); fire('fullscreenchange',document); return Promise.resolve() }
  // moving
  animate(frames, time) { return new Move(this,frames,time) }
  getAnimations({subtree} = {}) { return [...world.moves].filter(m => m.o===this || subtree && this.contains(m.o)) }
}
for (const k of ['hidden','inert','disabled','checked']) Object.defineProperty(Element.prototype,k,{get() { return this.attrs.has(k) },set(v) { this.toggleAttribute(k,!!v) }})
for (const k of ['value','title','type','width','height']) Object.defineProperty(Element.prototype,k,{get() { return this.attrs.get(k) ?? '' },set(v) { this.setAttribute(k,v) }})
for (const k of ['tabIndex']) Object.defineProperty(Element.prototype,k,{set() {}})

// --- HTML ----------------------------------------------------------------------------------------------------

const cut = /<!--[^]*?-->|<\/([\w-]+)\s*>|<([\w-]+)((?:\s+[^\s=>/]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?|\s+)*)\s*(\/?)>|([^<]+|<)/g
function read(html) {
  const top = [], open = []
  const add = o => { const p = open.at(-1); if (p) { o.parentElement = p; p.childNodes.push(o) } else top.push(o) }
  for (const [,end,tag,rest,done,text] of html.matchAll(cut)) {
    if (text!==undefined) add(new Text(plain(text)))
    else if (end) { while (open.length && open.pop().tag!==end); }
    else if (tag) {
      const o = new Element(tag)
      for (const [,k,a,b,c] of rest.matchAll(/([^\s=>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) o.setAttribute(k,plain(a ?? b ?? c ?? ''))
      add(o)
      if (!done && !single.has(tag)) open.push(o)
    }
  }
  return top
}
const safe = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')
const write = o => {
  if (o instanceof Text) return safe(o.text)
  const all = [...o.attrs].filter(([k]) => k!=='style'), style = Object.entries(o.styles).map(([k,v]) => (k.startsWith('--') ? k : snake(k))+':'+v).join(';')
  if (style) all.push(['style',style])
  return `<${o.tag}${all.map(([k,v]) => v==='' ? ' '+k+'=""' : ` ${k}="${safe(v)}"`).join('')}>${single.has(o.tag) ? '' : o.childNodes.map(write).join('')+`</${o.tag}>`}`
}
// The page as a list for Godot: [number, name, classes, attributes, what stands in it]. A drawing stays one piece of text.
export function list(o) {
  if (o instanceof Text) return o.text
  world.byId.set(o.id3,o)
  const attrs = {}
  for (const [k,v] of o.attrs) if (k!=='class' && k!=='style') attrs[k] = v
  if (Object.keys(o.styles).length) attrs.style = {...o.styles}
  if (o.styles.transform) attrs.turn = turn(o.styles.transform)
  if (o.scrolled) attrs.scrolled = o.scrolled
  if (o.tag==='svg') return [o.id3,'svg',o.className,{...attrs,svg:write(o)},[]]
  return [o.id3,o.tag,o.className,attrs,o.childNodes.filter(c => !(c instanceof Text) || c.text.trim() || c.text.includes(' ') && o.childNodes.length>1).map(list)]
}

// --- Things that move by themselves ----------------------------------------------------------------------------

// A transform as: x and y in pixels, x and y as a share of its size, how large both ways, turned
function turn(text) {
  const out = [...still]
  if (!text || text==='none') return out
  for (const [,name,inside] of text.matchAll(/(\w+)\(([^)]*)\)/g)) {
    const n = inside.split(',').map(s => s.trim()), move = (s, at) => { if (s.endsWith('%')) out[at+2] += parseFloat(s)/100; else out[at] += parseFloat(s) }
    if (name==='translate' || name==='translate3d') { move(n[0],0); if (n[1]) move(n[1],1) }
    if (name==='translateX') move(n[0],0)
    if (name==='translateY') move(n[0],1)
    if (name==='scale') { out[4] *= +n[0]; out[5] *= +(n[1] ?? n[0]) }
    if (name==='scaleX') out[4] *= +n[0]
    if (name==='scaleY') out[5] *= +n[0]
    if (name==='rotate') out[6] += parseFloat(n[0])*TAU/360
  }
  return out
}
const named = {linear:[0,0,1,1],ease:[.25,.1,.25,1],'ease-in':[.42,0,1,1],'ease-out':[0,0,.58,1],'ease-in-out':[.42,0,.58,1]}
const curves = new Map()
function curve(text = 'linear') {
  if (curves.has(text)) return curves.get(text)
  const [a,b,c,d] = named[text] ?? /\(([^)]*)\)/.exec(text)[1].split(',').map(Number), at = (p, q, t) => 3*p*t*(1-t)**2+3*q*t*t*(1-t)+t**3
  const run = x => { if (x<=0) return 0; if (x>=1) return 1; let l = 0, r = 1; for (let i = 0; i<18; i++) { const m = (l+r)/2; if (at(a,c,m)<x) l = m; else r = m } return at(b,d,(l+r)/2) }
  curves.set(text,run)
  return run
}
class Move {
  constructor(o, frames, time) {
    this.o = o
    this.time = {delay:0,duration:0,iterations:1,fill:'none',easing:'linear',...typeof time==='number' ? {duration:time} : time}
    const n = frames.length
    this.frames = frames.map((f, i) => ({at:f.offset ?? (n>1 ? i/(n-1) : 1),turn:f.transform===undefined ? null : turn(f.transform),opacity:f.opacity===undefined ? null : +f.opacity,ease:f.easing}))
    if (frames[0]?.offset===undefined && frames[0]) this.frames[0].at = 0
    this.from = performance.now()
    this.finished = new Promise((yes, no) => { this.yes = yes; this.no = no })
    this.finished.catch(() => {})
    this.effect = {getTiming:() => this.time}
    world.moves.add(this)
  }
  // Answers [opacity, transform] for this moment, or nothing when it does not touch the element
  step(now) {
    const {delay,duration,fill} = this.time, t = (now-this.from-delay)/Math.max(1,duration), before = t<0
    if (before && fill!=='both' && fill!=='backwards') return undefined
    if (t>=1 && !this.over) { this.over = true; this.yes(this); this.onfinish?.() }
    if (t>=1 && fill!=='both' && fill!=='forwards') { world.moves.delete(this); return null }
    if (t>=1 && !this.o.isConnected) { world.moves.delete(this); return null }
    const p = curve(this.time.easing)(Math.min(1,Math.max(0,t))), mix = key => {
      const list = this.frames.filter(f => f[key]!==null)
      if (!list.length) return null
      let i = 0
      while (i<list.length-2 && p>=list[i+1].at) i++
      const a = list[i], b = list[i+1] ?? a, k = b.at>a.at ? curve(a.ease)(Math.min(1,Math.max(0,(p-a.at)/(b.at-a.at)))) : 1
      return key==='turn' ? a.turn.map((v, i) => v+(b.turn[i]-v)*k) : a.opacity+(b.opacity-a.opacity)*k
    }
    return [mix('opacity'),mix('turn')]
  }
  finish() { this.from = performance.now()-this.time.delay-this.time.duration; if (!this.over) { this.over = true; this.yes(this); this.onfinish?.() } }
  cancel() { world.moves.delete(this); world.rested.add(this.o.id3); if (!this.over) this.no(new Error('cancelled')) }
}
// What everything that moves looks like now: [number, opacity, x, y, share of x and y, size, size, turned]
export function moving() {
  const now = performance.now(), out = new Map(), rested = world.rested
  world.rested = new Set()
  for (const m of [...world.moves]) {
    const s = m.step(now), id = m.o.id3
    if (s===undefined) continue
    if (s===null) { rested.add(id); continue }
    const one = out.get(id) ?? [id,1,...turn(m.o.styles.transform)]
    if (s[0]!==null) one[1] = s[0]
    if (s[1]) one.splice(2,7,...s[1])
    out.set(id,one)
  }
  for (const id of rested) if (!out.has(id)) out.set(id,[id,1,...turn(world.byId.get(id)?.styles.transform)])
  return [...out.values()].map(r => r.map(n => Math.round(n*1000)/1000))
}

// --- The page and its window --------------------------------------------------------------------------------------

export const body = new Element('body')
export const document = {
  body,ears:{},hidden:false,fullscreenEnabled:true,pointerLockElement:null,
  get fullscreenElement() { return world.full ? body.children[0] : null },
  exitFullscreen() { world.full = false; world.orders.push(['full',false]); fire('fullscreenchange',document); return Promise.resolve() },
  createElement:tag => new Element(tag),
  querySelector:s => body.querySelector(s),
  querySelectorAll:s => body.querySelectorAll(s),
  addEventListener:Element.prototype.addEventListener
}
export const window = {ears:{},addEventListener:Element.prototype.addEventListener,get localStorage() { return localStorage }}
export const matchMedia = q => {
  const {width,touch,calm} = world, [,least] = /min-width:(\d+)/.exec(q) ?? [], [,most] = /max-width:(\d+)/.exec(q) ?? []
  return {get matches() { return q.includes('coarse') ? world.touch : q.includes('reduced-motion') ? world.calm : q.includes('hover') ? !world.touch : (!least || world.width>=+least) && (!most || world.width<=+most) }}
}
export const location = {reload() { world.orders.push(['renew']) }}
export class URL { constructor(path) { this.href = path } }
const store = {}
export const localStorage = {
  getItem:k => k in store ? store[k] : null,
  setItem(k, v) { v = String(v); if (store[k]!==v) { store[k] = v; world.orders.push(['keep',k,v]) } },
  removeItem(k) { delete store[k]; world.orders.push(['keep',k,null]) }
}
export const fillStore = all => Object.assign(store,all)

let frames = new Map(), timers = new Map(), ticket = 0
export const requestAnimationFrame = run => { frames.set(++ticket,run); return ticket }
export const cancelAnimationFrame = id => { frames.delete(id) }
export const setTimeout = (run, wait = 0, ...more) => { timers.set(++ticket,{at:performance.now()+wait,run:() => run(...more)}); return ticket }
export const clearTimeout = id => { timers.delete(id) }
// One picture: everything that has waited for it
export function beat() {
  const now = performance.now(), list = frames
  frames = new Map()
  for (const [id,t] of [...timers]) if (t.at<=now && timers.delete(id)) t.run()
  for (const run of list.values()) run(now)
}

// Something happens to an element and to everything around it, up to the window
export function fire(type, o, more = {}) {
  let stop = false
  const e = {type,target:o,button:0,pointerType:'mouse',pointerId:1,clientX:0,clientY:0,preventDefault() {},stopPropagation() { stop = true },stopImmediatePropagation() { stop = true },...more}
  const run = x => { x['on'+type]?.(e); for (const f of [...x.ears?.[type] ?? []]) { if (stop) return; f(e) } }
  if (o===document || o===window) { run(o); return }
  for (let x = o; x && !stop; x = x.parentElement) run(x)
  if (!stop) run(document)
  if (!stop) run(window)
}
