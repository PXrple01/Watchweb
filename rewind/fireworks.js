// Edition 15, the fireworks: a summer festival by the river. Backwards the sparks fly together
// again, slip into their rockets and sink down to the raft. After this one it starts all over
// with the videotape.
import { souvenir } from './souvenirs.js'
import { tone, noise, bell, clack, drum, thump, sheet, play } from '../sound.js'

const whistle = (out, t, pitch = 1) => tone(out,t,.62,480*pitch,1650*pitch,.028,{attack:.05})
const boom = (out, t, pitch = 1) => { thump(out,t,.5); noise(out,t,.5,900*pitch,160,.16,{q:.5}); for (let i=0; i<14; i++) noise(out,t+.2+i*.045+(i*7%5)*.009,.03,3400+(i%4)*700,2600,.028,{q:1.4}) }
const back = (out, t, pitch = 1) => { noise(out,t,.3,300,2600*pitch,.07,{q:.7,attack:.26}); tone(out,t+.2,.4,1500*pitch,420,.03) }
const taiko = (out, t) => [0,.26,.52,.65,.78,1.04].forEach((at,i) => drum(out,t+at,i%5 ? .3 : .46,i%2 ? .9 : .7))
const flutter = (out, t, pitch = 1) => { for (let i=0; i<9; i++) clack(out,t+i*.034,.09,(1.5+i*.05)*pitch); sheet(out,t+.05,.34,.16) }
const rattle = (out, t) => { for (let i=0; i<16; i++) clack(out,t+i*.052+(i*5%4)*.007,.1+(i%3)*.04,.9+(i*3%5)*.14) }
const chime = (out, t) => [0,5,7,12].forEach((n,i) => bell(out,t+i*.11,988*2**(n/12),1.4,.05))

// Four characters: fire, flower, great and luck. The first two together mean fireworks.
const signs = {
  flower:'M30 31L42 36Q40 40 38 43Q36 46 33 49L33 49L33 96L22 96L22 61Q19 63 16 65Q13 67 10 68L10 68Q9 69 7 70Q4 71 3 71L3 71Q3 71 2 71Q2 71 2 70L2 70Q2 70 3 69L3 69Q11 61 18 52Q25 42 30 31L30 31ZM97 79L97 79Q97 81 96 83Q94 85 93 87L93 87Q90 89 86 91Q82 93 78 95Q74 96 70 96L70 96Q65 96 61 95Q57 95 54 93Q50 91 48 88Q46 84 46 79L46 79Q46 68 46 57Q46 45 46 34L46 34L58 34Q58 43 58 52Q58 61 58 70L58 70Q58 74 58 78Q58 81 59 84Q60 86 63 88Q66 89 71 89L71 89Q80 89 87 84L87 84Q85 83 85 79L85 79Q85 77 86 75Q88 73 91 73L91 73Q93 73 95 75Q97 77 97 79ZM87 42L87 42Q87 42 87 43Q86 44 86 44L86 44Q84 47 81 50Q78 53 75 55Q71 58 68 60Q64 62 61 62L61 62Q61 62 61 62Q61 62 61 62L61 62Q61 62 60 62Q60 62 60 62L60 62Q60 61 60 61Q60 60 61 60L61 60Q63 57 66 52Q69 48 71 43Q73 38 74 34L74 34Q76 35 78 36Q80 37 82 38L82 38Q83 39 84 40Q86 40 87 41L87 41Q87 41 87 42ZM93 17L93 17Q93 20 91 22Q89 23 87 23L87 23L64 23Q63 25 62 27Q60 29 59 30Q57 32 55 32L55 32Q55 32 54 31Q53 31 53 30L53 30Q53 28 54 27Q54 25 54 23L54 23L41 23L42 30L30 30L29 23L6 23L6 19L29 19L29 6L41 5L41 19L55 19L56 4Q57 4 59 4Q61 4 64 5Q66 5 68 5Q70 5 70 6L70 6Q70 6 71 6Q71 6 71 7L71 7Q71 7 70 9Q70 11 69 13Q68 15 67 16Q66 18 66 19L66 19L80 19Q79 18 79 18Q79 18 79 17L79 17Q79 15 81 13Q83 11 86 11L86 11Q89 11 91 13Q93 15 93 17Z',
  fire:'M35 33L35 33Q35 33 34 34Q34 34 34 35L34 35Q29 42 22 48L22 48Q21 49 19 50Q17 52 15 53Q13 54 12 54L12 54Q11 54 11 53L11 53Q11 52 11 52Q11 51 12 51L12 51Q15 46 17 40Q20 34 21 28L21 28Q23 28 26 29Q28 30 30 31L30 31Q31 31 32 31Q33 31 34 32L34 32Q35 32 35 33ZM98 91L98 91Q98 93 96 95Q94 96 92 96L92 96Q90 96 88 96Q86 95 84 95L84 95Q76 93 70 88Q64 83 59 77Q55 71 51 64L51 64L51 64Q48 71 43 77Q39 83 32 87L32 87Q29 88 26 90Q22 92 19 93Q15 94 12 95L12 95Q11 95 9 95Q7 95 5 95L5 95Q4 95 4 95L4 95Q4 94 5 94Q6 94 6 94L6 94Q8 93 10 92Q12 91 14 90L14 90Q18 88 21 85Q24 83 27 80L27 80Q33 73 37 66Q40 60 41 52Q43 45 43 36L43 36Q43 29 43 22Q43 15 42 8L42 8L56 8L56 31Q56 37 55 43Q55 48 54 54L54 54L60 51Q63 58 66 66Q70 74 75 80Q80 87 87 91L87 91Q87 89 89 87Q90 86 92 86L92 86Q94 86 96 87Q98 89 98 91ZM90 30L90 30Q90 31 90 31Q89 32 89 32L89 32Q85 37 79 41Q73 45 67 48L67 48Q66 48 65 49Q64 49 63 49L63 49Q63 49 62 49Q62 49 62 48L62 48Q62 47 62 47L62 47Q63 46 64 44Q65 43 66 41L66 41Q72 32 76 22L76 22Q77 23 79 24Q81 25 84 26Q86 27 88 28Q90 29 90 29L90 29Q90 30 90 30Z',
  great:'M98 91L98 91Q98 93 96 94Q94 96 92 96L92 96Q90 96 88 95Q86 94 83 93Q81 92 80 91L80 91Q70 85 63 76Q56 67 52 56L52 56L52 56Q48 66 43 73Q39 80 30 86L30 86Q28 87 25 89Q22 90 20 91L20 91Q18 92 15 92Q13 93 10 94Q8 94 6 94L6 94Q6 94 5 94Q5 94 5 94L5 94Q5 93 5 93Q5 93 6 93L6 93Q6 93 7 92Q7 92 7 92L7 92Q10 91 12 89Q14 88 16 87L16 87Q23 82 28 75L28 75Q34 67 38 57Q41 48 42 38L42 38L8 38L8 33L42 33Q42 31 42 30Q42 28 42 27L42 27Q42 22 42 17Q42 12 42 7L42 7L57 7Q57 14 56 20Q56 26 56 33L56 33L79 33Q79 30 81 27Q83 25 86 25L86 25Q89 25 91 27Q94 29 94 32L94 32Q94 35 91 36Q89 38 86 38L86 38L56 38Q56 39 55 41Q55 42 55 44L55 44L62 42Q63 50 66 57Q69 64 72 70L72 70Q75 75 79 80Q83 86 87 89L87 89Q88 87 89 86Q91 85 93 85L93 85Q95 85 97 87Q98 88 98 91Z',
  luck:'M69 79L69 66L30 66L30 90L60 90Q66 90 67 87Q69 84 69 79L69 79ZM82 61L82 79Q82 86 80 89Q77 92 73 94Q68 95 63 95L63 95L18 95L18 61L82 61ZM96 22L96 22Q96 24 94 26Q92 27 90 27L90 27L56 27L56 45L75 45Q75 42 76 40Q78 38 81 38L81 38Q83 38 85 40Q87 41 87 44L87 44Q87 47 85 48Q83 49 81 49L81 49L14 49L14 45L43 45L43 27L6 27L6 22L43 22L43 6L56 6L56 22L82 22Q82 19 84 17Q86 15 89 15L89 15Q91 15 94 17Q96 19 96 22Z'
}
const sign = (...names) => `<svg viewBox="0 0 ${names.length*100} 100" aria-hidden="true">${names.map((name,i) => `<path transform="translate(${i*100} 0)" d="${signs[name]}"/>`).join('')}</svg>`
const palette = [['#ffd36b','#ff8a3d'],['#ff5a4a','#ffd36b'],['#ff7ac0','#fff0c9'],['#74e4ff','#ffffff'],['#a7f36d','#ffd36b'],['#b995ff','#ff7ac0']]

