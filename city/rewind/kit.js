// The toolbox of the editions. It knows the numbers of the year, finds the pictures of a
// series and helps with everything that moves. An edition only has to look different.
import { t, titleOf, escape, asset } from '../ui.js'
import { play } from '../sound.js'
import { still, glide, turnable, foil } from '../motion.js'
import { osd, pixels } from '../osd.js'
import { barcode, logo } from '../card.js'
import { banners, bannerFocus, imageFor } from '../banners.js'
import { propChoices } from '../props/index.js'
import * as words from './words.js'
import { blend, letters, trim, crop, edge, paper } from './ink.js'

const {point,whole,many} = words

// --- Pictures of a series or manga -------------------------------------------------------

const banner = ({kind,design}) => (banners[kind] ?? banners.custom)[design[1]]
export const picture = item => imageFor(banner(item))
const focus = item => bannerFocus[banner(item)[0]] ?? 50
const image = (item, src, extra = '') => `<img src="${escape(src)}" alt="" draggable="false" decoding="async" ${extra}>`
// The wide picture. With "true" the real picture of the episode takes its place once it is
// loaded. It comes from the same servers as the pictures in the list of episodes.
const photo = (item, real) => image(item,picture(item),`style="object-position:50% ${focus(item)}%" ${real && item.stills ? `data-stills="${escape(JSON.stringify(item.stills))}"` : ''}`)
const thing = item => asset((propChoices[item.kind] ?? propChoices.custom)[item.design[2]].image)
const object = item => image(item,thing(item))
const art = item => image(item,/src="([^"]+)"/.exec(window.coverArt(item.kind,item.design[0]))[1])

// The tape or book itself
function box(item) {
  const design = item.design[0], {count,total,seen} = item
  return item.manga ? window.createBook(item.kind,{count:seen ?? count,total,line:t('Gelesen','Read'),headline:words.chapters(count),stamps:[]},design) :
    window.createTape(item.kind,seen ?? count,total,design,item.name)
}
// The colours of its cover, see vhs/vhs.css and books/books.css
const known = new Map()
function colors({kind, design:[print]}) {
  const key = kind+print
  if (!known.has(key)) {
    const probe = document.createElement('i')
    probe.className = 'kt-tape kt-'+kind
    probe.dataset.print = print
    probe.hidden = true
    document.body.append(probe)
    const style = getComputedStyle(probe)
    known.set(key,Object.fromEntries(['ink','dye','glint'].map(name => [name,style.getPropertyValue('--kt-'+name).trim()])))
    probe.remove()
  }
  return known.get(key)
}

// --- Movement ------------------------------------------------------------------------------

// Runs with every picture of the screen until the element has left the page.
function frame(el, draw) {
  const began = performance.now()
  let last = began
  const step = now => {
    if (!el.isConnected || draw(Math.max(0,now-began),Math.max(0,Math.min(50,now-last)))===false) return
    last = now
    requestAnimationFrame(step)
  }
  requestAnimationFrame(step)
}
const after = (el, wait, act) => setTimeout(() => { if (el.isConnected) act() },still() ? 0 : wait)
function move(el, frames, options = {}) {
  if (still()) return null
  return el.animate(frames,{duration:600,easing:glide,fill:'backwards',...options})
}
// One after the other
const row = (list, frames, {gap = 70, delay = 0, ...options} = {}) =>
  [...list].map((el,i) => move(el,frames,{delay:delay+i*gap,...options}))
