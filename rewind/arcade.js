// Edition 8, the pixel game: every page is a level, and a small tape with legs runs through
// all of them. The world is one long landscape, that is why the pages fit to each other.
import { souvenir } from './souvenirs.js'
import { tone, noise } from '../sound.js'

const square = {type:'square'}
const coin = (out, t) => { tone(out,t,.07,988,988,.06,square); tone(out,t+.07,.32,1319,1319,.06,square) }
const jump = (out, t) => tone(out,t,.2,210,620,.07,square)
const step = (out, t, pitch = 1) => { tone(out,t,.05,330*pitch,250*pitch,.05,square); tone(out,t+.09,.05,290*pitch,220*pitch,.05,square) }
const bump = (out, t) => { tone(out,t,.12,180,70,.12,square); noise(out,t,.08,900,300,.08) }
const fanfare = (out, t) => [523,659,784,1047,784,1047].forEach((pitch,i) => { tone(out,t+[0,.1,.2,.3,.44,.54][i],i===5 ? .5 : .1,pitch,pitch,.06,square); tone(out,t+[0,.1,.2,.3,.44,.54][i],i===5 ? .5 : .1,pitch/2,pitch/2,.05,{type:'triangle'}) })
const boom = (out, t) => { for (let i=0; i<6; i++) noise(out,t+i*.11,.14,1400-i*180,200,.16,{type:'lowpass'}); fanfare(out,t+.75) }

