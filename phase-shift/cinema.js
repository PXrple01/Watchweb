// The camera of the field: it travels to a boss when it enters, and leans in on the last hit of a wave.
// A view is {x, y, k}: what lies in the middle of the picture and how much larger everything is.
import { clamp } from './math.js'

const soft = k => { k = clamp(k,0,1); return k*k*(3-2*k) }
// Zooms into a point in one straight way. p: 0 the whole field, 1 all the way there. The edge of the field never shows.
export function closer(g, at, zoom, p) {
  const k = zoom**p, q = zoom===1 ? 0 : (1-1/k)/(1-1/zoom), w = g.width/2, h = g.height/2
  const x = clamp(at.x,w/zoom,g.width-w/zoom), y = clamp(at.y,h/zoom,g.height-h/zoom)
  return {x:w+(x-w)*q,y:h+(y-h)*q,k}
}

// --- A boss enters ------------------------------------------------------------------------------------

export const film = {go:.15,there:1.15,back:2.45,end:3.35}
// Time stands still in the fight while this runs.
// box: the element with the bars and the title · name, title, over: the three lines · foe: it has defeated you before
export function entrance(g, box, {calm = false, name, title, over, foe = false}) {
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

// --- The last hit of a wave ------------------------------------------------------------------------------

// Time gets slow and comes back softly. Answers [how fast the fight runs, the view], or nothing at the end.
export function lastHit(g, {x, y, boss}) {
  const end = boss ? 1.5 : .85
  let time = 0
  return dt => {
    time += dt
    const k = time/end
    if (k>=1) return null
    return [.2+.8*soft((k-.4)/.6),closer(g,{x,y},boss ? 1.22 : 1.09,Math.sin(Math.PI*soft(k))**2)]
  }
}
