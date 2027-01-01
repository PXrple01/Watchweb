// Reads phase-shift/style.css and says for every element how it should look. So the menus of the 3D version follow
// the same file as the ones in the browser. It knows what that file uses, not everything there is.
import { fitsOne, matters, parse, valued, world } from './page.js'
import { extra, sheet } from './texts.js'

// --- Numbers with a unit ------------------------------------------------------------------------------------

// Every length becomes a rule (em, base) => pixels. base is what 100% means. share says if it needs one.
const sums = new Map()
export function length(text) {
  let one = sums.get(text)
  if (one) return one
  let i = 0, share = false
  const s = text.trim(), skip = () => { while (s[i]===' ') i++ }
  const unit = {px:n => () => n,'':n => () => n,em:n => em => n*em,'%':n => { share = true; return (em, base) => n/100*base },vw:n => () => n/100*world.width,vh:n => () => n/100*world.height,dvh:n => () => n/100*world.height}
  function part() {
    skip()
    if (s[i]==='(') { i++; const f = sum(); skip(); i++; return f }
    const call = /^([a-z]+)\(/.exec(s.slice(i))
    if (call) {
      i += call[0].length
      if (call[1]==='env') { const end = s.indexOf(')',i), rest = s.slice(i,end).split(',')[1]; i = end+1; return rest ? length(rest).f : () => 0 }
      const list = [sum()]
      skip()
      while (s[i]===',') { i++; list.push(sum()); skip() }
      i++
      if (call[1]==='min') return (e, b) => Math.min(...list.map(f => f(e,b)))
      if (call[1]==='max') return (e, b) => Math.max(...list.map(f => f(e,b)))
      if (call[1]==='clamp') return (e, b) => Math.max(list[0](e,b),Math.min(list[1](e,b),list[2](e,b)))
      return list[0]
    }
    const [all,n,u] = /^([+-]?(?:\d+\.?\d*|\.\d+))(px|em|%|vw|dvh|vh|)/.exec(s.slice(i)) ?? []
    if (!all) throw new Error('What length is that: '+text)
    i += all.length
    return unit[u](+n)
  }
  function product() {
    let f = part()
    for (;;) {
      skip()
      if (s[i]!=='*' && s[i]!=='/') return f
      const a = f, times = s[i++]==='*', b = part()
      f = times ? (e, v) => a(e,v)*b(e,v) : (e, v) => a(e,v)/b(e,v)
    }
  }
  function sum() {
    let f = product()
    for (;;) {
      skip()
      if ((s[i]!=='+' && s[i]!=='-') || s[i+1]!==' ') return f
      const a = f, plus = s[i++]==='+', b = product()
      f = plus ? (e, v) => a(e,v)+b(e,v) : (e, v) => a(e,v)-b(e,v)
    }
  }
  const f = sum()
  one = {f,share}
  sums.set(text,one)
  return one
}
// A length for the layout: a number, or a rule that still waits for its base
const measure = (text, em) => { const {f,share} = length(text); return share ? base => f(em,base) : f(em,0) }
export const real = (v, base) => typeof v==='function' ? v(base) : v

// Cuts at spaces or commas, but not inside of brackets
const cuts = new Map()
export function split(text, at = ' ') {
  const key = at+text
  if (cuts.has(key)) return cuts.get(key)
  const out = []
  let deep = 0, now = ''
  for (const c of text) {
    if (c==='(') deep++
    if (c===')') deep--
    if (!deep && c===at) { if (now.trim()) out.push(now.trim()); now = '' } else now += c
  }
  if (now.trim()) out.push(now.trim())
  cuts.set(key,out)
  return out
}

// --- Colours -------------------------------------------------------------------------------------------------

const hex = n => Math.round(Math.max(0,Math.min(255,n))).toString(16).padStart(2,'0')
const parts = c => [1,3,5,7].map(i => parseInt(c.slice(i,i+2),16))
const tones = new Map()
export function colour(text, own = '#ffffffff') {
  if (text==='currentColor' || text==='currentcolor') return own
  if (tones.has(text)) return tones.get(text)
  let out = '#00000000'
  if (text[0]==='#') { const t = text.slice(1), l = t.length<5 ? [...t].map(c => c+c).join('') : t; out = '#'+(l.length===6 ? l+'ff' : l).toLowerCase() }
  else if (text.startsWith('rgb')) { const n = text.slice(text.indexOf('(')+1,-1).split(/[ ,/]+/).map(Number); out = '#'+hex(n[0])+hex(n[1])+hex(n[2])+hex((n[3] ?? 1)*255) }
  else if (text.startsWith('color-mix')) {
    const [, a, b] = split(text.slice(10,-1),','), [c,k] = split(a), p = parts(colour(c,own)), q = parts(colour(split(b)[0],own)), s = parseFloat(k ?? '50')/100
    return '#'+p.map((v, i) => hex(v*s+q[i]*(1-s))).join('')
  }
  else if (text==='white') out = '#ffffffff'
  else if (text==='black') out = '#000000ff'
  tones.set(text,out)
  return out
}

// The pages of the 3D version are bright and pastel (day:on in extra.css). Dark boxes turn into pastel ones of the same
// colour, bright letters into dark ones. Letters end at least 6 to 1 apart from what they stand on.
const shine = c => { const [r,g,b] = parts(c).map(v => (v /= 255)<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4); return .2126*r+.7152*g+.0722*b }
function hsl(c) {
  const [r,g,b] = parts(c).map(v => v/255), most = Math.max(r,g,b), least = Math.min(r,g,b), l = (most+least)/2, d = most-least
  return [d ? (most===r ? (g-b)/d+6 : most===g ? (b-r)/d+2 : (r-g)/d+4)%6*60 : 260,d ? d/(1-Math.abs(2*l-1)) : 0,l]
}
const mixed = (h, s, l) => { const f = n => { const k = (n+h/30)%12; return hex(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))) }; return '#'+f(0)+f(8)+f(4) }
const inks = new Map(), pastels = new Map()
// Letters
export function inked(c) {
  if (inks.has(c)) return inks.get(c)
  let [h,s,l] = hsl(c), out = c
  if (shine(c)>.06) {
    if (l>.8 && s*(1-Math.abs(2*l-1))<.2) out = (l>.93 ? '#2b2140' : '#483d62')+c.slice(7)
    else { s = Math.min(.9,Math.max(.55,s)); while (l>.02 && shine(out = mixed(h,s,l))>.045) l -= .01; out += c.slice(7) }
  }
  inks.set(c,out)
  return out
}
// Boxes. What is black stays black
export function bright(c) {
  if (pastels.has(c)) return pastels.get(c)
  const [h,s,l] = hsl(c), k = c.slice(7)
  let out = c
  if (k!=='ff' && l>.9) out = '#2b2140'+k
  else if (l>=.07 && shine(c)<.36) out = h>20 && h<62 ? mixed(h+4,.95,.8)+k : mixed(h,Math.max(.55,Math.min(.9,s*1.6)),l<.2 ? .87 : l<.3 ? .94 : .86)+k
  pastels.set(c,out)
  return out
}