// Counts up to a number that stood there before, so nobody has to wait for it.
function count(el, value, {digits = 0, time = 1900, delay = 0, text = n => point(n,digits)} = {}) {
  el.textContent = text(value)
  if (still()) return
  el.textContent = text(0)
  frame(el,now => {
    const part = Math.min(1,Math.max(0,(now-delay)/time))
    el.textContent = text(value*(1-(1-part)**3))
    return part<1
  })
}
// How large the stage is shown, see index.js. Fingers and pictures need to know it.
export const view = {scale:1}
const sharp = () => Math.min(2,(devicePixelRatio || 1)*view.scale)
// Where a finger is on a drawing, in the measures of the drawing
function spot(el, e) {
  const {left,top} = el.getBoundingClientRect()
  return [(e.clientX-left)/view.scale,(e.clientY-top)/view.scale]
}
// A drawing area as sharp as the screen. "sized" draws it again whenever its size changes.
function surface(canvas, sized) {
  const pen = canvas.getContext('2d')
  const measure = () => {
    const {clientWidth:width,clientHeight:height} = canvas, fine = sharp()
    if (!width || canvas.width===Math.round(width*fine) && canvas.height===Math.round(height*fine)) return
    canvas.width = Math.round(width*fine)
    canvas.height = Math.round(height*fine)
    pen.setTransform(fine,0,0,fine,0,0)
    sized(pen,width,height)
  }
  measure()
  new ResizeObserver(measure).observe(canvas)
  return pen
}
// The names of series come in every length. They may run over several lines, but no word is torn
// apart as long as a smaller size prevents it.
function torn(el) {
  const words = document.createTreeWalker(el,NodeFilter.SHOW_TEXT), range = document.createRange()
  while (words.nextNode()) for (const {0:word,index} of words.currentNode.data.matchAll(/[^\s-]+/g)) {
    range.setStart(words.currentNode,index)
    range.setEnd(words.currentNode,index+word.length)
    if (range.getClientRects().length>1) return true
  }
}
// Makes a text smaller until it fits into its box, see [data-fit] in index.js. Many fonts are
// taller than their line. That is why letters may stick out a little, whole lines may not.
export function fit(el) {
  const cut = () => { const room = el.clientHeight; el.style.maxHeight = 'none'; const all = el.clientHeight; el.style.maxHeight = ''; return all>room+1 }
  el.style.fontSize = ''
  const start = parseFloat(getComputedStyle(el).fontSize)
  for (let size=start; size>Math.max(13,start*.3) && (el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+size*.4 || cut() || size>start*.55 && torn(el)); ) el.style.fontSize = (size *= .95)+'px'
}

// --- Printed pictures ----------------------------------------------------------------------

const load = async src => { const img = new Image(); img.referrerPolicy = 'no-referrer'; img.src = src; await img.decode(); return img }
// The list of episodes shows small pictures. Here one of them fills the window, and most servers
// keep the same picture in a larger size as well.
export const larger = src => src.replace('/ic/464x261/','/ic/1920x1080/').replace('_AC_SX720_','_AC_SX1920_').replace('_1_2.png','_1_1.png')
  .replace('_full.jpg','_fwide.jpg').replace('/t/p/w500/','/t/p/w1280/').replace('.width=560,','.width=1600,')
