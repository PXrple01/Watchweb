// What stands on the maps: trees, houses, mountains, ships. Every drawing stands on its own
// ground line, "x" and "y" are the middle of its foot. "k" is the hand from kit.js.
import { TAU, between, flow, oval, box } from './kit.js'

// A line of small bows, for leaves and clouds
export function puffs(x, y, rx, ry, n, roll, rough = .16) {
  const points = Array.from({length:n},(_,i) => {
    const a = i/n*TAU+(roll()-.5)*.35, r = 1+(roll()-.5)*rough*2
    return [x+Math.cos(a)*rx*r,y+Math.sin(a)*ry*r]
  })
  return points.map(([px,py],i) => {
    const [nx,ny] = points[(i+1)%n], r = Math.hypot(nx-px,ny-py)*.56
    return (i ? '' : `M${px} ${py}`)+`A${r} ${r} 0 0 1 ${nx} ${ny}`
  }).join('')+'Z'
}

// --- Plants ------------------------------------------------------------------------------

export function tree(k, x, y, s = 1, {leaf = 'leaf', tall = 1} = {}) {
  k.at(x,y,s,() => {
    const h = 13*tall
    k.form(`M-1.800 0L-1.200 ${-h}H1.500L2.200 0Z`,'wood',{line:1.1})
    const crown = puffs(0,-h-7,9.500,8.500,8,k.roll)
    k.form(crown,leaf)
    k.shade(crown,(u,v) => (u*.5+v*.75-.55)*.9)
    k.strokes([`M-5 ${-h-9}q2 -3 4.500 -3.500`,`M-6 ${-h-4}q1 1.500 3 1.500`,`M1 ${-h-5}q2 1.500 4 0`],.9)
  })
}
export function pine(k, x, y, s = 1, {leaf = 'pine', snow} = {}) {
  k.at(x,y,s,() => {
    k.form('M-1.500 0V-5H1.500V0Z','wood',{line:1})
    k.form('M0 -35L6 -23.500L3.200 -24L9.500 -13.500L5.500 -14.200L12.500 -3Q0 .5 -12.500 -3L-5.500 -14.200L-9.500 -13.500L-3.200 -24L-6 -23.500Z',leaf,{line:1.4})
    k.dots('M0 -35L6 -23.500L3.200 -24L9.500 -13.500L5.500 -14.200L12.500 -3Q7 -1.200 1 -1.500L3 -12L0 -20Z',.46)
    if (snow) k.form('M0 -35L4.500 -26L2 -27.500L.5 -24.500L-1.500 -27L-4.500 -26Z','paper',{line:.8})
  })
}
export function palm(k, x, y, s = 1, {leaf = 'leaf', flip} = {}) {
  k.at(x,y,s,() => {
    k.form('M-2.200 0C-2 -10 1 -20 6 -28L8.600 -27C5 -19 2.600 -9 2.600 0Z','wood',{line:1.1})
    k.strokes(['M-1.600 -6l3.600 1','M-.6 -12l3.500 1.200','M1.400 -18l3.400 1.500','M3.900 -23.500l3.200 1.600'],.8)
    for (const [turn,long,back] of [[-.1,1,1],[.5,.85,1],[-.75,.9],[.2,1],[-.35,1.05],[.95,.8]]) {
      const right = !back
      k.at(7.500,-28,long,() => {
        k.form('M0 0C5 -7 12 -8.500 18 -1.500L15 -2.400L15.500 .8L12 -2.600L11.600 .8L8.600 -2.800L7.600 .2L5 -2.400Z',leaf,{line:1.1})
        k.dots('M0 0C5 -4.500 11 -5.500 18 -1.500L15 -2.400L15.500 .8L12 -2.600L11.600 .8L8.600 -2.800L7.600 .2L5 -2.400Z',.4)
      },{turn:right ? turn : -turn,flip:!right})
    }
    k.form(oval(6.200,-26.500,1.500),'wood',{line:.8})
    k.form(oval(9,-26,1.500),'wood',{line:.8})
  },{flip})
}
export function cactus(k, x, y, s = 1, leaf = 'leaf') {
  k.at(x,y,s,() => {
    k.form('M-2.600 0V-19Q0 -23 2.600 -19V-9H5.500V-15Q7.500 -18 9.500 -15V-8Q9 -4.800 6 -4.800H2.600V0Z M-2.600 -6H-6Q-9 -6.500 -9 -10V-14Q-7 -17 -5.200 -14V-10H-2.600Z',leaf,{line:1.2})
    k.strokes(['M0 -17V-3','M7.500 -14V-7'],.8)
    k.dots('M.5 0V-20L2.600 -19V0Z',.5)
  })
}
export function bush(k, x, y, s = 1, leaf = 'leaf') {
  k.at(x,y,s,() => {
    const shape = puffs(0,-4,8,4.600,7,k.roll)
    k.form(shape,leaf,{line:1.2})
    k.shade(shape,(u,v) => (u*.4+v*.8-.5)*.9)
  })
}
export function blossom(k, x, y, s = 1, leaf = 'pink') {
  k.at(x,y,s,() => {
    k.form('M-2.500 0C-1.500 -6 -3 -10 -7 -15L-5 -16C-2 -12.500 -.5 -11 .5 -10C1.500 -13 4 -16 8 -17L8.500 -15C4 -13 2.500 -7 3 0Z','wood',{line:1.1})
    for (const [px,py,r] of [[-9,-18,7.500],[9,-19,7.500],[0,-24,9]]) {
      const shape = puffs(px,py,r,r*.8,7,k.roll)
      k.form(shape,leaf,{line:1.2})
      k.shade(shape,(u,v) => (u*.4+v*.8-.6)*.8)
    }
    k.flat(oval(-13,-3,.9)+oval(12,-5,.9)+oval(16,-11,.8)+oval(-17,-9,.8),leaf)
  })
}
export function grass(k, x, y, s = 1, tint = 'ink') {
  k.at(x,y,s,() => k.strokes(['M-3 0Q-4 -3 -5.500 -4.500','M-1 0Q-1.300 -4 -1.800 -6','M1 0Q1.500 -4 3 -5.500','M3 0Q4 -2.500 6 -3.500'],.9,tint))
}