// --- Fireworks ----------------------------------------------------------------------------------
const shapes = ['ball','ball','ring','willow','palm']
function shell(roll, shape = shapes[Math.floor(roll()*shapes.length)]) {
  const lean = roll()*2-1
  return {shape, colors:shape==='willow' ? palette[0] : palette[Math.floor(roll()*palette.length)], sparks:Array.from({length:shape==='palm' ? 26 : shape==='willow' ? 96 : 124},(_,i) => {
    const a = roll()*Math.PI*2, z = roll()*2-1, flat = Math.sqrt(1-z*z), inner = i%3===0, ring = shape==='ring' && !inner, far = ring ? 1 : inner ? .5 : 1
    const [x,y] = ring ? [Math.cos(a),Math.sin(a)*.4] : [Math.cos(a)*(shape==='palm' ? 1 : flat),Math.sin(a)*(shape==='palm' ? 1 : flat)]
    return {x:(x-y*lean*.6*ring)*far,y:(y+x*lean*.6*ring)*far-(shape==='willow' || shape==='palm' ? .34 : .08),inner,life:.74+roll()*.26,blink:roll()*6}
  })}
}
// "age" is 0 when a rocket bursts and 1 when its last spark is gone. That is why everything can
// run backwards as well. "flip" turns it upside down, for the water.
function burst(pen, {shape, colors, sparks}, x, y, size, age, flip = 1, bright = 1) {
  if (age<=0 || age>=1) return
  const heavy = shape==='willow' ? .95 : shape==='palm' ? .6 : .26, tail = shape==='willow' ? .4 : shape==='palm' ? .5 : .1, out = k => 1-Math.exp(-3.8*k)
  if (age<.16) {
    const light = pen.createRadialGradient(x,y,0,x,y,size*1.15)
    light.addColorStop(0,colors[1])
    light.addColorStop(1,'#0000')
    pen.globalAlpha = (1-age/.16)*.6*bright
    pen.fillStyle = light
    pen.fillRect(x-size*1.2,y-size*1.2,size*2.4,size*2.4)
  }
  for (const s of sparks) {
    const k = age/s.life, was = Math.max(0,k-tail)
    if (k>=1) continue
    pen.globalAlpha = (k<.62 ? 1 : (1-k)/.38)*(k>.55 && Math.sin(age*110+s.blink)<-.15 ? .35 : 1)*bright
    pen.strokeStyle = colors[(k>.42)===s.inner ? 0 : 1]
    pen.lineWidth = Math.max(1.1,size*(shape==='palm' ? .017 : .011)*(1-k*.55))
    pen.beginPath()
    pen.moveTo(x+s.x*out(was)*size,y+(s.y*out(was)+was*was*heavy)*size*flip)
    pen.lineTo(x+s.x*out(k)*size,y+(s.y*out(k)+k*k*heavy)*size*flip)
    pen.stroke()
  }
  pen.globalAlpha = 1
}
// The rocket on its way up
function rise(pen, fromX, fromY, x, y, k, bright = 1) {
  for (let i=0; i<16; i++) {
    const at = k-i*.022
    if (at<0) break
    const up = 1-(1-at)**2, px = fromX+(x-fromX)*up+Math.sin(at*24)*1.6, py = fromY+(y-fromY)*up
    pen.globalAlpha = (1-i/16)*bright
    pen.fillStyle = i<2 ? '#fff6da' : '#ffb35a'
    pen.beginPath()
    pen.arc(px,py+(i ? (i*7%5) : 0),Math.max(.8,3.4-i*.17),0,7)
    pen.fill()
  }
  pen.globalAlpha = 1
}
// A sky that launches a rocket wherever somebody touches it, and from time to time by itself. If
// nothing should move, a few bursts stand still where they do not cross the words ("calm").
function sky(kit, canvas, {every = 900, top = .1, low = .5, left = .08, right = .92, calm = []} = {}) {
  const roll = kit.dice(kit.f.year*3), flying = []
  let pen, size, wait = 300, clean = true
  kit.surface(canvas,(on,w,h) => { pen = on; size = {w,h}; if (kit.still()) { flying.length = 0; for (const [x,y] of calm) launch(x*w,y*h) } })
  function launch(x, y, big = 1) {
    const {w,h} = size, one = {x,y,from:x+(roll()-.5)*w*.1,up:620+roll()*260,shell:shell(roll),size:Math.min(w,h)*(.19+roll()*.13)*big,began:null}
    if (kit.still()) { pen.globalCompositeOperation = 'lighter'; burst(pen,one.shell,x,y,one.size,.4); return }
    flying.push(one)
  }
  if (!kit.still()) kit.frame(canvas,(now,step) => {
    wait -= step
    if (every && wait<0) { wait = every*(.6+roll()*.8); launch(size.w*(left+roll()*(right-left)),size.h*(top+roll()*(low-top))) }
    if (!flying.length && clean) return
    pen.globalCompositeOperation = 'source-over'
    pen.clearRect(0,0,size.w,size.h)
    pen.globalCompositeOperation = 'lighter'
    clean = !flying.length
    for (const one of [...flying]) {
      one.began ??= now
      const at = now-one.began
      if (at<one.up) rise(pen,one.from,size.h,one.x,one.y,at/one.up)
      else {
        if (!one.loud) { one.loud = true; if (one.mine) kit.play(boom,.8+roll()*.5) }
        const age = (at-one.up)/2100
        burst(pen,one.shell,one.x,one.y,one.size,age)
        if (age>=1) flying.splice(flying.indexOf(one),1)
      }
    }
  })
  return (x, y) => { launch(x,y,1.25); if (flying.length) flying.at(-1).mine = true; kit.play(whistle,.8+roll()*.4) }
}

// --- Pages --------------------------------------------------------------------------------------
const hills = `<svg class="shore" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#1c0c3d" d="M0 604V548q90-42 190-26 110-60 220-10 90-34 170 4 120-66 250-14 80-26 170 12 110-54 220-8 120-30 220 22v76z"/><path fill="#0c0522" d="M0 596h1440v8H0z"/>
  <g fill="none" stroke="#0c0522"><path d="M120 612Q430 486 740 612" stroke-width="17"/><path d="M110 588Q430 456 750 588" stroke-width="5"/><g stroke-width="5">${Array.from({length:15},(_,i) => { const x = 150+i*40, y = 612-126*(1-((x-430)/310)**2)*.5; return `<path d="M${x} ${y.toFixed(0)}v-30"/>` }).join('')}<path d="M250 572v60M340 552v80M430 546v86M520 552v80M610 572v60" stroke-width="12"/></g></g>
  <g class="lamps">${Array.from({length:7},(_,i) => { const x = 190+i*80, y = 577-126*(1-((x-430)/310)**2)*.5; return `<circle cx="${x}" cy="${y.toFixed(0)}" r="6"/>` }).join('')}</g>
  ${[[880,668,1],[1180,712,1.35],[560,730,1.2]].map(([x,y,big]) => `<g transform="translate(${x} ${y}) scale(${big})"><path class="shine" d="M-62 10h124l-10 44h-104z"/><path fill="#0c0522" d="M-96-8H96l-20 20H-76zM-66-44H66l10 9H-76z"/><path fill="#ffb35a" d="M-60-34H60v24H-60z" opacity=".9"/><path fill="#0c0522" d="M-42-34h4v24h-4zM-16-34h4v24h-4zM12-34h4v24h-4zM38-34h4v24h-4z"/><g class="lamps">${[-54,-27,0,27,54].map(dx => `<circle cx="${dx}" cy="-28" r="5"/>`).join('')}</g></g>`).join('')}</svg>`
const crowd = `<svg class="crowd" viewBox="0 0 1440 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#0a041b">${Array.from({length:27},(_,i) => { const x = i*56-6+(i*13%17), y = 64+(i*29%31), r = 17+(i*7%6), hand = i%5===2; return `<path d="M${x-31} 172q-2-${106-y+22} 31-${106-y+22}t31 ${106-y+22}z"/><circle cx="${x}" cy="${y}" r="${r}"/>${i%4===1 ? `<circle cx="${x}" cy="${y-r+1}" r="8"/>` : ''}${hand ? `<path d="M${x+22} 130l16-62" stroke="#0a041b" stroke-width="7"/><circle cx="${x+42}" cy="50" r="23"/>` : ''}` }).join('')}</g></svg>`

// --- The song of the year is a show with music. Every episode is a lantern on the river. When it
// is its turn it becomes a rocket, and every title has its own kind of fireworks. ---

