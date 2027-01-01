// The brushes of draw.js and props.js for a field you look at from the side. Every stroke becomes a small
// flat piece in the world: 12 numbers for where it lies, 4 for its colour, 4 for what it is.
// strokes.gdshader draws them. A piece lies on the ground, floats above it, or stands up and faces the camera.
import { TAU, clamp } from '../../phase-shift/math.js'
import { ink } from '../../phase-shift/ink.js'
import { ears } from '../make/kit.mjs'

export const U = .025 // one point of the rules in the world
const each = 20
export const DISC = 0, ARC = 1, LINE = 2, TRI = 3, BALL = 4, STICK = 5, GLOW = 6, RECT = 7, SOFT = 8, WAVE = 9, BLADE = 10, LEAF = 11

const pairs = Array.from({length:256},(_, i) => i.toString(16).padStart(2,'0')) // how much you see of a colour, in letters
const colours = new Map()
function read(c) {
  let v = colours.get(c)
  if (v) return v
  if (c[0]==='#') v = [1,3,5,7].map((i, k) => c.length>i ? parseInt(c.slice(i,i+2),16)/255 : k===3 ? 1 : 0)
  else { const n = c.match(/[\d.]+/g).map(Number); v = [n[0]/255,n[1]/255,n[2]/255,n[3] ?? 1] }
  if (c.length===4) v = [...[1,2,3].map(i => parseInt(c[i]+c[i],16)/255),1]
  if (colours.size>4000) colours.clear()
  colours.set(c,v)
  return v
}

export function layer(most = 4096) {
  const row = new Float32Array(most*each)
  let n = 0
  return {row,get n() { return n },clear() { row.fill(0,0,n*each); n = 0 },
    // a: the middle, u and v: where its right and its upper side are
    push(ax, ay, az, ux, uy, uz, vx, vy, vz, c, alpha, kind, p = 0, q = 0, r = 0) {
      if (n>=most) return
      const i = n++*each
      row[i] = ux; row[i+1] = vx; row[i+3] = ax; row[i+4] = uy; row[i+5] = vy; row[i+7] = ay; row[i+8] = uz; row[i+9] = vz; row[i+10] = 1; row[i+11] = az
      row[i+12] = c[0]; row[i+13] = c[1]; row[i+14] = c[2]; row[i+15] = c[3]*alpha
      row[i+16] = kind; row[i+17] = p; row[i+18] = q; row[i+19] = r
    }}
}

