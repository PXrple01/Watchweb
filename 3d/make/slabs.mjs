// The floor of the field as a real body: every slab has a round edge, the joints and all that is carved go down into the stone.
// It is cut like this: a net of small squares where something is carved, then along every edge, and at last all corners go that nobody would miss.
import { signs } from './floors.mjs'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'

const clamp = (v, a = 0, b = 1) => Math.max(a,Math.min(b,v)), TAU = Math.PI*2, FRAME = .86
const luck = (x, y) => { const s = Math.sin(x*127.1+y*311.7)*43758.5453; return s-Math.floor(s) }
const wave = (x, y, k) => Math.sin(x*1.9+k)*Math.sin(y*2.3+k*1.7)*.6+Math.sin(x*4.7+y*3.1+k*2.3)*.4 // edges that no machine has cut
// How high it is, by how far it is from an edge: [distance, height]. From the flat top over the round edge down to the ground
const JOINT = [[.11,0],[.072,-.009],[.036,-.034],[.014,-.068],[-.018,-.2]], CUT = [[-.03,0],[-.01,-.008],[.004,-.028],[.03,-.105],[.22,-.135]]
const DEEP = .2
const along = rows => {
  const up = rows[0][0]<rows.at(-1)[0] ? 1 : -1, tilt = rows.slice(1).map((r, i) => (r[1]-rows[i][1])/(r[0]-rows[i][0]))
  const band = d => { let i = 0; while (i<rows.length && (d-rows[i][0])*up>=0) i++; return i } // 0 is before the first, rows.length behind the last
  const high = d => { const i = band(d); return i===0 ? rows[0][1] : i===rows.length ? rows.at(-1)[1] : rows[i-1][1]+(d-rows[i-1][0])*tilt[i-1] }
  // Round where two parts of the edge meet, sharp only where the wall meets the ground
  const lean = (d, i, sharp) => { if (i===0 || i===rows.length) return 0; const a = i===1 ? 0 : i===sharp ? tilt[i-1] : (tilt[i-2]+tilt[i-1])/2, b = i>=sharp-1 ? tilt[i-1] : (tilt[i-1]+tilt[i])/2, k = clamp((d-rows[i-1][0])/(rows[i][0]-rows[i-1][0])); return a+(b-a)*k }
  return {rows,band,high,lean}
}
const joint = along(JOINT), cut = along(CUT)