// --- Ground ------------------------------------------------------------------------------

export function rock(k, x, y, s = 1, fill = 'stone') {
  k.at(x,y,s,() => {
    k.form('M-9 0L-7 -7L-2 -11L4 -9L9 -3L8 0Z',fill,{line:1.3})
    k.dots('M-2 -11L4 -9L9 -3L8 0H1L2.500 -5Z',.42)
    k.strokes(['M-2 -11L-.5 -7L2.500 -5L1 0','M-7 -7L-4 -5'],.9)
  })
}
// A mountain: the right side lies in the shade, fine lines run down from the ridge.
export function peak(k, x, y, w = 50, h = 48, {fill = 'stone', snow = .3, side = .4} = {}) {
  const r = k.roll, l = -w/2, right = w/2, top = r.of(-.06,.06)*w
  const down = (from, to, n, bend) => Array.from({length:n-1},(_,i) => { const u = (i+1)/n; return [between(from[0],to[0],u)+r.of(-.022,.022)*w,between(from[1],to[1],u)+bend*Math.sin(u*Math.PI)*h+r.of(-.03,.03)*h] })
  const tip = [top,-h], west = down([l,0],tip,5,.06), east = down(tip,[right,0],5,.07), ridge = down(tip,[w*.06,0],5,0).map(([a,b],i) => [a+(i%2 ? 1 : -1)*w*.035,b])
  k.at(x,y,1,() => {
    k.form([[l,0],...west,tip,...east,[right,0]],fill,{line:1.6,open:true})
    // The shade ends ragged at the foot.
    const dark = [tip,...east,[right,0],[w*.37,-h*.1],[w*.3,-h*.015],[w*.21,-h*.13],[w*.13,-h*.03],[w*.06,0],...ridge.toReversed()]
    k.dots(dark,side)
    const lines = []
    for (let i=0; i<9; i++) {
      const u = (i+.8)/10, a = between(top,w*.06,u)+w*.05, b = between(-h,0,u)
      lines.push([[a,b],[a+w*.05*(1+u),b+h*.13]].flat())
    }
    k.strokes(lines.map(line => `M${line[0]} ${line[1]}L${line[2]} ${line[3]}`),1)
    k.line(Object.assign([tip,...ridge,[w*.06,0]],{closed:false}),1.1)
    if (snow) {
      const cut = u => [between(l,top,1-u),-h*(1-u)], cap = [tip,[between(top,right,snow),-h*(1-snow)*.98],[w*.13+top*.5,-h*(1-snow*.75)],[top+w*.05,-h*(1-snow*1.15)],[top-w*.05,-h*(1-snow*.7)],cut(snow)]
      k.form(cap,'paper',{line:1.1})
      k.dots([tip,cap[1],cap[2],cap[3]],.2)
    }
  })
}
// Mountains that run down the sheet like a wall. "gaps" are the parts where the wall is open.
export function range(k, x, from, to, {fill = 'rock', half = 60, gaps = [], sway = 15, snow = .22, foam = 'shallow'} = {}) {
  const r = k.roll, middle = y => x+Math.sin(y/150)*sway+Math.sin(y/61)*sway*.3
  const parts = [], edges = [from,...gaps.flat(),to]
  for (let i=0; i<edges.length; i+=2) parts.push([edges[i],edges[i+1]])
  for (const [a,b] of parts) {
    const steps = Math.max(3,Math.round((b-a)/24)), side = sign => Array.from({length:steps+1},(_,i) => {
      const y = between(a,b,i/steps), near = Math.min(1,.34+Math.min(y-a,b-y)/52)
      return [middle(y)+sign*(half+(i%2 ? 7 : -5)+r.of(-4,4))*(a<=0 && y<60 || b>=1500 && y>1440 ? 1 : near),y]
    })
    const left = side(-1), right = side(1), body = flow([...left,...right.toReversed()],true)
    // Shallow water and one line run along both sides.
    const beside = far => flow([...left.map(([px,py]) => [px-far,py-(py-a<9 ? far : 0)]),...right.toReversed().map(([px,py]) => [px+far,py+(b-py<9 ? far : 0)])],true)
    if (foam) { k.line(beside(21),1,'deep'); k.flat(beside(10),foam); k.line(beside(10),1.200,'deep') }
    k.form(body,fill,{line:1.500})
    k.shade(body,(u,v,px,py) => (px-middle(py))/half*.42-.08)
    // Two rows of peaks, one a little behind the other
    const list = []
    for (let y=a+44, i=0; y<b-6; y+=r.of(15,21), i++) {
      const w = r.of(52,82), off = [-.72,.62,0][i%3]*(half-w/2+6)
      list.push([middle(y)+off+r.of(-5,5),y,w,w*r.of(.92,1.360)])
    }
    for (const [px,y,w,h] of list) peak(k,px,y,w,Math.min(h,y-a+16),{fill,snow:h>78 ? snow : 0,side:.42})
  }
}
export function volcano(k, x, y, w = 60, h = 50, {fill = 'stone', lava = 'red', smoke = 1} = {}) {
  k.at(x,y,1,() => {
    if (smoke) for (const [px,py,r] of [[8,-h-28,9],[-2,-h-18,8],[4,-h-9,6]]) {
      const shape = puffs(px*smoke,py,r*smoke,r*.8*smoke,7,k.roll)
      k.form(shape,'cloud',{line:1.1})
      k.shade(shape,(u,v) => (u*.4+v*.7-.5)*.8)
    }
    k.form(`M${-w/2} 0C${-w*.3} ${-h*.25} ${-w*.2} ${-h*.7} ${-w*.13} ${-h}L${-w*.05} ${-h*.94}L${w*.03} ${-h}L${w*.13} ${-h*.96}C${w*.2} ${-h*.6} ${w*.32} ${-h*.2} ${w/2} 0Z`,fill,{line:1.6,open:true})
    k.dots(`M${w*.03} ${-h}L${w*.13} ${-h*.96}C${w*.2} ${-h*.6} ${w*.32} ${-h*.2} ${w/2} 0H${w*.12}L${w*.08} ${-h*.5}Z`,.44)
    k.form(`M${-w*.13} ${-h}L${-w*.05} ${-h*.94}L${w*.03} ${-h}L${w*.13} ${-h*.96}L${w*.09} ${-h*.62}L${w*.05} ${-h*.8}L0 ${-h*.35}L${-w*.04} ${-h*.72}L${-w*.1} ${-h*.55}Z`,lava,{line:1.1})
    k.strokes([`M${-w*.24} ${-h*.36}L${-w*.3} ${-h*.16}`,`M${-w*.16} ${-h*.3}L${-w*.19} ${-h*.08}`,`M${w*.2} ${-h*.34}L${w*.27} ${-h*.1}`],1)
  })
}
export function dune(k, x, y, w = 60, h = 18, fill = 'sand') {
  k.at(x,y,1,() => {
    k.form(`M${-w/2} 0C${-w*.3} ${-h*.5} ${-w*.18} ${-h} ${-w*.04} ${-h}C${w*.12} ${-h*.9} ${w*.24} ${-h*.3} ${w/2} 0Z`,fill,{line:1.4,open:true})
    k.dots(`M${-w*.04} ${-h}C${w*.12} ${-h*.9} ${w*.24} ${-h*.3} ${w/2} 0H${-w*.02}C${w*.08} ${-h*.35} ${w*.06} ${-h*.7} ${-w*.04} ${-h}Z`,.36)
    k.strokes([`M${-w*.32} ${-h*.22}Q${-w*.2} ${-h*.5} ${-w*.1} ${-h*.5}`,`M${-w*.24} ${-h*.1}Q${-w*.16} ${-h*.26} ${-w*.06} ${-h*.24}`],.9)
  })
}
export function crystal(k, x, y, s = 1, fill = 'ice') {
  k.at(x,y,s,() => {
    for (const [px,h,w,lean] of [[-7,16,7,-.3],[8,14,7,.35],[0,27,10,0]]) k.at(px,0,1,() => {
      k.form(`M${-w/2} 0L${-w*.55} ${-h*.72}L0 ${-h}L${w*.55} ${-h*.72}L${w/2} 0Z`,fill,{line:1.2})
      k.dots(`M0 ${-h}L${w*.55} ${-h*.72}L${w/2} 0H${w*.08}L${w*.1} ${-h*.66}Z`,.42)
      k.strokes([`M0 ${-h}L${w*.1} ${-h*.66}L${w*.08} 0`,`M${-w*.55} ${-h*.72}L${w*.1} ${-h*.66}L${w*.55} ${-h*.72}`],.8)
    },{turn:lean})
  })
}
export function fall(k, x, y, w, h, {fill = 'water', foam = true} = {}) {
  k.at(x,y,1,() => {
    k.form(`M${-w/2} ${-h}Q0 ${-h-3} ${w/2} ${-h}L${w*.56} 0H${-w*.56}Z`,fill,{line:1.2})
    const list = []
    for (let i=0; i<w/3; i++) { const px = k.roll.of(-.42,.42)*w, from = k.roll.of(.02,.6)*h; list.push(`M${px} ${-h+from}V${-h+from+k.roll.of(.18,.4)*h}`) }
    k.strokes(list,1.1,'paper')
    k.strokes(list.slice(0,Math.ceil(list.length/2)).map(d => d.replace(/^M(\S+)/,(_,n) => 'M'+(Number(n)+1.600))),.8)
    if (foam) { const shape = puffs(0,0,w*.72,4.500,8,k.roll); k.form(shape,'cloud',{line:1}); k.shade(shape,(u,v) => (v-.55)*.6) }
  })
}
export function cloud(k, x, y, w = 60, h = 20, {fill = 'cloud', line = 1.5, dots = .75} = {}) {
  const r = k.roll, n = Math.max(4,Math.round(w/h*2)), top = Array.from({length:n+1},(_,i) => {
    const u = i/n
    return [(-.5+u)*w,-(Math.sin(u*Math.PI)**.7)*h*r.of(.62,1)]
  })
  let d = `M${-w/2} 0`
  for (let i=1; i<=n; i++) { const [px,py] = top[i], [ox,oy] = top[i-1], q = Math.hypot(px-ox,(i===n ? 0 : py)-oy)*.56; d += `A${q} ${q} 0 0 1 ${px} ${i===n ? 0 : py}` }
  d += `Q${w*.2} ${h*.16} 0 ${h*.06}Q${-w*.25} ${h*.18} ${-w/2} 0Z`
  k.at(x,y,1,() => { k.form(d,fill,{line}); if (dots) k.shade(d,(u,v) => (v-.42)*dots) })
}