// --- The rules of the style sheet -------------------------------------------------------------------------------

const every = {own:{},before:{},after:{}} // all rules, by what the element must have at least
let active = {}, count = 0
export const kinds = {} // the movements that never end: @keyframes
// What must stand around an element before a rule is worth a closer look
const around = steps => steps.slice(0,-1).filter((q, i) => ' >'.includes(steps[i+1].link) && q.keys.length===1 && q.keys[0]!=='*' && !(i+1<steps.length && steps.slice(i+1).some(n => !' >'.includes(n.link)))).map(q => q.keys[0])
function learn(text, media) {
  let i = 0
  while (i<text.length) {
    const open = text.indexOf('{',i)
    if (open<0) break
    const head = text.slice(i,open).trim()
    let deep = 1, end = open+1
    while (deep) { const c = text[end++]; if (c==='{') deep++; if (c==='}') deep-- }
    const inner = text.slice(open+1,end-1)
    i = end
    if (head.startsWith('@media')) { learn(inner,[...media,split(head.slice(6).trim(),',')]); continue }
    if (head.startsWith('@keyframes')) { kinds[head.slice(10).trim()] = [...inner.matchAll(/([\d.%,\sfromt]+)\{([^}]*)\}/g)].flatMap(([,at,what]) => at.split(',').map(a => ({offset:a.trim()==='from' ? 0 : a.trim()==='to' ? 1 : parseFloat(a)/100,...Object.fromEntries(split(what,';').map(d => d.split(':').map(x => x.trim())))}))).sort((a, b) => a.offset-b.offset); continue }
    if (head.startsWith('@')) continue
    const list = split(inner,';').map(d => { const at = d.indexOf(':'), k = d.slice(0,at).trim(); let v = d.slice(at+1).trim(); const strong = v.endsWith('!important'); if (strong) v = v.slice(0,-10).trim(); return [k,v,strong] })
    const soft = list.filter(d => !d[2]), hard = list.filter(d => d[2])
    for (const steps of parse(head.replace(/\s+/g,' '))) {
      if (steps.pseudo==='placeholder') continue
      const to = every[steps.pseudo ?? 'own'], w = steps.weight[0]*1e4+steps.weight[1]*100+steps.weight[2]
      for (const [d,more] of [[soft,0],[hard,1e7]]) if (d.length) { const rule = {id:++count,steps,media,list:d,rank:more+w+count/1e5,need:around(steps)}; for (const k of steps.keys) (to[k] ??= []).push(rule) }
    }
  }
}
const asks = new Map()
function fitsWindow(media) {
  for (const any of media) if (!any.some(q => {
    if (!asks.has(q)) asks.set(q,split(q.replace(/ and /g,',').replace(/\s/g,''),',').map(p => p.slice(1,-1).split(':')))
    return asks.get(q).every(([k,v]) => k==='prefers-reduced-motion' ? world.calm : k==='min-width' ? world.width>=parseFloat(v) : k==='max-width' ? world.width<=parseFloat(v) : k==='min-height' ? world.height>=parseFloat(v) : world.height<=parseFloat(v))
  })) return false
  return true
}

