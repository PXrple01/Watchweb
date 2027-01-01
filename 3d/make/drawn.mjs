// Turns the drawings of figures.js into bodies. What is the same on both sides becomes round, wings and
// horns become thick pieces, and everything that lies on top of something else becomes a thin plate on it.
import { ball, bend, lathe, mix, move, plate, puff, shift, soften, tube } from './kit.mjs'
import { figure } from '../../phase-shift/figures.js'

const TAU = Math.PI*2
// Round things are really round, crystals and other cut things keep their flat sides. No lines on them, like the figures (see heroes.mjs)
const round = {smooth:true,line:0,crease:62}
// In an arc the two numbers that are only 0 or 1 may stick to the next one
const apart = d => d.replace(/([aA])([^a-zA-Z]+)/g,(_, op, text) => op+[...text.matchAll(/\s*,?(-?\d*\.?\d+)[\s,]*(-?\d*\.?\d+)[\s,]*(-?\d*\.?\d+)[\s,]*([01])[\s,]*([01])[\s,]*(-?\d*\.?\d+)[\s,]*(-?\d*\.?\d+)/g)].map(m => m.slice(1).join(' ')).join(' '))
// All corners of a path, curves in a few straight steps
export function lines(d) {
  const parts = apart(d).match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g), all = []
  let i = 0, at = [0,0], start = [0,0], last = '', row = null, bend = null
  const n = () => Number(parts[i++]), step = 5
  while (i<parts.length) {
    let op = parts[i]
    if (/[a-zA-Z]/.test(op)) i++; else op = last==='M' ? 'L' : last==='m' ? 'l' : last
    last = op
    const own = op===op.toLowerCase(), [x,y] = own ? at : [0,0], to = p => { at = p; row.push(p) }
    switch (op.toUpperCase()) {
      case 'M': at = [x+n(),y+n()]; start = at; row = [at]; all.push({row,closed:false}); break
      case 'L': to([x+n(),y+n()]); break
      case 'H': to([x+n(),at[1]]); break
      case 'V': to([at[0],(own ? at[1] : 0)+n()]); break
      case 'Z': all.at(-1).closed = true; at = start; break
      case 'C': case 'S': {
        const a = at, b = op.toUpperCase()==='S' ? bend ? [2*a[0]-bend[0],2*a[1]-bend[1]] : a : [x+n(),y+n()], c = [x+n(),y+n()], e = [x+n(),y+n()]
        for (let k = 1; k<=step; k++) { const t = k/step, u = 1-t; row.push([0,1].map(q => u*u*u*a[q]+3*u*u*t*b[q]+3*u*t*t*c[q]+t*t*t*e[q])) }
        at = e; bend = c
        continue
      }
      case 'A': { // always parts of a circle here
        const r = n(), ry = n(), tilt = n()*Math.PI/180, big = n(), way = n(), e = [x+n(),y+n()], [px,py] = at
        const c = Math.cos(tilt), s = Math.sin(tilt), dx = (px-e[0])/2, dy = (py-e[1])/2, u = c*dx+s*dy, v = -s*dx+c*dy, grow = Math.max(1,Math.sqrt(u*u/r/r+v*v/ry/ry)), rx = r*grow, rr = ry*grow
        const k = (big===way ? -1 : 1)*Math.sqrt(Math.max(0,(rx*rx*rr*rr-rx*rx*v*v-rr*rr*u*u)/(rx*rx*v*v+rr*rr*u*u))), cx = k*rx*v/rr, cy = -k*rr*u/rx, mx = c*cx-s*cy+(px+e[0])/2, my = s*cx+c*cy+(py+e[1])/2
        const from = Math.atan2((v-cy)/rr,(u-cx)/rx); let turn = Math.atan2((-v-cy)/rr,(-u-cx)/rx)-from
        if (way && turn<0) turn += TAU; if (!way && turn>0) turn -= TAU
        const m = Math.max(3,Math.round(Math.abs(turn)/.45))
        for (let q = 1; q<=m; q++) { const a = from+turn*q/m; row.push([mx+c*rx*Math.cos(a)-s*rr*Math.sin(a),my+s*rx*Math.cos(a)+c*rr*Math.sin(a)]) }
        at = e
      }
    }
    bend = null
  }
  // Two corners at the same place are one
  for (const o of all) { o.row = o.row.filter((p, k, q) => !k || Math.hypot(p[0]-q[k-1][0],p[1]-q[k-1][1])>.15); if (o.closed && o.row.length>3 && Math.hypot(o.row[0][0]-o.row.at(-1)[0],o.row[0][1]-o.row.at(-1)[1])<.15) o.row.pop() }
  return all
}
// The parts of a drawing: {kind, points, colour, width}, with all turns already done
export function parts(id) {
  const svg = figure(id), out = [], stack = [p => p], stops = {}
  for (const [,name,c] of svg.matchAll(/<linearGradient id="[^"]*-([ab])"><stop offset=".5" stop-color="([^"]+)"/g)) stops[name] = c
  let skip = 0, depth = 0
  const inner = svg.slice(svg.indexOf('</defs>')+7)
  for (const [,end,tag,rest] of inner.matchAll(/<(\/?)(\w+)([^>]*)>/g)) {
    const attr = Object.fromEntries([...rest.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1],m[2]]))
    if (tag==='g') {
      if (end) { depth--; stack.pop(); if (skip>depth) skip = 0; continue }
      depth++
      if (depth===1 && !out.length && !skip && attr['stroke-linejoin']) skip = 1 // the outline of the drawing
      const now = stack.at(-1), t = attr.transform ?? '', v = (t.match(/-?[\d.]+/g) ?? []).map(Number)
      let how = p => p
      if (t.startsWith('rotate')) { const a = v[0]*Math.PI/180, [x,y] = [v[1] ?? 0,v[2] ?? 0]; how = ([u,w]) => [x+(u-x)*Math.cos(a)-(w-y)*Math.sin(a),y+(u-x)*Math.sin(a)+(w-y)*Math.cos(a)] }
      if (t.startsWith('matrix')) how = ([u,w]) => [v[0]*u+v[2]*w+v[4],v[1]*u+v[3]*w+v[5]]
      if (t.startsWith('translate')) how = ([u,w]) => [u+v[0],w+v[1]]
      stack.push(p => now(how(p)))
      continue
    }
    if (skip || end) continue
    const place = stack.at(-1), tone = c => c?.startsWith('url') ? stops[c.match(/-([ab])\)/)[1]] : c, fill = attr.fill==='none' ? null : tone(attr.fill), width = Number(attr['stroke-width'] ?? 0)
    if (tag==='circle' || tag==='ellipse') {
      const rx = Number(attr.r ?? attr.rx), ry = Number(attr.r ?? attr.ry), [x,y] = place([Number(attr.cx),Number(attr.cy)])
      const points = Array.from({length:32},(_, i) => [x+Math.cos(i/32*TAU)*rx,y+Math.sin(i/32*TAU)*ry])
      out.push(fill ? {kind:'round',points,x,y,rx,ry,c:fill} : {kind:'line',points:[...points,points[0]],c:attr.stroke,w:width})
    } else if (tag==='path') for (const {row,closed} of lines(attr.d)) {
      const points = row.map(place)
      if (fill && points.length>2) out.push({kind:'shape',points,c:fill})
      else if (!fill && points.length>1) out.push({kind:'line',points:closed ? [...points,points[0]] : points,c:attr.stroke,w:width})
    }
  }
  return out
}

