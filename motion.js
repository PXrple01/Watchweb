import { buildRecorder } from './recorder.js'
import { unpack } from './cassette.js'
import { play } from './sound.js'

// The cassette ritual: insert, eject, shuffle. Everything here is decoration.
// The ritual of a book is written in reading.js.
// Pages are already usable while an animation runs, and reduced motion skips it.
const calm = matchMedia('(prefers-reduced-motion:reduce)')
export const still = () => calm.matches || document.hidden
export const glide = 'cubic-bezier(.22,.74,.24,1)'
const pause = ms => new Promise(done => setTimeout(done,ms))

const key = 'kassetto-insert'
let recorder = true
try { recorder = localStorage.getItem(key) !== 'turn' } catch {}
export const usesRecorder = () => recorder
export function setRecorder(on) {
  recorder = on
  try { localStorage.setItem(key, on ? 'recorder' : 'turn') } catch {}
}

// The time in which something stays away. The wait comes before the animation: one that already
// runs is calculated again for every picture, also when nothing in it changes.
export const until = time => ({delay:Math.max(0,time-1),duration:1,fill:'backwards'})

// Same list of functions in every keyframe, so the browser can interpolate them.
export const move = (x,y,scale) => `translate(${x}px,${y}px) scale(${scale})`
export const turned = (z,x,y) => `rotateZ(${z}deg) rotateX(${x}deg) rotateY(${y}deg)`
// Lying on its back with the spine to the viewer, so the title reads normally.
const spine = turned(-90,0,90), leaning = turned(-90,0,74)
const pressed = [{transform:'translateY(4px)'},{transform:'translateY(4px)'}]
const shadow = [{opacity:0},{opacity:1,offset:.5},{opacity:0}]

function pose(tape) {
  const style = getComputedStyle(tape.querySelector('.kt-case'))
  const [z,x,bank,turn] = ['rot','tilt','bank','turn'].map(name=>parseFloat(style.getPropertyValue('--kt-'+name)))
  return [z,x,bank+turn]
}
export const rest = tape => turned(...pose(tape))
// The shadow is wide while the front shows and narrow while the edge shows.
export const shade = quarters => Array.from({length:quarters+1},(_,i) => ({scale:i%2 ? '.4 1' : '1 1'}))
// Sends a tape around its own axis and back to where it was.
export function whirl(animate, tape, degrees, timing) {
  const [z,x,y] = pose(tape)
  animate(tape,shade(Math.abs(degrees)/90),{...timing,pseudoElement:'::before'})
  animate(tape.querySelector('.kt-case'),[0,degrees].map(angle => ({transform:turned(z,x,y+angle)})),timing)
}

// Remember the tape before the shelf disappears.
export function lift(tape) {
  if (still() || !tape) return null
  const rect = tape.getBoundingClientRect()
  const twin = tape.cloneNode(true)
  twin.tabIndex = -1
  // Browsers round the place of moving parts. The mover sits on whole pixels and
  // the twin keeps the fraction, so nothing jumps when the original takes over.
  const left = Math.floor(rect.left), top = Math.floor(rect.top)
  const copy = document.createElement('div')
  copy.className = 'flying'
  copy.append(twin)
  Object.assign(copy.style,{left:left+'px',top:top+'px',width:rect.width+'px',height:rect.height+'px'})
  Object.assign(twin.style,{left:rect.left-left+'px',top:rect.top-top+'px'})
  // The same pose twice: for the style sheet, and as three angles. "peek" says in pixels how far
  // the cassette looks out of its sleeve, a book has none.
  const cassette = tape.querySelector('.kt-cassette')
  const peek = cassette ? new DOMMatrixReadOnly(getComputedStyle(cassette).transform).m42 : 0
  return {copy,rect,from:rest(tape),angles:pose(tape),peek}
}

