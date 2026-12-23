// The receipt of a marathon: what is on the paper, the machine that prints it and the
// place in the history where all of them are kept. When there is one says marathon.js.
import { $, $$, escape, icon, modal, t, locale, titleOf, dialog, notify, duration, scoreText } from './ui.js'
import { historyRows } from './tracker.js'
import { receipt, receipts, setReceipts } from './marathon.js'
import { pixels } from './osd.js'
import { barcode, logo } from './card.js'
import { buildRecorder } from './recorder.js'
import { still, usesRecorder } from './motion.js'
import { play } from './sound.js'

const clock = time => new Date(time).toLocaleTimeString(locale(),{hour:t('2-digit','numeric'),minute:'2-digit'})
const date = (time, options) => new Date(time).toLocaleDateString(locale(),{day:'2-digit',month:'2-digit',year:'numeric',...options})
const whole = n => n.toLocaleString(locale())
const amount = bon => bon.shows.reduce((sum,part) => sum+part.episodes.length,0)

// White letters on black, like a recorder writes them into the picture
function band(text) {
  const {d,width} = pixels(text)
  return `<svg class="bon-band" viewBox="-6 -4 ${width+12} 15" aria-hidden="true"><path d="${d}"/></svg>`
}

// "limit" is the number of lines for episodes. A long evening does not fit on a phone.
function paper(id, bon, shows, {limit = Infinity, sample} = {}) {
  const total = amount(bon)
  const line = (sign, text, score) => `<li><i>${sign}</i><span>${escape(text)}</span><b>${scoreText(score)}</b></li>`
  const pair = (left, right) => `<p><span>${left}</span><span>${right}</span></p>`
  let room = total>limit ? limit-1 : total
  const items = bon.shows.map(({id,name,episodes,ratings,arcs}) => {
    const show = shows.find(show => show.id===id), rows = episodes.slice(0,room), more = episodes.length-rows.length
    room -= rows.length
    return `<h3>${escape(name)}</h3><ul>
      ${rows.map(n => line(n,show?.episodes[n-1] ? titleOf(show.episodes[n-1]) : '',ratings[n])).join('')}
      ${more ? `<li><i>+</i><span>${more} ${t('weitere','more')}</span></li>` : ''}
      ${(show?.arcs ?? []).filter(arc => arc.id in arcs).map(arc => line('✓','Arc: '+titleOf(arc),arcs[arc.id])).join('')}</ul>`
  }).join('')
  const scores = bon.shows.flatMap(part => [...Object.values(part.ratings),...Object.values(part.arcs)]).filter(Boolean)
  const average = scores.reduce((sum,score) => sum+Math.round(score*10),0)/scores.length/10
  // The black part of the bar was there before, the striped one is new. A few episodes of a
  // very long series would be too thin to see.
  const progress = bon.shows.map(({name,episodes,count,total}) => {
    const share = n => Math.max(0,Math.min(100,n/total*100)), now = Math.floor(share(count)*10)/10
    return `<div class="bon-progress">${pair(bon.shows.length>1 ? escape(name) : t('Fortschritt','Progress'),`${whole(count)} / ${whole(total)}`)}
      <div class="bon-bar"><i style="width:${share(count)}%"></i><i style="width:min(${share(count-episodes.length)}%,${share(count)}% - 7px)"></i></div>
      ${pair('+'+episodes.length,now.toLocaleString(locale())+' %')}</div>`
  }).join('')
  // Made of the time, like the number on the card. A scanner can read it.
  const number = String(Math.floor(id/1000)).slice(-8).padStart(8,'0')
  return `<div class="paper">
    <div class="bon-top"><svg viewBox="0 0 190 34" role="img" aria-label="Kassetto">${logo}<text x="58" y="29">Kassetto</text></svg><i></i></div>
    ${band('● MARATHON')}
    <div class="bon-date">${pair(date(bon.start,{weekday:t('short')}),`${clock(bon.start)}–${clock(bon.end)}`)}</div>
    ${items}
    <div class="bon-sums">${pair(t('Folgen','Episodes'),whole(total))}${pair(t('Laufzeit','Runtime'),t('ca. ','approx. ')+duration(bon.seconds))}
      ${pair(t('Bewertung','Rating'),scores.length ? 'Ø '+scoreText(average) : '–')}</div>
    ${progress}
    <svg class="bon-code" viewBox="0 0 240 34" preserveAspectRatio="none" aria-hidden="true">${barcode(number,240,34)}</svg>
    <div class="bon-end">${number.replace(/(\d{4})/,'$1 ')}<br>${t('Bitte zurückspulen. Danke!','Please rewind. Thank you!')}</div>
    ${sample ? `<strong class="bon-sample">${t('Muster','Sample')}</strong>` : ''}
  </div>`
}

