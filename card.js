// The member card of the video library. It adds up all series, collects the special
// stickers and keeps a box of eggs for the hidden surprises.
import { $, $$, escape, icon, modal, t, locale, titleOf, dialog, notify, duration, scoreText } from './ui.js'
import { overview, badges } from './badges.js'
import { special, vacant, egg, pasted } from './stickers.js'
import { secrets, finds } from './finds.js'
import { turnable, foil, still } from './motion.js'

// The name stays in your browser and, if you connected one, in your private repository.
const key = 'kassetto-name'
const clean = value => typeof value==='string' ? value.replace(/\s+/g,' ').trim().slice(0,24) : ''
let member
try { member = localStorage.getItem(key) ?? undefined } catch {}
if (member) member = clean(member)
// Undefined: never asked. Empty: you removed it, and that counts on every device.
export const memberName = () => member
export function setMemberName(value) {
  member = clean(value)
  try { localStorage.setItem(key,member) } catch {}
}

// A real Code 39 barcode. Any scanner app can read what it says.
const bars = {K:'wnnnnnnww',O:'wnnnwnnwn',N:'nnnnwnnww',A:'wnnnnwnnw',M:'wnwnnnnwn',I:'nnwnnwwnn','*':'nwnnwnwnn',
  0:'nnnwwnwnn',1:'wnnwnnnnw',2:'nnwwnnnnw',3:'wnwwnnnnn',4:'nnnwwnnnw',5:'wnnwwnnnn',6:'nnwwwnnnn',7:'nnnwnnwnw',8:'wnnwnnwnn',9:'nnwwnnwnn'}
export function barcode(text, width, height) {
  let x = 0
  const parts = []
  for (const sign of '*'+text+'*') {
    ;[...bars[sign]].forEach((size,i) => {
      const thick = size==='w' ? 2.5 : 1
      if (i%2===0) parts.push([x,thick])
      x += thick
    })
    x += 1
  }
  const scale = width/(x-1)
  return `<path fill="#111" d="${parts.map(([at,thick]) => `M${(at*scale).toFixed(2)} 0h${(thick*scale).toFixed(2)}v${height}h-${(thick*scale).toFixed(2)}z`).join('')}"/>`
}

// Three stripes run along the card and turn up to the right.
const stripe = d => {
  const cx = 566, bottom = 362, r = 130, s = Math.SQRT1_2
  return `M-20 ${bottom+d}H${cx}A${r+d} ${r+d} 0 0 0 ${(cx+s*(r+d)).toFixed(1)} ${(bottom-r+s*(r+d)).toFixed(1)}l400-400`
}
export const logo = '<path fill-rule="evenodd" transform="translate(9 0) skewX(-11)" d="M3 0H39Q42 0 42 3V29Q42 32 39 32H3Q0 32 0 29V3Q0 0 3 0M11 7a6 6 0 1 0 0 12h20a6 6 0 1 0 0-12ZM9 25l-1 4h26l-1-4ZM14.300 13a3.300 3.300 0 1 0-6.600 0 3.300 3.300 0 1 0 6.600 0ZM34.300 13a3.300 3.300 0 1 0-6.600 0 3.300 3.300 0 1 0 6.600 0ZM16 9h10v8H16z"/>'

// Text in a drawing does not wrap by itself.
function wrapped(text, length, rows) {
  const lines = ['']
  for (const word of text.split(' ')) {
    if (lines.at(-1) && (lines.at(-1)+' '+word).length>length) lines.push('')
    lines.push((lines.pop()+' '+word).trim())
  }
  return lines.length>rows ? [...lines.slice(0,rows-1),lines[rows-1].slice(0,length-1)+' …'] : lines
}
const block = (x, y, text, length, rows, step) => wrapped(text,length,rows).map((line,i) => `<tspan x="${x}" y="${y+i*step}">${escape(line)}</tspan>`).join('')

function front(totals, number, since, collected) {
  const name = member || t('Dein Name','Your name')
  // Long names become narrower, never wider than the room next to the photo.
  const size = Math.min(92,1120/name.length), {show} = totals.favourite ?? totals.manga ?? {}
  const figure = (x,value,label) => `<text class="figure" x="${x}" y="484">${value}</text><text class="label" x="${x}" y="514">${label}</text>`
  return `<svg viewBox="0 0 856 540">
    <path class="s1" d="${stripe(0)}"/><path class="s2" d="${stripe(24)}"/><path class="s3" d="${stripe(48)}"/>
    <g class="maker" transform="translate(44 42) scale(1.36)">${logo}<text x="58" y="29">Kassetto</text></g>
    <text class="label kind" x="812" y="70" text-anchor="end">${t('Mitgliedsausweis','Member card')}</text>
    <text class="label" x="252" y="160">${t('Mitglied','Member')}</text>
    <text class="name${member ? '' : ' empty'}" x="250" y="${170+size*.8}" font-size="${size.toFixed(1)}">${escape(name.toUpperCase())}</text>
    <text class="label" x="252" y="306">${t('Seit','Since')}</text><text class="field" x="252" y="336">${since}</text>
    <text class="label" x="452" y="306">${t('Nummer','Number')}</text><text class="field" x="452" y="336">${number}</text>
    ${figure(46,Math.floor(totals.seconds/3600).toLocaleString(locale()),t('Stunden','Hours'))}
    ${figure(290,totals.episodes.toLocaleString(locale()),t('Folgen','Episodes'))}
    ${figure(520,collected,'Sticker'+(t('','s')))}
  </svg><i class="kt-photo">${window.coverArt(show?.kind ?? 'member',show?.design[0])}</i><i class="seal"></i>`
}

