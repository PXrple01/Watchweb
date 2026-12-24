// The ritual of a book, the counterpart of insert and eject in motion.js. It comes from a
// lending library: the book lies down on the desk and opens, a number stamp hits the card
// inside, the pages turn while the book comes up to you, the picture folds out like the
// colour pages of a magazine, and everything on it stands up, see popup.js.
import { $, $$, t, escape } from './ui.js'
import { closeUp, glide, lift, move, stage, still, turned, usesRecorder } from './motion.js'
import { numberOf, tracker } from './tracker.js'
import { readingLog, stampDate } from './manga.js'
import { lieDown, standUp, touchable } from './popup.js'
import { eye, pitch, project, roll, shift, size, steps, yaw } from './space.js'
import { numberWheels, readyStamp } from './stamp.js'
import { hush, play } from './sound.js'

const swing = 'cubic-bezier(.45,0,.2,1)', leafing = 'cubic-bezier(.42,0,.38,1)'
// The same curves for everything that is calculated here
const curve = name => {
  const [a,b,c,d] = name.match(/[\d.]+/g).map(Number), along = (p,q,t) => 3*(1-t)*(1-t)*t*p+3*(1-t)*t*t*q+t**3
  return x => {
    let low = 0, high = 1
    for (let i=0; i<16; i++) { const t = (low+high)/2; if (along(a,c,t)<x) low = t; else high = t }
    return along(b,d,low)
  }
}
const swinging = curve(swing), turning = curve(leafing)
// All measures of the book are hundredths of its width on the shelf, see books.css.
const pageWide = 90, shape = 1.5333, deep = 7.6, far = 430
// Heights in the book: the picture, and what lies above and below it before the pages turn.
const level = {picture:7.1, cover:.5, card:.34, back:.22, sheet:.1, block:-.12}
// How the book lies on the desk, and how far its open cover hangs down. It must not sink in.
const lying = {pitch:41, turn:-3.5}, droop = Math.asin((level.picture+deep-level.cover-.4)/pageWide)*180/Math.PI
// How far the lying book reaches up when its cover stands upright, and down, from its middle
const upright = 124, below = 70
// Where the free part of the window begins: below the header, as long as you can see it
const ceiling = () => Math.max(0,Math.ceil($('header').getBoundingClientRect().bottom))
// The lending card on the first page
const card = {top:20,head:16,row:12}
const stampWide = 56

function element(className, style = {}, ...content) {
  const node = document.createElement('div')
  node.className = className
  for (const [name,value] of Object.entries(style)) node.style[name] = typeof value==='number' ? value+'px' : value
  node.append(...content)
  return node
}

// The three poses of the book and the way between them. While you look at the card the book
// is closer to you. In the end both pages are exactly as high as the picture and lie in the
// plane of the screen, so the picture can be printed on them edge to edge.
function layout({rect,angles}, view, middle, side) {
  const unit = rect.width/100, page = view.height/shape, flat = page/(pageWide*unit), top = ceiling()
  // Lying on the desk it needs room for its open cover, for its near edge, which looks wider,
  // and above all for the moment when the cover stands upright. Nothing touches the header.
  const zoom = Math.min(1.36,innerWidth*.485/(page*1.16),(innerHeight-top-20)*pageWide/(page*(upright+below)))
  const tall = page*zoom/pageWide, low = Math.max(top+10+upright*tall,Math.min(middle.y,innerHeight-10-below*tall))
  const x = middle.x-rect.left-rect.width/2, y = middle.y-rect.top-rect.height/2
  const inside = {left:-side*pageWide/2*unit,deep:-level.picture*unit}
  return {
    unit, page, flat, middle, low, top, height:view.height, side,
    shelf:{x:0,y:0,scale:1,roll:angles[0],pitch:angles[1],yaw:angles[2],turn:0,left:0,deep:0},
    desk:{x,y:y+low-middle.y,scale:flat*zoom,roll:0,pitch:lying.pitch,yaw:0,turn:side*lying.turn,...inside},
    open:{x,y,scale:flat,roll:0,pitch:0,yaw:0,turn:0,...inside},
    // The same way that "travel" writes down for the browser, for everything that is drawn here
    matrix:pose => steps(shift(pose.x,pose.y),size(pose.scale),eye(far*unit),
      roll(pose.roll),pitch(pose.pitch),yaw(pose.yaw),roll(pose.turn),shift(pose.left,0,pose.deep)),
    // The middle of a row on the card, in hundredths, seen from the middle of the closed book
    row:n => [0,card.top+card.head+card.row*(n+.5)-pageWide*shape/2,level.picture+level.card]
  }
}
const between = (a, b, p) => Object.fromEntries(Object.keys(a).map(key => [key,a[key]+(b[key]-a[key])*p]))
const frames = (duration, at) => {
  const count = Math.max(2,Math.round(duration/18))
  return Array.from({length:count+1},(_,i) => at(i/count))
}
// Moves the book in small steps. The mover carries the picture of the book over the screen,
// the angles belong to the case in it. The eye stays between them, at the model, where it is
// on the shelf as well: Safari loses all depth when the eye is part of the case itself.
function travel(animate, {copy,jacket}, at, options) {
  const way = frames(options.duration,at)
  animate(copy,way.map(({x,y,scale}) => ({transform:move(x,y,scale)})),options)
  animate(jacket,way.map(pose => ({transform:`${turned(pose.roll,pose.pitch,pose.yaw)} rotateZ(${pose.turn}deg) translate3d(${pose.left}px,0,${pose.deep}px)`})),options)
}

