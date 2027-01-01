// Builds bodies out of flat sides. Everything keeps two extra things next to its corners: a soft normal
// for the thick black line around it, and how far every corner is from the edges, for the thin lines inside.
export const TAU = Math.PI*2
const sub = (a, b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const size = a => Math.hypot(...a)
const unit = a => { const n = size(a) || 1; return [a[0]/n,a[1]/n,a[2]/n] }
export const rgb = c => [1,3,5].map(i => parseInt(c.slice(i,i+2),16)/255)
export const mix = (a, b, k) => '#'+[1,3,5].map(i => Math.round(parseInt(a.slice(i,i+2),16)*(1-k)+parseInt(b.slice(i,i+2),16)*k).toString(16).padStart(2,'0')).join('')

// Numbers that are always the same for the same seed
export function dice(seed = 1) {
  let n = seed*7919%2147483647 || 7
  return () => (n = (n*16807+11)%2147483647)/2147483647
}

// Makes triangles of a flat outline, also of one that is not round
export function ears(points) {
  const all = points.map((_, i) => i), out = [], area = points.reduce((n, [x,y], i) => { const [u,v] = points[(i+1)%points.length]; return n+x*v-u*y },0)
  if (area<0) all.reverse()
  const side = (a, b, c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  for (let guard = 0; all.length>3 && guard<2000; guard++) {
    let cut = false
    for (let i = 0; i<all.length; i++) {
      const [a,b,c] = [all[(i+all.length-1)%all.length],all[i],all[(i+1)%all.length]], [p,q,r] = [points[a],points[b],points[c]]
      if (side(p,q,r)<=1e-7) continue
      if (all.some(k => k!==a && k!==b && k!==c && side(p,q,points[k])>=0 && side(q,r,points[k])>=0 && side(r,p,points[k])>=0)) continue
      out.push([a,b,c]); all.splice(i,1); cut = true
      break
    }
    if (!cut) all.splice(0,1)
  }
  if (all.length===3) out.push(all)
  return area<0 ? out.map(t => [t[0],t[1],t[2]]) : out
}

// One body with one colour. sides: lists of corners, seen from outside against the clock.
// glow: 0 to 1, how much it shines by itself · line: the thin lines on edges that turn by more than crease degrees · rim: how thick its outline is, 1 is normal · gloss: 0 is matt like clay, 1 shines like metal
export function solid(sides, color, {glow = 0, line = 1, rim = 1, smooth = false, crease = 41, gloss = 0} = {}) {
  return {sides,color,glow,line,rim,smooth,crease,gloss}
}
export const turnX = (b, a) => move(b,([x,y,z]) => [x,y*Math.cos(a)-z*Math.sin(a),y*Math.sin(a)+z*Math.cos(a)])
export const turnY = (b, a) => move(b,([x,y,z]) => [x*Math.cos(a)+z*Math.sin(a),y,-x*Math.sin(a)+z*Math.cos(a)])
export const turnZ = (b, a) => move(b,([x,y,z]) => [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),z])
export const shift = (b, x, y, z) => move(b,p => [p[0]+x,p[1]+y,p[2]+z])
export const stretch = (b, x, y = x, z = x) => { const out = move(b,p => [p[0]*x,p[1]*y,p[2]*z]); return x*y*z<0 ? flip(out) : out }
const flip = b => Array.isArray(b) ? b.map(flip) : {...b,sides:b.sides.map(s => [...s].reverse())}
export const mirror = b => stretch(b,-1,1,1)
export const pair = b => [b,mirror(b)].flat()
export const move = (b, how) => Array.isArray(b) ? b.map(o => move(o,how)) : {...b,sides:b.sides.map(s => s.map(how))}

// Turns a line of points [radius, height] around the middle. tall: how deep it is compared to its width
export function lathe(profile, n, color, {deep = 1, turn = 0, hole = false, ...more} = {}) {
  if (hole) profile = [...profile,profile[0]] // a ring: the line goes back to its start
  const ring = ([r,y]) => Array.from({length:n},(_, i) => { const a = (i+turn)/n*TAU; return [Math.sin(a)*r,y,Math.cos(a)*r*deep] })
  const rows = profile.map(ring), sides = []
  for (let k = 0; k+1<rows.length; k++) for (let i = 0; i<n; i++) {
    const j = (i+1)%n, side = [rows[k][i],rows[k][j],rows[k+1][j],rows[k+1][i]].filter((p, at, all) => size(sub(p,all[(at+1)%all.length]))>1e-5)
    if (side.length>2) sides.push(side)
  }
  if (hole) return solid(sides,color,more)
  if (profile[0][0]>1e-4) sides.push([...rows[0]].reverse())
  if (profile.at(-1)[0]>1e-4) sides.push(rows.at(-1))
  return solid(sides,color,more)
}
export const cone = (r, h, n, color, more) => lathe([[r,0],[0,h]],n,color,more)
export const drum = (r, h, n, color, {cut = .12, top = r, ...more} = {}) => lathe([[r*(1-cut),0],[r,h*cut],[top,h*(1-cut)],[top*(1-cut),h]],n,color,more)
export const gem = (r, h, n, color, {low = .35, ...more} = {}) => lathe([[0,0],[r,h*low],[0,h]],n,color,more)
// A ball of flat sides
export function ball(r, color, {n = 10, rows = 6, squash = 1, ...more} = {}) {
  return lathe(Array.from({length:rows+1},(_, i) => { const a = i/rows*Math.PI; return [Math.sin(a)*r+(i%rows ? 0 : 0),-Math.cos(a)*r*squash] }),n,color,more)
}
export function box(w, h, d, color, {cut = Math.min(w,h,d)*.16, ...more} = {}) {
  const x = w/2, z = d/2, ring = (k, y) => [[-x+k,y,z-k*0],[x-k,y,z],[x,y,z-k],[x,y,-z+k],[x-k,y,-z],[-x+k,y,-z],[-x,y,-z+k],[-x,y,z-k]]
  const small = (y) => ring(cut,y).map(([a,b,c]) => [a*(1-cut/x),b,c*(1-cut/z)]), rows = [small(0),ring(cut,cut),ring(cut,h-cut),small(h)], sides = []
  for (let k = 0; k<3; k++) for (let i = 0; i<8; i++) { const j = (i+1)%8; sides.push([rows[k][i],rows[k][j],rows[k+1][j],rows[k+1][i]]) }
  sides.push([...rows[0]].reverse(),rows[3])
  return solid(sides,color,more)
}
// Shrinks an outline: every corner goes to the inside by k
export function inset(points, k) {
  const n = points.length, area = points.reduce((s, [x,y], i) => { const [u,v] = points[(i+1)%n]; return s+x*v-u*y },0), way = area>0 ? 1 : -1
  return points.map((p, i) => {
    const a = points[(i+n-1)%n], b = points[(i+1)%n], u = [p[0]-a[0],p[1]-a[1]], v = [b[0]-p[0],b[1]-p[1]], lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1
    const m = [(-u[1]/lu-v[1]/lv)*way,(u[0]/lu+v[0]/lv)*way], l = Math.hypot(...m) || 1, sharp = Math.min(2.2,2/l)
    return [p[0]+m[0]/l*k*sharp,p[1]+m[1]/l*k*sharp]
  })
}
// A flat outline (x, y) with some depth and cut edges. at: how far in front its middle is, also as a rule (x, y) => z
export function plate(points, depth, color, {cut = Math.min(depth*.4,2), at = 0, ...more} = {}) {
  const area = points.reduce((s, [x,y], i) => { const [u,v] = points[(i+1)%points.length]; return s+x*v-u*y },0)
  if (area<0) points = [...points].reverse()
  const small = cut>.01 ? inset(points,cut) : points, h = depth/2, n = points.length, z = typeof at==='function' ? at : () => at, tri = ears(small), sides = []
  const lay = (list, d) => list.map(([x,y]) => [x,y,z(x,y)+d]), front = lay(small,h), back = lay(small,-h), f = lay(points,h-cut*.8), b = lay(points,-h+cut*.8)
  const flat = typeof at!=='function' && convex(small)
  if (flat) sides.push(front,[...back].reverse())
  else for (const t of tri) sides.push(t.map(i => front[i]),[...t].reverse().map(i => back[i]))
  for (let i = 0; i<n; i++) { const j = (i+1)%n; sides.push([f[i],f[j],front[j],front[i]],[b[i],b[j],f[j],f[i]],[back[i],back[j],b[j],b[i]]) }
  return solid(sides,color,more)
}
const convex = p => p.every((b, i) => { const a = p[(i+p.length-1)%p.length], c = p[(i+1)%p.length]; return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])>=-1e-6 })
// Like a pillow: thick in the middle and thin at its edge, cut like a stone
export function pillow(points, depth, color, {top = .42, at = 0, back = 1, ...more} = {}) {
  const area = points.reduce((s, [x,y], i) => { const [u,v] = points[(i+1)%points.length]; return s+x*v-u*y },0)
  if (area<0) points = [...points].reverse()
  const n = points.length, mx = points.reduce((s, p) => s+p[0],0)/n, my = points.reduce((s, p) => s+p[1],0)/n, h = depth/2, sides = []
  const z = typeof at==='function' ? at(mx,my) : at
  const reach = Math.min(...points.map((p, i) => { const q = points[(i+1)%n], l = Math.hypot(q[0]-p[0],q[1]-p[1]) || 1; return Math.abs((q[0]-p[0])*(p[1]-my)-(p[0]-mx)*(q[1]-p[1]))/l }))
  const small = convex(points) ? points.map(([x,y]) => [mx+(x-mx)*top,my+(y-my)*top]) : inset(points,Math.max(.4,reach*.45)), tri = convex(small) ? null : ears(small)
  const f = small.map(([x,y]) => [x,y,z+h]), b = small.map(([x,y]) => [x,y,z-h*back]), m = points.map(([x,y]) => [x,y,z])
  if (tri) for (const t of tri) sides.push(t.map(i => f[i]),[...t].reverse().map(i => b[i]))
  else sides.push(f,[...b].reverse())
  for (let i = 0; i<n; i++) { const j = (i+1)%n; sides.push([m[i],m[j],f[j],f[i]],[b[i],b[j],m[j],m[i]]) }
  return solid(sides,color,more)
}
// A tube along points in space. r: how thick it is, also as a rule from 0 at the start to 1 at the end
export function tube(points, r, color, {n = 6, end = r, ...more} = {}) {
  let last
  const rows = points.map((p, i) => {
    const a = points[Math.max(0,i-1)], b = points[Math.min(points.length-1,i+1)], d = unit(sub(b,a)), up = last ?? (Math.abs(d[1])<.9 ? [0,1,0] : [1,0,0]), u = last ? unit(sub(last,d.map(q => q*(last[0]*d[0]+last[1]*d[1]+last[2]*d[2])))) : unit(cross(up,d)), v = cross(d,u), t = i/(points.length-1), w = typeof r==='function' ? r(t) : r+(end-r)*t
    last = u // so that it never twists
    return Array.from({length:n},(_, k) => { const t = k/n*TAU; return [0,1,2].map(q => p[q]+(u[q]*Math.cos(t)+v[q]*Math.sin(t))*w) })
  })
  const sides = []
  for (let k = 0; k+1<rows.length; k++) for (let i = 0; i<n; i++) { const j = (i+1)%n; sides.push([rows[k][i],rows[k][j],rows[k+1][j],rows[k+1][i]]) }
  sides.push([...rows[0]].reverse(),rows.at(-1))
  return solid(sides,color,{line:0,...more})
}
// Takes the sharp corners off a line, like a thumb on clay. r: how much
export function soften(points, r, closed = true) {
  const n = points.length, out = []
  points.forEach((p, i) => {
    if (!closed && (i===0 || i===n-1)) return out.push(p)
    const a = points[(i+n-1)%n], b = points[(i+1)%n], u = p.map((v, q) => a[q]-v), v = p.map((w, q) => b[q]-w), lu = Math.hypot(...u) || 1, lv = Math.hypot(...v) || 1, turn = u.reduce((s, w, q) => s+w*v[q],0)/lu/lv
    if (turn<-.93) return out.push(p) // nearly straight
    const k = Math.min(r,lu*.42,lv*.42), from = p.map((w, q) => w+u[q]/lu*k), to = p.map((w, q) => w+v[q]/lv*k)
    for (let j = 0; j<=4; j++) { const t = j/4; out.push(p.map((w, q) => (1-t)*(1-t)*from[q]+2*t*(1-t)*w+t*t*to[q])) }
  })
  return out
}
// A flat piece of clay with a round edge all around. It may have any form.
export function dough(points, depth, color, {at = 0, rings = 4, soft = 1.2, ...more} = {}) {
  points = soften(points,soft)
  const area = points.reduce((s, [x,y], i) => { const [u,v] = points[(i+1)%points.length]; return s+x*v-u*y },0), long = points.reduce((s, p, i) => s+Math.hypot(p[0]-points[(i+1)%points.length][0],p[1]-points[(i+1)%points.length][1]),0)
  if (area<0) points = [...points].reverse()
  const n = points.length, deep = Math.min(depth*.8,Math.abs(area)/long*1.15), z = typeof at==='function' ? at : () => at, sides = []
  // How far every corner may go to the inside. In thin places that is not much, or both sides would meet.
  const way = inset(points,1).map(([x,y], i) => { const v = [x-points[i][0],y-points[i][1]], l = Math.hypot(...v) || 1; return [v[0]/l,v[1]/l] })
  let room = points.map((p, i) => {
    let best = 1e9
    for (let k = 0; k<n; k++) {
      if (k===i || (k+1)%n===i) continue
      const a = points[k], b = points[(k+1)%n], e = [b[0]-a[0],b[1]-a[1]], d = way[i], c = d[0]*e[1]-d[1]*e[0]
      if (Math.abs(c)<1e-9) continue
      const t = ((a[0]-p[0])*e[1]-(a[1]-p[1])*e[0])/c, u = ((a[0]-p[0])*d[1]-(a[1]-p[1])*d[0])/c
      if (t>.05 && u>=0 && u<=1 && t<best) best = t
    }
    return Math.min(deep,best*.4)
  })
  for (let k = 0; k<3; k++) room = room.map((r, i) => Math.min(r,(room[(i+1)%n]+r+room[(i+n-1)%n])/3+.05))
  const ring = Array.from({length:rings+1},(_, k) => { const a = k/rings*TAU/4*.92, m = 1-Math.cos(a); return [points.map((p, i) => [p[0]+way[i][0]*room[i]*m,p[1]+way[i][1]*room[i]*m]),Math.sin(a)*depth/2] })
  const lay = ([p, h], way) => p.map(([x,y]) => [x,y,z(x,y)+way*h])
  for (let k = 0; k<rings; k++) { const [f,g,b,c] = [lay(ring[k],1),lay(ring[k+1],1),lay(ring[k],-1),lay(ring[k+1],-1)]; for (let i = 0; i<n; i++) { const j = (i+1)%n; sides.push([f[i],f[j],g[j],g[i]],[c[i],c[j],b[j],b[i]]) } }
  const f = lay(ring[rings],1), b = lay(ring[rings],-1)
  for (const t of ears(ring[rings][0])) sides.push(t.map(i => f[i]),[...t].reverse().map(i => b[i]))
  return solid(sides,color,{smooth:true,line:0,crease:75,...more})
}
// A line filled up like clay: thick in the middle, thin at every tip, round everywhere. at: where its middle lies, also as a rule (x, y) => z
export function puff(points, depth, color, {at = 0, soft = 1.2, cell, ...more} = {}) {
  points = soften(points,soft)
  const n = points.length, xs = points.map(p => p[0]), ys = points.map(p => p[1]), low = [Math.min(...xs),Math.min(...ys)], w = Math.max(...xs)-low[0], h = Math.max(...ys)-low[1], c = cell ?? Math.max(.5,Math.max(w,h)/28)
  const nx = Math.ceil(w/c)+3, ny = Math.ceil(h/c)+3, x = i => low[0]+(i-1)*c, y = j => low[1]+(j-1)*c
  // How far every place is from the line: more than 0 is inside
  const far = Array.from({length:nx*ny},(_, k) => {
    const px = x(k%nx), py = y(Math.floor(k/nx))
    let best = 1e9, yes = false
    for (let i = 0, j = n-1; i<n; j = i++) {
      const [ax,ay] = points[j], [bx,by] = points[i], ux = bx-ax, uy = by-ay, t = Math.max(0,Math.min(1,((px-ax)*ux+(py-ay)*uy)/(ux*ux+uy*uy || 1)))
      best = Math.min(best,Math.hypot(px-ax-ux*t,py-ay-uy*t))
      if ((by>py)!==(ay>py) && px<(ax-bx)*(py-by)/(ay-by)+bx) yes = !yes
    }
    return yes ? best : -best
  })
  const most = Math.max(...far), round = Math.min(most,depth*.8), tall = Math.min(depth/2,most*1.05), nz = Math.ceil(tall/c)*2+3, z = k => (k-(nz-1)/2)*c
  const up = far.map(d => d<=0 ? d*2 : tall*Math.sqrt(1-(1-Math.min(1,d/round))**2)), value = (i, j, k) => up[i+j*nx]-Math.abs(z(k))
  const corner = new Map(), sides = [], id = (i, j, k) => i+nx*(j+ny*k), spots = []
  for (let k = 0; k+1<nz; k++) for (let j = 0; j+1<ny; j++) for (let i = 0; i+1<nx; i++) {
    const v = Array.from({length:8},(_, q) => value(i+(q&1),j+(q>>1&1),k+(q>>2))), m = [0,0,0]
    let cuts = 0
    for (let q = 0; q<8; q++) for (const b of [1,2,4]) { if (q&b) continue; const f = v[q], g = v[q|b]; if (f>0===g>0) continue; const t = f/(f-g), e = [q&1,q>>1&1,q>>2]; e[b>>1] += t; for (let a = 0; a<3; a++) m[a] += e[a]; cuts++ }
    if (cuts) { corner.set(id(i,j,k),spots.length); spots.push([x(i)+m[0]/cuts*c,y(j)+m[1]/cuts*c,z(k)+m[2]/cuts*c]) }
  }
  const lift = typeof at==='function' ? at : () => at, loops = []
  for (let k = 1; k+1<nz; k++) for (let j = 1; j+1<ny; j++) for (let i = 1; i+1<nx; i++) {
    const v = value(i,j,k)
    for (const [d,e,f] of [[[1,0,0],[0,1,0],[0,0,1]],[[0,1,0],[0,0,1],[1,0,0]],[[0,0,1],[1,0,0],[0,1,0]]]) {
      const g = value(i+d[0],j+d[1],k+d[2])
      if (v>0===g>0) continue
      const q = [[0,0],[1,0],[1,1],[0,1]].map(([a,b]) => corner.get(id(i-a*e[0]-b*f[0],j-a*e[1]-b*f[1],k-a*e[2]-b*f[2])))
      if (q.every(o => o!==undefined)) loops.push(v>0 ? q : q.reverse())
    }
  }
  // Two times everything goes a little to the middle of its neighbours, like stroking over it with a finger
  const near = spots.map(() => new Set())
  for (const q of loops) q.forEach((o, i) => { near[o].add(q[(i+1)%4]); near[q[(i+1)%4]].add(o) })
  let now = spots
  for (let i = 0; i<2; i++) now = now.map((p, o) => { const m = [0,0,0]; for (const k of near[o]) for (let q = 0; q<3; q++) m[q] += now[k][q]; return p.map((v, q) => v*.45+m[q]/(near[o].size || 1)*.55) })
  const put = now.map(([a,b,d]) => [a,b,d+lift(a,b)])
  for (const q of loops) sides.push(q.map(o => put[o]))
  return solid(sides,color,{smooth:true,line:0,crease:180,...more})
}
// A soft line through all points. closed: it goes back to its start
export function bend(points, steps = 5, closed = false) {
  const n = points.length, out = [], p = i => closed ? points[(i+n)%n] : points[Math.max(0,Math.min(n-1,i))]
  for (let i = 0; i<(closed ? n : n-1); i++) for (let k = 0; k<steps; k++) { const t = k/steps, [a,b,c,d] = [p(i-1),p(i),p(i+1),p(i+2)]; out.push(b.map((_, q) => .5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t))) }
  return closed ? out : [...out,points.at(-1)]
}
// Like a cushion: a closed line that is round to the front and to the back
export function bun(points, depth, color, {rings = 4, at = 0, ...more} = {}) {
  const area = points.reduce((s, [x,y], i) => { const [u,v] = points[(i+1)%points.length]; return s+x*v-u*y },0)
  if (area<0) points = [...points].reverse()
  const n = points.length, mx = points.reduce((s, q) => s+q[0],0)/n, my = points.reduce((s, q) => s+q[1],0)/n, sides = []
  const ring = (k, way) => { const a = k/rings*TAU/4*.94; return points.map(([x,y]) => [mx+(x-mx)*Math.cos(a),my+(y-my)*Math.cos(a),at+way*Math.sin(a)*depth/2]) }
  for (let k = 0; k<rings; k++) { const [f,g,b,c] = [ring(k,1),ring(k+1,1),ring(k,-1),ring(k+1,-1)]; for (let i = 0; i<n; i++) { const j = (i+1)%n; sides.push([f[i],f[j],g[j],g[i]],[c[i],c[j],b[j],b[i]]) } }
  sides.push(ring(rings,1),[...ring(rings,-1)].reverse())
  return solid(sides,color,{smooth:true,line:0,crease:70,...more})
}
// A stone: a ball whose corners have been moved a little
export function rock(r, color, random, {n = 7, rows = 4, rough = .22, squash = .8, ...more} = {}) {
  if (more.crease===undefined) return chunk(r,color,random,{rough,squash,turn:0,...more,smooth:true,small:r<.3})
  const b = ball(r,color,{n,rows,squash,...more}), seen = new Map()
  return move(b,p => { const key = p.map(v => v.toFixed(2)).join(); if (!seen.has(key)) seen.set(key,1-rough/2+random()*rough); const k = seen.get(key); return [p[0]*k,p[1]*k,p[2]*k] })
}