// What a browser does without being told
const block = 'display:block'
const usual = {}
for (const t of ['div','section','article','header','footer','aside','nav','p','h1','h2','h3','h4','ul','li','dl','dt','dd','canvas','body']) usual[t] = [['display','block']]
for (const t of ['h1','h2','h3','h4']) usual[t].push(['font-weight','700'])
for (const t of ['b','strong']) usual[t] = [['font-weight','bolder']]
for (const t of ['i','em']) usual[t] = [['font-style','italic']]
usual.small = [['font-size','smaller']]
usual.s = [['text-decoration','line-through']]
usual.button = [['display','inline-block'],['text-align','center'],['cursor','pointer']]
usual.input = [['display','inline-block']]
usual.output = []
usual.canvas = [['display','inline']]

// Only the rules that count for this size of the window
function sift() {
  for (const k of Object.keys(every)) for (const loose of [true,false]) { const to = active[k+loose] = new Map(); for (const [key,list] of Object.entries(every[k])) { const left = list.filter(r => r.steps.loose===loose && fitsWindow(r.media)); if (left.length) to.set(key,left) } }
}
// What stands around the element that is being looked at
let path = new Map(), turn = 0
const keysOf = o => o.keys3 ??= [o.tag,...o.classes().map(c => '.'+c),...[...o.attrs.keys()].filter(k => matters(o,k)).map(k => k==='id' ? '#'+o.get('id') : '['+k)]
// The element in one line, as far as a selector can see it
const signOf = o => { if (!o.sign3) { let text = keysOf(o).join(); for (const k of o.attrs.keys()) if (valued.has(k) && matters(o,k)) text += '|'+o.attrs.get(k); o.sign3 = text } return o.sign3 }
const signs = new Map([['',0]]), way = [0] // the same for everything around it: a number for each different way through the page
export const wayNow = () => way.at(-1)
const enter = o => {
  for (const k of keysOf(o)) path.set(k,(path.get(k) ?? 0)+1)
  const text = way.at(-1)+'>'+signOf(o)
  let n = signs.get(text)
  if (n===undefined) signs.set(text,n = signs.size)
  way.push(n)
}
const leave = o => { way.pop(); for (const k of keysOf(o)) path.set(k,path.get(k)-1) }
export const within = (o, run) => { enter(o); const out = run(); leave(o); return out }
export function start(o) { path = new Map(); way.length = 1; turn++; const up = []; for (let p = o.parentElement; p; p = p.parentElement) up.unshift(p); up.forEach(enter) }
function pick(o, from, out) {
  const look = list => { if (list) next: for (const r of list) { for (const k of r.need) if (!path.get(k)) continue next; if (!out.includes(r) && fitsOne(o,r.steps)) out.push(r) } }
  look(from.get('*'))
  for (const k of keysOf(o)) look(from.get(k))
  return out
}
function rulesFor(o, kind) {
  const up = o.parentElement ?? o
  if (up.turn3!==turn) { up.turn3 = turn; up.like3 = new Map() }
  const same = kind+signOf(o)
  let list = up.like3.get(same)
  if (!list) up.like3.set(same,list = pick(o,active[kind+true],[]))
  const out = pick(o,active[kind+false],[...list])
  return out.length>1 ? out.sort((a, b) => a.rank-b.rank) : out
}

