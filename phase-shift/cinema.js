// The camera of the field: it travels to a boss when it enters, and leans in on the last hit of a wave.
// A view is {x, y, k}: what lies in the middle of the picture and how much larger everything is.
// film: how far the camera has come to a boss, and who: where they and you stand. Only the 3D version needs these two.
import { figure } from './figures.js'
import { clamp } from './math.js'

const soft = k => { k = clamp(k,0,1); return k*k*(3-2*k) }
// Zooms into a point in one straight way. p: 0 the whole field, 1 all the way there. The edge of the field never shows.
export function closer(g, at, zoom, p) {
  const k = zoom**p, q = zoom===1 ? 0 : (1-1/k)/(1-1/zoom), w = g.width/2, h = g.height/2
  const x = clamp(at.x,w/zoom,g.width-w/zoom), y = clamp(at.y,h/zoom,g.height-h/zoom)
  return {x:w+(x-w)*q,y:h+(y-h)*q,k}
}

// --- A boss enters, and its second phase -----------------------------------------------------------------

// When the camera leaves, when it is there, when it goes back and when all is over. land: the moment everything shakes.
export const film = {go:.25,there:1,back:3.3,end:4.2,land:1.15}
export const shift = {go:0,there:.5,back:1.65,end:2.3,land:.8}
// Time stands still in the fight while this runs.
// list: who it is about · box: the element with the bars and the title · name, title, over: the three lines · foe: it has defeated you before
// kind: 'enter' or 'shift'. The 3D version lets a boss fall from the sky or burst with new power at these times.
function scene(g, box, kind, list, {calm = false, name, title = '', over, foe = false}) {
  const at = {x:0,y:0}, spots = list.flatMap(o => [o,...o.parts ?? []]), two = spots.length>1, when = kind==='enter' ? film : shift
  for (const p of spots) { at.x += p.x/spots.length; at.y += p.y/spots.length }
  // Two of them have to fit in between the black bars
  const span = k => Math.max(...spots.map(p => p[k]))-Math.min(...spots.map(p => p[k]))+130
  const who = {x:at.x,y:at.y,r:list[0]?.r ?? 30,wide:two ? span('x') : 0,me:{x:g.hero.x,y:g.hero.y}}
  const zoom = two ? Math.max(1,Math.min(1.3,g.width/span('x'),.78*g.height/span('y'))) : 1.75
  if (g.width>g.height && !two) at.x -= .17*g.width/zoom // the name has the left side for itself
  box.toggleAttribute('data-two',two)
  box.toggleAttribute('data-foe',foe)
  box.dataset.kind = kind
  let time = 0
  const [small,big,line] = box.querySelectorAll('small,b,em')
  small.textContent = over
  big.textContent = name
  line.textContent = title
  box.toggleAttribute('data-on',true)
  const stop = () => { box.toggleAttribute('data-on',false); if (kind==='enter') for (const o of list) o.born = Math.min(o.born,.02) }
  return {
    // Only after a moment, so that a click from the last wave does not end it at once
    skip() { if (time>.7 && time<when.back) time = when.back },
    stop,
    // Answers with the view, or nothing when it is over
    step(dt) {
      if (time<when.land && time+dt>=when.land) g.say('boom')
      time += dt
      if (time>=when.back) box.toggleAttribute('data-on',false)
      if (time>=when.end || calm && time>=when.back+.3) { stop(); return null }
      if (kind==='enter') for (const o of list) o.born = Math.max(.02,o.born-dt*1.1)
      g.fx = g.fx.filter(f => (f.left -= dt)>0)
      if (calm) return closer(g,at,1,0)
      const p = soft((time-when.go)/(when.there-when.go))*(1-soft((time-when.back)/(when.end-when.back)))
      return {...closer(g,at,zoom,p),film:p,who,kind,beat:time,land:when.land,list}
    }
  }
}
export const entrance = (g, box, more) => scene(g,box,'enter',g.foes.filter(o => o.boss),more)
export const second = (g, box, o, more) => scene(g,box,'shift',[o],more)

// --- Your ultimate ability -----------------------------------------------------------------------------

// How high the eyes are in the drawing of each figure
const gaze = {hunter:20,bulwark:15,weaver:21.8,dancer:18.6,swarm:21,time:19.6}
// Lines of speed: long wedges from both ends, always the same ones
const rush = Array.from({length:22},(_, i) => {
  const y = (i%11+.5)*10/11+Math.sin(i*5.3)*.35, w = .1+.32*Math.abs(Math.sin(i*2.9)), far = 26+17*Math.abs(Math.sin(i*1.7)), x = i<11 ? 0 : 100
  return `<path d="M${x} ${(y-w).toFixed(2)}L${(i<11 ? far : 100-far).toFixed(1)} ${y.toFixed(2)}L${x} ${(y+w).toFixed(2)}z" fill="${i%3 ? '#fff' : '#05050c'}"/>`
}).join('')
// A strip as in a comic with the eyes of your figure. It lies ready in the box until R is pressed.
export function strip(box, {id, c}) {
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
