// The drawing kit of the maps. Everything is made of ink lines, a few printed colours and dots,
// like the banners of the manga shelf. The light comes from the upper left: a line is thin on
// that side of a shape and swells on the other one.
//
// A shape is a path as in SVG ("M0 0L10 0…") or a list of points. "at" moves the origin, so a
// drawing never needs to know where on the map it stands.

export const TAU = Math.PI*2
const clamp = (n, low = 0, high = 1) => Math.max(low,Math.min(high,n))
export const between = (from, to, part) => from+(to-from)*part

// The same seed always gives the same drawing.
export function dice(seed, a = seed*0x9E3779B1|0) {
  const roll = () => {
    a = a+0x6D2B79F5|0
    let n = Math.imul(a^a>>>15,1|a)
    n = n+Math.imul(n^n>>>7,61|n)^n
    return ((n^n>>>14)>>>0)/4294967296
  }
  roll.of = (from, to) => from+(to-from)*roll()
  roll.pick = list => list[Math.floor(roll()*list.length)]
  // Another one that throws the same from here on
  roll.twin = () => dice(0,a)
  return roll
}
// Soft hills between -1 and 1
export function hills(seed) {
  const at = (x,y) => {
    let n = Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,2147483647)|0
    n = Math.imul(n^n>>>13,1274126177)
    return ((n^n>>>16)>>>0)/2147483648-1
  }
  const ease = n => n*n*(3-2*n)
  return (x, y = 0) => {
    const i = Math.floor(x), j = Math.floor(y), u = ease(x-i), v = ease(y-j)
    return between(between(at(i,j),at(i+1,j),u),between(at(i,j+1),at(i+1,j+1),u),v)
  }
}

const channels = hex => [1,3,5].map(i => parseInt(hex.slice(i,i+2),16))
export const mix = (from, to, part) => {
  const a = channels(from), b = channels(to)
  return '#'+a.map((n,i) => Math.round(between(n,b[i],clamp(part))).toString(16).padStart(2,'0')).join('')
}

// --- Paths -----------------------------------------------------------------------------

