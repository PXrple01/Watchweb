// What makes a drawing a map: the sheet with its folds, the frame, the compass, the title and
// the way that leads from place to place.
import { TAU, flow, oval, box, hand, fineness } from './kit.js'
import { cloud } from './motifs.js'

// A frame like a ruler, black and white by turns
export function frame(k, w, h, {gap = 26, wide = 11, step = 75, tint = 'ink'} = {}) {
  const line = (inset, width) => k.line(box(inset,inset,w-inset*2,h-inset*2),width,tint)
  k.flat(`M0 0H${w}V${h}H0Z M${gap+wide} ${gap+wide}V${h-gap-wide}H${w-gap-wide}V${gap+wide}Z`,'paper')
  let d = ''
  const inner = [w-gap*2,h-gap*2]
  for (const side of [0,1]) {
    const n = Math.round(inner[side]/step/2)*2, part = inner[side]/n
    for (let i=0; i<n; i+=2) for (const far of [gap,(side ? w : h)-gap-wide]) d += side ? box(far,gap+i*part,wide,part) : box(gap+i*part,far,part,wide)
  }
  k.flat(d,tint)
  line(gap,1.600)
  line(gap+wide,1.600)
  line(gap+wide+5,.9)
}

// Folds in the paper, and a little grain all over it. "folds" are the parts across and down.
export function creases(k, w, h, [across, down] = [5,2]) {
  const {pen} = k, fold = (x, y, dx, dy) => {
    const far = 15, light = pen.createLinearGradient(x-dy*far,y-dx*far,x+dy*far,y+dx*far)
    for (const [at,color] of [[0,'#2a1a1200'],[.44,'#2a1a1222'],[.5,'#fff5de99'],[.56,'#2a1a1212'],[1,'#2a1a1200']]) light.addColorStop(at,color)
    pen.fillStyle = light
    pen.fillRect(dy ? x-far : 0,dx ? y-far : 0,dy ? far*2 : w,dx ? far*2 : h)
  }
  for (let i=1; i<across; i++) fold(w*i/across,0,0,1)
  for (let i=1; i<down; i++) fold(0,h*i/down,1,0)
  // Where two folds cross, the print has rubbed off.
  for (let i=1; i<across; i++) for (let j=1; j<down; j++) {
    const x = w*i/across, y = h*j/down, worn = pen.createRadialGradient(x,y,0,x,y,13)
    worn.addColorStop(0,'#fdf3dcd9')
    worn.addColorStop(.35,'#fdf3dc80')
    worn.addColorStop(1,'#fdf3dc00')
    pen.fillStyle = worn
    pen.fillRect(x-13,y-13,26,26)
  }
}
// The answer is the grain as a paint, so that the figures get the same one.
export function grain(k, w, h, strength = .1) {
  const tile = document.createElement('canvas'), draw = tile.getContext('2d'), side = tile.width = tile.height = 192, picture = draw.createImageData(side,side)
  for (let i=0; i<picture.data.length; i+=4) {
    const n = k.roll(), light = n>.985 ? 255 : n<.5 ? 90 : 120
    picture.data[i] = light+12
    picture.data[i+1] = light
    picture.data[i+2] = light-22
    picture.data[i+3] = n>.985 ? 150 : 255*strength*k.roll()
  }
  draw.putImageData(picture,0,0)
  const speckle = k.pen.fillStyle = k.pen.createPattern(tile,'repeat')
  k.pen.fillRect(0,0,w,h)
  return speckle
}

