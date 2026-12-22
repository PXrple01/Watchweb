import { play } from './sound.js'

// The cassette ritual: insert, eject, shuffle. Everything here is decoration.
// Pages are already usable while an animation runs, and reduced motion skips it.
const calm = matchMedia('(prefers-reduced-motion:reduce)')
export const still = () => calm.matches || document.hidden
const glide = 'cubic-bezier(.22,.74,.24,1)'
const pause = ms => new Promise(done => setTimeout(done,ms))

const key = 'kassetto-insert'
let recorder = true
try { recorder = localStorage.getItem(key) !== 'turn' } catch {}
export const usesRecorder = () => recorder
export function setRecorder(on) {
  recorder = on
  try { localStorage.setItem(key, on ? 'recorder' : 'turn') } catch {}
}

// Same list of functions in every keyframe, so the browser can interpolate them.
const move = (x,y,scale) => `translate(${x}px,${y}px) scale(${scale})`
const turned = (z,x,y) => `rotateZ(${z}deg) rotateX(${x}deg) rotateY(${y}deg)`
// Lying on its back with the spine to the viewer, so the title reads normally.
const spine = turned(-90,0,90), leaning = turned(-90,0,74)

function rest(tape) {
  const style = getComputedStyle(tape.querySelector('.kt-case'))
  const [z,x,bank,turn] = ['rot','tilt','bank','turn'].map(name=>parseFloat(style.getPropertyValue('--kt-'+name)))
  return turned(z,x,bank+turn)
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
  return {copy,rect,from:rest(tape)}
}

// All moving parts share one layer. A tap or the next ritual ends it at once.
// Until "hold" the page below is not visible yet. That tap must not open anything.
let finish = () => {}
const swallow = e => { e.preventDefault(); e.stopPropagation() }
function stage(hold) {
  finish()
  const layer = document.createElement('div')
  layer.className = 'ritual'
  layer.setAttribute('aria-hidden','true')
  document.body.append(layer)
  const running = [], began = performance.now()
  const end = finish = () => { for (const animation of running) animation.finish() }
  const skip = e => {
    if (performance.now()-began<hold && !e.target.closest?.('header')) {
      e.stopPropagation()
      addEventListener('click',swallow,true)
      setTimeout(()=>removeEventListener('click',swallow,true),700)
    }
    end()
  }
  document.addEventListener('pointerdown',skip,{once:true,capture:true})
  return {
    layer,
    animate(element, frames, options) {
      const animation = element.animate(frames,{fill:'both',...options})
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
        after?.()
      })
    }
  }
}

// Position and size of the tape in front of the slot, relative to the shelf.
// The slot sits left of the display, not in the middle of the machine.
const slotFor = room => Math.min(room*.5,400)
function target(rect, middle, room) {
  const slot = slotFor(room)
  return {x:middle.x-(recorder ? slot*.3 : 0)-rect.left-rect.width/2, y:middle.y-rect.top-rect.height/2, slot, scale:slot*.95/(rect.width*1.712)}
}

function buildRecorder(layer, middle, slot, text) {
  const box = document.createElement('div')
  box.className = 'vcr'
  Object.assign(box.style,{left:middle.x+'px',top:middle.y+'px',fontSize:slot/50+'px'})
  box.innerHTML = `<div class="vcr-body"><span class="vcr-brand">Kassetto</span><span class="vcr-type">HQ · HI-FI STEREO</span>
    <span class="vcr-glass"><b class="vcr-display${text ? ' on out' : ''}"><i>${text || '– –:– –'}</i></b><span class="vcr-hole"></span></span>
    <span class="vcr-keys"><i></i><i></i><i></i><i></i></span><span class="vcr-stripes"></span></div>`
  const lid = document.createElement('div')
  lid.className = 'vcr vcr-front'
  lid.style.cssText = box.style.cssText
  lid.innerHTML = '<span class="vcr-lid"><b>VHS</b></span>'
  layer.append(box,lid)
  return {box,lid,flap:lid.firstChild,display:box.querySelector('.vcr-display i')}
}

