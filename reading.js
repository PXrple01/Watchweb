// The ritual of a book, the counterpart of insert and eject in motion.js. It comes from a
// lending library: the cover opens, a number stamp hits the card inside, the pages fly past,
// and the picture folds out like the colour pages of a magazine.
import { $, $$, t, escape } from './ui.js'
import { closeUp, glide, lift, move, stage, still, turned, usesRecorder } from './motion.js'
import { numberOf, tracker } from './tracker.js'
import { readingLog, stampDate } from './manga.js'
import { buildStamp } from './stamp.js'
import { play } from './sound.js'

const swing = 'cubic-bezier(.45,0,.2,1)', leafing = 'cubic-bezier(.4,0,.35,1)'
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

// Where the open book lies: its spine in the middle, one page on each side. On a narrow
// screen both pages together are exactly as wide as the picture.
function layout(rect, view, middle, side) {
  const own = rect.width*.9*lens
  let page = Math.max(Math.min(own,view.width*.31),view.height*1.07/shape)
  if (page>view.width*.4) page = view.width/2
  const scale = page/own, height = page*shape, unit = rect.width*lens*scale/100
  return {page, height, scale, middle, x:middle.x-side*page/2-rect.left-rect.width/2, y:middle.y-rect.top-rect.height/2,
    // The place of one row on the card
    row:n => ({x:middle.x-side*page/2, y:middle.y-height/2+(card.top+card.head+card.row*(n+.5))*unit})}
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
  const papers = [0,1,2].map(() => leaf('kt-paper'))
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
    // The first leaf has the card in front and an ordinary page behind it.
    leaf(animate, n, opening, options) { turn(animate,n ? [[papers[n],.6-n*.2]] : [[first,.6],[papers[0],.56]],opening,options) }
  }
}

// The picture in parts: one on each page and a flap on both sides of the book.
function gatefold(layer, source, view, {page,height}, side) {
  // Whole pixels, so that no part leaves a gap to its neighbour.
  const snap = x => Math.round((view.left+x)*devicePixelRatio)/devicePixelRatio-view.left
  const half = view.width/2, wide = page<half-1
  const [a,b,c] = wide ? [half-page,half,half+page].map(snap) : [0,snap(half),view.width]
  const piece = (from, to) => {
    const scene = source.cloneNode(false), art = $('.art',source).cloneNode()
    // Otherwise Safari shows an empty page until the picture is ready.
    art.decoding = 'sync'
    scene.append(art)
    const screen = element('screen',{left:-from,width:view.width},element(source.parentElement.className,{},scene))
    return element('fold',{left:from,width:to-from,height:view.height},screen,element('dim'))
  }
  // The last leaf carries one half of the picture on its back. The other half lies below it.
  const [own,other] = side<0 ? [[a,b],[b,c]] : [[b,c],[a,b]]
  // It reaches one pixel over the fold, or the paper would shine through.
  const picture = side<0 ? piece(own[0],own[1]+1) : piece(own[0]-1,own[1]), margin = element('kt-paper',{position:'absolute',inset:'0'})
  Object.assign(picture.style,side<0 ? {left:'auto',right:'-1px'} : {left:'-1px'},{top:(height-view.height)/2+'px'})
  const sheet = element('sheet',{left:other[0],width:other[1]-other[0],top:(view.height-height)/2,height,transformOrigin:side<0 ? '0 50%' : '100% 50%'},
    element('kt-paper'),element('sheet-back',{},margin,picture))
  const flaps = wide ? [piece(0,a+1),piece(c-1,view.width)] : []
  flaps.forEach((flap,i) => { flap.style.transformOrigin = i ? '0 50%' : '100% 50%' })
  const fold = element('gatefold',{left:view.left,top:view.top,width:view.width,height:view.height,perspective:page*5},...flaps,piece(...other),sheet)
  layer.append(fold)
  return {
    fold, margin, wide,
    // Both flaps swing out from behind the pages, and into the light.
    wings(animate, opening, options) {
      flaps.forEach((flap,i) => {
        const frames = [{transform:`rotateY(${i ? 92 : -92}deg)`},{transform:'rotateY(0deg)'}], shade = [{opacity:.7},{opacity:0}]
        animate(flap,opening ? frames : frames.reverse(),options)
        animate(flap.lastChild,opening ? shade : shade.reverse(),options)
      })
    },
    page(animate, opening, options) {
      const frames = [{transform:'rotateY(0deg)'},{transform:`rotateY(${side*180}deg)`}]
      animate(sheet,opening ? frames : frames.reverse(),{easing:leafing,...options})
    }
  }
}

