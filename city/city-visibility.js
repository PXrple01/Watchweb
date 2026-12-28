// Sort the static geometry once. A street-level shot only needs a small
// part of the city. Inside each block the largest surfaces come first.
const sizes=[.24,.12,.06,.03,.015,.007,0]
const {min,max,abs,floor}=Math

function block() {
  return {low:[Infinity,Infinity,Infinity],high:[-Infinity,-Infinity,-Infinity],groups:sizes.map(()=>[])}
}

export function partition(vertices) {
  const tiles=new Map()
  // The bay always stays at the start of the buffer.
  for(let i=60;i<vertices.length;i+=30) {
    const a=vertices[i+10]-vertices[i], b=vertices[i+11]-vertices[i+1], c=vertices[i+12]-vertices[i+2]
    const x=vertices[i+20]-vertices[i], y=vertices[i+21]-vertices[i+1], z=vertices[i+22]-vertices[i+2]
    const area=Math.hypot(b*z-c*y,c*x-a*z,a*y-b*x)
    const key=max(abs(a),abs(b),abs(c),abs(x),abs(y),abs(z))>2 ? Infinity :
      floor(vertices[i]/1.8)*10000+floor(vertices[i+1]/1.8)*100+floor(vertices[i+2]/1.8)
    if(!tiles.has(key)) tiles.set(key,block())
    const {low,high,groups}=tiles.get(key)
    let detail=0
    while(area<sizes[detail]**2) detail++
    groups[detail].push(i)
    for(let j=0;j<3;j++) {
      low[j]=min(low[j],vertices[i+j],vertices[i+j+10],vertices[i+j+20])
      high[j]=max(high[j],vertices[i+j],vertices[i+j+10],vertices[i+j+20])
    }
  }
  const packed=new Float32Array(vertices.length)
  packed.set(vertices.subarray(0,60))
  let p=60
  const blocks=[]
  for(const {low,high,groups} of tiles.values()) {
    const first=p/10
    const counts=groups.map(indices=>{
      for(const i of indices) {
        for(let j=0;j<30;j++) packed[p++]=vertices[i+j]
      }
      return p/10-first
    })
    const centre=low.map((n,j)=>(high[j]+n)*.5)
    const radius=Math.hypot(...centre.map((v,j)=>v-low[j]))
    blocks.push({centre,radius,first,counts})
  }
  return {vertices:packed,blocks}
}

// Test each bounding sphere against the four sides of the actual lens.
// Reflection uses the same lens with the block mirrored about sea level.
export function visibleBlocks(blocks,camera,centre,w,h,scale,perspective,mirror,pixels,draw) {
  const u=w/(2*scale), v=h/(2*scale)
  const rx=Math.hypot(1,u*perspective), ry=Math.hypot(1,v*perspective)
  const [a,b,c]=camera
  for(const {centre:p,radius:r,first,counts} of blocks) {
    const x=p[0]-centre[0], y=(mirror ? -.1568-p[1] : p[1])-centre[1], z=p[2]-centre[2]
    const dist=1-perspective*(x*c[0]+y*c[1]+z*c[2])
    if(dist+perspective*r<=0 || abs(x*a[0]+y*a[1]+z*a[2])>dist*u+r*rx ||
        abs(x*b[0]+y*b[1]+z*b[2])>dist*v+r*ry) continue
    const limit=max(mirror ? .12 : 0,pixels*(dist-r*perspective)/scale)
    let level=0
    while(level<sizes.length-1 && sizes[level]>limit) level++
    if(counts[level]) draw(first,counts[level])
  }
}
