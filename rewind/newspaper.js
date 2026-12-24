// Edition 10, the extra edition: the press runs backwards through the year, and every page is
// another part of the paper. Pictures are printed the way newspapers do it, in four grids of
// dots, so a magnifying glass finds what it finds on real paper.
import { souvenir } from './souvenirs.js'
import { tone, noise, thump, clack, bell } from '../sound.js'

const press = (out, t, pitch = 1) => { thump(out,t,.34); noise(out,t+.06,.09,2400*pitch,1300,.12,{q:1.4}); clack(out,t+.13,.1,1.6*pitch) }
const whirl = (out, t) => { for (let i=0; i<5; i++) noise(out,t+i*.12,.11,500+i*160,1500+i*300,.09,{q:.8,attack:.05}); thump(out,t+.68,.4) }
const snip = (out, t) => [0,.2,.4].forEach(at => { noise(out,t+at,.09,5200,2600,.13,{q:2}); clack(out,t+at+.08,.14,2.6) })
const ticker = (out, t) => { for (let i=0; i<11; i++) clack(out,t+i*.055+(i%3)*.012,.1,1.8+(i%4)*.2); bell(out,t+.72,1174,.9,.04) }
const stamp = (out, t) => { thump(out,t,.5); tone(out,t,.12,90,50,.2) }

const ink = '#1c1a19', paper = '#e9e6dc'
// Four inks, each grid turned by another angle
const free = (value, r, g, b) => Math.max(0,1-value-(1-Math.max(r,g,b))*.55)
const inks = [['#ffe000',0,(r,g,b) => free(b,r,g,b)],['#00a3dc',.262,(r,g,b) => free(r,r,g,b)],['#e5147d',1.309,(r,g,b) => free(g,r,g,b)],[ink,.785,(r,g,b) => (1-Math.max(r,g,b))**1.3]]

