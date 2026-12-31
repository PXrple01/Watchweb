// Lightning around the items of every combo you carry. Each combo has its own colour, and the
// stronger it is, the thicker, longer and wilder is its lightning.
import { force, inside } from './combos.js'
import { symbol } from './view.js'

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
export function row(text) {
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

// The same for something in your bag, which can be two items in one
export const boltsOf = (g, b) => bolts(g,b.id,b.mate && g.pairs.filter(c => c.need.includes(b.id) || c.need.includes(b.mate.id)))

// The combos something in your bag belongs to, and what they do
export const tied = (g, b) => g.pairs.filter(c => inside([b]).some(x => c.need.includes(x.id)))
export const bonds = (g, b, {t, say}) => tied(g,b).map(c => `<p class="phase-bond" style="--tie:${tints(g)(c)}">${symbol('bolt')}<b>${t(c.de,c.en)}</b> ${say(t(c.text.de,c.text.en))}</p>`).join('')

export const tints = (g, more) => { const all = coloursOf(g,more); return c => colours[all.get(c.id)] }

// The lightning for an item in the bag, or nothing. more: the combos a card in the shop would complete
export function bolts(g, id, more) {
  const mine = more ?? g.pairs.filter(c => c.need.includes(id))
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
