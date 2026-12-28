// Edition 1, the videotape: a recorder that was stopped on the last day of the year.
import { stripes } from './souvenirs.js'
import { motor, noise, clack, play } from '../sound.js'

const skip = (out, t) => { motor(out,t,.44,.2); noise(out,t+.03,.38,1300,4300,.06,{q:1.2,attack:.2}); clack(out,t+.46,.26,.8) }

const arrows = '<svg viewBox="0 0 30 20" aria-hidden="true"><path d="M14 0v20L0 10ZM29 0v20L15 10Z"/></svg>'
const triangle = '<svg viewBox="0 0 30 20" aria-hidden="true"><path d="M7 0v20L25 10Z"/></svg>'

// --- The song of the year: a television on a recorder, and the tape runs out of its slot ---

function song(kit) {
  const {t} = kit, font = '900 150px "Barlow Condensed"', look = {tape:'#2b1712', line:'#fff6e024', head:'#fff6e0', note:'#ffb52e', star:'#fff6e0', shade:'#00000030',
    inks:['#8fdcf7','#fc802f','#6fd6a4','#ffb52e','#ff7a62'], lanes:['#ff6a4f','#ffb52e','#6fd6a4','#8fdcf7']}
  // Everything hangs on the place where the tape begins. The television is a hundred units wide.
  const measure = ({W,cut,tall,middle}) => {
    const u = Math.min(W*(tall ? .43 : .27),cut*(tall ? .53 : .8))/100
    return {u, x:middle-50*u, y:cut-79*u, box:cut-13*u, side:tall ? [Math.min(82*u,W/2-17*u),W/2-18*u,20*u] : [84*u,114*u,9*u]}
  }
  return kit.tape({
    name:t('Das Lied zum Jahr','The song of the year'), look, font, short:.17,
    tall:[[.53,.49,.79,.43,.44,.5],[.45,.41,.83,.43,.46,.5]],
    html:`<h2>${t('Dein Jahr als Lied','Your year as a song')}</h2><p class="text">${t('Jeder Titel spielt mit eigener Band, das Finale gehört deiner Nummer eins. Jede Folge ist ein Ton: je besser deine Bewertung, desto höher.','Every title plays with its own band, and the finale belongs to your number one. Every episode is a note: the better your rating, the higher.')}</p>`,
    sign:({name,rank}) => kit.letters(name,{font, upper:true, slant:.12, fill:'#fff6e0', rank:String(rank), rankFill:'#ffb52e'}),
    // On top of the television, and beside it on the carpet
    spots(v) {
      const {u,y,side:[near,far,low]} = measure(v), {middle:x,cut} = v
      return [[x,y+u,33*u],[x+near,cut+3*u,29*u],[x-near,cut+3*u,29*u],[x+far,cut+low,33*u],[x-far,cut+low,33*u]]
    },
    back(pen, v) {
      const {W,H,cut} = v, {u,x,y,box} = measure(v), far = v.at(1,v.far)[2]
      v.box('#ffb52e',0,0,W,cut)
      // Stripes run along the wall behind the television and turn upwards.
      for (const [i,ink] of ['#fc802f','#ee402b','#cb2c19','#fff6e0'].entries()) {
        const r = (26+i*11)*u, turn = Math.min(x+126*u,W-70*u), low = y+78*u
        Object.assign(pen,{strokeStyle:ink,lineWidth:11.4*u})
        pen.beginPath()
        pen.moveTo(x+50*u,low-59*u+r)
        pen.arc(turn,low-59*u,r,Math.PI/2,0,true)
        pen.lineTo(turn+r,-9)
        pen.stroke()
      }
      v.box('#a81f10',0,cut,W,H-cut)
      v.box('#7d160a',0,cut,W,Math.max(2,1.2*u))
      // The shadows of the tape and of the recorder
      v.fill('#7d160a',-1.03,1.1,v.near,v.far)
      v.box('#7d160a',x-16*u,cut+1.2*u,132*u,3.4*u)
      v.box('#29262f',x-15*u,box,130*u,15*u,1.6*u)
      v.box('#4a4653',x-15*u,box,130*u,3.4*u,[1.6*u,1.6*u,0,0])
      v.box('#0c0a0d',v.middle-far-3*u,box+4.8*u,far*2+6*u,9*u,u)
      for (let i=0; i<4; i++) v.box(i ? '#d9d3c4' : '#ee402b',x+(-11+i*6.6)*u,box+7*u,5.4*u,3.4*u)
      // Wood around the picture, and a panel with two knobs
      v.box('#4b2114',x,y,100*u,66*u,5*u)
      v.box('#6b3320',x,y,100*u,62*u,5*u)
      v.box('#fff2cf',x+4*u,y+4*u,92*u,54*u,4*u)
      v.box('#120d10',x+6.5*u,y+6.5*u,66*u,49*u,7*u)
      for (const [at,turn] of [[15,.6],[31,-.5]]) {
        v.ball('#4b2114',x+84*u,y+at*u,6*u)
        pen.save()
        pen.translate(x+84*u,y+at*u)
        pen.rotate(turn)
        v.box('#fff2cf',-.8*u,-5.6*u,1.6*u,6*u)
        pen.restore()
      }
      for (let i=0; i<5; i++) v.box('#4b2114',x+77*u,y+(41+i*2.8)*u,14*u,1.3*u)
    },
    behind(pen, v) {
      const {u,x,y,box} = measure(v), {picture} = v.titles[v.act], [left,top,wide,high] = [x+8*u,y+8*u,63*u,46*u], part = picture.height*wide/high, snow = 1-v.since/420
      pen.save()
      pen.beginPath()
      pen.roundRect(left,top,wide,high,6*u)
      pen.clip()
      pen.drawImage(picture,(picture.width-part)/2,0,part,picture.height,left,top,wide,high)
      // While the channel changes there is only snow.
      if (snow>0) {
        pen.globalAlpha = Math.min(1,snow*1.6)
        v.box('#3a3440',left,top,wide,high)
        for (let i=0; i<190; i++) v.box(i%3 ? '#fffef2' : '#120d10',left+(Math.random()*1.1-.1)*wide,top+Math.random()*high,(1+Math.random()*9)*u,1.1*u)
      }
      pen.globalAlpha = .16
      for (let at=0; at<high; at+=1.5*u) v.box('#000',left,top+at,wide,.6*u)
      pen.globalAlpha = .06+.14*v.beat
      v.box('#fff6e0',left,top,wide,high)
      pen.restore()
      // The counter shows the place in your year.
      const {d,width} = kit.pixels(String(v.titles.length-v.act)), size = .8*u
      pen.save()
      pen.translate(x+107*u-width*size/2,box+6.2*u)
      pen.scale(size,size)
      pen.fillStyle = '#ff6a4f'
      pen.fill(new Path2D(d))
      pen.restore()
    },
    tape(pen, v) {
      v.fill(look.tape,-1,1,v.near,v.far)
      for (const x of [-1,.965]) v.fill('#4d2c22',x,x+.035,v.near,v.far)
      // Light slides over the tape.
      v.rows(4.5,d => {
        if (d>v.near && d+2.6<v.far) v.shape('#ffffff0b',[v.at(-.96,d),v.at(.96,d+1.7),v.at(.96,d+2.6),v.at(-.96,d+.9)])
      },v.near-1)
    }
  })
}

