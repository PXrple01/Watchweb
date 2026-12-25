// A figure from the cabinet, large in a dark room. It flies out of its place, you can turn it,
// and below it stands on which day it came. The cabinet itself is in cabinet.js, the rules are
// in figures.js.
import { $, $$, enterRoom, escape, icon, t } from '../ui.js'
import { glide, still } from '../motion.js'
import { play } from '../sound.js'
import { createProp, propCanvas } from '../props/index.js'
import { editionName, pictureOf, stand } from '../cabinet.js'
import { editions, figureOf } from '../figures.js'

const whole = Math.PI*2, mix = (a, b, x) => a+(b-a)*x, soft = x => x*x*(3-2*x)
// How much larger the canvas of a figure is than its picture, so you can turn it
const space = 1.250

let styled
async function style() {
  const file = window.kassettoAssets?.['cabinet/room.css'] ?? new URL('room.css',import.meta.url).href
  const answer = await fetch(file), el = document.createElement('style')
  if (!answer.ok) throw new Error('Missing: room.css')
  el.textContent = await answer.text()
  document.head.append(el)
}
export const prepare = () => styled ??= style().catch(error => { styled = null; throw error })

// "all" are the editions you have of this object, the first one is shown. "label" knows the
// words for a figure.
export async function show(key, all, label) {
  await prepare()
  const place = () => $(`.cabinet [data-key="${key}"]`), from = place(), {kind,variant} = figureOf(key)
  if (!from) return
  const room = document.createElement('dialog')
  room.className = 'figure-room'
  room.setAttribute('aria-label',t('Figur','Figure'))
  room.innerHTML = `<div class="room-wall" tabindex="-1" autofocus></div><div class="room-light"></div>
    <div class="room-stage"><div class="figurine room-figure">${stand}<img alt="" draggable="false"></div></div>
    <div class="room-words" role="status"></div>
    <button class="room-close glass" aria-label="${t('Schließen','Close')}" title="${t('Schließen','Close')}">${icon('x')}</button>`
  const [wall,light,words,close,figure] = ['wall','light','words','close','figure'].map(name => $('.room-'+name,room))
  const picture = $('img',figure), screen = propCanvas('room')
  figure.append(screen)
  let open = true, find, prop, running = []

  // A tap ends everything that moves.
  const move = (el, frames, options) => {
    const animation = el.animate(frames,{fill:'both',easing:glide,...options})
    running.push(animation)
    return animation
  }
  const fade = (el, to, options) => move(el,[{opacity:1-to},{opacity:to}],{easing:'ease',...options})
  const finish = () => { for (const animation of running) animation.finish() }
  // The last frame of a movement looks like the style sheet, so it can let go.
  async function settled() {
    const list = [...running]
    await Promise.allSettled(list.map(({finished}) => finished))
    for (const animation of list) animation.cancel()
    running = running.filter(animation => !list.includes(animation))
  }

  // --- The figure and what is written below it ---

  let angle = 0, speed = 0, spin, grip
  const turn = to => { angle = to; prop?.turn(to) }
  // The still picture is there at once, the object follows when nothing moves.
  function pick(one) {
    find = one
    const {name,series,count,when,what,paint} = label(one)
    figure.className = `figurine room-figure ${one.edition}`
    room.dataset.edition = one.edition
    room.style.setProperty('--paint',paint)
    picture.src = pictureOf(one)
    words.innerHTML = `<small class="room-edition">${escape(editionName(one.edition))}</small><h2>${escape(name)}</h2>
      <p>${escape(series)} · ${escape(count)}</p><p class="room-day"><b>${escape(when)}</b> ${escape(what)}</p>
      ${all.length>1 ? `<div class="room-editions" role="group" aria-label="${t('Ausgabe','Edition')}">${all.map(({edition}) => `<button data-edition="${edition}" aria-pressed="${edition===one.edition}">${escape(editionName(edition))}</button>`).join('')}</div>` : ''}
      <button class="btn primary room-home">${t('Zurück in die Vitrine','Back to the cabinet')}</button>`
    $('.room-home',words).onclick = leave
    for (const button of $$('.room-editions button',words)) button.onclick = () => {
      if (button.dataset.edition===one.edition) return
      play('toggle')
      pick(all.find(({edition}) => edition===button.dataset.edition))
      build()
      $('.room-editions [aria-pressed=true]',words).focus()
    }
  }
  function build() {
    prop?.destroy()
    prop = createProp(screen,kind,variant,{edition:editions.indexOf(find.edition),space})
    // Its back says how far you were on that day.
    prop?.setEpisode(label(find).number)
    room.toggleAttribute('data-flat',!prop)
    angle = 0
  }
  function coast() {
    speed *= .945
    turn(angle+speed)
    spin = Math.abs(speed)>.0015 ? requestAnimationFrame(coast) : null
  }
  figure.onpointerdown = e => {
    if (!prop || !open) return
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
    if (!prop || !open || !/^Arrow(Left|Right)$/.test(e.key)) return
    e.preventDefault()
    turn(angle+(e.key==='ArrowLeft' ? -.350 : .350))
  }

  // --- Coming and going ---

  // Between its place in the cabinet and the middle of the room
  const small = () => {
    const spot = place().getBoundingClientRect(), now = figure.getBoundingClientRect()
    return `translate(${spot.left-now.left}px,${spot.top-now.top}px) scale(${spot.width/now.width})`
  }
  async function leave(event) {
    if (!open) return
    open = false
    const back = exit()
    cancelAnimationFrame(spin)
    finish()
    // The page may have been drawn again in the meantime.
    const home = place()
    // Some browsers have already moved the whole page aside when you swipe back.
    if (!still() && !event?.hasUAVisualTransition) {
      if (home) {
        play('shelve')
        move(figure,[{transform:'none'},{transform:small()}],{duration:900,easing:'cubic-bezier(.5,.02,.2,1)'})
        home.classList.add('away')
        // It turns its front to you. At the end the still picture takes over.
        if (prop) {
          const begin = angle, end = Math.round(angle/whole)*whole, start = performance.now()
          requestAnimationFrame(function step(now) {
            const x = Math.min(1,Math.max(0,now-start)/560)
            turn(mix(begin,end,soft(x)))
            if (x<1) requestAnimationFrame(step)
          })
          fade(picture,1,{duration:200,delay:560})
          fade(screen,0,{duration:140,delay:740})
        }
      } else fade(figure,0,{duration:260})
      for (const el of [words,close,light]) fade(el,0,{duration:260})
      fade(wall,0,{duration:640,delay:140})
      await Promise.allSettled(running.map(({finished}) => finished))
    }
    await back
    home?.classList.remove('away')
    room.remove()
    prop?.destroy()
    home?.focus({preventScroll:true,focusVisible:false})
  }
  close.onclick = leave
  room.oncancel = e => { e.preventDefault(); leave() }
  room.onclick = e => { if (!e.target.closest('button')) finish() }

  pick(all[0])
  document.body.append(room)
  room.showModal()
  const exit = enterRoom(leave)
  if (still()) build()
  else {
    room.toggleAttribute('data-flat',true)
    play('shelve')
    move(figure,[{transform:small()},{transform:'none'}],{duration:800,easing:'cubic-bezier(.4,.02,.2,1)'})
    from.classList.add('away')
    fade(wall,1,{duration:520})
    fade(light,1,{duration:700,delay:250})
    fade(close,1,{duration:400,delay:300})
    ;[...words.children].forEach((el,i) => move(el,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:620,delay:420+i*80}))
    await settled()
    if (!open) return
    from.classList.remove('away')
    build()
  }
  $('.room-home',words).focus({preventScroll:true,focusVisible:false})
}
