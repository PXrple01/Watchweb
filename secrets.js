// What the hidden surprises do. Their names and hints are in finds.js. No peeking!
// Everything here is decoration. It ends by itself or with a tap, it never starts
// while the page loads, and with reduced motion mostly the find itself remains.
import { $, $$, t, locale, escape, modal, dialog, notify, toast } from './ui.js'
import { secrets, discover } from './finds.js'
import { egg, glyph } from './stickers.js'
import { stage, quiet, still, grain, rest, shade, whirl, slotFor, wipe } from './motion.js'
import { buildRecorder } from './recorder.js'
import { play } from './sound.js'
import { choose } from './theme.js'
import { osd, testcard, keepTime } from './osd.js'
import * as sky from './particles.js'

const page = document.documentElement
const pause = ms => new Promise(done => setTimeout(done,ms))
const glide = 'cubic-bezier(.22,.74,.24,1)'

// These work without any motion.
const steady = ['testcard','barcode','konami','pause','torch']
let busy = false
export async function reveal(id, source) {
  if (busy) return
  busy = true
  const fresh = discover(id), index = secrets.findIndex(secret => secret.id===id)
  try { if (!still() || steady.includes(id)) await effects[id]?.(source) }
  catch (error) { console.error(error) }
  busy = false
  if (!fresh) return
  const {motif,name} = secrets[index]
  toast(egg(index,motif),t('Easter Egg gefunden','Easter egg found'),t(...name),'find')
  document.dispatchEvent(new Event('kassetto:find'))
}

// --- Tools ---------------------------------------------------------------------

function element(className, html = '', style = {}) {
  const node = document.createElement('div')
  node.className = className
  node.innerHTML = html
  Object.assign(node.style,style)
  return node
}

async function visit(hash) {
  modal.close()
  if (location.hash!==hash) {
    const arrived = new Promise(done => addEventListener('hashchange',done,{once:true}))
    location.hash = hash
    await arrived
  }
  await quiet()
  await pause(120)
}
// Many surprises need the tapes. Go to the shelf and wait until it stands still.
// Only a few of them also work with books.
async function shelf(books) {
  await visit($('.shelf') && (books || location.hash!=='#manga') ? location.hash : '#watchlist')
  return $$('.shelf .kt-tape')
}
const tapeOf = (tapes, kind) => tapes.find(tape => tape.classList.contains('kt-'+kind)) ?? tapes[0]
function look(tape) {
  const {top,bottom} = tape.getBoundingClientRect()
  if (top<0 || bottom>innerHeight) tape.scrollIntoView({block:'center'})
  return tape.getBoundingClientRect()
}
const centre = box => ({x:box.left+box.width/2, y:box.top+box.height/2})

// Draws on a canvas for as long as its animation runs. The painter gets the time.
function film({layer,animate}, seconds, draw, frames = [{opacity:1},{opacity:1}]) {
  const canvas = document.createElement('canvas'), context = canvas.getContext('2d')
  const ratio = Math.min(2,devicePixelRatio), width = innerWidth, height = innerHeight
  canvas.width = width*ratio
  canvas.height = height*ratio
  layer.append(canvas)
  const clock = animate(canvas,frames,{duration:seconds*1000})
  const frame = () => {
    if (!canvas.isConnected) return
    context.reset?.()
    context.setTransform(ratio,0,0,ratio,0,0)
    context.clearRect(0,0,width,height)
    context.globalAlpha = 1
    draw(context,(clock.currentTime ?? 0)/1000,width,height,seconds)
    requestAnimationFrame(frame)
  }
  frame()
  return clock
}

// Weather lies above everything, also above an open dialog. It takes no taps, so you
// can go on using the page. "dusk" darkens a light page, so that you see light things.
let air
const dusk = (light, dark) => page.dataset.tone==='light' ? light : dark
const evening = [{opacity:0},{opacity:1,offset:.07},{opacity:1,offset:.86},{opacity:0}]
function weather(seconds, shade, draw, frames = evening) {
  air?.remove()
  const layer = air = element('weather',`<i style="background:${shade}"></i>`)
  layer.setAttribute('aria-hidden','true')
  page.append(layer)
  layer.popover = 'manual'
  layer.showPopover?.()
  const animate = (part,frames,options) => part.animate(frames,{fill:'both',...options})
  const clock = animate(layer.firstChild,frames,{duration:seconds*1000})
  if (draw) film({layer,animate},seconds,draw,evening)
  clock.finished.then(()=>layer.remove(),()=>{})
  return {layer,animate}
}

// Covers the whole page until a tap or a key. That tap opens nothing.
function curtain(className, html) {
  const cover = element('curtain '+className,html)
  page.append(cover)
  const ended = new Promise(done => {
    const end = e => {
      if (e.type==='keydown' && ['Shift','Control','Alt','Meta'].includes(e.key)) return
      e.preventDefault()
      e.stopPropagation()
      removeEventListener('keydown',end,true)
      done()
    }
    cover.addEventListener('click',end)
    addEventListener('keydown',end,true)
  })
  return {cover,ended}
}
async function open(cover, frames, duration) {
  if (!still()) await cover.animate(frames,{duration,easing:'ease-in',fill:'both'}).finished
  cover.remove()
}

// Jumps along a list of places: x, y, milliseconds, height of the jump, turns, size.
function hop(places, soft) {
  const total = places.reduce((sum,place) => sum+place[2],0), frames = []
  let x = 0, y = 0, angle = 0, size = 1, time = 0
  places.forEach(([nx,ny,length,height,turns = 0,grown = size],n) => {
    for (let i=0; i<=14; i++) {
      const u = i/14, last = n===places.length-1, scale = size+(grown-size)*u
      const press = soft ? Math.max(0,1-9*Math.min(n ? u : 1,last ? 1 : 1-u)) : 0
      frames.push({offset:Math.min(1,(time+u*length)/total),
        transform:`translate(${x+(nx-x)*u}px,${y+(ny-y)*u-4*height*u*(1-u)}px) scale(${scale*(1+press*.16)},${scale*(1-press*.22)}) rotate(${angle+turns*360*u}deg)`})
    }
    x = nx
    y = ny
    size = grown
    angle += turns*360
    time += length
  })
  return [frames,{duration:total}]
}

const recorderSign = text => `<div class="vhs" style='--grain:${grain()}'>${osd(text)}</div>`
const swap = (a, b) => {
  const place = document.createComment('')
  a.replaceWith(place)
  b.replaceWith(a)
  place.replaceWith(b)
}

// --- Drawings ------------------------------------------------------------------

