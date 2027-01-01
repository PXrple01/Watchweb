// Takes away the corners that nobody misses. The clay comes out of its grid with the same small triangles everywhere,
// but a flat place needs only a few of them. Round places and the edges of shadows keep more.
// far: how far the surface may move at most, in the size of the body.
export function thin(mesh, far) {
  const {pos,nor,light} = mesh, n = pos.length/3, Q = new Float64Array(n*10), W = new Float64Array(n), most = far*far
  let index = mesh.index
  const normal = (a, b, c, out) => {
    const x = pos[b*3]-pos[a*3], y = pos[b*3+1]-pos[a*3+1], z = pos[b*3+2]-pos[a*3+2], u = pos[c*3]-pos[a*3], v = pos[c*3+1]-pos[a*3+1], w = pos[c*3+2]-pos[a*3+2]
    out[0] = y*w-z*v; out[1] = z*u-x*w; out[2] = x*v-y*u
    return Math.hypot(out[0],out[1],out[2])
  }
  const m = [0,0,0], k = [0,0,0]
  for (let t = 0; t<index.length; t += 3) {
    const l = normal(index[t],index[t+1],index[t+2],m)
    if (l<1e-12) continue
    const x = m[0]/l, y = m[1]/l, z = m[2]/l, o = index[t]*3, d = -(x*pos[o]+y*pos[o+1]+z*pos[o+2]), row = [x*x,x*y,x*z,x*d,y*y,y*z,y*d,z*z,z*d,d*d]
    for (let q = 0; q<3; q++) { const i = index[t+q]; W[i] += l; for (let e = 0; e<10; e++) Q[i*10+e] += row[e]*l }
  }
  // What it costs to pull the corner a onto the corner b
  const cost = (a, b) => {
    const x = pos[b*3], y = pos[b*3+1], z = pos[b*3+2], q = e => Q[a*10+e]+Q[b*10+e]
    const way = (q(0)*x*x+2*q(1)*x*y+2*q(2)*x*z+2*q(3)*x+q(4)*y*y+2*q(5)*y*z+2*q(6)*y+q(7)*z*z+2*q(8)*z+q(9))/(W[a]+W[b] || 1)
    const dark = (light[a]-light[b])/.16, turn = 1-(nor[a*3]*nor[b*3]+nor[a*3+1]*nor[b*3+1]+nor[a*3+2]*nor[b*3+2])
    return Math.abs(way)+most*(dark*dark+turn*1.6)
  }
  for (let round = 0; round<24; round++) {
    const start = new Uint32Array(n+1)
    for (const i of index) start[i+1]++
    for (let i = 0; i<n; i++) start[i+1] += start[i]
    const fill = start.slice(), at = new Uint32Array(index.length) // the triangles of every corner
    for (let i = 0; i<index.length; i++) at[fill[index[i]]++] = i-i%3
    const around = a => { const out = []; for (let i = start[a]; i<start[a+1]; i++) for (let q = 0; q<3; q++) { const v = index[at[i]+q]; if (v!==a && !out.includes(v)) out.push(v) } return out }
    const pairs = []
    for (let t = 0; t<index.length; t += 3) for (let q = 0; q<3; q++) {
      const a = index[t+q], b = index[t+(q+1)%3]
      if (a>b) continue
      const u = cost(a,b), v = cost(b,a)
      if (Math.min(u,v)<most) pairs.push(u<v ? [u,a,b] : [v,b,a])
    }
    pairs.sort((a, b) => a[0]-b[0])
    const fixed = new Uint8Array(n), to = new Int32Array(n).fill(-1)
    let gone = 0
    for (const [,a,b] of pairs) {
      if (fixed[a] || fixed[b]) continue
      const near = around(a), other = around(b)
      if (near.filter(v => other.includes(v)).length!==2 || near.length!==start[a+1]-start[a]) continue // it would tear or fold
      let good = true
      for (let i = start[a]; good && i<start[a+1]; i++) {
        const t = at[i], c = [index[t],index[t+1],index[t+2]]
        if (c.includes(b)) continue
        const l = normal(...c,m), h = normal(...c.map(v => v===a ? b : v),k)
        if (m[0]*k[0]+m[1]*k[1]+m[2]*k[2]<.55*l*h || h<1e-12) good = false
      }
      if (!good) continue
      to[a] = b; gone++
      for (let e = 0; e<10; e++) Q[b*10+e] += Q[a*10+e]
      W[b] += W[a]
      fixed[a] = fixed[b] = 1
      for (const v of near) fixed[v] = 1
    }
    if (gone<n*.002) break
    const next = []
    for (let t = 0; t<index.length; t += 3) { const [a,b,c] = [0,1,2].map(q => to[index[t+q]]<0 ? index[t+q] : to[index[t+q]]); if (a!==b && b!==c && a!==c) next.push(a,b,c) }
    index = next
  }
  // Only what is still in use
  const name = new Int32Array(n).fill(-1), kept = []
  for (const i of index) if (name[i]<0) { name[i] = kept.length; kept.push(i) }
  const pick = (from, w) => { const out = new Float32Array(kept.length*w); kept.forEach((i, o) => { for (let q = 0; q<w; q++) out[o*w+q] = from[i*w+q] }); return out }
  return {...mesh,pos:pick(pos,3),nor:pick(nor,3),light:pick(light,1),color:pick(mesh.color,4),gloss:pick(mesh.gloss,1),index:index.map(i => name[i])}
}
