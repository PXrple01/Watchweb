// The slip of a reading night: ten or more chapters in one go. In the lending library every
// chapter gets a stamp with its time, and at the end the number stamp prints how many there
// were. When there is a reading night says marathon.js.
import { $, escape, scoreText, t, titleOf, duration } from './ui.js'
import { numberOf } from './tracker.js'
import { amount, average, clock, date, laySlip, pair, progress, serial } from './slip.js'
import { glide, stage, usesRecorder } from './motion.js'
import { eye, pitch, roll, shift, size, steps } from './space.js'
import { readyStamp, strike } from './stamp.js'
import { hush, play } from './sound.js'

// A slip always looks the same, so its picture may only depend on its number.
const dice = seed => () => (seed = seed*16807%2147483647)/2147483647
const round = n => Math.round(n*10)/10

// How the moon really looked in that night: 0 is a new moon, .5 a full one.
export const moonPhase = time => ((time-Date.UTC(2000,0,6,18,14))/864e5/29.530588853%1+1)%1
function moon(phase, x, y, r) {
  // The lit edge is half a circle, the border to the dark side half an ellipse.
  const waxing = phase<.5, bend = Math.cos(phase*2*Math.PI), middle = round(Math.abs(bend)*r)
  return `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#34407a"/><path transform="${waxing ? '' : 'scale(-1 1)'} rotate(18)" fill="#fff3c9"
    d="M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${middle} ${r} 0 0 ${bend>0 ? 0 : 1} 0 ${-r}"/></g>`
}

// A town of books at night. For every chapter that you read there is light in a window.
const spines = ['#33449a','#4a357f','#6d3568','#2b5f93','#86384f','#2f6a70']
function town(id, chapters, time) {
  const roll = dice(id%2147483646+1), books = [], windows = [], seat = t(204,236)
  for (let x=-3; x<303; ) {
    const wide = 10+roll()*9, high = 15+roll()*9+22*Math.min(1,Math.max(0,(x-105)/90)), top = 96-high
    books.push(`<path fill="${spines[Math.floor(roll()*spines.length)]}" d="M${round(x)} 96V${round(top)}h${round(wide-.8)}V96z"/>
      <path stroke="#ffffff66" d="M${round(x)} ${round(top+2.6)}h${round(wide-.8)}M${round(x)} ${round(top+4.6)}h${round(wide-.8)}"/>`)
    const columns = Math.floor((wide-3)/4), side = (wide-.8-columns*4+1.4)/2
    for (let row=0; row<Math.floor((high-8)/5.6); row++) for (let i=0; i<columns; i++) windows.push([round(x+side+i*4),round(top+7.5+row*5.6),roll()])
    // The cat has found a good place to look at the moon.
    if (x<seat && x+wide>=seat) books.push(`<path fill="#0e1330" transform="translate(${round(x+wide/2-6)} ${round(top)})"
      d="M2.500 0C1.500-4 3-7 5-8.500L4.700-12.500 6.600-11.200H8.600L10.500-12.500 10.300-8.800C12-6 11.800-2.500 11 0ZM3 0C-1 .4-3.500-1.200-2.800-4.500-1.800-2.200 0-2.300 3-1.800Z"/>`)
    x += wide
  }
  const lit = new Set([...windows].sort((a,b) => a[2]-b[2]).slice(0,chapters))
  const panes = which => windows.filter(one => lit.has(one)===which).map(([x,y]) => `M${x} ${y}h2.600v3.400h-2.600z`).join('')
  // No star shines through the letters.
  const stars = Array.from({length:15},(_,i) => `<circle cx="${round(i<4 ? 12+roll()*165 : 182+roll()*114)}" cy="${round(3+roll()*(i<4 ? 5 : 50))}" r="${round(.5+roll()*.7)}"/>`).join('')
  return `<svg class="loan-town" viewBox="0 0 300 96" role="img" aria-label="${t('Lesenacht','Reading night')}">
    <path fill="#1a2050" d="M0 0h300v96H0z"/><g fill="#c9d2ff">${stars}</g>${moon(moonPhase(time),266,24,12.500)}
    ${books.join('')}<path fill="#10153a" d="${panes(false)}"/><path fill="#ffd76b" d="${panes(true)}"/>
    <text x="14" y="42">${t('Lesenacht','Reading night')}</text><text class="small" x="16" y="57">${t('Kassetto Leihbücherei','Kassetto lending library')}</text></svg>`
}