// Often there are two addresses for an episode. The sharpest picture wins, and the slow ones are
// not waited for. If there is nothing but a tiny one, the wide picture of the series stays.
const shots = new Map()
export function shot(sources = []) {
  const key = sources.join(' ')
  if (!shots.has(key)) shots.set(key,new Promise(done => {
    let best
    const take = img => { if (img.naturalWidth<240) return; if (img.naturalWidth>(best?.naturalWidth ?? 0)) best = img; setTimeout(() => done(best),1500) }
    Promise.all(sources.map(src => load(larger(src)).catch(() => load(src)).then(take,() => {}))).then(() => done(best))
  }))
  return shots.get(key)
}
// Grids of dots, as on newspapers and in manga. Every ink has a colour, the angle of its grid
// and a function that tells from red, green and blue (0 to 1) how much of it is needed.
const black = [['#141216',Math.PI/4,(r,g,b) => 1-(r*.3+g*.59+b*.11)]]
function raster(pen, img, {x = 0, y = 0, w, h, step, focus = 50, inks = black}) {
  const {naturalWidth:wide = img.width,naturalHeight:high = img.height} = img, cols = Math.ceil(w/step), rows = Math.ceil(h/step), small = document.createElement('canvas'), look = small.getContext('2d',{willReadFrequently:true})
  small.width = cols
  small.height = rows
  look.imageSmoothingQuality = 'high'
  const scale = Math.max(cols/wide,rows/high), iw = wide*scale, ih = high*scale
  look.drawImage(img,(cols-iw)/2,(rows-ih)*focus/100,iw,ih)
  const {data} = look.getImageData(0,0,cols,rows), far = Math.hypot(w,h)/2, within = (n, most) => n<0 ? 0 : n>=most ? most-1 : n
  pen.save()
  pen.beginPath()
  pen.rect(x,y,w,h)
  pen.clip()
  pen.globalCompositeOperation = 'multiply'
  for (const [color,angle,amount] of inks) {
    const cos = Math.cos(angle), sin = Math.sin(angle)
    pen.fillStyle = color
    pen.beginPath()
    for (let v=-far; v<far; v+=step) for (let u=-far; u<far; u+=step) {
      const px = w/2+u*cos-v*sin, py = h/2+u*sin+v*cos
      if (px<-step || py<-step || px>w+step || py>h+step) continue
      const i = (within(Math.floor(py/step),rows)*cols+within(Math.floor(px/step),cols))*4, need = amount(data[i]/255,data[i+1]/255,data[i+2]/255), r = step*.74*Math.sqrt(Math.max(0,need))
      if (r<step*.1) continue
      pen.moveTo(x+px+r,y+py)
      pen.arc(x+px,y+py,r,0,7)
    }
    pen.fill()
  }
  pen.restore()
}
// Something cut out along its edge, with the white border that scissors leave
function cutout(img, side, border) {
  const [white,sheet] = [0,0].map(() => { const el = document.createElement('canvas'); el.width = el.height = side+border*2; return el }), a = white.getContext('2d'), b = sheet.getContext('2d')
  a.drawImage(img,border,border,side,side)
  a.globalCompositeOperation = 'source-in'
  a.fillStyle = '#fff'
  a.fillRect(0,0,white.width,white.width)
  for (let i=0; i<24; i++) b.drawImage(white,Math.cos(i*Math.PI/12)*border,Math.sin(i*Math.PI/12)*border)
  b.drawImage(img,border,border,side,side)
  return sheet
}
// The same drawing rushing past from top to bottom
function smear(source, far = .28) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), {width,height} = source
  canvas.width = width
  canvas.height = height
  for (let i=0; i<14; i++) { pen.globalAlpha = 1/(i+1); for (const more of [0,height,-height]) pen.drawImage(source,0,(i/13-.5)*height*far+more) }
  return canvas
}
// A printed picture as sharp as the screen. It comes once it is loaded, the page does not wait.
const print = (canvas, src, {zoom = 1, step, ...options}) => load(src).then(img => {
  const fine = sharp()*zoom, w = Math.round(canvas.clientWidth*fine), h = Math.round(canvas.clientHeight*fine)
  if (!w || !h) return
  canvas.width = w
  canvas.height = h
  raster(canvas.getContext('2d'),img,{...options,w,h,step:step*fine})
}).catch(() => {})

// --- Fingers and mouse ---------------------------------------------------------------------

// While a finger holds something, a swipe does not turn the page.
function grab(el, start, moved, end) {
  let from = null
  el.dataset.hold = ''
  el.style.touchAction = 'none'
  el.addEventListener('pointerdown',e => {
    if (!e.isPrimary || e.button) return
    el.setPointerCapture(e.pointerId)
    from = start(e)
  })
  el.addEventListener('pointermove',e => { if (from!==null && e.isPrimary) from = moved(e,from) })
  for (const type of ['pointerup','pointercancel']) el.addEventListener(type,e => { if (from!==null && e.isPrimary) { from = null; end?.() } })
}
// "moved" gets the degrees since the last move, clockwise is positive.
function turn(el, moved, end) {
  const angle = e => {
    const {left,top,width,height} = el.getBoundingClientRect()
    return Math.atan2(e.clientY-top-height/2,e.clientX-left-width/2)*180/Math.PI
  }
  grab(el,angle,(e,last) => { const now = angle(e); moved(((now-last+540)%360+360)%360-180); return now },end)
}
// "moved" gets the way in widths and heights of the element.
function drag(el, moved, end) {
  grab(el,e => [e.clientX,e.clientY],(e,[x,y]) => { moved((e.clientX-x)/el.clientWidth/view.scale,(e.clientY-y)/el.clientHeight/view.scale); return [e.clientX,e.clientY] },end)
}

