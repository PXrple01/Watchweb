// The receipt of a marathon: what is on the paper, the machine that prints it and the
// place in the history where all of them are kept, together with the slips of the reading
// nights, see night.js. When there is one says marathon.js.
import { $, $$, escape, icon, modal, t, titleOf, dialog, notify, duration, scoreText } from './ui.js'
import { historyRows, isManga } from './tracker.js'
import { GOAL, NIGHT, nights, receipt, receipts, setNights, setReceipts } from './marathon.js'
import { nightPaper, nightStub, stampNight } from './night.js'
import { amount, average, clock, date, laySlip, pair, progress, serial, whole } from './slip.js'
import { pixels } from './osd.js'
import { barcode, logo } from './card.js'
import { buildRecorder } from './recorder.js'
import { glide, usesRecorder } from './motion.js'
import { play } from './sound.js'

// White letters on black, like a recorder writes them into the picture
function band(text) {
  const {d,width} = pixels(text)
  return `<svg class="bon-band" viewBox="-6 -4 ${width+12} 15" aria-hidden="true"><path d="${d}"/></svg>`
}

// "limit" is the number of lines for episodes. A long evening does not fit on a phone.
function paper(id, bon, shows, {limit = Infinity, sample} = {}) {
  const total = amount(bon)
  const line = (sign, text, score) => `<li><i>${sign}</i><span>${escape(text)}</span><b>${scoreText(score)}</b></li>`
  let room = total>limit ? limit-1 : total
  const items = bon.shows.map(({id,name,episodes,ratings,arcs}) => {
    const show = shows.find(show => show.id===id), rows = episodes.slice(0,room), more = episodes.length-rows.length
    room -= rows.length
    return `<h3>${escape(name)}</h3><ul>
      ${rows.map(n => line(n,show?.episodes[n-1] ? titleOf(show.episodes[n-1]) : '',ratings[n])).join('')}
      ${more ? `<li><i>+</i><span>${more} ${t('weitere','more')}</span></li>` : ''}
      ${(show?.arcs ?? []).filter(arc => arc.id in arcs).map(arc => line('✓','Arc: '+titleOf(arc),arcs[arc.id])).join('')}</ul>`
  }).join('')
  const score = average(bon), number = serial(id)
  return `<div class="paper">
    <div class="bon-top"><svg viewBox="0 0 190 34" role="img" aria-label="Kassetto">${logo}<text x="58" y="29">Kassetto</text></svg><i></i></div>
    ${band('● MARATHON')}
    <div class="bon-date">${pair(date(bon.start,{weekday:t('short')}),`${clock(bon.start)}–${clock(bon.end)}`)}</div>
    ${items}
    <div class="bon-sums">${pair(t('Folgen','Episodes'),whole(total))}${pair(t('Laufzeit','Runtime'),t('ca. ','approx. ')+duration(bon.seconds))}
      ${pair(t('Bewertung','Rating'),score===null ? '–' : 'Ø '+scoreText(score))}</div>
    ${progress(bon)}
    <svg class="bon-code" viewBox="0 0 240 34" preserveAspectRatio="none" aria-hidden="true">${barcode(number,240,34)}</svg>
    <div class="bon-end">${number.replace(/(\d{4})/,'$1 ')}<br>${t('Bitte zurückspulen. Danke!','Please rewind. Thank you!')}</div>
    ${sample ? `<strong class="bon-sample">${t('Muster','Sample')}</strong>` : ''}
  </div>`
}

// Your last episodes or chapters as they would look on a paper. It is not kept.
function sample(shows, manga) {
  const own = shows.filter(show => !show.removed && isManga(show)===manga), now = Date.now(), goal = manga ? NIGHT : GOAL
  const show = historyRows(own)[0]?.show ?? own[0], minutes = manga ? 7 : 24
  const read = Object.keys(show.seen).map(Number).sort((a,b) => a-b).slice(-goal), list = read.length ? read : show.episodes.slice(0,goal).map(ep => ep.n)
  return receipt(list.map((n,i) => ({id:show.id,n,time:now-(list.length-1-i)*minutes*60*1000})),shows)
}

// The whole paper. "changed" is called after one was thrown away or came back. A paper that
// was just printed is not printed again.
function showReceipt(id, shows, changed, printed) {
  const night = nights()[id], bon = night ?? receipts()[id], [get,set] = night ? [nights,setNights] : [receipts,setReceipts]
  if (!bon) return
  dialog(night ? t('Lesenacht','Reading night') : t('Marathon-Bon','Marathon receipt'),
    `<div class="receipt bon ${night ? 'of-night' : ''} ${printed ? 'printed' : ''}">${night ? nightPaper(id,night,shows) : paper(id,bon,shows)}</div>
    <button class="btn muted toss">${icon('trash-2')}${night ? t('Zettel wegwerfen','Throw away') : t('Bon wegwerfen','Throw away')}</button>`,'till')
  if (!printed) play(night ? 'flip' : 'print')
  $('.toss',modal).onclick = () => {
    const {[id]:tossed,...rest} = get()
    set(rest)
    modal.close()
    changed()
    notify(night ? t('Zettel weggeworfen','Slip thrown away') : t('Bon weggeworfen','Receipt thrown away'),() => { set({...get(),[id]:tossed}); changed() })
  }
}