// All moving parts share one layer. A tap or the next ritual ends it at once.
// Until "hold" the page below is not visible yet. That tap must not open anything, and the
// same goes for the buttons in the picture until "last".
// A surprise that starts with quick taps ignores the last ones for a moment: "grace".
let finish = () => {}, over = Promise.resolve()
export const quiet = () => Promise.race([over,pause(5000)])
const swallow = e => { e.preventDefault(); e.stopPropagation() }
export function stage(hold = 0, grace = 0, last = hold) {
  finish()
  let settle
  over = new Promise(resolve => { settle = resolve })
  const layer = document.createElement('div')
  layer.className = 'ritual'
  layer.setAttribute('aria-hidden','true')
  // Next to the body, so the recorder keeps the design and not the colours of the tape.
  document.documentElement.append(layer)
  const running = []
  let began, ended = false
  // The first picture of a new page takes the browser a moment. Until it is there everything
  // stands still in its first place, so nobody misses the beginning. Sounds belong in "begun".
  requestAnimationFrame(() => requestAnimationFrame(now => {
    began = now
    if (ended) return
    for (const animation of running) if (animation.playState==='paused') animation.play()
    for (const start of set.begun) start()
  }))
  // Whatever else has to end then belongs in "skipped".
  const end = finish = () => {
    ended = true
    for (const animation of running) animation.finish()
    set.skipped?.()
  }
  const skip = e => {
    const time = began ? performance.now()-began : 0
    if (time<grace) return
    if (time<(e.target.closest?.('.scene') ? last : hold) && !e.target.closest?.('header')) {
      e.stopPropagation()
      addEventListener('click',swallow,{capture:true,once:true})
      setTimeout(()=>removeEventListener('click',swallow,true),700)
    }
    end()
  }
  document.addEventListener('pointerdown',skip,true)
  const set = {
    layer, begun:[],
    animate(element, frames, options) {
      const animation = element.animate(frames,{fill:'both',...options})
      if (!began) animation.pause()
      running.push(animation)
      return animation
    },
    done(after) {
      Promise.allSettled(running.map(animation=>animation.finished)).then(() => {
        layer.remove()
        if (finish===end) finish = () => {}
        // Release the page from the last keyframe. It equals the resting state.
        for (const animation of running) animation.cancel()
        document.removeEventListener('pointerdown',skip,true)
        settle()
        after?.()
      })
    }
  }
  return set
}

// Position and size of the tape in front of the slot, relative to the shelf.
// The slot sits left of the display, not in the middle of the machine.
export const slotFor = room => Math.min(room*.5,400)
function target(rect, middle, room) {
  const slot = slotFor(room)
  // Their edge looks that much longer than a tape is wide: a bare cassette, or one in its sleeve.
  const edge = rect.width*(recorder ? 1.666 : 1.712)
  return {x:middle.x-(recorder ? slot*.3 : 0)-rect.left-rect.width/2, y:middle.y-rect.top-rect.height/2, slot, scale:slot*.95/edge}
}

// Only the cassette goes into the recorder, its sleeve stays on the shelf. They part along the
// axis of the tape: the cassette rises while there is room below the header, the sleeve sinks
// by the rest. Both in pixels.
function parting(rect) {
  const length = rect.height*.92, room = rect.top-document.querySelector('header').getBoundingClientRect().bottom
  const rise = Math.max(length*.14,Math.min(length*.64,room))
  return {rise,sink:length-rise}
}
const slide = (way, before = '') => ({transform:`${before} translateY(${way}px)`})
const swing = 'cubic-bezier(.45,0,.25,1)'
// How far something is that begins and ends softly between two moments, from 0 to 1.
const soft = (time, begin, end) => { const t = Math.max(0,Math.min(1,(time-begin)/(end-begin))); return t*t*(3-2*t) }
const sampled = (count, frame) => Array.from({length:count+1},(_,i)=>frame(i/count))

