// Edition 2, the mixtape: squared paper, a felt pen and a pencil that winds the tape back.
import { compact, reel, hub } from './souvenirs.js'
import { tone, noise, clack, sheet, play } from '../sound.js'

const ratchet = (out, t, pitch = 1) => { noise(out,t,.018,3100*pitch,2300*pitch,.16,{q:3}); clack(out,t,.05,1.7) }
const scribble = (out, t) => { for (let i=0; i<5; i++) noise(out,t+i*.07,.06,2400+i%2*900,1800,.05,{q:.8,attack:.02}) }
const lay = (out, t) => { sheet(out,t,.36,.09); clack(out,t+.4,.05,1.4) }
const hiss = (out, t) => { noise(out,t,1.4,5200,6400,.03,{type:'highpass',attack:.2}); clack(out,t,.4,.8); tone(out,t+.02,.1,120,70,.2) }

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
  },{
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