const palette = {k:'#16132b',n:'#2a2f6b',u:'#6a3fa0',s:'#58c4f6',l:'#b9ecff',w:'#fff8e6',g:'#58d65c',e:'#1f9250',d:'#c0713d',b:'#7d4029',y:'#ffd638',o:'#ff922b',r:'#ef3b4a',p:'#ff93b3',v:'#a07cff',a:'#8f9bb3'}
const sprites = {
  stand:['................','.kkkkkkkkkkkkkk.','knnnnnnnnnnnnnnk','knwwwwwwwwwwwwnk','knwrrrrrrrrrrwnk','knwwwwwwwwwwwwnk','knnnnnnnnnnnnnnk','knnwwwnnnnwwwnnk','knnwkwnnnnwkwnnk','knnwwwnnnnwwwnnk','knnnnnppppnnnnnk','.kkkkkkkkkkkkkk.','...kk......kk...','...kk......kk...','..rrrr....rrrr..'],
  run1:['.kkkkkkkkkkkkkk.','knnnnnnnnnnnnnnk','knwwwwwwwwwwwwnk','knwrrrrrrrrrrwnk','knwwwwwwwwwwwwnk','knnnnnnnnnnnnnnk','knnnwwwnnnnwwwnk','knnnwwknnnnwwknk','knnnwwwnnnnwwwnk','knnnnnnppppnnnnk','.kkkkkkkkkkkkkk.','..kk........kk..','.kk..........kk.','rrr..........rrr','rr............rr'],
  run2:['................','.kkkkkkkkkkkkkk.','knnnnnnnnnnnnnnk','knwwwwwwwwwwwwnk','knwrrrrrrrrrrwnk','knwwwwwwwwwwwwnk','knnnnnnnnnnnnnnk','knnnwwwnnnnwwwnk','knnnwwknnnnwwknk','knnnwwwnnnnwwwnk','knnnnnnppppnnnnk','.kkkkkkkkkkkkkk.','......kkkk......','.....rrrkk......','......rrrrr.....'],
  jump:['.kkkkkkkkkkkkkk.','knnnnnnnnnnnnnnk','knwwwwwwwwwwwwnk','knwrrrrrrrrrrwnk','knwwwwwwwwwwwwnk','knnnnnnnnnnnnnnk','knnwkwnnnnwkwnnk','knnwwwnnnnwwwnnk','knnwwwnnnnwwwnnk','knnnnnprrpnnnnnk','.kkkkkkkkkkkkkk.','..kkk......kkk..','.rrrk......krrr.','.rr..........rr.','................'],
  cloud:['........wwwww...........','.....wwwwwwwwww.........','....wwwwwwwwwwwwwww.....','.wwwwwwwwwwwwwwwwwwww...','wwwwwwwwwwwwwwwwwwwwwww.','wwwwwwwwwwwwwwwwwwwwwwww','.llwwwwwwwlllwwwwwwwwll.','...llllll....llllllll...'],
  bush:['......eeee..........','....eeggggee..ee....','...eggggggggeeggee..','..egggggggggggggggge.','.eggggeggggggegggggge','eggggggggegggggggggge','egggeggggggggegggggge','eggggggggggggggggggge'],
  tree:['......eeeee.....','....eegggggee...','...eggggggggge..','..egggwggggggge.','..eggggggggeggge','.eggggggggggggge','.eggegggggggggge','.egggggggeggggge','..eggggggggggge.','...eegggggeeee..','.....eebbee.....','......bdbb......','......bdbb......','......bdbb......','......bdbb......','.....bbdbbb.....'],
  flower:['..r..','.ryr.','..r..','..e..','.ee..','..e..'],
  coin1:['...kkkk...','..kyyyyk..','.kyywwyyk.','kyywyyyoyk','kyywyyyoyk','kyywyyyoyk','kyywyyyoyk','.kyyooyyk.','..kyyyyk..','...kkkk...'],
  coin2:['....kk....','...kyyk...','..kywyyk..','..kwyyok..','..kwyyok..','..kwyyok..','..kwyyok..','..kyyoyk..','...kyyk...','....kk....'],
  coin3:['....kk....','....kk....','...kyyk...','...kwyk...','...kwyk...','...kwyk...','...kwyk...','...kyyk...','....kk....','....kk....'],
  crate:['.kkkkkkkkkkkkkk.','kooooooooooooook','koybbbbbbbbbbyok','kobyyyyyyyyyybok','kobyykkkkkkyybok','kobykkyyyykkybok','kobyyyyyyykkybok','kobyyyyykkkyybok','kobyyyyykkyyybok','kobyyyyyyyyyybok','kobyyyyykkyyybok','kobyyyyykkyyybok','kobyyyyyyyyyybok','koybbbbbbbbbbyok','kooooooooooooook','.kkkkkkkkkkkkkk.'],
  empty:['.kkkkkkkkkkkkkk.','kaaaaaaaaaaaaaak','kawaaaaaaaaaawak','kaaaaaaaaaaaaaak','kaaaaaaaaaaaaaak','kaaaaaaaaaaaaaak','kaaaaaaaaaaaaaak','kaaaaaaaaaaaaaak','kaaaaaaaaaaaaaak','kaaaaaaaaaaaaaak','kaaaaaaaaaaaaaak','kaaaaaaaaaaaaaak','kaaaaaaaaaaaaaak','kawaaaaaaaaaawak','kaaaaaaaaaaaaaak','.kkkkkkkkkkkkkk.'],
  slime:['....kkkkkk....','..kkvvvvvvkk..','.kvvvvvvvvvvk.','.kvwwvvvvwwvk.','kvvwkvvvvwkvvk','kvvvvvvvvvvvvk','kvvvkkkkkkvvvk','kvvvvvvvvvvvvk','.kkkkkkkkkkkk.'],
  star:['.....kk.....','.....kk.....','....kyyk....','....kyyk....','kkkkyyyykkkk','kyyywyyyyyyk','.kyywyyyyyk.','..kyyyyyyk..','..kyyyyyyk..','.kyyykkyyyk.','.kyykk.kyyk.','.kkk....kkk.'],
  tape:['............','.kkkkkkkkkk.','knnnnnnnnnnk','knwwwwwwwwnk','knwrrrrrrwnk','knwwwwwwwwnk','knnnnnnnnnnk','knwwnnnnwwnk','knwwnnnnwwnk','knnnnnnnnnnk','.kkkkkkkkkk.','............'],
  book:['............','.kkkkkkkkkk.','.krrrrrrrwk.','.krwwwwrrwk.','.krwwwwrrwk.','.krrrrrrrwk.','.krrrrrrrwk.','.krrrrrrrwk.','.kkkkkkkkwk.','.kwwwwwwwwk.','.kkkkkkkkkk.','............'],
  gem:['............','..kkkkkkkk..','.klssssssuk.','kllssssssuuk','kkkkkkkkkkkk','.klsssssuuk.','..klssssuk..','...klssuk...','....klsk....','.....kk.....','............','............'],
  heart:['............','.kkkk..kkkk.','krrrrkkrrrrk','krwwrrrrrrrk','krwrrrrrrrrk','krrrrrrrrrrk','.krrrrrrrrk.','..krrrrrrk..','...krrrrk...','....krrk....','.....kk.....','............'],
  flame:['.....k......','....kok.....','...koook.k..','...kooookok.','..koooooook.','.kooyyyoook.','.koyyyyyook.','.koywwyyyok.','.koywwwyyok.','..koywwyok..','...kkkkkk...','............'],
  film:['............','kkkkkkkkkkkk','kwkwkwkwkwkk','kkkkkkkkkkkk','kssssssssssk','kssssyssssgk','ksssyyysgggk','kggggggggggk','kkkkkkkkkkkk','kwkwkwkwkwkk','kkkkkkkkkkkk','............']
}
const icons = [['tape'],['film'],['book'],['star'],['gem'],['flame'],['heart']]
function vector(name, extra = '') {
  const rows = sprites[name], paths = {}
  rows.forEach((row,y) => { for (const run of row.matchAll(/([a-z])\1*/g)) (paths[run[1]] ??= []).push(`M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`) })
  return `<svg class="px" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true" ${extra}>${Object.entries(paths).map(([color,d]) => `<path fill="${palette[color]}" d="${d.join('')}"/>`).join('')}</svg>`
}
// Every sprite is painted once and then only copied.
const painted = new Map()
function sprite(pen, name, x, y, flip) {
  const key = name+(flip ? '<' : '')
  if (!painted.has(key)) {
    const rows = sprites[name], canvas = document.createElement('canvas'), own = canvas.getContext('2d')
    canvas.width = rows[0].length
    canvas.height = rows.length
    rows.forEach((row,j) => [...row].forEach((sign,i) => { if (sign!=='.') { own.fillStyle = palette[sign]; own.fillRect(flip ? row.length-1-i : i,j,1,1) } }))
    painted.set(key,canvas)
  }
  pen.drawImage(painted.get(key),Math.round(x),Math.round(y))
}

