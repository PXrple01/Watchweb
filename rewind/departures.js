// Edition 5, the split-flap board: a railway station that sends you back through the year.
import { souvenir } from './souvenirs.js'
import { tone, noise, clack, bell } from '../sound.js'

const flutter = (out, t, pitch = 1) => { for (let i=0; i<9; i++) clack(out,t+i*.034+Math.random()*.01,.05,(1.7+Math.random()*.5)*pitch) }
const board = (out, t) => { for (let i=0; i<30; i++) clack(out,t+i*.042+Math.random()*.02,.06*(1-i/40),1.6+Math.random()*.6) }
const chime = (out, t) => [659,784,988].forEach((pitch,i) => bell(out,t+i*.3,pitch,1.3,.05))
const train = (out, t) => { noise(out,t,1.6,240,900,.12,{q:.7,attack:.9}); for (let i=0; i<5; i++) for (const at of [0,.09]) clack(out,t+.2+i*.27+at,.09,.7) }
const punch = (out, t) => { clack(out,t,.3,1.2); clack(out,t+.07,.2,1.8); tone(out,t,.05,340,120,.12) }

const wheel = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

// --- The song of the year: every episode is a little train, and every title gets off in the middle. ---

function song(kit) {
  const {t} = kit, black = '#161c24', font = '700 150px Overpass', look = {tape:'#1d252f', note:'#ffcc00', star:'#ffffff', shade:'#00000038',
    inks:['#ffcc00','#ff6b57','#4fcf9b','#7cc4f5','#c9a2ff'], lanes:['#ff6b57','#ffcc00','#4fcf9b','#7cc4f5']}
  // A long train with a window for everybody. In a wide window its front is on the left, so that
  // there is still room for words.
  const measure = ({W,cut,tall,middle:x}) => {
    const u = tall ? W*.0068 : Math.min(cut*.01,W*.0035), wide = (tall ? 48 : 64)*u, high = wide*.5625, room = W/2-wide/2-3*u, pitch = Math.min(30*u,room/(tall ? 2 : 4)), low = cut-(tall ? 25 : 31)*u
    const place = tall ? [1,-1,2,-2] : [1,2,3,4]
    return {u, x, wide, high, low, pitch, top:low-high, places:place.map(n => x+Math.sign(n)*(wide/2+2*u+pitch*(Math.abs(n)-.5)))}
  }
  const cells = v => v.tall ? 15 : 18
  let before
  // A small train that stands on the rails. Every half length another wagon begins.
  const wagon = (v, x, from, to, wide, ink, up) => {
    const start = Math.max(from,v.near), [,,s] = v.at(x,start)
    v.slab(x-wide,x+wide,from,to,up,ink,kit.blend(ink,'#000000',.32),.025)
    for (let d=from+.55; d<to-.2; d+=.55) if (d>v.near) v.fill(kit.blend(ink,'#000000',.5),x-wide,x+wide,d-.02,d+.02,up)
    if (from<v.near || s<44) return
    const at = (across, high) => v.at(x+across*wide,from,high*up)
    v.shape('#0d1218',[at(-.7,.88),at(.7,.88),at(.78,.46),at(-.78,.46)])
    for (const side of [-1,1]) v.ball('#fff6c9',...at(side*.6,.24).slice(0,2),s*wide*.13)
  }
  return kit.tape({
    name:t('Dein Jahr auf Schienen','Your year on rails'), look, font, short:.34, settles:1100,
    tall:[[.53,.49,.79,.43,.44,.5],[.45,.41,.83,.43,.46,.5]],
    html:`<h2>${t('Dein Jahr auf Schienen','Your year on rails')}</h2><p class="text">${t('Jede Folge ist ein Zug: je besser deine Bewertung, desto höher der Ton. Zum Schluss fährt deine Nummer eins ein.','Every episode is a train: the better your rating, the higher the note. Your number one arrives last.')}</p>`,
    sign:({name}) => kit.letters(name,{font, upper:true, fill:'#ffffff', most:15}),
    spots(v) {
      const {u,x,low,pitch,places} = measure(v), size = Math.min(21*u,pitch*.8)
      return [[x,v.cut-1.5*u,(v.tall ? 24 : 28)*u],...places.map(at => [at,low-1.5*u,size])]
    },
    turn(act, old) { before = old },
    // Platforms on both sides of the track, with the line behind which you have to stand
    back(pen, v) {
      const {W,H,cut} = v, {u} = measure(v)
      v.box('#f0b900',0,cut,W,H-cut)
      v.box('#c99a00',0,cut,W,.9*u)
      for (let i=-14; i<14; i+=2) if (Math.abs(i+.5)>1) for (let d=Math.floor(v.near); d<v.far; d+=2) v.fill('#f6c51f',i+(d&2 ? 1 : 0),i+1+(d&2 ? 1 : 0),d,d+1)
      for (const side of [-1,1]) {
        v.fill('#fffdf4',side*1.24-.045,side*1.24+.045,v.near,v.far)
        v.fill('#a87f00',side*1.045-.045,side*1.045+.045,v.near,v.far)
      }
    },
    behind(pen, v) {
      const {W,cut,tall} = v, {u,x,wide,high,low,pitch,top,places} = measure(v), roof = top-(tall ? 6 : 10)*u, base = cut-7*u, left = tall ? -4*u : x-wide/2-27*u, red = '#c8101f'
      // The train: white, with a dark band of windows and a red line
      v.box('#0d1218',left+(tall ? 0 : 9*u),base-u,W-left+9,4*u,u)
      for (let at=tall ? 2*u : left+22*u; at<W; at+=52*u) for (const next of [0,11*u]) {
        v.ball('#0d1218',at+next,base+1.8*u,4.2*u)
        v.ball('#5e7384',at+next,base+1.8*u,1.9*u)
      }
      const body = (color, up, down, slope) => {
        pen.fillStyle = color
        pen.beginPath()
        pen.moveTo(W+9,up)
        if (tall) pen.lineTo(left,up)
        else {
          pen.lineTo(left+27*u,up)
          pen.bezierCurveTo(left+17*u,up,left+9*u,top+high*.45,left+slope,down-5*u)
          pen.quadraticCurveTo(left+slope-2*u,down,left+slope+6*u,down)
        }
        pen.lineTo(tall ? left : left+slope+6*u,down)
        pen.lineTo(W+9,down)
        pen.closePath()
        pen.fill()
      }
      body('#fffdf4',roof,base,0)
      v.box('#cfd5d6',tall ? left : left+6*u,base-3*u,W-left+9,3*u)
      v.box(red,tall ? left : left+2.6*u,low+7*u,W-left+9,2.6*u)
      v.box(black,x-wide/2-2*u,top-2*u,W-x+wide/2+9,high+4*u,2.4*u)
      if (tall) v.box(black,left,top-2*u,x+4*u,high+4*u)
      else v.shape(black,[[left+23*u,top],[left+18*u,top+high*.42],[left+13*u,top+high*.5],[left+24*u,top+high*.5]])
      for (const at of places) v.box('#5e7384',at-pitch/2+.9*u,top+.6*u,pitch-1.8*u,high-1.2*u,1.6*u)
      // The country that passes by the large window is the world of the title.
      const [a,b,c,d] = [x-wide/2,top,wide,high], ride = Math.min(1,v.since/1000), way = ride<1 && before!==undefined ? (ride<.5 ? 4*ride**3 : 1-(2-2*ride)**3/2) : 1
      pen.save()
      pen.beginPath()
      pen.roundRect(a,b,c,d,1.6*u)
      pen.clip()
      if (way<1) pen.drawImage(v.titles[before].picture,a-way*c,b,c,d)
      pen.drawImage(v.titles[v.act].picture,a+(1-way)*c,b,c+1,d)
      v.shape('#ffffff1f',[[a+c*.12,b],[a+c*.26,b],[a+c*.1,b+d],[a-c*.04,b+d]])
      pen.restore()
      if (tall && v.tilt>.02) return
      // The sign with the flaps hangs from the ceiling, or stands on the roof.
      const count = cells(v), cell = (tall ? 4.3 : 4.5)*u, tile = 7.4*u, long = (count+2.6)*cell, from = x-long/2, up = roof-tile-(tall ? 3 : 4.6)*u, step = v.since/52
      for (const at of [.12,.88]) v.box(black,x+(at-.5)*long-u*.7,tall ? up : 0,1.4*u,tall ? roof-up+u : up+u)
      v.box('#0d1218',from-2.2*u,up-1.8*u,long+4.4*u,tile+3.6*u,2*u)
      const {name,rank} = v.titles[v.act], brief = name.length>count ? name.slice(0,count+1).replace(/[\s:,–-]+\S{0,4}$/,'') : name
      const text = (rank+' '+(brief.length>count ? brief.slice(0,count-1)+'.' : brief)).toUpperCase().padEnd(count+2)
      Object.assign(pen,{font:`700 ${(tile*.76).toFixed(1)}px Overpass`,textAlign:'center',textBaseline:'alphabetic'})
      ;[...text].forEach((letter,i) => {
        if (i===1) return
        const at = from+(i ? i-.4 : 0)*cell, goes = letter!==' ' && step<4+i*.8
        v.box('#2d3743',at,up,cell*.9,tile,.7*u)
        v.box('#1c242d',at,up+tile/2,cell*.9,tile/2,[0,0,.7*u,.7*u])
        pen.fillStyle = i ? '#ffffff' : '#ffcc00'
        pen.fillText(goes ? wheel[(Math.floor(step)*5+i*7)%wheel.length] : letter,at+cell*.45,up+tile*.79,cell*.82)
        v.box('#05080c',at,up+tile*.49,cell*.9,Math.max(1,u*.22))
      })
      pen.textAlign = 'start'
    },
    // Five rails are four tracks.
    tape(pen, v) {
      const calm = .2+.8*v.words
      v.fill(look.tape,-1,1,v.near,v.far)
      v.rows(.6,d => v.fill(kit.blend(look.tape,'#3f4d5c',v.fog(d)*calm),-.97,.97,d,d+.22),v.near-.6)
      for (let i=0; i<5; i++) {
        const x = -.88+i*.44
        v.fill('#0d1218',x-.024,x+.03,v.near,v.far)
        v.fill(kit.blend(look.tape,'#b4c3cf',calm),x-.014,x+.014,v.near,v.far)
      }
    },
    line() {},
    note(pen, v, {x,from,to,ink,lit,hot,gone,soft}) {
      const face = gone ? kit.blend(ink,look.tape,.74) : lit ? kit.blend(ink,'#ffffff',.25+hot*.5) : soft ? kit.blend(ink,look.tape,.3) : ink
      wagon(v,x,from,to,.1,face,gone ? .05 : .15+hot*.05)
    },
    tracks() {},
    pad(pen, v, {x,ink,much}) {
      const [,,s] = v.at(x,0)
      v.strip(x-.18,x+.18,-.15,.15)
      Object.assign(pen,{fillStyle:kit.blend('#0d1218',ink,.12+much*.75),strokeStyle:ink,lineWidth:Math.max(2.5,s*.022),lineJoin:'round'})
      pen.fill()
      pen.stroke()
    },
    gem(pen, v, {x,d,ink,star,lost}) {
      const face = lost ? kit.blend(ink,look.tape,.74) : ink
      wagon(v,x,d-.13,d+.24,.165,face,lost ? .06 : .2)
      // The express wears a yellow line.
      if (star && !lost) v.fill('#ffcc00',x-.165,x+.165,d+.01,d+.09,.205)
    },
    head(pen, v) { v.fill('#ffffff',-1,1,-.014,.018+v.beat*.012) },
    // Every hit punches a ticket.
    spark(pen, v, {x,age,size,ink,star,seed}) {
      const [X,Y,s] = v.at(x,0,.12), far = 1-(1-age)**2.4
      for (let i=0; i<(star ? 16 : 10); i++) {
        const roll = Math.sin(i*78.2+seed*37)*.5+.5, angle = (i+roll)/(star ? 16 : 10)*Math.PI*2, r = s*(.022+roll*.016)*(1-age*.5)
        v.ball(['#fffdf4','#ffcc00',ink][i%3],X+Math.cos(angle)*far*size*s*(1+roll*.9),Y+(Math.sin(angle)*.7-.9)*far*size*s+age*age*size*s*1.5,r,r*Math.abs(Math.cos(age*9+i)))
      }
    }
  })
}

