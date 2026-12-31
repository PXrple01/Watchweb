// Made by 3d/build.mjs out of phase-shift/ and 3d/rules/. Do not change it here.
;(() => {
const modules = {}
const define = (name, run) => { modules[name] = {run,out:{},state:0,wait:[]} }
const $need = (name, take) => {
  const m = modules[name]
  if (!m.state) { m.state = 1; m.run($need,m.out); m.state = 2; for (const f of m.wait.splice(0)) f(m.out) }
  if (take) m.state===2 ? take(m.out) : m.wait.push(take)
  return m.out
}
if (typeof Intl==='undefined') Number.prototype.toLocaleString = function(lang = 'de-DE', {minimumFractionDigits:low = 0, maximumFractionDigits:high = Math.max(3,low)} = {}) {
  if (!Number.isFinite(+this)) return +this!==+this ? 'NaN' : this<0 ? '-\u221e' : '\u221e'
  let [whole,part = ''] = Math.abs(this).toFixed(high).split('.')
  while (part.length>low && part.endsWith('0')) part = part.slice(0,-1)
  const de = lang.startsWith('de'), some = +whole || /[1-9]/.test(part)
  return (this<0 && some ? '-' : '')+whole.replace(/\B(?=(\d{3})+$)/g,de ? '.' : ',')+(part ? (de ? ',' : '.')+part : '')
}
define('rules/page.js',($need, $out) => {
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
const world = {
  width:1600,height:780,density:1,touch:false,calm:false,lang:'de',full:false, // Godot says how large the window is
  orders:[], // what Godot should do next: sounds, saving, scrolling
  dirty:new Set(), // pages that have changed
  moves:new Set(), // everything that moves by itself right now
  byId:new Map(),
  rested:new Set() // what has just come to rest
}
let version = 0 // goes up when elements come, go or change. Until then every search has the same answer.
const mark = (o, words) => { if (!words) version++; if (o.isConnected) world.dirty.add(o) }

// --- What a selector means -------------------------------------------------------------------------------

const known = new Map()
function parse(text) {
  if (known.has(text)) return known.get(text)
  let i = 0
  const list = []
  const inner = () => { let deep = 1, from = i; while (deep) { const c = text[i++]; if (c==='(') deep++; if (c===')') deep-- } return text.slice(from,i-1) }
  let steps = [], tests = [], link = ' '
  const close = () => { if (tests.length) steps.push({link,tests}); tests = [] }
  while (i<text.length) {
    const c = text[i]
    if (c===',') { close(); list.push(steps); steps = []; link = ' '; i++; while (text[i]===' ') i++; continue }
    if (c===' ' || c==='>') { close(); link = ' '; while (text[i]===' ' || text[i]==='>') { if (text[i]==='>') link = '>'; i++ } continue }
    if (c==='*') { tests.push(() => true); i++; continue }
    if (c==='[') { const end = text.indexOf(']',i), [k,v] = text.slice(i+1,end).split('='); const want = v?.replace(/^["']|["']$/g,''); tests.push(o => want===undefined ? o.has(k) : o.get(k)===want); i = end+1; continue }
    const [, sign, name] = /^([.#:]?)([\w-]+)/.exec(text.slice(i))
    i += sign.length+name.length
    if (sign==='.') tests.push(o => o.classes().includes(name))
    else if (sign==='#') tests.push(o => o.get('id')===name)
    else if (sign===':') {
      if (text[i]==='(') { i++; const part = parse(inner()); tests.push(name==='not' ? o => !fits(o,part) : o => fits(o,part)) }
      else tests.push({disabled:o => o.has('disabled'),empty:o => !o.childNodes.length,'last-child':o => o.parentElement?.children.at(-1)===o,'first-child':o => o.parentElement?.children[0]===o}[name] ?? (() => false))
    } else tests.push(o => o.tag===name)
  }
  close()
  list.push(steps)
  known.set(text,list)
  return list
}
function fits(o, list) {
  const chain = (o, steps, at) => {
    if (!steps[at].tests.every(t => t(o))) return false
    if (!at) return true
    if (steps[at].link==='>') return !!o.parentElement && chain(o.parentElement,steps,at-1)
    for (let p = o.parentElement; p; p = p.parentElement) if (chain(p,steps,at-1)) return true
    return false
  }
  return list.some(steps => steps.length && chain(o,steps,steps.length-1))
}

// --- Elements ----------------------------------------------------------------------------------------------

class Text {
  constructor(text) { this.text = text }
  get textContent() { return this.text }
  remove() { this.parentElement?.drop(this) }
}
class Element {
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
function list(o) {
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
function moving() {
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

const body = new Element('body')
const document = {
  body,ears:{},hidden:false,fullscreenEnabled:true,pointerLockElement:null,
  get fullscreenElement() { return world.full ? body.children[0] : null },
  exitFullscreen() { world.full = false; world.orders.push(['full',false]); fire('fullscreenchange',document); return Promise.resolve() },
  createElement:tag => new Element(tag),
  querySelector:s => body.querySelector(s),
  querySelectorAll:s => body.querySelectorAll(s),
  addEventListener:Element.prototype.addEventListener
}
const window = {ears:{},addEventListener:Element.prototype.addEventListener,get localStorage() { return localStorage }}
const matchMedia = q => {
  const {width,touch,calm} = world, [,least] = /min-width:(\d+)/.exec(q) ?? [], [,most] = /max-width:(\d+)/.exec(q) ?? []
  return {get matches() { return q.includes('coarse') ? world.touch : q.includes('reduced-motion') ? world.calm : q.includes('hover') ? !world.touch : (!least || world.width>=+least) && (!most || world.width<=+most) }}
}
const location = {reload() { world.orders.push(['renew']) }}
class URL { constructor(path) { this.href = path } }
const store = {}
const localStorage = {
  getItem:k => k in store ? store[k] : null,
  setItem(k, v) { v = String(v); if (store[k]!==v) { store[k] = v; world.orders.push(['keep',k,v]) } },
  removeItem(k) { delete store[k]; world.orders.push(['keep',k,null]) }
}
const fillStore = all => Object.assign(store,all)

let frames = new Map(), timers = new Map(), ticket = 0
const requestAnimationFrame = run => { frames.set(++ticket,run); return ticket }
const cancelAnimationFrame = id => { frames.delete(id) }
const setTimeout = (run, wait = 0, ...more) => { timers.set(++ticket,{at:performance.now()+wait,run:() => run(...more)}); return ticket }
const clearTimeout = id => { timers.delete(id) }
// One picture: everything that has waited for it
function beat() {
  const now = performance.now(), list = frames
  frames = new Map()
  for (const [id,t] of [...timers]) if (t.at<=now && timers.delete(id)) t.run()
  for (const run of list.values()) run(now)
}

// Something happens to an element and to everything around it, up to the window
function fire(type, o, more = {}) {
  let stop = false
  const e = {type,target:o,button:0,pointerType:'mouse',pointerId:1,clientX:0,clientY:0,preventDefault() {},stopPropagation() { stop = true },stopImmediatePropagation() { stop = true },...more}
  const run = x => { x['on'+type]?.(e); for (const f of [...x.ears?.[type] ?? []]) { if (stop) return; f(e) } }
  if (o===document || o===window) { run(o); return }
  for (let x = o; x && !stop; x = x.parentElement) run(x)
  if (!stop) run(document)
  if (!stop) run(window)
}

Object.assign($out,{world,list,moving,body,document,window,matchMedia,location,URL,localStorage,fillStore,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout,beat,fire})
})
const {document,window,matchMedia,location,URL,localStorage,requestAnimationFrame,cancelAnimationFrame,setTimeout,clearTimeout} = $need('rules/page.js'), devicePixelRatio = 1, innerWidth = 1e9, innerHeight = 1e9
define('phase-shift/math.js',($need, $out) => {
// Small helpers for points and angles. A point is anything with x and y.
const TAU = Math.PI*2
const clamp = (x, a, b) => Math.max(a,Math.min(x,b))
const dist = (a, b) => Math.hypot(a.x-b.x,a.y-b.y)
const angle = (a, b) => Math.atan2(b.y-a.y,b.x-a.x)
const wrap = a => Math.atan2(Math.sin(a),Math.cos(a))
const ahead = (p, a, d) => ({x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d})
// Is the point c closer than r to the line from a to b?
function near(a, b, c, r) {
  const x = b.x-a.x, y = b.y-a.y, t = clamp(((c.x-a.x)*x+(c.y-a.y)*y)/(x*x+y*y || 1),0,1)
  return Math.hypot(c.x-a.x-t*x,c.y-a.y-t*y)<r
}
function shuffle(list, random = Math.random) {
  const all = [...list]
  for (let i = all.length-1; i>0; i--) {
    const j = Math.floor(random()*(i+1))
    ;[all[i],all[j]] = [all[j],all[i]]
  }
  return all
}

// Cooldown points add up like ability haste in League. This is how much time they save, in percent.
const cooldown = n => Math.round(100*n/(100+n))

Object.assign($out,{TAU,clamp,dist,angle,wrap,ahead,near,shuffle,cooldown})
})
define('phase-shift/craft.js',($need, $out) => {
// How an item is written down, and small helpers for what it does. The items are in items.js, small.js
// and large.js.
//
// One row: id, German name, English name, price, values, what it is made of (short names of parts or the
// ids of other items), German text, English text, what it does. In there b is the item in your bag. It
// keeps its own counters, mostly b.n and b.t. Everything in b is stored with the run, so never put an
// enemy in there.
//
// When game.js calls them:
// stat, more, turn: when the values are added up · tick: always · wave, clear: start and end of a wave
// aim: more chance for a crit · shot: an attack flies off · strong: factor for it · hit: it has landed
// cast: Q, W, E or R was used · skill: such an ability has landed · flash: after D · mul: factor for all damage
// round: the last word about a number · dealt: any damage · after: the same if the enemy still stands
// kill: an enemy is gone · hurt: a hit comes in, answers with what is left of it · wounded: after that
// close: a hit has just missed you · healed: you got life back · spill: more healing than you needed
// born: an enemy appears · low: under 30 % Health · save: at 0 life · walk: distance walked
// get: just bought · shop: the shop opens · sold: you sell another item · use: its own key
// copy: before everything is added up, for items that become like another one
//
// Cores make everything an item does stronger. A number such as {25+2} in the German text is 25 at first
// and 2 more with every upgrade. {} in the English text stands for the same number, {1} for the second.
// The rules read them with val(b) and val(b,1), so text and game always say the same. Damage, healing
// and shields without a number in the text take pow(b). What follows a | is only shown after an upgrade.
//
// Cursed items are the group fluch. What follows a ^ in the text is the price you pay. Every one of them has
// a combo that breaks the curse: then b.free is set and only the good half is left.
//
// What else a row can say at its end:
// key, cd, sound: it is used with a key · boot: shoes · secret: nobody sells it · trophy: only the shop
// after this boss has it · grown: something else becomes this item · count: how far it is, [now, goal]
// price: what it is worth more when you sell it · lends: another item sits in it that is not yours
let TAU,ahead,clamp,dist; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; clamp = m.clamp; dist = m.dist })

const byId = {} // every item, filled by items.js

const part = {ad:'kurzklinge',ap:'funkenstein',as:'flinkdolch',cr:'zielauge',ls:'blutzahn',hp:'rotglas',ar:'blechweste',rg:'moosperle',ha:'taktkugel',ms:'wanderschuhe'}

// Adds to a counter of the item. The values are added up again if it has changed.
const grow = (g, b, n = 1, max = Infinity) => {
  const now = clamp((b.n || 0)+n,0,max)
  if (now!==b.n) { b.n = now; g.dirty = true }
}
// True once every few seconds
const every = (b, dt, wait) => {
  b.t = (b.t ?? wait)-dt
  if (b.t>0) return false
  b.t += wait
  return true
}
const cool = (b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) } // waits until it is ready again
const again = (o, name, time, wait) => { if (o[name]>time) return false; o[name] = time+wait; return true }
// True with every nth time
const nth = (b, n) => { b.n = ((b.n || 0)+1)%n; return !b.n }

// What an item does grows with its upgrades
const val = (b, k = 0) => { const [n,step] = byId[b.id].grows[k]; return n+step*(b.up || 0) }
const pow = b => 1+.08*(b.up || 0)
const waits = (i, b) => i.cd*(1-.05*(b.up || 0)) // seconds until an active item is ready again
const about = (g, n) => Math.floor(n)+(g.chance(n%1) ? 1 : 0) // 1.4 is one, and sometimes two

const row = (k, list) => list.map(([id,de,en,p,s,b,tde = '',ten = '',on = {},more]) => {
  const grows = [], mark = /\{([\d.]+)([+-][\d.]+)\}/g
  let at = 0
  const text = {de:tde.replace(mark,(_, n, step) => `{${grows.push([+n,+step])-1}}`),en:ten.replaceAll('{}',() => `{${at++}}`)}
  // power: there is something in it that has no number of its own in the text
  return {id,k,de,en,p,s,b:b ? b.split(' ').map(x => part[x] ?? x) : [],grows,power:Object.values(on).some(f => /\bpow\(/.test(f)),text,on,...more}
})
const none = ['','']
// What every upgrade adds on top, so that it is always worth something
const gifts = {mittel:{ad:2,ap:3,hp:15},angriff:{ad:4},magie:{ap:7},tank:{hp:45},extra:{hp:30,ms:1},koennen:{ha:4},trophaee:{dmg:.02},prisma:{dmg:.03},fluch:{dmg:.03}}

// --- Things on the field ----------------------------------------------------------------------------------

// Something that is with you as long as you carry the item. It is there again when it is missing.
function mate(g, b, make) {
  if (g.pets.some(p => p.of===b)) return
  g.pets.push({of:b,stays:true,x:g.hero.x,y:g.hero.y,left:9,...make,tick:(g, p, dt) => { if (g.on.some(([x]) => x===b)) { p.left = 9; make.tick(g,p,dt) } else p.left = 0 }})
}
// A thing with the picture of an item: a round sticker with a thick outline
const thing = (g, id, at, left, more) => { const p = {kind:'thing',id,x:at.x,y:at.y,r:15,left,life:left,...more}; g.pets.push(p); return p }
// Follows you a little behind
function follow(g, p, dt, way = 2.6, far = 44, pull = 5) {
  const to = ahead(g.hero,(g.hero.look ?? 0)+way,far+g.hero.r), k = Math.min(1,dt*pull)
  p.x += (to.x-p.x)*k
  p.y += (to.y-p.y)*k
}
const speed = g => Math.hypot(g.hero.vx,g.hero.vy)
const still = g => speed(g)<25
// Pushes someone away from a place, or pulls towards it
const shove = (g, o, a, way, fast = 560) => { if (!o.boss && !o.still && o.hp>0 && !o.dash) o.dash = {...ahead(o,a,way),speed:fast,left:way/fast+.1} }
// Nobody stands in for a boss, an elite enemy or something that never moves
const plain = o => !o.boss && !o.elite && !o.helper && !o.still && !o.kind.count
const magic = kind => kind!=='aa' && kind!=='item' // Q, the ultimate ability and active items
const pure = (g, o, n) => g.harm(o,n,'pure') // exactly this much
const own = (g, b) => g.pets.find(p => p.of===b) // the companion that belongs to an item
// A rabbit that everyone hunts until it goes off with a bang
const rabbit = (g, from, a, left, n) => g.pets.push({kind:'rabbit',bait:true,x:from.x,y:from.y,a,r:11,left,life:left,tick:(g, p, dt) => {
  const hop = Math.abs(Math.sin((p.life-p.left)*7)), q = ahead(p,p.a,(50+190*hop)*dt), at = g.free(q.x,q.y,14)
  if (dist(q,at)>.5) p.a += 2.1
  Object.assign(p,at,{hop})
},end:(g, p) => { g.say('boom'); g.blast(p.x,p.y,102,n,'item','#ff8fc2') }})
// A paper tower that shoots at enemies
const tower = (g, at, left, n) => g.pets.push({kind:'tower',...at,r:16,left,life:left,wait:.35,tick:(g, p, dt) => {
  const o = g.near(p,380)[0]
  if ((p.wait -= dt)>0 || !o) return
  p.wait = .38
  g.bolt(o,{x:p.x,y:p.y-30,first:false,r:4,speed:640,c:'#fff3dc',land:x => g.harm(x,n,'item')})
}})
// A train that races across the field on rails at this height. way: 1 to the right, -1 to the left
function train(g, y, way, n) {
  const met = new Set(), life = (g.width+620)/1000
  g.say('charge')
  g.pets.push({kind:'train',x:way>0 ? -260 : g.width+260,y,way,r:32,left:life,life,tick:(g, p, dt) => {
    const from = {x:p.x-way*170,y}
    p.x += way*1000*dt
    for (const o of g.along(from,p,p.r)) if (!met.has(o)) { met.add(o); g.harm(o,n,'item'); g.stun(o,.5); g.say('thump') }
  }})
}
// The rock right next to you, or nothing. It gets a ring on the ground.
const lean = g => g.lean = g.rocks.find(k => dist(k,g.hero)<k.r+g.hero.r+44) ?? null
// Who stands in the thickest crowd
const thick = (g, r = 110) => alive(g).map(o => [g.near(o,r).length,o]).sort((a, b) => b[0]-a[0])[0]?.[1]
// What a small thing does, and what a big one does
const bite = g => 12+.7*g.wave+.28*g.v.ad+.32*g.v.ap
const smash = g => 55+2.2*g.wave+1*g.v.ad+1.05*g.v.ap
const life = g => g.hero.hp/g.hero.max
// What may turn up anywhere: in every shop, in chests and as a present
const common = i => !['saft','prisma','fluch'].includes(i.k) && !i.secret && !i.grown && !i.trophy
// What you can borrow: it needs no key and does not grow
const loan = i => common(i) && !i.key && !i.boot && !i.seed && !i.lends && !i.holds && !i.count
// Enemies that are really there, without those that stand by for a moment
const alive = g => g.foes.filter(g.ready)
const ring = (n, run) => { for (let i = 0; i<n; i++) run(i/n*TAU,i) }

Object.assign($out,{byId,grow,every,cool,again,nth,val,pow,waits,about,row,none,gifts,mate,thing,follow,speed,still,shove,plain,magic,pure,own,rabbit,tower,train,lean,thick,bite,smash,life,common,loan,alive,ring})
})
define('phase-shift/combos.js',($need, $out) => {
// Items that belong together. While you carry all of them they do something extra. The file in the lobby
// gives hints, and the shop marks an item that fits to what you carry.
//
// One row: the items, German name, English name, then one or more effects. An effect knows what it
// does and how to say it, so text and numbers can not drift apart. In there b is the counter of the combo.
let byId,lean,pure,rabbit,still,thick,tower,train; $need('phase-shift/craft.js',m => { byId = m.byId; lean = m.lean; pure = m.pure; rabbit = m.rabbit; still = m.still; thick = m.thick; tower = m.tower; train = m.train })
let TAU,ahead,angle,clamp,cooldown,dist; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; clamp = m.clamp; cooldown = m.cooldown; dist = m.dist })

// Two items that were melted together are one in the bag, but both of them count: b and b.mate.
const inside = bag => bag.flatMap(b => b.mate ? [b,b.mate] : [b])

const num = n => String(n).replace('.',',')
const th = n => n+(n===1 ? 'st' : n===2 ? 'nd' : n===3 ? 'rd' : 'th')
const power = g => (20+1.2*g.wave+.5*g.v.ad+.6*g.v.ap)*(1+g.v.amp/100) // what one small hit of a combo does
// Every part says how strong it is: a moment how often it comes in ten seconds, an effect about how many
// percent stronger it makes you if it comes once in that time. So the lightning in the bag can show it.
const worth = (k, e) => Object.assign(e,{k})
const rested = (g, b, wait) => { if (b.rest>g.time) return false; b.rest = g.time+wait; return true }
const nth = (b, n) => { b.n = ((b.n || 0)+1)%n; return !b.n }
const spot = g => g.near(g.hero,520)[0] ?? g.hero
const one = (g, p, o) => o?.hp>0 ? o : g.near(p,420)[0] // the enemy it is about, or the closest one
const busy = (g, o) => g.warns.some(w => w.o===o) // it has just announced an attack
const secs = n => [`${num(n)} ${n===1 ? 'Sekunde' : 'Sekunden'}`,`${n} ${n===1 ? 'second' : 'seconds'}`]

// --- When it happens -----------------------------------------------------------------------------------

// Each one answers with its words and with the hook that calls run(g, b, place, enemy)
const hit = n => worth(20/n,[n===1 ? 'Bei jedem Angriff' : `Bei jedem ${n}. Angriff`,n===1 ? 'With every attack' : `With every ${th(n)} attack`,run => ({hit:(g, o, b, _, at) => { if (n===1 || nth(b,n)) run(g,b,at,o) }})])
const crit = worth(5,['Bei kritischen Treffern','On critical hits',run => ({hit:(g, o, b, _, at, crit) => { if (crit && rested(g,b,.5)) run(g,b,at,o) }})])
const skill = n => worth(12/n,[`Bei jedem ${n}. Treffer deiner Fähigkeiten`,`With every ${th(n)} hit of your abilities`,run => ({skill:(g, o, b) => { if (rested(g,b,.06) && nth(b,n)) run(g,b,{x:o.x,y:o.y},o) }})])
const cast = n => worth(5/n,[n===1 ? 'Bei jeder Fähigkeit' : `Bei jeder ${n}. Fähigkeit`,n===1 ? 'With every ability' : `With every ${th(n)} ability`,run => ({cast:(g, b) => { if (n===1 || nth(b,n)) run(g,b,spot(g)) }})])
const flash = worth(.9,['Nach jedem Flash','After every Flash',run => ({flash:(g, b) => run(g,b,g.hero)})])
const kill = n => worth(8/n,[n===1 ? 'Bei jedem Kill' : `Bei jedem ${n}. Kill`,n===1 ? 'With every kill' : `With every ${th(n)} kill`,run => ({kill:(g, o, b) => { if (n===1 || nth(b,n)) run(g,b,{x:o.x,y:o.y},o) }})])
const hurt = worth(2,['Wirst du getroffen,','When you are hit,',run => ({wounded:(g, b) => { if (rested(g,b,1)) run(g,b,g.hero) }})])
const time = n => worth(10/n,[`Alle ${n} Sekunden`,`Every ${n} seconds`,run => ({tick:(g, b, dt) => { b.t = (b.t ?? n)-dt; if (b.t>0 || g.wait) return; b.t = n; run(g,b,spot(g)) }})])
const wave = worth(.4,['Zu Beginn jeder Welle','At the start of every wave',run => ({wave:(g, b) => run(g,b,g.hero)})])
const clear = worth(.4,['Nach jeder Welle','After every wave',run => ({clear:(g, b) => run(g,b,g.hero)})])
const low = worth(.2,['Fällst du unter 30 % Health, einmal pro Welle','If you fall below 30% Health, once per wave,',run => ({wave:(g, b) => { b.used = false },low:(g, b) => { if (!b.used) { b.used = true; run(g,b,g.hero) } }})])
const first = worth(7,['Beim ersten Angriff auf jeden Gegner','With your first attack on every enemy',run => ({hit:(g, o, b, _, at) => { o.greeted ??= new Set(); if (o.greeted.has(b)) return; o.greeted.add(b); run(g,b,at,o) }})])
const swap = worth(5,['Greifst du einen anderen Gegner an als zuletzt,','When you attack another enemy than last time,',run => { const last = new WeakMap(); return {hit:(g, o, b, _, at) => { const other = o!==last.get(b); last.set(b,o); if (other && rested(g,b,.5)) run(g,b,at,o) }} }])
const poke = worth(3,['Triffst du einen Gegner, der gerade ausholt,','When you hit an enemy that is winding up,',run => { const f = (g, o, b) => { if (busy(g,o) && rested(g,b,.8)) run(g,b,{x:o.x,y:o.y},o) }; return {hit:f,skill:f} }])
const elite = worth(.8,['Fällt ein Elite-Gegner oder ein Boss,','When an elite enemy or a boss falls,',run => ({kill:(g, o, b) => { if (o.elite || o.boss) run(g,b,{x:o.x,y:o.y},o) }})])
const miss = worth(3,['Verfehlt dich etwas nur knapp,','When something only just misses you,',run => ({close:(g, b) => { if (rested(g,b,1)) run(g,b,g.hero) }})])
const stand = n => worth(5/n,[`Stehst du ${secs(n)[0]} still,`,`When you stand still for ${secs(n)[1]},`,run => ({tick:(g, b, dt) => { b.s = still(g) && !g.wait ? (b.s || 0)+dt : 0; if (b.s<n) return; b.s = 0; run(g,b,spot(g)) }})])
const calm = n => worth(7/n,[`Trifft dich ${secs(n)[0]} lang nichts,`,`When nothing hits you for ${secs(n)[1]},`,run => ({tick:(g, b, dt) => { if (g.wait) return; b.c = (b.c || 0)+dt; if (b.c<n) return; b.c = 0; run(g,b,spot(g)) },wounded:(g, b) => { b.c = 0 }})])
const ult = worth(.4,['Bei jeder Ult','With every ultimate',run => ({cast:(g, b, key) => { if (key==='r') run(g,b,spot(g)) }})])

// --- What happens ---------------------------------------------------------------------------------------

const burst = (k = 1.6, r = 95) => worth(5*k,['knallt es, und alles daneben wird verletzt','a blast hurts everything nearby',(g, b, p) => { g.blast(p.x,p.y,r,power(g)*k,'item','#ffdc94') }])
const chain = (n = 4) => worth(.7*n,[`springt ein Blitz auf bis zu ${n} Gegner`,`lightning jumps to up to ${n} enemies`,(g, b, p) => { g.chain(p,power(g)*1.25,n,240,'item',.92) }])
const stars = (n = 2) => worth(4*n,[`fallen ${n} Sterne auf Gegner`,`${n} stars fall on enemies`,g => { for (const o of g.near(g.hero,560).slice(0,n)) { g.fx.push({kind:'star',x:o.x,y:o.y,r:52,c:'#cf9bff',end:.3,left:.3}); g.blast(o.x,o.y,54,power(g)*1.5,'item','#cf9bff') } }])
const sparks = (n = 4) => worth(n,[`fliegen ${n} Funken auf Gegner`,`${n} sparks fly at enemies`,(g, b, p) => { const list = g.near(p,420); for (let i = 0; i<n && list.length; i++) g.bolt(list[i%list.length],{x:p.x,y:p.y,speed:520,r:4,c:'#ffd68a',land:x => g.harm(x,power(g)*.75,'item')}) }])
const heal = n => worth(1.2*n,[`heilst du ${n} % deiner Health`,`you heal ${n}% of your Health`,g => g.heal(n/100*g.hero.max,n<4)])
const guard = n => worth(.8*n,[`bekommst du einen Schild über ${n} % deiner Health`,`you get a shield worth ${n}% of your Health`,g => g.guard(n/100*g.hero.max,5)])
const stun = n => worth(5*n,[`erstarrt der nächste Gegner für ${num(n)} ${n===1 ? 'Sekunde' : 'Sekunden'}`,`the closest enemy freezes for ${n} ${n===1 ? 'second' : 'seconds'}`,(g, b, p, o) => { const x = o?.hp>0 ? o : g.near(p,360)[0]; if (x) { g.stun(x,n); g.spark(x.x,x.y,'#9deeff',34,.3) } }])
const chill = n => worth(n/10,[`werden alle Gegner in der Nähe ${n} % langsamer`,`all enemies nearby become ${n}% slower`,(g, b, p) => { g.spark(p.x,p.y,'#9deeff',170,.35); for (const o of g.near(p,170)) g.chill(o,n/100,2) }])
const burn = n => worth(1.5*n,[`brennt alles in der Nähe und verliert ${n} % Health pro Sekunde`,`everything nearby burns and loses ${n}% Health per second`,(g, b, p) => { g.spark(p.x,p.y,'#ff9a5c',130,.3,'burst'); for (const o of g.near(p,130)) g.burn(o,n/100,3) }])
const bugs = (n = 1) => worth(8*n,[n===1 ? 'schlüpft ein Käfer, der für dich kämpft' : `schlüpfen ${n} Käfer, die für dich kämpfen`,n===1 ? 'a beetle hatches and fights for you' : `${n} beetles hatch and fight for you`,(g, b, p) => { for (let i = 0; i<n; i++) g.bug(p.x+i*12-6,p.y,1.6,6) }])
const ready = worth(8,['ist dein Q sofort bereit','your Q is ready at once',g => { g.hero.cd.q = 0 }])
const soon = n => worth(8*n,[`sind deine Fähigkeiten ${num(n)} ${n===1 ? 'Sekunde' : 'Sekunden'} früher bereit`,`your abilities are ready ${n} ${n===1 ? 'second' : 'seconds'} sooner`,g => { for (const k of ['q','r',...g.tools(true)]) g.hero.cd[k] -= n }])
const dash = n => worth(4*n,[`ist Flash ${num(n)} Sekunden früher bereit`,`Flash is ready ${n} seconds sooner`,g => { g.hero.cd.d -= n }])
const core = (n = 1) => worth(40*n,[n===1 ? 'bekommst du einen Kern' : `bekommst du ${n} Kerne`,n===1 ? 'you get a core' : `you get ${n} cores`,(g, b, p) => g.core(n,p.x,p.y-30,true)])
const coins = n => worth((n+60)/12,[`bekommst du ${n} Punkte und dazu 2 für jede Welle`,`you get ${n} points plus 2 for every wave`,(g, b, p) => g.gain(n+2*g.wave,p.x,p.y-20)])
const rage = (n, s = 4) => worth(n*s/12,[`machst du ${s} Sekunden lang ${n} % mehr Schaden`,`you deal ${n}% more damage for ${s} seconds`,(g, b) => { b.rage = g.time+s },{mul:(g, o, b) => b.rage>g.time ? 1+n/100 : 1}])
const haste = (n, s = 4) => worth(n*s/20,[`greifst du ${s} Sekunden lang ${n} % schneller an`,`you attack ${n}% faster for ${s} seconds`,(g, b) => { b.fast = s; g.dirty = true },{stat:(v, b) => { if (b.fast>0) v.as += n },tick:(g, b, dt) => { if (b.fast>0 && (b.fast -= dt)<=0) g.dirty = true }}])
const slow = worth(7,['vergeht die Zeit dort 2 Sekunden lang nur halb so schnell','time passes only half as fast there for 2 seconds',(g, b, p) => { g.pets.push({kind:'slow',...g.point(p.x,p.y),r:105,left:2}) }])
const echo = worth(6,['kommt dein Q gleich noch einmal mit halber Kraft','your Q comes again with half its power',g => g.echoQ(.5,.2)])
const beam = worth(5,['schießt ein Strahl durch alle Gegner in einer Linie','a beam shoots through all enemies in a line',(g, b, p, o) => {
  const x = o?.hp>0 ? o : g.near(g.hero,700)[0]
  if (!x) return
  const q = ahead(g.hero,angle(g.hero,x),620)
  g.fx.push({kind:'streak',x:g.hero.x,y:g.hero.y,tx:q.x,ty:q.y,c:'#eafffb',end:.3,left:.3})
  for (const y of g.along(g.hero,q,16)) g.harm(y,power(g)*1.7,'item')
}])
const fire = c => worth(9,['bleibt dort 3 Sekunden lang eine Wolke, die Gegner verletzt','a cloud that hurts enemies stays there for 3 seconds',(g, b, p) => {
  let wait = 0
  g.pets.push({kind:'mist',c,x:p.x,y:p.y,r:70,left:3,tick:(g, z, dt) => { if ((wait -= dt)>0) return; wait = .5; for (const o of g.near(z,z.r)) g.harm(o,power(g)*.45,'item') }})
}])
const pull = worth(4,['zieht es alle Gegner in der Nähe zusammen','all enemies nearby are pulled together',(g, b, p) => { const at = {x:p.x,y:p.y}; g.spark(at.x,at.y,'#d6b8ff',180,.35); for (const o of g.near(at,190)) if (!o.boss && !o.still && !o.dash) o.dash = {...ahead(at,angle(at,o),o.r+20),speed:420,left:.4} }])
const push = worth(3,['fliegen alle Gegner in der Nähe von dir weg','all enemies nearby fly away from you',g => { g.spark(g.hero.x,g.hero.y,'#d9ecff',150,.3); for (const o of g.near(g.hero,150)) if (!o.boss && !o.still) o.dash = {...ahead(o,angle(g.hero,o),110),speed:620,left:.25} }])
const veil = worth(10,['kann dich eine Sekunde lang nichts treffen','nothing can hit you for one second',g => { g.hero.safe = Math.max(g.hero.safe,1) }])
const leaves = n => worth(.9*n,[`fliegen ${n} Klingen in alle Richtungen`,`${n} blades fly in all directions`,g => { for (let i = 0; i<n; i++) g.shoot(i/n*TAU+.3,{n:power(g)*.9,key:'item',r:6,speed:720,left:.42,c:'#e6ecff'}) }])
const wipe = worth(5,['verschwinden alle Geschosse in deiner Nähe','all shots near you disappear',g => { const near = s => dist(s,g.hero)<210; for (const s of g.shots) if (near(s)) g.spark(s.x,s.y,'#e7ddff',s.r*2.2,.25); g.shots = g.shots.filter(s => !near(s)) }])
const crack = n => worth(2.5*n,[`verliert der Gegner ${n} % seiner Health, ein Boss ein Viertel davon`,`the enemy loses ${n}% of its Health, a boss a quarter of that`,(g, b, p, o) => { const x = one(g,p,o); if (x) { g.spark(x.x,x.y,'#ffe0b8',x.r*2.2,.25,'burst'); pure(g,x,x.max*n/100*(x.boss ? .25 : 1)) } }])
let marks = 0
const mark = n => { const key = 'mark'+marks++; return worth(.15*n,[`nimmt der Gegner 4 Sekunden lang ${n} % mehr Schaden`,`the enemy takes ${n}% more damage for 4 seconds`,(g, b, p, o) => { const x = one(g,p,o); if (x) { x[key] = g.time+4; g.spark(x.x,x.y,'#ffb0b0',x.r*1.9,.25) } },{mul:(g, o) => o[key]>g.time ? 1+n/100 : 1}]) }
const tangle = n => worth(9*n,[`stehen alle Gegner in der Nähe ${secs(n)[0]} still`,`all enemies nearby stand still for ${secs(n)[1]}`,(g, b, p) => { g.spark(p.x,p.y,'#fff3dc',150,.35); for (const o of g.near(p,150)) g.stun(o,n) }])
const scare = n => worth(4*n,[`laufen alle Gegner in der Nähe ${secs(n)[0]} lang davon`,`all enemies nearby run away for ${secs(n)[1]}`,g => { g.spark(g.hero.x,g.hero.y,'#ffe0b8',190,.4); for (const o of g.near(g.hero,190)) g.scare(o,n) }])
const double = worth(6,['trifft dein nächster Angriff doppelt so hart','your next attack hits twice as hard',(g, b) => { b.big = true },{strong:(g, o, b) => { if (!b.big) return 1; b.big = false; g.spark(o.x,o.y,'#ffdc94',o.r*2.2,.25,'burst'); return 2 }}])
const letters = n => worth(2.2*n,[`fliegen ${n} Briefe zu Gegnern und explodieren`,`${n} letters fly to enemies and explode`,(g, b, p) => { const list = g.near(p,1e4); for (let i = 0; i<n && list.length; i++) g.bolt(list[i%list.length],{x:p.x,y:p.y,first:false,any:true,r:6,speed:430+i*20,c:'#fff3dc',look:'letter',land:x => g.blast(x.x,x.y,60,power(g)*.95,'item','#fff3dc')}) }])
const popcorn = n => worth(.9*n,[`fliegt Popcorn in ${n} Richtungen`,`popcorn flies in ${n} directions`,g => { g.say('pop'); for (let i = 0; i<n; i++) g.shoot(i/n*TAU+.3,{n:power(g)*.9,key:'item',r:6,speed:480,left:.6,c:'#fff3c9',look:'corn',loud:true}) }])
const boulder = worth(7,['rollt ein Felsbrocken durch alle Gegner','a boulder rolls through all enemies',(g, b, p, o) => { const x = one(g,g.hero,o); if (x) g.shoot(angle(g.hero,x),{n:power(g)*1.8,key:'item',r:12,speed:820,left:.8,c:'#c9c4dc',look:'chunk',loud:true}) }])
const anvil = worth(9,['fällt ein Amboss auf den Gegner','an anvil falls on the enemy',(g, b, p, o) => {
  const x = one(g,p,o), at = x && {x:x.x,y:x.y}
  if (!at) return
  g.fx.push({kind:'drop',id:'fallamboss',...at,end:.42,left:.42})
  g.plans.push({left:.4,run:() => { g.say('thump'); for (const o of g.near(at,72)) g.stun(o,.7); g.blast(at.x,at.y,72,power(g)*2.2,'item','#ffb87a') }})
}])
const rocket = worth(8,['steigt eine Rakete auf und explodiert über den meisten Gegnern','a rocket rises and explodes above most enemies',g => {
  g.say('rise')
  g.fx.push({kind:'rocket',x:g.hero.x,y:g.hero.y-20,end:.55,left:.55})
  g.plans.push({left:.5,run:() => {
    const o = thick(g), at = o && {x:o.x,y:o.y}
    if (!at) return
    g.fx.push({kind:'bloom',...at,r:92,c:g.pick(['#ff8fc2','#ffe07a','#8fd0ff']),end:.65,left:.65})
    g.say('boom')
    for (const x of g.near(at,92)) g.harm(x,power(g)*1.9,'item')
  }})
}])
const bunny = worth(8,['hoppelt ein Kaninchen los, und alle jagen es','a rabbit hops off and everyone hunts it',(g, b, p) => rabbit(g,p,g.random()*TAU,2,power(g)*1.8)])
const fort = worth(9,['klappt ein Turm aus Papier auf und schießt auf Gegner','a paper tower folds out and shoots at enemies',g => { const q = ahead(g.hero,(g.hero.look ?? 0)+2.6,46); tower(g,g.free(q.x,q.y,16),4,power(g)*.55) }])
const express = worth(14,['rast ein Geisterzug über das Feld','a ghost train races across the field',g => { const o = thick(g,90); if (o) train(g,clamp(o.y,40,g.height-40),g.random()<.5 ? 1 : -1,power(g)*2.6) }])
const parcel = worth(12,['fällt ein Paket vom Himmel: mit einem Herz, einem Kern oder Punkten','a parcel falls from the sky: with a heart, a core or points',g => {
  const q = ahead(g.hero,g.random()*TAU,70), p = g.free(q.x,q.y,12), x = g.random()
  g.fx.push({kind:'drop',id:'luftpost',...p,slow:true,end:.7,left:.7})
  g.plans.push({left:.68,run:() => x<.5 ? g.gems.push({kind:'heart',heal:.12,...p,left:14}) : x<.7 ? g.gems.push({...p,left:14}) : g.gain(60+4*g.wave,p.x,p.y-14)})
}])

// Puts a moment and what happens then into one effect
const when = (w, ...acts) => {
  const all = w[2]((g, b, p, o) => { for (const a of acts) a[2](g,b,p,o) })
  for (const a of acts) for (const k in a[3] ?? {}) { const f = all[k]; all[k] = f ? (...x) => { f(...x); return a[3][k](...x) } : a[3][k] }
  return {de:w[0]+' '+acts.map(a => a[0]).join(', und dann ')+'.',en:(w[1]+(w[1].endsWith(',') ? ' ' : ', ')+acts.map(a => a[1]).join(', and then ')+'.'),on:all,k:w.k*acts.reduce((n, a) => n+a.k,0)}
}
// The one item that takes the curse from another one. The item itself knows what that means.
const lift = (de, en) => worth(18,plain('Der Fluch bricht: '+de,'The curse breaks: '+en,{}))
const plain = (de, en, on) => ({de:de+'.',en:en+'.',on})

// --- What is simply true ------------------------------------------------------------------------------------

const dmg = n => worth(n,plain(`Du machst ${n} % mehr Schaden`,`You deal ${n}% more damage`,{more:v => { v.dmg *= 1+n/100 }}))
const kinds = {
  burning:['brennende Gegner','burning enemies',(g, o) => o.burnLeft>0],slowed:['verlangsamte Gegner','slowed enemies',(g, o) => o.slowLeft>0],boss:['Bosse','bosses',(g, o) => o.boss],elite:['Elite-Gegner','elite enemies',(g, o) => !!o.elite],
  full:['Gegner mit voller Health','enemies with full Health',(g, o) => o.hp>=o.max*.999],weak:['Gegner unter 35 % Health','enemies below 35% Health',(g, o) => o.hp<o.max*.35],far:['weit entfernte Gegner','enemies far away',(g, o) => dist(g.hero,o)>230],
  stuck:['Gegner, die feststecken','enemies that are stuck',(g, o) => o.stun>0],busy:['Gegner, die gerade ausholen','enemies that are winding up',busy],old:['Gegner, die schon 12 Sekunden auf dem Feld sind','enemies that have been on the field for 12 seconds',(g, o) => o.age>12],
  close:['Gegner direkt bei dir','enemies right next to you',(g, o) => dist(g.hero,o)<130+o.r],big:['große Gegner','big enemies',(g, o) => o.r>18],small:['kleine Gegner','small enemies',(g, o) => o.r<15]
}
const vs = (k, n) => worth(n*({boss:.35,full:.35,elite:.5,stuck:.35,busy:.35,old:.35}[k] ?? .6),plain(`Du machst ${n} % mehr Schaden gegen ${kinds[k][0]}`,`You deal ${n}% more damage to ${kinds[k][1]}`,{mul:(g, o) => kinds[k][2](g,o) ? 1+n/100 : 1}))
const states = {
  guard:['du einen Schild hast','you have a shield',g => g.hero.guard>0],still:['du still stehst','you stand still',g => Math.hypot(g.hero.vx,g.hero.vy)<25],run:['du läufst','you walk',g => Math.hypot(g.hero.vx,g.hero.vy)>60],
  healthy:['du über 80 % Health hast','you have more than 80% Health',g => g.hero.hp>g.hero.max*.8],hurt:['du unter halber Health bist','you are below half of your Health',g => g.hero.hp<g.hero.max*.5],clean:['dich in dieser Welle nichts getroffen hat','nothing has hit you in this wave',g => g.clean],
  rock:['du neben einem Felsen stehst','you stand next to a rock',g => g.rocks.some(k => dist(k,g.hero)<k.r+g.hero.r+44),lean],crowd:['mehr als acht Gegner auf dem Feld sind','more than eight enemies are on the field',g => g.foes.length>8],
  few:['höchstens drei Gegner auf dem Feld sind','at most three enemies are on the field',g => g.foes.length<4],wealthy:['du mehr als 1.500 Punkte hast','you have more than 1,500 points',g => g.purse>1500]
}
const rare = {hurt:.35,rock:.35,few:.45,crowd:.45,wealthy:.45}
const seen = k => states[k][3] ? {tick:states[k][3]} : {} // you see it on the field
const during = (k, n) => worth(n*(rare[k] ?? .65),plain(`Du machst ${n} % mehr Schaden, solange ${states[k][0]}`,`You deal ${n}% more damage while ${states[k][1]}`,{...seen(k),mul:g => states[k][2](g) ? 1+n/100 : 1}))
const tough = (k, n) => worth(n*(rare[k] ?? .55),plain(`Du nimmst ${n} % weniger Schaden, solange ${states[k][0]}`,`You take ${n}% less damage while ${states[k][1]}`,{...seen(k),hurt:(g, x) => states[k][2](g) ? x*(1-n/100) : x}))
const names = {ad:['Attack Damage','Attack Damage'],as:['% Attack Speed','% Attack Speed'],cr:['% Crit Chance','% Crit Chance'],ls:['% Life Steal','% Life Steal'],ap:['Ability Power','Ability Power'],ha:['% Cooldown Reduction','% Cooldown Reduction'],hp:['Health','Health'],ar:['Armor','Armor'],rg:['Health Regen','Health Regen'],ms:['% Move Speed','% Move Speed'],cd:['% Crit Damage','% Crit Damage']}
// What one point of a value is about worth
const each = {ad:.5,as:.6,cr:.7,ls:2,ap:.35,ha:.6,hp:.05,ar:.5,rg:2,ms:1.2,cd:.35}
const shown = (k, n) => k==='ha' ? cooldown(n) : n
const gain = values => { const e = Object.entries(values); return worth(e.reduce((sum, [k,n]) => sum+n*each[k],0),plain(e.map(([k,n]) => `+${shown(k,n)} ${names[k][0]}`).join(' und '),e.map(([k,n]) => `+${shown(k,n)}${names[k][1][0]==='%' ? '' : ' '}${names[k][1]}`).join(' and '),{stat:v => { for (const [k,n] of e) v[k] += n }})) }
const part = (from, to, n) => worth(11,plain(`${n} % von ${from==='hp' ? 'deiner Health' : from==='ar' ? 'deiner Armor' : from==='ap' ? 'deiner Ability Power' : from==='ms' ? 'deinem zusätzlichen Move Speed' : 'deinem Attack Damage'} kommen als ${names[to][0].replace('% ','')} dazu`,`${n}% of your ${from==='ms' ? 'extra Move Speed' : names[from][1]} is added as ${names[to][1].replace('% ','')}`,{turn:v => { v[to] += v[from]*n/100 }}))
const grow = (w, k, n, max) => { const e = w[2]((g, b) => { if ((b.sum || 0)<max) { b.sum = (b.sum || 0)+n; g.dirty = true } }); return worth(max*each[k]*.35,{de:`${w[0]} bekommst du +${n} ${names[k][0]} für den ganzen Lauf, bis zu ${max}.`,en:`${w[1].replace(/,$/,'')}, you get +${n}${names[k][1][0]==='%' ? '' : ' '}${names[k][1]} for the whole run, up to ${max}.`,on:{...e,stat:(v, b) => { v[k] += b.sum || 0 }}}) }
const rich = n => worth(.7*n,plain(`Kills geben ${n} % mehr Punkte`,`Kills give ${n}% more points`,{stat:v => { v.pts += n/100 }}))
const amp = n => worth(.4*n,plain(`Was deine Kombos treffen, treffen sie ${n} % härter`,`What your combos hit they hit ${n}% harder`,{stat:v => { v.amp += n }}))
const thrift = n => worth(1.6*n,plain(`Im Shop kostet alles ${n} % weniger`,`Everything in the shop costs ${n}% less`,{stat:v => { v.sale += n }}))
const spins = n => worth(5*n,plain(`In jedem Shop würfelst du ${n===1 ? 'einmal' : n+'-mal'} gratis neu`,`In every shop you reroll ${n===1 ? 'once' : n+' times'} for free`,{stat:v => { v.spins += n }}))
const far = n => worth(.8*n,plain(`Du hast ${n} % mehr Attack Range`,`You have ${n}% more Attack Range`,{stat:v => { v.range *= 1+n/100 }}))
const cool = n => worth(.5*n,plain(`Flash ist ${n} % früher bereit`,`Flash is ready ${n}% sooner`,{stat:v => { v.flash *= 1-n/100 }}))

const list = [
  // --- Parts, for the first shops ---------------------------------------------------------------------
  ['kurzklinge flinkdolch','Erste Schritte','First Steps',when(hit(6),sparks(2))],
  ['funkenstein taktkugel','Kleine Zauberei','Minor Magic',when(cast(3),sparks(3))],
  ['zielauge blutzahn','Blutspur','Blood Trail',when(crit,heal(1))],
  ['rotglas moosperle','Gartenkraft','Garden Strength',when(clear,heal(8))],
  ['blechweste wanderschuhe','Marschgepäck','Marching Kit',tough('run',10)],
  // --- Attack -------------------------------------------------------------------------------------------
  ['sonnenklinge blutmond','Finsternis','Eclipse',when(crit,burst(2,110))],
  ['sonnenklinge adlerauge','Mittagssonne','High Noon',gain({cd:35})],
  ['dreifachsehne splitterpfeil','Pfeilregen','Rain of Arrows',when(hit(4),sparks(5))],
  ['dreifachsehne bohrbolzen','Durchschuss','Straight Through',when(hit(5),beam)],
  ['donnerfeder blitzableiter','Gewitterfront','Storm Front',when(hit(7),chain(6))],
  ['donnerfeder windschuhe','Rückenwind','Tailwind',during('run',14)],
  ['weitblick fernrohr','Freie Sicht','Clear View',vs('far',16),far(8)],
  ['weitblick kopfgeldbrief','Der erste Schuss','The First Shot',vs('full',30)],
  ['koenigsdorn riesenfaeller','Königsmord','Regicide',vs('boss',18)],
  ['drittschlag kriegstrommel','Dreivierteltakt','Waltz Time',when(hit(9),burst(2.4,150))],
  ['drittschlag taktgeber','Im Rhythmus','In Rhythm',when(hit(3),soon(.2))],
  ['glutklinge restglut','Weißglut','White Heat',vs('weak',18)],
  ['glutklinge feuerzeug','Zündstoff','Kindling',when(hit(5),burn(2))],
  ['blutmond blutegel','Aderlass','Bloodletting',when(kill(3),heal(4))],
  ['blutmond mondscherbe','Mondphasen','Moon Phases',when(flash,rage(20))],
  ['kreissaege pendelaxt','Holzfäller','Lumberjack',vs('close',14)],
  ['kreissaege klingenwirbel','Sägewerk','Sawmill',when(kill(4),leaves(8))],
  ['schlussstrich kopfgeldbrief','Aktenzeichen','Case Closed',rich(12),vs('weak',10)],
  ['schlussstrich tintenfass','Unterschrift','Signature',when(kill(6),stars(3))],
  ['riesenfaeller jagdhorn','Großwildjagd','Big Game Hunt',vs('elite',22)],
  ['rostbrecher wuchtring','Abrissbirne','Wrecking Ball',when(hit(4),burst(1.8,80))],
  ['rostbrecher leerennadel','Loch im Panzer','Chink in the Armour',dmg(8)],
  ['eisfaust hagelkorn','Kalter Schlag','Cold Blow',vs('slowed',14)],
  ['eisfaust ankerkette','Eisgang','Ice Drift',when(hit(8),stun(1))],
  ['siegeslauf startglocke','Fliegender Start','Flying Start',when(wave,haste(45,8))],
  ['siegeslauf schnellfeuergurt','Siegesrausch','Victory Rush',when(kill(3),haste(30,3))],
  ['ehrgeiz goldzahn','Eitelkeit','Vanity',rich(10),dmg(5)],
  ['ehrgeiz startglocke','Neuer Tag','A New Day',grow(clear,'ad',1,60)],
  ['pendelaxt gegengewicht','Schwungmasse','Swinging Mass',when(hit(6),pull,burst(1.6,120))],
  ['bohrbolzen fernrohr','Tiefenbohrung','Deep Drilling',vs('far',14)],
  ['zwillingsdolche drittschlag','Eins, zwei, drei','One, Two, Three',gain({as:22})],
  ['zwillingsdolche spiegelkoenig','Doppelleben','Double Life',when(hit(5),sparks(3))],
  ['stachelkette blutzahn','Bissspur','Bite Mark',vs('burning',12)],
  ['stachelkette igelpanzer','Stacheldraht','Barbed Wire',when(hurt,leaves(8))],
  ['adlerauge lupe','Scharfblick','Keen Eye',gain({cr:12})],
  ['schnellfeuergurt geschuetz','Stellungskrieg','Dug In',during('still',16)],
  ['wuchtring rammbock','Mit Anlauf','With a Run-up',when(hit(5),stun(.7))],
  ['blutvertrag blutharnisch','Blut für Blut','Blood for Blood',during('hurt',20)],
  ['blutvertrag letzte-linie','Alles oder nichts','All or Nothing',when(low,rage(40,6))],
  ['splitterpfeil glaskanone','Scherbenhaufen','Pile of Shards',when(crit,sparks(4))],
  ['magnetklinge schwarzes-loch','Ereignishorizont','Event Horizon',when(kill(5),pull,burst(1.8,120))],
  ['magnetklinge kernmagnet','Pluspol und Minuspol','Plus and Minus',when(kill(35),core())],
  ['messerfaecher phasenklinge','Klingenschritt','Blade Step',when(flash,leaves(10))],
  ['messerfaecher faecherlinse','Fächertanz','Fan Dance',when(cast(4),leaves(8))],
  ['jagdhorn jagdguertel','Halali','Tally-ho',when(kill(8),rage(18,5))],
  // --- Magic ---------------------------------------------------------------------------------------------
  ['hexenspitze nachtlaterne','Hexenlicht','Witchlight',gain({ap:35})],
  ['hexenspitze verwandlungsstab','Froschkönig','Frog King',when(cast(6),stun(1.2))],
  ['echofunken nachklang','Widerhall','Reverberation',when(cast(4),echo)],
  ['echofunken klangkristall','Glasharfe','Glass Harp',when(skill(6),sparks(5))],
  ['fiebermaske giftflasche','Seuche','Plague',when(skill(8),fire('#b7e34d'))],
  ['fiebermaske doppelkerze','Fieberwahn','Delirium',vs('burning',16)],
  ['reifzepter hagelkorn','Tiefkühltruhe','Deep Freeze',when(skill(7),chill(45))],
  ['reifzepter eisatem','Permafrost','Permafrost',vs('slowed',14)],
  ['nachklang zauberfaust','Handauflegen','Laying on of Hands',when(hit(6),chain(3))],
  ['taktgeber stoppuhr','Auf die Sekunde','To the Second',gain({ha:18})],
  ['taktgeber uhrwerkherz','Herzschlag','Heartbeat',when(time(5),sparks(6))],
  ['faecherlinse spiegelprisma','Kaleidoskop','Kaleidoscope',when(cast(5),beam)],
  ['wurfholz siebenmeiler','Hin und zurück','There and Back',when(flash,ready)],
  ['wurfholz rueckspultaste','Und noch einmal','Once More',when(cast(5),echo)],
  ['jahresring wurzelwerk','Der alte Baum','The Old Tree',grow(clear,'hp',8,400)],
  ['jahresring waldherz','Altes Holz','Old Wood',when(time(8),heal(5))],
  ['sturmzeichen gewitterkrone','Auge des Sturms','Eye of the Storm',when(time(6),chain(6))],
  ['sturmzeichen kettenblitz','Hochspannung','High Voltage',when(skill(6),chain(4))],
  ['restglut meteor','Einschlagkrater','Impact Crater',when(skill(9),burst(2.8,130))],
  ['nachtlaterne nachtfalter','Licht und Motten','Moth to a Flame',when(time(3),sparks(3))],
  ['leerennadel seelenglas','Leere Hülle','Empty Shell',when(kill(5),sparks(5))],
  ['zauberfaust glutklinge','Funkenschlag','Striking Sparks',when(hit(4),sparks(2))],
  ['saugkerze seelenpumpe','Dochtsauger','Wick Drinker',when(skill(5),heal(2))],
  ['saugkerze doppelkerze','Kerzenschein','Candlelight',when(kill(4),burn(3))],
  ['sonnenuhr stoppuhr','Zeit ist Kraft','Time Is Power',grow(clear,'ap',2,120)],
  ['sonnenuhr winteruhr','Sommer und Winter','Summer and Winter',when(time(7),slow)],
  ['giftflasche fallenkiste','Giftmischer','Poisoner',when(kill(4),fire('#b7e34d'))],
  ['mondscherbe klarschuhe','Mondspaziergang','Moonwalk',cool(14)],
  ['tintenfass notizbuch','Tagebuch','Diary',grow(kill(15),'ap',1,100)],
  ['seelenglas schattenkrone','Flaschengeist','Bottled Ghost',when(kill(6),bugs(2))],
  ['stossstab schockwelle','Abstand, bitte','Keep Your Distance',when(hurt,push)],
  ['stossstab rammbock','Dickschädel','Thick Skull',gain({ar:20,ap:20})],
  ['runenstein tintenfass','Keilschrift','Cuneiform',when(skill(7),burst(2,95))],
  ['runenstein bergkristall','Runenader','Rune Vein',during('guard',14)],
  ['klangkristall klangschale','Stimmgabel','Tuning Fork',when(cast(4),guard(8))],
  ['nachtfalter kaefernest','Insektenkunde','Entomology',when(time(6),bugs(1))],
  // --- Defence -------------------------------------------------------------------------------------------
  ['riesenherz turmhoch','Fee-fi-fo-fum','Fee-fi-fo-fum',vs('small',18)],
  ['riesenherz titanenform','Der letzte Riese','The Last Giant',gain({hp:180})],
  ['ofenpanzer feuerspur','Brandstifter','Fire Starter',when(time(3),burn(2))],
  ['ofenpanzer drachenherz','Hochofen','Blast Furnace',vs('close',16)],
  ['igelpanzer schmerzspeicher','Rührmichnichtan','Touch-me-not',when(hurt,burst(3,130))],
  ['waldherz heilkreis','Lichtung','The Clearing',gain({rg:5})],
  ['blutharnisch riesenherz','Volles Blut','Full-blooded',part('hp','ad',1)],
  ['letzte-linie zweites-leben','Totgesagte','Reports of My Death',when(low,veil,heal(15))],
  ['schmerzspeicher rachegeist','Offene Rechnung','Unfinished Business',when(hurt,rage(20,5))],
  ['nebelschleier tarnkappe','Wie weggeblasen','Gone Like Smoke',when(time(9),veil)],
  ['winteruhr zeitlupe','Eiszapfenzeit','Icicle Time',when(cast(5),slow)],
  ['klangschale waldherz','Stille im Wald','Silence in the Woods',tough('healthy',12)],
  ['seelenpumpe blutegel','Herzpumpe','Heart Pump',when(time(6),heal(4))],
  ['rammbock siebenmeiler','Mit der Tür ins Haus','Barging In',when(flash,burst(2.6,120),stun(.8))],
  ['schuppenhaut eisenlunge','Alter Drache','Old Dragon',tough('hurt',18)],
  ['schuppenhaut gegengewicht','Schwere Schuppen','Heavy Scales',part('ar','ap',35)],
  ['kugelfang windmauer','Windschatten','Slipstream',tough('still',22)],
  ['kugelfang turmschild','Bollwerk aus Blei','Leaden Rampart',when(hurt,guard(6))],
  ['steinmantel schneckenhaus','Eingerollt','Curled Up',tough('still',20)],
  ['steinmantel dauerfeuer','Standhaft','Steadfast',during('still',18)],
  ['ankerkette hakenwurf','An der Angel','On the Hook',when(hit(7),pull)],
  ['ankerkette notanker','Vor Anker','At Anchor',gain({hp:120,ar:12})],
  ['turmschild prallschild','Zugbrücke','Drawbridge',when(wave,guard(20))],
  ['blutegel goldzahn','Beutelschneider','Cutpurse',when(kill(10),coins(40))],
  ['rachegeist zeitzuender','Späte Rache','Late Revenge',when(hurt,stars(4))],
  ['federkissen federleicht','Kissenschlacht','Pillow Fight',during('clean',18)],
  ['federkissen porzellanhaut','Bitte nicht werfen','Handle with Care',tough('clean',20)],
  ['eisenlunge drachenherz','Tiefer Atemzug','Deep Breath',when(cast(6),burn(3))],
  ['schneckenhaus wanderschuhe','Wohnmobil','Mobile Home',gain({hp:90,ms:6})],
  ['notanker thermoskanne','Seemannsgarn','Sailor’s Yarn',when(low,heal(18))],
  // --- Extras --------------------------------------------------------------------------------------------
  ['klarschuhe duesenrucksack','Raketenstart','Lift-off',when(flash,sparks(6))],
  ['kampfschuhe magnetklinge','Nahkampfschule','Melee School',vs('close',12)],
  ['kampfschuhe schnellfeuergurt','Stiefel und Kugeln','Boots and Bullets',gain({as:20})],
  ['eisenschuhe ankerkette','Kettensprenger','Chain Breaker',gain({ar:25})],
  ['funkenschuhe donnerfeder','Barfuß im Gewitter','Barefoot in a Storm',when(time(4),chain(3))],
  ['funkenschuhe blitzableiter','Statisch geladen','Static Charge',when(flash,chain(5))],
  ['sparschwein goldzahn','Zahngold','Tooth Gold',rich(14)],
  ['sparschwein goldene-hand','Notgroschen','Nest Egg',when(clear,coins(60))],
  ['stammkarte tauschmuenze','Stammkunde','Regular Customer',when(clear,coins(45))],
  ['stammkarte werkzeugtasche','Werkstattrabatt','Workshop Discount',when(clear,core())],
  ['weisse-weste porzellanhaut','Blütenweiß','Spotless White',during('clean',16)],
  ['jagdguertel lupe','Fährtenleser','Tracker',vs('elite',18)],
  ['thermoskanne heilkreis','Teepause','Tea Break',when(clear,heal(12))],
  ['tauschmuenze waage','Ausgleich','Balance',gain({ad:18,ap:30})],
  ['wuerfelbecher zockerhand','Hausbank','The House',when(crit,coins(3))],
  ['wuerfelbecher chaoswuerfel','Sechserpasch','Double Six',gain({cr:10,ha:10})],
  ['gluecksklee gluecksrad','Glückspilz','Lucky Devil',when(kill(20),core(),heal(6))],
  ['gluecksklee sparschwein','Glücksschwein','Lucky Pig',rich(12),when(clear,coins(20))],
  ['kompass schatzkarte','Das Kreuz auf der Karte','X Marks the Spot',when(clear,core())],
  ['kompass sternenspeer','Polarstern','North Star',vs('far',16)],
  ['siebenmeiler windschuhe','Über alle Berge','Over the Hills',when(flash,haste(35))],
  ['notizbuch lupe','Spurensicherung','Forensics',dmg(7)],
  ['feuerzeug doppelkerze','Geburtstag','Birthday',when(kill(5),burn(3),heal(2))],
  ['werkzeugtasche geschuetz','Heimwerker','Handyman',when(time(5),sparks(5))],
  ['startglocke kriegstrommel','Alle auf Position','Places, Everyone',when(wave,rage(25,8))],
  ['schatzkarte enterhaken','Piratenleben','A Pirate’s Life',when(kill(18),coins(80))],
  ['schneekugel eiszeit','Kleine Eiszeit','Little Ice Age',when(wave,chill(55),guard(12))],
  ['schneekugel winteruhr','Winterschlaf','Hibernation',tough('still',18)],
  // --- Abilities -----------------------------------------------------------------------------------------
  ['duesenrucksack meteor','Raumfahrt','Space Travel',when(cast(4),stars(3))],
  ['stille-sekunde zeitstopp','Atemlos','Breathless',gain({ha:22})],
  ['eisatem schockwelle','Kältewelle','Cold Wave',when(cast(4),chill(50))],
  ['prallschild bergkristall','Panzerglas','Bulletproof Glass',during('guard',16)],
  ['kettenblitz klingensprung','Blitzbesuch','Flying Visit',when(cast(4),chain(5))],
  ['rueckspultaste zeitmaschine','Gestern','Yesterday',when(cast(7),soon(1.5))],
  ['doppelgaenger spiegelkoenig','Wer ist wer','Who Is Who',when(hurt,veil)],
  ['doppelgaenger schattenkrone','Schattentheater','Shadow Theatre',when(kill(7),bugs(2))],
  ['zeitlupe zeitstopp','Zeitvertreib','Pastime',when(time(10),slow)],
  ['klingensprung phasenklinge','Zwischen den Bildern','Between the Frames',when(flash,rage(22,3))],
  ['windmauer federleicht','Aufwind','Updraught',during('run',14)],
  ['fallenkiste schatzkarte','Vergrabene Falle','Buried Trap',when(kill(9),burst(2.6,140))],
  ['sternenregen nachthimmel','Sternennacht','Starry Night',when(time(4),stars(2))],
  ['schwarzes-loch weltenkette','Schwerkraft','Gravity',when(skill(9),pull)],
  ['titanenform gegengewicht','Kolossalstatue','Colossal Statue',part('ar','hp',250)],
  ['horizontstrahl sternenspeer','Lichtjahr','Light Year',when(hit(6),beam)],
  ['hakenwurf pendelaxt','Herzlich willkommen','A Warm Welcome',when(cast(3),pull)],
  ['feuerspur funkenschuhe','Heiße Sohlen','Hot Soles',when(time(3),fire('#ff9a5c'))],
  ['heilkreis klangkristall','Kurort','Health Resort',when(cast(5),heal(4))],
  ['geschuetz uhrwerkherz','Automatik','Automatic',when(time(4),sparks(5))],
  ['schockwelle klangschale','Gong','Gong',when(cast(5),burst(2.4,150))],
  ['tarnkappe messerfaecher','Meuchelmord','Assassination',when(flash,rage(24,3))],
  ['klingenwirbel kreisklingen','Mähdrescher','Combine Harvester',vs('close',18)],
  ['enterhaken siebenmeiler','Seiltänzer','Tightrope Walker',cool(15)],
  ['verwandlungsstab tauschmuenze','Taschenspieler','Sleight of Hand',when(cast(7),stun(1.5))],
  // --- Prismatic -----------------------------------------------------------------------------------------
  ['turmhoch turmschild','Turmbau','Tower Building',gain({hp:150,ar:15})],
  ['winzling riesenfaeller','David und Goliath','David and Goliath',vs('big',18)],
  ['krone-ohne-kratzer weisse-weste','Tadellos','Immaculate',during('clean',20)],
  ['krone-ohne-kratzer sammlerkrone','Doppelte Krönung','Double Coronation',dmg(12)],
  ['allesfresser jagdguertel','Vielfraß','Glutton',grow(kill(12),'hp',6,600)],
  ['vier-seelen seelenglas','Fünfte Seele','The Fifth Soul',when(kill(5),stars(2))],
  ['sichelschnitt koenigsdorn','Erntezeit','Harvest Time',when(hit(6),burst(2.2,100))],
  ['gewitterkrone blitzableiter','Faradayscher Käfig','Faraday Cage',when(hurt,chain(6),guard(5))],
  ['zeitzuender uhrwerkherz','Countdown','Countdown',when(time(9),burst(4,160))],
  ['kaefernest wurzelwerk','Unter der Rinde','Beneath the Bark',when(kill(5),bugs(1))],
  ['kreisklingen kreissaege','Umlaufbahn','Orbit',when(time(4),leaves(6))],
  ['sternenspeer sonnenklinge','Tag und Nacht','Day and Night',gain({ad:20,cr:8})],
  ['zockerhand gluecksrad','Rien ne va plus','Rien ne va plus',when(kill(15),coins(90))],
  ['wundertuete chaoswuerfel','Überraschung','Surprise',dmg(10)],
  ['phasenklinge siebenmeiler','Phasensprung','Phase Leap',when(flash,ready,dash(.8))],
  ['glaskanone porzellanhaut','Elefant im Laden','Bull in a China Shop',during('clean',22)],
  ['drachenherz meteor','Drachenfeuer','Dragonfire',when(skill(8),burn(4))],
  ['zeitmaschine sonnenuhr','Zeitreisende','Time Travellers',gain({ha:25})],
  ['blutkelch blutmond','Festmahl','Feast',when(kill(4),heal(4))],
  ['goldene-hand stammkarte','Geldadel','Old Money',rich(15)],
  ['kernreaktor kernmagnet','Kernfusion','Nuclear Fusion',when(kill(25),core())],
  ['weltenkette kettenblitz','Kettenreaktion','Chain Reaction',when(skill(5),chain(5))],
  ['eiszeit reifzepter','Gletscher','Glacier',vs('slowed',16)],
  ['phoenixfeder zweites-leben','Neun Leben','Nine Lives',when(low,heal(25),rage(25,5))],
  ['alchemistenkoffer giftflasche','Hausapotheke','Medicine Cabinet',when(clear,heal(10)),dmg(6)],
  ['dauerfeuer kampfschuhe','Im Vorbeigehen','In Passing',during('run',16)],
  ['federleicht windschuhe','Fliegengewicht','Flyweight',gain({ms:12})],
  ['nachthimmel mondscherbe','Vollmond','Full Moon',when(cast(4),stars(2))],
  ['waage gegengewicht','Im Gleichgewicht','In Balance',part('ad','ap',25)],
  ['schattenkrone stille-sekunde','Schattenreich','Realm of Shades',when(kill(8),veil)],
  ['gegenbild doppelgaenger','Wer ist wer?','Who Is Who?',when(cast(4),echo)],

  // --- Three of a kind ------------------------------------------------------------------------------------
  ['sonnenklinge mondscherbe sternenspeer','Himmelskörper','Celestial Bodies',when(hit(8),stars(4)),dmg(10)],
  ['feuerzeug glutklinge drachenherz','Flammenmeer','Sea of Flames',vs('burning',25),when(kill(3),burn(4))],
  ['eisfaust reifzepter hagelkorn','Ewiges Eis','Eternal Ice',vs('slowed',22),when(kill(4),chill(55),burst(2,110))],
  ['donnerfeder kettenblitz blitzableiter','Dreifachblitz','Triple Lightning',when(hit(6),chain(8)),when(time(6),chain(8))],
  ['blutegel blutharnisch blutmond','Blutgericht','Blood Court',gain({ls:5,hp:200}),during('hurt',22)],
  ['rueckspultaste zeitlupe sonnenuhr','Herr der Uhren','Master of Clocks',gain({ha:30}),when(cast(6),slow)],
  ['stoppuhr winteruhr uhrwerkherz','Uhrenladen','Clock Shop',when(time(5),soon(1),sparks(6))],
  ['kompass schatzkarte enterhaken','Schatzinsel','Treasure Island',when(clear,core(2)),rich(10)],
  ['igelpanzer stachelkette schmerzspeicher','Dornröschen','Sleeping Beauty',when(hurt,leaves(12),stun(1)),gain({ar:20})],
  ['faecherlinse wurfholz spiegelprisma','Spiegelkabinett','Hall of Mirrors',when(cast(3),echo),gain({ap:30})],
  ['riesenherz waldherz drachenherz','Drei Herzen','Three Hearts',gain({hp:350}),when(time(8),heal(6))],
  ['nachtlaterne doppelkerze saugkerze','Lichterfest','Festival of Lights',when(kill(3),burn(3),sparks(4)),gain({ap:30})],
  ['wuerfelbecher gluecksklee zockerhand','Glückssträhne','Lucky Streak',gain({cr:15}),when(crit,coins(4))],
  ['sparschwein stammkarte tauschmuenze','Bankgeheimnis','Banking Secrecy',when(clear,coins(120)),rich(10)],
  ['rammbock wuchtring gegengewicht','Unaufhaltsam','Unstoppable',when(hit(4),burst(2.4,120),stun(.6)),gain({ar:20})],
  ['nebelschleier tarnkappe doppelgaenger','Nie dagewesen','Never There',when(time(7),veil),during('clean',20)],
  ['kaefernest nachtfalter schneckenhaus','Krabbelgruppe','Creepy Crawlies',when(time(4),bugs(2)),gain({hp:120})],
  ['bohrbolzen splitterpfeil dreifachsehne','Der volle Köcher','The Full Quiver',when(hit(4),beam,sparks(5))],
  ['notizbuch tintenfass runenstein','Das letzte Kapitel','The Last Chapter',grow(kill(8),'ap',1,150),dmg(8)],
  ['klangkristall klangschale startglocke','Orchester','Orchestra',when(cast(3),guard(6),sparks(4)),gain({ha:15})],
  ['federkissen porzellanhaut glaskanone','Zerbrechlich','Fragile',during('clean',30)],
  ['seelenglas seelenpumpe vier-seelen','Seelenwanderung','Migration of Souls',when(kill(4),heal(3),sparks(6))],
  ['windschuhe donnerfeder federleicht','Zugvogel','Bird of Passage',during('run',26),gain({ms:8})],
  ['blutschwur riesenherz','Versprechen gehalten','Promise Kept',lift('Deine Health schrumpft nicht mehr','your Health no longer shrinks')],
  ['gierzahn thermoskanne','Endlich satt','Full at Last',lift('Er nagt nicht mehr an dir','it no longer gnaws at you')],
  ['bleikrone duesenrucksack','Schwerelos','Weightless',lift('Du läufst so schnell wie vorher','you walk as fast as before')],
  ['glassehne porzellanhaut','Bruchsicher','Shatterproof',lift('Du nimmst nicht mehr Schaden als sonst','you take no more damage than usual')],
  ['stummbuch klangschale','Vorgelesen','Read Aloud',lift('Deine Angriffe machen wieder vollen Schaden','your attacks deal full damage again')],
  ['rastuhr schneckenhaus','Endlich Ruhe','Peace at Last',lift('Flash ist so schnell bereit wie sonst','Flash is ready as fast as usual')],
  ['henkersauge lupe','Zweiter Blick','Second Look',lift('Auch Angriffe ohne Crit machen vollen Schaden','attacks that are no crit deal full damage too')],
  ['ungeduld stoppuhr','Zeit für Tee','Time for Tea',lift('Dein Schaden sinkt nie unter den normalen Wert','your damage never drops below the normal value')],
  ['kernfresser kernmagnet','Voller Napf','Full Bowl',lift('Er frisst keine Kerne mehr und schläft nie','it eats no more cores and never sleeps')],
  ['koeder fallenkiste','In die Falle','Into the Trap',lift('Es kommen nicht mehr Gegner als sonst','no more enemies come than usual')],
  ['splitterherz waldherz','Verheilt','Healed Up',lift('Dein Q kostet keine Health mehr','your Q no longer costs Health')],
  ['einzelgaenger doppelgaenger','Zu zweit allein','Alone Together',lift('Jedes andere Item nimmt nur noch 3 % weg','every other item only takes 3% away')],
  // --- Small ones, for the first shops ---------------------------------------------------------------------
  ['kieselstein gummiband','Zwille','Catapult',when(hit(5),sparks(2))],
  ['murmel kieselstein','Schulhof','Schoolyard',when(hit(8),burst(1,70))],
  ['kreide murmel kieselstein','Hinkelkasten','Hopscotch',when(hit(6),burst(1.4,80)),gain({ms:3})],
  ['gummiband stecknadel','Bürobedarf','Office Supplies',gain({as:6,cr:4})],
  ['papierflieger windrad','Herbstwind','Autumn Breeze',during('run',9)],
  ['briefmarke papierflieger','Per Flugzeug','By Airmail',when(flash,sparks(3))],
  ['papierflieger briefmarke abholschein','Poststelle','Mail Room',when(clear,coins(45)),when(flash,sparks(4))],
  ['streichholz kerzenstummel','Stromausfall','Power Cut',vs('burning',11)],
  ['streichholz kerzenstummel gluehwuermchen','Ein Licht geht auf','Let There Be Light',when(kill(4),burn(2),sparks(2)),gain({ap:15})],
  ['streichholz kohlestueck','Grillabend','Barbecue',when(kill(6),burn(2))],
  ['kaugummi luftballon','Kaugummiblase','Bubble Gum',when(hurt,push)],
  ['kreide trillerpfeife','Sportstunde','Gym Class',when(wave,haste(22,8))],
  ['trillerpfeife eieruhr','Nachspielzeit','Extra Time',when(time(9),stun(.8))],
  ['regenschirm seifenblase','Regentag','Rainy Day',when(wave,guard(9))],
  ['sandburg regenschirm','Nordseeküste','Seaside',tough('still',12)],
  ['sandburg sandkorn','Strandurlaub','Beach Holiday',when(clear,heal(8))],
  ['sandkorn eieruhr','Sanduhr','Hourglass',gain({ha:10})],
  ['sandkorn kohlestueck','Unter Druck','Under Pressure',tough('hurt',12)],
  ['windrad luftballon','Jahrmarkt','Funfair',gain({ms:5})],
  ['seifenblase luftballon windrad','Kindergeburtstag','Children’s Party',during('run',14),when(flash,sparks(5))],
  ['luftballon stecknadel','Peng!','Pop!',when(flash,burst(1.7,100))],
  ['luftballon gluehwuermchen','Laternenumzug','Lantern Parade',when(time(6),sparks(3))],
  ['wuerfelzucker kerzenstummel','Geburtstagskuchen','Birthday Cake',when(kill(8),heal(2),sparks(2))],
  ['wuerfelzucker pflaster','Aufgeschlagenes Knie','Scraped Knee',when(hurt,heal(2))],
  ['stecknadel wollknaeuel','Nähkästchen','Sewing Box',when(crit,chill(25))],
  ['wollknaeuel aufziehmaus','Katz und Maus','Cat and Mouse',when(hit(7),stun(.4))],
  ['wollknaeuel geflecktes-ei','Nestwärme','Cosy Nest',gain({hp:60,rg:1})],
  ['eieruhr geflecktes-ei','Frühstücksei','Boiled Egg',during('healthy',8)],
  ['aufziehmaus zahnrad','Blechspielzeug','Tin Toys',gain({ha:6,ms:3})],
  ['murmel gluehwuermchen','Leuchtkugel','Glowing Marble',when(cast(4),sparks(2))],
  ['knospe gluehwuermchen','Sommernacht','Summer Night',gain({ap:12,rg:1})],
  ['raupe knospe','Frühlingserwachen','Spring Awakening',when(clear,heal(10))],
  ['raupe knospe geflecktes-ei','Werden und wachsen','Growing Up',gain({hp:100,rg:2}),dmg(5)],
  ['angelhaken raupe','Lebender Köder','Live Bait',when(kill(30),core())],
  ['zwiebel pflaster','Hausmittel','Home Remedy',tough('hurt',12)],
  ['stempelkarte abholschein','Zettelwirtschaft','Paperwork',when(clear,coins(25))],
  ['stempelkarte stammkarte','Treuepunkte','Loyalty Points',rich(8)],
  ['rubbellos briefmarke','Kleines Glück','Small Fortune',when(kill(20),coins(25))],
  ['rubbellos gluecksklee','Losbude','Raffle Booth',when(kill(18),coins(50))],
  ['kieselstein kurzklinge','Erster Schliff','First Edge',gain({ad:5})],
  ['streichholz funkenstein','Zündfunke','Tinder Spark',when(skill(6),burn(2))],
  ['wollknaeuel blechweste','Gestrickt und genietet','Knitted and Riveted',gain({ar:8})],
  ['pflaster moosperle','Naturheilkunde','Natural Remedies',when(clear,heal(6))],
  ['windrad wanderschuhe','Sonntagsspaziergang','Sunday Stroll',gain({ms:4})],
  ['stecknadel zielauge','Punktlandung','Spot On',when(crit,sparks(2))],
  ['zahnrad taktkugel','Feinmechanik','Precision Work',when(cast(6),soon(.5))],
  ['seifenblase nebelschleier','Schaumbad','Bubble Bath',when(clear,heal(8)),tough('healthy',8)],
  ['aufziehmaus uhrwerkherz','Aufgezogen','Wound Up',when(time(7),haste(30,3))],
  ['kaugummi fallenkiste','Klebrige Angelegenheit','A Sticky Business',when(kill(7),chill(45))],
  ['regenschirm windmauer','Sturmfest','Stormproof',when(hurt,guard(5))],
  ['gummiband fernrohr','Weitschuss','Long Shot',far(8)],
  ['murmel spiegelprisma','Murmelbahn','Marble Run',when(cast(5),beam)],
  // --- Medium ones -------------------------------------------------------------------------------------------
  ['wetzstein glutklinge','Frisch geschliffen','Freshly Honed',vs('full',26)],
  ['wetzstein pendelaxt','Messerschmiede','Cutlery Works',when(hit(5),burst(1.6,90))],
  ['wetzstein sichelschnitt','Der Schnitter','The Reaper',vs('weak',16)],
  ['dampfkessel ofenpanzer','Volldampf voraus','Full Steam Ahead',when(cast(4),burn(3))],
  ['dampfkessel rammbock','Dampflok','Steam Engine',when(flash,burst(2.2,110))],
  ['dampfkessel zwiebel','Zwiebelsuppe','Onion Soup',when(clear,heal(10)),gain({hp:60})],
  ['kettenhemd ankerkette','Schweres Eisen','Heavy Iron',gain({ar:18,hp:60})],
  ['kettenhemd turmschild','Ritterschlag','Knighted',tough('run',13)],
  ['reiseapotheke thermoskanne','Gut vorbereitet','Well Prepared',when(clear,heal(12))],
  ['reiseapotheke heilkreis','Erste Hilfe','First Aid',when(low,heal(16)),gain({hp:60})],
  ['rennfahne startglocke','Pole-Position','Pole Position',when(wave,haste(35,8))],
  ['rennfahne siegeslauf','Ehrenrunde','Lap of Honour',when(kill(4),haste(25,3))],
  ['zielwasser adlerauge','Ruhige Hand','Steady Hand',gain({cr:10})],
  ['zielwasser fernrohr','Aus sicherer Entfernung','From a Safe Distance',vs('far',14)],
  ['zielwasser notizbuch','Beobachterposten','Spotter’s Notes',vs('full',22)],
  ['wetzstein zielwasser rennfahne','Mehrkampf','Triathlon',dmg(8),gain({as:15})],
  ['dampfkessel kettenhemd reiseapotheke','Für alles gerüstet','Ready for Anything',gain({hp:150,ar:12}),when(cast(6),guard(6))],
  // --- What grows up ------------------------------------------------------------------------------------------
  ['jungdrache drachenherz','Familienbande','Family Ties',when(time(4),burn(3)),dmg(5)],
  ['jungdrache drachenfluegel','Erster Flug','Maiden Flight',when(flash,burst(2.6,120),burn(3))],
  ['druckdiamant bergkristall','Edelsteinader','Vein of Gems',tough('guard',15)],
  ['druckdiamant kugelfang','Unzerbrechlich','Unbreakable',tough('still',22)],
  ['kaiserfalter nachtfalter','Schmetterlinge im Bauch','Butterflies in the Stomach',when(time(5),bugs(1)),gain({ms:4})],
  ['kaiserfalter federleicht','Flügelschlag','Wingbeat',gain({ms:10}),during('run',10)],
  ['vollbluete waldherz','Blütezeit','In Full Flower',gain({rg:4,hp:120})],
  ['vollbluete wurzelwerk','Von der Wurzel bis zur Blüte','From Root to Flower',grow(clear,'hp',6,300)],
  ['perle goldzahn','Strahlendes Lächeln','Radiant Smile',rich(10),dmg(4)],
  ['perle schatzkarte','Perlentaucher','Pearl Diver',when(kill(20),core())],
  ['perle druckdiamant','Schmuckkästchen','Jewellery Box',dmg(11)],
  ['jungdrache kaiserfalter vollbluete','Alle erwachsen','All Grown Up',dmg(12),gain({hp:250})],
  // --- Trophies -------------------------------------------------------------------------------------------------
  ['sternenkern sternenregen','Supernova','Supernova',when(kill(5),stars(3))],
  ['sternenkern kernreaktor','Kernspaltung','Nuclear Fission',when(kill(10),burst(3.6,170))],
  ['kronzacken schattenkrone','Machtwechsel','Change of Power',when(kill(6),sparks(5))],
  ['kronzacken krone-ohne-kratzer','Krönungstag','Coronation Day',dmg(11)],
  ['brutei kaefernest','Volles Nest','Full Nest',when(time(5),bugs(2))],
  ['brutei geflecktes-ei','Ei neben Ei','Side by Side',when(time(8),bugs(1)),gain({hp:60})],
  ['stundenzeiger stoppuhr','Zeitnahme','Timekeeping',when(time(5),soon(.8))],
  ['stundenzeiger uhrwerkherz','Punkt zwölf','Twelve Sharp',when(time(12),burst(5,190))],
  ['drachenfluegel windschuhe','Drachenreiter','Dragon Rider',gain({ms:8}),during('run',10)],
  ['drachenfluegel blitzableiter','Himmelszorn','Wrath of the Sky',when(flash,chain(6))],
  ['drachenfluegel eisblume','Eis und Donner','Ice and Thunder',when(flash,chill(50),chain(4))],
  ['eisblume winteruhr','Frostnacht','Night of Frost',vs('slowed',15)],
  ['eisblume reifzepter','Raureif','Hoarfrost',when(skill(7),chill(50))],
  ['marionettenkreuz doppelgaenger','Puppenspiel','Puppet Show',when(kill(6),bugs(2))],
  ['marionettenkreuz schattenkrone','Strippenzieher','Pulling the Strings',dmg(11)],
  ['krakenarm hakenwurf','Fangfrisch','Fresh Catch',when(hit(6),pull)],
  ['krakenarm enterhaken','Seeungeheuer','Sea Monster',when(kill(5),chill(45),burst(1.8,110))],
  ['steinauge steinmantel','Versteinert','Petrified',tough('still',18),vs('slowed',10)],
  ['steinauge eisfaust','Kalter Blick','Cold Stare',when(hit(7),stun(1))],
  ['sonnenfinsternis sonnenklinge','Korona','Corona',when(crit,burst(2,100))],
  ['sonnenfinsternis mondscherbe','Letztes Viertel','Last Quarter',gain({ap:35})],
  ['sternenkern sonnenfinsternis nachthimmel','Sternwarte','Observatory',when(time(4),stars(3)),gain({ap:30})],
  ['kronzacken steinauge krakenarm','Trophäenwand','Trophy Wall',dmg(18)],
  // --- The large newcomers: attack ------------------------------------------------------------------------------
  ['heimkehrer siebenmeiler','Heimweh','Homesick',when(flash,leaves(10),dash(.6))],
  ['heimkehrer wurfholz','Heimspiel','Home Game',when(hit(8),echo)],
  ['fallamboss gegengewicht','Schwerer Fall','A Heavy Fall',when(hit(10),anvil)],
  ['fallamboss federleicht','Feder und Blei','Feather and Lead',gain({ad:25,ms:6})],
  ['fallamboss luftballon','Zeichentrick','Cartoon Logic',when(flash,anvil)],
  ['fallamboss eisenschuhe','Eisenwaren','Ironmongery',gain({ad:12,ar:16})],
  ['bowlingkugel dominostein','Spielzimmer','Playroom',when(kill(3),sparks(4))],
  ['bowlingkugel rammbock','Alle Neune','Strike!',when(kill(5),boulder)],
  ['bowlingkugel wuchtring','Abgeräumt','Clean Sweep',vs('close',15)],
  ['fadenkreuz fernrohr','Im Visier','In Your Sights',when(first,mark(14))],
  ['fadenkreuz adlerauge','Ein Schuss, ein Treffer','One Shot, One Hit',gain({cd:40})],
  ['fadenkreuz jagdguertel','Hochsitz','Hunting Stand',during('still',15)],
  ['dominostein kettenblitz','Einer nach dem anderen','One After Another',when(kill(3),chain(6))],
  ['dominostein schlussstrich','Der letzte Stein','The Last Tile',vs('weak',18)],
  ['zielscheibe zielwasser','Volltreffer','Direct Hit',gain({cr:12})],
  ['zielscheibe kopfgeldbrief','Vogelfrei','Outlawed',vs('elite',24)],
  ['zielscheibe sternenspeer','Ins Schwarze','Dead Centre',when(hit(6),beam)],
  ['wechselklinge zwillingsdolche','Links, rechts','Left, Right',when(swap,sparks(2))],
  ['wechselklinge tauschmuenze','Wechselgeld','Small Change',when(kill(6),coins(20))],
  ['wechselklinge klingensprung','Reihum','Taking Turns',when(flash,double),gain({as:12})],
  ['steinschleuder steinmantel','Steinzeit','Stone Age',during('rock',24)],
  ['steinschleuder winzling','Lausbub','Little Rascal',vs('big',22)],
  ['steinschleuder felsenwurf','Steinbruch','Quarry',when(hit(8),boulder)],
  ['kerbholz notizbuch','Buchführung','Bookkeeping',grow(kill(10),'ad',1,70)],
  ['kerbholz jagdguertel','Jagdsaison','Hunting Season',vs('elite',20)],
  ['kerbholz jahresring','Aus einem Holz','Of the Same Wood',when(clear,heal(10)),gain({hp:120})],
  ['wackelkontakt blitzableiter','Kurzschluss','Short Circuit',when(time(5),chain(8))],
  ['wackelkontakt wuerfelbecher','Zufallsgenerator','Random Generator',dmg(9)],
  ['wackelkontakt kondensator','Überspannung','Power Surge',when(skill(5),chain(6))],
  ['goldene-kugel goldene-hand','Goldrausch','Gold Rush',rich(18)],
  ['goldene-kugel goldzahn','Vierundzwanzig Karat','Twenty-Four Carat',when(elite,coins(60)),dmg(5)],
  ['goldene-kugel weitblick','Ein einziger Schuss','A Single Shot',vs('full',34)],
  ['haftladung zeitzuender','Zündschnur','Fuse Wire',when(hit(10),burst(2.2,110))],
  ['haftladung fallenkiste','Minenfeld','Minefield',when(kill(5),burst(2,110))],
  ['haftladung klammeraffe','Klette','Like a Burr',when(hit(8),tangle(.6))],
  ['zwischenruf trillerpfeife','Abgepfiffen','Whistled Off',when(poke,stun(.6))],
  ['zwischenruf klangschale','Ruhe bitte','Silence, Please',when(hurt,stun(1))],
  ['zwischenruf schlussstrich','Das letzte Wort','The Last Word',vs('busy',28)],
  ['kurbel geschuetz','Drehorgel','Barrel Organ',when(stand(2),leaves(6))],
  ['kurbel dauerfeuer','Warmgelaufen','Warmed Up',gain({as:24})],
  ['kurbel uhrwerkherz','Volle Umdrehung','Full Turn',when(time(5),haste(30,4))],
  ['muenzwurf tauschmuenze','Kopf an Kopf','Neck and Neck',when(kill(5),coins(12))],
  ['muenzwurf wunschbrunnen','Münzen im Brunnen','Coins in the Fountain',when(cast(3),coins(8))],
  ['muenzwurf glueckssieben','Einarmiger Bandit','One-Armed Bandit',when(kill(7),coins(40)),gain({cr:7})],
  ['klammeraffe wollknaeuel','Kuscheltier','Cuddly Toy',gain({hp:90,ad:8})],
  ['klammeraffe enterhaken','Von Ast zu Ast','From Branch to Branch',when(flash,sparks(6),dash(.8))],
  ['klammeraffe popcornmaschine','Zoobesuch','A Trip to the Zoo',when(time(5),popcorn(8))],
  ['mahngebuehr stoppuhr','Überfällig','Overdue',vs('old',28)],
  ['mahngebuehr buecherwurm','Stadtbücherei','Public Library',gain({ap:25}),vs('old',12)],
  ['mahngebuehr leihausweis','Leihfrist','Loan Period',rich(10),dmg(6)],
  ['mahngebuehr stempelkarte','Amtsgang','Red Tape',vs('old',20)],
  ['feuerwerk startglocke','Silvester','New Year’s Eve',when(kill(6),rocket)],
  ['feuerwerk sternenregen','Großes Finale','Grand Finale',when(ult,rocket,stars(6))],
  ['feuerwerk feuerzeug','Wunderkerze','Sparkler',when(hit(7),burn(3))],
  ['feuerwerk zeitzuender','Lange Lunte','Long Fuse',when(time(8),rocket)],
  ['sollbruchstelle rostbrecher','Materialermüdung','Metal Fatigue',when(hit(10),crack(3))],
  ['sollbruchstelle glaskanone','Sprung im Glas','Crack in the Glass',vs('weak',20)],
  ['abrisskugel ankerkette','Kugel am Bein','Ball and Chain',gain({hp:150,ar:12})],
  ['abrisskugel kreisklingen','Karussell','Merry-Go-Round',vs('close',20)],
  ['abrisskugel rennfahne','Abbruchunternehmen','Wrecking Crew',during('run',13)],
  ['football fanghandschuh','Zwei Sportarten','Two Kinds of Sport',when(miss,haste(25,3))],
  ['football kampfschuhe','Angriffsspiel','Attacking Play',during('run',16)],
  ['football trillerpfeife','Anpfiff','Kick-Off',when(wave,haste(30,10)),gain({ms:4})],
  ['football hakenwurf','Einwurf','Throw-In',when(cast(4),pull,stun(.6))],
  ['wanderpokal siegeslauf','Siegerehrung','Award Ceremony',when(kill(5),rage(12,4)),gain({as:10})],
  ['wanderpokal kronzacken','Titelverteidiger','Defending Champion',vs('boss',24),dmg(4)],
  ['wanderpokal rennfahne','Erster Platz','First Place',dmg(8)],
  ['wanderpokal sammlerkrone','Vitrine','Display Cabinet',dmg(11)],
  // --- The large newcomers: magic -------------------------------------------------------------------------------
  ['kaffeekanne thermoskanne','Kaffeefahrt','Coffee Run',gain({ms:8,ha:8})],
  ['kaffeekanne stille-sekunde','Kaffeepause','Coffee Break',when(cast(5),soon(1))],
  ['kaffeekanne eieruhr','Guten Morgen','Good Morning',when(wave,haste(26,10),soon(2))],
  ['kaffeekanne klarschuhe','Hellwach','Wide Awake',gain({ha:14})],
  ['wetterhahn blitzableiter','Blitzeinschlag','Lightning Strike',when(time(5),chain(7))],
  ['wetterhahn schneekugel','Wetterbericht','Weather Report',when(wave,chill(50),guard(14)),gain({ap:18})],
  ['wetterhahn sonnenuhr','Heiter bis wolkig','Sunny Spells',gain({ap:28}),during('healthy',6)],
  ['wetterhahn gewitterkrone','Unwetterwarnung','Severe Weather Warning',when(crit,chain(4))],
  ['radiergummi kreide','Tafeldienst','Blackboard Duty',when(cast(4),wipe)],
  ['radiergummi tintenfass','Tintenkiller','Ink Remover',when(cast(4),wipe),gain({ap:20})],
  ['radiergummi nebelschleier','Spurlos','Without a Trace',when(calm(6),veil)],
  ['wunschbrunnen sparschwein','Erspartes','Savings',during('wealthy',18)],
  ['wunschbrunnen goldene-hand','König Midas','King Midas',when(cast(4),coins(15)),rich(8)],
  ['wunschbrunnen wunderlampe','Vier Wünsche','Four Wishes',gain({ap:45})],
  ['lesezeichen buecherwurm','Eselsohr','Dog-Ear',gain({ap:20,ha:6})],
  ['lesezeichen notizbuch','Seite für Seite','Page by Page',grow(cast(12),'ap',1,90)],
  ['lesezeichen rueckspultaste','Wo waren wir?','Where Were We?',when(cast(6),soon(1.2))],
  ['buecherwurm sammlerkrone','Vollständige Sammlung','Complete Collection',dmg(12)],
  ['buecherwurm raupe','Nimmersatt','Never Full',grow(clear,'ap',2,80)],
  ['thermoschock eisatem','Heiß und kalt','Hot and Cold',vs('slowed',12),vs('burning',12)],
  ['thermoschock glutklinge','Abgeschreckt','Quenched',when(skill(9),crack(3))],
  ['thermoschock eisblume','Auftauen','Thawing',when(skill(7),burn(4))],
  ['thermoschock alchemistenkoffer','Chemieunterricht','Chemistry Lesson',when(skill(7),fire('#b7e34d'))],
  ['lavalampe saugkerze','Stimmungslicht','Mood Lighting',when(time(6),heal(2),burn(2))],
  ['lavalampe ofenpanzer','Magmakammer','Magma Chamber',when(time(5),fire('#ff7ac0'))],
  ['lavalampe luftballon','Die Siebziger','The Seventies',when(kill(7),fire('#ff7ac0'))],
  ['lavalampe eisblume','Gegensätze','Opposites',vs('burning',10),vs('slowed',10)],
  ['notenblatt klangkristall','Dreiklang','Triad',when(cast(3),sparks(5))],
  ['notenblatt kriegstrommel','Marschmusik','Marching Band',when(cast(4),rage(14,4)),gain({ms:5})],
  ['notenblatt kuckucksuhr','Kammermusik','Chamber Music',when(time(6),chain(5),heal(1))],
  ['sternbild sternenregen','Sternschnuppe','Shooting Star',when(cast(4),stars(3))],
  ['sternbild kompass','Nach den Sternen','By the Stars',gain({ap:22,ms:4})],
  ['flaschenpost notanker','SOS','Mayday',when(low,veil,soon(3)),gain({hp:80})],
  ['flaschenpost schatzkarte','Strandgut','Flotsam',when(clear,parcel),rich(8)],
  ['flaschenpost krakenarm','Tiefsee','Deep Sea',when(flash,tangle(1),chill(50))],
  ['farbkasten spiegelprisma','Farbenlehre','Colour Theory',when(skill(6),sparks(5))],
  ['farbkasten kreide','Kunstunterricht','Art Class',gain({ap:22})],
  ['farbkasten regenbogen','Alle Farben','Every Colour',dmg(12)],
  ['farbkasten dreidbrille','Rot und Blau','Red and Blue',gain({ad:16,ap:22})],
  ['schreibmaschine tintenfass','Großer Roman','The Great Novel',when(skill(5),letters(2))],
  ['schreibmaschine runenstein','Druckbuchstaben','Block Letters',gain({ap:32})],
  ['schreibmaschine schlussstrich','Punkt am Ende','Full Stop',when(kill(6),burst(2.2,120))],
  ['zylinderhut kartentrick','Abrakadabra','Abracadabra',when(cast(5),bunny)],
  ['zylinderhut verwandlungsstab','Zaubershow','Magic Show',when(flash,stun(1.5),sparks(4))],
  ['zylinderhut tarnkappe','Und weg!','And Gone!',when(flash,veil)],
  ['zylinderhut brutei','Osterhase','Easter Bunny',when(kill(10),bunny),gain({hp:80})],
  ['brennglas lupe','Ameisen in Gefahr','Ants Beware',vs('small',16)],
  ['brennglas sonnenklinge','Sonnenbrand','Sunburn',when(hit(6),burn(3))],
  ['brennglas sonnenfinsternis','Sonnenwende','Solstice',gain({ap:36})],
  ['brennglas horizontstrahl','Brennpunkt','Focal Point',when(skill(8),beam),gain({ap:12})],
  ['brieftaube donnerfeder','Vogelschwarm','Flock of Birds',when(hit(8),letters(2))],
  ['brieftaube abholschein','Einschreiben','Registered Mail',when(kill(9),letters(3))],
  ['brieftaube kettenbrief','Posteingang','Inbox',when(kill(5),letters(3))],
  ['kettenbrief weltenkette','Weitersagen','Pass It On',when(kill(3),chain(6))],
  ['kettenbrief giftflasche','Virus','Contagion',when(kill(5),fire('#b7e34d'))],
  ['kondensator gewitterkrone','Umspannwerk','Substation',when(ult,chain(12)),gain({ap:26})],
  ['kondensator kernreaktor','Kraftwerk','Power Plant',when(cast(5),soon(1),chain(5))],
  ['kondensator sternenkern','Sonnenkollektor','Solar Panel',gain({ap:34})],
  ['zugabe nachklang','Von vorn','Da Capo',when(cast(5),echo),gain({ha:8})],
  ['zugabe startglocke','Vorhang auf','Curtain Up',when(wave,soon(4),rage(15,8))],
  ['zugabe notenblatt','Applaus','Applause',when(ult,haste(40,8),rage(25,8))],
  ['aufklappbuch turmschild','Papierburg','Paper Castle',when(wave,fort,guard(16)),gain({ar:6})],
  ['aufklappbuch geschuetz','Verteidigungslinie','Line of Defence',when(time(8),fort)],
  ['aufklappbuch lesezeichen','Bilderbuch','Picture Book',when(cast(5),fort)],
  ['aufklappbuch turmhoch','Wolkenkratzer','Skyscraper',when(time(9),fort),gain({hp:100})],
  ['taschenrechner sparschwein','Zinseszins','Compound Interest',when(clear,coins(55)),rich(8)],
  ['taschenrechner kerbholz','Eins im Sinn','Carry the One',dmg(9)],
  ['taschenrechner glueckssieben','Rechenfehler','Miscalculation',when(skill(8),burst(2.2,100))],
  ['taschenlampe nachtlaterne','Nachtwache','Night Watch',gain({ap:30})],
  ['taschenlampe gluehwuermchen','Zeltlager','Summer Camp',when(time(5),sparks(4))],
  ['taschenlampe schattenkrone','Schattenspiel','Shadow Play',when(kill(8),bugs(2))],
  ['taschenlampe horizontstrahl','Fernlicht','Full Beam',when(cast(4),beam),far(6)],
  // --- The large newcomers: defence -----------------------------------------------------------------------------
  ['bandsalat rueckspultaste','Bleistift im Rad','Pencil in the Reel',when(hurt,soon(.6))],
  ['bandsalat filmrolle','Filmriss','Torn Film',when(time(7),tangle(.8))],
  ['bandsalat stachelkette','Verheddert','All Tangled Up',when(hurt,tangle(.6))],
  ['airbag rammbock','Aufprall','Crash Test',when(hurt,burst(1.6,130))],
  ['airbag federkissen','Weiche Landung','Soft Landing',tough('healthy',15)],
  ['airbag duesenrucksack','Schleudersitz','Ejector Seat',when(low,veil,push,heal(14)),gain({ms:5})],
  ['stoppschild kugelfang','Bis hierhin','This Far',tough('still',20)],
  ['stoppschild rote-karte','Hausverbot','Banned for Life',when(poke,stun(.8))],
  ['stoppschild wegweiser','Verkehrserziehung','Road Safety Lesson',when(time(8),scare(1.5))],
  ['versicherungspolice zweites-leben','Lebensversicherung','Life Insurance',when(low,heal(20),coins(150))],
  ['versicherungspolice porzellanhaut','Schadensfall','A Claim Is Filed',when(hurt,coins(4))],
  ['versicherungspolice airbag','Gut abgesichert','Fully Covered',gain({hp:160}),when(hurt,guard(4))],
  ['vogelscheuche windmauer','Auf freiem Feld','Out in the Fields',when(time(9),scare(1.6)),gain({hp:80})],
  ['vogelscheuche waldherz','Erntedank','Harvest Festival',when(clear,heal(14)),gain({hp:100})],
  ['vogelscheuche doppelgaenger','Strohmann','Straw Man',when(calm(7),guard(12))],
  ['vogelscheuche sichelschnitt','Kornfeld','Cornfield',when(hit(7),leaves(6))],
  ['stehaufmaennchen eisenlunge','Unverwüstlich','Indestructible',when(hurt,heal(2)),gain({hp:120})],
  ['stehaufmaennchen gegengewicht','Tiefer Schwerpunkt','Low Centre of Gravity',gain({hp:100,ar:16})],
  ['stehaufmaennchen phoenixfeder','Immer wieder','Time and Again',when(low,heal(30),rage(20,6))],
  ['rueckendeckung steinmantel','Fels in der Brandung','Rock in the Surf',tough('rock',20),gain({ar:12})],
  ['rueckendeckung tarnkappe','Versteck','Hiding Place',during('rock',26)],
  ['rueckendeckung steinschleuder','Schützengraben','Trench',during('rock',20),tough('rock',12)],
  ['rettungsring notanker','Mann über Bord','Overboard',when(low,veil,guard(25)),gain({hp:120})],
  ['rettungsring sandburg','Badewetter','Swimming Weather',when(clear,heal(10)),gain({hp:60})],
  ['rettungsring flutwelle','Land in Sicht','Land Ahoy',when(cast(6),guard(10)),gain({ms:5})],
  ['mosaik werkzeugtasche','Handarbeit','Handiwork',when(clear,core())],
  ['mosaik porzellanhaut','Scherben bringen Glück','Lucky Shards',gain({cr:12}),tough('clean',6)],
  ['mosaik sammlerkrone','Kunstsammlung','Art Collection',dmg(11)],
  ['fanghandschuh wurfholz','Fang!','Catch!',when(miss,sparks(4))],
  ['fanghandschuh staubsauger','Alles meins','All Mine',when(calm(4),wipe)],
  ['hamsterbacken thermoskanne','Vorratskammer','Larder',when(clear,heal(16)),gain({hp:60})],
  ['hamsterbacken brummkreisel','Hamsterrad','Hamster Wheel',during('run',12),gain({ms:4})],
  ['hamsterbacken blutegel','Vollgesogen','Soaked Full',gain({ls:5})],
  ['hamsterbacken allesfresser','Große Klappe','Big Mouth',grow(kill(10),'hp',5,500)],
  ['haaresbreite federleicht','Um ein Haar','By a Whisker',when(miss,rage(14,3))],
  ['haaresbreite weisse-weste','Tanz auf der Klinge','Dancing on the Blade',during('clean',18)],
  ['haaresbreite klingensprung','Nassrasur','Close Shave',when(miss,leaves(5))],
  ['schuldschein goldzahn','Pfandhaus','Pawn Shop',rich(14)],
  ['schuldschein blutvertrag','Das Kleingedruckte','The Small Print',during('hurt',26)],
  ['schuldschein sparschwein','Auf Pump','On Credit',thrift(6)],
  ['kuckucksuhr stoppuhr','Zur vollen Stunde','On the Hour',when(time(6),soon(.7))],
  ['kuckucksuhr brutei','Untergeschoben','Cuckoo in the Nest',when(time(7),bugs(1))],
  ['kuckucksuhr vogelscheuche','Vogelkunde','Birdwatching',when(time(8),scare(1.5),heal(1))],
  ['kuckucksuhr stundenzeiger','Viertel nach zwölf','Quarter Past Twelve',when(time(12),rocket,heal(3))],
  ['brummkreisel kreissaege','Drehwurm','Dizzy Spell',during('run',15)],
  ['brummkreisel aufziehmaus','Spielzeugkiste','Toy Box',gain({ms:5,ar:6})],
  ['brummkreisel windschuhe','Wirbelwind','Whirlwind',tough('run',16)],
  ['brummkreisel klingenwirbel','Pirouette','On Pointe',gain({as:14,ms:4})],
  ['rucksack kompass','Weltreise','World Tour',when(clear,coins(50)),gain({ms:5})],
  ['rucksack reiseapotheke','Wanderung','Hiking Trip',when(clear,heal(12)),gain({hp:80})],
  ['rucksack schatzkarte','Abenteuerlust','Wanderlust',when(kill(25),core())],
  ['rucksack winzling','Handgepäck','Hand Luggage',gain({hp:60,ms:6})],
  ['springteufel wuchtring','Kinnhaken','Uppercut',vs('close',16)],
  ['springteufel zauberfaust','Linke Gerade','Left Jab',when(hit(6),stun(.5))],
  ['springteufel zylinderhut','Überraschungsgast','Surprise Guest',when(flash,burst(2,110))],
  ['gegenpol magnetklinge','Magnetfeld','Magnetic Field',when(time(5),wipe)],
  ['gegenpol kernmagnet','Nordpol, Südpol','North and South',when(kill(28),core())],
  ['gegenpol schwarzes-loch','Abstoßend','Repulsive',when(hurt,push,chill(40))],
  ['matroschka winzling','Die Kleinste','The Smallest One',gain({ms:8}),tough('hurt',8)],
  ['matroschka vier-seelen','Eine in der anderen','One inside Another',when(low,heal(20),veil),gain({hp:100})],
  ['matroschka schneckenhaus','Drei Wände','Three Walls',gain({hp:120,ar:10})],
  ['spinnennetz fallenkiste','Fliegenfänger','Flytrap',vs('stuck',26)],
  ['spinnennetz kaefernest','Acht Beine mehr','Eight More Legs',when(kill(6),bugs(1))],
  ['spinnennetz stecknadel','Altweibersommer','Gossamer',when(crit,chill(28))],
  ['spinnennetz steinauge','Starr vor Schreck','Scared Stiff',vs('stuck',20),vs('slowed',8)],
  // --- The large newcomers: abilities ---------------------------------------------------------------------------
  ['rueckfahrkarte siebenmeiler','Kurztrip','Short Trip',when(flash,rage(20,3)),cool(10)],
  ['rueckfahrkarte zeitmaschine','Rückblende','Flashback',when(cast(5),soon(1.4))],
  ['rueckfahrkarte geisterzug','Fahrplan','Timetable',when(cast(6),soon(1)),gain({ms:5})],
  ['fernbedienung zeitlupe','Standbild','Still Frame',when(cast(6),slow),vs('slowed',10)],
  ['fernbedienung stille-sekunde','Stummfilm','Silent Film',when(cast(6),wipe),gain({ha:10})],
  ['popcornmaschine filmrolle','Kinoabend','A Night at the Cinema',when(kill(4),popcorn(7))],
  ['popcornmaschine feuerwerk','Volksfest','Village Fair',when(kill(5),popcorn(10))],
  ['popcornmaschine allesfresser','Der große Eimer','The Jumbo Bucket',when(kill(9),heal(4),popcorn(8))],
  ['felsenwurf schockwelle','Erdrutsch','Landslide',when(cast(4),boulder)],
  ['felsenwurf titanenform','Riesenspielzeug','Giant’s Toy',gain({hp:160}),vs('close',8)],
  ['rochade turmschild','Königsflügel','Kingside',when(flash,guard(12))],
  ['rochade schachuhr','Zugzwang','Your Move',when(stand(3),soon(1))],
  ['rochade kronzacken','Schach dem König','Check',vs('boss',28)],
  ['staubsauger hakenwurf','Großputz','Spring Cleaning',when(cast(5),pull,wipe)],
  ['staubsauger schwarzes-loch','Alles weg','All Gone',when(cast(4),pull),vs('close',8)],
  ['staubsauger fliegender-teppich','Unter den Teppich gekehrt','Swept under the Rug',when(time(6),wipe)],
  ['staubsauger weisse-weste','Porentief rein','Spick and Span',during('clean',15)],
  ['luftpost brieftaube','Expresslieferung','Express Delivery',when(clear,parcel),when(kill(10),letters(3))],
  ['luftpost duesenrucksack','Fallschirmsprung','Parachute Jump',when(flash,burst(1.8,110))],
  ['luftpost kompass','Sendung verfolgt','Parcel Tracked',when(kill(25),parcel),gain({ms:5})],
  ['regieklappe filmrolle','Zweite Einstellung','Take Two',when(skill(8),echo)],
  ['regieklappe zeitlupe','Actionszene','Action Scene',vs('slowed',16)],
  ['kartentrick gluecksklee','Vier Asse','Four Aces',gain({cr:12})],
  ['kartentrick joker','Ass im Ärmel','Ace up Your Sleeve',amp(25),dmg(6)],
  ['rote-karte football','Platzverweis','Sent Off',when(elite,rage(25,6))],
  ['rote-karte adlerauge','Videobeweis','Video Replay',when(crit,mark(12))],
  ['geisterzug dampfkessel','Nachtzug','Night Train',when(ult,express),gain({ap:20})],
  ['geisterzug schattenkrone','Geisterstunde','Witching Hour',when(kill(12),express)],
  ['flutwelle regenschirm','Hochwasser','High Water',when(ult,guard(20),wipe)],
  ['flutwelle ankerkette','Sturmflut','Storm Surge',when(time(7),chill(50),push)],
  ['flutwelle krakenarm','Meeresgrund','Sea Bed',when(skill(8),tangle(.5)),gain({hp:80})],
  ['wegweiser kompass','Verlaufen','Lost',when(time(9),scare(2))],
  ['wegweiser wanderschuhe','Rundweg','Round Trip',gain({hp:40,ms:4})],
  ['sofortbild lupe','Beweisfoto','Photographic Evidence',vs('elite',20)],
  ['sofortbild eiszeit','Eingefroren','Frozen in Time',when(cast(5),stun(1.4)),vs('stuck',12)],
  ['sofortbild andenken','Fotoalbum','Photo Album',gain({hp:90,ad:8,ap:12})],
  // --- The large newcomers: prismatic ones and extras -----------------------------------------------------------
  ['joker zockerhand','Volles Haus','Full House',amp(28),spins(1)],
  ['joker chaoswuerfel','Wilde Karte','Wild Card',dmg(12)],
  ['leihausweis notizbuch','Ausgeliehen','On Loan',gain({ad:12,ap:20})],
  ['leihausweis lesezeichen','Vorlesestunde','Story Time',when(cast(5),heal(3)),gain({ap:20})],
  ['verstaerker klangkristall','Rückkopplung','Feedback',when(cast(5),burst(1.8,120))],
  ['verstaerker kriegstrommel','Lauter!','Louder!',amp(32)],
  ['verstaerker glaskanone','Volle Lautstärke','Full Volume',dmg(12)],
  ['chamaeleon tarnkappe','Gut getarnt','Well Disguised',when(calm(8),veil)],
  ['chamaeleon spiegelkoenig','Nachahmer','Copycat',when(cast(6),bugs(2))],
  ['chamaeleon farbkasten','Farbwechsel','Change of Colour',gain({ad:18,ap:26})],
  ['schachuhr sonnenuhr','Bedenkzeit','Time to Think',during('still',18)],
  ['schachuhr steinmantel','Geduldsspiel','A Game of Patience',tough('still',20)],
  ['perpetuum-mobile gegengewicht','Energieerhaltung','Conservation of Energy',gain({ha:22})],
  ['perpetuum-mobile kurbel','Schwungrad','Flywheel',when(kill(4),haste(25,4))],
  ['glueckssieben gluecksklee','Siebter Himmel','Seventh Heaven',when(kill(7),heal(7))],
  ['schneeballsystem hagelkorn','Schneeballschlacht','Snowball Fight',when(hit(6),chill(40))],
  ['schneeballsystem schneekugel','Schneemann','Snowman',gain({hp:150}),vs('slowed',8)],
  ['roter-knopf zeitzuender','Drei, zwei, eins','Three, Two, One',when(time(10),burst(3.4,170))],
  ['roter-knopf fernbedienung','Falscher Knopf','Wrong Button',when(cast(7),burst(2.8,150))],
  ['roter-knopf notanker','Notbremse','Emergency Brake',when(low,slow,stun(2),heal(10)),dmg(6)],
  ['wunderlampe goldene-hand','Tausend Goldstücke','A Thousand Gold Coins',rich(16)],
  ['wunderlampe fliegender-teppich','Tausendundeine Nacht','A Thousand and One Nights',gain({ap:32,ms:5})],
  ['regenbogen goldzahn','Topf voll Gold','Pot of Gold',when(clear,coins(100)),rich(8)],
  ['regenbogen regenschirm','Nach dem Regen','After the Rain',when(clear,heal(10)),gain({as:12})],
  ['regenbogen spiegelprisma','Lichtbrechung','Refraction',when(hit(7),beam)],
  ['adventskalender schneekugel','Heiligabend','Christmas Eve',when(clear,parcel),gain({hp:60})],
  ['adventskalender kerzenstummel','Erster Advent','The First Candle',when(clear,heal(8)),gain({ap:12})],
  ['adventskalender stoppuhr','Vorfreude','Anticipation',grow(clear,'as',1,40)],
  ['adventskalender wundertuete','Zwei Geschenke','Two Presents',when(clear,parcel),gain({cr:6})],
  ['testament schuldschein','Erbstreit','A Disputed Will',rich(12)],
  ['testament phoenixfeder','Auferstehung','Resurrection',when(low,heal(25)),gain({hp:120})],
  ['testament tintenfass','Mit Siegel','Signed and Sealed',gain({ap:30})],
  ['testament kronzacken','Thronfolger','Heir to the Throne',dmg(10)],
  ['fliegender-teppich federleicht','Auf Wolken','On Cloud Nine',during('run',14),gain({ms:6})],
  ['fliegender-teppich drachenfluegel','Erste Klasse','First Class',during('run',8),gain({ms:8})],
  ['generalschluessel schatzkarte','Schatzkammer','Treasure Chamber',when(clear,coins(50)),when(kill(32),core())],
  ['generalschluessel stammkarte','Schlüsselkind','Latchkey Kid',thrift(6)],
  ['generalschluessel enterhaken','Einbrecher','Burglar',cool(14),rich(5)],
  ['dreidbrille filmrolle','In drei Dimensionen','In Three Dimensions',dmg(11)],
  ['dreidbrille lupe','Räumliches Sehen','Depth Perception',during('few',18)],
  ['kaugummiautomat muenzwurf','Passend zahlen','Exact Change',when(kill(7),coins(18))],
  ['kaugummiautomat luftballon','Riesenblase','A Giant Bubble',when(hurt,push,guard(3))],
  ['kaugummiautomat sparschwein','Taschengeld','Pocket Money',thrift(4),rich(4)],
  ['andenken perle','Muschelkette','Shell Necklace',gain({hp:100,ap:18})],
  ['andenken sandburg','Letzter Ferientag','Last Day of the Holidays',when(clear,heal(10)),gain({hp:50})],
  ['andenken tauschmuenze','Flohmarkt','Flea Market',thrift(5)],
  // --- Old friends, new ideas -----------------------------------------------------------------------------------
  ['blutkelch saugkerze','Nachtisch','Dessert',when(kill(5),heal(3)),gain({ls:3})],
  ['alchemistenkoffer seifenblase','Reagenzglas','Test Tube',when(cast(5),fire('#8fe0d0'))],
  ['eisenschuhe titanenform','Schwerer Schritt','Heavy Tread',when(time(6),burst(1.6,110))],
  ['angelhaken krakenarm','Der große Fang','The Big One',when(kill(9),pull,burst(1.6,110))],
  ['marionettenkreuz klammeraffe','Kasperletheater','Puppet Theatre',when(kill(8),scare(2))],
  ['kreissaege kaefernest','Sägemehl','Sawdust',during('crowd',20)],
  ['weitblick nebelschleier','Aus dem Nebel','Out of the Mist',when(calm(5),double),far(5)],
  ['koenigsdorn schachuhr','Bauernopfer','Pawn Sacrifice',vs('boss',20),vs('elite',10)],
  ['winteruhr wetterhahn','Kälteeinbruch','Cold Snap',when(calm(6),chill(55)),gain({ap:15})],
  ['bergkristall schatzkarte','Kristallhöhle','Crystal Cave',during('guard',10),when(kill(35),core())],
  ['stossstab gegenpol','Persönlicher Abstand','Personal Space',when(miss,push),gain({ar:10})],
  ['prallschild fanghandschuh','Zurück an Absender','Return to Sender',when(miss,letters(2))],
  ['jagdhorn wegweiser','Treibjagd','Driven Hunt',vs('elite',12),when(elite,haste(30,6))],
  ['sturmzeichen fliegender-teppich','Turbulenzen','Turbulence',when(miss,chain(4))],
  ['seelenglas geisterzug','Seelenzug','Train of Souls',when(kill(14),express)],
  ['nachtfalter lavalampe','Lampenfieber','Stage Fright',when(kill(6),bugs(1)),gain({ap:10})],
  ['rachegeist mahngebuehr','Letzte Mahnung','Final Notice',when(hurt,mark(20)),vs('old',14)],
  ['kugelfang vogelscheuche','Lockvogel','Decoy',when(hurt,bunny)],
  ['blutharnisch schuldschein','Blutgeld','Blood Money',when(hurt,coins(3)),gain({hp:80})],
  ['ehrgeiz wanderpokal','Immer die Nummer eins','Always Number One',grow(kill(15),'ad',1,60)],
  ['hexenspitze zylinderhut','Spitz und rund','Pointed and Round',gain({ap:26})],
  ['hexenspitze notenblatt','Zauberspruch','Incantation',when(cast(4),burst(1.6,100))],
  ['echofunken heimkehrer','Ruf ins Tal','A Call across the Valley',when(hit(6),sparks(4))],
  ['fiebermaske thermoschock','Schüttelfrost','The Shivers',when(skill(8),chill(40),burn(2))],
  ['restglut feuerwerk','Neujahrsmorgen','New Year’s Morning',vs('burning',16)],
  ['leerennadel radiergummi','Nichts bleibt','Nothing Remains',when(cast(5),wipe),vs('weak',8)],
  ['letzte-linie stoppschild','Nicht weiter','No Further',tough('hurt',20),gain({ar:8})],
  ['schuppenhaut jungdrache','Erste Häutung','First Moult',gain({hp:120,ar:8})],
  ['feuerspur lavalampe','Lavastrom','Lava Flow',when(time(6),fire('#ff7ac0'))],
  ['zeitstopp schachuhr','Die Uhr steht','Clock Stopped',when(stand(3),slow)],
  ['wundertuete kaugummiautomat','Jeden Tag etwas','Something Every Day',when(clear,parcel),gain({as:8})],
  ['blutkelch wanderpokal','Siegertrunk','Victory Drink',when(elite,heal(12),rage(20,5))],
  ['waage taschenrechner','Genau abgewogen','Weighed Exactly',gain({ad:14,ap:24})],
  ['sollbruchstelle dominostein','Dünnes Eis','Thin Ice',when(kill(6),crack(4))],
  ['kaugummi klammeraffe','Klebt wie verrückt','Sticks like Mad',when(hit(9),tangle(.4))],
  ['wuerfelzucker brummkreisel','Zuckerschock','Sugar Rush',when(kill(5),haste(20,3)),gain({ms:3})],
  ['angelhaken rettungsring','Angelurlaub','Fishing Trip',when(clear,heal(8),coins(10))],
  ['kohlestueck dampfkessel','Heizer','Stoker',when(cast(6),burn(3)),gain({ap:10})],
  ['kohlestueck geisterzug','Dampf ablassen','Letting Off Steam',when(ult,burst(3,160)),gain({ap:8})],
  ['zwiebel hamsterbacken','Vorrat für den Winter','Winter Supplies',gain({hp:80,rg:1})],
  ['rubbellos wunderlampe','Drei Wünsche frei','Three Free Wishes',spins(1),gain({cr:4})],
  ['rubbellos muenzwurf','Freigerubbelt','Scratch and Win',spins(1),rich(4)],
  ['flinkdolch zielauge','Flinke Finger','Nimble Fingers',gain({as:5,cr:2})],
  ['rotglas wanderschuhe','Frischer Mut','Fresh Courage',gain({hp:50,ms:2})],
  ['blutzahn flinkdolch','Schneller Biss','Quick Bite',when(hit(8),heal(1))],
  ['rotglas blechweste','Dicke Haut','A Thick Hide',tough('healthy',7)],
  ['kurzklinge zielauge','Gut gezielt','Well Aimed',vs('full',12)],
  ['funkenstein moosperle','Feenstaub','Fairy Dust',when(cast(3),heal(1))],
  ['kerzenstummel wuerfelzucker luftballon','Geburtstagsfeier','Birthday Party',when(kill(6),sparks(3),heal(1)),gain({as:6})],
  ['sandburg sandkorn angelhaken','Ferien am Meer','Holiday by the Sea',when(clear,heal(10)),gain({hp:70,rg:1})],
  ['aufziehmaus zahnrad eieruhr','Tick, tack','Tick, Tock',when(time(7),soon(.6)),gain({ha:6})],
  ['kieselstein gummiband papierflieger','Unfug','Mischief',when(hit(6),sparks(3)),far(4)],
  ['regenschirm luftballon windrad','Davongeflogen','Carried Away',when(flash,guard(6)),gain({ms:6})],
  ['stempelkarte abholschein rubbellos','Im Kiosk','At the Kiosk',spins(1),when(clear,coins(40))],
  // --- The newcomers in threes ----------------------------------------------------------------------------------
  ['lesezeichen buecherwurm mahngebuehr','Lesesaal','Reading Room',gain({ap:40,ha:10}),when(cast(3),soon(.6))],
  ['sternbild nachthimmel sternenkern','Milchstraße','Milky Way',when(skill(7),stars(3)),gain({ap:35})],
  ['brieftaube kettenbrief luftpost','Hauptpostamt','Main Post Office',when(kill(4),letters(4)),when(clear,parcel)],
  ['fernbedienung filmrolle bandsalat','Videoabend','Movie Night',when(time(6),slow),dmg(12)],
  ['regieklappe filmrolle popcornmaschine','Premiere','Premiere',when(kill(4),popcorn(8)),dmg(10)],
  ['rochade schachuhr turmhoch','Schachmatt','Checkmate',vs('boss',25),when(stand(3),rage(25,4))],
  ['kartentrick zockerhand wuerfelbecher','Spielkasino','Casino',when(cast(4),coins(20)),gain({cr:10}),spins(2)],
  ['geisterzug rueckfahrkarte wegweiser','Endstation','End of the Line',when(kill(10),express),gain({ms:8})],
  ['flutwelle flaschenpost rettungsring','Schiffbruch','Shipwreck',gain({hp:200,ap:30}),when(low,veil,heal(20))],
  ['verstaerker notenblatt kriegstrommel','Rockkonzert','Rock Concert',amp(35),when(cast(3),burst(1.6,130))],
  ['perpetuum-mobile uhrwerkherz zahnrad','Ewiges Uhrwerk','Endless Clockwork',gain({ha:20}),when(kill(3),soon(.4))],
  ['glueckssieben gluecksrad kaugummiautomat','Spielhalle','Arcade',spins(2),when(kill(7),coins(30)),gain({cr:7})],
  ['schneeballsystem eiszeit eisfaust','Lawine','Avalanche',vs('slowed',16),when(kill(7),chill(60),burst(2,130))],
  ['regenbogen farbkasten spiegelprisma','Kunterbunt','All the Colours',gain({ad:20,ap:30}),when(hit(8),sparks(4))],
  ['feuerwerk popcornmaschine luftballon','Rummelplatz','Fun Park',when(kill(5),rocket,popcorn(6))],
  ['stehaufmaennchen brummkreisel springteufel','Spielwarenladen','Toy Shop',gain({hp:200,ar:18}),when(hurt,push,leaves(6))],
  ['steinschleuder felsenwurf rueckendeckung','Felsenfest','Solid as a Rock',during('rock',26),tough('rock',20),when(hit(8),boulder)],
  ['goldene-kugel muenzwurf taschenrechner','Kassensturz','Counting the Cash',rich(16),when(crit,coins(1)),dmg(5)],
  ['airbag stoppschild rueckfahrkarte','Straßenverkehr','Rush Hour',gain({ar:22,ms:6}),when(hurt,push,stun(.6))],
  ['fadenkreuz zielscheibe goldene-kugel','Meisterschütze','Marksman',vs('full',30),gain({cr:12,cd:30})],
  ['wetterhahn regenbogen sonnenuhr','Aprilwetter','April Weather',when(time(6),stars(3),chill(30)),gain({ap:30})],

  ['schwarzes-loch meteor nachthimmel','Ende der Welt','End of the World',when(skill(7),stars(4)),when(cast(4),pull)]
]

const combos = list.map(([need,de,en,...effects]) => {
  const on = {}
  // Two effects of one combo keep their own counters.
  effects.forEach((e, i) => { for (const k in e.on) { const before = on[k]
    const own = {stat:a => a[1],more:a => a[1],turn:a => a[1],hit:a => a[2],skill:a => a[2],kill:a => a[2],mul:a => a[2],hurt:a => a[2],strong:a => a[2]}[k] ?? (a => a[1]), slot = {hit:2,skill:2,kill:2,mul:2,hurt:2,strong:2}[k] ?? 1
    const f = (...a) => { const b = own(a), all = [...a]; if (b && i) all[slot] = b['x'+i] ??= {}; return e.on[k](...all) }
    on[k] = !before ? f : k==='mul' || k==='strong' ? (...a) => before(...a)*f(...a) : k==='hurt' ? (g, n, ...a) => f(g,before(g,n,...a),...a) : (...a) => { before(...a); f(...a) }
  } })
  return {id:need.replaceAll(' ','+'),need:need.split(' '),de,en,text:{de:effects.map(e => e.de).join(' '),en:effects.map(e => e.en).join(' ')},k:effects.reduce((n, e) => n+e.k,0),on}
})
// How strong a combo is, from 1 to 4
const force = c => c.k<8 ? 1 : c.k<14 ? 2 : c.k<24 ? 3 : 4
const comboOf = Object.fromEntries(combos.map(c => [c.id,c]))
// The joker stands in for one missing item: the two strongest combos that would need only that. It can not be itself and someone else.
const linksOf = ids => {
  const all = combos.filter(c => c.need.every(id => ids.includes(id)))
  if (!ids.includes('joker')) return all
  const lack = c => c.need.filter(id => !ids.includes(id))
  return [...all,...combos.filter(c => lack(c).length===1 && !c.need.includes('joker') && !byId[lack(c)[0]].secret).sort((a, b) => b.k-a.k).slice(0,2)]
}
// The places in a bag that belong to a combo. The joker takes the place of what is missing.
const placesOf = (bag, c) => {
  const at = id => bag.findIndex(b => b.id===id || b.mate?.id===id)
  return [...new Set(c.need.map(id => at(id)<0 ? at('joker') : at(id)))].filter(n => n>=0).sort((a, b) => a-b)
}
const fitting = id => combos.filter(c => c.need.includes(id))
// What this item would do for you: the combos it completes, and sets of three that it brings to two
function chances(bag, id) {
  const own = inside(bag).map(b => b.id), list = own.includes(id) ? [] : fitting(id), missing = c => c.need.filter(x => x!==id && !own.includes(x)).length
  return {full:list.filter(c => !missing(c)),part:list.filter(c => c.need.length===3 && missing(c)===1)}
}

Object.assign($out,{inside,combos,force,comboOf,linksOf,placesOf,fitting,chances})
})
define('phase-shift/large.js',($need, $out) => {
// More large items. How a row is written stands in craft.js, what they look like on the field in props.js.
let inside; $need('phase-shift/combos.js',m => { inside = m.inside })
let about,again,alive,bite,byId,cool,every,follow,grow,lean,life,loan,magic,mate,nth,own,plain,pow,pure,rabbit,ring,row,shove,smash,speed,still,thick,thing,tower,train,val; $need('phase-shift/craft.js',m => { about = m.about; again = m.again; alive = m.alive; bite = m.bite; byId = m.byId; cool = m.cool; every = m.every; follow = m.follow; grow = m.grow; lean = m.lean; life = m.life; loan = m.loan; magic = m.magic; mate = m.mate; nth = m.nth; own = m.own; plain = m.plain; pow = m.pow; pure = m.pure; rabbit = m.rabbit; ring = m.ring; row = m.row; shove = m.shove; smash = m.smash; speed = m.speed; still = m.still; thick = m.thick; thing = m.thing; tower = m.tower; train = m.train; val = m.val })
let TAU,ahead,angle,clamp,dist,near,wrap; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; clamp = m.clamp; dist = m.dist; near = m.near; wrap = m.wrap })

// --- Helpers ------------------------------------------------------------------------------------------------

// The attack that is just flying off to someone
const bolt = (g, o) => g.bolts.findLast(b => b.first && b.o===o)
// Later, and without a page that watches: the bodies of enemies keep their own counters
const later = (g, left, run) => g.plans.push({left,run})
const safe = (g, n) => { g.hero.safe = Math.max(g.hero.safe,n) }
// The place with the fewest dangers around it
function calmest(g) {
  let best = null, least = Infinity
  for (let i = 0; i<18; i++) {
    const p = g.free(40+g.random()*(g.width-80),40+g.random()*(g.height-80),g.hero.r)
    const bad = g.foes.reduce((n, o) => n+Math.max(0,1-dist(o,p)/260),0)+g.warns.filter(w => g.touches(w,p,30)).length*3+g.pools.filter(q => dist(q,p)<q.r+20).length*2+dist(p,g.hero)/900
    if (bad<least) { least = bad; best = p }
  }
  return best
}
// Is a point inside of a triangle, or right beside its edges?
function within(k, o) {
  const side = (a, b) => Math.sign((b.x-a.x)*(o.y-a.y)-(b.y-a.y)*(o.x-a.x)), [a,b,c] = k
  return side(a,b)===side(b,c) && side(b,c)===side(c,a) || [[a,b],[b,c],[c,a]].some(([p,q]) => near(p,q,o,o.r+12))
}
// Everything that sticks to someone goes off
function burstAll(g, o, b) {
  const n = g.v.ad*val(b)/100*o.charges
  o.charges = 0
  g.say('boom')
  g.blast(o.x,o.y,85,n,'item','#ff9a5c')
}
const skies = [
  {de:'Sonne: Du machst mehr Schaden',en:'Sun: you deal more damage'},{de:'Regen: Du heilst mit der Zeit',en:'Rain: you heal over time'},
  {de:'Gewitter: Blitze treffen Gegner',en:'Thunder: lightning strikes enemies'},{de:'Schnee: Gegner sind langsamer',en:'Snow: enemies are slower'},{de:'Wind: Du bist schneller',en:'Wind: you are faster'}
]
// What the days of the calendar hold
const doors = [['ad',2],['ap',3],['hp',22],['ar',3],['as',2],['ha',2],['cr',1],['ms',1]]
const word = {ad:['Attack Damage','Attack Damage'],ap:['Ability Power','Ability Power'],hp:['Health','Health'],ar:['Armor','Armor'],as:['% Attack Speed','% Attack Speed'],ha:['% Cooldown Reduction','% Cooldown Reduction'],cr:['% Crit Chance','% Crit Chance'],ms:['% Move Speed','% Move Speed']}
// Something that someone lends you
const lent = (g, b, test = () => true) => {
  const list = Object.values(byId).filter(i => loan(i) && test(i) && !g.locked.has('item:'+i.id) && !inside(g.bag).some(x => x!==b.mate && x.id===i.id))
  b.mate = list.length ? {id:g.pick(list).id,lent:true,up:b.up || 0} : undefined
  if (b.mate) byId[b.mate.id].on.get?.(g,b.mate)
  return b.mate?.id
}
const borrow = (g, b) => { lent(g,b,i => i.p>=2400) }
const rainbow = ['#ff7a7a','#ffb35c','#ffe45c','#7fe08a','#7fd6ff','#8f9bff','#d08cff']

const large = [
// --- Attack ---------------------------------------------------------------------------------------------------
...row('angriff',[
  ['heimkehrer','Heimkehrer','Homecomer',2900,{ad:30,as:15},'ad as',
    'Deine Angriffe fliegen zu dir zurück und treffen unterwegs alle: {40+4} % Schaden.','Your attacks fly back to you and hit everyone on the way: {}% damage.',
    {hit:(g, o, b, n, at) => g.shoot(angle(at,g.hero),{x:at.x,y:at.y,n:g.v.ad*val(b)/100,key:'item',r:8,speed:760,left:1.2,home:true,loud:true,c:'#ffb87a',met:new Set([o])})}],
  ['fallamboss','Fallamboss','Falling Anvil',3000,{ad:40},'ad ad',
    'Bei jedem 8. Angriff fällt ein Amboss auf das Ziel: {220+15} % Schaden für alle dort, und sie stehen {0.8+0.05} Sekunden still.','With every 8th attack an anvil falls on the target: {}% damage to everyone there, and they stand still for {} seconds.',
    {hit:(g, o, b, n, at) => {
      if (!nth(b,8)) return
      const p = {x:at.x,y:at.y}
      g.fx.push({kind:'drop',id:'fallamboss',...p,end:.42,left:.42})
      later(g,.4,() => { g.say('thump'); for (const x of g.near(p,75)) g.stun(x,val(b,1)); g.blast(p.x,p.y,75,g.v.ad*val(b)/100,'item','#ffb87a') })
    }}],
  ['bowlingkugel','Bowlingkugel','Bowling Ball',2800,{ad:35,hp:100},'murmel ad',
    'Wen dein Angriff besiegt, der fliegt weiter wie ein Kegel: {90+8} % Schaden für alle im Weg, und sie stehen kurz still.','Whoever your attack defeats flies on like a pin: {}% damage to everyone in the way, and they stand still for a moment.',
    {hit:(g, o, b, n, at) => {
      if (o.hp>0) return
      g.say('thump')
      g.shoot(angle(g.hero,at),{x:at.x,y:at.y,n:g.v.ad*val(b)/100,key:'item',r:Math.max(12,o.r*.8),speed:640,left:.6,c:o.c,look:'pin',id:o.id,loud:true,touch:x => g.stun(x,.5)})
    }}],
  ['fadenkreuz','Fadenkreuz','Crosshair',3200,{ad:30,cr:20},'zielwasser ad',
    'Zielst du {1.5-0.1} Sekunden auf denselben Gegner, wird der nächste Angriff sicher ein Crit und trifft {40+4} % härter.','Aim at the same enemy for {} seconds and the next attack is sure to be a crit and hits {}% harder.',
    {aim:(g, o, b) => b.hot && g.scope===o ? 999 : 0,shot:(g, o, b) => { if (!b.hot || g.scope!==o) return; b.hot = false; b.t = val(b); o.scoped = true },
      strong:(g, o, b) => { if (!o.scoped) return 1; o.scoped = false; return 1+val(b,1)/100 },
      tick:(g, b, dt) => {
        const o = g.focus && g.ready(g.focus) ? g.focus : null
        if (o!==g.scope) { g.scope = o; b.t = val(b); b.hot = false }
        if (o && !b.hot && (b.t = (b.t ?? val(b))-dt)<=0) b.hot = true
        mate(g,b,{kind:'cross',tick:(g, p) => { p.o = g.scope; p.k = b.hot ? 1 : clamp(1-(b.t ?? 1)/val(b),0,1) }})
      }}],
  ['dominostein','Dominostein','Domino',2900,{ad:38,as:8},'ad as',
    'Mehr Schaden als nötig geht nicht verloren: {100+10} % davon springen auf den nächsten Gegner.','More damage than needed is not lost: {}% of it jumps to the next enemy.',
    {dealt:(g, o, b) => {
      const n = o.hp>0 ? 0 : (o.over || 0)*val(b)/100, x = n>1 && g.near(o,320,o)[0]
      if (x) g.bolts.push({x:o.x,y:o.y,o:x,speed:700,r:5,c:'#f4f1ff',look:'domino',land:x => pure(g,x,n)})
    }}],
  ['zielscheibe','Zielscheibe','Bullseye',3000,{ad:28,cr:15},'ad cr',
    'Ein Gegner trägt die Zielscheibe und nimmt {30+2.5} % mehr Schaden, ein Boss die Hälfte davon. Fällt er, ist dein Q sofort bereit.','One enemy wears the bullseye and takes {}% more damage, a boss half of that. When it falls, your Q is ready at once.',
    {tick:(g, b, dt) => {
      cool(b,dt)
      if (g.bull && !(g.bull.hp>0 && g.foes.includes(g.bull))) g.bull = null
      if (!g.bull && !(b.t>0)) g.bull = g.pick(alive(g).filter(o => !o.helper)) ?? null
      mate(g,b,{kind:'bull',tick:(g, p) => { p.o = g.bull }})
    },mul:(g, o, b) => o===g.bull ? 1+val(b)/100*(o.boss ? .5 : 1) : 1,
      kill:(g, o, b) => { if (o!==g.bull) return; g.bull = null; b.t = .4; g.hero.cd.q = 0; g.spark(o.x,o.y,'#ff8a8a',o.r*3,.35) }}],
  ['wechselklinge','Wechselklinge','Switchblade',2800,{ad:25,as:18},'ad as',
    'Greifst du einen anderen Gegner an als zuletzt, trifft es {60+5} % härter.','If you attack another enemy than last time, it hits {}% harder.',
    {strong:(g, o, b) => { const other = g.cutAt!==o; g.cutAt = o; return other ? 1+val(b)/100 : 1 }}],
  ['steinschleuder','Steinschleuder','Slingshot',2700,{ad:30,as:12},'kieselstein gummiband',
    'Stehst du neben einem Felsen, schleudert jeder 3. Angriff einen Brocken durch alle Gegner: {120+9} % Schaden.','Next to a rock, every 3rd attack hurls a chunk through all enemies: {}% damage.',
    {tick:lean,shot:(g, o, b) => { if (g.lean && nth(b,3)) g.shoot(angle(g.hero,o),{n:g.v.ad*val(b)/100,key:'item',r:12,speed:840,left:.75,c:'#c9c4dc',look:'chunk',loud:true}) }}],
  ['kerbholz','Kerbholz','Tally Stick',3000,{ad:35,hp:100},'wetzstein ad',
    'Jeder besiegte Gegner ist eine Kerbe: 1 % mehr Schaden gegen alle seiner Art, bis zu {40+4} %.','Every defeated enemy is a notch: 1% more damage to all of its kind, up to {}%.',
    {kill:(g, o, b) => { if (o.helper) return; b.kinds ??= {}; b.kinds[o.id] = (b.kinds[o.id] || 0)+1 },mul:(g, o, b) => 1+Math.min(val(b),b.kinds?.[o.id] || 0)/100}],
  ['wackelkontakt','Wackelkontakt','Loose Contact',2600,{ad:25,ap:25},'ad ap',
    'Jeder deiner Treffer macht zufällig zwischen {50+6} und {180+8} % Schaden.','Every one of your hits deals between {} and {}% damage at random.',
    {mul:(g, o, b) => (val(b)+g.random()*(val(b,1)-val(b)))/100}],
  ['goldene-kugel','Goldene Kugel','Golden Bullet',3100,{ad:35,cr:10},'ad cr',
    'Alle {10-0.5} Sekunden lädst du sie. Dein nächster Angriff nimmt dann {10+1} % der vollen Health, einem Boss {2.5+0.2} %.','You load it every {} seconds. Your next attack then takes {}% of full Health, {}% from a boss.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),shot:(g, o, b) => { if (b.t>0) return; b.t = val(b); o.gilded = true; Object.assign(bolt(g,o) ?? {},{c:'#ffd75a',r:7}) },
      hit:(g, o, b) => { if (!o.gilded) return; o.gilded = false; g.spark(o.x,o.y,'#ffd75a',o.r*2.4,.3,'burst'); pure(g,o,o.max*val(b,o.boss ? 2 : 1)/100) }}],
  ['haftladung','Haftladung','Sticky Charge',2900,{ad:28,ap:30},'kaugummi streichholz',
    'Jeder Angriff klebt eine Ladung an den Gegner. Fällt er oder kleben 8 an ihm, gehen sie hoch: je {35+3} % Schaden für alle daneben.','Every attack sticks a charge to the enemy. When it falls or carries 8 of them, they go off: {}% damage each to everyone nearby.',
    {hit:(g, o, b) => { if (o.hp<=0) return; o.charges = (o.charges || 0)+1; if (o.charges>7) burstAll(g,o,b) },kill:(g, o, b) => { if (o.charges) burstAll(g,o,b) }}],
  ['zwischenruf','Zwischenruf','Interjection',2800,{cr:20,as:15},'cr as',
    'Deine Crits brechen angekündigte Angriffe ab, bei einem Boss alle {8-0.5} Sekunden.','Your crits stop announced attacks, those of a boss every {} seconds.',
    {hit:(g, o, b, n, at, crit) => {
      if (!crit || o.hp<=0 || !g.warns.some(w => w.o===o && !w.leap) || o.boss && !again(o,'hushed',g.time,val(b))) return
      g.hush(o)
      g.word(o.x,o.y-o.r*1.6,'!','#ffdc94',26,.6)
    }}],
  ['kurbel','Kurbel','Crank',2900,{as:30,ad:12},'zahnrad as',
    'Im Stehen kurbelst du dich hoch: jede Sekunde {8+0.7} % mehr Attack Speed, bis zu 6-mal. Beim Laufen lässt es wieder nach.','Standing still you crank yourself up: {}% more Attack Speed every second, up to 6 times. It winds down while you walk.',
    {tick:(g, b, dt) => { b.w = clamp((b.w || 0)+(still(g) ? dt : -dt*2),0,6); const n = Math.floor(b.w); if (n!==(b.n || 0)) { b.n = n; g.dirty = true } },stat:(v, b) => { v.as += val(b)*(b.n || 0) }}],
  ['muenzwurf','Münzwurf','Coin Toss',2800,{ad:22,cr:15},'zielwasser cr',
    'Jeder Crit wirft eine Münze. Kopf: {50+4} % mehr Schaden. Zahl: etwa {4+0.4} Punkte für dich.','Every crit tosses a coin. Heads: {}% more damage. Tails: about {} points for you.',
    {dealt:(g, o, b, kind, n, crit) => {
      if (!crit || kind!=='aa') return
      if (g.chance(.5)) { if (o.hp>0) pure(g,o,n*val(b)/100) } else { g.gain(about(g,val(b,1))); g.spark(o.x,o.y-o.r,'#ffdc94',12,.25) }
    }}],
  ['klammeraffe','Klammeraffe','Clinging Monkey',2700,{ad:22,as:18},'ad as',
    'Ein Äffchen springt auf den Gegner, den du angreifst, und haut zweimal pro Sekunde zu: {30+3} % Schaden.','A little monkey jumps onto the enemy you attack and hits it twice a second: {}% damage.',
    {hit:(g, o, b) => { const p = own(g,b); if (p && o.hp>0) p.o = o },tick:(g, b) => mate(g,b,{kind:'thing',id:'klammeraffe',r:13,high:10,o:null,wait:0,tick:(g, p, dt) => {
      if (p.o && !g.ready(p.o)) p.o = g.near(p,170)[0] ?? null
      if (!p.o) return follow(g,p,dt,2.9,34)
      const {o} = p, k = Math.min(1,dt*9)
      p.x += (o.x+o.r*.5-p.x)*k
      p.y += (o.y-o.r*.5-p.y)*k
      if ((p.wait -= dt)>0 || dist(p,o)>o.r+24) return
      p.wait = .5
      g.harm(o,g.v.ad*val(b)/100,'item')
    }})}],
  ['mahngebuehr','Mahngebühr','Late Fee',2800,{ad:30,ha:10},'ad ha',
    'Wer nicht pünktlich fällt, zahlt drauf: Mit jeder Sekunde auf dem Feld nimmt ein Gegner {3+0.2} % mehr Schaden, bis zu {45+3} %, ein Boss die Hälfte davon.','Whoever does not fall on time pays extra: with every second on the field an enemy takes {}% more damage, up to {}%, a boss half of that.',
    {mul:(g, o, b) => 1+Math.min(val(b,1),o.age*val(b))/100*(o.boss ? .5 : 1)}],
  ['feuerwerk','Feuerwerk','Fireworks',2900,{ad:25,ap:25},'streichholz ad',
    'Jeder 10. Kill zündet eine Rakete. Sie explodiert dreimal dort, wo die meisten Gegner stehen.','Every 10th kill lights a rocket. It explodes three times where most enemies stand.',
    {kill:(g, o, b) => {
      if (!nth(b,10)) return
      g.say('rise')
      g.fx.push({kind:'rocket',x:g.hero.x,y:g.hero.y-20,end:.55,left:.55})
      ;['#ff8fc2','#ffe07a','#8fd0ff'].forEach((c, i) => later(g,.5+i*.32,() => {
        const x = thick(g)
        if (!x) return
        const p = g.point(x.x+(g.random()-.5)*50,x.y+(g.random()-.5)*50)
        g.fx.push({kind:'bloom',...p,r:88,c,end:.65,left:.65})
        g.say('boom')
        for (const o of g.near(p,88)) g.harm(o,smash(g)*.8*pow(b),'item')
      }))
    }},{count:b => [b.n || 0,10]}],
  ['sollbruchstelle','Sollbruchstelle','Breaking Point',3000,{ad:32,ha:10},'ad ha',
    'Bei 75, 50 und 25 % Health bricht ein Gegner an und verliert {5+0.5} % davon extra, ein Boss {1.8+0.2} %.','At 75, 50 and 25% Health an enemy cracks and loses another {}% of it, a boss {}%.',
    {after:(g, o, b) => {
      const n = o.cracks || 0
      if (n>2 || o.hp>o.max*(.75-n*.25)) return
      o.cracks = n+1
      g.spark(o.x,o.y,'#ffe0b8',o.r*2.2,.25,'burst')
      pure(g,o,o.max*val(b,o.boss ? 1 : 0)/100)
    }}],
  ['abrisskugel','Abrisskugel','Demolition Ball',3000,{ad:30,hp:200},'ad hp',
    'Eine schwere Kugel hängt an deiner Kette. Je schneller sie schwingt, desto härter trifft sie: bis zu {140+12} % Schaden.','A heavy ball hangs on your chain. The faster it swings, the harder it hits: up to {}% damage.',
    {tick:(g, b) => mate(g,b,{kind:'wreck',r:17,vx:0,vy:0,tick:(g, p, dt) => {
      const {hero} = g, d = dist(p,hero), a = angle(p,hero), reach = 76+hero.r, slow = Math.exp(-dt*.9)
      if (d>reach) { p.vx += Math.cos(a)*(d-reach)*36*dt; p.vy += Math.sin(a)*(d-reach)*36*dt }
      p.vx *= slow
      p.vy *= slow
      Object.assign(p,g.point(p.x+p.vx*dt,p.y+p.vy*dt,p.r))
      const v = Math.hypot(p.vx,p.vy)
      if (v<90) return
      for (const o of g.near(p,p.r)) if (again(o,'swung',g.time,.45)) { g.harm(o,g.v.ad*val(b)/100*Math.min(1,v/280),'item'); shove(g,o,Math.atan2(p.vy,p.vx),46); g.say('thump') }
    }})}],
  ['football','Football','Football',2800,{ad:28,ms:6},'ad ms',
    'Läufst du in den Ball, schießt du ihn. Er prallt unberechenbar ab und reißt alle um: {130+10} % Schaden.','Run into the ball and you kick it. It bounces off unpredictably and knocks everyone over: {}% damage.',
    {tick:(g, b) => mate(g,b,{kind:'thing',id:'football',r:14,x:g.hero.x+60,y:g.hero.y,vx:0,vy:0,tick:(g, p, dt) => {
      const {hero} = g, v = Math.hypot(p.vx,p.vy), d = dist(p,hero), send = (a, n) => { p.vx = Math.cos(a)*n; p.vy = Math.sin(a)*n }
      if (d<p.r+hero.r+6 && v<330 && speed(g)>40) { send(Math.atan2(hero.vy,hero.vx)+(g.random()-.5)*.2,660); g.say('thump') }
      else if (v<70 && d>150) send(angle(p,hero),130) // it rolls back to you
      const to = {x:p.x+p.vx*dt,y:p.y+p.vy*dt}, q = g.free(to.x,to.y,p.r), slow = Math.exp(-dt*.7)
      if (dist(to,q)>.5) send(angle(to,q)+(g.random()-.5)*1.6,Math.hypot(p.vx,p.vy)*.88) // nobody knows where to
      Object.assign(p,q)
      p.vx *= slow
      p.vy *= slow
      if (v>170) for (const o of g.near(p,p.r)) if (again(o,'tackled',g.time,.5)) { g.harm(o,g.v.ad*val(b)/100,'item'); g.stun(o,.6); g.say('thump') }
    }})}],
  ['wanderpokal','Wanderpokal','Challenge Cup',2800,{ad:30,cr:10},'ad cr',
    'Jeder neue Rekordtreffer gibt dir {1+0.1} % mehr Schaden für den ganzen Lauf, bis zu {30+3} %.','Every new record hit gives you {}% more damage for the whole run, up to {}%.',
    {dealt:(g, o, b, kind, n) => { if (n<(b.best || 0)*1.05) return; if (b.best) grow(g,b,1,30); b.best = Math.round(n) },more:(v, b) => { v.dmg *= 1+val(b)*(b.n || 0)/100 }},{count:b => [b.n || 0,30]}]
]),

// --- Magic ------------------------------------------------------------------------------------------------------
...row('magie',[
  ['kaffeekanne','Kaffeekanne','Coffee Pot',2700,{ap:40,ha:8},'wuerfelzucker ap',
    'Jede Fähigkeit macht dich 6 Sekunden lang wacher: {4+0.4} % mehr Move Speed, und Fähigkeiten laden {6+0.5} % schneller. Bis zu 5-mal.','Every ability wakes you up for 6 seconds: {}% more Move Speed, and abilities reload {}% faster. Up to 5 times.',
    {cast:(g, b) => { b.t = 6; grow(g,b,1,5) },tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) { b.n = 0; g.dirty = true } },stat:(v, b) => { v.ms += val(b)*(b.n || 0); v.ha += val(b,1)*(b.n || 0) }}],
  ['wetterhahn','Wetterhahn','Weathercock',2800,{ap:45,ar:10},'windrad regenschirm',
    'Jede Welle hat ihr eigenes Wetter, und es hilft nur dir: Sonne, Regen, Gewitter, Schnee oder Wind.','Every wave has its own weather, and it only helps you: sun, rain, thunder, snow or wind.',
    {wave:(g, b) => { b.n = Math.floor(g.random()*5); b.t = 1; g.hint = {...skies[b.n],to:g.time+2.6} },stat:(v, b) => { if (b.n===4) { v.ms += 14*pow(b); v.as += 14*pow(b) } },mul:(g, o, b) => b.n===0 ? 1+.16*pow(b) : 1,
      tick:(g, b, dt) => {
        if (g.wait || !(b.n>0 && b.n<4)) return
        if (b.n===1) return g.heal(.011*pow(b)*g.hero.max*dt,true)
        if (!every(b,dt,b.n===2 ? 2.2 : 1)) return
        if (b.n===3) { for (const o of alive(g)) g.chill(o,Math.min(.5,.2*pow(b)),1.2); return }
        const o = g.pick(alive(g))
        if (!o) return
        g.fx.push({kind:'bolt',x:o.x-18,y:o.y-150,tx:o.x,ty:o.y,c:'#bfe9ff',end:.28,left:.28,seed:g.random()})
        g.say('zap')
        g.blast(o.x,o.y,62,smash(g)*.8*pow(b),'item','#bfe9ff')
      }}],
  ['radiergummi','Radiergummi','Eraser',2600,{ap:45,ar:10},'ap ar',
    'Dein Q radiert die Geschosse in seiner Richtung weg. Für jedes ist es {0.2+0.02} Sekunden früher wieder bereit.','Your Q erases the shots in its direction. For each of them it is ready again {} seconds sooner.',
    {cast:(g, b, key) => {
      const {hero} = g, to = ahead(hero,hero.look,430), gone = key==='q' ? g.shots.filter(s => near(hero,to,s,s.r+44)) : []
      if (!gone.length) return
      g.shots = g.shots.filter(s => !gone.includes(s))
      for (const s of gone) g.spark(s.x,s.y,'#ffb9d2',s.r*2.4,.25)
      g.fx.push({kind:'streak',x:hero.x,y:hero.y,tx:to.x,ty:to.y,c:'#ffb9d2',wide:5,end:.25,left:.25})
      hero.cd.q -= gone.length*val(b)
    }}],
  ['wunschbrunnen','Wunschbrunnen','Wishing Well',2700,{ap:50},'ap ap',
    'Deine Fähigkeiten machen {22+2} % mehr Schaden. Jede wirft dafür 6 deiner Punkte in den Brunnen.','Your abilities deal {}% more damage. Each of them throws 6 of your points into the well for that.',
    {mul:(g, o, b, kind) => magic(kind) && g.purse>5 ? 1+val(b)/100 : 1,cast:g => { if (g.purse>5) g.purse -= 6 }}],
  ['lesezeichen','Lesezeichen','Bookmark',2700,{ap:42,ha:10},'ap ha',
    'Dein Q merkt sich, wen es zuletzt getroffen hat. Das nächste trifft diesen Gegner auch aus der Ferne: {60+5} % Schaden.','Your Q remembers whom it has hit last. The next one also hits that enemy from afar: {}% damage.',
    {skill:(g, o, b, n, key) => { if (key!=='q') return; if (g.page?.n!==g.chord.n) g.leaf = g.page; g.page = {o,n:g.chord.n} },
      cast:(g, b, key) => {
        const p = g.page?.n===g.chord.n ? g.leaf : g.page
        if (key==='q' && p && g.ready(p.o)) g.bolt(p.o,{first:false,r:6,speed:640,c:'#ff6fae',look:'ribbon',land:x => g.harm(x,g.qDamage()*val(b)/100,'item')})
      }}],
  ['buecherwurm','Bücherwurm','Bookworm',2600,{ap:30,ha:8},'ap ha',
    'Er frisst sich durch deine Akte: {1+0.1} Ability Power für jede Kombo, die du je gefunden hast, bis zu {90+8}.','It eats its way through your file: {} Ability Power for every combo you have ever found, up to {}.',
    {stat:(v, b, g) => { v.ap += Math.min(val(b,1),g.known.size*val(b)) }}],
  ['thermoschock','Thermoschock','Thermal Shock',3000,{ap:50},'ap ap',
    'Deine Fähigkeiten brennen und frieren abwechselnd. Wer beides abbekommt, verliert {6+0.6} % Health, ein Boss {1.8+0.2} %.','Your abilities burn and freeze in turn. Whoever gets both loses {}% Health, a boss {}%.',
    {cast:(g, b) => { b.k = !b.k },skill:(g, o, b) => {
      if (b.k) { o.iced = g.time+4; g.chill(o,.3,1.5) } else { o.lit = g.time+4; g.burn(o,.01,2) }
      if (!(o.iced>g.time && o.lit>g.time) || o.hp<=0) return
      o.iced = o.lit = 0
      g.spark(o.x,o.y,'#ffffff',o.r*2.6,.3,'burst')
      g.say('freeze')
      pure(g,o,o.max*val(b,o.boss ? 1 : 0)/100)
    }}],
  ['lavalampe','Lavalampe','Lava Lamp',2800,{ap:45,hp:100},'kerzenstummel seifenblase',
    'Alle {4-0.2} Sekunden steigt ein zäher Tropfen auf, treibt zum nächsten Gegner und platzt.','Every {} seconds a thick drop rises, drifts to the closest enemy and bursts.',
    {tick:(g, b, dt) => {
      if (g.wait || !alive(g).length || !every(b,dt,val(b))) return
      g.pets.push({kind:'lava',x:g.hero.x,y:g.hero.y-g.hero.r,r:13,left:7,life:7,tick:(g, p, dt) => {
        const o = g.near(p,1e4)[0]
        if (!o) return
        Object.assign(p,ahead(p,angle(p,o),Math.min(dist(p,o),110*dt)))
        if (dist(p,o)<o.r+p.r) p.left = 0
      },end:(g, p) => { g.say('pop'); g.blast(p.x,p.y,82,smash(g)*.85*pow(b),'item','#ff7ac0') }})
    }}],
  ['notenblatt','Notenblatt','Sheet Music',2700,{ap:42,as:12},'ap as',
    'Zwei verschiedene Fähigkeiten nacheinander klingen zusammen: Die zweite macht {30+2.5} % mehr Schaden. Auch Flash zählt.','Two different abilities in a row sound together: the second one deals {}% more damage. Flash counts too.',
    {mul:(g, o, b, kind) => magic(kind) && g.chord.last && g.chord.now!==g.chord.last ? 1+val(b)/100 : 1}],
  ['sternbild','Sternbild','Constellation',3000,{ap:50,ha:8},'gluehwuermchen kreide',
    'Bei jedem Q bleibt dort, wo du stehst, ein Stern zurück. Der dritte verbindet sie: {150+12} % deiner Ability Power für alle dazwischen.','With every Q a star stays behind where you stand. The third one connects them: {}% of your Ability Power to everyone in between.',
    {cast:(g, b, key) => {
      if (key!=='q') return
      const {x,y} = g.hero, stars = g.pets.filter(p => p.kind==='starlet' && p.left>0)
      if (stars.length<2) return void g.pets.push({kind:'starlet',x,y,r:9,left:10,life:10})
      const k = [...stars.slice(-2),{x,y}].map(({x,y}) => ({x,y}))
      for (const p of stars) p.left = 0
      g.fx.push({kind:'sky',x,y,k,c:'#cfe0ff',end:.55,left:.55})
      g.say('zap')
      for (const o of alive(g)) if (within(k,o)) g.harm(o,val(b)/100*g.v.ap,'item')
    }}],
  ['flaschenpost','Flaschenpost','Message in a Bottle',2700,{ap:40,ms:6},'angelhaken ap',
    'Alle {12-0.6} Sekunden wird eine Flasche angespült. Hebst du sie auf, sind Q und Flash sofort bereit.','Every {} seconds a bottle washes up. Pick it up and Q and Flash are ready at once.',
    {tick:(g, b, dt) => {
      if (g.wait || g.pets.some(p => p.id==='flaschenpost') || !every(b,dt,val(b))) return
      const q = ahead(g.hero,g.random()*TAU,140+g.random()*110)
      thing(g,'flaschenpost',g.free(q.x,q.y,16),12,{r:14,tick:(g, p) => {
        if (dist(p,g.hero)>g.hero.r+p.r+8) return
        p.left = 0
        g.hero.cd.q = g.hero.cd.d = 0
        g.spark(p.x,p.y,'#7ff0d6',44,.4)
        g.say('buy')
      }})
    }}],
  ['farbkasten','Farbkasten','Paint Box',2800,{ap:45,ha:8},'ap ha',
    'Dein Q wechselt die Farbe: Rot brennt, Blau bremst, Gelb springt weiter, Grün heilt dich.','Your Q changes its colour: red burns, blue slows, yellow jumps on, green heals you.',
    {skill:(g, o, b, n, key) => {
      if (key!=='q') return
      if (b.c!==g.chord.n) { b.c = g.chord.n; b.n = ((b.n ?? 3)+1)%4 }
      g.spark(o.x,o.y,['#ff7a7a','#7fb8ff','#ffe45c','#7fe08a'][b.n],o.r*2.1,.3,'burst')
      if (b.n===0) g.burn(o,.02*pow(b),3)
      else if (b.n===1) g.chill(o,Math.min(.6,.4*pow(b)),1.8)
      else if (b.n===2) { const x = g.near(o,220,o)[0]; if (x) g.chain(o,g.qDamage()*.4*pow(b),2,220,'item',.8,x) }
      else g.heal(.008*pow(b)*g.hero.max,true)
    }}],
  ['schreibmaschine','Schreibmaschine','Typewriter',2900,{ap:45,ha:10},'zahnrad ap',
    'Treffer deiner Fähigkeiten tippen Buchstaben. Steht das Wort da, schlagen alle fünf auf Gegner ein.','Hits of your abilities type letters. When the word is complete, all five of them strike enemies.',
    {skill:(g, o, b) => {
      if (g.typed>g.time) return
      const text = 'PHASE', n = b.n || 0
      g.typed = g.time+.25
      g.word(o.x,o.y-o.r-22,text[n],'#e7ddff',21,.7)
      b.n = (n+1)%5
      if (b.n) return
      for (let i = 0; i<5; i++) later(g,.15+i*.11,() => {
        const list = g.near(g.hero,560), x = list[i%(list.length || 1)]
        if (!x) return
        g.fx.push({kind:'type',x:x.x,y:x.y,text:text[i],end:.45,left:.45})
        g.blast(x.x,x.y,58,smash(g)*.55*pow(b),'item','#cbb8ff')
        g.say('hit')
      })
    }}],
  ['zylinderhut','Zylinderhut','Top Hat',2700,{ap:40,ms:6},'ap ms',
    'Wo du mit Flash losspringst, hoppelt ein Kaninchen davon. {2+0.15} Sekunden lang jagen es alle, dann knallt es.','Where you jump off with Flash, a rabbit hops away. Everyone hunts it for {} seconds, then it goes bang.',
    {flash:(g, b) => rabbit(g,g.hero.from,angle(g.hero,g.hero.from),val(b),smash(g)*.95*pow(b))}],
  ['brennglas','Brennglas','Burning Glass',2900,{ap:48,ha:6},'ap ha',
    'Ein Lichtstrahl liegt auf dem stärksten Gegner in deiner Nähe und wird mit jeder Sekunde heißer.','A ray of light rests on the strongest enemy near you and gets hotter with every second.',
    {tick:(g, b) => mate(g,b,{kind:'lens',id:'brennglas',o:null,k:0,wait:0,tick:(g, p, dt) => {
      follow(g,p,dt,-2.3,42)
      if (!p.o || !g.ready(p.o) || dist(p.o,g.hero)>400) { p.o = g.near(g.hero,340).sort((a, c) => c.hp-a.hp)[0] ?? null; p.k = 0 }
      if (!p.o) return
      p.k = Math.min(1,p.k+dt/5)
      if ((p.wait -= dt)>0) return
      p.wait = .25
      g.harm(p.o,(3+.13*g.wave+.05*g.v.ad+.06*g.v.ap)*(1+3*p.k)*pow(b),'item')
    }})}],
  ['brieftaube','Brieftaube','Carrier Pigeon',2700,{ap:42,ms:4},'papierflieger briefmarke',
    'Alle {5-0.25} Sekunden bringt eine Taube dem entferntesten Gegner einen Brief. Er explodiert.','Every {} seconds a pigeon takes a letter to the enemy furthest away. It explodes.',
    {tick:(g, b, dt) => {
      if (g.wait || !alive(g).length || !every(b,dt,val(b))) return
      g.bolt(alive(g).sort((a, c) => dist(c,g.hero)-dist(a,g.hero))[0],{first:false,any:true,r:7,speed:390,c:'#ffffff',look:'dove',land:x => { g.say('boom'); g.blast(x.x,x.y,76,smash(g)*.9*pow(b),'item','#e8f0ff') }})
    }}],
  ['kettenbrief','Kettenbrief','Chain Letter',2900,{ap:48,ha:6},'briefmarke ap',
    'Wen dein Q trifft, der bekommt einen Brief. Fällt er in den nächsten 6 Sekunden, gehen zwei an andere Gegner, jedes Mal {20+2} % stärker.','Whoever your Q hits gets a letter. If that enemy falls within 6 seconds, two go to other enemies, {}% stronger every time.',
    {skill:(g, o, b, n, key) => { if (key==='q' && !(o.letter?.to>g.time)) o.letter = {to:g.time+6,n:0} },kill:(g, o, b) => {
      if (!(o.letter?.to>g.time)) return
      const n = Math.min(9,o.letter.n+1)
      for (const x of g.near(o,420,o).filter(x => !(x.letter?.to>g.time)).slice(0,2)) {
        x.letter = {to:g.time+6,n}
        g.bolt(x,{x:o.x,y:o.y,first:false,any:true,r:6,speed:460,c:'#fff3dc',look:'letter',land:x => g.harm(x,bite(g)*1.8*(1+val(b)/100)**n,'item')})
      }
    }}],
  ['kondensator','Kondensator','Capacitor',3000,{ap:50,ha:8},'dampfkessel ha',
    'Er speichert {10+1} % vom Schaden deiner Fähigkeiten. Deine Ult entlädt alles auf die Gegner in deiner Nähe.','It stores {}% of the damage of your abilities. Your ultimate releases all of it on the enemies near you.',
    {dealt:(g, o, b, kind, n) => { if (magic(kind)) b.n = Math.min(smash(g)*18,(b.n || 0)+n*val(b)/100) },cast:(g, b, key) => {
      if (key!=='r' || !(b.n>1)) return
      const {n} = b
      b.n = 0
      later(g,.35,() => {
        g.say('zap')
        for (const o of g.near(g.hero,290)) { g.fx.push({kind:'bolt',x:g.hero.x,y:g.hero.y,tx:o.x,ty:o.y,c:'#c9a6ff',end:.35,left:.35,seed:g.random()}); pure(g,o,n) }
      })
    }}],
  ['zugabe','Zugabe','Encore',2800,{ap:42,ha:10},'ap ha',
    'Nach deiner Ult lädt dein Q {8+0.6} Sekunden lang dreimal so schnell. Jeder Kill verlängert das um eine halbe Sekunde.','After your ultimate your Q reloads three times as fast for {} seconds. Every kill adds half a second.',
    {ready:b => b.t>0,cast:(g, b, key) => { if (key==='r') b.t = val(b) },kill:(g, o, b) => { if (b.t>0) b.t = Math.min(15,b.t+.5) },tick:(g, b, dt) => { if (!(b.t>0)) return; cool(b,dt); g.hero.cd.q -= 2*dt }}],
  ['aufklappbuch','Aufklappbuch','Pop-Up Book',2800,{ap:45,hp:100},'ap hp',
    'Jedes dritte Q klappt einen Turm aus Papier auf. Er schießt {4+0.3} Sekunden lang auf Gegner.','Every third Q folds out a paper tower. It shoots at enemies for {} seconds.',
    {cast:(g, b, key) => {
      if (key!=='q' || !nth(b,3)) return
      const q = ahead(g.hero,g.hero.look+2.6,46)
      tower(g,g.free(q.x,q.y,16),val(b),bite(g)*1.15*pow(b))
    }}],
  ['taschenrechner','Taschenrechner','Pocket Calculator',3000,{ap:45,ha:10},'ap ha',
    'Er rundet jeden Treffer deiner Fähigkeiten auf: Aus 41 werden 50, aus 412 werden 500.|Dazu kommen {0+2} %.','It rounds up every hit of your abilities: 41 becomes 50, 412 becomes 500.|And {}% on top.',
    {round:(g, o, n, b, kind) => { if (!magic(kind) || n<1) return n; const k = 10**Math.floor(Math.log10(n)); return Math.ceil(n/k-1e-9)*k*(1+val(b)/100) }}],
  ['taschenlampe','Taschenlampe','Flashlight',2700,{ap:40,hp:100},'ap hp',
    'Du leuchtest dorthin, wohin du schaust. Wer im Licht steht, nimmt {15+1.5} % mehr Schaden.','You shine a light where you look. Whoever stands in it takes {}% more damage.',
    {mul:(g, o, b) => dist(o,g.hero)<330+o.r && Math.abs(wrap(angle(g.hero,o)-(g.hero.look ?? 0)))<.42+o.r/Math.max(40,dist(o,g.hero)) ? 1+val(b)/100 : 1,
      tick:(g, b) => mate(g,b,{kind:'torch',a:g.hero.look ?? 0,tick:(g, p, dt) => { Object.assign(p,{x:g.hero.x,y:g.hero.y}); p.a += wrap((g.hero.look ?? 0)-p.a)*Math.min(1,dt*10) }})}]
]),

// --- Defence ------------------------------------------------------------------------------------------------------
...row('tank',[
  ['bandsalat','Bandsalat','Tape Tangle',2700,{hp:250,ar:20},'wollknaeuel ar',
    'Wer dich trifft, verheddert sich im Band und hängt {1+0.1} Sekunden fest.','Whoever hits you gets tangled up in the tape and is stuck for {} seconds.',
    {wounded:(g, b, o) => { if (o && g.ready(o) && again(o,'taped',g.time,3)) { g.stun(o,val(b)); o.tape = g.time+val(b) } }}],
  ['airbag','Airbag','Airbag',2900,{hp:300,ar:15},'seifenblase ar',
    'Nimmt dir ein Treffer mehr als 18 % Health, geht er auf: Alle fliegen weg, und {1+0.1} Sekunden lang trifft dich nichts. Alle 12 Sekunden.','If a hit takes more than 18% Health, it goes off: everyone flies away and nothing hits you for {} seconds. Every 12 seconds.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),wounded:(g, b) => {
      if (b.t>0 || g.blows.at(-1).n<.18*g.hero.max) return
      b.t = 12
      safe(g,val(b))
      g.say('thump')
      g.spark(g.hero.x,g.hero.y,'#f4f1ff',190,.4,'burst')
      for (const o of g.near(g.hero,200)) shove(g,o,angle(g.hero,o),160,720)
    }}],
  ['stoppschild','Stoppschild','Stop Sign',2800,{ar:40,hp:100},'ar ar',
    'Angriffe aus nächster Nähe machen {35+2} % weniger Schaden, und der Gegner steht {1+0.1} Sekunden still.','Attacks from close by deal {}% less damage, and the enemy stands still for {} seconds.',
    {hurt:(g, n, b, o, shot) => {
      if (!o || shot || dist(o,g.hero)>o.r+g.hero.r+75) return n
      if (again(o,'halted',g.time,4)) g.stun(o,val(b,1))
      return n*(1-val(b)/100)
    }}],
  ['versicherungspolice','Versicherungspolice','Insurance Policy',2500,{hp:200,rg:2},'pflaster briefmarke',
    'Jeder Treffer, den du einsteckst, bringt dir {20+2} Punkte und 2 mehr für jede Welle.','Every hit you take brings you {} points, and 2 more for every wave.',
    {wounded:(g, b) => { g.gain(val(b)+2*g.wave,g.hero.x,g.hero.y-g.hero.r*4) }}],
  ['vogelscheuche','Vogelscheuche','Scarecrow',2800,{hp:300,ar:12},'wollknaeuel hp',
    'Trifft dich etwas unter halber Health, steht eine Vogelscheuche für dich ein. {3+0.2} Sekunden lang greifen alle sie an. Alle 14 Sekunden.','If something hits you below half Health, a scarecrow stands in for you. Everyone attacks it for {} seconds. Every 14 seconds.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),wounded:(g, b) => {
      if (b.t>0 || life(g)>.5) return
      b.t = 14
      thing(g,'vogelscheuche',g.hero,val(b),{r:19,bait:true})
      safe(g,.6)
      g.say('rise')
    }}],
  ['stehaufmaennchen','Stehaufmännchen','Roly-Poly Toy',2900,{hp:350},'pflaster hp',
    'Trifft dich danach {3-0.15} Sekunden lang nichts, bekommst du {50+4} % vom letzten Treffer zurück.','If nothing else hits you for {} seconds, you get back {}% of the last hit.',
    {wounded:(g, b) => { b.n = Math.round(g.blows.at(-1).n); b.t = val(b) },tick:(g, b, dt) => { if (!b.n || (b.t -= dt)>0) return; g.heal(b.n*val(b,1)/100); b.n = 0 }}],
  ['rueckendeckung','Rückendeckung','Safe Cover',2700,{hp:200,ar:25},'hp ar',
    'Neben einem Felsen nimmst du {35+2} % weniger Schaden.','Next to a rock you take {}% less damage.',
    {tick:lean,hurt:(g, n, b) => g.lean ? n*(1-val(b)/100) : n}],
  ['rettungsring','Rettungsring','Life Ring',2800,{hp:300,ms:4},'seifenblase hp',
    'Fällst du unter 30 % Health, zieht er dich an den sichersten Platz und heilt {15+1.5} %. Alle 25 Sekunden.','If you fall below 30% Health, it pulls you to the safest place and heals {}%. Every 25 seconds.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),low:(g, b) => {
      if (b.t>0) return
      b.t = 25
      const p = calmest(g)
      g.goal = null
      g.hero.dash = null
      g.hero.pull = {...p,speed:950,left:.7,stop:8}
      safe(g,.9)
      g.fx.push({kind:'streak',x:g.hero.x,y:g.hero.y,tx:p.x,ty:p.y,c:'#ffb0b0',end:.4,left:.4})
      g.say('charge')
      g.heal(val(b)/100*g.hero.max)
    }}],
  ['mosaik','Mosaik','Mosaic',2700,{hp:150,ad:8,ap:12},'hp ad',
    'Für jede Art von Item, die du trägst, machst du {3+0.3} % mehr Schaden und hast {4+0.4} % mehr Health.','For every kind of item you carry, you deal {}% more damage and have {}% more Health.',
    {more:(v, b, g) => { const n = new Set(inside(g.bag).map(x => byId[x.id].k)).size; v.dmg *= 1+val(b)*n/100; v.hp *= 1+val(b,1)*n/100 }}],
  ['fanghandschuh','Fanghandschuh','Catcher’s Mitt',2800,{ar:30,hp:150},'regenschirm ar',
    'Alle {6-0.3} Sekunden fängst du ein Geschoss und wirfst es zurück.','Every {} seconds you catch a shot and throw it back.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),hurt:(g, n, b, o, shot) => {
      if (!shot || b.t>0) return n
      b.t = val(b)
      const x = o && g.ready(o) ? o : g.near(g.hero,700)[0]
      if (x) g.bolt(x,{first:false,r:7,speed:800,c:'#ffe0b8',land:x => { g.say('hit'); g.harm(x,smash(g)*1.2*pow(b),'item') }})
      return 0
    }}],
  ['hamsterbacken','Hamsterbacken','Hamster Cheeks',2800,{hp:250,rg:3},'wuerfelzucker hp',
    'Heilung, die du nicht brauchst, wandert in die Backen, bis zu {60+5} % deiner Health. Unter halber Health bekommst du sie zurück.','Healing that you do not need goes into the cheeks, up to {}% of your Health. Below half Health you get it back.',
    {spill:(g, b, n) => { b.n = Math.min(g.hero.max*val(b)/100,(b.n || 0)+n) },tick:(g, b, dt) => {
      if (!(b.n>1) || life(g)>=.5 && !b.on) { b.on = false; return }
      b.on = life(g)<.75
      const n = Math.min(b.n,g.hero.max*.22*dt)
      b.n -= n
      g.heal(n,true)
    }}],
  ['haaresbreite','Haaresbreite','Hair’s Breadth',2700,{hp:150,ms:8},'rennfahne hp',
    'Verfehlt dich etwas nur knapp, heilst du {3+0.3} % und machst 3 Sekunden lang {20+2} % mehr Schaden.','When something barely misses you, you heal {}% and deal {}% more damage for 3 seconds.',
    {close:(g, b) => { if (b.t>2.5) return; b.t = 3; g.heal(val(b)/100*g.hero.max); g.spark(g.hero.x,g.hero.y,'#ffe07a',40,.3) },tick:(g, b, dt) => cool(b,dt),mul:(g, o, b) => b.t>0 ? 1+val(b,1)/100 : 1}],
  ['schuldschein','Schuldschein','IOU',2700,{hp:300},'hp hp',
    'Statt zu fallen zahlst du 1500 Punkte und stehst mit {40+4} % Health wieder auf. Jedes Mal kostet es 1500 mehr.','Instead of falling you pay 1500 points and stand up again with {}% Health. Every time it costs 1500 more.',
    {save:(g, b) => {
      const price = 1500*((b.n || 0)+1)
      if (g.purse<price) return false
      g.purse -= price
      b.n = (b.n || 0)+1
      g.hero.hp = g.hero.max*val(b)/100
      safe(g,2)
      g.show('schuldschein')
      g.say('sell')
      g.spark(g.hero.x,g.hero.y,'#ffdc94',200,.5)
      return true
    }}],
  ['kuckucksuhr','Kuckucksuhr','Cuckoo Clock',2900,{hp:250,ha:10},'zahnrad aufziehmaus',
    'Alle {15-0.7} Sekunden ruft der Kuckuck: Du heilst {10+1} %, und Gegner in der Nähe laufen davon.','Every {} seconds the cuckoo calls: you heal {}%, and enemies nearby run away.',
    {tick:(g, b, dt) => {
      if (g.wait || !alive(g).length || !every(b,dt,val(b))) return
      g.show('kuckucksuhr')
      g.say('phase')
      g.heal(val(b,1)/100*g.hero.max)
      for (const o of g.near(g.hero,260)) g.scare(o,1.5)
    }}],
  ['brummkreisel','Brummkreisel','Spinning Top',2800,{ar:25,ms:8},'windrad zahnrad',
    'Solange du läufst, prallen {25+2} % aller Geschosse an dir ab.','While you walk, {}% of all shots bounce off you.',
    {hurt:(g, n, b, o, shot) => { if (!shot || speed(g)<60 || !g.chance(val(b)/100)) return n; g.spark(g.hero.x,g.hero.y,'#7fe0d0',46,.3); return 0 }}],
  ['rucksack','Rucksack','Backpack',2400,{hp:200,ms:4},'hp ms',
    'Das nächste große Item, das du bekommst, kommt hinein. Es braucht keinen eigenen Platz, ist eine Stufe besser und gibt dir {6+1} % mehr Health.','The next large item you get goes inside. It needs no place of its own, is one step better and gives you {}% more Health.',
    {more:(v, b) => { if (b.mate) v.hp *= 1+val(b)/100 }},{holds:true}],
  ['springteufel','Springteufel','Jack-in-the-Box',2700,{hp:250,as:12},'gummiband zahnrad',
    'Kommt dir ein Gegner zu nahe, springt er heraus und boxt ihn weg. Alle {3-0.15} Sekunden.','If an enemy gets too close, it pops out and punches the enemy away. Every {} seconds.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => {
      cool(b,dt)
      const o = !(b.t>0) && g.near(g.hero,56)[0]
      if (!o) return
      b.t = val(b)
      const a = angle(g.hero,o)
      g.fx.push({kind:'spring',x:g.hero.x,y:g.hero.y,a,d:dist(g.hero,o),end:.4,left:.4})
      g.say('thump')
      g.harm(o,bite(g)*1.8*pow(b),'item')
      g.stun(o,.35)
      shove(g,o,a,190,760)
    }}],
  ['gegenpol','Gegenpol','Opposite Pole',2800,{ar:30,hp:150},'ar hp',
    'Geschosse machen einen Bogen um dich.','Shots curve around you.',
    {tick:(g, b, dt) => {
      for (const s of g.shots) {
        const d = dist(s,g.hero)
        if (d>130) continue
        const a = Math.atan2(s.vy,s.vx), off = wrap(angle(s,g.hero)-a), v = Math.hypot(s.vx,s.vy)
        if (Math.abs(off)>1.3) continue
        const n = a-(Math.sign(off) || 1)*1.9*pow(b)*(1.15-d/130)*dt
        s.vx = Math.cos(n)*v
        s.vy = Math.sin(n)*v
      }
    },aura:g => ({r:100,c:'#8fc8ff',faint:true})}],
  ['matroschka','Matroschka','Matryoshka',3200,{hp:350},'hp hp',
    'Du steckst in drei Schalen. Unter 30 % Health platzt eine: Du heilst {12+1} %, eine Sekunde lang trifft dich nichts, und du wirst kleiner und schneller. Im Shop sind alle wieder da.','You are inside three shells. Below 30% Health one of them breaks: you heal {}%, nothing hits you for one second, and you get smaller and faster. In the shop all of them are back.',
    {tick:(g, b, dt) => cool(b,dt),low:(g, b) => {
      if (b.n>2 || b.t>0) return
      b.n = (b.n || 0)+1
      b.t = 3
      safe(g,1)
      g.heal(val(b)/100*g.hero.max)
      g.fx.push({kind:'bits',x:g.hero.x,y:g.hero.y,c:'#e0524f',r:20,n:12,end:.55,left:.55,seed:g.random()})
      g.say('pop')
      g.dirty = true
    },more:(v, b) => { v.size *= .87**(b.n || 0); v.ms += 6*(b.n || 0) },shop:(g, b, aside) => { if (!aside) b.n = 0 }},{count:b => [3-(b.n || 0),3]}],
  ['spinnennetz','Spinnennetz','Spider Web',2700,{hp:250,ar:18},'hp ar',
    'Zwischen den nächsten Felsen spannen sich Netze. Wer hindurchläuft, hängt {1.2+0.1} Sekunden fest.','Webs stretch between the closest rocks. Whoever runs through them is stuck for {} seconds.',
    {tick:(g, b) => mate(g,b,{kind:'webs',k:[],tick:(g, p) => {
      if (p.of1!==g.rocks) { // new rocks, new webs
        p.of1 = g.rocks
        const pairs = g.rocks.flatMap((a, i) => g.rocks.slice(i+1).map(c => [a,c])).sort((x, y) => dist(...x)-dist(...y))
        p.k = pairs.filter((q, i) => !i || i<3 && dist(...q)<310)
      }
      for (const [a,c] of p.k) for (const o of g.foes) if (g.ready(o) && !o.fly && !o.boss && !(o.air>0) && near(a,c,o,o.r*.6) && again(o,'webbed',g.time,6)) { g.stun(o,val(b)); g.spark(o.x,o.y,'#f4f1ff',o.r*2,.25) }
    }})}]
]),

// --- With a key -----------------------------------------------------------------------------------------------------
...row('koennen',[
  ['rueckfahrkarte','Rückfahrkarte','Return Ticket',2600,{ap:25,ms:8},'ap ms',
    'Setzt eine Marke. Drückst du in den nächsten 6 Sekunden noch einmal, bist du wieder dort und verletzt alle auf dem Weg.','Sets a mark. Press again within 6 seconds and you are back there and hurt everyone on the way.',
    {use:(g, b) => {
      const p = g.pets.find(p => p.id==='rueckfahrkarte')
      if (!p) { thing(g,'rueckfahrkarte',g.hero,6,{r:14,flat:true}); g.say('q'); return false }
      const from = {x:g.hero.x,y:g.hero.y}
      for (const o of g.along(from,p,26)) g.harm(o,smash(g)*1.25*pow(b),'item')
      Object.assign(g.hero,g.free(p.x,p.y,g.hero.r))
      g.fx.push({kind:'streak',...from,tx:g.hero.x,ty:g.hero.y,c:'#ffdc94',wide:1.8,end:.3,left:.3})
      g.goal = null
      safe(g,.4)
      p.left = 0
    }},{key:'we',cd:12,sound:'rewind'}],
  ['fernbedienung','Fernbedienung','Remote Control',2800,{ap:30,ha:10},'ap ha',
    'Wechselt bei jedem Drücken: Pause hält alle {1.5+0.1} Sekunden an, Stumm löscht alle Geschosse, Vorspulen macht dich {3+0.2} Sekunden lang viel schneller.','Changes with every press: Pause stops everyone for {} seconds, Mute deletes all shots, Fast Forward makes you much faster for {} seconds.',
    {use:(g, b) => {
      const n = b.n || 0
      b.n = (n+1)%3
      g.hint = {...[{de:'Pause',en:'Pause'},{de:'Stumm',en:'Mute'},{de:'Vorspulen',en:'Fast Forward'}][n],to:g.time+1}
      if (n===0) g.pets.push({kind:'stop',x:0,y:0,left:val(b)})
      else if (n===1) { for (const s of g.shots) g.spark(s.x,s.y,'#e7ddff',s.r*2,.25); g.shots = [] }
      else { b.t = val(b,1); g.dirty = true }
    },tick:(g, b, dt) => { if (b.t>0 && (b.t -= dt)<=0) g.dirty = true },stat:(v, b) => { if (b.t>0) { v.ms += 60; v.as += 60 } }},{key:'we',cd:18,sound:'rewind'}],
  ['popcornmaschine','Popcornmaschine','Popcorn Machine',2600,{ap:25,ad:12},'streichholz wuerfelzucker',
    '{4+0.3} Sekunden lang springt Popcorn aus dir in alle Richtungen.','For {} seconds popcorn jumps out of you in all directions.',
    {use:(g, b) => { let wait = 0; g.pets.push({kind:'corn',x:0,y:0,left:val(b),tick:(g, p, dt) => {
      if ((wait -= dt)>0) return
      wait = .11
      g.shoot(g.random()*TAU,{n:bite(g)*1.1*pow(b),key:'item',r:6,speed:470,left:.55,c:'#fff3c9',look:'corn',loud:true})
      if (g.chance(.4)) g.say('pop')
    }}) }},{key:'we',cd:14,sound:'pop'}],
  ['felsenwurf','Felsenwurf','Rock Throw',2600,{ad:20,hp:150},'ad hp',
    'Der nächste Felsen rollt in deine Richtung und überrollt alle im Weg.','The closest rock rolls in your direction and runs over everyone in the way.',
    {use:(g, b, pos) => {
      const k = [...g.rocks].sort((x, y) => dist(x,g.hero)-dist(y,g.hero))[0]
      if (!k) return false
      const a = dist(k,pos)>1 ? angle(k,pos) : 0, met = new Set()
      let way = 0
      g.pets.push({kind:'roll',x:k.x,y:k.y,left:1.3,tick:(g, p, dt) => {
        const q = g.point(k.x+Math.cos(a)*440*dt,k.y+Math.sin(a)*440*dt,k.r+4), step = dist(q,k)
        if (!g.rocks.includes(k) || step<100*dt || (way += step)>430 || g.rocks.some(x => x!==k && dist(x,q)<x.r+k.r+24)) { p.left = 0; return }
        Object.assign(k,q)
        for (const o of g.near(k,k.r+4)) if (!met.has(o)) { met.add(o); g.harm(o,smash(g)*1.6*pow(b),'item'); shove(g,o,a+(g.random()<.5 ? .9 : -.9),70) }
      }})
    }},{key:'we',cd:10,sound:'thump'}],
  ['rochade','Rochade','Castling',2500,{ar:20,ms:6},'ar ms',
    'Du tauschst den Platz mit einem Gegner. Was dort gleich einschlägt, trifft jetzt ihn.','You swap places with an enemy. Whatever is about to strike there now hits that enemy.',
    {use:(g, b, pos) => {
      const o = g.near(pos,320).find(o => !o.boss && !o.still && !o.parts), {hero} = g
      if (!o) return false
      const from = {x:hero.x,y:hero.y}
      for (const w of g.warns) if (w.hit && w.kind!=='fan' && g.touches(w,from,hero.r)) later(g,w.left,() => { if (g.ready(o)) g.harm(o,smash(g)*1.8*pow(b),'item') })
      Object.assign(hero,g.free(o.x,o.y,hero.r))
      Object.assign(o,g.free(from.x,from.y,o.r))
      g.goal = null
      g.stun(o,1)
      safe(g,.3)
      g.fx.push({kind:'streak',...from,tx:hero.x,ty:hero.y,c:'#cfe0ff',end:.3,left:.3})
      g.harm(o,smash(g)*.8*pow(b),'item')
    }},{key:'we',cd:10,sound:'flash'}],
  ['staubsauger','Staubsauger','Vacuum Cleaner',2600,{ap:25,ar:20},'ap ar',
    'Saugt {2+0.15} Sekunden lang alle Geschosse in deiner Nähe auf und spuckt sie danach auf die Gegner.','Sucks up all shots near you for {} seconds, then spits them at the enemies.',
    {use:(g, b) => { let n = 0; g.pets.push({kind:'suck',x:g.hero.x,y:g.hero.y,r:230,left:val(b),tick:(g, p, dt) => {
      Object.assign(p,{x:g.hero.x,y:g.hero.y})
      g.shots = g.shots.filter(s => {
        const d = dist(s,p)
        if (d>p.r) return true
        if (d<44) { n++; g.spark(s.x,s.y,s.c,12,.18); return false }
        const a = angle(s,p), v = Math.max(300,s.speed || 0)
        s.vx += (Math.cos(a)*v-s.vx)*Math.min(1,dt*7)
        s.vy += (Math.sin(a)*v-s.vy)*Math.min(1,dt*7)
        return true
      })
    },end:g => {
      const list = g.near(g.hero,700)
      for (let i = 0; i<Math.min(24,n)+4 && list.length; i++) g.bolt(list[i%list.length],{first:false,any:true,r:5,speed:560+i*14,c:'#bfe9ff',land:x => g.harm(x,bite(g)*1.1*pow(b),'item')})
      g.say('shoot')
    }}) }},{key:'we',cd:14,sound:'charge'}],
  ['luftpost','Luftpost','Air Mail',2500,{hp:100,ms:6},'papierflieger briefmarke',
    'Ein Paket fällt vom Himmel. Darin ist ein Herz, ein Kern, Punkte oder eine Bombe für die Gegner.','A parcel falls from the sky. It holds a heart, a core, points or a bomb for the enemies.',
    {use:(g, b, pos, a) => {
      const x = g.random(), o = x>=.72 && thick(g), q = ahead(g.hero,a,70), p = o ? {x:o.x,y:o.y} : g.free(q.x,q.y,12)
      g.fx.push({kind:'drop',id:'luftpost',...p,slow:true,end:.7,left:.7})
      later(g,.68,() => {
        if (x<.36) g.gems.push({kind:'heart',heal:.13*pow(b),...p,left:12})
        else if (x<.48) g.gems.push({...p,left:12})
        else if (x<.72 || !o) g.gain((40+5*g.wave)*pow(b),p.x,p.y-14)
        else { g.say('boom'); g.blast(p.x,p.y,120,smash(g)*1.9*pow(b),'item','#ffb36b') }
      })
    }},{key:'we',cd:16,sound:'rise'}],
  ['regieklappe','Regieklappe','Clapperboard',2800,{ad:20,ap:30},'ad ap',
    'Wiederholt die letzten 4 Sekunden: Alle bekommen {50+4} % vom Schaden aus dieser Zeit noch einmal ab.','Repeats the last 4 seconds: everyone takes {}% of the damage from that time once more.',
    {dealt:(g, o, b, kind, n) => { o.takes = [...(o.takes ?? []).filter(x => g.time-x.t<4),{t:g.time,n}].slice(-60) },use:(g, b) => {
      const list = alive(g).map(o => [o,(o.takes ?? []).filter(x => g.time-x.t<4).reduce((n, x) => n+x.n,0)]).filter(([,n]) => n>1)
      if (!list.length) return false
      for (const [o,n] of list) { o.takes = []; g.spark(o.x,o.y,'#ffffff',o.r*2.4,.3,'burst'); pure(g,o,n*val(b)/100) }
    }},{key:'we',cd:16,sound:'drum'}],
  ['kartentrick','Kartentrick','Card Trick',2500,{ad:12,ap:20},'ad ap',
    'Zieht eine Karte: Herz heilt dich, Pik trifft alle in der Nähe, Karo bringt Punkte, Kreuz hält alle kurz fest.','Draws a card: hearts heal you, spades hit everyone nearby, diamonds bring points, clubs hold everyone for a moment.',
    {use:(g, b) => {
      const {hero} = g, n = Math.floor(g.random()*4)
      g.fx.push({kind:'card',x:hero.x,y:hero.y,n,end:1,left:1})
      if (n===0) g.heal(.12*pow(b)*hero.max)
      else if (n===1) g.blast(hero.x,hero.y,230,smash(g)*1.15*pow(b),'item','#d8d6ea')
      else if (n===2) g.gain((35+4*g.wave)*pow(b),hero.x,hero.y-30)
      else for (const o of g.near(hero,280)) g.stun(o,1.2*pow(b))
    }},{key:'we',cd:9,sound:'roll'}],
  ['rote-karte','Rote Karte','Red Card',2700,{ad:15,ha:10},'trillerpfeife kreide',
    'Stellt einen Gegner vom Platz, aber ohne Punkte für dich. Elite-Gegner verlieren ein Drittel ihrer Health, Bosse {8+0.8} %.','Sends an enemy off the field, but without points for you. Elite enemies lose a third of their Health, bosses {}%.',
    {use:(g, b, pos) => {
      const o = g.near(pos,420)[0]
      if (!o) return false
      g.fx.push({kind:'card',x:o.x,y:o.y,n:4,end:1,left:1})
      if (o.boss) pure(g,o,o.max*val(b)/100)
      else if (o.elite) pure(g,o,o.max/3)
      else { g.spark(o.x,o.y,'#ff5f6f',o.r*2.6,.35); g.vanish(o) }
    }},{key:'we',cd:25,sound:'block'}],
  ['geisterzug','Geisterzug','Ghost Train',3600,{ad:20,ap:30},'ad ap',
    'Ein Zug rast dreimal über das Feld und überfährt alle Gegner auf den Schienen.','A train races across the field three times and runs over all enemies on the rails.',
    {use:(g, b) => { const rails = []; for (let i = 0; i<3; i++) later(g,i*.75,() => {
      // Every time on other rails, first where most of them stand
      const free = y => rails.every(r => Math.abs(r-y)>64), spots = [thick(g,90),...alive(g)].filter(Boolean).map(o => clamp(o.y,40,g.height-40))
      const y = spots.find(free) ?? [.5,.25,.75,.1,.9].map(k => k*g.height).find(free) ?? 60
      rails.push(y)
      train(g,y,i%2 ? -1 : 1,smash(g)*2.1*pow(b))
    }) }},{key:'r',cd:45,sound:'ult'}],
  ['flutwelle','Flutwelle','Tidal Wave',3600,{ap:50},'ap ap',
    'Eine Welle rollt vom Rand über das ganze Feld, löscht alle Geschosse und reißt die Gegner mit.','A wave rolls from the edge across the whole field, wipes out all shots and sweeps the enemies along.',
    {use:(g, b, pos) => {
      const way = pos.x>=g.hero.x ? 1 : -1, met = new Set()
      g.pets.push({kind:'flood',x:way>0 ? -40 : g.width+40,y:0,way,left:(g.width+120)/430,tick:(g, p, dt) => {
        p.x += way*430*dt
        g.shots = g.shots.filter(s => Math.abs(s.x-p.x)>34)
        for (const o of alive(g)) {
          if ((o.x-p.x)*way>o.r+20 || (o.x-p.x)*way<-70) continue
          if (!met.has(o)) { met.add(o); g.harm(o,smash(g)*1.9*pow(b),'item'); g.chill(o,.4,2) }
          if (!o.boss && !o.still && o.hp>0) Object.assign(o,g.free(o.x+way*260*dt,o.y,o.r))
        }
      }})
    }},{key:'r',cd:45,sound:'ult'}],
  ['wegweiser','Wegweiser','Signpost',2500,{hp:150,ha:8},'hp ha',
    'Stellt 10 Sekunden lang ein Schild auf. Wer daran vorbeikommt, läuft {3+0.2} Sekunden in die falsche Richtung.','Puts up a sign for 10 seconds. Whoever passes it walks the wrong way for {} seconds.',
    {use:(g, b, pos, a) => {
      const q = ahead(g.hero,a,Math.min(220,dist(g.hero,pos)))
      thing(g,'wegweiser',g.free(q.x,q.y,18),10,{r:18,tick:(g, p) => { for (const o of g.near(p,64)) if (!o.boss && again(o,'misled',g.time,7)) { g.scare(o,val(b)); g.word(o.x,o.y-o.r*1.7,'?','#ffe0b8',22,.7) } }})
    }},{key:'we',cd:14,sound:'thump'}],
  ['sofortbild','Sofortbild','Instant Photo',2600,{ap:30,cr:8},'ap cr',
    'Wer vor dir steht, landet für {3+0.2} Sekunden auf dem Foto. Danach fehlen ihm {14+1.5} % Health. Ein Boss wird nur geblendet.','Whoever stands in front of you is caught in the photo for {} seconds. After that {}% of its Health is missing. A boss is only dazzled.',
    {use:(g, b, pos, a) => {
      const list = g.near(g.hero,320).filter(o => Math.abs(wrap(angle(g.hero,o)-a))<.55)
      if (!list.length) return false
      g.fx.push({kind:'flash',x:g.hero.x,y:g.hero.y,a,r:320,end:.35,left:.35})
      for (const o of list) o.boss || o.still || o.kind.count===2 ? g.stun(o,1.5) : g.away(o,val(b),o => { g.spark(o.x,o.y,'#ffffff',o.r*2.4,.3); pure(g,o,o.max*val(b,1)/100) })
      if (list.some(o => o.away)) g.show('sofortbild')
    }},{key:'we',cd:15,sound:'snipe'}]
]),

// --- Prismatic ----------------------------------------------------------------------------------------------------------
...row('prisma',[
  ['joker','Joker','Joker',4500,{ad:20,ap:30,hp:150},'',
    'Er springt für ein fehlendes Item ein: Zwei Kombos, denen nur noch eins fehlt, wirken schon, und zwar die stärksten. Jede deiner Kombos gibt dir {1+0.5} % mehr Schaden.','It stands in for a missing item: two combos that lack only one already work, the strongest ones. Each of your combos gives you {}% more damage.',
    {more:(v, b, g) => { v.dmg *= 1+val(b)*g.pairs.length/100 }}],
  ['leihausweis','Leihausweis','Library Card',4500,{ad:15,ap:25,hp:150},'',
    'In jedem Shop leihst du ein anderes großes Item aus. Es wirkt bis zum nächsten Shop und zählt auch für Kombos.| Es ist dann auf +{0+1}.','In every shop you borrow another large item. It works until the next shop and also counts for combos.| It is at +{} then.',
    {get:borrow,shop:(g, b, aside) => { if (!aside) borrow(g,b) }},{lends:true}],
  ['verstaerker','Verstärker','Amplifier',4500,{ad:20,ap:30},'',
    'Alle deine Kombos wirken doppelt, und was sie treffen, treffen sie {10+5} % härter.','All of your combos work twice, and what they hit they hit {}% harder.',{stat:(v, b) => { v.amp += val(b) }}],
  ['chamaeleon','Chamäleon','Chameleon',4500,{hp:100},'',
    'Es ahmt dein teuerstes Item nach, und zwar auf +{3+1}. Prismatische Items, Schuhe und Items mit Taste mag es nicht.','It imitates your most expensive item, at +{}. It does not like prismatic items, boots and items with a key.',
    {copy:(g, b) => {
      const best = inside(g.bag).filter(x => { const i = byId[x.id]; return !x.lent && !['prisma','teil','klein'].includes(i.k) && !i.key && !i.boot && !i.holds && !i.on.get }).sort((x, y) => byId[y.id].p-byId[x.id].p)[0]
      if (best?.id!==b.mate?.id) b.mate = best && {id:best.id,lent:true}
      if (b.mate) b.mate.up = val(b)
    }},{lends:true}],
  ['schachuhr','Schachuhr','Chess Clock',4500,{ap:40,ha:20,ad:20},'',
    'Stehst du still, läuft die Zeit für alle anderen {35+2} % langsamer.','While you stand still, time runs {}% slower for everyone else.',
    {tick:(g, b) => { if (still(g)) g.drag *= 1-val(b)/100 },aura:g => still(g) ? {r:g.hero.r*3.2,c:'#cfe0ff'} : null}],
  ['perpetuum-mobile','Perpetuum Mobile','Perpetual Motion',4500,{ha:20,ad:25,ap:30},'',
    'Mit jedem Kill sind alle deine Fähigkeiten {0.5+0.05} Sekunden früher bereit, auch Flash und die Ult.','With every kill all of your abilities are ready {} seconds sooner, Flash and the ultimate too.',
    {kill:(g, o, b) => { for (const k in g.hero.cd) if (k!=='aa') g.hero.cd[k] -= val(b) }}],
  ['glueckssieben','Glückssieben','Lucky Seven',4500,{ad:27,ap:37},'',
    'Dein 7. Angriff trifft sieben Gegner. Deine 7. Fähigkeit macht doppelten Schaden. Der 7. Kill heilt dich um 7 %. Der 7. Treffer auf dich macht nichts.','Your 7th attack hits seven enemies. Your 7th ability deals double damage. The 7th kill heals you by 7%. The 7th hit on you does nothing.',
    {hit:(g, o, b, n, at) => { b.a = ((b.a || 0)+1)%7; if (!b.a) for (const x of g.near(at,480,o).slice(0,6)) g.bolt(x,{x:at.x,y:at.y,first:false,r:5,c:'#ffd75a'}) },
      mul:(g, o, b, kind) => magic(kind) && g.chord.n && g.chord.n%7===0 ? 1+pow(b) : 1,
      kill:(g, o, b) => { b.k = ((b.k || 0)+1)%7; if (!b.k) g.heal(.07*pow(b)*g.hero.max) },
      hurt:(g, n, b) => { b.h = ((b.h || 0)+1)%7; return b.h ? n : 0 }}],
  ['schneeballsystem','Schneeballsystem','Snowball System',4500,{ap:35,hp:250},'',
    'Eine Schneekugel rollt hinter dir her und wächst mit jedem Kill. Nach {15+0} überrollt sie alle auf dem Feld.','A snowball rolls along behind you and grows with every kill. After {} it rolls over everyone on the field.',
    {kill:(g, o, b) => { const p = own(g,b); if (!p?.met) grow(g,b,1,val(b)) },tick:(g, b) => mate(g,b,{kind:'snow',r:9,a:0,met:null,tick:(g, p, dt) => {
      const x = p.x, y = p.y
      p.r += (9+(b.n || 0)*1.25-p.r)*Math.min(1,dt*5)
      if (!p.met && b.n>=val(b) && alive(g).length) { p.met = new Set(); p.go = 5; g.say('charge') }
      if (p.met) {
        const o = g.near(p,1e4).find(o => !p.met.has(o))
        if (!o || (p.go -= dt)<0) { p.met = null; b.n = 0; return }
        Object.assign(p,ahead(p,angle(p,o),Math.min(dist(p,o),640*dt)))
        for (const x of g.near(p,p.r)) if (!p.met.has(x)) { p.met.add(x); g.harm(x,smash(g)*2.5*pow(b),'item'); g.stun(x,.6); g.say('thump') }
      } else follow(g,p,dt,2.8,30+p.r,4)
      p.a += Math.hypot(p.x-x,p.y-y)/p.r
    }})},{count:b => [b.n || 0,val(b)]}],
  ['filmrolle','Filmrolle','Film Reel',4500,{ad:30,ap:40},'',
    'Ein Schatten läuft deinen Weg 3 Sekunden später nach. Er wiederholt jeden Angriff und jedes Q mit {40+3} % Schaden.','A shadow walks your way 3 seconds later. It repeats every attack and every Q with {}% damage.',
    {tick:(g, b) => mate(g,b,{kind:'shade',tick:(g, p) => {
      const t = g.hero.trail.find(t => t.t>=g.time-3)
      if (!t) return
      p.a = angle(p,t)
      p.x += (t.x-p.x)*.12
      p.y += (t.y-p.y)*.12
    }}),shot:(g, o, b) => later(g,3,() => { const p = own(g,b), x = p && (g.ready(o) ? o : g.near(p,400)[0]); if (x) g.bolt(x,{x:p.x,y:p.y-8,part:val(b)/100,first:false,r:3,c:'#cfc6ff'}) }),
      cast:(g, b, key) => { if (key==='q') g.echoQ(val(b)/100,3,() => { const p = own(g,b) ?? g.hero; return {x:p.x,y:p.y} }) }}],
  ['roter-knopf','Roter Knopf','Red Button',4500,{ad:30,ap:45},'',
    'Alle Gegner auf dem Feld verlieren {35+3} % ihrer Health, Bosse {9+1} %. Dich kostet es 15 %.','All enemies on the field lose {}% of their Health, bosses {}%. It costs you 15%.',
    {use:(g, b) => {
      if (!alive(g).length) return false
      g.hero.hp = Math.max(1,g.hero.hp-.15*g.hero.max)
      g.spark(g.hero.x,g.hero.y,'#ff5f6f',560,.7)
      g.spark(g.hero.x,g.hero.y,'#ffffff',300,.5)
      for (const o of alive(g)) pure(g,o,o.max*val(b,o.boss ? 1 : 0)/100)
    }},{key:'we',cd:60,sound:'ult'}],
  ['wunderlampe','Wunderlampe','Magic Lamp',4500,{ap:40,ad:25},'',
    'Drei Wünsche: In deinen nächsten drei Shops liegt ein großes Item als Geschenk für dich bereit.| Es ist schon auf +{0+1}.','Three wishes: in your next three shops a large item is waiting for you as a gift.| It is already at +{}.',
    {shop:(g, b, aside) => {
      if (aside || (b.n || 0)>2) return
      const id = g.present(2600,3600)
      if (id) { b.n = (b.n || 0)+1; g.shop.gifts.push({id,up:b.up || 0}) }
    }},{count:b => [b.n || 0,3]}],
  ['regenbogen','Regenbogen','Rainbow',4500,{as:30,ap:40},'',
    'Jeder Angriff hat eine andere von sieben Wirkungen: Feuer, Eis, Blitz, Gift, Heilung, Stoß oder ein Stern vom Himmel.','Every attack has another of seven effects: fire, ice, lightning, poison, healing, a push or a star from the sky.',
    {shot:(g, o, b) => { b.n = ((b.n ?? 6)+1)%7; (o.tints ??= []).push(b.n); Object.assign(bolt(g,o) ?? {},{c:rainbow[b.n],r:6}) },
      hit:(g, o, b, n, at) => {
        const k = o.tints?.shift() ?? 0, s = bite(g)*pow(b)
        if (k===0) g.burn(o,.025*pow(b),3)
        if (k===1) g.chill(o,Math.min(.6,.45*pow(b)),1.6)
        if (k===2) { const x = g.near(at,240,o)[0]; if (x) g.chain(at,s*1.2,3,240,'item',.9,x) }
        if (k===3) { let wait = 0; g.pets.push({kind:'mist',c:'#7fe08a',x:at.x,y:at.y,r:62,left:2.5,tick:(g, z, dt) => { if ((wait -= dt)>0) return; wait = .5; for (const x of g.near(z,z.r)) g.harm(x,s*.45,'item') }}) }
        if (k===4) g.heal(.015*pow(b)*g.hero.max,true)
        if (k===5) { g.harm(o,s,'item'); shove(g,o,angle(g.hero,at),95) }
        if (k===6) { g.fx.push({kind:'star',x:at.x,y:at.y,r:58,c:'#d08cff',end:.3,left:.3}); g.blast(at.x,at.y,58,s*1.8,'item','#d08cff') }
      }}]
]),

// --- Extras ----------------------------------------------------------------------------------------------------------------
...row('extra',[
  ['adventskalender','Adventskalender','Advent Calendar',2600,{},'',
    'Nach jeder Welle öffnet sich ein Türchen mit einem kleinen Bonus für den ganzen Lauf. Beim 24. ist es ein großer.','After every wave a little door opens with a small bonus for the whole run. The 24th holds a big one.',
    {clear:(g, b) => {
      if (b.n>=24) return
      b.n = (b.n || 0)+1
      b.s ??= {}
      const last = b.n===24, [k,n] = last ? ['dmg',.2] : g.pick(doors)
      b.s[k] = (b.s[k] || 0)+n
      g.dirty = true
      const say = l => last ? ['+20 % Schaden','+20% damage'][l] : l ? `+${n}${word[k][1][0]==='%' ? '' : ' '}${word[k][1]}` : `+${n} ${word[k][0]}`
      g.hint = {de:`Türchen ${b.n}: ${say(0)}`,en:`Door ${b.n}: ${say(1)}`,to:g.time+2,loud:true}
    }},{count:b => [b.n || 0,24]}],
  ['testament','Testament','Last Will',2400,{hp:150},'hp hp',
    'Fällst du, liegt dein teuerstes Item im ersten Shop deines nächsten Laufs als Geschenk bereit. Prismatische vererbt es nicht.| Das Geschenk ist schon auf +{0+1}.','If you fall, your most expensive item lies in the first shop of your next run as a gift. It does not pass on prismatic ones.| The gift is already at +{}.',{}],
  ['fliegender-teppich','Fliegender Teppich','Flying Carpet',2800,{ms:14,ap:20},'luftballon ms',
    'Du schwebst über Pfützen und Felsen, und über einem Felsen nimmst du {20+4} % weniger Schaden. Auf der Karte kommst du in jeden Raum der nächsten Reihe.','You float over puddles and rocks, and above a rock you take {}% less damage. On the map you can reach any room of the next row.',
    {hurt:(g, n, b) => g.rocks.some(k => dist(k,g.hero)<k.r+4) ? n*(1-val(b)/100) : n,stat:v => { v.float = Math.max(v.float,1); v.dry = 1 },tick:(g, b) => mate(g,b,{kind:'rug',tick:(g, p) => { p.x = g.hero.x; p.y = g.hero.y }})}],
  ['generalschluessel','Generalschlüssel','Master Key',2500,{ha:10,ms:6},'ha ms',
    'In jedem Raum auf der Karte darfst du zwei Dinge wählen.| Dazu bekommst du dort {0+1} Kerne.','In every room on the map you may choose two things.| You also get {} cores there.',{}],
  ['dreidbrille','3-D-Brille','3D Glasses',2800,{ad:20,ap:30},'ad ap',
    'Du siehst jeden Gegner rot oder blau. Rote nehmen {35+3} % mehr Schaden von Angriffen, blaue von Fähigkeiten.','You see every enemy in red or blue. Red ones take {}% more damage from attacks, blue ones from abilities.',
    {tick:g => { for (const o of g.foes) o.hue ??= g.random()<.5 ? 'red' : 'blue' },mul:(g, o, b, kind) => o.hue==='red' && kind==='aa' || o.hue==='blue' && magic(kind) ? 1+val(b)/100 : 1}],
  ['kaugummiautomat','Kaugummiautomat','Gumball Machine',2400,{hp:100,as:10},'kaugummi hp',
    'In jeder Welle wirft er dir ein anderes kleines Item aus und heilt dich um {5+1} %. Das Item wirkt bis zur nächsten Welle.','In every wave it drops another small item for you and heals you by {}%. The item works until the next wave.',
    {wave:(g, b) => {
      const id = lent(g,b,i => i.k==='klein' && !['stempelkarte','abholschein','briefmarke','rubbellos'].includes(i.id))
      g.heal(val(b)/100*g.hero.max,true)
      if (!id) return
      byId[id].on.wave?.(g,b.mate)
      g.show(id)
      if (!(g.hint?.to>g.time)) g.hint = {de:byId[id].de,en:byId[id].en,to:g.time+2}
    }},{lends:true}],
  ['andenken','Andenken','Keepsake',2400,{hp:60},'',
    'Verkaufst du ein Item, bleiben {25+2} % seiner Werte für immer bei dir. Bis zu {8+0}-mal.','When you sell an item, {}% of its values stay with you for good. Up to {} times.',
    {sold:(g, b, x) => {
      if (b.n>=val(b,1)) return
      b.n = (b.n || 0)+1
      b.s ??= {}
      for (const [k,n] of Object.entries(byId[x.id].s)) b.s[k] = Math.round(((b.s[k] || 0)+n*val(b)/100)*10)/10
    }},{count:b => [b.n || 0,val(b,1)]}]
])
]

Object.assign($out,{large})
})
define('phase-shift/small.js',($need, $out) => {
// Small items for the first shops, medium ones in between, what grows out of a small one, and the
// trophies of the bosses. How a row is written stands in craft.js.
//
// A number with +0 stays the same: small items can not be upgraded.
let inside; $need('phase-shift/combos.js',m => { inside = m.inside })
let again,alive,bite,byId,cool,every,follow,grow,life,mate,nth,plain,pow,ring,row,shove,smash,speed,still,thing,val; $need('phase-shift/craft.js',m => { again = m.again; alive = m.alive; bite = m.bite; byId = m.byId; cool = m.cool; every = m.every; follow = m.follow; grow = m.grow; life = m.life; mate = m.mate; nth = m.nth; plain = m.plain; pow = m.pow; ring = m.ring; row = m.row; shove = m.shove; smash = m.smash; speed = m.speed; still = m.still; thing = m.thing; val = m.val })
let TAU,ahead,angle,clamp,dist; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; clamp = m.clamp; dist = m.dist })

const small = [
...row('klein',[
  ['kieselstein','Kieselstein','Pebble',550,{ad:9},'',
    'Jeder fünfte Angriff stoppt den Gegner für {0.3+0} Sekunden.','Every fifth attack stops the enemy for {} seconds.',
    {hit:(g, o, b) => { if (nth(b,5)) { g.stun(o,val(b)); g.spark(o.x,o.y,'#d8d6ea',o.r*2,.25) } }}],
  ['gummiband','Gummiband','Rubber Band',600,{as:8},'',
    'Greifst du {1.2+0} Sekunden lang nicht an, trifft der nächste Angriff {45+0} % härter.','If you do not attack for {} seconds, the next attack hits {}% harder.',
    {tick:(g, b, dt) => cool(b,dt),strong:(g, o, b) => { const tight = !(b.t>0); b.t = val(b); return tight ? 1+val(b,1)/100 : 1 }}],
  ['murmel','Murmel','Marble',600,{ap:15},'',
    'Mit deinem Q rollt eine Murmel los. Sie prallt vom Rand ab und macht {30+0} % Schaden.','A marble rolls along with your Q. It bounces off the edge and deals {}% damage.',
    {cast:(g, b, key) => { if (key==='q') g.shoot(g.hero.look,{n:g.qDamage()*val(b)/100,key:'item',r:7,speed:430,left:2.4,bounce:3,c:'#8fd0ff',look:'marble'}) }}],
  ['papierflieger','Papierflieger','Paper Plane',500,{ms:5},'',
    'Nach jedem Flash fliegt ein Papierflieger zum nächsten Gegner.','After every Flash a paper plane flies to the closest enemy.',
    {flash:g => { const o = g.near(g.hero,900)[0]; if (o) g.bolt(o,{first:false,r:6,speed:430,c:'#f4f1ff',look:'plane',land:x => g.harm(x,bite(g)*2.4,'item')}) }}],
  ['briefmarke','Briefmarke','Postage Stamp',500,{},'',
    'Sie wird wertvoller: Beim Verkauf bekommst du {40+0} Punkte mehr für jede Welle, die du sie hattest.','It gains value: when you sell it, you get {} more points for every wave you have had it.',
    {clear:(g, b) => { b.n = (b.n || 0)+1 }},{price:b => val(b)*(b.n || 0)}],
  ['streichholz','Streichholz','Match',500,{ap:12},'',
    'Dein erster Treffer zündet jeden Gegner an: {3+0} Sekunden lang verliert er je {2+0} % Health.','Your first hit sets every enemy on fire: for {} seconds it loses {}% Health each.',
    {after:(g, o, b) => { if (!o.struck) { o.struck = true; g.burn(o,val(b,1)/100,val(b)) } }}],
  ['kaugummi','Kaugummi','Chewing Gum',550,{ms:4},'',
    'Wo du mit Flash losspringst, bleibt ein Kaugummi liegen. Wer hineintritt, klebt {1+0} Sekunde fest.','Where you jump off with Flash, some gum stays behind. Whoever steps into it is stuck for {} second.',
    {flash:(g, b) => { thing(g,'kaugummi',g.hero.from,9,{r:14,flat:true,tick:(g, p) => {
      const o = p.left<8.8 && g.foes.find(o => g.ready(o) && !o.fly && dist(o,p)<o.r+p.r)
      if (!o) return
      p.left = 0
      g.stun(o,val(b))
      g.spark(p.x,p.y,'#ff8fc2',34,.3)
    }}) }}],
  ['kreide','Kreide','Chalk',600,{ar:8},'',
    'Stehst du {1+0} Sekunde still, malst du einen Kreis. Solange du darin bleibst, machst du {10+0} % mehr Schaden.','Stand still for {} second and you draw a circle. While you stay in it, you deal {}% more damage.',
    {tick:(g, b, dt) => {
      const p = g.pets.find(p => p.of===b)
      if (p) { if (dist(p,g.hero)<p.r) p.left = .5; return }
      b.t = still(g) ? (b.t || 0)+dt : 0
      if (b.t>=val(b)) { b.t = 0; g.pets.push({kind:'chalk',of:b,x:g.hero.x,y:g.hero.y+g.hero.r*.6,r:62,left:.5,at:g.time}) }
    },mul:(g, o, b) => g.pets.some(p => p.of===b) ? 1+val(b,1)/100 : 1}],
  ['trillerpfeife','Trillerpfeife','Whistle',600,{ha:6},'',
    'Die ersten {3+0} Gegner jeder Welle bleiben {1.5+0} Sekunden lang stehen.','The first {} enemies of every wave stand still for {} seconds.',
    {wave:(g, b) => { b.n = val(b) },born:(g, o, b) => { if (b.n>0 && !o.boss && !o.helper) { b.n--; o.stun = val(b,1) } }}],
  ['regenschirm','Regenschirm','Umbrella',650,{ar:10},'',
    'Das erste Geschoss jeder Welle prallt an dir ab.','The first shot of every wave bounces off you.',
    {ready:b => !b.used,wave:(g, b) => { b.used = false },hurt:(g, n, b, o, shot) => { if (!shot || b.used) return n; b.used = true; g.show('regenschirm'); return 0 }}],
  ['windrad','Windrad','Pinwheel',600,{ms:4},'',
    'Beim Laufen dreht es sich auf: bis zu {12+0} % mehr Attack Speed. Im Stehen wird es wieder langsamer.','It spins up while you walk: up to {}% more Attack Speed. When you stand it slows down again.',
    {tick:(g, b, dt) => { b.w = clamp((b.w || 0)+(speed(g)>60 ? dt/1.2 : -dt/3),0,1); const n = Math.round(b.w*6); if (n!==(b.n || 0)) { b.n = n; g.dirty = true } },
      stat:(v, b) => { v.as += val(b)*(b.n || 0)/6 }}],
  ['wuerfelzucker','Würfelzucker','Sugar Cube',500,{as:6},'',
    'Jeder Kill macht dich {2+0} Sekunden lang {10+0} % schneller, beim Laufen und beim Angreifen.','Every kill makes you {1}% faster for {0} seconds, walking and attacking.',
    {stat:(v, b) => { if (b.n) { v.as += val(b,1); v.ms += val(b,1) } },kill:(g, o, b) => { b.t = val(b); grow(g,b,1,1) },tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) grow(g,b,-1) }}],
  ['kerzenstummel','Kerzenstummel','Candle Stub',550,{ap:12},'',
    'Je weniger Health du hast, desto mehr Schaden machst du: bis zu {15+0} %.','The less Health you have, the more damage you deal: up to {}%.',
    {mul:(g, o, b) => 1+val(b)/100*(1-life(g))}],
  ['seifenblase','Seifenblase','Soap Bubble',600,{hp:70},'',
    'Alle {15+0} Sekunden umgibt dich eine Blase. Der nächste Treffer macht dann nur halben Schaden.','Every {} seconds a bubble surrounds you. The next hit then deals only half damage.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => cool(b,dt),hurt:(g, n, b) => { if (b.t>0) return n; b.t = val(b); return n/2 }}],
  ['stecknadel','Stecknadel','Pin',550,{cr:6},'',
    'Dein erster Angriff auf jeden Gegner hat {25+0} % mehr Crit Chance.','Your first attack on every enemy has {}% more Crit Chance.',
    {aim:(g, o, b) => o.pinned ? 0 : val(b),shot:(g, o) => { o.pinned = true }}],
  ['aufziehmaus','Aufziehmaus','Wind-Up Mouse',650,{ms:4},'',
    'Zu Beginn jeder Welle saust eine Maus los. {3+0} Sekunden lang jagen alle sie statt dich.','At the start of every wave a mouse dashes off. For {} seconds everyone hunts it instead of you.',
    {wave:(g, b) => { b.go = true },tick:(g, b, dt) => {
      if (!b.go || !alive(g).length) return
      b.go = false
      thing(g,'aufziehmaus',g.hero,val(b),{r:13,bait:true,a:g.random()*TAU,tick:(g, p, dt) => {
        p.a += (g.random()-.5)*dt*9
        const q = ahead(p,p.a,205*dt), at = g.free(q.x,q.y,16)
        if (dist(q,at)>.5) p.a += 1.9
        p.x = at.x; p.y = at.y
      }})
    }}],
  ['zahnrad','Zahnrad','Cogwheel',650,{ha:6},'',
    'Jede {6+0}. Fähigkeit ist sofort wieder bereit, nur die großen nicht.','Every {}th ability is ready again at once, except the large ones.',
    {cast:(g, b, key) => { if ((key==='q' || g.tools().includes(key)) && nth(b,val(b))) { g.hero.cd[key] = 0; g.spark(g.hero.x,g.hero.y,'#ffdc94',40,.3) } }},{count:b => [b.n || 0,val(b)]}],
  ['gluehwuermchen','Glühwürmchen','Firefly',650,{ap:12},'',
    'Es kreist um dich und sticht jeden Gegner, den es berührt.','It circles you and stings every enemy it touches.',
    {tick:(g, b) => mate(g,b,{kind:'firefly',tick:(g, p, dt) => {
      p.a = ((p.a || 0)+dt*2.3)%TAU
      Object.assign(p,ahead(g.hero,p.a,60+g.hero.r))
      for (const o of g.near(p,10)) if (again(o,'stungAt',g.time,.45)) g.harm(o,bite(g)*.7,'item')
    }})}],
  ['angelhaken','Angelhaken','Fishing Hook',600,{ls:2},'',
    'Kerne und Herzen am Boden kommen von selbst zu dir. Jeder Kill hat {3+0} % Chance auf einen Kern.','Cores and hearts on the ground come to you on their own. Every kill has a {}% chance of a core.',
    {tick:(g, b, dt) => { for (const p of g.gems) Object.assign(p,ahead(p,angle(p,g.hero),Math.min(dist(p,g.hero),240*dt))) },
      kill:(g, o, b) => { if (!o.helper && g.chance(val(b)/100)) g.core(1,o.x,o.y-18,true) }}],
  ['wollknaeuel','Wollknäuel','Ball of Wool',600,{hp:80},'',
    'Gegner direkt bei dir verheddern sich und sind {15+0} % langsamer.','Enemies right next to you get tangled up and are {}% slower.',
    {tick:(g, b, dt) => { if (every(b,dt,.3)) for (const o of g.near(g.hero,105)) g.chill(o,val(b)/100,.5) }}],
  ['pflaster','Pflaster','Plaster',500,{hp:70},'',
    '{2+0} Sekunden nach einem Treffer heilen {15+0} % davon wieder.','{} seconds after a hit, {}% of it heals again.',
    {wounded:(g, b) => { b.heal = (b.heal || 0)+g.blows.at(-1).n*val(b,1)/100; b.t = val(b) },tick:(g, b, dt) => { if (b.heal && (b.t -= dt)<=0) { g.heal(b.heal); b.heal = 0 } }}],
  ['geflecktes-ei','Geflecktes Ei','Speckled Egg',700,{hp:80},'',
    'Etwas bewegt sich darin. Nach {6+0} Wellen schlüpft es.','Something moves inside. After {} waves it hatches.',
    {clear:(g, b) => { b.n = (b.n || 0)+1; if (b.n>=val(b)) g.become(b,'jungdrache') }},{seed:'jungdrache',count:b => [b.n || 0,val(b)]}],
  ['kohlestueck','Kohlestück','Lump of Coal',650,{ar:10},'',
    'Druck tut ihm gut: Nach {20+0} Treffern, die du abbekommst, wird etwas Wertvolles daraus.','Pressure is good for it: after {} hits that you take, it turns into something precious.',
    {wounded:(g, b) => { b.n = (b.n || 0)+1; if (b.n>=val(b)) g.become(b,'druckdiamant') }},{seed:'druckdiamant',count:b => [b.n || 0,val(b)]}],
  ['raupe','Raupe','Caterpillar',650,{ms:5},'',
    'Benutze {20+0}-mal Flash, dann verpuppt sie sich und wird etwas Neues.','Use Flash {} times. Then it spins a cocoon and becomes something new.',
    {flash:(g, b) => { b.n = (b.n || 0)+1; if (b.n>=val(b)) g.become(b,'kaiserfalter') }},{seed:'kaiserfalter',count:b => [b.n || 0,val(b)]}],
  ['knospe','Knospe','Bud',650,{rg:2},'',
    'Sie trinkt mit, wenn du heilst. Nach {3000+0} Health blüht sie auf.','It drinks along when you heal. After {} Health it blooms.',
    {healed:(g, b, n) => { b.n = (b.n || 0)+n; if (b.n>=val(b)) g.become(b,'vollbluete') }},{seed:'vollbluete',count:b => [Math.floor(b.n || 0),val(b)]}],
  ['sandkorn','Sandkorn','Grain of Sand',600,{ha:5},'',
    'Sammle {30+0} Kerne, dann ist aus ihm etwas Kostbares geworden.','Collect {} cores, and it will have become something precious.',
    {core:(g, b, n) => { b.n = (b.n || 0)+n; if (b.n>=val(b)) g.become(b,'perle') }},{seed:'perle',count:b => [b.n || 0,val(b)]}],
  ['stempelkarte','Stempelkarte','Punch Card',600,{},'',
    'Nach {4+0} Käufen ist der nächste bis zu {800+0} Punkte billiger.','After {} purchases the next one is up to {} points cheaper.',{},{count:b => [b.n || 0,val(b)]}],
  ['abholschein','Abholschein','Pickup Slip',600,{},'',
    'Im nächsten Shop liegt dafür ein geschenktes Item, {900+0} bis {1800+0} Punkte wert. Der Schein ist dann weg.','The next shop has a free item for it, worth {} to {} points. The slip is gone then.',
    {shop:(g, b) => { const id = g.present(val(b),val(b,1)); if (!id) return; g.shop.gifts.push({id}); g.bag = g.bag.filter(x => x!==b) }}],
  ['zwiebel','Zwiebel','Onion',600,{hp:70},'',
    'Sie hat {4+0} Schalen. Jeder Treffer nimmt eine ab und macht {25+0} % weniger Schaden. Nach jeder Welle wachsen sie nach.','It has {} layers. Every hit takes one off and deals {}% less damage. They grow back after every wave.',
    {wave:(g, b) => { b.n = val(b) },hurt:(g, n, b) => { const left = b.n ?? val(b); if (left<1) return n; b.n = left-1; return n*(1-val(b,1)/100) }},{count:b => [b.n ?? val(b),val(b)]}],
  ['eieruhr','Eieruhr','Egg Timer',550,{as:5},'',
    'Die Tempo-Leiste läuft in jeder Welle erst nach {6+0} Sekunden los.','The pace bar only starts after {} seconds in every wave.',
    {stat:(v, b) => { v.grace += val(b) }}],
  ['sandburg','Sandburg','Sandcastle',600,{ar:8},'',
    'Zu Beginn jeder Welle steht eine Sandburg neben dir. Sie fängt {6+0} Geschosse ab, dann zerfällt sie.','A sandcastle stands next to you at the start of every wave. It catches {} shots, then it crumbles.',
    {wave:(g, b) => { const q = ahead(g.hero,g.random()*TAU,58); thing(g,'sandburg',g.free(q.x,q.y,20),99,{r:21,n:val(b),tick:(g, p) => {
      for (const s of g.shots) if (p.n>0 && s.left>0 && dist(s,p)<s.r+p.r) {
        s.left = 0
        p.n--
        p.r -= .8
        g.spark(s.x,s.y,'#f2d49a',18,.24)
        if (!p.n) { p.left = 0; g.spark(p.x,p.y,'#f2d49a',46,.4,'burst') }
      }
    }}) }}],
  ['luftballon','Luftballon','Balloon',500,{ms:6},'',
    'Er trägt dich ein Stück über dem Boden: Du kannst über Felsen laufen.','It carries you a little above the ground: you can walk over rocks.',
    {stat:v => { v.float = Math.max(v.float,1) },tick:(g, b) => mate(g,b,{kind:'thing',id:'luftballon',r:14,string:true,high:1,tick:(g, p, dt) => {
      const k = Math.min(1,dt*4)
      p.x += (g.hero.x+17-p.x)*k
      p.y += (g.hero.y-g.hero.r*3-44+Math.sin(g.time*1.6)*3-p.y)*k
    }})}],
  ['rubbellos','Rubbellos','Scratch Ticket',500,{},'',
    'Nach jedem Boss rubbelst du: Punkte, Kerne oder, ganz selten, ein prismatisches Item.','After every boss you scratch it: points, cores or, very rarely, a prismatic item.',
    {shop:(g, b, aside) => { if (!aside) scratch(g,b) }}]
]),

...row('mittel',[
  ['wetzstein','Wetzstein','Whetstone',1800,{ad:20,as:8},'kieselstein ad',
    'Jeder Angriff auf dasselbe Ziel trifft {5+0.4} % härter als der davor, bis zu {6+0}-mal.','Every attack on the same target hits {}% harder than the one before, up to {} times.',
    {strong:(g, o, b) => { if (g.honed!==o) { g.honed = o; b.n = 0 } const n = b.n || 0; b.n = Math.min(val(b,1),n+1); return 1+val(b)/100*n }}],
  ['dampfkessel','Dampfkessel','Steam Boiler',1800,{ap:35},'streichholz ap',
    'Wartet dein Q {4+0} Sekunden lang, obwohl es bereit ist, trifft das nächste {45+4} % härter.','If your Q waits for {} seconds although it is ready, the next one hits {}% harder.',
    {ready:b => b.t>=val(b),tick:(g, b, dt) => { b.t = g.hero.cd.q>0 ? 0 : (b.t || 0)+dt; b.hot = Math.max(0,(b.hot || 0)-dt) },
      cast:(g, b, key) => { if (key==='q' && b.t>=val(b)) b.hot = 1.5 },mul:(g, o, b, kind) => kind==='q' && (b.t>=val(b) || b.hot>0) ? 1+val(b,1)/100 : 1}],
  ['kettenhemd','Kettenhemd','Chain Mail',1800,{ar:25,hp:100},'wollknaeuel ar',
    'Nach einem Treffer nimmst du {5+0} Sekunden lang {20+1.5} % weniger Schaden.','After a hit you take {1}% less damage for {0} seconds.',
    {tick:(g, b, dt) => cool(b,dt),hurt:(g, n, b) => b.t>0 ? n*(1-val(b,1)/100) : n,wounded:(g, b) => { b.t = val(b) }}],
  ['reiseapotheke','Reiseapotheke','First-Aid Kit',1800,{hp:180,rg:2},'pflaster rg',
    'Jeder {8+0}. Kill lässt ein Herz fallen. Es heilt {6+0.6} % deiner Health.','Every {}th kill drops a heart. It heals {}% of your Health.',
    {kill:(g, o, b) => { if (nth(b,val(b))) g.gems.push({kind:'heart',heal:val(b,1)/100,x:o.x,y:o.y,left:15}) }},{count:b => [b.n || 0,val(b)]}],
  ['rennfahne','Rennfahne','Racing Flag',1800,{as:12,ms:6},'windrad ms',
    'Solange die Tempo-Leiste noch über der Hälfte steht, machst du {12+1} % mehr Schaden und greifst {12+1} % schneller an.','While the pace bar is still above half, you deal {}% more damage and attack {}% faster.',
    {tick:(g, b) => { const n = !g.wait && g.pace()>.5 ? 1 : 0; if (n!==b.n) { b.n = n; g.dirty = true } },stat:(v, b) => { if (b.n) v.as += val(b,1) },mul:(g, o, b) => b.n ? 1+val(b)/100 : 1}],
  ['zielwasser','Zielwasser','Aiming Tonic',1800,{ad:10,cr:12},'stecknadel cr',
    'Jeder Angriff ohne Crit macht den nächsten um {6+0.5} % wahrscheinlicher zum Crit.','Every attack that is no crit makes the next one {}% more likely to be one.',
    {aim:(g, o, b) => val(b)*(b.n || 0),shot:(g, o, b, crit) => { b.n = crit ? 0 : (b.n || 0)+1 }}]
]),

// What becomes of an egg, a lump of coal, a caterpillar, a bud and a grain of sand
...row('angriff',[
  ['jungdrache','Jungdrache','Young Dragon',2400,{ad:25,ap:25},'',
    'Er fliegt neben dir her und spuckt alle {1.6-0.08} Sekunden Feuer auf den nächsten Gegner.','It flies beside you and breathes fire at the closest enemy every {} seconds.',
    {tick:(g, b) => mate(g,b,{kind:'thing',id:'jungdrache',r:18,high:12,tick:(g, p, dt) => {
      follow(g,p,dt,2.4,38)
      const o = g.near(p,430)[0]
      if ((p.wait = (p.wait ?? 1)-dt)>0 || !o) return
      p.wait = val(b)
      g.bolt(o,{x:p.x,y:p.y-12,first:false,r:6,speed:560,c:'#ff9a5c',land:x => { g.harm(x,(20+g.wave+.4*g.v.ad+.45*g.v.ap)*pow(b),'item'); g.burn(x,.015,2) }})
    }})}]
]).map(i => ({...i,grown:true})),
...row('tank',[
  ['druckdiamant','Druckdiamant','Pressure Diamond',2400,{ar:40,hp:200},'',
    'Geschosse zerspringen an dir: Sie machen nur halben Schaden, und {6+1} Splitter fliegen auf Gegner.','Shots shatter on you: they deal only half damage, and {} splinters fly at enemies.',
    {hurt:(g, n, b, o, shot) => {
      if (!shot) return n
      const list = g.near(g.hero,520)
      for (let i = 0; i<val(b) && list.length; i++) g.bolt(list[i%list.length],{first:false,r:3,speed:760,c:'#dff6ff',land:x => g.harm(x,bite(g)*1.1,'item')})
      return n/2
    }}],
  ['vollbluete','Vollblüte','Full Bloom',2400,{hp:250,rg:4},'',
    'Alle {3-0.15} Sekunden wächst eine Blume neben dir. Gegner hält sie kurz fest, dich heilt sie um {3+0.3} %, wenn du hindurchläufst.','Every {} seconds a flower grows next to you. It holds enemies for a moment and heals you by {}% when you walk through it.',
    {tick:(g, b, dt) => {
      if (g.wait || !every(b,dt,val(b)) || g.pets.filter(p => p.id==='vollbluete').length>5) return
      const q = ahead(g.hero,g.random()*TAU,75+g.random()*75)
      thing(g,'vollbluete',g.free(q.x,q.y,14),14,{r:12,flat:true,tick:(g, p) => {
        if (p.left>13.4) return
        const o = g.foes.find(o => g.ready(o) && !o.fly && dist(o,p)<o.r+p.r)
        if (o) g.stun(o,.7)
        else if (dist(p,g.hero)<g.hero.r+p.r+4) g.heal(val(b,1)/100*g.hero.max)
        else return
        p.left = 0
        g.spark(p.x,p.y,'#ffb3d9',34,.35)
      }})
    }}]
]).map(i => ({...i,grown:true})),
...row('extra',[
  ['kaiserfalter','Kaiserfalter','Emperor Butterfly',2400,{ms:14,as:15},'',
    'Nach einem Flash kannst du gleich noch einmal springen. Danach machst du {3+0} Sekunden lang {20+2} % mehr Schaden.','After a Flash you can jump once more right away. After that you deal {1}% more damage for {0} seconds.',
    {flash:(g, b) => { b.t = val(b); if (b.two>0) { b.two = 0; return } b.two = 2.5; b.skip = true },
      tick:(g, b, dt) => {
        cool(b,dt)
        if (b.skip) { b.skip = false; b.rest = g.hero.cd.d; g.hero.cd.d = .15 }
        else if (b.two>0 && (b.two -= dt)<=0) g.hero.cd.d = Math.max(g.hero.cd.d,b.rest-2.5)
      },mul:(g, o, b) => b.t>0 ? 1+val(b,1)/100 : 1}],
  ['perle','Perle','Pearl',2400,{ha:15,ap:20},'',
    'Alle Werte deiner anderen Items sind {8+0.8} % höher.','All values of your other items are {}% higher.',
    {stat:(v, b, g) => { for (const x of inside(g.bag)) if (x!==b) for (const [k,n] of Object.entries(byId[x.id].s)) v[k] += n*(1+.1*(x.up || 0))*val(b)/100 }}]
]).map(i => ({...i,grown:true})),

// The shop only has them right after the boss that left them behind.
...row('trophaee',[
  ['sternenkern','Sternenkern','Star Core',2200,{ad:20,ap:30},'',
    'Nach {25-1} Kills wirst du zur Nova: Alles in deiner Nähe wird herangezogen und explodiert.','After {} kills you become a nova: everything near you is pulled in and explodes.',
    {kill:(g, o, b) => {
      b.n = (b.n || 0)+1
      if (b.n<val(b)) return
      b.n = 0
      const {hero} = g
      hero.safe = Math.max(hero.safe,.75)
      g.spark(hero.x,hero.y,'#ffdc94',330,.45)
      for (const o of g.near(hero,330)) if (!o.boss && !o.still) o.dash = {...ahead(hero,angle(hero,o),o.r+hero.r+18),speed:640,left:.45}
      g.plans.push({left:.5,run:() => { g.say('boom'); g.blast(hero.x,hero.y,235,smash(g)*2*pow(b),'item','#ffdc94') }})
    }},{trophy:'nova',count:b => [b.n || 0,val(b)]}],
  ['kronzacken','Kronzacken','Crown Spikes',2200,{ad:28,ar:15},'',
    'Drei Zacken schweben um dich. Kommt ein Gegner nah, schießt eine auf ihn zu. Nach {4-0.3} Sekunden ist sie wieder da.','Three spikes float around you. When an enemy comes close, one shoots at it. After {} seconds it is back.',
    {tick:(g, b) => mate(g,b,{kind:'spikes',a:0,k:[0,0,0],tick:(g, p, dt) => {
      Object.assign(p,{x:g.hero.x,y:g.hero.y,a:(p.a+dt*1.3)%TAU,r:42+g.hero.r})
      const list = g.near(g.hero,205)
      p.k.forEach((t, i) => {
        p.k[i] = t-dt
        const o = list[i%(list.length || 1)]
        if (p.k[i]>0 || !o || p.k.some(x => x>val(b)-.16)) return // one after the other
        p.k[i] = val(b)
        g.bolt(o,{...ahead(p,p.a+i*TAU/3,p.r),first:false,r:5,speed:760,c:'#ffdc94',look:'spike',land:x => g.harm(x,bite(g)*1.7*pow(b),'item')})
      })
    }})},{trophy:'crown'}],
  ['brutei','Brut-Ei','Brood Egg',2200,{ap:30,hp:150},'',
    'Alle {8-0.4} Sekunden legst du ein Ei. Nach {2+0} Sekunden schlüpfen zwei Käfer, die für dich kämpfen.','Every {} seconds you lay an egg. After {} seconds two beetles hatch and fight for you.',
    {tick:(g, b, dt) => {
      if (g.wait || !alive(g).length || !every(b,dt,val(b))) return
      thing(g,'brutei',g.free(g.hero.x-20,g.hero.y+14,12),val(b,1),{r:14,flat:true,end:(g, p) => { g.spark(p.x,p.y,'#c6a9ff',40,.35,'burst'); for (const s of [-8,8]) g.bug(p.x+s,p.y,1.8*pow(b),7) }})
    }},{trophy:'brood'}],
  ['stundenzeiger','Stundenzeiger','Hour Hand',2200,{ha:12,ap:28},'',
    'Ein langer Zeiger dreht sich um dich. Er schneidet und bremst alles, was er streift.','A long hand turns around you. It cuts and slows everything it touches.',
    {tick:(g, b) => mate(g,b,{kind:'hand',a:-Math.PI/2,tick:(g, p, dt) => {
      Object.assign(p,{x:g.hero.x,y:g.hero.y,a:(p.a+dt*1.7)%TAU,r:160+g.hero.r})
      for (const o of g.along(p,ahead(p,p.a,p.r),5)) if (again(o,'handAt',g.time,.7)) { g.harm(o,bite(g)*1.5*pow(b),'item'); g.chill(o,.3,.8) }
    }})},{trophy:'clock'}],
  ['drachenfluegel','Drachenflügel','Drake Wing',2200,{ad:22,ms:6},'',
    'Dein Flash reicht {30+4} % weiter. Wen du dabei überfliegst, den trifft der Blitz.','Your Flash reaches {}% further. Lightning strikes everyone you fly over.',
    {stat:(v, b) => { v.leap *= 1+val(b)/100 },flash:(g, b) => {
      for (const o of g.along(g.hero.from,g.hero,34)) {
        g.fx.push({kind:'bolt',x:o.x-14,y:o.y-130,tx:o.x,ty:o.y,c:'#bfe9ff',end:.28,left:.28,seed:g.random()})
        g.harm(o,smash(g)*1.1*pow(b),'item')
        g.stun(o,.4)
        g.say('zap')
      }
    }},{trophy:'drake'}],
  ['eisblume','Eisblume','Frost Flower',2200,{ap:32,ar:15},'',
    'Alle {7-0.3} Sekunden friert alles direkt um dich herum {1+0} Sekunde lang ein.','Every {} seconds everything right around you freezes for {} second.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => {
      cool(b,dt)
      if (b.t>0 || g.wait || !g.near(g.hero,125).length) return
      b.t = val(b)
      g.spark(g.hero.x,g.hero.y,'#9deeff',165,.45)
      g.say('freeze')
      for (const o of g.near(g.hero,160)) { g.stun(o,val(b,1)); g.harm(o,bite(g)*1.3*pow(b),'item') }
    }},{trophy:'winter'}],
  ['marionettenkreuz','Marionettenkreuz','Puppet Cross',2200,{ap:28,ha:10},'',
    'Alle {10-0.5} Sekunden hängt ein Gegner an deinen Fäden. Er kämpft {6+0} Sekunden lang für dich, dann fällt er um.','Every {} seconds an enemy hangs on your strings. It fights for you for {} seconds, then it falls.',
    {tick:(g, b, dt) => {
      cool(b,dt)
      if (b.t>0 || g.wait) return
      const list = g.near(g.hero,420).filter(plain), o = list.sort((a, b) => b.hp-a.hp)[0]
      if (!o || alive(g).length<2) return
      b.t = val(b)
      g.spark(o.x,o.y,'#ffdc94',50,.4)
      g.away(o,val(b,1),o => { g.spark(o.x,o.y,'#ffdc94',44,.3); g.defeat(o) })
      g.pets.push({kind:'puppet',id:o.id,x:o.x,y:o.y,r:o.r,left:val(b,1),wait:.4,tick:(g, p, dt) => {
        const to = g.near(p,700)[0]
        if (!to && !g.queue.length || !o.away || o.hp<=0) { p.left = 0; if (o.away) o.away.left = 0; return }
        Object.assign(o,{x:p.x,y:p.y})
        p.wait -= dt
        if (!to) return
        p.a = angle(p,to)
        const d = dist(p,to)-to.r-p.r
        if (d>4) return void Object.assign(p,g.point(p.x+Math.cos(p.a)*Math.min(d,190*dt),p.y+Math.sin(p.a)*Math.min(d,190*dt)))
        if (p.wait>0) return
        p.wait = .45
        p.hit = g.time
        g.harm(to,bite(g)*1.8*pow(b),'item')
      }})
    }},{trophy:'puppeteer'}],
  ['krakenarm','Krakenarm','Kraken Arm',2200,{hp:220,ap:22},'',
    'Wo jeder dritte Gegner fällt, wächst {5+0.4} Sekunden lang ein Fangarm, der um sich schlägt.','Where every third enemy falls, a tentacle grows for {} seconds and lashes out.',
    {kill:(g, o, b) => {
      if (!nth(b,3)) return
      g.pets.push({kind:'arm',x:o.x,y:o.y,r:128,left:val(b),life:val(b),wait:.35,hit:-9,to:null,tick:(g, p, dt) => {
        if ((p.wait -= dt)>0) return
        const x = g.near(p,p.r)[0]
        if (!x) return
        p.wait = .8
        p.hit = g.time
        p.to = {x:x.x,y:x.y}
        g.harm(x,bite(g)*1.6*pow(b),'item')
        g.chill(x,.3,.8)
      }})
    }},{trophy:'kraken'}],
  ['steinauge','Steinauge','Stone Eye',2200,{ap:26,hp:180},'',
    'Nach {8+0} Treffern wird ein Gegner {1.6+0.15} Sekunden lang zu Stein und nimmt so lange {25+2} % mehr Schaden.','After {} hits an enemy turns to stone for {} seconds and takes {}% more damage meanwhile.',
    {after:(g, o, b, kind) => {
      if (kind==='item' || o.stone>g.time) return
      o.gazed = (o.gazed || 0)+1
      if (o.gazed<val(b)) return
      o.gazed = 0
      o.stone = g.time+val(b,1)
      g.stun(o,val(b,1))
      g.spark(o.x,o.y,'#c9c4d8',o.r*2.4,.35)
    },mul:(g, o, b) => o.stone>g.time ? 1+val(b,2)/100 : 1},{trophy:'stone'}],
  ['sonnenfinsternis','Sonnenfinsternis','Solar Eclipse',2200,{ad:20,ap:30},'',
    'Sonne und Mond wechseln sich alle {6+0} Sekunden ab. Unter der Sonne treffen deine Angriffe {30+2.5} % härter, unter dem Mond deine Fähigkeiten.','Sun and moon take turns every {} seconds. Under the sun your attacks hit {}% harder, under the moon your abilities do.',
    {aura:g => ({r:34+g.hero.r,c:day(g) ? '#ffdc94' : '#a9b9ff'}),mul:(g, o, b, kind) => (day(g) ? kind==='aa' : kind!=='aa' && kind!=='item') ? 1+val(b,1)/100 : 1},{trophy:'sun'}]
])
]
const day = g => Math.floor(g.time/6)%2===0

// What is under the silver of the ticket
function scratch(g, b) {
  const x = g.random(), prize = x<.03 && g.pick([...g.prisms()])
  if (prize) { g.become(b,prize); g.shop.news.push({de:`Rubbellos: Hauptgewinn! ${byId[prize].de}.`,en:`Scratch ticket: jackpot! ${byId[prize].en}.`}) }
  else if (x<.4) { const n = 2+Math.floor(g.random()*3); g.core(n,0,0,true); g.shop.news.push({de:`Rubbellos: ${n} Kerne.`,en:`Scratch ticket: ${n} cores.`}) }
  else if (x<.82) { const n = Math.round((120+10*g.wave)*(.6+g.random())/10)*10; g.purse += n; g.shop.news.push({de:`Rubbellos: ${n} Punkte.`,en:`Scratch ticket: ${n} points.`}) }
  else g.shop.news.push({de:'Rubbellos: leider eine Niete.',en:'Scratch ticket: no luck this time.'})
}

Object.assign($out,{small})
})
define('phase-shift/foes.js',($need, $out) => {
// All enemies and bosses: their names, the wave in which they first appear and what they do.
// Everything they can use is in game.js: warn, fire, ring, pool, mine and call.
//
// from: first wave · units: how much life and how many points one of them is worth
// range: how close it comes · shy: how far away it stays · L: its level, 1 to 3
// most: so many of them fight at the same time, the others wait
// act answers with [seconds it is busy, seconds it rests after that]. If think returns true,
// it moves and attacks on its own.
// Bosses: title stands below the name when they enter · grudge: the same once it has defeated you
// rage: a new attack from half of their life on, every second time instead of act
// brings: a prismatic item that only this boss carries
let inside; $need('phase-shift/combos.js',m => { inside = m.inside })
let TAU,ahead,angle,clamp,dist,near,shuffle,wrap; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; clamp = m.clamp; dist = m.dist; near = m.near; shuffle = m.shuffle; wrap = m.wrap })

// Level II comes 16 waves after the first meeting, level III after 44. So in every part of a run
// some of them get better, never all at once.
const levelOf = (kind, wave) => kind.from ? 1+(wave>=kind.from+16)+(wave>=Math.min(94,kind.from+44)) : 1

const marks = {
  quick:{de:'Flink',en:'Swift',c:'#9deeff'},tough:{de:'Zäh',en:'Tough',c:'#ff9d8f'},thorns:{de:'Dornig',en:'Thorny',c:'#b7e34d'},blood:{de:'Blutig',en:'Bloody',c:'#ff6b8a'},
  bomb:{de:'Sprengsatz',en:'Explosive',c:'#ff9a5c'},charged:{de:'Geladen',en:'Charged',c:'#fff06b'},guarded:{de:'Geschützt',en:'Shielded',c:'#8fb4ff'},double:{de:'Doppelt',en:'Double',c:'#d9b8ff'}
}

// --- What several of them use -----------------------------------------------------------------------

const fast = g => 205+Math.min(110,g.wave*1.5) // how fast a normal shot flies
const soon = (g, t, r = 12) => g.point(g.mark.x+(g.mark.vx || 0)*t,g.mark.y+(g.mark.vy || 0)*t,r)
const push = (g, o, speed = 520) => { g.hero.dash = {a:angle(o,g.hero),speed,left:.22}; g.goal = null }
// Where a line leaves the field
function edge(g, p, a, r = 0) {
  const x = Math.cos(a), y = Math.sin(a)
  const d = Math.max(0,Math.min(x>1e-6 ? (g.width-r-p.x)/x : x<-1e-6 ? (r-p.x)/x : 1e9,y>1e-6 ? (g.height-r-p.y)/y : y<-1e-6 ? (r-p.y)/y : 1e9))
  return {x:p.x+x*d,y:p.y+y*d,d}
}
// A blow around itself
const slam = (g, o, r, end, hit = 1, more) => g.warn({o,tx:o.x,ty:o.y,r,end,hit,...more})
// Something that comes down on a point
const drop = (g, o, p, r, end, hit = 1, more) => g.warn({o,tx:p.x,ty:p.y,r,end,hit,...more})
// A leap to where you are standing
const hop = (g, o, r, end, hit = 1, more) => drop(g,o,g.free(g.mark.x,g.mark.y,o.r),r,end,hit,{leap:true,...more})
// Shots side by side. Thin lines show their way before. from: another place where they start
function spray(g, o, {n = 5, step = .24, from, a = angle(from ?? o,g.mark), wait = .76, ...shot} = {}) {
  g.warn({o,...from && {x:from.x,y:from.y},kind:'fan',a,n,step,r:190,end:wait,hit:0,done:() => {
    const {x,y} = from ?? o
    for (let i = 0; i<n; i++) g.fire({o,x,y,a:a+(i-(n-1)/2)*step,speed:fast(g),hit:.7,c:o.c,...shot})
    g.say('foe')
  }})
}
const circle = (g, o, n, more) => spray(g,o,{n,step:TAU/n,...more})
// A charge along a marked lane
function charge(g, o, {done, ...more} = {}) {
  const a = more.a ?? angle(o,g.mark), length = Math.min(more.length ?? 430,edge(g,o,a,o.r).d+1)
  g.warn({o,kind:'line',how:'charge',r:25,end:.76,hit:1,...more,a,length,done:w => { o.dash = {x:w.tx,y:w.ty,speed:1500,left:.5}; done?.(w) }})
}
// A line that keeps turning towards you until shortly before it strikes
const turn = (g, speed, stop = .3) => (w, dt) => {
  if (w.left<stop) return
  w.a += clamp(wrap(angle(w,g.mark)-w.a),-speed*dt,speed*dt)
  g.trace(w)
}
const face = (g, o, dt, speed) => { o.face += clamp(wrap(angle(o,g.mark)-o.face),-speed*dt,speed*dt) }
const middle = g => ({x:g.width/2,y:g.height/2})
const front = (g, o, wide) => Math.abs(wrap(angle(o,g.hero)-o.face))<wide
const shotLike = kind => kind==='aa' || kind==='q'
// Hot lines that belong to its body, for example the hands of the clock. from: where a line starts if not there
function burnLines(g, o, lines, hot, hit, r = 7) {
  o.beams = lines.map(l => ({...l,hot,r}))
  if (hot && lines.some(l => near(l.from ?? o,l,g.hero,r+g.body()))) g.hurt(hit,o,{how:'line'})
}

const kinds = {

// --- Enemies ----------------------------------------------------------------------------------------

brawler:{from:1,de:'Schläger',en:'Brawler',c:'#cad5ef',v:109,range:34,
  act(g, o, L) {
    const hit = () => slam(g,o,36,.53,.9,{done:() => { if (L>2) g.ring({o,x:o.x,y:o.y,to:150,speed:190,hit:.6}) }})
    hit()
    if (L<2) return [.53,.6]
    g.after(o,.64,hit)
    return [1.18,.7]
  }},

jumper:{from:1,de:'Springer',en:'Hopper',c:'#ff6174',range:260,
  act(g, o, L) {
    const jump = () => hop(g,o,86,1.04,1,{done:w => { if (L>2) g.pool({x:w.tx,y:w.ty,r:60,hit:.26,left:3,c:o.c}) }})
    jump()
    if (L<2) return [1.04,1.8]
    g.after(o,1.1,jump)
    return [2.14,1.9]
  }},

fan:{from:2,de:'Fächer',en:'Fanner',c:'#4fa3ff',range:470,shy:150,most:3,
  act(g, o, L) {
    const a = angle(o,g.mark), more = L>2 ? {back:1.15,left:3,hit:.6} : {}
    spray(g,o,{a,...more})
    if (L<2) return [.76,1.8]
    spray(g,o,{a,n:4,wait:1.14,...more})
    return [1.14,1.9]
  }},

beam:{from:3,de:'Strahler',en:'Beamer',c:'#cf86ff',range:900,shy:170,most:3,
  act(g, o, L) {
    g.warn({o,kind:'line',a:angle(o,g.mark),r:30,end:1.12,hit:1,bounce:L>2,track:L>1 && turn(g,.5)})
    return [1.12,1.8]
  }},

// Does nothing and only takes hits. It has no first wave, so it never comes in a run.
dummy:{de:'Übungspuppe',en:'Practice Dummy',c:'#d9b98c',r:18,units:1,v:120,
  start(g, o) { o.home = {x:o.x,y:o.y} },
  think(g, o, dt) { if (dist(o,o.home)>2) g.walk(o,o.home,120*dt); return true }},

swarm:{from:4,de:'Schwärmer',en:'Swarmling',c:'#a9a2e8',count:6,spread:32,r:9,v:118,range:15,
  start(g, o) { o.slot = g.random()*TAU; o.t = 2 },
  think(g, o, dt, L, speed) {
    if (L>2 && g.foes.filter(x => x.id==='swarm').length<=2) o.rush = .2
    if (L<2) return
    o.t -= dt
    if (o.t<0) { if (o.t<-3) o.t = 2; return }
    o.slot += dt*.7*o.side
    g.walk(o,g.point(g.mark.x+Math.cos(o.slot)*125,g.mark.y+Math.sin(o.slot)*125),speed*1.1*dt)
    return true
  },
  act(g, o) { slam(g,o,20,.36,.34); return [.36,.75] }},

dasher:{from:6,de:'Renner',en:'Charger',c:'#ffc15e',units:1.5,range:385,
  act(g, o, L) {
    const run = () => charge(g,o,{done:w => { if (L>2) for (let i = 1; i<6; i++) g.pool({x:w.x+(w.tx-w.x)*i/5,y:w.y+(w.ty-w.y)*i/5,r:24,hit:.24,left:2.6,c:o.c}) }})
    run()
    if (L<2) return [.76,1.7]
    g.after(o,1,run)
    return [1.78,1.9]
  }},

frost:{from:7,de:'Frostling',en:'Frostling',c:'#9deeff',range:430,shy:190,
  act(g, o, L) {
    const ice = b => { if (L>1) g.pool({x:b.x,y:b.y,r:44,slow:.42,left:4,c:o.c}) }
    const bite = (_, b) => {
      g.slowHero(.35,1.6)
      ice(b)
      if (L>2 && (g.hero.frost += 2.4)>5) { g.hero.frost = 0; g.hero.stun = .7; g.spark(g.hero.x,g.hero.y,o.c,44,.7) }
    }
    for (let i = 0; i<2+(L>2); i++) g.after(o,i*.3,() => spray(g,o,{n:1,wait:.5,r:9,hit:.55,left:1.7,on:bite,over:(_, b) => ice(b)}))
    return [.9+.3*(L>2),1.8]
  }},

fuse:{from:8,de:'Zünder',en:'Fuse',c:'#ff8a4c',v:132,range:50,
  act(g, o, L) {
    slam(g,o,o.small ? 52 : 74,.7,o.small ? .8 : 1.3,{done:() => { g.vanish(o); if (L>2) this.hatch(g,o) }})
    return [1,1]
  },
  hatch(g, o) { if (!o.small) for (const s of [-1,1]) g.call('fuse',{x:o.x+s*20,y:o.y,helper:true,life:.35,born:.3,extra:{small:true,r:11}}) },
  die(g, o, L) {
    if (L>1 && !o.small) g.warn({x:o.x,y:o.y,tx:o.x,ty:o.y,r:76,end:.8,hit:1.1,c:o.c})
    if (L>2) this.hatch(g,o)
  }},

shield:{from:9,de:'Schildträger',en:'Shieldbearer',c:'#8fb4ff',units:2,range:88,v:74,
  meet:(g, o, n, kind) => { if (!shotLike(kind) || !front(g,o,1.1)) return n; o.clang = g.time; return n*.2 },
  think(g, o, dt, L) {
    if (!(o.busy>0)) face(g,o,dt,1.5)
    if (L>2) for (const x of g.foes) if (x!==o && dist(x,o)<120) x.cover = g.time
  },
  act(g, o, L) {
    o.face = angle(o,g.mark)
    g.warn({o,kind:'cone',a:o.face,r:112,wide:.7,end:.74,hit:.95,then:() => { if (L>1) push(g,o) }})
    return [.74,1.3]
  }},

miner:{from:11,de:'Minenleger',en:'Minelayer',c:'#45d15c',units:1.5,range:480,shy:210,most:3,
  act(g, o, L) {
    const a = angle(o,g.mark), p = g.point(g.mark.x,g.mark.y)
    if (L>1 && o.step++%2) { // these wait until you step on them
      for (let i = 0; i<5; i++) g.mine({...g.free(p.x+Math.cos(i/5*TAU+a)*(80+g.random()*60),p.y+Math.sin(i/5*TAU+a)*(80+g.random()*60)),chain:L>2,c:o.c})
      return [.5,2]
    }
    for (const s of [-1,0,1]) drop(g,o,{x:p.x+s*112*Math.sin(a),y:p.y-s*112*Math.cos(a)},57,1.03)
    return [1.03,1.8]
  }},

thief:{from:12,de:'Punktedieb',en:'Point Thief',c:'#ffd68a',units:1.2,v:150,max:1,
  start(g, o, L) { if (L>2 && !o.helper) g.call('thief',{helper:true,level:L}) },
  think(g, o, dt, L, speed) {
    if (o.step===0) {
      g.walk(o,g.hero,speed*dt)
      if (dist(o,g.hero)<o.r+g.body()+8 && !(g.hero.gone>0)) {
        const n = Math.min(g.purse,Math.round(60+g.wave*8+g.purse*.04))
        g.purse -= n
        o.loot = n*2
        o.step = 1
        g.word(g.hero.x,g.hero.y-g.hero.r*3-20,'−'+n,'#ffdc94',20,1)
        g.say('steal')
        // the way out that is the farthest from you
        o.goal = [[0,.5],[1,.5],[.5,0],[.5,1]].map(([x,y]) => ({x:x*g.width,y:y*g.height})).sort((p, q) => dist(q,g.hero)-dist(q,o)*.6-dist(p,g.hero)+dist(p,o)*.6)[0]
      }
    } else {
      g.walk(o,o.goal,speed*1.08*dt)
      if (L>1 && (o.beat -= dt)<=0) { o.beat = 1.1; g.pool({x:o.x,y:o.y,r:40,slow:.4,left:3,c:'#8d88b8'}) }
      if (dist(o,o.goal)<o.r+4) g.vanish(o)
    }
    return true
  }},

whirl:{from:13,de:'Wirbler',en:'Whirler',c:'#e6e9f7',units:1.5,r:19,v:135,
  start(g, o) { o.a = angle(o,g.hero)+(g.random()-.5); o.fast = 1 },
  think(g, o, dt, L, speed) {
    let turned = false
    o.x += Math.cos(o.a)*speed*o.fast*dt
    o.y += Math.sin(o.a)*speed*o.fast*dt
    if (o.x<o.r || o.x>g.width-o.r) { o.a = Math.PI-o.a; turned = true }
    if (o.y<o.r || o.y>g.height-o.r) { o.a = -o.a; turned = true }
    const k = g.inRock(o.x,o.y,o.r)
    if (k) { const n = angle(k,o); o.a = 2*n+Math.PI-o.a; Object.assign(o,ahead(k,n,k.r+o.r+1)); turned = true }
    Object.assign(o,g.point(o.x,o.y,o.r))
    if (turned) { // turns towards you with every bounce, but not into the rock it has just hit
      if (!k) o.a += wrap(angle(o,g.mark)-o.a)*.75
      if (L>1) o.fast = Math.min(1.9,o.fast*1.1)
      if (L>2) for (let i = 0; i<4; i++) g.fire({o,x:o.x,y:o.y,a:angle(o,g.mark)+(i-1.5)*.5,speed:fast(g)*.9,r:6,hit:.5,c:o.c})
    }
    if (dist(o,g.hero)<o.r+g.body()+3) g.hurt(.85,o)
    return true
  }},

cannon:{from:14,de:'Kanonier',en:'Cannoneer',c:'#c3b39a',units:1.5,range:640,shy:230,v:56,most:3,
  act(g, o, L) {
    const n = L>1 ? 3 : 1
    for (let i = 0; i<n; i++) g.after(o,i*.36,() => drop(g,o,L>1 ? soon(g,.45+.15*i) : g.point(g.mark.x,g.mark.y),62,1.1,1.1,{lob:true,done:w => {
      if (L>2) for (let k = 0; k<4; k++) g.fire({o,x:w.tx,y:w.ty,a:(k+.5)/4*TAU,speed:210,r:6,hit:.5,left:1.1,c:o.c})
    }}))
    return [1.1+(n-1)*.36,2]
  }},

healer:{from:16,de:'Heiler',en:'Healer',c:'#ff9fce',units:1.5,range:330,shy:260,v:72,max:2,
  act(g, o, L) {
    if (L>2 && !o.spent && g.fallen.length) { // once: brings a defeated one back
      const x = g.fallen.pop()
      o.spent = true
      g.call(x.id,{x:o.x+30,y:o.y,level:x.level,helper:true,life:.6})
      return [.6,2]
    }
    const weak = g.near(o,300,o).filter(x => x.hp<x.max*.95 && !x.boss).sort((a, b) => a.hp/a.max-b.hp/b.max).slice(0,L>1 ? 3 : 1)
    if (!weak.length) { spray(g,o,{n:3,step:.3,hit:.5}); return [.76,1.9] }
    for (const x of weak) {
      x.hp = Math.min(x.max,x.hp+x.max*.25)
      g.fx.push({kind:'link',x:o.x,y:o.y,tx:x.x,ty:x.y,c:o.c,end:.4,left:.4})
      g.word(x.x,x.y-x.r-14,'+','#ff9fce',22)
    }
    return [.5,2.3]
  }},

splitter:{from:17,de:'Spalter',en:'Splitter',c:'#8fd66a',units:1.4,range:210,v:80,
  think(g, o, dt, L) { if (o.small && L>2 && o.age>6) { o.small = false; o.grown = true; o.r = 17; o.units = 1.4; o.max *= 2.6; o.hp = o.max; g.spark(o.x,o.y,o.c,50,.4) } },
  act(g, o) { hop(g,o,o.small ? 40 : 56,.9,o.small ? .6 : .95); return [.9,1.3] },
  die(g, o, L) {
    if (!o.small && !o.grown) for (let i = 0, n = L>1 ? 3 : 2; i<n; i++) g.call('splitter',{x:o.x+Math.cos(i/n*TAU)*22,y:o.y+Math.sin(i/n*TAU)*22,level:L,life:.32,born:.25,extra:{small:true,r:11,units:.25}})
  }},

boomer:{from:18,de:'Bumerangwerfer',en:'Boomeranger',c:'#e79a5b',units:1.2,range:390,shy:140,
  meet:(g, o, n) => o.spin>0 ? n*.4 : n,
  think(g, o, dt) { o.spin = Math.max(0,(o.spin || 0)-dt) },
  act(g, o, L) {
    for (const s of L>1 ? [-1,1] : [0]) spray(g,o,{n:1,a:angle(o,g.mark)+s*.42,wait:.62,speed:370,r:12,hit:.85,back:.85,left:3.4,curve:-s*.95,pass:true,stays:true,look:'boomerang'})
    if (L>2) g.after(o,2.4,() => { o.spin = 2.2 }) // back in hand it circles around its owner
    return [.62,2.4]
  }},

poison:{from:19,de:'Giftläufer',en:'Venom Snail',c:'#b7e34d',units:1.4,v:64,
  think(g, o, dt, L, speed) {
    if (!o.goal || dist(o,o.goal)<14) { const a = g.random()*TAU, d = 50+g.random()*150; o.goal = g.free(g.mark.x+Math.cos(a)*d,g.mark.y+Math.sin(a)*d,o.r) }
    g.walk(o,o.goal,speed*dt)
    if ((o.beat -= dt)<=0) { o.beat = .34; g.pool({x:o.x,y:o.y,r:21,hit:.22,left:L>1 ? 8 : 4.2,c:o.c}) }
    return true
  },
  die(g, o, L) { if (L>2) g.pool({x:o.x,y:o.y,r:88,hit:.3,left:5,c:o.c}) }},

grabber:{from:21,de:'Greifer',en:'Grappler',c:'#ff7c63',units:1.6,range:400,
  act(g, o, L) {
    const hook = () => g.warn({o,kind:'line',a:angle(o,g.mark),r:13,length:440,end:.72,hit:.5,edge:L>1,look:'hook',then:() => {
      g.hero.pull = {o,speed:640,left:.7,stop:o.r+30}
      g.goal = null
      g.after(o,.2,() => slam(g,o,66,.5,1))
    }})
    const k = L>2 && g.rocks.filter(k => dist(k,g.mark)<330 && dist(k,o)>90).sort((a, b) => dist(a,g.mark)-dist(b,g.mark))[0]
    if (!k) { hook(); return [1.4,1.8] }
    const a = angle(k,g.mark)+1.5*o.side // swings around a rock first
    o.dash = {...ahead(k,a,k.r+o.r+4),speed:520,left:.8}
    g.after(o,.6,hook)
    return [2,1.8]
  }},

drummer:{from:22,de:'Trommler',en:'Drummer',c:'#ff9d76',units:1.6,range:340,shy:120,v:60,
  act(g, o, L) {
    const beat = () => slam(g,o,38,.6,.8,{done:() => { g.ring({o,x:o.x,y:o.y,to:460,speed:165,hit:.85,gap:angle(o,g.mark)+(g.random()-.5)*1.7,wide:1.15,back:L>2}); g.say('drum') }})
    beat()
    if (L<2) return [.7,2.3]
    g.after(o,.8,beat)
    return [1.5,2.5]
  }},

seeker:{from:23,de:'Sucher',en:'Seeker',c:'#f2b45c',units:1.4,range:460,shy:220,
  think(g, o, dt, L) {
    if (L<3) return
    const own = g.shots.filter(b => b.o===o && b.turn && b.time>.6) // two of its balls become a large one
    for (let i = 0; i<own.length; i++) for (let j = i+1; j<own.length; j++) if (own[i].left>0 && own[j].left>0 && dist(own[i],own[j])<26) {
      own[j].left = 0
      Object.assign(own[i],{r:Math.min(24,own[i].r*1.45),hit:Math.min(2,own[i].hit*1.6),left:own[i].left+1})
    }
  },
  act(g, o, L) { spray(g,o,{n:L>1 ? 3 : 1,step:.6,wait:.7,speed:128,turn:1.7,r:11,hit:.85,left:6,look:'orb'}); return [.7,L>1 ? 3 : 2.4] }},

twins:{from:24,de:'Zwillinge',en:'Twins',c:'#ff9ae1',count:2,spread:46,units:2.2,r:15,v:92,range:240,
  think(g, o, dt, L, speed) {
    const m = o.mate
    if (!m || m.hp<=0) { o.laser = 0; if (L>2) o.rush = 1; return }
    o.lead ??= !m.lead
    if (!o.lead) return true
    o.t += dt
    o.a = (o.a ?? angle(o,m))+(L>1 ? .8*o.side*dt : 0)
    const k = o.t%3.6, c = {x:(o.x+m.x)/2,y:(o.y+m.y)/2}, to = ahead(c,angle(c,g.mark),k<1.5 ? Math.min(dist(c,g.mark),40) : 0)
    g.walk(o,g.point(to.x-Math.cos(o.a)*118,to.y-Math.sin(o.a)*118,o.r),speed*dt)
    g.walk(m,g.point(to.x+Math.cos(o.a)*118,to.y+Math.sin(o.a)*118,o.r),speed*dt)
    o.laser = k<1.5 ? 0 : k<2.2 ? 1 : 2
    if (o.laser===2 && near(o,m,g.hero,6+g.body())) g.hurt(.85,o,{how:'line'})
    return true
  },
  act(g, o) { hop(g,o,60,.85,.9); return [.85,1.3] }},

digger:{from:26,de:'Gräber',en:'Burrower',c:'#c99a6b',units:1.5,v:90,
  start(g, o) { o.t = 1 },
  think(g, o, dt, L, speed) {
    o.t -= dt
    if (o.step===0) {
      if (o.t<=0) { o.step = 1; o.t = 1.1; o.gone = 99; o.stabs = L>2 ? 3 : 1; g.spark(o.x,o.y,o.c,40,.3) }
    } else if (o.step===1) {
      g.walk(o,g.mark,speed*2.2*dt)
      if (o.t<=0) {
        o.step = 2
        Object.assign(o,g.free(g.mark.x,g.mark.y,o.r))
        slam(g,o,54,.92,1.1,{done:() => {
          if (L>1) g.pool({x:o.x,y:o.y,r:44,slow:.45,left:4,c:'#8a6a4c'})
          if (--o.stabs>0) { o.step = 1; o.t = .15 } else { o.step = 0; o.t = 1.9; o.gone = 0 }
        }})
      }
    }
    return true
  }},

sniper:{from:27,de:'Scharfschütze',en:'Marksman',c:'#e5566d',units:1.3,range:2000,shy:300,most:3,
  act(g, o, L) {
    g.warn({o,kind:'line',a:angle(o,g.mark),r:8,end:1.9,hit:1.8,pass:L>2,look:'aim',track:turn(g,1.7,.45),done:() => {
      g.say('snipe')
      if (L>1) { const a = g.random()*TAU; o.dash = {...g.free(g.mark.x+Math.cos(a)*380,g.mark.y+Math.sin(a)*300,o.r),speed:430,left:1.2} }
    }})
    return [1.9,1.7]
  }},

crystal:{from:28,de:'Kristall',en:'Crystal',c:'#8fd0ff',units:2,inside:true,still:true,max:2,
  start(g, o) { o.a = g.random()*TAU; o.t = 1 },
  think(g, o, dt, L) {
    const n = L>2 ? 6 : 4
    if ((o.t -= dt)<=0) { o.step = (o.step+1)%3; o.t = [1.6,.95*g.quick,2.8][o.step]; if (o.step===0 && L>1) o.side *= -1 }
    o.omega = o.step===2 ? .42*o.side : 0
    o.a += dt*o.omega
    if (o.step) burnLines(g,o,Array.from({length:n},(_, i) => g.ray(o.x,o.y,o.a+i/n*TAU,L>1 ? 290 : 235)),o.step===2,.85)
    else o.beams = null
    return true
  }},

beetle:{from:29,de:'Panzerkäfer',en:'Armoured Beetle',c:'#8391c9',units:2.2,r:20,range:300,v:62,
  meet(g, o, n, kind) {
    if (!shotLike(kind)) return n
    if (o.rolled>g.time) { o.clang = g.time; g.fire({o,x:o.x,y:o.y,a:angle(o,g.hero),speed:fast(g),r:6,hit:.4,c:o.c}); return 0 }
    if (front(g,o,1.25)) { o.clang = g.time; return n*.12 }
    return n*1.25
  },
  think(g, o, dt, L, speed) {
    if (o.busy>0) return
    face(g,o,dt,1.05)
    if (L<2 && dist(o,g.mark)>125) { g.walk(o,g.mark,speed*dt); return true } // its first blow is short
  },
  act(g, o, L) {
    if (L<2) { g.warn({o,kind:'cone',a:o.face,r:150,wide:.42,end:.78,hit:1}); return [1.5,1.4] }
    if (L>2) o.rolled = g.time+1.1*g.quick
    charge(g,o,{r:27,length:520,end:1,hit:1.2,done:w => { o.face = w.a }})
    return [1.9,1.7]
  }},

summoner:{from:31,de:'Beschwörer',en:'Summoner',c:'#b78bff',units:2,range:430,shy:300,v:60,max:2,
  act(g, o, L) {
    const own = g.foes.filter(x => x.id==='imp' && x.hp>0)
    if (L>2 && own.length>1 && o.hp<o.max*.6) { // gives one up to heal itself
      const x = own[0]
      g.fx.push({kind:'link',x:x.x,y:x.y,tx:o.x,ty:o.y,c:o.c,end:.4,left:.4})
      g.vanish(x)
      o.hp = Math.min(o.max,o.hp+o.max*.3)
      return [.6,2.4]
    }
    if (own.length<6) for (const s of [-1,1]) g.call('imp',{x:o.x+s*34,y:o.y+10,level:L>1 ? 2 : 1,helper:true})
    else spray(g,o,{n:3})
    return [.8,3.8]
  }},
imp:{de:'Helfer',en:'Imp',c:'#d9b8ff',r:10,v:112,life:.42,range:16,
  think(g, o, dt, L, speed) {
    if (L<2) return
    if (dist(o,g.mark)>230) g.walk(o,g.mark,speed*dt)
    else if ((o.beat -= dt)<=0) { o.beat = 2.4; spray(g,o,{n:1,wait:.5,r:5,hit:.4}) }
    return true
  },
  act(g, o) { slam(g,o,22,.4,.42); return [.4,.9] }},

ghost:{from:32,de:'Phasengeist',en:'Phase Ghost',c:'#978aff',units:1.4,range:420,v:82,
  meet(g, o, n, kind) {
    if (kind!=='q' || o.level<3 || o.decoy || g.time<(o.dodged || 0)) return n
    o.dodged = g.time+5
    g.spark(o.x,o.y,o.c,30,.3)
    Object.assign(o,g.free(o.x+Math.cos(angle(g.hero,o)+1.57*o.side)*95,o.y+Math.sin(angle(g.hero,o)+1.57*o.side)*95,o.r))
    return 0
  },
  think(g, o) { if (o.decoy) { if (o.age>5) g.vanish(o); return true } },
  act(g, o, L) {
    if (L>1) g.call('ghost',{x:o.x,y:o.y,helper:true,life:.12,born:0,extra:{decoy:true,worth:0}})
    o.gone = 1
    g.spark(o.x,o.y,o.c,34,.3)
    g.after(o,.82,() => { // comes out behind you
      const a = Math.hypot(g.hero.vx,g.hero.vy)>20 ? Math.atan2(g.hero.vy,g.hero.vx)+Math.PI : g.random()*TAU
      Object.assign(o,g.free(g.mark.x+Math.cos(a)*52,g.mark.y+Math.sin(a)*52,o.r))
      o.gone = 0
      slam(g,o,64,.64,1.05)
    })
    return [1.6,1.7]
  }},

hound:{from:34,de:'Hetzer',en:'Hound',c:'#d98a8a',count:3,spread:34,units:1.8,r:13,v:112,range:270,
  start(g, o) { o.cd = .5+.4*(g.foes.filter(x => x.id==='hound').length%3) }, // one after the other
  act(g, o, L) {
    charge(g,o,{r:17,length:310,end:.63,hit:.75,a:angle(o,L>1 ? soon(g,.36) : g.mark),then:() => { if (L>2) for (const x of g.foes) if (x.id==='hound') x.rush = 3 }})
    return [.6,1.6]
  }},

weaver:{from:36,de:'Weber',en:'Weaver',c:'#d4c8e8',units:1.5,range:460,shy:240,most:3,
  act(g, o, L) {
    const p = soon(g,.45)
    for (const q of L>2 ? [0,1,2].map(i => ahead(p,i/3*TAU,70)) : [p]) drop(g,o,q,58,.86,.15,{lob:true,
      then:() => { if (L>1 && Math.hypot(g.hero.x-q.x,g.hero.y-q.y)<30) g.hero.stun = .7 },
      done:() => g.pool({x:q.x,y:q.y,r:58,slow:.5,left:5,c:o.c,look:'web'})})
    g.after(o,.9,() => spray(g,o,{n:3,step:.1,wait:.45,speed:fast(g)*1.25,r:5,hit:.5}))
    return [1.4,1.9]
  }},

crow:{from:38,de:'Krähe',en:'Crow',c:'#a79fd0',units:1.4,fly:true,r:16,v:265,
  start(g, o) { o.t = .8 },
  think(g, o, dt, L, speed) {
    if (o.step===0) {
      if ((o.t -= dt)>0) return true
      const p = soon(g,.4), n = L>1 ? 6 : 4
      o.goal = edge(g,o,angle(o,p),o.r)
      o.step = 1
      o.gap = o.goal.d/speed/n
      o.t = dist(o,p)/speed%o.gap // one of them always falls where you are
      return true
    }
    g.walk(o,o.goal,speed*dt)
    if ((o.t -= dt)<=0) { o.t = o.gap; g.warn({x:o.x,y:o.y,tx:o.x,ty:o.y,r:44,end:.9,hit:.9,c:o.c}) }
    if (dist(o,o.goal)<5) { o.step = 0; o.again = !o.again; o.t = L>2 && o.again ? .15 : 1.5 }
    return true
  }},

warden:{from:41,de:'Wächter',en:'Warden',c:'#74976a',units:2.2,range:300,shy:230,v:58,max:1,
  think(g, o, dt, L) {
    o.links = g.near(o,300,o).filter(x => x.id!=='warden').sort((a, b) => b.max-a.max).slice(0,L>2 ? 9 : L>1 ? 3 : 1)
    for (const x of o.links) x.cover = g.time
  },
  act(g, o) { spray(g,o,{n:3,step:.16,hit:.55}); return [.76,2.2] }},

storm:{from:44,de:'Gewitterling',en:'Stormling',c:'#fff06b',units:1.6,range:520,shy:180,most:2,
  act(g, o, L) {
    const a = angle(o,g.mark)
    for (const k of L>1 ? [-.24,.24] : [0]) for (let i = 1; i<=5; i++) { // one strike after the other
      const p = ahead(o,a+k,20+i*86)
      if (p.x<0 || p.y<0 || p.x>g.width || p.y>g.height) break
      drop(g,o,p,42,.62+i*.13,.9,{look:'bolt',done:() => { if (L>2 && i%2===0) g.pool({x:p.x,y:p.y,r:42,hit:.26,left:2.6,c:o.c}) }})
    }
    return [1.3,2]
  }},

tower:{from:51,de:'Turm',en:'Turret',c:'#9fb0d8',units:2.4,inside:true,still:true,r:20,max:2,
  start(g, o) { o.t = 1 },
  think(g, o, dt, L) {
    const arms = L>1 ? 2 : 1
    if ((o.t -= dt)<=0) {
      o.step = (o.step+1)%3
      o.t = [1.9,.7*g.quick,3.4][o.step]
      if (o.step===1) { o.a = angle(o,g.mark)-1.2*o.side; g.warn({o,kind:'fan',a:o.a,n:arms,step:Math.PI,r:120,end:.7,hit:0}) } // turns towards you
    }
    if (o.step===2 && (o.beat -= dt)<=0) {
      o.beat = .125
      o.a += .24*o.side*(L>2 && o.t<1.7 ? -1 : 1)
      for (let i = 0; i<arms; i++) g.fire({o,x:o.x,y:o.y,a:o.a+i*Math.PI,speed:165,r:6,hit:.5,left:6,c:o.c})
    }
    return true
  }},

clocker:{from:54,de:'Taktdieb',en:'Time Thief',c:'#e7c36a',units:1.6,range:420,shy:200,
  act(g, o, L) {
    const late = s => () => { for (const k of ['q','d',...g.tools(true)]) g.hero.cd[k] += s; g.word(g.hero.x,g.hero.y-g.hero.r*3-20,'+'+s+' s','#e7c36a',18,1) }
    if (L>2 && o.step++%2) { drop(g,o,soon(g,.4),88,1.25,.4,{then:late(3)}); return [1.25,1.9] }
    spray(g,o,{n:L>1 ? 3 : 1,step:.2,r:10,hit:.6,on:late(1.5),look:'orb'})
    return [.76,1.7]
  }},

giant:{from:57,de:'Koloss',en:'Colossus',c:'#c79a86',units:4,life:4.6,r:31,range:165,v:46,max:2,
  act(g, o, L) {
    g.warn({o,kind:'cone',a:angle(o,g.mark),r:225,wide:.62,end:1.12,hit:1.6,done:() => { if (L>1) g.ring({o,x:o.x,y:o.y,to:330,speed:190,hit:.8}) }})
    if (L>2) for (let i = 0; i<4; i++) { const a = g.random()*TAU; drop(g,o,g.point(g.mark.x+Math.cos(a)*110,g.mark.y+Math.sin(a)*110),46,1+i*.18,1) }
    return [L>2 ? 1.7 : 1.2,1.6]
  }},

juggler:{from:61,de:'Gaukler',en:'Trickster',c:'#ff7ad9',units:2,range:380,shy:120,
  act(g, o, L) { // never the same trick twice in a row
    const trick = () => {
      o.trick = g.pick(['jumper','fan','beam','dasher','miner','cannon','storm','drummer','boomer'].filter(id => id!==o.trick))
      o.c = kinds[o.trick].c
      return kinds[o.trick].act(g,o,L>2 ? 3 : 1)
    }
    const [busy,rest] = trick()
    if (L<2) return [busy,rest]
    g.after(o,busy+.15,trick)
    return [busy+1.3,rest]
  }},

// --- Bosses -----------------------------------------------------------------------------------------

nova:{boss:true,de:'Nova',en:'Nova',title:['Der sterbende Stern','The Dying Star'],grudge:['Der Stern, der dich verbrannte','The Star That Burned You'],c:'#ff88bc',r:34,range:330,v:70,
  think(g, o, dt) { // with half of its life left it pulls you in, like a star
    if (o.hp>o.max*.5) return
    o.t = (o.t+dt)%9
    o.pulls = o.t>6.4
    if (!o.pulls || dist(o,g.hero)<70 || g.hero.gone>0) return
    const a = angle(g.hero,o)
    g.hero.x += Math.cos(a)*60*dt
    g.hero.y += Math.sin(a)*60*dt
  },
  act(g, o, L) {
    const k = o.step++%4, a = angle(o,g.mark), n = 12+2*L
    if (k===0) { hop(g,o,94,1.16,1.1); return [1.16,.5] }
    if (k===2) { for (const s of L>1 ? [-.45,0,.45] : [0]) g.warn({o,kind:'line',a:a+s,r:L>1 ? 27 : 42,end:1.12,hit:1.2}); return [1.12,.5] }
    circle(g,o,n,{a})
    if (L>1) circle(g,o,n,{a:a+Math.PI/n,wait:1.14})
    return [L>1 ? 1.14 : .76,.5]
  },
  rage(g, o, L) { // a supernova runs over the whole field
    slam(g,o,150,1.4,1.3,{done:() => { for (let i = 0; i<L; i++) g.after(o,i*.75,() => { g.ring({o,x:o.x,y:o.y,r:60,to:620,speed:205,hit:.9,gap:angle(o,g.mark)+(g.random()-.5)*1.8,wide:1.15}); g.say('drum') }) }})
    return [1.5+.6*L,.7]
  }},

crown:{boss:true,de:'Krone',en:'Crown',title:['Macht ohne Reich','Power Without a Realm'],grudge:['Die Macht, vor der du knietest','The Power You Knelt To'],c:'#ffd68a',r:34,range:360,v:70,
  act(g, o, L) {
    const k = o.step++%5, a = angle(o,g.mark), p = g.point(g.mark.x,g.mark.y)
    if (k===0) { for (let i = -L; i<=L; i++) drop(g,o,{x:p.x+i*118*Math.sin(a),y:p.y-i*118*Math.cos(a)},66,1.03,1.1); return [1.03,.5] }
    if (k===1) {
      const run = () => charge(g,o,{r:37,length:480,hit:1.2})
      run()
      if (L>1) g.after(o,1,run)
      return [L>1 ? 1.85 : .85,.55]
    }
    if (k===2) { g.warn({o,kind:'line',a,r:42,end:1.12,hit:1.2,track:L>1 && turn(g,.4)}); return [1.12,.5] }
    if (k===3) { circle(g,o,12); return [.76,.5] }
    // its spikes come off and hunt you
    for (let i = 0; i<2+L; i++) g.after(o,i*.36,() => { g.fire({o,x:o.x,y:o.y-26,a:-Math.PI/2+(i-1)*.7,speed:158,turn:2.3,r:11,hit:.8,left:5.5,c:o.c,look:'spike'}); g.say('foe') })
    return [.4+.36*(2+L),.9]
  },
  rage(g, o, L) { // the crown comes down around you. One side stays open, and the middle falls last.
    const p = soon(g,.2), a = g.random()*TAU, n = 8
    for (let i = 0; i<n-2; i++) drop(g,o,g.point(p.x+Math.cos(a+i/n*TAU)*106,p.y+Math.sin(a+i/n*TAU)*106),46,.72+i*.1,.95,{lob:true})
    drop(g,o,p,86,1.6-.12*L,1.2)
    return [1.6,.6]
  }},

brood:{boss:true,de:'Brutmutter',en:'Broodmother',title:['Mutter der Tausend','Mother of Thousands'],grudge:['Ihre Kinder kennen deinen Geruch','Her Brood Knows Your Scent'],c:'#c4e06a',r:36,range:300,v:62,
  act(g, o, L) {
    const k = o.step++%4
    if (k===0) { // destroy the eggs before they hatch
      for (let i = 0; i<2+L; i++) g.call('egg',{...g.free(60+g.random()*(g.width-120),60+g.random()*(g.height-120),16),helper:true,born:.4})
      return [.7,.9]
    }
    if (k===1) { spray(g,o,{n:5+2*L,step:.2}); return [.76,.6] }
    if (k===2) { hop(g,o,92,1.16,1.1); return [1.16,.6] }
    for (let i = 0; i<2+L; i++) { const p = i ? ahead(g.mark,g.random()*TAU,120) : soon(g,.4); drop(g,o,g.point(p.x,p.y),58,.95+i*.12,.8,{lob:true,done:w => g.pool({x:w.tx,y:w.ty,r:58,hit:.2,slow:.3,left:5,c:o.c})}) }
    return [1.2,.7]
  },
  rage(g, o, L) { // jumps again and again, and every time some of her young ones fall off
    const jump = () => hop(g,o,82,.95,1,{done:w => { for (let i = 0; i<L; i++) if (g.foes.length<26) g.call('swarm',{x:w.tx+(i ? -26 : 26),y:w.ty,helper:true,born:.4}) }})
    jump()
    for (let i = 1; i<=L; i++) g.after(o,i*1.08,jump)
    return [1+1.08*L,.9]
  }},
egg:{de:'Ei',en:'Egg',c:'#fff0b8',r:13,life:.8,still:true,
  think(g, o) {
    if (o.age>5.5) { g.vanish(o); for (let i = 0; i<3; i++) g.call('swarm',{x:o.x+Math.cos(i*2.1)*14,y:o.y+Math.sin(i*2.1)*14,helper:true,born:.25}) }
    return true
  }},

clock:{boss:true,de:'Uhrwerk',en:'Clockwork',title:['Die letzte Stunde','The Final Hour'],grudge:['Deine Zeit war abgelaufen','Your Time Had Run Out'],c:'#e8ad4a',r:38,still:true,
  start(g, o, L) {
    const a = angle({x:g.width/2,y:g.height/2},g.hero)
    Object.assign(o,{x:g.width/2,y:g.height/2,t:1.4,spin:1,turns:0,hands:[a+2.2,a+3.9,a+.9].slice(0,1+L)})
  },
  think(g, o, dt, L) {
    const long = Math.hypot(g.width,g.height)/2
    if ((o.t -= dt)<=0) { // rest, show the hands, turn them
      if (o.step===2) { o.spin *= -1; o.step = ++o.turns%2 ? 1 : 0; o.t = o.step ? .9 : 1.7 }
      else { o.step++; o.t = o.step===1 ? 1 : 6.5 }
    }
    // Second half: one more hand, and all of them turn back on the way
    if (o.phase && !o.step && o.hands.length<2+L) o.hands.push(o.hands[0]+Math.PI)
    if (o.phase && o.step===2 && !o.back && o.t<3.1) { o.back = true; o.spin *= -1; g.say('drum') }
    if (o.step!==2) o.back = false
    const pace = [.5,.3,.5,.3].map(k => k*o.spin)
    if (o.step===2) o.hands = o.hands.map((a, i) => a+dt*pace[i])
    if (o.step) burnLines(g,o,o.hands.map((a, i) => ({...g.ray(o.x,o.y,a,long*(i===1 ? .6 : 1),true),omega:o.step===2 ? pace[i] : 0})),o.step===2,.95,9)
    else o.beams = null
    if ((o.beat -= dt)<=0) {
      o.beat = 2.7-.4*L
      if (o.count = !o.count) circle(g,o,12,{speed:150,hit:.6})
      else for (let i = 0; i<1+L; i++) drop(g,o,i ? ahead(soon(g,.4),i*2.4,105) : soon(g,.4),54,1+i*.15)
    }
    return true
  }},

drake:{boss:true,de:'Sturmdrache',en:'Storm Drake',title:['Flügel aus Gewitter','Wings of Thunder'],grudge:['Der Donner nach deinem Fall','The Thunder After Your Fall'],c:'#6fb6ff',r:36,fly:true,range:230,v:88,
  start(g, o) { o.t = 5 },
  meet:(g, o, n) => o.high ? n*.3 : n,
  think(g, o, dt, L) {
    if (!o.high) { // on the ground
      if ((o.t -= dt)<=0 && !(o.busy>0)) { o.high = true; o.lanes = 2+L+(o.phase ? 1 : 0); o.goal = null }
      else return
    }
    if (o.wait>0) { o.wait -= dt; return true }
    if (!o.goal) {
      if (!o.lanes) { // comes down on you
        o.high = false
        o.t = 7
        hop(g,o,100,1.24,1.2)
        o.busy = 1.24
        o.cd = 1.9
        return true
      }
      o.lanes--
      const a = angle(o,g.mark)
      o.goal = edge(g,o,a,o.r)
      o.drop = 40
      o.wait = .55*g.quick
      g.warn({o,kind:'fan',a,n:1,step:0,r:Math.min(520,o.goal.d),end:.55,hit:0})
      return true
    }
    const a = angle(o,o.goal), s = 540*dt
    g.walk(o,o.goal,s)
    if ((o.drop -= s)<=0) {
      o.drop = 86
      for (const k of L>1 ? [-100,0,100] : [0]) { const p = ahead(o,a+Math.PI/2,k); if (p.x>0 && p.y>0 && p.x<g.width && p.y<g.height) drop(g,o,p,44,.78,.95,{look:'bolt'}) }
    }
    if (dist(o,o.goal)<8) o.goal = null
    return true
  },
  act(g, o, L) {
    if (o.step++%2) { spray(g,o,{n:5+2*L,step:.21}); return [.76,.6] }
    g.warn({o,kind:'cone',a:angle(o,g.mark),r:275,wide:.42,end:1.15,hit:1.25})
    return [1.15,.7]
  },
  rage(g, o, L) { // two arms of lightning turn away from it
    const a = angle(o,g.mark)
    for (let i = 0; i<13; i++) for (let j = 0; j<1+L; j++) {
      const p = ahead(o,a+j/(1+L)*TAU+i*.36,58+i*23)
      if (p.x>0 && p.y>0 && p.x<g.width && p.y<g.height) drop(g,o,p,37,.62+i*.1,.9,{look:'bolt'})
    }
    return [2,.7]
  }},

winter:{boss:true,de:'Winterkönigin',en:'Winter Queen',title:['Der endlose Frost','The Endless Frost'],grudge:['Dein Grab aus Eis','Your Grave of Ice'],c:'#a8e6ff',r:34,range:360,shy:150,v:66,
  act(g, o, L) {
    const k = o.step++%4, cold = () => g.slowHero(.35,1.6)
    if (k===0) { // a ring of ice closes in on you. There is one way out.
      const p = {x:g.mark.x,y:g.mark.y}, a = g.random()*TAU
      for (let i = 0; i<L; i++) g.after(o,i*1.2,() => { g.ring({o,...p,r:400,home:true,speed:135,hit:.85,gap:a+i*1.6,wide:1.25}); g.say('drum') })
      return [1.4+L*.8,.6]
    }
    if (k===1) { for (let i = 0; i<5+2*L; i++) g.after(o,i*.24,() => drop(g,o,soon(g,.35),46,.9,.7,{lob:true})); return [1.5+.4*L,.6] }
    if (k===2) { spray(g,o,{n:7+2*L,step:.17,r:8,hit:.6,on:cold}); return [.76,.6] }
    const a = g.random()*Math.PI // icy spikes in a star through your place
    for (let i = 0; i<2+L; i++) { const b = a+i/(2+L)*Math.PI, q = edge(g,g.mark,b+Math.PI); g.warn({o,kind:'line',x:q.x,y:q.y,a:b,r:19,end:1.15,hit:1,pass:true}) }
    return [1.15,.6]
  },
  rage(g, o, L) { // spears of ice run over the field, away from the side where you are
    const n = Math.min(6+L,Math.floor(g.width/104)), wide = g.width/n, left = g.mark.x<g.width/2
    for (let i = 0; i<n; i++) { const x = (i+.5)*wide; g.warn({o,kind:'line',x:left ? x : g.width-x,y:0,a:Math.PI/2,length:g.height,r:wide*.34,end:.85+i*.2,hit:1,pass:true}) }
    return [.9+n*.2,.6]
  }},

puppeteer:{boss:true,de:'Puppenspieler',en:'Puppeteer',title:['Hand an allen Fäden','A Hand on Every String'],grudge:['Hält noch einen Faden an dir','Still Holds One of Your Strings'],c:'#d58cff',r:34,range:420,shy:220,v:60,life:.8,
  start(g, o, L) { this.dolls(g,o,L) },
  dolls(g, o, L) {
    o.links = Array.from({length:2+L},(_, i) => g.call('doll',{...g.free(o.x+Math.cos(i*2.1)*120,o.y+Math.sin(i*2.1)*90,17),helper:true,life:.055*o.max/g.unit,level:L,born:.6,extra:{role:i%3}}))
  },
  meet:(g, o, n) => o.links.some(x => x.hp>0) ? n*.2 : n*1.5,
  think(g, o, dt, L) { // without his dolls he is helpless for a while
    if (o.links.some(x => x.hp>0)) return
    if (!o.down) { o.down = 5; o.busy = 0; g.warns = g.warns.filter(w => w.o!==o); g.spark(o.x,o.y,o.c,120,.5) }
    if ((o.down -= dt)>0) return true
    o.down = 0
    this.dolls(g,o,L)
  },
  act(g, o, L) {
    if (o.step++%2) { circle(g,o,10+2*L,{hit:.6}); return [.76,1.4] }
    for (let i = 0; i<2+L; i++) { const x = g.mark.x+(i-(1+L)/2)*96; if (x>0 && x<g.width) g.warn({o,kind:'line',x,y:0,a:Math.PI/2,length:g.height,r:17,end:.95+i*.12,hit:.9,pass:true}) }
    return [1.4,1.3]
  },
  rage(g, o, L) { // a net of strings. The second one closes the gaps of the first.
    const p = {x:g.mark.x,y:g.mark.y}, side = 112
    const net = by => { for (let i = -2; i<=2; i++) {
      const x = p.x+i*side+by, y = p.y+i*side+by
      if (x>0 && x<g.width) g.warn({o,kind:'line',x,y:0,a:Math.PI/2,length:g.height,r:14,end:.95,hit:.85,pass:true})
      if (y>0 && y<g.height) g.warn({o,kind:'line',x:0,y,a:0,length:g.width,r:14,end:.95,hit:.85,pass:true})
    } }
    net(0)
    g.after(o,.8,() => net(side/2))
    if (L>1) g.after(o,1.6,() => net(0))
    return [1+.8*L,1.1]
  }},
doll:{de:'Puppe',en:'Doll',c:'#f0c9ff',range:300,v:84,
  act(g, o) {
    if (o.role===0) { charge(g,o,{r:19,length:330,end:.8,hit:.85}); return [.85,1.9] }
    if (o.role===1) { hop(g,o,62,.95,.85); return [.95,1.9] }
    spray(g,o,{n:3,step:.22,hit:.55})
    return [.76,1.9]
  }},

kraken:{boss:true,de:'Krake',en:'Kraken',title:['Schrecken der Tiefe','Terror of the Deep'],grudge:['Zog dich schon einmal hinab','Dragged You Under Once Before'],c:'#ff8f7a',r:38,range:380,v:50,
  act(g, o, L) {
    const k = o.step++%4
    if (k===0) { // its arms come from the edge
      for (let i = 0; i<2+L; i++) {
        const a = g.random()*TAU, q = edge(g,g.mark,a), p = i ? ahead(g.mark,a+1.6,(i%2 ? 1 : -1)*52*i) : g.mark
        g.warn({o,kind:'line',x:q.x,y:q.y,a:angle(q,p),length:q.d+190,r:25,end:.95+i*.2,hit:1.1,pass:true,look:'arm'})
      }
      return [1.1+.2*L,.6]
    }
    if (k===1) { // dives and comes up below you
      o.gone = 1.1
      g.spark(o.x,o.y,o.c,70,.4)
      g.after(o,1,() => { Object.assign(o,g.free(g.mark.x,g.mark.y,o.r)); o.gone = 1.15*g.quick; drop(g,o,o,94,1.15,1.2) })
      return [2.3,.6]
    }
    if (k===2) { for (let i = 0; i<3+L; i++) { const p = i ? ahead(g.mark,g.random()*TAU,130) : soon(g,.4); drop(g,o,g.point(p.x,p.y),56,.9+i*.1,.6,{lob:true,done:w => g.pool({x:w.tx,y:w.ty,r:58,slow:.45,hit:.12,left:5,c:'#6a5aa8'})}) } return [1.3,.6] }
    for (const s of L>1 ? [-1,1] : [o.side]) circle(g,o,9+2*L,{curve:s*.55,left:4})
    o.side *= -1
    return [.76,.7]
  },
  rage(g, o, L) { // four arms lock you in, then it reaches for the middle
    const p = {x:g.mark.x,y:g.mark.y}, a = g.random()*TAU/4
    for (let i = 0; i<4; i++) { const b = a+i*TAU/4, q = ahead(p,b+TAU/4,74), s = edge(g,g.point(q.x,q.y,2),b+Math.PI); g.warn({o,kind:'line',x:s.x,y:s.y,a:b,r:21,end:1+i*.1,hit:1.1,pass:true,look:'arm'}) }
    drop(g,o,p,50,2.1-.15*L,1.2)
    return [2.1,.6]
  }},

stone:{boss:true,de:'Steinriese',en:'Stone Giant',title:['Der wandelnde Berg','The Walking Mountain'],grudge:['Der Berg, der dich begrub','The Mountain That Buried You'],c:'#d8b48a',r:38,range:300,v:46,
  act(g, o, L) {
    const k = g.rocks.length<2 ? 3 : o.step++%4
    if (k===0) { // only a rock protects you from this look
      g.warn({o,kind:'gaze',end:2.4,hit:1.4})
      g.hint = {de:'Hinter einen Felsen!',en:'Get behind a rock!',to:g.time+2.4*g.quick}
      g.say('charge')
      return [2.4,.8]
    }
    if (k===1) { spray(g,o,{n:2+L,step:.5,wait:.9,speed:175,r:19,hit:1,bounce:3,left:7,pass:true,look:'boulder'}); return [.9,.8] }
    if (k===2) { slam(g,o,92,.85,1.1,{done:() => { for (let i = 0; i<L; i++) g.after(o,i*.7,() => g.ring({o,x:o.x,y:o.y,r:60,to:520,speed:185,hit:.8,gap:angle(o,g.mark)+(g.random()-.5)*2,wide:1.15})) }}); return [1.2+.6*L,.6] }
    for (let i = 0; i<3+L; i++) { // some of the stones stay and give you cover
      const p = i ? g.point(g.mark.x+Math.cos(i*2.3)*130,g.mark.y+Math.sin(i*2.3)*130,40) : g.point(g.mark.x,g.mark.y,40)
      drop(g,o,p,50,1+i*.16,1,{lob:true,done:() => { if (i>1 && g.rocks.length<4 && g.rocks.every(q => dist(q,p)>q.r+70)) g.rocks.push({x:p.x,y:p.y,r:30,turn:g.random()}) }})
    }
    return [1.7,.6]
  },
  rage(g, o, L) { // every rock on the field answers its blow
    const near = [...g.rocks].sort((a, b) => dist(a,g.mark)-dist(b,g.mark)).slice(0,1+L)
    slam(g,o,86,.95,1.1,{done:() => near.forEach((k, i) => g.after(o,.1+i*.5,() => { g.ring({o,x:k.x,y:k.y,r:k.r,to:300,speed:165,hit:.8,gap:angle(k,g.mark)+(g.random()-.5)*1.8,wide:1.4}); g.say('thump') }))})
    return [1.3+.5*near.length,.7]
  }},

sun:{boss:true,de:'Sonne und Mond',en:'Sun and Moon',title:['Zwischen Tag und Nacht','Between Day and Night'],grudge:['Sahen dich schon einmal untergehen','Watched You Set Once Before'],tag:['Sonne','Sun'],c:'#ffc75e',r:31,range:340,shy:120,v:64,life:.55,worth:.5,
  start(g, o, L) { o.x = g.width*(o.y>g.height/2 ? .74 : .26); o.mate = g.call('moon',{x:g.width-o.x,y:g.height*(o.y>g.height/2 ? .3 : .7),level:L,born:1.1}); o.mate.mate = o },
  think(g, o) { if (o.mate.hp<=0) o.rush = 1 },
  act(g, o, L) {
    if (o.step++%2) { circle(g,o,9+2*L,{hit:.6}); return [.76,.9] }
    for (let i = 0; i<1+L; i++) drop(g,o,i ? ahead(soon(g,.3),i*2.2,100) : soon(g,.3),54,.95+i*.15,.9,{lob:true,done:w => g.pool({x:w.tx,y:w.ty,r:50,hit:.26,left:4,c:o.c})})
    return [1.2,1]
  },
  rage(g, o, L) { // its rays, and then the gaps between them
    const n = 5+L, a = angle(o,g.mark), star = by => { for (let i = 0; i<n; i++) g.warn({o,kind:'line',a:a+by+i/n*TAU,r:15,end:1,hit:1,pass:true}) }
    star(0)
    g.after(o,.8,() => star(Math.PI/n))
    return [1.8,1]
  }},
moon:{boss:true,de:'Sonne und Mond',en:'Sun and Moon',tag:['Mond','Moon'],c:'#b9c4ff',r:29,range:300,v:84,life:.55,worth:.5,
  think(g, o) { if (o.mate.hp<=0) o.rush = 1 },
  act(g, o, L) {
    if (o.step++%2) { for (const s of [-1,1]) spray(g,o,{n:1,a:angle(o,g.mark)+s*.45,wait:.62,speed:380,r:13,hit:.8,back:.85,left:3.4,curve:-s,pass:true,stays:true,look:'boomerang'}); return [.7,1.5] }
    const run = () => charge(g,o,{r:28,length:420,hit:1})
    run()
    if (L>1 || o.rush) g.after(o,1,run)
    return [L>1 || o.rush ? 1.8 : .85,.9]
  },
  rage(g, o, L) { // a tide, and it comes along right behind it
    slam(g,o,52,.6,.8,{done:() => g.ring({o,x:o.x,y:o.y,r:30,to:460,speed:215,hit:.8,gap:angle(o,g.mark)+(g.random()-.5)*2,wide:1.25})})
    g.after(o,1.1,() => charge(g,o,{r:28,length:420,hit:1}))
    return [1.95,1]
  }},

// The end: it has your Q, your Flash and three of your items.
shadow:{boss:true,de:'Dein Schatten',en:'Your Shadow',title:['Kennt jeden deiner Schritte','Knows Your Every Step'],c:'#ff6d86',r:27,range:330,shy:110,v:120,
  start(g, o) {
    o.items = shuffle(inside(g.bag).map(b => b.id),g.random).slice(0,3)
    o.kit = o.items.map(id => g.groupOf(id))
  },
  meet(g, o, n, kind) {
    if (kind!=='q' || g.time<(o.dodged || 0)) return n
    o.dodged = g.time+4.5
    this.flash(g,o,ahead(o,angle(g.hero,o)+1.57*o.side,150))
    o.side *= -1
    return 0
  },
  flash(g, o, p) {
    g.fx.push({kind:'streak',x:o.x,y:o.y,tx:p.x,ty:p.y,c:o.c,end:.25,left:.25})
    Object.assign(o,g.free(p.x,p.y,o.r))
    g.spark(o.x,o.y,o.c,60)
    g.say('flash')
  },
  think(g, o, dt) {
    o.t += dt
    if (o.kit.includes('angriff') && (o.beat -= dt)<=0) { o.beat = 1.15; g.fire({o,x:o.x,y:o.y,a:angle(o,g.mark),speed:fast(g)*1.2,r:6,hit:.4,c:o.c}) }
    if (o.kit.some(k => k==='tank' || k==='extra') && o.t>12) { o.t = 0; o.shield = o.max*.05; g.spark(o.x,o.y,'#8fb4ff',60,.5) }
    if (o.hp<o.max*.35) o.rush = 1
    for (const k of [.66,.33]) if (o.hp<o.max*k && (o.split ?? 1)>k) { // two pale copies help
      o.split = k
      for (const s of [-1,1]) g.call('echo',{...g.free(o.x+s*90,o.y,20),helper:true,born:.6})
    }
  },
  act(g, o) {
    const k = o.step++%7, wide = o.kit.includes('magie') ? 3 : 1
    if (k===0 || k===4) { // your Q, three times in a row
      for (let i = 0; i<3; i++) g.after(o,i*.42,() => { for (let j = 0; j<wide; j++) g.warn({o,kind:'line',a:angle(o,soon(g,.3))+(j-(wide-1)/2)*.3,r:15,end:.64,hit:.95}) })
      return [1.6,.5]
    }
    if (k===1) { this.flash(g,o,ahead(g.mark,g.random()*TAU,70)); slam(g,o,98,.62,1.15); return [.7,.45] }
    if (k===2) { const a = angle(o,g.mark); for (let i = 0; i<2; i++) g.after(o,i*.7,() => g.ring({o,x:o.x,y:o.y,to:560,speed:200,hit:.9,gap:a+(g.random()-.5)*2.2,wide:1})); return [1.3,.5] }
    if (k===3) { for (let i = 0; i<4; i++) g.after(o,i*.25,() => g.fire({o,x:o.x,y:o.y,a:g.random()*TAU,speed:165,turn:2,r:11,hit:.8,left:5,c:o.c,look:'orb'})); return [1.1,.5] }
    if (k===5) { circle(g,o,14); circle(g,o,14,{wait:1.1,a:angle(o,g.mark)+Math.PI/14}); return [1.1,.5] }
    for (let i = 0; i<6; i++) g.after(o,i*.22,() => drop(g,o,soon(g,.35),50,.72,.9,{look:'bolt'}))
    return [1.9,.5]
  },
  rage(g, o) { // now it also has an ultimate ability
    const turn = g.random()<.5 ? -1 : 1, a = angle(o,g.mark)-1.1*turn
    for (let i = 0; i<14; i++) g.after(o,i*.12,() => g.warn({o,kind:'line',a:a+i*.17*turn,r:13,end:.66,hit:.85}))
    return [2.3,.6]
  }},
echo:{de:'Abbild',en:'Echo',c:'#ff6d86',r:15,life:4,range:360,shy:150,v:100,
  act(g, o) { g.warn({o,kind:'line',a:angle(o,soon(g,.3)),r:14,end:.68,hit:.7}); return [.68,1.8] }},

// Nobody has invited this one, see map.js. It stands in two places at once, opposite to each other. What hits its
// reflection counts as well, but an attack that follows its target only goes to itself.
zero:{boss:true,de:'Phase Null',en:'Phase Zero',title:['Was vor der ersten Welle war','What Was Before the First Wave'],brings:'gegenbild',c:'#eceeff',r:34,fly:true,still:true,range:3000,v:0,life:1.45,worth:1.6,
  start(g, o) { o.a = .5; this.stand(g,o) },
  // Both of them float around the middle of the field
  stand(g, o) {
    const x = .34*g.width, y = .3*g.height, m = middle(g), d = x*y/Math.hypot(y*Math.cos(o.a),x*Math.sin(o.a))
    Object.assign(o,ahead(m,o.a,d),{far:d,parts:[ahead(m,o.a,-d)]})
  },
  think(g, o, dt, L) {
    const b = o.beam
    if (!b) { if (!(o.busy>0)) o.a += o.side*(o.phase ? 62 : 40)*(1-(o.slowLeft>0 ? o.slow : 0))/o.far*dt }
    else if ((b.t += dt)>b.show+b.last) o.beam = o.beams = null
    if (o.beam) { // a line runs through both of them and turns. It has a door in the middle.
      const t = b.t-b.show, omega = t>0 ? b.side*.52*Math.min(1,t/.7)*(L>1 ? Math.cos(t/b.last*Math.PI) : 1) : 0, m = middle(g)
      if (L>1 && !b.back && t>b.last/2) { b.back = true; g.say('drum') }
      o.a += omega*dt
      burnLines(g,o,[0,Math.PI].map(s => ({...edge(g,m,o.a+s),from:ahead(m,o.a+s,72),mid:m,omega})),t>0,.95,9)
    }
    this.stand(g,o)
  },
  act(g, o, L) {
    const k = o.step++%4, both = [{x:o.x,y:o.y},...o.parts], turn = g.random()*TAU
    if (k===0) { // cuts the field in two, not far from you. One side falls, then the other one.
      const p = {x:g.mark.x,y:g.mark.y}, open = a => { const q = ahead(p,a,150); return q.x>30 && q.y>30 && q.x<g.width-30 && q.y<g.height-30 && !g.inRock(q.x,q.y,16) }
      const a = Array.from({length:12},(_, i) => turn+i/12*TAU).find(open) ?? angle(p,middle(g)), cut = (q, a, end) => g.warn({o,kind:'half',...q,a,end,hit:1.2})
      cut(ahead(p,a,95),a+Math.PI,1.35)
      g.after(o,1.35,() => cut(ahead(p,a,95),a,1.05))
      if (L>1) g.after(o,2.4,() => { const q = g.mark, s = (q.x-g.width/2)*Math.sin(a)-(q.y-g.height/2)*Math.cos(a)>0 ? 1 : -1, b = a+s*TAU/4; cut(ahead(q,b,85),b+Math.PI,1.1) })
      return [L>1 ? 3.5 : 2.4,.4]
    }
    if (k===1) { // from both sides, and once more through the gaps
      for (const from of both) { const a = angle(from,g.mark); for (const i of [0,1]) spray(g,o,{from,n:4+L+i,step:.27,a,wait:.8+i*.55}) }
      return [1.35,.5]
    }
    if (k===2) { // everything comes back to where it came from
      for (const from of both) circle(g,o,8+3*L,{from,a:turn,own:true,back:1.15,left:3.4,speed:235,hit:.65,pass:true})
      return [2.2,.5]
    }
    o.beam = {t:0,show:1.15*g.quick,last:3.2+.9*L,side:turn>Math.PI ? 1 : -1}
    for (let i = 0; i<1+L; i++) g.plans.push({o,left:o.beam.show+.7+i*1.2,run:() => drop(g,o,soon(g,.3),46,.95,.8)})
    return [(o.beam.show+o.beam.last)/g.quick,.4]
  },
  rage(g, o, L) { // two waves run through each other. Each of them has its gap on your side.
    const both = [{x:o.x,y:o.y},...o.parts], wave = p => { g.ring({o,...p,r:40,to:760,speed:200,hit:.85,gap:angle(p,g.mark)+(g.random()-.5)*1.3,wide:1.2}); g.say('drum') }
    for (const p of both) drop(g,o,p,92,.95,1.1)
    for (let i = 0; i<2*L; i++) g.after(o,.95+i*.8,() => wave(both[i%2]))
    return [1.3+1.6*L,.8]
  }}
}
for (const id in kinds) kinds[id].id = id

// --- Who comes when ---------------------------------------------------------------------------------

// Every boss once before any of them comes a second time. The two from the old game start.
const bossOrder = random => [['nova','crown'],['brood','winter','drake','stone'],['clock','kraken','puppeteer','sun']].flatMap(list => shuffle(list,random))

// Two kinds whose colours are too close to tell them apart at a glance
const rgb = c => [1,3,5].map(i => parseInt(c.slice(i,i+2),16))
const alike = (a, b) => { const x = rgb(a.c), y = rgb(b.c); return Math.hypot(...x.map((n, i) => n-y[i]))<62 }

// The enemies of one wave. A new kind is always there and comes first, newer kinds are more frequent.
function roster(wave, units, random = Math.random, more = 1) {
  const open = Object.values(kinds).filter(k => k.from && k.from<=wave), fresh = open.find(k => k.from===wave)
  const chosen = fresh ? [fresh] : [], want = Math.min(open.length,2+Math.round(Math.min(5,wave/9)+random()))
  while (chosen.length<want) {
    const left = open.filter(k => !chosen.includes(k)), clear = left.filter(k => !chosen.some(o => alike(o,k)))
    const rest = clear.length ? clear : left, weight = k => k.from>wave-18 ? 2.2 : 1
    let x = random()*rest.reduce((n, k) => n+weight(k),0)
    chosen.push(rest.find(k => (x -= weight(k))<=0) ?? rest[0])
  }
  const groups = [], count = {}
  let sum = 0
  for (let i = 0; sum<units && i<200; i++) {
    const kind = i<chosen.length ? chosen[i] : chosen[Math.floor(random()*chosen.length)], own = kind.units ?? 1
    if (count[kind.id]>=(kind.max ?? 99) || i>=chosen.length && sum+own>units+1) continue
    const elite = !(kind.count) && (wave>5 || more>5) && random()<Math.min(.34,.02+(Math.max(0,wave-5))*.0075)*more ? Object.keys(marks)[Math.floor(random()*8)] : ''
    count[kind.id] = (count[kind.id] || 0)+1
    sum += own*(elite ? 1.7 : 1)
    groups.push({id:kind.id,elite,units:own})
  }
  return {groups:fresh ? [groups[0],...shuffle(groups.slice(1),random)] : shuffle(groups,random),fresh:fresh?.id ?? ''}
}

Object.assign($out,{levelOf,marks,kinds,bossOrder,alike,roster})
})
define('phase-shift/twists.js',($need, $out) => {
// Special waves: one rule is different for a single wave. Some ways use the same rules for longer.
//
// from: first wave · m: factors for the whole wave, see game.js under mod
// list(g, groups): changes who comes · on: works like the effect of an item, b keeps the counters
// dark, bounce, bare, stones: small switches that game.js and draw.js look at
let kinds; $need('phase-shift/foes.js',m => { kinds = m.kinds })
let TAU,ahead,angle,clamp,dist; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; clamp = m.clamp; dist = m.dist })

const every = (b, dt, wait) => {
  b.t = (b.t ?? wait*.7)-dt
  if (b.t>0) return false
  b.t += wait
  return true
}
const busy = g => !g.wait && g.foes.length>0
const anywhere = (g, r = 40) => g.point(r+g.random()*(g.width-2*r),r+g.random()*(g.height-2*r),r)
// Something from the sky that also hits enemies
const fall = (g, p, r, end, hit, c, look) => g.warn({x:p.x,y:p.y,tx:p.x,ty:p.y,r,end,hit,c,lob:look!=='bolt',look,done:() => { for (const o of g.near(p,r)) g.harm(o,g.unit*.35,'item') }})
const hail = {tick:(g, b, dt) => { if (busy(g) && every(b,dt,1.15)) fall(g,(b.k = !b.k) ? ahead(g.hero,g.random()*TAU,g.random()*90) : anywhere(g),50,1.15,.75,'#ffb36b') }}
const thunder = {tick:(g, b, dt) => { if (busy(g) && every(b,dt,2.1)) fall(g,g.point(g.hero.x,g.hero.y),62,.95,.9,'#fff06b','bolt') }}
const slide = {tick:(g, b, dt) => { if (g.hero.gone>0 || g.hero.dash || g.hero.pull) return; b.x = (b.x || 0)+(g.hero.vx-(b.x || 0))*Math.min(1,dt*2.2); b.y = (b.y || 0)+(g.hero.vy-(b.y || 0))*Math.min(1,dt*2.2); const p = g.free(g.hero.x+clamp(b.x,-260,260)*.42*dt,g.hero.y+clamp(b.y,-260,260)*.42*dt,g.hero.r); g.hero.x = p.x; g.hero.y = p.y }}
const gems = n => ({wave:g => { for (let i = 0; i<n; i++) { const p = g.free(anywhere(g).x,anywhere(g).y,16); g.gems.push({x:p.x,y:p.y,left:22}) } }})
const bounty = {wave:(g, b) => { b.got = false },born:(g, o, b) => {
  if (b.got || o.helper || o.boss || o.kind.count) return
  b.got = true
  Object.assign(o,{prey:true,max:o.max*2.2,hp:o.hp*2.2,r:o.r*1.2})
},kill:(g, o) => { if (o.prey) g.core(3,o.x,o.y-16) }}

const plain = g => g.pick(Object.values(kinds).filter(k => k.from && k.from<=Math.max(3,g.wave) && !k.count && !k.still && !['thief','healer','warden','fuse','poison','digger','crow'].includes(k.id)))
const row = (id, from, de, en, tde, ten, more) => ({id,from,de,en,text:{de:tde,en:ten},m:{},on:{},...more})

const twists = [
  row('one',7,'Einer für alle','One for All','Ein einziger, riesiger Gegner.','A single, gigantic enemy.',{list:(g, list) => [{id:plain(g).id,elite:'',units:1,life:Math.max(5,list.reduce((n, q) => n+q.units,0)*.62),big:2.1}]}),
  row('crowd',4,'Gewimmel','Teeming','Doppelt so viele Gegner mit halber Health.','Twice as many enemies with half the Health.',{m:{units:2,life:.5,hit:.75,pts:.6,crowd:1.35}}),
  row('rush',4,'Eilige Welle','Hurry','Alle Gegner sind viel schneller.','All enemies are much faster.',{m:{speed:1.5,pts:1.25}}),
  row('night',8,'Nacht','Night','Du siehst nur, was in deiner Nähe ist.','You only see what is close to you.',{dark:true,m:{pts:1.3}}),
  row('hail',6,'Hagel','Hail','Brocken fallen vom Himmel, auch auf Gegner.','Chunks fall from the sky, on enemies too.',{on:hail,m:{units:.85}}),
  row('ice',5,'Glatteis','Black Ice','Du rutschst.','You slide.',{on:slide,m:{pts:1.2}}),
  row('thunder',9,'Gewitter','Thunderstorm','Blitze schlagen dort ein, wo du stehst.','Lightning strikes where you stand.',{on:thunder,m:{units:.85}}),
  row('parade',11,'Eliteparade','Elite Parade','Nur Elite-Gegner, dafür weniger.','Only elite enemies, but fewer of them.',{m:{elite:99,units:.62}}),
  row('gang',13,'Diebesbande','Gang of Thieves','Fünf Diebe mit gut gefüllten Taschen.','Five thieves with full pockets.',{list:(g, list) => [...Array(5).fill({id:'thief',elite:'',units:.5,free:true}),...list.slice(0,Math.ceil(list.length*.6))],on:{born:(g, o) => { if (o.id==='thief') o.loot = 60+g.wave*6 }}}),
  row('gold',5,'Goldrausch','Gold Rush','Doppelte Punkte. Die Tempo-Leiste läuft doppelt so schnell.','Double points. The pace bar runs twice as fast.',{m:{pts:2},on:{stat:v => { v.tempo *= .5 }}}),
  row('stuck',12,'Kein Flash','No Flash','In dieser Welle geht dein Flash nicht.','Your Flash does not work in this wave.',{m:{pts:1.35},on:{tick:g => { g.hero.cd.d = Math.max(g.hero.cd.d,.5) }}}),
  row('small',6,'Winzig','Tiny','Du bist klein und schnell, hast aber weniger Health.','You are small and fast, but have less Health.',{on:{more:v => { v.size *= .6; v.hp *= .75; v.ms += 25 }}}),
  row('large',6,'Riesig','Huge','Du bist groß und stark.','You are big and strong.',{m:{units:1.25},on:{more:v => { v.size *= 1.5; v.hp *= 1.4; v.dmg *= 1.25 }}}),
  row('slow',7,'Zeitlupe','Slow Motion','Gegner sind träge, halten aber viel mehr aus.','Enemies are sluggish but far tougher.',{m:{speed:.6,quick:1.35,life:1.45}}),
  row('glass',10,'Glaswelle','Glass Wave','Du triffst doppelt so hart, die Gegner auch fast.','You hit twice as hard, and enemies almost do too.',{m:{hit:1.6},on:{more:v => { v.dmg *= 2 }}}),
  row('magic',9,'Zauberstunde','Witching Hour','Fähigkeiten sind viel schneller bereit, Angriffe schwächer.','Abilities are ready much sooner, attacks are weaker.',{on:{stat:v => { v.ha += 130 },strong:() => .5}}),
  row('close',10,'Tuchfühlung','Close Quarters','Kurze Attack Range, aber viel mehr Schaden.','Short Attack Range, but far more damage.',{on:{turn:v => { v.range = Math.max(90,v.range*.55); v.dmg *= 1.6 }}}),
  row('ring',14,'Engpass','Closing In','Der sichere Kreis wird kleiner.','The safe circle gets smaller.',{m:{units:.8,pts:1.2},on:{wave:g => { g.zone = {x:g.width/2,y:g.height/2,r:Math.hypot(g.width,g.height)/2,to:Math.min(g.width,g.height)*.4} },tick:(g, b, dt) => {
    const z = g.zone
    if (!z || !busy(g)) return
    z.r = Math.max(z.to,z.r-dt*14)
    if (dist(z,g.hero)>z.r && every(b,dt,.5)) g.hurt(.14,null,{dot:true,by:'storm',how:'twist'})
  }}}),
  row('mines',12,'Minenfeld','Minefield','Überall liegen Minen, auch für Gegner.','Mines everywhere, for enemies too.',{on:{wave:g => { for (let i = 0; i<13; i++) { const p = anywhere(g); if (dist(p,g.hero)>110) g.mine({...p,left:60,foes:true}) } }}}),
  row('fog',15,'Giftnebel','Poison Fog','Giftige Schwaden ziehen auf.','Poisonous clouds are rising.',{m:{units:.9,pts:1.2},on:{tick:(g, b, dt) => { if (busy(g) && every(b,dt,.85)) g.pool({...anywhere(g),r:48,hit:.2,left:6.5,c:'#b7e34d'}) }}}),
  row('again',16,'Wiederkehrer','Revenants','Jeder Gegner steht noch einmal auf.','Every enemy gets up once more.',{m:{units:.72},on:{kill:(g, o) => { if (!o.helper && !o.back && !o.small) g.plans.push({left:.7,waits:true,run:() => g.call(o.id,{x:o.x,y:o.y,level:o.level,helper:true,life:.45,extra:{back:true}})}) }}}),
  row('bombs',9,'Bombenstimmung','Going Off','Gegner explodieren und reißen andere mit.','Enemies explode and take others with them.',{on:{kill:(g, o) => fall(g,o,72,.8,.9,'#ff8a4c','burst')}}),
  row('bounty',8,'Kopfgeld','Bounty','Ein Gegner trägt Kerne bei sich.','One enemy carries cores.',{on:bounty}),
  row('spring',6,'Heilquelle','Healing Spring','Im hellen Kreis heilst du.','You heal in the bright circle.',{m:{units:1.2},on:{tick:(g, b, dt) => {
    if (!b.at || (b.left -= dt)<0) { b.at = g.free(anywhere(g,80).x,anywhere(g,80).y,20); b.left = 7 }
    b.at.r = 66
    if (dist(b.at,g.hero)<b.at.r && !g.wait) g.heal(.045*g.hero.max*dt,true)
  }}}),
  row('gems',4,'Kernregen','Core Rain','Sammle die Kerne ein, bevor sie verschwinden.','Collect the cores before they vanish.',{on:gems(5)}),
  row('wind',7,'Sturmwind','Gale','Der Wind schiebt dich vor sich her.','The wind pushes you along.',{m:{pts:1.2},on:{wave:(g, b) => { b.a = g.random()*TAU },tick:(g, b, dt) => {
    if (!busy(g) || g.hero.gone>0) return
    b.a += dt*.09
    const p = g.free(g.hero.x+Math.cos(b.a)*46*dt,g.hero.y+Math.sin(b.a)*46*dt,g.hero.r)
    g.hero.x = p.x; g.hero.y = p.y
  }}}),
  row('ripe',11,'Reifezeit','Ripening','Gegner werden mit der Zeit stärker. Beeil dich.','Enemies grow stronger over time. Be quick.',{m:{life:.85},on:{tick:(g, b, dt) => { if (busy(g) && every(b,dt,1)) for (const o of g.foes) if (!o.boss && o.age<30) { const k = o.hp/o.max; o.max *= 1.045; o.hp = o.max*k; o.r = Math.min(o.r*1.008,40) } },mul:(g, o) => 1/(1+Math.min(1,o.age*.012))}}),
  row('friend',26,'Alter Bekannter','Old Acquaintance','Ein früherer Boss kommt noch einmal, etwas müder.','An earlier boss comes back, a little more tired.',{list:g => [{id:g.pick(g.beaten.filter(id => id!=='sun')) ?? 'nova',elite:'',units:9,life:.42,free:true}],m:{pts:.6}}),
  row('bare',5,'Kahlschlag','Bare Ground','Kein Felsen weit und breit.','Not a rock in sight.',{bare:true,m:{pts:1.2}}),
  row('stones',5,'Steingarten','Rock Garden','Felsen über Felsen.','Rocks upon rocks.',{stones:true}),
  row('bounce',10,'Querschläger','Ricochet','Geschosse prallen vom Rand ab.','Shots bounce off the edge.',{bounce:true,m:{pts:1.25}}),
  row('drums',18,'Trommelwirbel','Drumroll','Ringe mit einer Lücke laufen über das Feld.','Rings with a gap run across the field.',{m:{units:.8},on:{tick:(g, b, dt) => { if (busy(g) && every(b,dt,3.6)) { const p = anywhere(g,60); g.ring({x:p.x,y:p.y,to:760,speed:150,hit:.7,c:'#ff9d76',gap:angle(p,g.hero)+(g.random()-.5)*1.6,wide:1.25}); g.say('drum') } }}}),
  row('fence',20,'Laserzaun','Laser Fence','Strahlen schneiden quer über das Feld.','Beams cut across the field.',{m:{units:.85},on:{tick:(g, b, dt) => {
    if (!busy(g) || !every(b,dt,2.3)) return
    const up = b.up = !b.up, w = up ? {x:g.hero.x,y:0,a:Math.PI/2} : {x:0,y:g.hero.y,a:0}
    g.warn({kind:'line',...w,r:20,end:1.15,hit:.85,c:'#cf86ff',pass:true})
  }}}),
  row('thirst',17,'Blutdurst','Bloodthirst','Du verlierst ständig Health. Jeder Kill bringt sie zurück.','You keep losing Health. Every kill brings it back.',{m:{pts:1.35},on:{tick:(g, b, dt) => { if (busy(g)) g.hero.hp = Math.max(1,g.hero.hp-.018*g.hero.max*dt) },kill:(g, o) => { if (o.units>=.1) g.heal(.055*g.hero.max*Math.min(1,o.units)) }}}),
  row('shields',19,'Schildwall','Shield Wall','Jeder Gegner bringt einen Schild mit.','Every enemy brings a shield.',{m:{pts:1.3},on:{born:(g, o) => { o.shield = Math.max(o.shield,o.max*.45) }}})
]
const twistOf = Object.fromEntries(twists.map(t => [t.id,t]))

// The room of the map can already say which wave is special. In other rooms it is rare, never two in a row.
function pickTwist(g, chance) {
  if (g.wave<4 || g.wave%5===0 || g.lastTwist && chance<1 || g.random()>chance) return null
  return newTwist(g,g.wave)
}
function newTwist(g, wave) {
  const t = g.pick(twists.filter(t => t.from<=wave && !g.told.includes(t.id)))
  if (!t) return null
  g.told = [...g.told,t.id].slice(-12) // the last twelve do not come again
  return t
}

Object.assign($out,{hail,thunder,slide,gems,bounty,twists,twistOf,pickTwist,newTwist})
})
define('phase-shift/items.js',($need, $out) => {
// The first items: what they cost, what they add and what they do. The pictures are items/<id>.webp.
// How a row is written and when game.js calls what is in it stands in craft.js.
let inside; $need('phase-shift/combos.js',m => { inside = m.inside })
let about,again,byId,every,grow,none,pow,row,val; $need('phase-shift/craft.js',m => { about = m.about; again = m.again; byId = m.byId; every = m.every; grow = m.grow; none = m.none; pow = m.pow; row = m.row; val = m.val })
let large; $need('phase-shift/large.js',m => { large = m.large })
let TAU,ahead,angle,clamp,dist,near,wrap; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; clamp = m.clamp; dist = m.dist; near = m.near; wrap = m.wrap })
let small; $need('phase-shift/small.js',m => { small = m.small })
let gems; $need('phase-shift/twists.js',m => { gems = m.gems })

$need('phase-shift/craft.js',m => { $out.byId = m.byId; $out.gifts = m.gifts; $out.pow = m.pow; $out.val = m.val; $out.waits = m.waits })

const items = [
...row('teil',[
  ['kurzklinge','Kurzklinge','Short Blade',400,{ad:12}],
  ['funkenstein','Funkenstein','Spark Stone',400,{ap:20}],
  ['flinkdolch','Flinkdolch','Quick Dagger',400,{as:12}],
  ['zielauge','Zielauge','Aiming Eye',400,{cr:10}],
  ['blutzahn','Blutzahn','Blood Fang',400,{ls:4}],
  ['rotglas','Rotglas','Red Glass',400,{hp:150}],
  ['blechweste','Blechweste','Tin Vest',400,{ar:20}],
  ['moosperle','Moosperle','Moss Bead',400,{rg:3}],
  ['taktkugel','Taktkugel','Tempo Orb',400,{ha:10}],
  ['wanderschuhe','Wanderschuhe','Hiking Shoes',400,{ms:8}]
]),

...row('angriff',[
  ['sonnenklinge','Sonnenklinge','Sunblade',3400,{ad:45,cr:20},'ad cr',
    'Dein Crit Damage ist {250+10} % statt 200 %.','Your Crit Damage is {}% instead of 200%.',
    {stat:(v, b) => { v.cd += val(b)-200 }}],
  ['dreifachsehne','Dreifachsehne','Triple String',2700,{as:25,cr:15},'as cr',
    'Jeder Angriff schießt zwei zusätzliche Bolzen auf Gegner daneben (je {40+4} % Schaden).','Every attack fires two more bolts at enemies nearby ({}% damage each).',
    {shot:(g, o, b) => { for (const x of g.near(g.hero,g.v.range+70,o).slice(0,2)) g.bolt(x,{part:val(b)/100,first:false,r:3}) }}],
  ['donnerfeder','Donnerfeder','Thunder Feather',2800,{ad:20,as:20,ms:4},'ad as',
    'Laufen und Angreifen lädt sie auf. Voll geladen springt dein nächster Angriff als Blitz auf bis zu {5+1} Gegner.','Walking and attacking charges it. Fully charged, your next attack jumps to up to {} enemies as lightning.',
    {walk:(g, b, way) => { b.n = Math.min(100,(b.n || 0)+way/7) },
      hit:(g, o, b, n, at) => { b.n = (b.n || 0)+11; if (b.n<100) return; b.n = 0; g.chain(at,40+.7*g.v.ad+.5*g.v.ap,val(b),210,'item',.95) }}],
  ['weitblick','Weitblick','Farsight',2700,{as:20,cr:15},'as cr',
    'Du hast {30+3} % mehr Attack Range.','You have {}% more Attack Range.',
    {stat:(v, b) => { v.range *= 1+val(b)/100 }}],
  ['koenigsdorn','Königsdorn','King’s Thorn',3200,{ad:20,as:20,ls:6},'as ls',
    'Angriffe machen zusätzlich {5+0.4} % von der aktuellen Health des Gegners, bei Bossen {1+0.1} %.','Attacks also deal {}% of the enemy’s current Health, {}% against bosses.',
    {hit:(g, o, b) => { g.harm(o,o.hp*val(b,o.boss ? 1 : 0)/100,'item') }}],
  ['drittschlag','Drittschlag','Third Strike',3000,{ad:30,as:20},'ad as',
    'Jeder dritte Angriff trifft {2+0.15}-mal so hart, gegen fast besiegte Gegner {3+0.25}-mal.','Every third attack hits {} times as hard, {} times against almost defeated enemies.',
    {strong:(g, o, b) => { b.n = ((b.n || 0)+1)%3; return b.n ? 1 : val(b,o.hp<o.max*.35 ? 1 : 0) }}],
  ['glutklinge','Glutklinge','Ember Blade',3000,{ad:15,ap:25,as:15},'ap as',
    'Jeder Angriff macht den nächsten {6+0.5} % schneller, bis zu 8-mal. Drei Sekunden Pause löschen das.','Every attack makes the next one {}% faster, up to 8 times. A pause of three seconds ends it.',
    {stat:(v, b) => { v.as += val(b)*(b.n || 0) },hit:(g, o, b) => { b.t = 3; grow(g,b,1,8) },
      tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) grow(g,b,-99) }}],
  ['blutmond','Blutmond','Blood Moon',3400,{ad:40,ls:9},'ad ls',
    'Zu viel Heilung wird zum Schild, bis zu {25+2} % deiner Health.','Healing beyond full Health becomes a shield, up to {}% of your Health.',
    {stat:(v, b) => { v.over = val(b)/100 }}],
  ['kreissaege','Kreissäge','Buzz Saw',3000,{ad:35,ls:5},'ad ls',
    'Angriffe treffen auch alles direkt um das Ziel ({50+4} % Schaden).','Attacks also hit everything right around the target ({}% damage).',
    {hit:(g, o, b, n, at) => { for (const x of g.near(at,78,o)) g.harm(x,n*val(b)/100,'item') }}],
  ['schlussstrich','Schlussstrich','Final Line',3000,{ad:35,cr:15},'ad cr',
    'Gegner unter {8+0.6} % Health sterben sofort und geben {20+4} % mehr Punkte.','Enemies below {}% Health fall at once and give {}% more points.',
    {after:(g, o, b) => { if (o.hp<o.max*val(b)/(o.boss ? 200 : 100)) { o.hp = 0; o.worth = 1+val(b,1)/100 } }}],
  ['riesenfaeller','Riesenfäller','Giant Feller',3000,{ad:30,cr:15},'ad cr',
    'Bis zu {25+2} % mehr Schaden gegen Gegner mit viel Health, also Elite und Bosse.','Up to {}% more damage to enemies with a lot of Health, such as elites and bosses.',
    {mul:(g, o, b) => 1+val(b)/100*Math.min(1,o.max/(6*g.unit))}],
  ['rostbrecher','Rostbrecher','Rust Breaker',2900,{ad:25,hp:250},'ad hp',
    'Jeder Treffer nimmt dem Gegner {6+0.5} % Armor, bis zu 5-mal.','Every hit takes {}% Armor from the enemy, up to 5 times.',
    {after:(g, o, b) => { o.rust = Math.min(val(b)/20,(o.rust || 0)+val(b)/100) }}],
  ['eisfaust','Eisfaust','Ice Fist',2800,{ad:20,hp:300},'ad hp',
    'Angriffe verlangsamen Gegner um {30+3} %.','Attacks slow enemies by {}%.',
    {hit:(g, o, b) => g.chill(o,val(b)/100,1.2)}],
  ['fernrohr','Fernrohr','Spyglass',2800,{ad:35,cr:10},'ad cr',
    'Je weiter weg das Ziel, desto mehr Schaden: bis zu {25+2} %.','The further away the target, the more damage: up to {}%.',
    {mul:(g, o, b, kind) => kind==='item' ? 1 : 1+val(b)/100*clamp(dist(g.hero,o)/330,0,1)}],
  ['siegeslauf','Siegeslauf','Victory Lap',2700,{as:30,cr:10,ms:6},'as ms',
    'Jeder Kill macht dich {3+0.2} Sekunden lang {25+2} % schneller, beim Laufen und beim Angreifen.','Every kill makes you {1}% faster for {0} seconds, walking and attacking.',
    {stat:(v, b) => { if (b.n) { v.as += val(b,1); v.ms += val(b,1) } },kill:(g, o, b) => { b.t = val(b); grow(g,b,1,1) },
      tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) grow(g,b,-1) }}],
  ['ehrgeiz','Ehrgeiz','Ambition',2900,{ad:35,ha:10},'ad ha',
    'Jeder besiegte Boss gibt dir dauerhaft +{15+1.5} Attack Damage.','Every defeated boss gives you +{} Attack Damage for good.',
    {stat:(v, b) => { v.ad += val(b)*(b.n || 0) },kill:(g, o, b) => { if (o.boss) grow(g,b) }}],
  ['pendelaxt','Pendelaxt','Pendulum Axe',3000,{ad:35,hp:150},'ad hp',
    'Jeder vierte Angriff schwingt im Kreis und trifft alles um dich herum ({90+7} % Schaden).','Every fourth attack swings in a circle and hits everything around you ({}% damage).',
    {hit:(g, o, b, n) => { b.n = ((b.n || 0)+1)%4; if (!b.n) g.blast(g.hero.x,g.hero.y,155+g.hero.r,n*val(b)/100,'item','#ffd0d8') }}],
  ['bohrbolzen','Bohrbolzen','Drill Bolt',2900,{ad:28,cr:15},'ad cr',
    'Deine Angriffe bohren sich durch und treffen alles dahinter ({60+5} % Schaden).','Your attacks drill through and hit everything behind ({}% damage).',
    {hit:(g, o, b, n, at) => { const q = ahead(at,angle(g.hero,at),230); g.fx.push({kind:'streak',x:at.x,y:at.y,tx:q.x,ty:q.y,c:'#ffdc94',end:.16,left:.16}); for (const x of g.along(at,q,8,o)) g.harm(x,n*val(b)/100,'item') }}],
  ['zwillingsdolche','Zwillingsdolche','Twin Daggers',2900,{as:30,ls:4},'as ls',
    'Jeder Angriff trifft sofort ein zweites Mal für {30+3} % Schaden.','Every attack hits again at once for {}% damage.',
    {hit:(g, o, b, n) => { g.harm(o,n*val(b)/100,'item') }}],
  ['stachelkette','Stachelkette','Spiked Chain',2800,{ad:28,as:12},'ad as',
    'Angriffe lassen Gegner 3 Sekunden lang bluten: je {2+0.2} % ihrer Health.','Attacks make enemies bleed for 3 seconds: {}% of their Health each.',
    {hit:(g, o, b) => g.burn(o,val(b)/100,3)}],
  ['adlerauge','Adlerauge','Eagle Eye',2900,{ad:18,cr:25},'ad cr',
    'Jeder kritische Treffer bringt dein Q {0.4+0.04} Sekunden früher zurück.','Every critical hit brings your Q back {} seconds sooner.',
    {hit:(g, o, b, n, at, crit) => { if (crit) g.hero.cd.q -= val(b) }}],
  ['kopfgeldbrief','Kopfgeldbrief','Bounty Letter',2800,{ad:32,ms:4},'ad ms',
    'Gegner mit voller Health trifft dein Angriff {2+0.15}-mal so hart.','Your attack hits enemies with full Health {} times as hard.',
    {strong:(g, o, b) => o.hp>=o.max*.999 ? val(b) : 1}],
  ['schnellfeuergurt','Schnellfeuergurt','Rapid Fire Belt',2900,{as:40,ms:4},'as as',
    'Nach einem Flash greifst du 4 Sekunden lang {60+6} % schneller an.','After a Flash you attack {}% faster for 4 seconds.',
    {stat:(v, b) => { if (b.n) v.as += val(b) },flash:(g, b) => { b.t = 4; grow(g,b,1,1) },tick:(g, b, dt) => { if (b.n && (b.t -= dt)<=0) grow(g,b,-1) }}],
  ['wuchtring','Wuchtring','Heavy Ring',3300,{ad:50},'ad ad',
    'Deine Angriffe sind etwas langsamer, treffen aber {35+3} % härter.','Your attacks are a little slower but hit {}% harder.',
    {stat:v => { v.as -= 15 },strong:(g, o, b) => 1+val(b)/100}],
  ['blutvertrag','Blutvertrag','Blood Pact',3200,{ad:40,ls:5},'ad ls',
    'Unter halber Health machst du {25+2} % mehr Schaden.','Below half of your Health you deal {}% more damage.',
    {mul:(g, o, b) => g.hero.hp<g.hero.max*.5 ? 1+val(b)/100 : 1}],
  ['splitterpfeil','Splitterpfeil','Shard Arrow',3000,{ad:22,cr:20},'ad cr',
    'Kritische Treffer zerspringen in drei Splitter (je {20+2} % Schaden).','Critical hits burst into three shards ({}% damage each).',
    {hit:(g, o, b, n, at, crit) => { if (crit) for (const x of g.near(at,220,o).slice(0,3)) g.bolt(x,{x:at.x,y:at.y,r:3,c:'#ffdc94',land:q => g.harm(q,n*val(b)/100,'item')}) }}],
  ['magnetklinge','Magnetklinge','Magnet Blade',2800,{ad:30,as:12},'ad as',
    'Jeder dritte Angriff zieht alle Gegner im Umkreis von {160+16} zum Ziel.','Every third attack pulls all enemies within {} to the target.',
    {hit:(g, o, b, n, at) => { b.n = ((b.n || 0)+1)%3; if (b.n) return; g.spark(at.x,at.y,'#ff9d9d',val(b),.3); for (const x of g.near(at,val(b),o)) if (!x.boss && !x.still && !x.dash) x.dash = {...ahead(at,angle(at,x),x.r+22),speed:420,left:.4} }}],
  ['messerfaecher','Messerfächer','Knife Fan',2700,{ad:28,ms:6},'ad ms',
    'Bei jedem Flash fliegen {10+1} Messer in alle Richtungen.','With every Flash {} knives fly in all directions.',
    {flash:(g, b) => { for (let i = 0, k = val(b); i<k; i++) g.shoot(i/k*TAU,{n:35+.8*g.v.ad,key:'item',r:6,speed:760,left:.4,c:'#e6ecff'}) }}],
  ['jagdhorn','Jagdhorn','Hunting Horn',3000,{ad:28,hp:200},'ad hp',
    'Du machst {25+2} % mehr Schaden gegen Bosse und Elite-Gegner.','You deal {}% more damage to bosses and elite enemies.',
    {mul:(g, o, b) => o.boss || o.elite ? 1+val(b)/100 : 1}]
]),

...row('magie',[
  ['hexenspitze','Hexenspitze','Hex Point',3500,{ap:70},'ap ap',
    'Deine gesamte Ability Power steigt um {30+2.5} %.','All your Ability Power rises by {}%.',
    {turn:(v, b) => { v.ap *= 1+val(b)/100 }}],
  ['echofunken','Echofunken','Echo Sparks',2800,{ap:50,ha:10},'ap ha',
    'Trifft Q, fliegen vier Funken auf Gegner in der Nähe.','When Q hits, four sparks fly at enemies nearby.',
    {skill:(g, o, b, n, key) => {
      if (key!=='q' || b.n===g.casts) return
      b.n = g.casts
      const list = g.near(o,300)
      for (let i = 0; list.length && i<4; i++) g.bolt(list[i%list.length],{x:o.x,y:o.y,speed:520,c:'#cf9bff',land:x => g.harm(x,(15+.35*g.v.ap)*pow(b),'item')})
    }}],
  ['fiebermaske','Fiebermaske','Fever Mask',3000,{ap:40,hp:200},'ap hp',
    'Fähigkeiten setzen Gegner in Brand: 3 Sekunden lang je {3+0.25} % ihrer Health.','Abilities set enemies on fire: {}% of their Health per second for 3 seconds.',
    {skill:(g, o, b) => g.burn(o,val(b)/100,3)}],
  ['reifzepter','Reifzepter','Rime Sceptre',2600,{ap:40,hp:250},'ap hp',
    'Fähigkeiten verlangsamen Gegner 1,5 Sekunden lang um {35+3} %.','Abilities slow enemies by {}% for 1.5 seconds.',
    {skill:(g, o, b) => g.chill(o,val(b)/100,1.5)}],
  ['nachklang','Nachklang','Aftertone',2900,{ap:45,ha:10,ms:5},'ap ms',
    'Nach jeder Fähigkeit trifft dein nächster Angriff zusätzlich mit {100+8} % deiner Ability Power.','After every ability your next attack also hits with {}% of your Ability Power.',
    {cast:(g, b) => { b.n = 1 },hit:(g, o, b) => { if (b.n) { b.n = 0; g.harm(o,(20+g.v.ap)*val(b)/100,'item') } }}],
  ['taktgeber','Taktgeber','Metronome',2700,{as:25,ha:15},'as ha',
    'Jeder Angriff macht deine Fähigkeiten {0.15+0.01} Sekunden früher bereit.','Every attack readies your abilities {} seconds sooner.',
    {hit:(g, o, b) => { for (const k of ['q',...g.tools(true)]) g.hero.cd[k] -= val(b) }}],
  ['faecherlinse','Fächerlinse','Fan Lens',3000,{ap:40,ha:10},'ap ha',
    'Dein Q kommt dreifach. Die beiden äußeren machen {50+4} % Schaden.','Your Q comes three times. The two outer ones deal {}% damage.',
    {stat:(v, b) => { v.fan = val(b)/100 }}],
  ['wurfholz','Wurfholz','Throwing Wood',2600,{ap:25,ad:18},'ad ap',
    'Dein Q trifft ein zweites Mal, zum Beispiel auf dem Rückweg ({80+6} % Schaden).','Your Q hits a second time, for example on its way back ({}% damage).',
    {stat:(v, b) => { v.back = val(b)/100 }}],
  ['jahresring','Jahresring','Growth Ring',2600,{ap:30,hp:200},'ap hp',
    'Wächst mit: jede Welle +{15+1.5} Health und +{4+0.4} Ability Power, bis zu 20-mal.','Grows with you: +{} Health and +{} Ability Power per wave, up to 20 times.',
    {stat:(v, b) => { v.hp += val(b)*(b.n || 0); v.ap += val(b,1)*(b.n || 0) },clear:(g, b) => grow(g,b,1,20)}],
  ['sturmzeichen','Sturmzeichen','Storm Sign',2800,{ap:50,ms:5},'ap ms',
    'Verliert ein Gegner in 2 Sekunden ein Drittel seiner Health, schlägt ein Blitz bei ihm ein.','If an enemy loses a third of its Health within 2 seconds, lightning strikes it.',
    {after:(g, o, b, kind, n) => {
      if (!(o.sumT>g.time)) { o.sumT = g.time+2; o.sum = 0 }
      o.sum += n
      if (o.sum>o.max*(o.boss ? .12 : .33) && again(o,'struck',g.time,4)) { g.fx.push({kind:'strike',shape:'bolt',x:o.x,y:o.y,tx:o.x,ty:o.y,r:70,c:'#bfe9ff',end:.3,left:.3}); g.say('zap'); g.blast(o.x,o.y,70,(30+.7*g.v.ap)*pow(b),'item','#bfe9ff') }
    }}],
  ['restglut','Restglut','Last Embers',3200,{ap:60},'ap ap',
    '{20+2} % mehr Schaden gegen Gegner unter 40 % Health.','{}% more damage to enemies below 40% Health.',
    {mul:(g, o, b) => o.hp<o.max*.4 ? 1+val(b)/100 : 1}],
  ['nachtlaterne','Nachtlaterne','Night Lantern',2800,{ap:45,ha:15},'ap ha',
    'Fähigkeiten setzen Gegner in Brand. Jeder brennende Gegner gibt dir {5+0.4} % Ability Power.','Abilities set enemies on fire. Every burning enemy gives you {}% Ability Power.',
    {more:(v, b) => { v.ap *= 1+val(b)/100*Math.min(8,b.n || 0) },skill:(g, o) => g.burn(o,.015,3),
      tick:(g, b) => { const n = g.foes.filter(o => o.burnLeft>0).length; if (n!==(b.n || 0)) { b.n = n; g.dirty = true } }}],
  ['leerennadel','Leerennadel','Void Needle',2900,{ap:55},'ap ap',
    '{40+3} % Lethality: So viel Armor ignorieren deine Treffer.','{}% Lethality: your hits ignore that much Armor.',
    {stat:(v, b) => { v.pen = val(b)/100 }}],
  ['zauberfaust','Zauberfaust','Spell Fist',2900,{ap:45,as:20},'ap as',
    'Angriffe machen zusätzlichen Schaden: 15 + {25+2.5} % deiner Ability Power.','Attacks deal more damage: 15 + {}% of your Ability Power.',
    {hit:(g, o, b) => { g.harm(o,15+val(b)/100*g.v.ap,'item') }}],
  ['saugkerze','Saugkerze','Siphon Candle',2900,{ap:45,hp:200},'ap ls',
    'Fähigkeiten heilen dich um {8+0.7} % ihres Schadens.','Abilities heal you for {}% of their damage.',
    {skill:(g, o, b, n) => g.drain(n,val(b),b.id)}],
  ['spiegelprisma','Spiegelprisma','Mirror Prism',3000,{ap:45,ha:10},'ap ha',
    'Jedes dritte Q kommt gleich noch einmal, umsonst und mit {100+8} % Kraft.','Every third Q comes again at once, for free and with {}% power.',
    {cast:(g, b, key) => { if (key!=='q') return; b.n = ((b.n || 0)+1)%3; if (!b.n) g.echoQ(val(b)/100,.25) }}],
  ['sonnenuhr','Sonnenuhr','Sundial',2900,{ap:40,ha:15},'ap ha',
    'Mit jeder Sekunde einer Welle triffst du 1 % härter, bis zu {30+3} %.','With every second of a wave you hit 1% harder, up to {}%.',
    {mul:(g, o, b) => 1+Math.min(val(b)/100,g.clock*.01)}],
  ['giftflasche','Giftflasche','Poison Flask',2900,{ap:42,hp:150},'ap hp',
    'Trifft eine Fähigkeit, bleibt dort 3 Sekunden lang giftiger Nebel für Gegner.','When an ability hits, poisonous mist for enemies stays there for 3 seconds.',
    {skill:(g, o, b) => {
      if (b.at>g.time) return
      b.at = g.time+.6
      let wait = 0
      g.pets.push({kind:'mist',c:'#b7e34d',x:o.x,y:o.y,r:64,left:3,tick:(g, p, dt) => { if ((wait -= dt)>0) return; wait = .5; for (const x of g.near(p,p.r)) g.harm(x,(10+.16*g.v.ap)*pow(b),'item') }})
    }}],
  ['mondscherbe','Mondscherbe','Moon Shard',2900,{ap:50,ms:4},'ap ms',
    'Nach einem Flash trifft deine nächste Fähigkeit {60+5} % härter.','After a Flash your next ability hits {}% harder.',
    {flash:(g, b) => { b.n = 1; b.c = -1 },cast:(g, b) => { if (b.n && b.c<0) b.c = g.casts; else b.n = 0 },mul:(g, o, b, kind) => b.n && b.c>=0 && kind!=='aa' && kind!=='item' ? 1+val(b)/100 : 1}],
  ['hagelkorn','Hagelkorn','Hailstone',2700,{ap:40,ar:15},'ap ar',
    'Verlangsamte Gegner nehmen {18+1.5} % mehr Schaden.','Slowed enemies take {}% more damage.',
    {mul:(g, o, b) => o.slowLeft>0 ? 1+val(b)/100 : 1}],
  ['tintenfass','Tintenfass','Inkwell',2600,{ap:30,ha:15},'ap ha',
    'Jede achte Fähigkeit gibt dir dauerhaft +{2+0.2} Ability Power, bis zu +{80+8}.','Every eighth ability gives you +{} Ability Power for good, up to +{}.',
    {stat:(v, b) => { v.ap += val(b)*(b.n || 0) },cast:(g, b) => { b.k = ((b.k || 0)+1)%8; if (!b.k) grow(g,b,1,40) }}],
  ['seelenglas','Seelenglas','Soul Jar',2800,{ap:40,rg:3},'ap rg',
    'Nach acht Kills fliegen sechs Seelen aus dem Glas auf Gegner.','After eight kills six souls fly out of the jar at enemies.',
    {kill:(g, o, b) => {
      b.n = (b.n || 0)+1
      const list = b.n>=8 ? g.near(g.hero,700,o) : []
      if (!list.length) return
      b.n = 0
      for (let i = 0; i<6; i++) g.bolt(list[i%list.length],{speed:480,r:6,c:'#bfe9ff',land:x => g.harm(x,(30+.45*g.v.ap)*pow(b),'item')})
    }}],
  ['stossstab','Stoßstab','Thrust Staff',2700,{ap:45,ar:10},'ap ar',
    'Fähigkeiten stoßen Gegner {70+9} weit von dir weg.','Abilities push enemies {} away from you.',
    {skill:(g, o, b) => { if (!o.boss && !o.still && o.hp>0 && !o.dash) o.dash = {...ahead(o,angle(g.hero,o),val(b)),speed:480,left:val(b)/350} }}],
  ['doppelkerze','Doppelkerze','Twin Candle',2800,{ap:42,ha:10},'ap ha',
    'Stirbt ein brennender Gegner, springt das Feuer auf alle in der Nähe: 3 Sekunden lang je {3.5+0.3} % ihrer Health.','When a burning enemy falls, the fire jumps to everyone nearby: {}% of their Health per second for 3 seconds.',
    {skill:(g, o) => g.burn(o,.015,3),kill:(g, o, b) => { if (o.burnLeft>0) for (const x of g.near(o,150,o)) g.burn(x,val(b)/100,3) }}],
  ['blitzableiter','Blitzableiter','Lightning Rod',2800,{ap:35,hp:220},'ap hp',
    'Wirst du getroffen, springt ein Blitz auf bis zu {5+1} Gegner.','When you are hit, lightning jumps to up to {} enemies.',
    {wounded:(g, b) => { g.chain(g.hero,60+1.1*g.v.ap,val(b),290,'item',.95) }}],
  ['runenstein','Runenstein','Rune Stone',2800,{ap:45,ha:10},'ap ha',
    'Deine Fähigkeiten hinterlassen Runen, die nach einer Sekunde explodieren.','Your abilities leave runes behind that explode after one second.',
    {skill:(g, o, b) => { if (b.at>g.time) return; b.at = g.time+.45; g.pets.push({kind:'mist',c:'#cf9bff',x:o.x,y:o.y,r:46,left:1,end:(g, p) => g.blast(p.x,p.y,84,(40+.6*g.v.ap)*pow(b),'item','#cf9bff')}) }}],
  ['klangkristall','Klangkristall','Sound Crystal',2700,{ap:35,hp:150},'ap hp',
    'Jede Fähigkeit gibt dir einen kleinen Schild. Er wächst mit deiner Ability Power.','Every ability gives you a small shield. It grows with your Ability Power.',
    {cast:(g, b) => g.guard((25+.35*g.v.ap)*pow(b),4)}],
  ['nachtfalter','Nachtfalter','Night Moth',2800,{ap:45,ms:5},'ap ms',
    'Alle zwei Sekunden fliegen drei Falter auf Gegner in der Nähe.','Every two seconds three moths fly at enemies nearby.',
    {tick:(g, b, dt) => { if (!every(b,dt,2)) return; const list = g.near(g.hero,360); for (let i = 0; i<3 && list.length; i++) g.bolt(list[i%list.length],{y:g.hero.y-20,speed:360,r:5,c:'#e79aff',land:x => g.harm(x,(16+.32*g.v.ap)*pow(b),'item')}) }}]
]),

...row('tank',[
  ['riesenherz','Riesenherz','Giant Heart',3000,{hp:400},'hp hp',
    'Bleibst du 3 Sekunden nah an einem Gegner, trifft dein nächster Angriff extra hart und gibt dir dauerhaft +{12+1} Health. Du wirst dabei immer größer.','Stay close to an enemy for 3 seconds and your next attack hits extra hard and gives you +{} Health for good. You grow bigger every time.',
    {stat:(v, b) => { v.hp += val(b)*(b.n || 0); v.size *= 1+Math.min(.4,.006*(b.n || 0)) },
      tick:(g, b, dt) => { b.t = g.near(g.hero,190).length ? Math.min(3,(b.t || 0)+dt) : Math.max(0,(b.t || 0)-dt) },
      hit:(g, o, b) => { if (b.t<3) return; b.t = 0; g.harm(o,(80+.15*g.hero.max)*pow(b),'item'); g.spark(o.x,o.y,'#ff8f9c',54,.35); g.say('thump'); grow(g,b) }}],
  ['ofenpanzer','Ofenpanzer','Furnace Plate',2800,{hp:250,ar:30},'hp ar',
    'Alles in deiner Nähe brennt: jede Sekunde {30+2.5} Schaden + {5+0.4} % deiner Health.','Everything near you burns: {} damage + {}% of your Health every second.',
    {aura:g => ({r:96+g.hero.r,c:'#ff9a5c'}),tick:(g, b, dt) => { if (every(b,dt,.5)) for (const o of g.near(g.hero,96+g.hero.r)) g.harm(o,val(b)/2+val(b,1)/200*g.hero.max,'item') }}],
  ['igelpanzer','Igelpanzer','Hedgehog Mail',2500,{ar:45,hp:100},'ar ar',
    'Wer dich trifft, bekommt {200+15} % des Schadens zurück.','Whoever hits you takes {}% of the damage back.',
    {wounded:(g, b, o) => { if (o) g.harm(o,g.last*val(b)/100,'item') }}],
  ['waldherz','Waldherz','Forest Heart',3100,{hp:500},'hp rg',
    'Fünf Sekunden ohne Treffer, dann heilst du jede Sekunde {4+0.3} % deiner Health.','Five seconds without a hit, then you heal {}% of your Health every second.',
    {tick:(g, b, dt) => { if (g.time-g.hero.last>5) g.heal(val(b)/100*g.hero.max*dt,true) }}],
  ['blutharnisch','Blutharnisch','Blood Harness',3200,{hp:350,ad:15},'hp ad',
    '{5+0.4} % deiner Health zählen zusätzlich als Attack Damage.','{}% of your Health also counts as Attack Damage.',
    {turn:(v, b) => { v.ad += val(b)/100*v.hp }}],
  ['letzte-linie','Letzte Linie','Last Line',3000,{hp:300,ar:15},'hp ar',
    'Fällst du unter 30 % Health, schützt dich ein Schild, so groß wie {40+3} % deiner Health. Einmal pro Welle.','Below 30% Health a shield worth {}% of your Health protects you. Once per wave.',
    {wave:(g, b) => { b.n = 0 },low:(g, b) => { if (b.n) return; b.n = 1; g.guard(val(b)/100*g.hero.max,6); g.spark(g.hero.x,g.hero.y,'#bfe9ff',70,.5); g.say('block') }}],
  ['schmerzspeicher','Schmerzspeicher','Pain Bank',3200,{ad:25,ar:30},'ad ar',
    '{33+3} % jedes Treffers kommen erst verteilt über 3 Sekunden an. Ein Kill löscht den Rest.','{}% of every hit arrives spread over 3 seconds. A kill clears the rest.',
    {hurt:(g, n, b) => { const later = n*val(b)/100; b.n = (b.n || 0)+later; b.part = b.n/6; return n-later },kill:(g, o, b) => { b.n = 0 },
      tick:(g, b, dt) => { if (every(b,dt,.5) && b.n>1) { const n = Math.min(b.n,b.part); b.n -= n; g.hurt(n/g.power,null,{dot:true,by:b.id,how:'item'}) } }}],
  ['nebelschleier','Nebelschleier','Mist Veil',2900,{hp:250,ha:10},'hp ha',
    'Alle {12-0.6} Sekunden fängt ein Schleier den nächsten Treffer komplett ab.','Every {} seconds a veil stops the next hit completely.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },hurt:(g, n, b) => { if (b.t>0) return n; b.t = val(b); return 0 }}],
  ['winteruhr','Winteruhr','Winter Clock',2600,{ar:40,ha:15},'ar ha',
    'Gegner in deiner Nähe werden träge: Du hast {20+2} % mehr Zeit zum Ausweichen.','Enemies near you become sluggish: you have {}% more time to dodge.',
    {aura:() => ({r:270,c:'#9deeff',faint:true}),stat:(v, b) => { v.cold = val(b)/100 }}],
  ['zweites-leben','Zweites Leben','Second Life',3200,{ad:20,ar:30},'ad ar',
    'Stirbst du, stehst du mit {50+5} % deiner Health wieder auf. Lädt sich in jedem Shop neu.','If you fall, you get up again with {}% of your Health. Recharges in every shop.',
    {shop:(g, b) => { b.n = 0 },save:(g, b) => { if (b.n) return; b.n = 1; g.hero.hp = g.hero.max*val(b)/100; g.hero.safe = 1.8; g.spark(g.hero.x,g.hero.y,'#ffdc94',150,.7); g.say('rise'); return true }}],
  ['klangschale','Klangschale','Singing Bowl',2700,{hp:250,rg:4},'hp rg',
    'Heilung und Schilde wirken bei dir {30+3} % stärker.','Healing and shields are {}% stronger on you.',
    {stat:(v, b) => { v.healing *= 1+val(b)/100 }}],
  ['seelenpumpe','Seelenpumpe','Soul Pump',2800,{hp:300,ar:25},'hp ar',
    'Alle 4 Sekunden saugst du allen Gegnern in der Nähe Health ab.','Every 4 seconds you drain Health from all enemies nearby.',
    {tick:(g, b, dt) => {
      if (!every(b,dt,4)) return
      let n = 0
      for (const o of g.near(g.hero,230)) { n += g.harm(o,(40+.08*g.hero.max)*pow(b),'item'); g.fx.push({kind:'link',x:o.x,y:o.y,tx:g.hero.x,ty:g.hero.y,c:'#ff8f9c',end:.4,left:.4}) }
      g.heal(Math.min(n*.2,.12*g.hero.max*pow(b)))
    }}],
  ['rammbock','Rammbock','Battering Ram',2800,{hp:200,ar:25,ms:6},'ar ms',
    'Laufen baut Schwung auf. Dein nächster Angriff entlädt ihn und macht bis zu {15+1.5} % deiner Health als Schaden dazu.','Walking builds up momentum. Your next attack releases it and adds up to {}% of your Health as damage.',
    {walk:(g, b, way) => { b.n = Math.min(1,(b.n || 0)+way/420) },hit:(g, o, b) => { const n = b.n || 0; b.n = 0; if (n>.9) g.say('thump'); if (n>.2) g.harm(o,(40+val(b)/100*g.hero.max)*n,'item') }}],
  ['schuppenhaut','Schuppenhaut','Scale Skin',3100,{hp:250,ar:35},'hp ar',
    'Je länger die Welle dauert, desto härter wirst du: bis zu {50+5} % mehr Armor.','The longer the wave lasts, the tougher you become: up to {}% more Armor.',
    {more:(v, b) => { v.ar *= 1+val(b)/1000*(b.n || 0) },wave:(g, b) => { b.n = 0 },tick:(g, b) => { const n = Math.min(10,Math.floor(g.clock/2)); if (n!==b.n) { b.n = n; g.dirty = true } }}],
  ['kugelfang','Kugelfang','Bullet Catcher',2700,{hp:150,ar:45},'ar ar',
    'Geschosse machen dir {30+2} % weniger Schaden.','Shots deal {}% less damage to you.',
    {hurt:(g, n, b, o, shot) => shot ? n*(1-val(b)/100) : n}],
  ['steinmantel','Steinmantel','Stone Cloak',2900,{ar:45,hp:100},'ar ar',
    'Stehst du still, nimmst du {30+2} % weniger Schaden.','While you stand still you take {}% less damage.',
    {hurt:(g, n, b) => Math.hypot(g.hero.vx,g.hero.vy)<25 ? n*(1-val(b)/100) : n}],
  ['ankerkette','Ankerkette','Anchor Chain',2900,{hp:350,ar:15},'hp ar',
    'Jeder fünfte Angriff hält das Ziel fest, {1+0.1} s lang.','Every fifth attack holds the target for {} s.',
    {hit:(g, o, b) => { b.n = ((b.n || 0)+1)%5; if (!b.n && o.hp>0) g.stun(o,val(b)) }}],
  ['turmschild','Turmschild','Tower Shield',3000,{ar:35,hp:200},'ar hp',
    'Jede Welle beginnt mit einem Schild, so groß wie {35+3} % deiner Health.','Every wave starts with a shield worth {}% of your Health.',
    {wave:(g, b) => g.guard(val(b)/100*g.hero.max,20)}],
  ['blutegel','Blutegel','Leech',2900,{hp:300,rg:4},'hp rg',
    'Jeder Kill heilt dich um {2+0.2} % deiner Health.','Every kill heals you for {}% of your Health.',
    {kill:(g, o, b) => g.heal(val(b)/100*g.hero.max,true)}],
  ['bergkristall','Bergkristall','Mountain Crystal',2900,{hp:280,ha:10},'hp ha',
    'Solange du einen Schild hast, machst du {25+2} % mehr Schaden.','While you have a shield you deal {}% more damage.',
    {mul:(g, o, b) => g.hero.guard>0 ? 1+val(b)/100 : 1}],
  ['rachegeist','Rachegeist','Spirit of Revenge',3000,{hp:250,ad:20},'hp ad',
    'Nach einem Treffer machst du 4 Sekunden lang {30+2.5} % mehr Schaden.','After you are hit you deal {}% more damage for 4 seconds.',
    {mul:(g, o, b) => g.time-g.hero.last<4 ? 1+val(b)/100 : 1}],
  ['wurzelwerk','Wurzelwerk','Rootwork',2800,{hp:300,rg:3},'hp rg',
    'Jede überstandene Welle gibt dir dauerhaft +{14+1.5} Health.','Every wave you survive gives you +{} Health for good.',
    {stat:(v, b) => { v.hp += val(b)*(b.n || 0) },clear:(g, b) => grow(g,b)}],
  ['federkissen','Federkissen','Feather Pillow',2700,{hp:280,ar:18},'hp ar',
    'Der erste Treffer jeder Welle macht {80+3} % weniger Schaden.','The first hit of every wave deals {}% less damage.',
    {ready:b => !b.n,wave:(g, b) => { b.n = 0 },hurt:(g, n, b) => { if (b.n) return n; b.n = 1; return n*(1-val(b)/100) }}],
  ['eisenlunge','Eiserne Lunge','Iron Lung',3200,{hp:450},'hp hp',
    'Kein Treffer nimmt dir mehr als {25-1} % deiner Health.','No hit takes more than {}% of your Health.',
    {hurt:(g, n, b) => Math.min(n,val(b)/100*g.hero.max*(100+g.v.ar)/100)}],
  ['schneckenhaus','Schneckenhaus','Snail Shell',3000,{hp:350},'hp hp',
    'Je 100 Health, die du zusätzlich zu deinem Level hast, bekommst du {2+0.2} Attack Damage und {4+0.4} Ability Power.','For every 100 Health on top of what your level gives you, you get {} Attack Damage and {} Ability Power.',
    {turn:(v, b, g) => { const n = Math.max(0,v.hp-g.plain.hp)/100; v.ad += val(b)*n; v.ap += val(b,1)*n }}],
  ['gegengewicht','Gegengewicht','Counterweight',2900,{ar:40,ad:12},'ar ad',
    '{40+4} % deiner Armor zählen auch als Attack Damage.','{}% of your Armor also counts as Attack Damage.',
    {turn:(v, b) => { v.ad += val(b)/100*v.ar }}],
  ['notanker','Notanker','Sheet Anchor',2800,{hp:280,ha:8},'hp ha',
    'Fällst du unter 30 % Health, wird alles um dich langsam und du heilst {20+2} %. Alle {20-1} Sekunden.','If you fall below 30% Health, everything around you slows down and you heal {}%. Every {} seconds.',
    {tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },low:(g, b) => { if (b.t>0) return; b.t = val(b,1); g.pets.push({kind:'slow',x:g.hero.x,y:g.hero.y,r:190,left:4}); g.heal(val(b)/100*g.hero.max) }}]
]),

...row('extra',[
  ['windschuhe','Windschuhe','Wind Boots',1200,{ms:18},'ms',
    'Verlangsamen wirkt auf dich {50+5} % schwächer.','Slows are {}% weaker on you.',{stat:(v, b) => { v.grip = 1-val(b)/100 }},{boot:true}],
  ['klarschuhe','Klarschuhe','Clear Boots',1200,{ms:10,ha:15},'ms',
    'Flash ist {20+2} % früher wieder bereit.','Flash is ready again {}% sooner.',{stat:(v, b) => { v.flash = 1-val(b)/100 }},{boot:true}],
  ['kampfschuhe','Kampfschuhe','Battle Boots',1200,{ms:10,as:22},'ms',...none,{},{boot:true}],
  ['eisenschuhe','Eisenschuhe','Iron Boots',1200,{ms:10,ar:25},'ms',
    'Jeder Treffer macht dir {8+0.8} % weniger Schaden.','Every hit deals {}% less damage to you.',{hurt:(g, n, b) => n*(1-val(b)/100)},{boot:true}],
  ['funkenschuhe','Funkenschuhe','Spark Boots',1200,{ms:10,ap:30},'ms',...none,{},{boot:true}],
  ['goldzahn','Goldzahn','Gold Tooth',1500,{ls:3},'',
    'Jeder Kill gibt {15+2} % mehr Punkte.','Every kill gives {}% more points.',{stat:(v, b) => { v.pts *= 1+val(b)/100 }}],
  ['sparschwein','Sparschwein','Piggy Bank',1800,{},'',
    'Vor jedem Shop bekommst du {15+1.5} % Zinsen auf deine gesparten Punkte, höchstens {900+90}.','Before every shop you get {}% interest on your saved points, {} at most.',
    {shop:(g, b) => { b.n = Math.min(val(b,1),Math.round(g.purse*val(b)/100)); g.purse += b.n }}],
  ['stammkarte','Stammkarte','Regular’s Card',1600,{},'',
    'Neu würfeln kostet {50+5} % weniger. Eine Karte im Shop ist immer {25+3} % billiger.','Rerolling costs {}% less. One card in the shop is always {}% cheaper.'],
  ['stoppuhr','Stoppuhr','Stopwatch',1700,{ha:10,ms:5},'',
    'Die Tempo-Leiste leert sich {30+4} % langsamer.','The pace bar drains {}% slower.',{stat:(v, b) => { v.tempo = 1+val(b)/100 }}],
  ['weisse-weste','Weiße Weste','Clean Slate',1600,{ap:15},'ap',
    'Jeder Kill gibt +{2+0.2} Ability Power, bis +{120+12}. Wirst du getroffen, ist die Hälfte davon weg.','Every kill gives +{} Ability Power, up to +{}. If you are hit, half of it is gone.',
    {stat:(v, b) => { v.ap += val(b)*(b.n || 0) },kill:(g, o, b) => grow(g,b,1,60),wounded:(g, b) => grow(g,b,-Math.ceil((b.n || 0)/2))}],
  ['jagdguertel','Jagdgürtel','Hunting Belt',1700,{hp:150},'hp',
    'Jeder besiegte Elite-Gegner gibt dir dauerhaft +{25+2.5} Health.','Every defeated elite enemy gives you +{} Health for good.',
    {stat:(v, b) => { v.hp += val(b)*(b.n || 0) },kill:(g, o, b) => { if (o.elite) grow(g,b) }}],
  ['thermoskanne','Thermoskanne','Thermos',1500,{rg:2},'rg',
    'Nach jeder Welle heilst du {10+1} % deiner Health.','After every wave you heal {}% of your Health.',{clear:(g, b) => g.heal(val(b)/100*g.hero.max)}],
  ['tauschmuenze','Tauschmünze','Trade Coin',1400,{},'',
    '{1+1}-mal pro Shop darfst du ein Item gegen ein zufälliges gleich teures tauschen.','You may swap an item for a random one of the same price, {}× per shop.'],
  ['lupe','Lupe','Magnifier',1700,{cr:8},'cr',
    'Jeder Elite-Gegner lässt mehr Kerne fallen, im Schnitt +{1+0.2}.','Every elite enemy drops more cores, +{} on average.',{kill:(g, o, b) => { const n = o.elite && !o.helper ? about(g,val(b)) : 0; if (n) g.core(n,o.x+16,o.y-20) }}],
  ['kernmagnet','Kernmagnet','Core Magnet',1800,{ha:5},'ha',
    'Jeder Boss lässt {8+1} Kerne mehr fallen.','Every boss drops {} more cores.',{kill:(g, o, b) => { if (o.boss) g.core(val(b)*(o.kind.worth ?? 1),o.x+18,o.y-26) }}],
  ['wuerfelbecher','Würfelbecher','Dice Cup',1500,{},'',
    'In jedem Shop würfelst du {2+1}-mal umsonst neu.','You reroll for free {} times in every shop.'],
  ['gluecksklee','Glücksklee','Lucky Clover',1600,{cr:8},'cr',
    'Jeder zwanzigste Kill gibt {5+0.5}-mal so viele Punkte.','Every twentieth kill gives {} times the points.',
    {kill:(g, o, b) => { b.n = ((b.n || 0)+1)%20; if (!b.n) g.gain(40*o.units*(val(b)-1)*g.tempo(),o.x,o.y-18) }}],
  ['kompass','Kompass','Compass',1500,{ms:6},'ms',
    'Auf der Karte darfst du auch in Räume gehen, zu denen kein Weg führt, wenn sie nah genug sind (Abstand bis {1+1}).','On the map you may also enter rooms that no path leads to if they are close enough (distance up to {}).'],
  ['siebenmeiler','Siebenmeilenstiefel','Seven-League Boots',1400,{ms:14},'ms',
    'Dein Flash reicht {50+5} % weiter.','Your Flash reaches {}% further.',{stat:(v, b) => { v.leap = 1+val(b)/100 }},{boot:true}],
  ['notizbuch','Notizbuch','Notebook',1800,{ha:6},'ha',
    'Jede Kombo, die gerade wirkt, macht dich {4+0.4} % stärker.','Every combo at work makes you {}% stronger.',{more:(v, b, g) => { v.dmg *= 1+val(b)/100*g.pairs.length }}],
  ['feuerzeug','Feuerzeug','Lighter',1600,{ad:8,ap:12},'',
    'Jeder dritte Angriff setzt das Ziel in Brand: 3 Sekunden lang je {2+0.2} % Health.','Every third attack sets the target on fire: {}% Health per second for 3 seconds.',
    {hit:(g, o, b) => { b.n = ((b.n || 0)+1)%3; if (!b.n) g.burn(o,val(b)/100,3) }}],
  ['werkzeugtasche','Werkzeugtasche','Tool Bag',1700,{hp:100},'hp',
    'Verbessern kostet {25+3} % weniger Kerne.','Upgrades cost {}% fewer cores.'],
  ['startglocke','Startglocke','Opening Bell',1700,{as:10},'as',
    'In den ersten {8+0.5} Sekunden jeder Welle machst du {30+2.5} % mehr Schaden.','In the first {} seconds of every wave you deal {}% more damage.',{mul:(g, o, b) => g.clock<val(b) ? 1+val(b,1)/100 : 1}],
  ['schatzkarte','Schatzkarte','Treasure Map',1600,{ms:5},'ms',
    'In jeder Welle liegen Kerne herum, im Schnitt {1+0.2}. Sammle sie ein, bevor sie verschwinden.','Cores lie around in every wave, {} on average. Collect them before they vanish.',{wave:(g, b) => gems(about(g,val(b))).wave(g)}],
  ['schneekugel','Schneekugel','Snow Globe',1800,{ap:15},'ap',
    'Jede besondere Welle macht dich dauerhaft {3+0.3} % stärker, bis zu {45+4.5} %.','Every special wave makes you {}% stronger for good, up to {}%.',
    {more:(v, b) => { v.dmg *= 1+val(b)/100*(b.n || 0) },clear:(g, b) => { if (g.twist) grow(g,b,1,15) }}]
]),

...row('koennen',[
  ['duesenrucksack','Düsenrucksack','Jetpack',2600,{ap:30,hp:150},'ap hp',
    'Sprung nach vorn, dabei fliegen {5+1} Raketen los.','A leap forward that sends off {} rockets.',
    {use:(g, b, pos, a) => {
      g.hero.dash = {a,speed:820,left:.24}
      g.hero.safe = Math.max(g.hero.safe,.26)
      g.goal = null
      for (let i = 0, k = val(b); i<k; i++) g.shoot(a+(i-(k-1)/2)*.15,{n:30+.35*g.v.ad+.5*g.v.ap,key:b.key,single:true,speed:760,r:7,c:'#ffb36b'})
    }},{key:'we',cd:9,sound:'flash'}],
  ['stille-sekunde','Stille Sekunde','Silent Second',2800,{ap:35,ar:20},'ap ar',
    '{2+0.1} Sekunden unverwundbar. Solange kannst du nichts tun.','Untouchable for {} seconds. You can do nothing during that time.',
    {use:(g, b) => { g.hero.gone = val(b); g.hero.dash = g.hero.pull = null; g.spark(g.hero.x,g.hero.y,'#ffdc94',50,.6) }},{key:'we',cd:35,sound:'freeze'}],
  ['eisatem','Eisatem','Ice Breath',2600,{ap:40},'ap ha',
    'Eiskegel. Wer in der Mitte steht, friert {1.5+0.15} Sekunden fest.','A cone of ice. Whoever stands in its middle is frozen for {} seconds.',
    {use:(g, b, pos, a) => {
      g.fx.push({kind:'strike',shape:'cone',x:g.hero.x,y:g.hero.y,a,r:270,wide:.55,c:'#9deeff',end:.35,left:.35})
      for (const o of g.near(g.hero,270)) {
        const off = Math.abs(wrap(angle(g.hero,o)-a)), side = o.r/Math.max(30,dist(g.hero,o))
        if (off>.55+side) continue
        g.spell(o,(50+.4*g.v.ad+.8*g.v.ap)*pow(b),b.key)
        off<.2+side ? g.stun(o,val(b)) : g.chill(o,.4,2)
      }
    }},{key:'we',cd:12,sound:'freeze'}],
  ['prallschild','Prallschild','Bounce Shield',2500,{hp:250},'hp ar',
    'Schild, so groß wie {25+2} % deiner Health. Am Ende stößt er alle Gegner weg.','A shield worth {}% of your Health. At its end it pushes all enemies away.',
    {use:(g, b) => {
      g.guard(val(b)/100*g.hero.max,4)
      g.pets.push({kind:'bubble',left:4,x:0,y:0,end:() => {
        g.spark(g.hero.x,g.hero.y,'#bfe9ff',170,.4)
        g.say('thump')
        for (const o of g.near(g.hero,170)) {
          g.spell(o,(40+.05*g.hero.max+.5*g.v.ap)*pow(b),b.key)
          if (!o.boss && !o.still && o.hp>0) { g.stun(o,.35); o.dash = {...ahead(o,angle(g.hero,o),150),speed:620,left:.3} }
        }
      }})
    }},{key:'we',cd:14,sound:'block'}],
  ['kettenblitz','Kettenblitz','Chain Lightning',2600,{ad:15,ap:25},'ad ap',
    'Blitz auf ein Ziel. Er springt auf {3+1} weitere und heilt dich.','Lightning on one target. It jumps to {} more and heals you.',
    {use:(g, b, pos) => {
      const first = g.near(pos,150).find(o => dist(o,g.hero)<430) ?? g.near(g.hero,400)[0]
      if (!first) return false
      g.heal(.15*g.chain(g.hero,60+.8*g.v.ad+.8*g.v.ap,1+val(b),230,b.key,.9,first))
    }},{key:'we',cd:10,sound:'zap'}],
  ['rueckspultaste','Rückspultaste','Rewind Button',2700,{ha:15,hp:100},'ha hp',
    'Spult dich {3+0.3} Sekunden zurück: gleicher Ort und gleiche Health wie damals.','Rewinds you by {} seconds: the same place and the same Health as then.',
    {use:(g, b) => {
      const h = g.hero, p = h.trail.find(p => g.time-p.t<=val(b)+.05)
      if (!p) return false
      g.fx.push({kind:'streak',x:h.x,y:h.y,tx:p.x,ty:p.y,c:'#d9b8ff',end:.4,left:.4})
      Object.assign(h,g.free(p.x,p.y,h.r),{hp:Math.min(h.max,Math.max(h.hp,p.hp)),safe:.3,trail:[],dash:null,pull:null})
      g.goal = null
      g.spark(h.x,h.y,'#d9b8ff',60,.4)
    }},{key:'we',cd:20,sound:'rewind'}],
  ['doppelgaenger','Doppelgänger','Doppelganger',2400,{ms:6,ad:12},'ms ad',
    'Lässt ein Abbild stehen. {3+0.3} Sekunden lang greifen alle das Abbild an.','Leaves an image behind. For {} seconds everyone attacks the image.',
    {use:(g, b) => { g.pets.push({kind:'double',x:g.hero.x,y:g.hero.y,left:val(b)}); g.spark(g.hero.x,g.hero.y,'#eafffb',44,.4) }},{key:'we',cd:16,sound:'skill'}],
  ['zeitlupe','Zeitlupe','Slow Motion',2700,{ap:30,ha:5},'ap ha',
    'Kreis, in dem Gegner und Geschosse {4+0.3} Sekunden lang nur halb so schnell sind.','A circle in which enemies and shots are only half as fast for {} seconds.',
    {use:(g, b, pos, a) => { g.pets.push({kind:'slow',...ahead(g.hero,a,Math.min(330,dist(g.hero,pos))),r:150,left:val(b)}) }},{key:'we',cd:16,sound:'freeze'}],
  ['klingensprung','Klingensprung','Blade Dance',2800,{ad:30},'ad as',
    'Du springst {5+1}-mal zwischen Gegnern hin und her und bist dabei unverwundbar.','You leap {} times between enemies and cannot be hurt.',
    {use:(g, b) => {
      if (!g.near(g.hero,340).length) return false
      let last, wait = 0
      g.pets.push({kind:'dance',x:0,y:0,left:val(b)*.14+.02,tick:(g, p, dt) => {
        g.hero.safe = Math.max(g.hero.safe,.3)
        if ((wait -= dt)>0) return
        wait = .14
        const list = g.near(g.hero,340), o = list.find(x => x!==last) ?? list[0]
        if (!o) return
        last = o
        const from = {x:g.hero.x,y:g.hero.y}, q = ahead(o,angle(from,o)+.5,o.r+16)
        Object.assign(g.hero,g.free(q.x,q.y,g.hero.r))
        g.fx.push({kind:'streak',x:from.x,y:from.y,tx:g.hero.x,ty:g.hero.y,c:'#ffd0d8',end:.22,left:.22})
        g.spell(o,45+1.1*g.v.ad+.4*g.v.ap,b.key)
        g.say('hit')
      }})
      g.goal = null
    }},{key:'we',cd:18,sound:'flash'}],
  ['windmauer','Windmauer','Wall of Air',2400,{ar:20,ha:5},'ar ha',
    'Eine Mauer, die {4+0.4} Sekunden lang alle Geschosse schluckt.','A wall that swallows all shots for {} seconds.',
    {use:(g, b, pos, a) => { const p = ahead(g.hero,a,62), q = ahead(p,a+Math.PI/2,125), r = ahead(p,a-Math.PI/2,125); g.pets.push({kind:'wall',x:q.x,y:q.y,tx:r.x,ty:r.y,left:val(b)}) }},{key:'we',cd:15,sound:'block'}],
  ['fallenkiste','Fallenkiste','Trap Box',2400,{ap:20,ad:10},'ap ad',
    'Legt eine Falle. Wer hineintritt, hängt {2+0.2} Sekunden fest.','Places a trap. Whoever steps into it is stuck for {} seconds.',
    {use:(g, b, pos, a) => {
      g.pets.push({kind:'trap',...g.free(...Object.values(ahead(g.hero,a,Math.min(170,dist(g.hero,pos))))),left:20,tick:(g, p) => {
        const o = p.left<19.6 && g.foes.find(o => g.ready(o) && !o.fly && dist(o,p)<o.r+20)
        if (!o) return
        p.left = 0
        g.spark(p.x,p.y,'#ffdc94',44,.35)
        g.spell(o,(70+.7*g.v.ad+.9*g.v.ap)*pow(b),b.key)
        if (o.hp>0) g.stun(o,val(b))
      }})
    }},{key:'we',cd:8,sound:'skill'}],
  ['sternenregen','Sternenregen','Star Shower',3600,{ap:50},'ap ap',
    'Vier Sekunden lang schlagen Sterne bei den Gegnern ein.','For four seconds stars crash down on the enemies.',
    {use:(g, b) => {
      let wait = 0
      g.pets.push({kind:'stars',x:0,y:0,left:4,tick:(g, p, dt) => {
        if ((wait -= dt)>0) return
        wait = .15
        const o = g.pick(g.foes.filter(g.ready))
        if (!o) return
        const x = o.x+(g.random()-.5)*30, y = o.y+(g.random()-.5)*30
        g.fx.push({kind:'star',x,y,r:58,c:'#cf9bff',end:.3,left:.3})
        g.blast(x,y,60,(45+.3*g.v.ad+.45*g.v.ap)*pow(b),b.key,'#cf9bff')
      }})
    }},{key:'r',cd:50,sound:'ult'}],
  ['schwarzes-loch','Schwarzes Loch','Black Hole',3600,{hp:300},'hp ap',
    'Zieht 3 Sekunden lang alles zusammen und macht Schaden. Je größer du bist, desto größer das Loch.','Pulls everything together for 3 seconds and deals damage. The bigger you are, the bigger the hole.',
    {use:(g, b, pos, a) => {
      let wait = 0
      g.pets.push({kind:'hole',...ahead(g.hero,a,Math.min(330,dist(g.hero,pos))),r:140*g.v.size,left:3,tick:(g, p, dt) => {
        const now = (wait -= dt)<=0
        if (now) wait = .3
        for (const o of g.near(p,p.r)) {
          if (!o.boss && !o.still) { const s = Math.min(dist(o,p),170*dt), t = angle(o,p); o.x += Math.cos(t)*s; o.y += Math.sin(t)*s }
          if (now) g.spell(o,(25+.025*g.hero.max+.3*g.v.ap)*pow(b),b.key)
        }
      }})
    }},{key:'r',cd:50,sound:'ult'}],
  ['titanenform','Titanenform','Titan Form',3600,{hp:350},'hp hp',
    '{8+0.6} Sekunden riesig: doppelte Health, Angriffe treffen im Umkreis. Solange kein Flash.','Gigantic for {} seconds: twice the Health, attacks hit an area. No Flash during that time.',
    {use:(g, b) => { g.pets.push({kind:'titan',x:0,y:0,left:val(b)}); g.dirty = true; g.spark(g.hero.x,g.hero.y,'#ffdc94',130,.5) },
      hit:(g, o, b, n, at) => { if (g.pets.some(p => p.kind==='titan')) { g.spark(at.x,at.y,'#ffdc94',105,.25); for (const x of g.near(at,105,o)) g.harm(x,n*.7,'item') } }},{key:'r',cd:60,sound:'ult'}],
  ['horizontstrahl','Horizontstrahl','Horizon Beam',3600,{ad:20,ap:30},'ad ap',
    'Ein Strahl quer über das ganze Feld.','A beam across the whole field.',
    {use:(g, b, pos, a) => {
      const p = {x:g.hero.x,y:g.hero.y}, q = ahead(p,a,1600)
      g.fx.push({kind:'aim',x:p.x,y:p.y,tx:q.x,ty:q.y,c:'#ffdc94',end:.4,left:.4})
      g.plans.push({left:.4,run:() => {
        g.fx.push({kind:'strike',shape:'line',x:p.x,y:p.y,tx:q.x,ty:q.y,r:46,c:'#ffdc94',end:.45,left:.45})
        g.say('laser')
        for (const o of g.along(p,q,46)) g.spell(o,(180+1.8*g.v.ad+1.8*g.v.ap)*pow(b),b.key)
      }})
    }},{key:'r',cd:40,sound:'ult'}],
  ['hakenwurf','Hakenwurf','Hook Throw',2500,{hp:200,ad:12},'hp ad',
    'Ein Haken zieht den ersten Gegner zu dir und hält ihn {1+0.1} s lang fest.','A hook pulls the first enemy to you and holds it for {} s.',
    {use:(g, b, pos, a) => g.shoot(a,{n:(60+.8*g.v.ad+.6*g.v.ap)*pow(b),key:b.key,single:true,speed:900,left:.5,r:11,c:'#ffdc94',touch:o => {
      if (o.boss || o.still || o.hp<=0) return
      g.stun(o,val(b))
      o.dash = {...ahead(g.hero,angle(g.hero,o),g.hero.r+o.r+16),speed:1000,left:.5}
      Object.assign(o,g.free(o.dash.x,o.dash.y,o.r))
      o.dash = null
    }})},{key:'we',cd:9,sound:'skill'}],
  ['feuerspur','Feuerspur','Trail of Fire',2600,{ap:30,ms:6},'ap ms',
    'Fünf Sekunden lang brennt der Boden, auf dem du läufst. Für Gegner.','For five seconds the ground you walk on burns. For enemies.',
    {use:(g, b) => {
      let wait = 0
      g.pets.push({kind:'trail',x:0,y:0,left:5,tick:(g, p, dt) => {
        if ((wait -= dt)>0) return
        wait = .18
        let rest = 0
        g.pets.push({kind:'mist',c:'#ff9a5c',x:g.hero.x,y:g.hero.y,r:34,left:2.6,tick:(g, q, dt) => { if ((rest -= dt)>0) return; rest = .5; for (const o of g.near(q,q.r)) if (again(o,'singed',g.time,.3)) g.spell(o,(16+.14*g.v.ad+.22*g.v.ap)*pow(b),b.key) }})
      }})
    }},{key:'we',cd:14,sound:'skill'}],
  ['heilkreis','Heilkreis','Healing Circle',2600,{hp:250,rg:3},'hp rg',
    'Ein Kreis, in dem du 5 Sekunden lang je {5+0.4} % deiner Health heilst.','A circle in which you heal {}% of your Health per second for 5 seconds.',
    {use:(g, b) => { g.pets.push({kind:'mist',c:'#5af4e1',x:g.hero.x,y:g.hero.y,r:84,left:5,tick:(g, p, dt) => { if (dist(p,g.hero)<p.r) g.heal(val(b)/100*g.hero.max*dt,true) }}) }},{key:'we',cd:22,sound:'block'}],
  ['geschuetz','Geschütz','Sentry',2600,{ad:18,as:10},'ad as',
    'Stellt ein Geschütz auf, das {8+0.8} Sekunden lang für dich schießt.','Sets up a sentry that shoots for you for {} seconds.',
    {use:(g, b) => {
      let wait = .3
      g.pets.push({kind:'gun',x:g.hero.x,y:g.hero.y,left:val(b),tick:(g, p, dt) => {
        if ((wait -= dt)>0) return
        const o = g.near(p,340)[0]
        if (!o) return
        wait = .38
        p.a = angle(p,o)
        g.bolt(o,{x:p.x,y:p.y-8,r:4,c:'#ffdc94',land:x => g.harm(x,14+.42*g.v.ad+.3*g.v.ap,'item')})
      }})
    }},{key:'we',cd:18,sound:'skill'}],
  ['schockwelle','Schockwelle','Shockwave',2500,{ar:20,ap:20},'ar ap',
    'Eine Welle stößt alle Gegner um dich weg und verletzt sie.','A wave pushes all enemies around you away and hurts them.',
    {use:(g, b) => { g.blast(g.hero.x,g.hero.y,190,(55+.5*g.v.ad+.9*g.v.ap)*pow(b),b.key,'#bfe9ff'); for (const o of g.near(g.hero,190)) if (!o.boss && !o.still) { g.stun(o,.3); o.dash = {...ahead(o,angle(g.hero,o),130),speed:620,left:.25} } }},{key:'we',cd:10,sound:'thump'}],
  ['tarnkappe','Tarnkappe','Hood of Hiding',2700,{ms:8,cr:12},'ms cr',
    '{3+0.3} Sekunden lang findet dich niemand. Dein nächster Angriff trifft kritisch.','For {} seconds nobody can find you. Your next attack crits.',
    {use:(g, b) => { g.pets = g.pets.filter(p => p.kind!=='double'); g.pets.push({kind:'double',hide:true,x:g.hero.x,y:g.hero.y,left:val(b)}); g.hero.sure = true; g.spark(g.hero.x,g.hero.y,'#b9a4ff',50,.5) }},{key:'we',cd:20,sound:'flash'}],
  ['klingenwirbel','Klingenwirbel','Blade Storm',3600,{ad:40},'ad ad',
    'Sechs Sekunden lang wirbeln Klingen um dich und zerschneiden alles.','For six seconds blades whirl around you and cut everything.',
    {use:(g, b) => {
      let wait = 0
      g.pets.push({kind:'storm',x:0,y:0,r:135,left:6,tick:(g, p, dt) => {
        p.x = g.hero.x; p.y = g.hero.y
        if ((wait -= dt)>0) return
        wait = .25
        for (const o of g.near(g.hero,p.r)) g.spell(o,(18+.38*g.v.ad+.2*g.v.ap)*pow(b),b.key)
      }})
    }},{key:'r',cd:45,sound:'ult'}],
  ['zeitstopp','Zeitstopp','Time Stop',3600,{ha:20,ap:20},'ha ap',
    '{3+0.25} Sekunden lang bleibt alles stehen, nur du nicht.','For {} seconds everything stands still except you.',
    {use:(g, b) => { g.pets.push({kind:'stop',x:0,y:0,left:val(b)}); g.spark(g.hero.x,g.hero.y,'#d9b8ff',420,.6) }},{key:'r',cd:65,sound:'freeze'}],
  ['enterhaken','Enterhaken','Grappling Hook',2500,{ad:15,hp:150},'ad hp',
    'Du ziehst dich blitzschnell zum Ziel und bekommst einen Schild über {10+1.5} % deiner Health.','You pull yourself to the target in a flash and get a shield worth {}% of your Health.',
    {use:(g, b, pos, a) => { const d = Math.min(290,Math.hypot(pos.x-g.hero.x,pos.y-g.hero.y)); g.hero.dash = {a,speed:980,left:d/980}; g.hero.safe = Math.max(g.hero.safe,.35); g.goal = null; g.guard(val(b)/100*g.hero.max,3) }},{key:'we',cd:8,sound:'skill'}],
  ['verwandlungsstab','Verwandlungsstab','Wand of Change',2600,{ap:35,ha:5},'ap ha',
    'Macht den nächsten Gegner 2 Sekunden lang wehrlos. 4 Sekunden lang nimmt er {40+4} % mehr Schaden.','Leaves the closest enemy helpless for 2 seconds. For 4 seconds it takes {}% more damage.',
    {use:(g, b, pos) => { const o = g.near(pos,170)[0] ?? g.near(g.hero,420)[0]; if (!o) return false; g.stun(o,2); o.frail = g.time+4; g.spark(o.x,o.y,'#ff9ae1',60,.4,'burst') },mul:(g, o, b) => o.frail>g.time ? 1+val(b)/100 : 1},{key:'we',cd:11,sound:'skill'}],
  ['meteor','Meteor','Meteor',3600,{ap:50},'ap ap',
    'Nach einer Sekunde schlägt ein riesiger Brocken ein und lässt alles brennen.','After one second a giant chunk crashes down and sets everything on fire.',
    {use:(g, b, pos) => { const o = g.near(pos,150)[0] ?? pos; g.pets.push({kind:'mist',c:'#ff9a5c',...g.point(o.x,o.y),r:165,left:1,end:(g, p) => { g.say('boom'); g.fx.push({kind:'star',x:p.x,y:p.y,r:120,c:'#ff9a5c',end:.35,left:.35}); g.blast(p.x,p.y,170,(260+2.6*g.v.ap+1.8*g.v.ad)*pow(b),b.key,'#ff9a5c'); for (const x of g.near(p,170)) g.burn(x,.03,4) }}) }},{key:'r',cd:38,sound:'ult'}]
]),

// You do not buy these. After every 20th wave you choose one of three.
...row('prisma',[
  ['turmhoch','Turmhoch','Towering',4500,{hp:600},'',
    '{35+3} % mehr Health, aber 30 % größer. Deine Angriffe schlagen Wellen rund um das Ziel.','{}% more Health, but 30% bigger. Your attacks send waves around the target.',
    {more:(v, b) => { v.hp *= 1+val(b)/100; v.size *= 1.3 },hit:(g, o, b, n, at) => { g.spark(at.x,at.y,'#ffd68a',98,.25); for (const x of g.near(at,98,o)) g.harm(x,(n*.4+.01*g.hero.max)*pow(b),'item') }}],
  ['winzling','Winzling','Tiny One',4500,{as:30,ms:12},'',
    'Du bist 35 % kleiner und schwerer zu treffen. {25+2.5} % mehr Schaden gegen alles, was größer ist als du.','You are 35% smaller and harder to hit. {}% more damage to everything bigger than you.',
    {stat:v => { v.size *= .65 },mul:(g, o, b) => o.r>g.hero.r ? 1+val(b)/100 : 1}],
  ['krone-ohne-kratzer','Krone ohne Kratzer','Unscratched Crown',4500,{},'',
    'Alle Werte +{20+2} %. Jede Welle ohne Treffer legt {2+0.2} % drauf.','All values +{}%. Every wave without a hit adds {}%.',
    {more:(v, b) => { const k = 1+val(b)/100+val(b,1)/100*(b.n || 0); for (const x of ['hp','ar','rg','ad','as','cr','ls','ap','ha','ms']) v[x] *= k },clear:(g, b) => { if (g.clean) grow(g,b) }}],
  ['allesfresser','Allesfresser','Omnivore',4500,{ad:30,ap:40,hp:250},'',
    'Jeder besiegte Elite-Gegner und Boss macht dich dauerhaft größer und {1+0.1} % stärker.','Every defeated elite enemy and boss makes you bigger and {}% stronger for good.',
    {more:(v, b) => { v.dmg *= 1+val(b)/100*(b.n || 0); v.size *= 1+Math.min(.45,.004*(b.n || 0)) },kill:(g, o, b) => { if (o.elite || o.boss) grow(g,b) }}],
  ['vier-seelen','Vier Seelen','Four Souls',4500,{},'',
    'Du bekommst sofort eine Seele und nach jedem Boss eine neue: Feuer (Kills explodieren), Wind (Tempo), Fels (Schild), Wasser (Heilung).','You get a soul at once and a new one after every boss: fire (kills explode), wind (speed), rock (shield), water (healing).',
    {get:(g, b) => { b.souls = [g.pick(['fire','wind','rock','water'])] },
      stat:(v, b) => { if (b.souls?.includes('wind')) { v.as += 30*pow(b); v.ms += 15*pow(b) } },
      kill:(g, o, b) => {
        const rest = ['fire','wind','rock','water'].filter(x => !b.souls.includes(x))
        if (o.boss && rest.length) { b.souls.push(g.pick(rest)); g.dirty = true }
        if (b.souls.includes('fire') && !o.boss) g.blast(o.x,o.y,86,o.max*.35*pow(b),'item','#ff9a5c')
      },
      tick:(g, b, dt) => {
        if (b.souls.includes('water')) g.heal(.012*g.hero.max*pow(b)*dt,true)
        if (b.souls.includes('rock') && every(b,dt,8)) g.guard(.14*g.hero.max*pow(b),7)
      }}],
  ['sichelschnitt','Sichelschnitt','Scythe Cut',4500,{as:40,ad:20},'',
    'Jeder Angriff nimmt dem Gegner {1+0.1} % seiner vollen Health, jeder weitere {0.2+0.02} % mehr. Bei Bossen ein Viertel davon.','Every attack takes {}% of the enemy’s full Health, every further one {}% more. A quarter of that against bosses.',
    {hit:(g, o, b) => { o.cut = (o.cut || 0)+1; const n = val(b)+val(b,1)*(o.cut-1); g.harm(o,o.max/100*(o.boss ? .25*Math.min(3*val(b),n) : n),'item') }}],
  ['gewitterkrone','Gewitterkrone','Storm Crown',4500,{hp:300,ar:20,ha:15},'',
    'Alle 10 Sekunden schlägt ein Blitz genau bei dir ein: großer Schaden rundum und ein Schild für dich.','Every 10 seconds lightning strikes right where you stand: heavy damage all around and a shield for you.',
    {tick:(g, b, dt) => {
      if (g.wait || !every(b,dt,10)) return
      const h = g.hero
      g.fx.push({kind:'strike',shape:'bolt',x:h.x,y:h.y,tx:h.x,ty:h.y,r:190,c:'#fff3a8',end:.4,left:.4})
      g.say('zap')
      g.guard(.15*h.max*pow(b),6)
      g.blast(h.x,h.y,190,(100+.12*h.max+1.2*g.v.ad+1.2*g.v.ap)*pow(b),'item','#fff3a8')
    }}],
  ['zeitzuender','Zeitzünder','Time Fuse',4500,{ap:70,ha:15},'',
    'Speichert {25+2} % deines Schadens im Gegner. Drei Sekunden später explodiert er.','Stores {}% of your damage in the enemy. Three seconds later it explodes.',
    {after:(g, o, b, kind, n) => {
      if (kind==='item') return
      if (o.fuse) { o.fuse += n*val(b)/100; return }
      o.fuse = n*val(b)/100
      g.plans.push({left:3,run:() => { const k = o.fuse; o.fuse = 0; g.say('kill'); g.blast(o.x,o.y,84,k,'item','#ff9a5c') }})
    }}],
  ['kaefernest','Käfernest','Beetle Nest',4500,{ap:45,as:25},'',
    'Deine Treffer rufen kleine Käfer, die {4+0.4} Sekunden lang für dich kämpfen.','Your hits call little beetles that fight for you for {} seconds.',
    {hit:(g, o, b) => { if (g.chance(.3)) g.bug(o.x,o.y,1,val(b)) },skill:(g, o, b) => { if (g.chance(.5)) g.bug(o.x,o.y,1,val(b)) }}],
  ['kreisklingen','Kreisklingen','Orbit Blades',4500,{ad:30,ap:50},'',
    'Drei Klingen kreisen ständig um dich und treffen alles, was sie berühren.','Three blades circle you all the time and hit everything they touch.',
    {tick:(g, b, dt) => {
      b.a = ((b.a || 0)+dt*2.9)%TAU
      b.r = 78+g.hero.r
      for (const o of g.near(g.hero,b.r+16)) for (let i = 0; i<3; i++) if (dist(ahead(g.hero,b.a+i*TAU/3,b.r),o)<o.r+13 && again(o,'cutAt',g.time,.3)) g.harm(o,(25+.35*g.v.ad+.4*g.v.ap)*pow(b),'item')
    }}],
  ['sternenspeer','Sternenspeer','Star Spear',4500,{ad:45,as:25},'',
    '{25+2} % mehr Attack Range. Bis zu {40+3} % mehr Schaden, je weiter weg das Ziel ist.','{}% more Attack Range. Up to {}% more damage the further away the target is.',
    {stat:(v, b) => { v.range *= 1+val(b)/100 },mul:(g, o, b, kind) => kind==='item' ? 1 : 1+val(b,1)/100*clamp(dist(g.hero,o)/380,0,1)}],
  ['zockerhand','Zockerhand','Gambler’s Hand',4500,{as:35,ha:20,ad:20,ap:30},'',
    'Treffer legen Punkte in einen Topf. Kommst du ohne Treffer durch die Welle, gehört er dir. Sonst ist die Hälfte weg.','Your hits put points into a pot. Get through the wave without being hit and it is yours. Otherwise half of it is gone.',
    {hit:(g, o, b) => { b.n = (b.n || 0)+(1+g.wave*.08)*pow(b) },skill:(g, o, b) => { b.n = (b.n || 0)+(2+g.wave*.12)*pow(b) },
      clear:(g, b) => { if (!g.clean) b.n /= 2; else if (b.n>=1) { g.gain(b.n,g.hero.x,g.hero.y-20); b.n = 0 } }}],
  ['wundertuete','Wundertüte','Grab Bag',4500,{},'',
    'Völlig zufällige Werte. In jedem Shop darfst du sie einmal neu würfeln, und jedes Mal werden sie besser.','Completely random values. You may reroll them once in every shop, and they get better every time.',
    {get:(g, b) => { b.n = 0; b.s = luck(g,0) },again:(g, b) => { b.n++; b.s = luck(g,b.n) }}],
  ['phasenklinge','Phasenklinge','Phase Blade',4500,{ad:35,as:30,ms:6},'',
    'Jeder Angriff holt den Flash {0.3+0.03} Sekunden früher zurück. Nach einem Flash trifft dein nächster Angriff immer kritisch.','Every attack brings Flash back {} seconds sooner. After a Flash your next attack always crits.',
    {hit:(g, o, b) => { g.hero.cd.d -= val(b) },flash:g => { g.hero.sure = true }}],
  ['glaskanone','Glaskanone','Glass Cannon',4500,{ad:30,ap:45},'',
    'Du machst {100+8} % mehr Schaden. Deine Health halbiert sich.','You deal {}% more damage. Your Health is halved.',
    {more:(v, b) => { v.dmg *= 1+val(b)/100; v.hp *= .5 }}],
  ['porzellanhaut','Porzellanhaut','Porcelain Skin',4500,{hp:250,ap:60},'',
    'Alle {8-0.4} Sekunden macht der nächste Treffer 90 % weniger Schaden.','Every {} seconds the next hit deals 90% less damage.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },hurt:(g, n, b) => { if (b.t>0) return n; b.t = val(b); return n*.1 }}],
  ['drachenherz','Drachenherz','Dragon Heart',4500,{hp:350,ad:25},'',
    'Alle 5 Sekunden speit dein nächster Angriff Feuer über alles vor dir.','Every 5 seconds your next attack breathes fire over everything ahead.',
    {ready:b => !(b.t>0),tick:(g, b, dt) => { b.t = Math.max(0,(b.t || 0)-dt) },hit:(g, o, b, n, at) => {
      if (b.t>0) return
      b.t = 5
      const a = angle(g.hero,at)
      g.fx.push({kind:'strike',shape:'cone',x:g.hero.x,y:g.hero.y,a,r:300,wide:.5,c:'#ff9a5c',end:.35,left:.35})
      for (const x of g.near(g.hero,300)) if (Math.abs(wrap(angle(g.hero,x)-a))<.5+x.r/Math.max(30,dist(g.hero,x))) { g.harm(x,(60+.9*g.v.ad+.07*g.hero.max)*pow(b),'item'); g.burn(x,.03,3) }
    }}],
  ['spiegelkoenig','Spiegelkönig','Mirror King',4500,{ad:25,ap:35},'',
    'Ein Ebenbild folgt dir und schießt bei jedem Angriff mit ({40+4} % Schaden).','A likeness follows you and shoots with every attack ({}% damage).',
    {tick:(g, b, dt) => {
      let p = g.pets.find(p => p.kind==='mirror')
      if (!p) g.pets.push(p = {kind:'mirror',x:g.hero.x-40,y:g.hero.y,left:9,stays:true})
      p.left = 9
      const to = ahead(g.hero,(g.hero.look ?? 0)+2.5,46), k = Math.min(1,dt*6)
      p.x += (to.x-p.x)*k; p.y += (to.y-p.y)*k
    },shot:(g, o, b) => { const p = g.pets.find(p => p.kind==='mirror'); if (p) g.bolt(o,{x:p.x,y:p.y,part:val(b)/100,first:false,r:3,c:'#d9b8ff'}) }}],
  ['zeitmaschine','Zeitmaschine','Time Machine',4500,{ha:30,ap:40},'',
    'Jede Fähigkeit lädt sie um {25+2.5} % auf. Ist sie voll, ist deine Fähigkeit sofort wieder bereit.','Every ability charges it by {}%. Once it is full, your ability is ready again at once.',
    {cast:(g, b, key) => { b.c = (b.c || 0)+val(b); if (b.c<100) return; b.c -= 100; if (['q','r',...g.tools()].includes(key)) g.hero.cd[key] = .15 }}],
  ['nachthimmel','Nachthimmel','Night Sky',4500,{ap:80},'',
    'Alle 1,5 Sekunden fällt ein Stern auf einen Gegner.','Every 1.5 seconds a star falls on an enemy.',
    {tick:(g, b, dt) => {
      if (g.wait || !every(b,dt,1.5)) return
      const o = g.pick(g.foes.filter(g.ready))
      if (!o) return
      g.fx.push({kind:'star',x:o.x,y:o.y,r:62,c:'#cf9bff',end:.3,left:.3})
      g.blast(o.x,o.y,64,(35+.5*g.v.ap+.3*g.v.ad)*pow(b),'item','#cf9bff')
    }}],
  ['blutkelch','Blutkelch','Blood Chalice',4500,{ls:8,hp:250,ad:20},'',
    'Jede Heilung verletzt den nächsten Gegner mit {150+12} % davon.','All healing hurts the closest enemy for {}% of it.',
    {healed:(g, b, n) => { b.n = (b.n || 0)+n*val(b)/100 },tick:(g, b, dt) => { if (!every(b,dt,.5) || !(b.n>1)) return; const o = g.near(g.hero,420)[0]; if (!o) return; g.fx.push({kind:'link',x:g.hero.x,y:g.hero.y,tx:o.x,ty:o.y,c:'#ff8fa8',end:.25,left:.25}); g.harm(o,b.n,'item'); b.n = 0 }}],
  ['goldene-hand','Goldene Hand','Golden Hand',4500,{ad:25,ap:30},'',
    'Je 1000 gesparte Punkte machst du {5+0.4} % mehr Schaden, bis zu {40+4} %.','For every 1000 saved points you deal {}% more damage, up to {}%.',
    {mul:(g, o, b) => 1+Math.min(val(b,1),g.purse/1000*val(b))/100}],
  ['kernreaktor','Kernreaktor','Core Reactor',4500,{ad:20,ap:45},'',
    'Jeder Kern, den du aufhebst, macht dich {1+0.1} % stärker, bis zu {40+4} %.','Every core you keep makes you {}% stronger, up to {}%.',
    {mul:(g, o, b) => 1+Math.min(val(b,1),g.cores*val(b))/100}],
  ['weltenkette','Weltenkette','World Chain',4500,{hp:300,ap:35},'',
    '{25+2} % deines Schadens treffen auch alle Gegner daneben.','{}% of your damage also hits all enemies next to the target.',
    {after:(g, o, b, kind, n) => { if (b.busy) return; b.busy = true; for (const x of g.near(o,130,o).slice(0,5)) g.harm(x,n*val(b)/100/g.v.dmg,'item'); b.busy = false }}],
  ['kriegstrommel','Kriegstrommel','War Drum',4500,{as:35,hp:200},'',
    'Jeder achte Angriff schickt eine Welle über das ganze Feld.','Every eighth attack sends a wave across the whole field.',
    {hit:(g, o, b) => { b.n = ((b.n || 0)+1)%8; if (b.n) return; g.say('drum'); g.spark(g.hero.x,g.hero.y,'#ffd68a',620,.5); for (const x of g.near(g.hero,1400)) g.harm(x,(30+.6*g.v.ad+.4*g.v.ap+.03*g.hero.max)*pow(b),'item') }}],
  ['federleicht','Federleicht','Featherlight',4500,{ms:18,as:20},'',
    'Je 1 % mehr Move Speed machst du auch {1+0.1} % mehr Schaden.','For every 1% more Move Speed you also deal {}% more damage.',
    {turn:(v, b) => { v.dmg *= 1+Math.max(0,v.ms)*val(b)/100 }}],
  ['eiszeit','Eiszeit','Ice Age',4500,{ap:55,ar:20},'',
    'Alle Gegner sind immer {25+2} % langsamer. Kills zerspringen in Eis.','All enemies are always {}% slower. Kills burst into ice.',
    {tick:(g, b, dt) => { if (every(b,dt,.4)) for (const o of g.foes) if (!(o.slowLeft>.3)) g.chill(o,val(b)/100,.6) },kill:(g, o, b) => { if (!o.boss) for (const x of g.near(o,95,o)) { g.harm(x,(15+.35*g.v.ap)*pow(b),'item'); g.chill(x,.4,1.5) } }}],
  ['phoenixfeder','Phönixfeder','Phoenix Feather',4500,{hp:300,ap:35},'',
    'Stirbst du, stehst du einmal pro Shop mit {80+4} % deiner Health in Flammen wieder auf.','If you fall, you rise again in flames with {}% of your Health, once per shop.',
    {shop:(g, b) => { b.n = 0 },save:(g, b) => { if (b.n) return; b.n = 1; g.hero.hp = g.hero.max*val(b)/100; g.hero.safe = 2; g.say('rise'); g.blast(g.hero.x,g.hero.y,260,(300+3*g.v.ad+3*g.v.ap)*pow(b),'item','#ff9a5c'); return true }}],
  ['alchemistenkoffer','Alchemistenkoffer','Alchemist’s Case',4500,{},'',
    'Kraft-, Lebens- und Temposaft wirken bei dir immer.','Power, life and haste juice always work on you.',
    {stat:(v, b) => { v.ha += 20*pow(b); v.ms += 8*pow(b) },more:(v, b) => { v.dmg *= 1+.15*pow(b); v.hp *= 1+.25*pow(b) }}],
  ['sammlerkrone','Sammlerkrone','Collector’s Crown',4500,{hp:200},'',
    'Jede Kombo, die gerade wirkt, hebt deinen Schaden und deine Health um {8+0.8} %.','Every combo at work raises your damage and your Health by {}%.',
    {more:(v, b, g) => { v.dmg *= 1+val(b)/100*g.pairs.length; v.hp *= 1+val(b)/100*g.pairs.length }}],
  ['dauerfeuer','Dauerfeuer','Nonstop Fire',4500,{as:40,ad:15},'',
    'Du kannst im Laufen angreifen. Dein Ziel bleibt dabei gewählt.| Im Laufen triffst du {0+4} % härter.','You can attack while walking. Your target stays chosen.| While walking you hit {}% harder.',{stat:v => { v.run = 1 },strong:(g, o, b) => g.goal ? 1+val(b)/100 : 1}],
  ['chaoswuerfel','Chaoswürfel','Chaos Die',4500,{ad:20,ap:30},'',
    'Jede Welle würfelt einen von sechs starken Boni für dich aus.','Every wave rolls one of six strong bonuses for you.',
    {wave:(g, b) => { b.n = Math.floor(g.random()*6); g.dirty = true; g.word(g.hero.x,g.hero.y-60,['⚀','⚁','⚂','⚃','⚄','⚅'][b.n],'#ffdc94',30,1.6) },
      stat:(v, b) => { if (b.n===0) v.as += 60*pow(b); if (b.n===1) v.ha += 60*pow(b); if (b.n===2) v.ar += 60*pow(b); if (b.n===3) v.cr += 40*pow(b) },more:(v, b) => { if (b.n===4) v.dmg *= 1+.35*pow(b); if (b.n===5) v.hp *= 1+.5*pow(b) }}],
  ['gluecksrad','Glücksrad','Wheel of Fortune',4500,{cr:20,ls:4,ad:20},'',
    'Jeder Kill hat {4+0.4} % Chance auf einen Kern und {6+0.6} % Chance auf 10 % Health.','Every kill has a {}% chance of a core and a {}% chance of 10% Health.',
    {kill:(g, o, b) => { if (g.chance(val(b)/100)) g.core(1,o.x,o.y-18,true); if (g.chance(val(b,1)/100)) g.heal(.1*g.hero.max) }}],
  ['uhrwerkherz','Uhrwerkherz','Clockwork Heart',4500,{hp:250,ha:20,ad:20},'',
    'Alle 7 Sekunden fliegen {12+1} Zahnräder auf die Gegner.','Every 7 seconds {} cogs fly at the enemies.',
    {tick:(g, b, dt) => { if (g.wait || !every(b,dt,7)) return; const list = g.near(g.hero,620); g.spark(g.hero.x,g.hero.y,'#ffdc94',70,.35); for (let i = 0; i<val(b) && list.length; i++) g.bolt(list[i%list.length],{speed:520,r:5,c:'#ffdc94',land:x => g.harm(x,28+.45*g.v.ad+.45*g.v.ap,'item')}) }}],
  ['schattenkrone','Schattenkrone','Crown of Shades',4500,{ad:25,ap:30,hp:150},'',
    'Jeder vierte besiegte Gegner kämpft {8+0.8} Sekunden lang als Schatten für dich.','Every fourth defeated enemy fights for you as a shade for {} seconds.',
    {kill:(g, o, b) => { b.n = ((b.n || 0)+1)%4; if (!b.n) g.bug(o.x,o.y,3.4,val(b)) }}],
  ['waage','Waage der Gegensätze','Scales of Opposites',4500,{ad:25,ap:35},'',
    '{40+3.5} % vom höheren deiner beiden Werte, Attack Damage oder Ability Power, kommen zum anderen dazu.','{}% of the higher of your two values, Attack Damage or Ability Power, is added to the other one.',
    {turn:(v, b) => { const k = val(b)/100; if (v.ad>v.ap) v.ap += k*v.ad; else v.ad += k*v.ap }}],
  // secret: nobody sells it and it is never one of the three. Someone carries it, see brings in foes.js.
  ['gegenbild','Gegenbild','Counter-Image',4500,{ad:35,ap:50},'',
    'Am anderen Ende des Feldes steht dir ein Gegenbild gegenüber. Es greift mit {50+4} % Schaden mit an. Gegner zwischen euch nehmen {20+2} % mehr Schaden.','A counter-image stands opposite to you at the other end of the field. It attacks along with {}% damage. Enemies between the two of you take {}% more damage.',
    {tick:g => {
      let p = g.pets.find(p => p.kind==='counter')
      if (!p) g.pets.push(p = {kind:'counter',stays:true})
      Object.assign(p,{x:g.width-g.hero.x,y:g.height-g.hero.y,left:.5})
    },shot:(g, o, b) => { const p = g.pets.find(p => p.kind==='counter'); if (p) g.bolt(o,{x:p.x,y:p.y,part:val(b)/100,first:false,r:3,c:'#eceeff'}) },
      mul:(g, o, b) => { const p = g.pets.find(p => p.kind==='counter'); return p && near(g.hero,p,o,o.r+12) ? 1+val(b,1)/100 : 1 }},{secret:true}]
]),

...row('fluch',[
  ['blutschwur','Blutschwur','Blood Oath',2800,{ad:20,ap:30},'',
    'Du machst {45+4} % mehr Schaden.^Deine Health ist 40 % kleiner.','You deal {}% more damage.^Your Health is 40% lower.',
    {more:(v, b) => { v.dmg *= 1+val(b)/100; if (!b.free) v.hp *= .6 }}],
  ['gierzahn','Gieriger Zahn','Greedy Fang',2600,{ad:25},'',
    'Du bekommst {18+2} % Life Steal dazu.^Solange Gegner da sind, verlierst du jede Sekunde 1 % deiner Health.','You get another {}% Life Steal.^While there are enemies you lose 1% of your Health every second.',
    {stat:(v, b) => { v.ls += val(b) },tick:(g, b, dt) => { if (!b.free && !g.wait && g.foes.length) g.hero.hp = Math.max(1,g.hero.hp-.01*g.hero.max*dt) }}],
  ['bleikrone','Bleierne Krone','Leaden Crown',2700,{ar:60,hp:350},'',
    'Du nimmst {20+2} % weniger Schaden.^Du läufst 25 % langsamer.','You take {}% less damage.^You walk 25% slower.',
    {more:(v, b) => { if (!b.free) v.ms = .75*(100+v.ms)-100 },hurt:(g, n, b) => n*(1-val(b)/100)}],
  ['glassehne','Gläserne Sehne','String of Glass',2800,{as:35,ad:15},'',
    'Deine Angriffe treffen {40+4} % härter.^Du nimmst 30 % mehr Schaden.','Your attacks hit {}% harder.^You take 30% more damage.',
    {mul:(g, o, b, kind) => kind==='aa' ? 1+val(b)/100 : 1,hurt:(g, n, b) => b.free ? n : 1.3*n}],
  ['stummbuch','Stummes Buch','Silent Tome',2800,{ap:90},'',
    'Deine Fähigkeiten treffen {40+4} % härter.^Deine Angriffe machen 75 % weniger Schaden.','Your abilities hit {}% harder.^Your attacks deal 75% less damage.',
    {mul:(g, o, b, kind) => kind==='aa' ? b.free ? 1 : .25 : kind!=='item' || g.biting ? 1+val(b)/100 : 1}],
  ['rastuhr','Rastlose Uhr','Restless Clock',2600,{ha:12,ms:5},'',
    'Dein Q ist {40+3} % früher bereit.^Flash braucht doppelt so lange.','Your Q is ready {}% sooner.^Flash takes twice as long.',
    {more:(v, b) => { if (!b.free) v.flash *= 2 },cast:(g, b, key) => { if (key==='q') g.hero.cd.q *= 1-val(b)/100 }}],
  ['henkersauge','Auge des Henkers',"Executioner's Eye",2800,{cr:25,ad:10},'',
    'Deine Crits treffen {50+5} % härter.^Angriffe ohne Crit machen 40 % weniger Schaden.','Your crits hit {}% harder.^Attacks that are no crit deal 40% less damage.',
    {mul:(g, o, b, kind, crit) => kind!=='aa' ? 1 : crit ? 1+val(b)/100 : b.free ? 1 : .6}],
  ['ungeduld','Ungeduld','Impatience',2600,{as:20,ms:5},'',
    'Jede Welle beginnst du mit {80+7} % mehr Schaden.^Jede Sekunde sind es 4 % weniger, bis du sogar 20 % weniger Schaden machst.','You start every wave with {}% more damage.^Every second it is 4% less, until you even deal 20% less damage.',
    {mul:(g, o, b) => 1+Math.max(b.free ? 0 : -20,val(b)-4*g.clock)/100}],
  ['kernfresser','Kernfresser','Core Eater',2700,{},'',
    'Alle Werte +{28+3} %.^Jede Welle frisst er 1 Kern. Ohne Kerne schläft er.','All values +{}%.^Every wave it eats 1 core. Without cores it sleeps.',
    {wave:(g, b) => { b.off = !b.free && g.cores<1; if (!b.free && !b.off) g.cores--; g.dirty = true },
      more:(v, b) => { if (!b.off) for (const x of ['hp','ar','rg','ad','as','cr','ls','ap','ha','ms']) v[x] *= 1+val(b)/100 }}],
  ['koeder','Köder','Bait',2500,{hp:150,ad:15,ap:20},'',
    'Alles bringt dir {35+3} % mehr Punkte.^In jeder Welle kommen 35 % mehr Gegner.','Everything gives you {}% more points.^35% more enemies come in every wave.',
    {stat:(v, b) => { v.pts += val(b)/100; if (!b.free) v.bait += .35 }}],
  ['splitterherz','Splitterherz','Heart of Shards',2800,{ap:50,ad:20},'',
    'Dein Q trifft {60+6} % härter.^Jedes Q kostet 5 % deiner aktuellen Health.','Your Q hits {}% harder.^Every Q costs 5% of your current Health.',
    {mul:(g, o, b, kind) => kind==='q' || g.biting ? 1+val(b)/100 : 1,cast:(g, b, key) => { if (key==='q' && !b.free) g.hero.hp = Math.max(1,.95*g.hero.hp) }}],
  ['einzelgaenger','Einzelgänger','Loner',2600,{ad:20,ap:30,hp:150},'',
    'Du machst {75+6} % mehr Schaden.^Jedes andere Item nimmt 8 % davon weg.','You deal {}% more damage.^Every other item takes 8% of it away.',
    {more:(v, b, g) => { v.dmg *= 1+Math.max(0,val(b)-(b.free ? 3 : 8)*(g.bag.length-1))/100 }}]
]),

// Always in the shop. They need no place in the bag.
...row('saft',[
  ['heiltrank','Heiltrank','Healing Potion',300,{},'','Heilt 40 % deiner Health','Heals 40% of your Health',{drink:g => { g.juice.heal = true; g.heal(.4*g.hero.max,true) }}],
  ['kraftsaft','Kraftsaft','Power Juice',500,{},'','+15 % Schaden für 5 Wellen','+15% damage for 5 waves',{drink:g => { g.juice.power = true }}],
  ['lebenssaft','Lebenssaft','Life Juice',500,{},'','+25 % Health für 5 Wellen','+25% Health for 5 waves',{drink:g => { g.juice.life = true }}],
  ['temposaft','Temposaft','Haste Juice',500,{},'','Mehr Tempo für 5 Wellen','More speed for 5 waves',{drink:g => { g.juice.tempo = true }}],
  ['wertesplitter','Wertesplitter','Stat Shard',750,{},'','Ein Bonus für den ganzen Lauf','A bonus for the whole run']
]),
...small,
...large
]
for (const i of items) byId[i.id] = i
// The same for the shop and the map: 0 if you do not own the item
const worthOf = (g, id, k = 0) => { const b = inside(g.bag).find(b => b.id===id); return b ? val(b,k) : 0 }

// The random values of the grab bag, better with every level
const values = {ad:[15,45],ap:[20,75],as:[12,40],cr:[8,25],hp:[120,480],ar:[12,45],ha:[8,28],ms:[4,12],ls:[3,9],rg:[2,7]}
function luck(g, level) {
  const s = {}
  for (const k of Object.keys(values).sort(() => g.random()-.5).slice(0,5)) s[k] = Math.round((values[k][0]+g.random()*(values[k][1]-values[k][0]))*(1.15+.13*level))
  return s
}

Object.assign($out,{items,worthOf,values})
})
define('phase-shift/awake.js',($need, $out) => {
// An item at its highest step can wake up, once in a run. You choose one of three things it can do from
// then on, and you get one more place. It leaves your bag, flies next to you and joins the fight.
//
// In the bag it is still the same item. b.live keeps what is new: {form, id, up, ...counters of the form}.
//
// row(id, name, text in both languages, what it does): the same words as in craft.js, there b is b.live.
//   move(g, b, p, dt): how it flies. Without it, it stays close to you
//   show: what your figure does in the little preview, see demo.js · still: there is nothing to show
let again,alive,byId,cool,every,follow,mate,speed,thick; $need('phase-shift/craft.js',m => { again = m.again; alive = m.alive; byId = m.byId; cool = m.cool; every = m.every; follow = m.follow; mate = m.mate; speed = m.speed; thick = m.thick })
let TAU,ahead,angle,dist; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; dist = m.dist })

const list = []
const row = (id, de, en, tde, ten, {move,show,still,...on}) => list.push({id,de,en,text:{de:tde,en:ten},show,still,on:{...on,
  tick:(g, b, dt) => {
    mate(g,b,{kind:'thing',id:b.id,r:17,high:14,awake:true,tick:(g, p, dt) => {
      p.high = 14+3*Math.sin(g.time*2.2)
      if (!move?.(g,b,p,dt)) follow(g,p,dt,2.5,40,speed(g)>25 ? 6 : 3)
    }})
    on.tick?.(g,b,dt)
  }}})
// About as much as you do in one second. That way it fits to every figure and stays strong until the end.
const pace = g => g.v.ad*g.v.rate*(1+g.v.cr/100*(g.v.cd/100-1))+2*g.qDamage()/Math.max(.5,g.pause('q'))+20+1.5*g.wave
const own = (g, b) => g.pets.find(p => p.of===b) ?? g.hero
const hit = (g, o, k) => g.harm(o,k*pace(g),'item')
const busy = g => !g.wait && alive(g).length>0

// --- For attacks -----------------------------------------------------------------------------------------

row('carousel','Karussell','Carousel','Es kreist um dich und trifft alles, was es berührt.','It circles around you and hits everything it touches.',{
  move:(g, b, p, dt) => {
    b.a = ((b.a ?? 0)+dt*3.7)%TAU
    const to = ahead(g.hero,b.a,125+58*Math.sin(g.time*.9)), k = Math.min(1,dt*14)
    p.x += (to.x-p.x)*k
    p.y += (to.y-p.y)*k
    p.high = 5
    for (const o of g.near(p,p.r+5)) if (again(o,'spun',g.time,.45)) { hit(g,o,.5); g.spark(o.x,o.y,'#ffdc94',o.r*1.5,.2) }
    return true
  }})
row('boomerang','Bumerang','Boomerang','Alle 2 Sekunden fliegt es durch die Gegner hindurch und wieder zurück.','Every 2 seconds it flies right through the enemies and back again.',{
  move:(g, b, p, dt) => {
    if (!p.way) {
      cool(b,dt)
      const o = b.t>0 ? null : g.focus?.hp>0 ? g.focus : g.near(g.hero,460)[0]
      if (!o || !g.ready(o)) return false
      b.t = 2
      p.way = {out:true,met:new Set(),to:ahead(g.hero,angle(g.hero,o),Math.max(300,Math.min(480,dist(g.hero,o)+110)))}
      g.say('skill')
    }
    const w = p.way, to = w.out ? w.to : g.hero, from = {x:p.x,y:p.y}, d = dist(p,to), step = Math.min(d,820*dt)
    Object.assign(p,ahead(p,angle(p,to),step),{high:6})
    for (const o of g.along(from,p,p.r+3)) if (!w.met.has(o)) { w.met.add(o); hit(g,o,.45); g.spark(o.x,o.y,'#ffdc94',o.r*1.5,.2) }
    if (d<24) { if (w.out) { w.out = false; w.met.clear() } else p.way = null }
    return true
  }})
row('hand','Zweite Hand','Second Hand','Es kämpft mit: Zu jedem deiner Angriffe kommt einer von ihm dazu.','It fights along: every one of your attacks is joined by one of its own.',{show:'aa',
  shot:(g, o, b) => { const p = own(g,b); g.bolt(o,{x:p.x,y:p.y-(p.high ?? 0),first:false,r:5,speed:760,c:'#ffdc94',land:x => hit(g,x,.42/g.v.rate)}) }})
row('blade','Fallbeil','Guillotine','Alle 4 Sekunden springt es auf den Gegner mit der meisten Health. Stirbt er daran, springt es gleich weiter.','Every 4 seconds it leaps onto the enemy with the most Health. If that defeats them, it leaps on at once.',{
  move:(g, b, p, dt) => {
    if (!p.leap) {
      cool(b,dt)
      const o = b.t>0 ? null : g.near(g.hero,620).sort((a, b) => b.hp-a.hp)[0]
      if (!o) return false
      b.t = 4
      p.leap = {o,x:p.x,y:p.y,k:0}
      g.say('skill')
    }
    const l = p.leap, {o} = l
    if (o.hp>0) { l.tx = o.x; l.ty = o.y }
    l.k = Math.min(1,l.k+dt/.5)
    Object.assign(p,{x:l.x+(l.tx-l.x)*l.k,y:l.y+(l.ty-l.y)*l.k,high:14+130*Math.sin(l.k*Math.PI)})
    if (l.k<1) return true
    p.leap = null
    g.say('thump')
    g.spark(p.x,p.y,'#ffdc94',82,.3,'burst')
    const before = o.hp>0
    if (g.ready(o)) hit(g,o,1.7)
    for (const x of g.near(p,76,o)) hit(g,x,.6)
    if (before && !(o.hp>0)) b.t = .12
    return true
  }})

// --- For magic -------------------------------------------------------------------------------------------

row('cloud','Wetterwolke','Storm Cloud','Jede Sekunde springt ein Blitz von ihm auf bis zu 4 Gegner.','Every second lightning jumps from it to up to 4 enemies.',{
  tick:(g, b, dt) => {
    cool(b,dt)
    if (b.t>0 || g.wait) return
    const p = own(g,b), at = {x:p.x,y:p.y-(p.high ?? 0)}
    if (!g.near(at,340)[0]) return
    b.t = 1
    g.chain(at,.23*pace(g),4,340,'item',.88)
  }})
row('meteor','Sternschauer','Meteors','Jedes Q lässt 3 kleine Abbilder auf Gegner fallen.','Every Q makes 3 small copies of it fall onto enemies.',{show:'q',
  cast:(g, b, key) => {
    if (key!=='q') return
    const all = g.near(g.hero,640), n = .25*Math.min(2.4,Math.max(.5,g.pause('q')))
    for (let i = 0; i<3 && all.length; i++) {
      const o = all.splice(Math.floor(g.random()*Math.min(6,all.length)),1)[0]
      g.plans.push({left:.12+.13*i,run:() => g.pets.push({kind:'thing',id:b.id,x:o.x,y:o.y,r:11,high:210,left:.4,life:.4,of:b,tick:(g, p) => { p.high = 210*Math.max(0,p.left/.4); if (o.hp>0) { p.x = o.x; p.y = o.y } },
        end:(g, p) => { g.blast(p.x,p.y,68,n*pace(g),'item','#cdb4ff'); g.say('boom') }})})
    }
  }})
row('whirl','Strudel','Whirlpool','Alle 7 Sekunden zieht es Gegner in der Nähe zusammen und platzt dann.','Every 7 seconds it pulls enemies nearby together and then goes off.',{
  move:(g, b, p, dt) => {
    if (!p.pull) {
      cool(b,dt)
      const o = b.t>0 ? null : thick(g,170)
      if (!o || dist(o,g.hero)>560) return false
      b.t = 7
      p.pull = {to:{x:o.x,y:o.y},left:.95}
      g.say('phase')
    }
    const w = p.pull, before = w.left, k = Math.min(1,dt*9)
    p.x += (w.to.x-p.x)*k
    p.y += (w.to.y-p.y)*k
    w.left -= dt
    if (before>.62 && w.left<=.62) {
      g.spark(w.to.x,w.to.y,'#cdb4ff',210,.6)
      for (const o of g.near(w.to,210)) if (!o.boss && !o.still) { const a = angle(o,w.to), d = Math.max(0,dist(o,w.to)-o.r-16); if (d>4) o.dash = {...ahead(o,a,d),speed:Math.max(260,d/.42),left:.5} }
    }
    if (w.left>0) return true
    g.blast(w.to.x,w.to.y,135,1.45*pace(g),'item','#cdb4ff')
    g.say('boom')
    p.pull = null
    return true
  }})

// --- For staying alive -----------------------------------------------------------------------------------

row('guard','Leibwache','Bodyguard','Alle 5 Sekunden fängt es einen Treffer ganz ab und schlägt zurück.','Every 5 seconds it catches one hit completely and strikes back.',{show:'hurt',
  tick:cool,
  hurt:(g, n, b) => {
    if (b.t>0 || n<=0) return n
    b.t = 5
    g.blast(g.hero.x,g.hero.y,165,1.1*pace(g)+.12*g.hero.max,'item','#d9ecff')
    g.say('block')
    return 0
  }})
row('heart','Zweites Herz','Second Heart','Alle 3 Sekunden schlägt es: Das heilt dich um 3 % Health und trifft alle in der Nähe.','Every 3 seconds it beats: that heals you by 3% Health and hits everyone nearby.',{
  tick:(g, b, dt) => {
    if (!busy(g) || !every(b,dt,3)) return
    g.heal(.03*g.hero.max,true)
    g.blast(g.hero.x,g.hero.y,175,.6*pace(g)+.06*g.hero.max,'item','#ff9aa8')
    g.say('pop')
  }})
row('cocoon','Schutzhülle','Cocoon','Alle 8 Sekunden gibt es dir einen Schild von 18 % Health. Solange ein Schild hält, machst du 25 % mehr Schaden.','Every 8 seconds it gives you a shield of 18% Health. While a shield holds, you deal 25% more damage.',{show:'aa',
  tick:(g, b, dt) => { cool(b,dt); if (!(b.t>0) && busy(g)) { b.t = 8; g.guard(.18*g.hero.max,8) } },
  mul:g => g.hero.guard>0 ? 1.25 : 1})

// --- For the way there -----------------------------------------------------------------------------------

row('nose','Goldnase','Golden Nose','Alles bringt 30 % mehr Punkte, und in jeder Welle findet es 1 Kern.','Everything gives 30% more points, and it finds 1 core in every wave.',{
  stat:v => { v.pts += .3 },
  wave:(g, b) => { const p = own(g,b); g.core(1,p.x,p.y) }})
row('button','Pausentaste','Pause Button','Alle 12 Sekunden bleiben alle Gegner 1,5 Sekunden lang stehen. Bosse werden nur langsamer.','Every 12 seconds all enemies stand still for 1.5 seconds. Bosses only become slower.',{
  tick:(g, b, dt) => {
    cool(b,dt)
    if (b.t>0 || !busy(g)) return
    b.t = 12
    for (const o of alive(g)) g.stun(o,1.5)
    g.spark(g.hero.x,g.hero.y,'#bfe9ff',420,.6)
    g.say('freeze')
  }})
row('forward','Vorspulen','Fast Forward','Jeder Kill macht Q, deine Ult und deine Items 0,25 Sekunden früher bereit.','Every kill makes Q, your ult and your items ready 0.25 seconds sooner.',{show:'aa',
  kill:g => { for (const k of ['q','r','w','e','1','2','3']) if (g.hero.cd[k]>0) g.hero.cd[k] -= .25 }})
row('load','Doppelt geladen','Double Load','Du kannst es zweimal direkt nacheinander benutzen.','You can use it twice in a row.',{still:true,
  cast:(g, b, key) => { const at = g.bag.find(x => x.live===b); if ([at,at?.mate].some(x => x?.key===key) && (b.on = !b.on)) g.hero.cd[key] = Math.min(g.hero.cd[key],.4) }})
row('twin','Zwilling','Twin','Alles, was es von selbst kann, wirkt doppelt.','Everything it does on its own works twice.',{still:true})

const forms = list
const formOf = Object.fromEntries(forms.map(f => [f.id,f]))

// --- Who can do what -------------------------------------------------------------------------------------

const pools = {angriff:['carousel','boomerang','hand','blade'],magie:['cloud','meteor','whirl'],tank:['guard','heart','cocoon'],extra:['nose','button','forward']}
const sort = {ad:'angriff',as:'angriff',cr:'angriff',ls:'angriff',ap:'magie',ha:'magie',hp:'tank',ar:'tank',rg:'tank'}
// Does it do something by itself that can happen twice? Not if somebody else asks for its number. The ones in this
// list only switch something on, or a second time would do you no good.
const alone = ['blutmond','faecherlinse','wurfholz','leerennadel','winteruhr','stoppuhr','wuchtring','winzling','glaskanone']
const twice = i => !i.key && !i.boot && !i.lends && !i.holds && !i.count && !i.seed && !i.on.get && !alone.includes(i.id) && Object.keys(i.on).some(k => !['get','shop','again','sold','copy','aura'].includes(k))
const parts = b => [b,b.mate].filter(Boolean)
// The three it can choose from. The same item always has the same ones, so you can plan with it.
function offers(b) {
  const i = byId[b.id], pool = pools[i.k] ?? pools[sort[Object.keys(i.s)[0]] ?? 'extra'], n = [...i.id].reduce((n, c) => n+c.charCodeAt(0),0)
  const first = parts(b).some(x => byId[x.id].key) ? ['load'] : parts(b).some(x => twice(byId[x.id])) ? ['twin'] : []
  return [...new Set([...first,pool[n%pool.length],pool[(n+1)%pool.length],pools.extra[n%3],pools.extra[(n+1)%3],pools.extra[(n+2)%3]])].slice(0,3)
}
// What it adds to everything that has an effect, see working in game.js
function living(b) {
  const l = b.live
  l.id = b.id
  if (l.form!=='twin') return [[l,formOf[l.form].on,{s:{}}]]
  l.own ??= {}
  return [[l,formOf.twin.on,{s:{}}],...parts(b).filter(x => twice(byId[x.id])).map(x => [Object.assign(l.own[x.id] ??= {},{id:x.id,up:b.up,free:true}),byId[x.id].on,{s:{}}])]
}

Object.assign($out,{pace,forms,formOf,offers,living})
})
define('phase-shift/shop.js',($need, $out) => {
// The shop after every fifth wave and the choice after every 20th, without their looks.
// A place in the bag is {id, key, ...counters of the item}.
let formOf,offers; $need('phase-shift/awake.js',m => { formOf = m.formOf; offers = m.offers })
let combos,inside; $need('phase-shift/combos.js',m => { combos = m.combos; inside = m.inside })
let common; $need('phase-shift/craft.js',m => { common = m.common })
let byId,items,worthOf; $need('phase-shift/items.js',m => { byId = m.byId; items = m.items; worthOf = m.worthOf })
let shuffle; $need('phase-shift/math.js',m => { shuffle = m.shuffle })

const slots = 7
// One more place for the rest of the run, as soon as one of your items has woken up, or when you carry seven items
// and all of them are at +5
const places = g => slots+(g.wide ? 1 : 0)
const complete = bag => bag.length>=slots && bag.every(b => b.up>=top)
const has = (g, id) => inside(g.bag).some(b => b.id===id)
const copy = x => JSON.parse(JSON.stringify(x))
// The keys for active items, in the order they are handed out. R belongs to the ultimate ability.
const toolKeys = ['w','e','1','2','3']
const freeKey = bag => toolKeys.find(k => !inside(bag).some(b => b.key===k))
// A run that was stored when a large item still had R
function sortKeys(bag) {
  for (const b of inside(bag)) if (b.key && !toolKeys.includes(b.key)) b.key = freeKey(bag)
}

// What it costs now. Parts you own lower the price and make room.
function cost(g, id, free = false) {
  const i = byId[id], use = []
  if (free) return {price:0,use}
  let price = i.p
  // A part you do not have can still be made of parts that you do have
  const find = part => {
    const at = g.bag.findIndex((b, n) => b.id===part && !b.mate && !use.includes(n))
    if (at>=0) { use.push(at); price -= byId[part].p } else byId[part].b.forEach(find)
  }
  i.b.forEach(find)
  if (g.shop?.sale===id) price = Math.round(price*(100-(worthOf(g,'stammkarte',1) || 25))/1000)*10
  if (stamped(g)) price = Math.max(0,price-byId.stempelkarte.grows[1][0])
  if (g.v.sale) price = Math.round(price*(1-g.v.sale/100)/10)*10
  if (g.shop?.perk?.off) price = Math.round(price*(1-g.shop.perk.off)/10)*10
  return {price,use}
}
// The punch card is full: the next one is cheaper
const punch = g => inside(g.bag).find(b => b.id==='stempelkarte')
const stamped = g => punch(g)?.n>=byId.stempelkarte.grows[0][0]
// Your bag with it, and how your values would be then
function bagWith(g, id, use = cost(g,id).use, least = 0) {
  const bag = g.bag.filter((_, n) => !use.includes(n)), b = {id,up:Math.max(least,...use.map(n => g.bag[n].up || 0))}, home = pocket(bag,id)
  return home ? bag.map(x => x===home ? {...x,up:better(x,b),mate:{...b,up:better(x,b)}} : x) : [...bag,b]
}
const trying = (g, id, use, least) => g.values(bagWith(g,id,use,least))
// Only one pair of boots, and every key only once
const wears = (bag, i) => i.boot && inside(bag).some(b => byId[b.id].boot)
const fits = (g, i) => !wears(g.bag,i) && !(i.key && !freeKey(g.bag))
// An empty backpack takes in the next item that is not small. It needs no place of its own then.
const pocket = (bag, id) => simple.includes(byId[id].k) ? undefined : bag.find(b => byId[b.id].holds && !b.mate)
const full = (g, id, bag = g.bag) => bag.length>=places(g) && !pocket(bag,id)
const better = (...list) => Math.min(top,Math.max(...list.map(b => b.up || 0))+1)
// Why it can not be bought, or nothing
function block(g, id, free) {
  const i = byId[id], {price,use} = cost(g,id,free), rest = g.bag.filter((_, n) => !use.includes(n))
  if (wears(rest,i)) return 'boot'
  if (i.key && !freeKey(rest)) return 'keys'
  if (full(g,id,rest)) return 'full'
  if (price>g.purse) return 'poor'
}
// Free rerolls come first, after that every one costs more than the last
const freeRolls = g => worthOf(g,'wuerfelbecher')+g.v.spins+(g.shop.perk?.free || 0)
const rollPrice = g => g.shop.rolls<freeRolls(g) ? 0 : Math.round((20+20*(g.shop.rolls-freeRolls(g)))*(1-worthOf(g,'stammkarte')/100))*10
const sellPrice = (b, g) => {
  const i = byId[b.id], part = i.k==='prisma' || i.grown ? .5 : g?.shop?.perk?.full ? 1 : .7
  return (b.mate && !b.mate.lent ? sellPrice(b.mate,g) : 0)+Math.round((i.p*part+(i.price?.(b) ?? 0))/10)*10
}
const shardPrice = g => 750+250*g.shards

// Six cards, also together with gifts and with what the last boss has left behind. What matters most comes
// first: something that fits your parts, something small for the first shops, when you can not pay for much
// else, and something for attacks, for defence and for magic.
function deal(g) {
  const cards = [], n = g.wave/5, {random} = g, small = i => i.k==='klein'
  const gifts = [...g.shop.cards.filter(c => c.free && !c.sold),...g.shop.gifts.splice(0).map(x => ({...x,free:true}))] // a gift waits until you take it
  const open = i => !g.locked.has('item:'+i.id) && common(i) && !cards.includes(i.id) && !gifts.some(x => x.id===i.id) && (i.k==='teil' || !has(g,i.id) && !has(g,i.seed)) && !['boot','keys'].includes(block(g,i.id))
  if (g.shop.perk?.item) { // a present from the way
    const gift = g.pick(items.filter(i => i.p>=1500 && i.p<=2800 && open(i)))
    if (gift) gifts.push({id:gift.id,free:true})
    g.shop.perk.item = false
  }
  const trophy = items.filter(i => i.trophy && i.trophy===g.shop.trophy && !g.locked.has('item:'+i.id) && !has(g,i.id)).map(i => ({id:i.id}))
  const size = Math.max(4,(g.shop.perk?.cards ?? 6)-gifts.length-trophy.length)
  // Now and then one of the cards makes a combo with something you carry
  const near = new Set(random()<.6 ? combos.flatMap(c => { const rest = c.need.filter(id => !has(g,id)); return rest.length===1 && c.need.length>1 ? rest : [] }) : [])
  const add = test => {
    const list = cards.length<size ? items.filter(i => open(i) && test(i)) : [], fit = cards.some(id => near.has(id)) ? [] : list.filter(i => near.has(i.id))
    if (list.length) cards.push(g.pick(fit.length ? fit : list).id)
  }
  if (g.bag.some(b => ['teil','klein','mittel'].includes(byId[b.id].k))) add(i => i.b.some(p => has(g,p)))
  if (n<=3) add(small)
  if (n<=3 && random()<(n<2 ? 1 : .6)) add(random()<.45 ? i => i.k==='mittel' : small)
  // From wave 10 on something cursed lies between them now and then
  if (g.wave>=10 && random()<.35 && cards.length<size) {
    const list = items.filter(i => i.k==='fluch' && !g.locked.has('item:'+i.id) && !has(g,i.id))
    if (list.length) cards.push(g.pick(list).id)
  }
  for (const kinds of shuffle([['angriff'],['tank'],['magie','koennen']],random)) add(i => kinds.includes(i.k))
  for (let i = 0; cards.length<size && i<60; i++) {
    const x = random(), parts = n<2 ? .45 : n<6 ? .2 : .06, little = n<6 ? .16 : .05, medium = n<6 ? .1 : .04, rest = parts+little+medium
    const k = x<parts ? 'teil' : x<parts+little ? 'klein' : x<rest ? 'mittel' : ['extra','koennen','angriff','tank','magie'][Math.floor((x-rest)/(1-rest)*5)]
    add(i => i.k===k)
  }
  g.shop.cards = [...gifts,...trophy,...shuffle(cards,random).map(id => ({id}))]
  g.shop.sale = has(g,'stammkarte') ? g.pick(cards) : ''
}
// small: a merchant on the way. There your juices keep working.
function openShop(g, small = false) {
  if (!small) g.juice = {}
  const {prize,rival,...perk} = g.perk ?? {} // these two are for the next boss
  g.perk = prize || rival ? {prize,rival} : null
  g.shop = {rolls:0,cards:[],sale:'',past:[],swapped:0,shard:null,perk,trophy:small ? '' : g.trophy,gifts:[],news:[]}
  if (!small) g.trophy = ''
  if (perk.shard) { g.shop.shard = offer(g); perk.shard = false }
  if (perk.anvil) {
    const list = g.bag.map((b, at) => at).filter(at => canUpgrade(g,at))
    if (list.length) { const at = g.pick(list); upgrade(g,at,true); g.shop.anvil = g.bag[at].id } else g.cores += 4
  }
  if (!small && g.will && !has(g,g.will.id)) { // what your last run has left you
    g.shop.gifts.push(g.will)
    g.shop.news.push({de:'Das Geschenk stammt aus deinem letzten Lauf.',en:'The gift comes from your last run.'})
    g.will = null
    g.inherited = true
  }
  for (const b of inside(g.bag)) { byId[b.id].on.shop?.(g,b,small); b.rolled = false }
  deal(g)
  g.refresh()
}

const save = g => { g.shop.past.push(copy({purse:g.purse,cores:g.cores,bag:g.bag,wide:g.wide,woken:g.woken,juice:g.juice,extra:g.extra,shards:g.shards,cards:g.shop.cards,sale:g.shop.sale,swapped:g.shop.swapped})); g.shop.past.splice(0,g.shop.past.length-20) }
// least: the step it has at least · alone: not into the backpack
function put(g, id, use = [], {least = 0, alone = false} = {}) {
  const up = Math.max(least,...use.map(n => g.bag[n].up || 0))
  g.bag = g.bag.filter((_, n) => !use.includes(n))
  const i = byId[id], b = up ? {id,up} : {id}, home = alone ? undefined : pocket(g.bag,id) // what you had improved stays improved
  if (i.key) b.key = freeKey(g.bag)
  if (home) { b.up = home.up = better(home,b); home.mate = b } else g.bag.push(b)
  i.on.get?.(g,b)
  if (b.key) g.hero.cd[b.key] = 0
  g.refresh()
  return b
}
function buy(g, at) {
  const card = g.shop.cards[at]
  if (!card || card.sold || block(g,card.id,card.free)) return false
  save(g)
  const {price,use} = cost(g,card.id,card.free)
  g.purse -= price
  const b = punch(g)
  if (b && !card.free) b.n = stamped(g) ? 0 : (b.n || 0)+1
  put(g,card.id,use,{least:card.up})
  card.sold = true
  return true
}
function sell(g, at) {
  if (!g.bag[at]) return false
  save(g)
  g.purse += sellPrice(g.bag[at],g)
  g.cores += Math.floor(spent(g.bag[at])/2)
  const [gone] = g.bag.splice(at,1)
  for (const b of inside(g.bag)) byId[b.id].on.sold?.(g,b,gone)
  g.refresh()
  return true
}
function undo(g) {
  const old = g.shop.past.pop()
  if (!old) return false
  const {cards,sale,swapped,...rest} = old
  Object.assign(g,rest)
  Object.assign(g.shop,{cards,sale,swapped,shard:null})
  g.refresh()
  return true
}
function roll(g) {
  const price = rollPrice(g)
  if (price>g.purse) return false
  g.purse -= price
  g.shop.rolls++
  g.shop.past = [] // new cards can not be taken back
  deal(g)
  return true
}
// Potion and juices. The shard first shows three bonuses to choose from.
function drink(g, id) {
  const i = byId[id], price = id==='wertesplitter' ? shardPrice(g) : i.p
  if (price>g.purse || drunk(g,id)) return false
  if (id==='wertesplitter') { g.shop.shard ??= offer(g); return true }
  save(g)
  g.purse -= price
  i.on.drink(g)
  if (id==='heiltrank') g.shop.past = []
  g.refresh()
  return true
}
const drunk = (g, id) => !!g.juice[{heiltrank:'heal',kraftsaft:'power',lebenssaft:'life',temposaft:'tempo'}[id]]
const small = {ad:12,ap:20,as:8,cr:5,hp:130,ar:12,ha:7,rg:3,ms:2}
function offer(g) {
  const size = shardPrice(g)/400*.25
  return shuffle(Object.keys(small),g.random).slice(0,3).map(k => ({k,n:Math.max(1,Math.round(small[k]*size))}))
}
function choose(g, at) {
  const bonus = g.shop.shard?.[at]
  if (!bonus) return false
  save(g)
  if (g.shop.perk?.shard) g.shop.perk.shard = false
  else { g.purse -= shardPrice(g); g.shards++ }
  g.extra[bonus.k] = (g.extra[bonus.k] || 0)+bonus.n
  g.shop.shard = null
  g.shop.past = []
  g.refresh()
  return true
}
// Trade coin: another item of about the same price
const canSwap = (g, at) => { const i = byId[g.bag[at]?.id]; return !!i && common(i) && !g.bag[at].mate && !g.bag[at].live && i.id!=='tauschmuenze' && g.shop.swapped<worthOf(g,'tauschmuenze') }
function swap(g, at) {
  if (!canSwap(g,at)) return false
  const b = g.bag[at], i = byId[b.id]
  const list = items.filter(x => !g.locked.has('item:'+x.id) && common(x) && !has(g,x.id) && !has(g,x.seed) && Math.abs(x.p-i.p)<=200 && !x.boot===!i.boot && (!x.key || i.key || freeKey(g.bag)))
  if (!list.length) return false
  g.shop.swapped++
  g.shop.past = []
  g.bag.splice(at,1)
  const next = put(g,g.pick(list).id,[],{alone:true})
  if (b.up) next.up = b.up
  g.bag.splice(at,0,g.bag.pop())
  g.refresh()
  return next.id
}
// Cores make an item better, up to five times. Parts and small items are not worth it.
const simple = ['teil','klein','saft']
const top = 5
const steps = [4,7,11,16,22]
const upgradePrice = (g, b) => Math.ceil(steps[b.up || 0]*(1-worthOf(g,'werkzeugtasche')/100))
const canUpgrade = (g, at) => !!g.bag[at] && !simple.includes(byId[g.bag[at].id].k) && (g.bag[at].up || 0)<top
const spent = b => steps.slice(0,b.up || 0).reduce((n, x) => n+x,b.live ? wakePrice : 0)
function upgrade(g, at, free = false) {
  const b = g.bag[at], price = canUpgrade(g,at) && upgradePrice(g,b)
  if (!price || !free && price>g.cores) return false
  if (!free) { save(g); g.cores -= price }
  b.up = (b.up || 0)+1
  if (b.mate) b.mate.up = b.up
  g.count('upgrades')
  if (b.up===top) g.count('perfect')
  g.refresh()
  return true
}
// Once in a run one of those at the highest step can wake up. What it can do then is in awake.js.
const wakePrice = 60
const canWake = (g, at) => !g.woken && !!g.bag[at] && !simple.includes(byId[g.bag[at].id].k) && g.bag[at].up>=top
function wake(g, at, form) {
  const b = g.bag[at]
  if (!canWake(g,at) || g.cores<wakePrice || !offers(b).includes(form) || !formOf[form]) return false
  save(g)
  g.cores -= wakePrice
  b.live = {form}
  g.woken = b.id
  g.count('woken')
  g.refresh()
  return true
}
// Grab bag: new values once per shop
function again(g, at) {
  const b = inside(g.bag.slice(at,at+1)).find(b => byId[b.id].on.again), on = b && byId[b.id].on
  if (!b || b.rolled) return false
  b.rolled = true
  g.shop.past = []
  on.again(g,b)
  g.refresh()
  return true
}
// --- The furnace ----------------------------------------------------------------------------------------

// Once in a run two items become one. It can do what both could, needs one place, and cores make both better.
const meltAt = 30
const canMelt = b => !!b && !b.mate && !byId[b.id].holds && !byId[b.id].lends && !simple.includes(byId[b.id].k)
// What would come out
const alloy = (a, b) => {
  const up = Math.min(top,Math.max(a.up || 0,b.up || 0)+1), {live,...mate} = b
  const did = a.did && b.did && {hit:a.did.hit+b.did.hit,held:a.did.held+b.did.held,from:a.did.from.map((n, i) => Math.min(n,b.did.from[i]))}
  return {...a,...live && {live},...did && {did},up,mate:{...mate,up}}
}
function melt(g, one, two) {
  const a = g.bag[one], b = g.bag[two]
  if (g.state!=='melt' || one===two || !canMelt(a) || !canMelt(b)) return false
  Object.assign(a,alloy(a,b))
  g.bag.splice(two,1)
  g.count('melts')
  g.refresh()
  pass(g)
  return a
}
function pass(g) {
  g.melted = true
  g.state = 'shop'
}

function leave(g) {
  g.shop = null
  g.onward()
}

// --- One of three prismatic items ---------------------------------------------------------------------

// Before the first wave three small ones are a gift: one for your attacks, one for your abilities, and one that keeps you alive or helps on the way
const use = i => ({ad:0,as:0,cr:0,ls:0,ap:1,ha:1})[Object.keys(i.s)[0]] ?? 2
function openPrize(g) {
  if (!g.wave) {
    const all = shuffle(items.filter(i => i.k==='klein' && !g.locked.has('item:'+i.id)),g.random)
    g.prize = [0,1,2].map(n => all.find(i => use(i)===n).id)
    return
  }
  const own = g.perk?.brings, list = shuffle(items.filter(i => i.k==='prisma' && !i.secret && !has(g,i.id) && !g.locked.has('item:'+i.id) && fits(g,i)),g.random).map(i => i.id)
  if (own) delete g.perk.brings
  g.prize = own && !has(g,own) ? [list[0],own,list[1]] : list.slice(0,3) // what the boss has carried lies in the middle
}
// With a full bag one item has to go. You get its price for it.
function take(g, id, away = -1) {
  if (!g.prize?.includes(id) || full(g,id) && !g.bag[away]) return false
  if (g.bag[away]) { g.purse += sellPrice(g.bag[away]); g.cores += Math.floor(spent(g.bag[away])/2) }
  put(g,id,away>=0 ? [away] : [])
  skip(g)
  return true
}
// Go on to the shop, also without any of them. After the gift at the beginning the run starts.
function skip(g) {
  g.prize = null
  if (!g.wave) return g.onward()
  g.state = 'shop'
  openShop(g)
}

Object.assign($out,{slots,places,complete,has,toolKeys,freeKey,sortKeys,cost,stamped,bagWith,trying,fits,full,block,rollPrice,sellPrice,shardPrice,openShop,put,buy,sell,undo,roll,drink,drunk,choose,canSwap,swap,top,upgradePrice,canUpgrade,upgrade,wakePrice,canWake,wake,again,meltAt,canMelt,alloy,melt,pass,leave,openPrize,take,skip})
})
define('phase-shift/rooms.js',($need, $out) => {
// The stops on the map: camp, chest, merchant, blacksmith and everything that can wait behind a
// question mark. Each of them is a short text and a few choices.
//
// g.room: {id, more, said}. A choice is {de, en, item, off, run}. run answers with what happened,
// in both languages, or with nothing if it opens something else.
let combos; $need('phase-shift/combos.js',m => { combos = m.combos })
let common; $need('phase-shift/craft.js',m => { common = m.common })
let byId,items,worthOf; $need('phase-shift/items.js',m => { byId = m.byId; items = m.items; worthOf = m.worthOf })
let shuffle; $need('phase-shift/math.js',m => { shuffle = m.shuffle })
let canUpgrade,fits,full,has,openShop,places,put,upgrade; $need('phase-shift/shop.js',m => { canUpgrade = m.canUpgrade; fits = m.fits; full = m.full; has = m.has; openShop = m.openShop; places = m.places; put = m.put; upgrade = m.upgrade })

const more = (g, values) => { for (const k in values) g.extra[k] = (g.extra[k] || 0)+values[k]; g.refresh() }
const pay = (g, n) => { g.purse -= n }
const lose = (g, share) => { g.hero.hp = Math.max(1,g.hero.hp-share*g.hero.max) }
const worth = g => Math.round((200+45*g.wave)/50)*50 // about the points of one wave
const best = g => g.bag.map((b, at) => ({b,at,i:byId[b.id]})).filter(q => q.i.k!=='prisma' && !q.b.mate && !q.b.live).sort((a, b) => b.i.p-a.i.p)[0]
const name = (id, lang) => byId[id][lang]
const row = (id, de, en, tde, ten, options, setup) => ({id,de,en,text:{de:tde,en:ten},options,setup})
const open = (g, test) => items.filter(i => (common(i) || i.k==='prisma' && !i.secret) && !g.locked.has('item:'+i.id) && !has(g,i.id) && !has(g,i.seed) && test(i))
const wonders = g => open(g,i => i.k==='prisma' && fits(g,i))
// Any item of about this price
const present = (g, from, to) => g.pick(open(g,i => !['prisma','teil'].includes(i.k) && i.p>=from && i.p<=to && fits(g,i)))?.id
const got = id => [`${name(id,'de')} gehört dir.`,`${name(id,'en')} is yours.`]
const gone = ['Du gehst weiter.','You move on.']
const pass = {de:'Weitergehen',en:'Move on',run:() => gone}
// Upgrades a random item
const forge = g => { const list = g.bag.map((b, at) => at).filter(at => canUpgrade(g,at)); if (!list.length) return; const at = g.pick(list); upgrade(g,at,true); return g.bag[at].id }

const stops = [
  row('rest','Rastplatz','Camp','Ein warmes Feuer. Du hast Zeit für eine Sache.','A warm fire. You have time for one thing.',g => [
    {de:'Ausruhen: 40 % Health heilen',en:'Rest: heal 40% Health',off:g.hero.hp>=g.hero.max,run:() => { g.heal(.4*g.hero.max,true); return ['Du fühlst dich erholt.','You feel rested.'] }},
    {de:'Trainieren: +45 Health und +3 Attack Damage für den ganzen Lauf',en:'Train: +45 Health and +3 Attack Damage for the whole run',run:() => { more(g,{hp:45,ad:3}); return ['Du bist stärker geworden.','You have grown stronger.'] }},
    {de:'Basteln: ein zufälliges Item verbessern',en:'Tinker: upgrade a random item',off:!g.bag.some((b, at) => canUpgrade(g,at)),run:() => { const id = forge(g); return [`${name(id,'de')} ist besser geworden.`,`${name(id,'en')} got better.`] }}
  ]),
  row('chest','Schatztruhe','Treasure Chest','Drei Fächer. Nur eins lässt sich öffnen.','Three drawers. Only one of them will open.',g => [
    {de:`${worth(g)} Punkte`,en:`${worth(g)} points`,run:() => { g.gain(worth(g)); return ['Das klimpert schön.','That jingles nicely.'] }},
    {de:'7 Kerne',en:'7 cores',run:() => { g.core(7,0,0,true); return ['Die Kerne leuchten warm.','The cores glow warmly.'] }},
    ...g.room.more.item ? [{de:name(g.room.more.item,'de'),en:name(g.room.more.item,'en'),item:g.room.more.item,off:full(g,g.room.more.item),run:() => { put(g,g.room.more.item); return got(g.room.more.item) }}] : []
  ],g => ({item:present(g,1500,g.wave<30 ? 2700 : 3400)})),
  row('smith','Schmied','Blacksmith','„Gib her. Eins mache ich dir umsonst.“','“Hand it over. I will do one for free.”',g => [
    ...g.bag.map((b, at) => ({b,at})).filter(q => canUpgrade(g,q.at)).map(({b,at}) => ({de:`${name(b.id,'de')} auf +${(b.up || 0)+1}`,en:`${name(b.id,'en')} to +${(b.up || 0)+1}`,item:b.id,run:() => { upgrade(g,at,true); return [`${name(b.id,'de')} ist jetzt +${b.up}.`,`${name(b.id,'en')} is now +${b.up}.`] }})),
    ...g.bag.some((b, at) => canUpgrade(g,at)) ? [] : [{de:'Nichts dabei: 4 Kerne nehmen',en:'Nothing to upgrade: take 4 cores',run:() => { g.core(4,0,0,true); return gone }}]
  ])
]

const events = [
  row('well','Der alte Brunnen','The Old Well','Tief unten schimmert etwas. Das Wasser riecht nach Metall.','Something shimmers deep below. The water smells of metal.',g => [
    {de:'Trinken: ganz geheilt werden, aber −40 Health für den ganzen Lauf',en:'Drink: heal completely, but −40 Health for the whole run',run:() => { more(g,{hp:-40}); g.hero.hp = g.hero.max; return ['Kalt, bitter, gut.','Cold, bitter, good.'] }},
    {de:'300 Punkte hineinwerfen',en:'Throw in 300 points',off:g.purse<300,run:() => { pay(g,300); if (g.chance(.5)) { g.core(9,0,0,true); return ['Der Brunnen spuckt 9 Kerne aus.','The well spits out 9 cores.'] } more(g,{ha:6}); return ['Ein leises Summen. +6 % Cooldown Reduction.','A quiet hum. +6% Cooldown Reduction.'] }},pass]),
  row('dicer','Der Würfelspieler','The Dice Player','„Doppelt oder nichts?“ Er grinst, ohne aufzusehen.','“Double or nothing?” They grin without looking up.',g => [
    {de:'Die Hälfte deiner Punkte setzen',en:'Bet half of your points',off:g.purse<200,run:() => { const n = Math.floor(g.purse/2); if (g.chance(.5)) { g.purse += n; return [`Gewonnen! +${n} Punkte.`,`You win! +${n} points.`] } pay(g,n); return [`Verloren. −${n} Punkte.`,`You lose. −${n} points.`] }},
    {de:'Die Hälfte deiner Kerne setzen',en:'Bet half of your cores',off:g.cores<4,run:() => { const n = Math.floor(g.cores/2); if (g.chance(.5)) { g.cores += n; return [`Gewonnen! +${n} Kerne.`,`You win! +${n} cores.`] } g.cores -= n; return [`Verloren. −${n} Kerne.`,`You lose. −${n} cores.`] }},pass]),
  row('altar','Der hungrige Altar','The Hungry Altar','Auf dem Stein liegt nichts als Staub. Er wartet auf etwas Wertvolles.','Nothing but dust lies on the stone. It waits for something precious.',g => { const q = best(g), can = q && q.i.p>=2500 && wonders(g).length; return [
    {de:can ? `${q.i.de} opfern und ein prismatisches Item bekommen` : 'Dir fehlt ein wertvolles Item',en:can ? `Sacrifice ${q.i.en} and get a prismatic item` : 'You lack a precious item',item:can && q.b.id,off:!can,run:() => { const {id} = g.pick(wonders(g)); g.bag.splice(q.at,1); put(g,id); return got(id) }},
    {de:'Eigenes Blut geben: −30 % Health jetzt, +5 % Schaden für den ganzen Lauf',en:'Give your own blood: −30% Health now, +5% damage for the whole run',run:() => { lose(g,.3); more(g,{dmg:.05}); return ['Der Stein wird warm.','The stone grows warm.'] }},pass] }),
  row('bagman','Der Sackhändler','The Sack Merchant','„Kauf den Sack, nicht den Inhalt.“','“Buy the sack, not what is in it.”',g => [
    {de:'1000 Punkte für ein unbekanntes Item',en:'1000 points for an unknown item',off:g.purse<1000 || g.bag.length>=places(g),run:() => { const id = present(g,1200,3600); pay(g,1000); if (!id) { g.core(10,0,0,true); return ['Im Sack sind 10 Kerne.','There are 10 cores in the sack.'] } put(g,id); return got(id) }},
    {de:'400 Punkte für 5 Kerne',en:'400 points for 5 cores',off:g.purse<400,run:() => { pay(g,400); g.core(5,0,0,true); return ['Abgemacht.','Deal.'] }},pass]),
  row('mirror','Der blinde Spiegel','The Blind Mirror','Dein Spiegelbild bewegt sich ein wenig zu spät.','Your reflection moves a little too late.',g => [
    {de:'Hineingreifen: +8 % Schaden, aber −70 Health für den ganzen Lauf',en:'Reach in: +8% damage, but −70 Health for the whole run',run:() => { more(g,{dmg:.08,hp:-70}); return ['Etwas von dir bleibt drüben.','A part of you stays over there.'] }},
    {de:'Zerschlagen: +110 Health, aber −18 % Cooldown Reduction',en:'Smash it: +110 Health, but −18% Cooldown Reduction',run:() => { more(g,{hp:110,ha:-15}); return ['Sieben Jahre Pech? Mal sehen.','Seven years of bad luck? We will see.'] }},pass]),
  row('sleeper','Der schlafende Dieb','The Sleeping Thief','Er schnarcht. Neben ihm liegt eine volle Tasche.','A snoring thief. A full bag lies beside them.',g => [
    {de:'Die Tasche nehmen: meistens geht es gut',en:'Take the bag: it mostly works',run:() => { if (g.chance(.7)) { const n = Math.round(worth(g)*1.2); g.gain(n); return [`Geschafft. +${n} Punkte.`,`Done. +${n} points.`] } lose(g,.2); return ['Er wacht auf! Du verlierst 20 % Health.','They wake up! You lose 20% Health.'] }},
    {de:'Zudecken',en:'Tuck them in',run:() => { more(g,{ms:3}); return ['Er lächelt im Schlaf. Du gehst leichter weiter: +3 % Move Speed.','A smile in their sleep. You walk on more lightly: +3% Move Speed.'] }}]),
  row('forge','Die verlassene Schmiede','The Abandoned Forge','Die Glut ist noch heiß, aber niemand ist da.','The embers are still hot, but nobody is here.',g => { const off = !g.bag.some((b, at) => canUpgrade(g,at)); return [
    {de:'Zwei zufällige Items verbessern, dabei 25 % Health verlieren',en:'Upgrade two random items and lose 25% Health',off,run:() => { lose(g,.25); const a = forge(g), b = forge(g) ?? a; return [`${name(a,'de')} und ${name(b,'de')} glühen.`,`${name(a,'en')} and ${name(b,'en')} glow.`] }},
    {de:'Die Glut einpacken: 4 Kerne',en:'Pack up the embers: 4 cores',run:() => { g.core(4,0,0,true); return ['Vorsicht, heiß.','Careful, hot.'] }}] }),
  row('library','Die stille Bibliothek','The Silent Library','Ein Buch liegt offen da, als hätte es auf dich gewartet.','A book lies open as if it had waited for you.',g => [
    {de:'Lesen: eine unbekannte Kombo kommt in deine Akte',en:'Read: an unknown combo goes into your file',off:!combos.some(c => !g.known.has(c.id)),run:() => { const c = g.pick(combos.filter(c => !g.known.has(c.id))); g.known.add(c.id); g.met.combos.add(c.id); for (const id of c.need) g.met.items.add(id); g.count('combos'); return [`${c.de}: ${c.need.map(id => name(id,'de')).join(' + ')}`,`${c.en}: ${c.need.map(id => name(id,'en')).join(' + ')}`] }},
    {de:'Studieren: +18 Ability Power für den ganzen Lauf',en:'Study: +18 Ability Power for the whole run',run:() => { more(g,{ap:18}); return ['Dein Kopf summt.','Your head is buzzing.'] }}]),
  row('tree','Der Baum mit drei Früchten','The Tree with Three Fruits','Rot, blau und grün. Nur eine löst sich vom Ast.','Red, blue and green. Only one comes off the branch.',g => [
    {de:'Die rote: +10 Attack Damage',en:'The red one: +10 Attack Damage',run:() => { more(g,{ad:10}); return ['Scharf wie Feuer.','Hot as fire.'] }},
    {de:'Die blaue: +20 Ability Power',en:'The blue one: +20 Ability Power',run:() => { more(g,{ap:20}); return ['Es knistert auf der Zunge.','It crackles on your tongue.'] }},
    {de:'Die grüne: +2 Health Regen',en:'The green one: +2 Health Regen',run:() => { more(g,{rg:2}); return ['Süß und frisch.','Sweet and fresh.'] }}]),
  row('river','Der reißende Fluss','The Raging River','Die Brücke ist weg. Drüben glitzert etwas.','The bridge is gone. Something glitters on the other side.',g => [
    {de:'Schwimmen: −20 % Health jetzt, 8 Kerne',en:'Swim: −20% Health now, 8 cores',run:() => { lose(g,.2); g.core(8,0,0,true); return ['Nass, aber reicher.','Wet but richer.'] }},
    {de:'Am Ufer entlanggehen: 15 % Health heilen',en:'Walk along the bank: heal 15% Health',run:() => { g.heal(.15*g.hero.max,true); return ['Das Rauschen tut gut.','The sound of water does you good.'] }}]),
  row('shrooms','Die bunten Pilze','The Colourful Mushrooms','Einer macht groß, einer macht klein. Sagt man.','One makes you big, one makes you small. So they say.',g => [
    {de:'Den roten: 15 % größer, +140 Health',en:'The red one: 15% bigger, +140 Health',run:() => { more(g,{size:.15,hp:140}); return ['Du wächst!','You grow!'] }},
    {de:'Den weißen: 12 % kleiner, +6 % Move Speed',en:'The white one: 12% smaller, +6% Move Speed',run:() => { more(g,{size:-.12,ms:6}); return ['Alles wirkt plötzlich riesig.','Everything suddenly looks huge.'] }},pass]),
  row('scale','Die Wechselstube','The Exchange','Zwei Schalen, ein Zeiger und ein sehr müder Wechsler.','Two pans, a pointer and a very tired money changer.',g => [
    {de:'900 Punkte gegen 10 Kerne',en:'900 points for 10 cores',off:g.purse<900,run:() => { pay(g,900); g.core(10,0,0,true); return ['Der Zeiger pendelt sich ein.','The pointer settles.'] }},
    {de:'10 Kerne gegen 900 Punkte',en:'10 cores for 900 points',off:g.cores<10,run:() => { g.cores -= 10; g.purse += 900; return ['Der Zeiger pendelt sich ein.','The pointer settles.'] }},pass]),
  row('grave','Das namenlose Grab','The Nameless Grave','Ein Ring steckt halb in der Erde.','A ring is half buried in the soil.',g => [
    {de:'Den Ring nehmen: +12 % Schaden, aber −20 Armor',en:'Take the ring: +12% damage, but −20 Armor',run:() => { more(g,{dmg:.12,ar:-20}); return ['Er sitzt, als wäre er deiner.','It fits as if it were yours.'] }},
    {de:'Den Ring begraben: +18 Armor',en:'Bury the ring: +18 Armor',run:() => { more(g,{ar:18}); return ['Der Wind legt sich.','The wind calms down.'] }}]),
  row('watch','Der Uhrmacher','The Watchmaker','„Zeit ist das Einzige, was ich verkaufe.“','“Time is the only thing I sell.”',g => [
    {de:'600 Punkte: +12 % Cooldown Reduction',en:'600 points: +12% Cooldown Reduction',off:g.purse<600,run:() => { pay(g,600); more(g,{ha:14}); return ['Tick, tick, tick.','Tick, tick, tick.'] }},
    {de:'600 Punkte: +14 % Attack Speed',en:'600 points: +14% Attack Speed',off:g.purse<600,run:() => { pay(g,600); more(g,{as:14}); return ['Tack, tack, tack.','Tock, tock, tock.'] }},pass]),
  row('jester','Der Gaukler','The Trickster','Er wirft deine Sachen in die Luft. „Alle? Oder keins?“','They juggle your things. “All of them? Or none?”',g => { const n = g.bag.filter(b => !b.mate && !b.live && ['angriff','magie','tank'].includes(byId[b.id].k)).length; return [
    {de:'Alle: jedes Angriffs-, Magie- und Schutz-Item wird ein zufälliges anderes',en:'All: every attack, magic and defence item becomes a random other one',off:n<1,run:() => {
      g.bag = g.bag.map(b => { const i = byId[b.id]; if (b.mate || b.live || !['angriff','magie','tank'].includes(i.k)) return b; const x = g.pick(open(g,x => ['angriff','magie','tank'].includes(x.k) && Math.abs(x.p-i.p)<=500)); return x ? {id:x.id,up:(b.up || 0)+(b.up<5 || !b.up ? 1 : 0)} : b })
      const seen = new Set(); g.bag = g.bag.filter(b => byId[b.id].k==='teil' || !seen.has(b.id) && seen.add(b.id))
      g.refresh()
      return ['Hoppla. Alles neu, und jedes eine Stufe besser.','Whoops. All new, and each one step better.'] }},pass] }),
  row('lock','Die Kiste ohne Schlüssel','The Chest without a Key','Kein Schloss, nur eine kleine Mulde. Ein Kern passt genau hinein.','No lock, only a small hollow. A core fits perfectly.',g => [
    {de:'6 Kerne einsetzen: ein Item',en:'Insert 6 cores: an item',item:g.room.more.item,off:g.cores<6 || !g.room.more.item || full(g,g.room.more.item),run:() => { g.cores -= 6; put(g,g.room.more.item); return got(g.room.more.item) }},
    {de:'Aufbrechen: −10 % Health, 400 Punkte',en:'Break it open: −10% Health, 400 points',run:() => { lose(g,.1); g.gain(400); return ['Das Holz splittert. Du dich auch ein bisschen.','The wood splinters. So do you, a little.'] }}],g => ({item:present(g,2400,3400)})),
  row('star','Die Sternschnuppe','The Shooting Star','Schnell, wünsch dir was!','Quick, make a wish!',g => [
    {de:'Reichtum: 600 Punkte',en:'Wealth: 600 points',run:() => { g.gain(600); return ['Wunsch erfüllt.','Wish granted.'] }},
    {de:'Kraft: 6 Kerne',en:'Power: 6 cores',run:() => { g.core(6,0,0,true); return ['Wunsch erfüllt.','Wish granted.'] }},
    {de:'Gesundheit: 50 % Health heilen',en:'Health: heal 50% Health',run:() => { g.heal(.5*g.hero.max,true); return ['Wunsch erfüllt.','Wish granted.'] }}]),
  row('gambler','Das Orakel','The Oracle','„Eine Karte zeigt Glück. Zwei zeigen das Gegenteil.“','“One card shows luck. Two show the opposite.”',g => [
    {de:'Ziehen: vielleicht ein prismatisches Item, sonst −25 % Health',en:'Draw: perhaps a prismatic item, otherwise −25% Health',off:g.bag.length>=places(g) || !wonders(g).length,run:() => { if (g.chance(1/3)) { const {id} = g.pick(wonders(g)); put(g,id); return got(id) } lose(g,.25); return ['Die falsche Karte.','The wrong card.'] }},
    {de:'Nur zuhören: +5 % Crit Chance',en:'Only listen: +5% Crit Chance',run:() => { more(g,{cr:5}); return ['Du siehst jetzt genauer hin.','You look more closely now.'] }}]),
  row('garden','Der verlassene Garten','The Deserted Garden','Alles blüht, obwohl hier seit Jahren niemand war.','Everything blooms though nobody has been here for years.',g => [
    {de:'Blumen pflücken: 25 % Health heilen und 3 Kerne',en:'Pick flowers: heal 25% Health and get 3 cores',run:() => { g.heal(.25*g.hero.max,true); g.core(3,0,0,true); return ['Unter den Wurzeln liegen Kerne.','There are cores under the roots.'] }},
    {de:'Einen Samen pflanzen: +80 Health für den ganzen Lauf',en:'Plant a seed: +80 Health for the whole run',run:() => { more(g,{hp:80}); return ['Er schlägt sofort Wurzeln.','It takes root at once.'] }}]),
  row('statue','Die steinerne Wächterin','The Stone Guardian','Ihre Hand ist offen, als wollte sie etwas geben oder nehmen.','Her hand is open as if to give or to take.',g => [
    {de:'5 Kerne hineinlegen: +25 Armor',en:'Put in 5 cores: +25 Armor',off:g.cores<5,run:() => { g.cores -= 5; more(g,{ar:25}); return ['Deine Haut fühlt sich härter an.','Your skin feels harder.'] }},
    {de:'500 Punkte hineinlegen: +4 % Life Steal',en:'Put in 500 points: +4% Life Steal',off:g.purse<500,run:() => { pay(g,500); more(g,{ls:4}); return ['Ihre Augen glimmen kurz rot.','Her eyes glow red for a moment.'] }},pass])
]
const all = Object.fromEntries([...stops,...events].map(r => [r.id,r]))
const roomOf = id => all[id]

function openRoom(g) {
  if (g.way.id==='trader') { g.state = 'shop'; openShop(g,true); return }
  let id = g.way.id
  if (id==='ask') { // the same thing does not come back soon
    id = g.pick(events.filter(e => !g.told.includes('ask:'+e.id))).id
    g.asked = [...(g.asked || []),'ask:'+id].slice(-12)
    g.told = [...g.told.filter(t => !t.startsWith('ask:')),...g.asked]
    g.met.events.add(id)
    g.count('events')
  }
  g.state = 'room'
  g.room = {id,more:all[id].setup?.(g) ?? {},said:null}
}
// more: the master key is in the lock, you may choose something else as well
const options = g => all[g.room.id].options(g).filter(o => !g.room.did || o.run!==pass.run && o.de!==g.room.did)
function pick(g, at) {
  const o = options(g)[at], {said,did} = g.room, first = !said
  if (!first && !did || !o || o.off) return false
  g.room.said = o.run()
  g.room.did = first && o.run!==pass.run && has(g,'generalschluessel') ? o.de : ''
  if (g.room.did) g.core(worthOf(g,'generalschluessel'),0,0,true)
  g.refresh()
  if (g.room.did && options(g).every(o => o.off)) g.room.did = ''
  return true
}
function leaveRoom(g) {
  g.room = null
  g.onward()
}

Object.assign($out,{present,stops,events,roomOf,openRoom,options,pick,leaveRoom})
})
define('phase-shift/view.js',($need, $out) => {
// Small helpers for all pages of the game: map, rooms, shop and the file.
let formOf; $need('phase-shift/awake.js',m => { formOf = m.formOf })
let byId,gifts,pow,val,waits; $need('phase-shift/items.js',m => { byId = m.byId; gifts = m.gifts; pow = m.pow; val = m.val; waits = m.waits })
let cooldown; $need('phase-shift/math.js',m => { cooldown = m.cooldown })

const picture = id => new URL('items/'+id+'.webp','').href
const image = (id, name = '') => `<img src="${picture(id)}" width="224" height="224" alt="${name}" decoding="sync" draggable="false">`

// Name of a value, as in League and the same in both languages, and what stands behind its number
const names = {
  ad:['Attack Damage','Attack Damage'],as:['Attack Speed','Attack Speed','%'],cr:['Crit Chance','Crit Chance','%'],ls:['Life Steal','Life Steal','%'],
  ap:['Ability Power','Ability Power'],ha:['Cooldown Reduction','Cooldown Reduction','%'],hp:['Health','Health'],ar:['Armor','Armor'],
  rg:['Health Regen','Health Regen'],ms:['Move Speed','Move Speed','%'],dmg:['Damage','Damage','%'],all:['alle Stats','all stats','%'],pot:['Punkte im Topf','points in the pot']
}
function speaker(t, number) {
  const percent = t('\u00a0%','%')
  const say = text => text.replaceAll(' %','\u00a0%').replaceAll('-mal','\u2011mal')
  const fine = n => n.toLocaleString(t('de-DE','en-GB'),{maximumFractionDigits:2})
  // next: what comes after the next upgrade
  const step = (now, next) => next===undefined || next===now ? now : `${now}\u00a0→\u00a0${next}`
  const plus = (values, next) => Object.entries(values).filter(([,n]) => n).map(([k,n]) => { const show = n => number(k==='ha' ? cooldown(n) : n); return `+${step(show(n),next && show(next[k]))}${names[k][2] ? percent : ''}\u00a0${t(names[k][0],names[k][1])}` }).join(', ')
  // the same with every value in a piece of its own, so that a narrow card breaks between them
  const pieces = (values, next) => plus(values,next).split(', ').map((s, at, all) => `<span>${s}${at<all.length-1 ? ',' : ''}</span>`).join(' ')
  // What an item does, with the numbers it has now. b: the item in your bag · more: also show the next upgrade
  function about(i, b = {id:i.id}, more = false) {
    const up = b.up || 0, better = {...b,up:up+1}
    const mark = of => { const text = step(fine(of(b)),more ? fine(of(better)) : undefined); return up || more ? `<b>${text}</b>` : text }
    const text = t(i.text.de,i.text.en).split('|').slice(0,up || more ? 2 : 1).join('').replace(/\{(\d)\}/g,(_, k) => mark(b => val(b,+k))), [good,price] = text.split('^')
    const wait = i.key ? mark(b => waits(i,b)) : ''
    return (i.key ? `<em>${t(`Aktiv, alle ${wait} Sekunden`,`Active, every ${wait} seconds`)}</em> ` : '')+say(good)+(price ? ` <span class="phase-curse" ${b.free ? 'data-free' : ''}>${say(price)}</span>` : '')+(i.power && (up || more) ? ` <em>${t('Stärke','Strength')} ${mark(b => Math.round(100*pow(b)))}${percent}</em>` : '')
  }
  const name = id => t(byId[id].de,byId[id].en)
  // The same for something in your bag. Two items that were melted together have both names, values and texts.
  const title = b => name(b.id)+(b.mate ? ` & ${name(b.mate.id)}` : '')
  const tale = (b, more) => [...[b,b.mate].filter(Boolean).map(b => about(byId[b.id],b,more)),b.live ? wakes(b.live.form) : ''].filter(Boolean).join('<br>')
  // What it can do since it has woken up
  const wakes = id => `<span class="phase-wakes"><b>${t(formOf[id].de,formOf[id].en)}:</b> ${say(t(formOf[id].text.de,formOf[id].text.en))}</span>`
  return {t,number,percent,say,plus,pieces,name,about,title,tale}
}

// Values of an item with its upgrades
function worth(i, up) {
  const out = Object.fromEntries(Object.entries(i.s).map(([k,n]) => [k,n*(1+.1*up)]))
  if (up) for (const [k,n] of Object.entries(gifts[i.k] ?? {})) out[k] = (out[k] || 0)+n*up*(k==='dmg' ? 100 : 1)
  return out
}

// What something in your bag adds, with both halves if it was melted
function yields(b, up = b.up || 0) {
  const out = worth(byId[b.id],up)
  if (b.mate) for (const [k,n] of Object.entries(worth(byId[b.mate.id],up))) out[k] = (out[k] || 0)+n
  return out
}
// Its picture. Two items share one, from corner to corner.
const shot = b => image(b.id)+(b.mate ? image(b.mate.id).replace('<img ','<img class="phase-half" ')+'<i class="phase-seam"></i>' : '')+(b.live ? '<em class="phase-awake"></em>' : '')

// Signs of the rooms and of the menu, 24 x 24
const sign = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="currentColor" fill-rule="evenodd"/></svg>`
const signs = {
  sword:'M20 2l2 2-1 5-9 9-3-3 9-9zM5 13l6 6-2 1-2-2-3 4-2-2 4-3-2-2z',
  star:'M12 1.5l3 7 7.5.6-5.7 5 1.8 7.4L12 17.4 5.4 21.5l1.8-7.4-5.7-5 7.5-.6z',
  skull:'M12 2c6 0 9.5 4 9.5 9 0 3.5-1.8 5.5-4 6.7V22h-11v-4.3c-2.2-1.2-4-3.2-4-6.7 0-5 3.5-9 9.5-9zM8 9.5a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6zm8 0a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6z',
  core:'M12 1.5l8 10.5-8 10.5L4 12zM12 7l-3.5 5 3.5 5z',
  coin:'M12 2a10 10 0 110 20 10 10 0 010-20zm0 4a6 6 0 100 12 6 6 0 000-12zm-1.5 2.5h3v7h-3z',
  leaf:'M21 3c0 11-5 16-12 16-1.5 0-2.8-.4-3.8-1L3 21l-1-1.5 3-3.5C3 8 9 3 21 3z',
  drop:'M12 1.5c5 6 7.5 9.7 7.5 13a7.5 7.5 0 01-15 0c0-3.3 2.5-7 7.5-13z',
  shop:'M3 4h18l1.5 6c0 1.7-1.3 3-3 3v8h-15v-8c-1.7 0-3-1.3-3-3zm4 9v5h5v-5z',
  gift:'M10 2l2 2.5L14 2l3 1-1.5 3H21v5H3V6h5.5L7 3zM4.5 13h6v8.5h-6zm9 0h6v8.5h-6z',
  bolt:'M14 1L4 14h6l-2 9L20 9h-7z',
  moon:'M14 2a10 10 0 108 14A9 9 0 0114 2z',
  shield:'M12 1.5l9 3.5v7c0 5-4 8.5-9 10.5-5-2-9-5.5-9-10.5V5z',
  boot:'M7 2h7v9l7 4v5H4v-6z',
  dice:'M5 2.5h14a2.5 2.5 0 012.5 2.5v14a2.5 2.5 0 01-2.5 2.5H5A2.5 2.5 0 012.5 19V5A2.5 2.5 0 015 2.5zM8 6a2 2 0 100 4 2 2 0 000-4zm8 8a2 2 0 100 4 2 2 0 000-4z',
  clock:'M12 2a10 10 0 110 20 10 10 0 010-20zm-1.3 4v7l5 3 1.3-2-3.7-2.3V6z',
  fire:'M12 1.5c1 5 7 6.5 7 13a7 7 0 01-14 0c0-3 1.5-5 3-6 0 2 .8 3 2 3.5C9.5 8 10 4 12 1.5z',
  book:'M4 2.5h13.5A2.5 2.5 0 0120 5v16.5H6.5A2.5 2.5 0 014 19zm3 3v3h10v-3zm-.2 12.3v1.2H17.5v-1.2z',
  person:'M12 2a4.7 4.7 0 110 9.4A4.7 4.7 0 0112 2zM3 21.5c0-5.2 3.7-8.5 9-8.5s9 3.3 9 8.5z',
  screen:'M3 3h7v3H6v4H3zM14 3h7v7h-3V6h-4zM3 14h3v4h4v3H3zM18 14h3v7h-7v-3h4z',
  cup:'M6 2.5h12V5h3.5c0 4.5-1.8 7-4.7 7.5-.8 1.6-1.9 2.6-3.3 3v3H17v3H7v-3h3.5v-3c-1.4-.4-2.5-1.4-3.3-3C4.3 12 2.5 9.5 2.5 5H6zM4.8 7c.2 1.4.7 2.4 1.5 3-.2-.9-.3-1.9-.3-3zM18 7c0 1.1-.1 2.1-.3 3 .8-.6 1.3-1.6 1.5-3z',
  target:'M12 1.5a10.5 10.5 0 110 21 10.5 10.5 0 010-21zm0 3.5a7 7 0 100 14 7 7 0 000-14zm0 3.4a3.6 3.6 0 110 7.2 3.6 3.6 0 010-7.2z',
  again:'M12 3a9 9 0 018.5 6H22l-3.5 5L14.8 9h2.4A6 6 0 006 11.5H3A9 9 0 0112 3zM5.5 10l3.7 5H6.8A6 6 0 0018 12.5h3A9 9 0 013.5 15H2z',
  ask:'M7 8.5C7 4.5 9.5 2.5 12.3 2.5 15.5 2.5 18 4.5 18 7.6c0 3-2 4.2-3.2 5.2-.8.7-1 1.2-1 2.7h-3.6c0-2.7.5-3.8 2-5.1 1.2-1 2-1.5 2-2.7 0-1-.7-1.7-1.9-1.7-1.3 0-2 .9-2 2.5zM10.2 17.7h3.6v3.8h-3.6z'
}
const symbol = name => sign(signs[name] ?? signs.ask)

// 1 if the number in the second text is higher than in the first, otherwise -1
function rises(now, then) {
  const n = s => Number(s.replace(/[^\d,.\u2212-]/g,'').replace('\u2212','-').replace(/[.,](?=\d{3}(?!\d))/g,'').replace(',','.'))
  return Math.sign(n(then)-n(now)) || 1
}
// Your values. The ones that differ from what your figure starts with are marked. all: also those the shop has no room for.
// next: the values with another bag. Then only the change is marked, green if it is better for you.
function sheet(g, t, number, all = false, next = null) {
  const one = n => n.toLocaleString(t('de-DE','en-GB'),{maximumFractionDigits:1}), percent = n => number(n)+t('\u00a0%','%'), more = n => (n>0 ? '+' : n<0 ? '\u2212' : '')+percent(Math.abs(n))
  const seconds = n => one(n)+'\u00a0s', rate = v => Math.min(7,2.4*(1+v.as/100)), cool = v => 100/(100+v.ha), {kit} = g
  const rows = [[1,'Health',v => number(v.hp)],[1,'Armor',v => number(v.ar)],[1,'Health Regen',v => one(v.rg)+'/s'],[0,'Heal & Shield Power',v => percent(100*v.healing)],
    [1,'Attack Damage',v => number(v.ad)],[1,'Attack Speed',v => one(rate(v))+'/s'],[0,'Attack Range',v => number(v.range)],[1,'Crit Chance',v => percent(v.cr)],[0,'Crit Damage',v => percent(v.cd)],[1,'Life Steal',v => percent(v.ls)],
    [0,'Lethality',v => percent(100*v.pen)],[1,'Ability Power',v => number(v.ap)],[1,'Cooldown Reduction',v => percent(cooldown(v.ha))],[1,'Move Speed',v => percent(100+v.ms)],[0,'Bonus Damage',v => more(Math.round(100*(v.dmg-1)))],
    [0,'Size',v => percent(100*v.size),0],[0,'Bonus Points',v => more(Math.round(100*(v.pts-1)))],[0,'Q Cooldown',v => seconds(kit.cd*cool(v)),-1],[0,'Flash Cooldown',v => seconds(6*v.flash*(1+cool(v))/2),-1]]
  if (next) return rows.map(([short,name,show,good = 1]) => {
    const now = show(g.v), then = show(next)
    if (now===then) return all || !short ? '' : `<div><dt>${name}</dt><dd>${now}</dd></div>`
    return `<div data-${['worse','other','better'][1+good*rises(now,then)]}><dt>${name}</dt><dd>${now}\u00a0→\u00a0${then}</dd></div>`
  }).join('')
  return rows.filter(([short]) => all || short).map(([,name,show]) => `<div ${show(g.v)===show(g.plain) ? '' : 'data-on'}><dt>${name}</dt><dd>${show(g.v)}</dd></div>`).join('')
}

Object.assign($out,{picture,image,names,speaker,worth,yields,shot,symbol,rises,sheet})
})
define('phase-shift/bolts.js',($need, $out) => {
// Lightning around the items of every combo you carry. Each combo has its own colour, and the
// stronger it is, the thicker, longer and wilder is its lightning.
let force,placesOf; $need('phase-shift/combos.js',m => { force = m.force; placesOf = m.placesOf })
let symbol; $need('phase-shift/view.js',m => { symbol = m.symbol })

const colours = ['#6db8ff','#ffd257','#ff7cc4','#8df06f','#ff9a4d','#b897ff','#ff6b78','#f4f6ff']
// For every strength: bolts per item, how far round one goes, how wide it is, how much it jumps, side arms
const looks = [null,{n:2,long:.13,w:1.9,jump:3.4,arms:0},{n:3,long:.16,w:2.3,jump:4.8,arms:1},{n:4,long:.19,w:2.8,jump:6,arms:1},{n:5,long:.21,w:3.5,jump:7.4,arms:2}]
const shapes = 3, period = 3.6 // three pictures that take turns, in seconds. style.css knows the same time.

// A combo keeps its colour as long as you carry it.
const seen = new WeakMap()
// more: combos that you could have with something from the shop. They keep their colour if you buy it.
function coloursOf(g, more = []) {
  const all = [...g.pairs,...more]
  const old = seen.get(g) ?? new Map(), now = new Map(all.filter(c => old.has(c.id)).map(c => [c.id,old.get(c.id)]))
  for (const c of all) if (!now.has(c.id)) { const used = [...now.values()], free = colours.findIndex((_, i) => !used.includes(i)); now.set(c.id,free<0 ? now.size%colours.length : free) }
  seen.set(g,now)
  return now
}

// The same words always give the same row of numbers, so nothing jumps when the shop is drawn again.
function row(text) {
  let n = 7
  for (const c of text) n = (n*31+c.charCodeAt(0))%2147483647
  return () => (n = (n*16807+11)%2147483647)/2147483647
}

// A place on the edge of the picture (0 to 1, once around), out: how far away from it
const round = 14, side = 100-2*round, bend = Math.PI*round/2, whole = 4*(side+bend)
function edge(at, out) {
  let d = ((at%1)+1)%1*whole
  const k = Math.floor(d/(side+bend)), a = k*Math.PI/2
  d -= k*(side+bend)
  let x = round+d, y = -out
  if (d>side) { const b = (d-side)/round; x = 100-round+Math.sin(b)*(round+out); y = round-Math.cos(b)*(round+out) }
  x -= 50; y -= 50
  return [x*Math.cos(a)-y*Math.sin(a)+50,x*Math.sin(a)+y*Math.cos(a)+50]
}
const line = points => 'M'+points.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')

// One bolt creeps along the edge: long and short jags, now and then a big one, and arms that fork off outside
function bolt(random, from, long, look) {
  const spots = [[0,1]], points = [], arms = []
  let at = 0, up = random()<.5
  while (at<1) {
    at += (.02+random()*random()*.075)/long
    up = random()<.82 ? !up : up
    if (at<.96) spots.push([at,1.5+(up ? 1 : -.4)*look.jump*(.25+random()*random()*1.5)])
  }
  spots.push([1,1])
  for (const [t,out] of spots) points.push(edge(from+long*t,out))
  for (let i = 0; i<look.arms; i++) {
    const high = spots.slice(1,-1).filter(s => s[1]>2)
    if (!high.length) break
    const [t,out] = high[Math.floor(random()*high.length)], way = random()<.5 ? -1 : 1, reach = look.jump*(.7+random()*.9)
    let a = from+long*t, o = out
    const arm = [edge(a,o)]
    for (let n = 0; n<2+(look.arms>1); n++) { a += way*(.008+random()*.022); o += reach*(n%2 ? .2 : .75)*(.6+random()*.7); arm.push(edge(a,Math.min(15,o))) }
    arms.push(line(arm))
  }
  return [line(points),arms.join('')]
}

// The combos something in your bag belongs to, and what they do. It can be two items in one.
const tied = (g, b) => g.pairs.filter(c => placesOf(g.bag,c).includes(g.bag.indexOf(b)))
const boltsOf = (g, b) => bolts(g,b.id,tied(g,b))
const bonds = (g, b, {t, say}) => tied(g,b).map(c => `<p class="phase-bond" style="--tie:${tints(g)(c)}">${symbol('bolt')}<b>${t(c.de,c.en)}</b> ${say(t(c.text.de,c.text.en))}</p>`).join('')

const tints = (g, more) => { const all = coloursOf(g,more); return c => colours[all.get(c.id)] }

// The lightning for an item, or nothing. mine: its combos, or those that a card in the shop would complete
function bolts(g, id, mine) {
  if (!mine.length) return ''
  let tint = seen.get(g)
  if (!tint || mine.some(c => !tint.has(c.id))) tint = coloursOf(g)
  const now = performance.now()/1000, late = row(id)()*period
  const pictures = Array.from({length:shapes},(_, shape) => {
    const parts = mine.map((c, i) => {
      const look = looks[force(c)], random = row(c.id+id+shape), share = mine.length>1 ? .5+.5/mine.length : 1
      let main = '', arms = ''
      for (let b = 0; b<look.n; b++) { const [m,a] = bolt(random,(b+i/mine.length+shape/shapes+(random()-.5)*.12)/look.n,look.long*share*(.8+random()*.4),look); main += m; arms += a }
      return `<g stroke="${colours[tint.get(c.id)]}"><path d="${main}" stroke-width="${(look.w*3.4).toFixed(1)}" opacity=".26"/><path d="${main}" stroke-width="${(look.w*1.5).toFixed(1)}"/>${arms ? `<path d="${arms}" stroke-width="${(look.w*.7).toFixed(1)}"/>` : ''}<path d="${main}" stroke="#fff" stroke-width="${(look.w*.45).toFixed(1)}" opacity=".7"/></g>`
    }).join('')
    // The time goes on where it was, also when the shop is drawn again.
    const at = -((now+late+shape*period/shapes)%period)
    return `<svg viewBox="-25 -25 150 150" style="animation-delay:${at.toFixed(2)}s">${parts}</svg>`
  })
  return `<i class="phase-bolts" aria-hidden="true">${pictures.join('')}</i>`
}

Object.assign($out,{row,tied,boltsOf,bonds,tints,bolts})
})
define('phase-shift/ink.js',($need, $out) => {
// The comic look: a thick black line around everything that stands on the field and in the menus.
const ink = '#05050c'

// The drawing s (parts of an SVG) all in black and wider by w on every side. It belongs below the drawing itself.
const outline = (s, w) => `<g fill="${ink}" stroke="${ink}" stroke-width="${+(2*w).toFixed(2)}" stroke-linejoin="round" stroke-linecap="round">${s
  .replace(/stroke-width="([\d.]+)"/g,(_, n) => `stroke-width="${+(+n+2*w).toFixed(2)}"`)
  .replace(/ stroke="(?!none)[^"]*"/g,` stroke="${ink}"`).replace(/ fill="(?!none)[^"]*"/g,'')}</g>`
// Thin lines around every part of it that ends with its colour
const lines = (s, w) => s.replace(/(fill="(?!none)[^"]*")\/>/g,`$1 stroke="${ink}" stroke-width="${+w.toFixed(2)}" stroke-linejoin="round" paint-order="stroke"/>`)

Object.assign($out,{ink,outline,lines})
})
define('phase-shift/figures.js',($need, $out) => {
// The hero, all enemies and all bosses as small drawings, 48 x 48, light from the left, with thick
// black lines as in a comic. Every enemy has one colour, narrow eyes and one thing you know it by.
// More would only distract. draw.js turns each of them into a picture once.
let kinds; $need('phase-shift/foes.js',m => { kinds = m.kinds })
let ink,lines,outline; $need('phase-shift/ink.js',m => { ink = m.ink; lines = m.lines; outline = m.outline })
let TAU; $need('phase-shift/math.js',m => { TAU = m.TAU })

const night = '#0c0e1e'
// Mixes two colours, k is how much there is of the second one
const mix = (a, b, k) => '#'+[1,3,5].map(i => Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
const p = (d, f = 'url(#a)') => `<path d="${d}" fill="${f}"/>`
const l = (d, s, w = 2) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const o = (x, y, r, f = 'url(#a)') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
const side = (d, f) => `<path d="${d}" fill="${f}" stroke="none"/>` // the bright side of the shape before it: no line in between
const turn = (a, x, y, s) => `<g transform="rotate(${a} ${x} ${y})">${s}</g>`
const both = s => s+`<g transform="matrix(-1 0 0 1 48 0)">${s}</g>` // on the left and on the right
const eyes = (x, y, f, k = 1) => both(p(`M${x} ${y}l${6*k} ${2.6*k}v${2*k}l${-5.4*k} ${-1.4*k}z`,f))
const star = (n, far, close, x = 24, y = 24, from = 0) => 'M'+Array.from({length:n*2},(_, i) => { const a = i/n/2*TAU-TAU/4+from, r = i%2 ? close : far; return (x+Math.cos(a)*r).toFixed(1)+' '+(y+Math.sin(a)*r).toFixed(1) }).join('L')+'z'

// c: its colour · dim, deep: darker · glow: the lightest one, for eyes and everything that shines
const shapes = {
  // --- Enemies --------------------------------------------------------------------------------------
  brawler:({glow}) => both(p('M4 25h7l3 3v9l-3 3H4l-3-3v-9z'))+p('M14 15h20l6 7v15l-6 8H14l-6-8V22z')+p('M18 4h12l3 4v10H15V8z')+p('M17 10h14v3H17z',glow),
  dummy:({glow,deep,dim}) => p('M22 34h4v13h-4z',dim)+p('M14 45h20v3H14z',dim)+p('M3 20h42v5H3z',dim)+p('M15 15h18l3 9-3 13H15l-3-13z')+o(24,9,8.5)+o(24,26,7.5,glow)+o(24,26,5,deep)+o(24,26,2.4,glow),
  jumper:({glow,dim}) => both(p('M15 27L2 32l5 14h7l-3-10 8-3z',dim))+p('M24 7l15 12-4 14H13L9 19z')+eyes(14,19,glow),
  fan:({glow,c}) => both(turn(-42,24,34,p('M24 3l5 13-5 14-5-14z')))+p('M24 0l5 14-5 14-5-14z',c)+p('M24 22l10 9-4 14H18l-4-14z')+eyes(17,31,glow,.8),
  beam:({glow,deep}) => both(p('M14 14L7 1l13 8z'))+o(24,27,18)+p('M24 13c7 8 7 20 0 28-7-8-7-20 0-28z',deep)+p('M24 17c3 6 3 14 0 20-3-6-3-14 0-20z',glow),
  swarm:({dim}) => both(p('M23 24C16 8 6 7-1 14c6 2 8 8 8 14 6-3 11-1 14 6z'))+p('M24 13l6 9-6 17-6-17z',dim),
  dasher:({glow,dim}) => p('M45 26L25 11 4 7l9 17z')+p('M45 26L13 24 4 40l23-3z',dim)+p('M25 18l9 5-1 1.5-9-2.5z',glow),
  frost:({glow,deep}) => p(star(6,23,11))+o(24,24,8.5,deep)+eyes(17,21.5,glow,.9),
  fuse:({glow,dim}) => l('M24 14V7',dim,4)+p('M24-1l3 4.5-3 4.5-3-4.5z',glow)+o(24,29,17)+eyes(14,26,glow),
  shield:({glow,dim}) => p('M14 14c0-17 20-17 20 0z',dim)+p('M17 6.5h14v3H17z',glow)+p('M5 14l19-4 19 4v12c0 11-8 17-19 21C13 43 5 37 5 26z'),
  miner:({glow,c}) => both(p('M10 26L5 12l13 8z',c))+p('M20 20l4-15 4 15z',c)+p('M3 42c0-15 9-24 21-24s21 9 21 24z')+eyes(13,29,glow),
  thief:({glow,deep}) => p('M24 3c12 0 17 12 17 25l3 18H4l3-18C7 15 12 3 24 3z')+p('M14 25c0-9 4-13 10-13s10 4 10 13-4 9-10 9-10 0-10-9z',deep)+eyes(16.5,22,glow,.8)+o(38,38,6.5,'#ffd257'),
  whirl:({glow,deep}) => [0,90,180,270].map(a => turn(a,24,24,p('M24 24C13 19 12 5 25 0c-3 8 3 12 6 18z'))).join('')+o(24,24,8,deep)+o(24,24,3.6,glow),
  cannon:({glow,dim}) => p('M14 31L28 3l15 7-13 27z')+p('M28 3l15 7-2 4.5-15-7z',dim)+p('M5 46l5-17h28l5 17z')+eyes(15,35,glow),
  healer:({glow}) => p('M15 4h18l11 11v18L33 44H15L4 33V15z')+p('M20 12h8v8h8v8h-8v8h-8v-8h-8v-8h8z',glow),
  splitter:({glow}) => both(p('M22 5C8 5 2 18 2 30c0 10 8 14 20 14z'))+eyes(10,23,glow),
  boomer:({glow,c}) => p('M13 20h22l5 26H8z')+l('M4 23C6 4 42 4 44 23',c,7)+eyes(16,27,glow,.9),
  poison:({glow,deep}) => `<ellipse cx="24" cy="42" rx="23" ry="5" fill="${deep}"/>`+p('M24 1c7 13 16 20 16 30 0 8-7 13-16 13S8 39 8 31C8 21 17 14 24 1z')+eyes(14,28,glow),
  grabber:({glow,c}) => o(18,32,14)+p('M25 24C18 8 32-2 47 5c-9 2-13 7-12 14z',c)+p('M29 30c11 3 19-3 19-14-5 5-10 7-15 5z',c)+`<g transform="translate(-7.5 0)">${eyes(16.5,31,glow,.85)}</g>`,
  drummer:({glow,c,dim}) => both(l('M18 13L8 2',dim,3.6))+p('M6 17h36v21l-6 7H12l-6-7z')+`<ellipse cx="24" cy="17" rx="18" ry="6" fill="${c}"/>`+eyes(14,29,glow),
  seeker:({glow,deep,c}) => both(o(4,27,5,c))+both(p('M14 15L11 4l10 6z'))+o(24,27,16)+o(24,27,9,deep)+o(24,27,4.5,glow),
  twins:({glow,deep}) => p('M18 9l6-10 6 10z')+o(24,27,19)+o(24,27,9.5,deep)+l('M18 27h12',glow,3.4),
  digger:({glow,c}) => p('M7 46C5 25 12 9 24 9s19 16 17 37z')+both(p('M11 32L0 45l6-1 1 3 4-3 3 3 4-12z',c))+p('M20 28h8l-4 9z',glow)+eyes(14,19,glow,.9),
  sniper:({glow,deep}) => p('M24-1l13 25 3 22H8l3-22z')+p('M24 13l7 9-7 6-7-6z',deep)+o(24,21,2.8,glow)+p('M-2 33h41l9 1.5v2L39 38H-2z','#8f98bd'),
  crystal:({glow,dim}) => p('M4 30l5-13 6 10-2 14z',dim)+p('M44 30l-5-13-6 10 2 14z',dim)+p('M24-1l12 15-4 27-8 7-8-7-4-27z')+l('M24 17v12',glow,3.4),
  beetle:({glow,deep}) => p('M20 10l4-11 4 11z')+p('M3 40c0-22 8-32 21-32s21 10 21 32z')+l('M24 9v31',deep,2)+eyes(10,30,glow),
  summoner:({glow,deep,c}) => l('M24 1a23 23 0 1 0 .1 0',mix(c,night,.35),1.8)+both(p('M14 17L4 1l16 9z',c))+p('M24 8c9 0 13 8 13 17l5 21H6l5-21C11 16 15 8 24 8z')+p('M15 24c0-7 4-10 9-10s9 3 9 10-4 8-9 8-9-1-9-8z',deep)+eyes(17,21,glow,.8),
  ghost:({deep}) => p('M24 3c12 0 17 9 17 21v22l-6-6-5 6-6-6-6 6-5-6-6 6V24C7 12 12 3 24 3z')+eyes(14,20,deep,1.1),
  hound:({glow}) => p('M5 1l13 11h12L43 1l-3 22-10 20-6 4-6-4L8 23z')+eyes(12,21,glow,1.1),
  weaver:({glow,deep}) => l('M3 7l42 34M45 7L3 41',mix(glow,night,.35),1.5)+p('M24 1l11 23-11 23-11-23z')+l('M18 17h12M16 24h16M18 31h12',deep,2),
  crow:({glow,dim}) => both(p('M23 20C17 6 7 4-3 11c7 2 9 9 9 16 5-3 10 0 13 7z'))+p('M24 7l8 10-3 18-5 11-5-11-3-18z',dim)+p('M20.5 23h7L24 32z',glow)+eyes(16.5,16,glow,.7),
  warden:({glow,c}) => `<circle cx="24" cy="25" r="23" fill="none" stroke="${mix(c,night,.25)}" stroke-width="2" stroke-dasharray="24 12"/>`+p('M15 6h18l5 9v22l-7 8H17l-7-8V15z')+p('M15 16h18v4.5h-6.6V33h-4.8V20.5H15z',glow),
  storm:({c}) => p('M11 33C0 33-1 20 8 17 9 3 26 0 32 11c10-2 17 4 15 13-1 6-5 9-11 9z','url(#b)')+p('M27 19L13 37h10l-3 12 16-19H26l5-11z',c),
  tower:({dim}) => both(p('M-1 15H9v7H-1z',dim))+p('M9 46l4-17h22l4 17z',dim)+p('M13 6h22l5 6v14l-5 5H13l-5-5V12z')+o(24,18.5,6,'#2a1022')+o(24,18.5,3.8,'#ff6a78'),
  clocker:({glow,dim}) => p('M10 6h28L27 24l11 18H10l11-18z',mix(dim,night,.35))+p('M24 25l9 17H15z')+p('M7 0h34v7H7zM7 41h34v7H7z')+eyes(15,11,glow,.95),
  giant:({glow,dim}) => both(p('M1 27h10l3 4v10l-3 5H1l-4-5V31z',dim))+p('M12 13h24l9 11-3 22H6L3 24z')+p('M17 5h14l3 5v10H14V10z',dim)+eyes(16.5,11,glow,.85),
  juggler:({glow,dim}) => both(p('M13 20C12 8 5 6-1 11 1-1 15-2 20 10z'))+p('M17 18l7-19 7 19z',dim)+p('M12 18h24l-3 18-9 11-9-11z')+eyes(15.5,24,glow,.95),

  // --- Their helpers --------------------------------------------------------------------------------
  imp:({glow}) => both(p('M13 14L6 0l15 9z'))+o(24,26,18)+eyes(13,22,glow,1.2),
  egg:({glow}) => p('M24 2c11 0 18 15 18 27 0 11-8 17-18 17S6 40 6 29C6 17 13 2 24 2z')+l('M8 28l7 4 5-6 6 7 6-6 7 4',glow,2.2),
  doll:({c}) => both(l('M14-3v31',mix(c,night,.3),1.2))+o(24,14,9.5)+p('M15 25h18l6 20H9z'),

  // --- Bosses ---------------------------------------------------------------------------------------
  nova:({glow,c,deep}) => p(star(8,25,13),mix(c,night,.3))+p(star(4,25,10))+o(24,24,8,deep)+eyes(17.5,21.5,glow,.85),
  crown:({glow,dim,deep}) => p('M3 39V9l11 11L24 1l10 19L45 9v30z')+p('M3 39h42v7H3z',dim)+o(24,28,7.5,deep)+p('M24 22c2.6 4 2.6 8 0 12-2.6-4-2.6-8 0-12z',glow),
  brood:({glow,c,dim}) => both(l('M13 26L2 15M11 33H-1M14 40L4 48',dim,3.2))+`<ellipse cx="24" cy="32" rx="16" ry="15" fill="url(#a)"/>`+o(24,12,9,dim)+eyes(17,10,glow,.85)+o(24,27,2.8,c)+o(18,35,2.8,c)+o(30,35,2.8,c),
  winter:({deep,glow}) => p('M5 24L1 2l13 11L24-3l10 16L47 2l-4 22z')+p('M11 24h26l-4 15-9 9-9-9z',mix(glow,night,.12))+eyes(15,27,deep,1.05),
  drake:({glow,dim}) => both(p('M12 24L-2 20l8 8-5 8 15-2z',dim))+both(p('M14 13L4-3l17 9z',dim))+p('M24 48l-7-15-8-9 4-12 11-4 11 4 4 12-8 9z')+eyes(13,20,glow,1.1),
  stone:({glow,dim}) => p('M3 22l7-15 15-6 15 7 6 17-6 17-15 6-16-3-6-11z')+l('M24 2l-3 11 6 5M40 39l-8-5-6 6M7 34l7-2',mix(dim,night,.45),2.2)+eyes(13,22,glow,1.15),
  clock:({glow,deep,dim}) => Array.from({length:8},(_, i) => turn(i*45,24,24,p('M20-2h8l1 9H19z',dim))).join('')+o(24,24,20)+o(24,24,14,deep)+l('M24 24V13M24 24l8 5',glow,3)+o(24,24,2.6,glow),
  kraken:({glow,dim}) => both(p('M8 30L-2 48l9-5zM15 34l-5 15 7-7z',dim))+p('M20 36h8l-4 13z',dim)+p('M24-1c15 0 21 11 19 23-1 7-4 10-6 15H11c-2-5-5-8-6-15C3 10 9-1 24-1z')+eyes(12,19,glow,1.25),
  puppeteer:({glow,dim,deep,c}) => both(l('M4 20v18',mix(c,night,.25),1.3)+p('M4 36l3 5-3 5-3-5z',c))+p('M13 14C13-3 35-3 35 14z',dim)+p('M1 14h46l-4 5H5z')+p('M13 21h22l-3 17-8 9-8-9z',mix(glow,night,.1))+eyes(15.5,25,deep,1.05),
  sun:({deep,c}) => Array.from({length:12},(_, i) => turn(i*30,24,24,p('M20 10h8l-4-13z',mix(c,night,i%2 ? .3 : .08)))).join('')+o(24,24,16)+eyes(14.5,20,deep,1.15),
  moon:({deep}) => p('M34 1C15 2 5 13 5 25s10 21 29 22c-9-5-14-13-14-22S25 6 34 1z')+p('M9 23l8 3v2.6l-7-2z',deep),
  shadow:() => archer('#1b1830','#2f2a52','#ff6d86','#4b3f7a','#ff6d86'),
  // A zero with its stroke through it
  zero:({glow,c}) => p('M45-3.8L38.6 10.7 14.8 42.1 3 51.8 9.4 37.3 33.2 5.9z',glow)+p('M32.7.4A20 26 0 0 0 6.1 35.6L11.4 28.6A13 19 0 0 1 28.4 6.1z',c)+p('M15.3 47.6A20 26 0 0 0 41.9 12.4L36.6 19.4A13 19 0 0 1 19.6 41.9z',mix(c,night,.27))+
    `<ellipse cx="24" cy="24" rx="10.4" ry="16" fill="${night}"/>`+eyes(16.8,20,glow,.85)
}
shapes.echo = shapes.shadow
// The boss that has defeated you once carries a scar from that fight. Where it lies on each of them:
const scars = {nova:[29,23],crown:[24,28],brood:[29,12],clock:[24,24],drake:[32,22],winter:[30,29],puppeteer:[30,27],kraken:[33,22],stone:[32,25],sun:[31,23],moon:[13,24]}
const scar = ([x,y]) => [[x,y,1],[x+5.2,y+1.5,.62]].map(([x,y,k]) => { // two cuts side by side
  const d = `M${x+5*k} ${y-12*k}l${-3*k} ${13.5*k} ${-7*k} ${10.5*k} ${3*k} ${-13.5*k}z`
  return `<path d="${d}" fill="#ff3b55" stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>`
}).join('')
// The hero: a hooded archer. lit and dim: his cloak from both sides
function archer(dim, lit, eye, scarf, bow) {
  return p('M8 46c-1-15 4-22 16-22s17 7 16 22z',scarf)+p('M17 28h14l2 18H15z',dim)+side('M17 28h7v18h-9z',lit)+
    p('M11 20C10 8 16 1 24 1s14 7 13 19c-1 7-6 11-13 11s-12-4-13-11z',dim)+side('M24 1c-8 0-14 7-13 19 1 7 6 11 13 11z',lit)+
    p('M15 18c4-5 14-5 18 0 0 6-4 9-9 9s-9-3-9-9z','#141330')+eyes(16.5,18,eye,.95)+l('M39 24c6 5 6 15 0 20',bow,2.8)+l('M39 24v20','#ffffff',.9)
}

// The six figures you can play. Pale cloth and eyes that glow, so you never lose yourself in a crowd.
const face = '#141330'
const cast = {
  hunter:() => archer('#b9d3e6','#f1fbff','#5af4e1','#35c9b9','#ffd68a'),
  // Plate from head to foot and a shield as tall as the owner
  bulwark:() => p('M9 47c-1-12 2-20 15-21 13 1 16 9 15 21z','#8d95bf')+side('M24 26c-13 1-16 9-15 21h15z','#dfe5fb')+
    p('M12 26c1-5 6-7 12-7s11 2 12 7l-5 4H17z','#ffd68a')+p('M14 13C14-3 34-3 34 13v6c0 5-5 8-10 8s-10-3-10-8z','#98a1cd')+side('M24 1c-6 0-10 4-10 12v6c0 5 5 8 10 8z','#eef2ff')+p('M21.5-3h5L25.5 11h-3z','#ffd68a')+
    p('M15 13h18v4l-7 2v5h-4v-5l-7-2z',face)+eyes(16.5,12.8,'#5af4e1',.85)+p('M26 25l10-4 11 4v9c0 7-5 11-11 14-6-3-10-7-10-14z','#7d86b6')+side('M26 25l10-4v27c-6-3-10-7-10-14z','#c9d1f1')+p('M36 27l4 7-4 7-4-7z','#ffd68a'),
  // A wide robe and three signs that circle around the hand
  weaver:() => p('M7 47c2-14 7-21 17-21s15 7 17 21z','#a98bdc')+side('M24 26c-10 0-15 7-17 21h17z','#e9dcff')+p('M20 28h8l2 19H18z','#6d4fb0')+
    p('M10 21C10 8 15 3 22 2c5-4 12-3 14-1-4 1-5 2-5 4 5 3 7 9 7 16-1 7-7 10-14 10s-13-3-14-10z','#b196e2')+side('M24 31c-7 0-13-3-14-10C10 8 15 3 22 2z','#f3eaff')+
    p('M15 19c4-6 14-6 18 0 0 6-4 9-9 9s-9-3-9-9z',face)+eyes(16.5,19,'#ffb8f2',.95)+o(42,29,4.5,'#cf9bff')+o(42,29,2.2,'#ffffff')+p('M38 16l3-4 3 4-3 4z','#ffb8f2')+p('M46 40l2.5-3.5L51 40l-2.5 3.5z','#ffb8f2')+p('M36 42l2.5-3.5L41 42l-2.5 3.5z','#cf9bff'),
  // Slim, with a long ribbon of hair and a curved blade on each side
  dancer:() => p('M32 8c8-1 14 3 16 11-4-4-8-4-13-2z','#ff8fa6')+p('M35 14c7 1 11 6 11 13-3-5-7-7-12-7z','#e0677f')+
    p('M15 47l4-20h10l4 20-9-6z','#c9d9e8')+side('M15 47l4-20h5v14z','#ffffff')+p('M16 33h16l1 5-9 3-9-3z','#ff8fa6')+
    both(l('M15 30L8 34','#e9f3fb',3.5)+p('M9 32C0 32-4 39-2 48c2-6 6-9 12-11z','#d9f7ff'))+
    p('M13 17C13 7 18 2 24 2s11 5 11 15c0 7-5 11-11 11s-11-4-11-11z','#c97186')+side('M24 2c-6 0-11 5-11 15 0 7 5 11 11 11z','#ffb3c1')+p('M15 16c5-4 13-4 18 0l-1 7c-3 3-13 3-16 0z',face)+eyes(16.5,16.5,'#5af4e1',.95),
  // A hood like a shell, feelers, and a beetle that sits on the shoulder
  swarm:() => both(l('M19 6C17 0 13-3 8-2','#d8f29a',2.2)+o(8,-2,2.2,'#f1ffd0'))+p('M8 47c0-14 5-20 16-20s16 6 16 20z','#6fa06a')+side('M24 27C13 27 8 33 8 47h16z','#cfeeb4')+l('M24 30v17M13 38c7 3 15 3 22 0','#4a7350',1.8)+
    p('M10 21C9 9 15 3 24 3s15 6 14 18c-1 7-7 10-14 10s-13-3-14-10z','#7fb277')+side('M24 3C15 3 9 9 10 21c1 7 7 10 14 10z','#e4f9c8')+p('M15 19c4-5 14-5 18 0 0 6-4 9-9 9s-9-3-9-9z',face)+eyes(16.5,18.8,'#f1ff8a',.95)+
    p('M35 27c0-4 3-6 6-6s6 2 6 6-3 7-6 7-6-3-6-7z','#8a63d8')+side('M41 21v13c-3 0-6-3-6-7s3-6 6-6z','#c9a9ff')+o(41,20,2.6,'#efe4ff'),
  // A dial like a halo behind the head, hands of light, half of the face is a mask
  time:() => o(24,17,20,'#4b4170')+`<circle cx="24" cy="17" r="18.5" fill="none" stroke="#ffd98a" stroke-width="2.4"/>`+Array.from({length:12},(_, i) => turn(i*30,24,17,side('M23.2 0h1.6v3.6h-1.6z','#ffe9b8'))).join('')+
    p('M10 47c0-13 4-19 14-19s14 6 14 19z','#8f7fc9')+side('M24 28c-10 0-14 6-14 19h14z','#e4dbff')+p('M12 30l12 6 12-6-3 11-9 4-9-4z','#ffd98a')+
    p('M14 19C14 10 18 6 24 6s10 4 10 13c0 7-4 11-10 11s-10-4-10-11z',face)+side('M24 6c-6 0-10 4-10 13 0 7 4 11 10 11z','#f6f0ff')+p('M16.5 18l6 2.5v2l-5.5-1.5z','#5b3fae')+p('M31.5 18l-6 2.5v2l5.5-1.5z','#ffe08a')
}

// line: how thick the outline is, in parts of the drawing. The lines inside are thinner.
function figure(full, box = '-4 -4 56 56', line = 2.5) {
  const old = full.startsWith('scar:'), id = old ? full.slice(5) : full // with its scar
  const c = kinds[id]?.c ?? '#5af4e1', calm = mix(c,'#8288ad',.12)
  const tones = {c:calm,dim:mix(calm,night,.42),deep:mix(calm,night,.8),glow:mix(c,'#ffffff',.72)}
  const half = (name, a, b) => `<linearGradient id="${name}"><stop offset=".5" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/></linearGradient>`
  const parts = id.startsWith('hero') ? (cast[id.slice(5)] ?? cast.hunter)() : shapes[id](tones)
  const inside = `<defs>${half('a',mix(calm,night,.02),mix(calm,night,.27))}${half('b','#a19cc9','#7771a0')}</defs>${outline(parts,line)}${lines(parts,line*.6)}${old ? scar(scars[id]) : ''}`
  // Several of them can be on one page, so the names of their colours must differ.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" aria-hidden="true">${inside.replace(/(id="|url\(#)([ab])/g,`$1${full.replace(':','-')}-$2`)}</svg>`
}

Object.assign($out,{figure})
})
define('phase-shift/lore.js',($need, $out) => {
// Words for the file in the lobby: a riddle for every item, so that you can guess what fits, and a
// line about every enemy. None of the riddles says the name.
const rows = text => Object.fromEntries(text.trim().split('\n').map(l => { const [ids,de,en] = l.split('|'); return [ids,{de,en}] }))

const clues = rows(`
kurzklinge|Klein, scharf, der Anfang von allem|Small, sharp, the beginning of everything
funkenstein|Ein Stein, der knistert|A stone that crackles
flinkdolch|Schneller als das Auge|Faster than the eye
zielauge|Es blinzelt nie|It never blinks
blutzahn|Er beißt und trinkt|It bites and drinks
rotglas|Rot und voller Leben|Red and full of life
blechweste|Billig, aber besser als nichts am Leib|Cheap, but better than wearing nothing
moosperle|Grün und weich, sie wächst nach|Green and soft, it grows back
taktkugel|Sie tickt leise in der Hand|It ticks quietly in your hand
wanderschuhe|Damit fängt jede Reise an|Every journey starts with these
blutschwur|Ein Versprechen, das in den Adern brennt|A promise that burns in your veins
gierzahn|Er hat schon wieder Hunger|It is hungry again
bleikrone|Wer sie trägt, steht fest und kommt kaum vom Fleck|Whoever wears it stands firm and hardly moves
glassehne|Gespannt bis kurz vor dem Zerbrechen|Drawn until just before it breaks
stummbuch|Alle Seiten sind voll, aber niemand liest sie vor|Every page is full, but nobody reads it out
rastuhr|Sie tickt, als wäre sie auf der Flucht|It ticks as if it were on the run
henkersauge|Es sieht nur die eine Stelle am Hals|It only sees that one spot on the neck
ungeduld|Die Lunte brennt schon|The fuse is already lit
kernfresser|Er schnurrt nur, wenn der Napf voll ist|It only purrs when the bowl is full
koeder|Ein Licht im Dunkeln, und alle kommen|A light in the dark, and everyone comes
splitterherz|Es schlägt laut und schneidet dabei|It beats loudly and cuts as it does
einzelgaenger|Er isst immer allein|They always eat alone
sonnenklinge|Geschmiedet am hellsten Tag|Forged on the brightest day
dreifachsehne|Einmal ziehen, dreimal treffen|Draw once, hit three times
donnerfeder|Leicht wie ein Vogel, laut wie ein Gewitter|Light as a bird, loud as a storm
weitblick|Wer weit weg steht, sieht mehr|Those who stand far away see more
fernrohr|Es holt die Ferne ganz nah heran|It brings far things very close
koenigsdorn|Selbst Mächtige fürchten diesen Stich|Even the mighty fear this sting
drittschlag|Aller guten Dinge sind drei|Good things come in threes
glutklinge|Diese Schneide ist nie ganz kalt|This edge never cools down completely
blutmond|Er steht rot am Himmel|It hangs red in the sky
kreissaege|Rund, laut und nichts für Finger|Round, loud and bad for fingers
schlussstrich|Der letzte Strich unter jeder Rechnung|The last line under every bill
riesenfaeller|Je größer der Gegner, desto lieber|The bigger the enemy, the better
rostbrecher|Danach hält kein Panzer mehr|No armour holds after this
eisfaust|Ein sehr kalter Händedruck|A very cold handshake
siegeslauf|Wer gewinnt, läuft noch schneller|Winners run even faster
ehrgeiz|Es will immer noch mehr|It always wants more
pendelaxt|Sie schwingt hin und her|It swings back and forth
bohrbolzen|Er dreht sich durch alles hindurch|It spins its way through everything
zwillingsdolche|Zwei, die sich sehr ähnlich sehen|Two that look very much alike
stachelkette|Glied für Glied tut es weh|It hurts link by link
adlerauge|Von oben entgeht ihm nichts|Nothing escapes it from above
kopfgeldbrief|Ein Papier mit Siegel und einem Namen darauf|A paper with a seal and a name on it
schnellfeuergurt|Viel Nachschub, um die Hüfte getragen|Plenty of supplies, worn around the hips
wuchtring|Klein am Finger, schwer im Schlag|Small on the finger, heavy in the punch
blutvertrag|Mit der Hand unterschrieben, und nicht mit Tinte|Signed by hand, and not in ink
splitterpfeil|Er kommt an und wird zu vielen|It arrives and becomes many
magnetklinge|Eisen kommt ihr gern entgegen|Iron likes to come closer to it
messerfaecher|Er kühlt nicht, er schneidet|It does not cool you, it cuts
jagdhorn|Ein tiefer Ton, und das große Wild flieht|One deep note and the big game runs
hexenspitze|Man trägt sie auf dem Kopf und murmelt|You wear it on your head and mumble
echofunken|Was du rufst, blitzt zurück|What you call out flashes back
fiebermaske|Darunter wird es sehr heiß|It gets very hot underneath
reifzepter|Ein Stab mit weißem Hauch|A staff with a white breath
nachklang|Der Ton ist weg, und doch noch da|The sound is gone and still there
taktgeber|Er schlägt, und alle folgen|It beats and everyone follows
faecherlinse|Aus einem Strahl werden mehrere|One beam becomes several
wurfholz|Es findet immer nach Hause|It always finds its way home
jahresring|Innen erzählt er, wie alt er ist|Inside, it tells its age
sturmzeichen|Seefahrer lesen es am Himmel|Sailors read it in the sky
restglut|Das Feuer ist aus. Fast|The fire is out. Almost
nachtlaterne|Ein kleines Licht für dunkle Wege|A small light for dark paths
leerennadel|Sie näht nicht, sie bohrt Löcher ins Nichts|It does not sew, it pokes holes into nothing
zauberfaust|Zuschlagen und zaubern zugleich|Punching and casting at once
saugkerze|Ihre Flamme wärmt nur den, der sie hält|Its flame only warms the one who holds it
spiegelprisma|Licht geht weiß hinein und bunt heraus|Light goes in white and comes out colourful
sonnenuhr|Sie geht nie nach, aber nachts steht sie still|It is never slow, but it stops at night
giftflasche|Gut verkorkt und besser nicht probieren|Well corked and better left untasted
mondscherbe|Ein Stück ist nachts herabgefallen|A piece fell down one night
hagelkorn|Es fällt im Sommer und ist trotzdem kalt|It falls in summer and is cold anyway
tintenfass|Darin wohnen alle Wörter, die noch fehlen|All the words still missing live in there
seelenglas|Darin schwimmt etwas, das einmal jemand war|Something that used to be someone floats inside
stossstab|Ein Widder wohnt an seiner Spitze|A ram lives at its tip
doppelkerze|Zwei Flammen, ein Wachs|Two flames, one wax
blitzableiter|Er steht auf dem Dach und wartet|It stands on the roof and waits
runenstein|Ein altes Zeichen glimmt darin|An old sign glows in it
klangkristall|Tippe ihn an, und er singt|Tap it and it sings
nachtfalter|Er kann das Licht nicht in Ruhe lassen|It cannot leave the light alone
riesenherz|Es schlägt langsam und füllt die ganze Brust|It beats slowly and fills the whole chest
ofenpanzer|Wer ihn umarmt, verbrennt sich|Whoever hugs it gets burnt
igelpanzer|Rundherum spitz|Pointy all around
waldherz|Mitten zwischen den Bäumen klopft es|It knocks in the middle of the trees
blutharnisch|Eine rote Rüstung, die mitlebt|A red armour that lives along
letzte-linie|Bis hierher und nicht weiter|This far and no further
zweites-leben|Das Ende ist diesmal nur eine Pause|This time the end is only a break
schmerzspeicher|Er vergisst keinen einzigen Schlag|It never forgets a single blow
nebelschleier|Grau, feucht und undurchsichtig|Grey, damp and hard to see through
winteruhr|Bei Frost gehen ihre Zeiger langsamer|Its hands move slower in the frost
klangschale|Ein Schlag am Rand, dann Ruhe|One tap on the rim, then calm
seelenpumpe|Sie holt aus anderen, was dir fehlt|It takes from others what you lack
rammbock|Er klopft nicht an|It does not knock first
schuppenhaut|Früher trug sie jemand mit Flügeln|Someone with wings used to wear it
kugelfang|Geschosse enden hier|Shots end here
steinmantel|Schwerer Stoff, aus dem Berg geschnitten|Heavy cloth, cut from the mountain
ankerkette|Sie hält Schiffe und auch dich|It holds ships, and you too
turmschild|Hoch wie eine Burgmauer|High as a castle wall
blutegel|Er lebt im Teich und hat immer Durst|It lives in the pond and is always thirsty
bergkristall|Klar gewachsen, tief im Fels|Grown clear, deep in the rock
rachegeist|Er hat noch etwas zu klären|It still has something to settle
wurzelwerk|Es hält den Baum und trinkt im Dunkeln|It holds the tree and drinks in the dark
federkissen|Weich, und nachts ganz nah am Ohr|Soft, and close to your ear at night
eisenlunge|Sie atmet schwer und gibt nie auf|It breathes heavily and never gives up
schneckenhaus|Wer es trägt, ist immer daheim|Whoever wears it is always at home
gegengewicht|Es hängt auf der anderen Seite|It hangs on the other side
notanker|Der letzte Halt, wenn der Sturm gewinnt|The last hold when the storm is winning
windschuhe|Der Boden berührt sie kaum|The ground hardly touches them
klarschuhe|Durchsichtig und schnell wieder bereit|See-through and soon ready again
kampfschuhe|Geschnürt für den Ring|Laced up for the ring
eisenschuhe|Sie lassen sich von nichts bremsen|Nothing slows them down
funkenschuhe|Bei jedem Schritt knistert es|Every step crackles
goldzahn|Er glänzt, wenn jemand grinst|It shines when someone grins
sparschwein|Es frisst nur Kleingeld|It only eats small change
stammkarte|Damit kennt man dich beim Händler|The merchant knows you by it
stoppuhr|Ein Druck, und jede Sekunde zählt|One press and every second counts
weisse-weste|Noch kein einziger Fleck|Not a single stain yet
jagdguertel|Daran hängt die Beute|The prey hangs from it
thermoskanne|Hält warm bis zur nächsten Pause|Keeps warm until the next break
tauschmuenze|Hat zwei Seiten und wechselt gern den Besitzer|Has two sides and likes to change hands
lupe|Kleines wird groß|Small things become big
kernmagnet|Leuchtendes fliegt ihm zu|Glowing things fly towards it
wuerfelbecher|Schütteln, umdrehen, hoffen|Shake, turn over, hope
gluecksklee|Drei hätte jeder, dieses hat vier|Anyone has three, this one has four
kompass|Er weiß immer, wo Norden ist|It always knows where north is
siebenmeiler|Ein Schritt, und das Dorf ist weg|One step and the village is gone
notizbuch|Leere Seiten für alles, was du entdeckst|Empty pages for all you discover
feuerzeug|Klick, und es wird hell|Click and there is light
werkzeugtasche|Hammer, Zange und noch mehr|Hammer, pliers and more
startglocke|Sie läutet nur ganz am Anfang|It only rings at the very start
schatzkarte|Zehn Schritte nach links, dann graben|Ten steps to the left, then dig
schneekugel|Schütteln, und es ist Winter|Shake it and it is winter
duesenrucksack|Auf dem Rücken, und ab nach oben|On your back, and up you go
stille-sekunde|Ein Augenblick, in dem nichts geschieht|A moment in which nothing happens
eisatem|Ausatmen, und alles klirrt|Breathe out and everything clinks
prallschild|Es wirft zurück, was kommt|It throws back whatever comes
kettenblitz|Er springt vom einen zum nächsten|It jumps from one to the next
rueckspultaste|Jede Kassette kennt sie|Every tape knows it
doppelgaenger|Er sieht aus wie du, ist es aber nicht|Looks like you, but is not you
zeitlupe|Alles zieht sich wie Honig|Everything moves like honey
klingensprung|Erst fliegt der Stahl, dann du|First the steel flies, then you
windmauer|Unsichtbar, und doch kommt nichts durch|Invisible, and yet nothing gets through
fallenkiste|Vergraben und vergessen, bis es klickt|Buried and forgotten until it clicks
sternenregen|Wünsch dir schnell ganz viel|Quick, make many wishes
schwarzes-loch|Was hineinfällt, kommt nie zurück|What falls in never comes back
titanenform|Plötzlich bist du der Größte|Suddenly you are the biggest
horizontstrahl|Eine Linie aus Licht, von Rand zu Rand|A line of light from edge to edge
hakenwurf|Komm mal her|Come over here
feuerspur|Fußstapfen, die noch rauchen|Footprints that still smoke
heilkreis|Ein Fleck Boden, auf dem alles wieder gut wird|A patch of ground where all gets well
geschuetz|Drei Beine, ein Rohr, kein Schlaf|Three legs, one barrel, no sleep
schockwelle|Der Boden macht einen Satz nach außen|The ground leaps outwards
tarnkappe|Wer sie aufsetzt, ist weg|Whoever puts it on is gone
klingenwirbel|Sich drehen, bis keiner mehr steht|Spinning until nobody stands
zeitstopp|Alle Zeiger bleiben stehen|All the hands stand still
enterhaken|Seil dran, werfen, hinüberschwingen|Tie a rope, throw it, swing across
verwandlungsstab|Eben noch gefährlich, jetzt eine Kröte|Dangerous a moment ago, now a toad
meteor|Er war lange unterwegs und bremst nicht|It travelled far and does not brake
turmhoch|Von dort oben sieht alles klein aus|Everything looks small from up there
winzling|Schwer zu treffen, weil kaum zu sehen|Hard to hit because it is hardly there
krone-ohne-kratzer|Ihr Träger wurde nie berührt|Its owner was never touched
allesfresser|Er wird nie satt|It never gets enough
vier-seelen|Feuer, Wind, Fels und Wasser|Fire, wind, rock and water
sichelschnitt|Ein Bogen wie bei der Ernte|A curve like at harvest time
gewitterkrone|Ihr Träger herrscht über Wolken|Its owner rules the clouds
zeitzuender|Tick, tick, und erst dann|Tick, tick, and only then
kaefernest|Es krabbelt darin|Something is crawling inside
kreisklingen|Sie umrunden dich wie Monde|They circle you like moons
sternenspeer|Bis ans Ende des Himmels geworfen|Thrown to the end of the sky
zockerhand|Sie hält alle Karten und zittert nicht|It holds all the cards and does not shake
wundertuete|Niemand weiß, was drin ist|Nobody knows what is inside
phasenklinge|Hier, und zugleich ein Stück daneben|Here, and also a little beside it
glaskanone|Riesiger Knall, dünne Wand|Huge bang, thin wall
porzellanhaut|Vornehm blass und sehr zerbrechlich|Elegantly pale and very fragile
drachenherz|Es schlägt im Feuer weiter|It keeps beating in the fire
spiegelkoenig|Ein Herrscher, der alles zweimal tut|A ruler who does everything twice
zeitmaschine|Gestern liegt gleich um die Ecke|Yesterday is just around the corner
nachthimmel|Eine Kugel voller ferner Lichter|A ball full of distant lights
blutkelch|Ein Becher, der nie leer wird|A cup that never runs dry
goldene-hand|Was sie berührt, wird wertvoll|What it touches becomes precious
kernreaktor|In seiner Mitte leuchtet reine Kraft|Pure power glows at its centre
weltenkette|Ganze Planeten, aufgereiht wie Perlen|Whole planets threaded like beads
kriegstrommel|Ihr Dröhnen macht allen Mut|Its booming gives everyone courage
federleicht|Der Wind trägt dich fort|The wind carries you away
eiszeit|Als die Mammuts noch lebten|When mammoths still lived
phoenixfeder|Aus der Asche steht sie wieder auf|It rises again from the ashes
alchemistenkoffer|Bunte Fläschchen, sorgfältig sortiert|Colourful little bottles, carefully sorted
sammlerkrone|Nur wer alles hat, darf sie tragen|Only those who have it all may wear it
dauerfeuer|Es hört einfach nicht auf|It simply does not stop
chaoswuerfel|Jede Seite zeigt etwas anderes|Every side shows something else
gluecksrad|Es dreht sich, und alle halten den Atem an|It spins and everyone holds their breath
uhrwerkherz|Zahnräder statt Adern|Cogs instead of veins
schattenkrone|Die Besiegten gehorchen ihr|The defeated obey it
waage|Zwei Schalen, die sich einigen|Two pans that agree with each other
gegenbild|Hebst du links die Hand, hebt es sie rechts|You raise your left hand, it raises its right
kieselstein|Er passt genau in die Hand und nervt im Schuh|It fits right in your hand and annoys you in a shoe
gummiband|Zieh daran, und es will sofort zurück|Pull it and it wants to go right back
murmel|Rund, bunt und immer unterwegs|Round, colourful and always on the move
papierflieger|Ein gefaltetes Blatt mit großen Plänen|A folded sheet with big plans
briefmarke|Klein, gezackt, und Sammler werden nervös|Small, jagged, and collectors get nervous
streichholz|Einmal reiben, dann wird es hell|One strike and it gets bright
kaugummi|Süß im Mund, lästig am Schuh|Sweet in your mouth, annoying on your shoe
kreide|Weiß an den Fingern, weiß am Boden|White on your fingers, white on the ground
trillerpfeife|Ein Ton, und alle bleiben stehen|One sound and everyone stands still
regenschirm|Er mag nur schlechtes Wetter|It only likes bad weather
windrad|Ohne Brise steht es still|Without a breeze it stands still
wuerfelzucker|Weiß, eckig und macht munter|White, square and it keeps you awake
kerzenstummel|Fast heruntergebrannt, aber noch hell|Almost burned down but still bright
seifenblase|Sie schillert, schwebt und platzt|It shimmers, floats and pops
stecknadel|Ein winziger Piks an der richtigen Stelle|A tiny prick in the right place
aufziehmaus|Ein Schlüssel im Rücken, und sie flitzt los|A key in its back and off it goes
zahnrad|Eins greift ins andere|One bites into the next
gluehwuermchen|Ein kleines Licht, das im Juni tanzt|A little light that dances in June
angelhaken|Krumm und sehr geduldig|Bent and very patient
wollknaeuel|Katzen lieben es, Füße nicht|Cats love it, feet do not
pflaster|Es klebt auf jedem aufgeschürften Knie|It sticks to every scraped knee
geflecktes-ei|Warm halten und abwarten|Keep it warm and wait
kohlestueck|Schwarz und unscheinbar, aber es hält viel aus|Black and plain, but it can take a lot
raupe|Sie frisst, kriecht und träumt vom Fliegen|It eats, crawls and dreams of flying
knospe|Noch ist sie zu|It is still closed
sandkorn|Eines von unendlich vielen|One of countless many
stempelkarte|Vier Abdrücke, und der fünfte lohnt sich|Four marks, and the fifth is worth it
abholschein|Bitte vorzeigen, liegt hinten bereit|Please show this, it is ready in the back
zwiebel|Wer sie aufschneidet, weint|Whoever cuts it open cries
eieruhr|Sie klingelt, wenn das Frühstück fertig ist|It rings when breakfast is ready
sandburg|Gebaut für einen Nachmittag, bis die Flut kommt|Built for one afternoon, until the tide comes
luftballon|Bloß nicht loslassen|Just do not let go
rubbellos|Mit einer Münze findest du es heraus|A coin will tell you
wetzstein|Er macht Stumpfes wieder gefährlich|It makes blunt things dangerous again
dampfkessel|Je länger man wartet, desto mehr zischt es|The longer you wait, the more it hisses
kettenhemd|Tausend Ringe auf den Schultern|A thousand rings on your shoulders
reiseapotheke|Eine kleine Tasche für große Wehwehchen|A small bag for big aches
rennfahne|Wenn sie fällt, treten alle aufs Gas|When it drops, everyone hits the gas
zielwasser|Ein Schluck, und die Hand zittert nicht mehr|One sip and your hand no longer shakes
sternenkern|Das Herz von etwas, das am Himmel verglüht ist|The heart of something that burned out in the sky
kronzacken|Drei Spitzen, die niemandem mehr gehören|Three points that belong to nobody any more
brutei|Es pocht darin, und nicht nur einmal|Something knocks inside, and more than once
stundenzeiger|Er geht immer im Kreis und kommt nie an|It always goes in circles and never arrives
drachenfluegel|Ein einziger Schlag, und der Himmel grollt|A single beat and the sky rumbles
eisblume|Sie wächst nur an kalten Fenstern|It only grows on cold windows
marionettenkreuz|Wer daran zieht, lässt andere tanzen|Whoever pulls it makes others dance
krakenarm|Acht davon hatte er, einer reicht|There were eight of them, one is enough
steinauge|Wer hineinblickt, rührt sich nicht mehr|Whoever looks into it does not move again
sonnenfinsternis|Mittags wird es plötzlich Nacht|At noon it suddenly turns to night
jungdrache|Noch klein, aber er hustet schon Rauch|Still small, but it already coughs smoke
druckdiamant|Das Härteste, was aus Dunkelheit werden kann|The hardest thing that darkness can become
kaiserfalter|Früher konnte er nur kriechen|It used to only crawl
vollbluete|Der Frühling in seiner ganzen Pracht|Spring in all its glory
perle|Geduld, Schicht um Schicht|Patience, layer by layer
heimkehrer|Wirf ihn weg, und er steht wieder vor der Tür|Throw it away and it is back at your door
fallamboss|Wer darunter steht, sollte nicht nach oben schauen|Whoever stands below should not look up
bowlingkugel|Drei Löcher, zehn Ziele|Three holes, ten targets
fadenkreuz|Zwei Striche treffen sich genau auf dir|Two lines meet right on you
dominostein|Einer fällt, und dann fallen alle|One falls and then they all fall
zielscheibe|Bunte Ringe, und alle wollen in die Mitte|Coloured rings, and everyone wants the middle
wechselklinge|Sie bleibt keinem lange treu|It is never loyal to anyone for long
steinschleuder|Eine Astgabel, ein Band und schlechte Absichten|A forked branch, a band and bad intentions
kerbholz|Für jeden ein Schnitt, und keiner wird vergessen|A cut for each, and none is forgotten
wackelkontakt|Mal geht es, mal nicht, mal viel zu gut|Sometimes it works, sometimes not, sometimes far too well
goldene-kugel|Sie glänzt, und es gibt nur eine davon|It shines, and there is only one of it
haftladung|Sie klebt, sie blinkt, und dann ist es zu spät|It sticks, it blinks, and then it is too late
zwischenruf|Er lässt niemanden ausreden|It lets nobody finish
kurbel|Bleib stehen und dreh, dann läuft alles andere|Stand still and turn, then everything else runs
muenzwurf|Kopf oder Zahl, sie fragt nicht zweimal|Heads or tails, it never asks twice
klammeraffe|Er springt dich an und lässt nicht mehr los|It jumps at you and never lets go
mahngebuehr|Wer zu spät kommt, zahlt drauf|Whoever is late pays extra
feuerwerk|Ein Zischen, ein Knall, und alle schauen nach oben|A hiss, a bang, and everyone looks up
sollbruchstelle|Genau hier soll es knacken|This is exactly where it should crack
abrisskugel|Sie grüßt jedes Haus nur einmal|It greets every house only once
football|Ein Ei, um das sich alle streiten|An egg that everyone fights over
wanderpokal|Er gehört immer nur dem Besten, und nur bis morgen|It belongs only to the best, and only until tomorrow
kaffeekanne|Schwarz, heiß und schuld daran, dass du wach bist|Black, hot and the reason you are awake
wetterhahn|Er sitzt auf dem Dach und weiß, was kommt|It sits on the roof and knows what is coming
radiergummi|Fehler verschwinden, und es bleiben nur Krümel|Mistakes disappear and only crumbs remain
wunschbrunnen|Wirf etwas hinein und verrate es keinem|Throw something in and tell nobody
lesezeichen|Es weiß noch, wo du aufgehört hast|It still knows where you stopped
buecherwurm|Er verschlingt jede Seite, und zwar wirklich|It devours every page, quite literally
thermoschock|Erst zu heiß, dann zu kalt, dann ein Knacken|First too hot, then too cold, then a crack
lavalampe|Bunte Blasen steigen auf und haben es nicht eilig|Colourful blobs rise and are in no hurry
notenblatt|Fünf Linien und lauter schwarze Punkte|Five lines and lots of black dots
sternbild|Verbinde die Punkte, aber schau dafür nach oben|Connect the dots, but look up to do it
flaschenpost|Jahrelang unterwegs, und niemand kennt den Absender|On its way for years, and nobody knows the sender
farbkasten|Zwölf Näpfe und ein Glas mit trübem Wasser|Twelve little pans and a glass of cloudy water
schreibmaschine|Sie klappert, und am Ende der Zeile macht sie pling|It clatters, and at the end of the line it goes ding
zylinderhut|Oben feierlich, innen wohnt jemand mit langen Ohren|Solemn on top, and someone with long ears lives inside
brennglas|Es sammelt die Sonne auf einem einzigen Punkt|It gathers the sun in a single spot
brieftaube|Sie findet immer nach Hause, auch mit Gepäck|It always finds its way home, even with luggage
kettenbrief|Schick ihn weiter, sonst passiert etwas|Pass it on, or something will happen
kondensator|Er sammelt still und gibt alles auf einmal zurück|It collects quietly and gives it all back at once
zugabe|Der Vorhang ist zu, aber alle klatschen weiter|The curtain is down, but everyone keeps clapping
aufklappbuch|Dreh die Seite um, und ein Haus steht vor dir|Turn the page and a house stands before you
taschenrechner|Er irrt sich nie, aber hier rundet er großzügig|It is never wrong, but here it rounds generously
taschenlampe|Unter der Decke liest es sich damit am besten|Best for reading under the blanket
bandsalat|Einmal falsch gespult, und die Kassette ist beleidigt|Wound the wrong way once, and the cassette is offended
airbag|Er wartet jahrelang und hat dann einen einzigen Auftritt|It waits for years and then has a single performance
stoppschild|Acht Ecken und ein Wort|Eight corners and one word
versicherungspolice|Viel Kleingedrucktes, aber es zahlt, wenn es wehtut|Lots of small print, but it pays when it hurts
vogelscheuche|Stroh im Hemd, und die Krähen fallen darauf herein|Straw in the shirt, and the crows fall for it
stehaufmaennchen|Stoß es um, und es lächelt dich wieder an|Knock it over and it smiles at you again
rueckendeckung|Von hinten kommt hier niemand|Nobody gets you from behind
rettungsring|Er hängt an der Reling und hofft auf Langeweile|It hangs on the railing and hopes for boredom
mosaik|Lauter Scherben, und zusammen sind sie schön|Nothing but shards, and together they are beautiful
fanghandschuh|Viel zu groß für eine Hand, genau richtig für einen Ball|Far too big for a hand, just right for a ball
hamsterbacken|Vorräte gehören nicht in den Schrank, sondern ins Gesicht|Supplies belong not in the cupboard but in the face
haaresbreite|Knapper geht es nicht|It can not get any closer
schuldschein|Heute gerettet, morgen pleite|Saved today, broke tomorrow
kuckucksuhr|Zu jeder vollen Stunde schaut jemand aus der Tür|Every full hour somebody looks out of the door
brummkreisel|Er steht nur, solange er sich dreht|It only stands as long as it turns
rucksack|Er trägt alles, und du trägst ihn|It carries everything, and you carry it
springteufel|Deckel zu heißt nicht, dass Ruhe ist|A closed lid does not mean it is quiet
gegenpol|Je näher du kommst, desto mehr schiebt er dich weg|The closer you get, the more it pushes you away
matroschka|In ihr steckt eine, und in der steckt noch eine|Inside her is another, and inside that one yet another
spinnennetz|Acht Beine haben es gebaut, und jetzt warten sie|Eight legs built it, and now they wait
rueckfahrkarte|Wer sie hat, darf sich verlaufen|Whoever has one may get lost
fernbedienung|Sie liegt immer unter dem Sofakissen|It is always under the sofa cushion
popcornmaschine|Erst Stille, dann ein Plopp, dann überall|First silence, then a pop, then everywhere
felsenwurf|Der Berg kommt zu dir, und zwar rollend|The mountain comes to you, and it is rolling
rochade|König und Turm tauschen die Plätze|King and rook change places
staubsauger|Laut, hungrig, und Katzen hassen ihn|Loud, hungry, and cats hate it
luftpost|Es hat keine Adresse, aber einen Fallschirm|It has no address but a parachute
regieklappe|Ein Klack, und alles geht noch einmal von vorn los|One clack and everything starts again
kartentrick|Such dir eine aus und zeig sie mir nicht|Pick one and do not show me
rote-karte|Ein Pfiff, ein Fingerzeig, und einer darf duschen gehen|A whistle, a pointed finger, and someone may go and shower
geisterzug|Er steht in keinem Fahrplan|It is in no timetable
flutwelle|Das Meer zieht sich zurück, und das ist kein gutes Zeichen|The sea pulls back, and that is not a good sign
wegweiser|Er zeigt die Richtung, aber nicht die richtige|It shows a direction, but not the right one
sofortbild|Kurz warten, dann taucht dein Gesicht auf|Wait a moment and your face appears
joker|Im Kartenspiel ist er alles und nichts|In a deck of cards it is everything and nothing
leihausweis|Vier Wochen, dann muss es zurück|Four weeks, then it has to go back
verstaerker|Dreh ihn auf, und die Nachbarn sind wach|Turn it up and the neighbours are awake
chamaeleon|Du siehst es erst, wenn es blinzelt|You only see it when it blinks
schachuhr|Zwei Zifferblätter, und nur eins davon läuft|Two dials, and only one of them runs
perpetuum-mobile|Einmal angestoßen, nie wieder still|Pushed once, never still again
glueckssieben|Drei davon nebeneinander, und es regnet Münzen|Three of them in a row and it rains coins
schneeballsystem|Erst ganz klein, dann größer als du|First tiny, then bigger than you
filmrolle|Vierundzwanzig Bilder in jeder Sekunde|Twenty-four pictures in every second
roter-knopf|Bitte nicht drücken|Please do not press
wunderlampe|Reib daran und überleg dir gut, was du sagst|Rub it and think carefully about what you say
regenbogen|Am Ende soll ein Topf voll Gold stehen|They say a pot of gold waits at the end
adventskalender|Vierundzwanzig Gründe, früh aufzustehen|Twenty-four reasons to get up early
testament|Es wird erst geöffnet, wenn du nicht mehr da bist|It is only opened once you are gone
fliegender-teppich|Er liegt nicht im Wohnzimmer, er schwebt darüber|It does not lie in the living room, it floats above it
generalschluessel|Keine Tür sagt nein zu ihm|No door says no to it
dreidbrille|Ein Auge rot, ein Auge blau, und alles springt dich an|One eye red, one eye blue, and everything jumps at you
kaugummiautomat|Eine Münze, einmal drehen, und die Farbe ist Glückssache|One coin, one turn, and the colour is pure luck
andenken|Es ist nichts wert, und du gibst es nie her|It is worth nothing and you will never give it away
`)

const about = rows(`
brawler|Kommt langsam auf dich zu und schlägt auf den Boden.|Walks up to you slowly and hits the ground.
jumper|Springt dorthin, wo du gerade stehst.|Jumps to where you are standing.
fan|Hält Abstand und schießt einen Fächer aus Kugeln.|Keeps away and shoots a fan of bullets.
beam|Lädt kurz auf und schießt dann quer über das Feld.|Charges for a moment, then shoots across the field.
swarm|Allein harmlos, aber nie allein.|Harmless alone, but never alone.
dasher|Zielt und rennt los. Tritt zur Seite.|Takes aim and charges. Step aside.
frost|Seine Eiskugeln machen dich langsam.|Its ice balls slow you down.
fuse|Rennt auf dich zu und explodiert.|Runs at you and explodes.
shield|Sein Schild fängt fast alles ab. Triff ihn von hinten.|Its shield stops almost everything. Hit it from behind.
miner|Wirft Bomben dorthin, wohin du ausweichen willst.|Drops bombs where you want to go.
thief|Stiehlt Punkte und flieht. Erwischst du ihn, bekommst du das Doppelte.|Steals points and runs. Catch it and you get twice as much.
whirl|Prallt von den Wänden ab und wird dabei schneller.|Bounces off the walls and gets faster.
cannon|Schießt über Felsen hinweg.|Shoots over rocks.
healer|Heilt die anderen. Besiege ihn zuerst.|Heals the others. Defeat it first.
splitter|Zerfällt in kleinere, wenn du ihn besiegst.|Falls apart into smaller ones when defeated.
boomer|Seine Bumerangs kommen zurück.|Its boomerangs come back.
poison|Hinterlässt eine giftige Spur.|Leaves a poisonous trail.
grabber|Zieht dich mit einem Haken zu sich.|Pulls you in with a hook.
drummer|Seine Schallringe haben eine Lücke. Geh hindurch.|Its rings of sound have a gap. Walk through it.
seeker|Seine Kugeln verfolgen dich eine Weile.|Its orbs follow you for a while.
twins|Zwischen den beiden brennt ein Strahl.|A beam burns between the two.
digger|Gräbt sich unter dir durch und sticht nach oben.|Digs below you and stabs upwards.
sniper|Zielt lange und trifft sehr hart.|Aims for a long time and hits very hard.
crystal|Dreht seine Strahlen wie ein Leuchtturm.|Turns its beams like a lighthouse.
beetle|Vorn gepanzert, hinten weich.|Armoured in front, soft at the back.
summoner|Ruft ständig neue Helfer.|Keeps calling new helpers.
imp|Klein, frech und immer zu mehreren.|Small, cheeky and always in groups.
ghost|Verschwindet und taucht hinter dir auf.|Vanishes and appears behind you.
hound|Jagt zu dritt, einer nach dem anderen.|Hunts in packs of three, one after the other.
weaver|Wirft Netze, in denen du kleben bleibst.|Throws webs that you get stuck in.
crow|Fliegt über dich hinweg und wirft Bomben ab.|Flies over you and drops bombs.
warden|Schützt andere, solange er lebt.|Protects others as long as it lives.
storm|Lässt Blitze in einer Reihe einschlagen.|Makes lightning strike in a row.
tower|Bewegt sich nie, schießt aber im Kreis.|Never moves but shoots in circles.
clocker|Seine Treffer kosten dich Abklingzeit.|Its hits cost you time on your abilities.
giant|Riesig und langsam. Bleib nicht vor ihm stehen.|Huge and slow. Do not stay in front of it.
juggler|Macht die Tricks aller anderen nach.|Copies the tricks of all the others.
nova|Ein Stern, der dich am Ende zu sich zieht.|A star that pulls you in at the end.
crown|Ihre Zacken lösen sich und jagen dich.|Its spikes come off and hunt you.
brood|Zerstöre die Eier, bevor sie schlüpfen.|Destroy the eggs before they hatch.
egg|Noch ist es ruhig darin.|It is still quiet inside.
clock|Lauf mit den Zeigern mit, nicht dagegen.|Walk with the hands, not against them.
drake|Kommt er herunter, ist deine Zeit gekommen.|When it comes down, your moment has come.
winter|In ihrem Ring aus Eis gibt es einen Ausgang.|There is one way out of her ring of ice.
puppeteer|Ohne seine Puppen ist er hilflos.|Helpless without the dolls.
doll|Tanzt, wie die Fäden es wollen.|Dances as the strings want it to.
kraken|Taucht ab und kommt unter dir hoch.|Dives and comes up below you.
stone|Vor seinem Blick schützt dich nur ein Felsen.|Only a rock protects you from its gaze.
sun|Fällt einer von beiden, wird der andere wütend.|If one of them falls, the other gets angry.
shadow|Kennt deine Q, deinen Flash und drei deiner Items.|Knows your Q, your Flash and three of your items.
echo|Eine blasse Kopie deines Schattens.|A pale copy of your shadow.
zero|Steht an zwei Orten zugleich. Auch sein Spiegelbild lässt sich treffen.|Stands in two places at once. You can hit its reflection as well.
`)

// What the file says about someone you have not met and can not simply meet
const riddles = rows(`
zero|Wellen kommen zu jedem, der läuft. Es kommt zu dem, der bleibt.|Waves come to everyone who runs. It comes to the one who stays.
`)

Object.assign($out,{clues,about,riddles})
})
define('phase-shift/ways.js',($need, $out) => {
// The rooms of the map. A fight is one wave with its own conditions, the others are stops on the way.
//
// m: factors for points, cores and enemies. The page turns them into a short list on its own.
// text: what else happens · on: works like the effect of an item, b is g.road
// end: after the wave, most of them leave something for the next shop in g.perk
// w: how often it comes, 1 is normal · from: first wave · room: no fight
let bounty,gems,hail,slide,thunder; $need('phase-shift/twists.js',m => { bounty = m.bounty; gems = m.gems; hail = m.hail; slide = m.slide; thunder = m.thunder })

const row = (id, icon, de, en, m, tde = '', ten = '', more) => ({id,icon,de,en,m,text:{de:tde,en:ten},on:{},...more})
const perk = more => g => { g.perk = {...g.perk,...more} }

const ways = [
  // --- Fights -----------------------------------------------------------------------------------------
  row('fight','sword','Kampf','Fight',{},'','',{w:7}),
  row('wild','star','Besondere Welle','Special Wave',{core:2},'','',{w:7,from:3,twist:1}),
  row('hunt','skull','Elitejagd','Elite Hunt',{elite:9,units:.85,core:1.5,life:1.05},'','',{w:3,from:6}),
  row('forge','core','Kernschmiede','Core Forge',{core:4,pts:.5}),
  row('vein','coin','Goldader','Gold Vein',{pts:1.7,core:.01},'Hier gibt es keine Kerne.','There are no cores here.'),
  row('quiet','leaf','Stiller Pfad','Quiet Path',{units:.7,hit:.8,pts:.75}),
  row('maw','skull','Der Schlund','The Maw',{hit:1.35,life:1.3,pts:1.6,core:2},'','',{from:8}),
  row('well','drop','Heilquell','Healing Well',{pts:.8},'Danach heilst du 25 % deiner Health.','Afterwards you heal 25% of your Health.',{end:g => g.heal(.25*g.hero.max)}),
  row('market','shop','Händlerstraße','Merchant Road',{units:1.2},'Im nächsten Shop ist alles 20 % billiger.','Everything is 20% cheaper in the next shop.',{end:perk({off:.2})}),
  row('dice','shop','Würfelbude','Dice Booth',{},'Im nächsten Shop würfelst du zweimal umsonst neu.','You reroll twice for free in the next shop.',{end:g => perk({free:(g.perk?.free || 0)+2})(g)}),
  row('caravan','shop','Karawane','Caravan',{life:1.1},'Der nächste Shop hat neun Karten statt sechs.','The next shop has nine cards instead of six.',{end:perk({cards:9})}),
  row('vault','gift','Schatzkammer','Treasure Vault',{life:1.5,hit:1.15},'Im nächsten Shop liegt ein Item umsonst.','One item is free in the next shop.',{w:.6,from:7,end:perk({item:true})}),
  row('prism','star','Prismenpfad','Prism Path',{life:1.6,hit:1.35,speed:1.1},'Nach dem nächsten Boss wählst du eins von drei prismatischen Items.','After the next boss you choose one of three prismatic items.',{w:.35,from:22,end:perk({prize:true})}),
  row('pass','bolt','Gewitterpass','Storm Pass',{pts:1.45},'Blitze schlagen dort ein, wo du stehst.','Lightning strikes where you stand.',{on:thunder,from:4}),
  row('comets','bolt','Kometenfeld','Comet Field',{core:3},'Brocken fallen vom Himmel, auch auf Gegner.','Chunks fall from the sky, on enemies too.',{on:hail,from:4}),
  row('valley','moon','Nachttal','Night Valley',{core:3,pts:1.15},'Du siehst nur, was in deiner Nähe ist.','You only see what is close to you.',{dark:true,from:6}),
  row('lake','drop','Eissee','Frozen Lake',{pts:1.4},'Du rutschst.','You slide.',{on:slide,from:4}),
  row('anvil','core','Amboss','Anvil',{units:1.35,life:1.1},'Im nächsten Shop wird ein zufälliges Item umsonst verbessert.','In the next shop a random item is upgraded for free.',{from:6,end:perk({anvil:true})}),
  row('arsenal','sword','Arsenal','Arsenal',{},'Du greifst 35 % schneller an. Fähigkeiten brauchen länger.','You attack 35% faster. Abilities take longer.',{on:{stat:v => { v.as += 35; v.ha -= 25 }}}),
  row('library','star','Bibliothek','Library',{},'+29 % Cooldown Reduction, aber ein Viertel weniger Attack Damage.','+29% Cooldown Reduction, but a quarter less Attack Damage.',{on:{stat:v => { v.ha += 40 },turn:v => { v.ad *= .75 }}}),
  row('fortress','shield','Festung','Fortress',{},'+45 Armor, aber du läufst 15 % langsamer.','+45 Armor, but you walk 15% slower.',{on:{stat:v => { v.ar += 45; v.ms -= 15 }}}),
  row('track','boot','Rennstrecke','Race Track',{pts:1.4},'Du läufst 20 % schneller. Die Tempo-Leiste auch.','You walk 20% faster. The pace bar does too.',{on:{stat:v => { v.ms += 20; v.tempo *= .7 }}}),
  row('giants','skull','Riesenland','Land of Giants',{units:.55,life:2,core:2},'','',{from:4}),
  row('ants','dice','Ameisenpfad','Ant Trail',{units:1.8,life:.55,hit:.8,crowd:1.25}),
  row('bridge','sword','Glasbrücke','Glass Bridge',{hit:1.5},'Du machst 50 % mehr Schaden.','You deal 50% more damage.',{on:{more:v => { v.dmg *= 1.5 }}}),
  row('dry','skull','Dürre','Drought',{pts:1.55,core:2},'Du kannst nicht heilen.','You cannot heal.',{on:{turn:v => { v.healing = 0 }}}),
  row('bound','boot','Gefesselt','Bound',{core:3},'Dein Flash geht nicht.','Your Flash does not work.',{on:{tick:g => { g.hero.cd.d = Math.max(g.hero.cd.d,.5) }}}),
  row('ridge','gift','Splittergrat','Shard Ridge',{hit:1.25,life:1.2},'Im nächsten Shop bekommst du einen Wertesplitter umsonst.','In the next shop you get a Value Shard for free.',{w:.7,from:7,end:perk({shard:true})}),
  row('alley','coin','Diebesgasse','Thieves’ Alley',{pts:1.15},'Ein Dieb mit voller Tasche schleicht herum. Fang ihn.','A thief with a full bag sneaks around. Catch him.',{on:{wave:g => { g.call('thief',{helper:true,extra:{loot:120+g.wave*9}}) }}}),
  row('poster','core','Steckbrief','Wanted Poster',{},'Ein Gegner ist stärker und trägt drei Kerne.','One enemy is stronger and carries three cores.',{on:bounty}),
  row('rift','clock','Zeitriss','Time Rift',{speed:.75,quick:1.3,life:1.35}),
  row('proud','star','Makellos','Flawless',{hit:1.4},'Ohne Treffer bekommst du 6 Kerne.','Without being hit you get 6 cores.',{end:g => { if (g.clean) g.core(6,g.hero.x,g.hero.y-30,true) }}),
  row('gather','core','Sammlerpfad','Collector’s Path',{pts:.85},'Vier Kerne liegen herum. Sammle sie ein, bevor sie verschwinden.','Four cores lie around. Collect them before they vanish.',{on:gems(4)}),
  row('rival','skull','Kampfansage','Challenge',{pts:1.2},'Der nächste Boss hält 50 % mehr aus und gibt 10 Kerne extra.','The next boss is 50% tougher and gives 10 extra cores.',{from:7,end:perk({rival:true})}),
  row('short','boot','Abkürzung','Shortcut',{units:.35,pts:.8}),
  row('pawn','shop','Pfandhaus','Pawnshop',{pts:1.1},'Im nächsten Shop bekommst du beim Verkaufen den vollen Preis.','In the next shop you sell for the full price.',{end:perk({full:true})}),
  row('bar','drop','Saftbar','Juice Bar',{pts:.9},'Kraft-, Lebens- und Temposaft wirken hier umsonst.','Power, life and haste juice work here for free.',{on:{stat:v => { v.ha += 20; v.ms += 8 },more:v => { v.dmg *= 1.15; v.hp *= 1.25 }}}),
  row('echo','bolt','Echokammer','Echo Chamber',{life:1.12},'Jedes Q hallt mit halber Kraft nach.','Every Q echoes with half its power.',{on:{cast:(g, b, key) => { if (key==='q') g.echoQ(.5,.3) }}}),
  row('hatch','leaf','Brutstätte','Hatchery',{life:1.15},'Aus jedem dritten Kill schlüpft ein Käfer, der dir hilft.','Every third kill hatches a beetle that helps you.',{on:{kill:(g, o, b) => { b.n = ((b.n || 0)+1)%3; if (!b.n) g.bug(o.x,o.y,1.6,6) }}}),
  row('duel','sword','Duell','Duel',{units:.42,elite:99,life:1.25,core:2},'','',{from:9}),

  // --- Stops, there is no wave ------------------------------------------------------------------------
  row('rest','fire','Rastplatz','Camp',{},'Heilen, stärker werden oder ein Item verbessern.','Heal, grow stronger or upgrade an item.',{w:4,room:true}),
  row('chest','gift','Schatztruhe','Treasure Chest',{},'Such dir eins von drei Dingen aus.','Choose one of three things.',{w:2.6,room:true}),
  row('trader','shop','Händler','Merchant',{},'Ein Shop mitten auf dem Weg.','A shop in the middle of the way.',{w:2,room:true}),
  row('smith','core','Schmied','Blacksmith',{},'Ein Item deiner Wahl wird umsonst verbessert.','An item of your choice is upgraded for free.',{w:2,room:true}),
  row('ask','ask','Ungewiss','Unknown',{},'Niemand weiß, was hier wartet.','Nobody knows what waits here.',{w:6,room:true})
]
const wayOf = Object.fromEntries(ways.map(w => [w.id,w]))

Object.assign($out,{ways,wayOf})
})
define('phase-shift/map.js',($need, $out) => {
// The map: one for every 20 waves. Rooms are joined by paths that split and meet again. Every fifth
// row holds the bosses, each at the end of its own branch.
//
// g.board: {act, at, been, nodes}. A room is {row, lane, kind, twist, boss, to}, to are the next ones.
let openRoom; $need('phase-shift/rooms.js',m => { openRoom = m.openRoom })
let newTwist; $need('phase-shift/twists.js',m => { newTwist = m.newTwist })
let wayOf,ways; $need('phase-shift/ways.js',m => { wayOf = m.wayOf; ways = m.ways })
let worthOf; $need('phase-shift/items.js',m => { worthOf = m.worthOf })

const lanes = 5, rows = 20
const last = 100

function drawMap(g, act) {
  const nodes = [], {random} = g, find = (row, lane) => nodes.findIndex(n => n.row===row && n.lane===lane)
  const put = (row, lane, more) => { let i = find(row,lane); if (i<0) i = nodes.push({row,lane,to:[],...more})-1; return i }
  const join = (a, b) => { if (!nodes[a].to.includes(b)) nodes[a].to.push(b) }
  const pick = list => list[Math.floor(random()*list.length)]
  let bosses = []
  for (let part = 0; part<rows/5; part++) {
    const base = part*5, end = part===rows/5-1
    // Where the paths of this part start: three at the beginning, later two behind every boss
    const starts = bosses.length ? bosses.flatMap(b => { const l = nodes[b].lane; return (l<2 ? [[0,1],[0,2],[1,2]] : l>2 ? [[3,4],[2,4],[2,3]] : [[1,3],[0,3],[1,4]])[Math.floor(random()*3)].map(lane => ({lane,from:b})) })
      : [{lane:pick([0,1])},{lane:2},{lane:pick([3,4])}]
    if (starts.length<4) starts.push({...pick(starts)})
    const steps = [] // no two paths may cross
    for (const s of starts) {
      let lane = s.lane, at = put(base+1,lane)
      if (s.from!==undefined) join(s.from,at)
      for (let r = 2; r<5; r++) {
        let to = Math.max(0,Math.min(lanes-1,lane+pick([-1,0,1])))
        if (steps.some(q => q[0]===r && q[1]===to && q[2]===lane && to!==lane)) to = lane
        steps.push([r,lane,to])
        const next = put(base+r,to)
        join(at,next)
        at = next
        lane = to
      }
    }
    // The bosses of this part. The one that has defeated you waits in one of the rooms, so there is a way around it.
    const before = nodes.map((n, i) => i).filter(i => nodes[i].row===base+4), wave = (act-1)*rows+base+5
    bosses = []
    const doors = end ? [2] : [1,3], names = doors.map(() => { if (wave===last) return 'shadow'; const id = g.order1.shift(); g.order1.push(id); return id })
    const own = names.indexOf(g.nemesis?.id), foe = !g.nemesis || wave<g.nemesis.wave || wave===last ? -1 : own<0 ? Math.floor(random()*doors.length) : own
    for (const [door,lane] of doors.entries()) {
      let from = before.filter(i => end || (lane<2 ? nodes[i].lane<=2 : nodes[i].lane>=2))
      if (!from.length) from = [before.sort((a, b) => Math.abs(nodes[a].lane-lane)-Math.abs(nodes[b].lane-lane))[0]]
      const b = put(base+5,lane,{kind:'boss',boss:names[door],...door===foe && {nemesis:true}})
      from.forEach(i => join(i,b))
      bosses.push(b)
    }
  }
  // What is in the rooms. Rooms with the same way in differ, and there is never a stop after a stop.
  for (const [i,n] of nodes.map((n, i) => [i,n]).sort((a, b) => a[1].row-b[1].row)) {
    if (n.boss) continue
    const wave = (act-1)*rows+n.row, step = n.row%5, from = nodes.filter(x => x.to.includes(i))
    const beside = new Set(from.flatMap(x => x.to.map(k => nodes[k].kind)))
    const stop = step>2 && !from.some(x => wayOf[x.kind]?.room) && random()<(step===3 ? .4 : .5)
    const open = ways.filter(w => !w.room===!stop && !beside.has(w.id) && !g.locked.has('way:'+w.id) && (w.from ?? 1)<=wave && !(w.id==='prism' && n.row>14) && !(w.id==='smith' && wave<8))
    let x = random()*open.reduce((s, w) => s+(w.w ?? 1),0)
    n.kind = (open.find(w => (x -= w.w ?? 1)<=0) ?? open[0]).id
    if (n.kind==='wild') { const t = newTwist(g,Math.max(4,wave)); if (t) n.twist = t.id; else n.kind = 'fight' }
  }
  g.board = {act,at:-1,been:[],nodes}
}

// Someone nobody has invited can wait at the end of the second, third or fourth map, once in a run.
// g.called: 0 not yet, 1 it waits, 2 you have met it. What calls it is in cleared() in game.js.
const uninvited = (g, n) => g.called===1 && n.row===rows && g.board.act>1 && g.board.act<last/rows
// Who waits in the room of a boss
const bossOf = (g, n) => uninvited(g,n) ? 'zero' : n.nemesis && g.nemesis ? g.nemesis.id : n.boss

// The part of the map you can see: from the bosses you have just passed to the next ones, and not further
function sight(board) {
  const row = board.nodes[board.at]?.row ?? 0, from = Math.floor(row/5)*5
  return {row,from,to:from+5}
}
// The rooms you can go to next
function choices(g) {
  const {at,nodes} = g.board
  if (at<0) return nodes.map((n, i) => i).filter(i => nodes[i].row===1)
  const here = nodes[at], next = [...here.to]
  const wide = worthOf(g,'fliegender-teppich') ? lanes : worthOf(g,'kompass')
  if (wide) nodes.forEach((n, i) => { if (n.row===here.row+1 && Math.abs(n.lane-here.lane)<=wide && !next.includes(i)) next.push(i) })
  return next.sort((a, b) => nodes[a].lane-nodes[b].lane)
}
// Enter a room: a fight starts, a stop opens.
function go(g, i) {
  if (!choices(g).includes(i)) return false
  const n = g.board.nodes[i], w = wayOf[n.kind] ?? null
  g.board.at = i
  g.board.been.push(i)
  g.way = w
  g.road = {}
  if (w) { g.met.ways.add(w.id); g.count('ways') }
  g.wave = (g.board.act-1)*rows+n.row-1
  if (!w?.room) { g.next(); return true }
  g.wave++
  g.twist = null
  g.count('rooms')
  g.refresh()
  openRoom(g)
  return true
}
// After a wave, a shop or a stop: a new map if this one is done, straight on if there is only one way.
function onward(g) {
  if (!g.board || g.board.nodes[g.board.at]?.row===rows) drawMap(g,Math.floor(g.wave/rows)+1)
  const list = choices(g)
  if (list.length===1) return go(g,list[0])
  g.state = 'map'
}

Object.assign($out,{lanes,drawMap,uninvited,bossOf,sight,choices,go,onward,rows})
})
define('phase-shift/places.js',($need, $out) => {
// The five places of a run, one for each map: a calm colour for the ground and stones of its own.
// glow: the middle of the field · edge: around it · grid: the fine lines · map: the ground of the map
let ink; $need('phase-shift/ink.js',m => { ink = m.ink })
let TAU; $need('phase-shift/math.js',m => { TAU = m.TAU })

// --- Stones. All points are in sizes of the stone: 0 0 is where it stands, -1 is one radius up. ---

// A crystal with a bright and a dark side
const crystal = (put, [light,dark], u, v, w, h, lean) => {
  const tip = [u+lean,v-h], edge = [[u+w*.1,v+w*.35],[u+w*.15+lean*.6,v-h*.5]]
  put([[u-w,v],[u-w+lean*.7,v-h*.66],tip,edge[1],edge[0]],light)
  put([tip,[u+w+lean*.7,v-h*.58],[u+w,v-.03],...edge],dark)
}
// A column with six sides
const column = (put, [left,front,right,top], u, v, w, h) => {
  const q = w*.42, s = w*.52
  put([[u-w,v-h],[u-s,v-h+q],[u-s,v+q],[u-w,v]],left)
  put([[u-s,v-h+q],[u+s,v-h+q],[u+s,v+q],[u-s,v+q]],front)
  put([[u+s,v-h+q],[u+w,v-h],[u+w,v],[u+s,v+q]],right)
  put([[u-w,v-h],[u-s,v-h-q],[u+s,v-h-q],[u+w,v-h],[u+s,v-h+q],[u-s,v-h+q]],top)
}
const stones = {
  boulder(put, left) {
    put([[-1,0],[-.72,-.7],[-.1,-1.05],[.55,-.86],[1,-.2],[.9,.2],[-.7,.24]],'#35315d')
    put([[-1,0],[-.72,-.7],[-.22,-.46],[-.4,.22],[-.7,.24]],left ? '#474178' : '#2c2950')
    put([[-.72,-.7],[-.1,-1.05],[.55,-.86],[.24,-.5],[-.22,-.46]],'#59528b')
    put([[.55,-.86],[1,-.2],[.9,.2],[.4,.22],[.24,-.5]],left ? '#262347' : '#453f74')
  },
  ice(put, left, v) {
    const cold = left ? ['#5f86ab','#36536f'] : ['#36536f','#5f86ab'], front = left ? ['#7ba3c6','#456788'] : ['#456788','#7ba3c6']
    crystal(put,cold,-.42,-.06,.34,.95+v*.2,-.2)
    crystal(put,cold,.5,-.08,.32,.8+v*.15,.24)
    crystal(put,front,.04,.1,.42,1.3,.04)
    crystal(put,front,-.68,.16,.22,.46,-.12)
    crystal(put,front,.72,.18,.2,.38,.1)
  },
  moss(put, left) {
    put([[-1,-.02],[-.9,-.46],[-.56,-.84],[-.08,-1],[.46,-.9],[.84,-.56],[1,-.12],[.88,.18],[.4,.28],[-.5,.28],[-.9,.18]],'#2f4648')
    put(left ? [[-1,-.02],[-.9,-.46],[-.5,-.5],[-.56,.02],[-.42,.28],[-.5,.28],[-.9,.18]] : [[1,-.12],[.84,-.56],[.5,-.5],[.56,.04],[.42,.28],[.88,.18]],'#3e5b5b')
    put([[-.98,-.3],[-.86,-.6],[-.5,-.94],[-.06,-1.1],[.5,-.98],[.88,-.62],[.96,-.36],[.8,-.28],[.66,-.42],[.46,-.24],[.26,-.4],[.02,-.2],[-.2,-.42],[-.46,-.22],[-.62,-.4],[-.82,-.2]],'#41694f')
    put([[-.74,-.66],[-.46,-.9],[-.06,-1.05],[.46,-.93],[.7,-.72],[.3,-.68],[-.1,-.78],[-.44,-.62]],'#5c8a62')
  },
  basalt(put, left, v) {
    const c = left ? ['#6b4a55','#4d333f','#38242f','#85606a'] : ['#38242f','#4d333f','#6b4a55','#85606a']
    column(put,c,-.16,-.3,.4,.62+v*.3)
    column(put,c,.5,-.12,.38,.36+v*.2)
    column(put,c,-.62,-.04,.36,.3+.2*(1-v))
    column(put,c,.06,.12,.4,.2)
  },
  shard(put, left) {
    const light = left ? '#6a5a9c' : '#3a3160', dark = left ? '#3a3160' : '#6a5a9c'
    put([[-.98,.1],[-.72,-.3],[-.1,-.36],[.62,-.3],[1,.06],[.7,.28],[-.6,.28]],'#2b2447')
    put([[-.72,-.3],[-.1,-.36],[.62,-.3],[.3,-.12],[-.5,-.1]],'#4a3f74')
    put([[-.46,-.12],[-.34,-.94],[-.02,-.78],[.02,-.02]],light)
    put([[-.02,-.78],[.28,-.98],[.42,-.14],[.02,-.02]],dark)
    // the piece that has broken off does not fall
    put([[-.32,-1.1],[-.08,-1.5],[0,-.96]],light)
    put([[-.08,-1.5],[.26,-1.16],[0,-.96]],dark)
    put([[.62,-.62],[.74,-.86],[.86,-.6],[.74,-.44]],dark)
  }
}
const places = [
  {id:'dusk',de:'Dämmerfeld',en:'Duskfield',glow:'#33305b',edge:'#1c1e3e',grid:'#8db5fc0c',map:'#201f42',stone:stones.boulder},
  {id:'frost',de:'Frosthöhe',en:'Frost Heights',glow:'#213752',edge:'#142640',grid:'#a9dcff0e',map:'#182b45',stone:stones.ice},
  {id:'moss',de:'Moosgrund',en:'Moss Hollow',glow:'#1e3b37',edge:'#10292a',grid:'#a5f0cc0c',map:'#153032',stone:stones.moss},
  {id:'ember',de:'Glutschlucht',en:'Ember Gorge',glow:'#462c3b',edge:'#2a1a28',grid:'#ffb59a0d',map:'#35212e',stone:stones.basalt},
  {id:'reef',de:'Sternenriff',en:'Star Reef',glow:'#372a60',edge:'#191336',grid:'#dcc4ff0d',map:'#211a3e',stone:stones.shard}
]
const placeOf = wave => places[Math.min(places.length,Math.max(1,Math.ceil(wave/20)))-1]

// Draws a stone k: {x, y, r, turn}. turn decides which side is bright and how high it is.
function drawStone(c, k, place) {
  const r = k.r*1.04, y = k.y+r*.42, s = k.turn<.5 ? -1 : 1
  c.beginPath()
  c.ellipse(k.x+r*.1,y+r*.16,r*1.12,r*.32,0,0,TAU)
  c.fillStyle = '#0a0b1a99'
  c.fill()
  const draw = paint => place.stone((points, fill) => {
    c.beginPath()
    points.forEach(([u,v], i) => i ? c.lineTo(k.x+u*r*s,y+v*r) : c.moveTo(k.x+u*r*s,y+v*r))
    c.closePath()
    paint(fill)
  },s>0,k.turn*2%1)
  // First all sides in black and larger, that is the outline. Then the sides with thin lines between them.
  c.lineJoin = 'round'
  c.strokeStyle = c.fillStyle = ink
  c.lineWidth = 6.4
  draw(() => { c.stroke(); c.fill() })
  c.lineWidth = 1.3
  draw(fill => { c.fillStyle = fill; c.fill(); c.stroke() })
}

Object.assign($out,{places,placeOf,drawStone})
})
define('phase-shift/map-view.js',($need, $out) => {
// The map you choose your way on. What is on it comes from map.js.
let figure; $need('phase-shift/figures.js',m => { figure = m.figure })
let kinds; $need('phase-shift/foes.js',m => { kinds = m.kinds })
let bossOf,choices,lanes,rows,sight,uninvited; $need('phase-shift/map.js',m => { bossOf = m.bossOf; choices = m.choices; lanes = m.lanes; rows = m.rows; sight = m.sight; uninvited = m.uninvited })
let clamp; $need('phase-shift/math.js',m => { clamp = m.clamp })
let placeOf; $need('phase-shift/places.js',m => { placeOf = m.placeOf })
let image,symbol; $need('phase-shift/view.js',m => { image = m.image; symbol = m.symbol })
let twistOf; $need('phase-shift/twists.js',m => { twistOf = m.twistOf })
let wayOf; $need('phase-shift/ways.js',m => { wayOf = m.wayOf })

// What a room changes, in a few words
function changes(m, t) {
  const out = [], pct = n => Math.round(Math.abs(n-1)*100)+t('\u00a0%','%')
  const both = (k, up, down) => { if (m[k] && m[k]!==1) out.push(`${pct(m[k])} ${m[k]>1 ? t(...up) : t(...down)}`) }
  both('pts',['mehr Punkte','more points'],['weniger Punkte','fewer points'])
  if (m.core>=2) out.push(`${m.core}× ${t('Kerne','cores')}`)
  else if (m.core>1) out.push(t('Mehr Kerne','More cores'))
  both('units',['mehr Gegner','more enemies'],['weniger Gegner','fewer enemies'])
  if (m.elite) out.push(m.elite>50 ? t('Nur Elite-Gegner','Only elite enemies') : t('Viele Elite-Gegner','Many elite enemies'))
  both('life',['mehr Gegner-Health','more enemy Health'],['weniger Gegner-Health','less enemy Health'])
  both('hit',['mehr Gegnerschaden','more enemy damage'],['weniger Gegnerschaden','less enemy damage'])
  both('speed',['schnellere Gegner','faster enemies'],['langsamere Gegner','slower enemies'])
  if (m.quick>1) out.push(t('Angriffe kommen später','Attacks come later'))
  return out
}
const tone = {rest:'warm',chest:'gold',trader:'gold',smith:'lilac',ask:'soft',wild:'mint',hunt:'red'}

const glide = 'cubic-bezier(.6,0,.2,1)'
function chart(root, g, {t, number, sound, done}) {
  let picked = -1, flight = null, close = null, mute = null, trip = null // the camera on its way, the room the hint is about, you on your way
  const {board} = g, open = choices(g), view = sight(board), still = matchMedia('(prefers-reduced-motion:reduce)').matches
  const ahead = new Set(open) // every room you can still reach before the next shop
  for (const i of ahead) if (board.nodes[i].row<view.to) for (const k of board.nodes[i].to) ahead.add(k)
  const strange = n => uninvited(g,n), hunted = n => !strange(n) && !!n.nemesis && !!g.nemesis // the boss that has defeated you once
  const of = n => strange(n) ? {icon:'ask',name:t('Unbekannt','Unknown')} : n.boss ? {icon:'skull',name:(hunted(n) ? t('Erzfeind: ','Nemesis: ') : 'Boss: ')+t(kinds[bossOf(g,n)].de,kinds[bossOf(g,n)].en)} : {icon:wayOf[n.kind].icon,name:t(wayOf[n.kind].de,wayOf[n.kind].en)}
  function facts(n) {
    if (strange(n)) return {list:[],text:t('Dieser Ort war vorher nicht da.','This place was not here before.')}
    if (hunted(n)) return {list:[],text:t('Stärker als beim letzten Mal. ','Stronger than last time. ')+(n.row===rows ? t('Der Sieg bringt 30 Kerne.','Victory brings 30 cores.') : t('Der Sieg bringt 12 Kerne und eins von drei prismatischen Items.','Victory brings 12 cores and one of three prismatic items.'))}
    const w = wayOf[n.kind], twist = twistOf[n.twist]
    return {twist,list:[...w ? changes(w.m,t) : [],...twist ? changes(twist.m,t) : []],text:twist ? t(twist.text.de,twist.text.en) : w ? t(w.text.de,w.text.en) : t('Danach kommt der Shop.','The shop comes next.')}
  }
  function detail() {
    const n = board.nodes[picked], {twist,list,text} = facts(n)
    return `<div><h3>${of(n).name}</h3>${text ? `<p>${twist ? `<b>${t(twist.de,twist.en)}.</b> ` : ''}${text}</p>` : ''}${list.length ? `<p class="phase-values">${list.join(', ')}</p>` : ''}</div>
      ${open.includes(picked) ? `<button data-do="enter" class="phase-start">${t('Betreten','Enter')} →</button>` : ''}`
  }
  const place = placeOf(board.act*rows)
  root.innerHTML = `<div class="phase-chart" style="--ground:${place.map}">
    <header><h2 id="phase-title" tabindex="-1">${t(place.de,place.en)} <small>${t('Karte','Map')} ${board.act} ${t('von','of')} 5</small></h2><span>${t('Health','Health')} <b>${number(g.hero.hp)}</b> / ${number(g.hero.max)}</span><span><b>${number(g.purse)}</b> ${t('Punkte','points')}</span><span class="phase-cores"><b>${number(g.cores)}</b> ${t('Kerne','cores')}</span></header>
    <div class="phase-road"><div class="phase-plan"></div><div class="phase-hint" aria-hidden="true"></div></div>
    <footer></footer></div>`
  const find = s => root.querySelector(s), road = find('.phase-road'), plan = find('.phase-plan'), hint = find('.phase-hint'), foot = find('footer')

  // --- The rooms. Their places are in pixels, so that the camera can move over them. ---
  let wide, across, along, cam, roof, low // room for the hint above the highest path, and for the answer below
  const at = n => wide ? [n.row*along,(n.lane+.5)*across] : [(n.lane+.5)*across,-n.row*along]
  const seen = n => n.row<=view.to && (n.row>=view.row || board.been.includes(board.nodes.indexOf(n)))
  // The camera shows these rooms as large as they fit. most: how far it may come closer
  function frame(list, most) {
    const w = road.clientWidth, h = road.clientHeight-low, spots = list.map(at), xs = spots.map(p => p[0]), ys = spots.map(p => p[1])
    const [l,r,o,u] = [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)], s = Math.min(most,(w-108)/Math.max(1,r-l),(h-roof-84)/Math.max(1,u-o),w/(r-l+88),(h-roof)/(u-o+88)) // 88: a large room fits in as well
    return {x:w/2-s*(l+r)/2,y:(h+roof)/2-s*(o+u)/2,s}
  }
  const here = board.nodes[board.at], path = [...ahead].map(i => board.nodes[i]).concat(here ?? [])
  const rest = () => frame(path,1.6)
  // The camera never looks past the ends of the paths, so no half of the screen stays empty
  function hold({x, y, s}) {
    const spots = path.map(at), xs = spots.map(p => p[0]*s), ys = spots.map(p => p[1]*s), edge = Math.max(54,44*s)
    const stop = (v, list, from, to) => { const least = to-Math.max(...list), most = from-Math.min(...list); return least<most ? clamp(v,least,most) : v }
    return {x:stop(x,xs,edge,road.clientWidth-edge),y:stop(y,ys,roof+edge,road.clientHeight-low-edge),s}
  }
  const css = c => `translate(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px) scale(${c.s.toFixed(3)})`
  const stand = ([x,y]) => `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`
  function build() {
    low = Math.max(road.clientHeight<430 ? 64 : 92,foot.childElementCount ? foot.offsetHeight+22 : 0)
    const w = road.clientWidth, h = road.clientHeight-low
    wide = w>h*1.1 && w>620
    roof = h>420 && matchMedia('(hover:hover)').matches ? 74 : 0
    // The paths fill the whole screen. On a large one the rooms are larger as well.
    const steps = clamp(view.to-Math.min(...[...ahead].map(i => board.nodes[i].row),here?.row ?? 99),4,5), large = clamp(Math.min(w/1280,h/640),1,1.6)
    const [long,side] = wide ? [w-108,h-roof-84] : [h-roof-84,w-108]
    along = long/steps/large
    across = Math.min(side/(lanes-1)/large,along*(wide ? .75 : 1.7))
    const shown = board.nodes.map((n, i) => [n,i]).filter(([n]) => seen(n))
    const lines = ink => shown.flatMap(([n,i]) => n.to.filter(k => seen(board.nodes[k])).map(k => {
      const [x,y] = at(n), [u,v] = at(board.nodes[k]), step = board.been.indexOf(i), been = step>=0 && board.been[step+1]===k
      return n.row<view.row && !been ? '' : `<line x1="${x}" y1="${y}" x2="${u}" y2="${v}" data-row="${n.row+1}" ${ink ? 'data-ink' : been ? 'data-been' : i===board.at ? 'data-next' : ahead.has(i) ? '' : 'data-off'}/>`
    })).join('')
    plan.innerHTML = `<svg width="1" height="1" aria-hidden="true">${lines(true)}${lines()}</svg>${shown.map(([n,i]) => {
      const [x,y] = at(n), {icon,name} = of(n), state = i===board.at ? 'here' : open.includes(i) ? 'open' : board.been.includes(i) ? 'been' : ahead.has(i) ? 'far' : 'off'
      return `<button data-do="room" data-at="${i}" data-row="${n.row}" data-state="${state}" ${n.row<view.row ? 'tabindex="-1"' : ''} class="${strange(n) ? 'boss strange' : n.boss ? hunted(n) ? 'boss foe' : 'boss' : (wayOf[n.kind].room ? 'stop ' : '')+(tone[n.kind] ?? '')}" style="left:${x}px;top:${y}px" aria-pressed="${i===picked}" aria-label="${name}, ${t('Welle','wave')} ${(board.act-1)*rows+n.row}${state==='open' ? t(', erreichbar',', reachable') : ''}">${n.boss && !strange(n) ? figure(hunted(n) ? 'scar:'+g.nemesis.id : n.boss) : symbol(icon)}</button>`
    }).join('')}<div class="phase-walker" ${here ? '' : 'hidden'}>${figure('hero:'+g.kit.id)}</div>`
    if (here) plan.lastChild.style.transform = stand(at(here))
    cam = rest()
    plan.style.transform = css(cam)
  }
  // A new part of the map: the camera starts close to where you are, swings over to the next bosses and
  // then shows the way there. After a single room it comes over from the room before.
  function fly() {
    if (still) return
    const fresh = view.row===view.from, before = board.nodes[board.been.at(-2)], bosses = board.nodes.filter(n => n.row===view.to)
    const stops = fresh ? [[hold(frame([here ?? {row:1.3,lane:(lanes-1)/2}],cam.s*1.45)),0],[hold(frame(bosses,cam.s*1.35)),.56],[cam,1]] : [[frame([before ?? here],cam.s),0],[cam,1]]
    flight = plan.animate(stops.map(([c,offset]) => ({transform:css(c),offset,easing:glide})),{duration:fresh ? 3800 : 1600,fill:'backwards'})
    root.firstChild.toggleAttribute('data-flight',fresh)
    if (fresh) for (const o of plan.querySelectorAll('[data-row]')) { // the rooms appear when the camera comes by
      const row = Number(o.dataset.row)
      if (row>view.from) o.animate([{opacity:0},{opacity:1}],{duration:520,delay:(here ? 150 : 0)+(row-view.from-1)*250+(o.tagName==='line' ? 260 : 0),easing:'ease-out',fill:'backwards'})
    }
    const over = () => { flight = null; root.firstChild?.removeAttribute('data-flight') }
    flight.finished.then(over,over)
  }
  function land() { // straight to the end, for everyone who is in a hurry
    for (const a of root.firstChild.getAnimations({subtree:true})) if (a.effect.getTiming().iterations===1) a.finish()
  }

  // --- What is this? A short answer above the room ---
  function tell(b) {
    const n = b && !flight && board.nodes[Number(b.dataset.at)]
    if (!n) mute = null
    if (close===(n || null) || n && n===mute) return
    close = n || null
    hint.toggleAttribute('data-on',!!n)
    if (!n) return
    const {list,text,twist} = facts(n), more = text || list.join(', ')
    hint.innerHTML = `<b>${twist ? t(twist.de,twist.en) : of(n).name}</b>${more ? `<span>${more}</span>` : ''}`
    const [x,y] = at(n), size = (n.boss ? 30 : 22)*cam.s+13, px = cam.x+x*cam.s, py = cam.y+y*cam.s, half = hint.offsetWidth/2+10
    const top = py-size-hint.offsetHeight, up = top>4
    hint.style.transform = `translate(${Math.round(Math.max(half,Math.min(road.clientWidth-half,px))-half+10)}px,${Math.round(up ? top : Math.min(py+size,road.clientHeight-hint.offsetHeight-4))}px)`
  }
  const room = e => e.target.closest?.('[data-do=room]')
  plan.onpointerover = e => { if (e.pointerType!=='touch') tell(room(e)) }
  plan.onpointerout = e => { if (e.pointerType!=='touch' && !plan.contains(e.relatedTarget)) tell(null) }
  plan.addEventListener('focusin',e => { if (e.target.matches(':focus-visible')) tell(room(e)) })
  plan.addEventListener('focusout',() => tell(null))
  road.onscroll = () => { road.scrollTop = road.scrollLeft = 0 } // only the camera moves

  function choose(i) {
    picked = i
    tell(null)
    mute = board.nodes[i] // the card below says more now
    for (const b of plan.querySelectorAll('button')) b.setAttribute('aria-pressed',Number(b.dataset.at)===i)
    const first = !foot.childElementCount
    foot.innerHTML = detail()
    if (first && !still) foot.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.7,.2,1)'})
    if (foot.offsetHeight+22<=low) return
    low = foot.offsetHeight+22
    const from = css(cam) // the card is high on a small screen: the camera makes room for it
    cam = rest()
    plan.style.transform = css(cam)
    if (!still) plan.animate([{transform:from},{transform:css(cam)}],{duration:420,easing:glide})
  }
  // You walk to the room, and the camera comes along until you are there. A tap ends it at once.
  function enter() {
    if (trip) return
    const to = board.nodes[picked], [x,y] = at(to), [u,v] = here ? at(here) : wide ? [x-along*.8,y] : [x,y+along*.8]
    const arrive = () => {
      if (!plan.isConnected) return
      if (root.inert) { // paused on the way: you stand where you were
        for (const a of moves) a.cancel()
        root.firstChild.removeAttribute('data-trip')
        walker.hidden = !here
        trip = null
        return
      }
      root.onclick = root.onpointerdown = null
      g.go(picked)
      done()
    }
    sound('skill')
    if (still) return arrive()
    tell(null)
    if (flight) land()
    const walker = plan.lastChild, s = Math.max(cam.s*1.5,1.7), w = road.clientWidth, h = road.clientHeight, time = 900
    const near = {x:w/2-x*s,y:h/2-y*s,s}, hop = 5
    walker.hidden = false
    root.firstChild.setAttribute('data-trip','')
    const moves = [walker.animate([{transform:stand([u,v])},{transform:stand([x,y])}],{duration:time,easing:'cubic-bezier(.4,.1,.5,1)',fill:'forwards'}),
      walker.firstChild.animate(Array.from({length:hop*2+1},(_, i) => ({transform:i%2 ? `translateY(-7px) rotate(${i%4>2 ? -5 : 5}deg)` : 'none'})),{duration:time,easing:'linear'}),
      foot.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(14px)'}],{duration:220,easing:'ease-in',fill:'forwards'}),
      trip = plan.animate([{transform:css(cam),opacity:1},{opacity:1,offset:.86},{transform:css(near),opacity:0}],{duration:time+240,easing:'cubic-bezier(.5,0,.3,1)',fill:'forwards'})]
    trip.finished.then(arrive,() => {})
  }
  let hurry = false
  root.onpointerdown = () => { if (trip) return trip.finish(); hurry = root.firstChild.hasAttribute('data-flight'); if (hurry) land() }
  root.onclick = e => {
    if (trip) return trip.finish()
    if (hurry) { hurry = false; return } // this tap only ended the long flight
    const b = e.target.closest('button')
    if (!b) return
    if (flight) land() // with the keyboard
    if (b.dataset.do==='enter') return enter()
    const i = Number(b.dataset.at)
    if (i===picked && open.includes(i)) return enter() // a second tap goes there
    choose(i)
  }
  build()
  find('h2').focus({preventScroll:true})
  fly()
  return () => { if (!plan.isConnected || trip) return; if (flight) land(); tell(null); build() } // after the window has changed
}

// --- A stop -----------------------------------------------------------------------------------------------

function parlour(root, g, {t, sound, done, talk, rooms}) {
  const r = rooms.roomOf(g.room.id), {options,pick,leaveRoom} = rooms
  function show() {
    const {said,did} = g.room
    root.innerHTML = `<div class="phase-room"><div class="phase-sign">${symbol(g.way?.icon)}</div>
      <h2 id="phase-title" tabindex="-1">${t(r.de,r.en)}</h2>
      <p role="status">${said ? talk.say(t(...said)) : t(r.text.de,r.text.en)}</p>
      <div class="phase-choices">${said && !did ? '' : options(g).map((o, at) => `<button data-do="choose" data-at="${at}" ${o.off ? 'disabled' : ''}>${o.item ? image(o.item) : ''}<span>${talk.say(t(o.de,o.en))}</span></button>`).join('')}${said ? `<button data-do="leave" class="phase-start">${t('Weiter','Continue')} →</button>` : ''}</div></div>`
    root.querySelector('h2').focus({preventScroll:true})
    root.scrollTop = 0
  }
  root.onclick = e => {
    const b = e.target.closest('button')
    if (!b || b.disabled) return
    if (b.dataset.do==='leave') { root.onclick = null; leaveRoom(g); return done() }
    if (!pick(g,Number(b.dataset.at))) return
    sound('prize')
    show()
  }
  show()
}

Object.assign($out,{changes,chart,parlour})
})
define('phase-shift/moons.js',($need, $out) => {
// The three levels of difficulty are phases of the moon: empty, half and full. The next one opens
// once you have cleared all waves on the one before, see unlocks.js.
//
// life, hit: how much of it enemies have and deal, compared to the full moon
// crowd: how many of them fight at the same time, the others follow · par: so much longer the pace bar lasts then
let ink; $need('phase-shift/ink.js',m => { ink = m.ink })

const moons = [
  {id:'new',de:'Neumond',en:'New Moon',life:.5,hit:.4,crowd:.67,par:1.35},
  {id:'half',de:'Halbmond',en:'Half Moon',life:.72,hit:.63,crowd:.83,par:1.15},
  {id:'full',de:'Vollmond',en:'Full Moon',life:1,hit:1,crowd:1,par:1}
]
const moonOf = Object.fromEntries(moons.map(m => [m.id,m]))

// Its picture: always the same moon, only the light on it grows
const spots = c => `<g fill="${c}"><circle cx="8" cy="8.6" r="2"/><circle cx="8.7" cy="15.6" r="1.4"/><circle cx="15.5" cy="8.3" r="1.6"/><circle cx="16" cy="14.4" r="1.9"/></g>`
const half = 'M12 2.6a9.4 9.4 0 0 1 0 18.8z'
const moonSign = id => `<svg class="phase-moon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="${ink}"/>
  <circle cx="12" cy="12" r="9.4" fill="${id==='full' ? '#ffe7ae' : '#7d74c4'}"/>${id==='full' ? spots('#e6bd6f') : `<circle cx="12" cy="12" r="7.6" fill="#352f68"/>${spots('#4e478d')}`}
  ${id==='half' ? `<path d="${half}" fill="#ffe7ae"/><g fill="#e6bd6f"><circle cx="15.5" cy="8.3" r="1.6"/><circle cx="16" cy="14.4" r="1.9"/></g>` : ''}</svg>`

Object.assign($out,{moons,moonOf,moonSign})
})
define('phase-shift/levels.js',($need, $out) => {
// Levels as in League: every defeated enemy brings you closer to the next one, and with every level
// your figure itself gets stronger. So you stay alive without buying Health or Armor.
// How much a level adds is written in heroes.js under up.
const highest = 18

// Waves that have to be done for a level. The first ones come fast, the last one around wave 87.
const near = 1.1, far = .235
const need = level => near*(level-1)+far*(level-1)**2
const levelAt = waves => { let n = 1; while (n<highest && waves>=need(n+1)-1e-9) n++; return n }
// The same without steps, for enemies that grow a little with every wave
const between = waves => Math.min(highest,1+(Math.sqrt(near*near+4*far*waves)-near)/(2*far))
// How far it is to the next level, from 0 to 1
const share = waves => { const n = levelAt(waves); return n===highest ? 1 : (waves-need(n))/(need(n+1)-need(n)) }

// League adds a little more with every level than with the one before
const gained = (each, level) => each*(level-1)*(.7025+.0175*(level-1))
// The ultimate ability comes at level 6 and gets stronger at 11 and 16. A figure whose trial you have
// done has a stronger one for good. might: how hard it hits, haste: how much of the waiting time is left
const ultAt = [6,11,16], mastery = 20
const ultRank = level => ultAt.filter(n => level>=n).length
const step = (list, rank) => list[Math.max(0,rank-1)]
const might = (rank, mastered) => step([1,1.25,1.5],rank)*(mastered ? 1+mastery/100 : 1)
const haste = rank => step([1,.9,.8],rank)

// The life of a figure without a single item, with what its Armor holds back
const bare = (s, up, level) => (s.hp+gained(up.hp,level))*(1+((s.ar || 0)+gained(up.ar,level))/100)

Object.assign($out,{highest,need,levelAt,between,share,gained,ultAt,ultRank,might,haste,bare,mastery})
})
define('phase-shift/talents.js',($need, $out) => {
// How your Q grows: at the levels in talentAt you choose one of three upgrades. The first one changes
// the form of the Q, the second one what it does to enemies, the third one is a big one.
//
// row(who, step, id, name, text in both languages, {what it does})
//   who: a figure from heroes.js, or '' for everyone
//   cast(g, o, next, b): changes a Q. next(o) lets it happen, as often and with whatever o you like.
//     o: {a, part, pos, round, main, shot}. main is only true for the Q itself, not for its echoes. b keeps the counters
//   on: works like the effect of an item. land: the Q or the bite of a beetle has hit an enemy
//   hatch(g, p) changes a beetle, bubble(g, p) a time bubble
//   show: what else happens in the little preview, aa: attacks, flash
let TAU,ahead,angle,clamp,dist; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; clamp = m.clamp; dist = m.dist })
let slash; $need('phase-shift/heroes.js',m => { slash = m.slash })

const talentAt = [3,9,14]
const stepName = [['Form','Form'],['Wirkung','Effect'],['Meisterschaft','Mastery']]
// What an upgrade adds on its own. It grows with your values and with the waves.
const force = g => 20+.5*g.v.ad+.7*g.v.ap+1.4*g.wave
const isQ = (g, kind) => kind==='q' || !!g.biting
const part = (o, k, more) => ({...o,part:o.part*k,...more})
// Adds something to what flies: functions are collected, wide is multiplied, everything else is replaced
function plus(o, more) {
  const shot = {...o.shot}
  for (const k in more) shot[k] = typeof more[k]==='function' ? [...(shot[k] ?? []),more[k]] : k==='wide' ? (shot.wide ?? 1)*more.wide : more[k]
  return {...o,shot}
}
const burst = (o, fn) => ({...o,burst:[...(o.burst ?? []),fn]})
const here = g => ({x:g.hero.x,y:g.hero.y})
const later = (g, left, run) => g.plans.push({left,run})
// Enemies on foot are pulled to a place, bosses are too heavy
const pull = (g, at, r, far, speed = 620) => { for (const o of g.near(at,r)) if (!o.boss && !(o.air>0)) { const a = angle(o,at), d = Math.min(far,Math.max(0,dist(o,at)-o.r-14)); if (d>4) o.dash = {x:o.x+Math.cos(a)*d,y:o.y+Math.sin(a)*d,speed,left:.3} } }
// Something that builds up with every enemy your Q hits and is gone after a while
const stack = (most, time, stat) => ({land:(g, o, b) => { b.n = Math.min(most,(b.n || 0)+1); b.t = g.time+time; g.dirty = true },
  tick:(g, b) => { if (b.n && !(g.time<b.t)) { b.n = 0; g.dirty = true } },stat:(v, b) => stat(v,b.n || 0)})

const list = []
const row = (who, step, id, de, en, tde, ten, what) => list.push({id:(who ? who+'-' : '')+id,who,step,de,en,text:{de:tde,en:ten},on:{},...what})

// --- For everyone ------------------------------------------------------------------------------------

row('',2,'frost','Frosthauch','Breath of Frost','Q bremst Gegner 1,5 Sekunden lang um 40 %.','Q slows enemies by 40% for 1.5 seconds.',
  {on:{land:(g, o) => g.chill(o,.4,1.5)}})
row('',2,'mark','Zielmarke','Target Mark','Q markiert Gegner. Dein nächster Angriff auf sie löst die Marke aus und macht viel mehr Schaden.','Q marks enemies. Your next attack on them sets off the mark and deals a lot more damage.',
  {show:'aa',on:{land:(g, o) => { o.marked = g.time+5 },hit:(g, o) => { if (!(o.marked>g.time)) return; o.marked = 0; g.spark(o.x,o.y,'#ffdc94',o.r*2.4); g.harm(o,1.15*force(g),'item') }}})
row('',2,'chain','Kettenlicht','Chain Light','Vom ersten getroffenen Gegner springt ein Blitz auf zwei weitere.','Lightning jumps from the first enemy you hit to two others.',
  {on:{land:(g, o, b) => { if (b.t>g.time) return; b.t = g.time+.7; g.chain(o,.5*force(g),2,210,'item',.8,g.near(o,210,o)[0]) }}})
row('',2,'grip','Schneller Griff','Quick Grip','Jeder getroffene Gegner bringt Q 0,15 Sekunden früher zurück, höchstens 0,9 Sekunden pro Q.','Every enemy you hit brings Q back 0.15 seconds sooner, up to 0.9 seconds for each Q.',
  {on:{land:(g, o, b) => { if (!(g.time<b.t)) { b.t = g.time+.9*g.pause('q'); b.n = 0 } if (b.n++<6) later(g,0,() => { g.hero.cd.q -= .15 }) }}})
row('',2,'fever','Jagdfieber','Hunting Fever','Jeder getroffene Gegner gibt dir 4 Sekunden lang 8 % Attack Speed, höchstens 80 %.','Every enemy you hit gives you 8% Attack Speed for 4 seconds, up to 80%.',
  {show:'aa',on:stack(10,4,(v, n) => { v.as += 8*n })})
row('',2,'glow','Glut','Embers','Getroffene Gegner brennen 3 Sekunden lang und verlieren einen Teil ihrer Health.','Enemies you hit burn for 3 seconds and lose a share of their Health.',
  {on:{land:(g, o) => g.burn(o,.012,3)}})
row('',2,'thread','Lebensfaden','Thread of Life','Jeder getroffene Gegner heilt dich ein wenig.','Every enemy you hit heals you a little.',
  {on:{land:(g, o, b) => { const n = Math.min(b.left ?? 3,1); b.left = (b.left ?? 3)-n; g.heal(.008*n*g.hero.max,true) },tick:(g, b, dt) => { b.left = Math.min(3,(b.left ?? 3)+2*dt) }}})
row('',2,'brittle','Mürbe','Brittle','Getroffene Gegner nehmen 4 Sekunden lang 14 % mehr Schaden von allem.','Enemies you hit take 14% more damage from everything for 4 seconds.',
  {on:{land:(g, o) => { o.brittle = g.time+4 },mul:(g, o) => o.brittle>g.time ? 1.14 : 1}})
row('',2,'vein','Goldader','Gold Vein','Gegner, die kurz nach einem Q fallen, bringen 30 % mehr Punkte.','Enemies that fall shortly after a Q bring 30% more points.',
  {on:{kill:(g, o) => { if (g.time-(o.landed ?? -9)<1.5) g.gain(.3*40*Math.min(9,o.units || 1)*g.tempo()) }}})
row('',2,'ward','Schutzfaden','Thread of Safety','Trifft dein Q, bekommst du 2 Sekunden lang einen kleinen Schild.','When your Q hits you get a small shield for 2 seconds.',
  {on:{land:(g, o, b) => { if (b.t>g.time) return; b.t = g.time+1.2; g.guard(.05*g.hero.max,2) }}})

row('',3,'echo','Nachhall','Reverberation','Jedes zweite Q kommt gleich noch einmal, mit 75 % des Schadens.','Every second Q comes again right away, with 75% of the damage.',
  {cast:(g, o, next, b) => { next(o); if (o.main && !(b.n = ((b.n || 0)+1)%2)) later(g,.3,() => next(part(o,.75,{main:false}))) }})
row('',3,'charge','Zweite Ladung','Second Charge','Nach jedem zweiten Q ist das nächste fast sofort bereit.','After every second Q the next one is ready almost at once.',
  {on:{cast:(g, b, key) => { if (key==='q' && (b.on = !b.on)) g.hero.cd.q *= .3 }}})
row('',3,'end','Schlussstrich','Final Line','Q besiegt Gegner unter 12 % Health sofort. Nur Bosse nicht.','Q defeats enemies below 12% Health at once. Only bosses withstand it.',
  {on:{land:(g, o) => { if (!o.boss && o.hp>0 && o.hp<.12*o.max) { g.spark(o.x,o.y,'#ffffff',o.r*2.6); g.harm(o,(o.hp+o.shield)*30,'item') } }}})
row('',3,'hunt','Großwildjagd','Big Game Hunt','Q trifft Bosse und Elite-Gegner 40 % härter.','Q hits bosses and elite enemies 40% harder.',
  {on:{mul:(g, o, b, kind) => isQ(g,kind) && (o.boss || o.elite) ? 1.4 : 1}})
row('',3,'flow','Fließender Schritt','Flowing Step','Nach jedem Flash ist Q sofort bereit, und dieses Q trifft 60 % härter.','After every Flash Q is ready at once, and that Q hits 60% harder.',
  {show:'flash',on:{flash:(g, b) => { g.hero.cd.q = 0; b.on = true }},cast:(g, o, next, b) => { const k = b.on && o.main ? 1.6 : 1; if (o.main) b.on = false; next(part(o,k)) }})
row('',3,'harvest','Seelenernte','Soul Harvest','Jeder Kill kurz nach einem Q macht Q für den ganzen Lauf 0,3 % stärker, höchstens 60 %.','Every kill shortly after a Q makes Q 0.3% stronger for the whole run, up to 60%.',
  {on:{kill:(g, o, b) => { if (g.time-(o.landed ?? -9)<1.5) b.n = Math.min(200,(b.n || 0)+1) },mul:(g, o, b, kind) => isQ(g,kind) ? 1+.003*(b.n || 0) : 1}})

// --- Phase Hunter: a beam through everyone -------------------------------------------------------------

const hunter = (...a) => row('hunter',...a)
hunter(1,'twin','Zwillingsstrahl','Twin Beam','Zwei Strahlen fliegen nebeneinander. Jeder macht 65 % des Schadens.','Two beams fly side by side. Each deals 65% of the damage.',
  {cast:(g, o, next) => { for (const s of [-1,1]) next(part(plus(o,{side:15*s}),.65)) }})
hunter(1,'splinter','Splitterstrahl','Splinter Beam','Beim ersten Treffer spalten sich zwei Splitter ab und fliegen zur Seite.','At its first hit two splinters break off and fly to the sides.',
  {cast:(g, o, next) => next(plus(o,{touch:(x, b) => { if (b.split) return; b.split = true; for (const s of [-.75,.75]) g.shoot(b.a+s,{part:.55*b.part,x:x.x,y:x.y,r:b.r*.75,met:new Set([x]),left:.36}) }}))})
hunter(1,'bounce','Querschläger','Ricochet','Der Strahl fliegt weiter und prallt zweimal vom Rand ab.','The beam flies farther and bounces off the edge twice.',
  {cast:(g, o, next) => next(plus(o,{bounce:2,left:1.25}))})
hunter(1,'lens','Fernlinse','Far Lens','Je weiter der Strahl schon geflogen ist, desto härter trifft er, bis zu doppelt so hart.','The farther the beam has flown the harder it hits, up to twice as hard.',
  {cast:(g, o, next) => next(plus(o,{far:1}))})
hunter(1,'tide','Breitwelle','Broad Wave','Statt eines Strahls rollt eine breite Welle los. Sie ist langsamer und bremst Gegner um 30 %.','A broad wave rolls out instead of a beam. It is slower and slows enemies by 30%.',
  {cast:(g, o, next) => next(plus(o,{wide:3,speed:540,left:1.5,look:'wave',touch:x => g.chill(x,.3,1.2)}))})
hunter(2,'trail','Brandspur','Burning Trail','Der Weg des Strahls brennt zwei Sekunden lang nach.','The path of the beam keeps burning for two seconds.',
  {cast:(g, o, next) => { next(o); const p = here(g), q = g.point(p.x+Math.cos(o.a)*760,p.y+Math.sin(o.a)*760,0); let wait = .2
    g.pets.push({kind:'trail',c:'#ffb36b',...p,tx:q.x,ty:q.y,r:15,left:2.2,tick:(g, p, dt) => { if ((wait -= dt)>0) return; wait = .4; for (const x of g.along(p,{x:p.tx,y:p.ty},p.r)) g.harm(x,.14*force(g)*o.part,'item') }}) }})
hunter(2,'pierce','Durchschlag','Punch Through','Mit jedem Gegner, durch den der Strahl fliegt, wird er 35 % stärker.','With every enemy the beam flies through it gets 35% stronger.',
  {cast:(g, o, next) => next(plus(o,{touch:(x, b) => { b.full ??= b.part; b.part = Math.min(b.part*1.35,b.full*3) }}))})
hunter(2,'follow','Nachschuss','Follow-up Shot','Trifft dein Q, ist dein nächster Angriff sicher ein Crit und trifft doppelt so hart.','When your Q hits, your next attack is a certain crit and hits twice as hard.',
  {show:'aa',on:{land:(g, o, b) => { g.hero.sure = b.on = true },strong:(g, o, b) => { const k = b.on ? 2 : 1; b.on = false; return k }}})
hunter(3,'cross','Kreuzfeuer','Crossfire','Q schießt auch nach hinten und zu beiden Seiten, mit 55 % des Schadens.','Q also fires backwards and to both sides, with 55% of the damage.',
  {cast:(g, o, next) => { next(o); for (const k of [.25,.5,.75]) next(part(o,.55,{a:o.a+k*TAU,main:false})) }})
hunter(3,'nova','Supernova','Supernova','Am ersten Gegner, den er trifft, explodiert der Strahl und fliegt dann weiter.','At the first enemy it hits the beam explodes and then flies on.',
  {cast:(g, o, next) => next(plus(o,{touch:(x, b) => { if (b.blown) return; b.blown = true; g.say('boom'); g.blast(x.x,x.y,125,.36*g.qDamage()*b.part,'q','#a9fff0') }}))})
hunter(3,'storm','Kleiner Sturm','Little Storm','Trifft ein Q zwei Gegner, jagen drei weitere Strahlen auf die nächsten Gegner los.','When one Q hits two enemies, three more beams rush at the closest enemies.',
  {cast:(g, o, next) => next(plus(o,{touch:() => { if ((o.round.hits = (o.round.hits || 0)+1)!==2) return
    g.near(g.hero,760).slice(0,3).forEach((x, i) => later(g,.08+i*.09,() => g.shoot(angle(g.hero,x),{part:.6*o.part,r:.8*g.by('q','wide')}))) }}))})

// --- Bulwark: a stomp around you --------------------------------------------------------------------------

const bulwark = (...a) => row('bulwark',...a)
bulwark(1,'wave','Erdwelle','Earth Wave','Der Stampfer schickt eine Welle nach vorn, die durch alle Gegner rollt.','The stomp sends a wave forward that rolls through all enemies.',
  {cast:(g, o, next) => { next(o); g.shoot(o.a,{part:1.05*o.part,r:34,speed:560,left:.85,c:'#aebcf5',look:'wave'}) }})
bulwark(1,'leap','Sprungstampfer','Leaping Stomp','Du springst erst in Richtung der Maus und stampfst dann. In der Luft trifft dich nichts.','You leap towards the mouse first and stomp then. Nothing hits you in the air.',
  {cast:(g, o, next) => { if (!o.main) return next(o); const h = g.hero, far = clamp(dist(h,o.pos),30,190); h.dash = {a:o.a,speed:far/.2,left:.2}; h.safe = Math.max(h.safe,.26); g.goal = null; later(g,.2,() => next(part(o,1.3))) }})
bulwark(1,'quake','Nachbeben','Aftershock','Eine halbe Sekunde später bebt derselbe Ort noch einmal, etwas größer.','Half a second later the same place quakes once more, a little larger.',
  {cast:(g, o, next) => { next(o); const at = o.at ?? here(g); later(g,.5,() => next(part(o,.55,{at,size:1.2*(o.size ?? 1),again:true}))) }})
bulwark(1,'tow','Sog','Undertow','Kurz vor dem Stampfer zieht es alle Gegner in der Nähe zu dir.','Just before the stomp all enemies nearby are pulled to you.',
  {cast:(g, o, next) => { pull(g,g.hero,1.8*g.by('q','size'),150); g.spark(g.hero.x,g.hero.y,'#aebcf5',1.8*g.by('q','size'),.24,'mark'); later(g,.2,() => next(o)) }})
bulwark(1,'shards','Steinkranz','Ring of Stones','Neun Felsbrocken fliegen in alle Richtungen davon.','Nine lumps of rock fly off in all directions.',
  {cast:(g, o, next) => { next(o); for (let i = 0; i<9; i++) g.shoot(o.a+i/9*TAU,{part:.55*o.part,r:8,speed:720,left:.5,c:'#b9b2d8'}) }})
bulwark(2,'daze','Erschütterung','Concussion','Getroffene Gegner sind kurz betäubt. Bosse werden nur langsamer.','Enemies you hit are stunned for a moment. Bosses only get slower.',
  {on:{land:(g, o) => { if (o.dazed>g.time) return; o.dazed = g.time+2.5; g.stun(o,.75) }}})
bulwark(2,'spikes','Stachelschild','Spiked Shield','Wirst du getroffen, solange dein Schild hält, schlägt es auf alle in der Nähe zurück.','When you are hit while your shield holds, it strikes back at everyone nearby.',
  {on:{hurt:(g, n, b) => { if (g.hero.guard>0 && !(b.t>g.time)) { b.t = g.time+.4; later(g,0,() => g.blast(g.hero.x,g.hero.y,150,1.1*force(g),'item','#d9ecff')) } return n }}})
bulwark(2,'iron','Eisenhaut','Iron Skin','Jeder getroffene Gegner gibt dir 5 Sekunden lang 5 Armor, höchstens 60.','Every enemy you hit gives you 5 Armor for 5 seconds, up to 60.',
  {on:stack(12,5,(v, n) => { v.ar += 5*n })})
bulwark(3,'shatter','Schildbruch','Shield Burst','Endet dein Schild oder bricht er, platzt er und verletzt alle um dich.','When your shield ends or breaks it bursts and hurts everyone around you.',
  {on:{tick:(g, b) => { const h = g.hero; if (h.guard>0) { b.most = Math.max(b.most || 0,h.guard); return } if (!b.most) return; const n = 1.1*force(g)+.5*b.most; b.most = 0; g.say('boom'); g.blast(h.x,h.y,175,n,'item','#d9ecff') }}})
bulwark(3,'colossus','Koloss','Colossus','Q trifft 80 % härter und viel weiter, braucht aber 25 % länger.','Q hits 80% harder and much farther, but takes 25% longer.',
  {cast:(g, o, next) => next(part(o,1.8,{size:1.35*(o.size ?? 1)})),on:{cast:(g, b, key) => { if (key==='q') g.hero.cd.q *= 1.25 }}})
bulwark(3,'stampede','Stampede','Stampede','Nach jedem Q stampfst du 3 Sekunden lang bei jedem Schritt weiter.','After every Q you keep stomping with every step for 3 seconds.',
  {show:'walk',on:{cast:(g, b, key) => { if (key==='q') { b.left = 3; b.way = 60 } },tick:(g, b, dt) => { b.left = Math.max(0,(b.left || 0)-dt) },
    walk:(g, b, gone) => { if (b.left>0 && (b.way += gone)>85) { b.way = 0; g.kit.q(g,{a:0,part:.3,size:.72,again:true,round:{}}) } }}})

// --- Rune Weaver: an orb that bursts --------------------------------------------------------------------------

const weaver = (...a) => row('weaver',...a), rune = '#cf9bff'
weaver(1,'triple','Dreifachrune','Triple Rune','Drei Kugeln fliegen auseinander. Jede macht 60 % des Schadens.','Three orbs fly apart. Each deals 60% of the damage.',
  {cast:(g, o, next) => { for (const k of [0,-.27,.27]) next(part(o,.6,{a:o.a+k,again:o.again || !!k})) }})
weaver(1,'ghost','Geisterkugel','Ghost Orb','Die Kugel fliegt durch alle Gegner hindurch und platzt an jedem mit 75 % des Schadens.','The orb flies through all enemies and bursts at each with 75% of the damage.',
  {cast:(g, o, next) => next(part(plus(o,{single:false}),.75))})
weaver(1,'trap','Runenfalle','Rune Trap','Wo die Kugel platzt, bleibt eine Rune liegen. Sie platzt, sobald ein Gegner darauf tritt.','Where the orb bursts a rune stays behind. It bursts as soon as an enemy steps on it.',
  {cast:(g, o, next) => next(burst(o,(at, r, n) => { if (g.pets.filter(p => p.kind==='rune').length>7) return
    let arm = .55
    g.pets.push({kind:'rune',c:rune,x:at.x,y:at.y,r:.7*r,left:5,tick:(g, p, dt) => { if ((arm -= dt)<=0 && g.near(p,.45*p.r).length) p.left = 0 },end:(g, p) => g.blast(p.x,p.y,1.15*r,.75*n*g.qDamage(),'q',rune)}) }))})
weaver(1,'seeker','Suchkugel','Seeking Orb','Die Kugel fliegt weiter und lenkt von selbst zum nächsten Gegner. Sie trifft 35 % härter.','The orb flies farther and steers to the closest enemy on its own. It hits 35% harder.',
  {cast:(g, o, next) => next(part(plus(o,{seek:7,left:1.5,speed:720}),1.35))})
weaver(1,'heavy','Schwere Kugel','Heavy Orb','Die Kugel ist langsam, platzt aber riesig und zieht alle zur Mitte.','The orb is slow, but it bursts in a huge circle and pulls everyone to the middle.',
  {cast:(g, o, next) => next(burst({...plus(o,{speed:600,left:1.4,wide:1.5}),size:1.55*(o.size ?? 1)},(at, r) => pull(g,at,1.2*r,90)))})
weaver(2,'flow','Runenfluss','Rune Flow','Trifft eine Kugel mindestens drei Gegner, ist Q 40 % früher wieder bereit.','When an orb hits at least three enemies, Q is ready again 40% sooner.',
  {cast:(g, o, next) => next(burst(o,(at, r, n, strong, all) => { if (all.size>2 && !o.round.flown) { o.round.flown = true; g.hero.cd.q *= .6 } }))})
weaver(2,'hex','Fluchmal','Hex','Getroffene Gegner explodieren, wenn sie in den nächsten 3 Sekunden fallen.','Enemies you hit explode when they fall within the next 3 seconds.',
  {on:{land:(g, o) => { o.hex = g.time+3 },kill:(g, o) => { if (o.hex>g.time || o.landed===g.time) later(g,.06,() => g.blast(o.x,o.y,84,.9*force(g),'item',rune)) }}})
weaver(2,'word','Machtwort','Word of Power','Jeder getroffene Gegner gibt dir bis zum Ende der Welle 2 Ability Power, höchstens 80.','Every enemy you hit gives you 2 Ability Power until the wave ends, up to 80.',
  {on:{land:(g, o, b) => { if ((b.n || 0)<40) { b.n = (b.n || 0)+1; g.dirty = true } },wave:(g, b) => { b.n = 0; g.dirty = true },stat:(v, b) => { v.ap += 2*(b.n || 0) }}})
weaver(3,'third','Dritter Schlag','Third Stroke','Schon jedes dritte Q ist stark, und dann dreimal so stark statt doppelt.','Every third Q is already a strong one, and three times as strong instead of twice.',{})
weaver(3,'rain','Runenregen','Rune Rain','Deine starken Kugeln lassen sechs Runen vom Himmel regnen.','Your strong orbs make six runes rain from the sky.',
  {cast:(g, o, next) => next(burst(o,(at, r, n, strong) => { if (strong) for (let i = 0; i<6; i++) { const p = i ? g.point(at.x+Math.cos(i*1.26)*95,at.y+Math.sin(i*1.26)*95) : {x:at.x,y:at.y}; later(g,.18+i*.1,() => { g.spark(p.x,p.y,rune,58,.3,'star'); g.blast(p.x,p.y,62,.32*n*g.qDamage(),'q',rune) }) } }))})
weaver(3,'fission','Zellteilung','Fission','Beim Platzen fliegen fünf kleine Kugeln weiter.','When it bursts five small orbs fly on.',
  {cast:(g, o, next) => next(burst(o,(at, r, n, strong, all) => { for (let i = 0; i<5; i++) g.shoot(o.a+i/5*TAU,{part:.45*n,single:true,x:at.x,y:at.y,r:6,c:rune,speed:720,left:.4,met:new Set(at.id ? [at] : [])}) }))})

// --- Blade Dancer: a dash through everyone ------------------------------------------------------------------------

const dancer = (...a) => row('dancer',...a)
const goal = (g, o) => ahead(g.hero,o.a,g.by('q','far')*(o.far ?? 1))
dancer(1,'double','Doppelsprung','Double Dash','Nach einem Q kannst du gleich noch einmal springen. Jeder Sprung macht 85 % des Schadens.','After a Q you can dash once more right away. Each dash deals 85% of the damage.',
  {show:'again',cast:(g, o, next) => next(part(o,.85)),on:{cast:(g, b, key) => { if (key!=='q') return; const h = g.hero
    if (b.left>0) { h.cd.q = Math.max(.2,b.rest-1.2+b.left); b.left = 0 } else { b.rest = h.cd.q; b.left = 1.2; h.cd.q = .24 } },
    tick:(g, b, dt) => { if (b.left>0 && (b.left -= dt)<=0) g.hero.cd.q = Math.max(g.hero.cd.q,b.rest-1.2) }}})
dancer(1,'whirl','Wirbelschritt','Whirling Step','Am Ende drehst du dich und triffst alles um dich herum.','At the end you spin and hit everything around you.',
  {cast:(g, o, next) => { next(o); if (o.main) later(g,.21,() => { g.say('q'); g.blast(g.hero.x,g.hero.y,96,.6*o.part*g.qDamage(),'q','#ffc2cf') }) }})
dancer(1,'fan','Klingenfächer','Fan of Blades','Beim Absprung fliegen fünf Klingen nach vorn.','As you take off five blades fly ahead.',
  {cast:(g, o, next) => { for (let i = -2; i<3; i++) g.shoot(o.a+i*.2,{part:.28*o.part,r:6,speed:860,left:.5,c:'#ffc2cf'}); next(o) }})
dancer(1,'shadow','Schattenklinge','Shadow Blade','Ein Schatten wiederholt deinen Schnitt kurz darauf mit 75 % des Schadens.','A shadow repeats your cut a moment later with 75% of the damage.',
  {cast:(g, o, next) => { const from = here(g), to = goal(g,o); next(o); later(g,.5,() => { g.say('hit'); slash(g,from,to,.75*o.part,o.round,o.wide,'#c9a2ff') }) }})
dancer(1,'long','Weiter Schnitt','Long Cut','Du springst 40 % weiter, und der Schnitt ist viel breiter.','You dash 40% farther, and the cut is much wider.',
  {cast:(g, o, next) => next(part(o,1.15,{far:1.4,wide:56}))})
dancer(2,'bleed','Blutung','Bleeding','Getroffene Gegner bluten zwei Sekunden lang nach.','Enemies you cut keep bleeding for two seconds.',
  {on:{land:(g, o) => { if (o.bled>g.time) return; o.bled = g.time+2; for (let i = 1; i<6; i++) g.plans.push({o,left:.4*i,run:() => g.harm(o,.18*force(g),'item')}) }}})
dancer(2,'rhythm','Im Takt','In Rhythm','Nach jedem Q sind deine nächsten zwei Angriffe schneller und treffen 60 % härter.','After every Q your next two attacks are faster and hit 60% harder.',
  {show:'aa',on:{cast:(g, b, key) => { if (key==='q') { b.n = 2; g.hero.cd.aa = 0 } },shot:(g, o, b) => { if (b.n>0) { b.n--; b.hot = (b.hot || 0)+1; g.hero.cd.aa *= .4 } },strong:(g, o, b) => b.hot>0 ? (b.hot--,1.6) : 1}})
dancer(2,'wind','Rückenwind','Tailwind','Jeder getroffene Gegner macht dich 4 Sekunden lang 5 % schneller, höchstens 40 %. Das macht auch Q stärker.','Every enemy you cut makes you 5% faster for 4 seconds, up to 40%. That makes Q stronger as well.',
  {on:stack(8,4,(v, n) => { v.ms += 5*n })})
dancer(3,'reset','Kein Halten','No Stopping','Besiegt dein Q einen Gegner, ist es sofort wieder bereit.','When your Q defeats an enemy it is ready again at once.',
  {on:{kill:(g, o, b) => { if (g.time-(o.landed ?? -9)>.45 || b.t>g.time) return; b.t = g.time+.5; later(g,.02,() => { g.hero.cd.q = Math.min(g.hero.cd.q,.2) }) }}})
dancer(3,'mirror','Spiegeltanz','Mirror Dance','Am Ziel ziehen zwei Spiegelbilder ein Kreuz aus Schnitten.','Where you land two reflections cut a cross.',
  {cast:(g, o, next) => { const to = goal(g,o); next(o); later(g,.2,() => { for (const s of [-1,1]) slash(g,ahead(to,o.a+s*.8,-120),ahead(to,o.a+s*.8,120),.5*o.part,o.round,30,'#ffd0da') }) }})
dancer(3,'death','Hauch des Todes','Breath of Death','Je weniger Health ein Gegner hat, desto härter trifft Q, bis zu doppelt so hart.','The less Health an enemy has the harder Q hits, up to twice as hard.',
  {on:{mul:(g, o, b, kind) => isQ(g,kind) ? 2-Math.max(0,o.hp)/o.max : 1}})

// --- Swarm Caller: beetles --------------------------------------------------------------------------------------------

const swarm = (...a) => row('swarm',...a)
swarm(1,'stag','Hirschkäfer','Stag Beetles','Halb so viele Käfer, aber sie sind groß und beißen mehr als doppelt so hart.','Half as many beetles, but they are large and bite more than twice as hard.',
  {cast:(g, o, next) => next({...o,many:.5}),hatch:(g, p) => { p.k *= 2.3; p.big = 1.7 }})
swarm(1,'brood','Große Brut','Large Brood','Drei Käfer mehr. Jeder beißt etwas schwächer.','Three more beetles. Each bites a little weaker.',
  {cast:(g, o, next) => next({...o,more:3}),hatch:(g, p) => { p.k *= .8; p.big = .85 }})
swarm(1,'fireflies','Glühwürmchen','Fireflies','Deine Käfer schießen aus der Ferne, statt zu beißen.','Your beetles shoot from afar instead of biting.',
  {hatch:(g, p) => { p.shoots = true; p.k *= 1.15; p.c = '#e9ff9a' }})
swarm(1,'leapers','Sprungkäfer','Leaping Beetles','Deine Käfer springen Gegner an. Der erste Biss ist viel stärker und trifft auch alle daneben.','Your beetles leap at enemies. The first bite is much stronger and also hits everyone beside them.',
  {hatch:(g, p) => { p.leaps = true }})
swarm(1,'shell','Panzerkäfer','Armoured Beetles','Jeder Käfer fängt einen Schuss ab und beißt 20 % härter.','Every beetle catches one shot and bites 20% harder.',
  {hatch:(g, p) => { p.shell = true; p.k *= 1.2 }})
swarm(2,'acid','Säure','Acid','Jeder Biss frisst sich durch die Armor von Gegnern, bis die Hälfte weg ist.','Every bite eats through the Armor of enemies until half of it is gone.',
  {on:{land:(g, o) => { o.rust = Math.max(o.rust || 0,Math.min(.5,(o.rust || 0)+.09)) }}})
swarm(2,'eggs','Eiablage','Egg Laying','Aus der Hälfte der Gegner, die ein Käfer besiegt, schlüpft ein neuer.','Half of the enemies a beetle defeats hatch a new one.',
  {on:{kill:(g, o) => { if (g.biting && g.chance(.5)) g.bug(o.x,o.y,1,6,true) }}})
swarm(2,'tough','Zähe Käfer','Tough Beetles','Deine Käfer leben 2,5 Sekunden länger.','Your beetles live 2.5 seconds longer.',
  {hatch:(g, p) => { p.left += 2.5 }})
swarm(3,'pop','Platzkäfer','Bursting Beetles','Am Ende seines Lebens platzt jeder Käfer.','At the end of its life every beetle bursts.',
  {hatch:(g, p) => { p.end = (g, p) => g.blast(p.x,p.y,66,1.1*force(g)*Math.min(2,p.k),'item','#b4e08c') }})
swarm(3,'frenzy','Raserei','Frenzy','Mit jedem lebenden Käfer beißen alle 5 % härter.','With every living beetle all of them bite 5% harder.',
  {on:{mul:g => g.biting ? 1+.05*g.pets.filter(p => p.kind==='bug').length : 1}})
swarm(3,'princess','Kleine Königin','Little Queen','Mit jedem Q schlüpft auch eine kleine Königin, die dreimal so hart beißt. Höchstens zwei leben zugleich.','Every Q also hatches a little queen that bites three times as hard. At most two live at once.',
  {cast:(g, o, next) => { next(o); if (!o.main || g.pets.filter(p => p.queen).length>1) return; const at = ahead(g.hero,o.a,40), p = g.bug(at.x,at.y,3,9,true); if (p) { p.queen = true; p.big = 2.3 } }})

// --- Time Walker: a beam with a time bubble at its end ------------------------------------------------------------------------

const time = (...a) => row('time',...a), hour = '#d9b8ff'
time(1,'road','Zeitstraße','Time Road','Der Strahl lässt auf seinem Weg zwei kleinere Zeitblasen zurück und trifft 20 % härter.','The beam leaves two smaller time bubbles along its way and hits 20% harder.',
  {cast:(g, o, next) => { const from = here(g); next(part(plus(o,{over:b => { if (o.main) for (const k of [.36,.68]) g.bubble({x:from.x+(b.x-from.x)*k,y:from.y+(b.y-from.y)*k},.62) }}),1.2)) }})
time(1,'rewind','Rückspulen','Rewind','Am Ende dreht der Strahl um und trifft auf dem Rückweg noch einmal.','At its end the beam turns around and hits again on its way back.',
  {cast:(g, o, next) => next(plus(o,{back:.8,turnAt:.02}))})
time(1,'still','Stillstand','Standstill','Wo die Zeitblase entsteht, stehen alle Gegner kurz still. Bosse werden nur langsamer.','Where the time bubble appears all enemies stand still for a moment. Bosses only get slower.',
  {bubble:(g, p) => { for (const o of g.near(p,p.r)) g.stun(o,1) }})
time(1,'aim','Zeitsprung','Time Skip','Der Strahl endet genau dort, wo deine Maus ist. Er trifft 40 % härter, und die Zeitblase ist 35 % größer.','The beam ends exactly where your mouse is. It hits 40% harder, and the time bubble is 35% larger.',
  {cast:(g, o, next) => next(part(plus(o,{left:clamp(dist(g.hero,o.pos)/1030,.07,.75)}),1.4,{size:1.35*(o.size ?? 1)}))})
time(1,'scissors','Zeitschere','Time Scissors','Zwei Strahlen fliegen auseinander, jeder mit eigener Zeitblase. Jeder macht 80 % des Schadens.','Two beams fly apart, each with a time bubble of its own. Each deals 80% of the damage.',
  {cast:(g, o, next) => { for (const s of [-1,1]) next(part(o,.8,{a:o.a+s*.24,size:.85*(o.size ?? 1)})) }})
time(2,'decay','Zerfall','Decay','Zeitblasen verletzen alle, die darin stehen.','Time bubbles hurt everyone who stands in them.',
  {bubble:(g, p) => { let wait = .2; p.tick = (g, p, dt) => { if ((wait -= dt)>0) return; wait = .4; for (const o of g.near(p,p.r)) g.harm(o,.28*force(g),'item') } }})
time(2,'thief','Zeitdieb','Time Thief','Jeder getroffene Gegner bringt Flash und deine Items 0,3 Sekunden früher zurück.','Every enemy you hit brings Flash and your items back 0.3 seconds sooner.',
  {on:{land:g => { for (const k of ['d',...g.tools()]) g.hero.cd[k] -= .3 }}})
time(2,'age','Alterung','Ageing','Gegner in Zeitblasen nehmen 22 % mehr Schaden.','Enemies in time bubbles take 22% more damage.',
  {on:{mul:(g, o) => g.pets.some(p => p.kind==='slow' && dist(p,o)<p.r) ? 1.22 : 1}})
time(3,'own','Eigenzeit','Time of Your Own','In deinen Zeitblasen läufst du 30 % schneller und greifst 50 % schneller an.','Inside your time bubbles you walk 30% faster and attack 50% faster.',
  {on:{tick:(g, b) => { const on = g.pets.some(p => p.kind==='slow' && dist(p,g.hero)<p.r+g.hero.r); if (on!==!!b.on) { b.on = on; g.dirty = true } },stat:(v, b) => { if (b.on) { v.ms += 30; v.as += 50 } }}})
time(3,'collapse','Kollaps','Collapse','Am Ende fällt jede Zeitblase in sich zusammen, zieht alle zur Mitte und trifft sie hart.','At its end every time bubble collapses, pulls everyone to the middle and hits them hard.',
  {bubble:(g, p) => { p.end = (g, p) => { pull(g,p,p.r,60); g.say('boom'); g.blast(p.x,p.y,1.1*p.r,1.4*g.qDamage(),'q',hour) } }})
time(3,'deja','Déjà-vu','Déjà Vu','Eineinhalb Sekunden später passiert dein Q an derselben Stelle noch einmal, mit 80 % des Schadens.','One and a half seconds later your Q happens again at the same place, with 80% of the damage.',
  {cast:(g, o, next) => { const at = here(g); next(o); if (o.main) later(g,1.5,() => next(part(plus(o,at),.8))) }})

const talents = list
const talentOf = Object.fromEntries(list.map(i => [i.id,i]))

// --- Choosing ---------------------------------------------------------------------------------------------------------------

// Three to choose from, if your level allows a new one. At least one belongs to your figure alone.
function offer(g) {
  const step = g.talents.length
  if (step>=talentAt.length || g.hero.level<talentAt[step]) return false
  if (g.offer) return true
  const open = list.filter(i => i.step===step+1 && (!i.who || i.who===g.kit.id)), out = []
  const draw = from => { const i = g.pick(from.filter(i => !out.includes(i))); out.push(i) }
  draw(open.filter(i => i.who))
  while (out.length<3) draw(open)
  g.offer = out.map(i => i.id).sort(() => g.random()-.5)
  return true
}

Object.assign($out,{talentAt,stepName,talents,talentOf,offer})
})
define('phase-shift/scales.js',($need, $out) => {
// What the Q and the ultimate ability of a figure grow with. The game counts with it and the shop shows it.
let mastery,ultAt; $need('phase-shift/levels.js',m => { mastery = m.mastery; ultAt = m.ultAt })
let talentOf; $need('phase-shift/talents.js',m => { talentOf = m.talentOf })
let names,rises; $need('phase-shift/view.js',m => { names = m.names; rises = m.rises })

// grow(name in German, in English, number to start with, by, more)
// by: value: .75 means 75 % of it are added · value: [1,25] means one more for every 25 of it
// wave: added with every wave · max: it never gets higher · unit: what stands behind the number · ult: see heroes.js
const grow = (de, en, n, by, more) => ({de,en,n,by,wave:0,max:Infinity,...more})
const own = (v, k) => Math.max(0,k==='cdr' ? 100*v.ha/(100+v.ha) : v[k])
function grown({n,by,wave,max,ult}, v, waves, might = 1) {
  let sum = n+wave*waves
  for (const k in by) sum += Array.isArray(by[k]) ? own(v,k)*by[k][0]/by[k][1] : own(v,k)*by[k]
  return Math.min(max,sum)*(ult ? might : 1)
}

const called = k => k==='cdr' ? names.ha[0] : k==='cd' ? 'Crit Damage' : ['as','ms'].includes(k) ? 'Bonus '+names[k][0] : names[k][0]
// Only the names of the values that make an ability stronger, for a short line
const growsWith = list => [...new Set(Object.values(list).flatMap(s => Object.keys(s.by)))].map(called).join(', ')
// The blocks for the shop, before level 6 with both ultimate abilities: what it is now and what it is made of. Green when your items have changed it.
// next: the values with another bag, then only what would change is marked
function scaling(g, t, number, next = null) {
  const one = n => n.toLocaleString(t('de-DE','en-GB'),{maximumFractionDigits:1}), space = '\u00a0', percent = t(space+'%','%'), {kit} = g, might = g.might()
  const show = (s, v) => { const n = grown(s,v,g.wave,might); return (s.unit==='s' || s.fine ? one(n) : number(Math.floor(n+1e-6)))+(s.unit==='%' ? percent : s.unit ? space+s.unit : '') }
  const mark = s => {
    const now = show(s,g.v), then = next && show(s,next)
    if (!next) return now===show(s,g.plain) ? '' : 'data-on'
    return now===then ? '' : rises(now,then)>0 ? 'data-better' : 'data-worse'
  }
  const sum = s => [...(s.n || s.wave ? [one(Math.round((s.n+s.wave*g.wave)*10)/10)] : []),...Object.entries(s.by).map(([k,b]) => `<b>${Array.isArray(b)
    ? `${one(b[0])} ${t('je','per')} ${b[1]===1 ? '1' : one(b[1])}${['as','cr','ms','cdr','ls'].includes(k) ? percent : ''}` : one(b*100)+percent} ${called(k)}</b>`)].join(' + ')
  const parts = s => s.ult && might!==1 ? `(${sum(s)}) × ${might.toLocaleString(t('de-DE','en-GB'),{maximumFractionDigits:2})}` : sum(s)
  const block = (key, name, list) => `<div><h3><kbd>${key.toUpperCase()}</kbd>${name}</h3><dl>${Object.values(list).map(s =>
    `<div ${mark(s)}><dt>${t(s.de,s.en)}</dt><dd>${show(s,g.v)}${next && show(s,next)!==show(s,g.v) ? `${space}→${space}${show(s,next)}` : ''}</dd><dd>${parts(s)}${grown(s,g.v,g.wave)>=s.max ? ` · ${t('Maximum','maximum')}` : ''}</dd></div>`).join('')}</dl></div>`
  return block('q',g.talents.length ? ` <small data-list>${g.talents.map(b => t(talentOf[b.id].de,talentOf[b.id].en).replaceAll(' ',space)).join(space+'· ')}</small>` : '',kit.scales.q)+(g.second===null ? [kit.ult,{...kit.other}] : [kit.ult]).map((u, i) => block('r',t(u.de,u.en)+` <small>${[g.ult ? `${t('Stufe','Rank')} ${g.ult}` : `${t('ab','from')} Level ${ultAt[0]}`,g.mastered && `+${mastery}${percent}`].filter(Boolean).join(' · ')}</small>`,i ? u.scales : kit.scales.r)).join('')
}

Object.assign($out,{grow,grown,growsWith,scaling})
})
define('phase-shift/ults.js',($need, $out) => {
// The second ultimate ability of every figure. At level 6 you choose between the one in heroes.js and this one.
//
// They are written like the first ones: name, text, cd, scales (g.by('r','dmg') reads them) and use(g, pos, a).
// on: works like the effect of an item while you have chosen it
let TAU,ahead,angle; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle })
let grow; $need('phase-shift/scales.js',m => { grow = m.grow })

const running = (g, kind) => g.pets.find(p => p.kind===kind && p.left>0)
const stay = (g, p) => { p.x = g.hero.x; p.y = g.hero.y }
// Where one of the runes floats around you
const runeAt = (g, p, i) => ahead(g.hero,i/p.n*TAU-p.left*.9,52)

const seconds = {
  // One shot that decides instead of many: Attack Damage and Crit
  hunter:{de:'Meisterschuss',en:'Master Shot',cd:40,sound:'charge',
    tde:'Du zielst kurz, dann fliegt ein riesiger Pfeil durch das ganze Feld. Er trifft immer kritisch.',ten:'You aim for a moment, then a giant arrow flies across the whole field. It always lands a critical hit.',
    scales:{dmg:grow('Schaden','Damage',360,{ad:11,ap:10},{wave:20,ult:true}),crit:grow('Crit Damage','Crit Damage',0,{cd:1},{unit:'%'}),wide:grow('Breite','Width',24,{cr:[1,3]},{max:52})},
    use:(g, pos, a) => {
      const o = g.near(pos,130)[0]
      g.pets.push({kind:'scope',c:'#5af4e1',x:g.hero.x,y:g.hero.y,a,left:.7,
        tick:(g, p) => { stay(g,p); if (o?.hp>0) p.a = angle(p,o) },
        end:(g, p) => { g.shoot(p.a,{n:g.by('r','dmg'),key:'r',sure:true,r:g.by('r','wide'),speed:1500,left:1.5,look:'arrow'}); g.say('snipe'); g.say('laser') }})
    }},

  // For everyone who likes to stand in the middle of it all
  bulwark:{de:'Vergeltung',en:'Payback',cd:60,sound:'block',
    tde:'Kurz prallt jeder Treffer an dir ab. Dann schlägst du zurück, mit jedem davon 15 % härter.',ten:'For a moment every hit bounces off you. Then you strike back, 15% harder for each of them.',
    scales:{dmg:grow('Schaden','Damage',130,{hp:.18,ar:2.5},{wave:6,ult:true}),time:grow('Dauer','Duration',2.6,{ar:[.1,12]},{max:4.5,unit:'s'})},
    use:g => {
      g.pets.push({kind:'oath',x:0,y:0,n:0,left:g.by('r','time'),tick:stay,end:(g, p) => {
        g.say('boom')
        g.blast(p.x,p.y,250,g.by('r','dmg')*(1+.15*p.n),'r','#ffd68a')
        for (const o of g.near(p,250)) g.stun(o,.9)
      }})
    },
    on:{hurt:(g, n) => { const p = running(g,'oath'); if (!p) return n; p.n = Math.min(12,p.n+1); return 0 }}},

  // Lives from casting Q as often as you can
  weaver:{de:'Runenchor',en:'Rune Choir',cd:50,sound:'ult',
    tde:'Sechs Sekunden lang schweben Runen um dich. Bei jedem Q wirft jede eine eigene Kugel, und Q ist doppelt so schnell bereit.',ten:'For six seconds runes float around you. With every Q each of them throws an orb of its own, and Q is ready twice as fast.',
    scales:{dmg:grow('Schaden pro Kugel','Damage per orb',22,{ap:.42,ad:.3},{wave:1.2,ult:true}),count:grow('Runen','Runes',2,{ap:[1,110]},{max:5})},
    use:g => { g.hero.cd.q = 0; g.pets.push({kind:'choir',x:0,y:0,n:Math.floor(g.by('r','count')),left:6,tick:(g, p, dt) => { stay(g,p); g.hero.cd.q -= dt }}) },
    on:{cast:(g, b, key) => {
      const p = key==='q' && running(g,'choir')
      for (let i = 0; p && i<p.n; i++) g.plans.push({left:.05+.07*i,run:() => {
        const at = runeAt(g,p,i), list = g.near(at,620), o = list[i%(list.length || 1)]
        if (o) g.shoot(angle(at,o),{...at,n:.2*g.by('r','dmg'),key:'r',single:true,r:8,c:'#cf9bff',touch:o => g.blast(o.x,o.y,66,.8*g.by('r','dmg'),'r','#cf9bff')})
      }})
    }}},

  // The more you do in these four seconds, the harder the end
  dancer:{de:'Letzter Vorhang',en:'Final Curtain',cd:50,sound:'phase',
    tde:'Vier Sekunden lang bist du schneller, und jeder Treffer hinterlässt einen Schnitt. Dann brechen alle Schnitte auf und heilen dich.',ten:'For four seconds you are faster and every hit leaves a cut. Then all cuts burst open and heal you.',
    scales:{dmg:grow('Schaden am Ende','Damage at the end',70,{ad:1.8,ap:1.8},{wave:4,ult:true}),share:grow('Anteil deiner Treffer','Share of your hits',60,{as:[1,5]},{max:100,unit:'%'})},
    use:g => {
      for (const o of g.foes) o.cut = 0
      g.hero.fast = g.time+4
      g.pets.push({kind:'curtain',x:0,y:0,left:4,tick:stay,end:(g, p) => {
        const list = g.foes.filter(o => o.cut>0 && g.ready(o)), all = list.map(o => o.cut)
        list.forEach((o, i) => {
          const d = o.r+22
          for (const s of [-1,1]) g.fx.push({kind:'streak',x:o.x-d,y:o.y-d*s,tx:o.x+d,ty:o.y+d*s,c:'#ffd3dc',end:.34,left:.34})
          g.spell(o,g.by('r','dmg')+all[i]*g.by('r','share')/100,'r')
          o.cut = 0
        })
        if (!list.length) return
        g.heal(.03*g.hero.max*Math.min(5,list.length),true)
        g.say('crit')
      }})
    },
    on:{dealt:(g, o, b, kind, full) => { if (running(g,'curtain')) o.cut = (o.cut || 0)+full }}},

  // Many beetles from many enemies at once
  swarm:{de:'Brutzeit',en:'Hatching Time',cd:55,sound:'phase',
    tde:'Du legst Eier auf die Gegner. Kurz danach platzen sie, und aus jedem schlüpft ein Käfer.',ten:'You lay eggs on the enemies. A moment later they burst, and a beetle hatches from each.',
    scales:{dmg:grow('Schaden pro Ei','Damage per egg',90,{ap:.75,ad:.9},{wave:3.5,ult:true}),count:grow('Eier','Eggs',8,{ap:[1,90]},{max:12})},
    use:g => {
      const list = g.near(g.hero,760)
      if (!list.length) return false
      for (let i = 0; i<Math.floor(g.by('r','count')); i++) {
        const o = list[i%list.length], at = ahead({x:0,y:0},i*2.4,o.r*.75)
        g.pets.push({kind:'egg',x:o.x+at.x,y:o.y+at.y,left:1.1+.07*i,born:g.time,
          tick:(g, p) => { if (o.hp>0) { p.x = o.x+at.x; p.y = o.y+at.y } else p.left = Math.min(p.left,.12) },
          end:(g, p) => { g.say('pop'); g.blast(p.x,p.y,60,g.by('r','dmg'),'item','#b4e08c'); g.bug(p.x,p.y,1,7,true) }})
      }
    }},

  // A place that belongs to you, for enemies that stand still
  time:{de:'Turmuhr',en:'Tower Clock',cd:60,sound:'freeze',
    tde:'Eine riesige Uhr auf dem Boden bremst alle darin. Ihr Zeiger verletzt, wen er streift. Um zwölf trifft sie alle doppelt so hart.',ten:'A giant clock on the ground slows everyone on it. Its hand hurts whoever it sweeps over. At twelve it hits everyone twice as hard.',
    scales:{dmg:grow('Schaden pro Zeiger','Damage per hand',90,{ap:2.4,ad:1.8},{wave:5,ult:true}),count:grow('Zeiger','Hands',1,{cdr:[1,22]},{max:3}),size:grow('Größe','Size',190,{ap:[1,4]},{max:290})},
    use:(g, pos) => {
      const o = g.near(pos,260)[0] ?? pos, n = Math.floor(g.by('r','count'))
      g.pets.push({kind:'bigclock',...g.point(o.x,o.y),r:g.by('r','size'),a:-TAU/4,n,left:4,
        tick:(g, p, dt) => {
          const step = TAU/4*dt
          for (const o of g.near(p,p.r)) {
            g.chill(o,.4,.3)
            const a = angle(p,o)
            for (let i = 0; i<n; i++) if (((a-p.a-i/n*TAU)%TAU+TAU)%TAU<step) { g.spell(o,g.by('r','dmg'),'r'); g.stun(o,.4) }
          }
          p.a += step
        },
        end:(g, p) => { g.say('boss'); g.blast(p.x,p.y,p.r,2*g.by('r','dmg'),'r','#ffd98a'); for (const o of g.near(p,p.r)) g.stun(o,.8) }})
    }}
}

Object.assign($out,{runeAt,seconds})
})
define('phase-shift/heroes.js',($need, $out) => {
// The six figures you can play. Each has its own Q, its own strength, its own ultimate ability and
// other values to start with. What opens a figure and what its trial is, is in unlocks.js.
//
// c: its colour in the menu
// s: values that differ from the normal start · up: what every level adds, as in League · cd: seconds until Q is ready again
// q(g, {a, part, pos, round, main}): a is the direction, part how much of the damage it does. round keeps who
//   this one Q has met and defeated, also when it strikes several times. main: it is the Q itself, not an
//   echo of it. Everything else in there comes from the upgrades in talents.js
// shoots: its Q can fly back to you. Every other Q strikes a second time instead.
// scales: what the numbers of Q and of the ultimate ability grow with, always in more than one way.
//   g.by('q','dmg') reads one of them, scales.js explains how they are written
//   ult: this number gets bigger with the steps of the ultimate ability and with the trial
//   crit in q: all abilities of this figure can land critical hits, and this is how hard they are
// on: works like the effect of an item, b is g.self and keeps the counters
// ult: its name, what it does, seconds until it is ready again · other: the second one, see ults.js
let TAU,ahead,angle,dist; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; dist = m.dist })
let grow; $need('phase-shift/scales.js',m => { grow = m.grow })
let seconds; $need('phase-shift/ults.js',m => { seconds = m.seconds })

const pale = '#5af4e1'
// The trial of a figure makes its ultimate ability stronger. Something counts once when a Q has reached n enemies.
const reach = (g, set, o, n) => { if (!o.silent && !set.has(o)) { set.add(o); if (set.size===n) g.trial() } }

// Something flies ahead. What upgrades have added to it is in shot.
function fly(g, {a,part,shot = {}}, {touch, over, turned, r = 10, ...more}) {
  const {side = 0, wide = 1, touch:touches = [], over:ends = [], ...rest} = shot, p = ahead(g.hero,a+TAU/4,side)
  g.shoot(a,{part,x:p.x,y:p.y,...more,...rest,r:r*wide,turned,touch:(o, b) => { touch?.(o,b); for (const f of touches) f(o,b) },over:b => { over?.(b); for (const f of ends) f(b) }})
}
// The orb of the Rune Weaver bursts at a place, first is the one it has hit.
function burst(g, first, n, strong, {size = 1, burst:more = []}) {
  const r = (strong ? 104 : 80)*size, all = new Set([first,...g.near(first,r)])
  g.blast(first.x,first.y,r,g.qDamage()*n,'q','#cf9bff')
  if (strong) for (const x of all) if (x.dead && !x.silent) g.trial()
  for (const f of more) f(first,r,n,strong,all)
}
// A cut through everyone between two places. Answers how many it has hit.
function slash(g, from, to, part, round, wide = 30, c = '#eafffb') {
  g.fx.push({kind:'streak',x:from.x,y:from.y,tx:to.x,ty:to.y,c,end:.24,left:.24,wide:wide/30})
  const all = g.along(from,to,wide)
  for (const o of all) { g.spell(o,g.qDamage()*part,'q'); if (o.dead) reach(g,round.dead,o,2) }
  return all.length
}

const heroes = [
  {id:'hunter',c:'#5af4e1',de:'Phasenjäger',en:'Phase Hunter',s:{cr:20},up:{hp:107,ar:4.4,ad:3,as:2.5,rg:.12},cd:1.65,shoots:true,
    qde:'Ein Strahl fliegt durch alle Gegner.',qen:'A beam flies through all enemies.',
    pde:'Alles, was du wirfst, kann kritisch treffen, auch Q und Ult.',pen:'Everything you throw can land a critical hit, even your Q and your ultimate.',
    scales:{ // arrows for Attack Damage and Attack Speed, one wide beam for Ability Power
      q:{dmg:grow('Schaden','Damage',27,{ad:.75,ap:.9},{wave:1.9}),wide:grow('Breite','Width',10,{ap:[1,25]},{max:30}),crit:grow('Crit Damage','Crit Damage',50,{cd:.5},{unit:'%'})},
      r:{dmg:grow('Schaden pro Strahl','Damage per beam',10,{ad:.4,ap:.45},{wave:.75,ult:true}),count:grow('Strahlen','Beams',25,{as:[1,6]},{max:60})}},
    q:(g, o) => fly(g,o,{r:g.by('q','wide'),back:g.v.back,touch:x => reach(g,o.round.met,x,3)}),on:{},
    ult:{de:'Phasensturm',en:'Phase Storm',cd:45,sound:'ult',
      tde:'Vier Sekunden lang schießt du ohne Pause Strahlen auf die nächsten Gegner.',ten:'For four seconds you fire beams at the closest enemies without a break.',
      use:g => {
        const pause = 4/Math.floor(g.by('r','count'))
        let wait = 0
        g.pets.push({kind:'fury',c:pale,x:0,y:0,left:4,tick:(g, p, dt) => {
          p.x = g.hero.x; p.y = g.hero.y
          if ((wait -= dt)>0) return
          wait += pause
          const o = g.pick(g.near(g.hero,760).slice(0,4)), a = o ? angle(g.hero,o) : g.random()*6.28
          g.shoot(a+(g.random()-.5)*.08,{n:g.by('r','dmg'),key:'r',r:.8*g.by('q','wide')})
        }})
      }}},

  {id:'bulwark',c:'#aebcf5',de:'Bollwerk',en:'Bulwark',s:{hp:730,ar:12,ad:56,range:125,ms:-3},up:{hp:122,ar:5,ad:2.6,as:1.5,rg:.2},cd:2.8,
    qde:'Ein Stampfer trifft alles um dich und gibt dir einen Schild.',qen:'A stomp hits everything around you and gives you a shield.',
    pde:'Je weniger Health du hast, desto weniger Schaden nimmst du.',pen:'The less Health you have, the less damage you take.',
    scales:{ // Health hits, Armor brings more quakes, Ability Power makes a shield mage
      q:{dmg:grow('Schaden','Damage',48,{hp:.05,ar:.5,ap:.4},{wave:1.5}),guard:grow('Schild','Shield',0,{hp:.04,ap:.25}),size:grow('Radius','Radius',150,{ap:[1,8]},{max:220})},
      r:{dmg:grow('Schaden pro Beben','Damage per quake',50,{hp:.07,ar:1},{wave:2.2,ult:true}),count:grow('Beben','Quakes',3,{ar:[1,80]},{max:7})}},
    q:(g, {part,again,size = 1,at = g.hero}) => { g.blast(at.x,at.y,(g.by('q','size')+g.hero.r)*size,g.qDamage()*part,'q',pale); if (!again) g.guard(g.by('q','guard')*part,3); g.say('thump') },
    on:{hurt:(g, n) => n*(.8+.2*g.hero.hp/g.hero.max)*(g.pets.some(p => p.kind==='fort') ? .5 : 1),
      wave:(g, b) => { b.low = false },tick:(g, b) => { if (g.hero.hp<g.hero.max*.5) b.low = true },clear:(g, b) => { if (b.low) g.trial(); b.low = false }},
    ult:{de:'Bergsturz',en:'Landslide',cd:55,sound:'ult',
      tde:'Mindestens drei Beben betäuben alles um dich. Sechs Sekunden lang nimmst du nur halben Schaden.',ten:'At least three quakes stun everything around you. For six seconds you take only half the damage.',
      use:g => {
        g.guard(.25*g.might()*g.hero.max,6)
        g.pets.push({kind:'fort',c:'#ffd68a',x:0,y:0,left:6,tick:(g, p) => { p.x = g.hero.x; p.y = g.hero.y }})
        for (let i = 0; i<Math.floor(g.by('r','count')); i++) g.plans.push({left:.05+i*.6,run:() => { const r = 170+Math.min(i,3)*65; g.say('thump'); g.blast(g.hero.x,g.hero.y,r,g.by('r','dmg'),'r','#ffd68a'); for (const o of g.near(g.hero,r)) g.stun(o,1.1) }})
      }}},

  {id:'weaver',c:'#cf9bff',de:'Runenweberin',en:'Rune Weaver',s:{hp:570,ad:45,ap:30,range:290},up:{hp:102,ar:4.4,ad:2.2,ap:3,as:1.5,rg:.12},cd:2,
    qde:'Eine Kugel, die beim ersten Gegner platzt.',qen:'An orb that bursts at the first enemy.',
    pde:'Jedes vierte Q ist doppelt so stark und gibt dir einen Schild.',pen:'Every fourth Q is twice as strong and gives you a shield.',
    scales:{ // Ability Power for the bang, Crit Chance for two orbs, Health for a huge seal
      q:{dmg:grow('Schaden','Damage',36,{ap:1,ad:.5},{wave:1.8}),guard:grow('Schild','Shield',20,{hp:.04,ap:.4}),twin:grow('Chance auf eine zweite Kugel','Chance of a second orb',0,{cr:[1,1]},{max:100,unit:'%'})},
      r:{dmg:grow('Schaden am Ende','Damage at the end',120,{ap:3.6,hp:.15},{wave:5.4,ult:true}),size:grow('Größe','Size',165,{hp:.025},{max:300})}},
    q:(g, o) => {
      const third = g.has('weaver-third'), strong = g.self.n>=(third ? 3 : 4), n = o.part*(strong ? third ? 3 : 2 : 1)
      if (strong && !o.again) g.guard(g.by('q','guard')*o.part,4)
      fly(g,{...o,part:.35*n},{single:true,r:strong ? 15 : 11,c:'#cf9bff',touch:x => burst(g,x,n,strong,o)})
      if (!o.again && g.chance(g.by('q','twin')/100)) g.plans.push({left:.14,run:() => g.q({...o,part:.8*o.part,again:true,main:false})})
    },on:{cast:(g, b, key) => { if (key==='q') b.n = b.n>=(g.has('weaver-third') ? 3 : 4) ? 1 : (b.n || 1)+1 }},
    ult:{de:'Großes Siegel',en:'Grand Seal',cd:50,sound:'ult',
      tde:'Ein Siegel auf dem Boden bremst und verletzt alle darin. Nach drei Sekunden bricht es auf.',ten:'A seal on the ground slows and hurts everyone inside. After three seconds it breaks open.',
      use:(g, pos) => {
        const o = g.near(pos,260)[0] ?? pos, at = g.point(o.x,o.y)
        let wait = 0
        g.pets.push({kind:'seal',c:'#cf9bff',...at,r:g.by('r','size'),left:3,tick:(g, p, dt) => {
          if ((wait -= dt)>0) return
          wait = .5
          for (const x of g.near(p,p.r)) { g.chill(x,.45,.8); g.spell(x,.18*g.by('r','dmg'),'r') }
        },end:(g, p) => { g.say('boom'); g.blast(p.x,p.y,p.r*1.25,g.by('r','dmg'),'r','#e6ccff') }})
      }}},

  {id:'dancer',c:'#ff8fa6',de:'Klingentänzerin',en:'Blade Dancer',s:{hp:660,ar:8,ad:70,as:25,ls:3,range:110,ms:8},up:{hp:114,ar:5,ad:3.2,as:2.5,rg:.16},cd:2.3,
    qde:'Du saust durch Gegner hindurch, bist dabei unverwundbar und heilst dich mit jedem, den du triffst.',qen:'You dash through enemies, cannot be hurt meanwhile and heal with everyone you hit.',
    pde:'Jeder Kill bringt Q eine Sekunde früher zurück.',pen:'Every kill brings Q back one second sooner.',
    scales:{ // the faster you walk the harder the dash, the faster you attack the more cuts
      q:{dmg:grow('Schaden','Damage',5,{ad:.75,ms:[4,1]},{wave:1.9}),heal:grow('Heilung pro Gegner','Healing per enemy',5,{hp:.01}),far:grow('Weite','Distance',167,{ms:[1,1]},{max:240})},
      r:{dmg:grow('Schaden pro Schnitt','Damage per cut',22,{ad:.9,ap:.9},{wave:2,ult:true}),count:grow('Schnitte','Cuts',10,{as:[1,12]},{max:30})}},
    q:(g, {a,part,round,main,far:more = 1,wide}) => {
      const h = g.hero, far = g.by('q','far')*more
      g.heal(Math.min(5,slash(g,h,ahead(h,a,far),part,round,wide))*g.by('q','heal')*part,true)
      if (!main) return
      h.dash = {a,speed:far*5,left:.2}
      h.safe = Math.max(h.safe,.32)
      g.goal = null
    },on:{kill:g => { g.hero.cd.q -= 1 }},
    ult:{de:'Zwölf Schnitte',en:'Twelve Cuts',cd:50,sound:'ult',
      tde:'Du springst mindestens zwölfmal von Gegner zu Gegner. So lange kann dich nichts treffen.',ten:'You leap from enemy to enemy at least twelve times. Nothing can hit you meanwhile.',
      use:g => {
        if (!g.near(g.hero,620).length) return false
        const count = Math.floor(g.by('r','count')), pause = 1.56/count
        let wait = 0, n = 0
        g.pets.push({kind:'cuts',x:0,y:0,left:1.7,tick:(g, p, dt) => {
          g.hero.safe = Math.max(g.hero.safe,.35)
          if ((wait -= dt)>0) return
          wait += pause
          const list = g.near(g.hero,620), o = list[n%Math.min(3,list.length || 1)]
          if (!o || n++>=count) { p.left = 0; return }
          const from = {x:g.hero.x,y:g.hero.y}, q = ahead(o,g.random()*6.28,o.r+g.hero.r+6)
          Object.assign(g.hero,g.free(q.x,q.y,g.hero.r))
          g.fx.push({kind:'streak',...from,tx:g.hero.x,ty:g.hero.y,c:'#eafffb',end:.24,left:.24})
          g.say('hit')
          g.spell(o,g.by('r','dmg'),'r')
        }})
      }}},

  {id:'swarm',c:'#b4e08c',de:'Schwarmrufer',en:'Swarm Caller',s:{ad:48,ap:15,hp:560},up:{hp:104,ar:4.2,ad:2.2,ap:3,as:1.5,rg:.12},cd:3,
    qde:'Mindestens drei Käfer schlüpfen und kämpfen für dich.',qen:'At least three beetles hatch and fight for you.',
    pde:'Aus jedem vierten Kill schlüpft noch ein Käfer.',pen:'Every fourth kill hatches another beetle.',
    scales:{ // Ability Power for more beetles, Attack Speed for faster ones, Health for a mighty queen
      q:{dmg:grow('Schaden pro Biss','Damage per bite',16,{ap:.35,ad:.27}),rate:grow('Bisse pro Sekunde','Bites per second',2.5,{as:[1,60]},{max:6,fine:true}),count:grow('Käfer','Beetles',3,{ap:[1,120]},{max:7})},
      r:{dmg:grow('Biss der Königin','Bite of the queen',55,{hp:.05,ap:.7},{wave:1.6,ult:true}),count:grow('Käfer der Königin','Beetles of the queen',13,{cdr:[1,6]},{max:22})}},
    q:(g, {a,part,many = 1,more = 0}) => { const n = Math.max(1,Math.round((Math.floor(g.by('q','count'))+more)*many*part)); for (let i = 0; i<n; i++) { const p = ahead(g.hero,a+(i-(n-1)/2)*.6,34); g.bug(p.x,p.y,1,6,true) } },
    on:{kill:(g, o, b) => { b.n = ((b.n || 0)+1)%4; if (!b.n) g.bug(o.x,o.y,1,6,true) }},
    ult:{de:'Die Königin',en:'The Queen',cd:60,sound:'ult',
      tde:'Eine riesige Käferkönigin kämpft zwölf Sekunden lang für dich und brütet ständig Käfer aus.',ten:'A giant beetle queen fights for you for twelve seconds and keeps hatching beetles.',
      use:(g, pos, a) => {
        const pause = 12/Math.floor(g.by('r','count'))
        let bite = 0, egg = .5
        g.pets.push({kind:'queen',...g.free(g.hero.x+Math.cos(a)*50,g.hero.y+Math.sin(a)*50,20),a,left:12,tick:(g, p, dt) => {
          bite -= dt
          if ((egg -= dt)<=0) { egg += pause; g.bug(p.x,p.y,1.2*g.might(),6,true) }
          const o = g.near(p,1200)[0]
          if (!o) return
          p.a = angle(p,o)
          const s = Math.min(Math.max(0,dist(p,o)-o.r-16),190*dt)
          p.x += Math.cos(p.a)*s; p.y += Math.sin(p.a)*s
          if (bite<=0 && dist(p,o)<o.r+34) { bite = .55; g.say('thump'); g.blast(o.x,o.y,70,g.by('r','dmg'),'item','#cdb3ff') }
        }})
      }}},

  {id:'time',c:'#ffd98a',de:'Zeitwanderer',en:'Time Walker',s:{hp:570,ha:15,ap:10},up:{hp:104,ar:4.2,ad:2.4,ap:2.5,as:1.5,rg:.12},cd:2.1,
    qde:'Ein Strahl. Wo er endet, vergeht die Zeit nur halb so schnell.',qen:'A beam. Where it ends, time passes half as fast.',
    pde:'Flash ist 30 % früher wieder bereit.',pen:'Flash is ready again 30% sooner.',
    scales:{ // Cooldown Reduction for the beam and a long loop, Crit Chance for a hard one, Ability Power for wide bubbles
      q:{dmg:grow('Schaden','Damage',14,{ad:.4,ap:.8,cdr:[3,1]},{wave:1.5}),size:grow('Zeitblase','Time bubble',90,{ap:[1,5]},{max:190})},
      r:{time:grow('Dauer','Duration',3.1,{cdr:[.1,3]},{max:6,unit:'s'}),lift:grow('Mehr Schaden','More damage',45,{cr:[1,2]},{unit:'%',ult:true})}},
    q:(g, o) => { const end = b => { if (o.main) g.bubble(b,o.size) }; fly(g,o,{c:'#d9b8ff',left:.36,turned:end,over:b => { if (!b.home) end(b) }}) },
    on:{kill:(g, o) => { if (o.slowLeft>0 || g.pets.some(p => p.kind==='stop' || p.kind==='slow' && dist(p,o)<p.r)) g.trial() },
      stat:v => { v.flash *= .7 },mul:g => g.pets.some(p => p.loop) ? 1+g.by('r','lift')/100 : 1,tick:(g, b, dt) => { if (g.pets.some(p => p.loop)) for (const k of ['aa','q','d',...g.tools()]) g.hero.cd[k] -= 2*dt }},
    ult:{de:'Zeitschleife',en:'Time Loop',cd:70,sound:'freeze',
      tde:'Mindestens dreieinhalb Sekunden lang steht alles still, nur du nicht. Alles ist sofort bereit, lädt dreimal so schnell und trifft mindestens 50 % härter.',ten:'For at least three and a half seconds everything stands still except you. All is ready at once, recharges three times as fast and hits at least 50% harder.',
      use:g => { g.pets.push({kind:'stop',loop:true,x:0,y:0,left:g.by('r','time')}); for (const k of ['aa','q','d',...g.tools()]) g.hero.cd[k] = 0; g.spark(g.hero.x,g.hero.y,'#d9b8ff',420,.6) }}}
]
for (const h of heroes) h.other = seconds[h.id]
const heroOf = Object.fromEntries(heroes.map(h => [h.id,h]))

Object.assign($out,{slash,heroes,heroOf})
})
define('phase-shift/unlocks.js',($need, $out) => {
// What has to be earned first: figures, stronger ultimate abilities, items and rooms.
//
// One row: what opens, which number counts, how high it has to be, and for trials how many points in
// total count as well. The numbers come from profile.js.
// trial: the task of a figure, only what you do with this figure counts
// sum: all points ever, whoever you played · best: most points in one run · wave: furthest wave
let heroOf; $need('phase-shift/heroes.js',m => { heroOf = m.heroOf })
let byId; $need('phase-shift/items.js',m => { byId = m.byId })
let mastery; $need('phase-shift/levels.js',m => { mastery = m.mastery })
let moonOf; $need('phase-shift/moons.js',m => { moonOf = m.moonOf })
let wayOf; $need('phase-shift/ways.js',m => { wayOf = m.wayOf })

// How to say each condition. n is already written like a number.
const words = {
  sum:n => [`Sammle insgesamt ${n} Punkte`,`Collect ${n} points in total`],
  best:n => [`Hole ${n} Punkte in einem Lauf`,`Get ${n} points in one run`],
  wave:n => [`Erreiche Welle ${n}`,`Reach wave ${n}`],
  kills:n => [`Besiege ${n} Gegner`,`Defeat ${n} enemies`],
  bosses:n => [`Besiege ${n} Bosse`,`Defeat ${n} bosses`],
  elites:n => [`Besiege ${n} Elite-Gegner`,`Defeat ${n} elite enemies`],
  casts:n => [`Setze ${n} Fähigkeiten ein`,`Use ${n} abilities`],
  flashes:n => [`Benutze ${n}-mal Flash`,`Use Flash ${n} times`],
  ults:n => [`Setze ${n}-mal eine Ult ein`,`Use an ultimate ${n} times`],
  crits:n => [`Lande ${n} kritische Treffer`,`Land ${n} critical hits`],
  clean:n => [`Schaffe ${n} Wellen ohne Treffer`,`Clear ${n} waves without being hit`],
  unhurt:n => [`Schaffe ${n} Wellen am Stück ohne Treffer`,`Clear ${n} waves in a row without being hit`],
  brink:n => [`Überstehe ${n}-mal eine Welle mit fast keinem Leben`,`Survive a wave with almost no life ${n} times`],
  cores:n => [`Sammle ${n} Kerne`,`Collect ${n} cores`],
  upgrades:n => [`Verbessere ${n}-mal ein Item`,`Upgrade an item ${n} times`],
  perfect:n => [`Bringe ${n} Items auf die höchste Stufe`,`Raise ${n} items to the highest step`],
  twists:n => [`Schaffe ${n} besondere Wellen`,`Clear ${n} special waves`],
  ways:n => [`Betritt ${n} Räume`,`Enter ${n} rooms`],
  events:n => [`Geh in ${n} ungewisse Räume`,`Enter ${n} unknown rooms`],
  thieves:n => [`Fange ${n} Punktediebe`,`Catch ${n} point thieves`],
  purse:n => [`Hab nach einem Boss ${n} Punkte in der Tasche`,`Have ${n} points in your pocket after a boss`],
  streak:n => [`Besiege ${n} Gegner schnell nacheinander`,`Defeat ${n} enemies in quick succession`],
  comboCount:n => [`Finde ${n} Kombos`,`Find ${n} combos`],
  itemCount:n => [`Trage ${n} verschiedene Items`,`Carry ${n} different items`],
  foeCount:n => [`Begegne ${n} Arten von Gegnern`,`Meet ${n} kinds of enemies`],
  'trial:hunter':n => [`Triff ${n}-mal mit einem Q mindestens 3 Gegner`,`Hit at least 3 enemies with one Q ${n} times`],
  'trial:bulwark':n => [`Fall in ${n} Wellen unter halbe Health und überstehe sie`,`Drop below half Health in ${n} waves and survive them`],
  'trial:weaver':n => [`Besiege ${n} Gegner mit dem starken vierten Q`,`Defeat ${n} enemies with the strong fourth Q`],
  'trial:dancer':n => [`Besiege ${n}-mal mit einem Q mindestens 2 Gegner`,`Defeat at least 2 enemies with one Q ${n} times`],
  'trial:swarm':n => [`Lass deine Käfer ${n} Gegner besiegen`,`Let your beetles defeat ${n} enemies`],
  'trial:time':n => [`Besiege ${n} verlangsamte Gegner`,`Defeat ${n} slowed enemies`],
  'moon:new':() => ['Schaffe alle 100 Wellen auf Neumond','Clear all 100 waves on the New Moon'],
  'moon:half':() => ['Schaffe alle 100 Wellen auf Halbmond','Clear all 100 waves on the Half Moon'],
  wins:n => n==='1' ? ['Schaffe alle 100 Wellen','Clear all 100 waves'] : [`Schaffe ${n}-mal alle 100 Wellen`,`Clear all 100 waves ${n} times`]
}

const unlocks = [
  // Moons: the first one is always there, each opens the next one
  ['moon:half','moon:new',1],['moon:full','moon:half',1],
  // Figures: the hunter is always there
  ['hero:bulwark','wave',10],['hero:weaver','casts',300],['hero:dancer','clean',30],['hero:swarm','kills',1500],['hero:time','best',30000],
  // Trials: every figure has one, it makes its ultimate ability stronger. The sum of all points counts too.
  ['ult:hunter','trial:hunter',20,30000],['ult:bulwark','trial:bulwark',5,70000],['ult:weaver','trial:weaver',60,130000],
  ['ult:dancer','trial:dancer',25,220000],['ult:swarm','trial:swarm',500,360000],['ult:time','trial:time',150,600000],
  // Prismatic items. Eleven of them are there from the beginning.
  ['item:winzling','flashes',150],['item:vier-seelen','twists',10],['item:allesfresser','kills',800],['item:glaskanone','crits',400],['item:krone-ohne-kratzer','unhurt',5],
  ['item:sternenspeer','best',12000],['item:zockerhand','purse',4000],['item:wundertuete','itemCount',30],['item:zweites-leben','brink',3],['item:zeitzuender','wave',25],
  ['item:drachenherz','bosses',12],['item:spiegelkoenig','comboCount',10],['item:zeitmaschine','casts',1500],['item:nachthimmel','sum',60000],['item:blutkelch','elites',60],
  ['item:goldene-hand','thieves',10],['item:kernreaktor','cores',250],['item:weltenkette','wave',40],['item:kriegstrommel','streak',12],['item:federleicht','flashes',500],
  ['item:eiszeit','sum',100000],['item:phoenixfeder','brink',8],['item:alchemistenkoffer','events',20],['item:sammlerkrone','comboCount',25],['item:dauerfeuer','kills',3500],
  ['item:chaoswuerfel','ways',120],['item:schattenkrone','elites',200],['item:waage','itemCount',90],['item:gluecksrad','perfect',3],['item:uhrwerkherz','upgrades',40],
  ['item:joker','comboCount',15],['item:leihausweis','itemCount',45],['item:verstaerker','comboCount',35],['item:chamaeleon','foeCount',35],['item:schachuhr','bosses',20],
  ['item:schneeballsystem','kills',2000],['item:filmrolle','sum',40000],['item:wunderlampe','events',12],
  // Other items
  ['item:doppelgaenger','comboCount',5],['item:schwarzes-loch','bosses',5],['item:titanenform','wave',20],['item:zeitstopp','ults',10],['item:meteor','best',20000],
  ['item:tarnkappe','clean',15],['item:verwandlungsstab','foeCount',30],['item:enterhaken','ways',40],['item:werkzeugtasche','upgrades',10],['item:kompass','events',8],
  ['item:schatzkarte','cores',80],['item:schneekugel','twists',5],['item:notizbuch','comboCount',3],['item:kopfgeldbrief','elites',20],['item:blutvertrag','brink',1],['item:gluecksklee','thieves',3],
  ['item:testament','brink',2],['item:generalschluessel','ways',25],['item:schuldschein','purse',2500],['item:geisterzug','ults',5],['item:flutwelle','wave',18],['item:buecherwurm','comboCount',8],
  ['item:wanderpokal','best',8000],['item:adventskalender','twists',3],['item:rucksack','itemCount',15],['item:goldene-kugel','crits',100],['item:rote-karte','clean',5],['item:matroschka','brink',5],
  // Rooms of the map
  ['way:vault','bosses',3],['way:prism','wave',30],['way:anvil','upgrades',5],['way:duel','elites',30],['way:rift','ways',60],['way:hatch','kills',400],
  ['way:echo','casts',600],['way:arsenal','crits',150],['way:maw','wave',15],['way:poster','cores',40],['way:pawn','itemCount',20],['way:bridge','clean',8]
].map(([id,key,n,sum]) => ({id,key,n,sum,type:id.split(':')[0],what:id.slice(id.indexOf(':')+1)}))
const lockOf = Object.fromEntries(unlocks.map(u => [u.id,u]))

const plain = (n, lang) => n.toLocaleString(lang==='en' ? 'en-GB' : 'de-DE')
const task = (u, lang) => words[u.key](u.n>=1000 ? plain(u.n,lang) : String(u.n))[lang==='en' ? 1 : 0]
const other = (u, lang, now) => u.sum ? `${lang==='en' ? 'or' : 'oder'} ${plain(Math.min(Math.floor(now),u.sum),lang)}\u00a0/\u00a0${plain(u.sum,lang)} ${lang==='en' ? 'points in total' : 'Punkte insgesamt'}` : ''
// The name of the thing that opens
function title(u, lang) {
  const x = {hero:heroOf,ult:heroOf,item:byId,way:wayOf,moon:moonOf}[u.type][u.what]
  return u.type==='ult' ? `${lang==='en' ? 'Ultimate' : 'Ult'} +${mastery}${lang==='en' ? '' : '\u00a0'}% (${x[lang]})` : x[lang]
}

Object.assign($out,{unlocks,lockOf,task,other,title})
})
define('phase-shift/book-view.js',($need, $out) => {
// The file in the lobby. Everything you have found is in here, and hints for what is still missing.
let combos,fitting; $need('phase-shift/combos.js',m => { combos = m.combos; fitting = m.fitting })
let figure; $need('phase-shift/figures.js',m => { figure = m.figure })
let kinds; $need('phase-shift/foes.js',m => { kinds = m.kinds })
let byId,items; $need('phase-shift/items.js',m => { byId = m.byId; items = m.items })
let about,clues,riddles; $need('phase-shift/lore.js',m => { about = m.about; clues = m.clues; riddles = m.riddles })
let changes; $need('phase-shift/map-view.js',m => { changes = m.changes })
let moonSign; $need('phase-shift/moons.js',m => { moonSign = m.moonSign })
let events; $need('phase-shift/rooms.js',m => { events = m.events })
let twists; $need('phase-shift/twists.js',m => { twists = m.twists })
let lockOf,other,task,title,unlocks; $need('phase-shift/unlocks.js',m => { lockOf = m.lockOf; other = m.other; task = m.task; title = m.title; unlocks = m.unlocks })
let image,speaker,symbol; $need('phase-shift/view.js',m => { image = m.image; speaker = m.speaker; symbol = m.symbol })
let ways; $need('phase-shift/ways.js',m => { ways = m.ways })

const groups = [['teil','Teile','Parts'],['klein','Kleine Items','Small items'],['mittel','Mittlere Items','Medium items'],['angriff','Angriff','Attack'],['magie','Magie','Magic'],['tank','Schutz','Defence'],['extra','Extras','Extras'],['koennen','Fähigkeiten','Abilities'],['trophaee','Trophäen','Trophies'],['prisma','Prismatisch','Prismatic'],['fluch','Verflucht','Cursed']]
const family = {teil:['ein Teil','a part'],klein:['ein kleines Item','a small item'],mittel:['ein mittleres Item','a medium item'],trophaee:['eine Trophäe','a trophy'],angriff:['ein Angriffs-Item','an attack item'],magie:['ein Magie-Item','a magic item'],tank:['ein Schutz-Item','a defence item'],extra:['ein Extra','an extra'],koennen:['eine Fähigkeit','an ability'],prisma:['ein prismatisches Item','a prismatic item'],fluch:['ein verfluchtes Item','a cursed item']}
const pages = [['items','Items','Items'],['combos','Kombos','Combos'],['foes','Gegner','Enemies'],['world','Räume & Wellen','Rooms & waves'],['open','Freischalten','Unlocks']]

function openBook(root, profile, {t, lang, number, done}) {
  const {file} = profile, talk = speaker(t,number), {name} = talk, stock = items.filter(i => i.k!=='saft')
  let page = 'items', picked = ''
  const seen = id => file.items.has(id), bar = (part, all) => `<i class="phase-meter"><u style="transform:scaleX(${Math.min(1,part/all).toFixed(3)})"></u></i>`
  const unknown = '<b class="phase-blank" aria-hidden="true">?</b>'

  // What the file knows about the partners of an item. With two of three found, the hint gets precise.
  function hints(id) {
    return fitting(id).map(c => {
      const text = t(c.text.de,c.text.en)
      if (file.combos.has(c.id)) return `<li data-on><h4>${t(c.de,c.en)}</h4><div class="phase-pair">${c.need.map(n => image(n,name(n))).join('<span>+</span>')}</div><p>${talk.say(text)}</p></li>`
      const left = c.need.filter(n => n!==id), missing = left.filter(n => !seen(n)), three = left.length>1
      const clue = id => t(`„${clues[id].de}.“`,`“${clues[id].en}.”`)
      if (!three) return `<li><p>${t('Passt zu:','Goes with:')} ${clue(left[0])}</p></li>`
      if (missing.length>1) return `<li><p>${t('Zu dritt, eins davon:','A set of three, one of them:')} ${clue(left[0])}</p></li>`
      const last = byId[missing[0] ?? left[1]], other = byId[left.find(n => n!==last.id)]
      return `<li data-near><p>${t(`Zu dritt mit ${other.de}. Das dritte ist ${family[last.k][0]} für ${number(last.p)} Punkte und beginnt mit „${last.de[0]}“:`,`A set of three with ${other.en}. The third is ${family[last.k][1]} for ${number(last.p)} points and starts with “${last.en[0]}”:`)} ${clue(last.id)} ${talk.plus(last.s)}</p></li>`
    }).join('')
  }
  function item() {
    const i = byId[picked]
    if (!i) return `<p>${t('Tippe auf ein Item. Dort steht auch, was dazu passt.','Tap an item. It also tells you what goes with it.')}</p>`
    if (!seen(picked)) {
      const lock = lockOf['item:'+picked]
      return `<h3>${t('Noch nicht getragen','Not carried yet')}</h3><p>${lock && !profile.open(lock.id) ? task(lock,lang)+'.' : i.secret ? t('Das verkauft niemand. Jemand trägt es bei sich.','Nobody sells this. Someone carries it.') : i.grown ? t('Das verkauft niemand. Es wächst aus etwas Kleinem.','Nobody sells this. It grows out of something small.') : i.trophy ? t('Ein Boss lässt es zurück. Nur der nächste Shop hat es dann.','A boss leaves it behind. Only the next shop has it then.') : t('Kauf es einmal, dann steht hier alles.','Buy it once and everything is written here.')}</p>`
    }
    const list = hints(picked)
    return `<div class="phase-goods"><article class="${i.k}">${image(i.id)}<div><h3>${name(i.id)}</h3><p class="phase-values">${talk.pieces(i.s)}</p></div><p>${talk.about(i) || t('Teil für größere Items.','Part of bigger items.')}</p></article></div>${list ? `<ul>${list}</ul>` : ''}`
  }
  const parts = {
    items:() => `<div class="phase-list">${groups.map(([k,de,en]) => { const all = stock.filter(i => i.k===k); return `<h3>${t(de,en)} <small>${all.filter(i => seen(i.id)).length} / ${all.length}</small></h3>
      <div class="phase-tiles">${all.map(i => `<button data-do="pick" data-at="${i.id}" class="${i.k}" aria-pressed="${picked===i.id}" aria-label="${seen(i.id) ? name(i.id) : t('Unbekannt','Unknown')}">${seen(i.id) ? image(i.id) : unknown}</button>`).join('')}</div>` }).join('')}</div><aside>${item()}</aside>`,
    combos:() => {
      const found = combos.filter(c => file.combos.has(c.id))
      return `<div class="phase-list"><h3>${t('Gefunden','Found')} <small>${found.length} / ${combos.length}</small></h3>${bar(found.length,combos.length)}
        ${found.length ? `<ul>${found.map(c => `<li data-on><h4>${t(c.de,c.en)}</h4><div class="phase-pair">${c.need.map(n => image(n,name(n))).join('<span>+</span>')}</div><p>${talk.say(t(c.text.de,c.text.en))}</p></li>`).join('')}</ul>` : `<p>${t('Trage zwei Items, die zusammengehören. Tipps stehen bei jedem Item.','Carry two items that belong together. Every item has hints.')}</p>`}</div>`
    },
    foes:() => {
      const old = id => file.nemesis?.id===id, met = id => file.foes.has(id), known = id => met(id) || old(id), draw = id => figure((old(id) ? 'scar:' : '')+id), all = Object.values(kinds).filter(k => k.id!=='moon'), k = kinds[picked]
      const tiles = list => `<div class="phase-tiles">${list.map(k => `<button data-do="pick" data-at="${k.id}" aria-pressed="${picked===k.id}" aria-label="${known(k.id) ? t(k.de,k.en) : t('Unbekannt','Unknown')}">${known(k.id) ? draw(k.id) : unknown}</button>`).join('')}</div>`
      const row = (de, en, list) => `<h3>${t(de,en)} <small>${list.filter(k => met(k.id)).length} / ${list.length}</small></h3>${tiles(list)}`
      return `<div class="phase-list">${row('Gegner','Enemies',all.filter(k => !k.boss))}${row('Bosse','Bosses',all.filter(k => k.boss))}</div>
        <aside>${k && about[k.id] ? known(k.id) ? `<div class="phase-hero">${draw(k.id)}</div><h3>${t(k.de,k.en)}</h3><p>${t(about[k.id].de,about[k.id].en)}</p>${old(k.id) ? `<p class="phase-grudge">${t(`Dein Erzfeind. Hat dich in Welle ${file.nemesis.wave} besiegt.`,`Your nemesis. Defeated you in wave ${file.nemesis.wave}.`)}</p>` : ''}${k.from ? `<p class="phase-values">${t('Ab Welle','From wave')} ${k.from}</p>` : ''}` : `<h3>${t('Noch nicht besiegt','Not defeated yet')}</h3>${k.from ? `<p>${t('Kommt ab Welle','Comes from wave')} ${k.from}.</p>` : ''}${riddles[k.id] ? `<p>${t(riddles[k.id].de,riddles[k.id].en)}</p>` : ''}` : `<p>${t('Tippe auf einen Gegner.','Tap an enemy.')}</p>`}</aside>`
    },
    world:() => {
      const part = (de, en, list, set, icon) => `<h3>${t(de,en)} <small>${list.filter(x => set.has(x.id)).length} / ${list.length}</small></h3><ul>${list.filter(x => set.has(x.id)).map(x => `<li data-on><h4>${symbol(x.icon ?? icon)}${t(x.de,x.en)}</h4><p>${[t(x.text.de,x.text.en),x.m && changes(x.m,t).join(', ')].filter(Boolean).join(' ') || t('Eine Welle wie immer.','A normal wave.')}</p></li>`).join('')}</ul>`
      return `<div class="phase-list">${part('Räume','Rooms',ways,file.ways)}${part('Besondere Wellen','Special waves',twists,file.twists,'star')}${part('Begegnungen','Encounters',events,file.events,'ask')}</div>`
    },
    open:() => `<div class="phase-list"><h3>${t('Punkte insgesamt','Points in total')} <small>${number(file.sum)}</small></h3>
      ${[['moon','Monde','Moons'],['hero','Figuren','Figures'],['ult','Meisterprüfungen','Trials'],['item','Items','Items'],['way','Räume','Rooms']].map(([type,de,en]) => { const all = unlocks.filter(u => u.type===type)
        return `<h3>${t(de,en)} <small>${all.filter(u => profile.open(u.id)).length} / ${all.length}</small></h3><ul>${all.map(u => { const yes = profile.open(u.id), now = Math.min(u.n,profile.value(u.key)); return `<li ${yes ? 'data-on' : ''}><h4>${type==='item' ? yes ? image(u.what) : unknown : type==='moon' ? moonSign(u.what) : ''}${title(u,lang)}</h4><p>${talk.say(task(u,lang))}${yes ? ' ✓' : ` · ${number(now)}${u.sum ? `<br>${other(u,lang,file.sum)}` : ''}`}</p>${yes ? '' : bar(...u.sum && file.sum/u.sum>now/u.n ? [file.sum,u.sum] : [now,u.n])}</li>` }).join('')}</ul>` }).join('')}</div>`
  }
  function show(focus) {
    const old = root.querySelector('.phase-list'), kept = focus==='page' ? 0 : root.scrollTop, deep = focus==='page' ? 0 : old?.scrollTop || 0
    root.innerHTML = `<div class="phase-book" data-page="${page}"><header><h2 id="phase-title" tabindex="-1">${t('Akte','File')}</h2>
      <nav>${pages.map(([id,de,en]) => `<button data-do="page" data-at="${id}" aria-pressed="${id===page}">${t(de,en)}</button>`).join('')}</nav><button data-do="close">${t('Schließen','Close')}</button></header>
      <div class="phase-pages">${parts[page]()}</div></div>`
    root.scrollTop = kept
    root.querySelector('.phase-list').scrollTop = deep
    ;(focus && focus!=='start' && root.querySelector(focus==='page' ? `[data-at="${page}"]` : `[data-at="${focus}"]`) || root.querySelector('h2')).focus({preventScroll:true})
  }
  root.onclick = e => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.do==='close') { root.onclick = null; root.replaceChildren(); return done() }
    if (b.dataset.do==='page') { page = b.dataset.at; picked = ''; return show('page') }
    picked = b.dataset.at
    show(picked)
    root.querySelector('aside')?.scrollIntoView({block:'nearest'})
  }
  show('start')
}

Object.assign($out,{groups,openBook})
})
define('phase-shift/recap.js',($need, $out) => {
// The look back after a defeat: who hit you in the last seconds, with what, and how hard.
// game.js notes every hit in g.blows as {t, id, how, n, left}.
let byId; $need('phase-shift/items.js',m => { byId = m.byId })
let kinds; $need('phase-shift/foes.js',m => { kinds = m.kinds })

const hows = {
  shot:['Geschoss','Shot'],touch:['Berührung','Touch'],thorns:['Dornen','Thorns'],burst:['Explosion','Explosion'],pool:['Fläche am Boden','Ground'],
  mine:['Mine','Mine'],ring:['Druckwelle','Shockwave'],leap:['Sprung','Leap'],lob:['Wurf','Throw'],circle:['Einschlag','Impact'],line:['Strahl','Beam'],
  charge:['Ansturm','Charge'],cone:['Hieb','Sweep'],half:['Schnitt','Cut'],gaze:['Blick','Gaze'],twist:['',''],item:['','']
}
// What a warning on the ground was
const howOf = w => w.how ?? (w.leap ? 'leap' : w.kind==='circle' && w.lob ? 'lob' : w.kind)

const span = 10 // seconds
// The same attack of the same enemy is one row. The last hit is always there.
function recap(g, most = 3) {
  const last = g.blows.at(-1)
  if (!last || g.hero.hp>0) return null
  const hits = g.blows.filter(b => last.t-b.t<=span), rows = new Map()
  for (const b of hits) {
    const key = b.id+'/'+b.how, row = rows.get(key) ?? rows.set(key,{id:b.id,how:b.how,n:0,times:0,last:false}).get(key)
    row.n += b.n
    row.times++
    row.last = b===last
  }
  const all = [...rows.values()].sort((a, b) => b.n-a.n), list = all.slice(0,most)
  if (!list.some(r => r.last)) list[list.length-1] = all.find(r => r.last)
  return {list,sum:hits.reduce((n, b) => n+b.n,0),time:last.t-hits[0].t,flash:!(g.hero.cd.d>0)}
}

function lookBack(g, {t, number, figure, picture, symbol}) {
  const r = recap(g)
  if (!r) return ''
  const place = g.twist ?? g.way, big = Math.max(...r.list.map(x => x.n))
  const name = x => kinds[x.id] ? t(kinds[x.id].de,kinds[x.id].en) : byId[x.id] ? t(byId[x.id].de,byId[x.id].en) : place ? t(place.de,place.en) : t('Umgebung','Surroundings')
  const image = x => kinds[x.id] ? figure(x.id) : byId[x.id] ? `<img src="${picture(x.id)}" alt="">` : symbol(place?.icon ?? 'star')
  const what = x => [t(...hows[x.how] ?? ['','']),x.times>1 ? x.times+t('\u2011mal','\u00d7') : ''].filter(Boolean).join(', ')
  const time = Math.max(1,Math.ceil(r.time))
  return `<section class="phase-recap"><h2>${t('Das hat dich besiegt','What defeated you')}</h2>
    <p>${number(r.sum)} ${t('Schaden in','damage in')} ${time} ${time>1 ? t('Sekunden','seconds') : t('Sekunde','second')}${r.flash ? `, <b>${t('Flash war bereit','Flash was ready')}</b>` : ''}</p>
    <ul>${r.list.map(x => `<li ${x.last ? 'data-last' : ''}><span>${image(x)}</span><div><b>${name(x)}</b> <small>${what(x)}</small>${x.last ? `<em>${t('Letzter Treffer','Last hit')}</em>` : ''}<i><u style="transform:scaleX(${(x.n/big).toFixed(3)})"></u></i></div><strong>${number(x.n)}</strong></li>`).join('')}</ul></section>`
}

Object.assign($out,{howOf,recap,lookBack})
})
define('phase-shift/ledger.js',($need, $out) => {
// Keeps the books: how much damage every item has done in this run, and how much it has protected you.
// So you find the weakest one. The menus show it as a share of everything since you have the item.
//
// Damage counts for whoever made it: an item with its effects, everything it sends out and its combos
// (shared by the items of the combo), otherwise your figure. Items that only make others stronger get
// their part as well: once a second we look how much weaker you would be without each of them. Whoever
// made the hit has weight 1, everyone else as much as would be missing without him.
//
// Protection is what a hit would have cost you: held back by Armor, by shields and by items, taken by
// extra Health, and everything that heals you.
//
// b.did of an item: {hit, held, from}. from: what the whole run had when the item came. g.did is that sum.
let living; $need('phase-shift/awake.js',m => { living = m.living })
let placesOf; $need('phase-shift/combos.js',m => { placesOf = m.placesOf })
let grown; $need('phase-shift/scales.js',m => { grown = m.grown })

// What can do something on the field. The rest only answers with a number.
const acts = ['tick','wave','clear','shot','hit','cast','skill','land','flash','dealt','after','kill','hurt','wounded','close','healed','spill','born','low','save','walk','use','core']
const flat = ['wide','size','crit','time'] // numbers of an ability that say nothing about its damage

function ledger(g) {
  let maker = null, mine = new Map(), cuts = {}, shields = []
  const wraps = new WeakMap()
  const book = {}

  // Everything that happens in run belongs to b, also what it sends out for later
  const as = book.as = (b, run, ...rest) => {
    const before = maker, pets = g.pets.length, bolts = g.bolts.length, plans = g.plans.length, mines = g.mines.length
    maker = b ?? null
    try { return run(...rest) } finally {
      if (maker) {
        for (let i = pets; i<g.pets.length; i++) g.pets[i].maker ??= maker
        for (let i = bolts; i<g.bolts.length; i++) g.bolts[i].maker ??= maker
        for (let i = plans; i<g.plans.length; i++) g.plans[i].maker ??= maker
        for (let i = mines; i<g.mines.length; i++) g.mines[i].maker ??= maker
      }
      maker = before
    }
  }
  book.maker = () => maker

  // The same list as before, only that everyone in it signs for what he does
  book.sign = list => list.map(([b,on,i]) => {
    let own = wraps.get(b)
    if (!own) wraps.set(b,own = new Map())
    let signed = own.get(on)
    if (!signed) {
      signed = Object.create(on)
      for (const k of acts) if (on[k]) signed[k] = (...x) => as(b,on[k],...x)
      own.set(on,signed)
    }
    return [b,signed,i]
  })

  // Whose counters are whose
  book.sort = () => {
    mine = new Map()
    for (const b of g.bag) {
      b.did ??= {hit:0,held:0,from:[g.did.hit,g.did.held]}
      for (const x of [b,b.mate,...b.live ? living(b).map(([x]) => x) : []]) if (x) mine.set(x,[b])
    }
    for (const c of g.pairs) {
      const team = placesOf(g.bag,c).map(i => g.bag[i])
      for (const k of [c.id,c.id+' 2']) if (g.links[k]) mine.set(g.links[k],team)
    }
  }

  // How strong you are with these values, in four ways to do damage
  function force(v) {
    const crit = 1+Math.min(100,v.cr)/100*(v.cd/100-1), all = v.dmg*100/(100+40*(1-v.pen)), {q,r} = g.kit.scales
    const skill = (s, k) => all*v.cool**-1*(q.crit ? 1+Math.min(100,v.cr)/100*(Math.max(100,grown(k==='q' ? s.crit : q.crit,v,g.wave))/100-1) : 1)*Object.keys(s).filter(k => !flat.includes(k)).reduce((n, k) => n*Math.max(.01,grown(s[k],v,g.wave)),1)
    return {aa:all*crit*v.ad*v.rate,q:skill(q,'q')*(1+v.fan)*(1+v.back),r:skill(r,'r'),item:all*(20+g.wave+.45*(v.ad+v.ap))}
  }
  // What would be missing without each item
  let next = 0
  book.weigh = now => {
    if (!now && g.time<next) return
    next = g.time+1
    const full = force(g.v), list = g.bag.map(b => { const v = g.values(g.bag.filter(x => x!==b)); return [b,v,force(v)] })
    cuts = {}
    for (const k in full) cuts[k] = list.map(([b,,f]) => [b,1-f[k]/full[k]]).filter(([,w]) => w>.001)
    cuts.healing = list.map(([b,v]) => [b,1-v.healing/g.v.healing]).filter(([,w]) => w>.001)
    for (const k of ['ar','hp','ls','rg']) {
      const more = list.map(([b,v]) => [b,Math.max(0,g.v[k]-v[k])]), sum = Math.max(g.v[k],more.reduce((n, [,m]) => n+m,0))
      cuts[k] = sum>0 ? more.map(([b,m]) => [b,m/sum]).filter(([,w]) => w>0) : []
    }
  }

  const give = (to, k, n) => { for (const b of to ?? []) if (b.did) b.did[k] += n/to.length }
  function split(k, n, from, others) {
    const sum = others.reduce((s, [,w]) => s+w,1)
    give(mine.get(from),k,n/sum)
    for (const [b,w] of others) give(mine.get(b),k,n*w/sum)
  }
  // Damage to an enemy. boosts: [counters, factor] of everyone who made this one hit harder
  book.hit = (n, kind, boosts) => {
    if (!(n>0) || n===Infinity) return
    g.did.hit += n
    split('hit',n,maker,[...cuts[g.biting ? 'q' : kind] ?? cuts.item ?? [],...(boosts ?? []).map(([b,f]) => [b,1-1/f])])
  }
  // Protection. by: a value that did it, otherwise it was the maker
  book.held = (n, by) => {
    if (!(n>0) || n===Infinity) return
    g.did.held += n
    if (cuts[by]) for (const [b,w] of cuts[by]) give(mine.get(b),'held',n*w)
    else split('held',n,by ?? maker,cuts.healing ?? [])
  }
  // A shield only counts once it catches something
  book.shield = n => { if (!g.hero.guard) shields = []; if (n>0) shields.push([maker,n]) }
  book.caught = (n, all) => {
    if (!(n>0)) return
    const part = n/all
    for (const s of shields) { book.held(s[1]*part,s[0]); s[1] *= 1-part }
    shields = shields.filter(([,n]) => n>.01)
  }
  return book
}

// What an item has done: damage and protection, and their shares of everything since you have it.
// guards: it is there to protect you
function deeds(g, b) {
  const {hit,held,from} = b.did ?? {hit:0,held:0,from:[g.did.hit,g.did.held]}, part = (n, all) => all>0 ? Math.min(1,n/all) : 0
  const a = part(hit,g.did.hit-from[0]), c = part(held,g.did.held-from[1])
  return {hit,held,part:a,cover:c,guards:c>a,some:g.did.hit>from[0]}
}

Object.assign($out,{ledger,deeds})
})
define('phase-shift/game.js',($need, $out) => {
// The rules of Phase Shift, without picture and sound. index.js shows what happens in here.
// phase.test.js and checks/phase.mjs play it without a page.
let living; $need('phase-shift/awake.js',m => { living = m.living })
let inside,linksOf; $need('phase-shift/combos.js',m => { inside = m.inside; linksOf = m.linksOf })
let bossOrder,kinds,levelOf,roster; $need('phase-shift/foes.js',m => { bossOrder = m.bossOrder; kinds = m.kinds; levelOf = m.levelOf; roster = m.roster })
let heroOf; $need('phase-shift/heroes.js',m => { heroOf = m.heroOf })
let common; $need('phase-shift/craft.js',m => { common = m.common })
let byId,gifts,items,waits; $need('phase-shift/items.js',m => { byId = m.byId; gifts = m.gifts; items = m.items; waits = m.waits })
let bare,between,gained,haste,levelAt,might,ultRank; $need('phase-shift/levels.js',m => { bare = m.bare; between = m.between; gained = m.gained; haste = m.haste; levelAt = m.levelAt; might = m.might; ultRank = m.ultRank })
let howOf; $need('phase-shift/recap.js',m => { howOf = m.howOf })
let TAU,ahead,angle,clamp,dist,near,wrap; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; clamp = m.clamp; dist = m.dist; near = m.near; wrap = m.wrap })
let moons; $need('phase-shift/moons.js',m => { moons = m.moons })
let ledger; $need('phase-shift/ledger.js',m => { ledger = m.ledger })
let grown; $need('phase-shift/scales.js',m => { grown = m.grown })
let pickTwist,twistOf; $need('phase-shift/twists.js',m => { pickTwist = m.pickTwist; twistOf = m.twistOf })
let wayOf; $need('phase-shift/ways.js',m => { wayOf = m.wayOf })
let bossOf,go,onward; $need('phase-shift/map.js',m => { bossOf = m.bossOf; go = m.go; onward = m.onward })
let present; $need('phase-shift/rooms.js',m => { present = m.present })
let canMelt,complete,freeKey,has,meltAt,places,put,sortKeys; $need('phase-shift/shop.js',m => { canMelt = m.canMelt; complete = m.complete; freeKey = m.freeKey; has = m.has; meltAt = m.meltAt; places = m.places; put = m.put; sortKeys = m.sortKeys })
let offer,talentOf; $need('phase-shift/talents.js',m => { offer = m.offer; talentOf = m.talentOf })

const finale = 100 // the last wave
const rise = 48 // how fast numbers float up, in points a second
const actOf = wave => Math.ceil(wave/5)

const tiers = [
  [0,'Iron'],[2500,'Bronze'],[6500,'Silver'],[13000,'Gold'],[22000,'Platinum'],
  [35000,'Emerald'],[55000,'Diamond'],[80000,'Master'],[110000,'Grandmaster'],[145000,'Challenger']
]
const rank = score => tiers.filter(([min]) => score>=min).at(-1)[1]

// All numbers that decide how hard it gets, w is the wave
const tune = {
  life: w => 58*(1+.17*(w-1)+.01*(w-1)**2)*(1+.055*w+.0008*w*w), // one unit, a small enemy has about one
  // What a normal hit takes from you: a share of the life your level gives you, without any items.
  // It grows from a quarter to four tenths. So a mistake hurts, but nobody needs life items to survive one.
  share: w => .23+.002*w,
  hit: w => tune.share(w)*bare(start,middle,between(w-1)),
  armor: w => Math.max(0,(w-5)*.9),
  units: w => Math.round(4.5+.32*w),
  crowd: w => 5+6.5*(1-Math.exp(-w/45)), // units on the field at the same time
  quick: w => Math.max(.84,1-.0017*w), // warnings get shorter
  boss: w => w===finale ? 90 : 22+.6*w,
  par: units => 12.5+1.9*units, // seconds until the pace bar is empty. Slow enough that careful playing still pays
  bossPar: w => 60+.5*w,
  drain: p => .07*p/(p+30), // the share of your life that p percent of your damage give you back in one second, at most
  fling: 1, // a hit that did this much more than an enemy's whole life sends it flying
  worth: 40, // points for one unit at normal pace
  bossWorth: w => 450+10*w,
  rage: late => 1+Math.max(0,late)*.012, // once the bar is empty every further second makes hits harder
  grudge: times => 1.25+.1*Math.min(3,times) // how much more life a boss has that has defeated you, and how often it did
}

// What a level adds to a figure that is not special in any way
const middle = {hp:104,ar:4.2}
const start = {hp:600,ar:0,rg:0,ad:60,as:0,cr:10,cd:200,ls:0,ap:0,ha:0,ms:0,
  range:275,dmg:1,pen:0,size:1,pts:1,healing:1,over:0,grip:1,flash:1,tempo:1,cold:0,fan:0,back:0,leap:1,run:0,bait:1,float:0,dry:0,amp:0,sale:0,spins:0,grace:0}

// hero: who you play · locked: items and ways that are not open yet · known: combos you have already found
// practice: no waves come, nothing counts and nobody loses. The number says how strong you are: as in this wave
// load: a run that was saved with g.pack · map: choose your way, otherwise one wave follows the other
// nemesis: the boss that has defeated you, {id, wave, times}. It waits on the map from that wave on.
// will: an item from your last run that waits for you in the first shop · moon: how hard it is, 0 to 2, see moons.js
// gift: before the first wave you choose one of three small items
function newGame(width = 960, height = 570, random = Math.random, {hero:who = 'hunter', locked = new Set(), known = new Set(), load = null, map = false, mastered = false, practice = 0, nemesis = null, will = null, moon = 2, gift = false} = {}) {
  const figure = heroOf[load?.kit ?? who] ?? heroOf.hunter
  let kit = figure // the same, but with the ultimate ability you have chosen
  const hero = {x:width/2,y:height/2,vx:0,vy:0,r:11,hp:600,max:600,level:1,guard:0,guardLeft:0,safe:0,gone:0,stun:0,
    slow:0,slowLeft:0,frost:0,floor:0,last:-9,cd:{aa:0,q:0,d:0,r:0,w:0,e:0,1:0,2:0,3:0},trail:[]}
  // wide: an eighth place for items. 0: not yet, 1: brand-new, 2: the shop has told you
  const g = {width,height,random,hero,v:{...start},time:0,clock:0,par:8,wave:0,state:'fight',wait:0,stop:0,part:0,all:1,
    score:0,purse:0,kills:0,casts:0,clean:true,calm:false,focus:null,chase:true,goal:null,
    bag:[],wide:practice ? 2 : 0,woken:'',juice:{},extra:{},shards:0,talents:[],offer:null,melted:false,on:[],fresh:'',kit,self:{},links:{},locked,known,counted:0,
    cores:0,way:null,road:{},twist:null,rule:{},told:[],asked:[],perk:null,found:[],board:null,room:null,beaten:[],ult:0,second:map ? null : 0,mastered,gems:[],zone:null,
    moon,trophy:'',parcel:null,will, // the last boss that fell, what an enemy carries around, what your last run has left you
    drag:1,lean:null,chord:{now:'',last:'',n:0}, // how slow everyone else is, the rock next to you, the ability you have just used and the one before
    nemesis,fell:null,avenged:'',hint:null,called:0, // who has just defeated you, who you got back at, words for a moment (loud: also at the end of a wave), see uninvited() in map.js
    tally:{},peak:{},met:{items:new Set(),combos:new Set(),foes:new Set(),twists:new Set(),ways:new Set(),events:new Set()},
    did:{hit:0,held:0}, // all damage and protection of this run, see ledger.js
    foes:[],shots:[],bolts:[],warns:[],pools:[],mines:[],rings:[],pets:[],fx:[],rocks:[],queue:[],plans:[],fallen:[],sounds:[],blows:[],sips:{},final:null}
  g.mark = hero // who the enemies aim at
  const book = ledger(g) // who has done what
  g.order1 = bossOrder(random)

  // --- Small helpers ----------------------------------------------------------------------------

  // For the file with everything you have found: sums, best values, and what you have met
  g.count = (name, n = 1) => { g.tally[name] = (g.tally[name] || 0)+n }
  g.trial = () => g.count('trial:'+kit.id) // one step of the trial of this figure
  g.might = () => might(g.ult,g.mastered)
  // Your ultimate ability: 0 the first one, 1 the second one, null as long as you have not chosen
  g.equip = n => { g.second = n; kit = g.kit = n ? {...figure,ult:figure.other,scales:{...figure.scales,r:figure.other.scales}} : figure }
  g.top = (name, n) => { g.peak[name] = Math.max(g.peak[name] || 0,n) }
  // A factor from the way and the special wave: pts, core, life, hit, units, elite, speed, quick, crowd, boss
  g.mod = name => (g.way?.m[name] ?? 1)*(g.twist?.m[name] ?? 1)*(name==='boss' && g.perk?.rival ? 1.5 : 1)

  const sky = () => moons[g.moon]

  g.pick = list => list[Math.floor(random()*list.length)]
  g.chance = p => random()<p
  g.point = (x, y, r = 12) => ({x:clamp(x,r,g.width-r),y:clamp(y,r,g.height-r)})
  g.say = name => { if (g.sounds.length<12) g.sounds.push(name) }
  g.spark = (x, y, c, r = 34, end = .28, kind = 'ring') => g.fx.push({x,y,c,r,end,left:end,kind})
  g.word = (x, y, text, c = '#fff', size = 17, end = .8) => write({x,y,c,text,size,end,left:end,kind:'word',first:true})
  // Every number looks for a free place and all of them rise at the same speed. So none ever covers
  // another one. Without a free place a small number stays away, a big one takes the place.
  function write(f) {
    const up = w => g.calm ? 0 : (w.end-w.left)*rise, wide = w => (w.text.length+(w.n ? 1 : 0))*w.size*.31+2
    const words = g.fx.filter(w => w.kind==='word')
    const hits = (x, y) => words.filter(w => Math.abs(w.x-x)<wide(w)+wide(f) && Math.abs(w.y-up(w)-y)<(w.size+f.size)*.46)
    f.x = clamp(f.x,wide(f),g.width-wide(f))
    f.y = Math.max(f.y,14+(g.calm ? 0 : f.end*rise))
    const there = hits(f.x,f.y), step = wide(f)+Math.max(0,...there.map(wide))+2
    for (const [side,row] of [[0,0],[1,0],[-1,0],[0,1],[1,1],[-1,1]]) {
      const x = f.x+side*step, y = f.y+row*f.size
      if (x<wide(f) || x>g.width-wide(f) || hits(x,y).length) continue
      g.fx.push(Object.assign(f,{x,y}))
      return f
    }
    if (!f.first) return
    g.fx = g.fx.filter(w => !there.includes(w))
    g.fx.push(f)
    return f
  }
  g.groupOf = id => byId[id].k
  g.near = (p, r, not) => g.foes.filter(o => o!==not && ready(o) && (dist(p,o)<r+o.r || o.parts?.some(q => dist(p,q)<r+o.r*.8))).sort((a, b) => dist(p,a)-dist(p,b))
  // Everyone a line from a to b goes through, w is half of its width. parts: other places where someone can be hit
  g.along = (a, b, w, not) => g.foes.filter(o => o!==not && ready(o) && (near(a,b,o,w+o.r) || o.parts?.some(q => near(a,b,q,w+o.r*.8))))
  const ready = o => o.hp>0 && !(o.gone>0) && !(o.born>0)
  g.ready = ready
  // Calls something later. It never happens if the one who wanted it is gone by then.
  g.after = (o, wait, run) => g.plans.push({o,left:wait*g.quick,run})

  // Rocks: everyone on foot walks around them, enemy shots end there. Who floats over one can still be hit.
  const over = k => hero.fly && dist(k,hero)<k.r+hero.r
  g.inRock = (x, y, r = 0) => g.rocks.find(k => Math.hypot(k.x-x,k.y-y)<k.r+r)
  g.free = (x, y, r = 12) => { const p = g.point(x,y,r); settle(p,r); return p }
  function settle(p, r) {
    if (!p.fly) for (const k of g.rocks) {
      const d = Math.hypot(p.x-k.x,p.y-k.y), need = k.r+r
      if (d>=need) continue
      const a = d ? angle(k,p) : 0
      p.x = k.x+Math.cos(a)*need
      p.y = k.y+Math.sin(a)*need
    }
    Object.assign(p,g.point(p.x,p.y,r))
  }
  function walk(o, to, step) {
    const d = dist(o,to)
    let a = angle(o,to)
    if (!o.fly) for (const k of g.rocks) {
      const kd = dist(o,k), need = k.r+o.r+3
      if (kd>need+60 || d<kd-k.r) continue
      const ka = angle(o,k), off = wrap(a-ka), half = Math.asin(Math.min(1,need/Math.max(kd,need)))
      if (Math.abs(off)<half) a = ka+(off<0 ? -half : half)
    }
    const s = Math.min(step,d)
    o.x += Math.cos(a)*s
    o.y += Math.sin(a)*s
    if (!o.fly) settle(o,o.r)
  }
  g.walk = walk
  // How far a line gets: up to a rock, or its full length
  g.ray = (x, y, a, length, pass) => {
    let d = length, rock = null
    if (!pass) for (const k of g.rocks) {
      if (over(k)) continue
      const along = (k.x-x)*Math.cos(a)+(k.y-y)*Math.sin(a), off = Math.abs((k.x-x)*Math.sin(a)-(k.y-y)*Math.cos(a))
      if (along<0 || off>=k.r) continue
      const hit = along-Math.sqrt(k.r*k.r-off*off)
      if (hit>0 && hit<d) { d = hit; rock = k }
    }
    return {x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,d,rock}
  }

  // Keep the run and its warnings in place when the window changes shape.
  g.resize = (w, h) => {
    const sx = w/g.width, sy = h/g.height
    if (sx===1 && sy===1) return
    g.width = w
    g.height = h
    const fit = p => {
      p.x *= sx; p.y *= sy
      if (p.tx!==undefined) { p.tx *= sx; p.ty *= sy; if (p.kind==='line') p.a = Math.atan2(p.ty-p.y,p.tx-p.x) }
      for (const q of [p.from,p.home,p.goal,p.dash,...p.trail ?? [],...p.parts ?? []]) if (q?.x!==undefined && q!==p) { q.x *= sx; q.y *= sy }
    }
    for (const p of [hero,g.goal,...g.foes,...g.shots,...g.bolts,...g.warns,...g.pools,...g.mines,...g.rings,...g.pets,...g.fx,...g.rocks,...g.gems,g.zone,g.rule?.at]) if (p) fit(p)
    for (const o of [hero,...g.foes]) o.fly ? Object.assign(o,g.point(o.x,o.y,o.r)) : settle(o,o.r)
  }

  // --- Values of the hero -------------------------------------------------------------------------

  // Items add their plain values first, then they multiply, then some turn one value into another.
  g.refresh = () => {
    hero.level = levelAt(g.xp())
    g.ult = g.second===null ? 0 : ultRank(hero.level) // 0: not yet, then its step
    g.plain = own() // the values of your figure without any help
    g.reach = g.plain.range // how far it attacks then
    kit.on.stat?.(g.plain,g.self,g)
    if (!g.wide && (g.woken || complete(g.bag))) g.wide = 1
    copies()
    const ids = inside(g.bag).map(b => b.id), now = ids.join()
    if (now!==g.packed) { // two items that fit together
      g.packed = now
      g.pairs = linksOf(ids)
      for (const c of g.pairs) {
        g.met.combos.add(c.id)
        if (known.has(c.id)) continue
        known.add(c.id)
        g.found.push(c)
        g.count('combos')
      }
    }
    for (const c of g.pairs) g.links[c.id] ??= {}
    g.on = book.sign(working(g.pairs))
    book.sort()
    const v = values(g.on)
    if (v.hp!==hero.max) { // the bar keeps its share
      hero.hp = hero.hp>0 ? Math.max(1,hero.hp/hero.max*v.hp) : 0
      hero.max = v.hp
    }
    hero.r = 11*v.size
    hero.fly = v.float>0
    g.v = v
    g.dirty = false
    if (g.state!=='fight') book.weigh(true)
  }
  // An item that imitates another one looks again who that is
  const copies = () => { for (const b of g.bag) byId[b.id].on.copy?.(g,b) }
  function own() { // what your figure brings along at this level
    const v = {...start,...kit.s}
    for (const k in kit.up) v[k] += gained(kit.up[k],hero.level)
    if (kit.s.size) v.size = kit.s.size
    return v
  }
  // Everything that has an effect right now: [its counters, what it does, its plain values]
  function working(pairs) {
    const bag = inside(g.bag)
    for (const b of bag) if (byId[b.id].k==='fluch') b.free = pairs.some(c => c.need.includes(b.id)) // the curse is broken
    const list = [[g.self,kit.on,{s:{}}],...kit.ult.on ? [[{},kit.ult.on,{s:{}}]] : [],...g.talents.map(b => [b,talentOf[b.id].on,{s:{}}]),...bag.map(b => [b,byId[b.id].on,byId[b.id]]),...g.bag.filter(b => b.live).flatMap(living),...pairs.map(c => [g.links[c.id] ?? {},c.on,{s:{}}])]
    if (bag.some(b => b.id==='verstaerker')) for (const c of pairs) list.push([g.links[c.id+' 2'] ??= {},c.on,{s:{}}]) // every combo once more
    if (g.way) list.push([g.road,g.way.on,{s:{}}])
    if (g.twist) list.push([g.rule,g.twist.on,{s:{}}])
    return list
  }
  function values(list) {
    const v = own()
    for (const [b,on,i] of list) {
      for (const k in i.s) v[k] += i.s[k]*(1+.1*(b.up || 0))
      if (b.up) for (const k in gifts[i.k]) v[k] += gifts[i.k][k]*b.up
      if (b.s) for (const k in b.s) v[k] += b.s[k]*(1+.1*(b.up || 0))
      on.stat?.(v,b,g)
    }
    for (const k in g.extra) v[k] += g.extra[k]
    if (g.juice.tempo) { v.ha += 20; v.ms += 8 }
    if (g.juice.power) v.dmg *= 1.15
    for (const [b,on] of list) on.more?.(v,b,g)
    if (g.juice.life) v.hp *= 1.25
    for (const p of g.pets) if (p.kind==='titan') { v.hp *= 2; v.size *= 1.6 }
    for (const [b,on] of list) on.turn?.(v,b,g)
    v.cr = Math.min(100,v.cr)
    v.hp = Math.max(1,Math.round(v.hp))
    v.rate = Math.min(7,2.4*(1+v.as/100))
    v.cool = 100/(100+v.ha)
    return v
  }
  // How your values would be with another bag. Nothing changes and nothing counts as found.
  g.values = bag => {
    const now = g.bag
    g.bag = bag
    copies()
    try { return values(working(linksOf(inside(bag).map(b => b.id)))) } finally { g.bag = now; copies(); working(g.pairs) }
  }

  // Counted in waves: those that are done and the part of this one that you have defeated
  g.xp = () => g.wave ? g.wave-1+Math.min(1,g.part) : 0
  function learn(part) {
    g.part += part
    const before = hero.level
    if (levelAt(g.xp())===before) return
    g.refresh()
    g.top('level',hero.level)
    g.risen = g.time
    g.say('level')
    g.spark(hero.x,hero.y,'#ffdc94',hero.r*6,.9)
    g.word(hero.x,hero.y-hero.r*3-34,'Level '+hero.level,'#ffdc94',21,1.4)
  }

  // by: the value it comes from, if it is no item
  g.heal = (n, quiet, by) => {
    if (hero.hp<=0 || n<=0) return
    n *= g.v.healing
    const got = Math.min(n,hero.max-hero.hp)
    hero.hp += got
    book.held(got,by)
    if (g.v.over && n>got) g.guard(Math.min(n-got,g.v.over*hero.max-hero.guard),8,true)
    if (n>got) for (const [b,on] of g.on) on.spill?.(g,b,n-got)
    if (got>0) for (const [b,on] of g.on) on.healed?.(g,b,got)
    if (!quiet && got>hero.max*.02) g.word(hero.x,hero.y-hero.r*3-20,'+'+Math.round(got),'#78f6df',16)
  }
  // Life out of damage: p percent of it. Late in a run the damage is so huge that every percent would fill
  // you up, so there is a limit for one second. It grows with the percent: 4 % is a help, 20 % a way to live.
  // What you do not use is kept for two seconds. Every source has a limit of its own.
  g.drain = (n, p, key, by) => {
    const most = tune.drain(p)*hero.max, {left,t} = g.sips[key] ?? {left:2*most,t:g.time}
    const can = Math.min(2*most,left+most*(g.time-t)), got = Math.min(n*p/100,can)
    g.sips[key] = {left:can-got,t:g.time}
    g.heal(got,true,by)
  }
  g.guard = (n, time, plain) => {
    if (n<=0) return
    // Every new shield also keeps the old ones. Without a limit they grew until nothing could hurt you.
    const now = Math.max(hero.guard,Math.min(hero.max,hero.guard+(plain ? n : n*g.v.healing)))
    book.shield(now-hero.guard)
    hero.guard = now
    hero.guardLeft = Math.max(hero.guardLeft,time)
  }
  g.gain = (n, x, y) => {
    n = Math.round(n*g.v.pts)
    g.score += n
    g.purse += n
    if (x!==undefined && g.state==='fight') g.word(x,y+4,'+'+n,'#ffdc94',n>=300 ? 24 : 16,1)
    return n
  }

  // Cores pay for upgrades. The way decides how many of them you get.
  g.core = (n, x, y, plain) => {
    g.rest = (g.rest || 0)+n*(plain ? 1 : g.way?.m.core ?? 1)
    const got = Math.floor(g.rest+1e-9)
    if (got<1) return
    g.rest -= got
    g.cores += got
    g.count('cores',got)
    for (const [b,on] of g.on) on.core?.(g,b,got)
    if (g.state==='fight') g.word(x,y,'+'+got+' ◆','#d9b8ff',19,1)
  }

  // n is a share of what a normal hit takes in this wave.
  // by: who or what it was if there is no enemy · how: the kind of attack, for the look back at the end
  g.hurt = (n, o, {shot = false, dot = false, by = '', how = ''} = {}) => {
    if (hero.hp<=0 || hero.gone>0 || !dot && hero.safe>0) return false
    let left = n*g.power*tune.rage(g.clock-g.v.grace-g.par*Math.max(1,g.v.tempo))*(o?.elite ? 1.2 : o?.nemesis ? 1.15 : 1)
    g.last = left // what the hit was worth before any protection
    if (!dot) for (const [b,on] of g.on) if (on.hurt && left>0) { const full = left; left = on.hurt(g,left,b,o,shot); book.held(full-Math.max(0,left),b) }
    if (left<=0) {
      hero.safe = .3
      g.word(hero.x,hero.y-hero.r*3-20,'0','#bfe9ff',18)
      g.say('block')
      return false
    }
    book.held(left*g.v.ar/(100+g.v.ar),'ar')
    left *= 100/(100+g.v.ar)
    // One hit alone never takes nearly everything, not even with a curse: above half of your life only a quarter counts
    const half = hero.max/2
    if (!dot && left>half) left = half+(left-half)/4
    const held = Math.min(hero.guard,left)
    book.caught(held,hero.guard)
    hero.guard -= held
    left -= held
    book.held(Math.min(left,hero.hp),'hp')
    hero.hp -= left
    hero.last = g.time
    g.blows.push({t:g.time,id:o?.id ?? by,how:how || (shot ? 'shot' : 'touch'),n:left+held,left:Math.max(0,hero.hp)})
    if (g.blows.length>80) g.blows.splice(0,40)
    if (!dot) {
      hero.safe = .3
      g.clean = false
      g.unhurt = 0
      g.spark(hero.x,hero.y,'#ff6174',60,.34)
      g.say('hurt')
      g.pain = 1
      if (o?.elite==='blood') o.hp = Math.min(o.max,o.hp+o.max*.18)
      if (left>=1) g.word(hero.x,hero.y-hero.r*3-20,'−'+Math.round(left),'#ff8f9c',19)
      for (const [b,on] of g.on) on.wounded?.(g,b,o)
    }
    check()
    return true
  }
  // Life can also run out later, from fire or poison.
  function check() {
    if (hero.hp>0) {
      if (hero.hp<hero.max*.3) for (const [b,on] of g.on) on.low?.(g,b)
      return
    }
    for (const [b,on] of g.on) if (on.save?.(g,b)) return book.held(hero.hp,b)
    if (practice) { hero.hp = hero.max; return }
    hero.hp = 0
    g.state = 'dead'
    g.say('dead')
    const o = g.bossWave && g.foes.find(o => o.kind.grudge && o.hp>0)
    if (o) g.fell = {id:o.id,wave:g.wave,times:g.nemesis?.id===o.id ? g.nemesis.times+1 : 1}
  }
  g.check = check

  // --- Damage to enemies --------------------------------------------------------------------------

  g.chill = (o, k, time) => { o.slow = Math.max(o.slowLeft>0 ? o.slow : 0,k); o.slowLeft = Math.max(o.slowLeft,time*(o.boss ? .5 : 1)) }
  // Stopped enemies also lose the attack they were preparing. Bosses only become slow.
  g.stun = (o, time) => {
    if (o.boss) return g.chill(o,.35,time)
    o.stun = Math.max(o.stun,time)
    halt(o)
  }
  // Runs away from you, or to a place, and does nothing else
  g.scare = (o, time, to = null) => {
    if (o.boss || o.still) return g.stun(o,time)
    halt(o)
    o.scared = {left:time,to}
  }
  // Leaves the field for a moment. Then end is called and everything goes on.
  g.away = (o, time, end) => {
    halt(o)
    o.away = {left:time,end,maker:book.maker()}
    o.gone = 1
  }
  function halt(o) {
    o.busy = o.air = o.laser = 0
    o.dash = o.beams = null
    g.warns = g.warns.filter(w => w.o!==o)
    g.plans = g.plans.filter(p => p.o!==o)
  }
  // Someone loses the attack that was announced. A boss that is on its way through the air still lands.
  g.hush = o => { if (o.boss) g.warns = g.warns.filter(w => w.o!==o || w.leap); else halt(o) }
  g.burn = (o, share, time) => { if (!(o.burnLeft>0 && o.burn>share)) o.burnt = book.maker(); o.burn = Math.max(o.burnLeft>0 ? o.burn : 0,share*(o.boss ? .25 : 1)); o.burnLeft = Math.max(o.burnLeft,time) }

  let strong = null // who has made the attack that lands now stronger
  // kind: aa an attack, q w e r an ability, item everything that items do on their own.
  // pure: the same, but exactly this much: nothing makes it bigger or smaller
  g.harm = (o, n, kind, crit) => {
    if (!ready(o) || n<=0) return 0
    const pure = kind==='pure'
    let boosts = strong
    strong = null
    if (pure) kind = 'item'
    if (o.kind.meet) { n = o.kind.meet(g,o,n,kind); if (n<=0) return 0 }
    if (g.time-o.cover<.1) n *= .5
    if (!pure) {
      n *= g.v.dmg
      for (const [b,on] of g.on) if (on.mul) { const f = on.mul(g,o,b,kind,crit); n *= f; if (f>1) (boosts ??= []).push([b,f]) }
      n *= 100/(100+o.ar*(1-g.v.pen)*(1-(o.rust || 0)))
      for (const [b,on] of g.on) if (on.round) n = on.round(g,o,n,b,kind)
    }
    const full = n, there = o.hp+Math.max(0,o.shield || 0)
    if (o.shield>0) {
      const held = Math.min(o.shield,n)
      o.shield -= held
      n -= held
    }
    o.hp -= n
    o.hit = .09
    book.hit(Math.min(full,there),kind,boosts)
    number(o,full,crit,kind==='aa')
    if (kind==='aa' && g.v.ls) g.drain(full,g.v.ls,'aa','ls')
    if (o.elite==='thorns' && kind!=='item' && !(o.prick>g.time)) { o.prick = g.time+.5; g.hurt(.07,null,{dot:true,by:o.id,how:'thorns'}) }
    if (o.hp>0) for (const [b,on] of g.on) on.after?.(g,o,b,kind,full)
    else o.over = -o.hp // more than it needed
    for (const [b,on] of g.on) on.dealt?.(g,o,b,kind,full,crit)
    if (o.hp<=0) die(o)
    return full
  }
  // Many small hits at once become one number, also many crits of the same ability.
  function number(o, n, crit, big) {
    const f = o.word, size = crit ? big ? 27 : 22 : 17, end = crit ? .85 : .6
    if (f && f.left>f.end-.12 && (!crit || f.crit && !big)) { f.n += n; f.text = String(Math.round(f.n)); return }
    if (g.fx.length>150 && !crit) return
    const top = o.y-(o.air || 0)-(o.fly ? 16 : 0)-o.r*1.7-(o.boss ? 0 : 16) // above its life bar
    o.word = write({kind:'word',x:o.x,y:top-size/2,n,text:String(Math.round(n)),c:crit ? '#ffdc94' : '#fff',size,crit,first:crit,end,left:end}) ?? o.word
  }
  // An ability that landed. Some items add something to it. The Phase Hunter can also land a critical hit with it.
  // sure: it always is one, and as hard as that of an attack
  g.spell = (o, n, key, sure) => {
    const fresh = key==='q' && landed(o), crit = !!kit.scales.q.crit && (sure || g.chance(g.v.cr/100))
    if (crit) { n *= g.by(sure ? 'r' : 'q','crit')/100; g.count('crits'); if (fresh) g.say('crit') }
    const done = g.harm(o,n,key,crit)
    if (done) for (const [b,on] of g.on) { on.skill?.(g,o,b,done,key); if (fresh) on.land?.(g,o,b) }
    return done
  }
  // Your Q or a beetle meets an enemy. What upgrades do then happens once for hits that come together.
  function landed(o) {
    const fresh = !(g.time-o.landed<.25)
    if (fresh) o.landed = g.time
    return fresh
  }
  // Lightning that jumps from one to the next
  g.chain = (from, n, count, reach, kind, less = 1, first = null) => {
    let at = from, total = 0
    const met = new Set()
    for (let i = 0; i<count; i++) {
      const o = i===0 && first ? first : g.near(at,reach).find(x => !met.has(x))
      if (!o) break
      met.add(o)
      g.fx.push({kind:'bolt',x:at.x,y:at.y,tx:o.x,ty:o.y,c:'#bfe9ff',end:.22,left:.22,seed:random()})
      total += kind==='item' ? g.harm(o,n,kind) : g.spell(o,n,kind)
      n *= less
      at = {x:o.x,y:o.y}
    }
    if (met.size) g.say('zap')
    return total
  }
  // Everyone in a circle
  g.blast = (x, y, r, n, kind, c = '#fff') => {
    g.spark(x,y,c,r,.3,'burst')
    let total = 0
    for (const o of g.near({x,y},r)) total += kind==='item' ? g.harm(o,n,kind) : g.spell(o,n,kind)
    return total
  }

  g.defeat = o => { if (ready(o)) { book.hit(o.hp,'item'); o.hp = 0; die(o) } } // at once, whatever protects it
  function die(o) {
    if (o.dead) return
    o.dead = true
    o.hp = 0
    if (g.focus===o) g.focus = null
    g.warns = g.warns.filter(w => w.o!==o)
    const tempo = g.tempo()
    if (practice) { if (!o.silent) for (const [b,on] of g.on) on.kill?.(g,o,b) }
    else if (!o.silent) {
      g.kills++
      if (!o.helper) learn((o.boss ? 1 : o.units)/g.all)
      g.count('kills')
      if (o.elite) g.count('elites')
      if (o.boss) g.count('bosses')
      if (o.id==='thief') g.count('thieves')
      g.met.foes.add(o.id==='moon' ? 'sun' : o.id)
      g.recent = [...(g.recent || []).filter(t => g.time-t<3),g.time]
      g.top('streak',g.recent.length)
      if (o.elite && !o.helper) g.core(1,o.x,o.y-20)
      if (o.boss) { g.beaten = [...new Set([...g.beaten,o.id==='moon' ? 'sun' : o.id])]; if (g.bossWave && g.perk?.rival) { g.core(10,o.x,o.y-50,true); g.perk.rival = false } }
      if (o.boss) g.core((5+g.wave*.05)*(o.kind.worth ?? 1)*(g.bossWave ? 1 : .5),o.x,o.y-26)
      if (o.nemesis && !g.foes.some(x => x.nemesis && x.hp>0)) revenge(o)
      if (o.boss && g.bossWave) g.trophy = o.id==='moon' ? 'sun' : o.id
      if (o.carry) { g.gems.push({kind:'item',id:o.carry,x:o.x,y:o.y,left:99}); g.parcel = null }
      if (o.kind.brings && g.bossWave) g.perk = {...g.perk,prize:true,brings:o.kind.brings}
      const worth = o.boss ? tune.bossWorth(g.wave)*(o.kind.worth ?? 1) : tune.worth*o.units*(o.elite ? 2 : 1)*(o.helper ? .2 : 1)
      g.gain((worth*tempo*(o.worth ?? 1)+(o.loot || 0))*g.mod('pts'),o.x,o.y)
      for (const [b,on] of g.on) on.kill?.(g,o,b)
    }
    g.spark(o.x,o.y,o.c,o.r*2.7,.32)
    if (!fling(o)) g.fx.push({kind:'bits',x:o.x,y:o.y,c:o.c,r:o.r,n:o.boss ? 34 : o.units>=1 ? 12 : 6,end:.55,left:.55,seed:random()})
    g.say(o.boss ? 'bossdown' : o.units>=.6 ? 'kill' : 'pop')
    if (!g.calm && (o.boss || o.elite || o.units>=2) && g.time-(g.stopped || -9)>.5) { g.stop = o.boss ? .14 : .045; g.stopped = g.time }
    if (o.elite==='bomb') g.warn({from:o.id,how:'burst',x:o.x,y:o.y,tx:o.x,ty:o.y,r:92,end:.75,hit:1.1,c:'#ff8a4c'})
    acting(o,() => o.kind.die?.(g,o,o.level))
    if (!o.boss && !o.helper) { g.fallen.push(o); if (g.fallen.length>6) g.fallen.shift() }
    if (o.boss && !g.foes.some(x => x.boss && x.hp>0)) { // the helpers leave with the boss
      for (const x of g.foes) if (x!==o && x.hp>0) { x.hp = 0; x.dead = true; g.spark(x.x,x.y,x.c,30,.3) }
      g.shots = []; g.pools = []; g.mines = []; g.rings = []; g.plans = []
      g.warns = []
    }
    // The last one of the wave: the page shows this moment slowly.
    if (!practice && !o.silent && !g.queue.length && !g.foes.some(x => x.hp>0) && !g.plans.some(p => p.waits)) { g.final = {x:o.x,y:o.y-o.r,boss:!!o.boss}; g.stop = 0 }
  }
  // A hit that was far too strong sends them flying. Only for the eyes, and only a few at once.
  function fling(o) {
    const k = (o.over || 0)/o.max
    if (g.calm || o.boss || !(k>=tune.fling) || g.fx.filter(f => f.kind==='flung').length>=7) return false
    const a = angle(hero,o)+(random()-.5)*.5
    return g.fx.push({kind:'flung',id:o.id,x:o.x,y:o.y,a,r:o.r,c:o.c,far:Math.min(430,150+95*Math.log2(1+k)),turn:(Math.cos(a)<0 ? -1 : 1)*(1.25+Math.round(1+random()))*TAU,flip:hero.x<o.x,end:1.05,left:1.05,seed:random()})
  }
  // You got back at the boss that had defeated you: many cores, and a prismatic item if the next wave brings none anyway
  function revenge(o) {
    const extra = g.wave%20!==0
    g.core(extra ? 12 : 30,o.x,o.y-74,true)
    if (extra) g.perk = {...g.perk,prize:true}
    g.avenged = g.nemesis?.id ?? ''
    g.nemesis = null
    g.hint = {de:'Erzfeind besiegt',en:'Nemesis defeated',to:g.time+2,loud:true}
    g.count('revenge')
  }
  // Leaves the field without being defeated: no points for that.
  g.vanish = o => { o.hp = 0; o.dead = true; if (g.focus===o) g.focus = null; g.warns = g.warns.filter(w => w.o!==o) }

  // --- What enemies can do ------------------------------------------------------------------------

  // Puddles, mines and warnings without an enemy remember who left them there.
  let actor = ''
  function acting(o, run) {
    const before = actor
    actor = o?.id ?? ''
    try { return run() } finally { actor = before }
  }

  // A warning on the ground. When its time is up it hits you if you are still in it.
  // kind: circle at tx/ty, line from x/y to tx/ty, cone from x/y, half: all of the field on the side a of a
  // line through x/y. A fan only shows where shots will go, and a gaze hits everywhere except behind a rock. One without o stays when its enemy is gone.
  g.warn = w => {
    const o = w.o, end = (w.end ?? .8)*g.quick*(o?.elite==='quick' ? .85 : 1)
    const full = {kind:'circle',from:o?.id ?? actor,x:o?.x,y:o?.y,a:0,r:40,hit:1,c:o?.c ?? '#ff6174',length:1400,...w,end,left:end,time:0}
    if (full.kind==='line') trace(full)
    if (full.leap) full.from = {x:o.x,y:o.y}
    g.warns.push(full)
    return full
  }
  function trace(w) {
    const p = g.ray(w.x,w.y,w.a,w.length,w.pass)
    w.more = null
    let a
    if (w.edge && !p.rock) { // thrown back by the edge of the field
      const x = Math.cos(w.a), y = Math.sin(w.a)
      const dx = (x>0 ? g.width-w.x : -w.x)/(x || 1e-9), dy = (y>0 ? g.height-w.y : -w.y)/(y || 1e-9), d = Math.min(dx,dy)
      if (d<w.length) { Object.assign(p,{x:w.x+x*d,y:w.y+y*d,d}); a = dx<dy ? Math.PI-w.a : -w.a }
    } else if (w.bounce && p.rock) a = angle(p.rock,p)*2+Math.PI-w.a
    w.tx = p.x; w.ty = p.y
    if (a===undefined) return
    const q = g.ray(p.x+Math.cos(a)*3,p.y+Math.sin(a)*3,a,w.edge ? w.length-p.d+120 : 700)
    w.more = {x:p.x,y:p.y,tx:q.x,ty:q.y}
  }
  g.trace = trace
  g.touches = (w, p, r) => {
    if (w.kind==='fan') return false
    if (w.kind==='gaze') return !g.rocks.some(k => !over(k) && near(w,p,k,k.r*.95))
    if (w.kind==='line') return near(w,{x:w.tx,y:w.ty},p,w.r+r) || !!w.more && near(w.more,{x:w.more.tx,y:w.more.ty},p,w.r+r)
    if (w.kind==='half') return (p.x-w.x)*Math.cos(w.a)+(p.y-w.y)*Math.sin(w.a)>-r*.5
    if (w.kind==='cone') return dist(w,p)<w.r+r && Math.abs(wrap(angle(w,p)-w.a))<w.wide+r/Math.max(20,dist(w,p))
    return Math.hypot(p.x-w.tx,p.y-w.ty)<w.r+r
  }
  // The body forgives a little, otherwise warnings feel unfair.
  const body = () => hero.r*.82
  g.body = body

  // on is called when a shot hits you, over when it ends without that
  g.fire = s => {
    const full = {r:7,hit:.8,left:5,speed:240,turn:0,c:s.o?.c ?? '#ff6174',time:0,home:{x:s.x,y:s.y},...s}
    full.vx = Math.cos(full.a)*full.speed
    full.vy = Math.sin(full.a)*full.speed
    if (g.twist?.bounce && !full.back) full.bounce = (full.bounce || 0)+1
    if (g.shots.length<260) g.shots.push(full)
  }
  g.pool = p => { if (g.pools.length>60) g.pools.shift(); g.pools.push({r:40,hit:0,slow:0,left:3,c:'#b7e34d',end:p.left ?? 3,from:actor,...p}) }
  g.mine = m => { if (g.mines.length<24) g.mines.push({r:12,blast:62,arm:.7,left:9,hit:1,c:'#45d15c',from:actor,...m}) }
  g.ring = r => g.rings.push({r:12,w:10,to:240,speed:200,hit:.8,c:r.o?.c ?? '#ffd68a',done:false,...r})

  // Puts someone on the field. level, elite and place are chosen if they are missing.
  g.call = (id, {x, y, level, elite = '', helper = false, life = 1, born = .5, extra} = {}) => {
    const kind = kinds[id]
    if (x===undefined) ({x,y} = place(kind.r ?? 17,kind.inside))
    const small = 1/(kind.count ?? 1), r = (kind.r ?? 17)*(elite ? 1.22 : 1), units = (kind.units ?? 1)*small
    const max = g.unit*(kind.boss ? tune.boss(g.wave)*(kind.life ?? 1)*g.mod('boss') : (kind.life ?? kind.units ?? 1)*small)*(elite ? 2.1 : 1)*(elite==='tough' ? 2 : 1)*life
    const p = g.point(x,y,r)
    const o = {id,kind,...p,r,c:kind.c,units,hp:max,max,ar:tune.armor(g.wave)*(kind.armor ?? 1),level:level ?? levelOf(kind,g.wave),
      elite,helper,boss:!!kind.boss,fly:!!kind.fly,still:!!kind.still,cd:.6+random()*.5,busy:0,born,hit:0,slow:0,slowLeft:0,stun:0,burn:0,burnLeft:0,cover:-9,
      shield:elite==='guarded' ? max*.6 : 0,face:Math.PI/2,side:random()<.5 ? -1 : 1,rush:0,beat:random()*3,t:0,step:0,age:0,...extra}
    for (const [b,on] of g.on) on.born?.(g,o,b)
    if (!o.fly) settle(o,o.r)
    g.foes.push(o)
    if (born) g.spark(o.x,o.y,o.c,o.boss ? 110 : 44,.54)
    kind.start?.(g,o,o.level)
    return o
  }
  function place(r, inside) {
    for (let i = 0; i<14; i++) {
      if (inside) { // for those that never move
        const p = g.free(g.width*(.18+random()*.64),g.height*(.2+random()*.6),r+8)
        if (dist(p,hero)>170 && g.foes.every(o => !o.still || dist(o,p)>150)) return p
        continue
      }
      const a = random()*TAU, p = g.free(g.width/2+Math.cos(a)*(g.width/2-34),g.height/2+Math.sin(a)*(g.height/2-34),r+8)
      if (dist(p,hero)>200) return p
    }
    return g.free(hero.x<g.width/2 ? g.width-50 : 50,hero.y<g.height/2 ? g.height-50 : 50,r+8)
  }

  // --- What you can do ----------------------------------------------------------------------------

  g.select = (pos, pad = 8) => g.foes.filter(o => ready(o) && Math.hypot(pos.x-o.x,pos.y-o.y)<=o.r*1.35+pad).sort((a, b) => dist(pos,a)-dist(pos,b))[0]
  // An order on an enemy attacks it, everywhere else you walk. Says if it was an attack.
  g.order = (target, pad) => {
    const o = g.select(target,pad)
    return o ? strikeAt(o) : g.stroll(target)
  }
  // Attack move: the enemy closest to the mouse, wherever it is. You walk to it until it is in range.
  g.hunt = target => {
    const o = g.near(target,1e4)[0]
    return o ? strikeAt(o) : g.stroll(target)
  }
  function strikeAt(o) {
    g.focus = o
    g.chase = true
    g.goal = null
    return true
  }
  // Only walks, also over enemies. With one item the enemy you have chosen stays chosen on the way.
  g.stroll = target => {
    if (!g.v.run) g.focus = null
    g.chase = false
    g.goal = land(target.x,target.y)
    g.spark(g.goal.x,g.goal.y,'#5af4e1',15,.34,'mark')
    return false
  }
  const land = (x, y) => (hero.fly ? g.point : g.free)(x,y,hero.r) // where you can stand
  // A shot that always finds its target. part: how much of an attack it does
  g.bolt = (o, more) => g.bolts.push({x:hero.x,y:hero.y,o,speed:825,r:4,c:'#f8f6ff',part:1,first:true,...more})
  function attack(o) {
    hero.cd.aa = 1/g.v.rate
    hero.look = angle(hero,o)
    const more = g.on.reduce((n, [b,on]) => n+(on.aim?.(g,o,b) || 0),0), crit = hero.sure || g.chance((g.v.cr+more)/100)
    hero.sure = false
    g.bolt(o,{crit,c:crit ? '#ffdc94' : '#f8f6ff',r:crit ? 6 : 4})
    g.say('shoot')
    if (crit) g.count('crits')
    for (const [b,on] of g.on) on.shot?.(g,o,b,crit)
  }
  // The bolt has arrived.
  function strike(b) {
    const {o} = b
    let n = g.v.ad*b.part
    if (b.first) for (const [s,on] of g.on) if (on.strong) { const f = on.strong(g,o,s); n *= f; if (f>1) (strong ??= []).push([s,f]) }
    if (b.crit) n *= g.v.cd/100
    const at = {x:o.x,y:o.y}, done = g.harm(o,n,'aa',b.crit)
    strong = null
    if (!b.first) return
    g.say(b.crit ? 'crit' : 'hit')
    if (done || o.dead) for (const [s,on] of g.on) on.hit?.(g,o,s,n,at,b.crit)
  }
  // A number of Q or of the ultimate ability, for example g.by('q','dmg'). How it grows is in heroes.js.
  g.by = (key, what) => grown(kit.scales[key][what],g.v,g.wave,key==='r' ? g.might() : 1)
  g.qDamage = () => g.by('q','dmg')
  // Flies straight ahead and through everyone, or only to the first one with single.
  g.shoot = (a, more) => {
    const b = {q:true,x:hero.x,y:hero.y,a,speed:1030,r:10,c:'#5af4e1',left:.82,part:1,met:new Set(),...more}
    if (g.bolts.length<160) g.bolts.push({...b,way:0,vx:Math.cos(a)*b.speed,vy:Math.sin(a)*b.speed})
  }
  // Q belongs to the figure. Two items change it for everyone: three at once, and a second strike.
  const round = () => ({met:new Set(),dead:new Set()})
  function useQ(a, pos) {
    const once = round()
    for (const k of g.v.fan ? [0,-.2,.2] : [0]) g.q({a:a+k,part:k ? g.v.fan : 1,pos,round:once,main:!k})
    if (g.v.back && !kit.shoots) g.plans.push({left:.45,run:() => g.q({a,part:g.v.back,pos,round:once})})
  }
  // Q with everything your upgrades make of it: the first one you have chosen is closest to the Q itself.
  g.q = o => g.talents.reduce((next, b) => { const {cast} = talentOf[b.id]; return cast ? o => cast(g,o,next,b) : next },o => kit.q(g,o))(o)
  g.has = id => g.talents.some(b => b.id===id)
  const shape = (name, p) => { for (const b of g.talents) talentOf[b.id][name]?.(g,p,b); return p }
  g.echoQ = (part, wait, from = null) => g.plans.push({left:wait,run:() => {
    const a = hero.look ?? 0, {x,y} = hero
    if (from) Object.assign(hero,from())
    g.q({a,part,pos:ahead(hero,a,200),round:round()})
    if (from) Object.assign(hero,{x,y})
  }})
  // Time passes half as fast in there. Belongs to the Time Walker.
  g.bubble = (at, size = 1) => { const p = {kind:'slow',...g.point(at.x,at.y),r:g.by('q','size')*size,left:2.2}; g.pets.push(p); shape('bubble',p) }
  // A little helper that runs to the closest enemy. k: how hard it bites · mine: it belongs to the Swarm Caller
  g.bug = (x, y, k = 1, life = 4, mine = false) => {
    if (g.pets.filter(p => p.kind==='bug').length>(mine ? 17 : 9)) return
    let wait = .3
    const p = {kind:'bug',x,y,a:0,left:life,k}
    if (mine) shape('hatch',p)
    function bite(o, n, first) {
      if (!ready(o)) return
      const fresh = mine && landed(o)
      g.biting = mine // upgrades of your Q count for the bite as well
      const done = g.harm(o,n,'item')
      g.biting = false
      if (fresh && done) for (const [b,on] of g.on) on.land?.(g,o,b)
      if (first) for (const x of g.near(o,54,o)) bite(x,n*.6)
      if (kit.id==='swarm' && o.dead && !o.silent) g.trial()
    }
    p.tick = (g, p, dt) => {
      const to = g.near(p,900)[0]
      wait -= dt
      if (p.shell) { // it catches one shot
        const s = g.shots.find(s => s.left>0 && dist(s,p)<s.r+13)
        if (s) { s.left = 0; p.shell = false; g.spark(p.x,p.y,'#d9ecff',17,.24) }
      }
      if (!to) return
      p.a = angle(p,to)
      const d = dist(p,to), keep = p.shoots ? 128 : 4, s = Math.min(Math.max(0,d-to.r-keep),(p.leaps && d<230 ? 620 : 240)*dt)
      p.x += Math.cos(p.a)*s
      p.y += Math.sin(p.a)*s
      if (d>=to.r+keep+(p.shoots ? 40 : 8+4*(p.big ?? 1)) || wait>0) return
      wait = mine ? 1/g.by('q','rate') : .4
      const n = (mine ? g.by('q','dmg') : 12+.22*g.v.ad+.28*g.v.ap)*p.k
      if (p.shoots) return void g.bolts.push({x:p.x,y:p.y,o:to,speed:620,r:3,c:p.c,land:o => bite(o,n)})
      bite(to,p.leaps ? n*3.5 : n,p.leaps)
      p.leaps = false
    }
    g.pets.push(p)
    return p
  }
  const tool = key => g.on.find(([b]) => b.key===key)
  // The keys of the active items you carry. all: also of the large ones, which nothing makes ready at once
  g.tools = all => inside(g.bag).filter(b => b.key && (all || byId[b.id].key!=='r')).map(b => b.key)
  g.tool = tool
  // How long until a key can be used again in full
  g.pause = key => key==='q' ? kit.cd*g.v.cool : key==='r' ? kit.ult.cd*haste(g.ult)*g.v.cool : key==='d' ? 6*g.v.flash*(1+g.v.cool)/2 : (tool(key) ? waits(tool(key)[2],tool(key)[0]) : 0)*g.v.cool
  g.cast = (key, pos) => {
    if (g.state!=='fight' || hero.hp<=0 || hero.cd[key]>0 || hero.stun>0 || hero.gone>0) return false
    const a = Math.hypot(pos.x-hero.x,pos.y-hero.y)>1 ? angle(hero,pos) : hero.look ?? 0, before = g.chord
    g.chord = {now:key,last:before.now,n:before.n+(key==='d' ? 0 : 1)}
    if (!act(key,pos,a)) { g.chord = before; return false }
    hero.look = a
    hero.cd[key] = g.pause(key)
    g.casts++
    g.count(key==='d' ? 'flashes' : 'casts')
    if (key!=='d') for (const [b,on] of g.on) on.cast?.(g,b,key)
    return true
  }
  // Answers if it worked
  function act(key, pos, a) {
    if (key==='d') {
      if (g.pets.some(p => p.kind==='titan')) return false
      g.spark(hero.x,hero.y,'#ffe897',48)
      const from = {x:hero.x,y:hero.y}
      const way = Math.min(192*g.v.leap,dist(pos,hero))
      Object.assign(hero,land(hero.x+Math.cos(a)*way,hero.y+Math.sin(a)*way),{from})
      g.fx.push({kind:'streak',x:from.x,y:from.y,tx:hero.x,ty:hero.y,c:'#ffe897',end:.25,left:.25})
      hero.safe = Math.max(hero.safe,.16)
      hero.pull = null
      g.goal = null
      g.spark(hero.x,hero.y,'#ffe897',64)
      g.say('flash')
      for (const [b,on] of g.on) on.flash?.(g,b)
    } else if (key==='q') {
      useQ(a,pos)
      g.say('q')
    } else if (key==='r') {
      if (!g.ult || kit.ult.use(g,pos,a)===false) return false
      g.shown = g.time // the page shows a strip with your eyes
      g.say(kit.ult.sound)
      g.spark(hero.x,hero.y,'#ffffff',150,.45)
      g.count('ults')
    } else {
      const own = tool(key)
      if (!own) return false
      if (own[1].use(g,own[0],pos,a)===false) return false
      g.say(own[2].sound || 'skill')
    }
    return true
  }

  // --- Waves --------------------------------------------------------------------------------------

  // 1 at the start of a wave, 0 when the bar is empty
  g.pace = () => clamp(1-(g.clock-g.v.grace)/(g.par*g.v.tempo),0,1)
  g.tempo = () => 1+g.pace()
  g.units = () => g.foes.reduce((n, o) => n+(o.hp>0 && !o.helper ? o.boss ? 9 : Math.max(.3,o.units) : 0),0)

  function rocks() {
    const count = g.twist?.bare ? 0 : clamp(Math.round(g.width*g.height/140000),2,5)*(g.twist?.stones ? 2 : 1)
    g.rocks = []
    g.odd = !!(g.twist?.bare || g.twist?.stones)
    for (let i = 0; i<60 && g.rocks.length<count; i++) {
      const r = 26+random()*13, k = {x:70+random()*(g.width-140),y:70+random()*(g.height-140),r,turn:random()}
      if (Math.hypot(k.x-g.width/2,k.y-g.height/2)<118 || g.rocks.some(o => dist(o,k)<o.r+r+(g.twist?.stones ? 58 : 84))) continue
      g.rocks.push(k)
    }
    settle(hero,hero.r)
  }
  g.next = () => {
    g.start = g.pack(true)
    g.wave++
    g.state = 'fight'
    g.wait = 0
    g.clock = 0
    g.clean = true
    g.hint = null
    g.walked = false
    g.part = 0
    g.all = 1
    g.bossWave = g.wave%5===0
    const node = g.board?.nodes[g.board.at]
    for (const b of inside(g.bag)) g.met.items.add(b.id)
    g.lastTwist = g.twist?.id ?? ''
    g.twist = node?.twist ? twistOf[node.twist] : pickTwist(g,g.board ? .1 : .3)
    g.rule = {}
    g.zone = null
    g.gems = []
    if (g.twist) g.met.twists.add(g.twist.id)
    g.quick = tune.quick(g.wave)*g.mod('quick')
    g.power = tune.hit(g.wave)*g.mod('hit')*sky().hit
    g.unit = tune.life(g.wave)*g.mod('life')*sky().life
    g.queue = []
    g.fallen = []
    if (g.wave%5===1 || g.odd || g.twist?.bare || g.twist?.stones || !g.rocks.length) rocks()
    g.fresh = ''
    // Once in each of the first acts someone carries a small item around
    if (g.wave%5===1 && g.wave<20 && !practice) { const i = g.pick(items.filter(i => i.k==='klein' && open(i))); g.parcel = i ? {id:i.id,wave:g.wave+1+Math.floor(random()*3)} : null }
    g.refresh()
    for (const [b,on] of g.on) on.wave?.(g,b)
    if (g.bossWave) {
      const id = node ? bossOf(g,node) : g.wave===finale ? 'shadow' : g.order1[(g.wave/5-1)%g.order1.length]
      const old = node?.nemesis && g.nemesis?.id===id && g.nemesis, life = old ? tune.grudge(old.times) : 1
      if (kinds[id].brings) g.called = 2 // only once in a run
      const boss = g.call(id,{x:g.width/2,y:g.height*(hero.y>g.height/2 ? .22 : .78),level:g.wave>50 ? 2 : 1,born:1.1,life})
      if (old) for (const o of g.foes) if (o.boss) { o.nemesis = true; if (o!==boss) o.max = o.hp *= life } // the sun brings the moon
      g.par = tune.bossPar(g.wave)
      g.say('boss')
    } else {
      const units = Math.max(3,tune.units(g.wave)*g.mod('units')*g.v.bait), wave = roster(g.wave,units,random,g.mod('elite'))
      g.queue = g.twist?.list?.(g,wave.groups) ?? wave.groups
      g.fresh = g.queue.some(q => q.id===wave.fresh) ? wave.fresh : ''
      g.par = tune.par(units)*sky().par
      g.all = g.queue.reduce((n, q) => n+q.units,0) || 1
      reinforce()
      g.say('wave')
    }
    g.refresh()
  }
  g.onward = () => map ? onward(g) : g.next()
  // Takes one of the three upgrades. After that everything goes on as after any other wave.
  g.learn = id => {
    if (g.state!=='talent' || !g.offer?.includes(id)) return false
    g.talents.push({id})
    g.offer = null
    g.refresh()
    g.count('talents')
    finish()
    return true
  }
  // With level 6 you choose one of the two ultimate abilities of your figure.
  g.choose = n => {
    if (g.state!=='ult' || ![0,1].includes(n)) return false
    g.equip(n)
    g.refresh()
    finish()
    return true
  }
  g.go = i => go(g,i)
  // More enemies follow as soon as there is room for them.
  function reinforce() {
    const room = tune.crowd(g.wave)*g.mod('crowd')*sky().crowd*clamp(g.width*g.height/547200,.65,1.1)
    const crowded = q => !q.free && g.foes.filter(o => o.id===q.id && !o.helper).length>=(kinds[q.id].most ?? 4)*(kinds[q.id].count ?? 1)
    while (g.queue.length) {
      const free = g.units()<.01, at = free ? 0 : g.queue.findIndex(q => !crowded(q))
      if (at<0 || !free && g.units()+g.queue[at].units>room) break
      const [{id,elite,life = 1,big}] = g.queue.splice(at,1), kind = kinds[id], p = place((kind.r ?? 17)+(kind.count>2 ? 20 : 0),kind.inside), team = []
      for (let i = 0; i<(kind.count ?? 1); i++) {
        const a = i/(kind.count ?? 1)*TAU, spread = kind.count ? kind.spread ?? 30 : 0
        team.push(g.call(id,{x:p.x+Math.cos(a)*spread,y:p.y+Math.sin(a)*spread,elite,life,born:.5+random()*.25,extra:big && {r:(kind.r ?? 17)*big,units:life}}))
      }
      if (kind.count===2) { team[0].mate = team[1]; team[1].mate = team[0] }
      if (g.parcel?.wave<=g.wave && g.queue.length<3 && !kind.count && !kind.still && !g.foes.some(o => o.carry)) team[0].carry = g.parcel.id
      if (elite==='double') g.call(id,{elite,helper:true})
    }
  }
  function cleared() {
    learn(1) // also what has left the field without a fight
    g.score += 50
    g.purse += 50
    if (g.clean) { g.count('clean'); g.unhurt = (g.unhurt || 0)+1; g.top('unhurt',g.unhurt) }
    if (hero.hp<hero.max*.15) g.count('brink')
    if (g.twist) g.count('twists')
    const calls = g.board && !g.called && !g.walked && !g.bossWave && g.wave>5 && g.wave<80
    if (!g.bossWave) g.core(1,hero.x,hero.y-hero.r*3-20)
    g.way?.end?.(g)
    g.top('wave',g.wave)
    g.zone = null
    g.shots = []; g.warns = []; g.pools = []; g.mines = []; g.rings = []; g.plans = []; g.focus = null
    for (const p of g.gems) p.comes = p.kind==='item' // what still lies there comes to you
    g.wait = calls ? 2.4 : g.bossWave ? 1.48 : 1.25
    if (calls) { g.called = 1; g.hint = {de:'Etwas hat dich bemerkt',en:'Something has noticed you',to:g.time+g.wait,loud:true}; g.say('drum') }
    if (g.wave%2===0) g.heal(hero.max/6)
    for (const [b,on] of g.on) on.clear?.(g,b)
    g.say('clear')
  }
  // After a boss: after every 20th wave one of three prismatic items, then the shop
  function finish() {
    g.wait = 0
    g.pets = g.pets.filter(p => p.stays)
    g.goal = null
    for (const p of g.gems) if (p.kind==='item') take(p)
    g.gems = []
    if (offer(g)) { g.state = 'talent'; return } // first an upgrade for your Q
    if (g.second===null && ultRank(hero.level)) { g.state = 'ult'; return }
    if (!g.bossWave) return g.onward()
    g.top('purse',g.purse)
    g.state = g.wave===finale ? 'won' : g.wave%20===0 || g.perk?.prize ? 'prize' : 'shop'
    if (g.perk) g.perk.prize = false
    // Once in a run there is a furnace on the way to the shop: as soon as you have wave 30 behind you and two items for it
    if (g.state==='shop' && !g.melted && g.wave>=meltAt && g.bag.filter(canMelt).length>1) g.state = 'melt'
    if (g.state==='won') { g.count('wins'); g.count('wins:'+kit.id); for (const m of moons.slice(0,g.moon+1)) g.count('moon:'+m.id) } // who can do it on a harder one can also do it on those before
    g.refresh()
  }

  // --- Time -----------------------------------------------------------------------------------------

  // Slow motion fields slow down enemies, their shots and their warnings.
  const pace = p => { let k = g.drag; for (const z of g.pets) { if (z.kind==='stop') return .03; if (z.kind==='slow' && dist(z,p)<z.r) k = Math.min(k,.5) } return k }

  function moveHero(dt) {
    const {x,y} = hero, slow = hero.slowLeft>0 ? hero.slow*g.v.grip : 0
    const speed = 155*(1+g.v.ms/100)*(1-slow)*(g.time<hero.fast ? 1.3 : 1)
    if (hero.pull) {
      const p = hero.pull, d = dist(hero,p.o ?? p)
      p.left -= dt
      if (p.left<=0 || d<(p.stop ?? 50)) hero.pull = null
      else { const a = angle(hero,p.o ?? p), s = Math.min(d,p.speed*dt); hero.x += Math.cos(a)*s; hero.y += Math.sin(a)*s }
    } else if (hero.dash) {
      const d = hero.dash
      d.left -= dt
      hero.x += Math.cos(d.a)*d.speed*dt
      hero.y += Math.sin(d.a)*d.speed*dt
      if (d.left<=0) hero.dash = null
    } else if (!(hero.stun>0) && !(hero.gone>0)) {
      if (g.focus && !ready(g.focus)) g.focus = null
      const o = g.focus, far = o && dist(o,hero)>g.v.range+o.r, stands = !g.goal
      if (g.goal || far && g.chase) g.walked = true
      if (g.goal) {
        walk(hero,g.goal,speed*dt)
        if (dist(hero,g.goal)<2 || dist(hero,{x,y})<speed*dt*.12) g.goal = null
      } else if (far && g.chase) walk(hero,o,speed*dt)
      // You never attack on your own: only the enemy you have chosen, and only that one.
      if (o && !far && (stands || g.v.run) && hero.cd.aa<=0) attack(o)
    }
    settle(hero,hero.r)
    const gone = dist(hero,{x,y})
    hero.vx += ((hero.x-x)/dt-hero.vx)*Math.min(1,dt*9)
    hero.vy += ((hero.y-y)/dt-hero.vy)*Math.min(1,dt*9)
    if (gone && gone<60) { hero.steps = (hero.steps || 0)+gone; for (const [b,on] of g.on) on.walk?.(g,b,gone) }
  }

  function moveFoe(o, dt) {
    const kind = o.kind, L = o.level
    o.hit = Math.max(0,o.hit-dt)
    o.age += dt
    if (o.born>0) { o.born -= dt; return }
    if (o.away) {
      if ((o.away.left -= dt)>0) return
      const {end,maker} = o.away
      o.away = null
      o.gone = 0
      return book.as(maker,() => end?.(o))
    }
    if (o.burnLeft>0) {
      o.burnLeft -= dt
      o.singe = (o.singe || 0)+dt
      if (o.singe>=.5) { o.singe -= .5; book.as(o.burnt,g.harm,o,o.max*o.burn*.5,'item'); if (o.hp<=0) return }
    }
    o.slowLeft = Math.max(0,o.slowLeft-dt)
    o.rush = Math.max(0,o.rush-dt)
    dt *= pace(o)
    if (o.stun>0) { o.stun -= dt; return }
    if (o.gone>0) o.gone -= dt
    const p = g.mark, speed = (kind.v ?? 67)*(1+Math.min(.45,g.wave*.006))*(1-(o.slowLeft>0 ? o.slow : 0))*(o.elite==='quick' ? 1.4 : 1)*(o.rush>0 ? 1.35 : 1)*g.mod('speed')
    o.speed = speed
    if (o.scared) {
      const a = o.scared.to ? angle(o,o.scared.to) : angle(hero,o)
      if ((o.scared.left -= dt)<=0) o.scared = null
      return walk(o,g.point(o.x+Math.cos(a)*60,o.y+Math.sin(a)*60,o.r),speed*1.15*dt)
    }
    if (o.dash) { // fast way to a point, for example after a charge
      const d = o.dash
      walk(o,d,d.speed*dt)
      if (dist(o,d)<3 || (d.left -= dt)<=0) o.dash = null
    }
    if (o.elite==='charged' && (o.volt = (o.volt ?? 3)-dt)<=0) { o.volt = 4; for (let i = 0; i<6; i++) g.fire({o,x:o.x,y:o.y,a:i/6*TAU+o.age,speed:190,r:6,hit:.5,c:'#fff06b',left:3}) }
    if (o.boss && !o.phase && o.hp<o.max*.5 && !(o.busy>0) && !(o.gone>0) && !(o.air>0) && !o.high) half(o)
    if (acting(o,() => kind.think?.(g,o,dt,L,speed))===true || o.hp<=0) return
    o.cd -= dt*(o.rush>0 ? 1.35 : 1)
    if (o.busy>0) { o.busy -= dt; return }
    if (kind.act) {
      const d = dist(o,p), range = kind.range ?? 330
      if (d>range) walk(o,p,speed*dt)
      else if (kind.shy && d<kind.shy) { const a = angle(p,o); walk(o,g.point(o.x+Math.cos(a)*60,o.y+Math.sin(a)*60,o.r),speed*.8*dt) }
      else if (o.cd>0 && range>120) { const a = angle(p,o)+o.side*.5; walk(o,ahead(p,a,d),speed*.4*dt) } // walks around you while it waits
      if (d<=range && o.cd<=0) {
        const angry = o.phase && kind.rage && o.turn++%2===0
        const [busy,rest] = acting(o,() => angry ? kind.rage(g,o,L) : kind.act(g,o,L))
        o.busy = busy*g.quick
        o.cd = o.busy+rest*Math.max(.55,1-g.wave*.005)*(o.elite==='quick' ? .75 : o.nemesis ? .85 : 1)*(.9+random()*.2)
      }
    }
  }
  // Half of its life is gone: a boss takes a breath and starts to fight in another way.
  function half(o) {
    o.phase = 2
    o.turn = 0
    o.cd = 1.1
    o.flare = g.time
    g.spark(o.x,o.y,o.c,250,.9)
    g.spark(o.x,o.y,'#ffffff',120,.5)
    g.hint = {de:'Zweite Phase',en:'Second phase',to:g.time+2}
    g.say('phase')
  }
  function spread(dt) {
    const list = g.foes, free = o => !o.still && !o.dash && !o.high && !(o.gone>0) && !(o.air>0) && !(o.busy>0)
    // Two bosses drift apart until the rings with their life no longer cross.
    const [one,two] = list.filter(o => o.boss && o.hp>0)
    if (two && free(one) && free(two)) {
      const x = (two.x-one.x)/1.7 || .1, y = two.y-one.y, d = Math.hypot(x,y), need = one.r+two.r+30
      if (d<need) for (const [o,s] of [[one,-1],[two,1]]) { o.x += s*x/d*110*dt; o.y += s*y/d*110*dt }
    }
    for (let i = 0; i<list.length; i++) for (let j = i+1; j<list.length; j++) {
      const a = list[i], b = list[j]
      if (a.still || b.still || a.gone>0 || b.gone>0 || a.boss || b.boss) continue
      const x = b.x-a.x, y = b.y-a.y, d = Math.hypot(x,y), need = a.r+b.r+6
      if (d>=need || !d) continue
      const s = Math.min(need-d,65*dt)/d/2
      a.x -= x*s; a.y -= y*s; b.x += x*s; b.y += y*s
    }
    for (const o of list) {
      // A boss comes back up from the lower edge, so that the ring with its life and its name stays on the field.
      const low = g.height-o.r*1.8-30
      if (o.boss && o.y>low && free(o)) o.y = Math.max(low,o.y-130*dt)
      o.fly ? Object.assign(o,g.point(o.x,o.y,o.r)) : settle(o,o.r)
    }
  }

  function moveBolts(dt) {
    for (const b of g.bolts) book.as(b.maker,moveBolt,b,dt)
    for (const b of g.bolts) if (b.left<=0) book.as(b.maker,() => b.over?.(b))
    g.bolts = g.bolts.filter(b => b.left>0)
  }
  function moveBolt(b, dt) {
    const from = {x:b.x,y:b.y}
    if (b.q) {
      b.left -= dt
      if (b.home) { // on its way back to you
        const a = angle(b,hero)
        b.vx = Math.cos(a)*b.speed; b.vy = Math.sin(a)*b.speed; b.a = a
        if (dist(b,hero)<24) b.left = 0
      } else if (b.seek) { // steers to the closest one
        const o = g.near(b,340).find(o => !b.met.has(o))
        if (o) { b.a += clamp(wrap(angle(b,o)-b.a),-b.seek*dt,b.seek*dt); b.vx = Math.cos(b.a)*b.speed; b.vy = Math.sin(b.a)*b.speed }
      }
      b.way += b.speed*dt
      b.x += b.vx*dt
      b.y += b.vy*dt
      const out = b.x<0 || b.y<0 || b.x>g.width || b.y>g.height
      if (out && b.bounce>0) {
        b.bounce--
        if (b.x<0 || b.x>g.width) b.vx *= -1
        if (b.y<0 || b.y>g.height) b.vy *= -1
        Object.assign(b,g.point(b.x,b.y,1),{a:Math.atan2(b.vy,b.vx),met:new Set()})
        g.spark(b.x,b.y,b.c,20,.22)
      } else if (b.back && !b.home && (b.left<(b.turnAt ?? .42) || out)) { b.turned?.(b); b.home = true; b.left = 1.4; b.met = new Set(); b.part *= b.back }
      else if (out && !b.home) b.left = 0
      for (const o of g.along(from,b,b.r)) {
        if (b.met.has(o)) continue
        b.met.add(o)
        const n = (b.n ?? g.qDamage())*b.part*(b.far ? 1+b.far*Math.min(1,b.way/520) : 1)
        b.key==='item' ? g.harm(o,n,'item') : g.spell(o,n,b.key ?? 'q',b.sure)
        b.touch?.(o,b)
        if (b.single) { b.left = 0; break }
        if (!b.loud) { b.loud = true; g.say('hit') }
      }
    } else {
      if (!ready(b.o)) { // a letter looks for someone else
        const next = b.any && g.near(b,700)[0]
        if (!next) { b.left = 0; return }
        b.o = next
      }
      b.left = 1
      const a = angle(b,b.o), s = b.speed*dt
      if (dist(b,b.o)<=s+b.o.r) { b.left = 0; b.land ? b.land(b.o) : strike(b); return }
      b.x += Math.cos(a)*s
      b.y += Math.sin(a)*s
    }
  }

  function moveShots(dt) {
    const wall = g.pets.filter(p => p.kind==='wall'), feels = g.on.some(([,on]) => on.close)
    for (const b of g.shots) {
      const t = dt*pace(b), from = {x:b.x,y:b.y}
      b.left -= t
      b.time += t
      if (b.turn) { // follows you
        const a = Math.atan2(b.vy,b.vx), want = wrap(angle(b,g.mark)-a), n = a+clamp(want,-b.turn*t,b.turn*t)
        b.vx = Math.cos(n)*b.speed; b.vy = Math.sin(n)*b.speed
      }
      if (b.curve && !(b.time>b.back)) { const a = Math.atan2(b.vy,b.vx)+b.curve*t; b.vx = Math.cos(a)*b.speed; b.vy = Math.sin(a)*b.speed }
      if (b.back && b.time>b.back) { // a boomerang returns to where it came from
        const home = b.o?.hp>0 && !b.own ? b.o : b.home, a = angle(b,home)
        const s = Math.min(b.speed,b.speed*(b.time-b.back)*2.4)
        b.vx += (Math.cos(a)*s-b.vx)*Math.min(1,t*5); b.vy += (Math.sin(a)*s-b.vy)*Math.min(1,t*5)
        if (b.time>b.back+.4 && dist(b,home)<20) b.left = 0
      }
      b.x += b.vx*t
      b.y += b.vy*t
      const out = b.x<b.r*.5 || b.y<b.r*.5 || b.x>g.width-b.r*.5 || b.y>g.height-b.r*.5
      if (out && b.bounce>0) {
        b.bounce--
        if (b.x<b.r || b.x>g.width-b.r) b.vx *= -1
        if (b.y<b.r || b.y>g.height-b.r) b.vy *= -1
        Object.assign(b,g.point(b.x,b.y,b.r))
      } else if (out && !b.back) b.left = 0
      const rock = !b.pass && g.inRock(b.x,b.y,b.r*.4)
      if (rock && !over(rock)) { b.left = 0; g.spark(b.x,b.y,b.c,14,.2) }
      if (wall.length && b.left>0 && wall.some(p => near(p,{x:p.tx,y:p.ty},b,b.r+7))) { b.left = 0; g.spark(b.x,b.y,'#d9fffb',16,.2) }
      if (b.left>0 && near(from,b,hero,b.r+body()) && g.hurt(b.hit,b.o,{shot:true})) {
        b.on?.(g,b)
        if (!b.stays) b.left = 0
      } else if (b.left<=0) acting(b.o,() => b.over?.(g,b))
      else if (feels && !(b.felt<0)) { // so close that you feel it
        if (b.felt===undefined) { if (near(from,b,hero,b.r+body()+16)) b.felt = .14 }
        else if ((b.felt -= dt)<=0) { b.felt = -1; close() }
      }
    }
    g.shots = g.shots.filter(b => b.left>0)
  }

  const close = () => { for (const [b,on] of g.on) on.close?.(g,b) }

  function moveGround(dt) {
    let worst = 0, by = '' // several puddles on top of each other do not hurt more
    for (const p of g.pools) {
      p.left -= dt*pace(p)
      if (hero.gone>0 || p.end-p.left<.2 || dist(p,hero)>p.r+hero.r*.3) continue
      if (p.slow && !g.v.dry) g.slowHero(p.slow,.25)
      if (p.hit>worst) { worst = p.hit; by = p.from }
    }
    g.pools = g.pools.filter(p => p.left>0)
    if (worst && !g.v.dry && !hero.floor) { hero.floor = .5; g.hurt(worst,null,{dot:true,by,how:'pool'}) }
    for (const m of g.mines) {
      m.left -= dt
      m.arm -= dt
      if (m.arm<0 && !m.lit && dist(m,hero)<m.r+hero.r+8 || m.arm<0 && m.foes && g.foes.some(o => ready(o) && !o.fly && dist(o,m)<m.r+o.r)) m.lit = true
      if (m.lit && !m.gone) {
        m.gone = true
        m.left = 0
        g.warn({from:m.from,how:'mine',x:m.x,y:m.y,tx:m.x,ty:m.y,r:m.blast,end:.42,hit:m.hit,c:m.c,done:() => {
          if (m.foes) for (const o of g.near(m,m.blast)) book.as(m.maker,g.harm,o,g.unit*.5,'item')
          if (m.chain) for (const x of g.mines) if (dist(x,m)<150) x.lit = true
        }})
      }
    }
    g.mines = g.mines.filter(m => m.left>0)
    for (const r of g.rings) {
      const old = r.r
      r.r += r.speed*dt*pace(r)*(r.home ? -1 : 1)
      const d = dist(r,hero), far = Math.abs(d-r.r)
      if (!r.done && (far<r.w+body()*.6 || (old<d)!==(r.r<d))) {
        const gap = r.gap!==undefined && Math.abs(wrap(angle(r,hero)-r.gap))<r.wide/2
        if (!gap && g.hurt(r.hit,r.o,{how:'ring'})) r.done = true
      }
      if (r.back && !r.home && r.r>=r.to) { r.home = true; r.done = false }
    }
    g.rings = g.rings.filter(r => r.home ? r.r>8 : r.r<r.to)
  }
  // Things that lie around: a core, a heart or an item
  function collect(dt) {
    for (const p of g.gems) {
      p.left -= dt
      if (p.comes) Object.assign(p,ahead(p,angle(p,hero),Math.min(dist(p,hero),Math.max(420,dist(p,hero)*3.4)*dt)))
      if (p.left>0 && dist(p,hero)<hero.r+22) take(p)
    }
    g.gems = g.gems.filter(p => p.left>0)
  }
  function take(p) {
    p.left = 0
    g.say('buy')
    if (p.kind==='heart') return g.heal(p.heal*hero.max)
    if (p.kind!=='item') return g.core(1,p.x,p.y-14,true)
    const i = byId[p.id]
    if (g.bag.length>=places(g) || has(g,p.id)) return g.gain(Math.round(i.p*.7),p.x,p.y-14)
    put(g,p.id)
    g.show(p.id)
    g.met.items.add(p.id)
    g.hint = {de:`Gefunden: ${i.de}`,en:`Found: ${i.en}`,to:g.time+2.2,loud:true}
  }

  // --- Items that come from somewhere else than the shop ----------------------------------------------

  const open = i => common(i) && !locked.has('item:'+i.id) && !has(g,i.id) && !has(g,i.seed)
  g.present = (from, to) => present(g,from,to)
  // The prismatic items you could still get
  g.prisms = () => items.filter(i => i.k==='prisma' && !i.secret && !locked.has('item:'+i.id) && !has(g,i.id) && (!i.key || freeKey(g.bag))).map(i => i.id)
  // An item turns into another one and stays where it is
  g.become = (b, id) => {
    const {key,mate} = b, i = byId[id]
    for (const k in b) delete b[k]
    Object.assign(b,{id},mate && {mate},i.key && {key:key ?? freeKey(g.bag)})
    i.on.get?.(g,b)
    g.met.items.add(id)
    g.dirty = true
    if (g.state!=='fight') return g.refresh()
    g.show(id)
    g.say('prize')
    g.hint = {de:`Dein Item ist jetzt: ${i.de}`,en:`Your item is now: ${i.en}`,to:g.time+3,loud:true}
  }
  // Its picture comes up above you for a moment
  g.show = id => { g.fx = g.fx.filter(f => f.kind!=='pic'); g.fx.push({kind:'pic',id,end:1.5,left:1.5}) }
  g.slowHero = (k, time) => { hero.slow = Math.max(hero.slowLeft>0 ? hero.slow : 0,k); hero.slowLeft = Math.max(hero.slowLeft,time) }

  function moveWarns(dt) {
    const done = []
    for (const w of g.warns) {
      const o = w.o
      if (o && o.hp<=0) { w.left = -1; w.off = true; continue }
      const t = dt*(o ? pace(o) : 1)*(g.v.cold && dist(o ?? {x:w.tx,y:w.ty},hero)<270 ? 1-g.v.cold : 1)
      w.left -= t
      w.time += t
      if (w.track) w.track(w,t)
      if (w.leap) {
        const k = clamp((1-w.left/w.end-.14)/.86,0,1), s = k*k*(3-2*k)
        o.x = w.from.x+(w.tx-w.from.x)*s
        o.y = w.from.y+(w.ty-w.from.y)*s
        o.air = Math.sin(clamp(w.left/w.end,0,1)*Math.PI)*46
      }
      if (w.left<=0) done.push(w)
    }
    g.warns = g.warns.filter(w => w.left>0)
    for (const w of done) {
      if (w.off) continue
      if (w.leap) { w.o.air = 0; if (!w.o.fly) settle(w.o,w.o.r) }
      if (w.kind!=='fan') g.fx.push({...w,kind:'strike',shape:w.kind,end:.23,left:.23})
      const met = w.hit && g.touches(w,hero,body())
      if (met && g.hurt(w.hit,w.o,{by:w.from,how:howOf(w)})) w.then?.(w)
      if (w.hit && !met && w.kind!=='gaze' && g.touches(w,hero,body()+30)) close()
      acting(w.o ?? {id:w.from},() => w.done?.(w))
      if (g.state!=='fight') return
    }
  }

  g.tick = dt => {
    if (g.state!=='fight') return
    if (g.stop>0) { g.stop -= dt; return }
    g.time += dt
    if (!g.wait) g.clock += dt
    for (const k in hero.cd) hero.cd[k] = Math.max(0,hero.cd[k]-dt)
    for (const k of ['safe','gone','stun','slowLeft','guardLeft','frost','floor']) hero[k] = Math.max(0,hero[k]-dt)
    if (!hero.guardLeft) hero.guard = 0
    book.weigh()
    if (g.v.rg) g.heal(g.v.rg*dt,true,'rg')
    // The last three seconds, for the rewind button
    if (!hero.trail.length || g.time-hero.trail.at(-1).t>.1) { hero.trail.push({t:g.time,x:hero.x,y:hero.y,hp:hero.hp}); if (hero.trail.length>46) hero.trail.shift() }
    moveHero(dt)
    g.drag = 1
    g.lean = null
    for (const [b,on] of g.on) { on.tick?.(g,b,dt); if (g.state!=='fight') return }
    g.mark = g.pets.find(p => p.kind==='double' || p.bait) ?? hero
    for (const p of g.pets) { p.left -= dt; if (p.tick) book.as(p.maker,p.tick,g,p,dt); if (p.left<=0 && p.end) book.as(p.maker,p.end,g,p) }
    if (g.pets.some(p => p.left<=0)) { g.pets = g.pets.filter(p => p.left>0); g.dirty = true }
    for (const o of [...g.foes]) if (o.hp>0) { moveFoe(o,dt); if (g.state!=='fight') return }
    spread(dt)
    moveBolts(dt)
    moveShots(dt)
    moveGround(dt)
    if (g.gems.length) collect(dt)
    moveWarns(dt)
    for (const p of g.plans) if ((p.left -= dt*(p.o ? pace(p.o) : 1))<=0 && (!p.o || p.o.hp>0)) acting(p.o,() => book.as(p.maker,p.run))
    g.plans = g.plans.filter(p => p.left>0)
    g.foes = g.foes.filter(o => o.hp>0)
    g.fx = g.fx.filter(f => (f.left -= dt)>0)
    if (g.dirty) g.refresh()
    if (g.state!=='fight' || practice) return
    if (g.wait) { if ((g.wait -= dt)<=0) finish() }
    else if (g.queue.length) reinforce()
    else if (!g.foes.length && !g.plans.some(p => p.waits)) cleared()
  }

  // --- Saving ---------------------------------------------------------------------------------------

  // Everything a run needs to go on later. In a fight that is how things were when the wave started.
  g.pack = fight => {
    const plain = {kit:kit.id,state:fight ? 'next' : g.state,hp:hero.hp/hero.max,way:g.way?.id,twist:g.twist?.id}
    for (const k of ['time','wave','score','purse','kills','cores','rest','bag','wide','woken','juice','extra','shards','talents','offer','second','did','melted','self','links','road','told','asked','perk','prize','order1','beaten','unhurt','board','room','counted','nemesis','called','trophy','parcel','will','moon']) plain[k] = g[k]
    if (g.shop) plain.shop = {...g.shop,past:[]}
    return JSON.parse(JSON.stringify(plain))
  }
  if (load) {
    const {kit:_,hp,way,twist,state,...rest} = JSON.parse(JSON.stringify(load))
    Object.assign(g,{moon:2},rest,{way:wayOf[way] ?? null,bossWave:rest.wave%5===0})
    g.talents = (g.talents ?? []).filter(b => talentOf[b.id])
    g.equip('second' in rest ? rest.second : ultRank(levelAt(g.xp())) ? 0 : null) // an older run already had its first one
    g.lastTwist = twist ?? ''
    sortKeys(g.bag)
    g.refresh()
    hero.hp = Math.max(1,hp*hero.max)
    g.part = 1
    if (state==='next') { g.twist = twistOf[twist] ?? null; g.next() } else g.state = state
  } else if (practice) {
    g.wave = practice
    g.part = 1
    g.unit = tune.life(practice)*sky().life
    g.power = tune.hit(practice)*sky().hit
    g.quick = tune.quick(practice)
    g.pairs = []
    g.refresh()
    hero.hp = hero.max
  } else { g.refresh(); hero.hp = hero.max; if (gift) g.state = 'prize'; else g.onward() }
  return g
}

Object.assign($out,{finale,rise,actOf,tiers,rank,tune,start,newGame})
})
define('phase-shift/life.js',($need, $out) => {
// Life bars as in League. What a hit takes stays in the bar for a moment and is gone quickly after
// that. A strong hit flashes and shakes the bar, and its part is bright on the left and dark on the
// right, so you always see at once how much is left. Thin marks are 100 life, thick ones 1000.
let ink; $need('phase-shift/ink.js',m => { ink = m.ink })
let clamp; $need('phase-shift/math.js',m => { clamp = m.clamp })

const back = '#322d54', lost = ['#fff4cf','#ffc457','#ff8a3d','#d8433f','#8c1f3b'], pale = '#f4e9ff'

// One bar remembers in s: now, the life it shows · old: up to where the lost part goes · wait: how
// long that stays · flash and glow: 1 right after a strong hit or a big healing, then down to 0.
// share: the life that is left, 0 to 1 · big: from here on a hit is strong
function follow(s, share, past, big = .3) {
  s.now ??= s.old = share
  const n = s.now-share
  s.wait = Math.max(0,(s.wait || 0)-past)
  s.flash = Math.max(0,(s.flash || 0)-past/.5)
  s.glow = Math.max(0,(s.glow || 0)-past/.6)
  s.sum = Math.max(0,(s.sum || 0)-past*big*3)+Math.max(0,n) // hits right after each other count together
  if (n>.0004) {
    const strong = s.sum>=big
    s.wait = Math.max(s.wait,strong ? .42 : .14)
    if (strong) { s.flash = 1; s.sum = 0; s.strong = true }
  } else if (n<-.06) { s.glow = 1; s.from = s.now }
  s.now = share
  if (!s.wait) s.old = share+(s.old-share)*Math.exp(-past*(s.strong ? 17 : 10))
  if (s.old<share+.003) { s.old = share; s.strong = false }
  return s
}
const shake = (s, calm) => calm || !s.flash ? 0 : Math.sin(s.flash*31)*s.flash**2*2.6

// The lost part in steps, from its dark end to its bright one: draw(share, colour) covers everything up to there.
function lostPart(s, calm, draw) {
  if (s.old<=s.now) return
  if (!s.strong) return draw(s.old,pale)
  const white = calm ? 0 : clamp((s.flash-.74)/.26,0,1)
  for (let i = 0; i<lost.length; i++) draw(s.old-(s.old-s.now)*i/lost.length,lost[lost.length-1-i])
  if (white) draw(s.old,`rgba(255,255,255,${white.toFixed(2)})`)
}

// x: the middle of the bar, y: its upper edge · hp, max, guard: in points · line: how thick its outline is
function bar(c, s, {x, y, w, h, hp, max, guard = 0, col, line = 2, marks = false, calm = false}) {
  const all = Math.max(max,hp+guard), k = max/all, left = x-w/2+shake(s,calm), px = share => w*clamp(share*k,0,1)
  const part = (from, to, fill, up = 0) => { c.fillStyle = fill; c.fillRect(left+from,y-up,to-from,h+2*up) }
  c.lineJoin = 'round'
  c.strokeStyle = ink
  c.lineWidth = line*2
  c.strokeRect(left,y,w,h)
  part(0,w,back)
  // A strong hit makes its part jump out of the bar for a moment
  const life = px(s.now), pop = calm ? 0 : clamp((s.flash-.5)/.5,0,1)*Math.min(3,h*.28)
  if (s.strong && pop>.2) c.strokeRect(left+life,y-pop,px(s.old)-life,h+2*pop)
  lostPart(s,calm,(share, fill) => part(life,px(share),fill,s.strong ? pop : 0))
  part(0,life,col)
  c.fillStyle = '#ffffff4d'
  c.fillRect(left,y,life,h*.34)
  if (s.glow>0 && s.from<s.now) part(px(s.from),life,`rgba(255,255,255,${(.75*s.glow).toFixed(2)})`)
  // A shield follows the life. If both are more than the bar holds, everything moves closer together.
  const end = Math.min(w,life+w*guard/all)
  if (guard>0) part(life,end,'#eef6ff')
  if (!marks) return
  c.fillStyle = ink
  for (const [step,wide,high] of [[100,.9,.5],[1000,1.9,1]]) {
    const far = w*step/all
    if (far<3.1) continue // too close together to read
    for (let i = 1; i*far<end-1; i++) if (step>100 || i%10) c.fillRect(left+i*far-wide/2,y,wide,h*high)
  }
}

Object.assign($out,{follow,shake,lostPart,bar})
})
define('phase-shift/props.js',($need, $out) => {
// What items put on the field: companions, things that fall or fly, and marks on enemies.
// draw.js hands over its brushes, so everything here has the same thick black outline.
// p.kind, b.look and f.kind say who gets drawn. How they move stands in large.js and small.js.
let ink; $need('phase-shift/ink.js',m => { ink = m.ink })
let TAU,ahead,angle,clamp,dist; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; clamp = m.clamp; dist = m.dist })
let runeAt; $need('phase-shift/ults.js',m => { runeAt = m.runeAt })

const white = '#ffffff', paper = '#f4f1ff', shadow = '#07081599'

function props(c, g, {disc, arc, line, shape, oval, ball, stick, hoop, solid, stamp, image, shade, calm, self}) {
  const {hero} = g, time = calm ? 0 : g.time
  const at = ({x, y}, ...list) => list.map(([a,d]) => { const q = ahead({x,y},a,d); return [q.x,q.y] })
  const star = (x, y, r, fill, a = 1) => solid(at({x,y},...Array.from({length:10},(_, i) => [i*TAU/10-TAU/4,i%2 ? r*.46 : r])),fill,a)
  // Draws something around its own middle, turned and stretched
  const local = (x, y, a, kx, ky, run) => { c.save(); c.translate(x,y); c.rotate(a); c.scale(kx,ky); run(); c.restore() }
  const tile = (x, y, w, h, fill, a) => solid([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,a)
  const wedge = (x, y, r, a, wide, fill) => { c.beginPath(); c.moveTo(x,y); c.arc(x,y,r,a-wide,a+wide); c.closePath(); c.fillStyle = fill; c.fill() }
  const envelope = (x, y, k = 1, a = 0) => local(x,y,a,k,k,() => { tile(-9,-6,18,12,'#fff3dc'); line(-9,-6,0,1.5,'#8d7a66',1.6); line(9,-6,0,1.5,'#8d7a66',1.6) })
  const loop = (x, y, rx, ry, col, w) => { c.beginPath(); c.ellipse(x,y,rx,ry,0,0,TAU); c.strokeStyle = col; c.lineWidth = w; c.stroke() }
  // One of the four suits: hearts, spades, diamonds, clubs
  const leaf = (x, y, s, up) => { c.beginPath(); c.moveTo(x,y+s*up); c.bezierCurveTo(x-s*1.7,y-s*.1*up,x-s*.9,y-s*1.3*up,x,y-s*.45*up); c.bezierCurveTo(x+s*.9,y-s*1.3*up,x+s*1.7,y-s*.1*up,x,y+s*up); c.fill() }
  function suit(n, x, y, s) {
    c.fillStyle = n%2 ? '#2a2350' : '#e23b52'
    if (n===0) leaf(x,y,s,1)
    if (n===2) shape([[x,y-s*1.15],[x+s*.85,y],[x,y+s*1.15],[x-s*.85,y]],c.fillStyle)
    if (n===1) leaf(x,y-s*.15,s,-1)
    if (n===3) for (const [u,v] of [[0,-.55],[-.55,.2],[.55,.2]]) disc(x+u*s,y+v*s,s*.5,c.fillStyle)
    if (n%2) shape([[x,y],[x+s*.35,y+s*1.1],[x-s*.35,y+s*1.1]],c.fillStyle)
  }

  // a: how much of it you see, it fades at its end
  const ground = {
    // --- the second ultimate abilities, see ults.js ---
    scope:p => { // where the giant arrow will fly
      const k = clamp(1-p.left/.7,0,1), far = Math.hypot(g.width,g.height), w = g.by('r','wide')
      for (const s of [-1,1]) { const q = ahead(p,p.a+TAU/4*s,w*(2.2-1.2*k)), e = ahead(q,p.a,far); line(q.x,q.y,e.x,e.y,shade(p.c,.25+.45*k),2) }
    },
    bigclock:(p, a) => { // a clock as large as a room
      disc(p.x,p.y,p.r,shade('#ffd98a',.09*a))
      hoop(p.x,p.y,p.r,shade('#ffd98a',.95*a),4,1,0,a)
      for (let i = 0; i<12; i++) { const b = i/12*TAU, [q,e] = at(p,[b,p.r*(i%3 ? .87 : .8)],[b,p.r*.94]); line(...q,...e,shade('#fff0cc',(i%3 ? .55 : .95)*a),i%3 ? 3 : 6) }
      for (let i = 0; i<p.n; i++) {
        const b = p.a+i/p.n*TAU
        wedge(p.x,p.y,p.r*.95,b-.16,.16,shade('#ffd98a',.16*a))
        solid(at(p,[b+TAU/2,p.r*.14],[b+.04,p.r*.62],[b+.055,p.r*.66],[b,p.r*.93],[b-.055,p.r*.66],[b-.04,p.r*.62]),shade('#fff0cc',a),a)
      }
      ball(p.x,p.y,8,shade('#ffd98a',a),a)
    },
    bull:({o}) => {
      if (!o || o.gone>0) return
      const r = o.r*1.6, y = o.y+o.r*.9
      oval(o.x,y,r+2.6,r*.42+2.6,ink)
      for (const [k,col] of [[1,'#ff5f6f'],[.7,paper],[.4,'#ff5f6f']]) oval(o.x,y,r*k,r*.42*k,col)
    },
    starlet:(p, a) => {
      const next = g.pets.find(q => q.kind==='starlet' && q!==p)
      if (next) line(p.x,p.y,next.x,next.y,shade('#cfe0ff',.2*a),2)
      star(p.x,p.y,11,shade('#cfe0ff',a),a)
    },
    torch:p => {
      const light = c.createRadialGradient(p.x,p.y,20,p.x,p.y,330)
      light.addColorStop(0,'#fff3b03d')
      light.addColorStop(1,'#fff3b000')
      wedge(p.x,p.y,330,p.a,.42,light)
    },
    webs:p => { for (const [a,b] of p.k) {
      const n = Math.round(dist(a,b)/24), side = angle(a,b)+TAU/4, spot = (t, k) => ahead({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t},side,k*(8+14*(2*t-1)**2))
      for (const k of [-1,0,1]) { c.beginPath(); for (let i = 0; i<=n; i++) { const q = spot(i/n,k); c.lineTo(q.x,q.y) } c.strokeStyle = shade(paper,k ? .5 : .36); c.lineWidth = 1.6; c.stroke() }
      for (let i = 1; i<n; i++) { const q = spot(i/n,-1), r = spot(i/n,1); line(q.x,q.y,r.x,r.y,shade(paper,.32),1.2) }
    } },
    suck:(p, a) => { for (let i = 0; i<3; i++) { const k = 1-(time*.9+i/3)%1; arc(p.x,p.y,p.r*k,shade('#bfe9ff',.45*a*Math.min(1,k*3,(1-k)*5)),2.5,.42,time*2+i*2) } arc(p.x,p.y,p.r,shade('#bfe9ff',.22*a),1.5) },
    train:p => { // rails, a moment before the train is there
      const a = Math.min(1,(p.life-p.left)/.15,p.left/.3)
      for (let x = 14; x<g.width; x+= 36) line(x,p.y-20,x,p.y+20,shade('#5b4c78',.7*a),6)
      for (const s of [-1,1]) { line(0,p.y+s*13,g.width,p.y+s*13,shade(ink,a),7); line(0,p.y+s*13,g.width,p.y+s*13,shade('#c9c4dc',a),3) }
    }
  }

  // Between everyone else, those in front hide those behind
  const stand = {
    wreck:p => {
      for (let i = 1; i<8; i++) { const x = hero.x+(p.x-hero.x)*i/8, y = hero.y+(p.y-hero.y)*i/8; disc(x,y,4.8,ink); disc(x,y,2.5,'#c3bfd6') }
      oval(p.x,p.y+p.r*.8,p.r,p.r*.36,shadow)
      ball(p.x,p.y-3,p.r,'#55536e')
      disc(p.x-p.r*.34,p.y-3-p.r*.36,p.r*.3,'#918eac')
    },
    rabbit:p => {
      const s = Math.cos(p.a)<0 ? -1 : 1, y = p.y-7-(calm ? 0 : (p.hop ?? 0)*15)
      oval(p.x,p.y+7,12,4,shadow)
      for (const e of [0,5]) stick(p.x+s*(9-e),y-8,p.x+s*(5-e*1.4),y-23,paper,4.5)
      ball(p.x-s*13,y+2,3.5,white)
      ball(p.x-s*3,y,9.5,paper)
      ball(p.x+s*8,y-6,7,paper)
      disc(p.x+s*3,y-3,6,paper)
      disc(p.x+s*10,y-7,1.7,ink)
    },
    tower:p => { // it folds out of an open book
      const k = calm ? 1 : clamp(Math.min((p.life-p.left)/.35,p.left/.25),0,1), h = 46*k, {x,y} = p
      oval(x,y+9,27,8,shadow)
      solid([[x-25,y+7],[x-21,y-4],[x,y+1],[x+21,y-4],[x+25,y+7],[x,y+12]],'#8a63dc')
      shape([[x-20,y+3],[x-17,y-4],[x,y+1],[x+17,y-4],[x+20,y+3],[x,y+8]],paper)
      if (h<4) return
      solid([[x-11,y+3],[x-11,y-h*.7],[x-14,y-h*.7],[x,y-h],[x+14,y-h*.7],[x+11,y-h*.7],[x+11,y+3]],'#fff3dc')
      shape([[x,y+4],[x,y-h*.7],[x+11,y-h*.7],[x+11,y+3]],'#e6d3ab')
      shape([[x-14,y-h*.7],[x,y-h],[x+14,y-h*.7]],'#ff8fa6')
      disc(x,y-h*.42,3.2,ink)
    },
    snow:p => {
      oval(p.x,p.y+p.r*.75,p.r,p.r*.36,shadow)
      ball(p.x,p.y-p.r*.2,p.r,'#dcebff')
      disc(p.x-p.r*.14,p.y-p.r*.36,p.r*.78,'#f6fbff')
      for (let i = 0; i<3; i++) { const q = ahead({x:p.x,y:p.y-p.r*.2},p.a+i*TAU/3,p.r*.56); disc(q.x,q.y,p.r*.13,'#b4cfee') }
    },
    shade:p => { oval(p.x,p.y+12,13,5,shadow); image(self,p.x,p.y-10,45,Math.cos(p.a ?? 0)<0,'#6f5fd6b0',.62) }
  }

  const above = {
    oath:p => { // every hit it has caught shines on the ring
      const x = hero.x, y = hero.y-hero.r*.6, r = hero.r*3.3
      disc(x,y,r,shade('#ffd68a',.12))
      hoop(x,y,r,'#ffd68a',4)
      for (let i = 0; i<p.n; i++) { const q = ahead({x,y},i/12*TAU-TAU/4,r); ball(q.x,q.y,4,white) }
    },
    choir:p => {
      for (let i = 0; i<p.n; i++) {
        const q = runeAt(g,p,i), y = q.y-8+3*Math.sin(time*3+i*2), a = Math.min(1,p.left/.4)
        oval(q.x,q.y+12,8,3,shadow)
        solid([[q.x,y-12],[q.x+8.5,y],[q.x,y+12],[q.x-8.5,y]],shade('#cf9bff',a),a)
        line(q.x,y-5,q.x,y+5,shade(white,a),2.4); line(q.x-3.5,y-1,q.x+3.5,y-1,shade(white,a),2.4)
      }
    },
    curtain:p => hoop(hero.x,hero.y-hero.r*.6,hero.r*2.9,'#ff8fa6',2.5,p.left/4),
    egg:p => {
      const k = calm ? 1 : clamp((g.time-p.born)/.2,.2,1), late = clamp(1-p.left/.35,0,1), x = p.x+(calm ? 0 : Math.sin(time*46)*2*late), r = (8+2.5*late)*k
      for (const [d,fill] of [[2.6,ink],[0,'#dff2bd']]) { c.beginPath(); c.ellipse(x,p.y-3,r*.82+d,r+d,0,0,TAU); c.fillStyle = fill; c.fill() }
      disc(x-r*.25,p.y-5,r*.2,'#8fbf62'); disc(x+r*.3,p.y,r*.24,'#8fbf62'); disc(x-r*.1,p.y+r*.3,r*.15,'#8fbf62')
    },
    cross:({o, k}) => {
      if (!o || o.gone>0) return
      const p = {x:o.x,y:o.y-o.r*.3-(o.air || 0)}, r = o.r*(2.5-1.1*k), col = k<1 ? paper : '#ff5f74'
      for (let i = 0; i<4; i++) { const [[x,y],[u,v]] = at(p,[i*TAU/4+(1-k)*.7,r],[i*TAU/4+(1-k)*.7,r+9]); stick(x,y,u,v,col,3) }
      if (k>=1) hoop(p.x,p.y,r,col,2.5)
    },
    lava:p => {
      const s = calm ? 0 : Math.sin(g.time*5+p.life)*.12
      oval(p.x,p.y+p.r+7,p.r*.8,4,shadow)
      local(p.x,p.y,0,1+s,1-s,() => { ball(0,0,p.r,'#ff5fae'); disc(0,-1,p.r*.72,'#ff9ccd'); disc(-4,-5,3.4,'#fff0f7') })
    },
    lens:p => {
      const y = p.y-34, {o} = p
      if (o && o.hp>0) {
        const ty = o.y-o.r*.3-(o.air || 0), w = 2+5*p.k
        line(p.x,y,o.x,ty,shade(ink,.6),w+4.5)
        line(p.x,y,o.x,ty,p.k>.66 ? '#ff9d3c' : p.k>.33 ? '#ffc95a' : '#ffe9a0',w)
        line(p.x,y,o.x,ty,white,w*.35)
        disc(o.x,ty,w*1.3,'#fff6d6')
      }
      stamp('brennglas',p.x,y,14)
    },
    train:p => {
      const s = p.way, y = p.y-14, body = (x, w, h, col) => tile(p.x+s*x-(s<0 ? w : 0),y-h+24,w,h,col)
      for (let i = 0; i<4; i++) disc(p.x-s*(24+i*34)+s*20,y-40-i*7,7+i*2.5,shade('#eafffb',.5-.11*i))
      for (const x of [-172,-92]) { body(x,70,40,'#6fd3c4'); for (const u of [10,32,52]) { const w = p.x+s*(x+u); disc(w+s*4,y-1,6,ink); disc(w+s*4,y-1,4,'#fff3b0') } }
      body(-14,34,50,'#6fd3c4')
      body(20,42,32,'#a8f0e4')
      body(40,10,46,'#4fa3a5')
      disc(p.x+s*3,y-9,7,ink)
      disc(p.x+s*3,y-9,5,'#fff3b0')
      for (const x of [-154,-120,-74,-40,-2,24,46]) ball(p.x+s*x,y+27,6,'#3c3a55')
      ball(p.x+s*64,y+8,5,'#fff3b0')
    },
    flood:p => {
      const n = 26, edge = (d, h, s) => Array.from({length:n+1},(_, i) => [p.x+p.way*(d+Math.sin(i*.85+s+time*5)*h),i/n*(g.height+60)-30]), front = edge(12,8,0)
      solid([...front,...edge(-84,9,2).reverse()],'#3c86db')
      shape([...edge(-12,7,.4),...edge(-52,9,2.4).reverse()],'#78bdfb')
      const foam = front.map(([x,y], i) => [x-p.way*3,y,11+i%3*2.5])
      for (const [x,y,r] of foam) disc(x,y,r+2.6,ink)
      for (const [x,y,r] of foam) disc(x,y,r,white)
      for (const [x,y,r] of foam) disc(x-p.way*5,y+2,r*.7,'#d3eaff')
    }
  }

  // The carpet lies under your feet
  function rug() {
    const {x,r} = hero, y = hero.y+r*.95-(calm ? 0 : Math.sin(g.time*3)*1.2), w = r*1.9, h = r*.62
    const cloth = k => [[x-w*k-4,y+h*k],[x-w*k+7,y-h*k],[x+w*k+4,y-h*k],[x+w*k-7,y+h*k]]
    for (const k of [-.8,-.27,.27,.8]) for (const s of [-1,1]) line(x+s*w,y+h*k,x+s*(w+8),y+h*k+1,'#ffdc94',2.4)
    solid(cloth(1),'#c23b5c')
    shape(cloth(.68),'#ffdc94')
    shape(cloth(.48),'#7a3aa8')
  }

  // a: the direction it flies in
  const flying = {
    arrow:(b, a) => { // the Master Shot
      const w = b.r
      for (const [d,k] of [[-2.6,.3],[-1.5,.5]]) for (const s of [-1,1]) { const q = ahead(ahead(b,a+TAU/4*s,w*.55),a,w*d), e = ahead(q,a,-w*3.4); line(q.x,q.y,e.x,e.y,shade(b.c,k),w*.22) }
      const [t1,t2] = at(b,[a+TAU/2,w*4.4],[a,w*.4])
      line(...t1,...t2,ink,w*.62+6); line(...t1,...t2,b.c,w*.62); line(...t1,...t2,white,w*.2)
      solid(at(b,[a,w*1.9],[a+2.3,w*1.25],[a+TAU/2,w*.35],[a-2.3,w*1.25]),b.c)
      solid(at(b,[a,w*1.5],[a+2.1,w*.45],[a-2.1,w*.45]),white,0)
    },
    pin:b => local(b.x,b.y,b.way/26,1,1,() => image(b.id,0,0,b.r*3.2,false,'',1)),
    domino:(b, a) => local(b.x,b.y,a+time*9,1,1,() => { tile(-5,-9,10,18,paper); line(-5,0,5,0,ink,1.6); disc(0,-4.5,1.7,ink); for (const s of [-1,1]) disc(s*2.4,4.5+s*1.6,1.6,ink) }),
    chunk:b => { solid(at(b,...[1,.82,1.05,.86,1,.78].map((k, i) => [b.way/40+i*TAU/6,b.r*1.25*k])),'#a7a1c0'); disc(b.x-3,b.y-4,b.r*.4,'#d8d3ea') },
    ribbon:(b, a) => local(b.x,b.y,a,1,1,() => { solid([[13,-5],[13,5],[-15,5],[-9,0],[-15,-5]],b.c); line(9,-4,9,4,'#ffd1e4',2) }),
    dove:(b, a) => {
      const s = Math.cos(a)<0 ? -1 : 1, w = calm ? 15 : 14+Math.sin(g.time*13)*6, {x,y} = b
      solid([[x+s*3,y-3],[x-s*7,y-3],[x-s*2,y-3-w]],'#c9d8f7')
      solid([[x-s*19,y-5],[x-s*16,y+3],[x-s*4,y+6],[x+s*7,y+5],[x+s*12,y-2],[x+s*3,y-5],[x-s*9,y-2]],white)
      ball(x+s*11,y-5,5.5,white)
      disc(x+s*13,y-6,1.6,ink)
      solid([[x+s*6,y-1],[x-s*7,y],[x-s*8,y-1-w]],'#e8efff')
      envelope(x+s*21,y+2,.7,s*.2)
    },
    letter:(b, a) => envelope(b.x,b.y,.9,Math.sin(a)*.4),
    corn:b => { const k = [[0,0,5],[4.5,-3.5,4],[-4.5,-2.5,4.2]]; for (const [x,y,r] of k) disc(b.x+x,b.y+y,r+2.4,ink); for (const [x,y,r] of k) disc(b.x+x,b.y+y,r,'#fff6d8'); disc(b.x,b.y+1,2.2,'#ffc95a') }
  }

  // t runs from 1 to 0
  const effects = {
    drop:(f, t) => { // something falls from the sky, a parcel hangs from a parachute
      const h = f.slow ? 170*t : 250*t*t, k = 1-t*.6
      oval(f.x,f.y+10,20*k,7*k,shade('#070815',.25+.4*(1-t)))
      if (f.slow) {
        const y = f.y-h-52
        for (const s of [-1,1]) line(f.x+s*19,y,f.x+s*7,y+30,ink,2)
        c.beginPath(); c.arc(f.x,y,24,Math.PI,TAU); c.closePath(); c.strokeStyle = ink; c.lineWidth = 5; c.stroke(); c.fillStyle = '#ff8fa6'; c.fill()
        wedge(f.x,y,24,-TAU/4,.36,paper)
      }
      stamp(f.id,f.x,f.y-h-9,21)
    },
    rocket:(f, t) => {
      const y = f.y-330*(1-t)**1.4, a = Math.min(1,t*3)
      for (let i = 1; i<5; i++) disc(f.x+Math.sin(i*2.4)*3,y+16+i*11,4.4-i*.7,shade(i<3 ? '#ffdc94' : paper,.75*a))
      stick(f.x,y+7,f.x,y-5,shade('#ff5f74',a),8,a)
      solid([[f.x-7,y-6],[f.x+7,y-6],[f.x,y-17]],shade(paper,a),a)
    },
    bloom:(f, t) => {
      const k = (1-t)**.55, a = Math.min(1,t*2.2)
      for (let i = 0; i<12; i++) {
        const [[x,y],[u,v]] = at(f,[i*TAU/12,f.r*k*(i%2 ? .5 : .62)],[i*TAU/12,f.r*k*(i%2 ? .8 : 1)])
        stick(x,y,u,v,shade(i%2 ? white : f.c,a),3.6,a)
      }
      if (t>.6) disc(f.x,f.y,f.r*.4*(1-t)*2.5,shade(white,(t-.6)*2))
    },
    sky:(f, t) => { // stars that are joined
      const a = Math.min(1,t*1.8)
      shape(f.k.map(p => [p.x,p.y]),shade(f.c,.3*a))
      f.k.forEach((p, i) => { const q = f.k[(i+1)%3]; stick(p.x,p.y,q.x,q.y,shade(white,a),3.4,a) })
      for (const p of f.k) star(p.x,p.y,13,shade('#fff6c9',a),a)
    },
    type:(f, t) => { // the key of a typewriter
      const s = calm ? 1 : 1+Math.max(0,t-.72)*2.4, a = Math.min(1,t*3)
      c.globalAlpha = a
      ball(f.x,f.y,17*s,'#3a3360')
      disc(f.x,f.y-1.5,13.5*s,paper)
      c.font = `800 ${Math.round(17*s)}px Manrope,sans-serif`
      c.fillStyle = '#2a2350'
      c.fillText(f.text,f.x,f.y-.5)
      c.globalAlpha = 1
    },
    spring:(f, t) => { // a boxing glove on a spring
      const d = Math.max(16,f.d)*Math.sin(Math.PI*Math.min(1,(1-t)*1.25+.05)), n = 9, a = f.a
      if (d<4) return
      const dots = Array.from({length:n+1},(_, i) => at(ahead(hero,a,d*i/n),[a+TAU/4,i && i<n ? (i%2 ? 7 : -7) : 0])[0])
      for (const [col,w] of [[ink,7],['#c9c4dc',3]]) { c.beginPath(); for (const [x,y] of dots) c.lineTo(x,y); c.strokeStyle = col; c.lineWidth = w; c.stroke() }
      const q = ahead(hero,a,d+9), h = ahead(q,a-1.5,8)
      ball(h.x,h.y,5.5,'#e23b52')
      ball(q.x,q.y,12,'#ff5f6f')
      disc(q.x-3,q.y-4,4,'#ffb3ba')
    },
    card:(f, t) => {
      const k = 1-t, rise = calm ? 1 : 1-(1-Math.min(1,k/.3))**3, turn = calm ? 1 : clamp(Math.abs(Math.cos(Math.min(1,k/.3)*Math.PI*1.0)),.08,1)
      c.globalAlpha = Math.min(1,t*4)
      local(f.x,f.y-34-26*rise,0,turn,1,() => { tile(-14,-20,28,40,f.n===4 ? '#ff4d5f' : paper); if (f.n<4) suit(f.n,0,0,9.5) })
      c.globalAlpha = 1
    },
    flash:(f, t) => { wedge(f.x,f.y,f.r,f.a,.55,shade(white,.5*t)); wedge(f.x,f.y,f.r*.6,f.a,.55,shade(white,.35*t)) }
  }

  // What sticks to an enemy, below its feet and on its body
  function under(o) { if (o.hue) { const y = o.y+o.r*.9; loop(o.x,y,o.r*1.12,o.r*.4,ink,6); loop(o.x,y,o.r*1.12,o.r*.4,o.hue==='red' ? '#ff5f6f' : '#5fb4ff',3) } }
  function marks(o, y) {
    const p = {x:o.x,y}
    if (o.cut>0 && g.pets.some(p => p.kind==='curtain')) for (const s of [-.32,0,.32]) { // cuts that are going to burst
      const [q,e] = at({x:o.x+s*o.r,y:y+s*o.r*.4},[-2.2,o.r*.75],[.94,o.r*.75])
      line(...q,...e,ink,5.6); line(...q,...e,'#ff8fa6',2.6)
    }
    for (let i = 0; i<(o.cracks || 0); i++) {
      const a = [-2.2,-.5,1.1][i], [q,r,s] = at(p,[a,o.r*.1],[a+.5,o.r*.5],[a-.05,o.r])
      for (const [col,w] of [['#fff3d6',4.4],[ink,2.2]]) { line(...q,...r,col,w); line(...r,...s,col,w) }
    }
    if (o.tape>g.time) for (const i of [-1,0,1]) { loop(o.x,y+i*o.r*.42,o.r*(1.06-.12*i*i),o.r*.26,ink,5.4); loop(o.x,y+i*o.r*.42,o.r*(1.06-.12*i*i),o.r*.26,'#9a6a48',2.8) }
    for (let i = 0; i<(o.charges || 0); i++) { const [[u,v]] = at(p,[.5+i*TAU/8,o.r*1.04]); ball(u,v,3.3,'#ff5252') }
    if (o.letter?.to>g.time) envelope(o.x+o.r*.95,y-o.r*.95,.75,.2)
  }
  return {ground,stand,above,flying,effects,under,marks,rug}
}

Object.assign($out,{props})
})
define('make/kit.mjs',($need, $out) => {
// Builds bodies out of flat sides. Everything keeps two extra things next to its corners: a soft normal
// for the thick black line around it, and how far every corner is from the edges, for the thin lines inside.
const TAU = Math.PI*2
const sub = (a, b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const size = a => Math.hypot(...a)
const unit = a => { const n = size(a) || 1; return [a[0]/n,a[1]/n,a[2]/n] }
const rgb = c => [1,3,5].map(i => parseInt(c.slice(i,i+2),16)/255)
const mix = (a, b, k) => '#'+[1,3,5].map(i => Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')

// Numbers that are always the same for the same seed
function dice(seed = 1) {
  let n = seed*7919%2147483647 || 7
  return () => (n = (n*16807+11)%2147483647)/2147483647
}

// Makes triangles of a flat outline, also of one that is not round
function ears(points) {
  const all = points.map((_, i) => i), out = [], area = points.reduce((n, [x,y], i) => { const [u,v] = points[(i+1)%points.length]; return n+x*v-u*y },0)
  if (area<0) all.reverse()
  const side = (a, b, c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  for (let guard = 0; all.length>3 && guard<2000; guard++) {
    let cut = false
    for (let i = 0; i<all.length; i++) {
      const [a,b,c] = [all[(i+all.length-1)%all.length],all[i],all[(i+1)%all.length]], [p,q,r] = [points[a],points[b],points[c]]
      if (side(p,q,r)<=1e-7) continue
      if (all.some(k => k!==a && k!==b && k!==c && side(p,q,points[k])>=0 && side(q,r,points[k])>=0 && side(r,p,points[k])>=0)) continue
      out.push([a,b,c]); all.splice(i,1); cut = true
      break
    }
    if (!cut) all.splice(0,1)
  }
  if (all.length===3) out.push(all)
  return area<0 ? out.map(t => [t[0],t[1],t[2]]) : out
}

// One body with one colour. sides: lists of corners, seen from outside against the clock.
// glow: 0 to 1, how much it shines by itself · line: the thin lines on edges that turn by more than crease degrees · rim: how thick its outline is, 1 is normal
function solid(sides, color, {glow = 0, line = 1, rim = 1, smooth = false, crease = 41} = {}) {
  return {sides,color,glow,line,rim,smooth,crease}
}
const turnX = (b, a) => move(b,([x,y,z]) => [x,y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)])
const turnY = (b, a) => move(b,([x,y,z]) => [x*Math.cos(a)+z*Math.sin(a),y,-x*Math.sin(a)+z*Math.cos(a)])
const turnZ = (b, a) => move(b,([x,y,z]) => [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z])
const shift = (b, x, y, z) => move(b,p => [p[0]+x,p[1]+y,p[2]+z])
const stretch = (b, x, y = x, z = x) => { const out = move(b,p => [p[0]*x,p[1]*y,p[2]*z]); return x*y*z<0 ? flip(out) : out }
const flip = b => Array.isArray(b) ? b.map(flip) : {...b,sides:b.sides.map(s => [...s].reverse())}
const mirror = b => stretch(b,-1,1,1)
const pair = b => [b,mirror(b)].flat()
const move = (b, how) => Array.isArray(b) ? b.map(o => move(o,how)) : {...b,sides:b.sides.map(s => s.map(how))}

// Turns a line of points [radius, height] around the middle. tall: how deep it is compared to its width
function lathe(profile, n, color, {deep = 1, turn = 0, ...more} = {}) {
  const ring = ([r,y]) => Array.from({length:n},(_, i) => { const a = (i+turn)/n*TAU; return [Math.sin(a)*r,y,Math.cos(a)*r*deep] })
  const rows = profile.map(ring), sides = []
  for (let k = 0; k+1<rows.length; k++) for (let i = 0; i<n; i++) {
    const j = (i+1)%n, side = [rows[k][i],rows[k][j],rows[k+1][j],rows[k+1][i]].filter((p, at, all) => size(sub(p,all[(at+1)%all.length]))>1e-5)
    if (side.length>2) sides.push(side)
  }
  if (profile[0][0]>1e-4) sides.push([...rows[0]].reverse())
  if (profile.at(-1)[0]>1e-4) sides.push(rows.at(-1))
  return solid(sides,color,more)
}
const cone = (r, h, n, color, more) => lathe([[r,0],[0,h]],n,color,more)
const drum = (r, h, n, color, {cut = .12, top = r, ...more} = {}) => lathe([[r*(1-cut),0],[r,h*cut],[top,h*(1-cut)],[top*(1-cut),h]],n,color,more)
const gem = (r, h, n, color, {low = .35, ...more} = {}) => lathe([[0,0],[r,h*low],[0,h]],n,color,more)
// A ball of flat sides
function ball(r, color, {n = 10, rows = 6, squash = 1, ...more} = {}) {
  return lathe(Array.from({length:rows+1},(_, i) => { const a = i/rows*Math.PI; return [Math.sin(a)*r+(i%rows ? 0 : 0),-Math.cos(a)*r*squash] }),n,color,more)
}
function box(w, h, d, color, {cut = Math.min(w,h,d)*.16, ...more} = {}) {
  const x = w/2, z = d/2, ring = (k, y) => [[-x+k,y,z-k*0],[x-k,y,z],[x,y,z-k],[x,y,-z+k],[x-k,y,-z],[-x+k,y,-z],[-x,y,-z+k],[-x,y,z-k]]
  const small = (y) => ring(cut,y).map(([a,b,c]) => [a*(1-cut/x),b,c*(1-cut/z)]), rows = [small(0),ring(cut,cut),ring(cut,h-cut),small(h)], sides = []
  for (let k = 0; k<3; k++) for (let i = 0; i<8; i++) { const j = (i+1)%8; sides.push([rows[k][i],rows[k][j],rows[k+1][j],rows[k+1][i]]) }
  sides.push([...rows[0]].reverse(),rows[3])
  return solid(sides,color,more)
}
// Shrinks an outline: every corner goes to the inside by k
function inset(points, k) {
  const n = points.length, area = points.reduce((s, [x,y], i) => { const [u,v] = points[(i+1)%n]; return s+x*v-u*y },0), way = area>0 ? 1 : -1
  return points.map((p, i) => {
    const a = points[(i+n-1)%n], b = points[(i+1)%n], u = [p[0]-a[0],p[1]-a[1]], v = [b[0]-p[0],b[1]-p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1
    const m = [(-u[1]/lu-v[1]/lv)*way,(u[0]/lu+v[0]/lv)*way], l = Math.hypot(...m) || 1, sharp = Math.min(2.2,2/l)
    return [p[0]+m[0]/l*k*sharp,p[1]+m[1]/l*k*sharp]
  })
}
// A flat outline (x, y) with some depth and cut edges. at: how far in front its middle is, also as a rule (x, y) => z
function plate(points, depth, color, {cut = Math.min(depth*.4,2), at = 0, ...more} = {}) {
  const area = points.reduce((s, [x,y], i) => { const [u,v] = points[(i+1)%points.length]; return s+x*v-u*y },0)
  if (area<0) points = [...points].reverse()
  const small = cut>.01 ? inset(points,cut) : points, h = depth/2, n = points.length, z = typeof at==='function' ? at : () => at, tri = ears(small), sides = []
  const lay = (list, d) => list.map(([x,y]) => [x,y,z(x,y)+d]), front = lay(small,h), back = lay(small,-h), f = lay(points,h-cut*.8), b = lay(points,-h+cut*.8)
  const flat = typeof at!=='function' && convex(small)
  if (flat) sides.push(front,[...back].reverse())
  else for (const t of tri) sides.push(t.map(i => front[i]),[...t].reverse().map(i => back[i]))
  for (let i = 0; i<n; i++) { const j = (i+1)%n; sides.push([f[i],f[j],front[j],front[i]],[b[i],b[j],f[j],f[i]],[back[i],back[j],b[j],b[i]]) }
  return solid(sides,color,more)
}
const convex = p => p.every((b, i) => { const a = p[(i+p.length-1)%p.length], c = p[(i+1)%p.length]; return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])>=-1e-6 })
// Like a pillow: thick in the middle and thin at its edge, cut like a stone
function pillow(points, depth, color, {top = .42, at = 0, back = 1, ...more} = {}) {
  const area = points.reduce((s, [x,y], i) => { const [u,v] = points[(i+1)%points.length]; return s+x*v-u*y },0)
  if (area<0) points = [...points].reverse()
  const n = points.length, mx = points.reduce((s, p) => s+p[0],0)/n, my = points.reduce((s, p) => s+p[1],0)/n, h = depth/2, sides = []
  const z = typeof at==='function' ? at(mx,my) : at
  const reach = Math.min(...points.map((p, i) => { const q = points[(i+1)%n], l = Math.hypot(q[0]-p[0],q[1]-p[1]) || 1; return Math.abs((q[0]-p[0])*(p[1]-my)-(p[0]-mx)*(q[1]-p[1]))/l }))
  const small = convex(points) ? points.map(([x,y]) => [mx+(x-mx)*top,my+(y-my)*top]) : inset(points,Math.max(.4,reach*.45)), tri = convex(small) ? null : ears(small)
  const f = small.map(([x,y]) => [x,y,z+h]), b = small.map(([x,y]) => [x,y,z-h*back]), m = points.map(([x,y]) => [x,y,z])
  if (tri) for (const t of tri) sides.push(t.map(i => f[i]),[...t].reverse().map(i => b[i]))
  else sides.push(f,[...b].reverse())
  for (let i = 0; i<n; i++) { const j = (i+1)%n; sides.push([m[i],m[j],f[j],f[i]],[b[i],b[j],m[j],m[i]]) }
  return solid(sides,color,more)
}
// A tube along points in space
function tube(points, r, color, {n = 6, end = r, ...more} = {}) {
  const rows = points.map((p, i) => {
    const a = points[Math.max(0,i-1)], b = points[Math.min(points.length-1,i+1)], d = unit(sub(b,a)), up = Math.abs(d[1])<.9 ? [0,1,0] : [1,0,0], u = unit(cross(up,d)), v = cross(d,u), w = r+(end-r)*i/(points.length-1)
    return Array.from({length:n},(_, k) => { const t = k/n*TAU; return [0,1,2].map(q => p[q]+(u[q]*Math.cos(t)+v[q]*Math.sin(t))*w) })
  })
  const sides = []
  for (let k = 0; k+1<rows.length; k++) for (let i = 0; i<n; i++) { const j = (i+1)%n; sides.push([rows[k][i],rows[k][j],rows[k+1][j],rows[k+1][i]]) }
  sides.push([...rows[0]].reverse(),rows.at(-1))
  return solid(sides,color,{line:0,...more})
}
// A stone: a ball whose corners have been moved a little
function rock(r, color, random, {n = 7, rows = 4, rough = .22, squash = .8, ...more} = {}) {
  const b = ball(r,color,{n,rows,squash,...more}), seen = new Map()
  return move(b,p => { const key = p.map(v => v.toFixed(2)).join(); if (!seen.has(key)) seen.set(key,1-rough/2+random()*rough); const k = seen.get(key); return [p[0]*k,p[1]*k,p[2]*k] })
}

// A cut stone of triangles, more lively than a ball: 20 of them, or 80 with fine
function chunk(r, color, random, {rough = .2, squash = .8, fine = false, turn = random()*TAU, ...more} = {}) {
  const g = (1+Math.sqrt(5))/2, dots = [[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(unit)
  let sides = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]
  if (fine) {
    const mids = new Map(), mid = (a, b) => { const k = a<b ? a+'|'+b : b+'|'+a; if (!mids.has(k)) { mids.set(k,dots.length); dots.push(unit([0,1,2].map(i => dots[a][i]+dots[b][i]))) } return mids.get(k) }
    sides = sides.flatMap(([a,b,c]) => { const u = mid(a,b), v = mid(b,c), w = mid(c,a); return [[a,u,w],[b,v,u],[c,w,v],[u,v,w]] })
  }
  const all = dots.map(p => { const k = r*(1-rough/2+random()*rough); return [(p[0]*Math.cos(turn)+p[2]*Math.sin(turn))*k,p[1]*k*squash,(-p[0]*Math.sin(turn)+p[2]*Math.cos(turn))*k] })
  return solid(sides.map(s => s.map(i => all[i])),color,more)
}

// Everything as rows of numbers: place 3, normal 3, colour 4 (the last one is the glow), soft normal 3 and outline 1, edges 3 and line 1
const stride = 18
function bake(bodies) {
  const out = [], far = 99
  for (const {sides,color,glow,line,rim,smooth,crease = 41} of [bodies].flat(9)) {
    const soft = new Map(), key = p => p.map(v => Math.round(v*50)).join(), normals = sides.map(s => unit(s.reduce((n, p, i) => { const q = s[(i+1)%s.length], c = cross(p,q); return [n[0]+c[0],n[1]+c[1],n[2]+c[2]] },[0,0,0])))
    sides.forEach((s, at) => s.forEach((p, i) => {
      const a = sub(s[(i+1)%s.length],p), b = sub(s[(i+s.length-1)%s.length],p), w = Math.acos(Math.max(-1,Math.min(1,(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/(size(a)*size(b) || 1)))), n = soft.get(key(p)) ?? [0,0,0]
      soft.set(key(p),n.map((v, k) => v+normals[at][k]*w))
    }))
    // An edge gets a line if both sides next to it turn away from each other
    const next = new Map(), edge = (a, b) => { const [p,q] = [key(a),key(b)]; return p<q ? p+'|'+q : q+'|'+p }, limit = Math.cos(crease*Math.PI/180)
    sides.forEach((s, at) => s.forEach((p, i) => { const e = edge(p,s[(i+1)%s.length]); next.set(e,[...next.get(e) ?? [],at]) }))
    const sharp = (a, b) => { const [m,n] = next.get(edge(a,b)) ?? []; return n===undefined || normals[m][0]*normals[n][0]+normals[m][1]*normals[n][1]+normals[m][2]*normals[n][2]<limit }
    const c = typeof color==='string' ? rgb(color) : color
    sides.forEach((s, at) => {
      for (let i = 1; i+1<s.length; i++) {
        const t = [s[0],s[i],s[i+1]], area = size(cross(sub(t[1],t[0]),sub(t[2],t[0])))
        if (area<1e-6) continue
        // which of the three edges are real ones: across from the first, the second and the third corner
        const real = [sharp(t[1],t[2]),i+1===s.length-1 && sharp(t[2],t[0]),i===1 && sharp(t[0],t[1])]
        // The renderer wants the corners the other way round
        for (const k of [0,2,1]) {
          const across = [0,1,2].map(e => { const [u,v] = [t[(e+1)%3],t[(e+2)%3]]; return !real[e] ? far : e===k ? area/(size(sub(u,v)) || 1) : 0 })
          const n = unit(soft.get(key(t[k])))
          out.push(...t[k],...(smooth ? n : normals[at]),...c,glow,...n,rim,...across,line)
        }
      }
    })
  }
  return new Float32Array(out)
}

Object.assign($out,{TAU,rgb,mix,dice,ears,solid,turnX,turnY,turnZ,shift,stretch,mirror,pair,move,lathe,cone,drum,gem,ball,box,inset,plate,pillow,tube,rock,chunk,stride,bake})
})
define('rules/brush.js',($need, $out) => {
// The brushes of draw.js and props.js for a field you look at from the side. Every stroke becomes a small
// flat piece in the world: 12 numbers for where it lies, 4 for its colour, 4 for what it is.
// strokes.gdshader draws them. A piece lies on the ground, floats above it, or stands up and faces the camera.
let TAU,clamp; $need('phase-shift/math.js',m => { TAU = m.TAU; clamp = m.clamp })
let ink; $need('phase-shift/ink.js',m => { ink = m.ink })
let ears; $need('make/kit.mjs',m => { ears = m.ears })

const U = .025 // one point of the rules in the world
const each = 20
const DISC = 0, ARC = 1, LINE = 2, TRI = 3, BALL = 4, STICK = 5, GLOW = 6, RECT = 7

const colours = new Map()
function read(c) {
  let v = colours.get(c)
  if (v) return v
  if (c[0]==='#') v = [1,3,5,7].map((i, k) => c.length>i ? parseInt(c.slice(i,i+2),16)/255 : k===3 ? 1 : 0)
  else { const n = c.match(/[\d.]+/g).map(Number); v = [n[0]/255,n[1]/255,n[2]/255,n[3] ?? 1] }
  if (c.length===4) v = [...[1,2,3].map(i => parseInt(c[i]+c[i],16)/255),1]
  if (colours.size>4000) colours.clear()
  colours.set(c,v)
  return v
}

function layer(most = 4096) {
  const row = new Float32Array(most*each)
  let n = 0
  return {row,get n() { return n },clear() { row.fill(0,0,n*each); n = 0 },
    // a: the middle, u and v: where its right and its upper side are
    push(ax, ay, az, ux, uy, uz, vx, vy, vz, c, alpha, kind, p = 0, q = 0, r = 0) {
      if (n>=most) return
      const i = n++*each
      row[i] = ux; row[i+1] = vx; row[i+3] = ax; row[i+4] = uy; row[i+5] = vy; row[i+7] = ay; row[i+8] = uz; row[i+9] = vz; row[i+10] = 1; row[i+11] = az
      row[i+12] = c[0]; row[i+13] = c[1]; row[i+14] = c[2]; row[i+15] = c[3]*alpha
      row[i+16] = kind; row[i+17] = p; row[i+18] = q; row[i+19] = r
    }}
}

// size: [width, height] of the field · tilt: how steep the camera looks down
function brushes(size, tilt) {
  const cos = Math.cos(tilt), sin = Math.sin(tilt), stack = [], words = [], stamps = []
  let to = null, up = null, high = 0, M = [1,0,0,1,0,0], alpha = 1, path = [], own = null
  const wx = x => (x-size[0]/2)*U, wz = y => (y-size[1]/2)*U
  // From the drawing into the world. up: the line on the ground that a standing drawing belongs to
  const X = (x, y) => M[0]*x+M[2]*y+M[4], Y = (x, y) => M[1]*x+M[3]*y+M[5]
  const grown = () => Math.sqrt(Math.abs(M[0]*M[3]-M[1]*M[2]))
  // Puts a piece with its middle at x, y and two sides. All in the drawing, already turned by M.
  function put(x, y, ux, uy, vx, vy, c, kind, p, q, r) {
    if (up===null) to.push(wx(x),high*U,wz(y),ux*U,0,uy*U,vx*U,0,vy*U,c,alpha,kind,p,q,r)
    else { const h = up-y; to.push(wx(x),(high+h*cos)*U,wz(up)-h*sin*U,ux*U,-uy*cos*U,uy*sin*U,vx*U,-vy*cos*U,vy*sin*U,c,alpha,kind,p,q,r) }
  }
  // Always faces the camera, also in a drawing that lies flat
  function face(x, y, r, c, kind, p, q = 0) {
    if (up!==null) return put(x,y,r,0,0,-r,c,kind,p,q)
    to.push(wx(x),(high+r*cos)*U,wz(y)-r*sin*U*.2,r*U,0,0,0,r*cos*U,-r*sin*U,c,alpha,kind,p,q)
  }
  const disc = (x, y, r, fill) => { const k = grown(); r = Math.max(0,r)*k; put(X(x,y),Y(x,y),r,0,0,-r,paint(fill),DISC) }
  const oval = (x, y, rx, ry, fill) => { const a = X(x,y), b = Y(x,y); put(a,b,X(x+rx,y)-a,Y(x+rx,y)-b,X(x,y-ry)-a,Y(x,y-ry)-b,paint(fill),DISC) }
  // Angles run like on a canvas: with the clock, 0 is on the right
  function arc(x, y, r, col, w = 2, part = 1, from = -TAU/4, squash = 1) {
    const k = grown(), out = Math.max(.01,r*k+w*k/2)
    if (part<=0) return
    put(X(x,y),Y(x,y),out,0,0,out*squash,paint(col),ARC,Math.max(0,r*k-w*k/2)/out,((from%TAU)+TAU)%TAU,clamp(part,0,1))
  }
  function line(x, y, tx, ty, col, w, kind = LINE, more = 0) {
    const a = X(x,y), b = Y(x,y), c = X(tx,ty), d = Y(tx,ty), l = Math.hypot(c-a,d-b), h = w*grown()/2, u = l>1e-6 ? (c-a)/l : 1, v = l>1e-6 ? (d-b)/l : 0, long = l/2+h
    if (h<=0) return
    put((a+c)/2,(b+d)/2,u*long,v*long,-v*h,u*h,paint(col),kind,h/long,more)
  }
  // Without round ends
  const band = (x, y, tx, ty, r, col) => { const a = X(x,y), b = Y(x,y), c = X(tx,ty), d = Y(tx,ty), l = Math.hypot(c-a,d-b) || 1, u = (c-a)/l, v = (d-b)/l; put((a+c)/2,(b+d)/2,(c-a)/2,(d-b)/2,-v*r,u*r,paint(col),RECT) }
  function shape(points, fill) {
    const c = paint(fill), p = points.map(([x,y]) => [X(x,y),Y(x,y)])
    for (const t of p.length===3 ? [[0,1,2]] : ears(p)) { const [a,b,d] = t.map(i => p[i]); put((b[0]+d[0])/2,(b[1]+d[1])/2,(b[0]-a[0])/2,(b[1]-a[1])/2,(d[0]-a[0])/2,(d[1]-a[1])/2,c,TRI) }
  }
  const shade = (c, a) => c.slice(0,7)+Math.round(clamp(a,0,1)*255).toString(16).padStart(2,'0')
  const seen = (fill, a, run) => { const old = alpha; alpha *= a; run(); alpha = old }
  const ball = (x, y, r, fill, a = 1) => { const k = grown(), big = (r+2.6)*k; face(X(x,y),Y(x,y),big,paint(fill),BALL,r*k/big) }
  const glow = (x, y, r, fill) => face(X(x,y),Y(x,y),r*grown(),paint(fill),GLOW,0)
  const stick = (x, y, tx, ty, col, w) => line(x,y,tx,ty,col,w+5,STICK,w/(w+5))
  const hoop = (x, y, r, col, w = 2.5, part = 1, from = -TAU/4, a = 1) => { arc(x,y,r,shade(ink,a),w+4.6,part,from); arc(x,y,r,col,w,part,from) }
  const edge = (points, col, w) => points.forEach((p, i) => { const q = points[(i+1)%points.length]; line(...p,...q,col,w) })
  const solid = (points, fill, a = 1) => { edge(points,shade(ink,a),5.2); shape(points,fill) }
  const paint = c => typeof c==='string' ? read(c) : c.stops ? read(c.stops[0]) : c
  // A place in the drawing as a place in the world
  const spot = (x, y) => { const a = X(x,y), b = Y(x,y); return up===null ? [wx(a),high*U,wz(b)] : [wx(a),(high+(up-b)*cos)*U,wz(up)-(up-b)*sin*U] }
  // Pictures of items and of your figure are bodies of their own, see stickers.gd and things in scene.js
  const stamp = (id, x, y, r, a = 1) => stamps.push([id,...spot(x,y),r*grown()*U,a*alpha])
  const image = (id, x, y, size, flip, tone, a = 1) => own?.(id,X(x,y),Y(x,y),size,flip,tone,a,Math.atan2(M[1],M[0]))

  // What props.js needs of a canvas
  const ctx = {
    save() { stack.push([M,alpha]) }, restore() { [M,alpha] = stack.pop() },
    translate(x, y) { M = [M[0],M[1],M[2],M[3],X(x,y),Y(x,y)] },
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); M = [M[0]*c+M[2]*s,M[1]*c+M[3]*s,M[2]*c-M[0]*s,M[3]*c-M[1]*s,M[4],M[5]] },
    scale(x, y) { M = [M[0]*x,M[1]*x,M[2]*y,M[3]*y,M[4],M[5]] },
    set globalAlpha(a) { alpha = a }, get globalAlpha() { return alpha },
    beginPath() { path = [] }, moveTo(x, y) { path.push([[x,y]]) }, lineTo(x, y) { path.length ? path.at(-1).push([x,y]) : path.push([[x,y]]) },
    closePath() { const p = path.at(-1); if (p) p.closed = true },
    arc(x, y, r, a, b, back) { this.ellipse(x,y,r,r,0,a,b,back) },
    ellipse(x, y, rx, ry, turn, a, b, back) {
      const n = Math.max(6,Math.round(Math.abs(b-a)*4)), row = Array.from({length:n+1},(_, i) => { const t = a+(b-a)*i/n; return [x+Math.cos(t)*rx,y+Math.sin(t)*ry] })
      if (!path.length) path.push([])
      path.at(-1).push(...row)
      if (Math.abs(b-a)>TAU-.01) path.at(-1).round = [x,y,rx,ry]
    },
    quadraticCurveTo(a, b, x, y) { const [u,v] = path.at(-1).at(-1); for (let i = 1; i<=8; i++) { const t = i/8, s = 1-t; path.at(-1).push([s*s*u+2*s*t*a+t*t*x,s*s*v+2*s*t*b+t*t*y]) } },
    bezierCurveTo(a, b, c, d, x, y) { const [u,v] = path.at(-1).at(-1); for (let i = 1; i<=8; i++) { const t = i/8, s = 1-t; path.at(-1).push([s*s*s*u+3*s*s*t*a+3*s*t*t*c+t*t*t*x,s*s*s*v+3*s*s*t*b+3*s*t*t*d+t*t*t*y]) } },
    rect(x, y, w, h) { path.push([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]) },
    fill() { for (const p of path) if (p.round && p.length<40) oval(...p.round,this.fillStyle); else if (p.length>2) shape(p,this.fillStyle) },
    stroke() { for (const p of path) { for (let i = 1; i<p.length; i++) line(...p[i-1],...p[i],this.strokeStyle,this.lineWidth); if (p.closed && p.length>2) line(...p.at(-1),...p[0],this.strokeStyle,this.lineWidth) } },
    fillRect(x, y, w, h) { shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],this.fillStyle) },
    fillText(text, x, y) { words.push({p:spot(x,y),text,c:this.fillStyle,size:parseFloat(this.font.split(' ').find(s => s.endsWith('px')) ?? 16),a:alpha,plain:true}) },
    createRadialGradient() { return {stops:[],addColorStop(at, c) { this.stops.push(c) }} },
    createLinearGradient() { return this.createRadialGradient() },
    font:'16px',lineWidth:1,fillStyle:'#ffffff',strokeStyle:'#ffffff'
  }
  return {ctx,disc,oval,arc,line,band,shape,ball,glow,stick,hoop,solid,edge,stamp,image,shade,seen,spot,words,stamps,
    // Where the next strokes go. flat: on the ground or h above it · stand: upright, on the line y of the ground
    flat(where, h = 0) { to = where; up = null; high = h; M = [1,0,0,1,0,0]; alpha = 1 },
    stand(where, y, h = 0) { to = where; up = y; high = h; M = [1,0,0,1,0,0]; alpha = 1 },
    images(run) { own = run }}
}

Object.assign($out,{U,DISC,layer,brushes,ARC})
})
define('rules/scene.js',($need, $out) => {
// One moment of the game for the 3D picture. Figures, enemies, stones and everything you can pick up are bodies:
// this only says where they are. Warnings, shots and effects are strokes, see brush.js.
// It follows draw.js step by step, so both versions show the same things.
let marks; $need('phase-shift/foes.js',m => { marks = m.marks })
let rise; $need('phase-shift/game.js',m => { rise = m.rise })
let ink; $need('phase-shift/ink.js',m => { ink = m.ink })
let follow,lostPart,shake; $need('phase-shift/life.js',m => { follow = m.follow; lostPart = m.lostPart; shake = m.shake })
let TAU,ahead,angle,clamp,dist; $need('phase-shift/math.js',m => { TAU = m.TAU; ahead = m.ahead; angle = m.angle; clamp = m.clamp; dist = m.dist })
let placeOf; $need('phase-shift/places.js',m => { placeOf = m.placeOf })
let props; $need('phase-shift/props.js',m => { props = m.props })
let ARC,U,brushes,layer; $need('rules/brush.js',m => { ARC = m.ARC; U = m.U; brushes = m.brushes; layer = m.layer })

const mint = '#5af4e1', white = '#ffffff', dark = '#0b0c1c'
const mix = (c, k) => '#'+[1,3,5].map(i => Math.round(parseInt(c.slice(i,i+2),16)*(1-k)+parseInt(ink.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
const fold = (x, a, b) => { const w = Math.max(1,b-a), k = ((x-a)%(2*w)+2*w)%(2*w); return a+(k>w ? 2*w-k : k) }
const none = 0, struck = 1, icy = 2, golden = 3
const chest = 12 // how high shots fly

// most: how many strokes a layer can hold
function stage(tilt, most) {
  const ground = layer(most), air = layer(most), size = [960,570], b = brushes(size,tilt), ids = new WeakMap()
  let last = 0
  const id = o => { if (!ids.has(o)) ids.set(o,++last); return ids.get(o) }
  const wx = x => (x-size[0]/2)*U, wz = y => (y-size[1]/2)*U

  function show(g, {aim, calm = false, own = {}, name = () => '', bare = false} = {}) {
    const {hero} = g, self = 'hero:'+g.kit.id, place = placeOf(g.wave), {disc,oval,arc,line,band,shape,ball,glow,stick,hoop,solid,shade,stamp} = b
    size[0] = g.width; size[1] = g.height
    ground.clear(); air.clear()
    b.words.length = b.stamps.length = 0
    const bodies = [], bars = [], words = [], tags = []
    // A figure somewhere else than its owner: a double, a shadow, or an enemy that flies away
    const tones = {'':none,'#ffffffc0':struck}
    b.images((id, x, y, wide, flip, tone, a, roll) => bodies.push({id,x:wx(x),z:wz(b.at ?? y+wide*.24),y:b.at===undefined ? 0 : (b.at-y-wide*.24)*U,k:wide/56,yaw:flip ? -.6 : .6,roll,a,tone:tones[tone] ?? tone.slice(0,7)}))
    b.at = undefined
    const extra = props(b.ctx,g,{disc,arc,line,shape,oval,ball,stick,hoop,solid,stamp,image:b.image,shade,calm,self})
    const lie = (h = 0) => b.flat(ground,h), fly = (h = chest) => b.flat(air,h), stand = y => b.stand(air,y)

    // A jagged line that looks the same for its whole life
    function lightning(x, y, tx, ty, col, w, seed = 1) {
      const n = Math.max(3,Math.round(Math.hypot(tx-x,ty-y)/26)), a = Math.atan2(ty-y,tx-x)+Math.PI/2
      let from = [x,y]
      for (let i = 1; i<=n; i++) { const k = i<n ? Math.sin(seed*97+i*12.9)*9 : 0, to = [x+(tx-x)*i/n+Math.cos(a)*k,y+(ty-y)*i/n+Math.sin(a)*k]; line(...from,...to,col,w); from = to }
    }
    const token = (p, a = Math.min(1,p.left/.35)) => {
      const up = p.high ?? 0, age = (p.life ?? 9)-p.left, k = calm || p.of ? 1 : Math.min(1,.4+age/.3), r = (p.r+2)*k
      if (p.string) { stand(hero.y); let from = [hero.x+4,hero.y-hero.r]; for (let i = 1; i<=8; i++) { const t = i/8, s = 1-t, to = [s*s*(hero.x+4)+2*s*t*(hero.x+9)+t*t*p.x,s*s*(hero.y-hero.r)+2*s*t*(p.y+30)+t*t*(p.y+r-1)]; line(...from,...to,ink,2); from = to } }
      else { lie(); disc(p.x,p.y,p.r*.95,'#07081599') }
      if (p.flat) { lie(1); stamp(p.id,p.x,p.y,r,a); b.stamps.at(-1).push(1); return }
      stand(p.y)
      const y = p.y-up-p.r
      if (p.awake) { disc(p.x,y,r+3.6,ink); disc(p.x,y,r+1.8,'#ffdc94') }
      stamp(p.id,p.x,y,r,a)
    }

    // --- On the ground ------------------------------------------------------------------------------

    const since = clamp(g.time-(own.at ?? g.time),0,.1), past = calm ? 1 : since
    own.at = g.time
    const lives = own.bars ??= new WeakMap()
    const lifeOf = (o, big) => { if (!lives.has(o)) lives.set(o,{}); return follow(lives.get(o),clamp(o.hp/o.max,0,1),since,big) }

    // The life of a boss is a ring around its feet. It empties from the back to the front: what is left lies where you see it.
    lie()
    const known = own.tags ??= new Map()
    for (const o of known.keys()) if (o.hp<=0 || !g.foes.includes(o)) known.delete(o)
    for (const o of g.foes) if (o.boss && o.hp>0) {
      const life = lifeOf(o,.045), x = o.x+shake(life,calm), y = o.y, r = o.r*1.72, left = life.now, tag = known.get(o) ?? {see:0}, see = o.born>0 ? 0 : o.gone>0 ? .4 : 1
      known.set(o,tag)
      tag.see = calm ? see : tag.see+(see-tag.see)*Math.min(1,past*5)
      b.seen('',tag.see,() => {
        const part = (n, col, w) => arc(x,y,r,col,w,n,TAU/4-n*Math.PI), pop = life.strong && !calm ? clamp((life.flash-.4)/.6,0,1)*5 : 0
        const piece = (to, col, w) => { for (const s of [-1,1]) arc(x,y,r,col,w,Math.max(0,(to-left)/2),s>0 ? TAU/4+left*Math.PI : TAU/4-to*Math.PI) }
        part(1,ink,16); part(1,'#43305c',8.5)
        if (pop) piece(life.old,ink,16+pop)
        lostPart(life,calm,(share, fill) => piece(share,fill,8.5+pop))
        const two = o.phase===2
        part(left,two ? '#b8691f' : '#c93a52',8.5)
        part(left,two ? '#ffb347' : '#ff5f74',5.6)
        if (!o.phase) for (const s of [-1,1]) line(x+s*(r-5),y,x+s*(r+5),y,ink,3) // here its second phase starts
        if (o.shield>0) part(clamp(o.shield/(o.max*.6),0,1),'#eef6ff',3)
      })
      tags.push({n:id(o),text:name(o),x:wx(x),z:wz(y),r:(r+17)*U,c:o.nemesis ? '#ff9daa' : '#f1ecff',a:tag.see})
    }
    for (const p of g.pools) {
      const a = Math.min(1,p.left/.6,(p.end-p.left)/.2)
      disc(p.x,p.y,p.r,shade(p.c,.17*a))
      arc(p.x,p.y,p.r-1,shade(p.c,.42*a),1.5)
      if (p.look==='web') for (let i = 0; i<4; i++) line(p.x-Math.cos(i*.785)*p.r,p.y-Math.sin(i*.785)*p.r,p.x+Math.cos(i*.785)*p.r,p.y+Math.sin(i*.785)*p.r,shade(p.c,.4*a),1)
    }
    for (const [mine,on] of g.on) {
      const field = on.aura?.(g,mine)
      if (field) { disc(hero.x,hero.y,field.r,shade(field.c,field.faint ? .03 : .07)); arc(hero.x,hero.y,field.r,shade(field.c,field.faint ? .16 : .3),1.5) }
    }
    if (g.lean) arc(g.lean.x,g.lean.y,g.lean.r+9,shade('#8ff5b0',.5),2.5) // the rock that you lean on
    for (const p of g.pets) {
      const a = Math.min(1,p.left/.4)
      lie()
      extra.ground[p.kind]?.(p,a)
      if (p.kind==='slow') { disc(p.x,p.y,p.r,shade('#d9b8ff',.12*a)); arc(p.x,p.y,p.r,shade('#d9b8ff',.7*a),2); line(p.x,p.y,p.x+Math.cos(p.left*1.5)*p.r*.6,p.y+Math.sin(p.left*1.5)*p.r*.6,shade('#d9b8ff',.6*a),2) }
      if (p.kind==='mist') { disc(p.x,p.y,p.r,shade(p.c,.15*a)); arc(p.x,p.y,p.r-1,shade(p.c,.55*a),2) }
      if (p.kind==='seal') { disc(p.x,p.y,p.r,shade(p.c,.13*a)); arc(p.x,p.y,p.r,shade(p.c,.9*a),3); arc(p.x,p.y,p.r*.72,shade(p.c,.5*a),1.5); for (let i = 0; i<6; i++) { const q = ahead(p,i/6*TAU+p.left*.5,p.r*.72), k = ahead(p,(i+2)/6*TAU+p.left*.5,p.r*.72); line(q.x,q.y,k.x,k.y,shade(p.c,.45*a),1.5) } }
      if (p.kind==='rune') { disc(p.x,p.y,p.r*.62,shade(p.c,.12*a)); arc(p.x,p.y,p.r*.62,shade(p.c,.8*a),2); shape([0,1,2].map(i => { const q = ahead(p,i/3*TAU+p.left*.8,p.r*.4); return [q.x,q.y] }),shade(p.c,.55*a)) }
      if (p.kind==='counter') line(hero.x,hero.y,p.x,p.y,shade('#eceeff',.17),3)
      if (p.kind==='thing' && p.flat) token(p,a)
      if (p.kind==='chalk') { // a circle drawn by hand, stroke by stroke
        const done = calm ? 1 : clamp((g.time-p.at)/.5,0,1), n = 40
        for (const [r,w,f] of [[p.r,3,.85],[p.r-7,1.5,.45]]) { let from; for (let i = 0; i<=n*done; i++) { const t = i/n*TAU-1.2, k = r+Math.sin(t*3+r)*1.6, to = [p.x+Math.cos(t)*k,p.y+Math.sin(t)*k]; if (from) line(...from,...to,shade('#f4f1ff',f*a),w); from = to } }
      }
      if (p.kind==='hand') { // the hand of a clock
        const q = ahead(p,p.a,p.r), n = ahead(p,p.a+Math.PI,16)
        arc(p.x,p.y,p.r,shade('#ffdc94',.13),1.5)
        lie(4); stick(n.x,n.y,q.x,q.y,shade('#ffdc94',.9),3.5); ball(q.x,q.y,5,'#fff3d6')
      }
      if (p.kind==='arm') {
        const grow = Math.min(1,(p.life-p.left)/.35,p.left/.35), hit = clamp(1-(g.time-p.hit)/.3,0,1), sway = calm ? 0 : Math.sin(g.time*2.6+p.x)*9
        const to = p.to && hit ? p.to : {x:p.x+sway,y:p.y-52}, k = p.to && hit ? .55+.45*Math.sin(hit*Math.PI) : 1, tip = {x:p.x+(to.x-p.x)*k*grow,y:p.y+(to.y-p.y)*k*grow}, bend = {x:(p.x+tip.x)/2-sway*1.6,y:Math.min(p.y,tip.y)-26*grow}
        disc(p.x,p.y+3,15,'#07081599')
        stand(p.y)
        const way = Array.from({length:9},(_, i) => { const s = i/8, u = 1-s; return [u*u*p.x+2*u*s*bend.x+s*s*tip.x,u*u*p.y+2*u*s*bend.y+s*s*tip.y] })
        for (const [col,w] of [[ink,17],['#4fa3a5',12]]) for (let i = 1; i<9; i++) line(...way[i-1],...way[i],col,w*grow)
        for (const i of [3,5,7]) disc(...way[i],2.6*grow,'#bdf0e6')
        ball(tip.x,tip.y,5.5*grow,'#7fd0c9')
      }
      if (p.kind==='trail') { line(p.x,p.y,p.tx,p.ty,shade(p.c,.16*a),p.r*2); line(p.x,p.y,p.tx,p.ty,shade(p.c,.5*a),3) }
      if (p.kind==='hole') { disc(p.x,p.y,p.r,shade('#7a4fd0',.2*a)); for (let i = 1; i<4; i++) arc(p.x,p.y,p.r*((i/3+p.left*.8)%1),shade('#d6b8ff',.5*a),2); hoop(p.x,p.y,24*a,'#d6b8ff',2.5); disc(p.x,p.y,23*a,ink) }
      if (p.kind==='trap') { hoop(p.x,p.y,13,'#ffdc94',3.5); for (let i = 0; i<6; i++) { const q = ahead(p,i/6*TAU,12), k = ahead(p,i/6*TAU,5); line(q.x,q.y,k.x,k.y,'#ffdc94',2) } }
      if (p.kind==='wall') { line(p.x,p.y,p.tx,p.ty,shade('#bfe9ff',.25*a),18); lie(6); stick(p.x,p.y,p.tx,p.ty,shade('#eafcff',.95*a),5) }
    }
    lie()
    for (const m of g.mines) {
      const a = m.arm>0 ? .5 : 1
      hoop(m.x,m.y,m.r,shade(m.c,a),3); disc(m.x,m.y,m.r-1,dark); disc(m.x,m.y,4,shade(m.c,a))
    }
    for (const p of g.gems) { // cores, hearts and items that lie around
      const a = Math.min(1,p.left/.6), bob = calm ? 0 : Math.sin(p.left*2.4)*2
      lie()
      disc(p.x,p.y,8,'#07081599')
      if (p.kind==='item') { stand(p.y); stamp(p.id,p.x,p.y-20-bob,17); continue }
      if (p.left<3) arc(p.x,p.y,16,shade(p.kind==='heart' ? '#ff9daa' : '#c6a9ff',.7),2,p.left/3)
      bodies.push({id:p.kind==='heart' ? 'heart' : 'core',x:wx(p.x),z:wz(p.y),y:(5+bob)*U,k:a,yaw:calm ? 0 : g.time*2.2+p.x,roll:0,a:1,tone:none})
    }
    lie()
    // How far your attacks go, only while you hold the key for the attack move. It comes and goes softly.
    own.see = clamp((own.see ?? 0)+(own.aims || g.time<own.glow ? past*9 : -past*3),0,1)
    own.reach = calm ? g.v.range : (own.reach ?? g.reach)+(g.v.range-(own.reach ?? g.reach))*Math.min(1,past*8)
    if (own.see>0) { disc(hero.x,hero.y,own.reach,shade(mint,.05*own.see)); arc(hero.x,hero.y,own.reach,shade(mint,.6*own.see),2) }
    if (g.rule?.at) { const p = g.rule.at; disc(p.x,p.y,p.r,shade('#8ff5b0',.12)); arc(p.x,p.y,p.r,'#8ff5b0',2.5,clamp((g.rule.left ?? 7)/7,0,1)) }
    if (g.zone) { // outside of this circle you lose life
      const z = g.zone, far = Math.hypot(g.width,g.height)
      arc(z.x,z.y,(far+z.r)/2,'#ff4d6430',far-z.r); arc(z.x,z.y,z.r,'#ff8f9c',2.5)
    }

    // Where a gaze does not reach: the shadow of the rocks
    function gaze(w, hit) {
      const t = 1-w.left/w.end, all = [[0,0],[g.width,0],[g.width,g.height],[0,g.height]]
      shape(all,shade(w.c,hit ? .5*w.left/w.end : .1+.16*t))
      if (hit) return
      for (const k of g.rocks) {
        const a = angle(w,k), d = dist(w,k), s = Math.asin(Math.min(.98,k.r*.95/d)), near = Math.sqrt(Math.max(1,d*d-k.r*k.r)), far = p => { let l = 1600; for (const [o,v,max] of [[p.x,Math.cos(p.a),g.width],[p.y,Math.sin(p.a),g.height]]) if (Math.abs(v)>1e-6) l = Math.min(l,Math.max(0,((v>0 ? max : 0)-o)/v)); return l }
        const one = {...ahead(w,a-s,near),a:a-s}, two = {...ahead(w,a+s,near),a:a+s}, p = [one,two,ahead(two,a+s,far(two)),ahead(one,a-s,far(one))].map(q => [q.x,q.y])
        shape(p,shade(place.edge,.85)); shape(p,shade(mint,.2))
        line(...p[0],...p[3],shade(mint,.8),2); line(...p[1],...p[2],shade(mint,.8),2)
      }
      arc(w.x,w.y,60,w.c,5,t)
    }
    // Every warning is a soft area that fills up. When it is full, it strikes.
    function zone(w, hit) {
      const kind = w.shape ?? w.kind, t = 1-w.left/w.end, col = w.c, a = hit ? w.left/w.end : 1
      if (kind==='gaze') return gaze(w,hit)
      if (kind==='line') {
        if (w.look==='aim' && !hit) { line(w.x,w.y,w.tx,w.ty,shade(col,.35+.5*t),1.5+1.5*t); arc(w.tx,w.ty,8,col,2); return }
        for (const s of w.more ? [w,w.more] : [w]) {
          const n = Math.atan2(s.ty-s.y,s.tx-s.x)+Math.PI/2, x = Math.cos(n)*w.r, y = Math.sin(n)*w.r
          band(s.x,s.y,s.tx,s.ty,w.r,shade(col,hit ? .75*a : .16))
          band(s.x,s.y,s.tx,s.ty,w.r*(hit ? .4*a : t),hit ? shade(white,a) : shade(col,.22))
          if (!hit) for (const k of [-1,1]) line(s.x+x*k,s.y+y*k,s.tx+x*k,s.ty+y*k,shade(col,.95),3)
        }
      } else if (kind==='fan') {
        for (let i = 0; i<w.n; i++) { const c = w.a+(i-(w.n-1)/2)*w.step, q = ahead(w,c,w.r*(.35+.65*t)); line(w.x,w.y,q.x,q.y,shade(col,.65),2.4) }
      } else if (kind==='cone') {
        const side = r => [[w.x,w.y],...Array.from({length:13},(_, i) => { const q = ahead(w,w.a-w.wide+2*w.wide*i/12,r); return [q.x,q.y] })]
        shape(side(w.r),shade(col,hit ? .6*a : .16))
        if (!hit) shape(side(w.r*t),shade(col,.22))
        b.edge(side(w.r),shade(hit ? white : col,hit ? a : .85),2.4)
      } else if (kind==='half') { // everything on one side of a cut through the field
        const x = Math.cos(w.a), y = Math.sin(w.a), all = [[0,0],[g.width,0],[g.width,g.height],[0,g.height]], far = Math.max(...all.map(([u,v]) => (u-w.x)*x+(v-w.y)*y))
        const cut = to => { const deep = ([u,v]) => (u-w.x)*x+(v-w.y)*y, side = (p, q, d) => { const m = deep(p)-d, n = deep(q)-d, k = m/(m-n); return [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k] }
          let row = all
          for (const [d,s] of [[0,1],[to,-1]]) { const next = []; row.forEach((p, i) => { const q = row[(i+1)%row.length], m = (deep(p)-d)*s>=0, n = (deep(q)-d)*s>=0; if (m) next.push(p); if (m!==n) next.push(side(p,q,d)) }); row = next }
          return row }
        for (const [d,f] of hit ? [[far,.34*a]] : [[far,.12],[far*t,.15]]) { const p = cut(d); if (p.length>2) shape(p,shade(col,f)) }
        const ends = []
        for (const [n,i] of [[g.width,0],[g.height,1]]) for (const e of [0,n]) { const dir = i ? x : -y; if (Math.abs(dir)<1e-6) continue; const k = (e-[w.x,w.y][i])/dir, q = [w.x-y*k,w.y+x*k]; if (q[1-i]>=-1 && q[1-i]<=[g.height,g.width][i]+1) ends.push(q) }
        if (ends.length>1) line(...ends[0],...ends.at(-1),shade(hit ? white : col,a),hit ? 4 : 2.8)
      } else if (kind==='bolt') { // lightning that comes down on a place
        disc(w.tx,w.ty,w.r*(1.1-.3*a),shade(col,.3*a)); arc(w.tx,w.ty,w.r,shade(white,a),2)
        stand(w.ty); lightning(w.tx-14,w.ty-190,w.tx,w.ty,shade(col,a),4*a+1,w.x); lie()
      } else {
        disc(w.tx,w.ty,w.r,shade(col,hit ? .55*a : .16))
        if (!hit) disc(w.tx,w.ty,w.r*t,shade(col,.22))
        arc(w.tx,w.ty,w.r-1,hit ? shade(white,a) : shade(col,.9),hit ? 3 : 2.6)
        if (hit && w.look==='bolt') { stand(w.ty); lightning(w.tx-14,w.ty-190,w.tx,w.ty,shade(white,a),3,w.tx); lie() }
        if (!hit && w.lob) { const h = (1-t)*190; stand(w.ty); ball(w.tx-(1-t)*(w.tx-w.x)*.5,w.ty-h-8,6,col); lie() } // the thing that is falling down
      }
    }
    for (const w of g.warns) zone(w)
    for (const f of g.fx) if (f.kind==='strike') zone(f,true)
    for (const r of g.rings) {
      const gap = r.gap!==undefined ? r.wide : 0, from = gap ? r.gap+gap/2 : 0
      lie(1)
      arc(r.x,r.y,r.r,shade(r.c,.28),r.w*2,(TAU-gap)/TAU,from); hoop(r.x,r.y,r.r,r.c,4,(TAU-gap)/TAU,from)
      if (gap) for (const s of [-1,1]) { const q = ahead(r,r.gap+s*gap/2,r.r); ball(q.x,q.y,5,mint) }
    }
    lie()
    if (g.goal) hoop(g.goal.x,g.goal.y,5.5,mint,2.4)

    // --- Everyone who stands on it --------------------------------------------------------------------

    const hot = (x, y, tx, ty, col, r) => { line(x,y,tx,ty,ink,r*2+5); line(x,y,tx,ty,col,r*2); line(x,y,tx,ty,white,r*.7) }
    for (const o of g.foes) { // lines between them
      fly(9)
      for (const x of o.links ?? []) if (x.hp>0) stick(o.x,o.y,x.x,x.y,o.c,o.boss ? 1.5 : 2.5)
      if (o.laser && o.mate) o.laser>1 ? hot(o.x,o.y,o.mate.x,o.mate.y,o.c,6.5) : line(o.x,o.y,o.mate.x,o.mate.y,shade(o.c,.5),1.5)
      for (const l of o.beams ?? []) {
        const s = l.from ?? o
        l.hot ? hot(s.x,s.y,l.x,l.y,o.c,l.r) : line(s.x,s.y,l.x,l.y,shade(o.c,.6),1.8)
        if (l.from) ball(s.x,s.y,5,mint) // here you can go through
      }
    }
    const foes = []
    for (const o of g.foes) {
      if (o.hp<=0 || o.away) continue
      const born = o.born>0 ? clamp(1-o.born/.5,.15,1) : 1, up = (o.air || 0)+(o.fly ? o.high ? 34 : 16 : 0), tall = o.r*2.45*(o.id==='swarm' || o.id==='imp' ? 1.15 : 1)
      lie()
      disc(o.x,o.y,o.r*(up ? .7 : .95),'#07081580')
      if (o.hue) { arc(o.x,o.y,o.r*1.12,ink,6); arc(o.x,o.y,o.r*1.12,o.hue==='red' ? '#ff5f6f' : '#5fb4ff',3) }
      if (o.elite) hoop(o.x,o.y,o.r*1.25,marks[o.elite].c,2.5)
      if (g.focus===o) arc(o.x,o.y,o.r*1.5,white,2.2)
      if (o.gone>0) { if (o.kind.boss || o.id==='digger') arc(o.x,o.y,o.r*.8,shade(o.c,.5),2); continue }
      if (o.phase===2 && !up) { // it glows for the rest of the fight
        const flare = clamp(1-(g.time-o.flare)/1.1,0,1), beat = calm ? .5 : .5+.5*Math.sin(g.time*2.2)
        disc(o.x,o.y,o.r*(1.5+flare*1.6),shade('#ffb347',.14+.08*beat+.2*flare))
      }
      const guarded = o.id==='shield' || o.id==='beetle', one = {n:id(o),id:o.id,x:wx(o.x),z:wz(o.y),y:up*U,k:o.r/20*(o.id==='swarm' || o.id==='imp' ? 1.15 : 1),yaw:guarded && o.face!==undefined ? o.face : angle(o,hero),
        tone:o.hit>0 ? struck : o.stun>0 || o.slowLeft>0 && o.slow>.33 ? icy : none,born:o.decoy ? .5 : born,boss:o.boss ? 1 : 0,scar:o.nemesis ? 1 : 0,age:o.age || 0,fast:o.fast || 1}
      foes.push(one)
      ;(o.parts ?? []).forEach((q, i) => { lie(); disc(q.x,q.y,o.r*.7,'#07081560'); foes.push({...one,n:one.n+'/'+i,x:wx(q.x),z:wz(q.y),yaw:angle(q,hero),born:.5*born,scar:0}) }) // its reflection
      if (guarded) { const wide = o.id==='shield' ? 1.1 : 1.25; lie(6); hoop(o.x,o.y,o.r+9,g.time-(o.clang ?? -9)<.12 ? white : o.c,4,wide/Math.PI,o.face-wide) } // the side that is protected
      if (o.spin>0) { fly(); for (let i = 0; i<2; i++) { const q = ahead(o,o.age*7+i*Math.PI,o.r+16); hoop(q.x,q.y,7,'#ffd68a',4,.5,o.age*7) } }
      stand(o.y+o.r*.4)
      const y = o.y-tall*.45-up
      if (o.burnLeft>0) for (let i = 0; i<3; i++) ball(o.x+(i-1)*o.r*.6,y-(o.age*1.7+i*.33)%1*16,3,'#ffb36b')
      if (o.stone>g.time) hoop(o.x,y,o.r*1.45,'#d8d6ea',3,(o.stone-g.time)/2,-Math.PI/2)
      extra.marks(o,y)
      if (o.boss || born<1 || o.decoy) continue
      const life = lifeOf(o,.34), at = o.y-tall-up-13
      bars.push({p:b.spot(o.x,at),w:clamp(o.r*2.1,22,60),h:5,life,hp:o.hp,max:o.max,guard:Math.max(0,o.shield || 0),c:o.elite ? '#ffb45c' : '#ff5f74',dots:o.level-1})
      if (o.carry) stamp(o.carry,o.x,at-20,13) // it carries something for you
    }

    // A combo is a thread of light around you
    if (g.pairs?.length) {
      const n = Math.min(3,g.pairs.length), r = hero.r*2.5, turn = calm ? 0 : g.time*.5
      lie()
      disc(hero.x,hero.y,r,shade('#ffdc94',.06+.03*n)); arc(hero.x,hero.y,r,shade('#ffdc94',.34),1.5)
      for (let i = 0; i<n*2; i++) disc(hero.x+Math.cos(turn+i/n*Math.PI)*r,hero.y+Math.sin(turn+i/n*Math.PI)*r,2.6,'#ffe9b8')
    }
    lie()
    disc(hero.x,hero.y,hero.r*1.2,'#07081580')
    const gone = hero.gone>0, rug = g.pets.some(p => p.kind==='rug'), chestY = hero.y-19
    fly()
    for (const [w] of g.on) if (w.id==='kreisklingen' && w.r) for (let i = 0; i<3; i++) { const a = w.a+i*TAU/3, q = ahead(hero,a,w.r); hoop(q.x,q.y,11,'#eef2ff',4,.45,a+.4) }
    stand(hero.y+1)
    if (rug) extra.rug()
    if (gone) hoop(hero.x,chestY,hero.r*2.5,'#ffdc94',2.5,clamp(hero.gone/2,0,1))
    if (hero.guard>0) { disc(hero.x,chestY,hero.r*2.55,'#d9ecff22'); hoop(hero.x,chestY,hero.r*2.55,'#d9ecff',2.5) }
    else if (hero.safe>.04 && !calm) arc(hero.x,chestY,hero.r*2.4,shade('#ff8f9c',.8),2)
    if (g.on.some(([b,on]) => on.ready?.(b))) arc(hero.x,chestY,hero.r*2.95,'#bfe9ff66',1.5)
    const me = {id:self,x:wx(hero.x),z:wz(hero.y),y:rug ? 6*U : 0,yaw:hero.look ?? Math.PI/2,run:Math.hypot(hero.vx,hero.vy)/155,tone:gone ? golden : hero.stun>0 ? icy : none,hit:hero.safe>.04 ? 1 : 0}
    if (!bare) bars.push({me:1,p:b.spot(hero.x+8,hero.y-58),w:62+hero.r,h:8,life:lifeOf(hero,.15),hp:hero.hp,max:hero.max,guard:hero.guard,c:hero.hp<hero.max*.3 ? '#ff6f80' : mint,level:hero.level,slow:hero.slowLeft>0 ? clamp(hero.slowLeft/1.6,0,1) : 0})

    // Who stands further away comes first
    const crowd = []
    for (const p of g.pets) {
      if (p.kind==='thing' && !p.flat && !p.high) crowd.push([p.y,() => token(p)])
      if (p.kind==='puppet') crowd.push([p.y,() => puppet(p)])
      if (extra.stand[p.kind]) crowd.push([p.y,() => { stand(p.y+10); extra.stand[p.kind](p) }])
      if (p.kind==='double') crowd.push([p.y,() => { lie(); disc(p.x,p.y,13,'#07081599'); b.flat(air); b.image(self,p.x,p.y-10,45,false,'',.6); stand(p.y); arc(p.x,p.y-18,26,'#eafffb88',1.5) }])
    }
    function puppet(p) { // hangs on threads
      const up = calm ? 0 : Math.abs(Math.sin(g.time*7))*3, tall = p.r*2.45, top = p.y-tall-up-30, lean = clamp(1-(g.time-(p.hit ?? -9))/.2,0,1)*8, x = p.x+Math.cos(p.a ?? 0)*lean, a = Math.min(1,p.left/.3)
      lie(); disc(p.x,p.y,p.r*.95,'#07081599'); stand(p.y)
      for (const s of [-1,0,1]) line(x+s*p.r*.8,p.y-up-tall*(s ? .5 : .9),x+s*11,top,'#ffdc94b0',1.5)
      stick(x-14,top,x+14,top,'#e8b659',4); stick(x,top-7,x,top+7,'#e8b659',4)
      bodies.push({id:p.id,x:wx(x),z:wz(p.y),y:up*U,k:p.r/20,yaw:p.a ?? 0,roll:0,a,tone:golden})
    }
    for (const [,run] of crowd.sort((a, b) => a[0]-b[0])) run()
    for (const p of g.pets) {
      stand(p.y ?? hero.y)
      if (['oath','curtain'].includes(p.kind)) stand(hero.y)
      if (p.kind==='choir' || p.kind==='flood') fly(p.kind==='flood' ? 5 : 12)
      if (p.kind==='cross' && p.o) stand(p.o.y)
      if (p.kind==='lens' && p.o) stand(Math.max(p.y,p.o.y))
      extra.above[p.kind]?.(p)
      if (p.kind==='stop') { lie(1); shape([[0,0],[g.width,0],[g.width,g.height],[0,g.height]],shade('#8f7fe0',.16)) }
      stand(hero.y)
      if (p.kind==='fort') { hoop(hero.x,chestY,hero.r*3.1,'#ffd68a',3); arc(hero.x,chestY,hero.r*3.5+2,shade('#ffd68a',.35),6) }
      if (p.kind==='fury') hoop(hero.x,chestY,hero.r*3,mint,2.5,p.left/4)
      stand(p.y ?? hero.y)
      if (p.kind==='gun') { lie(); disc(p.x,p.y,13,'#07081599'); stand(p.y); for (const s of [-1,0,1]) stick(p.x,p.y-10,p.x+s*9,p.y,'#a08cd8',3); fly(13); const q = ahead(p,p.a ?? 0,18); stick(p.x,p.y,q.x,q.y,'#ffdc94',6); ball(p.x,p.y,7,'#efe4ff') }
      if (p.kind==='storm') { fly(); for (let i = 0; i<5; i++) { const c = -p.left*7+i*TAU/5; for (const r of [.55,1]) { const q = ahead(p,c+r,p.r*r-8); hoop(q.x,q.y,13,'#eef2ff',3.5,.4,c+r+.6) } } }
      if (p.kind==='thing' && p.high) token(p)
      if (p.kind==='firefly') { glow(p.x,p.y-14,16,'#ffe89a80'); ball(p.x,p.y-14,4.5,'#ffe89a'); const f = calm ? 1 : Math.sin(g.time*34); for (const s of [-1,1]) line(p.x,p.y-16,p.x+s*(5+f),p.y-22,'#f4f1ff',2.2) }
      if (p.kind==='spikes') { fly(); p.k.forEach((t, i) => {
        if (t>0) return
        const c = p.a+i*TAU/3, m = ahead(p,c,p.r), k = calm ? 1 : clamp(-t/.25,.2,1)
        solid([0,2.45,-2.45].map((s, i) => { const q = ahead(m,c+s,(i ? 8 : 15)*k); return [q.x,q.y] }),'#ffdc94')
      }) }
      if (p.kind==='counter' || p.kind==='mirror') { lie(); disc(p.x,p.y,13,'#07081599'); b.flat(air); b.image(self,p.x,p.y-10,45,p.kind==='counter' ? Math.cos(hero.look ?? 0)>0 : Math.cos(p.a ?? 0)<0,'',p.kind==='counter' ? .5 : .55) }
      if (p.kind==='queen') {
        lie(); disc(p.x,p.y,26,'#07081599'); fly(10)
        for (const s of [-1,1]) for (let i = 0; i<3; i++) { const c = p.a+s*(1+i*.55), q = ahead(p,c,16), k = ahead(p,c+s*.25,31); stick(q.x,q.y,k.x,k.y,'#8a63dc',4) }
        const back = ahead(p,p.a,-9), head = ahead(p,p.a,17)
        ball(back.x,back.y,19,'#7d55d0'); ball(head.x,head.y,10,'#d9c6ff')
        for (const s of [-1,1]) { const f = ahead(head,p.a+s*.35,12), k = ahead(head,p.a+s*.35,21); stick(f.x,f.y,k.x,k.y,'#ffdc94',2.5) }
      }
    }
    for (const p of g.pets) if (p.kind==='bug') {
      const k = p.big ?? 1, nose = ahead(p,p.a,5*k)
      lie(); disc(p.x,p.y,6*k,'#07081570'); fly(6)
      if (p.shell) hoop(p.x,p.y,10*k,'#d9ecff',1.5)
      ball(p.x,p.y,5.5*k,p.c ?? '#b78bff'); ball(nose.x,nose.y,2.6*k,'#efe4ff')
      if (p.queen) for (const s of [-1,1]) { const q = ahead(p,p.a+s*.5,9*k); line(nose.x,nose.y,q.x,q.y,'#ffdc94',2) }
    }

    // --- In the air -----------------------------------------------------------------------------------

    for (const s of g.bolts) {
      const a = s.q ? Math.atan2(s.vy,s.vx) : angle(s,s.o), k = s.q ? s.speed*.05 : 17
      fly()
      if (extra.flying[s.look]) { if (['pin','dove','letter','corn'].includes(s.look)) stand(s.y+chest); extra.flying[s.look](s,a); continue }
      const q = ahead(s,a,-k)
      if (s.look==='marble') { ball(s.x,s.y,s.r,s.c); continue }
      if (s.look==='plane') { const n = ahead(s,a,13), l = ahead(s,a+2.5,11), r = ahead(s,a-2.5,11), m = ahead(s,a,-5); solid([[n.x,n.y],[l.x,l.y],[m.x,m.y],[r.x,r.y]],s.c); line(n.x,n.y,m.x,m.y,'#a9a4d6',1.6); continue }
      if (s.look==='spike') { solid([0,2.5,-2.5].map((c, i) => { const q = ahead(s,a+c,i ? 9 : 15); return [q.x,q.y] }),s.c); continue }
      if (s.look==='wave') { // a wide front that rolls ahead
        for (const [d,w,f] of [[-24,6,.14],[-12,8,.3],[0,5.5,1]]) { const m = ahead(s,a,d-s.r*1.1), from = a-.12*TAU; d ? arc(m.x,m.y,s.r*1.45,shade(s.c,f),w,.24,from) : hoop(m.x,m.y,s.r*1.45,white,w,.24,from) }
        continue
      }
      glow(s.x,s.y,s.r*3.4,shade(s.c,.4))
      line(s.x,s.y,q.x,q.y,ink,s.r*(s.q ? 1.2 : 1)+4.4)
      line(s.x,s.y,q.x,q.y,mix(s.c,.4),s.r*(s.q ? 1.2 : 1))
      ball(s.x,s.y,s.r,s.c)
      if (s.q) disc(s.x,s.y,s.r*.5,white)
    }
    for (const s of g.shots) {
      fly()
      const a = Math.atan2(s.vy,s.vx)
      if (s.look==='boomerang') { hoop(s.x,s.y,s.r*.8,s.c,5,.5,s.time*11); continue }
      lie(); disc(s.x,s.y,s.r*.9,'#07081560'); fly()
      if (s.look==='spike') { solid([a,a+2.4,a-2.4].map((c, i) => { const q = ahead(s,c,s.r*(i ? 1.2 : 2)); return [q.x,q.y] }),s.c); ball(s.x,s.y,s.r*.3,'#fff3d6'); continue }
      if (s.look!=='boulder') { const q = ahead(s,a,-s.r*2.1); line(s.x,s.y,q.x,q.y,shade(s.c,.5),s.r*1.1) }
      ball(s.x,s.y,s.r,s.look==='boulder' ? '#a38a70' : s.c)
    }
    for (const f of g.fx) {
      const t = clamp(f.left/f.end,0,1)
      if (f.kind==='strike') continue
      if (extra.effects[f.kind]) { if (f.kind==='flash') lie(1); else if (['spring'].includes(f.kind)) fly(); else if (f.kind==='sky') fly(20); else stand(f.y); extra.effects[f.kind](f,t); continue }
      if (f.kind==='flung') { // it flies off, bounces off the edge, comes to rest and is gone
        const s = 1-t, way = f.far*(1-(1-s)**2.4), x = fold(f.x+Math.cos(f.a)*way,f.r,g.width-f.r), y = fold(f.y+Math.sin(f.a)*way,f.r,g.height-f.r), up = Math.abs(Math.sin(Math.min(1,s*1.18)*Math.PI*1.5))*46*(1-s)**1.3, a = Math.min(1,t/.22)
        stand(y)
        if (s<.17) { const k = .55+.45*Math.min(1,s/.05); solid(Array.from({length:16},(_, i) => { const c = i/16*TAU+f.seed, q = ahead({x:f.x,y:f.y-f.r},c,(i%2 ? .9 : 1.65)*f.r*k); return [q.x,q.y] }),'#fff3d0',Math.min(1,(.17-s)/.06)) }
        fly(up+f.r)
        if (s<.45) for (const i of [-1,0,1]) { const c = ahead({x,y},f.a+TAU/4,i*f.r*.55), e = ahead(c,f.a,-(46+(i ? 0 : 26))*(1-s/.45)), n = ahead(c,f.a,-f.r*.7); line(n.x,n.y,e.x,e.y,shade(white,.6*(1-s/.45)),2.6) }
        lie(); disc(x,y,f.r*.9,shade('#070815',.6*a))
        bodies.push({id:f.id,x:wx(x),z:wz(y),y:up*U,k:f.r/20*(.35+.65*a),yaw:.4,roll:f.turn*(1-(1-s)**2),a:1,tone:s<.09 ? struck : none})
        continue
      }
      if (f.kind==='pic') { const k = calm ? 1 : clamp((1-t)/.16,0,1), s = k*k*(3-2*k); stand(hero.y); stamp(f.id,hero.x,hero.y-96+(1-s)*10,24*(.7+.3*s),Math.min(1,s+.1,t/.25)); continue }
      if (f.kind==='word') {
        const pop = calm ? 1 : f.crit ? 1+.35*Math.max(0,t-.72)/.28 : 1
        words.push({p:[wx(f.x),(14+(calm ? 0 : (f.end-f.left)*rise))*Math.cos(tilt)*U,wz(f.y)-(calm ? 0 : (f.end-f.left)*rise)*Math.sin(tilt)*U],text:f.text,c:f.c,size:f.size*pop,a:Math.min(1,t*2.4)})
        continue
      }
      if (f.kind==='bits') { // splinters
        stand(f.y)
        if (calm) { arc(f.x,f.y-10,f.r*(2-t),shade(f.c,t),2); continue }
        for (let i = 0; i<f.n; i++) {
          const a = (i+f.seed)*2.399, d = f.r*(.4+(i%5)*.42)*(1-t*t)+f.r*.4, s = (2+i%3)*t+.8, x = f.x+Math.cos(a)*d, y = f.y-14+Math.sin(a)*d*.8+18*(1-t)**2
          solid([[x-s,y],[x,y-s*1.2],[x+s,y],[x,y+s*1.2]],i%4 ? f.c : white)
        }
        continue
      }
      if (f.kind==='bolt') { fly(); lightning(f.x,f.y,f.tx,f.ty,shade(f.c,t*.6),7*t,f.seed); lightning(f.x,f.y,f.tx,f.ty,shade(white,t),2.5,f.seed); continue }
      if (f.kind==='star') { lie(1); disc(f.x,f.y,f.r*(1-t),shade(f.c,.35*t)); arc(f.x,f.y,f.r*(1-t),shade(f.c,t),2.5); stand(f.y); line(f.x-34,f.y-170,f.x-34*t,f.y-170*t,shade(white,t),3); continue }
      if (f.kind==='link' || f.kind==='streak' || f.kind==='aim') {
        fly()
        if (f.kind==='link') line(f.x+(f.tx-f.x)*(1-t)*.9,f.y+(f.ty-f.y)*(1-t)*.9,f.tx,f.ty,shade(f.c,t),4)
        else if (f.kind==='streak') line(f.x,f.y,f.tx,f.ty,shade(f.c,t*.6),12*t*(f.wide ?? 1))
        else line(f.x,f.y,f.tx,f.ty,shade(f.c,.6),2)
        continue
      }
      lie(1)
      if (f.kind==='burst') { disc(f.x,f.y,f.r*(1.02-.3*t),shade(f.c,.2*t)); arc(f.x,f.y,f.r*(1.02-.3*t),shade(f.c,.8*t),2.5) }
      else arc(f.x,f.y,f.r*(f.kind==='mark' ? t : 1-t),shade(f.c,t),3)
    }
    if (aim) { lie(1); line(hero.x,hero.y,aim.x,aim.y,'#ffffff66',2); arc(aim.x,aim.y,8,mint) }
    return {place:place.id,me,foes,bodies,bars,words:[...words,...b.words],stamps:b.stamps,tags,
      rocks:g.rocks.map(k => [wx(k.x),wz(k.y),k.r*U,k.turn]),dark:g.twist?.dark || g.way?.dark ? Math.min(g.width,g.height)*.5*U : 0}
  }
  return {show,ground,air,wx,wz,size}
}


Object.assign($out,{chest,stage,ARC,U})
})
define('rules/picture.js',($need, $out) => {
// Takes the place of draw.js in the 3D version: instead of drawing, it writes down what is to be seen.
let stage; $need('rules/scene.js',m => { stage = m.stage })

const tilt = 52*Math.PI/180
const main = stage(tilt)
const shown = {g:null,now:null,small:new Map()} // small: the little stages on the pages where you choose something
const prepare = async () => {}

function draw(ctx, g, more = {}) {
  const {canvas} = ctx
  if (!more.bare) { shown.g = g; shown.now = main.show(g,more); shown.now.view = more.view ?? null; return }
  let s = shown.small.get(canvas)
  if (!s) shown.small.set(canvas,s = stage(tilt,1024))
  s.now = s.show(g,more)
}

Object.assign($out,{tilt,main,shown,prepare,draw})
})
define('phase-shift/demo.js',($need, $out) => {
// A small stage that shows what a Q does: the real game on a little field with practice dummies.
// The page where you choose an upgrade puts one on every card.
let formOf; $need('phase-shift/awake.js',m => { formOf = m.formOf })
let draw; $need('rules/picture.js',m => { draw = m.draw })
let newGame; $need('phase-shift/game.js',m => { newGame = m.newGame })
let talentOf; $need('phase-shift/talents.js',m => { talentOf = m.talentOf })
let ahead,angle,dist; $need('phase-shift/math.js',m => { ahead = m.ahead; angle = m.angle; dist = m.dist })

const wide = 400, high = 225
// Where your figure stands, where it aims in turn, and where the dummies are
const middle = [[190,74],[212,150],[272,108],[322,166],[338,62]]
const stages = {
  bulwark:{at:[200,116],aims:[[285,116],[115,116]],dummies:[[118,74],[106,150],[200,40],[284,74],[300,152],[200,192]]},
  dancer:{at:[62,116],aims:[[300,112],[40,116]],dummies:[[128,100],[176,134],[222,98],[262,150],[330,80]]},
  time:{at:[52,116],aims:[[330,116]],dummies:[[150,84],[180,140],[292,88],[330,130],[352,168]]}
}

// awake: [an item, what it can do when it has woken up]. Then it is all about that, and your figure only does what it needs.
// ult: 0 or 1, shows this ultimate ability again and again
function stage(canvas, {hero, wave, talents = [], awake, ult, calm = false}) {
  const {at,aims,dummies} = (awake && !formOf[awake[1]].show ? stages.bulwark : stages[hero]) ?? {at:[58,116],aims:[[300,112]],dummies:middle}
  const g = newGame(wide,high,Math.random,{hero,practice:ult===undefined ? wave : Math.max(12,wave)}), c = canvas.getContext('2d'), own = {pain:0}, h = g.hero, slots = dummies.map(() => ({wait:0}))
  const show = ult!==undefined ? 'r' : awake ? formOf[awake[1]].show ?? 'rest' : talentOf[talents.at(-1)]?.show, home = {x:at[0],y:at[1]}
  g.talents = talents.map(id => ({id}))
  if (show==='r') g.equip(ult)
  if (awake) { g.bag = [{id:awake[0],up:5,live:{form:awake[1]}}]; g.woken = awake[0] }
  g.refresh()
  Object.assign(h,home)
  let blow = .8, turn = 0, pause = .35, second = 0, blink = 1.2, side = 1
  function act(dt) {
    dummies.forEach(([x,y], i) => { // whoever is defeated comes back a moment later
      const s = slots[i]
      if (s.o?.hp>0 || (s.wait -= dt)>0) return
      if (s.o) { s.o = null; s.wait = .8; return }
      s.o = g.call('dummy',{x,y,born:.25,elite:''})
      s.o.hp = s.o.max = Math.max(2.4*g.qDamage(),110)*(show==='r' ? 9 : awake ? 3 : 1)
    })
    if ((show==='hurt' || show==='r' && hero==='bulwark') && (blow -= dt)<=0) { // someone has to hit you
      const o = g.near(h,400).at(-1)
      if (o) g.fire({o,x:o.x,y:o.y,a:angle(o,h),speed:230,hit:.4})
      blow = show==='r' ? .5 : 1.7
      h.hp = h.max
    }
    if (show==='r') { // the ability, a short break, and once more
      if ((pause -= dt)<=0) { Object.assign(h,home); h.cd.r = 0; if (g.cast('r',{x:aims[0][0],y:aims[0][1]})) pause = 1.6+Math.max(1.2,...g.pets.map(p => p.left)); for (const p of g.pets) if (p.kind==='bigclock') Object.assign(p,{x:252,y:115,r:100}) }
      if (g.pets.some(p => p.kind==='choir' || p.kind==='curtain') && h.cd.q<=0) { const [x,y] = aims[turn++%aims.length]; g.cast('q',{x,y}); h.cd.q = Math.min(h.cd.q,1.5) }
      if (g.pets.some(p => p.loop)) g.focus = g.near(h,400)[0]
      return
    }
    if (show==='rest' || show==='hurt') return
    if ((blink -= dt)<=0 && show==='flash') { blink = 2.6; side *= -1; g.cast('d',{x:home.x,y:home.y+side*52}); pause = .22 }
    if (show==='walk' && h.cd.q>0 && !g.goal) { side *= -1; g.goal = g.point(home.x+side*62,home.y+10*side) }
    if ((pause -= dt)<=0 && h.cd.q<=0) {
      if (hero!=='dancer' && hero!=='bulwark' && !['flash','walk'].includes(show)) Object.assign(h,home)
      const [x,y] = aims[turn++%aims.length]
      g.cast('q',{x,y})
      h.cd.q = Math.min(h.cd.q,2.1)
      second = .5
      pause = show==='again' && turn%2 ? .34 : show ? .3 : .12
    }
    if (second>0 && (second -= dt)<=0 && show==='aa') { g.focus = g.near(h,g.v.range)[0]; g.chase = false }
    if (show!=='aa') g.focus = null
    else if (h.cd.q>0 && h.cd.q<.5) g.focus = null
    if (dist(h,home)>260) Object.assign(h,home)
  }
  let left = 0
  return {
    // Answers false when nobody can see it any more
    step(dt) {
      if (!canvas.isConnected) return false
      left = Math.min(.05,left+dt)
      while (left>=1/90) { left -= 1/90; act(1/90); g.tick(1/90) }
      g.sounds.length = 0
      const w = canvas.clientWidth, scale = w*Math.min(2,devicePixelRatio || 1)/wide
      if (!w) return true
      if (canvas.width!==Math.round(wide*scale)) { canvas.width = Math.round(wide*scale); canvas.height = Math.round(high*scale) }
      c.setTransform(scale,0,0,scale,0,0)
      draw(c,g,{scale,zoom:w/wide,calm,own,bare:true})
      return true
    }
  }
}
// Runs all stages of a page together. Without motion it only shows one moment.
function play(root, stages, still) {
  if (still) return void stages.forEach(s => { for (let i = 0; i<50; i++) s.step(1/90) })
  let last = performance.now()
  requestAnimationFrame(function run(now) {
    const dt = Math.min(.05,(now-last)/1000)
    last = now
    if (!stages.map(s => root.inert || s.step(dt)).some(Boolean)) return
    requestAnimationFrame(run)
  })
}

Object.assign($out,{stage,play})
})
define('phase-shift/talent-view.js',($need, $out) => {
// The pages on which your abilities grow: three upgrades for Q, or with level 6 two ultimate abilities.
// Every card shows what it does in a small fight.
let play,stage; $need('phase-shift/demo.js',m => { play = m.play; stage = m.stage })
let ultAt; $need('phase-shift/levels.js',m => { ultAt = m.ultAt })
let placeOf; $need('phase-shift/places.js',m => { placeOf = m.placeOf })
let growsWith; $need('phase-shift/scales.js',m => { growsWith = m.growsWith })
let stepName,talentAt,talentOf; $need('phase-shift/talents.js',m => { stepName = m.stepName; talentAt = m.talentAt; talentOf = m.talentOf })
let speaker; $need('phase-shift/view.js',m => { speaker = m.speaker })

// Both ultimate abilities of your figure. g.choose takes one of them for the rest of the run.
function ultimate(root, g, {t, number, sound, done}) {
  const {say} = speaker(t,number), place = placeOf(g.wave), still = matchMedia('(prefers-reduced-motion:reduce)').matches, both = [g.kit.ult,g.kit.other]
  root.innerHTML = `<div class="phase-prize phase-learn" data-two style="--glow:${place.glow};--edge:${place.edge}">
    <header><small>Level ${ultAt[0]}</small><h2 id="phase-title" tabindex="-1">${t('Wähle deine Ult','Choose your ultimate')}</h2></header>
    <div class="phase-goods">${both.map((u, at) => `<article><canvas aria-hidden="true"></canvas><h3>${t(u.de,u.en)}</h3><p>${say(t(u.tde,u.ten))}</p>
      <p class="phase-soft">${t('Stärker mit','Stronger with')} ${growsWith(at ? u.scales : g.kit.scales.r)}</p>
      <button data-at="${at}" aria-label="${t(u.de,u.en)}: ${t('Nehmen','Take')}">${t('Nehmen','Take')}</button></article>`).join('')}</div></div>`
  play(root,[...root.querySelectorAll('canvas')].map((o, i) => stage(o,{hero:g.kit.id,wave:g.wave,talents:g.talents.map(b => b.id),ult:i,calm:still})),still)
  root.querySelector('h2').focus({preventScroll:true})
  root.onclick = e => {
    const b = e.target.closest('button[data-at]')
    if (!b || !g.choose(Number(b.dataset.at))) return
    root.onclick = null
    sound('prize')
    done()
  }
}

function choice(root, g, {t, number, sound, done}) {
  const {say} = speaker(t,number), step = g.talents.length, place = placeOf(g.wave), still = matchMedia('(prefers-reduced-motion:reduce)').matches
  const name = id => t(talentOf[id].de,talentOf[id].en)
  root.innerHTML = `<div class="phase-prize phase-learn" style="--glow:${place.glow};--edge:${place.edge}">
    <header><small>Level ${talentAt[step]} · ${t(...stepName[step])}</small><h2 id="phase-title" tabindex="-1">${t('Baue dein Q aus','Build up your Q')}</h2>
      ${step ? `<p>${t('Schon gewählt:','Chosen so far:')} ${g.talents.map(b => `<b>${name(b.id)}</b>`).join(', ')}</p>` : ''}</header>
    <div class="phase-goods">${g.offer.map((id, at) => `<article><canvas aria-hidden="true"></canvas><h3>${name(id)}</h3><p>${say(t(talentOf[id].text.de,talentOf[id].text.en))}</p>
      <button data-at="${at}" aria-label="${name(id)}: ${t('Nehmen','Take')}">${t('Nehmen','Take')}</button></article>`).join('')}</div></div>`
  play(root,[...root.querySelectorAll('canvas')].map((o, i) => stage(o,{hero:g.kit.id,wave:g.wave,talents:[...g.talents.map(b => b.id),g.offer[i]],calm:still})),still)
  root.querySelector('h2').focus({preventScroll:true})
  root.onclick = e => {
    const b = e.target.closest('button[data-at]')
    if (!b || !g.learn(g.offer[Number(b.dataset.at)])) return
    root.onclick = null
    sound('prize')
    done()
  }
}

Object.assign($out,{ultimate,choice})
})
define('phase-shift/melt-view.js',($need, $out) => {
// The furnace on the way to the shop: two items go in, one comes out. The rules are in shop.js.
let ink,outline; $need('phase-shift/ink.js',m => { ink = m.ink; outline = m.outline })
let byId; $need('phase-shift/items.js',m => { byId = m.byId })
let alloy,canMelt,melt,pass,places; $need('phase-shift/shop.js',m => { alloy = m.alloy; canMelt = m.canMelt; melt = m.melt; pass = m.pass; places = m.places })
let shot,speaker,yields; $need('phase-shift/view.js',m => { shot = m.shot; speaker = m.speaker; yields = m.yields })

// A pot in the middle, and a channel to it from each side. Both glow as soon as something lies there.
const run = side => `<g class="phase-run" ${side ? 'transform="matrix(-1 0 0 1 520 0)"' : ''}><path d="M100 74h48q22 0 22 20v8" fill="none" stroke="#ff9a4d" stroke-width="7" stroke-linecap="round"/><path d="M100 74h48q22 0 22 20v8" fill="none" stroke="#ffe3a3" stroke-width="2.4" stroke-linecap="round"/></g>`
const groove = '<path d="M100 74h48q22 0 22 20v8M420 74h-48q-22 0-22 20v8" fill="none" stroke="#17152f" stroke-width="13" stroke-linecap="round"/>'
const kettle = `<path d="M158 112h204l-26 66q-5 14-20 14H204q-15 0-20-14z" fill="#6157ad"/><path d="M260 112h102l-26 66q-5 14-20 14h-56z" fill="#463e85"/><ellipse cx="260" cy="112" rx="104" ry="24" fill="#8b80dc"/>`
const pot = `<svg viewBox="0 0 520 200" aria-hidden="true"><defs><radialGradient id="phase-metal"><stop offset="0" stop-color="#fff2c4"/><stop offset=".45" stop-color="#ffb255"/><stop offset="1" stop-color="#d9482e"/></radialGradient><radialGradient id="phase-heat"><stop offset="0" stop-color="#ff9a4d" stop-opacity=".5"/><stop offset="1" stop-color="#ff9a4d" stop-opacity="0"/></radialGradient></defs>
  <ellipse class="phase-hot" cx="260" cy="116" rx="190" ry="84" fill="url(#phase-heat)"/>${outline(groove,4)}${groove}${run(0)}${run(1)}
  ${outline(kettle,5)}${kettle}<ellipse cx="260" cy="112" rx="90" ry="18" fill="#17142f" stroke="${ink}" stroke-width="4"/><ellipse class="phase-hot" cx="260" cy="113" rx="88" ry="17" fill="url(#phase-metal)"/></svg>`

function furnace(root, g, {t, number, sound, done}) {
  const {pieces,title,tale} = speaker(t,number), calm = g.calm || matchMedia('(prefers-reduced-motion:reduce)').matches
  let picked = [], made = null, wanted = ''
  const card = b => `<article class="${byId[b.id].k}"><span class="phase-shot">${shot(b)}</span><div><h3>${title(b)} +${b.up}</h3><p class="phase-values">${pieces(yields(b))}</p></div><p>${tale(b)}</p></article>`
  function show(focus) {
    const two = picked.length===2, side = at => { const b = g.bag[picked[at]]; return `<button data-do="out" data-at="${at}" class="${b ? byId[b.id].k : ''}" ${b ? '' : 'disabled'} aria-label="${b ? `${title(b)}: ${t('Herausnehmen','Take out')}` : t('Leer','Empty')}">${b ? shot(b) : ''}</button>` }
    root.innerHTML = `<div class="phase-prize phase-forge"><h2 id="phase-title" tabindex="-1">${t('Schmelzofen','Furnace')}</h2>
      <p>${t('Einmal im Lauf werden zwei Items zu einem. Es kann, was beide konnten, braucht nur einen Platz und ist eine Stufe besser.','Once in a run two items become one. It can do what both could, needs only one place and is one step better.')}</p>
      <div class="phase-pot" ${made || picked.length>0 ? 'data-one' : ''} ${made || two ? 'data-two' : ''}>${pot}${made ? `<span class="phase-done ${byId[made.id].k}">${shot(made)}</span>` : side(0)+side(1)}</div>
      <div class="phase-goods">${made ? card(made) : two ? card(alloy(g.bag[picked[0]],g.bag[picked[1]])) : ''}</div>
      <div class="phase-slots" ${g.wide ? 'data-wide' : ''}>${Array.from({length:places(g)},(_, at) => { const b = g.bag[at]; return b ? `<button data-do="in" data-at="${at}" class="${byId[b.id].k}" ${picked.includes(at) ? 'data-on' : ''} ${made || !canMelt(b) ? 'disabled' : ''} aria-pressed="${picked.includes(at)}" aria-label="${title(b)}" title="${title(b)}">${shot(b)}${b.up ? `<small>+${b.up}</small>` : ''}</button>` : '<span></span>' }).join('')}</div>
      <footer>${made ? `<button class="phase-go" data-do="on">${t('Weiter','Continue')} →</button>` : `<button data-do="on">${t('Nichts verschmelzen','Melt nothing')}</button><button class="phase-go" data-do="melt" ${two ? '' : 'disabled'}>${t('Verschmelzen','Melt')}</button>`}</footer></div>`
    const same = wanted && root.querySelector(wanted)
    ;(focus!=='start' && same && !same.disabled ? same : root.querySelector(made ? '.phase-go' : 'h2')).focus({preventScroll:true})
  }
  // Both slide into the pot, and a moment later the new one rises out of it.
  async function pour() {
    const box = root.querySelector('.phase-pot'), all = [...box.querySelectorAll('button')], {width} = box.getBoundingClientRect()
    root.inert = true
    sound('phase')
    if (!calm) await Promise.all(all.map((o, i) => o.animate([{transform:'none',opacity:1},{transform:`translate(${(i ? -1 : 1)*width*.2}px,0) scale(.8)`,opacity:1,offset:.55},{transform:`translate(${(i ? -1 : 1)*width*.385}px,${width*.13}px) scale(.3)`,opacity:0}],{duration:1000,easing:'cubic-bezier(.45,0,.4,1)',fill:'forwards'}).finished)).catch(() => {})
    root.inert = false
    if (!root.contains(box)) return
    made = melt(g,...picked)
    picked = []
    sound('prize')
    show()
    if (!calm) root.querySelector('.phase-done').animate([{transform:'translateY(70%) scale(.5)',opacity:0},{transform:'none',opacity:1}],{duration:900,easing:'cubic-bezier(.16,1,.3,1)'})
  }
  root.onclick = e => {
    const b = e.target.closest('button')
    if (!b || b.disabled) return
    const what = b.dataset.do, at = Number(b.dataset.at)
    wanted = `[data-do="${what}"]`+(b.dataset.at===undefined ? '' : `[data-at="${at}"]`)
    if (what==='melt') return void pour()
    if (what==='on') {
      if (!made) pass(g)
      root.onclick = null
      return done()
    }
    if (what==='out') picked.splice(at,1)
    else if (picked.includes(at)) picked = picked.filter(n => n!==at)
    else picked = [...picked.slice(0,1),at] // a third one takes the place of the second
    sound('roll')
    show()
  }
  show('start')
}

Object.assign($out,{furnace})
})
define('phase-shift/cinema.js',($need, $out) => {
// The camera of the field: it travels to a boss when it enters, and leans in on the last hit of a wave.
// A view is {x, y, k}: what lies in the middle of the picture and how much larger everything is.
let figure; $need('phase-shift/figures.js',m => { figure = m.figure })
let clamp; $need('phase-shift/math.js',m => { clamp = m.clamp })

const soft = k => { k = clamp(k,0,1); return k*k*(3-2*k) }
// Zooms into a point in one straight way. p: 0 the whole field, 1 all the way there. The edge of the field never shows.
function closer(g, at, zoom, p) {
  const k = zoom**p, q = zoom===1 ? 0 : (1-1/k)/(1-1/zoom), w = g.width/2, h = g.height/2
  const x = clamp(at.x,w/zoom,g.width-w/zoom), y = clamp(at.y,h/zoom,g.height-h/zoom)
  return {x:w+(x-w)*q,y:h+(y-h)*q,k}
}

// --- A boss enters ------------------------------------------------------------------------------------

const film = {go:.15,there:1.15,back:2.45,end:3.35}
// Time stands still in the fight while this runs.
// box: the element with the bars and the title · name, title, over: the three lines · foe: it has defeated you before
function entrance(g, box, {calm = false, name, title, over, foe = false}) {
  const list = g.foes.filter(o => o.boss), spots = list.flatMap(o => [o,...o.parts ?? []]), two = spots.length>1, at = {x:0,y:0}
  for (const p of spots) { at.x += p.x/spots.length; at.y += p.y/spots.length }
  // Two of them have to fit in between the black bars
  const span = k => Math.max(...spots.map(p => p[k]))-Math.min(...spots.map(p => p[k]))+130
  const zoom = two ? Math.max(1,Math.min(1.3,g.width/span('x'),.78*g.height/span('y'))) : 1.75
  if (g.width>g.height && !two) at.x -= .17*g.width/zoom // the name has the left side for itself
  box.toggleAttribute('data-two',two)
  box.toggleAttribute('data-foe',foe)
  let time = 0
  const [small,big,line] = box.querySelectorAll('small,b,em')
  small.textContent = over
  big.textContent = name
  line.textContent = title
  box.toggleAttribute('data-on',true)
  const stop = () => { box.toggleAttribute('data-on',false); for (const o of list) o.born = Math.min(o.born,.02) }
  return {
    // Only after a moment, so that a click from the last wave does not end it at once
    skip() { if (time>.7 && time<film.back) time = film.back },
    stop,
    // Answers with the view, or nothing when it is over
    step(dt) {
      time += dt
      if (time>=film.back) box.toggleAttribute('data-on',false)
      if (time>=film.end || calm && time>=film.back+.3) { stop(); return null }
      for (const o of list) o.born = Math.max(.02,o.born-dt*1.1)
      g.fx = g.fx.filter(f => (f.left -= dt)>0)
      if (calm) return closer(g,at,1,0)
      return closer(g,at,zoom,soft((time-film.go)/(film.there-film.go))*(1-soft((time-film.back)/(film.end-film.back))))
    }
  }
}

// --- Your ultimate ability -----------------------------------------------------------------------------

// How high the eyes are in the drawing of each figure
const gaze = {hunter:20,bulwark:15,weaver:21.8,dancer:18.6,swarm:21,time:19.6}
// Lines of speed: long wedges from both ends, always the same ones
const rush = Array.from({length:22},(_, i) => {
  const y = (i%11+.5)*10/11+Math.sin(i*5.3)*.35, w = .1+.32*Math.abs(Math.sin(i*2.9)), far = 26+17*Math.abs(Math.sin(i*1.7)), x = i<11 ? 0 : 100
  return `<path d="M${x} ${(y-w).toFixed(2)}L${(i<11 ? far : 100-far).toFixed(1)} ${y.toFixed(2)}L${x} ${(y+w).toFixed(2)}z" fill="${i%3 ? '#fff' : '#05050c'}"/>`
}).join('')
// A strip as in a comic with the eyes of your figure. It lies ready in the box until R is pressed.
function strip(box, {id, c}) {
  box.style.setProperty('--own',c)
  box.innerHTML = `<div><div><svg viewBox="0 0 100 10" preserveAspectRatio="none">${rush}</svg><p>${figure('hero:'+id,`-6 ${gaze[id]-4.9} 60 9.8`,.9)}<svg viewBox="-10 -10 20 20"><path d="M0-10Q1-1 10 0Q1 1 0 10Q-1 1-10 0Q-1-1 0-10z" fill="#fff"/></svg></p></div></div>`
  const [band] = box.firstChild.children, [,face] = band.children, star = face.lastChild
  let moves = []
  // low: it comes in at the bottom, because the figure stands at the top. Answers how fast the fight runs meanwhile.
  return low => {
    for (const m of moves) m.cancel()
    box.toggleAttribute('data-low',low)
    box.toggleAttribute('data-on',true)
    const time = {duration:1000,fill:'both'}, x = n => `translateX(${n}%)`
    moves = [
      band.animate([{transform:x(-103),easing:'cubic-bezier(.1,.7,.2,1)'},{transform:x(-.6),offset:.24},{transform:x(.6),offset:.72,easing:'cubic-bezier(.6,0,.9,.4)'},{transform:x(103)}],time),
      face.animate([{transform:x(-54)},{transform:x(-47)}],time),
      star.animate([{transform:'scale(0) rotate(-50deg)',offset:0},{transform:'scale(0) rotate(-50deg)',offset:.24,easing:'ease-out'},{transform:'scale(1)',offset:.42,easing:'ease-in'},{transform:'scale(0) rotate(50deg)',offset:.64},{transform:'scale(0) rotate(50deg)',offset:1}],time)
    ]
    moves[0].onfinish = () => box.toggleAttribute('data-on',false)
    let t = 0
    return dt => (t += dt)<.7 ? [.3+.7*soft((t-.3)/.4),null] : null
  }
}

// --- The last hit of a wave ------------------------------------------------------------------------------

// Time gets slow and comes back softly. Answers [how fast the fight runs, the view], or nothing at the end.
function lastHit(g, {x, y, boss}) {
  const end = boss ? 1.5 : .85
  let time = 0
  return dt => {
    time += dt
    const k = time/end
    if (k>=1) return null
    return [.2+.8*soft((k-.4)/.6),closer(g,{x,y},boss ? 1.22 : 1.09,Math.sin(Math.PI*soft(k))**2)]
  }
}

Object.assign($out,{closer,film,entrance,strip,lastHit})
})
define('rules/still.js',($need, $out) => {
// Takes the place of fresh.js: an installed game has no newer files to look for.
const outdated = async () => false
const fresh = async () => {}

Object.assign($out,{outdated,fresh})
})
define('phase-shift/profile.js',($need, $out) => {
// What stays after a run: everything you have found and done, what is open, and a run that waits for
// you. It lives in this browser only. If the browser does not want to store it, the game goes on without.
let combos,inside; $need('phase-shift/combos.js',m => { combos = m.combos; inside = m.inside })
let kinds; $need('phase-shift/foes.js',m => { kinds = m.kinds })
let byId; $need('phase-shift/items.js',m => { byId = m.byId })
let lockOf,unlocks; $need('phase-shift/unlocks.js',m => { lockOf = m.lockOf; unlocks = m.unlocks })

const sets = ['items','combos','foes','twists','ways','events']
const good = n => Number.isFinite(n) && n>=0
const numbers = row => Object.fromEntries(Object.entries(row && typeof row==='object' ? row : {}).filter(([,n]) => good(n)))
const words = list => new Set(Array.isArray(list) ? list.filter(x => typeof x==='string') : [])
// The boss that has defeated you: who, in which wave and how often. It stays until you get back at it.
const grudge = x => x && kinds[x.id]?.grudge && x.wave%5===0 && x.wave>0 && x.wave<100 && x.times>=1 ? {id:x.id,wave:x.wave,times:x.times} : null

// What a last will hands on: your most expensive item, but nothing prismatic
const heir = x => x && byId[x.id] && !byId[x.id].secret ? {id:x.id,up:Math.min(5,x.up || 0)} : null
function legacy(g) {
  const will = inside(g.bag).find(b => b.id==='testament')
  if (!will) return null
  return heir({id:inside(g.bag).filter(b => b!==will && !b.lent && !['prisma','teil','klein'].includes(byId[b.id].k)).sort((a, b) => byId[b.id].p-byId[a.id].p)[0]?.id,up:will.up})
}

function openFile(storage = () => window.localStorage, before = null) {
  const name = 'phase-shift.file.v1'
  const read = () => { try { return JSON.parse(storage().getItem(name)) } catch { return null } } // nothing stored, or damaged
  const old = read()
  // Points from before there was a file are not lost.
  const file = {sum:good(old?.sum) ? old.sum : before?.best || 0,hero:typeof old?.hero==='string' ? old.hero : 'hunter',moon:[0,1,2].includes(old?.moon) ? old.moon : 0,tally:numbers(old?.tally),
    peak:old ? numbers(old.peak) : {best:before?.best || 0,wave:before?.wave || 0},run:old?.run && typeof old.run==='object' ? old.run : null,nemesis:grudge(old?.nemesis),will:heir(old?.will)}
  for (const k of sets) file[k] = words(old?.[k])
  // Who had won before there were moons did it when everything was as hard as on the full one.
  if (old && old.moon===undefined && file.tally.wins) for (const k of ['moon:new','moon:half']) file.tally[k] ??= 1
  const opened = words(old?.opened)

  const value = key => key==='sum' ? file.sum : key==='comboCount' ? combos.filter(c => file.combos.has(c.id)).length : key==='itemCount' ? file.items.size : key==='foeCount' ? file.foes.size : Math.max(file.peak[key] || 0,file.tally[key] || 0)
  // What was open once stays open, even if a rule changes.
  function look() {
    const news = unlocks.filter(u => !opened.has(u.id) && (value(u.key)>=u.n || file.sum>=u.sum))
    for (const u of news) opened.add(u.id)
    return news
  }
  // The game can be open twice, for example in two tabs. What the other one has stored since the last time is
  // added to what is here, so that nobody undoes the progress of the other. last: what was stored then
  const foe = x => JSON.stringify(grudge(x)), note = x => JSON.stringify(heir(x))
  let last = {sum:file.sum,tally:{...file.tally},run:file.run,text:JSON.stringify(old?.run ?? null),foe:foe(file.nemesis),will:note(file.will)}
  function sync() {
    const now = read(), more = (a, b) => Math.max(0,(good(a) ? a : 0)-(b || 0))
    if (!now || typeof now!=='object') return false
    const state = () => JSON.stringify([file.sum,file.tally,file.peak,file.nemesis,file.will,opened.size,...sets.map(k => file[k].size)]), before = state()
    file.sum += more(now.sum,last.sum)
    for (const [k,n] of Object.entries(numbers(now.tally))) if (more(n,last.tally[k])) file.tally[k] = (file.tally[k] || 0)+more(n,last.tally[k])
    for (const [k,n] of Object.entries(numbers(now.peak))) file.peak[k] = Math.max(file.peak[k] || 0,n)
    for (const k of sets) for (const id of words(now[k])) file[k].add(id)
    for (const id of words(now.opened)) opened.add(id)
    // The other run counts if nothing has happened here since.
    const text = JSON.stringify(now.run ?? null), other = file.run===last.run && text!==last.text
    if (other) file.run = now.run && typeof now.run==='object' ? now.run : null
    if (foe(file.nemesis)===last.foe) file.nemesis = grudge(now.nemesis)
    if (note(file.will)===last.will) file.will = heir(now.will)
    // An old version in another tab may have written less than there was. That does not count twice later.
    last = {sum:Math.max(last.sum,good(now.sum) ? now.sum : 0),tally:{...last.tally},run:file.run,text,foe:foe(now.nemesis),will:note(now.will)}
    for (const [k,n] of Object.entries(numbers(now.tally))) last.tally[k] = Math.max(last.tally[k] || 0,n)
    return other || before!==state()
  }
  // Answers if it worked. Without space for the run, at least the progress is stored.
  function write() {
    sync()
    const row = {sum:file.sum,hero:file.hero,moon:file.moon,tally:file.tally,peak:file.peak,run:file.run,nemesis:file.nemesis,will:file.will,opened:[...opened]}
    for (const k of sets) row[k] = [...file[k]]
    file.kept = false
    for (const run of [file.run,null]) {
      try { storage().setItem(name,JSON.stringify({...row,run})); file.kept = true } catch { continue /* it stays in memory */ }
      last = {sum:file.sum,tally:{...file.tally},run:file.run,text:JSON.stringify(run),foe:foe(file.nemesis),will:note(file.will)}
      break
    }
    return file.kept
  }
  look()
  const locked = () => new Set(unlocks.filter(u => !opened.has(u.id)).map(u => u.id))

  // Takes over everything that happened in the run since the last time. Answers with what is new.
  function take(g) {
    file.sum += Math.max(0,g.score-g.counted)
    g.counted = Math.max(g.counted,g.score)
    for (const k in g.tally) file.tally[k] = (file.tally[k] || 0)+g.tally[k]
    for (const k in g.peak) file.peak[k] = Math.max(file.peak[k] || 0,g.peak[k])
    g.tally = {}
    file.peak.best = Math.max(file.peak.best || 0,g.score)
    file.peak.wave = Math.max(file.peak.wave || 0,g.wave)
    for (const k of sets) for (const id of g.met[k]) file[k].add(id)
    if (g.fell) file.nemesis = g.fell
    else if (g.avenged && g.avenged===file.nemesis?.id) file.nemesis = null
    g.avenged = ''
    const over = g.state==='dead' || g.state==='won'
    if (g.inherited) file.will = null // the gift has reached you
    g.inherited = false
    if (g.state==='dead' && !g.closed) file.will = legacy(g) ?? file.will
    file.run = over ? null : g.state==='fight' ? g.start : g.pack()
    if (file.run) file.run.counted = g.counted
    if (over) file.tally.runs = (file.tally.runs || 0)+(g.closed ? 0 : 1)
    g.closed = over
    const news = look()
    g.locked = locked()
    g.mastered = opened.has('ult:'+g.kit.id)
    write()
    return news
  }
  // Has this run just finished the trial of its figure?
  function earned(g) {
    const u = lockOf['ult:'+g.kit.id]
    return !g.mastered && ((file.tally[u.key] || 0)+(g.tally[u.key] || 0)>=u.n || file.sum+Math.max(0,g.score-g.counted)>=u.sum)
  }
  return {file,value,earned,locked,take,write,sync,open:id => opened.has(id) || !unlocks.some(u => u.id===id),drop:() => { file.run = null; write() }}
}

Object.assign($out,{openFile})
})
define('phase-shift/ranks.js',($need, $out) => {
// The signs of the ranks: a cut stone in a metal frame. Every rank adds something, from a bare plate up to
// wings and a crown. All of it is calculated from corners, with the light from the upper left.
let outline; $need('phase-shift/ink.js',m => { outline = m.outline })
let TAU; $need('phase-shift/math.js',m => { TAU = m.TAU })

const mix = (a, b, k) => '#'+[1,3,5].map(i => Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')
const lit = (c, k) => k>0 ? mix(c,'#ffffff',k*.72) : mix(c,'#0b0a1e',-k*.72)
const flat = (points, c) => `<path d="M${points.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')}z" fill="${c}" stroke="${c}" stroke-width=".3"/>`
// A shape with n corners around the middle of the sign
const ring = (n, r, turn = 0, y = 50, tall = 1) => Array.from({length:n},(_, i) => { const a = i/n*TAU-TAU/4+turn; return [50+Math.cos(a)*r,y+Math.sin(a)*r*tall] })
// How much light the side between two corners gets
const light = ([x,y], [u,v]) => { const a = Math.atan2(v-y,u-x)-Math.PI/2; return -(Math.cos(a)*.6+Math.sin(a)*.8) }
const sides = (points, make) => points.map((p, i) => make(p,points[(i+1)%points.length],i)).join('')
// The metal around it, and a stone with a flat top
const frame = (out, into, c) => sides(out,(p, q, i) => flat([p,q,into[(i+1)%into.length],into[i]],lit(c,light(p,q)*.62)))
const stone = (out, top, c) => frame(out,top,c)+flat(top,lit(c,.2))
const both = s => s+`<g transform="matrix(-1 0 0 1 100 0)">${s}</g>`
// Wings: wide blades on both sides that lie over each other, the upper ones are longer
const wings = (n, c, far, up = .95, step = .43) => both(Array.from({length:n},(_, i) => {
  const a = -up+i*step, r = far-i*far*.13, p = (d, w) => [50+Math.cos(a)*d-Math.sin(a)*w,55+Math.sin(a)*d+Math.cos(a)*w]
  const tip = p(r,-5), knee = p(r*.74,4.5)
  return flat([p(14,-6),p(r*.6,-6.5),tip,knee,p(14,8)],'#0f0e22')+flat([p(14,-4.5),p(r*.6,-5),p(r-3,-4.2),p(14,1.5)],lit(c,.36-i*.08))+flat([p(14,1.5),p(r-3,-4.2),p(r*.74,2.9),p(14,6.5)],lit(c,-.2-i*.08))
}).reverse().join(''))
const crown = (n, c, foot, high) => Array.from({length:n},(_, i) => i).sort((a, b) => Math.abs(b-(n-1)/2)-Math.abs(a-(n-1)/2)).map(i => {
  const k = i-(n-1)/2, x = 50+k*9.5, y = foot+Math.abs(k)*3.4, h = high-Math.abs(k)*5.5, top = [x+k*3,y-h]
  return flat([[x-6.6,y],[top[0],top[1]-2.6],[x+6.6,y],[x,y+8]],'#0f0e22')+flat([[x-5,y],top,[x,y+6]],lit(c,.44))+flat([[x,y+6],top,[x+5,y]],lit(c,-.16))
}).join('')

// metal: the frame · gem: the stone in it · n: its corners · more: what lies behind it
const looks = {
  Iron:{metal:'#84818f',gem:'#55526a',n:4},
  Bronze:{metal:'#b9764a',gem:'#8a4c2c',n:5},
  Silver:{metal:'#a9b6c9',gem:'#7589a8',n:6,more:c => wings(1,c,46,.62)},
  Gold:{metal:'#dfa63a',gem:'#f6cf69',n:6,more:c => wings(2,c,50,.72)},
  Platinum:{metal:'#5fa9ac',gem:'#7fe6d8',n:6,more:c => wings(2,c,51,.72)+crown(1,c,26,17)},
  Emerald:{metal:'#2f9a66',gem:'#4fe39a',n:8,more:c => wings(3,c,52,.8)+crown(1,c,26,19)},
  Diamond:{metal:'#5b7fe0',gem:'#a8ccff',n:8,more:c => wings(3,c,53,.8)+crown(3,c,26,20)},
  Master:{metal:'#8f55d6',gem:'#dba6ff',n:8,more:c => wings(4,c,54,.84,.4)+crown(3,c,26,24)},
  Grandmaster:{metal:'#c23b50',gem:'#ff8d86',n:8,more:c => wings(4,c,55,.84,.4)+crown(5,c,27,25)},
  Challenger:{metal:'#e0b04a',gem:'#7fe9ff',n:8,more:c => wings(5,'#4f93ea',62,1.02,.42)+wings(4,c,47,.8,.42)+crown(5,c,27,26)}
}
const tint = name => looks[name].gem
function emblem(name) {
  const {metal,gem,n,more} = looks[name], turn = n===8 ? TAU/16 : 0, tall = 1.1
  const s = `${more?.(metal) ?? ''}${flat(ring(n,29,turn,52,tall),'#0f0e22')}${frame(ring(n,27,turn,52,tall),ring(n,20,turn,52,tall),metal)}${stone(ring(n,18.5,turn,52,tall),ring(n,10,turn,52,tall),gem)}`
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${outline(s,2.6)}${s}</svg>`
}

Object.assign($out,{tint,emblem})
})
define('phase-shift/stage.js',($need, $out) => {
// The menus around a run: a large figure on the left, the rank on the right. index.js puts both next to
// the card in the middle. At a pause time stands still: the ring with the items and the tape run out.
let row; $need('phase-shift/bolts.js',m => { row = m.row })
let figure; $need('phase-shift/figures.js',m => { figure = m.figure })
let rank,tiers; $need('phase-shift/game.js',m => { rank = m.rank; tiers = m.tiers })
let heroOf,heroes; $need('phase-shift/heroes.js',m => { heroOf = m.heroOf; heroes = m.heroes })
let ink; $need('phase-shift/ink.js',m => { ink = m.ink })
let emblem,tint; $need('phase-shift/ranks.js',m => { emblem = m.emblem; tint = m.tint })

const cuts = 9 // so many slices a figure is made of while it changes
const portal = `<svg class="phase-portal" viewBox="0 0 200 60"><ellipse cx="100" cy="30" rx="96" ry="27" fill="${ink}" fill-opacity=".34" stroke="${ink}" stroke-width="6.5"/>${[[96,27,.2,2.2],[70,18.5,.16,0]].map(([x,y,fill,line]) => `<ellipse cx="100" cy="30" rx="${x}" ry="${y}" fill="currentColor" fill-opacity="${fill}" stroke="currentColor" stroke-width="${line}"/>`).join('')}</svg>`

// Puts a figure on the left side. The one before slides apart in slices, the new one comes together from
// the other side, the same way as you went through the row.
// dim: it is still locked
function enter(box, id, {calm, dim} = {}) {
  const before = box.dataset.figure
  if (before===id) return
  box.dataset.figure = id
  const at = x => heroes.findIndex(h => h.id===x), way = at(id)>at(before) ? 1 : -1, old = [...box.children]
  const next = document.createElement('div')
  next.style.color = heroOf[id].c
  next.toggleAttribute('data-dim',!!dim)
  next.innerHTML = `<i></i>${portal}<div>${figure('hero:'+id,undefined,1.7)}</div>`
  box.append(next)
  if (!before || calm) return old.forEach(o => o.remove())
  const slices = o => {
    const whole = o.querySelector('div'), {innerHTML} = whole
    whole.innerHTML = Array.from({length:cuts},(_, i) => `<span style="clip-path:inset(${i ? (i*100/cuts-.4).toFixed(2) : -20}% -20% ${i<cuts-1 ? (100-(i+1)*100/cuts-.4).toFixed(2) : -20}% -20%)">${innerHTML}</span>`).join('')
    return {whole,innerHTML,list:[...whole.children]}
  }
  const full = x => x.matches('i') ? .13 : 1 // the glow is always faint
  const side = i => way*(i%2 ? 1 : -1)*(46+i*37%50)
  for (const o of old) {
    if (o.dataset.leaves!==undefined) { o.remove(); continue } // the mouse was faster
    o.dataset.leaves = ''
    for (const x of o.querySelectorAll('i,.phase-portal')) x.animate([{opacity:full(x)},{opacity:0}],{duration:420,fill:'forwards',easing:'ease-in'})
    slices(o).list.forEach((x, i) => x.animate([{transform:'none',opacity:1},{transform:`translateX(${side(i)}px)`,opacity:0}],{duration:300,delay:i*16,fill:'both',easing:'cubic-bezier(.5,0,.9,.5)'}))
    setTimeout(() => o.remove(),470)
  }
  for (const x of next.querySelectorAll('i,.phase-portal')) x.animate([{opacity:0,transform:'scale(.8)'},{opacity:full(x),transform:'none'}],{duration:620,delay:90,fill:'backwards',easing:'cubic-bezier(.16,1,.3,1)'})
  const {whole,innerHTML,list} = slices(next)
  const moves = list.map((x, i) => x.animate([{transform:`translateX(${-side(i)}px)`,opacity:0},{transform:'none',opacity:1}],{duration:560,delay:130+i*24,fill:'backwards',easing:'cubic-bezier(.16,1,.3,1)'}))
  // In one piece again as soon as it stands
  Promise.all(moves.map(m => m.finished)).then(() => { if (next.dataset.leaves===undefined) whole.innerHTML = innerHTML },() => {})
}

// The rank as a large sign in an arc that fills up to the next one. more: a small line below
function crest(score, {t, number, more = ''}) {
  const name = rank(score), next = tiers.find(([n]) => n>score), [from] = tiers.findLast(([n]) => n<=score)
  const part = next ? (score-from)/(next[0]-from) : 1, all = 2*Math.PI*46*.75
  const arc = (c, length, wide = 3) => `<circle cx="50" cy="50" r="46" fill="none" stroke="${c}" stroke-width="${wide}" stroke-linecap="round" stroke-dasharray="${length.toFixed(2)} 400" transform="rotate(135 50 50)"/>`
  return `<div class="phase-crest"><svg viewBox="0 0 100 100" aria-hidden="true">${arc(ink,all,6)}${arc('#4d4590',all)}${part>.004 ? arc(tint(name),all*part) : ''}</svg>${emblem(name)}${next ? `<span aria-hidden="true">${emblem(next[1])}</span>` : ''}</div>
    <h2>${name}</h2><strong>${number(score)}</strong>
    <p>${next ? t(`noch ${number(next[0]-score)} bis ${next[1]}`,`${number(next[0]-score)} to ${next[1]}`) : t('Höchster Rang','Top tier')}</p>${more}`
}

// --- Pause ------------------------------------------------------------------------------------------------

// The run is a tape: the left reel gets smaller, the right one larger. part: how much has been played
function tape(part, title, below) {
  const reel = (x, much) => {
    const r = Math.sqrt(15**2+(33**2-15**2)*much) // the same tape, only on another reel
    return {r,svg:`<circle cx="${x}" cy="42" r="${r.toFixed(1)}" fill="#5a51a6" stroke="${ink}" stroke-width="6" paint-order="stroke"/><circle cx="${x}" cy="42" r="${(r*.5+7.5).toFixed(1)}" fill="none" stroke="#443c80" stroke-width="1.5"/>
      <g class="phase-hub" style="transform-origin:${x}px 42px"><circle cx="${x}" cy="42" r="12" fill="#c9afff" stroke="${ink}" stroke-width="5" paint-order="stroke"/>${[0,60,120].map(a => `<path d="M${x-1.6} 32h3.2v20h-3.2z" fill="#1a1738" transform="rotate(${a} ${x} 42)"/>`).join('')}<circle cx="${x}" cy="42" r="5.5" fill="#1a1738"/></g>`}
  }
  const left = reel(52,1-part), right = reel(248,part)
  return `<svg class="phase-tape" viewBox="0 0 300 84" role="img" aria-label="${title} ${below}"><rect x="0" y="-2" width="300" height="88" rx="16" fill="#211f42" stroke="${ink}" stroke-width="8" paint-order="stroke"/>
    ${[[6,ink],[2.4,'#8b80dc']].map(([w,c]) => `<path d="M52 ${(42+left.r).toFixed(1)}L248 ${(42+right.r).toFixed(1)}" stroke="${c}" stroke-width="${w}"/>`).join('')}${left.svg}${right.svg}
    <text x="150" y="38" text-anchor="middle" fill="#fff" font-size="19" font-weight="800">${title}</text><text x="150" y="55" text-anchor="middle" fill="#d0cce8" font-size="12.5" font-weight="600">${below}</text></svg>`
}

// Lightning from one place on the ring to another. It stands still like the time, so it always looks the same.
function flash([x,y], [u,v], text, bow) {
  const n = row(text), px = 50+((x+u)/2-50)*bow, py = 50+((y+v)/2-50)*bow, steps = Math.max(5,Math.round(Math.hypot(u-x,v-y)/4.2)), out = []
  for (let i = 0; i<=steps; i++) {
    const k = Math.min(1,Math.max(0,(i+(i%steps ? n()*.5-.25 : 0))/steps)), a = (1-k)**2, b = 2*k*(1-k), c = k*k
    const dx = 2*(1-k)*(px-x)+2*k*(u-px), dy = 2*(1-k)*(py-y)+2*k*(v-py), d = Math.hypot(dx,dy) || 1, side = i%steps ? (i%2 ? 1 : -1)*(.9+n()*1.3) : 0
    out.push(`${(a*x+b*px+c*u-dy/d*side).toFixed(2)} ${(a*y+b*py+c*v+dx/d*side).toFixed(2)}`)
  }
  return 'M'+out.join('L')
}
// The same around a single item, if both halves of a combo were melted into one
const burst = ([x,y]) => 'M'+Array.from({length:20},(_, i) => { const a = i*Math.PI/10, r = i%2 ? 10.4 : 13; return `${(x+r*Math.sin(a)).toFixed(2)} ${(y-r*Math.cos(a)).toFixed(2)}` }).join('L')+'z'

// The items lie around the figure like the hours on a dial, every slot has its place. names: what they are called
// ties: the combos, with their places on the ring, their colour and how strong they are
function ring(box, list, names, places, ties = []) {
  const all = Math.max(places,list.length), gap = 240/(all-1), at = i => -120+i*gap, used = {}
  const spot = (a, r) => [50+r*Math.sin(a*Math.PI/180),50-r*Math.cos(a*Math.PI/180)]
  const marks = Array.from({length:(all-1)*4+1},(_, i) => { const a = -120+i*gap/4, [x,y] = spot(a,42), [u,v] = spot(a,i%4 ? 40.7 : 39.8); return `M${x.toFixed(2)} ${y.toFixed(2)}L${u.toFixed(2)} ${v.toFixed(2)}` }).join('')
  const [x,y] = spot(-120,42), [u,v] = spot(120,42)
  const bolts = ties.map(({id,at:own,c,k}, i) => {
    const w = .75+k*.22, d = own.length>1 ? own.slice(1).map((b, n) => { const pair = own[n]+' '+b; used[pair] = (used[pair] || 0)+1; return flash(spot(at(own[n]),42),spot(at(b),42),id+n,.8-.24*used[pair]) }).join('') : burst(spot(at(own[0]),42))
    return `<g data-tie="${i}" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" stroke="${ink}" stroke-width="${(w+1.7).toFixed(2)}"/><path d="${d}" stroke="${c}" stroke-width="${w.toFixed(2)}"/></g>`
  }).join('')
  box.toggleAttribute('data-ring',true)
  box.insertAdjacentHTML('beforeend',`<div class="phase-ring" style="color:${heroOf[box.dataset.figure].c}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M${x.toFixed(2)} ${y.toFixed(2)}A42 42 0 1 1 ${u.toFixed(2)} ${v.toFixed(2)}${marks}" fill="none" stroke="currentColor" stroke-opacity=".6" stroke-width=".6"/>${bolts}</svg>
    ${Array.from({length:all},(_, i) => { const [x,y] = spot(at(i),42), o = list[i], place = `style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"`; return o ? `<button data-item="${i}" class="${o.k}" aria-label="${names[i]}" ${place}>${o.inner}</button>` : `<i ${place}></i>` }).join('')}</div>`)
}

// Time stops: whatever turns runs out slowly, all at the same moment
function runOut(root) {
  const turn = (o, from) => o.animate([{transform:`rotate(${from}deg)`},{transform:'none'}],{duration:1900,easing:'cubic-bezier(.12,.62,.16,1)'})
  for (const o of root.querySelectorAll('.phase-ring')) { turn(o,-80); for (const x of o.querySelectorAll('button>img')) turn(x,80); for (const x of o.querySelectorAll('.phase-part')) x.animate([{opacity:0},{opacity:1}],{duration:500,delay:1300,fill:'backwards'}) }
  for (const o of root.querySelectorAll('.phase-hub')) turn(o,660)
}

Object.assign($out,{enter,crest,tape,ring,runOut})
})
define('phase-shift/tip.js',($need, $out) => {
// The star in the shop: which card makes you strongest right now?
//
// The numbers alone do not tell, so every card has to fight. A copy of your figure with your items, your
// upgrades and this card stands between practice dummies for a few seconds, out of sight. What counts is
// how much damage it does and how long it would last, and a little what the card costs.
let inside; $need('phase-shift/combos.js',m => { inside = m.inside })
let newGame; $need('phase-shift/game.js',m => { newGame = m.newGame })
let byId; $need('phase-shift/items.js',m => { byId = m.byId })
let angle,dist; $need('phase-shift/math.js',m => { angle = m.angle; dist = m.dist })
let bagWith,block,cost,freeKey; $need('phase-shift/shop.js',m => { bagWith = m.bagWith; block = m.block; cost = m.cost; freeKey = m.freeKey })

const seconds = 12, step = 1/40
// Where the dummies stand around you: some close, some further away
const places = [[72,-28],[-84,46],[26,98],[186,-64],[-168,-96],[226,112],[-52,-186]]
const dice = n => () => (n = n*16807%2147483647)/2147483647

// How strong you are with this bag. fresh: the item you have just got · once: use it once, if it is an active one
function strength(g, bag, fresh, once) {
  const t = newGame(960,570,dice(11),{hero:g.kit.id,mastered:g.mastered,practice:g.wave+1}), h = t.hero, slots = places.map(() => ({wait:0}))
  Object.assign(t,JSON.parse(JSON.stringify({bag,talents:g.talents,extra:g.extra,juice:g.juice,self:g.self})),{rocks:[],par:1e9})
  const own = fresh && inside(t.bag).find(b => b.id===fresh)
  if (own) { if (byId[fresh].key) own.key = freeKey(t.bag); byId[fresh].on.get?.(t,own) }
  t.refresh()
  let key = once && own?.key, dealt = 0, lost = 0, hits = 0, walk = 0, side = 1
  const harm = t.harm, use = (key, o) => t.cast(key,o)
  t.harm = (o, n, kind, crit) => { const done = harm(o,n,kind,crit); dealt += done; return done }
  for (const [b,on] of t.on) on.wave?.(t,b)
  h.hp = h.max
  for (let time = 0; time<seconds; time += step) {
    slots.forEach((s, i) => { // whoever falls is replaced a moment later
      if (s.o?.hp>0 || (s.wait -= step)>0) return
      if (s.o) { s.o = null; s.wait = .3; return }
      s.o = t.call('dummy',{x:480+places[i][0],y:285+places[i][1],born:0})
    })
    h.hp = h.max*.7
    if (time>hits*.5+.8) { hits++; t.hurt(.5,slots[hits%places.length].o,{shot:hits%2>0,how:hits%2 ? 'shot' : 'touch'}) }
    const close = t.near(h,1e3), [o] = close
    if (o) {
      if (key && time>1) { use(key,o); key = undefined }
      if (h.cd.q<=0) use('q',close[Math.min(1,close.length-1)])
      if (h.cd.d<=0 && time>2) use('d',{x:480-(h.x-480)*.6,y:285-(h.y-285)*.6})
      // Attack, then a step to the side until the next attack is ready
      const far = dist(h,o)>t.v.range+o.r
      if (h.cd.aa<=.02 || far) { t.focus = o; t.chase = true; t.goal = null }
      else if ((walk -= step)<=0) { walk = .3; side *= -1; const a = angle(h,o)+Math.PI/2*side; t.goal = t.point(h.x+Math.cos(a)*40+(480-h.x)*.1,h.y+Math.sin(a)*40+(285-h.y)*.1) }
    }
    t.tick(step)
    t.sounds.length = t.fx.length = 0
    if (t.state!=='fight') break
    lost += h.max*.7-h.hp
  }
  // Twice the damage counts as much as half of the life lost
  return Math.log(1+dealt)-Math.log(.02+Math.max(0,lost)/h.max/seconds)
}

// The strength with every card you could buy now, one after the other, so that nothing stands still meanwhile
function* think(g) {
  const now = strength(g,g.bag)
  let best = -1, most = .02
  yield
  for (const [at,c] of g.shop.cards.entries()) {
    if (c.sold || block(g,c.id,c.free)) continue
    const {price,use} = cost(g,c.id,c.free), bag = bagWith(g,c.id,use,c.up), i = byId[c.id]
    let n = strength(g,bag,c.id)
    // An active item helps you only now and then
    if (i.key) { yield; n += (strength(g,bag,c.id,true)-n)*Math.min(1,seconds/i.cd) }
    // For the same help a cheap one is better: there is more left for the next one
    const gain = (n-now)/Math.sqrt(Math.max(200,price)/1000)
    if (gain>most) { most = gain; best = at }
    yield
  }
  return best
}
function best(g) { const run = think(g); for (;;) { const {done,value} = run.next(); if (done) return value } }

Object.assign($out,{strength,think,best})
})
define('phase-shift/shop-view.js',($need, $out) => {
// How the shop and the choice of one out of three look. What can happen in there is in shop.js.
let formOf,offers; $need('phase-shift/awake.js',m => { formOf = m.formOf; offers = m.offers })
let bolts,boltsOf,bonds,tints; $need('phase-shift/bolts.js',m => { bolts = m.bolts; boltsOf = m.boltsOf; bonds = m.bonds; tints = m.tints })
let chances,inside; $need('phase-shift/combos.js',m => { chances = m.chances; inside = m.inside })
let play,stage; $need('phase-shift/demo.js',m => { play = m.play; stage = m.stage })
let figure; $need('phase-shift/figures.js',m => { figure = m.figure })
let ink; $need('phase-shift/ink.js',m => { ink = m.ink })
let byId,items,val; $need('phase-shift/items.js',m => { byId = m.byId; items = m.items; val = m.val })
let placeOf; $need('phase-shift/places.js',m => { placeOf = m.placeOf })
let scaling; $need('phase-shift/scales.js',m => { scaling = m.scaling })
let block,buy,canSwap,canUpgrade,canWake,choose,cost,drink,drunk,full,has,leave,again,openPrize,openShop,places,roll,rollPrice,sell,sellPrice,shardPrice,skip,swap,take,top,trying,undo,upgrade,upgradePrice,wake,wakePrice; $need('phase-shift/shop.js',m => { block = m.block; buy = m.buy; canSwap = m.canSwap; canUpgrade = m.canUpgrade; canWake = m.canWake; choose = m.choose; cost = m.cost; drink = m.drink; drunk = m.drunk; full = m.full; has = m.has; leave = m.leave; again = m.again; openPrize = m.openPrize; openShop = m.openShop; places = m.places; roll = m.roll; rollPrice = m.rollPrice; sell = m.sell; sellPrice = m.sellPrice; shardPrice = m.shardPrice; skip = m.skip; swap = m.swap; take = m.take; top = m.top; trying = m.trying; undo = m.undo; upgrade = m.upgrade; upgradePrice = m.upgradePrice; wake = m.wake; wakePrice = m.wakePrice })
let think; $need('phase-shift/tip.js',m => { think = m.think })
let image,picture,sheet,shot,speaker,yields; $need('phase-shift/view.js',m => { image = m.image; picture = m.picture; sheet = m.sheet; shot = m.shot; speaker = m.speaker; yields = m.yields })

// What an item has collected in this run
const collected = {
  riesenherz:(n, b) => ({hp:val(b)*n}),wurzelwerk:(n, b) => ({hp:val(b)*n}),jahresring:(n, b) => ({hp:val(b)*n,ap:val(b,1)*n}),ehrgeiz:(n, b) => ({ad:val(b)*n}),
  jagdguertel:(n, b) => ({hp:val(b)*n}),'weisse-weste':(n, b) => ({ap:val(b)*n}),tintenfass:(n, b) => ({ap:val(b)*n}),schneekugel:(n, b) => ({dmg:val(b)*n}),
  allesfresser:(n, b) => ({dmg:val(b)*n}),'krone-ohne-kratzer':(n, b) => ({all:val(b,1)*n}),zockerhand:n => ({pot:Math.round(n)})
}
const souls = {fire:['Feuer','fire'],wind:['Wind','wind'],rock:['Fels','rock'],water:['Wasser','water']}

// How far an item is that waits for something
const standOf = (b, {t, number}) => { const [now,goal] = byId[b.id].count?.(b) ?? []; return goal ? `${t('Stand','So far')}: ${number(now)}\u00a0/\u00a0${number(goal)}` : '' }

const star = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4l3.7 7.9 8.6 1.1-6.3 6 1.6 8.6-7.6-4.2-7.6 4.2 1.6-8.6-6.3-6 8.6-1.1z" fill="#ffd36b" stroke="${ink}" stroke-width="7" stroke-linejoin="round" paint-order="stroke"/><path d="M16 4l3.7 7.9 8.6 1.1-6.3 6 1.6 8.6-7.6-4.2z" fill="#eda93a"/></svg>`

// root: the empty element for it · leave: called when the next wave is about to start
function shelves(root, g, {t, number, sound, done}) {
  let waking = false, picked = -1, note = '', wanted = '', fresh = [], shown = -1, high = 0 // shown: the card whose values are compared
  const narrow = matchMedia('(max-width:999px)')
  const tall = [] // a sold card keeps its height, so nothing below it moves
  const {name,say,plus,pieces,about,title,tale} = speaker(t,number)
  const button = (what, at, inner, {off = false, more = ''} = {}) => `<button data-do="${what}" ${at===undefined ? '' : `data-at="${at}"`} ${off ? 'disabled' : ''} ${more}>${inner}</button>`
  const points = n => `${number(n)} ${t('Punkte','points')}`

  // --- One of three -------------------------------------------------------------------------------------

  function prize() {
    match(g.prize)
    const chosen = g.prize[picked]
    return `<div class="phase-prize">
      ${g.wave ? '' : `<small>${t('Zum Start geschenkt','A gift to start with')}</small>`}<h2 id="phase-title" tabindex="-1">${t('Wähle eins','Choose one')}</h2>
      <div class="phase-goods">${g.prize.map((id, at) => { const i = byId[id]
        return `<article class="${i.k}" ${at===picked ? 'data-on' : ''}><span class="phase-shot">${image(id)}${bolts(g,id,luck(id).full)}</span><div><h3>${name(id)}</h3><p class="phase-values">${pieces(i.s)}</p></div><p>${about(i)}</p>${fits(id)}${button('take',at,t('Nehmen','Take'),{more:`aria-label="${name(id)}: ${t('Nehmen','Take')}" aria-pressed="${at===picked}"`})}</article>` }).join('')}</div>
      <dl class="phase-change" aria-live="polite"></dl>
      ${chosen && full(g,chosen) ? `<div class="phase-give"><p>${t('Alle Plätze sind voll. Welches Item gibst du dafür ab?','All places are taken. Which item do you give away for it?')}</p>
        <div class="phase-slots" ${g.wide ? 'data-wide' : ''}>${g.bag.map((b, at) => button('give',at,`${shot(b)}${boltsOf(g,b)}<small>+${number(sellPrice(b,g))}</small>`,{more:`class="${byId[b.id].k}" aria-label="${title(b)}, ${points(sellPrice(b,g))}"`})).join('')}</div>${button('skip',undefined,t('Alles behalten','Keep everything'))}</div>` : ''}
    </div>`
  }

  // --- Shop ---------------------------------------------------------------------------------------------

  // Shows that a card belongs to something you carry. Your item gets a frame in the same colour.
  let tint = () => '', ties = new Map()
  const luck = id => { const {use} = cost(g,id); return chances(g.bag.filter((_, n) => !use.includes(n)),id) } // parts it is made of are gone then
  function match(cards) {
    const all = [...new Set(cards.flatMap(id => luck(id).full))]
    tint = tints(g,all)
    ties = new Map()
    for (const c of all) for (const id of c.need) if (!ties.has(id)) ties.set(id,tint(c))
  }
  function fits(id) {
    const {full,part} = luck(id), list = full.length ? full.slice(0,2) : part.slice(0,1)
    return list.map(c => { const own = c.need.filter(n => n!==id && has(g,n))
      return `<p class="phase-fits" ${full.length ? `style="--tie:${tint(c)}"` : ''}><b>${full.length ? t('Kombo mit','Combo with') : t('Kombo, 2 von 3:','Combo, 2 of 3:')}</b> ${own.map(n => `<img src="${picture(n)}" width="224" height="224" decoding="sync" alt="${name(n)}" title="${name(n)}">`).join('')}</p>` }).join('')
  }

  const why = {boot:t('Du trägst schon Schuhe','You already wear boots'),keys:t('Alle fünf Tasten sind belegt','All five keys are taken'),full:t('Kein Platz frei','No free place')}
  const below = (id, own) => byId[id].b.map(x => { const n = own.indexOf(x); if (n<0) return below(x,own); own.splice(n,1); return `<img src="${picture(x)}" width="224" height="224" decoding="sync" alt="${name(x)}${t(', hast du schon',', you own it')}" title="${name(x)}" data-on>` }).join('')
  function card(c, at) {
    if (c.sold) return `<article class="sold" style="min-height:${tall[at] ?? 0}px"><p>${t('Gekauft','Bought')}</p></article>`
    const i = byId[c.id], {price,use} = cost(g,c.id,c.free), no = block(g,c.id,c.free), own = use.map(n => g.bag[n].id), gift = {id:c.id,up:c.up || 0}
    // What it is made of, a gift needs nothing. Of a part that you do not have yet, the pieces for it that you do have come right after it.
    const parts = c.free ? '' : i.b.map(id => { const n = own.indexOf(id); if (n>=0) own.splice(n,1); return `<img src="${picture(id)}" width="224" height="224" decoding="sync" alt="${name(id)}${n>=0 ? t(', hast du schon',', you own it') : ''}" title="${name(id)}" ${n>=0 ? 'data-on' : ''}>`+(n>=0 ? '' : below(id,own)) }).join('')
    const text = about(i,gift) || (i.k==='teil' ? t('Teil für größere Items.','Part of bigger items.') : '')
    return `<article class="${i.k}"><span class="phase-shot">${image(c.id)}${bolts(g,c.id,luck(c.id).full)}</span><div><h3>${name(c.id)}${c.up ? ` +${c.up}` : ''}</h3><p class="phase-values">${pieces(yields(gift,gift.up))}</p></div>
      <p>${text}</p>${fits(c.id)}
      <footer>${parts}${no && no!=='poor' ? `<span>${why[no]}</span>` : price<i.p ? `<s>${number(i.p)}</s>` : ''}${button('buy',at,c.free ? t('Geschenk','Gift') : number(price),{off:!!no,more:`class="phase-price" aria-label="${name(c.id)}, ${points(price)}: ${t('Kaufen','Buy')}"`})}</footer></article>`
  }
  function juice(i) {
    const over = drunk(g,i.id), price = i.id==='wertesplitter' ? g.shop.perk?.shard ? 0 : shardPrice(g) : i.p
    return button('drink',i.id,`${image(i.id)}<span><b>${name(i.id)}</b> <em>${over ? t('gekauft','bought') : number(price)}</em><small>${say(t(i.text.de,i.text.en))}</small></span>`,{off:over || price>g.purse})
  }
  // The right side: your values, or the item you have tapped
  function detail() {
    const b = g.bag[picked]
    if (!b) return `<aside><div class="phase-hero">${figure('hero:'+g.kit.id)}</div><dl>${sheet(g,t,number)}</dl></aside>`
    const i = byId[b.id], count = b => b.s ? plus(Object.fromEntries(Object.entries(b.s).map(([k,n]) => [k,n*(1+.1*(b.up || 0))]))) : b.souls ? b.souls.map(s => t(...souls[s])).join(', ') : b.n && collected[b.id] ? plus(collected[b.id](b.n,b)) : ''
    const both = inside([b]), sum = both.map(count).filter(Boolean).join(', '), stand = both.map(b => standOf(b,{t,number})).filter(Boolean).join(', ')
    const free = canSwap(g,picked), more = canUpgrade(g,picked), up = b.up || 0
    return `<aside class="phase-goods"><article class="${i.k}"><span class="phase-shot">${shot(b)}</span><div><h3>${title(b)}${b.up ? ` +${b.up}` : ''}</h3><p class="phase-values">${pieces(yields(b,up),more ? yields(b,up+1) : undefined)}</p></div>
      <div class="phase-tale"><p>${tale(b,more)}${sum ? `<em>${t('Bisher:','So far:')} ${sum}</em>` : ''}${stand ? `<em>${stand}</em>` : ''}</p>${bonds(g,b,{t,say})}</div>
      <div class="phase-acts">${canUpgrade(g,picked) ? button('upgrade',picked,`${t('Verbessern','Upgrade')} <b>${upgradePrice(g,b)} ◆</b>`,{off:upgradePrice(g,b)>g.cores,more:`aria-label="${t('Verbessern für','Upgrade for')} ${upgradePrice(g,b)} ${t('Kerne','cores')}"`}) : canWake(g,picked) ? button('rouse',undefined,t('Erwecken','Awaken')) : b.up===top ? `<small>${b.live ? t('Erwacht','Awake') : t('Höchste Stufe','Highest step')}</small>` : ''}${both.some(b => b.id==='wundertuete' && !b.rolled) ? button('again',picked,t('Werte neu würfeln','Reroll its values')) : ''}${free ? button('swap',picked,t('Gegen ein anderes tauschen','Swap for another one')) : ''}${button('sell',picked,`${t('Verkaufen für','Sell for')} ${number(sellPrice(b,g))}`)}</div></article></aside>`
  }
  // An item wakes up: three things it could do from then on, each in a small fight
  function rouse() {
    const b = g.bag[picked], place = placeOf(g.wave)
    return `<div class="phase-prize phase-learn" style="--glow:${place.glow};--edge:${place.edge}">
      <header><small>${t('Einmal im Lauf','Once in a run')}${g.wide ? '' : ` · ${t('dazu ein achter Platz','with an eighth place')}`}</small><h2 id="phase-title" tabindex="-1">${t(`${title(b)} erwacht`,`${title(b)} wakes up`)}</h2></header>
      <div class="phase-goods">${offers(b).map(id => { const f = formOf[id]
        return `<article>${f.still ? `<span class="phase-twin">${image(b.id)}${image(b.id)}</span>` : `<canvas data-form="${id}" aria-hidden="true"></canvas>`}<h3>${t(f.de,f.en)}</h3><p>${say(t(f.text.de,f.text.en))}</p>
          ${button('wake',id,`${t('Erwecken','Awaken')} <b>${wakePrice} ◆</b>`,{off:g.cores<wakePrice,more:`aria-label="${t(f.de,f.en)}: ${t(`Erwecken für ${wakePrice} Kerne`,`Awaken for ${wakePrice} cores`)}"`})}</article>` }).join('')}</div>
      <footer>${button('sleep',undefined,`← ${t('Zurück','Back')}`)}</footer></div>`
  }
  // What an item would change, before you buy it. Wide: in the column with your values. Narrow: in its card.
  // On the page with one of three it has a line of its own.
  function compare(at) {
    const prize = g.state==='prize', c = prize ? undefined : g.shop.cards[at], id = prize ? g.prize[at] : c?.sold ? undefined : c?.id
    if (shown===(id ? at : -1)) return
    shown = id ? at : -1
    const next = id ? trying(g,id,prize ? [] : cost(g,id,c.free).use,c?.up) : null
    if (prize) return void (root.querySelector('.phase-change').innerHTML = next ? sheet(g,t,number,true,next) : '')
    if (narrow.matches) {
      const old = root.querySelector('.phase-change')
      if (old) old.remove()
      if (!next) return
      const list = sheet(g,t,number,true,next) || `<div><dt>${t('Ändert keine Stats','Changes no stats')}</dt></div>`
      root.querySelectorAll('.phase-store>.phase-goods>article')[at].querySelector('footer').insertAdjacentHTML('beforebegin',`<dl class="phase-change">${list}</dl>`)
      return
    }
    root.querySelector('aside').outerHTML = next ? `<aside data-try><h3>${image(id)}<span>${name(id)}</span></h3><dl>${sheet(g,t,number,false,next)}</dl></aside>` : detail()
    steady()
    grown()
    root.querySelector('.phase-grow').innerHTML = scaling(g,t,number,next)
  }
  // The box on the right only ever grows, so the page does not jump while you look at your items
  function steady() {
    const o = root.querySelector('aside')
    if (!o || narrow.matches) return
    if (high) o.style.minHeight = high+'px'
    high = o.offsetHeight
  }
  // Your figure in the shop is as big as in the fight
  function grown() {
    const hero = root.querySelector('.phase-hero svg')
    if (hero) hero.style.transform = `scale(${Math.min(1.9,Math.max(.55,g.v.size))})`
  }
  // Tells about combos that have just come together
  function news() {
    const list = g.found.splice(0)
    if (list.length) { sound('prize'); fresh = list.flatMap(c => c.need) }
    return list.map(c => ` ${t('Neue Kombo','New combo')}: ${t(c.de,c.en)}. ${say(t(c.text.de,c.text.en))}`).join('')
  }
  function shop() {
    match(g.shop.cards.filter(c => !c.sold).map(c => c.id))
    return `<div class="phase-store">
      <header><h2 id="phase-title" tabindex="-1">Shop <span>${t('nach Welle','after wave')} ${g.wave}</span></h2><strong>${points(g.purse)}</strong><span class="phase-cores"><b>${number(g.cores)}</b> ${t('Kerne','cores')}</span>
        ${button('undo',undefined,t('Zurücknehmen','Undo'),{off:!g.shop.past.length})}${button('roll',undefined,`${t('Neu würfeln','Reroll')} <b>${number(rollPrice(g))}</b>`,{off:rollPrice(g)>g.purse})}</header>
      <div class="phase-goods">${g.shop.cards.map(card).join('')}</div>
      <div class="phase-own">
        <div class="phase-slots" ${g.wide ? 'data-wide' : ''}>${Array.from({length:places(g)},(_, at) => { const b = g.bag[at]; return b ? button('pick',at,`${shot(b)}${boltsOf(g,b)}${[b.id,b.mate?.id].filter(id => ties.has(id)).slice(0,1).map(id => `<i class="phase-tie" style="--tie:${ties.get(id)}"></i>`).join('')}${inside([b]).some(b => b.key) ? `<kbd>${inside([b]).map(b => b.key).filter(Boolean).join(' ').toUpperCase()}</kbd>` : ''}${b.up ? `<small>+${b.up}</small>` : ''}`,{more:`class="${byId[b.id].k}" aria-label="${title(b)}${b.up ? ` +${b.up}` : ''}" aria-pressed="${at===picked}"`}) : '<span></span>' }).join('')}</div>
        <p role="status" ${note ? 'data-on' : ''}>${note || (g.bag.length ? t('Tippe auf ein Item, um es zu verbessern oder zu verkaufen.','Tap an item to upgrade or sell it.') : '')}</p>
      </div>
      <div class="phase-side">
        ${detail()}
        ${g.shop.shard ? `<div class="phase-shard"><p>${t('Wähle einen Bonus für den ganzen Lauf:','Choose a bonus for the whole run:')}</p>${g.shop.shard.map((s, at) => button('choose',at,plus({[s.k]:s.n}))).join('')}</div>`
          : `<div class="phase-juices">${items.filter(i => i.k==='saft').map(juice).join('')}</div>`}
      </div>
      <section class="phase-grow" aria-label="${t('Womit deine Fähigkeiten stärker werden','What makes your abilities stronger')}">${scaling(g,t,number)}</section>
      <footer class="phase-next">${button('next',undefined,`${t('Weiter','Continue')} →`,{more:'class="phase-start"'})}</footer>
    </div>`
  }

  // A star on the card that would make you strongest right now, see tip.js. It is worked out card by card,
  // so the page never stands still. Afterwards it stays until you have bought or changed something.
  let best = -1, asked = '', turn = 0
  function advise() {
    const now = JSON.stringify([g.purse,g.bag,g.shop.cards,g.shop.sale,g.juice,g.extra])
    if (now===asked) return pin()
    const run = think(g), mine = ++turn
    asked = now
    best = -1
    setTimeout(function next() {
      if (mine!==turn || g.state!=='shop') return
      const {done,value} = run.next()
      if (!done) return void setTimeout(next,12)
      best = value
      pin(true)
    },80)
  }
  function pin(soft) {
    const card = root.querySelectorAll('.phase-store>.phase-goods>article')[best]
    if (!card) return
    const tip = t('Bringt dir gerade am meisten','Helps you most right now')
    card.insertAdjacentHTML('afterbegin',`<i class="phase-star" role="img" aria-label="${tip}" title="${tip}">${star}</i>`)
    if (soft && !g.calm) card.firstChild.animate([{opacity:0,transform:'scale(.5) rotate(-40deg)'},{opacity:1,transform:'none'}],{duration:600,easing:'cubic-bezier(.2,.8,.2,1)'})
  }

  function show(focus) {
    note = (note+news()).trim()
    const more = g.state==='shop' && g.wide===1
    if (more) { g.wide = 2; note = (note+' '+(g.woken ? t('Du bekommst einen achten Platz.','You get an eighth place.') : t('Alles auf +5: Du bekommst einen achten Platz.','Everything at +5: you get an eighth place.'))).trim() }
    const top = root.scrollTop
    root.innerHTML = g.state==='prize' ? prize() : waking ? rouse() : shop()
    shown = -1
    if (waking) {
      const still = g.calm || matchMedia('(prefers-reduced-motion:reduce)').matches
      play(root,[...root.querySelectorAll('canvas[data-form]')].map(o => stage(o,{hero:g.kit.id,wave:g.wave,awake:[g.bag[picked].id,o.dataset.form],calm:still})),still)
      root.scrollTop = 0
      return root.querySelector('h2').focus({preventScroll:true})
    }
    steady()
    grown()
    root.scrollTop = focus==='start' ? 0 : top
    if (g.state==='shop') advise()
    // The new place and new lightning come softly
    if (more && !g.calm) root.querySelector('.phase-own .phase-slots>:last-child').animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}],{duration:1100,easing:'cubic-bezier(.2,.8,.2,1)'})
    if (!g.calm) g.bag.forEach((b, at) => { if (inside([b]).some(b => fresh.includes(b.id))) root.querySelectorAll('.phase-own .phase-bolts,.phase-give .phase-bolts').forEach(o => { if (o.parentElement.dataset.at===String(at)) o.animate([{opacity:0},{opacity:1}],{duration:900,easing:'ease-out'}) }) })
    fresh = []
    // The button that was pressed is new now. Stay on it if it still works.
    const same = wanted && root.querySelector(wanted)
    ;(focus!=='start' && same && !same.disabled ? same : root.querySelector('h2')).focus({preventScroll:true})
  }

  function close() {
    turn++
    root.onclick = root.onpointerover = root.onpointerleave = root.onfocusin = null
    done()
  }
  const cardOf = e => [...root.querySelectorAll(':is(.phase-store,.phase-prize)>.phase-goods>article')].indexOf(e.target.closest?.('article'))
  const hovers = () => g.state==='prize' || g.state==='shop' && !narrow.matches
  root.onpointerover = e => { if (e.pointerType==='mouse' && hovers()) compare(cardOf(e)) }
  root.onpointerleave = e => { if (e.pointerType==='mouse' && hovers()) compare(-1) }
  root.onfocusin = e => { if (e.target.matches(':focus-visible') && hovers()) compare(cardOf(e)) }
  root.onclick = e => {
    const b = e.target.closest('button')
    if (!b) { // a tap on a card shows what it would change
      const at = cardOf(e)
      if (at>=0) compare(shown===at && narrow.matches ? -1 : at)
      return
    }
    if (b.disabled) return
    const what = b.dataset.do, id = b.dataset.at, at = Number(id)
    wanted = `[data-do="${what}"]`+(id===undefined ? '' : `[data-at="${id}"]`)
    const before = g.bag.map(x => x.id), called = g.bag[at] && title(g.bag[at])
    if (what==='take' || what==='give') {
      if (what==='take') picked = at
      const id = g.prize[picked]
      if (what==='take' && full(g,id)) { sound('roll'); return show() }
      if (!take(g,id,what==='give' ? at : -1)) return
      note = t(`${name(id)} gehört dir.`,`${name(id)} is yours.`)
      picked = -1
      sound('prize')
      return g.state==='shop' ? show('start') : close()
    }
    if (what==='skip') {
      skip(g)
      picked = -1
      return show('start')
    }
    if (what==='buy') {
      const {id} = g.shop.cards[at]
      tall[at] = b.closest('article').offsetHeight
      if (!buy(g,at)) return
      const used = [...new Set(before.filter(x => !g.bag.some(y => y.id===x)))]
      note = t(`${name(id)} gekauft.`,`${name(id)} bought.`)
      if (used.length) note += ' '+t(`${used.map(name).join(' und ')} ${used.length>1 ? 'stecken' : 'steckt'} jetzt darin.`,`${used.map(name).join(' and ')} ${used.length>1 ? 'are' : 'is'} part of it now.`)
      picked = -1
      sound('buy')
    } else if (what==='sell') {
      if (!sell(g,at)) return
      note = t(`${called} verkauft.`,`${called} sold.`)
      picked = -1
      sound('sell')
    } else if (what==='upgrade') {
      if (!upgrade(g,at)) return
      note = g.wide===1 ? '' : t(`${called} ist jetzt +${g.bag[at].up}`,`${called} is now +${g.bag[at].up}`)+(canWake(g,at) ? t(' und kann erwachen.',' and can wake up.') : '.')
      sound('prize')
    } else if (what==='rouse' || what==='sleep') {
      waking = what==='rouse'
      note = ''
      wanted = '[data-do=rouse]'
      sound('roll')
    } else if (what==='wake') {
      if (!wake(g,picked,id)) return
      waking = false
      note = t(`${title(g.bag[picked])} ist erwacht.`,`${title(g.bag[picked])} has woken up.`)
      sound('prize')
    } else if (what==='pick') picked = picked===at ? -1 : at
    else if (what==='drink') {
      if (!drink(g,id)) return
      if (id!=='wertesplitter') note = t(`${name(id)} getrunken.`,`${name(id)} used.`)
      sound('buy')
    } else if (what==='choose') {
      const s = g.shop.shard[at]
      if (!choose(g,at)) return
      note = plus({[s.k]:s.n})+'.'
      sound('buy')
    } else if (what==='roll') {
      if (!roll(g)) return
      note = ''
      sound('roll')
    } else if (what==='undo') {
      if (!undo(g)) return
      note = ''
      picked = -1
      sound('sell')
    } else if (what==='swap') {
      const next = swap(g,at)
      if (!next) { note = t('Dafür gibt es gerade nichts Gleichwertiges.','There is nothing of the same price right now.'); return show() }
      note = t(`${name(before[at])} gegen ${name(next)} getauscht.`,`Swapped ${name(before[at])} for ${name(next)}.`)
      sound('roll')
    } else if (what==='again') {
      if (!again(g,at)) return
      sound('roll')
    } else if (what==='next') {
      leave(g)
      return close()
    }
    show()
    if (what==='pick' && picked>=0) root.querySelector('aside').scrollIntoView({block:'nearest'})
  }

  if (g.state==='prize') { if (!g.prize) openPrize(g) }
  else if (!g.shop) openShop(g)
  if (g.shop?.news?.length) note = g.shop.news.splice(0).map(n => t(n.de,n.en)).join(' ')
  if (g.shop?.anvil) { note = t(`Amboss: ${name(g.shop.anvil)} ist besser geworden.`,`Anvil: ${name(g.shop.anvil)} got better.`); g.shop.anvil = '' }
  show('start')
}

Object.assign($out,{standOf,shelves})
})
define('phase-shift/volume.js',($need, $out) => {
// How loud the sounds of the game are
const key = 'phase-shift.volume', bars = 20, step = 100/bars
const kept = () => window.localStorage

function load(storage = kept) {
  const v = {n:100,off:false}
  try {
    // Before, PurpleOS kept it for the game, and before that the sounds could only be on or off
    const box = storage(), old = JSON.parse(box.getItem(key)) ?? JSON.parse(box.getItem('purpleos.volume'))?.game
    if (!old) v.off = box.getItem('phase-shift.sound')==='off'
    else {
      if (old.n>0 && old.n<=100) v.n = Math.ceil(old.n/step)*step
      v.off = old.off===true
    }
  } catch {
    // Without storage it starts loud
  }
  return v
}
const values = load(), ears = new Set()

const level = () => values.off ? 0 : values.n
// From 0 to 1. Ears hear steps, not sums: in the middle of the slider it should sound half as loud.
const strength = () => (level()/100)**2
function hear(tell, signal) {
  ears.add(tell)
  signal?.addEventListener('abort',() => ears.delete(tell))
}
function setLevel(n) {
  n = Math.max(0,Math.min(100,n))
  if (n===level()) return
  values.off = !n
  if (n) values.n = n
  try { kept().setItem(key,JSON.stringify(values)) } catch {}
  for (const tell of ears) tell()
}
// Silent and back to where it was. A slider that was pulled down to nothing comes back quietly.
const toggle = () => setLevel(level() ? 0 : Math.max(values.n,25))

// A speaker with as many waves as it is loud
const horn = '<svg class="volume-horn" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9.5q1.8 2.5 0 5"/><path d="M18.2 7q3.6 5 0 10"/><path d="M16 9.5l5 5m0-5-5 5"/></svg>'
const loud = n => Math.ceil(n/50)

const words = {de:['Spiel','stumm','Lautstärke'],en:['Game','muted','Volume']}
// The bars grow like on an old television. A real slider lies on top for keys and screen readers.
function slider(lang) {
  const n = level(), [name,mute,all] = words[lang==='en' ? 'en' : 'de']
  return `<div class="volume" data-loud="${loud(n)}"><button type="button" aria-pressed="${!n}" aria-label="${name} ${mute}">${horn}</button>
    <span class="volume-bars"><svg aria-hidden="true" viewBox="0 0 ${bars*8-3} 26" preserveAspectRatio="none">${Array.from({length:bars},(_, i) => `<rect x="${i*8}" y="${20-i}" width="5" height="${6+i}" ${i*step<n ? 'data-on' : ''}/>`).join('')}</svg>
    <input type="range" min="0" max="100" step="${step}" value="${n}" aria-label="${all}: ${name}"></span><output>${n}</output></div>`
}

// Makes all sliders work that are in root now or later. done: you let go of one.
function wire(root, {signal, done = () => {}} = {}) {
  const box = e => e.target.closest?.('.volume')
  let held = null
  const drag = e => {
    const r = held.getBoundingClientRect()
    setLevel(Math.ceil((e.clientX-r.left-2)/r.width*bars)*step)
  }
  const on = (type, act) => root.addEventListener(type,act,{signal})
  // Safari only moves a slider by its knob, and here the knob is not visible. So the bars do it themselves.
  on('pointerdown',e => {
    if (e.button || !e.target.closest?.('.volume-bars')) return
    held = e.target.closest('.volume-bars')
    held.setPointerCapture(e.pointerId)
    drag(e)
  })
  on('pointermove',e => { if (held?.hasPointerCapture(e.pointerId)) drag(e) })
  on('lostpointercapture',() => {
    if (!held) return
    held = null
    done()
  })
  on('input',e => { if (box(e)) setLevel(Number(e.target.value)) })
  on('change',e => { if (box(e)) done() })
  on('click',e => {
    if (!box(e) || !e.target.closest('button')) return
    toggle()
    done()
  })
  hear(() => {
    const n = level()
    for (const o of root.querySelectorAll('.volume')) {
      o.dataset.loud = loud(n)
      o.querySelector('button').setAttribute('aria-pressed',!n)
      o.querySelector('input').value = o.querySelector('output').textContent = n
      o.querySelectorAll('rect').forEach((r, i) => r.toggleAttribute('data-on',i*step<n))
    }
  },signal)
}
// A short tone of the game, so that you hear how loud it is now
const sample = async () => (await Promise.resolve().then(() => $need('rules/noise.js'))).sample('wave')

Object.assign($out,{load,level,strength,hear,setLevel,toggle,horn,loud,slider,wire,sample})
})
define('rules/noise.js',($need, $out) => {
// Takes the place of sounds.js: Godot plays them. They are the same ones, see make/sounds.mjs.
let level,strength; $need('phase-shift/volume.js',m => { level = m.level; strength = m.strength })
let world; $need('rules/page.js',m => { world = m.world })

const wake = () => { world.orders.push(['wake']) }
const quiet = () => { world.orders.push(['quiet']) }
const play = name => { if (level()) world.orders.push(['sound',name]) }
const sample = name => { if (level()) world.orders.push(['sample',name]) }
const loudness = strength

Object.assign($out,{wake,quiet,play,sample,loudness})
})
define('phase-shift/practice.js',($need, $out) => {
// The practice yard: every figure, every item and every combo against dummies, as often as you like. It is
// the real game, only that no waves come and nothing you do there counts.
//
// plan: what you have put together: {hero, level, bag:[{id, up, form}], talents:[an id for every step, or nothing], ult:0 or 1, fight}
let combos; $need('phase-shift/combos.js',m => { combos = m.combos })
let newGame,tune; $need('phase-shift/game.js',m => { newGame = m.newGame; tune = m.tune })
let need; $need('phase-shift/levels.js',m => { need = m.need })
let angle; $need('phase-shift/math.js',m => { angle = m.angle })
let put,top; $need('phase-shift/shop.js',m => { put = m.put; top = m.top })
let talentOf; $need('phase-shift/talents.js',m => { talentOf = m.talentOf })

const newPlan = hero => ({hero,level:11,bag:[],talents:[],ult:0,fight:false})
function change(plan, hero) {
  if (plan.hero===hero) return
  plan.hero = hero
  plan.ult = 0
  plan.talents = plan.talents.map(id => talentOf[id]?.who ? undefined : id) // what only the other figure can do
}
// The wave in which you reach a level
const waveOf = level => Math.max(1,Math.ceil(need(level)-1e-9))
const all = new Set(combos.map(c => c.id)) // none of them is a surprise here

// The game with everything from the plan
function build(plan, {width = 960, height = 570, random = Math.random, mastered = false, moon = 2} = {}) {
  const g = newGame(width,height,random,{hero:plan.hero,practice:waveOf(plan.level),known:all,mastered,moon})
  for (const {id,up,form} of plan.bag) {
    const places = g.bag.length, b = put(g,id)
    if (g.bag.length>places) b.up = up // in a backpack it is as strong as the backpack
    const at = g.bag.find(x => x===b || x.mate===b)
    if (form && at.up>=top && !g.woken) { at.live = {form}; g.woken = id }
  }
  g.talents = plan.talents.filter(Boolean).map(id => ({id}))
  g.equip(plan.ult ?? 0)
  g.refresh()
  g.hero.hp = g.hero.max
  return g
}

// Where everyone stands, as a share of the field: the big dummy on one side, the small ones on the other
const post = [.8,.5], row = [[.3,.24],[.24,.44],[.36,.45],[.31,.8],[.53,.15],[.6,.84]], stones = [[.46,.76,30],[.67,.22,34]]

// The dummies. Whoever falls comes back, and when all small ones are down the next round starts like a new wave.
function yard(g, fight = false) {
  const {harm} = g, flat = g.width>g.height, at = ([x,y]) => flat ? {x:x*g.width,y:y*g.height} : {x:(1-y)*g.width,y:(1-x)*g.height}
  let small = [], big = null, gone = 0, rest = 0, shot = 1.5, blow = 3, sum = 0, from = 0, last = -9
  g.harm = (o, n, kind, crit) => {
    const done = harm(o,n,kind,crit)
    if (done>0) {
      if (g.time-last>2.5) { sum = 0; from = g.time } // a new fight after a break
      sum += done
      last = g.time
    }
    return done
  }
  function round() {
    g.clock = 0
    g.clean = true
    for (const [b,on] of g.on) on.wave?.(g,b)
    small = row.map(p => g.call('dummy',at(p))) // with as much life as a normal enemy of this wave
  }
  g.rocks = stones.map(p => ({...at(p),r:p[2],turn:g.random()}))
  round()
  return {
    // Damage per second in this fight, or in the last one
    rate:() => sum/Math.max(1,last-from),
    step(dt) {
      if (!(big?.hp>0) && (gone -= dt)<=0) {
        // As much life as a boss of this wave. It is one for every item, only that it has no second phase.
        big = g.call('dummy',{...at(post),life:tune.boss(g.wave),extra:{boss:true,phase:1,r:38}})
        gone = 1.4
      }
      if (!small.some(o => o.hp>0)) {
        if (!rest) { rest = 1.1; for (const [b,on] of g.on) on.clear?.(g,b) }
        else if ((rest -= dt)<=0) { rest = 0; round() }
      }
      if (!fight) return
      if ((shot -= dt)<=0) {
        shot = .9
        const o = g.pick(small.filter(o => g.ready(o) && !(o.stun>0)))
        if (o) g.fire({o,x:o.x,y:o.y,a:angle(o,g.hero),speed:220,hit:.6})
      }
      if ((blow -= dt)<=0) {
        blow = 4
        if (big && g.ready(big)) g.warn({o:big,tx:g.hero.x,ty:g.hero.y,r:70,end:1,hit:1.1})
      }
    }
  }
}

Object.assign($out,{newPlan,change,waveOf,build,yard})
})
define('phase-shift/practice-view.js',($need, $out) => {
// The page of the practice yard: your figure with everything it carries, and next to it all there is to pick from.
let formOf,offers; $need('phase-shift/awake.js',m => { formOf = m.formOf; offers = m.offers })
let tints; $need('phase-shift/bolts.js',m => { tints = m.tints })
let groups; $need('phase-shift/book-view.js',m => { groups = m.groups })
let combos,fitting,force,inside,placesOf; $need('phase-shift/combos.js',m => { combos = m.combos; fitting = m.fitting; force = m.force; inside = m.inside; placesOf = m.placesOf })
let figure; $need('phase-shift/figures.js',m => { figure = m.figure })
let heroOf,heroes; $need('phase-shift/heroes.js',m => { heroOf = m.heroOf; heroes = m.heroes })
let byId,items; $need('phase-shift/items.js',m => { byId = m.byId; items = m.items })
let highest; $need('phase-shift/levels.js',m => { highest = m.highest })
let build,change; $need('phase-shift/practice.js',m => { build = m.build; change = m.change })
let canUpgrade,fits,full,places,top; $need('phase-shift/shop.js',m => { canUpgrade = m.canUpgrade; fits = m.fits; full = m.full; places = m.places; top = m.top })
let enter,ring; $need('phase-shift/stage.js',m => { enter = m.enter; ring = m.ring })
let stepName,talentAt,talents; $need('phase-shift/talents.js',m => { stepName = m.stepName; talentAt = m.talentAt; talents = m.talents })
let ultAt; $need('phase-shift/levels.js',m => { ultAt = m.ultAt })
let image,picture,sheet,shot,speaker,symbol,yields; $need('phase-shift/view.js',m => { image = m.image; picture = m.picture; sheet = m.sheet; shot = m.shot; speaker = m.speaker; symbol = m.symbol; yields = m.yields })

// plan: what you have put together, see practice.js. It stays as it is until you change it.
// go: into the yard · done: back to the menu
function openBench(root, profile, {t, lang, number, plan, go, done}) {
  const talk = speaker(t,number), {name} = talk, calm = matchMedia('(prefers-reduced-motion:reduce)').matches
  const names = Object.fromEntries(items.map(i => [i.id,name(i.id).toLocaleLowerCase(lang)]))
  const hidden = i => i.secret && !profile.file.items.has(i.id) // nobody has told you about this one yet
  let page = plan.seen?.page ?? 'items', picked = '', over = '', note = '', g, knots = [] // over: what the mouse is on
  const pair = c => `<span class="phase-pair">${c.need.map(id => image(id,name(id))).join('<i>+</i>')}</span>`
  const dial = (what, text, low, high) => `<div class="phase-dial"><button data-do="${what}" data-by="-1" ${low ? 'disabled' : ''} aria-label="${text} \u2212">\u2212</button><b>${text}</b><button data-do="${what}" data-by="1" ${high ? 'disabled' : ''} aria-label="${text} +">+</button></div>`

  root.innerHTML = `<div class="phase-book phase-yard"><header><h2 id="phase-title" tabindex="-1">${t('Übungsplatz','Practice yard')}</h2>
      <nav><button data-do="page" data-at="items">Items</button><button data-do="page" data-at="q">${t('Q und Ult','Q and ult')}</button></nav>
      <input type="search" placeholder="${t('Suchen','Search')}" aria-label="${t('Item suchen','Search for an item')}" autocomplete="off" spellcheck="false">
      <button data-do="close">${t('Schließen','Close')}</button><button class="phase-start" data-do="go">${t('Los','Go')} →</button></header>
    <section><div class="phase-doll"><div class="phase-stand"></div><button data-do="clear" aria-label="${t('Alles zurücklegen','Put everything back')}" title="${t('Alles zurücklegen','Put everything back')}">${symbol('again')}</button></div><div class="phase-ties"></div>
      <div class="phase-row" role="group" aria-label="${t('Figur','Figure')}">${heroes.map(h => `<button data-do="hero" data-at="${h.id}" aria-label="${t(h.de,h.en)}">${figure('hero:'+h.id)}</button>`).join('')}</div>
      <div class="phase-tune"><span></span><label><input type="checkbox" data-do="fight" ${plan.fight ? 'checked' : ''}>${t('Puppen wehren sich','Dummies fight back')}</label></div>
      <dl class="phase-stats" aria-label="${t('Deine Werte','Your values')}"></dl></section>
    <div class="phase-list"></div><aside aria-live="polite"></aside></div>`
  const find = s => root.querySelector(s), stand = find('.phase-stand'), list = find('.phase-list'), aside = find('aside'), field = find('input[type=search]')

  // --- What there is ------------------------------------------------------------------------------------

  const tile = i => hidden(i) ? `<button disabled aria-label="${t('Unbekannt','Unknown')}"><b class="phase-blank" aria-hidden="true">?</b></button>`
    : `<button data-do="item" data-at="${i.id}" class="${i.k}" aria-label="${name(i.id)}"><img src="${picture(i.id)}" width="224" height="224" alt="" loading="lazy" draggable="false"></button>`
  function fill() {
    list.innerHTML = page==='items' ? groups.map(([k,de,en]) => `<div><h3>${t(de,en)}</h3><div class="phase-tiles">${items.filter(i => i.k===k).map(tile).join('')}</div></div>`).join('')
      : ultRow()+stepName.map(([de,en], step) => `<h3>${t(de,en)} <small>${t('ab','from')} Level ${talentAt[step]}</small></h3><ul>${talents.filter(x => x.step===step+1 && [plan.hero,''].includes(x.who)).sort((a, b) => !a.who-!b.who)
        .map(x => `<li><button data-do="talent" data-at="${x.id}" data-step="${step}"><b>${t(x.de,x.en)}</b><span>${talk.say(t(x.text.de,x.text.en))}</span></button></li>`).join('')}</ul>`).join('')
    field.hidden = page!=='items'
    list.scrollTop = 0
    for (const o of root.querySelectorAll('nav button')) o.setAttribute('aria-pressed',o.dataset.at===page)
    sift()
  }
  const ultRow = () => `<h3>Ult <small>${t('ab','from')} Level ${ultAt[0]}</small></h3><ul>${[heroOf[plan.hero].ult,heroOf[plan.hero].other]
    .map((u, i) => `<li><button data-do="ult" data-at="${i}"><b>${t(u.de,u.en)}</b><span>${talk.say(t(u.tde,u.ten))}</span></button></li>`).join('')}</ul>`
  function sift() { // only what fits to the words you are looking for
    if (page!=='items') return
    const words = field.value.trim().toLocaleLowerCase(lang)
    for (const box of list.children) {
      for (const o of box.querySelectorAll('button')) o.hidden = !!words && !names[o.dataset.at]?.includes(words)
      box.hidden = !box.querySelector('button:not([hidden])')
    }
  }

  // --- What you have ------------------------------------------------------------------------------------

  const own = id => plan.bag.find(b => b.id===id)
  function show() {
    g = build(plan,{mastered:profile.open('ult:'+plan.hero)})
    const tint = tints(g), mine = inside(g.bag).map(b => b.id), near = new Set() // near: with one of these you get a combo
    knots = [...g.pairs].sort((a, b) => b.k-a.k).map(c => ({id:c.id,link:c,c:tint(c),k:force(c),at:placesOf(g.bag,c)}))
    for (const c of combos) { const left = c.need.filter(id => !mine.includes(id)); if (left.length===1 && c.need.length>1) near.add(left[0]) }
    stand.querySelector('.phase-ring')?.remove()
    enter(stand,plan.hero,{calm})
    ring(stand,g.bag.map(b => ({k:byId[b.id].k,inner:shot(b)})),g.bag.map(talk.title),places(g),knots)
    find('.phase-ties').innerHTML = knots.map(({link,c}) => `<button data-do="tie" data-at="${link.id}" style="--tie:${c}">${symbol('bolt')}${t(link.de,link.en)}</button>`).join('')
    find('.phase-tune>span').innerHTML = dial('level',`Level ${plan.level}`,plan.level<2,plan.level>=highest)
    find('[data-do=clear]').hidden = !plan.bag.length && !plan.talents.some(Boolean)
    find('.phase-stats').innerHTML = sheet(g,t,number,true)
    for (const o of root.querySelectorAll('[data-do=hero]')) o.setAttribute('aria-pressed',o.dataset.at===plan.hero)
    for (const o of list.querySelectorAll('[data-do=item]')) { o.setAttribute('aria-pressed',!!own(o.dataset.at)); o.toggleAttribute('data-near',near.has(o.dataset.at)) }
    for (const o of list.querySelectorAll('[data-do=ult]')) o.setAttribute('aria-pressed',+o.dataset.at===(plan.ult ?? 0))
    for (const o of list.querySelectorAll('[data-do=talent]')) o.setAttribute('aria-pressed',plan.talents.includes(o.dataset.at))
    tell()
  }

  // --- What it does ---------------------------------------------------------------------------------------

  // The combos of an item. The ones you have found are complete, with a tap you get everything they need.
  function mates(id) {
    const on = c => g.pairs.includes(c), all = fitting(id), open = all.filter(c => on(c) || profile.file.combos.has(c.id)).sort((a, b) => on(b)-on(a) || b.k-a.k), left = all.length-open.length
    return `${open.length ? `<ul>${open.map(c => `<li><button data-do="combo" data-at="${c.id}" aria-pressed="${on(c)}"><b>${t(c.de,c.en)}</b>${pair(c)}<span>${talk.say(t(c.text.de,c.text.en))}</span></button></li>`).join('')}</ul>` : ''}
      ${left ? `<p class="phase-left-over">${symbol('bolt')}${left===1 ? t('Noch eine Kombo zu entdecken','One combo left to discover') : t(`Noch ${left} Kombos zu entdecken`,`${left} combos left to discover`)}</p>` : ''}`
  }
  function tell() {
    const at = over || picked, knot = knots.find(k => 'tie:'+k.id===at), i = byId[at], b = own(at)
    const place = g.bag.findIndex(x => x.id===at && !x.mate), {up = 0} = b ?? {}
    for (const o of root.querySelectorAll('.phase-ring [data-item]')) o.toggleAttribute('data-on',knot ? knot.at.includes(+o.dataset.item) : !!b && inside([g.bag[o.dataset.item]]).some(x => x.id===at))
    aside.hidden = page==='q' && !i && !knot
    aside.innerHTML = i ? `<div class="phase-goods"><article class="${i.k}">${image(i.id)}<div><h3>${name(i.id)}</h3><p class="phase-values">${talk.pieces(yields(b ?? {id:i.id}))}</p></div><p>${talk.about(i,b) || t('Teil für größere Items.','Part of bigger items.')}</p></article></div>
        ${note ? `<p class="phase-full" role="status">${note}</p>` : ''}
        ${b ? `<div class="phase-tune">${canUpgrade(g,place) || up ? dial('up',`+${up}`,!up,up>=top) : ''}<button data-do="item" data-at="${i.id}">${t('Zurücklegen','Put back')}</button></div>${up>=top ? `<ul>${offers(g.bag.find(x => inside([x]).some(x => x.id===at))).map(id => `<li><button data-do="form" data-at="${id}" aria-pressed="${b.form===id}"><b>${t('Erwacht','Awake')}: ${t(formOf[id].de,formOf[id].en)}</b><span>${talk.say(t(formOf[id].text.de,formOf[id].text.en))}</span></button></li>`).join('')}</ul>` : ''}` : ''}${mates(i.id)}`
      : knot ? `<h3>${t(knot.link.de,knot.link.en)}</h3>${pair(knot.link)}<p>${talk.say(t(knot.link.text.de,knot.link.text.en))}</p>`
      : `<p>${t('Tippe auf Items, um sie mitzunehmen. Ein Blitz zeigt, womit eine Kombo entsteht.','Tap items to take them with you. A bolt shows what would make a combo.')}</p>`
  }
  // Why there is no room for something, or nothing
  const why = id => full(g,id) ? t('Kein Platz frei','No free place') : fits(g,byId[id]) ? '' : byId[id].boot ? t('Du trägst schon Schuhe','You already wear boots') : t('Alle fünf Tasten sind belegt','All five keys are taken')
  function add(id) {
    if (own(id)) return true
    note = why(id)
    if (note) return false
    plan.bag.push({id,up:0})
    g = build(plan)
    return true
  }

  const acts = {
    page(at) { page = at; picked = ''; fill(); show() },
    hero(at) {
      change(plan,at)
      if (page==='q') fill()
      show()
    },
    level(_, by) { plan.level = Math.min(highest,Math.max(1,plan.level+by)); show() },
    up(_, by) { const b = own(picked); if (b) b.up = Math.min(top,Math.max(0,b.up+by)); if (b?.up<top) delete b.form; show() },
    form(at) { const b = own(picked), on = b.form===at; for (const x of plan.bag) delete x.form; if (!on) b.form = at; show() },
    ult(at) { plan.ult = +at; show() },
    clear() { plan.bag = []; plan.talents = []; plan.ult = 0; picked = ''; show() },
    item(at) { picked = at; if (own(at)) plan.bag = plan.bag.filter(b => b.id!==at); else add(at); show() },
    tie(at) { picked = 'tie:'+at; tell() },
    combo(at) { for (const id of combos.find(c => c.id===at).need) if (!add(id)) break; show() },
    talent(at, _, step) { plan.talents[step] = plan.talents[step]===at ? undefined : at; show() },
    close() { leave(); done() },
    go() { leave(); go() }
  }
  function leave() {
    plan.seen = {page,list:list.scrollTop,all:root.scrollTop} // next time you go on where you were
    root.onclick = root.onchange = root.oninput = root.onpointerover = root.onpointerout = null
    root.replaceChildren()
  }
  root.onclick = e => {
    const b = e.target.closest('button'), {item} = b?.dataset ?? {}
    if (!b) return
    note = over = ''
    if (item) { picked = g.bag[item].id; return tell() } // on the ring
    const {do:what,at,by,step} = b.dataset, focus = b.closest('aside,.phase-tune') && `[data-do="${what}"]${by ? `[data-by="${by}"]` : at ? `[data-at="${at}"]` : ''}`
    acts[what]?.(at,Number(by),Number(step))
    if (focus && !b.isConnected) root.querySelector(focus+':not(:disabled)')?.focus({preventScroll:true})
  }
  root.onchange = e => { if (e.target.dataset.do==='fight') plan.fight = e.target.checked }
  root.oninput = e => { if (e.target===field) sift() }
  // With a mouse it is enough to point at something to read about it
  const on = e => e.pointerType==='mouse' ? e.target.closest?.('.phase-tiles [data-do=item]')?.dataset.at ?? '' : ''
  root.onpointerover = e => { const at = on(e); if (at && at!==over) { over = at; note = ''; tell() } }
  root.onpointerout = e => { if (on(e) && !e.relatedTarget?.closest?.('.phase-tiles [data-do=item]')) { over = ''; tell() } }
  fill()
  show()
  list.scrollTop = plan.seen?.list ?? 0
  root.scrollTop = plan.seen?.all ?? 0
  find('h2').focus({preventScroll:true})
}

Object.assign($out,{openBench})
})
define('phase-shift/index.js',($need, $out) => {
// Phase Shift: the page around the game. It shows what game.js does, plays the sounds and listens
// to mouse, keys and fingers. openArena opens it.
let boltsOf,bonds,tints; $need('phase-shift/bolts.js',m => { boltsOf = m.boltsOf; bonds = m.bonds; tints = m.tints })
let openBook; $need('phase-shift/book-view.js',m => { openBook = m.openBook })
let placeOf; $need('phase-shift/places.js',m => { placeOf = m.placeOf })
let choice,ultimate; $need('phase-shift/talent-view.js',m => { choice = m.choice; ultimate = m.ultimate })
let furnace; $need('phase-shift/melt-view.js',m => { furnace = m.furnace })
let talentAt,talentOf; $need('phase-shift/talents.js',m => { talentAt = m.talentAt; talentOf = m.talentOf })
let entrance,lastHit,strip; $need('phase-shift/cinema.js',m => { entrance = m.entrance; lastHit = m.lastHit; strip = m.strip })
let force,inside,placesOf; $need('phase-shift/combos.js',m => { force = m.force; inside = m.inside; placesOf = m.placesOf })
let deeds; $need('phase-shift/ledger.js',m => { deeds = m.deeds })
let draw,prepare; $need('rules/picture.js',m => { draw = m.draw; prepare = m.prepare })
let figure; $need('phase-shift/figures.js',m => { figure = m.figure })
let outdated; $need('rules/still.js',m => { outdated = m.outdated })
let kinds; $need('phase-shift/foes.js',m => { kinds = m.kinds })
let finale,newGame,rank,tiers; $need('phase-shift/game.js',m => { finale = m.finale; newGame = m.newGame; rank = m.rank; tiers = m.tiers })
let heroes,heroOf; $need('phase-shift/heroes.js',m => { heroes = m.heroes; heroOf = m.heroOf })
let ink; $need('phase-shift/ink.js',m => { ink = m.ink })
let bar; $need('phase-shift/life.js',m => { bar = m.bar })
let byId; $need('phase-shift/items.js',m => { byId = m.byId })
let mastery,share,ultAt; $need('phase-shift/levels.js',m => { mastery = m.mastery; share = m.share; ultAt = m.ultAt })
let chart,parlour; $need('phase-shift/map-view.js',m => { chart = m.chart; parlour = m.parlour })
let moons,moonSign; $need('phase-shift/moons.js',m => { moons = m.moons; moonSign = m.moonSign })
let openFile; $need('phase-shift/profile.js',m => { openFile = m.openFile })
let emblem; $need('phase-shift/ranks.js',m => { emblem = m.emblem })
let lookBack; $need('phase-shift/recap.js',m => { lookBack = m.lookBack })
let crest,enter,ring,runOut,tape; $need('phase-shift/stage.js',m => { crest = m.crest; enter = m.enter; ring = m.ring; runOut = m.runOut; tape = m.tape })
let rooms; $need('phase-shift/rooms.js',m => { rooms = m })
let clamp; $need('phase-shift/math.js',m => { clamp = m.clamp })
let meltAt,places,slots,toolKeys,top; $need('phase-shift/shop.js',m => { meltAt = m.meltAt; places = m.places; slots = m.slots; toolKeys = m.toolKeys; top = m.top })
let shelves,standOf; $need('phase-shift/shop-view.js',m => { shelves = m.shelves; standOf = m.standOf })
let sound,quiet,wake; $need('rules/noise.js',m => { sound = m.play; quiet = m.quiet; wake = m.wake })
let lockOf,other,task,title; $need('phase-shift/unlocks.js',m => { lockOf = m.lockOf; other = m.other; task = m.task; title = m.title })
let picture,sheet,shot,speaker,symbol,yields; $need('phase-shift/view.js',m => { picture = m.picture; sheet = m.sheet; shot = m.shot; speaker = m.speaker; symbol = m.symbol; yields = m.yields })
let build,change,newPlan,yard; $need('phase-shift/practice.js',m => { build = m.build; change = m.change; newPlan = m.newPlan; yard = m.yard })
let openBench; $need('phase-shift/practice-view.js',m => { openBench = m.openBench })
let sample,slider,wire; $need('phase-shift/volume.js',m => { sample = m.sample; slider = m.slider; wire = m.wire })

// Three numbers. Points count differently since there
// is a shop, so the numbers of the first version stay untouched under their old name.
function scoreBook(storage = () => window.localStorage) {
  const name = 'phase-shift.scores.v2', valid = n => Number.isSafeInteger(n) && n>=0
  let row = {last:null,best:0,wave:0}
  function read() {
    try {
      const old = JSON.parse(storage().getItem(name))
      if (valid(old?.last) && valid(old.best)) row = {last:old.last,best:Math.max(row.best,old.best,old.last),wave:Math.max(row.wave,valid(old.wave) ? old.wave : 0)}
    } catch {
      // Private browsing or a damaged record must not stop a run.
    }
    return {...row}
  }
  function save(points, wave = 0) {
    if (!valid(points)) return
    read()
    row = {last:points,best:Math.max(row.best,points),wave:Math.max(row.wave,wave)}
    try {
      storage().setItem(name,JSON.stringify(row))
    } catch {
      // They stay in memory when the browser does not want to write.
    }
  }
  return {read,save}
}

const step = 1/120

function openArena(lang) {
  if (document.querySelector('#phase')) return // already open, for example after two quick clicks
  const t = (de, en) => lang==='en' ? en : de
  const number = n => Math.round(n).toLocaleString(t('de-DE','en-GB'))
  const touch = matchMedia('(pointer:coarse)').matches
  const still = matchMedia('(prefers-reduced-motion:reduce)')
  const root = document.createElement('section')
  root.id = 'phase'
  root.tabIndex = -1
  const skills = {q:'Skillshot',d:'Flash'}
  root.innerHTML = `
  <div class="phase-wrap">
    <div class="phase-head">
      <b>PHASE <em>SHIFT</em></b><span data-hud="wave"></span>
      <span class="phase-pace"><small>Tempo</small><i><u></u></i><small data-hud="pace"></small></span>
      <span class="phase-rank"></span><strong data-hud="score"></strong><button data-act="pause" aria-label="Pause">Ⅱ</button>
    </div>
    <div class="phase-field"><div class="phase-ground"></div><canvas aria-label="Phase Shift"></canvas><p class="phase-note" role="status"></p>
      <div class="phase-film" aria-live="polite"><i></i><i></i><p><small></small><b></b><em></em></p></div><div class="phase-strip" aria-hidden="true"></div></div>
    <div class="phase-foot">
      <div class="phase-life"><p><b data-hud="level"></b><span data-hud="life"></span></p><canvas aria-hidden="true"></canvas></div>
      <div class="phase-bag" aria-hidden="true">${'<span></span>'.repeat(slots+1)}</div>
      <div class="phase-keys">${['q','d',...toolKeys,'r'].map(k => `<button data-skill="${k}" ${toolKeys.includes(k) ? 'data-tool' : ''} aria-label="${k.toUpperCase()} ${skills[k] ?? ''}" ${skills[k] ? '' : 'hidden'}><kbd>${k.toUpperCase()}</kbd><i></i><span></span>${k==='r' ? `<em>${ultAt.map(() => '<b></b>').join('')}</em>` : ''}</button>`).join('')}</div>
    </div>
  </div>
  <svg class="phase-pointer" hidden aria-hidden="true" viewBox="0 0 24 24" width="24" height="24">
    <path d="M2 2 21 15 13 16 8 22Z" fill="#eafffb" stroke="#13122b" stroke-width="2" stroke-linejoin="round"/>
    <path d="m6 8 9 6-5 .5-1.6 3Z" fill="#26bca8"/>
  </svg>
  <div class="phase-shop" role="dialog" aria-modal="true" aria-labelledby="phase-title" hidden></div>
  <div class="phase-cover"><div class="phase-card"></div></div>`
  document.body.append(root)
  const find = s => root.querySelector(s)
  const canvas = find('canvas'), ctx = canvas.getContext('2d')
  const wrap = find('.phase-wrap'), veil = find('.phase-cover'), card = find('.phase-card'), store = find('.phase-shop'), note = find('.phase-note'), ground = find('.phase-ground'), screen = find('.phase-film')
  const hud = Object.fromEntries([...root.querySelectorAll('[data-hud]')].map(o => [o.dataset.hud,o]))
  const pace = find('.phase-pace u'), gauge = find('.phase-life canvas'), pen = gauge.getContext('2d')
  const keys = Object.fromEntries([...root.querySelectorAll('[data-skill]')].map(o => [o.dataset.skill,{o,rest:o.querySelector('i'),text:o.querySelector('span')}]))

  const scores = scoreBook(), profile = openFile(undefined,scores.read()), talk = speaker(t,number)
  let hero = profile.open('hero:'+profile.file.hero) && heroOf[profile.file.hero] ? profile.file.hero : 'hunter'
  // How hard the next run is: the moon you chose last, as long as it is open
  const risen = i => !i || profile.open('moon:'+moons[i].id)
  let moon = [2,1,0].find(i => i<=profile.file.moon && risen(i))
  let news = [], phase = '', reflow = null // what has been unlocked, and the moment that was stored last
  let game, mode = 'start', frame, last, acc = 0, scale = 1, ending = 0, saved = 0, savedAt = 0
  let aim = {x:650,y:285}, walk = null, aiming = null // a held order to walk, and an ability on its way
  let plan = null, drill = null // the practice yard: what you have put together, and the dummies while you are with them
  let film = null, filmed = 0, slow = null, final = null, view = null, eyes = null // the camera and the strip with your eyes, see cinema.js
  let own = {pain:0}, long = 0, drawn = '', seen = 0, tip = '', tipEnd = 0, gift = null, packed = '', tier = '', idle = true // idle: nobody has played this game yet
  function fresh(width = 960, height = 570, load = null) {
    game = newGame(width,height,Math.random,{hero,load,map:true,known:new Set(profile.file.combos),locked:profile.locked(),mastered:profile.open('ult:'+(load?.kit ?? hero)),nemesis:profile.file.nemesis,will:profile.file.will,moon,gift:true})
    if (game.nemesis) prepare([game.nemesis.id,'moon'].map(id => 'scar:'+id))
    idle = true
    news = []
    begin()
  }
  function begin() { // nothing on the screen is from the game before
    phase = ''
    gift = null
    game.calm = still.matches
    own = {pain:0,ult:game.ult,shown:game.shown}
    eyes = strip(find('.phase-strip'),game.kit)
    seen = ending = saved = filmed = 0
    film = film?.stop() ?? null
    slow = final = view = null
    packed = ''
    aim = {x:game.width/2+170,y:game.height/2}
  }
  fresh()
  const on = (obj, name, fn, capture = false) => obj.addEventListener(name,fn,capture)

  // --- Mouse that stays in the game -------------------------------------------------------------------

  // Use CSS pixels for the way of the mouse. The bars stay clickable at the edges, and an order
  // given there still reaches the edge of the field.
  const cursor = find('.phase-pointer'), canLock = !touch && !!root.requestPointerLock
  const locked = () => document.pointerLockElement===root
  let lockWanted = canLock, hadLock = false, denied = false, localX, localY, field, viewHeight, pending = false
  function moveCursor(x, y) {
    localX = clamp(x,0,field.width-1)
    localY = clamp(y,0,viewHeight-1)
    aim = pos({clientX:localX,clientY:localY},field)
    pending = true
  }
  function releaseMouse() {
    cursor.setAttribute('hidden','')
    hadLock = false
    if (locked()) document.exitPointerLock()
  }
  function lockError() {
    if (mode!=='play' || locked()) return
    if (drill) { lockWanted = false; return } // you can practice just as well without it
    denied = true
    pause()
  }
  function captureMouse() {
    if (!lockWanted) return
    field = canvas.getBoundingClientRect()
    viewHeight = root.clientHeight
    moveCursor(aim.x/game.width*field.width,field.top+aim.y/game.height*field.height)
    try {
      root.requestPointerLock()?.catch(lockError) // older browsers answer with nothing
    } catch {
      lockError()
    }
  }
  on(document,'pointerlockerror',lockError)
  on(document,'pointerlockchange',() => {
    if (locked()) {
      if (mode!=='play') return releaseMouse()
      hadLock = true
      denied = false
      cursor.removeAttribute('hidden')
    } else if (hadLock) pause()
  })
  on(document,'mousemove',e => { if (mode==='play' && locked()) moveCursor(localX+e.movementX,localY+e.movementY) })

  // --- What you see -------------------------------------------------------------------------------------

  const put = (o, text) => { if (o.textContent!==text) o.textContent = text }
  const size = (o, share, axis = 'X') => { const s = `scale${axis}(${clamp(share,0,1).toFixed(3)})`; if (o.style.transform!==s) o.style.transform = s }
  const name = id => t(kinds[id].de,kinds[id].en), tag = o => t(...kinds[o.id].tag ?? [kinds[o.id].de,kinds[o.id].en])
  // How far an item is that waits for something: a thin bar in its picture
  const waiting = b => inside([b]).find(b => byId[b.id].count)
  function fill() {
    for (const o of root.querySelectorAll('.phase-fill u')) {
      const b = game.bag[o.dataset.at] && waiting(game.bag[o.dataset.at])
      if (b) { const [n,all] = byId[b.id].count(b); size(o,n/all) }
    }
  }
  function bag() { // pictures of your items, only after something has changed
    fill()
    const now = inside(game.bag).map(b => b.id+(b.key ?? '')).join()+game.bag.length+game.ult+game.wide
    if (now===packed) return
    packed = now
    ;[...root.querySelectorAll('.phase-bag span')].forEach((o, i) => { const b = game.bag[i]; o.hidden = i>=places(game); o.innerHTML = b ? shot(b)+boltsOf(game,b)+(waiting(b) ? `<i class="phase-fill"><u data-at="${i}"></u></i>` : '') : ''; o.className = b ? byId[b.id].k : '' })
    fill()
    keys.r.o.hidden = false
    keys.r.o.dataset.rank = game.ult
    keys.r.o.setAttribute('aria-label',`R ${t(game.kit.ult.de,game.kit.ult.en)}, ${stage()}`)
    for (const k of toolKeys) {
      const b = inside(game.bag).find(b => b.key===k), {o} = keys[k]
      o.hidden = !b
      o.style.backgroundImage = b ? `url("${picture(b.id)}")` : ''
      o.setAttribute('aria-label',k.toUpperCase()+(b ? ' '+t(byId[b.id].de,byId[b.id].en) : ''))
    }
  }
  // Which step the ultimate ability has, or when it comes
  const stage = () => game.ult ? `${t('Stufe','rank')} ${game.ult}` : `${t('ab','from')} Level ${ultAt[0]}`
  const bonus = `+${mastery}${talk.percent}`
  // The ultimate ability is there or has become stronger, by your level or by the trial of your figure.
  function rise(done) {
    const {hero,kit} = game, called = t(kit.ult.de,kit.ult.en)
    if (done) news.push(...profile.take(game))
    gift = {text:done ? `${t('Meisterprüfung geschafft','Trial done')}: ${called} ${bonus}` : game.ult>1 ? `${called}: ${stage()}` : called+(touch ? t(' ist frei',' is yours') : t(': Taste R',': key R')),end:game.time+4.5}
    own.ult = game.ult
    game.spark(hero.x,hero.y,'#ffdc94',190,1.1)
    sound('prize')
    bag()
    if (!game.calm) keys.r.o.animate([{opacity:0,transform:'scale(1.5)'},{opacity:1,transform:'scale(1)'}],{duration:900,easing:'cubic-bezier(.2,.7,.2,1)'})
  }
  function message() {
    if (gift && gift.end>game.time) return gift.text
    if (game.state==='won') return t('Geschafft','You did it')
    const {hint} = game
    if (hint?.to>game.time && (hint.loud || !game.wait)) return t(hint.de,hint.en)
    if (game.wait) return game.bossWave ? t('Boss besiegt','Boss defeated') : t('Welle geschafft','Wave clear')
    return game.time<tipEnd ? tip : ''
  }
  // Your life below the field: the same bar as above your head, and under it the way to the next level
  function life() {
    const {hero} = game, s = own.bars.get(hero), part = share(game.xp()), col = hero.hp<hero.max*.3 ? '#ff6f80' : '#5af4e1'
    const now = [s.now,s.old,s.flash,s.glow,hero.guard,hero.max,part,col,long].join()
    if (now===drawn || !long) return
    drawn = now
    pen.clearRect(0,0,long,40)
    bar(pen,s,{x:long/2,y:6,w:long-12,h:14,hp:hero.hp,max:hero.max,guard:hero.guard,col,line:3,marks:true,calm:game.calm})
    pen.fillStyle = ink
    pen.fillRect(3,24,long-6,7)
    pen.fillStyle = '#ffdc94'
    pen.fillRect(5,26,(long-10)*clamp(part,0,1),3)
  }
  function paint() {
    const {hero} = game
    draw(ctx,game,{aim:aiming?.to,view,scale:scale*canvas.width/canvas.clientWidth || 1,zoom:scale,calm:game.calm,own,name:tag})
    const shift = view && view.k!==1 ? `translate(${((game.width/2-view.x*view.k)*scale).toFixed(2)}px,${((game.height/2-view.y*view.k)*scale).toFixed(2)}px) scale(${view.k.toFixed(4)})` : ''
    if (ground.style.transform!==shift) ground.style.transform = shift
    const place = placeOf(game.wave)
    if (ground.dataset.place!==place.id) {
      ground.dataset.place = place.id
      for (const k of ['glow','edge','grid']) ground.style.setProperty('--'+k,place[k])
    }
    if (pending && locked()) {
      cursor.style.transform = `translate3d(${localX-2}px,${localY-2}px,0)`
      pending = false
    }
    if (game.wave!==seen) {
      seen = game.wave
      const id = game.fresh
      tip = drill ? '' : game.twist ? `${t(game.twist.de,game.twist.en)}: ${t(game.twist.text.de,game.twist.text.en)}` : !id || seen<2 || game.bossWave ? '' : t('Neu: ','New: ')+name(id)
      tipEnd = game.time+(game.twist ? 3.6 : 2.6)
      put(hud.wave,drill ? t('Übungsplatz','Practice yard') : t('Welle ','Wave ')+seen)
    }
    put(hud.score,drill ? `${number(drill.rate())} ${t('Schaden/s','damage/s')}` : number(game.score))
    if (tier!==rank(game.score)) {
      tier = rank(game.score)
      find('.phase-rank').innerHTML = `<span>${tier}</span>${emblem(tier)}`
    }
    size(pace,game.pace())
    put(hud.pace,'×'+game.tempo().toLocaleString(t('de-DE','en-GB'),{minimumFractionDigits:1,maximumFractionDigits:1}))
    put(hud.life,`${number(hero.hp>0 ? Math.max(1,hero.hp) : 0)} / ${number(hero.max)}`)
    put(hud.level,'Level '+hero.level)
    life()
    root.toggleAttribute('data-low',hero.hp<hero.max*.3)
    for (const k in keys) {
      const cd = hero.cd[k], {o,rest,text} = keys[k]
      if (o.hidden) continue
      size(rest,cd>0 ? cd/Math.max(cd,game.pause(k)) : 0,'Y')
      put(text,k==='r' && !game.ult ? 'Lv '+ultAt[0] : cd>0 ? cd>9.95 ? String(Math.ceil(cd)) : Math.max(.1,cd).toFixed(1).replace('.',t(',','.')) : '')
    }
    const text = message()
    if (text) put(note,text)
    note.toggleAttribute('data-on',!!text)
    note.toggleAttribute('data-gift',!!gift && gift.end>game.time)
    bag()
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    // The same scale in both directions keeps circles round.
    scale = Math.min(Math.sqrt(w*h/(960*570)),Math.min(w,h)/460)
    const full = Math.min(devicePixelRatio || 1,2,Math.sqrt(8300000/(w*h)))
    const density = Math.max(full*sharp,Math.min(1,full,Math.sqrt(2100000/(w*h))))
    aim = {x:aim.x*w/scale/game.width,y:aim.y*h/scale/game.height}
    game.resize(w/scale,h/scale)
    canvas.width = Math.round(w*density)
    canvas.height = Math.round(h*density)
    long = gauge.clientWidth
    const fine = Math.min(devicePixelRatio || 1,2)
    gauge.width = Math.round(long*fine)
    gauge.height = Math.round(gauge.clientHeight*fine)
    pen.setTransform(fine,0,0,fine,0,0)
    drawn = ''
    if (locked()) {
      field = canvas.getBoundingClientRect()
      viewHeight = root.clientHeight
      moveCursor(localX,localY)
    }
    ctx.setTransform(canvas.width/game.width,0,0,canvas.height/game.height,0,0)
    canvas.parentElement.style.setProperty('--cell',scale*30+'px')
    paint()
  }

  // On a slow device the picture gets fewer points, so that everything stays smooth. If that does not
  // help, for example because a phone saves power, it goes back and stays like that.
  let sharp = 1, count = 0, sum = 0, before = 0, settled = false
  function watch(dt) {
    if (settled || ++count<20) return // the first moments after a change do not count
    sum += dt
    if (count<140) return
    const mean = sum/121
    count = sum = 0
    if (before && mean>before*.85) {
      sharp /= .72
      settled = true
      return resize()
    }
    before = 0
    if (mean<.0215 || sharp<.6) return
    before = mean
    sharp *= .72
    resize()
  }

  // --- The run ------------------------------------------------------------------------------------------

  // all: also what has happened in the middle of a wave, for a pause or when the page closes
  function keep(now = performance.now(), all = false) {
    if (mode==='start' || idle || drill) return
    // The file and the run are stored at every new moment: a wave starts, a room or the shop opens.
    const moment = game.state+game.wave+(game.board?.at ?? '')
    if (all || moment!==phase) { phase = moment; news.push(...profile.take(game)) }
    if (saved===game.score) return
    saved = game.score
    savedAt = now
    scores.save(saved,game.wave)
  }
  function run(now) {
    const dt = clamp((now-last)/1000,0,.2)
    last = now
    watch(dt)
    if (game.wave!==filmed && game.state==='fight') {
      filmed = game.wave
      slow = view = null
      const o = game.bossWave && game.clock<.1 && game.foes.find(o => o.boss)
      if (o) film = entrance(game,screen,{calm:game.calm,foe:!!o.nemesis,over:`${o.nemesis ? t('Dein Erzfeind','Your nemesis') : 'Boss'} \u00b7 ${t('Welle','Wave')} ${game.wave}`,name:name(o.id),title:t(...(o.nemesis ? o.kind.grudge : o.kind.title))})
    }
    if (film) {
      for (const s of game.sounds.splice(0)) sound(s)
      view = film.step(dt)
      if (!view) film = null
      paint()
      frame = requestAnimationFrame(run)
      return
    }
    if (game.final!==final) {
      final = game.final
      if (final && !game.calm && game.state==='fight') slow = lastHit(game,final)
    }
    if (game.shown!==own.shown) {
      own.shown = game.shown
      if (!game.calm) { const pace = eyes(game.hero.y<game.height/2); slow ??= pace }
    }
    const shot = slow?.(dt), [speed,look] = shot ?? [1,null]
    if (!shot) slow = null
    view = look
    acc += dt*speed
    if (walk && now-walk.at>82) {
      game.stroll(aim)
      walk.at = now
    }
    while (acc>=step) { game.tick(step); drill?.step(step); acc -= step }
    if (!drill && profile.earned(game)) rise(true)
    if (game.ult>own.ult) rise()
    for (const s of game.sounds.splice(0)) sound(s)
    own.pain = game.pain ? 1 : Math.max(0,own.pain-dt*2.2)
    game.pain = 0
    if (now-savedAt>1500 || game.state+game.wave+(game.board?.at ?? '')!==phase) keep(now)
    paint()
    if (between()) return market()
    if (game.state!=='fight' && (ending += dt)>(game.state==='won' ? 1.8 : .9)) return menu('end')
    frame = requestAnimationFrame(run)
  }
  function go() {
    mode = 'play'
    veil.hidden = store.hidden = true
    wrap.inert = false
    wrap.toggleAttribute('data-away',false)
    root.toggleAttribute('data-drill',!!drill)
    root.focus({preventScroll:true})
    last = performance.now()
    acc = 0
    captureMouse()
    if (mode==='play') frame = requestAnimationFrame(run)
  }
  function halt(next) {
    mode = next
    releaseMouse()
    walk = aiming = null
    own.aims = false
    cancelAnimationFrame(frame)
    wrap.inert = true
  }
  const fade = o => { if (!still.matches) o.animate([{opacity:0},{opacity:1}],{duration:240,easing:'ease-out'}) }
  const between = () => ['shop','prize','map','room','talent','ult','melt'].includes(game.state)
  // Everything between two waves: the map, a stop, an upgrade for Q, the choice and the shop
  function market(again) {
    halt('shop')
    profile.take(game).forEach(u => news.push(u))
    phase = game.state+game.wave+(game.board?.at ?? '')
    keep()
    store.hidden = store.inert = false
    reflow = null
    const done = () => { if (between()) return market(); store.replaceChildren(); reflow = null; seen = 0; go() }
    if (game.state==='map') reflow = chart(store,game,{t,number,sound,done})
    else if (game.state==='room') parlour(store,game,{t,sound,done,talk,rooms})
    else if (game.state==='talent') choice(store,game,{t,number,sound,done})
    else if (game.state==='ult') ultimate(store,game,{t,number,sound,done})
    else if (game.state==='melt') furnace(store,game,{t,number,sound,done})
    else shelves(store,game,{t,number,sound,done})
    store.scrollTop = 0
    if (!again) fade(store)
  }

  // --- Start, pause and end -------------------------------------------------------------------------------

  // Ending a run needs two taps, so that nobody loses one by accident.
  const quitting = [t('Runde beenden','End run'),t('Wirklich beenden?','Really end it?')]
  let sure = 0
  function quit(b) {
    clearTimeout(sure)
    const asked = b.toggleAttribute('data-sure')
    b.textContent = quitting[+asked]
    if (asked) return sure = setTimeout(() => { if (b.isConnected && b.hasAttribute('data-sure')) quit(b) },4000)
  }
  function finish() {
    clearTimeout(sure)
    game.state = 'dead' // it counts like any other run
    store.hidden = true
    store.replaceChildren()
    reflow = null
    menu('end')
  }

  function menu(next) {
    if (next!=='start') keep(undefined,true)
    halt(next)
    quiet()
    store.inert = true
    veil.hidden = false
    wrap.toggleAttribute('data-away',true) // no bars of the game behind a menu
    const first = next==='start', end = next==='end', won = game.state==='won', pausing = next==='pause', waits = first && profile.file.run
    const at = waits && (waits.wave+(waits.state==='next' ? 1 : 0) || 1) // before the first wave it is still 0
    veil.dataset.stage = next
    veil.removeAttribute('data-rules')
    for (const o of veil.querySelectorAll('.phase-top,.phase-left,.phase-right')) o.remove()
    const legend = touch ? t('Tippe auf Boden oder Gegner. Ziehe Q oder D zum Zielen und lass los.','Tap ground or enemies. Drag Q or D to aim and release.')
      : t('Rechtsklick zum Laufen oder Angreifen. X greift den Gegner an, der der Maus am nächsten ist.','Right-click to move or attack. X attacks the enemy closest to the mouse.')
    if (end && !game.score) scores.save(0,game.wave)
    const record = scores.read()
    const sky = moons[game.moon], over = `<small>${moonSign(sky.id)}${t(sky.de,sky.en)}</small>`
    card.innerHTML = `
    ${end ? `${over}${won ? `<small>${t(`ALLE ${finale} WELLEN GESCHAFFT`,`ALL ${finale} WAVES CLEARED`)}</small>` : ''}
      <h1>${t('Welle','Wave')} ${game.wave}</h1>
      ${game.bag.length ? `<div class="phase-build">${game.bag.map(b => `<span class="${byId[b.id].k}" role="img" aria-label="${talk.title(b)}" title="${talk.title(b)}">${shot(b)}${part(b)}</span>`).join('')}</div>${game.bag.some(part) ? `<p class="phase-key">${t('Anteil am Schaden','Share of the damage')}${game.bag.some(b => deeds(game,b).guards) ? `, ${symbol('shield')} ${t('am Schutz','of the protection')}` : ''}</p>` : ''}` : ''}
      ${lookBack(game,{t,number,figure,picture,symbol})}
      ${game.fell ? sworn(game.fell) : ''}`
    : first ? `<small>MOBA TRAINER</small><h1>PHASE <em>SHIFT</em></h1><div class="phase-moons"></div><div class="phase-pick"></div>`
    : `${over}<h1>Pause</h1>
      ${tape(Math.min(1,game.wave/finale),`${t('Welle','Wave')} ${game.wave || 1}`,`${t('von','of')} ${finale}`)}`}
    ${news.length && !first ? `<div class="phase-news"><p>${t('Neu freigeschaltet','New unlocks')}</p>${news.slice(pausing && news.length>3 ? -2 : 0).map(u => `<span>${u.type==='item' ? `<img src="${picture(u.what)}" alt="">` : u.type==='moon' ? moonSign(u.what) : ''}${title(u,lang)}</span>`).join('')}${pausing && news.length>3 ? `<span>+${news.length-2}</span>` : ''}</div>` : ''}
    ${pausing ? `<dl class="phase-stats" aria-label="${t('Deine Werte','Your values')}">${sheet(game,t,number,true)}</dl>` : ''}
    ${!end || game.mastered ? '' : `<div class="phase-trial"><b>Ult ${bonus}</b> ${trial(lockOf['ult:'+game.kit.id])}</div>`}
    <div class="phase-options">
      ${canLock ? `<label><input type="checkbox" data-option="lock" ${lockWanted ? 'checked' : ''}>${t('Maus im Spiel halten · Esc pausiert','Lock cursor to game · Esc pauses')}</label>` : ''}
      ${slider(lang)}
    </div>
    ${denied ? `<p role="status">${t('Der Browser hat die Maussperre blockiert. Versuche es erneut oder entferne das Häkchen.','Mouse lock was blocked. Try again or uncheck the option.')}</p>` : ''}
    ${waits ? `<button class="phase-start" data-act="continue">${moonSign(moons[waits.moon ?? 2].id)}${t(`Weiterspielen: Welle ${at}`,`Continue: wave ${at}`)} →</button>` : ''}
    <button class="phase-start" data-act="play" ${waits ? 'data-second' : ''}>${waits ? t('Neue Runde','New run') : first ? t('Runde starten','Play') : end ? t('Neue Runde','Play again') : t('Weiter','Resume')} →</button>
    ${pausing ? `<button class="phase-start" data-act="quit" data-second>${quitting[0]}</button>` : ''}
    ${profile.file.kept===false ? `<p role="status">${t('Dein Browser speichert gerade nichts. Dein Fortschritt ist weg, sobald du die Seite schließt.','Your browser does not store anything right now. Your progress is lost once you close the page.')}</p>` : ''}`
    const score = first ? record.best ?? 0 : game.score, line = (text, n) => `<p class="phase-past">${text} <b>${number(n)}</b></p>`
    card.insertAdjacentHTML('beforebegin',`<div class="phase-top">${row('renew','again',t('Neue Version laden','Load new version'),'hidden')}${row('fullscreen','screen','','hidden')}</div>
      <section class="phase-left" aria-label="${t('Figur','Figure')}"><div class="phase-stand" ${pausing ? '' : 'aria-hidden="true"'}></div>${pausing ? '<div class="phase-ties"></div><div class="phase-tell" aria-live="polite"></div>' : row('book','book',t('Akte','File'))}${first ? row('yard','target',t('Üben','Practice')) : ''}${end ? row('lobby','person',t('Figur & Mond','Figure & moon')) : ''}</section>`)
    card.insertAdjacentHTML('afterend',`<section class="phase-right" aria-label="${t('Dein Rang','Your rank')}"><div class="phase-peak">${crest(score,{t,number,more:!first ? line(t('Bestwert','Best score'),record.best ?? 0) : record.last===null ? '' : line(t('Letzter Score','Last score'),record.last)})}</div>
      <div class="phase-rules" inert><p>${legend}</p>${rules(rank(score))}</div>${row('rules','cup',t('Ränge & Regeln','Ranks & rules'),'aria-expanded="false"')}</section>`)
    if (!first) enter(find('.phase-stand'),game.kit.id,{calm:true})
    if (pausing) {
      const tint = tints(game), ties = find('.phase-ties')
      knots = [...game.pairs].sort((a, b) => b.k-a.k).map(c => ({id:c.id,link:c,c:tint(c),k:force(c),at:placesOf(game.bag,c)}))
      ring(find('.phase-stand'),game.bag.map(b => ({k:byId[b.id].k,inner:shot(b)+part(b)})),game.bag.map(talk.title),places(game),knots)
      ties.outerHTML = knots.length ? `<div class="phase-ties" role="group" aria-label="${t('Deine Kombos','Your combos')}">${knots.map(({link,c}, i) => `<button data-tie="${i}" style="--tie:${c}">${symbol('bolt')}${t(link.de,link.en)}</button>`).join('')}</div>` : ''
      tell()
      find('.phase-left').style.setProperty('--low',(find('.phase-ties')?.offsetHeight ?? 0)+'px') // the ring takes what is left
    }
    if (first) { lobby(); moonRow() }
    fullscreenLabel()
    if (!pausing) outdated().then(yes => { const o = find('[data-act=renew]'); if (yes && o) o.hidden = false })
    veil.scrollTop = 0
    card.querySelector('.phase-start').focus({preventScroll:true})
    if (!first) fade(veil)
    if (pausing && !still.matches) runOut(veil)
  }
  // Who has just become your nemesis, and where you will meet again
  const sworn = ({id,wave,times}) => `<p class="phase-sworn">${figure('scar:'+id)}<span>${times>1 ? t(`${name(id)} ist noch stärker geworden.`,`${name(id)} has grown even stronger.`) : t(`${name(id)} ist jetzt dein Erzfeind.`,`${name(id)} is your nemesis now.`)} ${t(`Ihr seht euch in Welle ${wave} wieder.`,`You will meet again in wave ${wave}.`)}</span></p>`
  // How much of your damage an item has done since you have it, or of your protection if it is better at that
  const percent = n => Math.round(n*100)+t('\u00a0%','%')
  function part(b) {
    const d = deeds(game,b)
    return d.some ? `<em class="phase-part">${d.guards ? symbol('shield') : ''}${percent(d.guards ? d.cover : d.part)}</em>` : ''
  }
  function done(b) {
    const d = deeds(game,b), line = (text, n, of) => `<span>${text} <b>${number(n)}</b> (${percent(of)})</span>`
    return d.some ? `<p class="phase-done">${line(t('Schaden','Damage'),d.hit,d.part)}${d.held>=1 ? ' '+line(t('Schutz','Protection'),d.held,d.cover) : ''}</p>` : ''
  }
  // Below the figure: what your keys do, or what the item or the combo is that you point at
  let told, knots = [] // your combos, with the places of their items
  function tell(o) {
    const box = find('.phase-tell'), {item,tie} = o?.dataset ?? {}, b = game.bag[item], h = game.kit, now = [item,tie].join()
    if (!box || box.firstChild && told===now) return
    const first = !box.firstChild, mine = tie ? [knots[tie]] : item ? knots.filter(k => k.at.includes(Number(item))) : [], {link} = tie ? mine[0] : {}
    told = now
    for (const x of veil.querySelectorAll('[data-item]')) x.toggleAttribute('data-on',x.dataset.item===item || !!tie && mine[0].at.includes(Number(x.dataset.item)))
    for (const x of veil.querySelectorAll('[data-tie]')) x.toggleAttribute('data-on',mine.includes(knots[x.dataset.tie]))
    find('.phase-ring').toggleAttribute('data-tied',mine.length>0)
    box.innerHTML = b ? `<h2>${talk.title(b)}${b.up ? ` +${b.up}` : ''}</h2>${done(b)}<p class="phase-values">${talk.pieces(yields(b))}</p><p>${talk.tale(b)}${inside([b]).map(b => standOf(b,talk)).filter(Boolean).map(s => `<br><em>${s}</em>`).join('')}</p>${bonds(game,b,talk)}`
      : link ? `<h2>${t(link.de,link.en)}</h2><p class="phase-values">${link.need.map(talk.name).join(' + ')}</p><p>${talk.say(t(link.text.de,link.text.en))}</p>`
      : `<h2>${t(h.de,h.en)} <small>Level ${game.hero.level}</small></h2><p class="phase-legend"><span><kbd>Q</kbd> ${game.talents.map(b => t(talentOf[b.id].de,talentOf[b.id].en).replaceAll(' ','\u00a0')).join('\u00a0· ') || 'Skillshot'}</span> <span><kbd>D</kbd> Flash</span> <span><kbd>R</kbd> ${game.second===null ? 'Ult' : t(h.ult.de,h.ult.en)}, ${stage()}</span></p>
        ${game.mastered ? '' : `<div class="phase-trial"><b>Ult ${bonus}</b> ${trial(lockOf['ult:'+h.id])}</div>`}`
    if (!first) fade(box)
  }
  const rules = own => `<div>${tiers.map(([n,s]) => `<span ${s===own ? 'data-on' : ''}>${emblem(s)}<span>${s} <b>${number(n)}</b></span></span>`).join('')}</div>
    <p>${t(`Auf der Karte wählst du deinen Weg. Jede fünfte Welle ist ein Boss, danach kommt der Shop. Nach Welle 20, 40, 60 und 80 wählst du vorher eins von drei prismatischen Items. Nach Welle ${finale} hast du gewonnen, und der nächste Mond geht auf: Mit ihm wird es schwerer. Je schneller du bist, desto mehr Punkte gibt jeder Kill, bis zum Doppelten. Im Shop bezahlst du mit deinen Punkten, der Stern zeigt, was dir gerade am meisten bringt. Kerne verstärken Werte und Fähigkeiten deiner Items. Ein Item auf +${top} kann einmal im Lauf erwachen. Damit, oder wenn alle ${slots} auf +${top} sind, bekommst du einen Platz mehr. Nach dem Boss von Welle ${meltAt} machst du im Schmelzofen einmal aus zwei Items eins. Mit jedem Level wirst du von selbst stärker. Mit Level ${talentAt[0]}, ${talentAt[1]} und ${talentAt[2]} baust du dein Q aus. Mit Level 6 wählst du eine von zwei Ults, mit 11 und 16 wird sie stärker. Manche Items ergeben zusammen eine Kombo, Tipps dazu stehen in der Akte. Für den Rang zählt alles, was du verdient hast. Nach jeder zweiten Welle heilst du ein Sechstel deiner Health. Dauert eine Welle sehr lange, treffen die Gegner härter. Nur eine Einschätzung in Phase Shift.`,
      `You choose your way on the map. Every fifth wave is a boss, then the shop opens. After waves 20, 40, 60 and 80 you first choose one of three prismatic items. After wave ${finale} you have won, and the next moon rises: it makes everything harder. The faster you are, the more points every kill gives, up to twice as many. You pay with your points in the shop, the star shows what helps you most right now. Cores strengthen the values and abilities of your items. Once in a run an item at +${top} can wake up. With that, or once all ${slots} are at +${top}, you get one more place. After the boss of wave ${meltAt} a furnace turns two items into one, once in a run. With every level you get stronger on your own. At levels ${talentAt[0]}, ${talentAt[1]} and ${talentAt[2]} you build up your Q. At level 6 you choose one of two ultimate abilities, at 11 and 16 it becomes stronger. Some items form a combo together, the file has hints. Your rank counts everything you have earned. After every second wave you heal a sixth of your Health. If a wave takes very long, enemies hit harder. Ranks apply only to Phase Shift.`)}</p>`
  const row = (act, icon, text, more = '') => `<button data-act="${act}" ${more}>${symbol(icon)}<span>${text}</span></button>`
  const meter = part => `<i class="phase-meter"><u style="transform:scaleX(${Math.min(1,part).toFixed(3)})"></u></i>`
  // Two ways to the stronger ultimate ability. The bar shows the one that has come further.
  function trial(u) {
    const now = Math.min(u.n,profile.value(u.key)+(mode==='start' ? 0 : game.tally[u.key] || 0)), points = profile.file.sum+(mode==='start' ? 0 : Math.max(0,game.score-game.counted))
    return `${talk.say(task(u,lang))}: ${number(now)}\u00a0/\u00a0${number(u.n)}<small>${other(u,lang,points)}</small>${meter(Math.max(now/u.n,points/u.sum))}`
  }
  // Three moons. The next one opens when you have cleared all waves on the one before. at: the one you point at
  function moonRow(at = moon) {
    const box = find('.phase-moons'), m = moons[at]
    if (!box) return
    if (!box.firstChild) box.innerHTML = `<div role="group" aria-label="${t('Wie schwer es ist','How hard it is')}">${moons.map(({id,de,en}, i) => `<button data-moon="${i}" ${risen(i) ? '' : 'data-locked'} aria-label="${t(de,en)}">${moonSign(id)}</button>`).join('')}</div><p role="status"></p>`
    for (const o of box.querySelectorAll('button')) o.setAttribute('aria-pressed',o.dataset.moon===String(moon))
    box.querySelector('p').textContent = risen(at) ? t(m.de,m.en) : `${t(m.de,m.en)}: ${t(`Schaffe erst ${moons[at-1].de}`,`Clear the ${moons[at-1].en} first`)}`
  }
  // Six figures. A locked one says what it wants.
  let shown = ''
  function lobby(at = shown || hero) {
    shown = at
    const open = profile.open('hero:'+at), pick = find('.phase-pick')
    if (!pick.firstChild) pick.innerHTML = `<div class="phase-row" role="group" aria-label="${t('Figur','Figure')}">${heroes.map(x => `<button data-hero="${x.id}" ${profile.open('hero:'+x.id) ? '' : 'data-locked'} aria-label="${t(x.de,x.en)}">${figure('hero:'+x.id)}</button>`).join('')}</div><div class="phase-about"></div>`
    for (const o of pick.querySelectorAll('[data-hero]')) o.setAttribute('aria-pressed',o.dataset.hero===at)
    look(at)
    const start = find('[data-act=play]')
    if (start) start.disabled = !open
    if (open && at!==hero) { hero = profile.file.hero = at; profile.write() }
  }
  // Shows a figure large on the left and says what it can do, also while the mouse is only over it
  function look(at) {
    const stand = find('.phase-stand'), about = find('.phase-about')
    if (!stand || !about || stand.dataset.figure===at) return
    const h = heroOf[at], open = profile.open('hero:'+at), ult = lockOf['ult:'+at], ready = profile.open(ult.id), lock = lockOf['hero:'+at], first = !stand.dataset.figure
    enter(stand,at,{calm:still.matches,dim:!open})
    about.innerHTML = `<h2>${t(h.de,h.en)}</h2>
      ${open ? `<dl><div><dt><kbd>Q</kbd></dt><dd>${talk.say(t(h.qde,h.qen))}</dd></div><div><dt><kbd>★</kbd></dt><dd>${talk.say(t(h.pde,h.pen))}</dd></div>
        <div><dt><kbd data-r>R</kbd></dt><dd>${[h.ult,h.other].map((u, i) => `<button data-ult="${i}" aria-pressed="${!i}">${t(u.de,u.en)}</button>`).join(` ${t('oder','or')} `)} <b>${ready ? bonus+' ' : ''}${t('ab','from')} Level ${ultAt[0]}</b><p>${talk.say(t(h.ult.tde,h.ult.ten))}</p></dd></div>
        ${ready ? '' : `<div><dt>${symbol('cup')}</dt><dd><b>${t('Ult','Ultimate')} ${bonus}</b> ${trial(ult)}</dd></div>`}</dl>`
      : `<p>${task(lock,lang)}: ${number(Math.min(lock.n,profile.value(lock.key)))} / ${number(lock.n)}</p>${meter(profile.value(lock.key)/lock.n)}`}`
    for (const b of about.querySelectorAll('[data-ult]')) b.onclick = () => { // you choose in the run, here you only read
      const u = +b.dataset.ult ? h.other : h.ult
      for (const x of about.querySelectorAll('[data-ult]')) x.setAttribute('aria-pressed',x===b)
      about.querySelector('dd p').innerHTML = talk.say(t(u.tde,u.ten))
    }
    if (!first) fade(about)
  }
  function book() {
    const from = mode
    mode = 'book'
    veil.hidden = true
    store.hidden = store.inert = false
    openBook(store,profile,{t,lang,number,done:() => { store.hidden = true; menu(from); find('[data-act=book]').focus({preventScroll:true}) }})
    fade(store)
  }
  // The practice yard: a page where you put everything together, and behind it a field with dummies.
  function bench() {
    if (mode==='start') {
      const at = shown || hero
      plan ??= newPlan(at)
      change(plan,at)
      lockWanted = !!find('[data-option=lock]')?.checked
    }
    halt('bench')
    quiet()
    drill = null
    veil.hidden = true
    wrap.toggleAttribute('data-away',true)
    store.hidden = store.inert = false
    openBench(store,profile,{t,lang,number,plan,go:() => {
      wake()
      game = build(plan,{width:game.width,height:game.height,mastered:profile.open('ult:'+plan.hero),moon})
      drill = yard(game,plan.fight)
      begin()
      go()
    },done:() => {
      shown = plan.hero
      fresh(game.width,game.height)
      store.hidden = true
      menu('start')
      find('[data-act=yard]').focus({preventScroll:true})
    }})
    fade(store)
  }
  function fullscreenLabel() {
    const button = find('[data-act=fullscreen]')
    if (!button || !document.fullscreenEnabled || !root.requestFullscreen) return
    button.hidden = false
    button.querySelector('span').textContent = document.fullscreenElement===root ? t('Vollbild verlassen','Exit fullscreen') : t('Vollbild','Fullscreen')
  }
  on(document,'fullscreenchange',fullscreenLabel)
  function resume(load) {
    lockWanted = !!find('[data-option=lock]')?.checked
    denied = false
    wake()
    if (mode==='start' || mode==='end') {
      fresh(game.width,game.height,load)
      idle = false
      store.hidden = true
      if (between()) { veil.hidden = true; return market() }
    }
    if (game.state==='fight') return go()
    mode = 'shop' // the pause was opened in the shop
    veil.hidden = true
    store.inert = false
    store.querySelector('h2')?.focus({preventScroll:true})
  }
  function exit() {
    keep(undefined,true)
    releaseMouse()
    quiet()
    fresh(game.width,game.height)
    store.hidden = true
    paint()
    menu('start')
  }
  function pause() {
    if (drill) return bench()
    if (mode==='play' || mode==='shop') menu('pause')
  }

  // --- Mouse, keys and fingers ------------------------------------------------------------------------------

  function pos(e, b = canvas.getBoundingClientRect()) {
    return {x:clamp((e.clientX-b.left)/b.width,0,1)*game.width,y:clamp((e.clientY-b.top)/b.height,0,1)*game.height}
  }
  on(root,'click',e => {
    const a = e.target.closest('button')?.dataset.act
    if (a==='fullscreen') {
      const change = document.fullscreenElement===root ? document.exitFullscreen() : root.requestFullscreen()
      change.catch(() => { find('[data-act=fullscreen]').hidden = true })
    }
    if (a==='renew') location.reload()
    if (a==='play' && mode!=='play') resume()
    const end = find('[data-act=quit]')
    if (a==='quit') end.hasAttribute('data-sure') ? finish() : quit(end)
    else if (end?.hasAttribute('data-sure')) quit(end)
    if (a==='continue') { hero = heroOf[profile.file.run.kit] ? profile.file.run.kit : hero; resume(profile.file.run) }
    if (a==='book') book()
    if (a==='yard') bench()
    if (a==='lobby') menu('start')
    const who = e.target.closest('button')?.dataset.hero, up = e.target.closest('button')?.dataset.moon
    if (who) lobby(who)
    if (up) {
      if (risen(+up)) { moon = profile.file.moon = +up; profile.write() }
      moonRow(+up)
    }
    if (a==='rules') {
      const open = veil.toggleAttribute('data-rules')
      e.target.closest('button').setAttribute('aria-expanded',open)
      find('.phase-rules').inert = !open
      find('.phase-peak').inert = open
    }
    if (a==='pause') pause()
    if (mode==='pause' && a!=='pause') tell(e.target.closest('[data-item],[data-tie]')) // for fingers
  })
  on(root,'pointerover',e => {
    const who = mode==='start' && e.pointerType==='mouse' && e.target.closest?.('[data-hero]')?.dataset.hero
    if (who) look(who)
    const up = mode==='start' && e.pointerType==='mouse' && e.target.closest?.('[data-moon]')?.dataset.moon
    if (up) moonRow(+up)
    const item = mode==='pause' && e.pointerType==='mouse' && e.target.closest?.('[data-item],[data-tie]')
    if (item) tell(item)
  })
  on(root,'focusin',e => { if (mode==='pause' && e.target.matches(':is([data-item],[data-tie]):focus-visible')) tell(e.target) })
  on(root,'pointerout',e => { if (mode==='start' && e.target.closest?.('.phase-row') && !e.relatedTarget?.closest?.('.phase-row')) look(shown) })
  on(root,'pointerout',e => { if (mode==='start' && e.pointerType==='mouse' && e.target.closest?.('[data-moon]')) moonRow() })
  on(root,'pointerout',e => { if (mode==='pause' && e.pointerType==='mouse' && e.target.closest?.('.phase-left') && !e.relatedTarget?.closest?.('.phase-left')) tell() })
  wire(root,{done:sample})
  on(root,'contextmenu',e => e.preventDefault())
  on(root,'pointerdown',e => {
    if (mode!=='play') return
    if (film) { if (!e.target.closest?.('[data-act=pause]')) film.skip(); return }
    const button = (locked() ? document.elementFromPoint(localX,localY) : e.target)?.closest('button'), key = button?.dataset.skill
    if (locked() && e.button===0 && button) {
      if (button.dataset.act==='pause') pause()
      else if (key) game.cast(key,target(key))
      return
    }
    if (key && e.button===0) {
      aiming = {key,id:e.pointerId,x:e.clientX,y:e.clientY,to:null}
      root.setPointerCapture(e.pointerId)
    } else if (e.button===2 || !button) {
      if (!locked()) aim = pos(e)
      if (e.button!==2 && e.pointerType==='mouse') return
      e.preventDefault()
      if (game.order(aim,e.pointerType==='mouse' ? 8 : 18)) return
      walk = {id:e.pointerId,at:performance.now()}
      if (!locked()) root.setPointerCapture(e.pointerId)
    }
  })
  // A key that is only tapped goes to the closest enemy. Flash goes where you are looking.
  const target = key => key!=='d' && game.near(game.hero,900)[0] || aim
  on(root,'pointermove',e => {
    if (mode!=='play' || locked()) return
    if (aiming?.id===e.pointerId) {
      const x = e.clientX-aiming.x, y = e.clientY-aiming.y, d = Math.hypot(x,y)
      if (d>6) aiming.to = {x:game.hero.x+200*x/d,y:game.hero.y+200*y/d}
    } else if (e.pointerType==='mouse' || walk?.id===e.pointerId) aim = pos(e)
  })
  on(root,'pointerup',e => {
    if (aiming?.id===e.pointerId) {
      if (mode==='play') game.cast(aiming.key,aiming.to ?? target(aiming.key))
      aiming = null
    }
    if (walk?.id!==e.pointerId) return
    if (!locked() && mode==='play' && (e.clientX<0 || e.clientY<0 || e.clientX>=innerWidth || e.clientY>=innerHeight)) game.stroll(pos(e))
    walk = null
  })
  on(root,'pointercancel',e => {
    if (aiming?.id===e.pointerId) aiming = null
    if (walk?.id===e.pointerId) walk = null
  })
  on(window,'keydown',e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
    if (e.target.matches?.('[type=search]') && e.key!=='Escape') return
    // Digits by their place, so that they also work where they need Shift.
    const k = /^(Digit|Numpad)[1-3]$/.test(e.code) ? e.code.at(-1) : e.key.toLowerCase()
    if (k!=='escape' && k!=='x' && !(k in keys)) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (k==='escape') mode==='pause' ? resume() : mode==='book' || mode==='bench' ? find('[data-do=close]').click() : mode==='play' || mode==='shop' ? pause() : exit()
    else if (film) film.skip()
    else if (mode==='play' && k==='x') {
      walk = null // a held right click does not take the order back
      game.hunt(aim)
      own.aims = true // shows the attack range as long as the key is down, and a moment after a short tap
      own.glow = game.time+.45
    } else if (mode==='play') game.cast(k,aim)
  },true)
  on(window,'keyup',e => { if (e.key.toLowerCase()==='x') own.aims = false },true)
  on(window,'resize',() => { resize(); reflow?.() })
  on(window,'blur',() => { if (mode==='play') pause() })
  on(document,'visibilitychange',() => {
    if (!document.hidden) return
    if (mode==='play') pause()
    quiet()
  })
  // Another tab has stored something: the start page shows it.
  const fresher = () => { if (mode==='start' && profile.sync()) menu('start') }
  on(window,'storage',fresher)
  on(window,'pageshow',fresher)
  on(window,'pagehide',() => keep(undefined,true))
  prepare([...heroes.map(h => 'hero:'+h.id),...Object.keys(kinds)]).then(() => { if (mode==='start') paint() })
  resize()
  menu('start')
}

Object.assign($out,{scoreBook,openArena})
})
define('rules/main.js',($need, $out) => {
// What Godot talks to. ask(name, values) answers with JSON, numbers holds the strokes of the picture.
// The page of the browser version runs behind it without a change: index.js and everything it needs.
let openArena; $need('phase-shift/index.js',m => { openArena = m.openArena })
let places; $need('phase-shift/places.js',m => { places = m.places })
let beat,body,document,fillStore,fire,list,moving,window,world; $need('rules/page.js',m => { beat = m.beat; body = m.body; document = m.document; fillStore = m.fillStore; fire = m.fire; list = m.list; moving = m.moving; window = m.window; world = m.world })
let loudness; $need('rules/noise.js',m => { loudness = m.loudness })
let main,shown,tilt; $need('rules/picture.js',m => { main = m.main; shown = m.shown; tilt = m.tilt })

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


})
$need('rules/main.js')
})()
