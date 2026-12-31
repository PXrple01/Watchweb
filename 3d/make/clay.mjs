// Everything in the game is made of clay: no sharp edge, no crease, a few soft bumps and dents as if made by hand.
// A body from kit.mjs only says roughly what a part looks like. knead() puts it into a grid that knows for every
// place how far it is from the surface, strokes over that until all edges are round, and takes a new skin from it.
import { TAU } from './kit.mjs'

// --- Bumps: the same place always has the same one, so a belt follows the belly below it ---
const hash = (x, y, z) => { let n = Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177)|0; n = Math.imul(n^n>>>13,1274126177); return ((n^n>>>16)>>>0)/4294967295 }
const ease = t => t*t*t*(t*(t*6-15)+10)
function cloud(x, y, z) { // -1 to 1, soft
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x-i), v = ease(y-j), w = ease(z-k)
  let out = 0
  for (let c = 0; c<8; c++) out += hash(i+(c&1),j+(c>>1&1),k+(c>>2))*(c&1 ? u : 1-u)*(c&2 ? v : 1-v)*(c&4 ? w : 1-w)
  return out*2-1
}
// How much the surface goes in (more than 0) at a place. s: how large the bumps are, much: how high
const press = (x, y, z, s, much) => much*(cloud(x/s+7.3,y/s+1.7,z/s+4.1)*.8+cloud(x/s*2.3+31,y/s*2.3,z/s*2.3+9)*.32+Math.max(0,cloud(x/s*1.3+77,y/s*1.3+5,z/s*1.3+13)-.42)*2.4)

// --- From a grid to a skin. value(i, j, k) > 0 is inside. Answers with points, normals and triangles ---
export function skin(value, [nx,ny,nz], low, c) {
  const at = (i, j, k) => value[i+nx*(j+ny*k)], id = new Int32Array(nx*ny*nz).fill(-1), points = []
  for (let k = 0; k+1<nz; k++) for (let j = 0; j+1<ny; j++) for (let i = 0; i+1<nx; i++) {
    const o = i+nx*(j+ny*k), v0 = value[o]>0, v = [v0,value[o+1]>0,value[o+nx]>0,value[o+nx+1]>0,value[o+nx*ny]>0,value[o+nx*ny+1]>0,value[o+nx*ny+nx]>0,value[o+nx*ny+nx+1]>0]
    if (v.every(b => b===v0)) continue
    let x = 0, y = 0, z = 0, cuts = 0
    for (let q = 0; q<8; q++) for (const b of [1,2,4]) {
      if (q&b || v[q]===v[q|b]) continue
      const f = at(i+(q&1),j+(q>>1&1),k+(q>>2)), g = at(i+(q&1)+(b===1),j+(q>>1&1)+(b===2),k+(q>>2)+(b===4)), t = f/(f-g)
      x += (q&1)+(b===1)*t; y += (q>>1&1)+(b===2)*t; z += (q>>2)+(b===4)*t; cuts++
    }
    id[o] = points.length/3
    points.push(i+x/cuts,j+y/cuts,k+z/cuts)
  }
  const sample = (x, y, z) => {
    x = Math.max(0,Math.min(nx-1.001,x)); y = Math.max(0,Math.min(ny-1.001,y)); z = Math.max(0,Math.min(nz-1.001,z))
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x-i, v = y-j, w = z-k, o = i+nx*(j+ny*k), p = nx, q = nx*ny
    return ((value[o]*(1-u)+value[o+1]*u)*(1-v)+(value[o+p]*(1-u)+value[o+p+1]*u)*v)*(1-w)+((value[o+q]*(1-u)+value[o+q+1]*u)*(1-v)+(value[o+q+p]*(1-u)+value[o+q+p+1]*u)*v)*w
  }
  const n = points.length/3, pos = new Float32Array(n*3), nor = new Float32Array(n*3), index = []
  for (let a = 0; a<n; a++) {
    let p = [points[a*3],points[a*3+1],points[a*3+2]], g
    for (let round = 0; round<3; round++) { // exactly onto the surface
      g = [0,1,2].map(q => { const e = [0,0,0]; e[q] = .7; return (sample(p[0]+e[0],p[1]+e[1],p[2]+e[2])-sample(p[0]-e[0],p[1]-e[1],p[2]-e[2]))/1.4 })
      const l = g[0]**2+g[1]**2+g[2]**2 || 1, s = Math.max(-.4,Math.min(.4,sample(...p)/Math.sqrt(l)))/Math.sqrt(l)
      if (round<2) p = p.map((v, q) => v-g[q]*s)
    }
    const l = Math.hypot(...g) || 1
    for (let q = 0; q<3; q++) { pos[a*3+q] = low[q]+p[q]*c; nor[a*3+q] = -g[q]/l }
  }
  const steps = [1,nx,nx*ny]
  for (let k = 1; k+1<nz; k++) for (let j = 1; j+1<ny; j++) for (let i = 1; i+1<nx; i++) {
    const o = i+nx*(j+ny*k), on = value[o]>0
    for (let d = 0; d<3; d++) {
      if (on===value[o+steps[d]]>0) continue
      const e = steps[(d+1)%3], f = steps[(d+2)%3], q = [id[o],id[o-e],id[o-e-f],id[o-f]]
      if (q.includes(-1)) continue
      if (!on) q.reverse()
      index.push(q[0],q[1],q[2],q[0],q[2],q[3])
    }
  }
  return {pos,nor,index}
}