// Light comes from the top left. A page that turns gets darker or brighter with its angle.
// As soon as it looks away it has no shade at all: Safari would let it shine through.
const shadeOf = (side, degrees, inside) => {
  const angle = degrees*Math.PI/180, up = inside ? -1 : 1
  if (up*Math.cos(angle)<-.25) return 0
  return Math.max(0,Math.min(.5,(.84-up*(.84*Math.cos(angle)-side*.45*Math.sin(angle)))*.3))
}

// Gives the flying book an inside: the back of its cover, the card, some pages.
// All of them turn around the spine. Japanese books have it on the right.
function bind({copy}, {unit}, stamps, extra = '') {
  const tape = copy.firstChild, jacket = $('.kt-case',tape), front = $('.kt-front',tape)
  const side = tape.dataset.bind==='right' ? 1 : -1
  let owner = ''
  try { owner = localStorage.getItem('kassetto-name') ?? '' } catch {}
  const shade = () => element('kt-shade')
  const leaf = (className, html = '') => {
    const node = document.createElement('span')
    node.className = 'kt-leaf '+className
    node.innerHTML = html
    node.append(shade())
    jacket.append(node)
    return node
  }
  const ground = element('kt-ground')
  ground.style.transform = `translateZ(${-deep*unit}px)`
  jacket.prepend(ground)
  const block = leaf('kt-paper')
  block.style.transform = `translateZ(${(level.picture+level.block)*unit}px)`
  const back = leaf('kt-paper')
  const first = leaf('kt-first',`<span class="kt-library"><b>${t('Leihbücherei','Lending library')}</b><i></i></span>
    ${window.lendingCard(stamps)}${extra}<span class="kt-envelope">Kassetto</span>`)
  const inside = leaf('kt-inside',`<span class="kt-plate"><small>Ex Libris</small><b>${escape(owner || 'Kassetto')}</b><i></i></span>`)
  // From here on the cover lies above the pages, also for the browser.
  front.append(shade())
  jacket.append(front)
  // The inside looks the other way, in the same place.
  const flip = ` rotateY(180deg) translateX(${side*100}%)`
  // Whatever lies on top before the turn lies at the bottom after it.
  const at = (degrees, height, more = '') => `translateZ(${level.picture*unit}px) rotateY(${side*degrees}deg) translateZ(${height*unit}px)${more}`
  const turn = (animate, parts, [from,to], {duration,...options}) => {
    for (const [node,height,more,under] of parts) {
      animate(node,[{transform:at(from,height,more)},{transform:at(to,height,more)}],{easing:leafing,duration,...options})
      animate(node.lastChild,frames(duration/4,x => ({opacity:shadeOf(side,from+(to-from)*turning(x),under)})),{duration,...options})
    }
  }
  // The open cover rests on the desk. When the book comes up it is level with the pages.
  // The first leaf has the card in front and an ordinary page behind it.
  const boards = [[front,level.cover],[inside,level.cover,flip,true]], leaves = [[first,level.card],[back,level.back,'',true]]
  // Their places as long as nothing turns
  for (const [node,height,more] of [...boards,...leaves]) node.style.transform = at(0,height,more)
  // Without its cover the book ends with its first page. The case on the shelf has one edge for all.
  const cuts = $$('.kt-base,.kt-edge',tape).map(edge => edge.appendChild(element('kt-cut')))
  return {
    copy, jacket, side, first, ground, tape, cuts,
    cover(animate, from, to, options) { turn(animate,boards,[from,to],options) },
    leaf(animate, opening, options) { turn(animate,leaves,opening ? [0,180] : [180,0],options) }
  }
}