const pencil = `<svg viewBox="0 0 40 330"><path fill="#ef7d90" d="M8 8a7 7 0 0 1 7-7h10a7 7 0 0 1 7 7v16H8z"/><path fill="#c3c9d3" d="M7 24h26v26H7z"/><path stroke="#8e95a3" stroke-width="2" d="M7 31h26M7 37h26M7 43h26"/>
  <path fill="#f3b32f" d="M7 50h26v218H7z"/><path fill="#ffd56a" d="M7 50h8v218H7z"/><path fill="#cf8d1b" d="M25 50h8v218h-8z"/><path fill="#f2d2a2" d="M7 268q4 6 8 0 5 7 10 0 4 6 8 0L20 329z"/><path fill="#2a2931" d="M14.500 306h11L20 329z"/></svg>`
const beta = '<div class="beta"><b>Beta</b><span>L-750</span><i></i></div>'
const crescent = '<svg class="crescent" viewBox="0 0 400 240"><path d="M4 236C60 90 210 10 396 4 260 60 150 140 4 236Z" fill="#08030a" stroke="#ff2338" stroke-width="7" stroke-linejoin="round"/><path d="M34 208C96 104 214 40 340 20" fill="none" stroke="#ffb3bb" stroke-width="3" stroke-linecap="round"/></svg>'
const hexagon = turns => 'M'+Array.from({length:3},(_,i) => { const a = (i/3+turns)*Math.PI*2; return (Math.cos(a)*78).toFixed(1)+' '+(Math.sin(a)*78).toFixed(1) }).join('L')+'z'
const seal = `<svg viewBox="-110 -110 220 220"><g fill="none" stroke="currentColor" stroke-width="2.600" pathLength="1"><circle r="104"/><circle r="94"/><circle r="78"/><path d="${hexagon(.25)}"/><path d="${hexagon(.75)}"/><circle r="38"/><circle r="22"/>
  ${Array.from({length:6},(_,i) => { const a = (i/6+1/12)*Math.PI*2; return `<circle cx="${(Math.cos(a)*78).toFixed(1)}" cy="${(Math.sin(a)*78).toFixed(1)}" r="9"/>` }).join('')}
  ${Array.from({length:36},(_,i) => `<path d="M0-94v${i%3 ? 4 : 9}" transform="rotate(${i*10})"/>`).join('')}</g></svg>`
const boat = `<svg viewBox="0 0 220 190"><path fill="#6e4426" d="M108 26h7v112h-7z"/><path fill="#fff6df" stroke="#3a2417" stroke-width="4" stroke-linejoin="round" d="M64 40Q112 30 160 40 172 78 160 116 112 106 64 116 76 78 64 40Z"/>
  <circle cx="112" cy="76" r="17" fill="#f3c04e" stroke="#3a2417" stroke-width="4"/><path fill="#d5362a" stroke="#3a2417" stroke-width="3" d="M95 80q17 8 34 0v7q-17 8-34 0z"/><path fill="#d5362a" d="M112 8l34 9-34 10z"/>
  <path fill="#a5673a" stroke="#3a2417" stroke-width="4" stroke-linejoin="round" d="M20 128q92 22 170-2-8 46-40 52H62q-32-8-42-50z"/><path stroke="#6e4426" stroke-width="3" d="M34 148q78 16 144-2" fill="none"/>
  <path fill="#fffdf6" stroke="#3a2417" stroke-width="4" d="M186 130q-8-22 10-28 18-2 16 14-2 16-14 18z"/><path fill="none" stroke="#c99a4b" stroke-width="5" stroke-linecap="round" d="M194 104q-12-4-10 8 4 6 9 1"/><circle cx="203" cy="113" r="2.400" fill="#3a2417"/></svg>`
const cap = '<svg viewBox="0 0 100 17" preserveAspectRatio="none"><path fill="#cfdcec" d="M1 9Q2 3 9 4 14 0 22 3 31 0 39 3 48 0 57 3 66 0 74 3 82 0 89 3 98 3 99 9 99 15 94 14 91 11 88 14 84 17 80 13 75 10 71 14 66 17 62 13 56 10 51 13 47 17 42 14 37 10 32 13 27 17 22 13 17 10 13 14 8 17 4 14 1 13 1 9Z"/><path fill="#fff" d="M1 8Q2 2 9 3 14 0 22 2 31 0 39 2 48 0 57 2 66 0 74 2 82 0 89 2 98 2 99 8 98 12 94 11 90 8 87 11 83 14 80 10 75 7 71 11 66 14 62 10 56 7 51 10 47 14 42 11 37 7 32 10 27 14 22 10 17 7 13 11 8 14 4 11 1 11 1 8Z"/></svg>'

// --- The surprises -------------------------------------------------------------

// The tapes wear the covers of their neighbours. Returns the way back.
function mixCovers(tapes) {
  const looks = tapes.map(tape => ({name:tape.className, print:tape.dataset.print, model:tape.firstElementChild}))
  const dress = step => tapes.forEach((tape,i) => {
    const {name,print,model} = looks[(i+step)%looks.length]
    tape.className = name
    tape.dataset.print = print
    tape.append(model)
  })
  dress(1)
  return () => dress(0)
}
// Every tape turns until only its edge is visible, changes, and turns on.
async function spinCovers(tapes, change) {
  play('swing',[0,.1,.2])
  const half = (from,to,duration,easing) => Promise.all(tapes.flatMap((tape,i) => {
    const timing = {duration,delay:i*45,easing,fill:'both'}, narrow = shade(1)
    return [tape.firstElementChild.animate([{rotate:`y ${from}deg`},{rotate:`y ${to}deg`}],timing),
      tape.animate(from ? narrow.reverse() : narrow,{...timing,pseudoElement:'::before'})]
  }).map(animation => animation.finished))
  const first = await half(0,90,190,'ease-in')
  change()
  const second = half(-90,0,300,glide)
  for (const animation of first) animation.cancel()
  for (const animation of await second) animation.cancel()
}