// A cut stone of triangles, more lively than a ball: 20 of them, or 80 with fine
export function chunk(r, color, random, {rough = .2, squash = .8, fine = false, turn = random()*TAU, ...more} = {}) {
  if (more.smooth) { // clay: a round lump with soft bumps
    const a = Array.from({length:4},() => [random()*TAU,random()*TAU,random()*TAU,1.2+random()*1.5]), b = ball(1,color,{n:fine ? 26 : more.small ? 10 : 18,rows:fine ? 13 : more.small ? 6 : 10,crease:180,line:0,...more})
    return move(b,([x,y,z]) => { const k = r*(1+rough*.55*(Math.sin(x*a[0][3]*2+a[0][0])*Math.cos(z*a[1][3]*2+a[1][0])+.6*Math.sin(y*a[2][3]*2+x*2+a[2][1])*Math.cos(z*2.6+a[3][2]))); return [x*k,y*k*squash,z*k] })
  }
  const g = (1+Math.sqrt(5))/2, dots = [[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(unit)
  let sides = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]
  if (fine) {
    const mids = new Map(), mid = (a, b) => { const k = a<b ? a+'|'+b : b+'|'+a; if (!mids.has(k)) { mids.set(k,dots.length); dots.push(unit([0,1,2].map(i => dots[a][i]+dots[b][i]))) } return mids.get(k) }
    sides = sides.flatMap(([a,b,c]) => { const u = mid(a,b), v = mid(b,c), w = mid(c,a); return [[a,u,w],[b,v,u],[c,w,v],[u,v,w]] })
  }
  const all = dots.map(p => { const k = r*(1-rough/2+random()*rough); return [(p[0]*Math.cos(turn)+p[2]*Math.sin(turn))*k,p[1]*k*squash,(-p[0]*Math.sin(turn)+p[2]*Math.cos(turn))*k] })
  return solid(sides.map(s => s.map(i => all[i])),color,more)
}

// Everything as rows of numbers: place 3, normal 3, colour 4 (the last one is the glow), soft normal 3 and outline 1, how far it is to the four closest edges with a line, and how much it shines
export const stride = 19
export function bake(bodies) {
  const out = [], far = 99
  for (const {sides,color,glow,line,rim,smooth,crease = 41,gloss = 0} of [bodies].flat(9)) {
    const around = new Map(), key = p => p.map(v => Math.round(v*50)).join(), limit = Math.cos(crease*Math.PI/180), dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
    const normals = sides.map(s => unit(s.reduce((n, p, i) => { const q = s[(i+1)%s.length], c = cross(p,q); return [n[0]+c[0],n[1]+c[1],n[2]+c[2]] },[0,0,0])))
    sides.forEach((s, at) => s.forEach((p, i) => {
      const a = sub(s[(i+1)%s.length],p), b = sub(s[(i+s.length-1)%s.length],p), w = Math.acos(Math.max(-1,Math.min(1,dot(a,b)/(size(a)*size(b) || 1)))), k = key(p)
      if (!around.has(k)) around.set(k,[])
      around.get(k).push([at,w])
    }))
    const sum = (list, n = [0,0,0]) => { for (const [at,w] of list) for (let i = 0; i<3; i++) n[i] += normals[at][i]*w; return unit(n) }
    const soft = new Map([...around].map(([k,list]) => [k,sum(list)])) // for the thick line: all sides together
    // An edge gets a line if both sides next to it turn away from each other
    const next = new Map(), edge = (a, b) => { const [p,q] = [key(a),key(b)]; return p<q ? p+'|'+q : q+'|'+p }
    sides.forEach((s, at) => s.forEach((p, i) => { const e = edge(p,s[(i+1)%s.length]); next.set(e,[...next.get(e) ?? [],at]) }))
    const sharp = (a, b) => { const [m,n] = next.get(edge(a,b)) ?? []; return line>0 && (n===undefined || dot(normals[m],normals[n])<limit) }
    const c = typeof color==='string' ? rgb(color) : color
    sides.forEach((s, at) => {
      const normal = normals[at], lines = s.map((p, i) => [p,s[(i+1)%s.length]]).filter(([a,b]) => sharp(a,b)).map(([a,b]) => { const d = unit(sub(b,a)), up = cross(normal,d); return p => Math.max(0,dot(sub(p,a),up))/line })
      const shade = s.map(p => smooth ? sum(around.get(key(p)).filter(([k]) => dot(normals[k],normal)>=limit)) : normal)
      for (let i = 1; i+1<s.length; i++) {
        const t = [0,i,i+1], area = size(cross(sub(s[i],s[0]),sub(s[i+1],s[0])))
        if (area<1e-6) continue
        const near = lines.length>4 ? [...lines].map(f => [f,Math.min(...t.map(k => f(s[k])))+t.reduce((n, k) => n+f(s[k]),0)*.1]).sort((a, b) => a[1]-b[1]).slice(0,4).map(([f]) => f) : lines
        // The renderer wants the corners the other way round
        for (const k of [0,2,1]) out.push(...s[t[k]],...shade[t[k]],...c,glow,...soft.get(key(s[t[k]])),rim,...[0,1,2,3].map(e => near[e] ? near[e](s[t[k]]) : far),gloss)
      }
    })
  }
  return new Float32Array(out)
}
