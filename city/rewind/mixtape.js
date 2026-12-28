// Edition 2, the mixtape: squared paper, a felt pen and a pencil that winds the tape back.
import { compact, reel, hub } from './souvenirs.js'
import { tone, noise, clack, sheet, play } from '../sound.js'

const ratchet = (out, t, pitch = 1) => { noise(out,t,.018,3100*pitch,2300*pitch,.16,{q:3}); clack(out,t,.05,1.7) }
const scribble = (out, t) => { for (let i=0; i<5; i++) noise(out,t+i*.07,.06,2400+i%2*900,1800,.05,{q:.8,attack:.02}) }
const lay = (out, t) => { sheet(out,t,.36,.09); clack(out,t+.4,.05,1.4) }
const hiss = (out, t) => { noise(out,t,1.4,5200,6400,.03,{type:'highpass',attack:.2}); clack(out,t,.4,.8); tone(out,t+.02,.1,120,70,.2) }

// --- The song of the year: a staff out of a cassette, drawn by hand on squared paper ---

function song(kit) {
  const {t,f} = kit, font = '400 150px "Gochi Hand"', dark = '#24304a', look = {tape:'#fffdf3', note:'#2447a8', star:'#ffcf3a', shade:'#24304a1f',
    inks:['#2447a8','#d3301f','#1d8a52','#e98a12','#7a3fa8'], lanes:['#d3301f','#f5b921','#1d8a52','#2447a8']}
  const parts = f.list.slice(0,5), sum = parts.reduce((all,{seconds}) => all+seconds,0), threads = new Path2D('M34 210V40M366 210V40M34 210q3 26 60 26h212q57 0 60-26')
  // No line runs quite straight, and a few times a second everything is drawn once more.
  let round = 0
  const shake = seed => { const value = Math.sin(seed*12.9898+round*78.233)*43758.5453; return value-Math.floor(value)-.5 }
  function stroke(pen, points, seed, color, wide, fill) {
    pen.beginPath()
    points.forEach(([x,y],i) => pen.lineTo(x+shake(seed+i)*wide*.8,y+shake(seed+i+40)*wide*.8))
    if (fill) {
      pen.closePath()
      pen.fillStyle = fill
      pen.fill()
    }
    Object.assign(pen,{strokeStyle:color,lineWidth:wide,lineJoin:'round',lineCap:'round'})
    pen.stroke()
  }
  // A line along the tape gets thinner far away.
  function along(v, x, color, wide, seed) {
    const sides = [[],[]]
    for (let i=0; i<=14; i++) {
      const [X,Y,s] = v.at(x+shake(seed+i)*.012,v.seek(v.cut+(v.H*1.03-v.cut)*(i/14)**1.5)), half = Math.max(.6,s*wide*(.5+shake(seed+i+30)*.16))
      sides[0].push([X-half,Y])
      sides[1].unshift([X+half,Y])
    }
    v.shape(color,sides.flat())
  }
  // Round things that lie on the tape, or that lean towards you like the head of a note
  const oval = (v, x, d, r, up, lean = 0) => {
    const [X,Y,s] = v.at(x,d,up), tall = Math.max(r*s*.62*lean,Math.abs(v.at(x,Math.max(v.near,d-r))[1]-v.at(x,d+r)[1])*.56), [cos,sin] = [Math.cos(-.4*lean),Math.sin(-.4*lean)]
    return Array.from({length:17},(_,i) => { const [a,b] = [Math.cos(i*Math.PI/8)*r*s,Math.sin(i*Math.PI/8)*tall]; return [X+a*cos-b*sin,Y+a*sin+b*cos] })
  }
  const star = (v, x, d, r, up) => {
    const [X,Y,s] = v.at(x,d,up)
    return Array.from({length:11},(_,i) => { const far = (i%2 ? .46 : 1)*r*s, angle = i*Math.PI/5-Math.PI/2; return [X+Math.cos(angle)*far,Y+Math.sin(angle)*far*.8] })
  }
  const measure = ({W,cut,tall,middle}) => {
    const k = Math.min(W*(tall ? .47 : .285),cut*(tall ? .62 : .86))/400
    return {k, x:middle, y:cut-252*k, side:tall ? [Math.min(255*k,W/2-62*k),W/2-60*k,84*k] : [272*k,392*k,16*k]}
  }
  return kit.tape({
    name:t('Das Lied zum Jahr','The song of the year'), look, font, short:.12, long:2.1,
    tall:[[.53,.49,.79,.43,.44,.5],[.45,.41,.83,.43,.46,.5]],
    html:`<h2>${t('Das Lied zum Jahr','The song of the year')}</h2><p class="text">${t('Jede Folge ist eine Note: je besser deine Bewertung, desto höher. Jeder Titel hat seine eigene Band, und am Ende spielt deine Nummer eins.','Every episode is a note: the better your rating, the higher. Every title has its own band, and your number one plays last.')}</p>`,
    sign:({name,rank}) => kit.letters(name,{font, fill:'#2447a8', rank:rank+'.', rankFill:'#d3301f', most:16}),
    develop(title) { title.thing = kit.edge(title.thing,9) },
    spots(v) {
      const {k,x,y,side:[near,far,low]} = measure(v)
      return [[x-20*k,y+10*k,122*k],[x+near,v.cut+4*k,112*k],[x-near,v.cut+4*k,112*k],[x+far,v.cut+low,122*k],[x-far,v.cut+low,122*k]]
    },
    // Things somebody drew while listening
    back(pen, v) {
      round = 0
      const {W,H,cut,tall} = v, faint = '#24304a4d', low = tall ? .37 : W<H*1.55 ? .4 : .21, place = (x, y, draw) => { pen.save(); pen.translate(W*x,cut+(H-cut)*y); pen.scale(H/(tall ? 1300 : 900),H/(tall ? 1300 : 900)); draw(); pen.restore() }
      place(tall ? .06 : .1,low,() => stroke(pen,Array.from({length:46},(_,i) => [Math.cos(i*.42)*i*.9,Math.sin(i*.42)*i*.9]),3,faint,3))
      place(tall ? .925 : .91,low,() => { for (let i=0; i<3; i++) stroke(pen,Array.from({length:11},(_,n) => { const far = (n%2 ? 9 : 21)*(1-i*.2), angle = n*Math.PI/5-Math.PI/2+i; return [(i-1)*46+Math.cos(angle)*far,i%2*26+Math.sin(angle)*far] }),i*9,faint,3) })
      if (!tall) place(.93,low+.2,() => stroke(pen,Array.from({length:31},(_,i) => [i*5-75,Math.sin(i*1.05)*13]),70,faint,3))
      if (!tall) place(.045,low+.24,() => { for (const side of [-1,1]) stroke(pen,Array.from({length:14},(_,i) => { const at = i/13*Math.PI; return [side*24*Math.sin(at)**3,-(20*Math.cos(at)-7*Math.cos(2*at)-3*Math.cos(3*at)-Math.cos(4*at))] }),side*20,faint,3) })
    },
    behind(pen, v) {
      if (!kit.still()) round = Math.floor(v.time*5)%5
      const {k,x,y} = measure(v), way = Math.min(1,v.now/v.end), title = v.titles[v.act], packs = [[115,1-way],[285,way]]
      pen.save()
      pen.translate(x-200*k,y)
      pen.scale(k,k)
      v.box('#24304a2e',10,12,396,250,15)
      v.box('#d9e6ef',2,2,396,250,15)
      for (const [at,part] of packs) v.ball('#4a2a20',at,122,Math.sqrt(46*46+part*(92*92-46*46)))
      Object.assign(pen,{strokeStyle:'#4a2a20',lineWidth:3})
      pen.stroke(threads)
      v.shape('#c3d5e1',[[84,252],[96,202],[304,202],[316,252]])
      stroke(pen,[[84,252],[96,202],[304,202],[316,252]],5,'#22303f',4)
      for (const at of [132,268]) v.ball('#22303f',at,229,7)
      for (const at of [170,216]) v.box('#22303f',at,222,14,14)
      v.box('#fffdf3',26,16,348,60,[8,8,0,0])
      v.box('#fffdf3',26,176,348,22,[0,0,8,8])
      let from = 26
      parts.forEach(({seconds},i) => {
        v.box(look.inks[i],from,176,seconds/sum*348+.4,11)
        from += seconds/sum*348
      })
      stroke(pen,[[42,63],[200,62],[358,63]],8,'#9fb7c6',1.6)
      // Whoever plays has the name on the label.
      Object.assign(pen,{fillStyle:'#2447a8',font:'400 38px "Gochi Hand"',textBaseline:'alphabetic'})
      const wide = pen.measureText(title.name).width
      if (wide>306) pen.font = `400 ${Math.floor(38*306/wide)}px "Gochi Hand"`
      pen.fillText(title.name,46,56)
      for (const [at] of packs) {
        v.ball('#f7f3e6',at,122,26)
        v.ball('#3c4a5c',at,122,19)
        pen.save()
        pen.translate(at,122)
        pen.rotate(v.run*-1.1)
        for (let i=0; i<6; i++) {
          pen.rotate(Math.PI/3)
          v.box('#f7f3e6',-4,-19,8,8)
        }
        pen.restore()
      }
      for (const [at,to] of [[17,17],[383,17],[17,237],[383,237]]) v.ball('#22303f',at,to,5.5)
      stroke(pen,[[15,2],[385,2],[397,14],[397,240],[386,252],[14,252],[3,240],[3,14],[15,2]],11,'#22303f',4.5)
      pen.restore()
    },
    // Five lines and four spaces, that is also enough for four fingers.
    tape(pen, v) {
      v.fill(look.tape,-1,1,v.near,v.far)
      for (const x of [-1,1]) along(v,x,'#4a2a20',.028,x*30)
      // They step back as long as there are words to read.
      for (let i=0; i<5; i++) along(v,-.88+i*.44,kit.blend(look.tape,dark,.16+.84*v.words),.011,i*17)
    },
    lay(pen, v, {image,wide,from,to}) {
      v.fill('#ffe57a',-wide/2-.05,wide/2+.05,from,to)
      v.print(image,-wide/2,wide/2,from,to)
    },
    line(pen, v, {d,bar}) {
      if (bar) stroke(pen,[-.88,-.3,.3,.88].map(x => v.at(x,d)),Math.round((v.run+d)*7),kit.blend(look.tape,dark,.16+.84*v.words),Math.max(1,v.at(0,d)[2]*.009))
    },
    note(pen, v, {x,from,to,ink,star:gold,lit,gone,hot,soft}) {
      const seed = Math.round((v.run+from)*9)+x*50, up = hot*.16, [X,Y,s] = v.at(x,from,.03+up), wide = Math.max(1.2,s*.016), r = gold ? .17 : .1, fill = gone ? kit.blend(ink,look.tape,.6) : soft ? kit.blend(ink,look.tape,.35) : ink
      // How long it lasts was marked with a highlighter.
      if (to-from>.3) v.fill(kit.blend(ink,look.tape,gone ? .82 : lit ? .3 : .6),x-.065,x+.065,from,to)
      if (from<v.near+.1) return
      if (gold) return stroke(pen,star(v,x,from,r*(1+hot*.4),.1+up),seed,dark,wide*1.2,gone ? '#f6e6b0' : look.star)
      const pencil = gone ? kit.blend(dark,look.tape,.6) : dark
      stroke(pen,[[X+r*s*.86,Y-r*s*.3],[X+r*s*.9,Y-s*.36],[X+r*s*1.55,Y-s*.25],[X+r*s*1.5,Y-s*.15]],seed+5,pencil,wide*1.2)
      stroke(pen,oval(v,x,from,r,.03+up,1),seed,pencil,wide,fill)
    },
    tracks() {},
    pad(pen, v, {x,ink,much,lane}) {
      if (much>.03) {
        pen.globalAlpha *= much*.55
        v.disc(x,0,.19)
        pen.fillStyle = ink
        pen.fill()
        pen.globalAlpha /= much*.55
      }
      for (let i=0; i<2; i++) stroke(pen,oval(v,x,0,.2+i*.012,0),lane*50+i*20,ink,v.at(0,0)[2]*.012)
    },
    gem(pen, v, {x,d,ink,star:gold,lost}) {
      const s = v.at(x,d)[2], wide = Math.max(1.2,s*.016), fill = lost ? kit.blend(ink,look.tape,.7) : ink, seed = Math.round((v.run+d)*9)+x*50
      stroke(pen,oval(v,x,d,.165,0),seed+3,dark,wide,kit.blend(fill,'#24304a',.4))
      if (gold) stroke(pen,star(v,x,d,.24,.07),seed,dark,wide*1.2,fill)
      else stroke(pen,oval(v,x,d,.165,.07),seed,dark,wide,fill)
    },
    tail(pen, v, {x,from,to,ink,held,lost}) { v.fill(kit.blend(ink,look.tape,lost ? .8 : held ? .1 : .45),x-.05,x+.05,from,to) },
    head(pen, v) { stroke(pen,[-1.09,-.5,0,.5,1.09].map(x => v.at(x,0)),90,'#d3301f',3+v.beat*2) },
    // Little strokes all around, like in every drawing in which something is loud
    spark(pen, v, {x,age,size,ink,star:gold,seed}) {
      const [X,Y,s] = v.at(x,0,.05), far = 1-(1-age)**3
      pen.globalAlpha *= 1-age**3
      for (let i=0; i<(gold ? 13 : 9); i++) {
        const angle = (i+seed)/(gold ? 13 : 9)*Math.PI*2, [a,b] = [.35+far*.65,.62+far*.9], at = r => [X+Math.cos(angle)*r*size*s,Y+Math.sin(angle)*r*size*s*.72]
        stroke(pen,[at(a),at(b)],i*3+seed*9,gold ? '#e0a100' : ink,Math.max(2,s*.02))
      }
    }
  })
}

