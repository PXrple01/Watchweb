// Edition 13, the capsule machine: the kind that stands in front of Japanese shops. Turned the
// wrong way round it takes its capsules back, until the whole year is inside again.
import { souvenir, shares } from './souvenirs.js'
import { tone, noise, bell, clack } from '../sound.js'

const plop = (out, t, pitch = 1) => { tone(out,t,.13,520*pitch,210*pitch,.16); clack(out,t+.05,.12,1.5*pitch) }
const pop = (out, t) => { tone(out,t,.09,240,980,.22); noise(out,t+.05,.12,2600,1100,.12,{q:.8}); [0,4,7,12].forEach((n,i) => bell(out,t+.12+i*.06,1046*2**(n/12),.7,.035)) }
const rattle = (out, t) => { for (let i=0; i<14; i++) clack(out,t+i*.05+(i*7%5)*.008,.06+(i%3)*.03,1.1+(i*5%7)*.12) }
const empty = (out, t) => { tone(out,t,.18,300,150,.18); tone(out,t+.2,.3,220,95,.16) }
const jingle = (out, t) => [0,4,7,12,7,12,16].forEach((n,i) => bell(out,t+i*.085,784*2**(n/12),.6,.045))

export const candy = ['#ff5f7e','#ffc62e','#35c3a5','#4aa8ff','#9b6bff','#ff8f3f']

// --- Balls that fall, roll and pile up -----------------------------------------------------------
// Every step moves them and then pushes apart what overlaps. "lines" are the walls.
function heap(r, lines, pull) {
  const balls = []
  let calm = 0
  function step() {
    let fast = 0
    for (const b of balls) {
      const slow = b.hit ? .955 : .998, dx = (b.x-b.px)*slow, dy = (b.y-b.py)*slow
      b.hit = false
      b.px = b.x
      b.py = b.y
      b.x += dx
      b.y += dy+pull
      b.turn += dx/r
      fast = Math.max(fast,Math.abs(dx)+Math.abs(dy))
    }
    for (let pass=0; pass<5; pass++) {
      balls.sort((a,b) => a.x-b.x)
      for (let i=0; i<balls.length; i++) for (let k=i+1; k<balls.length && balls[k].x-balls[i].x<2*r; k++) {
        const a = balls[i], b = balls[k], dx = b.x-a.x, dy = b.y-a.y, far = Math.hypot(dx,dy)
        if (far>=2*r || !far) continue
        const move = (2*r-far)/far/2
        a.x -= dx*move
        a.y -= dy*move
        b.x += dx*move
        b.y += dy*move
        a.hit = b.hit = true
      }
      for (const b of balls) for (const [x,y,u,v] of lines) {
        const wx = u-x, wy = v-y, part = Math.max(0,Math.min(1,((b.x-x)*wx+(b.y-y)*wy)/(wx*wx+wy*wy))), dx = b.x-x-wx*part, dy = b.y-y-wy*part, far = Math.hypot(dx,dy)
        if (far>=r || !far) continue
        b.x += dx/far*(r-far)
        b.y += dy/far*(r-far)
        b.hit = true
      }
    }
    calm = fast<pull*1.6 ? calm+1 : 0
  }
  return {balls, step, get calm() { return calm>60 }, add(x, y, color, dx = 0, dy = 0) { calm = 0; balls.push({x,y,px:x-dx,py:y-dy,turn:x*7%6,color}) }}
}
// A capsule as a small picture: one half coloured, one half clear, and the light on top
function sprites(r, fine, dyes = candy) {
  const side = Math.ceil((r*2+4)*fine), make = draw => { const el = document.createElement('canvas'), pen = el.getContext('2d'); el.width = el.height = side; pen.scale(fine,fine); pen.translate(r+2,r+2); draw(pen); return el }
  return {side:side/fine, light:make(pen => {
    const shade = pen.createRadialGradient(-r*.3,-r*.35,r*.2,0,0,r)
    shade.addColorStop(0,'#fff0')
    shade.addColorStop(.72,'#3a144200')
    shade.addColorStop(1,'#3a144255')
    pen.fillStyle = shade
    pen.beginPath()
    pen.arc(0,0,r,0,7)
    pen.fill()
    pen.fillStyle = '#ffffffd9'
    pen.beginPath()
    pen.ellipse(-r*.36,-r*.44,r*.27,r*.15,-.7,0,7)
    pen.fill()
  }), capsules:dyes.map(color => make(pen => {
    pen.fillStyle = '#fffdf6'
    pen.beginPath()
    pen.arc(0,0,r,0,7)
    pen.fill()
    pen.fillStyle = color+'38'
    pen.fill()
    pen.fillStyle = color
    pen.beginPath()
    pen.arc(0,0,r,0,Math.PI)
    pen.fill()
    pen.fillRect(-r,-r*.09,r*2,r*.18)
    pen.fillStyle = '#ffffff80'
    pen.fillRect(-r,-r*.09,r*2,Math.max(1,r*.05))
  }))}
}
function drawBalls(pen, balls, {side,light,capsules}) {
  for (const b of balls) {
    pen.save()
    pen.translate(b.x,b.y)
    pen.save()
    pen.rotate(b.turn)
    pen.drawImage(capsules[b.color],-side/2,-side/2,side,side)
    pen.restore()
    pen.drawImage(light,-side/2,-side/2,side,side)
    pen.restore()
  }
}
// The colours come as often as their series.
function colorsOf(f, count, kit) {
  const list = shares(f,6).flatMap(({share},i) => Array(Math.max(1,Math.round(share*count))).fill(i%candy.length))
  return kit.shuffled(list,f.year)
}
function confetti(kit, el, x = .5, y = .45, count = 90) {
  if (kit.still()) return
  const canvas = document.createElement('canvas'), roll = kit.dice(count+7)
  canvas.className = 'confetti'
  el.append(canvas)
  const w = el.clientWidth, h = el.clientHeight, bits = Array.from({length:count},() => { const angle = -Math.PI*(.05+roll()*.9), fast = .4+roll()*.9; return {dx:Math.cos(angle)*fast*w*.0006,dy:Math.sin(angle)*fast*h*.0013,size:7+roll()*11,color:candy[Math.floor(roll()*candy.length)],spin:roll()*.02-.01,round:roll()<.4} })
  const pen = kit.surface(canvas,() => {})
  kit.frame(canvas,now => {
    pen.clearRect(0,0,w,h)
    for (const {dx,dy,size,color,spin,round} of bits) {
      pen.save()
      pen.translate(x*w+dx*now,y*h+dy*now+now*now*h*.0000008)
      pen.rotate(spin*now)
      pen.scale(1,Math.cos(now*.008+size))
      pen.fillStyle = color
      pen.beginPath()
      if (round) pen.arc(0,0,size*.55,0,7)
      else pen.rect(-size/2,-size/3,size,size*.66)
      pen.fill()
      pen.restore()
    }
    if (now>2600) { canvas.remove(); return false }
  })
}

