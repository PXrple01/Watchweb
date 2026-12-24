// Edition 3, the film reel: a premiere in an old picture palace.
import { souvenir } from './souvenirs.js'
import { tone, noise, clack, sheet, play } from '../sound.js'

const projector = (out, t, pitch = 1) => { for (let i=0; i<6; i++) clack(out,t+i*.042,.055,1.25*pitch) }
const reel = (out, t) => { for (let i=0; i<3; i++) projector(out,t+i*.252) }
const pop = (out, t) => { for (let i=0; i<7; i++) { const at = t+i*.05+Math.random()*.03; noise(out,at,.03,2100+Math.random()*900,900,.08,{q:1.3}); tone(out,at,.05,480+Math.random()*200,170,.05) } }
const curtain = (out, t) => { noise(out,t,1,420,1500,.09,{q:.6,attack:.45}); for (let i=0; i<6; i++) clack(out,t+.1+i*.11,.02,2) }
const paper = (out, t) => { sheet(out,t+.3,.4,.16); sheet(out,t+.8,.5,.1) }
const applause = (out, t) => { for (let i=0; i<34; i++) noise(out,t+i*.035+Math.random()*.03,.045,1500+Math.random()*1200,900,.045*(1-i/44),{q:1.1}) }

const bulbs = '<svg class="bulbs" aria-hidden="true"><rect width="100%" height="100%" rx="14"/><rect width="100%" height="100%" rx="14"/></svg>'
const laurel = '<svg viewBox="0 0 60 130" aria-hidden="true"><path d="M50 126C20 108 8 74 20 22" fill="none" stroke="currentColor" stroke-width="3"/><g fill="currentColor">'+
  [[43,117,-58],[29,104,-42],[19,87,-24],[14,68,-8],[14,48,6],[18,29,18]].map(([x,y,turn]) => `<path transform="translate(${x} ${y}) rotate(${turn})" d="M0 0c-13-3-17-12-14-23 10 3 16 12 14 23Z"/><path transform="translate(${x} ${y}) rotate(${turn+62})" d="M0 0c-12-3-15-11-12-20 9 3 14 11 12 20Z"/>`).join('')+'</g></svg>'

