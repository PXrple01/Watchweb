// Edition 3, the film reel: a premiere in an old picture palace.
import { souvenir } from './souvenirs.js'
import { tone, noise, clack, sheet, play } from '../sound.js'

const projector = (out, t, pitch = 1) => { for (let i=0; i<6; i++) clack(out,t+i*.042,.055,1.25*pitch) }
const reel = (out, t) => { for (let i=0; i<3; i++) projector(out,t+i*.252) }
const pop = (out, t) => { for (let i=0; i<7; i++) { const at = t+i*.05+Math.random()*.03; noise(out,at,.03,2100+Math.random()*900,900,.08,{q:1.3}); tone(out,at,.05,480+Math.random()*200,170,.05) } }
const curtain = (out, t) => { noise(out,t,1,420,1500,.09,{q:.6,attack:.45}); for (let i=0; i<6; i++) clack(out,t+.1+i*.11,.02,2) }
const paper = (out, t) => { sheet(out,t+.3,.4,.16); sheet(out,t+.8,.5,.1) }
const applause = (out, t) => { for (let i=0; i<34; i++) noise(out,t+i*.035+Math.random()*.03,.045,1500+Math.random()*1200,900,.045*(1-i/44),{q:1.1}) }

const bulbs = '<svg class="bulbs" aria-hidden="true"><rect width="100%" height="100%" rx="14"/><rect width="100%" height="100%" rx="14"/></svg>'
const laurel = '<svg viewBox="0 0 60 130" aria-hidden="true"><path d="M50 126C20 108 8 74 20 22" fill="none" stroke="currentColor" stroke-width="3"/><g fill="currentColor">'+
  [[43,117,-58],[29,104,-42],[19,87,-24],[14,68,-8],[14,48,6],[18,29,18]].map(([x,y,turn]) => `<path transform="translate(${x} ${y}) rotate(${turn})" d="M0 0c-13-3-17-12-14-23 10 3 16 12 14 23Z"/><path transform="translate(${x} ${y}) rotate(${turn+62})" d="M0 0c-12-3-15-11-12-20 9 3 14 11 12 20Z"/>`).join('')+'</g></svg>'

// Six drawn kernels are enough, turned around they all look different.
const popcorn = kit => Array.from({length:6},(_,k) => {
  const sprite = Object.assign(document.createElement('canvas'),{width:120,height:120}), pen = sprite.getContext('2d'), roll = kit.dice(k+3)
  const lumps = Array.from({length:5},(_,i) => [60+Math.cos(i*1.257+k)*22,60+Math.sin(i*1.257+k)*20,17+roll()*9])
  for (const [grow,color] of [[3,'#a8722a'],[0,'#fff4cf']]) for (const [x,y,r] of lumps) { pen.fillStyle = color; pen.beginPath(); pen.arc(x,y,r+grow,0,7); pen.fill() }
  for (const [x,y,r] of lumps) { const shade = pen.createRadialGradient(x-r*.3,y-r*.4,1,x,y,r); shade.addColorStop(0,'#fffdf2'); shade.addColorStop(.6,'#fff0bd00'); shade.addColorStop(1,'#e2ac4d99'); pen.fillStyle = shade; pen.beginPath(); pen.arc(x,y,r,0,7); pen.fill() }
  pen.fillStyle = '#c98a2e'; pen.beginPath(); pen.ellipse(60,62,9,6,k,0,7); pen.fill()
  return sprite
})

// --- The song of the year: the music of the film. It runs from the stage right through the hall. ---

