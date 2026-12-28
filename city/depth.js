// The picture above a series has a depth. What stands in front is cut out and lies on a plane
// of its own, and the place behind it is painted. When you scroll, swipe over the picture or
// move the mouse, the planes shift a little differently, as if you looked past the figure.
// When a tape starts they come together softly, and the figures of a manga stand up from the
// page, see popup.js. How the planes are made is written in artwork/tiefe.md.
import { $, $$, asset } from './ui.js'
import { imageFor } from './banners.js'
import { quiet, still } from './motion.js'
import { later } from './idle.js'

// The planes in front of the background, from the back to the front. The number says how far
// each one moves compared to the nearest.
export const planes = {
  onepiece:[1], sea:[1], sword:[1],
  naruto:[1], leaf:[1], night:[1],
  bleach:[.55,1], bleach2:[1], bleach3:[1],
  ippo:[.6,1], ippo2:[.6,1], ippo3:[1],
  monster:[1], monster2:[.55,1], monster3:[1],
  fmab:[1], fmab2:[1], fmab3:[.65,1],
  shangrila:[1], shangrila2:[1], shangrila3:[1],
  aoashi:[1], aoashi2:[1], aoashi3:[1],
  shadow:[1], shadow2:[1], shadow3:[1],
  bluelock:[.6,1], bluelock2:[.4,1], bluelock3:[1],
  pickmeup:[.45,1], pickmeup2:[1], pickmeup3:[.5,1],
  overgeared:[1], overgeared2:[1], overgeared3:[1],
  bluelock4:[1], bluelock5:[1], bluelock6:[1],
  pickmeup4:[1], pickmeup5:[1], pickmeup6:[1],
  overgeared4:[1], overgeared5:[1], overgeared6:[1]
}
// Where the figures of a manga stand, in hundredths of the height of the picture.
// A zero belongs to the page itself and does not stand up.
export const feet = {
  bluelock:[80,96], bluelock2:[0,80], bluelock3:[100],
  pickmeup:[80,91], pickmeup2:[100], pickmeup3:[100,100],
  overgeared:[100], overgeared2:[100], overgeared3:[100],
  bluelock4:[100], bluelock5:[100], bluelock6:[84],
  pickmeup4:[84], pickmeup5:[69], pickmeup6:[95],
  overgeared4:[100], overgeared5:[77], overgeared6:[96]
}

// Every set of pictures is only loaded once. "depth/name.webp" covers the place behind the
// figures, "depth/name-1.webp" and so on are the figures.
export const filesOf = name => [name,...planes[name].map((_,i) => `${name}-${i+1}`)].map(file => `depth/${file}.webp`)
const sets = new Map()
function load(name) {
  if (!planes[name]) return null
  if (!sets.has(name)) {
    const pictures = filesOf(name).map(file => Object.assign(new Image(),{alt:'',draggable:false,decoding:'sync',src:asset(file)}))
    const set = {pictures,ready:false}
    // The banner itself belongs to it, because a figure never stands in front of an empty frame.
    const whole = new Promise((there, missing) => Object.assign(new Image(),{onload:there,onerror:missing,src:imageFor([name])}))
    set.loading = Promise.all([whole,...pictures.map(picture => picture.decode())]).then(() => { set.ready = true })
    // Without a connection the picture simply stays flat. The next visit tries again.
    set.loading.catch(() => sets.delete(name))
    sets.set(name,set)
  }
  return sets.get(name)
}

// A book needs its figures at once, because they stand up when it opens.
export function prepareDepth(names) {
  if (!still()) later('depth',names.map(name => () => { load(name) }))
}

// What is printed on the page of a book, and what stands on it
export const printed = scene => $$('.plane:not(.stands)',scene)
export const standing = scene => $$('.plane.stands',scene)

const clamp = (value, low, high) => Math.max(low,Math.min(high,value))