function plan(id, hx, hz) {
  const salt = Object.keys(signs).indexOf(id)*13+5, big = Math.min(hx,hz)*.62, carved = signs[id]
  const inner = [hx-FRAME,hz-FRAME], count = [Math.floor(inner[0]*2/1.95),Math.floor(inner[1]*2/1.34)], one = [inner[0]*2/count[0],inner[1]*2/count[1]]
  const end = (i, row) => i+(i<.5 || i>count[0]-.5 ? 0 : (luck(i*1.7+3,row*2.3+salt)-.5)*.3)
  const stones = new Map()
  const stone = (a, b) => { const k = a+':'+b; if (!stones.has(k)) { const n = stones.size+1, r = (q) => luck(a*3.1+q,b*2.7+q*1.3+salt); stones.set(k,{n,own:r(3),other:r(11),low:r(5)*.022,tx:(r(7)-.5)*.014,tz:(r(8)-.5)*.014,crack:null,r}) } return stones.get(k) }
  // Which stone it is and how far inside it
  const at = (x, z) => {
    const tx = hx-Math.abs(x), tz = hz-Math.abs(z), framed = Math.min(tx,tz)<FRAME
    const qx = x+wave(x,z,salt)*.016, qz = z+wave(z,x,salt+4)*.016
    let fx, fz, sx, sz, who
    if (framed) {
      const side = tx<tz, whole = side ? hz : hx, v = side ? qz : qx, n = Math.floor(whole*2/2.6), l = whole*2/n, i = clamp(Math.floor((v+whole)/l),0,n-1)
      fx = v+whole-(i+.5)*l; fz = (side ? tx : tz)-FRAME/2; sx = l; sz = FRAME
      who = stone(i+40,side ? Math.sign(x)*3+60 : Math.sign(z)*5+90)
      if (i===0 || i===n-1) { const s = i ? 1 : -1, over = (tx-tz)*.7071*(side ? -1 : 1); fx = s*(sx/2-Math.min(over,sx/2-s*fx)) } // the corners are cut slanting
    } else {
      const gx = (qx+inner[0])/one[0], gz = (qz+inner[1])/one[1], row = clamp(Math.floor(gz),0,count[1]-1), start = .5*(row%2), last = count[0]+start, u = clamp(gx+start,start+.001,last-.001)
      let i = Math.floor(u)
      if (u<end(i,row)) i--; else if (u>=end(i+1,row)) i++
      const a = Math.max(end(i,row),start), b = Math.min(end(i+1,row),last)
      sx = (b-a)*one[0]; sz = one[1]; fx = (gx+start-(a+b)/2)*one[0]; fz = (gz-row-.5)*one[1]
      let half = 0
      if (luck(i+21,row+salt)>.86 && sx>1.5) { half = fx<0 ? -1 : 1; fx -= half*sx/4; sx /= 2 }
      who = stone(i+half*.25,row)
    }
    const r = .17, ex = Math.abs(fx)-sx/2+r, ez = Math.abs(fz)-sz/2+r
    return {who,framed,fx,fz,sx,sz,in:-(Math.hypot(Math.max(ex,0),Math.max(ez,0))+Math.min(Math.max(ex,ez),0)-r)-.052+wave(x*1.7,z*1.7,salt+9)*.006}
  }
  // How far inside something carved
  const deep = (x, z, s) => {
    let m = -1
    const calm = s.in-.1
    if (s.framed) {
      const tx = hx-Math.abs(x), tz = hz-Math.abs(z), v = tx<tz ? z : x, across = Math.min(tx,tz)-FRAME/2, unit = .52, k = (v/unit-Math.floor(v/unit)-.5)*unit
      m = Math.min(Math.max(.034-Math.abs(Math.abs(across)-.19),.062-Math.abs(across)*.72-Math.abs(k)*.42),calm)
    } else {
      if (Math.hypot(x,z)<big*1.06) for (const f of carved) { const d = f(x/big,z/big)*big+.012; if (d>m) m = d }
      if (s.who.r(31)>.84 && m<-.1) { // a few of them have a crack that runs in from the edge
        const c = s.who.crack ??= (() => { let a = (s.who.r(41)-.5)*1.2+(s.who.r(42)<.5 ? 0 : Math.PI), px = -Math.cos(a)*s.sx*.46, pz = (s.who.r(43)-.5)*s.sz*.6; const list = [[px,pz]]; for (let i = 0; i<4; i++) { a += (s.who.r(50+i)-.5)*1.5; px += Math.cos(a)*.17; pz += Math.sin(a)*.17; list.push([px,pz]) } return list })()
        for (let i = 1; i<c.length; i++) { const [ax,az] = c[i-1], dx = c[i][0]-ax, dz = c[i][1]-az, t = clamp(((s.fx-ax)*dx+(s.fz-az)*dz)/(dx*dx+dz*dz)); m = Math.max(m,.027*(1-(i-1+t)/(c.length-1))-Math.hypot(s.fx-ax-dx*t,s.fz-az-dz*t)) }
      }
    }
    return m
  }
  return (x, z) => { const s = at(x,z); return {s:s.who,a:s.in,b:deep(x,z,s)} }
}

const height = (a, b, s, x, z) => { const h = Math.min(joint.high(a),cut.high(b)), drop = -s.low+clamp(s.tx*Math.sin(x*2)+s.tz*Math.sin(z*2),-.004,0); return h+drop*clamp(1+h/DEEP) }