function scenes(kit) {
  const {f,t,osd,escape,point,whole,head,upright} = kit, {list,top,best,times} = f
  const quiz = kit.ask('score','amount'), short = date => date.toLocaleDateString('de-DE',{day:'numeric',month:'short',year:'numeric'}).replace(/(\d{4})$/,'$1').toUpperCase().replace(/\.(?= \d{4})/,'')

  // An E-180 holds three hours and is 25 millimetres thick.
  const tapes = Math.max(1,Math.round(f.seconds/10800)), high = tapes*.025
  // The pile counts up in the unit it ends in.
  const [unit,pileOf] = high<1 ? ['cm',count => whole(count*2.5)] : ['m',count => point(count*.025,2)]
  const reach = high<.5 ? t('Das passt noch in eine Umzugskiste.','That still fits into a moving box.') : high<.8 ? t('Der Stapel reicht dir bis übers Knie.','The pile comes up past your knees.') : high<1.2 ? t('Der Stapel reicht dir bis zur Hüfte.','The pile comes up to your hips.') :
    high<1.9 ? t('Der Stapel sieht dir direkt in die Augen.','The pile looks you straight in the eye.') : high<2.5 ? t('Höher als jede Tür in deiner Wohnung.','Taller than any door in your home.') :
    high<5 ? t('Er geht glatt durch die Zimmerdecke.','It goes right through the ceiling.') : high<9 ? t('Er geht glatt durch zwei Zimmerdecken.','It goes right through two ceilings.') :
    t('Er überragt jedes Einfamilienhaus.','It towers over any family home.')
  const price = Math.round(tapes*50/10**Math.floor(Math.log10(tapes*50)-1))*10**Math.floor(Math.log10(tapes*50)-1)

  // All lengths are centimetres, apart from the ones the window gives in pixels. The figure
  // stands beside the words, on an upright window below them. A tall pile grows past both.
  function tower(el) {
    const inks = ['#0b5cc0','#eb3b19','#ffb52e','#9c1230','#1f8f6b','#6a3fa8'], {clientWidth:w,clientHeight:h} = kit.player.stage, words = el.querySelector('.left')
    const {paddingTop,paddingBottom} = getComputedStyle(el), ground = parseFloat(paddingBottom)*.88, rim = words.offsetLeft+words.offsetWidth, starts = words.offsetTop+words.firstChild.offsetTop, ends = words.offsetTop+words.offsetHeight
    let view = Math.max(230,high*110), k, left, wide, pixels, small, room
    const measure = () => {
      k = view/640
      left = Math.max(128,190*k+40)
      wide = left+view*.7-190*k
      pixels = Math.min(w*(upright ? 1 : .56)/wide,(h-ground)/view)
      small = Math.max(12.5*k,14/pixels)
      room = view*.7-218*k-20-8/pixels
    }
    for (measure(); upright && view<2000 && ((190+28*k)*pixels>h-ground-ends || room<small*9.5); measure()) view *= 1.03
    const shown = list.slice(0,6), all = shown.reduce((sum,part) => sum+part.seconds,0)
    let level = 0
    const piles = [], marks = []
    shown.forEach((part,i) => {
      const amount = i===shown.length-1 ? tapes-level : Math.min(tapes-level,Math.round(part.seconds/all*tapes)), from = level
      for (let n=0; n<amount; n++, level++) {
        const lean = Math.sin(level*.9)*1.1+Math.sin(level*2.7)*.8
        piles.push(`<path transform="translate(${lean.toFixed(1)} ${(-2.5*(level+1)).toFixed(1)})" d="M-9.350 0h18.700v2.350h-18.700z" fill="${inks[i]}"/>`)
      }
      if (amount>0) marks.push({at:-2.5*(from+amount/2),name:part.name,amount})
    })
    // The labels of small parts move apart. All of them stay between the ground and the cross.
    marks.forEach((mark,i) => { mark.y = Math.min(mark.at,i ? marks[i-1].y-40*k : -20*k) })
    marks.reduceRight((least,mark) => (mark.y = Math.max(mark.y,least))+40*k,parseFloat(paddingTop)/pixels-view+small)
    // A ceiling at the height of the words begins behind them.
    const line = y => {
      const at = h-ground-y*pixels, beside = at>starts-14 && at<ends+14, from = Math.max(-150*k-60,beside ? (rim+14-w)/pixels+wide-left : -Infinity)
      return y<high*100+(beside ? 0 : 60) && from<-12 ? `<path d="M${from} ${-y}H34"/>` : ''
    }
    const svg = el.querySelector('.tower')
    svg.setAttribute('viewBox',`${-left} ${-view} ${wide} ${view+ground/pixels}`)
    svg.setAttribute('aria-label',marks.map(({name,amount}) => amount+' '+name).join(', '))
    svg.innerHTML = `<path d="M${-w/pixels} 0H${w/pixels}V${h/pixels}H${-w/pixels}Z" fill="#3f7383"/>
      <g stroke="#071535" stroke-width="${1.6*k}" stroke-dasharray="${7*k} ${6*k}" opacity=".55">${line(250)}${line(500)}</g>
      <g class="body" fill="#071535" stroke="#071535" stroke-linecap="round"><circle cx="-92" cy="-163" r="11.500" stroke="none"/><path d="M-92-134v38" stroke-width="27"/><path d="M-99-92v86M-85-92v86" stroke-width="12.500"/><path d="M-109-137l-5 48M-75-137l5 48" stroke-width="8.500"/></g>
      <text x="-92" y="${-180-6*k}" text-anchor="middle" font-size="${Math.max(14.5*k,small)}">${point(1.75,2)} m</text>
      <g class="pile"><rect x="-22" y="${-high*100-4}" width="44" height="${high*100+4}" fill="#0000"/>${piles.join('')}</g>
      ${marks.map(({at,y,name,amount}) => `<path d="M14 ${at}L${20+14*k} ${y}h${8*k}" fill="none" stroke="#071535" stroke-width="${1.3*k}"/><text class="name" x="${20+28*k}" y="${y-3*k}" font-size="${small}">${escape(name)}</text><text class="amount" x="${20+28*k}" y="${y+17*k}" font-size="${22*k}">${amount}</text>`).join('')}`
    for (const label of svg.querySelectorAll('.name')) {
      const name = label.textContent, fits = () => label.textContent.length<25 && label.getComputedTextLength()<=room
      for (let n = Math.min(24,name.length); n>5 && !fits(); n--) label.textContent = name.slice(0,n-1).replace(/\s\S{0,4}$/,'').replace(/[\s:,.-]+$/,'')+'…'
    }
  }

  const teeth = 30, edge = Array.from({length:teeth*2},(_,i) => {
    const angle = i*Math.PI/teeth, far = i%2 ? 178 : 196
    return `${(Math.cos(angle)*far).toFixed(1)} ${(Math.sin(angle)*far).toFixed(1)}`
  }).join('L')
  const kind = kit.kind, half = kind.name.length>9 && !kind.name.includes(' ') ? kind.name.search(/(?<=.{4})(strecke|eule|schicht|läufer|ratte|richter|gerade|bleiber|worm|thoner)/i) : kind.name.indexOf(' ')
  const words = half>0 ? [kind.name.slice(0,half),kind.name.slice(half).trim()] : [kind.name]
  const sticker = `<svg class="sticker" viewBox="-200 -200 400 400" role="img" aria-label="${escape(kind.name)}">
    <defs><path id="ring" d="M0-138a138 138 0 1 1-.1 0"/></defs>
    <path d="M${edge}Z" fill="#ffc62f"/><circle r="163" fill="none" stroke="#2b1108" stroke-width="4"/><circle r="112" fill="#e93924"/>
    <text class="round"><textPath href="#ring" textLength="856">${t('ZUSCHAUERTYP','VIEWER TYPE')} ${f.year}  ///  KASSETTO VIDEO  ///</textPath></text>
    <g transform="skewX(-8)">${words.map((word,i) => { const size = Math.min(78,330/word.length); return `<text y="${words.length>1 ? i ? 58 : 2 : 24}" font-size="${size}" fill="${i ? '#ffc62f' : '#fff6e0'}">${escape(word.toUpperCase())}</text>` }).join('')}</g>
    <path d="M-52-62h104M-40-74h80" stroke="#fff6e0" stroke-width="6"/></svg>`
  const row = (left, right) => `<li><span>${escape(left)}</span><b>${right}</b></li>`
  const long = seconds => Math.floor(seconds/3600)+':'+String(Math.floor(seconds%3600/60)).padStart(2,'0')
  const film = [top,...list.slice(1,5)]
  while (film.length<5) film.push(film[film.length%Math.max(1,Math.min(list.length,3))])

  return [{
    id:'start', name:t('Zurückspulen','Rewind'),
    html:`<div class="reel">${[...film,film[0]].map(item => kit.photo(item)).join('')}</div><i class="track"></i>
      <div class="screen" aria-hidden="true"><span class="state"></span><span class="date"></span></div>
      <div class="low"><h1><span>${t('Dein Jahr','Your year')}</span>${f.year}</h1>
        <div class="line"><button class="key wide" autofocus>${arrows}<span>${t('Zurückspulen','Rewind')}</span></button>
        <p class="text">${t('Bitte zurückspulen bis zum 1. Januar. Wer die Taste hält, spult schneller.','Please rewind to January 1. Hold the key to go faster.')}</p></div></div>`,
    start(el) {
      const reel = el.querySelector('.reel'), key = el.querySelector('.key'), state = text => { el.querySelector('.state').innerHTML = osd(text) }
      let shown
      state('‖ PAUSE')
      kit.rewinder({button:key,
        draw(at,date) {
          const text = short(date)
          if (text!==shown) el.querySelector('.date').innerHTML = osd(shown = text)
          reel.style.transform = `translateX(${-(5-at*5)*100/6}%)`
          key.style.setProperty('--way',at)
          if (at && !el.classList.contains('runs')) { el.classList.add('runs'); state(t('◀◀ ZURÜCK','◀◀ REW')); kit.play('rewind') }
        },
        done() { el.classList.remove('runs'); state('▶ PLAY'); key.querySelector('span').textContent = t('Film ab','Play'); el.querySelector('.text').textContent = t('Danke! Film ab.','Thank you! Here we go.') }})
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`<svg class="wheel" viewBox="0 0 600 600" aria-hidden="true"><circle cx="300" cy="300" r="296" fill="#a81f10"/><g class="turning"><g class="coil">
        ${Array.from({length:24},(_,i) => `<circle cx="300" cy="300" r="${276-i*7.6}" fill="none" stroke="${i%2 ? '#33161a' : '#3f1d20'}" stroke-width="7.700"/>`).join('')}</g>
        <circle class="middle" cx="300" cy="300" r="92" fill="#fff2cf"/><circle cx="300" cy="300" r="52" fill="#a81f10"/>
        <path d="M300 236v30M300 334v30M236 300h30M334 300h30M254.700 254.700l21 21M324 324l21 21M254.700 345.300l21-21M324 276l21-21" stroke="#fff2cf" stroke-width="17"/></g></svg>
      <div class="low"><strong class="huge" style="--wide:${[...whole(head.value)].reduce((sum,sign) => sum+(/\d/.test(sign) ? .475 : .19),0).toFixed(3)}">${whole(head.value)}</strong><h2>${head.unit}</h2><p class="text">${head.line} ${kit.aside}</p>
        <dl>${kit.totals.slice(0,5).map(({value,label}) => `<div><dt>${label}</dt><dd>${whole(value)}</dd></div>`).join('')}</dl></div>`,
    start(el) { kit.count(el.querySelector('.huge'),head.value,{time:2300}) }
  },{
    id:'stack', name:t('Der Turm','The tower'),
    html:`<div class="left"><strong class="huge" style="--letters:${pileOf(tapes).length+unit.length+1}"><span>${pileOf(tapes)}</span> ${unit}</strong><h2>${kit.many(tapes,t('Kassette','tape'),t('Kassetten','tapes'))}</h2>
        <p class="text">${t('So hoch wäre dein Stapel, wenn du alles auf VHS aufgenommen hättest.','This is how high your pile would be if you had recorded everything on VHS.')} ${reach}</p>
        <p class="text quiet">${t(`Ende der Siebziger hätten dich die leeren Kassetten rund ${whole(price)} Mark gekostet.`,`In the late seventies, the blank tapes alone would have cost you about ${whole(price)} marks.`)}</p></div><svg class="tower" preserveAspectRatio="xMaxYMax meet" role="img"></svg>`,
    start(el) {
      tower(el)
      const pile = el.querySelector('.pile'), all = [...pile.querySelectorAll('path')], label = el.querySelector('.huge span')
      pile.onclick = () => { pile.classList.remove('shakes'); void pile.getBoundingClientRect(); pile.classList.add('shakes'); kit.play('hop') }
      if (kit.still()) return
      for (const tape of all) tape.style.visibility = 'hidden'
      let ready = 0
      kit.frame(el,time => {
        const part = Math.min(1,time/2600), next = Math.round((1-(1-part)**3)*all.length)
        while (ready<next) all[ready++].style.visibility = ''
        label.textContent = pileOf(ready)
        return part<1
      })
    }
  },times && {
    id:'months', name:t('Deine Monate','Your months'),
    html:`<h2>${t(`Im ${kit.month(times.strongest)} lief das Band heiß`,`In ${kit.month(times.strongest)} the tape ran hot`)}</h2>
      <ol class="spines">${times.months.map(({seconds},i) => `<li class="${i===times.strongest ? 'most' : ''}" style="--high:${(seconds/times.months[times.strongest].seconds).toFixed(3)}"><b>${Math.round(seconds/3600)}</b><i><span>${kit.month(i)}</span></i></li>`).join('')}</ol>
      <p class="text">${times.night ? t(`Deine längste Nacht: ${kit.episodes(times.night.count)} am ${kit.day(times.night.start)}, bis ${kit.clock(times.night.end)} Uhr.`,`Your longest night: ${kit.episodes(times.night.count)} on ${kit.day(times.night.start)}, until ${kit.clock(times.night.end)}.`) : t('Stunden pro Monat','Hours per month')}</p>`,
    start(el) { kit.row(el.querySelectorAll('.spines i'),[{transform:'translateY(105%)'},{transform:'none'}],{gap:60,duration:650}) }
  },quiz && {
    id:'guess', name:t('Rate mal','Take a guess'),
    html:`<h2>${quiz.ask}</h2><ul>${quiz.options.map(({text,note = '',bar}) => `<li><button data-option><span class="face" style="--long:${text.length}"><b data-fit>${escape(text)}</b></span><span class="tally">${note}</span>${bar ? `<i style="--bar:${Math.min(1,bar)}"></i>` : ''}</button></li>`).join('')}</ul>
      <p class="text" role="status">${t('Tipp auf eine Hülle. Erst raten, dann schauen.','Tap a case. Guess first, then look.')}</p>`,
    start(el) {
      // Series are shown with their own tape or book, everything else on a blank one.
      el.querySelectorAll('.face').forEach((face,i) => {
        const {item} = quiz.options[i]
        if (!item || item.n) return face.classList.add('blank')
        const tape = kit.box(item)
        tape.tabIndex = -1
        tape.inert = true
        face.replaceChildren(tape)
        face.insertAdjacentHTML('beforeend',`<span class="unseen">${escape(item.name)}</span>`)
      })
      kit.guess(el,quiz)
    }
  },best && {
    id:'best', name:t('Beste Folge','Best episode'),
    html:`${kit.photo(best,true)}<div class="screen" aria-hidden="true"><span>${osd('▶ PLAY')}</span><span>${osd(kit.place(best))}</span></div>
      <div class="low"><strong class="huge">${point(best.score)}</strong><h2 data-fit>${escape(kit.title(best))}</h2>
        <p class="text">${t(best.manga ? 'Dein bestes Kapitel des Jahres.' : 'Deine beste Folge des Jahres.',best.manga ? 'Your best chapter of the year.' : 'Your best episode of the year.')} ${escape([best.name,best.arc && kit.titleOf(best.arc)].filter(Boolean).join(', '))}.</p>
        <button class="key wide open">${triangle}<span>${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</span></button></div>`,
    start(el) { el.querySelector('.open').onclick = () => kit.player.visit(best) }
  },{
    id:'kind', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`${sticker}<div><h2>${t('Zuschauertyp:','Viewer type:')} ${escape(kind.name)}</h2><p class="text">${kind.text}</p></div>`,
    start(el) { kit.after(el,260,() => kit.play('stick')) }
  },{
    id:'till', name:t('Dein Jahresbon','Your receipt'),
    html:`<div class="left"><h2>${t('Dein Jahresbon','Your receipt')}</h2><p class="text">${t('Das ganze Jahr auf einem Zettel.','The whole year on one slip.')}</p>
        <button class="key wide print">${t('Noch einmal drucken','Print it again')}</button></div>
      <div class="printer"><div class="slot"></div><div class="path"><div class="paper">
        <div class="brand"><span>Kassetto</span><i></i></div><p><span>${t('Jahresbon','Receipt')}</span><span>${f.year}</span></p>
        <ul>${list.slice(0,6).map(part => row(part.name,part.manga && f.series.length ? part.count : long(part.seconds))).join('')}</ul>
        <p class="sum"><span>${t('Summe','Total')}</span><span>${long(f.seconds)} ${t('Std.','h')}</span></p>
        <ul>${[...kit.totals.slice(0,4).map(({value,label}) => [label,whole(value)]),best && [t('Beste Note','Best score'),point(best.score)],f.average && [t('Schnitt','Average'),point(f.average)]].filter(Boolean).map(pair => row(...pair)).join('')}</ul>
        <svg viewBox="0 0 240 34" preserveAspectRatio="none" aria-hidden="true">${kit.barcode(String(f.year)+String(Math.min(9999,f.hours)).padStart(4,'0'),240,34)}</svg>
        <p class="thanks">${t('Bitte zurückspulen. Danke!','Please rewind. Thank you!')}</p></div></div></div>`,
    start(el) {
      const printer = el.querySelector('.printer'), print = () => {
        printer.classList.remove('prints')
        void printer.offsetWidth
        printer.classList.add('prints')
        kit.play('print')
        kit.after(el,1150,() => kit.play('print'))
      }
      el.querySelector('.print').onclick = print
      print()
    }
  },song(kit),{
    id:'end', name:t('Deine Jahreskassette','Your tape of the year'),
    html:`<div class="left"><h2>${t('Dein Jahr als Kassette','Your year as a tape')}</h2>
        <p class="text">${t('Jeder Streifen ist eine Serie. Je breiter, desto länger hast du sie geschaut. Dreh die Hülle ruhig um.','Every stripe is a series. The wider it is, the longer you watched it. Go ahead and turn the case around.')}</p>${kit.ending}</div>
      <div class="board"></div><div class="years"><div class="case"></div><div class="place" aria-hidden="true">${f.year+1}</div></div>`,
    start(el) {
      // The tape of a series, printed with the stripes of your year
      const tape = window.createTape('onepiece',1,1,0,'')
      tape.className = 'kt-tape kt-member'
      tape.setAttribute('aria-label',t(`Jahreskassette ${f.year}, zum Umdrehen antippen`,`Tape of ${f.year}, tap to turn it around`))
      const find = selector => tape.querySelector(selector)
      find('.kt-art').outerHTML = `<svg class="kt-art" viewBox="0 0 300 500" preserveAspectRatio="none">${stripes(f)}</svg>`
      find('.kt-title').textContent = f.year
      find('.kt-front>.kt-kana').remove()
      for (const label of tape.querySelectorAll('.kt-label')) label.lastChild.textContent = t('JAHRESBAND','YEARBOOK')
      find('.kt-footer i').textContent = 'E-180'
      find('.kt-footer em').textContent = t('DEIN JAHR','YOUR YEAR')
      const back = find('.kt-back')
      back.querySelector('strong').textContent = t('Dein','Your')+' '+f.year
      for (const node of back.childNodes) if (node.nodeType===3 && node.textContent.trim()) node.textContent = t('GESEHENE STUNDEN','HOURS WATCHED')
      back.querySelector(':scope>b').textContent = long(f.seconds)
      back.querySelector('.kt-meta').textContent = kit.amount(top.manga ? {manga:true,count:f.chapters} : {count:f.episodes}).toUpperCase()
      for (const spine of tape.querySelectorAll('.kt-spine')) { spine.querySelector('strong').textContent = f.year; spine.lastChild.textContent = ' KV' }
      tape.style.setProperty('--kt-watched','100%')
      el.querySelector('.case').append(tape)
      kit.turnable(tape,tape.querySelector('.kt-case'),() => tape.spin(1))
      kit.foil(tape)
    }
  }]
}

// The tape jumps: the picture loses its hold and rolls through, and with it the bar of noise
// that otherwise hides between two pictures. On the way back it rolls the other way.
function travel({from, to, ahead, stage}) {
  const bar = document.createElement('i'), way = ahead ? -1 : 1, height = 14, all = 100+height
  bar.className = 'gap'
  stage.append(bar)
  play(skip)
  const roll = (el, start) => {
    const at = part => ({transform:`translateY(${start+way*part*all}cqh)`})
    return el.animate([at(0),{...at(-.015),offset:.1,easing:'cubic-bezier(.6,0,.35,1)'},{...at(1.025),offset:.78,easing:'ease-out'},at(1)],{duration:640,fill:'both'})
  }
  const moves = [roll(from,0),roll(to,-way*all),roll(bar,ahead ? 100 : -height)], gone = () => bar.remove()
  moves[2].finished.then(gone,gone)
  return moves
}

export default {scenes, travel}