export function deepen(scene, name) {
  const set = still() ? null : load(name)
  if (!set) return {arrive() {},destroy() {}}
  const watch = new AbortController(), on = (target, type, act) => target.addEventListener(type,act,{passive:true,signal:watch.signal})
  const ground = $('.plane',scene), layers = [{el:ground}]
  let side = 0, above = 0, below = 0, end = 1

  // Where you look from: x to the side, y how far the picture has scrolled away
  const view = {x:0,y:0}, goal = {x:0,y:0}, hand = {x:0,y:0}
  let frame = 0, time = 0, pace = 110
  function place() {
    for (const {el,share} of layers) el.style.translate = share ?
      `${(view.x*side*share).toFixed(2)}px ${(-view.y*below*share).toFixed(2)}px` : `${(-view.x*side).toFixed(2)}px ${(view.y*above).toFixed(2)}px`
  }
  // It follows softly and comes to rest without swinging.
  function follow(now) {
    const part = 1-Math.exp(-Math.min(50,now-time)/pace)
    time = now
    view.x += (goal.x-view.x)*part
    view.y += (goal.y-view.y)*part
    const arrived = Math.abs(goal.x-view.x)+Math.abs(goal.y-view.y)<.004
    if (arrived) Object.assign(view,goal)
    place()
    frame = arrived ? 0 : requestAnimationFrame(follow)
  }
  function look(speed) {
    pace = speed
    goal.x = hand.x
    goal.y = clamp(scrollY/end+hand.y,-above/below,1)
    if (frame || goal.x===view.x && goal.y===view.y) return
    time = performance.now()
    frame = requestAnimationFrame(follow)
  }
  function measure() {
    // The planes are larger than the frame. That is all the room they have.
    side = -ground.offsetLeft
    above = -ground.offsetTop
    below = above*parseFloat(getComputedStyle(ground).getPropertyValue('--room'))
    const {top,height} = scene.getBoundingClientRect()
    end = Math.max(1,top+scrollY+height)
    look(pace)
  }

  // A finger takes the figure along. The mouse is like your head: what is near moves away from it.
  let start = null
  function release() {
    start = null
    hand.x = hand.y = 0
    look(330)
  }
  on(scene,'pointerdown',event => {
    if (event.pointerType!=='mouse' && !event.target.closest('.prop')) start = event.clientX
  })
  on(scene,'pointermove',event => {
    const {left,top,width,height} = scene.getBoundingClientRect()
    if (event.pointerType==='mouse') {
      hand.x = clamp(1-2*(event.clientX-left)/width,-1,1)*.8
      hand.y = clamp(2*(event.clientY-top)/height-1,-1,1)*.18
      look(260)
    } else if (start!==null) {
      hand.x = clamp((event.clientX-start)/(width*.4),-1,1)
      look(80)
    }
  })
  on(scene,'pointerleave',release)
  for (const type of ['pointerup','pointercancel']) on(scene,type,event => { if (event.pointerType!=='mouse') release() })
  on(window,'scroll',() => look(start===null ? 110 : pace))
  on(window,'resize',() => { if (layers.length>1) measure() })

  function build(late) {
    const [behind,...figures] = set.pictures.map(picture => picture.cloneNode())
    let last = ground
    const shown = figures.map((picture,i) => {
      const el = document.createElement('div'), foot = feet[name]?.[i]
      el.className = 'plane figure'+(foot ? ' stands' : '')
      if (foot) el.style.transformOrigin = `50% ${foot}%`
      el.append(picture)
      last.after(el)
      last = el
      layers.push({el,share:planes[name][i]})
      return late && el.animate([{opacity:0},{opacity:1}],400).finished
    })
    // The picture below still shows the figure. It is covered as soon as nobody sees it any more.
    if (late) Promise.all(shown).then(() => ground.append(behind),() => {})
    else ground.append(behind)
    measure()
  }
  if (set.ready) build()
  // Too late for the ritual: wait until it is over, so that nothing appears in the middle of it.
  else Promise.all([set.loading,$('.art',ground).decode()]).then(quiet).then(() => { if (!watch.signal.aborted) build(true) },() => {})
  return {
    // As if a camera came to rest while the picture opens
    arrive(delay) {
      if (layers.length<2) return
      view.x = 1
      place()
      Promise.race([quiet(),new Promise(go => setTimeout(go,delay))]).then(() => look(520))
    },
    destroy() {
      watch.abort()
      cancelAnimationFrame(frame)
    }
  }
}