// One page for the press: name, date, a headline as wide as the page, a picture and grey text
function page({name, line, headline, picture, seed, dice}) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), w = 460, h = 640, roll = dice(seed)
  canvas.width = w
  canvas.height = h
  pen.fillStyle = paper
  pen.fillRect(0,0,w,h)
  pen.fillStyle = ink
  pen.textAlign = 'center'
  pen.font = '700 60px UnifrakturCook'
  pen.fillText(name,w/2,62,w-48)
  pen.fillRect(24,78,w-48,2)
  pen.fillRect(24,103,w-48,2)
  pen.font = '16px "Old Standard TT"'
  pen.fillText(line,w/2,97)
  pen.font = '100px "League Gothic"'
  const size = Math.min(176,100*(w-48)/pen.measureText(headline).width), top = 122+size*.86
  pen.font = `${size}px "League Gothic"`
  pen.fillText(headline,w/2,108+size*.82)
  if (picture) pen.drawImage(picture,24,top)
  const text = (x, y, wide, end) => { while (y<end) { const last = roll()<.16; pen.globalAlpha = .62; pen.fillRect(x,y,wide*(last ? .3+roll()*.5 : 1),2.4); y += last ? 14 : 7 } pen.globalAlpha = 1 }
  text(310,top+2,126,top+206)
  for (let i=0; i<3; i++) { pen.fillRect(24+i*143,top+222,126,i ? 13 : 17); text(24+i*143,top+250,126,h-40) }
  ;['#00a3dc','#e5147d','#ffe000',ink].forEach((color,i) => { pen.fillStyle = color; pen.beginPath(); pen.arc(w/2-27+i*18,h-18,5,0,7); pen.fill() })
  return canvas
}
function scenes(kit) {
  const {f,t,escape,point,whole,head,load,raster} = kit, {best,list,top,times,worst} = f, kind = kit.kind, {stage} = kit.player, upright = stage.clientWidth<stage.clientHeight
  const quiz = kit.ask('worst','arcs','weekday'), name = t('Das Abendband','The Daily Rewind'), headline = `${whole(head.value)} ${head.unit}`
  const hoursOf = part => Math.round(part.seconds/3600), amount = part => part.manga ? kit.chapters(part.count) : kit.hours(Math.max(1,hoursOf(part)))
  let number = 1
  const folio = section => `<p class="folio"><span>${section}</span><b aria-hidden="true">${name}</b><span>${t('Seite','Page')} ${++number}</span></p>`

  // The short reports of the front page. Every one of them is true.
  const book = f.books[0], arc = f.arc, reports = [
    f.episodes && [kit.episodes(f.episodes),t(`Vorneweg läuft ${top.name} mit ${kit.amount(top)}. ${f.films ? `Dazu ${kit.many(f.films,'kam ein Film','kamen Filme').replace('1 ','')}.` : ''}`,`${top.name} leads the way with ${kit.amount(top)}.`)],
    f.series.length && f.chapters && [kit.chapters(f.chapters),t(`Gelesen wurde auch, am meisten ${book.name}.`,`There was reading as well, mostly ${book.name}.`)],
    f.ratings && [kit.many(f.ratings,t('Bewertung','rating'),t('Bewertungen','ratings')),t(`Im Schnitt gab es ${point(f.average)} Punkte.${f.tens ? ` Die volle Zehn fiel ${f.tens===1 ? 'ein einziges Mal' : f.tens+' Mal'}.` : ' Eine volle Zehn war nicht dabei.'}`,`The average is ${point(f.average)} points.${f.tens ? ` A perfect ten was given ${f.tens===1 ? 'only once' : f.tens+' times'}.` : ' Not a single perfect ten.'}`)],
    f.arcs.length && [kit.many(f.arcs.length,t('Arc','arc'),t('Arcs','arcs')),arc ? t(`Den besten Eindruck hinterließ „${kit.titleOf(arc.arc)}“ aus ${arc.name}.`,`The best impression was left by “${kit.titleOf(arc.arc)}” from ${arc.name}.`) : t('Alle sind abgeschlossen, alle haben ihren Sticker.','All of them are complete, all of them got their sticker.')],
    times && [kit.many(times.days,t('Tag','day'),t('Tage','days')),t(`An so vielen Tagen lief etwas. Die längste Serie ohne Pause: ${kit.many(times.streak,'Tag','Tage')}.`,`That is how many days had something on. The longest run without a break: ${kit.many(times.streak,'day','days')}.`)],
    f.marathons.count && [kit.many(f.marathons.count,'Marathon',t('Marathons','marathons')),t(`Der längste ging über ${kit.episodes(f.marathons.longest)}.`,`The longest went on for ${kit.episodes(f.marathons.longest)}.`)]
  ].filter(Boolean)

  // Big presses print 90,000 copies an hour. The people are rounded down.
  const copies = f.seconds/3600*9e4, lands = [[800,t('im Vatikan','in Vatican City')],[4e4,t('in Liechtenstein','in Liechtenstein')],[39e4,t('auf Island','in Iceland')],[68e4,t('in Luxemburg','in Luxembourg')],[137e4,t('in Estland','in Estonia')],[212e4,t('in Slowenien','in Slovenia')],[39e5,t('in Kroatien','in Croatia')],[56e5,t('in Norwegen','in Norway')],[92e5,t('in Österreich','in Austria')],
    [106e5,t('in Schweden','in Sweden')],[18e6,t('in den Niederlanden','in the Netherlands')],[275e5,t('in Australien','in Australia')],[415e5,t('in Kanada','in Canada')],[49e6,t('in Spanien','in Spain')],[59e6,t('in Italien','in Italy')],[835e5,t('in Deutschland','in Germany')],[123e6,t('in Japan','in Japan')]]
  const land = lands.filter(([people]) => people<=copies).at(-1), many = copies>=1e6 ? kit.point(copies/1e6,copies<1e7 ? 1 : 0)+' '+(copies.toFixed()==='1000000' ? t('Million','million') : t('Millionen','million')) : whole(Math.round(copies/1000)*1000)

  const lead = list[1] && list[0].seconds-list[1].seconds, months = times && times.months.map(({seconds}) => seconds/3600), high = times && times.strongest
  const change = months && months.map((value,i) => i ? value-months[i-1] : 0), winner = months && change.indexOf(Math.max(...change)), loser = months && change.indexOf(Math.min(...change))
  const small = n => point(n,n<10 && n%1>.05 ? 1 : 0)

  return [{
    id:'start', name:t('Zurückspulen','Rewind'),
    html:`<canvas class="web" aria-hidden="true"></canvas><div class="band"><h1>${t('Stoppt die Maschinen! Und jetzt rückwärts.','Stop the presses! Now run them backwards.')}</h1><p class="date"></p><button class="key solid" autofocus>${t('Rückwärts drucken','Print backwards')}</button></div>`,
    start(el) {
      const date = el.querySelector('.date'), button = el.querySelector('.key'), blank = page({name,line:'',headline:'',seed:1,dice:kit.dice})
      let sheets = null, pen, size, at = 0, speed = 0
      kit.surface(el.querySelector('.web'),(on,w,h) => { pen = on; size = {w,h}; draw() })
      function draw() {
        const {w,h} = size, wide = w/(upright ? 1.12 : 2.5), tall = wide*640/460, now = at*12, rush = Math.min(1,speed*4200)
        pen.fillStyle = paper
        pen.fillRect(0,0,w,h)
        pen.save()
        pen.translate(w/2,h/2)
        pen.rotate(-.13)
        for (let lane=-2; lane<=2; lane++) {
          const shift = now+lane*.36, middle = Math.round(shift)
          for (let n=middle-2; n<=middle+2; n++) {
            const {sharp,soft} = sheets?.[((n+lane*4)%13+13)%13] ?? {sharp:blank}, place = [lane*wide-wide/2,(n-shift)*tall-tall/2,wide-3,tall-3]
            pen.globalAlpha = 1
            pen.drawImage(sharp,...place)
            if (soft && rush) { pen.globalAlpha = rush; pen.drawImage(soft,...place) }
          }
        }
        pen.restore()
      }
      Promise.all(list.slice(0,4).map(part => load(kit.picture(part)).then(img => {
        const canvas = document.createElement('canvas')
        canvas.width = 270
        canvas.height = 206
        raster(canvas.getContext('2d'),img,{w:270,h:206,step:4.6,focus:kit.focus(part),inks})
        return canvas
      }).catch(() => null))).then(pictures => {
        sheets = Array.from({length:13},(_,i) => {
          const day = i<12 ? new Date(f.year,12-i,0) : new Date(f.year,0,1), sharp = page({name,line:kit.day(day,{weekday:'long',day:'numeric',month:'long',year:'numeric'}),headline:i<12 ? kit.month(11-i) : t('Neujahr','New Year'),picture:pictures[i%pictures.length],seed:i+3,dice:kit.dice})
          return {sharp,soft:kit.smear(sharp)}
        })
        draw()
      })
      kit.rewinder({button,sound:press,
        draw(part,now,fast) { at = part; speed = fast; date.textContent = kit.day(now); date.style.setProperty('--slip',Math.min(1,fast*3000).toFixed(2)); if (size) draw() },
        done() { speed = 0; date.style.setProperty('--slip',0); draw(); kit.play(stamp); button.textContent = t('Zeitung holen','Get the paper') }})
    }
  },{
    id:'front', name:t('Titelseite','Front page'),
    html:`<header><p>${t('Ausgabe','Issue')}<b>${f.year}</b></p><h2>${name}</h2><p>${t('Preis','Price')}<b>${t('ein Jahr','one year')}</b></p></header>
      <p class="dateline"><span>${kit.day(new Date(f.year,11,31),{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</span><span>${t('Auflage: ein Stück','Print run: one copy')}</span></p>
      <h1 data-fit>${headline}</h1><div class="news"><figure><canvas aria-hidden="true"></canvas><figcaption>${escape(top.name)}, ${amount(top)}</figcaption></figure><div class="reports"><p class="lead">${head.line} ${kit.aside}</p>${reports.slice(0,upright ? 6 : 5).map(([title,text]) => `<article><h3 aria-level="2">${title}</h3><p>${escape(text)}</p></article>`).join('')}</div></div>`,
    start(el) { kit.play(whirl); kit.print(el.querySelector('canvas'),kit.picture(top),{step:4.4,focus:kit.focus(top),inks}) }
  },{
    id:'copies', name:t('So viel Papier','That much paper'),
    html:`<canvas class="chain" aria-hidden="true"></canvas>${folio(t('Druckerei','Printing plant'))}<div class="words"><h1 data-fit>${many} ${t('Zeitungen','newspapers')}</h1><p class="text">${t('So viele druckt eine große Rotation in deiner Zeit.','This is how many a big press prints in your time.')} ${land ? t(`Eine für jeden Menschen ${land[1]}.`,`One for everybody ${land[1]}.`) : ''}</p></div>`,
    start(el) { kit.play(press); conveyor(kit,el,page({name,line:kit.day(new Date(f.year,11,31),{day:'numeric',month:'long',year:'numeric'}),headline,seed:5,dice:kit.dice}),top) }
  },{
    id:'sport', name:t('Tabelle','League table'),
    html:`${folio(t('Sport','Sports'))}<h1 data-fit ${top.name.length>24 ? 'class="lines"' : ''}>${escape(list[1] ? t(`${top.name} ist Meister`,`${top.name} takes the title`) : t(`${top.name} ohne Gegner`,`${top.name} unopposed`))}</h1>
      <p class="text">${list[1] ? lead>=3600 ? t(`${kit.hours(Math.round(lead/3600))} Vorsprung vor ${escape(list[1].name)}. Da kam keiner mehr ran.`,`${kit.hours(Math.round(lead/3600))} ahead of ${escape(list[1].name)}. Nobody could catch up.`) : t(`Hauchdünn vor ${escape(list[1].name)}. Das Zielfoto musste entscheiden.`,`Just ahead of ${escape(list[1].name)}. It took a photo finish.`) : t('Eine Serie, ein Jahr, ein Titel.','One series, one year, one title.')}</p>
      <div class="league"><table style="--rows:${Math.min(list.length,7)}"><thead><tr><th scope="col">${t('Platz','Place')}</th><th scope="col">${top.manga ? 'Manga' : t('Serie','Series')}</th><th scope="col">${top.manga ? t('Kapitel','Chapters') : t('Folgen','Episodes')}</th><th scope="col">${t('Stunden','Hours')}</th><th scope="col">${t('Note','Score')}</th></tr></thead><tbody>${list.slice(0,7).map((part,i) => `<tr><td>${i+1}</td><th scope="row">${escape(part.name)}</th><td>${whole(part.count)}</td><td>${small(part.seconds/3600)}</td><td>${point(part.average)}</td></tr>`).join('')}</tbody></table><div class="cup">${kit.object(top)}</div></div>`,
    start(el) {
      kit.play('cheer')
      kit.row(el.querySelectorAll('tbody tr'),[{transform:'translateX(-60px)',opacity:0},{transform:'none',opacity:1}],{gap:80,delay:600,duration:420})
      kit.move(el.querySelector('.cup'),[{transform:'translateY(60%) rotate(-16deg) scale(.6)',opacity:0},{transform:'none',opacity:1}],{delay:700,duration:800,easing:'cubic-bezier(.2,1.5,.4,1)'})
    }
  },times && {
    id:'market', name:t('Börse','Stock market'),
    html:`${folio(t('Börse','Markets'))}<h1 data-fit>${t(`${kit.month(high)} schließt auf Jahreshoch`,`${kit.month(high)} closes at a record high`)}</h1>
      <p class="text">${winner && loser && change[winner]>0 && change[loser]<0 ? t(`Der größte Sprung nach oben kam im ${kit.month(winner)} mit ${kit.hours(Math.max(1,Math.round(change[winner])))} mehr. Im ${kit.month(loser)} ging es am steilsten bergab.`,`The biggest jump came in ${kit.month(winner)} with ${kit.hours(Math.max(1,Math.round(change[winner])))} more. ${kit.month(loser)} saw the steepest fall.`) : t('Gehandelt wird in Stunden.','Trading is in hours.')}</p>
      ${chart(kit,months,high,upright)}<ol class="values">${months.map((value,i) => `<li class="${i===high ? 'high' : ''}">${kit.month(i,'short').replace('.','')}<b>${small(value)}</b></li>`).join('')}</ol><p class="unit">${t('Stunden pro Monat','Hours per month')}</p>`,
    start(el) { kit.play(ticker) }
  },quiz && {
    id:'coupon', name:t('Preisfrage','Prize question'),
    html:`${folio(t('Rätsel','Puzzles'))}<h1>${quiz.ask}</h1><ul>${quiz.options.map(({text,note = ''},i) => `<li><button data-option><svg class="cutter" viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round"><circle cx="9" cy="10" r="6"/><circle cx="9" cy="30" r="6"/><path d="M14 13.500L37 27M14 26.500L37 13"/></g></svg><span>${t('Antwort','Answer')} ${'ABC'[i]}</span><b data-fit>${escape(text)}</b><em>${note || '&nbsp;'}</em></button></li>`).join('')}</ul><p class="text" role="status">${t('Den richtigen Abschnitt bitte ausschneiden.','Please cut out the right coupon.')}</p>`,
    start(el) { kit.guess(el,quiz,() => kit.play(snip)) }
  },best && {
    id:'review', name:t('Beste Folge','Best episode'),
    html:`${folio(t('Kultur','Arts'))}<div class="spread"><div class="print"><canvas class="picture"></canvas><div class="loupe" aria-hidden="true"><canvas></canvas></div></div><div class="words"><strong>${point(best.score)}</strong><h1 data-fit>${escape(kit.title(best))}</h1><p class="text">${t(`${best.manga ? 'Das beste Kapitel' : 'Die beste Folge'} des Jahres, einstimmig gewählt von einer Jury aus einer Person:`,`The best ${best.manga ? 'chapter' : 'episode'} of the year, chosen unanimously by a jury of one:`)} ${escape([best.name,best.arc && kit.titleOf(best.arc),kit.place(best)].filter(Boolean).join(', '))}.</p><button class="key solid open">${best.manga ? t('Noch einmal lesen','Read it again') : t('Noch einmal ansehen','Watch it again')}</button></div></div>`,
    start(el) {
      const zoom = 3, field = el.querySelector('.print'), picture = el.querySelector('.picture'), loupe = el.querySelector('.loupe'), lens = loupe.querySelector('canvas')
      let x = .62, y = .42, touched = false, ready = false, pen
      kit.surface(lens,on => { pen = on; show() })
      function show() {
        loupe.style.left = x*100+'%'
        loupe.style.top = y*100+'%'
        if (!ready) return
        const wide = lens.clientWidth, part = picture.width/picture.clientWidth, from = wide/zoom*part
        pen.fillStyle = paper
        pen.fillRect(0,0,wide,wide)
        pen.drawImage(picture,x*picture.width-from/2,y*picture.height-from/2,from,from,0,0,wide,wide)
      }
      kit.play(whirl)
      kit.print(picture,kit.picture(best),{step:4,focus:kit.focus(best),zoom:1.5,inks}).then(() => { ready = !!picture.width; show() })
      const follow = e => { const box = field.getBoundingClientRect(); touched = true; x = Math.min(1,Math.max(0,(e.clientX-box.left)/box.width)); y = Math.min(1,Math.max(0,(e.clientY-box.top)/box.height)); show(); return 0 }
      kit.grab(field,follow,follow)
      field.addEventListener('pointermove',e => { if (e.pointerType==='mouse') follow(e) })
      if (!kit.still()) kit.frame(el,now => { if (touched) return false; x = .56+.24*Math.cos(now/2100); y = .44+.2*Math.sin(now/1500); show() })
      el.querySelector('.open').onclick = () => kit.player.visit(best)
    }
  },{
    id:'ads', name:t('Dein Zuschauertyp','Your viewer type'),
    html:`${folio(t('Kleinanzeigen','Small ads'))}<div class="board"><section class="wanted"><p>${t('Gesucht und gefunden','Wanted and found')}</p><h1 data-fit>${escape(kind.name)}</h1><p class="text">${kind.text}</p></section>${[
      [t('Suche','Wanted:'),t('jemanden, der bei „nur noch eine Folge“ rechtzeitig Nein sagt. Bitte vor Mitternacht melden.','someone who says no in time to “just one more episode”. Please call before midnight.')],
      [t('Tausche','Swap'),t(`${kit.nonstop} Sofazeit gegen genau dasselbe noch einmal.`,`${kit.nonstop} on the couch for exactly the same again.`)],
      f.fillers>4 && [t('Verschenke','Free:'),t(`${whole(f.fillers)} Filler, einmal geschaut, guter Zustand. Nur an Selbstabholer.`,`${whole(f.fillers)} fillers, watched once, good condition. Collection only.`)],
      worst && [t('Entlaufen','Missing:'),t(`${worst.untitled ? `${kit.place(worst)} von ${worst.name}` : `„${kit.title(worst)}“ von ${worst.name}`}, zuletzt gesehen mit ${point(worst.score)} Punkten. Muss nicht zurück.`,`${worst.untitled ? `${kit.place(worst).toLowerCase()} of ${worst.name}` : `“${kit.title(worst)}” from ${worst.name}`}, last seen with ${point(worst.score)} points. No need to return it.`)],
      times?.latest && [t('Verloren','Lost:'),t(`ein paar Stunden Schlaf, am ${kit.day(times.latest.time)} gegen ${kit.clock(times.latest.time)} Uhr. Finder darf sie behalten.`,`a few hours of sleep, on ${kit.day(times.latest.time)} around ${kit.clock(times.latest.time)}. Finders keepers.`)],
      f.ratings>9 && [t('Biete','For sale:'),t(`${whole(f.ratings)} Bewertungen, alle selbst vergeben, im Schnitt ${point(f.average)}.`,`${whole(f.ratings)} ratings, all handmade, ${point(f.average)} on average.`)],
      [t('Freier Platz','Free seat'),t('neben mir auf dem Sofa. Einzige Bedingung: keine Spoiler.','next to me on the couch. One condition: no spoilers.')],
      [t('Grüße','Greetings'),t('an alle, die den Vorspann nie überspringen.','to everyone who never skips the opening.')]
    ].filter(Boolean).slice(0,6).map(([word,text]) => `<p class="ad"><b>${word}</b> ${escape(text)}</p>`).join('')}</div>`,
    start(el) { kit.play(stamp); kit.row(el.querySelectorAll('.ad'),[{opacity:0},{opacity:1}],{gap:90,delay:700,duration:300}) }
  },{
    id:'end', name:t('Deine Zeitung','Your newspaper'),
    html:`<div class="keep">${souvenir('newspaper',f)}</div><div class="words"><h1>${t('Deine Zeitung','Your newspaper')}</h1><p class="text">${t(`Mehr stand ${f.year} nicht drin. Die nächste Ausgabe erscheint in einem Jahr.`,`That was all the news of ${f.year}. The next issue comes out in a year.`)}</p>${kit.ending}</div>`,
    start(el) { kit.play(whirl); kit.move(el.querySelector('.keep'),[{transform:'translateY(-70cqh) rotate(-28deg)'},{transform:'translateY(0) rotate(-5deg)',offset:.72},{transform:'translateY(-2.500cqh) rotate(-3deg)',offset:.84},{transform:'translateY(0) rotate(-5deg)'}],{delay:250,duration:900,easing:'ease-in'}) }
  }]
}

