// What the menus around a run show: the large figure, the ring of its items, your rank, the land behind the start menu
// and the line that says how far you are. index.js puts them together. At a pause time stands still: the ring runs out.
import { row } from './bolts.js'
import { figure } from './figures.js'
import { rank, tiers } from './game.js'
import { heroOf, heroes } from './heroes.js'
import { ink } from './ink.js'
import { emblem } from './ranks.js'

const cuts = 9 // so many slices a figure is made of while it changes
const portal = `<svg class="phase-portal" viewBox="0 0 200 60"><ellipse cx="100" cy="30" rx="96" ry="27" fill="${ink}" fill-opacity=".34" stroke="${ink}" stroke-width="6.5"/>${[[96,27,.2,2.2],[70,18.5,.16,0]].map(([x,y,fill,line]) => `<ellipse cx="100" cy="30" rx="${x}" ry="${y}" fill="currentColor" fill-opacity="${fill}" stroke="currentColor" stroke-width="${line}"/>`).join('')}</svg>`

// Puts a figure on the left side. The one before slides apart in slices, the new one comes together from
// the other side, the same way as you went through the row.
// dim: it is still locked
export function enter(box, id, {calm, dim} = {}) {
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

// The rank as a large sign
export function crest(score, {t, number}) {
  const name = rank(score), next = tiers.find(([n]) => n>score)
  return `<div class="phase-crest">${emblem(name)}</div><h2>${name}</h2><strong>${number(score)}</strong>
    <p>${next ? t(`noch ${number(next[0]-score)} bis ${next[1]}`,`${number(next[0]-score)} to ${next[1]}`) : t('Höchster Rang','Top tier')}</p>`
}
// How far the run has come, with a sign at every tenth wave
export function way(wave, all, t) {
  const part = Math.min(1,wave/all), at = (n, more = '') => `style="left:${(100*n).toFixed(1)}%" ${more}`, text = t(`Welle ${wave} von ${all}`,`Wave ${wave} of ${all}`)
  return `<div class="phase-way" role="img" aria-label="${text}"><b ${at(Math.min(.92,Math.max(.08,part)))}>${text}</b><i><u style="transform:scaleX(${part.toFixed(3)})"></u></i>${Array.from({length:9},(_, i) => `<span ${at((i+1)/10,(i+1)/10<=part ? 'data-on' : '')}></span>`).join('')}<em ${at(part)}></em></div>`
}

// --- The land behind the start menu, without 3D -----------------------------------------------------------------
const tree = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})" stroke="${ink}" stroke-width="5" stroke-linejoin="round"><path d="M-9 0L-5 -50H7L11 0z" fill="#5b3a57"/><path d="M-62 -52C-84 -84 -58 -118 -32 -112C-22 -146 34 -148 42 -112C72 -116 86 -76 60 -52C34 -38 -38 -38 -62 -52z" fill="#e27fb4"/><path d="M-34 -96C-22 -120 20 -122 30 -102" fill="none" stroke="#f5b0d2" stroke-width="7" stroke-linecap="round"/></g>`
const gate = `<g fill="#c8324a" stroke="${ink}" stroke-width="5" stroke-linejoin="round"><path d="M-66 0L-60 -116H-44L-46 0zM66 0L60 -116H44L46 0z"/><path d="M-76 -84H76V-70H-76z"/><path d="M-104 -132C-50 -114 50 -114 104 -132L98 -108C50 -98 -50 -98 -98 -108z" fill="#2b2147"/></g>`
export const scenery = `<div class="phase-land" aria-hidden="true"><div class="phase-large-moon"></div><svg viewBox="0 0 1600 560" preserveAspectRatio="xMidYMax slice">
  <path d="M0 250C160 170 300 190 420 232C560 150 760 160 900 226C1060 150 1260 130 1600 220V560H0z" fill="#8a63c9"/><path d="M0 330C200 262 380 268 560 318C760 250 1000 262 1180 322C1330 272 1480 272 1600 300V560H0z" fill="#744eb4"/>
  ${tree(60,400,1.25)}${tree(720,396,.8)}<g transform="translate(905 400) scale(1.05)">${gate}</g>${tree(1130,400,1.3)}${tree(1420,402,1.5)}
  <path d="M0 392H1600V560H0z" fill="#4a3c8c"/><path d="M0 392H1600" stroke="${ink}" stroke-width="12"/><path d="M0 391H1600" stroke="#e6b45c" stroke-width="5"/>
  <path d="M0 436H1600M0 494H1600M340 396L180 560M620 396L540 560M900 396V560M1180 396L1270 560M1460 396L1640 560M60 396L-180 560" stroke="#3a2e74" stroke-width="4"/></svg></div>`
