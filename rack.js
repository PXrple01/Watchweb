// Both shelves stand back to back, like a rack in a shop. When you change to the other one, every
// place turns around slowly: behind the tape is a book, and behind the book is a tape. A tape that
// has no book behind it turns away and is gone.
import { move, sampled, settled, soft, stage, still } from './motion.js'

// One place needs so long. The others follow a little later, in the direction of the tab.
const whole = 1150, wave = 190
const mix = (from, to, part) => from+(to-from)*part

// Where something stands, how it is turned and how thick it is. The thickness is a part of its
// width, in percent like in the style sheet.
function place(item) {
  const tape = item.querySelector('.kt-tape'), body = tape.querySelector('.kt-case'), actions = item.querySelector('.tape-actions')
  const {left,top,width,height} = tape.getBoundingClientRect(), style = getComputedStyle(body)
  const [rot,tilt,bank,turn,depth] = ['rot','tilt','bank','turn','depth'].map(name => parseFloat(style.getPropertyValue('--kt-'+name)))
  return {item,tape,body,actions,left,top:top+scrollY,width,height,rot,tilt,bank,turn,depth,
    tall:body.offsetHeight/body.offsetWidth,gap:getComputedStyle(actions).marginTop}
}
// Call it before the page changes. Whatever still moves is over then.
export function remember() {
  settled()
  return still() ? [] : [...document.querySelectorAll('.shelf-item')].map(place)
}

// What leaves is not part of the shelf any more. "origin" is the corner of its new parent.
function outgoing({tape,actions,left,top,width,height,gap}, even, origin) {
  const el = document.createElement('div')
  el.className = 'outgoing'+(even ? ' even' : '')
  el.inert = true
  Object.assign(el.style,{left:left-origin.left+'px',top:top-origin.top+'px',width:width+'px'})
  tape.style.height = height+'px'
  // Its shadow is the one of its successor, also if you had turned the tape.
  tape.dataset.flipped = 'false'
  actions.style.marginTop = gap
  el.append(tape,actions)
  return el
}

