// The ritual of a book, the counterpart of insert and eject in motion.js. It comes from a
// lending library: the cover opens, a number stamp hits the card inside, the pages fly past,
// and the picture folds out like the colour pages of a magazine.
import { $, $$, t, escape } from './ui.js'
import { closeUp, glide, lift, move, stage, still, turned, usesRecorder } from './motion.js'
import { numberOf, tracker } from './tracker.js'
import { readingLog, stampDate } from './manga.js'
import { buildStamp } from './stamp.js'
import { play } from './sound.js'

const swing = 'cubic-bezier(.45,0,.2,1)', leafing = 'cubic-bezier(.42,0,.38,1)'
// The cover is a little closer to the eye than the middle of the book, see books.css.
const lens = 430/(430-7.6), shape = 1.5333
// The lending card on the first page, in hundredths of the book's width.
const card = {top:20,head:16,row:12}

function element(className, style = {}, ...content) {
  const node = document.createElement('div')
  node.className = className
  for (const [name,value] of Object.entries(style)) node.style[name] = typeof value==='number' ? value+'px' : value
  node.append(...content)
  return node
}

// Where the open book lies: its spine in the middle, one page on each side. Both pages are
// exactly as high as the picture, so the picture can be printed on them edge to edge. While
// you look at the card the book is closer to you, and it settles while the pages turn.
function layout(rect, view, middle, side) {
  const own = rect.width*.9*lens, page = view.height/shape
  const zoom = Math.max(1,Math.min(1.24,own/page,view.width*.49/page)), unit = rect.width*lens*zoom*page/own/100
  const at = zoom => move(middle.x-side*page*zoom/2-rect.left-rect.width/2,middle.y-rect.top-rect.height/2,zoom*page/own)
  return {page, height:view.height, zoom, middle, near:at(zoom), flat:at(1),
    // The place of one row on the card
    row:n => ({x:middle.x-side*page*zoom/2, y:middle.y-view.height*zoom/2+(card.top+card.head+card.row*(n+.5))*unit})}
}

// Gives the flying book an inside: the back of its cover, the card, some pages.
// All of them turn around the spine. Japanese books have it on the right.
function bind({copy,rect}, stamps, extra = '') {
  const tape = copy.firstChild, jacket = $('.kt-case',tape), front = $('.kt-front',tape)
  const side = tape.dataset.bind==='right' ? 1 : -1, unit = rect.width/100
  let owner = ''
  try { owner = localStorage.getItem('kassetto-name') ?? '' } catch {}
  const leaf = (className, html = '') => {
    const node = document.createElement('span')
    node.className = 'kt-leaf '+className
    node.innerHTML = html
    jacket.append(node)
    return node
  }
  leaf('kt-paper kt-block')
  leaf('kt-paper')
  const back = leaf('kt-paper')
  const first = leaf('kt-first',`<span class="kt-library"><b>${t('Leihbücherei','Lending library')}</b><i></i></span>
    ${window.lendingCard(stamps)}${extra}<span class="kt-envelope">Kassetto</span>`)
  const inside = leaf('kt-inside',`<span class="kt-plate"><small>Ex Libris</small><b>${escape(owner || 'Kassetto')}</b><i></i></span>`)
  // The inside looks the other way, in the same place.
  const flip = ` rotateY(180deg) translateX(${side*100}%)`
  // Whatever lies on top before the turn lies at the bottom after it.
  const at = (degrees, height, more = '') => `translateZ(${6.8*unit}px) rotateY(${degrees}deg) translateZ(${height*unit}px)${more}`
  const turn = (animate, parts, opening, options) => {
    const [from,to] = opening ? [0,side*180] : [side*180,0]
    for (const [node,height,more] of parts) animate(node,[{transform:at(from,height,more)},{transform:at(to,height,more)}],{easing:leafing,...options})
  }
  return {
    jacket, side, first,
    cover(animate, opening, options) { turn(animate,[[front,.8],[inside,.8,flip]],opening,options) },
    // The leaf has the card in front and an ordinary page behind it.
    leaf(animate, opening, options) { turn(animate,[[first,.6],[back,.56]],opening,options) }
  }
}

