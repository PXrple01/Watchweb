// How much light reaches every corner of a body: dark under a hood, between an arm and a robe, at the hem.
// It is worked out here once, so it costs nothing while playing. The body is put into a grid of small cells,
// and from every corner a few lines look around: the more of them hit something close, the darker it gets.
// Two times: far around for the soft shadow, and very close for the dark line where two parts touch.
const ways = Array.from({length:48},(_, i) => { const y = 1-(i+.5)/48*2, r = Math.sqrt(1-y*y), a = i*2.399963; return [Math.cos(a)*r,y,Math.sin(a)*r] })
// What moves a lot throws less shadow on the others, what circles around throws none
const loose = {left:.5,right:.5,toolL:.4,toolR:.4,string1:0,string2:0,arrow:0,spell:0,legL:.7,legR:.7,wingL:.7,wingR:.7,tail:.7,tail2:.7,orbit:0,pet:0,wheel:.4}

// groups: [{name, at: [x, y, z], pos, nor, index}]. floor: the height of the ground, it takes light from below. Gives every group its light, 1 is bright.
export function shadows(groups, floor) {
  const low = [1e9,1e9,1e9], high = [-1e9,-1e9,-1e9]
  for (const {pos,at} of groups) for (let i = 0; i<pos.length; i++) { const v = pos[i]+at[i%3]; if (v<low[i%3]) low[i%3] = v; if (v>high[i%3]) high[i%3] = v }
  const wide = Math.max(...low.map((v, q) => high[q]-v)), cell = wide/88, n = low.map((v, q) => Math.ceil((high[q]-v)/cell)+3), grid = new Uint8Array(n[0]*n[1]*n[2]), reach = wide*.26, close = wide*.075
  const index = (x, y, z) => { const i = Math.floor((x-low[0])/cell)+1, j = Math.floor((y-low[1])/cell)+1, k = Math.floor((z-low[2])/cell)+1; return i<0 || j<0 || k<0 || i>=n[0] || j>=n[1] || k>=n[2] ? -1 : i+n[0]*(j+n[1]*k) }
  const order = groups.map((g, i) => [i,loose[g.name] ?? 1]).sort((a, b) => a[1]-b[1])
  for (const [g] of order) {
    const {pos,at,index:list} = groups[g]
    for (let i = 0; i<list.length; i += 3) {
      const p = [0,1,2].map(k => [0,1,2].map(q => pos[list[i+k]*3+q]+at[q])), long = Math.max(...[[0,1],[1,2],[2,0]].map(([a,b]) => Math.hypot(p[a][0]-p[b][0],p[a][1]-p[b][1],p[a][2]-p[b][2]))), m = Math.max(1,Math.ceil(long/cell/.7))
      for (let a = 0; a<=m; a++) for (let b = 0; a+b<=m; b++) { const u = a/m, v = b/m, w = 1-u-v; grid[index(p[0][0]*w+p[1][0]*u+p[2][0]*v,p[0][1]*w+p[1][1]*u+p[2][1]*v,p[0][2]*w+p[1][2]*u+p[2][2]*v)] = g+1 }
    }
  }
  groups.forEach((group, own) => {
    const {pos,nor,at,index:list} = group, count = pos.length/3, near = Array.from({length:count},() => [])
    for (let i = 0; i<list.length; i += 3) for (const [a,b] of [[0,1],[1,2],[2,0]]) { near[list[i+a]].push(list[i+b]); near[list[i+b]].push(list[i+a]) }
    let light = new Float32Array(count)
    for (let i = 0; i<count; i++) {
      const o = i*3, nx = nor[o], ny = nor[o+1], nz = nor[o+2], x = pos[o]+at[0]+nx*cell*1.9, y = pos[o+1]+at[1]+ny*cell*1.9, z = pos[o+2]+at[2]+nz*cell*1.9
      let sum = 0, far = 0, tight = 0, hidden = 0
      for (const [dx,dy,dz] of ways) {
        const w = dx*nx+dy*ny+dz*nz
        if (w<.2) continue // along the surface it would only hit itself
        sum += w
        for (let t = cell*.4; t<reach; t += cell) {
          if (floor!==undefined && y+dy*t<floor) { far += w*(1-t/reach)*.8; if (t<close*1.5) tight += w*(1-t/close/1.5)*.8; break }
          const at = index(x+dx*t,y+dy*t,z+dz*t)
          if (at<0) { if (floor===undefined || dy>=0) break; continue }
          const hit = grid[at]
          if (!hit) continue
          const much = w*(hit===own+1 ? 1 : loose[groups[hit-1].name] ?? 1)
          far += much*(1-t/reach)
          if (t<close) tight += much*(1-t/close)
          if (t<cell*2.5) hidden += w
          break
        }
      }
      const k = sum || 1
      light[i] = hidden/k>.8 ? -1 : Math.max(.12,(1-far/k)*(1-.55*tight/k))
    }
    // A corner inside of something else knows nothing about the light. It is as dark as the ones around it, or there would be spots.
    for (let round = 0; round<8 && light.includes(-1); round++) light = light.map((v, i) => { if (v>=0) return v; const known = near[i].map(k => light[k]).filter(w => w>=0); return known.length ? known.reduce((a, b) => a+b,0)/known.length*.92 : -1 })
    light = light.map(v => v<0 ? .3 : v)
    for (let round = 0; round<2; round++) light = light.map((v, i) => near[i].length ? v*.45+.55*near[i].reduce((a, k) => a+light[k],0)/near[i].length : v)
    group.light = light
  })
}