// Things that you can fill: litres, name, plural, size in metres and the shape of the walls
const vessels = t => [
  [1,t('eine Müslischüssel','a cereal bowl'),t('Müslischüsseln','cereal bowls'),.2,[[-.5,-.44],[-.37,-.12],[-.2,0],[.2,0],[.37,-.12],[.5,-.44]],'#4aa8ff'],
  [10,t('einen Putzeimer','a bucket'),t('Putzeimer','buckets'),.32,[[-.5,-1.02],[-.37,0],[.37,0],[.5,-1.02]],'#ff5f7e'],
  [50,t('einen Wäschekorb','a laundry basket'),t('Wäschekörbe','laundry baskets'),.62,[[-.5,-.58],[-.4,0],[.4,0],[.5,-.58]],'#ffc62e'],
  [150,t('eine Badewanne','a bathtub'),t('Badewannen','bathtubs'),1.6,[[-.5,-.31],[-.46,-.1],[-.36,0],[.36,0],[.46,-.1],[.5,-.31]],'#ffffff'],
  [400,t('ein Planschbecken','a paddling pool'),t('Planschbecken','paddling pools'),2,[[-.5,-.2],[-.5,0],[.5,0],[.5,-.2]],'#ff8f3f']
]
const ball = (inside, i, extra = '') => `<span class="ball ${extra}" style="--dye:${candy[i%candy.length]}"><i class="low"></i>${inside}<i class="front"></i><i class="cap"></i></span>`

// The figure in the secret capsule is a tape with eyes. What it holds depends on the kind of viewer.
const gear = {
  distance:'<path d="M52 76q50-16 96 0v13q-46-15-96 0z" fill="#ff5f7e"/><path d="M52 82l-26-10M52 86l-22 8" stroke="#ff5f7e" stroke-width="8" stroke-linecap="round"/><path d="M8 150h26M2 168h22M10 186h20" stroke="#fff" stroke-width="6" stroke-linecap="round"/>',
  owl:'<path d="M50 82q14-56 92-46l20 34q-10-10-22-6 6 8 6 18z" fill="#5b4bd6"/><circle cx="166" cy="74" r="11" fill="#fff"/><path d="M50 80h98" stroke="#fff" stroke-width="13" stroke-linecap="round"/><path d="M20 24a22 22 0 1 0 24 32A26 26 0 0 1 20 24z" fill="#ffd84d"/>',
  early:'<g transform="translate(160 126)"><path d="M-20 0h42v30a14 14 0 0 1-14 14H-6a14 14 0 0 1-14-14z" fill="#fff"/><path d="M22 8q16 0 14 13t-15 11" fill="none" stroke="#fff" stroke-width="7"/><path d="M-20 5h42v6h-42z" fill="#ff8f3f"/><path d="M-8-12q-7-9 0-17t0-17M9-12q-7-9 0-17t0-17" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>',
  marathon:'<path d="M76 142l24 40 24-40" fill="none" stroke="#4aa8ff" stroke-width="9"/><circle cx="100" cy="190" r="17" fill="#ffc62e" stroke="#c98a00" stroke-width="4"/><path d="M36 60q-13 19 0 25 13-6 0-25zM166 48q-13 19 0 25 13-6 0-25z" fill="#9be0ff"/>',
  zapper:'<g transform="translate(168 132) rotate(18)"><rect x="-13" y="-26" width="28" height="66" rx="8" fill="#fff"/><circle cx="1" cy="-14" r="6" fill="#ff5f7e"/><path d="M-6 0h5v5h-5zM3 0h5v5H3zM-6 10h5v5h-5zM3 10h5v5H3zM-6 20h5v5h-5zM3 20h5v5H3z" fill="#2c1b47"/><path d="M-12-38q13-10 26 0M-20-49q21-17 42 0" fill="none" stroke="#ffc62e" stroke-width="6" stroke-linecap="round"/></g>',
  reader:'<path d="M100 168q-26-17-58-8v52q32-9 58 8 26-17 58-8v-52q-32-9-58 8z" fill="#fff"/><path d="M100 168v52M54 173q18-3 34 5M54 187q18-3 34 5M146 173q-18-3-34 5M146 187q-18-3-34 5" fill="none" stroke="#35c3a5" stroke-width="4" stroke-linecap="round"/><g fill="none" stroke="#ffc62e" stroke-width="6"><circle cx="72" cy="104" r="26"/><circle cx="128" cy="104" r="26"/></g>',
  judge:'<path d="M166 178V116" stroke="#c98a00" stroke-width="7"/><rect x="134" y="36" width="66" height="60" rx="9" fill="#fff" transform="rotate(9 166 66)"/><text x="166" y="81" text-anchor="middle" font-size="40" fill="#ff5f7e" transform="rotate(9 166 66)">10</text>',
  finisher:'<path d="M164 196V34" stroke="#c98a00" stroke-width="7" stroke-linecap="round"/><path d="M167 34h52v42h-52z" fill="#fff"/><path d="M167 34h13v14h-13zM193 34h13v14h-13zM180 48h13v14h-13zM206 48h13v14h-13zM167 62h13v14h-13zM193 62h13v14h-13z" fill="#2c1b47"/>',
  steady:'<g transform="translate(164 118) rotate(8)"><rect x="-24" y="-28" width="54" height="60" rx="7" fill="#fff"/><path d="M-24-21a7 7 0 0 1 7-7h40a7 7 0 0 1 7 7v10h-54z" fill="#ff5f7e"/><path d="M-12 8l11 12 20-24" fill="none" stroke="#35c3a5" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>',
  gourmet:'<path d="M62 72V54q-24-4-18-25 9-18 30-10 10-19 27-15t20 14q22-8 30 11 4 20-17 25v18z" fill="#fff"/><path d="M62 60h72" stroke="#dcd3ea" stroke-width="4"/><g transform="translate(170 134)" stroke="#dcd3ea" stroke-width="6" stroke-linecap="round" fill="none"><path d="M0-46v90M-11-46v20q0 9 11 9t11-9v-20"/></g>'
}
const figure = type => `<svg viewBox="-10 0 240 262" aria-hidden="true"><ellipse cx="100" cy="246" rx="86" ry="14" fill="#2c1b47" opacity=".18"/><g class="body" fill="none" stroke="#2c1b47" stroke-width="13" stroke-linecap="round"><path d="M74 196v36M126 196v36"/><path d="M48 158q-24 8-24 30M152 158q20-4 18-30"/></g><path d="M58 236h28M114 236h28" stroke="#ff5f7e" stroke-width="18" stroke-linecap="round"/>
  <rect x="36" y="72" width="128" height="130" rx="17" fill="#2c1b47"/><rect x="46" y="142" width="108" height="48" rx="8" fill="#fff8e8"/><circle cx="72" cy="104" r="22" fill="#fff"/><circle cx="128" cy="104" r="22" fill="#fff"/><g class="eyes" fill="#2c1b47"><circle cx="76" cy="106" r="11"/><circle cx="124" cy="106" r="11"/><g fill="#fff"><circle cx="80" cy="101" r="4"/><circle cx="128" cy="101" r="4"/></g></g><path d="M84 160q16 17 32 0" fill="none" stroke="#2c1b47" stroke-width="6" stroke-linecap="round"/><circle cx="62" cy="162" r="7" fill="#ff9fb4"/><circle cx="138" cy="162" r="7" fill="#ff9fb4"/>${gear[type]}</svg>`