function scenes(kit) {
  const {f,t,escape,point,whole,head} = kit, {best,list,top,times} = f
  const quiz = kit.ask('month','amount','oldest'), kind = kit.kind
  // One evening at the cinema takes two hours and a bucket of five litres.
  const visits = Math.max(1,Math.ceil(f.seconds/7200)), litres = visits*5, tubs = litres/150
  const bags = Math.max(1,Math.round(litres/25)), room = tubs<1 ? t(`Damit ${bags===1 ? 'ist ein Rucksack' : `sind ${bags} Rucksäcke`} bis oben voll.`,`That fills ${kit.many(bags,'backpack','backpacks')} to the top.`) :
    t(`Damit ${tubs<1.5 ? 'ist eine Badewanne' : `sind ${tubs<10 ? point(tubs,tubs%1<.05 ? 0 : 1) : whole(tubs)} Badewannen`} randvoll.`,`That fills ${tubs<1.5 ? 'one bathtub' : `${tubs<10 ? point(tubs,tubs%1<.05 ? 0 : 1) : whole(tubs)} bathtubs`} to the brim.`)
  const reels = f.seconds*.456/1000
  const frames = Array.from({length:14},(_,i) => list[i%Math.min(list.length,5)])
  const order = [1,2,3,4,5,6,0], strongest = times && times.weekdays.indexOf(Math.max(...times.weekdays))
  const credit = (role, ...names) => `<div><dt>${role}</dt>${names.map(name => `<dd>${escape(name)}</dd>`).join('')}</div>`

  return [{
    id:'start', name:t('Zurückspulen','Rewind'),
    html:`<svg class="leader" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#cdc4ae" d="M-600-600h2200v1800H-600z"/><g class="weave"><path class="sweep" fill="#8f866f"/>
        <path d="M-600 300h2200M500-600v1800" stroke="#1d1a17" stroke-width="3"/><g fill="none" stroke="#fbf6e8" stroke-width="7"><circle cx="500" cy="300" r="236"/><circle cx="500" cy="300" r="204"/></g>
        <text class="month" x="500" y="418" text-anchor="middle">12</text></g><g class="scratches" stroke="#fffbee" stroke-width="1.500"><path/><path/><path/></g></svg>
      <div class="film"><ul>${frames.map(item => `<li>${kit.photo(item)}</li>`).join('')}</ul></div>
      <div class="low slate"><h1>${t('Dein Jahr','Your year')} ${f.year}</h1><p class="date"></p><div class="line"><button class="key plate" autofocus>${t('Zurückspulen','Rewind')}</button>
        <p class="text">${t('Zieh den Film nach unten zurück an den Anfang, oder halte die Taste.','Pull the film back down to its beginning, or hold the button.')}</p></div></div>`,
    start(el) {
      const find = selector => el.querySelector(selector), film = find('.film ul'), weave = find('.weave'), scratches = el.querySelectorAll('.scratches path')
      const rewind = kit.rewinder({button:find('.key'),sound:projector,
        draw(at,date,speed) {
          const month = date.getMonth(), part = date.getDate()/new Date(f.year,month+1,0).getDate(), a = part*Math.PI*2
          find('.month').textContent = month+1
          find('.sweep').setAttribute('d',part>=1 ? 'M-600-600h2200v1800H-600z' : `M500 300V-900A1200 1200 0 ${part>.5 ? 1 : 0} 1 ${(500+Math.sin(a)*1200).toFixed(1)} ${(300-Math.cos(a)*1200).toFixed(1)}Z`)
          film.style.transform = `translateY(${(-(1-at)*(100-100/14*4)).toFixed(3)}%)`
          find('.date').textContent = kit.day(date)
          // The picture trembles and the scratches jump while the film is running.
          if (!speed || kit.still()) return
          weave.setAttribute('transform',`translate(${(Math.random()*5-2.5).toFixed(1)} ${(Math.random()*5-2.5).toFixed(1)})`)
          for (const scratch of scratches) scratch.setAttribute('d',Math.random()<.4 ? `M${(Math.random()*1000).toFixed(0)}-600v1800` : '')
        },
        done() { weave.removeAttribute('transform'); find('.key').textContent = t('Film ab','Roll it'); find('.text').textContent = t('Bitte Platz nehmen. Die Vorstellung beginnt.','Please take your seats. The show is about to start.') }})
      kit.drag(find('.film'),(dx,dy) => rewind.push(dy*.34))
    }
  },{
    id:'time', name:t('Deine Zeit','Your time'),
    html:`<i class="beam"></i><i class="beam two"></i><div class="house"><p class="sign" aria-hidden="true">${[...'KASSETTO'].map(letter => `<span>${letter}</span>`).join('')}</p>
        <div class="marquee">${bulbs}<div class="panel"><p>${t('Heute im Programm','Now showing')}</p><strong class="huge">${whole(head.value)}</strong><h2>${head.unit}</h2><p>${head.line}</p></div></div></div>
      <ul class="bills">${kit.totals.slice(0,5).map(({value,label}) => `<li><b>${whole(value)}</b>${label}</li>`).join('')}</ul><p class="text">${kit.aside}</p>`,
    start(el) { kit.count(el.querySelector('.huge'),head.value,{delay:500}); if (!kit.still()) el.classList.add('opens') }
  },{
    id:'popcorn', name:'Popcorn',
    html:`<canvas aria-hidden="true"></canvas><button class="box" aria-label="${t('Popcorn poppen lassen','Pop some popcorn')}"></button><div class="badge"><strong class="huge">${whole(litres)}</strong><h2>${t('Liter Popcorn','litres of popcorn')}</h2>
        <p class="text">${t(`Im Kino wären das ${kit.many(visits,'Abend','Abende')} mit je einem großen Eimer. ${room}`,`At the cinema that would be ${kit.many(visits,'evening','evenings')} with one large bucket each. ${room}`)}</p>
        <p class="text quiet">${t(`Der Film dazu wäre ${reels<20 ? point(reels) : whole(reels)} Kilometer lang.`,`The film itself would be ${reels<20 ? point(reels) : whole(reels)} kilometres long.`)}</p></div>`,
    start(el) {
      const canvas = el.querySelector('canvas'), lying = document.createElement('canvas'), flying = []
      // Six drawn kernels are enough, turned around they all look different.
      const kernels = Array.from({length:6},(_,k) => {
        const sprite = Object.assign(document.createElement('canvas'),{width:120,height:120}), pen = sprite.getContext('2d'), roll = kit.dice(k+3)
        const lumps = Array.from({length:5},(_,i) => [60+Math.cos(i*1.257+k)*22,60+Math.sin(i*1.257+k)*20,17+roll()*9])
        for (const [grow,color] of [[3,'#a8722a'],[0,'#fff4cf']]) for (const [x,y,r] of lumps) { pen.fillStyle = color; pen.beginPath(); pen.arc(x,y,r+grow,0,7); pen.fill() }
        for (const [x,y,r] of lumps) { const shade = pen.createRadialGradient(x-r*.3,y-r*.4,1,x,y,r); shade.addColorStop(0,'#fffdf2'); shade.addColorStop(.6,'#fff0bd00'); shade.addColorStop(1,'#e2ac4d99'); pen.fillStyle = shade; pen.beginPath(); pen.arc(x,y,r,0,7); pen.fill() }
        pen.fillStyle = '#c98a2e'; pen.beginPath(); pen.ellipse(60,62,9,6,k,0,7); pen.fill()
        return sprite
      })
      let width = 0, height = 0, size = 0, ready = 0
      const total = 330, roll = kit.dice(f.year)
      const spots = Array.from({length:total},(_,i) => { const x = (roll()+roll()+roll())/1.5-1, high = (1-Math.abs(x)**1.6)*(i/total)**.7*(.8+roll()*.2); return {x,high,turn:roll()*6.3,kind:Math.floor(roll()*6),grow:.8+roll()*.4} })
      const place = i => { const {x,high,turn,kind,grow} = spots[i]; return {x:width*(.5+x*.47),y:height*.94-height*.64*high,turn,kind,size:size*grow} }
      const stamp = (pen, {x,y,turn,kind,size}) => { pen.save(); pen.translate(x,y); pen.rotate(turn); pen.drawImage(kernels[kind],-size/2,-size/2,size,size); pen.restore() }
      const paint = pen => { pen.clearRect(0,0,width,height); pen.drawImage(lying,0,0,width,height); for (const kernel of flying) stamp(pen,kernel) }
      const settle = kernel => stamp(lying.getContext('2d'),kernel)
      const pen = kit.surface(canvas,(pen,w,h) => {
        ;[width,height,size] = [w,h,Math.max(44,Math.min(w,h*2)*.082)]
        lying.width = canvas.width
        lying.height = canvas.height
        lying.getContext('2d').setTransform(canvas.width/w,0,0,canvas.width/w,0,0)
        flying.length = 0
        if (kit.still()) ready = total
        for (let i=0; i<ready; i++) settle(place(i))
        paint(pen)
      })
      const throwing = (from, speed) => flying.push({...from,...speed,home:from})
      let running = false
      const run = () => {
        if (running || kit.still()) return
        running = true
        kit.frame(el,(time,step) => {
          for (const due=Math.min(total,time/1700*total); ready<due; ) { const home = place(ready++); flying.push({...home,home,y:-size-Math.random()*height*.4,dx:0,dy:.5+Math.random()*.3,spin:Math.random()*.01-.005}) }
          for (let i=flying.length; i--; ) {
            const kernel = flying[i]
            kernel.dy += step*.0022
            kernel.y += kernel.dy*step
            kernel.x += kernel.dx*step
            kernel.turn += kernel.spin*step
            if (kernel.dy>0 && kernel.y>=kernel.home.y) { settle({...kernel,y:kernel.home.y}); flying.splice(i,1) }
          }
          paint(pen)
          return running = flying.length>0 || ready<total
        })
      }
      run()
      if (!kit.still()) for (const wait of [250,700,1150]) kit.after(el,wait,() => kit.play(pop))
      el.querySelector('.box').onclick = () => {
        kit.play(pop)
        for (let i=0; i<16; i++) { const from = place(total-1-Math.floor(Math.random()*200)); throwing({...from,y:height*.8},{dy:-.55-Math.random()*.55,dx:Math.random()*.24-.12,spin:Math.random()*.02-.01}) }
        run()
      }
    }
  },{
    id:'posters', name:t('Die Hauptrollen','The leading roles'),
    html:`<h2>${t('Die Hauptrollen','Starring')}</h2><ol style="--count:${Math.min(5,list.length)}">${list.slice(0,5).map((part,i) => `<li class="${i ? '' : 'first'}"><div class="frame">${i ? '' : bulbs}${kit.art(part)}</div><p><b data-fit>${escape(part.name)}</b>${part.manga ? kit.chapters(part.count) : kit.hours(Math.max(1,Math.round(part.seconds/3600)))}</p></li>`).join('')}</ol>`,
    start(el) { if (!kit.still()) el.classList.add('lights'); kit.after(el,300,() => kit.play('toggle')) }
  },times && {
    id:'hall', name:t('Deine Wochentage','Your weekdays'),
    html:`<div class="screen"><h2>${t(`Dein Kinotag ist der ${kit.weekday(strongest)}`,`Your movie day is ${kit.weekday(strongest)}`)}</h2>
        <p class="text">${times.night ? t(`Die längste Vorstellung: ${kit.episodes(times.night.count)} am ${kit.day(times.night.start)}, bis ${kit.clock(times.night.end)} Uhr.`,`The longest show: ${kit.episodes(times.night.count)} on ${kit.day(times.night.start)}, until ${kit.clock(times.night.end)}.`) : t('Jeder Platz steht für einen Teil deines Jahres.','Every seat stands for a part of your year.')}</p></div>
      <ol class="seats">${order.map((day,row) => { const taken = Math.round(times.weekdays[day]/times.weekdays[strongest]*18), seats = kit.shuffled(Array.from({length:18},(_,i) => i),f.year+row).slice(0,taken)
        return `<li class="${day===strongest ? 'most' : ''}" style="--row:${row}"><b>${kit.weekday(day,'short')}</b><span aria-hidden="true">${Array.from({length:18},(_,i) => `<i class="${seats.includes(i) ? 'taken' : ''}" style="--i:${i}"></i>`).join('')}</span><em>${whole(times.weekdays[day])}</em></li>` }).join('')}</ol>`,
    start(el) { if (!kit.still()) el.classList.add('fills') }
  },quiz && {
    id:'curtains', name:t('Rate mal','Take a guess'),
    html:`<h2>${quiz.ask}</h2><ul>${quiz.options.map(({text,note = '',item,right},i) => `<li><button data-option><span class="plate" data-fit>${escape(text)}</span><span class="opening"><span class="behind">${item && right ? kit.photo(item) : ''}<em>${note || (right ? '★' : '✕')}</em></span><i></i><i></i></span></button></li>`).join('')}</ul>
      <p class="text" role="status">${t('Hinter einem Vorhang steckt die Antwort.','The answer is behind one of the curtains.')}</p>`,
    start(el) { kit.guess(el,quiz,() => kit.play(curtain)) }
  },best && {
    id:'best', name:t('Beste Folge','Best episode'),
    html:`<div class="wide">${kit.photo(best,true)}<div class="prize">${laurel}<p><span>${best.manga ? t('Bestes Kapitel','Best chapter') : t('Beste Folge','Best episode')}</span><strong>${point(best.score)}</strong><span>${f.year}</span></p>${laurel}</div></div>
      <div class="foot"><h2>${t('„','“')}${escape(kit.title(best))}${t('“','”')}</h2><p class="text">${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}</p>
        <button class="key plate open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div>`,
    start(el) { el.querySelector('.open').onclick = () => kit.player.visit(best) }
  },{
    id:'award', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`<p class="and">${t('Und der Preis für dein Jahr geht an …','And the award for your year goes to …')}</p>
      <button class="envelope" title="${t('Umschlag noch einmal öffnen','Open the envelope again')}"><i class="inside"></i><span class="card"><small>${t('Zuschauertyp','Viewer type')} ${f.year}</small><b data-fit>${escape(kind.name)}</b></span><i class="front"></i><i class="flap"></i><i class="seal" aria-hidden="true">K</i></button>
      <p class="text">${kind.text}</p>`,
    start(el) {
      const envelope = el.querySelector('.envelope'), open = () => {
        envelope.classList.remove('opens')
        void envelope.offsetWidth
        envelope.classList.add('opens')
        kit.play(paper)
        kit.after(el,1000,() => kit.play(applause))
      }
      envelope.onclick = open
      kit.after(el,350,open)
    }
  },{
    id:'credits', name:t('Abspann','Credits'),
    html:`<div class="roll" data-scroll tabindex="0" aria-label="${t('Abspann','Credits')}"><div class="names"><h2>${t('Dein Jahr','Your year')} ${f.year}</h2>
        <dl>${credit(t('In der Hauptrolle','Starring'),top.name)}${list.length>1 ? credit(t('In weiteren Rollen','Also starring'),...list.slice(1,7).map(({name}) => name)) : ''}
        ${credit(t('Regie und Fernbedienung','Directed and remote-controlled by'),t('Du','You'))}
        ${kit.totals.map(({value,label}) => credit(label,whole(value))).join('')}
        ${f.average ? credit(t('Durchschnittsnote','Average score'),point(f.average)) : ''}${credit('Popcorn',t(`${whole(litres)} Liter`,`${whole(litres)} litres`))}</dl>
        <p>${f.fillers ? t(`Bei diesem Jahr kamen keine Filler zu Schaden. ${kit.many(f.fillers,'wurde','wurden')} sogar angeschaut.`,`No fillers were harmed during this year. ${whole(f.fillers)} of them were even watched.`) : t('Alle Rechte an diesem Jahr liegen bei dir.','All rights to this year are yours.')}</p>
        <h2 class="last">${t('Fortsetzung folgt','To be continued')}<br>${f.year+1}</h2></div></div>
      <div class="can">${souvenir('cinema',f)}<h2>${t('Dein Jahr als Filmrolle','Your year as a film reel')}</h2><p class="text">${t('Der bunte Ring zeigt, wem deine Zeit gehört hat.','The coloured ring shows who got your time.')}</p>${kit.ending}</div>`,
    start(el, arrived) {
      const roll = el.querySelector('.roll')
      let hands = false, at = 0
      for (const type of ['pointerdown','wheel','keydown','focus']) roll.addEventListener(type,() => { hands = true },{passive:true})
      if (kit.still()) return
      arrived.then(() => kit.frame(el,(time,step) => {
        if (hands) return false
        roll.scrollTop = at += step*.05
        return at<roll.scrollHeight-roll.clientHeight
      }))
    }
  }]
}

// An iris opens and closes, like between the scenes of a silent movie.
function travel({from, to, ahead}) {
  const closed = 'circle(0% at 50% 50%)', open = 'circle(72% at 50% 50%)'
  play(reel)
  if (ahead) return [to.animate([{clipPath:closed},{clipPath:open}],{duration:720,easing:'cubic-bezier(.5,0,.3,1)',fill:'both'})]
  from.style.zIndex = 1
  return [from.animate([{clipPath:open},{clipPath:closed}],{duration:560,easing:'cubic-bezier(.6,0,.5,1)',fill:'both'})]
}

export default {fonts:{'Limelight':'limelight.woff2','League Gothic':'league-gothic.woff2'}, scenes, travel}
