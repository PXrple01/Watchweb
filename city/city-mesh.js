// Centred on the turntable. Y is height, +Z faces the viewer.
// Each part is built once. A moving part keeps its own pivot in world space.
const {sin,cos,PI,hypot} = Math
export const tau = PI*2
const norm = v => {
  const size = hypot(...v) || 1
  return v.map(d=>d/size)
}
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const diff = (a,b) => a.map((n,i)=>n-b[i])
const colours = new Map()
function paint(colour) {
  if (!colours.has(colour)) {
    const n = parseInt(colour.slice(-6),16)
    const type = colour.length===6 ? 0 : ' *+~?!%#^=&$@'.indexOf(colour[0])
    colours.set(colour,[(n>>16)/255,(n>>8&255)/255,(n&255)/255,type])
  }
  return colours.get(colour)
}

export function model(seed) {
  const parts = []
  let data = new Float32Array(240000), cursor = 0, transform = p=>p
  function vertex(p,ink,n) {
    if (cursor===data.length) {
      const next = new Float32Array(data.length*2)
      next.set(data)
      data = next
    }
    data[cursor++] = p[0]
    data[cursor++] = p[1]
    data[cursor++] = p[2]
    data[cursor++] = ink[0]
    data[cursor++] = ink[1]
    data[cursor++] = ink[2]
    data[cursor++] = ink[3]
    data[cursor++] = n[0]
    data[cursor++] = n[1]
    data[cursor++] = n[2]
  }
  function random() {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  function at(x,y,z,angle,draw,scale=1) {
    const before = transform, c = cos(angle)*scale, s = sin(angle)*scale
    transform = ([a,b,d])=>before([x+c*a+s*d,y+b*scale,z+c*d-s*a])
    draw()
    transform = before
  }
  function moving(pose,draw) {
    const before = data, previous = cursor
    data = new Float32Array(3000)
    cursor = 0
    draw()
    parts.push({pose,vertices:data.slice(0,cursor)})
    cursor = previous
    data = before
  }
  // Flat facets retain their edges at any zoom. The centre picks the outward normal.
  function face(colour,points,inside) {
    const p = points.map(transform)
    let n = norm(cross(diff(p[1],p[0]),diff(p[2],p[0])))
    if (inside) {
      const v = diff(p[0],transform(inside))
      if (v[0]*n[0]+v[1]*n[1]+v[2]*n[2]<0) {
        n=n.map(d=>-d)
        p.reverse()
      }
    }
    const poster = typeof colour==='number'
    const ink = poster ? [[0,1],[1,1],[1,0],[0,0]].map(([u,v])=>[u,v,colour,4]) : paint(colour)
    if (p.length>12) {
      // A central fan keeps the rasterised bounds of wide roofs and discs local.
      const centre = [0,1,2].map(k=>p.reduce((sum,v)=>sum+v[k],0)/p.length)
      p.push(p[0])
      p.unshift(centre)
    }
    for (let i=2;i<p.length;i++) {
      vertex(p[0],poster ? ink[0] : ink,n)
      vertex(p[i-1],poster ? ink[i-1] : ink,n)
      vertex(p[i],poster ? ink[i] : ink,n)
      // Thin flags and sails have no inside.
      if (!inside && !poster && ink[3]!==3) {
        vertex(p[0],ink,n)
        vertex(p[i],ink,n)
        vertex(p[i-1],ink,n)
      }
    }
  }
  function block(x,y,z,w,h,d,colour,topW=w,topD=d) {
    const corners = (a,b,k)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*a/2,k,z+j*b/2])
    const lower = corners(w,d,y), upper = corners(topW,topD,y+h)
    const centre = [x,y+h/2,z]
    face(colour,lower,centre)
    if (topW && topD) face(colour,upper,centre)
    for (let i=0;i<4;i++) {
      const j = (i+1)%4
      face(colour,[lower[i],lower[j],upper[j],upper[i]],centre)
    }
  }
  function belt(low,high,colour,centre) {
    for (let i=0;i<low.length;i++) {
      const j = (i+1)%low.length
      face(colour,[low[i],low[j],high[j],high[i]],centre)
    }
  }
  const ring = (x,y,z,rx,rz,count,off=0)=>Array.from({length:count},(_,i)=>
    [x+rx*sin(tau*i/count+off),y,z+rz*cos(tau*i/count+off)])
  function tower(x,y,z,r,h,colour,top=r,count=12) {
    const low = ring(x,y,z,r,r,count), high = ring(x,y+h,z,top,top,count)
    const centre = [x,y+h*.5,z]
    face(colour,low,centre)
    if (top) face(colour,high,centre)
    belt(low,high,colour,centre)
  }
  function sphere(x,y,z,r,colour,ry=r,rz=r,count=7) {
    const bands = Math.ceil(count*.55)
    let last
    for (let j=0;j<=bands;j++) {
      const angle = PI*(j/bands-.5), cs = cos(angle)
      const row = ring(x,y+ry*sin(angle),z,r*cs,rz*cs,count,j%2*PI/count)
      if (last) for (let i=0;i<count;i++) {
        const k = (i+1)%count, c = [x,y,z]
        if (j>1) face(colour,[last[i],last[k],row[j%2 ? i : k]],c)
        if (j<bands) face(colour,[row[i],row[k],last[j%2 ? k : i]],c)
      }
      last = row
    }
  }
  function rod(a,b,r,colour,end=r,count=6) {
    const axis = norm(diff(b,a)), u = norm(cross(axis,Math.abs(axis[1])>.9 ? [1,0,0] : [0,1,0]))
    const v = cross(axis,u)
    const hoop = (p,radius)=>Array.from({length:count},(_,i)=>{
      const angle = tau*i/count
      return p.map((d,k)=>d+radius*(u[k]*cos(angle)+v[k]*sin(angle)))
    })
    const low = hoop(a,r), high = hoop(b,end), c = a.map((d,k)=>(d+b[k])/2)
    belt(low,high,colour,c)
    face(colour,low,c)
    if (end) face(colour,high,c)
  }
  function finish() {
    return [{vertices:data.slice(0,cursor)},...parts]
  }
  return {random,at,moving,face,block,tower,sphere,rod,finish}
}