function back(totals, album, number) {
  const {best,favourite} = totals
  return `<svg viewBox="0 0 856 540">
    <rect class="strip" y="42" width="856" height="88"/>
    <text class="label" x="44" y="176">${t('Beste Folge','Best episode')}</text>
    ${best ? `<text class="field">${block(44,206,`${titleOf(best.episode)}`,30,2,31)}</text>
    <text class="label" x="44" y="${titleOf(best.episode).length>30 ? 268 : 238}">${escape(best.show.name)} ${best.episode.n} · ${scoreText(best.score)}</text>` :
    `<text class="field" x="44" y="206">${t('Noch keine Bewertung','No ratings yet')}</text>`}
    <text class="label" x="44" y="316">${t('Lieblingsserie','Favourite series')}</text>
    <text class="field">${block(44,346,favourite ? favourite.show.name : '–',30,2,31)}</text>
    <g class="code" transform="translate(44 412)"><rect width="372" height="88" rx="6" fill="#fffdf6"/><g transform="translate(22 12)">${barcode('KONAMI',328,46)}</g>
      <text x="186" y="78" text-anchor="middle">${number}</text></g>
    <text class="label" x="812" y="506" text-anchor="end">${t('Bitte zurückspulen','Please rewind')}</text>
    ${pasted(album.filter(badge=>badge.earned),{x:462,y:152,width:362,height:318,columns:6,rows:5,size:3.6})}
  </svg>`
}