// Every level has its own light: the sky from top to bottom, far and near hills, the ground.
const lights = {
  day:{sky:['#58c4f6','#7dd3f8','#a2e2fb','#c9f0ff'],far:'#8fd8e8',near:'#5cc58a',top:'g',edge:'e',soil:'d',dark:'b'},
  spring:{sky:['#7ac8ff','#a5d9ff','#ffd0e4','#ffe3ee'],far:'#c8b4f0',near:'#7fd18b',top:'g',edge:'e',soil:'d',dark:'b'},
  autumn:{sky:['#f59a4a','#f8b267','#fbcb88','#fde3b0'],far:'#d9865f',near:'#b9713f',top:'o',edge:'r',soil:'b',dark:'k'},
  winter:{sky:['#4d6fc4','#7393da','#a3bcec','#d5e3fb'],far:'#8ba6dd',near:'#c4d6f5',top:'w',edge:'l',soil:'a',dark:'n'},
  dusk:{sky:['#3b2a78','#7a3f99','#d9578f','#ff9a76'],far:'#6b3a8a',near:'#45296b',top:'v',edge:'u',soil:'n',dark:'k'},
  night:{sky:['#16132b','#1d1a44','#272560','#34317c'],far:'#2a2f6b',near:'#1f1d4a',top:'e',edge:'n',soil:'n',dark:'k'},
  lava:{sky:['#16132b','#34163d','#6b1f3f','#b0323f'],far:'#451a3f',near:'#260f2b',top:'o',edge:'r',soil:'b',dark:'k'}
}
const hash = n => { const x = Math.sin(n*127.1)*43758.5453; return x-Math.floor(x) }
const hill = (x, size, tall) => Math.round((Math.sin(x/size)+Math.sin(x/size*.47+2))*tall/2)
// While the hero runs, the hills move slower than the ground. Between two levels they must not.
function land(pen, w, h, ground, camera, light, time, running) {
  const {sky,far,near,top,edge,soil,dark} = lights[light], base = h-ground, band = Math.ceil(base/sky.length)
  sky.forEach((color,i) => {
    pen.fillStyle = color
    pen.fillRect(0,i*band,w,band)
    // The bands run into each other in two rows of dots.
    if (i) for (let x=0; x<w; x+=2) { pen.fillRect(x,i*band-2,1,1); pen.fillRect(x+1,i*band-4,1,1) }
  })
  if (light==='night' || light==='lava') for (let i=0; i<70; i++) { pen.fillStyle = hash(i+9)>.7+Math.sin(time/500+i)*.2 ? '#fff8e6' : '#8f9bb3'; pen.fillRect(Math.floor(hash(i)*w),Math.floor(hash(i+99)*base*.7),1,1) }
  else for (let i=Math.floor(camera*.6/90)-2; i<=(camera*.6+w)/90+1; i++) sprite(pen,'cloud',i*90+hash(i)*40-camera*.6+time/900%90,12+hash(i+5)*base*.35)
  for (let x=0; x<w; x++) {
    pen.fillStyle = far
    const a = hill(x+camera*(running ? .35 : 1),31,30)+Math.round(base*.2)
    pen.fillRect(x,base-a,1,a)
    pen.fillStyle = near
    const b = hill(x+camera*(running ? .6 : 1)+300,17,16)+Math.round(base*.085)
    if (b>0) pen.fillRect(x,base-b,1,b)
  }
  for (let i=Math.floor(camera/46)-1; i<=(camera+w)/46; i++) {
    const kind = hash(i*3+1), x = i*46+hash(i)*20-camera
    if (light==='lava' || light==='night' && kind>.4) continue
    if (kind<.28) sprite(pen,'tree',x,base-16)
    else if (kind<.56) sprite(pen,'bush',x,base-8)
    else if (kind<.8 && light!=='winter') sprite(pen,'flower',x,base-6)
  }
  pen.fillStyle = palette[soil]
  pen.fillRect(0,base,w,ground)
  for (let i=Math.floor(camera/16)-1; i<=(camera+w)/16; i++) for (let j=0; j<ground/16; j++) {
    const x = Math.round(i*16-camera), y = base+j*16
    pen.fillStyle = palette[dark]
    if (hash(i*7+j*31)>.45) pen.fillRect(x+3+Math.floor(hash(i+j*5)*8),y+7,3,2)
    if (hash(i*5+j*17)>.6) pen.fillRect(x+9,y+12,2,2)
  }
  pen.fillStyle = palette[top]
  pen.fillRect(0,base,w,4)
  for (let i=Math.floor(camera/8)-1; i<=(camera+w)/8; i++) pen.fillRect(Math.round(i*8-camera),base+4,5,2)
  pen.fillStyle = palette[edge]
  for (let i=Math.floor(camera/8)-1; i<=(camera+w)/8; i++) { pen.fillRect(Math.round(i*8-camera),base+6,5,1); pen.fillRect(Math.round(i*8-camera)+5,base+4,3,1) }
  return base
}
// How many real pixels one pixel of the game has
const unit = ({clientWidth:w,clientHeight:h}) => Math.max(2,Math.round(Math.min(h/200,w/180)))
const home = w => Math.round(Math.max(8,w*.1))

