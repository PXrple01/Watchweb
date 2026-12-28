// Edition 9, the night sky: whoever turns it back sees the stars draw their circles, like on
// a photo that was exposed for a whole year. The rest is an old star chart in gold and blue.
import { souvenir } from './souvenirs.js'
import { tone, noise, bell } from '../sound.js'

const twinkle = (out, t, pitch = 1) => [0,4,7,12,16].forEach((step,i) => bell(out,t+i*.07,880*pitch*2**(step/12),.9,.02))
const drift = (out, t) => { noise(out,t,1.3,300,1500,.05,{q:.6,attack:.6}); bell(out,t+.5,1318,1.6,.02) }
const deep = (out, t) => { tone(out,t,1.8,82,110,.12,{attack:.6}); tone(out,t,1.8,164,221,.05,{attack:.8}); noise(out,t,1.6,200,2600,.04,{q:.5,attack:1}) }

const gold = '#f3d08a'
// A star with four rays, and a line that is drawn from one star to the next
const ray = (x, y, r) => { const s = r*.13; return `M${x} ${y-r}Q${x+s} ${y-s} ${x+r} ${y}Q${x+s} ${y+s} ${x} ${y+r}Q${x-s} ${y+s} ${x-r} ${y}Q${x-s} ${y-s} ${x} ${y-r}z` }
const figure = (lines, size, seed = 1) => {
  const seen = new Set(), stars = []
  lines.forEach(line => line.forEach(([x,y],i) => { const key = x+' '+y; if (seen.has(key)) return; seen.add(key); const big = Math.abs(Math.sin((x*3+y*7+seed)*12.9)); stars.push(`<path class="star" style="--i:${stars.length}" d="${ray(x,y,+(size*(.55+big*.9)).toFixed(2))}"/>`) }))
  return `<g class="lines">${lines.map((line,i) => `<path pathLength="1" style="--i:${i}" d="M${line.map(p => p.join(' ')).join('L')}"/>`).join('')}</g>${stars.join('')}`
}
// Numbers as constellations, every digit is 3 wide and 6 high
const digits = [[[0,1.2],[.9,0],[2.2,0],[3,1.300],[3,4.700],[2.1,6],[.8,6],[0,4.800],[0,1.2]],[[.2,1.300],[1.700,0],[1.700,6]],[[0,1.300],[.9,.1],[2.300,0],[3,1.400],[2.300,3],[0,6],[3,6]],[[.1,.6],[1.400,0],[2.700,.6],[2.600,2.100],[1.300,2.800],[2.900,3.700],[2.800,5.300],[1.300,6],[0,5.300]],[[2.200,6],[2.300,0],[0,4.100],[3,4.100]],
  [[2.800,0],[.5,0],[.2,2.700],[1.700,2.300],[3,3.500],[2.600,5.300],[1.200,6],[0,5.300]],[[2.500,0],[.8,1.700],[0,3.900],[.5,5.500],[1.700,6],[3,4.900],[2.600,3.300],[1.300,2.900],[0,3.900]],[[0,0],[3,0],[1.900,2.600],[1,6]],[[1.500,2.800],[.2,1.600],[.7,.2],[2.200,0],[2.800,1.300],[1.500,2.800],[.1,4.200],[.6,5.700],[2.200,6],[3,4.500],[1.500,2.800]],[[2.900,2.100],[1.600,3.100],[.2,2.300],[.3,.8],[1.500,0],[2.800,.7],[2.900,2.100],[2.300,4.300],[.9,6]]]
function number(value) {
  let x = 0
  const lines = [...String(value)].map(sign => { const line = digits[sign].map(([a,b]) => [+(a+x).toFixed(1),b]); x += sign==='1' ? 3.2 : 4.3; return line })
  return `<svg class="number" viewBox="-.7 -.7 ${(x+.1).toFixed(1)} 7.400" role="img" aria-label="${value}">${figure(lines,.3)}</svg>`
}
// The kinds of viewers as signs in the sky
const signs = {
  distance:[[[80,20],[50,38],[14,74]],[[80,20],[60,52],[36,88]],[[80,20],[52,24],[20,42]],[[80,20],[92,8]]],
  owl:[[[18,14],[38,28],[62,28],[82,14],[86,52],[72,80],[50,92],[28,80],[14,52],[18,14]],[[36,46],[50,58],[64,46]],[[50,58],[50,68]]],
  early:[[[4,72],[18,70],[26,48],[42,36],[58,36],[74,48],[82,70],[96,72]],[[50,24],[50,8]],[[22,34],[10,22]],[[78,34],[90,22]]],
  marathon:[[[12,36],[34,34],[46,50],[66,57],[88,66],[88,80],[14,80],[12,36]],[[40,46],[48,38]],[[52,53],[59,44]],[[12,36],[4,18],[24,24]]],
  zapper:[[[60,4],[26,54],[48,54],[38,96],[76,40],[54,40],[60,4]]],
  reader:[[[50,30],[30,20],[8,26],[8,80],[30,73],[50,83],[70,73],[92,80],[92,26],[70,20],[50,30],[50,83]]],
  judge:[[[50,8],[50,88]],[[28,92],[50,88],[72,92]],[[16,24],[50,18],[84,24]],[[16,24],[4,58],[28,58],[16,24]],[[84,24],[72,58],[96,58],[84,24]]],
  finisher:[[[24,95],[24,6],[82,16],[68,32],[84,50],[24,46]]],
  steady:[[[50,8],[50,88]],[[32,28],[50,26],[68,28]],[[12,56],[22,78],[50,88],[78,78],[88,56]]],
  gourmet:[[[12,42],[88,42],[76,74],[50,86],[24,74],[12,42]],[[38,32],[33,21],[41,9]],[[61,32],[56,21],[64,9]]]
}
// The moon, lit from the right. "part" is how much of it can be seen.
function moon(part, id) {
  const r = 46, wide = Math.abs(1-2*part)*r, lit = `M0-${r}A${r} ${r} 0 0 1 0 ${r}A${wide.toFixed(1)} ${r} 0 0 ${part<.5 ? 0 : 1} 0-${r}z`
  return `<svg viewBox="-50 -50 100 100" aria-hidden="true"><defs><clipPath id="${id}"><path d="${lit}"/></clipPath></defs><circle r="${r}" fill="#22315f"/>${part>.02 ? `<g clip-path="url(#${id})"><circle r="${r+1}" fill="#fff3cf"/><g fill="#e2cf9c"><circle cx="-16" cy="-18" r="13"/><circle cx="14" cy="8" r="9"/><circle cx="-9" cy="21" r="7"/><circle cx="26" cy="-18" r="6"/><circle cx="9" cy="32" r="5"/><circle cx="-32" cy="8" r="5"/><circle cx="33" cy="14" r="4"/></g></g>` : ''}</svg>`
}

