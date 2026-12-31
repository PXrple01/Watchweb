// How much light reaches every corner of a body: dark under a hood, between an arm and a robe, at the hem.
// It is worked out here once, so it costs nothing while playing. The body is put into a grid of small cells,
// and from every corner a few lines look around: the more of them hit something close, the darker it gets.
const ways = Array.from({length:44},(_, i) => { const y = 1-(i+.5)/44*2, r = Math.sqrt(1-y*y), a = i*2.399963; return [Math.cos(a)*r,y,Math.sin(a)*r] })
// What moves a lot throws less shadow on the others, what circles around throws none
const loose = {left:.55,right:.55,legL:.6,legR:.6,wingL:.7,wingR:.7,tail:.7,tail2:.7,orbit:0,pet:0,wheel:.4}

// groups: [{name, at: [x, y, z], all: rows of numbers from bake()}], stride: how long a row is. Answers with one number for every row, 1 is bright
export function shadows(groups, stride) {
  const low = [1e9,1e9,1e9], high = [-1e9,-1e9,-1e9]
  for (const {all,at} of groups) for (let i = 0; i<all.length; i += stride) for (let q = 0; q<3; q++) { const v = all[i+q]+at[q]; if (v<low[q]) low[q] = v; if (v>high[q]) high[q] = v }
  const wide = Math.max(...low.map((v, q) => high[q]-v)), cell = wide/72, n = low.map((v, q) => Math.ceil((high[q]-v)/cell)+3), grid = new Uint8Array(n[0]*n[1]*n[2]), reach = wide*.24
  const index = (x, y, z) => { const i = Math.floor((x-low[0])/cell)+1, j = Math.floor((y-low[1])/cell)+1, k = Math.floor((z-low[2])/cell)+1; return i<0 || j<0 || k<0 || i>=n[0] || j>=n[1] || k>=n[2] ? -1 : i+n[0]*(j+n[1]*k) }
  const order = groups.map((g, i) => [i,loose[g.name] ?? 1]).sort((a, b) => a[1]-b[1])
  for (const [g] of order) {
    const {all,at} = groups[g]
    for (let i = 0; i<all.length; i += stride*3) {
      const p = [0,1,2].map(k => [0,1,2].map(q => all[i+k*stride+q]+at[q])), long = Math.max(...[[0,1],[1,2],[2,0]].map(([a,b]) => Math.hypot(p[a][0]-p[b][0],p[a][1]-p[b][1],p[a][2]-p[b][2]))), m = Math.max(1,Math.ceil(long/cell/.7))
      for (let a = 0; a<=m; a++) for (let b = 0; a+b<=m; b++) { const u = a/m, v = b/m, w = 1-u-v; grid[index(p[0][0]*w+p[1][0]*u+p[2][0]*v,p[0][1]*w+p[1][1]*u+p[2][1]*v,p[0][2]*w+p[1][2]*u+p[2][2]*v)] = g+1 }
    }
  }
  return groups.map(({all,at}, own) => {
    const count = all.length/stride, seen = new Map(), which = new Int32Array(count), light = [], buried = [], near = []
    for (let i = 0; i<count; i++) {
      const o = i*stride, nx = all[o+3], ny = all[o+4], nz = all[o+5], key = [0,1,2,3,4,5].map(q => Math.round(all[o+q]*64)).join()
      if (seen.has(key)) { which[i] = seen.get(key); continue }
      seen.set(key,which[i] = light.length)
      const x = all[o]+at[0]+nx*cell*2.3, y = all[o+1]+at[1]+ny*cell*2.3, z = all[o+2]+at[2]+nz*cell*2.3
      let sum = 0, lost = 0, close = 0
      for (const [dx,dy,dz] of ways) {
        const w = dx*nx+dy*ny+dz*nz
        if (w<.2) continue // along the surface it would only hit itself
        sum += w
        for (let t = cell*.4; t<reach; t += cell) {
          const at = index(x+dx*t,y+dy*t,z+dz*t)
          if (at<0) break
          const hit = grid[at]
          if (!hit) continue
          lost += w*(1-t/reach)*(hit===own+1 ? 1 : loose[groups[hit-1].name] ?? 1)
          if (t<cell*2.5) close += w
          break
        }
      }
      light.push(1-lost/(sum || 1)); buried.push(close/(sum || 1)>.72); near.push(new Set())
    }
    for (let i = 0; i<count; i += 3) for (const [a,b] of [[0,1],[1,2],[2,0]]) { near[which[i+a]].add(which[i+b]); near[which[i+b]].add(which[i+a]) }
    // A corner inside of something else knows nothing about the light. It takes what the ones around it have, or there would be dark spots.
    let now = light.map((v, i) => buried[i] ? -1 : Math.max(.22,v))
    for (let round = 0; round<8 && now.includes(-1); round++) now = now.map((v, i) => { if (v>=0) return v; const known = [...near[i]].map(k => now[k]).filter(w => w>=0); return known.length ? known.reduce((a, b) => a+b,0)/known.length*.9 : -1 })
    now = now.map(v => v<0 ? .4 : v)
    // and then it gets soft
    for (let round = 0; round<5; round++) now = now.map((v, i) => near[i].size ? v*.4+.6*[...near[i]].reduce((a, k) => a+now[k],0)/near[i].size : v)
    return Float32Array.from(which,k => Math.round(now[k]*255)/255)
  })
}