// The same land in the small pictures of the three moons
export const hills = `<svg viewBox="0 0 168 104" preserveAspectRatio="none" aria-hidden="true"><path d="M0 76C18 62 40 64 56 76C76 58 104 62 118 74C134 62 154 64 168 70V104H0z" fill="#8a63c9"/><path d="M0 92C30 80 56 84 82 92C112 82 140 84 168 90V104H0z" fill="#6d48ac"/><path d="M6 92C0 82 12 74 20 80C30 72 42 84 34 92zM132 96C126 84 138 74 148 80C160 74 172 88 162 96z" fill="#e27fb4"/></svg>`
// The fight behind a pause, out of focus: it is painted very small and drawn large again, so no filter has to run
export function soften(to, from) {
  if (!to?.toDataURL || !from.width) return
  const pen = to.getContext('2d'), w = to.width = 160, h = to.height = Math.max(1,Math.round(160*from.height/from.width))
  pen.drawImage(from,0,0,w,h)
  pen.globalAlpha = .5
  for (const d of [1,2,3]) for (const [x,y] of [[d,0],[-d,0],[0,d],[0,-d]]) pen.drawImage(to,x,y)
}

// --- Pause ------------------------------------------------------------------------------------------------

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
export function ring(box, list, names, places, ties = []) {
  const all = Math.max(places,list.length), gap = 240/(all-1), at = i => -120+i*gap, used = {}
  const spot = (a, r) => [50+r*Math.sin(a*Math.PI/180),50-r*Math.cos(a*Math.PI/180)]
  const [x,y] = spot(-120,42), [u,v] = spot(120,42)
  const bolts = ties.map(({id,at:own,c,k}, i) => {
    const w = .75+k*.22, d = own.length>1 ? own.slice(1).map((b, n) => { const pair = own[n]+' '+b; used[pair] = (used[pair] || 0)+1; return flash(spot(at(own[n]),42),spot(at(b),42),id+n,.8-.24*used[pair]) }).join('') : burst(spot(at(own[0]),42))
    return `<g data-tie="${i}" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" stroke="${ink}" stroke-width="${(w+1.7).toFixed(2)}"/><path d="${d}" stroke="${c}" stroke-width="${w.toFixed(2)}"/></g>`
  }).join('')
  box.toggleAttribute('data-ring',true)
  box.insertAdjacentHTML('beforeend',`<div class="phase-ring" style="color:${heroOf[box.dataset.figure].c}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M${x.toFixed(2)} ${y.toFixed(2)}A42 42 0 1 1 ${u.toFixed(2)} ${v.toFixed(2)}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width=".45"/>${bolts}</svg>
    ${Array.from({length:all},(_, i) => { const [x,y] = spot(at(i),42), o = list[i], place = `style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"`; return o ? `<button data-item="${i}" class="${o.k}" aria-label="${names[i]}" ${place}>${o.inner}</button>` : `<i ${place}></i>` }).join('')}</div>`)
}

// Time stops: whatever turns runs out slowly, all at the same moment
export function runOut(root) {
  const turn = (o, from) => o.animate([{transform:`rotate(${from}deg)`},{transform:'none'}],{duration:1900,easing:'cubic-bezier(.12,.62,.16,1)'})
  for (const o of root.querySelectorAll('.phase-ring')) { turn(o,-80); for (const x of o.querySelectorAll('button>img')) turn(x,80); for (const x of o.querySelectorAll('.phase-part')) x.animate([{opacity:0},{opacity:1}],{duration:500,delay:1300,fill:'backwards'}) }
}