// The picture in parts: one printed on each page and a flap on both sides of the book.
function gatefold(layer, source, view, {page,zoom}, side) {
  // Whole pixels, so that no part leaves a gap to its neighbour.
  const snap = x => Math.round((view.left+x)*devicePixelRatio)/devicePixelRatio-view.left
  const half = view.width/2, wide = page<half-1
  const [a,b,c] = wide ? [half-page,half,half+page].map(snap) : [0,snap(half),view.width]
  const piece = (from, to, className) => {
    const scene = source.cloneNode(false), art = $('.art',source).cloneNode()
    // Otherwise Safari shows an empty page until the picture is ready.
    art.decoding = 'sync'
    scene.append(art)
    const screen = element('screen',{left:-from,width:view.width},element(source.parentElement.className,{},scene))
    return element('fold '+className,{left:from,width:to-from,height:view.height},screen,element('dim'))
  }
  // The last leaf carries one half of the picture on its back. The other half lies below it.
  // It reaches one pixel over the fold, or the paper would shine through.
  const [own,other] = side<0 ? [[a,b+1],[b,c]] : [[b-1,c],[a,b]]
  const picture = piece(...own,side<0 ? 'left' : 'right'), below = piece(...other,side<0 ? 'right' : 'left')
  Object.assign(picture.style,side<0 ? {left:'auto',right:'-1px'} : {left:'-1px'})
  const sheet = element('sheet',{left:other[0],width:other[1]-other[0],height:view.height,transformOrigin:side<0 ? '0 50%' : '100% 50%'},
    element('kt-paper'),element('sheet-back',{},picture))
  const flaps = wide ? [piece(0,a+1,'flap'),piece(c-1,view.width,'flap')] : []
  flaps.forEach((flap,i) => { flap.style.transformOrigin = i ? '0 50%' : '100% 50%' })
  const fold = element('gatefold',{left:view.left,top:view.top,width:view.width,height:view.height,perspective:page*5},...flaps,below,sheet)
  layer.append(fold)
  const both = (opening, frames) => opening ? frames : frames.reverse()
  return {
    fold,
    // Both flaps swing out from behind the edges of the pages, and into the light.
    // At the same time the fold in the middle gets flat.
    wings(animate, opening, options) {
      flaps.forEach((flap,i) => {
        animate(flap,both(opening,[{transform:`rotateY(${i ? 90 : -90}deg)`},{transform:'rotateY(0deg)'}]),options)
        animate(flap.lastChild,both(opening,[{opacity:.6},{opacity:0}]),options)
      })
      for (const half of [picture,below]) animate(half.lastChild,both(opening,[{opacity:1},{opacity:0}]),options)
    },
    page(animate, opening, options) {
      animate(sheet,both(opening,[{transform:'rotateY(0deg)'},{transform:`rotateY(${side*180}deg)`}]),{easing:leafing,...options})
    },
    settle(animate, opening, options) { animate(fold,both(opening,[{scale:zoom},{scale:1}]),{easing:leafing,...options}) }
  }
}

const hidden = [{opacity:0},{opacity:0}]
// The shadow of the open book. It grows and shrinks together with the cover.
const closed = 'scaleX(.5)', wide = 'scaleX(1)'
function shadow({layer,animate}, {page,height,middle,zoom}, side, frames, options) {
  const shade = element('book-shade',{left:-page,top:-height/2,width:page*2,height,transformOrigin:side<0 ? '100% 50%' : '0 50%'})
  const table = element('book-table',{left:middle.x,top:middle.y,scale:String(zoom)},shade)
  layer.prepend(table)
  animate(shade,frames,options)
  return table
}
// The stamp comes down, presses, and is gone again.
const stamping = {before:460,after:250}
function press({layer,animate}, book, place, width, text, before, hit) {
  const {box,knob,cast,roll} = buildStamp(layer,place,width,text,before)
  const delay = hit-stamping.before, duration = stamping.before+stamping.after, at = time => (stamping.before+time)/duration
  const up = 'translate(0,-20%) rotate(0deg)', down = 'translate(0,0%) rotate(0deg)'
  animate(box,[
    {transform:'translate(14%,-78%) rotate(7deg)',opacity:0,easing:'cubic-bezier(.2,.7,.3,1)'},
    {transform:up,opacity:1,offset:at(-190)},{transform:up,opacity:1,offset:at(-95),easing:'cubic-bezier(.6,0,1,.7)'},
    {transform:down,opacity:1,offset:at(0)},{transform:down,opacity:1,offset:at(60),easing:'cubic-bezier(.45,0,.7,.6)'},
    {transform:'translate(-8%,-86%) rotate(-5deg)',opacity:0}
  ],{duration,delay})
  roll(animate,300,delay+60)
  animate(knob,[{transform:'translateY(0)'},{transform:'translateY(17%)'},{transform:'translateY(0)'}],{duration:180,delay:hit-30,easing:'ease-out'})
  animate(cast,[{opacity:0,transform:'translateY(0) scale(1.3)'},{opacity:.4,transform:'translateY(60%) scale(1.15)',offset:at(-190)},
    {opacity:1,transform:'translateY(0) scale(1)',offset:at(0)},{opacity:0,transform:'translateY(0) scale(1.2)'}],{duration,delay})
  // The whole book gives way a little.
  animate(book,[{translate:'0 0'},{translate:'0 4px'},{translate:'0 0'}],{duration:220,delay:hit,easing:'ease-out',fill:'none'})
}