function song(kit) {
  const {t} = kit, font = '400 150px Limelight', bright = '#fdf1d3', look = {tape:'#1b1211', line:'#fdf1d314', note:'#ffd98a', star:'#fff3c4', shade:'#1a0a0680',
    inks:['#ffb84a','#ff7d6b','#4fd0b8','#f7a8c4','#8cc0ff'], lanes:['#ff6f5e','#ffc24a','#4fd0b8','#8cc0ff']}
  const screen = v => v.show(16/9)
  let kernels
  // A bulb with its socket, lying on the film
  const bulb = (v, x, d, r, ink, much, lift = 0) => {
    const [X,Y,s] = v.at(x,d,r*.7+lift), size = r*s
    if (much>.02) {
      v.pen.globalAlpha *= much*.34
      v.ball(ink,X,Y,size*2.1)
      v.pen.globalAlpha /= much*.34
    }
    v.ball('#0b0707',X,Y+size*.92,size*.86,size*.36)
    v.ball('#c08d2e',X,Y+size*.72,size*.62,size*.42)
    v.ball(kit.blend(ink,'#ffffff',much*.75),X,Y,size)
    if (size>5 && !(much<0)) v.ball(kit.blend(ink,'#ffffff',.6+much*.4),X-size*.34,Y-size*.38,size*.26,size*.2)
  }
  return kit.tape({
    name:t('Die Filmmusik','The film score'), look, font, long:1.7, settles:1200,
    tall:[[.53,.49,.79,.43,.44,.5],[.45,.41,.83,.43,.46,.5]],
    html:`<h2>${t('Die Filmmusik','The film score')}</h2><p class="text">${t('Jede Folge ist ein Lämpchen: je besser deine Bewertung, desto höher der Ton. Jeder Titel bringt sein eigenes Orchester mit, und im Finale spielt deine Nummer eins.','Every episode is a light bulb: the better your rating, the higher the note. Every title brings its own orchestra, and your number one plays the finale.')}</p>`,
    sign:({name}) => kit.letters(name,{font, fill:'#ffe0a0', most:15}),
    // Everybody takes a bow on the stage.
    spots:v => screen(v).spots,
    back(pen, v) {
      const {W,H,cut,tall} = v, {x,top,high,wide,u} = screen(v), floor = cut-13*u
      // A heavy curtain behind the stage, every fold catches some light.
      const fold = pen.createLinearGradient(0,0,1,0)
      for (const [at,ink] of [[0,'#2a0810'],[.42,'#5e1122'],[.62,'#6d1528'],[1,'#2a0810']]) fold.addColorStop(at,ink)
      const step = 13*u
      for (let i=-Math.ceil(W/step/2)-1; i*step<W/2+step; i++) {
        pen.save()
        pen.translate(x+i*step,0)
        pen.scale(step+1,1)
        pen.fillStyle = fold
        pen.fillRect(0,0,1,floor)
        pen.restore()
      }
      const dark = pen.createLinearGradient(0,0,0,floor)
      dark.addColorStop(0,'#120a10c0')
      dark.addColorStop(1,'#120a1020')
      pen.fillStyle = dark
      pen.fillRect(0,0,W,floor)
      // The stage out of old boards, with a golden edge
      const wood = pen.createLinearGradient(0,floor,0,cut)
      wood.addColorStop(0,'#4a2313')
      wood.addColorStop(1,'#a45d2c')
      pen.fillStyle = wood
      pen.fillRect(0,floor,W,cut-floor)
      Object.assign(pen,{strokeStyle:'#2a120a66',lineWidth:Math.max(1,u*.3)})
      pen.beginPath()
      for (let i=-30; i<=30; i++) {
        pen.moveTo(x+i*8*u,floor)
        pen.lineTo(x+i*11.5*u,cut)
      }
      pen.stroke()
      v.box('#120a10',0,cut,W,H-cut)
      v.box('#e9b84f',0,cut-.6*u,W,2.2*u)
      v.box('#8b6119',0,cut+1.6*u,W,.9*u)
      v.box('#2a0810',0,cut+2.5*u,W,5*u)
      // The first rows are full. Whoever sits in the middle would only see film.
      for (let row=0; row<6; row++) {
        const y = cut+(H-cut)*(.2+row*.18), size = 7*u*(1+row*.42), room = v.at(1,v.seek(Math.min(H,y-size*.6)))[0]-x+size*.8, ink = kit.blend('#6a1626','#1d0b12',row/5)
        for (let i=0; room+i*size*1.24<W/2+size; i++) for (const side of [-1,1]) {
          const at = x+side*(room+i*size*1.24+size*.5)
          v.ball(kit.blend(ink,'#0a0508',.72),at,y-size*.62,size*.27,size*.33)
          v.box(kit.blend(ink,'#e9b84f',.16),at-size*.5,y-size*.42,size,size*1.7,size*.22)
          v.box(ink,at-size*.5,y-size*.36,size,size*1.7,size*.2)
        }
      }
      if (!tall) for (const side of [0,1]) {
        const shade = pen.createLinearGradient(side ? W : 0,0,side ? W*.82 : W*.18,0)
        shade.addColorStop(0,'#0a0508b0')
        shade.addColorStop(1,'#0a050800')
        pen.fillStyle = shade
        pen.fillRect(side ? W*.8 : 0,0,W*.2,H)
      }
      // The frame of the screen
      v.box('#e9b84f',x-wide/2-1.6*u,top-1.6*u,wide+3.2*u,high+3.2*u,1.4*u)
      v.box('#17110f',x-wide/2-1*u,top-1*u,wide+2*u,high+2*u,1*u)
    },
    behind(pen, v) {
      const {x,top,high,wide,u} = screen(v), left = x-wide/2, {picture,rank} = v.titles[v.act], turn = Math.min(1,v.since/1100), floor = v.cut-13*u
      pen.save()
      pen.beginPath()
      pen.roundRect(left,top,wide,high,.6*u)
      pen.clip()
      if (turn<1) {
        // The leader of the film counts down to your number one.
        v.box('#cdc4ae',left,top,wide,high)
        pen.fillStyle = '#8f866f'
        pen.beginPath()
        pen.moveTo(x,top+high/2)
        pen.arc(x,top+high/2,wide,-Math.PI/2,turn*2*Math.PI-Math.PI/2)
        pen.fill()
        Object.assign(pen,{strokeStyle:'#1d1a17',lineWidth:.4*u})
        pen.beginPath()
        for (const [a,b,c,d] of [[left,top+high/2,left+wide,top+high/2],[x,top,x,top+high]]) {
          pen.moveTo(a,b)
          pen.lineTo(c,d)
        }
        pen.stroke()
        Object.assign(pen,{strokeStyle:'#fbf6e8',lineWidth:.9*u})
        for (const r of [.43,.36]) {
          pen.beginPath()
          pen.arc(x,top+high/2,high*r,0,7)
          pen.stroke()
        }
        Object.assign(pen,{fillStyle:'#1d1a17',font:`400 ${high*.56}px Limelight`,textAlign:'center',textBaseline:'alphabetic'})
        pen.fillText(rank,x,top+high*.7)
        pen.textAlign = 'start'
      } else pen.drawImage(picture,left,top,wide,high)
      // Light and dust of the old projector
      if (!kit.still()) {
        v.box(`rgba(255,246,221,${(.03+Math.random()*.04+v.beat*.05).toFixed(3)})`,left,top,wide,high)
        if (Math.random()<.3) v.box('#fff6dd55',left+Math.random()*wide,top,.25*u,high)
      }
      pen.restore()
      // Two spotlights meet on the one who plays.
      for (const side of [-1,1]) {
        const light = pen.createLinearGradient(0,0,0,v.cut)
        light.addColorStop(0,'#fff3c400')
        light.addColorStop(.35,'#fff3c414')
        light.addColorStop(1,'#fff3c44d')
        pen.globalAlpha = .55+.45*v.beat
        v.shape(light,[[x+side*(wide/2+14*u)-2*u,-u],[x+side*(wide/2+14*u)+2*u,-u],[x+15*u,floor+9*u],[x-15*u,floor+9*u]])
        pen.globalAlpha = 1
      }
      v.ball('#fff3c455',x,v.cut-4*u,17*u,4*u)
    },
    // The film itself: holes at both edges, and one frame after the other
    tape(pen, v) {
      v.fill(look.tape,-1,1,v.near,v.far)
      v.rows(1.62,d => v.fill('#2c1f1c',-.8,.8,d+.05,d+1.57))
      v.rows(.405,d => {
        const [,,s] = v.at(0,d), ink = kit.blend(look.tape,'#efe6cf',v.fog(d)*(.3+.62*v.words))
        if (s>26) for (const x of [-.945,.855]) v.fill(ink,x,x+.09,d+.1,d+.3)
      })
    },
    // All bulbs of a title hang on one cable.
    thread(pen, v, seen) {
      Object.assign(pen,{strokeStyle:'#0b0707',lineJoin:'round'})
      let last
      for (const {x,from,part} of seen) {
        const [X,Y,s] = v.at(x,Math.max(v.near,from))
        if (last && last[2]===part) {
          pen.lineWidth = Math.max(1,s*.024)
          pen.beginPath()
          pen.moveTo(last[0],last[1])
          pen.bezierCurveTo(last[0],(last[1]+Y)/2,X,(last[1]+Y)/2,X,Y)
          pen.stroke()
        }
        last = [X,Y,part]
      }
    },
    // The longer a note lasts, the longer is the light that it throws on the film.
    note(pen, v, {x,from,to,ink,star,lit,hot,gone,soft}) {
      const face = gone ? kit.blend(ink,look.tape,.78) : soft && !lit ? kit.blend(ink,look.tape,.35) : ink
      if (to-from>.3) v.fill(kit.blend(face,look.tape,gone ? .5 : lit ? .2 : .66),x-.045,x+.045,from,to)
      if (from>v.near+.1) bulb(v,x,from,star ? .125 : soft ? .075 : .09,face,gone ? -.01 : lit ? .6+hot*.4 : .12,hot*.06)
    },
    pad(pen, v, {x,ink,much}) {
      const [,,wide] = v.disc(x,0,.2)
      Object.assign(pen,{fillStyle:kit.blend('#120a10',ink,.12+much*.6),strokeStyle:'#e9b84f',lineWidth:Math.max(2,wide*.1)})
      pen.fill()
      pen.stroke()
      v.disc(x,0,.15)
      Object.assign(pen,{strokeStyle:ink,lineWidth:Math.max(2,wide*.09)})
      pen.stroke()
    },
    gem(pen, v, {x,d,ink,star,lost}) {
      const face = lost ? kit.blend(ink,look.tape,.72) : ink
      bulb(v,x,d,.17,face,lost ? 0 : star ? .55 : .22)
      if (star && !lost) {
        const [X,Y,s] = v.at(x,d,.12), wide = s*(.3+.05*v.beat)
        v.shape('#fffdf0',Array.from({length:8},(_,i) => [X+Math.cos(i*Math.PI/4)*wide*(i%2 ? .22 : 1),Y+Math.sin(i*Math.PI/4)*wide*(i%2 ? .22 : 1)]))
      }
    },
    head(pen, v) {
      pen.globalAlpha *= .8+.2*v.beat
      v.fill('#ffe9ae',-1,1,-.01,.014)
    },
    // Every hit lets some popcorn jump.
    spark(pen, v, {x,age,size,ink,star,seed}) {
      const [X,Y,s] = v.at(x,0,.08), [,,wide,tall] = v.disc(x,0,size*(.4+.6*age))
      kernels ??= popcorn(kit)
      pen.globalAlpha *= 1-age
      pen.strokeStyle = ink
      pen.lineWidth = Math.max(1.5,wide*.08)
      pen.beginPath()
      pen.ellipse(X,Y,wide,tall,0,0,7)
      pen.stroke()
      pen.globalAlpha = Math.min(1,(1-age)*2.4)
      for (let i=0; i<(star ? 9 : 5); i++) {
        const roll = Math.sin(i*91.7+seed*47)*.5+.5, way = (i+.5)/(star ? 9 : 5)*2-1, big = s*(.13+roll*.05)
        pen.save()
        pen.translate(X+(way+(roll-.5)*.3)*size*s*1.5*age,Y-(age*(1.6+roll)-age*age*2.2)*size*s*1.7)
        pen.rotate(roll*6+age*4*way)
        pen.drawImage(kernels[i%6],-big/2,-big/2,big,big)
        pen.restore()
      }
    }
  })
}

