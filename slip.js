// A paper that comes up from the lower edge and waits there: the receipt of a marathon, see
// receipt.js, the slip of a reading night, see night.js, or the ticket after the last episode,
// see onward.js. Here is what they have in common.
import { $, escape, icon, t, locale } from './ui.js'
import { still } from './motion.js'

export const clock = time => new Date(time).toLocaleTimeString(locale(),{hour:t('2-digit','numeric'),minute:'2-digit'})
export const date = (time, options) => new Date(time).toLocaleDateString(locale(),{day:'2-digit',month:'2-digit',year:'numeric',...options})
export const whole = n => n.toLocaleString(locale())
export const amount = bon => bon.shows.reduce((sum,part) => sum+part.episodes.length,0)
export const pair = (left, right) => `<p><span>${left}</span><span>${right}</span></p>`

export function average(bon) {
  const scores = bon.shows.flatMap(part => [...Object.values(part.ratings),...Object.values(part.arcs)]).filter(Boolean)
  return scores.length ? scores.reduce((sum,score) => sum+Math.round(score*10),0)/scores.length/10 : null
}
// The black part of the bar was there before, the striped one is new. A few episodes of a
// very long series would be too thin to see.
export const progress = bon => bon.shows.map(({name,episodes,count,total}) => {
  const share = n => Math.max(0,Math.min(100,n/total*100)), now = Math.floor(share(count)*10)/10
  return `<div class="bon-progress">${pair(bon.shows.length>1 ? escape(name) : t('Fortschritt','Progress'),`${whole(count)} / ${whole(total)}`)}
    <div class="bon-bar"><i style="width:${share(count)}%"></i><i style="width:min(${share(count-episodes.length)}%,${share(count)}% - 7px)"></i></div>
    ${pair('+'+episodes.length,now.toLocaleString(locale())+' %')}</div>`
}).join('')
// Made of the time, like the number on the card. A scanner can read it.
export const serial = id => String(Math.floor(id/1000)).slice(-8).padStart(8,'0')

// Lies there until you tap on it or next to it, and whatever lies next to it still gets that
// tap. "open" shows the whole paper. While "busy" is set the paper is still on its way.
let dismiss
export function laySlip(content, {name, said, open, kind = ''}) {
  dismiss?.(true)
  const slip = document.createElement('aside')
  slip.className = 'slip '+kind
  slip.setAttribute('aria-label',name)
  slip.innerHTML = `<div class="slip-bon"><i></i><div class="bon">${content}</div>
      ${open ? `<button class="slip-open" aria-label="${t('Ganz ansehen','Show all of it')}"></button>` : ''}
      <button class="slip-close" aria-label="${t('Schließen','Close')}">${icon('x')}</button></div>
    <p role="status">${said}</p>`
  document.body.append(slip)
  // A paper that is too long for the screen hangs over the lower edge.
  const sheet = $('.slip-bon',slip), height = sheet.offsetHeight, gap = Math.min(18,slip.clientHeight-56-height), calm = still()
  sheet.style.bottom = gap+'px'
  const lying = {slip,sheet,height,gap,calm,busy:!calm}
  const outside = event => { if (!lying.busy && !slip.contains(event.target)) leave() }
  const pressed = event => { if (event.key==='Escape') leave() }
  const leave = dismiss = atOnce => {
    dismiss = null
    document.removeEventListener('pointerdown',outside,true)
    document.removeEventListener('keydown',pressed)
    const gone = () => slip.remove()
    if (atOnce===true || still()) return gone()
    sheet.animate({transform:`translateY(${height+40}px) rotate(4deg)`},{duration:260,easing:'ease-in',fill:'forwards'}).finished.then(gone,gone)
  }
  document.addEventListener('pointerdown',outside,true)
  document.addEventListener('keydown',pressed)
  $('.slip-close',slip).onclick = () => leave()
  if (open) $('.slip-open',slip).onclick = () => { leave(true); open() }
  return lying
}
