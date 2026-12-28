// The map view: it unfolds the sheet, lets the figures of paper stand up on it, puts the names
// and the reel on it and lets you push it around. What the sheets look like is written in the
// files of the series, how they are printed in press.js. The land itself is one still picture.
import { $, $$, enterRoom, t, icon, escape, titleOf, scoreText, scoreColor } from '../ui.js'
import { play } from '../sound.js'
import { still, glide } from '../motion.js'
import { completed, storyArcs, skippedArc } from '../ratings.js'
import { isManga } from '../tracker.js'
import { survey } from '../atlas.js'
import { sticker } from '../stickers.js'
import { readable } from '../colors.js'
import { words } from '../manga.js'
import { fineness } from './kit.js'
import { cover, roller, brief, gap } from './paper.js'
import { breeze } from './breeze.js'
import { part, prepare, press } from './press.js'

const frame = () => new Promise(done => requestAnimationFrame(done))
const breath = () => new Promise(done => setTimeout(done))
const clamp = (n, low, high) => Math.max(low,Math.min(high,n))

let styled
async function style() {
  const answer = await fetch(part('maps.css')), el = document.createElement('style')
  if (!answer.ok) throw new Error('Missing: maps.css')
  el.textContent = await answer.text()
  document.head.append(el)
}

// --- How far you are ----------------------------------------------------------------------

// What the map knew when you looked at it the last time. Only this device needs to know that.
const key = 'kassetto-maps'
const remembered = () => { try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} } }
const remember = (id, state) => { try { localStorage.setItem(key,JSON.stringify({...remembered(),[id]:state})) } catch {} }

// --- The reel -----------------------------------------------------------------------------

const reel = `<svg viewBox="0 0 44 56" aria-hidden="true"><path class="pin" d="M22 54C18 44 3 38 3 21A19 19 0 0 1 41 21C41 38 26 44 22 54Z"/>
  <g class="disc"><circle cx="22" cy="21" r="13.500"/><path d="M22 10.500a4.300 4.300 0 0 1 0 8.600 4.300 4.300 0 0 1 0-8.600ZM31.100 26.300a4.300 4.300 0 0 1-7.450-4.300 4.300 4.300 0 0 1 7.450 4.300ZM12.900 26.300a4.300 4.300 0 0 0 7.450-4.300 4.300 4.300 0 0 0-7.450 4.300Z"/></g></svg>`

// --- Paper that stands up -------------------------------------------------------------------

// The angles of a figure from lying to standing. It starts softly, swings a little too far and
// comes to rest. The eye is this many heights away from it.
const angles = Array.from({length:19},(_,i) => { const u = (i/18)**1.300-1; return -90*(2.100*u*u*u+1.100*u*u) }), distance = 4.500
// How high it looks on the way, as a part of its height. The reel rides on top of it.
const grown = angle => { const a = angle*Math.PI/180; return Math.cos(a)*distance/(distance+Math.sin(a)) }
// What stands on another figure waits so long.
const patience = 240
// When a movement with this easing has come so far. Both are parts between 0 and 1.
const moment = ([x1,y1,x2,y2], part) => {
  const curve = (a, b, u) => 3*a*u*(1-u)**2+3*b*u*u*(1-u)+u**3
  let low = 0, high = 1
  for (let i=0; i<20; i++) { const u = (low+high)/2; curve(y1,y2,u)<part ? low = u : high = u }
  return curve(x1,x2,low)
}
const roll = [.45,.05,.3,1], ride = [.42,.06,.42,1], bezier = curve => `cubic-bezier(${curve})`

// --- The view -----------------------------------------------------------------------------

// Loads what a map needs, before somebody unfolds it.
export const fetchMap = show => Promise.all([prepare(show),styled ??= style().catch(error => { styled = null; throw error })])