// --- What every edition can do ----------------------------------------------------------------

// Up to this shape a window gets the pages for an upright screen. The styles ask for the same
// one: "max-aspect-ratio:6/7". An almost square window shows the wide pages.
export const isUpright = ({clientWidth,clientHeight}) => clientWidth/clientHeight<=6/7

export function toolbox(facts, player) {
  const f = facts, {hours,episodes,films,chapters,ratings,arcs} = f

  // The big number: hours, for a few episodes minutes, for readers chapters.
  const nonstop = [f.days && many(f.days,t('Tag','day'),t('Tage','days')),(f.rest || !f.days) && words.hours(f.rest)].filter(Boolean).join(t(' und ',' and '))
  const head = !f.series.length ? {value:chapters,unit:t('Kapitel','chapters'),line:t(`Das sind rund ${words.hours(f.hours)} mit der Nase im Buch.`,`That is about ${words.hours(f.hours)} with your nose in a book.`)} :
    hours<1 ? {value:Math.round(f.seconds/60),unit:t('Minuten Anime','minutes of anime'),line:t('Jedes Archiv fängt klein an.','Every archive starts small.')} :
    {value:hours,unit:hours===1 ? t('Stunde Anime','hour of anime') : t('Stunden Anime','hours of anime'),
      line:hours<30 ? t('Und jede davon hat sich gelohnt.','And every one of them was worth it.') : t(`Das sind ${nonstop} am Stück.`,`That is ${nonstop} nonstop.`)}
  // Where the number comes from, or what it was the year before
  const more = f.before ? hours-f.before.hours : 0
  const aside = f.whole ? t('Im ersten Jahr zählt alles mit, was du mitgebracht hast.','In the first year everything counts that you brought along.') :
    f.before && f.series.length ? more ? t(`${words.hours(Math.abs(more))} ${more>0 ? 'mehr' : 'weniger'} als ${f.year-1}.`,`${words.hours(Math.abs(more))} ${more>0 ? 'more' : 'less'} than in ${f.year-1}.`) :
      t(`Genauso viel wie ${f.year-1}.`,`Just as much as in ${f.year-1}.`) : ''
  // The other totals. What is zero stays away.
  const totals = [[episodes,t('Folge','episode'),t('Folgen','episodes')],[films,t('Film','movie'),t('Filme','movies')],[f.series.length ? chapters : 0,t('Kapitel','chapter'),t('Kapitel','chapters')],
    [ratings,t('Bewertung','rating'),t('Bewertungen','ratings')],[arcs.length,t('Arc','arc'),t('Arcs','arcs')],[f.marathons.count,'Marathon',t('Marathons','marathons')],[f.times?.days ?? 0,t('Tag dabei','day'),t('Tage dabei','days')]]
    .filter(([value]) => value).map(([value,one,more]) => ({value,label:value===1 ? one : more}))

  // Turning back time: from the last day to 1 January. A tap is enough, holding is faster,
  // and whoever moves the thing itself is in charge. "draw" gets the way from 0 to 1 and the day.
  function rewinder({button, draw, sound, done, length = 5200}) {
    const total = Math.max(1,Math.floor((f.until-f.from)/864e5)), date = at => new Date(f.year,0,1+Math.round((1-at)*total))
    let at = 0, speed = 0, held = false, running = false, over = false, busy = 0, seen = date(0).getMonth()
    function show() {
      const now = date(at)
      if (now.getMonth()!==seen) { seen = now.getMonth(); if (!over) play(sound ?? 'hop',.8+seen*.05) }
      draw(at,now,speed)
    }
    function finish() {
      over = true
      running = false
      at = 1
      show()
      button.dataset.done = ''
      done?.()
      after(button,900,player.next)
    }
    function start() {
      if (over) return player.next()
      if (running) return
      if (still()) return finish()
      running = true
      frame(button,(time,step) => {
        // The hand on the thing itself decides for as long as it moves.
        if (busy>0) busy -= step
        else {
          speed += ((held ? 2.3 : 1)/length-speed)*Math.min(1,step/260)
          at = Math.min(1,at+speed*step)
          show()
        }
        if (at>=1) finish()
        return running
      })
    }
    button.addEventListener('pointerdown',e => { if (e.button) return; held = true; button.classList.add('held'); start() })
    for (const type of ['pointerup','pointercancel','pointerleave']) button.addEventListener(type,() => { held = false; button.classList.remove('held') })
    button.addEventListener('click',e => { if (!e.detail) start() })
    button.addEventListener('contextmenu',e => e.preventDefault())
    draw(0,date(0),0)
    return {start, push(part) {
      if (over) return
      start()
      if (over) return
      busy = 420
      speed = Math.min(2.3/length,Math.abs(part)/16)
      at = Math.min(1,Math.max(0,at+part))
      show()
    }}
  }

  // Three buttons, one right answer. The edition draws them, this only knows who is right.
  function guess(el, question, after) {
    const buttons = [...el.querySelectorAll('[data-option]')], answer = el.querySelector('[role=status]')
    buttons.forEach((button,i) => { button.onclick = () => {
      if (el.dataset.done!==undefined) return
      el.dataset.done = ''
      buttons.forEach((other,n) => {
        other.classList.add(question.options[n].right ? 'right' : 'wrong')
        other.setAttribute('aria-disabled',true)
      })
      button.classList.add('chosen')
      const {right} = question.options[i]
      answer.textContent = right ? question.yes : question.no
      play(right ? 'find' : 'flip')
      after?.(right,i)
    } })
  }

  // The page with the song of the year. "skin" says how its tape looks, see road.js. The song and
  // its bands are only fetched when you get there. "frame" is what always stays on the page.
  function tape({name, html, frame = '', enter, ...skin}) {
    if (!f.song.length) return null
    const bring = () => import(player.part('tape.js'))
    let live, visit = 0
    return {
      id:'song', name, skin, enter, stays:true, html:`${frame}<header>${html}</header><div class="road" data-hold></div>`,
      ahead:() => bring().catch(() => {}),
      start(el) {
        const mine = ++visit, host = el.querySelector('.road')
        el.dataset.state = 'start'
        enter?.(el)
        Promise.all([bring(),player.style('tape.css')]).then(([{openTape},sheet]) => {
          if (mine!==visit) return
          live = openTape(host,{facts:f, skin, sheet, calm:still, zoom:() => view.scale, pictures:item => [thing(item),picture(item),focus(item)], hooks:{
            next:player.next, loud:player.loud, state(state) { el.dataset.state = state; player.busy(state==='game') }}})
          el.tape = live
        }).catch(() => { host.innerHTML = `<p class="text">${t('Dieses Lied braucht beim ersten Mal Internet.','This song needs the internet the first time.')}</p>` })
      },
      stop() { visit++; live?.stop(); live = null },
      key:(event, down) => live?.key(event,down),
      back:() => live?.back(),
      hush:() => live?.hush()
    }
  }

  return {
    ...words, t, titleOf, escape, f, head, aside, totals, nonstop, play, still, glide, osd, pixels, barcode, logo, asset,
    picture, focus, photo, thing, object, art, box, colors, frame, after, move, row, count, surface, load, shot, raster, cutout, smear, print, fit, grab, turn, drag, spot, turnable, foil, rewinder, guess, tape, blend, letters, trim, crop, edge, paper, player, upright:isUpright(player.stage),
    kind:words.kindOf(f), ask:(...wanted) => words.question(f,...wanted),
    // The end of every edition: keep the year, start again or look at another edition.
    ending:`<div class="ending"><button class="key" data-end="keep">${t('Ins Regal stellen','Put it on the shelf')}</button><button class="key quiet" data-end="again">${t('Noch mal von vorn','From the start')}</button><button class="key quiet" data-end="others">${t('Andere Ausgabe','Another edition')}</button></div>`
  }
}
