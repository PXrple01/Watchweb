// Edition 7, teletext: forty columns, seven colours, coloured keys. Everything on these pages
// is drawn from dots, the letters as well, and stretched over the screen like on old sets.
import { souvenir } from './souvenirs.js'
import { font } from '../osd.js'
import { locale } from '../ui.js'
import { tone, noise, clack } from '../sound.js'

const press = (out, t) => clack(out,t,.16,2.1)
const search = (out, t) => { for (let i=0; i<7; i++) tone(out,t+i*.03,.018,1900,1900,.03,{type:'square'}) }
const whistle = (out, t) => [[0,.16],[.24,.16],[.48,.6]].forEach(([at,length]) => { for (let i=0; i<length/.03; i++) tone(out,t+at+i*.03,.034,i%2 ? 2350 : 2180,i%2 ? 2350 : 2180,.06,{type:'square'}); noise(out,t+at,length,2300,2300,.05,{q:9,attack:.02}) })
const closedown = (out, t) => { tone(out,t,1.3,1000,1000,.05,{attack:.05}); noise(out,t+1.3,.7,3000,2400,.05,{q:.6,attack:.01}) }

// The small letters. The capitals are the ones of the recorders in osd.js, every digit in
// base 32 holds the five dots of a row. The last two rows hang below the line.
const signs = `a 00e1fhf b gguhhhu c 00fgggf d 11fhhhf e 00ehvge f 244e444 g 00fhhhf1e h gguhhhh i 40c444e j 404444448 k 889aca9 l c44444e m 00qllll n 00uhhhh o 00ehhhe
  p 00uhhhugg q 00fhhhf11 r 00bc888 s 00fge1u t 44e4442 u 00hhhhf v 00hhaa4 w 00hhlla x 00ha4ah y 00hhhhf1e z 00v248v ä a0e1fhf ö a0ehhhe ü a0hhhhf ß ehhmhhmg × 00ha4ah
  , 00000cc48 ; 00cc0cc48 ' 4480000 ’ 4480000 " aa00000 „ 00000aak “ aa00000 ” aa00000 ( 2488842 ) 8422248 % op248j3 & 8kk8lid = 00v0v00 # aavavaa – 000v000 0 ehhhhhe ‚ 0000cc8 … 000000l ° 4a40000 Ø ejlllpe ☆ 04ev4a0 ★ 04ev4a0 · 0004000`.split(/\s+/)
const small = {}
for (let i=0; i<signs.length; i+=2) small[signs[i]] = signs[i+1]

