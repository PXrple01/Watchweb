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
// glow: 0 to 1, how much it shines by itself · line: the thin lines on edges that turn by more than crease degrees · rim: how thick its outline is, 1 is normal
export function solid(sides, color, {glow = 0, line = 1, rim = 1, smooth = false, crease = 41} = {}) {
  return {sides,color,glow,line,rim,smooth,crease}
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
export function lathe(profile, n, color, {deep = 1, turn = 0, ...more} = {}) {
  const ring = ([r,y]) => Array.from({length:n},(_, i) => { const a = (i+turn)/n*TAU; return [Math.sin(a)*r,y,Math.cos(a)*r*deep] })
  const rows = profile.map(ring), sides = []
  for (let k = 0; k+1<rows.length; k++) for (let i = 0; i<n; i++) {
    const j = (i+1)%n, side = [rows[k][i],rows[k][j],rows[k+1][j],rows[k+1][i]].filter((p, at, all) => size(sub(p,all[(at+1)%all.length]))>1e-5)
    if (side.length>2) sides.push(side)
  }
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
// A tube along points in space
export function tube(points, r, color, {n = 6, end = r, ...more} = {}) {
  const rows = points.map((p, i) => {
    const a = points[Math.max(0,i-1)], b = points[Math.min(points.length-1,i+1)], d = unit(sub(b,a)), up = Math.abs(d[1])<.9 ? [0,1,0] : [1,0,0], u = unit(cross(up,d)), v = cross(d,u), w = r+(end-r)*i/(points.length-1)
    return Array.from({length:n},(_, k) => { const t = k/n*TAU; return [0,1,2].map(q => p[q]+(u[q]*Math.cos(t)+v[q]*Math.sin(t))*w) })
  })
  const sides = []
  for (let k = 0; k+1<rows.length; k++) for (let i = 0; i<n; i++) { const j = (i+1)%n; sides.push([rows[k][i],rows[k][j],rows[k+1][j],rows[k+1][i]]) }
  sides.push([...rows[0]].reverse(),rows.at(-1))
  return solid(sides,color,{line:0,...more})
}
// A stone: a ball whose corners have been moved a little
export function rock(r, color, random, {n = 7, rows = 4, rough = .22, squash = .8, ...more} = {}) {
  const b = ball(r,color,{n,rows,squash,...more}), seen = new Map()
  return move(b,p => { const key = p.map(v => v.toFixed(2)).join(); if (!seen.has(key)) seen.set(key,1-rough/2+random()*rough); const k = seen.get(key); return [p[0]*k,p[1]*k,p[2]*k] })
}

// A cut stone of triangles, more lively than a ball: 20 of them, or 80 with fine
export function chunk(r, color, random, {rough = .2, squash = .8, fine = false, turn = random()*TAU, ...more} = {}) {
  const g = (1+Math.sqrt(5))/2, dots = [[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],[0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(unit)
  let sides = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]
  if (fine) {
    const mids = new Map(), mid = (a, b) => { const k = a<b ? a+'|'+b : b+'|'+a; if (!mids.has(k)) { mids.set(k,dots.length); dots.push(unit([0,1,2].map(i => dots[a][i]+dots[b][i]))) } return mids.get(k) }
    sides = sides.flatMap(([a,b,c]) => { const u = mid(a,b), v = mid(b,c), w = mid(c,a); return [[a,u,w],[b,v,u],[c,w,v],[u,v,w]] })
  }
  const all = dots.map(p => { const k = r*(1-rough/2+random()*rough); return [(p[0]*Math.cos(turn)+p[2]*Math.sin(turn))*k,p[1]*k*squash,(-p[0]*Math.sin(turn)+p[2]*Math.cos(turn))*k] })
  return solid(sides.map(s => s.map(i => all[i])),color,more)
}

// Everything as rows of numbers: place 3, normal 3, colour 4 (the last one is the glow), soft normal 3 and outline 1, and how far it is to the four closest edges with a line
export const stride = 18
export function bake(bodies) {
  const out = [], far = 99
  for (const {sides,color,glow,line,rim,smooth,crease = 41} of [bodies].flat(9)) {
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
        for (const k of [0,2,1]) out.push(...s[t[k]],...shade[t[k]],...c,glow,...soft.get(key(s[t[k]])),rim,...[0,1,2,3].map(e => near[e] ? near[e](s[t[k]]) : far))
      }
    })
  }
  return new Float32Array(out)
}