const known = new Map()
// Turns a path into points that lie close together.
function trace(d) {
  if (known.has(d)) return known.get(d)
  const list = []
  let x = 0, y = 0, from = [0,0], now, last, bend
  const to = (nx, ny) => { now.points.push(nx,ny); x = nx; y = ny }
  const line = (nx, ny) => {
    const steps = Math.max(1,Math.round(Math.hypot(nx-x,ny-y)/7)), ox = x, oy = y
    for (let i=1; i<=steps; i++) to(between(ox,nx,i/steps),between(oy,ny,i/steps))
  }
  const curve = (ax, ay, bx, by, nx, ny) => {
    const ox = x, oy = y, length = Math.hypot(ax-ox,ay-oy)+Math.hypot(bx-ax,by-ay)+Math.hypot(nx-bx,ny-by), steps = clamp(Math.round(length/3.2),4,40)
    for (let i=1; i<=steps; i++) {
      const u = i/steps, v = 1-u
      to(v*v*v*ox+3*v*v*u*ax+3*v*u*u*bx+u*u*u*nx,v*v*v*oy+3*v*v*u*ay+3*v*u*u*by+u*u*u*ny)
    }
    last = [bx,by]
  }
  // An arc as in SVG: from here to there on an ellipse
  const arc = (rx, ry, turn, large, sweep, nx, ny) => {
    const phi = turn*TAU/360, cos = Math.cos(phi), sin = Math.sin(phi), dx = (x-nx)/2, dy = (y-ny)/2
    const px = cos*dx+sin*dy, py = cos*dy-sin*dx, grow = Math.max(1,Math.sqrt(px*px/rx/rx+py*py/ry/ry))
    rx *= grow
    ry *= grow
    const k = (large===sweep ? -1 : 1)*Math.sqrt(Math.max(0,rx*rx*ry*ry/(rx*rx*py*py+ry*ry*px*px)-1)), ox = k*rx*py/ry, oy = -k*ry*px/rx
    const cx = cos*ox-sin*oy+(x+nx)/2, cy = sin*ox+cos*oy+(y+ny)/2
    const a = Math.atan2((py-oy)/ry,(px-ox)/rx)
    let sweepBy = Math.atan2((-py-oy)/ry,(-px-ox)/rx)-a
    if (sweep && sweepBy<0) sweepBy += TAU
    if (!sweep && sweepBy>0) sweepBy -= TAU
    const steps = clamp(Math.round(Math.abs(sweepBy)*Math.max(rx,ry)/2.6),4,72)
    for (let i=1; i<=steps; i++) {
      const u = a+sweepBy*i/steps, ex = Math.cos(u)*rx, ey = Math.sin(u)*ry
      to(cx+cos*ex-sin*ey,cy+sin*ex+cos*ey)
    }
  }
  for (const [,letter,rest] of d.matchAll(/([mlhvcsqtaz])([^mlhvcsqtaz]*)/gi)) {
    const values = (rest.match(/-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g) ?? []).map(Number), kind = letter.toUpperCase(), own = letter!==kind
    const take = n => values.splice(0,n)
    if (kind==='Z') {
      if (now) { now.closed = true; x = from[0]; y = from[1] }
      continue
    }
    let first = true
    do {
      const ox = own ? x : 0, oy = own ? y : 0
      if (kind==='M' && first) {
        const [nx,ny] = take(2)
        list.push(now = {points:[],closed:false})
        to(nx+ox,ny+oy)
        from = [x,y]
      } else {
        if (now.closed) list.push(now = {points:[x,y],closed:false})
        if (kind==='M' || kind==='L') { const [nx,ny] = take(2); line(nx+ox,ny+oy) }
        if (kind==='H') line(take(1)[0]+ox,y)
        if (kind==='V') line(x,take(1)[0]+oy)
        if (kind==='C') { const v = take(6); curve(v[0]+ox,v[1]+oy,v[2]+ox,v[3]+oy,v[4]+ox,v[5]+oy) }
        if (kind==='S') { const v = take(4), [lx,ly] = last ?? [x,y]; curve(2*x-lx,2*y-ly,v[0]+ox,v[1]+oy,v[2]+ox,v[3]+oy) }
        if (kind==='Q' || kind==='T') {
          const v = kind==='Q' ? take(4) : [2*x-(bend ?? [x])[0]-ox,2*y-(bend ?? [0,y])[1]-oy,...take(2)], qx = v[0]+ox, qy = v[1]+oy, nx = v[2]+ox, ny = v[3]+oy
          curve(x+(qx-x)*2/3,y+(qy-y)*2/3,nx+(qx-nx)*2/3,ny+(qy-ny)*2/3,nx,ny)
          bend = [qx,qy]
        }
        if (kind==='A') { const v = take(7); arc(v[0],v[1],v[2],v[3],v[4],v[5]+ox,v[6]+oy) }
      }
      if (kind!=='C' && kind!=='S') last = null
      if (kind!=='Q' && kind!=='T') bend = null
      first = false
    } while (values.length)
  }
  // The last point of a closed shape often repeats the first one.
  for (const part of list) {
    const p = part.points, n = p.length
    if (part.closed && n>4 && Math.hypot(p[0]-p[n-2],p[1]-p[n-1])<.05) p.length = n-2
  }
  if (known.size>4000) known.clear()
  known.set(d,list)
  return list
}

