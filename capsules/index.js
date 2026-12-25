// The capsule machine as you see it. It stands next to the cabinet, and when you insert a token
// it comes into the middle of a dark room: the token falls in, the crank turns the reel, a
// capsule drops into the dish and floats towards you. A tap opens it. The figure is printed in
// black at first, then its colours rise from the foot to the top, or it turns to gold. The same
// room shows a figure from the cabinet when you tap it. Shape and light of the machine are in
// model.js and machine.js, the rules in figures.js.
import { $, $$, escape, icon, t } from '../ui.js'
import { glide, still } from '../motion.js'
import { hush, play } from '../sound.js'
import { createProp, propCanvas } from '../props/index.js'
import { pitch, roll, shift, size, steps, yaw } from '../space.js'
import { editionName, pictureOf, stand } from '../cabinet.js'
import { editions, figureOf } from '../figures.js'
import { build, camera } from './machine.js'
import { dish, reel, slot } from './model.js'

const {PI,min,max,sin,cos} = Math, whole = PI*2
const part = (time, from, to) => max(0,min(1,(time-from)/(to-from)))
const mix = (a, b, x) => a+(b-a)*x, soft = x => x*x*(3-2*x), late = x => 1-(1-x)**3
const rgb = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255)

// --- The machine --------------------------------------------------------------------------------

// There is only one. It moves from its corner into the room and back again.
const canvas = document.createElement('canvas')
canvas.className = 'gacha'
let machine, view = {width:0,height:0,scale:1}, paints = [], corner
function ready() {
  if (machine?.lost) machine = undefined
  if (machine===undefined) {
    try { machine = build(canvas) } catch (error) { console.warn('3D',error); machine = null }
  }
  return machine
}
// Where the capsules are. The first one lies on top, the others follow clockwise. "turned" is
// how far the reel has gone. The third one falls next.
const next = 2
const lying = (i, turned) => {
  const a = i*PI/3+turned
  return steps(shift(reel.far*sin(a),reel.y+reel.far*cos(a),reel.z),size(reel.ball),roll(24-i*37%60-turned*180/PI),pitch(-40+i*17%25))
}
const lie = (turned, all = true) => paints.flatMap((tint,i) => all || i!==next ? [{tint,pose:lying(i,turned)}] : [])

function sized(width, height) {
  const sharp = min(2,max(1.500,devicePixelRatio)), [w,h] = [width,height].map(v => max(1,Math.round(v*sharp)))
  view = {width,height,scale:min(height/2.820,width/1.980)}
  Object.assign(canvas.style,{width:width+'px',height:height+'px'})
  if (canvas.width!==w || canvas.height!==h) Object.assign(canvas,{width:w,height:h})
}
const middle = [0,1.330,0]
const look = () => camera(view.width,view.height,{scale:view.scale,target:middle})
let shown
const draw = more => machine.draw({...look(),balls:lie(0),...(shown = more)})

// Puts the machine into its corner. "tints" are the colours of the six capsules in the reel.
export function install(place, tints) {
  corner = place
  paints = tints.map(rgb)
  if (!ready()) return
  place.append(canvas)
  settle()
}
function settle() {
  if (!machine || !corner?.isConnected || canvas.parentElement!==corner) return
  sized(corner.clientWidth,corner.clientHeight)
  machine.dye()
  draw()
}
addEventListener('resize',settle)
// A new design has other colours.
new MutationObserver(settle).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-tone','data-mixed','style']})
document.fonts.ready.then(settle)

// --- The room ------------------------------------------------------------------------------------

let styled
async function style() {
  const file = window.kassettoAssets?.['capsules/room.css'] ?? new URL('room.css',import.meta.url).href
  const answer = await fetch(file), el = document.createElement('style')
  if (!answer.ok) throw new Error('Missing: room.css')
  el.textContent = await answer.text()
  document.head.append(el)
}