export function insert({copy,rect,from}, scene, text) {
  const view = scene.getBoundingClientRect()
  const middle = {x:view.left+view.width/2, y:view.top+view.height/2}
  const {x,y,slot,scale} = target(rect,middle,view.width)
  const picture = recorder ? 1040 : 780
  const {layer,animate,done} = stage(picture+300)
  const jacket = copy.querySelector('.kt-case')
  play('insert',recorder)
  if (recorder) {
    const {box,lid,flap,display} = buildRecorder(layer,middle,slot)
    box.after(copy)
    for (const part of [box,lid]) animate(part,[
      {opacity:0,translate:'0 60px',easing:glide},{opacity:1,translate:'0 0',offset:.24},
      {opacity:1,translate:'0 0',offset:.8,easing:'ease-in'},{opacity:0,translate:'0 30px'}
    ],{duration:1330})
    animate(flap,[{transform:'rotateX(0deg)'},{transform:'rotateX(-88deg)'}],{duration:110,delay:420,easing:'ease-out'})
    animate(flap,[{transform:'rotateX(-88deg)'},{transform:'rotateX(0deg)'}],{duration:110,delay:790,easing:'ease-in',fill:'forwards'})
    setTimeout(()=>{ display.textContent = text; display.parentElement.classList.add('on') },850)
    animate(copy,[
      {transform:move(0,0,1),filter:'brightness(1)',easing:'cubic-bezier(.45,0,.2,1)'},
      {transform:move(x,y+slot*.045,scale*1.2),filter:'brightness(1)',offset:.55,easing:'cubic-bezier(.5,0,.6,1)'},
      {transform:move(x,y,scale),filter:'brightness(.5)'}
    ],{duration:790})
    animate(jacket,[{transform:from,easing:'cubic-bezier(.45,0,.2,1)'},{transform:leaning,offset:.53,easing:'ease-in-out'},{transform:spine,offset:.8},{transform:spine}],{duration:790})
    // The closed lid hides the tape. Take it away before the recorder fades.
    animate(copy,[{opacity:1},{opacity:0}],{duration:1,delay:910,fill:'forwards'})
    // In front of the machine first, under the open lid from here on.
    animate(copy,[{zIndex:3},{zIndex:3}],{duration:520,fill:'none'})
    snow(scene,animate,picture)
  } else {
    layer.append(copy)
    animate(copy,[
      {transform:move(0,0,1),opacity:1,filter:'brightness(1)',easing:'cubic-bezier(.45,0,.2,1)'},
      {transform:move(x,y,scale*1.25),opacity:1,filter:'brightness(1)',offset:.52,easing:'cubic-bezier(.6,0,.75,.6)'},
      {transform:move(x,y,scale*.2),opacity:1,filter:'brightness(.5)',offset:.94},
      {transform:move(x,y,scale*.1),opacity:0,filter:'brightness(.4)'}
    ],{duration:880})
    animate(jacket,[{transform:from,easing:'cubic-bezier(.45,0,.2,1)'},{transform:leaning,offset:.5,easing:'ease-out'},{transform:spine,offset:.68},{transform:spine}],{duration:880})
  }
  // The cassette slips down into its case.
  animate(copy.querySelector('.kt-cassette'),[{transform:'translateY(-5%)'},{transform:'translateY(-1%)'}],{duration:220,easing:'ease-in'})
  // The picture widens from a line and opens like an old television.
  animate(scene,[
    {clipPath:'inset(49.6% 50% 49.6% 50% round 6px)', filter:'brightness(4)', easing:glide},
    {clipPath:'inset(49.2% 8% 49.2% 8% round 6px)', filter:'brightness(4)', offset:.32, easing:glide},
    {clipPath:'inset(0% 0% 0% 0% round 12px)', filter:'brightness(1)'}
  ],{duration:620,delay:picture})
  for (const el of document.querySelectorAll('.crumbs,.chapters')) {
    animate(el,[{opacity:0,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:420,delay:picture-120,easing:glide})
  }
  done()
}

// Tape noise with one tracking band. It fades out and never flashes.
let grain
function snow(scene, animate, delay) {
  if (!grain) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 160
    const context = canvas.getContext('2d')
    const image = context.createImageData(160,160)
    for (let i=0; i<image.data.length; i+=4) {
      image.data[i] = image.data[i+1] = image.data[i+2] = 70+Math.random()*130
      image.data[i+3] = 255
    }
    context.putImageData(image,0,0)
    grain = canvas.toDataURL()
  }
  const noise = document.createElement('div')
  noise.className = 'snow'
  noise.style.setProperty('--grain',`url(${grain})`)
  scene.append(noise)
  animate(noise,[{opacity:.85},{opacity:.6,offset:.5},{opacity:0}],{duration:820,delay})
    .finished.catch(()=>{}).finally(()=>noise.remove())
}