export function slabs(id, hx, hz) {
  const look = plan(id,hx,hz), nx = Math.round(hx*2/1.5), nz = Math.round(hz*2/1.5), LEVEL = 6, N = 1<<LEVEL, cx = hx*2/nx/N, cz = hz*2/nz/N, W = nx*N+1
  // --- 1. Squares, smaller where an edge is near
  const pts = new Map(), P = [] // x, z, a, b
  const corner = (i, j) => { const k = j*W+i; let n = pts.get(k); if (n===undefined) { const x = i*cx-hx, z = j*cz-hz, v = look(x,z); n = P.push([x,z,v.a,v.b])-1; pts.set(k,n) } return n }
  const leaf = new Map(), key = (l, i, j) => l*16777216+j*4096+i
  const split = (l, i, j) => {
    const s = N>>l, w = s*cx, c = look((i+.5)*w-hx,(j+.5)*s*cz-hz), r = w*.75
    const wants = l<2 || l<LEVEL-1 && c.a-r<.11 || l<LEVEL && c.b+r>-.03 && c.b-r<.05 || l<LEVEL-2 && c.b+r>-.03
    if (wants) for (const [u,v] of [[0,0],[1,0],[0,1],[1,1]]) split(l+1,i*2+u,j*2+v)
    else leaf.set(key(l,i,j),[l,i,j])
  }
  for (let j = 0; j<nz; j++) for (let i = 0; i<nx; i++) split(0,i,j)
  // Neighbours are at most half as large
  const inside = (l, i, j) => i>=0 && j>=0 && i<nx<<l && j<nz<<l
  for (let todo = [...leaf.values()]; todo.length;) {
    const next = []
    for (const [l,i,j] of todo) if (leaf.has(key(l,i,j))) for (const [u,v] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      if (!inside(l,i+u,j+v)) continue
      for (let m = l-2, a = i+u>>2, b = j+v>>2; m>=0; m--, a >>= 1, b >>= 1) if (leaf.delete(key(m,a,b))) { for (const [p,q] of [[0,0],[1,0],[0,1],[1,1]]) { const t = [m+1,a*2+p,b*2+q]; leaf.set(key(...t),t); next.push(t) } next.push([l,i,j]); break }
    }
    todo = next
  }
  let T = []
  for (const [l,i,j] of leaf.values()) {
    const s = N>>l, x = i*s, z = j*s, h = s/2, finer = (u, v) => l<LEVEL && inside(l,i+u,j+v) && !leaf.has(key(l,i+u,j+v)) && !leaf.has(key(l-1,i+u>>1,j+v>>1))
    const ring = [[x,z]]; if (finer(0,-1)) ring.push([x+h,z]); ring.push([x+s,z]); if (finer(1,0)) ring.push([x+s,z+h]); ring.push([x+s,z+s]); if (finer(0,1)) ring.push([x+h,z+s]); ring.push([x,z+s]); if (finer(-1,0)) ring.push([x,z+h])
    const r = ring.map(p => corner(...p))
    if (r.length===4) T.push(...(i+j&1 ? [[r[0],r[1],r[2]],[r[0],r[2],r[3]]] : [[r[0],r[1],r[3]],[r[1],r[2],r[3]]]))
    else { const m = corner(x+h,z+h); r.forEach((p, k) => T.push([m,p,r[(k+1)%r.length]])) }
  }
  // --- 2. Cut along every edge, so that it runs exactly there
  const slice = (value, set) => {
    const cuts = new Map(), E = set ? 1e-6 : .0012
    if (set) for (const o of P) if (Math.abs(value(o))<.003) set(o) // nearly on the edge is on the edge, else there are needles
    const where = (p, q) => {
      if (p>q) [p,q] = [q,p]
      const k = p*4194304+q; let n = cuts.get(k)
      if (n===undefined) { const A = P[p], B = P[q], t = value(A)/(value(A)-value(B)); const o = A.map((v, i) => v+(B[i]-v)*t); set?.(o); n = P.push(o)-1; cuts.set(k,n) }
      return n
    }
    const out = []
    for (const t of T) {
      const s = t.map(p => { const v = value(P[p]); return v>E ? 1 : v<-E ? -1 : 0 })
      if (!s.includes(1) || !s.includes(-1)) { out.push(t); continue }
      const z = s.indexOf(0)
      if (z>=0) { const [a,b,c] = [t[z],t[(z+1)%3],t[(z+2)%3]], m = where(b,c); out.push([a,b,m],[a,m,c]); continue }
      const o = s.findIndex((v, i) => s[(i+1)%3]!==v && s[(i+2)%3]!==v), [a,b,c] = [t[o],t[(o+1)%3],t[(o+2)%3]], m = where(a,b), n = where(a,c)
      out.push([a,m,n],[m,b,c],[m,c,n])
    }
    T = out
  }
  for (const [d] of JOINT) slice(p => p[2]-d,p => { p[2] = d })
  for (const [d] of CUT) slice(p => p[3]-d,p => { p[3] = d })
  slice(p => { const a = joint.high(p[2]), b = cut.high(p[3]); return a>-.0005 && b>-.0005 ? 0 : a-b })
  // --- 3. Which part of which stone every triangle is
  const marks = new Map(), all = []
  const V = P.map(([x,z,a,b]) => [x,height(a,b,look(x,z).s,x,z),z])
  T = T.map(t => {
    const m = [0,1,2,3].map(i => (P[t[0]][i]+P[t[1]][i]+P[t[2]][i])/3), s = look(m[0],m[1]).s, a = joint.high(m[2]), b = cut.high(m[3]), c = b<a-1e-6, band = c ? cut.band(m[3]) : joint.band(m[2]), ground = !c && band===JOINT.length
    const k = ground ? 'g' : s.n+(c ? 'c' : 'j')+band
    if (!marks.has(k)) { marks.set(k,all.length); all.push({s,c,band,ground}) }
    return [...t,marks.get(k)]
  })
  const before = T.length
  T = thin(V,T)
  // --- 4. How much light gets there
  const gw = Math.round(hx*2/.02), gh = Math.round(hz*2/.02), map = new Float32Array((gw+1)*(gh+1))
  for (let j = 0; j<=gh; j++) for (let i = 0; i<=gw; i++) { const x = i*.02-hx, z = j*.02-hz, v = look(x,z); map[j*(gw+1)+i] = height(v.a,v.b,v.s,x,z) }
  const high = (x, z) => { const u = clamp((x+hx)/.02,0,gw-.001), v = clamp((z+hz)/.02,0,gh-.001), i = Math.floor(u), j = Math.floor(v), p = u-i, q = v-j, o = j*(gw+1)+i; return (map[o]*(1-p)+map[o+1]*p)*(1-q)+(map[o+gw+1]*(1-p)+map[o+gw+2]*p)*q }
  const ways = Array.from({length:12},(_, i) => [Math.cos(i*TAU/12),Math.sin(i*TAU/12)]), SUN = [-.766,.643,1.19] // where the sun of land.gd stands, and how steep
  const light = ([x,y,z]) => {
    let sky = 0, sun = 1
    for (const [u,v] of ways) { let t = 0; for (const d of [.02,.045,.08,.13,.2]) t = Math.max(t,(high(x+u*d,z+v*d)-y-.004)/d); sky += 1/(1+t*t) }
    for (let d = .02; d<.2; d += .015) sun = Math.min(sun,1-clamp((high(x+SUN[0]*d,z+SUN[1]*d)-y-SUN[2]*d+.012)/.03))
    return [sky/12,sun]
  }
  // --- 5. Corners with their way to look. Near ones come together, that is faster to draw and packs better
  const pos = [], bits = [], index = [], had = new Map(), lit = new Map(), e = .003, byte = v => Math.round(clamp(v)*255), way = v => Math.round(clamp(v,-1,1)*127)&255
  const place = t => { const v = V[t[0]]; return Math.floor((v[2]+hz)/1.1)*64+Math.floor((v[0]+hx)/1.1) }
  for (const [,t] of T.map(t => [place(t)*4096+t[3]%4096,t]).sort((a, b) => a[0]-b[0])) for (let i = 0; i<3; i++) {
    const p = t[i], k = p*65536+t[3]; let n = had.get(k)
    if (n===undefined) {
      const [x,y,z] = V[p], m = all[t[3]], lean = m.ground ? 0 : (m.c ? cut : joint).lean(P[p][m.c ? 3 : 2],m.band,4), q = m.c ? 'b' : 'a'
      let u = 0, v = 0
      if (lean) { u = look(x+e,z)[q]-look(x-e,z)[q]; v = look(x,z+e)[q]-look(x,z-e)[q]; const l = Math.hypot(u,v) || 1; u /= l; v /= l }
      const l = Math.hypot(lean,1), worn = m.ground ? 0 : m.c ? [.0,.7,1,.25,0,0][m.band] : [0,.6,1,.4,0,0][m.band]
      if (!lit.has(p)) lit.set(p,light(V[p]))
      n = pos.length/3; had.set(k,n)
      pos.push(...[x,y,z].map(v => Math.round(v*2048)/2048))
      bits.push(way(-u*lean/l),way(1/l),way(-v*lean/l),way(worn),...lit.get(p).map(byte),m.ground ? 128 : byte(m.s.own),m.ground ? 128 : byte(m.s.other))
    }
    index.push(n)
  }
  return {pos,bits,index,before}
}