// --- The song of the year: music of the spheres. The milky way lies on a lake, its stars are the
// notes, and a golden line makes a constellation of them. ---

function song(kit, sky) {
  const {t,blend} = kit, look = {tape:'#0c1738', line:'#f3d08a40', note:gold, star:'#fff6dc',
    inks:['#bcd0ff','#ffc7a6','#b9f0dc','#e6c0ff','#ffe2ad'], lanes:['#ff9f7a','#ffd98a','#8fd8c8','#8fb4ff']}
  const show = v => v.show(1,.6), dice = i => { const x = Math.sin(i*127.1)*43758.5453; return x-Math.floor(x) }, dust = Array.from({length:600},(_,i) => dice(i+1))
  // Everything that shines gets a halo. It is drawn once in every colour.
  const halos = new Map(), halo = color => {
    if (!halos.has(color)) {
      const [canvas,pen] = kit.paper(128,128), light = pen.createRadialGradient(64,64,0,64,64,64)
      light.addColorStop(0,color+'c0')
      light.addColorStop(.25,color+'4a')
      light.addColorStop(1,color+'00')
      pen.fillStyle = light
      pen.fillRect(0,0,128,128)
      halos.set(color,canvas)
    }
    return halos.get(color)
  }
  const glow = (pen, color, x, y, r) => pen.drawImage(halo(color),x-r,y-r,r*2,r*2)
  const shine = (v, color, x, y, r, turn = 0) => {
    const points = []
    for (let i=0; i<16; i++) {
      const far = i%2 ? r*.17 : i%4 ? r*.36 : r, angle = i*Math.PI/8+turn
      points.push([x+Math.cos(angle)*far,y+Math.sin(angle)*far])
    }
    v.shape(color,points)
  }
  // Little planets for playing along, lit from the left
  const globes = new Map(), globe = ink => {
    if (!globes.has(ink)) {
      const [canvas,pen] = kit.paper(140,140), light = pen.createRadialGradient(46,42,8,70,70,76)
      pen.beginPath()
      pen.arc(70,70,60,0,7)
      pen.clip()
      pen.fillStyle = ink
      pen.fillRect(0,0,140,140)
      for (const [y,tall] of [[26,9],[52,15],[84,7],[104,13]]) { pen.fillStyle = blend(ink,'#ffffff',.32); pen.fillRect(0,y,140,tall) }
      light.addColorStop(0,'#ffffff55')
      light.addColorStop(.35,'#ffffff00')
      light.addColorStop(1,'#050a1cd8')
      pen.fillStyle = light
      pen.fillRect(0,0,140,140)
      globes.set(ink,canvas)
    }
    return globes.get(ink)
  }
  // The ring of the telescope with its marks
  const ring = kit.paper(720,720)[0]
  {
    const pen = ring.getContext('2d')
    pen.translate(360,360)
    for (const [color,r,wide] of [['#a87a35',334,44],[gold,334,34],['#4a3210',312,2]]) {
      Object.assign(pen,{strokeStyle:color,lineWidth:wide})
      pen.beginPath()
      pen.arc(0,0,r,0,7)
      pen.stroke()
    }
    for (let i=0; i<72; i++) {
      pen.fillStyle = '#4a3210'
      pen.fillRect(-1.5,-350,i%6 ? 2 : 4,i%6 ? 13 : 24)
      pen.rotate(Math.PI/36)
    }
  }
  let before = 0, heaven
  return kit.tape({
    name:t('Sphärenmusik','Music of the spheres'), look, font:'600 100px "Josefin Sans"', settles:2200,
    tall:[[.53,.49,.79,.43,.44,.5],[.45,.41,.83,.43,.46,.5]],
    bend:(d, v) => Math.sin(d*.55)*.5*Math.min(1,Math.abs(d)*.5)*(1-v.tilt*.75),
    html:`<h2>${t('Sphärenmusik','Music of the spheres')}</h2><p class="text">${t('Jede Folge ist ein Stern: je besser deine Bewertung, desto höher der Ton. Jeder Titel hat seine eigene Band, und am Ende leuchtet deine Nummer eins.','Every episode is a star: the better your rating, the higher the note. Every title has its own band, and in the end your number one shines.')}</p>`,
    sign:({name, rank}) => kit.letters(name,{font:'600 120px "Josefin Sans"', fill:gold, rank:String(rank), rankFill:'#f4efe1', lead:1, most:15}),
    // Antique charts drew the figure behind its stars.
    develop(title, i) {
      const {thing} = title, [canvas,pen] = kit.paper(thing.width,thing.height)
      pen.drawImage(thing,0,0)
      const image = pen.getImageData(0,0,canvas.width,canvas.height), {data} = image
      for (let n=0; n<data.length; n+=4) {
        const light = (data[n]*.3+data[n+1]*.59+data[n+2]*.11)/255
        data[n] = 34+light*180
        data[n+1] = 58+light*170
        data[n+2] = 118+light*137
      }
      pen.putImageData(image,0,0)
      title.ghost = canvas
      title.points = corners(thing,8+title.rank%3*2,kit.dice(i+kit.f.year))
    },
    spots(v) { const {u,spots} = show(v); return spots.map(([x,y,size],i) => [x,y-(i ? 6 : 4)*u,size*(i ? .92 : 1.06)]) },
    turn(act, old) { before = old },
    back(pen, v) {
      const {W,H,cut} = v, {width,height} = pen.canvas
      // The sky takes a while, so it is only painted once.
      if (heaven?.width!==width || heaven.height!==height) {
        heaven = kit.paper(width,height)[0]
        const own = heaven.getContext('2d')
        own.scale(width/W,height/H)
        sky(own,W,H*1.02,4)
      }
      pen.drawImage(heaven,0,0,W,H)
      const water = pen.createLinearGradient(0,cut,0,H), hills = (color, seed, high) => {
        pen.fillStyle = color
        pen.beginPath()
        pen.moveTo(-9,cut+2)
        for (let i=0; i<=60; i++) {
          const x = i/60, side = Math.abs(x-.5)*2
          pen.lineTo(x*W,cut-H*high*(.2+side*.8)*(.55+.3*Math.sin(x*9+seed)+.15*Math.sin(x*23+seed*2)))
        }
        pen.lineTo(W+9,cut+2)
        pen.fill()
      }
      hills('#12224a',1,.085)
      hills('#0b1836',4,.055)
      water.addColorStop(0,'#1a3266')
      water.addColorStop(.3,'#0f1f48')
      water.addColorStop(1,'#060c22')
      pen.fillStyle = water
      pen.fillRect(0,cut,W,H-cut)
      // Glitter on the water, close to the shore
      for (let i=0; i<90; i++) {
        const deep = dust[i]**2, y = cut+3+deep*(H-cut)*.8, wide = (10+dust[i+99]*50)*(.4+deep*2)
        pen.globalAlpha = (.1+dust[i+199]*.2)*(1-deep*.7)
        v.box('#9fb8ff',dust[i+299]*W-wide/2,y,wide,1+deep*1.4,1)
      }
      pen.globalAlpha = 1
    },
    behind(pen, v) {
      const {x,top,high} = show(v), y = top+high/2, r = high*.44, part = Math.min(1,v.since/700)
      pen.globalAlpha = .55+.2*v.beat
      glow(pen,gold,x,y,high*.95)
      pen.globalAlpha = 1
      pen.save()
      pen.beginPath()
      pen.arc(x,y,r,0,7)
      pen.clip()
      for (const [i,alpha] of [[before,1],[v.act,part]]) {
        const {picture} = v.titles[i], tall = r*2*(1.12-.12*part), wide = tall*picture.width/picture.height
        pen.globalAlpha = alpha
        pen.drawImage(picture,x-wide/2,y-tall/2,wide,tall)
      }
      pen.restore()
      pen.globalAlpha = 1
      pen.save()
      pen.translate(x,y)
      pen.rotate(v.run*.12)
      pen.drawImage(ring,-high/2,-high/2,high,high)
      pen.restore()
    },
    // The titles are constellations. The one that plays shines in its own colours.
    member(pen, v, {title,x,floor,size,on,i}) {
      const {thing,ghost,points} = title, scale = size/Math.max(thing.width,thing.height), [w,h] = [thing.width*scale,thing.height*scale], y = floor-h/2+(kit.still() ? 0 : Math.sin(v.time*.9+i*2)*size*.02), left = x-size/2, top = y-size/2
      if (!points) return
      if (on) {
        pen.globalAlpha = on*(.5+.3*v.beat)
        glow(pen,look.inks[i%5],x,y,size*.95)
      }
      pen.globalAlpha = 1-on*.4
      pen.drawImage(ghost,x-w/2,y-h/2,w,h)
      pen.globalAlpha = on
      if (on) pen.drawImage(thing,x-w/2,y-h/2,w,h)
      // Its line is drawn once more when it is its turn.
      const drawn = (on ? Math.min(1,v.since/2000) : 1)*(points.length-1), at = ([a,b]) => [left+a/100*size,top+b/100*size]
      Object.assign(pen,{strokeStyle:gold,lineWidth:Math.max(1.1,size*.012),lineJoin:'round',globalAlpha:.6+.4*on})
      pen.beginPath()
      for (let n=0; n<=drawn; n++) pen.lineTo(...at(points[n]))
      if (drawn%1) { const [a,b] = [at(points[Math.floor(drawn)]),at(points[Math.ceil(drawn)])]; pen.lineTo(a[0]+(b[0]-a[0])*(drawn%1),a[1]+(b[1]-a[1])*(drawn%1)) }
      pen.stroke()
      pen.globalAlpha = 1
      points.slice(1).forEach((point,n) => { if (n<drawn) shine(v,'#fff6dc',...at(point),size*(.05+.02*(n%3))*(1+on*v.beat*.35)) })
    },
    tape(pen, v) {
      for (const [wide,color] of [[1.16,'#7f9bff14'],[1,'#7f9bff18'],[.8,'#9fb2ff18'],[.52,'#c9d4ff14']]) v.fill(color,-wide,wide,v.near,v.far)
      // Thousands of stars are on their way.
      v.rows(.2,(d,k) => {
        for (let n=0; n<5; n++) {
          const a = dust[Math.abs(k*5+n)*7%600], b = dust[Math.abs(k*5+n)*13%600], c = dust[Math.abs(k*5+n)*29%600], [x,y,s] = v.at((a+b+c-1.5)*1.25,d+a*.2), r = Math.min(2.4,Math.max(.5,s*.0026*(1+b*2)))
          pen.globalAlpha = v.fog(d)*(.25+c*.6)
          v.box(c>.8 ? '#ffe2ad' : '#e4ebff',x-r/2,y-r/2,r,r,r/2)
        }
      },v.near,v.far)
      pen.globalAlpha = 1
    },
    line(pen, v, {d,bar}) { v.fill(bar ? '#f3d08a70' : '#f3d08a26',-1.04,1.04,d-.005,d+(bar ? .012 : .006)) },
    lay(pen, v, {image,wide,from,to}) { v.print(image,-wide/2,wide/2,from,to) },
    thread(pen, v, seen) {
      Object.assign(pen,{strokeStyle:gold,lineJoin:'round'})
      for (let i=1; i<seen.length; i++) {
        const [a,b] = [seen[i-1],seen[i]]
        if (a.part!==b.part || b.from-a.from>2.6 || a.from<-.7) continue
        const [x,y,s] = v.at(a.x,a.from,.04), [X,Y] = v.at(b.x,b.from,.04)
        pen.globalAlpha = v.fog(b.from)*(a.gone ? .5*Math.max(0,1+a.from*1.3) : .75)
        pen.lineWidth = Math.max(1,s*.006)
        pen.beginPath()
        pen.moveTo(x,y)
        pen.lineTo(X,Y)
        pen.stroke()
      }
      pen.globalAlpha = 1
    },
    // Long notes are comets.
    note(pen, v, {x,from,to,ink,star,lit,hot,gone,soft}) {
      // Whatever has passed the line fades like an ember.
      const base = pen.globalAlpha*(gone ? Math.max(0,1+from*1.3) : 1), start = Math.max(v.near,lit ? Math.max(0,from) : from), [X,Y,s] = v.at(x,start,.04), r = s*(star ? .17 : soft ? .085 : .11)*(1+hot*.7)
      if (base<.01) return
      if (to-from>.3 && !gone) {
        pen.globalAlpha = base*(lit ? .8 : .4)
        const side = r*.36, points = []
        for (let i=0; i<=8; i++) { const [a,b] = v.at(x,start+(to-start)*i/8,.04); points.push([a,b,side*(1-i/8)]) }
        v.shape(ink,[...points.map(([a,b,w]) => [a-w,b]),...points.toReversed().map(([a,b,w]) => [a+w,b])])
      }
      pen.globalAlpha = base*(gone ? .25 : .6+hot*.4)
      glow(pen,ink,X,Y,r*(2.1+hot*1.6))
      pen.globalAlpha = base*(gone ? .4 : 1)
      shine(v,gone ? ink : blend(ink,'#ffffff',lit ? .8 : .35),X,Y,r)
    },
    // The four lanes are strings.
    tracks(pen, v) { for (let i=0; i<4; i++) v.fill('#f3d08a66',-.665+i*.44,-.655+i*.44,v.near,v.far) },
    press(pen, v, lane, ink, much) {
      pen.globalAlpha *= much
      v.fill(ink+'2e',-.86+lane*.44,-.46+lane*.44,-.2,4)
      // Whoever plucks a string sees it swing.
      Object.assign(pen,{strokeStyle:ink,lineWidth:3})
      pen.beginPath()
      for (let i=0; i<=26; i++) {
        const d = i/26*5
        pen.lineTo(...v.at(-.66+lane*.44+Math.sin(d*7+v.time*46)*.022*much*Math.min(1,d),d).slice(0,2))
      }
      pen.stroke()
    },
    pad(pen, v, {x,ink,much}) {
      const [X,Y,wide] = v.disc(x,0,.185)
      Object.assign(pen,{strokeStyle:ink,lineWidth:Math.max(2,wide*.07),fillStyle:'#0c1738b0'})
      pen.fill()
      pen.stroke()
      pen.globalAlpha *= much
      glow(pen,ink,X,Y,wide*1.7)
    },
    gem(pen, v, {x,d,ink,star,lost}) {
      const [X,Y,s] = v.at(x,d,.12), r = s*.145, base = pen.globalAlpha
      pen.globalAlpha = base*(lost ? .3 : 1)
      if (star) glow(pen,gold,X,Y,r*2.6)
      pen.drawImage(globe(star ? gold : ink),X-r*1.16,Y-r*1.16,r*2.32,r*2.32)
      // The golden ones have a ring.
      if (star) {
        Object.assign(pen,{strokeStyle:'#fff6dc',lineWidth:r*.16})
        pen.beginPath()
        pen.ellipse(X,Y,r*1.62,r*.4,-.28,-.35,Math.PI+.35)
        pen.stroke()
      }
    },
    tail(pen, v, {x,from,to,ink,held,lost}) {
      pen.globalAlpha *= lost ? .2 : held ? .9 : .5
      v.fill(ink,x-.03,x+.03,from,to)
    },
    head(pen, v) {
      pen.globalAlpha *= .75+.25*v.beat
      v.fill(gold,-1.05,1.05,-.006,.01)
      for (let i=0; i<=20; i++) v.fill(gold,-1+i*.1-.003,-1+i*.1+.003,.01,i%5 ? .045 : .09)
    },
    spark(pen, v, {x,age,size,ink,star,seed}) {
      const [X,Y,s] = v.at(x,0,.05), far = 1-(1-age)**3, r = size*s, base = 1-age
      pen.globalAlpha = base
      glow(pen,ink,X,Y,r*(1+far))
      shine(v,'#fff6dc',X,Y,r*(.5+far*.7)*base,age*.5)
      Object.assign(pen,{strokeStyle:ink,lineWidth:Math.max(1,2.4*base)})
      pen.beginPath()
      pen.ellipse(X,Y,r*(.4+far),r*(.4+far)*.5,0,0,7)
      pen.stroke()
      for (let i=0; i<(star ? 12 : 6); i++) {
        const angle = seed*7+i*Math.PI*2/(star ? 12 : 6), out = r*(.5+far*1.1)
        shine(v,ink,X+Math.cos(angle)*out,Y+Math.sin(angle)*out*.7-far*s*.08,s*.03*base+1)
      }
    }
  })
}