// The picture in parts: one printed on each page and a flap on both sides of the book.
// It lies in the book like every other page and turns with it.
function gatefold(jacket, source, view, {page,unit,flat,side}) {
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
    element('kt-paper',{},element('kt-shade')),element('sheet-back',{},picture))
  const flaps = wide ? [piece(0,a+1,'flap'),piece(c-1,view.width,'flap')] : []
  flaps.forEach((flap,i) => { flap.style.transformOrigin = i ? '0 50%' : '100% 50%' })
  // Everything in here has the size it has on the page in the end.
  const fold = element('gatefold',{width:view.width,height:view.height,transform:
    `translate3d(${side*pageWide/2*unit}px,0,${level.picture*unit}px) scale(${1/flat}) translate(${-half}px,${-view.height/2}px)`},...flaps,below,sheet)
  jacket.append(fold)
  const both = (opening, frames) => opening ? frames : frames.reverse()
  return {
    fold, flaps,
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
      const lift = `translateZ(${level.sheet*unit*flat}px) `
      animate(sheet,both(opening,[{transform:lift+'rotateY(0deg)'},{transform:lift+`rotateY(${side*180}deg)`}]),{easing:leafing,...options})
      animate(sheet.firstChild.firstChild,both(opening,frames(options.duration/4,x => ({opacity:shadeOf(side,180*turning(x))}))),options)
    }
  }
}

const hidden = [{opacity:0},{opacity:0}]
// The shadow on the desk. It grows and shrinks together with the cover.
const closed = 'scaleX(.5)', wide = 'scaleX(1)'