// "old" comes from remember(). "direction" is 1 if the other shelf is to the right, otherwise -1.
export function turnAround(old, direction) {
  if (still()) return
  const library = document.querySelector('#library'), now = [...document.querySelectorAll('.shelf-item')].map(place)
  const {layer,animate,done} = stage(whole*.6), origin = library.getBoundingClientRect(), wall = {left:0,top:0}
  const places = Array.from({length:Math.max(old.length,now.length)},(_,i) => ({from:old[i],to:now[i],even:i%2}))
    .filter(({from,to}) => from?.top<innerHeight || to?.top<innerHeight)
  // First all of them stand where they begin, then all of them move. So the browser only has to
  // measure once. Without a partner they are part of the wall, or the page would get longer.
  const gone = places.filter(({from}) => from).map(({from,to,even}) => {
    const el = outgoing(from,even,to ? origin : wall)
    ;(to ? library : layer).append(el)
    return el
  })
  for (const {from,to} of places) if (from && to) to.tape.style.zIndex = 1
  // The pocket with the card is part of the page and stays in front.
  layer.style.zIndex = 4
  document.body.append(layer)
  for (const spot of places) {
    const {from,to} = spot, pair = from && to, a = from ?? to, b = to ?? from
    const across = (a.left+a.width/2)/innerWidth, delay = wave*(direction>0 ? across : 1-across)+wave*.5*Math.max(0,a.top/innerHeight-.3)
    const timing = {duration:whole,delay}, steps = frame => sampled(20,time => frame(soft(time,0,1)))
    // At this point of the turn you look at the edge. "half" is the same as a part of the time.
    const edge = (a.bank+90*direction)/(180*direction-b.bank+a.bank)
    let half = 0
    for (let step = .5; step>.001; step /= 2) if (soft(half+step,0,1)<edge) half += step
    spot.half = delay+whole*half
    const first = {duration:whole*half,delay}, second = {duration:whole*(1-half),delay:delay+whole*half}
    // Something that shows its edge has no shadow on the wall.
    const shadow = {pseudoElement:'::before'}, wide = {scale:'1 1',opacity:1}, narrow = {scale:'.34 1',opacity:0}

    // Both turn around the line where their backs meet. The one behind may not look out at the
    // side: it is as thin as paper there, and not taller than the one in front. Without a partner
    // it is thin at the edge, so it is gone there and nothing has to fade.
    const turning = (one, start, other) => animate(one.body,steps(part => {
      const unit = one.width/100, up = part/edge, down = (1-part)/(1-edge)
      const deep = Math.max(.01,Math.min(1,one===from ? pair ? down : 1-up*up : pair ? up : 1-down*down))
      return {transform:`rotateZ(${mix(a.rot,b.rot,part)}deg) rotateX(${mix(a.tilt,b.tilt,part)}deg) rotateY(${mix(a.bank,b.bank,part)}deg) translateZ(${-mix(a.depth,b.depth,part)*unit}px)
        rotateY(${start-180*direction*part}deg) translateZ(${one.depth*deep*unit}px) rotateY(${one.turn}deg) scale3d(1,${pair ? mix(Math.min(1,other.tall/one.tall),1,deep) : 1},${deep})`}
    }),timing)
    const hidden = [{visibility:'hidden'},{visibility:'hidden'}]
    if (from) {
      turning(from,0,to)
      animate(from.actions,[{opacity:1},{opacity:0}],{duration:whole*.28,delay})
      if (!pair) {
        animate(from.tape,[wide,narrow],{...first,...shadow})
        animate(from.tape,hidden,{...second,fill:'forwards'})
      }
    }
    if (to) {
      turning(to,180*direction,from)
      animate(to.actions,[{opacity:0},{opacity:1}],{duration:whole*.3,delay:delay+whole*.7})
      if (!pair) {
        animate(to.tape,[narrow,wide],{...second,...shadow})
        animate(to.tape,hidden,{...first,fill:'backwards'})
      }
    }
    if (!pair) continue

    // Until you look at the edge the new one is behind the old one, then in front of it. Safari
    // is late with this, so the sides where they touch are not to be seen in that moment.
    animate(from.tape,[{zIndex:0},{zIndex:0}],{duration:1,delay:second.delay,fill:'forwards'})
    const touching = one => one.tape.querySelector(one.turn ? '.kt-front' : '.kt-back')
    animate(touching(to),[{opacity:0},{opacity:0}],timing)
    animate(touching(from),[{opacity:0},{opacity:1}],{duration:whole*.12,delay:second.delay+whole*.06})
    // The shadow always belongs to the one behind, so it never falls on the other.
    const shape = a.height/a.width/(b.height/b.width), middle = mix(shape,1,edge)
    animate(to.tape,[{...wide,scale:'1 '+shape},{...narrow,scale:'.34 '+middle}],{...first,...shadow})
    animate(from.tape,[{...narrow,scale:'.34 '+middle/shape},{...wide,scale:'1 '+1/shape}],{...second,...shadow})
    // The cassette looks out of its sleeve only while it is in front.
    const inside = {transform:'translateY(0%)'}, out = {transform:'translateY(-5%)'}
    for (const [tape,frames,time] of [[from.tape,[out,{...inside,offset:.6},inside],second],[to.tape,[inside,{...inside,offset:.4},out],first]]) {
      const cassette = tape.querySelector('.kt-cassette')
      if (cassette) animate(cassette,frames,time)
    }
    // The other shelf can have another size and another number of columns. The place moves there.
    const x = b.left+b.width/2-a.left-a.width/2, y = b.top+b.height/2-a.top-a.height/2
    animate(from.tape,steps(part => ({transform:move(x*part,y*part,mix(1,b.width/a.width,part))})),timing)
    animate(to.tape,steps(part => ({transform:move(x*(part-1),y*(part-1),mix(a.width/b.width,1,part))})),timing)
  }
  // "half" is the time in which you look at the edge of a place.
  document.dispatchEvent(new CustomEvent('kassetto:rack',{detail:{places,layer,direction}}))
  done(() => {
    for (const el of gone) el.remove()
    for (const {tape} of now) tape.style.zIndex = ''
  })
}
