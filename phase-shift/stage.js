// The menus around a run: a large figure on the left, the rank on the right. index.js puts both next to
// the card in the middle. At a pause time stands still: the ring with the items and the tape run out.
import { figure } from './figures.js'
import { rank, tiers } from './game.js'
import { heroOf, heroes } from './heroes.js'
import { emblem, tint } from './ranks.js'

const cuts = 9 // so many slices a figure is made of while it changes
const portal = `<svg class="phase-portal" viewBox="0 0 200 60">${[[96,27,.16,0],[96,27,0,1.2],[74,20,0,2.4],[50,13,.22,0]].map(([x,y,fill,line]) => `<ellipse cx="100" cy="30" rx="${x}" ry="${y}" fill="currentColor" fill-opacity="${fill}" stroke="currentColor" stroke-opacity=".75" stroke-width="${line}"/>`).join('')}</svg>`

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
  next.innerHTML = `<i></i>${portal}<div>${figure('hero:'+id)}</div>`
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
export function crest(score, {t, number, more = ''}) {
  const name = rank(score), next = tiers.find(([n]) => n>score), [from] = tiers.findLast(([n]) => n<=score)
  const part = next ? (score-from)/(next[0]-from) : 1, all = 2*Math.PI*46*.75
  const arc = (c, length) => `<circle cx="50" cy="50" r="46" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${length.toFixed(2)} 400" transform="rotate(135 50 50)"/>`
  return `<div class="phase-crest"><svg viewBox="0 0 100 100" aria-hidden="true">${arc('#35305f',all)}${part>.004 ? arc(tint(name),all*part) : ''}</svg>${emblem(name)}${next ? `<span aria-hidden="true">${emblem(next[1])}</span>` : ''}</div>
    <h2>${name}</h2><strong>${number(score)}</strong>
    <p>${next ? t(`noch ${number(next[0]-score)} bis ${next[1]}`,`${number(next[0]-score)} to ${next[1]}`) : t('Höchster Rang','Top tier')}</p>${more}`
}

// --- Pause ------------------------------------------------------------------------------------------------

// The run is a tape: the left reel gets smaller, the right one larger. part: how much has been played
export function tape(part, title, below) {
  const reel = (x, much) => {
    const r = Math.sqrt(15**2+(33**2-15**2)*much) // the same tape, only on another reel
    return {r,svg:`<circle cx="${x}" cy="42" r="${r.toFixed(1)}" fill="#37316b"/><circle cx="${x}" cy="42" r="${(r*.5+7.5).toFixed(1)}" fill="none" stroke="#4d4690"/>
      <g class="phase-hub" style="transform-origin:${x}px 42px"><circle cx="${x}" cy="42" r="12" fill="#c9afff"/>${[0,60,120].map(a => `<path d="M${x-1.6} 32h3.2v20h-3.2z" fill="#1a1738" transform="rotate(${a} ${x} 42)"/>`).join('')}<circle cx="${x}" cy="42" r="5.5" fill="#1a1738"/></g>`}
  }
  const left = reel(52,1-part), right = reel(248,part)
  return `<svg class="phase-tape" viewBox="0 0 300 84" role="img" aria-label="${title} ${below}"><rect x="1" y="1" width="298" height="82" rx="15" fill="#0f1025" stroke="#4a4478" stroke-width="1.5"/>
    <path d="M52 ${(42+left.r).toFixed(1)}L248 ${(42+right.r).toFixed(1)}" stroke="#6a60b8" stroke-width="1.6"/>${left.svg}${right.svg}
    <text x="150" y="38" text-anchor="middle" fill="#fff" font-size="19" font-weight="800">${title}</text><text x="150" y="55" text-anchor="middle" fill="#d0cce8" font-size="12.5" font-weight="600">${below}</text></svg>`
}

// The items lie around the figure like the hours on a dial, every slot has its place. names: what they are called
export function ring(box, list, names, places) {
  const all = Math.max(places,list.length), gap = 240/(all-1), at = i => -120+i*gap
  const spot = (a, r) => [50+r*Math.sin(a*Math.PI/180),50-r*Math.cos(a*Math.PI/180)]
  const marks = Array.from({length:(all-1)*4+1},(_, i) => { const a = -120+i*gap/4, [x,y] = spot(a,42), [u,v] = spot(a,i%4 ? 40.7 : 39.8); return `M${x.toFixed(2)} ${y.toFixed(2)}L${u.toFixed(2)} ${v.toFixed(2)}` }).join('')
  const [x,y] = spot(-120,42), [u,v] = spot(120,42)
  box.toggleAttribute('data-ring',true)
  box.insertAdjacentHTML('beforeend',`<div class="phase-ring" style="color:${heroOf[box.dataset.figure].c}"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M${x.toFixed(2)} ${y.toFixed(2)}A42 42 0 1 1 ${u.toFixed(2)} ${v.toFixed(2)}${marks}" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width=".45"/></svg>
    ${Array.from({length:all},(_, i) => { const [x,y] = spot(at(i),42), o = list[i], place = `style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"`; return o ? `<button data-item="${i}" class="${o.k}" aria-label="${names[i]}" ${place}><img src="${o.src}" alt="" draggable="false"></button>` : `<i ${place}></i>` }).join('')}</div>`)
}

// Time stops: whatever turns runs out slowly, all at the same moment
export function runOut(root) {
  const turn = (o, from) => o.animate([{transform:`rotate(${from}deg)`},{transform:'none'}],{duration:1900,easing:'cubic-bezier(.12,.62,.16,1)'})
  for (const o of root.querySelectorAll('.phase-ring')) { turn(o,-80); for (const x of o.querySelectorAll('button>img')) turn(x,80) }
  for (const o of root.querySelectorAll('.phase-hub')) turn(o,660)
}