// The compass is a reel of tape, like the sign of this page.
export function compass(k, x, y, r, {star = 'red', disc = 'wall', north = 'N'} = {}) {
  k.at(x,y,r/100,() => {
    k.form(oval(0,0,72),disc,{line:2})
    k.line(oval(0,0,66),1)
    const ticks = []
    for (let i=0; i<64; i++) { const a = i*TAU/64, from = i%4 ? 66 : 61; ticks.push(`M${Math.cos(a)*from} ${Math.sin(a)*from}L${Math.cos(a)*72} ${Math.sin(a)*72}`) }
    k.strokes(ticks,1)
    for (const [turn,long,wide,fill] of [[TAU/16,46,8,'gold'],[TAU/16*3,46,8,'gold'],[TAU/8,64,12,'paper'],[0,98,17,star]]) for (let i=0; i<4; i++) k.at(0,0,1,() => {
      k.form(`M0 0L${-wide} ${-wide}L0 ${-long}Z`,fill,{line:1.400})
      k.form(`M0 0L${wide} ${-wide}L0 ${-long}Z`,'ink',{line:1.400})
    },{turn:turn+i*TAU/4})
    k.form(oval(0,0,24),'paper',{line:1.800})
    k.form(oval(0,0,9.500),'ink',{line:1})
    for (let i=0; i<6; i++) k.at(0,0,1,() => k.flat('M-2.200 -10.500H2.200V-15H-2.200Z','ink'),{turn:i*TAU/6})
    k.form(oval(0,0,5),'paper',{line:0})
  })
  k.write(north,x,y-r*1.100,r*.25,{align:'center'})
}

// The title on a ribbon. "lines" stand below it.
export function title(k, x, y, w, name, lines = [], {fill = 'red', size = 40, above, tint = 'ink'} = {}) {
  const h = size*1.500, end = size*.95
  if (above) k.write(above,x,y-h*.78,size*.36,{align:'center',space:3,tint})
  for (const side of [-1,1]) k.at(x,y,1,() => {
    k.form(`M${w/2-end*.7} ${-h*.24}H${w/2+end}L${w/2+end*.55} ${h*.22}L${w/2+end} ${h*.68}H${w/2-end*.7}Z`,fill)
    k.dots(`M${w/2-end*.7} ${-h*.24}H${w/2+end}L${w/2+end*.55} ${h*.22}L${w/2+end} ${h*.68}H${w/2-end*.7}Z`,.42)
    k.form(`M${w/2-end*.7} ${h*.68}L${w/2} ${h/2}H${w/2-end*.7}Z`,'ink')
  },{flip:side<0})
  k.form(`M${x-w/2} ${y-h/2}Q${x} ${y-h*.64} ${x+w/2} ${y-h/2}V${y+h/2}Q${x} ${y+h*.36} ${x-w/2} ${y+h/2}Z`,fill,{line:2})
  k.write(name,x,y+size*.31,size,{align:'center',tint:'paper',most:w*.92})
  lines.forEach((text,i) => k.write(text,x,y+h*.5+size*(.62+i*.5),size*.36,{align:'center',most:w*1.250,tint}))
}

// Where nobody has been yet. "part" is how thick the clouds are.
export function mist(k, x, y, w, h, n = 7) {
  for (let i=0; i<n; i++) {
    const u = (i+.5)/n, wide = w*k.roll.of(.34,.52)
    cloud(k,x-w/2+wide/2+(w-wide)*k.roll(),y-h/2+h*u,wide,wide*k.roll.of(.17,.25),{fill:'mist',line:1.300})
  }
}

// Long names are cut at their dash or colon. Where several arcs begin in the same way, the last
// part tells them apart, otherwise the first one is enough. The card always shows the full name.
export function brief(name, all) {
  const [first,...rest] = name.split(/ [–-] |: /)
  if (name.length<=36 || !rest.length) return name
  return all.filter(other => other.startsWith(first)).length>1 ? rest.join(' – ') : first
}

// --- The way -----------------------------------------------------------------------------

