// Puts the triangles of a body into an order in which the graphics card can use most corners again that it has just worked out.
// The body stays exactly the same. After "Fast Triangle Reordering for Vertex Locality and Reduced Overdraw" (Sander, Nehab, Barczak).
export function order(index, count, room = 16) {
  const start = new Uint32Array(count+1), around = new Uint32Array(index.length), out = new Uint32Array(index.length)
  for (const i of index) start[i+1]++
  for (let i = 0; i<count; i++) start[i+1] += start[i]
  const fill = start.slice(), left = new Int32Array(count), when = new Int32Array(count), used = new Uint8Array(index.length/3), last = []
  for (let i = 0; i<index.length; i++) { around[fill[index[i]]++] = i/3|0; left[index[i]]++ }
  let now = room+1, next = 0, n = 0, at = 0
  while (at>=0) {
    const near = []
    for (let k = start[at]; k<start[at+1]; k++) {
      const t = around[k]
      if (used[t]) continue
      used[t] = 1
      for (let q = 0; q<3; q++) { const v = index[t*3+q]; out[n++] = v; last.push(v); near.push(v); left[v]--; if (now-when[v]>room) when[v] = now++ }
    }
    // Go on with the corner that will stay known the longest, or with the last one that still has triangles
    at = -1
    let best = -1
    for (const v of near) if (left[v]>0) { const good = now-when[v]+2*left[v]<=room ? now-when[v] : 0; if (good>best) { best = good; at = v } }
    while (at<0 && last.length) { const v = last.pop(); if (left[v]>0) at = v }
    while (at<0 && next<count) { if (left[next]>0) at = next; next++ }
  }
  return out
}