const today = () => stampDate(Date.now())
// The chapter you open now and the one before it
function numbers(show) {
  const {count,next} = tracker(show)
  return {text:String(numberOf(show,next)), before:count && next>1 ? String(numberOf(show,next-1)) : '0'}
}

// One thing after the other: nothing starts as long as something still moves in its place.
// All times are in milliseconds, and sound.js gets the same ones.
const flight = 540, swinging = 460, leafs = 470, unfolding = 460
// A page may follow when the one before it stands upright.
const follow = leafs/2

export function openBook(flying, scene, show) {
  const {copy,rect,from} = flying, stamped = usesRecorder(), view = scene.getBoundingClientRect()
  const time = {cover:250}
  time.hit = stamped ? time.cover+swinging+210 : 0
  time.leaf = stamped ? time.hit+stamping.after-60 : time.cover+swinging-120
  time.sheet = time.leaf+follow
  time.flaps = time.sheet+leafs
  const past = readingLog(show), {text,before} = numbers(show)
  const book = bind(flying,past), set = stage(time.flaps), {layer,animate,done} = set
  const place = layout(rect,view,{x:view.left+view.width/2,y:view.top+view.height/2},book.side)
  layer.append(copy)
  play('book',time,show.kind)
  animate(copy,[{transform:move(0,0,1)},{transform:place.near}],{duration:flight,easing:swing})
  animate(book.jacket,[{transform:from},{transform:turned(0,0,0)}],{duration:flight-60,easing:swing})
  book.cover(animate,true,{duration:swinging,delay:time.cover})
  const table = shadow(set,place,book.side,[{opacity:0,transform:closed},{opacity:1,transform:wide}],{duration:280,delay:time.cover+200})
  if (stamped) {
    // Today's row on the card
    const row = $$('.kt-card-row',book.first)[past.length]
    row.innerHTML = `<b>${text}</b><b>${today()}</b>`
    row.classList.add('fresh')
    for (const mark of row.children) animate(mark,hidden,{duration:time.hit,fill:'backwards'})
    press(set,copy,place.row(past.length),place.page*place.zoom*.62,text,before,time.hit)
  }
  book.leaf(animate,true,{duration:leafs,delay:time.leaf})
  // The last leaf brings the picture. It looks like the page below it until it turns.
  const picture = gatefold(layer,scene,view,place,book.side)
  animate(picture.fold,hidden,{duration:time.sheet,fill:'backwards'})
  picture.page(animate,true,{duration:leafs,delay:time.sheet})
  // Meanwhile the book moves back until its pages are as high as the picture.
  const settling = {duration:leafs+follow,delay:time.leaf,easing:leafing}
  animate(copy,[{transform:place.near},{transform:place.flat}],{...settling,fill:'forwards'})
  animate(table,[{scale:place.zoom},{scale:1}],settling)
  picture.settle(animate,true,settling)
  // The picture covers the pages now. Its flaps come out from behind their edges.
  animate(copy,hidden,{duration:1,delay:time.flaps,fill:'forwards'})
  picture.wings(animate,true,{duration:unfolding,delay:time.flaps,easing:'cubic-bezier(.3,.5,.25,1)'})
  const end = time.flaps+unfolding
  animate(table,[{opacity:1},{opacity:0}],{duration:unfolding,delay:time.flaps,fill:'forwards'})
  // From here on it is the real picture, and everything on it appears.
  animate(scene,hidden,{duration:end-20,fill:'backwards'})
  for (const part of $$('.details,.prop,.scene-actions',scene)) animate(part,[{opacity:0},{opacity:1}],{duration:380,delay:end-60,fill:'backwards'})
  // Only what is on the screen fades in. The whole list would be a layer of immense size.
  for (const el of $$('.crumbs,.episode-header,.grid>*')) {
    if (el.getBoundingClientRect().top>innerHeight) break
    animate(el,[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:520,delay:time.flaps+160,easing:glide})
  }
  done()
}