function scenes(kit) {
  const {f,t,escape,point,whole,head} = kit, {best,list,top,times} = f
  const quiz = kit.ask('month','amount','oldest'), kind = kit.kind
  // One evening at the cinema takes two hours and a bucket of five litres.
  const visits = Math.max(1,Math.ceil(f.seconds/7200)), litres = visits*5, tubs = litres/150
  const bags = Math.max(1,Math.round(litres/25)), room = tubs<1 ? t(`Damit ${bags===1 ? 'ist ein Rucksack' : `sind ${bags} Rucksäcke`} bis oben voll.`,`That fills ${kit.many(bags,'backpack','backpacks')} to the top.`) :
    t(`Damit ${tubs<1.5 ? 'ist eine Badewanne' : `sind ${tubs<10 ? point(tubs,tubs%1<.05 ? 0 : 1) : whole(tubs)} Badewannen`} randvoll.`,`That fills ${tubs<1.5 ? 'one bathtub' : `${tubs<10 ? point(tubs,tubs%1<.05 ? 0 : 1) : whole(tubs)} bathtubs`} to the brim.`)
  const reels = f.seconds*.456/1000
  const frames = Array.from({length:14},(_,i) => list[i%Math.min(list.length,5)])
  const order = [1,2,3,4,5,6,0], strongest = times && times.weekdays.indexOf(Math.max(...times.weekdays))
  const credit = (role, ...names) => `<div><dt>${role}</dt>${names.map(name => `<dd>${escape(name)}</dd>`).join('')}</div>`

  return [{
    id:'start', name:t('Zurückspulen','Rewind'),
    html:`<svg class="leader" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#cdc4ae" d="M-600-600h2200v1800H-600z"/><g class="weave"><path class="sweep" fill="#8f866f"/>
        <path d="M-600 300h2200M500-600v1800" stroke="#1d1a17" stroke-width="3"/><g fill="none" stroke="#fbf6e8" stroke-width="7"><circle cx="500" cy="300" r="236"/><circle cx="500" cy="300" r="204"/></g>
        <text class="month" x="500" y="418" text-anchor="middle">12</text></g><g class="scratches" stroke="#fffbee" stroke-width="1.500"><path/><path/><path/></g></svg>
      <div class="film"><ul>${frames.map(item => `<li>${kit.photo(item)}</li>`).join('')}</ul></div>
      <div class="low slate"><h1>${t('Dein Jahr','Your year')} ${f.year}</h1><p class="date"></p><div class="line"><button class="key plate" autofocus>${t('Zurückspulen','Rewind')}</button>
        <p class="text">${t('Zieh den Film nach unten zurück an den Anfang, oder halte die Taste.','Pull the film back down to its beginning, or hold the button.')}</p></div></div>`,
    start(el) {
      const find = selector => el.querySelector(selector), film = find('.film ul'), weave = find('.weave'), scratches = el.querySelectorAll('.scratches path')
      const rewind = kit.rewinder({button:find('.key'),sound:projector,
        draw(at,date,speed) {
          const month = date.getMonth(), part = date.getDate()/new Date(f.year,month+1,0).getDate(), a = part*Math.PI*2
          find('.month').textContent = month+1
          find('.sweep').setAttribute('d',part>=1 ? 'M-600-600h2200v1800H-600z' : `M500 300V-900A1200 1200 0 ${part>.5 ? 1 : 0} 1 ${(500+Math.sin(a)*1200).toFixed(1)} ${(300-Math.cos(a)*1200).toFixed(1)}Z`)
          film.style.transform = `translateY(${(-(1-at)*(100-100/14*4)).toFixed(3)}%)`
          find('.date').textContent = kit.day(date)
          // The picture trembles and the scratches jump while the film is running.
          if (!speed || kit.still()) return
          weave.setAttribute('transform',`translate(${(Math.random()*5-2.5).toFixed(1)} ${(Math.random()*5-2.5).toFixed(1)})`)
          for (const scratch of scratches) scratch.setAttribute('d',Math.random()<.4 ? `M${(Math.random()*1000).toFixed(0)}-600v1800` : '')
        },
        done() { weave.removeAttribute('transform'); find('.key').textContent = t('Film ab','Roll it'); find('.text').textContent = t('Bitte Platz nehmen. Die Vorstellung beginnt.','Please take your seats. The show is about to start.') }})
      kit.drag(find('.film'),(dx,dy) => rewind.push(dy*.34))
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`<i class="beam"></i><i class="beam two"></i><div class="house"><p class="sign" aria-hidden="true">${[...'KASSETTO'].map(letter => `<span>${letter}</span>`).join('')}</p>
        <div class="marquee">${bulbs}<div class="panel"><p>${t('Heute im Programm','Now showing')}</p><strong class="huge">${whole(head.value)}</strong><h2>${head.unit}</h2><p>${head.line}</p></div></div></div>
      <ul class="bills">${kit.totals.slice(0,5).map(({value,label}) => `<li><b>${whole(value)}</b>${label}</li>`).join('')}</ul><p class="text">${kit.aside}</p>`,
    start(el) { kit.count(el.querySelector('.huge'),head.value,{delay:500}); if (!kit.still()) el.classList.add('opens') }
  },{
    id:'popcorn', name:'Popcorn',
    html:`<canvas aria-hidden="true"></canvas><button class="box" aria-label="${t('Popcorn poppen lassen','Pop some popcorn')}"></button><div class="badge"><strong class="huge">${whole(litres)}</strong><h2>${t('Liter Popcorn','litres of popcorn')}</h2>
        <p class="text">${t(`Im Kino wären das ${kit.many(visits,'Abend','Abende')} mit je einem großen Eimer. ${room}`,`At the cinema that would be ${kit.many(visits,'evening','evenings')} with one large bucket each. ${room}`)}</p>
        <p class="text quiet">${t(`Der Film dazu wäre ${reels<20 ? point(reels) : whole(reels)} Kilometer lang.`,`The film itself would be ${reels<20 ? point(reels) : whole(reels)} kilometres long.`)}</p></div>`,
    start(el) {
      const canvas = el.querySelector('canvas'), lying = document.createElement('canvas'), flying = []
      const kernels = popcorn(kit)
      let width = 0, height = 0, size = 0, ready = 0
      const total = 330, roll = kit.dice(f.year)
      const spots = Array.from({length:total},(_,i) => { const x = (roll()+roll()+roll())/1.5-1, high = (1-Math.abs(x)**1.6)*(i/total)**.7*(.8+roll()*.2); return {x,high,turn:roll()*6.3,kind:Math.floor(roll()*6),grow:.8+roll()*.4} })
      const place = i => { const {x,high,turn,kind,grow} = spots[i]; return {x:width*(.5+x*.47),y:height*.94-height*.64*high,turn,kind,size:size*grow} }
      const stamp = (pen, {x,y,turn,kind,size}) => { pen.save(); pen.translate(x,y); pen.rotate(turn); pen.drawImage(kernels[kind],-size/2,-size/2,size,size); pen.restore() }
      const paint = pen => { pen.clearRect(0,0,width,height); pen.drawImage(lying,0,0,width,height); for (const kernel of flying) stamp(pen,kernel) }
      const settle = kernel => stamp(lying.getContext('2d'),kernel)
      const pen = kit.surface(canvas,(pen,w,h) => {
        ;[width,height,size] = [w,h,Math.max(44,Math.min(w,h*2)*.082)]
        lying.width = canvas.width
        lying.height = canvas.height
        lying.getContext('2d').setTransform(canvas.width/w,0,0,canvas.width/w,0,0)
        flying.length = 0
        if (kit.still()) ready = total
        for (let i=0; i<ready; i++) settle(place(i))
        paint(pen)
      })
      const throwing = (from, speed) => flying.push({...from,...speed,home:from})
      let running = false
      const run = () => {
        if (running || kit.still()) return
        running = true
        kit.frame(el,(time,step) => {
          for (const due=Math.min(total,time/1700*total); ready<due; ) { const home = place(ready++); flying.push({...home,home,y:-size-Math.random()*height*.4,dx:0,dy:.5+Math.random()*.3,spin:Math.random()*.01-.005}) }
          for (let i=flying.length; i--; ) {
            const kernel = flying[i]
            kernel.dy += step*.0022
            kernel.y += kernel.dy*step
            kernel.x += kernel.dx*step
            kernel.turn += kernel.spin*step
            if (kernel.dy>0 && kernel.y>=kernel.home.y) { settle({...kernel,y:kernel.home.y}); flying.splice(i,1) }
          }
          paint(pen)
          return running = flying.length>0 || ready<total
        })
      }
      run()
      if (!kit.still()) for (const wait of [250,700,1150]) kit.after(el,wait,() => kit.play(pop))
      el.querySelector('.box').onclick = () => {
        kit.play(pop)
        for (let i=0; i<16; i++) { const from = place(total-1-Math.floor(Math.random()*200)); throwing({...from,y:height*.8},{dy:-.55-Math.random()*.55,dx:Math.random()*.24-.12,spin:Math.random()*.02-.01}) }
        run()
      }
    }
  },{
    id:'posters', name:t('Die Hauptrollen','The leading roles'),
    html:`<h2>${t('Die Hauptrollen','Starring')}</h2><ol style="--count:${Math.min(5,list.length)}">${list.slice(0,5).map((part,i) => `<li class="${i ? '' : 'first'}"><div class="frame">${i ? '' : bulbs}${kit.art(part)}</div><p><b data-fit>${escape(part.name)}</b>${part.manga ? kit.chapters(part.count) : kit.hours(Math.max(1,Math.round(part.seconds/3600)))}</p></li>`).join('')}</ol>`,
    start(el) { if (!kit.still()) el.classList.add('lights'); kit.after(el,300,() => kit.play('toggle')) }
  },times && {
    id:'hall', name:t('Deine Wochentage','Your weekdays'),
    html:`<div class="screen"><h2>${t(`Dein Kinotag ist der ${kit.weekday(strongest)}`,`Your movie day is ${kit.weekday(strongest)}`)}</h2>
        <p class="text">${times.night ? t(`Die längste Vorstellung: ${kit.episodes(times.night.count)} am ${kit.day(times.night.start)}, bis ${kit.clock(times.night.end)} Uhr.`,`The longest show: ${kit.episodes(times.night.count)} on ${kit.day(times.night.start)}, until ${kit.clock(times.night.end)}.`) : t('Jeder Platz steht für einen Teil deines Jahres.','Every seat stands for a part of your year.')}</p></div>
      <ol class="seats">${order.map((day,row) => { const taken = Math.round(times.weekdays[day]/times.weekdays[strongest]*18), seats = kit.shuffled(Array.from({length:18},(_,i) => i),f.year+row).slice(0,taken)
        return `<li class="${day===strongest ? 'most' : ''}" style="--row:${row}"><b>${kit.weekday(day,'short')}</b><span aria-hidden="true">${Array.from({length:18},(_,i) => `<i class="${seats.includes(i) ? 'taken' : ''}" style="--i:${i}"></i>`).join('')}</span><em>${whole(times.weekdays[day])}</em></li>` }).join('')}</ol>`,
    start(el) { if (!kit.still()) el.classList.add('fills') }
  },quiz && {
    id:'curtains', name:t('Rate mal','Take a guess'),
    html:`<h2>${quiz.ask}</h2><ul>${quiz.options.map(({text,note = '',item,right},i) => `<li><button data-option><span class="plate" data-fit>${escape(text)}</span><span class="opening"><span class="behind">${item && right ? kit.photo(item) : ''}<em>${note || (right ? '★' : '✕')}</em></span><i></i><i></i></span></button></li>`).join('')}</ul>
      <p class="text" role="status">${t('Hinter einem Vorhang steckt die Antwort.','The answer is behind one of the curtains.')}</p>`,
    start(el) { kit.guess(el,quiz,() => kit.play(curtain)) }
  },best && {
    id:'best', name:t('Beste Folge','Best episode'),
    html:`<div class="wide">${kit.photo(best,true)}<div class="prize">${laurel}<p><span>${best.manga ? t('Bestes Kapitel','Best chapter') : t('Beste Folge','Best episode')}</span><strong>${point(best.score)}</strong><span>${f.year}</span></p>${laurel}</div></div>
      <div class="foot"><h2>${t('„','“')}${escape(kit.title(best))}${t('“','”')}</h2><p class="text">${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}</p>
        <button class="key plate open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>`,
    start(el) { el.querySelector('.open').onclick = () => kit.player.visit(best) }
  },{
    id:'award', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`<p class="and">${t('Und der Preis für dein Jahr geht an …','And the award for your year goes to …')}</p>
      <button class="envelope" title="${t('Umschlag noch einmal öffnen','Open the envelope again')}"><i class="inside"></i><span class="card"><small>${t('Zuschauertyp','Viewer type')} ${f.year}</small><b data-fit>${escape(kind.name)}</b></span><i class="front"></i><i class="flap"></i><i class="seal" aria-hidden="true">K</i></button>
      <p class="text">${kind.text}</p>`,
    start(el) {
      const envelope = el.querySelector('.envelope'), open = () => {
        envelope.classList.remove('opens')
        void envelope.offsetWidth
        envelope.classList.add('opens')
        kit.play(paper)
        kit.after(el,1000,() => kit.play(applause))
      }
      envelope.onclick = open
      kit.after(el,350,open)
    }
  },song(kit),{
    id:'credits', name:t('Abspann','Credits'),
    html:`<div class="roll" data-scroll tabindex="0" aria-label="${t('Abspann','Credits')}"><div class="names"><h2>${t('Dein Jahr','Your year')} ${f.year}</h2>
        <dl>${credit(t('In der Hauptrolle','Starring'),top.name)}${list.length>1 ? credit(t('In weiteren Rollen','Also starring'),...list.slice(1,7).map(({name}) => name)) : ''}
        ${credit(t('Regie und Fernbedienung','Directed and remote-controlled by'),t('Du','You'))}
        ${kit.totals.map(({value,label}) => credit(label,whole(value))).join('')}
        ${f.average ? credit(t('Durchschnittsnote','Average score'),point(f.average)) : ''}${credit('Popcorn',t(`${whole(litres)} Liter`,`${whole(litres)} litres`))}</dl>
        <p>${f.fillers ? t(`Bei diesem Jahr kamen keine Filler zu Schaden. ${kit.many(f.fillers,'wurde','wurden')} sogar angeschaut.`,`No fillers were harmed during this year. ${whole(f.fillers)} of them were even watched.`) : t('Alle Rechte an diesem Jahr liegen bei dir.','All rights to this year are yours.')}</p>
        <h2 class="last">${t('Fortsetzung folgt','To be continued')}<br>${f.year+1}</h2></div></div>
      <div class="can">${souvenir('cinema',f)}<h2>${t('Dein Jahr als Filmrolle','Your year as a film reel')}</h2><p class="text">${t('Der bunte Ring zeigt, wem deine Zeit gehört hat.','The coloured ring shows who got your time.')}</p>${kit.ending}</div>`,
    start(el, arrived) {
      const roll = el.querySelector('.roll')
      let hands = false, at = 0
      for (const type of ['pointerdown','wheel','keydown','focus']) roll.addEventListener(type,() => { hands = true },{passive:true})
      if (kit.still()) return
      arrived.then(() => kit.frame(el,(time,step) => {
        if (hands) return false
        roll.scrollTop = at += step*.05
        return at<roll.scrollHeight-roll.clientHeight
      }))
    }
  }]
}

// An iris opens and closes, like between the scenes of a silent movie.
function travel({from, to, ahead}) {
  const closed = 'circle(0% at 50% 50%)', open = 'circle(72% at 50% 50%)'
  play(reel)
  if (ahead) return [to.animate([{clipPath:closed},{clipPath:open}],{duration:720,easing:'cubic-bezier(.5,0,.3,1)',fill:'both'})]
  from.style.zIndex = 1
  return [from.animate([{clipPath:open},{clipPath:closed}],{duration:560,easing:'cubic-bezier(.6,0,.5,1)',fill:'both'})]
}

export default {fonts:{'Limelight':'limelight.woff2','League Gothic':'league-gothic.woff2'}, scenes, travel}