// Your last episodes as they would look on a receipt. It is not kept.
function sample(shows) {
  const [{show}] = historyRows(shows.filter(show => !show.removed)), now = Date.now()
  const last = Object.keys(show.seen).map(Number).sort((a,b) => a-b).slice(-5)
  return receipt(last.map((n,i) => ({id:show.id,n,time:now-(last.length-1-i)*24*60*1000})),shows)
}

// The whole receipt. "changed" is called after one was thrown away or came back. A paper
// that was just printed is not printed again.
function showReceipt(id, shows, changed, printed) {
  const bon = receipts()[id]
  if (!bon) return
  dialog(t('Marathon-Bon','Marathon receipt'),`<div class="receipt bon ${printed ? 'printed' : ''}">${paper(id,bon,shows)}</div>
    <button class="btn muted toss">${icon('trash-2')}${t('Bon wegwerfen','Throw away')}</button>`,'till')
  if (!printed) play('print')
  $('.toss',modal).onclick = () => {
    const {[id]:tossed,...rest} = receipts()
    setReceipts(rest)
    modal.close()
    changed()
    notify(t('Bon weggeworfen','Receipt thrown away'),() => { setReceipts({...receipts(),[id]:tossed}); changed() })
  }
}

// The machine comes up from the edge, prints and leaves. The paper stays until you tap on
// it or next to it, and whatever lies next to it still gets that tap.
let dismiss
export function printReceipt(id, bon, shows, {example, changed, sound} = {}) {
  dismiss?.(true)
  const slip = document.createElement('aside')
  slip.className = 'slip'
  slip.setAttribute('aria-label',t('Marathon-Bon','Marathon receipt'))
  slip.innerHTML = `<div class="slip-bon"><i></i><div class="bon">${paper(id,bon,shows,{limit:5,sample:example})}</div>
      ${example ? '' : `<button class="slip-open" aria-label="${t('Ganzen Bon ansehen','Show the whole receipt')}"></button>`}
      <button class="slip-close" aria-label="${t('Schließen','Close')}">${icon('x')}</button></div>
    <p role="status">${t(`Marathon beendet: ${amount(bon)} Folgen`,`Marathon finished: ${amount(bon)} episodes`)}</p>`
  document.body.append(slip)
  // A paper that is too long for the screen hangs over the lower edge.
  const sheet = $('.slip-bon',slip), height = sheet.offsetHeight, gap = Math.min(18,slip.clientHeight-56-height), calm = still()
  sheet.style.bottom = gap+'px'
  let busy = !calm
  const outside = event => { if (!busy && !slip.contains(event.target)) leave() }
  const escape = event => { if (event.key==='Escape') leave() }
  const leave = dismiss = atOnce => {
    dismiss = null
    document.removeEventListener('pointerdown',outside,true)
    document.removeEventListener('keydown',escape)
    const gone = () => slip.remove()
    if (atOnce===true || still()) return gone()
    sheet.animate({transform:`translateY(${height+40}px) rotate(4deg)`},{duration:260,easing:'ease-in',fill:'forwards'}).finished.then(gone,gone)
  }
  document.addEventListener('pointerdown',outside,true)
  document.addEventListener('keydown',escape)
  $('.slip-close',slip).onclick = () => leave()
  if (!example) $('.slip-open',slip).onclick = () => { leave(true); showReceipt(id,shows,changed,true) }
  if (calm) return
  // The machine stands on the lower edge, the paper comes out from behind it.
  const em = usesRecorder() ? Math.min(slip.clientWidth-24,400)/92 : 0, below = em*42, start = em ? 400 : 0, glide = 'cubic-bezier(.22,.74,.24,1)'
  if (sound) setTimeout(()=>play('print'),start)
  if (em) {
    const machine = document.createElement('div'), away = {transform:`translateY(${below}px)`}, up = {transform:'none'}, whole = 2250
    machine.className = 'slip-machine'
    slip.append(machine)
    buildRecorder(machine,{x:slip.clientWidth/2,y:slip.clientHeight-em*14},em*50,'MARATHON')
    machine.animate([{...away,easing:glide},{...up,offset:340/whole},{...up,offset:1950/whole,easing:'ease-in'},away],{duration:whole})
      .finished.then(()=>machine.remove(),()=>{})
  }
  // Line by line with a short stop after the headline. Then the paper is torn off and falls.
  const out = -Math.max(0,Math.min(em*31,slip.clientHeight-gap-height-10)), hidden = height+gap-em*29.5, headline = hidden+.3*(out-hidden)
  const fall = em ? 1960 : 1301, end = fall+490
  const at = (time, y, turn, easing = 'linear') => ({offset:time/end,easing,transform:`translateY(${y}px) rotate(${turn}deg)`})
  sheet.animate([at(0,hidden+below,0,glide),at(em ? 340 : 0,hidden,0),at(start,hidden,0,'steps(5)'),at(start+330,headline,0),at(start+480,headline,0,'steps(12)'),
    at(start+1300,out,0),at(fall,out,0,'ease-in'),at(fall+280,6,-2.4,'ease-out'),at(end,0,-1.2)],{duration:end}).finished.then(()=>{ busy = false },()=>{})
  $('.slip-close',slip).animate([{opacity:0},{opacity:0,offset:.9},{opacity:1}],{duration:end})
}

