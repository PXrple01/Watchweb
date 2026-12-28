// Edition 4, the tear-off calendar: it hangs in the kitchen and gets its pages back.
import { souvenir } from './souvenirs.js'
import { noise, sheet, thump, play } from '../sound.js'

const riffle = (out, t, pitch = 1) => { for (let i=0; i<7; i++) noise(out,t+i*.036,.03,2300*pitch,3900,.1,{q:.8}) }
const rip = (out, t) => { noise(out,t,.34,900,4600,.16,{q:.7,attack:.02}); sheet(out,t+.2,.4,.1) }
const pen = (out, t) => { for (let i=0; i<6; i++) noise(out,t+i*.16,.1,2600+i%2*500,1800,.06,{q:1.2,attack:.02}) }
const door = (out, t) => { thump(out,t,.16); noise(out,t+.05,.25,700,1500,.08,{q:2}) }

// An old farmer's saying for every kind of viewer
const sayings = t => ({
  distance:t('Hat die Serie tausend Teile, gibt es nie mehr Langeweile.','With a thousand parts in store, no one’s bored for evermore.'),
  owl:t('Brennt um zwei noch Licht im Zimmer, schaut die Eule, so wie immer.','If at two the lamp still glows, it’s the owl who watches shows.'),
  early:t('Läuft vor zehn der Vorspann an, ist die Frühschicht vorne dran.','Opening song before it’s ten: early shift is up again.'),
  marathon:t('Nur noch eine, heißt es hier, und auf einmal ist es vier.','Just one more, you say, and then all at once you’re up to ten.'),
  zapper:t('Laufen fünf Geschichten gleich, ist der Zapper doppelt reich.','Stories running side by side keep the hopper satisfied.'),
  reader:t('Raschelt’s abends im Papier, sitzt die Leseratte hier.','Rustling pages late at night: bookworm reads by candlelight.'),
  judge:t('Gibt es Punkte bis zum Schluss, weiß die Folge, was sie muss.','Every episode must know: scores are given, high or low.'),
  finisher:t('Bleibt wer bis zum Abspann da, war das Ende wunderbar.','Stay until the credits roll: endings do you good, on the whole.'),
  steady:t('Jeden Tag ein kleines Stück bringt den Dranbleibern das Glück.','Every day a little bit: that is how the regulars sit.'),
  gourmet:t('Wer die guten Folgen wählt, hat sich selten je gequält.','Pick the good ones, skip the rest: gourmets only watch the best.')
})

// --- The song of the year: its 365 pages run towards you, and somebody has marked the best days. ---