function song(kit) {
  const {f,t,blend} = kit, dark = '#160722', gold = '#ffd36b', cream = '#fff3dc', red = '#c93020', dyes = ['#ff5a4a','#74e4ff','#a7f36d','#ff7ac0','#b995ff']
  const count = f.song.length, own = i => (count-1-i)%5, look = {tape:'#150a33', line:'#ffffff1f', note:'#ff5a4a', star:gold, inks:f.song.map((_,i) => dyes[own(i)]), lanes:['#ff5a4a','#ff7ac0','#74e4ff','#a7f36d']}
  const roll = kit.dice(f.year+15), lots = Array.from({length:499},() => roll()), show = v => v.show(16/9,.5)
  const paint = (w, h, draw) => { const el = document.createElement('canvas'); el.width = w; el.height = h; draw(el.getContext('2d')); return el }
  // Soft light in every colour, and a lantern of paper in it
  const lights = new Map(), lamps = new Map()
  const light = color => lights.get(color) ?? lights.set(color,paint(64,64,pen => {
    const soft = pen.createRadialGradient(32,32,0,32,32,32)
    for (const [at,much] of [[0,'ff'],[.18,'c8'],[.45,'52'],[1,'00']]) soft.addColorStop(at,color+much)
    pen.fillStyle = soft
    pen.fillRect(0,0,64,64)
  })).get(color)
  const lamp = color => lamps.get(color) ?? lamps.set(color,paint(120,150,pen => {
    const soft = pen.createRadialGradient(60,84,4,60,78,82)
    soft.addColorStop(0,'#fffbe8')
    soft.addColorStop(.3,blend(color,'#ffffff',.62))
    soft.addColorStop(1,blend(color,'#2a0a24',.12))
    pen.fillStyle = blend(color,'#ffffff',.3)
    pen.beginPath()
    pen.ellipse(60,22,38,12,0,0,7)
    pen.fill()
    pen.fillStyle = '#fffbe8'
    pen.beginPath()
    pen.ellipse(60,22,25,7,0,0,7)
    pen.fill()
    pen.fillStyle = soft
    pen.beginPath()
    pen.moveTo(22,22)
    pen.quadraticCurveTo(60,42,98,22)
    pen.lineTo(106,120)
    pen.quadraticCurveTo(60,142,14,120)
    pen.fill()
    pen.strokeStyle = dark+'66'
    pen.lineWidth = 3
    for (const [y,half] of [[56,41],[90,44]]) { pen.beginPath(); pen.moveTo(60-half,y); pen.quadraticCurveTo(60,y+20,60+half,y); pen.stroke() }
    pen.fillStyle = dark
    pen.beginPath()
    pen.moveTo(8,118)
    pen.quadraticCurveTo(60,142,112,118)
    pen.lineTo(106,136)
    pen.quadraticCurveTo(60,158,14,136)
    pen.fill()
    // The best ones carry a chrysanthemum.
    if (color!==gold) return
    pen.translate(60,82)
    pen.fillStyle = red
    for (let i=0; i<12; i++) { pen.rotate(Math.PI/6); pen.beginPath(); pen.ellipse(0,-16,5,12,0,0,7); pen.fill() }
    pen.fillStyle = '#fff'
    pen.beginPath()
    pen.arc(0,0,7,0,7)
    pen.fill()
  })).get(color)
  const glow = (pen, color, x, y, wide, tall, much) => { if (much<=0) return; const was = pen.globalAlpha; pen.globalAlpha = was*much; pen.drawImage(light(color),x-wide,y-tall,wide*2,tall*2); pen.globalAlpha = was }
  // A lantern on the water. "r" is half its width, and its light trembles on the waves.
  const float = (pen, v, color, x, d, r) => {
    const [X,Y,s] = v.at(x,d), half = r*s, high = half*2.5
    glow(pen,color,X,Y-high*.45,half*2.5,half*2.5,.55)
    glow(pen,color,X,Y+half*.75,half*1.15,half*1.5,.5)
    pen.drawImage(lamp(color),X-half,Y-high*.94,half*2,high)
  }
  // The kinds of fireworks. Every spark has a direction, a length of life and a group.
  const kinds = ['ball','ring','willow','palm','flower'].map((name,n) => Array.from({length:[84,60,64,22,80][n]},(_,i) => {
    const a = i*2.39996+roll()*.3, inner = i%3===0
    if (name==='ring') return {x:Math.cos(a)*(inner ? .42 : 1),y:Math.sin(a)*(inner ? .42 : .52),inner,life:.8+roll()*.2}
    if (name==='palm') return {x:Math.cos(a)*(.75+roll()*.25),y:Math.sin(a)*(.75+roll()*.25)-.3,inner:false,life:.8+roll()*.2}
    if (name==='flower') { const petal = .5+.5*Math.abs(Math.cos(i/80*Math.PI*5)), b = i/80*Math.PI*2; return {x:Math.cos(b)*petal,y:Math.sin(b)*petal,inner:petal<.72,life:.8+roll()*.2} }
    const far = inner ? .5 : Math.sqrt(.55+roll()*.45)
    return {x:Math.cos(a)*far,y:Math.sin(a)*far-(name==='willow' ? .34 : .06),inner,life:.78+roll()*.22}
  }))
  // One burst with four strokes of the pen: every group has faint tails and bright heads. "age"
  // runs from 0 to 1.
  const bloom = (pen, kind, color, x, y, size, age) => {
    if (age<=0 || age>=1) return
    const heavy = [.26,.2,.95,.62,.24][kind], tail = [.14,.12,.4,.5,.12][kind], out = k => 1-Math.exp(-3.8*k), tone = blend(color,'#ffffff',.72), fade = age<.55 ? 1 : (1-age)/.45
    glow(pen,color,x,y,size*1.05,size*1.05,.5*(1-age)**2)
    pen.lineCap = 'round'
    for (const inner of [false,true]) for (const head of [false,true]) {
      pen.beginPath()
      kinds[kind].forEach((s,i) => {
        const k = age/s.life, was = Math.max(0,k-(head ? .012 : tail))
        if (s.inner!==inner || k>=1 || age>.5 && (i*7+Math.floor(age*36))%5<2) return
        pen.moveTo(x+s.x*out(was)*size,y+(s.y*out(was)+was*was*heavy)*size)
        pen.lineTo(x+s.x*out(k)*size,y+(s.y*out(k)+k*k*heavy)*size)
      })
      pen.strokeStyle = (age>.36)===inner || !head ? color : tone
      pen.lineWidth = head ? Math.max(1.8,size*(kind===3 ? .062 : .036)*(1-age*.55)) : Math.max(1,size*(kind===3 ? .03 : .015)*(1-age*.5))
      pen.globalAlpha = fade*(head ? 1 : .62)
      pen.stroke()
    }
    pen.globalAlpha = 1
    pen.lineCap = 'butt'
  }
  // Where a burst belongs: beside the picture, and a high note high up. On the left it stays below
  // the words.
  const aim = (v, {x, high}) => {
    const {W,cut,tall,middle} = v, box = show(v), side = x<0 ? -1 : 1
    return tall ? [middle+side*W*(.31+.16*Math.abs(x)),box.top+box.high*(1.02-1.15*high)] : [middle+side*W*(.2+.34*Math.abs(x)),cut*(side<0 ? .84-.2*high : .72-.5*high)]
  }
  const flight = .17
  let flying = [], old = 0
  return kit.tape({
    name:t('Musikfeuerwerk','Fireworks to music'), look, font:'700 100px "Kaisei Decol"', settles:700,
    html:`<h1>${t('Musikfeuerwerk','Fireworks to music')}</h1><p class="text">${t('Jede Folge ist eine Laterne: je besser deine Bewertung, desto höher Ton und Rakete. Nummer eins ist das Finale.','Every episode is a lantern: the better your rating, the higher the note and the rocket. Number one is the finale.')}</p>`,
    wide:[[.5,.44,.745,.31,.44,.5],[.4,.33,.83,.31,.46,.5]],
    tall:[[.53,.49,.785,.41,.43,.5],[.43,.39,.825,.43,.46,.5]],
    sign:({name,rank}) => kit.letters(name,{font:'700 150px "Kaisei Decol"', fill:cream, rank:String(rank), rankFill:gold, lead:1.1, most:14}),
    long:v => v.tall ? 1.9 : 2.5,
    // A bright edge, as if there was a lamp behind them
    develop(title) { title.thing = kit.edge(title.thing,6,'#ffdca6') },
    turn(act, before) { old = before },
    busy() { return flying.length>0 },
    spots(v) { const {u,spots} = show(v); return spots.map(([x],i) => i ? [x,v.cut+(i>2 ? .6 : 1.8)*u,20*u] : [x,v.cut+2.4*u,27*u]) },

    back(pen, v) {
      const {W,H,cut} = v, {x,u,wide} = show(v), sky = pen.createLinearGradient(0,0,0,cut), water = pen.createLinearGradient(0,cut,0,H)
      for (const [at,color] of [[0,'#12072e'],[.62,'#3a0f4d'],[.9,'#a83a4f'],[1,'#e9804a']]) sky.addColorStop(at,color)
      for (const [at,color] of [[0,'#c85a55'],[.06,'#7a2a5c'],[.3,'#33114a'],[1,'#150a33']]) water.addColorStop(at,color)
      pen.fillStyle = sky
      pen.fillRect(0,0,W,cut+1)
      for (let i=0; i<70; i++) v.ball(`rgb(255 243 220 / ${(.2+lots[i]*.6).toFixed(2)})`,lots[i+100]*W,lots[i+200]*cut*.7,.6+lots[i+300]*1.1)
      // Hills, and people on the other side of the river
      for (const [color,up,n] of [['#2a1150',13,0],['#1c0c3d',8,7]]) {
        pen.beginPath()
        pen.moveTo(-10,cut+2)
        for (let left=-10; left<=W+20; left+=W/70) pen.lineTo(left,cut-u*(up+up*.42*Math.sin(left/W*7+n)+up*.2*Math.sin(left/W*17+n*2)))
        pen.lineTo(W+10,cut+2)
        pen.fillStyle = color
        pen.fill()
      }
      const r = 1.25*u
      for (let left=-r, i=0; left<W+r; left+=r*1.9, i++) {
        const lot = lots[i%499], y = cut-r*(1.7+lot*1.5), X = left+lot*r*.6
        v.box('#0c0522',X-r*1.05,y+r*.6,r*2.1,r*4,r)
        v.ball('#0c0522',X,y,r*.72)
        if (i%7===3) { v.box('#0c0522',X+r*.9,y-r*2.1,r*.2,r*4); glow(pen,'#ff9a4a',X+r,y-r*2.1,r*2.4,r*2.4,.9); v.ball('#ffd9a0',X+r,y-r*2.1,r*.5,r*.62) }
      }
      pen.fillStyle = water
      pen.fillRect(0,cut,W,H-cut)
      // The big lantern shines on the water.
      glow(pen,'#ff9a4a',x,cut+4*u,wide*.72,13*u,.55)
    },

    behind(pen, v) {
      const {W,cut,act,titles,since,beat,now,end,time} = v, {x,u,top,high,wide} = show(v), unit = v.tall ? W*.2 : cut*.23
      pen.globalCompositeOperation = 'lighter'
      // Before the show and after it some of them stand still in the sky.
      const rest = now<1.3 ? .4+Math.max(0,now)*.45 : now>end-1.1 ? Math.min(.4,(now-end+1.1)/1.1*.4) : 0
      if (rest) (v.tall ? [[-.8,.3,0,.95],[.3,.72,4,.85],[.95,.2,2,1]] : [[.3,.22,0,.95],[.08,.92,4,1.05],[.74,.6,2,1.35]]).forEach(([left,up,kind,big],i) => bloom(pen,kind,[dyes[0],dyes[1],gold][i],...aim(v,{x:left,high:up}),unit*big,rest))
      flying = flying.filter(({born,star}) => time-born<flight+(star ? 2.3 : 1.35))
      for (const one of flying) {
        const age = (time-one.born-flight)/(one.star ? 2.3 : 1.35), [X,Y] = aim(v,one), size = unit*(one.star ? 1.75 : .82+one.lot*.3)
        if (age<=0) continue
        bloom(pen,one.star ? 2 : one.kind,one.ink,X,Y,size,age)
        if (one.star) bloom(pen,1,cream,X,Y,size*.62,age*1.15)
        glow(pen,one.ink,X,cut+(cut-Y)*.22,size,size*.3,.42*(1-age))
      }
      pen.globalCompositeOperation = 'source-over'
      // The picture is a big lantern of paper, the kind that is pulled through the streets at night.
      const left = x-wide/2, right = x+wide/2, part = Math.min(1,since/520), roof = (dy, color) => {
        pen.beginPath()
        pen.moveTo(left-8*u,top-3.4*u+dy)
        pen.quadraticCurveTo(left+wide*.2,top-2.6*u+dy,x,top-7.4*u+dy)
        pen.quadraticCurveTo(right-wide*.2,top-2.6*u+dy,right+8*u,top-3.4*u+dy)
        pen.lineTo(right+4*u,top+dy)
        pen.lineTo(left-4*u,top+dy)
        pen.closePath()
        pen.fillStyle = color
        pen.fill()
      }
      glow(pen,'#ff9a4a',x,top+high*.5,wide*.86,high*1.02,.5+.22*beat)
      v.box(dark,left-2.4*u,top-u,wide+4.8*u,high+4.4*u,.6*u)
      for (const side of [left-1.9*u,right+.5*u]) v.box(red,side,top-u,1.4*u,high+4.4*u)
      if (part<1) pen.drawImage(titles[old].picture,left,top,wide,high)
      pen.globalAlpha = part
      pen.drawImage(titles[act].picture,left,top,wide,high)
      pen.globalAlpha = 1
      v.box(red,left-4*u,top+high+1.2*u,wide+8*u,3.4*u,.5*u)
      v.box(gold,left-4*u,top+high+1.2*u,wide+8*u,.5*u)
      pen.strokeStyle = '#ffd36b99'
      pen.lineWidth = Math.max(1,.3*u)
      pen.beginPath()
      for (let at=left-2.4*u; at<right+2.6*u; at+=3.2*u) for (const r of [1.5,.8]) { pen.moveTo(at+r*u,top+high+4.4*u); pen.arc(at,top+high+4.4*u,r*u,0,Math.PI,true) }
      pen.stroke()
      roof(.7*u,gold)
      roof(0,dark)
      // Its place is written on the lantern at the corner.
      const size = high*.13, X = right+3.4*u, Y = top+2.4*u+size
      v.box(dark,X-.2*u,top-2.4*u,.4*u,4*u)
      glow(pen,'#ff5a36',X,Y,size*2.3,size*2.3,.55+.3*beat)
      v.ball('#ff6a3d',X,Y,size*.94,size*1.06)
      v.ball('#ffd9a0',X,Y,size*.66,size*.78)
      for (const side of [-1,1]) v.box(dark,X-size*.5,Y+side*size-size*.12,size,size*.24,size*.06)
      Object.assign(pen,{fillStyle:dark,font:`700 ${size*1.16}px "Kaisei Decol"`,textAlign:'center',textBaseline:'middle'})
      pen.fillText(titles[part<.5 ? old : act].rank,X,Y+size*.05)
      pen.textAlign = 'left'
    },
    // Every title has its own boat.
    member(pen, v, {title:{thing,rank},x,y,floor,size,on,tilt}) {
      const {u} = show(v), scale = size/Math.max(thing.width,thing.height), [w,h] = [thing.width*scale,thing.height*scale], half = size*.46, color = dyes[(rank-1)%5]
      glow(pen,color,x,floor+1.8*u,half*1.5,2.6*u,.35+.4*on)
      pen.save()
      pen.translate(x,y-1.2*u)
      pen.rotate(tilt)
      pen.drawImage(thing,-w/2,-h,w,h)
      pen.restore()
      const hull = (up, tone) => {
        pen.beginPath()
        pen.moveTo(x-half*1.32,floor-2.5*u-up)
        pen.quadraticCurveTo(x-half*.9,floor-.9*u-up,x,floor-.9*u-up)
        pen.quadraticCurveTo(x+half*.9,floor-.9*u-up,x+half*1.32,floor-2.5*u-up)
        pen.quadraticCurveTo(x+half*1.04,floor+1.9*u,x+half*.72,floor+1.9*u)
        pen.lineTo(x-half*.72,floor+1.9*u)
        pen.quadraticCurveTo(x-half*1.04,floor+1.9*u,x-half*1.32,floor-2.5*u-up)
        pen.fillStyle = tone
        pen.fill()
      }
      hull(.5*u,gold)
      hull(0,dark)
      for (const side of [-1,1]) {
        glow(pen,color,x+side*half*1.2,floor-3.6*u,2.6*u,2.6*u,.5+.4*on*v.beat)
        v.ball(blend(color,'#ffffff',.55),x+side*half*1.2,floor-3.6*u,.8*u,u)
      }
    },

    // A calm lane between two chains of lights
    tape(pen, v) {
      const {near,far} = v
      v.fill('#0c052294',-1.06,1.06,near,far)
      v.rows(.34,(d,k) => {
        const lot = i => lots[Math.abs(k*13+i*37)%499]
        for (let i=0; i<2; i++) { const left = lot(i)*1.7-.95; v.fill(i ? '#ff9a4a2b' : '#ffffff1c',left,left+.12+lot(i+5)*.4,d,d+.022) }
      },near)
      for (const side of [-1.08,1.08]) v.rows(.62,(d,k) => {
        const [X,Y,s] = v.at(side,d+.3), r = s*.02, color = k%3 ? '#ff9a4a' : '#ff5a4a'
        pen.globalAlpha = v.fog(d)
        glow(pen,color,X,Y-r,r*4,r*4,.75)
        v.ball('#ffe9c4',X,Y-r*1.2,r*.9,r*1.2)
        pen.globalAlpha = 1
      },near-.3)
    },
    line(pen, v, {d,bar}) { v.fill(bar ? '#ffd36b52' : '#ffffff17',-1.02,1.02,d-.006,d+(bar ? .016 : .006)) },
    // Its name comes along on a banner.
    lay(pen, v, {image,wide,from,to}) {
      v.fill('#0a041b80',-.96,1,from-.2,to+.06)
      v.fill(gold,-.98,.98,from-.15,to+.15)
      v.fill(red,-.98,.98,from-.115,to+.115)
      v.print(image,-wide/2,wide/2,from,to)
    },
    note(pen, v, {x,from,to,ink,star,soft,gone,lit}) {
      if (gone) return
      const r = star ? .118 : soft ? .068 : .086, start = lit ? Math.max(0,from) : from
      if (to-from>.3) {
        v.fill(ink+'40',x-r*.7,x+r*.7,start,to)
        v.fill(blend(ink,'#ffffff',lit ? .7 : .25),x-r*.24,x+r*.24,start,to)
      }
      if (!lit) float(pen,v,ink,x,from,r)
      else if (to>.05) glow(pen,ink,...v.at(x,0).slice(0,2),r*v.at(x,0)[2]*3,r*v.at(x,0)[2]*2,.8)
    },
    tracks(pen, v) { for (let i=1; i<4; i++) v.fill('#ffffff33',-.884+i*.44,-.876+i*.44,v.near,v.far) },
    press(pen, v, lane, ink, much) {
      pen.globalAlpha *= much*.36
      v.fill(ink,-.86+lane*.44,-.46+lane*.44,-.2,3.6)
    },
    // Wreaths on the water, that is where the lanterns belong.
    pad(pen, v, {x,ink,much}) {
      const [X,Y,wide,tall] = v.disc(x,0,.185)
      pen.fillStyle = '#0c0522b3'
      pen.fill()
      glow(pen,ink,X,Y,wide*1.5,tall*1.9,.28+.6*much)
      v.disc(x,0,.185)
      Object.assign(pen,{strokeStyle:blend(ink,'#ffffff',much*.6),lineWidth:Math.max(2.5,wide*.12)})
      pen.stroke()
      for (let i=0; i<10; i++) { const a = i*Math.PI/5; v.ball('#fff3dc',X+Math.cos(a)*wide,Y+Math.sin(a)*tall,wide*.045) }
    },
    gem(pen, v, {x,d,ink,star,lost}) {
      if (lost) pen.globalAlpha *= .3
      float(pen,v,ink,x,d,star ? .138 : .122)
    },
    tail(pen, v, {x,from,to,ink,held,lost}) {
      if (lost) pen.globalAlpha *= .3
      v.fill(ink+(held ? '80' : '4d'),x-.075,x+.075,from,to)
      v.fill(held ? '#ffffff' : blend(ink,'#ffffff',.25),x-.026,x+.026,from,to)
    },
    // A rope with a lantern on each side
    head(pen, v) {
      const {beat} = v
      v.fill('#ffd36b38',-1.08,1.08,-.05,.055)
      v.fill('#ffe9b0',-1.08,1.08,-.008,.014)
      for (const side of [-1.08,1.08]) {
        const [X,Y,s] = v.at(side,0), r = s*.062
        v.box(dark,X-r*.14,Y-r*2.2,r*.28,r*2.4)
        glow(pen,'#ff5a36',X,Y-r*2.4,r*2.9,r*2.9,.5+.4*beat)
        v.ball('#ff6a3d',X,Y-r*2.4,r*.86,r)
        v.ball('#ffd9a0',X,Y-r*2.4,r*(.5+.16*beat),r*(.62+.16*beat))
        for (const end of [-1,1]) v.box(dark,X-r*.44,Y-r*2.4+end*r*.94-r*.1,r*.88,r*.2)
      }
    },
    // The water moves in rings where a lantern was, and its rocket is already on its way.
    spark(pen, v, {x,age,star,ink,seed,note,part}) {
      if (!flying.some(one => one.seed===seed)) flying.push({seed,ink,star,x,lot:lots[Math.floor(seed*498)],kind:own(part),high:note ? (x/1.5+.5) : .15+seed*.8,born:v.time-age*(star ? .9 : .46)})
      const far = 1-(1-age)**2, [X,Y,s] = v.at(x,0)
      glow(pen,ink,X,Y-s*.05,s*(star ? .42 : .3),s*(star ? .3 : .2),(1-age)*.85)
      for (const more of [1,.55]) {
        const [,,wide] = v.disc(x,0,(star ? .5 : .32)*(.25+far)*more)
        Object.assign(pen,{strokeStyle:blend(ink,'#ffffff',.4),lineWidth:Math.max(1.2,wide*.07*(1-age))})
        pen.globalAlpha = 1-age
        pen.stroke()
      }
    },
    // The trails of the rockets cross everything else.
    front(pen, v) {
      pen.lineCap = 'round'
      for (const one of flying) {
        const k = (v.time-one.born)/flight
        if (k>=1.5) continue
        const [a,b] = v.at(one.x,0), [X,Y] = aim(v,one), at = part => { const up = 1-(1-Math.min(1,Math.max(0,part)))**1.6; return [a+(X-a)*up,b+(Y-b)*up] }
        pen.globalAlpha = Math.min(1,(1.5-k)*1.4)
        for (const [wide,from,color] of [[5,.34,one.ink],[2.4,.5,'#fff6da']]) {
          Object.assign(pen,{strokeStyle:color,lineWidth:one.star ? wide*1.5 : wide})
          pen.beginPath()
          pen.moveTo(...at(k-from))
          pen.lineTo(...at(k))
          pen.stroke()
        }
      }
      pen.globalAlpha = 1
      pen.lineCap = 'butt'
    }
  })
}