// Flies the bare cassette between its sleeve and the slot. For every moment "at" says how far
// it has left the sleeve and how near it is to the slot. It turns about its own middle and
// takes the straight line, so it stays in the window on a small screen too.
function travel(animate, cassette, {angles:[z,x,y],peek}, goal, rise, at, timing) {
  const up = angle => [Math.sin(angle*Math.PI/180),-Math.cos(angle*Math.PI/180)], [left,high] = up(z)
  // The shortest turn, however often somebody has turned the tape before.
  const round = 74+((y-74)%360+540)%360-180
  const steps = sampled(24,part => {
    const [out,near] = at((timing.delay ?? 0)+part*timing.duration), mix = (from,to) => from+(to-from)*near
    const turn = mix(z,-90), size = mix(1,goal.scale), free = rise*out-peek, rest = free*(1-near), [sideways,upwards] = up(turn)
    return [move(mix(left*free,goal.x)-sideways*rest*size,mix(high*free,goal.y)-upwards*rest*size,size),turned(turn,mix(x,0),mix(round,74)),`translateY(${-rest}px)`]
  })
  for (const [i,part] of [cassette,cassette.querySelector('.kt-case'),cassette.querySelector('.kt-cassette')].entries()) {
    animate(part,steps.map(step => ({transform:step[i]})),timing)
  }
}