// A soft line through all places in the order of the story. "via" are the turns between them.
// The answer: for every place the points that lead from the one before to it.
export function way(places, via = {}) {
  const stops = [], ends = []
  for (const place of places) {
    for (const point of via[place.id] ?? []) stops.push(point)
    stops.push([place.x,place.y+(place.foot ?? place.r*.18)])
    ends.push(stops.length-1)
  }
  // Every part gets its points from the whole line, so that it runs on without a corner.
  const line = [], marks = [0]
  for (let i=0; i<stops.length-1; i++) {
    const near = [stops[Math.max(0,i-1)],stops[i],stops[i+1],stops[Math.min(stops.length-1,i+2)]], part = flow(near), a = near[1], b = near[2]
    const nearest = goal => part.reduce((best,p,n) => Math.hypot(p[0]-goal[0],p[1]-goal[1])<Math.hypot(part[best][0]-goal[0],part[best][1]-goal[1]) ? n : best,0)
    const from = i ? nearest(a) : 0, to = nearest(b)
    line.push(...part.slice(from,to))
    marks.push(line.length)
  }
  line.push(stops.at(-1))
  return ends.map((end,i) => line.slice(i ? marks[ends[i-1]] : 0,marks[end]+1))
}
// The ground gets its colour around the way you came and around the places you know. At its edge
// the colour runs out in dots.
export function wash(k, {size:[w,h], places, tone, way, count}, tint, {far = 1, shape = p => oval(p.x,p.y,p.r,p.r*.8)} = {}) {
  const {pen} = k, seen = places.filter(p => tone(p.id)>0)
  if (seen.length===places.length) k.flat(box(0,0,w,h),tint)
  else if (seen.length) {
    const known = k.path(seen.map(shape))
    way.slice(0,count).forEach(points => points.forEach(([x,y],i) => known[i ? 'lineTo' : 'moveTo'](x,y)))
    pen.lineCap = pen.lineJoin = 'round'
    for (const [wide,part] of [[156,.1],[131,.24],[109,.42],[89,.66],[70,1]]) {
      pen.strokeStyle = part<1 ? k.screen(part,tint) : k.color(tint)
      pen.lineWidth = wide*2*far
      pen.stroke(known)
    }
  }
}
// Tells for every spot whether you know the country around it
export function reach({places, tone, way, count}, far = 100) {
  const seen = places.filter(p => tone(p.id)>0), points = way.slice(0,count).flatMap(part => part.filter((_,i) => i%6===0))
  if (seen.length===places.length) return () => true
  return (x, y, more = 0) => seen.some(p => Math.hypot(p.x-x,(p.y-y)*1.250)<p.r+far*.8+more) || points.some(([a,b]) => Math.hypot(a-x,b-y)<far+more)
}

// How well you know a spot: 1 beside your way, 0 far out in the white. The answers lie ready in
// a coarse grid, because dots ask for them many thousand times.
export function ken({size:[w,h], places, tone, way, count}, far = 170) {
  const seen = places.filter(p => tone(p.id)>0), step = 20, cols = Math.ceil(w/step)+2, grid = new Float32Array(cols*(Math.ceil(h/step)+2))
  if (seen.length===places.length) return () => 1
  const spots = [...seen.map(p => [p.x,p.y,p.r]),...way.slice(0,count).flatMap(part => part.filter((_,i) => i%5===0).map(([x,y]) => [x,y,0]))]
  for (const [x,y,r] of spots) {
    const wide = r+far
    for (let j=Math.max(0,Math.ceil((y-wide)/step)); j*step<Math.min(h+step,y+wide); j++) for (let i=Math.max(0,Math.ceil((x-wide)/step)); i*step<Math.min(w+step,x+wide); i++) {
      const part = Math.min(1,(wide-Math.hypot(i*step-x,j*step-y))/(far*.55))
      if (part>grid[j*cols+i]) grid[j*cols+i] = part
    }
  }
  return (x, y) => {
    const i = Math.max(0,Math.floor(x/step)), j = Math.max(0,Math.floor(y/step)), u = x/step-i, v = y/step-j, at = j*cols+i
    return ((grid[at] || 0)*(1-u)+(grid[at+1] || 0)*u)*(1-v)+((grid[at+cols] || 0)*(1-u)+(grid[at+cols+1] || 0)*u)*v
  }
}
// Cuts a line into the parts that you know and the parts that are still white.
export function pieces(points, here) {
  const parts = []
  points.forEach((p,i) => {
    const on = Boolean(here(...p))
    if (!i || parts.at(-1).on!==on) parts.push({on,points:i ? [points[i-1]] : []})
    parts.at(-1).points.push(p)
  })
  return parts.filter(({points}) => points.length>1)
}