const effects = {
  // Too many turns. The tape comes out, and a pencil has to wind it back.
  async tangle(source) {
    const tape = source?.isConnected ? source : (await shelf())[0]
    if (!tape) return
    const box = look(tape), set = stage(0,900), {layer,animate,done} = set, end = 4.25
    const points = Array.from({length:620},(_,i) => {
      const s = i/619, wide = .1+.62*Math.min(1,s*2.4)
      return [box.left+box.width*(.5+wide*Math.sin(s*52+.3)+.13*Math.sin(s*117+1)),
        box.top+box.height*(.03+.8*s**.8+.16*Math.min(1,s*5)*Math.sin(s*78)+.05*Math.sin(s*131))]
    })
    play('jam')
    animate(tape.firstElementChild,[0,3,-3,2,-2,3,-3,0].map(x => ({translate:x+'px 0'})),{duration:300,iterations:4,fill:'none'})
    film(set,end,(context,time) => {
      const out = time<1.5 ? 1-(1-time/1.5)**2.2 : time<2.3 ? 1 : 1-(time-2.3)/(end-2.45)
      const swing = points.map(([x,y],i) => [x+Math.sin(time*5+i*.05)*box.width*.008,y+Math.sin(time*4+i*.04)*box.width*.005])
      sky.ribbon(context,swing,Math.max(0,out),[box.width*.016,box.width*.07])
    })
    const tool = element('pencil',pencil,{left:box.left+box.width/2+'px',top:box.top+box.height*.05+'px',height:box.height*.62+'px'})
    layer.append(tool)
    const way = [{transform:'translate(70px,-170px) rotate(26deg)',opacity:0},{transform:'translate(0,0) rotate(24deg)',opacity:1,offset:.22}]
    for (let i=1; i<=40; i++) way.push({transform:`translate(${Math.sin(i*1.26)*4}px,${Math.cos(i*1.26)*2-2}px) rotate(${24+Math.sin(i*1.26)*9}deg)`,opacity:1,offset:.22+i/40*.68})
    animate(tool,[...way,{transform:'translate(50px,-130px) rotate(30deg)',opacity:0}],{duration:2700,delay:1650})
    await new Promise(done)
  },

  // The cassette of the logo jumps down, somersaults, and goes home.
  async logo() {
    const mark = $('.brand svg'), box = mark.getBoundingClientRect(), {layer,animate,done} = stage(0,900)
    const twin = mark.cloneNode(true), size = 2.6, floor = innerHeight-box.bottom-8-box.height*(size-1)/2, far = innerWidth-box.right-70
    twin.style.cssText = `position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;fill:${getComputedStyle(mark).fill};transform:none;filter:drop-shadow(0 0 1px var(--bg)) drop-shadow(0 5px 7px #0006)`
    layer.append(twin)
    const [frames,timing] = hop([[far*.28,floor,640,60,1,size],[far*.62,floor,620,innerHeight*.34,1],[far*.86,floor,480,innerHeight*.17,1],[0,0,900,innerHeight*.24,-3,1]],true)
    play('bounce',[.64,1.26,1.74])
    animate(twin,frames,{...timing,easing:'linear'})
    animate(mark,[{opacity:0},{opacity:0}],{duration:timing.duration,fill:'none'})
    await new Promise(done)
  },

  // Turned once too often. The gear falls out and rolls away.
  async gear() {
    const wheel = $('#gear svg'), box = wheel.getBoundingClientRect(), {layer,animate,done} = stage(0,900)
    const twin = wheel.cloneNode(true), size = 2.6, floor = innerHeight-box.bottom-box.height*(size-1)/2, reach = box.left+90, roll = (reach-150)/(Math.PI*20*size)
    $('.small',twin).remove()
    $('.big',twin).setAttribute('transform','translate(12 12)')
    twin.style.cssText = `position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;overflow:visible;fill:var(--bg);stroke:${getComputedStyle(wheel).stroke};stroke-width:2;stroke-linejoin:round`
    layer.append(twin)
    const [frames,timing] = hop([[0,-3,260,0,.12],[-50,floor,620,floor/4,-.4,size],[-105,floor,430,innerHeight*.13,-.35],[-150,floor,240,innerHeight*.035,-.2],[-reach,floor,1500,0,-roll]])
    play('clang',[.88,1.31,1.55])
    animate(twin,frames,timing)
    // A new one grows in its place.
    animate(wheel,[{opacity:0,scale:0},{opacity:0,scale:0,offset:.82,easing:'cubic-bezier(.3,1.6,.5,1)'},{opacity:1,scale:1}],{duration:timing.duration+350,fill:'none'})
    await new Promise(done)
  },

  // Three stripes, one finish line. The one you tapped is your bet.
  async stripes(bet) {
    if (!$('.page-title')?.offsetWidth) await shelf()
    const title = $('.page-title h1'), box = title.getBoundingClientRect(), track = $('.page-title').getBoundingClientRect()
    const {layer,animate,done} = stage(0,700), lane = 17, length = 2300
    const top = box.top+box.height/2-lane*1.5, way = track.right-track.left-58
    const order = [0,1,2].map(n => [Math.random(),n]).sort((a,b) => a[0]-b[0]).map(([,n]) => n), [winner] = order
    layer.append(element('finish','',{left:track.right-20+'px',top:top-3+'px',height:lane*3+6+'px'}))
    animate(layer.lastChild,[{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.88},{opacity:0}],{duration:length+900})
    for (const n of [0,1,2]) {
      const runner = element('racer','',{left:track.left+'px',top:top+n*lane+'px',background:`var(--stripe-${n+1})`})
      const phase = Math.random()*6, rank = order.indexOf(n), last = way+(rank ? 0 : 24)
      layer.append(runner)
      animate(runner,Array.from({length:31},(_,i) => {
        const u = i/30
        return {transform:`translateX(${(u+.055*Math.sin(u*9+phase)*Math.sin(Math.PI*u))*last}px) skewX(-16deg)`}
      }),{duration:length*(1+rank*.045),easing:'ease-in'})
      animate(runner,rank ? [{opacity:1},{opacity:0}] : [{scale:'1 1'},{scale:'1.300 1.500'},{scale:'1 1'}],{duration:rank ? 500 : 420,delay:length+(rank ? 350 : 40),fill:'forwards'})
    }
    for (const part of [title,$('.actions')]) if (part) animate(part,[{opacity:1},{opacity:.08,offset:.06},{opacity:.08,offset:.86},{opacity:1}],{duration:length+900,fill:'none'})
    play('race',length/1000)
    await new Promise(done)
    const names = t(['linke','mittlere','rechte'],['left','middle','right'])
    notify(t(`Der ${names[winner]} Streifen gewinnt.`,`The ${names[winner]} stripe wins.`)+(bet==null ? '' : bet===winner ? t(' Genau dein Tipp!',' Just as you said!') : t(` Dein Tipp war der ${names[bet]}.`,` You picked the ${names[bet]} one.`)))
  },

  async flame() {
    if (!$('.activity')) await visit('#verlauf')
    const fire = $('.activity .icon-flame'), box = fire?.getBoundingClientRect()
    const {layer,animate} = weather(5.6,'#0a0503cc',(...rest) => sky.embers(...rest,box && {x:box.left+box.width/2,y:box.top+box.height*.4,spread:box.width*.7}))
    if (box) {
      const twin = fire.cloneNode(true)
      twin.style.cssText = `position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;color:#ff8a2b;fill:#ffcf4d;transform-origin:50% 90%`
      layer.append(twin)
      animate(twin,[{scale:1},...Array.from({length:22},(_,i) => ({scale:`${1.9+.18*Math.sin(i*2.1)} ${2.3+.32*Math.cos(i*2.9)}`,rotate:Math.sin(i*1.7)*5+'deg'})),{scale:1}],{duration:5600})
    }
    play('fire')
    await pause(3400)
  },

  // A red line runs over the barcode, and the till prints a receipt.
  async barcode({code, lines = []} = {}) {
    if (code && !still()) {
      const {layer,animate,done} = stage()
      layer.append(element('laser','',{left:code.left-14+'px',top:code.top-14+'px',width:code.width+28+'px',height:code.height+28+'px'}))
      animate(layer.lastChild,[{opacity:0},{opacity:1,offset:.15},{opacity:1,offset:.9},{opacity:0}],{duration:900})
      setTimeout(()=>play('beep'),560)
      await new Promise(done)
    } else play('beep')
    const now = new Date(), money = t('0,00','0.00')
    dialog(t('Kassenbon','Receipt'),`<div class="receipt"><div class="paper">
      <b>KASSETTO</b><p>${t('Videothek & Popcorn','Video store & popcorn')}<br>${now.toLocaleDateString(locale())} · ${now.toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit'})}</p>
      <ul>${lines.map(([count,name]) => `<li><span>${count} × ${escape(name)}</span><span>${money}</span></li>`).join('')}</ul>
      <p class="sum"><span>${t('SUMME','TOTAL')}</span><span>${money} DM</span></p>
      <p>${t('Bezahlt mit guter Laune.<br>Vielen Dank und bitte zurückspulen!','Paid with a good mood.<br>Thank you, and please rewind!')}</p></div></div>`,'till')
    play('print')
  },

  async forward(way = 1) { shuttle(way,1500); await pause(1500) },

  // The logo wanders over the dark screen and changes colour at every edge.
  async saver() {
    const colors = ['#ff5a3c','#ffc53d','#54d6a0','#5fb4ff','#ff7bb8','#b490ff'], {cover,ended} = curtain('saver',`<b>VHS</b><p></p>`)
    const logo = $('b',cover), width = innerWidth-logo.offsetWidth, height = innerHeight-logo.offsetHeight
    cover.animate([{opacity:0},{opacity:1}],{duration:1200,fill:'both'})
    // Five to three: after fifteen beats it hits a corner exactly.
    const beat = Math.max(width/5,height/3)/95*1000
    const move = (from,to,beats) => logo.animate([from,to],{duration:beat*beats,iterations:Infinity,direction:'alternate',composite:'add'})
    const run = move({translate:'0 0'},{translate:width+'px 0'},5)
    move({transform:'translateY(0)'},{transform:`translateY(${height}px)`},3)
    let at = 0, corners = 0
    const paint = () => { logo.style.color = colors[at%colors.length] }
    paint()
    const timer = setInterval(() => {
      at = Math.round(run.currentTime/beat)
      const side = at%5===0, end = at%3===0
      if (side || end) paint()
      if (side && end) {
        corners++
        $('p',cover).textContent = t('Genau in die Ecke! ','Right into the corner! ')+corners+' ×'
        logo.animate([{scale:1},{scale:1.35},{scale:1}],{duration:500})
        play('find')
      }
    },beat)
    const wake = new Promise(done => {
      let start
      cover.addEventListener('pointermove',e => {
        start ??= [e.clientX,e.clientY]
        if (Math.hypot(e.clientX-start[0],e.clientY-start[1])>24) done()
      })
    })
    await Promise.race([ended,wake])
    clearInterval(timer)
    await open(cover,[{opacity:1},{opacity:0}],220)
  },

  // One cut, and the page falls apart. For a moment.
  async bankai() {
    modal.close()
    const {layer,animate,done} = stage(), width = innerWidth, height = innerHeight, size = Math.max(width,height*1.2)
    layer.append(element('dusk'))
    animate(layer.lastChild,[{opacity:0},{opacity:1}],{duration:200})
    layer.insertAdjacentHTML('beforeend',crescent)
    const moon = layer.lastChild
    Object.assign(moon.style,{left:width/2-size*.35+'px',top:height/2-size*.21+'px',width:size*.7+'px'})
    animate(moon,[{transform:`translate(${-width*.75}px,${height*.4}px) scale(.5)`,opacity:1},{transform:`translate(${width*.75}px,${-height*.4}px) scale(1.500)`,opacity:1}],{duration:330,easing:'cubic-bezier(.5,0,.9,.6)'})
    play('slash')
    await new Promise(done)
    if (!document.startViewTransition || still()) return
    page.classList.add('cut')
    const cut = document.startViewTransition(()=>{})
    await cut.ready
    const long = Math.hypot(width,height*.48), [x,y] = [width/long,-height*.48/long], far = Math.min(40,width*.05)
    for (const [part,side,shape] of [['old',1,'0 0,100% 0,100% 26%,0 74%'],['new',-1,'100% 26%,100% 100%,0 100%,0 74%']]) {
      const clipPath = `polygon(${shape})`, apart = `translate(${side*(x*far+y*7)}px,${side*(y*far-x*7)}px)`
      page.animate([{clipPath,transform:'none',easing:'cubic-bezier(.1,.8,.2,1)'},{clipPath,transform:apart,offset:.45},{clipPath,transform:apart,offset:.86,easing:'cubic-bezier(.7,0,1,.6)'},{clipPath,transform:'none'}],
        {duration:1180,fill:'both',pseudoElement:`::view-transition-${part}(root)`})
    }
    await cut.finished
    page.classList.remove('cut')
  },

  // Smoke, and every tape is Naruto.
  async clones() {
    const tapes = await shelf()
    if (!tapes.length) return
    const set = stage(0,600), {layer,animate,done} = set, places = [], stay = 2.7
    tapes.forEach((tape,i) => {
      const box = tape.getBoundingClientRect(), at = .1+i*.1, spot = {...centre(box),size:box.width*1.05}
      places.push({...spot,at},{...spot,at:at+stay})
      if (tape.classList.contains('kt-naruto')) return
      const copy = element('flying','',{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px',opacity:0})
      const twin = window.createTape('naruto',0,500,(i+1)%3)
      twin.tabIndex = -1
      $('.kt-case',twin).style.transform = rest(tape)
      copy.append(twin)
      layer.append(copy)
      const timing = {delay:at*1000+130,duration:stay*1000,fill:'none'}
      animate(copy,[{opacity:1},{opacity:1}],timing)
      animate(tape,[{opacity:0},{opacity:0}],timing)
      animate(copy,[{translate:'0 0'},{translate:'0 -16px'},{translate:'0 0'}],{delay:at*1000+500+(i%3)*160,duration:320,iterations:3,easing:'ease-in-out',fill:'none'})
    })
    film(set,places.at(-1).at+1,(context,time) => sky.puffs(context,time,places))
    play('poof',places.map(place => place.at))
    await new Promise(done)
  },

  // The tape is made of rubber and has a long reach.
  async gum() {
    const tapes = await shelf(), tape = tapeOf(tapes,'onepiece')
    if (!tape) return
    const box = look(tape), {animate,done} = stage(0,500)
    const [target] = tapes.filter(other => other!==tape).map(other => ({other,box:other.getBoundingClientRect()}))
      .filter(entry => Math.abs(entry.box.top-box.top)<box.height/2).sort((a,b) => Math.abs(a.box.left-box.left)-Math.abs(b.box.left-box.left))
    const side = target ? Math.sign(target.box.left-box.left) : 1
    const reach = target ? Math.abs(target.box.left-box.left)/box.width+.24 : Math.min(2,(innerWidth-box.left)/box.width)
    tape.style.zIndex = 3
    tape.style.transformOrigin = side>0 ? '0 50%' : '100% 50%'
    play('stretch')
    animate(tape,[['1 1',0],['.7 1.130',.3],[`${reach} .74`,.45],['.78 1.120',.56],['1.160 .93',.68],['.94 1.040',.8],['1.030 .985',.9],['1 1',1]]
      .map(([scale,offset]) => ({scale,offset,easing:'ease-in-out'})),{duration:1400,fill:'none'})
    if (target) animate(target.other,[{translate:'0 0',rotate:'0deg'},{translate:side*box.width*.2+'px -12px',rotate:side*17+'deg',offset:.2,easing:'ease-out'},
      {translate:-side*6+'px 0',rotate:-side*5+'deg',offset:.6},{translate:'0 0',rotate:'0deg'}],{duration:760,delay:620,fill:'none'})
    await new Promise(done)
    tape.style.zIndex = tape.style.transformOrigin = ''
  },

  // An eight lying on its side, faster and faster.
  async dempsey() {
    const tape = tapeOf(await shelf(),'ippo')
    if (!tape) return
    const box = look(tape), {layer,animate,done} = stage(0,500), rounds = 4, length = 2700, speed = 1.5
    tape.style.zIndex = 3
    animate(tape,Array.from({length:97},(_,i) => {
      const u = i/96, angle = rounds*Math.PI*2*u**speed, size = Math.min(1,u*9,(1-u)*14)
      return {translate:`${Math.sin(angle)*box.width*.42*size}px ${Math.sin(angle*2)*box.width*.16*size}px`,rotate:`${Math.cos(angle)*13*size}deg`}
    }),{duration:length,fill:'none'})
    play('swing',Array.from({length:rounds*2},(_,i) => ((i+.25)/(rounds*2))**(1/speed)*length/1000-.1))
    layer.append(element('shout','K.O.'))
    animate(layer.lastChild,[{opacity:0,transform:'scale(3) rotate(-9deg)'},{opacity:1,transform:'scale(.94) rotate(-9deg)',offset:.13},{opacity:1,transform:'scale(1) rotate(-9deg)',offset:.8},{opacity:0,transform:'scale(1.060) rotate(-9deg)'}],{duration:1500,delay:length})
    setTimeout(()=>play('punch'),length+150)
    setTimeout(()=>play('gong'),length+420)
    await new Promise(done)
    tape.style.zIndex = ''
  },

  // Two tapes give up their places. What you get is worth what you gave.
  async exchange() {
    const tapes = await shelf(), first = tapeOf(tapes,'fmab')
    if (tapes.length<2) return
    look(first)
    const inView = tapes.filter(tape => { const box = tape.getBoundingClientRect(); return tape!==first && box.top>-box.height/3 && box.bottom<innerHeight+box.height/3 })
    const second = inView[Math.floor(Math.random()*inView.length)] ?? tapes.find(tape => tape!==first)
    const set = stage(0,500), {layer,animate,done} = set, spots = [first,second].map(tape => tape.getBoundingClientRect())
    layer.append(element('dusk'))
    animate(layer.lastChild,[{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.7},{opacity:0}],{duration:2700})
    spots.forEach((box,i) => {
      const size = box.width*1.55, {x,y} = centre(box)
      layer.append(element('seal-circle',seal,{left:x-size/2+'px',top:y-size/2+'px',width:size+'px',height:size+'px'}))
      animate(layer.lastChild,[{opacity:0,transform:`rotate(${i ? 60 : -60}deg) scale(.7)`,easing:glide},{opacity:1,transform:'rotate(0) scale(1)',offset:.35},{opacity:1,transform:'rotate(8deg) scale(1)',offset:.7},{opacity:0,transform:'rotate(40deg) scale(1.120)'}],{duration:2700})
    })
    // Lightning between the two circles
    const [from,to] = spots.map(centre)
    film(set,2,(context,time) => {
      if (time<.7 || time>1.65) return
      context.lineCap = context.lineJoin = 'round'
      for (const [width,color] of [[9,'#57c8ff55'],[2.6,'#f2fcff']]) for (let bolt=0; bolt<3; bolt++) {
        context.strokeStyle = color
        context.lineWidth = width
        context.beginPath()
        for (let i=0; i<=14; i++) {
          const u = i/14, wild = Math.sin(Math.PI*u)*46, seed = Math.sin((i+bolt*31+Math.floor(time*22)*7)*78.2)*999
          context.lineTo(from.x+(to.x-from.x)*u+(seed%1)*wild,from.y+(to.y-from.y)*u+(seed*7%1)*wild)
        }
        context.stroke()
      }
    })
    layer.append(element('flash'))
    animate(layer.lastChild,[{opacity:0},{opacity:.92,offset:.3},{opacity:0}],{duration:520,delay:1480})
    play('spark')
    let changed = false
    const change = () => { if (!changed && first.isConnected && second.isConnected) swap(first.closest('.shelf-item'),second.closest('.shelf-item')); changed = true }
    setTimeout(change,1640)
    await new Promise(done)
    change()
  },

  // The light goes out. You only have a torch to find the switch.
  async torch() {
    modal.close()
    play('dark')
    const cover = element('torch',`<p>${t('Hast du meinen Namen gesehen?','Have you seen my name?')}</p><button aria-label="${t('Licht einschalten','Turn on the light')}"><i></i></button><span></span><em></em>`)
    for (const [name,value] of [['x',innerWidth/2],['y',innerHeight*.36],['switch-x',innerWidth*(.1+.74*Math.random())],['switch-y',innerHeight*(.62+.22*Math.random())]]) cover.style.setProperty('--'+name,value+'px')
    page.append(cover)
    if (!still()) cover.animate([{opacity:0},{opacity:.9,offset:.2},{opacity:.35,offset:.35},{opacity:1}],{duration:520})
    for (const type of ['pointermove','pointerdown']) cover.addEventListener(type,e => {
      cover.style.setProperty('--x',e.clientX+'px')
      cover.style.setProperty('--y',e.clientY+'px')
    })
    const before = document.activeElement, button = $('button',cover)
    button.focus({preventScroll:true})
    await new Promise(done => {
      button.onclick = done
      cover.onkeydown = e => {
        if (e.key==='Tab') e.preventDefault()
        if (e.key==='Escape') done()
      }
    })
    play('light')
    cover.classList.add('lit')
    before?.focus?.({preventScroll:true})
    await open(cover,[{opacity:1},{opacity:0}],260)
  },

  // The recorder does not like this tape at all.
  async betamax() {
    modal.close()
    await quiet()
    const slot = slotFor(innerWidth), middle = {x:innerWidth/2,y:innerHeight*.52}, {layer,animate,done} = stage(0,500)
    layer.append(element('dusk'))
    animate(layer.lastChild,[{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.9},{opacity:0}],{duration:4000})
    const {box,lid,flap,show,key} = buildRecorder(layer,middle,slot)
    const tape = element('flying',beta,{left:middle.x-slot*.3+'px',top:middle.y+'px',fontSize:slot/50+'px'})
    box.after(tape)
    for (const part of [box,lid]) animate(part,[{opacity:0,translate:'0 60px',easing:glide},{opacity:1,translate:'0 0',offset:.09},{opacity:1,translate:'0 0',offset:.92,easing:'ease-in'},{opacity:0,translate:'0 60px'}],{duration:4000})
    const lift = (delay,from,to) => animate(flap,[{transform:`rotateX(${from}deg)`},{transform:`rotateX(${to}deg)`}],{duration:110,delay,fill:'forwards'})
    lift(430,0,-88); lift(900,-88,0); lift(2000,0,-88); lift(2750,-88,0)
    animate(tape,[
      {transform:`translate(${-slot*.5}px,${-innerHeight*.7}px) rotate(-24deg) scale(1.500)`,opacity:1,easing:'cubic-bezier(.3,0,.3,1)'},
      {transform:`translate(0,${slot*.05}px) rotate(0deg) scale(1.220)`,opacity:1,offset:.19,easing:'ease-in'},
      {transform:'translate(0,0) rotate(0deg) scale(.96)',opacity:1,offset:.26},{transform:'translate(0,0) rotate(0deg) scale(.96)',opacity:0,offset:.262},
      {transform:'translate(0,0) rotate(0deg) scale(.96)',opacity:0,offset:.585},{transform:'translate(0,0) rotate(0deg) scale(.96)',opacity:1,offset:.587,easing:'cubic-bezier(.2,.6,.6,1)'},
      {transform:`translate(${slot*.25}px,${-innerHeight*.24}px) rotate(150deg) scale(1.700)`,opacity:1,offset:.7,easing:'ease-in'},
      {transform:`translate(${slot*.55}px,${innerHeight*.75}px) rotate(420deg) scale(2)`,opacity:1,offset:.86},{transform:`translate(${slot*.55}px,${innerHeight*.75}px) rotate(420deg) scale(2)`,opacity:0}
    ],{duration:3600})
    // In front of the machine, except while it lies in the slot.
    animate(tape,[{zIndex:3},{zIndex:3}],{duration:720,fill:'none'})
    animate(tape,[{zIndex:3},{zIndex:3}],{duration:1500,delay:2120,fill:'none'})
    animate(key('eject'),[{transform:'translateY(4px)'},{transform:'translateY(4px)'}],{duration:150,delay:1880,fill:'none'})
    for (const [time,text,mode] of [[1000,'BETA',''],[1500,t('NEIN','NOPE'),'eject'],[2800,'VHS','play']]) setTimeout(()=>show(text,mode),time)
    play('refuse')
    await new Promise(done)
  },

  async rewind() {
    const tapes = await shelf(), {layer,animate,done} = stage(0,500)
    scrollTo({top:0,behavior:'smooth'})
    layer.innerHTML = recorderSign(t('◀◀ ZURÜCK','◀◀ REW'))+`<div class="please"><b>${t('Bitte zurückspulen','Be kind, rewind')}</b><span>${t('Danke! Deine Videothek','Thank you! Your video store')}</span></div>`
    animate(layer.firstChild,[{opacity:1},{opacity:1,offset:.94},{opacity:0}],{duration:1650})
    for (const tape of tapes) whirl(animate,tape,-1080,{duration:1550,easing:'cubic-bezier(.45,0,.12,1)',fill:'none'})
    animate(layer.lastChild,[{opacity:0,transform:'scale(2.600) rotate(9deg)',easing:'ease-in'},{opacity:1,transform:'scale(.95) rotate(-7deg)',offset:.1},{opacity:1,transform:'scale(1) rotate(-6deg)',offset:.14},{opacity:1,transform:'scale(1) rotate(-6deg)',offset:.86},{opacity:0,transform:'scale(1) rotate(-6deg)'}],{duration:2300,delay:1800})
    play('rewind')
    await new Promise(done)
  },

  async pause() {
    modal.close()
    await quiet()
    play('toggle')
    const {cover,ended} = curtain('frozen',recorderSign('‖ PAUSE')), main = $('main')
    const jitter = !still() && main.animate([0,-1.5,.5,-1,1,0].map(y => ({translate:`0 ${y}px`})),{duration:260,iterations:Infinity,easing:'steps(2)'})
    await ended
    if (jitter) jitter.cancel()
    cover.innerHTML = recorderSign('▶ PLAY')
    play('mark')
    await pause(700)
    cover.remove()
  },

  // The programme is over.
  async testcard() {
    modal.close()
    await quiet()
    const {cover,ended} = curtain('night',testcard()+`<p>${osd(t('SENDESCHLUSS','GOOD NIGHT'))}</p>`)
    keepTime(cover)
    if (!still()) cover.firstChild.animate([{clipPath:'inset(49% 0 49% 0)',filter:'brightness(4)'},{clipPath:'inset(0 0 0 0)',filter:'brightness(1)'}],{duration:380,easing:glide})
    play('hum')
    await ended
    play('toggle')
    if (!still()) await cover.firstChild.animate([{transform:'none',filter:'brightness(1)'},{transform:'scale(1,.008)',filter:'brightness(3)',offset:.6},{transform:'scale(0,.004)',filter:'brightness(5)'}],{duration:300,easing:'ease-in',fill:'both'}).finished
    await open(cover,[{opacity:1},{opacity:0}],180)
  },

  // The blue picture of a recorder without a signal is a design you have to earn.
  async konami() {
    modal.close()
    await quiet()
    const before = page.dataset.theme, sign = element('corner',osd('AV 1'))
    wipe($('.brand'),()=>choose('av1'))
    page.append(sign)
    notify(t('Design „AV 1“ ist freigeschaltet. Du findest es im Zahnrad.','The design “AV 1” is unlocked. You will find it in the settings.'),before!=='av1' && (()=>wipe($('.brand'),()=>choose(before))))
    pause(3600).then(()=>sign.remove())
    await pause(1500)
  },

  async april(prank) {
    const tapes = prank?.tapes ?? await shelf()
    let undo = prank?.undo
    if (tapes.length<2) return
    if (!undo) {
      await spinCovers(tapes,()=>{ undo = mixCovers(tapes) })
      await Promise.race([pause(3200),new Promise(done => addEventListener('pointerdown',done,{once:true,capture:true}))])
    }
    if (tapes[0].isConnected) await spinCovers(tapes,undo)
  },

  // Snow falls on the page and settles on the tapes.
  async snow() {
    modal.close()
    const seconds = 15
    weather(seconds,dusk('#1a2f55a3','#0a142966'),sky.snow)
    for (const tape of $$('.shelf .kt-tape')) {
      const drift = document.createElement('span')
      drift.className = 'snowcap'
      drift.innerHTML = cap
      $('.kt-case',tape).append(drift)
      drift.firstChild.animate([{transform:'scaleY(0)',opacity:.6},{transform:'scaleY(.25)',opacity:1,offset:.14},{transform:'scaleY(1)',opacity:1,offset:.62},{transform:'scaleY(1)',opacity:1,offset:.9},{transform:'scaleY(.7)',opacity:0}],{duration:seconds*1000+1500})
        .finished.then(()=>drift.remove(),()=>{})
    }
    play('chimes')
    await pause(2600)
  },

  async fireworks() {
    modal.close()
    const now = new Date(), text = String(now.getFullYear()+(now.getMonth()>9))
    weather(9.2,'#04050fe0',(...rest) => sky.fireworks(...rest,{text}))
    play('rockets',sky.shots)
    await pause(8200)
  },

  // Nobody ever set the clock.
  async noon() {
    const scene = $('.scene'), sign = element('corner blinking',osd('12:00'))
    ;(scene ?? page).append(sign)
    await pause(4600)
    sign.remove()
  },

  async ghost(source) {
    const tapes = await shelf(true), tape = source ?? tapes[Math.floor(Math.random()*tapes.length)]
    if (!tape) return
    const box = look(tape), {layer,animate,done} = stage()
    layer.append(element('dusk'))
    animate(layer.lastChild,[{opacity:0},{opacity:.7,offset:.2},{opacity:.7,offset:.8},{opacity:0}],{duration:5600})
    whirl(animate,tape,360,{duration:4600,delay:300,easing:'cubic-bezier(.6,0,.35,1)',fill:'none'})
    layer.append(element('spook',`<svg viewBox="0 0 24 24">${glyph('ghost')}</svg>`,{left:box.left+box.width*.32+'px',top:box.top-box.width*.1+'px',width:box.width*.36+'px'}))
    animate(layer.lastChild,[{opacity:0,transform:'translate(0,40%) scale(.6)'},{opacity:.9,transform:'translate(-10%,-10%) scale(1)',offset:.3},{opacity:.9,transform:'translate(14%,-40%) scale(1)',offset:.65},{opacity:0,transform:'translate(-8%,-95%) scale(1.100)'}],{duration:3600,delay:1500,easing:'ease-in-out'})
    play('haunt')
    await new Promise(done)
  },

  // --- Moments. They belong to the episode you have just checked off.
  async gear5() {
    weather(4.8,dusk('#6fb6ff66','#6fb6ff33'),sky.steam)
    play('drums')
    // The page is very long. Let it wobble around the part you see.
    const transformOrigin = `50% ${innerHeight/2-$('main').getBoundingClientRect().top}px`
    $('main').animate([{scale:'1 1'},{scale:'1.012 .984',offset:.12},{scale:'.992 1.014',offset:.4},{scale:'1 1'}].map(frame => ({...frame,transformOrigin})),{duration:820,iterations:4,easing:'ease-in-out'})
    await pause(3400)
  },
  async merry() {
    const {layer,animate} = weather(9,'#0a1c33b3',sky.snow), size = Math.min(230,innerWidth*.42), way = innerWidth+size*1.2
    const ship = element('boat',boat,{width:size+'px'})
    layer.append(ship,element('waves'))
    animate(ship,Array.from({length:41},(_,i) => ({transform:`translate(${-size*1.1+way*i/40}px,${Math.sin(i*.9)*7}px) rotate(${Math.sin(i*.9+1)*4}deg)`})),{duration:9000})
    play('sea')
    await pause(4200)
  },
  async leaves() { weather(8.5,dusk('#1a2a1026','#0000'),sky.leaves); play('breeze'); await pause(3600) },
  async petals() { weather(9,dusk('#3a1c4a9e','#1a0a1f59'),sky.petals); play('breeze'); await pause(3600) },
  async confetti() { weather(7,'#0000',sky.confetti); play('cheer'); await pause(3200) },
  async rain() { weather(7.5,'#0c1826b8',sky.rain); play('rain'); await pause(3800) },
  async blackout() {
    weather(4.6,'#030304',null,[[0,0],[.8,.05],[.15,.09],[.9,.13],[.4,.17],[1,.22],[1,.88],[0,.93],[.5,.95],[0,1]].map(([opacity,offset]) => ({opacity,offset})))
    play('dark')
    setTimeout(()=>play('light'),4050)
    await pause(4600)
  }
}

// --- Special days --------------------------------------------------------------

const today = () => { const now = new Date(); return [now.getMonth()+1,now.getDate(),now.getHours(),now.getMinutes()] }
const christmas = () => { const [month,day] = today(); return month===12 && day>=24 && day<=26 }
const newYear = () => { const [month,day] = today(); return month===12 && day===31 || month===1 && day===1 }

// What the display says when it hands a tape back.
export function farewell() {
  const [month,,hour] = today()
  return christmas() ? t('FROHES FEST','MERRY XMAS') : newYear() ? month===12 ? t('GUTEN RUTSCH','SEE YOU') : t('PROSIT ','HAPPY ')+new Date().getFullYear() :
    hour<4 ? t('SCHLAF GUT','SLEEP WELL') : 'EJECT'
}
// The clock of a recorder that nobody ever set
export function blinks() {
  const [,,hour,minute] = today()
  return hour%12===0 && minute<5 && '12:00'
}

// On April 1st the wrong tapes are on the shelf, until you touch one.
let fooled = false
export function prank() {
  const [month,day] = today(), tapes = $$('.shelf .kt-tape')
  if (month!==4 || day!==1 || fooled || tapes.length<2) return
  const undo = mixCovers(tapes), place = $('.shelf')
  const caught = e => {
    if (e.type==='keydown' && !['Enter',' ','ArrowLeft','ArrowRight'].includes(e.key)) return
    fooled = true
    e.preventDefault()
    e.stopPropagation()
    for (const type of ['pointerdown','keydown']) place.removeEventListener(type,caught,true)
    const swallow = click => { click.preventDefault(); click.stopPropagation() }
    addEventListener('click',swallow,{capture:true,once:true})
    setTimeout(()=>removeEventListener('click',swallow,true),700)
    if (still()) undo()
    reveal('april',{tapes,undo})
  }
  for (const type of ['pointerdown','keydown']) place.addEventListener(type,caught,true)
}

// --- Fast forward ----------------------------------------------------------------

let reel, reelTimer
function shuttle(direction, length = 420) {
  const text = direction>0 ? '▶▶' : '◀◀'
  if (reel?.dataset.text!==text) {
    reel?.remove()
    reel = element('shuttle',recorderSign(text))
    reel.dataset.text = text
    page.append(reel)
  }
  clearTimeout(reelTimer)
  reelTimer = setTimeout(() => { reel.remove(); reel = null },length)
}

// --- Where they hide -------------------------------------------------------------

// True as soon as something happened often enough within a short time.
function often(times, span) {
  let last = []
  return () => {
    const now = performance.now()
    last = [...last.filter(time => now-time<span),now]
    if (last.length<times) return false
    last = []
    return true
  }
}

export function hide(library) {
  const turns = new WeakMap()
  document.addEventListener('turned', ({target}) => {
    if (!target.closest('.shelf') || target.matches('.kt-book')) return
    if (!turns.has(target)) turns.set(target,often(6,7000))
    if (turns.get(target)()) reveal('tangle',target)
  })

  const taps = often(5,2600)
  $('.brand').addEventListener('click', () => {
    if (taps()) reveal('logo')
    else if (location.hash!=='' && location.hash!=='#watchlist') return
    else if (christmas()) reveal('snow')
    else if (newYear()) reveal('fireworks')
  })

  const toggles = often(8,7000)
  $('#gear').addEventListener('click', () => {
    if (!toggles()) return
    if ($('#gear').getAttribute('aria-expanded')==='true') $('#gear').click()
    reveal('gear')
  })

  // The stripes are painted by the style sheet, so look where the tap was.
  $('.page-title h1').addEventListener('click', event => {
    const box = event.currentTarget.getBoundingClientRect(), size = parseFloat(getComputedStyle(event.currentTarget).fontSize)
    const at = (event.clientX-box.left)/size
    if (at<1.1) reveal('stripes',Math.max(0,Math.min(2,Math.floor((at-.1)/.28))))
  })

  const strokes = often(3,2200)
  library.addEventListener('click', event => {
    if (event.target.closest('.activity-numbers div:first-child') && strokes()) reveal('flame')
    if (event.target.closest('.blank .tv')) reveal('testcard')
  })

  const code = 'ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a'.split(' ')
  let typed = []
  addEventListener('keydown', ({key}) => {
    typed = [...typed,key.length===1 ? key.toLowerCase() : key].slice(-code.length)
    if (typed.join()===code.join()) reveal('konami')
  },true)

  // Faster than anyone can read. Single jumps do not count, only a long run.
  let last = {y:0,time:0}, run = {length:0,steps:0}, heading = 0
  addEventListener('scroll', () => {
    const time = performance.now(), gap = time-last.time, speed = (scrollY-last.y)/Math.max(1,gap), way = Math.sign(speed)
    run = gap<160 && Math.abs(speed)>3.4 && way===heading ? {length:run.length+gap,steps:run.steps+1} : {length:0,steps:0}
    heading = way
    last = {y:scrollY,time}
    if (run.length<280 || run.steps<6 || still() || !$('.series')) return
    shuttle(way)
    if (!busy) reveal('forward',way)
  },{passive:true})

  // Leave the shelf alone for a while, and something happens.
  let active = performance.now(), haunted = false
  const awake = () => { active = performance.now(); haunted = false }
  for (const type of ['pointermove','pointerdown','keydown','wheel','touchmove','hashchange']) addEventListener(type,awake,{passive:true,capture:true})
  document.addEventListener('visibilitychange',awake)
  setInterval(() => {
    if (busy || still() || modal.open || !$('.shelf') || $('#gear').getAttribute('aria-expanded')==='true') return
    const idle = performance.now()-active
    if (today()[2]===0 && idle>25000 && !haunted) { haunted = true; reveal('ghost') }
    else if (idle>240000) reveal('saver').then(awake)
  },4000)

  // For everyone who presses F12
  const say = (text, style = '') => console.log('%c'+text,'font:600 13px/1.6 sans-serif;'+style)
  window.kassetto = {
    hallo() {
      reveal('console')
      say(t('Hallo! Du hast gerade deinen ersten Befehl ausgeführt. Probier auch diese:\n\nkassetto.farbe("hotpink")   färbt die Seite, bis du sie neu lädst\nkassetto.spule()            spult alle Kassetten zurück\nkassetto.wetter("snow")     auch "rain", "petals", "leaves" oder "confetti"',
        'Hello! You have just run your first command. Try these as well:\n\nkassetto.farbe("hotpink")   colours the page until you reload it\nkassetto.spule()            rewinds all tapes\nkassetto.wetter("snow")     or "rain", "petals", "leaves", "confetti"'))
    },
    farbe(color) {
      if (!window.CSS.supports('color',color)) return say(t('Diese Farbe kenne ich nicht. Versuch "tomato" oder "#22aaff".','I do not know this colour. Try "tomato" or "#22aaff".'))
      for (const place of [page,document.body]) for (const name of ['accent','accent-text','stripe-1']) place.style.setProperty('--'+name,color)
    },
    spule() { reveal('rewind') },
    wetter(kind) { if (['snow','rain','petals','leaves','confetti'].includes(kind)) weather(9,'#0b142080',sky[kind]) }
  }
  say('KASSETTO','font:900 34px/1.4 sans-serif;color:#e93924')
  say(t('Schön, dass du hinter die Kulissen schaust! Tippe hier kassetto.hallo() ein und drück Enter.\nWichtig: Füge in diese Konsole nie Code ein, den dir jemand schickt. Er könnte deine Daten lesen.',
    'Nice to see you behind the scenes! Type kassetto.hallo() here and press Enter.\nImportant: never paste code into this console that someone sends you. It could read your data.'))
}