// "kind" chooses the sound of the series. A "clock" blinks instead of the text.
// Returns when the picture begins to open, in milliseconds.
export function insert(flying, scene, text, kind, clock) {
  const {copy,rect,from,peek} = flying
  const view = scene.getBoundingClientRect()
  const middle = {x:view.left+view.width/2, y:view.top+view.height/2}
  const {x,y,slot,scale} = target(rect,middle,view.width)
  // The cassette leaves for the recorder, lies in front of the slot, and the flap falls shut.
  const away = 270, front = 780, shut = 1060, picture = recorder ? shut+250 : 780
  const set = stage(picture+300), {layer,animate,done} = set
  let display
  set.begun.push(() => {
    play('insert',recorder,kind)
    if (display && !clock) setTimeout(()=>display(text,'play'),shut+60)
  })
  if (recorder) {
    const {box,lid,flap,cast,show,key} = buildRecorder(layer,middle,slot)
    const cassette = unpack(copy), {rise,sink} = parting(rect)
    display = show
    if (clock) show(clock,'blink')
    box.after(cassette)
    layer.append(copy)
    copy.style.zIndex = 4
    // The sleeve stays behind. It is gone before the recorder comes.
    animate(copy.querySelector('.kt-case'),sampled(12,part => slide(sink*soft(part,0,1),from)),{duration:380})
    animate(copy,[{opacity:1},{opacity:1,offset:.5},{opacity:0}],{duration:430}).finished.catch(()=>{}).finally(()=>copy.remove())
    const came = 400, stay = picture+290-came
    for (const part of [box,lid]) animate(part,[
      {opacity:0,translate:'0 60px',easing:glide},{opacity:1,translate:'0 0',offset:300/stay},
      {opacity:1,translate:'0 0',offset:1-266/stay,easing:'ease-in'},{opacity:0,translate:'0 30px'}
    ],{duration:stay,delay:came})
    animate(flap,[{transform:'rotateX(0deg)'},{transform:'rotateX(-88deg)'}],{duration:110,delay:front-20,easing:'ease-out'})
    animate(flap,[{transform:'rotateX(-88deg)'},{transform:'rotateX(0deg)'}],{duration:110,delay:shut,easing:'ease-in',fill:'forwards'})
    animate(cast,shadow,{duration:470,delay:front-200})
    animate(key('play'),pressed,{duration:130,delay:shut+20,fill:'none'})
    // It glides out upwards, lies down on its way and goes in with the title to the viewer.
    const goal = {x,y:y+slot*.045,scale:scale*1.2}, last = {delay:front,duration:shut-front,fill:'forwards'}
    travel(animate,cassette,flying,goal,rise,time => [soft(time,0,380),soft(time,away,front)],{duration:front})
    animate(cassette,[{transform:move(goal.x,goal.y,goal.scale),easing:'cubic-bezier(.5,0,.6,1)'},{transform:move(x,y,scale)}],last)
    animate(cassette.querySelector('.kt-case'),[{transform:leaning,easing:'ease-in-out'},{transform:spine,offset:.68},{transform:spine}],last)
    animate(cassette.querySelector('u'),[{opacity:0},{opacity:.55}],{duration:180,delay:shut-190})
    // The closed lid hides the cassette. Take it away before the recorder fades.
    animate(cassette,[{opacity:1},{opacity:0}],{duration:1,delay:shut+120,fill:'forwards'})
    // In front of the machine first, under the open lid from here on.
    animate(cassette,[{zIndex:3},{zIndex:3}],until(front+85))
    snow(scene,animate,picture)
  } else {
    const jacket = copy.querySelector('.kt-case')
    layer.append(copy)
    animate(copy,[
      {transform:move(0,0,1),opacity:1,filter:'brightness(1)',easing:'cubic-bezier(.45,0,.2,1)'},
      {transform:move(x,y,scale*1.25),opacity:1,filter:'brightness(1)',offset:.52,easing:'cubic-bezier(.6,0,.75,.6)'},
      {transform:move(x,y,scale*.2),opacity:1,filter:'brightness(.5)',offset:.94},
      {transform:move(x,y,scale*.1),opacity:0,filter:'brightness(.4)'}
    ],{duration:880})
    animate(jacket,[{transform:from,easing:'cubic-bezier(.45,0,.2,1)'},{transform:leaning,offset:.5,easing:'ease-out'},{transform:spine,offset:.68},{transform:spine}],{duration:880})
    // The cassette slips down into its case.
    animate(copy.querySelector('.kt-cassette'),[slide(peek),slide(peek*.2)],{duration:220,easing:'ease-in'})
  }
  // The picture widens from a line and opens like an old television.
  animate(scene,[{opacity:0},{opacity:0}],until(picture))
  tube(scene,animate,[
    {across:.5, along:.496, flash:.9, easing:glide},
    {across:.08, along:.492, flash:.9, offset:.32, easing:glide},
    {across:0, along:0, flash:0}
  ],{duration:620,delay:picture})
  // Only what is on the screen fades in. The whole list would be a layer of immense size.
  for (const el of document.querySelectorAll('.crumbs,.episode-header,.grid>*')) {
    if (el.getBoundingClientRect().top>innerHeight) break
    animate(el,[{opacity:0,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:420,delay:picture-120,easing:glide})
  }
  done()
  return picture
}

// The tube of an old television: four shutters in the colour of the page and a flash.
// Moving them is far cheaper than cutting out the picture again and again. "across" and
// "along" say how much of the width and height every shutter covers.
function tube(scene, animate, steps, timing) {
  const part = (side, frame) => {
    const el = document.createElement('i')
    el.className = 'tube'
    el.dataset.side = side
    scene.append(el)
    animate(el,steps.map(step => ({offset:step.offset ?? null,easing:step.easing ?? 'linear',...frame(step)})),timing)
      .finished.catch(()=>{}).finally(()=>el.remove())
  }
  // Frame and shadow of the picture belong to the open picture only, see .scene:has(.tube).
  part('flash',({flash}) => ({opacity:flash}))
  for (const [side,axis,name,sign] of [['left','X','across',-1],['right','X','across',1],['top','Y','along',-1],['bottom','Y','along',1]]) {
    part(side,step => ({transform:`translate${axis}(${sign*(100-step[name]*200)}%)`}))
  }
}

let noise
export function grain() {
  if (!noise) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 160
    const context = canvas.getContext('2d')
    const image = context.createImageData(160,160)
    for (let i=0; i<image.data.length; i+=4) {
      image.data[i] = image.data[i+1] = image.data[i+2] = 70+Math.random()*130
      image.data[i+3] = 255
    }
    context.putImageData(image,0,0)
    noise = `url(${canvas.toDataURL()})`
  }
  return noise
}

// Tape noise with one tracking band. It fades out and never flashes.
function snow(scene, animate, delay) {
  const band = document.createElement('div')
  band.className = 'snow'
  band.style.setProperty('--grain',grain())
  scene.append(band)
  animate(band,[{opacity:.85},{opacity:.6,offset:.5},{opacity:0}],{duration:820,delay})
    .finished.catch(()=>{}).finally(()=>band.remove())
}