// The stamp comes out from below the header, on the side where the card is. On its way down
// it sets the number, then it presses and leaves again. Its measures are half widths of its
// own foot, see props/library.js, and its time begins when it hits the paper.
const stamping = {before:570,after:420}
const mix = (a, b, x) => a+(b-a)*x, part = (time, from, to) => Math.max(0,Math.min(1,(time-from)/(to-from)))
const soft = x => x*x*(3-2*x), arriving = x => 1-(1-x)**2.2
function press({layer,animate}, book, place, row, text, before, hit) {
  const stamp = readyStamp(), {canvas} = stamp, foot = stampWide/2*place.unit, {top,side} = place
  const pose = steps(shift(place.middle.x-place.desk.x,place.low-place.desk.y),place.matrix(place.desk))
  // From the stamp to the page: its height is the way out of the paper.
  const paper = steps(pose,shift(...row.map(v => v*place.unit)),[foot,0,0,0, 0,0,foot,0, 0,foot,0,0, 0,0,0,1])
  // The picture is as large as the space in which it moves, but never larger than the window.
  const reach = [[-3.4,0,1.6],[4,0,1.2],[-3.4,0,-2.4],[4,0,-2.4],[-3.4,4,-1],[3.4,4,-1]].map(point => project(paper,point))
  const [xs,ys] = [0,1].map(i => reach.map(point => point[i]))
  const left = Math.max(0,Math.floor(Math.min(...xs))), right = Math.min(innerWidth,Math.ceil(Math.max(...xs)))
  const bottom = Math.min(innerHeight,Math.ceil(Math.max(...ys)))
  const width = right-left, height = bottom-top, sharp = Math.min(3,Math.max(2,devicePixelRatio))
  Object.assign(canvas,{width:Math.round(width*sharp),height:Math.round(height*sharp)})
  Object.assign(canvas.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'})
  layer.append(canvas)
  stamp.dye()
  const screen = steps([2/width,0,0,0, 0,-2/height,0,0, 0,0,-1/(1000*place.unit),0, -1,1,0,1],shift(-left,-top),paper)
  const wheels = numberWheels(text,before), start = hit-stamping.before, duration = stamping.before+stamping.after
  // The way you look at the paper
  const looking = steps(pitch(lying.pitch),roll(place.desk.turn)), view = [looking[2],looking[10],looking[6]]
  // How far it has to go until nothing of it is left on the screen
  const [x,y] = project(paper,[0,0,0]), size = Math.abs(project(paper,[1,0,0])[0]-x), far = Math.min(8,((y-top)/size+.6)/.9)
  // Its shadow falls on the page and on the open cover, but not on the air beside them.
  const half = pageWide/stampWide, edge = [side<0 ? -3*half : -half,-(row[1]+pageWide*shape/2)*2/stampWide,side<0 ? half : 3*half,(pageWide*shape/2-row[1])*2/stampWide]
  const clock = animate(canvas,[{opacity:0},{opacity:1,offset:50/duration},{opacity:1,offset:1-50/duration},{opacity:0}],{duration,delay:start})
  const draw = time => {
    const away = 1-arriving(part(time,-stamping.before,-150)), down = part(time,-140,0)**2, up = part(time,95,stamping.after)**2
    const gone = Math.max(away,up), lean = -side*(9*away+5*up)
    const spot = steps(shift(-side*gone*1.7,mix(.5,far,away)*(1-down)+far*up,-gone*far*.33),roll(lean),pitch(-8*gone))
    const give = soft(part(time,-14,40))*(1-soft(part(time,85,190)))
    stamp.draw({place:spot,screen,view,edge,press:give*.2,wheels:wheels.map(wheel => wheel(part(time,-430,-120)))})
  }
  // Somebody who taps quickly may already be at the next book, with the same stamp.
  const mine = stamp.busy = {}
  const tick = () => {
    if (stamp.busy!==mine) return
    // A canvas that nobody sees needs no memory.
    if (!canvas.isConnected) return void Object.assign(canvas,{width:1,height:1})
    const time = (clock.currentTime ?? 0)-hit
    // Once it is gone the clock stands still. Drawing on would hold up the turning pages.
    if (time>=-stamping.before && time<stamping.after) draw(time)
    requestAnimationFrame(tick)
  }
  draw(-stamping.before)
  requestAnimationFrame(tick)
  // The whole book gives way a little.
  for (const node of [book,canvas]) animate(node,[{translate:'0 0'},{translate:'0 3px'},{translate:'0 0'}],{duration:240,delay:hit,easing:'ease-out',fill:'none'})
}

// Building the stamp and mixing its colours takes a moment. It happens while you quietly
// look at the shelf.
let warming
function warmUp() {
  const stamp = readyStamp()
  if (!stamp || stamp.canvas.isConnected) return
  document.body.append(stamp.canvas)
  stamp.dye()
  stamp.canvas.remove()
}
export function prepareStamp() {
  clearTimeout(warming)
  if (usesRecorder() && !still()) warming = setTimeout(() => (window.requestIdleCallback ?? setTimeout)(warmUp),900)
}

const today = () => stampDate(Date.now())
// The chapter you open now and the one before it
function numbers(show) {
  const {count,next} = tracker(show)
  return {text:String(numberOf(show,next)), before:count && next>1 ? String(numberOf(show,next-1)) : '0'}
}

// One thing after the other: nothing starts as long as something still moves in its place.
// All times are in milliseconds, and sound.js gets the same ones.
const flight = 560, covering = 480, leafs = 480, unfolding = 460
// A page may follow when the one before it stands upright.
const follow = leafs/2

export function openBook(flying, scene, show) {
  const {copy} = flying, stamped = usesRecorder() && !!readyStamp(), view = scene.getBoundingClientRect()
  const time = {cover:270}
  time.hit = stamped ? time.cover+covering+250 : 0
  time.leaf = stamped ? time.hit+260 : time.cover+covering-120
  time.sheet = time.leaf+follow
  time.flaps = time.sheet+leafs
  const end = time.rise = time.flaps+unfolding
  const past = readingLog(show), {text,before} = numbers(show)
  const side = copy.firstChild.dataset.bind==='right' ? 1 : -1
  const place = layout(flying,view,{x:view.left+view.width/2,y:view.top+view.height/2},side)
  const book = bind(flying,place,past), set = stage(time.flaps,0,end+touchable), {layer,animate,done} = set
  const picture = gatefold(book.jacket,scene,view,place)
  layer.append(copy)
  play('book',time,show.kind)
  set.skipped = hush
  // The shadow on the shelf stays behind.
  animate(book.tape,[{opacity:1},{opacity:0}],{duration:200,pseudoElement:'::before'})
  travel(animate,book,x => between(place.shelf,place.desk,swinging(x)),{duration:flight})
  animate(book.ground,[{opacity:0,transform:book.ground.style.transform+closed},{opacity:1,transform:book.ground.style.transform+closed}],{duration:260,delay:flight-300})
  animate(book.ground,[{transform:book.ground.style.transform+closed},{transform:book.ground.style.transform+wide}],{duration:covering/2,delay:time.cover+covering/2,easing:'ease-out',fill:'forwards'})
  book.cover(animate,0,180+droop,{duration:covering,delay:time.cover})
  if (stamped) {
    // Today's row on the card
    const row = $$('.kt-card-row',book.first)[past.length]
    row.innerHTML = `<b>${text}</b><b>${today()}</b>`
    row.classList.add('fresh')
    for (const mark of row.children) animate(mark,hidden,{duration:time.hit,fill:'backwards'})
    press(set,copy,place,place.row(past.length),text,before,time.hit)
  }
  // While the pages turn the book comes up, until its pages are as high as the picture.
  const rising = {duration:leafs+follow,delay:time.leaf}
  travel(animate,book,x => between(place.desk,place.open,turning(x)),{...rising,fill:'forwards'})
  book.cover(animate,180+droop,180,{...rising,fill:'forwards'})
  book.leaf(animate,true,{duration:leafs,delay:time.leaf})
  for (const cut of book.cuts) animate(cut,hidden,{duration:time.cover,fill:'backwards'})
  // The last leaf brings the picture. It lies below the card until that one turns.
  animate(picture.fold,hidden,{duration:time.leaf,fill:'backwards'})
  picture.page(animate,true,{duration:leafs,delay:time.sheet})
  // The picture covers the pages now. Its flaps come out from behind their edges.
  for (const flap of picture.flaps) animate(flap,hidden,{duration:time.flaps,fill:'backwards'})
  for (const node of book.jacket.children) if (node!==picture.fold && node!==book.ground) animate(node,hidden,{duration:1,delay:time.flaps,fill:'forwards'})
  animate(book.ground,[{opacity:1},{opacity:0}],{duration:unfolding*.7,delay:time.flaps-60,fill:'forwards'})
  picture.wings(animate,true,{duration:unfolding,delay:time.flaps,easing:'cubic-bezier(.3,.5,.25,1)'})
  // The picture in the book becomes the real one, and everything on that one stands up.
  animate(scene,hidden,{duration:end-20,fill:'backwards'})
  animate(copy,[{opacity:1},{opacity:0}],{duration:180,delay:end,fill:'forwards'})
  animate(copy,[{visibility:'hidden'},{visibility:'hidden'}],{duration:1,delay:end+180,fill:'forwards'})
  standUp(animate,scene,end)
  // Only what is on the screen fades in. The whole list would be a layer of immense size.
  // One card follows the other, and all are released at the very end. Otherwise they take
  // longer than a frame, and the picture above stops for a moment.
  const cards = $$('.crumbs,.episode-header,.grid>*').filter(el => {
    const {top,height} = el.getBoundingClientRect()
    return height && top<innerHeight
  })
  cards.forEach((el,i) => animate(el,[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],
    {duration:420,delay:time.flaps+i*Math.min(45,400/cards.length),easing:glide}))
  done()
}

// The way back: the picture folds up, the book lies down, is stamped as returned and goes
// to its gap in the shelf.
export function closeBook(tape, picture, show) {
  if (!tape || !picture) return Promise.resolve()
  if (still()) { play('toggle'); return Promise.resolve() }
  const flying = lift(tape), {copy,rect} = flying, {article,view} = picture, stamped = usesRecorder() && !!readyStamp()
  const middle = {x:view.left+view.width/2,y:view.top+view.height/2}, visible = middle.y>innerHeight*.12 && middle.y<innerHeight*.9
  const time = {wings:visible ? 210 : 0}
  time.sheet = time.wings+(visible ? unfolding-60 : 0)
  time.leaf = time.sheet+(visible ? follow : 0)
  const lies = time.leaf+(visible ? leafs : 140)
  // The stamp may already be on its way while the last page settles, but not before the book.
  time.hit = stamped ? Math.max(lies+stamping.before-240,stamping.before+100) : 0
  time.cover = stamped ? time.hit+210 : lies-60
  time.fly = time.cover+covering-170
  time.end = time.fly+flight
  const shelf = time.fly+140
  const side = copy.firstChild.dataset.bind==='right' ? 1 : -1
  // The list may have been scrolled far down. Then the book lies below the header.
  if (!visible) middle.y = $('header').getBoundingClientRect().bottom+view.height/2+24
  const place = layout(flying,view,middle,side)
  const book = bind(flying,place,readingLog(show,5),stamped ? `<span class="kt-return"><b>${t('Zurück','Returned')}</b><i>${today()}</i></span>` : '')
  const set = stage(shelf+100), {layer,animate,done} = set
  play('unbook',time,visible)
  set.skipped = hush
  layer.append(copy)
  // The shadow on the shelf waits for the book.
  animate(book.tape,hidden,{duration:time.end,pseudoElement:'::before'})
  const ground = book.ground.style.transform
  if (visible) {
    const parts = gatefold(book.jacket,$('.scene',article),view,place)
    // The live picture stays on top until everything on it lies flat.
    const screen = element('screen',{left:view.left,top:view.top,width:view.width,zIndex:'3'},article)
    screen.inert = true
    layer.append(screen)
    lieDown(animate,$('.scene',article),time.wings-10)
    animate(screen,[{visibility:'hidden'},{visibility:'hidden'}],{duration:1,delay:time.wings,fill:'forwards'})
    parts.wings(animate,false,{duration:time.sheet-time.wings,delay:time.wings,easing:'cubic-bezier(.45,0,.6,.7)'})
    for (const flap of parts.flaps) animate(flap,hidden,{duration:1,delay:time.sheet,fill:'forwards'})
    parts.page(animate,false,{duration:leafs,delay:time.sheet})
    for (const node of book.jacket.children) if (node!==parts.fold && node!==book.ground) animate(node,hidden,{duration:time.sheet,fill:'backwards'})
    book.leaf(animate,false,{duration:leafs,delay:time.leaf})
    // Now the page with the picture lies below the card.
    animate(parts.fold,hidden,{duration:1,delay:lies,fill:'forwards'})
    const sinking = {duration:leafs+follow,delay:time.sheet}
    travel(animate,book,x => between(place.open,place.desk,turning(x)),sinking)
    book.cover(animate,180,180+droop,sinking)
    animate(book.ground,[{opacity:0,transform:ground+wide},{opacity:1,transform:ground+wide}],{duration:300,delay:time.sheet})
  } else animate(copy,[{opacity:0},{opacity:1}],{duration:140})
  const fill = visible ? 'forwards' : 'both'
  if (stamped) {
    animate($('.kt-return',book.first),hidden,{duration:time.hit,fill:'backwards'})
    // This time it prints the day: the first two numbers of the date are on its wheels.
    press(set,copy,place,place.row(2.5),today().slice(0,5),'',time.hit)
  }
  book.cover(animate,180+droop,0,{duration:covering,delay:time.cover,fill})
  for (const cut of book.cuts) animate(cut,hidden,{duration:1,delay:time.cover+covering-30,fill:'forwards'})
  animate(book.ground,[{opacity:1,transform:ground+wide},{opacity:1,transform:ground+closed}],{duration:covering/2,delay:time.cover,easing:'ease-in',fill})
  animate(book.ground,[{opacity:1,transform:ground+closed},{opacity:0,transform:ground+closed}],{duration:200,delay:time.fly,fill:'forwards'})
  // Up to its place, a moment above the gap, and down.
  const above = {...place.shelf,y:-rect.height*.03,scale:1.04}, landing = 200, rising = flight-landing
  travel(animate,book,x => {
    const now = x*flight
    return now<rising ? between(place.desk,above,swinging(now/rising)) : between(above,place.shelf,soft((now-rising)/landing))
  },{duration:flight,delay:time.fly,fill})
  animate($('.kt-model',tape),hidden,{duration:time.end})
  animate(tape,[{opacity:0},{opacity:1}],{duration:190,delay:time.end-190,easing:'ease-in'})
  closeUp(tape,animate,shelf)
  return new Promise(done)
}