// Strokes over the grid. s: how far, in cells
function stroke(grid, [nx,ny,nz], s) {
  if (s<.25) return grid
  const r = Math.ceil(s*2.4), w = Array.from({length:r+1},(_, i) => Math.exp(-i*i/(2*s*s))), sum = w[0]+2*w.slice(1).reduce((a, b) => a+b,0), n = [nx,ny,nz], step = [1,nx,nx*ny]
  let from = grid, to = new Float32Array(grid.length)
  for (let d = 0; d<3; d++) {
    const m = n[d], t = step[d], row = new Float32Array(m), a = n[(d+1)%3], b = n[(d+2)%3], ta = step[(d+1)%3], tb = step[(d+2)%3]
    for (let q = 0; q<b; q++) for (let p = 0; p<a; p++) {
      const o = p*ta+q*tb
      for (let i = 0; i<m; i++) row[i] = from[o+i*t]
      for (let i = 0; i<m; i++) { let v = row[i]*w[0]; for (let k = 1; k<=r; k++) v += w[k]*(row[i-k<0 ? 0 : i-k]+row[i+k>=m ? m-1 : i+k]); to[o+i*t] = v/sum }
    }
    [from,to] = [to,from===grid ? new Float32Array(grid.length) : from]
  }
  return from
}

// How far a place is from a triangle, squared
function away(px, py, pz, t, o) {
  const ax = t[o], ay = t[o+1], az = t[o+2], abx = t[o+3]-ax, aby = t[o+4]-ay, abz = t[o+5]-az, acx = t[o+6]-ax, acy = t[o+7]-ay, acz = t[o+8]-az
  let x = px-ax, y = py-ay, z = pz-az
  const d1 = abx*x+aby*y+abz*z, d2 = acx*x+acy*y+acz*z
  if (d1<=0 && d2<=0) return x*x+y*y+z*z
  const bx = x-abx, by = y-aby, bz = z-abz, d3 = abx*bx+aby*by+abz*bz, d4 = acx*bx+acy*by+acz*bz
  if (d3>=0 && d4<=d3) return bx*bx+by*by+bz*bz
  const vc = d1*d4-d3*d2
  if (vc<=0 && d1>=0 && d3<=0) { const v = d1/(d1-d3); x -= abx*v; y -= aby*v; z -= abz*v; return x*x+y*y+z*z }
  const cx = x-acx, cy = y-acy, cz = z-acz, d5 = abx*cx+aby*cy+abz*cz, d6 = acx*cx+acy*cy+acz*cz
  if (d6>=0 && d5<=d6) return cx*cx+cy*cy+cz*cz
  const vb = d5*d2-d1*d6
  if (vb<=0 && d2>=0 && d6<=0) { const w = d2/(d2-d6); x -= acx*w; y -= acy*w; z -= acz*w; return x*x+y*y+z*z }
  const va = d3*d6-d5*d4
  if (va<=0 && d4-d3>=0 && d5-d6>=0) { const w = (d4-d3)/(d4-d3+d5-d6); x = bx-(acx-abx)*w; y = by-(acy-aby)*w; z = bz-(acz-abz)*w; return x*x+y*y+z*z }
  const k = 1/(va+vb+vc), v = vb*k, w = vc*k
  x -= abx*v+acx*w; y -= aby*v+acy*w; z -= abz*v+acz*w
  return x*x+y*y+z*z
}