function scenes(kit) {
  const {f,t,escape,point,whole,head} = kit, {best,list,times} = f, kind = kit.kind
  const quiz = kit.ask('average','sprint','tens')
  // A row of flaps. Screen readers get the whole text instead of the letters.
  // A name that is too long ends with a whole word, if only a few letters of the next one fit.
  const flaps = (text, cells = text.length, right) => { const line = (text.length>cells ? text.slice(0,cells+1).replace(/[\s:,–-]+\S{0,4}$/,'') : text).toUpperCase().slice(0,cells); return `<span class="flaps" role="img" aria-label="${escape(text)}">${[...(right ? line.padStart(cells) : line.padEnd(cells))].map(c => `<i>${escape(c)}</i>`).join('')}</span>` }
  // All flaps of an element rattle through the alphabet until their letter comes.
  function rattle(el, wait = 0) {
    const cells = [...el.querySelectorAll('.flaps i')], goals = cells.map(cell => cell.textContent)
    if (kit.still()) return
    const stops = cells.map((_,i) => 4+Math.floor(Math.random()*9)+Math.min(16,i*.14)), columns = cells.map((_,i) => i*7)
    for (const cell of cells) cell.textContent = ' '
    let last = 0
    kit.after(el,wait,() => kit.play(board))
    kit.frame(el,time => {
      const step = Math.floor((time-wait)/62)
      if (time<wait || step===last) return
      last = step
      let busy = false
      cells.forEach((cell,i) => {
        if (step<stops[i]) { busy = true; if (goals[i]!==' ') { cell.className = 'flips'; cell.textContent = wheel[(step*5+columns[i])%wheel.length] } }
        else if (cell.className || cell.textContent!==goals[i]) { cell.className = ''; cell.textContent = goals[i] }
      })
      return busy
    })
  }
  const short = i => t(['JAN','FEB','MÄR','APR','MAI','JUN','JUL','AUG','SEP','OKT','NOV','DEZ'][i],['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][i])

  // How long some of the great railway journeys take, in hours
  const routes = [[8,'Berlin','Paris',t('8 Stunden','8 hours')],[19,'Stockholm','Narvik',t('19 Stunden','19 hours')],[53,'Adelaide','Darwin',t('gut 2 Tage','a good 2 days')],[97,'Toronto','Vancouver',t('4 Tage','4 days')],
    [167,t('Moskau','Moscow'),t('Wladiwostok','Vladivostok'),t('7 Tage','7 days')],[1920,t('Um die Welt','Around the world'),t('in 80 Tagen','in 80 days'),t('80 Tage','80 days')]]
  const time = f.seconds/3600, passed = routes.filter(([hours]) => hours<=time), far = passed.at(-1), often = far ? time/far[0] : 0
  const you = `<li class="you"><p>${t('Du:','You:')} ${kit.hours(Math.max(1,Math.floor(time)))}</p></li>`
  const stops = routes.map(([,from,to,long],i) => `${i===passed.length ? you : ''}<li class="${i<passed.length ? 'passed' : ''}"><b>${from}<span> – </span>${to}</b><em>${long}</em></li>`).join('')+(passed.length===routes.length ? you : '')
  const remark = part => part.finished ? t('Am Ziel','Arrived') : part.began ? t('Neu dabei','New') : t('Unterwegs','On track')
  const rush = times && times.hours.indexOf(Math.max(...times.hours)), night = times?.night
  const headlights = '<svg class="train" viewBox="0 0 200 210" aria-hidden="true"><path d="M30 210l6-130Q42 8 100 8t64 72l6 130z" fill="#161c24"/><path d="M52 92q4-60 48-60t48 60z" fill="#a9cbd9"/><path d="M99 32h3v60h-3z" fill="#161c24"/><path d="M34 128h132l2 22H32z" fill="#ffcc00"/><circle cx="58" cy="172" r="11" fill="#fffbe0"/><circle cx="142" cy="172" r="11" fill="#fffbe0"/><path d="M80 20h40v9H80z" fill="#ffcc00"/></svg>'

  return [{
    id:'start', name:t('Zurückdrehen','Turn back'),
    html:`<div class="clock"><svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="98" fill="#161c24"/><circle r="90" fill="#fffdf4"/>${Array.from({length:60},(_,i) => `<path d="M0-${i%5 ? 82 : 84}V-${i%5 ? 77 : 62}" stroke="#161c24" stroke-width="${i%5 ? 2 : 6}" transform="rotate(${i*6})"/>`).join('')}<path class="hour" d="M-4.500 14h9L3-52h-6z" fill="#161c24"/><path class="minute" d="M-3.500 18h7L2-76h-4z" fill="#161c24"/><circle r="8" fill="#ffcc00" stroke="#161c24" stroke-width="4"/></svg></div>
      <div class="right"><h1>${t('Dein Jahr fährt zurück','Your year is going back')}</h1><p class="date"><span class="flaps day"><i></i><i></i></span><span class="flaps month"><i></i><i></i><i></i></span>${flaps(String(f.year))}</p>
        <div class="line"><button class="key black" autofocus>${t('Zurückdrehen','Turn back')}</button><p class="text">${t('Dreh die Zeiger zurück bis zum 1. Januar, oder halte die Taste.','Turn the hands back to January 1, or hold the button.')}</p></div></div>`,
    start(el) {
      const find = selector => el.querySelector(selector), day = find('.day').children, month = find('.month').children
      const write = (cells, text) => [...cells].forEach((cell,i) => { if (cell.textContent!==text[i]) cell.textContent = text[i] })
      const rewind = kit.rewinder({button:find('.key'),sound:flutter,
        draw(at,date,speed) {
          write(day,String(date.getDate()).padStart(2,'0'))
          write(month,short(date.getMonth()))
          find('.hour').setAttribute('transform',`rotate(${(-60-at*1080).toFixed(1)})`)
          find('.minute').setAttribute('transform',`rotate(${(-at*12960).toFixed(1)})`)
          find('.date').classList.toggle('runs',speed>0 && at<1)
        },
        done() { kit.play(chime); find('.key').textContent = t('Einsteigen','All aboard'); find('.text').textContent = t('Bitte einsteigen, die Türen schließen selbsttätig.','All aboard, please. Mind the closing doors.') }})
      kit.turn(find('.clock'),degrees => { if (degrees<0) rewind.push(-degrees/1500) })
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`<div class="board"><p class="small">${flaps(t('Dein Jahr ','Your year ')+f.year,19)}</p><strong class="giant">${flaps(String(head.value),Math.max(3,String(head.value).length),true)}</strong><p class="unit">${flaps(head.unit,17)}</p></div>
      <div class="under"><p class="text">${head.line} ${kit.aside}</p><ul>${kit.totals.slice(0,5).map(({value,label}) => `<li>${flaps(String(value),String(value).length)}<span>${label}</span></li>`).join('')}</ul></div>`,
    start(el) { rattle(el,250) }
  },{
    id:'route', name:t('Die Strecke','The route'),
    html:`<h2>${far ? `${often>=1.95 ? point(often)+t('-mal ',' times ') : ''}${far[1]} ${t('–','to')} ${far[2]}` : t('Noch nicht ganz in Paris','Not quite in Paris yet')}</h2>
      <p class="text">${far ? t('So weit wärst du mit dem Zug gekommen, während du geschaut hast.','This is how far you could have gone by train while you were watching.') : t('Von Berlin nach Paris fährt man acht Stunden. Nächstes Jahr dann.','Berlin to Paris takes eight hours. Maybe next year.')}</p><ol class="line-map">${stops}</ol>`,
    start(el) { if (!kit.still()) el.classList.add('drives'); kit.play(train) }
  },{
    id:'list', name:t('Abfahrt','Departures'),
    html:`<div class="board"><p class="heads"><span>${list[0].manga ? t('Kap.','Ch.') : t('Std.','Hrs')}</span><span>${t('Ziel','Destination')}</span><span>${list[0].manga ? '' : t('Folgen','Episodes')}</span><span>${t('Hinweis','Remarks')}</span></p><ol>${list.slice(0,6).map(part => `<li>${flaps(whole(part.manga ? part.count : Math.max(1,part.seconds/3600)),3,true)}${flaps(part.name,19)}${flaps(part.manga ? '' : String(part.count),4,true)}${flaps(remark(part),9)}</li>`).join('')}${`<li class="empty" aria-hidden="true">${[3,19,4,9].map(cells => `<span class="flaps">${'<i> </i>'.repeat(cells)}</span>`).join('')}</li>`.repeat(Math.max(0,5-list.length))}</ol></div>`,
    start(el) { rattle(el) }
  },times && {
    id:'plan', name:t('Dein Fahrplan','Your timetable'),
    html:`<div class="words"><h2>${t(`Hauptverkehr um ${rush} Uhr`,`Rush hour at ${kit.clock(new Date(f.year,0,1,rush))}`)}</h2><p class="text">${t(`${whole(times.hours[rush])} Einträge hast du in dieser Stunde des Tages abgehakt. Zwischen den Zügen war kaum Zeit zum Umsteigen.`,`You checked off ${whole(times.hours[rush])} entries in this hour of the day. There was hardly any time to change trains.`)}</p></div>
      <div class="poster"><h3>${t('Abfahrt','Departures')}</h3><ol>${times.hours.map((n,hour) => `<li class="${hour===rush ? 'most' : ''}"><b>${String(hour).padStart(2,'0')}</b><span aria-hidden="true">${`<i></i>`.repeat(n ? Math.max(1,Math.round(n/times.hours[rush]*16)) : 0)}</span><em>${n || ''}</em></li>`).join('')}</ol></div>`,
    start(el) { kit.row(el.querySelectorAll('.poster span'),[{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{gap:26,duration:420}); kit.play(flutter) }
  },night && {
    id:'night', name:t('Der Nachtzug','The night train'),
    html:`<div class="window"><svg class="far" viewBox="0 0 2400 400" preserveAspectRatio="none" aria-hidden="true"><path d="M0 400V250q150-110 300-60t300-40 300 70 300-90 300 60 300-40 300 70 300-30v210z" fill="#1b2f5e"/></svg><svg class="near" viewBox="0 0 2400 400" preserveAspectRatio="none" aria-hidden="true"><path d="M0 400v-90q200-50 400-10t400-30 400 40 400-30 400 20 400-20v120z" fill="#0c1733"/><g fill="#0c1733">${Array.from({length:22},(_,i) => `<path d="M${i*110+(i*37%50)} 330l26-${80+i*29%60} 26 ${80+i*29%60}z"/>`).join('')}</g><g fill="#ffd977">${Array.from({length:9},(_,i) => `<path d="M${i*262+150} 318h12v12h-12z"/>`).join('')}</g></svg><i class="moon"></i><i class="glass"></i></div>
      <div class="ride"><h2>${t(`Der Nachtzug am ${kit.day(night.start)}`,`The night train on ${kit.day(night.start)}`)}</h2>
        <div class="stops"><span><b>${kit.clock(night.start)}</b>${t('Abfahrt','Departure')}</span><i aria-hidden="true">${'<u></u>'.repeat(Math.min(16,night.count))}</i><span><b>${kit.clock(night.end)}</b>${t('Ankunft','Arrival')}</span></div>
        <p class="text">${t(`${kit.episodes(night.count)} ohne Umsteigen, unterwegs mit ${escape(kit.list(night.names.slice(0,2)))}. Deine längste Fahrt des Jahres.`,`${kit.episodes(night.count)} without changing, travelling with ${escape(kit.list(night.names.slice(0,2)))}. Your longest ride of the year.`)}</p></div>`,
    start(el) { if (!kit.still()) el.classList.add('drives'); kit.play(train) }
  },quiz && {
    id:'tracks', name:t('Rate mal','Take a guess'),
    html:`<h2>${quiz.ask}</h2><ul>${quiz.options.map(({text,note = ''},i) => `<li><button data-option><span class="sign"><b>${i+1}</b><span data-fit>${escape(text)}</span><i class="lamp"></i></span><span class="rails">${headlights}<em>${note}</em></span></button></li>`).join('')}</ul><p class="text" role="status">${t('Auf welchem Gleis kommt der richtige Zug?','On which platform will the right train arrive?')}</p>`,
    start(el) { kit.guess(el,quiz,() => kit.play(train)) }
  },best && {
    id:'seat', name:t('Beste Folge','Best episode'),
    html:`<div class="window">${kit.photo(best,true)}<i class="glass"></i></div>
      <div class="ride"><strong class="score">${flaps(point(best.score),point(best.score).length)}</strong><div><h2 data-fit>${escape(kit.title(best))}</h2><p class="text">${t('Der Fensterplatz mit der schönsten Aussicht des Jahres.','The window seat with the best view of the year.')} ${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}.</p></div>
        <button class="key black open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal hinfahren','Go there again')}</button></div>`,
    start(el) { rattle(el,300); el.querySelector('.open').onclick = () => kit.player.visit(best) }
  },{
    id:'control', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`<h2>${t('Die Fahrkarten, bitte','Tickets, please')}</h2><button class="ticket" title="${t('Fahrkarte lochen','Punch the ticket')}"><span class="band">Kassetto <em>${t('Einfache Fahrt','Single')}</em></span><b data-fit>${escape(kind.name)}</b><span class="class">${t('gültig für das Jahr','valid for the year')} ${f.year}<em>${t('1. Klasse','1st class')}</em></span></button><p class="text">${kind.text}</p>`,
    start(el) {
      const ticket = el.querySelector('.ticket')
      // Every tap leaves a real hole, you can see the desk through it.
      const holes = []
      const pierce = (x, y) => {
        holes.push(`radial-gradient(circle at ${x}% ${y}%,#0000 0 calc(1.15cqw + 5px),#000 calc(1.15cqw + 6px))`)
        if (holes.length>9) holes.shift()
        ticket.style.maskImage = ticket.style.webkitMaskImage = holes.join(',')
        kit.play(punch)
        kit.move(ticket,[{transform:'scale(.97) rotate(-.6deg)'},{transform:'none'}],{duration:240})
      }
      ticket.onclick = e => { const {left,top,width,height} = ticket.getBoundingClientRect(); if (e.detail) pierce((e.clientX-left)/width*100,(e.clientY-top)/height*100); else pierce(12+Math.random()*76,16+Math.random()*68) }
      kit.after(el,900,() => pierce(89,74))
    }
  },song(kit),{
    id:'end', name:t('Deine Rückfahrkarte','Your return ticket'),
    html:`<div class="board next"><span>${t('Nächster Halt','Next stop')}</span>${flaps(String(f.year+1))}</div><div class="keep">${souvenir('departures',f)}</div>
      <div class="words"><h2>${t('Deine Rückfahrkarte','Your return ticket')}</h2><p class="text">${t('Einmal durchs ganze Jahr und zurück. Der bunte Streifen zeigt, mit wem du unterwegs warst.','Once through the whole year and back. The coloured strip shows who travelled with you.')}</p>${kit.ending}</div>`,
    start(el) { rattle(el,300); kit.move(el.querySelector('.keep'),[{transform:'translateX(-90%) rotate(-30deg)',opacity:0},{transform:'none',opacity:1}],{duration:700}) }
  }]
}

// The whole picture is one big flap that falls over.
function travel({from, to, ahead, stage}) {
  const top = 'inset(0 0 50% 0)', bottom = 'inset(50% 0 0 0)', [upper,lower] = ahead ? [from,to] : [to,from]
  const copies = [from,to].map((el,i) => { const copy = el.cloneNode(true); copy.setAttribute('aria-hidden',true); copy.inert = true; copy.style.zIndex = i+3; stage.append(copy); return copy })
  const turn = angle => `perspective(180cqw) rotateX(${angle}deg)`, [old,fresh] = copies
  // Going ahead the upper half falls down, going back the lower half is lifted up.
  from.style.zIndex = 5
  from.style.clipPath = ahead ? top : bottom
  old.style.clipPath = ahead ? bottom : top
  fresh.style.clipPath = ahead ? bottom : top
  const moves = [from.animate([{transform:turn(0)},{transform:turn(ahead ? -90 : 90)}],{duration:260,easing:'ease-in',fill:'both'}),
    fresh.animate([{transform:turn(ahead ? 90 : -90)},{transform:turn(0)}],{duration:320,delay:260,easing:'cubic-bezier(.3,1.5,.6,1)',fill:'both'})]
  moves[1].finished.then(() => { for (const copy of copies) copy.remove() },() => { for (const copy of copies) copy.remove() })
  return moves
}

export default {fonts:{'Overpass/700':'overpass-700.woff2'}, scenes, travel}