// --- From words to values ------------------------------------------------------------------------------------------

const four = v => { const p = split(v); return [p[0],p[1] ?? p[0],p[2] ?? p[0],p[3] ?? p[1] ?? p[0]] }
const sides = ['top','right','bottom','left']
const camel = k => k.replace(/-(\w)/g,(_, c) => c.toUpperCase())
// One line of the style sheet can mean several things at once
function spread(k, v, put) {
  if (k==='margin' || k==='padding') { const f = four(v); sides.forEach((s, i) => put(k+'-'+s,f[i])); return }
  if (k==='inset') { const f = four(v); sides.forEach((s, i) => put(s,f[i])); return }
  let m
  if ((m = /^(margin|padding)-(block|inline)$/.exec(k))) { const [a,b = a] = split(v), [x,y] = m[2]==='block' ? ['top','bottom'] : ['left','right']; put(m[1]+'-'+x,a); put(m[1]+'-'+y,b); return }
  if (k==='gap') { const [a,b = a] = split(v); put('row-gap',a); put('column-gap',b); return }
  if (k==='border' || k==='border-block' || k==='border-bottom') {
    const p = split(v), wide = v==='0' || v==='none' ? '0' : p[0], c = p.find(x => /^(#|rgb|color|transparent|current)/.test(x)) ?? 'currentColor'
    for (const s of k==='border' ? sides : k==='border-block' ? ['top','bottom'] : ['bottom']) { put('border-'+s,wide); put('border-'+s+'-color',c) }
    return
  }
  if (k==='border-color') { for (const s of sides) put('border-'+s+'-color',v); return }
  if (k==='background') {
    put('background-color','transparent'); put('background-image','none')
    if (v==='none') return
    if (v.includes('gradient(') || v.includes('url(')) put('background-image',v); else put('background-color',split(v)[0])
    return
  }
  if (k==='flex') { const p = split(v); if (v==='none') { put('flex-grow','0'); put('flex-shrink','0'); put('flex-basis','auto') } else if (p.length===1) { put('flex-grow',p[0]); put('flex-shrink','1'); put('flex-basis','0px') } else { put('flex-grow',p[0]); put('flex-shrink',p[1]); put('flex-basis',p[2] ?? '0px') } return }
  if (k==='grid-area') { const p = v.split('/'); put('grid-row',p[0]+(p[2] ? '/'+p[2] : '')); put('grid-column',(p[1] ?? 'auto')+(p[3] ? '/'+p[3] : '')); return }
  if (k==='grid-template') { const [a,b] = split(v,'/'); put('grid-template-rows',a); put('grid-template-columns',b); return }
  if (k==='overflow') { const [a,b = a] = split(v); put('overflow-x',a); put('overflow-y',b); return }
  if (k==='place-items') { const p = v.split(' '); put('align-items',p[0]); put('justify-items',p[1] ?? p[0]); return }
  if (k==='font') {
    if (/(^| )inherit$/.test(v)) { for (const p of ['font-size','font-weight','line-height','font-style']) put(p,'inherit'); return } // also when only the name of the font says so
    const [w,size] = split(v), [a,b] = size.split('/')
    put('font-weight',w); put('font-size',a); put('line-height',b ?? 'normal'); put('font-style','normal')
    return
  }
  if (k==='border-radius') { if (v==='inherit') { put('radius','inherit'); return } put('radius',four(v).map((x, i, f) => f[i]).join(' ')); return }
  if (k==='border-bottom-left-radius') { put('radius','0 0 0 '+v); return }
  put(k,v)
}
const down = ['color','size','weight','italic','spacing','line','align','upper','white','balance','bold','seen','pointer','fill','stroke','strokeWidth','strokeCap','strokeJoin','paintOrder','cursor','raw','day','night']
const zero = [0,0,0,0]
// What is true if nobody says anything
const plain = {display:'inline',position:'static',top:'auto',right:'auto',bottom:'auto',left:'auto',width:'auto',height:'auto',minWidth:'auto',minHeight:'auto',maxWidth:null,maxHeight:null,margin:zero,padding:zero,border:zero,borderColor:null,radius:null,
  back:null,backImage:null,shadow:null,outline:null,opacity:1,z:null,isolate:false,float:false,overX:'visible',overY:'visible',clip:null,ratio:null,turn:null,shift:null,origin:null,order:0,
  rowGap:0,columnGap:0,wrap:false,column:false,grow:0,shrink:1,basis:'auto',alignItems:'normal',safe:false,alignSelf:'auto',alignContent:'normal',justifyContent:'normal',justifyItems:'normal',justifySelf:'auto',
  rows:null,columns:null,row:null,col:null,lift:0,strike:false,cover:false,clay:null,ease:null,play:null,content:null}
const root = {...plain,color:'#f6f7ffff',raw:'#f6f7ffff',day:false,night:false,size:15,weight:700,italic:false,spacing:0,line:1.4,align:'left',upper:false,white:'normal',balance:false,bold:false,seen:true,pointer:true,fill:'#000000ff',stroke:'none',strokeWidth:'1',strokeCap:'butt',strokeJoin:'miter',paintOrder:'normal',cursor:'default',vars:{},parent:null}

const fill = (v, vars) => { for (let n = 0; v.includes('var(') && n<9; n++) { const at = v.lastIndexOf('var('), end = v.indexOf(')',at), [name,...rest] = v.slice(at+4,end).split(','); v = v.slice(0,at)+(vars[name.trim()] ?? rest.join(',') ?? '')+v.slice(end+1) } return v }

function compute(lists, parent, tag) {
  const vars = {...parent.vars}, d = {}
  for (const list of lists) for (const [k,v] of list) if (k.startsWith('--')) vars[k] = v
  for (const list of lists) for (const [k,v] of list) if (!k.startsWith('--')) spread(k,fill(v,vars),(p, x) => { d[p] = x })
  const s = {...plain,parent,vars}
  for (const k of down) s[k] = parent[k]
  const take = (k, to, how = v => v) => { const v = d[k]; if (v===undefined) return; s[to] = v==='inherit' ? parent[to] : how(v) }
  take('font-size','size',v => v==='smaller' ? parent.size/1.2 : length(v).f(parent.size,parent.size))
  const em = s.size, long = v => v==='auto' || v==='none' || v==='max-content' || v==='min-content' || v==='fit-content' ? v : measure(v,em)
  take('day','day',v => v==='on') // only in extra.css
  take('text-shadow','bold',v => v!=='none')
  take('color','raw',v => colour(v,parent.raw))
  take('background-color','back',v => { const c = colour(v,s.raw); return c.endsWith('00') ? null : s.day ? bright(c) : c })
  if (s.day && s.back?.endsWith('ff')) s.night = shine(s.back)<.02
  // White letters with a thick black line stay as they are
  s.color = s.day && !s.night && !s.bold ? inked(s.raw) : s.raw
  const paint = v => colour(v,s.color)
  take('font-weight','weight',v => v==='bolder' ? parent.weight>=600 ? 900 : 700 : v==='bold' ? 700 : v==='normal' ? 400 : +v)
  take('font-style','italic',v => v==='italic')
  take('letter-spacing','spacing',v => v==='normal' ? 0 : length(v).f(em,em))
  take('line-height','line',v => v==='normal' ? 1.445 : /^[\d.]+$/.test(v) ? +v : length(v).f(em,em)/em)
  take('text-align','align',v => v==='start' ? 'left' : v==='end' ? 'right' : v)
  take('text-transform','upper',v => v==='uppercase')
  take('white-space','white'); take('text-wrap','balance',v => v==='balance')
  take('text-decoration','strike',v => v==='line-through')
  take('visibility','seen',v => v!=='hidden'); take('pointer-events','pointer',v => v!=='none'); take('cursor','cursor')
  take('fill','fill',v => v==='none' ? v : paint(v)); take('stroke','stroke',v => v==='none' ? v : paint(v))
  take('stroke-width','strokeWidth')
  if (tag==='svg' && s.stroke==='#05050cff' && parseFloat(s.strokeWidth)>=3) { if (s.fill===s.color) s.fill = s.raw; s.color = s.raw } // signs with a thick line as well
  take('stroke-linecap','strokeCap'); take('stroke-linejoin','strokeJoin'); take('paint-order','paintOrder')
  take('display','display'); take('position','position')
  if (s.position==='absolute' || s.position==='fixed') if (s.display==='inline' || s.display==='inline-block') s.display = tag==='svg' || tag==='img' || tag==='canvas' ? s.display : 'block'
  for (const k of ['top','right','bottom','left','width','height','min-width','min-height']) take(k,camel(k),long)
  for (const k of ['max-width','max-height']) take(k,camel(k),v => v==='none' ? null : long(v))
  const four3 = (name, to, how) => { if (sides.some(x => d[name+'-'+x]!==undefined)) s[to] = sides.map(x => d[name+'-'+x]===undefined ? 0 : how(d[name+'-'+x])) }
  four3('margin','margin',long); four3('padding','padding',long); four3('border','border',v => length(v).f(em,0))
  if (s.border.some(n => n>0)) s.borderColor = sides.map(x => paint(d['border-'+x+'-color'] ?? 'currentColor'))
  take('radius','radius',v => split(v).map(long))
  if (d['background-image'] && d['background-image']!=='none') s.backImage = split(d['background-image'],',').filter(v => v.includes('gradient(')).map(v => gradient(v,v => colour(v,s.raw),em)).filter(Boolean)
  take('box-shadow','shadow',v => v==='none' ? null : split(v,',').map(x => { const p = split(x), inside = p.includes('inset'), n = p.filter(y => /^[-.\d]/.test(y)).map(y => length(y).f(em,0)), c = p.find(y => !/^[-.\d]/.test(y) && y!=='inset'); return [n[0],n[1],n[2] ?? 0,n[3] ?? 0,paint(c ?? 'currentColor'),inside] }))
  if (d.outline && d.outline!=='0') { const p = split(d.outline); s.outline = [length(p[0]).f(em,0),length(d['outline-offset'] ?? '0').f(em,0),paint(p[2])] }
  take('opacity','opacity',Number); take('z-index','z',v => v==='auto' ? null : +v)
  s.isolate = d.isolation==='isolate'
  take('float','float',v => v==='right')
  take('overflow-x','overX'); take('overflow-y','overY')
  if (d['clip-path']) s.clip = d['clip-path'].startsWith('polygon') ? d['clip-path'].slice(8,-1).split(',').map(p => p.trim().split(' ').map(n => parseFloat(n)/100)) : d['clip-path'].startsWith('inset(') && !d['clip-path'].includes('round') ? {inset:split(d['clip-path'].slice(6,-1)).map(n => parseFloat(n)/100)} : null
  take('aspect-ratio','ratio',v => { if (v==='auto') return null; const [a,b = 1] = v.split('/').map(Number); return a/b })
  take('transform','turn',v => v==='none' ? null : v)
  take('translate','shift',v => v.split(' ').map(long))
  take('transform-origin','origin',v => split(v).map(long))
  take('order','order',Number)
  take('row-gap','rowGap',long); take('column-gap','columnGap',long)
  s.wrap = d['flex-wrap']==='wrap'; s.column = d['flex-direction']==='column'
  take('flex-grow','grow',Number); take('flex-shrink','shrink',Number); take('flex-basis','basis',long)
  const flat = v => v.replace('safe ','')
  for (const k of ['align-items','align-self','align-content','justify-content','justify-items','justify-self']) take(k,camel(k),flat)
  s.safe = d['align-items']?.startsWith('safe')
  take('grid-template-rows','rows',v => tracks(v,em)); take('grid-template-columns','columns',v => tracks(v,em))
  take('grid-row','row',spot); take('grid-column','col',spot)
  take('vertical-align','lift',v => /^[-.\d]/.test(v) ? length(v).f(em,0) : 0)
  s.cover = d['object-fit']==='cover'
  take('clay','clay') // only in extra.css: flat, dent or roll
  if (d.transition && d.transition!=='none') { const e = {}; for (const t of split(d.transition,',')) { const [name,time,...rest] = split(t); e[name] = [seconds(time),seconds(rest.find(r => /^[.\d]+m?s$/.test(r)) ?? '0s'),rest.find(r => /^(ease|linear|cubic)/.test(r))] } s.ease = e }
  if (d.animation && d.animation!=='none') { const p = split(d.animation); s.play = [p[0],seconds(p[1]),seconds(d['animation-delay'] ?? '0s')] }
  if (d.content!==undefined) s.content = d.content.slice(1,-1)
  return s
}
const seconds = t => t.endsWith('ms') ? parseFloat(t)/1000 : parseFloat(t)
const spot = v => { const [a,b] = v.split('/').map(x => x.trim()), read = x => x===undefined || x==='auto' ? null : x.startsWith('span') ? {span:+x.slice(5)} : +x; return [read(a),read(b)] }
// The columns or rows of a grid: [least, most] for each one
function tracks(v, em) {
  if (v==='none') return null
  const one = t => { if (t.startsWith('minmax(')) { const [a,b] = split(t.slice(7,-1),','); return [size(a),size(b)] } if (t.endsWith('fr')) return ['auto',{fr:parseFloat(t)}]; const n = size(t); return [n,n] }
  const size = t => t.endsWith('fr') ? {fr:parseFloat(t)} : t==='auto' || t==='max-content' || t==='min-content' ? t : measure(t,em)
  return split(v).map(t => { if (!t.startsWith('repeat(')) return [one(t)]; const at = t.indexOf(','), n = t.slice(7,at).trim(), inner = split(t.slice(at+1,-1).trim()).map(one); return n.startsWith('auto') ? [{times:n,inner}] : Array.from({length:+n},() => inner).flat() }).flat()
}
// [kind, where from, where to or how large, stops]
function gradient(v, paint, em) {
  const inner = [...split(v.slice(v.indexOf('(')+1,-1),',')], stops = [], round = v.startsWith('radial')
  let head = null
  if (/,,|,\)$/.test(v)) return null // a colour that nobody has set
  if (!/^(#|rgb|transparent|var|current|color)/.test(inner[0])) head = inner.shift()
  for (const t of inner) { const [c,a] = split(t); stops.push([paint(c),a===undefined ? null : a.endsWith('%') ? parseFloat(a)/100 : {px:parseFloat(a)}]) }
  if (stops[0][1]===null) stops[0][1] = 0
  if (stops.at(-1)[1]===null) stops.at(-1)[1] = 1
  stops.forEach((s, i) => { if (s[1]===null) { let j = i; while (stops[j][1]===null) j++; s[1] = stops[i-1][1]+(stops[j][1]-stops[i-1][1])/(j-i+1) } })
  return {round,head,stops,em}
}

const none = []

// --- What everybody asks for ------------------------------------------------------------------------------------------

for (const css of globalThis.plain3 ? [sheet] : [sheet,extra]) learn(css.replace(/\/\*[^]*?\*\//g,''),[])
sift()
const top = new Map()
export function styleOf(o, parent) {
  const rules = rulesFor(o,'own'), own = Object.keys(o.styles).length ? Object.entries(o.styles).filter(([k]) => k!=='transform').map(([k,v]) => [k.startsWith('--') ? k : k.replace(/[A-Z]/g,c => '-'+c.toLowerCase()),v]) : none
  const key = o.tag+' '+rules.map(r => r.id).join()+(own.length ? '|'+own.join(';') : ''), box = (parent ?? {}).kept ??= new Map()
  let s = parent ? box.get(key) : top.get(key)
  if (!s) { s = compute([usual[o.tag] ?? [],...rules.map(r => r.list),own],parent ?? root,o.tag); (parent ? box : top).set(key,s) }
  return s
}
export function pseudoOf(o, which, parent) {
  const rules = rulesFor(o,which)
  if (!rules.length) return null
  const key = which+rules.map(r => r.id).join(), box = parent.kept ??= new Map()
  if (!box.has(key)) box.set(key,compute(rules.map(r => r.list),parent,'span'))
  const s = box.get(key)
  return s.content===null || s.display==='none' ? null : s
}
// What the style sheet says about one part of a drawing, without what it gets from around it
export const extraRules = o => rulesFor(o,'own').flatMap(r => r.list).filter(([k]) => k!=='transition')
// A new window size changes everything that was worked out before
export let size = 0
export const forget = () => { size++; world.looked++; top.clear(); sift() }
export { root }
// The style of an element far up, with everything around it
export function styleUp(o) { if (!o) return null; const up = styleUp(o.parentElement); start(o); return styleOf(o,up) }