// "from" is the folded map on the page, "visit" opens an episode, "rate" the dialog for an arc.
export async function openMap(show, outside, {from, visit, rate}) {
  const name = t(...outside.name), [ready] = await fetchMap(show)
  const {sheet, arcs, story, way, colors, look} = ready, [w,h] = sheet.size
  let now = survey(show)
  const before = remembered()[show.id], fresh = before && (before.here!==now.here || Object.keys(now.tones).some(id => now.tones[id]!==(before.tones[id] ?? 0)))

  const view = document.createElement('dialog')
  view.className = 'map-view'
  view.setAttribute('aria-label',`${name} · ${show.name}`)
  // The names of white places and of your place are as easy to read as everything on the page.
  const tints = {ink:'#1a1216',paper:'#f8edd4',pale:'#7b705f',accent:'#d8412c',desk:'#17120f',...look.names}
  tints.pale = readable(tints.pale,[tints.paper])
  tints.here = readable(tints.accent,[tints.dark ?? tints.paper])
  for (const [part,color] of Object.entries(tints)) view.style.setProperty('--map-'+part,color)
  view.style.setProperty('--map-face',look.face)
  view.style.setProperty('--map-style',look.style || 'normal')
  view.style.setProperty('--map-cover',outside.fill)
  view.innerHTML = `<div class="map-desk" tabindex="-1" autofocus></div>
    <div class="map-scroll" tabindex="-1"><div class="map-room"><div class="map-sheet"><div class="map-figures" aria-hidden="true"></div><div class="map-names"></div><div class="map-reel" aria-hidden="true">${reel}</div></div></div></div>
    <div class="map-table" aria-hidden="true"><div class="map-carrier"><div class="map-fold"></div></div></div>
    <button class="map-close glass" aria-label="${t('Karte zusammenfalten','Fold up the map')}" title="${t('Zusammenfalten','Fold up')}">${icon('x')}</button>
    <div class="map-tools">
      <button class="glass map-home" aria-label="${t('Zu deinem Ort','To your place')}" title="${t('Zu deinem Ort','To your place')}">${icon('locate')}</button>
      <button class="glass map-in" aria-label="${t('Näher','Zoom in')}" title="${t('Näher','Zoom in')}">${icon('plus')}</button>
      <button class="glass map-out" aria-label="${t('Weiter weg','Zoom out')}" title="${t('Weiter weg','Zoom out')}">${icon('minus')}</button>
    </div>
    <section class="map-card" hidden></section>`
  document.body.append(view)
  view.showModal()
  const exit = enterRoom(e => leave(null,e.hasUAVisualTransition))
  const [desk,scroll,room,paper,stage,names,marker,carrier,fold,card] = ['desk','scroll','room','sheet','figures','names','reel','carrier','fold','card'].map(part => $('.map-'+part,view))
  let air
  const quick = still()
  view.classList.add('map-opening')

  // Every movement can be finished by a tap. During the opening one tap finishes them all.
  let running = [], hurry = false
  const move = (el, frames, options) => {
    const animation = el.animate(frames,{fill:'both',...options})
    running.push(animation)
    if (hurry) animation.finish()
    return animation
  }
  const finish = () => { for (const animation of running) try { animation.finish() } catch {} }
  // Waits for everything that moves. The answer lets go of it.
  const settle = async () => {
    const list = [...running]
    await Promise.allSettled(list.map(({finished}) => finished))
    running = running.filter(animation => !list.includes(animation))
    return () => { for (const animation of list) animation.cancel() }
  }
  let open = true

  // --- The picture ---

  // The page breathes between two islands.
  function breaks() {
    let began = performance.now()
    return async () => {
      if (quick || performance.now()-began<20) return
      await breath()
      began = performance.now()
    }
  }
  const print = (state, wanted) => press(ready,state,wanted,breaks())
  // Prints the figures of a sheet. "which" chooses some of them.
  async function mould({figures, cut}, sharp, which = () => true) {
    const pause = breaks(), list = []
    for (const figure of figures) {
      if (!which(figure)) continue
      list.push(cut(figure,sharp))
      await pause()
    }
    return list
  }

  // --- The camera ---

  const dense = Math.min(devicePixelRatio,3), wide = () => scroll.clientWidth || innerWidth, high = () => scroll.clientHeight || innerHeight
  const whole = () => Math.min((wide()-(wide()>900 ? 90 : 20))/w,(high()-(wide()>900 ? 70 : 90))/h)
  const nearest = 1.900
  const least = () => Math.min(whole(),1)
  // A picture scroll is as high as the screen allows.
  const usual = () => sheet.scroll ? clamp(high()*.8/h,.5,1) : clamp(sheet.zoom ?? .62,whole(),nearest)
  let zoom = usual(), pad = [0,0]
  // Puts one point of the map at one point of the screen. "snug" keeps the bare table out of the
  // picture as far as the sheet reaches, and a sheet that fits lies in the middle.
  function aim(next, [mx,my], [sx,sy] = [wide()/2,high()*.47], snug = false) {
    air?.pause(560)
    zoom = next
    const edge = [Math.min(wide()*.3,140),Math.min(high()*.3,190)]
    pad = [Math.max(edge[0],(wide()-w*zoom)/2),Math.max(edge[1],(high()-h*zoom)/2)]
    paper.style.width = w*zoom+'px'
    paper.style.height = h*zoom+'px'
    room.style.padding = `${pad[1]}px ${pad[0]}px`
    ;[scroll.scrollLeft,scroll.scrollTop] = goal_for([mx,my],[sx,sy],snug)
  }
  function goal_for([mx,my], [sx,sy], snug) {
    const within = (goal, pad, size, room) => !snug ? goal : size>room ? clamp(goal,pad-14,pad+size-room+14) : pad+(size-room)/2
    return [within(pad[0]+mx*zoom-sx,pad[0],w*zoom,wide()),within(pad[1]+my*zoom-sy,pad[1],h*zoom,high())]
  }
  const at = (sx, sy) => [(scroll.scrollLeft+sx-pad[0])/zoom,(scroll.scrollTop+sy-pad[1])/zoom]
  // Your place, and where on the screen it shall be. A picture scroll always lies in the middle.
  const home = () => { const {x,y} = sheet.places.find(({id}) => id===now.here); return [[x,sheet.scroll ? h/2 : y],[wide()/2,high()*(sheet.scroll ? .5 : .47)]] }
  // Where the sheet lies on the screen
  const corner = () => [pad[0]-scroll.scrollLeft,pad[1]-scroll.scrollTop,zoom]
  const seat = ([x,y,z]) => { const [ox,oy,oz] = corner(); return `translate(${x-ox}px,${y-oy}px) scale(${z/oz})` }

  function zoomTo(next, focus = [wide()/2,high()/2], time = 320) {
    next = clamp(next,least(),nearest)
    if (Math.abs(next-zoom)<.001) return
    const from = corner(), point = at(...focus)
    aim(next,point,focus)
    label()
    if (!quick && time) paper.animate([{transform:seat(from)},{transform:'none'}],{duration:time,easing:glide})
  }

  // --- Names ---

  const places = new Map(), titles = show.arcs.map(titleOf)
  function nameThem(boxes) {
    names.innerHTML = sheet.places.map(({id}) => {
      const name = brief(titleOf(arcs.get(id)),titles)
      return `<button class="map-place${name.length>40 ? ' long' : ''}" data-place="${id}"><span>${escape(name)}</span></button>`
    }).join('')
    for (const button of names.children) {
      const id = Number(button.dataset.place), spot = sheet.places.find(place => place.id===id), box = boxes.get(id) ?? [spot.x-40,spot.y-40,spot.x+40,spot.y+40]
      places.set(id,{...spot,box,button,arc:arcs.get(id)})
      const [left,top,right,bottom] = box
      Object.assign(button.style,{left:left/w*100+'%',top:top/h*100+'%',width:(right-left)/w*100+'%',height:(bottom-top)/h*100+'%'})
    }
    for (const place of places.values()) { const {offsetWidth,offsetHeight} = place.button.firstChild; place.size = [offsetWidth,offsetHeight] }
    colour()
  }
  function colour() {
    for (const {arc,button} of places.values()) {
      const tone = now.tones[arc.id]
      button.dataset.tone = tone===1 ? 'known' : tone ? 'begun' : 'blank'
      button.classList.toggle('here',arc.id===now.here)
      button.classList.toggle('extra',arc.extra)
      button.setAttribute('aria-label',`${titleOf(arc)} · ${words(show)[arc.members.length===1 ? 'one' : 'many']} ${arc.range} · ${progress(arc)}`)
    }
  }
  const progress = arc => {
    const count = arc.members.filter(n => show.seen[n]).length
    return skippedArc(show,arc) && !count ? t('Übersprungen','Skipped') : completed(show,arc) && count ? words(show).seen : t(`${count} von ${arc.members.length}`,`${count} of ${arc.members.length}`)
  }
  // Names never lie on top of each other. The place where you are comes first, then the story
  // around it, then the small islands. A name stands below its place, or above it where it
  // would hide too much of a neighbour.
  function label() {
    const taken = [], here = places.get(now.here), order = [...places.values()], middle = here.arc.id
    const weight = ({arc}) => arc.id===now.here ? 1/0 : (arc.extra ? 0 : 1e5)+(now.tones[arc.id] ? 5e4 : 0)-Math.abs(arc.id-middle)
    const pin = [here.x*zoom-20,(here.box[1])*zoom-54,here.x*zoom+20,here.box[1]*zoom]
    taken.push(pin)
    for (const place of order.sort((a,b) => weight(b)-weight(a))) {
      const [left,top,right,bottom] = place.box.map(n => n*zoom), [width,height] = place.size, x = (left+right)/2
      const free = ([a,b,c,d]) => taken.every(([e,f,g,i]) => a>=g+3 || c<=e-3 || b>=i+1 || d<=f-1) && a>4 && c<w*zoom-4
      const hidden = ([a,b,c,d]) => order.reduce((sum,{box:[e,f,g,i]}) => sum+Math.max(0,Math.min(c,g*zoom)-Math.max(a,e*zoom))*Math.max(0,Math.min(d,i*zoom)-Math.max(b,f*zoom)),0)/(width*height)
      const spots = [[x-width/2,bottom+2,x+width/2,bottom+2+height],[x-width/2,top-height-1,x+width/2,top-1]], cost = spots.map((spot,i) => free(spot) ? hidden(spot)+i*.3 : 1/0), best = Math.min(...cost), fits = best<1/0 ? cost.indexOf(best) : -1
      place.button.classList.toggle('mute',fits<0)
      place.button.classList.toggle('above',fits===1)
      if (fits>=0) taken.push(spots[fits])
    }
  }

  // --- The figures of paper ---

  // They lie between the print and the names, the front ones on top. A place can have several.
  let cast = []
  function lay(el, {left, top, width, height, hinge:[x,y], order}) {
    el.className = 'map-figure'
    Object.assign(el.style,{left:left/w*100+'%',top:top/h*100+'%',width:width/w*100+'%',height:height/h*100+'%',transformOrigin:`${(x-left)/width*100}% ${(y-top)/height*100}%`,zIndex:order})
    return el
  }
  function enter(figure) {
    stage.append(lay(figure.canvas,figure))
    cast.push(figure)
  }
  function leaveStage(figure) {
    figure.canvas.remove()
    figure.canvas.width = 0
    cast = cast.filter(other => other!==figure)
  }
  const visible = ({left, top, width, height}) => { const [a,b] = at(0,0), [c,d] = at(wide(),high()); return left<c && left+width>a && top<d && top+height>b }
  const pose = ({tall}, angle) => ({transform:`perspective(${Math.max(320,tall*zoom*distance)}px) rotateX(${angle}deg)`})
  const rise = (figure, delay = 0, duration = 640, el = figure.canvas) => move(el,angles.map(angle => pose(figure,angle)),{delay:delay+(figure.late ? patience : 0),duration})
  // One place after the other in the order of the story. What you cannot see just stands there.
  // The answer is the time when the next one can begin.
  function wave(list, limit, most = 150) {
    const seen = list.filter(visible), turns = story.map(({id}) => id).filter(id => seen.some(figure => figure.id===id)), step = Math.min(most,limit/Math.max(1,turns.length-1))
    for (const figure of seen) rise(figure,turns.indexOf(figure.id)*step)
    if (turns.length) play('raise',turns.map((_,i) => i*step/1000))
    return turns.length*step
  }
  // On a tall sheet the eye begins where the story begins. It goes along while one place after the
  // other stands up, and comes to rest at yours. There is no answer if the way is too short.
  function trip(list, end, most) {
    const known = story.filter(({id}) => id!==end && list.some(figure => figure.id===id)), room = [scroll.scrollWidth-wide(),scroll.scrollHeight-high()]
    if (!sheet.tall || !known.length) return
    const gaze = ({x,y}) => goal_for([x,y],[wide()/2,high()*.47],true).map((n,i) => clamp(n,0,room[i])), start = gaze(known[0]), goal = [scroll.scrollLeft,scroll.scrollTop], far = goal[1]-start[1]
    if (Math.abs(far)<90) return
    const duration = clamp(900+known.length*330,1600,most), cues = new Map(), [top,bottom] = [Math.min(start[1],goal[1])-pad[1],Math.max(start[1],goal[1])-pad[1]+high()]
    let cue = -140
    for (const place of known) cues.set(place.id,cue = Math.max(cue+140,duration*moment(ride,clamp((gaze(place)[1]-start[1])/far,0,1))-280))
    return {from:[pad[0]-start[0],pad[1]-start[1],zoom],play() {
      move(paper,[{transform:seat(this.from)},{transform:'none'}],{duration,easing:bezier(ride)})
      const seen = list.filter(figure => cues.has(figure.id) && figure.top*zoom<bottom && (figure.top+figure.height)*zoom>top)
      for (const figure of seen) rise(figure,cues.get(figure.id))
      play('raise',[...cues.values()].map(n => n/1000))
      return Math.max(cue+200,duration*.8)
    }}
  }

  // --- The reel stands above your place ---

  const tip = id => { const place = places.get(id) ?? places.get(now.here); return [place.x,place.box[1]-2] }
  function stand(id = now.here) {
    const [x,y] = tip(id)
    marker.style.left = x/w*100+'%'
    marker.style.top = y/h*100+'%'
  }
  // The figures of your place lift the reel.
  const mine = id => cast.filter(figure => figure.id===id)
  const foot = id => { const i = story.findIndex(place => place.id===id), end = way[i]?.at(-1); return end && mine(id).length ? end : tip(id) }
  function lift(id, delay, duration = 760, appear) {
    const [x,y] = tip(id), [fx,fy] = foot(id), list = mine(id)
    if (!list.length) return move(marker,[{opacity:0,transform:'translateY(-46px)'},{opacity:1,offset:.4},{opacity:1,transform:'none'}],{delay,duration:760,easing:'cubic-bezier(.3,1.500,.5,1)'})
    for (const figure of list) rise(figure,delay,duration)
    play('raise',[delay/1000])
    return move(marker,angles.map((angle,i) => { const up = grown(angle); return {opacity:appear ? Math.min(1,i/5) : 1,transform:`translate(${(fx-x)*zoom*(1-Math.min(1,up))}px,${(fy-y)*zoom*(1-up)}px)`} }),{delay:delay+(list.some(({late}) => late) ? patience : 0),duration})
  }
  // The reel runs along the way to your place. It waits at the foot of figures that have yet to
  // stand up. If it comes from far away it only takes the last two parts of the way.
  function travel(old, wait) {
    const goal = tip(now.here), from = story.findIndex(({id}) => id===old), to = story.findIndex(({id}) => id===now.here)
    const steps = from>=0 && to>from ? way.slice(Math.max(from,to-2)+1,to+1).flat() : [], jump = !steps.length || from<to-2
    const path = [tip(old),...steps,...wait && steps.length ? [] : [wait ? foot(now.here) : goal]], far = path.map(([x,y],i) => i ? Math.hypot(x-path[i-1][0],y-path[i-1][1]) : 0)
    // Where the way goes on behind something, the reel vanishes and comes out on the other side.
    const leaps = far.map((n,i) => i===1 ? jump : i>1 && i<path.length-1 && n>gap), marks = [0], frames = []
    far.forEach((n,i) => { if (i) marks.push(marks[i-1]+(leaps[i] ? 110 : n)) })
    const total = marks.at(-1), put = ([x,y], mark, opacity = 1) => frames.push({transform:`translate(${(x-goal[0])*zoom}px,${(y-goal[1])*zoom}px)`,opacity,offset:mark/total})
    path.forEach((point,i) => {
      if (leaps[i]) { put(path[i-1],marks[i-1]); for (const end of [path[i-1],point]) put(end,(marks[i-1]+marks[i])/2,0) }
      if (!i || i===path.length-1 || leaps[i] || marks[i]-frames.at(-1).offset*total>total/90) put(point,marks[i])
    })
    const duration = clamp(700+total*3.200,steps.length ? 1300 : 900,3600)
    move(marker,frames,{duration,easing:'cubic-bezier(.45,.05,.3,1)'})
    if (steps.length) move($('.disc',marker),[{rotate:'0deg'},{rotate:total/26*57+'deg'}],{duration,easing:'cubic-bezier(.45,.05,.3,1)'})
  }

  // --- The folds ---

  // The sheet is cut into the parts between its folds. The columns hang on each other like the
  // leaves of a real map, and the lower half hangs on the upper one.
  const upright = innerWidth<innerHeight
  function pack([x,y,z]) {
    const [across,down] = sheet.folds, pw = w*z/across, ph = h*z/down, density = Math.min(dense,2), leaves = [], columns = []
    const strip = cover(w*z,ph,across,density,{name,title:show.name,colors,look,outside})
    const picture = () => Object.assign(document.createElement('canvas'),{width:Math.ceil(pw*density),height:Math.ceil(ph*density)})
    const cut = (from, i, j, rows, to) => { const pen = to.getContext('2d'), sx = from.width/across, sy = from.height/rows; pen.imageSmoothingQuality = 'high'; pen.drawImage(from,sx*i,sy*j,sx,sy,0,0,to.width,to.height) }
    fold.style.cssText = `left:${x}px;top:${y}px;width:${w*z}px;height:${h*z}px;--pw:${pw}px;--ph:${ph}px`
    fold.replaceChildren()
    let holder = fold
    for (let i=0; i<across; i++) {
      const column = document.createElement('div')
      column.className = 'map-column'
      for (let j=0; j<down; j++) {
        const leaf = document.createElement('div'), [front,back] = ['front','back'].map(side => { const el = document.createElement('div'); el.className = 'map-'+side; return el }), inside = picture()
        leaf.className = j ? 'map-leaf map-flap' : 'map-leaf'
        front.append(inside)
        if (j) { const print = picture(); cut(strip,i,0,1,print); back.append(print) }
        for (const side of [front,back]) side.append(document.createElement('i'))
        leaf.append(front,back)
        leaves.push({leaf,i,j,inside,shades:$$('i',leaf)})
        column.append(leaf)
      }
      holder.append(column)
      columns.push(holder = column)
    }
    strip.width = 0
    return {size:[pw,ph],fill(from) { for (const {i,j,inside} of leaves) cut(from,i,j,down,inside) },play:opening => flex({columns,leaves,pw,ph,x,y},opening)}
  }
  const swing = (degrees, axis) => `rotate${axis}(${degrees}deg)`
  // Plays the folds from closed to open. Backwards it folds the map up again.
  function flex({columns, leaves, pw, ph, x, y}, opening) {
    const across = columns.length, flaps = sheet.folds[1]>1, speed = opening ? 1 : .64, turn = 680*speed, step = (across>4 ? 200 : 260)*speed, flip = 660*speed
    const pairs = Math.ceil((across-1)/2), spread = turn+step*(pairs-1), flat = spread-(opening ? 60 : -40), total = flaps ? flat+flip : spread
    const direction = opening ? 'normal' : 'reverse', easing = 'cubic-bezier(.45,.05,.3,1)', own = i => (Math.ceil(i/2)-1)*step
    const piece = (el, frames, begin, duration) => move(el,frames,{duration,delay:opening ? begin : total-begin-duration,easing,direction})
    columns.forEach((column,i) => { if (i) piece(column,[{transform:swing(i%2 ? 178 : -178,'Y')},{transform:'none'}],own(i),turn) })
    for (const {leaf,i,j,shades} of leaves) {
      if (j) piece(leaf,[{transform:swing(178,'X')},{transform:'none'}],flat,flip)
      // Paper that turns away from the light gets darker for a moment.
      const dark = [[0,0],...(i%2 ? [[own(i),.1],[own(i)+turn*.45,.5],[Math.min(own(i)+turn,j ? flat : total),0]] : []),...(j ? [[flat,0],[flat+flip*.45,.42]] : []),[total,0]]
      if (i%2 || j) for (const shade of shades) move(shade,dark.map(([time,opacity]) => ({opacity,offset:Math.min(1,time/total)})),{duration:total,direction})
    }
    // Folded up it lies in the middle of the screen, and every fold pushes it to its place.
    const middle = [innerWidth/2-pw/2-x,innerHeight/2-ph/2-y], place = (mx, my, offset) => ({transform:`translate(${mx}px,${my}px)`,offset,easing:'cubic-bezier(.45,.05,.4,1)'})
    move(fold,flaps ? [place(...middle,0),place(0,middle[1],Math.min(.95,flat/total)),place(0,0,1)] : [place(...middle,0),place(0,0,1)],{duration:total,direction})
  }

  // --- The rollers ---

  // A picture scroll is not folded. Two rollers part in the middle and set the picture free.
  // A window moves with each roller, and the picture in it moves the other way: so it stands still.
  function wind([x,y,z]) {
    const left = Math.max(0,x), right = Math.min(innerWidth,x+w*z), middle = clamp(innerWidth/2,left+1,right-1), tall = h*z, wide = clamp(tall*.115,42,80), end = wide*.46, density = Math.min(dense,2)
    const make = (name, holder, css) => { const el = document.createElement('div'); el.className = name; el.style.cssText = css; holder.append(el); return el }
    fold.style.cssText = `left:${middle-wide}px;top:${y-end}px;width:${wide*2}px;height:${tall+end*2}px`
    fold.replaceChildren()
    const {silk,light} = roller(wide/z,h,end/z,z*density,{colors,look,outside}), pattern = `url(${silk.toDataURL()}) 0 0/${36*z}px ${18*z}px`
    const duration = clamp(820+Math.max(middle-left,right-middle)*1.150,1050,1750)
    const sides = [[left,middle-left,-1],[middle,right-middle,1]].map(([from,way,sign]) => {
      const window = make('map-window',fold,`left:${from-middle+wide}px;top:${end}px;width:${way}px;height:${tall}px`), slide = make('',window,''), still = make('',slide,''), inside = document.createElement('canvas')
      inside.width = Math.ceil(way*density)
      inside.height = Math.ceil(tall*density)
      still.append(inside)
      return {from,way,sign,slide,still,inside}
    })
    for (const side of sides) {
      const {way,sign} = side, print = sign>0 ? document.createElement('canvas') : light
      if (sign>0) { print.width = light.width; print.height = light.height; print.getContext('2d').drawImage(light,0,0) }
      side.roller = make('map-roller',fold,`left:${sign<0 ? 0 : wide}px;width:${wide}px`)
      side.silk = make('',make('map-silk',side.roller,`top:${end}px;height:${tall}px`),`left:${sign<0 ? -way : 0}px;width:${wide+way}px;background:${pattern}`)
      side.roller.append(print)
    }
    return {
      size:[wide*2,tall+end*2],
      fill(picture) {
        const fine = picture.width/w
        for (const {from,way,inside} of sides) { const pen = inside.getContext('2d'); pen.imageSmoothingQuality = 'high'; pen.drawImage(picture,(from-x)/z*fine,0,way/z*fine,picture.height,0,0,inside.width,inside.height) }
      },
      // The figures stand up behind the rollers, as soon as their part of the picture lies free.
      raise(list) {
        const cues = new Map()
        for (const {from,way,still} of sides) {
          const room = make('map-figures',still,`left:${x-from}px;top:0;width:${w*z}px;height:${tall}px`)
          for (const figure of list) {
            const a = x+figure.left*z, b = a+figure.width*z
            if (b<from || a>from+way) continue
            const {width,height} = figure.canvas, copy = Object.assign(document.createElement('canvas'),{width,height}), free = Math.max(...sides.map(({way,sign}) => clamp((sign<0 ? middle-a : b-middle)/way,0,1)))
            copy.getContext('2d').drawImage(figure.canvas,0,0)
            room.append(lay(copy,figure))
            cues.set(figure.id,duration*moment(roll,free)+40)
            rise(figure,cues.get(figure.id),640,copy)
          }
        }
        if (cues.size) play('raise',[...cues.values()].map(n => n/1000))
      },
      play(opening) {
        const options = {duration:duration*(opening ? 1 : .72),easing:bezier(roll),direction:opening ? 'normal' : 'reverse'}
        const shift = n => ({transform:`translateX(${n}px)`})
        for (const {way,sign,slide,still,roller,silk} of sides) {
          const far = way*sign
          move(slide,[shift(-far),shift(0)],options)
          move(still,[shift(far),shift(0)],options)
          move(silk,[shift(-far),shift(0)],options)
          move(roller,[shift(0),shift(far)],options)
          // On a very wide screen the rollers stop beside the sheet.
          if (left>0 || right<innerWidth) move(roller,[{opacity:1},{opacity:1,offset:.86},{opacity:0}],options)
        }
      }
    }
  }
  const bundle = place => sheet.scroll ? wind(place) : pack(place)

  // The folded map comes from its place on the page and goes back there.
  function fly([pw,ph], away) {
    const seat = from?.isConnected && from.getBoundingClientRect()
    const here = seat && seat.bottom>0 && seat.top<innerHeight ? seat : {left:innerWidth/2-30,top:innerHeight+60,width:60,height:80}
    const small = Math.min(here.width/pw,here.height/ph), frames = [{transform:`translate(${here.left+here.width/2-innerWidth/2}px,${here.top+here.height/2-innerHeight/2}px) scale(${sheet.scroll ? `${here.width*.56/pw},${here.height/ph}` : small})`},{transform:'none'}]
    return [frames,{duration:away ? 420 : 560,easing:away ? 'cubic-bezier(.5,0,.6,1)' : glide,direction:away ? 'reverse' : 'normal'}]
  }

  // The size for the folds: on a wide screen the whole map, on a phone the part around you
  function table(point) {
    const z = sheet.scroll ? usual() : upright ? clamp(high()*.6/h,whole(),usual()) : whole(), left = w*z<=innerWidth ? (innerWidth-w*z)/2 : clamp(innerWidth/2-point[0]*z,innerWidth-w*z,0)
    return [left,(innerHeight-h*z)/2,z]
  }

  // --- Opening and closing ---

  // "away": some browsers have already moved the whole page aside when you swipe back.
  let picture
  async function leave(after, away) {
    if (!open) return
    air?.stop()
    open = false
    hurry = false
    finish()
    card.hidden = true
    view.classList.add('map-leaving')
    if (!picture || still() || away) return gone(after)
    const place = table(at(wide()/2,high()/2)), parts = bundle(place)
    parts.fill(picture.canvas)
    // First the figures lie down.
    const down = cast.filter(visible)
    for (const figure of cast) down.includes(figure) ? move(figure.canvas,[pose(figure,0),pose(figure,90)],{duration:420,easing:'cubic-bezier(.45,0,.75,.55)'}) : figure.canvas.style.visibility = 'hidden'
    if (down.length) play('raise',[0])
    await settle()
    move(paper,[{transform:'none'},{transform:seat(place)}],{duration:400,easing:'cubic-bezier(.4,0,.2,1)'})
    await settle()
    play(sheet.scroll ? 'swing' : 'flip',[.02])
    parts.play(false)
    fold.classList.add('ready')
    view.classList.remove('map-laid')
    await settle()
    move(carrier,...fly(parts.size,true))
    move(fold,[{opacity:1},{opacity:1,offset:.7},{opacity:0}],{duration:420})
    move(desk,[{opacity:1},{opacity:0}],{duration:420})
    await settle()
    gone(after)
  }
  function gone(after) {
    view.close()
    view.remove()
    // Phones only have a little room for pictures.
    for (const figure of cast) leaveStage(figure)
    if (picture) picture.canvas.width = 0
    picture = null
    from?.focus?.({preventScroll:true})
    exit().then(() => after?.())
  }

  // --- The card of a place ---

  let chosen
  function choose(id, bring = true) {
    const place = places.get(id)
    if (!place) return
    chosen = id
    for (const {button} of places.values()) button.setAttribute('aria-pressed',button===place.button)
    const {arc} = place, count = arc.members.filter(n => show.seen[n]).length, done = completed(show,arc) && count>0, score = done && !arc.extra && show.ratings.arcs[arc.id]
    const {one,many} = words(show), omit = skippedArc(show,arc) && !count, main = storyArcs(show), number = main.indexOf(arc)+1
    card.innerHTML = `<button class="map-card-close" aria-label="${t('Schließen','Close')}">${icon('x')}</button>
      ${done ? sticker(show,arc,titleOf(arc)) : ''}
      <small>${arc.extra ? t('Extra (Filler-Arc)','Extra (filler arc)') : t(`Station ${number} von ${main.length}`,`Stop ${number} of ${main.length}`)}</small>
      <h2>${escape(titleOf(arc))}</h2>
      <p>${arc.members.length===1 ? one : many} ${arc.range} · ${omit ? t('Übersprungen','Skipped') : done ? words(show).seen : t(`${count} von ${arc.members.length}`,`${count} of ${arc.members.length}`)}</p>
      <span class="map-meter"><i style="width:${100*count/arc.members.length}%"></i></span>
      <div class="map-card-actions"><button class="btn primary map-go">${icon('list-video')}${isManga(show) ? t('Zu den Kapiteln','To the chapters') : t('Zu den Folgen','To the episodes')}</button>
        ${done && !arc.extra ? `<button class="btn map-rate${score ? ' rated' : ''}" ${score ? `style="--score:${scoreColor(score)}"` : ''}>${icon('star')}${score ? scoreText(score) : t('Bewerten','Rate')}</button>` : ''}</div>`
    const closed = card.hidden
    card.hidden = false
    if (closed && !quick) card.animate([{opacity:0,transform:'translateY(18px)'},{opacity:1,transform:'none'}],{duration:260,easing:glide})
    $('.map-card-close',card).onclick = () => put()
    $('.map-go',card).onclick = () => leave(() => visit(arc.members.find(n => !show.seen[n]) ?? arc.members[0]))
    const button = $('.map-rate',card)
    if (button) button.onclick = () => rate(arc,() => choose(id,false))
    if (bring) {
      const [left,top,right,bottom] = place.box, room = high()-card.offsetHeight
      scroll.scrollTo({left:goal_for([(left+right)/2,0],[wide()/2,0],true)[0],top:pad[1]+(top+bottom)/2*zoom-room*.5,behavior:quick ? 'auto' : 'smooth'})
    }
  }
  function put() {
    if (card.hidden) return
    const back = places.get(chosen)?.button
    card.hidden = true
    chosen = null
    back?.setAttribute('aria-pressed',false)
    back?.focus({preventScroll:true})
  }

  // --- Fingers, mouse and keys ---

  view.addEventListener('cancel',e => { e.preventDefault(); card.hidden ? leave() : put() })
  $('.map-close',view).onclick = () => leave()
  $('.map-in',view).onclick = () => zoomTo(zoom*1.450)
  $('.map-out',view).onclick = () => zoomTo(zoom/1.450)
  $('.map-home',view).onclick = () => {
    const [point,focus] = home(), z = Math.max(zoom,usual())
    if (z!==zoom) { const from = corner(); aim(z,point,focus,true); label(); if (!quick) paper.animate([{transform:seat(from)},{transform:'none'}],{duration:520,easing:glide}) }
    else { const [left,top] = goal_for(point,focus,true); scroll.scrollTo({left,top,behavior:quick ? 'auto' : 'smooth'}) }
  }
  view.addEventListener('keydown',e => {
    if (e.target.closest('.map-card')) return
    if (e.key==='+' || e.key==='=') zoomTo(zoom*1.450)
    if (e.key==='-') zoomTo(zoom/1.450)
    if (e.key==='0' || e.key==='Home') $('.map-home',view).click()
  })
  // A tap during a movement finishes it and does nothing else.
  let tapped = false, dragged = false
  view.addEventListener('pointerdown',() => { tapped = view.matches('.map-opening,.map-rising'); if (tapped) { hurry = true; finish() } },true)
  scroll.addEventListener('pointerdown',e => {
    dragged = false
    if (e.pointerType!=='mouse' || e.button) return
    const start = [e.clientX,e.clientY,scroll.scrollLeft,scroll.scrollTop]
    const pull = e => {
      const dx = e.clientX-start[0], dy = e.clientY-start[1]
      if (!dragged && Math.hypot(dx,dy)<5) return
      dragged = true
      scroll.classList.add('held')
      scroll.scrollLeft = start[2]-dx
      scroll.scrollTop = start[3]-dy
    }
    const drop = () => { removeEventListener('pointermove',pull); scroll.classList.remove('held') }
    addEventListener('pointermove',pull)
    addEventListener('pointerup',drop,{once:true})
  })
  scroll.addEventListener('dragstart',e => e.preventDefault())
  scroll.onclick = e => {
    if (dragged || tapped && e.detail || view.classList.contains('map-opening')) return
    const place = e.target.closest('.map-place')
    if (place) { play('toggle'); choose(Number(place.dataset.place)) }
    else put()
  }
  // Two fingers, or the wheel together with the control key
  let pinch
  const spread = ([a,b]) => [Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),[(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2]]
  const squeeze = (scale, focus) => {
    air?.pause()
    pinch.scale = clamp(pinch.zoom*scale,least()*.9,nearest*1.080)/pinch.zoom
    const [x,y] = pinch.corner, [fx,fy] = pinch.focus
    paper.style.transform = `translate(${focus[0]-fx+(fx-x)*(1-pinch.scale)}px,${focus[1]-fy+(fy-y)*(1-pinch.scale)}px) scale(${pinch.scale})`
    pinch.now = focus
  }
  const grip = focus => { pinch = {zoom,focus,now:focus,scale:1,corner:corner(),point:at(...focus)}; scroll.style.overflow = 'hidden' }
  const release = () => {
    if (!pinch) return
    const {zoom:old,scale,point,now:focus} = pinch
    pinch = null
    paper.style.transform = scroll.style.overflow = ''
    aim(clamp(old*scale,least(),nearest),point,focus)
    label()
  }
  let started
  scroll.addEventListener('touchstart',e => { if (e.touches.length===2) { const [far,focus] = spread(e.touches); started = far; grip(focus) } },{passive:true})
  scroll.addEventListener('touchmove',e => {
    if (!pinch || e.touches.length!==2) return
    e.preventDefault()
    const [far,focus] = spread(e.touches)
    squeeze(far/started,focus)
  },{passive:false})
  for (const type of ['touchend','touchcancel']) scroll.addEventListener(type,release)
  // Safari zooms the whole page unless somebody stops it.
  for (const type of ['gesturestart','gesturechange']) view.addEventListener(type,e => e.preventDefault())
  scroll.addEventListener('wheel',e => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    zoomTo(zoom*Math.exp(-e.deltaY*.0085),[e.clientX,e.clientY],0)
  },{passive:false})
  const turned = () => { if (view.isConnected && open) { const middle = at(wide()/2,high()/2); aim(clamp(zoom,least(),nearest),middle,[wide()/2,high()/2]); label() } }
  addEventListener('resize',turned)
  view.addEventListener('close',() => removeEventListener('resize',turned),{once:true})

  // --- Curtain up ---

  const here = sheet.places.find(({id}) => id===now.here), unfolds = !quick, place = table([here.x,here.y]), sharp = fineness(clamp(usual()*dense,4/3,16/9),w*h)
  // The press only starts when the folded map is on its way. Until then it would hold it up.
  let start
  const flying = new Promise(done => { start = done })
  if (!unfolds) start()
  // The first look is as it was the last time. Then your progress is printed on it.
  const last = arcs.has(before?.here) ? before.here : now.here, tones = before?.tones ?? {}
  const old = fresh && !quick ? flying.then(() => print({tones,here:last},Math.max(.7,place[2]*Math.min(dense,2)))) : null, begin = old ? last : now.here
  const later = (old ?? flying).then(() => print(now,sharp))
  // The figures of the first look, and those that are new or look different now
  const team = (old ?? later).then(print => mould(print,sharp)), news = old ? later.then(print => mould(print,sharp,({id}) => now.tones[id]!==tones[id])) : null
  if (unfolds) {
    // The light goes out at once. Then the map is folded, which takes a moment.
    move(desk,[{opacity:0},{opacity:1}],{duration:460})
    const dusk = running
    running = []
    await frame()
    await breath()
    if (!open) return
    const parts = bundle(place)
    parts.play(true)
    const folds = running
    running = dusk
    for (const animation of folds) animation.pause()
    fold.classList.add('ready')
    play('swing',[.04])
    move(carrier,...fly(parts.size))
    frame().then(frame).then(start)
    const [first,figures] = await Promise.all([old ?? later,sheet.scroll && team,settle()])
    if (!open) return
    parts.fill(first.canvas)
    await frame()
    play(sheet.scroll ? 'swing' : 'flip',[.02,.4])
    running = folds
    for (const animation of folds) hurry ? animation.finish() : animation.play()
    if (figures) parts.raise(figures.filter(({id}) => id!==begin))
    await settle()
  }
  picture = await later
  const first = await team
  if (!open) return
  picture.canvas.className = 'map-print'
  paper.prepend(picture.canvas)
  nameThem(picture.boxes)
  aim(usual(),...home(),true)
  label()
  const worn = await old, [own,others] = [true,false].map(yours => first.filter(({id}) => yours===(id===begin)))
  if (worn) { worn.canvas.className = 'map-print map-old'; picture.canvas.after(worn.canvas) }
  const tour = unfolds && trip(others,begin,worn ? 2600 : 4200)
  if (unfolds) {
    // Behind the rollers they already stand.
    if (sheet.scroll) others.forEach(enter)
    const glideIn = move(paper,[{transform:seat(place)},{transform:tour ? seat(tour.from) : 'none'}],{duration:sheet.scroll ? 260 : 860,easing:'cubic-bezier(.45,.05,.2,1)'})
    glideIn.pause()
    view.classList.add('map-laid')
    await frame()
    await frame()
    if (!open) return
    fold.classList.remove('ready')
    for (const canvas of $$('canvas',fold)) canvas.width = 0
    fold.replaceChildren()
    hurry ? glideIn.finish() : glideIn.play()
    ;(await settle())()
    if (!open) return
  }
  view.classList.add('map-laid','map-named')
  view.classList.remove('map-opening')
  scroll.focus({preventScroll:true})
  remember(show.id,now)
  if (!unfolds || !sheet.scroll) others.forEach(enter)
  own.forEach(enter)
  stand(begin)
  const tell = () => document.dispatchEvent(new CustomEvent('kassetto:map',{detail:{show,view,scroll,paper,size:[w,h],boxes:[...places.values()].map(({box}) => box),at}}))
  // The sheet lies flat. Now everything you know stands up, and your place lifts the reel.
  if (!quick) {
    view.classList.add('map-rising')
    lift(begin,sheet.scroll ? 0 : tour ? tour.play() : wave(others,worn ? 1100 : 1900),760,true)
    ;(await settle())()
    if (worn && open) await renew(worn,await news)
    view.classList.remove('map-rising')
    hurry = false
  }
  // CSS follows the motion preference even if it changes while the sheet is open.
  if (open && ready.air) {
    const layer = document.createElement('div')
    layer.className = 'map-air'
    layer.setAttribute('aria-hidden','true')
    names.before(layer)
    air = breeze(ready,now,layer,scroll)
  }
  if (open) tell()

  // What is new since the last time gets its colour. The reel runs to your place, and the new
  // figures stand up.
  async function renew(worn, news) {
    if (!open) return
    const drop = (figure, options) => move(figure.canvas,[pose(figure,0),pose(figure,90)],{duration:320,easing:'cubic-bezier(.5,0,.8,.5)',...options}).finished.then(() => leaveStage(figure),() => {})
    const fade = {duration:1500,delay:200,easing:'ease-in-out'}, had = new Set(cast.map(({id}) => id)), olds = cast.filter(({id}) => news.some(figure => figure.id===id)), added = news.filter(({id}) => !had.has(id))
    move(worn.canvas,[{opacity:1},{opacity:0}],fade).finished.then(() => { worn.canvas.remove(); worn.canvas.width = 0 },() => {})
    // Ticks can be taken back, too.
    for (const figure of cast) if (!now.tones[figure.id]) drop(figure)
    news.forEach(enter)
    for (const figure of news) if (had.has(figure.id)) move(figure.canvas,[{opacity:0},{opacity:1}],fade)
    const moved = begin!==now.here, waiting = moved ? added.filter(({id}) => id===now.here) : []
    for (const {canvas} of waiting) canvas.style.visibility = 'hidden'
    stand()
    if (moved) travel(begin,waiting.length>0)
    wave(added.filter(figure => !waiting.includes(figure)),900)
    ;(await settle())()
    olds.forEach(leaveStage)
    if (!open || !waiting.length) return
    for (const {canvas} of waiting) canvas.style.visibility = ''
    lift(now.here,0,1000)
    ;(await settle())()
  }
}