function scenes(kit) {
  const {f,t,escape,point,whole,head} = kit, {best,list,top,times} = f, kind = kit.kind
  const quiz = kit.ask('latest','oldest','amount'), {upright} = kit
  const sky = '<canvas class="sky" aria-hidden="true"></canvas>'

  // The sky behind everything: thousands of small stars and the milky way
  function paint(pen, w, h, seed) {
    const roll = kit.dice(seed), light = pen.createLinearGradient(0,0,0,h), bell = () => (roll()+roll()+roll()+roll()-2)/2
    light.addColorStop(0,'#060a1e')
    light.addColorStop(.55,'#0c1738')
    light.addColorStop(1,'#1a3560')
    pen.fillStyle = light
    pen.fillRect(0,0,w,h)
    const angle = -.55+seed*.31, far = Math.hypot(w,h), dot = (x, y, r, color, alpha) => { pen.globalAlpha = alpha; pen.fillStyle = color; pen.beginPath(); pen.arc(x,y,r,0,7); pen.fill() }
    for (let i=0; i<70; i++) { const along = (roll()-.5)*far, off = bell()*far*.09, x = w/2+Math.cos(angle)*along-Math.sin(angle)*off, y = h*.45+Math.sin(angle)*along+Math.cos(angle)*off, r = far*(.05+roll()*.07), glow = pen.createRadialGradient(x,y,0,x,y,r); glow.addColorStop(0,i%4 ? '#7f9bff14' : '#ffb99a12'); glow.addColorStop(1,'#0000'); pen.globalAlpha = 1; pen.fillStyle = glow; pen.fillRect(x-r,y-r,r*2,r*2) }
    for (let i=0; i<1700; i++) { const along = (roll()-.5)*far, off = bell()*far*.12; dot(w/2+Math.cos(angle)*along-Math.sin(angle)*off,h*.45+Math.sin(angle)*along+Math.cos(angle)*off,.35+roll()*.5,'#dfe6ff',.16+roll()*.4) }
    for (let i=0; i<420; i++) dot(roll()*w,roll()*h,.4+roll()**6*1.9,['#fff','#cfdcff','#ffe9c4'][Math.floor(roll()*3)],.35+roll()*.6)
    pen.globalAlpha = 1
  }
  const backdrop = (el, seed) => kit.surface(el.querySelector('.sky'),(pen,w,h) => paint(pen,w,h,seed))

  // How far light gets. It starts at the sun, the times are hours.
  const time = f.seconds/3600, stops = [[.139,t('Erde','Earth'),t('8 Minuten','8 minutes')],[.72,'Jupiter',t('43 Minuten','43 minutes')],[1.33,'Saturn',t('80 Minuten','80 minutes')],[4.17,t('Neptun','Neptune'),t('4 Stunden','4 hours')],
    [24+(f.year-2026)*.5,'Voyager 1',kit.hours(Math.round(24+(f.year-2026)*.5))],[277,t('Oortsche Wolke','Oort cloud'),t('12 Tage','12 days')],[37200,'Proxima Centauri',t('4 Jahre','4 years')]]
  const far = time*1.0792528, passed = stops.filter(([hours]) => hours<=time).length
  // Every stop with its distance from the beam, half its height, half its width and its picture
  const planets = [[-74,17,17,`<circle r="17" fill="#4aa3d8"/><path d="M-12-9q8-7 13-2t9 3-3 9-12 1-7-11zM2 9q6-3 9 1l-5 6q-6-2-4-7z" fill="#7ccf8d"/>`],[96,46,46,`<circle r="46" fill="#e8b98a"/><path d="M-44-14h88M-46 2h92M-42 18h84" stroke="#b9714a" stroke-width="7" clip-path="circle(46px)"/><ellipse cx="16" cy="14" rx="10" ry="6" fill="#d9573f"/>`],[-122,38,65,`<ellipse rx="66" ry="17" fill="none" stroke="#f3d08a" stroke-width="7" opacity=".85" transform="rotate(-18)"/><circle r="36" fill="#edd9a3"/><path d="M-35-6h70M-34 8h68" stroke="#c7a564" stroke-width="4"/><path d="M-63 19.500A66 17-18 0 0 63-19.500" fill="none" stroke="#f3d08a" stroke-width="7"/>`],[70,25,25,`<circle r="25" fill="#4c7dea"/><path d="M-23-6q20 6 44-2" stroke="#a9c5ff" stroke-width="3" fill="none"/>`],
    [-64,24,28,'<g fill="none" stroke="#e6ecff" stroke-width="3"><path d="M-16-10a18 18 0 0 0 32 0z" fill="#e6ecff"/><path d="M0-4v14M0 10l-22 16M0 10l26 12M0-10v-10"/></g>'],[70,0,0,''],[-52,26,20,`<path d="${ray(0,0,26)}" fill="#ff9f7a"/>`]]
  // The way of the light goes into the room that the words leave free. So all stops are in view in every window.
  function journey(el) {
    const svg = el.querySelector('.orbits'), {clientWidth:w,clientHeight:h} = kit.player.stage, free = el.querySelector('.words').offsetTop
    const size = upright ? Math.max(.62,Math.min(1,w/900)) : Math.min(w/1440,(free-152)/300), aside = upright ? w/900 : size, name = upright ? Math.min(26,Math.max(19,w*.027)) : Math.min(30,Math.max(19,w*.017))
    const axis = upright ? w/2 : 86+158*size+Math.max(0,free-152-300*size)*.45, place = (along, side) => upright ? [axis+side,along] : [along,axis+side]
    const from = upright ? Math.max(free*.2,176*size) : 330*size, to = upright ? free-46 : w*.93, way = [0,.156,.33,.477,.615,.766,1].map(part => from+(to-from)*part)
    const behind = (upright ? 294 : 420)*size, sun = (upright ? 156 : 210)*size, wide = (upright ? 240 : 330)*size, at = passed ? way[passed-1]+((way[passed] ?? to)-way[passed-1])*.52 : (sun+from)/2, [cx,cy] = place(-behind,0), [sx,sy] = place(sun-wide,0)
    svg.setAttribute('viewBox',`0 0 ${w} ${h}`)
    svg.style.setProperty('--name',`${name}px`)
    svg.innerHTML = `<defs><radialGradient id="sun"><stop offset=".6" stop-color="#ffe9a8"/><stop offset=".78" stop-color="#ffb84d"/><stop offset="1" stop-color="#ff8a3d00"/></radialGradient></defs>
      <g class="arcs">${way.map((along,i) => `<circle cx="${cx}" cy="${cy}" r="${along+behind}" class="${i<passed ? 'passed' : ''} ${i===5 ? 'cloud' : ''}"/>`).join('')}</g><circle cx="${sx}" cy="${sy}" r="${wide}" fill="url(#sun)"/>
      <path class="beam" pathLength="1" d="M${place(sun*.7,0).join(' ')}L${place(at,0).join(' ')}"/><path class="here" d="${ray(...place(at,0),34*size)}"/>
      ${stops.map(([,title,long],i) => {
        const [off,high,broad,picture] = planets[i], side = Math.sign(off), r = way[i]+behind, turn = off*aside/r, [x,y] = place(r*Math.cos(turn)-behind,r*Math.sin(turn)), cloud = i===5
        // Beside the stop, above or below it, and at the cloud behind its edge
        const [tx,ty,anchor] = upright ? cloud ? [0,32*size+name*.8,'start'] : [side*(broad*size+12),-name*.05,side>0 ? 'start' : 'end'] : cloud ? [32*size,0,'start'] : [0,side<0 ? -high*size-name*1.25-8 : high*size+name+6,'middle']
        return `<g class="planet ${i<passed ? 'passed' : ''}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><g transform="scale(${size.toFixed(3)})">${picture}</g><text x="${tx}" y="${ty}" text-anchor="${anchor}">${title}<tspan x="${tx}" dy="1.25em" class="long">${long}</tspan></text></g>`
      }).join('')}`
    // A long name stays inside the window.
    for (const text of svg.querySelectorAll('text')) { const {x,width} = text.getBBox(), left = text.parentNode.transform.baseVal[0].matrix.e+x, over = Math.max(0,10-left)-Math.max(0,left+width-w+10); if (over) text.setAttribute('transform',`translate(${over} 0)`) }
  }
  const goal = !passed ? t('Bis zur Erde braucht es acht Minuten.','It takes eight minutes to reach the Earth.') : passed===6 ? t('Angekommen ist es am Rand des Sonnensystems, wo die Kometen herkommen.','By now it is at the edge of the solar system, where the comets come from.') : passed===7 ? t('Es hat längst einen anderen Stern erreicht.','It reached another star long ago.') :
    t(`Jetzt ist es zwischen ${stops[passed-1][1]} und ${passed===5 ? 'der Oortschen Wolke' : stops[passed][1]}.`,`Now it is between ${stops[passed-1][1]} and ${passed===5 ? 'the ' : ''}${stops[passed][1]}.`)
  const most = times && times.months[times.strongest].seconds

  return [{
    id:'start', name:t('Zurückdrehen','Turn back'),
    html:`<canvas class="trails" aria-hidden="true"></canvas><svg class="land" viewBox="0 0 1440 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 300V170q190-90 380-40t330 34 330-66 400 52v150z" fill="#0b1836"/><path d="M0 300v-70q230-60 470-14t470-22 500 26v80z" fill="#050a1c"/><g fill="#050a1c"><g transform="translate(-128 2)"><path d="M1010 224v-56l34-26 34 26v56zM1052 150v-24h9v32z"/><path d="M1032 142v-30M1020 116h24M1024 124h16" stroke="#050a1c" stroke-width="3"/><path d="M1034 176h20v18h-20z" fill="#ffc96b"/><path class="flicker" d="M1034 176h20v18h-20z" fill="#7cc4ff"/></g><path d="M470 236l22-70 22 70zM502 238l28-94 28 94zM550 238l20-62 20 62zM1160 214l24-80 24 80zM1196 216l18-58 18 58z"/></g></svg>
      <div class="middle"><h1>${t('Dreh den Himmel zurück','Turn back the sky')}</h1><p class="date"></p><button class="key line" autofocus>${t('Zurückdrehen','Turn back')}</button></div>`,
    start(el) {
      const canvas = el.querySelector('.trails'), date = el.querySelector('.date'), roll = kit.dice(f.year)
      const stars = Array.from({length:560},() => ({far:Math.sqrt(roll())*1.02,from:roll()*Math.PI*2,wide:.5+roll()**4*2,color:['#fff','#bcd0ff','#ffe2ad','#ffc7a6'][Math.floor(roll()**1.6*4)],alpha:.45+roll()*.5}))
      let size, angle = 0
      const circles = (pen, from, to) => {
        for (const {far,from:start,wide,color,alpha} of stars) { pen.globalAlpha = alpha; pen.strokeStyle = color; pen.lineWidth = wide; pen.beginPath(); pen.arc(size.w/2,size.h/2,far*size.r,start+from,start+to+.006); pen.stroke() }
        pen.globalAlpha = 1
      }
      const pen = kit.surface(canvas,(pen,w,h) => { size = {w,h,r:Math.hypot(w,h)/2}; paint(pen,w,h,1); circles(pen,0,angle) })
      const rewind = kit.rewinder({button:el.querySelector('.key'),sound:twinkle,
        draw(at,now) { const next = at*Math.PI*1.15; if (next>angle) circles(pen,angle,next); angle = Math.max(angle,next); date.textContent = kit.day(now) },
        done() { kit.play(twinkle); el.querySelector('.key').textContent = t('Hinausschauen','Look out') }})
      kit.turn(canvas,degrees => { if (degrees) rewind.push(Math.abs(degrees)/640) })
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`${sky}${number(head.value)}<div class="words"><h2>${head.unit}</h2><p class="text">${head.line} ${kit.aside}</p></div><ul class="facts">${kit.totals.slice(0,5).map(({value,label}) => `<li><b>${whole(value)}</b>${label}</li>`).join('')}</ul>`,
    start(el) { backdrop(el,2); kit.play(twinkle) }
  },{
    id:'light', name:t('Eine Reise mit dem Licht','A journey with the light'),
    html:`${sky}<svg class="orbits" preserveAspectRatio="xMidYMid slice" aria-hidden="true"></svg>
      <div class="words"><h2>${far<1 ? kit.many(Math.max(1,Math.round(far*1000)),t('Million Kilometer','million kilometres'),t('Millionen Kilometer','million kilometres')) : kit.many(Math.round(far),t('Milliarde Kilometer','billion kilometres'),t('Milliarden Kilometer','billion kilometres'))}</h2><p class="text">${t('So weit fliegt das Licht der Sonne, während du schaust.','This is how far the light of the sun travels while you are watching.')} ${goal}</p></div>`,
    start(el) { backdrop(el,3); journey(el); kit.play(deep) }
  },{
    id:'signs', name:t('Deine Sternbilder','Your constellations'),
    html:`${sky}<h2>${t('Deine Sternbilder','Your constellations')}</h2><ol data-count="${Math.min(6,list.length)}">${list.slice(0,6).map((part,i) => `<li style="--big:${(.72+.28*Math.sqrt(part.seconds/list[0].seconds)).toFixed(2)}"><div>${kit.object(part)}<svg viewBox="0 0 100 100" aria-hidden="true"></svg></div><b data-fit>${escape(part.name)}</b><span>${part.manga ? kit.chapters(part.count) : kit.hours(Math.max(1,Math.round(part.seconds/3600)))}</span></li>`).join('')}</ol>`,
    start(el) {
      backdrop(el,4)
      kit.play(twinkle)
      el.querySelectorAll('li').forEach((item,i) => outline(item.querySelector('img'),8+Math.round(list[i].share*8),i+f.year,kit.dice).then(points => { item.querySelector('svg').innerHTML = figure([points],3.4,i) }))
    }
  },times && {
    id:'moons', name:t('Zwölf Monde','Twelve moons'),
    html:`${sky}<ol>${times.months.map(({seconds,count},i) => `<li class="${i===times.strongest ? 'full' : ''}" style="--x:${(i/11).toFixed(3)};--y:${(4*(i/11-.5)**2).toFixed(3)};--i:${i}">${moon(seconds/most,'moon-'+i)}<b>${kit.month(i,'short').replace('.','')}</b><span class="unseen">${count}</span></li>`).join('')}</ol>
      <div class="words"><h2>${t(`Vollmond im ${kit.month(times.strongest)}`,`Full moon in ${kit.month(times.strongest)}`)}</h2><p class="text">${t(`Je mehr du geschaut hast, desto voller der Mond. ${kit.many(times.months[times.strongest].count,'Eintrag','Einträge')} waren es im hellsten Monat.`,`The more you watched, the fuller the moon. The brightest month had ${kit.many(times.months[times.strongest].count,'entry','entries')}.`)}</p></div>`,
    start(el) { backdrop(el,5); kit.play(drift) }
  },quiz && {
    id:'planets', name:t('Rate mal','Take a guess'),
    html:`${sky}<h2>${quiz.ask}</h2><ul>${quiz.options.map(({text,note = ''},i) => `<li><button data-option><span class="globe g${i}"><i></i></span><b data-fit>${escape(text)}</b><em>${note || '&nbsp;'}</em></button></li>`).join('')}</ul><p class="text" role="status">${t('Auf einem der drei Planeten brennt noch Licht.','On one of the three planets the light is still on.')}</p>`,
    start(el) { backdrop(el,6); kit.guess(el,quiz,right => kit.play(right ? twinkle : drift)) }
  },best && {
    id:'lens', name:t('Beste Folge','Best episode'),
    html:`${sky}<div class="lens"><div class="glass">${kit.photo(best,true)}<i></i></div><svg viewBox="-200 -200 400 400" aria-hidden="true"><g class="ring"><circle r="186" fill="none" stroke="#a87a35" stroke-width="26"/><circle r="186" fill="none" stroke="${gold}" stroke-width="18"/>${Array.from({length:72},(_,i) => `<path d="M0-178v-${i%6 ? 7 : 14}" stroke="#4a3210" stroke-width="${i%6 ? 1.500 : 3}" transform="rotate(${i*5})"/>`).join('')}</g><circle r="172" fill="none" stroke="#050a1c" stroke-width="5"/></svg></div>
      <div class="words"><strong>${point(best.score)}</strong><h2 data-fit>${escape(kit.title(best))}</h2><p class="text">${t('Der hellste Stern des Jahres:','The brightest star of the year:')} ${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}.</p><button class="key line open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>`,
    start(el) {
      const ring = el.querySelector('.ring'), glass = el.querySelector('.glass')
      let angle = 0, blur = kit.still() ? 0 : 26
      const show = () => { ring.setAttribute('transform',`rotate(${angle.toFixed(1)})`); glass.style.setProperty('--blur',blur.toFixed(1)+'px') }
      backdrop(el,7)
      show()
      // The picture comes into focus by itself. Whoever turns the ring can blur it again.
      let held = false
      kit.frame(el,(time,step) => { if (held || time<500) return; if (blur>.05) { blur += -blur*step/520; angle += blur*step/160; show() } else if (blur) { blur = 0; show() } })
      kit.turn(el.querySelector('.lens'),degrees => { held = true; angle += degrees; blur = Math.min(30,Math.abs(blur+degrees*.16)); show() },() => { held = false })
      kit.after(el,900,() => kit.play(twinkle))
      el.querySelector('.open').onclick = () => kit.player.visit(best)
    }
  },{
    id:'sign', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`${sky}<svg class="own" viewBox="-6 -4 112 108" aria-hidden="true"><circle cx="50" cy="50" r="52" class="rim"/>${figure(signs[f.type],4.2)}</svg><div class="words"><h2 data-fit>${escape(kind.name)}</h2><p class="text">${kind.text}</p><dl><div><dt>${t('Sichtbar','Visible')}</dt><dd>${t('das ganze Jahr','all year round')}</dd></div><div><dt>${t('Hellster Stern','Brightest star')}</dt><dd>${escape(top.name)}</dd></div></dl></div>`,
    start(el) { backdrop(el,8); kit.play(deep) }
  },song(kit,paint),{
    id:'end', name:t('Deine Sternkarte','Your star chart'),
    html:`${sky}<div class="keep">${souvenir('stars',f)}</div><div class="words"><h2>${t('Deine Sternkarte','Your star chart')}</h2><p class="text">${t(`So stand der Himmel ${f.year}. Der äußere Ring gehört deinen Serien, jede so lang wie eure gemeinsame Zeit.`,`This is how the sky looked in ${f.year}. The outer ring belongs to your series, each as long as your time together.`)}</p>${kit.ending}</div>`,
    start(el) {
      const chart = el.querySelector('.keep')
      let angle = 0
      backdrop(el,9)
      kit.turn(chart,degrees => { angle += degrees; chart.style.rotate = angle+'deg' })
      if (!kit.still()) kit.frame(el,(time,step) => { angle += step*.004; chart.style.rotate = angle+'deg' })
      kit.play(twinkle)
    }
  }]
}

