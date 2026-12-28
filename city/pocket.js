// The pocket in the lower right corner of both shelves. Your member card is in it. A tap pulls the
// card out: it flies to its page and becomes large. On the way back it slips in again. In front of
// the shelf the card sits deep in the pocket, at the end of the page it comes out, see style.css.
import { $, $$, asset, english, t } from './ui.js'
import { smallFace } from './card.js'
import { foil, glide, stage, still, turnable } from './motion.js'
import { play } from './sound.js'
import { lostName } from './lost.js'

// The card is 200 units wide here. The edge of the pocket has a notch for the thumb.
const edge = 'M48.4 188.8L131.6 115.7C141.7 106.8 150.4 119.1 163.9 107.3S166.3 85.2 176.4 76.3L259.6 3.2'
const seam = 'M53 194.1L136.2 121C146.3 112.1 155.1 124.4 168.5 112.5S171 90.4 181.1 81.5L264.2 8.5'
const flap = `<svg viewBox="0 0 220 154" aria-hidden="true">
  <defs><linearGradient id="pocket-fold" x1="150" y1="90" x2="220" y2="154" gradientUnits="userSpaceOnUse"><stop class="fold-1"/><stop class="fold-2" offset="1"/></linearGradient></defs>
  <g class="pocket-shade">${[17,14,11,8,5,3].map(width => `<path d="${edge}" stroke-width="${width}"/>`).join('')}</g>
  <path class="pocket-paper" fill="url(#pocket-fold)" d="${edge}L330 3V240H48Z"/><path class="pocket-rim" d="${edge}"/><path class="pocket-seam" d="${seam}"/></svg><b></b>`

let pocket, end, drawn, flights = 0
function build() {
  pocket = document.createElement('a')
  pocket.id = 'pocket'
  pocket.href = '#ausweis'
  pocket.hidden = true
  pocket.innerHTML = `<span class="pocket-card"></span><span class="pocket-flap">${flap}</span>`
  $('main').after(pocket)
  end = document.createElement('i')
  $('main').append(end)
  new IntersectionObserver(peek,{rootMargin:'0px 0px 30px'}).observe(end)
}
// At the end of the page there is room for the whole card.
const peek = () => pocket.classList.toggle('out',end.getBoundingClientRect().top<innerHeight+30)

// Every page change ends a flight that is still in the air.
function land() {
  flights++
  $('.pocket-flight',pocket)?.remove()
  pocket.classList.remove('empty')
}

// Call it when the shelf is drawn. "face" is the show on the photo, "fresh" says that something
// new waits on the page of the card.
export function showPocket(face, name, fresh) {
  if (!pocket) build()
  land()
  peek()
  pocket.hidden = false
  pocket.classList.toggle('fresh',fresh)
  pocket.title = t('Mein Ausweis','My card')+(fresh ? ' · '+t('In deiner Vitrine steht eine neue Figur','There is a new figure in your cabinet') : '')
  pocket.setAttribute('aria-label',pocket.title)
  const now = [face?.id,face?.design[0],name,pocket.title].join()
  if (now===drawn) return
  drawn = now
  $('b',pocket).textContent = t('Ausweis','Card')
  $('.pocket-card',pocket).innerHTML = `<span class="card kt-${face?.kind ?? 'member'}" data-print="${face?.design[0] ?? 0}"><span class="card-model"><span class="card-body">${smallFace(face)}</span></span></span>`
}
export function hidePocket() {
  if (!pocket) return
  land()
  pocket.hidden = true
}
// Behind the card there can be a file. It comes and goes with the pocket. See lost.js.
export function showFile(fresh, open) {
  const file = $('.pocket-file') ?? document.createElement('button')
  file.className = 'pocket-file'
  file.classList.toggle('fresh',fresh)
  file.innerHTML = '<span>000</span>'
  file.title = t('Akte','File')+' 000'
  file.setAttribute('aria-label',file.title)
  file.onclick = open
  pocket.after(file)
}
// And a tape that nobody else has.
export function lostTape(open) {
  const box = document.createElement('div'), name = lostName(english), tape = window.createTape('custom',0,0,0,name)
  box.className = 'shelf-item'
  box.innerHTML = '<div class="tape-actions"></div>'
  tape.classList.add('kt-lost')
  $('.kt-art',tape).remove()
  $('.kt-title',tape).innerHTML = `<b>000</b><img src="${asset(`lost/title-${t('de','en')}.svg`)}" alt="" draggable="false">`
  for (const label of $$('.kt-label',tape)) label.lastChild.data = t('NR','NO')+'. 000'
  for (const edge of $$('.kt-spine',tape)) edge.lastChild.data = ' 000'
  const back = $('.kt-back',tape)
  for (const node of back.childNodes) if (node.nodeType===3 && node.data.trim()) node.data = t('VERLIEHEN','LENT')
  $(':scope>b',back).textContent = '31.12.96'
  tape.removeAttribute('aria-description')
  tape.title = name
  box.prepend(tape)
  foil(tape)
  turnable(tape,$('.kt-case',tape),open)
  return box
}

const small = angle => `rotateZ(-4deg) rotateX(0deg) rotateY(${angle}deg)`
// On its page the card leans a little to the side, like the style sheet says.
const large = angle => `rotateZ(-2.500deg) rotateX(9deg) rotateY(${angle}deg)`
const away = {transform:'translate(46%,46%)',opacity:0}, there = {transform:'none',opacity:1}
const grown = {transform:'translateZ(.600cqw) scale(1.360)'}, plain = {transform:'translateZ(.600cqw) scale(1)'}

