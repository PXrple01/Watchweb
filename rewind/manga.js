// Edition 11, the manga: black, white and one red, and the pages turn from left to right.
// Whoever rewinds lets the pages run through the fingers, from December back to January.
import { souvenir } from './souvenirs.js'
import { tone, noise, bell, drum, sheet, clack } from '../sound.js'

const flip = (out, t, pitch = 1) => { sheet(out,t,.13,.13); clack(out,t+.1,.07,1.5*pitch) }
const don = (out, t) => { drum(out,t,.75,.7); drum(out,t+.03,.5,.42); noise(out,t,.6,900,80,.17,{q:.5}) }
const pinpon = (out, t) => { bell(out,t,1318,.7,.09); bell(out,t+.22,1046,1.2,.09) }
const bubu = (out, t) => [[0,.15],[.2,.42]].forEach(([at,long]) => tone(out,t+at,long,139,136,.1,{type:'sawtooth'}))
const nib = (out, t) => [0,.08,.15,.25,.31,.42].forEach((at,i) => noise(out,t+at,.07,3400+i*250,5400,.05,{q:1.3,attack:.02}))

const ink = '#141216', red = '#e8102e', step = 5
// Manga has hardly any grey: dark turns black, light stays white.
const hard = (r, g, b) => (1-(r*.3+g*.59+b*.11))*1.5-.27
const prints = [[ink,Math.PI/4,hard]], reds = [[red,Math.PI/4,hard]]

// Lines that all point to one spot. This is how manga says: look here!
function rays(pen, w, h, {x = .5, y = .5, wide = .3, high = .3, count = 150, seed = 1, dice, color = ink}) {
  const roll = dice(seed), far = Math.hypot(w,h)
  pen.fillStyle = color
  pen.beginPath()
  for (let i=0; i<count; i++) {
    const angle = (i+roll()*.9)/count*Math.PI*2, thick = (.12+roll()**2)*2.6/count, inner = 1+roll()*.55, cos = Math.cos(angle), sin = Math.sin(angle)
    pen.moveTo(x*w+cos*wide*w*inner,y*h+sin*high*h*inner)
    pen.lineTo(x*w+Math.cos(angle-thick)*far,y*h+Math.sin(angle-thick)*far)
    pen.lineTo(x*w+Math.cos(angle+thick)*far,y*h+Math.sin(angle+thick)*far)
  }
  pen.fill()
}
// Dots that grow from one side to the other
function fade(pen, w, h, {size = 11, color, from = 0, to = 1, amount}) {
  pen.fillStyle = color
  pen.beginPath()
  for (let row=0; row*size*.5<h+size; row++) for (let x=row%2*size/2; x<w+size; x+=size) {
    const y = row*size*.5, r = size*.52*Math.sqrt(Math.max(0,Math.min(1,from+(to-from)*amount(x/w,y/h))))
    if (r>.6) { pen.moveTo(x+r,y); pen.arc(x,y,r,0,7) }
  }
  pen.fill()
}
// A burst with spikes, as a path around the middle of a box that is 200 wide and "high" high
function burst(dice, seed, count = 26, high = 120, deep = .72) {
  const roll = dice(seed)
  return 'M'+Array.from({length:count*2},(_,i) => { const angle = i/count*Math.PI, far = i%2 ? deep+roll()*.08 : .9+roll()*.1; return `${(100+Math.cos(angle)*100*far).toFixed(1)} ${(high/2+Math.sin(angle)*high/2*far).toFixed(1)}` }).join('L')+'z'
}

// --- A page of panels: the first one takes its share, the others divide the rest. ----------------
const mix = (a, b, p) => [a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p]
function cut(shares, [a,b,c,d], side, tilt = .034) {
  if (shares.length<2) return [[a,b,c,d]]
  const [first,...rest] = shares, p = Math.min(.66,Math.max(.36,first/shares.reduce((sum,n) => sum+n,0)))
  if (side) {
    const up = mix(b,a,p+tilt), down = mix(c,d,p-tilt)
    return [[up,b,c,down],...cut(rest,[a,up,down,d],false,-tilt)]
  }
  const left = mix(a,d,p+tilt), right = mix(b,c,p-tilt)
  return [[a,b,right,left],...cut(rest,[left,right,c,d],true,-tilt)]
}
// The same shape a little smaller, so that a white gap stays between the panels
const inset = (quad, far) => quad.map((_,i) => {
  const line = (p, q) => { const dx = q[0]-p[0], dy = q[1]-p[1], long = Math.hypot(dx,dy); return [p[0]-dy/long*far,p[1]+dx/long*far,dx,dy] }
  const [x,y,dx,dy] = line(quad[(i+3)%4],quad[i]), [u,v,du,dv] = line(quad[i],quad[(i+1)%4]), way = ((u-x)*dv-(v-y)*du)/(dx*dv-dy*du)
  return [x+dx*way,y+dy*way]
})
const outline = (pen, quad) => { pen.beginPath(); quad.forEach(([x,y],i) => pen[i ? 'lineTo' : 'moveTo'](x,y)); pen.closePath() }

