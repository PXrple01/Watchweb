// The cassette ritual: insert, eject, shuffle. Everything here is decoration.
// Pages are already usable while an animation runs, and reduced motion skips it.
const calm = matchMedia('(prefers-reduced-motion:reduce)')
export const still = () => calm.matches || document.hidden
const glide = 'cubic-bezier(.22,.74,.24,1)'
const pause = ms => new Promise(done => setTimeout(done,ms))

// Same list of functions in every keyframe, so the browser can interpolate them.
const place = (x,y,squash,turn,scale) => `translate(${x}px,${y}px) scale(1,${squash}) rotate(${turn}deg) scale(${scale})`
function route(from, scene) {
  return [scene.left+scene.width/2-from.left-from.width/2, scene.top+scene.height/2-from.top-from.height/2,
    Math.min(scene.height*.8/from.width, scene.width*.5/from.height)]
}

// Remember the tape before the shelf disappears.
export function lift(tape) {
  if (still() || !tape) return null
  const rect = tape.getBoundingClientRect()
  const copy = tape.cloneNode(true)
  copy.classList.add('flying')
  copy.setAttribute('aria-hidden','true')
  copy.tabIndex = -1
  Object.assign(copy.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'})
  return {copy,rect}
}

export function insert({copy,rect}, scene) {
  const [x,y,scale] = route(rect,scene.getBoundingClientRect())
  document.body.append(copy)
  copy.animate([
    {transform:place(0,0,1,0,1), easing:'cubic-bezier(.5,0,.2,1)'},
    {transform:place(x,y,1,90,scale), offset:.62, easing:'cubic-bezier(.6,0,.9,.5)'},
    {transform:place(x,y,0,90,scale)}
  ],{duration:620,fill:'forwards'}).finished.catch(()=>{}).finally(()=>copy.remove())
  // The slot lights up, widens and opens like an old television.
  scene.animate([
    {clipPath:'inset(49.6% 50% 49.6% 50% round 6px)', filter:'brightness(4)', easing:glide},
    {clipPath:'inset(49.2% 12% 49.2% 12% round 6px)', filter:'brightness(4)', offset:.35, easing:glide},
    {clipPath:'inset(0% 0% 0% 0% round 12px)', filter:'brightness(1)'}
  ],{duration:720,delay:400,fill:'backwards'})
  for (const el of document.querySelectorAll('.crumbs,.chapters')) {
    el.animate([{opacity:0,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:420,delay:560,easing:glide,fill:'backwards'})
  }
}

export function eject(tape, scene) {
  if (still() || !tape || !scene) return
  const [x,y,scale] = route(tape.getBoundingClientRect(),scene)
  tape.parentElement.style.zIndex = 5
  tape.animate([
    {transform:place(x,y,0,90,scale), easing:'cubic-bezier(.2,.7,.4,1)'},
    {transform:place(x,y,1,90,scale), offset:.28, easing:'cubic-bezier(.5,0,.15,1)'},
    {transform:place(0,0,1,0,1)}
  ],{duration:760}).finished.catch(()=>{}).finally(()=>{ tape.parentElement.style.zIndex = '' })
}

// The tapes turn from their spines to the front, one after another.
export function arrive(tapes) {
  if (still()) return
  tapes.forEach((tape,i) => {
    const delay = Math.min(i,9)*65
    tape.animate([{opacity:0,translate:'0 40px'},{opacity:1,translate:'0 0'}],{duration:520,delay,easing:glide,fill:'backwards'})
    tape.querySelector('.kt-case').animate([{transform:'rotateZ(0deg) rotateX(4deg) rotateY(-88deg)'}],
      {duration:900,delay,easing:glide,fill:'backwards'})
  })
}

// Light falls on the foil where the pointer is, and the case leans towards it.
export function foil(tape) {
  if (!matchMedia('(hover:hover)').matches) return
  tape.addEventListener('pointermove', e => {
    if (e.pointerType!=='mouse' || still() || tape.classList.contains('rotating')) return
    const box = tape.getBoundingClientRect()
    const x = (e.clientX-box.left)/box.width, y = (e.clientY-box.top)/box.height
    tape.classList.add('lit')
    tape.style.setProperty('--light-x',x*100+'%')
    tape.style.setProperty('--light-y',y*100+'%')
    tape.style.setProperty('--lean-x',(x-.5)*22+'deg')
    tape.style.setProperty('--lean-y',(.5-y)*14+'deg')
  })
  tape.addEventListener('pointerleave', () => {
    tape.classList.remove('lit')
    for (const name of ['--lean-x','--lean-y']) tape.style.removeProperty(name)
  })
}

// Hop from tape to tape, slower and slower, and stop at the chosen one.
export async function shuffle(shelf, tapes, chosen) {
  if (still() || tapes.length<2) return true
  shelf.classList.add('drawing')
  const end = tapes.indexOf(chosen)
  const hops = Math.max(9,tapes.length*2)
  for (let i=hops; i>=0; i--) {
    const tape = tapes[((end-i)%tapes.length+tapes.length)%tapes.length]
    for (const other of tapes) other.classList.toggle('drawn',other===tape)
    if (i) await pause(70+190*(1-i/hops)**2)
    if (!shelf.isConnected) return false
  }
  chosen.scrollIntoView({block:'center',behavior:'smooth'})
  await pause(650)
  shelf.classList.remove('drawing')
  return shelf.isConnected
}

// The new colour scheme spreads from the pressed button.
export function wipe(button, change) {
  if (still() || !document.startViewTransition) return change()
  const box = button.getBoundingClientRect()
  const x = box.left+box.width/2, y = box.top+box.height/2
  const radius = Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))
  document.startViewTransition(change).ready.then(() => document.documentElement.animate(
    {clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${radius}px at ${x}px ${y}px)`]},
    {duration:520,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'}
  )).catch(()=>{})
}