const triangles = sides => { const out = []; for (const s of sides) for (let i = 1; i+1<s.length; i++) out.push(...s[0],...s[i],...s[i+1]); return new Float64Array(out) }
const cross3 = (t, o) => { const a = t[o+3]-t[o], b = t[o+4]-t[o+1], c = t[o+5]-t[o+2], d = t[o+6]-t[o], e = t[o+7]-t[o+1], f = t[o+8]-t[o+2]; return [b*f-c*e,c*d-a*f,a*e-b*d] }

// body: from kit.mjs · unit: how long one point of the drawings is here · round: how round edges may get at most
// bump, wave: how high and how wide the bumps are · most: how many corners a part may have
export function knead(body, {unit = 1, round = 1.6, bump = .2, wave = 9, most = 2600, rows = 30} = {}) {
  if (body.mesh) return body
  if (body.raw) return smooth(body)
  const t = triangles(body.sides), low = [1e9,1e9,1e9], high = [-1e9,-1e9,-1e9]
  let area = 0, volume = 0
  for (let o = 0; o<t.length; o += 9) {
    const n = cross3(t,o)
    area += Math.hypot(...n)/2; volume += (t[o]*n[0]+t[o+1]*n[1]+t[o+2]*n[2])/6
    for (let q = 0; q<9; q++) { const v = t[o+q]; if (v<low[q%3]) low[q%3] = v; if (v>high[q%3]) high[q%3] = v }
  }
  const long = Math.max(...high.map((v, q) => v-low[q])), thick = 2*Math.abs(volume)/area // of a plate it is how thick it is
  if (thick<.45*unit && !body.soft) return smooth(body) // strings
  // Thin parts need smaller cells, or there would be holes in them
  const c = Math.max(Math.min(long/rows,thick*.5),Math.sqrt(area/most/(thick<long*.12 ? 2.6 : 1))), s = Math.min((body.soft ?? .3)*thick,round*unit), band = 3+Math.ceil(s/c*1.2), rim = band+1
  if (c>thick*.8) return smooth(body)
  const from = low.map(v => v-rim*c), n = high.map((v, q) => Math.ceil((v-low[q])/c)+2*rim+1), [nx,ny,nz] = n, far = band*c, grid = new Float32Array(nx*ny*nz).fill(far*far)
  for (let o = 0; o<t.length; o += 9) {
    const a = [0,0,0], b = [0,0,0]
    for (let q = 0; q<3; q++) { a[q] = Math.max(0,Math.floor((Math.min(t[o+q],t[o+3+q],t[o+6+q])-far-from[q])/c)); b[q] = Math.min(n[q]-1,Math.ceil((Math.max(t[o+q],t[o+3+q],t[o+6+q])+far-from[q])/c)) }
    for (let k = a[2]; k<=b[2]; k++) for (let j = a[1]; j<=b[1]; j++) for (let i = a[0], p = i+nx*(j+ny*k); i<=b[0]; i++, p++) { const d = away(from[0]+i*c,from[1]+j*c,from[2]+k*c,t,o); if (d<grid[p]) grid[p] = d }
  }
  // Inside or outside: along all three ways we count how often the surface is crossed, and two of them have to agree
  const votes = new Uint8Array(grid.length), step = [1,nx,nx*ny]
  for (let d = 0; d<3; d++) {
    const u = (d+1)%3, v = (d+2)%3, rows = new Map()
    for (let o = 0; o<t.length; o += 9) {
      const P = [0,3,6].map(e => [(t[o+e+u]-from[u])/c+.00137,(t[o+e+v]-from[v])/c+.00071,(t[o+e+d]-from[d])/c]), [A,B,C] = P, turn = (B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])
      if (Math.abs(turn)<1e-12) continue
      for (let y = Math.max(0,Math.ceil(Math.min(A[1],B[1],C[1]))); y<=Math.min(n[v]-1,Math.max(A[1],B[1],C[1])); y++) for (let x = Math.max(0,Math.ceil(Math.min(A[0],B[0],C[0]))); x<=Math.min(n[u]-1,Math.max(A[0],B[0],C[0])); x++) {
        const w1 = ((x-A[0])*(C[1]-A[1])-(y-A[1])*(C[0]-A[0]))/turn, w2 = ((B[0]-A[0])*(y-A[1])-(B[1]-A[1])*(x-A[0]))/turn
        if (w1<0 || w2<0 || w1+w2>1) continue
        const key = x+n[u]*y
        if (!rows.has(key)) rows.set(key,[])
        rows.get(key).push([A[2]+(B[2]-A[2])*w1+(C[2]-A[2])*w2,Math.sign(turn)])
      }
    }
    for (const [key,cuts] of rows) {
      cuts.sort((a, b) => a[0]-b[0])
      const x = key%n[u], y = (key-x)/n[u], o = x*step[u]+y*step[v]
      let sum = 0
      cuts.forEach(([z,way], i) => { sum += way; if (sum && i+1<cuts.length) for (let k = Math.max(0,Math.ceil(z)); k<=Math.min(n[d]-1,cuts[i+1][0]); k++) votes[o+k*step[d]]++ })
    }
  }
  for (let i = 0; i<grid.length; i++) grid[i] = Math.sqrt(grid[i])*(votes[i]>1 ? 1 : -1)
  return finish(stroke(grid,n,s/c),n,from,c,body,bump*unit*Math.min(1,thick/(4*unit)),wave*unit)
}
function finish(grid, n, from, c, body, much, wave) {
  if (much>0) for (let k = 0, p = 0; k<n[2]; k++) for (let j = 0; j<n[1]; j++) for (let i = 0; i<n[0]; i++, p++) if (Math.abs(grid[p])<c*2.5+much*2) grid[p] -= press(from[0]+i*c,from[1]+j*c,from[2]+k*c,wave,much)
  return {...body,sides:undefined,mesh:skin(grid,n,from,c)}
}