// The last picture goes out like an old television: a line first, then a point.
// With "noise" the tape loses its signal before, like the picture finds it when it starts.
function switchOff({article, view}, layer, animate, noise) {
  const screen = document.createElement('div')
  screen.className = 'screen'
  screen.inert = true
  Object.assign(screen.style,{left:view.left+'px',top:view.top+'px',width:view.width+'px'})
  screen.append(article)
  layer.append(screen)
  const scene = article.querySelector('.scene'), timing = {duration:230,delay:noise}
  if (noise) {
    const band = document.createElement('div')
    band.className = 'snow'
    band.style.setProperty('--grain',grain())
    scene.append(band)
    animate(band,[{opacity:0},{opacity:.6,offset:.45},{opacity:.85}],{duration:noise})
  }
  tube(scene,animate,[
    {across:0, along:0, flash:0, easing:'cubic-bezier(.6,0,.8,.4)'},
    {across:.04, along:.492, flash:.6, offset:.62, easing:'ease-in'},
    {across:.5, along:.496, flash:.9}
  ],timing)
  // The shutters are gone now. Take the picture away with them, or it shows up again.
  animate(screen,[{opacity:1},{opacity:1}],timing).finished.catch(()=>{}).finally(()=>screen.remove())
}

// The shelf closes up around the gap. Every neighbour comes from its own side.
export function closeUp(tape, animate, delay) {
  const own = tape.closest('.shelf-item'), gap = own.getBoundingClientRect()
  for (const item of own.parentElement.children) {
    const box = item.getBoundingClientRect()
    const x = box.left-gap.left, y = box.top-gap.top, away = Math.hypot(x,y)
    const step = away && gap.width*.17/away
    const part = item===own ? item.querySelector('.tape-actions') : item
    const timing = {delay:delay+Math.min(80,away*.1),easing:'cubic-bezier(.2,.6,.3,1)'}
    animate(part,[{opacity:0},{opacity:1}],{...timing,duration:190})
    animate(part,[{translate:`${x*step}px ${y*step}px`},{translate:'0 0'}],{...timing,duration:340})
  }
  animate(document.querySelector('.page-title'),[{opacity:0},{opacity:1}],{duration:240,delay})
}