// A soft line through a few points
export function flow(points, closed) {
  const n = points.length, at = i => closed ? points[(i+n)%n] : points[clamp(i,0,n-1)], list = []
  for (let i=0; i<(closed ? n : n-1); i++) {
    const a = at(i-1), b = at(i), c = at(i+1), d = at(i+2), steps = clamp(Math.round(Math.hypot(c[0]-b[0],c[1]-b[1])/4),2,60)
    for (let s=0; s<steps; s++) {
      const u = s/steps, uu = u*u, uuu = uu*u
      list.push([0,1].map(k => .5*(2*b[k]+(c[k]-a[k])*u+(2*a[k]-5*b[k]+4*c[k]-d[k])*uu+(3*b[k]-a[k]-3*c[k]+d[k])*uuu)))
    }
  }
  if (!closed) list.push(points.at(-1))
  return list
}
export const oval = (x, y, rx, ry = rx) => `M${x-rx} ${y}A${rx} ${ry} 0 0 1 ${x+rx} ${y}A${rx} ${ry} 0 0 1 ${x-rx} ${y}Z`
export const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`

// --- The hand --------------------------------------------------------------------------

export const DOT = 4.5
// "fine" is the number of pixels for one unit of the map. A dot and its gap have to be whole
// pixels, so that the printed dots fit together without a seam.
// Very large sheets stay below the 16 million pixels that a phone allows for one picture.
export const fineness = (wanted, size = 1) => Math.max(4,Math.min(Math.round(wanted*DOT),Math.floor(Math.sqrt(16e6/size)*DOT)))/DOT

export function hand(pen, {ink = '#1a1216', paper = '#f8edd4', colors = {}, fine = 1, seed = 1, wobble = .7} = {}) {
  let matrix = [1,0,0,1,0,0], tone = 1, dark = ink, room, cut = 0, stage = '', turns = 0
  const waveX = hills(seed), waveY = hills(seed+91), swell = hills(seed+7), patterns = new Map()

  // A place that is still unknown stays as white as the paper, with a pale line around it.
  const color = name => name==='ink' ? dark : name==='paper' ? paper : mix(paper,colors[name] ?? name,tone)

  function world(points) {
    const [a,b,c,d,e,f] = matrix, out = new Float32Array(points.length)
    for (let i=0; i<points.length; i+=2) {
      const x = a*points[i]+c*points[i+1]+e, y = b*points[i]+d*points[i+1]+f
      out[i] = x+waveX(x/23,y/23)*wobble
      out[i+1] = y+waveY(x/23,y/23)*wobble
      if (room) {
        if (x<room[0]) room[0] = x
        if (y<room[1]) room[1] = y
        if (x>room[2]) room[2] = x
        if (y>room[3]) room[3] = y
      }
    }
    return out
  }
  const parts = shape => typeof shape==='string' ? trace(shape).map(({points,closed}) => ({points:world(points),closed})) :
    [{points:world(Array.isArray(shape[0]) ? shape.flat() : shape),closed:shape.closed ?? true}]
  function outline(list, dx = 0, dy = 0) {
    const path = new Path2D()
    for (const {points,closed} of list) {
      path.moveTo(points[0]+dx,points[1]+dy)
      for (let i=2; i<points.length; i+=2) path.lineTo(points[i]+dx,points[i+1]+dy)
      if (closed) path.closePath()
    }
    return path
  }
  // A line as a ribbon: it gets thicker and thinner like the line of a pen.
  // "open" is a shape without a line at its foot, such as a hill.
  function ribbon(path, points, closed, width, blunt, open) {
    const n = points.length/2
    if (n<2) return
    let area = 0, length = 0
    const along = new Float32Array(n)
    for (let i=0; i<n; i++) {
      const j = (i+1)%n
      area += points[i*2]*points[j*2+1]-points[j*2]*points[i*2+1]
      if (i<n-1) along[i+1] = length += Math.hypot(points[j*2]-points[i*2],points[j*2+1]-points[i*2+1])
    }
    const side = area>0 ? 1 : -1, end = Math.min(.42,14/Math.max(length,1)+.06), left = [], right = []
    for (let i=0; i<n; i++) {
      const p = closed ? (i-1+n)%n : Math.max(0,i-1), q = closed ? (i+1)%n : Math.min(n-1,i+1)
      let ax = points[i*2]-points[p*2], ay = points[i*2+1]-points[p*2+1], bx = points[q*2]-points[i*2], by = points[q*2+1]-points[i*2+1]
      const la = Math.hypot(ax,ay) || 1, lb = Math.hypot(bx,by) || 1
      ax /= la; ay /= la; bx /= lb; by /= lb
      if (!closed && i===0) { ax = bx; ay = by }
      if (!closed && i===n-1) { bx = ax; by = ay }
      let nx = -(ay+by), ny = ax+bx
      const size = Math.hypot(nx,ny) || 1
      nx /= size
      ny /= size
      const miter = Math.min(1.9,1/Math.max(.35,nx*-ay+ny*ax))
      let w = width*.5*(1+.22*swell(points[i*2]/17,points[i*2+1]/17))
      if (closed || open) w *= .74+.86*clamp(-side*(nx*.62+ny*.78))
      if (!closed && !blunt) { const u = along[i]/length; w *= .22+.78*Math.min(1,Math.min(u,1-u)/end) }
      left.push(points[i*2]+nx*w*miter,points[i*2+1]+ny*w*miter)
      right.push(points[i*2]-nx*w*miter,points[i*2+1]-ny*w*miter)
    }
    path.moveTo(left[0],left[1])
    for (let i=2; i<left.length; i+=2) path.lineTo(left[i],left[i+1])
    if (closed) { path.closePath(); path.moveTo(right.at(-2),right.at(-1)) }
    for (let i=right.length-(closed ? 4 : 2); i>=0; i-=2) path.lineTo(right[i],right[i+1])
    path.closePath()
  }
  const size = () => Math.hypot(matrix[0],matrix[1])
  // The silhouette of a figure of paper: everything solid, "cut" wider than it is drawn. Light,
  // dots and shade are not solid.
  function silhouette(path, width, filled) {
    pen.lineWidth = width+cut*2
    pen.stroke(path)
    if (filled) pen.fill(path)
  }

  function inkLine(shape, width = 1.5, tint = 'ink', blunt) {
    if (cut) return silhouette(outline(parts(shape)),width)
    const path = new Path2D()
    for (const {points,closed} of parts(shape)) ribbon(path,points,closed,width,blunt)
    pen.fillStyle = color(tint)
    pen.fill(path)
  }
  // Dots of one size as a pattern. "part" says how much of the paper they cover.
  function screen(part, tint) {
    const level = Math.round(clamp(part,.04,.96)*24), key = level+tint+fine
    if (!patterns.has(key)) {
      const tile = document.createElement('canvas'), side = Math.round(DOT*fine), draw = tile.getContext('2d'), r = side*Math.sqrt(level/24/TAU)
      tile.width = tile.height = side
      draw.fillStyle = tint
      for (const [x,y] of [[0,0],[side,0],[0,side],[side,side],[side/2,side/2]]) {
        draw.beginPath()
        draw.arc(x,y,r,0,TAU)
        draw.fill()
      }
      const pattern = pen.createPattern(tile,'repeat')
      pattern.setTransform(new DOMMatrix().scale(DOT/side))
      patterns.set(key,pattern)
    }
    return patterns.get(key)
  }
  function dots(shape, part = .3, tint = 'ink') {
    if (cut) return
    pen.fillStyle = screen(part,color(tint))
    pen.fill(outline(parts(shape)))
  }
  // Dots that grow and shrink. "amount" tells for every spot how much of it is covered.
  function shade(shape, amount, {tint = 'ink', step = DOT} = {}) {
    if (cut) return
    const list = parts(shape), path = new Path2D()
    let left = 1/0, top = 1/0, right = -1/0, bottom = -1/0
    for (const {points} of list) for (let i=0; i<points.length; i+=2) {
      left = Math.min(left,points[i]); right = Math.max(right,points[i])
      top = Math.min(top,points[i+1]); bottom = Math.max(bottom,points[i+1])
    }
    const half = step/2
    for (let j=Math.floor(top/half); j*half<bottom+step; j++) for (let i=Math.floor(left/step)-1; i*step<right+step; i++) {
      const x = i*step+(j%2 ? half : 0), y = j*half, part = amount((x-left)/(right-left),(y-top)/(bottom-top),x,y)
      if (part<.03) continue
      const r = step*Math.sqrt(Math.min(part,1)/TAU)
      path.moveTo(x+r,y)
      path.arc(x,y,r,0,TAU)
    }
    pen.save()
    pen.clip(outline(list))
    pen.fillStyle = color(tint)
    pen.fill(path)
    pen.restore()
  }
  // The usual shape: a printed colour, dots in the shade and a line around it.
  function form(shape, fill = 'paper', {dots:part, line = 1.5, tint = 'ink', open} = {}) {
    const list = parts(shape)
    if (cut) return silhouette(outline(list),line || 0,fill)
    if (fill) {
      pen.fillStyle = paper
      pen.fill(outline(list))
      if (fill!=='paper') { pen.fillStyle = color(fill); pen.fill(outline(list,.5,.4)) }
    }
    if (part) { pen.fillStyle = screen(part,color('ink')); pen.fill(outline(list)) }
    if (!line) return
    const path = new Path2D()
    for (const {points,closed} of list) ribbon(path,points,closed && !open,line,false,open)
    pen.fillStyle = color(tint)
    pen.fill(path)
  }
  function flat(shape, fill, alpha = 1) {
    if (cut) return alpha<1 ? undefined : silhouette(outline(parts(shape)),0,true)
    pen.globalAlpha = alpha
    pen.fillStyle = color(fill)
    pen.fill(outline(parts(shape)))
    pen.globalAlpha = 1
  }
  const change = (next, draw) => { const before = matrix; matrix = next; draw(); matrix = before }
  const k = {
    // Which room every place takes, by its id
    boxes:new Map(),
    get pen() { return pen },
    roll:dice(seed), form, flat, dots, shade, color, line:inkLine,
    // Dots as a paint for the pen itself. For another canvas "sharp" is its number of pixels.
    screen(part, tint = 'ink', sharp = fine) { const own = fine; fine = sharp; const paint = screen(part,color(tint)); fine = own; return paint },
    get tone() { return tone },
    // How much of a place is known: 0 is a white spot on the map, 1 is printed in full.
    set tone(part) { tone = part; dark = mix(paper,ink,.46+.54*part) },
    at(x, y, scale, draw, {turn = 0, flip, wide = 1} = {}) {
      const [a,b,c,d,e,f] = matrix, cos = Math.cos(turn)*scale, sin = Math.sin(turn)*scale, w = (flip ? -1 : 1)*wide
      change([(a*cos+c*sin)*w,(b*cos+d*sin)*w,c*cos-a*sin,d*cos-b*sin,a*x+c*y+e,b*x+d*y+f],draw)
    },
    // Draws something and tells how much room it takes: left, top, right and bottom
    bounds(draw) {
      const before = room, own = room = [1/0,1/0,-1/0,-1/0]
      draw()
      room = before
      if (room) own.forEach((n,i) => { room[i] = Math[i<2 ? 'min' : 'max'](room[i],n) })
      return own
    },
    // A figure that stands up when the map lies open, see figures.js. It is printed on a sheet of
    // its own. On the map its place stays white, with a pale line around it. "draw" runs several
    // times, so it only uses what "k" gives it. "stands" tells who stands, all others are flat.
    // A place can have several figures: with "on" one is a second layer of another one and moves
    // with it, with "late" it stands up after the others, because it stands on them.
    figures:[], stands:() => false,
    stand(id, draw, more) {
      // The number does not depend on who stands, so the layers of two prints fit together.
      const order = turns++
      if (!k.stands(id)) { draw(); return }
      const own = tone, figure = {id,order,draw,tone,matrix,roll:k.roll.twin(),...more}
      stage = {tone,room}
      k.tone = 0
      figure.box = k.bounds(draw)
      k.tone = own
      stage = ''
      k.figures.push(figure)
      return figure
    },
    // What lies on the ground between the figures, such as water or a path, stays on the map.
    ground(draw) {
      if (stage==='figure') return
      const before = [tone,room,k.roll]
      k.roll = k.roll.twin()
      if (stage) { room = stage.room; k.tone = stage.tone }
      draw()
      k.tone = before[0]
      ;[,room,k.roll] = before
    },
    // Thin things without a white edge, such as rain. They stand up with the figure, but nobody
    // cuts them out of paper.
    loose(draw) {
      const before = k.roll
      k.roll = before.twin()
      if (!cut) draw()
      k.roll = before
    },
    // Draws a figure on another canvas. With "wide" it is only the silhouette, that much wider.
    again({draw, tone:own, matrix:place, roll}, other, sharp, wide = 0) {
      const before = [pen,fine,matrix,k.roll,cut,stage], mine = tone
      ;[pen,fine,matrix,k.roll,cut,stage] = [other,sharp,place,roll.twin(),wide,'figure']
      k.tone = own
      pen.save()
      if (cut) { pen.lineJoin = pen.lineCap = 'round'; pen.fillStyle = pen.strokeStyle = '#000' }
      draw()
      pen.restore()
      ;[pen,fine,matrix,k.roll,cut,stage] = before
      k.tone = mine
    },
    // Every place throws its own dice, so it looks the same whatever was drawn before.
    seed(n) { k.roll = dice(n) },
    clip(shape, draw) { pen.save(); pen.clip(outline(parts(shape))); draw(); pen.restore() },
    // The bare outline of many shapes, for everything that goes around them
    path(shapes) { const path = new Path2D(); for (const shape of shapes) path.addPath(outline(parts(shape))); return path },
    // Letters of the map. They shrink if they would become wider than "most".
    write(text, x, y, height, {align = 'left', tint = 'ink', most = 1/0, space = 0, turn = 0, face = k.face, edge} = {}) {
      const [a,b,c,d,e,f] = matrix
      height *= size()
      most *= size()
      pen.save()
      pen.translate(a*x+c*y+e,b*x+d*y+f)
      pen.rotate(turn)
      pen.font = `${k.style} ${height}px ${face}`
      pen.textAlign = align
      if ('letterSpacing' in pen) pen.letterSpacing = space+'px'
      const wide = pen.measureText(text).width
      if (wide>most) pen.scale(most/wide,most/wide)
      if (cut) { pen.lineWidth = cut*2; pen.strokeText(text,0,0); pen.fillText(text,0,0); pen.restore(); return }
      if (edge) { pen.strokeStyle = color(edge); pen.lineWidth = height*.26; pen.lineJoin = 'round'; pen.strokeText(text,0,0) }
      pen.fillStyle = color(tint)
      pen.fillText(text,0,0)
      pen.restore()
    },
    face:'Georgia, serif', style:'',
    // Many short lines at once
    strokes(list, width = 1, tint = 'ink') {
      if (cut) return silhouette(outline(list.flatMap(parts)),width)
      const path = new Path2D()
      for (const shape of list) for (const {points,closed} of parts(shape)) ribbon(path,points,closed,width)
      pen.fillStyle = color(tint)
      pen.fill(path)
    },
    scale:size
  }
  return k
}