// Shows the paper of an evening that is over. A marathon is printed, a night is stamped.
export function deliver(id, shows, {changed, sound} = {}) {
  const night = nights()[id], open = () => showReceipt(id,shows,changed,true)
  if (night) stampNight(id,night,shows,{open,sound})
  else printReceipt(id,receipts()[id],shows,{open,sound})
}

// The machine comes up from the edge, prints and leaves.
function printReceipt(id, bon, shows, {example, open, sound} = {}) {
  const lying = laySlip(paper(id,bon,shows,{limit:5,sample:example}),{
    name:t('Marathon-Bon','Marathon receipt'), open,
    said:t(`Marathon beendet: ${amount(bon)} Folgen`,`Marathon finished: ${amount(bon)} episodes`)
  }), {slip,sheet,height,gap,calm} = lying
  if (calm) return
  // The machine stands on the lower edge, the paper comes out from behind it.
  const em = usesRecorder() ? Math.min(slip.clientWidth-24,400)/92 : 0, below = em*42, start = em ? 400 : 0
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
    at(start+1300,out,0),at(fall,out,0,'ease-in'),at(fall+280,6,-2.4,'ease-out'),at(end,0,-1.2)],{duration:end}).finished.then(()=>{ lying.busy = false },()=>{})
  $('.slip-close',slip).animate([{opacity:0},{opacity:0,offset:.9},{opacity:1}],{duration:end})
}

// All papers, the newest first. What you do not have yet is explained, with a sample.
export function renderReceipts(box, shows, {running, reading, changed}) {
  const bons = Object.entries(receipts()), slips = Object.entries(nights()), list = [...bons,...slips].sort(([a],[b]) => b-a)
  const live = text => `<p class="bons-live"><i></i>${text}</p>`, hint = (text, name, sign, label) => `<div class="bons-empty"><p>${text}</p>
    <button class="btn muted" data-try="${name}">${icon(sign)}${label}</button></div>`
  box.innerHTML = `<h2>${t('Marathons und Lesenächte','Marathons and reading nights')}${list.length ? ` <span>${list.length}</span>` : ''}</h2>
    ${running ? live(t(`Marathon läuft: ${running} Folgen`,`Marathon running: ${running} episodes`)) : ''}
    ${reading ? live(t(`Lesenacht läuft: ${reading} Kapitel`,`Reading night running: ${reading} chapters`)) : ''}
    ${list.length ? `<div class="bon-row">${list.map(([id,bon]) => `<button class="stub" data-bon="${id}">${nights()[id] ? nightStub(id,bon) : `<span class="paper">${band('MARATHON')}
        <small>${date(bon.start)}</small><strong>${amount(bon)} ${t('Folgen','episodes')}</strong><small>${duration(bon.seconds)}</small>
        <span>${bon.shows.map(part => escape(part.name)).join(', ')}</span></span>`}</button>`).join('')}</div>` : ''}
    <div class="bons-hints">${bons.length ? '' : hint(t('<b>Marathon:</b> Schau mindestens fünf Folgen am Stück und hake jede einzeln ab. 45 Minuten nach der letzten druckt der Videorekorder deinen Bon. Schnell nachgetragene Folgen zählen nicht mit.',
      '<b>Marathon:</b> Watch at least five episodes in one go and check off each of them. 45 minutes after the last one, the video recorder prints your receipt. Episodes you only catch up on do not count.'),
      'print','receipt',t('Probebon drucken','Print a sample'))}
    ${slips.length ? '' : hint(t('<b>Lesenacht:</b> Lies mindestens zehn Kapitel am Stück und hake jedes einzeln ab. 45 Minuten nach dem letzten stempelt die Leihbücherei deinen Zettel.',
      '<b>Reading night:</b> Read at least ten chapters in one go and check off each of them. 45 minutes after the last one, the lending library stamps your slip.'),
      'stamp','book-open',t('Probezettel stempeln','Stamp a sample'))}</div>`
  for (const button of $$('[data-bon]',box)) button.onclick = () => showReceipt(button.dataset.bon,shows,changed)
  for (const button of $$('[data-try]',box)) button.onclick = () => {
    if (button.dataset.try==='print') printReceipt(Date.now(),sample(shows,false),shows,{example:true,sound:true})
    else stampNight(String(Date.now()),sample(shows,true),shows,{example:true,sound:true})
  }
}