// The last picture goes out like an old television: a line first, then a point.
function switchOff({article, view}, layer, animate) {
  const screen = document.createElement('div')
  screen.className = 'screen'
  screen.inert = true
  Object.assign(screen.style,{left:view.left+'px',top:view.top+'px',width:view.width+'px'})
  screen.append(article)
  layer.append(screen)
  animate(article.querySelector('.scene'),[
    {clipPath:'inset(0% 0% 0% 0% round 12px)',filter:'brightness(1)',easing:'cubic-bezier(.6,0,.8,.4)'},
    {clipPath:'inset(49.2% 4% 49.2% 4% round 6px)',filter:'brightness(2.4)',offset:.62,easing:'ease-in'},
    {clipPath:'inset(49.6% 50% 49.6% 50% round 6px)',filter:'brightness(4)'}
  ],{duration:230})
}

// The shelf closes up around the gap. Every neighbour comes from its own side.
function closeUp(tape, animate, delay) {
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

// The way back in reverse: picture off, tape out, then the shelf. The recorder
// has the page to itself and never stands in front of the other tapes.
export function eject(tape, picture) {
  if (!tape || !picture) return Promise.resolve()
  if (still()) { play('toggle'); return Promise.resolve() }
  play('eject',recorder)
  const {copy,rect,from} = lift(tape)
  const {view} = picture
  const [start,out,end] = recorder ? [280,510,1180] : [150,410,1020]
  const shelf = out+(recorder ? 230 : 170)
  const {layer,animate,done} = stage(shelf+100)
  // The list may have been scrolled far down. Keep the recorder in view.
  const room = Math.min(view.width,innerWidth)
  const top = document.querySelector('header').getBoundingClientRect().bottom+slotFor(room)*.4
  const middle = {x:view.left+view.width/2, y:Math.max(top,Math.min(innerHeight*.45,view.top+view.height/2))}
  const {x,y,slot,scale} = target(rect,middle,room)
  if (view.bottom>0 && view.top<innerHeight) switchOff(picture,layer,animate)
  if (recorder) {
    const {box,lid,flap} = buildRecorder(layer,middle,slot,'EJECT')
    box.after(copy)
    for (const part of [box,lid]) {
      animate(part,[{opacity:0,translate:'0 30px'},{opacity:1,translate:'0 0'}],{duration:160,delay:90,easing:glide})
      animate(part,[{opacity:1,translate:'0 0'},{opacity:0,translate:'0 80px'}],{duration:210,delay:out+20,easing:'ease-in',fill:'forwards'})
    }
    animate(flap,[{transform:'rotateX(0deg)'},{transform:'rotateX(-88deg)'}],{duration:90,delay:start-50})
    animate(flap,[{transform:'rotateX(-88deg)'},{transform:'rotateX(0deg)'}],{duration:110,delay:out+20,fill:'forwards'})
  } else layer.append(copy)
  // Out of the slot, up to its place, a moment above the gap, and down.
  const timing = {duration:end-start,delay:start}
  const at = time => (time-start)/(end-start), above = at(end-190)
  const swing = 'cubic-bezier(.45,0,.25,1)', bright = {opacity:1,filter:'brightness(1)'}
  animate(copy,[
    {transform:move(x,y,recorder ? scale : scale*.1),opacity:recorder ? 1 : 0,filter:'brightness(.5)',easing:recorder ? 'ease-in-out' : 'cubic-bezier(.2,.5,.4,1)'},
    {transform:move(x,y+(recorder ? slot*.045 : 0),scale*1.2),...bright,offset:at(out),easing:swing},
    {transform:move(0,-rect.height*.035,1.06),...bright,offset:above,easing:'cubic-bezier(.5,0,.5,1)'},
    {transform:move(0,0,1),...bright}
  ],timing)
  animate(copy.querySelector('.kt-case'),[
    {transform:spine},{transform:spine,offset:at(out)*.5},{transform:leaning,offset:at(out),easing:swing},
    {transform:from,offset:above},{transform:from}
  ],timing)
  if (recorder) {
    // Hidden behind the closed lid, and in front of the machine once it is out.
    animate(copy,[{opacity:0},{opacity:0}],{duration:start-50,fill:'backwards'})
    animate(copy,[{zIndex:3},{zIndex:3}],{duration:end-out,delay:out-60,fill:'forwards'})
  }
  // The cassette peeks out of its case again. The shadow is there before the tape.
  animate(copy.querySelector('.kt-cassette'),[{transform:'translateY(-1%)'},{transform:'translateY(-5%)'}],{duration:260,delay:end-450,easing:'ease-out'})
  animate(tape.querySelector('.kt-model'),[{opacity:0},{opacity:0}],{duration:end})
  animate(tape,[{opacity:0},{opacity:1}],{duration:190,delay:end-190,easing:'ease-in'})
  closeUp(tape,animate,shelf)
  return new Promise(done)
}

// A new sticker lands on the back, then the tape shows its front again.
export async function reward(tape, ids) {
  if (still()) return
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