function song(kit) {
  const {t,f} = kit, face = size => `400 ${size}px "Abril Fatface"`, look = {tape:'#fbfaf5', line:'#16141214', note:'#d8232a', star:'#f2b200', shade:'#1b4a3c33',
    inks:['#d8232a','#2b5fa8','#2f8f6b','#e08a00','#7a3fa8'], lanes:['#d8232a','#e08a00','#2f8f6b','#2b5fa8']}
  const block = v => v.show(1.62,.6), numbers = []
  const day = (v, time) => new Date(f.year,0,1+Math.floor(Math.max(0,Math.min(.9999,time/v.end))*((new Date(f.year+1,0,1)-new Date(f.year,0,1))/864e5)))
  // Dates in pale ink, so that everything on top of them stays easy to read
  const number = date => numbers[date.getDate()+(date.getDay() ? 0 : 40)] ??= kit.letters(String(date.getDate()),{font:face(150), fill:date.getDay() ? '#e6e1d2' : '#f6d6cf'})
  const cross = (v, x, d, r, part = 1) => {
    const {pen} = v, [X,Y,s] = v.at(x,d), tall = v.disc(x,d,r)[3]
    Object.assign(pen,{lineWidth:Math.max(1.5,s*.024),lineCap:'round'})
    for (const [way,from] of [[1,0],[-1,.5]]) {
      const share = Math.max(0,Math.min(1,(part-from)*2))
      if (!share) continue
      pen.beginPath()
      pen.moveTo(X-way*r*s,Y-tall)
      pen.lineTo(X-way*r*s*(1-2*share),Y-tall*(1-2*share))
      pen.stroke()
    }
  }
  const star = (v, x, d, r, up, ink) => {
    const {pen} = v, [X,Y,s] = v.at(x,d,up), tall = v.disc(x,d,r)[3]
    pen.beginPath()
    for (let i=0; i<10; i++) {
      const far = i%2 ? .5 : 1, angle = i*Math.PI/5-Math.PI/2
      pen.lineTo(X+Math.cos(angle)*far*r*s,Y+Math.sin(angle)*far*Math.max(tall,r*s*.62))
    }
    pen.closePath()
    Object.assign(pen,{fillStyle:ink,strokeStyle:ink,lineWidth:s*.05,lineJoin:'round'})
    pen.stroke()
    pen.fill()
  }
  let before
  return kit.tape({
    name:t('Das Lied zum Jahr','The song of the year'), look, font:face(150), long:1.8, settles:620,
    tall:[[.53,.49,.79,.43,.44,.5],[.45,.41,.83,.43,.46,.5]],
    html:`<h2>${t('365 Tage, ein Lied','365 days, one song')}</h2><p class="text">${t('Jede Folge ist ein Eintrag: je besser deine Bewertung, desto höher der Ton. Jeder Titel spielt mit eigener Band, und Silvester gehört deiner Nummer eins.','Every episode is an entry: the better your rating, the higher the note. Every title has its own band, and New Year’s Eve belongs to your number one.')}</p>`,
    sign:({name,rank}) => kit.letters(name,{font:face(150), fill:'#161412', rank:rank+'.', rankFill:'#d8232a', most:15}),
    spots:v => block(v).spots,
    turn(act, old) { before = old },
    back(pen, v) {
      const {W,H,cut} = v, {x,top,high,wide,u} = block(v), left = x-wide/2, far = v.at(1,v.far)[2]
      // The floor of a kitchen, then the board on which the titles stand
      v.box('#a5d0bd',0,cut,W,H-cut)
      for (let i=Math.floor(v.near); i<v.far; i++) for (let n=-16; n<16; n+=2) {
        const at = n+(i&1), d = Math.max(v.near,i)
        v.shape('#b4dac9',[v.at(at,d),v.at(at+1,d),v.at(at+1,Math.min(v.far,i+1)),v.at(at,Math.min(v.far,i+1))])
      }
      v.box('#5d9480',0,cut,W,2.6*u)
      v.box('#fbfaf5',0,cut-4.4*u,W,4.4*u)
      v.box('#d5cebd',0,cut-1.2*u,W,1.2*u)
      v.box('#2b2a28',x-far-3*u,cut-.6*u,far*2+6*u,3.4*u,1.2*u)
      v.fill('#5d9480',-1.02,1.05,v.near,v.far)
      // The pad on the wall
      v.box('#1b4a3c2e',left+1.4*u,top+2.6*u,wide,high,u)
      for (let i=3; i>=0; i--) v.box(i%2 ? '#d5cebd' : '#fbfaf5',left,top,wide,high+i*.55*u,.3*u)
      v.box('#8d9298',left-1.2*u,top-2.4*u,wide+2.4*u,5.4*u,.8*u)
      v.box('#c3c8cc',left-1.2*u,top-2.4*u,wide+2.4*u,1.6*u,[.8*u,.8*u,0,0])
      for (const at of [.27,.73]) v.ball('#4a5055',left+wide*at,top+.6*u,1.1*u)
    },
    behind(pen, v) {
      const {x,top,high,wide,u} = block(v), left = x-wide/2, now = day(v,v.now), sunday = !now.getDay(), page = wide*.4, [a,b,c,d] = [left+page,top+6*u,wide-page-3*u,high-9*u]
      const picture = ({picture}) => pen.drawImage(picture,(picture.width-picture.height*c/d)/2,0,picture.height*c/d,picture.height,a,b,c,d)
      picture(v.titles[v.act])
      // The old picture is torn off and falls behind the board.
      const fall = v.since/600
      if (fall<1 && before!==undefined) {
        pen.save()
        pen.beginPath()
        pen.rect(0,0,v.W,v.cut-4*u)
        pen.clip()
        pen.translate(a+c/2-fall*fall*20*u,b+d/2+fall*fall*high*1.5)
        pen.rotate(-fall*.5)
        pen.translate(-a-c/2,-b-d/2)
        picture(v.titles[before])
        pen.restore()
      }
      // Today is the day that the song has reached.
      Object.assign(pen,{textAlign:'center',textBaseline:'alphabetic',fillStyle:sunday ? '#d8232a' : '#161412'})
      const put = (text, y, font, most) => {
        pen.font = font
        pen.fillText(text,left+page/2,y,most)
      }
      put(now.getDate(),top+high*.71,face((high*.56).toFixed(1)),page*.86)
      pen.fillStyle = '#161412'
      put(kit.month(now.getMonth()),top+high*.25,face((high*.115).toFixed(1)),page*.84)
      put(kit.weekday(now.getDay()),top+high*.87,`800 ${(high*.095).toFixed(1)}px "Barlow Condensed"`,page*.84)
      pen.textAlign = 'start'
    },
    // One page after the other, from New Year to New Year's Eve
    tape(pen, v) {
      v.fill(look.tape,-1,1,v.near,v.far)
      v.rows(1.7,(d, k) => {
        const time = v.now+(d+.85)/v.pace, image = number(day(v,time)), wide = 1.02*image.width/image.height
        if (time<v.end+1 && v.at(0,d)[2]>40) v.print(image,-wide/2,wide/2,d+.22,d+1.52)
        v.fill('#d5cebd',-1,1,d-.03,d+.01)
        v.fill('#ffffff',-1,1,d+.01,d+.05)
      },v.near-1.7)
      for (const at of [-1,.985]) v.fill('#e6e1d2',at,at+.015,v.near,v.far)
    },
    line() {},
    // An entry lasts as long as the bar that marks it, and what has been is crossed out.
    note(pen, v, {x,from,to,ink,star:gold,lit,hot,gone,soft}) {
      const face = gone ? kit.blend(ink,look.tape,.62) : soft ? kit.blend(ink,look.tape,.35) : ink
      if (gold) star(v,x,from+.06,.15*(1+hot*.5),.02+hot*.2,face)
      else v.slab(x-.1,x+.1,from,to,.02+hot*.1,lit ? kit.blend(face,'#ffffff',.25) : face,kit.blend(face,'#000000',.35),.03)
      if (gone && to>v.near+.3) {
        pen.strokeStyle = ink
        cross(v,x,Math.max(v.near+.16,from+.09),.13)
      }
    },
    pad(pen, v, {x,ink,much}) {
      const [X,Y,wide,tall] = v.disc(x,0,.2)
      if (much>.02) {
        pen.fillStyle = kit.blend(look.tape,ink,much*.7)
        pen.fill()
      }
      // Nobody ever drew a perfect circle around a day.
      Object.assign(pen,{strokeStyle:ink,lineWidth:Math.max(2.5,wide*.09),lineCap:'round'})
      pen.beginPath()
      for (let i=0; i<=30; i++) {
        const angle = -.9+i*.225, grow = .95+i*.004
        pen.lineTo(X+Math.cos(angle)*wide*grow,Y+Math.sin(angle)*tall*grow)
      }
      pen.stroke()
    },
    // Magnets, like on the door of a fridge
    gem(pen, v, {x,d,ink,star:gold,lost}) {
      const face = lost ? kit.blend(ink,look.tape,.7) : ink
      if (gold) {
        star(v,x,d,.17,.02,kit.blend(face,'#000000',.4))
        return star(v,x,d,.17,.08,face)
      }
      for (const [up,color] of [[0,kit.blend(face,'#000000',.45)],[.07,face]]) {
        v.disc(x,d,.165,up)
        pen.fillStyle = color
        pen.fill()
      }
      const [X,Y,wide,tall] = v.disc(x,d,.12,.07)
      Object.assign(pen,{strokeStyle:kit.blend(face,'#ffffff',.55),lineWidth:Math.max(1,wide*.13),lineCap:'round'})
      pen.beginPath()
      pen.ellipse(X,Y,wide,tall,0,3.5,4.9)
      pen.stroke()
    },
    tail(pen, v, {x,from,to,ink,held,lost}) { v.fill(kit.blend(ink,look.tape,lost ? .8 : held ? .15 : .5),x-.06,x+.06,from,to) },
    head(pen, v) { v.fill('#d8232a',-1.06,1.06,-.012,.014+v.beat*.012) },
    // Done, so it gets a cross.
    spark(pen, v, {x,age,size,ink}) {
      pen.globalAlpha *= Math.min(1,(1-age)*2.5)
      pen.strokeStyle = ink==='#d8232a' ? '#161412' : '#d8232a'
      cross(v,x,0,size*.62,age*3)
    }
  })
}