const hidden = [{opacity:0},{opacity:0}]
// The shadow of the open book. It grows and shrinks together with the cover.
const closed = 'scaleX(.5)', wide = 'scaleX(1)'
function shadow({layer,animate}, {page,height,middle}, side, frames, options) {
  const shade = element('book-shade',{left:middle.x-page,top:middle.y-height/2,width:page*2,height,transformOrigin:side<0 ? '100% 50%' : '0 50%'})
  layer.prepend(shade)
  animate(shade,frames,options)
  return shade
}
// The stamp comes down, presses, and is gone again.
function press({layer,animate}, book, place, width, text, before, hit) {
  const {box,knob,cast,roll} = buildStamp(layer,place,width,text,before)
  const up = 'translate(0,-24%) rotate(0deg)', down = 'translate(0,0%) rotate(0deg)', delay = hit-330
  animate(box,[
    {transform:'translate(34%,-120%) rotate(16deg)',opacity:0,easing:'cubic-bezier(.2,.7,.3,1)'},
    {transform:up,opacity:1,offset:.42},{transform:up,opacity:1,offset:.56,easing:'cubic-bezier(.6,0,1,.7)'},
    {transform:down,opacity:1,offset:.66},{transform:down,opacity:1,offset:.76,easing:'cubic-bezier(.5,0,.8,.5)'},
    {transform:'translate(-20%,-150%) rotate(-9deg)',opacity:0}
  ],{duration:500,delay})
  roll(animate,250,delay+40)
  animate(knob,[{transform:'translateY(0)'},{transform:'translateY(17%)'},{transform:'translateY(0)'}],{duration:130,delay:hit-22,easing:'ease-out'})
  animate(cast,[{opacity:0,transform:'translateY(0) scale(1.3)'},{opacity:.4,transform:'translateY(60%) scale(1.15)',offset:.5},
    {opacity:1,transform:'translateY(0) scale(1)',offset:.68},{opacity:0,transform:'translateY(0) scale(1.2)'}],{duration:480,delay})
  // The whole book gives way a little.
  animate(book,[{translate:'0 0'},{translate:'0 5px'},{translate:'0 -1px'},{translate:'0 0'}],{duration:150,delay:hit,easing:'ease-out',fill:'none'})
}

const today = () => stampDate(Date.now())
// The chapter you open now and the one before it
function numbers(show) {
  const {count,next} = tracker(show)
  return {text:String(numberOf(show,next)), before:count && next>1 ? String(numberOf(show,next-1)) : '0'}
}

export function openBook(flying, scene, show) {
  const {copy,rect,from} = flying, stamped = usesRecorder(), view = scene.getBoundingClientRect()
  const time = stamped ? {cover:240,hit:620,leaf:760,sheet:920,flaps:1150,end:1440} : {cover:180,leaf:400,sheet:490,flaps:720,end:1010}
  const past = readingLog(show), {text,before} = numbers(show)
  const book = bind(flying,past), set = stage(time.flaps+100), {layer,animate,done} = set
  const place = layout(rect,view,{x:view.left+view.width/2,y:view.top+view.height/2},book.side)
  layer.append(copy)
  play('book',stamped,show.kind)
  animate(copy,[{transform:move(0,0,1)},{transform:move(place.x,place.y,place.scale)}],{duration:430,easing:swing})
  animate(book.jacket,[{transform:from},{transform:turned(0,0,0)}],{duration:400,easing:swing})
  book.cover(animate,true,{duration:320,delay:time.cover})
  const shade = shadow(set,place,book.side,[{opacity:0,transform:closed},{opacity:1,transform:wide}],{duration:200,delay:time.cover+120})
  if (stamped) {
    // Today's row on the card
    const row = $$('.kt-card-row',book.first)[past.length]
    row.innerHTML = `<b>${text}</b><b>${today()}</b>`
    row.classList.add('fresh')
    for (const mark of row.children) animate(mark,hidden,{duration:time.hit,fill:'backwards'})
    press(set,copy,place.row(past.length),place.page*.62,text,before,time.hit)
  }
  for (const n of [0,1,2]) book.leaf(animate,n,true,{duration:260,delay:time.leaf+n*62})
  // The last leaf brings the picture. It looks like the page below it until it turns.
  const picture = gatefold(layer,scene,view,place,book.side)
  animate(picture.fold,hidden,{duration:time.sheet,fill:'backwards'})
  picture.page(animate,true,{duration:300,delay:time.sheet})
  picture.wings(animate,true,{duration:time.end-time.flaps,delay:time.flaps,easing:'cubic-bezier(.2,.65,.3,1)'})
  const end = picture.wide ? time.end : time.flaps+120
  for (const paper of [copy,shade,picture.margin]) animate(paper,[{opacity:1},{opacity:0}],{duration:200,delay:end-200,fill:'forwards'})
  // From here on it is the real picture, and everything on it appears.
  animate(scene,hidden,{duration:end-20,fill:'backwards'})
  for (const part of $$('.details,.prop,.scene-actions',scene)) animate(part,[{opacity:0},{opacity:1}],{duration:260,delay:end-20,fill:'backwards'})
  // Only what is on the screen fades in. The whole list would be a layer of immense size.
  for (const el of $$('.crumbs,.episode-header,.grid>*')) {
    if (el.getBoundingClientRect().top>innerHeight) break
    animate(el,[{opacity:0,translate:'0 14px'},{opacity:1,translate:'0 0'}],{duration:420,delay:time.sheet-60,easing:glide})
  }
  done()
}