// size: [width, height] of the field · tilt: how steep the camera looks down
export function brushes(size, tilt) {
  const cos = Math.cos(tilt), sin = Math.sin(tilt), stack = [], words = [], stamps = []
  let to = null, up = null, high = 0, M = [1,0,0,1,0,0], alpha = 1, path = [], own = null
  const wx = x => (x-size[0]/2)*U, wz = y => (y-size[1]/2)*U
  // From the drawing into the world. up: the line on the ground that a standing drawing belongs to
  const X = (x, y) => M[0]*x+M[2]*y+M[4], Y = (x, y) => M[1]*x+M[3]*y+M[5]
  const grown = () => Math.sqrt(Math.abs(M[0]*M[3]-M[1]*M[2]))
  // Puts a piece with its middle at x, y and two sides. All in the drawing, already turned by M.
  function put(x, y, ux, uy, vx, vy, c, kind, p, q, r) {
    if (up===null) to.push(wx(x),high*U,wz(y),ux*U,0,uy*U,vx*U,0,vy*U,c,alpha,kind,p,q,r)
    else { const h = up-y; to.push(wx(x),(high+h*cos)*U,wz(up)-h*sin*U,ux*U,-uy*cos*U,uy*sin*U,vx*U,-vy*cos*U,vy*sin*U,c,alpha,kind,p,q,r) }
  }
  // Always faces the camera, also in a drawing that lies flat
  function face(x, y, r, c, kind, p, q = 0) {
    if (up!==null) return put(x,y,r,0,0,-r,c,kind,p,q)
    to.push(wx(x),(high+r*cos)*U,wz(y)-r*sin*U*.2,r*U,0,0,0,r*cos*U,-r*sin*U,c,alpha,kind,p,q)
  }
  const disc = (x, y, r, fill) => { const k = grown(); r = Math.max(0,r)*k; put(X(x,y),Y(x,y),r,0,0,-r,paint(fill),DISC) }
  // The soft shadow right below something that stands or floats there
  const under = (x, y, r, a = .6) => { r *= grown()*1.5; put(X(x,y),Y(x,y)+r*.04,r,0,0,-r*.92,[.03,.02,.09,a],SOFT) }
  const oval = (x, y, rx, ry, fill) => { const a = X(x,y), b = Y(x,y); put(a,b,X(x+rx,y)-a,Y(x+rx,y)-b,X(x,y-ry)-a,Y(x,y-ry)-b,paint(fill),DISC) }
  // Angles run like on a canvas: with the clock, 0 is on the right
  function arc(x, y, r, col, w = 2, part = 1, from = -TAU/4, squash = 1) {
    const k = grown(), out = Math.max(.01,r*k+w*k/2)
    if (part<=0) return
    put(X(x,y),Y(x,y),out,0,0,-out*squash,paint(col),ARC,Math.max(0,r*k-w*k/2)/out,((from%TAU)+TAU)%TAU,clamp(part,0,1))
  }
  function line(x, y, tx, ty, col, w, kind = LINE, more = 0) {
    const a = X(x,y), b = Y(x,y), c = X(tx,ty), d = Y(tx,ty), l = Math.hypot(c-a,d-b), h = w*grown()/2, u = l>1e-6 ? (c-a)/l : 1, v = l>1e-6 ? (d-b)/l : 0, long = l/2+h
    if (h<=0) return
    put((a+c)/2,(b+d)/2,u*long,v*long,-v*h,u*h,paint(col),kind,h/long,more)
  }
  // Without round ends
  const band = (x, y, tx, ty, r, col) => { const a = X(x,y), b = Y(x,y), c = X(tx,ty), d = Y(tx,ty), l = Math.hypot(c-a,d-b) || 1, u = (c-a)/l, v = (d-b)/l; put((a+c)/2,(b+d)/2,(c-a)/2,(d-b)/2,-v*r,u*r,paint(col),RECT) }
  function shape(points, fill) {
    const c = paint(fill), p = points.map(([x,y]) => [X(x,y),Y(x,y)])
    for (const t of p.length===3 ? [[0,1,2]] : ears(p)) { const [a,b,d] = t.map(i => p[i]); put((b[0]+d[0])/2,(b[1]+d[1])/2,(b[0]-a[0])/2,(b[1]-a[1])/2,(d[0]-a[0])/2,(d[1]-a[1])/2,c,TRI) }
  }
  const shade = (c, a) => c.slice(0,7)+(pairs[Math.round(clamp(a,0,1)*255)] ?? 'NaN')
  const seen = (fill, a, run) => { const old = alpha; alpha *= a; run(); alpha = old }
  const ball = (x, y, r, fill, a = 1) => { const k = grown(), big = (r+2.6)*k; face(X(x,y),Y(x,y),big,paint(fill),BALL,r*k/big) }
  // A ball of clay without a line around it
  const puff = (x, y, r, fill) => face(X(x,y),Y(x,y),r*grown(),paint(fill),BALL,1)
  const glow = (x, y, r, fill) => face(X(x,y),Y(x,y),r*grown(),paint(fill),GLOW,0)
  // For the ultimate abilities, see ult-fx.js. light lies flat, wave gets stronger up to its front, from: where it begins
  const light = (x, y, r, fill) => { r *= grown(); put(X(x,y),Y(x,y),r,0,0,-r,paint(fill),GLOW) }
  const wave = (x, y, r, fill, from = .5) => { r *= grown(); put(X(x,y),Y(x,y),r,0,0,-r,paint(fill),WAVE,from) }
  // A crescent around x, y that is thickest in the direction a. wide: how thick, as a share of r · part: how much of the circle
  const blade = (x, y, r, a, fill, wide = .3, part = .36) => { r = r*grown()+2.6; put(X(x,y),Y(x,y),r,0,0,-r,paint(fill),BLADE,wide,((a%TAU)+TAU)%TAU,part) }
  // Pointed at x, y, and at the other end as well, or round like a drop (drop 1), or a soft trail without a line (drop 2)
  const leaf = (x, y, tx, ty, w, fill, drop = 0) => {
    const a = X(x,y), b = Y(x,y), c = X(tx,ty), d = Y(tx,ty), l = Math.hypot(c-a,d-b) || 1, u = (c-a)/l, v = (d-b)/l, long = l/2+2.6, h = w*grown()/2+2.6
    put((a+c)/2,(b+d)/2,u*long,v*long,-v*h,u*h,paint(fill),LEAF,drop)
  }
  const stick = (x, y, tx, ty, col, w) => line(x,y,tx,ty,col,w+5,STICK,w/(w+5))
  const hoop = (x, y, r, col, w = 2.5, part = 1, from = -TAU/4, a = 1) => { arc(x,y,r,shade(ink,a),w+4.6,part,from); arc(x,y,r,col,w,part,from) }
  const edge = (points, col, w) => points.forEach((p, i) => { const q = points[(i+1)%points.length]; line(...p,...q,col,w) })
  const solid = (points, fill, a = 1) => { edge(points,shade(ink,a),5.2); shape(points,fill) }
  const paint = c => typeof c==='string' ? read(c) : c.stops ? read(c.stops[0]) : c
  // A place in the drawing as a place in the world
  const spot = (x, y) => { const a = X(x,y), b = Y(x,y); return up===null ? [wx(a),high*U,wz(b)] : [wx(a),(high+(up-b)*cos)*U,wz(up)-(up-b)*sin*U] }
  // Pictures of items and of your figure are bodies of their own, see stickers.gd and things in scene.js
  const stamp = (id, x, y, r, a = 1) => stamps.push([id,...spot(x,y),r*grown()*U,a*alpha])
  const image = (id, x, y, size, flip, tone, a = 1) => own?.(id,X(x,y),Y(x,y),size,flip,tone,a,Math.atan2(M[1],M[0]))

  // What props.js needs of a canvas
  const ctx = {
    save() { stack.push([M,alpha]) }, restore() { [M,alpha] = stack.pop() },
    translate(x, y) { M = [M[0],M[1],M[2],M[3],X(x,y),Y(x,y)] },
    rotate(a) { const c = Math.cos(a), s = Math.sin(a); M = [M[0]*c+M[2]*s,M[1]*c+M[3]*s,M[2]*c-M[0]*s,M[3]*c-M[1]*s,M[4],M[5]] },
    scale(x, y) { M = [M[0]*x,M[1]*x,M[2]*y,M[3]*y,M[4],M[5]] },
    set globalAlpha(a) { alpha = a }, get globalAlpha() { return alpha },
    beginPath() { path = [] }, moveTo(x, y) { path.push([[x,y]]) }, lineTo(x, y) { path.length ? path.at(-1).push([x,y]) : path.push([[x,y]]) },
    closePath() { const p = path.at(-1); if (p) p.closed = true },
    arc(x, y, r, a, b, back) { this.ellipse(x,y,r,r,0,a,b,back) },
    ellipse(x, y, rx, ry, turn, a, b, back) {
      const n = Math.max(6,Math.round(Math.abs(b-a)*4)), row = Array.from({length:n+1},(_, i) => { const t = a+(b-a)*i/n; return [x+Math.cos(t)*rx,y+Math.sin(t)*ry] })
      if (!path.length) path.push([])
      path.at(-1).push(...row)
      if (Math.abs(b-a)>TAU-.01) path.at(-1).round = [x,y,rx,ry]
    },
    quadraticCurveTo(a, b, x, y) { const [u,v] = path.at(-1).at(-1); for (let i = 1; i<=8; i++) { const t = i/8, s = 1-t; path.at(-1).push([s*s*u+2*s*t*a+t*t*x,s*s*v+2*s*t*b+t*t*y]) } },
    bezierCurveTo(a, b, c, d, x, y) { const [u,v] = path.at(-1).at(-1); for (let i = 1; i<=8; i++) { const t = i/8, s = 1-t; path.at(-1).push([s*s*s*u+3*s*s*t*a+3*s*t*t*c+t*t*t*x,s*s*s*v+3*s*s*t*b+3*s*t*t*d+t*t*t*y]) } },
    rect(x, y, w, h) { path.push([[x,y],[x+w,y],[x+w,y+h],[x,y+h]]) },
    fill() { for (const p of path) if (p.round && p.length<40) oval(...p.round,this.fillStyle); else if (p.length>2) shape(p,this.fillStyle) },
    stroke() { for (const p of path) { for (let i = 1; i<p.length; i++) line(...p[i-1],...p[i],this.strokeStyle,this.lineWidth); if (p.closed && p.length>2) line(...p.at(-1),...p[0],this.strokeStyle,this.lineWidth) } },
    fillRect(x, y, w, h) { shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],this.fillStyle) },
    fillText(text, x, y) { words.push({p:spot(x,y),text,c:this.fillStyle,size:parseFloat(this.font.split(' ').find(s => s.endsWith('px')) ?? 16),a:alpha,plain:true}) },
    createRadialGradient() { return {stops:[],addColorStop(at, c) { this.stops.push(c) }} },
    createLinearGradient() { return this.createRadialGradient() },
    font:'16px',lineWidth:1,fillStyle:'#ffffff',strokeStyle:'#ffffff'
  }
  return {ctx,disc,under,oval,arc,line,band,shape,ball,puff,glow,light,wave,blade,leaf,stick,hoop,solid,edge,stamp,image,shade,seen,spot,words,stamps,
    // Where the next strokes go. flat: on the ground or h above it · stand: upright, on the line y of the ground
    flat(where, h = 0) { to = where; up = null; high = h; M = [1,0,0,1,0,0]; alpha = 1 },
    stand(where, y, h = 0) { to = where; up = y; high = h; M = [1,0,0,1,0,0]; alpha = 1 },
    images(run) { own = run }}
}