// The corners of a thing, seen from its middle. So every series gets its own constellation.
async function outline(img, count, seed, dice) {
  await img.decode().catch(() => {})
  return corners(img,count,dice(seed))
}
function corners(img, count, roll) {
  const size = 72, points = [], {naturalWidth:wide = img.width,naturalHeight:high = img.height} = img
  let data
  try {
    const canvas = document.createElement('canvas'), pen = canvas.getContext('2d',{willReadFrequently:true}), scale = size/Math.max(wide,high), w = wide*scale, h = high*scale
    canvas.width = canvas.height = size
    pen.drawImage(img,(size-w)/2,(size-h)/2,w,h)
    ;({data} = pen.getImageData(0,0,size,size))
  } catch {}
  for (let i=0; i<count; i++) {
    const angle = (i+roll()*.45)/count*Math.PI*2, x = Math.cos(angle), y = Math.sin(angle)
    let far = 24+roll()*10
    if (data) for (far=size*.7; far>5; far--) { const px = Math.round(size/2+x*far), py = Math.round(size/2+y*far); if (px>=0 && py>=0 && px<size && py<size && data[(py*size+px)*4+3]>110) break }
    points.push([+(50+x*far*100/size*1.04).toFixed(1),+(50+y*far*100/size*1.04).toFixed(1)])
  }
  return [...points,points[0]]
}

