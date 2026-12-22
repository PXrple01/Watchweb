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
  const copy = tape.cloneNode(true)
  copy.classList.add('flying')
  copy.tabIndex = -1
  Object.assign(copy.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'})
  return {copy,rect,from:rest(tape)}
}

// All moving parts share one layer. A tap or the next ritual ends it at once.
let finish = () => {}
function stage() {
  finish()
  const layer = document.createElement('div')
  layer.className = 'ritual'
  layer.setAttribute('aria-hidden','true')
  document.body.append(layer)
  const running = []
  finish = () => { for (const animation of running) animation.finish() }
  document.addEventListener('pointerdown',finish,{once:true})
  return {
    layer,
    animate(element, frames, options) {
      const animation = element.animate(frames,{fill:'both',...options})
      running.push(animation)
      return animation
    },
    done(after) {
      const skip = finish
      Promise.allSettled(running.map(animation=>animation.finished)).then(() => {
        layer.remove()
        if (finish===skip) finish = () => {}
        // Release the page from the last keyframe. It equals the resting state.
        for (const animation of running) animation.cancel()
        document.removeEventListener('pointerdown',skip)
        after?.()
      })
    }
  }
}

// Position and size of the tape in front of the slot, relative to the shelf.
// The slot sits left of the display, not in the middle of the machine.
function target(rect, middle, room) {
  const slot = Math.min(room*.5,400)
  return {x:middle.x-(recorder ? slot*.3 : 0)-rect.left-rect.width/2, y:middle.y-rect.top-rect.height/2, slot, scale:slot*.95/(rect.width*1.712)}
}

function buildRecorder(layer, middle, slot, text) {
  const box = document.createElement('div')
  box.className = 'vcr'
  Object.assign(box.style,{left:middle.x+'px',top:middle.y+'px',fontSize:slot/50+'px'})
  box.innerHTML = `<div class="vcr-body"><span class="vcr-brand">Kassetto</span><span class="vcr-type">HQ · HI-FI STEREO</span>
    <span class="vcr-glass"><b class="vcr-display"><i>${text ? '– –:– –' : ''}</i></b><span class="vcr-hole"></span></span>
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
  const {layer,animate,done} = stage()
  const jacket = copy.querySelector('.kt-case')
  const picture = recorder ? 1040 : 780
  play('insert',recorder)
  if (recorder) {
    const {box,lid,flap,display} = buildRecorder(layer,middle,slot,text)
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

export function eject(tape, scene) {
  if (!tape || !scene) return Promise.resolve()
  if (still()) { play('toggle'); return Promise.resolve() }
  play('eject',recorder)
  const {copy,rect,from} = lift(tape)
  // The list may have been scrolled far down. Keep the recorder in view.
  const room = Math.min(scene.width,innerWidth)
  const middle = {x:scene.left+scene.width/2, y:Math.max(150,Math.min(innerHeight*.45,scene.top+scene.height/2))}
  const {x,y,slot,scale} = target(rect,middle,room)
  const {layer,animate,done} = stage()
  const jacket = copy.querySelector('.kt-case')
  const duration = recorder ? 980 : 760, out = recorder ? .36 : .34
  if (recorder) {
    const {box,lid,flap} = buildRecorder(layer,middle,slot,'')
    box.after(copy)
    for (const part of [box,lid]) animate(part,[{opacity:1,translate:'0 0'},{opacity:1,translate:'0 0',offset:.5,easing:'ease-in'},{opacity:0,translate:'0 60px'}],{duration:860})
    animate(flap,[{transform:'rotateX(0deg)'},{transform:'rotateX(-88deg)'}],{duration:90,delay:40})
    animate(flap,[{transform:'rotateX(-88deg)'},{transform:'rotateX(0deg)'}],{duration:110,delay:460,fill:'forwards'})
  } else layer.append(copy)
  animate(copy,[
    {transform:move(x,y,recorder ? scale : scale*.1),opacity:recorder ? 1 : 0,filter:'brightness(.5)',easing:recorder ? 'ease-in-out' : 'cubic-bezier(.2,.5,.4,1)'},
    {transform:move(x,y+(recorder ? slot*.045 : 0),scale*1.2),opacity:1,filter:'brightness(1)',offset:out,easing:'cubic-bezier(.45,0,.15,1)'},
    {transform:move(0,0,1),opacity:1,filter:'brightness(1)'}
  ],{duration})
  animate(jacket,[{transform:spine},{transform:spine,offset:out*.5},{transform:leaning,offset:out,easing:'cubic-bezier(.45,0,.15,1)'},{transform:from}],{duration})
  if (recorder) animate(copy,[{zIndex:3},{zIndex:3}],{duration:duration-250,delay:250,fill:'forwards'})
  animate(tape,[{opacity:0},{opacity:0}],{duration})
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