function scenes(kit) {
  const {f,t,escape,point,whole,head} = kit, {best,list,times} = f, kind = kit.kind, order = [], {stage} = kit.player
  const quiz = kit.ask('sprint','tens','score')

  // One level: a drawing area behind the page. "paint" draws what is special about it.
  function level(el, id, light, paint) {
    const canvas = el.querySelector('canvas'), pen = canvas.getContext('2d'), number = order.indexOf(id)
    let w, h, ground, size, last = -99
    const measure = () => {
      size = unit(el)
      w = Math.ceil(el.clientWidth/size)
      h = Math.ceil(el.clientHeight/size)
      ground = Math.round((parseFloat(getComputedStyle(el).paddingBottom) || 100)/size)
      Object.assign(canvas,{width:w,height:h})
      canvas.style.width = w*size+'px'
      canvas.style.height = h*size+'px'
    }
    // Paints the level and, unless he is somewhere else, the hero at his place.
    const show = time => {
      if (Math.ceil(el.clientWidth/unit(el))!==w || Math.ceil(el.clientHeight/unit(el))!==h) measure()
      const base = land(pen,w,h,ground,number*w,light,time)
      const own = paint?.({pen,w,h,base,time,size})
      if (el.dataset.moving===undefined && !own) sprite(pen,'stand',home(w),base-15)
    }
    measure()
    show(0)
    if (!kit.still()) kit.frame(el,time => { if (time-last>31) { last = time; show(time) } })
    else if (paint) show(1e5)
  }
  const hud = (left, right) => `<p class="hud"><span>KASSETTO<b>${left ?? String(f.hours).padStart(6,'0')}</b></span><span class="stage-no">${t('WELT','WORLD')}<b>${right ?? ''}</b></span><span>${t('ZEIT','TIME')}<b>${f.year}</b></span></p>`
  const wrap = (id, html, left) => { order.push(id); return `<canvas aria-hidden="true"></canvas>${hud(left,`${order.length}-1`)}${html}` }

  const coins = Math.max(1,Math.round(f.seconds/180)), high = coins*.00233
  const things = [[5,t('eine Giraffe','a giraffe')],[26,t('das Brandenburger Tor','the Brandenburg Gate')],[48,t('das Kolosseum in Rom','the Colosseum in Rome')],[93,t('die Freiheitsstatue','the Statue of Liberty')],[157,t('der Kölner Dom','Cologne Cathedral')],[330,t('der Eiffelturm','the Eiffel Tower')]]
  const thing = things.filter(([tall]) => tall<=high).at(-1)
  const height = high<1 ? t(`${whole(high*100)} Zentimeter`,`${whole(high*100)} centimetres`) : t(`${high<10 ? point(high) : whole(high)} Meter`,`${high<10 ? point(high) : whole(high)} metres`)

  const share = (value, most) => Math.max(1,Math.min(10,Math.round(value/most*10)))
  const stats = [[t('Ausdauer','Stamina'),share(f.marathons.longest,14)],[t('Treue','Loyalty'),share(f.top.share,.6)],[t('Urteilskraft','Judgement'),share(f.ratings/Math.max(1,f.episodes+f.chapters),.4)],
    [t('Sammeltrieb','Collecting'),share(f.arcs.length,30)],times ? [t('Nachtsicht','Night vision'),share(times.owl,.35)] : [t('Neugier','Curiosity'),share(list.length,8)]]
  const seasonal = month => ['winter','winter','spring','spring','spring','day','day','day','autumn','autumn','autumn','winter'][month]
  const strongest = times && times.months[times.strongest].seconds

  return [{
    id:'start', name:t('Zurücklaufen','Run back'),
    html:wrap('start',`<h1><span>${t('Dein Jahr','Your year')}</span><b>${f.year}</b></h1><p class="date"></p><button class="key arrow" autofocus><i aria-hidden="true"></i>${t('Zurücklaufen','Run back')}</button><p class="text">${t('Von Welt 12-31 bis Welt 1-1. Halte die Taste, dann rennt es.','From world 12-31 to world 1-1. Hold the button to run.')}</p>`),
    start(el) {
      const canvas = el.querySelector('canvas'), pen = canvas.getContext('2d'), world = el.querySelector('.stage-no b')
      let way = 0, month = 11, pace = 0, w, h, ground, last = -99
      const measure = () => {
        const size = unit(el)
        w = Math.ceil(el.clientWidth/size)
        h = Math.ceil(el.clientHeight/size)
        ground = Math.round((parseFloat(getComputedStyle(el).paddingBottom) || 100)/size)
        if (canvas.width===w && canvas.height===h) return
        Object.assign(canvas,{width:w,height:h})
        canvas.style.width = w*size+'px'
        canvas.style.height = h*size+'px'
      }
      const show = time => {
        measure()
        // At the end the camera stands at the left edge of the world, where the next level begins.
        const camera = (1-way)*3600, base = land(pen,w,h,ground,camera,seasonal(month),time,true), fast = pace>0 && way<1
        for (let i=0; i<12; i++) { const x = i*300+190-camera; if (x>-40 && x<w+40) { pen.fillStyle = palette.b; pen.fillRect(Math.round(x),base-18,3,18); pen.fillStyle = palette.k; pen.fillRect(Math.round(x)-11,base-30,25,14); pen.fillStyle = palette.w; pen.fillRect(Math.round(x)-10,base-29,23,12); pen.fillStyle = palette.r; for (let n=0; n<=i%6; n++) pen.fillRect(Math.round(x)-8+n*3,base-26+(i>5 ? 0 : 2),2,2); if (i>5) for (let n=0; n<6; n++) pen.fillRect(Math.round(x)-8+n*3,base-22,2,2) } }
        for (let i=0; i<60; i++) { const x = i*62+30-camera; if (x>-12 && x<home(w)-2+(way<1 ? 0 : -99)) sprite(pen,'coin'+(1+Math.floor(time/110)%3),x,base-34-Math.sin(i)*8) }
        if (el.dataset.moving===undefined) sprite(pen,fast ? 'run'+(1+Math.floor(time/95)%2) : way>=1 ? 'jump' : 'stand',home(w)+(fast ? 10 : 0),base-15-(way>=1 ? Math.abs(Math.sin(time/160))*12 : 0),way<1)
        pace *= .9
      }
      const rewind = kit.rewinder({button:el.querySelector('.key'),sound:step,
        draw(at,date,speed) {
          pace = at>way ? 1 : pace
          way = at
          month = date.getMonth()
          world.textContent = `${month+1}-${date.getDate()}`
          el.querySelector('.date').textContent = kit.day(date)
          if (kit.still()) show(0)
        },
        done() { kit.play(fanfare); el.querySelector('.key').lastChild.textContent = t('Welt 1-1 starten','Start world 1-1') }})
      if (kit.still()) show(0)
      else kit.frame(el,time => { if (time-last>31) { last = time; show(time) } })
      kit.drag(canvas,dx => { if (dx>0) rewind.push(dx*.4) })
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:wrap('time',`<h2>${t('Punktestand','High score')}</h2><strong class="score" style="--long:${whole(head.value).length}">${whole(head.value)}</strong><p class="unit">${head.unit}</p><p class="text">${head.line} ${kit.aside}</p><ul class="bag">${kit.totals.slice(0,5).map(({value,label}) => `<li>${vector({[t('Folge','episode')]:'tape',[t('Folgen','episodes')]:'tape',[t('Film','movie')]:'film',[t('Filme','movies')]:'film',[t('Kapitel','chapter')]:'book',[t('Kapitel','chapters')]:'book',[t('Bewertung','rating')]:'star',[t('Bewertungen','ratings')]:'star',Arc:'gem',Arcs:'gem',Marathon:'flame',[t('Marathons','marathons')]:'flame'}[label] ?? 'heart')}<b>${whole(value)}</b><span>${label}</span></li>`).join('')}</ul>`),
    start(el) {
      const drops = Array.from({length:46},(_,i) => ({x:hash(i)*1.1-.05,speed:50+hash(i+40)*60,late:hash(i+80)*2600}))
      level(el,'time','day',({pen,w,base,time}) => { for (const {x,speed,late} of drops) { const y = (time-late)*speed/1000-12; if (time>late && y<base-10) sprite(pen,'coin'+(1+Math.floor((time+late)/120)%3),x*w,y) } })
      kit.count(el.querySelector('.score'),head.value,{time:2200})
      kit.play(coin)
      for (let i=1; i<5; i++) kit.after(el,i*420,() => { if (!kit.still()) kit.play(coin) })
    }
  },{
    id:'coins', name:t('Münzturm','Tower of coins'),
    html:wrap('coins',`<div class="words"><h2><b class="score">${whole(coins)}</b> ${coins===1 ? t('Münze','coin') : t('Münzen','coins')}</h2><p class="text">${t(`So viele hättest du in der Spielhalle eingeworfen, wenn eine Münze drei Minuten hält. Als Turm aus Ein-Euro-Stücken wären das ${height}${thing ? `, höher als ${thing[1]}` : ''}.`,`That is what you would have spent at the arcade if one coin lasts three minutes. As a tower of one-euro coins that makes ${height}${thing ? `, higher than ${thing[1]}` : ''}.`)}</p></div>`),
    start(el) {
      level(el,'coins','dusk',({pen,w,h,base,time}) => {
        const {upright} = kit, x = Math.round(upright ? w*.62 : w*.72), rows = Math.floor(Math.min(1,time/2600)**.7*(base-(upright ? h*.42 : 34))/4)
        for (let i=0; i<rows; i++) for (let n=0; n<3; n++) {
          const left = x+(n-1)*25+Math.round(Math.sin(i*.9+n)*1.2), y = base-4-i*4
          if (n!==1 && i>rows*(n ? .55 : .74)) continue
          pen.fillStyle = palette.k; pen.fillRect(left,y,23,4)
          pen.fillStyle = palette.o; pen.fillRect(left+1,y,21,3)
          pen.fillStyle = palette.y; pen.fillRect(left+1,y,15,2)
          pen.fillStyle = palette.w; pen.fillRect(left+4,y,3,1)
        }
        // The hero stands on top of it all, as soon as the tower is done.
        const up = Math.max(0,Math.min(1,(time-1200)/1400)), from = home(w), to = x+3, top = base-rows*4
        sprite(pen,up<=0 ? 'stand' : up<1 ? 'jump' : 'stand',from+(to-from)*up,(base-15)+(top-15-(base-15))*up-Math.sin(up*Math.PI)*26)
        return true
      })
      kit.count(el.querySelector('.score'),coins,{time:2400})
      kit.after(el,1200,() => kit.play(jump))
    }
  },{
    id:'list', name:t('Bestenliste','High scores'),
    html:wrap('list',`<h2>${t('Bestenliste','High scores')}</h2><ol>${list.slice(0,6).map((part,i) => `<li><b>${t(['1.','2.','3.','4.','5.','6.'][i],['1st','2nd','3rd','4th','5th','6th'][i])}</b><canvas class="face" width="22" height="22" data-src="${escape(/src="([^"]+)"/.exec(kit.object(part))[1])}"></canvas><span>${escape(part.name)}</span><em>${kit.amount(part)}</em><strong>${whole(Math.max(1,part.seconds/3600))} ${t('Std.','h')}</strong></li>`).join('')}</ol><p class="text blink">${t('Neuer Rekord!','New record!')}</p>`),
    start(el) {
      level(el,'list','night')
      for (const canvas of el.querySelectorAll('.face')) { const img = new Image(); img.src = canvas.dataset.src.replaceAll('&amp;','&'); img.decode().then(() => { const size = Math.max(img.naturalWidth,img.naturalHeight), w = img.naturalWidth/size*22, h = img.naturalHeight/size*22; canvas.getContext('2d').drawImage(img,(22-w)/2,(22-h)/2,w,h) },() => {}) }
      kit.row(el.querySelectorAll('li'),[{transform:'translateX(100cqw)'},{transform:'none'}],{gap:120,duration:480,easing:'steps(12)'})
      kit.play(fanfare)
    }
  },times && {
    id:'months', name:t('Zwölf Plattformen','Twelve platforms'),
    html:wrap('months',`<h2>${t(`Höhepunkt im ${kit.month(times.strongest)}`,`The peak was ${kit.month(times.strongest)}`)}</h2><p class="text">${t(`Je höher die Mauer, desto mehr lief. ${kit.many(times.months[times.strongest].count,'Eintrag','Einträge')} an der höchsten Stelle.`,`The higher the wall, the more you watched. ${kit.many(times.months[times.strongest].count,'entry','entries')} at the highest point.`)}</p><ol>${times.months.map((_,i) => `<li>${kit.month(i,'short').replace('.','').slice(0,3)}</li>`).join('')}</ol><p class="unseen">${times.months.map(({count},i) => kit.month(i)+': '+count).join(', ')}</p>`),
    start(el) {
      const taken = new Set(), labels = el.querySelectorAll('li')
      let heard = -1
      level(el,'months','day',({pen,w,h,base,time}) => {
        const wide = Math.floor((w*.94)/12), room = Math.max(8,Math.floor((wide-2)/8)*8), left = Math.round((w-wide*12)/2), tall = base*(kit.upright ? .38 : .46), tops = times.months.map(({seconds}) => Math.round(seconds/strongest*tall/8)*8)
        times.months.forEach((_,i) => {
          const x = left+i*wide+Math.floor((wide-room)/2), grown = Math.min(tops[i],Math.max(0,Math.round((time-i*60)/9)))
          for (let y=0; y<grown; y+=8) for (let n=0; n<room; n+=8) {
            pen.fillStyle = palette.b; pen.fillRect(x+n,base-y-8,8,8)
            pen.fillStyle = i===times.strongest ? palette.y : palette.o; pen.fillRect(x+n,base-y-8,7,7)
            pen.fillStyle = i===times.strongest ? palette.w : palette.y; pen.fillRect(x+n,base-y-8,7,1)
            pen.fillStyle = palette.d; pen.fillRect(x+n+3,base-y-5,1,4)
          }
          if (tops[i] && !taken.has(i)) sprite(pen,'coin'+(1+Math.floor(time/120)%3),x+room/2-5,base-grown-14)
        })
        // The hero jumps from month to month and collects.
        const at = Math.max(0,time-1300)/380, i = Math.min(11,Math.floor(at)), part = i===11 && at>=12 ? 1 : Math.min(1,at-i), before = i ? tops[i-1] : 0
        if (time>1300) { if (part>.9) taken.add(i); if (heard!==i && at<12) { heard = i; kit.play(tops[i] ? coin : jump) } }
        const x0 = i ? left+(i-.5)*wide-8 : home(w), x1 = left+(i+.5)*wide-8
        const go = time<1300 ? 0 : part, x = x0+(x1-x0)*go, y = before+(tops[i]-before)*go+Math.sin(go*Math.PI)*22
        sprite(pen,go>0 && go<1 ? 'jump' : 'stand',x,base-15-y)
        return true
      })
      labels[times.strongest].className = 'most'
    }
  },quiz && {
    id:'crates', name:t('Rate mal','Take a guess'),
    html:wrap('crates',`<h2>${quiz.ask}</h2><ul>${quiz.options.map(({text,note = '',right}) => `<li><button data-option><span class="pop">${vector(right ? 'star' : 'slime')}</span><span class="crate">${vector('crate')}${vector('empty')}</span><b data-fit>${escape(text)}</b><em>${note || '&nbsp;'}</em></button></li>`).join('')}</ul><p class="text" role="status">${t('In einer Kiste steckt der Stern.','One of the crates holds the star.')}</p>`),
    start(el) {
      level(el,'crates','autumn')
      kit.guess(el,quiz,right => { kit.play(bump); kit.after(el,160,() => kit.play(right ? fanfare : jump)) })
    }
  },best && {
    id:'boss', name:t('Beste Folge','Best episode'),
    html:wrap('boss',`<div class="screen">${kit.photo(best,true)}<canvas class="veil" aria-hidden="true"></canvas><p class="energy" aria-hidden="true"><span>${t('Endgegner','Final boss')}</span><i></i></p><strong>${point(best.score)}</strong></div><div class="words"><h2 data-fit>${escape(kit.title(best))}</h2><p class="text">${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}. ${t('Die Höchstwertung des Jahres.','The highest rating of the year.')}</p><button class="key open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>`),
    start(el) {
      const veil = el.querySelector('.veil'), pen = veil.getContext('2d'), img = new Image()
      level(el,'boss','lava',() => true)
      img.src = kit.picture(best)
      img.decode().then(() => {
        if (kit.still()) return veil.remove()
        const shown = veil.clientWidth/veil.clientHeight || 1.6, wide = Math.min(img.naturalWidth,img.naturalHeight*shown), high = wide/shown, top = (img.naturalHeight-high)*kit.focus(best)/100
        // Every hit makes the picture sharper.
        ;[10,16,26,44,80,150].forEach((size,i) => kit.after(el,i*330,() => {
          veil.width = size
          veil.height = Math.round(size/shown)
          pen.drawImage(img,(img.naturalWidth-wide)/2,top,wide,high,0,0,veil.width,veil.height)
          if (i) kit.play(bump)
        }))
        kit.after(el,2300,() => { veil.remove(); kit.play(boom) })
      }).catch(() => veil.remove())
      el.querySelector('.energy i').style.setProperty('--left',best.score/10)
      el.querySelector('.open').onclick = () => kit.player.visit(best)
    }
  },{
    id:'class', name:t('Dein Zuschauertyp','Your viewer type'),
    html:wrap('class',`<div class="card"><div class="hero">${vector('stand','data-frame="1"')}${vector('jump','data-frame="2"')}</div><div><p class="tag">${t('Deine Klasse','Your class')}</p><h2 data-fit>${escape(kind.name)}</h2><dl>${stats.map(([label,value]) => `<div><dt>${label}</dt><dd><span class="unseen">${value} / 10</span>${Array.from({length:10},(_,i) => `<i class="${i<value ? 'on' : ''}" style="--i:${i}"></i>`).join('')}</dd></div>`).join('')}</dl></div><p class="text">${kind.text}</p></div>`),
    start(el) { level(el,'class','spring',() => true); kit.play(fanfare) }
  },{
    id:'end', name:t('Weiterspielen?','Continue?'),
    html:wrap('end',`<div class="keep">${souvenir('arcade',f)}</div><div class="words"><h2>${t('Münze einwerfen','Insert coin')}</h2><p class="count">${t('Weiter in','Continue in')} <b>${f.year+1}</b></p><p class="text">${t('Der Spielstand liegt auf dem Modul. Die Blöcke darauf sind deine Serien.','Your progress is saved on the cartridge. The blocks on it are your series.')}</p>${kit.ending}</div>`),
    start(el) { level(el,'end','night'); kit.play(coin) }
  }]
}

// The hero runs on the spot and the world moves on by one screen.
function travel({from, to, ahead, stage}) {
  const way = ahead ? 100 : -100, timing = {duration:760,easing:'linear',fill:'both'}, runner = document.createElement('canvas'), size = unit(stage), w = Math.ceil(stage.clientWidth/size), pen = runner.getContext('2d')
  for (const el of [from,to]) el.dataset.moving = ''
  Object.assign(runner,{width:18,height:16})
  Object.assign(runner.style,{position:'absolute',zIndex:9,left:home(w)*size+'px',bottom:parseFloat(getComputedStyle(to).paddingBottom)+'px',width:18*size+'px',height:16*size+'px',imageRendering:'pixelated'})
  stage.append(runner)
  let frame = 0
  const run = () => { pen.clearRect(0,0,18,16); sprite(pen,'run'+(1+frame++%2),0,1,!ahead) }, timer = setInterval(run,85)
  run()
  const moves = [from.animate([{transform:'none'},{transform:`translateX(${-way}%)`}],timing),to.animate([{transform:`translateX(${way}%)`},{transform:'none'}],timing)]
  const over = () => { clearInterval(timer); runner.remove(); delete to.dataset.moving }
  moves[1].finished.then(over,over)
  return moves
}

export default {fonts:{'Press Start 2P':'press-start-2p.woff2','Jersey 10':'jersey-10.woff2'}, scenes, travel}