// What is already fine enough only gets soft normals
export function smooth(body) {
  const at = new Map(), pos = [], nor = [], index = []
  const spot = p => { const k = p.map(v => Math.round(v*2000)).join(); if (!at.has(k)) { at.set(k,pos.length/3); pos.push(...p); nor.push(0,0,0) } return at.get(k) }
  for (const s of body.sides) for (let i = 1; i+1<s.length; i++) {
    const [a,b,c] = [spot(s[0]),spot(s[i]),spot(s[i+1])]
    if (a===b || b===c || a===c) continue
    const g = q => [pos[b*3+q]-pos[a*3+q],pos[c*3+q]-pos[a*3+q]], [x,y,z] = [g(0),g(1),g(2)], m = [y[0]*z[1]-z[0]*y[1],z[0]*x[1]-x[0]*z[1],x[0]*y[1]-y[0]*x[1]]
    for (const v of [a,b,c]) for (let q = 0; q<3; q++) nor[v*3+q] += m[q]
    index.push(a,b,c)
  }
  for (let i = 0; i<nor.length; i += 3) { const l = Math.hypot(nor[i],nor[i+1],nor[i+2]) || 1; for (let q = 0; q<3; q++) nor[i+q] /= l }
  return {...body,sides:undefined,mesh:{pos:new Float32Array(pos),nor:new Float32Array(nor),index}}
}