// --- Buildings ---------------------------------------------------------------------------

const hole = (k, d) => k.flat(d,'ink')
export function house(k, x, y, s = 1, {wall = 'wall', roof = 'red', flip, tall = 0, glass = 'ink'} = {}) {
  k.at(x,y,s,() => {
    const h = 10+tall
    k.form(`M7 0V${-h}L21 ${-h-2.500}V-2.500Z`,wall,{dots:.4,line:1.2})
    k.form(`M-7 0V${-h}L0 ${-h-8}L7 ${-h}V0Z`,wall,{line:1.3})
    k.form(`M-9 ${-h+1.500}L0 ${-h-9.500}L14.500 ${-h-12}L23.500 ${-h-1.500}L9.200 ${-h+1.300}L0 ${-h-7.500}Z`,roof,{line:1.4})
    k.dots(`M0 ${-h-9.500}L14.500 ${-h-12}L23.500 ${-h-1.500}L9.200 ${-h+1.300}Z`,.22)
    k.strokes([`M5 ${-h-10.200}L13 ${-h+.4}`,`M10 ${-h-11}L18 ${-h-.5}`],.8)
    k.flat(`M-2 0V-5.500H2V0Z M11 -4.500V${-h+1.500}l3 -.5V-5Z M16.500 -5.500V${-h+.6}l2.500 -.4V-6Z`+(tall>5 ? `M-3.500 ${-h+1}h2.500v4h-2.500Z M1 ${-h+1}h2.500v4h-2.500Z` : oval(0,-h-2,1.300)),glass)
  },{flip})
}
export function hut(k, x, y, s = 1, {roof = 'straw', wall = 'wood'} = {}) {
  k.at(x,y,s,() => {
    k.form('M-7 0V-8H7V0Z',wall,{line:1.2,dots:.2})
    hole(k,'M-2 0V-6H2V0Z')
    k.form('M-11 -7Q-5 -13 0 -21Q5 -13 11 -7Q0 -4.500 -11 -7Z',roof,{line:1.3})
    k.dots('M0 -21Q5 -13 11 -7Q6 -5.600 1.500 -5.500Z',.36)
    k.strokes(['M0 -20L-4 -8','M0 -20L0 -7.500','M0 -20L5 -8.500'],.8)
  })
}
export function tower(k, x, y, w = 12, h = 36, {wall = 'wall', roof = 'red', top = 'cone', bands = 0, windows = 2, flag} = {}) {
  k.at(x,y,1,() => {
    const r = w/2, c = r*.32
    if (flag) banner(k,0,top==='cone' ? -h-w*1.150 : -h-3,.7,{fill:flag})
    k.form(`M${-r} 0V${-h}H${r}V0Q0 ${c} ${-r} 0Z`,wall,{line:1.4})
    for (let i=0; i<bands; i++) k.form(`M${-r} ${-h*(i+.32)/bands}Q0 ${-h*(i+.32)/bands+c} ${r} ${-h*(i+.32)/bands}V${-h*(i+.75)/bands}Q0 ${-h*(i+.75)/bands+c} ${-r} ${-h*(i+.75)/bands}Z`,roof,{line:.9})
    k.shade(`M${-r} 0V${-h}H${r}V0Q0 ${c} ${-r} 0Z`,u => (u-.5)*1.150)
    let d = ''
    for (let i=0; i<windows; i++) { const wy = -h*(.82-i*.6/Math.max(1,windows-.4)); d += `M${-w*.12} ${wy+w*.34}V${wy}A${w*.12} ${w*.12} 0 0 1 ${w*.12} ${wy}V${wy+w*.34}Z` }
    hole(k,d)
    if (top==='cone') {
      k.form(`M${-r*1.350} ${-h}Q${-r*.5} ${-h-w*.45} 0 ${-h-w*1.250}Q${r*.5} ${-h-w*.45} ${r*1.350} ${-h}Q0 ${-h+c*1.800} ${-r*1.350} ${-h}Z`,roof,{line:1.4})
      k.dots(`M0 ${-h-w*1.250}Q${r*.5} ${-h-w*.45} ${r*1.350} ${-h}Q${r*.8} ${-h+c*1.100} ${r*.25} ${-h+c*1.200}Z`,.42)
    }
    if (top==='wall') {
      const n = 4, step = w*1.240/(n*2-1)
      let edge = `M${-w*.62} ${-h+w*.16}V${-h-w*.34}`
      for (let i=0; i<n; i++) edge += `h${step}`+(i<n-1 ? `v${w*.18}h${step}v${-w*.18}` : '')
      k.form(edge+`V${-h+w*.16}Q0 ${-h+w*.16+c} ${-w*.62} ${-h+w*.16}Z`,wall,{line:1.3})
      k.dots(`M${w*.12} ${-h-w*.2}H${w*.62}V${-h+w*.16}Q${w*.4} ${-h+w*.28} ${w*.12} ${-h+w*.26}Z`,.42)
    }
    if (top==='dome') {
      k.form(`M${-r*1.120} ${-h}C${-r*1.300} ${-h-w*.7} ${-r*.3} ${-h-w*.75} 0 ${-h-w*1.100}C${r*.3} ${-h-w*.75} ${r*1.300} ${-h-w*.7} ${r*1.120} ${-h}Q0 ${-h+c*1.500} ${-r*1.120} ${-h}Z`,roof,{line:1.4})
      k.dots(`M0 ${-h-w*1.100}C${r*.3} ${-h-w*.75} ${r*1.300} ${-h-w*.7} ${r*1.120} ${-h}L${r*.3} ${-h+c}C${r*.7} ${-h-w*.4} ${r*.3} ${-h-w*.7} 0 ${-h-w*1.100}Z`,.44)
    }
  })
}
export function banner(k, x, y, s = 1, {fill = 'red', high = 16} = {}) {
  k.at(x,y,s,() => {
    k.line(Object.assign([[0,0],[0,-high]],{closed:false}),1.5,'ink',true)
    k.form(`M0 ${-high}Q5 ${-high-2.500} 8 ${-high+.5}T15 ${-high-.5}L12.500 ${-high+3.500}L15 ${-high+7}Q11 ${-high+8.500} 8 ${-high+7.500}T0 ${-high+7.500}Z`,fill,{line:1.1})
  })
}
// A hall with a curved roof. Several of them on top of each other make a pagoda.
export function pagoda(k, x, y, s = 1, {floors = 3, wall = 'wall', roof = 'red', wide = 1} = {}) {
  k.at(x,y,s,() => {
    let base = 0
    for (let i=0; i<floors; i++) {
      const w = (15-i*3)*wide, h = 9-i*.7
      k.form(`M${-w*.62} ${base}V${base-h}H${w*.62}V${base}Z`,wall,{line:1.2})
      k.dots(`M${w*.1} ${base}V${base-h}H${w*.62}V${base}Z`,.3)
      let gaps = ''
      for (let g=-1; g<2; g++) gaps += `M${g*w*.36-w*.09} ${base-1}V${base-h*.62}h${w*.18}V${base-1}Z`
      hole(k,gaps)
      const e = base-h
      k.form(`M${-w*1.080} ${e-1.500}Q${-w*.72} ${e-1} ${-w*.46} ${e-6}Q0 ${e-8.500} ${w*.46} ${e-6}Q${w*.72} ${e-1} ${w*1.080} ${e-1.500}Q${w*.7} ${e+3} 0 ${e+2.200}Q${-w*.7} ${e+3} ${-w*1.080} ${e-1.500}Z`,roof,{line:1.3})
      k.dots(`M${w*.05} ${e-7.600}L${w*.46} ${e-6}Q${w*.72} ${e-1} ${w*1.080} ${e-1.500}Q${w*.7} ${e+3} ${w*.1} ${e+2.200}Z`,.4)
      base = e-6
    }
    k.form(`M-1 ${base-1}L0 ${base-9}L1 ${base-1}Z`,'gold',{line:.9})
  })
}
export function dome(k, x, y, s = 1, {wall = 'wall', roof = 'gold'} = {}) {
  k.at(x,y,s,() => {
    for (const side of [-1,1]) tower(k,side*19,0,5,24,{wall,roof,top:'dome',windows:1})
    k.form('M-14 0V-13H14V0Z',wall,{line:1.3})
    k.dots('M4 0V-13H14V0Z',.36)
    hole(k,'M-3 0V-6A3 3 0 0 1 3 -6V0Z M-10 -2V-7A1.700 1.700 0 0 1 -6.600 -7V-2Z M6.600 -2V-7A1.700 1.700 0 0 1 10 -7V-2Z')
    k.form('M-12 -13C-16 -25 -4 -27 0 -34C4 -27 16 -25 12 -13Z',roof,{line:1.4})
    k.dots('M0 -34C4 -27 16 -25 12 -13H4C9 -21 5 -27 0 -34Z',.42)
    k.strokes(['M0 -34V-39'],1.4)
  })
}
export function mill(k, x, y, s = 1, {wall = 'wall', roof = 'red'} = {}) {
  k.at(x,y,s,() => {
    k.form('M-7 0L-4.500 -22H4.500L7 0Z',wall,{line:1.3})
    k.dots('M1 0L1.500 -22H4.500L7 0Z',.4)
    k.form('M-6 -21Q0 -33 6 -21Z',roof,{line:1.2})
    hole(k,'M-2 0V-6H2V0Z M-1.300 -13h2.600v3.500h-2.600Z')
    k.at(0,-24,1,() => {
      for (let i=0; i<4; i++) k.at(0,0,1,() => { k.line('M0 0V-17',1.1); k.form('M.5 -4H5V-17H.5Z','cloud',{line:.9}); k.strokes(['M.5 -8H5','M.5 -12.500H5'],.7) },{turn:i*TAU/4+.35})
      k.form(oval(0,0,1.500),'wood',{line:.9})
    })
  })
}
export function lighthouse(k, x, y, s = 1, {stripe = 'red'} = {}) {
  k.at(x,y,s,() => {
    k.form('M-6 0L-3.600 -28H3.600L6 0Z','wall',{line:1.3})
    k.form('M-5.500 -6L-5 -12H5L5.500 -6Z M-4.500 -18L-4 -24H4L4.500 -18Z',stripe,{line:.9})
    k.dots('M1 0L1.200 -28H3.600L6 0Z',.42)
    k.form('M-5 -28H5V-30.500H-5Z','stone',{line:1.1})
    k.form('M-3 -30.500V-36H3V-30.500Z','gold',{line:1.1})
    k.form('M-4.500 -36Q0 -42 4.500 -36Z',stripe,{line:1.2})
  })
}
export function tent(k, x, y, s = 1, fill = 'red') {
  k.at(x,y,s,() => {
    k.form('M-15 0Q-5 -9 -1 -21H1Q5 -9 15 0Z',fill,{line:1.4})
    k.form('M-7.500 0Q-2.500 -9 -.5 -21H.5Q2.500 -9 7.500 0Z','paper',{line:1})
    hole(k,'M-3 0Q-.6 -6 0 -13Q.6 -6 3 0Z')
    k.dots('M.5 -21H1Q5 -9 15 0H8Q3 -9 .5 -21Z',.4)
    k.at(0,-20,1,() => banner(k,0,0,.55,{fill:'gold'}))
  })
}
export function pillar(k, x, y, w = 7, h = 26, {fill = 'wall', broken} = {}) {
  k.at(x,y,1,() => {
    const top = broken ? `L${-w*.4} ${-h}L${-w*.1} ${-h-3}L${w*.12} ${-h+2}L${w*.4} ${-h-1.500}` : `L${-w*.4} ${-h}H${w*.4}`
    k.form(`M${-w*.46} 0${top}L${w*.46} 0Z`,fill,{line:1.2})
    k.dots(`M${w*.08} 0V${-h+2}H${w*.4}L${w*.46} 0Z`,.42)
    k.strokes([`M${-w*.18} -2V${-h+3}`,`M${w*.05} -2V${-h+3}`],.7)
    k.form(`M${-w*.7} 0h${w*1.400}v2.600h${-w*1.400}Z`,fill,{line:1.1})
    if (!broken) k.form(`M${-w*.7} ${-h-3}h${w*1.400}v3h${-w*1.400}Z`,fill,{line:1.1})
  })
}
export function gate(k, x, y, s = 1, {fill = 'red'} = {}) {
  k.at(x,y,s,() => {
    k.form('M-12 0L-10 -20H-7L-8 0Z M12 0L10 -20H7L8 0Z',fill,{line:1.2})
    k.form('M-10 -15H10V-12.600H-10Z',fill,{line:1})
    k.form('M-16 -24Q0 -20 16 -24L14.500 -19.500Q0 -17.500 -14.500 -19.500Z',fill,{line:1.3})
    k.dots('M2 -21.500Q10 -22 16 -24L14.500 -19.500Q8 -18.500 2 -18.200Z M12 0L10 -20H8.600L10 0Z',.42)
  })
}