// The card flies in a layer that stands still: on the page it would make the page wider for a
// moment. "spot" is its place on the page. It also wears the face of the small card, where only
// the fine print is missing and the logo is larger.
function prepare(card, spot) {
  const flight = document.createElement('span'), room = pocket.getBoundingClientRect(), body = $('.card-body',card)
  // The layer sits on whole pixels and the card keeps the fraction, so nothing jumps at the end.
  const left = Math.floor(spot.left), top = Math.floor(spot.top)
  flight.className = 'pocket-flight'
  Object.assign(flight.style,{left:left-room.left+'px',top:top-room.top+'px',width:spot.width+'px',height:spot.height+'px'})
  Object.assign(card.style,{left:spot.left-left+'px',top:spot.top-top+'px'})
  pocket.classList.add('empty')
  const {left:x,top:y,width,height} = $('.pocket-card>.card',pocket).getBoundingClientRect()
  body.insertAdjacentHTML('beforeend',$('.card-body',pocket).innerHTML)
  card.classList.remove('lit')
  card.classList.add('carried')
  flight.append(card)
  $('.pocket-flap',pocket).before(flight)
  const [face,badge] = [...body.children].slice(-2)
  return {flight,body,face,badge,mine:++flights,
    inside:`translate(${x+width/2-left-spot.width/2}px,${y+height/2-top-spot.height/2}px) scale(${width/spot.width})`}
}
// What is on the screen follows a little later.
function follow(animate, elements, delay) {
  for (const el of elements) {
    const {left,top} = el.getBoundingClientRect()
    if (top<innerHeight) animate(el,[{opacity:0,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:440,delay:delay(left/innerWidth),easing:glide})
  }
}

// "card" is the large one on the page that was just opened.
export function pullOut(card) {
  if (still() || !pocket || pocket.hidden) return hidePocket()
  const {animate,begun,done} = stage(500), whole = 860, spot = card.getBoundingClientRect(), space = card.cloneNode()
  space.style.visibility = 'hidden'
  card.replaceWith(space)
  const {flight,body,face,badge,mine,inside} = prepare(card,spot)
  begun.push(() => play('card'))
  animate(flight,[{transform:inside},{transform:'none'}],{duration:whole,easing:'cubic-bezier(.45,0,.18,1)'})
  animate(body,[{transform:small(0),easing:'ease-in-out'},{transform:large(9),offset:.45,easing:'ease-in-out'},{transform:large(-11)}],{duration:whole})
  animate(badge,[grown,plain],{duration:whole*.62,delay:whole*.2,easing:'ease-in-out'})
  animate(face,[{opacity:1},{opacity:0}],{duration:whole*.4,delay:whole*.3})
  // The empty pocket leaves through the corner.
  animate($('.pocket-flap',pocket),[there,away],{duration:320,delay:whole*.32,easing:'ease-in'})
  follow(animate,document.querySelectorAll('.crumbs,.rename,.cabinet,.album,.eggs'),() => whole*.62)
  // The photo of the quiz looks out as soon as the card lies on it.
  const photo = $('.card-stand>.instant')
  if (photo) animate(photo,[{opacity:0,transform:'translateY(-26px)'},{opacity:1,transform:'none'}],{duration:480,delay:whole*.8,easing:glide})
  done(() => {
    face.remove()
    badge.remove()
    card.classList.remove('carried')
    card.style.left = card.style.top = ''
    space.replaceWith(card)
    if (mine===flights) hidePocket()
    else flight.remove()
  })
}

// "card" comes from the page that is gone now, "from" is where it was. The shelf follows from the
// left as soon as the card has passed.
export function putBack(card, from) {
  if (still() || !pocket || pocket.hidden || !card.firstElementChild) return
  // Its page was scrolled and the card out of sight. Then the pocket comes back with the card in it.
  if (from.bottom<from.height*.5) return pocket.animate([away,there],{duration:420,easing:glide})
  const {animate,begun,done} = stage(560), whole = 800, {flight,body,face,badge,mine,inside} = prepare(card,from)
  const turn = parseFloat(body.style.getPropertyValue('--kt-turn')) || 0, now = turn+(card.dataset.flipped==='true' ? 9 : -11), goal = Math.round(now/360)*360
  begun.push(() => play('card',true))
  animate(flight,[{transform:'none'},{transform:inside}],{duration:whole,easing:'cubic-bezier(.5,0,.25,1)'})
  const turning = {duration:whole*.8,easing:'cubic-bezier(.45,0,.3,1)'}
  animate(body,[{transform:large(now)},{transform:small(goal)}],turning)
  // Seen from its edge the card only throws a narrow shadow.
  if (Math.abs(goal-now)>90) animate(card,[{scale:'1 1'},{scale:'.3 1',offset:1-90/Math.abs(goal-now)},{scale:'1 1'}],{...turning,pseudoElement:'::before'})
  animate(badge,[plain,grown],{duration:whole*.62,delay:whole*.18,easing:'ease-in-out'})
  animate(face,[{opacity:0},{opacity:1}],{duration:whole*.4,delay:whole*.3})
  animate($('.pocket-flap',pocket),[away,there],{duration:320,easing:glide})
  follow(animate,document.querySelectorAll('.page-title,.shelf-item,.blank'),x => 240+x*430)
  done(() => {
    flight.remove()
    if (mine===flights) land()
  })
}