function scenes(kit) {
  const {f,t,escape,point,whole,head,many,upright} = kit, {best,list,times} = f, kind = kit.kind
  const quiz = kit.ask('tens','month','oldest'), amount = part => part.manga ? kit.chapters(part.count) : kit.hours(Math.max(1,Math.round(part.seconds/3600)))
  // One rocket every five seconds. The big show in Sydney takes twelve minutes.
  const rockets = f.episodes+f.films || f.chapters, minutes = rockets*5/60, long = minutes<1 ? many(rockets*5,t('Sekunde','second'),t('Sekunden','seconds')) : minutes<60 ? many(Math.round(minutes),t('Minute','minute'),t('Minuten','minutes')) : `${many(Math.floor(minutes/60),t('Stunde','hour'),t('Stunden','hours'))}${Math.round(minutes%60) ? ` ${t('und','and')} ${many(Math.round(minutes%60),t('Minute','minute'),t('Minuten','minutes'))}` : ''}`
  const shown = list.slice(0,5), number = best?.no ?? f.hours%100

  return [{
    id:'start', name:t('Funken einsammeln','Collect the sparks'),
    html:`<canvas class="sky" aria-hidden="true"></canvas>${hills}<ol class="string" aria-hidden="true">${Array.from({length:12},(_,m) => `<li style="--drop:${(Math.sin((m+.5)/12*Math.PI)*6.4).toFixed(2)}cqh"><i></i>${kit.month(m,'short').replace('.','')}</li>`).join('')}</ol><div class="front"><h1>${t('Sammle die Funken wieder ein','Collect all the sparks again')}</h1><p class="date"></p><button class="key" autofocus>${t('Einsammeln','Collect them')}</button></div>`,
    start(el) {
      const date = el.querySelector('.date'), button = el.querySelector('.key'), lamps = [...el.querySelectorAll('.string li')], river = night(kit,el.querySelector('.sky'))
      const rewind = kit.rewinder({button,sound:back,
        draw(at,now) { date.textContent = kit.day(now); river.show(1-at); lamps.forEach((lamp,m) => lamp.classList.toggle('off',m>now.getMonth())) },
        done() { kit.play(taiko); button.textContent = t('Anzünden','Light the fuse') }})
      kit.drag(el.querySelector('.sky'),dx => { if (dx) rewind.push(-dx*.9) })
      kit.frame(el,now => river.live(now))
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`<canvas class="digits" aria-hidden="true"></canvas><div class="words"><h1><span class="unseen">${whole(head.value)} </span>${head.unit}</h1><p class="text">${head.line} ${kit.aside}</p><ul>${kit.totals.slice(0,5).map(({value,label}) => `<li><b>${whole(value)}</b> ${label}</li>`).join('')}</ul></div>`,
    start(el) { kit.play(whistle); kit.after(el,560,() => kit.play(boom)); numeral(kit,el.querySelector('.digits'),whole(head.value)) }
  },{
    id:'show', name:t('Deine Show','Your show'),
    html:`<canvas class="sky" aria-hidden="true"></canvas><div class="words"><h1>${t(`Deine Show dauert ${long}`,`Your show takes ${long}`)}</h1><p class="text">${t(`Eine Rakete für ${f.episodes ? 'jede Folge' : 'jedes Kapitel'}, alle fünf Sekunden eine. Tipp ruhig auch selbst in den Himmel.`,`One rocket for every ${f.episodes ? 'episode' : 'chapter'}, one every five seconds. Go on, touch the sky yourself.`)}</p></div><dl style="--mine:${Math.min(1,minutes/12).toFixed(4)};--sydney:${Math.min(1,12/minutes).toFixed(4)}"><div class="mine"><dt>${t('Dein Jahr','Your year')}</dt><dd>${many(rockets,t('Rakete','rocket'),t('Raketen','rockets'))}<i></i></dd></div><div class="sydney"><dt>${t('Neujahr in Sydney','New Year in Sydney')}</dt><dd>${t('12 Minuten','12 minutes')}<i></i></dd></div></dl>${crowd}`,
    start(el) {
      const canvas = el.querySelector('.sky'), launch = sky(kit,canvas,{every:upright ? 760 : 620,top:.1,low:upright ? .5 : .46,left:upright ? .1 : .4,calm:upright ? [[.26,.56],[.7,.47]] : [[.68,.26],[.87,.43]]})
      canvas.addEventListener('pointerdown',e => launch(...kit.spot(canvas,e)))
      kit.play(taiko)
      kit.row(el.querySelectorAll('dl i'),[{transform:'scaleX(0)'},{transform:'none'}],{gap:200,delay:500,duration:1900,easing:'linear'})
    }
  },{
    id:'lanterns', name:t('Deine Serien','Your series'),
    html:`<h1>${t('So hell war dein Jahr','This is how bright your year was')}</h1><ol>${shown.map((part,i) => `<li style="--big:${(.62+.38*Math.sqrt(part.seconds/list[0].seconds)).toFixed(3)};--late:${-i*1.3}s;--dye:${['#ff5a36','#ffb03a','#ff7ac0','#fff1cf','#ff8a4a'][i]}"><button aria-pressed="true"><b data-fit>${escape(part.name)}</b><span>${amount(part)}</span></button></li>`).join('')}</ol><p class="text">${t('Je größer die Laterne, desto länger lief die Serie.','The bigger the lantern, the longer the series was on.')}</p>`,
    start(el) {
      const lamps = [...el.querySelectorAll('button')]
      lamps.forEach((lamp,i) => { lamp.onclick = () => { const on = lamp.getAttribute('aria-pressed')!=='true'; lamp.setAttribute('aria-pressed',on); kit.play('clang',.9+i*.1) } })
      kit.play(chime)
      // They are lit one after the other.
      kit.row(lamps,[{filter:'brightness(.25) saturate(.6)'},{filter:'brightness(1.5)',offset:.6},{filter:'none'}],{gap:240,delay:300,duration:700,easing:'ease-out'})
    }
  },times && {
    id:'wheel', name:t('Feuerrad','Catherine wheel'),
    html:`<canvas class="spin"></canvas><div class="words"><h1>${t(`An ${many(times.days,'Tag','Tagen')} hat es gefunkt`,`Sparks flew on ${many(times.days,'day','days')}`)}</h1><p class="text">${t('Jeder Strahl ist ein Tag. Je länger, desto mehr hast du geschaut.','Every ray is a day. The longer, the more you watched.')}</p><p class="day" role="status">${t(`Der längste: ${kit.day(times.busiest.time)}`,`The longest: ${kit.day(times.busiest.time)}`)}</p></div>`,
    start(el) { kit.play(back,.8); wheel(kit,el) }
  },quiz && {
    id:'fans', name:t('Rate mal','Take a guess'),
    html:`<h1>${quiz.ask}</h1><ul>${quiz.options.map(({text,note = ''},i) => `<li><button data-option style="--dye:${['#1d2b6b','#0f7a73','#7a1f5c'][i]}">${uchiwa}<span><b data-fit>${escape(text)}</b><em>${note}</em></span></button></li>`).join('')}</ul><p class="text" role="status">${t('Welcher Fächer hat recht?','Which fan is right?')}</p>`,
    start(el) { kit.guess(el,quiz,right => kit.play(right ? chime : flutter)) }
  },best && {
    id:'grand', name:t('Beste Folge','Best episode'),
    html:`<canvas class="unfold" aria-hidden="true"></canvas><div class="words"><strong>${point(best.score)}</strong><h1 data-fit>${escape(kit.title(best))}</h1><p class="text">${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}</p><button class="key open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>`,
    start(el) {
      kit.after(el,300,() => kit.play(flutter))
      sensu(kit,el.querySelector('.unfold'),best)
      el.querySelector('.open').onclick = () => kit.player.visit(best)
    }
  },{
    id:'oracle', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`<button class="box" aria-label="${t('Dose schütteln','Shake the box')}">${box}</button><div class="slip"><header>${sign('great','luck')}<p>${t('Daikichi: großes Glück','Daikichi: great blessing')}<b>Nr. ${f.year}</b></p></header><h1 data-fit>${escape(kind.name)}</h1><p class="text">${kind.text}</p><dl><div><dt>${t('Günstig','Good for')}</dt><dd>${t('noch eine Folge','one more episode')}</dd></div><div><dt>${t('Meiden','Avoid')}</dt><dd>Spoiler${t('','s')}</dd></div><div><dt>${t('Glückszahl','Lucky number')}</dt><dd>${whole(number)}</dd></div></dl></div>`,
    start(el) {
      const button = el.querySelector('.box'), slip = el.querySelector('.slip')
      const shake = () => {
        kit.play(rattle)
        kit.move(button,[0,-9,8,-10,9,-6,4,0].map(deg => ({transform:`rotate(${deg}deg) translateY(${Math.abs(deg)*-.7}px)`})),{duration:880,easing:'linear'})
        kit.move(button.querySelector('.stick'),[{transform:'translateY(64px)'},{transform:'translateY(64px)',offset:.6},{transform:'none'}],{duration:1500,easing:'cubic-bezier(.2,1.3,.4,1)'})
        kit.move(slip,[{clipPath:'inset(0 -4% 100% -4%)',transform:'translateY(-3cqh)'},{clipPath:'inset(0 -4% -8% -4%)',transform:'none'}],{delay:950,duration:1100,easing:'cubic-bezier(.3,.7,.2,1)'})
        if (!kit.still()) kit.after(el,1000,() => kit.play(chime))
      }
      button.onclick = shake
      shake()
    }
  },song(kit),{
    id:'end', name:t('Deine Rakete','Your rocket'),
    html:`<canvas class="sky" aria-hidden="true"></canvas><div class="keep">${souvenir('fireworks',f)}</div><div class="words"><h1>${t('Deine Rakete, aufgeschnitten','Your rocket, cut in half')}</h1><p class="text">${t('Innen liegen die Funken. Jede Farbe ist eine Serie.','The sparks lie inside. Every colour is a series.')}</p>${kit.ending}</div>${crowd}`,
    start(el) {
      const canvas = el.querySelector('.sky'), launch = sky(kit,canvas,{every:1500,top:.08,low:.4})
      canvas.addEventListener('pointerdown',e => launch(...kit.spot(canvas,e)))
      kit.play(taiko)
      kit.move(el.querySelector('.keep'),[{transform:'translateY(90cqh) scale(.4)'},{transform:'translateY(-4cqh) scale(1.04)',offset:.7},{transform:'none'}],{duration:1100,easing:'cubic-bezier(.2,.8,.3,1)'})
    }
  }]
}

const uchiwa = `<svg viewBox="0 0 200 250" aria-hidden="true"><path d="M93 150h14l3 92q-10 8-20 0z" fill="#d9a860"/><path d="M100 4c56 0 94 36 94 84 0 44-30 74-70 82q-24 6-48 0C36 162 6 132 6 88 6 40 44 4 100 4z" fill="#fff3dc"/><path d="M100 11c52 0 87 33 87 77 0 41-28 68-65 76q-22 5-44 0C41 156 13 129 13 88 13 44 48 11 100 11z" fill="var(--dye)"/><g stroke="#fff" stroke-opacity=".16" stroke-width="2">${Array.from({length:19},(_,i) => { const a = Math.PI+(i+.5)/19*Math.PI; return `<path d="M100 168L${(100+Math.cos(a)*92).toFixed(0)} ${(150+Math.sin(a)*138).toFixed(0)}"/>` }).join('')}</g><path d="M62 168q38-30 76 0-38 12-76 0z" fill="#fff3dc"/></svg>`
const box = `<svg viewBox="0 0 200 340" aria-hidden="true"><g class="stick"><path d="M95-8h10v92H95z" fill="#f3d19a"/><path d="M95-8h10v22H95z" fill="#e8432e"/></g><path d="M30 92l40-22h60l40 22-40 22H70z" fill="#e6b377"/><ellipse cx="100" cy="92" rx="13" ry="6" fill="#4a2412"/><path d="M88 60h24v32q-12 7-24 0z" fill="none"/><path d="M30 92l40 22v216l-40-24z" fill="#a8693a"/><path d="M70 114h60v216H70z" fill="#cf9355"/><path d="M130 114l40-22v214l-40 24z" fill="#8c5229"/><path d="M78 134h44v128H78z" fill="#fff3dc"/><g transform="translate(83 139) scale(.34)" fill="#c93020"><path d="${signs.flower}"/><path transform="translate(0 170)" d="${signs.fire}"/></g><path d="M70 114h60M70 330h60" stroke="#fff" stroke-opacity=".25" stroke-width="2"/></svg>`

// The river at night. "year" says which rockets are in the air: twelve big ones, one for every
// month, and small ones in between.
function night(kit, canvas) {
  const roll = kit.dice(kit.f.year), all = Array.from({length:34},(_,i) => {
    // The last four are the ones of New Year's Eve.
    const last = i-30, big = i%5===2 || last>=0, at = (i+.5)/30
    return {start:last>=0 ? .872+last*.017 : at-.075,x:last>=0 ? [.2,.82,.4,.64][last] : .1+.8*((i*.381+.2)%1),y:big ? .16+roll()*.14 : .2+roll()*.22,size:big ? .33+roll()*.08 : .16+roll()*.09,shell:shell(roll,last>=0 ? ['willow','ball','ring','ball'][last] : big ? ['ball','willow','ball','ring','palm','ball'][(i-2)/5] : undefined)}
  })
  let pen, size, year = 1, drift = 0
  kit.surface(canvas,(on,w,h) => { pen = on; size = {w,h}; paint() })
  function paint() {
    if (!size) return
    const {w,h} = size, horizon = h-300*Math.max(w/1440,h/900), unit = Math.min(w*1.1,h)
    pen.globalCompositeOperation = 'source-over'
    pen.clearRect(0,0,w,h)
    pen.globalCompositeOperation = 'lighter'
    for (const one of all) {
      const age = (year-one.start)/.16+drift
      if (age<=0 || age>=1.02) continue
      const x = one.x*w, y = one.y*h, k = (age-.24)/.76
      if (age<.24) { rise(pen,x+(w/2-x)*.12,horizon,x,y,age/.24); continue }
      burst(pen,one.shell,x,y,one.size*unit,k)
      // On the water everything stands on its head, flatter and broken by the waves.
      pen.save()
      pen.beginPath()
      for (let i=0; i<26; i++) pen.rect(0,horizon+3+i*i*.62+i*3,w,2+i*.32)
      pen.clip()
      burst(pen,one.shell,x+Math.sin(year*60)*3,horizon+(horizon-y)*.44,one.size*unit*.96,k,-.44,.5)
      pen.restore()
    }
  }
  return {show(at) { year = at; paint() }, live(now) { if (kit.still()) return false; drift = Math.sin(now/1100)*.014; paint() }}
}

// The number, made of sparks. They come from one burst in the middle of every digit.
function numeral(kit, canvas, text) {
  const roll = kit.dice(text.length*7+3), glow = ['#fff2c4','#ffc45a','#ff8548','#ff6fa8'].map(color => { const el = document.createElement('canvas'), pen = el.getContext('2d'), light = pen.createRadialGradient(16,16,0,16,16,16); el.width = el.height = 32; light.addColorStop(0,'#fff'); light.addColorStop(.22,color); light.addColorStop(.5,color+'55'); light.addColorStop(1,color+'00'); pen.fillStyle = light; pen.fillRect(0,0,32,32); return el })
  let pen, size, points = [], embers = []
  kit.surface(canvas,(on,w,h) => {
    pen = on
    const paper = document.createElement('canvas'), ink = paper.getContext('2d',{willReadFrequently:true}), half = .5
    paper.width = w*half
    paper.height = h*half
    ink.font = '700 100px "Kaisei Decol"'
    const big = Math.min(paper.width*.9/ink.measureText(text).width,paper.height*.92/76)*100
    ink.font = `700 ${big}px "Kaisei Decol"`
    const left = (paper.width-ink.measureText(text).width)/2, base = paper.height/2+big*.36
    ink.fillText(text,left,base)
    const {data} = ink.getImageData(0,0,paper.width,paper.height), found = []
    let filled = 0
    for (let i=3; i<data.length; i+=4) if (data[i]>120) filled++
    const gap = Math.max(2,Math.sqrt(filled/1500))
    for (let y=gap/2; y<paper.height; y+=gap) for (let x=(Math.round(y/gap)%2)*gap/2; x<paper.width; x+=gap) if (data[(Math.floor(y)*paper.width+Math.floor(x))*4+3]>120) found.push([x/half,y/half])
    const middles = [...text].map((char,i) => (left+ink.measureText(text.slice(0,i)).width+ink.measureText(char).width/2)/half)
    size = {w,h,big:big/half,r:Math.max(3.4,gap/half*1.05)}
    points = found.map(([x,y]) => ({x:x+(roll()-.5)*gap*.7,y:y+(roll()-.5)*gap*.7,cx:middles.reduce((a,b) => Math.abs(b-x)<Math.abs(a-x) ? b : a),late:560+roll()*260,blink:roll()*6.28,tone:Math.min(3,Math.floor((y/h-.08)*3.3+roll()*.9))}))
    paint(kit.still() ? 1e6 : 0,0)
  })
  function paint(now, step) {
    const {w,h,r,big} = size
    pen.globalCompositeOperation = 'source-over'
    pen.clearRect(0,0,w,h)
    pen.globalCompositeOperation = 'lighter'
    if (now<560) for (const x of new Set(points.map(({cx}) => cx))) rise(pen,x,h,x,h/2,now/560)
    for (const one of points) {
      const k = Math.min(1,(now-one.late)/820)
      if (k<=0) continue
      const far = 1-(1-k)**4, x = one.cx+(one.x-one.cx)*far, y = h/2+(one.y-h/2)*far+Math.sin(k*Math.PI)*big*.05, wide = r*(1+.35*Math.sin(now*.006+one.blink))*(1+(1-k)*1.4)
      pen.globalAlpha = .62+.38*Math.sin(now*.0047+one.blink*3)
      pen.drawImage(glow[one.tone] ?? glow[0],x-wide,y-wide,wide*2,wide*2)
    }
    // Some of them drip down.
    if (now>1500 && embers.length<70 && step) { const from = points[Math.floor(Math.random()*points.length)]; if (from) embers.push({x:from.x,y:from.y,age:0,tone:from.tone}) }
    for (const one of embers) { one.age += step; pen.globalAlpha = Math.max(0,1-one.age/1500)*.9; pen.drawImage(glow[one.tone] ?? glow[0],one.x-r*.6,one.y+one.age*one.age*.00009-r*.6,r*1.2,r*1.2) }
    embers = embers.filter(({age}) => age<1500)
    pen.globalAlpha = 1
  }
  if (!kit.still()) kit.frame(canvas,(now,step) => paint(now,step))
}

// A ray for every day of the year, on a wheel that turns backwards
function wheel(kit, el) {
  const {f,t} = kit, canvas = el.querySelector('canvas'), status = el.querySelector('.day'), days = f.times.daily.flatMap((list,m) => list.map((count,d) => ({m,d,count}))), most = Math.max(...days.map(({count}) => count))
  const tones = ['#74e4ff','#8ad0ff','#a7f36d','#c9f56a','#ffe36b','#ffc24a','#ff9a3d','#ff7a45','#ff5a4a','#ff5f8f','#ff7ac0','#b995ff'], part = Math.PI*2/days.length
  let pen, size, turn = 0, chosen = -1, now = kit.still() ? 1e6 : 0, held = 0
  kit.surface(canvas,(on,w,h) => { pen = on; size = {w,h,r:Math.min(w,h)/2}; paint() })
  function paint() {
    const {w,h,r} = size, inner = r*.31, long = r*.66
    pen.globalCompositeOperation = 'source-over'
    pen.clearRect(0,0,w,h)
    pen.save()
    pen.translate(w/2,h/2)
    pen.rotate(turn-Math.PI/2)
    pen.lineCap = 'round'
    days.forEach(({m,count},i) => {
      const lit = Math.min(1,Math.max(0,(now-300-i*5.2)/260)), a = i*part, far = inner+(count ? .1*long+count/most*long*.9 : 0)*lit, x = Math.cos(a), y = Math.sin(a)
      pen.strokeStyle = tones[m]
      pen.globalAlpha = count ? i===chosen ? 1 : .92 : .3
      pen.lineWidth = i===chosen ? r*.022 : count ? r*.0105 : r*.007
      pen.beginPath()
      pen.moveTo(x*inner,y*inner)
      pen.lineTo(x*Math.max(inner+1,far),y*Math.max(inner+1,far))
      pen.stroke()
      if (!count || !lit) return
      // The tips spray.
      pen.fillStyle = i===chosen ? '#fff' : '#fff3cf'
      pen.globalAlpha = lit<1 ? 1 : .55+.45*Math.sin(now*.009+i*2.4)
      pen.beginPath()
      pen.arc(x*far,y*far,r*(lit<1 ? .016 : .0078),0,7)
      pen.fill()
      const fly = (now*.0006+i*.37)%1
      if (lit<1 || (i*7)%5>1 || now>9e5) return
      pen.globalAlpha = (1-fly)*.8
      pen.fillRect(Math.cos(a+fly*.09)*(far+fly*r*.1),Math.sin(a+fly*.09)*(far+fly*r*.1),2.2,2.2)
    })
    pen.globalAlpha = 1
    // The names of the months stand inside and turn with the wheel.
    pen.fillStyle = '#fff3dc'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    pen.font = `500 ${Math.max(14,r*.054)}px "Kaisei Decol"`
    let from = 0
    f.times.daily.forEach((list,m) => { const a = (from+list.length/2)*part; from += list.length; pen.save(); pen.rotate(a); pen.translate(inner-r*.052,0); pen.rotate(Math.PI/2); pen.fillText(kit.month(m,'short').replace('.',''),0,0); pen.restore() })
    pen.restore()
    pen.fillStyle = '#ffd36b'
    pen.textAlign = 'center'
    pen.font = `700 ${r*.155}px "Kaisei Decol"`
    pen.fillText(f.year,w/2,h/2+r*.02)
  }
  if (!kit.still()) kit.frame(el,(time,step) => { now = time; if (held>0) held -= step; else turn -= step*.00007; paint() })
  const tell = e => {
    const [px,py] = kit.spot(canvas,e), x = px-size.w/2, y = py-size.h/2, far = Math.hypot(x,y)
    if (far<size.r*.2 || far>size.r*1.05) return
    const i = Math.floor((((Math.atan2(y,x)+Math.PI/2-turn)/(Math.PI*2))%1+1)%1*days.length), {m,d,count} = days[i]
    held = 1500
    if (i===chosen) return
    chosen = i
    status.textContent = `${kit.day(new Date(f.year,m,d+1))}: ${count ? kit.many(count,t('Eintrag','entry'),t('Einträge','entries')) : t('kein Funke','not a single spark')}`
    paint()
  }
  canvas.addEventListener('pointermove',tell)
  canvas.addEventListener('pointerdown',tell)
}

// A folding fan with the picture of the best episode. Every fold carries its own strip of it.
function sensu(kit, canvas, best) {
  const folds = 26, spread = Math.PI*.88, first = -Math.PI/2-spread/2, wide = spread/folds, final = i => first+(i+.5)*wide
  let pen, size, img, open = kit.still() ? 1 : 0, held = false, goal = 1
  kit.surface(canvas,(on,w,h) => { pen = on; const r = Math.min(w*.495,h*.86); size = {w,h,r,x:w/2,y:h*.5+r*.52}; paint() })
  kit.load(kit.picture(best)).then(pic => { img ??= pic; if (size) paint() },() => {})
  kit.shot(best.stills).then(pic => { if (!pic) return; img = pic; if (size) paint() })
  function paint() {
    const {w,h,r,x,y} = size, inner = r*.4, angle = i => first+(i+.5)*wide*Math.max(.045,open)
    pen.clearRect(0,0,w,h)
    pen.save()
    pen.translate(x,y)
    // The sticks
    for (let i=folds; i>=0; i--) { pen.save(); pen.rotate(first+i*wide*Math.max(.045,open)+Math.PI/2); pen.fillStyle = i===0 || i===folds ? '#5e2415' : i%2 ? '#d9a860' : '#c4904a'; pen.beginPath(); pen.moveTo(-r*.009,r*.05); pen.lineTo(r*.009,r*.05); pen.lineTo(r*.017,-inner*1.06); pen.lineTo(-r*.017,-inner*1.06); pen.fill(); pen.restore() }
    // The paper, fold by fold
    for (let i=folds-1; i>=0; i--) {
      pen.save()
      pen.rotate(angle(i)-final(i))
      const from = final(i)-wide/2-.002, to = final(i)+wide/2+.002
      pen.beginPath()
      pen.arc(0,0,r,from,to)
      pen.arc(0,0,inner,to,from,true)
      pen.closePath()
      pen.save()
      pen.clip()
      pen.fillStyle = '#7a1f5c'
      pen.fillRect(-r,-r,r*2,r*1.2)
      if (img) { const high = r*1.02, scale = Math.max(r*2/img.naturalWidth,high/img.naturalHeight), iw = img.naturalWidth*scale, ih = img.naturalHeight*scale; pen.drawImage(img,-iw/2,-r-(ih-high)*kit.focus(best)/100,iw,ih) }
      // A fold is lit on one side and lies in the shade on the other.
      const a = final(i), shade = pen.createLinearGradient(Math.cos(from)*r*.8,Math.sin(from)*r*.8,Math.cos(to)*r*.8,Math.sin(to)*r*.8)
      shade.addColorStop(0,i%2 ? '#14053a00' : '#14053a5c')
      shade.addColorStop(1,i%2 ? '#14053a5c' : '#ffffff1f')
      pen.fillStyle = shade
      pen.fillRect(-r,-r,r*2,r*1.3)
      pen.restore()
      pen.strokeStyle = '#ffd36b'
      pen.lineWidth = r*.012
      pen.beginPath()
      pen.arc(0,0,r*.994,from,to)
      pen.stroke()
      pen.lineWidth = r*.007
      pen.beginPath()
      pen.arc(0,0,inner*1.01,from,to)
      pen.stroke()
      pen.restore()
    }
    pen.fillStyle = '#ffd36b'
    pen.beginPath()
    pen.arc(0,0,r*.02,0,7)
    pen.fill()
    pen.restore()
  }
  kit.drag(canvas,dx => { held = true; open = goal = Math.min(1,Math.max(.02,open+dx*1.5)); paint() },() => { held = false; if (open>.55) goal = 1; kit.play(flutter) })
  if (!kit.still()) kit.frame(canvas,(now,step) => { if (now<350 || held || Math.abs(goal-open)<.0008) return; open += (goal-open)*Math.min(1,step/210); paint() })
}

// The curtain of a Japanese shop falls down. You walk through it.
function travel({from, to, stage}) {
  const el = document.createElement('div'), timing = {duration:1150,fill:'both'}
  el.className = 'noren'
  el.innerHTML = Array.from({length:5},(_,i) => `<i>${i===1 ? sign('flower') : i===3 ? sign('fire') : ''}</i>`).join('')
  stage.append(el)
  play(taiko)
  const cloth = [...el.children].map((one,i) => one.animate([
    {transform:'translateY(-106%)',easing:'cubic-bezier(.3,.9,.4,1)'},
    {transform:'translateY(-106%)',offset:.03+i*.025,easing:'cubic-bezier(.3,.9,.4,1)'},
    {transform:'none',offset:.36+i*.012},
    {transform:'rotateX(-4deg)',offset:.46+i*.012,easing:'cubic-bezier(.5,0,.8,.6)'},
    {transform:`rotateX(96deg) translateX(${(i-2)*22}%)`}],timing))
  const cut = (a, b) => [{opacity:a},{opacity:a,offset:.42},{opacity:b,offset:.43},{opacity:b}], moves = [...cloth,from.animate(cut(1,0),timing),to.animate(cut(0,1),timing)], gone = () => el.remove()
  moves[0].finished.then(gone,gone)
  return moves
}

export default {fonts:{'Kaisei Decol/500':'kaisei-decol-500.woff2','Kaisei Decol/700':'kaisei-decol-700.woff2'}, scenes, travel}