// A line of straight parts with round corners, as points that lie close together
export function track(points, r = 46) {
  const list = [points[0]], to = (x, y) => {
    const [ax,ay] = list.at(-1), n = Math.max(1,Math.round(Math.hypot(x-ax,y-ay)/12))
    for (let i=1; i<=n; i++) list.push([ax+(x-ax)*i/n,ay+(y-ay)*i/n])
  }
  for (let i=1; i<points.length-1; i++) {
    const [ax,ay] = points[i-1], [bx,by] = points[i], [cx,cy] = points[i+1], la = Math.hypot(ax-bx,ay-by), lc = Math.hypot(cx-bx,cy-by), q = Math.min(r,la/2,lc/2)
    const from = [bx+(ax-bx)/la*q,by+(ay-by)/la*q], end = [bx+(cx-bx)/lc*q,by+(cy-by)/lc*q]
    to(...from)
    for (let s=1; s<=8; s++) { const u = s/8, v = 1-u; list.push([v*v*from[0]+2*v*u*bx+u*u*end[0],v*v*from[1]+2*v*u*by+u*u*end[1]]) }
  }
  to(...points.at(-1))
  return list
}

// Dashes along the way. A part that has been travelled is a red line with a white edge.
export const gap = 140
export function trail(k, points, {done, tint = 'red', width = 4} = {}) {
  const {pen} = k, path = new Path2D()
  // A wide gap means that the way goes on behind something.
  points.forEach(([x,y],i) => path[i && Math.hypot(x-points[i-1][0],y-points[i-1][1])<gap ? 'lineTo' : 'moveTo'](x,y))
  pen.save()
  pen.lineCap = pen.lineJoin = 'round'
  if (done) {
    pen.strokeStyle = k.color('paper')
    pen.lineWidth = width+4
    pen.stroke(path)
    pen.strokeStyle = k.color(tint)
    pen.lineWidth = width
    pen.setLineDash([width*3.500,width*2])
  } else {
    pen.strokeStyle = k.color('ink')
    pen.globalAlpha = .62
    pen.lineWidth = width*.55
    pen.setLineDash([.1,width*2.200])
  }
  pen.stroke(path)
  pen.restore()
}

// --- The outside of the folded map ---------------------------------------------------------

// The title lies on the first part, and a way runs over all the others. "outside" says which
// colours it is printed in and which sign it has, see atlas.js.
export function cover(w, h, across, density, {name, title:text, colors, look, outside}) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), fine = fineness(h*density/430)
  canvas.width = Math.ceil(w*density)
  canvas.height = Math.ceil(h*density)
  pen.scale(fine,fine)
  const k = hand(pen,{fine,colors,seed:11,...look.hand}), W = canvas.width/fine, H = canvas.height/fine, one = W/across, middle = one/2
  const {fill,line,star,letters,sign} = outside, large = Math.min(one*.32,78)
  k.face = look.face
  k.style = look.style ?? ''
  k.flat(box(0,0,W,H),fill)
  // Lines as around a coast, once around the reel and once around the far end
  for (const [x,y,n] of [[middle,H*.5,16],[W-one*.7,H*.42,13]]) for (let i=0; i<n; i++) {
    const r = one*(.38+i*.15), ring = flow(Array.from({length:14},(_,j) => { const a = j*TAU/14, out = r*(1+.055*Math.sin(j*2.300+i*.4)); return [x+Math.cos(a)*out,y+Math.sin(a)*out*1.150] }),true)
    pen.globalAlpha = Math.max(.08,.5-i*.03)
    k.line(ring,1.600,line)
  }
  pen.globalAlpha = 1
  const route = flow([[one*.98,H*.56],[one*1.450,H*.7],[one*2.100,H*.36],[one*2.900,H*.62],[one*3.700,H*.3],[one*4.500,H*.55],[W-one*.7,H*.42]].filter(([x]) => x<=W-one*.6))
  if (across>1) {
    trail(k,route,{done:true,tint:star,width:5})
    const [x,y] = route.at(-1)
    k.strokes([`M${x-15} ${y-13}L${x+14} ${y+14}`,`M${x+15} ${y-14}L${x-14} ${y+13}`],8,star)
  }
  // The first part
  k.flat(box(0,0,one,H),fill)
  k.dots(box(0,0,one,H),.1,line)
  k.line(box(15,15,one-30,H-30),2.600,letters)
  k.line(box(21,21,one-42,H-42),1.100,letters)
  if (sign) k.at(middle,H*.4,large/50,() => { for (const [tint,d,wide] of sign) wide ? k.line(d,wide*large/50,outside[tint] ?? 'ink',true) : k.form(d,outside[tint] ?? 'ink',{line:2}) })
  else compass(k,middle,H*.4,large,{star})
  k.write(name.toUpperCase(),middle,H*.115,Math.min(one*.085,17),{align:'center',tint:letters,space:3,most:one-64})
  // A long name gets two or three lines.
  const words = text.split(' '), rows = ['']
  const size = one*.17
  pen.font = `${k.style} ${size}px ${k.face}`
  for (const word of words) {
    const longer = (rows.at(-1)+' '+word).trim()
    if (rows.at(-1) && pen.measureText(longer).width>one-56) rows.push(word)
    else rows[rows.length-1] = longer
  }
  rows.forEach((row,i) => k.write(row,middle,H*.77+(i-(rows.length-1)/2)*size*1.050+size*.3,size,{align:'center',tint:letters,most:one-52}))
  return canvas
}