// --- The song of the year comes off a conveyor belt. Every episode is a capsule, and when it is
// its turn it pops open. ---

function song(kit) {
  const {f,t,blend} = kit, dark = '#2c1b47', gold = '#ffd84d', cream = '#fffdf6', pink = candy[0]
  // Every title keeps its colour, whatever its place in the song.
  const dyes = [0,5,2,3,4].map(i => candy[i]), inks = f.song.map((_,i,all) => dyes[(all.length-1-i)%5]), look = {tape:dark, line:'#ffffff24', note:pink, star:gold, inks, lanes:[pink,candy[2],candy[3],candy[4]]}
  const roll = kit.dice(f.year), lots = Array.from({length:499},() => roll()), art = sprites(60,1.5,[...dyes,gold]), dyed = new Map([...dyes,gold].map((color,i) => [color,art.capsules[i]]))
  const show = v => { const box = v.show(16/9,.47), top = box.top-2*box.u; return {...box,top} }
  // A capsule from our sprites, "r" is half its width on the screen
  const put = (pen, color, x, y, r, turn) => {
    const side = art.side/120*r*2
    pen.save()
    pen.translate(x,y)
    pen.rotate(turn)
    pen.drawImage(dyed.get(color),-side/2,-side/2,side,side)
    pen.restore()
    pen.drawImage(art.light,x-side/2,y-side/2,side,side)
  }
  const star = (v, color, x, y, r, turn = 0) => v.shape(color,Array.from({length:10},(_,i) => { const far = i%2 ? r*.5 : r, angle = (i/5-.5)*Math.PI+turn; return [x+Math.cos(angle)*far,y+Math.sin(angle)*far] }))
  let pile = {}, old = 0
  // The rest of the capsules lies behind the titles, higher at the sides than in the middle.
  const heap = v => {
    const {W,cut,tall} = v, u = show(v).u, r = u*(tall ? 4.4 : 4)
    if (pile.W===W && pile.cut===cut) return pile
    const colors = colorsOf(f,240,kit), balls = []
    for (let row=0; row<3; row++) for (let x=(row%2)*r-r*.4, i=0; x<W+r; x+=r*2.04, i++) {
      const lot = lots[(row*97+i*13)%499], side = Math.abs(x/W-.5)*2
      if (row>side*side*2.3+lot*.7) continue
      balls.push({x,y:cut-r*.5-row*r*1.74,color:dyes[colors[balls.length%colors.length]%5],turn:lot*6.3,lot:lots[(row*31+i*7)%499]})
    }
    return pile = {W,cut,r,balls}
  }
  return kit.tape({
    name:t('Musik vom Fließband','Music from the belt'), look, font:'100px "Mochiy Pop One"',
    html:`<h1>${t('Musik vom Fließband','Music from the conveyor belt')}</h1><p class="text">${t('Jede Folge ist eine Kapsel: je besser deine Bewertung, desto höher der Ton. Zum Schluss kommt deine Nummer eins vom Band.','Every episode is a capsule: the better your rating, the higher the note. Your number one comes off the belt last.')}</p>`,
    tall:[[.49,.45,.765,.43,.44,.5],[.42,.38,.825,.43,.46,.5]],
    sign:({name, rank}) => kit.letters(name,{font:'150px "Mochiy Pop One"', fill:dark, rank:String(rank), rankFill:'#d92f57', lead:1.04, most:14}),
    turn(act, before) { old = before },
    spots(v) { const {u,spots} = show(v); return spots.map(([x,,size],i) => i ? [x,v.cut+(i>2 ? 1.4 : 2.2)*u,size*1.1] : [x,v.cut-4.4*u,29*u]) },
    back(pen, v) {
      const {W,cut} = v, sky = pen.createLinearGradient(0,0,0,cut)
      sky.addColorStop(0,'#bfe9ff')
      sky.addColorStop(1,'#eef9ff')
      pen.fillStyle = sky
      pen.fillRect(0,0,W,cut+2)
      // The light on the glass of the machine
      for (const [from,to,alpha] of [[.62,.7,.75],[.72,.74,.5],[.9,1.02,.55]]) {
        pen.globalAlpha = alpha
        v.shape('#ffffff',[[W*from,0],[W*to,0],[W*to-cut*.5,cut],[W*from-cut*.5,cut]])
      }
      pen.globalAlpha = 1
    },
    behind(pen, v) {
      const {W,H,cut,act,titles,since,beat,off} = v, {x,u,top,high,wide} = show(v), {r,balls} = heap(v), [,,s] = v.at(0,v.far)
      for (const {x:left,y,color,turn,lot} of balls) put(pen,color,left,y-(lot>.5 ? beat : off)*lot*r*.55,r,turn)
      // The front of the machine
      v.box(pink,0,cut,W,H-cut)
      v.box('#ff8fa5',0,cut,W,Math.max(7,1.8*u))
      v.box('#c93d6240',0,H-H*.05,W,H*.05)
      // A new picture turns round like a card.
      const part = Math.min(1,since/420), flat = Math.max(.02,Math.abs(1-part*2)), image = titles[part<.5 ? old : act].picture, rim = Math.max(5,1.5*u), round = 4*u
      pen.save()
      pen.translate(x,top+high/2)
      pen.rotate(-.022+beat*.008)
      pen.scale(part<1 ? flat : 1,1)
      v.box('#2c1b4722',-wide/2,-high/2+1.8*u,wide,high,round)
      v.box('#ffffff',-wide/2,-high/2,wide,high,round)
      pen.beginPath()
      pen.roundRect(-wide/2+rim,-high/2+rim,wide-rim*2,high-rim*2,round-rim*.6)
      pen.save()
      pen.clip()
      pen.drawImage(image,-wide/2,-high/2,wide,high)
      pen.restore()
      const text = `${t('Nr.','No.')} ${titles[part<.5 ? old : act].rank}`, size = high*.115
      pen.font = `400 ${size}px "Mochiy Pop One"`
      const long = pen.measureText(text).width
      v.box(dark,-wide/2+rim*2,-high/2+rim*2,long+size,size*1.7,size*.45)
      Object.assign(pen,{fillStyle:gold,textBaseline:'middle'})
      pen.fillText(text,-wide/2+rim*2+size/2,-high/2+rim*2+size*.88)
      pen.restore()
      // Here the belt comes out.
      const half = Math.max(s*1.5,15*u)
      v.box('#c79a12',x-half,cut-3.4*u,half*2,5.6*u,1.4*u)
      v.box(gold,x-half,cut-4.6*u,half*2,5.6*u,1.4*u)
      v.box('#fff1b0',x-half+1.4*u,cut-3.9*u,half*2-2.8*u,.8*u,.4*u)
      v.box(dark,x-s*1.16,cut-2.4*u,s*2.32,2.4*u+2,.7*u)
      for (let i=0; i<7; i++) v.box(i%2 ? '#ffffff' : pink,x-s*1.06+i*s*.31,cut-2.4*u,s*.26,(1.3+.5*Math.sin(v.run*5+i*2))*u,.3*u)
    },
    member(pen, v, {title,x,y,size,on,tilt,leap}) {
      const {thing,rank} = title, R = size/2, dye = dyes[(rank-1)%5], scale = R*(1.3+.36*on)/Math.max(thing.width,thing.height), [w,h] = [thing.width*scale,thing.height*scale], low = Math.asin(.22)
      if (!leap) v.ball('#2c1b4726',x,v.cut+(on ? -4.2 : 2.4)*show(v).u,R*.7,R*.09)
      pen.save()
      pen.translate(x,y-R)
      pen.rotate(tilt)
      pen.beginPath()
      pen.arc(0,0,R,0,Math.PI)
      pen.fillStyle = blend(dye,dark,.3)
      pen.fill()
      pen.fillStyle = '#ffffff70'
      if (on<1) {
        pen.globalAlpha = 1-on
        pen.beginPath()
        pen.arc(0,0,R,Math.PI,0)
        pen.fill()
        pen.globalAlpha = 1
      }
      pen.drawImage(thing,-w/2,-h/2-R*(.08+.34*on),w,h)
      pen.beginPath()
      pen.arc(0,0,R,low,Math.PI-low)
      pen.fillStyle = dye
      pen.fill()
      pen.fillStyle = '#ffffff59'
      pen.fillRect(-R*.97,R*.22,R*1.94,Math.max(1,R*.045))
      // The clear half comes off as soon as somebody plays.
      pen.translate(R*.96*on,-R*.1*on)
      pen.rotate(on*(1.02+v.beat*.08))
      pen.translate(-R*.96*on,0)
      pen.beginPath()
      pen.arc(0,0,R,Math.PI,0)
      pen.closePath()
      Object.assign(pen,{fillStyle:'#ffffff3d',strokeStyle:'#ffffff',lineWidth:Math.max(1.2,R*.045)})
      pen.fill()
      pen.stroke()
      pen.beginPath()
      pen.ellipse(-R*.42,-R*.52,R*.24,R*.13,-.75,0,7)
      pen.fillStyle = '#ffffffd9'
      pen.fill()
      pen.restore()
    },
    tape(pen, v) {
      v.fill('#2c1b4738',-1.12,1.24,v.near,v.far)
      v.fill('#e9dcf5',-1.12,1.12,v.near,v.far)
      v.fill(cream,-1.1,1.1,v.near,v.far)
      v.fill('#241539',-1,1,v.near,v.far)
      v.rows(.5,(d,k) => v.fill(k&1 ? '#36225a' : '#3e2968',-1,1,d,d+.46),v.near-.5)
      // Bright rollers on both sides, and arrows that show the way
      v.rows(.5,(d,k) => {
        for (const side of [-1.05,1.05]) {
          v.disc(side,d+.25,.03)
          pen.fillStyle = k&1 ? pink : gold
          pen.fill()
        }
      },v.near-.3)
      if (v.tracks<1) v.rows(2,d => {
        pen.globalAlpha = .1*(1-v.tracks)*v.fog(d)
        v.shape('#ffffff',[[-.2,.3],[0,0],[.2,.3],[.2,.52],[0,.22],[-.2,.52]].map(([x,more]) => v.at(x,d+more).slice(0,2)))
        pen.globalAlpha = 1
      },v.near)
    },
    line(pen, v, {d,bar}) { if (bar) v.fill('#ffffff40',-1,1,d-.008,d+.014) },
    lay(pen, v, {image,wide,from,to}) {
      v.fill('#1c1030',-.93,.95,from-.13,to+.09)
      v.fill('#ffffff',-.93,.93,from-.1,to+.1)
      for (const side of [-1,1]) v.fill(gold,side*.93,side*.86,from-.1,to+.1)
      v.print(image,-wide/2,wide/2,from,to)
    },
    // Long notes are long capsules: one half in colour, the other half clear.
    note(pen, v, {x,from,to,ink,star:best,soft,gone,lit,note}) {
      if (gone) return
      const r = best ? .125 : soft ? .076 : .095, start = lit ? Math.max(0,from) : from, turn = Math.sin(note.time*37)*.9, [X,Y,s] = v.at(x,start,r)
      v.disc(x+.02,start,r*1.06)
      pen.fillStyle = '#150a2680'
      pen.fill()
      if (to-start>.3) {
        const clear = blend(ink,'#ffffff',.82), half = (start+to)/2, end = (color, d) => {
          const [a,b,c] = v.at(x,d,r), side = art.side/60*r*c
          v.ball(color,a,b,r*c)
          pen.drawImage(art.light,a-side/2,b-side/2,side,side)
        }
        v.fill('#150a2680',x-r,x+r*1.15,start,to)
        end(clear,Math.min(to,v.far))
        v.fill(clear,x-r,x+r,half,to,r)
        v.fill(ink,x-r,x+r,start,half,r)
        v.fill('#ffffff70',x-r*.52,x-r*.24,start,to,r*1.75)
        end(ink,start)
      }
      else put(pen,ink,X,Y,r*s,turn)
      if (best) star(v,'#ffffff',X,Y,r*s*.66)
    },
    tracks(pen, v) { for (let i=1; i<4; i++) v.fill('#ffffff3d',-.884+i*.44,-.876+i*.44,v.near,v.far) },
    press(pen, v, lane, ink, much) {
      pen.globalAlpha *= much*.42
      v.fill(ink,-.86+lane*.44,-.46+lane*.44,-.2,3.6)
    },
    // Holes into which the capsules fit
    pad(pen, v, {x,ink,much}) {
      const [X,Y,wide,tall] = v.disc(x,0,.2)
      pen.fillStyle = ink
      pen.fill()
      v.ball('#ffffff70',X,Y-tall*.06,wide*.94,tall*.94)
      v.ball(ink,X,Y+tall*.02,wide*.92,tall*.9)
      v.ball(blend('#1c1030',ink,much*.85),X,Y,wide*.76,tall*.74)
    },
    gem(pen, v, {x,d,ink,star:best,lost}) {
      const r = best ? .165 : .15, [X,Y,s] = v.at(x,d,r)
      if (lost) pen.globalAlpha *= .3
      v.disc(x+.025,d,r*1.06)
      pen.fillStyle = '#150a2680'
      pen.fill()
      put(pen,ink,X,Y,r*s,0)
      if (best) star(v,'#ffffff',X,Y,r*s*.66)
    },
    tail(pen, v, {x,from,to,ink,held,lost}) {
      if (lost) pen.globalAlpha *= .3
      v.fill(held ? '#ffffff' : blend(ink,'#ffffff',.65),x-.06,x+.06,from,to,.02)
      v.fill(ink,x-.036,x+.036,from,to,.02)
    },
    head(pen, v) {
      v.fill('#1c1030',-1,1,-.05,-.012)
      v.fill(cream,-1,1,-.014,.02)
      for (const side of [-1.05,1.05]) {
        const [X,Y,s] = v.at(side,0,.07), r = s*.052
        v.box(dark,X-r*.4,Y,r*.8,s*.08)
        v.ball('#ffffff66',X,Y,r*(1.2+v.beat*1.1))
        v.ball(blend(gold,'#ffffff',v.beat*.6),X,Y,r)
      }
    },
    // Both halves fly apart, and confetti comes out.
    spark(pen, v, {x,age,size,star:best,ink,seed}) {
      const [X,Y,s] = v.at(x,0,.1), r = s*(best ? .15 : .115)*(size/.4)**.4, far = 1-(1-age)**2, lot = i => lots[Math.floor(seed*480+i*19)%499], fade = Math.min(1,(1-age)*2.6)
      pen.globalAlpha = fade
      for (const way of [-1,1]) {
        pen.save()
        pen.translate(X+way*far*s*.26*(.8+lot(1)*.5),Y-Math.sin(Math.min(1,age*1.1)*Math.PI*.8)*s*(way>0 ? .36 : .16)+(way<0 ? far*s*.05 : 0))
        pen.rotate(way*far*2.6)
        pen.beginPath()
        pen.arc(0,0,r,way>0 ? Math.PI : 0,way>0 ? 0 : Math.PI)
        pen.closePath()
        Object.assign(pen,{fillStyle:way>0 ? '#ffffffa0' : ink,strokeStyle:way>0 ? '#ffffff' : blend(ink,dark,.35),lineWidth:Math.max(1,r*.09)})
        pen.fill()
        pen.stroke()
        pen.restore()
      }
      for (let i=0; i<(best ? 22 : 11); i++) {
        const angle = -Math.PI*(.06+lot(i+10)*.88), out = far*s*(.22+lot(i+50)*.5)*(best ? 1.35 : 1), one = s*(.014+lot(i+90)*.018)
        pen.save()
        pen.translate(X+Math.cos(angle)*out,Y+Math.sin(angle)*out+age*age*s*.36)
        pen.rotate(lot(i+130)*6+age*7)
        pen.scale(1,Math.cos(age*11+i))
        v.box(candy[i%6],-one,-one*.7,one*2,one*1.4,i%3 ? 0 : one)
        pen.restore()
      }
      star(v,best ? gold : '#ffffff',X,Y-far*s*.17,r*(best ? 1.5 : .85)*Math.min(1,.3+age*4),Math.sin(age*5+seed*6)*.4)
    }
  })
}