// The way back in reverse: picture off, cassette out and into its sleeve, then the shelf. The
// recorder has the page to itself and never stands in front of the other tapes.
export function eject(tape, picture, farewell = 'EJECT') {
  if (!tape || !picture) return Promise.resolve()
  if (still()) { play('toggle'); return Promise.resolve() }
  const flying = lift(tape), {copy,rect,from,peek} = flying
  const {view} = picture
  const visible = view.bottom>0 && view.top<innerHeight, noise = recorder && visible ? 380 : 0
  // It begins to move, is out of the slot, stands above its place and is home.
  const [start,out,above,end] = (recorder ? [310,540,1000,1310] : [150,410,830,1020]).map(time=>time+noise)
  const shelf = recorder ? end-150 : out+170
  const set = stage(shelf+100), {layer,animate,done} = set
  let sound
  set.begun.push(() => { sound = setTimeout(()=>play('eject',recorder),noise) })
  // The list may have been scrolled far down. Keep the recorder in view.
  const room = Math.min(view.width,innerWidth)
  const top = document.querySelector('header').getBoundingClientRect().bottom+slotFor(room)*.4
  const middle = {x:view.left+view.width/2, y:Math.max(top,Math.min(innerHeight*.45,view.top+view.height/2))}
  const {x,y,slot,scale} = target(rect,middle,room)
  if (visible) switchOff(picture,layer,animate,noise)
  if (recorder) {
    const {box,lid,flap,cast,key} = buildRecorder(layer,middle,slot,farewell)
    const cassette = unpack(copy), {rise,sink} = parting(rect), low = above-50
    box.after(cassette)
    layer.append(copy)
    copy.style.zIndex = 4
    for (const part of [box,lid]) {
      animate(part,[{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}],{duration:170,delay:noise+130,easing:glide})
      animate(part,[{opacity:1,translate:'0 0'},{opacity:0,translate:'0 80px'}],{duration:210,delay:out+20,easing:'ease-in',fill:'forwards'})
    }
    animate(cast,shadow,{duration:330,delay:start+40})
    animate(key('eject'),pressed,{duration:130,delay:start-110,fill:'none'})
    animate(flap,[{transform:'rotateX(0deg)'},{transform:'rotateX(-88deg)'}],{duration:90,delay:start-50})
    animate(flap,[{transform:'rotateX(-88deg)'},{transform:'rotateX(0deg)'}],{duration:110,delay:out+20,fill:'forwards'})
    // Out of the slot, upright on the way to its place, and down into the sleeve that waits there.
    const goal = {x,y:y+slot*.045,scale:scale*1.2}, first = {delay:start,duration:out-start}
    animate(cassette,[{transform:move(x,y,scale)},{transform:move(goal.x,goal.y,goal.scale)}],{...first,easing:'ease-in-out'})
    animate(cassette.querySelector('.kt-case'),[{transform:spine},{transform:spine,offset:.5},{transform:leaning}],first)
    animate(cassette.querySelector('u'),[{opacity:.55},{opacity:0}],{duration:180,delay:start})
    travel(animate,cassette,flying,goal,rise,time => [1-soft(time,low,end),1-soft(time,out,above)],{delay:out,duration:end-out,fill:'forwards'})
    animate(copy,[{opacity:0},{opacity:1}],{duration:220,delay:out+180})
    animate(copy.querySelector('.kt-case'),sampled(12,part => slide(sink*(1-soft(part,0,1)),from)),{delay:low,duration:end-low})
    // Hidden behind the closed lid, and in front of the machine once it is out.
    animate(cassette,[{opacity:0},{opacity:0}],until(start-50))
    animate(cassette,[{zIndex:3},{zIndex:3}],{duration:1,delay:out-60,fill:'forwards'})
  } else {
    layer.append(copy)
    // Up to its place, a moment above the gap, and down.
    const timing = {duration:end-start,delay:start}, at = time => (time-start)/(end-start)
    const bright = {opacity:1,filter:'brightness(1)'}
    animate(copy,[
      {transform:move(x,y,scale*.1),opacity:0,filter:'brightness(.5)',easing:'cubic-bezier(.2,.5,.4,1)'},
      {transform:move(x,y,scale*1.2),...bright,offset:at(out),easing:swing},
      {transform:move(0,-rect.height*.035,1.06),...bright,offset:at(above),easing:'cubic-bezier(.5,0,.5,1)'},
      {transform:move(0,0,1),...bright}
    ],timing)
    animate(copy.querySelector('.kt-case'),[
      {transform:spine},{transform:spine,offset:at(out)*.5},{transform:leaning,offset:at(out),easing:swing},
      {transform:from,offset:at(above)},{transform:from}
    ],timing)
    // The cassette peeks out of its case again.
    animate(copy.querySelector('.kt-cassette'),[slide(peek*.2),slide(peek)],{duration:260,delay:end-450,easing:'ease-out'})
  }
  // The shadow is there before the tape. The copies stay until the last neighbour is in its place.
  animate(tape.querySelector('.kt-model'),[{opacity:0},{opacity:0}],{...until(recorder ? shelf+420 : end),fill:'both'})
  animate(tape,[{opacity:0},{opacity:1}],{duration:190,delay:end-190,easing:'ease-in'})
  closeUp(tape,animate,shelf)
  return new Promise(done).then(()=>clearTimeout(sound))
}