// "open" jumps to an episode, "replay" shows a surprise, "changed" saves the name. The place for
// the figures is filled by cabinet.js.
export function renderCard(library, shows, {open, replay, changed}) {
  const found = finds(), count = Object.keys(found).length
  const totals = overview(shows,count,secrets.length), album = badges(totals)
  const collected = album.filter(badge=>badge.earned).length, all = totals.arcs+collected
  const {favourite,manga,best} = totals, face = (favourite ?? manga)?.show, started = Number.isFinite(totals.first)
  // The first check mark gives you your number. It is the same on every device.
  const number = started ? String(Math.floor(totals.first/1000)).slice(-8).replace(/(\d{4})(\d{4})/,'$1 $2') : '0000 0000'
  const since = started ? new Date(totals.first).toLocaleDateString(locale(),{month:'2-digit',year:'numeric'}) : '–'
  const rows = [
    ['eye',t('Gesehene Zeit','Time watched'),duration(totals.seconds)],
    ['list-video',t('Folgen','Episodes'),`${totals.episodes.toLocaleString(locale())} / ${totals.allEpisodes.toLocaleString(locale())}`],
    ['film',t('Filme','Movies'),`${totals.films} / ${totals.allFilms}`],
    ...(totals.allChapters ? [['book-open',t('Kapitel','Chapters'),`${totals.chapters.toLocaleString(locale())} / ${totals.allChapters.toLocaleString(locale())}`]] : []),
    ['circle-check',t('Arcs abgeschlossen','Arcs completed'),`${totals.arcs} / ${totals.allArcs}`],
    ['star',t('Bewertungen','Ratings'),totals.ratings ? `${totals.ratings} · Ø ${scoreText(totals.average)}` : '0'],
    ['flame',t('Meiste Tage in Folge','Longest streak'),totals.streak+' '+(totals.streak===1 ? t('Tag','day') : t('Tage','days'))],
    ['play',t('Meiste Folgen an einem Tag','Most episodes in a day'),totals.busiest],
    ['bookmark',t('Lieblingsserie','Favourite series'),favourite ? escape(favourite.show.name) : '–'],
    ...(manga ? [['bookmark',t('Lieblingsmanga','Favourite manga'),escape(manga.show.name)]] : [])
  ]
  library.innerHTML = `<section class="member">
      <div class="card-stand">
        <button class="card kt-${face?.kind ?? 'member'}" data-print="${face?.design[0] ?? 0}" aria-pressed="false"
          aria-label="${t('Mitgliedsausweis','Member card')} · ${t('Umdrehen','Turn over')}">
          <span class="card-model"><span class="card-body">
            <span class="card-face card-front">${front(totals,number,since,all)}</span>
            <span class="card-face card-back">${back(totals,album,number)}</span>
          </span></span>
        </button>
        <div class="card-tools"><button class="btn muted turn-card">${icon('rotate-ccw')}${t('Umdrehen','Turn over')}</button>
          <button class="btn muted rename">${icon('pencil')}${member ? t('Name ändern','Change name') : t('Name eintragen','Add your name')}</button></div>
      </div>
      <dl class="totals">${rows.map(([sign,label,value]) => `<div>${icon(sign)}<dt>${label}</dt><dd>${value}</dd></div>`).join('')}
        ${best ? `<div>${icon('sparkles')}<dt>${t('Beste Folge','Best episode')}</dt><dd><button class="best">${escape(best.show.name)} ${best.episode.n} · ${scoreText(best.score)}</button></dd></div>` : ''}</dl>
    </section>
    <section class="cabinet"></section>
    <section class="album"><h2>${t('Besondere Sticker','Special stickers')} <span>${collected} / ${album.length}</span></h2>
      <ul>${album.map(({index,motif,name,how,now,goal,earned}) => `<li class="${earned ? 'earned' : ''}">${earned ? special(index,motif) : vacant(index)}
        <b>${t(...name)}</b><small>${t(...how)}</small>${!earned && goal>1 ? `<span class="meter"><i style="width:${now/goal*100}%"></i></span><em>${now.toLocaleString(locale())} / ${goal.toLocaleString(locale())}</em>` : ''}</li>`).join('')}</ul>
    </section>
    <section class="eggs"><h2>Easter Eggs <span>${count} / ${secrets.length}</span></h2>
      <p>${t('Auf der Seite sind Überraschungen versteckt. Tippe auf ein Ei, dann bekommst du einen Hinweis.','Surprises are hidden all over the page. Tap an egg to get a hint.')}</p>
      <div class="egg-box">${secrets.map(({id,motif,name},i) => `<button data-egg="${id}" aria-label="${found[id] ? t(...name) : t('Versteckt','Hidden')+' '+(i+1)}">${egg(i,found[id] && motif)}</button>`).join('')}</div>
      <div class="egg-note" role="status" hidden></div>
    </section>`

  const card = $('.card',library)
  card.turn = flipped => { card.dataset.flipped = String(flipped) }
  turnable(card,$('.card-body',card),point => {
    const code = $('.code rect',card).getBoundingClientRect()
    if (card.dataset.flipped==='true' && point.clientX>=code.left && point.clientX<=code.right && point.clientY>=code.top && point.clientY<=code.bottom) replay('barcode',{code,lines})
    else card.spin(1)
  })
  foil(card)
  $('.turn-card',library).onclick = () => card.spin(1)
  const lines = [[totals.episodes,t('Folgen','episodes')],[totals.films,t('Filme','movies')],[totals.chapters,t('Kapitel','chapters')],[all,'Sticker'+t('','s')],[1,t('Popcorn, süß','popcorn, sweet')]].filter(([count]) => count)
  $('.rename',library).onclick = () => rename(changed)
  if (best) $('.best',library).onclick = () => open(best.show,{n:best.episode.n})
  const note = $('.egg-note',library)
  for (const button of $$('[data-egg]',library)) button.onclick = () => {
    const secret = secrets.find(({id})=>id===button.dataset.egg), time = found[secret.id]
    for (const other of $$('[data-egg]',library)) other.setAttribute('aria-pressed',other===button)
    note.hidden = false
    note.innerHTML = time ? `<span><b>${t(...secret.name)}</b>${t('Gefunden am','Found on')} ${new Date(time).toLocaleDateString(locale())}</span>
      <button class="btn muted">${icon('play')}${t('Noch mal','Again')}</button>` : `<span><b>${t('Hinweis','Hint')} ${secrets.indexOf(secret)+1}</b>${t(...secret.hint)}</span>`
    if (time) $('button',note).onclick = () => replay(secret.id,secret.id==='barcode' ? {lines} : undefined)
    note.scrollIntoView({block:'nearest',behavior:still() ? 'auto' : 'smooth'})
  }
}

function rename(changed) {
  dialog(t('Dein Name','Your name'),`<form>
    <label>${t('Name auf dem Ausweis','Name on the card')}<input name="member" maxlength="24" autocomplete="nickname" value="${escape(member ?? '')}" autofocus></label>
    <p>${t('Der Name bleibt in deinem Browser. Wenn du Geräte abgleichst, liegt er auch in deinem privaten Repository.','The name stays in your browser. If you sync devices, it is also in your private repository.')}</p>
    <button class="btn primary">${icon('check')}${t('Speichern','Save')}</button></form>`)
  $('form',modal).onsubmit = event => {
    event.preventDefault()
    setMemberName(event.target.elements.member.value)
    modal.close()
    changed()
    notify(member ? t('Willkommen, ','Welcome, ')+member+'!' : t('Name entfernt','Name removed'))
  }
}
