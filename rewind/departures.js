// Edition 5, the split-flap board: a railway station that sends you back through the year.
import { souvenir } from './souvenirs.js'
import { tone, noise, clack, bell } from '../sound.js'

const flutter = (out, t, pitch = 1) => { for (let i=0; i<9; i++) clack(out,t+i*.034+Math.random()*.01,.05,(1.7+Math.random()*.5)*pitch) }
const board = (out, t) => { for (let i=0; i<30; i++) clack(out,t+i*.042+Math.random()*.02,.06*(1-i/40),1.6+Math.random()*.6) }
const chime = (out, t) => [659,784,988].forEach((pitch,i) => bell(out,t+i*.3,pitch,1.3,.05))
const train = (out, t) => { noise(out,t,1.6,240,900,.12,{q:.7,attack:.9}); for (let i=0; i<5; i++) for (const at of [0,.09]) clack(out,t+.2+i*.27+at,.09,.7) }
const punch = (out, t) => { clack(out,t,.3,1.2); clack(out,t+.07,.2,1.8); tone(out,t,.05,340,120,.12) }

const wheel = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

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
  },{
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