// --- Lumps: balls and rolls of clay pressed together. The land is made of them ---
// {at, r: one number or three, turn} a ball or a flat one · {at, to, r, end} a roll that may get thinner · cut: takes something away
export const ball3 = (x, y, z, r, more) => ({at:[x,y,z],r,...more})
export const roll = (at, to, r, end = r, more) => ({at,to,r,end,...more})
// blend: how far the lumps flow into each other · bump: how uneven it is, as a share of its size · cells: how fine along its longest side
export function lump(list, color, {blend = .2, bump = .03, wave = .45, cells = 20, seed = 1, glow = 0, gloss = 0, flat, rim = 1} = {}) {
  const low = [1e9,1e9,1e9], high = [-1e9,-1e9,-1e9]
  for (const o of list) if (!o.cut) for (const [p,r] of [[o.at,o.r],...o.to ? [[o.to,o.end]] : []]) { const big = Array.isArray(r) ? o.turn ? [Math.max(r[0],r[2]),r[1],Math.max(r[0],r[2])] : r : [r,r,r]; for (let q = 0; q<3; q++) { low[q] = Math.min(low[q],p[q]-big[q]); high[q] = Math.max(high[q],p[q]+big[q]) } }
  if (flat!==undefined) low[1] = Math.max(low[1],flat)
  const long = Math.max(...high.map((v, q) => v-low[q])), c = long/cells, much = long*bump, room = 2+Math.ceil((much*1.6+blend*.15)/c), from = low.map(v => v-room*c), n = high.map((v, q) => Math.ceil((v-low[q])/c)+2*room+1), grid = new Float32Array(n[0]*n[1]*n[2])
  const far = (o, x, y, z) => {
    x -= o.at[0]; y -= o.at[1]; z -= o.at[2]
    if (o.to) { const a = o.to[0]-o.at[0], b = o.to[1]-o.at[1], d = o.to[2]-o.at[2], t = Math.max(0,Math.min(1,(x*a+y*b+z*d)/(a*a+b*b+d*d))); return Math.hypot(x-a*t,y-b*t,z-d*t)-(o.r+(o.end-o.r)*t) }
    if (!Array.isArray(o.r)) return Math.hypot(x,y,z)-o.r
    if (o.turn) [x,z] = [x*Math.cos(o.turn)+z*Math.sin(o.turn),z*Math.cos(o.turn)-x*Math.sin(o.turn)]
    const [a,b,d] = o.r, k0 = Math.hypot(x/a,y/b,z/d), k1 = Math.hypot(x/a/a,y/b/b,z/d/d)
    return k1 ? k0*(k0-1)/k1 : -Math.min(a,b,d)
  }
  for (let k = 0, p = 0; k<n[2]; k++) for (let j = 0; j<n[1]; j++) for (let i = 0; i<n[0]; i++, p++) {
    const x = from[0]+i*c, y = from[1]+j*c, z = from[2]+k*c
    let d = 1e9
    for (const o of list) { const e = far(o,x,y,z), h = Math.max(0,blend-Math.abs(o.cut ? d+e : d-e))/(blend || 1); d = o.cut ? Math.max(d,-e)+h*h*blend/4 : Math.min(d,e)-h*h*blend/4 }
    if (flat!==undefined) { const e = flat-y, h = Math.max(0,blend-Math.abs(d-e))/(blend || 1); d = Math.max(d,e)+h*h*blend/4 }
    grid[p] = -d-press(x+seed*13.7,y,z-seed*5.3,long*wave,much)
  }
  const {pos,index} = skin(grid,n,from,c), at = i => [pos[i*3],pos[i*3+1],pos[i*3+2]], sides = []
  for (let i = 0; i<index.length; i += 6) sides.push([at(index[i]),at(index[i+1]),at(index[i+2]),at(index[i+5])])
  return {sides,color,glow,line:0,rim,smooth:true,crease:180,gloss,raw:true}
}
// A thick piece cut out of a slab, with holes, like a letter. rows: its outlines, holes run the other way round
// fat: how much thicker it gets than its outline
export function slab(rows, depth, color, {cells = 46, round = depth*.42, bump = .5, wave = 14, seed = 0, fat = 0, glow = 0, gloss = 0} = {}) {
  const all = rows.flat(), low = [0,1].map(q => Math.min(...all.map(p => p[q]))), high = [0,1].map(q => Math.max(...all.map(p => p[q]))), c = Math.max(high[0]-low[0],high[1]-low[1])/cells, rim = 4+Math.ceil(fat/c)
  const from = [low[0]-rim*c,low[1]-rim*c,-depth/2-rim*c], n = [high[0]-low[0],high[1]-low[1],depth].map(v => Math.ceil(v/c)+2*rim+1), grid = new Float32Array(n[0]*n[1]*n[2])
  for (let j = 0; j<n[1]; j++) for (let i = 0; i<n[0]; i++) {
    const px = from[0]+i*c, py = from[1]+j*c
    let best = 1e9, yes = false
    for (const row of rows) for (let a = 0, b = row.length-1; a<row.length; b = a++) {
      const [ax,ay] = row[b], [bx,by] = row[a], ux = bx-ax, uy = by-ay, t = Math.max(0,Math.min(1,((px-ax)*ux+(py-ay)*uy)/(ux*ux+uy*uy || 1)))
      best = Math.min(best,Math.hypot(px-ax-ux*t,py-ay-uy*t))
      if ((by>py)!==(ay>py) && px<(ax-bx)*(py-by)/(ay-by)+bx) yes = !yes
    }
    const d = (yes ? best : -best)+fat
    for (let k = 0; k<n[2]; k++) {
      const z = from[2]+k*c, e = depth/2-Math.abs(z), a = Math.max(0,round-d), b = Math.max(0,round-e), v = a && b ? round-Math.hypot(a,b) : Math.min(d,e)
      grid[i+n[0]*(j+n[1]*k)] = v-press(px+seed*31,py,z,wave,bump)
    }
  }
  return {color,glow,gloss,rim:1,line:0,smooth:true,crease:180,mesh:skin(grid,n,from,c)}
}
// A brick: a block with round edges, for walls with many of them
export function brick(w, h, d, color, {round = .3, n = 4, bump = 0, seed = 0, ...more} = {}) {
  const r = Math.min(w,h,d)*round, half = [w/2,h/2,d/2], sides = [], line = v => { const out = [-v]; for (let i = 1; i<=n/2; i++) out.push(-v+r*Math.sin(i/(n/2)*TAU/4)*.9); return [...out,...[...out].reverse().map(a => -a)] }
  const put = p => { const q = p.map((v, i) => Math.max(-half[i]+r,Math.min(half[i]-r,v))), e = p.map((v, i) => v-q[i]), l = Math.hypot(...e) || 1, k = bump ? bump*cloud(p[0]/.5+seed,p[1]/.5,p[2]/.5) : 0; return [q[0]+e[0]/l*(r+k),q[1]+e[1]/l*(r+k)+h/2,q[2]+e[2]/l*(r+k)] }
  for (const [u,v,o] of [[0,1,2],[1,2,0],[2,0,1]]) for (const s of [1,-1]) {
    const a = line(half[u]), b = line(half[v]), at = (i, j) => { const p = [0,0,0]; p[u] = a[i]; p[v] = b[j]; p[o] = s*half[o]; return put(p) }
    for (let i = 0; i+1<a.length; i++) for (let j = 0; j+1<b.length; j++) { const q = [at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)]; sides.push(s>0 ? q : q.reverse()) }
  }
  return {sides,color,glow:0,line:0,rim:1,smooth:true,crease:180,gloss:0,raw:true,...more}
}