// Old sets rounded off the steps with half dots. That is what makes the letters look right.
const shapes = new Map()
const dotsOf = sign => [...(small[sign] ?? font[sign] ?? small[sign.normalize('NFD')[0]] ?? font[sign.normalize('NFD')[0]] ?? small['·'])].map(digit => parseInt(digit,32))
function shape(sign) {
  if (shapes.has(sign)) return shapes.get(sign)
  const rows = dotsOf(sign)
  const on = (x, y) => x>=0 && x<5 && rows[y]>>4-x&1, dots = []
  rows.forEach((row,y) => { for (const run of row.toString(2).padStart(5,'0').matchAll(/1+/g)) dots.push([run.index,y,run[0].length,1]) })
  for (let y=0; y<rows.length-1; y++) for (let x=0; x<4; x++) {
    const a = on(x,y), b = on(x+1,y), c = on(x,y+1), d = on(x+1,y+1)
    if (a && d && !b && !c) dots.push([x+1,y+.5,.5,.5],[x+.5,y+1,.5,.5])
    if (b && c && !a && !d) dots.push([x+.5,y+.5,.5,.5],[x+1,y+1,.5,.5])
  }
  shapes.set(sign,dots)
  return dots
}
const box = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`
const letters = text => [...text].map((sign,i) => shape(sign).map(([x,y,w,h]) => box(i*6+x,y,w,h)).join('')).join('')
// Numbers as high as you like, every row of dots has a colour of its own.
function giant(text, x, y, width, height, colors) {
  const w = width/(text.length*6-1), h = height/7, rows = {}
  ;[...text.replace(',','‚')].forEach((sign,i) => { for (const [left,top,wide,high] of shape(sign)) if (top<7) (rows[colors[Math.floor(top)]] ??= []).push(box(+(x+(i*6+left)*w).toFixed(2),+(y+top*h).toFixed(2),+(wide*w).toFixed(2),+(high*h).toFixed(2))) })
  return Object.entries(rows).map(([color,parts]) => `<path class="${color}" d="${parts.join('')}"/>`).join('')
}
// A picture from blocks. Two of them fit next to each other into the place of a letter.
function mosaic(rows, x, y, size = 1) {
  const paths = {}, w = 3*size, h = 10/3*size
  rows.forEach((row,n) => { for (const run of row.matchAll(/([a-z])\1*/g)) (paths[run[1]] ??= []).push(box(+(x*6+run.index*w).toFixed(2),+(y*10+n*h).toFixed(2),run[0].length*w,+h.toFixed(3))) })
  return Object.entries(paths).map(([color,parts]) => `<path class="${color}" d="${parts.join('')}"/>`).join('')
}
function wrap(text, columns) {
  const lines = ['']
  for (let word of text.split(' ')) {
    while (word.length>columns) { lines.push(word.slice(0,columns-1)+'-',''); word = word.slice(columns-1) }
    const last = lines.at(-1)
    if (last && last.length+word.length+1>columns) lines.push(word)
    else lines[lines.length-1] = last ? last+' '+word : word
  }
  return lines.filter(Boolean)
}
const cut = (text, columns) => text.length>columns ? text.slice(0,columns-1).trimEnd()+'…' : text

const sun = ['....yy....','.y..yy..y.','..y....y..','...yyyy...','..yyyyyy..','y.yyyyyy.y','y.yyyyyy.y','..yyyyyy..','...yyyy...','..y....y..','.y..yy..y.','....yy....']
const fair = ['...y..y...','.y..yy..y.','...yyyy...','..yyyyyy..','y.yywwwy..','..ywwwwww.','.wwwwwwwww','wwwwwwwwww','wwwwwwwwww','.wwwwwwww.']
const cloud = ['..........','..........','....www...','...wwwww..','.wwwwwwww.','wwwwwwwwww','wwwwwwwwww','.wwwwwwww.']
const rain = ['..........','....www...','...wwwww..','.wwwwwwww.','wwwwwwwwww','.wwwwwwww.','..........','.c..c..c..','c..c..c...','..c..c..c.','.c..c..c..']
const cup = ['..yyyyyyyyyyyy..','yyyyyyyyyyyyyyyy','y.yywyyyyyyyyy.y','y.yywyyyyyyyyy.y','y.yywyyyyyyyyy.y','yy.ywyyyyyyyy.yy','.yyyywyyyyyyyyy.','...yyyyyyyyyy...','.....yyyyyy.....','......yyyy......','.......yy.......','.......yy.......','.....yyyyyy.....','....rrrrrrrr....','....rrrrrrrr....']
const field = Array.from({length:18},(_,y) => Array.from({length:76},(_,x) => {
  const side = Math.min(x,75-x), round = ((x-37.5)/7)**2+((y-8.5)/5)**2
  return !y || y===17 || !side || x===37 || x===38 || side<11 && (y===3 || y===14) || side===10 && y>3 && y<14 || round>.74 && round<1.2 ? 'g' : '.'
}).join(''))

// --- The song of the year: the charts, with a road into the depth. Everything on it has eight
// colours, like the pages. ---
const colours = {w:'#ffffff',y:'#ffff00',c:'#00ffff',g:'#00ff00',m:'#ff00ff',r:'#ff0000',b:'#0000ff',k:'#000000'}
// In which order the dots of a small square light up when a colour lies between two others
const order = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]

function song(kit, page, open) {
  const {t,f} = kit, look = {tape:'#000000', line:'#0000ff', note:'#00ffff', star:'#ffff00', inks:['#00ffff','#00ff00','#ff00ff','#ffffff','#ff0000'], lanes:['#ff0000','#00ff00','#00ffff','#ff00ff']}
  const grain = (W, H) => Math.max(2,Math.round(W/H<=6/7 ? W/280 : Math.min(W/360,H/215)))
  // Where the title of the page ends
  const under = ({W,H}) => Math.max(16,H*.02)+3.2/23*Math.min(H-Math.max(92,H*.13)-Math.max(4,H*.01),W*2)
  const show = v => {
    // While you play on an upright screen, the title of the page makes room.
    if (v.tall) return v.show(1.6,.5,(under(v)-(v.W<560 ? 66 : 96))*(1-v.tilt))
    const top = under(v)+v.H*.02, high = v.cut-top-v.H*.016
    return {x:v.middle, top, high, wide:Math.min(v.W*.37,high*1.78)}
  }
  // One dot of a letter is one dot of the picture.
  const write = (v, text, x, y, color, g, high = 1) => { [...text].forEach((sign,i) => dotsOf(sign).forEach((row,n) => { for (let k=0; k<5; k++) if (row>>4-k&1) v.box(color,x+(i*6+k)*g,y+n*g*high,g,g*high) })) }
  return kit.tape({
    name:t('Die Hitparade','The charts'), look, grain, long:1, frame:page(765,t(`HITPARADE ${f.year}`,`THE CHARTS ${f.year}`),'c','k',() => {}), enter:el => open(el,765),
    wide:[[.5,.44,.745,.31,.44,.5],[.42,.35,.83,.31,.46,.5]], tall:[[.55,.51,.79,.43,.44,.5],[.47,.43,.83,.43,.46,.5]],
    html:`<p class="text">${t('Jede Folge ist ein Block. Je besser deine Bewertung, desto höher der Ton. Zuletzt kommt Platz 1.','Every episode is a block. The better your rating, the higher the note. Number 1 comes last.')}</p>`,
    // Photographs and things get dots, everything else is either on or off.
    reduce(data, wide, high, v, ground) {
      const edge = ground ? high : Math.round(v.cut/v.H*high)
      for (let i=0, y=0; y<high; y++) for (let x=0; x<wide; x++, i+=4) {
        const limit = y<edge ? 96+order[x%4+y%4*4]*5.4 : 127
        for (let c=0; c<3; c++) data[i+c] = data[i+c]>limit ? 255 : 0
        data[i+3] = data[i+3]>127 ? 255 : 0
      }
    },
    develop(title) {
      const {width,height} = title.thing, [canvas,pen] = kit.paper(width,height)
      pen.filter = 'saturate(1.5) contrast(1.2) brightness(1.15)'
      pen.drawImage(title.thing,0,0)
      title.thing = kit.edge(canvas,Math.max(width,height)*.03,'#ffffff')
    },
    // The name drives towards you like a subtitle in its black box. Its letters grow dot by dot.
    stands:true,
    sign:() => kit.paper(170,30)[0],
    lay(pen, v, {part,from,to}) {
      if (from+to>v.far*1.25) return
      const [X,Y,s] = v.at(0,(from+to)/2), {name,rank} = v.titles[part], lines = wrap(name,Math.min(20,Math.max(15,...name.split(' ').map(({length}) => length)))), wide = Math.max(...lines.map(({length}) => length))*6-1, g = grain(v.W,v.H), k = Math.max(1,Math.floor(s*1.5/g/(wide+8))), snap = value => Math.round(value/g)*g
      const rows = [`${t('Platz','No.')} ${rank}`,...lines], high = lines.length*18+12, top = snap(Y)-high*k*g
      v.box('#000000',snap(X)-(Math.floor(wide/2)+4)*k*g,top,(wide+8)*k*g,high*k*g)
      rows.forEach((row,i) => write(v,row,snap(X)-Math.floor((row.length*6-1)/2)*k*g,top+(i ? i*18-6 : 2)*k*g,i ? look.star : look.inks[part%5],k*g,i ? 2 : 1))
    },
    spots(v) {
      if (v.tall) return show(v).spots
      const {x,top,high,wide} = show(v), {W,H,cut} = v, first = x+wide/2+W*.055, step = (W*.955-first)/4, room = cut-top-46*grain(W,H)
      return [W<H*1.3 ? [W*.375,cut-2,W*.14] : [x-wide/2-high*.02,cut-2,high*.62],...[0,1,2,3].map(i => [first+(i+.35)*step,cut-3,Math.min(step*.94,high*.42,Math.max(room,high*.3))])]
    },
    back(pen, v) {
      const {W,H,titles,act} = v, g = grain(W,H), {x,top,high,wide} = show(v), {picture} = titles[act], light = pen.createLinearGradient(0,v.cut,0,H*.96), snap = value => Math.round(value/g)*g
      v.box('#000000',0,0,W,H)
      light.addColorStop(0,'#0000ff')
      light.addColorStop(1,'#000048')
      pen.fillStyle = light
      pen.fillRect(0,snap(v.cut),W,H)
      v.box('#0000ff',snap(x-wide/2)-g*2,snap(top)-g*2,snap(wide)+g*4,snap(high)+g*4)
      const rows = picture.width/(wide/high)
      pen.drawImage(picture,0,Math.max(0,(picture.height-rows)*.4),picture.width,Math.min(picture.height,rows),snap(x-wide/2),snap(top),snap(wide),snap(high))
      // The charts beside it. Nobody knows yet who will be number one. Below them stand the titles.
      const from = snap(x+wide/2+W*.045), room = Math.floor((W*.968-from)/6/g)-2
      if (v.tall || v.tilt || room<9) return
      titles.forEach(({name,rank},i) => {
        const y = snap(top)+(rank-1)*9*g, on = i===act
        if (on) v.box(look.inks[i%5],from-g*2,y-g,(room+2)*6*g+g*2,9*g)
        write(v,String(rank),from,y,on ? '#000000' : '#ffffff',g)
        write(v,i<=act ? cut(name,room) : '·'.repeat(room),from+12*g,y,on ? '#000000' : i<act ? '#00ffff' : '#0000ff',g)
      })
    },
    tape(pen, v) {
      v.fill('#000000',-1,1,v.near,v.far)
      v.rows(.7,(d,k) => { for (const side of [-1,1]) v.fill(k%2 ? '#ffffff' : '#0000ff',side*1,side*1.07,d,d+.7) })
    },
    line(pen, v, {d,bar}) { v.fill(bar ? '#00ffff' : '#0000ff',-1,1,d-.012,d+(bar ? .03 : .02)) },
    note(pen, v, {x,from,to,wide,ink,lit,hot,gone}) {
      if (gone) return v.fill('#0000ff',x-wide*.7,x+wide*.7,from,to)
      const face = lit && hot>.35 ? '#ffffff' : ink
      v.slab(x-wide,x+wide,from,to,.07,face,'#0000ff',.01)
      for (let d=from+.42; d<to-.12; d+=.42) v.fill('#000000',x-wide,x+wide,d,d+.05,.07)
    },
    tracks(pen, v) { for (let i=0; i<5; i++) v.rows(.4,d => v.fill('#ffffff',-.888+i*.44,-.872+i*.44,d,d+.16)) },
    press(pen, v, lane, ink, much) { if (much>.3) for (let d=.1; d<3; d+=.3) v.fill(ink,-.85+lane*.44,-.47+lane*.44,d,d+.1) },
    pad(pen, v, {x,ink,much}) {
      v.fill(ink,x-.2,x+.2,-.13,.13)
      if (much<.35) v.fill('#000000',x-.165,x+.165,-.095,.095)
    },
    gem(pen, v, {x,d,ink,lost}) {
      if (lost) return v.fill('#0000ff',x-.17,x+.17,d-.1,d+.1)
      v.slab(x-.17,x+.17,d-.11,d+.11,.09,ink,'#0000ff',.012)
      v.fill('#ffffff',x-.15,x+.15,d+.06,d+.1,.09)
    },
    tail(pen, v, {x,from,to,ink,held,lost}) { v.fill(lost ? '#0000ff' : held ? '#ffffff' : ink,x-.05,x+.05,from,to) },
    head(pen, v) { v.fill('#ffffff',-1.07,1.07,-.012-v.beat*.01,.012) },
    // Blocks fly apart, one step after the other.
    spark(pen, v, {x,age,size,ink,star,seed}) {
      const [X,Y,s] = v.at(x,0,.05), part = Math.floor(age*9)/9, far = (1-(1-part)**2)*size*s*1.7, many = star ? 16 : 9, b = Math.max(4,size*s*.17*(1-part))
      for (let i=0; i<many; i++) {
        const angle = seed*7+i/many*Math.PI*2
        v.box(i%3 ? ink : '#ffffff',X+Math.cos(angle)*far-b/2,Y+Math.sin(angle)*far*.75-b/2,b,b)
      }
    }
  })
}

function scenes(kit) {
  const {f,t,escape,point,whole,head} = kit, {best,list,times} = f, kind = kit.kind
  const quiz = kit.ask('arcs','latest','opening')
  const total = Math.round((new Date(f.year+1,0,1)-new Date(f.year,0,1))/864e5), {upright} = kit

  // A page has 40 columns and 23 rows. What stands on it is written down for screen readers.
  function page(number, title, band, ink, fill) {
    const parts = [], heard = [], over = []
    const at = (x, y, w, h) => `left:${x/.4}%;top:${y/.23}%;width:${w/.4}%;height:${h/.23}%`
    const p = {
      raw(svg) { parts.push(svg); return p },
      over(html) { over.push(html); return p },
      block(x, y, w, h, color) { return p.raw(`<path class="${color}" d="${box(x*6,y*10,w*6,h*10)}"/>`) },
      say(x, y, text, color = 'w', wide = 1, tall = 1, id = '') { heard.push(text); return p.raw(`<path class="${color} ${id}" transform="translate(${x*6+.5} ${y*10+(tall>1 ? 1.5 : .8)}) scale(${wide} ${tall})" d="${letters(text)}"/>`) },
      right(x, y, text, ...more) { return p.say(x-text.length*(more[1] ?? 1),y,text,...more) },
      // Running text is a little higher than one row, on wide screens it could not be read otherwise.
      text(x, y, text, columns, color = 'w', tall = 1.45) { wrap(text,columns).forEach((line,i) => p.say(x,y+i*tall,line,color,1,tall>1.9 ? tall : tall-.1)); return p },
      key(x, y, w, color, text, attributes, name = '') { p.block(x,y,w,2,color).say(x+(w-text.length)/2,y,text,color==='b' || color==='r' ? 'w' : 'k',1,2); return p.over(`<button class="${name}" style="${at(x,y,w,2)}" aria-label="${escape(text)}" ${attributes}></button>`) },
      place:at
    }
    p.block(0,1,40,2.2,band).say(1,1.1,title,ink,1,2)
    fill(p)
    return `<div class="page"><svg viewBox="0 0 240 230" preserveAspectRatio="none" aria-hidden="true"><path class="g count" transform="translate(6.500 .5)" d="${letters('P'+number)}"/><path class="w name" transform="translate(36.500 .5)" d="${letters('KASSETTO')}"/><path class="w clock" transform="translate(96.500 .5)"/>${parts.join('')}</svg>${over.join('')}<p class="unseen">${escape(heard.join('. '))}</p></div>`
  }
  const stamp = date => date.toLocaleDateString(locale(),{weekday:'short',day:'2-digit',month:'short'}).replace(/[.,]/g,'').slice(0,10)+' '+date.toLocaleTimeString('de-DE')
  // The number runs through until the page is found, and the clock is alive.
  function open(el, number) {
    const clock = el.querySelector('.clock'), count = el.querySelector('.count')
    const tick = () => { if (el.isConnected) clock.setAttribute('d',letters(stamp(new Date()))); else clearInterval(timer) }
    const timer = setInterval(tick,1000)
    tick()
    if (!kit.still()) kit.frame(el,time => { count.setAttribute('d',letters('P'+(time<420 ? 100+Math.floor(Math.random()*800) : number))); return time<420 })
    kit.play(search)
  }
  function roll(el, value, show, time = 1700) {
    show(value)
    if (!kit.still()) kit.frame(el,now => { const part = Math.min(1,now/time); show(Math.round(value*(1-(1-part)**3))); return part<1 })
  }
  const warm = ['w','y','y','y','r','r','m'], cool = ['w','c','c','c','b','b','b'], fresh = ['w','y','g','g','g','c','c']

  const matches = Math.max(1,Math.round(f.seconds/5400)), [league,season] = t(['BUNDESLIGA',306],['PREMIER LEAGUE',380])
  const vote = ['r','g','y'], name = best && kit.title(best)

  return [{
    id:'start', name:t('Zurückblättern','Page back'),
    html:page(total,t(`DEIN JAHR ${f.year}`,`YOUR YEAR ${f.year}`),'b','y',p => p.raw('<g class="big"></g>').block(0,13,40,2.4,'b').raw('<g class="date"></g><g class="shown"></g>')
      .text(1,18.2,t('Jeder Tag ist eine Seite. Blättere zurück bis Seite 1.','Every day is a page of its own. Go back to page 1.'),20)
      .key(22,18.6,17,'r',t('ZURÜCKBLÄTTERN','PAGE BACK'),'autofocus','turn').over(`<div class="scrub" style="${p.place(1,3,38,10)}"></div>`)),
    start(el) {
      const find = selector => el.querySelector(selector), big = find('.big'), date = find('.date'), shown = find('.shown')
      let last
      const rewind = kit.rewinder({button:find('.turn'),sound:search,
        draw(at,now) {
          const day = Math.round((new Date(f.year,now.getMonth(),now.getDate())-new Date(f.year,0,1))/864e5)+1
          if (day===last) return
          last = day
          const number = String(day).padStart(3,'0'), line = kit.day(now).toUpperCase(), n = times?.daily[now.getMonth()][now.getDate()-1] ?? 0
          big.innerHTML = giant(number,12,36,216,88,cool)
          date.innerHTML = `<path class="y" transform="translate(6.500 133) scale(1 2)" d="${letters(line)}"/>`
          // One block for every episode of this day
          if (times) shown.innerHTML = `<path class="${n ? 'g' : 'w'}" transform="translate(6.500 161)" d="${letters(n ? kit.many(n,t('Eintrag','entry'),t('Einträge','entries')) : t('Sendepause','No programme'))}"/><path class="g" d="${Array.from({length:Math.min(n,24)},(_,i) => box(84+i*6,161,4.5,7)).join('')}"/>`
          find('.count').setAttribute('d',letters('P'+number))
          find('.clock').setAttribute('d',letters(stamp(now)))
        },
        done() { kit.play('find') }})
      kit.drag(find('.scrub'),(dx,dy) => { const way = Math.abs(dx)>Math.abs(dy) ? dx : -dy; if (way) rewind.push(Math.abs(way)*.5) })
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:page(100,t('JAHRESÜBERSICHT','THE YEAR AT A GLANCE'),'b','y',p => {
      p.raw('<g class="big"></g>').text(1,13.4,head.unit.toUpperCase(),24,'c',2).text(1,16,head.line+' '+kit.aside,24)
      kit.totals.slice(0,5).forEach(({value,label},i) => p.block(27,4+i*3.8,.5,3,['r','g','y','c','m'][i]).say(28.5,4+i*3.8,whole(value),'w',1,1.9).say(28.5,5.9+i*3.8,label,['r','g','y','c','m'][i],1,1.3))
      p.over(`<p class="unseen">${head.value}</p>`)
    }),
    start(el) {
      const text = String(head.value), group = el.querySelector('.big')
      open(el,100)
      roll(el,head.value,n => { group.innerHTML = giant(String(n).padStart(Math.max(2,text.length)),6,40,144,88,warm) })
    }
  },{
    id:'match', name:t('Der Fußballvergleich','The football match'),
    html:page(204,t('FUSSBALL','FOOTBALL'),'g','k',p => p.raw(mosaic(field,1,3.6))
      .raw(`<g>${[[14,5],[26,12],[33,4],[52,13],[60,5]].map(([x,y],i) => mosaic(['yy','yy','.y'.slice(i%2)+'.'],1+x/2,3.6+y/3)).join('')}${[[9,8],[22,3],[44,10],[56,8],[66,8]].map(([x,y]) => mosaic(['cc','cc','c.'],1+x/2,3.6+y/3)).join('')}</g><g class="ball">${mosaic(['ww','ww'],0,0)}</g><g class="goal">${`<path class="y" transform="translate(90 53) scale(2 2.4)" d="${letters(t('TOR!','GOAL'))}"/>`}</g>`)
      .say(1,9.9,t('DU','YOU'),'y',1,2).right(39,9.9,league,'c',1,2).raw('<g class="score"></g>')
      .text(1,18.5,matches>=season ? t(`So viele Spiele zu 90 Minuten passen in deine Zeit. Eine ganze Saison der Bundesliga hat nur ${season}.`,`This is how many 90-minute matches fit into your time. A whole Premier League season has only ${season}.`) :
        t(`So viele Spiele zu 90 Minuten passen in deine Zeit. Eine ganze Saison der Bundesliga hat ${season}.`,`This is how many 90-minute matches fit into your time. A whole Premier League season has ${season}.`),38).over(`<p class="unseen">${matches} : ${season}</p>`)),
    start(el) {
      const ball = el.querySelector('.ball'), goal = el.querySelector('.goal'), score = el.querySelector('.score'), digits = String(matches).length
      const passes = [[14,5],[33,4],[26,12],[52,13],[60,5],[74,8]]
      open(el,204)
      roll(el,matches,n => { score.innerHTML = giant(String(n).padStart(Math.max(digits,2)),digits>2 ? 6 : 40,121,digits>2 ? 100 : 66,58,['y','y','y','y','y','y','y'])+giant(':',112,121,16,58,['w','w','w','w','w','w','w'])+giant(String(season),134,121,100,58,['c','c','c','c','c','c','c']) },2600)
      const place = (x, y) => ball.setAttribute('transform',`translate(${6+x*3} ${(36+y*10/3).toFixed(1)})`)
      place(...passes[0])
      if (kit.still()) return
      kit.frame(el,time => {
        // Everything moves in blocks, also the ball.
        const at = time%4600/600, leg = Math.min(4,Math.floor(at)), part = Math.min(1,at-leg), [a,b] = [passes[leg],passes[leg+1]]
        place(Math.round(a[0]+(b[0]-a[0])*part),Math.round(a[1]+(b[1]-a[1])*part))
        goal.classList.toggle('on',at>5 && at*6%2<1.2)
      })
      kit.after(el,3000,() => kit.play(whistle))
    }
  },{
    id:'table', name:t('Die Tabelle','The table'),
    html:page(230,t('DIE TABELLE','THE TABLE'),'y','k',p => {
      p.right(39,1.6,t(`${total}. Spieltag`,`Match day ${total}`),'k').say(1,3.6,'Pl','c').say(4,3.6,list[0].manga && !f.series.length ? 'Manga' : t('Serie','Series'),'c').right(39,3.6,t('Stunden','Hours'),'c')
      const rows = list.slice(0,8)
      rows.forEach((part,i) => {
        const y = 5+i*2, color = !i ? 'y' : i===rows.length-1 && i>3 ? 'r' : i%2 ? 'w' : 'c'
        p.raw(`<g class="line" style="--i:${i}">`).say(1,y,String(i+1),color,1,2).say(4,y,cut(part.name,19),color,1,2).right(34,y,cut(kit.amount(part),11),'w',1,2).right(39,y,whole(Math.max(1,part.seconds/3600)),color,1,2).raw('</g>')
      })
      if (rows.length<6) p.raw(mosaic(cup,1,17-rows.length*.15,1.05)).text(12,17.6,t(`Meister ${f.year}: ${cut(list[0].name,24)}. Der Titel ist verdient.`,`Champion ${f.year}: ${cut(list[0].name,24)}. Well deserved.`),26,'g')
      else p.text(1,21.4,t(`Meister ${f.year}: ${cut(list[0].name,23)}`,`Champion ${f.year}: ${cut(list[0].name,22)}`),38,'g')
    }),
    start(el) { open(el,230) }
  },times && {
    id:'weather', name:t('Das Wetter in deinem Jahr','The weather in your year'),
    html:page(170,t('DAS WETTER IN DEINEM JAHR','THE WEATHER IN YOUR YEAR'),'c','k',p => {
      const most = times.months[times.strongest]
      times.months.forEach(({count},i) => {
        const x = 1+i%4*10, y = 4+Math.floor(i/4)*5, part = count/most.count
        p.raw(`<g class="line" style="--i:${i}">${mosaic(!count ? rain : part<.3 ? cloud : part<.62 ? fair : sun,x,y)}`).say(x+5.5,y+.3,kit.month(i,'short').replace('.','').slice(0,3).toUpperCase(),i===times.strongest ? 'y' : 'c',1,2).say(x+5.5,y+2.4,String(count),'w',1,1.35).raw('</g>')
      })
      p.text(1,19.3,t(`Ein Hoch namens ${cut(list[0].name,16)} brachte im ${kit.month(times.strongest)} ${kit.many(most.count,'Eintrag','Einträge')}. ${times.months.some(({count}) => !count) ? 'Wo es regnet, lief nichts.' : 'Regen gab es nicht.'}`,`A high called ${cut(list[0].name,16)} brought ${kit.many(most.count,'entry','entries')} in ${kit.month(times.strongest)}. ${times.months.some(({count}) => !count) ? 'Where it rains, nothing was on.' : 'There was no rain.'}`),38)
    }),
    start(el) { open(el,170) }
  },quiz && {
    id:'vote', name:t('Rate mal','Take a guess'),
    html:page(333,t('UMFRAGE','VOTE'),'m','w',p => {
      // The big question mark only stands where no answer reaches it.
      p.text(1,4,quiz.ask,38,'y',2).raw(quiz.options.every(({text}) => text.length<21) ? `<g class="choice">${giant('?',162,92,60,112,['m','m','m','m','m','m','m'])}</g>` : '')
      quiz.options.forEach(({text,note = '',bar = 0,right},i) => {
        const y = 8.6+i*4, lines = wrap(text,30).slice(0,3), [first,step,high] = [[.5,0,2],[.1,1.4,1.35],[0,1,1]][lines.length-1]
        p.block(1,y,4,3,vote[i]).say(2.5,y+.5,'ABC'[i],vote[i]==='r' ? 'w' : 'k',1,2)
        p.raw(`<path class="${vote[i]} result" style="--part:${Math.max(.06,bar || (right ? 1 : .3))}" d="${box(36,y*10,198,30)}"/><g class="choice">`)
        lines.forEach((line,n) => p.say(6.5,y+first+n*step,line,'w',1,high))
        p.raw(`</g><g class="after ${right ? 'yes' : ''}">`)
        lines.forEach((line,n) => p.say(6.5,y+first+n*step,line,'w',1,high))
        p.right(38,y+.5,note || (right ? t('RICHTIG','RIGHT') : ''),'w',1,2).raw('</g>')
        p.over(`<button data-option style="${p.place(1,y,38,3)}" aria-label="${escape(text)}"></button>`)
      })
      p.raw(`<g class="answer"><path class="c" transform="translate(6.500 206) scale(1 1.35)" d="${letters(t('Drück deine Farbe.','Press your colour.'))}"/></g>`).over('<p class="unseen" role="status"></p>')
    }),
    start(el) {
      open(el,333)
      kit.guess(el,quiz,right => { kit.play(press); el.querySelector('.answer').innerHTML = wrap(right ? quiz.yes : quiz.no,38).slice(0,2).map((line,i) => `<path class="${right ? 'g' : 'y'}" transform="translate(6.500 ${206+i*14}) scale(1 1.35)" d="${letters(line)}"/>`).join('') })
    }
  },best && {
    id:'tip', name:t('Beste Folge','Best episode'),
    html:page(301,t('TIPP DES JAHRES','PICK OF THE YEAR'),'r','w',p => {
      const from = `${best.name}, ${kit.place(best)}`, score = point(best.score), put = (x, y, w, h) => p.over(`<figure style="${p.place(x,y,w,h)}">${kit.photo(best,true)}<canvas width="80" height="60" aria-hidden="true"></canvas></figure><p class="unseen">${score}</p>`)
      if (upright) {
        put(1,3.8,38,9.6)
        wrap(name,26).slice(0,3).forEach((line,i) => p.say(1,13.8+i*1.5,line,'y',1,1.4))
        p.text(1,18.4,from,26,'c').raw(giant(score,168,140,66,54,fresh))
      } else {
        put(1,3.8,20,16)
        const lines = wrap(name,17), tall = lines.length>3 ? 1.45 : 2
        lines.slice(0,6).forEach((line,i) => p.say(22,3.8+i*tall,line,'y',1,tall>1.9 ? tall : 1.35))
        p.text(22,4.4+Math.min(6,lines.length)*tall,cut(from,34),17,'c').raw(giant(score,132,146,84,48,fresh))
      }
      p.key(1,20.6,20,'g',t('SCHARF STELLEN','SHARPEN'),'aria-pressed="false"','sharp').key(22,20.6,17,'b',best.manga ? t('NOCH MAL LESEN','READ AGAIN') : t('NOCH MAL SEHEN','WATCH AGAIN'),'','open')
    }),
    start(el) {
      const figure = el.querySelector('figure'), canvas = el.querySelector('canvas'), sharp = el.querySelector('.sharp')
      open(el,301)
      blocks(canvas,kit.picture(best),figure.querySelector('img').style.objectPosition)
      sharp.onclick = () => { const on = figure.classList.toggle('clear'); sharp.setAttribute('aria-pressed',on); kit.play(press) }
      el.querySelector('.open').onclick = () => kit.player.visit(best)
    }
  },{
    id:'stars', name:t('Dein Zuschauertyp','Your viewer type'),
    html:page(420,t('HOROSKOP','HOROSCOPE'),'m','w',p => {
      const size = Math.min(3,38/kind.name.length)
      p.say(1,4,t('Dein Sternzeichen:','Your star sign:'),'c').say(1,5.4,kind.name.toUpperCase(),'y',size,4.6).text(1,10.6,kind.text,38)
      const lines = [[t('Liebe','Love'),t(`${list[0].name} hält zu dir.`,`${list[0].name} stands by you.`)],
        f.fillers>4 ? [t('Vorsicht','Beware'),t(`Schon ${f.fillers} Filler geschaut.`,`${f.fillers} fillers already.`)] : [t('Gesundheit','Health'),t('Aufstehen nicht vergessen.','Do not forget to get up.')],
        [t('Glückszahl','Lucky number'),best ? point(best.score) : whole(f.hours)],[t('Aussichten','Outlook'),t(`${f.year+1} geht es weiter.`,`There is more to come in ${f.year+1}.`)]]
      lines.forEach(([label,text],i) => p.say(1,17+i*1.45,label,'g',1,1.35).say(13,17+i*1.45,cut(text,26),'w',1,1.35))
    }),
    start(el) { open(el,420) }
  },song(kit,page,open),{
    id:'end', name:t('Sendeschluss','Closedown'),
    html:page(899,t('SENDESCHLUSS','CLOSEDOWN'),'w','k',p => p.over(`<div class="keep" style="${p.place(1,4,17,14.5)}">${souvenir('teletext',f)}</div>`)
      .say(20,4.4,t('DAS WAR','THAT WAS'),'c',1,2).raw(giant(String(f.year),120,70,112,60,warm)).text(20,14,t('Die Balken im Fernseher zeigen, womit du dein Jahr verbracht hast.','The bars on the screen show what you spent your year with.'),19)
      .key(1,20.4,14,'r',t('INS REGAL','ON THE SHELF'),'data-end="keep"').key(16,20.4,11,'g',t('NOCH MAL','ONCE MORE'),'data-end="again"').key(28,20.4,11,'y',t('ANDERE','OTHERS'),'data-end="others"')),
    start(el) { open(el,899); kit.play(closedown) }
  }]
}

// A picture as a teletext editor would have built it: from blocks and in eight colours.
function blocks(canvas, src, position) {
  const img = new Image(), pen = canvas.getContext('2d',{willReadFrequently:true})
  img.src = src
  img.decode().then(() => {
    const shown = canvas.clientWidth/canvas.clientHeight || 1.4, width = canvas.width = shown>1.6 ? 120 : 80, height = canvas.height = Math.round(width/shown*1.15), size = Math.min(img.naturalWidth,img.naturalHeight*shown), high = size/shown
    pen.filter = 'saturate(1.5) contrast(1.15)'
    pen.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-high)*(parseFloat(position.split(' ')[1]) || 50)/100,size,high,0,0,width,height)
    const image = pen.getImageData(0,0,width,height), {data} = image, order = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
    for (let i=0; i<data.length; i+=4) {
      const limit = 88+order[i/4%width%4+Math.floor(i/4/width)%4*4]*5.6
      for (let c=0; c<3; c++) data[i+c] = data[i+c]>limit ? 255 : 0
    }
    pen.putImageData(image,0,0)
  }).catch(() => {})
}

// A new page is written over the old one, row by row.
const travel = ({to}) => [to.animate([{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:460,easing:'steps(23)',fill:'both'})]

export default {fonts:{Teletext:'teletext.woff2','Teletext Tall':'teletext-tall.woff2'}, scenes, travel}