// The hours of the months as a share price
function chart(kit, months, high, upright) {
  const [w,h] = upright ? [900,560] : [1200,400], most = Math.max(...months), step = [1,2,5,10,20,25,50,100,200,500].find(n => most/n<=4.4) ?? 1000, y = value => h-16-(h-70)*value/most, x = i => (i+.5)/12*w
  const line = months.map((value,i) => `${x(i).toFixed(1)} ${y(value).toFixed(1)}`)
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v9" stroke="#1c1a19" stroke-width="2.400"/></pattern></defs>
    <g class="grid">${Array.from({length:Math.floor(most/step)},(_,i) => `<path d="M0 ${y((i+1)*step).toFixed(1)}H${w}"/>`).join('')}</g><path d="M0 ${h-16}L${line[0]} ${line.map(p => 'L'+p).join('')}L${w} ${h-16}z" fill="none"/>
    <path class="area" d="M${x(0)} ${h-16}L${line.join('L')}L${x(11)} ${h-16}z" fill="url(#hatch)"/><path class="price" pathLength="1" d="M${line.join('L')}"/><path class="floor" d="M0 ${h-16}H${w}"/></svg><i class="peak" style="left:${(x(high)/w*100).toFixed(2)}%;--y:${(y(months[high])/h).toFixed(4)}"></i>`
}

// Fresh copies hang on a chain and fly from the far end of the hall to the front.
function conveyor(kit, el, front, top) {
  const upright = el.clientWidth<el.clientHeight, path = upright ? [[1.1,.12,.5,.04,.0,.06,.12,.24],[.12,.24,.26,.48,.7,.12,1.34,.54]] : [[1.1,.15,.62,.06,.05,.06,.09,.25],[.09,.25,.13,.46,.72,.08,1.24,.42]], table = [], copy = document.createElement('canvas'), half = copy.getContext('2d')
  const at = t => { const [a,b,c,d,e,g,i,j] = path[t<1 ? 0 : 1], u = t%1, v = 1-u, mix = (p,q,r,s) => p*v*v*v+3*q*v*v*u+3*r*v*u*u+s*u*u*u; return [mix(a,c,e,i),mix(b,d,g,j),.13+.87*(t/2)**2.4] }
  // The front page folded once, with its fold at the bottom
  copy.width = 460
  copy.height = 340
  half.drawImage(front,0,0)
  const shade = half.createLinearGradient(0,0,460,0)
  shade.addColorStop(0,'#0003')
  shade.addColorStop(.12,'#0000')
  shade.addColorStop(1,'#0000')
  half.fillStyle = shade
  half.fillRect(0,0,460,340)
  kit.load(kit.picture(top)).then(img => { half.fillStyle = paper; half.fillRect(24,205,412,135); kit.raster(half,img,{x:24,y:210,w:412,h:130,step:5,focus:kit.focus(top),inks}) }).catch(() => {})
  let pen, size, long = 0
  kit.surface(el.querySelector('.chain'),(on,w,h) => {
    pen = on
    size = {w,h}
    table.length = long = 0
    let [px,py] = at(0)
    for (let i=0; i<=500; i++) { const time = Math.min(1.9999,i/250), [x,y,s] = at(time); long += Math.hypot((x-px)*w,(y-py)*h)/s; table.push([long,time]); px = x; py = y }
    draw(0)
  })
  function draw(shift) {
    const {w,h} = size, wide = upright ? w*.52 : Math.min(w,h*1.5)*.32, gap = wide*.62, count = Math.floor(long/gap)
    pen.clearRect(0,0,w,h)
    pen.strokeStyle = '#0b5f80'
    for (let i=0; i<500; i+=5) { const [x,y,s] = at(Math.min(1.9999,i/250)), [nx,ny] = at(Math.min(1.9999,(i+5)/250)); pen.lineWidth = Math.max(1.5,s*wide*.045); pen.beginPath(); pen.moveTo(x*w,y*h); pen.lineTo(nx*w,ny*h); pen.stroke() }
    let n = 0
    for (let i=0; i<count; i++) {
      const way = (i+shift%1)*gap
      while (n<table.length-1 && table[n][0]<way) n++
      const [x,y,s] = at(table[n][1]), [nx,ny] = at(Math.min(1.9999,table[n][1]+.02)), turn = Math.atan2((ny-y)*h,(nx-x)*w), side = Math.cos(turn), big = wide*s
      pen.setTransform(1,0,0,1,0,0)
      const fine = pen.canvas.width/w
      pen.setTransform(fine*(.5+.5*Math.abs(side))*1.02,fine*side*.16,fine*-.1*side,fine,x*w*fine,y*h*fine)
      pen.fillStyle = '#063d5466'
      pen.fillRect(-big*.46,big*.07,big,big*.74)
      pen.drawImage(copy,-big/2,big*.03,big,big*.74)
      pen.fillStyle = '#0a3a4e'
      pen.fillRect(-big*.06,-big*.05,big*.12,big*.13)
    }
    pen.setTransform(pen.canvas.width/w,0,0,pen.canvas.width/w,0,0)
  }
  if (!kit.still()) kit.frame(el,now => draw(now/190))
}

// The spinning paper of old films
function travel({from, to, ahead}) {
  const far = {transform:'rotate(-760deg) scale(.02)'}, timing = {duration:860,fill:'both'}
  if (!ahead) from.style.zIndex = 2
  return [ahead ? to.animate([far,{transform:'none'}],{...timing,easing:'cubic-bezier(.3,.5,.3,1)'}) : from.animate([{transform:'none'},far],{...timing,easing:'cubic-bezier(.7,0,.7,.5)'})]
}

export default {fonts:{'UnifrakturCook/700':'unifrakturcook-700.woff2','League Gothic':'league-gothic.woff2','Old Standard TT/400':'old-standard-tt-400.woff2','Old Standard TT/700':'old-standard-tt-700.woff2'}, scenes, travel}