// A new sticker lands on the back, then the tape shows its front again.
export async function reward(tape, ids) {
  if (still()) return
  tape.loosen?.()
  const fresh = ids.map(id=>tape.querySelector(`.kt-stickers [data-arc="${id}"]>g`)).filter(Boolean).slice(0,6)
  if (!fresh.length) return
  let touched = false
  tape.addEventListener('pointerdown',()=>{ touched = true },{once:true})
  for (const part of fresh) part.style.opacity = 0
  await pause(150)
  tape.spin(1)
  await pause(620)
  for (const part of fresh) {
    part.style.opacity = ''
    part.animate([{transform:'scale(3.2) rotate(-24deg)',opacity:0},{transform:'scale(.86) rotate(3deg)',opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:260,easing:'ease-in'})
    play('stick')
    await pause(260)
  }
  await pause(1500)
  if (!touched && tape.isConnected) tape.spin(-1)
}

// Drag, swipe or use the arrow keys to turn something around. A tap opens it.
export function turnable(object, body, open) {
  let start, turn = 0, dragged = false, tapped = false
  function rotate(degrees) {
    if (degrees!==turn) {
      play('flip')
      object.dispatchEvent(new Event('turned',{bubbles:true}))
    }
    turn = degrees
    const back = Math.abs(turn % 360) === 180
    object.turn(back)
    object.setAttribute('aria-pressed',back)
    body.style.setProperty('--kt-turn',turn+'deg')
  }
  object.spin = turns => rotate(turn+turns*180)
  object.onkeydown = e=>{
    if (e.key!=='ArrowLeft' && e.key!=='ArrowRight') return
    e.preventDefault()
    rotate(turn+(e.key==='ArrowRight'?180:-180))
  }
  object.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return
    dragged = tapped = false
    start = {x:e.clientX, y:e.clientY, time:e.timeStamp}
    object.setPointerCapture(e.pointerId)
  }
  object.onpointermove = e => {
    if (start == null || !e.isPrimary) return
    const dx = e.clientX-start.x
    if (Math.abs(dx)<9 && !dragged) return
    dragged = true
    object.classList.add('rotating')
    const now = turn + Math.max(-180,Math.min(180,dx/object.clientWidth*200))
    body.style.setProperty('--kt-turn',now+'deg')
    // The shadow gets narrow with it, but never as thin as a line.
    object.style.setProperty('--kt-shade',Math.max(.24,Math.abs(Math.cos(now*Math.PI/180))))
  }
  object.onpointerup = object.onpointercancel = e => {
    if (start == null || !e.isPrimary) return
    const dx = e.clientX-start.x
    tapped = !dragged && e.type==='pointerup' && e.pointerType==='touch' &&
      Math.hypot(dx,e.clientY-start.y)<9 && e.timeStamp-start.time<500
    start = null
    object.classList.remove('rotating')
    if (dragged) rotate(turn + (e.type==='pointerup' && Math.abs(dx)>Math.min(object.clientWidth*.19,45) ? Math.sign(dx)*180 : 0))
  }
  // Some browsers drop the first click after a fast swipe. Handle the tap
  // directly and suppress the synthetic click before changing screens.
  object.addEventListener('touchend',e=>{
    if (!tapped || e.touches.length || !e.cancelable) return
    tapped = false
    e.preventDefault()
    open(e.changedTouches[0])
  },{passive:false})
  object.onclick = e => {
    if (!dragged || !e.detail) open(e)
  }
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
    play('hop',i ? 1 : .6)
    if (i) await pause(70+190*(1-i/hops)**2)
    if (!shelf.isConnected) return false
  }
  chosen.scrollIntoView({block:'center',behavior:'smooth'})
  await pause(650)
  shelf.classList.remove('drawing')
  return shelf.isConnected
}

// The other shelf comes in from the side of its tab, the nearest place first.
export function arrive(items, direction) {
  if (still()) return
  items.forEach((item,i) => item.animate([{opacity:0,translate:direction*52+'px 0'},{opacity:1,translate:'0 0'}],
    {duration:360,delay:(direction>0 ? i : items.length-1-i)*34,easing:glide,fill:'backwards'}))
}

// The new colour scheme spreads from the pressed button.
export function wipe(button, change) {
  play('toggle')
  if (still() || !document.startViewTransition) return change()
  const box = button.getBoundingClientRect()
  const x = box.left+box.width/2, y = box.top+box.height/2
  const radius = Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))
  document.startViewTransition(change).ready.then(() => document.documentElement.animate(
    {clipPath:[`circle(0 at ${x}px ${y}px)`,`circle(${radius}px at ${x}px ${y}px)`]},
    {duration:520,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'}
  )).catch(()=>{})
}