function scenes(kit) {
  const {f,t,escape,point,whole,head,upright} = kit, {best,list,top,times} = f, kind = kit.kind
  const quiz = kit.ask('most','score','fillers'), amount = part => part.manga ? kit.chapters(part.count) : kit.hours(Math.max(1,Math.round(part.seconds/3600)))
  // Capsules measure 5 cm. Poured into something, about 109 cubic centimetres each.
  const count = f.episodes+f.films || f.chapters, litres = count*.109, vessel = vessels(t).filter(([size]) => size<=litres).at(-1) ?? vessels(t)[0], filled = Math.max(1,Math.floor(litres/vessel[0]))
  const most = times && Math.max(...times.months.map(({seconds}) => seconds/3600)), unit = times && ([.25,.5,1,2,5,10,20,50].find(n => most/n<=41) ?? 100), each = unit===.25 ? t('eine Viertelstunde','a quarter of an hour') : unit===.5 ? t('eine halbe Stunde','half an hour') : unit===1 ? t('eine Stunde','one hour') : unit && kit.hours(unit)
  const rarity = best && (best.score>=9.5 ? 'SSR' : best.score>=8.5 ? 'SR' : 'R')

  return [{
    id:'start', name:t('Zurückdrehen','Turn back'),
    html:`<canvas class="dome" aria-hidden="true"></canvas><div class="glass" aria-hidden="true"></div><div class="machine"><div class="words"><h1>${t('Dreh dein Jahr zurück in den Automaten','Turn your year back into the machine')}</h1><p class="date"></p></div><div class="crank" aria-hidden="true"><svg viewBox="-110 -110 220 220"><circle r="104" fill="#c93d62"/><circle r="100" fill="#fff"/><g fill="#ff5f7e"><path d="M-70-40A81 81 0 0 1 40-70l10-20 14 46-48 8 10-19A60 60 0 0 0-52-30zM70 40A81 81 0 0 1-40 70l-10 20-14-46 48-8-10 19A60 60 0 0 0 52 30z"/></g><g class="knob"><rect x="-86" y="-21" width="172" height="42" rx="21" fill="#c98a00"/><rect x="-86" y="-25" width="172" height="42" rx="21" fill="#ffc62e"/><circle r="36" cy="-3" fill="#ffd84d" stroke="#c98a00" stroke-width="5"/><circle cx="-60" cy="-9" r="7" fill="#fff" opacity=".7"/></g></svg></div><button class="key pill" autofocus>${t('Zurückdrehen','Turn back')}</button></div>`,
    start(el) {
      const canvas = el.querySelector('.dome'), date = el.querySelector('.date'), button = el.querySelector('.key'), knob = el.querySelector('.knob'), total = upright ? 84 : 96, colors = colorsOf(f,total+12,kit), roll = kit.dice(f.year)
      let pen, size, world, art, at = 0, wait = 0
      kit.surface(canvas,(on,w,h) => {
        const old = world?.balls ?? [], r = Math.sqrt(w*h*.76*.8/(total*Math.PI)), scale = size ? w/size.w : 1
        pen = on
        size = {w,h,r}
        art = sprites(r,on.canvas.width/w)
        world = heap(r,[[0,-h*3,0,h],[0,h,w,h],[w,h,w,-h*3]],r*.0062)
        for (const {x,y,color} of old) world.add(x*scale,Math.min(h-r,y),color)
        if (!old.length) for (let i=0; i<(upright ? 3 : 5); i++) world.add(w*(.16+i*.19),h-r,colors[i%colors.length])
        paint()
      })
      function paint() { pen.clearRect(0,0,size.w,size.h); drawBalls(pen,world.balls,art) }
      kit.frame(el,(now,step) => {
        const target = Math.round(at*total)
        wait -= step
        if (world.balls.length<target && wait<0) { wait = 16; const i = world.balls.length; world.add(size.r+roll()*(size.w-2*size.r),-size.r*(1+roll()*2),colors[i%colors.length],(roll()-.5)*size.r*.1,size.r*.16) }
        if (world.calm) return
        world.step()
        world.step()
        paint()
      })
      const rewind = kit.rewinder({button,sound:plop,
        draw(part,now) { at = part; date.textContent = kit.day(now); knob.setAttribute('transform',`rotate(${(-part*1080).toFixed(1)})`); if (kit.still() && part===1) { for (let i=world.balls.length; i<total; i++) world.add(size.r+roll()*(size.w-2*size.r),size.h-size.r-roll()*size.h*.8,colors[i%colors.length]); for (let i=0; i<200; i++) world.step(); paint() } },
        done() { kit.play(jingle); button.textContent = t('Kapsel öffnen','Open the capsule') }})
      kit.turn(el.querySelector('.crank'),degrees => { if (degrees) rewind.push(Math.abs(degrees)/900) })
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`<div class="egg"><i class="cap" aria-hidden="true"></i><h1><b>${whole(head.value)}</b><span>${head.unit}</span></h1><i class="cup" aria-hidden="true"></i></div><div class="slip"><h2>${t('Beipackzettel','Leaflet')}</h2><p>${head.line} ${kit.aside}</p><ul>${kit.totals.slice(0,5).map(({value,label}) => `<li><span>${label}</span><b>${whole(value)}</b></li>`).join('')}</ul></div>`,
    start(el) {
      const spring = 'cubic-bezier(.25,1.7,.45,1)'
      kit.play(rattle)
      kit.after(el,620,() => { kit.play(pop); confetti(kit,el,upright ? .5 : .32,.42) })
      kit.move(el.querySelector('.cap'),[{transform:'translateY(var(--shut)) rotate(-4deg)'},{transform:'translateY(var(--shut)) rotate(5deg)',offset:.18},{transform:'translateY(var(--shut)) rotate(-5deg)',offset:.3},{transform:'translateY(var(--shut))',offset:.44,easing:spring},{transform:'none'}],{duration:1300,easing:'linear'})
      kit.move(el.querySelector('.egg h1'),[{transform:'scale(.1)',opacity:0},{transform:'scale(.1)',opacity:1,offset:.45,easing:spring},{transform:'none',opacity:1}],{duration:1400,easing:'linear'})
      kit.move(el.querySelector('.slip'),[{transform:'translateY(60cqh) rotate(14deg)'},{transform:'none'}],{delay:1000,duration:700,easing:'cubic-bezier(.2,1.2,.4,1)'})
    }
  },{
    id:'fill', name:t('Randvoll','Full to the brim'),
    html:`<canvas class="pour" aria-hidden="true"></canvas><div class="words"><h1>${whole(count)} ${t(count===1 ? 'Kapsel' : 'Kapseln',count===1 ? 'capsule' : 'capsules')}</h1><p class="text">${t(`Eine für ${f.episodes ? 'jede Folge' : 'jedes Kapitel'}, jede fünf Zentimeter groß.`,`One for every ${f.episodes ? 'episode' : 'chapter'}, each five centimetres wide.`)} ${litres<1 ? t('Das reicht noch nicht ganz für eine Müslischüssel.','That is not quite enough for a cereal bowl.') : t(`Damit füllst du ${filled===1 ? vessel[1] : `${whole(filled)} ${vessel[2]}`}.`,`That fills ${filled===1 ? vessel[1] : `${whole(filled)} ${vessel[2]}`}.`)}</p></div>`,
    start(el) { kit.play(rattle); pour(kit,el.querySelector('.pour'),vessel,litres<1 ? count : Infinity,upright) }
  },{
    id:'set', name:t('Deine Sammlung','Your collection'),
    html:`<h1>${t(`Sammlung ${f.year}`,`Collection ${f.year}`)}</h1><ol data-count="${Math.min(6,list.length)}">${list.slice(0,6).map((part,i) => `<li><button aria-label="${escape(part.name)}">${ball(kit.object(part),i)}</button><b data-fit>${escape(part.name)}</b><span>${amount(part)}</span></li>`).join('')}</ol>`,
    start(el) {
      const buttons = [...el.querySelectorAll('li button')]
      buttons.forEach(button => { button.onclick = () => { kit.play(button.classList.toggle('open') ? pop : plop) } })
      kit.row(el.querySelectorAll('li'),[{transform:'translateY(-90cqh) rotate(-200deg)'},{transform:'none'}],{gap:120,delay:100,duration:900,easing:'cubic-bezier(.3,1.25,.5,1)'})
      // The first one opens by itself, so everybody sees that they can.
      kit.after(el,1500+buttons.length*120,() => { if (!el.querySelector('.open')) { buttons[0].classList.add('open'); kit.play(pop) } })
    }
  },times && {
    id:'jars', name:t('Zwölf Gläser','Twelve jars'),
    html:`<div class="words"><h1>${t(`Am vollsten: ${kit.month(times.strongest)}`,`Fullest of all: ${kit.month(times.strongest)}`)}</h1><p class="text">${t(`Eine Kugel ist ${each}. Zwölf Monate, zwölf Gläser.`,`One ball is ${each}. Twelve months, twelve jars.`)}</p></div><ol>${times.months.map(({seconds},i) => { const n = Math.round(seconds/3600/unit); return `<li class="${i===times.strongest ? 'full' : ''}">${jar(n,i,kit)}<b>${kit.month(i,'short').replace('.','')}</b><span>${whole(seconds/3600)} ${t('Std.','h')}</span></li>` }).join('')}</ol>`,
    start(el) { kit.play(rattle) }
  },quiz && {
    id:'pick', name:t('Rate mal','Take a guess'),
    html:`<h1>${quiz.ask}</h1><ul>${quiz.options.map(({text,note = ''},i) => `<li><button data-option>${ball(`<strong class="yes">★</strong><strong class="no">${t('Niete','Blank')}</strong>`,i*2+1)}<b data-fit>${escape(text)}</b><em>${note || '&nbsp;'}</em></button></li>`).join('')}</ul><p class="text" role="status">${t('In einer der drei steckt der Hauptgewinn.','One of the three holds the first prize.')}</p>`,
    start(el) { kit.guess(el,quiz,right => { kit.play(right ? pop : empty); if (right) confetti(kit,el,.5,.4) }) }
  },best && {
    id:'card', name:t('Beste Folge','Best episode'),
    html:`<div class="holo"><div class="sheet"><div class="face">${kit.photo(best,true)}<i class="shine"></i><i class="glitter"></i><span class="rare">${rarity}</span><p><b data-fit>${escape(kit.title(best))}</b><span>${escape([best.name,kit.place(best)].join(', '))}</span></p></div><div class="back"><b>K</b></div></div></div>
      <div class="words"><strong>${point(best.score)}</strong><h1>${t('Dein seltenster Fund','Your rarest find')}</h1><p class="text">${t(`${best.manga ? 'Ein einziges Kapitel' : 'Eine einzige Folge'} war dieses Jahr so gut. ${best.arc ? `${best.manga ? 'Es' : 'Sie'} kommt aus „${kit.titleOf(best.arc)}“.` : ''}`,`Only one ${best.manga ? 'chapter' : 'episode'} was this good this year. ${best.arc ? `It comes from “${kit.titleOf(best.arc)}”.` : ''}`)}</p><button class="key pill open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>`,
    start(el) {
      const holo = el.querySelector('.holo'), lean = (x, y) => { holo.style.setProperty('--x',x.toFixed(3)); holo.style.setProperty('--y',y.toFixed(3)) }
      let mine = 0
      kit.move(el.querySelector('.sheet'),[{transform:'translateY(80cqh) rotateY(-540deg) scale(.5)'},{transform:'none'}],{duration:1300,easing:'cubic-bezier(.2,.8,.3,1)'})
      kit.after(el,1100,() => { kit.play(jingle); confetti(kit,el,upright ? .5 : .3,.4,60) })
      const follow = e => { const box = holo.getBoundingClientRect(); mine = performance.now(); lean(Math.max(-1,Math.min(1,(e.clientX-box.left)/box.width*2-1)),Math.max(-1,Math.min(1,(e.clientY-box.top)/box.height*2-1))); return 0 }
      kit.grab(holo,follow,follow)
      holo.addEventListener('pointermove',e => { if (e.pointerType==='mouse') follow(e) })
      // Untouched, the card sways a little, so its foil shines on every device.
      if (!kit.still()) kit.frame(el,now => { if (performance.now()-mine>1800) lean(Math.sin(now/1300)*.55,Math.cos(now/1700)*.4) })
      el.querySelector('.open').onclick = () => kit.player.visit(best)
    }
  },{
    id:'secret', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`<button class="toy" title="${t('Figur anstupsen','Nudge the figure')}">${figure(f.type)}<span>${t('Nr.','No.')} ${f.year}</span></button><div class="words"><p class="text">${t('Die geheime Figur in dieser Serie:','The secret figure of this series:')}</p><h1 data-fit>${escape(kind.name)}</h1><p class="text">${kind.text}</p></div>`,
    start(el) {
      const toy = el.querySelector('.toy'), hop = () => { kit.play(plop); kit.move(toy.querySelector('svg'),[{transform:'none'},{transform:'scale(1.12,.84)',offset:.2},{transform:'translateY(-22%) scale(.92,1.1)',offset:.5},{transform:'scale(1.1,.88)',offset:.8},{transform:'none'}],{duration:620,easing:'ease-out'}) }
      toy.onclick = hop
      kit.after(el,350,hop)
    }
  },song(kit),{
    id:'end', name:t('Deine Kapsel','Your capsule'),
    html:`<div class="keep">${souvenir('capsules',f)}</div><div class="words"><h1>${t('Deine Kapsel','Your capsule')}</h1><p class="text">${t(`Darin steckt ${f.year}, Schicht für Schicht. Jede Farbe ist eine Serie.`,`${f.year} is inside, layer by layer. Every colour is a series.`)}</p>${kit.ending}</div>`,
    start(el) { kit.play(plop); kit.move(el.querySelector('.keep'),[{transform:'translateX(-90cqw) rotate(-720deg)'},{transform:'translateX(3cqw) rotate(20deg)',offset:.76},{transform:'translateX(-1cqw) rotate(-8deg)',offset:.9},{transform:'none'}],{duration:1300,easing:'cubic-bezier(.3,.5,.4,1)'}) }
  }]
}

// A jar with one ball for every hour, stacked like fruit
function jar(count, month, kit) {
  const roll = kit.dice(month+3), r = 8.6, each = [6,5], balls = []
  for (let row=0, left=count; left>0; row++) {
    const fits = each[row%2]
    for (let i=0; i<Math.min(fits,left); i++) balls.push(`<circle cx="${(50+(i-(fits-1)/2)*r*1.9).toFixed(1)}" cy="${(151-r-row*r*1.66).toFixed(1)}" r="${r-.4}" fill="${candy[Math.floor(roll()*candy.length)]}"/>`)
    left -= fits
  }
  return `<svg viewBox="-4 0 108 158" aria-hidden="true"><path d="M8 26Q-2 32-2 48v92q0 14 14 14h76q14 0 14-14V48q0-16-10-22z" fill="#fff" opacity=".5"/><g class="balls">${balls.join('')}</g><path d="M8 26Q-2 32-2 48v92q0 14 14 14h76q14 0 14-14V48q0-16-10-22z" fill="none" stroke="#fff" stroke-width="4"/><path d="M8 52v74" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/><rect x="4" y="6" width="92" height="20" rx="7" fill="#ff5f7e"/><rect x="4" y="6" width="92" height="7" rx="3.500" fill="#fff" opacity=".35"/></svg>`
}

// Capsules rain into a bucket or a bathtub until it runs over.
function pour(kit, canvas, [,,,metres,shape,color], limit, upright) {
  const {f} = kit, roll = kit.dice(f.year+1)
  let pen, size, world, art, walls, colors, total
  kit.surface(canvas,(on,w,h) => {
    pen = on
    const tall = Math.max(...shape.map(([,y]) => -y)), wide = Math.min(w*(upright ? .84 : metres>1 ? .6 : .46),h*(upright ? .42 : .52)/tall), r = Math.max(13,wide/metres*.025), x = w*(upright ? .5 : .67), y = h*(upright ? .74 : .84)
    walls = shape.map(([a,b]) => [x+a*wide,y+b*wide])
    size = {w,h,r,wide,x,y,top:y-tall*wide}
    art = sprites(r,on.canvas.width/w)
    world = heap(r,[...walls.slice(1).map((point,i) => [...walls[i],...point]),[-w,h*(upright ? .74 : .84)+wide*.045,w*2,h*(upright ? .74 : .84)+wide*.045]],r*.0075)
    total = Math.min(limit,340,Math.ceil(wide*tall*wide*.92*1.16/(Math.PI*r*r/.84))+6)
    colors = colorsOf(f,total,kit)
    if (kit.still()) { for (let i=0; i<total; i++) add(i,true); for (let i=0; i<260; i++) world.step() }
    paint()
  })
  function add(i, low) { const {x,wide,r,top,h} = size; world.add(x+(roll()-.5)*wide*.66,low ? top-roll()*h*.4 : -r-roll()*r*4,colors[i%colors.length],(roll()-.5)*r*.05,r*.2) }
  function paint() {
    const {w,h,wide,x,y} = size, line = Math.max(6,wide*.016)
    pen.clearRect(0,0,w,h)
    pen.lineJoin = pen.lineCap = 'round'
    const path = () => { pen.beginPath(); walls.forEach(([a,b],i) => pen[i ? 'lineTo' : 'moveTo'](a,b)) }
    if (metres===1.6) for (const side of [-1,1]) { pen.fillStyle = '#ffc62e'; pen.beginPath(); pen.arc(x+side*wide*.32,y+wide*.02,wide*.032,0,7); pen.fill() }
    path()
    pen.closePath()
    pen.fillStyle = '#ffffff4d'
    pen.fill()
    drawBalls(pen,world.balls,art)
    path()
    pen.lineWidth = line*2.6
    pen.strokeStyle = '#ffffff'
    pen.stroke()
    path()
    pen.lineWidth = line
    pen.strokeStyle = color==='#ffffff' ? '#ff9fb4' : color
    pen.stroke()
    if (metres===.32 && !upright) { pen.beginPath(); pen.lineWidth = line*.8; pen.strokeStyle = '#ffffff'; pen.arc(x,walls[0][1],wide*.5,Math.PI*1.04,Math.PI*1.96); pen.stroke() }
  }
  let next = 0, wait = 300
  if (!kit.still()) kit.frame(canvas,(now,step) => {
    wait -= step
    const pace = Math.max(9,2600/total)
    while (wait<0 && next<total) { wait += pace; add(next++) }
    if (next>=total && world.calm) return
    world.step()
    world.step()
    paint()
  })
}

// Three candy coloured circles grow out of the middle, the next page comes with them.
function travel({from, to, ahead, stage}) {
  const rings = candy.slice(0,3).map((color,i) => {
    const el = document.createElement('div')
    el.className = 'ring'
    el.style.background = candy[(i*2+(ahead ? 0 : 3))%candy.length]
    stage.append(el)
    return el.animate([{clipPath:'circle(0 at 50% 50%)'},{clipPath:'circle(76% at 50% 50%)'}],{duration:560,delay:i*95,easing:'cubic-bezier(.5,0,.3,1)',fill:'both'})
  })
  to.style.zIndex = 9
  const last = to.animate([{clipPath:'circle(0 at 50% 50%)'},{clipPath:'circle(76% at 50% 50%)'}],{duration:620,delay:290,easing:'cubic-bezier(.5,0,.3,1)',fill:'both'}), gone = () => { rings.forEach(({effect}) => effect.target.remove()); to.style.zIndex = '' }
  last.finished.then(() => { gone(); last.cancel() },gone)
  return [...rings,last]
}

export default {fonts:{'Mochiy Pop One':'mochiy-pop-one.woff2'}, scenes, travel}