// --- Water -------------------------------------------------------------------------------

// Small bows on the open sea
export const ripples = (k, x, y, s = 1, tint = 'deep') => k.at(x,y,s,() => k.strokes(['M-12 0Q-8 -5 -4 0Q0 -5 4 0Q8 -5 12 0','M-4 6Q0 2 4 6Q8 2 12 6'],1.2,tint))
export function boat(k, x, y, s = 1, {hull = 'wood', sail = 'cloud', flip} = {}) {
  k.at(x,y,s,() => {
    k.line('M0 -3V-24',1.6,'ink',true)
    k.form('M1.500 -23Q12 -15 13 -6Q7 -7.500 1.500 -6Z',sail,{line:1.2})
    k.form('M-1.500 -20Q-8 -13 -9 -6Q-5 -7 -1.500 -6Z',sail,{line:1.1,dots:.18})
    k.form('M-13 -4H14L10 3H-9Z',hull,{line:1.3})
    k.dots('M2 -4H14L10 3H2Z',.4)
  },{flip})
}
// A sailing ship. The reel on its sail is the sign of this page.
export function ship(k, x, y, s = 1, {hull = 'wood', sail = 'cloud', flag = 'red', flip, reel = true} = {}) {
  k.at(x,y,s,() => {
    k.strokes(['M-19 -10V-52','M4 -10V-64','M23 -9V-44'],2.2)
    k.strokes(['M4 -60L-26 -14','M4 -60L30 -12','M23 -42L40 -17','M-19 -50L-34 -16'],.8)
    for (const [px,py,w,h] of [[-19,-47,11,12],[-19,-33,13,14],[23,-41,10,11],[23,-28,12,13],[4,-60,14,15]]) {
      k.form(`M${px-w} ${py}H${px+w}Q${px+w+3.500} ${py+h*.55} ${px+w*.95} ${py+h}Q${px} ${py+h+3.500} ${px-w*.95} ${py+h}Q${px-w+3} ${py+h*.5} ${px-w} ${py}Z`,sail,{line:1.3})
      k.shade(`M${px-w} ${py}H${px+w}Q${px+w+3.500} ${py+h*.55} ${px+w*.95} ${py+h}Q${px} ${py+h+3.500} ${px-w*.95} ${py+h}Q${px-w+3} ${py+h*.5} ${px-w} ${py}Z`,(u,v) => (u*.7+v*.5-.62)*.9)
    }
    const main = 'M-13 -43H21Q25 -32 20.500 -22Q4 -17.500 -12.500 -22Q-9 -33 -13 -43Z'
    k.form(main,sail,{line:1.5})
    k.shade(main,(u,v) => (u*.7+v*.5-.66)*.9)
    if (reel) {
      k.form(oval(4,-32,7.500),flag,{line:1.2})
      k.form(oval(4,-32,2.600),sail,{line:1})
      for (let i=0; i<3; i++) k.at(4,-32,1,() => k.flat('M-1 -6.500H1V-4H-1Z',sail),{turn:i*TAU/3})
    }
    k.form('M-36 -17Q-34 -13 -28 -12Q0 -8 24 -11L36 -18Q38 -14 34 -7Q30 2 22 5H-22Q-31 1 -36 -17Z',hull,{line:1.6})
    k.dots('M-33 -8Q0 -2 36 -11L34 -7Q30 2 22 5H-22Q-30 1 -33 -8Z',.4)
    k.strokes(['M-33 -11.500Q0 -5 36 -14'],1.1)
    k.flat(oval(-18,-4,1.500)+oval(-8,-3.200,1.500)+oval(2,-3,1.500)+oval(12,-3.500,1.500),'ink')
    k.line('M35 -17L50 -25',1.8)
    k.at(4,-62,1,() => banner(k,0,0,.75,{fill:flag,high:9}))
  },{flip})
}
// An island seen from above and a little from the front: a beach, cliffs and the land on top.
// Returns the shape of its beach, the water draws its lines around it.
export function coast(roll, rx, ry, {n = 15, rough = .13, turn = 0} = {}) {
  let last = 0
  return flow(Array.from({length:n},(_,i) => {
    // Bays and capes: every point steps back from the one before.
    const a = (i+roll.of(-.22,.22))/n*TAU+turn, step = roll.of(.25,1)*rough*(last>0 ? -1 : 1), r = 1+(last = step)
    return [Math.cos(a)*rx*r,Math.sin(a)*ry*r]
  }),true)
}
export const shifted = (points, dx, dy, grow = 1) => points.map(([x,y]) => [x*grow+dx,y*grow+dy])
export function land(k, points, {top = 'leaf', cliff = 'stone', high = 9, beach = 'sand', lines = true} = {}) {
  if (beach) k.form(shifted(points,0,high+1,1.100),beach,{line:1.300})
  let left = 0, right = 0
  points.forEach(([x],i) => { if (x<points[left][0]) left = i; if (x>points[right][0]) right = i })
  const n = points.length, walk = (from, to) => { const list = []; for (let i=from; ; i=(i+1)%n) { list.push(points[i]); if (i===to) return list } }
  // Points run clockwise on the screen: from the left end over the top to the right end.
  const upper = walk(left,right), lower = walk(right,left).map(([x,y]) => [x,y+high]), body = [...upper,...lower]
  k.form(body,cliff,{line:1.600})
  if (high>3) {
    k.shade(body,(u,v,x) => Math.max(0,u-.28)*.75)
    if (lines) k.strokes(lower.filter((_,i) => i%3===1).map(([x,y],i) => `M${x} ${y-high+1}L${x+(i%2 ? .8 : -.8)} ${y-high*(i%3 ? .45 : .2)}`),1)
  }
  k.form(points,top,{line:1.300})
}