// "limit" is the number of stamps. The full slip has room for all of them.
export function nightPaper(id, night, shows, {limit = Infinity, sample} = {}) {
  const total = amount(night), score = average(night)
  let room = total>limit ? limit-1 : total
  const items = night.shows.map(({id,name,episodes,times = [],ratings,arcs}) => {
    const show = shows.find(show => show.id===id), some = episodes.slice(0,room), more = episodes.length-some.length
    room -= some.length
    return `<h3>${escape(name)}</h3><ol class="loan-stamps">${some.map((n,i) => `<li><b>${show ? numberOf(show,n) : n}</b>${times[i] ? `<i>${clock(times[i])}</i>` : ''}${
      ratings[n] ? `<small>★ ${scoreText(ratings[n])}</small>` : ''}</li>`).join('')}${more ? `<li class="more"><b>+${more}</b><i>${t('weitere','more')}</i></li>` : ''}</ol>
      ${(show?.arcs ?? []).filter(arc => arc.id in arcs).map(arc => pair('✓ '+escape(titleOf(arc)),scoreText(arcs[arc.id]))).join('')}`
  }).join('')
  return `<div class="loan">${town(Number(id),total,night.end)}
    <div class="loan-head"><p>${date(night.start,{weekday:t('short','short')})}</p><p>${clock(night.start)}–${clock(night.end)}</p>
      <strong class="loan-mark"><b>${total}</b>${t('Kapitel','Chapters')}</strong></div>
    ${items}
    <div class="bon-sums">${pair(t('Lesezeit','Reading time'),t('ca. ','approx. ')+duration(night.seconds))}
      ${pair(t('Bewertung','Rating'),score===null ? '–' : 'Ø '+scoreText(score))}</div>
    ${progress(night)}
    <div class="bon-end">${serial(id).replace(/(\d{4})/,'$1 ')}<br>${t('Bitte leise umblättern. Danke!','Please turn the pages quietly. Thank you!')}</div>
    ${sample ? `<strong class="bon-sample">${t('Muster','Sample')}</strong>` : ''}
  </div>`
}

// The slip in the history
export const nightStub = (id, night) => `<span class="loan">${town(Number(id),amount(night),night.end)}<small>${date(night.start)}</small>
  <strong>${amount(night)} ${t('Kapitel','chapters')}</strong><small>${duration(night.seconds)}</small><span>${night.shows.map(part => escape(part.name)).join(', ')}</span></span>`

// The slip slides onto the desk and lies there like the open book in reading.js. The stamp
// prints the number, then the paper stands up for you.
const tilt = 40, turn = -5, distance = 1100
export function stampNight(id, night, shows, {example, open, sound} = {}) {
  const total = amount(night)
  const lying = laySlip(nightPaper(id,night,shows,{limit:12,sample:example}),{
    name:t('Zettel der Lesenacht','Slip of the reading night'), open:example ? null : open,
    said:t(`Lesenacht beendet: ${total} Kapitel`,`Reading night finished: ${total} chapters`)
  }), {slip,sheet,height,gap,calm} = lying
  if (calm) return
  const stamp = usesRecorder() ? readyStamp() : null, set = stage(), {animate,done} = set
  // Lying down the paper is shorter, so it can lie a little higher. Its near edge looks wider
  // and still has to fit into the window.
  const lift = -Math.min(70,Math.max(0,(innerHeight-height-gap)*.35)), small = Math.min(1,(slip.clientWidth-20)/(sheet.offsetWidth*1.36))
  const at = (y, x, z, scale = small) => ({transform:`translateY(${y}px) perspective(${distance}px) rotateX(${x}deg) rotateZ(${z}deg) scale(${scale})`})
  const slide = 620, hit = stamp ? slide+560 : slide-160, rise = stamp ? hit+330 : slide, end = rise+680
  animate(sheet,[at(height+gap+40,tilt,turn-5),at(lift,tilt,turn)],{duration:slide,easing:glide})
  animate(sheet,[at(lift,tilt,turn),at(0,0,-1.2,1)],{duration:end-rise,delay:rise,easing:'cubic-bezier(.45,0,.2,1)',fill:'forwards'})
  const mark = $('.loan-mark',sheet), hidden = [{opacity:0},{opacity:0}]
  if (stamp) {
    animate(mark,hidden,{duration:hit,fill:'backwards'})
    // Where the mark is, seen from the middle of the paper
    let [x,y] = [mark.offsetWidth/2-sheet.offsetWidth/2,mark.offsetHeight/2-height/2]
    for (let node = mark; node!==sheet; node = node.offsetParent) { x += node.offsetLeft; y += node.offsetTop }
    const {left,width,bottom} = slip.getBoundingClientRect(), foot = mark.offsetWidth/1.94, wide = sheet.offsetWidth
    const lies = steps(pitch(tilt),roll(turn)), paper = steps(shift(left+width/2,bottom-gap-height/2+lift),eye(distance),lies,size(small),shift(x,y),[foot,0,0,0, 0,0,foot,0, 0,foot,0,0, 0,0,0,1])
    const canvas = strike(set,{paper,turn:lies,depth:2400,top:0,side:-1,text:String(total),before:String(total-1),hit,
      edge:[-(wide/2+x)/foot,-(height/2+y)/foot,(wide/2-x)/foot,(height/2-y)/foot]})
    for (const node of [slip,canvas]) animate(node,[{translate:'0 0'},{translate:'0 3px'},{translate:'0 0'}],{duration:240,delay:hit,easing:'ease-out',fill:'none'})
  }
  animate($('.slip-close',slip),hidden,{duration:end-160,fill:'backwards'})
  if (sound) play('night',{hit:stamp ? hit : 0,rise})
  set.skipped = hush
  done(() => { lying.busy = false })
}

// While a reading night is running, a ribbon with the number of chapters hangs in the picture.
export const ribbon = chapters => `<div class="onair ribbon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 2A10.500 10.500 0 1 0 22 15.500 9 9 0 0 1 15 2Z"/></svg>${chapters}</div>`