function scenes(kit) {
  const {f,t,escape,point,whole,head} = kit, {best,list,times} = f, kind = kit.kind
  const quiz = kit.ask('weekday','average','fillers')
  const letters = t('MDMDFSS','MTWTFSS'), days = month => new Date(f.year,month+1,0).getDate(), lead = month => (new Date(f.year,month,1).getDay()+6)%7
  // Whoever starts at midnight on New Year and never stops is done on this day.
  const done = new Date(f.from+f.seconds*1000), last = done.getMonth(), blank = lead(last)
  const totals = kit.totals.slice(0,6), side = part => part.length ? `<ul class="data">${part.map(({value,label}) => `<li><b>${whole(value)}</b>${label}</li>`).join('')}</ul>` : '<i></i>'
  const real = best && times && !best.untitled

  return [{
    id:'start', name:t('Zurückblättern','Turn back the pages'),
    html:`<div class="leaf front"><p class="top"><span class="month"></span><span>${f.year}</span></p><strong class="number"></strong><p class="weekday"></p></div>${'<div class="leaf flying" aria-hidden="true"><strong class="number"></strong></div>'.repeat(12)}
      <div class="line"><button class="key stamp" autofocus>${t('Zurückblättern','Turn back')}</button><p class="text">${t('Das Jahr ist abgerissen. Schieb die Blätter nach oben zurück auf den Block, oder halte die Taste.','The year has been torn off. Push the pages back up onto the pad, or hold the button.')}</p></div>`,
    start(el) {
      const find = selector => el.querySelector(selector), front = find('.front'), flying = [...el.querySelectorAll('.flying')]
      let next = 0, thrown = 0, shown = ''
      const rewind = kit.rewinder({button:find('.key'),sound:riffle,
        draw(at,date,speed) {
          const text = date.getDate(), sunday = !date.getDay()
          if (shown===date.toDateString()) return
          shown = date.toDateString()
          find('.front .number').textContent = text
          find('.month').textContent = kit.month(date.getMonth())
          find('.weekday').textContent = kit.weekday(date.getDay())
          front.classList.toggle('sunday',sunday)
          // Not every page can be seen flying, that would be seventy in one second.
          if (!speed || kit.still() || performance.now()-thrown<85) return
          thrown = performance.now()
          const page = flying[next++%flying.length], from = Math.random()*2-1
          page.firstChild.textContent = text
          page.classList.toggle('sunday',sunday)
          page.animate([{transform:`translate(${from*90}%,${70+Math.random()*50}%) rotate(${from*70}deg) scale(.7)`,opacity:1},{transform:`translate(${from*30}%,18%) rotate(${from*-12}deg)`,opacity:1,offset:.7},{transform:'none',opacity:1}],{duration:560,easing:'cubic-bezier(.3,.5,.3,1)'})
        },
        done() { find('.key').textContent = t('Neues Jahr anfangen','Start the new year'); find('.text').textContent = t('Alle Blätter sind wieder dran. Frohes neues Jahr!','All pages are back in place. Happy New Year!') }})
      kit.drag(front,(dx,dy) => rewind.push(-dy*.4))
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`<p class="top"><span>${t('Dein Jahr','Your year')}</span><span>${f.year}</span></p>${side(totals.slice(0,Math.ceil(totals.length/2)))}<div class="middle"><strong class="number" style="--long:${whole(head.value).length}">${whole(head.value)}</strong><p class="weekday">${head.unit}</p></div>${side(totals.slice(Math.ceil(totals.length/2)))}
      <p class="text">${head.line} ${kit.aside}</p>`,
    start(el) { kit.count(el.querySelector('.number'),head.value) }
  },{
    id:'nonstop', name:t('Am Stück','Nonstop'),
    html:`<div class="words"><h2>${t(`Fertig am ${kit.day(done)}`,`Done on ${kit.day(done)}`)}</h2><p class="text">${t(`Ohne Pause ab Neujahr um Mitternacht hättest du dein Pensum am ${kit.day(done)} um ${kit.clock(done)} Uhr geschafft. Schlaf wird überbewertet.`,`Without a break from midnight on New Year’s Day, you would have been done on ${kit.day(done)} at ${kit.clock(done)}. Sleep is overrated.`)}</p></div>
      <div class="planner"><h3>${kit.month(last)}</h3><ol>${[...letters].map((letter,i) => `<li class="${i>5 ? 'sunday' : ''}">${letter}</li>`).join('')}${'<li></li>'.repeat(blank)}${Array.from({length:days(last)},(_,i) => { const day = i+1, end = done.getDate()
        return `<li class="${(blank+i)%7>5 ? 'sunday' : ''}">${day}${day<end ? `<svg viewBox="0 0 40 40" style="--i:${day}" aria-hidden="true"><path pathLength="1" d="M7 9q14 10 27 24"/><path pathLength="1" d="M33 7Q18 19 6 34"/></svg>` : day===end ? `<svg class="round" viewBox="0 0 40 40" style="--i:${day}" aria-hidden="true"><path pathLength="1" d="M29 5C16-1 2 9 3 22s17 19 28 11S40 9 24 3"/></svg>` : ''}</li>` }).join('')}</ol></div>`,
    start(el) { if (!kit.still()) el.classList.add('draws'); kit.play(pen) }
  },{
    id:'names', name:t('Deine Serien','Your series'),
    html:`<ol style="--count:${Math.min(5,list.length)}">${list.slice(0,5).map((part,i) => `<li style="--size:${(1-i*.12).toFixed(2)};--tilt:${[-2,1.5,-1,2.5,-2][i]}deg"><p>${t(`${i+1}. Platz`,`${i+1}${['st','nd','rd'][i] ?? 'th'} place`)}</p><strong class="number" style="--long:${String(part.manga ? part.count : Math.max(1,Math.round(part.seconds/3600))).length}">${whole(part.manga ? part.count : Math.max(1,part.seconds/3600))}</strong><p>${part.manga ? t('Kapitel','chapters') : part.seconds<5400 ? t('Stunde','hour') : t('Stunden','hours')}</p><h3 data-fit>${escape(part.name)}</h3></li>`).join('')}</ol>`,
    start(el) { kit.row(el.querySelectorAll('li'),[{transform:'translateY(-120%) rotate(14deg)'},{transform:'none',offset:.6},{transform:'rotate(3deg)',offset:.8},{transform:'none'}],{gap:130,duration:800}); kit.play(door) }
  },times && {
    id:'year', name:t('Deine Tage','Your days'),
    html:`<div class="words"><h2>${t(`${whole(times.days)} rote Tage`,`${whole(times.days)} red-letter days`)}</h2><p class="text">${t(`So viele Feiertage hat kein Bundesland. Am vollsten war der ${kit.day(times.busiest.time)} mit ${kit.many(times.busiest.count,'Eintrag','Einträgen')}.`,`No country has that many holidays. The fullest was ${kit.day(times.busiest.time)} with ${kit.many(times.busiest.count,'entry','entries')}.`)}</p></div>
      <ol class="months">${times.daily.map((month,i) => `<li><h3>${kit.month(i)}</h3><div role="img" aria-label="${t(`${month.filter(Boolean).length} Tage`,`${month.filter(Boolean).length} days`)}">${'<i class="no"></i>'.repeat(lead(i))}${month.map((n,day) => `<i class="${n>4 ? 'much' : n>2 ? 'some' : n ? 'one' : ''} ${new Date(f.year,i,day+1).getTime()===times.busiest.time ? 'top' : ''}">${day+1}</i>`).join('')}</div></li>`).join('')}</ol>`,
    start(el) { kit.row(el.querySelectorAll('.months li'),[{opacity:0,transform:'scale(.86)'},{opacity:1,transform:'none'}],{gap:55,duration:380}); kit.play(riffle) }
  },quiz && {
    id:'doors', name:t('Rate mal','Take a guess'),
    html:`<svg class="town" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#17325c" d="M-400-300h2000v1000H-400z"/><circle cx="70" cy="96" r="46" fill="#fff3c9"/><g fill="#fff">${Array.from({length:90},(_,i) => { const roll = kit.dice(i+5); return `<circle cx="${(roll()*1600-200).toFixed(0)}" cy="${(roll()*640).toFixed(0)}" r="${(1.5+roll()*3).toFixed(1)}"/>` }).join('')}</g>
        <path fill="#0f2344" d="M-400 520l90-70 90 70v-90h120v-60l70-60 70 60v110h90V350l60-90 60 90v130h110v-80l80-60 80 60v90h120V360l70-70 70 70v130h100v-70l80-70 80 70v80h120v-90l70-60 70 60v300H-400z"/><g fill="#ffcf5c"><path d="M118 420h22v28h-22zM300 380h20v30h-20zM480 470h24v26h-24zM720 410h22v30h-22zM890 440h24v26h-24zM1040 470h20v26h-20zM-20 450h22v28h-22z"/></g><path fill="#f4f8ff" d="M-400 640q300-70 620-30t560-20 820 20v200H-400z"/></svg>
      <h2>${quiz.ask}</h2><ul>${quiz.options.map(({text,note = '',right},i) => `<li><button data-option><span class="behind"><em>${right ? '✓' : '✕'}</em>${note}</span><span class="door"><b>${22+i}</b><span data-fit>${escape(text)}</span></span></button></li>`).join('')}</ul><p class="text" role="status">${t('Mach ein Türchen auf.','Open one of the doors.')}</p>`,
    start(el) { kit.guess(el,quiz,() => kit.play(door)) }
  },best && {
    id:'picture', name:t('Beste Folge','Best episode'),
    html:`<div class="photo">${kit.photo(best,true)}</div><div class="under"><strong class="number">${point(best.score)}</strong><div><h2 data-fit>${escape(kit.title(best))}</h2><p class="text">${best.manga ? t('Dein Kapitel des Jahres.','Your chapter of the year.') : t('Dein Kalenderbild des Jahres.','Your calendar picture of the year.')} ${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}${real ? t(`, ${best.manga ? 'gelesen' : 'gesehen'} am ${kit.day(best.time)}`,`, ${best.manga ? 'read' : 'watched'} on ${kit.day(best.time)}`) : ''}.</p></div>
        <button class="key stamp open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>
      ${real ? `<ol class="strip" aria-hidden="true">${Array.from({length:days(new Date(best.time).getMonth())},(_,i) => `<li class="${i+1===new Date(best.time).getDate() ? 'here' : ''} ${new Date(f.year,new Date(best.time).getMonth(),i+1).getDay() ? '' : 'sunday'}">${i+1}</li>`).join('')}</ol>` : ''}`,
    start(el) { el.querySelector('.open').onclick = () => kit.player.visit(best) }
  },{
    id:'saying', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`<svg class="sun" viewBox="-100 -100 200 200" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">${Array.from({length:32},(_,i) => `<path d="${i%2 ? 'M0-58V-92' : 'M0-58q8-9 0-17t0-17'}" transform="rotate(${i*11.25})"/>`).join('')}<circle r="50"/><circle r="45" stroke-width="1"/><path d="M-24-12q8-9 17 0M7-12q9-9 17 0M0-8q-7 14-1 19 5 2 7-1M-19 21q19 17 38 0M-15 23q15 9 30 0"/></g><g fill="currentColor"><circle cx="-15" cy="-6" r="3.500"/><circle cx="16" cy="-6" r="3.500"/></g><g stroke="currentColor" stroke-width="1">${Array.from({length:9},(_,i) => `<path d="M${26+i*2.2} ${-30+i*5}l${12-Math.abs(i-4)*2} 5"/>`).join('')}</g></svg>
      <div><p class="weekday">${t('Bauernregel für','Farmer’s saying for')} ${f.year}</p><blockquote>${sayings(t)[f.type].replace(/, (?=[^,]*$)|: (?=[^:]*$)/,match => match.trim()+'<br>')}</blockquote><h2>${escape(kind.name)}</h2><p class="text">${kind.text}</p></div>`
  },song(kit),{
    id:'end', name:t('Dein Kalenderblatt','Your calendar sheet'),
    html:`<div class="keep">${souvenir('calendar',f)}</div><div><h2>${t('Das letzte Blatt','The last page')}</h2><p class="text">${t(`Dein Jahr auf einem Kalenderblatt. Der Farbstreifen zeigt, wem deine Zeit gehört hat. Der Block für ${f.year+1} hängt schon.`,`Your year on one calendar sheet. The coloured strip shows who got your time. The pad for ${f.year+1} is already on the wall.`)}</p>${kit.ending}</div>`,
    start(el) { kit.move(el.querySelector('.keep'),[{transform:'translateY(60%) rotate(24deg)',opacity:0},{transform:'none',opacity:1}],{duration:700,delay:200}); kit.after(el,620,() => kit.play(door)) }
  }]
}

// The page on top is torn off, on the way back it flies up again.
function travel({from, to, ahead}) {
  const page = ahead ? from : to, torn = [{transform:'none',offset:0},{transform:'translateY(1.500%) rotate(1.500deg)',offset:.22,easing:'cubic-bezier(.5,0,.8,.5)'},{transform:'translate(-22%,135%) rotate(-24deg)',offset:1}]
  page.style.zIndex = 2
  play(ahead ? rip : riffle)
  const animation = page.animate(torn,{duration:760,fill:'both',direction:ahead ? 'normal' : 'reverse'})
  animation.finished.then(() => { page.style.zIndex = '' },() => {})
  return [animation]
}

export default {fonts:{'Abril Fatface':'abril-fatface.woff2'}, scenes, travel}