// --- Things ------------------------------------------------------------------------------

export function crane(k, x, y, s = 1, {fill = 'gold', flip} = {}) {
  k.at(x,y,s,() => {
    k.form('M-3 0L-1.500 -30H1.500L3 0Z',fill,{line:1.1})
    k.strokes(['M-2.700 -5L2.200 -12','M2.500 -6L-2 -14','M-2 -15L1.800 -22','M2 -16L-1.500 -24'],.8)
    k.form('M-9 -30L22 -36V-33.500L-9 -27Z',fill,{line:1.1})
    k.form('M-11 -31h5v6h-5Z','stone',{line:1})
    k.strokes(['M0 -38L20 -35.500','M0 -38L-8 -30','M0 -38V-30','M19 -34V-20'],.9)
    k.form('M16.500 -20h5v4h-5Z','wood',{line:.9})
  },{flip})
}
export const steam = (k, x, y, s = 1) => k.at(x,y,s,() => k.strokes(['M-5 0Q-8 -4 -5 -8T-5 -16','M0 -2Q-3 -7 0 -11T0 -21','M5 0Q2 -4 5 -8T5 -16'],1.5))
export function bubble(k, x, y, r = 6) {
  k.at(x,y,1,() => {
    k.flat(oval(0,0,r),'paper',.5)
    k.line(oval(0,0,r),1)
    k.strokes([`M${-r*.6} ${-r*.2}Q${-r*.5} ${-r*.65} ${-r*.1} ${-r*.7}`],1.3,'paper')
  })
}
export function rainbow(k, x, y, r = 24) {
  k.at(x,y,1,() => {
    const ring = (out, into) => `M${-out} 0A${out} ${out} 0 0 1 ${out} 0H${into}A${into} ${into} 0 0 0 ${-into} 0Z`
    for (const [i,fill] of ['red','gold','leaf','water'].entries()) k.form(ring(r-i*r*.13,r-(i+1)*r*.13),fill,{line:1})
    k.dots(ring(r,r*.48),.12)
  })
}
export function mushroom(k, x, y, s = 1, cap = 'red') {
  k.at(x,y,s,() => {
    k.form('M-3 0Q-2 -6 -2.500 -11H2.500Q2 -6 3.500 0Z','wall',{line:1.1})
    k.form('M-11 -10Q-9 -21 0 -21Q9 -21 11 -10Q0 -6.500 -11 -10Z',cap,{line:1.3})
    k.flat(oval(-4,-15,2,1.700)+oval(3,-17.500,1.700,1.300)+oval(5.500,-12,1.600,1.300),'cloud')
    k.dots('M1 -21Q9 -21 11 -10Q6 -8.500 2 -8.300Q5 -14 1 -21Z',.4)
  })
}
export function sign(k, x, y, s = 1, boards = 3) {
  k.at(x,y,s,() => {
    k.line('M0 0V-26',2.2,'ink',true)
    for (let i=0; i<boards; i++) k.at(0,-23+i*6.500,1,() => {
      k.form('M-9 -2.500H6L10 0L6 2.500H-9Z',['wood','gold','red','leaf'][i%4],{line:1.1})
    },{turn:[-.14,.1,-.05,.16][i%4],flip:i%2===1})
  })
}
// A round arena with arches, seen from above
export function arena(k, x, y, w = 50, h = 22, {wall = 'wall', floor = 'sand', arches = 9, rows = 2} = {}) {
  k.at(x,y,1,() => {
    const rx = w/2, ry = rx*.36
    k.form(`M${-rx} ${-h}V0A${rx} ${ry} 0 0 0 ${rx} 0V${-h}Z`,wall,{line:1.5})
    k.shade(`M${-rx} ${-h}V0A${rx} ${ry} 0 0 0 ${rx} 0V${-h}Z`,u => (u-.45)*.9)
    let d = ''
    for (let row=0; row<rows; row++) for (let i=0; i<arches; i++) {
      const a = (i+.5)/arches*Math.PI, px = -Math.cos(a)*rx, wide = Math.sin(a)*rx*Math.PI/arches*.27, base = Math.sin(a)*ry-h*(row+.14)/rows, tall = h/rows*.62
      if (wide>.5) d += `M${px-wide} ${base}V${base-tall+wide}A${wide} ${wide} 0 0 1 ${px+wide} ${base-tall+wide}V${base}Z`
    }
    hole(k,d)
    if (rows>1) k.strokes([`M${-rx} ${-h/2}A${rx} ${ry} 0 0 0 ${rx} ${-h/2}`],1)
    k.form(oval(0,-h,rx,ry),wall,{line:1.4})
    k.form(oval(0,-h+1,rx*.72,ry*.68),floor,{line:1.2})
    k.shade(oval(0,-h+1,rx*.72,ry*.68),(u,v) => (.62-v)*.9)
  })
}
export function wheel(k, x, y, r = 20, fill = 'red') {
  k.at(x,y,1,() => {
    k.strokes([`M${-r*.55} 0L0 ${-r*1.25}L${r*.55} 0`],2)
    k.at(0,-r*1.25,1,() => {
      k.line(oval(0,0,r),1.6)
      k.line(oval(0,0,r*.82),.9)
      const spokes = []
      for (let i=0; i<8; i++) { const a = i*TAU/8+.2; spokes.push(`M0 0L${Math.cos(a)*r} ${Math.sin(a)*r}`) }
      k.strokes(spokes,.9)
      for (let i=0; i<8; i++) { const a = i*TAU/8+.2; k.form(box(Math.cos(a)*r-2.500,Math.sin(a)*r-1,5,4.500),i%2 ? fill : 'gold',{line:.9}) }
      k.form(oval(0,0,2),fill,{line:1})
    })
  })
}
export function cassette(k, x, y, s = 1, fill = 'red') {
  k.at(x,y,s,() => {
    k.form('M-20 0L-22 -23L18 -27L21 -4Z','ink',{line:1.2})
    k.form('M-17.500 -13L-18.500 -20.500L15 -23.800L16 -16.500Z',fill,{line:1})
    k.form('M-12 -4L-12.500 -10.500L11.500 -13L12.500 -6.200Z','wall',{line:1})
    for (const px of [-7,6.500]) { k.form(oval(px,-8.700-px*.1,2.700),'cloud',{line:1}); k.flat(oval(px,-8.700-px*.1,.9),'ink') }
  })
}
export function sun(k, x, y, r, {fill = 'gold', rays = 16} = {}) {
  k.at(x,y,1,() => {
    const list = []
    for (let i=0; i<rays; i++) { const a = i*TAU/rays, far = r*(i%2 ? 1.45 : 1.75); list.push(`M${Math.cos(a)*r*1.18} ${Math.sin(a)*r*1.18}L${Math.cos(a)*far} ${Math.sin(a)*far}`) }
    k.strokes(list,2)
    k.form(oval(0,0,r),fill,{line:1.5})
    k.shade(oval(0,0,r),(u,v) => (u*.5+v*.6-.62)*.9)
  })
}