function scenes(kit) {
  const {f,t,escape,point,whole,head,upright} = kit, {best,list,top,times} = f, kind = kit.kind, {stage} = kit.player
  // On a phone more than four panels would be too narrow for their names.
  const narrow = stage.clientWidth<600, cast = list.slice(0,narrow ? 4 : upright ? 6 : 5)
  const quiz = kit.ask('streak','score','oldest'), rayed = (el, options) => kit.surface(el,(pen,w,h) => { pen.clearRect(0,0,w,h); rays(pen,w,h,{dice:kit.dice,...options}) })
  const sound = (word, extra = '') => `<span class="fx ${extra}" lang="ja" aria-hidden="true">${word}</span>`
  const amount = part => part.manga ? kit.chapters(part.count) : kit.hours(Math.max(1,Math.round(part.seconds/3600)))

  // One hour is one volume of 200 pages, and that is 1.6 cm thick.
  const volumes = Math.max(1,Math.round(f.seconds/3600)), long = volumes*.016
  const longer = [[2,t('ein Bett','a bed')],[4.5,t('ein Auto','a car')],[12,t('ein Linienbus','a city bus')],[25,t('ein Schwimmbecken','a swimming pool')]].filter(([metres]) => metres<=long).at(-1)

  // The strongest hour of the day
  const peak = times && times.hours.indexOf(Math.max(...times.hours)), hour = h => t(`${h} Uhr`,new Date(2026,0,1,h).toLocaleTimeString('en-US',{hour:'numeric'}))

  // The six skills of a character, from 0 to 1
  const all = f.episodes+f.chapters, skills = [[t('Ausdauer','Stamina'),Math.sqrt(f.seconds/3600/365)],[t('Treue','Loyalty'),top.share],[t('Neugier','Curiosity'),list.length/8],[t('Urteil','Judgement'),f.ratings/all*1.4],
    times ? [t('Nachtsicht','Night vision'),times.owl*3.2] : [t('Sammeln','Collecting'),f.arcs.length/40],[t('Lesehunger','Reading'),f.chapters/all*1.7]].map(([name,value]) => [name,Math.min(1,Math.max(.08,value))])
  const corner = (i, far) => { const angle = i/6*Math.PI*2-Math.PI/2; return [100+Math.cos(angle)*far,100+Math.sin(angle)*far].map(n => n.toFixed(1)).join(' ') }
  const web = far => 'M'+skills.map((_,i) => corner(i,far)).join('L')+'z', grade = value => 'DCBAS'[Math.min(4,Math.floor(value*5))]

  return [{
    id:'start', name:t('Zurückblättern','Leaf back'),
    html:`<canvas class="tone" aria-hidden="true"></canvas><canvas class="book" aria-hidden="true"></canvas>${sound('パラパラ')}<div class="shout"><svg viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true"><path d="${burst(kit.dice,f.year)}"/></svg><p class="date"></p></div><div class="say"><h1>${t('Blätter dein Jahr zurück','Leaf back through your year')}</h1><button class="key red" autofocus>${t('Zurückblättern','Leaf back')}</button></div>`,
    start(el) {
      const date = el.querySelector('.date'), button = el.querySelector('.key'), book = leafing(kit,el.querySelector('.book'),upright)
      kit.surface(el.querySelector('.tone'),(pen,w,h) => { pen.clearRect(0,0,w,h); fade(pen,w,h,{size:16,color:'#8e0418',from:-.16,to:.94,amount:(x,y) => y*.8+x*.2}) })
      const rewind = kit.rewinder({button,sound:flip,draw(at,now) { date.textContent = kit.day(now); book.show(at) },done() { kit.play(don); button.textContent = t('Kapitel 1 lesen','Read chapter 1') }})
      kit.drag(el.querySelector('.book'),dx => { if (dx) rewind.push(-dx*.42) })
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`<canvas class="rays" aria-hidden="true"></canvas>${sound('ドン')}<h1 style="--long:${whole(head.value).length}"><b class="count">${whole(head.value)}</b><span>${head.unit}</span></h1><p class="box line">${head.line} ${kit.aside}</p><ul>${kit.totals.slice(0,5).map(({value,label}) => `<li class="box"><b>${whole(value)}</b> ${label}</li>`).join('')}</ul>`,
    start(el) {
      const canvas = el.querySelector('.rays')
      let seed = 1, last = 0
      const draw = (pen, w, h) => { pen.clearRect(0,0,w,h); rays(pen,w,h,{dice:kit.dice,seed,y:.44,wide:upright ? .5 : .36,high:upright ? .22 : .34,count:upright ? 130 : 190}) }, pen = kit.surface(canvas,draw)
      kit.play(don)
      // For a moment the lines are drawn anew with every picture, like on the screen.
      if (!kit.still()) kit.frame(el,now => { if (now-last>85) { last = now; seed = seed%6+1; draw(pen,canvas.clientWidth,canvas.clientHeight) } return now<1300 })
      kit.move(el.querySelector('h1'),[{transform:'scale(3.4) rotate(9deg)',opacity:0},{transform:'scale(.93) rotate(-5deg)',opacity:1,offset:.62},{transform:'scale(1.03) rotate(-5deg)',offset:.8},{transform:'scale(1) rotate(-5deg)'}],{duration:480,easing:'ease-in'})
      kit.move(el,[{translate:'0 0'},{translate:'-14px 9px'},{translate:'11px -8px'},{translate:'-6px 4px'},{translate:'0 0'}],{delay:300,duration:260,easing:'linear'})
    }
  },{
    id:'shelf', name:t('Eine Stunde, ein Band','One hour, one volume'),
    html:`<canvas class="spines" aria-hidden="true"></canvas><div class="words"><h1 data-fit>${kit.many(volumes,t('Band','volume'),t('Bände','volumes'))}</h1><p class="text">${t(`Eine Stunde ist ein Band. So füllt dein Jahr ein Regal von ${long<1 ? `${whole(long*100)} Zentimetern` : `${point(long)} ${long===1 ? 'Meter' : 'Metern'}`} Länge${longer ? `, länger als ${longer[1]}` : ''}.`,`One hour is one volume. Your year fills a shelf that is ${long<1 ? `${whole(long*100)} centimetres` : `${point(long)} metres`} long${longer ? `, longer than ${longer[1]}` : ''}.`)}</p></div>`,
    start(el) { kit.play(nib); spines(kit,el.querySelector('.spines'),volumes) }
  },{
    id:'panels', name:t('Deine Serien','Your series'),
    html:`<h1 class="unseen">${t('Deine Serien','Your series')}</h1><canvas class="page" aria-hidden="true"></canvas><ol>${cast.map((part,i) => `<li ${i ? '' : 'class="first"'}><b>${escape(part.name)}</b><span>${amount(part)}</span></li>`).join('')}</ol>`,
    start(el) {
      const parts = cast, items = [...el.querySelectorAll('li')], pictures = parts.map(part => kit.load(kit.picture(part)).catch(() => null))
      kit.play(flip)
      kit.surface(el.querySelector('.page'),(pen,w,h) => {
        const quads = cut(parts.map(part => part.seconds**(narrow ? .45 : .75)),[[0,0],[w,0],[w,h],[0,h]],!upright).map(quad => inset(quad,Math.max(6,Math.min(w,h)*.009)))
        pen.clearRect(0,0,w,h)
        quads.forEach((quad,i) => {
          const xs = quad.map(([x]) => x), ys = quad.map(([,y]) => y), x = Math.min(...xs), y = Math.min(...ys), wide = Math.max(...xs)-x, high = Math.max(...ys)-y
          const frame = () => { outline(pen,quad); pen.lineWidth = 6; pen.lineJoin = 'miter'; pen.strokeStyle = ink; pen.stroke() }
          items[i].style.cssText = `left:${x+(Math.max(quad[0][0],quad[3][0])-x)}px;top:${Math.max(quad[0][1],quad[1][1])}px;width:${Math.min(quad[1][0],quad[2][0])-Math.max(quad[0][0],quad[3][0])}px;height:${Math.min(quad[2][1],quad[3][1])-Math.max(quad[0][1],quad[1][1])}px;--size:${Math.round(Math.sqrt(wide*high)*.1)}px`
          frame()
          pictures[i].then(img => {
            pen.save()
            outline(pen,quad)
            pen.clip()
            pen.clearRect(x,y,wide,high)
            if (img) kit.raster(pen,img,{x,y,w:wide,h:high,step:i ? step : step*1.2,focus:kit.focus(parts[i]),inks:i ? prints : reds})
            pen.restore()
            frame()
          })
        })
      })
      kit.row(items,[{transform:'scale(1.300)',opacity:0},{transform:'none',opacity:1}],{gap:130,delay:500,duration:240})
    }
  },times && {
    id:'hour', name:t('Deine Stunde','Your hour'),
    html:`<canvas class="tone" aria-hidden="true"></canvas><svg class="bang" viewBox="-344 -344 688 688" aria-hidden="true"><path class="shade" d="${spikes(times.hours,1)}"/><path class="spikes" d="${spikes(times.hours,1)}"/><path class="inner" d="${spikes(times.hours,.85)}"/>${[0,6,12,18].map(h => { const angle = h/24*Math.PI*2-Math.PI/2; return `<text x="${(Math.cos(angle)*326).toFixed(1)}" y="${(Math.sin(angle)*326+9).toFixed(1)}" text-anchor="middle">${h}</text>` }).join('')}</svg><b class="big">${hour(peak)}</b>
      <div class="words"><h1>${t('Da knallt es','That is when it bangs')}</h1><p class="text">${t(`Zwischen ${peak} und ${(peak+1)%24} Uhr hast du am meisten abgehakt: ${whole(times.hours[peak])} Mal in diesem Jahr. Jeder Zacken ist eine Stunde des Tages.`,`Between ${hour(peak)} and ${hour((peak+1)%24)} you checked off the most: ${whole(times.hours[peak])} times this year. Every spike is one hour of the day.`)}</p></div>${sound('バーン')}`,
    start(el) {
      kit.play(don)
      kit.surface(el.querySelector('.tone'),(pen,w,h) => { pen.clearRect(0,0,w,h); fade(pen,w,h,{size:14,color:'#8e0418',from:-.2,to:.9,amount:(x,y) => x*.7+(1-y)*.3}) })
      kit.move(el.querySelector('.bang'),[{transform:'scale(.1) rotate(-20deg)'},{transform:'scale(1.12) rotate(2deg)',offset:.7},{transform:'none'}],{duration:460,delay:200})
      kit.move(el.querySelector('.big'),[{transform:'translate(-50%,-50%) scale(0)'},{transform:'translate(-50%,-50%) scale(1.25)',offset:.7},{transform:'translate(-50%,-50%)'}],{duration:380,delay:480})
    }
  },quiz && {
    id:'quiz', name:t('Rate mal','Take a guess'),
    html:`<canvas class="rays" aria-hidden="true"></canvas><h1 class="box">${quiz.ask}</h1><ul>${quiz.options.map(({text,note = ''},i) => `<li><button data-option><svg viewBox="0 0 200 150" preserveAspectRatio="none" aria-hidden="true"><path class="bubble" d="${['M100 8C160 8 194 34 194 66s-30 56-82 58l-34 20 6-22C36 118 6 96 6 66S44 8 100 8z','M30 24q14-20 38-12 22-16 44-2 26-10 42 8 26 0 30 24 18 18 2 38 0 24-26 28-14 18-40 10l-14 26-14-24q-24 10-40-8-28 0-32-24Q2 70 16 52q-6-22 14-28z','M100 6c56 0 94 22 94 60s-34 58-78 59l24 19-46-19C40 124 6 104 6 66S46 6 100 6z'][i]}"/><path class="bang" d="${burst(kit.dice,i+7,20,150,.74)}"/></svg><b data-fit style="--word:${Math.max(...text.split(/[\s-]/).map(word => word.length))};--root:${Math.sqrt(text.length).toFixed(2)}">${escape(text)}</b><em>${note || '&nbsp;'}</em>${sound('ピンポーン','yes')}${sound('ブブー','no')}</button></li>`).join('')}</ul><p class="box" role="status">${t('Wer sagt die Wahrheit?','Who is telling the truth?')}</p>`,
    start(el) { rayed(el.querySelector('.rays'),{wide:.47,high:.42,count:130,seed:4}); kit.guess(el,quiz,right => kit.play(right ? pinpon : bubu)) }
  },best && {
    id:'color', name:t('Beste Folge','Best episode'),
    html:`<div class="paint">${kit.photo(best)}<canvas></canvas></div><div class="shout"><svg viewBox="0 0 200 120" preserveAspectRatio="none" aria-hidden="true"><path d="${burst(kit.dice,9)}"/></svg><strong>${point(best.score)}</strong></div>
      <div class="box words"><h1 data-fit>${escape(kit.title(best))}</h1><p class="text">${best.manga ? t('Eine Farbseite für das beste Kapitel:','A colour page for the best chapter:') : t('Eine Farbseite für die beste Folge:','A colour page for the best episode:')} ${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}. ${t('Fahr über das Bild, um es auszumalen.','Move across the picture to colour it in.')}</p><button class="key red open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>`,
    start(el) {
      const canvas = el.querySelector('.paint canvas'), field = el.querySelector('.paint')
      let last = null, done = kit.still(), pen
      kit.play(nib)
      const picture = kit.load(kit.picture(best)).catch(() => null)
      kit.surface(canvas,(on,w,h) => {
        pen = on
        if (done) return
        pen.fillStyle = '#fff'
        pen.fillRect(0,0,w,h)
        picture.then(img => { if (img && !done) kit.raster(pen,img,{w,h,step:upright ? 5 : 6,focus:kit.focus(best),inks:prints}) })
      })
      // A broad brush. It wipes the black print away, the colours lie underneath.
      function stroke(x, y) {
        const w = canvas.clientWidth, h = canvas.clientHeight
        pen.globalCompositeOperation = 'destination-out'
        pen.lineCap = pen.lineJoin = 'round'
        pen.lineWidth = Math.min(w,h)*.23
        pen.beginPath()
        pen.moveTo(...(last ?? [x*w,y*h]))
        pen.lineTo(x*w,y*h)
        pen.stroke()
        pen.globalCompositeOperation = 'source-over'
        last = [x*w,y*h]
      }
      let mine = false
      const follow = e => { const box = field.getBoundingClientRect(); if (!mine) last = null; mine = true; stroke((e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height); return 0 }
      kit.grab(field,e => { last = null; return follow(e) },follow)
      field.addEventListener('pointermove',e => { if (e.pointerType==='mouse' && !done) follow(e) })
      // Whoever only looks on gets it done as well: eight strokes from top to bottom.
      if (!done) kit.frame(el,now => {
        if (now<1500 || mine && now<6000) return
        if (mine) { mine = false; last = null }
        const way = (now-1500)/2600
        if (way>1) { done = true; canvas.style.opacity = 0; return false }
        const n = way*8, line = Math.floor(n), part = n-line
        stroke(line%2 ? 1.05-part*1.1 : -.05+part*1.1,(line+part)/8*1.02)
      })
      else canvas.style.opacity = 0
      el.querySelector('.open').onclick = () => kit.player.visit(best)
    }
  },{
    id:'profile', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`<svg class="web" viewBox="${stage.clientWidth<=760 ? '-60 -22 320 244' : '-34 -22 268 244'}" role="img" aria-label="${escape(skills.map(([name,value]) => name+' '+grade(value)).join(', '))}"><g class="net">${[82,61.5,41,20.5].map(far => `<path d="${web(far)}"/>`).join('')}${skills.map((_,i) => `<path d="M100 100L${corner(i,82)}"/>`).join('')}</g><path class="shape" d="M${skills.map(([,value],i) => corner(i,value*82)).join('L')}z"/>${skills.map(([name,value],i) => { const [x,y] = corner(i,i%3 ? 90 : 91).split(' ').map(Number); return `<text x="${x}" y="${y+(i===0 ? -14 : i===3 ? 13 : 0)}" text-anchor="${i%3 ? i<3 ? 'start' : 'end' : 'middle'}">${name}</text><text class="grade" x="${x}" y="${y+(i===0 ? 1 : i===3 ? 27 : 14)}" text-anchor="${i%3 ? i<3 ? 'start' : 'end' : 'middle'}">${grade(value)}</text>` }).join('')}</svg>
      <div class="words"><h1 data-fit>${escape(kind.name)}</h1><p class="text">${kind.text}</p><div class="gear">${kit.object(top)}<p><b>${t('Ausrüstung','Equipment')}</b>${escape(top.name)}</p></div></div>`,
    start(el) { kit.play(nib); kit.move(el.querySelector('.shape'),[{transform:'scale(0) rotate(-40deg)'},{transform:'none'}],{delay:350,duration:900,easing:'cubic-bezier(.2,1.5,.4,1)'}) }
  },{
    id:'end', name:t('Dein Band','Your volume'),
    html:`<canvas class="rays" aria-hidden="true"></canvas>${sound('つづく')}<div class="keep">${souvenir('manga',f)}</div><div class="words"><h1>${t('Fortsetzung folgt','To be continued')}</h1><p class="text">${t(`Dein Band ${f.year} ist voll. Band ${f.year+1} beginnt mit der nächsten Folge.`,`Your volume ${f.year} is full. Volume ${f.year+1} begins with the next episode.`)}</p>${kit.ending}</div>`,
    start(el) { kit.play(don); rayed(el.querySelector('.rays'),{x:upright ? .5 : .27,y:upright ? .32 : .46,wide:.2,high:upright ? .22 : .36,count:120,seed:8,color:'#a30a1f'}); kit.move(el.querySelector('.keep'),[{transform:'scale(1.6) rotate(12deg)',opacity:0},{transform:'rotate(-4deg)',opacity:1}],{duration:380,easing:'cubic-bezier(.3,1.5,.5,1)'}) }
  }]
}

// One spike for every hour of the day, midnight is at the top.
function spikes(hours, scale) {
  const most = Math.max(...hours), at = (hour, far) => { const angle = hour/24*Math.PI*2-Math.PI/2; return `${(Math.cos(angle)*far*scale).toFixed(1)} ${(Math.sin(angle)*far*scale).toFixed(1)}` }
  return 'M'+hours.map((count,h) => at(h,206+100*count/most)+'L'+at(h+.5,178)).join('L')+'z'
}

// A shelf in which every spine is one hour. As in good series the spines form a picture.
function spines(kit, canvas, count) {
  const {f} = kit, all = f.list.reduce((sum,part) => sum+part.seconds,0)
  kit.surface(canvas,(pen,w,h) => {
    const ratio = 10.5, fits = rows => rows*Math.floor(w/((h/rows-14)/ratio*.72))>=count
    let rows = 1
    while (!fits(rows) && rows<14) rows++
    const high = h/rows-14, per = Math.max(Math.ceil(count/rows),Math.ceil(w/(high/ratio*1.35))), narrow = w/per
    pen.clearRect(0,0,w,h)
    pen.fillStyle = '#5d0312'
    for (let row=0; row<rows; row++) pen.fillRect(0,(row+1)*(high+14)-14,w,14)
    let at = 0
    f.list.forEach((part,i) => {
      const from = Math.round(at), to = i===f.list.length-1 ? count : Math.round(at += part.seconds/all*count)
      if (to<=from) return
      const slices = []
      for (let n=from; n<to; ) { const row = Math.floor(n/per), end = Math.min(to,(row+1)*per); slices.push([(n%per)*narrow,row*(high+14),(end-n)*narrow]); n = end }
      const paint = img => {
        for (const [x,y,long] of slices) {
          pen.fillStyle = '#fff'
          pen.fillRect(x,y,long,high)
          if (img) kit.raster(pen,img,{x,y:y+high*.1,w:long,h:high*.8,step:Math.max(3,Math.min(step,high/34)),focus:kit.focus(part),inks:i%2 ? prints : reds})
          for (let n=0; n*narrow<long-1; n++) {
            const left = x+n*narrow, round = pen.createLinearGradient(left,0,left+narrow,0)
            round.addColorStop(0,'#14121699')
            round.addColorStop(.16,'#14121600')
            round.addColorStop(.7,'#14121600')
            round.addColorStop(1,'#14121666')
            pen.fillStyle = round
            pen.fillRect(left,y,narrow,high)
          }
        }
        // The first spine of every series that is wide enough carries its name.
        const [x,y,long] = slices[0], size = Math.min(26,narrow*1.5)
        if (size<13 || long<size*1.6) return
        pen.fillStyle = ink
        pen.fillRect(x,y,Math.max(narrow,size*1.5),high)
        pen.save()
        pen.translate(x+Math.max(narrow,size*1.5)/2,y+high*.05)
        pen.rotate(Math.PI/2)
        pen.fillStyle = '#fff'
        pen.font = `${size}px "Dela Gothic One"`
        pen.textBaseline = 'middle'
        pen.fillText(part.name,0,0,high*.9)
        pen.restore()
      }
      paint()
      kit.load(kit.picture(part)).then(paint).catch(() => {})
    })
  })
}

// The volume whose pages run through the fingers. Every page is drawn in strips, so it bends.
function leafing(kit, canvas, upright) {
  const {f,t} = kit, w = 420, h = 600, leaves = 12, months = [], arts = []
  const sheetOf = draw => { const el = document.createElement('canvas'), pen = el.getContext('2d'); el.width = w; el.height = h; pen.fillStyle = '#fff'; pen.fillRect(0,0,w,h); draw(pen); return el }
  for (let i=0; i<=leaves; i++) months.push(sheetOf(pen => {
    const last = i===leaves, name = last ? t('Neujahr','New Year') : kit.month(11-i)
    pen.save()
    pen.beginPath()
    pen.rect(26,26,w-52,h-150)
    pen.clip()
    pen.translate(26,26)
    rays(pen,w-52,h-150,{dice:kit.dice,seed:i+2,wide:.34,high:.27,count:90,color:i%3===1 ? red : ink})
    pen.restore()
    pen.strokeStyle = ink
    pen.lineWidth = 6
    pen.strokeRect(26,26,w-52,h-150)
    pen.textAlign = 'center'
    pen.lineJoin = 'round'
    pen.font = '230px "Dela Gothic One"'
    pen.strokeStyle = '#fff'
    pen.lineWidth = 34
    pen.strokeText(last ? 1 : 12-i,w/2,340,w-90)
    pen.fillStyle = ink
    pen.fillText(last ? 1 : 12-i,w/2,340,w-90)
    pen.fillRect(26,h-104,w-52,72)
    pen.fillStyle = '#fff'
    pen.font = '44px "Dela Gothic One"'
    pen.fillText(name,w/2,h-52,w-90)
  }))
  // The back of every page shows scenes of your series.
  const quads = [cut([5,3,4],[[20,20],[w-20,20],[w-20,h-20],[20,h-20]],false),cut([4,5,3],[[20,20],[w-20,20],[w-20,h-20],[20,h-20]],false,-.05)]
  for (let i=0; i<=leaves; i++) arts.push(sheetOf(pen => quads[i%2].map(quad => inset(quad,6)).forEach((quad,n) => { pen.save(); outline(pen,quad); pen.clip(); pen.translate(20,20); if (n===i%3) rays(pen,w-40,h-40,{dice:kit.dice,seed:i+n,y:.3+n*.25,wide:.12,high:.05,count:80}); pen.restore(); outline(pen,quad); pen.lineWidth = 5; pen.strokeStyle = ink; pen.stroke() })))
  let pen, size, at = 0
  const show = part => { at = part; if (size) draw() }
  f.list.slice(0,5).forEach((item,k) => kit.load(kit.picture(item)).then(img => {
    arts.forEach((page,i) => quads[i%2].map(quad => inset(quad,6)).forEach((quad,n) => {
      if (n===i%3 || (i+n)%Math.min(5,f.list.length)!==k) return
      const on = page.getContext('2d'), xs = quad.map(([x]) => x), ys = quad.map(([,y]) => y), x = Math.min(...xs), y = Math.min(...ys)
      on.save()
      outline(on,quad)
      on.clip()
      kit.raster(on,img,{x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y,step:4.4,focus:kit.focus(item),inks:(i+n)%4 ? prints : reds})
      on.restore()
    }))
    show(at)
  }).catch(() => {}))
  // A page between flat on the right (0) and flat on the left (1). The outer edge follows late.
  function leaf(front, back, part, wide, high) {
    const strips = 18, base = part*Math.PI, lag = Math.sin(base)*1.15
    let x = 0, z = 0
    for (let i=0; i<strips; i++) {
      const angle = Math.max(0,base-lag*(i/strips)**1.3), dx = Math.cos(angle)*wide/strips, dz = Math.sin(angle)*wide/strips, far = 1+(z+dz/2)/wide*.24, right = dx>0
      const left = Math.min(x,x+dx)*far, broad = Math.abs(dx)*far+.8
      pen.drawImage(right ? front : back,right ? i/strips*w : (1-(i+1)/strips)*w,0,w/strips,h,left,-high/2*far,broad,high*far)
      pen.fillStyle = `rgba(20,18,22,${(Math.sin(angle)*.42).toFixed(3)})`
      pen.fillRect(left,-high/2*far,broad,high*far)
      x += dx
      z += dz
    }
  }
  function draw() {
    const high = Math.min(size.h*(upright ? .6 : .76),size.w*(upright ? .62 : .48)), wide = high*w/h, now = at*(leaves+1.6), turned = Math.floor(Math.max(0,now-1.6))
    pen.clearRect(0,0,size.w,size.h)
    pen.save()
    pen.translate(size.w*(upright ? .5 : .475),size.h*(upright ? .46 : .47))
    pen.rotate(-.05)
    pen.fillStyle = '#14121655'
    pen.fillRect(-wide-26,-high/2+16,wide*2+66,high+24)
    pen.fillStyle = ink
    pen.fillRect(-wide-14,-high/2-9,wide*2+28,high+18)
    // The rest of the pages at both sides, thick or thin
    for (const [side,many] of [[1,leaves-at*leaves],[-1,at*leaves]]) for (let i=Math.round(many); i>=0; i--) { pen.fillStyle = i%2 ? '#cfcad2' : '#fff'; const x = side>0 ? 0 : -wide-i*.9; pen.fillRect(x,-high/2+i*.5,wide+i*.9,high) }
    if (turned) pen.drawImage(arts[turned-1],-wide,-high/2,wide,high)
    else { pen.fillStyle = red; pen.fillRect(-wide,-high/2,wide,high) }
    const lying = Math.min(leaves,Math.ceil(now))
    pen.drawImage(months[lying],0,-high/2,wide,high)
    const flying = []
    for (let i=turned; i<leaves; i++) { const part = Math.min(1,Math.max(0,(now-i)/1.6)); if (part>0 && part<1) flying.push([i,part*part*(3-2*part)]) }
    for (const [i,part] of flying.filter(([,part]) => part>=.5)) leaf(months[i],arts[i],part,wide,high)
    for (const [i,part] of flying.filter(([,part]) => part<.5).reverse()) leaf(months[i],arts[i],part,wide,high)
    const fold = pen.createLinearGradient(-wide*.12,0,wide*.12,0)
    fold.addColorStop(0,'#14121600')
    fold.addColorStop(.5,'#14121666')
    fold.addColorStop(1,'#14121600')
    pen.fillStyle = fold
    pen.fillRect(-wide*.12,-high/2,wide*.24,high)
    pen.restore()
  }
  kit.surface(canvas,(on,w,h) => { pen = on; size = {w,h}; draw() })
  return {show}
}

// In Japan the spine is on the right, so the page turns from left to right.
function travel({from, to, ahead, stage}) {
  const timing = {duration:760,easing:'cubic-bezier(.45,.05,.3,1)',fill:'both'}, page = ahead ? from : to, flat = {transform:'perspective(2400px) rotateY(0)',filter:'brightness(1)'}, up = {transform:'perspective(2400px) rotateY(104deg)',filter:'brightness(.45)'}
  page.style.transformOrigin = '100% 50%'
  page.style.zIndex = 2
  page.style.boxShadow = '0 0 80px #000a'
  const moves = [page.animate(ahead ? [flat,up] : [up,flat],timing),(ahead ? to : from).animate(ahead ? [{filter:'brightness(.55)'},{filter:'brightness(1)'}] : [{filter:'brightness(1)'},{filter:'brightness(.55)'}],timing)]
  if (!ahead) moves[0].finished.then(() => { page.style.zIndex = page.style.boxShadow = '' },() => {})
  return moves
}

export default {fonts:{'Dela Gothic One':'dela-gothic-one.woff2','Dela Kana':'dela-gothic-one-119.woff2','RocknRoll One':'rocknroll-one.woff2'}, scenes, travel}