// The way back: the picture folds up, the book is stamped as returned and goes to its gap.
export function closeBook(tape, picture, show) {
  if (!tape || !picture) return Promise.resolve()
  if (still()) { play('toggle'); return Promise.resolve() }
  const flying = lift(tape), {copy,rect,from} = flying, {article,view} = picture, stamped = usesRecorder()
  const centre = {x:view.left+view.width/2,y:view.top+view.height/2}, visible = centre.y>innerHeight*.12 && centre.y<innerHeight*.9
  const start = visible ? 330 : 90, hit = start+270, cover = start+(stamped ? 320 : 100), fly = cover+110, end = fly+520, shelf = fly+170
  const book = bind(flying,readingLog(show,5),stamped ? `<span class="kt-return"><b>${t('Zurück','Returned')}</b><i>${today()}</i></span>` : '')
  const set = stage(shelf+100), {layer,animate,done} = set
  // The list may have been scrolled far down. Then the book lies below the header.
  let place = layout(rect,view,centre,book.side)
  if (!visible) place = layout(rect,view,{x:centre.x,y:$('header').getBoundingClientRect().bottom+place.height/2+24},book.side)
  play('unbook',stamped,start/1000)
  layer.append(copy)
  animate(copy,[{opacity:0},{opacity:1}],{duration:100})
  // The cover only throws a shadow of its own until it stands upright.
  const length = cover+180
  shadow(set,place,book.side,[{opacity:0,transform:wide},{opacity:1,transform:wide,offset:.2},{opacity:1,transform:wide,offset:cover/length},
    {opacity:1,transform:closed,offset:(cover+95)/length},{opacity:0,transform:closed}],{duration:length})
  for (const n of [1,2]) book.leaf(animate,n,false,{duration:1})
  if (visible) {
    const parts = gatefold(layer,$('.scene',article),view,place,book.side)
    // The live picture lies on top for a moment, so its buttons can fade away.
    const screen = element('screen',{left:view.left,top:view.top,width:view.width,zIndex:'3'},article)
    screen.inert = true
    layer.append(screen)
    animate(screen,[{opacity:1},{opacity:0}],{duration:110})
    animate(parts.margin,[{opacity:0},{opacity:1}],{duration:100})
    parts.wings(animate,false,{duration:210,delay:70,easing:'cubic-bezier(.6,0,.8,.5)'})
    parts.page(animate,false,{duration:270,delay:170})
    animate(parts.fold,[{opacity:1},{opacity:0}],{duration:1,delay:438,fill:'forwards'})
    book.leaf(animate,0,false,{duration:220,delay:start-40})
  } else book.leaf(animate,0,false,{duration:1})
  if (stamped) {
    animate($('.kt-return',book.first),hidden,{duration:hit,fill:'backwards'})
    press(set,copy,place.row(2.5),place.page*.62,numbers(show).before,'',hit)
  }
  book.cover(animate,false,{duration:230,delay:cover})
  // Up to its place, a moment above the gap, and down.
  const timing = {duration:end-fly,delay:fly}, above = 1-190/(end-fly)
  animate(copy,[
    {transform:move(place.x,place.y,place.scale),easing:'cubic-bezier(.45,0,.25,1)'},
    {transform:move(0,-rect.height*.035,1.06),offset:above,easing:'cubic-bezier(.5,0,.5,1)'},
    {transform:move(0,0,1)}
  ],timing)
  animate(book.jacket,[{transform:turned(0,0,0),easing:'cubic-bezier(.45,0,.25,1)'},{transform:from,offset:above},{transform:from}],timing)
  animate($('.kt-model',tape),hidden,{duration:end})
  animate(tape,[{opacity:0},{opacity:1}],{duration:190,delay:end-190,easing:'ease-in'})
  closeUp(tape,animate,shelf)
  return new Promise(done)
}