// All receipts, the newest first. Without any there is an explanation and a sample.
export function renderReceipts(box, shows, {running, changed}) {
  const list = Object.entries(receipts()).sort(([a],[b]) => b-a)
  box.innerHTML = `<h2>${t('Marathon-Bons','Marathon receipts')}${list.length ? ` <span>${list.length}</span>` : ''}</h2>
    ${running ? `<p class="bons-live"><i></i>${t(`Marathon läuft: ${running} Folgen`,`Marathon running: ${running} episodes`)}</p>` : ''}
    ${list.length ? `<div class="bon-row">${list.map(([id,bon]) => `<button class="stub" data-bon="${id}"><span class="paper">${band('MARATHON')}
        <small>${date(bon.start)}</small><strong>${amount(bon)} ${t('Folgen','episodes')}</strong><small>${duration(bon.seconds)}</small>
        <span>${bon.shows.map(part => escape(part.name)).join(', ')}</span></span></button>`).join('')}</div>` :
    `<div class="bons-empty"><p>${t('Schau mindestens fünf Folgen am Stück und hake jede einzeln ab. 45 Minuten nach der letzten druckt Kassetto deinen Bon. Schnell nachgetragene Folgen zählen nicht mit.',
      'Watch at least five episodes in one go and check off each of them. 45 minutes after the last one, Kassetto prints your receipt. Episodes you only catch up on do not count.')}</p>
      <button class="btn muted try">${icon('receipt')}${t('Probebon drucken','Print a sample')}</button></div>`}`
  for (const button of $$('[data-bon]',box)) button.onclick = () => showReceipt(button.dataset.bon,shows,changed)
  const button = $('.try',box)
  if (button) button.onclick = () => printReceipt(Date.now(),sample(shows),shows,{example:true,sound:true})
}