// When what happens, in milliseconds. The sounds follow the same times, see sound.js.
const work = {coin:0,slot:1250,inside:1620,crank:1750,reel:1950,stop:3150,fall:3250,floor:3750,hop:3980,dish:4580,rise:4800,end:6100}
const reveal = {gone:950,colour:1150,full:2750,words:1650}
// How much larger the canvas of a figure is than its picture, so you can turn it
const space = 1.250

// "take" uses a token and answers with the figure, or "find" is a figure that you have already.
// "from" is its place in the cabinet. "label" knows the words for a figure, "home" answers with
// its place, "left" says how many tokens there are, "others" are the editions you have of it.
export async function enter({from, take, find, label, home, left = () => 0, others = () => []}) {
  await (styled ??= style().catch(error => { styled = null; throw error }))
  if (take && !(find = take())) return
  const room = document.createElement('dialog')
  room.className = 'capsule-room'
  room.setAttribute('aria-label',t('Kapselautomat','Capsule machine'))
  room.innerHTML = `<div class="room-wall" tabindex="-1" autofocus></div><div class="room-light"></div>
    <div class="room-stage"><div class="figurine room-figure">${stand}<img alt="" draggable="false"></div></div>
    <div class="room-words" role="status"></div>
    <button class="room-close glass" aria-label="${t('Schließen','Close')}" title="${t('Schließen','Close')}">${icon('x')}</button>`
  const [wall,light,stage,words,close,figure] = ['wall','light','stage','words','close','figure'].map(name => $('.room-'+name,room))
  const picture = $('img',figure), screen = propCanvas('room'), foot = $$('.figurine-rod,.figurine-foot',figure)
  figure.append(screen)
  let open = true, state, prop, running = [], hurry
  // The style sheet knows what each of them shows: machine, capsule, opening, figure.
  const enterState = value => { room.dataset.state = state = value }

  // A tap ends everything that moves.
  const move = (el, frames, options) => {
    const animation = el.animate(frames,{fill:'both',easing:glide,...options})
    running.push(animation)
    return animation
  }
  const fade = (el, to, options) => move(el,[{opacity:1-to},{opacity:to}],{easing:'ease',...options})
  const finish = () => { for (const animation of running) animation.finish(); hurry?.() }
  // The last frame of a movement looks like the style sheet, so it can let go.
  async function settled() {
    const list = [...running]
    await Promise.allSettled(list.map(({finished}) => finished))
    for (const animation of list) animation.cancel()
    running = running.filter(animation => !list.includes(animation))
  }
  // Calls "step" for every frame until the time is over.
  const run = (length, step) => new Promise(done => {
    let began, frame
    const end = () => { cancelAnimationFrame(frame); hurry = null; step(length); done() }
    const tick = now => {
      began ??= now
      if (now-began>=length) return end()
      step(now-began)
      frame = requestAnimationFrame(tick)
    }
    hurry = end
    frame = requestAnimationFrame(tick)
  })

  // --- The figure and what is written next to it ---

  let angle = 0, speed = 0, spin, grip
  const turn = to => { angle = to; prop?.turn(to) }
  function dress(one) {
    find = one
    const {kind,variant} = figureOf(one.key), {paint,number} = label(one)
    figure.className = `figurine room-figure ${one.edition}`
    room.dataset.edition = one.edition
    room.style.setProperty('--paint',paint)
    picture.src = pictureOf(one)
    prop?.destroy()
    prop = createProp(screen,kind,variant,{edition:editions.indexOf(one.edition),space})
    // Its back says how far you were on that day.
    prop?.setEpisode(number)
    room.toggleAttribute('data-flat',!prop)
    angle = 0
  }
  function coast() {
    speed *= .945
    turn(angle+speed)
    spin = Math.abs(speed)>.0015 ? requestAnimationFrame(coast) : null
  }
  figure.onpointerdown = e => {
    if (state!=='figure' || !prop) return
    cancelAnimationFrame(spin)
    grip = e.clientX
    speed = 0
    figure.setPointerCapture(e.pointerId)
  }
  figure.onpointermove = e => {
    if (grip===undefined) return
    const way = (e.clientX-grip)/figure.clientWidth*4.200
    grip = e.clientX
    speed = mix(speed,way,.5)
    turn(angle+way)
  }
  figure.onpointerup = figure.onpointercancel = () => {
    if (grip!==undefined && !still()) coast()
    grip = undefined
  }
  room.onkeydown = e => {
    if (state!=='figure' || !/^Arrow(Left|Right)$/.test(e.key)) return
    e.preventDefault()
    turn(angle+(e.key==='ArrowLeft' ? -.350 : .350))
  }

  function describe() {
    const {name,series,count,when,what} = label(find), all = others(find), more = left()
    words.innerHTML = `<small class="room-edition">${escape(editionName(find.edition))}</small><h2>${escape(name)}</h2>
      <p>${escape(series)} · ${escape(count)}</p><p class="room-day"><b>${escape(when)}</b> ${escape(what)}</p>
      ${all.length>1 ? `<div class="room-editions" role="group" aria-label="${t('Ausgabe','Edition')}">${all.map(({edition}) => `<button data-edition="${edition}" aria-pressed="${edition===find.edition}">${escape(editionName(edition))}</button>`).join('')}</div>` : ''}
      <div class="room-buttons"><button class="btn primary room-home">${take ? t('In die Vitrine stellen','Put it in the cabinet') : t('Zurück in die Vitrine','Back to the cabinet')}</button>
      ${more ? `<button class="btn room-next">${t('Nächste Marke','Next token')}</button>` : ''}</div>`
    $('.room-home',words).onclick = leave
    if (more) $('.room-next',words).onclick = again
    for (const button of $$('.room-editions button',words)) button.onclick = () => {
      if (button.dataset.edition===find.edition) return
      play('toggle')
      dress(all.find(({edition}) => edition===button.dataset.edition))
      describe()
      $('.room-editions [aria-pressed=true]',words).focus()
    }
  }
  // The words for the figure need the most room. The machine leaves it free from the beginning,
  // so that nothing moves when they appear.
  function reserve() {
    words.style.minHeight = ''
    describe()
    words.style.minHeight = words.offsetHeight+'px'
    words.replaceChildren()
  }
  const appear = delay => [...words.children].forEach((el,i) => move(el,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:620,delay:delay+i*80}))
  function arrived() {
    enterState('figure')
    describe()
    $('.room-home',words).focus({preventScroll:true,focusVisible:false})
  }

  // --- The machine at work ---

  // The large capsule on its way to the middle. "x" says how far it has come from the dish.
  function floating(x, time = 0) {
    const {eye} = look(), up = soft(x), wide = figure.clientWidth/view.scale
    // It ends where the picture of the figure is, a little in front of the machine.
    const goal = middle.map((v,i) => mix(v,eye[i],.1)+(i===1 ? wide*.135+sin(time/1300)*.014 : 0))
    const at = [0,dish.y,dish.z].map((v,i) => mix(v,goal[i],i===2 ? late(x) : up))
    return steps(shift(...at),yaw(17*up),size(mix(reel.ball,wide*.380,up)),roll(-14*up+sin(time/1700)*2),pitch(mix(86,-24,up)))
  }
  const large = (x, time, more) => ({fade:0,prize:{tint:paints[next],pose:floating(x,time),...more}})
  function perform(time) {
    const {coin,slot:before,inside,crank,reel:begin,stop,fall,floor,hop,dish:rest,rise,end} = work
    const turned = soft(part(time,begin,stop))*PI/3, more = {turns:[-turned,-whole*soft(part(time,crank,stop))],balls:lie(turned,time<fall)}
    if (time>=coin && time<inside) {
      // It rises in front of you, large and with its face to you. Then it flies to the slot.
      const u = soft(part(time,coin,before)), v = 1-u, low = middle[1]-view.height/view.scale/2+.560
      const way = [[-.430,low,1.400],[-.780,.840,1.900],[slot.x,slot.y,slot.z+.280]], [x,y,z] = [0,1,2].map(i => way[0][i]*v*v+way[1][i]*2*u*v+way[2][i]*u*u)
      more.coin = steps(shift(x,y,z-.400*part(time,before+90,inside)**2),yaw(17+433*soft(part(u,.250,1))),roll(-20*v),size(mix(.170,.085,u)))
      more.clear = part(time,coin,coin+320)
    }
    if (time>=fall && time<rise) {
      // It sinks back into the reel and drops. In the dish it hops once and rolls towards you.
      const drop = part(time,fall+130,floor), jump = part(time,floor,hop), way = soft(part(time,floor,rest)), start = [24-next*37%60-60,-40+next*17%25]
      const y = time<floor ? mix(reel.y-reel.far,dish.y,drop*drop) : dish.y+.220*jump*(1-jump)
      const z = time<floor ? mix(reel.z-.240*soft(part(time,fall,fall+170)),.300,soft(part(drop,.450,.750))) : mix(.300,dish.z,way)
      more.balls.push({tint:paints[next],pose:steps(shift(0,y,z),size(reel.ball),roll(start[0]*(1-soft(drop))),pitch(mix(start[1],0,soft(drop))+86*way))})
    }
    if (time>=rise) Object.assign(more,large(part(time,rise,end)),{fade:1-soft(part(time,rise,rise+750))})
    draw(more)
  }
  let floats
  function wait() {
    enterState('capsule')
    words.innerHTML = `<div class="room-buttons"><button class="btn primary room-open">${t('Kapsel öffnen','Open the capsule')}</button></div>`
    $('.room-open',words).onclick = unpack
    appear(0)
    let began
    const step = now => {
      began ??= now
      draw(large(1,now-began))
      floats = requestAnimationFrame(step)
    }
    step(performance.now())
  }
  async function start() {
    enterState('machine')
    words.innerHTML = `<p class="room-token">${escape(label(find).token)}</p>`
    appear(200)
    play('capsule',work)
    await run(work.end,time => open && perform(time))
    if (open) wait()
  }
  // The halves of the capsule leave, and the figure comes out turning.
  async function unpack() {
    if (state!=='capsule') return
    finish()
    cancelAnimationFrame(floats)
    enterState('opening')
    play('unpack',reveal,find.edition,figureOf(find.key).kind)
    describe()
    for (const el of [screen,picture]) move(el,[{transform:'scale(.160)'},{transform:'none'}],{duration:1200})
    for (const el of foot) move(el,[{opacity:0,translate:'0 34px'},{opacity:1,translate:'0 0'}],{duration:800,delay:900})
    fade(figure,1,{duration:800,delay:900,pseudoElement:'::before'})
    fade(light,1,{duration:1100,delay:950})
    appear(reveal.words)
    prop?.unpack(move(screen,[{opacity:1},{opacity:1}],{duration:reveal.full-reveal.colour,delay:reveal.colour,easing:'linear'}))
    await run(reveal.full,time => {
      if (!open) return
      draw(time<reveal.gone ? large(1,0,{open:soft(part(time,0,850)),alpha:1-soft(part(time,330,reveal.gone))}) : {fade:0})
      turn(-whole*1.250*(1-late(part(time,60,reveal.full))))
    })
    room.classList.add('lit')
    await settled()
    if (open) arrived()
  }
  // Without movement the figure is simply there.
  function present() {
    room.classList.add('lit')
    if (canvas.parentElement===stage) draw({fade:0})
    arrived()
  }

  // --- Coming and going ---

  const measure = () => sized(min(stage.clientWidth,760),min(stage.clientHeight,900))
  // A canvas forgets its picture with a new size.
  const resized = new ResizeObserver(() => {
    if (!open || canvas.parentElement!==stage) return
    measure()
    draw(shown)
  })
  // One more token: the machine comes back with a full reel.
  async function again() {
    const one = state==='figure' && take()
    if (!one) return
    enterState('machine')
    room.classList.remove('lit')
    dress(one)
    paints = label(one).tints.map(rgb)
    if (!machine || still()) return present()
    reserve()
    await run(500,time => open && draw({fade:soft(time/500)}))
    if (open) start()
  }

  // The figure flies to its place in the cabinet, and the light goes on again.
  async function leave() {
    if (!open) return
    open = false
    cancelAnimationFrame(floats)
    cancelAnimationFrame(spin)
    resized.disconnect()
    finish()
    hush()
    const place = home(find), spot = place.getBoundingClientRect(), flies = state==='figure' || state==='opening'
    if (canvas.parentElement===stage && corner?.isConnected) {
      corner.append(canvas)
      settle()
    }
    if (!still()) {
      if (flies) {
        enterState('figure')
        place.classList.add('away')
        play('shelve')
        const now = figure.getBoundingClientRect(), begin = angle, end = Math.round(angle/whole)*whole
        move(figure,[{transform:'none'},{transform:`translate(${spot.left-now.left}px,${spot.top-now.top}px) scale(${spot.width/now.width})`}],{duration:900,easing:'cubic-bezier(.5,.02,.2,1)'})
        // It turns its front to you. At the end the still picture takes over.
        if (prop) {
          run(560,time => turn(mix(begin,end,soft(time/560))))
          fade(picture,1,{duration:200,delay:560})
          fade(screen,0,{duration:140,delay:740})
        }
      }
      for (const el of [words,close,...(flies ? [light] : [figure])]) fade(el,0,{duration:260})
      fade(wall,0,{duration:640,delay:140})
      await Promise.allSettled(running.map(({finished}) => finished))
    }
    place.classList.remove('away')
    place.closest('.tier').classList.add('lit')
    room.remove()
    prop?.destroy()
    place.focus({preventScroll:true,focusVisible:false})
  }
  close.onclick = leave
  room.oncancel = e => { e.preventDefault(); leave() }
  room.onclick = e => {
    if (e.target.closest('button') || !open) return
    if (state==='capsule') unpack()
    else if (state!=='figure') { hush(); finish() }
  }

  // --- The way in ---

  const quick = still(), away = (take ? corner : from)?.getBoundingClientRect()
  enterState(take ? 'machine' : 'figure')
  if (take && machine) stage.append(canvas)
  document.body.append(room)
  room.showModal()
  room.style.setProperty('--paint',label(find).paint)
  if (take) paints = label(find).tints.map(rgb)
  if (take && machine && !quick) {
    // The light goes out, and the machine comes into the middle.
    reserve()
    measure()
    machine.dye()
    draw()
    resized.observe(stage)
    const now = canvas.getBoundingClientRect()
    move(canvas,[{transform:`translate(${away.left+away.width/2-now.left-now.width/2}px,${away.top+away.height/2-now.top-now.height/2}px) scale(${min(away.height/2.820,away.width/1.980)/view.scale})`},{transform:'none'}],{duration:950,easing:'cubic-bezier(.45,.05,.2,1)'})
    fade(wall,1,{duration:600})
    fade(close,1,{duration:500,delay:500})
    requestAnimationFrame(() => requestAnimationFrame(() => { if (open && !prop) dress(find) }))
    await settled()
    if (!open) return
    if (!prop) dress(find)
    return start()
  }
  if (take || quick) {
    dress(find)
    return present()
  }
  // A figure comes out of the cabinet.
  describe()
  figure.classList.add(find.edition)
  room.dataset.edition = find.edition
  room.toggleAttribute('data-flat',true)
  picture.src = pictureOf(find)
  const now = figure.getBoundingClientRect()
  from.classList.add('away')
  play('shelve')
  move(figure,[{transform:`translate(${away.left-now.left}px,${away.top-now.top}px) scale(${away.width/now.width})`},{transform:'none'}],{duration:800,easing:'cubic-bezier(.4,.02,.2,1)'})
  fade(wall,1,{duration:520})
  fade(light,1,{duration:700,delay:250})
  fade(close,1,{duration:400,delay:300})
  appear(420)
  room.classList.add('lit')
  await settled()
  from.classList.remove('away')
  if (open) dress(find)
}