const middle = 24, floor = 47
const inside = (p, q) => { let yes = false; for (let i = 0, j = q.length-1; i<q.length; j = i++) if ((q[i][1]>p[1])!==(q[j][1]>p[1]) && p[0]<(q[j][0]-q[i][0])*(p[1]-q[i][1])/(q[j][1]-q[i][1])+q[i][0]) yes = !yes; return yes }
// How far in front the bodies reach at a place, or nothing
export function front(bodies, x, y) {
  let best
  for (const b of bodies) for (const s of b.sides) {
    for (let i = 1; i+1<s.length; i++) {
      const [a,c,d] = [s[0],s[i],s[i+1]], k = (c[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(c[1]-a[1])
      if (k<=1e-6) continue // seen from behind
      const u = ((x-a[0])*(d[1]-a[1])-(d[0]-a[0])*(y-a[1]))/k, v = ((c[0]-a[0])*(y-a[1])-(x-a[0])*(c[1]-a[1]))/k
      if (u<-1e-4 || v<-1e-4 || u+v>1.0001) continue
      const z = a[2]+u*(c[2]-a[2])+v*(d[2]-a[2])
      if (best===undefined || z>best) best = z
    }
  }
  return best
}
// Only the sides that can lie below something of this size, that is much faster
const around = (bodies, xs, ys) => { const [a,b,c,d] = [Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)]; return bodies.map(o => ({sides:o.sides.filter(s => Math.max(...s.map(p => p[0]))>=a && Math.min(...s.map(p => p[0]))<=b && Math.max(...s.map(p => p[1]))>=c && Math.min(...s.map(p => p[1]))<=d)})) }
// The right half from top to bottom, if both sides are the same and it can be turned
function profile(points) {
  const same = points.every(([x,y]) => points.some(([u,v]) => Math.abs(u+x)<.7 && Math.abs(v-y)<.7))
  if (!same) return null
  const top = points.reduce((b, p, i) => p[1]>points[b][1]+.01 || Math.abs(p[1]-points[b][1])<=.01 && p[0]>points[b][0] ? i : b,0), n = points.length, half = []
  for (const way of [1,-1]) {
    half.length = 0
    for (let k = 0; k<n; k++) { const p = points[(top+way*k+n*n)%n]; if (p[0]<-.35) break; half.push([Math.max(0,p[0]),p[1]]) }
    if (half.length>1 && half.every((p, i) => !i || p[1]<=half[i-1][1]+.05)) return [...half].reverse()
  }
  return null
}
// A profile of clay: round corners, and enough steps in between for the shadows
const steps = side => { const all = soften(side,1.6,false); return all.flatMap((p, i) => { const q = all[i+1]; if (!q) return [p]; const n = Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/2.6)); return Array.from({length:n},(_, k) => [p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n]) }) }
// oval: the drawing has corners there, but the body is as round as a ball. curl: only the corners get round
// grow: so much larger, for a cap that sits on something of the same size
const shape = (pts, {oval,curl,grow}) => {
  if (grow) { const [x,y] = [0,1].map(q => pts.reduce((a, p) => a+p[q],0)/pts.length); return shape(pts.map(p => [x+(p[0]-x)*grow,y+(p[1]-y)*grow]),{oval,curl}) }
  if (curl) return soften(pts,curl)
  if (!oval) return pts
  const [a,b,c,d] = [0,1].flatMap(q => [Math.min(...pts.map(p => p[q])),Math.max(...pts.map(p => p[q]))])
  return Array.from({length:32},(_, i) => [(a+b)/2+Math.cos(i/32*TAU)*(b-a)/2,(c+d)/2+Math.sin(i/32*TAU)*(d-c)/2])
}
// hints: for a part by its number. {as: round, thick, flat, on, none · deep · at · c · glow}
export function drawn(id, hints = {}) {
  const bodies = [], list = parts(id), names = []
  list.forEach((p, at) => {
    const h = {...hints.all,...hints[at]}, pts = shape(p.points.map(([x,y]) => [x-middle,floor-y]),h), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), w = Math.max(...xs)-Math.min(...xs), t = Math.max(...ys)-Math.min(...ys)
    const mid = [xs.reduce((a, b) => a+b,0)/pts.length,ys.reduce((a, b) => a+b,0)/pts.length], c = h.c ?? p.c, light = [1,3,5].map(i => parseInt(c.slice(i,i+2),16)), bright = Math.min(...light)>120 && Math.max(...light)>225
    const depths = [...pts,mid].map(([x,y]) => front(bodies,x*.98,y)), hidden = depths.filter(z => z!==undefined).length/depths.length
    let as = h.as, b
    if (as==='none') return
    if (p.kind==='line') {
      const pull = pts.map(([x,y]) => [x,y,(h.at ?? 0)+(front(bodies,x,y) ?? h.z ?? 0)+p.w*.1])
      const long = []; pull.forEach((q, i) => { if (i) { const o = pull[i-1], n = Math.ceil(Math.hypot(q[0]-o[0],q[1]-o[1])/5); for (let k = 1; k<n; k++) { const x = o[0]+(q[0]-o[0])*k/n, y = o[1]+(q[1]-o[1])*k/n; long.push([x,y,(h.at ?? 0)+(front(bodies,x,y) ?? h.z ?? 0)+p.w*.1]) } } long.push(q) })
      b = tube(pts.length>9 ? bend(long,2) : long,p.w/2*(h.wide ?? 1),c,{glow:h.glow ?? (bright && hidden>.7 ? .8 : 0),n:12,...round,crease:70})
    } else {
      as ??= hidden>.88 ? 'on' : p.kind==='round' ? 'round' : profile(pts) && w>t*.3 ? 'round' : 'thick'
      if (as==='on') {
        const z = (x, y) => (front(bodies,x,y) ?? front(bodies,mid[0]+(x-mid[0])*.8,mid[1]+(y-mid[1])*.8) ?? 0)
        const most = Math.max(...pts.map(([x,y]) => z(x,y)),z(...mid)), even = h.even ?? (w>9 || t>9 ? .0 : .6)
        if (w>7 || t>7) { const near = around(bodies,xs,ys), on = (x, y) => front(near,x,y) ?? front(near,mid[0]+(x-mid[0])*.8,mid[1]+(y-mid[1])*.8) ?? most; b = puff(pts,h.deep ?? 2.4,c,{cell:Math.max(.5,Math.max(w,t)/24),soft:.6,at:(x, y) => (h.even ? most : on(x,y))+(h.at ?? (bright ? .8 : .55)),glow:h.glow ?? (bright ? .6 : 0),rim:0}) }
        else b = plate(pts,h.deep ?? 2.2,c,{cut:.5,at:(x, y) => z(x,y)*(1-even)+most*even+(h.at ?? (bright ? 1.1 : .6)),glow:h.glow ?? (bright ? .85 : 0),line:0,rim:0})
      } else if (as==='round') {
        const side = p.kind==='round' ? null : profile(pts)
        b = p.kind==='round' ? shift(ball(p.rx,c,{...round,n:h.n ?? (p.rx>8 ? 36 : 18),rows:p.rx>8 ? 20 : 10,squash:p.ry/p.rx,deep:h.deep ?? .92,glow:h.glow ?? 0}),p.x-middle,floor-p.y,h.at ?? 0)
          : shift(lathe(steps(side),h.n ?? 36,c,{...h.n ? {line:0} : round,deep:h.deep ?? .86,turn:.5,glow:h.glow ?? 0}),0,0,h.at ?? 0)
      } else if (as==='flat') b = puff(pts,h.deep ?? 5,c,{at:h.at ?? 0,soft:2,glow:h.glow ?? 0})
      else b = puff(pts,h.deep ?? Math.max(4,Math.min(15,Math.min(w,t)*.75)),c,{at:h.at ?? 0,soft:h.soft ?? 1.1,glow:h.glow ?? 0})
    }
    if (h.way) b = move(b,h.way)
    bodies.push(b); names.push(`${at}:${p.kind}:${as ?? 'line'}`)
  })
  return Object.assign(bodies,{names})
}
export { mix }