// --- The rollers of a picture scroll -------------------------------------------------------

// Silk around a rod. The pattern of the silk runs on while the roller turns. Everything else
// lies still on top of it: the light, the gold bands and the wooden knobs. "end" is how far the
// rod looks out of the silk.
export function roller(w, h, end, scale, {colors, look, outside}) {
  const fine = fineness(scale), blank = (w, h) => {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(w*fine)
    canvas.height = Math.round(h*fine)
    canvas.getContext('2d').scale(fine,fine)
    return canvas
  }
  const silk = blank(36,18), pen = silk.getContext('2d')
  pen.fillStyle = outside.fill
  pen.fillRect(0,0,36,18)
  pen.strokeStyle = outside.line
  pen.lineWidth = 1
  for (let j=-1; j<5; j++) for (let x=j%2 ? -18 : 0; x<=54; x+=36) for (const r of [16.500,8.500]) { pen.beginPath(); pen.arc(x,j*9,r,Math.PI,TAU); pen.stroke() }
  const light = blank(w,h+end*2), k = hand(light.getContext('2d'),{fine,colors,seed:7,...look.hand}), body = box(1,end,w-2,h)
  k.at(w/2,0,1,() => {
    for (const low of [false,true]) {
      const y = n => low ? h+end*2-n*end : n*end
      k.form(box(-w*.13,Math.min(y(.5),y(1.100)),w*.26,end*.6),'wood',{line:1.600})
      k.form(`M${-w*.24} ${y(.62)}Q${-w*.3} ${y(.1)} 0 ${y(.06)}Q${w*.3} ${y(.1)} ${w*.24} ${y(.62)}Z`,'red',{line:1.900})
      if (!low) k.line(`M${-w*.12} ${y(.42)}Q${-w*.12} ${y(.24)} 0 ${y(.22)}`,2,'cloud')
      k.form(box(-w*.27,Math.min(y(.6),y(.8)),w*.54,end*.2),'gold',{line:1.500})
    }
  })
  k.shade(body,u => Math.max((.2-u)*2.600,(u-.52)*1.900,0))
  k.shade(body,u => .3-Math.abs(u-.34)*3.200,{tint:'cloud'})
  for (const y of [end,end+h-15]) { k.form(box(1,y,w-2,15),'gold',{line:1.700}); k.dots(box(w*.6,y,w*.4-1,15),.4); k.line([[2,y+7.500],[w-2,y+7.500]],1.100) }
  k.line(body,2)
  return {silk,light}
}

// Keep the printed route as it is when another season adds places below it.
export function terraces(arcs, stops, via) {
  const rows = Math.max(0,Math.ceil((arcs.length-stops.length)/3))
  const places = arcs.map(({id,extra},i) => {
    const j = i-stops.length, row = Math.floor(j/3)
    const [x,y,high = 160] = stops[i] ?? [900+(1-j%3)*(row%2 ? -540 : 540),1400+row*320]
    return {id,i,x,y,high,extra,r:extra ? 83 : 126,foot:20}
  })
  return {size:[1800,1200+320*rows],folds:[4,2+rows],zoom:.62,places,via}
}