// Every page lies further out in space. The sky itself only fades, otherwise its edges show.
function travel({from, to, ahead, stage}) {
  const timing = {duration:900,easing:'cubic-bezier(.5,0,.2,1)',fill:'both'}, middle = [stage.clientWidth/2,stage.clientHeight/2]
  const near = (el, back) => [el.animate([{transform:'none',opacity:1},{transform:'scale(3.2) rotate(9deg)',opacity:0}],{...timing,direction:back ? 'reverse' : 'normal'})]
  const far = (el, back) => [el.animate([{opacity:1},{opacity:0}],{...timing,direction:back ? 'reverse' : 'normal'}),...[...el.children].filter(child => !child.matches('canvas,.land')).map(child => {
    child.style.transformOrigin = `${middle[0]-child.offsetLeft}px ${middle[1]-child.offsetTop}px`
    return child.animate([{transform:'none'},{transform:'scale(.3) rotate(-12deg)'}],{...timing,direction:back ? 'reverse' : 'normal'})
  })]
  if (ahead) from.style.zIndex = 2
  return ahead ? [...near(from),...far(to,true)] : [...far(from),...near(to,true)]
}

export default {fonts:{'Josefin Sans/300':'josefin-sans-300.woff2','Josefin Sans/600':'josefin-sans-600.woff2'}, scenes, travel}