function scenes(kit) {
  const {f,t,escape,point,whole,head,times} = {...kit,times:kit.f.times}, {best,list,series,books} = f
  const quiz = kit.ask('opening','most','score')
  // Tape runs with 4.76 centimetres per second.
  const metres = f.seconds*.0476, km = metres/1000
  const marks = [[368,t('Berliner Fernsehturm','Berlin TV Tower')],[2962,'Zugspitze'],[8849,'Mount Everest'],[12000,t('Reiseflughöhe','Cruising altitude')],[39000,t('Sprung aus der Stratosphäre','Jump from the stratosphere')],[100000,t('Hier beginnt der Weltraum','This is where space begins')],[408000,t('Raumstation ISS','Space station ISS')],[1000000,t('Wettersatelliten','Weather satellites')]]
  const passed = marks.filter(([high]) => high<=metres), beaten = passed.at(-1), coming = marks[passed.length]
  // The heights do not keep to a scale, that would need a very long sheet of paper.
  const ladder = [...passed.slice(-4),...(coming ? [coming] : [])], levels = ladder.map((_,i) => 90+i*(coming ? 330/Math.max(1,ladder.length-1) : 300/ladder.length))
  const top = !coming ? 400 : beaten ? levels.at(-2)+(levels.at(-1)-levels.at(-2))*Math.min(.85,Math.max(.18,(metres-beaten[0])/(coming[0]-beaten[0]))) : 90*metres/coming[0]+20
  const wave = Array.from({length:Math.round(top/4)+1},(_,i) => `${(150+Math.sin(i*.33)*26+Math.sin(i*.13)*18).toFixed(1)} ${(470-i*4).toFixed(1)}`).join('L')
  const long = seconds => Math.floor(seconds/3600)+':'+String(Math.floor(seconds%3600/60)).padStart(2,'0')
  const line = (width = 300) => `<svg class="stroke" viewBox="0 0 300 14" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M3 8C60 2 120 11 ${width*.6} 6S270 3 297 9"/></svg>`
  const side = (letter, name, parts, foot) => `<section class="side"><h3><b>${letter}</b>${name}</h3><ol>${parts.slice(0,6).map(part => `<li><span>${escape(part.name)}</span><em>${part.manga ? part.count+t(' Kap.',' ch.') : long(part.seconds)}</em><i style="--part:${(part.seconds/parts[0].seconds).toFixed(3)}"></i></li>`).join('')}</ol><p>${foot}</p></section>`
  const kind = kit.kind

  return [{
    id:'start', name:t('Zurückspulen','Rewind'),
    html:`<svg class="desk" viewBox="0 0 1000 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <g class="mess" fill="none" stroke-linecap="round"><path pathLength="1000"/><path pathLength="1000"/></g>
        <g transform="translate(250 96) rotate(-4 200 127) scale(1.250)">${compact(f,{way:0,label:t(`Dein Jahr ${f.year}`,`Your year ${f.year}`),font:'Gochi Hand',from:132})}</g><g class="pencil"></g></svg>
      <div class="grip" aria-hidden="true"></div>
      <div class="low"><p class="date"></p><div class="line"><button class="key wide" autofocus>${t('Zurückspulen','Rewind')}</button>
        <p class="text">${t('Bandsalat! Dreh den Bleistift gegen den Uhrzeiger, oder halte die Taste gedrückt.','The tape got tangled! Turn the pencil counterclockwise, or hold the button.')}</p></div></div>`,
    start(el) {
      const find = selector => el.querySelector(selector), hubs = el.querySelectorAll('.hub'), [one,two] = el.querySelectorAll('.pack'), mess = el.querySelectorAll('.mess path')
      // The tangle: a long loop that swings around the lower edge of the tape
      const knot = 'M'+Array.from({length:420},(_,i) => { const a = i/420*Math.PI*2; return `${(505+Math.sin(a*3+.4)*(120+i*.62)+Math.sin(a*11)*76).toFixed(1)} ${(500+Math.cos(a*7)*74+Math.sin(a*5)*42-Math.min(60,i)*1.2+30).toFixed(1)}` }).join('L')
      for (const path of mess) path.setAttribute('d',knot)
      // A hexagonal pencil that stands in the reel and points at you. Every layer is a thin slice.
      const slices = Array.from({length:46},(_,i) => ({x:-i*2.3,y:-i*3.1,size:19+i*.2}))
      const corner = (size, a) => Array.from({length:6},(_,i) => `${(Math.cos(a+i*Math.PI/3)*size).toFixed(1)} ${(Math.sin(a+i*Math.PI/3)*size).toFixed(1)}`).join('L')
      const pencil = find('.pencil'), last = slices.at(-1)
      pencil.setAttribute('transform','translate(385 259)')
      pencil.innerHTML = slices.map((_,i) => `<path fill="${i>39 ? '#e88d8a' : i>33 ? '#c9ced4' : '#f5b921'}" stroke="${i>39 ? '#c46360' : i>33 ? '#8d959e' : '#cf8d0a'}" stroke-width="1"/>`).join('')
      const parts = [...pencil.children]
      let angle = 0
      const rewind = kit.rewinder({button:find('.key'),sound:ratchet,
        draw(at,date) {
          angle = -at*2600
          one.setAttribute('r',reel(at))
          two.setAttribute('r',reel(1-at))
          hubs.forEach((hub,i) => hub.setAttribute('transform',`translate(${i ? 285 : 115} 122) rotate(${angle*(i ? .8 : 1)})`))
          slices.forEach(({x,y,size},i) => parts[i].setAttribute('d',`M${corner(size,angle*Math.PI/180)}Z`))
          slices.forEach(({x,y},i) => parts[i].setAttribute('transform',`translate(${x} ${y})`))
          for (const path of mess) path.style.strokeDasharray = `${((1-at)*1000).toFixed(1)} 1100`
          find('.date').textContent = kit.day(date)
        },
        done() { kit.play(hiss); find('.key').textContent = t('Seite A','Side A'); find('.text').textContent = t('Gerettet! Kein Knick im Band.','Saved! Not a single crease.') }})
      kit.turn(find('.grip'),degrees => { if (degrees<0) rewind.push(-degrees/2600) })
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`<div class="sheet"><p class="pre">${t(`${f.year} habe ich geschafft:`,`In ${f.year} I made it through:`)}</p><strong class="huge" style="--long:${whole(head.value).length}"><mark>${whole(head.value)}</mark></strong><h2>${head.unit}</h2>${line()}
      <p class="text">${head.line} ${kit.aside}</p></div>
      <ul class="margin">${kit.totals.slice(0,5).map(({value,label}) => `<li><b>${whole(value)}</b>${label}</li>`).join('')}</ul>`,
    start(el) { kit.count(el.querySelector('mark'),head.value); kit.play(scribble) }
  },{
    id:'length', name:t('Das Band','The tape'),
    html:`<div class="left"><strong class="huge">${km<10 ? point(km,1) : whole(km)} km</strong><h2>${t('Band am Stück','of tape in one piece')}</h2>
        <p class="text">${t(`So lang wäre das Mixtape zu deinem Jahr: ${kit.many(Math.ceil(f.seconds/5400),'Kassette','Kassetten')} mit je 90 Minuten.`,`This is how long the mixtape of your year would be: ${kit.many(Math.ceil(f.seconds/5400),'cassette','cassettes')} of 90 minutes each.`)}
        ${beaten ? t(`Senkrecht nach oben gezogen, kommt es am Ziel „${beaten[1]}“ locker vorbei.`,`Pulled straight up, it easily gets past “${beaten[1]}”.`) : ''}</p></div>
      <svg class="climb" viewBox="0 0 420 520" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${escape(ladder.map(([high,name]) => `${name}: ${whole(high)} m`).join(', '))}">
        <g class="lines">${ladder.map(([high,name],i) => `<g class="${high>metres ? 'open' : ''}"><path d="M40 ${470-levels[i]}q90-5 180 1t170-2"/><text x="394" y="${470-levels[i]-9}" text-anchor="end">${escape(name)}</text><text class="high" x="394" y="${470-levels[i]+19}" text-anchor="end">${high<10000 ? whole(high)+' m' : whole(high/1000)+' km'}</text></g>`).join('')}</g>
        <path class="tape" pathLength="1" d="M${wave}"/><path class="gloss" pathLength="1" d="M${wave}"/>
        <g transform="translate(75 452) scale(.375)">${compact(f,{way:1})}</g></svg>`
  },{
    id:'tracks', name:t('Titelliste','Track list'),
    html:`<div class="card">${side('A',series.length ? t('zum Schauen','to watch') : t('zum Lesen','to read'),series.length ? series : books,series.length ? t(`${kit.episodes(f.episodes)}, ${long(f.seconds)} Std.`,`${kit.episodes(f.episodes)}, ${long(f.seconds)} h`) : kit.chapters(f.chapters))}
        ${series.length ? books.length ? side('B',t('zum Lesen','to read'),books,kit.chapters(f.chapters)) : `<section class="side"><h3><b>B</b>${t('noch leer','still empty')}</h3><p class="gap">${t('Hier ist Platz für Manga.','There is room for manga here.')}</p></section>` : ''}</div>`,
    start(el) { kit.row(el.querySelectorAll('li'),[{opacity:0,transform:'translateX(-18px)'},{opacity:1,transform:'none'}],{gap:110,duration:420}); kit.play(scribble) }
  },times && {
    id:'deck', name:t('Deine Monate','Your months'),
    html:`<div class="front"><p class="brand">Kassetto <span>Stereo Cassette Deck KD-${String(f.year).slice(2)}</span></p>
        <ol>${times.months.map(({seconds},i) => { const lit = Math.max(seconds ? 1 : 0,Math.round(seconds/times.months[times.strongest].seconds*16)); return `<li><span class="leds">${Array.from({length:16},(_,n) => `<i class="${n<lit ? 'lit' : ''} ${n>13 ? 'red' : n>10 ? 'yellow' : ''}" style="--n:${n}"></i>`).join('')}</span><b>${kit.month(i,'narrow')}</b><small>${Math.round(seconds/3600)}</small></li>` }).join('')}</ol></div>
      <div class="words"><h2>${t(`Im ${kit.month(times.strongest)} voll ausgesteuert`,`Turned all the way up in ${kit.month(times.strongest)}`)}</h2>
        <p class="text">${times.night ? t(`Die längste Aufnahme: ${kit.episodes(times.night.count)} am Stück, am ${kit.day(times.night.start)} bis ${kit.clock(times.night.end)} Uhr.`,`The longest recording: ${kit.episodes(times.night.count)} in one go, on ${kit.day(times.night.start)} until ${kit.clock(times.night.end)}.`) : t('Stunden pro Monat','Hours per month')}</p></div>`,
    start(el) { if (!kit.still()) el.classList.add('plays') }
  },quiz && {
    id:'test', name:t('Rate mal','Take a guess'),
    html:`<div class="sheet"><p class="pre">${t('Kreuze die richtige Antwort an!','Tick the right answer!')}</p><h2>${quiz.ask}</h2>
        <ul>${quiz.options.map(({text,note}) => `<li><button data-option><span class="tick"><svg viewBox="0 0 40 40" aria-hidden="true"><path class="square" d="M5 6l30-1 1 29-30 2z"/><path class="cross" pathLength="1" d="M9 9q12 11 24 24M33 8Q20 20 7 34"/></svg></span><span>${escape(text)}</span>${note ? `<em>${escape(note)}</em>` : ''}</button></li>`).join('')}</ul>
        <p class="verdict" role="status"></p><b class="grade" aria-hidden="true"></b></div>`,
    start(el) { kit.guess(el,quiz,right => { el.querySelector('.grade').textContent = right ? '1+' : t('5','F'); kit.play(scribble) }) }
  },best && {
    id:'photo', name:t('Beste Folge','Best episode'),
    html:`<figure>${kit.photo(best,true)}<figcaption>${escape(best.name)}, ${kit.place(best)}</figcaption><i class="strip"></i></figure>
      <div class="right"><p class="pre">${best.manga ? t('Lieblingskapitel','Favourite chapter') : t('Lieblingsfolge','Favourite episode')}</p><h2 data-fit>${escape(kit.title(best))}</h2>
        <strong class="score"><svg viewBox="0 0 200 130" aria-hidden="true"><path pathLength="1" d="M150 14C90-6 14 18 10 66s70 62 122 50 64-66 34-88S70 8 40 26"/></svg>${point(best.score)}</strong>
        <button class="key wide open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>`,
    start(el) { el.querySelector('.open').onclick = () => kit.player.visit(best) }
  },{
    id:'badge', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`<div class="pin"><b style="--long:${kind.name.length}">${escape(kind.name)}</b><small>${t('Fanclub','Fan club')} ${f.year}</small></div><div class="patch"><p class="pre">${t('Der Anstecker für','The badge for')}</p><h2>${escape(kind.name)}</h2><p class="text">${kind.text}</p></div>`,
    start(el) { kit.play('stick') }
  },song(kit),{
    id:'end', name:t('Dein Mixtape','Your mixtape'),
    html:`<svg class="case" viewBox="0 0 440 330" role="img" aria-label="Mixtape ${f.year}"><path d="M10 40h420v276H10z" fill="#f4f1e6"/><g transform="translate(20 50)">${compact(f,{label:'Kassetto Mix '+f.year,font:'Gochi Hand'})}</g>
        <path d="M8 38h424v280H8z" fill="#cfe3f222" stroke="#6f8798" stroke-width="5" stroke-linejoin="round"/><path d="M8 38L26 12h388l18 26z" fill="#b9cbd8" stroke="#6f8798" stroke-width="4" stroke-linejoin="round"/><path d="M34 54h104L60 306H26z" fill="#fff" opacity=".32"/></svg>
      <div class="right"><h2>${t('Dein Jahr als Mixtape','Your year as a mixtape')}</h2><p class="text">${t(`Die bunte Linie auf dem Etikett zeigt, wem deine Zeit gehört hat. Am meisten: ${escape(list[0].name)}.`,`The coloured line on the label shows who got your time. Most of it: ${escape(list[0].name)}.`)}</p>${kit.ending}</div>`,
    start() { kit.play(hiss) }
  }]
}

// Sheets of paper that are laid on top of each other
function travel({from, to, ahead}) {
  const timing = {duration:560,easing:'cubic-bezier(.22,.74,.24,1)',fill:'both'}
  if (!ahead) from.style.zIndex = 1
  play(lay)
  return ahead ? [to.animate([{transform:'translateX(104%) rotate(5deg)'},{transform:'none'}],timing)] : [from.animate([{transform:'none'},{transform:'translateX(108%) rotate(6deg)'}],{...timing,easing:'cubic-bezier(.5,0,.7,.4)',duration:420})]
}

export default {fonts:{'Gochi Hand':'gochi-hand.woff2'}, scenes, travel}
