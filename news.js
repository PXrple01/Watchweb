// The slip at the top of the page: something new came out since you were here last.
import { $, t, icon, escape, label, locale } from './ui.js'
import { isManga, numberOf } from './tracker.js'
import { caseOf, words } from './manga.js'
import { play } from './sound.js'

// How many episodes or chapters of each title this device has already told you about
const key = 'kassetto-news'
let told = {}
try { told = JSON.parse(localStorage.getItem(key)) || {} } catch {}
export function heard(...shows) {
  for (const {id,episodes} of shows) told[id] = episodes.length
  try { localStorage.setItem(key,JSON.stringify(told)) } catch {}
}
// The first time: everything counts as known that was on the list when it was last saved.
// A title without a saved state is new here itself and says nothing.
export const expect = (show, saved) => { told[show.id] ??= saved?.total }

// What you have already watched or read on another device is no news.
export const unannounced = (shows, known = told) => shows.flatMap(show => {
  const list = known[show.id]==null ? [] : show.episodes.slice(known[show.id]).filter(ep => !show.seen[ep.n])
  return list.length ? [{show,list}] : []
}).sort((a,b) => (b.list.at(-1).date ?? '').localeCompare(a.list.at(-1).date ?? ''))

// "heute", "gestern", "vor 4 Tagen", later the date
export function since(date, now = new Date()) {
  if (!date) return ''
  const [y,m,d] = date.split('-').map(Number), day = new Date(y,m-1,d)
  const days = Math.max(0,Math.round((new Date(now.getFullYear(),now.getMonth(),now.getDate())-day)/864e5))
  return days<7 ? new Intl.RelativeTimeFormat(locale(),{numeric:'auto'}).format(-days,'day') : day.toLocaleDateString(locale(),{day:'numeric',month:'long'})
}
function line({show, list}) {
  const [first,last] = [list[0],list.at(-1)], when = since(last.date)
  const what = list.length===1 ? label(show,first.n) : `${list.length} ${t('neue','new')} ${words(show).many} · ${numberOf(show,first.n)}–${numberOf(show,last.n)}`
  return what+(when && ' · '+when)
}

// The real tape or book in small. As a picture only, it cannot be tapped.
function cover(show) {
  const item = caseOf(show), box = document.createElement('span')
  item.tabIndex = -1
  box.className = 'news-cover'
  box.inert = true
  box.append(item)
  return box
}

// It stays for a while, but only the time counts in which the page can be seen and nobody
// touches the slip. Going to another page or a swipe to the top takes it away as well.
const patience = 14, shownAtMost = 3
let leave = () => {}
export const hideNews = () => leave()
export function showNews(items, open) {
  leave()
  const slip = document.createElement('aside'), rows = items.slice(0,shownAtMost), rest = items.length-rows.length
  slip.className = 'news'
  slip.setAttribute('role','status')
  slip.innerHTML = `<div class="news-top"><i></i><b>${t('Neu erschienen','New release')}</b><button class="close" aria-label="${t('Schließen','Close')}">${icon('x')}</button></div>`
  for (const item of rows) {
    const row = document.createElement('div')
    row.className = 'news-row'
    row.innerHTML = `<span><b>${escape(item.show.name)}</b><small>${escape(line(item))}</small></span><button class="news-go">${t('Ansehen','Show')}${icon('chevron-right')}</button>`
    row.prepend(cover(item.show))
    const button = $('.news-go',row)
    button.setAttribute('aria-label',`${item.show.name}, ${line(item)}: ${t('Ansehen','Show')}`)
    button.onclick = () => { play('toggle'); leave(); open(item.show,item.list[0].n) }
    slip.append(row)
  }
  if (rest) slip.insertAdjacentHTML('beforeend',`<p>${t(`und ${rest} weitere`,`and ${rest} more`)}</p>`)
  document.body.append(slip)
  slip.popover = 'manual'
  slip.showPopover?.()

  let left = patience, from = null
  const timer = setInterval(() => { if (!document.hidden && !slip.matches(':hover,:focus-within') && from===null && --left<=0) leave() },1000)
  leave = () => {
    leave = () => {}
    clearInterval(timer)
    slip.inert = true
    slip.classList.add('gone')
    setTimeout(() => slip.remove(),420)
  }
  $('.close',slip).onclick = () => { play('toggle'); leave() }
  slip.onpointerdown = e => { if (e.pointerType==='touch') from = e.clientY }
  slip.onpointermove = e => { if (from!==null) slip.style.translate = `0 ${Math.min(0,e.clientY-from)}px` }
  slip.onpointerup = slip.onpointercancel = e => {
    if (from!==null && from-e.clientY>28) leave()
    else slip.style.translate = ''
    from = null
  }
}