// As a file: how many corners and numbers, then where they are, how they look (4 numbers) and what light they get (4 numbers), then the triangles
export function pack(id, wide) {
  const {pos,bits,index} = slabs(id,...wide ? [12,7.125] : [7.125,12]), pick = from => Buffer.from(bits.filter((_, i) => (i>>2&1)===from))
  return Buffer.concat([Buffer.from(new Uint32Array([pos.length/3,index.length]).buffer),Buffer.from(new Float32Array(pos).buffer),pick(0),pick(1),Buffer.from(new Uint32Array(index).buffer)])
}

// Takes corners away as long as nothing moves: on flat stone all of them, along a straight edge nearly all
function thin(V, T) {
  const at = V.map(() => new Set()); T.forEach((t, i) => { for (let k = 0; k<3; k++) at[t[k]].add(i) })
  const area = (a, b, c) => (V[b][0]-V[a][0])*(V[c][2]-V[a][2])-(V[b][2]-V[a][2])*(V[c][0]-V[a][0])
  const gone = new Uint8Array(T.length), sign = Math.sign(area(...T.find(t => Math.abs(area(t[0],t[1],t[2]))>1e-4)))
  const edges = v => { const out = new Map(); for (const i of at[v]) { const t = T[i]; for (let k = 0; k<3; k++) if (t[k]!==v) { if (!out.has(t[k])) out.set(t[k],[]); out.get(t[k]).push(t[3]) } } return out }
  for (let pass = 0, done = 1; done && pass<14; pass++) {
    done = 0
    for (let v = 0; v<V.length; v++) {
      if (!at[v].size) continue
      const near = edges(v), seams = [...near].filter(([,g]) => g.length<2 || g[0]!==g[1]).map(e => e[0])
      if (seams.length && seams.length!==2) continue
      const [x,y,z] = V[v]
      if (seams.length) { const [a,b] = seams.map(i => V[i]), l = Math.hypot(b[0]-a[0],b[2]-a[2]), t = ((x-a[0])*(b[0]-a[0])+(z-a[2])*(b[2]-a[2]))/(l*l); if (!(t>0 && t<1) || Math.hypot(x-a[0]-(b[0]-a[0])*t,z-a[2]-(b[2]-a[2])*t)>.0022 || Math.abs(y-a[1]-(b[1]-a[1])*t)>.003) continue }
      const ground = [...at[v]], tries = (seams.length ? seams : [...near.keys()]).map(u => [Math.hypot(V[u][0]-x,V[u][2]-z),u]).sort((a, b) => a[0]-b[0])
      for (const [,u] of tries) {
        let ok = true
        for (const i of ground) {
          const t = T[i]; if (t.includes(u) && t.indexOf(u)<3) continue
          const q = [0,1,2].map(k => t[k]===v ? u : t[k]), s = area(...q)*sign, long = Math.max(...[0,1,2].map(k => Math.hypot(V[q[k]][0]-V[q[(k+1)%3]][0],V[q[k]][2]-V[q[(k+1)%3]][2])))
          if (long>1.3 || s<1e-7 || s<long*.0016 && s<area(t[0],t[1],t[2])*sign) { ok = false; break }
        }
        if (!ok) continue
        // Where the corner was, the new surface must be as high
        for (const i of ground) { const t = T[i]; if (t.indexOf(u)>=0 && t.indexOf(u)<3) continue; const q = [0,1,2].map(k => V[t[k]===v ? u : t[k]]), [A,B,C] = q, d = (B[0]-A[0])*(C[2]-A[2])-(C[0]-A[0])*(B[2]-A[2]), p = ((x-A[0])*(C[2]-A[2])-(C[0]-A[0])*(z-A[2]))/d, r = ((B[0]-A[0])*(z-A[2])-(x-A[0])*(B[2]-A[2]))/d; if (p>=-.01 && r>=-.01 && p+r<=1.01 && Math.abs(A[1]+(B[1]-A[1])*p+(C[1]-A[1])*r-y)>.003) { ok = false; break } }
        if (!ok) continue
        for (const i of ground) { const t = T[i], k = t.indexOf(u); if (k>=0 && k<3) { gone[i] = 1; for (let q = 0; q<3; q++) at[t[q]].delete(i) } else { t[t.indexOf(v)] = u; at[u].add(i) } }
        at[v].clear(); done++
        break
      }
    }
  }
  return T.filter((_, i) => !gone[i])
}

// The build lets this file run for several floors at the same time: node slabs.mjs file place shape …
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) for (let i = 2; i+2<process.argv.length; i += 3) {
  const [file,id,shape] = process.argv.slice(i,i+3), all = pack(id,shape==='wide'), size = Buffer.alloc(4), out = gzipSync(all,{level:9})
  size.writeUInt32LE(all.length); out[9] = 255 // the same on every computer
  writeFileSync(file,Buffer.concat([size,out]))
}