// The way back: the picture folds up, the book is stamped as returned and goes to its gap.
export function closeBook(tape, picture, show) {
  if (!tape || !picture) return Promise.resolve()
  if (still()) { play('toggle'); return Promise.resolve() }
  const flying = lift(tape), {copy,rect,from} = flying, {article,view} = picture, stamped = usesRecorder()
  const centre = {x:view.left+view.width/2,y:view.top+view.height/2}, visible = centre.y>innerHeight*.12 && centre.y<innerHeight*.9
  const time = {wings:visible ? 90 : 0}
  time.sheet = time.wings+(visible ? unfolding-110 : 0)
  time.leaf = time.sheet+(visible ? follow : 0)
  const open = time.leaf+(visible ? leafs : 140)
  time.hit = stamped ? open+stamping.before-150 : 0
  time.cover = stamped ? time.hit+90 : open-60
  time.fly = time.cover+swinging-190
  time.end = time.fly+flight
  const shelf = time.fly+120
  const book = bind(flying,readingLog(show,5),stamped ? `<span class="kt-return"><b>${t('Zurück','Returned')}</b><i>${today()}</i></span>` : '')
  const set = stage(shelf+100), {layer,animate,done} = set
  // The list may have been scrolled far down. Then the book lies below the header.
  let place = layout(rect,view,centre,book.side)
  if (!visible) place = layout(rect,view,{x:centre.x,y:$('header').getBoundingClientRect().bottom+place.height*place.zoom/2+24},book.side)
  play('unbook',time,visible)
  layer.append(copy)
  // The cover only throws a shadow of its own until it stands upright.
  const appear = visible ? time.wings : 0, upright = time.cover+swinging/2-appear, length = upright+90
  const table = shadow(set,place,book.side,[{opacity:0,transform:wide},{opacity:1,transform:wide,offset:160/length},{opacity:1,transform:wide,offset:(time.cover-appear)/length},
    {opacity:1,transform:closed,offset:upright/length},{opacity:0,transform:closed}],{duration:length,delay:appear})
  if (visible) {
    const parts = gatefold(layer,$('.scene',article),view,place,book.side)
    // The live picture lies on top for a moment, so its buttons can fade away.
    const screen = element('screen',{left:view.left,top:view.top,width:view.width,zIndex:'3'},article)
    screen.inert = true
    layer.append(screen)
    animate(screen,[{opacity:1},{opacity:0}],{duration:time.wings+40})
    parts.wings(animate,false,{duration:time.sheet-time.wings,delay:time.wings,easing:'cubic-bezier(.45,0,.6,.7)'})
    parts.page(animate,false,{duration:leafs,delay:time.sheet})
    animate(copy,hidden,{duration:time.sheet,fill:'backwards'})
    book.leaf(animate,false,{duration:leafs,delay:time.leaf})
    // The page with the picture lies in the book again, below the card that is just turning.
    animate(parts.fold,hidden,{duration:1,delay:time.leaf+follow,fill:'forwards'})
    const settling = {duration:leafs+follow,delay:time.sheet,easing:leafing}
    animate(copy,[{transform:place.flat},{transform:place.near}],settling)
    animate(table,[{scale:1},{scale:place.zoom}],settling)
    parts.settle(animate,false,settling)
  } else animate(copy,[{opacity:0},{opacity:1}],{duration:140})
  if (stamped) {
    animate($('.kt-return',book.first),hidden,{duration:time.hit,fill:'backwards'})
    press(set,copy,place.row(2.5),place.page*place.zoom*.62,numbers(show).before,'',time.hit)
  }
  book.cover(animate,false,{duration:swinging,delay:time.cover})
  // Up to its place, a moment above the gap, and down.
  const timing = {duration:time.end-time.fly,delay:time.fly,fill:visible ? 'forwards' : 'both'}, above = 1-220/(time.end-time.fly)
  animate(copy,[
    {transform:place.near,easing:swing},
    {transform:move(0,-rect.height*.03,1.04),offset:above,easing:'cubic-bezier(.5,0,.5,1)'},
    {transform:move(0,0,1)}
  ],timing)
  animate(book.jacket,[{transform:turned(0,0,0),easing:swing},{transform:from,offset:above},{transform:from}],{...timing,fill:'both'})
  animate($('.kt-model',tape),hidden,{duration:time.end})
  animate(tape,[{opacity:0},{opacity:1}],{duration:190,delay:time.end-190,easing:'ease-in'})
  closeUp(tape,animate,shelf)
  return new Promise(done)
}