// --- In town -----------------------------------------------------------------------------

// The front of a building with rows of windows. "lit" are the windows with light, counted from
// the upper left.
export function block(k, x, y, w, h, {wall = 'wall', cap = wall, rows = 3, cols = 4, lit = [], light = 'gold', glass = 'ink', foot = 0, tall = .5, wide = .5, side = .3} = {}) {
  k.at(x,y,1,() => {
    k.form(`M${-w/2} 0V${-h}H${w/2}V0Z`,wall,{line:1.500})
    k.dots(`M${w*(.5-side)} 0V${-h}H${w/2}V0Z`,.34)
    if (cap) k.form(box(-w/2-2.500,-h-4,w+5,5),cap,{line:1.200})
    const dx = w/(cols+.3), dy = (h-foot)/(rows+.24), dark = [], bright = []
    for (let i=0; i<rows*cols; i++) {
      const px = -w/2+dx*(i%cols+.65), py = -h+dy*(Math.floor(i/cols)+.62)
      ;(lit.includes(i) ? bright : dark).push(box(px-dx*wide/2,py-dy*tall/2,dx*wide,dy*tall))
    }
    if (dark.length) k.flat(dark.join(''),glass)
    for (const d of bright) k.form(d,light,{line:1})
  })
}
// A house front with a pointed roof. "beams" is timber on the wall, "step" a roof like stairs.
export function gable(k, x, y, w, h, {wall = 'wall', roof = 'red', beams, step, high = .55, rows = 2, cols = 2, lit = [], light = 'gold', door = true} = {}) {
  k.at(x,y,1,() => {
    const top = w*high, r = w/2
    if (step) {
      const n = 4; let d = `M${-r} 0V${-h}`
      for (let i=0; i<n; i++) d += `v${-top/n}h${(r-w*.09)/n}`
      d += `v${-top*.14}h${w*.18}v${top*.14}`
      for (let i=0; i<n; i++) d += `h${(r-w*.09)/n}v${top/n}`
      k.form(d+`V0Z`,wall,{line:1.500})
    } else k.form(`M${-r} 0V${-h}L0 ${-h-top}L${r} ${-h}V0Z`,wall,{line:1.500})
    k.dots(step ? `M${w*.2} 0V${-h}H${r}V0Z` : `M${w*.16} 0V${-h-top*.68}L${r} ${-h}V0Z`,.34)
    const dy = h/(rows+(door ? .5 : .15)), windows = []
    if (beams) {
      const list = [`M${-r} ${-h}H${r}`,`M${-r+1} 0V${-h}`,`M${r-1} 0V${-h}`,`M0 ${-h}V${-h-top}`,`M${-r*.5} ${-h}L0 ${-h-top*.5}L${r*.5} ${-h}`]
      for (let i=1; i<rows; i++) list.push(`M${-r} ${-h+dy*i}H${r}`,`M${-r} ${-h+dy*i}L${-r*.72} ${-h+dy*(i-1)}`,`M${r} ${-h+dy*i}L${r*.72} ${-h+dy*(i-1)}`)
      k.strokes(list,2.100,beams===true ? 'wood' : beams)
    }
    for (let i=0; i<rows*cols; i++) {
      const px = cols>1 ? -r*.52+r*1.040*(i%cols)/(cols-1) : 0, py = -h+dy*(Math.floor(i/cols)+.52), own = Math.min(w/cols*.2,dy*.3)
      windows.push([box(px-own,py-own*1.150,own*2,own*2.300),lit.includes(i)])
    }
    k.flat(windows.filter(([,on]) => !on).map(([d]) => d).join('')+(door ? `M${-w*.09} 0V${-dy*.42}H${w*.09}V0Z` : ''),'ink')
    for (const [d,on] of windows) if (on) k.form(d,light,{line:1})
    if (!step) k.form(`M${-r-4} ${-h+4}L0 ${-h-top-1}L${r+4} ${-h+4}V${-h-3}L0 ${-h-top-8.500}L${-r-4} ${-h-3}Z`,roof,{line:1.300})
  })
}
export function car(k, x, y, s = 1, {fill = 'red', flip, van, light} = {}) {
  k.at(x,y,s,() => {
    if (light) k.flat('M21 -7L62 -13V3L21 -3Z',light,.6)
    k.form(van ? 'M-20 -3V-21H9L16 -12L21 -10V-3Z' : 'M-21 -3V-10L-13 -11.500L-8 -19H6L13 -11.500L21 -9.500V-3Z',fill,{line:1.400})
    k.dots(van ? 'M-20 -3V-9H21V-3Z' : 'M-21 -3V-7H21V-3Z',.34)
    k.flat(van ? 'M4 -19H8L13.500 -12H4Z' : 'M-9.500 -12L-6.500 -17H-1.500V-12Z M.5 -12V-17H5L9.500 -12Z','ink')
    for (const px of [-12,12]) { k.form(oval(px,-3,4.300),'ink',{line:1}); k.flat(oval(px,-3,1.700),'cloud') }
  },{flip})
}
// A tree without leaves
export function bare(k, x, y, s = 1, {flip} = {}) {
  k.at(x,y,s,() => {
    k.form('M-2.600 0C-1.500 -8 -2.500 -16 -1.500 -24L1.500 -24C1 -16 2.200 -8 3 0Z','wood',{line:1.100})
    k.strokes(['M0 -22Q-1 -32 -7 -41','M0 -22Q3 -33 2 -46','M.5 -20Q8 -26 12 -38','M-1 -17Q-9 -21 -14 -31','M-4 -36Q-9 -37 -13 -43','M2 -35Q6 -40 7 -46','M8 -28Q14 -29 18 -34','M-9 -24Q-14 -24 -18 -27','M2 -40Q-1 -45 -2 -50'],1.700)
  },{flip})
}
export function fence(k, x, y, w, h = 14, {step = 6, tint = 'ink'} = {}) {
  k.at(x,y,1,() => {
    const list = [`M${-w/2} ${-h*.24}H${w/2}`,`M${-w/2} ${-h*.78}H${w/2}`], n = Math.round(w/step)
    for (let i=0; i<=n; i++) list.push(`M${-w/2+w*i/n} 0V${-h}`)
    k.strokes(list,1.300,tint)
  })
}
export function streetlamp(k, x, y, h = 34, {light = 'gold', flip} = {}) {
  k.at(x,y,1,() => {
    k.line(Object.assign([[0,0],[0,-h],[3,-h-4],[9,-h-5]],{closed:false}),1.900,'ink',true)
    k.form(`M6 ${-h-6}H15L17 ${-h-1}H4.500Z`,light,{line:1.100})
  },{flip})
}
